// Carry the original skinned figure. Fit its resting pose to the two
// support points using the spine and shoulders rather than its world yaw.
// Discard all native state when a drop is interrupted by a pickup, a
// reset, streaming, or network replacement, as well as on completion.
const carrySettling=new class extends Map {
 delete(o){freeRagdoll(this.get(o)?.proxy?.fall?.sim);return super.delete(o)}
 clear(){for(let o of this.keys())this.delete(o)}
}()
let liftClock=0
function bodyFrame(o){
 if(o.cradle)return o.cradle
 let root=o.root
 root.updateMatrixWorld(true)
 let point=name=>root.worldToLocal(root.getObjectByName('mixamorig'+name).getWorldPosition(new V()))
 let hips=point('Hips'),neck=point('Neck'),spine=neck.clone().sub(hips).normalize()
 let side=point('RightArm').sub(point('LeftArm')).normalize()
 let normal=spine.clone().cross(side).normalize()
 if(normal.lengthSq()<.5)normal.set(0,1,0)
 // Keep the front of the torso facing up even when lifted from a prone pose.
 // The anatomical right arm lies on negative X in this suit's bind pose.
 let third=spine.clone().cross(normal).normalize()
 normal.crossVectors(third,spine).normalize()
 let q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(spine,normal,third)).invert()
 let center=hips.clone().lerp(neck,.26)
 let pts=['Head','Neck','Hips','LeftFoot','RightFoot','LeftLeg','RightLeg','LeftHand','RightHand','LeftArm','RightArm'].map(point)
 let reach=max(...pts.map(v=>v.clone().sub(center).applyQuaternion(q).z))
 let width=max(...pts.map(v=>abs(v.clone().sub(center).applyQuaternion(q).x)))
 return o.cradle={center,q,pts,reach,width}
}
// Contact correction uses the deformed suit rather than the origin of a
// root (which can be far from the actual contact patch on sloped ground).
function groundBody(o){
 if(!o||o.type!=='body'||o.owner||!o.root.parent)return
 let root=o.root,p=new V(),samples=[]
 root.updateMatrixWorld(true)
 root.traverse(m=>{
  if(!m.isSkinnedMesh||!m.visible)return
  let a=m.geometry.attributes.position,cut=m.geometry.userData.whole&&m.geometry.index,count=cut?cut.count:a.count
  for(let i=0;i<count;i+=max(1,Math.floor(count/90))){
   m.getVertexPosition(cut?cut.getX(i):i,p).applyMatrix4(m.matrixWorld)
   samples.push(p.y-solidY(p.x,p.z,p.y))
  }
 })
 samples.sort((a,b)=>a-b)
 let floorOffset=samples.length?clamp(-samples[Math.floor(samples.length*.007)]-.004,-.24,.75):0
 restOnBodies(o,floorOffset)
 o.cradle=null;o.flex=null
 let c=root.position
 o.floorY=solidY(c.x,c.z,c.y)
 o.covered=deckHeight(c.x,c.z)!==undefined
 if(o.fabric)o.fabric.value.y=o.floorY
}
function makeFlex(o,actor){
 let f=bodyFrame(o),parts=[],root=o.root
 root.updateMatrixWorld(true)
 let bone=name=>root.getObjectByName('mixamorig'+name)
 let point=b=>root.worldToLocal(b.getWorldPosition(new V())).applyQuaternion(f.q)
 function segment(name,tip,target,stiffness,lag){
  let a=bone(name),b=bone(tip)
  if(!a||!b)return
  let dir=point(b).sub(point(a)).normalize()
  parts.push({a,b,rest:a.quaternion.clone(),dir,target:target.normalize(),stiffness,lag,v:new V()})
 }
 // The back and thighs rest on the carrier's forearms. The limbs beyond
 // those contacts are unconstrained and swing at different frequencies.
 segment('Spine','Spine1',new V(1,.06,0),114,.16)
 segment('Neck','HeadTop_End',new V(1,-.095,.096),75,.55)
 for(let [side,z] of [['Left',1],['Right',-1]]){
  segment(side+'Arm',side+'ForeArm',new V(-.67,-.54,.29*z),62,.58)
  segment(side+'ForeArm',side+'Hand',new V(-.36,-1,.13*z),39,1)
  segment(side+'Hand',side+'HandMiddle1',new V(-.19,-.96,.24*z),29,1.13)
  segment(side+'UpLeg',side+'Leg',new V(-1,.27,z*.13),105,.25)
  segment(side+'Leg',side+'Foot',new V(-.64,-.8,.08*z),49,.74)
  segment(side+'Foot',side+'ToeBase',new V(.1,.65,.3*z),82,.46)
 }
 return o.flex={parts,age:0,heading:actor.root.rotation.y,velocity:actor.vel.clone(),sway:new V(),speed:0,distance:0}
}
function flexLoad(o,dt,actor){
 let rig=o.flex??makeFlex(o,actor)
 let heading=actor.root.rotation.y,turn=heading-rig.heading
 rig.heading=heading
 let speed=actor.vel.length(),inv=1/max(.008,dt)
 rig.distance+=dt*speed;rig.age+=dt
 let movement=clamp(speed/3.9),lift=smooth(rig.age/.85)
 let twist=clamp(Math.atan2(sin(turn),cos(turn))*inv,-3.8,3.8)
 let inertia=rig.velocity.sub(actor.vel).applyAxisAngle(upAxis,-heading).multiplyScalar(inv*.021).clampLength(0,.44)
 rig.velocity.copy(actor.vel)
 inertia.x+=.09*twist
 inertia.y+=.071*movement*cos(rig.distance*4.12)-.23*sin(PI*2*lift)
 inertia.z+=.054*movement*sin(rig.distance*2.06)
 rig.sway.lerp(inertia,1-Math.exp(-dt*7))
 let q=bodyFrame(o).q.clone().invert().premultiply(o.root.getWorldQuaternion(new T.Quaternion()))
 for(let part of rig.parts)part.a.quaternion.copy(part.rest)
 o.root.updateMatrixWorld(true)
 for(let b of rig.parts){
  let target=b.target.clone().addScaledVector(rig.sway,b.lag).normalize()
  let damping=1.54*sqrt(b.stiffness)
  for(let remaining=min(dt,.12);remaining>0;remaining-=1/90){
   let h=min(1/90,remaining)
   b.v.addScaledVector(target.clone().sub(b.dir),h*b.stiffness).multiplyScalar(Math.exp(-damping*h))
   b.dir.addScaledVector(b.v,h).normalize()
  }
  aimLimb(b.a,b.b,b.dir.clone().applyQuaternion(q))
 }
}
const carryHands=[]
function prepareCarryHands(){
 for(let s of [-1,1]){
  let palm=freeHand.clone(),arm=group(loadHands)
  loadHands.add(palm)
  addFittedSleeve(arm)
  palm.visible=arm.visible=true
  palm.scale.set(-s*.885,.885,.885)
  carryHands.push({palm,arm,s})
 }
}
function prepareLift(o){
 carrySettling.delete(o)
 if(o.type==='body'){o.beforeLift=saveBody(o);wakeStack(o);o.shell=o.support=null}
 o.transit=null;o.cradle=null;o.flex=null
 o.rest=o.root.rotation.clone()
 o.root.visible=true
 if(o.animal?.shadow)o.animal.shadow.visible=false
 if(o.fabric)o.fabric.value.z=.006
}
// Actor-space spring. Weight reacts to changes of velocity and turning rate,
// with a separate stride phase from the camera so held objects feel supported.
function carryInertia(o,dt,actor){
 let p=actor.root.position,yaw=actor.root.rotation.y
 let s=o.transit??={age:0,yaw,y:p.y,velocity:actor.vel.clone(),offset:new V(),rate:new V(),twist:0,step:0}
 let delta=yaw-s.yaw,inv=1/max(.008,dt),human=o.type==='body'
 let turn=clamp(Math.atan2(sin(delta),cos(delta))*inv,-4,4)
 let speed=actor.vel.length(),activity=clamp(speed/3.2),freq=human?12:15
 s.age+=dt;s.step+=dt*speed*2.06
 s.lift=smooth(s.age/(human?.92:.54))
 s.twist=mix(s.twist,turn,1-Math.exp(-dt*7.6))
 let drive=s.velocity.clone().sub(actor.vel).applyAxisAngle(upAxis,-yaw).multiplyScalar(inv*.0038)
 drive.clampLength(0,.086)
 drive.x+=s.twist*.016+.016*activity*sin(s.step)
 drive.y+=.018*activity*cos(2*s.step+.22)-.024*clamp((p.y-s.y)*inv,-2,2)
 drive.z+=.014*activity*cos(s.step-.37)
 s.yaw=yaw;s.y=p.y;s.velocity.copy(actor.vel)
 let impulse=new V()
 for(let remaining=min(dt,.12);remaining>0;remaining-=1/120){
  let h=min(1/120,remaining)
  impulse.subVectors(drive,s.offset).multiplyScalar(freq*freq).addScaledVector(s.rate,-1.29*freq)
  s.rate.addScaledVector(impulse,h)
  s.offset.addScaledVector(s.rate,h)
 }
 if(o.fabric){
  moveDrape(o,dt,true)
  o.fabric.value.z=max(o.fabric.value.z,min(.006,s.rate.length()*.008))
 }
 return s
}
function supportLoad(o,s){
 const human=o.type==='body',q=loadHands.quaternion.clone().invert()
 for(let {palm,arm,s:side} of carryHands){
  let curl=smooth((s.lift-.04-(side>0?.05:0))/.35),travel=1-curl
  let x=human?(side<0?-.283:.215):side*.167
  let y=human?.088:-.027
  palm.position.set(x+side*.069*travel,y-.084*travel,(human?.287:.147)+.05*travel)
  palm.rotation.set(-1.19+.29*curl,side*.31,-side*(.66-.39*curl),'YXZ')
  let grip=palm.children[0].morphTargetInfluences
  grip[0]=.76-.47*curl;grip[1]=.15*curl;grip[2]=.13+.22*curl
  let elbow=new V(side*.417,-.498,-.099).sub(loadHands.position).applyQuaternion(q)
  tether(arm,palm.position,elbow)
 }
}
function paintLoad(dt,bob,breath){
 if(loadModel!==carrying){
  if(loadModel)releaseLoad(loadModel)
  loadModel=carrying;liftClock=0
  if(carrying){
   let o=carrying
   if(!o.rest)prepareLift(o)
   o.position=o.position.clone()
   loadHands.add(o.root)
   if(o.type==='body'){
    let f=bodyFrame(o)
    o.root.quaternion.copy(f.q)
    o.root.scale.setScalar(.88)
    o.root.position.copy(f.center).applyQuaternion(f.q).multiplyScalar(-.88)
    o.root.position.y+=.142
   }else{
    const limb=o.type==='limb'
    o.root.rotation.set(0,limb?.16:PI/2,0)
    o.root.scale.setScalar(limb?.84:.79)
    o.root.position.set(0,limb?o.r*.6:-.075,0)
   }
  }
 }
 loadHands.visible=!!carrying
 if(!carrying)return
 let o=carrying,human=o.type==='body',s=carryInertia(o,dt,player)
 liftClock=s.age
 if(!s.sound&&s.lift>.24){s.sound=true;noise(426,.093,.17);noise(1102,.066,.12,.048)}
 let depth=.635
 if(human){
  let f=bodyFrame(o)
  depth=max(.952,.88*f.reach+.35,clamp((f.width+.052)*.88/(.63*handCam.aspect),.952,1.18))
 }
 let reach=1-s.lift,dip=sin(PI*s.lift),offset=s.offset,k=.5+.5*(prefs.motion??1)
 loadHands.position.set((human?-.05:0)+.03*reach+.35*bob,-depth*(human?.429:.496)-.449*reach+.049*dip+breath,-depth-.179*reach)
 loadHands.position.addScaledVector(offset,k)
 loadHands.rotation.set((human?.218:0)-.151*reach-.55*offset.z*k,(human?.105:0)+.073*reach-s.twist*.032*k,(human?.093:0)+.086*reach+.062*dip-.61*offset.x*k)
 supportLoad(o,s)
 if(human)flexLoad(o,dt,player)
}
// Find a clear footprint for the entire load in front of the carrier. Try
// alternate bearings before moving a release closer to the carrier's feet.
function carrySite(actor,requested,o){
 const origin=actor.root.position,forward=actor.root.rotation.y,human=o.type==='body'
 let limit=clamp(hypot(requested.x-origin.x,requested.z-origin.z),.81,1.65)
 let objects=solids.filter(s=>s.top>origin.y-.84&&s.bottom<origin.y+1.55&&abs(s.x-origin.x)<s.r+3&&abs(s.z-origin.z)<s.r+3)
 let best=Object.assign(origin.clone(),{bearing:forward}),score=Infinity
 for(let range of [limit,limit*.78,.72,.38])for(let shift of [0,.55,-.55,1.11,-1.11]){
  let dir=forward+shift,v=new V(-sin(dir),0,-cos(dir))
  let p=origin.clone().addScaledVector(v,range)
  p.y=solidY(p.x,p.z,p.y)
  let delta=abs(p.y-origin.y)
  if(delta>.87||wallRay(origin.clone().addScaledVector(upAxis,.53),v,range)<range-.05)continue
  for(let rotate of [0,1.57,-.74,.74]){
   let angle=dir+rotate,c=cos(angle),s=sin(angle)
   let high=p.y,low=p.y,clear=true
   for(let k=-2;k<=2;k++){
    let u=(human?.406:.185)*k,x=p.x+u*c,z=p.z-u*s
    let y=solidY(x,z,p.y)
    high=max(high,y);low=min(low,y)
    let [X,Z]=wallSlide(x,y,z,.213,.49)
    if(high-low>.68||abs(X-x)+abs(Z-z)>.007||objects.some(b=>b.top>y+.066&&b.bottom<y+.48&&hypot(x-b.x,z-b.z)<b.r+.197)){
     clear=false;break
    }
   }
   if(!clear)continue
   let cost=abs(shift)*.29+abs(rotate)*.135+abs(limit-range)*.54+(high-low)*.46+delta*.25
   if(cost<score){score=cost;best=Object.assign(p.clone(),{bearing:angle})}
   if(cost<.055)return best
  }
 }
 return best
}
function captureLoad(o,mine){
 if(!o.transit)return null
 if(mine){camera.updateMatrixWorld(true);loadHands.updateMatrixWorld(true)}
 o.root.updateMatrixWorld(true)
 let world=o.root.matrixWorld.clone()
 if(mine&&o.root.parent===loadHands)world.premultiply(camera.matrixWorld)
 let center=o.type==='body'?bodyFrame(o).center.clone():new V()
 let orientation=new T.Quaternion()
 world.decompose(new V(),orientation,new V())
 return {center:center.applyMatrix4(world),orientation}
}
function beginSetDown(o,target,mine,bearing,handoff){
 let actor=mine?player:basinPeer,human=o.type==='body'
 let yaw=Number.isFinite(bearing)?bearing:actor.root.rotation.y
 let normal=new V(solidY(target.x-.38,target.z,target.y)-solidY(target.x+.38,target.z,target.y),.76,
  solidY(target.x,target.z-.38,target.y)-solidY(target.x,target.z+.38,target.y)).normalize()
 let tilt=new T.Quaternion().setFromUnitVectors(upAxis,normal)
 let orientation=new T.Quaternion().setFromAxisAngle(upAxis,yaw)
 let center=human?bodyFrame(o).center:new V()
 let base=actor.root.position.clone().add(new V(0,1.08,-.69).applyQuaternion(actor.root.quaternion))
 if(human)orientation.multiply(bodyFrame(o).q).premultiply(tilt)
 else orientation.multiply(new T.Quaternion().setFromAxisAngle(upAxis,PI/2))
 let initial=handoff?.orientation??orientation
 if(handoff&&handoff.center.distanceTo(base)<1.14)base.copy(handoff.center)
 base.y=clamp(base.y,actor.root.position.y+.45,actor.root.position.y+1.56)
 let start=base.sub(center.clone().applyQuaternion(initial))
 let lower=target.clone()
 lower.y=solidY(target.x,target.z,target.y)+(human?.48:o.type==='limb'?o.r*.92:.024)
 lower.sub(center.clone().applyQuaternion(orientation))
 if(human)raiseRelease(o,lower,orientation)
 let rest=o.root.quaternion.clone()
 o.root.position.copy(start);o.root.quaternion.copy(initial)
 carrySettling.set(o,{actor,start,lower,target,initial,orientation,rest,age:0,momentum:actor.vel.clone().clampLength(0,3.6)})
 if(o.fabric)o.fabric.value.z=.006
 o.transit=null
}
function releaseJoints(o,d){
 // Reuse the same measured joint lengths and terrain constraints as the
 // original fall, starting after the impact impulse and without effects.
 let proxy={load:o,root:o.root,skin:o.root.children[0],vel:new V(),guards:[],closeContact:true,spark:{},prop:{},shadow:{}}
 startFall(proxy,null)
 let f=proxy.fall
 f.time=.64;f.landed=true;f.snapped=true;f.settleAt=1.38;f.stain=true;f.lean=0

 for(let n of f.body){
  n.old.copy(n.p).addScaledVector(d.momentum,-.19/90)
  n.old.y+=(.64+.095*d.momentum.length())/90
 }
 d.proxy=proxy;o.flex=null
}
function stepCarry(dt){
 for(let [o,d] of carrySettling){
  if(o.owner||!o.root.parent){carrySettling.delete(o);continue}
  d.age+=dt
  if(o.type==='body'){
   if(!d.proxy){
    let t=smooth(d.age/.33)
    o.root.position.lerpVectors(d.start,d.lower,t)
    o.root.quaternion.slerpQuaternions(d.initial,d.orientation,t)
    if(o.flex)flexLoad(o,dt,d.actor)
    if(d.age<.33)continue
    releaseJoints(o,d)
   }
   poseFall(d.proxy,min(.09,dt))
   if(!d.contact&&d.proxy.fall.time>.72){
    for(let n of [d.proxy.fall.nodes.Hips,d.proxy.fall.nodes.Neck]){
     if(d.proxy.fall.stackHit||n.p.y-solidY(n.p.x,n.p.z,n.p.y)<n.r+.053){landCarry(o,d,n.p);break}
    }
   }
   if(d.proxy.fall.time>=2.06){
    groundBody(o);carrySettling.delete(o);replicateBody(o)
   }
  }else{
   let t=clamp(d.age/.5)
   o.root.position.lerpVectors(d.start,d.lower,smooth(t))
   o.root.position.y=mix(d.start.y,d.lower.y,t*t)
   o.root.quaternion.slerpQuaternions(d.initial,d.rest,smooth(t))
   if(t===1){landCarry(o,d,o.root.position);carrySettling.delete(o)}
  }
 }
 if(!basin?.duo||!basinPeer)return
 basinPeer.carrySupports=null
 for(let o of fieldObjects.values())if(o.owner&&o!==carrying){
  carrySettling.delete(o)
  let r=basinPeer.root,s=carryInertia(o,dt,basinPeer),low=basinPeer.lowPose||0
  let orientation=new T.Quaternion().setFromEuler(new T.Euler(-s.offset.z*.54,-s.twist*.036,-s.offset.x*.74))
  let center=new V(0,1.16-.37*low-.517*(1-s.lift),-.42).add(s.offset)
  let human=o.type==='body'
  basinPeer.carrySupports=[-1,1].map(side=>new V(side*(human?.256:.166),human?-.096:-.086,.142).applyQuaternion(orientation).add(center))
  o.root.quaternion.copy(r.quaternion).multiply(orientation)
  o.root.position.copy(center).applyQuaternion(r.quaternion).add(r.position)
  if(human){
   let f=bodyFrame(o)
   o.root.quaternion.multiply(f.q)
   o.root.position.sub(f.center.clone().applyQuaternion(o.root.quaternion))
   flexLoad(o,dt,basinPeer)
  }else{
   if(o.type!=='limb')o.root.quaternion.multiply(new T.Quaternion().setFromAxisAngle(upAxis,PI/2))
   o.root.position.y-=o.type==='limb'?0:.086
  }
 }
}
function landCarry(o,d,p){
 d.contact=true
 if(o.fabric)o.fabric.value.z=.011
 let power=(o.type==='body'?1:.52)*(1+d.momentum.length()*.076)
 if(solidY(p.x,p.z,p.y)<.045)splash(p.x,p.z,power)
 else if(!o.covered&&deckHeight(p.x,p.z)===undefined&&camera.position.distanceToSquared(p)<81)impactPuff(p,2)
 let gain=power/(1+.37*camera.position.distanceTo(p))
 noise(deckHeight(p.x,p.z)===undefined?195:335,gain*.24,.18)
 noise(1540,gain*.125,.148,.056)
}
function resetCarry(){
 carrySettling.clear();liftClock=0;loadHands.visible=false
 loadHands.rotation.set(0,0,0)
 if(typeof clearTossedProps==='function')clearTossedProps()
}
