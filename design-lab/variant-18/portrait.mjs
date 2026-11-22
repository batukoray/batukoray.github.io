// A language remount is not a new visit. The opening runs once per document;
// Holding the portrait temporarily overrides its wheel-relative orientation.
let openingPlayed = false;

export function createPortrait(stage, wheel, reduced, on) {
  const button = stage.querySelector(".dial-portrait");
  const image = button.querySelector("img");
  const root = document.documentElement;
  const opening = !openingPlayed && root.classList.contains("portrait-opening") && !reduced.matches;
  openingPlayed = true;
  let alive = true, pending = false;
  let version = 0, readyTimer, holdTimer;
  let held = false, pointerId, heldKey, wheelAngle = 0, rotation;
  const photo = image.closest("picture");
  const shortest = (angle) => ((angle + 180) % 360 + 360) % 360 - 180;
  const visibleAngle = () => {
    const style = getComputedStyle(image);
    const matrix = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform);
    return wheelAngle + (parseFloat(style.rotate) || 0) + Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
  };
  const orient = (before) => {
    rotation?.cancel();
    rotation = undefined;
    // The picture keeps following the wheel. Its image cancels that rotation
    // while held; an independent, temporary offset animates the handoff.
    image.style.rotate = held ? `${-wheelAngle}deg` : "0deg";
    const offset = shortest(before - (held ? 0 : wheelAngle));
    if (reduced.matches || document.hidden || Math.abs(offset) < 0.01) {
      if (!held) image.style.rotate = "";
      return;
    }
    const animation = image.animate(
      [{ transform: `rotate(${offset}deg)` }, { transform: "rotate(0deg)" }],
      {
        duration: 650,
        fill: "backwards",
        easing: held ? "cubic-bezier(.4,0,.2,1)" : "cubic-bezier(.22,.75,.2,1)",
      },
    );
    rotation = animation;
    animation.onfinish = () => {
      if (rotation !== animation) return;
      animation.cancel();
      rotation = undefined;
      if (!held) image.style.rotate = "";
    };
  };
  const set = (value) => {
    button.classList.toggle("is-expanded", value);
    button.setAttribute("aria-expanded", String(value));
    button.setAttribute("aria-label", value ? button.dataset.collapseLabel : button.dataset.expandLabel);
    // Covered links must not remain invisible keyboard or screen-reader stops.
    wheel.inert = value;
  };
  const cancelOpening = () => {
    version++;
    pending = false;
    clearTimeout(readyTimer);
    clearTimeout(holdTimer);
    root.classList.remove("portrait-opening");
  };
  const release = () => {
    const before = held ? visibleAngle() : null;
    held = false;
    heldKey = undefined;
    const captured = pointerId;
    pointerId = undefined;
    if (captured !== undefined && button.hasPointerCapture(captured))
      button.releasePointerCapture(captured);
    cancelOpening();
    set(false);
    if (before !== null) orient(before);
  };
  const press = () => {
    if (held) return;
    const before = visibleAngle();
    cancelOpening();
    held = true;
    set(true);
    orient(before);
  };
  const collapse = release;
  button.addEventListener("dragstart", (event) => event.preventDefault(), on);
  button.addEventListener("click", (event) => event.preventDefault(), on);
  button.addEventListener("contextmenu", (event) => {
    if (held) event.preventDefault();
  }, on);
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary || held) return;
    event.preventDefault();
    button.focus({ preventScroll: true });
    pointerId = event.pointerId;
    button.setPointerCapture(pointerId);
    press();
  }, on);
  // A global release also covers browsers losing capture before mouseup.
  for (const type of ["pointerup", "pointercancel"])
    addEventListener(type, (event) => {
      if (event.pointerId === pointerId) release();
    }, { ...on, capture: true });
  button.addEventListener("lostpointercapture", (event) => {
    // Ignore an image child's implicit capture transferring to this button.
    if (event.target === button && event.pointerId === pointerId) release();
  }, on);
  button.addEventListener("keydown", (event) => {
    if (![" ", "Enter"].includes(event.key)) return;
    event.preventDefault();
    if (event.repeat || held) return;
    heldKey = event.key;
    press();
  }, on);
  button.addEventListener("keyup", (event) => {
    if (event.key !== heldKey) return;
    event.preventDefault();
    release();
  }, on);
  button.addEventListener("blur", () => { if (held) release(); }, on);
  addEventListener("blur", () => { if (held) release(); }, on);
  reduced.addEventListener("change", () => {
    if (!reduced.matches) return;
    rotation?.cancel();
    rotation = undefined;
    image.style.rotate = held ? `${-wheelAngle}deg` : "";
    if (pending) collapse();
  }, on);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (held || pending)) collapse();
  }, on);
  if (opening) {
    // Transfer the first-paint cover into component state before removing it.
    set(true);
    root.classList.remove("portrait-opening");
    pending = true;
    const ticket = ++version;
    Promise.race([
      image.decode().catch(() => {}),
      new Promise((resolve) => { readyTimer = setTimeout(resolve, 1600); }),
    ]).then(() => {
      clearTimeout(readyTimer);
      if (!alive || ticket !== version) return;
      holdTimer = setTimeout(() => {
        if (!alive || ticket !== version) return;
        pending = false;
        set(false);
      }, 240);
    });
  } else {
    root.classList.remove("portrait-opening");
    set(false);
  }
  return {
    collapse,
    paint(angle) {
      wheelAngle = angle;
      photo.style.rotate = `${angle}deg`;
      if (held) image.style.rotate = `${-angle}deg`;
    },
    destroy() {
      alive = false;
      cancelOpening();
      rotation?.cancel();
      const captured = pointerId;
      pointerId = undefined;
      if (captured !== undefined && button.hasPointerCapture(captured))
        button.releasePointerCapture(captured);
      wheel.inert = false;
    },
  };
}
