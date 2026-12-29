import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const { chromium } = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

// A virtual same-origin site. No DNS, running server, physical device or Google SDK needed.
test('offline TV, hybrid iframe, input, consent and declarative views', async t => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  const failures = [];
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
    if (url.hostname !== 'tv.invalid' || !/^\/(index\.html|tv\.css|(art|tv|views|sdk|snapshot)\.js)$/.test(url.pathname)) {
      failures.push('unexpected request');return route.abort();
    }
    await route.fulfill({body:await readFile(new URL('.'+url.pathname,import.meta.url)),
      contentType:({'html':'text/html','css':'text/css','js':'text/javascript'})[url.pathname.split('.').pop()]});
  });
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
  await input('ok');
  assert.equal(await id(),'b-cancel');
  await input('right ok ok');
  assert.equal((await state()).screen,'app');
  await send({type:'signal',band:'wifi',channels:[[1,3,-58],[6,1,-80]]});
  assert.match(await body(),/-58 dBm/);
  await send({type:'signal',band:'wifi',channels:[[35,-1,600]]});
  assert.match(await body(),/-58 dBm/);
  await input('back back right ok');
  assert.match(await body(),/Missing capability signal.subghz/);
  assert.equal(await page.locator('#b-install').count(),0);
  await input('back right ok ok right ok ok ok');
  assert.ok(Number(await page.locator('.result').innerText()) >= 1);
  await page.reload();
  await input('up up right ok');
  assert.equal((await state()).screen,'installed');
  assert.equal(await page.locator('.card').count(),2);
  await input('back ok ok right ok ok');
  assert.equal(await id(),'b-game');
  await send({type:'pad',player:2,connected:true,axes:[0,0,500,0],buttons:1});
  assert.equal(await page.locator('.lamp.on').count(),1);
  await input('ok right right right right');
  assert.match(await body(),/P1\s+1/);
  await send({type:'pad',player:2,connected:true,axes:[-1000,0,0,0],buttons:0});
  assert.equal(await page.locator('.cell').nth(25).innerText(),'2');
  await input('back right ok right ok');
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
  await input('right ok pause next');
  assert.deepEqual(await page.evaluate(() => requests.map(r => [r.command,r.id,r.position ?? null])),
    [['play','one',0],['seek','one',15],['pause','one',5],['stop','one',null],['play','two',0]]);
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
    }
    await send({type:'package',raw});
    assert.equal((await state()).screen,'details');
    await click('#b-install');await input('right ok');
    assert.equal(await id(),'b-launch');
  };
  await upload('1.0.0',true);
  await upload('1.1.0');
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
  assert.match(await body(),/433.920 MHz/);
  assert.match(await body(),/-87 dBm/);
  await page.goto('https://tv.invalid/wrapper');
  const frame = page.frames()[1];
  await frame.waitForSelector('.card:focus',{timeout:2500});
  assert.match(await frame.locator('#mode').innerText(),/Hybrid/);
  await page.evaluate(() => document.querySelector('iframe').contentWindow.postMessage({v:1,type:'input',key:'right'},location.origin));
  await frame.waitForFunction(() => FlipperCastTV.state().appId?.endsWith('.player'),null,{timeout:2500});
  assert.deepEqual(failures,[]);
});
