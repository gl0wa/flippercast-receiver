import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

async function remote(t) {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors,[]));
  await page.clock.install();
  await page.goto(new URL('index.html?mode=hybrid',import.meta.url).href);
  const send = data => page.evaluate(d => FlipperCastTV.receive({v:1,...d}),data);
  const press = async keys => { for (const key of keys.split(' ')) await send({type:'input',key}); };
  const focus = () => page.evaluate(() => document.activeElement.id);
  const body = () => page.locator('.stage').innerText();
  const fits = async () => assert.ok(await page.locator('main').evaluate(el =>
    el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1));
  const requests = () => page.evaluate(() => window.actions.splice(0));
  await send({type:'capabilities',capabilities:{schemaVersion:'1.0.0',sdk:'1.0.0',runtime:'1.0.0',
    mode:'hybrid',board:'esp32-s3',permissions:['controller.input','signal.wifi','signal.subghz','player.sd']}});
  await send({type:'library',status:'page',page:0,hashes:[],more:false});
  await page.evaluate(() => {
    window.actions = [];
    addEventListener('flippercast',e => {
      if (e.detail.type === 'request') actions.push(e.detail.action);
    });
  });
  return {page,send,press,focus,body,requests,fits};
}

test('repeated OK keeps the original sample deadline and a late reading clears Retry',async t => {
  const {page,send,press,focus,body,requests,fits} = await remote(t);
  await press('right right ok ok');
  await page.clock.fastForward(8000);
  await press('ok');
  assert.deepEqual(await requests(),['scan']);
  assert.equal(await focus(),'b-scan');
  await page.clock.fastForward(8000);
  assert.match(await body(),/No reply/);
  assert.equal(await page.locator('#b-scan').innerText(),'Retry');
  await press('ok');
  assert.deepEqual(await requests(),['scan']);
  await send({type:'signal',band:'wifi',channels:[[1,2,-45],[11,1,-77]]});
  assert.match(await body(),/3 access points/);
  await fits();
  await press('ok');
  await page.clock.fastForward(16000);
  assert.match(await body(),/Stale · -45 dBm/);
  await send({type:'signal',band:'wifi',channels:[]});
  assert.match(await body(),/No networks found/);
  assert.doesNotMatch(await body(),/No reply|Retry|Stale/);
  assert.equal(await focus(),'b-scan');
});

test('Sub-GHz keeps the approval prompt through invalid replies and can retry from the remote',async t => {
  const {page,send,press,focus,body,requests,fits} = await remote(t);
  await press('right right right ok ok');
  await send({type:'signal',band:'subghz',rssi:50});
  await press('ok');
  assert.match(await body(),/hold OK in TV remote/);
  assert.deepEqual(await requests(),['scan']);
  await page.clock.fastForward(16000);
  assert.equal(await focus(),'b-scan');
  assert.match(await body(),/Retry/);
  await press('ok');
  assert.deepEqual(await requests(),['scan']);
  await send({type:'signal',band:'subghz',rssi:-74,frequency:433920000});
  assert.match(await body(),/433\.920 MHz/);
  assert.doesNotMatch(await body(),/Waiting|Retry|hold OK/);
  await fits();
});

test('pairing failures and timeouts return focus to Pair P2 and keep confirmation safe',async t => {
  const {page,send,press,focus,body,requests,fits} = await remote(t);
  await press('ok right ok right ok');
  assert.deepEqual(await requests(),['pair']);
  await send({type:'status',ble:'failed'});
  assert.equal(await focus(),'b-pair');
  assert.match(await body(),/Pairing failed/);
  await fits();
  await press('ok');
  assert.equal(await focus(),'b-cancel');
  await press('right ok');
  await page.clock.fastForward(31000);
  assert.deepEqual(await requests(),['pair','cancel']);
  assert.equal(await focus(),'b-pair');
  await press('right ok back');
  assert.equal(await focus(),'b-forget');
  assert.deepEqual(await requests(),[]);
});

test('Star Chase starts solo and a second player can join with a direction',async t => {
  const {page,send,press,focus,body} = await remote(t);
  await press('ok');
  // After P1 reaches cell 22, 44 cells are free. Exercise a clear spawn
  // and a star occupying P2's usual starting cell (26, free index 25).
  for (const [roll,star,destination] of [[0,0,25],[25.5/44,26,16]]) {
    await page.evaluate(value => { Math.random = () => value; },roll);
    await press('ok');
    assert.match(await body(),/Solo/);
    assert.equal(await page.locator('.cell.p1').count(),0);
    await press('right right right right');
    assert.match(await body(),/P1\s+1 \/ 5/);
    const cells = page.locator('.cell');
    assert.equal(await cells.nth(star).innerText(),'★');
    await send({type:'input',player:2,key:'left'});
    assert.equal(await cells.nth(destination).innerText(),'2');
    assert.equal(await cells.nth(star).innerText(),'★');
    assert.equal(await cells.nth(22).innerText(),'1');
    assert.doesNotMatch(await body(),/Solo/);
    await press('back');
    assert.equal(await focus(),'b-game');
  }
});

test('Dice Roller can clear a round and immediately roll again with OK',async t => {
  const {press,focus,body} = await remote(t);
  await press('right right right right ok ok ok');
  assert.match(await body(),/Roll 2/i);
  await press('right ok');
  assert.equal(await focus(),'b-roll');
  assert.doesNotMatch(await body(),/Recent rolls/);
  await press('ok');
  assert.match(await body(),/Roll 1/i);
});
