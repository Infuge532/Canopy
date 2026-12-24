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
 // Where the last round went in decides how the body comes down (Ragdoll.js).
 const last=a.bleed?.zoneAt>elapsed-1.2?a.bleed.zone:null,start=impulse?.start||''
 const manner=close||a.villager?null:a.fellTo||last||(start==='Neck'?'head':/Leg/.test(start)?'leg':/Arm/.test(start)?'arm':'torso');a.fellTo=null
 a.fall={manner,nodes,limbs,basis,relative,localHip,heading,impulse,close,time:0,body:Object.values(nodes),snapped:false}
 if(a.spark)a.spark.visible=false
 if(a.prop)a.prop.visible=false
 a.target=null;a.shadow.visible=false
}
function poseFall(a,dt){
 let f=a.fall
 if(!f||f.time>=3.9)return
 stepSuitSim(a,f,dt);WallBlood.lean(a,f)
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
function firstPersonFall(body=player,source=null){
 freeRagdoll(player.partial?.sim);player.partial=null;player.contactMotion=null;player.recovery=null
$('pullCue').hidden=true;meleeFX=null;sanitize();player.root.visible=false;player.shadow.visible=false
collapse={time:0,from:camera.position.clone(),look:pitch,roll:choose([-1,1]),heading:yaw}
setText('downText','Down');$('down').hidden=false
$('hud').hidden=true;overlay.visible=false
DeathView.begin(body,source)}
function updateFall(dt){
 const a=collapse;a.time+=dt
 if(basin?.pvp&&Match.watch(dt))return
 // A checkpoint saved while down opens on its menu, with the eyes open.
 if(!DeathView.view){
  const x=a.from.x,z=a.from.z
  camera.position.copy(cameraSweep(a.from,new V(x,max(.18,stairY(x,z,player.root.position.y)+.36),z)));camera.rotation.set(.149,a.heading+.24,a.roll*1.22,'YXZ');camera.updateProjectionMatrix()
  return
 }
 DeathView.step(dt)
 $('downBar').style.transform='scaleX('+clamp(1-DeathView.t/DeathView.length())+')'
 // PvP respawns and survival runs end on their own clocks.
 if(DeathView.over()&&!basin){$('down').hidden=true;DeathView.toMenu();showMenu('lost')}
}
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
// Spent puffs wait here, hidden, for the next shot.
const gunSmoke=[]
function retireSteam(s){if(s.userData.gunSmoke&&gunSmoke.length<64){s.visible=false;gunSmoke.push(s)}else{scene.remove(s);s.material.dispose()}}
function report(){
let at=new V(.18*(1-zoom),-.12,-1.17).applyQuaternion(camera.quaternion).add(camera.position)
flareLamp.position.copy(at);flareLamp.intensity=6
for(let i=0;i<4;i++){
let s=gunSmoke.pop()
if(s)s.visible=true
else{s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xb1b6ae,transparent:true,depthWrite:false}));s.userData.gunSmoke=true;scene.add(s)}
s.material.opacity=.12*(1-.65*zoom)
s.position.copy(at);s.scale.setScalar(.17) // or it fills the view for one frame
steam.push({s,time:0,v:new V(rand(-.15,.15),rand(.26,.57),rand(-.12,.12)).addScaledVector(forward(),rand(.4,1.35))})}}
function updateSteam(dt){
flareLamp.intensity*=Math.exp(-dt*67)
for(let i=steam.length-1;i>=0;i--){
let b=steam[i];b.time+=dt;b.s.position.addScaledVector(b.v,dt)
b.s.scale.setScalar(.17+b.time*.55);b.s.material.opacity=.12*(1-.65*zoom)*max(0,1-b.time/.73)
if(b.time>.74){retireSteam(b.s);steam.splice(i,1)}}}
