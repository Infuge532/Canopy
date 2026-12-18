// Knife kills. A frontal stab cycles through four first-person takes, and an
// enemy caught from behind is taken down in third person. Damage, range and
// cooldown stay in encounter.js and game.js. Times are seconds, keys sit on the
// project's 60 fps grid.
const f60=n=>n/60
// First-person takes. p is the hand in view space, d the direction of the blade
// point and r its roll. `aim` moves the contact point away from the heart.
const knifeTakes={
 // Reverse grip, wound up over the left shoulder and swung outward.
 backhand:{delay:f60(15),windup:f60(9),reverse:true,aim:[-.04,.15],
  prep:{p:[-.17,-.05,-.36],d:[-.7,.55,-.4],r:-.5},strike:{p:[-.04,-.07,-.43],d:[.46,.3,-.84],r:-.7},
  out:{p:[.24,-.1,-.37],d:[.75,.2,-.62],r:-.8},off:[.04,-.07,.05],offRoll:.2,strain:[.012,-.012]},
 // Reverse grip, raised high and driven down behind the collarbone.
 overhead:{delay:f60(17),windup:f60(10),reverse:true,aim:[.05,.135],
  prep:{p:[.2,.2,-.34],d:[-.05,.42,-.9],r:.1},strike:{p:[.09,.1,-.42],d:[-.2,-.7,-.69],r:.15},
  out:{p:[.2,.13,-.35],d:[-.1,-.35,-.93],r:.1},off:[.1,.1,-.07],offRoll:-.22,strain:[0,-.02]},
 // Low hold, stepped in under the ribs while the free hand takes the shoulder.
 gut:{delay:f60(14),windup:f60(8),reverse:false,aim:[-.01,-.13],
  prep:{p:[.25,-.31,-.27],d:[-.1,.12,-.98],r:-.9},strike:{p:[.1,-.2,-.42],d:[-.3,.5,-.81],r:-1.15},
  out:{p:[.22,-.27,-.3],d:[-.25,.3,-.9],r:-.85},off:[.12,.2,-.12],offRoll:-.3,strain:[0,.022]}
}
const knifeNames=['heart',...Object.keys(knifeTakes)]
let knifeBag=['heart'],knifeLast=null,knifeSpun=0
function resetKnifeKills(){endTakedown();nextKnifeTake.full=false;knifeBag=['heart'];knifeLast=null}
function shuffled(list){
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list
}
// The next take is only used up by a stab that lands. The heart comes first,
// then every take plays once before any repeats, never twice in a row.
function nextKnifeTake(){
 if(!knifeBag.length){
  knifeBag=shuffled(knifeLast==='heart'&&!nextKnifeTake.full?Object.keys(knifeTakes):knifeNames.slice())
  nextKnifeTake.full=true
  if(knifeBag[0]===knifeLast)knifeBag.push(knifeBag.shift())
 }
 const kind=knifeBag[0],take=knifeTakes[kind]
 if(!take)return {kind,...nextContactStyle()}
 return {kind,style:0,delay:take.delay,lockAt:take.delay,holdTime:.47+.1*Math.random()}
}
function knifeLanded(fx){knifeLast=fx.kind;if(knifeBag[0]===fx.kind)knifeBag.shift()}
function knifeAmount(a){return basin?.guest||Campaign.guest()?110:max(110,a.hp)}

const bladePoint=new V(0,0,-1)
function bladeTurn(d,r){
 const dir=new V(...d).normalize()
 return new T.Quaternion().setFromAxisAngle(dir,r).multiply(new T.Quaternion().setFromUnitVectors(bladePoint,dir))
}
// Turn the fist end for end around the handle. The wrist stays on its side, so
// the forearm follows and the point leaves by the little finger.
function turnGrip(w){
 const g=blade.userData.flex
 if(!g)return
 const base=turnGrip.base??={q:g.quaternion.clone(),p:g.position.clone(),cuff:rightCuff.clone()}
 if(w===knifeSpun)return
 knifeSpun=w
 const turn=new T.Quaternion().setFromAxisAngle(new V(base.cuff.x,base.cuff.y,0).normalize(),PI*w)
 g.quaternion.copy(turn).multiply(base.q)
 g.position.copy(base.p).applyQuaternion(turn)
 rightCuff.copy(base.cuff).applyQuaternion(turn)
}
function knifeTakePose(hand,off,fx){
 const take=knifeTakes[fx.kind]
 if(!take){turnGrip(0);return false}
 const t=fx.age,back=withdrawal(fx),rest={p:hand.position.clone(),q:hand.quaternion.clone()}
 const key=k=>({p:new V(...take[k].p),q:bladeTurn(take[k].d,take[k].r)})
 const prep=key('prep'),hit=key('strike'),out=key('out')
 const blend=(a,b,w)=>{hand.position.lerpVectors(a.p,b.p,w);hand.quaternion.slerpQuaternions(a.q,b.q,w)}
 const leave=fx.contact?back/.17:back/.13,home=fx.contact?(back-.17)/.35:(back-.09)/.21
 if(t<take.windup)blend(rest,prep,smooth(t/take.windup))
 else if(t<take.delay){
  // Accelerate into the contact and bow the path so the fist swings.
  const u=(t-take.windup)/(take.delay-take.windup)
  blend(prep,hit,u*u*(1.6-.6*u));hand.position.z+=.035*sin(PI*u)
 }else if(home>0)blend(out,rest,smooth(home))
 else blend(hit,out,smooth(leave))
 const gripIn=smooth(t/(take.windup*.8)),gripOut=1-smooth(home/.8)
 turnGrip(take.reverse?gripIn*gripOut:0)
 const reach=smooth((t-take.windup*.6)/.16)*(1-smooth(home))
 off.position.add(new V(...take.off).multiplyScalar(reach));off.rotateZ(take.offRoll*reach)
 bladeCover.value=0
 if(fx.contact){
  const strain=(fx.tension||0)*(1-smooth(back/.1)),shiver=(sin(20*t)*.014+sin(31.7*t)*.007)*strain
  hand.position.x+=take.strain[0]*strain;hand.position.y+=take.strain[1]*strain
  hand.rotateZ(shiver);hand.rotateX(.05*strain)
  const snap=smooth((back-.064)/max(.06,fx.detachTime-.064))
  bladeCover.value=(.72-.047*strain)*smooth((t-take.delay)/.07)*(1-snap)
 }
 return true
}
// How the body takes each stab. The shared recoil in troops.js runs first.
function knifeReaction(a,fx,recoil,brace,drag){
 const take=knifeTakes[fx.kind]
 if(!take)return
 const side=new V(1,0,0).applyQuaternion(a.root.quaternion)
 if(fx.kind==='gut'){
  bendBone(a.spine,side,-.2*brace-.08*drag);bendBone(a.chest,side,-.16*brace)
  bendBone(a.head,side,-.22*brace+.2*recoil);a.hips.position.y+=.03*recoil
 }else if(fx.kind==='overhead'){
  bendBone(a.spine,side,.1*recoil-.06*brace);bendBone(a.head,side,.24*recoil)
  bendBone(a.chest,new V(0,0,1).applyQuaternion(a.root.quaternion),.15*brace)
  a.hips.position.y-=.05*brace+.04*drag
 }else{
  bendBone(a.spine,upAxis,-.16*recoil-.1*brace);bendBone(a.chest,upAxis,-.2*recoil-.1*brace)
  bendBone(a.head,upAxis,-.34*recoil-.16*brace)
  bendBone(a.head,new V(0,0,1).applyQuaternion(a.root.quaternion),-.2*brace)
 }
}

// ---------------------------------------------------------------------------
// Takedown from behind.
const cutTime={hook:f60(8),lock:f60(38),blade:f60(62),cut:f60(76),open:f60(91),sag:f60(96),drop:f60(132),home:f60(140),end:f60(174)}
const takedownGap=.33
let takedown=null,knifeStandIn=null
// An enemy that has not noticed you cannot see behind its back while you crouch,
// walk or stand still. Running, shooting or an earlier sighting gives you away.
function unseenBehind(a,b){
 if(b!==player&&b!==basinPeer||Ambush.active||a.attending===b||b.vel.length()>3.4)return false
 if(b===player&&elapsed-(craftState.shotAt??-9)<2)return false
 const v=b.root.position.clone().sub(a.root.position);v.y=0
 const d=v.length()
 return d>.01&&-(v.x*sin(a.root.rotation.y)+v.z*cos(a.root.rotation.y))/d<-.2
}
function takedownTarget(){
 if(state!=='play'||weapon!==1||unarmed||carrying||meleeFX||player.hp<=0||jump||rolling||traversal||restingAt||collapse||useFX||swap>0||stride.low||stride.slide||stride.swim||Campaign.cinematic)return null
 const p=player.root.position,look=new V(-sin(yaw),0,-cos(yaw))
 let best=null,near=1.8
 for(const a of everybody()){
  if(a===player||a.hp<=0||a.fall||!a.root.visible||a.partner||a.ally||a.partnerHeld||a.condition?.yielded)continue
  const v=a.root.position.clone().sub(p)
  if(abs(v.y)>.45)continue
  v.y=0
  const d=v.length()
  if(d>=near||d<.01)continue
  v.multiplyScalar(1/d)
  const face=new V(-sin(a.root.rotation.y),0,-cos(a.root.rotation.y))
  if(v.dot(face)<.45||v.dot(look)<.6)continue
  const spot=a.root.position.clone().addScaledVector(face,-takedownGap)
  if(wallRay(p.clone().addScaledVector(upAxis,1.2),v,d)<d-.1||!travelClear(spot.x,stairY(spot.x,spot.z,p.y),spot.z,1.6,false))continue
  best=a;near=d
 }
 return best
}
function prepareTakedown(model){
 const saved=seed,a=soldier(model);actors.pop();seed=saved
 a.root.visible=a.shadow.visible=a.prop.visible=false;a.root.name='Takedown stand-in'
 knifeStandIn=a
}
function takedownBody(){
 const a=Campaign.active&&typeof StoryCast!=='undefined'?StoryCast.actor('player',0):knifeStandIn
 a.prop.visible=false;a.vel.set(0,0,0);a.lowPose=a.airPose=a.strideSpeed=0
 return a
}
function heldKnife(a){
 if(!a.killKnife){a.killKnife=group(scene);fieldKnife(a.killKnife);a.killKnife.visible=false}
 return a.killKnife
}
function beginTakedown(){
 const a=takedownTarget()
 if(!a)return false
 const k=takedownBody(),p=player.root.position
 holsterToken();sanitize();reload=zoom=inspection=0;player.vel.set(0,0,0);a.vel.set(0,0,0);a.flare=a.reaction=0;a.target=null
 meleeFX={age:0,held:a,contact:false,checked:true,kind:'throat'}
 const face=a.root.rotation.y,fwd=new V(-sin(face),0,-cos(face)),spot=a.root.position.clone().addScaledVector(fwd,-takedownGap).addScaledVector(new V(-fwd.z,0,fwd.x),-.13)
 spot.y=stairY(spot.x,spot.z,p.y)
 const turn=yaw-face
 takedown={a,k,fx:meleeFX,t:0,round,generation:a.generation,face,fwd,from:p.clone(),spot,
  turn:Math.atan2(sin(turn),cos(turn)),eye:camera.position.clone(),look:camera.quaternion.clone(),fov:camera.fov,prior:{}}
 pickTakedownView(takedown)
 k.root.position.copy(p);k.root.rotation.set(0,yaw,0,'YXZ')
 player.root.visible=player.shadow.visible=overlay.visible=false
 k.root.visible=k.shadow.visible=true
 noise(620,.13,.2);noise(1900,.05,.12,.05)
 return true
}
// Frame the pair from the front quarter with the clearest line.
function pickTakedownView(s){
 const c=s.a.root.position.clone().addScaledVector(s.fwd,-.12);c.y+=1.43
 let best=-Infinity
 for(const [i,angle] of [.5,.85,-.5,-.85,1.4,-1.4].entries()){
  const dir=new V(-sin(s.face+angle),.06,-cos(s.face+angle)).normalize(),r=1.6
  const room=min(r,obstacle(c,dir,r+.2)-.2)
  const score=room/r-.7*fieldHealth.leafCover(c,c.clone().addScaledVector(dir,r))-.045*i
  if(score>best){best=score;s.angle=angle;s.radius=max(.9,room)}
 }
 s.center=c
}
function stepTakedown(dt){
 const s=takedown,{a,k}=s
 if(s.round!==round||meleeFX!==s.fx||!s.released&&(a.hp<=0||a.generation!==s.generation)){endTakedown();return}
 s.t+=dt;s.fx.age=s.t
 const t=s.t,p=player.root.position
 p.lerpVectors(s.from,s.spot,smooth(t/.3))
 yaw=s.face+s.turn*(1-smooth(t/.3));pitch=-.5
 player.root.rotation.y=yaw;player.vel.set(0,0,0)
 k.root.position.copy(p);k.root.rotation.y=yaw
 k.vel.copy(s.fwd).multiplyScalar(t<.3?1.2:0)
 if(!s.released){a.vel.set(0,0,0);a.root.rotation.y=s.face}
 takedownFrame(k,a,t,dt,s.released,s.prior)
 const neck=s.prior.neck
 if(t>=cutTime.lock-.2&&!s.grab){s.grab=true;noise(430,.3,.16);noise(1500,.1,.1,.03);tone(150,90,.16,.12)}
 if(t>=cutTime.cut&&!s.cut){s.cut=true;shake=.006;contactAudio();noise(5200,.12,.16,.01,.1);startThroatBlood(a,neck,s.fwd)}
 if(s.cut&&!s.released)throatBlood(a,neck,s.fwd,t,dt,s.prior)
 if(t>=cutTime.drop&&!s.released){
  s.released=true;s.fx.held=false;a.lowPose=0
  a.closeContact=true;a.vel.copy(s.fwd).multiplyScalar(.5)
  damage(a,knifeAmount(a),player,neck.clone());releaseClothFX(a)
  roomSound(a.root.position,'sit')
 }
 takedownCamera(s)
 $('hud').hidden=true
 const near=camera.position.distanceTo(k.head.getWorldPosition(new V()))<.62&&(t<.5||t>cutTime.home)
 k.root.visible=k.shadow.visible=!near
 if(near)heldKnife(k).visible=false
 if(t>=cutTime.end)endTakedown()
}
function takedownCamera(s){
 const t=s.t,out=smooth(t/.62),home=smooth((t-cutTime.home)/(cutTime.end-cutTime.home-.03)),w=out*(1-home)
 const eyeHome=player.root.position.clone();eyeHome.y+=1.645*stance
 // Swing around the pair on an arc, so the lens never cuts through a body.
 const from=home>0?eyeHome:s.eye,rel=from.clone().sub(s.center)
 const r0=hypot(rel.x,rel.z),a0=Math.atan2(-rel.x,-rel.z)-s.face
 let start=Math.atan2(sin(a0),cos(a0))
 if(Math.sign(start)!==Math.sign(s.angle))start+=TAU*Math.sign(s.angle)
 const settle=s.angle-Math.sign(s.angle)*.12*smooth(t/2.2)
 const angle=s.face+mix(start,settle,w),push=.16*smooth((t-.7)/.6)
 const r=mix(r0,s.radius-push,w)+.45*sin(PI*w)*(s.radius>1.4?1:.3)
 const goal=new V(s.center.x-sin(angle)*r,s.center.y+mix(rel.y,.1,w),s.center.z-cos(angle)*r)
 const origin=s.center.clone()
 camera.position.copy(w>.02&&w<.999||w>=.999?cameraSweep(origin,goal):goal)
 const aimAt=s.center.clone();aimAt.y-=.04+.22*smooth((t-cutTime.sag)/.6)
 const view=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,aimAt,upAxis))
 const first=home>0?new T.Quaternion().setFromEuler(new T.Euler(pitch,s.face,0,'YXZ')):s.look
 camera.quaternion.slerpQuaternions(first,view,home>0?1-smooth(home):smooth(t/.34))
 if(shake)camera.rotateZ(shake*(Math.random()-.5)*(prefs.motion??1))
 camera.fov=mix(home>0?prefs.fov??80:s.fov,52,w);camera.updateProjectionMatrix()
}
function endTakedown(keepHidden=false){
 const s=takedown
 if(!s)return
 takedown=null
 s.k.root.visible=s.k.shadow.visible=heldKnife(s.k).visible=false;s.k.lowPose=0
 if(!s.released)s.a.lowPose=0
 if(meleeFX===s.fx)meleeFX=null
 fireWait=max(fireWait,.2);shoot=false
 if(keepHidden||player.hp<=0||collapse)return
 player.root.visible=player.shadow.visible=overlay.visible=true
 $('hud').hidden=hideHUD||state!=='play'
}

// Pose both bodies for time t. Pure animation, also used for a partner's kill.
const cutPath=[ // seconds, right / up / forward from the neck, blade point
 [0,.3,-.62,-.1,-.1,.1,1],[f60(24),.4,-.42,.1,-.3,.5,.8],[cutTime.blade-.06,.27,.0,.2,-.96,.16,-.1],
 [cutTime.cut,.2,.025,.165,-.96,.14,-.16],[cutTime.open,.42,.07,.16,-.82,.35,.35],
 [f60(108),.46,-.2,.05,-.4,.1,.9],[cutTime.drop,.36,-.5,0,-.2,-.2,.95],[cutTime.end,.3,-.6,-.1,-.1,.1,1]]
function cutSample(t){
 let i=0;while(i<cutPath.length-2&&t>cutPath[i+1][0])i++
 const a=cutPath[i],b=cutPath[i+1],u=clamp((t-a[0])/(b[0]-a[0]))
 // The draw is the one fast, linear move.
 const w=a[0]===cutTime.cut?1-(1-u)**2:smooth(u)
 return a.slice(1).map((v,j)=>mix(v,b[j+1],w))
}
function poseArm(a,i,goal,pole,w){
 if(w<=.001)return
 const [arm,fore,hand]=a.joints[i],keep=hand.quaternion.clone()
 const wrist=hand.getWorldPosition(new V())
 solveBodyChain(a,{thigh:arm,shin:fore,foot:hand},i,arm.getWorldPosition(new V()),fore.getWorldPosition(new V()),wrist,
  wrist.clone().lerp(goal,w),pole.clone(),hand.getWorldQuaternion(new T.Quaternion()))
 hand.quaternion.copy(keep);hand.updateMatrixWorld(true)
}
function takedownFrame(k,a,t,dt,free,memo){
 const face=k.root.rotation.y,f=new V(-sin(a.hp>0?a.root.rotation.y:face),0,-cos(a.hp>0?a.root.rotation.y:face))
 const r=new V(-f.z,0,f.x),at=(o,x,y,z)=>o.clone().addScaledVector(r,x).addScaledVector(upAxis,y).addScaledVector(f,z)
 const hook=smooth((t-cutTime.hook)/(cutTime.lock-cutTime.hook)),loose=smooth((t-cutTime.drop+.06)/.3)
 const cut=smooth((t-cutTime.cut-.05)/.2),sag=smooth((t-cutTime.sag)/.62),hold=hook*(1-cut)
 if(!free){
  // The victim: dragged back and up, fighting the arm, then folding.
  a.lowPose=.95*sag
  animateActor(a,dt,0)
  const kick=hold*(1-smooth((t-cutTime.blade)/.2)*.6),jolt=sin(t*23)*.5+sin(t*37+1)*.5
  bendBone(a.spine,r,.11*hook-.05*sag);bendBone(a.chest,r,.1*hook-.1*sag+.03*kick*jolt)
  bendBone(a.chest,upAxis,.07*kick*sin(t*17))
  bendBone(a.neck,r,.14*hook-.1*cut);bendBone(a.head,r,.26*hook-.5*sag-.1*cut+.04*kick*jolt)
  bendBone(a.head,f,.06*kick*sin(t*19)+.22*sag)
  a.root.updateMatrixWorld(true)
  memo.neck=a.neck.getWorldPosition(new V()).addScaledVector(upAxis,.045)
  const n=memo.neck
  for(const [i,[,,,s]] of a.joints.entries()){
   // Both hands claw at the arm, then go to the throat, then drop.
   const goal=at(n,s<0?-.13:.15,(s<0?-.1:-.2)+.014*kick*sin(t*29+i*2),.17).lerp(at(n,s*.045,-.03,.135),cut).lerp(at(n,s*.27,-.62,.06),smooth((t-cutTime.sag-.12)/.4))
   poseArm(a,i,goal,at(new V(),s*.9,-.75,.25),smooth((t-cutTime.hook-.1)/.26))
  }
  if(a.helmet){const h=a.root.worldToLocal(a.head.getWorldPosition(new V()));a.helmet.position.copy(h).add(new V(0,.143,-.026));a.helmet.rotation.x=.4*hook-.6*sag}
  followPads(a)
  // The rifle slips out of the hands and lands beside the boots.
  if(a.prop.visible){
   memo.gun??={p:a.prop.position.clone(),q:a.prop.quaternion.clone()}
   const u=max(0,t-cutTime.hook-.12),y=max(.07,memo.gun.p.y-4.6*u*u),down=smooth(u/.5)
   a.prop.position.set(memo.gun.p.x+.2*down,y,memo.gun.p.z-.1*down)
   a.prop.quaternion.copy(memo.gun.q).slerp(new T.Quaternion().setFromEuler(new T.Euler(0,.7,1.5)),down)
   if(u>.5&&!memo.clatter){memo.clatter=true;roomSound(a.root.position,'stop')}
  }
 }
 const n=memo.neck
 if(!n)return
 // The killer: steps in, hooks the left arm around the neck, then draws the blade.
 k.lowPose=.6*sag*(1-loose)
 animateActor(k,dt,k.vel.length());k.prop.visible=false
 bendBone(k.spine,r,-.05*hook*(1-loose)-.08*sag*(1-loose))
 bendBone(k.chest,upAxis,(.1*hook-.2*cut)*(1-loose))
 bendBone(k.head,r,-.16*hook*(1-loose));bendBone(k.head,f,-.12*hold)
 k.root.updateMatrixWorld(true)
 poseArm(k,0,at(n,.07,-.07,.12),at(new V(),-.75,-.5,.45),hook*(1-loose))
 const [x,y,z,dx,dy,dz]=cutSample(t),wr=smooth(t/.22)*(1-smooth((t-cutTime.drop-.1)/.4))
 poseArm(k,1,at(n,x,y,z),at(new V(),.9,-.45,-.15),wr)
 followPads(k)
 const knife=heldKnife(k),hand=k.joints[1][2],tip=k.skin.getObjectByName('mixamorigRightHandMiddle1')
 const w=hand.getWorldPosition(new V()),g=w.clone()
 if(tip)g.add(tip.getWorldPosition(new V()).sub(w).multiplyScalar(.85))
 const point=at(new V(),dx,dy,dz).normalize(),spine=f.clone().addScaledVector(point,-f.dot(point))
 if(spine.lengthSq()<.02)spine.copy(upAxis).addScaledVector(point,-upAxis.dot(point))
 spine.normalize()
 const zAxis=point.clone().negate()
 knife.position.copy(g);knife.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(spine.clone().cross(zAxis),spine,zAxis))
 knife.visible=k.root.visible
}

// Blood follows the Impact effects setting like every other wound.
function startThroatBlood(a,neck,f){
 contactSpray(neck.clone().addScaledVector(f,.08),true)
 if(!prefs.effects||!a.webbing)return
 const from=neck.clone().addScaledVector(f,.9).addScaledVector(upAxis,-.13)
 const hit=new T.Raycaster(from,f.clone().negate(),0,1.2).intersectObject(a.webbing,false)[0]
 if(!hit?.barycoord)return
 const rest=new V(),v=new V(),w=hit.barycoord.toArray()
 ;[hit.face.a,hit.face.b,hit.face.c].forEach((id,i)=>rest.addScaledVector(v.fromBufferAttribute(a.webbing.geometry.attributes.position,id),w[i]))
 startClothFX(a,rest)
}
function throatBlood(a,neck,f,t,dt,memo){
 const mode=prefs.effects|0,age=t-cutTime.cut
 if(!mode||age>.85)return
 memo.bloodClock=(memo.bloodClock||0)+dt
 if(memo.bloodClock<.03)return
 memo.bloodClock=0
 // Pulses that weaken as the body goes limp.
 const pulse=(.45+.55*max(0,sin(age*17)))*(1-age/.95),r=new V(-f.z,0,f.x)
 for(let i=0,count=Math.ceil((mode>1?8:3)*pulse);i<count;i++){
  const v=f.clone().multiplyScalar(fxr(.5,2.6)*pulse+.2).addScaledVector(r,fxr(-.5,.75));v.y=fxr(-.3,1.1)*pulse
  bloodDrop(neck.clone().addScaledVector(f,.08).addScaledVector(r,fxr(-.05,.05)),v,fxr(.003,mode>1?.009:.005))
 }
 if(mode>1&&Math.random()<.3){const d=fxr(.35,1.1);queueSplat(neck.x+f.x*d+r.x*fxr(-.3,.3),neck.z+f.z*d+r.z*fxr(-.3,.3),fxr(.08,.2),.3)}
}

// Co-op: the sync packet carries only the victim (already there) and the time.
function takedownRow(){return takedown&&!takedown.released?+takedown.t.toFixed(3):undefined}
function readTakedown(peer,m){
 const t=m.cut
 if(!Number.isFinite(t)||t<0||t>cutTime.end||!Number.isInteger(m.held)||!(m.held>0&&bodyActor(m.held))){peer.kill=null;return}
 const a=bodyActor(m.held)
 if(peer.kill?.a!==a)peer.kill={a,t,memo:{}}
 else if(abs(peer.kill.t-t)>.25)peer.kill.t=t
}
function partnerTakedown(dt){
 const s=basinPeer?.kill
 if(!s){if(basinPeer?.killKnife?.visible){basinPeer.killKnife.visible=false;basinPeer.lowPose=0}return}
 if(!basin?.duo||basinPeer.hp<=0||s.a.hp<=0){basinPeer.kill=null;return}
 s.t=min(cutTime.drop,s.t+dt)
 // Both bodies were already advanced this tick, so only their pose is redone.
 takedownFrame(basinPeer,s.a,s.t,0,false,s.memo)
 if(s.t>=cutTime.cut){
  const f=new V(-sin(s.a.root.rotation.y),0,-cos(s.a.root.rotation.y))
  if(!s.cut){s.cut=true;startThroatBlood(s.a,s.memo.neck,f)}
  throatBlood(s.a,s.memo.neck,f,s.t,dt,s.memo)
 }
}
