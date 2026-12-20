// Knife takedowns between players. The host checks a request and sends one
// start: who, which move, one shared spot and facing, and when. Every machine,
// the victim's and an onlooker's included, then plays the story kills from
// knifeKills.js and knifeScenes.js from that spot. They are pure poses for a
// time t, so nothing else has to be sent until the victim's own machine, which
// owns that player's health, reports the death.
const DuelKills=(()=>{
 const REACH=1.8,LIMIT=1.8,BLEND=.15
 // The slow throat cut is squeezed to fit a match: [seconds, clip seconds].
 const squeeze=[[0,0],[.34,cutTime.lock],[.68,cutTime.cut],[1.02,cutTime.open],[1.2,cutTime.rip],[1.46,cutTime.drop],[LIMIT,cutTime.end]]
 const moves=['throat','neckspin','wall','sweep']
 let s=null,bag=[],ask=null,serial=0
 const busy=id=>!!s&&(s.kid===id||s.vid===id)
 const mine=()=>!!s&&!s.over&&(s.kid===Arena.me||s.vid===Arena.me)
 const body=id=>id===Arena.me?takedownBody():Arena.room?.players.get(id)?.avatar
 const clock=s=>s.kind?s.time:{contact:cutTime.cut,release:cutTime.drop,end:cutTime.end}
 function warp(s,u){
  if(s.kind)return u*s.rate
  let i=0;while(i<squeeze.length-2&&u>squeeze[i+1][0])i++
  const [a,x]=squeeze[i],[b,y]=squeeze[i+1];return mix(x,y,clamp((u-a)/(b-a)))
 }

 // ---- Asking, on the attacker's machine ------------------------------------
 const behind=(from,to,facing,limit)=>{const x=to.x-from.x,z=to.z-from.z,d=hypot(x,z)||1;return (-x*sin(facing)-z*cos(facing))/d>limit}
 function target(){
  if(!Arena.live()||Arena.locked()||s||ask||state!=='play'||weapon!==1||unarmed||carrying||meleeFX||jump||rolling||traversal||collapse||useFX||swap>0||stride.low||stride.slide||stride.swim)return null
  const p=player.root.position
  let best=null,near=REACH
  for(const a of Arena.foes()){
   const v=a.root.position,d=hypot(v.x-p.x,v.z-p.z)
   if(d>=near||abs(v.y-p.y)>.6||d>.3&&!behind(p,v,yaw,.6)||!behind(p,v,a.root.rotation.y,.5))continue
   best=a;near=d
  }
  return best
 }
 function ambush(){
  const a=target()
  if(!a)return false
  // Reach for him at once. The stab itself waits for the host's answer.
  inspection=0;shoot=false;fireWait=.52;ask={wait:.6}
  meleeFX={age:0,held:false,contact:false,...nextKnifeTake(),checked:true};noise(840,.19,.17,.044,.16)
  const m={t:'grab',v:a.who.id,life:a.generation}
  if(Arena.room.isHost)judge(m,Arena.me);else Arena.room.link.send(m)
  return true
 }
 // Refused, or no answer: it was an ordinary stab.
 function refused(){if(!ask)return;ask=null;if(player.hp>0&&!s&&Arena.live())resolveAttack(true)}

 // ---- Judging, on the host --------------------------------------------------
 const at=id=>{
  if(id===Arena.me)return {p:player.root.position,yaw,hp:player.hp,life:Arena.life,age:elapsed-Arena.born}
  const a=Arena.room.players.get(id)?.avatar
  return a&&{p:a.root.position,yaw:a.root.rotation.y,hp:a.hp,life:a.generation,age:elapsed-(a.bornAt??elapsed)}
 }
 function plan(kind,k,v){
  const to=v.p.clone().sub(k.p);to.y=0
  const gap=to.length();if(gap>.05)to.multiplyScalar(1/gap);else to.set(-sin(k.yaw),0,-cos(k.yaw))
  const face=Math.atan2(-to.x,-to.z)
  if(kind!=='throat')return sceneSetup(kind,{root:{position:v.p,rotation:{y:v.yaw}}},k.p,k.yaw)
  const spot=v.p.clone().addScaledVector(to,-takedownGap)
  return travelClear(spot.x,stairY(spot.x,spot.z,k.p.y),spot.z,1.6,false)?{O:v.p.clone(),face,gap,spin:wrapTurn(v.yaw-face),wall:0,h:0}:null
 }
 function judge(m,id){
  const no=()=>{if(id===Arena.me)refused();else Arena.room.link.send({t:'nograb'},id)}
  const r=Arena.room,k=at(id),v=at(m.v)
  // A little slack: the attacker saw everybody a moment ago.
  if(!Arena.live()||s||!k||!v||r.players.get(id).team===r.players.get(m.v).team||k.hp<=0||v.hp<=0||v.life!==m.life||v.age<1.5)return no()
  const d=hypot(v.p.x-k.p.x,v.p.z-k.p.z),eyes=k.p.clone();eyes.y+=1.2
  if(d>REACH+.5||abs(v.p.y-k.p.y)>.7||!behind(k.p,v.p,v.yaw,.3))return no()
  if(d>.1&&wallRay(eyes,new V(v.p.x-k.p.x,0,v.p.z-k.p.z).normalize(),d)<d-.1)return no()
  // A different kill each time, skipping any there is no room for.
  if(!bag.length){bag=shuffled([...moves]);if(bag[0]===judge.last)bag.push(bag.shift())}
  let c=null,kind
  for(kind of bag)if(c=plan(kind,k,v))break
  if(!c)return no()
  bag.splice(bag.indexOf(kind),1);judge.last=kind
  const n=x=>+x.toFixed(3)
  const go={t:'cut',id:++serial,k:id,v:m.v,life:v.life,kind,at:performance.now(),O:c.O.toArray().map(n),from:k.p.toArray().map(n),yaw:n(k.yaw),face:n(c.face),gap:n(c.gap),spin:n(c.spin),wall:n(c.wall),h:n(c.h)}
  r.link.send(go);start(go)
 }

 // ---- Playing, on every machine ----------------------------------------------
 const triple=a=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&abs(v)<1e4)
 function start(m){
  const r=Arena.room
  if(!Arena.live()||!moves.includes(m.kind)||!triple(m.O)||!triple(m.from)||![m.at,m.yaw,m.face,m.gap,m.spin,m.wall,m.h].every(Number.isFinite)||!r.players.has(m.k)||!r.players.has(m.v)||m.k===m.v)return
  finish()
  const k=body(m.k),a=body(m.v),own=m.k===Arena.me?'killer':m.v===Arena.me?'victim':''
  if(!k||!a||!own&&(k.hp<=0||a.hp<=0)||own==='victim'&&(player.hp<=0||m.life!==Arena.life))return
  if(own==='killer'&&player.hp<=0)return
  const kind=m.kind==='throat'?undefined:m.kind,def=kind&&knifeScenes[kind]
  s={id:m.id,kid:m.k,vid:m.v,own,kind,a,k,O:new V(...m.O),from:new V(...m.from),face:m.face,fwd:new V(-sin(m.face),0,-cos(m.face)),gap:clamp(m.gap,0,3),spin:m.spin,wall:clamp(m.wall,0,2),h:0,
   turn:wrapTurn(m.yaw-m.face),prior:{},u:clamp((Arena.hostNow()-m.at)*.001,0,.45),local:0,t:0,done:0,wait:0,draws:new Set}
  s.began=performance.now()-s.u*1000
  if(def){s.time=def.time(s);s.rate=s.time.end/LIMIT;s.homeFace=s.face+def.turn;s.rise=def.rise}
  else{s.rate=1;s.spot=s.O.clone().addScaledVector(s.fwd,-takedownGap).addScaledVector(new V(-s.fwd.z,0,s.fwd.x),-.13);s.spot.y=stairY(s.spot.x,s.spot.z,s.O.y)}
  s.shift=[[k,s.from],[a,s.O]].map(([b,p],i)=>{
   const seen=(i?m.v:m.k)===Arena.me?player.root.position:b.root.position,d=seen.clone().sub(p);d.y=0
   return d.length()<2?d:new V()})
  for(const b of [k,a]){
   if(b.remoteRoll)b.remoteRoll=null
   Object.assign(b,{aimPose:0,knifePose:0,stab:0,prone:0,slidePose:0,remoteVault:null,reloadPose:0,flare:0,reaction:0,target:null,picking:0,using:null})
   b.vel.set(0,0,0);b.root.visible=b.shadow.visible=true
   b.root.rotation.set(0,b===k?m.yaw:s.face+s.spin+(kind?PI:0),0,'YXZ')
   hideKnife(b)
  }
  a.throatCut=null
  if(own){
   ask=null;resetRoll();sanitize();meleeFX=null;reload=zoom=inspection=jump=up=0;stride.slide=stride.waiting=0;stride.low=false;traversal=null;useFX=null;stance=1
   Object.assign(s,{eye:camera.position.clone(),look:camera.quaternion.clone(),fov:camera.fov})
   player.vel.set(0,0,0);player.root.visible=player.shadow.visible=overlay.visible=false
   if(own==='killer'){
    if(def){s.center=sceneAt(s,0,.95,s.wall+.2);pickTakedownView(s,def.angles,def.radius)}else pickTakedownView(s)
   }
  }
  noise(620,.13,.2);noise(1900,.05,.12,.05)
 }
 function effects(t,dt){
  const {a}=s,T5=clock(s),near=s.own?1:0
  if(s.kind){
   for(const [i,[when,kind]] of knifeScenes[s.kind].sounds.entries())if(i>=s.done&&t>=when){s.done=i+1;const was=shake;sceneSound(s,kind);if(!near)shake=was}
   if(t>=T5.contact&&!s.stabbed){s.stabbed=true;contactAudio();if(s.prior.wound)flurryBlood(a,s.prior.wound,s.prior.into,false)}
   if(t>=T5.pull&&!s.pulled){s.pulled=true;pullAudio();if(s.prior.wound)flurryBlood(a,s.prior.wound,s.prior.into,true)}
   return
  }
  if(t>=cutTime.lock-.2&&!s.grab){s.grab=true;noise(430,.3,.16);tone(150,90,.16,.12)}
  if(t>=cutTime.cut&&!s.stabbed){
   s.stabbed=true;contactAudio();noise(5200,.12,.16,.01,.1)
   // The cut is drawn on bodies that stay. The victim's own is only borrowed.
   if(s.own!=='victim')startThroatBlood(a,s.prior.neck,s.fwd);else contactSpray(s.prior.neck.clone().addScaledVector(s.fwd,.2),true)
  }
  for(const d of cutDraws)if(t>=d&&!s.draws.has(d)){s.draws.add(d);noise(780,.17,.34,0,.1,false,2);noise(3300,.07,.24,.03,.1)}
  if(s.stabbed&&!s.dead)throatBlood(a,s.prior.neck,s.fwd,t,dt,s.prior)
 }
 // dt is real seconds; s.t is where the clip is.
 function step(dt){
  if(ask&&(ask.wait-=dt)<=0)refused()
  if(!s)return
  const {k,a}=s,T5=clock(s),was=s.t
  // Follow the shared clock, so a machine that stutters catches up with the rest.
  s.u+=dt;const gap=(performance.now()-s.began)*.001-s.u
  if(abs(gap)>.012)s.u=max(0,s.u+clamp(gap*min(1,dt*14),-dt*.8,.25))
  s.t=max(was,warp(s,s.u))
  const t=s.t,cdt=max(0,t-was),free=!!s.dead
  if(s.kind)s.focus=knifeScenes[s.kind].frame(s,k,a,t,cdt,free,s.prior)
  else{
   k.root.position.lerpVectors(s.from,s.spot,smooth(t/.3));k.root.rotation.y=s.face+s.turn*(1-smooth(t/.3));k.vel.setScalar(0)
   if(!free){a.vel.setScalar(0);a.root.position.copy(s.O);a.root.rotation.y=s.face+s.spin*(1-smooth(t/spinTime))}
   takedownFrame(k,a,t,cdt,free,s.prior)
  }
  // Ease both bodies in from wherever this machine last showed them.
  s.local+=dt;const ease=1-smooth(s.local/BLEND)
  if(ease>0)for(const [i,b] of [k,a].entries())if(!(i&&free)){b.root.position.addScaledVector(s.shift[i],ease);b.root.updateMatrixWorld(true)}
  effects(t,cdt)
  if(s.own)hold(dt)
  if(!s)return
  if(t>=T5.release&&!s.dead){
   if(s.own==='victim'){const by=s.kid;slain(by);return}
   // Waiting for word from the victim. Never wait for ever.
   if((s.wait+=dt)>1.2)finish()
  }
  if(s&&t>=T5.end&&(s.dead||s.wait>1.2))finish()
 }
 function hold(dt){
  const {k,a}=s,p=player.root.position
  $('hud').hidden=true;overlay.visible=false;player.vel.set(0,0,0)
  if(s.own==='killer'){
   p.set(k.root.position.x,stairY(k.root.position.x,k.root.position.z,s.O.y),k.root.position.z)
   yaw=s.homeFace??s.face;pitch=-.3;player.root.rotation.y=yaw
   if(s.focus)s.center.lerp(s.focus,1-Math.exp(-dt*9))
   const t=s.t;s.t=min(t,clock(s).end);takedownCamera(s);s.t=t
   const near=camera.position.distanceTo(k.head.getWorldPosition(new V()))<.62
   k.root.visible=k.shadow.visible=!near;if(near)heldKnife(k).visible=false
   return
  }
  // Held from behind, in the victim's own eyes.
  p.copy(s.O);yaw=a.root.rotation.y;player.root.rotation.y=yaw
  const root=a.root.quaternion,ahead=new V(0,0,-1).applyQuaternion(root),top=new V(0,1,0).applyQuaternion(root)
  const head=a.head.getWorldPosition(new V()),eye=head.clone().addScaledVector(ahead,.15).addScaledVector(top,.09)
  const turn=root.clone().invert().multiply(a.head.getWorldQuaternion(new T.Quaternion()));s.neutral??=turn.clone().invert()
  const look=root.clone().multiply(new T.Quaternion().slerp(turn.multiply(s.neutral),.75*(prefs.motion??1)))
  // Down on his back or pinned to a wall, he finds the face above him.
  const face=k.head.getWorldPosition(new V()).sub(eye),w=.85*smooth((s.u-.5)/.35)*(face.clone().normalize().dot(ahead)>-.2?1:0)
  if(w>0)look.slerp(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new V(),face,top)),w)
  // With an arm round the neck, his eyes go down to the arm and the blade.
  if(!s.kind&&s.prior.neck){
   const down=.9*smooth((s.u-.16)/.2)*(1-.6*smooth((s.u-1)/.4)),aim=s.prior.neck.clone().addScaledVector(s.fwd,.23).sub(eye)
   look.slerp(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new V(),aim,upAxis)),down)
  }
  const ease=1-Math.exp(-dt*17)
  camera.position.lerpVectors(s.eye,eye,smooth(s.local/.2));camera.position.copy(cameraSweep(head,camera.position))
  s.look.slerp(look,ease);camera.quaternion.copy(s.look)
  if(s.stabbed&&!s.felt){s.felt=true;flashRed(.8);shake=.02}
  camera.fov=mix(s.fov,86,smooth(s.u/.3));camera.updateProjectionMatrix()
 }
 // This player has just been killed by the move.
 function slain(by){
  const r=Arena.room,p=r.players.get(by),b=s.a,e=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ')
  yaw=e.y;pitch=clamp(e.x,-1.3,1.3);s.dead=true
  // The killer goes on putting the knife away; the body becomes the fall.
  s.own='';b.vel.copy(s.fwd).multiplyScalar(.2)
  const going=s;s=null;Arena.die(p,{w:-1},b);s=going
  b.root.visible=b.shadow.visible=false
 }
 // Somebody's avatar, or this player, has gone down.
 function down(id,by){
  if(!s)return
  if(id===s.vid){
   if(by===s.kid&&s.t>=clock(s).release-.35){s.dead=true;return}
   finish()
  }else if(id===s.kid){
   // Before the blade is in, killing the attacker saves the victim.
   const done=s.t>=clock(s).contact,r=Arena.room
   if(r.isHost){r.link.send({t:'free',id:s.id,dead:done});free({id:s.id,dead:done})}
   else if(s&&s.own!=='victim')finish()
  }
 }
 function free(m){
  if(!s||m.id!==s.id)return
  if(m.dead===true&&s.own==='victim'){slain(s.kid);finish()}else finish()
 }
 function finish(){
  const c=s;s=null
  if(!c)return
  for(const b of [c.k,c.a]){
   if(b===c.a&&c.dead&&b.fall)continue
   b.lowPose=b.airPose=0;hideKnife(b)
   if(b===knifeStandIn){b.root.visible=b.shadow.visible=false;b.root.rotation.x=0;continue}
   if(b.hp<=0)continue
   b.root.rotation.x=0;b.root.position.y=stairY(b.root.position.x,b.root.position.z,c.O.y)
  }
  if(!c.own)return
  fireWait=max(fireWait,.2);shoot=false
  if(player.hp<=0||collapse||!Arena.live())return
  if(c.own==='victim')pitch=0
  player.root.visible=player.shadow.visible=overlay.visible=true
  camera.fov=prefs.fov??80;$('hud').hidden=hideHUD||state!=='play'
 }
 function clear(){ask=null;finish()}
 // A paused or hidden window plays nothing, but the match goes on.
 function idle(){
  if(!s||state==='play'&&!document.hidden||performance.now()-s.began<LIMIT*1000)return
  if(s.own==='victim')slain(s.kid)
  finish()
 }
 return {ambush,target,judge,start,free,refused,step,down,idle,busy,clear,finish,moves,get held(){return mine()},get body(){return !s?null:s.kid===Arena.me?s.k:s.vid===Arena.me?s.a:null},get scene(){return s},set next(k){bag=[k]}}
})()
