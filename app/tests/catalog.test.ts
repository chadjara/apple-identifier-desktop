import assert from 'node:assert/strict';
import data from '../data/catalog.json';
import {buildIndex,search,norm,stats,validateCatalog} from '../src/catalog-core';
import type {Catalog} from '../src/catalog-types';
const c=data as Catalog,index=buildIndex(c);
validateCatalog(c);
for(const [key,positions] of index){const r=search(c,index,key);assert.equal(r.match,'exact',key);assert.equal(r.total,positions.size,key);}
for(const p of c.configurations||[]){for(const q of [p.partNumber,p.partNumber.toLowerCase(),'  '+p.partNumber+'  ',p.partNumber.replace('/A','')])assert(search(c,index,q).records.some(r=>r.id===p.deviceId),q);}
assert.equal(search(c,index,'A3240').records[0].name,'MacBook Air (13-inch, M4, 2025)');
assert(search(c,index,'MJW44LL/A').configurations.length);
assert(search(c,index,'MacBook Air M4').total);
assert.equal(search(c,index,'QZZ99ZZ/A').total,0);
for(const f of Object.keys(stats(c).families))assert(search(c,index,'',f).total,f);
console.log(JSON.stringify({passed:true,...stats(c)},null,2));
