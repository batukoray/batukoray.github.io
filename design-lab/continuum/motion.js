(() => {
 const river = document.querySelector('.river');
 const rail = river.querySelector('.thread-rail');
 const svg = rail.querySelector('svg');
 const base = svg.querySelector('.thread-track');
 const active = svg.querySelector('.thread-progress');
 const stops = [...river.querySelectorAll('[data-thread-stop]')];
 const chapters = stops.slice(1,-1);
 const links = [...river.querySelectorAll('.section-nav a')];
 const chapterLinks = new Map(chapters.map(chapter => [chapter, links.filter(link => chapter.querySelector(link.hash))]));
 let pathLength = 0;
 let frame = 0;
 let needsMeasure = false;
 let measuredGeometry = '';
 let threadNodes = [];
 let mobileThread = null;
 let lastRevealed = -1;
 let riverTop = 0;
 let riverHeight = 0;
 let chapterTops = [];
 let currentChapter;
 const touchViewport = matchMedia('(pointer:coarse)').matches;
 let viewportWidth = innerWidth;
 let viewportHeight = innerHeight;
 let finishHeight = innerHeight;
 // Mobile browser chrome changes innerHeight as the user scrolls. Measure the
 // stable viewport extremes so the thread does not move with the toolbar.
 function viewportMarker(unit) {
   const marker = document.createElement('span');
   marker.style.cssText = `position:fixed;top:0;left:0;width:0;height:100${unit};visibility:hidden;pointer-events:none`;
   marker.setAttribute('aria-hidden','true');
   document.body.append(marker);
   return marker;
 }
 const stableViewport = touchViewport && CSS.supports('height:100svh') && CSS.supports('height:100lvh')
   ? {small:viewportMarker('svh'), large:viewportMarker('lvh')}
   : null;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const nativeBackgroundTimeline = CSS.supports('animation-timeline: scroll(root block)') &&
   CSS.supports('animation-range: 0% 100%');
 const backgroundFields = [...document.querySelectorAll('.continuum-background > div')];
 const scrollBackgroundNames = new Set(['blue-drift','pearl-drift','cool-drift']);
 let backgroundAnimations = [];
 let lastBackgroundProgress = -1;

 // Older browsers seek the same paused CSS keyframes in the existing scroll frame.
 // Browsers with native timelines need no JavaScript updates for the background.
 function prepareBackground() {
   lastBackgroundProgress = -1;
   backgroundAnimations = nativeBackgroundTimeline || reduced.matches ? [] : backgroundFields
     .flatMap(field => field.getAnimations ? field.getAnimations() : [])
     .filter(animation => scrollBackgroundNames.has(animation.animationName))
     .map(animation => ({animation, duration: animation.effect.getTiming().duration}));
 }
 function updateBackground(scroll, range) {
   if (!backgroundAnimations.length) return;
   const progress = scroll / Math.max(1,range);
   if (progress === lastBackgroundProgress) return;
   lastBackgroundProgress = progress;
   for (const {animation, duration} of backgroundAnimations) animation.currentTime = progress * duration;
 }
 function progressAmount(top,height) {
   const amount = Math.min(1,Math.max(0,(viewportHeight*.45-top)/Math.max(1,height-viewportHeight*.1)));
   // Finish the path as the bottom of the document comes into view.
   const finish = Math.min(1,Math.max(0,1-(top+height-finishHeight)/Math.max(1,finishHeight*.45)));
   return amount+(1-amount)*finish;
 }
 // On touch screens the long SVG stroke stays static. Move a clipping window
 // and counter-translate the painted stroke so only the reveal edge moves.
 function prepareMobileThread(width, height) {
   const previous = mobileThread;
   if (mobileThread) {
     for (const animation of mobileThread.animations) animation.cancel();
     mobileThread.track.remove();
     mobileThread.clip.remove();
     mobileThread.tip.remove();
     mobileThread = null;
   }
   lastRevealed = -1;
   const useReveal = touchViewport || width <= 30;
   base.style.visibility = active.style.visibility = useReveal ? 'hidden' : '';
   if (!useReveal) return;

   const track = svg.cloneNode(false);
   track.classList.add('thread-static');
   const trackPath = base.cloneNode(true);
   trackPath.style.visibility = '';
   track.append(trackPath);
   const clip = document.createElement('div');
   clip.className = 'thread-reveal';
   const stroke = svg.cloneNode(false);
   const strokePath = active.cloneNode(true);
   strokePath.style.cssText = 'stroke-dasharray:none;stroke-dashoffset:0';
   stroke.append(strokePath);
   clip.append(stroke);
   const tip = document.createElement('span');
   tip.className = 'thread-tip';
   // The mobile curve is nearly vertical. Sample it once so the reveal can
   // locate the rounded stroke cap without SVG geometry calls during scroll.
   const count = Math.ceil(pathLength / 16);
   const curve = active.getAttribute('d');
   // A viewport-height change can move the opening dot while leaving the
   // curve itself identical. Reuse the exact samples in that case.
   const points = previous?.curve === curve && previous.length === pathLength
     ? previous.points
     : Array.from({length:count + 1},(_,index)=>active.getPointAtLength(pathLength * index / count));
   rail.prepend(track,clip,tip);
   mobileThread = {track,clip,stroke,tip,points,count,height,curve,length:pathLength,animations:[]};
   prepareMobileTimeline();
 }
 function revealTransforms(revealed) {
   const {points,count,height} = mobileThread;
   const position = revealed / pathLength * count;
   const index = Math.min(count - 1,Math.floor(position));
   const fraction = position - index;
   const a = points[index], b = points[index + 1];
   const x = a.x + (b.x - a.x) * fraction;
   const y = a.y + (b.y - a.y) * fraction;
   const remaining = height - y;
   return [
     `translate3d(0,${-remaining}px,0)`,
     `translate3d(0,${remaining}px,0)`,
     `translate3d(${x}px,${y}px,0)`
   ];
 }
 function prepareMobileTimeline() {
   if (!mobileThread) return;
   const {clip,stroke,tip,animations} = mobileThread;
   for (const animation of animations) animation.cancel();
   animations.length = 0;
   lastRevealed = -1;
   if (reduced.matches || typeof ScrollTimeline !== 'function' ||
       !('rangeEnd' in Animation.prototype)) return;
   // Use an absolute scroll range so the mobile browser toolbar cannot
   // rescale the animation while a finger is moving the page.
   const scroller = document.scrollingElement;
   const end = Math.min(scroller.scrollHeight - scroller.clientHeight,riverTop + riverHeight - finishHeight);
   if (end <= 0) return;
   const targets = [clip,stroke,tip];
   const keyframes = targets.map(()=>[]);
   const count = Math.ceil(end / 16);
   for (let index = 0; index <= count; index++) {
     const offset = index / count;
     const amount = index === count ? 1 : progressAmount(riverTop - end * offset,riverHeight);
     revealTransforms(amount * pathLength).forEach((transform,i)=>{
       keyframes[i].push({offset,transform});
     });
   }
   try {
     const timeline = new ScrollTimeline({source:scroller,axis:'block'});
     targets.forEach((target,index)=>{
       animations.push(target.animate(keyframes[index],{
         timeline,duration:'auto',fill:'both',rangeStart:'0px',rangeEnd:`${end}px`
       }));
     });
   } catch {
     // Older mobile engines still use the scroll handler and transform layers.
     for (const animation of animations) animation.cancel();
     animations.length = 0;
   }
 }
 function revealThread(revealed) {
   if (revealed === lastRevealed) return;
   lastRevealed = revealed;
   if (!mobileThread) {
     active.style.strokeDashoffset = String(pathLength - revealed);
     return;
   }
   if (mobileThread.animations.length) return;
   const [clipTransform,strokeTransform,tipTransform] = revealTransforms(revealed);
   mobileThread.clip.style.transform = clipTransform;
   mobileThread.stroke.style.transform = strokeTransform;
   mobileThread.tip.style.transform = tipTransform;
 }
 function measure() {
   if (stableViewport) {
     viewportHeight = stableViewport.small.getBoundingClientRect().height || innerHeight;
     finishHeight = stableViewport.large.getBoundingClientRect().height || viewportHeight;
   } else if (!touchViewport || viewportWidth !== innerWidth) {
     viewportHeight = finishHeight = innerHeight;
   }
   viewportWidth = innerWidth;
   const box = river.getBoundingClientRect();
   const railBox = rail.getBoundingClientRect();
   const width = Math.max(2,railBox.width), height = Math.max(1,railBox.height);
   riverTop = box.top + scrollY;
   riverHeight = box.height;
   chapterTops = [];
   const nodes = [{x:width * .5,y:0}];
   stops.forEach((stop,index) => {
     const rect = stop.getBoundingClientRect();
     if (index > 0 && index < stops.length - 1) chapterTops.push(rect.top + scrollY);
     const y = Math.min(height - .5,Math.max(.5,rect.top - box.top + Math.min(rect.height * .22,200)));
     nodes.push({x:width * (index % 2 ? .73 : .27),y});
   });
   nodes.push({x:width * .52,y:height});
   const openingAmount = progressAmount(riverTop,riverHeight);
   // A height-only toolbar resize often leaves the rail and all its stops
   // unchanged. Keep the existing SVG instead of rebuilding every path and dot.
   const geometry = [width,height,openingAmount * height,...nodes.map(node => node.y)]
     .map(value => Math.round(value * 64)).join(',');
   if (geometry === measuredGeometry) return;
   measuredGeometry = geometry;
   let d = `M ${nodes[0].x} ${nodes[0].y}`;
   const distances = [0];
   for(let i=1;i<nodes.length;i++){
     const a=nodes[i-1],b=nodes[i],mid=(a.y+b.y)/2;
     d += ` C ${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`;
     active.setAttribute('d',d);
     distances.push(active.getTotalLength());
   }
   svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
   base.setAttribute('d',d);
   pathLength = distances[distances.length-1];
   const openingDistance = pathLength * openingAmount;
   const openingPoint = active.getPointAtLength(openingDistance);
   for (const {circle} of threadNodes) circle.remove();
   threadNodes = nodes.slice(1,-1).map((node,index) => {
     const circle = document.createElementNS("http://www.w3.org/2000/svg","circle");
     const point = index===0 ? openingPoint : node;
     const distance = index===0 ? openingDistance : distances[index+1];
     circle.setAttribute("class","thread-node");
     circle.setAttribute("cx",point.x);
     circle.setAttribute("cy",point.y);
     circle.setAttribute("r",width<30?3:4.2);
     circle.dataset.stop = index;
     circle.dataset.distance = distance;
     svg.append(circle);
     return {circle, distance, reached:false};
   });
   active.style.strokeDasharray = `${pathLength} ${pathLength}`;
   prepareMobileThread(width,height);
 }
 function update() {
   const scroller = document.scrollingElement;
   const maxScroll = Math.max(0,scroller.scrollHeight-scroller.clientHeight);
   // Safari's elastic scrolling can report positions beyond the document.
   const clampedScroll = Math.min(maxScroll,Math.max(0,scrollY));
   const top = riverTop - clampedScroll;
   const amount = maxScroll > 0 && clampedScroll >= maxScroll - 1
     ? 1 : progressAmount(top,riverHeight);
   const revealed = reduced.matches ? pathLength : pathLength * amount;
   revealThread(revealed);
   const threshold = viewportHeight * .45 + clampedScroll;
   let chapter = null;
   for (let index = chapters.length - 1; index >= 0; index--) {
     if (chapterTops[index] <= threshold) {
       chapter = chapters[index];
       break;
     }
   }
   for (const node of threadNodes) {
     const reached = revealed >= node.distance;
     if (reached !== node.reached) {
       node.circle.classList.toggle("active",reached);
       node.reached = reached;
     }
   }
   if (chapter !== currentChapter) {
     const selected = chapterLinks.get(chapter) || [];
     for (const link of links) {
       if (selected.includes(link)) link.setAttribute('aria-current','location');
       else if (link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
     }
     currentChapter = chapter;
   }
   updateBackground(clampedScroll,maxScroll);
 }
 function flush() {
   frame = 0;
   if (needsMeasure) {
     needsMeasure = false;
     measure();
   }
   update();
 }
 function queue(){if(!frame)frame=requestAnimationFrame(flush);}
 function queueMeasure(){needsMeasure=true;queue();}
 if ('ResizeObserver' in window) {
   const observer = new ResizeObserver(queueMeasure);
   observer.observe(river);
   for (const stop of stops) observer.observe(stop);
   if (stableViewport) {
     observer.observe(stableViewport.small);
     observer.observe(stableViewport.large);
   }
 }
 // Toolbar movement resizes the visual viewport without changing the line's
 // layout. Real size changes are handled by the observed stable viewport.
 addEventListener('resize',()=>{
   if (!stableViewport || viewportWidth !== innerWidth) queueMeasure();
   else queue();
 },{passive:true});
 addEventListener('scroll',queue,{passive:true});
 if(touchViewport) window.visualViewport?.addEventListener('resize',queue,{passive:true});
 reduced.addEventListener?.('change',()=>{prepareBackground();prepareMobileTimeline();queue();});
 document.fonts.ready.then(queueMeasure);
 prepareBackground();
 measure();
 update();
})();
