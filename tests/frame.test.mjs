import test from 'node:test'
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
  const player = {
    addEventListener() {},
    setMessageInterceptor(type, handler) {
      if (!['PLAY', 'PAUSE', 'QUEUE_UPDATE', 'LOAD'].includes(type)) {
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
    start() { starts++ },
  }
  const types = ['PLAY', 'PAUSE', 'LOAD', 'QUEUE_NEXT', 'QUEUE_PREV', 'QUEUE_UPDATE']
  const globals = {
    location: { origin },
    document: {
      querySelector: (selector) => selector === 'iframe' ? tv : {},
      createElement: () => ({}),
      head: { append(script) { frameworkScript = script } },
    },
    addEventListener: (type, handler) => listeners.set(type, handler),
    setInterval: () => {},
    cast: { framework: {
      CastReceiverContext: { getInstance: () => receiver },
      CastReceiverOptions: class {},
      messages: { MessageType: Object.fromEntries(types.map(type => [type, type])) },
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
  disconnect({senderId:'bridge'})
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
