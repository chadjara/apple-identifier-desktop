import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try {
  const page=await browser.newPage(devices['iPhone 13']);
  page.setDefaultTimeout(5000);
  await page.goto('http://127.0.0.1:1452');
  for(const [name,status] of [['iPhone XS','Vintage'],['iPhone 5s (GSM)','Obsolete'],['iPhone 6s',null],['MacBook Air (13-inch, M4, 2025)',null]]){
    await page.locator('#device-search').fill(name.startsWith('MacBook')?'A3240':name.split(' (')[0]);
    await page.getByRole('button',{name,exact:true}).first().click();
    const dialog=page.locator('dialog[open]');
    await dialog.waitFor();
    const box=dialog.locator('.service-status');
    assert.equal(await box.count(),status?1:0);
    if(status){
      assert.equal(await box.innerText(),status);
      assert.equal(await box.locator('a').count(),0);
      assert.equal(await dialog.locator('.os-panel + .service-status').count(),1);
    }
    await dialog.locator('.modal-close').click();
  }
  console.log('PASS: status order, wording, links, uncertain and unlisted devices');
}finally{await browser.close()}
