// All solvers read and write absolute metres. The actor adapters own the
// point dictionaries, so the save format never contains WASM memory handles.
const dollStats={created:0,freed:0,steps:0,partial:0,rejected:0}
const dollFixedDt=1/90
function freeRagdoll(sim){
 if(!sim?.world)return
 sim.world.free();sim.world=null;dollStats.freed++
}
function releaseRagdoll(a){
 freeRagdoll(a.fall?.sim);freeRagdoll(a.partial?.sim);freeRagdoll(a.recovery?.sim);a.recovery=null
 a.partial=null;a.contactMotion=null
}
function dollSurroundings(world,center,options){
 const R=RAPIER,ground=options.ground||solidY
 // Offset the triangle vertices from the world origin for stable contacts
 // on the far side of the map. Match the temple stair lips explicitly.
 const pos=[],indices=[],n=44,pitch=.225
 for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
  const x=(j-n/2)*pitch,z=(i-n/2)*pitch,k=i*(n+1)+j
  let y=ground(center.x+x,center.z+z,center.y)
  if(!options.ground&&abs(center.x+x-templeX)<2.02&&center.z+z>3.4&&center.z+z<11.4)
   y=min(y,trailY(center.z+z)-.039)
  pos.push(x,y,z)
  if(i<n&&j<n)indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
 }
 const fixed=(shape,x,y,z)=>world.createCollider(shape.setTranslation(x,y,z).setFriction(.96))
 fixed(R.ColliderDesc.trimesh(new Float32Array(pos),new Uint32Array(indices)),center.x,0,center.z)
 if(options.ground)return
 if(abs(center.x-templeX)<6.98)for(let i=0;i<16;i++){
  let z=11.15-i*.5
  if(abs(z-center.z)<5.29)fixed(R.ColliderDesc.cuboid(1.96,.17,.268),templeX,1.19+.162*(i+1)-.17,z)
 }
 for(const b of wallsNear(center.x,center.z,4)){
  const h=(b.high-b.low)*.5
  if(!(h>0)||!Number.isFinite(h)||abs(b.x-center.x)>b.w+b.d+3.55||abs(b.z-center.z)>b.w+b.d+3.55||
     b.high<center.y-3||b.low>center.y+2.2)continue
  const rot=new T.Quaternion().setFromAxisAngle(upAxis,Math.atan2(b.s,b.c))
  fixed(R.ColliderDesc.cuboid(b.w,h,b.d).setRotation(rot),b.x,b.low+h,b.z)
 }
 for(let o of solids){
  if(!o.r||abs(o.x-center.x)>o.r+3.5||abs(o.z-center.z)>o.r+3.5)continue
  const y=max(center.y-3.9,o.bottom??-Infinity),top=min(center.y+3,o.top)
  if(top>y)fixed(R.ColliderDesc.cylinder((top-y)*.5,o.r),o.x,(y+top)*.5,o.z)
 }
 for(const other of options.contacts||[])for(let {p,r} of other.points)
  fixed(R.ColliderDesc.ball(r),p.x,p.y,p.z)
}
// Chain entries [proximal name, distal name, radius, mass, parent start, hinge].
// Each capsule keeps an identity body frame at activation. This lets a
// measured world-space hinge axis be expressed identically in both bodies.
function createRagdoll(points,chains,velocity,options={}){
 if(!chains?.length||chains.some(([a,b])=>!(points[a]?.distanceTo(points[b])>.0001))){
  dollStats.rejected++;return null
 }
 const R=RAPIER,world=new R.World(new V(0,options.gravity??-9.81,0))
 const sim={world,points,bodies:[],links:[],time:0,carry:0,frames:0,byName:{},origin:points[chains[0][0]].clone()}
 dollStats.created++
 try{
  world.timestep=dollFixedDt;world.numSolverIterations=7
  if(!options.partial)dollSurroundings(world,sim.origin,options)
  for(let [a,b,r,m,parent,hinge] of chains){
   const start=points[a],end=points[b],axis=end.clone().sub(start),length=axis.length()
   axis.normalize()
   const center=start.clone().lerp(end,.5),angle=new T.Quaternion().setFromUnitVectors(upAxis,axis)
   const v=velocity?.isVector3?velocity.clone():(velocity?.[a]||new V()).clone().lerp(velocity?.[b]||new V(),.5)
   v.clampLength(0,6)
   const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(center.x,center.y,center.z)
    .setLinvel(v.x,v.y,v.z).setLinearDamping(.27).setAngularDamping(3.15).setCcdEnabled(true))
   world.createCollider(R.ColliderDesc.capsule(max(.007,.5*length-r*.54),r).setMass(m).setRotation(angle)
    .setFriction(.86).setRestitution(.028),body)
   const part={a,b,axis,body,center,r,m,q:new T.Quaternion(),pos:center.clone()}
   if(sim.bodies.length){
    const prev=sim.bodies.find(p=>p.a===parent)||sim.bodies.find(p=>p.b===a)||sim.bodies[0]
    const anchor=start.clone().sub(prev.center),other=start.clone().sub(center)
    const bend=new V().crossVectors(prev.axis,axis)
    const theta=Math.acos(clamp(prev.axis.dot(axis),-1,1))
    if(bend.lengthSq()<.0001)bend.set(1,0,0).applyAxisAngle(upAxis,options.yaw||0)
    bend.normalize()
    const desc=hinge?R.JointData.revolute(anchor,other,bend):R.JointData.spherical(anchor,other)
    const joint=world.createImpulseJoint(desc,prev.body,body,true)
    joint.setContactsEnabled(false)
    if(hinge)joint.setLimits(-theta-.04,max(.05,2.39-theta))
    sim.links.push({prev,part,joint,hinge:!!hinge})
   }else if(options.partial){
    const anchor=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(start.x,start.y,start.z))
    world.createImpulseJoint(R.JointData.spherical(new V(),start.clone().sub(center)),anchor,body,true)
   }
   sim.bodies.push(part)
   for(let key of [a,b])if(!sim.byName[key])sim.byName[key]={part,offset:points[key].clone().sub(center)}
  }
 }catch(e){freeRagdoll(sim);throw e}
 return sim
}
function simulateRagdoll(sim,dt){
 if(!sim?.world)return false
 sim.carry+=min(max(dt,0),.14)
 while(sim.carry+1e-9>=dollFixedDt){
  sim.carry=max(0,sim.carry-dollFixedDt);sim.time+=dollFixedDt
  if(sim.supported){
   const k=1-smooth((sim.time-.52)/.27)
   if(k>0){
    const body=sim.bodies[0].body
    const v=body.linvel(),c=body.translation(),home=sim.bodies[0].center
    body.applyImpulse(new V((home.x-c.x)*112-v.x*28,0,(home.z-c.z)*112-v.z*28)
     .multiplyScalar(k*dollFixedDt*sim.bodies[0].m),false)
   }
  }
  // Staggering: for a moment the legs still half carry the body backwards.
  if(sim.stumble){
   const s=sim.stumble,k=1-smooth((sim.time-s.hold)/.24)
   if(k>0){const hips=sim.bodies[0].body,v=hips.linvel();hips.applyImpulse(new V((s.dir.x*s.pace-v.x)*sim.bodies[0].m*.09*k,9.81*s.mass*s.lift*k*dollFixedDt,(s.dir.z*s.pace-v.z)*sim.bodies[0].m*.09*k),true)}
   else sim.stumble=null
  }
  sim.world.step();sim.frames++;dollStats.steps++
  for(let b of sim.bodies){
   const q=b.body.rotation()
   b.pos.copy(b.body.translation());b.q.set(q.x,q.y,q.z,q.w)
   if(!(b.pos.distanceToSquared(sim.origin)<225)){freeRagdoll(sim);dollStats.rejected++;return false}
  }
  // Spherical shoulder, neck and hip joints have a soft end-stop. Hinges
  // already have solver-enforced angular stops.
  for(let {prev,part,hinge} of sim.links){
   if(hinge||part.body.isSleeping())continue
   const diff=part.q.clone().multiply(prev.q.clone().invert())
   const excess=2*Math.acos(min(1,abs(diff.w)))-(part.m>=6?1.38:1.83)
   if(excess<=0)continue
   const torque=new V(diff.x,diff.y,diff.z).normalize().multiplyScalar(-Math.sign(diff.w)*min(excess,.47)*part.m*.024)
   part.body.applyTorqueImpulse(torque,false);prev.body.applyTorqueImpulse(torque.negate(),false)
  }
 }
 for(let key in sim.byName){
  let {part,offset}=sim.byName[key]
  sim.points[key].copy(offset).applyQuaternion(part.q).add(part.pos)
 }
 return true
}

// Rig adapters share the exact same constraint solver. Anchor names are data,
// not indices into a particular skeleton or opaque physics identifiers.
const suitSegments=[['Hips','Neck',.197,32],['Neck','HeadTop_End',.129,5,'Hips']]
for(let side of ['Left','Right']){
 suitSegments.push([side+'UpLeg',side+'Leg',.12,8.4,'Hips'],
  [side+'Leg',side+'Foot',.095,5.1,side+'UpLeg',true],
  [side+'Arm',side+'ForeArm',.085,3.4,'Hips'],
  [side+'ForeArm',side+'Hand',.073,2.6,side+'Arm',true])
}
function nearestSegment(a,point){
 const line=new T.Line3(),near=new V()
 let best=Infinity,segment=suitSegments[0]
 a.root.updateMatrixWorld(true)
 for(let s of suitSegments){
  let start=a.skin.getObjectByName('mixamorig'+s[0]),end=a.skin.getObjectByName('mixamorig'+s[1])
  start.getWorldPosition(line.start);end.getWorldPosition(line.end)
  line.closestPointToPoint(point,true,near)
  let d=near.distanceTo(point)-s[2]*.76
  if(d<best){best=d;segment=s}
 }
 return segment
}
function reactRagdoll(a,dir,point,amount){
 if(!a.skin||!a.chest)return
 const [start,end,r,m]=point?nearestSegment(a,point):suitSegments[0]
 const upper=a.skin.getObjectByName('mixamorig'+start),lower=a.skin.getObjectByName('mixamorig'+end)
 const axis=dir.clone().normalize().negate()
 if(axis.lengthSq()<.001)axis.set(0,0,1).applyQuaternion(a.root.quaternion)
 const power=clamp((amount||36)/60,.25,1)
 freeRagdoll(a.partial?.sim);a.partial=null
 a.contactMotion={axis,start,power}
 if(a.hp<=0||a.villager)return // residents have an authored flinch
 const points={root:upper.getWorldPosition(new V()),tip:lower.getWorldPosition(new V())}
 const sim=createRagdoll(points,[['root','tip',r,m]],new V(),{partial:true,gravity:0})
 if(!sim)return
 dollStats.partial++
 const arm=points.tip.clone().lerp(points.root,.23)
 sim.bodies[0].body.applyImpulseAtPoint(axis.clone().multiplyScalar(m*(.56+.94*power)),arm,true)
 a.partial={sim,upper,lower,time:0,span:.235+.18*power,
  origin:points.tip.clone().sub(points.root).normalize()}
}
function partialRagdoll(a,dt){
 if(a.recovery&&!collapse){
  freeRagdoll(a.recovery.sim);a.recovery=null
 }
 const p=a.partial
 if(!p)return
 p.time+=dt
 if(p.time>=p.span||a.hp<=0||!simulateRagdoll(p.sim,dt)){
  freeRagdoll(p.sim);a.partial=null;a.contactMotion=null;return
 }
 const t=p.time/p.span,phase=smooth(t/.23)*(1-smooth((t-.27)/.73))
 const {upper,lower,sim}=p
 const end=sim.points.tip.clone().sub(sim.points.root).normalize()
 const delta=new T.Quaternion().setFromUnitVectors(p.origin,end)
 const f=upper.parent.getWorldQuaternion(new T.Quaternion())
 delta.slerp(new T.Quaternion(),1-min(.54,phase*.54,.31/max(.001,delta.angleTo(new T.Quaternion()))))
 upper.quaternion.premultiply(f.clone().invert().multiply(delta).multiply(f))
 upper.updateMatrixWorld(true)
 if(a.prop)fittedGear(a)
}
function beginSuitSim(a,f){
 const R=(a,b)=>a+(b-a)*Math.random()
 const points={},velocities={}
 for(let [key,n] of Object.entries(f.nodes)){
  points[key]=n.p.clone()
  velocities[key]=n.p.clone().sub(n.old).multiplyScalar(90)
 }
 prepareContacts(a,f)
 const sim=createRagdoll(points,suitSegments,velocities,{contacts:f.contacts,yaw:a.root.rotation.y})
 if(!sim)return
 // Severed forearms and shins stay in the solver but no longer touch anything.
 const cut=a.cut||a.load?.cut
 if(cut)for(const part of sim.bodies)if(/(ForeArm|(Left|Right)Leg)$/.test(part.a)&&boneRegion(part.a)&cut){
  for(let i=0;i<part.body.numColliders();i++)part.body.collider(i).setSensor(true)
  part.body.setGravityScale(0,true)
 }
 // Careful stacked drops start with the carrier supporting the torso.
 // Let go when the first points contact the settled pile. This conserves
 // release momentum while avoiding an arbitrary kick off rounded surfaces.
 if(a.load&&f.contacts.length){
  sim.supported=true
  for(let part of sim.bodies){
   part.body.setAngularDamping(11);part.body.setLinearDamping(3.6)
  }
 }
 if(!f.time&&!a.load){
  const direction=f.heading
  const axis=new V(direction.z,0,-direction.x).multiplyScalar(f.close?.76:1.29)
  sim.bodies[0].body.setAngvel(axis,true)
  const how=f.manner,mass=sim.bodies.reduce((n,b)=>n+b.m,0)
  if(how==='head'){
   // The strings are cut: no push, no brace, straight down.
   for(const b of sim.bodies){const v=b.body.linvel();b.body.setLinvel(new V(v.x*.3,min(v.y,-.5),v.z*.3),true)}
   sim.bodies[0].body.setAngvel(axis.clone().multiplyScalar(.22),true)
  }else if(how==='leg'){
   // The leg goes from under it and the body pitches over the top.
   sim.bodies[0].body.setAngvel(axis.clone().multiplyScalar(-.85),true)
   const leg=sim.bodies.find(b=>b.a===f.impulse?.start&&/Leg/.test(b.a))||sim.bodies.find(b=>/UpLeg/.test(b.a))
   leg.body.applyImpulse(direction.clone().multiplyScalar(leg.m*2.1),true)
  }else if(how==='arm'){
   // Spun round by the shoulder that was hit.
   const arm=/^(Left|Right)/.exec(f.impulse?.start||'')?.[1]||(Math.random()<.5?'Left':'Right'),r=points[arm+'Arm'].clone().sub(points.Neck)
   sim.bodies[0].body.setAngvel(new V(axis.x*.55,(Math.sign(r.z*direction.x-r.x*direction.z)||1)*(4.2+2.2*(f.impulse?.power||.6)),axis.z*.55),true)
   sim.stumble={dir:direction.clone(),pace:.7,hold:.16,lift:.5,mass}
  }else if(how==='torso'&&Math.random()<.62){
   sim.stumble={dir:direction.clone(),pace:R(.9,1.9),hold:R(.16,.42),lift:R(.5,.74),mass}
  }
  if(f.impulse){
   let part=sim.bodies.find(b=>b.a===f.impulse.start)||sim.bodies[0]
   part.body.applyImpulseAtPoint(f.impulse.axis.clone().multiplyScalar(part.m*(.44+.61*f.impulse.power)),
    points[part.b],true)
  }
 }
 f.startTime=f.time
 f.sim=sim
}
function stepSuitSim(a,f,dt){
 if(!f.sim)beginSuitSim(a,f)
 if(!f.sim||!simulateRagdoll(f.sim,dt)){f.time=3.9;return}
 f.time=f.startTime+f.sim.time
 const blend=f.startTime>0?1:smooth(f.sim.time/.102)
 for(let [key,n] of Object.entries(f.nodes)){
  let p=f.sim.points[key]
  const {part}=f.sim.byName[key]
  const velocity=part.body.velocityAtPoint(p)
  // The solver runs at 90 Hz. Carry each point over the part-step left, or a
  // fast body moves one step, then two, and judders across the screen.
  n.p.lerpVectors(n.initial,p.clone().addScaledVector(velocity,f.sim.carry),blend)
  n.old.copy(n.p).addScaledVector(velocity,-dollFixedDt)
 }
 const h=f.nodes.Hips.p,k=f.nodes.Neck.p
 if(!f.snapped&&min(h.y-solidY(h.x,h.z,h.y),k.y-solidY(k.x,k.z,k.y))<.241){
  f.snapped=true
  const amp=.22/(1+camera.position.distanceTo(h)*.21)
  noise(192,amp,.36);noise(757,amp*.75,.22)
  if(h.y<.24)splash(h.x,h.z,1.04)
  else if(deckHeight(h.x,h.z)!==undefined)noise(468,amp*.9,.19,.039)
  else noise(1700,amp*.55,.41,.042)
 }
 if(f.contacts.length&&f.sim.time>.145)projectContacts(f)
 if(f.time>=3.85){freeRagdoll(f.sim);f.time=3.9}
}
