// The gloves share a baked mesh and four palm poses. Only transform and
// morph weights are per-arm. No geometry or materials are cloned per frame.
const braceHands=[]
function prepareBraces(){
 for(let side of [-1,1]){
  let palm=freeHand.clone(),arm=group(overlay)
  overlay.add(palm);addFittedSleeve(arm)
  palm.visible=arm.visible=false
  palm.scale.set(-side*.825,.825,.825)
  braceHands.push({palm,arm,side})
 }
}
function stowHands(stow){
 for(let o of [rig,blade,foreSleeve,handTool,axeArm,heldKit,leftSleeve,freeHand,...itemArms.map(o=>o.arm)]){
  if(!o.visible)continue
  if(stow>.999)o.visible=false
  else o.position.y-=stow*.53
 }
}
function travelHands(dt){
 if(pickupPose)pickupPose.item.visible=false
 for(let b of braceHands){b.palm.visible=b.arm.visible=false;b.palm.scale.x=-b.side*.825}
 if(!traversal){
  if(Crates.busy){Crates.hands(dt);return}
  if(Mango.hands(dt))return
  if(!rolling&&!restingAt&&!collapse&&!carrying&&!meleeFX&&!bearGrip&&!heldToken){
   if(lensGait.water>.001&&!useFX&&pickupTime<=0)strokeHands()
   else if(!useFX&&pickupTime<=0&&!reload)strideHands(dt)
  }
  if(pickupTime>0&&pickupPose&&!carrying&&!useFX&&!meleeFX&&!reload&&!collapse)reachPickup()
  return
 }
 if(traversal.ladder){Ladders.hands();return}
 let v=traversal,t=v.phase
 const way=Mantle.gun()
 stowHands((way?.stow??1)*smooth(t/.148)*(1-smooth((t-.841)/.159)))
 let face=v.heading,right=new V(-face.z,0,face.x)
 camera.updateMatrixWorld(true)
 let lens=Math.tan(handCam.fov*PI/360)/Math.tan(camera.fov*PI/360)
 for(let {side,palm,arm} of braceHands){
  // Over something low the right hand keeps hold of the gun.
  if(way?.hands===1&&side>0)continue
  let q=t-(side>0?.034:0),extend=smooth((q-.045)/.17)*(1-smooth((q-.46)/.26))
  if(extend<=0)continue
  let target=v.anchor.clone().addScaledVector(right,.244*side)
  target.y+=.045
  target.addScaledVector(face,-.076)
  target.applyMatrix4(camera.matrixWorldInverse)
  let raw=-target.z
  if(raw<=.045)continue
  target.multiplyScalar(clamp(raw,.238,.625)/raw)
  target.x*=lens;target.y*=lens
  if(target.y<-.73||abs(target.x)>.92)continue
  // Reach from below the frame, plant independently on the sill, then push.
  let twist=side*(.32-.17*extend)
  palm.position.set(side*.239,-.514,-.365).lerp(target,extend)
  palm.position.y+=.065*sin(PI*extend)
  palm.rotation.set(-1.34-camera.rotation.x-.19*extend,twist,-.12*side-.048*sin(q*PI),'YXZ')
  let weights=palm.children[0].morphTargetInfluences
  weights[0]=.62-.55*extend;weights[1]=.06*(1-extend);weights[2]=.91*extend
  palm.visible=arm.visible=true
  tether(arm,palm.position,new V(side*(.36+.044*extend),-.45,-.029))
 }
}

// The held copy reuses source geometry and textures. Cache by item kind, not
// by the number of times a round has been restarted or an item picked up.
const pickupCopies=new Map()
let pickupPose=null
function startPickup(kind){
 pickupTime=.52
 if(pickupPose)pickupPose.item.visible=false
 pickupPose=null
 let nearest=null,distance=Infinity
 for(let {g,kind:k} of gear){
  if(k!==kind||g.visible)continue
  let d=camera.position.distanceToSquared(g.position)
  if(d<distance){nearest=g;distance=d}
 }
 if(!nearest)return
 if(!pickupCopies.has(kind)){
  let item=group(overlay),copy=nearest.clone()
  item.visible=false;copy.visible=true;copy.position.set(0,0,0);item.add(copy)
  let bounds=new T.Box3().setFromObject(copy),radius=bounds.getBoundingSphere(new T.Sphere()).radius
  copy.position.sub(bounds.getCenter(new V()))
  pickupCopies.set(kind,{item,size:clamp(.112/max(.01,radius),.13,1)})
 }
 let target=camera.worldToLocal(nearest.getWorldPosition(new V()))
 let lens=Math.tan(handCam.fov*PI/360)/Math.tan(camera.fov*PI/360)
 target.multiplyScalar(.525*lens/max(.33,-target.z))
 target.set(clamp(target.x,-.247,.132),clamp(target.y,-.18,.047),-.525)
 pickupPose={...pickupCopies.get(kind),target}
}
function reachPickup(){
 let {item,size,target}=pickupPose,{arm,palm}=braceHands[0]
 let t=1-clamp(pickupTime/.52)
 let reach=smooth((t-.051)/.331),collect=smooth((t-.437)/.39),lower=smooth((t-.756)/.244)
 let grasp=smooth((t-.263)/.169)
 stowHands(smooth(t/.245)*(1-smooth((t-.715)/.285)))
 let point=target.clone().lerp(new V(-.129,-.094,-.337),collect)
 point.y+=.061*sin(collect*PI)-.346*lower
 item.visible=true;item.position.copy(point)
 item.scale.setScalar(size*(.67+.33*grasp))
 item.rotation.set(.08*grasp+.21*collect,.48*collect,.066*grasp-.199*collect)
 palm.visible=arm.visible=true
 palm.position.set(-.286,-.409,-.296).lerp(point.add(new V(-.057,-.034,.069)),reach)
 palm.rotation.set(-1.15+.427*collect,-.41,-.34+.243*grasp,'YXZ')
 let weights=palm.children[0].morphTargetInfluences
 weights[0]=.74-.61*grasp;weights[1]=.34*grasp;weights[2]=.13*(1-grasp)
 tether(arm,palm.position,new V(-.398,-.437,-.037))
}

// Keep the existing viewmodel under the waterline until both hands have
// recovered. The left wrist follows exactly half a stroke behind the right.
function strokeHands(){
 const w=smooth(lensGait.water)
 stowHands(w)
 for(let o of [viewRig,...viewHands.map(h=>h.arm),...fists.flatMap(h=>[h.palm,h.arm])]){
  if(!o.visible)continue
  if(w>.999)o.visible=false
  else o.position.y-=.53*w
 }
 for(let {palm,arm,side} of braceHands){
  let p=strideFrame('Stroke',(lensGait.wetPhase+(side<0?.5:0))%1)
  palm.visible=arm.visible=true
  palm.scale.x=.825*side
  palm.position.set(side*p[0],p[1]-.48*(1-w),p[2])
  palm.rotation.set(p[3],side*p[4],side*p[5],'YXZ')
  palm.rotateY(-side*1.21)
  const weights=palm.children[0].morphTargetInfluences
  weights[0]=.035;weights[1]=.012;weights[2]=clamp(p[9],.16,.94)
  tether(arm,palm.position,new V(side*p[6],p[7],p[8]))
 }
}
const armLag={round:-1,x:0,y:0,vx:0,vy:0,wall:0,dist:1.1}
function strideHands(dt){
 const a=armLag,s=stride,k=prefs.motion??1
 if(a.round!==round){
  Object.assign(a,{round,x:0,y:0,vx:0,vy:0,wall:0})
 }
 // A short swept lens segment finds trunk edges and doorframes as well
 // as planar walls. All offsets are visual. World input stays untouched.
 const forward=new V(0,0,-1).applyQuaternion(camera.quaternion)
 const probe=camera.position.clone().addScaledVector(forward,.98)
 a.dist=cameraSweep(camera.position,probe).sub(camera.position).dot(forward)
 const wall=smooth((.89-a.dist)/.61)
 a.wall=mix(a.wall,wall,1-Math.exp(-dt*(wall>a.wall?21:13)))
 const local=player.vel.clone().applyAxisAngle(upAxis,-yaw)
 const tx=clamp(.58*swayX-.003*local.x,-.055,.055)
 const ty=clamp(.54*swayY+.0014*local.z,-.035,.035)
 // Damped second-order response. Fixed substeps preserve stability at 30 fps.
 for(let t=min(.09,dt);t>0;t-=1/120){
  const h=min(1/120,t)
  a.vx+=h*(682*(tx-a.x)-38*a.vx);a.x+=a.vx*h
  a.vy+=h*(682*(ty-a.y)-38*a.vy);a.y+=a.vy*h
 }
 const c=lensGait,weight=(1-.975*zoom)*(1-.84*inspectWeight)
 const idle=strideFrame('Idle',(now/3)%1),rush=strideFrame('Sprint',s.rush)
 const slide=strideFrame('Slide',s.slide?1-s.slide/paceConfig.slide:0)
 const spring=strideFrame('Spring',c.load),land=strideFrame('Landing',c.age*60/26)
 const cover=strideFrame('Cover',a.wall)
 const lean=strideFrame('Lean',abs(s.lean)),side=Math.sign(s.lean)
 const action=i=>weight*(rush[i]+slide[i]+k*(idle[i]+spring[i]+c.impact*land[i])+lean[i]*side+cover[i])
 const x=action(6)+a.x*weight*k,y=action(7)+a.y*weight*k,z=action(8)
 const pitch=action(9)+1.23*a.y*weight*k,pan=action(10)+1.31*a.x*weight*k,bank=action(11)
 function offset(o,gain){
  o.position.x+=x*gain;o.position.y+=y*gain;o.position.z+=z*gain
  o.rotation.x+=pitch*gain;o.rotation.y+=pan*gain;o.rotation.z+=bank*gain
 }
 const loose=1-ScopeGlass.power // with an eye to the scope the gun stays on the eye
 if(rig.visible)offset(rig,loose)
 if(viewRig.visible){
  offset(viewRig,(propIndex===1||gunHold[propIndex]&&!gunHold[propIndex].long?.51:.81)*loose)
  for(let {side,palm,arm} of viewHands)tether(arm,palm.getWorldPosition(new V()),new V(side*.381,-.428,-.03))
 }
 if(blade.visible){
  offset(blade,.34);offset(freeHand,.25)
  tether(foreSleeve,blade.localToWorld(rightCuff.clone()),new V(.44,-.45,-.041))
  tether(leftSleeve,freeHand.position,new V(-.42,-.441,-.033))
 }
 for(let {palm,arm,side} of fists){
  if(!palm.visible||exchange||clinch)continue
  offset(palm,.18)
  tether(arm,palm.position,new V(side*.321,-.43,-.047))
 }
}
