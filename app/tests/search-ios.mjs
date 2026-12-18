// Run against vite preview of the --mode ios build. Mock just the WK transport.
import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try {
 const page=await browser.newPage({...devices['iPhone 13']});
 page.setDefaultTimeout(5500);
 await page.addInitScript(()=>{
   window.events=[];
   window.webkit={messageHandlers:{searchMotion:{postMessage(data){window.events.push(data)}}}};
 });
 await page.goto('http://127.0.0.1:1430');
 const field=page.locator('#device-search');
 const note=page.locator('#ios-search-status');
 const form=page.locator('.search-form');
 const button=page.locator('.search-submit');
 const misses=()=>page.evaluate(()=>window.events.filter(e=>e.event==='miss'));
 const paint=values=>page.evaluate(v=>window.techSearchFrame(window.events.at(-1).revision,v),values);
 await field.focus();
 await page.waitForFunction(()=>window.events.some(e=>e.event==='focus'));
 const initial=await form.boundingBox();
 await paint([1.03,0,1,0,0,0]);
 const scaled=await form.boundingBox();
 assert(Math.abs(scaled.width/initial.width-1.03)<0.001 && scaled.x>0);
 await field.fill('Q7T6MX2P9Z');
 await page.getByText(/No reliable match/).waitFor();
 assert.equal((await misses()).length,0);
 await field.press('Enter');
 await note.waitFor();
 assert.equal(await note.textContent(),'No matching results');
 const first=(await misses())[0].revision;
 await paint([1,0,0,1,1,1]);
 for(const target of [button,button.locator('svg')]){
   const b=await target.boundingBox(),f=await form.boundingBox();
   assert(Math.abs(b.y+b.height/2-f.y-f.height/2)<1);
 }
 assert.equal(await button.locator('path').first().getAttribute('d'),'M6 6 L18 18 M18 6 L12 12 L6 18');
 await button.click();
 await page.waitForFunction(()=>window.events.filter(e=>e.event==='miss').length===2);
 await paint([1,0,0,0,0,1]);
 await page.evaluate(id=>window.techSearchFrame(id,[1,0,0,0,0,0]),first);
 assert.equal(await note.count(),1);
 await paint([1,0,0,0,0,0]);
 assert.equal(await note.count(),0);
 await button.click();
 await note.waitFor();
 await field.fill('A3240');
 assert.equal(await note.count(),0);
 await field.press('Enter');
 await page.locator('.device-card').first().waitFor();
 assert.equal((await misses()).length,3);
 assert.equal(await note.count(),0);
 await page.evaluate(()=>{
   const input=document.querySelector('#device-search');
   input.form.requestSubmit();
   input.dispatchEvent(new Event('focusout',{bubbles:true}));
 });
 assert(await page.locator('#serial-note').isVisible());
 console.log('PASS: iOS submit, focus, repeated warnings, stale frames, edits, positive match, arrow alignment, serial guidance');
} finally {await browser.close()}
