import legacyProducts from '../data/legacy-products.json';
import {legacyProductIds} from '../src/legacy-serial';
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

const seenCodes = new Set<string>();
for (const {models, codes} of legacyProducts) {
  const expected = c.records.filter(record => models.includes(record.name));
  assert(models.every(name => expected.some(record => record.name === name)));
  for (const code of codes) {
    assert(!seenCodes.has(code));
    seenCodes.add(code);
    const body = code.length === 3 ? 'QT939234' : 'F5KZ1234';
    assert.deepEqual(legacyProductIds(body + code, c.records), expected.map(record => record.id));
  }
}
assert.equal(seenCodes.size, 3682);
assert.equal(serialSearch('qt9392343np').records[0].name, 'iPhone 3GS');
assert.equal(serialSearch(' f5kz 1234 n72j ').records[0].name, 'iPhone 11');
assert.equal(serialSearch('C02J1234DRVC').records[0].name, 'MacBook Air (13-inch, Mid 2012)');
assert.equal(serialSearch('F5KN1234G5WQ').records[0].name, 'iPad Air 2 Wi-Fi + Cellular');
const ambiguous = serialSearch('F5KV1234JCL6');
assert.equal(ambiguous.match, 'serial-possible');
assert.deepEqual(ambiguous.records.map(record => record.name).sort(), ['iPhone X (CDMA)', 'iPhone X (GSM)']);
assert.equal(legacyProductIds('F5KV1234JCL6', ambiguous.records.slice(0, 1)).length, 0);
assert.equal(serialSearch('Q7T6MXN72J').total, 0);
assert.equal(serialSearch('F5KZ0234N72J').total, 0);
assert.equal(search(c,index,'F5KZ1234N72J').total, 0);
const spaced = serialSearch(' c 0 2 j 1 2 3 4 d r v c ');
assert.equal(spaced.match, 'serial');
assert.equal(spaced.total, 1);
assert.equal(spaced.records[0].name, 'MacBook Air (13-inch, Mid 2012)');
assert.equal(serialSearch('C 0 2 J 1 2 3 4 0 0 0 0').total, 0);

// Regional part patterns must work with actual market suffixes as well as xx.
for (const device of c.records) {
 for (const id of device.identifiers.filter(i=>i.kind==='product' && i.value.endsWith('xx/A'))) {
  const regional=id.value.replace('xx','LL');
  if(index.has(norm(regional))) continue; // A documented SKU takes precedence.
  for(const q of [regional,regional.slice(0,-2).toLowerCase()]){
   const result=search(c,index,q);
   assert(result.records.some(r=>r.id===device.id),q+' should include '+device.name);
  }
 }
}
for(const [part,model] of [['MD389LL/A','Mac mini Server (Late 2012)'],['MCX44LL/A','Mac mini (M4 Pro, 2024)'],['MGDN4LL/A','MacBook Pro (14-inch, M5 Pro)']]){
 assert.deepEqual(search(c,index,part).records.map(r=>r.name),[model]);
}
assert.equal(search(c,index,'MJ2G4ZA/A').total,2);
assert(search(c,index,'MR932LL/A').records.every(r=>r.name.includes('2018')));

import {compatibilityFor, compatibilityFilter} from '../src/compatibility';
const model = (name:string) => c.records.find(r=>r.name===name)!.id;
const phone = model('iPhone 13 Pro');
assert.equal(compatibilityFor(phone)?.original,'iOS 15.0');
assert.deepEqual(compatibilityFor(phone)?.systems?.iOS,['15','16','17','18','26','27']);
assert(!compatibilityFilter('iOS 14')!(phone));
assert(!compatibilityFilter('iOS 19')!(phone));
assert(compatibilityFilter('iOS 27.3')!(phone));
assert(!compatibilityFilter('iOS 27.0')!(model('iPhone Duo')));
assert(compatibilityFilter('iOS 27.1')!(model('iPhone Duo')));
assert(!compatibilityFilter('iPadOS 27')!(model('iPad (8th generation) Wi-Fi')));
assert(compatibilityFilter('macOS Golden Gate')!(model('Mac mini (M4, 2024)')));
assert(!compatibilityFilter('macOS 14')!(model('Mac mini (M4, 2024)')));
assert(compatibilityFilter('macOS 10.9')!(model('MacBook Pro (Retina, 15-inch, Mid 2014, Integrated graphics)')));
assert.match(compatibilityFor(model('Apple Watch Ultra 4'))!.pairing!,/iPhone 11.*iOS 27/);
assert(compatibilityFilter('firmware 9b47')!(model('AirPods Max 2')));
assert(!compatibilityFor(model('Apple USB SuperDrive')));
assert.equal(search(c,index,'iOS 27','Mac').total,0);
assert.equal(search(c,index,'watchOS 27').match,'compatibility');
for(const record of c.records){
 const entry=compatibilityFor(record.id);
 if(!entry) continue;
 for(const q of [entry.original,entry.latest,entry.firmware && 'firmware '+entry.firmware]){
  if(q)assert(compatibilityFilter(q)?.(record.id), record.name+' '+q);
 }
}
