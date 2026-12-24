(() => {
 const river = document.querySelector('.river');
 const rail = river.querySelector('.thread-rail');
 const svg = rail.querySelector('svg');
 const base = svg.querySelector('.thread-track');
 const active = svg.querySelector('.thread-progress');
 const stops = [...river.querySelectorAll('[data-thread-stop]')];
 const links = [...river.querySelectorAll('.section-nav a')];
 let pathLength = 0;
 let frame = 0;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
   svg.querySelectorAll(".thread-node").forEach(circle=>circle.remove());
   nodes.slice(1,-1).forEach((node,index)=>{const circle=document.createElementNS("http://www.w3.org/2000/svg","circle");const point=index===0?openingPoint:node;circle.setAttribute("class","thread-node");circle.setAttribute("cx",point.x);circle.setAttribute("cy",point.y);circle.setAttribute("r",width<30?3:4.2);circle.dataset.stop=index;circle.dataset.distance=index===0?openingDistance:distances[index+1];svg.append(circle);});
   active.style.strokeDasharray = `${pathLength} ${pathLength}`;
   update();
 }
 function update() {
   frame=0;
   const rect=river.getBoundingClientRect();
   const amount=progressAmount(rect.top,rect.height);
   const revealed = reduced.matches ? pathLength : pathLength * amount;
   active.style.strokeDashoffset=String(pathLength-revealed);
   const chapter = stops.slice(1,-1).reduce((found,section) => section.getBoundingClientRect().top <= innerHeight * .45 ? section : found,null);
   svg.querySelectorAll(".thread-node").forEach(circle=>circle.classList.toggle("active",revealed>=Number(circle.dataset.distance)));
   links.forEach(link => chapter?.querySelector(link.hash) ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'));
 }
 function queue(){if(!frame)frame=requestAnimationFrame(update);}
 if('ResizeObserver' in window)new ResizeObserver(measure).observe(river);
 addEventListener('resize',measure,{passive:true});
 addEventListener('scroll',queue,{passive:true});
 reduced.addEventListener?.('change',queue);
 document.fonts.ready.then(measure);
 measure();
})();
