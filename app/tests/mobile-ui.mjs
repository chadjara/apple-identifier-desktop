import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  userAgent: devices['iPhone 13'].userAgent,
  permissions: ['clipboard-read', 'clipboard-write'],
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
});
const page = await context.newPage();
page.on('pageerror', error => { console.error('Page error:', error.message); process.exitCode = 1; });

async function waitFor(check, description) {
  await page.waitForFunction(check, null, { timeout: 20000 }).catch(error => {
    throw new Error('Timed out: ' + description + '\n' + error.message);
  });
}

async function checkModal(name) {
  const dialog = page.locator('dialog.modal[open]');
  await dialog.waitFor();
  const dimensions = await dialog.evaluate(element => {
    const r = element.getBoundingClientRect();
    const close = element.querySelector('.modal-close').getBoundingClientRect();
    const backdropFilter = getComputedStyle(element, '::backdrop').backdropFilter;
    return { top: r.top, bottom: r.bottom, center: (r.top + r.bottom) / 2,
      xRight: close.right, closeTop: close.top, backdropFilter };
  });
  assert(dimensions.top >= 14, name + ' overlaps the top phone safe area: ' + JSON.stringify(dimensions));
  assert(dimensions.bottom <= 844 - 14, name + ' overlaps the bottom phone area: ' + JSON.stringify(dimensions));
  assert(Math.abs(dimensions.center - 422) < 48, name + ' is not centered: ' + JSON.stringify(dimensions));
  assert(dimensions.xRight < 390 && dimensions.closeTop >= 14, name + ' close icon is offscreen');
  assert(dimensions.backdropFilter !== 'none', name + ' lost background blur');
  return dialog;
}

try {
  await page.goto('http://127.0.0.1:1420', { waitUntil: 'networkidle' });
  const search = page.getByRole('textbox', { name: 'Search Apple devices' });
  await search.waitFor();
  const arrowOffset = await page.locator('.search-submit').evaluate(button => {
    const icon = button.querySelector('svg');
    const outer = button.getBoundingClientRect();
    const inner = icon.getBoundingClientRect();
    return {
      x: (inner.left + inner.width / 2) - (outer.left + outer.width / 2),
      y: (inner.top + inner.height / 2) - (outer.top + outer.height / 2),
    };
  });
  assert(Math.abs(arrowOffset.x) <= 0.5 && Math.abs(arrowOffset.y) <= 0.5,
    'Search arrow should be centered: ' + JSON.stringify(arrowOffset));
  const initial = await page.evaluate(() => ({
    searchFont: parseFloat(getComputedStyle(document.querySelector('.search-form input')).fontSize),
    shortcutHint: !!document.querySelector('.search-form kbd'),
    zoomRestriction: /user-scalable=no|maximum-scale=1(?:[,"\s]|$)/.test(document.querySelector('meta[name="viewport"]').content),
    layoutWidth: document.documentElement.scrollWidth,
  }));
  assert(initial.searchFont >= 16, 'Mobile search field triggers automatic iOS focus zoom');
  assert(!initial.shortcutHint, 'Visible slash search shortcut hint was not removed');
  assert(!initial.zoomRestriction, 'Manual pinch zoom must remain available');
  assert(initial.layoutWidth <= 392, 'Page has horizontal overflow: ' + initial.layoutWidth);
  const guidance = page.locator('label.search-guidance');
  assert.equal(
    (await guidance.textContent()).trim(),
    'Search by model number, device name, or OS version',
    'Search types must be fully described outside the text input'
  );
  const guidanceLayout = await guidance.evaluate(element => {
    const label = element.getBoundingClientRect();
    const field = document.querySelector('.search-form').getBoundingClientRect();
    return { left: label.left, right: label.right, bottom: label.bottom, fieldTop: field.top };
  });
  assert(guidanceLayout.left >= 0 && guidanceLayout.right <= 390, 'Search guidance extends off the iPhone screen');
  assert(guidanceLayout.bottom < guidanceLayout.fieldTop, 'Search guidance is not above the field');
  assert.equal(await search.getAttribute('placeholder'), 'Enter a model number');
  const placeholderFont = await search.evaluate(input => parseFloat(getComputedStyle(input, '::placeholder').fontSize));
  assert(placeholderFont >= 14 && placeholderFont < 16, 'Mobile placeholder should be slightly smaller than typed text but readable: ' + placeholderFont);
  const placeholderFits = await search.evaluate(input => {
    const style = getComputedStyle(input, '::placeholder');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = style.font;
    const textWidth = ctx.measureText(input.placeholder).width;
    return textWidth <= input.clientWidth;
  });
  assert(placeholderFits, 'Search placeholder is truncated in mobile input');
  assert.equal(await page.getByText('That tiny number has a story.', { exact: false }).count(), 0);
  assert.equal(await page.getByText('A FAMILY RESEMBLANCE', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Big ideas. Small devices. And everything in between.', { exact: true }).count(), 0);
  assert.equal(await page.locator('.how-step h3').last().textContent(), 'Identify your Apple device.');

  await page.locator('#serial-note').waitFor();
  assert.match(await page.locator('#serial-note').textContent(), /try the model number\.$/);
  // Load the installed worker before disconnecting and pasting from the clipboard.
  await search.fill('A3240');
  await page.locator('.device-card').first().waitFor();
  await context.setOffline(true);
  try {
    await page.evaluate(() => navigator.clipboard.writeText('  qt739 234 y5n  '));
    await search.focus();
    await search.press('ControlOrMeta+a');
    await search.press('ControlOrMeta+v');
    await page.getByText('iPod classic', {exact:true}).first().waitFor();
    await search.fill(' f5kz 1234 n72j ');
    await page.locator('.device-card h3').filter({hasText:/^iPhone 11$/}).waitFor();
    await search.fill('F5KV1234JCL6');
    await page.getByText(/Possible matches for this serial number/).waitFor();
    assert.equal(await page.locator('.device-card').count(), 2);
    await search.fill('QT7392341ZH');
    await page.locator('.device-card h3').filter({hasText:/iPod shuffle/}).first().waitFor();
    await page.getByText(/Possible matches for this serial number/).waitFor();
    assert.equal(await page.locator('.device-card').count(), 3);
    await search.fill('Q7T6MX2P9Z');
    await page.getByText(/No reliable match/).waitFor();
    assert.equal(await page.locator('.device-card').count(), 0);
    assert.equal(new URL(page.url()).search, '');
    await search.fill('');
  } finally {
    await context.setOffline(false);
  }

  await page.getByRole('button', { name: /Find my model number/i }).first().click();
  await checkModal('Find my model number');
  await page.locator('dialog.modal .modal-close').click();
  await page.locator('dialog.modal[open]').waitFor({ state: 'detached' });

  await page.getByRole('button', { name: 'Legal & licenses' }).click();
  await checkModal('Legal and licenses');
  assert.equal(await page.locator('dialog.modal details').count(), 3, 'Catalog and serial code licenses must be available');
  await page.getByText('apple_data — MIT license', {exact:true}).click();
  assert((await page.locator('dialog.modal a[href="https://github.com/ajbeaver/apple_data"]').count()) > 0, 'Dataset provenance must remain linked');
  assert((await page.locator('dialog.modal a[href="https://github.com/littlebyteorg/appledb"]').count()) > 0, 'AppleDB provenance must remain linked');
  assert.equal(await page.locator('dialog.modal a[href*="fcc.report"]').count(), 0, 'No unnecessary regulatory mirror should appear in Legal & licenses');
  await page.locator('dialog.modal .modal-scroll').evaluate(e => e.scrollTop = e.scrollHeight);
  await page.locator('dialog.modal .modal-close').click();
  await page.locator('dialog.modal[open]').waitFor({ state: 'detached' });

  await page.getByRole('button', { name: 'Privacy policy' }).click();
  await checkModal('Privacy policy');
  await page.getByText('Searches and device lookups run on your device', { exact: false }).waitFor();
  await page.locator('dialog.modal .modal-scroll').evaluate(e => e.scrollTop = e.scrollHeight);
  await page.locator('dialog.modal .modal-close').click();
  await page.locator('dialog.modal[open]').waitFor({ state: 'detached' });

  await page.getByRole('button', { name: 'The database', exact: true }).click();
  await page.getByText('Clear about what’s known.').waitFor();
  assert.equal(await page.getByText('Needs verification', { exact: true }).count(), 0, 'Misleading global verification category must not be shown');
  assert((await page.getByText('Unverified EMC mappings', { exact: true }).count()) > 0, 'Detailed catalog uncertainty must remain disclosed');
  await page.getByRole('button', { name: 'Browse catalog' }).click();
  await page.locator('.filter-bar button', { hasText: 'iPhone' }).click();
  await search.fill('A3240');
  await waitFor(() => [...document.querySelectorAll('.device-card h3')].some(e => e.textContent.includes('MacBook Air')), 'finding a Mac after browsing iPhone');
  assert.equal((await page.locator('.filter-bar button.selected').first().textContent()).trim(), 'All devices', 'Old family filter blocked a new search');
  assert.equal(await page.locator('.sort-label select').inputValue(), 'relevance', 'New query must reset sort order');
  assert.equal(await page.locator('.device-card').first().locator('h3').textContent(), 'MacBook Air (13-inch, M4, 2025)');
  await page.locator('.search-submit').click();
  assert.equal(await search.evaluate(e => document.activeElement === e), false, 'Submitting search must not force input focus');

  const chips = page.locator('.device-card').first().locator('.copy-chip');
  assert.equal(await chips.count(), 2);
  for (const chip of await chips.all()) {
    await chip.click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await chip.textContent());
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.equal(await page.locator('.copy-feedback').textContent(), 'Copied ' + await chip.textContent());
  }
  await page.locator('.device-card').first().click();
  await waitFor(() => !!document.querySelector('dialog.modal[open] .detail-top h2'), 'opening device details');
  await checkModal('Device details');
  await page.locator('dialog .os-panel').getByText('Latest compatible').waitFor();
  assert.match(await page.locator('dialog .os-panel').innerText(), /macOS 27/);
  assert.equal(await page.getByRole('button', { name: 'Copy device link' }).count(), 0, 'Legacy device-share link should not appear');
  assert((await page.locator('dialog.modal .detail-sources a').count()) > 0, 'Source attribution links must remain visible');
  await page.locator('dialog.modal .modal-scroll').evaluate(e => e.scrollTop = e.scrollHeight);
  await page.locator('dialog.modal .modal-close').click();
  await page.locator('dialog.modal[open]').waitFor({ state: 'detached' });

  await search.fill('A1990');
  await waitFor(() => [...document.querySelectorAll('.device-card h3')].some(e => e.textContent.includes('MacBook Pro')), 'find FCC-backed MacBook record');
  await page.locator('.device-card').first().click();
  await waitFor(() => !!document.querySelector('dialog.modal[open] .detail-top h2'), 'open MacBook source details');
  assert.equal(await page.locator('dialog.modal .detail-sources a[href*="fcc.report"]').count(), 0, 'FCC mirror must not be linked from device details');
  assert((await page.locator('dialog.modal .detail-sources a').count()) > 0, 'Other catalog attribution must remain');
  await page.locator('dialog.modal .modal-close').click();
  await page.locator('dialog.modal[open]').waitFor({ state: 'detached' });
  
  await page.locator('.sort-label select').selectOption('newest');
  await search.fill('A3472');
  await waitFor(() => [...document.querySelectorAll('.device-card h3')].some(e => e.textContent.includes('iPhone 18 Pro')), 'fresh iPhone lookup');
  assert.equal(await page.locator('.sort-label select').inputValue(), 'relevance', 'Sort was not reset for fresh lookup');
  assert.equal((await page.locator('.filter-bar button.selected').first().textContent()).trim(), 'All devices');
  await page.locator('.device-card').first().click();
  await waitFor(() => !!document.querySelector('dialog.modal[open] .detail-top h2'), 'opening new device details');
  await checkModal('Second device details');
  assert.match(await page.locator('dialog.modal .detail-top h2').textContent(), /iPhone 18 Pro/);
  await page.locator('dialog.modal .modal-close').click();
  await page.locator('dialog.modal[open]').waitFor({ state: 'detached' });

  await search.fill('iOS 27.3');
  await page.getByText(/Compatible devices/).first().waitFor();
  await page.locator('.device-card').first().click();
  const panel = page.locator('dialog .os-panel');
  await panel.waitFor();
  assert.match(await panel.innerText(), /iOS 27.3/);
  assert(await panel.evaluate(e => e.scrollWidth <= e.clientWidth), 'Compatibility panel overflow');

  console.log('PASS: Mobile dialogs centered/closed, blur preserved, no input focus zoom, fresh identifier searches work.');
} finally {
  await browser.close();
}
