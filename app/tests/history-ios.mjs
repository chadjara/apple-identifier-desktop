import assert from 'node:assert/strict';
import {chromium,devices} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try{
 const page=await browser.newPage(devices['iPhone 13']);
 page.setDefaultTimeout(5000);
 await page.goto('http://127.0.0.1:1455');
 await page.evaluate(()=>localStorage.setItem('tech-identifier.preferences.v1', JSON.stringify({
   enabled:false,mode:'dark',recent:[{id:'a',name:'MacBook Air'},{id:'eae4024393287176',name:'iPhone XS'}]
 })));
 await page.reload();
 const history=page.locator('.preferences summary');
 await history.click();
 const rows=page.locator('.recent-name');
 const del=page.locator('.recent-delete');
 const cdp=await page.context().newCDPSession(page);
 async function touch(type,points=[]){
   await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 }
 await rows.first().evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 const box=await rows.first().boundingBox();
 const point={x:box.x+30,y:box.y+20};
 await touch('touchStart',[point]);
 await page.waitForTimeout(1100);
 assert.equal(await del.count(),0);
 await del.waitFor();
 await touch('touchEnd');
 assert.equal(await page.locator('dialog[open]').count(),0);
 assert.equal(await rows.count(),2);
 await page.locator('.history-panel p').first().tap();
 assert.equal(await del.count(),0);
 await rows.first().click({delay:2150});
 await del.tap();
 assert.deepEqual(await rows.allTextContents(),['iPhone XS ↗']);
 await page.reload();
 await history.click();
 assert.deepEqual(await rows.allTextContents(),['iPhone XS ↗']);
 await rows.first().tap();
 await page.locator('dialog[open] .modal-close').click();
 await page.getByRole('button',{name:'Options for iPhone XS'}).press('Enter');
 await del.press('Enter');
 await page.getByText('No recent devices').waitFor();
 console.log('PASS hold, release, dismiss, single deletion, reload, keyboard and empty state');
}finally{await browser.close()}
