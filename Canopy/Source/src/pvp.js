// PvP arena: 1v1 or 2v2 inside a round force field over the middle of the map.
// It shares nothing with Duo. `basin` is set with pvp on and duo, host and guest
// off, so every bot, camp, villager and co-op path stays out of it. The host only
// relays, keeps the score and hands out pickups. Each player owns their own health.
// 2.24.4: the host can also fill places with bots (pvpBots.js), or open a
// practice room with no connection at all. Bots are players with `bot` set,
// ids from 100 up, run on the host and heard of through the same messages.
// VERSION is 34: things break where they are hit, everyone carries a battering
// ram (smash messages and poses changed), and guns carry other parts: `fit` tells
// what each player has on theirs, and what they do is worked out by the player who
// shoots. Both came separately as 33, which was never released. It was 32 since
// Last Stop came in. It was 29 since the Outpost map was taken out. 28 came with the two big maps: the room message only gained an optional `level` and a
// `bot` flag on a player, which a 2.24.3 machine ignores (it shows the bot
// without its tag); every other message is unchanged.
const flashRed=n=>{hurt=n}
const Arena=(()=>{
 const C={x:0,z:8},R=29,EDGE=R-.5,VERSION=34,WIN=10,DOWN=3,SAFE=1.5,COUNT=3
 // Midas lies in the middle of the ring and cannot be picked. Every other gun
 // can, Legendary and Mythic too. Their special powers work here
 // too (legendPowers.js), with the milder numbers in DUEL.
 // Dev Test Gun: a testing tool for private rooms. Press \ on the gun screen to
 // put it in the chosen slot. Its rounds lock onto the nearest rival and pass
 // through walls. It is always called Dev Test Gun, in the slot, the kill feed
 // and the death screen. Set DEV_GUN to false to take it out of a build.
 // Sun places for the time-of-day choice (setBasinLight): map's own, dawn,
 // day, sunset, dusk, night.
 const TIMES=[null,.03,.22,.46,.53,.75]
 const DEV_GUN=true,DEV=-3,DEV_NAME='Dev Test Gun'
 const GOLD=10,barred=i=>i===GOLD,teamName=['Amber','Teal'],teamInk=[0xf0a13c,0x35c9c0],teamCss=['#f5b25c','#58ddd2']
 // Body damage per bullet or pellet. Heads take double, arms and legs three quarters.
 const bite=[34,30,21,100,62,15,13,37,26,80,95,50,13,150,40,50,20,54,17,22,30,40,25,27,41,70,13,85,30,82,92,26,21,28,24,65,40,30,17,60,19,42,24,30,11,17,27,11,120,30]
 const duelCard={12:'Full auto shotgun. The last shell breathes fire.',13:'One hit anywhere. The body turns pitch black.',
  14:'Three hits. A kill makes you nearly invisible for 3 seconds.',15:'The round sticks in and blows up a second later.',32:'Every hit freezes a rival and slows them down for 2.6 seconds.',33:'Every hit gives you health back.',
  35:'Opens a black hole that drags rivals in, then collapses.',
  36:'A hit holds a rival in place for half a second.',37:'Sets a rival on fire and lights up the area.',38:'Goes through thin walls and planks.',39:'A hit drags a rival toward you.',
  40:'Rounds bend toward the nearest rival.',41:'Rounds bounce off walls up to ten times.',42:'Fires faster the longer you hold the trigger.',
  45:'Rivals you hit glow brightly through walls for your team.',
  47:'Every pellet that hits splits into three more.',48:'Lightning strikes where the round lands and jumps to rivals nearby.',49:'Hold to charge, let go to drop a meteor.'},about=i=>duelCard[i]||gunCards[i].about
 const R2=room=>room.size*2
 let b=null,me=0,dome=null,life=0,bornAt=-9,shotAt=-9,startAt=-9,startClock=0,items=[],spots=null,picks=null,lastPose=0,batch=null,killer='',look=null,skew=null,nextPing=0
 const on=()=>!!basin?.pvp
 const live=()=>on()&&b?.phase==='play'
 const mine=()=>b?.players.get(me)
 const foes=()=>live()?[...b.players.values()].filter(p=>p.id!==me&&p.team!==mine()?.team&&p.avatar?.hp>0).map(p=>p.avatar):[]
 const others=()=>b?[...b.players.values()].filter(p=>p.id!==me):[]
 // A walled map (Sluice, or one of DuelMaps) has square edges and ends to spawn at.
 const walled=()=>b?.map==='sluice'?Sluice:DuelMaps.has(b?.map)?DuelMaps.get(b.map):null
 const inside=(x,z,r=EDGE)=>{const w=walled();return w?abs(x-w.X)<=w.EDGE[0]+.01&&abs(z-w.Z)<=w.EDGE[1]+.01:hypot(x-C.x,z-C.z)<=r}
 const sluice=()=>!!walled()
 function bound(x,z){
  if(walled())return walled().bound(x,z)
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
  const practice=mode==='pvp-practice',isHost=mode==='pvp-host'||practice,ticket=roomTicket
  leaveBasin();state='menu'
  me=0;life=0;items=[]
  skew=null;nextPing=0
  basin=b={pvp:true,duo:false,host:false,guest:false,isHost,practice,level:1,time:0,code,name,players:new Map(),size:1,map:isHost?lobbyMap():'ring',mode:'ten',phase:'lobby',score:[0,0],
   clock:0,day:1,team:0,spawned:0,wait:0,ready:true,paused:false,ended:false,last:performance.now(),lastLight:0,endDelay:0}
  const mineRoom=b,here=()=>basin===mineRoom&&roomTicket>ticket
  const fail=msg=>{if(here())toBasinMenu(msg)}
  if(isHost)b.players.set(0,{id:0,name,team:0,ready:false,kills:0,deaths:0})
  lobbyStatus(practice?'Opening a practice room…':isHost?'Opening your arena…':'Looking for the arena…')
  // A practice room talks to nobody: a line that goes nowhere, and a bot to start with.
  if(practice){basinLink=b.link={send(){},close(){},drop(){},lines:0};b.code='';queueMicrotask(()=>{if(!here())return;addBot(1);showRoom()});basinTimer=setInterval(beat,33);return}
  basinLink=b.link=link({host:isHost,code,onFail:fail,
   onCode:c=>{if(!here())return;b.code=c;b.ping=performance.now();showRoom()},
   onOpen:()=>{if(here()&&!isHost)b.link.send({t:'hi',v:VERSION,name})},
   onLeave:id=>{if(here())gone(id)},
   onMessage:(m,id)=>{if(here())isHost?hostGets(m,id):guestGets(m)}})
  basinTimer=setInterval(beat,33)
 }
 function close(){
  if(!b)return
  DuelKills.clear();Match.clear();Bots.clear();GunParts.equip({})
  for(const p of b.players.values())stowAvatar(p)
  for(const i of items)if(i.g)scene.remove(i.g)
  items=[];b=null
  if(dome)dome.visible=false
  for(const f of foxes)f.root.visible=true
  document.body.classList.remove('inArena');$('pvpRoom').hidden=$('pvpHud').hidden=true;$('pvpFeed').replaceChildren();$('mode').hidden=false;$('downKey').hidden=false
 }

 // ---------- messages
 const cleanName=n=>typeof n==='string'&&/^[A-Za-z0-9_-]{2,16}$/.test(n)
 const roster=()=>[...b.players.values()].map(p=>({id:p.id,name:p.name,team:p.team,ready:p.ready,kills:p.kills,deaths:p.deaths,...(p.bot?{bot:1}:{})}))
 // A bot's name in the room list, the kill feed and on the death screen.
 const named=p=>p?(p.bot?'[BOT] ':'')+p.name:''
 const unready=()=>{for(const p of b.players.values())p.ready=!!p.bot}
 function pushRoom(){if(b?.isHost){b.link.send({t:'room',code:b.code,size:b.size,map:b.map,mode:b.mode,level:b.level,time:b.time,phase:b.phase,score:b.score,players:roster()});paintRoom();if(b.redo&&b.phase!=='play'&&canStart())start()}}
 function say(m){if(!b)return;if(m.t==='shot'||m.t==='died'||m.t==='hit')Match.event(m.t,me,m);if(b.isHost){b.link.send({...m,f:0});both(m,0)}else b.link.send(m)}
 function hostGets(m,id){
  const p=b.players.get(id)
  if(m.t==='hi'){
   if(p)return
   if(m.v!==VERSION||!cleanName(m.name)){b.link.send({t:'no',why:'Both players need the same version of Canopy.'},id);return}
   // A person coming in takes the place of a bot.
   const spare=b.phase!=='play'&&b.players.size>=R2(b)&&[...b.players.values()].reverse().find(q=>q.bot)
   if(spare)dropBot(spare.id,true)
   if(b.phase==='play'||b.players.size>=R2(b)){b.link.send({t:'no',why:b.phase==='play'?'That match has already started.':'That room is full.'},id);return}
   const count=t=>[...b.players.values()].filter(q=>q.team===t).length
   b.players.set(id,{id,name:m.name,team:count(0)<=count(1)?0:1,ready:false,kills:0,deaths:0})
   b.link.send({t:'you',id},id);pushRoom();tone(520,780,.08,.14);return
  }
  if(!p)return
  if(m.t==='set'&&b.phase!=='play'){if(typeof m.ready==='boolean')p.ready=m.ready;if(m.swap)swapTeam(p);pushRoom();return}
  if(m.t==='take'){grant(m.i,id);return}
  if(m.t==='grab'){if(Number.isInteger(m.v)&&b.players.has(m.v)&&m.v!==id)DuelKills.judge(m,id);return}
  if(m.t==='ping'){if(Number.isFinite(m.c))b.link.send({t:'pong',c:m.c,h:performance.now()},id);return}
  if(['pose','shot','hit','died','door','power','smash','fit'].includes(m.t)){m.f=id;for(const q of b.players.keys())if(q&&q!==id)b.link.send(m,q);both(m,id)}
 }
 function guestGets(m){
  if(m.t==='no'){toBasinMenu(String(m.why||'Could not join that room.').slice(0,90));return}
  if(m.t==='you'&&Number.isInteger(m.id)){me=m.id;return}
  if(m.t==='room'&&Array.isArray(m.players)&&m.players.length<=4){
   const seen=new Set(),was=b.phase
   for(const r of m.players){
    if(!Number.isInteger(r?.id)||!cleanName(r.name)||![0,1].includes(r.team))continue
    seen.add(r.id);const p=b.players.get(r.id)||{};b.players.set(r.id,Object.assign(p,{id:r.id,name:r.name,team:r.team,ready:!!r.ready,kills:r.kills|0,deaths:r.deaths|0,bot:r.bot===1}))
   }
   for(const [id,p] of b.players)if(!seen.has(id)){DuelKills.down(id,null);stowAvatar(p);b.players.delete(id)}
   b.code=String(m.code).slice(0,8);b.size=m.size===2?2:1;b.map=m.map==='sluice'||DuelMaps.has(m.map)?m.map:'ring';b.mode=m.mode==='duel'?'duel':'ten';b.level=[0,1,2,3].includes(m.level)?m.level:1;b.time=[0,1,2,3,4,5].includes(m.time)?m.time:0;b.score=[m.score?.[0]|0,m.score?.[1]|0]
   if(m.phase!=='play')b.phase=m.phase==='over'?'over':'lobby'
   if(was==='play'&&m.phase==='lobby'){leavePlay();toast('The other side left')}
   else if($('pvpRoom').hidden&&b.phase!=='play'&&!Match.showing)showRoom();else paintRoom()
   return
  }
  if(m.t==='start'){begin(m);return}
  if(m.t==='item'){setItem(m);return}
  if(['round','zone','hold','won'].includes(m.t)){Match.hear(m);return}
  if(m.t==='cut'){DuelKills.start(m);return}
  if(m.t==='free'){DuelKills.free(m);return}
  if(m.t==='nograb'){DuelKills.refused();return}
  if(m.t==='pong'){
   // The quickest round trip gives the best guess at the host's clock.
   const t=performance.now(),trip=t-m.c
   if(trip>=0&&Number.isFinite(m.h)&&(!skew||trip<=skew.trip+2))skew={trip,off:m.h-(m.c+trip/2)}
   return
  }
  if(m.t==='end'){finish(m);return}
  if(Number.isInteger(m.f)&&m.f!==me)both(m,m.f)
 }
 // Things every machine reacts to, whoever they came from.
 function both(m,id){
  const p=b.players.get(id);if(!p)return
  const own=id===me
  if(!own&&(m.t==='shot'||m.t==='died'||m.t==='hit'))Match.event(m.t,id,m)
  if(m.t==='pose'){if(!own)readPose(p,m);return}
  if(m.t==='shot'){if(!own)hearShot(p,m);if(b.isHost)Bots.gunfire(id,GunParts.sum(m.w,p.fits?.[m.w]).quiet);return}
  // The parts on a player's guns; anything that does not fit is left out.
  if(m.t==='fit'){if(!own&&!p.bot&&Array.isArray(m.g)){p.fits={};for(const g of m.g.slice(0,3)){const f=Array.isArray(g)&&GunParts.clean(g[0],g[1]);if(f)p.fits[g[0]]=f}GunParts.ready(p.fits)}return}
  if(m.t==='door'){if(!own&&Number.isInteger(m.i)&&shutters[m.i])setDoor(shutters[m.i],m.open===true,true);return}
  if(m.t==='power'){if(!own)LegendPowers.arena(p,m);return}
  if(m.t==='smash'){if(!own)Smash.hear(m);return}
  // A hit on a bot is judged here, on the host, as a person's machine judges its own.
  if(m.t==='hit'&&b.isHost&&Bots.has(m.to))Bots.wound(m.to,+m.n,p,m)
  if(m.t==='hit'&&!own&&m.to!==me&&m.w===LegendPowers.FROST){const a=b.players.get(m.to)?.avatar;if(a?.hp>0)LegendPowers.chill(a)}
  if(m.t==='hit'){if(m.to===me&&m.life===life&&Number.isFinite(m.n)&&p.team!==mine()?.team)wound(clamp(m.n,0,400),p,m);else if(m.to!==me&&!own){const a=b.players.get(m.to)?.avatar;flinch(a,p,m.n);if(a&&m.life===a.generation&&Array.isArray(m.a))addClothMark(a,m.a)}return}
  if(m.t==='died'){
   const by=b.players.get(m.by)
   if(!own&&p.avatar){LegendPowers.forget(p.avatar);fall(p,by,m);LegendKills.duel(p.avatar,m.w)}
   DuelKills.down(id,m.by)
   if(m.by===me&&by!==p&&m.w===LegendPowers.WRAITH)LegendPowers.ghostOn()
   feed(by,p,m.w,m.head)
   if(m.by===me&&by!==p){kills++;GunFeel.mark('kill')}
   if(b.isHost&&b.phase==='play'){
    p.deaths++;if(by&&by!==p)by.kills++
    if(b.mode==='duel'){Match.fell(id);pushRoom();return}
    b.score[by&&by!==p?by.team:1-p.team]++
    pushRoom()
    const won=b.score.findIndex(n=>n>=WIN)
    if(won>=0){const e={t:'end',won,score:b.score};b.link.send(e);finish(e)}
   }
  }
 }
 function gone(id){
  const p=b.players.get(id);if(!p)return
  DuelKills.down(id,null)
  stowAvatar(p);b.players.delete(id)
  if(b.phase==='play'&&[0,1].some(t=>![...b.players.values()].some(q=>q.team===t))){b.phase='lobby';b.score=[0,0];unready();leavePlay();toast(p.name+' left the match')}
  pushRoom()
 }
 function swapTeam(p){
  const to=1-p.team
  if([...b.players.values()].filter(q=>q.team===to).length<b.size){p.team=to;return}
  // The other side is full: change places with a bot there.
  const bot=[...b.players.values()].find(q=>q.bot&&q.team===to)
  if(bot){bot.team=p.team;p.team=to}
 }
 // ---------- bots in the room (pvpBots.js runs them in a match)
 const BOT0=100
 function addBot(team){
  if(!b?.isHost||b.phase==='play'||b.players.size>=R2(b))return
  const count=t=>[...b.players.values()].filter(q=>q.team===t).length
  if(![0,1].includes(team)||count(team)>=b.size)team=count(0)<=count(1)?0:1
  if(count(team)>=b.size)return
  let id=BOT0;while(b.players.has(id))id++
  const used=new Set([...b.players.values()].map(q=>q.name)),names=Bots.NAMES.filter(n=>!used.has(n))
  b.players.set(id,{id,name:names[Math.floor(Math.random()*names.length)]||'Bot'+id,team,ready:true,kills:0,deaths:0,bot:true})
  tone(520,700,.06,.1);pushRoom()
 }
 function dropBot(id,quiet){
  const p=b?.players.get(id);if(!b?.isHost||!p?.bot||b.phase==='play')return
  stowAvatar(p);b.players.delete(id);Bots.forget(id)
  if(!quiet){tone(600,420,.05,.08);pushRoom()}
 }
 // A bot's message, sent from the host as if from its own machine.
 function botSay(id,m){if(!b?.isHost||!b.players.get(id)?.bot)return;b.link.send({...m,f:id});both(m,id)}
 // A bot walked into a shut door: it opens it, as a person would.
 function botDoor(s){for(const d of shutters)if(!d.open&&abs(d.c.x-s.x)<1.8&&abs(d.point.z-s.z)<1.8)setDoor(d,true)}

 // ---------- a match
 function start(){
  if(!b?.isHost||!canStart())return
  b.redo=false;b.score=[0,0];for(const p of b.players.values())p.kills=p.deaths=0
  const kinds=[2,3,4,5,6,7,8,9];for(let i=kinds.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]]}
  b.phase='play';pushRoom();const m={t:'start',kinds};b.link.send(m);begin(m);Match.hostStart()
 }
 const canStart=()=>b&&b.players.size>1&&[0,1].every(t=>[...b.players.values()].some(p=>p.team===t))&&[...b.players.values()].every(p=>p.ready)
 function begin(m){
  if(!mine())return
  Match.clear();b.phase='play';b.score=[0,0];$('pvpRoom').hidden=true;$('menu').hidden=true
  lobbyHide();state='menu';entrance=0;picks=loadPicks()
  // The 2.24 maps are built the first time a match is played on one.
  if(DuelMaps.has(b.map))DuelMaps.build(b.map)
  if(b.map==='sluice')Sluice.prepare()
  Radiance.show(b.map);DuelMaps.show(b.map);MapMood.show(b.map);Smash.reset();Smash.show(b.map)
  // Own figure too: the replay and the winner shot need to show this player.
  for(const p of b.players.values()){dress(p);Real.body(p.avatar?.root)}
  Real.body(player.root);requestPlay(true)
  startAt=elapsed;startClock=performance.now();kills=0
  if(b.isHost)Bots.begin()
  layItems(Array.isArray(m.kinds)?m.kinds:[])
  $('mode').hidden=$('survival').hidden=$('stat').hidden=true;$('pvpHud').hidden=false;document.body.classList.add('inArena');$('pvpFeed').replaceChildren()
  paintScore();tone(392,588,.12,.3);if(b.mode!=='duel')DeathView.warm(picks)
 }
 // Called from the round reset, in place of patrols and a co-op start.
 function reset(){
  DuelKills.clear()
  for(const a of actors.slice(1)){a.hp=0;a.root.visible=a.shadow.visible=false;releaseRagdoll(a);a.fall=null;a.post=null;a.roving=false}
  fieldHealth.newRun();pvpPhase=TIMES[b?.time]??(DuelMaps.has(b?.map)?DuelMaps.INFO[b.map].light??.2:b?.map==='sluice'?Sluice.light:.2);setBasinLight(pvpPhase)
  for(const o of gear)o.g.visible=false
  for(const f of foxes){f.alive=false;f.root.visible=false}
  for(const c of Crates.all.values())c.g.visible=false
  if(typeof forestBears!=='undefined')for(const o of forestBears)o.root.visible=false
  force().visible=!sluice()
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
 // Where somebody on `team` starts: the team's end at the start of a match or a
 // round, otherwise somewhere far from `foe` (a list of {x,z}). Bots use it too.
 function spotFor(team,index,first,foe){
  const list=findSpots(),side=team?1:-1
  if(sluice()){
   // Each side has its own end; in a duel they change ends every second round.
   let end=side*(Match.swap?-1:1)
   const W=walled()
   if(!first){const near=e=>foe.length?Math.min(...foe.map(p=>abs(p.z-W.Z-W.END*e))):20;end=near(1)>near(-1)?1:-1}
   const all=W.spawns(end),s=all[first?min(index,all.length-1):Math.floor(Math.random()*all.length)]
   return [s.x,s.z,s.yaw]
  }
  let spot
  if(first)spot=[...list].sort((p,q)=>side*(Match.swap?-1:1)*(q[0]-p[0])+(abs(p[1]-C.z)-abs(q[1]-C.z))*.5)[index]
  else{
   const far=([x,z])=>foe.length?Math.min(...foe.map(p=>hypot(p.x-x,p.z-z))):0
   const best=[...list].sort((p,q)=>far(q)-far(p));spot=best[Math.floor(Math.random()*min(5,best.length))]
  }
  const [x,z]=spot||[C.x+side*18,C.z]
  return [x,z,Math.atan2(x-C.x,z-C.z)]
 }
 function spawn(first){
  const team=mine()?.team||0
  const pals=others().filter(p=>p.team===team),index=pals.filter(p=>p.id<me).length
  const [x,z]=spotFor(team,index,first,foes().map(a=>a.root.position))
  releaseRagdoll(player);collapse=null;player.recovery=null
  place(player,x,z);player.hp=100;life++;bornAt=elapsed;hunger=100;bleedOff()
  fieldHealth.reset(true);lastDamage=-10;window.setTimeout(()=>{if(on())$('startGrace').hidden=true})
  sanitize();jump=up=0;stance=1;landing=stagger=lateral=0;crouchLatch=false
  const W=walled();yaw=W?W.spawns(z>W.Z?1:-1).find(s=>s.x===x)?.yaw??(z>W.Z?0:PI):Math.atan2(x-C.x,z-C.z);pitch=0
  overlay.visible=player.root.visible=player.shadow.visible=true
  $('down').hidden=true;$('blackout').style.opacity=$('dmg').style.opacity='0';flashRed(0)
  if(state==='play')$('hud').hidden=hideHUD
  arm();updatePlayer(0)
 }
 const bleedOff=()=>{player.bleeding=0;clearCondition(player)}
 function arm(){
  picks??=loadPicks()
  const kit=Match.kit||picks
  meleeFX=null;reload=0;swap=0;useFX=null;unarmed=false
  // Duels use stock guns: parts and tune-ups from another game stay out.
  if(typeof Gunsmith!=='undefined')Gunsmith.reset()
  // Your own guns come with the parts you picked; a duel's guns are the same for both.
  const fits={};if(!Match.kit)for(const i of kit){const f=GunParts.mine(i);if(f)fits[i]=f}
  Arsenal.arm(kit);GunParts.equip(fits);propReset()
  if(mine())mine().fits=fits
  say({t:'fit',g:Object.entries(fits).map(([i,f])=>[+i,f])})
  for(let i=0;i<propStock.length;i++)propStock[i]=propCapacity[i]
  ammo=propCapacity[0];weapon=2;dressings=Match.kit?0:2
  // The battering ram is in the last slot, in duels and in First to 10.
  stock.ram=1;loadout.splice(0,5,kit[0]??null,kit[1]??null,kit[2]??null,Match.kit?null:'aid','ram')
  if(kit[0]!==0)chooseVariant(kit[0])
  swap=.2
 }
 function finish(m){
  if(!b)return
  b.phase='over';b.won=m.won===1?1:0;b.score=[m.score?.[0]|0,m.score?.[1]|0]
  unready()
  Match.end(m);if(b.isHost)pushRoom()
 }
 function leavePlay(){
  DuelKills.clear();Match.clear();Smash.reset();Smash.show('town');GunParts.equip({})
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
  a.hp=0;a.root.visible=a.shadow.visible=false;a.replica=a.sample=null;a.fallenLife=null;p.poses=null
 }
 const pool=[]
 function stowAvatar(p){
  const a=p.avatar;if(!a)return
  LegendPowers.forget(a);LegendKills.clear(a)
  releaseRagdoll(a);hideKnife(a);a.fall=null;a.hp=0;a.root.visible=a.shadow.visible=false;a.replica=a.sample=null;p.avatar=p.poses=null;pool.push(a)
 }
 // Others are shown a moment late, between two poses that have both arrived,
 // so one late message never makes anybody jump. Poses carry the sender's clock.
 const LATE=100,LATEST=150,STRETCH=100
 function readPose(p,m){
  const r=m.p
  if(!p.avatar||b.phase!=='play'||!validRow(r))return
  if(!r[4]){if(p.avatar.hp>0)fall(p,null);return}
  const t=performance.now(),at=Number.isFinite(m.c)?m.c:t,q=p.poses||={list:[],lag:null,rough:0}
  const last=q.list.at(-1);if(last&&at<=last.at)return
  // The smallest delay seen is the clock difference; it may drift up slowly.
  q.lag=q.lag===null?t-at:min(t-at,q.lag+.5);Match.record(p.id,at+q.lag,m);q.rough=max((t-at)-q.lag,q.rough*.98)
  q.list.push({at,m});if(q.list.length>40)q.list.shift()
 }
 function usePose(p,m){
  const a=p.avatar,r=m.p
  if(a.hp<=0||a.generation!==r[5]){
   if(a.fallenLife===r[5])return false
   releaseRagdoll(a);hideKnife(a);place(a,r[0],r[2]);a.root.position.y=r[1];a.root.rotation.y=r[3];a.generation=r[5];a.bornAt=elapsed;a.shownGun=undefined;clearCondition(a)
  }
  a.replica=r;a.hp=r[4]
  a.viewIndex=Number.isInteger(m.g)&&gunCards[m.g]?m.g:0;a.reloadPose=Number.isFinite(m.r)?clamp(m.r):0
  a.prone=Number.isFinite(m.l)?clamp(m.l):0;readGesture(a,m.a)
  return true
 }
 // With `clock`, the poses come from the replay's recording instead.
 function followPoses(p,dt,clock){
  const q=p.poses,a=p.avatar
  if(!q?.list.length)return
  const t=clock??performance.now()-q.lag-clamp(q.rough+60,LATE,LATEST)
  if(clock===undefined&&DuelKills.busy(p.id)){while(q.list.length>1&&q.list[1].at<=t)q.list.shift();q.now=null;return}
  while(q.list.length&&q.list[0].at<=t){const n=q.list.shift();if(usePose(p,n.m)){q.was=q.now;q.now=n}}
  const now=q.now;if(!now||a.hp<=0||now.m.p[5]!==a.generation)return
  const next=q.list[0],r=now.m.p,o=next&&next.m.p[5]===r[5]&&next.m.p[4]?next:null
  let to=r,u=0,span=1
  if(o){to=o.m.p;span=max(1,o.at-now.at);u=clamp((t-now.at)/span)}
  else if(q.was&&q.was.m.p[5]===r[5]){
   // Nothing newer yet: carry on the same way for a moment, then stand still.
   const w=q.was.m.p;span=max(1,now.at-q.was.at);u=min(t-now.at,STRETCH)/span
   to=[2*r[0]-w[0],2*r[1]-w[1],2*r[2]-w[2],r[3]]
  }
  const x=to[0]-r[0],y=to[1]-r[1],z=to[2]-r[2],pos=a.root.position
  if(x*x+y*y+z*z>4){pos.set(r[0],r[1],r[2]);a.root.rotation.y=r[3];a.vel.setScalar(0);return}
  pos.set(r[0]+x*u,r[1]+y*u,r[2]+z*u)
  a.root.rotation.y=r[3]+Math.atan2(sin(to[3]-r[3]),cos(to[3]-r[3]))*min(1,u)
  a.vel.lerp(new V(x,0,z).multiplyScalar(1000/span),1-Math.exp(-dt*14))
 }
 function flinch(a,p,n){if(a&&a.hp>0&&!a.fall&&p.avatar&&Number.isFinite(n))impactMotion(a,p.avatar,null,clamp(n,0,400))}
 function fall(p,by,m){
  const a=p.avatar
  if(!a||a.hp<=0)return
  a.hp=0;a.fallenLife=a.generation;a.replica=a.sample=null;hideKnife(a);if(m?.head)a.fellTo='head'
  startFall(a,by?.id===me?player:by?.avatar||player)
 }
 function moveAvatars(dt){
  for(const p of others()){
   const a=p.avatar;if(!a)continue
   followPoses(p,dt)
   if(a.fall){poseFall(a,dt);followCloth(a);continue}
   if(a.hp<=0||!a.replica||DuelKills.busy(p.id)){if(a.root.visible)followCloth(a);continue}
   const q=a.root.position;[q.x,q.z]=bound(q.x,q.z)
   animateActor(a,dt,clamp(a.replica[6],0,7));remoteVariant(a,a.viewIndex||0)
   if(a.prone)applyProneBody(a,a.prone)
   followCloth(a)
  }
 }
 function hearShot(p,m){
  const a=p.avatar,ok=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
  if(!a||state!=='play'||!gunCards[m.w]||!Array.isArray(m.to))return
  const fit=GunParts.sum(m.w,p.fits?.[m.w]);a.flare=fit.dim?0:.06
  const from=a.prop?.visible?a.prop.localToWorld(new V(0,.01,-.59)):eye(a),o=ok(m.o)?new V(...m.o):from
  // Its marks are left once, not again when a replay fires it a second time.
  const fresh=!m.marked;m.marked=true
  if(fresh&&!fit.quiet&&p.team!==mine()?.team)Minimap.heard(p.id,a.root.position)
  for(const v of m.to.slice(0,4))if(ok(v)){const to=new V(...v);trace(from,to);fieldHearing.flyby(from,to);if(fresh){ImpactFX.remote(o,to,m.w);if(b.isHost&&p.bot)Smash.shot(o,to,m.w)}}
  const d=from.distanceTo(camera.position),right=new V(1,0,0).applyQuaternion(camera.quaternion)
  const way=from.clone().sub(camera.position).normalize()
  GunSound.play({gun:m.w,pan:clamp(right.dot(way),-1,1),level:.62*gunLoud[m.w],dist:d,inside:fieldHearing.inside,blocked:d>2&&wallRay(camera.position,way,d-.6)<d-.7,works:d<9,pos:from,hush:fit.hush})
 }

 // ---------- shooting each other
 // One pull of the trigger is sent once, with every pellet added up.
 function fired(to,gun,from){
  if(!live())return
  shotAt=elapsed
  const s=sendShot();s.w=gun;if(s.to.length<4)s.to.push(to.toArray().map(n=>+n.toFixed(2)))
  // Where the round really left from, so the final-kill replay starts there.
  if(!s.o&&from?.isVector3)s.o=from.toArray().map(n=>+n.toFixed(2))
 }
 function sendShot(){
  if(!batch){batch={to:[],w:0,hits:new Map()};queueMicrotask(()=>{
   const s=batch;batch=null;if(!live())return
   if(s.to.length){say(s.o?{t:'shot',w:s.w,to:s.to,o:s.o}:{t:'shot',w:s.w,to:s.to});Match.tally('shots');if(s.hits.size)Match.tally('hits')}
   for(const h of s.hits.values()){say(h);Match.tally('damage',min(100,h.n));if(h.head)Match.tally('heads')}
  })}
  return batch
 }
 function power(gun,amount,distance){
  const fade=gunPower(41,gun,distance,1000)/gunPower(41,gun,0,1000)
  return (bite[gun]??0)*(amount===105?2:amount===28?.75:1)*fade*Smash.carry
 }
 function strike(a,amount,point,surface,gun,melee,dev){
  const p=a.who
  if(!live()||!p||a.hp<=0)return
  let n
  if(melee){const f=a.root.rotation.y,to=a.root.position.clone().sub(player.root.position).setY(0).normalize();n=to.dot(new V(-sin(f),0,-cos(f)))>.45?120:55}
  else n=dev?400:power(gun,amount,point.distanceTo(camera.position))
  if(!melee&&!dev)LegendPowers.duelHit(a,gun)
  const s=sendShot(),old=s.hits.get(p.id)||{t:'hit',to:p.id,life:a.generation,n:0,w:melee?-1:dev?DEV:gun,head:false}
  old.n=+(old.n+n).toFixed(1);old.head||=amount===105&&!melee;s.hits.set(p.id,old)
  // The exact spot: a point in the world and a place on the clothes. The
  // clothes place lets every machine put the bullet hole on the same stitch,
  // and the final-kill replay land the round there.
  if(!melee&&point?.isVector3){old.p=point.toArray().map(n=>+n.toFixed(3));if(surface?.anchor)old.a=surface.anchor}
  if(!melee&&surface?.anchor)addClothMark(a,surface.anchor)
  GunFeel.mark(amount===105&&!melee?'head':'body')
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
  if(!live()||player.hp<=0||elapsed-bornAt<SAFE&&shotAt<bornAt||elapsed-startAt<COUNT&&b.mode!=='duel'||Match.frozen())return
  const source=p?.avatar||null
  if(m?.w===LegendPowers.FROST)LegendPowers.chill(player)
  LegendPowers.wounded(m?.w,source)
  player.hp=max(0,player.hp-n);lastDamage=elapsed;flashRed(.76)
  if(source)impactMotion(player,source,null,n)
  jar(source,n)
  fieldHealth.notice(source,null)
  if(player.hp<=0)die(p,m)
 }
 // `body` is the figure to fall from, when a takedown has posed one.
 function die(p,m,body){
  const source=p?.avatar||null
  // Shot in the middle of a takedown: fall from where that had put this player.
  body||=DuelKills.body||player
  player.hp=0;lastDamage=elapsed;flashRed(.76)
  killer=p&&p.id!==me?named(p):'';if(restingAt)restingAt=null
  resetRoll();firstPersonFall(body,source);if(m?.w===-1&&source)collapse.killer=source;$('downCause').textContent=killer?'Killed by '+killer+(m?.w>=0?'  ·  '+gunCards[m.w].name:m?.w===DEV?'  ·  '+DEV_NAME:'  ·  Knife'):m?.w===LastStopTrain.CODE?'Hit by the train':''
  say({t:'died',by:p?.id??me,w:m?.w??-2,head:!!m?.head})
  if(!b.isHost){feed(p||mine(),mine(),m?.w??-2,!!m?.head);DuelKills.down(me,p?.id??me)}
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
  if(sluice()||b.mode==='duel'){items=[];return}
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
 // True while the end of a match has taken over the screen.
 function step(dt){
  LastStopTrain.step(dt);Match.step(dt)
  if(Match.showing){if(Match.show.stage==='slow'){moveAvatars(dt);DuelKills.step(dt);return false}return true}
  if(!live())return false
  b.clock=0
  moveAvatars(dt);DuelKills.step(dt)
  const p=player.root.position
  if(!inside(p.x,p.z,EDGE+.01)){[p.x,p.z]=bound(p.x,p.z)}
  if(dome?.visible){dome.material.uniforms.t.value=elapsed;dome.material.uniforms.eye.value.copy(camera.position).sub(dome.position)}
  for(const i of items)if(i.halo&&i.up)i.halo.material.opacity=.26+.14*sin(elapsed*3+i.p.x)
  if(collapse&&b.mode==='duel'){setText('downText','DOWN');$('downKey').hidden=true}
  else if(collapse){
   const gone=(performance.now()-(collapse.at??=performance.now()-collapse.time*1000))*.001,left=Math.ceil(DOWN-gone);setText('downText',left>0?'BACK IN '+left:'');$('downKey').hidden=true
   if(gone>=DOWN)spawn(false)
  }
 }
 function frame(){
  Match.paint()
  if(!live())return
  const left=b.mode==='duel'?Match.count3:Math.ceil(COUNT-(elapsed-startAt)),el=$('pvpCount')
  el.hidden=left<=0||state!=='play'
  if(left>0&&el.textContent!==String(left)){setText('pvpCount',String(left));el.animate([{opacity:0,transform:'translate(-50%,-50%) scale(1.7)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.35},{opacity:1,transform:'translate(-50%,-50%) scale(1)'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'})}
  // Where you are and what you play for, while the first count runs.
  const intro=$('pvpIntro'),show=!el.hidden&&b.mode!=='duel'&&b.score[0]+b.score[1]===0&&player.hp>0
  if(show&&intro.hidden){intro.firstChild.textContent=Minimap.title();intro.lastChild.textContent=(b.players.size>2?'2v2':'1v1')+', first to '+WIN}
  intro.hidden=!show
  if(called&&performance.now()>called){called=0;$('pvpCall').hidden=true}
  paintTags()
 }
 function beat(){
  if(!b)return
  const now=performance.now()
  if(!b.isHost&&now>nextPing&&b.link.lines){nextPing=now+(skew?2000:250);b.link.send({t:'ping',c:now})}
  if(b.phase!=='play')return
  DuelKills.idle()
  if(b.isHost&&b.mode==='duel'){Match.host();if(b?.phase!=='play')return}
  if(b.isHost)items.forEach((o,i)=>{if(!o.up&&o.back&&now>o.back){o.back=0;const m={t:'item',i,up:true};b.link.send(m);setItem(m)}})
  if(b.isHost)Bots.step()
  if(b?.phase!=='play')return
  if(player.hp<=0&&now-lastPose<400)return
  lastPose=now
  const row=avatarRow(player);row[4]=max(0,min(100,row[4]));row[5]=life;if(state!=='play')row[6]=0
  const pose={t:'pose',c:Math.round(now),p:row,a:localGesture().map(v=>Math.round(v*1000)/1000),g:propIndex,r:reload?+(clamp(1-reload/1.56)).toFixed(2):0,l:+stride.prone.toFixed(2)}
  if(player.hp>0)Match.record(me,now,pose)
  say(pose)
 }
 const locked=()=>Match.showing||live()&&(b.mode!=='duel'&&elapsed-startAt<COUNT||player.hp<=0||Match.frozen())
 // Ready for a rematch, from the end screen.
 const again=()=>{if(b?.isHost)b.redo=true;change({ready:true})}

 // ---------- score, kill feed, team-mate name tags
 function paintScore(){
  const own=mine();if(!b||!own)return
  const t=own.team,names=k=>[...b.players.values()].filter(p=>p.team===k).map(p=>p.id===me?'You':p.name).join(' + ')||'…'
  const was=$('pvpScore').textContent;setText('pvpUs',names(t));setText('pvpThem',names(1-t));setText('pvpScore',b.score[t]+' : '+b.score[1-t])
  for(const [id,n] of [['pvpPipsUs',b.score[t]],['pvpPipsThem',b.score[1-t]]]){const el=$(id);el.hidden=b.mode!=='duel';if(el.childElementCount!==Match.TO)el.replaceChildren(...Array.from({length:Match.TO},()=>document.createElement('i')));[...el.children].forEach((e,i)=>e.classList.toggle('on',i<n))}
  $('pvpHud').style.setProperty('--us',teamCss[t]);$('pvpHud').style.setProperty('--them',teamCss[1-t])
  // The bars under the names fill toward the win.
  const goal=b.mode==='duel'?Match.TO:WIN;$('pvpHud').style.setProperty('--own',clamp(b.score[t]/goal));$('pvpHud').style.setProperty('--other',clamp(b.score[1-t]/goal))
  if(was!==$('pvpScore').textContent)$('pvpScore').animate([{scale:1.4},{scale:1}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})
 }
 function feed(by,p,gun,head){
  const row=document.createElement('div'),part=(text,css,cls)=>{const s=document.createElement('span');s.textContent=text;if(css)s.style.color=css;if(cls)s.className=cls;row.append(s)}
  if(by&&by!==p)part(named(by),teamCss[by.team])
  part(gun>=0&&gunCards[gun]?gunCards[gun].name+(head?' · head':''):gun===-1?'Knife':gun===DEV?DEV_NAME:gun===LastStopTrain.CODE?'Hit by the train':'fell','',head?'how head':'how');part(named(p),teamCss[p.team])
  if(p.id===me)row.className='lost'
  else if(by?.id===me){row.className='mine';call(p,gun,head)}
  $('pvpFeed').prepend(row);while($('pvpFeed').childElementCount>4)$('pvpFeed').lastChild.remove()
  setTimeout(()=>row.remove(),5000)
 }
 // Said big for a moment when you put a rival down.
 let called=0,lastKill=-9e9
 function call(p,gun,head){
  const el=$('pvpCall'),t=performance.now();el.firstChild.textContent=t-lastKill<4500?'Double kill':head?'Headshot':gun===-1?'Knife kill':'Eliminated';el.lastChild.textContent=p.name
  lastKill=t;called=t+1500;el.hidden=false
  el.animate([{opacity:0,transform:'translateX(-50%) scale(1.5)'},{opacity:1,transform:'translateX(-50%) scale(1)',offset:.16},{opacity:1,transform:'translateX(-50%) scale(1)',offset:.82},{opacity:0,transform:'translate(-50%,-14px) scale(1)'}],{duration:1500,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'})
 }
 function paintTags(){
  const el=$('pvpMate'),pal=others().find(p=>p.team===mine()?.team&&p.avatar?.hp>0)
  const pos=pal&&pal.avatar.root.position.clone().add(new V(0,2.05,0)).project(camera)
  el.hidden=!pal||pos.z>1||abs(pos.x)>.97||abs(pos.y)>.94||!!collapse
  if(!el.hidden){el.style.left=50+pos.x*50+'%';el.style.top=50-pos.y*50+'%';el.style.color=teamCss[pal.team];setText('pvpMate','◆ '+named(pal)+'  '+Math.ceil(pal.avatar.hp))}
 }
 const pins=()=>live()?others().filter(p=>p.team===mine()?.team&&p.avatar?.hp>0).map(p=>({x:p.avatar.root.position.x,z:p.avatar.root.position.z,glyph:'●',ink:teamCss[p.team],name:named(p),y:p.avatar.root.position.y,yaw:p.avatar.root.rotation.y})):[]

 // ---------- the room and loadout screen
 const KEEP='canopy-arena-loadout'
 function loadPicks(){
  let l;try{l=JSON.parse(localStorage.getItem(KEEP))}catch{}
  l=Array.isArray(l)?[...new Set(l)].filter(i=>Number.isInteger(i)&&gunCards[i]&&!barred(i)).slice(0,3):[]
  for(const i of [0,5,4,7])if(l.length<3&&!l.includes(i))l.push(i)
  return l
 }
 // The chosen slot takes the gun. A gun already carried swaps places instead.
 // page: 'match' sets the room up, 'guns' is the loadout. rack: the list of
 // guns is open. solo: the loadout opened from the menus, without a room; it
 // holds the way back.
 let slot=0,peek=null,kind='all',devSlot=-1,page='match',rack=false,solo=null
 const devHere=k=>DEV_GUN&&devSlot===k
 // True when a shot from this gun is a Dev Test Gun round: in a match, from the
 // slot that holds it (in a duel, where slots are fixed, from any gun).
 function dev(gun){return DEV_GUN&&devSlot>=0&&live()&&!!picks&&(b.mode==='duel'||picks[devSlot]===gun)}
 // The rival it locks onto: the living one nearest the aim, walls or not.
 function devTarget(from,dir){
  let best=null,score=-Infinity
  for(const a of foes()){
   if(!(a.hp>0))continue
   const c=a.root.position.clone().add(new V(0,1.25,0)),to=c.clone().sub(from),d=to.length()
   if(d<.01)continue
   const s=to.dot(dir)/d-d*.002
   if(s>score){score=s;best={a,point:c}}
  }
  return best
 }
 function toggleDev(){
  if(!DEV_GUN||!b||b.phase==='play'||$('pvpRoom').hidden)return
  picks??=loadPicks()
  devSlot=devSlot===slot?-1:slot
  tone(devSlot<0?420:760,devSlot<0?300:1040,.05,.09)
  toast(devSlot<0?DEV_NAME+' removed':DEV_NAME+' in slot '+(slot+1)+'   /   Press \\ again to remove')
  paintRoom()
 }
 addEventListener('keydown',e=>{if(e.code==='Backslash'||e.code==='IntlBackslash'||e.key==='\\'){if(!$('pvpRoom').hidden&&b&&b.phase!=='play'){e.preventDefault();toggleDev()}}})
 function pick(i){
  picks??=loadPicks()
  if(barred(i)||mine()?.ready||b?.mode==='duel')return
  const at=picks.indexOf(i)
  if(at===slot)return
  if(at>=0)picks[at]=picks[slot]
  picks[slot]=i;peek=null
  try{localStorage.setItem(KEEP,JSON.stringify(picks))}catch{}
  tone(620,880,.05,.09);paintRoom()
 }
 function openRoom(){
  $('menu').hidden=$('hud').hidden=true;state='menu';overlay.visible=false
  prepareKitIcons();peek=null;rack=false;GunBench.whole();$('pvpRoom').hidden=false
  FrontBar.mount($('pvpRoom'),page==='guns'?'loadout':'play',{play:()=>solo?leaveBench():toPage('match'),loadout:()=>toPage('guns')})
  paintRoom();$('pvpRoom').scrollTop=0
  if(!padLoop){padLoop=true;requestAnimationFrame(padRoom)}
 }
 function showRoom(){
  if(!b)return
  // Straight after a match the guns are what you came back for.
  page=b.phase==='over'?'guns':'match';picks=loadPicks();solo=null;lobbyHide();openRoom();$('pvpReady').focus({preventScroll:true})
 }
 // The loadout on its own, from the menus, without a room. The guns picked are
 // the ones every room uses; they are kept on this computer.
 function bench(back){
  if(b)return
  solo=back;page='guns';picks=loadPicks();openRoom();focusSlot()
 }
 function leaveBench(){
  const back=solo;solo=null;page='match';$('pvpRoom').hidden=true;$('menu').hidden=false;back?.()
 }
 function toPage(p,apart=false){
  if(page!==p){page=p;peek=null;rack=false;GunBench.whole();FrontBar.page=p==='guns'?'loadout':'play'}
  paintRoom();p==='guns'?focusSlot():$('pvpReady').focus({preventScroll:true})
  if(apart)GunBench.take(true)
 }
 const focusSlot=()=>$('pvpSlots').children[slot]?.focus({preventScroll:true})
 function toRack(on){
  if(rack===on||on&&(mine()?.ready||b?.mode==='duel'))return
  rack=on;peek=null;GunBench.whole();tone(on?520:640,on?640:520,.04,.06);paintRoom()
  if(on)browse(0,true);else focusSlot()
 }
 // Escape, or B on a controller: one step out at a time.
 function stepBack(){
  if(page!=='guns')return
  if(PartPicker.spot)PartPicker.close();else if(GunBench.apart)GunBench.take(false);else if(rack)toRack(false);else if(solo)leaveBench();else toPage('match')
 }
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 const photo=(i,fit)=>{const box=make('div','pvpPic'),had=fit&&fitPhotos.get(i),src=fit?had?.k===GunParts.key(fit)&&(had.src||kitPhotos['gun'+i]):kitPhotos['gun'+i];if(!src)photoLater(box,()=>fit&&fitPhoto(i,fit)||kitPicture('gun'+i));else{const im=make('img');im.alt='';im.draggable=false;im.src=src;box.append(im)}return box}
 // The small picture of a gun with the parts you picked, one per gun.
 const fitPhotos=new Map()
 function fitPhoto(i,fit){
  const k=GunParts.key(fit),had=fitPhotos.get(i);if(had?.k===k)return had.src
  let src='';try{const g=gunSubject(i,fit);if(g){photoGun('fit'+i,g,320,208,[.1,-PI/2,.2]);src=kitPhotos['fit'+i]||'';delete kitPhotos['fit'+i]}}catch(e){console.warn('Gun picture',i,e)}
  fitPhotos.set(i,{k,src});return src
 }
 // The parts on a gun as it is shown here: a duel's guns are standard.
 const fitOf=i=>b?.mode==='duel'?null:GunParts.mine(i)
 // Numbers as they are in the arena: damage from the table above, the rest from
 // the tables the guns themselves use. `low` marks the ones where less is better.
 function figures(i){
  const S=GunParts.stock,q=GunParts.sum(i,PartPicker.trying(i)||fitOf(i)),pel=gunPellets[i]?.[0]||1,fade=gunFade[i],wait=S.gunWait[i]/q.rate,far=(fade?fade[0]:gunReach[i])*q.reach,aims=GunFeel.aimTime(i)*q.aim*1000,again=1.56/(S.gunReload[i]*q.reload),climb=(.12+.42*S.gunKick[i]*q.kick)*(wait>.3?2.6:1)
  return [['Damage',bite[i]*pel,160,pel>1?Math.round(bite[i])+' × '+pel:String(Math.round(bite[i]))],
   ['Range',far,150,Math.round(far)+' m'],
   ['Fire rate',60/wait,1000,Math.round(60/wait)+' rpm'],
   ['Magazine',q.rounds,60,String(q.rounds)],
   ['Aim time',aims,500,Math.round(aims)+' ms',true],
   ['Recoil',climb,2,climb.toFixed(2)+'°',true],
   ['Reload',again,3.2,again.toFixed(1)+' s',true]]
 }
 // A large picture, photographed the first time it is wanted. A finished picture
 // in assets/loadout takes its place. Without either, the small one is used.
 const large=new Map()
 function bigPhoto(i){
  if(DATA.loadout?.[i])return DATA.loadout[i]
  if(!large.has(i)){const g=gunSubject(i);if(g)photoGun('big'+i,g,1120,500);large.set(i,kitPhotos['big'+i]||kitPicture('gun'+i)||'');delete kitPhotos['big'+i]}
  return large.get(i)
 }
 const families=[['all','All',()=>true],['rifle','Rifles',k=>k==='rifle'||k==='lmg'],['smg','SMGs',k=>k==='smg'],['shotgun','Shotguns',k=>k==='shotgun'],['sniper','Long range',k=>k==='sniper'||k==='marksman'],['pistol','Pistols',k=>k==='pistol'],['best','Legendary',(k,i)=>gunTier[i]>4]]
 const className={rifle:'Assault rifle',lmg:'Machine gun',smg:'Submachine gun',shotgun:'Shotgun',sniper:'Sniper rifle',marksman:'Marksman rifle',pistol:'Pistol'}
 // 2.24.8 armory: the gun the cursor is on (pointer, arrow keys or pad) stays
 // shown until another is chosen, so the Equip button always means that gun.
 // The gun on show is the real model, live, and comes apart (gunBench.js).
 GunBench.dress=i=>PartPicker.trying(i)||fitOf(i)
 GunBench.onpart=(s,tag)=>partsOpen()&&PartPicker.open(s,tag)
 // Parts can be changed while nothing is locked in: not once you are Ready.
 const partsOpen=()=>page==='guns'&&GunBench.apart&&!rack&&!mine()?.ready&&b?.mode!=='duel'&&b?.phase!=='play'
 PartPicker.setup({gun:()=>peek??picks[slot],may:partsOpen,paint:()=>{paintGun();hints()},done:()=>{paintRoom();hints()}})
 function hints(){
  const p=PartPicker.spot,on=partsOpen();$('pvpRoom').classList.toggle('parting',!!p);$('pvpRoom').classList.toggle('parts',on)
  setText('pvpBrowse',p?'Next part':rack?'Browse':'Next gun');setText('pvpBackText',p?'Close parts':rack?'Close list':'Back');setText('pvpTry',p?'Try a part':'Change parts')
 }
 GunBench.onchange(()=>{if(!GunBench.apart)PartPicker.close();hints();$('pvpApartText').textContent=GunBench.apart?'Put it back together':b?.mode==='duel'||mine()?.ready?'Take the gun apart':'Take apart and change parts';if(GunBench.shown>=0)$('pvpBigFit').textContent=GunBench.fitted(GunBench.shown)})
 // What everyone carries beside the three guns.
 const KIT=[['knife','Knife'],['toss0','Grenade'],['toss1','Sticky bomb'],['aid','Bandage'],['ram','Battering ram']]
 function kitPhoto(k){
  const id='kit-'+k
  if(k==='aid'||k==='ram')return kitPicture(k)
  if(!(id in kitPhotos)){
   kitPhotos[id]=''
   const g=k==='knife'?new T.Group():trailModels[+k.slice(-1)]?.clone();if(k==='knife')fieldKnife(g)
   if(g){g.visible=true;photoGun(id,g,200,150,k==='knife'?[.1,-PI/2,.12]:[.35,-.6,.1])}
  }
  return kitPhotos[id]
 }
 function paintKit(){
  const duel=b?.mode==='duel',box=$('pvpKit')
  box.replaceChildren(...KIT.filter(([k])=>k!=='aid'||!duel).map(([k,name])=>{
   const t=make('div'),pic=make('div','pvpPic'),src=kitPhotos[k==='aid'||k==='ram'?k:'kit-'+k],n=k==='aid'?2:k==='knife'||k==='ram'?0:tossKit[+k.slice(-1)]
   if(src){const im=make('img');im.alt='';im.src=src;pic.append(im)}else photoLater(pic,()=>kitPhoto(k))
   t.append(pic,make('b','',name));if(n)t.append(make('em','',String(n)));return t
  }))
 }
 // A card for the gun in slot k, on the loadout page and in the room.
 function slotCard(k,id){
  const i=picks[k],dev=devHere(k),card=make('button','pvpSlot'+(dev?' dev':'')),label=dev?DEV_NAME:gunCards[i].name
  card.type='button';card.dataset.pvp=id+k;card.append(photo(i,fitOf(i)),make('b','',label),make('kbd','',keyName('Digit'+(k+2))))
  card.setAttribute('aria-label','Slot '+(k+1)+', '+label);return card
 }
 function paintGun(){
  const own=picks[slot],i=peek??own,pic=$('pvpBigPic')
  if(!GunBench.show(i,pic)&&pic.dataset.gun!==String(i)){const src=bigPhoto(i);pic.dataset.gun=i;pic.replaceChildren();if(src){const im=make('img');im.alt='';im.draggable=false;im.src=src;pic.append(im)}}
  $('pvpApart').disabled=!GunBench.live
  const isDev=i===own&&devHere(slot),name=isDev?DEV_NAME:gunCards[i].name
  setText('pvpBigName',name)
  setText('pvpBigAbout',isDev?'Testing only. Locks onto the nearest rival and goes through walls. Shown as Dev Test Gun in the kill feed. Press \\ to remove.':i===GOLD?'Cannot be picked. It lies in the middle of the Village map.':about(i))
  setText('pvpBigClass',isDev?'Testing tool':className[GunFeel.kinds[i]]||'Gun');setText('pvpBigTier',isDev?'Testing':tierNames[gunTier[i]]||'')
  const rounds=GunParts.sum(i,PartPicker.trying(i)||fitOf(i)).rounds;setText('pvpBigAmmo',rounds===1?'1 round':rounds+(gunPellets[i]?' shells':' rounds'));setText('pvpBigFit',GunBench.fitted(i))
  for(const el of [$('pvpBig'),$('pvpRows')]){el.dataset.tier=gunTier[i];el.classList.toggle('dev',isDev)}
  const box=$('pvpStats'),was=figures(own),rows=figures(i)
  if(box.childElementCount!==rows.length)box.replaceChildren(...rows.map(()=>{const r=make('div');r.append(make('span'),make('b'),make('em'),make('u'));return r}))
  rows.forEach(([name,v,most,text,low],k)=>{
   const [n,b2,d,u]=box.children[k].children,gap=v-was[k][1],same=abs(gap)<most*.004
   n.textContent=name;b2.textContent=text;u.style.setProperty('--v',Math.round(100*clamp(v/most))+'%');u.style.setProperty('--w',Math.round(100*clamp(was[k][1]/most))+'%');u.style.setProperty('--o',same?'0':'1')
   d.className=same?'':gap>0!==!!low?'up':'down';d.textContent=same?'':(gap>0?'+':'−')+(most<5?abs(gap).toFixed(most<3?2:1):Math.round(abs(gap)))
  })
  // The Equip button says what a press does, or why it does nothing.
  const e=$('pvpEquip'),at=picks.indexOf(i),duel=b?.mode==='duel',ready=!!mine()?.ready
  e.dataset.gun=i
  e.textContent=duel?'Set by the duel':barred(i)?'Found in the arena':at===slot?'Equipped':ready?'Unready to change':at>=0?'Swap to slot '+(slot+1):'Equip to slot '+(slot+1)
  e.disabled=duel||barred(i)||at===slot||ready
  for(const c of $('pvpGuns').children)if(c.dataset.pvp)c.toggleAttribute('data-peek',c.dataset.pvp==='gun'+i)
 }
 function paintRoom(){
  if(b)paintScore()
  const root=$('pvpRoom');if(root.hidden||!b&&!solo)return
  picks??=loadPicks()
  const own=mine(),over=b?.phase==='over',duel=b?.mode==='duel',locked=!!own?.ready||duel,focus=document.activeElement?.dataset?.pvp
  if(locked)rack=false
  root.dataset.page=page;root.dataset.map=b?.map||'';root.classList.toggle('solo',!b);root.classList.toggle('duel',duel);root.classList.toggle('racked',rack)
  $('pvpMatch').hidden=page!=='match';$('pvpLoad').hidden=page!=='guns';$('pvpRack').hidden=!rack;$('pvpChange').disabled=locked
  if(!partsOpen())PartPicker.close();hints()
  if(b)paintMatch(own,over,duel)
  if(page==='guns'){
   $('pvpSlots').replaceChildren(...[0,1,2].map(k=>{const card=slotCard(k,'slot');card.setAttribute('aria-pressed',String(k===slot));card.disabled=duel;card.onclick=()=>k===slot?toRack(true):toSlot(k);return card}))
   if(rack)paintRack(locked)
   paintKit();paintGun()
  }
  if(focus)document.querySelector('#pvpRoom [data-pvp="'+focus+'"]')?.focus({preventScroll:true})
 }
 // The room itself: who is in it, the rules, the map and the guns you bring.
 function paintMatch(own,over,duel){
  MapMood.ahead(b.map)
  setText('pvpTitle',(b.size===2?'2v2':'1v1')+(duel?' duel':''))
  setText('pvpSub',duel?'One life a round, first to 6. Both sides get the same two guns, changed every second round.':'First to 10 kills. You start every life with your three guns.')
  setText('pvpCode',b.practice?'Offline':b.code||'········');$('pvpCopy').hidden=!!b.practice
  const people=[...b.players.values()].filter(p=>!p.bot).length
  for(const [id,on,off] of [['pvpOne',b.size===1,people>2],['pvpTwo',b.size===2],['pvpTen',!duel],['pvpDuel',duel],['pvpRing',b.map==='ring'],['pvpSluice',b.map==='sluice'],['pvpYard',b.map==='yard'],['pvpRuins',b.map==='ruins'],['pvpMeridian',b.map==='meridian'],['pvpDrydock',b.map==='drydock'],['pvpLaststop',b.map==='laststop'],...Bots.LEVELS.map((l,i)=>['pvpLv'+i,b.level===i]),...TIMES.map((t,i)=>['pvpTime'+i,(b.time||0)===i])]){$(id).setAttribute('aria-pressed',String(on));$(id).disabled=!b.isHost||!!off}
  const teams=$('pvpTeams');teams.replaceChildren()
  for(const t of [0,1]){
   const box=make('div','pvpTeam');box.style.setProperty('--team',teamCss[t]);box.append(make('h3','',teamName[t]+(over?'  '+b.score[t]:'')))
   const list=[...b.players.values()].filter(p=>p.team===t)
   for(let k=0;k<b.size;k++){
    const p=list[k],row=make('div','pvpPlayer'+(p?p.ready?' set':'':' open')+(p?.bot?' bot':''));row.append(make('b','',p?named(p)+(p.id===me?' (you)':''):'Waiting for a player'))
    if(p)row.append(make('span',p.ready?'ok':'',p.bot?Bots.LEVELS[b.level]?.name||'Bot':p.ready?'Ready':'Choosing'))
    // The host fills an open place with a bot, or takes one out.
    if(b.isHost&&!over&&p?.bot){const x=make('button','pvpKick','×');x.type='button';x.dataset.pvp='kick'+p.id;x.setAttribute('aria-label','Remove '+p.name);x.onclick=()=>dropBot(p.id);row.append(x)}
    if(b.isHost&&!p){const x=make('button','pvpAddBot','Add bot');x.type='button';x.dataset.pvp='add'+t+k;x.setAttribute('aria-label','Add a bot to '+teamName[t]);x.onclick=()=>addBot(t);row.append(x)}
    box.append(row)
   }
   teams.append(box)
  }
  $('pvpSwap').hidden=b.size!==2
  // Click one of your guns here and it opens on the loadout page, in parts.
  if(page==='match')$('pvpArms').replaceChildren(...[0,1,2].map(k=>{const card=slotCard(k,'arm');card.title='Take it apart';card.disabled=duel;card.onclick=()=>{slot=k;toPage('guns',true)};return card}))
  const n=b.players.size,waiting=[...b.players.values()].filter(p=>!p.ready&&p.id!==me).map(p=>p.name)
  setText('pvpReady',own?.ready?(b.isHost&&canStart()?'Start match':'Not ready'):'Ready')
  setText('pvpStatus',n<2?(b.practice?'Add a bot to play against':'Send your friend the room code, or add a bot'):!canStart()?(own?.ready?(waiting.length?'Waiting for '+waiting.join(' and '):'Both sides need a player'):waiting.length?'':'Everyone else is ready'):b.isHost?'Everyone is ready':'Waiting for the host to start')
 }
 function paintRack(locked){
  const kinds=$('pvpKinds');if(!kinds.childElementCount)for(const [k,name] of families){const x=make('button','',name);x.type='button';x.dataset.kind=k;x.onclick=()=>{kind=k;paintRoom();$('pvpGuns').scrollTop=0};kinds.append(x)}
  for(const x of kinds.children)x.setAttribute('aria-pressed',String(x.dataset.kind===kind))
  const grid=$('pvpGuns'),down=grid.scrollTop;grid.replaceChildren()
  let tier=-1;const want=families.find(f=>f[0]===kind)[2]
  const order=gunIds.map(i=>[gunCards[i],i]).filter(([,i])=>want(GunFeel.kinds[i],i)).sort((p,q)=>gunTier[q[1]]-gunTier[p[1]]||p[1]-q[1])
  order.forEach(([c,i])=>{
   if(gunTier[i]!==tier){tier=gunTier[i];grid.append(make('h3','pvpTier t'+tier,tierNames[tier]))}
   const card=make('button','pvpGun t'+gunTier[i]+(i===GOLD?' gold':''));card.type='button';card.dataset.pvp='gun'+i
   card.append(photo(i),make('b','',c.name));card.setAttribute('aria-label',c.name+(i===GOLD?', found in the arena':''))
   const at=picks.indexOf(i);card.setAttribute('aria-pressed',String(at>=0));if(at>=0)card.append(make('em','',keyName('Digit'+(at+2))))
   card.disabled=locked||barred(i);card.onclick=()=>{card.focus({preventScroll:true});pick(i)}
   const look=()=>{if(peek!==i){peek=i;paintGun()}};card.onpointerenter=look;card.onfocus=look
   grid.append(card)
  })
  grid.scrollTop=down
 }
 // ---------- keyboard and controller
 // Q and E (or the bumpers) change tab, up and down go through your guns, or
 // through the list when it is open, F or Y takes the gun apart, C or X opens
 // the list, left and right (or Tab) change the type shown, Enter or A equips,
 // Escape or B goes back, Start is Ready.
 const roomUp=()=>(!!solo||!!b&&b.phase!=='play'&&!Match.showing)&&!$('pvpRoom').hidden&&!$('options').open
 function toSlot(k){
  if(b?.mode==='duel')return
  k=(k+3)%3;if(k===slot)return
  PartPicker.close()
  slot=k;peek=null;tone(520,520,.04,.06);paintRoom();if(page==='guns'&&!rack)focusSlot()
 }
 function browse(step,fresh){
  const list=[...$('pvpGuns').querySelectorAll('button:enabled')];if(!list.length)return
  let n=fresh?-1:list.indexOf(document.activeElement)
  if(n<0){n=list.findIndex(x=>x.dataset.pvp==='gun'+(peek??picks[slot]));if(n<0)n=0}
  else n=max(0,min(list.length-1,n+step))
  list[n].focus({preventScroll:true});list[n].scrollIntoView({block:'nearest'})
 }
 function shiftKind(step){
  const n=families.findIndex(f=>f[0]===kind);kind=families[(n+step+families.length)%families.length][0]
  tone(500,540,.03,.05);paintRoom();$('pvpGuns').scrollTop=0;browse(0,true)
 }
 // Through the buttons of the room page, for a controller.
 function walk(step){
  const list=[...$('pvpRoom').querySelectorAll('.pvpPage:not([hidden]) button:enabled,#pvpLeave,#pvpReady')].filter(e=>e.getClientRects().length),n=list.indexOf(document.activeElement)
  list[n<0?0:(n+step+list.length)%list.length]?.focus({preventScroll:true});document.activeElement?.scrollIntoView?.({block:'nearest'})
 }
 let padLoop=false,padWas=0,padNext=0
 function padRoom(t){
  if($('pvpRoom').hidden||!solo&&(!b||b.phase==='play')){padLoop=false;padWas=0;return}
  requestAnimationFrame(padRoom)
  let g;try{g=[...(navigator.getGamepads?.()||[])].find(p=>p?.mapping==='standard')}catch{return}
  if(!g||!document.hasFocus()||!roomUp()){padWas=-1;return}
  const on=k=>!!g.buttons[k]?.pressed,ax=g.axes
  const m=(on(0)?1:0)|(on(1)?2:0)|(on(2)?4:0)|(on(9)?8:0)|(on(12)||ax[1]<-.58?16:0)|(on(13)||ax[1]>.58?32:0)|(on(14)||ax[0]<-.58?64:0)|(on(15)||ax[0]>.58?128:0)|(on(3)?256:0)
  const fresh=m&~padWas;padWas=m
  if(!m)return
  $('pvpRoom').classList.add('nav')
  if(fresh&2){stepBack();return}
  if(fresh&8&&b){$('pvpReady').click();return}
  if(page==='guns'){if(fresh&256)GunBench.take();if(fresh&4)toRack(!rack)}
  if(fresh&1){const el=document.activeElement;if($('pvpRoom').contains(el)&&el.matches('button:enabled'))el.click();else page==='guns'&&!rack?focusSlot():rack?browse(0):walk(0)}
  if(rack){if(fresh&64)shiftKind(-1);else if(fresh&128)shiftKind(1)}
  else if(page==='match'&&fresh&192)walk(fresh&64?-1:1)
  else if(partsOpen()&&fresh&192)PartPicker.move(fresh&64?-1:1)
  if(PartPicker.spot){if(fresh&48)PartPicker.turn(fresh&16?-1:1);return}
  if(m&48&&(fresh&48||t>padNext)){padNext=t+(fresh&48?350:145);const d=m&16?-1:1;if(page==='match')walk(d);else if(rack)browse(d);else if(fresh&48)toSlot(slot+d)}
 }
 addEventListener('keydown',e=>{
  if(!roomUp()||e.ctrlKey||e.metaKey||e.altKey)return
  const c=e.code,el=document.activeElement,guns=page==='guns'
  const key=[0,1,2].find(k=>c===((typeof bindings!=='undefined'&&bindings['Digit'+(k+2)])||'Digit'+(k+2)))
  if(guns&&key!==undefined)toSlot(key)
  else if(guns&&c==='KeyF'){if(!e.repeat)GunBench.take()}
  else if(guns&&c==='KeyC'){if(!e.repeat)toRack(!rack)}
  else if(c==='Escape'){if(guns&&!e.repeat)stepBack();else return}
  else if(guns&&PartPicker.spot&&(c==='ArrowUp'||c==='ArrowDown'))PartPicker.turn(c==='ArrowUp'?-1:1)
  else if(partsOpen()&&(c==='ArrowLeft'||c==='ArrowRight'))PartPicker.move(c==='ArrowLeft'?-1:1)
  else if(guns&&(c==='ArrowUp'||c==='ArrowDown'))rack?browse(c==='ArrowUp'?-1:1):toSlot(slot+(c==='ArrowUp'?-1:1))
  else if(rack&&(c==='ArrowLeft'||c==='ArrowRight'))shiftKind(c==='ArrowLeft'?-1:1)
  else if(rack&&c==='Tab'&&$('pvpRack').contains(el))shiftKind(e.shiftKey?-1:1)
  else if(!guns&&/^Arrow/.test(c))walk(c==='ArrowUp'||c==='ArrowLeft'?-1:1)
  else if(rack&&(c==='Enter'||c==='NumpadEnter')&&!el?.matches?.('button'))$('pvpEquip').click()
  else return
  e.preventDefault();e.stopImmediatePropagation();$('pvpRoom').classList.add('nav')
 },true)
 $('pvpRoom').addEventListener('pointerdown',()=>$('pvpRoom').classList.remove('nav'))
 // Equip puts the gun on show in the chosen slot, as a click on it does.
 $('pvpEquip').onclick=()=>{const i=+$('pvpEquip').dataset.gun;if(!Number.isInteger(i)||!gunCards[i])return;pick(i);document.querySelector('#pvpGuns [data-pvp="gun'+i+'"]')?.focus({preventScroll:true})}
 $('pvpChange').onclick=()=>toRack(!rack)
 $('pvpApart').onclick=()=>GunBench.take()
 $('pvpBack').onclick=stepBack
 GunBench.hands($('pvpBig'))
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
  b.size=n;unready()
  // Down to 1v1: bots make room for people first.
  if(n===1){for(const p of [...b.players.values()].reverse())if(b.players.size>2&&p.bot)dropBot(p.id,true);const l=[...b.players.values()];l.forEach((p,i)=>p.team=i%2)}
  pushRoom()
 }
 for(const [id,key,v] of [['pvpTen','mode','ten'],['pvpDuel','mode','duel'],['pvpRing','map','ring'],['pvpSluice','map','sluice'],['pvpYard','map','yard'],['pvpRuins','map','ruins'],['pvpMeridian','map','meridian'],['pvpDrydock','map','drydock'],['pvpLaststop','map','laststop']])$(id).onclick=()=>{
  if(!b?.isHost||b.phase==='play'||b[key]===v)return
  b[key]=v;unready()
  pushRoom()
 }
 // 2.24.7: the host picks the time of day; the first choice keeps each map's own.
 TIMES.forEach((t,i)=>{$('pvpTime'+i).onclick=()=>{if(!b?.isHost||b.phase==='play'||(b.time||0)===i)return;b.time=i;tone(480,560+i*60,.05,.08);pushRoom()}})
 Bots.LEVELS.forEach((l,i)=>{$('pvpLv'+i).onclick=()=>{if(!b?.isHost||b.phase==='play'||b.level===i)return;b.level=i;tone(520,620+i*80,.05,.08);pushRoom()}})
 // A guest's match starts without a click of theirs, so take the mouse on the first one.
 addEventListener('mousedown',()=>{if(live()&&state==='play'&&!document.pointerLockElement)try{$('view').requestPointerLock?.()?.catch?.(()=>{})}catch{}})

 // Behind the loading screen: the gun the Loadout screen opens on.
 const warm=()=>{try{GunBench.warm(loadPicks()[0]);prepareKitIcons();kitPicture('aid');kitPicture('gun'+loadPicks()[0])}catch(e){console.warn('Loadout warm-up',e)}}
 return {warm,say,inside,bite:g=>bite[g],C,R,on,live,die,walled,dev,devTarget,DEV,label:named,spotFor,botSay,botDoor,
  // No shooting for bots in the count before a match, a duel's freeze, or the end.
  locked4bots:()=>!b||b.phase!=='play'||Match.showing||b.mode!=='duel'&&performance.now()-startClock<COUNT*1000||Match.frozen(),hostNow:()=>performance.now()+(b?.isHost?0:skew?.off||0),get born(){return bornAt},bound,foes,others,open,close,reset,step,frame,fired,strike,harm,sendPower,teamOf,wound,prompt,use,locked,pins,begin,pick,bench,doorMoved:d=>say({t:'door',i:d.id,open:d.open}),spawn,power,paintRoom,
  again,finish,leavePlay,paintScore,double:()=>mine()?.avatar,follow:followPoses,heard:hearShot,ink:t=>teamCss[t],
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
