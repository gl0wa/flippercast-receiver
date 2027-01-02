import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const {chromium} = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

const castKey = 'flippercast.cast.installs.v1';
const capabilities = {type:'capabilities',capabilities:{schemaVersion:'1.0.0',sdk:'1.0.0',runtime:'1.0.0',
  mode:'hybrid',board:'esp32-s2',permissions:['controller.input','signal.wifi','signal.subghz','player.sd']}};
const receipts = (page,hashes,more = false) => ({type:'library',status:'page',page,hashes,more});
async function receiver(t) {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  const failures = [];
  page.on('pageerror',err => failures.push(err.message));
  t.after(() => assert.deepEqual(failures,[]));
  page.setDefaultTimeout(3000);
  await page.addInitScript(() => {
    delete Object.hasOwn;
    window.requests = [];
    addEventListener('flippercast',e => {
      if (e.detail.type === 'request') requests.push(e.detail);
    });
  });
  await page.goto(new URL('index.html?mode=hybrid',import.meta.url).href);
  const hashes = await page.evaluate(() => snapshot.flatMap(s => s.catalog.releases.map(r => r.sha256)));
  const send = data => page.evaluate(d => FlipperCastTV.receive({v:1,...d}),data);
  const input = async keys => { for (const key of keys.split(' ')) await send({type:'input',key}); };
  const screen = () => page.evaluate(() => FlipperCastTV.state().screen);
  const click = id => page.locator('#b-' + id).click();
  const body = () => page.locator('body').innerText();
  const read = () => page.evaluate(key => localStorage.getItem(key),castKey);
  const requests = () => page.evaluate(() => window.requests.filter(r => r.action === 'library'));
  const cards = page.locator('.card');
  return {page,hashes,send,input,screen,click,body,read,requests,cards};
}

test('all bundles open directly, Back shows controls, hardware grants are live',async t => {
  const {page,send,input,screen,click,body,cards,requests,hashes} = await receiver(t);
  await send(capabilities);
  assert.equal(await cards.count(),hashes.length);
  for (let i=0;i<hashes.length;i++) {
    await cards.nth(i).focus();
    assert.match(await page.locator('.info .pill').innerText(),/Open/);
    await input('ok');
    assert.equal(await screen(),'app');
    await send(capabilities);
    assert.equal(await screen(),'app');
    await input('back');
    assert.equal(await screen(),'details');
    assert.equal(await page.locator('#b-install').innerText(),'Pin to Flipper');
    await input('back');
    assert.equal(await screen(),'discover');
  }
  assert.equal((await requests()).length,1);
  assert.equal(await page.evaluate(() => window.requests.some(r => r.action === 'music')),false);
  await cards.first().click();
  await send({...capabilities,capabilities:{...capabilities.capabilities,permissions:[]}});
  assert.equal(await screen(),'details');
  assert.match(await body(),/cannot send controller input/);
  assert.equal(await page.locator('#b-launch,#b-install').count(),0);
  await input('back');
  assert.equal(await screen(),'discover');
  for (const [i,why] of [[1,/cannot stream audio/],[2,/board that can scan/],[3,/cannot send Sub-GHz/]]) {
    await cards.nth(i).click();
    assert.match(await body(),why);
    assert.equal(await page.locator('#b-launch,#b-install').count(),0);
    await input('back');
  }
  await click('guide');
  assert.doesNotMatch(await body(),/APK|Android|pair a phone|disappear/i);
});

test('Cast pins verify exact bundles and restore from ordered SD pages without touching TV storage',async t => {
  const {page,send,input,screen,click,body,cards,hashes,requests} = await receiver(t);
  const request = fields => ({v:1,type:'request',action:'library',...fields});
  const first = request({command:'list',page:0});
  const save = request({command:'save',sha256:hashes[0]});
  await send({type:'hello'});
  await send(capabilities);
  await send(receipts(0,[]));
  await input('ok back right ok');
  assert.equal(await screen(),'confirm');
  assert.match(await body(),/fingerprint on Flipper microSD/);
  await send(capabilities);
  assert.equal(await screen(),'confirm');
  assert.deepEqual(await requests(),[first]);
  await input('right ok');
  assert.deepEqual(await requests(),[first,save]);
  await send({type:'library',status:'saved',sha256:hashes[0]});
  assert.match(await body(),/Pinned on Flipper microSD/);
  assert.equal(await page.evaluate(() => localStorage.length),0);
  await page.reload();
  await send(capabilities);
  await send(receipts(1,[hashes[0]]));
  for (const invalid of [[hashes[0],null],['*'],['A'.repeat(64)],['0'.repeat(65)],hashes.slice(0,6)]) {
    await send(receipts(0,invalid,true));
  }
  await send({...receipts(0,[hashes[0]],true),media:'ignored'});
  await send(receipts(0,[hashes[0]],1));
  assert.deepEqual(await requests(),[first]);
  await click('installed');
  assert.equal(await cards.count(),0);
  await send(receipts(0,[hashes[0],hashes[0],'a'.repeat(64),hashes[1],hashes[2]],true));
  await send(capabilities);
  await send(receipts(0,[hashes[3]],true));
  assert.deepEqual(await requests(),[first,request({command:'list',page:1})]);
  assert.equal(await cards.count(),0);
  await send(receipts(1,[hashes[4],hashes.at(-1)]));
  assert.equal(await cards.count(),5);
  await send(capabilities);
  await send(receipts(2,[hashes[3]]));
  assert.equal((await requests()).length,2);
  await cards.first().click();
  assert.equal(await screen(),'app');
  await input('back');
  await click('remove');
  await input('right ok');
  assert.deepEqual((await requests()).at(-1),request({command:'remove',sha256:hashes[0]}));
  await send({type:'library',status:'removed',sha256:hashes[0]});
  assert.equal(await cards.count(),4);
  await send({type:'hello'});
  await send(receipts(0,[]));
  assert.equal(await cards.count(),0);
  assert.equal(await page.evaluate(() => localStorage.length),0);
});

test('failed or unacknowledged saves are session-only. Late pages never undo user edits',async t => {
  const {page,hashes,send,input,click,body,cards} = await receiver(t);
  await page.clock.install();
  await send(capabilities);
  await input('ok back right ok right ok');
  await send({type:'library',status:'saved',sha256:hashes[1]});
  await send({type:'library',status:'removed',sha256:hashes[0]});
  assert.match(await body(),/Saving/);
  await send({type:'library',status:'error',sha256:hashes[0]});
  assert.match(await body(),/session only/i);
  await click('remove');
  await input('right ok');
  await send(receipts(0,[hashes[0]]));
  await click('installed');
  assert.equal(await cards.count(),0);
  await click('discover');
  await input('right ok back right ok right ok');
  await page.clock.fastForward(8500);
  assert.match(await body(),/session only/i);
  await input('back');
  await click('installed');
  assert.match(await body(),/session only/i);
});

async function fixture(page, controller = false) {
  const pkg = await page.evaluate(control => JSON.parse(Object.values(snapshot[control ? 0 : 1].files)[0]),controller);
  Object.assign(pkg.manifest,{id:'org.test.chance',name:'Chance',version:controller ? '1.1.0' : '1.0.0'});
  const raw = JSON.stringify(pkg) + '\n';
  const release = {schemaVersion:'1.0.0',path:'sample.fcp.json',manifest:pkg.manifest,size:Buffer.byteLength(raw),
    sha256:createHash('sha256').update(raw).digest('hex')};
  const catalog = {schemaVersion:'1.0.0',publisher:'Demo',id:'org.test.store',
    source:'https://example.org/store',name:'Demo',releases:[release]};
  return {raw,release,catalog};
}

test('imports persist by consent only. Changed permissions require approval and are verified on restore',async t => {
  const {page,send,input,click,read,body,requests,cards,screen} = await receiver(t);
  const dice = await fixture(page), controller = await fixture(page,true);
  await send(capabilities);
  await send(receipts(0,[dice.release.sha256]));
  await send({type:'catalog',catalog:dice.catalog});
  await input('right ok');
  await send({type:'package',raw:dice.raw});
  await input('ok');
  assert.match(await body(),/Save this package on this TV/);
  assert.equal(await read(),null);
  await input('right ok');
  const saved = await read();
  assert.equal(JSON.parse(saved)[0].raw,dice.raw);
  await page.reload();
  await click('installed');
  assert.equal(await cards.count(),1);
  await input('ok');
  assert.equal(await screen(),'details');
  await input('ok');
  assert.equal(await screen(),'app');
  await input('back back');
  await send({type:'catalog',catalog:controller.catalog});
  await input('right ok');
  await send({type:'package',raw:controller.raw});
  await click('install');
  assert.match(await body(),/Current permissions · No permissions/);
  assert.match(await body(),/Requested · Controller input/);
  await input('back');
  assert.equal(await read(),saved);
  await click('install');
  await input('right ok');
  assert.equal(JSON.parse(await read())[0].previous.raw,dice.raw);
  assert.deepEqual(await requests(),[]);
  await page.reload();
  await click('installed');
  await input('ok');
  assert.match(await body(),/Open v1.1.0/);
  await input('ok');
  assert.match(await body(),/Allow this session/);
  assert.match(await body(),/Requested · Controller input/);
  await input('back ok right ok');
  assert.equal(await screen(),'app');
  await send({type:'disconnected'});
  await click('installed');
  await input('ok ok');
  assert.equal(await screen(),'confirm');
  await input('back');
  await click('rollback');
  await input('right ok');
  assert.match(await body(),/Open v1.0.0/);
  await click('remove');
  await input('right ok');
  await page.reload();
  await click('installed');
  assert.equal(await cards.count(),0);
});

test('standalone imports reject forged receipts, metadata, mismatched manifests and excessive storage',async t => {
  const {page,send,input,click,read,body,cards,hashes} = await receiver(t);
  const dice = await fixture(page);
  await send({type:'package',raw:dice.raw});
  await click('details');
  await click('install');
  await input('right ok');
  const [saved] = JSON.parse(await read());
  await page.reload();
  await click('installed');
  assert.equal(await cards.count(),1);
  const changed = await fixture(page,true);
  const manifest = {...saved.release.manifest,permissions:['player.sd']};
  const invalid = [
    [{...saved,raw:saved.raw.trim()}],
    [{...saved,release:{...saved.release,manifest}}],
    [{...saved,raw:changed.raw,release:changed.release}],
    [{...saved,source:{id:'org.test.c',name:'A',publisher:'Demo',source:'javascript:alert(1)'}}],
    [{...saved,previous:{...saved,previous:saved}}],
    [{...saved,approved:undefined}],
    [{...saved,media:'invalid'}],
    [saved,saved],
    Array(65).fill(saved),
    [{...saved,raw:'x'.repeat(2*1024*1024)}]
  ];
  for (const entries of invalid) {
    await page.evaluate(([key,entries]) => localStorage.setItem(key,JSON.stringify(entries)),[castKey,entries]);
    await page.reload();
    assert.match(await body(),/storage unavailable or damaged/i);
    assert.equal(await cards.count(),hashes.length);
    await click('installed');
    assert.equal(await cards.count(),0);
  }
});

test('Cast quota failure leaves imports usable for this session and stores no device or media state',async t => {
  const {page,send,input,click,body,read,cards} = await receiver(t);
  await send(capabilities);
  await input('right ok ok');
  const seq = await page.evaluate(() => window.requests.find(r => r.action === 'music' && r.command === 'list')?.seq);
  assert.ok(seq > 0);
  await send({type:'music',seq,status:'page',page:0,more:false,items:[{id:1,title:'Synthetic title'}]});
  assert.match(await body(),/Synthetic title/);
  await input('back');
  const dice = await fixture(page);
  await send({type:'package',raw:dice.raw});
  await click('details');
  await click('install');
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('Quota exceeded'); }; });
  await input('right ok');
  assert.match(await body(),/session only/i);
  assert.equal(await read(),null);
  await input('back');
  await click('installed');
  assert.equal(await cards.count(),1);
  await page.reload();
  await click('installed');
  assert.equal(await cards.count(),0);
});

test('owner disconnect closes playback, clears pending receipts and relists on reconnect',async t => {
  const {page,hashes,send,input,click,body,screen,cards,requests} = await receiver(t);
  await page.clock.install();
  await send(capabilities);
  await send(receipts(0,[hashes[0]]));
  await input('right ok back right ok right ok');
  await send({type:'hello'});
  await send(receipts(0,[hashes[2]],true));
  await input('ok ok');
  const seq = await page.evaluate(() => window.requests.find(r => r.action === 'music' && r.command === 'list')?.seq);
  await send({type:'music',seq,status:'page',page:0,more:false,items:[{id:7,title:'Synthetic title'}]});
  await input('ok');
  await send({type:'tracks',tracks:[{id:'sd',title:'Selected SD track'}]});
  assert.equal(await screen(),'app');
  await send({type:'disconnected'});
  assert.equal(await screen(),'discover');
  assert.equal(await cards.count(),hashes.length);
  assert.equal(await page.locator('.music').count(),0);
  assert.ok(await page.evaluate(() => window.requests.some(r => r.action === 'player' && r.command === 'stop')));
  await send(receipts(1,[hashes[3]]));
  await send({type:'library',status:'saved',sha256:hashes[1]});
  await page.clock.fastForward(11000);
  assert.equal(await page.locator('#notice').isVisible(),false);
  await click('installed');
  assert.equal(await cards.count(),0);
  await send(capabilities);
  await send(capabilities);
  assert.deepEqual((await requests()).filter(r => r.command === 'list').map(r => r.page),[0,0,1,0]);
  await send(receipts(0,[hashes[4]]));
  assert.equal(await cards.count(),1);
  assert.match(await body(),/Dice Roller/);
});

test('S2 guidance keeps sampling in TV remote and hides unavailable board pairing',async t => {
  const {page,send,input,body,cards} = await receiver(t);
  await send(capabilities);
  await cards.first().click();
  assert.match(await body(),/ESP32-S2 has no Bluetooth/);
  assert.equal(await page.locator('#b-pair,#b-forget').count(),0);
  assert.doesNotMatch(await body(),/Move a stick/);
  await input('ok');
  assert.match(await body(),/Flipper arrows to collect/);
  assert.doesNotMatch(await body(),/Move to join/);
  await input('back back back');
  for (const n of [2,3]) {
    await cards.nth(n).click();
    assert.match(await body(),/Press OK on Sample/);
    await input('ok');
    if (n === 3) assert.match(await body(),/hold OK in TV remote/);
    await input('back back');
  }
  await send({...capabilities,capabilities:{...capabilities.capabilities,board:'esp32-s3'}});
  await cards.first().click();
  assert.equal(await page.locator('#b-pair,#b-forget').count(),2);
});

test('Flipper arrows reach every app and return to the same visible card from details or tabs',async t => {
  const {page,send,input,screen,hashes} = await receiver(t);
  await send(capabilities);
  await send(receipts(0,[]));
  const position = () => page.evaluate(() => {
    const active = document.activeElement;
    const shelf = document.querySelector('.grid');
    const card = active.getBoundingClientRect();
    const pane = shelf.getBoundingClientRect();
    return {
      index:[...shelf.children].indexOf(active),
      visible:card.top >= pane.top + 2 && card.bottom <= pane.bottom - 2,
      count:document.querySelector('.total').textContent
    };
  });
  const hints = () => page.locator('#hints').innerText();
  for (const [width,height] of [[1280,720],[1920,1080],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.locator('.card').first().focus();
    assert.match(await hints(),/Flipper Zero/);
    for(let i=0;i<hashes.length;i++) {
      if(i) await input('right');
      assert.deepEqual(await position(),{index:i,visible:true,count:(i+1)+' / '+hashes.length});
    }
    // Older Chromecast grid scrollers end at the last card, before bottom padding.
    // Reproduce that edge and ensure the painted ring stays within the card.
    const insetRing = await page.evaluate(() => {
      const card = document.activeElement;
      const shelf = card.closest('.grid');
      shelf.style.paddingBottom = '0';
      shelf.scrollTop = shelf.scrollHeight;
      const edge = card.getBoundingClientRect().bottom;
      const bottom = shelf.getBoundingClientRect().bottom;
      const ring = getComputedStyle(card, '::after');
      const complete = Math.abs(edge-bottom) < 1 && ring.bottom === '0px' &&
        ring.borderBottomStyle === 'solid' && parseFloat(ring.borderBottomWidth) >= 3;
      shelf.style.paddingBottom = '';
      return complete;
    });
    assert.ok(insetRing, 'focus must be visible even at a flush scroll boundary');
    const last = await position();
    await input('ok');
    assert.equal(await screen(),'app');
    assert.match(await hints(),/App details/);
    await input('back back');
    assert.deepEqual(await position(),last);
    await input('back');
    assert.equal(await page.evaluate(() => document.activeElement.id),'b-discover');
    await input('down');
    assert.deepEqual(await position(),last);
    await input('back ok');
    assert.deepEqual(await position(),last);
  }
});

test('Cast names the next action and only offers available source controls',async t => {
  const {page,send,input,click,body,screen} = await receiver(t);
  await send(capabilities);
  await send(receipts(0,[]));
  await input('back right ok');
  assert.equal(await screen(),'installed');
  assert.match(await body(),/Pin to Flipper/);
  await input('ok');
  assert.equal(await screen(),'discover');
  await click('filter');
  assert.match(await page.locator('#hints').innerText(),/Next source/);
  assert.match(await page.locator('#hints').innerText(),/Clear filters/);
  await input('back');
  await click('sources');
  assert.equal(await page.locator('#b-import,#b-add').count(),0);
  await input('ok');
  assert.equal(await screen(),'source');
  assert.equal(await page.locator('#b-refresh').count(),0);
  await input('back');
  await click('guide');
  assert.match(await body(),/Stop session/);
});
