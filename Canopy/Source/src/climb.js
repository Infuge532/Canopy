// Portable boarding stairs. The Blender contact curves are sampled against
// the same advancing clock as the normal character mixer and post-pose IK.
const Climb=(()=>{
 const duration=3.2,nominal=1.67-4.55*Math.sin(.0845)
 let stairs,loading
 const controls=new Map()
 async function prepare(){
  if(!loading)loading=glb('stairway').then(g=>{
   stairs=g.scene.getObjectByName('BoardingStairs')
   stairs.traverse(m=>{if(m.isMesh){m.receiveShadow=m.castShadow=true}})
   scene.add(stairs);stairs.visible=false
   for(const clip of g.animations)for(const track of clip.tracks){
    controls.set(track.name.split('.')[0],track.createInterpolant())
   }
   for(const key of ['Centre','FootL','FootR','WristL','WristR','Posture','Pitch']){
    if(!controls.has(key))throw Error('Missing stair target '+key)
   }
  })
  return loading
 }
 function anchor(door){
  if(Flight.craft)return Flight.local(-1.37,0,4.55)
  return new V(door.x+.23,door.y+nominal,door.z-.016)
 }
 function start(door){
  const q=anchor(door)
  q.x-=1.89;q.y=stairY(q.x,q.z)
  return q
 }
 function show(door){
  if(!stairs)return
  const top=anchor(door),bottom=start(door)
  stairs.position.set(top.x,bottom.y,top.z)
  stairs.scale.y=(top.y-bottom.y)/nominal
  stairs.visible=true
  Airframe.stairs(true)
 }
 function hide(){if(stairs)stairs.visible=false;Airframe.stairs(false)}
 function frame(a,door,time,dt){
  if(!stairs)return
  if(!stairs.visible)show(door)
  const t=clamp(time,0,duration),height=stairs.scale.y
  const sample=name=>new V().fromArray(controls.get(name).evaluate(t))
  const toWorld=(v,above=0)=>{v.y=(v.y-above)*height+above;return v.add(stairs.position)}
  const p=toWorld(sample('Centre')),pose=sample('Posture'),footPitch=sample('Pitch')
  const speed=.91+.28*Math.sin(9*PI*t/duration)**2
  a.target=null;a.prop.visible=false;a.root.visible=true
  a.root.position.copy(p)
  a.root.rotation.set(0,-PI/2,0,'YXZ')
  a.vel.set(speed,0,0)
  animateActor(a,dt,speed)
  a.shadow.visible=t<.36
  // Body proportions are non-uniform. Perform the chain solve in a uniform
  // frame so rotating a parent cannot change the effective segment length.
  const size=a.root.scale.clone()
  const inRig=v=>v.sub(p).multiplyScalar(size.y).divide(size).add(p)
  a.root.scale.setScalar(size.y)
  a.skin.position.y=0
  a.root.updateMatrixWorld(true)
  // Figure height changes by identity. Riser height and rail grip do not.
  const pelvis=p.clone();pelvis.y+=pose.x*a.root.scale.y
  a.hips.position.copy(a.hips.parent.worldToLocal(pelvis))
  const tilt=new T.Quaternion().setFromAxisAngle(new V(0,0,1),pose.y)
  const rot=a.spine.parent.getWorldQuaternion(new T.Quaternion())
  a.spine.quaternion.premultiply(rot.clone().invert().multiply(tilt).multiply(rot))
  a.chest.rotateY(pose.z)
  a.root.updateMatrixWorld(true)
  for(const [i,chain] of a.legs.entries()){
   const {thigh,shin,foot}=chain,side=i?1:-1
   chain.lock=null
   const ankle=inRig(toWorld(sample(i?'FootR':'FootL'),.112))
   ankle.y+=.112*(a.root.scale.y-1)
   const axis=foot.getWorldQuaternion(new T.Quaternion())
   const toe=foot.children.find(b=>b.isBone)
   if(toe){
    const ray=toe.getWorldPosition(new V()).sub(foot.getWorldPosition(new V())).normalize()
    const pitch=(i?footPitch.y:footPitch.x)-.442
    const facing=new V(cos(pitch),sin(pitch),side*.028).normalize()
    axis.premultiply(new T.Quaternion().setFromUnitVectors(ray,facing))
   }
   solveBodyChain(a,chain,i,thigh.getWorldPosition(new V()),shin.getWorldPosition(new V()),foot.getWorldPosition(new V()),ankle,new V(1,.15,.12*side),axis)
  }
  for(const [arm,fore,hand,side] of a.joints){
   const goal=inRig(toWorld(sample(side>0?'WristR':'WristL'),.97))
   const axis=hand.getWorldQuaternion(new T.Quaternion())
   const finger=hand.children.find(b=>b.name.endsWith('Middle1'))
   if(finger){
    const current=finger.getWorldPosition(new V()).sub(hand.getWorldPosition(new V())).normalize()
    const reach=side>0?footPitch.z:0
    const dest=new V(.21+.65*reach,-.93+.97*reach,.09*side).normalize()
    axis.premultiply(new T.Quaternion().setFromUnitVectors(current,dest))
   }
   solveBodyChain(a,{thigh:arm,shin:fore,foot:hand},side>0?1:0,
    arm.getWorldPosition(new V()),fore.getWorldPosition(new V()),hand.getWorldPosition(new V()),
    goal,new V(-.83,-.66,side*.36),axis)
  }
  a.root.scale.copy(size)
  a.root.updateMatrixWorld(true)
  followPads(a);StoryCast.face(a,dt)
  if(t>=duration)a.vel.setScalar(0)
 }
 return {duration,prepare,start,show,hide,frame}
})()
