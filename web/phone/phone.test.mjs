import test from 'node:test';
import { crc32 } from 'node:zlib';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { verifyPackage, parse } from './sdk.js';
import { snapshots } from './snapshots.js';
import { address } from './imports.js';

const host = 'http://192.168.10.11:8787';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const select = (page, name) => button(page, name).click();
const example = 'https://example.org/catalog.json';
const photo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAG8AAABvCAYAAADixZ5gAAAAAklEQVR4AewaftIAAAQPSURBVO3BQQ4kuRHAQFLo/3+ZnkveBBSqt9ceGYqwP7iOtLiOtbiOtbiOtbiOtbiOtbiOtbiOtbiOtbiOtbiOtbiO9eEllV+reKLyRsWOyqjYURkVOyq/VvHG4jrW4jrWh3+g4lsqOyqjYqfiicoTlScqo2Kn4lsq31pcx1pcx/rwIypPKp5UPFF5o2KojIqhMiqGyhsqTyp+YXEda3Ed68NfTOUXVEbFE5VR8bdaXMdaXMf68JdRGRU7KqNiR2VU/D9aXMdaXMf68CMVv1AxVN5QGRVPVEbFUBkqo+JJxX/L4jrW4jrWh39A5ddURsVQGRVDZVQMlVExVEbFUBkVQ+WJyv/C4jrW4jqW/cHBVJ5UDJUnFSdYXMdaXMf68JLKqBgqo2KojIqhMip+oWKoDJVRMVRGxY7KqHiiMip2VEbFtxbXsRbXsT78Ayqj4o2KoTIqdlRGxaj4VsW3VEbFqBgqo2JUDJVR8cbiOtbiOtaHf1nFUPlWxVB5UvELFU9UdiqGyq8trmMtrmN9+JepjIodlR2VnYqhMip2VEbFUBkVOyo7FTsqOxVDZVR8a3Eda3Edy/7gSyo7FU9UnlQMlZ2KN1R2KobKGxU7KqNiqOxUvLG4jrW4jvXhJZWdih2VUTEqhsqTiqEyVHYqhspOxU7FjsovVAyVby2uYy2uY314qWJHZVSMih2VnYonFU9UnqiMijcqhsobKr+wuI61uI714V+g8qRiqAyVnYqh8kbFUNlRGRVD5Y2KofKk4luL61iL61gfXlIZFTsVOypDZVTsqOxUDJVRMVSGypOKN1RGxbdURsUbi+tYi+tYH16qGCpPVEbFt1R+oWKo/LeojIqh8q3FdazFdawPL6mMiqEyVJ6ojIo3KnZURsWOyr9JZVTsqPzC4jrW4jqW/cGXVJ5UDJVR8URlVPyCypOKN1SeVAyVUfGtxXWsxXWsDy+pjIqhsqMyKobKqBgqo+KJyqjYUfmWyrcqdip+YXEda3Edy/7gL6KyU7GjslOxozIqnqiMiicqo2KoPKl4Y3Eda3Ed68NLKr9WMSqeqIyKHZVRMSqGyqgYKk9URsWOyqgYKr+wuI61uI714R+o+JbKE5VR8UTlicqTiqGyU/ELFd9aXMdaXMf68CMqTyqeqOyo7KiMiqEyVH5B5Y2KnYqhMireWFzHWlzH+vCXqdhR+VbFUBkV36rYUdlR+bXFdazFdawPfxmVf1PFUHlS8URlR2VU7Kh8a3Eda3Ed68OPVPxCxY7KqBgqv1AxVIbKqBgqo+INlVHxrcV1rMV1rA//gMqvqYyKHZX/tYqhslPxRGVUvLG4jrW4jmV/cB1pcR1rcR1rcR1rcR1rcR1rcR1rcR1rcR1rcR1rcR1rcR3rP2LSFDUnpH4GAAAAAElFTkSuQmCC', 'base64');
const file = (name, buffer, mimeType = 'application/json') => ({ name, buffer, mimeType });

test('only explicit web imports, no credentials or non-LAN HTTP', () => {
  for (const url of [example, 'http://10.example.com/', 'http://172.32.0.1/', 'https://192.168.1.1.example.org/'])
    assert.throws(() => address(url, false));
  for (const url of ['http://example.org/', 'file:///test', 'https://user@example.com/', example + '?key=123', example + '#test'])
    assert.throws(() => address(url, true));
  assert.equal(address(example, true), example);
  assert.equal(address(host, false), host + '/');
});

test('both offline snapshots match release manifests and digests', async () => {
  assert.equal(snapshots.length, 2);
  for (const { catalog, files } of snapshots) {
    parse('catalog', Buffer.from(JSON.stringify(catalog)));
    for (const r of catalog.releases) await verifyPackage(Buffer.from(files[r.sha256]), r);
  }
});

test('Pixel-sized phone and TV renderer with simulated session bridge', async t => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  t.after(() => browser.close());
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const phone = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 448, height: 998 } });
  const errors = [], sent = [], external = [];
  const diceRelease = snapshots[1].catalog.releases[0];
  const packageURL = new URL(diceRelease.path, example).href;
  let active = true, sdStatus, sdError;
  for (const page of [phone, tv]) {
    page.setDefaultTimeout(5500);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.text().includes('Content Security Policy')) errors.push(msg.text()); });
    await page.route('**/*', async route => {
      const request = route.request();
      const { origin, pathname } = new URL(request.url());
      if (origin !== host) {
        external.push(request.url());
        if (request.url() === example) return route.fulfill({ json: snapshots[1].catalog, headers: { 'Access-Control-Allow-Origin': '*' } });
        if (request.url() === packageURL) return route.fulfill({
          body: snapshots[1].files[diceRelease.sha256], headers: { 'Access-Control-Allow-Origin': '*' },
        });
        return route.abort();
      }
      if (!pathname.startsWith('/api/')) {
        const name = pathname === '/' ? 'index.html' : pathname.slice(1);
        assert.match(name, /^[\w.-]+$/);
        return route.fulfill({ path: fileURLToPath(new URL((page === tv ? '../tv/' : './') + name, import.meta.url)) });
      }
      const payload = request.postDataJSON();
      assert.equal(request.method(), 'POST');
      if (pathname === '/api/pair') {
        if (payload.code !== '012345') return route.fulfill({ status: 401, json: {} });
        return route.fulfill({ status: 202, json: { status: 'pending', ticket: 'ticket-example', expiresIn: 60 } });
      }
      if (pathname === '/api/status') {
        assert.equal(payload.ticket, 'ticket-example');
        active = true;
        sdStatus = undefined;
        return route.fulfill({ json: { status: 'paired', token: 'test-only', expiresIn: 3600 } });
      }
      assert.equal(request.headers().authorization, 'Bearer test-only');
      if (!active) return route.fulfill({ status: 401, json: {} });
      if (pathname === '/api/state') {
        const state = await tv.evaluate(() => window.FlipperCastTV.state());
        return route.fulfill({ json: { v: 1, type: 'state', ...state, sdStatus } });
      }
      if (pathname === '/api/revoke') active = false;
      if (pathname === '/api/message') {
        sent.push(payload);
        if (payload.type === 'sd_offer') {
          if (sdError) return route.fulfill({ status: sdError, json: { error: 'offer rejected' } });
          sdStatus = 'pending';
        } else await tv.evaluate(data => window.FlipperCastTV.receive(data), payload);
      }
      return route.fulfill({ json: { ok: true } });
    });
  }
  await tv.goto(host);
  await phone.goto(host + '/#code=012345');
  assert.equal(phone.url(), host + '/');
  await phone.getByText('ticket', { exact: true }).waitFor();
  await button(phone, 'Revoke').waitFor();
  assert.equal(await phone.evaluate(() => window.isSecureContext), false);
  assert.equal(await phone.evaluate(() => localStorage.length), 0);
  await select(phone, 'Right');
  await phone.locator('#selection').filter({ hasText: 'Focus' }).waitFor();
  assert.deepEqual(sent[0], { v: 1, type: 'input', key: 'right' });

  await select(phone, 'Studio');
  await phone.getByLabel('App name').fill('Test Dice 🎲');
  await phone.getByLabel('Sides').fill('101');
  await select(phone, 'Validate package');
  await phone.locator('.validation').filter({ hasText: 'sides' }).waitFor();
  await phone.getByLabel('Sides').fill('12');
  await select(phone, 'Validate package');
  await select(phone, 'Simulate');
  await select(phone, 'OK');
  await phone.locator('output').filter({ hasText: /Roll · \d+ = \d+/ }).waitFor();
  await select(phone, 'Close');
  await select(phone, 'Preview on TV');
  await tv.locator('#b-preview').waitFor();
  await select(tv, 'Allow preview');
  await tv.getByText('Private preview').waitFor();
  await select(phone, 'Close');
  const files = [];
  for (const name of ['org.example.action.fcp.json', 'catalog.json', 'manifest.json', 'release.json']) {
    const download = phone.waitForEvent('download');
    await select(phone, 'Save ' + name);
    const saved = await download;
    assert.equal(saved.suggestedFilename(), name);
    files.push(file(name, await readFile(await saved.path())));
  }
  const catalog = parse('catalog', files[1].buffer);
  await verifyPackage(files[0].buffer, catalog.releases[0]);
  assert.deepEqual(parse('manifest', files[2].buffer), catalog.releases[0].manifest);
  assert.deepEqual(parse('release', files[3].buffer), catalog.releases[0]);
  const offers = () => sent.filter(message => message.type === 'sd_offer');
  const sdReview = () => select(phone, 'Send to Flipper SD');
  const sdConfirm = () => select(phone, 'Confirm SD offer');
  const result = text => phone.locator('dialog .sd-status').filter({ hasText: text }).waitFor();
  await sdReview();
  await phone.getByText('Permissions · None', { exact: true }).waitFor();
  await phone.getByText('SHA-256 ' + catalog.releases[0].sha256).waitFor();
  await select(phone, 'Close');
  assert.equal(offers().length, 0);
  await sdReview();
  sdError = 409;
  await sdConfirm();
  await phone.getByText(/Another SD transfer/).waitFor();
  sdError = 400;
  await sdConfirm();
  await phone.getByText(/TV rejected this SD offer/).waitFor();
  sdError = undefined;
  await sdConfirm();
  const expectedOffer = { v: 1, type: 'sd_offer', raw: files[0].buffer.toString() };
  await result('Waiting for Flipper');
  assert.equal(offers().length, 3);
  assert.deepEqual(offers().at(-1), expectedOffer);
  // A window message can update selection, never an SD acknowledgement.
  const afterMessage = await phone.evaluate(() => {
    const data = { v: 1, type: 'state', screen: 'test', sdStatus: 'installed' };
    window.dispatchEvent(new MessageEvent('message', { source: window, origin: location.origin, data }));
    return [document.querySelector('#selection').textContent, document.querySelector('dialog .sd-status').textContent];
  });
  assert.equal(afterMessage[0], 'test');
  assert.match(afterMessage[1], /Waiting for Flipper/);
  sdStatus = 'rejected';
  await result('declined');
  await select(phone, 'Close');
  await select(phone, 'Submission guide');
  await button(phone, 'Open GitHub issue form ↗').waitFor();
  await select(phone, 'Close');
  await select(phone, 'New or import');
  await phone.getByLabel('Existing package').setInputFiles(files[0]);
  await select(phone, 'Open package');
  await select(phone, 'Import artwork');
  await phone.getByLabel('Manifest JSON').setInputFiles(files[2]);
  await select(phone, 'Apply artwork');

  await select(phone, 'Catalogues');
  await select(phone, '+ Add');
  const picker = phone.getByLabel('Offline index');
  const tampered = Buffer.from(files[0].buffer);
  tampered[0] ^= 1;
  await picker.setInputFiles([file(files[0].name, tampered), files[1]]);
  await select(phone, 'Preview files');
  await phone.getByText('SHA-256 mismatch').waitFor();
  await picker.setInputFiles(files.slice(0, 2));
  await select(phone, 'Preview files');
  await select(phone, 'Approve catalogue');
  await select(tv, 'Add source');
  await sdReview();
  await phone.getByText(/Publisher My Studio/).waitFor();
  assert.equal(offers().length, 3);
  await sdConfirm();
  await result('Waiting for Flipper');
  assert.deepEqual(offers()[3], expectedOffer);
  sdStatus = 'installed';
  await result('reported installation');
  await select(phone, 'Close');
  await phone.locator('.card.source').click();
  await select(phone, 'Verify & send to TV');
  await phone.getByText('Package queued').waitFor();
  assert.equal(sent.at(-1).raw, files[0].buffer.toString());
  await select(tv, 'Install in browser');
  await tv.locator('#b-confirm').click();
  await select(tv, 'Open v1.0.0');
  await select(phone, 'Close');
  await select(phone, 'Remote');
  await select(phone, 'OK');
  await tv.locator('.result').filter({ hasText: /^\d+$/ }).waitFor();
  await select(phone, 'Catalogues');
  await phone.locator('.card.source').click();
  await select(phone, 'Disable');
  assert.equal(await button(phone, 'Verify & send to TV').count(), 0);
  assert.equal(await button(phone, 'Send to Flipper SD').count(), 0);
  await select(phone, 'Enable');
  await select(phone, 'Remove');
  await select(phone, 'Confirm removal');
  assert.equal(await phone.locator('.card.source').count(), 0);

  await phone.getByRole('button', { name: /FlipperCast Official/ }).click();
  await phone.getByLabel('Also send index to TV').uncheck();
  await select(phone, 'Approve catalogue');
  await button(phone, 'Send to Flipper SD').first().click();
  await phone.getByText('Permissions · controller.input', { exact: true }).waitFor();
  await sdConfirm();
  await result('Waiting for Flipper');
  await select(phone, 'Close');
  sdStatus = 'failed';
  await select(phone, 'Remote');
  await phone.locator('#pairing .sd-status').filter({ hasText: 'Transfer failed' }).waitFor();
  await select(phone, 'Catalogues');
  await select(phone, '+ Add');
  const pasted = phone.getByLabel('Address or pasted JSON');
  await pasted.fill('{"schemaVersion":"1.0.0","schemaVersion":"1.0.0"}');
  await select(phone, 'Preview catalogue');
  await phone.getByText('Duplicate JSON key').waitFor();
  await phone.getByLabel('QR photo').setInputFiles(file('qr.png', photo, 'image/png'));
  await select(phone, 'Read QR');
  await phone.waitForFunction(url => document.querySelector('dialog textarea')?.value === url, example);
  await select(phone, 'Preview catalogue');
  await phone.getByText(/Local mode accepts private/).waitFor();
  assert.deepEqual(external, []);
  await phone.getByLabel('Allow web import').check();
  await select(phone, 'Preview catalogue');
  await phone.getByText('Review catalogue').waitFor();
  assert.deepEqual(external, [example]);
  await phone.getByLabel(/Import changed from/).check();
  await phone.getByLabel('Also send index to TV').uncheck();
  const beforeDownload = sent.length;
  await select(phone, 'Approve catalogue');
  await sdReview();
  await phone.getByText('Choose a file first.').waitFor();
  assert.deepEqual(external, [example]);
  await select(phone, 'Download & verify');
  await phone.getByText(/Verified Dice Roller/).waitFor();
  await sdReview();
  await phone.getByText('SHA-256 ' + diceRelease.sha256).waitFor();
  assert.deepEqual(external, [example, packageURL]);
  assert.equal(sent.length, beforeDownload);
  await select(phone, 'Close');
  await t.test('Workshop imports from HTTPS and files, then opens and validates in Studio', async () => {
    // Use the receiver's exact publisher bytes without bundling Workshop on the phone.
    const { catalog, files } = await tv.evaluate(() => snapshot.find(s => s.catalog.id === 'io.github.gl0wa.workshop'));
    assert.equal(catalog.releases.length, 16);
    const packages = catalog.releases.map(r => file(r.path, Buffer.from(files[r.sha256])));
    const index = file('catalog.json', Buffer.from(JSON.stringify(catalog)));
    const url = 'https://gl0wa.github.io/flippercast-apps/workshop/catalog.json';
    const first = catalog.releases[0];
    const contacts = [];
    const responses = new Map([index, ...packages].map(pkg => [new URL(pkg.name, url).href, pkg.buffer]));
    await phone.route(requestURL => responses.has(requestURL.href), route => {
      const address = route.request().url();
      contacts.push(address);
      return route.fulfill({ body: responses.get(address), headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    const click = name => select(phone, name);
    const saved = () => phone.evaluate(id =>
      JSON.parse(localStorage.getItem('flippercast.sources.1')).find(s => s.catalog.id === id), catalog.id);
    assert.equal(await phone.getByText(catalog.name).count(), 0);
    await click('+ Add');
    await pasted.fill(url);
    await click('Preview catalogue');
    await phone.getByText(/Local mode accepts private/).waitFor();
    assert.deepEqual(contacts, []);
    await phone.getByLabel('Allow web import').check();
    await click('Preview catalogue');
    await phone.getByLabel('Also send index to TV').uncheck();
    assert.equal(await phone.locator('dialog .app').filter({ hasText: 'SDK 1.1.0 · Compatible' }).count(), 16);
    await click('Approve catalogue');
    await button(phone, 'Download & verify').first().waitFor();
    assert.deepEqual(contacts, [url]);
    for (const release of catalog.releases) {
      await button(phone, 'Download & verify').first().click();
      await phone.locator('#result').filter({ hasText: 'Verified ' + release.manifest.name + '.' }).waitFor();
    }
    assert.deepEqual(contacts, [...responses.keys()]);
    assert.deepEqual((await saved()).files, files);
    await click('Remove');
    await click('Confirm removal');

    await click('+ Add');
    const damaged = Buffer.from(packages[0].buffer);
    damaged[0] ^= 1;
    await picker.setInputFiles([index, file(first.path, damaged), ...packages.slice(1)]);
    await click('Preview files');
    await phone.getByText(first.path + ' · SHA-256 mismatch').waitFor();
    assert.equal(await saved(), undefined);
    await picker.setInputFiles([index, ...packages]);
    await click('Preview files');
    await click('Approve catalogue');
    await select(tv, 'Replace index');
    assert.deepEqual((await saved()).files, files);
    assert.equal(await button(phone, 'Save package').count(), 16);
    await click('Close');

    await click('Studio');
    for (const pkg of packages) {
      const { main, manifest } = JSON.parse(pkg.buffer);
      await click('New or import');
      await phone.getByLabel('Existing package').setInputFiles(pkg);
      await click('Open package');
      await phone.getByText('Workshop · ' + main.activity, { exact: true }).waitFor();
      assert.equal(await phone.getByLabel('App name').inputValue(), manifest.name);
      await click('Validate package');
      await button(phone, 'Save ' + manifest.id + '.fcp.json').waitFor();
      assert.equal(await button(phone, 'Simulate').count(), 0);
    }
    await click('Preview on TV');
    await select(tv, 'Allow preview');
    await tv.locator('canvas.activity-screen').waitFor();
    assert.deepEqual(sent.at(-1).package, JSON.parse(packages.at(-1).buffer));
    await click('Close');
    assert.deepEqual(contacts, [...responses.keys()]);
    assert.deepEqual(external, [example, packageURL]);
  });
  for (const width of [320, 360, 412, 448, 800]) {
    await phone.setViewportSize({ width, height: 812 });
    for (const name of ['Studio', 'Catalogues', 'Remote']) {
      await select(phone, name);
      assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name + ' at ' + width);
    }
  }
  await phone.reload();
  await select(phone, 'Revoke');
  await button(phone, 'Pair TV').waitFor();
  assert.equal(active, false);
  await phone.locator('#code').fill('111111');
  await select(phone, 'Pair TV');
  await phone.getByText(/Code expired/).waitFor();
  await phone.locator('#code').fill('012345');
  await select(phone, 'Pair TV');
  await button(phone, 'Revoke').waitFor();
  assert.equal(await phone.locator('#pairing .sd-status').textContent(), '');
  active = false;
  await button(phone, 'Pair TV').waitFor();
  assert.deepEqual(errors, []);
});

test('offline backup validates before consent and restores atomically without contacting a host', async t => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  page.setDefaultTimeout(4000);
  const unexpected = [];
  page.on('pageerror', error => unexpected.push(error.message));
  let loading = true;
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    // Chrome can fetch the bundled tab icon after the page load event.
    // Keep API calls, query strings and every other post-load request blocked.
    const icon = route.request().url() === host + '/mark.svg' &&
      route.request().method() === 'GET' && ['image','other'].includes(route.request().resourceType());
    if (icon || (loading && origin === host && /^\/(?:[\w-]+\.(?:js|css|svg))?$/.test(pathname))) {
      const name = pathname.slice(1) || 'index.html';
      return route.fulfill({ path: fileURLToPath(new URL(name, import.meta.url)) });
    }
    unexpected.push(route.request().url());
    return route.abort();
  });
  const key = 'flippercast.sources.1';
  const saved = () => page.evaluate(key => localStorage.getItem(key), key);
  const click = name => select(page, name);
  const choose = async buffer => {
    await page.getByLabel('Phone backup').setInputFiles(file('backup.json', buffer));
    await click('Review backup');
    await page.locator('dialog #error:not(:empty), dialog #modal-title:text-is("Review restore")').waitFor();
  };
  const download = async () => {
    const event = page.waitForEvent('download');
    await click('Save backup');
    return readFile(await (await event).path());
  };
  await page.goto(host);
  const source = { ...snapshots[1], enabled: false, url: example, previous: snapshots[0] };
  await page.evaluate(({ key, source }) => {
    localStorage.setItem(key, JSON.stringify([source]));
    localStorage.setItem('unrelated', 'private-marker');
    sessionStorage.setItem('ticket', 'session-marker');
  }, { key, source });
  await page.reload();
  loading = false;
  await click('Studio');
  const name = page.getByLabel('App name');
  await name.fill('Lucky 🎲');
  await click('Catalogues');
  await click('Backup & restore');
  assert.equal(JSON.parse(await download()).draft, null);
  await page.getByLabel(/Current Studio draft/).check();
  const bytes = await download();
  assert.doesNotMatch(bytes.toString(), /private-marker|session-marker|example\.org|previous|ticket|io\.github\.gl0wa\.official/);
  const data = JSON.parse(bytes);
  assert.deepEqual(data.sources[0].files, source.files);
  assert.equal(JSON.parse(data.draft).manifest.name, 'Lucky 🎲');
  await click('Close');
  await page.locator('.card.source').click();
  await click('Remove');
  await click('Confirm removal');
  await click('Studio');
  await name.fill('Keep me');
  await click('Catalogues');
  await click('Backup & restore');

  // Reseal malformed inputs independently so the SDK and conflict checks run.
  function modified(change) {
    const { format, sources, draft } = structuredClone(data);
    const payload = { format, sources, draft };
    change(payload, sources[0]);
    const sum = crc32(JSON.stringify(payload)).toString(16).padStart(8, '0');
    return Buffer.from(JSON.stringify({ crc32: sum, ...payload }));
  }
  const digest = source.catalog.releases[0].sha256;
  for (const [buffer, error] of [
    [Buffer.alloc(2097153), /exceeds/],
    [Buffer.from([0xff]), /Invalid backup/],
    [Buffer.from(bytes.toString().replace('Lucky', 'Lumpy')), /checksum/],
    [Buffer.from('{"format":"extra",' + bytes.toString().slice(1)), /Invalid phone backup/],
    [modified((_, s) => s.url = example), /Invalid phone backup/],
    [modified((_, s) => s.files.extra = '{}'), /Unexpected package/],
    [modified((_, s) => s.files[digest] = '!' + s.files[digest].slice(1)), /SHA-256 mismatch/],
    [modified(p => p.draft = '{}'), /required/],
    [modified((p, s) => p.sources.push(s)), /Repeated catalogue/],
    [modified((p, s) => p.sources = Array(17).fill(s)), /exceeds 16/],
    [modified((_, s) => s.catalog = JSON.stringify({ ...source.catalog, publisher: 'Imposter' })), /bundled catalogue/],
  ]) {
    await choose(buffer);
    assert.match(await page.locator('#error').innerText(), error);
    assert.equal(await saved(), '[]');
  }

  await choose(bytes);
  await page.getByText('Verified package included').waitFor();
  await click('Apply restore');
  await page.getByText('Confirm each item before restoring.').waitFor();
  await page.getByLabel(/Trust this source/).check();
  await click('Apply restore');
  assert.equal(await saved(), '[]');
  await click('Close');
  await click('Backup & restore');
  await choose(bytes);
  await page.getByLabel(/Trust this source/).check();
  await page.getByLabel(/Replace current Studio draft/).check();
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = set;
      throw new DOMException('Full', 'QuotaExceededError');
    };
  });
  await click('Apply restore');
  await page.getByText(/Cannot save/).waitFor();
  assert.equal(await saved(), '[]');
  assert.equal(await name.inputValue(), 'Keep me');
  await click('Apply restore');
  assert.deepEqual(JSON.parse(await saved()), [{ catalog: source.catalog, enabled: false, files: source.files }]);
  await page.locator('.card.source').filter({ hasText: 'Disabled' }).waitFor();
  await click('Studio');
  assert.equal(await name.inputValue(), 'Lucky 🎲');
  await name.fill('Editable');
  await click('Validate package');
  await page.locator('.validation').filter({ hasText: 'Valid package' }).waitFor();

  await click('Catalogues');
  await click('Backup & restore');
  const before = await saved();
  for (const [change, error] of [[{ name: 'Different' }, /Conflicting saved/], [{ id: 'org.other.source' }, /Conflicting app/]]) {
    await choose(modified((_, s) => s.catalog = JSON.stringify({ ...source.catalog, ...change })));
    assert.match(await page.locator('#error').innerText(), error);
    assert.equal(await saved(), before);
  }
  // Identical indexes can restore missing files without changing local settings.
  await click('Close');
  await page.locator('.card.source').click();
  await click('Remove');
  await click('Confirm removal');
  await click('+ Add');
  await page.getByLabel('Address or pasted JSON').fill(JSON.stringify(source.catalog));
  await click('Preview catalogue');
  await page.getByLabel(/Import changed from/).check();
  await click('Approve catalogue');
  await click('Close');
  await click('Backup & restore');
  await choose(modified(p => p.draft = null));
  await page.getByText(/Merge verified files/).waitFor();
  await page.getByLabel(/Trust this source/).check();
  await click('Apply restore');
  assert.deepEqual(JSON.parse(await saved()), [{ catalog: source.catalog, enabled: true, files: source.files }]);
  assert.equal(await name.inputValue(), 'Editable');

  await click('Backup & restore');
  await choose(bytes);
  await page.getByLabel(/Trust this source/).check();
  await page.getByLabel(/Replace current Studio draft/).check();
  await page.evaluate(key => localStorage.setItem(key, '[]'), key);
  await click('Apply restore');
  await page.getByText(/unavailable or changed/).waitFor();
  assert.equal(await saved(), '[]');
  assert.equal(await name.inputValue(), 'Editable');
  assert.deepEqual(unexpected, []);
});

test('older tabs cannot overwrite or back up a newer library and bundled releases stay immutable', async t => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const key = 'flippercast.sources.1';
  const unexpected = [];
  await context.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin === host && /^\/(?:[\w-]+\.(?:js|css|svg))?$/.test(pathname)) {
      return route.fulfill({ path: fileURLToPath(new URL(pathname.slice(1) || 'index.html', import.meta.url)) });
    }
    unexpected.push(route.request().url());
    return route.abort();
  });
  const a = await context.newPage(), b = await context.newPage();
  const seed = async items => a.evaluate(({ key, items }) => {
    localStorage.setItem(key, JSON.stringify(items));
  }, {key, items});
  const open = async () => {
    await b.goto(host);
    await select(b, 'Catalogues');
  };
  b.setDefaultTimeout(4000);
  let downloads = 0;
  b.on('download', () => downloads++);
  await a.goto(host);
  const official = { ...snapshots[0], enabled: true };
  const dice = { ...snapshots[1], enabled: true };
  await seed([official]);
  await open();
  await seed([official, dice]);
  await b.locator('.card.source').click();
  await select(b, 'Disable');
  await b.getByText(/unavailable or changed/).waitFor();
  assert.deepEqual(await a.evaluate(k => JSON.parse(localStorage.getItem(k)), key), [official, dice]);
  await select(b, 'Close');
  await select(b, 'Backup & restore');
  await seed([dice]);
  await select(b, 'Save backup');
  await b.getByText(/unavailable or changed/).waitFor();

  // A different saved version must not mask a replacement of a pinned v1 digest.
  const newer = structuredClone(dice);
  newer.catalog.releases[0].manifest.version = '2.0.0';
  newer.files = {};
  await seed([newer]);
  await open();
  const changed = structuredClone(dice);
  changed.catalog.releases[0].sha256 = 'f'.repeat(64);
  changed.files = {};
  await select(b, '+ Add');
  await b.getByLabel('Address or pasted JSON').fill(JSON.stringify(changed.catalog));
  await select(b, 'Preview catalogue');
  await b.getByText(/Changed release at the same version/).waitFor();
  await seed([changed]);
  await open();
  await select(b, 'Backup & restore');
  await select(b, 'Save backup');
  await b.getByText(/Changed release at the same version/).waitFor();
  assert.equal(downloads, 0);
  assert.deepEqual(unexpected, []);
});
