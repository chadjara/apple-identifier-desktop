import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try {
 for(const colorScheme of ['dark','light']){
  const page=await browser.newPage({...devices['iPhone 13'],colorScheme});
  page.setDefaultTimeout(5000);
  await page.addInitScript(()=>{
   window.pulses=[];
   window.webkit={messageHandlers:{searchMotion:{postMessage(data){
    if(data.event==='family')window.pulses.push(data);
   }}}};
  });
  await page.goto('http://127.0.0.1:1430');
  const icons=page.locator('.family-card .family-icon > svg');
  await icons.first().waitFor();
  assert.equal(await icons.count(),8);
  for(let slot=0;slot<8;slot++){
   await icons.nth(slot).scrollIntoViewIfNeeded();
   await page.waitForFunction(i=>window.pulses.some(p=>p.slot===i),slot);
   await page.evaluate(i=>{
    const {revision}=window.pulses.find(p=>p.slot===i);
    window.techFamilyFrame(revision,[1.08,0.5]);
   },slot);
   assert.equal(await icons.nth(slot).evaluate(el=>el.style.transform),'scale(1.08)');
  }
  assert.equal(await page.evaluate(()=>window.pulses.length),8);
  assert.equal(await page.locator('.family-name svg[style],.family-card[style]').count(),0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>[...document.querySelectorAll('.family-icon svg')].every(el=>!el.style.transform));
  await page.locator('.family-card').first().click();
  await page.locator('.device-card').first().waitFor();
  await page.getByRole('button',{name:'Identify a device',exact:true}).first().click();
  await icons.first().scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.family-icon svg').getBoundingClientRect().top<innerHeight);
  assert.equal(await page.evaluate(()=>window.pulses.length),8);
  await page.close();
 }
 console.log('PASS: 8 family icons, light/dark, Reduce Motion, stationary arrows, family navigation');
}finally{await browser.close()}
