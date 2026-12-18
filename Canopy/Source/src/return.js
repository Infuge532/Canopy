// Rescued party. Shared Escort owns A*, motion, collision, pose, footsteps and IK.
const ReturnParty=(()=>{
 const actors=()=>Rescue.crew()
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
 const position=a=>a.root.position
 const frozen=new Set(),entries=new Map()
 let running=false,restored=null,clock=0,due=0,last={},speaker=-1
 const slots=[[0,1.9],[-1.23,2.1],[1.19,2.33],[-.52,3.4],[-2.1,3.8],[1.98,3.68],[.18,4.93],[.39,3.4],[-1.26,5.1],[1.38,5.17],[.88,.96]]
 function freeze(a){
  if(!a||frozen.has(a))return
  frozen.add(a);Escort.reset(a);a.lowPose=0
 }
 function clear(){
  for(const a of entries.keys()){a.lowPose=0;Escort.reset(a)}
  entries.clear();frozen.clear();restored=null;running=false;last={};clock=0;due=9;speaker=-1
 }
 function enter(s,st){
  running=s.mission.id==='bamboo'&&(st.chapter===6||st.id==='extract')
  if(!running)return
  if(!actors().length||!actors()[0].root.visible)PrisonCast.finish()
  const captain=Escort.capt()
  if(!captain.root.visible)StoryCast.deploy(captain,TrailNavigation.safe(-20.52,-1.35)||position(player))
  const src=restored
  if(src){clock=src.time;last=src.last;due=src.due;speaker=src.speaker}
  if(!entries.size&&!src)due=9
  for(const [i,a] of [...actors(),captain].entries()){
   if(frozen.has(a))continue
   if(src?.points?.[i]){
    const [x,y,z,angle]=src.points[i]
    if([x,y,z,angle].every(Number.isFinite)) {
     StoryCast.deploy(a,{x,z},angle);position(a).set(x,y,z)
    }
   }
   a.prop.visible=false;Escort.reset(a)
   entries.set(a,{i,prev:position(a).clone(),blocked:0,adjusted:false,goal:null,next:0,react:0,watch:null,heading:null,forward:new V(0,0,1)})
  }
  restored=null
  if(st.chapter===6)s.counter='Allies accounted for   10/10'
 }
 function leaderFor(i,leaders){
  if(i===10)return player
  return leaders[i%leaders.length]
 }
 function goalFor(f,anchor,rank,airstrip){
  const [side,back]=slots[rank],p=position(anchor)
  if(airstrip)return TrailNavigation.safe(-71.6+side*1.1,55+(back-3.4)*1.3)
  const dir=f.forward
  return TrailNavigation.safe(p.x-dir.x*back+dir.z*side,p.z-dir.z*back-dir.x*side)
 }
 function visible(p,observers){
  const q=p.clone();q.y+=1.45
  const projection=q.clone().project(camera)
  if(Math.abs(projection.x)<1.17&&Math.abs(projection.y)<1.3&&projection.z<1&&projection.z>0)return true
  for(const a of observers){
   if(a===player)continue
   const d=q.clone().sub(position(a)),r=d.length()
   if(r<3||(-Math.sin(a.root.rotation.y)*d.x-Math.cos(a.root.rotation.y)*d.z)>r*.2)return true
  }
  return false
 }
 function recover(a,f,anchor,observers,party,airstrip){
  const p=position(a),base=airstrip?new V(-71.6,0,55):position(anchor),bad=!Number.isFinite(p.x+p.y+p.z)||p.y< -6
  if(!bad&&visible(p,observers))return false
  // Search close rings first and never choose a destination a teammate can see.
  for(let ring=2;ring<=9;ring++)for(let step=0;step<16;step++){
   const angle=(step+f.i)*Math.PI/8
   const q=TrailNavigation.safe(base.x+Math.cos(angle)*ring,base.z+Math.sin(angle)*ring)
   if(!q||visible(q,observers)||party.some(b=>b!==a&&dist(position(b),q)<.9))continue
   p.copy(q);f.prev.copy(q);f.blocked=0;f.next=0;f.adjusted=false
   Escort.reset(a);for(const leg of a.legs)leg.lock=null
   return true
  }
  return false
 }
 function separate(a,neighbors,old){
  // Velocity steering in Escort handles the approach. A final short contact
  // projection prevents two bodies exchanging sides in narrow openings.
  const p=position(a)
  for(const b of neighbors){
   if(a===b||!b.root.visible)continue
   const other=position(b),d=dist(p,other)
   if(d>=.585||Math.abs(p.y-other.y)>1.42)continue
   let x=p.x-other.x,z=p.z-other.z
   if(d<.001){x=old.x-other.x;z=old.z-other.z}
   const k=(.585-d)/Math.max(.001,Math.hypot(x,z))
   const v=a.vel.clone()
   a.vel.set(x*k,0,z*k)
   moveActor(a,1);a.vel.copy(v)
  }
 }
 function assist(){
  const a=actors()[7],b=actors()[3]
  if(frozen.has(a)||frozen.has(b)||!a?.root.visible||!b?.root.visible)return
  const gap=dist(position(a),position(b))
  if(gap>1.04||Math.abs(position(a).y-position(b).y)>.29)return
  const weight=(1-smooth((gap-.71)/.33))*(1-a.lowPose)
  if(weight<.04)return
  const support=(who,other,high)=>{
   const local=who.root.worldToLocal(position(other).clone()),sign=local.x<0?-1:1
   const [upper,fore,hand]=who.joints.find(j=>j[3]===sign)
   const point=other.chest.getWorldPosition(new V())
   const arm=upper.getWorldPosition(new V()),elbow=fore.getWorldPosition(new V()),wrist=hand.getWorldPosition(new V())
   point.y+=high?.085:-.077
   point.lerp(arm,.22)
   const pole=new V(sign*.32,-.51,.38).applyQuaternion(who.root.quaternion)
   solveBodyChain(who,{thigh:upper,shin:fore,foot:hand},sign>0?1:0,arm,elbow,wrist,wrist.clone().lerp(point,weight),pole,hand.getWorldQuaternion(new T.Quaternion()))
   followPads(who)
  }
  support(a,b,true);support(b,a,false)
 }
 function chatter(s,party){
  if(s.step.chapter!==6||s.step.id==='rescue'||clock<due||s.caption||Lines.busy(s))return
  const eligible=(s.mission.dialogue.ambient||[]).filter(r=>{
   const i=r.prisoner-1
   return i!==speaker&&party[i]?.root.visible&&dist(position(party[i]),position(player))<11&&
    (last[r.id]===undefined||clock-last[r.id]>(r.cooldown||110))
  })
  if(!eligible.length)return
  const row=eligible[Math.floor(Math.random()*eligible.length)]
  speaker=row.prisoner-1;last[row.id]=clock;due=clock+10+Math.random()*9
  Lines.play(s,{...row,speaker:DATA.prisoners[speaker].name})
 }
 function tick(s,dt){
  if(Campaign.guest())return
  if(!running||s.done||s.cinema||collapse||dt<=0)return
  clock+=dt
  const airstrip=s.step.id==='extract',crew=actors(),party=[...crew,Escort.capt()]
  const viewers=StoryEncounter.targets().filter(a=>a?.root?.visible&&a.hp>0)
  if(!viewers.includes(player))viewers.unshift(player)
  const nearby=StoryEncounter.living().filter(a=>a.root.visible)
  const reports=nearby.filter(a=>a.flare>0||a.cool<.14&&a.target)
  const leaders=viewers.slice(0,s.members?.length||1)
  for(const [a,f] of entries){
   if(frozen.has(a)||!a.root.visible)continue
   const p=position(a),anchor=leaderFor(f.i,leaders),leader=position(anchor)
   if(!Number.isFinite(p.x+p.z+p.y)||p.y< -6){
    recover(a,f,anchor,viewers,party,airstrip);continue
   }
   if(s.step.id==='rescue'){StoryCast.idle(a,dt,leader);continue}
   if(anchor.vel?.lengthSq()>.09){
    const heading=anchor.vel.clone();heading.y=0
    f.forward.lerp(heading.normalize(),1-Math.exp(-dt*3)).normalize()
   }
   if(!f.goal||clock>=f.next){
    const rank=airstrip||f.i===10?f.i:Math.floor(f.i/leaders.length)
    f.goal=goalFor(f,anchor,rank,airstrip)||leader.clone()
    f.next=clock+.42+f.i*.022
   }
   const noise=reports.find(b=>dist(position(b),p)<13)
   if(noise){f.react=.79+f.i*.045;f.watch=position(noise).clone()}
   f.react=Math.max(0,f.react-dt)
   const duck=f.react>.18
   a.lowPose=mix(a.lowPose||0,duck?.87:0,1-Math.exp(-dt*7))
   const d=dist(p,f.goal),old=p.clone()
   const pace=clamp(1.23+d*.53,1.25,4.52)*(p.y<0?.72:1)*(duck?.48:1)
   Escort.follow(a,f.goal,dt,{speed:pace,radius:airstrip?.34:.53,focus:f.react?f.watch:d<.68?leader:null,separate:party})
   separate(a,party,old)
   if(dist(f.prev,p)>.32||d<.87){f.prev.copy(p);f.blocked=0;f.adjusted=false}
   else f.blocked+=dt
   if(f.blocked>4&&!f.adjusted){Escort.reset(a);f.adjusted=true;f.next=0}
   if(f.blocked>10){if(!recover(a,f,anchor,viewers,party,airstrip))f.blocked=9.54}
  }
  if(s.step.id!=='rescue')assist()
  if(!reports.length)chatter(s,party)
 }
 Campaign.register({enter,tick,clear,exit:clear,
  save(s,out){
   if(!running)return
   out.party={time:clock,due,last:{...last},speaker,points:[...actors(),Escort.capt()].map(a=>[...position(a).toArray(),a.root.rotation.y])}
  },
  restore(s,extra){restored=extra.party}
 })
 return {actors,freeze,tick}
})()
