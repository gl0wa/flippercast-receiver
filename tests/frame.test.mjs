import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// CAF defines NEXT/PREV as messages, but only accepts QUEUE_UPDATE for
// interceptors. A throw during setup prevents the receiver from starting.
// https://developers.google.com/cast/docs/reference/web_receiver/cast.framework.messages
test('hybrid startup reaches CAF start and maps queue jumps to TV keys', async (t) => {
  const handlers = new Map()
  const listeners = new Map()
  const keys = [], messages = [], sent = [], custom = {}
  let disconnect
  let frameworkScript, starts = 0
  const origin = 'https://receiver.invalid'
  const tv = {
    hidden: true,
    focus() {},
    contentWindow: {
      postMessage(message, target) {
        assert.equal(target, origin)
        messages.push(message)
        if (message.type !== 'input') return
        keys.push(message.key)
      },
    },
  }
  const html = readFileSync(new URL('../web/index.html',import.meta.url),'utf8')
  assert.match(html, /<audio class="castMediaElement" preload="none" hidden><\/audio>/)
  const audio = {addEventListener() {}}
  let loaded, stopped = 0
  const player = {
    load(request) { loaded = request; return Promise.resolve() },
    stop() { stopped++ },
    addEventListener() {},
    setMessageInterceptor(type, handler) {
      if (!['PLAY', 'PAUSE', 'SEEK', 'QUEUE_UPDATE', 'LOAD'].includes(type)) {
        throw Error('Unknown message type - ' + type)
      }
      handlers.set(type, handler)
    },
  }
  const receiver = {
    addCustomMessageListener(name,fn) { custom[name] = fn },
    sendCustomMessage(name,id,data) { sent.push({name,id,data}) },
    addEventListener(_, fn) { disconnect = fn },
    getPlayerManager: () => player,
    start(options) { assert.equal(options.mediaElement,audio); starts++ },
  }
  const types = ['PLAY', 'PAUSE', 'SEEK', 'LOAD', 'QUEUE_NEXT', 'QUEUE_PREV', 'QUEUE_UPDATE']
  const globals = {
    location: { origin },
    document: {
      querySelector: (selector) => selector === 'iframe' ? tv : selector === 'audio.castMediaElement' ? audio : {},
      createElement: () => ({}),
      head: { append(script) { frameworkScript = script } },
    },
    addEventListener: (type, handler) => listeners.set(type, handler),
    setInterval: () => {},
    cast: { framework: {
      CastReceiverContext: { getInstance: () => receiver },
      CastReceiverOptions: class {},
      messages: { LoadRequestData:class {}, MediaInformation:class {}, StreamType:{BUFFERED:'BUFFERED'}, MessageType: Object.fromEntries(types.map(type => [type, type])) },
      system: { EventType: {} },
      events: { EventType: {} },
    } },
  }
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original)
      else delete globalThis[name]
    })
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }
  await import('../web/frame.mjs')
  frameworkScript.onload()
  assert.equal(starts, 1)
  const name = 'urn:x-cast:org.flippercast.v1'
  const incoming = data => custom[name]({senderId:'bridge',data:{v:1,...data}})
  await incoming({type:'hello'})
  await incoming({type:'capabilities',capabilities:{board:'esp32-s2'}})
  assert.equal(messages.length,0)
  listeners.get('message')({ source: tv.contentWindow, origin, data: { v: 1, type: 'ready' } })
  assert.equal(tv.hidden, false)
  assert.equal(messages[0].type,'capabilities')
  const data = {v:1,type:'request',action:'music',command:'list',seq:7,page:0}
  const post = (body,source = tv.contentWindow) => listeners.get('message')({source,origin,data:body})
  post(data,{})
  post({...data,path:'forbidden'})
  post(data)
  assert.deepEqual(sent.filter(e=>e.data.type==='request'),[{name,id:'bridge',data}])
  await incoming({type:'media',url:'http://10.0.0.5:8788/media/'+'b'.repeat(32)})
  assert.equal(messages.at(-1).type,'tracks')
  assert.ok(!JSON.stringify(messages).includes('/media/'))
  post({v:1,type:'request',action:'player',command:'play',id:'sd'})
  assert.equal(loaded.media.contentType,'audio/mpeg')
  assert.equal(loaded.autoplay,true)
  for (const type of ['PAUSE','PLAY']) {
    const command = {type}
    assert.equal(handlers.get(type)(command),command)
  }
  assert.deepEqual(keys,[])
  disconnect({senderId:'bridge'})
  assert.equal(stopped,1)
  post(data)
  assert.equal(sent.filter(e=>e.data.type==='request').length,1)
  assert.ok(messages.some(e=>e.type==='disconnected'))
  assert.equal(handlers.get('PLAY')({}), null)
  assert.equal(handlers.get('PAUSE')({}), null)
  const update = handlers.get('QUEUE_UPDATE')
  for (const jump of [1, -1]) assert.equal(update({ jump }), null)
  for (const request of [{}, { jump: 0 }, { jump: 2 }, { jump: '1' }, { repeatMode: 'REPEAT_OFF' }]) {
    assert.equal(update(request), request)
  }
  assert.deepEqual(keys, ['play', 'pause', 'next', 'previous'])
  assert.equal(handlers.get('LOAD')({ media: { contentId: 'untrusted' } }), null)
})
