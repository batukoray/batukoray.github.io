// One continuous coordinate drives both surfaces. Fast input uses a responsive
// spring; release momentum has exponential drag and a soft final detent.
export function createMotion(render, reduced, settled = () => {}) {
  let position = 0,
    target = 0,
    velocity = 0,
    frame = 0,
    previous = 0;
  let mode = "spring",
    rate = 23;
  const friction = 1.75;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
  };
  const paint = (moving) => render(position, moving);
  const finish = () => {
    stop();
    position = target;
    velocity = 0;
    mode = "spring";
    paint(false);
    settled(target);
  };
  const tick = (now) => {
    const dt = Math.min((now - (previous || now - 16.67)) / 1000, 0.05);
    previous = now;
    if (mode === "coast") {
      const decay = Math.exp(-friction * dt);
      position += (velocity * (1 - decay)) / friction;
      velocity *= decay;
      if (Math.abs(velocity) < 0.22) {
        mode = "spring";
        rate = 12;
      }
    } else {
      const offset = position - target,
        impulse = velocity + rate * offset;
      const decay = Math.exp(-rate * dt);
      position = target + (offset + impulse * dt) * decay;
      velocity = (velocity - rate * impulse * dt) * decay;
      if (Math.abs(position - target) < 0.0003 && Math.abs(velocity) < 0.004)
        return finish();
    }
    paint(true);
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    if (!frame) {
      previous = 0;
      frame = requestAnimationFrame(tick);
    }
  };
  const to = (value, immediate = false) => {
    if (mode === "coast") velocity *= 0.15;
    mode = "spring";
    rate = 23;
    target = value;
    if (immediate || reduced.matches || document.hidden) return finish();
    start();
  };
  return {
    get position() {
      return position;
    },
    get target() {
      return target;
    },
    get speed() {
      return velocity;
    },
    get coasting() {
      return mode === "coast";
    },
    hold() {
      stop();
      velocity = 0;
      mode = "spring";
    },
    drag(value) {
      stop();
      mode = "spring";
      position = reduced.matches ? Math.round(value) : value;
      target = position;
      velocity = 0;
      paint(!reduced.matches && Math.abs(value - Math.round(value)) > 0.0003);
    },
    to,
    fling(speed) {
      if (reduced.matches || document.hidden || Math.abs(speed) < 0.3)
        return to(Math.round(position));
      velocity = Math.max(-12, Math.min(12, speed));
      target = Math.round(position + velocity / friction);
      mode = "coast";
      start();
    },
    finish,
    destroy: stop,
  };
}
