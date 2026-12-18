import { chromium,devices } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try{
 const page=await browser.newPage({...devices['iPhone 13'],reducedMotion:'reduce'});
 page.setDefaultTimeout(5000);
 await page.goto('http://127.0.0.1:1446');
 await page.waitForFunction(()=>!!window.techLayout);
 const sizes=[[320,568,20,0],[375,667,20,0],[390,844,47,0],[430,932,59,0],[844,390,0,59],[568,320,20,0],[560,820,24,0],[768,1024,24,0],[1024,768,24,0],[1376,1032,24,0]];
 const failures=[];
 async function check(stage){
  for(const [width,height,top,side] of sizes){
   await page.setViewportSize({width,height});
   for (const scale of [1,1.24,2,53/17]){
    const errors=await page.evaluate(({scale,side,top,stage})=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      window.techLayout([top,side,20,side],scale,true,true,true);
      const errors=[];
      const header=rect('.site-header');
      const nav=rect('nav');
      if(header.top+scrollY<top-1 || nav.bottom>header.bottom || header.bottom>rect('main').top+1)errors.push('header');
      const controls=[...document.querySelectorAll('header a,header button')].map(el=>el.getBoundingClientRect());
      for(const [i,b] of controls.entries()){
       if(b.top+scrollY<top-1 || b.left<side-1 || b.right>innerWidth-side+1 || b.height<44)errors.push('control '+i);
       if(controls.slice(i+1).some(c=>c.left<b.right - 1 && c.right>b.left+1 && c.top<b.bottom - 1 && c.bottom>b.top+1))errors.push('collision');
      }
      if(document.documentElement.scrollWidth>innerWidth+1)errors.push('overflow '+document.documentElement.scrollWidth);
      if(stage==='dialog' || stage==='help'){
       const box=rect('dialog');
       if(box.top<top-1 || box.bottom>innerHeight-19 || box.left<side || box.right>innerWidth-side)errors.push('modal');
      }
      for(const e of document.querySelectorAll('header *,main *,footer *,dialog *')){
       if(e.closest('.hero-art,svg') || e.matches('input,select') || !e.clientWidth)continue;
       if(e.scrollWidth>e.clientWidth+2)errors.push(e.className||e.tagName);
      }
      return [...new Set(errors)];
    },{scale,side,top,stage});
    if(errors.length)failures.push([stage,width,scale,errors]);
   }
  }
 }
 await check('home');
 await page.locator('.header-help').click();
 await page.locator('dialog[open]').waitFor();
 await check('help');
 await page.locator('.modal-close').click();
 await page.emulateMedia({colorScheme:'dark'});
 await page.locator('#device-search').fill('A3240');
 await page.locator('.device-card').first().waitFor();
 await check('results');
 await page.locator('.open-device').first().click();
 await page.locator('dialog[open]').waitFor();
 await check('dialog');
 await page.locator('.modal-close').click();
 assert.equal(await page.locator('#device-search').inputValue(),'A3240');
 await page.locator('nav button').nth(1).click();
 await page.locator('.device-card').first().waitFor();
 await check('catalog');
 await page.locator('nav button').nth(2).click();
 await page.locator('.database-page').waitFor();
 await check('database');
 console.log(failures.length,JSON.stringify(failures.slice(0,4)),JSON.stringify([...new Set(failures.flatMap(x=>x[3]))]));
 assert.equal(failures.length,0);
}finally{await browser.close()}
