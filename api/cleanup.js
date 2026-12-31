import {list,del,get} from '@vercel/blob'
import {expiry} from '../shared.js'
export default async function cleanup(req,res){
 if(!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(403).end()
 let cursor
 do{
  const result=await list({prefix:'expiry/',cursor})
  for(const b of result.blobs){
   const [,day,file]=b.pathname.split('/')
   if(+day*86400000>Date.now())continue
   const path='rooms/'+file
   const item=await get(path,{access:'private',useCache:false})
   if(item){
    const end=expiry(await new Response(item.stream).json())
    if(end&&end<=Date.now())await del(path,{ifMatch:item.blob.etag})
   }
   await del(b.pathname)
  }
  cursor=result.cursor
 }while(cursor)
 return res.json({ok:true})
}
