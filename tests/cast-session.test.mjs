import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { connect, stagedSite } from './cast-session.mjs'

test('Cast remote opens SD, plays the selected track and disconnects without leaking titles', async t => {
  const { page, tv, press, send, request } = await connect(t)
  await press('right ok')
  await tv.locator('#b-sd:focus').waitFor()
  await press('ok')
  const { seq } = await request('music','list')
  await send({type:'music',seq,status:'waiting'})
  await tv.getByText(/Approve MP3 sharing/).waitFor()

  const list = {type:'music',seq,status:'page',page:0,more:false}
  await send({...list,items:[{id:3,title:'Wrong sender'}]},'visitor')
  await send({...list,items:[{id:42,title:'Test A'},{id:63,title:'Test B'}]})
  await tv.getByText('Test B',{exact:true}).waitFor()
  await press('down ok')
  const selected = await request('music','play')
  assert.equal(selected.id,63)
  assert.notEqual(selected.seq,seq)
  await send({type:'music',seq:selected.seq,status:'playing'})
  const url = 'http://10.0.0.5:8788/media/' + 'a'.repeat(32)
  await send({type:'media',url})
  await tv.locator('#b-play').filter({hasText:'Pause'}).waitFor()
  await tv.locator('.music-bar .name').filter({hasText:'Test B'}).waitFor()
  await press('ok')
  await tv.locator('#b-play').filter({hasText:'Play'}).waitFor()
  await page.evaluate(() => session.disconnect('bridge'))
  await tv.locator('.card:focus').waitFor()
  assert.equal(await tv.getByText('Test B',{exact:true}).count(),0)
  assert.deepEqual(await page.evaluate(() => session.calls),[['load',url,'audio/mpeg'],['pause'],['stop']])
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify(session.sent)),/Test [AB]|\/media\//)
})

test('Cast pin survives a new sender only after the Flipper confirms it', async t => {
  const { page, tv, press, send, request, joinSession } = await connect(t)
  const controller = tv.locator('.card').filter({hasText:'Controller Hub'})
  await press('right','visitor')
  await press('ok')
  await tv.locator('#b-game').waitFor()
  await press('back right ok')
  await tv.getByText(/fingerprint on Flipper microSD/).waitFor()
  await press('right ok')
  const {sha256} = await request('library','save')
  assert.match(sha256,/^[a-f0-9]{64}$/)
  await send({type:'library',status:'saved',sha256})
  await tv.getByText('Pinned on Flipper microSD.').waitFor()
  await page.evaluate(() => session.disconnect('bridge'))
  await controller.waitFor()
  assert.doesNotMatch(await controller.innerText(),/On Flipper/)
  await joinSession('reconnected',[sha256])
  await controller.getByText('On Flipper').waitFor()
  await press('right','bridge')
  await press('ok','reconnected')
  await tv.locator('#b-game').waitFor()
})

test('SD denial reveals no tracks and late replies cannot cross a reconnect', async t => {
  const { page, tv, press, send, request, joinSession } = await connect(t)
  async function browse(sender) {
    await press('right ok',sender)
    await tv.locator('#b-sd:focus').waitFor()
    await press('ok',sender)
    return (await request('music','list',sender)).seq
  }
  const seq = await browse('bridge')
  await send({type:'music',seq,status:'denied'})
  await tv.getByText(/Sharing declined/).waitFor()
  await page.evaluate(() => session.disconnect('bridge'))
  await tv.locator('.card:focus').waitFor()
  await joinSession('other')
  const next = await browse('other')
  const list = {type:'music',seq:next,status:'page',page:0,more:false}
  // Even a matching sequence number must not authorize the previous sender.
  await send({...list,items:[{id:1,title:'Stale title'}]},'bridge')
  await send({...list,items:[]},'other')
  await tv.getByText(/No MP3s/).waitFor()
  assert.equal(await tv.locator('.music-song').count(),0)
  assert.deepEqual(await page.evaluate(() => session.calls),[])
})

test('a fresh Cast receiver navigates with only the Flipper and no installed TV services', async t => {
  // connect() permits only staged assets and the CAF harness. LAN APIs and
  // unexpected requests fail the test, even if a view catches a fetch error.
  const { page, tv, press } = await connect(t)
  assert.equal(await page.locator('iframe').getAttribute('src'), 'tv/index.html?mode=hybrid')
  assert.equal(await tv.locator('#b-pair-device').count(), 0)
  const cards = tv.locator('.card')
  const count = await cards.count()
  assert.ok(count >= 21)
  for (let i = 0; i < count; i++) {
    if (i) await press('right')
    const card = cards.nth(i)
    assert.ok(await card.evaluate(node => node === node.ownerDocument.activeElement))
    const name = await card.locator('.name').innerText()
    await press('ok')
    await tv.getByRole('heading', { name, exact:true }).waitFor()
    await press('back back')
    await card.waitFor()
    assert.ok(await card.evaluate(node => node === node.ownerDocument.activeElement))
  }
  await press('back right right right right ok')
  await tv.locator('#b-back').waitFor()
  assert.doesNotMatch(await tv.locator('body').innerText(),/APK|sideload|pair a phone|developer options/i)
})

test('the Pages artifact contains only the Cast receiver, browser preview and standalone editor', async t => {
  const site = await stagedSite(t)
  const files = await readdir(site, {recursive:true,withFileTypes:true})
  const paths = files.filter(e => e.isFile()).map(e => relative(site, join(e.parentPath,e.name)).replaceAll('\\','/'))
  assert.deepEqual(paths.filter(p => !p.startsWith('tv/')).sort(),
    ['channel.mjs','frame.mjs','index.html','studio/index.html'])
  assert.ok(paths.every(p => !/\.(?:apk|aab|dex|jar)$/i.test(p)))
  for (const asset of ['frame.mjs','tv/tv.js','tv/views.js']) {
    assert.doesNotMatch(await readFile(join(site,asset),'utf8'), /androidplatform\.net|window\.LocalTV|\/api\/pair/)
  }
})

test('media-only TV remote browses without seeking and confirms a different song with the centre button',async t => {
  const {page,tv,press,request,send} = await connect(t)
  const remote = (type,fields) => page.evaluate(([type,fields]) => session.remote(type,fields),[type,fields])
  const calls = () => page.evaluate(() => session.calls.map(c => c[0]))
  const load = async id => {
    const play = await request('music','play')
    assert.equal(play.id,id)
    await send({type:'music',seq:play.seq,status:'playing'})
    await send({type:'media',url:'http://10.0.0.5:8788/media/'+String(id).repeat(32)})
    await tv.locator('#b-play').filter({hasText:'Pause'}).waitFor()
  }
  await press('right ok ok')
  const {seq} = await request('music','list')
  await send({type:'music',seq,status:'page',page:0,more:false,
    items:[{id:1,title:'First'},{id:2,title:'Second'},{id:3,title:'Third'}]})
  await tv.locator('#b-song0:focus').waitFor()
  await press('ok')
  await load(1)
  assert.equal(await page.evaluate(() => session.commands),195)
  await tv.locator('#b-song0:focus').waitFor()
  assert.equal(await remote('PAUSE'),false)
  for (const fields of [{},{relativeTime:0},{relativeTime:'10'},{currentTime:52},{currentTime:-1}])
    assert.equal(await remote('SEEK',fields),false)
  assert.equal(await remote('SEEK',{currentTime:22}),true)
  await tv.locator('#b-song1:focus').waitFor()
  await tv.locator('.music-status').filter({hasText:'Play Second'}).waitFor()
  assert.equal(await tv.locator('#b-song0').getAttribute('aria-current'),'true')
  assert.deepEqual(await calls(),['load'])
  assert.equal(await remote('SEEK',{relativeTime:-10,currentTime:22}),true)
  await tv.locator('#b-song0:focus').waitFor()
  assert.equal(await remote('SEEK',{relativeTime:10}),true)
  assert.equal(await remote('PAUSE'),true)
  await load(2)
  assert.deepEqual(await calls(),['load','stop','load'])
  await tv.locator('#b-song1:focus').waitFor()
  // A real key in the host and one in the iframe must each move exactly once.
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp'})))
  await tv.locator('#b-song0:focus').waitFor()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await tv.locator('#b-song2:focus').waitFor()
  assert.equal(await remote('PLAY'),true)
  await load(3)
  // Traverse from the last title to +10 seconds with media commands alone.
  for (let i=0;i<2;i++) assert.equal(await remote('SEEK',{relativeTime:10}),true)
  await tv.locator('#b-more:focus').waitFor()
  assert.equal(await remote('PAUSE'),true)
  await page.waitForFunction(() => session.calls.at(-1)[0] === 'seek')
  assert.deepEqual(await page.evaluate(() => session.calls.at(-1)),['seek',22])
  assert.equal(await remote('PAUSE'),false)
  assert.equal(await remote('SEEK',{currentTime:0}),true)
  await page.evaluate(() => session.disconnect('bridge'))
  await tv.locator('.card:focus').waitFor()
  assert.equal(await remote('SEEK',{relativeTime:10}),false)
  assert.deepEqual(await calls(),['load','stop','load','stop','load','seek','stop'])
  assert.equal(await page.evaluate(() => session.commands),3)
})
