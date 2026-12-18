import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try{
 const page=await browser.newPage({...devices['iPhone 13'],colorScheme:'dark'});
 page.setDefaultTimeout(5000);
 const key='tech-identifier.preferences.v1';
 await page.addInitScript(()=>{
   window.positions=[];
   window.choose=mode=>{
     localStorage.setItem('mock-defaults',mode);
     window.techAppearance(mode,true);
   };
   window.webkit={messageHandlers:{appearance:{postMessage(data){
     if(data.event==='restore'){
       const mode=localStorage.getItem('mock-defaults')??data.mode;
       localStorage.setItem('mock-defaults',mode);
       window.techAppearance(mode,false);
     }else window.positions.push(data);
   }}}};
 });
 const theme=value=>page.waitForSelector('html[data-theme='+value+']');
 const select=value=>page.evaluate(mode=>window.choose(mode),value);
 await page.goto('http://127.0.0.1:1444');
 await theme('dark');
 assert.equal(await page.locator('.appearance select').count(),0);
 assert.equal(await page.locator('#appearance-anchor').count(),1);
 await page.waitForFunction(()=>window.positions.at(-1)?.event==='place');
 await page.emulateMedia({colorScheme:'light'});
 await theme('light');
 await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-switching'));
 await page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
 await select('dark');
 await theme('dark');
 const animatedProperties=await page.evaluate(()=>document.body.getAnimations().map(a=>a.transitionProperty));
 assert(animatedProperties.includes('background-color'));
 await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-switching'));
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(16, 26, 40)');
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).mode==='dark',key);
 await page.reload();
 await theme('dark');
 await page.getByRole('button',{name:/Find my model number/}).first().click();
 await page.waitForFunction(()=>window.positions.at(-1)?.event==='hide');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>window.positions.at(-1)?.event==='place');
 await page.emulateMedia({reducedMotion:'reduce'});
 await select('light');
 await theme('light');
 assert.equal(await page.evaluate(()=>document.body.getAnimations().length),0);
 await page.evaluate(()=>{window.choose('dark');window.choose('light');window.choose('dark')});
 await page.reload();
 await theme('dark');
 await select('system');
 await theme('light');
 await page.emulateMedia({colorScheme:'dark'});
 await theme('dark');
 await page.evaluate(k=>{localStorage.removeItem('mock-defaults');localStorage.setItem(k,JSON.stringify({mode:'light',enabled:true,recent:[]}))},key);
 await page.reload();
 await theme('light');
 assert.equal(await page.evaluate(()=>localStorage.getItem('mock-defaults')),'light');
 console.log('PASS system, transitions, reduced motion, rapid changes, migration, reload, dialog visibility');
}finally{await browser.close()}
