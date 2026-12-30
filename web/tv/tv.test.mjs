import test from 'node:test';
import {Channel, atom} from '../channel.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const { chromium } = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

// A virtual same-origin site. No DNS, running server, physical device or Google SDK needed.
test('offline TV, hybrid iframe, input, consent and declarative views', async t => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:1280,height:720},timezoneId:'UTC',locale:'en-GB'});
  const failures = [];
  if (process.env.TV_CAPTURE) {
    await page.clock.setFixedTime(new Date('2026-01-01T12:00:00Z'));
    await page.addInitScript(() => { Math.random = () => 0.62; });
  }
  page.setDefaultTimeout(4000);
  page.on('pageerror', err => failures.push(err.message));
  page.on('console', msg => {if (msg.type() === 'error') failures.push([msg.text(),msg.location()]);});
  await page.route('**/*',async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'tv.invalid' && url.pathname === '/wrapper') {
      return route.fulfill({contentType:'text/html',body:`<iframe hidden width=1280 height=720 sandbox="allow-scripts allow-same-origin"></iframe>
        <script>const child=document.querySelector('iframe');
        onmessage=e=>{if(e.data.type==='ready'){child.hidden=false; child.focus()}};
        child.src='/index.html?mode=hybrid'</script>`});
    }
    if (url.hostname !== 'tv.invalid' || !/^\/(index\.html|tv\.css|example-[a-z]+\.png|(art|tv|views|sdk|snapshot)\.js)$/.test(url.pathname)) {
      failures.push('unexpected request');return route.abort();
    }
    await route.fulfill({body:await readFile(new URL('.'+url.pathname,import.meta.url)),
      contentType:({'png':'image/png','html':'text/html','css':'text/css','js':'text/javascript'})[url.pathname.split('.').pop()]});
  });
  const capture = async type => {
    if (process.env.TV_CAPTURE) await page.locator('main').screenshot({
      path:fileURLToPath(new URL('example-' + type + '.png',import.meta.url)),animations:'disabled'
    });
  };
  const start = () => page.goto('https://tv.invalid/index.html');
  const state = () => page.evaluate(() => FlipperCastTV.state());
  const send = data => page.evaluate(d => FlipperCastTV.receive({v:1,...d}),data);
  const input = async keys => { for (const key of keys.split(' ')) await send({type:'input',key}); };
  const id = () => page.evaluate(() => document.activeElement.id);
  const click = selector => page.locator(selector).click({timeout:2000});
  const body = () => page.locator('body').innerText();
  await start();
  assert.equal(await page.locator('.card').count(),5);
  assert.match((await state()).appId,/controller$/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  assert.equal(await id(),'b-install');
  await input('left ok');
  await page.waitForFunction(() => document.querySelector('.example')?.naturalWidth > 0);
  await input('back');
  await click('#b-install');
  assert.equal(await id(),'b-cancel');
  await input('right ok ok');
  assert.equal((await state()).screen,'app');
  await send({type:'signal',band:'wifi',channels:[[1,3,-58],[6,1,-80]]});
  await capture('wifi');
  assert.match(await body(),/-58 dBm/);
  await send({type:'signal',band:'wifi',channels:[[35,-1,600]]});
  assert.match(await body(),/-58 dBm/);
  await input('back back right ok');
  assert.match(await body(),/Missing capability signal.subghz/);
  assert.equal(await page.locator('#b-install').count(),0);
  await input('back right ok ok right ok ok ok');
  await capture('action');
  assert.ok(Number(await page.locator('.result').innerText()) >= 1);
  await page.reload();
  await input('up up right ok');
  assert.equal((await state()).screen,'installed');
  assert.equal(await page.locator('.card').count(),2);
  await input('back ok ok right ok ok');
  assert.equal(await id(),'b-game');
  await send({type:'pad',player:2,connected:true,axes:[0,0,500,0],buttons:1});
  await capture('controller');
  assert.equal(await page.locator('.lamp.on').count(),1);
  await input('ok');
  // Replay actual AtomCast conversion. P1 must advance exactly one square.
  const converted = [];
  const channel = new Channel(event => converted.push(event), () => {});
  await channel.receive(atom,'controller',{pad:[1000,0,0,0,0,0,true]});
  assert.deepEqual(converted.map(e => e.type),['pad','padFocus']);
  for (const event of converted) await send(event);
  assert.equal(await page.locator('.cell').nth(19).innerText(),'1');
  await input('right right right');
  assert.equal((await state()).screen,'game');
  assert.match(await body(),/P1\s+1/);
  await send({type:'pad',player:2,connected:true,axes:[-1000,0,0,0],buttons:0});
  await send({type:'padFocus',key:'left'});
  assert.equal(await page.locator('.cell').nth(25).innerText(),'2');
  assert.equal(await page.locator('.cell').nth(22).innerText(),'1');
  await input('back');
  await send({type:'padFocus',key:'right'});
  await input('ok right ok');
  assert.match(await body(),/Looking for P2/);
  await input('back back back right ok ok right ok ok');
  assert.equal(await id(),'b-sd');
  await page.evaluate(() => {
    window.requests = [];
    addEventListener('flippercast',e => { if(e.detail.type === 'request') requests.push(e.detail); });
  });
  await send({type:'tracks',tracks:[{id:'one',title:'Åudio',duration:30},{id:'two',title:'Second'}]});
  await input('play');
  await send({type:'player',id:'one',playing:true,position:5,duration:30});
  await capture('player');
  await input('right ok pause next');
  assert.deepEqual(await page.evaluate(() => requests.map(r => [r.command,r.id,r.position ?? null])),
    [['play','one',0],['seek','one',15],['pause','one',5],['stop','one',null],['play','two',0]]);
  if (process.env.TV_TEST_MP3) {
    // A locally generated test tone and a single colour. Never read a media library.
    const dir = await mkdtemp(join(tmpdir(),'flippercast-mp3-'));
    t.after(() => rm(dir,{recursive:true,force:true}));
    const path = join(dir,'fixture.mp3');
    const image = join(dir,'fixture.png');
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','color=blue:s=64x64:d=0.1','-frames:v','1',image]);
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=300:duration=20',
      '-i',image,'-map','0:a','-map','1:v','-c:a','libmp3lame','-c:v','copy',
      '-disposition:v','attached_pic','-metadata','title=Åudio test','-metadata','artist=Fixture',
      '-id3v2_version','3','-f','mp3',path]);
    await page.locator('#tracks').setInputFiles(path);
    await page.waitForFunction(() => document.querySelector('.cover')?.naturalWidth === 64);
    assert.match(await body(),/Åudio test/);
    await click('#b-play');
    await page.waitForFunction(() => document.querySelector('progress').value > 0);
    await input('pause right ok');
    await page.waitForFunction(() => document.querySelector('progress').value >= 10);
  }
  await input('back back');
  await send({type:'package',raw:'{"manifest":{},"manifest":{}}'});
  assert.match(await body(),/Duplicate JSON key/);
  await send({type:'catalog',catalog:{schemaVersion:'9.0.0'}});
  assert.equal((await state()).screen,'discover');

  const sample = await page.evaluate(() => JSON.parse(Object.values(snapshot[1].files)[0]));
  const pkg = structuredClone(sample);
  Object.assign(pkg.manifest,{id:'org.test.chance',name:'<img src=x>',author:'Community'});
  const catalog = {schemaVersion:'1.0.0',publisher:'Demo',id:'org.test.store',source:'https://example.org/source',name:'Demo',releases:[]};
  const upload = async (version,broken=false) => {
    pkg.manifest.version = version;
    const raw = JSON.stringify(pkg,null,2) + '\n';
    catalog.releases = [{schemaVersion:'1.0.0',path:'sample.fcp.json',manifest:pkg.manifest,size:Buffer.byteLength(raw),
      sha256:createHash('sha256').update(raw).digest('hex')}];
    await send({type:'catalog',catalog});
    await input('right ok');
    assert.equal(await page.locator('img').count(),0);
    if (broken) {
      await input('ok ok right ok');
      assert.match(await body(),/File needed/);
      await send({type:'package',raw:raw.trim()});
      assert.match(await body(),/digest differs/);
      assert.equal(await page.locator('#b-launch').count(),0);
    }
    await send({type:'package',raw});
    assert.equal((await state()).screen,'details');
    await click('#b-install');await input('right ok');
    assert.equal(await id(),'b-launch');
  };
  await upload('1.0.0',true);
  await upload('1.1.0');
  await page.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function() {
      Storage.prototype.setItem = save;
      throw new DOMException('Full','QuotaExceededError');
    };
  });
  await click('#b-rollback');await input('right ok');
  assert.match(await body(),/previous version is unchanged/);
  assert.match(await body(),/Open v1.1.0/);
  await click('#b-rollback');await input('right ok');
  assert.match(await body(),/Open v1.0.0/);
  await click('#b-remove');await input('right ok');
  await send({type:'catalog',catalog:{...catalog,publisher:'Another publisher'}});
  assert.match(await body(),/Publisher or repository changed/);
  await click('#b-sources');
  await page.locator('.sourceRow').last().click();
  await click('#b-toggle');
  assert.match(await body(),/Enable/);
  await click('#b-delete');await input('right ok');
  assert.equal(await page.locator('.sourceRow').count(),2);
  await send({type:'package',package:pkg});
  await input('right ok ok');
  assert.equal((await state()).screen,'app');
  assert.match(await body(),/Recent rolls/);
  await page.reload();
  const sub = {type:'signal',band:'subghz',frequency:433920000,rssi:-87};
  await send(sub);
  await input('right right right ok ok right ok ok');
  assert.match(await body(),/Waiting for device/);
  await send(sub);
  await capture('subghz');
  assert.match(await body(),/433.920 MHz/);
  assert.match(await body(),/-87 dBm/);
  await input('back back');
  const many = Array.from({length:64},(_,i) => ({
    ...catalog.releases[0],path:'app' + i + '.fcp.json',manifest:{...pkg.manifest,id:'org.test.app' + i}
  }));
  await send({type:'catalog',catalog:{...catalog,id:'org.example.many',releases:many}});
  await input('right ok');
  assert.equal(await page.locator('.card').count(),64);
  await input(Array(12).fill('down').join(' '));
  assert.equal((await state()).appId,'org.test.app60');
  assert.ok(await page.evaluate(() => document.querySelector('main').scrollTop > 0));
  await input('ok back');
  assert.equal((await state()).appId,'org.test.app60');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {get() {
      window.triedStorage = true;
      throw new Error('Forbidden persistence on Cast');
    }});
  });
  await page.goto('https://tv.invalid/wrapper');
  const frame = page.frames()[1];
  await frame.waitForSelector('.card:focus',{timeout:2500});
  assert.match(await frame.locator('#mode').innerText(),/Hybrid/);
  await page.evaluate(() => document.querySelector('iframe').contentWindow.postMessage({v:1,type:'input',key:'right'},location.origin));
  await frame.waitForFunction(() => FlipperCastTV.state().appId?.endsWith('.player'),null,{timeout:2500});
  await frame.evaluate(() => FlipperCastTV.receive({v:1,type:'input',key:'ok'}));
  await frame.locator('#b-install').click();
  await frame.evaluate(async () => {
    for (const key of ['right','ok']) await FlipperCastTV.receive({v:1,type:'input',key});
  });
  assert.equal(await frame.evaluate(() => Boolean(window.triedStorage)),false);
  assert.deepEqual(failures,[]);
});
