import {rawURL} from './catalog.mjs';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
export async function openReader(host, record, commit) {
 const url=rawURL(record.path,commit), ext=record.path.split('.').pop().toLowerCase();
 const status=el('p','Loading document…','status');host.append(status);
 const link=el('a','Open original on GitHub');link.href=`https://github.com/batukoray/batu-academia/blob/${commit}/${record.path.split('/').map(encodeURIComponent).join('/')}`;link.target='_blank';link.rel='noopener noreferrer';
 const download=el('a','Download');download.href=url;download.target='_blank';download.rel='noopener noreferrer';
 const links=el('div',undefined,'reader-links');links.append(link,download);host.append(links);
 try {
  if(ext==='pdf') {
   const pdfjs=await import('../vendor/pdfjs/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdfjs/pdf.worker.mjs',import.meta.url).href;
   const pdf=await pdfjs.getDocument({url,cMapUrl:new URL('../vendor/pdfjs/cmaps/',import.meta.url).href,cMapPacked:true,standardFontDataUrl:new URL('../vendor/pdfjs/standard_fonts/',import.meta.url).href}).promise;
   const stored=key=>{try{return Number(localStorage.getItem(key))||0}catch{return 0}};
   let page=Math.max(1,Math.min(pdf.numPages,stored('academia-page:'+record.path)||1)), zoom=1, task;
   const bar=el('div',undefined,'reader-toolbar'), prev=el('button','Previous'), next=el('button','Next'), pageLabel=el('span'), minus=el('button','−'), plus=el('button','+'), fit=el('button','Fit width'), full=el('button','Expand'), bookmark=el('button','Bookmark page');
   for(const b of [prev,next,minus,plus,fit,full,bookmark])b.type='button';
   const canvas=el('canvas');canvas.setAttribute('aria-label','PDF page');const sheet=el('div',undefined,'pdf-sheet');sheet.append(canvas);host.append(bar,sheet);
   bar.append(prev,pageLabel,next,minus,plus,fit,full,bookmark);
   async function draw(){
    if(task) {task.cancel();try{await task.promise}catch{}};
    const p=await pdf.getPage(page), base=p.getViewport({scale:1});
    const width=Math.max(220,Math.min(sheet.clientWidth-20,1100)); const scale=width/base.width*zoom; const vp=p.getViewport({scale});const pixel=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(vp.width*pixel);canvas.height=Math.round(vp.height*pixel);canvas.style.width=`${vp.width}px`;canvas.style.height=`${vp.height}px`;
    pageLabel.textContent=`Page ${page} of ${pdf.numPages}`;prev.disabled=page===1;next.disabled=page===pdf.numPages;status.textContent='Rendering page…';
    try{localStorage.setItem('academia-page:'+record.path,String(page))}catch{}
    task=p.render({canvasContext:canvas.getContext('2d'),viewport:vp,transform:[pixel,0,0,pixel,0,0]});try{await task.promise;status.textContent=''}catch(e){if(e.name!=='RenderingCancelledException')throw e}
   }
   prev.onclick=()=>{page--;draw()};next.onclick=()=>{page++;draw()};minus.onclick=()=>{zoom=Math.max(.5,zoom-.2);draw()};plus.onclick=()=>{zoom=Math.min(3,zoom+.2);draw()};fit.onclick=()=>{zoom=1;draw()};full.onclick=()=>host.requestFullscreen?.();
   bookmark.onclick=()=>{try{localStorage.setItem('academia-bookmark:'+record.path,String(page));bookmark.textContent=`Bookmarked page ${page}`}catch{bookmark.textContent='Bookmark unavailable'}};
   const saved=stored('academia-bookmark:'+record.path);if(saved>=1&&saved<=pdf.numPages){const go=el('button',`Go to bookmark (page ${saved})`);go.onclick=()=>{page=saved;draw()};bar.append(go)}
   await draw();
  } else if(['md','txt'].includes(ext)) {const r=await fetch(url);if(!r.ok)throw Error('Download failed');const pre=el('pre',await r.text());host.append(pre);status.remove()}
  else {const img=el('img');img.alt=record.parts.at(-1);img.src=url;img.className='reader-image';host.append(img);status.remove()}
 }catch(e){status.textContent='The document could not be displayed here. Use the original or download link.';console.error(e)}
}
