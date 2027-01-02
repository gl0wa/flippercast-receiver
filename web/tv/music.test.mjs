import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

// Exercise the packaged UI and remote dispatcher. Only an in-memory bridge is present.
async function player(t) {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  const failures = [];
  t.after(() => assert.deepEqual(failures,[]));
  page.on('pageerror',() => failures.push('Page error'));
  page.on('filechooser',() => failures.push('Unexpected file dialog'));
  page.setDefaultTimeout(3000);
  await page.clock.install();
  await page.goto(new URL('index.html?mode=hybrid',import.meta.url).href);
  await page.evaluate(() => {
    window.requests = [];
    addEventListener('flippercast',e => {
      if (e.detail.type === 'request' && ['music','player'].includes(e.detail.action)) requests.push(e.detail);
    });
  });
  await page.locator('.card').filter({hasText:'SD MP3 Player'}).click();
  await page.locator('#b-sd').waitFor();
  const send = data => page.evaluate(d => FlipperCastTV.receive(d),{v:1,...data});
  const input = async keys => { for (const key of keys.split(' ')) await send({type:'input',key}); };
  const id = () => page.evaluate(() => document.activeElement.id);
  const click = id => page.locator('#b-'+id).click();
  const history = () => page.evaluate(() => requests);
  const last = async () => (await history()).at(-1);
  const reply = async (status,fields = {}) => send({type:'music',seq:(await last()).seq,status,...fields});
  const list = (page,items,more = false) => reply('page',{page,items,more});
  const media = () => send({type:'tracks',tracks:[{id:'sd',title:'Selected SD track'}]});
  const body = () => page.locator('.stage').innerText();
  assert.equal(await id(),'b-sd');
  assert.equal(await page.locator('#b-files').count(),0);
  assert.deepEqual(await history(),[]);
  return {page,input,id,click,send,history,last,reply,list,media,body};
}

const first = [{id:15,title:'Étoile'},{id:4,title:'Bravo'},{id:71,title:'City'},{id:23,title:'Dusk'}];

test('SD browsing is opt-in, handles rejections, stale replies and a manual fallback',async t => {
  const {page,input,body,history,last,reply,list,click,media} = await player(t);
  await input('ok ok');
  assert.equal((await history()).length,1);
  const {seq} = await last();
  assert.ok(Number.isInteger(seq) && seq > 0 && seq <= 65535);
  assert.deepEqual(await last(),{v:1,type:'request',action:'music',command:'list',seq,page:0});
  await reply('waiting');
  assert.match(await body(),/Approve MP3 sharing/);
  await reply('denied');
  assert.match(await body(),/declined/);
  await input('ok');
  await reply('page',{seq,page:0,items:first,more:false});
  await list(1,first);
  await list(0,[...first,...first]);
  assert.equal(await page.locator('.music-song').count(),0);
  await list(0,[]);
  assert.match(await body(),/No MP3s/);
  await input('ok');
  await page.clock.fastForward(21000);
  assert.match(await body(),/No reply/);
  await click('manual');
  assert.deepEqual(await last(),{v:1,type:'request',action:'player',command:'list'});
  await media();
  assert.equal((await last()).command,'list');
  await input('ok');
  assert.equal((await last()).command,'play');
});

test('directional search scans uncached pages, keeps focus and treats titles as text',async t => {
  const {page,input,id,click,list,last,body,history} = await player(t);
  await input('ok');
  await list(0,first,true);
  assert.equal(await id(),'b-song0');
  await input('left right right right right ok');
  assert.equal(await id(),'b-key-E');
  assert.match(await body(),/Étoile/);
  assert.equal((await last()).page,1);
  await list(1,[{id:2,title:'Echo <em>test</em>'}],true);
  assert.equal((await last()).page,2);
  await list(2,[{id:1,title:'New'},{id:5,title:'Eve'},{id:9,title:'Encoded'}]);
  assert.equal(await id(),'b-key-E');
  assert.equal(await page.locator('.music-song em').count(),0);
  assert.equal(await page.locator('.music-song').count(),4);
  await input('right right');
  assert.equal(await id(),'b-song0');
  await click('later');
  assert.match(await body(),/Encoded/);
  await click('earlier');
  await click('key-V');
  assert.equal(await page.locator('.music-song').count(),1);
  await input('back');
  assert.equal(await id(),'b-song0');
  assert.equal((await history()).length,3);
  for (const [width,height] of [[1280,720],[1920,1080],[1024,768]]) {
    await page.setViewportSize({width,height});
    assert.ok(await page.locator('main').evaluate(el => el.scrollHeight <= el.clientHeight+1 && el.scrollWidth <= el.clientWidth+1));
  }
});

test('queue plays only after media arrives, supports transport, and closes on exit',async t => {
  const {page,input,id,click,send,history,last,reply,list,media,body} = await player(t);
  await input('ok');
  await list(0,first);
  await input('right ok down down ok');
  await click('queue');
  assert.equal(await page.locator('.music-song').count(),2);
  await input('down ok');
  assert.equal((await last()).id,15);
  assert.equal((await last()).action,'music');
  await reply('playing');
  assert.equal((await history()).length,2);
  await media();
  assert.equal(await id(),'b-song0');
  assert.deepEqual(await last(),{v:1,type:'request',action:'player',command:'play',id:'sd'});
  await send({type:'player',id:'sd',playing:true,position:27,duration:32});
  assert.equal(await page.locator('#b-play').innerText(),'Pause');
  await input('ok up up right ok');
  assert.deepEqual((await history()).slice(-2).map(x => [x.command,x.position]),[['pause',undefined],['seek',32]]);
  await input('next');
  assert.equal((await last()).id,71);
  await media();
  await input('previous');
  assert.equal((await last()).id,15);
  await media();
  await send({type:'player',id:'sd',ended:true});
  assert.equal((await last()).id,71);
  await media();
  await send({type:'player',id:'sd',error:'stream'});
  assert.match(await body(),/Stream stopped/);
  await input('play');
  assert.equal((await last()).id,71);
  await media();
  await input('back back');
  assert.deepEqual((await history()).slice(-2).map(x => x.command),['stop','close']);
  assert.ok((await history()).every(r => !('title' in r) && !('url' in r)));
});

test('next crosses an uncached page and cancelled playback never autostarts',async t => {
  const {input,click,last,list,media,reply,body} = await player(t);
  await input('ok');
  await list(0,first,true);
  await input('down down down ok');
  assert.equal((await last()).id,23);
  await media();
  await input('next');
  assert.equal((await last()).page,1);
  await list(1,[{id:16,title:'Fifth'}]);
  assert.equal((await last()).id,16);
  await reply('missing');
  assert.match(await body(),/unavailable/);
  await input('play');
  await click('stop');
  await media();
  assert.equal((await last()).command,'close');
});

test('failed paging retains remote focus and stopping audio preserves pending search',async t => {
  const {input,id,click,send,body,last,reply,list,media} = await player(t);
  await input('ok');
  await list(0,first,true);
  await click('later');
  await reply('busy');
  assert.equal(await id(),'b-retry');
  await input('ok');
  assert.equal((await last()).page,1);
  await list(1,[{id:5,title:'Five'},{id:6,title:'Six'},{id:7,title:'Seven'},{id:8,title:'Eight'}],true);
  await click('song0');
  await media();
  await click('key-Z');
  const {seq,page} = await last();
  assert.equal(page,2);
  await click('stop');
  assert.equal((await last()).command,'close');
  await send({type:'music',seq,status:'page',page,items:[{id:29,title:'Zero'}],more:false});
  assert.match(await body(),/Zero/);
});

test('every visible control can be reached with four directions',async t => {
  const {page,input,list} = await player(t);
  await input('ok');
  await list(0,first,true);
  const unreachable = await page.evaluate(async () => {
    const seen = new Set([document.activeElement]);
    for (const button of seen) {
      for (const key of ['left','right','up','down']) {
        button.focus();
        await FlipperCastTV.receive({v:1,type:'input',key});
        seen.add(document.activeElement);
      }
    }
    return [...document.querySelectorAll('.music button')].filter(el => !seen.has(el)).map(el => el.id);
  });
  assert.deepEqual(unreachable,[]);
});

test('Down pages in the same column, Queue preserves the browse page and removal keeps focus',async t => {
  const {input,id,list,last,body,click} = await player(t);
  await input('ok');
  await list(0,first,true);
  await input('right ok down down down down');
  assert.equal((await last()).page,1);
  await list(1,[{id:5,title:'Five'},{id:6,title:'Six'}]);
  assert.equal(await id(),'b-add0');
  await input('ok');
  assert.match(await body(),/Added to queue/);
  await click('queue');
  await input('down right down ok');
  assert.equal(await id(),'b-add0');
  assert.match(await body(),/Removed from queue/);
  await input('ok');
  assert.equal(await id(),'b-queue');
  await input('back');
  assert.equal(await id(),'b-all');
  assert.match(await body(),/Page 2 \/ 2/);
  assert.match(await body(),/Five/);
});

test('returning to search remembers the key and delayed playback never interrupts browsing',async t => {
  const {input,id,list,reply,media,body,send,last} = await player(t);
  await input('ok');
  await list(0,first);
  await input('ok');
  await reply('waiting');
  assert.match(await body(),/Approve MP3 sharing/);
  await input('left right right right right ok right right left');
  assert.equal(await id(),'b-key-E');
  await reply('playing');
  await media();
  assert.equal(await id(),'b-key-E');
  assert.equal((await last()).action,'player');
  await send({type:'player',id:'sd',ended:true});
  assert.equal((await last()).id,4);
  await media();
  assert.equal(await id(),'b-key-E');
  await input('back');
  assert.equal(await id(),'b-song0');
});

test('manual recovery shows the selection prompt on the active screen',async t => {
  const {input,click,media,reply,send,last,body} = await player(t);
  await input('ok');
  await reply('unsupported');
  await click('manual');
  await media();
  await send({type:'player',id:'sd',error:'stream'});
  await input('play');
  assert.equal((await last()).command,'list');
  assert.match(await body(),/Select an MP3 on your Flipper/);
  assert.doesNotMatch(await body(),/Stream stopped/);
});

test('slow paging respects new focus and long titles and queries stay on one screen',async t => {
  const {page,input,id,list,click,body} = await player(t);
  await input('ok');
  await list(0,first,true);
  await input('down down down down left');
  assert.equal(await id(),'b-earlier');
  await list(1,[{id:5,title:'W'.repeat(64)}]);
  assert.equal(await id(),'b-earlier');
  await click('add0');
  assert.match(await body(),/Added to queue/);
  assert.ok(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth+1 && el.scrollHeight <= el.clientHeight+1));
  await page.clock.fastForward(2500);
  assert.doesNotMatch(await body(),/Added to queue/);
  await click('key-W');
  await input(Array(31).fill('ok').join(' '));
  assert.ok(await page.locator('.music-query').evaluate(el =>
    el.scrollLeft > 0 && el.scrollLeft+el.clientWidth >= el.scrollWidth-1));
  assert.equal(await page.locator('.music-song').count(),1);
});

test('browse during playback, switch with OK, and return from the transport to the current title',async t => {
  const {page,input,id,list,media,send,last,history} = await player(t);
  await input('ok');
  await list(0,first,true);
  await input('down ok');
  await media();
  const tick = {type:'player',id:'sd',playing:true,position:23,duration:90};
  await send(tick);
  assert.equal(await id(),'b-song1');
  await input('down');
  await send({...tick,position:24});
  assert.equal(await id(),'b-song2');
  assert.equal(await page.locator('#b-song1').getAttribute('aria-current'),'true');
  assert.equal((await history()).length,3);
  await input('ok');
  assert.equal((await last()).id,71);
  await media();
  await send(tick);
  await input('up up up up');
  assert.equal(await id(),'b-play');
  await input('down');
  assert.equal(await id(),'b-song2');
  await input('down down');
  assert.equal((await last()).page,1);
  await list(1,[{id:5,title:'Five'}]);
  assert.equal(await id(),'b-song0');
  await send(tick);
  assert.equal(await page.locator('.music-bar .name').innerText(),'City');
  assert.equal((await last()).command,'list');
  await input('ok');
  assert.equal((await last()).id,5);
});

test('media-only selection expires and cannot intercept a later pause or a Flipper action',async t => {
  const {page,input,id,list,media,send,history} = await player(t);
  const remote = key => page.evaluate(k => FlipperCastTV.mediaRemote(k),key);
  await input('ok');
  await list(0,first);
  await input('ok');
  await media();
  await send({type:'player',id:'sd',playing:true,position:12,duration:60});
  assert.equal(await remote('right'),true);
  assert.equal(await id(),'b-song1');
  await page.clock.fastForward(8100);
  assert.equal(await remote('select'),false);
  assert.equal(await remote('right'),true);
  await input('up');
  assert.equal(await remote('select'),false);
  assert.equal((await history()).length,3);
  for (const [width,height] of [[1280,720],[1920,1080],[1024,768]]) {
    await page.setViewportSize({width,height});
    assert.ok(await page.locator('.music-status').evaluate(el => el.scrollWidth <= el.clientWidth+1));
  }
});

test('two directions and a centre button reach the entire SD browser while paused',async t => {
  const {page,input,list,media,send,history} = await player(t);
  await input('ok');
  await list(0,first,true);
  await input('ok');
  await media();
  await send({type:'player',id:'sd',playing:false,position:12,duration:60});
  const missing = await page.evaluate(() => {
    const seen = new Set();
    const step = FlipperCastTV.mediaRemote;
    for (let i=0;i<80;i++) {
      const current = document.activeElement;
      // We visit Search twice, once to enter the keyboard and once to leave.
      if (seen.has(current) && current.id !== 'b-search') break;
      const enter = current.id === 'b-search' && !seen.has(current);
      seen.add(current);
      if (enter) step('select');
      else step('right');
    }
    return [...document.querySelectorAll('.music button:not([aria-disabled=true])')]
      .filter(el => !seen.has(el)).map(el => el.id);
  });
  assert.deepEqual(missing,[]);
  assert.equal((await history()).length,3);
});
