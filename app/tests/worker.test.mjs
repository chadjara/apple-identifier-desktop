import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const file=readdirSync('dist/assets').find(f=>f.startsWith('catalog.worker-')&&f.endsWith('.js'));assert(file);
let reply;const self={postMessage:r=>reply=r};
const sandbox={self,URL,console};vm.runInNewContext(readFileSync('dist/assets/'+file,'utf8'),sandbox);
let n=0;const ask=url=>{self.onmessage({data:{requestId:++n,url}});assert.equal(reply.status,200);return reply.body;};
const meta=ask('/api/catalog?meta=1');assert.equal(meta.stats.records,1622);assert.equal(meta.stats.configurations,306);
const checks=[];
for(const q of ['A3240','a3240','Mac16,12','EMC 3215','MJW44LL/A','mjw44ll',' mjw 44ll /a ','MacBook Air M4']){const r=ask('/api/catalog?q='+encodeURIComponent(q));assert(r.total,q);checks.push({query:q,total:r.total,name:r.records[0].name});}
const part=ask('/api/catalog?q=MJW44LL%2FA').configurations[0];const d=ask('/api/catalog?id='+part.deviceId+'&part='+encodeURIComponent(part.partNumber));assert.equal(d.configuration.partNumber,part.partNumber);assert(d.sources.length);
assert.equal(ask('/api/catalog?q=QZZ99ZZ%2FA').total,0);
// Exercise the same in-memory request shape as the iPhone search field.
for(const [searchText,expected] of [['QT739234Y5N',1],[' qt739 234 1zh ',3],['Q7T6MX2P9Z',0]]){
  self.onmessage({data:{requestId:++n,url:'/api/catalog?page=0',searchText,allowSerial:true}});
  assert.equal(reply.status,200);
  assert.equal(reply.body.total,expected);
  assert.equal(reply.body.query,undefined);
  assert(!JSON.stringify(reply).includes(searchText));
}
const report={passed:true,networkAvailableInTest:false,stats:meta.stats,checks,nativeCompilation:'Not performed: Linux executor has no Rust or Xcode. macOS and iOS workflows require execution on GitHub/macOS.'};
writeFileSync('../VALIDATION.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
const osResult=ask('/api/catalog?q=iOS%2027');
assert.equal(osResult.match,'compatibility');
assert(osResult.total>18);
const software=ask('/api/catalog?id='+osResult.records[0].id).compatibility;
assert(software.systems.iOS.includes('27'));
assert(!software.versions);
