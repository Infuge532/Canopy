// PvP arena: 1v1 or 2v2 inside a round force field over the middle of the map.
// It shares nothing with Duo. `basin` is set with pvp on and duo, host and guest
// off, so every bot, camp, villager and co-op path stays out of it. The host only
// relays, keeps the score and hands out pickups. Each player owns their own health.
const flashRed=n=>{hurt=n}
const Arena=(()=>{
 const C={x:0,z:8},R=29,EDGE=R-.5,VERSION=24,WIN=10,DOWN=3,SAFE=1.5,COUNT=3
 // Midas lies in the middle of the ring and cannot be picked. Every other gun
 // can, Legendary and Mythic too. Their special powers work here
 // too (legendPowers.js), with the milder numbers in DUEL.
 const GOLD=10,barred=i=>i===GOLD,teamName=['Amber','Teal'],teamInk=[0xf0a13c,0x35c9c0],teamCss=['#f5b25c','#58ddd2']
 // Body damage per bullet or pellet. Heads take double, arms and legs three quarters.
 const bite=[34,30,21,100,62,15,13,37,26,80,95,50,13,150,40,50,17,54,14,22,30,40,25,27,41,70,13,85,30,82,92,26,21,28,24,65,40,30,13,60,19,42,24,30,11,17,27,11,120,30]
 const duelCard={11:'Two hits to the chest. The body crackles with lightning.',12:'Full auto shotgun. The last shell breathes fire.',13:'One hit anywhere. The body turns pitch black.',
  14:'Three hits. A kill makes you nearly invisible for 3 seconds.',15:'The round sticks in and blows up a second later.',32:'Every hit freezes a rival and slows them down.',33:'Every hit gives you health back.',
  34:'Every fourth hit calls down lightning.',35:'Opens a black hole that drags rivals in, then collapses.',
  36:'A hit holds a rival in place for half a second.',37:'Sets a rival on fire and lights up the area.',38:'Goes through thin walls and planks.',39:'A hit drags a rival toward you.',
  40:'Rounds bend toward the nearest rival.',41:'Rounds bounce off walls up to three times.',42:'Fires faster the longer you hold the trigger.',43:'Reloading leaves a copy of you behind.',
  44:'Each shot sends a wave that knocks rivals back.',45:'Rivals you hit glow through walls for your team.',46:'Missed rounds grow thorns that hurt rivals.',
  47:'Every pellet that hits splits into three more.',48:'Lightning strikes where the round lands and jumps to rivals nearby.',49:'Hold to charge, let go to drop a meteor.'},about=i=>duelCard[i]||gunCards[i].about
 const R2=room=>room.size*2
 let b=null,me=0,dome=null,life=0,bornAt=-9,shotAt=-9,startAt=-9,items=[],spots=null,picks=null,lastPose=0,batch=null,killer='',look=null
 const on=()=>!!basin?.pvp
 const live=()=>on()&&b?.phase==='play'
 const mine=()=>b?.players.get(me)
 const foes=()=>live()?[...b.players.values()].filter(p=>p.id!==me&&p.team!==mine()?.team&&p.avatar?.hp>0).map(p=>p.avatar):[]
 const others=()=>b?[...b.players.values()].filter(p=>p.id!==me):[]
 const inside=(x,z,r=EDGE)=>hypot(x-C.x,z-C.z)<=r
 function bound(x,z){
  const d=hypot(x-C.x,z-C.z)
  if(d<=EDGE)return [x,z]
  return [C.x+(x-C.x)*EDGE/d,C.z+(z-C.z)*EDGE/d]
 }

 // ---------- rooms of up to four, all joined to the host
 function link({host,code,onCode,onOpen,onMessage,onLeave,onFail}){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',label='canopy-arena-v1',limit=16384
  const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>alphabet[v&31]).join('')
  const lines=new Map();let peer,closed=false,timer,next=1,up=false
  const wait=(ms,msg)=>{clearTimeout(timer);timer=setTimeout(()=>fail(msg),ms)}
  function close(){
   if(closed)return
   closed=true;clearTimeout(timer);removeEventListener('pagehide',close)
   for(const l of lines.values())try{l.c.send('bye');l.c.close()}catch{}
   peer?.destroy()
  }
  function fail(msg){if(closed)return;close();onFail(msg)}
  function drop(id){
   const l=lines.get(id)
   if(!l||closed)return
   lines.delete(id);clearTimeout(l.timer);try{l.c.close()}catch{}
   if(host){if(l.open)onLeave(id)}else fail('The host closed the room.')
  }
  function accept(c){
   if(closed||c.label!==label||c.serialization!=='raw'||host&&lines.size>=3){c.close();return}
   const id=host?next++:0,l={c,open:false,credit:240,stamp:performance.now()}
   lines.set(id,l);l.timer=setTimeout(()=>{if(!l.open)drop(id)},25000)
   c.on('error',()=>drop(id));c.on('close',()=>drop(id))
   c.on('iceStateChanged',s=>{
    clearTimeout(l.timer)
    if(s==='failed'||s==='closed')drop(id);else if(s==='disconnected')l.timer=setTimeout(()=>drop(id),12000)
   })
   // A first message can arrive before this side hears that the line is open.
   const ready=()=>{if(l.open||closed)return;l.open=true;clearTimeout(l.timer);if(!host){up=true;clearTimeout(timer)}onOpen(id)}
   c.on('open',ready)
   c.on('data',text=>{
    if(closed||typeof text!=='string'||!lines.has(id))return
    ready()
    if(text==='bye')return drop(id)
    const t=performance.now();l.credit=min(300,l.credit+(t-l.stamp)*.2);l.stamp=t
    if(--l.credit<0||text.length>limit||text[0]!=='{')return
    let m;try{m=JSON.parse(text)}catch{return}
    if(m&&typeof m.t==='string')onMessage(m,id)
   })
  }
  function send(m,id){
   if(closed)return
   const text=JSON.stringify(m)
   for(const [k,l] of lines)if((id===undefined||id===k)&&l.open&&!((l.c.dataChannel?.bufferedAmount||0)>limit*8))try{l.c.send(text)}catch{drop(k)}
  }
  queueMicrotask(()=>{
   if(closed)return
   if(typeof window.Peer!=='function'||!window.RTCPeerConnection)return fail('Online play needs WebRTC.')
   const room=host?random():String(code||'').toUpperCase().replace(/[\s-]/g,'')
   if(room.length!==8||![...room].every(c=>alphabet.includes(c)))return fail('Enter the eight letters and numbers shown by the host.')
   addEventListener('pagehide',close);wait(20000,'Could not connect. Check the room code and your connection.')
   try{peer=new window.Peer(label+'-'+room+(host?'':'-guest-'+random()+random()),{secure:true,debug:0})}catch{return fail('Could not reach the room service.')}
   peer.on('error',e=>{
    if(closed||up&&!host)return
    if(host&&up&&!['network','server-error','socket-error','socket-closed'].includes(e.type))return
    if(host&&up)return
    fail(e.type==='peer-unavailable'?'Room not found. Check the code, and that both players have this version of Canopy.':'Could not reach the room service. Check your connection and try again.')
   })
   // Keep the host reachable, so a friend can still join or come back.
   peer.on('disconnected',()=>{if(host&&!closed&&up)setTimeout(()=>{if(!closed&&!peer.destroyed)try{peer.reconnect()}catch{}},1500)})
   peer.on('connection',c=>host?accept(c):c.close());peer.on('call',c=>c.close())
   peer.on('open',()=>{
    if(closed||host&&up)return
    if(host){up=true;clearTimeout(timer);onCode(room)}
    else accept(peer.connect(label+'-'+room,{label,serialization:'raw',reliable:true}))
   })
  })
  return {send,close,drop,get lines(){return lines.size}}
 }

 function open(mode,code,name){
  const isHost=mode==='pvp-host',ticket=roomTicket
  leaveBasin();state='menu'
  me=0;life=0;items=[]
  basin=b={pvp:true,duo:false,host:false,guest:false,isHost,code,name,players:new Map(),size:1,phase:'lobby',score:[0,0],
   clock:0,day:1,team:0,spawned:0,wait:0,ready:true,paused:false,ended:false,last:performance.now(),lastLight:0,endDelay:0}
  const mineRoom=b,here=()=>basin===mineRoom&&roomTicket>ticket
  const fail=msg=>{if(here())toBasinMenu(msg)}
  if(isHost)b.players.set(0,{id:0,name,team:0,ready:false,kills:0,deaths:0})
  lobbyStatus(isHost?'Opening your arena…':'Looking for the arena…')
  basinLink=b.link=link({host:isHost,code,onFail:fail,
   onCode:c=>{if(!here())return;b.code=c;b.ping=performance.now();showRoom()},
   onOpen:()=>{if(here()&&!isHost)b.link.send({t:'hi',v:VERSION,name})},
   onLeave:id=>{if(here())gone(id)},
   onMessage:(m,id)=>{if(here())isHost?hostGets(m,id):guestGets(m)}})
  basinTimer=setInterval(beat,50)
 }
 function close(){
  if(!b)return
  for(const p of b.players.values())stowAvatar(p)
  for(const i of items)if(i.g)scene.remove(i.g)
  items=[];b=null
  if(dome)dome.visible=false
  for(const f of foxes)f.root.visible=true
  $('pvpRoom').hidden=$('pvpHud').hidden=true;$('pvpFeed').replaceChildren();$('mode').hidden=false;$('downKey').hidden=false
 }

 // ---------- messages
 const cleanName=n=>typeof n==='string'&&/^[A-Za-z0-9_-]{2,16}$/.test(n)
 const roster=()=>[...b.players.values()].map(p=>({id:p.id,name:p.name,team:p.team,ready:p.ready,kills:p.kills,deaths:p.deaths}))
 function pushRoom(){if(b?.isHost){b.link.send({t:'room',code:b.code,size:b.size,phase:b.phase,score:b.score,players:roster()});paintRoom()}}
 function say(m){if(!b)return;if(b.isHost){b.link.send({...m,f:0});both(m,0)}else b.link.send(m)}
 function hostGets(m,id){
  const p=b.players.get(id)
  if(m.t==='hi'){
   if(p)return
   if(m.v!==VERSION||!cleanName(m.name)){b.link.send({t:'no',why:'Both players need the same version of Canopy.'},id);return}
   if(b.phase==='play'||b.players.size>=R2(b)){b.link.send({t:'no',why:b.phase==='play'?'That match has already started.':'That room is full.'},id);return}
   const count=t=>[...b.players.values()].filter(q=>q.team===t).length
   b.players.set(id,{id,name:m.name,team:count(0)<=count(1)?0:1,ready:false,kills:0,deaths:0})
   b.link.send({t:'you',id},id);pushRoom();tone(520,780,.08,.14);return
  }
  if(!p)return
  if(m.t==='set'&&b.phase!=='play'){if(typeof m.ready==='boolean')p.ready=m.ready;if(m.swap)swapTeam(p);pushRoom();return}
  if(m.t==='take'){grant(m.i,id);return}
  if(['pose','shot','hit','died','door','power'].includes(m.t)){m.f=id;for(const q of b.players.keys())if(q&&q!==id)b.link.send(m,q);both(m,id)}
 }
 function guestGets(m){
  if(m.t==='no'){toBasinMenu(String(m.why||'Could not join that room.').slice(0,90));return}
  if(m.t==='you'&&Number.isInteger(m.id)){me=m.id;return}
  if(m.t==='room'&&Array.isArray(m.players)&&m.players.length<=4){
   const seen=new Set(),was=b.phase
   for(const r of m.players){
    if(!Number.isInteger(r?.id)||!cleanName(r.name)||![0,1].includes(r.team))continue
    seen.add(r.id);const p=b.players.get(r.id)||{};b.players.set(r.id,Object.assign(p,{id:r.id,name:r.name,team:r.team,ready:!!r.ready,kills:r.kills|0,deaths:r.deaths|0}))
   }
   for(const [id,p] of b.players)if(!seen.has(id)){stowAvatar(p);b.players.delete(id)}
   b.code=String(m.code).slice(0,8);b.size=m.size===2?2:1;b.score=[m.score?.[0]|0,m.score?.[1]|0]
   if(m.phase!=='play')b.phase=m.phase==='over'?'over':'lobby'
   if(was==='play'&&m.phase==='lobby'){leavePlay();toast('The other side left')}
   else if($('pvpRoom').hidden&&b.phase!=='play')showRoom();else paintRoom()
   return
  }
  if(m.t==='start'){begin(m);return}
  if(m.t==='item'){setItem(m);return}
  if(m.t==='end'){finish(m);return}
  if(Number.isInteger(m.f)&&m.f!==me)both(m,m.f)
 }
 // Things every machine reacts to, whoever they came from.
 function both(m,id){
  const p=b.players.get(id);if(!p)return
  const own=id===me
  if(m.t==='pose'){if(!own)readPose(p,m);return}
  if(m.t==='shot'){if(!own)hearShot(p,m);return}
  if(m.t==='door'){if(!own&&Number.isInteger(m.i)&&shutters[m.i])setDoor(shutters[m.i],m.open===true,true);return}
  if(m.t==='power'){if(!own)LegendPowers.arena(p,m);return}
  if(m.t==='hit'&&!own&&m.to!==me&&m.w===LegendPowers.FROST){const a=b.players.get(m.to)?.avatar;if(a?.hp>0)LegendPowers.chill(a)}
  if(m.t==='hit'){if(m.to===me&&m.life===life&&Number.isFinite(m.n)&&p.team!==mine()?.team)wound(clamp(m.n,0,400),p,m);return}
  if(m.t==='died'){
   const by=b.players.get(m.by)
   if(!own&&p.avatar){LegendPowers.forget(p.avatar);fall(p,by);LegendKills.duel(p.avatar,m.w)}
   if(m.by===me&&by!==p&&m.w===LegendPowers.WRAITH)LegendPowers.ghostOn()
   feed(by,p,m.w,m.head)
   if(m.by===me&&by!==p){kills++;hit=.3;$('mark').style.color='#ff642b';toast('You got '+p.name);tone(860,210,.13,.16)}
   if(b.isHost&&b.phase==='play'){
    p.deaths++;if(by&&by!==p)by.kills++
    b.score[by&&by!==p?by.team:1-p.team]++
    pushRoom()
    const won=b.score.findIndex(n=>n>=WIN)
    if(won>=0){const e={t:'end',won,score:b.score};b.link.send(e);finish(e)}
   }
  }
 }
 function gone(id){
  const p=b.players.get(id);if(!p)return
  stowAvatar(p);b.players.delete(id)
  if(b.phase==='play'&&[0,1].some(t=>![...b.players.values()].some(q=>q.team===t))){b.phase='lobby';b.score=[0,0];for(const q of b.players.values())q.ready=false;leavePlay();toast(p.name+' left the match')}
  pushRoom()
 }
 function swapTeam(p){
  const to=1-p.team
  if([...b.players.values()].filter(q=>q.team===to).length<b.size)p.team=to
 }

 // ---------- a match
 function start(){
  if(!b?.isHost||!canStart())return
  b.score=[0,0];for(const p of b.players.values())p.kills=p.deaths=0
  const kinds=[2,3,4,5,6,7,8,9];for(let i=kinds.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]]}
  pushRoom();const m={t:'start',kinds};b.link.send(m);begin(m)
 }
 const canStart=()=>b&&b.players.size>1&&[0,1].every(t=>[...b.players.values()].some(p=>p.team===t))&&[...b.players.values()].every(p=>p.ready)
 function begin(m){
  if(!mine())return
  b.phase='play';b.score=[0,0];$('pvpRoom').hidden=true;$('menu').hidden=true
  lobbyHide();state='menu';entrance=0;picks=loadPicks()
  for(const p of others())dress(p)
  requestPlay(true)
  startAt=elapsed;kills=0
  layItems(Array.isArray(m.kinds)?m.kinds:[])
  $('mode').hidden=$('survival').hidden=$('stat').hidden=true;$('pvpHud').hidden=false;$('pvpFeed').replaceChildren()
  paintScore();tone(392,588,.12,.3)
 }
 // Called from the round reset, in place of patrols and a co-op start.
 function reset(){
  for(const a of actors.slice(1)){a.hp=0;a.root.visible=a.shadow.visible=false;releaseRagdoll(a);a.fall=null;a.post=null;a.roving=false}
  fieldHealth.newRun();setBasinLight(.2)
  for(const o of gear)o.g.visible=false
  for(const f of foxes){f.alive=false;f.root.visible=false}
  for(const c of Crates.all.values())c.g.visible=false
  if(typeof forestBears!=='undefined')for(const o of forestBears)o.root.visible=false
  force().visible=true
  for(const p of others())if(p.avatar){hideKnife(p.avatar);p.avatar.replica=p.avatar.sample=null;p.avatar.hp=0;p.avatar.root.visible=p.avatar.shadow.visible=false}
  if(b.phase==='play')spawn(true)
 }
 function free(x,z){
  if(!inside(x,z,EDGE-1.2)||bank(x,z)<.9||reserved(x,z,1)||stairY(x,z)<.08)return false
  return !solids.some(o=>o.top>stairY(x,z)+.2&&hypot(o.x-x,o.z-z)<o.r+.7)
 }
 function findSpots(){
  if(spots)return spots
  spots=[]
  for(let i=0;i<36;i++)for(const r of [26,24.5,23,21.5,20,18,16,14]){
   const a=i*TAU/36,x=C.x+r*cos(a),z=C.z+r*sin(a)
   if(free(x,z)){spots.push([x,z]);break}
  }
  return spots
 }
 function spawn(first){
  const list=findSpots(),team=mine()?.team||0,side=team?1:-1
  const pals=others().filter(p=>p.team===team),index=pals.filter(p=>p.id<me).length
  let spot
  if(first)spot=[...list].sort((p,q)=>side*(q[0]-p[0])+(abs(p[1]-C.z)-abs(q[1]-C.z))*.5)[index]
  else{
   const foe=foes().map(a=>a.root.position)
   const far=([x,z])=>foe.length?Math.min(...foe.map(p=>hypot(p.x-x,p.z-z))):0
   const best=[...list].sort((p,q)=>far(q)-far(p));spot=best[Math.floor(Math.random()*min(5,best.length))]
  }
  const [x,z]=spot||[C.x+side*18,C.z]
  releaseRagdoll(player);collapse=null;player.recovery=null
  place(player,x,z);player.hp=100;life++;bornAt=elapsed;hunger=100;bleedOff()
  fieldHealth.reset(true);lastDamage=-10;window.setTimeout(()=>{if(on())$('startGrace').hidden=true})
  sanitize();jump=up=0;stance=1;landing=stagger=lateral=0;crouchLatch=false
  yaw=Math.atan2(x-C.x,z-C.z);pitch=0
  overlay.visible=player.root.visible=player.shadow.visible=true
  $('down').hidden=true;$('blackout').style.opacity=$('dmg').style.opacity='0';flashRed(0)
  if(state==='play')$('hud').hidden=hideHUD
  arm();updatePlayer(0)
 }
 const bleedOff=()=>{player.bleeding=0;clearCondition(player)}
 function arm(){
  picks??=loadPicks()
  meleeFX=null;reload=0;swap=0;useFX=null;unarmed=false
  // Duels use stock guns: parts and tune-ups from another game stay out.
  if(typeof Gunsmith!=='undefined')Gunsmith.reset()
  Arsenal.arm(picks);propReset()
  for(let i=0;i<propStock.length;i++)propStock[i]=propCapacity[i]
  ammo=propCapacity[0];weapon=2;dressings=2
  loadout.splice(0,5,picks[0]??null,picks[1]??null,picks[2]??null,'aid',null)
  if(picks[0]!==0)chooseVariant(picks[0])
  swap=.2
 }
 function finish(m){
  if(!b)return
  b.phase='over';b.won=m.won===1?1:0;b.score=[m.score?.[0]|0,m.score?.[1]|0]
  for(const p of b.players.values())p.ready=false
  leavePlay();if(b.isHost)pushRoom()
 }
 function leavePlay(){
  sanitize();captured=false;state='menu'
  if(document.pointerLockElement)document.exitPointerLock()
  releaseRagdoll(player);collapse=null;player.recovery=null;place(player,...startPos());overlay.visible=false
  for(const p of b.players.values())stowAvatar(p)
  for(const i of items)if(i.g)scene.remove(i.g)
  items=[];if(dome)dome.visible=false
  $('hud').hidden=$('menu').hidden=$('down').hidden=$('pvpHud').hidden=true;$('blackout').style.opacity=$('dmg').style.opacity='0'
  showRoom()
 }

 // ---------- other players
 function dress(p){
  if(!p.avatar){
   const spare=pool.pop()
   if(spare)p.avatar=spare
   else{const a=soldier(player.ambushModel);actors.splice(actors.indexOf(a),1);a.partner=true;a.rival=true;dressPatrolProp(a);p.avatar=a}
  }
  const a=p.avatar,ink=new T.Color(teamInk[p.team]);a.who=p
  a.helmet?.traverse(o=>{
   if(!o.isMesh)return
   const list=Array.isArray(o.material)?o.material:[o.material]
   o.userData.plain??=list
   const dyed=o.userData.plain.map(m=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.color?.lerp(ink,.8);if(c.emissive){c.emissive.copy(ink);c.emissiveIntensity=.12}return c})
   o.material=Array.isArray(o.material)?dyed:dyed[0]
  })
  a.hp=0;a.root.visible=a.shadow.visible=false;a.replica=a.sample=null
 }
 const pool=[]
 function stowAvatar(p){
  const a=p.avatar;if(!a)return
  LegendPowers.forget(a);LegendKills.clear(a)
  releaseRagdoll(a);hideKnife(a);a.fall=null;a.hp=0;a.root.visible=a.shadow.visible=false;a.replica=a.sample=null;p.avatar=null;pool.push(a)
 }
 function readPose(p,m){
  const a=p.avatar,r=m.p
  if(!a||b.phase!=='play'||!validRow(r))return
  if(!r[4]){if(a.hp>0)fall(p,null);return}
  if(a.hp<=0||a.generation!==r[5]){
   if(a.fallenLife===r[5])return
   releaseRagdoll(a);place(a,r[0],r[2]);a.root.rotation.y=r[3];a.generation=r[5];a.replica=null;clearCondition(a)
  }
  queueMotion(a,r);a.replica=r;a.hp=r[4]
  a.viewIndex=Number.isInteger(m.g)&&gunCards[m.g]?m.g:0;a.reloadPose=Number.isFinite(m.r)?clamp(m.r):0
  a.prone=Number.isFinite(m.l)?clamp(m.l):0;readGesture(a,m.a)
 }
 function fall(p,by){
  const a=p.avatar
  if(!a||a.hp<=0)return
  a.hp=0;a.fallenLife=a.generation;a.replica=a.sample=null;hideKnife(a)
  startFall(a,by?.id===me?player:by?.avatar||player)
 }
 function moveAvatars(dt){
  for(const p of others()){
   const a=p.avatar;if(!a)continue
   if(a.fall){poseFall(a,dt);continue}
   if(a.hp<=0||!a.replica)continue
   interpolateMotion(a,dt);const q=a.root.position;[q.x,q.z]=bound(q.x,q.z)
   animateActor(a,dt,clamp(a.replica[6],0,7));remoteVariant(a,a.viewIndex||0,a.reloadPose||0)
   if(a.prone)applyProneBody(a,a.prone)
  }
 }
 function hearShot(p,m){
  const a=p.avatar,ok=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
  if(!a||state!=='play'||!gunCards[m.w]||!Array.isArray(m.to))return
  a.flare=.06
  const from=a.prop?.visible?a.prop.localToWorld(new V(0,.01,-.59)):eye(a)
  for(const v of m.to.slice(0,4))if(ok(v)){const to=new V(...v);trace(from,to);if(to.distanceTo(camera.position)<3)fieldHearing.flyby(from,to)}
  const d=from.distanceTo(camera.position),right=new V(1,0,0).applyQuaternion(camera.quaternion)
  fxShot(true,clamp(right.dot(from.clone().sub(camera.position).normalize()),-1,1),2.2*gunLoud[m.w]/(1+d*.05),m.w)
 }

 // ---------- shooting each other
 // One pull of the trigger is sent once, with every pellet added up.
 function fired(to,gun){
  if(!live())return
  shotAt=elapsed
  const s=sendShot();s.w=gun;if(s.to.length<4)s.to.push(to.toArray().map(n=>+n.toFixed(2)))
 }
 function sendShot(){
  if(!batch){batch={to:[],w:0,hits:new Map()};queueMicrotask(()=>{
   const s=batch;batch=null;if(!live())return
   if(s.to.length)say({t:'shot',w:s.w,to:s.to})
   for(const h of s.hits.values())say(h)
  })}
  return batch
 }
 function power(gun,amount,distance){
  const fade=gunPower(41,gun,distance,1000)/gunPower(41,gun,0,1000)
  return (bite[gun]??0)*(amount===105?2:amount===28?.75:1)*fade
 }
 function strike(a,amount,point,surface,gun,melee){
  const p=a.who
  if(!live()||!p||a.hp<=0)return
  let n
  if(melee){const f=a.root.rotation.y,to=a.root.position.clone().sub(player.root.position).setY(0).normalize();n=to.dot(new V(-sin(f),0,-cos(f)))>.45?120:55}
  else n=power(gun,amount,point.distanceTo(camera.position))
  if(!melee)LegendPowers.duelHit(a,gun)
  const s=sendShot(),old=s.hits.get(p.id)||{t:'hit',to:p.id,life:a.generation,n:0,w:melee?-1:gun,head:false}
  old.n=+(old.n+n).toFixed(1);old.head||=amount===105&&!melee;s.hits.set(p.id,old)
  hit=.19;$('mark').style.color=amount===105?'#ffce4a':'#fff';tone(amount===105?760:550,210,.1,.1)
  impactMotion(a,player,point,n);bloodHit(a,n,player,point,surface)
 }
 // Damage from a power: a blast, fire, lightning or a black hole.
 function harm(a,n,gun){
  const p=a?.who
  if(!live()||!p||a.hp<=0||!(n>=1)||p.team===mine()?.team)return
  say({t:'hit',to:p.id,life:a.generation,n:+n.toFixed(1),w:gun,head:false})
  hit=.19;$('mark').style.color='#fff'
  impactMotion(a,player,null,n)
 }
 const sendPower=m=>{if(live()){shotAt=elapsed;say({t:'power',...m})}}
 const teamOf=id=>b?.players.get(id)?.team
 // Only ever called for this player, so health cannot drift between machines.
 function wound(n,p,m){
  if(!live()||player.hp<=0||elapsed-bornAt<SAFE&&shotAt<bornAt||elapsed-startAt<COUNT)return
  const source=p?.avatar||null
  if(m?.w===LegendPowers.FROST)LegendPowers.chill(player)
  LegendPowers.wounded(m?.w,source)
  player.hp=max(0,player.hp-n);lastDamage=elapsed;flashRed(.76)
  if(source)impactMotion(player,source,null,n)
  fieldHealth.notice(source,null)
  if(player.hp>0)return
  killer=p&&p.id!==me?p.name:'';if(restingAt)restingAt=null
  resetRoll();firstPersonFall();if(m?.w===-1&&source)collapse.killer=source;$('downCause').textContent=killer?'Killed by '+killer+(m?.w>=0?'  ·  '+gunCards[m.w].name:'  ·  Knife'):''
  say({t:'died',by:p?.id??me,w:m?.w??-2,head:!!m?.head})
 }

 // ---------- guns and bandages in the houses
 function layItems(kinds){
  for(const i of items)if(i.g)scene.remove(i.g)
  // The tables, shelves and crates that hold field supplies in other modes.
  const at=gear.filter(o=>inside(o.g.position.x,o.g.position.z,EDGE-1)).map(o=>o.g.position)
  const homes=camps.filter(c=>inside(c.x,c.z,EDGE-3)),spread=[]
  for(const c of homes)for(const p of at.filter(p=>abs(p.x-c.x)<4.2&&abs(p.z-c.z)<4.6).slice(0,3))spread.push({c,p})
  const firsts=homes.map(c=>spread.find(s=>s.c===c)).filter(Boolean),rest=spread.filter(s=>!firsts.includes(s))
  let n=0
  items=[...firsts,...rest].map((s,i)=>{
   const gun=kinds.length&&(i<firsts.length||n<kinds.length&&i%2)?kinds[n++%kinds.length]:'aid'
   return {kind:gunCards[gun]||gun==='aid'?gun:'aid',p:s.p.clone(),up:true}
  })
  // Midas lies in the open, in the middle of the ring.
  let spot=[C.x,C.z];for(let i=0;i<200;i++){const a=i*2.4,r=.32*sqrt(i);if(free(C.x+r*cos(a),C.z+r*sin(a))){spot=[C.x+r*cos(a),C.z+r*sin(a)];break}}
  items.push({kind:GOLD,p:new V(spot[0],stairY(...spot)+.05,spot[1]),up:true})
  for(const i of items)show(i)
 }
 function show(i){
  const g=i.g=group(scene,i.p.x,i.p.y,i.p.z)
  if(i.kind==='aid')supplyArt(g,'aid')
  else{
   const o=i.kind<4?viewModels[i.kind].clone():Arsenal.worldModel(i.kind);o.visible=true
   // Laid on its side by a parent: the older models carry a turn of their own.
   const lie=group(g),side=group(lie);side.rotation.z=PI/2;side.add(o)
   // The box below is in world space, and three.js does not refresh the parents for it.
   g.updateWorldMatrix(true,true)
   const box=new T.Box3().setFromObject(o),mid=box.getCenter(new V()).sub(i.p)
   side.position.sub(new V(mid.x,box.min.y-i.p.y-.01,mid.z));lie.rotation.y=.9+i.p.x
  }
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:i.kind===GOLD?0xffc94d:i.kind==='aid'?0xff8f7a:0x9ff5dc,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.35}))
  halo.position.y=.12;halo.scale.setScalar(i.kind===GOLD?1.5:.9);g.add(halo);i.halo=halo;g.visible=i.up
 }
 const label=i=>i.kind==='aid'?'bandages':gunCards[i.kind].name
 function prompt(){
  look=null
  if(!live()||collapse||player.hp<=0)return
  let best=2.6
  for(const i of items){
   if(!i.up)continue
   const v=i.p.clone().sub(camera.position),d=v.length()
   if(d>=best||v.normalize().dot(forward())<.55)continue
   best=d;look=i
  }
  if(!look)return
  roomFocus=null;nearItem=null
  $('pick').hidden=false;setText('interactKey',keyName('KeyE'))
  setText('pickName',look.kind!=='aid'&&Arsenal.has(look.kind)?'You already have the '+label(look):'Take '+label(look))
 }
 function use(){
  if(!live()||!look?.up||look.kind!=='aid'&&Arsenal.has(look.kind))return false
  const i=items.indexOf(look)
  if(b.isHost)grant(i,me);else b.link.send({t:'take',i})
  return true
 }
 function grant(i,id){
  const o=items[i]
  if(!o?.up||!live())return
  o.back=performance.now()+(o.kind===GOLD?60000:25000)
  const m={t:'item',i,up:false,by:id};b.link.send(m);setItem(m)
 }
 function setItem(m){
  const o=items[m.i];if(!o)return
  o.up=m.up===true;if(o.g)o.g.visible=o.up
  if(o.up||m.by===undefined)return
  if(m.by===me&&player.hp>0){
   tone(616,894,.165,.12)
   if(o.kind==='aid'){dressings=min(5,dressings+2);toast('Bandages  ×2')}
   else{Arsenal.give(o.kind);toast(gunCards[o.kind].name+'   /   Key '+slotKey(loadout.indexOf(o.kind)))}
  }else if(o.kind===GOLD)toast((b.players.get(m.by)?.name||'Someone')+' has the Midas')
 }

 // ---------- the force field
 function force(){
  if(dome)return dome
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   uniforms:{t:{value:0},eye:{value:new V()},R:{value:R}},
   vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 p;uniform float t,R;uniform vec3 eye;
    float hex(vec2 u){u=abs(u);return max(dot(u,vec2(.5,.8660254)),u.x);}
    void main(){
     vec2 u=vec2(atan(p.z,p.x)*R,p.y)/1.6;
     vec2 s=vec2(1.,1.7320508),a=mod(u,s)-s*.5,b=mod(u-s*.5,s)-s*.5,c=dot(a,a)<dot(b,b)?a:b;
     float line=smoothstep(.43,.495,hex(c)),near=1.-smoothstep(1.5,11.,distance(p,eye));
     float low=exp(-max(p.y,0.)*.16),sweep=pow(.5+.5*sin(p.y*.55-t*1.5),10.);
     float k=.05*low+line*(.10*low+.05*sweep+.5*near*near)+.10*near*near+.5*exp(-abs(p.y-.4)*2.2)*.35;
     gl_FragColor=vec4(mix(vec3(.16,.85,.78),vec3(.75,1.,.95),line*near)*k,1.);
    }`})
  dome=new T.Mesh(new T.SphereGeometry(R,96,40),mat);dome.position.set(C.x,0,C.z);dome.renderOrder=9;dome.frustumCulled=false;dome.name='PvP force field'
  scene.add(dome);return dome
 }

 // ---------- each tick and each network beat
 function step(dt){
  if(!live())return
  b.clock=0
  moveAvatars(dt)
  const p=player.root.position
  if(!inside(p.x,p.z,EDGE+.01)){[p.x,p.z]=bound(p.x,p.z)}
  if(dome){dome.material.uniforms.t.value=elapsed;dome.material.uniforms.eye.value.copy(camera.position).sub(dome.position)}
  for(const i of items)if(i.halo&&i.up)i.halo.material.opacity=.26+.14*sin(elapsed*3+i.p.x)
  if(collapse){
   const left=Math.ceil(DOWN-collapse.time);setText('downText',left>0?'BACK IN '+left:'');$('downKey').hidden=true;$('blackout').style.opacity=0
   if(collapse.time>=DOWN)spawn(false)
  }
 }
 function frame(){
  if(!live())return
  const left=Math.ceil(COUNT-(elapsed-startAt)),el=$('pvpCount')
  el.hidden=left<=0||state!=='play';if(left>0)setText('pvpCount',String(left))
  paintTags()
 }
 function beat(){
  if(!b)return
  const now=performance.now()
  if(b.phase!=='play')return
  if(b.isHost)items.forEach((o,i)=>{if(!o.up&&o.back&&now>o.back){o.back=0;const m={t:'item',i,up:true};b.link.send(m);setItem(m)}})
  if(player.hp<=0&&now-lastPose<400)return
  lastPose=now
  const row=avatarRow(player);row[4]=max(0,min(100,row[4]));row[5]=life;if(state!=='play')row[6]=0
  say({t:'pose',p:row,a:localGesture().map(v=>Math.round(v*1000)/1000),g:propIndex,r:reload?+(clamp(1-reload/1.56)).toFixed(2):0,l:+stride.prone.toFixed(2)})
 }
 const locked=()=>live()&&(elapsed-startAt<COUNT||player.hp<=0)

 // ---------- score, kill feed, team-mate name tags
 function paintScore(){
  const own=mine();if(!b||!own)return
  const t=own.team,names=k=>[...b.players.values()].filter(p=>p.team===k).map(p=>p.id===me?'You':p.name).join(' + ')||'…'
  setText('pvpUs',names(t));setText('pvpThem',names(1-t));setText('pvpScore',b.score[t]+' : '+b.score[1-t])
  $('pvpHud').style.setProperty('--us',teamCss[t]);$('pvpHud').style.setProperty('--them',teamCss[1-t])
 }
 function feed(by,p,gun,head){
  const row=document.createElement('div'),part=(text,css)=>{const s=document.createElement('span');s.textContent=text;if(css)s.style.color=css;row.append(s)}
  if(by&&by!==p)part(by.name,teamCss[by.team])
  part(gun>=0&&gunCards[gun]?gunCards[gun].name+(head?' · head':''):gun===-1?'Knife':'fell');part(p.name,teamCss[p.team])
  $('pvpFeed').prepend(row);while($('pvpFeed').childElementCount>4)$('pvpFeed').lastChild.remove()
  setTimeout(()=>row.remove(),6000)
 }
 function paintTags(){
  const el=$('pvpMate'),pal=others().find(p=>p.team===mine()?.team&&p.avatar?.hp>0)
  const pos=pal&&pal.avatar.root.position.clone().add(new V(0,2.05,0)).project(camera)
  el.hidden=!pal||pos.z>1||abs(pos.x)>.97||abs(pos.y)>.94||!!collapse
  if(!el.hidden){el.style.left=50+pos.x*50+'%';el.style.top=50-pos.y*50+'%';el.style.color=teamCss[pal.team];setText('pvpMate','◆ '+pal.name+'  '+Math.ceil(pal.avatar.hp))}
 }
 const pins=()=>live()?others().filter(p=>p.team===mine()?.team&&p.avatar?.hp>0).map(p=>({x:p.avatar.root.position.x,z:p.avatar.root.position.z,glyph:'●',ink:teamCss[p.team],name:p.name})):[]

 // ---------- the room and loadout screen
 const KEEP='canopy-arena-loadout'
 function loadPicks(){
  let l;try{l=JSON.parse(localStorage.getItem(KEEP))}catch{}
  l=Array.isArray(l)?[...new Set(l)].filter(i=>Number.isInteger(i)&&gunCards[i]&&!barred(i)).slice(0,3):[]
  return l.length?l:[0,5,4]
 }
 function pick(i){
  picks??=loadPicks()
  if(barred(i))return
  const at=picks.indexOf(i)
  if(at>=0){if(picks.length===1){setText('pvpStatus','Keep at least one gun');return}picks.splice(at,1)}
  else if(picks.length<3)picks.push(i);else{picks[2]=i}
  try{localStorage.setItem(KEEP,JSON.stringify(picks))}catch{}
  tone(at>=0?430:620,at>=0?330:880,.05,.09);paintRoom()
 }
 function showRoom(){
  if(!b)return
  picks=loadPicks();lobbyHide();$('menu').hidden=$('hud').hidden=true;state='menu';overlay.visible=false
  prepareKitIcons();$('pvpRoom').hidden=false;paintRoom();$('pvpRoom').scrollTop=0;$('pvpReady').focus({preventScroll:true})
 }
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 const photo=i=>{const box=make('div','pvpPic');if(kitPhotos['gun'+i]){const im=make('img');im.alt='';im.draggable=false;im.src=kitPhotos['gun'+i];box.append(im)}return box}
 function paintRoom(){
  if(!b)return
  paintScore()
  if($('pvpRoom').hidden)return
  const own=mine(),two=b.size===2,over=b.phase==='over',focus=document.activeElement?.dataset?.pvp
  setText('pvpTitle',over?(b.won===own?.team?'You win':'You lose'):'Pick your guns')
  setText('pvpSub',over?b.score[own?.team||0]+' : '+b.score[1-(own?.team||0)]+'   ·   Press Ready for a rematch':'You start every life with these three. More guns are lying in the houses.')
  setText('pvpCode',b.code||'········')
  for(const [id,n] of [['pvpOne',1],['pvpTwo',2]]){$(id).setAttribute('aria-pressed',String(b.size===n));$(id).disabled=!b.isHost||n===1&&b.players.size>2}
  const teams=$('pvpTeams');teams.replaceChildren()
  for(const t of [0,1]){
   const box=make('div','pvpTeam');box.style.setProperty('--team',teamCss[t]);box.append(make('h3','',teamName[t]))
   const list=[...b.players.values()].filter(p=>p.team===t)
   for(let k=0;k<b.size;k++){
    const p=list[k],row=make('div','pvpPlayer'+(p?'':' open'));row.append(make('b','',p?p.name+(p.id===me?' (you)':''):'Waiting for a player'))
    if(p)row.append(make('span',p.ready?'ok':'',p.ready?'Ready':over?p.kills+' / '+p.deaths:'Choosing'));box.append(row)
   }
   teams.append(box)
  }
  $('pvpSwap').hidden=!two
  const slots=$('pvpSlots');slots.replaceChildren()
  for(let k=0;k<3;k++){
   const i=picks[k],card=make('button','pvpSlot'+(i===undefined?' empty':''));card.type='button';card.dataset.pvp='slot'+k;card.append(make('kbd','',keyName('Digit'+(k+2))))
   if(i===undefined)card.append(make('p','','Empty. Pick a gun below.'))
   else{
    card.append(photo(i),make('b','',gunCards[i].name));const bars=make('div','pvpBars')
    for(const [n,v] of Arsenal.bars(i)){const r=make('i','',n),u=make('u');u.style.setProperty('--v',Math.round(v*100)+'%');r.append(u);bars.append(r)}
    card.append(bars);card.setAttribute('aria-label','Remove '+gunCards[i].name);card.onclick=()=>pick(i)
   }
   card.disabled=!!own?.ready||i===undefined;slots.append(card)
  }
  const grid=$('pvpGuns');grid.replaceChildren()
  let tier=-1
  const order=gunCards.map((c,i)=>[c,i]).sort((p,q)=>gunTier[q[1]]-gunTier[p[1]]||p[1]-q[1])
  order.forEach(([c,i])=>{
   if(gunTier[i]!==tier){tier=gunTier[i];grid.append(make('h3','pvpTier t'+tier,tierNames[tier]))}
   const card=make('button','pvpGun'+(i===GOLD?' gold':gunTier[i]===6?' mythic':gunTier[i]===5?' legendary':''));card.type='button';card.dataset.pvp='gun'+i;card.title=about(i)
   card.append(photo(i),make('b','',c.name),make('small','',i===GOLD?'Find it in the arena':about(i)))
   const at=picks.indexOf(i);card.setAttribute('aria-pressed',String(at>=0));if(at>=0)card.append(make('em','',String(at+1)))
   card.disabled=!!own?.ready||barred(i);card.onclick=()=>pick(i);grid.append(card)
  })
  const n=b.players.size,waiting=[...b.players.values()].filter(p=>!p.ready&&p.id!==me).map(p=>p.name)
  setText('pvpReady',own?.ready?(b.isHost&&canStart()?'Start match':'Change guns'):'Ready')
  setText('pvpStatus',n<2?'Send your friend the room code':!canStart()?(own?.ready?(waiting.length?'Waiting for '+waiting.join(' and '):'Both sides need a player'):'Press Ready when your guns are set'):b.isHost?'Everyone is ready':'Waiting for the host to start')
  if(focus)document.querySelector('#pvpRoom [data-pvp="'+focus+'"]')?.focus({preventScroll:true})
 }
 function change(o){
  const p=mine();if(!p||b.phase==='play')return
  if(b.isHost){if('ready' in o)p.ready=o.ready;if(o.swap)swapTeam(p);pushRoom()}else b.link.send({t:'set',...o})
 }
 $('pvpReady').onclick=()=>{const p=mine();if(!p)return;if(p.ready&&b.isHost&&canStart())start();else change({ready:!p.ready})}
 $('pvpSwap').onclick=()=>change({swap:true})
 $('pvpLeave').onclick=()=>toBasinMenu()
 $('pvpCopy').onclick=async()=>{try{await navigator.clipboard.writeText(b.code);setText('pvpCopy','Copied');setTimeout(()=>setText('pvpCopy','Copy'),1400)}catch{}}
 for(const [id,n] of [['pvpOne',1],['pvpTwo',2]])$(id).onclick=()=>{
  if(!b?.isHost||b.phase==='play')return
  b.size=n;for(const p of b.players.values())p.ready=false
  if(n===1){const l=[...b.players.values()];l.forEach((p,i)=>p.team=i%2)}
  pushRoom()
 }
 // A guest's match starts without a click of theirs, so take the mouse on the first one.
 addEventListener('mousedown',()=>{if(live()&&state==='play'&&!document.pointerLockElement)try{$('view').requestPointerLock?.()?.catch?.(()=>{})}catch{}})

 return {C,R,on,live,bound,foes,others,open,close,reset,step,frame,fired,strike,harm,sendPower,teamOf,wound,prompt,use,locked,pins,begin,pick,doorMoved:d=>say({t:'door',i:d.id,open:d.open}),spawn,power,paintRoom,
  get items(){return items},get room(){return b},get me(){return me},get life(){return life},get spots(){return findSpots()},force}
})()

// ---------- keep the rest of the world out of a match
{
 const quiet=(f,instead)=>function(...a){return basin?.pvp?instead?.(...a):f.apply(this,a)}
 stepVillagers=quiet(stepVillagers);stepFrontierPatrols=quiet(stepFrontierPatrols);updateFoxes=quiet(updateFoxes);stepBears=quiet(stepBears)
 bearContact=quiet(bearContact,()=>null);toggleFists=quiet(toggleFists);requestField=quiet(requestField)
 fieldPrompt=quiet(fieldPrompt,()=>{fieldFocus=null})
 openInventory=quiet(openInventory,()=>toast('No backpack in the arena'))
 for(const o of [Warcamps,Helidrop,Crates,Economy,TownLife,Lodges,Dropzone])o.step=quiet(o.step)
 Crates.use=quiet(Crates.use,()=>Arena.use())
 for(const o of [Economy,TownLife,Lodges])o.use=quiet(o.use,()=>false)
 for(const o of [Economy,TownLife,Lodges,Crates])if(o.prompt)o.prompt=quiet(o.prompt)
 const rooms=roomPrompt;roomPrompt=function(){
  rooms();if(!basin?.pvp)return
  if(roomFocus&&!roomFocus.c){roomFocus=null;$('pick').hidden=true}
  Arena.prompt()
 }
 const door=setDoor;setDoor=function(d,want,remote=false){
  const was=d.open;door(d,want,remote)
  if(basin?.pvp&&!remote&&d.open!==was)Arena.doorMoved(d)
 }
 const block=blockedDoor;blockedDoor=function(d){
  return block(d)||Arena.others().some(p=>p.avatar?.hp>0&&abs(p.avatar.root.position.x-d.c.x)<1.025&&abs(p.avatar.root.position.z-d.point.z)<.53)
 }
 const enforce=fieldHealth.enforce;fieldHealth.enforce=function(){if(!basin?.pvp)enforce.call(this)}
 const save=updateSaveButton;updateSaveButton=function(){save();if(basin?.pvp)$('saveLeave').hidden=true}
 const marks=fieldMarks.splice(0).map(f=>()=>basin?.pvp?[]:f());fieldMarks.push(...marks,Arena.pins)
}
