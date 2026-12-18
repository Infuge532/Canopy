// Residents use the soldiers' body. The resident skeleton has the same limbs,
// so once its own clips are bound the joints take the suit's names. From then
// on the shared wound, blood, burn, dismemberment, ragdoll, carry, knife and
// save code runs on a resident exactly as it does on a soldier.
const residentJoints={Pelvis:'Hips',Chest:'Spine2',Neck:'Neck',Head:'Head'}
for(const [tag,side] of [['L','Right'],['R','Left']]) // L sits on negative X, the suit's right
 Object.assign(residentJoints,{['Arm'+tag]:side+'Arm',['Elbow'+tag]:side+'ForeArm',['Hand'+tag]:side+'Hand',
  ['Thigh'+tag]:side+'UpLeg',['Shin'+tag]:side+'Leg',['Foot'+tag]:side+'Foot'})
// Body ids and network messages number residents after every possible soldier.
const residentBase=900
const bodyIndex=a=>a?.villager?residentBase+(a.slot??a.id):actors.indexOf(a)
const bodyActor=i=>i>=residentBase+villagers.length?hermits[i-residentBase-villagers.length]:i>=residentBase?villagers[i-residentBase]:actors[i]
const bodyId=a=>'body'+bodyIndex(a)+'/'+(a.generation||0)
const everybody=()=>[...actors,...villagers,...hermits]
// The way a resident faces when its front (-Z) points along dx, dz.
const faceAlong=(dx,dz)=>Math.atan2(-dx,-dz)

function equipResident(r){
 const b=r.bones,body=r.suit.body
 const crown=new T.Bone();crown.name='mixamorigHeadTop_End'
 crown.position.copy(b.Head.y).multiplyScalar(.3);b.Head.node.add(crown)
 for(const [from,to] of Object.entries(residentJoints))b[from].node.name='mixamorig'+to
 const blank=()=>{const o=new T.Group();o.visible=false;return o}
 const arm=(tag,s)=>[b['Arm'+tag].node,b['Elbow'+tag].node,b['Hand'+tag].node,s]
 Object.assign(r,{villager:true,skin:r.figure,webbing:body,hips:b.Pelvis.node,chest:b.Chest.node,neck:b.Neck.node,head:b.Head.node,
  hand:b.HandL.node,left:b.HandR.node,joints:[arm('R',-1),arm('L',1)],guards:[],
  // The knife scenes bend a back and two legs. One trunk joint serves as both spine and chest.
  spine:b.Chest.node,legs:['R','L'].map(tag=>({thigh:b['Thigh'+tag].node,shin:b['Shin'+tag].node,foot:b['Foot'+tag].node,lock:null})),prop:blank(),spark:blank(),
  vel:new V(),wounds:[],generation:0,phase:r.id*1.7,fall:null,flinch:1,reaction:0})
 body.boundingSphere=new T.Sphere(new V(0,1,0),1.38)
 body.material=body.material.map(mat=>residentFX(r,mat))
}
// Adds the uniforms' blood, stab and burn marks on top of the shader each
// skin, hair or cloth material already has.
const stabMarkGLSL=clothFinish.slice(clothFinish.indexOf('if(clothPhase.x>0.)'))
function residentFX(r,mat){
 const key=mat.customProgramCacheKey(),own=mat.onBeforeCompile
 fitClothFX(r,mat)
 const fx=r.clothFX
 mat.userData.bodyFX=true
 mat.customProgramCacheKey=()=>key+'|resident-body-v1'
 mat.onBeforeCompile=function(s,renderer){
  own.call(this,s,renderer)
  Object.assign(s.uniforms,{clothOrigin:fx.origin,clothAxis:fx.axis,clothPhase:fx.phase,detailDye:costumeDye,
   clothWounds:fx.wounds,clothWoundState:fx.woundState,clothBurn:fx.burn})
  s.vertexShader='uniform vec3 clothOrigin; uniform vec2 clothAxis; varying vec3 clothDelta,clothBind;\n'+
   s.vertexShader.replace('#include <begin_vertex>',`
clothBind=position;
vec3 clothRest=position-clothOrigin;
clothDelta=vec3(dot(clothRest.xz,vec2(clothAxis.y,-clothAxis.x)),clothRest.y,dot(clothRest.xz,clothAxis));
#include <begin_vertex>`)
  s.fragmentShader=clothPrelude+s.fragmentShader.replace('#include <lights_physical_fragment>',
   stabMarkGLSL+bloodStainGLSL+'\n#include <lights_physical_fragment>')
 }
 return mat
}

// The mixer does not rewrite a joint whose sample is unchanged, so anything
// bent after it has to be put back first or the bend would build up.
const residentClip=poseResident
poseResident=function(r,look,dt=0){
 if(!r.villager)return residentClip(r,look,dt)
 straighten(r)
 residentClip(r,look,dt)
 const keep=r.straight??=Object.values(r.bones).map(({node})=>({node,q:new T.Quaternion(),p:new V()}))
 for(const k of keep){k.q.copy(k.node.quaternion);k.p.copy(k.node.position)}
 if(r.hp>0&&r.root.visible&&dt>0)residentHurt(r,dt)
}
function straighten(r){for(const k of r.straight||[]){k.node.quaternion.copy(k.q);k.node.position.copy(k.p)}}
function residentHurt(r,dt){
 hurtPose(r,dt)
 const fx=meleeFX?.held===r&&!takedown?meleeFX:null
 if(fx){
  // The same recoil, brace and drag a soldier shows around a locked blade.
  const age=fx.age-(fx.lockAt??.18),recoil=sin(PI*clamp(age/.235)),brace=smooth(age/.22)
  const drag=(fx.tension||0)*(1-smooth((withdrawal(fx)-.1)/.125))
  const side=new V(1,0,0).applyQuaternion(r.root.quaternion),front=new V(0,0,1).applyQuaternion(r.root.quaternion)
  bendBone(r.chest,side,.18*recoil-.07*brace-.1*drag);bendBone(r.chest,front,fx.side*(.085*recoil+.053*brace))
  bendBone(r.head,side,.17*recoil-.18*brace)
  r.hips.position.y-=.036*brace+.039*drag
  knifeReaction(r,fx,recoil,brace,drag)
 }
 // One hand presses on a fresh torso wound.
 if(r.bleed?.clutchMix>.01&&!fx&&!r.react){
  const hand=r.left.getWorldPosition(new V()),goal=hand.clone()
  clutchTarget(r,goal)
  if(goal.distanceToSquared(hand)>1e-5)poseArm(r,0,goal,new V(-.9,-.6,.1).applyQuaternion(r.root.quaternion),1)
 }
}
// Limping and blood loss slow a resident down, like a soldier.
function residentStride(r){
 const leg=(r.wounds||[]).some(m=>abs(m.part)===1)
 return (leg?.57:1)*(1-.12*min(r.wounds?.length||0,3))*(1-.45*(r.bleed?.weak||0))
}

function residentDown(r,source){
 if(r.downed)return
 r.downed=true;r.mode='down';r.pace=r.wave=0;r.route=[];r.chat=null
 if(r.gun)r.gun.visible=false
 if(r.home?.visitor===r)r.home.visitor=null
 fieldRig.release(r)
 // Loose pieces and kept bodies share this figure, so fix it at one detail.
 residentLevel(r,1)
 for(const lid of r.playback.lids)lid.o.morphTargetInfluences[lid.k]=1
 updateResidentMorphs(r)
 if(!r.closeContact)r.vel.set(-sin(r.root.rotation.y),0,-cos(r.root.rotation.y)).multiplyScalar(min(3,r.travelSpeed||0))
 startFall(r,source)
 releaseGib(r)
 if(r.pendingCut)breakCostume(r)
 r.pendingCut=false
}
function residentRevive(r){
 releaseRagdoll(r);r.fall=null;r.downed=false;r.closeContact=false;r.lowPose=0;r.partnerHeld=false
 r.playback.level=undefined
 clearCondition(r);restoreCast(r);clearClothFX(r)
 r.vel.set(0,0,0);r.root.rotation.set(0,0,0);r.shadow.visible=true
 straighten(r)
}
// Returns true while something other than the daily routine moves this resident.
function stepResidentBody(r,dt){
 if(!r.villager)return false
 if(r.hp>0){
  if(r.downed)residentRevive(r)
  tickClothFX(r,dt)
  if(r.wounds.length)followCloth(r)
  if(takedown?.a===r)return true
  if(meleeFX?.held!==r&&!r.partnerHeld&&basinPeer?.kill?.a!==r)return false
  r.pace=r.travelSpeed=0;animateActor(r,dt,0)
  return true
 }
 r.downed=true
 tickClothFX(r,dt)
 if(r.fall){
  poseFall(r,dt);followCloth(r);r.fallen=clamp(r.fall.time/1.06)
  if(r.fall.time>=3.85&&!basin?.guest)keepFallen(r)
 }else r.fallen=1
 r.root.visible=!!r.fall&&r.root.position.distanceToSquared(player.root.position)<64**2
 return true
}
