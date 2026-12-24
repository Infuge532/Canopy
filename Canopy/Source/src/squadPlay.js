// Story host is the only writer of chapter, encounter, gate, boarding and
// checkpoint state. The campaign room identifies the sender independently of JSON.
const SquadPlay=(()=>{
 const votes=new Set(),saved=new Map(),party=new Map(),requests=new Map()
 let frame=0,due=0,epoch=0,last=-1,offset=0,rtt=Infinity,sceneId=false,restoreEpoch=-1
 let opening=0,refresh=0
 function empty(){
  sceneId=false;votes.clear();requests.clear();party.clear();due=0
 }
 function setup(s){
  empty();frame=0;last=-1;epoch=Date.now();restoreEpoch=-1;rtt=Infinity
  saved.clear();s.remoteStamp=null;refresh=0
 }
 function clear(){empty();saved.clear()}
 const time=s=>s.cinema==='rescue'?s.rescueTime:s.cinema?s.flightTime:s.stageTime
 function label(s){
  const n=s.members.length
  s.skip=votes.size?'Waiting for squad to skip ('+votes.size+'/'+n+')':'Space   /   Skip'
 }
 function check(s){
  if(!s.room||!s.cinema)return
  if(sceneId!==s.cinema){sceneId=s.cinema;votes.clear()}
  for(const id of votes)if(!s.members.some(m=>m.id===id))votes.delete(id)
  label(s)
  if(s.room.host&&s.members.length&&votes.size===s.members.length){
   empty();Campaign.skipNow();due=0
  }
 }
 function vote(){
  const s=Campaign.current
  if(!s?.room||!s.cinema)return
  if(!s.room.host){s.room.send({kind:'vote',scene:s.cinema});return}
  check(s)
  if(!s.cinema)return
  votes.add(s.room.local);check(s)
 }
 function troupe(s){
  if(s.cinema)return []
  const a=StoryCast.people.get('jackson/0')
  return (Front().active?Front().cast():[a,...(s.step.chapter>=6?Rescue.crew():[])]).map(actor=>{
   if(!actor?.root.visible)return null
   const v=actor.root.position
   return [v.x,v.y,v.z,actor.root.rotation.y,actor.strideSpeed||0,actor.lowPose||0,+actor.prop.visible].map(x=>Math.round(x*100)/100)
  })
 }
 function follow(s,dt){
  if(s.cinema||s.done)return
  const seated=Boarding.active.seats,climb=Boarding.active.riser
  for(const [i,r] of party){
   if(i>0&&(seated.includes(i-1)||climb?.i===i-1))continue
   const a=Front().active?Front().cast()[i]:i===0?Escort.capt():Rescue.crew()[i-1]
   if(!a)continue
   if(!r){a.root.visible=a.shadow.visible=false;continue}
   const v=new V(...r),p=a.root.position
   if(!a.root.visible||p.distanceToSquared(v)>8)StoryCast.deploy(a,v,r[3])
   const amount=1-Math.exp(-17*dt)
   a.vel.copy(v).sub(p).multiplyScalar(9)
   p.lerp(v,amount)
   const d=r[3]-a.root.rotation.y
   a.root.rotation.y+=Math.atan2(sin(d),cos(d))*amount
   a.prop.visible=!!r[6];a.lowPose=r[5]
   animateActor(a,dt,r[4]);if(!a.prop.visible)StoryCast.relax(a,dt)
   StoryCast.face(a,dt)
  }
 }
 function send(s){
  if(!s.room?.host||!s.step)return
  const clip=Lines.current(s),serial=++frame
  const line=clip&&Lines.busy(s)?{key:typeof clip.key==='string'?clip.key:clip.key.id,time:clip.time,speaker:clip.key.speaker}:null
  const world=SquadActors.world(s,serial)
  // Refresh far NPCs twice per second. Intervening updates carry their slot
  // rather than another full set of injury, orientation and gesture fields.
  if(serial%5)world.npc=world.npc.map(r=>{
   const p=actors[r[0]].root.position
   return world.party.some(([,a])=>Math.hypot(p.x-a.r[0],p.z-a.r[2])<30)?r:[r[0]]
  })
  s.room.send({kind:'snapshot',serial,epoch,world,scene:s.cinema,index:s.index,
   stamp:performance.now(),time:time(s),elapsed,flags:s.flags,stats:s.stats,counter:s.counter,
   objective:s.objective,blocked:s.blocked,board:Boarding.snapshot(),group:troupe(s),line,
   votes:[...votes],done:s.done,doors:shutters.map(d=>+d.open)})
 }
 function sync(s,m){
  if(!s.mission.steps[m.index]||!Number.isInteger(m.serial)||!Number.isFinite(m.time)||!m.world)return
  const reset=s.remoteStamp!==m.epoch
  if(!reset&&m.serial<=last)return
  if(reset){
   if(s.remoteStamp!=null&&m.epoch<s.remoteStamp)return
   if(s.remoteStamp!=null){
    if(s.done){s.done=false;Briefing.hide();requestPlay(false)}
    Campaign.resetGuest()
   }
   s.placed=!!m.scene;s.remoteStamp=m.epoch;empty();refresh=0
  }
  last=m.serial
  const transit=Number.isFinite(rtt)?clamp((performance.now()+offset-m.stamp)/1000,0,.3):0
  if(s.cinema&&s.cinema!==m.scene)Campaign.skipNow()
  if(s.done)return
  if(m.done){Campaign.finish();return}
  if((reset||m.index!==s.index)&&m.scene!=='opening'&&m.scene!=='ridge-arrive'&&m.scene!=='mango-arrive')Campaign.enter(m.index)
  if(s.cinema!==m.scene){
   if(m.scene==='rescue')Rescue.begin(s,0)
   if(m.scene==='ambush')Ambush.begin(s)
   if(typeof m.scene==='string'&&/^(ridge|mango)-/.test(m.scene))Front().begin(s,m.scene)
   if(m.scene==='opening'||m.scene==='ending')Flight.begin(s,m.scene==='ending')
  }
  if(m.scene){
   if(Math.abs(time(s)-m.time-transit)>.115){
    if(m.scene==='rescue')s.rescueTime=m.time+transit
    else s.flightTime=m.time+transit
   }
   votes.clear();for(const id of m.votes)votes.add(id);label(s)
  }else{
   s.stageTime=m.time+transit
   party.clear()
   m.group.forEach((r,i)=>party.set(i,r))
   if(!Front().active&&s.step.chapter===7)Boarding.sync(m.board)
   const clip=Lines.current(s)
   if(m.line){
    const key=m.line.key
    if(!clip||(clip.key.id||clip.key)!==key||!Lines.busy(s)){
     const row=m.line.speaker&&s.mission.dialogue.ambient?.find(r=>r.id===key)
     Lines.play(s,row?{...row,speaker:m.line.speaker}:key)
    }
    if(!clip||Math.abs(clip.time-m.line.time)>.2)Lines.seek(s,m.line.time+transit)
   }else if(clip)Lines.stop(s)
  }
  if(Math.abs(elapsed-m.elapsed)>.25)elapsed=m.elapsed
  s.flags=m.flags;s.stats=m.stats;s.counter=m.counter;s.objective=m.objective;s.blocked=m.blocked
  if(Array.isArray(m.doors))shutters.forEach((d,i)=>{if(m.doors[i]!=null)d.open=!!m.doors[i]})
  SquadActors.apply(s,m.world)
 }
 function receive(s,m,id){
  if(!s.room||!m||typeof m!=='object')return
  const now=performance.now()
  if(!s.room.host){
   if(id!==0)return
   if(m.kind==='snapshot')sync(s,m)
   if(m.kind==='pong'){
    const lag=now-m.echo
    if(lag<rtt){rtt=lag;offset=m.at-(now+m.echo)*.5}
   }
   if(m.kind==='personal'&&m.epoch!==restoreEpoch&&m.epoch===s.remoteStamp){
    restoreEpoch=m.epoch
    if(m.record&&validSurvivor(m.record))restoreSurvivor(m.record)
    else if(Array.isArray(m.point)&&m.point.length===3&&m.point.every(Number.isFinite)){
     const v=TrailNavigation.safe(m.point[0]+.72*(s.room.local%3-1),m.point[2]+.7*Math.ceil(s.room.local/3))
     if(v)place(player,v.x,v.z)
    }
    s.placed=true
   }
   return
  }
  const member=s.members.find(x=>x.id===id)
  if(!member||id===s.room.local)return
  if(m.kind==='pose'){
   if(!SquadActors.accept(s,id,m.pose))return
   if(Number.isFinite(m.ping))s.room.send({kind:'pong',echo:m.ping,at:now},id)
   if(m.need&&!s.cinema){
    send(s)
    const entry=saved.get(id)
    s.room.send({kind:'personal',epoch,point:player.root.position.toArray(),record:entry?.name===member.nick&&entry.restore?entry.data:null},id)
   }else if(m.save&&validSurvivor(m.save)&&JSON.stringify(m.save).length<6500){
    saved.set(id,{name:member.nick,data:m.save,restore:false})
   }
  }else if(m.kind==='vote'&&s.cinema&&m.scene===s.cinema){
   check(s);if(s.cinema){votes.add(id);check(s)}
  }else if(!s.cinema&&m.kind==='use'&&m.id===s.step.id&&s.step.action){
   const p=SquadActors.point(id)
   if(!p||!s.point||p.distanceTo(s.point)>s.step.radius+.65||SquadActors.health(id)<=0)return
   Campaign.activate(id);due=0
  }
 }
 function tick(s,dt){
  if(!s.room||s.done)return
  if(s.room.host){
   check(s)
   if(!s.cinema)sceneId=false
   if(opening>0&&(opening-=dt)<=0)s.room.accepting(false)
  }else follow(s,dt)
  if((due-=dt)>0)return
  due=.1
  if(s.room.host)send(s)
  else{
   const pulse=refresh++%8===0
   s.room.send({kind:'pose',pose:SquadActors.local(s),ping:pulse?performance.now():undefined,
    need:!s.placed&&!s.cinema,save:pulse&&!s.cinema&&s.placed?encodeSurvivor():undefined})
  }
 }
 Campaign.register({setup,clear,tick,receive,roster(s){if(s.room?.host)check(s)},
  enter(s,st){
   if(!s.room?.host)return
   opening=st.checkpoint?18:0;s.room.accepting(!!opening);due=0
  },
  finished(s){send(s)},
  save(s,out){if(s.room?.host)out.members=[...saved].map(([id,r])=>[id,{name:r.name,data:r.data}])},
  restore(s,out){
   if(!s.room?.host)return
   epoch=Date.now()
   for(const [id,r] of out.members||[])saved.set(id,{...r,restore:true})
  }
 })
 return {vote,receive,tick,send,get votes(){return votes.size}}
})()
