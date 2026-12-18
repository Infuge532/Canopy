// Story companions walk on the same navigation grid, collisions and character
// mixer as the player. Only goals and the pacing policy differ between roles.
const Escort=(()=>{
 const followers=new WeakMap()
 const capt=()=>StoryCast.actor('jackson')
 const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
 function reset(a){
  followers.delete(a)
  a.target=null
  a.vel.set(0,0,0)
 }
 function turn(a,v,dt){
  if(Math.abs(v.x)+Math.abs(v.z)<.002)return
  const ang=Math.atan2(-v.x,-v.z)-a.root.rotation.y
  a.root.rotation.y+=Math.atan2(Math.sin(ang),Math.cos(ang))*(1-Math.exp(-7*dt))
 }
 function follow(a,goal,dt,{speed=2.8,radius=.8,focus=null,separate=[],hold=false}={}){
  if(!goal||!a?.root.visible||a.hp<=0)return false
  const p=a.root.position
  let f=followers.get(a)
  if(!f){
   f={route:[],i:0,age:0,stalled:0,last:p.clone(),goal:null,precision:false}
   followers.set(a,f)
  }
  f.age+=dt
  const remaining=distance(p,goal)
  const close=remaining<=radius
  const changed=!f.goal||distance(goal,f.goal)>.71
  if(!hold&&!close&&(!f.goal||changed&&f.age>.48||f.stalled>.58||!f.route.length&&f.age>1.35)){
   f.precision=f.stalled>.58
   f.route=TrailNavigation.path(p,goal);f.goal=goal.clone()
   f.age=f.i=f.stalled=0;f.last.copy(p)
  }
  const reach=f.precision?.085:.215
  while(f.i<f.route.length&&distance(p,f.route[f.i])<reach)f.i++
  const target=f.route[f.i]||goal
  const dir=target.clone().sub(p);dir.y=0
  if(!hold&&!close&&speed>0){
   const v=Math.min(speed,Math.max(.34,(remaining-radius)*3.2))
   dir.normalize().multiplyScalar(v)
   for(const other of separate){
    if(a===other||!other?.root.visible)continue
    const offset=p.clone().sub(other.root.position);offset.y=0
    const n=offset.length()
    if(n<.79&&n>.001)dir.addScaledVector(offset,2.3*(.79-n)/n)
   }
   a.vel.lerp(dir,1-Math.exp(-dt*(f.precision?22:13)))
  }else{
   a.vel.multiplyScalar(Math.exp(-14*dt))
   if(a.vel.lengthSq()<.001)a.vel.setScalar(0)
  }
  const before=p.clone()
  if(a.vel.lengthSq()>.00002)moveActor(a,dt)
  const pace=Math.min(5,distance(before,p)/Math.max(.001,dt))
  if(distance(p,f.last)>.12){f.last.copy(p);f.stalled=0}
  else if(!hold&&!close&&speed>.25)f.stalled+=dt
  const facing=focus?focus.clone().sub(p):a.vel
  turn(a,facing,dt)
  if(p.y<0&&pace>.42&&(a.wetStep-=dt)<=0){splash(p.x,p.z,.61);a.wetStep=.8}
  animateActor(a,dt,pace)
  if(!a.prop?.visible)StoryCast.relax(a,dt)
  StoryCast.face(a,dt)
  return distance(p,goal)<=radius
 }
 let state=null,restored=null
 function enter(s,st,restore){
  if(st.id==='landing'||s.mission.id!=='bamboo')return
  if(st.chapter>4){
   const a=StoryCast.people.get('jackson/0')
   if(a&&state){reset(a);a.prop.visible=false}
   state=null;return
  }
  const a=capt(),point=restore&&restored
  if(point||!a.root.visible){
   const spawn=point?TrailNavigation.safe(point.x,point.z):TrailNavigation.safe(player.root.position.x+1,player.root.position.z)
   StoryCast.deploy(a,spawn||player.root.position,point?.yaw||0)
  }
  reset(a)
  const stop=st.action?TrailNavigation.safe(s.point.x+1.42,s.point.z+.25):null
  state={goal:stop||s.point.clone(),elapsed:0,quiet:0,watch:0,pause:false,check:0,next:1.12,enemy:null}
  restored=null
  a.prop.visible=false
 }
 function opponent(a,d){
  if(Campaign.guest()||d>13||player.hp<=0)return null
  let nearest=null,range=15
  for(const b of actors){
   if(!b.root.visible||b.hp<=0||b.pacific?.profile.role!=='guard'||b.condition?.yielded)continue
   const r=distance(a.root.position,b.root.position)
   if(r<range&&fieldHealth.screen(eye(a),eye(b))<runRules.rivals.dense){nearest=b;range=r}
  }
  return nearest
 }
 function support(a,b){
  if(!b||!b.root.visible||b.hp<=0||Campaign.guest())return
  const start=eye(a),end=eye(b)
  if(fieldHealth.screen(start,end)>=runRules.rivals.dense)return
  const aim=end.sub(start).normalize()
  if(a.root.getWorldDirection(new V()).dot(aim)>-.79)return
  a.flare=.09
  fxShot(true,0,.64/(1+dist(player,a)*.09))
  const dest=eye(b);dest.y-=.24
  if(rnd()<.46){
   const surface=clothRay(b,new T.Ray(start,dest.clone().sub(start).normalize()),dist(a,b)+.7)
   damage(b,rand(12,18),a,surface?.point||dest,surface)
   // A story companion is not part of the guard's player roster. Reacquire
   // a participant through the encounter module on the next AI update.
   if(b.target===a){b.target=null;b.think=0}
  }else dest.add(new V(rand(-1.3,1.3),rand(-.6,.6),rand(-.8,.8)))
  CharacterCore.pass(start,dest,[b],a)
  trace(a.prop.localToWorld(new V(0,.01,-.59)),dest)
 }
 function tick(s,dt){
  if(Campaign.guest())return
  if(!state||s.cinema||s.done||collapse||player.hp<=0||!dt)return
  const a=capt(),p=a.root.position,h=player.root.position,d=distance(p,h)
  if(!a.root.visible||a.hp<=0)return
  const f=state
  f.elapsed+=dt
  f.quiet=player.vel.length()<.16?f.quiet+dt:0
  f.check-=dt;f.next-=dt
  if(f.check<=0||f.enemy&&f.enemy.hp<=0){
   f.check=.37
   const enemy=opponent(a,d)
   if(enemy!==f.enemy)f.next=.72
   f.enemy=enemy
  }
  const behind=distance(h,f.goal)>distance(p,f.goal)+.16
  const waiting=behind&&(d>(f.pause?4.1:7)||f.quiet>1.12&&d>3.45)
  const near=distance(p,f.goal)<.86
  f.pause=waiting
  if(!waiting&&!near&&behind&&d>2.8&&f.elapsed%6.9>6.04)f.watch=.27
  else f.watch=Math.max(0,f.watch-dt)
  const target=f.enemy
  const speed=behind?2.54-1.32*clamp((d-2.65)/4):Math.min(4.36,2.8+d*.29)
  a.target=target
  a.prop.visible=!!target
  const focus=target?.root.position||((waiting||near||f.watch>0)?h:null)
  follow(a,f.goal,dt,{speed,radius:.8,focus,hold:waiting||!!target||f.watch>0})
  if(target&&f.next<=0){support(a,target);f.next=rand(1.23,1.95)}
 }
 Campaign.register({enter,tick,
  clear(){state=null;restored=null},
  save(s,extras){
   if(!state)return
   const a=capt(),p=a.root.position
   extras.jackson={x:p.x,z:p.z,yaw:a.root.rotation.y}
  },
  restore(s,extras){
   const p=extras.jackson
   restored=p&&[p.x,p.z,p.yaw].every(Number.isFinite)?p:null
  }
 })
 return {capt,follow,reset}
})()
