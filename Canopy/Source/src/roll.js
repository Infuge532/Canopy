// Grounded evasion uses the same floor height and door/obstacle checks as
// walking and vaulting. A clear path at takeoff is rechecked as actors move.
let rolling=null,rollCooldown=0,crouchLatch=false
function crouching(){return prefs.toggleCrouch?crouchLatch:keys.has('ControlLeft')}
function resetRoll(){rolling=null;rollCooldown=0;crouchLatch=false}
function rollStep(p,heading,step){
 const x=p.x+heading.x*step,z=p.z+heading.z*step,y=stairY(x,z,p.y)
 if(!Number.isFinite(y)||abs(y-p.y)>.195||y<-.09)return false
 if(!travelClear(x,y,z,1.67,true))return false
 if(basin?.duo&&basinPeer.hp>0&&hypot(x-basinPeer.root.position.x,z-basinPeer.root.position.z)<.66)return false
 p.set(x,y,z)
 return true
}
function startRoll(){
 if(state!=='play'||rolling||rollCooldown||restingAt||traversal||jump>0||carrying||cutting||meleeFX||useFX||collapse||player.hp<=0||basin?.paused||reload||pickupTime>0||swap>.025||shoot||fireWait>0)return false
 const key=k=>Number(keys.has(k))
 const heading=new V(key('KeyD')-key('KeyA'),0,key('KeyS')-key('KeyW'))
 if(!heading.lengthSq())heading.z=-1
 heading.normalize().applyAxisAngle(upAxis,yaw)
 const test=player.root.position.clone()
 let steps=0
 while(steps<52&&rollStep(test,heading,.055))steps++
 // Reserve shoulder clearance for the last part of the recovery.
 if(steps<31){toast('Not enough room to roll');return false}
 const reach=(steps-5)*.055
 rolling={heading,age:0,phase:0,reach,moved:0,duration:.6,initialStance:stance}
 player.vel.set(0,0,0);shoot=aim=false;inspection=0;landing=0
 noise(540,.108,.164)
 return true
}
function rollTuck(t){return strideFrame('Roll',t)[6]}
function advanceRoll(dt){
 const r=rolling,p=player.root.position
 const t=r.phase=clamp((r.age+=dt)/r.duration)
 const target=r.reach*smooth((t-.039)/.918)
 while(!r.blocked&&target>r.moved+.00001){
  let step=min(.055,target-r.moved)
  if(!rollStep(p,r.heading,step)){r.blocked=true;break}
  r.moved+=step
 }
 player.vel.set(0,0,0)
 stance=mix(mix(r.initialStance,crouching()?.68:1,t),.45,rollTuck(t))
 if(!r.planted&&t>.245){r.planted=true;noise(322,.153,.23);if(p.y<.062)splash(p.x,p.z,.87)}
 if(!r.landed&&t>.735){r.landed=true;stepSound(p);step=1.3}
 if(t===1){rolling=null;rollCooldown=.38}
}
// The pose runs after the gait mixer and moves only bones restored by
// fieldMotion. Scene position stays upright for collision and network sync.
function rollBody(a,t,heading){
 const tuck=rollTuck(t)
 if(tuck<.001)return
 const {root,hips}=a
 root.updateMatrixWorld(true)
 const side=new V(-heading.z,0,heading.x)
 const turn=new T.Quaternion().setFromAxisAngle(side,strideFrame('Roll',t)[3])
 // A shoulder lead keeps the body's weight off its central axis.
 const spin=turn.clone().multiply(new T.Quaternion().setFromAxisAngle(heading,tuck*.32))
 const frame=hips.parent.getWorldQuaternion(new T.Quaternion())
 hips.quaternion.premultiply(frame.clone().invert().multiply(spin).multiply(frame))
 a.chest.rotateX(-.52*tuck);a.head.rotateX(-.38*tuck)
 root.updateMatrixWorld(true)
 const center=hips.getWorldPosition(new V())
 const point=(x,y,z)=>new V().addScaledVector(side,x).addScaledVector(upAxis,y).addScaledVector(heading,z).applyQuaternion(spin)
 function fold(thigh,shin,foot,index,goal,pole){
  let joint=thigh.getWorldPosition(new V()),knee=shin.getWorldPosition(new V()),end=foot.getWorldPosition(new V())
  let bend=knee.clone().sub(joint).normalize().lerp(pole,tuck)
  let tip=end.clone().lerp(goal.add(center),tuck)
  solveBodyChain(a,{thigh,shin,foot},index,joint,knee,end,tip,bend,foot.getWorldQuaternion(new T.Quaternion()))
 }
 for(let [i,leg] of a.legs.entries()){
  let s=i?1:-1
  leg.lock=null
  fold(leg.thigh,leg.shin,leg.foot,i,point(s*.155,-.281+s*.051,-.064+s*.067),point(s*.16,.23,1))
 }
 for(let [arm,fore,hand,s] of a.joints){
  fold(arm,fore,hand,s>0?1:0,point(s*.138,.51,.27),point(s*.77,-.58,.26))
 }
 root.updateMatrixWorld(true)
 // Fit boots, back, and shoulders to the contact plane at each phase.
 let bottom=center.y-.17
 const include=(bone,r)=>{bottom=min(bottom,bone.matrixWorld.elements[13]-r)}
 include(a.head,.226);include(a.chest,.207)
 for(let leg of a.legs){include(leg.foot,.117);include(leg.shin,.113)}
 for(let [arm,fore,hand] of a.joints){include(arm,.114);include(fore,.092);include(hand,.073)}
 center.y+=(root.position.y-bottom)*tuck
 hips.position.copy(hips.parent.worldToLocal(center))
 root.updateMatrixWorld(true)
 if(a.prop){
  const local=bone=>root.worldToLocal(bone.getWorldPosition(new V()))
  const basis=root.getWorldQuaternion(new T.Quaternion())
  const q=basis.clone().invert().multiply(spin).multiply(basis)
  a.prop.visible=false
  a.harness.position.copy(local(a.chest));a.harness.quaternion.premultiply(q)
  a.helmet.position.copy(local(a.head)).add(new V(0,.14,-.026).applyQuaternion(q))
  a.helmet.quaternion.premultiply(q)
  followPads(a)
 }
}
function rollCamera(){
 const {phase:t,heading}=rolling,k=prefs.motion
 const art=strideFrame('Roll',t),lateral=heading.x*cos(yaw)-heading.z*sin(yaw)
 const side=new V(-heading.z,0,heading.x),sign=lateral<-.08?-1:1
 // A complete tumble ends at the same quaternion as its start. Partial
 // comfort presets use the separate bank curve to avoid a horizon jump.
 camera.position.addScaledVector(side,art[0]*k*sign).addScaledVector(heading,art[2]*k)
 camera.position.y+=art[1]*k
 if(k>=.99)camera.rotateOnWorldAxis(side,art[3])
 else camera.rotation.x-=art[6]*.41*k
 camera.rotateZ(art[5]*sign*k)
 camera.fov+=art[6]*4*k
}
function rollHands(){
 const t=rolling.phase
 stowHands(smooth(t/.142)*(1-smooth((t-.84)/.16)))
 for(let {palm,arm,side} of braceHands){
  let u=t-.026*side
  const art=strideFrame('Roll',u)
  const appear=clamp(art[9])
  if(appear<.001)continue
  const tuck=clamp(art[8])
  palm.position.set(side*(.204-.106*tuck),-.52+appear*(.373+.036*tuck),-.401+.083*tuck)
  palm.rotation.set(-1.38+.63*tuck,side*(.224+.83*tuck),side*(.13+.31*tuck),'YXZ')
  let weights=palm.children[0].morphTargetInfluences
  weights[0]=.16+.39*tuck;weights[1]=.072;weights[2]=.72-.56*tuck
  palm.visible=arm.visible=true
  tether(arm,palm.position,new V(side*.38,-.487,-.064))
 }
}

// Blender-authored hip and extremity guides retarget to the live suit.
// A prone gait offsets the two sides half a cycle apart. World contacts
// are sampled from the same support surfaces used by normal walking.
function applyProneBody(a,factor){
 if(factor<.0001||a.fall||a.remoteRoll||a.player&&(rolling||restingAt||traversal))return
 const pose=strideFrame('Prone',factor),{root,hips}=a
 const phase=((a.player?walk:now*1.73)/TAU+1)%1
 const crawl=clamp(a.vel.length()/.74)*smooth((factor-.66)/.34)
 const accent=strideFrame('Crawl',phase)
 const world=(x,y,z)=>root.localToWorld(new V(x,y,z))
 const support=(x,y,z)=>{
  const target=world(x,y,z)
  const deck=stairY(target.x,target.z,root.position.y)
  target.y+=clamp(deck-root.position.y,-.105,.124)
  return target
 }
 const guide=world(pose[0]+accent[0]*crawl,pose[1]+accent[1]*crawl,pose[2]+accent[2]*crawl)
 const weight=smooth(factor*3.7)
 const q=new T.Quaternion()
 const align=(bone,tip,heading,strength)=>{
  const axis=tip.getWorldPosition(new V()).sub(bone.getWorldPosition(new V())).normalize()
  const rot=q.setFromUnitVectors(axis,heading.normalize()).slerp(new T.Quaternion(),1-strength)
  const ref=bone.parent.getWorldQuaternion(new T.Quaternion())
  bone.quaternion.premultiply(ref.clone().invert().multiply(rot).multiply(ref))
  bone.updateMatrixWorld(true)
 }
 root.updateMatrixWorld(true)
 hips.position.lerp(hips.parent.worldToLocal(guide),weight)
 const heading=new V(0,1,0).applyEuler(new T.Euler(pose[3],pose[4]+accent[4]*crawl,pose[5]+accent[5]*crawl,'YXZ'))
 align(hips,a.neck,heading.applyQuaternion(root.quaternion),weight)
 if(a.crown)align(a.neck,a.crown,new V(0,.91,-.44).applyQuaternion(root.quaternion),smooth((factor-.3)/.7))
 function chain(start,mid,end,index,goal,pole,tip){
  const base=start.getWorldPosition(new V()),bend=mid.getWorldPosition(new V()),actual=end.getWorldPosition(new V())
  const ref=bend.clone().sub(base).normalize().lerp(pole.applyQuaternion(root.quaternion),weight)
  solveBodyChain(a,{thigh:start,shin:mid,foot:end},index,base,bend,actual,actual.clone().lerp(goal,weight),ref,tip)
 }
 for(let [i,leg] of a.legs.entries()){
  const sign=i?1:-1,b=strideFrame('Crawl',(phase+i*.5)%1)
  const end=support(sign*(pose[6]+b[6]*crawl),pose[7]+b[7]*crawl,pose[8]+b[8]*crawl)
  const tip=leg.foot.getWorldQuaternion(new T.Quaternion())
  chain(leg.thigh,leg.shin,leg.foot,i,end,new V(sign*pose[12],pose[13],pose[14]),tip)
  leg.lock=null
 }
 if(a.prop){
  for(let [arm,fore,hand,sign] of a.joints){
   const b=strideFrame('Crawl',(phase+(sign>0?.5:0))%1)
   const end=support(sign*pose[9],pose[10]+b[10]*crawl,pose[11]+b[11]*crawl)
   chain(arm,fore,hand,sign>0?1:0,end,new V(sign*pose[15],pose[16],pose[17]),hand.getWorldQuaternion(new T.Quaternion()))
  }
  a.prop.position.lerp(new V(.08,.204,-.485),weight)
  fittedGear(a)
 }
 root.updateMatrixWorld(true)
}
