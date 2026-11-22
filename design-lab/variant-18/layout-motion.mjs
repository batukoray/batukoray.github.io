// FLIP changes only the stage's visual geometry. Wheel rotation remains owned
// by the input/momentum coordinate, so scrolling keeps working during the move.
export function createLayoutMotion(stage, documentArea) {
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const ctl = new AbortController();
  let animations = [];
  const cancel = () => {
    animations.forEach((a) => a.cancel());
    animations = [];
  };
  const capture = () => {
    const rect = stage.getBoundingClientRect();
    const label = getComputedStyle(stage.querySelector("a span"));
    // Capture the displayed label size too, so reversing an unfinished
    // transition starts at the current appearance rather than its endpoint.
    const font =
      parseFloat(label.fontSize) *
      (parseFloat(label.scale) || 1) *
      (rect.width / parseFloat(getComputedStyle(stage).width));
    return { rect, font };
  };
  const play = (before, reveal = documentArea) => {
    cancel();
    if (reduced.matches || !stage.animate) return;
    const after = capture(),
      a = before.rect,
      b = after.rect;
    if (!b.width || Math.abs(a.width - b.width) < 1) return;
    const scale = a.width / b.width;
    const timing = { duration: 560, easing: "cubic-bezier(.22,.75,.2,1)" };
    animations.push(
      stage.animate(
        [
          {
            transformOrigin: "0 0",
            transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${scale})`,
          },
          { transformOrigin: "0 0", transform: "translate(0,0) scale(1)" },
        ],
        timing,
      ),
    );
    // Keep labels at their actual initial size while the circular surface moves.
    stage
      .querySelectorAll("a span")
      .forEach((span) =>
        animations.push(
          span.animate(
            [{ scale: before.font / after.font / scale }, { scale: 1 }],
            timing,
          ),
        ),
      );
    animations.push(
      reveal.animate(
        [
          { opacity: 0, offset: 0 },
          { opacity: 0, offset: 0.45 },
          { opacity: 1, offset: 1 },
        ],
        { duration: 560, easing: "linear" },
      ),
    );
  };
  addEventListener("resize", cancel, { signal: ctl.signal });
  reduced.addEventListener(
    "change",
    () => {
      if (reduced.matches) cancel();
    },
    { signal: ctl.signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) cancel();
    },
    { signal: ctl.signal },
  );
  return {
    get running() {
      return animations[0]?.playState === "running";
    },
    capture,
    play,
    cancel,
    destroy() {
      cancel();
      ctl.abort();
    },
  };
}
