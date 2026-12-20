// Normalise the two source coordinate systems before applying motion capture.
// Bind space in the suit is in millionths of a unit. The motion donor uses cm and a rotated root.
function fieldCast(model,donor){
const unit=.000000914,Q=T.Quaternion,half=new Q().setFromAxisAngle(upAxis,PI)
let src=[],sk
model.scene.traverse(o=>{if(o.isSkinnedMesh)src.push(o)})
donor.scene.traverse(o=>{if(o.isSkinnedMesh&&!sk)sk=o.skeleton})
let target=src[0].skeleton,layer=new T.Group()
let name=b=>b.name.replace(/_0[0-9]*$/,'')
let bones=target.bones.map(b=>{let o=new T.Bone();o.name=name(b);return o})
const getRest=(s,scale)=>s.boneInverses.map(mat=>{
let p=new V(),q=new Q(),sc=new V()
mat.clone().invert().decompose(p,q,sc);return {p:p.multiplyScalar(scale),q:q.normalize()}})
let base=getRest(target,unit),ref=getRest(sk,1)
for(let [i,o] of bones.entries()){
let j=target.bones.indexOf(target.bones[i].parent),{p,q}=base[i]
if(j<0){layer.add(o);o.position.copy(p);o.quaternion.copy(q)}
else{
bones[j].add(o)
let inv=base[j].q.clone().invert()
o.position.copy(p).sub(base[j].p).applyQuaternion(inv)
o.quaternion.copy(inv).multiply(q)}}
layer.updateMatrixWorld(true)
let skeleton=new T.Skeleton(bones)
for(let obj of src){
let g=obj.geometry.clone();g.scale(unit,unit,unit)
if(obj.name==='Object_111')g.translate(0,-.237,-.017)
let m=new T.SkinnedMesh(g,obj.material.clone());m.name=obj.name;m.frustumCulled=false
m.receiveShadow=true;layer.add(m);m.bind(skeleton,new T.Matrix4())
if(m.material.map)m.material.map.anisotropy=8
m.material.roughness=.82;m.material.metalness=.06}
let clips={}
for(let clip of donor.animations){
let key=clip.name.split('@')[0]
if(!/^(ready_idle|ready_walk|ready_run|ready_sprint|aim_idle|jump_loop|crouch_idle|crouch_walk|jump_land|mocap_(walk_[FBLR]|run_F|jog_F|crouch_F))$/.test(key))continue
let tracks=[]
for(let track of clip.tracks){
let [bn,channel]=track.name.split('.'),ti=bones.findIndex(o=>o.name===bn),si=sk.bones.findIndex(o=>o.name===bn)
if(ti<0||si<0)continue
let t=track.clone(),v=t.values
// Blender-cleaned loop entry and swing-foot keys, in donor space.
// Keep the original binding, duration and timestamps before retargeting.
const repair=channel==='quaternion'&&DATA.locomotionRepair[key]?.[bn]
if(repair){
 if(repair.length!==v.length)throw Error('Changed motion donor '+key+' / '+bn)
 v.set(repair)
}
if(channel==='position'&&bn==='mixamorigHips'){
let avg=0;for(let j=2;j<v.length;j+=3)avg-=v[j]*3/v.length
let y=key.includes('crouch')?.576:key.includes('jump')?.918:key.includes('run')?.973:1.025
for(let j=0;j<v.length;j+=3){let x=v[j],z=v[j+1],h=-v[j+2]
v[j]=clamp(x*.008,-.129,.129);v[j+1]=y+clamp((h-avg)*.009,-.1,.1);v[j+2]=clamp(z*.007,-.153,.086)}
}else if(channel==='quaternion'){
let a=target.bones.indexOf(target.bones[ti].parent),b=sk.bones.indexOf(sk.bones[si].parent)
let pre=a>=0&&b>=0?base[a].q.clone().invert().multiply(ref[b].q):new Q().setFromAxisAngle(new V(1,0,0),PI/2)
let post=ref[si].q.clone().invert().multiply(base[ti].q)
let q=new Q()
for(let j=0;j<v.length;j+=4)q.fromArray(v,j).premultiply(pre).multiply(post).normalize().toArray(v,j)
}else continue
tracks.push(t)}
clips[key]=new T.AnimationClip(key,clip.duration,tracks)}
layer.quaternion.copy(half)
let stand=clips.ready_idle.clone()
stand.tracks=stand.tracks.filter(t=>!/Hips|Leg|Foot|Toe/.test(t.name))
clips.stand=stand
return {scene:layer,clips}}
function maskFirstPerson(o){
if(['Object_97','Object_99','Object_109','Object_111','Object_115','Object_117'].includes(o.name)){o.visible=false;return}
if(o.name!=='Object_107')return
let g=o.geometry=o.geometry.clone(),p=g.attributes.position,idx=g.index.array,keep=[]
for(let i=0;i<idx.length;i+=3){
if([0,1,2].every(k=>abs(p.getX(idx[i+k]))<.208&&p.getY(idx[i+k])<1.51))keep.push(idx[i],idx[i+1],idx[i+2])}
g.setIndex(keep)}
function outfit(a){
let bone=n=>a.skin.getObjectByName('mixamorig'+n)
a.neck=bone('Neck');a.crown=bone('HeadTop_End');a.spine=bone('Spine');a.hips=bone('Hips');a.chest=bone('Spine2');a.head=bone('Head');a.feet=[bone('LeftFoot'),bone('RightFoot')]
a.legs=['Left','Right'].map(side=>({thigh:bone(side+'UpLeg'),shin:bone(side+'Leg'),foot:bone(side+'Foot'),lock:null}))
a.phase=actors.length*2.31;a.raised=0;a.guards=[]
a.joints=[-1,1].map(s=>{let prefix=s==1?'Right':'Left';return [bone(prefix+'Arm'),bone(prefix+'ForeArm'),bone(prefix+'Hand'),s]})
fitLimbs(a)
a.helmet=group(a.root);a.harness=group(a.root)
let tint=[0x888f8a,0xb0ad98,0xb9be9a,0x939687,0x97a695,0xd0c6ad,0x9da69f][(actors.length-1)%7]
a.skin.traverse(o=>{if(!o.isMesh)return
if(a.player){o.material=o.material.clone();o.material.color.multiplyScalar(1.47);maskFirstPerson(o);if(o.visible)trimCollar(o.material)}
else if(o.name!=='Object_99'&&o.name!=='Object_97'){
o.material=o.material.clone();o.material.color.multiply(color(tint)).multiplyScalar(1.85)
if(['Object_103','Object_105','Object_107','Object_113'].includes(o.name))fitClothFX(a,o.material)
if(o.name==='Object_109'&&actors.length%2===0)o.visible=false}})
if(!a.player){fitPatrolGear(a,actors.length-1);sewPatrol(a)}
}
// Proportions. The suit's skeleton has short arms for a 1.86 m frame: elbow
// to wrist is 0.20 m against a typical 0.26-0.27 m, shoulder to elbow 0.31
// against 0.34. Stretch each segment along its own bone and cancel the
// stretch in the child, so hands, fingers and gloves keep their size. Clips
// only drive rotations, so this survives every animation, IK and ragdoll.
const limbStretch=[['Arm',1.05],['ForeArm',1.15]]
function fitLimbs(a){
 for(const side of ['Left','Right']){
  let parentScale=1
  for(const [name,s] of [...limbStretch,['Hand',1]]){
   const b=a.skin.getObjectByName('mixamorig'+side+name)
   if(!b)return
   const child=b.children.find(c=>c.isBone),axis=child?child.position.clone().normalize():new V(0,1,0)
   // Mixamo limbs run along local +Y. Leave anything unusual alone.
   if(s!==1&&abs(axis.y)<.97)return
   b.scale.y=s/parentScale;parentScale=s
  }
 }
}
function fieldMotion(a,dt,speed){
// Restore the clean clip pose before advancing the mixer. Constant tracks
// can skip writing a bone otherwise and accumulate procedural rotations.
a.basePose??=[a.head,a.chest,a.hips,a.spine,a.neck,...a.joints.flatMap(j=>j.slice(0,3)),...a.legs.flatMap(j=>[j.thigh,j.shin,j.foot])].map(b=>[b,b.quaternion.clone(),b.position.clone()])
for(let [b,q,p] of a.basePose){b.quaternion.copy(q);b.position.copy(p)}
// Smooth acceleration through walk/run thresholds and keep gait cycles in phase.
a.strideSpeed=mix(a.strideSpeed||0,speed,1-Math.exp(-dt*10))
speed=a.strideSpeed
let air=a.player?clamp(jump*6):a.airPose||0,low=a.player?clamp((1-stance)/.32):max(a.lowPose||0,a.bleed?.low||0)
let walk=clamp(speed/1.28),run=smooth((speed-1.76)/1.62)
let travel=a.vel.clone().applyAxisAngle(upAxis,-a.root.rotation.y)
let direction=abs(travel.x)+abs(travel.z)
let strafe=direction>.05?abs(travel.x)/direction:0
if(travel.z>0)run=0
let groundWalk=walk*(1-low),idle=(1-walk)*(1-low)
const aimed=a.target?1:a.aimPose||0
let desired={ready_idle:idle*(1-aimed),aim_idle:idle*aimed,
 crouch_idle:(1-walk)*low,mocap_crouch_F:walk*low,
 [travel.x<0?'mocap_walk_L':'mocap_walk_R']:groundWalk*strafe,
 [travel.z>0?'mocap_walk_B':'mocap_walk_F']:groundWalk*(1-strafe)*(1-run),
 mocap_run_F:groundWalk*(1-strafe)*run}
let gait=a.actions.mocap_walk_F
let total=0
for(let [key,act] of Object.entries(a.actions)){
let weight=key==='jump_loop'?air:(desired[key]||0)*(1-air)
if(gait&&act!==gait&&key.startsWith('mocap_')&&weight>.01&&act.weight<.01)
 act.time=gait.time/gait.getClip().duration*act.getClip().duration
act.weight=mix(act.weight,weight,1-Math.exp(-dt*11))
total+=act.weight
act.timeScale=key.startsWith('mocap_')?clamp(speed/(key.includes('run')?3.45:1.52),.63,1.65):1}
for(let act of Object.values(a.actions))act.weight/=max(total,.01)
a.mixer.update(dt)
for(let [b,q,p] of a.basePose){q.copy(b.quaternion);p.copy(b.position)}
CapturedStride.layer(a,gait,run,speed,strafe,air,low)
a.skin.position.y=0
if(a.prop){a.harness.rotation.set(0,0,0);a.helmet.rotation.set(0,0,0)}
if(a.player)a.hips.position.z*=.4
let vault=a.player?traversal?.phase:a.remoteVault
if(vault!=null){
 // Hanging from a high edge the legs stay straight until the chest is over it.
 const hang=a.player?Mantle.ledge():a.vaultLedge??0
 let tuck=smooth((vault-.085)/.214)*(1-smooth((vault-.636)/.25))*(1-smooth((hang-.75)/.5))
 a.hips.position.y=mix(a.hips.position.y,.562,tuck)
 a.chest.rotateX(-.21*tuck)
 a.chest.rotateZ(.105*tuck)
}
a.root.updateMatrixWorld(true)
let pos=a.root.position
let near=a.player||a.partner||camera.position.distanceToSquared(pos)<9*9
let heights=a.feet.map(b=>b.matrixWorld.elements[13]-pos.y)
let baseHeight=min(...heights)
let targetHeight=clamp(.118-baseHeight,-.18,.2)*(1-air)
a.floorOffset=mix(a.floorOffset||0,targetHeight,1-Math.exp(-dt*24))
a.skin.position.y=a.floorOffset
if(a.webbing)a.webbing.morphTargetInfluences[0]=mix(a.webbing.morphTargetInfluences[0],max(low,.6*air),1-Math.exp(-dt*13))
if(near){
 for(let [i,leg] of a.legs.entries())fitFoot(a,leg,i,dt,air,heights[i]-baseHeight,vault,speed)
}else for(let leg of a.legs)leg.lock=null
if(!a.player){
 a.headFilter??=a.head.quaternion.clone()
 a.headFilter.slerp(a.head.quaternion,1-Math.exp(-dt*17))
 a.head.quaternion.copy(a.headFilter)
 if(!a.partner)a.head.rotateY(.066*sin(now*1.17+a.phase)*(a.target?.24:1))
 a.chest.rotateX(.009*sin(now*2.6+a.phase))
}
}

// Analytic two-link IK keeps the clip's knee plane while projecting the
// support ankle onto the actual tread or terrain. Swing feet keep their lift.
function fitFoot(a,leg,index,dt,air,lift,vault,speed){
 const {thigh,shin,foot}=leg
 let pos=a.root.position,ankle=new V().setFromMatrixPosition(foot.matrixWorld)
 ankle.y+=a.floorOffset
 let goal=ankle.clone(),plant=(1-air)*(1-smooth((lift-.016)/.105))
 let stand=a.player||vault!=null?0:smooth((.76-speed)/.76)*(1-air)*(1-(a.lowPose||0))
 if(stand>.001){
  let neutral=new V(index?.203:-.203,0,index?.132:-.087).applyQuaternion(a.root.quaternion).add(pos)
  goal.x=mix(goal.x,neutral.x,.66*stand)
  goal.z=mix(goal.z,neutral.z,.66*stand)
  plant=max(plant,stand)
 }
 if(vault!=null){
  let phase=vault-(index?.048:0)
  let tuck=smooth((phase-.02)/.23)*(1-smooth((phase-.675)/.24))
  let forward=index?-.06:.17
  let target=new V(index?.146:-.146,index?.155:.202,forward).applyQuaternion(a.root.quaternion).add(pos)
  goal.lerp(target,tuck);leg.lock=null
 }else{
  if(plant<.23||speed<.2||leg.lock&&leg.lock.distanceToSquared(ankle)>.215**2)leg.lock=null
  if(!leg.lock&&plant>.89&&speed>.2)leg.lock=ankle.clone()
  if(leg.lock)goal.lerp(leg.lock,.69*plant)
  let support=max(solidY(goal.x,goal.z),a.player||a.partner?Mantle.support(goal.x,goal.z,pos.y+.2):-Infinity)
  let floor=pos.y+clamp(support-pos.y,-.205,.215)+.112
  let correction=clamp(floor-ankle.y,-.174,.26)*(floor>ankle.y?1-air:plant)
  leg.correction=mix(leg.correction||0,correction,1-Math.exp(-dt*30))
  goal.y=ankle.y+leg.correction*(1-air)
  if(floor>ankle.y)goal.y=max(goal.y,ankle.y+(floor-ankle.y)*(1-air)*.9)
 }
 // A planted boot lies flat on the ground: heel and toe both down.
 let axis=flatFoot(a,foot,vault!=null?0:max(plant,stand)*(1-air))
 if(goal.distanceToSquared(ankle)<.00001){
  foot.quaternion.copy(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(axis))
  return
 }
 let hip=new V().setFromMatrixPosition(thigh.matrixWorld),knee=new V().setFromMatrixPosition(shin.matrixWorld)
 hip.y+=a.floorOffset;knee.y+=a.floorOffset
 let pole=vault!=null||stand>.4?new V(index?.12:-.12,0,-1).applyQuaternion(a.root.quaternion):null
 solveBodyChain(a,leg,index,hip,knee,ankle,goal,pole,axis)
}
// The bind pose stands flat-footed, so its foot orientation is the level
// sole. Keep the clip's heading and turn out, take the pitch and roll from
// the bind pose, in proportion to how firmly the foot is planted.
const footRest=new WeakMap()
function flatFoot(a,foot,weight){
 let q=foot.getWorldQuaternion(new T.Quaternion())
 if(weight<.01)return q
 let rest=footRest.get(foot)
 if(!rest){
  let sk=a.webbing?.skeleton||a.skin.getObjectByProperty('isSkinnedMesh',true)?.skeleton,i=sk?sk.bones.indexOf(foot):-1
  if(i<0)return q
  let p=new V(),r=new T.Quaternion(),s=new V()
  sk.boneInverses[i].clone().invert().decompose(p,r,s)
  let toe=foot.children.find(c=>c.isBone)
  let along=toe?toe.position.clone().normalize():new V(0,0,1)
  footRest.set(foot,rest={q:r,along})
 }
 let skin=a.skin.getWorldQuaternion(new T.Quaternion()),bind=skin.multiply(rest.q)
 let now=rest.along.clone().applyQuaternion(q),was=rest.along.clone().applyQuaternion(bind)
 now.y=was.y=0
 if(now.lengthSq()<1e-6||was.lengthSq()<1e-6)return q
 let level=new T.Quaternion().setFromUnitVectors(was.normalize(),now.normalize()).multiply(bind)
 return q.slerp(level,min(1,weight))
}
function solveBodyChain(a,{thigh,shin,foot},index,hip,knee,ankle,goal,pole,axis){
 let upper=hip.distanceTo(knee),lower=knee.distanceTo(ankle)
 let dir=goal.sub(hip),len=clamp(dir.length(),abs(upper-lower)+.004,upper+lower-.001)
 dir.normalize()
 pole??=knee.sub(hip)
 pole.addScaledVector(dir,-pole.dot(dir))
 if(pole.lengthSq()<.0004){
  pole.set(index?.12:-.12,0,-1).applyQuaternion(a.root.quaternion)
  pole.addScaledVector(dir,-pole.dot(dir))
 }
 let along=(upper*upper-lower*lower+len*len)/(2*len)
 let bent=pole.normalize().multiplyScalar(sqrt(max(0,upper*upper-along*along))).addScaledVector(dir,along)
 aimLimb(thigh,shin,bent)
 aimLimb(shin,foot,dir.multiplyScalar(len).sub(bent))
 // Restore the boot's orientation after solving the upper and lower leg.
 foot.quaternion.copy(shin.getWorldQuaternion(new T.Quaternion()).invert().multiply(axis))
}

// Local forward is -Z. Resting stays additive to the live capture, so the
// spine, shoulders and feet return to the current animation on stand-up.
function restPose(a,t,lie){
 if(!t)return
 let root=a.root,hips=a.hips
 let pose=t,recline=pose*lie,bend=1.54*recline
 let axis=new V(1,0,0).applyQuaternion(root.quaternion)
 let q=new T.Quaternion().setFromAxisAngle(axis,bend)
 let footAxes=a.feet.map(b=>b.getWorldQuaternion(new T.Quaternion()).premultiply(q))
 let world=(x,y,z)=>root.localToWorld(new V(x,y,z))
 let local=b=>root.worldToLocal(b.getWorldPosition(new V()))
 let goal=world(0,.56+.11*lie,-.025*lie)
 hips.position.lerp(hips.parent.worldToLocal(goal),pose)
 let spin=hips.parent.getWorldQuaternion(new T.Quaternion()).invert()
 hips.quaternion.premultiply(spin.clone().multiply(q).multiply(spin.invert()))
 a.chest.rotateX(-.095*pose+.21*recline)
 a.head.rotateX(-.19*recline)
 root.updateMatrixWorld(true)
 for(let [i,leg] of a.legs.entries()){
  let side=i?1:-1,{thigh,shin,foot}=leg
  let hip=thigh.getWorldPosition(new V()),knee=shin.getWorldPosition(new V()),ankle=foot.getWorldPosition(new V())
  let end=world(side*mix(.19,.142,lie),mix(.114,.656,lie),mix(-.408-side*.035,-.925,lie))
  let pole=new V(side*.12,mix(.61,1,lie),mix(-1,-.04,lie)).applyQuaternion(root.quaternion)
  solveBodyChain(a,leg,i,hip,knee,ankle,ankle.clone().lerp(end,pose),knee.clone().sub(hip).normalize().lerp(pole,pose),footAxes[i])
  leg.lock=null
 }
 if(a.prop){
  a.prop.visible=false
  let head=local(a.head),ch=local(a.chest)
  a.harness.position.copy(ch);a.harness.rotation.x=bend
  a.helmet.position.copy(head).add(new V(0,.143,-.026).applyAxisAngle(new V(1,0,0),bend))
  a.helmet.rotation.x+=bend
  for(let [arm,fore,hand,side] of a.joints){
   let start=arm.getWorldPosition(new V()),elbow=fore.getWorldPosition(new V()),wrist=hand.getWorldPosition(new V())
   let end=world(side*.197,.611,-.261).lerp(world(side*.274,.693,-.174),lie)
   let pole=new V(side*.57,-1,.39).applyQuaternion(root.quaternion)
   solveBodyChain(a,{thigh:arm,shin:fore,foot:hand},side>0?1:0,start,elbow,wrist,wrist.clone().lerp(end,pose),elbow.clone().sub(start).normalize().lerp(pole,pose),hand.getWorldQuaternion(new T.Quaternion()))
  }
  followPads(a)
 }
 root.updateMatrixWorld(true)
}

// Preserve material slots on one indexed skinned surface. Only immutable
// attributes are shared among actors of the same palette. A local material
// switch can never change another actor, or a previously detached costume.
const patrolPatterns=new WeakMap()
const patrolMaskParts=new Set(['Object_97','Object_99','Object_109','Object_111'])
const drapeLayers=new Set(['Object_103','Object_105','Object_107','Object_113'])
function patrolSurfaceRay(raycaster,hits){
 const first=hits.length
 T.SkinnedMesh.prototype.raycast.call(this,raycaster,hits)
 let keep=first
 for(let k=first;k<hits.length;k++){
  if(this.material[hits[k].face.materialIndex].visible)hits[keep++]=hits[k]
 }
 hits.length=keep
}
function linkPatrolSlots(suit){
 const slots=suit.userData.slots
 if(!slots)return
 suit.raycast=patrolSurfaceRay
 for(let marker of suit.children){
  if(!patrolMaskParts.has(marker.name))continue
  let material=suit.material[slots.indexOf(marker.name)]
  material.visible=marker.visible
  Object.defineProperty(marker,'visible',{configurable:true,enumerable:true,
    get:()=>material.visible,set:v=>{material.visible=!!v}})
 }
}
function sewPatrol(a){
 const parts=a.skin.children.filter(o=>o.isSkinnedMesh)
 const slots=parts.map(o=>o.name),web=a.webbing
 const skeleton=web.skeleton
 if(parts.some(m=>m.skeleton!==skeleton))throw Error('Uniform skeleton mismatch')
 let g=patrolPatterns.get(web.geometry)
 if(!g){
  const size=parts.reduce((n,m)=>n+m.geometry.attributes.position.count,0)
  const attributes={position:3,normal:3,uv:2,skinWeight:4,skinIndex:4,color:3}
  const index=[],p=new V(),spine=skeleton.bones.findIndex(b=>b.name==='mixamorigSpine2')
  g=new T.BufferGeometry()
  for(const [key,arity] of Object.entries(attributes)){
   const Type=key==='skinIndex'?Uint16Array:Float32Array
   g.setAttribute(key,new T.BufferAttribute(new Type(size*arity),arity))
  }
  const weights=g.attributes.skinWeight,bones=g.attributes.skinIndex
  let base=0
  for(let [slot,part] of parts.entries()){
   const src=part.geometry,attrs=src.attributes
   for(let j=0;j<attrs.position.count;j++){
    const i=base+j
    for(let [key,arity] of Object.entries(attributes)){
     const source=attrs[key],out=g.attributes[key]
     for(let k=0;k<arity;k++)out.setComponent(i,k,source?source.getComponent(j,k):key==='color'?1:0)
    }
    // Feather the sewn webbing as the spine twists. Keep its hardware
    // attached to each panel, and the head covering clear of the collar.
    p.fromBufferAttribute(attrs.position,j)
    if(part===web){
     const name=skeleton.bones[bones.getX(i)].name
     let other,blend=0
     if(name.endsWith('Spine1')){
      other=spine;blend=.29*smooth((p.y-1.185)/.105)
      // Centre the lower pockets inside the elbow sweep.
      g.attributes.position.setXYZ(i,p.x*.79,p.y-.033,p.z-.008)
     }else if(name.endsWith('Spine2')&&p.z>.075){
      // Curve upper straps toward the collar, leaving the outer arms clear.
      const taper=smooth((p.y-1.347)/.095)
      g.attributes.position.setXYZ(i,p.x*(1-.24*taper),p.y,p.z-.013*taper)
     }else if(name.endsWith('Spine2')&&p.z<-.12){
      other=skeleton.bones.findIndex(b=>b.name==='mixamorigSpine1')
      blend=.39*smooth((1.335-p.y)/.13)
     }
     if(blend>0&&other>=0){bones.setY(i,other);weights.setX(i,1-blend);weights.setY(i,blend)}
    }
    const sum=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)
    if(sum<1e-6)throw Error('Unbound patrol vertex')
    for(let k=0;k<4;k++)weights.setComponent(i,k,weights.getComponent(i,k)/sum)
   }
   const start=index.length
   for(let i=0;i<src.index.count;i++)index.push(base+src.index.getX(i))
   g.addGroup(start,index.length-start,slot)
   base+=attrs.position.count
  }
  g.setIndex(index)
  // A seated compression corrective follows the outer jacket and pockets.
  // Outward flaring at the bottom clears the lifted thighs in a low stance.
  const delta=new T.Float32BufferAttribute(new Float32Array(size*3),3)
  delta.name='Hem relief'
  for(let i=0;i<size;i++){
   p.fromBufferAttribute(g.attributes.position,i)
   const factor=smooth((p.z-.09)/.089)*smooth((1.316-p.y)/.126)*smooth((p.y-1.088)/.071)*(1-smooth((abs(p.x)-.132)/.055))
   delta.setXYZ(i,0,.019*factor,.011*factor)
  }
  g.morphTargetsRelative=true;g.morphAttributes.position=[delta]
  patrolPatterns.set(web.geometry,g)
 }
 let materials=parts.map(m=>patrolMaskParts.has(m.name)?m.material.clone():m.material)
 const suit=new T.SkinnedMesh(g,materials)
 suit.name='PatrolWebbing';suit.userData.slots=slots
 suit.boundingSphere=new T.Sphere(new V(0,.94,0),1.69)
 suit.frustumCulled=true;suit.receiveShadow=true;suit.bind(skeleton,new T.Matrix4())
 for(const part of parts){
  a.skin.remove(part)
  if(patrolMaskParts.has(part.name)){
   const marker=group(suit)
   marker.name=part.name;marker.visible=part.visible
  }
 }
 linkPatrolSlots(suit)
 a.skin.add(suit);a.webbing=suit
}
