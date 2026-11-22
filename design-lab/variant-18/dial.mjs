import { createMotion } from "./motion.mjs";
import { createReader } from "./reader.mjs";
import { createScrollInput } from "./scroll-input.mjs";
import { createGeometry } from "./geometry.mjs";
import { createPortrait } from "./portrait.mjs";

export function setup() {
  const ctl = new AbortController(),
    on = { signal: ctl.signal };
  const wheel = document.querySelector(".dial-wheel");
  const stage = document.querySelector(".dial-stage");
  document.querySelectorAll(".role-logo").forEach((img) =>
    img.addEventListener(
      "error",
      () => {
        // The shared picture handler tries the original PNG first.
        if (img.closest("picture")?.querySelector("source")) return;
        img.hidden = true;
      },
      on,
    ),
  );
  const links = [...wheel.querySelectorAll("a")];
  const labels = links.map((a) => a.querySelector("span"));
  const wheelStyle = wheel.style,
    labelStyles = labels.map((label) => label.style);
  let indicated = -1;
  let paintedValue = NaN;
  // Links have their own native HTML drag behavior, independent of CSS text
  // selection. Keep that gesture available to the wheel's pointer controller.
  wheel.addEventListener("dragstart", (e) => e.preventDefault(), on);
  wheel.addEventListener("selectstart", (e) => e.preventDefault(), on);
  const pages = links.map((a) => document.getElementById(a.hash.slice(1)));
  const reader = createReader(
    document.querySelector(".dial-reader"),
    pages,
    document.getElementById("contact"),
  );
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const portrait = createPortrait(stage, wheel, reduced, on);
  const geometry = createGeometry(stage, reader, on);
  const count = links.length,
    step = Math.PI / 3;
  const modulo = (v) => ((v % count) + count) % count;
  let active = 0,
    drag,
    suppressClick = false;
  const motion = createMotion(
    (value, moving) => {
      if (paintedValue !== value) {
        wheelStyle.rotate = `${-value * 60}deg`;
        portrait.paint(-value * 60);
        for (let i = 0; i < labelStyles.length; i++)
          labelStyles[i].rotate = `${(value - i) * 60}deg`;
        paintedValue = value;
      }
      const next = modulo(Math.round(value));
      if (next !== indicated) {
        if (indicated >= 0) links[indicated].removeAttribute("aria-current");
        links[next].setAttribute("aria-current", "page");
        indicated = next;
      }
      reader.paint(value, moving);
      if (reader.selected && motion.coasting) commit(Math.round(value));
    },
    reduced,
    (value) => {
      if (reader.selected) commit(value);
    },
  );
  const commit = (index) => {
    active = modulo(Math.round(index));
    if (location.hash !== links[active].hash)
      history.replaceState(null, "", links[active].hash);
  };
  const alignReader = () => {
    // Keep navigation and the section header together. On narrow screens,
    // scrolling to the reader skips past the wheel sitting above it.
    scrollTo({ top: 0, behavior: "instant" });
  };
  const select = (value, { immediate = false, scroll = true } = {}) => {
    portrait.collapse();
    scrollControl.cancel();
    reader.enter({ animate: !immediate });
    reader.paint(motion.position, true);
    commit(value);
    motion.to(value, immediate);
    if (scroll) alignReader();
  };
  const nearest = (i) =>
    motion.position + (((i - modulo(motion.position) + 9) % count) - 3);
  const navigationBase = () =>
    Math.round(motion.coasting ? motion.position : motion.target);
  const all = () => {
    portrait.collapse();
    scrollControl.cancel();
    drag = undefined;
    motion.hold();
    reader.all({ animate: true, scroll: true });
    // Return by the shortest turn, including after multiple revolutions.
    motion.to(nearest(0));
    history.replaceState(null, "", "#top");
  };
  const scrollControl = createScrollInput(
    wheel,
    {
      busy: () => !!drag,
      latchStart: () => !reader.selected,
      begin: () => {
        motion.hold();
        reader.enter();
        reader.paint(motion.position, false);
        if (innerWidth > 800) alignReader();
        return motion.position;
      },
      move: (value) => motion.drag(value),
      finish: (target, travel, speed) => {
        if (Math.abs(travel) > 1 && Math.abs(speed) > 0.6 && !reduced.matches)
          motion.fling(speed);
        else {
          commit(target);
          motion.to(target);
        }
      },
    },
    on,
  );
  links.forEach((a, i) =>
    a.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        select(nearest(i));
      },
      on,
    ),
  );
  stage.addEventListener(
    "click",
    (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }
    },
    { ...on, capture: true },
  );
  document.querySelectorAll("[data-all]").forEach((button) =>
    button.addEventListener("click", () => {
      all();
      if (button.classList.contains("dial-mode-return"))
        wheel.focus({ preventScroll: true });
    }, on),
  );
  wheel.tabIndex = 0;
  wheel.setAttribute("aria-label", "Section navigation");
  wheel.addEventListener(
    "keydown",
    (e) => {
      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
        e.preventDefault();
        const value =
          e.key === "Home"
            ? nearest(0)
            : e.key === "End"
              ? nearest(count - 1)
              : navigationBase() + (e.key === "ArrowRight" ? 1 : -1);
        select(value);
      }
    },
    on,
  );
  const pointAngle = (x, y, center) => {
    return Math.atan2(
      y - center.y,
      x - center.x,
    );
  };
  stage.addEventListener(
    "pointerdown",
    (e) => {
      if (
        e.button !== 0 ||
        drag ||
        e.target.closest("button") ||
        !e.target.closest(".dial-viewport")
      )
        return;
      scrollControl.cancel();
      suppressClick = false;
      motion.hold();
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        value: motion.position,
        started: false,
        time: e.timeStamp,
        velocity: 0,
      };
    },
    on,
  );
  stage.addEventListener(
    "pointermove",
    (e) => {
      if (drag?.id !== e.pointerId) return;
      const center = geometry.read(e);
      const previousAngle = pointAngle(drag.lastX, drag.lastY, center);
      if (!drag.started) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 2) return;
        drag.started = true;
        const initialAngle = pointAngle(e.clientX, e.clientY, center);
        const initialDelta = Math.atan2(
          Math.sin(initialAngle - previousAngle),
          Math.cos(initialAngle - previousAngle),
        );
        stage.setPointerCapture(e.pointerId);
        const entered = reader.enter();
        reader.paint(motion.position, false);
        // Recompute after the opening wheel shrinks to its selected position.
        if (entered) {
          drag.value -= initialDelta / step;
          motion.drag(drag.value);
          drag.lastX = e.clientX;
          drag.lastY = e.clientY;
          drag.time = e.timeStamp;
          return;
        }
      }
      const angle = pointAngle(e.clientX, e.clientY, center);
      const delta = Math.atan2(
        Math.sin(angle - previousAngle),
        Math.cos(angle - previousAngle),
      );
      const dt = Math.max(0.001, (e.timeStamp - drag.time) / 1000);
      const speed = Math.max(-18, Math.min(18, -delta / step / dt));
      drag.velocity += (speed - drag.velocity) * (1 - Math.exp(-dt / 0.055));
      drag.value -= delta / step;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.time = e.timeStamp;
      motion.drag(drag.value);
    },
    on,
  );
  const release = (e) => {
    if (drag?.id !== e.pointerId) return;
    const wasDragging = drag.started;
    const speed =
      drag.velocity * Math.exp(-Math.max(0, e.timeStamp - drag.time) / 80);
    drag = undefined;
    if (wasDragging) {
      suppressClick = e.type === "pointerup";
      const target = Math.round(motion.position);
      commit(target);
      if (e.type === "pointerup") motion.fling(speed);
      else motion.to(target);
    } else if (reader.selected) {
      commit(Math.round(motion.position));
      motion.to(Math.round(motion.position));
    }
    if (stage.hasPointerCapture(e.pointerId))
      stage.releasePointerCapture(e.pointerId);
  };
  stage.addEventListener("pointerup", release, on);
  stage.addEventListener("pointercancel", release, on);
  // Touch starts with implicit capture on the hit child. Its lost-capture
  // event bubbles when capture transfers to the stage; that is not a release.
  stage.addEventListener(
    "lostpointercapture",
    (e) => {
      if (e.target === stage) release(e);
    },
    on,
  );
  const hash = () => {
    // Older Standing links now resolve to the merged Education chapter.
    const destination =
      location.hash === "#numbers" ? "#education" : location.hash;
    const index = links.findIndex((a) => a.hash === destination);
    if (index >= 0) select(index, { immediate: true, scroll: false });
    else if (location.hash === "#top") {
      scrollControl.cancel();
      motion.hold();
      reader.all();
      motion.to(nearest(0));
    }
  };
  addEventListener("hashchange", hash, on);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        scrollControl.cancel();
        drag = undefined;
        const target = Math.round(
          motion.coasting ? motion.position : motion.target,
        );
        if (reader.selected) commit(target);
        motion.to(target, true);
      }
    },
    on,
  );
  reduced.addEventListener(
    "change",
    () => {
      if (reduced.matches) {
        scrollControl.cancel();
        const target = Math.round(
          motion.coasting ? motion.position : motion.target,
        );
        if (reader.selected) commit(target);
        motion.to(target, true);
      }
    },
    on,
  );
  motion.to(0, true);
  if (location.hash) hash();
  return () => {
    ctl.abort();
    scrollControl.cancel();
    motion.destroy();
    reader.destroy();
    geometry.destroy();
    portrait.destroy();
    document.body.classList.remove("dial-selected");
  };
}
