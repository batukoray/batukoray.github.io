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
 let threadNodes = [];
 let currentChapter;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const nativeBackgroundTimeline = CSS.supports('animation-timeline: scroll(root block)') &&
   CSS.supports('animation-range: 0% 100%');
 const backgroundFields = [...document.querySelectorAll('.continuum-background > div')];
 let backgroundAnimations = [];

 // Older browsers seek the same paused CSS keyframes in the existing scroll frame.
 // Browsers with native timelines need no JavaScript updates for the background.
 function prepareBackground() {
   backgroundAnimations = nativeBackgroundTimeline || reduced.matches ? [] : backgroundFields
     .flatMap(field => field.getAnimations ? field.getAnimations() : [])
     .map(animation => ({animation, duration: animation.effect.getTiming().duration}));
 }
 function updateBackground() {
   if (!backgroundAnimations.length) return;
   const scroller = document.scrollingElement;
   const range = scroller.scrollHeight-scroller.clientHeight;
   const progress = Math.min(1,Math.max(0,scroller.scrollTop/Math.max(1,range)));
   for (const {animation, duration} of backgroundAnimations) animation.currentTime = progress * duration;
 }
 function progressAmount(top,height) {
   const amount = Math.min(1,Math.max(0,(innerHeight*.45-top)/Math.max(1,height-innerHeight*.1)));
   // Finish the path as the bottom of the document comes into view.
   const finish = Math.min(1,Math.max(0,1-(top+height-innerHeight)/Math.max(1,innerHeight*.45)));
   return amount+(1-amount)*finish;
 }
 function measure() {
   const box = river.getBoundingClientRect();
   const railBox = rail.getBoundingClientRect();
   const width = Math.max(2,railBox.width), height = Math.max(1,railBox.height);
   const nodes = [{x:width * .5,y:0}];
   stops.forEach((stop,index) => {
     const rect = stop.getBoundingClientRect();
     const y = Math.min(height - .5,Math.max(.5,rect.top - box.top + Math.min(rect.height * .22,200)));
     nodes.push({x:width * (index % 2 ? .73 : .27),y});
   });
   nodes.push({x:width * .52,y:height});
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
   const openingDistance = pathLength * progressAmount(box.top + scrollY,box.height);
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
   update();
 }
 function update() {
   frame=0;
   const rect=river.getBoundingClientRect();
   const amount=progressAmount(rect.top,rect.height);
   const revealed = reduced.matches ? pathLength : pathLength * amount;
   active.style.strokeDashoffset=String(pathLength-revealed);
   const threshold = innerHeight * .45;
   let chapter = null;
   for (let index = chapters.length - 1; index >= 0; index--) {
     if (chapters[index].getBoundingClientRect().top <= threshold) {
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
   updateBackground();
 }
 function queue(){if(!frame)frame=requestAnimationFrame(update);}
 if('ResizeObserver' in window)new ResizeObserver(measure).observe(river);
 addEventListener('resize',measure,{passive:true});
 addEventListener('scroll',queue,{passive:true});
 reduced.addEventListener?.('change',()=>{prepareBackground();queue();});
 document.fonts.ready.then(measure);
 prepareBackground();
 measure();
})();
