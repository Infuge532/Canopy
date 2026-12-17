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
 const sprinting=!!(!idle&&!aim&&!shoot&&!crouching()&&!s.low&&!s.slide&&!walkKey&&!s.swim&&keys.has('ShiftLeft')&&(dx||dz))
 s.block=sprinting?.15:max(0,s.block-dt)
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
function footCue(p,speed){
 const deck=deckHeight(p.x,p.z),wet=p.y<.025
 const surface=wet?'water':deck!==undefined?(camps.some(c=>c.kind==='cells'&&abs(c.x-p.x)<4&&abs(c.z-p.z)<4)?'stone':'wood'):onTrail(p.x,p.z)?'stone':fieldHealth.shrubs.has(Math.floor(p.x/4)+','+Math.floor(p.z/4))?'leaves':'dirt'
 stride.surface=surface
 const volume=clamp(speed/4,.22,1.56),side=sin(walk)>0?.12:-.12
 const bands={water:[1260,3620],wood:[244,760],dirt:[454,2560],stone:[702,2050],leaves:[620,4110]}[surface]
 noise(bands[0]*rand(.92,1.04),.17*volume,.117,0,side)
 noise(bands[1],.094*volume,surface==='leaves'?.22:.118,.029,side)
 tone(surface==='wood'?156:97,49,.095*volume,.111)
 if(surface==='leaves')noise(3080,.062*volume,.17,.105,side)
 if(!fieldHealth.quiet()&&!basin?.guest)registerFootstep(p,speed)
}
function registerFootstep(p,speed){
 for(let a of actors){
  if(!a.player&&a.hp>0&&!a.target&&a.root.position.distanceToSquared(p)<(speed*2.25)**2){
   a.heardAt=elapsed;a.heardPoint??=new V();a.heardPoint.copy(p)
  }
 }
}

// Always in the scene and dark between shots. Adding or hiding a light changes
// the light count, which recompiles every material in the middle of a fight.
const viewPulse=new T.PointLight(0xffc48c,0,3.7);scene.add(viewPulse)
function pulseView(){
 const i=gunKick[propIndex]*(prefs.motion??1)
 stride.rateX+=i*.72
 stride.rateY+=i*[.16,-.23,.14,.075,-.14,.19,-.16][stride.sequence++%7]
 if(prefs.effects<1)return
 viewPulse.position.set(.12,-.13,-.81).applyQuaternion(camera.quaternion).add(camera.position)
 viewPulse.intensity=1.4
}
function updatePulse(dt){
 for(const [s,r] of [['springX','rateX'],['springY','rateY']]){
  stride[r]=(stride[r]-dt*stride[s]*247)*Math.exp(-dt*18)
  stride[s]+=dt*stride[r]
 }
}
