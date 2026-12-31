import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './worker.js'
import {expiry,view} from '../shared.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
const env={TURNSTILE_SECRET:'test',SITE_KEY:'test',DB:{prepare(sql){
 const stmt=db.prepare(sql)
 return {bind(...args){return {run:async()=>({meta:stmt.run(...args)}),first:async()=>stmt.get(...args)}}}
}}}
global.fetch=async()=>Response.json({success:true,hostname:'localhost',action:'create'})
const send=(body,ip='127.0.0.1')=>worker.fetch(new Request('http://localhost/api/room',{method:'POST',headers:{'content-type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify(body)}),env)
const {base,today}=await (await send({action:'year'})).json()
const create={action:'create',title:'test',openDate:(base+1)+'-06-17',count:2,token:'test'}
for(const openDate of ['2000-01-01','2099-02-29','2099-04-31','2099-13-01',null,'']){
 assert.equal((await send({...create,openDate})).status,400)
}
assert.equal((await send({...create,openDate:today},'127.0.0.2')).status,200)
assert.equal((await send({...create,token:''})).status,403)
assert.equal((await send({...create,count:16})).status,400)
const {id}=await (await send(create)).json()
assert.ok(id)
for(let i=1;i<5;i++)assert.equal((await send(create)).status,200)
assert.equal((await send(create)).status,429)
const key='a'.repeat(32)
const responses=await Promise.all(['a','b'].map(name=>send({id,action:'seal',name,key:name.repeat(32),goals:['a','b','c','d']})))
for(const r of responses)assert.equal(r.status,200)
const result=await (await send({action:'read',id,key})).json()
assert.equal(result.members.length,2)
assert.equal(result.members[0].goals,undefined)
const room=JSON.parse(db.prepare('SELECT body FROM rooms WHERE id=?').get(id).body)
const open=Date.UTC(base+1,5,17)-32400000
assert.equal(result.openDate,create.openDate)
assert(!view(room,key,open-1).open)
assert(!view({...room,members:[]},key,open).open)
const legacy={...room,openDate:undefined}
assert.equal(view(legacy,key).openDate,(base+1)+'-01-01')
assert(!view(legacy,key,Date.UTC(base+1,0,1)-32400000).open)
assert.equal(expiry(room),null)
assert(!view(room,key,open).open)
assert.equal((await send({action:'approve',id,key})).status,409)
const clock=Date.now
try{
 Date.now=()=>open
 const vote=k=>send({action:'approve',id,key:k})
 const other='b'.repeat(32)
 assert.equal((await vote('c'.repeat(32))).status,409)
 for(let i=0;i<2;i++){
  const state=await (await vote(key)).json()
  assert(state.ready&&!state.open)
  assert.deepEqual(state.members.map(m=>m.approved),[true,false])
  assert(state.members.every(m=>!('goals'in m)&&!('key'in m)))
 }
 Date.now=()=>open+120000
 assert.equal((await send({action:'open',id,key})).status,409)
 const last=await (await vote(other)).json()
 assert(last.canOpen&&!last.open&&last.members.every(m=>!('goals' in m)))
 assert.equal(db.prepare('SELECT expires FROM rooms WHERE id=?').get(id).expires,null)
 Date.now=()=>open+220000
 const revealed=await (await send({action:'open',key,id})).json()
 assert(revealed.open&&revealed.members.every(m=>m.goals.length===4))
 const nextRead=await (await send({action:'read',key:other,id})).json()
 assert(nextRead.canOpen&&!nextRead.open&&!nextRead.members[0].goals)
 Date.now=()=>open+350000
 assert(!(await (await vote(other)).json()).open)
 assert((await (await send({action:'open',key:other,id})).json()).open)
 assert.equal(db.prepare('SELECT expires FROM rooms WHERE id=?').get(id).expires,Date.UTC(base+2,5,17)-32400000+220000)
}finally{Date.now=clock}
const next=await (await send({...create,openDate:today},'127.0.0.3')).json()
const act=(action,name)=>send({id:next.id,action,name,key:name.repeat(32),goals:['1','2','3','4'],approved:true})
await act('seal','a')
assert.equal((await act('approve','a')).status,409)
assert(!(await (await act('seal','b')).json()).open)
const votes=await Promise.all(['a','b'].map(n=>act('approve',n).then(r=>r.json())))
assert.equal(votes.filter(v=>v.canOpen).length,1)
assert(votes.every(v=>!v.open))
assert((await (await act('read','a')).json()).canOpen)
const reveals=await Promise.all(['a','b'].map(n=>act('open',n).then(r=>r.json())))
assert(reveals.every(v=>v.open))
db.exec("UPDATE totals SET active=20000")
assert.equal((await send(create,'10.0.0.2')).status,429)
assert.equal((await send({action:'read',id,key})).status,200)
db.prepare('UPDATE rooms SET expires=1 WHERE id=?').run(id)
await worker.scheduled({},env)
assert.equal((await send({action:'read',id,key})).status,404)
for(const complete of [false,true]){
 for(const due of [false,true]){
  const state=view({...room,members:room.members.slice(0,complete?2:1)},key,due?open:open-1)
  assert.equal(state.dateReached,due)
  assert.equal(state.ready,due&&complete)
  assert.equal(state.open,false)
  for(const member of state.members)assert.equal('goals' in member,false)
 }
}
console.log('OK')

// Exercise the real worker and SQL adapter at KST midnight under contention.
const midnight=Date.parse('2032-02-29T00:00:00+09:00')
try{
 Date.now=()=>midnight-1
 db.exec('UPDATE totals SET active=(SELECT COUNT(*) FROM rooms)')
 for(const count of [2,15]){
  const {id}=await (await send({...create,count,openDate:'2032-02-29'},'group-'+count)).json()
  assert.ok(id)
  const keys=Array.from({length:count},(_,i)=>i.toString(16).padStart(32,'0'))
  const request=(action,key,name=key.slice(-2))=>send({id,action,key,name,goals:Array(4).fill('private goal')})
  const closed=async response=>{
   const state=await response.json()
   assert(!state.open)
   assert(!JSON.stringify(state).includes('private goal'))
   assert(!state.members?.some(m=>'key' in m||'goals' in m))
   return state
  }
  const blocked=async promise=>{
   const r=await promise
   assert.equal(r.status,409)
   await closed(r)
  }
  const sealed=await Promise.all(keys.map(k=>request('seal',k)))
  for(const r of sealed){assert.equal(r.status,200);await closed(r)}
  await blocked(request('seal',keys[0],'other name'))
  await blocked(request('approve',keys[0]))
  await blocked(request('open',keys[0]))
  const before=await closed(await request('read',keys[0]))
  assert.equal(before.opensInMs,1)
  assert.equal(before.ready,false)
  Date.now=()=>midnight
  const votes=await Promise.all(keys.slice(1).map(k=>request('approve',k)))
  for(const r of votes){assert.equal(r.status,200);assert(!(await closed(r)).canOpen)}
  await blocked(request('open',keys[0]))
  const last=await closed(await request('approve',keys[0]))
  assert(last.canOpen)
  assert.equal(last.opensInMs,0)
  const opened=await Promise.all(keys.map(k=>request('open',k)))
  for(const r of opened){
   assert.equal(r.status,200)
   const state=await r.json()
   assert(state.open&&state.members.length===count&&state.members.every(m=>m.goals.length===4&&!('key' in m)))
  }
  await closed(await request('read',keys[0]))
  const end=db.prepare('SELECT expires FROM rooms WHERE id=?').get(id).expires
  assert.equal(end,Date.parse('2033-03-01T00:00:00+09:00'))
  Date.now=()=>end-1
  assert((await (await request('open',keys[0])).json()).open)
  Date.now=()=>end
  assert.equal((await request('open',keys[0])).status,404)
  Date.now=()=>midnight-1
 }
}finally{Date.now=clock}
console.log('KST boundary, concurrent groups, explicit reveal and expiry OK')
