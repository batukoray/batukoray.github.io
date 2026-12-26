(() => {
 function initialiseHeading(heading, isName) {
  if (!heading || !heading.textContent.trim()) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const forcedColors = matchMedia('(forced-colors: active)');
  const layer = document.createElement('span');
  layer.className = 'name-motion-layer';
  layer.setAttribute('aria-hidden', 'true');
  heading.append(layer);

  const baseWeight = 400;
  const peakWeight = 610;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const gaussian = distance => Math.exp(-.5 * distance * distance);
  const motionAllowed = () => !reduced.matches && !forcedColors.matches;
  let glyphs = [];
  let fontSize = 0;
  let titleDocumentTop = 0;
  let frame = 0;
  let measureNeeded = true;
  let visible = true;
  let lastTime = 0;
  let pointer = null;
  let pulse = null;
  let selecting = false;
  let titleSelected = false;
  let fontsReady = false;
  let playedIntro = false;
  let pendingPulse = false;
  let repeatTimer = 0;
  let returnPulseArmed = scrollY > 72;
  let layerActive = false;

  function showLayer(active) {
    if (active === layerActive) return;
    layerActive = active;
    heading.classList.toggle('name-in-motion', active);
    layer.classList.toggle('is-active', active);
  }

  function reset() {
    if (frame) cancelAnimationFrame(frame);
    clearRepeat();
    frame = 0;
    lastTime = 0;
    pulse = null;
    pendingPulse = false;
    pointer = null;
    for (const glyph of glyphs) {
      glyph.pressure = 0;
      glyph.lean = 0;
      glyph.renderedAmount = undefined;
      glyph.renderedLean = undefined;
      if (glyph.renderedTransform !== undefined) glyph.element.style.transform = '';
      if (glyph.renderedWeight !== baseWeight) glyph.element.style.fontWeight = String(baseWeight);
      if (glyph.renderedAccent !== undefined) glyph.element.style.removeProperty('--name-accent');
      glyph.renderedTransform = undefined;
      glyph.renderedWeight = baseWeight;
      glyph.renderedAccent = undefined;
    }
    showLayer(false);
  }

  function clearRepeat() {
    if (repeatTimer) clearTimeout(repeatTimer);
    repeatTimer = 0;
  }

  function scheduleRepeat() {
    if (!isName) return;
    clearRepeat();
    repeatTimer = setTimeout(() => {
      repeatTimer = 0;
      pendingPulse = true;
      queue();
    }, 6000);
  }

  // Use text ranges from the browser's actual layout. Each animated character
  // starts at its original advance, including kerning and responsive line breaks.
  function measure() {
    measureNeeded = false;
    showLayer(false);
    const box = heading.getBoundingClientRect();
    const style = getComputedStyle(heading);
    fontSize = parseFloat(style.fontSize);
    titleDocumentTop = box.top + scrollY;
    heading.style.setProperty('--title-ink', style.color);
    for (const property of ['font-family', 'font-size', 'font-style', 'font-weight',
      'line-height', 'letter-spacing', 'font-kerning', 'font-optical-sizing', 'font-feature-settings']) {
      layer.style.setProperty(property, style.getPropertyValue(property));
    }

    const range = document.createRange();
    const entries = [];
    const fragment = document.createDocumentFragment();
    layer.replaceChildren();
    const textNodes = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    for (let source = textNodes.nextNode(); source; source = textNodes.nextNode()) {
      let offset = 0;
      for (const character of source.data) {
        const start = offset;
        offset += character.length;
        if (/\s/u.test(character)) continue;
        range.setStart(source, start);
        range.setEnd(source, offset);
        const bounds = range.getBoundingClientRect();
        const element = document.createElement('span');
        element.className = 'name-motion-glyph';
        element.textContent = character;
        fragment.append(element);
        entries.push({element, bounds, pressure:0, lean:0, renderedWeight:baseWeight});
      }
    }
    layer.replaceChildren(fragment);

    // Read all normal metrics before writing positions. Measure the second
    // weight once, so the live deformation never needs to measure text again.
    for (const glyph of entries) {
      range.selectNodeContents(glyph.element);
      glyph.normal = range.getBoundingClientRect();
    }
    for (const glyph of entries) glyph.element.style.fontWeight = String(peakWeight);
    for (const glyph of entries) {
      range.selectNodeContents(glyph.element);
      glyph.boldWidth = range.getBoundingClientRect().width;
    }
    for (const glyph of entries) {
      const {element, bounds, normal} = glyph;
      element.style.left = `${bounds.left - normal.left}px`;
      element.style.top = `${bounds.top - normal.top}px`;
      element.style.fontWeight = String(baseWeight);
      glyph.x = bounds.left + bounds.width / 2 - box.left;
      glyph.y = bounds.top + bounds.height / 2 - box.top;
      glyph.widthRatio = normal.width > 0 ? glyph.boldWidth / normal.width : 1;
      // Render the measured glyph with generated content so the heading's
      // actual text remains singular and selectable during the animation.
      element.dataset.letter = element.textContent;
      element.textContent = '';
    }
    glyphs = entries;
  }

  function queue() {
    if (!frame && fontsReady && visible && !document.hidden && !selecting && !titleSelected && motionAllowed()) {
      frame = requestAnimationFrame(draw);
    }
  }

  function travelingWave(index, center, radius, strength) {
    const distance = (index - center) / radius;
    const pressure = strength === 0 ? 0 : strength * gaussian(distance);
    return {pressure, lean:clamp(-distance, -1, 1)};
  }

  function draw(now) {
    frame = 0;
    if (!visible || selecting || titleSelected || !motionAllowed()) {
      reset();
      return;
    }
    const box = heading.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= innerHeight) {
      reset();
      return;
    }
    if (measureNeeded) measure();
    if (!playedIntro) {
      playedIntro = true;
      if (isName && scrollY < 20) pendingPulse = true;
    }
    if (pendingPulse) {
      pendingPulse = false;
      pulse = {start:now + (isName ? 100 : 80), duration:Math.max(1350, glyphs.length * 65), origin:-2};
      scheduleRepeat();
    } else if (isName && !repeatTimer) {
      scheduleRepeat();
    }

    // Frame-rate-independent damping, including on 120 Hz touch displays.
    const dt = lastTime ? Math.min(50, now - lastTime) : 16;
    lastTime = now;
    const damping = 1 - Math.exp(-dt / 72);
    const scrollProgress = isName ? clamp(scrollY / Math.max(1, titleDocumentTop + box.height), 0, 1) : 0;
    const scrollStrength = .7 * Math.sin(Math.PI * scrollProgress);
    const scrollCenter = scrollProgress * (glyphs.length + 5) - 2.5;
    let pulseProgress = 0;
    if (pulse) {
      pulseProgress = clamp((now - pulse.start) / pulse.duration, 0, 1);
      if (pulseProgress >= 1) pulse = null;
    }
    const pulseStrength = pulse ? Math.sin(Math.PI * pulseProgress) : 0;
    const pulseCenter = pulse
      ? (pulse.radial ? pulseProgress * 7 : pulse.origin + pulseProgress * (glyphs.length + 4 - pulse.origin))
      : 0;
    const pointerWidth = Math.max(1, fontSize * .78);
    const pointerHeight = Math.max(1, fontSize * .60);
    let moving = Boolean(pulse);
    let active = false;

    for (let index = 0; index < glyphs.length; index++) {
      const glyph = glyphs[index];
      // A scroll wave crosses the name once, in either direction. The pointer
      // adds local pressure without changing the scroll position or text layout.
      let target = travelingWave(index, scrollCenter, 1.6, scrollStrength);
      if (pulse) {
        const wave = pulse.radial
          ? travelingWave(Math.abs(index - pulse.origin), pulseCenter, 1.2, pulseStrength)
          : travelingWave(index, pulseCenter, 1.4, pulseStrength);
        if (pulse.radial && index < pulse.origin) wave.lean *= -1;
        if (wave.pressure > target.pressure) target = wave;
      }
      if (pointer) {
        const dx = (glyph.x + box.left - pointer.x) / pointerWidth;
        const dy = (glyph.y + box.top - pointer.y) / pointerHeight;
        const pressure = gaussian(Math.hypot(dx, dy));
        if (pressure > target.pressure) target = {pressure, lean:clamp(dx, -1, 1)};
      }

      const targetLean = target.lean * target.pressure;
      glyph.pressure += (target.pressure - glyph.pressure) * damping;
      glyph.lean += (targetLean - glyph.lean) * damping;
      if (Math.abs(glyph.pressure - target.pressure) < .003) glyph.pressure = target.pressure;
      if (Math.abs(glyph.lean - targetLean) < .003) glyph.lean = targetLean;
      const amount = glyph.pressure < .008 ? 0 : glyph.pressure;
      const lean = amount ? glyph.lean : 0;
      if (Math.abs(glyph.pressure - target.pressure) >= .003 ||
          Math.abs(glyph.lean - targetLean) >= .003) moving = true;
      if (amount) active = true;

      // The damping calculation still runs every frame. A settled glyph has
      // identical output, so skip formatting its transform and CSS values.
      if (amount === glyph.renderedAmount && lean === glyph.renderedLean) continue;
      glyph.renderedAmount = amount;
      glyph.renderedLean = lean;

      // Keep the original letter advances as weight changes. Movement is
      // bounded within the heading, with the strongest lift near the pointer.
      const weight = baseWeight + Math.round((peakWeight - baseWeight) * amount / 3) * 3;
      const scaleX = 1 / (1 + (glyph.widthRatio - 1) * amount);
      const transform = `translate3d(${(lean * fontSize * .035).toFixed(2)}px,${(-amount * fontSize * .095).toFixed(2)}px,0) rotate(${(lean * 4.5).toFixed(2)}deg) scale(${scaleX.toFixed(4)},${(1 + amount * .065).toFixed(4)})`;
      const accent = Math.round(amount * 62);
      if (transform !== glyph.renderedTransform) {
        glyph.element.style.transform = transform;
        glyph.renderedTransform = transform;
      }
      if (weight !== glyph.renderedWeight) {
        glyph.element.style.fontWeight = String(weight);
        glyph.renderedWeight = weight;
      }
      if (accent !== glyph.renderedAccent) {
        glyph.element.style.setProperty('--name-accent', `${accent}%`);
        glyph.renderedAccent = accent;
      }
    }
    showLayer(active);
    if (moving) queue();
    else lastTime = 0;
  }

  heading.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || selecting) return;
    pointer = {x:event.clientX, y:event.clientY};
    queue();
  }, {passive:true});
  heading.addEventListener('pointerleave', () => { pointer = null; queue(); }, {passive:true});
  heading.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') {
      const box = heading.getBoundingClientRect();
      const nearest = glyphs.reduce((best, glyph, index) => {
        const distance = Math.hypot(glyph.x + box.left - event.clientX, glyph.y + box.top - event.clientY);
        return distance < best.distance ? {index, distance} : best;
      }, {index:0, distance:Infinity});
      pulse = {start:performance.now(), duration:920, origin:nearest.index, radial:true};
      queue();
    } else {
      selecting = true;
      reset();
    }
  }, {passive:true});
  window.addEventListener('pointerup', () => {
    if (!selecting) return;
    selecting = false;
    if (window.getSelection()?.isCollapsed) queue();
  }, {passive:true});
  window.addEventListener('pointercancel', () => { selecting = false; pointer = null; queue(); }, {passive:true});
  window.addEventListener('scroll', () => {
    if (isName) {
      // Re-arm away from the top so elastic scrolling and tiny movements near
      // zero cannot repeatedly start the entrance wave.
      if (scrollY > 72) returnPulseArmed = true;
      else if (scrollY <= 2 && returnPulseArmed) {
        returnPulseArmed = false;
        clearRepeat();
        pendingPulse = true;
      }
      queue();
    } else if (pointer || pulse) queue();
  }, {passive:true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); else queue(); });
  document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    const selected = Boolean(selection && !selection.isCollapsed &&
      (heading.contains(selection.anchorNode) || heading.contains(selection.focusNode)));
    if (selected === titleSelected) return;
    titleSelected = selected;
    if (selected) reset();
    else queue();
  });

  const queueMeasure = () => { measureNeeded = true; queue(); };
  if ('ResizeObserver' in window) new ResizeObserver(queueMeasure).observe(heading);
  else window.addEventListener('resize', queueMeasure, {passive:true});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) queue();
      else reset();
    }).observe(heading);
  }
  const preferenceChanged = () => {
    if (motionAllowed()) queueMeasure();
    else reset();
  };
  reduced.addEventListener?.('change', preferenceChanged);
  forcedColors.addEventListener?.('change', preferenceChanged);
  document.fonts.ready.then(() => {
    fontsReady = true;
    queueMeasure();
  });
 }

 initialiseHeading(document.querySelector('.flow-title h1[data-source="name"]'), true);
 for (const heading of document.querySelectorAll('.flow-chapter h2, .flow-close h2')) {
   initialiseHeading(heading, false);
 }
})();
