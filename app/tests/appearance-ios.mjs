// Run against the iOS production preview. Only the native message transport is mocked.
import {chromium,webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM}));
const url=process.env.IOS_URL||'http://127.0.0.1:1444';
const key='tech-identifier.preferences.v1';
try{
 const errors=[];
 const page=await browser.newPage({...devices['iPhone 13'],deviceScaleFactor:1,colorScheme:'dark'});
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(15000);
 await page.addInitScript(()=>{
   window.events=[];
   window.webkit={messageHandlers:{appearance:{postMessage({event,mode}){
     window.events.push(event);
     if(event==='restore'){
       const saved=localStorage.getItem('mock-defaults')??mode;
       localStorage.setItem('mock-defaults',saved);
       window.techAppearance(saved,[0,.4,.86,1.01,1]);
     }else if(event==='select')localStorage.setItem('mock-defaults',mode);
   }}}};
 });
 const theme=value=>page.waitForSelector('html[data-theme='+value+']');
 const settle=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-switching')&&
   !document.querySelector('.day-night-thumb')?.getAnimations().length);
 const more=page.getByRole('button',{name:'More',exact:true});
 const toggle=page.getByRole('switch',{name:'Dark mode'});
 const close=page.getByRole('button',{name:'Close More'});
 await page.goto(url);
 await theme('dark');
 assert.equal(await page.locator('header nav,.site-footer,.appearance,#appearance-anchor,.how-step>span').count(),0);
 assert.equal(await page.locator('.how-step h3').count(),3);
 assert.equal(await page.locator('nav button').count(),4);
 await page.emulateMedia({colorScheme:'light'});
 await theme('light');
 await settle();
 await page.locator('#device-search').fill('Mac16,12');
 await page.locator('.device-card').first().waitFor();
 await page.locator('.preferences summary').tap();
 await page.getByRole('switch',{name:'Save device history'}).check();
 await page.locator('.history-panel').evaluate(el=>el.scrollIntoView({block:'center'}));
 await more.tap();
 assert.equal(await toggle.getAttribute('aria-checked'),'false');
 assert.equal(await page.locator('.day-night').count(),1);
 await page.locator('.day-night').tap();
 await theme('dark');
 assert.equal(await toggle.getAttribute('aria-checked'),'true');
 assert(await page.evaluate(()=>document.querySelector('.day-night-thumb').getAnimations().length>0));
 await settle();
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(16, 26, 40)');
 assert.equal(await page.locator('dialog').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(16, 26, 40)');
 assert.equal(await page.locator('.day-night-thumb').evaluate(e=>new DOMMatrixReadOnly(getComputedStyle(e).transform).m41),32);
 await close.tap();
 assert.equal(await page.locator('#device-search').inputValue(),'Mac16,12');
 assert(await page.locator('.preferences details').evaluate(e=>e.open));
 assert(await page.getByRole('switch',{name:'Save device history'}).isChecked());
 assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).mode,key),'dark');
 assert.equal(await page.evaluate(()=>localStorage.getItem('mock-defaults')),'dark');
 assert.deepEqual(await page.evaluate(()=>window.events),['restore','select']);
 await page.reload();
 await theme('dark');
 await more.tap();
 await page.emulateMedia({reducedMotion:'reduce'});
 await toggle.press('Space');
 await theme('light');
 assert.equal(await page.locator('.day-night-thumb').evaluate(e=>e.getAnimations().length),0);
 await page.evaluate(()=>{
   for(let i=0;i<3;i++)document.querySelector('.more-row[role=switch]').click();
   window.techAppearance('light',[]); // delayed startup message must not overwrite the user's preference
 });
 await theme('dark');
 await page.reload();
 await theme('dark');
 await more.tap();
 await page.getByRole('button',{name:'Follow System'}).tap();
 await theme('light');
 await page.emulateMedia({colorScheme:'dark'});
 await theme('dark');
 assert.equal(await toggle.getAttribute('aria-checked'),'true');
 await page.getByText('About the catalog').tap();
 assert(await page.locator('details[open] p').last().isVisible());
 await close.tap();
 for(const [action,label] of [['Identification help','Find your model number'],['Privacy policy','Privacy policy'],['Legal & licenses','Legal and licenses']]){
   await more.tap();
   await page.getByRole('button',{name:action}).tap();
   await page.getByRole('dialog',{name:label}).waitFor();
   assert.equal(await page.locator('dialog[open]').count(),1);
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!document.body.style.overflow);
 }
 await page.evaluate(k=>{localStorage.removeItem('mock-defaults');localStorage.setItem(k,JSON.stringify({mode:'light',enabled:true,recent:[]}))},key);
 await page.reload();
 await theme('light');
 assert.equal(await page.evaluate(()=>localStorage.getItem('mock-defaults')),'light');
 await page.evaluate(k=>{localStorage.removeItem(k);localStorage.setItem('mock-defaults','light')},key);
 await page.reload();
 await theme('light');
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.mode==='light',key);
 assert.deepEqual(errors,[]);
 // If the bridge is late or unavailable the control must still work and persist.
 const offline=await browser.newPage({...devices['iPhone SE'],colorScheme:'light'});
 await offline.goto(url);
 await offline.locator('nav button').last().tap();
 await offline.getByRole('switch',{name:'Dark mode'}).tap();
 await offline.waitForSelector('html[data-theme=dark]');
 await offline.reload();
 await offline.waitForSelector('html[data-theme=dark]');
 console.log('PASS appearance, History isolation, live system changes, rapid taps, migration, persistence, reduced motion, More and offline fallback');
}finally{await browser.close()}
