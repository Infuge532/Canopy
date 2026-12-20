const cloth=std(0x303a40,{map:wear,roughness:.91}),packCloth=std(0x353f42,{map:fabric}),trim=std(0x616761,{map:fabric}),smoked=std(0x192028,{metalness:.51,roughness:.21})
function dress(a){
const bone=n=>a.skin.getObjectByName('mixamorig'+n)
a.chest=bone('Spine2');a.helmet=group(a.root);a.harness=group(a.root)
let helmet=a.helmet,chest=a.harness
let index=actors.length-1;fieldHead(helmet,index)
for(let j of [-1,1]){
box(chest,cloth,.121*j,-.067,0,.092,.294,.304,.026)
box(chest,packCloth,.133*j,.031,0,.076,.116,.285,.025)
box(chest,trim,.128*j,.021,-.147,.067,.036,.01,.003)
box(chest,cloth,j*.188,-.182,.117,.105,.21,.104,.017)}
box(chest,cloth,0,-.066,.198,.36,.435,.17,.05)
box(chest,black,0,-.064,.275,.298,.357,.046,.018)
box(chest,packCloth,0,-.13,.307,.282,.191,.085,.028)
box(chest,packCloth,0,.03,.307,.275,.115,.065,.023)
for(let i=0;i<4;i++)box(chest,cloth,0,-.203+i*.044,.349,.244,.024,.011,.003)
for(let j of [-1,1])box(chest,graphite,j*.103,-.094,.351,.034,.298,.013,.003)
box(chest,trim,0,.03,.343,.14,.034,.008,.002)
box(chest,cloth,0,-.073,-.136,.334,.31,.098,.02)
for(let i=0;i<4;i++){
let x=-.127+i*.084
box(chest,black,x,-.144,-.194,.078,.155,.076,.01)
box(chest,packCloth,x,-.111,-.233,.079,.077,.022,.008)
box(chest,trim,x,-.143,-.242,.023,.035,.008,.002)}
a.joints=[-1,1].map(s=>{let prefix=s==1?'Right':'Left';return [bone(prefix+'Arm'),bone(prefix+'ForeArm'),bone(prefix+'Hand'),s]})
straps(a,index);a.raised=0;a.phase=index*2.31
}
function aimLimb(bone,next,dir){
let v=new V().subVectors(next.getWorldPosition(new V()),bone.getWorldPosition(new V())).normalize()
let q=bone.parent.getWorldQuaternion(new T.Quaternion()).invert()
bone.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(v.applyQuaternion(q),dir.clone().normalize().applyQuaternion(q)))
bone.updateMatrixWorld(true)}
function followPads(a){
let q=a.root.getWorldQuaternion(new T.Quaternion()).invert()
for(let {shoulder,upper,knee,lower} of a.guards){
for(let [pad,bone,next,t] of [[shoulder,upper,upper.children.find(b=>b.isBone),.31],[knee,lower,lower.children.find(b=>b.isBone),.067]]){
if(!next)continue
let p=bone.getWorldPosition(new V()),d=next.getWorldPosition(new V()).sub(p)
pad.position.copy(a.root.worldToLocal(p.addScaledVector(d,t)))
pad.quaternion.setFromUnitVectors(new V(0,-1,0),d.normalize().applyQuaternion(q))}}}
// Imported clips use a differently oriented crouch root. Cap *excess*
// inclination in world space, leaving normal gait and shoulder yaw intact.
// Work above the pelvis, so this cannot move a planted boot.
function fitTorso(a){
 function restore(bone,tip,limit){
 const axis=tip.getWorldPosition(new V()).sub(bone.getWorldPosition(new V())).normalize()
 const lift=new V(0,1,0)
 const bend=Math.acos(clamp(axis.y,-1,1))
 const extra=max(0,bend-limit)
 if(extra<.0005)return
 const delta=new T.Quaternion().setFromUnitVectors(axis,lift)
 delta.slerp(new T.Quaternion(),1-extra*extra/((extra+.055)*bend))
 const parent=bone.parent.getWorldQuaternion(new T.Quaternion())
 const local=parent.clone().invert().multiply(delta).multiply(parent)
 bone.quaternion.premultiply(local)
 bone.updateMatrixWorld(true)
 }
 restore(a.spine,a.neck,.24)
 if(a.crown)restore(a.neck,a.crown,.23)
}
function pose(a,dt){
fitTorso(a)
let contact=meleeFX?.held===a&&!takedown?meleeFX:null
let slack=0
if(contact){
let age=contact.age-(contact.lockAt??.18),back=withdrawal(contact)
let recoil=sin(PI*clamp(age/.235)),brace=smooth(age/.22)
let tension=contact.tension||0
let drag=tension*(1-smooth((back-.10)/.125))
slack=smooth(age/.175)
let side=contact.side||1
a.chest.rotateX(-.18*recoil+.067*brace+.096*drag)
a.chest.rotateZ(side*(.085*recoil+.053*brace+.041*drag))
a.head.rotateX(-.17*recoil+.18*brace)
a.head.rotateZ(-side*(.083*brace+.1*drag))
a.hips.position.y-=.036*brace+.039*drag+.064*smooth((back-.106)/.12)
knifeReaction(a,contact,recoil,brace,drag)
}
a.root.updateMatrixWorld(true)
const local=bone=>a.root.worldToLocal(bone.getWorldPosition(new V()))
let head=local(a.head),ch=local(a.chest)
a.helmet.position.copy(head).add(new V(0,.143,-.026))
a.harness.position.copy(ch)
let breathing=sin(now*2.58+a.phase)
a.harness.position.y+=.003*breathing
a.harness.rotation.y=.11+.043*sin(a.phase+now*2)
a.helmet.rotation.y=(a.target?.045:.29)*sin(a.phase+now*1.25)
a.helmet.rotation.x=-.043+.048*sin(now*1.76+a.phase)
a.raised=mix(a.raised,a.target?1:a.aimPose||0,1-Math.exp(-dt*(a.aimPose?13:7)))
let t=a.raised
a.prop.position.set(ch.x+.112,ch.y+.045+.106*t+.005*breathing,ch.z-.373)
a.prop.rotation.set(-.44*(1-t)+.016*t,-.09*(1-t),.022)
if(a.target){let target=eye(a.target),d=target.clone().sub(eye(a))
a.prop.rotation.x+=clamp(Math.atan2(d.y,hypot(d.x,d.z)),-.52,.52)*t}
else if(a.partner)a.prop.rotation.x+=clamp(a.lookPitch||0,-.9,.9)*mix(.45,1,t)
if(a.partner)partnerGun(a,dt)
if(slack){
// Let the carried prop drop away from the hands as the character recoils.
let fall=clamp((contact.age-.224)/.49)
a.prop.position.y=mix(a.prop.position.y-slack*(.28+.09*t),.067,fall*fall)
a.prop.position.x+=slack*.22+.105*fall
a.prop.position.z+=.108*slack
a.prop.rotation.x=mix(a.prop.rotation.x,-1.12,slack)*(1-smooth(fall))
a.prop.rotation.y+=.38*slack
a.prop.rotation.z=mix(a.prop.rotation.z,1.57,smooth(fall))}
if(contact?.kind==='counter')shoveRifle(a,contact)
a.prop.updateMatrixWorld(true)
for(let [arm,fore,hand,s] of a.joints){
let start=arm.getWorldPosition(new V()),end=a.prop.localToWorld(new V(s==1?.052:-.165,-.052,s==1?.105:.004))
if(slack){
let relaxed=a.root.localToWorld(new V(ch.x+s*.268,ch.y-.287,ch.z-.17))
end.lerp(relaxed,slack*(s===1?.62+.38*smooth((contact.age-.33)/.195):1))}
// Use the actual 32/21 cm links of the suit rather than an equal-length
// proxy. Direct the elbow out of the chest panel before the wrist settles.
let hinge=fore.getWorldPosition(new V()),wrist=hand.getWorldPosition(new V())
let pole=new V(1.58*s,-.53,-.11).applyQuaternion(a.root.quaternion)
let forward=new V(0,0,-1).applyQuaternion(a.root.quaternion)
const shoulderPlane=a.chest.getWorldPosition(new V())
const free=s<0?a.leftAway||0:0
if(free)end.lerp(reloadHand(a,ch),free)
let gap=end.clone().sub(shoulderPlane).dot(forward),front=.312-.15*free
if(gap<front)end.addScaledVector(forward,front-gap)
// Retain elbow flexion when shoulders swing back. A fully extended
// arm cuts through the jacket on the alternating support step.
if(s<0){
 const reach=end.clone().sub(start),distance=reach.length()
 const excess=max(0,distance-.401)
 if(excess>0)end.addScaledVector(reach,-excess*excess/((excess+.012)*distance))
 // Re-project after soft reach limiting, so a twisting shoulder cannot
 // pull the wrist back through the front plane of the vest.
 const clearance=end.clone().sub(shoulderPlane).dot(forward)
 if(clearance<front+.003)end.addScaledVector(forward,front+.003-clearance)
}
// A wounded soldier briefly presses the free hand on a torso wound.
if(s<0)clutchTarget(a,end)
let tip=hand.getWorldQuaternion(new T.Quaternion())
solveBodyChain(a,{thigh:arm,shin:fore,foot:hand},s===1?1:0,start,hinge,wrist,end,pole,tip)}
followPads(a)
}
