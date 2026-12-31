import {createHmac,randomBytes} from 'node:crypto'
import {get,put,BlobPreconditionFailedError} from '@vercel/blob'
const options={access:'private',addRandomSuffix:false}
const sign=s=>createHmac('sha256',process.env.CRON_SECRET).update(s).digest('hex')
const ip=req=>String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'unknown').split(',')[0].trim()
export function ticket(req){
 const nonce=Date.now()+'.'+randomBytes(12).toString('hex')
 return nonce+'.'+sign(ip(req)+'|'+nonce)
}
export async function reserve(req){
 const {ticket:t,website}=req.body
 if(website||typeof t!=='string'||!/^\d{13}\.[0-9a-f]{24}\.[0-9a-f]{64}$/.test(t))return '새로고침 후 다시 시도해 주세요.'
 const [ts,nonce,sig]=t.split('.'),now=Date.now()
 if(now-ts<600||now-ts>3600000||sig!==sign(ip(req)+'|'+ts+'.'+nonce))return '잠시 후 다시 시도해 주세요.'
 const day=Math.floor((now+32400000)/86400000),who=sign(day+'|'+ip(req))
 const path='control/reservations.json'
 for(let i=0;i<5;i++){
  const data=await get(path,{access:'private',useCache:false})
  const rows=data?(await new Response(data.stream).json()).filter(r=>now-r.time<30*86400000):[]
  if(rows.some(r=>r.nonce===nonce))return '이미 처리한 요청이에요.'
  if(rows.filter(r=>r.who===who).length>=5)return '한 IP에서 하루 5개까지 만들 수 있어요.'
  if(rows.reduce((n,r)=>n+r.cost,0)+req.body.count+3>1350)return '지금은 새 캡슐 생성이 마감됐어요. 기존 캡슐은 계속 사용할 수 있어요.'
  rows.push({time:now,who,nonce,cost:req.body.count+3})
  try{
   await put(path,JSON.stringify(rows),{...options,...(data?{ifMatch:data.blob.etag}:{allowOverwrite:false})})
   return null
  }catch(e){if(data&&!(e instanceof BlobPreconditionFailedError))throw e}
 }
 return '생성 요청이 많아요. 다시 시도해 주세요.'
}
