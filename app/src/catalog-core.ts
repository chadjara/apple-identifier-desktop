import {compatibilityFilter} from './compatibility';
import type {Catalog,Device,Source,ProductConfiguration} from './catalog-types';
import {families} from './catalog-types';
import {legacyProductIds} from './legacy-serial';
export const norm=(s:string)=>s.trim().toUpperCase().replace(/^EMC[\s:#-]*/,'').replace(/\s+/g,'');
export function buildIndex(c:Catalog){const index=new Map<string,Set<number>>();const add=(value:string,n:number)=>{const key=norm(value);if(!index.has(key))index.set(key,new Set());index.get(key)!.add(n)};const positions=new Map(c.records.map((r,n)=>[r.id,n]));c.records.forEach((r,n)=>r.identifiers.forEach(i=>add(i.value,n)));for(const part of c.configurations||[]){const n=positions.get(part.deviceId);if(n!==undefined)add(part.partNumber,n)}return index}
export function stats(c:Catalog){return {configurations:c.configurations?.length||0,records:c.records.length,identifiers:buildIndex(c).size,mappings:c.records.reduce((n,r)=>n+r.identifiers.length,0)+(c.configurations?.length||0),verified:c.records.filter(r=>r.verification==='apple').length,emc:c.records.flatMap(r=>r.identifiers).filter(i=>i.kind==='emc').length,unverified:c.records.flatMap(r=>r.identifiers).filter(i=>i.verification==='unverified').length,families:Object.fromEntries(families.map(f=>[f,c.records.filter(r=>r.family===f).length]))}}
export function search(c:Catalog,index:Map<string,Set<number>>,q:string,family='',page=0,sort='relevance',allowSerial=false){
 const query=q.trim().slice(0,120),key=norm(query);let lookup=key;let exact=index.get(key);let match=exact?'exact':query?'text':'browse';
 // Only try a suffix omission as an identifier alias. Never strip regional
 // letters or invent a configuration from the characters of a part number.
 if(!exact&&key&&!key.endsWith('/A')&&/^[A-Z0-9]{5,9}$/.test(key)){const full=key+'/A';if(index.get(full)?.size===1){lookup=full;exact=index.get(full);match='suffix-alias';}}
 let found:Device[]=[];
 let configurations=(c.configurations||[]).filter(p=>norm(p.partNumber)===lookup);
 const compatible = exact ? undefined : compatibilityFilter(query);
 if(compatible){found=c.records.filter(r=>compatible(r.id));match='compatibility';}
 else if(exact)found=[...exact].map(n=>c.records[n]);
 else if(key){
  const matches=(value:string)=>{const p=norm(value);if(!/XX/.test(p))return false;const re=new RegExp('^'+p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/XX/g,'[A-Z0-9]{1,3}')+'$');return re.test(key)||(!key.endsWith('/A')&&re.test(key+'/A'));};
  const patternMatches=c.records.filter(r=>r.identifiers.some(i=>i.kind==='product'&&matches(i.value)));
  if(patternMatches.length){found=patternMatches;match='regional-pattern';}
  else {
   // A pasted serial can contain spaces between every character. Resolve a
   // documented code before treating those characters as independent keywords.
   const ids = allowSerial ? legacyProductIds(q, c.records) : [];
   if (ids.length) {
    const candidates = c.records.filter(record => ids.includes(record.id));
    if (candidates.length === ids.length) {
     found = candidates;
     match = ids.length > 1 ? 'serial-possible' : 'serial';
    }
   } else {
    const tokens = query.toLowerCase().split(/\s+/);
    // Fragmented unknown serials can otherwise match unrelated cards by letter.
    if (allowSerial && /^[A-Z0-9]{10,12}$/.test(key) && tokens.every(token => token.length <= 2)) {
     tokens.splice(0, tokens.length, key.toLowerCase());
    }
    found = c.records.filter(record => {
     const fields = [record.name, record.chip, record.type, ...record.identifiers.map(i => i.value)];
     const searchable = fields.join(' ').toLowerCase();
     return tokens.every(token => searchable.includes(token));
    });
   }
  }
 }else found=c.records;
 if(family)found=found.filter(r=>r.family===family);
 if(sort==='newest'||!query)found=[...found].sort((a,b)=>b.released.localeCompare(a.released)||a.name.localeCompare(b.name));
 if(sort==='name')found=[...found].sort((a,b)=>a.name.localeCompare(b.name));
 const start=page*18,records=found.slice(start,start+18);configurations=configurations.filter(p=>records.some(r=>r.id===p.deviceId));
 return {records,configurations,total:found.length,page,hasMore:start+18<found.length,match,query};
}
const limit=(v:unknown,n=300)=>typeof v==='string'?v.trim().slice(0,n):'';
export function validateCatalog(input:any):{catalog:Catalog;warnings:string[]}{
 if(!input||!Array.isArray(input.records))throw new Error('Expected a catalog object with a records array.');
 if(!input.records.length||input.records.length>10000)throw new Error('Catalog must contain between 1 and 10,000 records.');
 const sources:Source[]=Array.isArray(input.sources)?input.sources.map((s:any)=>({id:limit(s.id,100),name:limit(s.name),url:limit(s.url,2000),license:limit(s.license),retrieved:limit(s.retrieved),note:limit(s.note,1000),sha256:limit(s.sha256,64)||undefined})):[];
 if(sources.length>1000)throw new Error('At most 1,000 sources are allowed.');
 if(sources.some(s=>{try{const u=new URL(s.url);return !s.id||!s.name||u.protocol!=='https:'||!u.hostname}catch{return true}}))throw new Error('Every source needs an ID, name, and HTTPS URL.');
 if(new Set(sources.map(s=>s.id)).size!==sources.length)throw new Error('Duplicate source IDs must be resolved.');
 const sourceIds=new Set(sources.map(s=>s.id));const ids=new Map<string,Device>();let duplicates=0;
 for(const raw of input.records){
  if(!raw||typeof raw!=='object')throw new Error('Each record must be an object.');
  if(raw.specifications&&(Array.isArray(raw.specifications)||typeof raw.specifications!=='object'||Object.values(raw.specifications).some(v=>typeof v!=='string')))throw new Error('Specifications must be a JSON object with text values.');
  const r:Device={id:limit(raw.id,100),name:limit(raw.name),type:limit(raw.type,100),family:limit(raw.family,100),released:limit(raw.released,30),discontinued:limit(raw.discontinued,30),chip:limit(raw.chip),architecture:limit(raw.architecture,100),colors:Array.isArray(raw.colors)?raw.colors.map((s:unknown)=>limit(s,100)).slice(0,30):[],verification:['apple','catalog','unverified'].includes(raw.verification)?raw.verification:'unverified',internal:raw.internal===true,sources:Array.isArray(raw.sources)?[...new Set<string>(raw.sources.map((s:unknown)=>limit(s,100)))]:[],notes:limit(raw.notes,3000),identifiers:[],specifications:Object.fromEntries(Object.entries(raw.specifications||{}).slice(0,40).map(([k,v])=>[limit(k,100),limit(v,1000)]))};
  if(!r.id||!/^[A-Za-z0-9._-]+$/.test(r.id)||!r.name||!r.type||!families.includes(r.family))throw new Error('Each record needs a unique ID, name, type and supported family.');
  for(const d of [r.released,r.discontinued])if(d&&!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(d))throw new Error('Dates must use YYYY, YYYY-MM, or YYYY-MM-DD.');
  if(!Array.isArray(raw.identifiers)||raw.identifiers.length>200)throw new Error(r.name+': identifiers must be an array of at most 200 entries.');
  const seen=new Set();
  for(const i of raw.identifiers){const value=limit(i.value,100),kind=i.kind,source=limit(i.source,100);if(!value||!['model','internal','emc','product','board'].includes(kind))throw new Error(r.name+': invalid identifier.');if(!sourceIds.has(source))throw new Error(r.name+': identifier source is missing.');if(kind==='emc'&&!/^\d{3,5}$/.test(value))throw new Error(r.name+': EMC must contain 3–5 digits.');if(kind==='model'&&/^A\d+$/i.test(value)&&!/^A\d{4}$/i.test(value))throw new Error(r.name+': invalid A-number.');const key=kind+norm(value);if(!seen.has(key)){r.identifiers.push({value,kind,source,verification:['apple','catalog','unverified'].includes(i.verification)?i.verification:'unverified'});seen.add(key)}}
  if(r.sources.some(s=>!sourceIds.has(s)))throw new Error(r.name+': unknown source.');
  const prior=ids.get(r.id);if(prior){if(JSON.stringify(prior)!==JSON.stringify(r))throw new Error('Conflicting duplicate record ID: '+r.id);duplicates++;}else ids.set(r.id,r);
 }
 const configurations:ProductConfiguration[]=[];const parts=new Map<string,ProductConfiguration>();
 if(input.configurations!==undefined&&!Array.isArray(input.configurations))throw new Error('Configurations must be an array.');
 if((input.configurations?.length||0)>30000)throw new Error('Too many part configurations.');
 for(const raw of input.configurations||[]){
  const partNumber=norm(limit(raw.partNumber,30)),deviceId=limit(raw.deviceId,100),description=limit(raw.description,1500);
  if(!/^[A-Z0-9]{5}[A-Z0-9]{1,3}\/A$/.test(partNumber)||!ids.has(deviceId)||!description)throw new Error('Part configuration requires a documented full SKU and an existing device relationship.');
  if(!['apple','verified'].includes(raw.verification)||!Array.isArray(raw.sources)||!raw.sources.length||raw.sources.some((id:string)=>!sourceIds.has(id)))throw new Error('Part configuration requires verified sources.');
  const part:ProductConfiguration={partNumber,deviceId,description,verification:raw.verification,sources:[...new Set<string>(raw.sources)],specifications:{}};
  for(const field of ['color','storage','memory','market'] as const){const value=limit(raw[field],200);if(value)part[field]=value;}
  if(raw.specifications){if(Array.isArray(raw.specifications)||typeof raw.specifications!=='object'||Object.values(raw.specifications).some(v=>typeof v!=='string'))throw new Error('Invalid configuration specifications.');part.specifications=Object.fromEntries(Object.entries(raw.specifications).slice(0,30).map(([k,v])=>[limit(k,100),limit(v,1000)]));}
  const prior=parts.get(partNumber);if(prior&&JSON.stringify(prior)!==JSON.stringify(part))throw new Error('Conflicting duplicate part number: '+partNumber);parts.set(partNumber,part);
 }
 configurations.push(...parts.values());
 const c:Catalog={format:'apple-atlas-v1',version:limit(input.version)||'draft',updatedAt:new Date().toISOString(),records:[...ids.values()],configurations,sources,report:input.report&&typeof input.report==='object'?input.report:{}};
 const index=buildIndex(c);const shared=[...index.values()].filter(s=>s.size>1).length;
 return {catalog:c,warnings:[...(duplicates?[duplicates+' identical duplicate records removed.']:[]),shared+' identifiers occur on multiple products. Shared hardware identifiers and model variants are preserved.',c.records.flatMap(r=>r.identifiers).filter(i=>i.verification==='unverified').length+' identifier mappings are explicitly unverified.']};
}
export function diff(old:Catalog,next:Catalog){const a=new Map(old.records.map(r=>[r.id,r])),b=new Map(next.records.map(r=>[r.id,r]));return {added:next.records.filter(r=>!a.has(r.id)).length,changed:next.records.filter(r=>a.has(r.id)&&JSON.stringify(a.get(r.id))!==JSON.stringify(r)).length,removed:old.records.filter(r=>!b.has(r.id)).length}}
