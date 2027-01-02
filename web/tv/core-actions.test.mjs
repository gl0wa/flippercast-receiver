import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

async function open(t,index,name,board = 'esp32-s2') {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  page.setDefaultTimeout(4000);
  const failures = [];
  t.after(() => assert.deepEqual(failures,[]));
  page.on('pageerror',err => failures.push(err.message));
  page.context().on('request',req => {
    if (!req.url().startsWith('file:')) failures.push(req.url());
  });
  page.on('websocket',socket => failures.push(socket.url()));
  page.on('console',msg => { if (msg.type() === 'error') failures.push(msg.text()); });
  await page.addInitScript(() => {
    window.requests = [];
    addEventListener('flippercast',e => {
      if (e.detail.type === 'request') requests.push(e.detail);
    });
  });
  await page.goto(new URL('index.html?mode=hybrid',import.meta.url).href);
  const send = data => page.evaluate(d => FlipperCastTV.receive({v:1,...d}),data);
  const input = async keys => { for (const key of keys.split(' ')) await send({type:'input',key}); };
  const state = () => page.evaluate(() => FlipperCastTV.state());
  const body = () => page.locator('.stage').innerText();
  async function expectRequest(action,fields) {
    const actual = await page.evaluate(() => requests.shift());
    const expected = {v:1,type:'request',action,...fields};
    if (action === 'music') {
      assert.ok(Number.isInteger(actual?.seq) && actual.seq > 0 && actual.seq <= 65535);
      expected.seq = actual.seq;
    }
    assert.deepEqual(actual,expected);
    return actual.seq;
  }

  await send({type:'capabilities',capabilities:{schemaVersion:'1.0.0',sdk:'1.0.0',runtime:'1.0.0',
    mode:'hybrid',board,permissions:['controller.input','signal.wifi','signal.subghz','player.sd']}});
  await expectRequest('library',{command:'list',page:0});
  await send({type:'library',status:'page',page:0,hashes:[],more:false});
  for (let i=0;i<index;i++) await input('right');
  const card = await state();
  assert.equal(card.screen,'discover');
  assert.ok(t.name.startsWith('[app:'+card.appId+']'), 'Acceptance test opened the wrong app');
  assert.equal(await page.locator('.card:focus .name').innerText(),name);
  await input('ok');
  await page.locator('.stage').waitFor();
  assert.equal((await state()).screen,'app');
  assert.equal((await state()).appId,card.appId);

  async function leave(...cleanup) {
    await input('back');
    const details = await state();
    assert.equal(details.screen,'details');
    assert.equal(details.appId,card.appId);
    assert.equal(details.sourceId,card.sourceId);
    for (const [action,fields] of cleanup) await expectRequest(action,fields);
    await input('back');
    assert.deepEqual(await state(),card);
    assert.deepEqual(await page.evaluate(() => requests),[]);
  }
  return {page,send,input,state,body,expectRequest,leave};
}

test('[app:io.github.gl0wa.signal] Signal Viewer requests Wi-Fi and plots counts and peak RSSI',async t => {
  const {page,input,send,body,expectRequest,leave} = await open(t,2,'Signal Viewer');
  await input('ok');
  await expectRequest('scan',{band:'wifi'});
  await send({type:'signal',band:'wifi',ms:1234,channels:[[1,3,-74],[6,2,-51],[11,1,-85]]});
  assert.deepEqual(await page.locator('.chart .count').allTextContents(),
    ['3','','','','','2','','','','','1','','','']);
  assert.match(await body(),/-51 dBm/);
  await input('ok');
  await expectRequest('scan',{band:'wifi'});
  await send({type:'signal',band:'wifi',ms:3650,channels:[]});
  assert.match(await body(),/No networks found/);
  assert.equal(await page.locator('.trend .strength').count(),2);
  await leave();
});

test('[app:io.github.gl0wa.subghz] Sub-GHz Monitor requests a reading and shows frequency and signal history',async t => {
  const {page,input,send,body,expectRequest,leave} = await open(t,3,'Sub-GHz Monitor');
  for (const rssi of [-87,-65]) {
    await input('ok');
    await expectRequest('scan',{band:'subghz'});
    assert.match(await body(),/hold OK in TV remote/);
    await send({type:'signal',band:'subghz',frequency:433920000,rssi});
  }
  assert.match(await body(),/433\.920 MHz/);
  assert.match(await body(),/-87 dBm\s*\/\s*-65 dBm/);
  assert.equal(await page.locator('.chart .strength').count(),2);
  await leave();
});

test('[app:io.github.gl0wa.player] SD MP3 Player browses, plays the selected ID, pauses, seeks and closes',async t => {
  const {page,input,send,body,expectRequest,leave} = await open(t,1,'SD MP3 Player');
  await input('ok');
  const seq = await expectRequest('music',{command:'list',page:0});
  await send({type:'music',seq,status:'waiting'});
  assert.match(await body(),/Approve MP3 sharing/);
  await send({type:'music',seq,status:'page',page:0,more:false,
    items:[{id:7,title:'North'},{id:31,title:'South'}]});
  await input('down ok');
  const play = await expectRequest('music',{command:'play',id:31});
  assert.notEqual(play,seq);
  await send({type:'music',seq:play,status:'playing'});
  assert.deepEqual(await page.evaluate(() => requests),[]);
  await send({type:'tracks',tracks:[{id:'sd',title:'Selected SD track'}]});
  await expectRequest('player',{command:'play',id:'sd'});
  const progress = {type:'player',id:'sd',position:23,duration:90};
  await send({...progress,playing:true});
  assert.equal(await page.locator('.music-bar .name').innerText(),'South');
  assert.equal(await page.locator('#b-play').innerText(),'Pause');
  await input('ok');
  await expectRequest('player',{command:'pause',id:'sd'});
  await send({...progress,playing:false});
  assert.equal(await page.locator('#b-play').innerText(),'Play');
  await input('up up up right ok');
  await expectRequest('player',{command:'seek',id:'sd',position:33});
  await send({...progress,playing:false,position:33});
  assert.equal(await page.locator('progress').evaluate(p => p.value),33);
  await leave(['player',{command:'stop',id:'sd'}],['music',{command:'close'}]);
});

test('[app:io.github.gl0wa.controller] Controller Hub pairs P2, displays pad input and returns from Star Chase',async t => {
  const {page,input,send,body,state,expectRequest,leave} = await open(t,0,'Controller Hub','esp32-s3');
  await input('right ok');
  assert.deepEqual(await page.evaluate(() => requests),[]);
  await input('right ok');
  await expectRequest('pair',{player:2});
  await send({type:'status',ble:'connected'});
  const pad = {type:'pad',player:2,connected:true,axes:[0,0,500,0],buttons:5};
  await send(pad);
  assert.deepEqual(await page.locator('.slot').nth(1).locator('.lamp.on').allTextContents(),['A','L']);
  await input('ok');
  assert.equal((await state()).screen,'game');
  await send({...pad,axes:[-900,0,0,0],buttons:0});
  assert.equal(await page.locator('.cell').nth(25).innerText(),'2');
  await input('right right right right');
  assert.match(await body(),/P1\s+1 \/ 5/);
  await input('back');
  assert.equal((await state()).screen,'app');
  assert.equal(await page.locator('#b-game:focus').count(),1);
  await leave();
});

test('[app:io.github.gl0wa.dice] Dice Roller records successive d6 results newest first',async t => {
  const {page,input,body,leave} = await open(t,4,'Dice Roller');
  const history = [];
  for (let i=1;i<=3;i++) {
    await input('ok');
    const result = await page.locator('.result').innerText();
    assert.match(result,/^[1-6]$/);
    history.unshift(result);
    assert.match(await body(),new RegExp('Roll ' + i,'i'));
  }
  assert.ok((await body()).includes(history.join(' · ')));
  await leave();
});
