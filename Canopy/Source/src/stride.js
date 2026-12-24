// All timers advance in simulation time, and freeze during a Duo pause.
const paceConfig=DATA.movement
function blankStride(){
 return {springX:0,springY:0,rateX:0,rateY:0,sequence:0,slide:0,lean:0,prone:0,low:false,rush:0,land:0,anticipate:0,stroke:0,swim:false,breath:1,deep:false,
  gasp:0,drag:new V(),tap:-10,dash:0,cool:0,block:0,waiting:0,fall:0,surface:'',wet:false,submerged:false}
}
const stride=blankStride()
function swimFilter(deep){
 if(stride.submerged===deep)return
 stride.submerged=deep
 if(audio&&muffle){
  const f=muffle.frequency
  f.cancelScheduledValues(audio.currentTime)
  f.setTargetAtTime(deep?820:19000,audio.currentTime,.061)
 }
}
function clearStride(){
 Mantle.reset();if(typeof DeathView!=='undefined')DeathView.reset()
 swimFilter(false)
 Object.assign(stride,blankStride())
}
function strideButton(a){
 if(a==='ShiftLeft'){
  if(elapsed-stride.tap<.32&&!stride.cool&&!stride.low&&!stride.swim&&!carrying&&!aim){
   stride.dash=paceConfig.boost;stride.cool=paceConfig.boost+paceConfig.recover
  }
  stride.tap=elapsed
 }
 if(a==='KeyL'){
  if(!stride.swim&&!rolling&&!jump&&!traversal&&!stride.slide&&!carrying&&!restingAt){
   stride.low=!stride.low;crouchLatch=false;stride.waiting=0;stride.dash=0
  }
  return true
 }
 if(a==='ControlLeft'){
  if(stride.swim){if(prefs.toggleCrouch)crouchLatch=!crouchLatch;return prefs.toggleCrouch}
  if(stride.low){stride.low=false;crouchLatch=!!prefs.toggleCrouch;return true}
  if(!jump&&!traversal&&!carrying&&!stride.slide&&keys.has('ShiftLeft')&&player.vel.length()>5&&!aim){
   stride.drag.copy(player.vel).normalize();stride.slide=paceConfig.slide
   stride.dash=0;stride.waiting=0;crouchLatch=false
   noise(340,.2,.58);noise(1560,.13,.35,.06)
   return true
  }
 }
 if(a==='Space'&&(stride.low||stride.slide||stride.swim)){
  stride.low=false;crouchLatch=false;stride.slide=0;return true
 }
 return a==='KeyC'&&(stride.low||!!stride.slide||stride.swim)
}
function strideUpdate(dt,dx,dz){
 const p=player.root.position,s=stride,walkKey=keys.has('AltLeft')
 const idle=rolling||traversal||restingAt||collapse
 s.swim=!idle&&!carrying&&abs(p.x)<12&&abs(p.z-3)<49&&p.y<(s.swim?-.37:-.49)&&!jump
 if(s.swim){if(heldToken)holsterToken();shoot=aim=false;inspection=0;reload=0;s.stroke=(s.stroke+dt*(dx||dz?.83:.41))%1;s.low=false;s.dash=s.waiting=s.slide=0}
 s.deep=!!(s.swim&&crouching()&&s.breath>.015&&!s.gasp)
 s.gasp=max(0,s.gasp-dt)
 s.breath=clamp(s.breath+dt*(s.deep?-1/paceConfig.breath:.23))
 if(s.deep&&s.breath<.02){s.deep=false;s.gasp=3;crouchLatch=false;noise(510,.16,.45)}
 swimFilter(s.deep)
 const goal=!idle&&walkKey&&!s.swim&&!s.slide&&!s.low?dx:0
 s.lean=mix(s.lean,goal,1-Math.exp(-dt*14))
 s.prone=mix(s.prone,!idle&&s.low?1:0,1-Math.exp(-dt*9))
 if(s.prone<.0002)s.prone=0
 if(!keys.has('ShiftLeft')||!keys.has('KeyW')||aim||shoot||s.low)s.dash=0
 s.dash=max(0,s.dash-dt);s.cool=max(0,s.cool-dt)
 s.slide=max(0,s.slide-dt);s.land*=Math.exp(-dt*6)
 if(idle){s.waiting=s.slide=s.anticipate=0}
 if(s.waiting>0){
  s.waiting=max(0,s.waiting-dt)
  s.anticipate=1-s.waiting/.085
  if(!s.waiting){up=4.6;jump=.005;s.anticipate=0;s.fall=0}
 }
 const sprinting=!!(!idle&&!aim&&!shoot&&!GunFeel.wanted()&&!crouching()&&!s.low&&!s.slide&&!walkKey&&!s.swim&&keys.has('ShiftLeft')&&(dx||dz))
 s.block=sprinting?GunFeel.sprintBlock():max(0,s.block-dt)
 s.rush=mix(s.rush,sprinting?1:0,1-Math.exp(-dt*12))
 if(craftState.rush>0){s.cool=0;if(sprinting&&keys.has('KeyW')&&!carrying)s.dash=max(s.dash,.12)}
 if(sprinting&&reload>0){reload=0;clack()}
 return sprinting
}
function strideVelocity(dir,sprint,dt){
 const o=paceConfig,s=stride
 const speed=s.swim?1.9:s.low?o.prone:crouching()?o.crouch:aim?2.45:sprint?(s.dash?o.dash:o.sprint):keys.has('AltLeft')?o.walk:o.jog
 dir.multiplyScalar(speed*(carrying?.64:clinch?.29:meleeFX?.held?.36:1)*(player.root.position.y<0&&!s.swim?.69:1))
 if(s.slide>0)dir.copy(s.drag).multiplyScalar(1.53+5.3*smooth(s.slide/o.slide))
 const rate=dir.lengthSq()>0?4.6/o.accel:4.6/o.decel
 player.vel.lerp(dir,1-Math.exp(-dt*rate*(jump?o.air:1)))
 if(!dir.lengthSq()&&player.vel.lengthSq()<.00005)player.vel.set(0,0,0)
}
function strideStance(c,p,dt){
 let height=stride.swim?clamp(((stride.deep?-.115:.208)-p.y)/1.645,.17,.92):
 stride.low?.266:stride.slide?.49:c?.68:1
 if(height>stance+.01&&stance<.96){
  const roof=wallsNear(p.x,p.z,.245).some(o=>{
   if(o.low<p.y+.35||o.low>p.y+height*1.64||o.high<p.y)return false
   const [x,z]=localWall(o,p.x,p.z);return abs(x)<o.w+.235&&abs(z)<o.d+.235
  })
  if(roof)height=stance
 }
 return mix(stance,height,1-Math.exp(-dt*(stride.low?9:15)))
}
// What is underfoot at p, shared by your own steps and everybody else's (Hearing).
function groundSurface(p){
 const deck=deckHeight(p.x,p.z),wet=p.y<.025
 return duelLotAt(p.x,p.z)?(DuelMaps.surface(p.x,p.z)):sluiceNear(p.x,p.z)?(abs(p.x-SLUICE.x)<5&&abs(p.z-SLUICE.z)<3.2?'water':'stone'):wet?'water':deck!==undefined?(camps.some(c=>c.kind==='cells'&&abs(c.x-p.x)<4&&abs(c.z-p.z)<4)?'stone':'wood'):onTrail(p.x,p.z)?'stone':fieldHealth.shrubs.has(Math.floor(p.x/4)+','+Math.floor(p.z/4))?'leaves':'dirt'
}
// Going down counts from the key, not from when the knees have finished bending.
const softly=()=>stance<.84||crouching()||stride.low
function footCue(p,speed){
 const surface=typeof Hearing!=='undefined'?Hearing.surfaceAt(p.x,p.y,p.z):groundSurface(p)
 stride.surface=surface
 // 2.25.0: your steps use the same surface sounds everyone else hears,
 // softer and centred; sprinting is loud, crouching and prone are quiet.
 if(typeof Hearing!=='undefined'&&audio)Hearing.own(p,speed,softly()?1:0,stride.prone||0,surface)
 if(!fieldHealth.quiet()&&!basin?.guest)registerFootstep(p,speed,softly()?1:0,stride.prone||0)
}
// 2.29.0: one step by a survivor, for every soldier and rival near enough. It
// used to reach them crouched and prone too, and through any wall. See ears.js.
const earSkill=[.5,.7,.85,1]
function registerFootstep(p,speed,low=0,prone=0){
 const how=Ears.gait(speed,low,prone)
 if(!Ears.REACH[how]||basin?.pvp||Campaign.cinematic||Mango.masked())return
 const from={x:p.x,y:p.y+.4,z:p.z}
 for(let a of actors){
  if(a.player||a.partner||a.ally||a===basinPeer||!(a.hp>0)||a.target)continue
  const rough=Ears.step(a.ear??={},elapsed,how,a.root.position.distanceTo(p),earSkill[prefs.difficulty]??.7,()=>Ears.layers(eye(a),from,compound))
  if(!rough||elapsed-(a.stepAt??-9)<.8)continue
  a.stepAt=elapsed;a.stepUntil=elapsed+5;a.heardPoint??=new V();a.heardPoint.copy(p)
  a.heardPoint.x+=rand(-rough,rough);a.heardPoint.z+=rand(-rough,rough)
 }
}
// A friend's steps in co-op count as yours do. Only the host runs the soldiers.
function partnerStep(a,s){
 if(a!==basinPeer&&!(Campaign.active&&StoryEncounter.targets().includes(a)))return
 if(basin?.guest||Campaign.guest()||fieldHealth.quiet()||(a.airPose||0)>.05)return
 registerFootstep(a.root.position,s.speed,a.lowPose||0,a.prone||0)
}
// Steps heard lately. A soldier at his post turns his head to them; null if not.
const heardSteps=a=>elapsed<(a.stepUntil||0)&&a.heardPoint?Math.atan2(a.root.position.x-a.heardPoint.x,a.root.position.z-a.heardPoint.z):null

// Always in the scene and dark between shots. Adding or hiding a light changes
// the light count, which recompiles every material in the middle of a fight.
const viewPulse=new T.PointLight(0xffb26b,0,13,2);scene.add(viewPulse)
function pulseView(){
 if(prefs.effects<1)return
 viewPulse.position.set(.12,-.13,-.81).applyQuaternion(camera.quaternion).add(camera.position)
 // A rifle lights the whole room for an instant; a silenced one hardly at all.
 viewPulse.intensity=(typeof Gunsmith!=='undefined'&&Gunsmith.quiet()?.9:9*gunLoud[propIndex])*(.8+.4*Math.random())
}
// Everyone else's shots. The flash is there for a couple of frames, a new shape
// each time, and lights the walls, the floor and the dust round whoever fired;
// the smoke hangs a moment longer. The one light in the scene is shared: your
// own shot has it first, then the nearest shot anybody else fires.
const ShotLight=(()=>{
 const SHOW=.045,tip=new V(),way=new V(),turnTo=new T.Quaternion(),puffAt=new V();let best=null
 function show(a,dt){
  const s=a.spark
  if(a.flare>0&&a.flare>(a.flareWas||0)+.002){
   if(!s.userData.own){s.userData.own=true;s.material=s.material.clone()}
   if(flash.material.map&&s.material.map!==flash.material.map){s.material.map=flash.material.map;s.material.color.copy(flash.material.color);s.material.needsUpdate=true}
   a.flashAge=0;a.flashSize=.34+.4*Math.random()**2;s.material.rotation=Math.random()*TAU
   a.prop.updateWorldMatrix(true,false);s.getWorldPosition(tip)
   const d=tip.distanceTo(camera.position);way.copy(tip).sub(camera.position)
   // Round a corner you see the light of it, not all of it.
   a.flashPower=d>60?0:(d>1.5&&wallRay(camera.position,way.divideScalar(d),d-.4)<d-.5?.4:1)*(.8+.4*Math.random())
   if(d<38&&prefs.effects>0&&a.prop.visible){way.set(0,0,-1).applyQuaternion(a.prop.getWorldQuaternion(turnTo));for(let i=0;i<2;i++)ImpactFX.puff(puffAt.copy(tip).addScaledVector(way,.06+.1*i),way.clone().multiplyScalar(1.1+i).add(new V(0,.12,0)),.16+.1*i,.5+.35*Math.random(),0xa9a59c,.2,2.8)}
  }
  a.flare-=dt;a.flareWas=max(0,a.flare)
  const on=a.flare+dt>0&&a.flashAge<SHOW&&prefs.effects>=0;a.flashAge=(a.flashAge??9)+dt
  s.visible=on
  if(!on)return
  s.scale.setScalar(a.flashSize);s.material.opacity=1
  if(a.root.visible&&a.prop.visible&&a.flashPower){a.prop.updateWorldMatrix(true,false);s.getWorldPosition(tip);const near=a.flashPower/(1+tip.distanceTo(camera.position)*.05);if(!best||near>best.near)best={p:tip.clone().addScaledVector(way.set(0,0,-1).applyQuaternion(a.prop.getWorldQuaternion(turnTo)),.22),near,power:a.flashPower}}
 }
 // Just before the picture is drawn.
 function light(){
  if(best&&!viewPulse.intensity&&prefs.effects>0){viewPulse.position.copy(best.p);viewPulse.position.y+=.06;viewPulse.intensity=8*best.power}
  best=null
 }
 return {show,light}
})()
function updatePulse(){stride.springX=GunFeel.up;stride.springY=GunFeel.side}
