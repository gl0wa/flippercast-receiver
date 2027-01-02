export const ns = 'urn:x-cast:org.flippercast.v1'
export const atom = 'urn:x-cast:org.atomcast.controller'
const keys = new Set('up down left right ok back play pause playpause next previous'.split(' '))
const encoder = new TextEncoder()
const uint16 = n => Number.isInteger(n) && n >= 0 && n <= 65535
const token = n => uint16(n) && n !== 0
const hash = h => typeof h === 'string' && /^[a-f0-9]{64}$/.test(h)
const bounded = data => encoder.encode(JSON.stringify(data)).length <= 500

// Match the bridge's UART limits. No file paths or URLs in requests.
export function sdRequest(data) {
  if (data?.v !== 1 || data.type !== 'request' || !bounded(data)) return false
  const size = Object.keys(data).length
  const list = data.command === 'list' && uint16(data.page)
  if (data.action === 'library')
    return size === 5 && (list || (['save','remove'].includes(data.command) && hash(data.sha256)))
  if (data.action !== 'music' || !token(data.seq)) return false
  if (data.command === 'close') return size === 5
  return size === 6 && (list || (data.command === 'play' && token(data.id)))
}

function track(item) {
  return item != null && Object.keys(item).length === 2 && token(item.id) &&
    typeof item.title === 'string' && item.title.length > 0 && encoder.encode(item.title).length <= 64 &&
    !/["\\/\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u206f\ud800-\udfff]/u.test(item.title)
}
function sdReply(data) {
  if (!bounded(data)) return false
  const size = Object.keys(data).length
  const page = data.status === 'page'
  if (page && (!uint16(data.page) || typeof data.more !== 'boolean')) return false
  if (data.type === 'library') {
    if (!page) return size === 4 && ['saved','removed','error'].includes(data.status) && hash(data.sha256)
    return size === 6 && Array.isArray(data.hashes) && data.hashes.length <= 5 && data.hashes.every(hash)
  }
  if (!token(data.seq)) return false
  if (!page) return size === 4 && ['waiting','denied','busy','missing','error','playing','closed','unsupported'].includes(data.status)
  return size === 7 && Array.isArray(data.items) && data.items.length <= 4 && data.items.every(track)
}

export class Channel {
  constructor(deliver, reply, clock = Date.now) {
    Object.assign(this, { deliver, reply, clock })
  }
  disconnect(id) {
    if (this.owner !== id) return
    this.buffer = this.owner = this.direction = null
    this.buttons = 0
    for (const player of [1, 2])
      this.deliver({ v: 1, type: 'pad', player, connected: false, axes: [0, 0, 0, 0], buttons: 0 })
  }
  async receive(namespace, id, data) {
    // The first accepted sender owns input until disconnect. This ID cannot prove publisher identity.
    if (!id || (this.owner && this.owner !== id)) return
    if (typeof data === 'string') {
      if (data.length > 4096) return
      try {
        data = JSON.parse(data)
      } catch {
        return
      }
    }
    if (!data || encoder.encode(JSON.stringify(data)).length > 4096) return
    // Convert held AtomCast controls to navigation edges so a single press selects once.
    if (namespace === atom) {
      const valid = (a) =>
        Array.isArray(a) &&
        a.length === 7 &&
        a.slice(0, 6).every(Number.isFinite) &&
        [0, 1, true, false].includes(a[6])
      if (!valid(data.pad)) return
      this.owner = id
      this.namespace = atom
      for (const [i, a] of [data.pad, data.pad2].entries()) {
        if (valid(a))
          this.deliver({
            v: 1,
            type: 'pad',
            player: i + 1,
            axes: a.slice(0, 4),
            buttons: a[4],
            connected: !!a[6],
          })
      }
      const [x, y, , , mask, , live] = data.pad
      const dir = !live
        ? null
        : Math.abs(x) > 550
          ? x > 0
            ? 'right'
            : 'left'
          : Math.abs(y) > 550
            ? y > 0
              ? 'down'
              : 'up'
            : null
      const press = live ? mask & ~this.buttons : 0
      const key = press & 1 ? 'ok' : press & 2 ? 'back' : null
      // Only menus need a direction edge. In games the numbered pad sample owns movement.
      if (!key && dir && dir !== this.direction) this.deliver({ v: 1, type: 'padFocus', key: dir })
      this.buttons = live ? mask : 0
      this.direction = dir
      if (key) this.deliver({ v: 1, type: 'input', key })
      return
    }
    if (namespace !== ns || data.v !== 1) return
    const t = data.type
    // Replies and stream capabilities cannot establish a new session.
    if (t === 'music' || t === 'library') {
      if (this.owner === id && this.namespace === ns && sdReply(data)) this.deliver(data)
      return
    }
    if (t === 'media' && (this.owner !== id || this.namespace !== ns || !mediaURL(data.url))) return
    if (t === 'input' && !keys.has(data.key)) return
    if (
      ![
        'input',
        'signal',
        'pad',
        'status',
        'media',
        'tracks',
        'player',
        'capabilities',
        'begin',
        'chunk',
        'end',
        'abort',
        'hello',
      ].includes(t)
    )
      return
    if (!this.owner && ['abort', 'chunk', 'end'].includes(t)) return
    this.owner = id
    this.namespace = ns
    const reply = (type, extra = {}) => this.reply(ns, id, { v: 1, type, ...extra })
    if (t === 'hello') return reply('ready', { maxBytes: 4096 })
    if (t === 'abort') {
      this.buffer = null
      return
    }
    const fail = () => {
      this.buffer = null
      reply('error', { code: 'transfer' })
    }
    if (t === 'begin') {
      if (
        data.kind !== 'package' ||
        !Number.isInteger(data.size) ||
        data.size < 1 ||
        data.size > 16384 ||
        typeof data.sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(data.sha256)
      )
        return fail()
      this.buffer = {
        bytes: new Uint8Array(data.size),
        offset: 0,
        hash: data.sha256,
        until: this.clock() + 30000,
      }
      return reply('ack', { offset: 0 })
    }
    if (t !== 'chunk' && t !== 'end') return this.deliver(data)
    const b = this.buffer
    if (!b || this.clock() >= b.until) return fail()
    if (t === 'chunk') {
      if (data.offset !== b.offset || typeof data.data !== 'string' || data.data.length > 400)
        return fail()
      let raw
      try {
        raw = atob(data.data)
      } catch {
        return fail()
      }
      if (!raw.length || b.offset + raw.length > b.bytes.length) return fail()
      for (const c of raw) b.bytes[b.offset++] = c.charCodeAt(0)
      return reply('ack', { offset: b.offset })
    }
    if (b.offset !== b.bytes.length) return fail()
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', b.bytes))
    if (this.buffer !== b || this.owner !== id) return
    if (Array.from(digest, (x) => x.toString(16).padStart(2, '0')).join('') !== b.hash)
      return fail()
    this.buffer = null
    try {
      const raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b.bytes)
      const pkg = JSON.parse(raw)
      this.deliver({ v: 1, type: 'package', raw, package: pkg })
      reply('done')
    } catch {
      fail()
    }
  }
}

// No hostnames, userinfo, escape sequences, alternate ports or path traversal.
export function mediaURL(value) {
  if (typeof value !== 'string' || value.length > 80) return false
  const match = /^http:\/\/(\d{1,3}(?:\.\d{1,3}){3}):8788\/media\/[a-f0-9]{32}$/.exec(value)
  if (!match) return false
  const parts = match[1].split('.').map(Number)
  const [a, b, , d] = parts
  return (
    parts.join('.') === match[1] &&
    parts.every((n) => n < 256) &&
    d > 0 &&
    d < 255 &&
    (a === 10 || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168))
  )
}
