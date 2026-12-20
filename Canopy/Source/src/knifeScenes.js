// Third-person knife kills beyond the throat slit: leg sweep, neck spin, wall
// pin, slide kill and drop kill. They share the takedown state, camera and
// clean-up in knifeKills.js. Every frame function is a pure pose for time t in
// the victim's frame: x right, z away from the killer, origin at his feet. That
// lets a partner rebuild the same scene from a handful of numbers.
const sceneKinds=['sweep','neckspin','wall','drop','slide']
const ramp=(t,a,b)=>smooth((t-a)/(b-a)),rampIn=(t,a,b)=>clamp((t-a)/(b-a))**2
const wrapTurn=x=>Math.atan2(sin(x),cos(x))
const dropFlight=s=>clamp(.3+.07*s.h,.34,.62),slideHit=s=>clamp(s.gap/5.2,.18,.46)
const knifeScenes={
 sweep:{rise:.85,angles:[1.1,-1.1,.8,1.5,-.8,-1.5],radius:2.5,turn:PI/2,spot:[.55,.8],
  time:()=>({swing:.34,contact:1.42,pull:1.78,release:1.98,home:2.06,end:2.5}),sounds:[[.34,'hit'],[.76,'thud']],frame:sweepFrame},
 neckspin:{rise:.45,angles:[1,1.35,.65,1.7,.35],radius:2.5,turn:PI,spot:[0,.6],
  time:()=>({swing:.34,contact:.32,pull:1.18,release:1.5,home:1.56,end:1.98}),sounds:[[.2,'grab'],[.6,'step'],[.9,'step']],frame:spinFrame},
 wall:{rise:.4,angles:[1.25,-1.25,.95,-.95,1.6,-1.6],radius:2.2,turn:0,spot:[0,-.9],
  time:()=>({swing:.34,contact:.72,pull:1.3,release:1.86,home:1.9,end:2.34}),sounds:[[.12,'grab'],[.42,'thud']],frame:wallFrame},
 drop:{rise:.8,angles:[1.15,-1.15,.8,-.8,1.5,-1.5],radius:2.9,turn:0,spot:[0,.8],
  time:s=>{const f=dropFlight(s);return {swing:f*.8,contact:f+.03,pull:f+.82,release:f+1,home:f+1.08,end:f+1.52}},sounds:[['fall','thud']],frame:dropFrame},
 slide:{rise:.85,angles:[-1.1,1.1,-.8,-1.5,.8,1.5],radius:2.6,turn:PI/2,spot:[.58,-.7],
  time:s=>{const h=slideHit(s);return {swing:.3,contact:h+.9,pull:h+1.2,release:h+1.36,home:h+1.42,end:h+1.86}},sounds:[['hit','hit'],['fall','thud']],frame:slideFrame}
}

// ---- Choosing one ---------------------------------------------------------
function sceneSetup(kind,a,p=player.root.position,aim=yaw){
 const v=a.root.position,to=v.clone().sub(p);to.y=0
 const gap=to.length()
 if(gap>.05)to.multiplyScalar(1/gap);else to.set(-sin(aim),0,-cos(aim))
 const face=Math.atan2(-to.x,-to.z),s={kind,a,O:v.clone(),face,fwd:to,gap,spin:wrapTurn(a.root.rotation.y-face-PI),wall:0,h:max(0,p.y-v.y)}
 const [x,z]=knifeScenes[kind].spot
 if(kind==='wall'){
  const reach=y=>obstacle(v.clone().addScaledVector(upAxis,y),to,1.9),low=reach(.7),mid=reach(1.2),top=reach(1.5)
  if(max(low,mid,top)>1.85||max(low,mid,top)-min(low,mid,top)>.25)return null
  s.wall=min(low,mid,top)-.27
  if(s.wall<.02)return null
 }
 const end=sceneAt(s,x,0,z+s.wall)
 end.y=stairY(end.x,end.z,v.y)
 if(abs(end.y-v.y)>.5||!travelClear(end.x,end.y,end.z,1.6,false))return null
 if(kind==='sweep'||kind==='drop'){ // room for him to land on his back
  if(obstacle(v.clone().addScaledVector(upAxis,.45),to,1.75)<1.7)return null
 }
 return s
}
function sceneReady(kind){
 const a=takedownTarget(1.7)
 return a?sceneSetup(kind,a):null
}
function wallReady(){return knifeLast&&knifeLast!=='wall'?sceneReady('wall'):null}
// Sliding into someone's legs with the knife out.
function slideReady(){
 if(!(stride.slide>0)||weapon!==1||meleeFX||takedown)return null
 const a=takedownTarget(3,true)
 return a?sceneSetup('slide',a):null
}
// Standing or falling above an enemy: a ledge, a roof, a stair.
function dropReady(){
 if(state!=='play'||weapon!==1||unarmed||carrying||meleeFX||takedown||player.hp<=0||rolling||traversal||restingAt||collapse||useFX||swap>0||stride.low||stride.swim||Campaign.cinematic||Skydive.air||bearGrip||breachBusy()||basin?.paused)return null
 const p=player.root.position
 let best=null,near=2.7
 for(const a of everybody()){
  if(a===player||a.hp<=0||a.fall||!a.root.visible||a.partner||a.ally||a.partnerHeld||a.condition?.yielded)continue
  const v=a.root.position,h=p.y-v.y,d=hypot(v.x-p.x,v.z-p.z)
  // A plain jump is enough once you are off the ground.
  if(h<(jump>0?.3:.95)||h>7||d>=near)continue
  if(d>.6&&((v.x-p.x)*-sin(yaw)+(v.z-p.z)*-cos(yaw))/d<.5)continue
  // Over the edge first, then down: nothing solid may be in the way.
  const from=p.clone();from.y+=1.3
  const over=new V(v.x,p.y+1.3,v.z).sub(from),down=p.y+1.3-(v.y+1.7)
  if(d>.05&&obstacle(from,over.clone().normalize(),d)<d-.05)continue
  if(down>.1&&obstacle(new V(v.x,p.y+1.3,v.z),new V(0,-1,0),down)<down-.05)continue
  if(abs(stairY(v.x,v.z,v.y)-v.y)>.3)continue
  best=a;near=d
 }
 return best?sceneSetup('drop',best):null
}

// ---- Running one ----------------------------------------------------------
function beginScene(s){
 if(!s)return false
 const a=s.a,k=takedownBody(),p=player.root.position,def=knifeScenes[s.kind]
 holsterToken();sanitize();reload=zoom=inspection=0;player.vel.set(0,0,0);a.vel.set(0,0,0);a.flare=a.reaction=0;a.target=null
 jump=up=0;stride.slide=stride.waiting=0;stride.low=false
 meleeFX={age:0,held:a,contact:false,checked:true,kind:s.kind}
 knifeLanded(meleeFX)
 const turn=wrapTurn(yaw-s.face)
 Object.assign(s,{k,fx:meleeFX,t:0,round,generation:a.generation,turn,eye:camera.position.clone(),look:camera.quaternion.clone(),fov:camera.fov,prior:{},time:def.time(s),homeFace:s.face+def.turn,rise:def.rise,done:0})
 takedown=s
 s.center=sceneAt(s,0,.95,s.wall+.2)
 pickTakedownView(s,def.angles,def.radius)
 k.root.position.copy(p);k.root.rotation.set(0,yaw,0,'YXZ')
 player.root.visible=player.shadow.visible=overlay.visible=false
 k.root.visible=k.shadow.visible=true
 noise(620,.13,.2);noise(1900,.05,.12,.05)
 return true
}
function sceneSound(s,kind){
 const at=s.a.root.position
 if(kind==='thud'){shake=.02;noise(150,.34,.42);noise(520,.14,.3,.02);tone(92,40,.2,.2);impactPuff(s.a.chest.getWorldPosition(new V()),5);roomSound(at,'sit')}
 else if(kind==='hit'){shake=.012;noise(210,.16,.34);noise(980,.1,.16,.01);impactPuff(at.clone().addScaledVector(upAxis,.15),3)}
 else if(kind==='grab'){noise(430,.2,.14);noise(1500,.08,.09,.02)}
 else noise(454,.1,.12)
}
function stepScene(dt){
 const s=takedown,{a,k}=s,def=knifeScenes[s.kind],T5=s.time
 if(s.round!==round||meleeFX!==s.fx||!s.released&&(a.hp<=0||a.generation!==s.generation)){endTakedown();return}
 s.t+=dt;s.fx.age=s.t
 const t=s.t,focus=def.frame(s,k,a,t,dt,s.released,s.prior)
 for(const [i,[when,kind]] of def.sounds.entries()){
  const at=when==='hit'?slideHit(s):when==='fall'?(s.kind==='drop'?dropFlight(s)+.27:slideHit(s)+.36):when
  if(i>=s.done&&t>=at){s.done=i+1;sceneSound(s,kind)}
 }
 if(t>=T5.contact&&!s.stabbed){s.stabbed=true;shake=.012;contactAudio();if(s.prior.wound)flurryBlood(a,s.prior.wound,s.prior.into,false)}
 if(t>=T5.pull&&!s.pulled){s.pulled=true;pullAudio();if(s.prior.wound)flurryBlood(a,s.prior.wound,s.prior.into,true)}
 if(t>=T5.release&&!s.released){
  s.released=true;s.fx.held=false;a.lowPose=a.airPose=0
  a.closeContact=true;a.vel.copy(s.fwd).multiplyScalar(s.kind==='neckspin'?-.8:.05)
  damage(a,knifeAmount(a),player,(s.prior.wound||a.chest.getWorldPosition(new V())).clone())
 }
 const p=player.root.position
 p.set(k.root.position.x,stairY(k.root.position.x,k.root.position.z,s.O.y),k.root.position.z)
 yaw=s.homeFace;pitch=-.45;player.root.rotation.y=yaw;player.vel.set(0,0,0)
 s.center.lerp(focus,1-Math.exp(-dt*7))
 takedownCamera(s)
 $('hud').hidden=true
 const near=camera.position.distanceTo(k.head.getWorldPosition(new V()))<.62&&(t<.5||t>T5.home)
 k.root.visible=k.shadow.visible=!near
 if(near)heldKnife(k).visible=false
 if(t>=T5.end)endTakedown()
}

// ---- Posing helpers -------------------------------------------------------
function sceneAt(s,x,y,z){const f=s.fwd;return new V(s.O.x-f.z*x+f.x*z,s.O.y+y,s.O.z+f.x*x+f.z*z)}
function sceneDir(s,x,y,z){const f=s.fwd;return new V(-f.z*x+f.x*z,y,f.x*x+f.z*z)}
// Put a body down upright and advance its clip. Tilt comes after, because the
// shared animation keeps feet on the ground and the trunk near vertical.
function sceneBody(s,b,x,z,turn,dt,{low=0,lift=0,tilt=0,air=0,still=false}={}){
 const at=sceneAt(s,x,0,z),old=b.root.position.clone(),ground=stairY(at.x,at.z,s.O.y)
 at.y=abs(ground-s.O.y)<.6?ground:s.O.y
 b.root.position.copy(at);b.root.rotation.set(0,s.face+turn,0,'YXZ')
 if(dt>0){b.vel.copy(at).sub(old).multiplyScalar(1/dt);b.vel.y=0;if(still||b.vel.length()>6)b.vel.setLength(still?0:6)}
 b.lowPose=low;b.airPose=air
 animateActor(b,dt,still?0:b.vel.length())
 b.root.position.y=at.y+lift;b.root.rotation.x=tilt
 b.root.updateMatrixWorld(true)
}
const spot3=b=>b.getWorldPosition(new V())
function poseLeg(a,i,goal,pole,w){
 if(w<=.001)return
 const leg=a.legs[i],ankle=spot3(leg.foot)
 solveBodyChain(a,leg,i,spot3(leg.thigh),spot3(leg.shin),ankle,ankle.clone().lerp(goal,w),pole.clone(),leg.foot.getWorldQuaternion(new T.Quaternion()))
 leg.lock=null;a.root.updateMatrixWorld(true)
}
// Right hand and blade: `into` is the direction of the point, `back` how far
// the wrist is from the wound.
function driveKnife(k,wound,into,back,pole,w=1){
 poseArm(k,1,wound.clone().addScaledVector(into,-back),pole,w)
 placeKnife(k,into)
}
// His rifle leaves his hands and lands by itself, however the body moves.
function loseRifle(s,a,t,from,side,memo){
 if(!a.prop.visible)return
 if(t<from){memo.gun=null;return}
 a.prop.updateMatrixWorld(true)
 memo.gun??={p:spot3(a.prop),q:a.prop.getWorldQuaternion(new T.Quaternion())}
 const u=t-from,down=smooth(u/.5),p=memo.gun.p.clone().add(sceneDir(s,side*down,0,-.15*down)),floor=s.O.y+.07
 p.y=max(floor,memo.gun.p.y+.5*u-5.4*u*u)
 const q=memo.gun.q.clone().slerp(new T.Quaternion().setFromEuler(new T.Euler(0,s.face+.9,1.5,'YXZ')),down)
 a.prop.position.copy(a.root.worldToLocal(p))
 a.prop.quaternion.copy(a.root.getWorldQuaternion(new T.Quaternion()).invert().multiply(q))
 if(u>.5&&!memo.clatter){memo.clatter=true;roomSound(p,'stop')}
}
function settleVictim(a){if(a.helmet)fittedGear(a);else followPads(a)}
const victimTurn=(s,t,time=.26)=>PI+s.spin*(1-smooth(t/time))
// Both his hands: out for balance while he falls, then to the wound.
function victimHands(s,a,wound,fling,clutch){
 const c=spot3(a.chest),side=new V(1,0,0).applyQuaternion(a.root.quaternion),ahead=new V(0,0,-1).applyQuaternion(a.root.quaternion),high=new V(0,1,0).applyQuaternion(a.root.quaternion)
 for(const i of [0,1]){
  const q=i?1:-1
  const goal=c.clone().addScaledVector(side,q*.5).addScaledVector(high,.14).addScaledVector(ahead,.2)
  if(wound)goal.lerp(wound.clone().addScaledVector(side,q*.07).addScaledVector(ahead,.06),clutch)
  poseArm(a,i,goal,side.clone().multiplyScalar(q).addScaledVector(high,-.6),max(fling,clutch))
 }
}
// Arms at his sides, the knife low and ready, instead of the rifle carry.
function restArms(k,w){
 if(w<=.01)return
 const c=spot3(k.chest),r=new V(1,0,0).applyQuaternion(k.root.quaternion),f=new V(0,0,-1).applyQuaternion(k.root.quaternion)
 poseArm(k,0,c.clone().addScaledVector(r,-.36).addScaledVector(upAxis,-.36).addScaledVector(f,.2),r.clone().negate().addScaledVector(upAxis,-.3).addScaledVector(f,-.6),min(1,w))
 poseArm(k,1,c.clone().addScaledVector(r,.36).addScaledVector(upAxis,-.3).addScaledVector(f,.26),r.clone().addScaledVector(upAxis,-.3).addScaledVector(f,-.6),min(1,w))
}
// The killer kneels over a body on the ground and drives the knife down.
function groundStab(s,k,wound,t,T5,facing){
 const w=ramp(t,T5.contact-.42,T5.contact-.16)*(1-ramp(t,T5.release,T5.release+.3))
 if(w<=.001){placeKnife(k,sceneDir(s,0,-.3,1));return}
 const side=new V(-facing.z,0,facing.x),bow=.5*rampIn(t,T5.contact-.1,T5.contact)*(1-ramp(t,T5.pull-.05,T5.pull+.2))-.14*ramp(t,T5.contact-.4,T5.contact-.14)*(1-rampIn(t,T5.contact-.1,T5.contact))
 bendBone(k.spine,side,-(.34+bow)*w);bendBone(k.chest,side,-.3*bow*w);bendBone(k.head,side,-.12*w)
 k.root.updateMatrixWorld(true)
 const into=new V(0,-1,0).addScaledVector(facing,.22).normalize()
 const back=mix(mix(.62,.15,rampIn(t,T5.contact-.1,T5.contact)),.6,ramp(t,T5.pull-.04,T5.pull+.16))
 const shove=.02*sin(t*31)*ramp(t,T5.contact+.05,T5.contact+.12)*(1-ramp(t,T5.pull-.1,T5.pull))
 const pole=side.clone().addScaledVector(upAxis,.5).addScaledVector(facing,-.6)
 driveKnife(k,wound,into,back+shove,pole,w)
 // The left hand pins his shoulder, then doubles up on the handle.
 poseArm(k,0,wound.clone().addScaledVector(into,-back-.1).addScaledVector(side,-.04),side.clone().negate().addScaledVector(upAxis,.4).addScaledVector(facing,-.6),w*.96)
 followPads(k);placeKnife(k,into)
}

// ---- The five scenes ------------------------------------------------------
function sweepFrame(s,k,a,t,dt,free,m){
 const T5=s.time,q=clamp((t-.34)/.4)**1.25,jolt=smooth((t-T5.contact)/.04)*Math.exp(-max(0,t-T5.contact)*6)
 if(!free){
  sceneBody(s,a,-.22*q,-.4*q,victimTurn(s,t),dt,{still:true,tilt:PI/2*q+.1*sin(PI*clamp((t-.76)/.2)),lift:.2*q+.09*sin(PI*q)})
  const side=sceneDir(s,1,0,0)
  for(const [i,leg] of a.legs.entries()){bendBone(leg.thigh,side,(.7*sin(PI*q)+(i?.42:.16)*q+.3*jolt));bendBone(leg.shin,side,-(i?.7:.25)*q)}
  bendBone(a.spine,side,.16*sin(PI*q)+.22*jolt);bendBone(a.head,side,.3*q*(1-q)*4*.4+.3*jolt)
  a.root.updateMatrixWorld(true)
  m.wound=spot3(a.chest).addScaledVector(upAxis,.12)
  victimHands(s,a,m.wound,ramp(t,.34,.5)*(1-.5*ramp(t,.8,1.1)),ramp(t,T5.contact+.04,T5.contact+.2)*(1-ramp(t,T5.pull+.05,T5.release)))
  settleVictim(a);loseRifle(s,a,t,.36,-.55,m)
 }
 m.into=new V(0,-1,0)
 const go=ramp(t,.78,1.12),x=mix(0,.55,go),z=mix(mix(-s.gap,-.74,ramp(t,0,.2)),.8,go)
 const swing=ramp(t,.2,.46),twist=mix(-.9,.95,swing)*ramp(t,.04,.18)*(1-ramp(t,.56,.8))
 const low=max(.95*ramp(t,.04,.2)*(1-ramp(t,.56,.82)),.95*ramp(t,1.02,1.24)*(1-ramp(t,T5.release+.02,T5.end-.08)))
 const start=s.turn===undefined?0:s.turn*(1-ramp(t,0,.16))
 sceneBody(s,k,x,z,start+twist+PI/2*go,dt,{low});k.prop.visible=false
 const leg=ramp(t,.1,.22)*(1-ramp(t,.5,.72))
 if(leg>0){
  bendBone(k.spine,sceneDir(s,0,0,1),-.22*leg);k.root.updateMatrixWorld(true)
  poseLeg(k,1,sceneAt(s,mix(.75,-.78,swing),.14,mix(-.35,-.12,sin(PI*swing))),upAxis,leg)
  poseArm(k,0,sceneAt(s,-.5,.45,-.95),sceneDir(s,-1,.2,-.4),leg*.9)
  poseArm(k,1,sceneAt(s,.5,.95,-.9),sceneDir(s,1,-.3,-.5),leg*.9)
 }
 restArms(k,ramp(t,.56,.76)*(1-ramp(t,T5.contact-.4,T5.contact-.2))+ramp(t,T5.release+.1,T5.release+.35))
 if(m.wound)groundStab(s,k,m.wound,t,T5,sceneDir(s,-1,0,0))
 followPads(k)
 return sceneAt(s,.1,mix(.85,.62,q),mix(-.1,.55,q))
}
function spinFrame(s,k,a,t,dt,free,m){
 const T5=s.time,orbit=ramp(t,.5,1.08),e=1.25*ramp(t,.52,1.12),sag=ramp(t,T5.pull+.04,T5.release+.1)
 const jolt=smooth((t-T5.contact)/.04)*Math.exp(-max(0,t-T5.contact)*5),held=ramp(t,T5.contact-.02,T5.contact+.05)*(1-ramp(t,T5.pull,T5.pull+.1))
 if(!free){
  sceneBody(s,a,0,0,victimTurn(s,t,.22)+e,dt,{still:true,low:.22*held+.85*sag})
  const side=new V(1,0,0).applyQuaternion(a.root.quaternion),ahead=new V(0,0,-1).applyQuaternion(a.root.quaternion)
  // His head is driven away from the blade, then drops.
  bendBone(a.spine,ahead,.1*held+.12*jolt);bendBone(a.neck,ahead,.2*held);bendBone(a.head,ahead,.22*held+.3*jolt)
  bendBone(a.chest,side,.14*orbit*held-.22*sag);bendBone(a.spine,side,-.2*sag);bendBone(a.head,side,-.4*sag)
  a.root.updateMatrixWorld(true)
  m.side=side.clone().negate();m.wound=spot3(a.neck).addScaledVector(m.side,.055).addScaledVector(upAxis,.045)
  victimHands(s,a,m.wound,0,ramp(t,T5.contact+.08,T5.contact+.3)*(1-ramp(t,T5.release-.1,T5.release+.1)))
  settleVictim(a);loseRifle(s,a,t,T5.contact+.04,-.45,m)
 }
 const out=m.side||sceneDir(s,1,0,0);m.into=out.clone().negate()
 const phi=PI*orbit,d=mix(s.gap,.56,ramp(t,0,.26))+.12*ramp(t,T5.pull,T5.release)
 const start=(s.turn||0)*(1-ramp(t,0,.16))
 sceneBody(s,k,sin(phi)*d,-cos(phi)*d,start+phi,dt,{low:.16*held});k.prop.visible=false
 const f=new V(0,0,-1).applyQuaternion(k.root.quaternion),r=new V(1,0,0).applyQuaternion(k.root.quaternion)
 bendBone(k.spine,r,-.1*held);k.root.updateMatrixWorld(true)
 const c=spot3(k.chest)
 if(m.wound){
  // Left hand takes the far shoulder and steers him around.
  poseArm(k,0,m.wound.clone().addScaledVector(out,-.2).addScaledVector(upAxis,-.07).addScaledVector(f,-.05),r.clone().negate().addScaledVector(upAxis,-.5),ramp(t,.1,.3)*(1-ramp(t,T5.pull+.12,T5.pull+.34)))
  const cock=c.clone().addScaledVector(r,.42).addScaledVector(upAxis,.16).addScaledVector(f,.12)
  const inAt=m.wound.clone().addScaledVector(out,.15),rip=inAt.clone().addScaledVector(out,.42).addScaledVector(upAxis,.12).addScaledVector(f,-.1)
  const strike=rampIn(t,T5.contact-.12,T5.contact),pull=1-(1-clamp((t-T5.pull)/.12))**2,rest=ramp(t,T5.pull+.2,T5.end-.1)
  const goal=cock.lerp(inAt,strike).lerp(rip,pull).lerp(c.clone().addScaledVector(r,.34).addScaledVector(upAxis,-.42).addScaledVector(f,.16),rest)
  poseArm(k,1,goal,r.clone().addScaledVector(upAxis,-.4).addScaledVector(f,-.3),ramp(t,.02,.18))
  const point=m.into.clone().lerp(f.clone().addScaledVector(upAxis,.5).addScaledVector(r,.4),max(1-strike,pull)*.75).normalize()
  followPads(k);placeKnife(k,point)
 }
 return sceneAt(s,0,mix(1.2,.85,sag),0)
}
function wallFrame(s,k,a,t,dt,free,m){
 const T5=s.time,push=clamp((t-.12)/.3)**2,slam=smooth((t-.42)/.03)*Math.exp(-max(0,t-.42)*7),jolt=smooth((t-T5.contact)/.04)*Math.exp(-max(0,t-T5.contact)*6)
 const pin=ramp(t,.1,.26)*(1-ramp(t,T5.pull+.02,T5.pull+.2)),stuck=ramp(t,T5.contact-.01,T5.contact+.06)*(1-ramp(t,T5.pull-.03,T5.pull+.1)),sag=ramp(t,T5.pull+.08,T5.release+.06)
 const vz=s.wall*push,side=sceneDir(s,1,0,0)
 if(!free){
  sceneBody(s,a,0,vz,victimTurn(s,t,.2),dt,{still:t>.42,low:.95*sag,lift:.05*stuck})
  // `side` turns his top toward the wall when positive.
  bendBone(a.spine,side,.1*pin-.16*stuck-.16*sag);bendBone(a.head,side,.42*slam+.1*pin-.34*stuck-.3*jolt-.5*sag);bendBone(a.chest,side,-.2*slam)
  a.root.updateMatrixWorld(true)
  m.wound=spot3(a.hips).addScaledVector(upAxis,.17).addScaledVector(s.fwd,-.14)
  m.collar=spot3(a.chest).addScaledVector(upAxis,.15).addScaledVector(s.fwd,-.17)
  victimHands(s,a,m.wound,.75*ramp(t,.14,.3)*(1-ramp(t,.5,.8)),ramp(t,T5.contact+.05,T5.contact+.2)*(1-ramp(t,T5.release-.1,T5.release+.1)))
  settleVictim(a);loseRifle(s,a,t,.2,-.55,m)
 }
 const into=sceneDir(s,-.12,.3,1).normalize();m.into=into
 const z=min(vz,s.wall)-mix(mix(s.gap,.56,ramp(t,0,.3)),.9,ramp(t,T5.pull+.04,T5.release))
 sceneBody(s,k,0,z,(s.turn||0)*(1-ramp(t,0,.16)),dt,{low:.18*pin+.1*stuck});k.prop.visible=false
 bendBone(k.spine,side,-.22*pin-.1*jolt);bendBone(k.chest,upAxis,mix(-.3,.25,rampIn(t,T5.contact-.12,T5.contact))*pin);k.root.updateMatrixWorld(true)
 if(m.wound){
  poseArm(k,0,m.collar.clone().addScaledVector(side,-.02),sceneDir(s,-1,-.15,-.2),pin)
  const back=mix(mix(.56,.14,rampIn(t,T5.contact-.1,T5.contact)),.6,ramp(t,T5.pull-.05,T5.pull+.12))+.018*sin(t*30)*stuck*ramp(t,.85,.95)
  driveKnife(k,m.wound,into,back,sceneDir(s,.8,-.6,-.5),ramp(t,.14,.4)*(1-ramp(t,T5.release,T5.end-.1)))
  followPads(k);placeKnife(k,into)
 }
 return sceneAt(s,0,mix(1.08,.8,sag),vz-.2)
}
function dropFrame(s,k,a,t,dt,free,m){
 const T5=s.time,F=dropFlight(s),q=clamp((t-F)/.27)**1.5,jolt=smooth((t-T5.contact)/.04)*Math.exp(-max(0,t-T5.contact)*5),side=sceneDir(s,1,0,0)
 if(!free){
  sceneBody(s,a,0,-.15*q,victimTurn(s,t,min(.3,F*.8)),dt,{still:true,tilt:PI/2*q,lift:.2*q+.06*sin(PI*clamp((t-F-.27)/.16)),low:.25*ramp(t,F-.05,F+.04)*(1-q)})
  // He looks up at the last moment.
  bendBone(a.head,side,.4*ramp(t,F-.2,F-.02)*(1-q)+.3*jolt)
  for(const [i,leg] of a.legs.entries()){bendBone(leg.thigh,side,(i?.5:.25)*q+.4*sin(PI*q));bendBone(leg.shin,side,-(i?.8:.35)*q)}
  a.root.updateMatrixWorld(true)
  m.wound=spot3(a.chest).addScaledVector(new V(0,0,-1).applyQuaternion(a.root.quaternion),.12)
  victimHands(s,a,m.wound,ramp(t,F-.12,F+.08)*(1-.5*q),ramp(t,F+.3,F+.5)*(1-ramp(t,T5.pull+.05,T5.release)))
  settleVictim(a);loseRifle(s,a,t,F,-.6,m)
 }
 // Flight in world height: up off the edge a little, then down on his chest.
 const u=clamp(t/F),ride=clamp((t-F)/.27)
 const z=t<F?mix(-s.gap,-.34,u):mix(-.34,.52,smooth(ride)),lift=t<F?mix(s.h,.62,u*u)+.22*sin(PI*u)*(1-u):mix(.62,0,ride**1.4)
 const low=max(.5*u*(1-ride),.95*ramp(t,F,F+.2)*(1-ramp(t,T5.release,T5.end-.06)))
 sceneBody(s,k,0,z+.2*ramp(t,T5.release,T5.end),(s.turn||0)*(1-ramp(t,0,.16)),dt,{still:true,air:(1-ramp(t,F-.06,F+.05))*.9,low,lift});k.prop.visible=false
 const tuck=ramp(t,F*.3,F*.8)*(1-ramp(t,F+.12,F+.3)),astride=ramp(t,F+.1,F+.3)
 bendBone(k.spine,side,-.2*tuck);k.root.updateMatrixWorld(true)
 const hip=spot3(k.hips)
 for(const i of [0,1]){
  const q2=i?1:-1
  poseLeg(k,i,hip.clone().add(sceneDir(s,q2*.17,-.5,.12)),sceneDir(s,q2*.3,.5,1),tuck)
  poseLeg(k,i,sceneAt(s,q2*.36,.12,z+(i?.16:-.1)),sceneDir(s,q2*.7,.3,1),astride)
 }
 const into=sceneDir(s,0,-mix(.55,1,ride),mix(.83,.16,ride)).normalize();m.into=into
 if(m.wound){
  const w=ramp(t,.02,F*.45)*(1-ramp(t,T5.release,T5.release+.3)),bow=ramp(t,F,F+.2)*(1-ramp(t,T5.pull,T5.pull+.25))
  bendBone(k.spine,side,-.5*bow);k.root.updateMatrixWorld(true)
  const shoulder=spot3(k.joints[1][0]),cock=shoulder.clone().add(sceneDir(s,.12,.42,.02)),strike=rampIn(t,F-.1,F+.03),pull=ramp(t,T5.pull-.04,T5.pull+.16)
  const back=mix(.15,.6,pull)+.018*sin(t*30)*ramp(t,F+.35,F+.45)*(1-ramp(t,T5.pull-.12,T5.pull-.04))
  const goal=cock.lerp(m.wound.clone().addScaledVector(into,-back),strike)
  poseArm(k,1,goal,sceneDir(s,1,.3,-.5),w)
  poseArm(k,0,goal.clone().addScaledVector(into,-.09).add(sceneDir(s,-.05,0,0)),sceneDir(s,-1,.3,-.5),w*.95)
  followPads(k);placeKnife(k,into)
 }
 return sceneAt(s,0,mix(1.05+.32*max(0,s.h-1)*(1-u),.6,q),mix(-.2,.55,q))
}
function slideFrame(s,k,a,t,dt,free,m){
 const T5=s.time,H=slideHit(s),q=clamp((t-H)/.36)**1.3,jolt=smooth((t-T5.contact)/.04)*Math.exp(-max(0,t-T5.contact)*6)
 if(!free){
  // Feet go out from under him along the slide, and he comes down face first.
  sceneBody(s,a,-.12*q,.55*q,victimTurn(s,t,min(.24,H)),dt,{still:true,tilt:-PI/2*q,lift:.17*q+.2*sin(PI*q)})
  const side=sceneDir(s,1,0,0)
  for(const [i,leg] of a.legs.entries()){bendBone(leg.thigh,side,(i?-.5:-.2)*sin(PI*q)-.1*jolt);bendBone(leg.shin,side,-(i?.9:.4)*sin(PI*q)-(i?.5:.1)*q)}
  bendBone(a.spine,side,.2*sin(PI*q)+.18*jolt);bendBone(a.head,side,.35*q+.3*jolt)
  a.root.updateMatrixWorld(true)
  m.wound=spot3(a.chest).addScaledVector(upAxis,.14).add(sceneDir(s,.06,0,0))
  // Arms reach for the ground, then lie beside the head.
  const c=spot3(a.chest)
  for(const i of [0,1]){const out=i?-1:1;poseArm(a,i,c.clone().add(sceneDir(s,out*.42,mix(-.3,-.06,q),-.32)),sceneDir(s,out,.2,.3),ramp(t,H+.04,H+.2))}
  settleVictim(a);loseRifle(s,a,t,H+.02,-.6,m)
 }
 m.into=new V(0,-1,0)
 const run=clamp(t/H),stop=ramp(t,H,H+.34),up=ramp(t,H+.36,H+.66)
 const z=t<H?mix(-s.gap,-.82,run):mix(-.82,-.7,stop),x=mix(.3*run,.58,stop)
 const sit=ramp(t,0,.1)*(1-up),low=max(sit,.95*(1-ramp(t,T5.release+.02,T5.end-.06)))
 sceneBody(s,k,x,z,(s.turn||0)*(1-ramp(t,0,.12))+PI/2*ramp(t,H+.2,H+.62),dt,{still:true,low,tilt:.5*sit,lift:-.14*sit});k.prop.visible=false
 if(sit>.01){
  const hip=spot3(k.hips)
  poseLeg(k,1,new V().copy(sceneAt(s,x-.28,.14,z+.78)),upAxis,sit)
  poseLeg(k,0,sceneAt(s,x-.1,.12,z+.34),sceneDir(s,-.6,1,.2),sit)
  poseArm(k,0,hip.clone().add(sceneDir(s,-.42,.02,-.3)),sceneDir(s,-1,.4,-.4),sit*.95)
  poseArm(k,1,hip.clone().add(sceneDir(s,.36,.42,.2)),sceneDir(s,1,-.4,-.3),sit*.95)
 }
 restArms(k,ramp(t,T5.release+.1,T5.release+.35))
 if(m.wound)groundStab(s,k,m.wound,t,T5,sceneDir(s,-1,0,0))
 followPads(k)
 return sceneAt(s,.1,mix(.8,.55,q),mix(-.4,-.45,q))
}

// ---- Co-op ----------------------------------------------------------------
function sceneRow(){
 const s=takedown
 if(!s?.kind||s.released)return
 return [sceneKinds.indexOf(s.kind),s.t,s.O.x,s.O.y,s.O.z,s.face,s.gap,s.spin,s.wall,s.h].map(v=>+v.toFixed(3))
}
function readScene(peer,m){
 const v=m.act,a=Number.isInteger(m.held)&&m.held>0?bodyActor(m.held)||null:null
 const ok=a&&Array.isArray(v)&&v.length===10&&v.every(n=>Number.isFinite(n)&&abs(n)<1e4)&&sceneKinds[v[0]]
  &&v[1]>=0&&v[1]<4&&v[6]>=0&&v[6]<3.2&&abs(v[7])<3.2&&v[8]>=0&&v[8]<2&&v[9]>=0&&v[9]<7.1
  &&hypot(a.root.position.x-v[2],a.root.position.z-v[4])<3.5&&abs(a.root.position.y-v[3])<2
 if(!ok){if(peer.scene)endPartnerScene(peer);return}
 if(peer.scene?.a!==a){
  if(peer.scene)endPartnerScene(peer)
  const s={kind:sceneKinds[v[0]],a,t:v[1],O:new V(v[2],v[3],v[4]),face:v[5],fwd:new V(-sin(v[5]),0,-cos(v[5])),gap:v[6],spin:v[7],wall:v[8],h:v[9],prior:{}}
  s.time=knifeScenes[s.kind].time(s);peer.scene=s
 }else if(abs(peer.scene.t-v[1])>.25)peer.scene.t=v[1]
}
function endPartnerScene(peer){
 const s=peer.scene;peer.scene=null
 if(s.a.hp>0){s.a.root.rotation.x=0;s.a.lowPose=s.a.airPose=0;s.a.root.position.y=stairY(s.a.root.position.x,s.a.root.position.z,s.O.y)}
 peer.root.rotation.x=0;peer.lowPose=peer.airPose=0
 if(peer.killKnife)peer.killKnife.visible=false
}
function partnerScene(dt){
 const s=basinPeer?.scene
 if(!s)return
 if(!basin?.duo||basinPeer.hp<=0||s.a.hp<=0){endPartnerScene(basinPeer);return}
 s.t=min(s.time.release,s.t+dt)
 knifeScenes[s.kind].frame(s,basinPeer,s.a,s.t,0,false,s.prior)
 if(s.t>=s.time.contact&&!s.stabbed){s.stabbed=true;flurryBlood(s.a,s.prior.wound,s.prior.into,false)}
 if(s.t>=s.time.pull&&!s.pulled){s.pulled=true;flurryBlood(s.a,s.prior.wound,s.prior.into,true)}
}
