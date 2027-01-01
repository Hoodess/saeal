const $=s=>document.querySelector(s),card=$('#card'),dialog=$('dialog')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const id=location.hash.slice(1),arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
let key='',room,timer,screen='',busy=false
window.onhashchange=()=>location.reload()
function toast(message,detail){
 clearTimeout(timer)
 const box=$('#toast')
 box.classList.remove('fading')
 box.textContent=message
 if(detail){
  const note=document.createElement('span')
  note.textContent=detail
  box.append(note)
 }
 timer=setTimeout(()=>{
  box.classList.add('fading')
  timer=setTimeout(()=>box.replaceChildren(),350)
 },detail?5000:3500)
}
function modal(html,ok=t('gotIt'),done,credit=false){
 $('#ok').disabled=false
 $('#credit').hidden=!credit
 $('#dialogBody').innerHTML=html;$('#ok').textContent=ok
 $('#ok').onclick=()=>{dialog.close();done?.()}
 dialog.showModal()
}
const copyKey='saeal.goalCopy'
function readCopy(){
 try{
  const values=JSON.parse(localStorage.getItem(copyKey))
  if(Array.isArray(values)&&values.length===5&&values.every((v,i)=>typeof v==='string'&&v.trim()&&v.length<=(i?200:12)))return values
 }catch{}
}
$('#help').onclick=()=>{
 modal(`<h2>${t('instructions')}</h2><p>${t('step1')}</p><p>${t('step2')}</p><p>${t('step3')}</p><small>${t('helpNote')}</small>`,t('gotIt'),null,true)
 if(readCopy()){
  $('#dialogBody').insertAdjacentHTML('beforeend',`<button class="new" id="forget">${t('forgetCopy')}</button>`)
  $('#forget').onclick=()=>{
   if(!confirm(t('confirmForget')))return
   try{localStorage.removeItem(copyKey)}catch{return alert(t('forgetFailed'))}
   $('#forget').remove()
   if(screen==='write')updateCopyTools()
  }
 }
}
async function api(action,extra={}){
 if((action==='seal'||action==='approve')&&localStorage.getItem(id)!==key){
  throw Error('다른 탭에서 참여 정보가 변경됐어요. 새로고침해 주세요.')
 }
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),20000)
 try{
  const res=await fetch('/api/room',{signal:controller.signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id,key,...extra})})
  const obj=await res.json()
  if(!res.ok)throw Error(obj.message)
  return obj
 }catch(error){
  if(controller.signal.aborted)throw Error(t('network'))
  throw error
 }finally{clearTimeout(timeout)}
}
async function run(fn){
 if(busy)return
 busy=true
 const btn=card.querySelector('.primary')
 if(btn)btn.disabled=true
 try{await fn()}catch(e){toast(errorText(e))}finally{busy=false;if(btn)btn.disabled=false}
}
function stamp(date){
 $('#stamp').textContent=english()?new Date(date+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',dateStyle:'medium'}):date.replaceAll('-','. ')
}
let renderHome,loadError
function home(today){
 let count=4, widget, mountWidget, edited=false
 function setToday(day){
  const field=$('#openDate')
  field.min=day
  if(!edited)field.value=(Number(day.slice(0,4))+(day.endsWith('-01-01')?0:1))+'-01-01'
 }
 let challenge=api("year").catch(()=>null)
 renderHome=()=>{
  const previous=$('#openDate')
  const title=$('#title')?.value??''
  if(widget!==undefined){turnstile.remove(widget);widget=undefined}
  card.innerHTML=`<h2>${t('createTitle')}</h2><p>${t('invite')}</p>
  <form><label for="title">${t('capsuleName')}</label><input id="title" required maxlength="24" pattern=".*\\S.*" placeholder="${t('nameExample')}">
  <div class="label">${t('people')} <small>${t('includingYou')}</small></div>
  <div class="step"><button type="button" aria-label="${t('minus')}">−</button><output>${count}${t('unit')}</output><button type="button" aria-label="${t('plus')}">+</button></div>
  <label for="openDate">${t('openingDate')} <small>${t('midnight')}</small></label>
  <div class="date-field"><input id="openDate" type="date" required min="${today}" max="9999-12-31"></div>
  <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="trap"><div id="bot"></div><button class="primary">${t('create')} ${arrow}</button></form><p class="note">${t('openNote')}</p>`
  $('#title').value=title
  const field=$('#openDate')
  setToday(today)
  if(previous)field.value=previous.value
  field.oninput=()=>{edited=true}
  document.querySelectorAll('.step button').forEach((b,i)=>b.onclick=()=>{$('output').textContent=(count=Math.min(15,Math.max(2,count+(i?1:-1))))+t('unit')})
  $('form').onsubmit=e=>{e.preventDefault();run(async()=>{
  const config=await challenge
  if(!config)throw Error(t('reload'))
  const token=window.turnstile?.getResponse()
  if(config.sitekey&&!token)throw Error(t('verify'))
  try{
  const data=await api('create',{token,website:$(".trap").value,title:$('#title').value,openDate:field.value,count})
  location.hash=data.id
  }catch(e){window.turnstile?.reset();challenge=api('year').catch(()=>null);throw e}
  })}
  mountWidget?.()
 }
 renderHome()
 challenge.then(config=>{
  if(config?.today){
   today=config.today
   setToday(today)
  }
  if(config?.sitekey){
   const script=document.createElement('script')
   script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
   const warn=()=>toast(t('verifyFailed'))
   script.onerror=warn
   script.onload=()=>{
    mountWidget=()=>{widget=turnstile.render('#bot',{language,sitekey:config.sitekey,action:'create',size:$('#bot').clientWidth<300?'compact':'flexible','error-callback':warn})}
    mountWidget()
   }
   document.head.append(script)
  }
 })
}
const roomLink=()=>location.origin+'/#'+id
function deviceTools(data){
 const me=data.members.find(m=>m.mine)
 if(data.canOpen||data.open||!data.members.length)return
 const panel=document.createElement('div')
 panel.className='devices'
 panel.innerHTML=me?
  `<strong>${t('switchDevice')}</strong><p>${t('saveCode')}</p><button id="backup">${t('myCode')}</button>`:
  `<strong>${t('alreadySubmitted')}</strong><button id="restore">${t('useCode')}</button>`
 const firstMember=card.querySelector('.member')
 if(!data.ready&&firstMember)firstMember.before(panel)
 else $('#refresh').before(panel)
 panel.querySelector('button').onclick=me?()=>showBackup():()=>restore()
}
function phoneGuide(data){
 clearTimeout(syncTimer)
 room=data
 screen='phone'
 stamp(data.openDate??data.year+'-01-01')
 roomHero(false,false,false)
 $('#hero h1').innerHTML=t('phoneTitle')
 $('#hero p').textContent=t('phoneReason')
 card.innerHTML=`<div class="phone-guide">
 <strong>${checkIcon}${t('submittedHere')}</strong>
 <h2 tabindex="-1">${t('phonePrompt')}</h2>
 <p>${t('phoneExplain')}</p>
 <ol><li>${t('phoneScan')}</li><li>${t('phoneConfirm')}</li></ol>
 <button class="primary" id="backup">${t('myCode')} ${arrow}</button>
 <p class="note">${t('phonePrivate')}</p>
 <button class="new" id="goRoom">${t('later')}</button></div>`
 const goRoom=()=>{show(data);scrollTo(0,0)}
 $('#backup').onclick=()=>showBackup(goRoom)
 $('#goRoom').onclick=goRoom
 $('.phone-guide h2').focus({preventScroll:true})
}
function showBackup(onContinue){
 const formatted=key.toUpperCase().match(/.{4}/g).join('-')
 modal(`<h2>${t('linkDevice')}</h2>
 <p>${t('scan')}</p>
 <canvas id="qr" hidden aria-label="${t('qrAlt')}"></canvas>
 <p class="private">${t('privacy')}</p>
 <div class="key-row"><label for="secret">${t('personal')}</label><button class="secondary" id="copySecret">${t('copyCode')}</button></div><textarea id="secret" readonly rows="2" spellcheck="false">${formatted}</textarea>
 <p class="hint">${t('pasteHint')}</p>`,onContinue?t('goRoom'):t('close'),onContinue)
 dialog.onclose=()=>{
  if(!dialog.open)$('#dialogBody').replaceChildren()
  dialog.onclose=null
 }
 const canvas=$('#qr')
 if(window.SaealQR)SaealQR.toCanvas(canvas,roomLink()+'~'+key,{scale:8,margin:4,errorCorrectionLevel:'M'},error=>{
  if(!error){canvas.removeAttribute('style');canvas.hidden=false}
 })
 $('#copySecret').onclick=async e=>{
  const button=e.currentTarget
  try{await navigator.clipboard.writeText(formatted);button.textContent=t('copied')}
  catch{$('#secret')?.select();button.textContent=t('selectCopy')}
 }
}
function restore(candidate=''){
 modal(`<h2>${t('continue')}</h2><p>${t('getCode')}</p><label for="entry">${t('code')}</label><div class="entry-row"><input type="password" id="entry" autocomplete="off" maxlength="64" placeholder="${t('paste')}"><button class="secondary" id="stop">${t('cancel')}</button></div><p role="alert" id="issue"></p>`,t('checkCode'))
 const input=$('#entry'),button=$('#ok'),issue=$('#issue')
 $('#stop').onclick=()=>dialog.close()
 dialog.onclose=()=>{
  if(!dialog.open){button.onclick=null;$('#dialogBody').replaceChildren()}
  dialog.onclose=null
 }
 const check=async()=>{
  const secret=input.value.replace(/[-\s]/g,'').toLowerCase()
  if(!/^[a-f0-9]{32}$/.test(secret)){issue.textContent=t('invalidCode');return}
  button.disabled=true
  issue.textContent=t('checking')
  try{
   const data=await api('read',{key:secret})
   if(!input.isConnected||!dialog.open)return
   const me=data.members.find(m=>m.mine)
   if(!me){issue.textContent=t('wrongCode');return}
   input.value=''
   $('#dialogBody').innerHTML=`<h2>${t('confirmName')}</h2><p>${english()?`Continue as <b>${esc(me.name)}</b> in ${esc(data.title)}.`:`${esc(data.title)}에서 <b>${esc(me.name)}</b>`} ${t('approveHere')}</p><p class="private">${t('privateDevice')}</p><button class="secondary" id="stop">${t('cancel')}</button>`
   $('#stop').onclick=()=>dialog.close()
   button.textContent=t('linkHere')
   button.onclick=()=>{
    try{
     if(localStorage.getItem(id)!==key){location.reload();return}
     localStorage.setItem(id,secret)
     key=secret
     dialog.close()
     show(data)
     toast(t('linked'))
    }catch{button.textContent=t('storage')}
   }
  }catch{issue.textContent=t('checkFailed')}
  finally{button.disabled=false}
 }
 button.onclick=check
 input.onkeydown=e=>{if(e.key==='Enter'&&!button.disabled)check()}
 if(candidate){input.value=candidate;check()}
}

function inviteButton(){
 return `<button id="share" title="${t('copyLink')}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8"/></svg>${t('inviteCapsule')}</button>`
}
async function share(){
 try{await navigator.clipboard.writeText(roomLink());toast(t('linkCopied'),t('linkPrivacy'))}
 catch{modal(`<h2>${t('inviteLink')}</h2><input readonly value="`+esc(roomLink())+'">');$('dialog input').select()}
}
const checkIcon='<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="#191a28" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="14" fill="#84ebba" stroke-width="2.3"/><path d="m9 16 5 5 9-10" stroke-width="3.5"/></svg>'
function roomHero(waiting,open,late){
 const hero=$('#hero')
 document.body.classList.toggle('waiting',waiting)
 document.body.classList.toggle('opened',open)
 if(!open)hero.querySelector('.party')?.remove()
 hero.querySelector('h1').innerHTML=waiting?t('waitingTitle'):open?t('openedTitle'):t('heroTitle')
 hero.querySelector('p').innerHTML=waiting?t('waitingText'):open?t('openedText'):late?t('lateText'):t('heroText')
 const img=hero.querySelector('img')
 img.src=waiting?'/waiting.svg':'/capsule.svg'
 img.alt=waiting?t('sleepAlt'):t('capsuleAlt')
}
let syncTimer,watchUntil=0
// Timers only request a fresh server view. Never infer consent or unlock locally.
let checkAt=Infinity,scheduledRoom
function checkOpening(){
 if(screen!=='room'||document.hidden||!Number.isFinite(checkAt))return
 const delay=checkAt-Date.now()
 if(delay>0||busy){
  clearTimeout(syncTimer)
  syncTimer=setTimeout(checkOpening,Math.min(20*86400000,Math.max(500,delay)))
  return
 }
 checkAt=Infinity
 refreshRoom()
}
document.addEventListener('visibilitychange',checkOpening)
window.addEventListener('pageshow',checkOpening)
function scheduleOpening(data){
 if(data.dateReached||!Number.isFinite(data.opensInMs)){checkAt=Infinity;return}
 // Cap long waits below the browser timer limit.
 if(scheduledRoom!==data){
  scheduledRoom=data
  checkAt=Date.now()+Math.min(20*86400000,data.opensInMs+300)
 }
 if(Number.isFinite(checkAt))syncTimer=setTimeout(checkOpening,Math.max(0,checkAt-Date.now()))
}
function refreshRoom(){
 run(async()=>{
  const fresh=await api('read')
  if(screen==='room'){
   show(fresh)
   if(!fresh.ready)toast(fresh.members.length===fresh.count?t('stillWaiting'):t('upToDate'))
  }
 })
}
function showConsent(data,date,footer){
 const {title,count,members}=data
 const me=members.find(m=>m.mine)
 const total=members.filter(m=>m.approved).length
 if(data.canOpen){
  $('#hero h1').innerHTML=t('readyTitle')
  $('#hero p').textContent=t('readyText')
  $('#hero img').src='/capsule.svg'
  $('#hero img').alt=t('readyAlt')
  card.innerHTML=`<h2>${esc(title)}</h2>
   <div class="row label"><strong>${t('approved')} ${total}/${count}${t('unit')}</strong>${inviteButton()}</div>
   <button class="primary" id="reveal">${t('open')} ${arrow}</button>
   <p class="note">${t('revealNote')}</p>
   ${members.map(m=>`<div class="member">${checkIcon}${esc(m.name)}${m.mine?' '+t('me'):''}<small>OK</small></div>`).join('')}${footer}`
  $('#share').onclick=share
  $('#reveal').onclick=()=>run(async()=>show(await api('open')))
  scrollTo(0,0)
  return
 }
 $('#hero h1').innerHTML=t('consentTitle')
 $('#hero p').textContent=t('consentText')
 card.innerHTML=`<h2>${esc(title)}</h2><p>${dateLabel(date)}</p>
 <div class="row label"><strong>${t('approvals')} ${total}/${count}${t('unit')}</strong>${inviteButton()}</div>
 ${members.map(m=>`<div class="member${m.approved?'':' undecided'}">${m.approved?checkIcon:'<span class="empty-check"></span>'}${esc(m.name)}${m.mine?' '+t('me'):''}<small>${m.approved?'OK':t('pending')}</small></div>`).join('')}
 ${!me?`<p class="pending">${t('linkFirst')}</p>`:me.approved?`<p class="pending">${t('saved')} ${remaining(count-total,true)}</p>`:`<button class="primary" id="approve">${t('agree')}</button><p class="note">${t('irreversible')}</p>`}
 <button class="new" id="refresh">${t('refreshVotes')}</button>${footer}`
 $('#share').onclick=share
 $('#refresh').onclick=refreshRoom
 deviceTools(data)
 if($('#approve'))$('#approve').onclick=()=>run(async()=>{
  const fresh=await api('approve')
  watchUntil=Date.now()+60000
  show(fresh)
 })
 // Limit automatic reads to one minute after this participant consents.
 if(me?.approved&&watchUntil>Date.now()){
  syncTimer=setTimeout(async()=>{
   if(document.hidden||busy||room!==data)return
   try{
    const fresh=await api('read')
    if(!busy&&room===data)show(fresh)
   }catch{toast(t('refreshHint'))}
  },5000)
 }
}
function show(data){
 clearTimeout(syncTimer)
 room=data;const date=room.openDate??(room.year+'-01-01');stamp(date);screen='room'
 const {title,members,count,open}=room,n=members.length,mine=members.some(m=>m.mine)
 scheduleOpening(room)
 const waiting=!open&&n===count,late=!open&&room.dateReached
 roomHero(waiting,open,late)
 card.innerHTML=`<h2>${esc(title)}</h2><p>${dateLabel(date)}</p>
 <div class="row label"><strong>${open?t('ourGoals'):waiting?t('submitted'):t('progress')} · ${n}/${count}${t('unit')}</strong>${inviteButton()}</div>
 ${waiting?'':`<progress max="${count}" value="${n}"></progress>`}`
 $('#share').onclick=share
 const footer=`<p class="note">${t('expiry')}</p><a class="new" href="/">${t('another')}</a>`
 if(room.ready&&!open)return showConsent(room,date,footer)
 if(open){
 card.insertAdjacentHTML('beforeend',members.map((m,j)=>`<details ${j===0?'open':''}><summary>${esc(m.name)}${m.mine?' '+t('me'):''}</summary>${m.goals.map((g,i)=>`<strong>${quarter(i)}</strong><p>${esc(g)}</p>`).join('')}</details>`).join('')+footer)
 if(!$('.party'))celebrate($('#hero'))
 else{
  $('.again').textContent=t('replay')
  $('.party svg').setAttribute('aria-label',t('burstAlt'))
 }
 return
 }
 card.insertAdjacentHTML('beforeend',members.map(m=>`<div class="member">${checkIcon}${esc(m.name)}${m.mine?' '+t('me'):''}<small>${t('sealed')}</small></div>`).join('')+
 (late?`<p class="pending">${t('late')} ${english()?remaining(count-n):count-n+'명이 남았어요.'}<br>${t('submitFirst')}</p>`:n===0?`<p>${t('first')}</p>`:'')+
 (n===count?`<p class="note">${t('comeBack')}</p>`:mine?(late?'':`<p class="note">${t('myGoalsSaved')} ${remaining(count-n)}</p>`):`<button class="primary" id="write">${t('write')} ${arrow}</button>`)+
 (waiting?'':`<p class="note">${t('keepLink')}</p>`))
 card.insertAdjacentHTML('beforeend','<button class="new" id="refresh">'+(waiting?t('checkOpen'):t('refresh'))+'</button>'+(mine||n===count?footer:''))
 $('#refresh').onclick=refreshRoom
 deviceTools(data)
 if($('#write'))$('#write').onclick=write
}
function updateCopyTools(){
 const saved=readCopy()
 $('#reuse').hidden=!saved
 $('#saveLabel').textContent=t(saved?'replaceCopy':'saveCopy')
 if(!saved)$('#saveCopy').checked=false
}
function chooseCopy(){
 const values=readCopy()
 if(!values)return updateCopyTools()
 const fields=[$('#name'),...card.querySelectorAll('textarea')]
 modal(`<h2>${t('reuse')}</h2><p>${t('chooseCopy')}</p>
 ${values.map((value,i)=>`<label class="copy-option"><input type="checkbox"><span>${i?quarter(i-1):t('nickname')}
 ${fields[i].value?`<small class="overwrite">${t('overwrite')}</small>`:''}<span class="preview">${esc(value)}</span></span></label>`).join('')}
 <button class="secondary" id="cancel">${t('cancel')}</button>`,t('applyCopy'),()=>{
  choices.forEach((box,i)=>{if(box.checked)fields[i].value=values[i]})
 })
 const choices=dialog.querySelectorAll('.copy-option input')
 $('#ok').disabled=true
 for(const box of choices)box.onchange=()=>{$('#ok').disabled=![...choices].some(el=>el.checked)}
 $('#cancel').onclick=()=>dialog.close()
 dialog.onclose=()=>{
  if(!dialog.open){$('#ok').onclick=null;$('#dialogBody').replaceChildren()}
  dialog.onclose=null
 }
}
function write(){
 screen='write'
 card.innerHTML=`<div class="row"><h2>${english()?'My goals for '+room.year:room.year+'년 내 목표'}</h2><button id="back">${t('back')}</button></div>
 <button class="new" id="reuse" hidden>${t('reuse')}</button>
 <form><label for="name">${t('nickname')}</label><input id="name" required maxlength="12" placeholder="${t('nicknameHint')}">
 ${[t('example1'),t('example2'),t('example3'),t('example4')].map((s,i)=>`<label for="q${i}">${quarter(i)}</label><textarea rows="2" maxlength="200" required id="q${i}" placeholder="${t('eg')} ${s}"></textarea>`).join('')}
 <label class="copy-option"><input type="checkbox" id="saveCopy" autocomplete="off"><span><span id="saveLabel"></span><small class="preview">${t('copyPrivacy')}</small></span></label>
 <button class="primary">${t('seal')} ${arrow}</button></form>`
 updateCopyTools()
 $('#reuse').onclick=chooseCopy
 $('#back').onclick=()=>show(room)
 $('form').onsubmit=e=>{
 e.preventDefault()
 const name=$('#name').value.trim(),goals=Array.from(document.querySelectorAll('textarea'),t=>t.value.trim())
 if(!name||goals.includes(''))return toast(t('required'))
 const saveCopy=$('#saveCopy').checked
 modal(`<h2>${t('confirmSeal')}</h2><strong>${esc(room.title)}</strong><p>${t('final')}</p><p>${t('backupHint')}</p><p> ${t('access')}</p><button class="secondary" id="cancel">${t('review')}</button>`,t('yesSeal'),()=>run(async()=>{
 $('#back').disabled=true
 try{
  const saved=await api('seal',{name,goals})
  let message=t('sealedToast')
  if(saveCopy){
   try{localStorage.setItem(copyKey,JSON.stringify([name,...goals]))}
   catch{message=t('copyFailed')}
  }
  const desktop=matchMedia('(hover: hover) and (pointer: fine)').matches
  if(desktop)phoneGuide(saved)
  else show(saved)
  scrollTo(0,0)
  if(typeof playSeal==='function')playSeal()
  if(!desktop||message!==t('sealedToast'))toast(message)
 }finally{if($('#back'))$('#back').disabled=false}
 }))
 $('#cancel').onclick=()=>dialog.close()
 }
 scrollTo(0,0)
}
async function init(){
 screen='loading'
 if(!id){
 home(new Date(Date.now()+32400000).toISOString().slice(0,10))
 return
 }
 if(!/^[a-f0-9]{36}$/.test(id)){document.documentElement.classList.remove('room-loading');screen='invalid';card.textContent=t('badLink');return}
 document.body.className='room'
 card.textContent=t('loading')
 try{
 key=localStorage.getItem(id)||crypto.randomUUID().replaceAll('-','')
 localStorage.setItem(id,key)
 const fresh=await api('read')
 show(fresh)
 if(connectionCode){
  const code=connectionCode
  connectionCode=''
  if(fresh.members.some(m=>m.mine))toast(t('alreadyJoined'))
  else if(!fresh.canOpen)restore(code)
 }
 }catch(e){screen='error';loadError=e;renderError()}finally{document.documentElement.classList.remove('room-loading')}
}
function renderError(){
 card.innerHTML=`<p></p><button class="primary">${t('retry')}</button>`
 card.querySelector('p').textContent=errorText(loadError)
 card.querySelector('button').onclick=init
}
function renderHeader(){
 const en=english()
 document.documentElement.lang=language
 document.title=en?'Saeal · Our time capsule':'새알 · 우리들의 목표 타임캡슐'
 $('.logo').lastChild.textContent=en?'Saeal':'새알'
 $('.logo').setAttribute('aria-label',en?'Saeal home':'새알 홈')
 $('#languages').setAttribute('aria-label',en?'Language':'언어 선택')
 for(const b of $('#languages').children)b.setAttribute('aria-pressed',b.lang===language)
 $('#help').lastChild.textContent=en?' How it works':' 이용 방법'
 $('#credit').firstChild.textContent=en?'Created by ':'제작자 '
 $('#credit a').setAttribute('aria-label',en?'@glitch.architect on Instagram (new tab)':'@glitch.architect 인스타그램 새 탭에서 열기')
 $('#credit div a').setAttribute('aria-label',en?'GitHub Hoodess/saeal (new tab)':'GitHub Hoodess/saeal 새 탭에서 열기')
 if(!id){
  stamp('2026-12-31')
  roomHero(false,false,false)
 }
}
function switchLanguage(next){
 if(next===language||busy)return
 language=next
 try{localStorage.setItem('saeal.language',language)}catch{}
 $('#toast').textContent=''
 renderHeader()
 const y=scrollY
 if(!id)renderHome()
 else if(screen==='phone')phoneGuide(room)
 else if(screen==='write'){
  const keepCopy=$('#saveCopy').checked
  const draft=[...card.querySelectorAll('#name,textarea')].map(el=>[el.id,el.value])
  stamp(room.openDate??room.year+'-01-01')
  roomHero(false,false,room.dateReached)
  write()
  $('#saveCopy').checked=keepCopy
  for(const [field,value] of draft)document.getElementById(field).value=value
 }else if(screen==='room'){
  const expanded=[...card.querySelectorAll('details')].map(el=>el.open)
  show(room)
  card.querySelectorAll('details').forEach((el,i)=>el.open=expanded[i])
 }else if(screen==='error')renderError()
 else card.textContent=t(screen==='invalid'?'badLink':'loading')
 scrollTo(0,y)
}
for(const button of $('#languages').children)button.onclick=()=>switchLanguage(button.lang)
renderHeader()
init()
