import {validCatalog} from './catalog.mjs';
const base='https://api.github.com/repos/batukoray/batu-academia';
async function json(url, fetcher) {
 const response=await fetcher(url,{signal:AbortSignal.timeout(12000),headers:{Accept:'application/vnd.github+json'}});
 if(!response.ok) throw Error(`GitHub returned ${response.status}`);
 return response.json();
}
export async function refreshCatalog(fetcher=fetch) {
 const commit=await json(`${base}/commits/main`,fetcher);
 if(!/^[a-f0-9]{40}$/.test(commit.sha)||!/^[a-f0-9]{40}$/.test(commit.commit?.tree?.sha)) throw Error('Invalid commit');
 const tree=await json(`${base}/git/trees/${commit.sha}?recursive=1`,fetcher);
 if(tree.truncated || !Array.isArray(tree.tree)) throw Error('Incomplete repository tree');
 const result={version:1,commitSha:commit.sha,treeSha:commit.commit.tree.sha,syncedAt:new Date().toISOString(),entries:tree.tree.filter(e=>e.type==='tree'||e.type==='blob').map(e=>({path:e.path,type:e.type,sha:e.sha,size:e.size??null}))};
 if(!validCatalog(result)) throw Error('Invalid repository tree');
 return result;
}
