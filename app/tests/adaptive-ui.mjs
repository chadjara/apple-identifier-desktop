import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// These are layout stress cases, not a substitute for native Duo/iPad testing.
const sizes = [
  [320, 640], [390, 844], [844, 390], [768, 1024],
  [1024, 768], [1032, 1376], [1376, 1032], [560, 780], [900, 560],
];
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', error => { console.error(error); process.exitCode = 1; });
  await page.goto('http://127.0.0.1:1420', { waitUntil: 'networkidle' });
  const search = page.getByRole('textbox', { name: 'Search Apple devices' });
  async function checkLayout(label) {
    const dimensions = await page.evaluate(() => ({
      width: innerWidth, scroll: document.documentElement.scrollWidth,
      font: parseFloat(getComputedStyle(document.querySelector('.search-form input')).fontSize),
    }));
    assert(dimensions.scroll <= dimensions.width + 2, `${label}: horizontal overflow ${JSON.stringify(dimensions)}`);
    assert(dimensions.font >= 16, `${label}: search field can trigger focus zoom`);
  }
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await checkLayout(`Home ${width}x${height}`);
  }
  await search.fill('A3240');
  await page.locator('.device-card').first().waitFor();
  await page.locator('.device-card').first().click();
  const dialog = page.locator('dialog.modal[open]');
  await dialog.waitFor();
  // Preserve the open result while folding, rotating or resizing the window.
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await checkLayout(`Details ${width}x${height}`);
    const bounds = await dialog.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const close = element.querySelector('.modal-close').getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
        closeLeft: close.left, closeRight: close.right, closeTop: close.top, closeBottom: close.bottom };
    });
    assert(bounds.left >= 0 && bounds.right <= width + 1, `Dialog exceeds width: ${JSON.stringify(bounds)}`);
    assert(bounds.top >= 14 && bounds.bottom <= height - 14, `Dialog exceeds height: ${JSON.stringify(bounds)}`);
    assert(bounds.closeLeft >= 0 && bounds.closeRight <= width && bounds.closeTop >= 14 && bounds.closeBottom <= height - 14,
      `Close button offscreen: ${JSON.stringify(bounds)}`);
    assert.match(await dialog.locator('.detail-top h2').textContent(), /MacBook Air/);
  }
  await dialog.locator('.modal-close').click();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(await search.inputValue(), 'A3240', 'Resizing lost the search');
  console.log(`PASS: ${sizes.length} adaptive layouts, retained search/details, usable dialogs, touch input sizing.`);
} finally {
  await browser.close();
}
