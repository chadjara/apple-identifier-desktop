import {readFile,writeFile,rename} from 'node:fs/promises';
import {validateCatalog,buildIndex,stats,norm} from '../src/catalog-core';
import type {Catalog} from '../src/catalog-types';
const file=process.argv[2];if(!file)throw new Error('Usage: npx tsx scripts/import-catalog.ts /path/to/verified-catalog.json');
const incoming=JSON.parse(await readFile(file,'utf8'));
const {catalog,warnings}=validateCatalog(incoming);
const old=JSON.parse(await readFile(new URL('../data/catalog.json',import.meta.url),'utf8')) as Catalog;
for(const r of old.records){const next=catalog.records.find(n=>n.id===r.id);if(!next)throw new Error('Refusing to remove existing record '+r.id);for(const i of r.identifiers.filter(i=>i.verification==='apple'))if(!next.identifiers.some(n=>n.kind===i.kind&&norm(n.value)===norm(i.value)&&n.verification==='apple'))throw new Error('Refusing to remove or downgrade verified identifier '+i.value);}
for(const p of old.configurations||[]){const next=catalog.configurations?.find(n=>norm(n.partNumber)===norm(p.partNumber));if(!next||JSON.stringify(next)!==JSON.stringify(p))throw new Error('Review required before modifying existing verified part '+p.partNumber);}
const path=new URL('../data/catalog.json',import.meta.url),tmp=new URL('../data/catalog.json.tmp',import.meta.url);
await writeFile(new URL('../data/catalog.previous.json',import.meta.url),JSON.stringify(old));
await writeFile(tmp,JSON.stringify(catalog));await rename(tmp,path);
console.log({stats:stats(catalog),warnings,indexSize:buildIndex(catalog).size});
