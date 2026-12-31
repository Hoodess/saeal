function capsuleArt(){
 const stage=document.createElement('div')
 stage.className='party'
 const colors=['#ff977e','#ffdb48','#8ce6ba','#a2c8ff']
 const notes=colors.map(color=>`<g class="paper">
 <path fill="${color}" d="M-31-34H16L31-19V34H-31Z"/>
 <path fill="#fffdf1" d="M16-34v15h15Z"/>
 <path d="M-18 -5h36m-36 12h23"/></g>`).join('')
 const sparkle='<path fill="#ffda43" d="M0-17Q2-2 14 0Q2 2 0 17Q-2 2-14 0Q-2-2 0-17Z"/>'
 const pieces=Array.from({length:56},(_,i)=>`<g class="bit" fill="${[...colors,'#345cff','#ff6982'][i%6]}">${i%4===0?'<circle r="5"/>':i%5===0?'<path d="M-9-6Q-7 5 0 0T10 6" fill="none" stroke="currentColor" stroke-width="5"/>':'<rect x="-5" y="-8" width="10" height="16" rx="2"/>'}</g>`).join('')
 stage.innerHTML=`<svg viewBox="0 0 500 315" role="img" aria-label="${t('burstAlt')}">
 <defs>
 <linearGradient id="blueHalf" x2="0" y2="1"><stop stop-color="#74adff"/><stop offset=".45" stop-color="#457aff"/><stop offset="1" stop-color="#173bd2"/></linearGradient>
 <linearGradient id="clearHalf" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".72" stop-color="#daf6ff"/><stop offset="1" stop-color="#91c9ff"/></linearGradient>
 </defs>
 <ellipse cx="250" cy="307" rx="172" ry="9" fill="#17192a" opacity=".1"/>
 <g stroke="#17192a" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
 <g class="twinkle"><g transform="translate(49 117)">${sparkle}</g><g transform="translate(448 126)">${sparkle}</g><g transform="translate(246 221) scale(1.3)">${sparkle}</g>
 <path d="M35 179l-16-7m16 26-11 2M462 176l17-9m-14 28 11 2" fill="none"/></g>
 <g class="confetti" stroke="none" color="#ff795b">${pieces}</g>
 <g class="shell">
 <path fill="url(#clearHalf)" d="M0-62H-67a62 62 0 0 0 0 124H0Z"/>
 <g stroke-width="3"><path fill="#8be1bd" d="M-112-5l64-23 20 60-63 17Z"/><path fill="#ff987b" d="M-85-41l59 10-11 60-59-10Z"/><path d="M-73-26l31 5m-33 6 22 4" fill="none"/>
 <path fill="#fffdf3" d="M-72 6l49-18 12 50-45 15Z"/><path d="M-59 14l24-8m-20 18 18-6"/></g>
 <path d="M-105-33q16-18 45-18h24" stroke="#fff" stroke-width="8" fill="none"/>
 <ellipse class="rim" cy="0" rx="17" ry="62" fill="#9ed5ff"/><ellipse class="rim" rx="11" ry="52" fill="#5e91cc"/>
 </g>
 <g class="shell">
 <path fill="url(#blueHalf)" d="M0-62H67a62 62 0 0 1 0 124H0Z"/>
 <path d="M26-49h42q18 0 31 12" stroke="white" stroke-width="8" opacity=".8" fill="none"/>
 <ellipse class="rim" rx="17" ry="62" fill="#729fff"/><ellipse class="rim" rx="11" ry="52" fill="#1e3d9d"/>
 <g transform="translate(71 5)"><circle r="37" fill="#ffda43"/>
 <path d="M-22-6q6-13 13 0M9-6q6-13 13 0" fill="none" stroke-width="4.5"/>
 <path d="M-13 7q13 28 26 0Z" fill="#ff856e"/><path d="M-26 5h6m40 0h6" stroke="#ff8163" stroke-width="6"/></g>
 </g>
 <g stroke-width="3">${notes}</g>
 </g></svg><button type="button" class="again">${t('replay')}</button>`
 return stage
}

// Mounted only after the explicit open request returns the goals.
function celebrate(hero){
 const stage=capsuleArt()
 hero.append(stage)
 const shells=stage.querySelectorAll('.shell'),rims=stage.querySelectorAll('.rim')
 const papers=stage.querySelectorAll('.paper'),bits=stage.querySelectorAll('.bit'),stars=stage.querySelector('.twinkle')
 const poses=[[104,103,-24],[197,65,-9],[297,65,11],[390,103,25]]
 const clamp=v=>Math.min(1,Math.max(0,v))
 const ease=v=>1-(1-clamp(v))**3
 const move=(el,x,y,angle,sx=1,sy=sx)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${sx} ${sy})`)
 function draw(ms){
  const t=(ms-580)/1000
  const split=ease(t/.48),shake=t<0?Math.sin(ms*.044)*clamp(ms/400):0
  const tilt=-19*(1-split)+shake*6
  const lift=38*Math.sin(Math.PI*clamp(t/.55))
  const y=176+split*26-lift+Math.sin(ms*.022)*shake*3
  for(const [i,side] of [-1,1].entries()){
   move(shells[i],250+side*89*split+shake*4,y,tilt+side*34*split)
  }
  rims.forEach(el=>el.setAttribute('rx',(el.getAttribute('ry')==='62'?6+11*split:11*split)))
  stars.style.opacity=split
  papers.forEach((el,i)=>{
   const [x,end,angle]=poses[i],u=clamp((t-.025*i)/.72),v=ease(u)
   move(el,250+(x-250)*v,171+(end-171)*v-29*Math.sin(Math.PI*u),angle+(i%2?95:-95)*(1-v),ease(u*2.2))
  })
  bits.forEach((el,i)=>{
   const u=clamp((t-(i%5)*.019)/(1.08+(i%8)*.094))
   const vx=((i*37)%57-28)*19
   const vy=280+(i*47)%450
   const x=250+vx*u+14*Math.sin(u*11+i)*u
   const h=162-vy*u+720*u*u
   move(el,x,h,i*43+u*530,Math.cos(i+u*14),1)
   el.style.opacity=clamp(u*15)*clamp((1-u)*4)
  })
 }
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const svg=stage.querySelector('svg')
 const root=document.documentElement
 const main=hero.closest('main'),header=document.querySelector('header')
 const smooth=t=>t*t*(3-2*t)
 let frame
 function play(){
  cancelAnimationFrame(frame)
  if(reduce.matches){draw(2500);return}
  const start=performance.now()
  const replay=document.activeElement===stage.querySelector('button')
  root.classList.add('unsealing')
  main.inert=header.inert=true
  scrollTo(0,0)
  let dx,dy,scale,unit
  function measure(){
   const box=stage.getBoundingClientRect()
   unit=box.width/500
   dx=innerWidth/2-box.left-box.width/2
   dy=innerHeight/2-box.top-box.width*.315
   scale=Math.min(innerWidth*.97,innerHeight*1.14,660)/box.width
  }
  function finish(){
   window.removeEventListener('resize',measure)
   observer.disconnect()
   root.classList.remove('unsealing')
   root.style.removeProperty('--reveal')
   root.style.removeProperty('--list-reveal')
   root.style.removeProperty("--replay-reveal")
   svg.style.transform=''
   main.inert=header.inert=false
   if(replay)stage.querySelector('button').focus({preventScroll:true})
  }
  const observer=new ResizeObserver(measure)
  observer.observe(hero)
  observer.observe(main)
  window.addEventListener('resize',measure)
  measure()
  function tick(now){
   const ms=reduce.matches?3500:Math.max(0,now-start)
   if(!stage.isConnected){finish();return}
   if(ms<=2500)draw(ms)
   else if(!settled){draw(2500);settled=true}
   if(ms>=3500){finish();return}
   // Hold the capsule at the viewport centre for the burst, then dock it in the hero.
   const remaining=1-smooth(clamp((ms-2500)/780))
   const zoom=1+(scale-1)*remaining
   const offset=18*zoom*unit*(1-ease((ms-580)/480))
   svg.style.transform=`translate3d(${dx*remaining}px,${dy*remaining-offset}px,0) scale(${zoom})`
   root.style.setProperty('--reveal',smooth(clamp((ms-2650)/630)))
   root.style.setProperty('--list-reveal',smooth(clamp((ms-2970)/530)))
   root.style.setProperty("--replay-reveal",smooth(clamp((ms-3220)/280)))
   frame=requestAnimationFrame(tick)
  }
  let settled=false
  tick(start)
 }
 stage.querySelector('button').onclick=play
 play()
}

// Decorative only. The confirmed room is already rendered underneath.
function playSeal(){
 if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const stage=capsuleArt()
 stage.className='sealing'
 stage.setAttribute('aria-hidden','true')
 stage.querySelector('button').remove()
 stage.querySelector('.confetti').remove()
 const [cup,lid]=stage.querySelectorAll('.shell')
 const notes=stage.querySelectorAll('.paper')
 const stars=stage.querySelector('.twinkle')
 stars.children[2].remove()
 const inside=cup.querySelector('g')
 const rims=stage.querySelectorAll('.rim')
 const clamp=x=>Math.max(0,Math.min(1,x))
 const ease=x=>x*x*(3-2*x)
 const pose=(part,x,y,angle,scale=1)=>part.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${scale})`)
 const start=performance.now()
 function frame(now){
  const ms=now-start
  if(ms>=1650||document.hidden){stage.remove();return}
  const close=ease(clamp((ms-655)/360))
  const pop=clamp((ms-1015)/405)
  const bounce=Math.sin(pop*Math.PI)*(1-pop)
  const y=172-11*close-46*bounce
  const tilt=-90+63*ease(pop)
  pose(cup,250,y,tilt)
  pose(lid,250+116*(1-close),y-41*(1-close),tilt+36*(1-close))
  rims.forEach(el=>el.setAttribute('rx',el.getAttribute('ry')==='62'?17-11*close:11*(1-close)))
  inside.style.opacity=clamp((ms-275)/360)
  notes.forEach((note,i)=>{
   const u=clamp((ms-i*105)/440)
   const dx=[-150,-68,14,74][i]
   pose(note,250+dx*(1-ease(u)),53-18*Math.sin(Math.PI*u)+125*u*u,dx*.18*(1-u),.86*(1-ease(clamp((u-.72)/.28))))
   note.style.opacity=clamp(6*u)
  })
  stars.style.opacity=clamp(pop*6)
  stars.setAttribute('transform',`translate(250 165) scale(${.6+.3*ease(pop)+.42*bounce}) translate(-250 -165)`)
  stage.style.opacity=Math.min(clamp(ms/95),clamp((1650-ms)/220))
  requestAnimationFrame(frame)
 }
 frame(start)
 document.body.append(stage)
 setTimeout(()=>stage.remove(),1800)
}
