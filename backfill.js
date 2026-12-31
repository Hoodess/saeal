import {get,list,put} from '@vercel/blob'
import {expiry} from './shared.js'
let cursor,n=0,full=0
do{
 const page=await list({prefix:'rooms/',cursor})
 for(const item of page.blobs){
  n++
  const data=await get(item.pathname,{access:'private',useCache:false})
  if(!data)continue
  const room=await new Response(data.stream).json()
  const end=expiry(room)
  if(!end)continue
  const marker='expiry/'+Math.ceil(end/86400000)+'/'+item.pathname.split('/')[1]
  if(!await get(marker,{access:'private',useCache:false}))await put(marker,'{}',{access:'private',addRandomSuffix:false})
  full++
 }
 cursor=page.cursor
}while(cursor)
console.log({n,full})
