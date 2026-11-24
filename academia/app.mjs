import {validCatalog,records,search} from './modules/catalog.mjs';
import {refreshCatalog} from './modules/repository.mjs';
const app=document.querySelector('#app');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const route=(params={})=>{const u=new URL(location.href);u.search='';for(const [k,v] of Object.entries(params))if(v)u.searchParams.set(k,v);u.hash='';return u.pathname+u.search};
const nav=(text,params,cls)=>{let a=el('a',text,cls);a.href=route(params);return a};
function art(id){
 const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 360 190');svg.setAttribute('class','art');svg.setAttribute('aria-hidden','true');
 function path(d,opacity=1){let p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('opacity',opacity);svg.append(p)}
 if(id==='mathematics'){for(let j=-5;j<=5;j++){let d='';for(let i=-30;i<=30;i++){let x=i/8,y=j/2,z=1.8*Math.exp(-(x*x+y*y)/5);let X=180+24*x+18*y,Y=130+7*y-7*x-34*z;d+=(i===-30?'M':'L')+X.toFixed(1)+' '+Y.toFixed(1)}path(d,.75)}for(let i=-5;i<=5;i++){let d='';for(let j=-30;j<=30;j++){let x=i/2,y=j/8,z=1.8*Math.exp(-(x*x+y*y)/5);d+=(j===-30?'M':'L')+(180+24*x+18*y).toFixed(1)+' '+(130+7*y-7*x-34*z).toFixed(1)}path(d,.75)}}
 if(id==='ai'){
  // A feed-forward network: every node connects to the next layer.
  const layers=[[68,3],[140,5],[220,5],[292,3]];
  const node=(layer,index)=>{const [x,count]=layers[layer];return [x,95+(index-(count-1)/2)*27]};
  for(let layer=0;layer<layers.length-1;layer++)for(let i=0;i<layers[layer][1];i++)for(let j=0;j<layers[layer+1][1];j++){
   const [x,y]=node(layer,i),[u,v]=node(layer+1,j);path(`M${x} ${y} L${u} ${v}`,.25);
  }
  for(let layer=0;layer<layers.length;layer++)for(let i=0;i<layers[layer][1];i++){
   const [x,y]=node(layer,i),circle=document.createElementNS(ns,'circle');circle.setAttribute('cx',x);circle.setAttribute('cy',y);circle.setAttribute('r','5');circle.setAttribute('fill','#e4edf0');svg.append(circle);
  }
 }
 if(id==='cs'){
  // An early desktop computer: CRT monitor, keyboard, and a disk drive.
  path('M101 30 H259 Q267 30 267 38 V118 Q267 125 259 125 H101 Q93 125 93 118 V38 Q93 30 101 30 Z');
  path('M109 43 H251 Q255 43 255 48 V99 Q255 103 251 103 H109 Q105 103 105 99 V48 Q105 43 109 43 Z');
  path('M117 57 L127 65 L117 73 M134 74 H149');
  path('M104 114 H174 M230 114 H253 M108 111 V117 M112 111 V117');
  path('M104 125 L84 150 H276 L256 125 M84 150 L91 158 H269 L276 150');
  for(let row=0;row<3;row++){
   const y=130+row*5, left=107-row*3, right=253+row*3;path(`M${left} ${y} H${right}`,.7);
   for(let col=0;col<10;col++){const x=left+8+col*((right-left-16)/9);path(`M${x.toFixed(1)} ${y} l-1 3`,.65)}
  }
  path('M144 147 H216');
 }
 if(id==='physics'){for(let k=0;k<5;k++){let d='';for(let i=0;i<=160;i++){const x=30+i*1.875,y=95+26*Math.sin(i*Math.PI/40+k*Math.PI/4);d+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}path(d,.5+k*.1)}path('M30 95 H330',.3)}
 if(id==='social'){path('M48 150 H312 M65 142 H295 M82 54 L180 18 L278 54 M74 58 H286 M80 64 H280 M88 70 V139 M116 70 V139 M148 70 V139 M180 70 V139 M212 70 V139 M244 70 V139 M272 70 V139 M80 139 H280 M94 70 V139 M122 70 V139 M154 70 V139 M186 70 V139 M218 70 V139 M250 70 V139 M278 70 V139')}
 return svg;
}
let catalog,categories,policy,items=[],searchItems=[];
function updateItems(){
 items=records(catalog,categories,policy);const nodes=new Map();
 for(const c of categories)nodes.set(JSON.stringify([c.id]),{subject:c.name,kind:'Subject',parts:[c.name],target:{subject:c.id},searchTitle:c.name});
 for(const f of items){for(let i=1;i<f.parts.length;i++){const parts=f.parts.slice(0,i), key=JSON.stringify([f.category,...parts]);if(!nodes.has(key))nodes.set(key,{subject:f.subject,kind:'Collection',parts,target:{subject:f.category,folder:parts.join('/')},searchTitle:parts.at(-1)})}}
 searchItems=[...nodes.values(),...items.map(f=>({...f,target:{doc:f.path},searchTitle:documentTitle(f.parts.at(-1))}))];
}
function breadcrumb(parts){const b=el('nav',undefined,'breadcrumbs');b.setAttribute('aria-label','Breadcrumb');parts.forEach((x,i)=>{if(i)b.append(el('span','/'));b.append(x.params?nav(x.text,x.params):el('span',x.text))});return b}
function heading(title){const section=el('div',undefined,'section-head');section.append(el('h2',title));return section}
function row(title,detail,params){const a=nav('',params,'row'),left=el('span');left.append(el('strong',title),el('small',detail));a.append(left);return a}
function searchControl(initial='') {
 const area=el('div',undefined,'search-area'),form=el('form',undefined,'search-box');
 form.setAttribute('role','search');form.autocomplete='off';
 const input=el('input');input.id='search';input.type='search';input.dataset.librarySearch='';input.autocomplete='off';input.spellcheck=false;input.value=initial;
 input.placeholder='Search courses, notes, exams...';input.setAttribute('aria-label','Search courses, notes, and exams');input.setAttribute('aria-controls','live-search-results');
 const submit=el('button','⌕');submit.type='submit';submit.setAttribute('aria-label','Show search results');form.append(input,submit);
 const results=el('section',undefined,'live-search');results.id='live-search-results';results.setAttribute('aria-label','Search results');results.hidden=true;
 const summary=el('p',undefined,'search-summary');summary.setAttribute('role','status');summary.setAttribute('aria-live','polite');
 const list=el('div',undefined,'search-results');results.append(summary,list);area.append(form,results);
 let dismissed=false, expanded=false;
 function update(){
  const query=input.value.trim();list.replaceChildren();
  if(!query){results.hidden=true;summary.textContent='';return}
  const found=search(searchItems,query),shown=expanded?found:found.slice(0,8);summary.textContent=found.length ? `${found.length} ${found.length===1?'result':'results'}${found.length>shown.length?`, showing ${shown.length}`:''}` : 'No matching resources';
  for(const f of shown){const link=nav('',f.target,'search-result');const parent=f.parts.slice(0,-1).join(' / ');link.append(el('strong',f.searchTitle),el('small',[f.kind,f.subject,parent].filter(Boolean).join(' · ')));list.append(link)}
  if(!expanded&&found.length>shown.length){const more=el('button',`Show all ${found.length} results`,'search-more');more.type='button';more.addEventListener('click',()=>{input.focus();expanded=true;update();list.querySelectorAll('a')[shown.length]?.focus()});list.append(more)}
  results.hidden=dismissed;
 }
 input.addEventListener('input',()=>{dismissed=false;expanded=false;update()});
 input.addEventListener('focus',()=>{dismissed=false;update()});
 input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!results.hidden){const first=list.querySelector('a');if(first){e.preventDefault();first.focus()}}else if(e.key==='Escape'){dismissed=true;results.hidden=true}});
 results.addEventListener('keydown',e=>{if(e.key==='Escape'){dismissed=true;results.hidden=true;input.focus();dismissed=true;results.hidden=true}});
 area.addEventListener('focusout',e=>{if(!area.contains(e.relatedTarget)){dismissed=true;results.hidden=true}});
 form.addEventListener('submit',e=>{e.preventDefault();dismissed=false;update()});
 area.updateResults=update;return area;
}
function documentTitle(name){return name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ')}
function displayName(name){const m=name.match(/^(.*?)\s*-\s*([A-Za-z]{2,}\s*\d+[A-Za-z]?)$/);return m?[m[1],m[2].replace(/([A-Za-z])\s*(\d)/,'$1 $2')]:[name,'']}
function showHome(){
 const hero=el('section',undefined,'hero'),intro=el('div');intro.append(el('div','A library for learning','eyebrow'),el('h1',"Batu's Academia."),el('p','For the student who asks why four times in a row.'));const control=searchControl();hero.append(intro,control);app.append(hero);
 const section=el('section');section.append(heading('Explore by subject'));const grid=el('div',undefined,'directory');for(const c of categories){const a=nav('',{subject:c.id},'subject');a.append(art(c.id),el('h3',c.name),el('small',`${items.filter(i=>i.category===c.id).length} available resources`));grid.append(a)}section.append(grid);app.append(section);
 const recent=el('section',undefined,'recent');recent.append(heading('From the library'));const rows=el('div',undefined,'rows');for(const f of items.slice(0,6))rows.append(row(documentTitle(f.parts.at(-1)),`${f.subject} · ${f.kind}`,{doc:f.path}));if(!items.length)rows.append(el('p','No approved materials are available yet.'));recent.append(rows);app.append(recent);
}
function subjectView(c,folder=''){
 let paths=folder?folder.split('/'):[];const crumbs=[{text:'Academia',params:{}},{text:c.name,params:paths.length?{subject:c.id}:null}];paths.forEach((x,i)=>crumbs.push({text:x,params:i<paths.length-1?{subject:c.id,folder:paths.slice(0,i+1).join('/')}:null}));const view=el('section',undefined,'view');view.append(breadcrumb(crumbs));const [name,code]=displayName(paths.at(-1)||c.name);view.append(el('h1',name));if(code)view.append(el('p',code,'label'));
 const subset=items.filter(x=>x.category===c.id && paths.every((p,i)=>x.parts[i]===p));const directories=new Map(),files=[];
 for(const f of subset){const next=f.parts[paths.length];if(f.parts.length>paths.length+1){if(!directories.has(next))directories.set(next,0);directories.set(next,directories.get(next)+1)}else if(next)files.push(f)}
 const rows=el('div',undefined,'rows');for(const [dir,count] of [...directories].sort((a,b)=>a[0].localeCompare(b[0]))){let [title,courseCode]=displayName(dir);rows.append(row(title,courseCode||`${count} resources`,{subject:c.id,folder:[...paths,dir].join('/')}))}for(const f of files.sort((a,b)=>a.path.localeCompare(b.path)))rows.append(row(documentTitle(f.parts.at(-1)),`${f.kind} · ${f.parts.at(-1)}`,{doc:f.path}));if(!subset.length)rows.append(el('p','No approved materials are available in this subject yet.'));view.append(rows);app.append(view)
}
function documentView(f){const view=el('section',undefined,'view'),c=categories.find(x=>x.id===f.category);let crumbs=[{text:'Academia',params:{}},{text:c.name,params:{subject:c.id}}];f.parts.slice(0,-1).forEach((p,i)=>crumbs.push({text:p,params:{subject:c.id,folder:f.parts.slice(0,i+1).join('/')}}));crumbs.push({text:f.parts.at(-1)});view.append(breadcrumb(crumbs),el('h1',documentTitle(f.parts.at(-1))),el('p',`${f.kind} · ${f.path}`,'status'));const reader=el('div',undefined,'reader');view.append(reader);app.append(view);if(f.externalURL){const link=el('a','Open the authorized external resource');link.href=f.externalURL;link.target='_blank';link.rel='noopener noreferrer';reader.append(link)}else import('./modules/reader.mjs').then(m=>m.openReader(reader,f,catalog.commitSha))}
function searchView(q){history.replaceState(null,'',location.pathname);const view=el('section',undefined,'view');view.append(breadcrumb([{text:'Academia',params:{}},{text:'Search'}]),el('h1','Search'));const control=searchControl(q);view.append(control);app.append(view);control.updateResults()}
function render(){app.replaceChildren();document.title="Batu's Academia";const p=new URLSearchParams(location.search);if(p.has('doc')){const f=items.find(x=>x.path===p.get('doc')||x.aliases.includes(p.get('doc')));if(f)document.title=documentTitle(f.parts.at(-1))+" | Batu's Academia"}else if(p.has('subject')){const c=categories.find(x=>x.id===p.get('subject'));if(c)document.title=(p.get('folder')?.split('/').at(-1)||c.name)+" | Batu's Academia"}else if(p.has('q'))document.title="Search | Batu's Academia";if(p.has('doc')){const f=items.find(x=>x.path===p.get('doc')||x.aliases.includes(p.get('doc')));if(f)documentView(f);else{const v=el('section',undefined,'view');v.append(el('h1','Document unavailable'),el('p','This document may have moved or is not approved for publication.'),nav('Return to the library',{}));app.append(v)}}else if(p.has('q'))searchView(p.get('q'));else if(p.has('subject')){const c=categories.find(x=>x.id===p.get('subject'));if(c)subjectView(c,p.get('folder')||'');else showHome()}else showHome()}
async function init(){try{const responses=await Promise.all(['catalog.json','categories.json','publishing-policy.json'].map(p=>fetch(p).then(r=>{if(!r.ok)throw Error(p);return r.json()})));[catalog,categories,policy]=responses;if(!validCatalog(catalog))throw Error('Invalid catalog');try{const cached=JSON.parse(localStorage.getItem('academia-catalog-v1'));if(validCatalog(cached)&&Date.parse(cached.syncedAt)>Date.parse(catalog.syncedAt))catalog=cached}catch{}updateItems();render();if(location.hash==='#search')document.querySelector('[data-library-search]')?.focus();let last=0;try{last=Number(localStorage.getItem('academia-checked'))||0}catch{}if(Date.now()-last>3600000){refreshCatalog().then(fresh=>{const changed=fresh.commitSha!==catalog.commitSha;catalog=fresh;updateItems();try{localStorage.setItem('academia-catalog-v1',JSON.stringify(fresh));localStorage.setItem('academia-checked',String(Date.now()))}catch{}if(changed){const active=document.activeElement;if(active?.matches('[data-library-search]'))active.dispatchEvent(new Event('input'));else render()}}).catch(e=>console.warn('Using saved catalog:',e.message))}}catch(e){console.error(e);app.replaceChildren(el('p','The library catalog could not be loaded. Please try again later.'))}}
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();const input=document.querySelector('[data-library-search]');if(input)input.focus();else location.href=route({})+'#search'}});document.querySelector('#search-link').addEventListener('click',e=>{const input=document.querySelector('[data-library-search]');if(input){e.preventDefault();input.focus()}else{e.preventDefault();location.href=route({})+'#search'}});init();
