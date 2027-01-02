import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stage } from './stage.mjs'
const { chromium } = createRequire(new URL('../web/phone/package.json', import.meta.url))('playwright')
const origin = 'https://receiver.invalid/flippercast-receiver/'
const framework = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js'

// The browser runs both production frames. Substitute only the external CAF boundary.
function fakeCAF() {
  const handlers = {}, interceptors = {}, events = {}
  const session = window.session = { sent: [], pending: [], calls: [], starts: 0 }
  session.commands = 3
  const player = {
    getSupportedMediaCommands: () => session.commands,
    addSupportedMediaCommands(flags) { session.commands |= flags },
    removeSupportedMediaCommands(flags) { session.commands &= ~flags },
    addEventListener() {},
    setMessageInterceptor(type, handler) {
      if (!['PLAY','PAUSE','SEEK','QUEUE_UPDATE','LOAD'].includes(type)) throw Error('Unsupported interceptor ' + type)
      interceptors[type] = handler
    },
    async load(request) {
      if (!interceptors.LOAD(request)) throw Error('Rejected load')
      session.calls.push(['load',request.media.contentId,request.media.contentType])
      session.playing = true
    },
    pause() {
      if (interceptors.PAUSE({})) { session.calls.push(['pause']); session.playing = false }
    },
    play() {
      if (interceptors.PLAY({})) { session.calls.push(['play']); session.playing = true }
    },
    seek(currentTime) {
      if (interceptors.SEEK({currentTime})) session.calls.push(['seek',currentTime])
    },
    stop() { session.calls.push(['stop']); session.playing = false },
    getCurrentTimeSec: () => 12,
    getDurationSec: () => 60,
    getPlayerState: () => session.playing ? 'PLAYING' : 'PAUSED'
  }
  const receiver = {
    getPlayerManager: () => player,
    addCustomMessageListener(name, fn) { handlers[name] = fn },
    addEventListener(name, fn) { events[name] = fn },
    sendCustomMessage(name, senderId, data) {
      session.sent.push({name,senderId,data})
      if (data.type === 'request') session.pending.push({name,senderId,data})
    },
    start(options) {
      if (!(options.mediaElement instanceof HTMLAudioElement)) throw Error('No CAF audio element')
      session.starts++
    }
  }
  session.remote = (type,fields = {}) => interceptors[type](fields) === null
  session.from = (senderId, data) => handlers['urn:x-cast:org.flippercast.v1']({senderId, data})
  session.disconnect = senderId => events.disconnect({senderId})
  window.cast = { framework: {
    CastReceiverContext: { getInstance: () => receiver },
    CastReceiverOptions: class {},
    system: { EventType: { SENDER_DISCONNECTED:'disconnect' } },
    events: { EventType: { MEDIA_FINISHED:'finished' } },
    messages: {
      Command: {QUEUE_NEXT:64,QUEUE_PREV:128},
      LoadRequestData: class {}, MediaInformation: class {}, StreamType:{BUFFERED:'BUFFERED'},
      MessageType: Object.fromEntries(['PLAY','PAUSE','SEEK','LOAD','QUEUE_NEXT','QUEUE_PREV','QUEUE_UPDATE'].map(k => [k,k]))
    }
  }}
}

export async function stagedSite(t) {
  let site = process.env.FLIPPERCAST_TEST_SITE
  if (!site) {
    const scratch = mkdtempSync(join(tmpdir(), 'cast-session-'))
    t.after(() => rmSync(scratch, {recursive:true,force:true}))
    site = join(scratch, 'site')
    await stage(site)
  }
  return site
}

export async function connect(t) {
  const site = await stagedSite(t)
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL})
  t.after(() => browser.close())
  const page = await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  page.setDefaultTimeout(5000)
  const errors = []
  t.after(() => assert.deepEqual(errors, []))
  page.on('pageerror', e => errors.push(e.message))
  page.on('websocket', socket => errors.push(socket.url()))
  await page.context().route('**/*', route => {
    const url = route.request().url()
    if (url === framework) return route.fulfill({contentType:'text/javascript',body:'(' + fakeCAF + ')()'})
    const file = url.slice(origin.length).split('?')[0] || 'index.html'
    if (url.startsWith(origin) && /^(tv\/)?[\w-]+\.(?:html|css|m?js|png)$/.test(file))
      return route.fulfill({path:join(site,file)})
    errors.push('Unexpected request ' + url)
    return route.abort()
  })
  await page.goto(origin)
  await page.waitForFunction(() => window.session?.starts === 1)
  await page.locator('iframe').waitFor()
  const tv = page.frameLocator('iframe')
  const send = (data, sender = 'bridge') =>
    page.evaluate(([id,msg]) => session.from(id,{v:1,...msg}), [sender,data])
  const press = async (keys, sender) => {
    for (const key of keys.split(' ')) await send({type:'input',key},sender)
  }
  const request = async (action, command, sender = 'bridge') => {
    await page.waitForFunction(() => session.pending.length > 0)
    const message = await page.evaluate(() => session.pending.shift())
    assert.equal(message.data.action,action)
    assert.equal(message.data.command,command)
    assert.equal(message.senderId,sender)
    assert.equal(message.name,'urn:x-cast:org.flippercast.v1')
    return message.data
  }
  async function joinSession(sender = 'bridge', hashes = []) {
    await send({type:'hello'},sender)
    await send({type:'capabilities',capabilities:{
      schemaVersion:'1.0.0',sdk:'1.0.0',runtime:'1.0.0',mode:'hybrid',
      board:'esp32-s2', permissions:['signal.wifi','signal.subghz','controller.input','player.sd']
    }},sender)
    const list = await request('library','list',sender)
    assert.equal(list.page,0)
    await send({type:'library',status:'page',page:0,more:false,hashes},sender)
  }
  await joinSession()
  return {page,tv,press,request,send,joinSession}
}
