import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {approvedSourceUrl} from '../src/source-links';

const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url),'utf8')) as {sources:Array<{id:string,url:string}>};
const caps=JSON.parse(readFileSync(new URL('../src-tauri/capabilities/default.json',import.meta.url),'utf8')) as {permissions:Array<string|{identifier:string;allow?:Array<{url:string}>}>};
const permission=caps.permissions.find(p=>typeof p==='object' && p.identifier==='opener:allow-open-url');
assert(permission && typeof permission==='object', 'Missing scoped native external link permission');

const supported=new Set([
  'github.com','support.apple.com','regulatoryinfo.apple.com','www.apple.com','salesdownload.apple.com'
]);
for(const source of catalog.sources){
  const allowed=approvedSourceUrl(source.url);
  if(source.id==='fcc-a1990'){
    assert.equal(allowed,null,'Third-party FCC mirror should remain provenance only, not a user-facing link');
  }else{
    assert.equal(allowed,new URL(source.url).href,'Unexpected invalid source link '+source.id);
    assert(supported.has(new URL(allowed).hostname),'Source host not reviewed: '+source.url);
  }
}
const actual=new Set(permission.allow?.map(s=>s.url));
assert.deepEqual(actual,new Set([...supported].map(host=>'https://'+host+'/*')),'Native allowlist must match reviewed sites');
for(const value of [
 'http://support.apple.com/en-us/108052',
 'https://fcc.report/FCC-ID/BCGA1990/3918765.pdf',
 'https://example.com/malicious',
 'https://github.com.evil.example/ajbeaver/apple_data',
 'https://github.com@evil.example/foo',
 'javascript:alert(1)',
 'file:///etc/passwd',
 '/relative',
 'https://support.apple.com:8443/en-us/108052',
 'https://user:secret@github.com/ajbeaver/apple_data',
 'not a link',
]){
 assert.equal(approvedSourceUrl(value),null,'Unapproved URL was accepted: '+value);
}
console.log('PASS: Reviewed source allowlist, FCC mirror hidden, native opener restricted, malicious URLs rejected.');
