// Interpolate the latest two room samples over one send interval. Damping
// at the end of each packet alone caused visible stops every 75 ms.
function queueMotion(a,r){
 let p=a.root.position,goal=new V(r[0],r[1],r[2]),clock=performance.now()
 let snap=!a.replica||a.replica[5]!==r[5]||p.distanceToSquared(goal)>6
 let span=clamp((clock-(a.sample?.clock??clock-75))*.001,.05,.13)
 if(snap){p.copy(goal);a.root.rotation.y=r[3];a.vel.set(0,0,0);a.headFilter=null}
 let turn=r[3]-a.root.rotation.y
 a.sample={clock,span,age:0,origin:p.clone(),goal,yaw:a.root.rotation.y,turn:Math.atan2(sin(turn),cos(turn))}
}
function interpolateMotion(a,dt){
 let s=a.sample
 if(!s)return
 s.age+=dt
 let u=clamp(s.age/s.span),pos=a.root.position
 let delta=s.goal.clone().sub(s.origin);delta.y=0
 a.vel.lerp(delta.multiplyScalar(1/s.span),1-Math.exp(-dt*14))
 pos.lerpVectors(s.origin,s.goal,u)
 a.root.rotation.y=s.yaw+s.turn*u
}
const visibleItems=['fruit','can','water','meal','aid','armor','chart','ration',...craftKinds]
// 0 with no knife in the hand, otherwise 1 plus how far the stab is extended.
function knifeOut(){
 if(weapon!==1||unarmed||carrying||restingAt||useFX||player.hp<=0)return 0
 const fx=meleeFX
 return 1+(fx?smooth((fx.age-.055)/.175)*(1-smooth(withdrawal(fx)/.32)):0)
}
function localGesture(){
 let item=typeof useFX!=='undefined'&&useFX
 return [pitch,stance,jump,carrying?1:0,item?visibleItems.indexOf(item.kind):-1,
  item?clamp(item.age/max(.01,item.duration)):0,weapon,traversal?.phase??-1,pickupTime/.52,
  rolling?.phase??-1,rolling?.heading.x??0,rolling?.heading.z??0,
  weapon===2&&!reload?clamp(zoom):0,knifeOut(),stride.slide>0&&!jump?1:0,Mantle.ledge(),BatteringRam.pose()]
}
function readGesture(a,g){
 if(!Array.isArray(g)||g.length<7||!g.every(Number.isFinite))return
 a.lookPitch=clamp(g[0],-1.2,1.2)
 a.lowPose=clamp((1-g[1])/.32)
 a.airPose=clamp(g[2]*6)
 a.lifting=g[3]===1
 a.using=visibleItems[g[4]]||null
 a.usePhase=clamp(g[5])
 a.stowed=g[6]!==2
 a.picking=clamp(g[8]||0)
 a.remoteVault=g[7]>=0?clamp(g[7]):null
 a.remoteRoll=null
 a.aimPose=clamp(g[12]||0);a.knifePose=clamp(g[13]||0,0,2);a.sliding=g[14]===1;a.vaultLedge=a.remoteVault===null||a.remoteVault===undefined?null:g.length>15?clamp(g[15],-1,2.4):null
 a.ramPose=clamp(g[16]||0,0,2)
 if(g.length>=12&&g[9]>=0&&g[9]<=1&&hypot(g[10],g[11])>.1){
  a.remoteRoll={phase:g[9],heading:new V(g[10],0,g[11]).normalize()}
 }
}
// ---- The gun in another player's hands -------------------------------------
const gunReloads=['mag','mag','mag','bolt','wheel','shells','break','mag','belt','mag','mag','mag','mag','bolt','mag','mag',
 'mag','mag','mag','mag','mag','mag','mag','mag','mag','shells','shells','shells','mag','bolt','mag','mag','mag','mag','mag','break',
 'mag','break','mag','bolt','mag','mag','belt','mag','shells','mag','belt','shells','bolt','break']
const span=(t,a,b)=>smooth((t-a)/(b-a))
// [down, muzzle up, roll, how far the left hand has left the gun, hand on the
// gun (x y z), hand at the pouch 0..1] for progress t of a reload.
function reloadShape(kind,t){
 const w=span(t,0,.12)*(1-span(t,.86,1))
 if(kind==='shells'){const n=(t*4)%1,load=t>.06&&t<.88?1:0;return [.05*w,.2*w,.75*w,load,[0,-.09,-.02],load*(1-span(n,.1,.45)+span(n,.62,.95))]}
 if(kind==='break')return [.1*w,-.75*span(t,.08,.22)*(1-span(t,.72,.82)),.2*w,w,[0,.04,.02],span(t,.2,.36)*(1-span(t,.46,.62))]
 if(kind==='wheel'){const tip=span(t,.1,.22)*(1-span(t,.3,.42));return [.06*w,.75*tip-.35*w*(1-tip),.5*w,w,[-.05,-.01,-.02],span(t,.26,.42)*(1-span(t,.54,.68))]}
 if(kind==='belt')return [.14*w,.1*w,.28*w,w,[0,mix(-.14,.09,span(t,.62,.74)),-.04],span(t,.2,.36)*(1-span(t,.5,.62))]
 const bolt=kind==='bolt'?span(t,.7,.78)*(1-span(t,.86,.95)):0
 return [.05*w,.26*w,(kind==='bolt'?.32:.5)*w,w,[-.02,mix(-.17,.03,bolt),-.04+.1*bolt],span(t,.24,.4)*(1-span(t,.5,.64))]
}
// Runs before the arms are fitted, so both hands stay with the gun.
function partnerGun(a,dt){
 const goal=a.reloadPose||0,was=a.reloadShown||0
 // Between two messages the reload runs on by itself.
 a.reloadShown=goal?abs(goal-was)>.25?goal:mix(was,goal,1-Math.exp(-dt*18)):0
 a.swapTime=max(0,(a.swapTime||0)-dt)
 const m=a.prop,q=sin(PI*clamp(a.swapTime/.44)),low=max(a.lowPose||0,a.prone||0)
 a.sprintPose=mix(a.sprintPose||0,smooth(((a.strideSpeed||0)-5.2)/.7)*(1-(a.aimPose||0))*(1-low)*(goal?0:1),1-Math.exp(-dt*10))
 const s=a.sprintPose
 m.position.y-=.3*q+.03*s;m.position.z+=.07*q;m.rotation.x-=.95*q+.42*s;m.rotation.y+=.95*s;m.rotation.z+=.2*s
 a.leftAway=0
 if(!a.reloadShown||a.stowed)return
 const [down,up,roll,away,hand,pouch]=reloadShape(gunReloads[a.shownGun??a.viewIndex??0]||'mag',a.reloadShown)
 m.position.y-=down;m.rotation.x+=up;m.rotation.z+=roll
 a.leftAway=away;a.leftHand=hand;a.leftPouch=pouch
}
// Where the left hand is while it works the reload, in world space.
function reloadHand(a,ch){
 const at=a.prop.localToWorld(new V(...a.leftHand))
 return at.lerp(a.root.localToWorld(new V(ch.x-.2,ch.y-.36,ch.z-.2)),a.leftPouch)
}
// Down on one hip, leaning back, the leading leg out straight.
function slideBody(a,dt){
 const q=a.slidePose=mix(a.slidePose||0,a.sliding?1:0,1-Math.exp(-dt*17))
 if(q<.01||a.fall)return
 a.hips.position.y=mix(a.hips.position.y,.3,q);a.root.updateMatrixWorld(true)
 const right=new V(1,0,0).applyQuaternion(a.root.quaternion),at=(x,y,z)=>a.root.localToWorld(new V(x,y,z))
 bendBone(a.hips,right,.5*q);bendBone(a.spine,right,-.1*q);bendBone(a.neck,right,-.22*q);a.root.updateMatrixWorld(true)
 poseLeg(a,1,at(.13,.13,-.98),upAxis.clone().addScaledVector(right,.2),q)
 poseLeg(a,0,at(-.16,.12,-.3),right.clone().multiplyScalar(-1).addScaledVector(upAxis,.8),q)
}
function hideKnife(a){if(a.killKnife)a.killKnife.visible=false;a.knifePose=a.stab=0;a.ramPose=0;if(a.ramModel)a.ramModel.visible=false}
// The knife in the right fist, and the thrust the other player is making.
function partnerKnife(a,dt){
 const out=a.knifePose>=1&&!a.remoteRoll&&!a.lifting&&!a.carrySupports&&!a.using&&a.remoteVault==null&&!(a.picking>0)
 if(!out){if(a.knifeSeen){a.knifeSeen=false;a.killKnife.visible=false}return}
 const q=a.stab=mix(a.stab||0,a.knifePose-1,1-Math.exp(-dt*34))
 const turn=a.root.quaternion,f=new V(0,0,-1).applyQuaternion(turn),r=new V(1,0,0).applyQuaternion(turn)
 // The shoulder drives the arm: the chest twists and leans into the thrust.
 bendBone(a.spine,r,-.1*q);bendBone(a.chest,upAxis,.1-.02*q+.36*q);bendBone(a.chest,r,-.16*q)
 a.root.updateMatrixWorld(true)
 const c=a.chest.getWorldPosition(new V()),at=(x,y,z)=>c.clone().addScaledVector(r,x).addScaledVector(upAxis,y).addScaledVector(f,z)
 const aim=.55*(a.lookPitch||0)
 poseArm(a,1,at(mix(.23,.07,q),mix(-.17,.03+aim*.5,q),mix(.31,.64,q)),r.clone().multiplyScalar(.8).addScaledVector(upAxis,-.7),1)
 poseArm(a,0,at(mix(-.17,-.24,q),mix(-.1,-.2,q),mix(.33,.2,q)),r.clone().multiplyScalar(-.8).addScaledVector(upAxis,-.7),1)
 followPads(a)
 placeKnife(a,f.clone().addScaledVector(upAxis,mix(.5,aim,q)).addScaledVector(r,-.12),upAxis.clone())
 a.knifeSeen=true
}
function applyPartnerPose(a,dt){
 partnerReach(a,dt)
 partnerKnife(a,dt)
 BatteringRam.partner(a,dt)
}
function partnerReach(a,dt){
 if(a.remoteRoll&&!a.lifting&&!a.carrySupports){
  a.prop.visible=false
  if(a.heldKit)a.heldKit.visible=false
  rollBody(a,a.remoteRoll.phase,a.remoteRoll.heading)
  return
 }
 let t=a.usePhase||0,drink=['water','can','fruit','meal','ration','coffee'].includes(a.using)
 let activity=a.using?smooth(t/.3)*smooth((1-t)/.27):0
 let k=1-Math.exp(-dt*16)
 a.handRaise=mix(a.handRaise||0,activity,k)
 a.headPitch=mix(a.headPitch||0,(a.lookPitch||0)*.46+(drink?.15:-.31)*activity,k)
 a.head.rotateX(a.headPitch)
 let pick=a.picking||0
 let reach=smooth((1-pick)/.32)*smooth(pick/.43)
 let active=a.lifting||a.carrySupports||a.using||a.stowed||a.remoteVault!=null||pick>0
 a.prop.visible=!active
 if(a.heldKit)a.heldKit.visible=false
 if(!active)return
 let local=b=>a.root.worldToLocal(b.getWorldPosition(new V()))
 let h=local(a.head),ch=local(a.chest)
 for(let [arm,fore,hand,s] of a.joints){
  let start=local(arm),end=new V(ch.x+s*.25,ch.y-.38,ch.z-.115)
  if(a.carrySupports)end.copy(a.carrySupports[s>0?1:0])
  else if(a.remoteVault!=null){
   let q=a.remoteVault-(s>0?.04:0)
   let plant=smooth((q-.04)/.19)*(1-smooth((q-.52)/.26))
   // Hands go to the edge itself: overhead for a pull-up, then past the hips.
   const y=a.vaultLedge==null?.22+.405*(1-smooth(q/.35)):clamp(a.vaultLedge+.04,.12,2.05)
   end.lerp(new V(s*.253,y,.7*smooth((q-.19)/.5)-.44),plant)
  }else if(pick>0&&s<0)end.lerp(new V(-.105,ch.y-.33,-.59),reach)
  else if(a.lifting)end.set(ch.x+s*.25,ch.y-.17,ch.z-.34)
  else if(a.using){
   end.z-=.14
   if(s===1||!drink)end.lerp(drink?new V(h.x+.045,h.y+.045,h.z-.17):new V(ch.x+s*.08,ch.y-.09,ch.z-.3),a.handRaise)
  }
  let delta=end.clone().sub(start),dir=delta.clone().normalize()
  let upper=fore.position.length(),lower=hand.position.length()
  let len=clamp(delta.length(),.1,upper+lower-.002)
  let bend=new V(s*.5,-1,.32)
  bend.addScaledVector(dir,-dir.dot(bend)).normalize()
  let along=(upper*upper-lower*lower+len*len)/(2*len)
  let elbow=start.clone().addScaledVector(dir,along).addScaledVector(bend,sqrt(max(.0001,upper*upper-along*along)))
  aimLimb(arm,fore,elbow.sub(start).applyQuaternion(a.root.quaternion))
  aimLimb(fore,hand,a.root.localToWorld(end).sub(fore.getWorldPosition(new V())))
 }
 if(a.using){
  let source=gear.find(g=>g.kind===a.using)
  if(source){
   a.kitModels??={}
   let kit=a.heldKit=a.kitModels[a.using]??=source.g.clone()
   if(!kit.parent)a.root.add(kit)
   kit.visible=true
   kit.scale.setScalar(.65)
   kit.position.copy(local(a.hand)).add(new V(-.025,.018,-.048))
   kit.rotation.x=drink?a.handRaise*1.13:0
  }
 }
}
