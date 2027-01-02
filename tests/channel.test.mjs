import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Channel,ns,atom} from '../web/channel.mjs'
function setup() {
  const events=[], replies=[]
  let now=0
  const channel=new Channel(e=>events.push(e),(_n,_i,e)=>replies.push(e),()=>now)
  return {events,replies,channel,expire:()=>now+=30000,
    put:(type,data={},id='A')=>channel.receive(ns,id,{v:1,type,...data})}
}
test('sender isolation, reconnect and invalid envelopes',async()=>{
  const {events,put,channel}=setup()
  await put('input',{key:'bad'})
  await put('input',{key:'ok',extra:'x'.repeat(4100)})
  await put('input',{key:'up'})
  await put('input',{key:'down'},'B')
  assert.deepEqual(events.map(x=>x.key),['up'])
  channel.disconnect('A')
  await put('input',{key:'down'},'B')
  assert.equal(events.at(-1).key,'down')
})
test('AtomCast edges and P2',async()=>{
  const {events,channel}=setup()
  const pad=[0,0,0,0,1,0,true]
  for(let i=0;i<2;i++) await channel.receive(atom,'A',{pad,pad2:pad})
  assert.equal(events.filter(x=>x.key==='ok').length,1)
  assert.equal(events.at(-1).player,2)
})
for(const fault of ['none','timeout','offset','digest','abort','size','disconnect']) test('bounded transfer '+fault,async()=>{
  const {events,put,expire,channel}=setup()
  const bytes=Buffer.from('{"name":"café"}')
  const sha256=createHash('sha256').update(bytes).digest('hex')
  await put('begin',{kind:'package',size:fault==='size'?16385:bytes.length,sha256:fault==='digest'?'0'.repeat(64):sha256})
  if(fault==='timeout') expire()
  if(fault==='abort') await put('abort')
  if(fault==='disconnect') channel.disconnect('A')
  await put('chunk',{offset:fault==='offset'?1:0,data:bytes.toString('base64')})
  await put('end')
  assert.equal(events.find(x=>x.type==='package')?.package.name,fault==='none'?'café':undefined)
})
import {mediaURL} from '../web/channel.mjs'
test('media capabilities reject alternate encodings and remote origins',()=>{
  const path=':8788/media/'+'a'.repeat(32)
  for(const host of ['192.168.10.2','10.1.1.9','172.31.10.9']) assert.ok(mediaURL('http://'+host+path))
  for(const host of ['10.0.0.299','10.01.1.9','127.0.0.1','172.32.0.1','localhost','10.1.1.1@example.org','169.254.169.254']) assert.ok(!mediaURL('http://'+host+path))
  assert.ok(!mediaURL('http://10.1.1.1'+path+'?other'))
})
test('AtomCast held sticks emit one menu edge and preserve Back', async () => {
  const {events, channel} = setup()
  const sample = (x, buttons = 0) => channel.receive(atom, 'A', {
    pad: [x, 0, 0, 0, buttons, 0, true],
    pad2: [-1000, 0, 0, 0, 0, 0, true],
  })
  await sample(1000)
  await sample(1000)
  await sample(1000, 2)
  await sample(0)
  await sample(1000)
  assert.deepEqual(events.filter(e => e.key).map(e => [e.type, e.key]), [
    ['padFocus', 'right'], ['input', 'back'], ['padFocus', 'right'],
  ])
  assert.equal(events.filter(e => e.type === 'pad' && e.player === 2).length, 5)
})

import {sdRequest} from '../web/channel.mjs'
test('SD messages are bounded, owner-only and cannot establish a session',async()=>{
  const {events,put,channel}=setup()
  const page={seq:1,status:'page',page:0,more:false,items:[{id:1,title:'Łódź 🎧'}]}
  const hashes=Array(5).fill('a'.repeat(64))
  const library={status:'page',page:0,more:false,hashes}
  const media={url:'http://10.1.1.1:8788/media/'+'a'.repeat(32)}
  await put('music',page)
  await put('media',media)
  await put('library',library)
  assert.equal(channel.owner,undefined)
  await put('hello')
  await put('music',page,'B')
  await put('music',{...page,seq:0})
  await put('library',{...library,hashes:[...hashes,hashes[0]]})
  await put('library',{...library,hashes:['X'.repeat(64)]})
  for(const title of ['','💡'.repeat(17),'a/b','a\\b','"','\u0080','\u202e','\ud800'])
    await put('music',{...page,items:[{id:1,title}]})
  await put('music',{...page,items:Array(5).fill(page.items[0])})
  await put('music',{...page,items:[{...page.items[0],path:'other'}]})
  await put('music',page)
  await put('media',media)
  await put('library',library)
  channel.disconnect('A')
  await put('library',library)
  assert.deepEqual(events.filter(e=>e.type!=='pad').map(e=>e.type),['music','media','library'])
})
test('renderer requests allow only opaque selectors and exact fields',()=>{
  const request = (action,command,fields) => sdRequest({v:1,type:'request',action,command,...fields})
  assert.ok(request('music','list',{seq:1,page:0}))
  assert.ok(request('music','play',{seq:65535,id:1}))
  assert.ok(request('music','close',{seq:2}))
  assert.ok(request('library','save',{sha256:'f'.repeat(64)}))
  assert.ok(request('library','list',{page:0}))
  assert.ok(!request('library','remove',{sha256:'*'}))
  assert.ok(!request('music','list',{seq:1,page:0,path:'root'}))
  for (const id of ['1',-1,0,65536,1.2]) assert.ok(!request('music','play',{seq:2,id}))
})
