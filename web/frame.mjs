import {Channel,ns,atom} from './channel.mjs'
const tv = document.querySelector('iframe')
const status = document.querySelector('#status')
const eventLine = document.querySelector('#event')
let receiver, ready = false
function send(namespace,id,data) {
  if (receiver && id) receiver.sendCustomMessage(namespace,id,data)
}
function deliver(data) {
  if (ready) tv.contentWindow.postMessage(data,location.origin)
  else eventLine.textContent = 'Received ' + data.type + (data.type === 'input' ? ' · '+data.key : '')
}
const channel = new Channel(deliver,send)
addEventListener('message', e => {
  if (e.source !== tv.contentWindow || e.origin !== location.origin || e.data?.v !== 1) return
  if (e.data.type === 'ready') {
    ready = true
    tv.hidden = false
    tv.focus()
  }
  if (channel.namespace === ns && ['request','ready','state'].includes(e.data.type) &&
      JSON.stringify(e.data).length < 2048) send(ns,channel.owner,e.data)
})
tv.src = 'tv/index.html?mode=hybrid'
const script = document.createElement('script')
script.src = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js'
script.onerror = () => { status.textContent = 'Cast framework unavailable. Hybrid requires network access.' }
script.onload = () => {
  const caf = cast.framework
  receiver = caf.CastReceiverContext.getInstance()
  for (const name of [ns,atom]) receiver.addCustomMessageListener(name,e=>channel.receive(name,e.senderId,e.data))
  receiver.addEventListener(caf.system.EventType.SENDER_DISCONNECTED,e=>channel.disconnect(e.senderId))
  const player = receiver.getPlayerManager()
  for (const key of ['PLAY','PAUSE','QUEUE_NEXT','QUEUE_PREV']) {
    const type = caf.messages.MessageType[key]
    if (type) player.setMessageInterceptor(type,()=>{
      deliver({v:1,type:'input',key:({QUEUE_NEXT:'next',QUEUE_PREV:'previous'})[key] || key.toLowerCase()})
      return null
    })
  }
  const options = new caf.CastReceiverOptions()
  options.disableIdleTimeout = true
  receiver.start(options)
  status.textContent = 'Waiting for input. Use Flipper controls if the TV does not forward directional keys.'
}
document.head.append(script)
