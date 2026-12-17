// The airstrip ambush. Thirty soldiers creep through the dense jungle west of
// the strip, opposite the prison trail, and fight from behind its trees: hide,
// lean out, shoot, duck back. Enemies use the shared rival aim, damage and
// ragdolls. Jackson and the ten rescued men fight from the supply crates and
// draw fire, but only players can be killed.
const Ambush=(()=>{
 const COUNT=30,DURATION=15,SEES=62
 const front=[[-72.6,52.5],[-70.6,53.9],[-70.4,50.9],[-70.3,55.4],[-70.6,57.1],[-70.4,58.8],[-70.6,60.5],[-70.5,62.2],[-70.6,63.9],[-71,65.5]]
 // Crate stacks. The second one is left free for the player.
 const CX=-73.9,crates=[49.4,52.6,55.8,59,62.2,65.4,68.6].map(z=>[CX,z])
 // Hayes and nine prisoners, then Jackson, each tucked in behind a stack.
 const line=[[55.3],[48.9],[49.9],[56.3],[58.5],[59.5],[61.7],[62.7],[64.9],[65.9],[68.6]].map(([z])=>[-72.95,z])
 const pool=[],runs=[],marks=new Map()
 let roll=[]
 let grid=null,trees=[],reach=0,lastKill=0,lastCount=0
 let props,lead=null,phase='',done=0,seen=false,clock=0,ready=false,tick0=0,lastShot=0,stand=[]
 const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
 const flatDist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const living=()=>actors.slice(1,COUNT+1).filter(a=>a.hp>0&&a.pacific?.profile.role==='guard'&&!a.condition?.yielded)
 const squad=()=>[...Rescue.crew(),Escort.capt()]
 const active=()=>phase==='movie'||phase==='fight'

 // --- soldiers -----------------------------------------------------------
 // The base game has 17 rivals. The rest join the same roster for this fight
 // only, so saves and the other modes keep their original size.
 function grow(limit=1){
  while(pool.length<COUNT-17&&limit-->0){
   const a=soldier(player.ambushModel);actors.pop()
   a.root.visible=a.shadow.visible=false;a.hp=0
   dressPatrolProp(a)
   pool.push(a)
  }
  return pool.length>=COUNT-17
 }
 function enlist(){
  grow(COUNT)
  for(const a of pool)if(!actors.includes(a))actors.push(a)
 }
 function disband(){
  StoryEncounter.retire()
  for(const a of pool){
   const i=actors.indexOf(a)
   if(i<0)continue
   releaseRagdoll(a);StoryCast.release(a)
   a.hp=0;a.fall=null;a.root.visible=a.shadow.visible=false
   actors.splice(i,1)
  }
  for(const a of actors){a.ambushUntil=0;a.nest=null}
 }
 function free(x,z,pad=.34){
  if(solids.some(o=>Math.abs(o.x-x)<o.r+pad&&Math.abs(o.z-z)<o.r+pad&&Math.hypot(o.x-x,o.z-z)<o.r+pad))return false
  const y=stairY(x,z),[u,v]=wallSlide(x,y,z,.3,1.6)
  return Math.abs(u-x)+Math.abs(v-z)<.01
 }
 // Half-metre walking grid for the jungle. The shared story grid stops at the
 // edge of the trees.
 const GX=-116,GZ=40,GW=78,GD=92
 const cell=(x,z)=>clamp(Math.round((x-GX)*2),0,GW-1)+clamp(Math.round((z-GZ)*2),0,GD-1)*GW
 const spotOf=i=>({x:GX+i%GW/2,z:GZ+Math.floor(i/GW)/2})
 function survey(){
  grid=new Uint8Array(GW*GD)
  const near=solids.filter(o=>o.x>GX-2&&o.x<GX+GW/2+2&&o.z>GZ-2&&o.z<GZ+GD/2+2)
  for(let i=0;i<grid.length;i++){
   const {x,z}=spotOf(i),y=stairY(x,z)
   if(near.some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+.31)**2))continue
   const [u,v]=wallSlide(x,y,z,.3,1.6)
   grid[i]=+(Math.abs(u-x)+Math.abs(v-z)<.01)
  }
  trees=[...woods.values()].filter(t=>!t.fall&&t.position.x> -113&&t.position.x< -80.5&&t.position.z>43.5&&t.position.z<83)
   .map(t=>({id:t.id,x:t.solid.x,z:t.solid.z,r:t.solid.r,taken:null}))
 }
 function route(a,b){
  const start=cell(a.x,a.z),goal=cell(b.x,b.z),via=new Int32Array(GW*GD).fill(-1),queue=[goal]
  via[goal]=goal
  // Search outward from the goal, so each cell points at the next step.
  for(let q=0;q<queue.length&&via[start]<0;q++){
   const i=queue[q],cx=i%GW,cz=Math.floor(i/GW)
   for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const X=cx+u,Z=cz+v,j=X+Z*GW
    if(X<0||Z<0||X>=GW||Z>=GD||via[j]>=0||!grid[j]&&j!==start)continue
    if(u&&v&&(!grid[i+u]||!grid[i+v*GW]))continue
    via[j]=i;queue.push(j)
   }
  }
  if(via[start]<0)return null
  const out=[{x:a.x,z:a.z}]
  for(let i=start,n=0;i!==goal&&n<400;n++){i=via[i];if(i!==goal)out.push(spotOf(i))}
  out.push({x:b.x,z:b.z})
  // Drop points that a straight walk can skip.
  const open=(p,q)=>{const n=Math.ceil(flatDist(p,q)/.22);for(let k=1;k<n;k++){const x=mix(p.x,q.x,k/n),z=mix(p.z,q.z,k/n);if(!grid[cell(x,z)])return false}return true}
  const path=[out[0]]
  for(let i=0;i<out.length-1;){
   let j=Math.min(out.length-1,i+12)
   while(j>i+1&&!open(out[i],out[j]))j--
   path.push(out[j]);i=j
  }
  return path
 }
 // Behind the trunk as seen from a threat, and just clear of it on each side.
 function tuck(t,from){
  const dx=t.x-from.x,dz=t.z-from.z,d=Math.hypot(dx,dz)||1,u=dx/d,v=dz/d
  for(const turn of [0,.3,-.3,.6,-.6]){
   const c=cos(turn),s=sin(turn),x=t.x+(u*c-v*s)*(t.r+.42),z=t.z+(u*s+v*c)*(t.r+.42)
   if(free(x,z,.3))return {x,z}
  }
  return null
 }
 function leans(t,from){
  const dx=t.x-from.x,dz=t.z-from.z,d=Math.hypot(dx,dz)||1,u=dx/d,v=dz/d,out=[]
  for(const side of [1,-1]){
   const r=t.r+.4,x=t.x-v*side*r+u*.32,z=t.z+u*side*r+v*.32
   if(free(x,z,.29))out.push({x,z})
  }
  return out
 }
 const middle=z=>({x:-72.9,z:clamp(z,49,67)})
 function plan(){
  runs.length=0;survey()
  const spots=trees.map(t=>({t,hide:tuck(t,middle(t.z)),leans:leans(t,middle(t.z))})).filter(s=>s.hide&&s.leans.length)
  const used=[]
  for(let i=0;i<COUNT;i++){
   // Three loose belts, spread along the whole tree line.
   const row=i%3,want={x:[-84.5,-88.5,-92.5][row]-hash(i+3)*2,z:mix(47.5,77,(i+.5)/COUNT)+(hash(i*7)-.5)*3}
   const list=spots.filter(s=>!s.t.taken&&s.t.x> -96&&used.every(p=>flatDist(p,s.hide)>1.7))
    .sort((a,b)=>flatDist(a.t,want)-flatDist(b.t,want))
   const s=list[0]||spots.find(s=>!s.t.taken)||{t:{x:want.x,z:want.z,r:.3},hide:want,leans:[want]}
   s.t.taken=i+1;used.push(s.hide)
   // They start behind a deeper tree and slip forward to this one.
   const back=spots.filter(o=>o!==s&&o.t.x<s.t.x-5&&!runs.some(r=>r.from===o.t)&&flatDist(o.t,s.t)<19)
    .sort((a,b)=>Math.abs(flatDist(a.t,s.t)-11)-Math.abs(flatDist(b.t,s.t)-11))
   let path=null,from=null
   for(const o of back.slice(0,4)){path=route(o.hide,s.hide);if(path){from=o.t;break}}
   path||=[s.hide,s.hide]
   const marks=[0];for(let k=1;k<path.length;k++)marks.push(marks[k-1]+flatDist(path[k-1],path[k]))
   const speed=2.7+hash(i*3)*.7
   runs.push({a:path[0],b:s.hide,tree:s.t,from,path,marks,length:marks.at(-1),speed,delay:hash(i+5)*3.6,time:marks.at(-1)/speed})
  }
 }
 function runner(i,t,dt){
  const a=actors[i+1],r=runs[i]
  if(!a||!r)return
  const k=r.time?clamp((t-r.delay)/r.time):1,moving=k>0&&k<1,at=k*r.length
  let n=1;while(n<r.path.length-1&&r.marks[n]<at)n++
  const p=r.path[n-1],q=r.path[n],span=r.marks[n]-r.marks[n-1]||1,u=clamp((at-r.marks[n-1])/span)
  const x=mix(p.x,q.x,u),z=mix(p.z,q.z,u)
  a.root.position.set(x,stairY(x,z),z)
  const aim=moving?Math.atan2(p.x-q.x,p.z-q.z):Math.atan2(x-middle(z).x,z-middle(z).z),turn=aim-a.root.rotation.y
  a.root.rotation.y+=Math.atan2(sin(turn),cos(turn))*(dt<.02&&!t?1:1-Math.exp(-dt*9))
  a.vel.set(moving?(q.x-p.x)/span*r.speed:0,0,moving?(q.z-p.z)/span*r.speed:0)
  a.lowPose=mix(a.lowPose||0,moving?.34:.85,1-Math.exp(-dt*7))
  a.root.visible=a.shadow.visible=true
  a.target=t>11?squad()[i%11]:null
  // Distant runners animate on alternate frames with the combined step.
  a.ambushStep=(a.ambushStep||0)+dt
  const d=a.root.position.distanceTo(camera.position)
  if(d>15&&(i+tick0)%2)return
  animateActor(a,a.ambushStep,moving?r.speed:0);a.ambushStep=0
  updatePatrolArt(a);StoryCast.face(a,dt)
 }

 // --- scenery ------------------------------------------------------------
 function stage(){
  if(props)return
  props=new T.Group();props.name='Airstrip supply crates'
  const size=new T.Box3().setFromObject(campProps.old_military_crate).getSize(new V())
  const {y}=DATA.region.airfield
  for(const [i,[x,z]] of crates.entries()){
   for(const [dz,h,turn] of [[-.49,0,.04],[.49,0,-.07],[-.48,.6,-.05],[.5,.6,.06]]){
    const c=campProps.old_military_crate.clone()
    c.scale.set(.66/size.x,.6/size.y,.94/size.z)
    c.position.set(x,y+h,z+dz);c.rotation.y=turn+(i%2?PI:0)
    c.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true})
    props.add(c)
   }
  }
  scene.add(props)
 }
 for(const [x,z] of crates)TheatreWorld.box(x,DATA.region.airfield.y+.6,z,.7,1.2,1.96)

 // --- flow ---------------------------------------------------------------
 function enter(s,st,restored){
  if(st.id==='home')lead=null
  if(st.id==='ambush'&&active())return
  if(st.id!=='ambush'){
   // Guests keep the larger roster until the mission closes. They never save.
   if(active()&&!Campaign.guest()){disband();phase='';reach=0;lastCell='';grid=null;trees=[]}
   else if(phase&&Campaign.guest())phase='after'
   if(st.id==='extract')holster()
   return
  }
  s.point=null;s.blocked=true;s.objective='Hold the airstrip'
  if(typeof ObjectiveSite!=='undefined')ObjectiveSite.hide()
  // Start on the next frame: the checkpoint is written right after this call
  // and must hold the normal roster.
  phase='pending';done=0;lead=restored&&seen
  if(Campaign.guest())enlist()
 }
 function holster(){for(const a of squad()){a.target=null;a.prop.visible=false;a.flare=0;a.lowPose=0}}
 function deploySquad(s){
  const men=squad()
  men.forEach((a,i)=>{
   const [x,z]=line[i]
   Escort.reset(a)
   StoryCast.deploy(a,TrailNavigation.safe(x,z)||new V(x,0,z),PI/2)
   Object.assign(a,{guardSpot:a.root.position.clone(),cool:.3+hash(i)*.8,peek:0,rest:.4+hash(i*5)*2.2,target:null,ally:true,flare:0})
   a.prop.visible=true;a.lowPose=0
  })
 }
 function muster(){
  if(!Campaign.guest())StoryEncounter.retire()
  enlist()
  for(let i=1;i<=COUNT;i++){
   const a=actors[i]
   a.generation=(a.generation||0)+1
   const r=runs[i-1]
   place(a,r.a.x,r.a.z);StoryCast.guard(a,i%6)
   a.roving=false;a.ambushUntil=0;a.lowPose=.8
   a.post=new V(r.b.x,0,r.b.z)
   a.nest={tree:r.tree,hide:r.b,leans:leans(r.tree,middle(r.b.z)),mode:'hide',left:.4+hash(i*11)*2.6,tries:0,path:null}
   a.hp=100*(1+(Campaign.current.scale?.health||0))
   a.root.visible=a.shadow.visible=true
  }
  if(!Campaign.guest())StoryEncounter.adopt('ambush',Array.from({length:COUNT},(_,i)=>i+1))
 }
 function localSpot(s){
  const ids=s.members.length?s.members.map(m=>m.id).sort((a,b)=>a-b):[0]
  const [x,z]=front[Math.max(0,ids.indexOf(s.room?.local||0))%front.length]
  return TrailNavigation.safe(x,z)||new V(x,stairY(x,z),z)
 }
 function begin(s){
  if(s.cinema==='ambush')return
  seen=true;phase='movie';sanitize()
  if(carrying)requestField('drop',carrying)
  if(restingAt)restingAt=null
  // Stream in the western tree line before choosing running lanes.
  const spot=localSpot(s)
  place(player,spot.x,spot.z)
  reach=14;lastCell=''
  for(let i=0;i<40;i++)openForest()
  TrailNavigation.reset()
  if(!Rescue.crew()[0]?.root.visible)PrisonCast.finish()
  plan();scout();muster();deploySquad(s)
  s.cinema='ambush';s.flightTime=0;s.skip='SPACE   /   SKIP'
  player.root.visible=player.shadow.visible=overlay.visible=false
  $('hud').hidden=true
  const n=Math.max(1,s.members.length)
  stand=Array.from({length:n},(_,i)=>{
   const a=StoryCast.actor('player',i),[x,z]=front[i%front.length]
   StoryCast.deploy(a,TrailNavigation.safe(x,z)||new V(x,0,z),PI/2);a.prop.visible=true
   return a
  })
  Lines.play(s,'ambush')
  for(let i=0;i<COUNT;i++)runner(i,0,.016)
 }
 function complete(s){
  if(s.cinema!=='ambush')return
  s.cinema=false;s.skip='';sanitize();Lines.stop(s)
  for(const a of stand)a.root.visible=a.shadow.visible=false
  stand=[]
  for(let i=0;i<COUNT;i++)runner(i,99,.016)
  for(const a of actors.slice(1,COUNT+1)){
   a.vel.set(0,0,0);a.target=null;a.think=rand(0,.4);a.cool=rand(.5,2.4);a.accum=0
  }
  const spot=localSpot(s)
  player.root.visible=player.shadow.visible=overlay.visible=true
  place(player,spot.x,spot.z);player.hp=100;ammo=propCapacity[propIndex];reload=0
  jump=0;up=0;yaw=PI/2;pitch=-.02;camera.up.set(0,1,0);updatePlayer(0)
  $('hud').hidden=hideHUD
  s.blocked=true;phase='fight';clock=done=lastKill=lastCount=0;marks.clear()
 }

 // --- cutscene -----------------------------------------------------------
 // Camera spots with no trunk in the lens, from wherever the trees grew.
 let views=[]
 function scout(){
  const floor=DATA.region.airfield.y
  const open=(x,z,dx,dz)=>{
   let best={x,z},score=-Infinity
   for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){
    const X=x+a*.6,Z=z+b*.6
    let m=3;for(const t of trees)m=Math.min(m,Math.hypot(t.x-X,t.z-Z)-t.r,Math.hypot(t.x-X-dx*2.2,t.z-Z-dz*2.2)-t.r)
    const v=Math.min(m,1.6)-.05*Math.hypot(a,b)
    if(v>score){score=v;best={x:X,z:Z}}
   }
   return best
  }
  const p=open(-84.5,56,-1,0),q=open(-88.5,61,1,-.1)
  const at=(o,dx,dz,up)=>new V(o.x+dx,Math.max(floor-.6,stairY(o.x+dx,o.z+dz))+up,o.z+dz)
  views=[at(p,.5,-.3,1.35),at(p,-.3,.35,1.6),at(q,-.4,.2,1.5),at(q,.5,0,1.42)]
 }
 const ease=(t,a,b)=>smooth((t-a)/(b-a))
 function shoot(a,target,hitSpark=false){
  a.flare=.08
  const p=a.prop.localToWorld(new V(0,.01,-.59)),q=eye(target)
  q.add(new V((hash(now*91)-.5)*1.6,(hash(now*53)-.5)*.9,(hash(now*37)-.5)*1.6))
  trace(p,q);report(p)
  if(hitSpark)particles(q,false,2)
 }
 // Forty rifles share one voice budget, so the battle stays readable.
 function audible(){
  if(now-lastShot<.052)return false
  lastShot=now;return true
 }
 function report(p){
  if(!audible())return
  const d=p.distanceTo(camera.position),right=new V(1,0,0).applyQuaternion(camera.quaternion)
  fxShot(true,right.dot(p.clone().sub(camera.position).normalize()),.8/(1+d*.07))
 }
 function movie(s,dt){
  const t=s.flightTime+=dt
  if(t>=DURATION){complete(s);return}
  tick0++
  // The normal simulation is paused here, so tracers and dust age with the film.
  for(const list of [blood,traces])for(let i=list.length-1;i>=0;i--){
   const o=list[i];o.life-=dt
   if(o.vel){o.vel.y-=dt*10;o.obj.position.addScaledVector(o.vel,dt)}
   if(o.life<0){scene.remove(o.obj);list.splice(i,1)}
  }
  for(let i=0;i<COUNT;i++)runner(i,t,dt)
  // Our side: hears them, shoulders rifles, then opens fire.
  const men=squad(),alert=ease(t,7.2,9.6)
  for(const [i,a] of [...men,...stand].entries()){
   const foe=actors[1+(i*7)%COUNT]
   a.target=t>8.2+hash(i)*1?foe:null
   a.prop.visible=true
   a.lowPose=i>=men.length?0:alert*(t>10.6&&sin(t*2.1+i*2.4)>.1?.12:1)
   a.vel.setScalar(0)
   const v=foe.root.position.clone().sub(a.root.position)
   const goal=Math.atan2(-v.x,-v.z)-a.root.rotation.y
   a.root.rotation.y+=Math.atan2(sin(goal),cos(goal))*(1-Math.exp(-dt*5))
   animateActor(a,dt,0);StoryCast.face(a,dt)
   if(t>10.6&&a.lowPose<.4&&(a.cool=(a.cool||0)-dt)<0){a.cool=.5+hash(i+t)*1.1;shoot(a,foe)}
  }
  for(const a of stand)if(t>11)a.root.visible=a.shadow.visible=false
  if(t>11.2)for(let i=1;i<=COUNT;i++){
   const a=actors[i];a.cool-=dt
   if(a.cool<0){a.cool=.9+hash(i+t)*1.8;shoot(a,men[(i*3)%11])}
  }
  // In among the trees with them, over their shoulders at the aircraft, round
  // to the squad taking cover, then into your eyes.
  const floor=DATA.region.airfield.y,e=new V(),f=new V(),spot=localSpot(s)
  let fov=56
  if(t<4.3){
   const k=ease(t,0,4.3)
   e.copy(views[0]).lerp(views[1],k);f.set(-99,floor+.5,mix(views[0].z-1,views[0].z+3.5,k));fov=mix(58,64,k)
  }else if(t<7.2){
   const k=ease(t,4.3,7.2)
   e.copy(views[2]).lerp(views[3],k);f.set(-74,floor+mix(1.1,1.5,k),57);fov=mix(52,46,k)
  }else if(t<11){
   // One turn on the spot, from the soldiers to the men at the aircraft.
   const k=ease(t,7.5,9.7),a=mix(PI*.5,-PI*.5,k)
   e.set(mix(-77.7,-78.3,k),floor+mix(2.35,1.75,k),mix(54,56.8,k))
   f.set(e.x-Math.sin(a)*8,e.y-mix(.5,.45,k),e.z-Math.cos(a)*8+.4);fov=mix(60,52,k)
  }else{
   const k=ease(t,11.3,DURATION-.1)
   e.set(mix(-68.6,spot.x,k),mix(floor+2.7,floor+1.645,smooth((t-12.4)/2.2)),mix(51.9,spot.z,k))
   f.set(-86,mix(floor-.2,floor+1.35,k),mix(53.4,spot.z,k));fov=mix(62,80,k)
  }
  const shakeBy=(prefs.motion??1)*(t>10.6?.012:.005)
  e.y+=sin(t*31)*shakeBy;e.x+=sin(t*23)*shakeBy
  camera.up.set(0,1,0);camera.position.copy(e);camera.lookAt(f)
  camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 }

 // --- gunfight -----------------------------------------------------------
 // Every soldier picks one mark for a few seconds. Most shoot at the men by
 // the aircraft. Only a few at once may fire on each player.
 const quota=()=>[2,4,5,6][prefs.difficulty]??4
 function targets(a){
  const list=StoryEncounter.targets().filter(p=>p.hp>0)
  let m=marks.get(a)
  if(!m||elapsed>a.ambushUntil||m.hp<=0||!(m.root.visible||m===player)){
   marks.delete(a)
   const load=new Map(list.map(p=>[p,0]))
   for(const [b,p] of marks)if(b.hp>0&&load.has(p))load.set(p,load.get(p)+1)
   const open=list.filter(p=>load.get(p)<quota())
   if(open.length&&Math.random()<.5)m=open.reduce((p,q)=>dist(a,p)<dist(a,q)?p:q)
   else{
    const men=squad().filter(b=>b.root.visible).sort((p,q)=>dist(a,p)-dist(a,q))
    m=men[Math.floor(Math.random()*Math.min(5,men.length))]||list[0]
   }
   if(m)marks.set(a,m)
   a.ambushUntil=elapsed+2.4+Math.random()*3
  }
  if(!m)return list
  // Leaning out, a soldier shoots whoever he can see: his mark first, then any
  // of the men, then a player who is not already drawing too much fire.
  if(a.nest?.mode!=='lean'||fieldHealth.screen(eye(a),eye(m))<runRules.rivals.dense)return [m]
  const load=new Map();for(const [b,p] of marks)if(b.hp>0)load.set(p,(load.get(p)||0)+1)
  return [m,...squad().filter(b=>b.root.visible&&b!==m),...list.filter(p=>p!==m&&(load.get(p)||0)<quota())]
 }
 // Pick another tree near this one. Late in the fight they come forward.
 function relocate(a,push){
  const n=a.nest,p=a.root.position
  const list=trees.filter(t=>t!==n.tree&&!(t.taken&&actors[t.taken]?.hp>0)&&t.x> -95&&t.z>46&&t.z<79&&flatDist(t,p)<(push?14:8.5)&&(!push||t.x>p.x-1||t.x> -86))
  list.sort((a,b)=>(push?b.x-a.x:0)+(Math.random()-.5)*6)
  for(const t of list.slice(0,5)){
   const from=threat(a),hide=tuck(t,from),side=leans(t,from)
   if(!hide||!side.length)continue
   const path=route(p,hide)
   if(!path)continue
   if(n.tree&&n.tree.taken===actors.indexOf(a))n.tree.taken=null
   t.taken=actors.indexOf(a)
   Object.assign(n,{tree:t,hide,leans:side,mode:'move',path,step:1,left:7,tries:0})
   return true
  }
  return false
 }
 function threat(a){
  const p=a.root.position
  let best=middle(p.z),d=14
  for(const b of StoryEncounter.targets())if(b.hp>0&&dist(a,b)<d){d=dist(a,b);best=b.root.position}
  return best
 }
 const exposed=a=>a.nest?.mode==='charge'||a.nest?.mode==='lean'&&a.lowPose<.62
 const crouch=a=>{const n=a.nest;return !n?0:n.mode==='hide'?.86:n.mode==='move'?.3:n.mode==='charge'?.15:n.low}
 // Hide behind a trunk, lean out to shoot, duck back, and now and then slip
 // to another tree. Sets the velocity after the shared rival logic has aimed.
 function hold(a,dt){
  const n=a.nest,p=a.root.position
  if(!n)return
  n.left-=dt
  const hurt=a.hp<(n.hp??a.hp)-.5;n.hp=a.hp
  const pinned=hurt||a.reaction>.1||CharacterCore.get(a).suppression>.6
  const push=roll.length<=6||clock>85
  // The last few, or anyone stuck out of sight too long, come out of the trees.
  if(n.mode!=='charge'&&(roll.length<=3&&clock-lastKill>14||clock>150)){
   if(n.tree?.taken===actors.indexOf(a))n.tree.taken=null
   n.mode='charge';n.left=0
  }
  if(n.mode==='charge'){
   const t=threat(a),g=t===middle(p.z)?{x:-80.5,z:clamp(p.z,48,70)}:t
   const dx=g.x-p.x,dz=g.z-p.z,d=Math.hypot(dx,dz)
   n.at=g;a.vel.x=mix(a.vel.x,d>4?dx/d*2.2:0,1-Math.exp(-dt*8));a.vel.z=mix(a.vel.z,d>4?dz/d*2.2:0,1-Math.exp(-dt*8))
   return
  }
  if(n.mode==='move'){
   if(n.step>=n.path.length||n.left<0){n.mode='hide';n.left=.6+Math.random()*1.4}
  }else if(n.mode==='lean'){
   if(!a.target&&n.left<n.full-1)n.left-=dt*2
   if(a.target)n.saw=true
   if(n.left<0||pinned){
    n.tries=n.saw?0:n.tries+1;n.mode='hide';n.left=(pinned?1.5:1)+Math.random()*(push?1.2:2.3)
   }
  }else if(n.left<0){
   const from=threat(a)
   n.hide=tuck(n.tree,from)||n.hide;n.leans=leans(n.tree,from)
   const fallen=n.tree.id&&(woods.get(n.tree.id)?.fall||!woods.has(n.tree.id))
   if((fallen||!n.leans.length||n.tries>1||Math.random()<(push?.42:.2))&&relocate(a,push)){}
   else if(n.leans.length){
    n.mode='lean';n.saw=false;n.full=n.left=2.1+Math.random()*1.7;n.low=Math.random()<.45?.5:.06
    // Lean out on a side that has a line to the airstrip.
    const t=eye({root:{position:new V(from.x,stairY(from.x,from.z),from.z)}}),clear=n.leans.filter(s=>fieldHealth.screen(new V(s.x,stairY(s.x,s.z)+1.35,s.z),t)<runRules.rivals.dense)
    if(!clear.length&&++n.tries>1&&relocate(a,true))return
    n.at=(clear.length?clear:n.leans)[Math.floor(Math.random()*(clear.length||n.leans.length))]
    a.cool=Math.max(a.cool,.35)
   }else n.left=1
  }
  let goal=n.mode==='hide'?n.hide:n.mode==='lean'?n.at:n.path[n.step]
  if(n.mode==='move'&&flatDist(p,goal)<.22&&++n.step<n.path.length)goal=n.path[n.step]
  const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz)
  const speed=n.mode==='move'?3.3:Math.min(1.9,d*5)
  a.vel.x=mix(a.vel.x,d>.04?dx/d*speed:0,1-Math.exp(-dt*11))
  a.vel.z=mix(a.vel.z,d>.04?dz/d*speed:0,1-Math.exp(-dt*11))
 }
 // Face the line at the aircraft unless running or already aiming.
 function face(a,angle){
  const n=a.nest
  if(!n||a.target&&n.mode!=='move')return angle
  if((n.mode==='move'||n.mode==='charge')&&!a.target&&a.vel.lengthSq()>.3)return Math.atan2(-a.vel.x,-a.vel.z)
  const t=threat(a),p=a.root.position
  return Math.atan2(p.x-t.x,p.z-t.z)
 }
 // Story companions take hits without losing health.
 function shields(a,source,point){
  if(!active()||!a.ally)return false
  if(a.lowPose>.55){
   // Tucked in: the crate takes it.
   if(point&&a.root.position.distanceTo(camera.position)<24)particles(new V(CX-.36,DATA.region.airfield.y+.5+Math.random()*.6,a.root.position.z+(Math.random()-.5)*.8),false,2)
   return true
  }
  CharacterCore.impact(a,'torso',8)
  a.reaction=Math.max(a.reaction||0,.16);a.flinch=Math.random()<.5?-1:1
  if(point&&a.root.position.distanceTo(camera.position)<24)particles(point,false,2)
  return true
 }
 // Each man crouches behind his crate, pops up for a few aimed shots and drops
 // back down to reload.
 function allies(dt,foes){
  const men=squad()
  for(const [i,a] of men.entries()){
   if(!a.root.visible)continue
   a.scan=(a.scan||0)-dt;a.cool-=dt;a.reaction=Math.max(0,(a.reaction||0)-dt)
   if(a.peek>0){
    a.peek-=dt
    if(a.peek<=0||a.reaction>.1&&a.peek>.5&&Math.random()<dt*3){a.peek=0;a.rest=1.1+Math.random()*1.7;a.target=null}
   }else if((a.rest-=dt)<=0){a.peek=2.1+Math.random()*1.7;a.scan=0;a.cool=.42+Math.random()*.25}
   const up=a.peek>0
   if(up&&(a.scan<=0||a.target&&(a.target.hp<=0||a.target.condition?.yielded))){
    a.scan=.3+Math.random()*.25;a.target=null
    const from=eye(a)
    const near=foes.filter(b=>dist(a,b)<40).sort((p,q)=>(exposed(q)-exposed(p))*20+dist(a,p)-dist(a,q)).slice(0,9)
    for(const b of near)if(fieldHealth.screen(from,eye(b))<runRules.rivals.dense){a.target=b;break}
   }
   const foe=a.target
   a.lowPose=mix(a.lowPose||0,up?.1:1,1-Math.exp(-dt*7))
   a.prop.visible=true
   Escort.follow(a,a.guardSpot,dt,{speed:1.7,radius:.16,focus:foe?.root.position||new V(-86,0,a.guardSpot.z),separate:men})
   if(!foe||a.cool>0||a.lowPose>.35)continue
   const start=eye(a),aim=eye(foe);aim.y-=.22
   const look=aim.clone().sub(start).normalize()
   if(a.root.getWorldDirection(new V()).dot(look)>-.7)continue
   a.cool=.85+Math.random()*.6;a.flare=.09
   const tip=a.prop.localToWorld(new V(0,.01,-.59));report(tip)
   if(Math.random()<.3)damage(foe,24+Math.random()*12,a,aim,null)
   else aim.add(new V(rand(-1.2,1.2),rand(-.5,.7),rand(-1.2,1.2)))
   CharacterCore.pass(start,aim,[foe],a);trace(tip,aim)
  }
 }
 function fight(s,dt){
  clock+=dt
  const foes=roll=living()
  if(foes.length!==lastCount){lastCount=foes.length;lastKill=clock}
  s.counter='Japanese soldiers left   '+foes.length+'/'+COUNT
  s.objective='Hold the airstrip'
  allies(dt,foes)
  if(Campaign.guest()){
   // Poses are not in the room packets: whoever is still and quiet is hiding.
   for(const a of foes){
    a.quiet=a.flare>0||(a.strideSpeed||0)>.4?0:(a.quiet||0)+dt
    a.lowPose=mix(a.lowPose||0,a.quiet>1.4?.8:.2,1-Math.exp(-dt*6))
   }
   return
  }
  s.blocked=true
  for(const a of foes){
   const q=a.root.position
   if(!Number.isFinite(q.x+q.y+q.z)||q.y< -5||q.x< -115||q.x> -50||q.z<38||q.z>86){
    const t=trees.find(t=>t.x> -90&&t.z>48&&!(t.taken&&actors[t.taken]?.hp>0))||trees[0],hide=t&&(tuck(t,middle(t.z))||{x:t.x-1.2,z:t.z})
    if(hide){
     place(a,hide.x,hide.z);StoryCast.guard(a,actors.indexOf(a)%6);t.taken=actors.indexOf(a)
     a.nest={tree:t,hide,leans:leans(t,middle(t.z)),mode:'hide',left:1,tries:0,path:null}
    }
   }
  }
  if(foes.length){done=0;return}
  if(!done)toast('Airstrip secured')
  done+=dt
  s.objective='The airstrip is clear'
  if(done>3.2&&player.hp>0&&!collapse){s.blocked=false;s.flags.ambush=true;Campaign.enter(s.index+1)}
 }
 function tick(s,dt){
  if(s.step?.id==='home'&&!ready)ready=grow()
  if(s.done)return
  if(phase==='pending'&&!s.cinema&&!collapse){
   if(Campaign.guest())return
   begin(s);if(lead)complete(s)
   return
  }
  if(s.cinema==='ambush')movie(s,dt)
  else if(phase==='fight'&&!s.cinema&&s.step.id==='ambush'&&dt>0)fight(s,dt)
 }
 function clear(){
  if(phase)holster()
  for(const a of stand)a.root.visible=a.shadow.visible=false
  stand=[];disband();if(reach){reach=0;lastCell=''}phase='';grid=null;trees=[];done=0;marks.clear()
  for(const a of StoryCast.people.values())a.ally=false
 }
 // Every Japanese soldier and ally for the field map, in world metres.
 function chart(){
  if(!Campaign.active||!player)return []
  const out=[]
  for(const a of actors)if(a!==player&&a.hp>0&&a.pacific?.profile.role==='guard'&&!a.condition?.yielded)
   out.push({p:a.root.position,foe:true,hot:a.flare>0,far:active()})
  for(const a of StoryCast.people.values())
   if(a.root.visible&&['jackson','hayes','prisoner','player'].includes(a.pacific?.profile.role))out.push({p:a.root.position,foe:false})
  return out
 }
 Campaign.register({enter,tick,clear,
  setup(){stage();props.visible=true;seen=false},
  exit(){clear();if(props)props.visible=false},
  skip(s){if(s.cinema==='ambush')complete(s)}})
 return {begin,complete,targets,shields,hold,face,crouch,exposed,audible,chart,living,get active(){return active()},get fighting(){return phase==='fight'},get phase(){return phase},get reach(){return reach},sees:SEES,pool}
})()
