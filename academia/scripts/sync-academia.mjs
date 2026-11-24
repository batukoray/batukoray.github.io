import {writeFile} from 'node:fs/promises';
import {refreshCatalog} from '../modules/repository.mjs';
const result=await refreshCatalog();
await writeFile(new URL('../catalog.json',import.meta.url),JSON.stringify(result));
console.log(`Catalog saved for ${result.commitSha}, ${result.entries.length} entries`);
