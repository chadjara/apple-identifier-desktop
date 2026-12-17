import {compatibilityFor} from './compatibility';
import catalogData from '../data/catalog.json';
import type {Catalog} from './catalog-types';
import {buildIndex,search,stats,norm} from './catalog-core';
const catalog=catalogData as Catalog,index=buildIndex(catalog),summary=stats(catalog);
self.onmessage=({data:{requestId,url,searchText,allowSerial}})=>{try{
 const u=new URL(url,'https://local.invalid'),p=u.searchParams;
 const meta={version:catalog.version,updatedAt:catalog.updatedAt,stats:summary};
 let body:any,status=200;
 if(p.get('meta')==='1')body={...meta,sources:catalog.sources,report:catalog.report};
 else if(p.has('id')){const record=catalog.records.find(r=>r.id===p.get('id'));const configuration=catalog.configurations?.find(c=>c.deviceId===record?.id&&norm(c.partNumber)===norm(p.get('part')||''));if(!record){body={error:'Device not found.'};status=404;}else body={record,configuration,compatibility:compatibilityFor(record.id),sources:catalog.sources.filter(s=>record.sources.includes(s.id)||configuration?.sources.includes(s.id))};}
 else body={...search(catalog,index,searchText ?? (p.get('q')||''),p.get('family')||'',Math.max(0,Math.min(600,Number(p.get('page'))||0)),p.get('sort')||'relevance',allowSerial===true),query:undefined,...meta};
 self.postMessage({requestId,body,status});
 }catch{self.postMessage({requestId,body:{error:'Could not read the installed catalog.'},status:503});}};
