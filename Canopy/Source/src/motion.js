// Joint positions start in the current animated pose. Length and brace
// constraints keep arms, legs and the trunk together during the fall.
const upAxis=new V(0,1,0)
let collapse=null,landing=0,stagger=0,lateral=0,cleared=false
function frameOf(top,hips,right,left){
let y=top.clone().sub(hips).normalize(),x=right.clone().sub(left).normalize()
let z=x.clone().cross(y).normalize();x.crossVectors(y,z).normalize()
return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
function startFall(a,source){
 if(a.fall)freeRagdoll(a.fall.sim)
 freeRagdoll(a.partial?.sim);a.partial=null
 const nodes={},limbs=[]
 a.root.updateMatrixWorld(true)
 const impulse=a.contactMotion;a.contactMotion=null
 const heading=impulse?.axis.clone()||a.root.position.clone().sub(source?.root.position||a.root.position)
 heading.y=0
 if(heading.lengthSq()<.001)heading.set(.61,0,.78).applyQuaternion(a.root.quaternion)
 heading.normalize()
 const close=!!a.closeContact
 a.closeContact=false
 for(let [u,v] of suitSegments){
  for(let key of [u,v])if(!nodes[key]){
   const bone=a.skin.getObjectByName('mixamorig'+key),p=bone.getWorldPosition(new V())
   const velocity=a.vel.clone().multiplyScalar(.56).addScaledVector(heading,close?.32:.66)
   if(key.endsWith('Foot'))velocity.multiplyScalar(.13)
   velocity.y=-.18
   nodes[key]={p,initial:p.clone(),old:p.clone().addScaledVector(velocity,-dollFixedDt),bone,r:bodyRadii[key]}
  }
  if(u!=='Hips'&&u!=='Neck')limbs.push([nodes[u],nodes[v]])
 }
 const basis=()=>frameOf(nodes.Neck.p,nodes.Hips.p,nodes.RightArm.p,nodes.LeftArm.p)
 const relative=basis().invert().multiply(a.root.quaternion)
 const localHip=a.root.worldToLocal(nodes.Hips.p.clone())
 a.fall={nodes,limbs,basis,relative,localHip,heading,impulse,close,time:0,body:Object.values(nodes),snapped:false}
 if(a.spark)a.spark.visible=false
 if(a.prop)a.prop.visible=false
 a.target=null;a.shadow.visible=false
}
function poseFall(a,dt){
 let f=a.fall
 if(!f||f.time>=3.9)return
 stepSuitSim(a,f,dt)
let hips=f.nodes.Hips.p
a.root.quaternion.copy(f.basis()).multiply(f.relative)
a.root.position.copy(hips).sub(f.localHip.clone().applyQuaternion(a.root.quaternion))
a.root.updateMatrixWorld(true)
for(let [u,v] of f.limbs)aimLimb(u.bone,v.bone,v.p.clone().sub(u.p))
if(!a.broken)aimLimb(f.nodes.Neck.bone,f.nodes.HeadTop_End.bone,f.nodes.HeadTop_End.p.clone().sub(f.nodes.Neck.p))
if(a.load)followPads(a);else fittedGear(a)
if(f.time>.42&&!f.landed&&(f.snapped||hips.y-solidY(hips.x,hips.z)<.27)){
 f.landed=true;impactPuff(hips,4);roomSound(hips,'sit')
 if(!a.player&&!a.partner)wetSurface(hips.clone().lerp(f.nodes.Neck.p,.65),a.broken?.54:.405)
}
}
function firstPersonFall(){
 // Keep network coordinates available to a reviving teammate. Simulate
 // the downed player's camera on a separate set of the same joint samples.
 const proxy={root:player.root,vel:player.vel,skin:player.skin,shadow:{},contactMotion:player.contactMotion}
 freeRagdoll(player.partial?.sim);player.partial=null;player.contactMotion=null
 startFall(proxy,null)
 player.recovery=proxy.fall
$('pullCue').hidden=true;meleeFX=null;sanitize();player.root.visible=false;player.shadow.visible=false
collapse={time:0,from:camera.position.clone(),look:pitch,roll:choose([-1,1]),heading:yaw}
setText('downText','DOWN');$('down').hidden=false
$('hud').hidden=true;overlay.visible=false;noise(212,.29,.5)}
function updateFall(dt){
let a=collapse;a.time+=dt;let t=a.time
if(player.recovery&&player.recovery.time<3.9)stepSuitSim(player,player.recovery,dt)
let p=a.from,k=smooth((t-.07)/.98)
let x=p.x+cos(a.heading)*a.roll*.49*k,z=p.z-sin(a.heading)*a.roll*.49*k
let floor=max(.18,stairY(x,z,player.root.position.y)+.36)
camera.position.set(x,mix(p.y,floor,k)+.063*sin(t*22)*max(0,1-abs(t-1.19)*4),z)
if(player.recovery){
 let eye=player.recovery.nodes.Neck.p
 camera.position.lerp(new V(eye.x,eye.y+.118,eye.z),smooth(t/.18))
}
camera.position.copy(cameraSweep(p,camera.position))
let up=mix(a.look,.149,k)-.41*sin(k*PI),face=a.heading+.24*k,lean=a.roll*k*1.22
if(a.killer?.root.visible){
 // Knifed by another player: go down looking at them.
 const q=a.killer.chest.getWorldPosition(new V()).sub(camera.position),turn=Math.atan2(-q.x,-q.z)-face,w=smooth(t/.4)
 face+=Math.atan2(sin(turn),cos(turn))*w;up=mix(up,clamp(Math.atan2(q.y,hypot(q.x,q.z)),-.6,1.1),w);lean*=1-.55*w
}
camera.rotation.set(up,face,lean,'YXZ')
camera.fov=mix(camera.fov,82,dt*4);camera.updateProjectionMatrix()
if(t>.95&&!a.landed){a.landed=true;noise(174,.62,.41);foot(floor<.23);impactPuff(new V(x,floor+.03,z),5)
if(floor<.23)splash(x,z,1.52)}
$('dmg').style.opacity=.45+.34*clamp(t/4)+.11*sin(t*7)
$('downBar').style.transform='scaleX('+clamp(1-t/5)+')'
$('blackout').style.opacity=.87*smooth((t-1.9)/3.1)
if(t>=5){$('down').hidden=true;$('blackout').style.opacity=.33;showMenu('lost')}}
function impactMotion(a,from,point,amount){
let dir=from?from.root.position.clone().sub(a.root.position):new V(0,0,1)
// With forty rifles firing, only a player's hits and final hits get the
// physics reaction. The rest use the shared flinch.
if(!Ambush.active||a.player||from?.player||a.hp<=0)reactRagdoll(a,dir,point,amount)
if(a.player){stagger=1;lateral=clamp(dir.normalize().dot(new V(cos(yaw),0,-sin(yaw))),-1,1)}
else{
 let side=new V(cos(a.root.rotation.y),0,-sin(a.root.rotation.y))
 a.reaction=.34;a.flinch=dir.lengthSq()>.01?(dir.dot(side)<0?1:-1):choose([-1,1])
 a.vel.multiplyScalar(a.hp?.44:.86)
}
}
const steam=[],flareLamp=new T.PointLight(0xffb264,0,3.6,1.8)
scene.add(flareLamp)
function report(){
let at=new V(.18*(1-zoom),-.12,-1.17).applyQuaternion(camera.quaternion).add(camera.position)
flareLamp.position.copy(at);flareLamp.intensity=6
for(let i=0;i<4;i++){
let m=new T.SpriteMaterial({map:glow,color:0xb1b6ae,transparent:true,depthWrite:false,opacity:.17})
let s=new T.Sprite(m);scene.add(s);s.position.copy(at)
steam.push({s,time:0,v:new V(rand(-.15,.15),rand(.26,.57),rand(-.12,.12)).addScaledVector(forward(),rand(.4,1.35))})}}
function updateSteam(dt){
flareLamp.intensity*=Math.exp(-dt*67)
for(let i=steam.length-1;i>=0;i--){
let b=steam[i];b.time+=dt;b.s.position.addScaledVector(b.v,dt)
b.s.scale.setScalar(.17+b.time*.55);b.s.material.opacity=.12*max(0,1-b.time/.73)
if(b.time>.74){scene.remove(b.s);b.s.material.dispose();steam.splice(i,1)}}}
