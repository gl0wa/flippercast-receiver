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

const legacyOrigins = ['https://appassets.androidplatform.net','http://localhost:8787'];

// A virtual same-origin site. No DNS, running server, physical device or Google SDK needed.
async function tvHarness(t) {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:1280,height:720},timezoneId:'UTC',locale:'en-GB'});
  const failures = [];
  t.after(() => assert.deepEqual(failures,[]));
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
    if ((url.origin !== 'https://tv.invalid' && !legacyOrigins.includes(url.origin)) ||
        !/^\/(index\.html|tv\.css|example-[a-z]+\.png|(art|compat|workshop|tv|views|sdk|snapshot)\.js)$/.test(url.pathname)) {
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
  return {page,state,send,input,id,click,body,capture};
}

test('offline TV, hybrid iframe, input, consent and declarative views', async t => {
  const {page,state,send,input,id,click,body,capture} = await tvHarness(t);
  const bundled = await page.evaluate(() => snapshot.flatMap(s => s.catalog.releases).length);
  assert.equal(await page.locator('.card').count(),bundled);
  assert.match((await state()).appId,/controller$/);
  assert.equal(await page.locator('.info .label').innerText(),'Controller Hub / gl0wa');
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
  assert.match(await body(),/Sub-GHz readings require Google Cast or a simulator/);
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
  assert.equal(await id(),'b-exit');
  assert.equal(await page.locator('#b-pair,#b-forget').count(),0);
  await input('back back right ok ok right ok ok');
  assert.equal(await id(),'b-files');
  await page.evaluate(() => {
    window.requests = [];
    addEventListener('flippercast',e => { if(e.detail.type === 'request') requests.push(e.detail); });
  });
  await click('#b-sd');
  assert.deepEqual(await page.evaluate(() => requests.shift()),{v:1,type:'request',action:'player',command:'list'});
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
  await input('back');
  await click('#b-updates');
  assert.match(await body(),/v1.1.0 → v1.0.0/);
  await input('ok');
  assert.equal(await id(),'b-rollback');
  await input('ok right ok');
  assert.match(await body(),/Open v1.0.0/);
  await click('#b-remove');await input('right ok');
  await send({type:'catalog',catalog:{...catalog,publisher:'Another publisher'}});
  assert.match(await body(),/Publisher or repository changed/);
  await click('#b-sources');
  await page.locator('.sourceRow').last().click();
  await click('#b-toggle');
  assert.match(await body(),/Enable/);
  await click('#b-delete');await input('right ok');
  assert.equal(await page.locator('.sourceRow').count(),3);
  await send({type:'package',package:pkg});
  await input('right ok ok');
  assert.equal((await state()).screen,'app');
  assert.match(await body(),/Recent rolls/);
  await page.reload();
  const sub = {type:'signal',band:'subghz',frequency:433920000,rssi:-87};
  await send(sub);
  await input('right right right ok ok right ok ok');
  assert.match(await body(),/Waiting for simulator/);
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
  assert.ok(await page.evaluate(() => document.querySelector('.grid').scrollTop > 0));
  await input('ok back');
  assert.equal((await state()).appId,'org.test.app60');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {get() {
      window.triedStorage = true;
      throw new Error('TV storage blocked');
    }});
  });
  await page.goto('https://tv.invalid/wrapper');
  const frame = page.frames()[1];
  await frame.waitForSelector('.card:focus',{timeout:2500});
  assert.equal(await frame.locator('#mode').innerText(),'Google Cast');
  assert.equal(await frame.locator('.info .label').innerText(),'Controller Hub / gl0wa');
  await page.evaluate(() => document.querySelector('iframe').contentWindow.postMessage({v:1,type:'input',key:'right'},location.origin));
  await frame.waitForFunction(() => FlipperCastTV.state().appId?.endsWith('.player'),null,{timeout:2500});
  await frame.evaluate(() => FlipperCastTV.receive({v:1,type:'input',key:'ok'}));
  assert.equal(await frame.evaluate(() => FlipperCastTV.state().screen),'app');
  await frame.evaluate(() => FlipperCastTV.receive({v:1,type:'input',key:'back'}));
  await frame.locator('#b-install').click();
  assert.equal(await frame.locator('#b-cancel:focus').count(),1);
  await frame.evaluate(() => FlipperCastTV.receive({v:1,type:'input',key:'right'}));
  assert.match(await frame.locator('.decision-tip').innerText(),/Press OK to confirm/);
  await frame.evaluate(() => FlipperCastTV.receive({v:1,type:'input',key:'ok'}));
  assert.equal(await frame.evaluate(() => Boolean(window.triedStorage)),true);
});

async function catalogueFixture(page) {
  const [dice,controller] = await page.evaluate(() => [JSON.parse(Object.values(snapshot[1].files)[0]),
    JSON.parse(Object.values(snapshot[0].files)[0])]);
  const source = {schemaVersion:'1.0.0',publisher:'Demo publisher',id:'org.test.store',
    source:'https://example.org/store',name:'Demo store'};
  return (version,extra = {},useController = false) => {
    const pkg = useController ? controller : dice;
    const manifest = {...pkg.manifest,id:'org.test.chance',name:'Chance',version,...extra};
    const raw = JSON.stringify({...pkg,manifest}) + '\n';
    const release = {schemaVersion:'1.0.0',path:'sample.fcp.json',manifest,size:Buffer.byteLength(raw),
      sha256:createHash('sha256').update(raw).digest('hex')};
    return {raw,release,catalog:{...source,releases:[release]}};
  };
}

test('Installed, Updates and saved versions keep separate metadata and consent', async t => {
  const {page,state,send,input,id,click,body} = await tvHarness(t);
  const fixture = await catalogueFixture(page);
  const first = fixture('1.0.0');
  const second = fixture('1.1.0',{name:'Chance Plus'},true);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('flippercast.library.v1')).installs[0]);
  const approve = async catalog => {
    await send({type:'catalog',catalog});
    assert.equal(await id(),'b-cancel');
    await input('right ok');
  };
  await approve(first.catalog);
  await send({type:'package',raw:first.raw});
  await input('ok right ok');
  await approve(second.catalog);
  await click('#b-installed');
  assert.match(await body(),/Chance\nv1.0.0/i);
  assert.doesNotMatch(await body(),/Chance Plus/);
  await input('ok');
  assert.match(await body(),/Review v1.1.0/);
  await input('back up up right right right ok');
  assert.equal((await state()).screen,'updates');
  assert.match(await body(),/Chance Plus · v1.0.0 → v1.1.0/);
  assert.match(await body(),/File needed/);
  await input('ok right ok');
  assert.match(await body(),/Current permissions · No permissions/);
  assert.match(await body(),/Requested · Controller input/);
  await input('back');
  assert.equal((await read()).raw,first.raw);
  await send({type:'package',raw:second.raw});
  assert.equal(await page.locator('#notice').isVisible(),false,await body());
  assert.match(await body(),/Update to v1.1.0/);
  await input('right ok right ok');
  assert.match(await body(),/Open v1.1.0/);
  assert.equal((await read()).previous.raw,first.raw);
  await input('right ok');
  assert.match(await body(),/Roll back Chance · v1.1.0 → v1.0.0/);
  await input('back');
  assert.match(await body(),/Chance Plus/);
  await click('#b-versions');
  assert.match(await body(),/Imported · Demo store · Enabled/i);
  assert.match(await body(),/Publisher · Demo publisher/);
  assert.ok((await body()).includes(second.release.sha256));
  await input('right ok');
  assert.ok((await body()).includes(first.release.sha256));
  assert.match(await body(),/org.test.store/);
  await input('back');
  assert.equal(await id(),'b-versions');
  await click('#b-rollback');
  await input('right ok');
  assert.match(await body(),/Restore v1.1.0/);
  await send({type:'catalog',catalog:fixture('1.0.0',{name:'Changed bytes'}).catalog});
  assert.match(await body(),/another digest/);
  await send({type:'catalog',catalog:fixture('1.1.0',{name:'Changed bytes'}).catalog});
  assert.match(await body(),/another digest/);
  await input('back');
  await click('#b-sources');
  await page.locator('.sourceRow').last().click();
  await click('#b-toggle');
  await input('back');
  await click('#b-updates');
  assert.match(await body(),/No updates/);
  await click('#b-installed');
  await input('ok');
  assert.match(await body(),/Demo store · Disabled/);
  await input('right ok right ok');
  const restored = await read();
  assert.equal(restored.raw,second.raw);
  assert.equal(restored.previous.raw,first.raw);
  assert.equal(restored.previous.previous,undefined);
  await input('back');
  await click('#b-sources');
  await page.locator('.sourceRow').last().click();
  await click('#b-delete');
  await input('right ok');
  await approve({...second.catalog,publisher:'Another publisher'});
  await input('ok');
  assert.match(await body(),/Another source owns/);
  assert.equal(await page.locator('#b-install, #b-rollback, #b-remove').count(),0);
  await input('back');
  await click('#b-installed');
  await input('ok');
  assert.match(await body(),/Demo store · Source removed/);
  await click('#b-versions');
  assert.match(await body(),/Demo publisher/);
});

test('retry requests the exact release, verifies again and survives a failed write without persisting attempts', async t => {
  const {page,send,input,id,click,body} = await tvHarness(t);
  const fixture = await catalogueFixture(page);
  const {raw,catalog,release} = fixture('1.0.0');
  await page.evaluate(() => {
    window.requests = [];
    addEventListener('flippercast',e => { if (e.detail.action === 'package') requests.push(e.detail); });
  });
  await send({type:'catalog',catalog});
  await input('right ok ok ok right ok');
  assert.match(await body(),/Retry install/);
  await input('back');
  await click('#b-updates');
  assert.match(await body(),/Failed attempts/i);
  await input('ok ok right ok');
  const request = {v:1,type:'request',action:'package',appId:release.manifest.id,sourceId:catalog.id,sha256:release.sha256};
  assert.deepEqual(await page.evaluate(() => requests),[request,request]);
  await send({type:'package',raw:raw.trim()});
  assert.match(await body(),/digest differs/);
  await send({type:'package',raw});
  assert.match(await body(),/File verified/);
  await page.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function() {
      Storage.prototype.setItem = save;
      throw new DOMException('Full','QuotaExceededError');
    };
  });
  await input('ok right ok');
  assert.match(await body(),/Free browser storage/);
  await input('back');
  assert.match(await body(),/Free browser storage/);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('flippercast.library.v1')).installs.length),0);
  await input('ok ok');
  assert.equal(await id(),'b-cancel');
  await input('right ok');
  assert.equal(await id(),'b-launch');
  await input('back');
  assert.match(await body(),/No updates in your current catalogues/);
  const next = fixture('1.1.0');
  await send({type:'catalog',catalog:next.catalog});
  await input('right ok ok right ok right ok back');
  await click('#b-updates');
  assert.match(await body(),/Retry/);
  await click('#b-sources');
  await page.locator('.sourceRow').last().click();
  await click('#b-toggle');
  await input('back');
  await click('#b-updates');
  assert.match(await body(),/No updates in your current catalogues/);
  await page.reload();
  await click('#b-installed');
  await input('ok');
  assert.match(await body(),/Open v1.0.0/);
});

test('hybrid bounds retry history, rejects mismatched manifests and falls back when storage is denied', async t => {
  const {page,send,input,click,body} = await tvHarness(t);
  const fixture = await catalogueFixture(page);
  await page.addInitScript(() => Object.defineProperty(window,'localStorage',{get() {
    window.triedStorage = true;
    throw Error('TV storage blocked');
  }}));
  await page.goto('https://tv.invalid/index.html?mode=hybrid');
  const apps = Array.from({length:9},(_,i) => fixture('1.0.0',{id:'org.test.app' + i,name:'App ' + i}));
  const releases = apps.map(({release},i) => ({...release,path:'app' + i + '.fcp.json'}));
  releases[8].manifest = {...releases[8].manifest,name:'Index only'};
  await send({type:'catalog',catalog:{...apps[0].catalog,releases}});
  await input('right ok');
  for (let i = 0; i < apps.length; i++) {
    if (i === 5) await page.locator('.card').nth(i).click();
    else await input(i ? 'right ok' : 'ok');
    await input('ok');
    assert.match(await body(),/Install for session/);
    await input('right ok back');
    assert.equal(await page.locator('.card').count(),9,await body());
  }
  await click('#b-updates');
  assert.equal(await page.locator('.change').count(),8);
  assert.doesNotMatch(await body(),/App 0/);
  await input('ok');
  await send({type:'package',raw:apps[8].raw});
  assert.match(await body(),/Manifest mismatch/);
  assert.equal(await page.locator('#b-launch').count(),0);
  await click('#b-dismiss');
  assert.equal(await page.locator('.change').count(),7);
  await input('ok');
  await send({type:'package',raw:apps[7].raw});
  await input('ok right ok');
  assert.match(await body(),/Open v1.0.0/);
  assert.equal(await page.evaluate(() => Boolean(window.triedStorage)),true);
  await page.reload();
  await click('#b-updates');
  assert.match(await body(),/No updates in your current catalogues/);
  await click('#b-installed');
  assert.equal(await page.locator('.card').count(),0);
  assert.equal(await page.evaluate(() => Boolean(window.triedStorage)),true);
});

test('browser preview offers a safe trial and keyboard controls', async t => {
  const {page, input, click, id, body} = await tvHarness(t);
  assert.equal(await page.locator('#mode').innerText(),'Browser preview');
  await click('#b-Games');
  assert.equal(await page.locator('.card').count(),6);
  assert.match(await body(),/Star Chase/);
  await page.locator('.card').filter({hasText:'Dice Roller'}).click();
  await click('#b-try');
  await input('ok');
  assert.match(await body(),/Recent rolls/);
  await input('back back');
  await click('#b-installed');
  assert.equal(await page.locator('.card').count(),0);
  await click('#b-guide');
  assert.match(await body(),/Keyboard/);
  await input('back');
  assert.equal(await id(),'b-guide');
  assert.equal(await page.locator('#b-pair-device').count(),0);
});

test('preview ignores legacy host origins and native bridge, with no device pairing shortcuts', async t => {
  const {page,input,click,state,id,body} = await tvHarness(t);
  await page.addInitScript(() => {
    window.eventsSeen = [];
    Object.defineProperty(window,'LocalTV',{get() { eventsSeen.push('bridge read'); }});
    addEventListener('flippercast',e => eventsSeen.push(e.detail.type));
  });
  for (const origin of legacyOrigins) {
    await page.goto(origin + '/index.html');
    assert.equal(await page.locator('#mode').innerText(),'Browser preview');
    assert.equal(await page.locator('#b-pair-device').count(),0);
    await click('#b-guide');
    assert.match(await body(),/Keyboard/);
    assert.doesNotMatch(await body(),/pair|compare the codes/i);
    await input('back');
    await click('#b-sources');
    assert.equal(await page.locator('#b-add').count(),0);
    assert.equal(await page.locator('#b-import').count(),1);
    await input('back');
    await page.locator('.card').first().click();
    assert.equal(await page.locator('#b-try').count(),0);
    assert.equal(await page.locator('#b-install').innerText(),'Install in browser');
    await input('ok');
    assert.equal(await id(),'b-cancel');
    assert.match(await body(),/Press → to choose/);
    assert.match(await body(),/in this browser only/);
    await input('right');
    assert.match(await body(),/Press Enter to confirm/);
    await input('back');
    assert.equal((await state()).screen,'details');
    await input('ok right ok ok');
    assert.equal(await id(),'b-game');
    assert.equal(await page.locator('#b-pair,#b-forget').count(),0);
    assert.deepEqual(await page.evaluate(() => eventsSeen.filter(x => x !== 'state')),['ready']);
  }
});

test('Google Cast offers board controller pairing with consent and no device setup',async t => {
  const {page,input,click,id,body} = await tvHarness(t);
  await page.goto('https://tv.invalid/index.html?mode=hybrid');
  assert.equal(await page.locator('#mode').innerText(),'Google Cast');
  assert.equal(await page.locator('#b-pair-device').count(),0);
  await click('#b-guide');
  assert.match(await body(),/Some Cast TVs only send playback buttons/);
  assert.doesNotMatch(await body(),/pair a phone|hold the centre/i);
  await input('back');
  await click('#b-sources');
  assert.equal(await page.locator('#b-add,#b-import').count(),0);
  await input('back');
  await page.locator('.card').first().click();
  await input('right ok');
  assert.equal(await id(),'b-cancel');
  await input('right ok');
  assert.match(await body(),/Looking for P2/);
  await input('back');
  assert.equal(await id(),'b-pair');
});

test('hybrid iframe opens all Workshop activities on first OK with remote input',async t=>{
  const {page}=await tvHarness(t);
  await page.goto('https://tv.invalid/wrapper');
  const frame=page.frameLocator('iframe');
  const cards=frame.locator('.card[id*=".workshop/"]');
  await cards.first().waitFor();
  assert.equal(await cards.count(),16);
  for (let n=0;n<16;n++) {
    await cards.nth(n).click();
    const canvas=frame.locator('canvas.activity-screen');
    await canvas.waitFor();
    await canvas.evaluate(async el=>{
      const receiver=el.ownerDocument.defaultView.FlipperCastTV;
      for(const key of ['right','ok','back','back']) await receiver.receive({v:1,type:'input',player:1,key});
    });
    await cards.first().waitFor();
  }
});
