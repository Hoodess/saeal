import {view,expiry,validDate,valid,change} from '../shared.js'
const createSQL=`INSERT INTO rooms(id,body,day,creator)
SELECT ?,?,?,? WHERE (SELECT active FROM totals WHERE id=1)<20000
AND coalesce((SELECT n FROM daily WHERE day=?),0)<1000
AND (SELECT count(*) FROM rooms WHERE day=? AND creator=?)<5`
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const fail=(message,status=400)=>reply({message},status)
const hex=v=>Array.from(new Uint8Array(v),n=>n.toString(16).padStart(2,'0')).join('')
async function handle(req,env){
 if(new URL(req.url).pathname!='/api/room')return new Response(null,{status:404})
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>12000)return fail('잘못된 요청이에요.')
 const body=await req.json(),{id,key,action,title,count,year,token,website}=body
 const now=Date.now(),date=new Date(now+32400000),day=Math.floor(date.getTime()/86400000)
 const today=date.toISOString().slice(0,10),base=date.getUTCFullYear()+(today.endsWith('-01-01')?0:1)
 if(action==='year')return reply({base,today,sitekey:env.SITE_KEY})
 const db=env.DB
 if(action==='create'){
  if(website)return fail('자동 입력을 끄고 다시 시도해 주세요.')
  if(!valid(title,24)||!Number.isInteger(count)||count<2||count>15)return fail('캡슐 이름과 인원을 확인해 주세요.')
  const openDate=body.openDate===undefined&&[base,base+1].includes(year)?year+'-01-01':body.openDate
  if(!validDate(openDate,today))return fail('오늘 또는 이후 날짜를 선택해 주세요. 한국 시간 기준이에요.')
  const ip=req.headers.get('CF-Connecting-IP')
  if(!ip||!env.TURNSTILE_SECRET||!valid(token,2048))return fail('자동 입력 방지 확인이 필요해요.',403)
  const result=await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token,remoteip:ip})})).json()
  if(!result.success||result.action!=='create'||result.hostname!==new URL(req.url).hostname)return fail('자동 입력 방지 확인을 다시 해주세요.',403)
  const creator=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.TURNSTILE_SECRET+'|'+day+'|'+ip)))
  const roomId=hex(crypto.getRandomValues(new Uint8Array(18)))
  const insert=await db.prepare(createSQL).bind(roomId,JSON.stringify({title:title.trim(),openDate,year:Number(openDate.slice(0,4)),count,members:[]}),day,creator,day,day,creator).run()
  if(!insert.meta.changes)return fail('생성 한도에 도달했어요. 한 IP에서 하루 5개까지 만들 수 있어요.',429)
  return reply({id:roomId})
 }
 if(!['read','seal','approve','open'].includes(action)||typeof id!=='string'||!/^[a-f0-9]{36}$/.test(id)||typeof key!=='string'||!/^[a-f0-9]{32}$/.test(key))return fail('링크를 확인해 주세요.')
 for(let i=0;i<16;i++){
  const row=await db.prepare('SELECT body,version FROM rooms WHERE id=? AND (expires IS NULL OR expires>?)').bind(id,Date.now()).first()
  if(!row)return fail('캡슐이 없거나 보관 기간이 끝났어요.',404)
  const room=JSON.parse(row.body)
  const result=change(room,body)
  if(result===false)return reply(view(room,key,Date.now(),action))
  if(result!==true)return fail(result,409)
  const saved=await db.prepare('UPDATE rooms SET body=?,version=version+1,expires=? WHERE id=? AND version=?').bind(JSON.stringify(room),expiry(room),id,row.version).run()
  if(saved.meta.changes)return reply(view(room,key,Date.now(),action))
 }
 return fail('요청이 몰렸어요. 다시 눌러 주세요.',409)
}
export default {
 async fetch(req,env){try{return await handle(req,env)}catch{return fail('잠시 후 다시 시도해 주세요.',503)}},
 async scheduled(event,env){
  await env.DB.prepare('DELETE FROM rooms WHERE rowid IN (SELECT rowid FROM rooms WHERE expires<=? LIMIT 200)').bind(Date.now()).run()
 }
}
