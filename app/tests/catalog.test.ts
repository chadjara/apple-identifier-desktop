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

// Construct synthetic bodies locally. The fixtures contain no customer serials.
const serialSearch = (q:string) => search(c,index,q,'',0,'relevance',true);
const mappings = [
  {body:'QT739234', codes:['YOP','YOR','YXR','YXT','YXV','YXX'], name:'iPod nano (3rd generation)', count:1},
  {body:'QT739234', codes:['Y5N','YMU','YMV','YMX'], name:'iPod classic', count:1},
  {body:'QT739234', codes:['1ZH','1ZK','1ZM','1ZP','1ZR'], name:'iPod shuffle (2nd generation)', count:3},
  {body:'F5KZ1234', codes:['0C6L','LKKT'], name:'AirPods Pro Charging Case', count:1},
  {body:'F5KG1234', codes:['1059','1NRC'], name:'MagSafe Charging Case for AirPods Pro', count:1},
];
for(const {body,codes,name,count} of mappings){
  for(const code of codes){
    const result=serialSearch('  '+body.toLowerCase()+' \t'+code.toLowerCase()+' ');
    assert.equal(result.total,count);
    assert.equal(result.match,count===1?'serial':'serial-possible');
    assert(result.records.every(record=>record.name===name));
  }
}
for(const invalid of ['1ZH','QT7002341ZH','QT7542341ZH','QT7392I41ZH','F5KFA234LKKT',
  'F5KFY234LKKT','F5KA1234LKKT','F5KG1234ZZZZ','Q7T6MX2P9Z','Q7T6MX2P9ZLKKT']){
  assert.equal(serialSearch(invalid).total,0);
}
for(const original of ['A3240',' mjw 44ll /a ','MacBook Air M4','iPod shuffle','Mac16,12','EMC 3215']){
  assert.deepEqual(serialSearch(original),search(c,index,original));
}
