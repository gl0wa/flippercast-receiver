import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(new URL('../web/phone/package.json', import.meta.url))('playwright');
const origin = 'http://127.0.0.1:8787';
const remote = 'https://catalog.invalid/index.json';
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function download(page, label) {
  const event = page.waitForEvent('download');
  await button(page, label).click();
  const file = await event;
  return { name: file.suggestedFilename(), mimeType: 'application/json', buffer: await readFile(await file.path()) };
}

test('offline Studio backup on a fresh phone produces installable TV updates after a denied web import', async t => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  t.after(() => browser.close());
  const denied = [], errors = [];

  // Each cold start gets empty storage. Only local document and asset requests
  // are fulfilled from disk. No real server, DNS or pairing bridge is needed.
  async function start(app) {
    const context = await browser.newContext({
      serviceWorkers: 'block',
      ...(app === 'phone' ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }
        : { viewport: { width: 1920, height: 1080 } }),
    });
    context.setDefaultTimeout(6000);
    context.on('weberror', event => errors.push(event.error().message));
    await context.routeWebSocket('**/*', socket => {
      denied.push(socket.url());
      return socket.close();
    });
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      if (url.origin === origin && request.method() === 'GET' && !url.search) {
        // Full Chrome also requests the favicon as "other" after navigation.
        const type = request.resourceType();
        if (type === 'other' && app === 'tv' && name === 'favicon.ico') return route.fulfill({ status: 404 });
        const icon = type === 'other' && app === 'phone' && name === 'mark.svg';
        if (icon || (['document', 'stylesheet', 'script', 'image'].includes(type) &&
            /^[\w-]+\.(html|css|js|svg|png)$/.test(name))) {
          return route.fulfill({ path: fileURLToPath(new URL('../web/' + app + '/' + name, import.meta.url)) });
        }
      }
      denied.push(request.method() + ' ' + request.url());
      return route.abort('internetdisconnected');
    });
    const page = await context.newPage();
    await page.goto(origin);
    assert.deepEqual(denied, []);
    return page;
  }

  const original = await start('phone');
  await button(original, 'Catalogues').tap();
  await button(original, '+ Add').tap();
  await original.getByLabel('Address or pasted JSON').fill(remote);
  await button(original, 'Preview catalogue').tap();
  await original.getByText(/Local mode accepts private/).waitFor();
  assert.deepEqual(denied, []);
  await original.getByLabel('Allow web import').check();
  await button(original, 'Preview catalogue').tap();
  await original.getByText(/Cannot reach source/).waitFor();
  assert.deepEqual(denied.splice(0), ['GET ' + remote]);
  await button(original, 'Close').tap();
  await button(original, 'Studio').tap();
  await original.getByLabel('App name').fill('Offline dice');
  await button(original, 'Catalogues').tap();
  await button(original, 'Backup & restore').tap();
  await original.getByLabel(/Current Studio draft/).check();
  const backup = await download(original, 'Save backup');
  await original.context().close();

  const phone = await start('phone');
  await button(phone, 'Catalogues').tap();
  await button(phone, 'Backup & restore').tap();
  await phone.getByLabel('Phone backup').setInputFiles(backup);
  await button(phone, 'Review backup').tap();
  await phone.getByLabel(/Replace current Studio draft/).check();
  await button(phone, 'Apply restore').tap();
  await button(phone, 'Studio').tap();
  assert.equal(await phone.getByLabel('App name').inputValue(), 'Offline dice');

  const tv = await start('tv');
  for (const version of ['1.0.0', '1.1.0']) {
    await phone.getByLabel('Version').fill(version);
    await button(phone, 'Validate package').tap();
    const pkg = await download(phone, 'Save org.example.action.fcp.json');
    const index = await download(phone, 'Save catalog.json');
    await tv.locator('#files').setInputFiles([index, pkg]);
    await tv.locator('#b-approve').waitFor();
    assert.equal(await tv.evaluate(() => document.activeElement.id), 'b-cancel');
    await tv.keyboard.press('ArrowRight');
    await tv.keyboard.press('Enter');
    if (version === '1.0.0') {
      await tv.locator('.card').filter({ hasText: 'Offline dice' }).click();
    } else {
      await tv.locator('#b-updates').click();
      await tv.getByText('Offline dice · v1.0.0 → v1.1.0').click();
    }
    await tv.locator('#b-install').click();
    await tv.locator('#b-confirm').click();
    await button(tv, 'Open v' + version).waitFor();
  }
  await button(tv, 'Open v1.1.0').click();
  await tv.keyboard.press('Enter');
  await tv.locator('.result').filter({ hasText: /^\d+$/ }).waitFor();
  assert.deepEqual(denied, []);
  assert.deepEqual(errors, []);
});
