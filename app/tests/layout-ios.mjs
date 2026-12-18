import { chromium,webkit,devices } from 'playwright';
import assert from 'node:assert/strict';
const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM}));
try{
 const page=await browser.newPage({...devices['iPhone 13'],deviceScaleFactor:1,reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 await page.goto(process.env.IOS_URL||'http://127.0.0.1:1446');
 await page.waitForFunction(()=>!!window.techLayout);
 const sizes=[[320,568,20,0],[375,667,20,0],[390,844,47,0],[430,932,59,0],[844,390,0,59],[568,320,20,0],[560,820,24,0],[768,1024,24,0],[1024,768,24,0],[1376,1032,24,0]];
 const failures=[];
 async function check(stage){
  for(const [width,height,top,side] of sizes){
   await page.setViewportSize({width,height});
   for (const scale of [1,1.24,1.35,2,53/17]){
    const errors=await page.evaluate(({scale,side,top,stage})=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      window.techLayout([top,side,20,side],scale,true,true,true);
      const errors=[];
      const header=rect('.site-header');
      const nav=rect('nav');
      if(header.top+scrollY<top-1 || header.bottom>rect('main').top+1)errors.push('header');
      if(Math.abs(nav.bottom-innerHeight)>1 || nav.top<=top)errors.push('tab bar position');
      if(rect('main').bottom+scrollY>document.documentElement.scrollHeight-nav.height+1)errors.push('obscured content');
      for(const button of document.querySelectorAll('nav button')){
       const b=button.getBoundingClientRect(),label=button.querySelector('span').getBoundingClientRect();
       if(b.top<nav.top || b.bottom>innerHeight-19 || b.left<side || b.right>innerWidth-side ||
         b.height<44 || b.width<44 || label.bottom>b.bottom+1 || label.top<b.top-1)errors.push('nav '+button.innerText);
      }
      if(stage==='more'){
       const track=rect('.day-night'),row=rect('.more-row[role=switch]');
       if(track.top<row.top || track.bottom>row.bottom || track.left<row.left || track.right>row.right ||
         row.bottom>rect('.system-mode').top+1)errors.push('appearance placement');
      }
      const controls=[...document.querySelectorAll('header a,header button')].map(el=>el.getBoundingClientRect());
      for(const [i,b] of controls.entries()){
       if(b.top+scrollY<top-1 || b.left<side-1 || b.right>innerWidth-side+1 || b.height<44)errors.push('control '+i);
       if(controls.slice(i+1).some(c=>c.left<b.right - 1 && c.right>b.left+1 && c.top<b.bottom - 1 && c.bottom>b.top+1))errors.push('collision');
      }
      if(document.documentElement.scrollWidth>innerWidth+1)errors.push('overflow '+document.documentElement.scrollWidth);
      if(document.querySelector('dialog[open]')){
       const box=rect('dialog');
       if(box.top<top-1 || box.bottom>innerHeight-19 || box.left<side || box.right>innerWidth-side)errors.push('modal');
      }
      for(const e of document.querySelectorAll('header *,main *,footer *,dialog *,nav *')){
       if(e.matches('.examples>span')||e.closest('.hero-art,svg') || e.matches('input,select') || !e.clientWidth)continue;
       if(e.scrollWidth>e.clientWidth+2)errors.push(e.className||e.tagName);
      }
      return [...new Set(errors)];
    },{scale,side,top,stage});
    if(errors.length)failures.push([stage,width,scale,errors]);
   }
  }
 }
 await page.locator('.preferences summary').click();
 await check('home');
 await page.locator('nav button').last().click();
 await page.locator('dialog[open] .ios-more').waitFor();
 await check('more');
 await page.locator('.modal-close').click();
 await page.locator('.preferences summary').click();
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
 assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector('main h1')),true);
 assert.equal(await page.locator('nav [aria-current] span').textContent(),'Catalog');
 await check('catalog');
 await page.locator('nav button').nth(2).click();
 await page.locator('.database-page').waitFor();
 assert.equal(await page.locator('nav [aria-current] span').textContent(),'Database');
 await check('database');
 await page.getByRole('button',{name:'Identify a device'}).click();
 await page.locator('.how-section').waitFor();
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 assert(await page.evaluate(()=>document.querySelector('.how-step:last-child').getBoundingClientRect().bottom<=document.querySelector('nav').getBoundingClientRect().top+1));
 console.log(failures.length,JSON.stringify(failures.slice(0,4)),JSON.stringify([...new Set(failures.flatMap(x=>x[3]))]));
 assert.equal(failures.length,0);
}finally{await browser.close()}
