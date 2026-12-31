import {get,put,BlobPreconditionFailedError} from '@vercel/blob'
const access='private'
import {view,change,expiry} from '../shared.js'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(message,status=400)=>res.status(status).json({message})
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return fail('잘못된 요청이에요.')
 try{
 const {action,id,title,year,count,key,name,goals}=req.body||{}
 const date=new Date(Date.now()+32400000)
 const base=date.getUTCFullYear()+(date.getUTCMonth()===0?0:1)
 if(action==='year')return res.json({base})
 if(action==='create')return fail('새 캡슐은 새 주소에서 만들 수 있어요. 홈을 다시 열어주세요.',410)
 if(!['read','seal','approve','open'].includes(action)||typeof id!=='string'||!/^[a-f0-9]{36}$/.test(id)||typeof key!=='string'||!/^[a-f0-9]{32}$/.test(key))return fail('초대 링크를 확인해 주세요.')
 const path='rooms/'+id+'.json'
 for(let i=0;i<16;i++){
  const data=await get(path,{access,useCache:false})
  if(!data)return fail('캡슐을 찾지 못했어요.',404)
  const room=await new Response(data.stream).json()
  if(expiry(room)&&expiry(room)<=Date.now())return fail('보관 기간이 끝났어요.',404)
  const result=change(room,req.body)
  if(result===false)return res.json(view(room,key,Date.now(),action))
  if(result!==true)return fail(result,409)
  if(expiry(room)){
   const day=Math.ceil(expiry(room)/86400000)
   await put('expiry/'+day+'/'+id+'.json','{}',{access,addRandomSuffix:false,allowOverwrite:true})
  }
  try{
   await put(path,JSON.stringify(room),{access,addRandomSuffix:false,ifMatch:data.blob.etag})
   return res.json(view(room,key,Date.now(),action))
  }catch(e){if(!(e instanceof BlobPreconditionFailedError))throw e}
 }
 return fail('요청이 몰렸어요. 다시 눌러 주세요.',409)
 }catch(e){console.error(e.name,e.status);return fail('저장소 연결이 어려워요. 잠시 후 다시 시도해 주세요.',503)}
}
