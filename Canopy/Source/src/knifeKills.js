// Knife kills. A stab from the front starts one of five first-person flurries,
// each ending in a kick, or a rifle counter, leg sweep or neck spin. Every one
// plays before any repeats. Wall pin, slide kill and drop kill follow from where
// you stand. Damage, range and cooldown stay in encounter.js and game.js. Times
// are seconds, keys sit on the project's 60 fps grid.
const f60=n=>n/60
// A flurry is one continuous move. p is the hand in view space, d the direction
// of the blade point, r its roll and g the grip (1 is reversed, point down).
// Each stab draws back to `cock` and drives to its own hit; `aims` are across
// and up from the middle of his chest.
const gripped=(p,d,r,g=0)=>({p,d,r,g})
const handPoses={
 cock:gripped([.25,-.23,-.25],[-.14,.1,-.98],-.75),high:gripped([.09,-.13,-.44],[-.3,.28,-.91],-.7),low:gripped([.1,-.21,-.43],[-.26,.16,-.95],-1),
 // Reversed: wound up over the left shoulder and swung outward.
 backCock:gripped([-.17,-.05,-.34],[-.7,.55,-.4],-.5,1),backHigh:gripped([-.03,-.07,-.44],[.46,.3,-.84],-.7,1),backLow:gripped([0,-.16,-.43],[.5,.06,-.86],-.55,1),
 // Reversed: raised above the head and driven down.
 pickCock:gripped([.2,.2,-.32],[-.05,.42,-.9],.1,1),pickHit:gripped([.09,.08,-.43],[-.2,-.7,-.69],.15,1),pickLeft:gripped([.02,.07,-.43],[-.34,-.66,-.67],.3,1),
 // Short and low, in under the vest.
 gutCock:gripped([.23,-.3,-.27],[-.1,.14,-.98],-.9),gutHit:gripped([.1,-.21,-.42],[-.3,.45,-.84],-1.15)
}
const flurryStyles={
 // Point forward: chest, stomach, chest, stomach.
 flurry:{stabs:[24,39,54,69],wind:7,stay:4,cock:['cock'],hits:['high','low','high','low'],aims:[[.07,.03],[-.03,-.2],[-.07,.02],[.05,-.23]]},
 // Five backhands across his chest and ribs.
 backhand:{stabs:[24,37,50,63,77],wind:6,stay:3,cock:['backCock'],hits:['backHigh','backLow','backHigh','backLow','backHigh'],aims:[[.06,.07],[-.05,-.16],[-.08,.03],[.07,-.2],[0,.06]],turn:-1,off:[.06,.08,-.04]},
 // Three heavy ones from overhead that drive him down.
 overhead:{stabs:[26,46,66],wind:9,stay:4,cock:['pickCock'],hits:['pickHit','pickLeft','pickHit'],aims:[[.09,.12],[-.08,.1],[.03,.07]],heavy:1.5},
 // Six fast ones to the stomach at close quarters.
 gut:{stabs:[22,32,42,52,62,73],wind:5,stay:4,cock:['gutCock'],hits:['gutHit'],aims:[[-.02,-.2],[.05,-.24],[-.06,-.17],[.03,-.21],[-.03,-.25],[.02,-.18]],heavy:.75},
 // Two forehands, flip the knife, two backhands.
 switch:{stabs:[23,37,58,72],wind:7,stay:4,cock:['cock','cock','backCock','backCock'],hits:['high','low','backHigh','backLow'],aims:[[.06,.02],[-.02,-.21],[-.06,.07],[.06,-.14]]}
}
const atIndex=(list,i)=>list[i%list.length]
const flurryPlans=Object.fromEntries(Object.entries(flurryStyles).map(([name,s])=>{
 const last=s.stabs.at(-1),first=handPoses[s.cock[0]],[x,y,z]=first.p
 // The hand keeps moving through the grab: it dips on the way to the first draw.
 const keys=[[f60(9),{...first,p:[x-.05*Math.sign(x),y-.08,z-.07]}]]
 for(const [i,n] of s.stabs.entries()){
  const hit=handPoses[atIndex(s.hits,i)]
  keys.push([f60(n-s.wind),handPoses[atIndex(s.cock,i)]],[f60(n),hit,true],[f60(n+s.stay),hit])
 }
 // Twist the last one, rip it out, and tuck the knife away while the boot goes in.
 const end=keys.at(-1)[1]
 keys.push([f60(last+7),{...end,r:end.r-.45}],[f60(last+13),gripped([.27,-.2,-.24],[.05,.3,-.95],-.9)],[f60(last+32),gripped([.31,-.15,-.33],[-.2,.65,-.73],-.5)])
 return [name,{...s,keys,stabs:s.stabs.map(f60),rest:f60(s.stay+1),twist:f60(last+7),out:f60(last+13),chamber:f60(last+19),kick:f60(last+26),plant:f60(last+32),end:f60(last+50)}]
}))
const flurryGap=1.1
// `delay` is the grab. A combo runs on its own clock from there.
const knifeTakes={
 ...Object.fromEntries(Object.keys(flurryPlans).map(k=>[k,{combo:true,delay:f60(9),aim:[0,-.1],lockAt:flurryPlans[k].stabs[0]}])),
 // Catch the rifle, shove it aside and stab in under the open arm.
 counter:{combo:true,delay:f60(9),aim:[.04,-.04],lockAt:f60(29)}
}
const knifeNames=[...Object.keys(knifeTakes),'sweep','neckspin']
let knifeBag=[],knifeLast=null,knifeSpun=0,knifeWant=0
function resetKnifeKills(){endTakedown();throatBleeds.length=0;knifeBag=[];knifeLast=null;knifeWant=0}
function shuffled(list){
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list
}
// A kill is only used up when it lands. Everything in the bag plays once before
// any repeats, never twice in a row.
function nextKnifeTake(ready=sceneReady){
 if(!knifeBag.length){
  knifeBag=shuffled(knifeNames.slice())
  if(knifeBag[0]===knifeLast)knifeBag.push(knifeBag.shift())
 }
 // Scene kills need someone in reach and room to fall. Without that, take the
 // next stab in the bag and leave the scene for later.
 let kind=null,scene=null
 for(const name of knifeBag){
  if(knifeScenes[name]&&!(scene=ready(name)))continue
  kind=name;break
 }
 if(scene)return {kind,scene}
 kind??=shuffled(Object.keys(knifeTakes).filter(n=>n!==knifeLast))[0]
 const take=knifeTakes[kind]
 return {kind,combo:true,style:0,delay:take.delay,lockAt:take.lockAt}
}
function knifeLanded(fx){knifeLast=fx.kind;const i=knifeBag.indexOf(fx.kind);if(i>=0)knifeBag.splice(i,1)}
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
 if(!fx.combo){turnGrip(0);return false}
 if(fx.kind==='counter'){turnGrip(0);counterPose(hand,off,fx)}else flurryPose(hand,off,fx)
 return true
}
// Follow a list of [time, pose, strike] keys from rest, through them and back.
function followKeys(hand,keys,t,end){
 const rest={p:hand.position.clone(),q:hand.quaternion.clone(),g:0}
 const key=k=>({p:new V(...k.p),q:bladeTurn(k.d,k.r),g:k.g||0})
 const blend=(a,b,w)=>{hand.position.lerpVectors(a.p,b.p,w);hand.quaternion.slerpQuaternions(a.q,b.q,w);turnGrip(mix(a.g,b.g,w))}
 const last=keys.at(-1)
 let i=0;while(i<keys.length&&t>=keys[i][0])i++
 if(!i)blend(rest,key(keys[0][1]),smooth(t/keys[0][0]))
 else if(i<keys.length){
  // Strikes accelerate into the contact; everything else eases.
  const a=keys[i-1],b=keys[i],u=(t-a[0])/(b[0]-a[0])
  blend(key(a[1]),key(b[1]),b[2]?u*u*(1.6-.6*u):smooth(u))
 }else blend(key(last[1]),rest,smooth((t-last[0])/(end-last[0])))
}
function flurryPose(hand,off,fx){
 const t=fx.age,P=flurryPlans[fx.kind]
 bladeCover.value=0;fx.lock=0
 // Nobody there: one thrust at the air, then back to rest.
 followKeys(hand,fx.contact||t<f60(9)?P.keys:[P.keys[0],[f60(15),P.keys[2][1],true]],t,fx.contact?P.end:f60(30))
 // The free hand holds him by the shoulder until the kick.
 const reach=smooth((t-f60(2))/f60(7))*(1-smooth(fx.contact?(t-P.chamber)/f60(8):(t-f60(14))/f60(12)))
 off.position.add(new V(...P.off||[.13,.19,-.12]).multiplyScalar(reach));off.rotateZ(-.3*reach)
 if(!fx.contact||!fx.held)return
 const k=P.stabs.findLastIndex(s=>t>=s-f60(3))
 if(k<0)return
 const s=P.stabs[k],final=k===P.stabs.length-1,leave=final?P.twist:s+P.rest-f60(1)
 fx.lock=smooth((t-s+f60(3))/f60(3))*(1-smooth((t-leave)/f60(5)))
 bladeCover.value=.7*smooth((t-s+f60(1))/f60(3))*(1-smooth((t-leave)/f60(5)))
 if(final&&t>s)hand.rotateZ(.02*sin(34*t)*fx.lock)
 off.position.z+=.03*reach*fx.lock
}
// He is turned face on, and you step to arm's length.
function holdFacing(fx,dt){
 const a=fx.held,t=fx.age,p=player.root.position
 shoot=false;player.vel.set(0,0,0);a.vel.set(0,0,0);stride.waiting=0;$('pullCue').hidden=true
 const to=a.root.position.clone().sub(p);to.y=0
 const gap=to.length();if(gap>.01)to.multiplyScalar(1/gap);else to.set(-sin(yaw),0,-cos(yaw))
 fx.toward=to
 // Turn him face on, and close or open the distance to a leg's length.
 const face=Math.atan2(to.x,to.z),spin=(fx.spin??=Math.atan2(sin(a.root.rotation.y-face),cos(a.root.rotation.y-face)))
 a.root.rotation.y=face+spin*(1-smooth((t-f60(9))/f60(12)))
 const move=clamp(gap-flurryGap,-1.9*dt,1.9*dt),x=p.x+to.x*move,z=p.z+to.z*move
 if(abs(move)>.0005&&travelClear(x,stairY(x,z,p.y),z,1.6,false)){p.x=x;p.z=z}
}
// Counter: first-person hands, rifle and timing.
const counterTime={shove:f60(21),stab:f60(29),twist:f60(40),out:f60(48),end:f60(77)}
const counterKeys=[[f60(9),handPoses.cock],[f60(21),{p:[.27,-.2,-.24],d:[-.2,.12,-.97],r:-.9}],[f60(29),{p:[.13,-.12,-.45],d:[-.36,.2,-.91],r:-1},true],
 [f60(40),{p:[.13,-.11,-.45],d:[-.36,.26,-.89],r:-1.5}],[f60(48),{p:[.3,-.14,-.27],d:[-.1,.4,-.91],r:-.8}]]
function counterPose(hand,off,fx){
 const t=fx.age,T4=counterTime
 bladeCover.value=0;fx.lock=0
 followKeys(hand,fx.contact||t<f60(9)?counterKeys:[counterKeys[0],[f60(15),counterKeys[2][1],true]],t,fx.contact?T4.end-f60(6):f60(30))
 // The free hand takes the barrel, sweeps it out to the left and holds it there.
 const reach=smooth((t-f60(1))/f60(8))*(1-smooth(fx.contact?(t-T4.out)/f60(14):(t-f60(14))/f60(12))),shove=smooth((t-f60(10))/f60(11))
 off.position.add(new V(mix(.2,-.03,shove),mix(.12,.1,shove),mix(-.14,-.1,shove)).multiplyScalar(reach));off.rotateZ(mix(.15,-.55,shove)*reach)
 if(!fx.contact||!fx.held)return
 fx.lock=smooth((t-T4.stab+f60(3))/f60(3))*(1-smooth((t-T4.twist)/f60(5)))
 bladeCover.value=.72*smooth((t-T4.stab+f60(1))/f60(3))*(1-smooth((t-T4.twist)/f60(5)))
 if(t>T4.stab)hand.rotateZ(.018*sin(33*t)*fx.lock)
}
function stepCounter(fx,dt){
 holdFacing(fx,dt)
 const a=fx.held,t=fx.age,T4=counterTime,to=fx.toward
 fx.tension=.1+.6*smooth((t-T4.stab)/f60(12))
 if(t>=f60(11)&&!fx.caught){fx.caught=true;shake=.008;noise(2100,.09,.16);noise(760,.12,.2,.01);tone(620,380,.06,.08)}
 if(t>=T4.stab-f60(4)&&!fx.aimed){fx.aimed=true;fx.patch=garmentPatch(a,a.chest.getWorldPosition(new V()),knifeTakes.counter.aim)}
 if(t>=T4.stab&&!fx.stabs){fx.stabs=1;if(fx.patch.rest)startClothFX(a,fx.patch.rest);contactAudio();shake=.013;hit=.08}
 if(t>=T4.twist+f60(2)){
  const at=garmentPoint(fx.patch)
  releaseClothFX(a);pullAudio();flurryBlood(a,at,to,true)
  fx.held=false;fx.lastPosition=null;fx.releaseAt=t;fx.detachTime=0
  a.closeContact=true;a.vel.copy(to).multiplyScalar(1.6)
  damage(a,knifeAmount(a),player,at)
 }
}
// His rifle follows the hand that has it. Called from pose() in troops.js.
function shoveRifle(a,fx,age=fx.age){
 const w=smooth((age-f60(10))/f60(11))
 a.prop.rotation.y-=1.05*w;a.prop.rotation.x-=.25*w;a.prop.position.x+=.17*w;a.prop.position.y-=.05*w
}
// Runs in place of the single-stab timing in encounter.js while he is held.
function stepFlurry(fx,dt){
 if(fx.kind==='counter')return stepCounter(fx,dt)
 holdFacing(fx,dt)
 const a=fx.held,t=fx.age,P=flurryPlans[fx.kind],count=P.stabs.length,to=fx.toward,next=fx.stabs||0
 fx.tension=.16+.7*smooth((t-P.stabs[count-1])/f60(9))
 // Pick the spot just before the blade gets there, so it can home in on it.
 if(next<count&&t>=P.stabs[next]-f60(4)&&fx.aimed!==next){
  fx.aimed=next;fx.patch=garmentPatch(a,a.chest.getWorldPosition(new V()),P.aims[next])
 }
 if(next<count&&t>=P.stabs[next]){
  fx.stabs=next+1
  if(fx.patch.rest)startClothFX(a,fx.patch.rest)
  contactAudio();shake=.011*(P.heavy||1);hit=.08
 }
 for(const [i,s] of P.stabs.entries()){
  const final=i===count-1
  if(t>=(final?P.twist:s+P.rest)&&(fx.pulled||0)===i){
   fx.pulled=i+1;stabWound(a,P.aims[i]);flurryBlood(a,garmentPoint(fx.patch),to,final);releaseClothFX(a);bladeFilm.value=1
   if(final)pullAudio();else noise(1650,.08,.09,0,.1)
  }
 }
 if(t>=P.kick){
  const at=garmentPoint(fx.patch)
  fx.held=false;fx.lastPosition=null;fx.releaseAt=t;fx.detachTime=0;shake=.022
  noise(190,.2,.4,0,.1);noise(720,.12,.2,.01);tone(120,48,.2,.22)
  a.closeContact=true;a.vel.copy(to).multiplyScalar(3)
  damage(a,knifeAmount(a),player,at);kickAway(a,to)
 }
}
// The boot takes the top of the body further than the feet, so he leaves the
// ground and goes over on his back.
function kickAway(a,to){
 const f=a.fall
 if(!f)return
 const g=solidY(a.root.position.x,a.root.position.z,a.root.position.y)
 for(const n of f.body){
  const h=clamp((n.p.y-g)/1.7),v=to.clone().multiplyScalar(2.1+3.5*h);v.y=.9+.5*h
  n.old.copy(n.p).addScaledVector(v,-dollFixedDt)
 }
}
// Every stab leaves its own hole where it went in.
function stabWound(a,aim){
 if((prefs.effects|0)<2||!a.skin)return
 const hit=stabAnchor(a,aim)
 if(hit)makeHole(bleedState(a).exits,a.root,hit,false)
}
// The first surface the blade meets along its line, whatever it is: shirt,
// webbing, a pouch or a sleeve.
function stabAnchor(a,aim){
 if(!a.webbing)return null
 a.root.updateMatrixWorld(true)
 const center=a.chest.getWorldPosition(new V()),side=new V(1,0,0).applyQuaternion(camera.quaternion)
 center.addScaledVector(side,aim[0]);center.y+=aim[1]-.024
 const from=camera.position.clone();from.y=center.y+clamp((from.y-center.y)*.62,-.21,.24)
 const hit=new T.Raycaster(from,center.clone().sub(from).normalize(),0,3).intersectObject(a.webbing,false)[0]
 if(!hit?.barycoord)return null
 const f=[hit.face.a,hit.face.b,hit.face.c],w=hit.barycoord.clone()
 return {o:hit.object,f,w,part:clothZone(hit.object,hit.face,w)}
}
function flurryBlood(a,at,to,big){
 if(!at||!isFinite(at.x+at.y+at.z))return
 contactSpray(at,big)
 if(!prefs.effects)return
 const r=new V(-to.z,0,to.x)
 for(let i=0,n=(prefs.effects>1?9:4)*(big?2:1);i<n;i++){
  const v=to.clone().multiplyScalar(fxr(-1.6,-.3)).addScaledVector(r,fxr(-.7,.9));v.y=fxr(-.2,1.2)
  bloodDrop(at.clone().addScaledVector(to,-.04),v,fxr(.003,.008))
 }
}
// 0 to 1 while the view tips down to show the kick.
function kickView(fx){const P=flurryPlans[fx?.kind];return P&&fx.contact?smooth((fx.age-P.twist)/f60(14))*(1-smooth((fx.age-P.plant)/f60(16))):0}
// The player's own right leg: knee up, boot out into his stomach, back down.
function kickLeg(body){
 const fx=meleeFX,T4=flurryPlans[fx?.kind]
 if(!T4||!fx.toward||fx.age<T4.twist||stride.prone>.3)return
 const t=fx.age,f=fx.toward,r=new V(-f.z,0,f.x),leg=body.legs[1]
 body.root.updateMatrixWorld(true)
 // Lean back from the waist, which also keeps the vest out of the view.
 const back=smooth((t-T4.twist-f60(4))/f60(9))*(1-smooth((t-T4.plant-f60(4))/f60(16)))
 bendBone(body.spine,r,.5*back);bendBone(body.chest,r,.3*back)
 const w3=b=>b.getWorldPosition(new V()),hip=w3(leg.thigh),knee=w3(leg.shin),ankle=w3(leg.foot)
 const at=(x,y,z)=>player.root.position.clone().addScaledVector(r,x).addScaledVector(upAxis,y).addScaledVector(f,z)
 const up=smooth((t-T4.out)/(T4.chamber-T4.out)),u=clamp((t-T4.chamber)/(T4.kick-T4.chamber)),out=u*u*(3-2*u)*(1-smooth((t-T4.plant)/f60(8)))
 const down=smooth((t-T4.plant-f60(5))/f60(12)),w=up*(1-down)
 const goal=ankle.clone().lerp(at(.1,.62,.28).lerp(at(.05,1.03,.86),out),w)
 const sole=leg.foot.getWorldQuaternion(new T.Quaternion()).premultiply(new T.Quaternion().setFromAxisAngle(r,(.35+.95*out)*w))
 solveBodyChain(body,leg,1,hip,knee,ankle,goal,f.clone().addScaledVector(upAxis,1.1),sole)
 leg.lock=null;body.root.updateMatrixWorld(true)
}
// How the body takes each stab. The shared recoil in troops.js runs first.
function knifeReaction(a,fx,recoil,brace,drag){
 const side=new V(1,0,0).applyQuaternion(a.root.quaternion)
 if(fx.kind==='counter'){
  const t=fx.age,open=smooth((t-f60(10))/f60(11)),jolt=smooth((t-counterTime.stab)/.04)*Math.exp(-max(0,t-counterTime.stab)*7)
  bendBone(a.spine,upAxis,-.3*open);bendBone(a.chest,upAxis,-.22*open)
  bendBone(a.chest,side,-.22*jolt);bendBone(a.head,side,.22*jolt-.2*brace);bendBone(a.spine,side,-.12*brace)
  return
 }
 const P=flurryPlans[fx.kind]
 if(!P)return
 const heavy=P.heavy||1
 let fold=0
 for(const [i,s] of P.stabs.entries()){
  const t=fx.age-s
  if(t<0)break
  const jolt=smooth(t/.035)*Math.exp(-t*9)*heavy,[x,y]=P.aims[i],low=y<-.1
  fold+=.22/P.stabs.length*smooth(t/.2)
  // He folds over a low one, rocks back from a high one, and turns with it.
  bendBone(a.spine,side,low?-.3*jolt:.13*jolt);bendBone(a.chest,upAxis,(P.turn||(x<0?-1:1))*(low?.12:.2)*jolt)
  bendBone(a.head,side,(low?-.26:.3)*jolt);a.hips.position.y-=.012*jolt*heavy
 }
 bendBone(a.spine,side,-fold);bendBone(a.head,side,-.6*fold)
}

// ---------------------------------------------------------------------------
// Takedown on the dressing key, close to an enemy, from any side and with any
// weapon out. An enemy who faces you is spun around into the headlock.
// The blade goes in at cut, is dragged across the throat to open, sawn back
// and through again, then ripped out before the body is let go at drop.
const cutTime={hook:f60(8),lock:f60(38),blade:f60(60),cut:f60(70),open:f60(116),saw:f60(150),sag:f60(118),rip:f60(166),drop:f60(214),home:f60(224),end:f60(258)}
const takedownGap=.33,takedownReach=2.2,spinTime=.36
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
function takedownTarget(reach=takedownReach,sliding=false){
 if(state!=='play'||takedown||carrying||meleeFX||exchange||clinch||cutting||placement||pickupTime>0||bearGrip||breachBusy()||basin?.paused||player.hp<=0||jump||rolling||traversal||restingAt||collapse||useFX||swap>0||stride.low||stride.slide&&!sliding||stride.swim||Campaign.cinematic)return null
 const p=player.root.position,look=new V(-sin(yaw),0,-cos(yaw))
 let best=null,near=reach
 for(const a of everybody()){
  if(a===player||a.hp<=0||a.fall||!a.root.visible||a.partner||a.ally||a.villager&&Mango.active||a.partnerHeld||a.condition?.yielded)continue
  const v=a.root.position.clone().sub(p)
  if(abs(v.y)>.7)continue
  v.y=0
  const d=v.length()
  if(d>=near||d<.01)continue
  v.multiplyScalar(1/d)
  if(v.dot(look)<.6)continue
  const spot=a.root.position.clone().addScaledVector(v,-takedownGap)
  if(wallRay(p.clone().addScaledVector(upAxis,1.2),v,d)<d-.1||!travelClear(spot.x,stairY(spot.x,spot.z,p.y),spot.z,1.6,false))continue
  best=a;near=d
 }
 return best
}
// A click a moment too early still counts: the slide or jump keeps looking for
// someone until it is over, and a jump that finds nobody ends in a stab.
function wantLunge(){knifeWant=elapsed+.7}
function stepLunge(){
 if(knifeWant<=elapsed||takedown||meleeFX||weapon!==1||unarmed)return
 if(stride.slide>0){if(beginScene(slideReady()))knifeWant=0}
 else if(jump>0){if(beginScene(dropReady()))knifeWant=0}
 else{knifeWant=0;stride.block=0;attack();shoot=false}
}
// Somebody close enough ahead to be worth waiting for in the air.
function lungeAhead(reach=5){
 const p=player.root.position
 return everybody().some(a=>{
  if(a===player||a.hp<=0||a.fall||!a.root.visible||a.partner||a.ally||a.condition?.yielded)return false
  const x=a.root.position.x-p.x,z=a.root.position.z-p.z,d=hypot(x,z)
  return d<reach&&p.y-a.root.position.y>-.5&&(d<.6||-(x*sin(yaw)+z*cos(yaw))/d>.6)
 })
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
 const to=a.root.position.clone().sub(p),face=Math.atan2(-to.x,-to.z),fwd=new V(-sin(face),0,-cos(face)),spot=a.root.position.clone().addScaledVector(fwd,-takedownGap).addScaledVector(new V(-fwd.z,0,fwd.x),-.13)
 spot.y=stairY(spot.x,spot.z,p.y)
 const turn=yaw-face,spin=a.root.rotation.y-face
 takedown={a,k,fx:meleeFX,t:0,round,generation:a.generation,face,fwd,from:p.clone(),spot,
  turn:Math.atan2(sin(turn),cos(turn)),spin:Math.atan2(sin(spin),cos(spin)),eye:camera.position.clone(),look:camera.quaternion.clone(),fov:camera.fov,prior:{}}
 pickTakedownView(takedown)
 k.root.position.copy(p);k.root.rotation.set(0,yaw,0,'YXZ')
 player.root.visible=player.shadow.visible=overlay.visible=false
 k.root.visible=k.shadow.visible=true
 noise(620,.13,.2);noise(1900,.05,.12,.05)
 return true
}
// A campfire on the line to the lens would wash out the whole shot.
function fireInView(c,dir,r){
 for(const o of fieldObjects.values())if(o.type==='fire'&&!o.owner){
  const x=o.position.x-c.x,z=o.position.z-c.z,t=clamp((x*dir.x+z*dir.z)/r,0,1.25)*r
  if(abs(o.position.y-c.y)<2&&hypot(x-dir.x*t,z-dir.z*t)<.8)return 1
 }
 return 0
}
// Frame the pair from the front quarter with the clearest line.
function pickTakedownView(s,angles=[.5,.85,-.5,-.85,1.4,-1.4],r=1.6){
 const c=s.center||s.a.root.position.clone().addScaledVector(s.fwd,-.12)
 if(!s.center)c.y+=1.43
 let best=-Infinity
 for(const [i,angle] of angles.entries()){
  const dir=new V(-sin(s.face+angle),s.rise?s.rise/r:.06,-cos(s.face+angle)).normalize()
  const room=min(r,obstacle(c,dir,r+.2)-.2)
  const score=room/r-.7*fieldHealth.leafCover(c,c.clone().addScaledVector(dir,r))-.045*i-(s.kind?fireInView(c,dir,room):0)
  if(score>best){best=score;s.angle=angle;s.radius=max(.9,room)}
 }
 s.center=c
}
function stepTakedown(dt){
 if(takedown.kind)return stepScene(dt)
 const s=takedown,{a,k}=s
 if(s.round!==round||meleeFX!==s.fx||!s.released&&(a.hp<=0||a.generation!==s.generation)){endTakedown();return}
 s.t+=dt;s.fx.age=s.t
 const t=s.t,p=player.root.position
 p.lerpVectors(s.from,s.spot,smooth(t/.3))
 yaw=s.face+s.turn*(1-smooth(t/.3));pitch=-.5
 player.root.rotation.y=yaw;player.vel.set(0,0,0)
 k.root.position.copy(p);k.root.rotation.y=yaw
 k.vel.copy(s.fwd).multiplyScalar(t<.3?1.2:0)
 if(!s.released){a.vel.set(0,0,0);a.root.rotation.y=s.face+s.spin*(1-smooth(t/spinTime))}
 takedownFrame(k,a,t,dt,s.released,s.prior)
 const neck=s.prior.neck
 if(t>=cutTime.lock-.2&&!s.grab){s.grab=true;noise(430,.3,.16);noise(1500,.1,.1,.03);tone(150,90,.16,.12)}
 if(t>=cutTime.cut&&!s.cut){s.cut=true;shake=.012;bladeFilm.value=1;contactAudio();noise(5200,.12,.16,.01,.1);startThroatBlood(a,neck,s.fwd)}
 // Each pass of the blade is heard and felt; then the breath turns to gurgling.
 for(const d of cutDraws)if(t>=d&&!(s.draws??=new Set).has(d)){s.draws.add(d);shake=.011;noise(780,.17,.34,0,.1,false,2);noise(3300,.07,.24,.03,.1)}
 if(s.cut&&t>cutTime.sag&&t<cutTime.drop&&t-(s.gurgle??0)>.3){s.gurgle=t;noise(fxr(170,320),.09,.2,0,0,false,9)}
 if(s.cut&&!s.released)throatBlood(a,neck,s.fwd,t,dt,s.prior)
 if(t>=cutTime.drop&&!s.released){
  s.released=true;s.fx.held=false;a.lowPose=0
  a.closeContact=true;a.vel.copy(s.fwd).multiplyScalar(.5)
  damage(a,knifeAmount(a),player,neck.clone());releaseClothFX(a);bleedThroat(a)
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
 const t=s.t,clock=s.time||cutTime,out=smooth(t/(clock.swing||.62)),home=smooth((t-clock.home)/(clock.end-clock.home-.03)),w=out*(1-home)
 const eyeHome=player.root.position.clone();eyeHome.y+=1.645*stance
 // Swing around the pair on an arc, so the lens never cuts through a body.
 const from=home>0?eyeHome:s.eye,rel=from.clone().sub(s.center)
 const r0=hypot(rel.x,rel.z),a0=Math.atan2(-rel.x,-rel.z)-s.face
 let start=Math.atan2(sin(a0),cos(a0))
 if(Math.sign(start)!==Math.sign(s.angle))start+=TAU*Math.sign(s.angle)
 const settle=s.angle-Math.sign(s.angle)*.12*smooth(t/2.2)
 const angle=s.face+mix(start,settle,w),push=.16*smooth((t-.7)/.6)
 const r=mix(r0,s.radius-push,w)+.45*sin(PI*w)*(s.radius>1.4?1:.3)
 const goal=new V(s.center.x-sin(angle)*r,s.center.y+mix(rel.y,s.rise??.1,w),s.center.z-cos(angle)*r)
 const origin=s.center.clone()
 camera.position.copy(w>.02&&w<.999||w>=.999?cameraSweep(origin,goal):goal)
 const aimAt=s.center.clone();if(!s.kind)aimAt.y-=.04+.22*smooth((t-cutTime.sag)/.6)
 const view=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,aimAt,upAxis))
 const first=home>0?new T.Quaternion().setFromEuler(new T.Euler(pitch,s.homeFace??s.face,0,'YXZ')):s.look
 camera.quaternion.slerpQuaternions(first,view,home>0?1-smooth(home):smooth(t/.34))
 if(shake)camera.rotateZ(shake*(Math.random()-.5)*(prefs.motion??1))
 const close=s.kind?0:smooth((t-cutTime.blade+.15)/.35)*(1-smooth((t-cutTime.rip)/.45))
 camera.fov=mix(home>0?prefs.fov??80:s.fov,52-11*close,w);camera.updateProjectionMatrix()
}
function endTakedown(keepHidden=false){
 const s=takedown
 if(!s)return
 takedown=null
 s.k.root.visible=s.k.shadow.visible=heldKnife(s.k).visible=false;s.k.lowPose=0
 s.k.airPose=0;s.k.root.rotation.x=0
 if(!s.released){
  s.a.lowPose=0
  if(s.kind&&s.a.hp>0){s.a.airPose=0;s.a.root.rotation.x=0;s.a.root.position.y=stairY(s.a.root.position.x,s.a.root.position.z,s.O.y)}
 }
 if(meleeFX===s.fx)meleeFX=null
 fireWait=max(fireWait,.2);shoot=false
 if(keepHidden||player.hp<=0||collapse)return
 player.root.visible=player.shadow.visible=overlay.visible=true
 $('hud').hidden=hideHUD||state!=='play'
}

// Pose both bodies for time t. Pure animation, also used for a partner's kill.
const cutPath=[ // seconds, right / up / forward from the neck, blade point
 [0,.3,-.62,-.1,-.1,.1,1],[f60(24),.4,-.42,.1,-.3,.5,.8],
 // Up beside the left side of the throat, then the point bites in.
 [cutTime.blade-.06,.02,.07,.25,-.96,.16,-.1],[cutTime.blade,-.02,.04,.16,-.95,.1,-.25],
 [cutTime.cut,.02,.03,.085,-.9,.05,-.42],
 // A slow, deep drag across, back again, and through a second time.
 [f60(100),.2,.022,.074,-.92,.02,-.38],[cutTime.open,.34,.015,.078,-.95,0,-.3],
 [f60(134),.17,.022,.072,-.93,.03,-.36],[cutTime.saw,.37,.004,.08,-.95,-.02,-.3],
 // Ripped out forward, then the arm drops away.
 [cutTime.rip,.5,-.1,.2,-.5,.1,.85],[cutTime.drop,.36,-.5,0,-.2,-.2,.95],[cutTime.end,.3,-.6,-.1,-.1,.1,1]]
const cutDraws=new Set([cutTime.cut,f60(100),f60(134),cutTime.saw])
function cutSample(t){
 let i=0;while(i<cutPath.length-2&&t>cutPath[i+1][0])i++
 const a=cutPath[i],b=cutPath[i+1],u=clamp((t-a[0])/(b[0]-a[0]))
 // The draws are the hard, even moves; everything else eases.
 const w=cutDraws.has(a[0])?1-(1-u)**1.6:smooth(u)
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
  // The head is wrenched back to open the throat, and the body bucks with every pass.
  const pass=smooth((t-cutTime.cut+.05)/.12)*(1-smooth((t-cutTime.saw-.1)/.3)),buck=pass*(sin(t*31)*.6+sin(t*47+2)*.4)
  bendBone(a.chest,r,.05*buck);bendBone(a.chest,f,.04*pass*sin(t*13))
  bendBone(a.neck,r,.14*hook+.08*pass-.1*cut*(1-pass));bendBone(a.head,r,.26*hook+.14*pass-.5*sag-.1*cut*(1-pass)+.04*kick*jolt+.05*buck)
  bendBone(a.head,f,.06*kick*sin(t*19)+.22*sag)
  a.root.updateMatrixWorld(true)
  memo.neck=a.neck.getWorldPosition(new V()).addScaledVector(upAxis,.045)
  const n=memo.neck
  for(const [i,[,,,s]] of a.joints.entries()){
   // Both hands claw at the arm, then grab at the collar under the cut, then drop.
   const goal=at(n,s<0?-.13:.15,(s<0?-.1:-.2)+.014*kick*sin(t*29+i*2),.17).lerp(at(n,s*.12,-.1,.1),cut).lerp(at(n,s*.27,-.62,.06),smooth((t-cutTime.sag-.12)/.4))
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
 placeKnife(k,at(new V(),dx,dy,dz).normalize(),f)
}
// Seat the knife in the right fist with its point along `point`.
function placeKnife(k,point,f=new V(0,0,-1).applyQuaternion(k.root.quaternion)){
 const knife=heldKnife(k),hand=k.joints[1][2],tip=k.skin.getObjectByName('mixamorigRightHandMiddle1')
 const w=hand.getWorldPosition(new V()),g=w.clone()
 if(tip)g.add(tip.getWorldPosition(new V()).sub(w).multiplyScalar(.85))
 point=point.clone().normalize()
 const spine=f.clone().addScaledVector(point,-f.dot(point))
 if(spine.lengthSq()<.02)spine.copy(upAxis).addScaledVector(point,-upAxis.dot(point))
 spine.normalize()
 const zAxis=point.clone().negate()
 knife.position.copy(g);knife.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(spine.clone().cross(zAxis),spine,zAxis))
 knife.visible=k.root.visible
}

// Blood follows the Impact effects setting like every other wound.
function startThroatBlood(a,neck,f){
 a.throatCut=null
 contactSpray(neck.clone().addScaledVector(f,.08),true)
 const mode=prefs.effects|0
 if(!mode)return
 // The open cut itself, on the skin at the front of the throat.
 if(mode>1&&a.skin){
  a.root.updateMatrixWorld(true)
  const hit=skinHit(a.root,new T.Ray(neck.clone().addScaledVector(f,.45).addScaledVector(upAxis,.03),f.clone().negate()),.6)
  if(hit){const m=makeHole(bleedState(a).exits,a.root,hit,true);m.throat=true;m.reveal=0;a.throatCut=m}
 }
 if(!a.webbing)return
 const from=neck.clone().addScaledVector(f,.9).addScaledVector(upAxis,-.13)
 const hit=new T.Raycaster(from,f.clone().negate(),0,1.2).intersectObject(a.webbing,false)[0]
 if(!hit?.barycoord)return
 const rest=new V(),v=new V(),w=hit.barycoord.toArray()
 ;[hit.face.a,hit.face.b,hit.face.c].forEach((id,i)=>rest.addScaledVector(v.fromBufferAttribute(a.webbing.geometry.attributes.position,id),w[i]))
 startClothFX(a,rest)
}
function throatBlood(a,neck,f,t,dt,memo){
 const mode=prefs.effects|0,age=t-cutTime.cut,m=a.throatCut
 // The cut opens behind the blade on the first pass.
 if(m)m.reveal=max(m.reveal,t>=cutTime.open?1:clamp((cutSample(t)[0]-.02)/.3))
 if(!mode||t>cutTime.drop+.05)return
 memo.bloodClock=(memo.bloodClock||0)+dt
 if(memo.bloodClock<.03)return
 memo.bloodClock=0
 // Heartbeat spurts over a steady pour, weaker as the body goes limp.
 const r=new V(-f.z,0,f.x),open=m?max(.25,m.reveal):clamp(age/.6)
 const beat=max(0,sin(age*9.5))**3,fade=1-.55*smooth((t-cutTime.sag)/(cutTime.drop-cutTime.sag))
 const pulse=(.35+.95*beat)*fade,full=mode>1
 const at=neck.clone().addScaledVector(f,.065).addScaledVector(upAxis,.02)
 for(let i=0,count=Math.ceil((full?12:4)*pulse);i<count;i++){
  const side=fxr(-.06,.06)*open,v=f.clone().multiplyScalar(fxr(.3,1.9)*pulse+.12).addScaledVector(r,side*7+fxr(-.3,.3))
  v.y=fxr(-.6,.9)*pulse
  bloodDrop(at.clone().addScaledVector(r,side),v,fxr(.0025,full?.008:.005))
 }
 if(!full)return
 // A sheet pouring down over the chest.
 for(let i=0;i<3;i++)bloodDrop(at.clone().addScaledVector(r,fxr(-.05,.05)*open),new V(f.x*.25,-fxr(.2,.9),f.z*.25),fxr(.004,.009))
 if(Math.random()<.45){const d=fxr(.15,1.1);queueSplat(neck.x+f.x*d+r.x*fxr(-.3,.3),neck.z+f.z*d+r.z*fxr(-.3,.3),fxr(.08,.24),.3)}
}
// After the body drops the cut keeps pumping for a few seconds, slowing with
// the heart, and the pool under the head spreads.
const throatBleeds=[]
function bleedThroat(a){
 if(!(prefs.effects|0)||throatBleeds.some(b=>b.a===a))return
 throatBleeds.push({a,m:a.throatCut,age:0,beat:0,clock:0,pool:0})
}
function handThroat(m,made){for(const b of throatBleeds)if(b.m===m){b.m=made;b.a=null}}
function tickThroats(dt){
 const mode=prefs.effects|0
 for(let i=throatBleeds.length-1;i>=0;i--){
  const b=throatBleeds[i],o=b.m?.obj
  b.age+=dt
  if(b.age>8.5||!mode||b.a&&(b.a.hp>0||!b.a.root.visible)||b.m&&!o?.parent){throatBleeds.splice(i,1);continue}
  b.clock+=dt
  if(b.clock<.045)continue
  const step=b.clock;b.clock=0
  let at,n
  if(o?.visible){o.updateWorldMatrix(true,false);at=o.getWorldPosition(new V());n=new V(0,0,1).transformDirection(o.matrixWorld)}
  else if(b.a?.neck){at=b.a.neck.getWorldPosition(new V());n=upAxis.clone()}
  else continue
  if(camera.position.distanceToSquared(at)>bleedRange*bleedRange)continue
  // The heart slows from about 100 to 40 beats a minute, and each beat weakens.
  b.beat+=step*mix(1.7,.65,clamp(b.age/7))
  const strength=Math.exp(-b.age/3.1),spurt=max(0,sin(b.beat*TAU))**4*strength,full=mode>1
  for(let k=0,count=Math.round((full?10:3)*spurt+.7*strength);k<count;k++){
   const v=n.clone().multiplyScalar(fxr(.3,1.6)*(.4+spurt));v.x+=fxr(-.25,.25);v.y+=fxr(.05,.5)*spurt;v.z+=fxr(-.25,.25)
   bloodDrop(at.clone().addScaledVector(n,.01),v,fxr(.003,full?.01:.005))
  }
  if(full&&Math.random()<.5)bloodDrop(at,new V(fxr(-.05,.05),-.2,fxr(-.05,.05)),fxr(.003,.006))
  // The pool spreads out from under the neck.
  if(full&&b.age>b.pool*.7+.4){b.pool++;queueSplat(at.x+fxr(-.08,.08)+n.x*.1,at.z+fxr(-.08,.08)+n.z*.1,min(.55,.14+.045*b.pool),0)}
 }
}

// Co-op: the sync packet carries only the victim (already there) and the time.
function takedownRow(){return takedown&&!takedown.kind&&!takedown.released?+takedown.t.toFixed(3):undefined}
function readTakedown(peer,m){
 const t=m.cut
 if(!Number.isFinite(t)||t<0||t>cutTime.end||!Number.isInteger(m.held)||!(m.held>0&&bodyActor(m.held))){peer.kill=null;return}
 const a=bodyActor(m.held)
 if(peer.kill?.a!==a)peer.kill={a,t,memo:{},facing:a.root.rotation.y}
 else if(abs(peer.kill.t-t)>.25)peer.kill.t=t
}
function partnerTakedown(dt){
 const s=basinPeer?.kill
 if(!s){if(basinPeer?.killKnife?.visible&&!basinPeer.knifeSeen){basinPeer.killKnife.visible=false;basinPeer.lowPose=0}return}
 if(!basin?.duo||basinPeer.hp<=0||s.a.hp<=0){if(s.cut&&s.a.hp<=0)bleedThroat(s.a);basinPeer.kill=null;return}
 s.t=min(cutTime.drop,s.t+dt)
 // The victim turns its back to the killer here too.
 const face=basinPeer.root.rotation.y,spin=s.facing-face
 s.a.root.rotation.y=face+Math.atan2(sin(spin),cos(spin))*(1-smooth(s.t/spinTime))
 // Both bodies were already advanced this tick, so only their pose is redone.
 takedownFrame(basinPeer,s.a,s.t,0,false,s.memo)
 if(s.t>=cutTime.cut){
  const f=new V(-sin(s.a.root.rotation.y),0,-cos(s.a.root.rotation.y))
  if(!s.cut){s.cut=true;startThroatBlood(s.a,s.memo.neck,f)}
  throatBlood(s.a,s.memo.neck,f,s.t,dt,s.memo)
 }
}
