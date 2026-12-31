const openingDate=room=>room.openDate??(room.year+'-01-01')
const opensAt=room=>Date.parse(openingDate(room)+'T00:00:00+09:00')
export function validDate(value,today){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<today)return false
 const d=new Date(value+'T00:00:00Z')
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value
}
export const valid=(s,n)=>typeof s==='string' && s.trim() && s.length<=n
export function view(room,key,now=Date.now(),action='read'){
 const {title,year,count,members}=room
 const opensInMs=opensAt(room)-now
 const dateReached=opensInMs<=0
 const ready=members.length===count && dateReached
 const canOpen=ready && members.every(m=>m.approved===true)
 const open=canOpen && action==='open' && Number.isFinite(room.openedAt)
 return {title,year,openDate:openingDate(room),opensInMs:Math.max(0,opensInMs),count,dateReached,ready,canOpen,open,members:members.map(m=>({name:m.name,mine:m.key===key,approved:m.approved===true,...(open?{goals:m.goals}:{})}))}
}

// Both storage adapters retry this transition against the latest room version.
export function change(room,{action,key,name,goals},now=Date.now()){
 const member=room.members.find(m=>m.key===key)
 if(action==='read')return false
 if(action==='open'){
  if(!view(room,key,now).canOpen)return '개봉일이 지나고 모두가 OK를 눌러야 열 수 있어요.'
  if(Number.isFinite(room.openedAt))return false
  room.openedAt=now
  return true
 }
 if(action==='approve'){
  if(!member)return '목표를 제출한 기기에서 OK를 누르거나 개인 코드로 연결해 주세요.'
  if(!(now>=opensAt(room)))return '아직 개봉 시간이 되지 않았어요.'
  if(room.members.length!==room.count)return '모두 목표를 제출한 뒤에 OK를 누를 수 있어요.'
  if(member.approved)return false
  member.approved=true
  return true
 }
 if(action!=='seal')return '잘못된 요청이에요.'
 if(member)return '이 기기에서 이미 제출했어요. 이번 입력은 저장되지 않았어요. 방을 새로고침해 주세요.'
 if(!valid(name,12)||!Array.isArray(goals)||goals.length!==4||!goals.every(g=>valid(g,200)))return '닉네임과 네 분기 목표를 모두 적어 주세요.'
 if(room.members.length>=room.count)return '이미 모두 제출했어요.'
 if(room.members.some(m=>m.name===name.trim()))return '이미 쓰고 있는 닉네임이에요.'
 room.members.push({name:name.trim(),key,goals:goals.map(g=>g.trim())})
 return true
}
export function expiry(room){
 if(!room.openedAt)return null
 const date=new Date(room.openedAt+32400000)
 date.setUTCFullYear(date.getUTCFullYear()+1)
 return date.getTime()-32400000
}
