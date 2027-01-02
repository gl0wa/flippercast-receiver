import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

test('offline views handle missing hardware, empty samples, player retries and replay', async t => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  const failures = [];
  page.on('pageerror', e => failures.push(e.message));
  page.setDefaultTimeout(2500);
  await page.clock.install();
  await page.goto(new URL('index.html',import.meta.url).href);
  const click = id => page.locator('#b-' + id).click();
  const send = data => page.evaluate(data => FlipperCastTV.receive({v:1,...data}),data);
  const key = key => send({type:'input',key});
  const body = () => page.locator('.stage').innerText();
  async function open(name) {
    await page.locator('.card').filter({hasText:name}).click();
    await click('install');
    await key('right');
    await key('ok');
    await click('launch');
  }
  async function leave() { await key('back'); await key('back'); }
  await open('Signal Viewer');
  await click('scan');
  await page.clock.fastForward(16000);
  assert.match(await body(),/No reply/);
  await send({type:'signal',band:'wifi',channels:[]});
  assert.match(await body(),/No networks found/);
  assert.doesNotMatch(await body(),/No reply/);
  await send({type:'signal',band:'wifi',channels:[[6,2,-51]]});
  await page.clock.fastForward(16000);
  assert.match(await body(),/Stale · -51 dBm/);
  await leave();

  await open('SD MP3 Player');
  await send({type:'tracks',tracks:[]});
  assert.equal(await page.locator('#b-play').count(),0);
  assert.match(await body(),/No test tracks/);
  await send({type:'tracks',tracks:[{id:'one',title:'Test track'}]});
  await send({type:'player',id:'one',error:'stream'});
  assert.match(await body(),/Stream stopped/);
  await send({type:'player',id:'one',playing:true,duration:20,position:2});
  assert.doesNotMatch(await body(),/Stream stopped/);
  assert.equal(await page.locator('#b-play').innerText(),'Pause');
  await leave();

  await open('Controller Hub');
  await click('game');
  // Fix each subsequent star to the first free cell. Even a repeated roll must terminate.
  await page.evaluate(() => { Math.random = () => 0; });
  for (const dir of 'right right right right up up left left left left right left right'.split(' ')) await key(dir);
  assert.match(await body(),/P1 wins/);
  assert.doesNotMatch(await body(),/★/);
  await key('ok');
  assert.match(await body(),/★/);
  assert.doesNotMatch(await body(),/wins ·/);
  await key('back');
  assert.equal(await page.evaluate(() => document.activeElement.id),'b-game');
  assert.deepEqual(failures,[]);
});
