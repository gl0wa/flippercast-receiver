import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { standalone } from '../web/phone/standalone.mjs';
import { parse, verifyPackage } from '../web/phone/sdk.js';

const { chromium } = createRequire(new URL('../web/phone/package.json', import.meta.url))('playwright');

test('offline Studio edits, simulates and exports verified bytes from a single file', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'studio-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'Studio.html');
  const html = await standalone();
  assert.equal(await standalone(), html);
  assert.match(html, /function verifyPackage\(/);
  await writeFile(file, html);
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL(file).href);
  const click = name => page.getByRole('button', { name, exact: true }).click();
  await page.getByLabel('Sides', { exact: false }).fill('12');
  await click('Validate package');
  await click('Simulate');
  await click('OK');
  assert.match(await page.locator('output').innerText(), /^Roll · (?:[1-9]|1[0-2]) = /);
  await click('Close');
  assert.equal(await page.getByText(/Preview on TV|Send to Flipper SD/).count(), 0);
  async function save(name) {
    const event = page.waitForEvent('download');
    await click('Save ' + name);
    const download = await event;
    assert.equal(download.suggestedFilename(), name);
    return readFile(await download.path());
  }
  const index = parse('catalog', await save('catalog.json'));
  const [release] = index.releases;
  const pkg = await verifyPackage(await save(release.path), release);
  assert.equal(pkg.main.action.sides, 12);
  await page.getByLabel('App name').fill('Edited after validation');
  assert.equal(await page.getByText('Simulate').count(), 0);
  assert.deepEqual(errors, []);
});
