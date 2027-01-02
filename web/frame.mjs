import { Channel, ns, atom, mediaURL, sdRequest } from './channel.mjs'
// Google Cast entry point. Keep the hybrid wire ID for deployed senders.
const tv = document.querySelector('iframe')
const status = document.querySelector('#status')
const eventLine = document.querySelector('#event')
let receiver,
  ready = false
function send(namespace, id, data) {
  if (receiver && id) receiver.sendCustomMessage(namespace, id, data)
}
let pendingCapabilities
let media,
  player,
  active = false
function stopAudio() {
  if (active) {
    active = false
    player.stop()
  }
}
function streamFailed() {
  if (!active) return
  active = false
  deliver({ v: 1, type: 'player', id: 'sd', error: 'LAN stream unavailable' })
}
function playback(command, position) {
  if (!player) return
  if (command === 'stop') {
    media = null
    return stopAudio()
  }
  if (command === 'pause' && active) return player.pause()
  if (command === 'seek' && active && Number.isFinite(position) && position >= 0)
    return player.seek(position)
  if (command !== 'play' || !media) return
  if (active) return player.play()
  if (Date.now() >= media.expires)
    return deliver({ v: 1, type: 'player', id: 'sd', error: 'Select the track again' })
  const messages = cast.framework.messages
  const request = new messages.LoadRequestData()
  request.media = new messages.MediaInformation()
  request.media.contentId = media.url
  request.media.contentType = 'audio/mpeg'
  request.media.streamType = messages.StreamType.BUFFERED
  request.autoplay = true
  const selected = media
  active = true
  try {
    player.load(request).catch(() => {
      if (media === selected) streamFailed()
    })
  } catch {
    streamFailed()
  }
}
function deliver(data) {
  if (!ready && data.type === 'capabilities') pendingCapabilities = data
  if (data.type === 'media') {
    // Keep the short-lived LAN URL here. The renderer only sees an opaque track ID.
    if (!mediaURL(data.url)) return
    stopAudio()
    media = { url: data.url, expires: Date.now() + 120000 }
    data = { v: 1, type: 'tracks', tracks: [{ id: 'sd', title: 'Selected SD track' }] }
  }
  if (ready) tv.contentWindow.postMessage(data, location.origin)
  else
    eventLine.textContent =
      'Received ' + data.type + (data.type === 'input' ? ' · ' + data.key : '')
}
const channel = new Channel(deliver, send)
addEventListener('message', (e) => {
  // Only the embedded renderer may request playback or reply to a Cast sender.
  if (e.source !== tv.contentWindow || e.origin !== location.origin || e.data?.v !== 1) return
  if (e.data.type === 'ready') {
    ready = true
    tv.hidden = false
    tv.focus()
    if (pendingCapabilities) deliver(pendingCapabilities)
    pendingCapabilities = null
  }
  if (e.data.type === 'request' && ['music','library'].includes(e.data.action)) {
    if (!sdRequest(e.data) || channel.namespace !== ns || !channel.owner) return
    if (e.data.action === 'music' && e.data.command !== 'list') {
      media = null
      stopAudio()
    }
    return send(ns, channel.owner, e.data)
  }
  if (e.data.type === 'request' && e.data.action === 'player' && e.data.id === 'sd' && media) {
    playback(e.data.command, e.data.position)
    return
  }
  if (
    channel.namespace === ns &&
    ['request', 'ready', 'state'].includes(e.data.type) &&
    JSON.stringify(e.data).length < 2048
  )
    send(ns, channel.owner, e.data)
})
tv.src = 'tv/index.html?mode=hybrid'
const script = document.createElement('script')
// Google supplies CAF at runtime. Never pass a package URL to the script loader.
script.src = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js'
script.onerror = () => {
  status.textContent = 'Cast framework unavailable. Check the Chromecast internet connection.'
}
script.onload = () => {
  const caf = cast.framework
  receiver = caf.CastReceiverContext.getInstance()
  for (const name of [ns, atom])
    receiver.addCustomMessageListener(name, (e) => channel.receive(name, e.senderId, e.data))
  receiver.addEventListener(caf.system.EventType.SENDER_DISCONNECTED, (e) => {
    if (channel.owner === e.senderId) {
      pendingCapabilities = media = null
      stopAudio()
      deliver({ v: 1, type: 'disconnected' })
    }
    channel.disconnect(e.senderId)
  })
  player = receiver.getPlayerManager()
  // Do not admit unrelated media LOADs to the registered receiver.
  player.setMessageInterceptor(caf.messages.MessageType.LOAD, (request) =>
    active && media && request.media?.contentId === media.url ? request : null,
  )
  player.addEventListener(caf.events.EventType.MEDIA_FINISHED, () => {
    if (!active) return
    active = false
    deliver({ v: 1, type: 'player', id: 'sd', ended: true })
  })
  setInterval(() => {
    if (active)
      deliver({
        v: 1,
        type: 'player',
        id: 'sd',
        position: player.getCurrentTimeSec(),
        duration: player.getDurationSec(),
        playing: player.getPlayerState() === 'PLAYING',
      })
  }, 1000)
  // CAF exposes QUEUE_NEXT/PREV constants, but registering interceptors for
  // those names throws before start(). Queue skips arrive as QUEUE_UPDATE.
  for (const key of ['PLAY', 'PAUSE']) {
    player.setMessageInterceptor(caf.messages.MessageType[key], (request) => {
      // PlayerManager.play() and pause() also use these interceptors. Routing
      // an active command back through the iframe would create a feedback loop.
      if (active) return request
      deliver({ v: 1, type: 'input', key: key.toLowerCase() })
      return null
    })
  }
  player.setMessageInterceptor(caf.messages.MessageType.QUEUE_UPDATE, (request) => {
    if (request.jump !== 1 && request.jump !== -1) return request
    deliver({ v: 1, type: 'input', key: request.jump === 1 ? 'next' : 'previous' })
    return null
  })
  const options = new caf.CastReceiverOptions()
  // The renderer lives in a sandboxed iframe. Only this top-level media
  // element can receive the short-lived URL from the owned Cast sender.
  options.mediaElement = document.querySelector('audio.castMediaElement')
  options.mediaElement.addEventListener('error', () => {
    if (media && options.mediaElement.currentSrc === media.url) streamFailed()
  })
  options.disableIdleTimeout = false
  receiver.start(options)
  status.textContent =
    'Waiting for input. Use Flipper controls if the TV does not forward directional keys.'
}
document.head.append(script)
