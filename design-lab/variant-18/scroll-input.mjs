// Scroll/trackpad input begins on the dial. Only the opening gesture is
// temporarily captured beyond it while the stage shrinks under the cursor.
export function createScrollInput(
  element,
  { begin, move, finish, busy, latchStart = () => false },
  on,
) {
  const handled = new WeakSet();
  let latched = false;
  let timer = 0,
    value = 0,
    origin = 0,
    travel = 0,
    velocity = 0,
    lastTime = 0,
    deadline = 0;
  const cancel = () => {
    clearTimeout(timer);
    timer = 0;
    latched = false;
    document.removeEventListener("wheel", handle, true);
  };
  // One pending deadline check serves the entire gesture. Keep processing every
  // input synchronously without replacing a timer and closure for every event.
  const settle = () => {
    const remaining = deadline - performance.now();
    if (remaining > 0) {
      timer = setTimeout(settle, remaining);
      return;
    }
    cancel();
    let target = Math.round(value);
    // A single ordinary mouse notch should advance a section even if its
    // pixel delta is smaller than half a step. Tiny trackpad noise is ignored.
    if (target === origin && Math.abs(travel) >= 0.04)
      target = origin + Math.sign(travel);
    finish(target, travel, velocity * Math.exp(-85 / 140));
  };
  const handle = (event) => {
    if (handled.has(event)) return;
    // Only the opening gesture follows the cursor outside the shrinking dial.
    if (!element.contains(event.target) && !(latched && timer)) return;
    // Ctrl-wheel is a browser pinch/zoom gesture, not section navigation.
    if (event.ctrlKey || event.metaKey) return;
    const delta =
      Math.abs(event.deltaY) >= Math.abs(event.deltaX)
        ? event.deltaY
        : event.deltaX;
    if (!Number.isFinite(delta) || delta === 0) return;
    handled.add(event);
    event.preventDefault();
    if (busy()) return;
    if (!timer) {
      latched = latchStart();
      if (latched)
        document.addEventListener("wheel", handle, {
          ...on,
          passive: false,
          capture: true,
        });
      value = begin();
      origin = Math.round(value);
      travel = 0;
      velocity = 0;
      lastTime = event.timeStamp;
    }
    const units =
      event.deltaMode === 1
        ? delta / 3
        : event.deltaMode === 2
          ? delta
          : delta / 240;
    const step = Math.max(-1, Math.min(1, units));
    const dt = Math.max(0.008, (event.timeStamp - lastTime) / 1000);
    if (timer) {
      const speed = Math.max(-12, Math.min(12, step / dt));
      velocity += (speed - velocity) * (1 - Math.exp(-dt / 0.045));
    }
    lastTime = event.timeStamp;
    value += step;
    travel += step;
    move(value);
    const quiet = latched ? 240 : 85;
    deadline = performance.now() + quiet;
    if (!timer) timer = setTimeout(settle, quiet);
  };
  element.addEventListener("wheel", handle, { ...on, passive: false });
  return { cancel };
}
