// GunMotion (2.26): the weight of the gun in your hands.
//
// Everything here is something you see and nothing here is something you aim
// with. Shots leave from the camera, so damage, rate of fire, spread, recoil on
// the crosshair, reload and aim times are untouched. On the sights nearly all
// of it fades out, so the sight picture stays where the round goes.
//
// - Six damped springs carry the gun. Shots, steps, jumps, landings and hands
//   slapping parts home push them, and each class of gun answers in its own
//   way: a pistol snaps and settles, a machine gun shudders, a sniper rolls.
// - Poses on top: a proper run, bringing a gun up, going to the sights, a
//   crouched cant, and an inspection that turns the gun over in the hands.
// - Bolts, slides and pumps cycle in the time real ones take. Bolt guns are
//   worked by hand, and an automatic stays open on an empty magazine.
// - Muzzle flash with a torn star shape, light on the gun, and thin smoke.
const GunMotion=(()=>{
 // Peak muzzle rise, sideways, twist (radians), push back (m), springs a second, damping.
 const classes={
  pistol:  {up:.1,  side:.026,twist:.055,back:.016,rate:4.6,damp:.44},
  magnum:  {up:.27, side:.04, twist:.09, back:.03, rate:2.9,damp:.5},
  smg:     {up:.021,side:.014,twist:.026,back:.007,rate:7.6,damp:.38},
  rifle:   {up:.028,side:.015,twist:.034,back:.012,rate:6.6,damp:.4},
  dmr:     {up:.062,side:.02, twist:.045,back:.024,rate:4.6,damp:.46},
  lmg:     {up:.022,side:.018,twist:.04, back:.015,rate:5.8,damp:.36},
  shotgun: {up:.13, side:.03, twist:.055,back:.042,rate:3.3,damp:.5},
  sniper:  {up:.12, side:.022,twist:.06, back:.046,rate:2.9,damp:.55},
  launcher:{up:.12, side:.03, twist:.06, back:.044,rate:3,  damp:.55}}
 const BOLT=new Set([3,13,29,30,48]),AK=new Set([7,31]),SHORT=new Set([1,4,10,16,17,36,37,41])
 // How a gun kicks follows its voice (GunSound), except that anything held in
 // one hand kicks like a handgun.
 const family=i=>{const f=GunSound.families[i]==='nail'?'pistol':GunSound.families[i];return SHORT.has(i)&&f!=='magnum'?f==='launcher'?'magnum':'pistol':f}
 const cls=i=>classes[family(i)]

 // ---------------------------------------------------------------- springs
 // pitch, yaw, roll, x, y, z
 const at=new Float32Array(6),vel=new Float32Array(6),goal=new Float32Array(6)
 let rate=6,damp=.45,count=0
 // The push that makes a spring at rest peak at exactly 1.
 const push=()=>{const w=TAU*rate,c=sqrt(1-damp*damp);return w*Math.exp(damp/c*Math.atan2(c,damp))}
 function knock(pitch=0,yaw=0,roll=0,x=0,y=0,z=0){
  const p=push();vel[0]+=pitch*p;vel[1]+=yaw*p;vel[2]+=roll*p;vel[3]+=x*p;vel[4]+=y*p;vel[5]+=z*p
 }
 function shot(i){
  const c=cls(i),n=count++,s=sin(n*2.399+i*1.7),r=sin(n*4.13+i*.9)
  rate=c.rate;damp=c.damp
  // The first round kicks a little harder than the ones that follow.
  const k=(n?.86:1.12)*(typeof Gunsmith!=='undefined'&&Gunsmith.quiet()?.8:1)
  knock(c.up*k,c.side*s*k,c.twist*(r*.7+(s>0?.3:-.3))*k,c.side*.05*s,c.back*.1,c.back*k)
  puff+=1;lightAt=now
 }
 // ---------------------------------------------------------------- what the body is doing
 let foot=0,wasJump=false,wasLanding=0,wasZoom=0,wasSwap=0,wasHurt=0,wasAmmo=0,inspectFor=0,lastGun=-1,since=9,crouch=0,roll=0,settle=0
 function step(dt){
  if(!(dt>0))return
  dt=min(dt,.1)
  const armed=weapon===2&&!unarmed&&!carrying,k=prefs.motion??1
  since=GunFeel.since;if(since>.45){count=0;rate=mix(rate,4.2,1-Math.exp(-dt*6));damp=mix(damp,.5,1-Math.exp(-dt*6))}
  if(!armed){at.fill(0);vel.fill(0);lastGun=-1;return}
  const c=cos(yaw),s=sin(yaw),vx=player.vel.x*c-player.vel.z*s,hip=1-zoom
  // Leaning into a strafe, with the gun a beat behind.
  goal[2]=-.034*clamp(vx/5,-1,1)*hip*k;goal[3]=-.004*clamp(vx/5,-1,1)*hip*k
  // Every footfall lands in the hands.
  const beat=Math.floor(walk/PI+.25)
  if(beat!==foot){foot=beat;const v=clamp(player.vel.length()/7)*(jump?0:1)*mix(.12,1,hip)*(prefs.headBob===false?.3:1)*k,side=beat%2?1:-1;knock(-.012*v,.007*v*side,.016*v*side,.0015*v*side,-.0052*v,.002*v)}
  if(!!jump!==wasJump){wasJump=!!jump;if(jump)knock(-.045*k*hip,0,.02*k*hip,0,-.016*k*hip,.006*k)}
  if(landing>wasLanding+.05)knock(-.05*k*hip,.012*k*hip,-.03*k*hip,0,-.022*k*hip,.008*k)
  wasLanding=landing
  if(hurt>wasHurt+.02)knock(.035*k*hip,.03*k*hip,-.05*k*hip,.006*k*hip,-.008*k*hip,.006*k)
  wasHurt=hurt
  // The stock meets the shoulder; the gun comes to rest in the hands.
  if(wasZoom<.96&&zoom>=.96)knock(-.0025*k,0,.011*k,0,-.0008*k,.0055*k)
  if(wasZoom>.5&&zoom<=.5)knock(-.016*k,0,-.02*k,0,-.004*k,.004*k)
  wasZoom=zoom
  if(wasSwap>.07&&swap<=.07)knock(.03*k,-.012*k,-.05*k,.002*k,-.007*k,.005*k)
  wasSwap=swap
  if(propIndex===lastGun&&wasAmmo>0&&ammo===0&&!(reload>0))knock(-.012*k*hip,0,.014*k*hip,0,0,-.004*k) // the bolt slams to a stop
  wasAmmo=ammo;lastGun=propIndex
  if(inspection<=0)inspectFor=0;else if(inspection>inspectFor)inspectFor=inspection
  crouch=mix(crouch,clamp((.97-stance)/.25),1-Math.exp(-dt*7))
  handWork(dt)
  // Small fixed steps, so it moves the same at any frame rate.
  const w=TAU*rate,w2=w*w,d=2*damp*w
  for(let t=dt;t>1e-6;t-=1/240){const h=min(t,1/240);for(let i=0;i<6;i++){vel[i]+=h*(w2*(goal[i]-at[i])-d*vel[i]);at[i]+=h*vel[i]}}
  for(let i=0;i<6;i++)at[i]=clamp(at[i],i<3?-.5:-.09,i<3?.5:.09)
 }
 // A part seating, a shell going home, the charging handle let go.
 function tap(p=1){const k=(prefs.motion??1)*p*(1-.7*zoom);rate=5.4;damp=.42;knock(.02*k,(count%2?1:-1)*.008*k,.03*k*(++count%2?1:-1),0,.0035*k,.003*k)}

 // ---------------------------------------------------------------- moving parts
 const cut=(t,a,b)=>smooth(clamp((t-a)/(b-a)))
 // Seconds since the shot, and how far a hand-worked bolt has got: lift and travel.
 const sinceShot=i=>fireWait>0?gunWait[i]-fireWait:9
 function bolt(i,t=sinceShot(i)){
  const q=t/min(1,gunWait[i]/.95)
  return {turn:cut(q,.27,.36)*(1-cut(q,.68,.77)),pull:cut(q,.37,.47)*(1-cut(q,.55,.66)),hand:cut(q,.12,.27)*(1-cut(q,.78,.93))}
 }
 let stage=0
 function handWork(){
  const i=propIndex,t=sinceShot(i),k=(prefs.motion??1)*(1-.8*zoom);let at=0
  if(t<5&&BOLT.has(i)){const q=t/min(1,gunWait[i]/.95);at=q>.68?4:q>.62?3:q>.45?2:q>.3?1:0}
  else if(t<5&&viewModels[i]?.userData.pump){const q=t/gunWait[i];at=q>.78?3:q>.54?2:q>.3?1:0}
  if(at!==stage){stage=at
   if(at===1)knock(.012*k,0,.03*k,0,.002*k,.002*k)
   if(at===2)knock(.03*k,-.01*k,.02*k,0,.002*k,.009*k)
   if(at===3)knock(-.022*k,.006*k,-.025*k,0,-.002*k,-.007*k)
   if(at===4)knock(-.01*k,0,-.028*k,0,-.003*k,0)}
 }
 const tmp=new V(),home=(p,x=0,y=0,z=0)=>p.position.copy(p.userData.home.p).add(tmp.set(x,y,z))
 // Slides and bolts run in the time a real action takes, whatever the rate of fire.
 function parts(i,u){
  if(reload>0)return
  const t=sinceShot(i),empty=ammo===0&&i===propIndex,run=min(.085,gunWait[i]*.8),go=t<run?t<run*.38?smooth(t/(run*.38)):1-smooth((t-run*.38)/(run*.62)):0
  if(u.slide)home(u.slide,0,0,.05*(empty?1:go))
  if(!u.bolt||!u.bolt.userData.home)return
  if(BOLT.has(i)){
   const b=bolt(i,t),y=.038,a=1.02*b.turn
   u.bolt.rotation.z=a;home(u.bolt,y*sin(a),y-y*cos(a),.072*b.pull)
  }else{
   const open=empty&&!AK.has(i)&&!u.pump&&!u.belt&&GunSound.actions[i]==='auto'
   home(u.bolt,0,0,u.pump||GunSound.actions[i]!=='auto'?u.bolt.position.z-u.bolt.userData.home.p.z:.05*(open?1:go))
  }
 }

 // ---------------------------------------------------------------- poses
 const pivotLong=new V(0,-.06,.24),pivotShort=new V(0,-.06,.1),e0=new T.Euler(),a=new V(),b=new V(),d=new Float32Array(6)
 const add=(k,p,y,r,x,h,z)=>{d[0]+=p*k;d[1]+=y*k;d[2]+=r*k;d[3]+=x*k;d[4]+=h*k;d[5]+=z*k}
 // Keyed through an inspection: [time, pitch, yaw, roll, x, y, z] over the old one-sided look.
 const LONG=[[0,0,0,0,0,0,0],[.12,.1,.05,-.12,0,.012,.02],[.3,-.04,.12,.1,0,.0,.0],[.42,.0,-.4,.3,-.04,.02,.03],[.56,.1,-1.86,.62,-.27,.03,.0],[.72,.18,-1.94,.8,-.28,.04,.0],[.85,.04,-1.0,.15,-.06,.0,.03],[.93,-.05,-.75,.3,.02,-.01,.0],[1,0,-.8,.35,.04,-.01,0]]
 const PISTOL=[[0,0,0,0,0,0,0],[.12,.22,0,-.1,0,.02,.02],[.3,.1,.15,.15,0,.02,.0],[.44,.3,-.6,.5,-.03,.04,.03],[.58,.25,-1.9,.75,-.13,.04,.02],[.72,.32,-2,.9,-.14,.045,.02],[.85,.4,-1,.3,.0,.02,.02],[.93,.0,-.75,.35,.02,-.01,0],[1,0,-.8,.35,.03,-.01,0]]
 function keyed(keys,t,k){
  let n=1;while(n<keys.length-1&&t>keys[n][0])n++
  const p=keys[n-1],q=keys[n],u=smooth((t-p[0])/(q[0]-p[0]));for(let i=0;i<6;i++)d[i]+=k*mix(p[i+1],q[i+1],u)
 }
 // Laid over the pose the game already gave the gun, turning about the grip.
 function pose(o,i){
  if(weapon!==2||unarmed||carrying)return
  const k=prefs.motion??1,short=SHORT.has(i),hip=1-smooth(zoom),busy=reload>0?0:1
  d.fill(0)
  // Springs: on the sights the gun still thumps back but keeps its line.
  add(1,at[0]*mix(.05,1,hip),at[1]*mix(.04,1,hip),at[2]*mix(.22,1,hip),at[3]*mix(.04,1,hip),at[4]*mix(.05,1,hip),at[5]*mix(.55,1,hip))
  // Hands are never still: slow drift, and a figure of eight at a walk.
  const calm=hip*k*(1-runWeight),pace=min(1,player.vel.length()/4)*(jump?.15:1)*calm*(prefs.headBob===false?.25:1)
  add(calm,.0045*sin(now*.9)+.0022*sin(now*2.3+1),.005*sin(now*.61+2),.0075*sin(now*.47+.6),.0011*sin(now*.53),.0013*sin(now*1.05),0)
  add(pace,.007*cos(walk*2),.01*sin(walk),.014*sin(walk+.4),.0042*sin(walk),-.0024*cos(walk*2),0)
  add(crouch*calm*busy,.0,.03,-.11,-.012,-.006,.012)
  // Running: a long gun swings across the chest with the muzzle high, a pistol comes up by the shoulder.
  const run=smooth(runWeight)*hip*busy
  if(run>.001){
   if(!i)add(run,.3,.02,-.06,.045,.1,.05);else if(short)add(run,.62,-.2,-.16,-.02,.055,.06);else add(run,.3,.3,.22,-.02,.075,.05)
   const swing=run*k;add(swing,.035*cos(walk*2),.07*sin(walk),.075*sin(walk-.5),.013*sin(walk),-.011*abs(cos(walk)),.007*cos(walk*2))
  }
  // Bringing it up: from below the view, muzzle last.
  const up=clamp(swap/.34)**1.7;if(up>.001){if(short)add(up,-.95,.16,.42,.03,-.3,.05);else add(up,-.72,.3,.62,.04,-.36,.07)}
  // On the way to the sights the gun rolls and dips, then levels.
  const way=sin(PI*clamp(zoom))*k*busy;add(way,.022,.012,-.085,.0,-.0085,.012)
  if(inspectWeight>.001&&inspectFor>0)keyed(short?PISTOL:LONG,1-clamp(inspection/inspectFor),inspectWeight)
  // Working a bolt cants the gun over and drops the muzzle side.
  if(BOLT.has(i)&&busy){const h=bolt(i);add(h.hand*hip,.05,.05,-.2,-.01,-.004,.0);add(h.pull*hip,.035,0,-.03,0,0,.012)}
  const p=short?pivotShort:pivotLong
  a.copy(p).applyEuler(e0.copy(o.rotation))
  o.rotation.x+=d[0];o.rotation.y+=d[1];o.rotation.z+=d[2]
  b.copy(p).applyEuler(e0.copy(o.rotation));o.position.add(a.sub(b));o.position.x+=d[3];o.position.y+=d[4];o.position.z+=d[5]
 }
 // The rifle's own firing hand sinks clear of the sight line on the sights.
 let grip=null
 function aimHand(){
  grip??=(g=>g&&{g,y:g.position.y})(rig.children[(rig.userData.gunParts??0)+1])
  if(grip)grip.g.position.y=grip.y-.05*smooth(zoom)
 }
 // The firing hand leaves the grip to work the bolt.
 const knobs=new Map()
 function knob(i){
  if(!knobs.has(i)){
   const m=viewModels[i],g=m.userData.bolt,best=new V(-9,0,0),v=new V()
   g.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let n=0;n<p.count;n++){v.fromBufferAttribute(p,n);if(v.x>best.x)best.copy(v)}})
   knobs.set(i,best)
  }
  return knobs.get(i)
 }
 const h=new V()
 function rightHand(i,palm){
  if(!BOLT.has(i)||reload>0||!viewModels[i]?.userData.bolt)return
  // Behind the scope that hand would pass right in front of the eye.
  const w=bolt(i).hand*(1-smooth(zoom/.4));if(w<.001)return
  const m=viewModels[i],g=m.userData.bolt;g.updateMatrix();m.updateMatrix()
  h.copy(knob(i)).applyMatrix4(g.matrix).applyMatrix4(m.matrix);h.x+=.03;h.y-=.046;h.z+=.05
  palm.position.lerp(h,w);palm.rotation.x+=.28*w;palm.rotation.z-=.5*w;palm.rotation.y+=.12*w
  const f=palm.children[0].morphTargetInfluences;if(f){f[0]=mix(f[0],.3,w);f[1]=mix(f[1],.42,w)}
 }

 // ---------------------------------------------------------------- flash, light and smoke
 let star=null,lamp=null,lightAt=-9,puff=0,smokes=null,next=0
 function shapes(){
  // Hot core, torn petals of burning gas, a soft glow around them.
  star=canvasTex(256,256,(c,w)=>{
   const m=w/2,r=dice(7);c.clearRect(0,0,w,w);c.globalCompositeOperation='lighter'
   const ring=(R,...stops)=>{const g=c.createRadialGradient(m,m,0,m,m,R);for(const [p,q] of stops)g.addColorStop(p,q);c.fillStyle=g;c.fillRect(0,0,w,w)}
   ring(m,[0,'rgba(255,190,110,.55)'],[.3,'rgba(255,138,48,.2)'],[1,'rgba(255,90,10,0)'])
   for(let n=0;n<17;n++){
    const big=n<5,A=big?n*TAU/5+.3+(r()-.5)*.8:r()*TAU,L=m*(big?.45+r()*.5:.22+r()*.36),W=m*(big?.045+r()*.045:.022+r()*.03)
    c.save();c.translate(m,m);c.rotate(A)
    const g=c.createLinearGradient(0,0,L,0);g.addColorStop(0,'rgba(255,240,205,.95)');g.addColorStop(.35,'rgba(255,190,96,.62)');g.addColorStop(1,'rgba(255,110,26,0)')
    c.fillStyle=g;c.beginPath();c.moveTo(0,-W*.7);c.quadraticCurveTo(L*.42,-W*(1.2+r()*.5),L,0);c.quadraticCurveTo(L*.42,W*(1.2+r()*.5),0,W*.7);c.fill();c.restore()
   }
   ring(m*.36,[0,'rgba(255,255,244,1)'],[.45,'rgba(255,236,176,.85)'],[1,'rgba(255,170,60,0)'])
  })
  star.colorSpace=T.SRGBColorSpace;star.name='muzzle star'
  const mist=canvasTex(128,128,(c,w)=>{
   const r=dice(23);c.clearRect(0,0,w,w)
   for(let n=0;n<26;n++){const A=r()*TAU,D=r()*w*.3,R=w*(.06+r()*.13),x=w/2+D*cos(A),y=w/2+D*sin(A),g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}
  })
  smokes=Array.from({length:10},(_,n)=>{const s=new T.Sprite(new T.SpriteMaterial({map:mist,color:0xb9b4a8,transparent:true,opacity:0,depthWrite:false,fog:false}));s.visible=false;s.renderOrder=4;overlay.add(s);return {s,age:9,v:new V(),spin:n%2?.6:-.5,big:1}})
  lamp=new T.PointLight(0xffa24d,0,1.4,1.6);overlay.add(lamp)
 }
 function dice(n){let s=n*7919+17;return ()=>{s=(s*16807)%2147483647;return s/2147483647}}
 const tip=new V()
 function muzzle(){
  if(compactActive)return viewRig.localToWorld(tip.copy(GunFeel.muzzle(propIndex)))
  return rig.localToWorld(tip.copy(flash.position))
 }
 function effects(dt,sprites){
  if(!star)shapes()
  for(const s of sprites)if(s&&s.material.map!==star){s.material.map=star;s.material.color.set(0xffffff);s.material.needsUpdate=true}
  const shown=(compactActive?viewRig:rig).visible&&weapon===2&&!unarmed,quiet=typeof Gunsmith!=='undefined'&&Gunsmith.quiet()||GunParts.dim(propIndex),fresh=now-lightAt
  lamp.intensity=shown&&!quiet&&prefs.effects>=0&&fresh<.055?(1-fresh/.055)*.55*gunLoud[propIndex]:0
  if(lamp.intensity||puff&&shown){muzzle();lamp.position.copy(tip);lamp.position.z+=.05;lamp.position.y+=.05}
  if(puff&&shown&&prefs.effects>=0){
   const o=smokes[next++%smokes.length],n=gunLoud[propIndex]
   o.age=0;o.big=(.04+.03*n)*(quiet?.7:1);o.s.position.copy(tip);o.s.position.y-=.012*zoom;o.v.set((sin(next*2.4)*.05-.02),.05+.03*abs(sin(next)),-.32*n);o.life=.5+.35*n;o.s.material.rotation=next*1.7
   // Thin on the sights: it must never hide what you are shooting at.
   o.dim=(.055+.03*n)*(1-.72*zoom);o.s.visible=true
  }
  puff=0
  for(const o of smokes){
   if(!o.s.visible)continue
   o.age+=dt;const u=o.age/o.life;if(u>=1||!shown){o.s.visible=false;continue}
   o.v.multiplyScalar(Math.exp(-dt*5));o.v.y+=dt*.1;o.s.position.addScaledVector(o.v,dt);o.s.position.x-=swayX*dt*2
   o.s.scale.setScalar(o.big*(1+2.6*sqrt(u)));o.s.material.rotation+=dt*o.spin;o.s.material.opacity=o.dim*min(1,u*9)*(1-u)**1.5
  }
 }
 function reset(){at.fill(0);vel.fill(0);goal.fill(0);count=0;puff=0;wasSwap=wasZoom=wasLanding=wasHurt=0;lastGun=-1;if(smokes)for(const o of smokes)o.s.visible=false}
 return {forget:i=>knobs.delete(i),step,pose,aimHand,parts,rightHand,shot,tap,effects,reset,bolt,knob,family,classes,BOLT,AK,get springs(){return at}}
})()
