// The compact stage has a stable document rectangle. Reuse it between inputs,
// rebasing its center against native page scroll without flushing styles.
export function createGeometry(stage, reader, on) {
  let bounds,
    scrollLeft = 0,
    scrollTop = 0,
    viewportWidth = 0,
    viewportHeight = 0,
    version = -1,
    wasAnimating = false;
  const invalidate = () => {
    bounds = undefined;
  };
  const observer = new ResizeObserver(invalidate);
  observer.observe(stage);
  observer.observe(document.querySelector(".dial-head"));
  addEventListener("resize", invalidate, on);
  document.fonts.addEventListener("loadingdone", invalidate, on);
  return {
    center: { x: 0, y: 0 },
    read(event) {
      // Native pointer events already carry the document/viewport offset.
      // Reading window.scrollX/Y between transform writes forces style work.
      // Keep the fallback for synthetic events without an associated Window.
      const left = event.view ? event.pageX - event.clientX : scrollX;
      const top = event.view ? event.pageY - event.clientY : scrollY;
      // Viewport dimensions are cheap reads and also catch a resize before
      // its queued resize/ResizeObserver notifications have been delivered.
      const width = innerWidth,
        height = innerHeight;
      const animating = reader.layoutMoving;
      if (
        !bounds ||
        width !== viewportWidth ||
        height !== viewportHeight ||
        animating ||
        wasAnimating ||
        version !== reader.layoutVersion
      ) {
        bounds = stage.getBoundingClientRect();
        scrollLeft = left;
        scrollTop = top;
        viewportWidth = width;
        viewportHeight = height;
        version = reader.layoutVersion;
      }
      wasAnimating = animating;
      this.center.x = bounds.left + bounds.width / 2 + scrollLeft - left;
      this.center.y = bounds.top + bounds.width / 2 + scrollTop - top;
      return this.center;
    },
    destroy() {
      observer.disconnect();
    },
  };
}
