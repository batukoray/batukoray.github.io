import { createLayoutMotion } from "./layout-motion.mjs";
// Real semantic pages, never visual clones. Only adjacent panels are painted;
// only the settled panel is interactive or exposed to assistive technology.
export function createReader(reader, pages, contact) {
  const heights = new Map();
  const introduction = pages.find((page) => page.id === "introduction");
  const introductionHome = introduction.parentElement;
  const layoutMotion = createLayoutMotion(
    document.querySelector(".dial-stage"),
    reader.parentElement,
  );
  let selected = false,
    current = 0,
    moving = false,
    paintedHeight = -1,
    layoutVersion = 0;
  const deltas = new Float64Array(pages.length);
  const visiblePages = new Uint8Array(pages.length);
  // This controller owns these attributes. Cache their last committed states
  // instead of querying every panel's DOM properties on every input/frame.
  const hiddenPages = new Uint8Array(pages.length);
  const inertPages = new Uint8Array(pages.length);
  const modulo = (n) => (n + pages.length) % pages.length;
  const height = (page) => {
    if (!heights.has(page)) heights.set(page, page.offsetHeight);
    return heights.get(page);
  };
  const paint = (value, inMotion) => {
    if (!selected) return;
    current = value;
    const centered = Math.round(value),
      active = modulo(centered % pages.length);
    // Commit visibility together before measuring any newly revealed panels.
    // Interleaving hidden/style writes with offsetHeight forces repeat layouts.
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const delta =
        ((((i - value + 3) % pages.length) + pages.length) % pages.length) - 3;
      const visible = Math.abs(delta) < 0.9999 || i === active;
      const wasHidden = !!hiddenPages[i];
      deltas[i] = delta;
      visiblePages[i] = visible ? 1 : 0;
      if (wasHidden !== !visible) {
        page.hidden = !visible;
        hiddenPages[i] = visible ? 0 : 1;
      }
      // Hidden-to-visible changes can alter layout before ResizeObserver's next
      // delivery (especially rapid reduced-motion navigation). Measure afresh.
      if (visible && wasHidden) heights.delete(page);
      const inert = inMotion || i !== active;
      if (!!inertPages[i] !== inert) {
        page.inert = inert;
        inertPages[i] = inert ? 1 : 0;
        if (inert) page.setAttribute("aria-hidden", "true");
        else page.removeAttribute("aria-hidden");
      }
    }
    let extent = 0;
    for (let i = 0; i < pages.length; i++)
      if (visiblePages[i]) extent = Math.max(extent, height(pages[i]));
    for (let i = 0; i < pages.length; i++) {
      if (!visiblePages[i]) continue;
      const delta = deltas[i];
      pages[i].style.transform = `translate3d(calc(${delta * 100}% + ${delta * 32}px),0,0)`;
    }
    if (paintedHeight !== extent) {
      reader.style.height = `${extent}px`;
      paintedHeight = extent;
    }
    reader.dataset.position = value.toFixed(5);
    if (moving !== inMotion) {
      reader.classList.toggle("is-moving", inMotion);
      moving = inMotion;
    }
  };
  const observer = new ResizeObserver((entries) => {
    let changed = false;
    for (const { target, borderBoxSize } of entries) {
      if (!selected || target.hidden) continue;
      // Observer geometry is already computed. Match offsetHeight's integer
      // border-box height without synchronously measuring the DOM again.
      const size = borderBoxSize?.length
        ? Math.round(borderBoxSize[0].blockSize)
        : target.offsetHeight;
      if (heights.get(target) !== size) {
        heights.set(target, size);
        changed = true;
      }
    }
    if (changed) paint(current, moving);
  });
  pages.forEach((page) => observer.observe(page));
  return {
    get selected() {
      return selected;
    },
    get layoutMoving() {
      return layoutMotion.running;
    },
    get layoutVersion() {
      return layoutVersion;
    },
    enter({ animate = true } = {}) {
      if (selected) return false;
      const before = animate ? layoutMotion.capture() : null;
      selected = true;
      layoutVersion++;
      // Reuse the homepage introduction as a real reader pane, without a copy.
      reader.append(introduction, contact);
      document.body.classList.add("dial-selected");
      heights.clear();
      paintedHeight = -1;
      if (before) layoutMotion.play(before);
      return true;
    },
    paint,
    all({ animate = false, scroll = false } = {}) {
      if (!selected) {
        if (scroll)
          document.getElementById("top").scrollIntoView({ behavior: "instant" });
        return;
      }
      const before = animate ? layoutMotion.capture() : null;
      layoutMotion.cancel();
      selected = false;
      layoutVersion++;
      document.body.classList.remove("dial-selected");
      introductionHome.append(introduction);
      reader.after(contact);
      reader.style.height = "";
      delete reader.dataset.position;
      reader.classList.remove("is-moving");
      moving = false;
      paintedHeight = -1;
      pages.forEach((page) => {
        page.hidden = false;
        page.inert = false;
        page.removeAttribute("aria-hidden");
        page.style.transform = "";
      });
      hiddenPages.fill(0);
      inertPages.fill(0);
      heights.clear();
      if (scroll)
        document.getElementById("top").scrollIntoView({ behavior: "instant" });
      if (before)
        layoutMotion.play(before, document.querySelector(".dial-intro"));
    },
    destroy() {
      layoutMotion.destroy();
      observer.disconnect();
    },
  };
}
