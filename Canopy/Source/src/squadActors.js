// Actor state only. SquadPlay owns the room clock, progression and checkpoints.
// Reuse the field rig, packet interpolation, gesture and injury models.
const SquadActors=(()=>{
 const peers=new Map(),guards=new Set()
 const finite=(a,n,cap=10000)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<cap)
 const poseOK=r=>finite(r,8,1e6)&&Math.abs(r[0])<5000&&r[1]>-15&&r[1]<100&&Math.abs(r[2])<5000&&r[4]>=0&&r[4]<=200&&Number.isInteger(r[5])&&r[6]>=0&&r[6]<80
 const round=x=>Math.round(x*1000)/1000
 let session=null,sequence=0
 function local(s){
  const data=avatarRow(player)
  return {r:data,g:localGesture().map(round),v:compactActive?propIndex:0,re:round(clamp(reload/1.56)),p:round(stride.prone||0),
   u:unarmed?[exchange?.side||0,round(exchange?.t||0),round(clasp||0),0]:null}
 }
 function valid(m){
  return m&&poseOK(m.r)&&m.r[4]<=100&&(finite(m.g,16,20)||finite(m.g,12,20))&&Number.isInteger(m.v)&&m.v>=0&&m.v<=3&&
   Number.isFinite(m.re)&&Number.isFinite(m.p)&&(!m.u||finite(m.u,4,5))
 }
 function point(id){
  if(!session)return null
  if(id===session.room.local)return player.root.position.clone()
  const r=peers.get(id)?.pose?.r
  return r?new V(r[0],r[1],r[2]):null
 }
 function health(id){
  if(!session)return 0
  if(id===session.room.local)return player.hp
  return peers.get(id)?.pose?.r[4]??0
 }
 function setHealth(id,hp){
  if(!session||!Number.isFinite(hp))return
  const n=clamp(hp,0,100),peer=peers.get(id)
  if(session.room.local===id)player.hp=n
  else if(peer?.pose){peer.pose.r[4]=n;peer.a.hp=n}
 }
 function remove(id){
  const p=peers.get(id)
  if(!p)return
  p.label.remove()
  const a=p.a
  a.root.visible=a.shadow.visible=false
  a.partner=false;a.sample=a.replica=null
  releaseRagdoll(a);peers.delete(id)
 }
 function roster(s){
  if(!s.room)return
  const ids=new Set(s.members.map(m=>m.id))
  for(const id of peers.keys())if(!ids.has(id))remove(id)
  for(const m of s.members){
   if(m.id===s.room.local||peers.has(m.id))continue
   const a=StoryCast.actor('player',10+m.id)
   a.root.visible=a.shadow.visible=false
   const label=document.createElement('div')
   label.textContent=DATA.squad.callsigns[m.id].toUpperCase()
   label.style.cssText='position:absolute;left:0;top:0;pointer-events:none;line-height:1;color:#a8f5d4;font:700 12px Consolas,monospace;letter-spacing:.09em;text-shadow:0 1px 4px black;background:#051911a6;border-bottom:2px solid currentColor;padding:4px 7px'
   label.hidden=true;$('hud').append(label)
   peers.set(m.id,{a,label,pose:null,lastHit:-1})
  }
 }
 function targets(){
  const group=[player]
  for(const p of peers.values())if(p.pose&&p.a.hp>0&&p.a.root.visible)group.push(p.a)
  return group
 }
 function setup(s){
  if(!s.room)return
  session=s;roster(s)
  StoryEncounter.bind({targets,hurt})
 }
 function clear(){
  for(const id of peers.keys())remove(id)
  for(const i of guards){
   const a=actors[i];a.sample=a.replica=null
   releaseRagdoll(a);StoryCast.release(a);a.hp=0;a.root.visible=a.shadow.visible=false
  }
  guards.clear();sequence=0;session=null;StoryEncounter.bind(null)
 }
 function accept(s,id,m){
  const peer=peers.get(id)
  if(s!==session||!peer||!valid(m))return false
  const a=peer.a,r=m.r
  if(!peer.pose||r[5]!==peer.pose.r[5]||r[4]>0&&!a.hp){
   releaseRagdoll(a);a.partner=false
   StoryCast.deploy(a,{x:r[0],z:r[2]},r[3]);a.partner=true
   a.sample=a.replica=null;a.generation=r[5]
  }
  a.root.visible=a.shadow.visible=!s.cinema
  a.combo=m.u;a.prone=clamp(m.p);a.flare=r[7]>.5?.06:0
  readGesture(a,m.g);a.viewIndex=m.v;a.reloadPose=clamp(m.re)
  if(!r[4]&&a.hp>0){a.hp=0;startFall(a,player)}
  if(r[4]>0){queueMotion(a,r);a.replica=r;a.hp=r[4]}
  peer.pose=m
  return true
 }
 function world(s,tickNumber){
  const party=[[s.room.local,local(s)]]
  for(const [id,p] of peers)if(p.pose)party.push([id,p.pose])
  const npc=StoryEncounter.slots.map((i,j)=>{
   const a=actors[i]
   return [i,a.pacific?.profile.index??j%6,avatarRow(a),+a.root.visible,encodeCondition(a)]
  })
  return {party,npc,tick:tickNumber}
 }
 function apply(s,w){
  if(s!==session||s.room.host||!w||!Array.isArray(w.party)||w.party.length>10||!Array.isArray(w.npc)||w.npc.length>=actors.length)return
  for(const packet of w.party)if(Array.isArray(packet))accept(s,packet[0],packet[1])
  const visible=new Set()
  for(const packet of w.npc){
   if(!Array.isArray(packet))continue
   const [i,style,r,shown,condition]=packet
   if(packet.length===1&&guards.has(i)){visible.add(i);continue}
   if(!Number.isInteger(i)||i<=0||i>=actors.length||!Number.isInteger(style)||style<0||style>5||!poseOK(r))continue
   visible.add(i)
   const a=actors[i]
   if(!guards.has(i)||a.generation!==r[5]||a.hp<=0&&r[4]>0){
    releaseRagdoll(a)
    place(a,r[0],r[2]);a.generation=r[5];a.replica=a.sample=null
    StoryCast.guard(a,style);guards.add(i)
   }
   receiveAvatar(a,r);restoreCondition(a,condition)
   a.root.visible=a.shadow.visible=!!shown||r[4]>0&&scopedIn()&&dist(a,player)<patrolSight()
  }
  for(const i of guards)if(!visible.has(i)){
   const a=actors[i];a.hp=0;a.root.visible=a.shadow.visible=false;a.replica=a.sample=null
   releaseRagdoll(a);StoryCast.release(a);guards.delete(i)
  }
 }
 function hurt(a,n,source,surface){
  const s=session
  if(!s?.room)return false
  if(s.room.host){
   if(!a.partner)return false
   for(const [id,p] of peers)if(a===p.a){
    s.room.send({kind:'actor-hurt',i:actors.indexOf(source),value:round(n)},id)
    return true
   }
   return false
  }
  if(a===player)return false
  const i=actors.indexOf(a)
  if(i<1)return false
  if(source===player&&!s.cinema&&guards.has(i)){
   s.room.send({kind:'actor-tag',seq:++sequence,i,gen:a.generation,n,w:surface?.gun||0,u:surface?.u||undefined,anchor:surface?.anchor})
  }
  return true
 }
 function receive(s,m,who){
  if(!m||s!==session||s.cinema||s.done)return
  if(!s.room.host){
   if(who!==0)return
   if(m.kind==='actor-hurt'&&Number.isFinite(m.value)&&m.value>0&&m.value<=100&&Number.isInteger(m.i)&&m.i>0&&actors[m.i])
    damage(player,m.value,actors[m.i])
   if(m.kind==='actor-hit'){
    GunFeel.mark(m.eliminated?'kill':'body')
    if(m.eliminated)kills++
   }
   return
  }
  const peer=peers.get(who)
  if(m.kind!=='actor-tag'||!peer?.pose||peer.a.hp<=0||!Number.isSafeInteger(m.seq)||m.seq<=(peer.seq||0))return
  peer.seq=m.seq
  if(!StoryEncounter.slots.includes(m.i)||![28,36,41,105,110].includes(m.n)||m.w!==undefined&&!validGun(m.w)||elapsed-peer.lastHit<.04)return
  const a=actors[m.i]
  if(!a.hp||m.gen!==a.generation||a===meleeFX?.held)return
  const anchor=decodeAnchor(a,m.anchor)
  if(m.anchor&&!anchor)return
  const contact=anchor?skinPoint(anchor):(m.n===105?a.head:a.chest).getWorldPosition(new V())
  const origin=eye(peer.a),dir=contact.clone().sub(origin),range=dir.length()
  if(range>(m.n===110||peer.pose.u?2.7:gunReach[m.w||0]*gunFarOf(m.u)+1)||obstacle(origin,dir.normalize(),range)<range-.42)return
  const surface=anchor||m.w&&m.n!==110?{part:anchor?anchor.part:m.n===105?3:0,anchor:m.anchor,gun:m.w,u:gunUpCode(m.u)}:null
  const amount=anchor?CharacterCore.power(a,anchor.part===3?105:Math.abs(anchor.part)===1?28:41,range,anchor):m.n===110?max(110,a.hp):m.n
  peer.lastHit=elapsed
  damage(a,amount,peer.a,contact,surface)
  s.room.send({kind:'actor-hit',eliminated:a.hp===0},who)
 }
 function tick(s,dt){
  if(s!==session)return
  for(const p of peers.values()){
   const {a,label,pose}=p
   if(!pose||s.cinema){label.hidden=true;a.root.visible=a.shadow.visible=false;continue}
   a.root.visible=a.shadow.visible=true
   if(a.fall)poseFall(a,dt)
   else if(a.hp>0){
    applyReplica(a,dt)
    if(pose.v||a.models)remoteVariant(a,pose.v)
    if(a.combo&&!a.remoteRoll){a.prop.visible=false;brawlGesture(a,a.combo[0],a.combo[1],a.combo[2])}
    if(a.prone&&typeof applyProneBody==='function')applyProneBody(a,a.prone)
   }
   StoryCast.face(a,dt)
   const top=a.head.getWorldPosition(new V())
   const d=top.distanceTo(camera.position)
   top.y+=.29;top.project(camera)
   label.hidden=top.z>1||top.z<0||Math.abs(top.x)>.93||Math.abs(top.y)>.93||d>37||!a.hp
   if(!label.hidden)label.style.transform='translate('+Math.round((top.x+1)*innerWidth*.5)+'px,'+Math.round((1-top.y)*innerHeight*.5)+'px) translate(-50%,-100%)'
  }
  for(const i of guards){
   const a=actors[i]
   if(a.hp<=0||!a.replica)continue
   interpolateMotion(a,dt);a.flare=a.replica[7]?.04:0
  }
 }
 Campaign.register({setup,enter(s){if(s.room&&session!==s)setup(s)},roster,tick,clear,exit:clear,receive})
 return {local,accept,world,apply,point,health,setHealth}
})()
