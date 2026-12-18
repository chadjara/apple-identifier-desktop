import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try{
  const page=await browser.newPage({...devices['iPhone 13']});
  page.setDefaultTimeout(6000);
  await page.addInitScript(()=>{
    window.pressEvents=[];
    window.webkit={messageHandlers:{searchMotion:{postMessage({event,revision}){
      if(!event.startsWith('device'))return;
      window.pressEvents.push(event);
      if(event==='deviceDown')window.techPressFrame(revision,0.88);
      if(event==='deviceUp')window.techPressFrame(revision,1);
    }}}};
  });
  await page.goto('http://127.0.0.1:1451');
  const events=()=>page.evaluate(()=>window.pressEvents.splice(0));
  const families=page.locator('.family-icon > svg');
  await families.first().waitFor();
  assert.equal(await families.count(),8);
  for(const icon of await families.all()){
    const before=await icon.boundingBox();
    await icon.dispatchEvent('pointerdown',{isPrimary:true,button:0,pointerId:7});
    const held=await icon.boundingBox();
    assert(Math.abs(held.width/before.width-0.88)<0.001);
    await icon.dispatchEvent('pointercancel',{isPrimary:true,pointerId:7});
    assert.equal((await icon.boundingBox()).width,before.width);
    assert.deepEqual(await events(),['deviceDown','deviceUp']);
  }
  const cdp=await page.context().newCDPSession(page);
  await families.first().evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  const location=await families.first().boundingBox();
  const point={x:location.x+20,y:location.y+20};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,y:point.y-110}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.deepEqual(await events(),['deviceDown','deviceUp']);
  const tap=['deviceDown','deviceUp','deviceSelected'];
  await families.first().tap();
  const result=page.locator('.device-card').first();
  await result.waitFor();
  assert.deepEqual(await events(),tap);
  const chip=result.locator('.copy-chip').first();
  if(await chip.count()){
    await chip.tap();
    assert.deepEqual(await events(),[]);
  }
  async function tapArt(){
    const art=result.locator('.device-art svg');
    await art.scrollIntoViewIfNeeded();
    const b=await art.boundingBox();
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
    await page.locator('dialog[open]').waitFor();
  }
  await tapArt();
  assert.deepEqual(await events(),tap);
  await page.locator('dialog .modal-close').click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#device-search').fill('A3240');
  await page.locator('.open-device').filter({hasText:'MacBook Air'}).first().waitFor();
  await tapArt();
  assert.deepEqual(await events(),['deviceSelected']);
  console.log('PASS family press, cancellation, immediate browsing, result selection and Reduce Motion');
}finally{await browser.close()}
