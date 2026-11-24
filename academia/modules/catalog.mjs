export function validCatalog(c) { return c?.version === 1 && typeof c.treeSha === 'string' && /^[a-f0-9]{40}$/.test(c.commitSha || '') && !Number.isNaN(Date.parse(c.syncedAt)) && Array.isArray(c.entries) && c.entries.every(e => typeof e.path === 'string' && e.path.length > 0 && e.path.split('/').every(p => p && p !== '.' && p !== '..') && ['blob','tree'].includes(e.type) && typeof e.sha === 'string'); }
export function approved(path, policy) {
  const under = (p, prefix) => p === prefix || p.startsWith(prefix + '/');
  if (policy.excludedPrefixes.some(p => under(path,p))) return false;
  if (/instructor.{0,20}solution|solution.{0,20}manual|textbook/i.test(path)) return false;
  return policy.approvedFiles.includes(path) || policy.approvedPrefixes.some(p => under(path,p));
}
export function materialType(path) {
  const n=path.toLowerCase();
  if (/solution|answer|\bkey\b/.test(n)) return 'Solution keys';
  if (/study.guide/.test(n)) return 'Study guides';
  if (/cheat.?sheet/.test(n)) return 'Cheatsheets';
  if (/practice|exercise|problem/.test(n)) return 'Practice questions';
  if (/recitation/.test(n)) return 'Recitation materials';
  if (/exam|midterm|final/.test(n)) return 'Past examinations';
  if (/lecture|notes/.test(n)) return 'Lecture notes';
  return 'Other resources';
}
export function records(c, categories, policy) {
 const out=[], seen=new Map();
 const replacements=new Map();
 for(const item of policy.externalLinks || []) { try {const u=new URL(item.url);if(u.protocol==='https:' && typeof item.path==='string' && item.path && !item.path.split('/').some(p=>!p||p==='.'||p==='..')) replacements.set(item.path,u.href)} catch {} }
 for (const e of c.entries) {
  if(e.type!=='blob'|| !/\.(pdf|md|txt|png|jpe?g|webp|gif)$/i.test(e.path)||(!approved(e.path,policy)&&!replacements.has(e.path))) continue;
  for(const category of categories) for(const prefix of category.paths) if(e.path.startsWith(prefix+'/')) {
   const relative=e.path.slice(prefix.length+1), externalURL=replacements.get(e.path); const key=JSON.stringify([category.id,relative,e.sha,externalURL||'']); if(!seen.has(key)){const item={...e,aliases:[],externalURL,category:category.id,subject:category.name,relative,parts:relative.split('/'),kind:materialType(e.path)};seen.set(key,item);out.push(item)}else seen.get(key).aliases.push(e.path); break;
  }
 }
 // An alias only resolves to a currently visible, approved record.
 for(const [previous,current] of Object.entries(policy.pathAliases || {})){const target=out.find(item=>item.path===current||item.aliases.includes(current));if(target&&!target.aliases.includes(previous))target.aliases.push(previous)}
 return out;
}
// Fold accents and Turkish dotless i, then separate words and course-code numbers.
const fold = s => s.toLocaleLowerCase('tr').normalize('NFKD').replace(/\p{M}/gu,'').replace(/ı/g,'i');
export const normalize = s => fold(s).replace(/[^\p{L}\p{N}]/gu,'');
const words = s => (fold(s).match(/[\p{L}]+|[\p{N}]+/gu) || []);

// Optimal string alignment distance, including adjacent transpositions. The
// final row also gives distances to candidate prefixes for search-as-you-type.
function distanceRow(a,b) {
 const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
 for(let i=0;i<=a.length;i++)d[i][0]=i;
 for(let j=0;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
  d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
 }
 return d[a.length];
}
function tokenScore(query, candidate) {
 if(query===candidate)return 1;
 if(candidate.startsWith(query))return .88;
 // Short words and numbers need exact/prefix matching to avoid noisy results.
 if(query.length<4 || /^\d+$/.test(query) || /^\d+$/.test(candidate))return 0;
 // Permit proportionally more edits in long words, but require at least 70%
 // character similarity and cap the edit budget to avoid unrelated matches.
 const allowance=Math.min(4,Math.max(1,Math.floor(query.length*.3)));
 if(candidate.length+allowance<query.length)return 0;
 const maxLength=Math.min(candidate.length,query.length+allowance);
 const distances=distanceRow(query,candidate.slice(0,maxLength));let best=0;
 for(let len=Math.max(1,query.length-allowance);len<=maxLength;len++){
  const edits=distances[len],similarity=1-edits/Math.max(query.length,len);
  if(edits<=allowance&&similarity>=.70)best=Math.max(best,similarity);
 }
 return best ? .7*best : 0;
}
export function search(items, q) {
 const terms=words(q).slice(0,12);if(!terms.length)return [];
 const phrase=normalize(q);
 return items.map((item,index)=>{
  const fields=[{text:item.parts.at(-1),weight:7},{text:item.parts.slice(0,-1).join(' '),weight:6},{text:item.subject,weight:4},{text:item.kind,weight:4}];
  const indexed=fields.map(f=>({...f,tokens:words(f.text)}));let score=0;
  for(const term of terms){let best=0;for(const field of indexed)for(const token of field.tokens)best=Math.max(best,tokenScore(term,token)*field.weight);if(!best)return null;score+=best}
  for(const field of fields)if(phrase.length>=3 && normalize(field.text).includes(phrase))score+=field.weight*1.5;
  return {item,index,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.item);
}
export function rawURL(path, sha) {return `https://raw.githubusercontent.com/batukoray/batu-academia/${encodeURIComponent(sha)}/${path.split('/').map(encodeURIComponent).join('/')}`;}
