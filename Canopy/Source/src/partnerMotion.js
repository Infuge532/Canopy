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
function localGesture(){
 let item=typeof useFX!=='undefined'&&useFX
 return [pitch,stance,jump,carrying?1:0,item?visibleItems.indexOf(item.kind):-1,
  item?clamp(item.age/max(.01,item.duration)):0,weapon,traversal?.phase??-1,pickupTime/.52,
  rolling?.phase??-1,rolling?.heading.x??0,rolling?.heading.z??0]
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
 if(g.length>=12&&g[9]>=0&&g[9]<=1&&hypot(g[10],g[11])>.1){
  a.remoteRoll={phase:g[9],heading:new V(g[10],0,g[11]).normalize()}
 }
}
function applyPartnerPose(a,dt){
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
   end.lerp(new V(s*.253,.22+.405*(1-smooth(q/.35)),.7*smooth((q-.19)/.5)-.44),plant)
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
