// Screen-space feedback. Game rules stay in the simulation. Unavailable
// actions never get forced through the wheel and map keys keep their bindings.
const fieldDisplay=(()=>{
 const hud=$('hud'),wheel=$('quickWheel'),clip=$('lastClip'),menu=$('menu')
 const rec=document.createElement('div')
 rec.id='recStamp';rec.setAttribute('aria-hidden','true')
 rec.innerHTML='<b>REC</b> <time></time>'
 hud.appendChild(rec)
 const stamp=rec.querySelector('time')
 let stampSecond=-1
 const colors=[
  ['#ff6a4d','#81f6d4','#ffbf34'],['#ffd23d','#58cdff','#fffdf4'],
  ['#ffb34d','#74d8ff','#f4f8eb'],['#ff628f','#b7f291','#ffedb5']]
 const palette=()=>colors[prefs.colorblind]||colors[0]
 let dial=null,pings=new Map(),feed=[],beat=0,until=0,session=-1,lastGame=null,item='',visible=false
 const kit=[
  ['Rifle','Digit2'],['Pistol','KeyP'],['SMG','Digit7'],['Sniper','Digit8'],
  ['Grenade','Digit9'],['Sticky','KeyT'],['Unarmed','Digit0'],['Knife','Digit1']]
 // Only the guns in hand are offered. Each sector is [name, action, kind, index].
 let sectors=[]
 function stockWheel(){
  sectors=[...Arsenal.list().map(i=>[gunCards[i].name,loadout.includes(i)?'Digit'+(loadout.indexOf(i)+2):kit[i]&&i&&i<4?kit[i][1]:'KeyI','gun',i]),
   ...kit.slice(4).map(([n,k],i)=>[n,k,i<2?'token':'tool',i<2?i:i===2?0:1])]
 }
 const current=()=>{
  const [kind,i]=heldToken?['token',heldToken.kind]:unarmed?['tool',0]:weapon===1?['tool',1]:weapon===2?['gun',propIndex]:['',0]
  return sectors.findIndex(s=>s[2]===kind&&s[3]===i)
 }
 function enabled(){
  return state==='play'&&!(typeof stride==='object'&&(stride?.swim||stride?.slide))&&!collapse&&!bearGrip&&!breachBusy()&&!restingAt&&!rolling&&!traversal&&!carrying&&!placement&&!clinch&&!meleeFX&&!useFX&&!cutting&&!exchange&&!reload&&!heldToken?.press&&!heldToken?.send&&!heldToken?.released
 }
 function paintWheel(){
  const c=$('wheelDial').getContext('2d'),a=TAU/sectors.length
  c.clearRect(0,0,900,900);c.save();c.translate(450,450)
  for(let i=0;i<sectors.length;i++){
   const active=dial.pick===i,mid=i*a-PI/2,arc=a*.485,outer=active?443:428
   c.beginPath();c.arc(0,0,outer,mid-arc,mid+arc);c.arc(0,0,210,mid+arc,mid-arc,true);c.closePath()
   c.fillStyle=active?'#23262bf7':'#121417e6';c.fill();c.strokeStyle=active?'#ffffff':'#ffffff2e';c.lineWidth=active?5:2;c.stroke()
   if(active){c.beginPath();c.arc(0,0,219,mid-arc,mid+arc);c.strokeStyle='#ffbf34';c.lineWidth=14;c.stroke()}
   c.save();c.translate(cos(mid)*320,sin(mid)*320);c.textAlign='center';c.textBaseline='middle'
   const cap=GunBar.cap(sectors[i][1]);c.font='25px Barlow';const wide=max(34,c.measureText(cap).width+18)
   c.fillStyle='#c2c6cb';c.beginPath();c.roundRect(-wide/2,-62,wide,36,5);c.fill();c.fillStyle='#f1f2f3';c.beginPath();c.roundRect(-wide/2,-62,wide,32,5);c.fill()
   c.fillStyle='#17191c';c.fillText(cap,0,-46,133)
   c.fillStyle='#fff';c.font=(sectors.length>9?32:42)+'px Barlow'
   c.fillText(sectors[i][0],0,0,min(183,1500/sectors.length))
   const [,,kind,n]=sectors[i],stock=kind==='gun'?(n===propIndex?ammo:propStock[n]):kind==='token'?endless(n)?'∞':trailStock[mySide()-1][n]:''
   c.font='26px Barlow';c.fillStyle=current()===i?'#ffbf34':'#c3c7cc'
   c.fillText(current()===i?'In hand':String(stock),0,40);c.restore()
  }
  c.restore()
  const pick=sectors[dial.pick],art=pick?.[2]==='gun'&&GunBar.ready(pick[3])?GunBar.art(pick[3]):''
  if($('wheelArt').dataset.for!==String(dial.pick)){$('wheelArt').dataset.for=dial.pick;$('wheelArt').innerHTML=art}
  setText('wheelName',pick?.[0]||'Field kit')
  setText('wheelTip',dial.pick<0?'Move mouse or scroll':'Release to select')
 }
 function changePick(i){
  if(i===dial.pick)return
  dial.pick=i;paintWheel();tone(610,340,.026,.049)
 }
 function endWheel(confirm=false){
  if(!dial)return
  const i=dial.pick,pick=sectors[i];dial=null;wheel.hidden=true
  document.body.classList.remove('wheelOpen')
  if(!confirm||!enabled()||i<0||current()===i)return
  holsterToken()
  if(pick[2]==='gun')chooseVariant(pick[3])
  else if(pick[2]==='token')takeToken(pick[3])
  else equip(pick[3])
  until=elapsed+3
 }
 function wheelEvent(e){
  const mouse=e.type.startsWith('mouse'),down=e.type.endsWith('down')
  const input=mouse?'Mouse'+e.button:e.code
  if(bindingCapture||state!=='play')return
  const action=actionFor(input)
  if(action==='KeyV'&&down&&!e.repeat&&!dial&&!collapse&&!bearGrip&&!breachBusy()){
   // A map hidden by the automatic fade should open on the first shortcut.
   // The ordinary input handler then toggles the same nav element as before.
   const nav=$('nav')
   if(!nav.hidden&&getComputedStyle(nav).visibility==='hidden')nav.hidden=true
   hud.classList.toggle('navPinned',nav.hidden)
  }
  if(action==='Wheel'){
   e.preventDefault();e.stopImmediatePropagation()
   if(!down){endWheel(true);return}
   if(e.repeat||dial||!enabled())return
   aim=shoot=false;inspection=0;stockWheel()
   dial={pick:-1,x:0,y:0}
   document.body.classList.add('wheelOpen')
   wheel.hidden=false;paintWheel()
  }else if(dial&&down){
   e.preventDefault();e.stopImmediatePropagation()
   if(e.key==='Escape'||e.button===2)endWheel()
   else if(e.key==='Enter'||e.button===0)endWheel(true)
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')changePick((max(0,dial.pick)+(e.key==='ArrowLeft'?sectors.length-1:1))%sectors.length)
  }
 }
 for(const type of ['mousedown','mouseup','keydown','keyup'])addEventListener(type,wheelEvent,true)
 addEventListener('mousemove',e=>{
  if(!dial)return
  e.stopImmediatePropagation()
  const d=hypot(dial.x+=e.movementX,dial.y+=e.movementY)
  if(d>88){dial.x*=88/d;dial.y*=88/d}
  changePick(d>12?(Math.round(Math.atan2(dial.x,-dial.y)*sectors.length/TAU)+sectors.length)%sectors.length:-1)
 },true)
 addEventListener('wheel',e=>{
  if(!dial)return
  e.stopImmediatePropagation();e.preventDefault()
  changePick(((dial.pick<0?max(0,current()):dial.pick)+(e.deltaY>0?1:sectors.length-1))%sectors.length)
 },{capture:true,passive:false})
 addEventListener('blur',()=>endWheel())
 function cue(click){
  if(muted)return
  if(!audio&&click)try{startAudio()}catch{return}
  if(!audio)return
  if(click){tone(490,235,.038,.087);tone(955,590,.018,.044)}
  else tone(840,720,.016,.044)
 }
 const target='button:enabled,summary,select:enabled,input[type=checkbox]:enabled'
 addEventListener('pointerover',e=>{
  const button=e.target.closest?.(target)
  if(button&&!button.contains(e.relatedTarget))cue(false)
 })
 addEventListener('focusin',e=>{if(e.target.matches(target)&&e.target.matches(':focus-visible'))cue(false)})
 addEventListener('click',e=>{if(e.target.closest?.(target))cue(true)},true)
 function ping(a){
  if(!a||Ambush.active||a===player||a===basinPeer||!a.root||a.suppressed||!a.hp)return
  const p=a.root.position
  pings.set(a,{x:p.x,z:p.z,until:elapsed+2.4})
 }
 function elimination(a,source){
  if(a===player||a===basinPeer)return
  const tag=o=>o===player?'You':o===basinPeer?'Teammate':(Campaign.active?'Soldier ':'Rival ')+String(actors.indexOf(o)).padStart(2,'0')
  const el=document.createElement('div')
  el.textContent=(source&&actors.includes(source)||source===basinPeer?tag(source)+'  ›  ':'')+tag(a)+'  ·  down'
  $('feed').prepend(el)
  feed.unshift({el,end:elapsed+3})
  if(feed.length>3)feed.pop().el.remove()
 }
 function direction(p){
  return Math.atan2(p.x-player.root.position.x,player.root.position.z-p.z)+yaw
 }
 function alert(){
  let nearest=Infinity,angle=0
  for(const t of thrownTokens.values()){
   if(t.kind)continue
   const d=t.p.distanceTo(player.root.position)
   if(d<nearest&&d<=9){nearest=d;angle=direction(t.p)}
  }
  const el=$('alertToken');el.hidden=!Number.isFinite(nearest)
  if(!el.hidden){
   setText('alertRange','Grenade  '+Math.ceil(nearest)+' m')
   el.style.setProperty('--bearing',angle+'rad')
  }
 }
 function bars(){
  const critical=player.hp>0&&player.hp<=30&&!prefs.immortal
  $('vitalsEdge').hidden=!critical
  if(critical&&elapsed>=beat){
   beat=elapsed+.59+.27*player.hp/30
   tone(80,42,.148,.139);tone(71,39,.108,.15,.188)
  }
  const meter=$('breathMeter'),air=typeof stride==='object'&&stride?stride:null
  meter.hidden=!air||!(air.swim||air.breath<.999)
  if(!meter.hidden){
   const pct=Math.ceil(clamp(air.breath??1)*100)
   meter.style.setProperty('--air',pct+'%');setText('airText',pct+'%')
   meter.classList.toggle('warning',pct<=25)
  }
  $('reloadDial').hidden=!reload
  if(reload)$('reloadDial').style.setProperty('--fill',clamp(1-reload/1.56)*360+'deg')
 }
 // Short, local replay from the actual game canvas. Only the last two seconds
 // are kept in a fixed ring. No video encoder, microphone or network transfer.
 const frames=[]
 let cursor=0,capturedAt=-1,replayId=0
 function capture(){
  if(elapsed-capturedAt<.13||collapse?.time>1.05)return
  if(!collapse&&!pings.size&&elapsed-lastDamage>2.1&&player.hp>30&&elapsed-capturedAt<.42)return
  capturedAt=elapsed
  let f=frames[cursor]
  if(!f){
   const canvas=document.createElement('canvas')
   canvas.width=384;canvas.height=216
   f=frames[cursor]={canvas,c:canvas.getContext('2d')}
  }
  const view=$('view'),w=view.width,h=view.height
  if(!w||!h)return
  const s=min(384/w,216/h)
  f.c.fillStyle='#0b0c0e';f.c.fillRect(0,0,384,216)
  f.c.drawImage(view,(384-w*s)/2,(216-h*s)/2,w*s,h*s)
  f.at=elapsed;cursor=(cursor+1)%16
 }
 function replay(){
  cancelAnimationFrame(replayId)
  const lost=state==='lost'&&$('title').textContent==='FALLEN'
  menu.classList.toggle('retryMenu',lost)
  $('lastView').hidden=!lost||!frames.length
  if(!lost)return
  setText('action','Retry')
  if(!frames.length)return
  const items=frames.filter(f=>f.at>=0&&capturedAt-f.at<2.4).sort((a,b)=>a.at-b.at)
  if(!items.length){$('lastView').hidden=true;return}
  const start=performance.now(),duration=max(.25,items.at(-1).at-items[0].at)
  const c=clip.getContext('2d')
  let lastImage
  function present(ms){
   if(state!=='lost'||menu.hidden)return
   const t=clamp((ms-start)/1000,0,duration)
   const frame=items.findLast(f=>f.at<=t+items[0].at)||items[0]
   if(frame!==lastImage){
    c.drawImage(frame.canvas,0,0,480,270);lastImage=frame
   }
   $('lastView').style.setProperty('--time',(t/duration*100)+'%')
   setText('lastTime',t.toFixed(1)+' / '+duration.toFixed(1)+' S')
   if(t<duration)replayId=requestAnimationFrame(present)
  }
  present(start)
 }
 new MutationObserver(()=>{endWheel();replay()}).observe(menu,{attributes:true,attributeFilter:['hidden']})
 $('start').addEventListener('click',e=>{
  if(state==='lost'&&basin?.ended&&menu.classList.contains('retryMenu')){
   e.stopImmediatePropagation();lobbyRetry()
  }
 },true)
 new MutationObserver(()=>{if(!$('nav').hidden)until=elapsed+3}).observe($('nav'),{attributes:true,attributeFilter:['hidden']})
 function frame(){
  if(state!=='play'){endWheel();return}
  if(session!==round||lastGame!==basin||elapsed<capturedAt){
   session=round;lastGame=basin;until=elapsed+3;beat=0;cursor=0;capturedAt=-1
   for(const f of frames)f.at=-1
   feed=[];$('feed').replaceChildren();pings.clear()
  }
  for(const [a,p] of pings)if(p.until<=elapsed||!a.hp)pings.delete(a)
  if(basin?.guest)for(const a of actors.slice(1))if(a.flare>0)ping(a)
  if(dial&&!enabled())endWheel()
  capture()
  if(collapse)return
  while(feed.length&&feed.at(-1).end<elapsed)feed.pop().el.remove()
  for(const entry of feed)entry.el.style.opacity=clamp((entry.end-elapsed)*3)
  const nowItem=weapon+'/'+propIndex+'/'+current()
  if(item!==nowItem||swap>.01||inspection>0){until=elapsed+3;item=nowItem}
  const show=elapsed<until||!!dial
  if(show!==visible){visible=show;hud.classList.toggle('recent',show)}
  hud.classList.toggle('tracking',!!(prefs.waypoint||intel||pings.size||basin?.duo))
  hud.classList.toggle('supplies',!$('pick').hidden||$('bagKey').classList.contains('lit'))
  hud.classList.toggle('checkingMagazine',inspection>.01||inspectWeight>.08)
  if(prefs.cameraStyle===2&&prefs.recording&&stampSecond!==Math.floor(elapsed)){
   stampSecond=Math.floor(elapsed)
   stamp.textContent=[Math.floor(stampSecond/3600),Math.floor(stampSecond/60)%60,stampSecond%60].map(n=>String(n).padStart(2,'0')).join(':')
  }
  bars();alert()
 }
 return {frame,ping,elimination,pings,palette,direction}
})()
