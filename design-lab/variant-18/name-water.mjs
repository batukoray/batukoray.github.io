// A small, letter-shaped water surface. The real HTML name owns layout,
// accessibility and clicks; the transparent canvas only supplies its ink.
const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;
const fragmentSource = `
precision highp float;
uniform sampler2D letters;
uniform vec2 surface;
uniform float phase;
varying vec2 uv;
void main() {
  float alpha = texture2D(letters, uv).a;
  if (alpha < 0.003) discard;
  vec2 p = (uv - 0.5) * surface * 1.65;
  // Every temporal frequency is an integer multiple of phase, so the
  // complete surface joins seamlessly at the end of its 32-second loop.
  vec2 drift = vec2(sin(phase), cos(phase)) * 0.16;
  vec2 bend = vec2(
    sin(p.y * 2.1 + phase) + sin(p.x * 0.75 + p.y - phase),
    cos(p.x * 1.2 - phase) + cos(p.y * 1.6 + phase * 2.0)
  ) * 0.23;
  vec2 q = p + drift + bend;
  float x = sin(q.x * 3.4 + sin(q.y * 2.2 + phase) * 0.8 + phase);
  float y = sin(q.y * 3.8 + sin(q.x * 1.7 - phase) * 0.9 - phase);
  float caustic = pow(1.0 - smoothstep(0.015, 0.43, abs(x * y)), 2.0);
  float swell = 0.5 + 0.5 * sin(q.x * 1.1 + q.y * 1.8 - phase);
  vec3 deep = vec3(0.045, 0.115, 0.20);
  vec3 pool = vec3(0.035, 0.25, 0.34);
  vec3 light = vec3(0.10, 0.40, 0.49);
  vec3 water = mix(deep, pool, swell * 0.65);
  water = mix(water, light, caustic * 0.88);
  gl_FragColor = vec4(water * alpha, alpha);
}`;

export function setupNameWater(button) {
  if (!button) return () => {};
  const label = button.querySelector(".name-water-label");
  const canvas = document.createElement("canvas");
  canvas.className = "name-water-surface";
  canvas.setAttribute("aria-hidden", "true");
  button.append(canvas);
  const ctl = new AbortController();
  const on = { signal: ctl.signal };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const contrast = matchMedia("(forced-colors: active)");
  const staticText = () => reduced.matches || contrast.matches;
  const mask = document.createElement("canvas");
  let gl, program, buffer, texture, phaseUniform, surfaceUniform;
  let alive = true, visible = false, fontsReady = false;
  let dirty = true, failed = false, lost = false, ink = false;
  let frame = 0, previous = 0, elapsed = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
  };
  const plain = () => {
    if (ink) button.classList.remove("has-water");
    ink = false;
  };
  const release = () => {
    if (gl) {
      if (texture) gl.deleteTexture(texture);
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
    }
    texture = buffer = program = undefined;
  };
  const shader = (type, source) => {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
      gl.deleteShader(result);
      throw Error("Water shader unavailable");
    }
    return result;
  };
  const initialize = () => {
    gl = canvas.getContext("webgl", {
      alpha: true, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: true, powerPreference: "low-power",
    });
    if (!gl) throw Error("WebGL unavailable");
    let vertex, fragment;
    try {
      vertex = shader(gl.VERTEX_SHADER, vertexSource);
      fragment = shader(gl.FRAGMENT_SHADER, fragmentSource);
      program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
    } finally {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error("Water program unavailable");
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform1i(gl.getUniformLocation(program, "letters"), 0);
    phaseUniform = gl.getUniformLocation(program, "phase");
    surfaceUniform = gl.getUniformLocation(program, "surface");
    dirty = true;
  };
  const resize = () => {
    const rect = label.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const ctx = mask.getContext("2d");
    const style = getComputedStyle(label);
    const font = () => {
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ctx.fontKerning = style.fontKerning;
      if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
    };
    font();
    const text = label.textContent;
    const metrics = ctx.measureText(text);
    // Variable-font optical sizing can give Canvas and HTML different advance
    // widths. Match the real label, then leave room for ink beyond that advance.
    const scaleX = metrics.width ? rect.width / metrics.width : 1;
    const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
    const baseline = (rect.height - ascent - descent) / 2 + ascent;
    const padX = Math.ceil(Math.max(2, parseFloat(style.fontSize) * 0.12,
      metrics.actualBoundingBoxLeft * scaleX,
      metrics.actualBoundingBoxRight * scaleX - rect.width) + 2);
    const padY = Math.ceil(Math.max(2,
      metrics.actualBoundingBoxAscent - baseline,
      baseline + metrics.actualBoundingBoxDescent - rect.height) + 2);
    const width = rect.width + padX * 2;
    const height = rect.height + padY * 2;
    canvas.width = mask.width = Math.ceil(width * ratio);
    canvas.height = mask.height = Math.ceil(height * ratio);
    canvas.style.left = `${-padX}px`;
    canvas.style.top = `${-padY}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(ratio, ratio);
    ctx.translate(padX, padY);
    ctx.scale(scaleX, 1);
    font();
    ctx.fillStyle = "white";
    ctx.fillText(text, 0, baseline);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    gl.uniform2f(surfaceUniform, width / rect.height, height / rect.height);
    dirty = false;
    return true;
  };
  const draw = (now) => {
    frame = 0;
    // Recheck at the frame boundary too: media changes and their events can
    // arrive in a different order when a browser enters forced-colors mode.
    if (staticText()) { stop(); plain(); return; }
    if (!alive || !visible || document.hidden || lost) return;
    try {
      if (!program) initialize();
      if (dirty && !resize()) return;
      if (previous) elapsed += Math.min(now - previous, 100);
      previous = now;
      gl.uniform1f(phaseUniform, (elapsed % 32000) / 32000 * Math.PI * 2);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!ink) {
        button.classList.add("has-water");
        ink = true;
      }
      frame = requestAnimationFrame(draw);
    } catch {
      failed = true;
      plain();
      release();
    }
  };
  const sync = () => {
    if (!alive || !fontsReady || !visible || document.hidden || staticText() || failed || lost) {
      stop();
      if (staticText()) plain();
      return;
    }
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const invalidate = () => { dirty = true; sync(); };
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  intersection.observe(button);
  const size = new ResizeObserver(invalidate);
  size.observe(label);
  addEventListener("resize", invalidate, on);
  document.fonts.addEventListener("loadingdone", invalidate, on);
  document.addEventListener("visibilitychange", sync, on);
  reduced.addEventListener("change", sync, on);
  contrast.addEventListener("change", sync, on);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    stop();
    plain();
  }, on);
  canvas.addEventListener("webglcontextrestored", () => {
    lost = failed = false;
    release();
    sync();
  }, on);
  document.fonts.ready.then(() => { if (alive) { fontsReady = true; sync(); } });
  return () => {
    alive = false;
    stop();
    ctl.abort();
    intersection.disconnect();
    size.disconnect();
    plain();
    release();
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
