// Powers of the found guns, in every mode, duels included.
//  Dragonbreath: the last shell in the drum is a wide breath of fire.
//  Wraith: a kill makes the shooter nearly invisible for three seconds.
//  Leviathan: the round sticks where it lands and blows up a second later.
//  Frostbite: a hit slows the target for a moment.
//  Bloodmoon: a hit gives the shooter health.
//  Stormcaller: every fourth hit brings lightning down on the target.
//  Singularity: the round opens a black hole that drags rivals in.
// Co-op: the host decides all damage. A guest asks for a breath or a charge, and
// each side draws the other's. Neither player is hurt by these.
// PvP: the shooter's machine works out who is hurt and sends it like any hit
// (Arena.harm). Everyone else only draws it. Each player is slowed and dragged
// on their own machine, because that is where they move. Duels use DUEL below.
const LegendPowers=(()=>{
 const BREATH=12,WRAITH=14,DEPTH=15,FROST=32,BLOOD=33,STORM=34,VOID=35
 const DUEL={near:70,far:25,burn:5,charge:45,core:1.2,reach:3.6,bolt:30,boltReach:3,crush:6,collapse:30,heal:5}
 const CHILL=1.6,SLOW=.55,HEAL=6,BOLT={every:4,power:90,reach:4},HOLE={life:2.6,reach:6.5,pull:3.6,rest:4,near:1.7,crush:30,collapse:160}
 const FIRE={range:10,wide:.42,near:150,far:55},CHARGE={power:170,core:1.5,reach:5,safe:true}
 const GHOST=3,GRACE=.4,FUSE=1
 // Effects never draw from the world's own random numbers.
 const rnd=Math.random,rand=(a,b)=>a+(b-a)*rnd()
 const off=()=>!!basin?.pvp&&!Arena.live()
 const duel=()=>!!basin?.pvp
 // Tells the other screens. In a duel the message goes to the whole arena.
 function share(t,m){if(basin?.pvp)Arena.sendPower({k:t,...m});else if(basin?.duo)sendBasin({t,...m})}

 // ---------- one point batch for flames, embers, wisps and fuses
 const MAX=520,pos=new Float32Array(MAX*3),col=new Float32Array(MAX*4),big=new Float32Array(MAX),bits=[]
 const geo=new T.BufferGeometry()
 for(const [n,a,s] of [['position',pos,3],['tint',col,4],['size',big,1]])geo.setAttribute(n,new T.BufferAttribute(a,s).setUsage(T.DynamicDrawUsage))
 geo.setDrawRange(0,0)
 const points=new T.Points(geo,new T.ShaderMaterial({uniforms:{pointHeight:fireScreenHeight},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec4 tint;attribute float size;uniform float pointHeight;varying vec4 c;
   void main(){vec4 view=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*view;
    c=tint;c.a*=smoothstep(.35,1.3,-view.z);gl_PointSize=clamp(size*pointHeight/max(.2,-view.z),1.,260.);}`,
  fragmentShader:`varying vec4 c;void main(){float s=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(c.rgb,c.a*s*s);}`}))
 points.frustumCulled=false;scene.add(points)
 function puff(p,v,life,from,to,kind,lift=0,wait=0){
  if(bits.length<MAX)bits.push({p:p.clone(),v,life,from,to,kind,lift,t:-wait})
 }
 const ramp={
  fire:t=>t<.3?[2.6-2*t,1.5-2.6*t,.5-1.5*t]:[2*(1-.55*t),.72*(1-t),.05],
  wisp:()=>[1.3,.2,.5],fuse:()=>[.35,1.1,1.8],bolt:t=>[1.6-t,2.2-t,3],void:t=>[.9-.5*t,.2,1.9-t],ice:()=>[.5,1,1.4],
  chip:()=>[.8,.65,.4],spark:()=>[2,1.6,.8],amber:()=>[2,1.4,.2],tide:t=>[.3,1.3-.5*t,1.2-.4*t],mirage:()=>[1,.8,1.6],star:t=>[2-t,1.9-t,1.4-t]}
 function drawBits(dt){
  let n=0
  for(let i=bits.length-1;i>=0;i--){
   const b=bits[i];b.t+=dt
   if(b.t>=b.life){bits[i]=bits.at(-1);bits.pop();continue}
   if(b.t<0)continue
   b.v.multiplyScalar(Math.exp(-dt*1.7));b.v.y+=b.lift*dt;b.p.addScaledVector(b.v,dt)
   const t=b.t/b.life,[r,g,u]=ramp[b.kind](t)
   pos.set([b.p.x,b.p.y,b.p.z],n*3);col.set([r,g,u,.62*smooth(t/.08)*(1-smooth((t-.45)/.55))],n*4);big[n++]=mix(b.from,b.to,t)
  }
  geo.setDrawRange(0,n)
  if(n)for(const k of ['position','tint','size'])geo.attributes[k].needsUpdate=true
 }
 // Always in the scene: a light that comes and goes rebuilds every material.
 const lamp=new T.PointLight(0xff8a3a,0,14);scene.add(lamp)
 let glare=0

 // ---------- Dragonbreath
 const burning=new Map()
 function flames(p,d){
  const u=new V(0,1,0).cross(d).normalize(),v=d.clone().cross(u)
  for(let i=0;i<230;i++){
   const a=rand(0,TAU),r=FIRE.wide*Math.sqrt(rnd()),k=rand(13,25)
   const dir=d.clone().addScaledVector(u,cos(a)*r).addScaledVector(v,sin(a)*r)
   puff(p.clone().addScaledVector(d,.8),dir.multiplyScalar(k),rand(.45,.95),.14,rand(.9,1.9),'fire',rand(.6,3),rand(0,.28))
  }
  for(let i=0;i<40;i++)puff(p.clone().addScaledVector(d,1),d.clone().multiplyScalar(rand(6,22)).add(new V(rand(-4,4),rand(-1,4),rand(-4,4))),rand(.8,1.7),.05,.02,'fire',-3,rand(0,.2))
  lamp.color.setHex(0xff8a3a);lamp.position.copy(p).addScaledVector(d,3);glare=1
  const far=1/(1+camera.position.distanceTo(p)*.08)
  noise(310,.75*far,1.1);noise(1300,.32*far,.8,.04);tone(95,38,.4*far,.8)
 }
 // Full damage up close, less at the tip, nothing through a wall.
 function heat(p,d,target,near=FIRE.near,far=FIRE.far){
  const to=target.clone().sub(p),l=to.length()
  if(l>FIRE.range)return 0
  if(l>.8){
   to.multiplyScalar(1/l)
   if(to.dot(d)<cos(FIRE.wide+.35/l)||wallRay(p,to,l)<l-.35)return 0
  }
  return mix(near,far,smooth(l/FIRE.range))
 }
 function char(a,p){
  if(a.hp>0){scorchBody(a,.5);return}
  if(!a.fall)return
  const id=bodyId(a),seed=1+Math.floor(rnd()*2e9)
  dismember(a,id,0,p,seed,100);scorchBody(a,1)
  if(basin?.host)sendBasin({t:'gib',id,bits:0,p:p.toArray(),seed,n:100})
 }
 const sourceOf=side=>side===2?basinPeer:player
 const strike=(a,n,side)=>a.villager?residentHit(a,n,sourceOf(side),null,null,'blast'):damage(a,n,sourceOf(side),null,null,'blast')
 function burnAll(p,d,side){
  for(const a of everybody()){
   if(a.player||a.partner||a===basinPeer||a.ally||!(a.hp>0))continue
   const n=heat(p,d,a.root.position.clone().addScaledVector(upAxis,1))
   if(!n)continue
   strike(a,n,side);char(a,p);burning.set(a,{left:3,next:.5,side,gen:a.generation||0})
  }
  for(const b of forestBears){
   const at=b.root.position.clone().addScaledVector(upAxis,.8),n=b.hp>0?heat(p,d,at):0
   if(n)woundBear(b,n*.6,at,1,side)
  }
 }
 function stepBurning(dt){
  for(const [a,f] of burning){
   if(f.duel&&a.hp<=0){burning.delete(a);continue}
   f.left-=dt;f.next-=dt
   if(f.left<=0||(a.generation||0)!==f.gen||a.hp>0&&!a.root.visible){burning.delete(a);continue}
   if(rnd()<dt*34){
    const p=(a.hp>0||a.fall?a.chest.getWorldPosition(new V()):fieldObjects.get(bodyId(a))?.position.clone())
    if(p)puff(p.add(new V(rand(-.28,.28),rand(-.5,.3),rand(-.28,.28))),new V(rand(-.2,.2),rand(.3,1),rand(-.2,.2)),rand(.4,.8),.28,.1,'fire',1.8)
   }
   if(f.next<=0&&f.duel){f.next=.5;Arena.harm(a,DUEL.burn,BREATH);continue}
   if(f.next<=0&&f.visual){f.next=.5;continue}
   if(f.next<=0&&a.hp>0){f.next=f.tick?f.next+.5:.5;strike(a,f.tick||12,f.side);if(a.hp<=0)char(a,a.root.position.clone().add(new V(rand(-.4,.4),0,rand(-.4,.4))))}
  }
 }
 function breath(p,d){
  if(off())return
  flames(p.clone().add(new V(.16*(1-zoom),-.13,0).applyQuaternion(camera.quaternion)),d)
  shake=max(shake,.05*(prefs.motion===0?.2:1))
  share('breath',{p:p.toArray(),d:d.toArray()})
  if(duel()){
   for(const a of Arena.foes()){
    const n=heat(p,d,a.root.position.clone().addScaledVector(upAxis,1),DUEL.near,DUEL.far)
    if(n){Arena.harm(a,n,BREATH);burning.set(a,{left:3,next:.5,duel:true,gen:a.generation||0})}
   }
   return
  }
  if(!basin?.guest)burnAll(p,d,1)
 }

 // ---------- Leviathan
 const charges=[]
 const ballShape=new T.SphereGeometry(.045,12,8),ballPaint=flat(0x9fe8ff)
 function attach(p,a,side,live){
  const art=mesh(scene,ballShape,ballPaint);art.position.copy(p)
  const c={p:p.clone(),a,side,live,t:0,beep:0,art}
  if(a)c.off=p.clone().sub(center(a,p))
  charges.push(c)
  noise(2100,.12/(1+camera.position.distanceTo(p)*.06),.08)
 }
 // Where a struck body is now: alive, falling, or lying as a kept body.
 function center(a,last){
  if(a.hp>0||a.fall)return a.chest.getWorldPosition(new V())
  const o=fieldObjects.get(bodyId(a));return o?bodyCenter(o)||o.position.clone():last.clone()
 }
 function stick(p,a,gun){
  if(off())return
  if(gun===FLARE){flare(p);share('flare',{p:p.toArray()});return}
  if(gun===CROWN){crown(p,1,!basin?.guest);return}
  if(gun===STAR){meteor(p,1,!basin?.guest);share('meteor',{p:p.toArray()});return}
  if(gun!==DEPTH&&gun!==VOID)return
  if(gun===VOID){
   if(elapsed<nextHole)return
   nextHole=elapsed+HOLE.rest
   // Off the surface, so there is room around it.
   p=p.clone().addScaledVector(camera.position.clone().sub(p).normalize(),.5);if(p.y<solidY(p.x,p.z,p.y+.5)+.7)p.y=solidY(p.x,p.z,p.y+.5)+.7
   open(p,1,!basin?.guest);share('hole',{p:p.toArray()});return
  }
  attach(p,a||null,1,!basin?.guest)
  share('depth',{p:p.toArray(),...(duel()?{to:a?.who?.id}:{i:a?bodyIndex(a):undefined})})
 }
 function stepCharges(dt){
  for(let i=charges.length-1;i>=0;i--){
   const c=charges[i];c.t+=dt
   if(c.a)c.p.copy(center(c.a,c.p)).add(c.t<.25||c.a.hp>0?c.off:new V())
   c.art.position.copy(c.p);c.art.scale.setScalar(1+.6*abs(sin(c.t*c.t*22)))
   if(rnd()<dt*30)puff(c.p,new V(rand(-.5,.5),rand(0,.7),rand(-.5,.5)),.35,.16,.03,'fuse')
   if(c.t>c.beep){c.beep=c.t+mix(.26,.07,c.t/FUSE);const v=.09/(1+camera.position.distanceTo(c.p)*.08);tone(900+700*c.t,1200+900*c.t,v,.05)}
   if(c.t<FUSE)continue
   c.art.removeFromParent();charges.splice(i,1)
   for(let k=0;k<26;k++)puff(c.p,new V(rand(-6,6),rand(0,6),rand(-6,6)),rand(.3,.7),.4,.05,'fuse')
   if(duel()){
    lightBloom(c.p)
    if(c.live)around(c.p,DUEL.charge,DUEL.core,DUEL.reach,DEPTH)
   }else if(c.live)burstAt(c.p.clone().addScaledVector(upAxis,.12),c.side,null,CHARGE)
  }
 }

 // Hurts every living rival near a point in a duel, less with distance.
 function around(p,power,core,reach,gun){
  for(const a of Arena.foes()){
   const to=a.root.position.clone().addScaledVector(upAxis,1).sub(p),d=to.length()
   if(d>=reach||d>.6&&wallRay(p,to.multiplyScalar(1/d),d)<d-.35)continue
   Arena.harm(a,power*(1-smooth((d-core)/(reach-core))),gun)
  }
 }
 const prey=()=>everybody().filter(a=>!a.player&&!a.partner&&a!==basinPeer&&!a.ally&&a.hp>0&&a.root.visible)

 // ---------- Singularity
 const holes=[],holeShape=new T.SphereGeometry(1,24,16),holePaint=flat(0x000000,{fog:false})
 let nextHole=0
 function open(p,side,live,foe=false){
  const art=group(scene,p.x,p.y,p.z);mesh(art,holeShape,holePaint)
  const rim=new T.Sprite(new T.SpriteMaterial({map:glow,color:0x8a3dff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));rim.scale.setScalar(4.6);art.add(rim)
  art.scale.setScalar(.01);holes.push({p:p.clone(),side,live,foe,t:0,tick:.3,art})
  const v=1/(1+camera.position.distanceTo(p)*.07);tone(60,30,.4*v,HOLE.life);noise(140,.3*v,HOLE.life*.8)
 }
 // Drags one body toward the hole through the normal collision code.
 const vel=new V()
 function drag(a,h,dt){
  const x=h.p.x-a.root.position.x,z=h.p.z-a.root.position.z,d=hypot(x,z),y=abs(h.p.y-a.root.position.y-1)
  if(d>HOLE.reach||d<.5||y>3.5)return
  const eye0=a.root.position.clone().addScaledVector(upAxis,1.1),to=h.p.clone().sub(eye0),l=to.length()
  if(l>.8&&wallRay(eye0,to.multiplyScalar(1/l),l)<l-.5)return
  vel.copy(a.vel);a.vel.set(x/d,0,z/d).multiplyScalar(HOLE.pull*(1.15-d/HOLE.reach));moveActor(a,dt);a.vel.copy(vel)
 }
 function stepHoles(dt){
  for(let i=holes.length-1;i>=0;i--){
   const h=holes[i];h.t+=dt
   const grow=smooth(h.t/.35)*(1-smooth((h.t-HOLE.life+.16)/.16))
   h.art.scale.setScalar(max(.01,.42*grow*(1+.05*sin(h.t*31))))
   for(let k=0;k<3;k++)if(rnd()<dt*45){
    const a=rand(0,TAU),r=rand(1,3.2),q=new V(cos(a)*r,rand(-.7,.9),sin(a)*r)
    puff(h.p.clone().add(q),q.clone().multiplyScalar(-3).add(new V(-sin(a)*2.4,0,cos(a)*2.4)),.5,.16,.04,'void')
   }
   if(duel()){if(h.foe&&player.hp>0&&!traversal&&!restingAt&&!rolling&&!Arena.locked())drag(player,h,dt)}
   else if(h.live)for(const a of actors)if(!a.player&&!a.partner&&!a.ally&&!a.ridge?.boss&&a.hp>0&&a.root.visible&&a!==meleeFX?.held)drag(a,h,dt)
   h.tick-=dt
   if(h.live&&h.tick<=0){
    h.tick=.3
    if(duel())around(h.p,DUEL.crush,HOLE.near,HOLE.near+.2,VOID)
    else for(const a of prey())if(a.root.position.clone().addScaledVector(upAxis,1).distanceTo(h.p)<HOLE.near)strike(a,HOLE.crush,h.side)
   }
   if(h.t<HOLE.life)continue
   scene.remove(h.art);holes.splice(i,1)
   for(let k=0;k<46;k++)puff(h.p,new V(rand(-9,9),rand(-2,7),rand(-9,9)),rand(.3,.8),.5,.05,'void')
   lamp.color.setHex(0x8a3dff);lamp.position.copy(h.p);glare=.9
   const v=1/(1+camera.position.distanceTo(h.p)*.07);tone(120,28,.5*v,.7);noise(240,.5*v,.6)
   if(!h.live)continue
   if(duel())around(h.p,DUEL.collapse,1.2,3.4,VOID)
   else burstAt(h.p.clone(),h.side,null,{power:HOLE.collapse,core:1.4,reach:4.5,safe:true})
  }
 }

 // ---------- Stormcaller
 const counts=[0,0,0],pending=[]
 function flashBolt(p){
  let at=p.clone().add(new V(rand(-3,3),17,rand(-3,3)))
  const n=85,top=at.clone()
  for(let i=0;i<n;i++){
   const u=i/(n-1),q=top.clone().lerp(p,u),j=.75*(1-u)
   q.x+=j*sin(i*.9+top.x*7)+rand(-.1,.1);q.z+=j*cos(i*.7+top.z*5)+rand(-.1,.1)
   puff(q,new V(),rand(.22,.45),.5,.12,'bolt')
  }
  for(let i=0;i<30;i++)puff(p,new V(rand(-5,5),rand(0,5),rand(-5,5)),rand(.2,.5),.2,.04,'bolt')
  lamp.color.setHex(0x7db8ff);lamp.position.copy(p).y+=1.2;glare=1
  const v=1/(1+camera.position.distanceTo(p)*.05);noise(3400,.5*v,.16);noise(260,.7*v,.9,.05);tone(90,34,.35*v,.8,.04)
 }
 const feet=a=>a.root.position.clone().addScaledVector(upAxis,.9)
 // A hit by one of these guns, on the machine that decides the damage.
 function struck(a,gun,source){
  if(!source||source!==player&&source!==basinPeer)return
  if(gun===FROST&&a.hp>0){chill(a);if(basin?.host)sendBasin({t:'chill',i:bodyIndex(a)})}
  if(gun===STORM){
   const side=source===basinPeer?2:1
   if(++counts[side]>=BOLT.every){counts[side]=0;pending.push({p:feet(a),side})}
  }
  const side=source===basinPeer?2:1
  if(gun===PIN)pin(a,source)
  if(gun===FLARE)ignite(a,side)
  if(gun===HOOK&&movable(a)&&a.hp>0){hook(a,source);if(basin?.host)sendBasin({t:'hook',i:bodyIndex(a),s:side})}
  if(gun===LIGHT)light(a)
 }
 // Bolts wait for the next frame, so a hit never sets off a hit inside itself.
 function stepBolts(){
  for(const b of pending.splice(0)){
   flashBolt(b.p);share('bolt',{p:b.p.toArray()})
   if(duel())around(b.p,DUEL.bolt,1.5,DUEL.boltReach,STORM)
   else for(const a of prey()){const d=feet(a).distanceTo(b.p);if(d<BOLT.reach)strike(a,BOLT.power*(1-.6*d/BOLT.reach),b.side)}
  }
 }
 // The same two in a duel, from the shooter's own hit.
 function duelHit(a,gun){
  if(gun===FROST)chill(a)
  if(gun===STORM&&++counts[1]>=BOLT.every){counts[1]=0;pending.push({p:feet(a),side:1})}
  if(gun===FLARE)ignite(a,0,true)
  if(gun===HOOK)rope(player,a,min(HOOKED.life,max(0,dist(a,player)-DUEL.hookStop)/HOOKED.speed+.15))
  if(gun===LIGHT&&light(a))share('lit',{to:a.who?.id})
 }

 // ---------- Frostbite and Bloodmoon
 const cold=new Map()
 function chill(a){
  const c=cold.get(a);if(c){c.until=elapsed+CHILL;return}
  cold.set(a,{until:elapsed+CHILL,worn:new Map()})
  if(a===player)noise(4300,.16,.3)
 }
 const slowOf=a=>{
  if(pushing)return 1
  if(holds.size&&holds.get(a)>elapsed||pulls.size&&pulls.has(a)||knocked.size&&knocked.has(a))return 0
  return cold.size&&cold.has(a)?SLOW:1
 }
 function thaw(a){const c=cold.get(a);if(c){undress(c.worn);cold.delete(a)}}
 function stepCold(dt){
  for(const [a,c] of cold){
   if(elapsed>c.until||!(a.hp>0)){thaw(a);continue}
   if(a===player||ghosts.has(a))continue
   LegendKills.paint(a.root,LegendKills.FROST,c.worn)
   if(rnd()<dt*16)puff(feet(a).add(new V(rand(-.35,.35),rand(-.6,.7),rand(-.35,.35))),new V(0,-.3,0),.7,.09,.03,'ice')
  }
 }
 function landed(gun){
  if(gun!==BLOOD||off()||!(player.hp>0)||player.hp>=100)return
  player.hp=min(100,player.hp+(duel()?DUEL.heal:HEAL));sip=1
 }
 let sip=0

 // ---------- Wraith
 const ghosts=new Map()
 function forget(a){
  thaw(a);const g=ghosts.get(a);if(g){undress(g.worn);ghosts.delete(a)}
  holds.delete(a);pulls.delete(a);knocked.delete(a);const l=lit.get(a);if(l){scene.remove(l.s);lit.delete(a)}
 }
 let frost=0,ghost=0,since=0,tag=null,shown='',veil=0,peerGhost=0
 const ownWorn=new Map(),peerWorn=new Map()
 function ghostOn(){
  if(off()||player.hp<=0)return
  if(!(ghost>0)){since=0;tone(880,330,.1,.5);noise(760,.1,.6)}
  ghost=GHOST
  for(const a of actors)if(a.target===player&&dist(a,player)>3.5){a.target=null;a.think=rand(.15,.35)}
  share('ghost',{on:true})
 }
 function ghostOff(){
  if(!(ghost>0))return
  ghost=0;tone(300,620,.06,.25)
  share('ghost',{on:false})
 }
 function undress(worn){for(const [m,{was,now}] of worn)if(m.material===now)m.material=was;worn.clear()}
 // The burst that made the kill may finish. After that a shot gives you away.
 function fired(){if(ghost>0&&since>GRACE)ghostOff()}
 function killed(a,gun,source){
  thaw(a)
  if(gun!==WRAITH||a.player||a.partner)return
  if(source===player)ghostOn()
  else if(source===basinPeer&&basin?.host)sendBasin({t:'ghostKill'})
 }
 // How far off a rival can notice each player, as a multiple of the distance.
 const veilOf=b=>b===player&&ghost>0||b===basinPeer&&peerGhost>elapsed?9:1
 function ui(dt){
  if(!tag){
   const css=document.createElement('style')
   css.textContent='#legendTag{position:absolute;left:50%;bottom:19%;transform:translateX(-50%);font-size:14px;letter-spacing:.16em;text-transform:uppercase;color:#ffd9a8;text-shadow:0 1px 6px #000;white-space:nowrap}'+
    '#legendVeil{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 42%,#ff3d6e30 74%,#1a0410c0 100%)}'+
    '#legendCold,#legendSip{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 40%,#9fe8ff38 72%,#d8f6ffb0 100%)}#legendSip{background:radial-gradient(ellipse at center,transparent 58%,#ff1f2e4a 100%)}'
   document.head.appendChild(css)
   const v=document.createElement('div');v.id='legendVeil';$('hud').prepend(v)
   tag=document.createElement('div');tag.id='legendTag';tag.hidden=true;$('hud').appendChild(tag)
   tag.veil=v
   for(const n of ['legendCold','legendSip']){const e=document.createElement('div');e.id=n;$('hud').prepend(e);tag[n]=e}
  }
  veil+=((ghost>0?min(1,ghost*2):0)-veil)*(1-Math.exp(-dt*9))
  tag.veil.style.opacity=veil.toFixed(2)
  frost+=((cold.has(player)?1:0)-frost)*(1-Math.exp(-dt*8));sip=max(0,sip-dt*3)
  tag.legendCold.style.opacity=frost.toFixed(2);tag.legendSip.style.opacity=sip.toFixed(2)
  const drum=weapon===2&&!unarmed&&!carrying&&propIndex===BREATH&&ammo===1&&!reload&&!off()
  const held=weapon===2&&!unarmed&&!carrying&&!off()?propIndex:-1,wait=nextHole-elapsed
  const text=ghost>0?'Ghost walk   /   '+ghost.toFixed(1)+' s':drum?'Last shell   /   Fire breath':stunned()?'Knocked down':cold.has(player)?'Frozen':holds.get(player)>elapsed?'Pinned':
   held===STAR?charge<=0?'Starfall   /   Hold to charge':charge<1?'Starfall   /   Charging '+Math.round(charge*100)+'%':'Starfall   /   Let go to call it down':
   held===SPIN&&spin>.02?'Spin   /   '+Math.round(60/(gunWait[SPIN]*pace(SPIN)))+' rpm':
   held===STORM&&!basin?.guest?'Lightning   /   '+counts[1]+' of '+BOLT.every:held===VOID?wait>0?'Black hole   /   '+Math.ceil(wait)+' s':'Black hole   /   Ready':''
  if(text!==shown){shown=text;tag.textContent=text;tag.hidden=!text}
 }


 // ---------- 2.22 guns
 //  Rivet Gun: a hit pins the target to the wall behind it.
 //  Flare Pistol: sets the target alight and lights the place up.
 //  Brush Cutter: rounds go through thin walls, planks and fences.
 //  Harpoon Rifle: a hit drags the target to the shooter.
 //  Yellowjacket: rounds bend toward the nearest enemy.
 //  Ricochet: rounds bounce off walls up to three times.
 //  Ironwood: fires faster the longer the trigger is held.
 //  Mirage: a reload leaves a copy of the shooter that draws fire.
 //  Tidecaller: each shot sends a wave that knocks enemies over.
 //  Lantern: enemies hit glow through walls and smoke.
 //  Bramble: missed rounds grow thorns that hurt enemies.
 //  Hydra: a pellet that hits splits into three.
 //  Storm Crown: lightning where the round lands, jumping to enemies nearby.
 //  Starfall: hold to charge, let go, and a meteor falls where you aimed.
 const PIN=36,FLARE=37,BRUSH=38,HOOK=39,SEEK=40,RICO=41,SPIN=42,DECOY=43,WAVE=44,LIGHT=45,THORN=46,SPLIT=47,CROWN=48,STAR=49
 const PINNED={wall:1,free:.4,reach:2},FLARED={life:8,burn:4.1,tick:8},HOOKED={life:1.8,stop:2.2,speed:22}
 const SEEKING={cone:.1,turn:.75},BOUNCES=3,SPUN={time:2.2,fast:.6},MIRAGE={life:5,reach:45}
 const TIDE={range:12,wide:.62,knock:1.3,shove:.35,push:7},GLOW=6,THORNS={life:7,reach:1.3,hurt:9,every:.5,most:14,merge:1.2,gap:.3}
 const SPLITS={n:3,cone:.35,reach:7},CROWNED={spot:80,near:2.2,links:[70,55,40,30],jump:9},STARS={charge:1,fall:.9,power:240,core:1.6,reach:6}
 Object.assign(DUEL,{pin:.5,hookStop:3,knock:.8,thorn:4,crown:35,chain:25,star:70,starCore:1.5,starReach:5})
 // What each power does, for the backpack's detail panel.
 const ABOUT={[PIN]:'Pins for 1 s against a wall, 0.4 s in the open',[FLARE]:'Burns for 4 s and lights the place for 8 s',[BRUSH]:'Goes through 2 thin walls or planks',
  [HOOK]:'Drags the target to 2 m from you',[SEEK]:'Bends toward an enemy within 6° of your aim',[RICO]:'Bounces off walls up to 3 times',
  [SPIN]:'Speeds up to '+Math.round(60/(gunWait[SPIN]*(1-SPUN.fast)))+' rpm over '+SPUN.time+' s',[DECOY]:'Each reload leaves a copy of you for 5 s',
  [WAVE]:'Knocks enemies within 12 m off their feet for 1.3 s',[LIGHT]:'Hit enemies glow for 6 s through walls and smoke',
  [THORN]:'Missed rounds grow thorns for 7 s, 9 damage every half second',[SPLIT]:'Each pellet that hits splits into 3',
  [CROWN]:'Lightning where it lands, jumping to 4 enemies',[STAR]:'Hold 1 s, let go: a meteor lands 1 s later'}
 const about=i=>ABOUT[i]||''
 const quarry=()=>prey().filter(a=>!a.villager)
 const movable=a=>!a.villager&&!a.ridge?.boss&&!a.player&&!a.partner&&!a.ally
 let pushing=false

 // ---------- Rivet Gun and Harpoon Rifle: held still, or dragged in
 const holds=new Map(),pulls=new Map()
 function hold(a,s){holds.set(a,max(holds.get(a)||0,elapsed+s));if(!a.player)a.cool=max(a.cool||0,min(s,.6))}
 const nailShape=new T.CylinderGeometry(.006,.006,.12,6).rotateX(PI/2),nailPaint=std(0x8a9096,{metalness:.8,roughness:.4})
 const nails=[]
 function nail(p,d){
  const n=mesh(scene,nailShape,nailPaint);n.position.copy(p);n.lookAt(p.clone().add(d));nails.push({n,until:elapsed+8})
  if(nails.length>12){scene.remove(nails[0].n);nails.shift()}
  noise(3200,.12/(1+camera.position.distanceTo(p)*.07),.05);tone(1400,900,.05,.05)
 }
 function pin(a,source){
  if(!movable(a)||!(a.hp>0))return
  const from=source===player?camera.position.clone():eye(source),c=a.chest.getWorldPosition(new V()),d=c.clone().sub(from).setY(0)
  if(d.lengthSq()<.01)return
  d.normalize()
  const w=wallRay(c,d,PINNED.reach),wall=w<PINNED.reach
  hold(a,wall?PINNED.wall:PINNED.free)
  if(wall){const q=c.clone().addScaledVector(d,w-.04);nail(q,d);share('nail',{p:q.toArray(),d:d.toArray()})}
 }
 const ropeGeo=new T.BufferGeometry().setFromPoints([new V(),new V()]),ropes=[]
 const ropePaint=new T.LineBasicMaterial({color:0xd8cfb0,transparent:true,opacity:.85})
 // A line from whoever fired to what they hooked, for as long as the pull lasts.
 function rope(from,to,life){
  const l=new T.Line(ropeGeo.clone(),ropePaint);l.frustumCulled=false;scene.add(l);ropes.push({l,from,to,life})
 }
 const gunTip=who=>who===player?camera.position.clone().add(new V(.16*(1-zoom),-.13,-.6).applyQuaternion(camera.quaternion)):who?.prop?.visible?who.prop.localToWorld(new V(0,.01,-.59)):eye(who)
 function stepRopes(dt){
  for(let i=ropes.length-1;i>=0;i--){
   const r=ropes[i];r.life-=dt
   const a=gunTip(r.from),b=r.to===player?camera.position.clone().addScaledVector(upAxis,-.3):r.to?.chest?.getWorldPosition(new V())
   if(r.life<=0||!b){scene.remove(r.l);r.l.geometry.dispose();ropes.splice(i,1);continue}
   r.l.geometry.setFromPoints([a,b])
  }
 }
 function hook(a,source,stop=HOOKED.stop){
  if(!(a.hp>0)||a!==player&&!movable(a))return
  pulls.set(a,{to:source,t:0,stop});rope(source,a,min(HOOKED.life,max(0,dist(a,source)-stop)/HOOKED.speed+.15))
  noise(900,.2/(1+camera.position.distanceTo(a.root.position)*.06),.25);tone(220,520,.08,.25)
 }
 function stepPulls(dt){
  for(const [a,p] of pulls){
   p.t+=dt
   const to=p.to?.root?.position
   if(!to||p.t>HOOKED.life||!(a.hp>0)){pulls.delete(a);continue}
   const x=to.x-a.root.position.x,z=to.z-a.root.position.z,d=hypot(x,z)
   if(d<=p.stop){pulls.delete(a);hold(a,.3);continue}
   vel.copy(a.vel);a.vel.set(x/d,0,z/d).multiplyScalar(min(HOOKED.speed,(d-p.stop)/dt));pushing=true;moveActor(a,dt);pushing=false;a.vel.copy(vel)
  }
 }

 // ---------- Flare Pistol
 const flareLight=new T.PointLight(0xff5a3a,0,28,1.6);scene.add(flareLight)
 let flareAt=null,flareLeft=0
 function flare(p){
  flareAt=p.clone().addScaledVector(upAxis,.4);flareLeft=FLARED.life;flareLight.position.copy(flareAt)
  for(let i=0;i<40;i++)puff(p,new V(rand(-3,3),rand(1,5),rand(-3,3)),rand(.3,.8),.18,.03,'fire',-4)
  const v=1/(1+camera.position.distanceTo(p)*.06);noise(1800,.25*v,.5);tone(700,240,.1*v,.6)
 }
 function stepFlare(dt){
  if(flareLeft<=0){flareLight.intensity=0;return}
  flareLeft=max(0,flareLeft-dt)
  const fade=smooth(flareLeft/1.2)*smooth((FLARED.life-flareLeft)/.15)
  flareLight.intensity=34*fade*(.85+.15*sin(elapsed*31)*sin(elapsed*13))
  if(rnd()<dt*40)puff(flareAt,new V(rand(-.6,.6),rand(.6,2),rand(-.6,.6)),rand(.4,.9),.22,.05,'fire',1.2)
 }
 function ignite(a,side,duel=false){
  if(!(a.hp>0))return
  burning.set(a,duel?{left:3,next:.5,duel:true,gen:a.generation||0}:{left:FLARED.burn,next:.5,side,gen:a.generation||0,tick:FLARED.tick})
  if(basin?.host&&!duel)sendBasin({t:'burn',i:bodyIndex(a)})
 }

 // ---------- Brush Cutter: the first surface may be thin enough to go through
 function pierce(from,dir,limit,gun){
  let c=surfaceShot(from,dir,limit)
  if(gun!==BRUSH)return c
  let o=from.clone(),used=0
  for(let n=0;n<2;n++){
   if(c.distance>=limit-used-.01||c.kind==='earth'||c.kind==='water')break
   const q=o.clone().addScaledVector(dir,c.distance),probe=q.clone().addScaledVector(dir,.45)
   const back=surfaceShot(probe,dir.clone().negate(),.45)
   if(back.distance>=.44||back.distance<.02)break
   leaveMark(c,q)
   const through=c.distance+(.45-back.distance)+.02
   for(let i=0;i<6;i++)puff(q.clone().addScaledVector(dir,.45-back.distance),dir.clone().multiplyScalar(rand(1,3)).add(new V(rand(-.6,.6),rand(-.2,.8),rand(-.6,.6))),.3,.05,.02,'chip')
   used+=through;o.addScaledVector(dir,through)
   c=surfaceShot(o,dir,limit-used)
  }
  return {...c,distance:used+c.distance}
 }
 // A partner's shot that went around or through cover still counts on the host.
 const through=w=>w===BRUSH||w===RICO||w===SPLIT

 // ---------- Yellowjacket: the shot leans toward the enemy nearest the aim
 function aim(gun,o,d){
  if(gun!==SEEK||off())return d
  let best=null,most=SEEKING.cone
  for(const a of [...(duel()?Arena.foes():quarry())]){
   if(!a.chest||!a.root.visible)continue
   const c=a.chest.getWorldPosition(new V()),v=c.sub(o),l=v.length()
   if(l>gunReachOf(SEEK)||l<1)continue
   v.multiplyScalar(1/l);const ang=Math.acos(clamp(v.dot(d),-1,1))
   if(ang<most&&wallRay(o,v,l)>=l-.3){most=ang;best=v}
  }
  if(!best)return d
  for(let i=0;i<3;i++)puff(o.clone().addScaledVector(best,2+i*2.5),new V(),.12,.08,.02,'amber')
  return d.clone().lerp(best,SEEKING.turn).normalize()
 }

 // ---------- Ironwood
 let spin=0,spinTone=0
 const pace=g=>g===SPIN?1-SPUN.fast*spin:1
 function stepSpin(dt){
  const on=weapon===2&&!unarmed&&!carrying&&propIndex===SPIN&&shoot&&ammo>0&&!reload&&state==='play'&&!off()
  spin=on?min(1,spin+dt/SPUN.time):max(0,spin-dt*1.5)
  if(on&&(spinTone-=dt)<=0){spinTone=.18;tone(90+160*spin,100+170*spin,.025,.16)}
 }

 // ---------- Ricochet, Bramble, Hydra, Storm Crown and Starfall act where the round lands
 let depth=0,splitting=false,lastEnd=null
 const reflect=(d,n)=>d.clone().addScaledVector(n,-2*d.dot(n)).normalize()
 // Called at the end of every bullet or pellet. contact is the surface the ray
 // met; onSurface means it hit that and nothing else.
 function after(from,dir,point,hitAny,contact,onSurface,left,gun){
  lastEnd=point.clone()
  if(gun===RICO&&onSurface&&depth<BOUNCES&&left>1&&contact?.n){
   const n=contact.n.clone(),r=reflect(dir,n),start=point.clone().addScaledVector(n,.03)
   for(let i=0;i<8;i++)puff(point,n.clone().multiplyScalar(rand(1,3)).add(new V(rand(-1,1),rand(0,1.5),rand(-1,1))),.25,.05,.015,'spark')
   const v=1/(1+camera.position.distanceTo(point)*.08);tone(2600,1700,.05*v,.08)
   depth++;resolveAttack(false,start,r,left,gun);depth--
   trace(start,lastEnd)
  }
  if(gun===THORN&&onSurface)grow(point,contact,1,!basin?.guest)
  if(gun===SPLIT&&hitAny&&!splitting){
   splitting=true
   // Off a wall the pieces spray back out of it, through a body they carry on.
   const wall=onSurface&&contact?.n,base=wall?reflect(dir,contact.n):dir,from=wall?point.clone().addScaledVector(contact.n,.05):point.clone().addScaledVector(dir,.7)
   for(let i=0;i<SPLITS.n;i++){
    const u=new V(0,1,0).cross(base).normalize(),w=base.clone().cross(u),a=rand(0,TAU),r=rand(.12,SPLITS.cone)
    const d=base.clone().addScaledVector(u,cos(a)*r).addScaledVector(w,sin(a)*r).normalize(),s=from
    resolveAttack(false,s,d,SPLITS.reach,gun);trace(point,lastEnd)
   }
   splitting=false
   for(let i=0;i<6;i++)puff(point,new V(rand(-2,2),rand(0,2),rand(-2,2)),.3,.07,.02,'wisp')
  }
 }

 // ---------- Mirage: a copy of the shooter that draws fire for a moment
 const decoys=[],spare=[]
 function figure(){
  let a=spare.pop()
  if(!a){
   a=soldier(player.ambushModel);actors.splice(actors.indexOf(a),1);a.partner=true;a.decoy=true;dressPatrolProp(a);a.worn=new Map()
  }
  return a
 }
 function decoy(p,face,owner,live){
  const old=decoys.findIndex(d=>d.owner===owner)
  if(old>=0)drop(old)
  if(!player.ambushModel)return
  const a=figure();place(a,p.x,p.z);a.root.rotation.y=face;a.hp=100;a.viewIndex=DECOY
  LegendKills.paint(a.root,LegendKills.MIRAGE,a.worn)
  decoys.push({a,owner,until:elapsed+MIRAGE.life,live})
  for(let i=0;i<24;i++)puff(a.root.position.clone().add(new V(rand(-.4,.4),rand(.1,1.8),rand(-.4,.4))),new V(0,rand(.2,.8),0),.6,.12,.03,'mirage')
  const v=1/(1+camera.position.distanceTo(p)*.07);tone(520,1040,.07*v,.4);noise(2600,.06*v,.4)
 }
 function drop(i){
  const d=decoys[i];decoys.splice(i,1)
  for(let k=0;k<20;k++)puff(d.a.root.position.clone().add(new V(rand(-.4,.4),rand(.1,1.8),rand(-.4,.4))),new V(rand(-1,1),rand(.3,1.2),rand(-1,1)),.5,.1,.02,'mirage')
  undress(d.a.worn);d.a.root.visible=d.a.shadow.visible=false;d.a.hp=0;spare.push(d.a)
 }
 // Reloading the Mirage.
 function reloaded(){
  if(propIndex!==DECOY||off()||player.hp<=0)return
  const p=player.root.position.clone(),face=yaw
  decoy(p,face,player,true);share('decoy',{p:p.toArray(),y:+face.toFixed(3)})
 }
 // The decoy an enemy shoots at instead of its target, if its target left one near.
 function lure(a,enemy){
  if(!decoys.length||!enemy)return null
  const d=decoys.find(d=>d.live&&d.owner===enemy)
  return d&&dist(a,d.a)<MIRAGE.reach?d.a:null
 }
 function stepDecoys(dt){
  for(let i=decoys.length-1;i>=0;i--){
   const d=decoys[i]
   if(elapsed>d.until||state!=='play'){drop(i);continue}
   animateActor(d.a,dt,0);remoteVariant(d.a,DECOY,0)
   LegendKills.paint(d.a.root,LegendKills.MIRAGE,d.a.worn)
   if(rnd()<dt*10)puff(d.a.root.position.clone().add(new V(rand(-.35,.35),rand(.2,1.7),rand(-.35,.35))),new V(0,rand(.1,.4),0),.6,.08,.02,'mirage')
  }
 }

 // ---------- Tidecaller
 const knocked=new Map()
 let selfKnock=null,stunUntil=0
 function wave(p,d){
  if(off())return
  surge(p,d)
  share('wave',{p:p.toArray(),d:d.toArray(),...(duel()?{to:Arena.foes().filter(a=>inWave(p,d,a)).map(a=>a.who.id)}:{})})
  if(duel()||basin?.guest)return
  for(const a of quarry())if(movable(a)&&inWave(p,d,a))knock(a,d)
 }
 function inWave(p,d,a){
  const to=a.root.position.clone().addScaledVector(upAxis,1).sub(p),l=to.length()
  if(l>TIDE.range)return false
  to.multiplyScalar(1/l)
  return to.dot(d)>=cos(TIDE.wide)&&wallRay(p,to,l)>=l-.35
 }
 function surge(p,d){
  const u=new V(0,1,0).cross(d).normalize()
  for(let i=0;i<150;i++){
   const s=rand(-1,1),dir=d.clone().addScaledVector(u,s*TIDE.wide).setY(rand(-.05,.25)).normalize()
   puff(p.clone().addScaledVector(d,.8).addScaledVector(upAxis,-.4),dir.multiplyScalar(rand(14,22)),rand(.4,.75),.22,rand(.6,1.3),'tide',-2,rand(0,.12))
  }
  lamp.color.setHex(0x3ee0c8);lamp.position.copy(p).addScaledVector(d,4);glare=max(glare,.5)
  const v=1/(1+camera.position.distanceTo(p)*.07);noise(420,.5*v,.9);noise(160,.4*v,1.1,.05);tone(70,40,.3*v,.8)
 }
 function knock(a,d,send=true){
  knocked.set(a,{t:0,d:d.clone().setY(0).normalize(),life:TIDE.knock})
  a.cool=max(a.cool||0,TIDE.knock);a.reaction=.34
  if(send&&basin?.host)sendBasin({t:'knock',i:bodyIndex(a),d:d.toArray().map(n=>+n.toFixed(3))})
 }
 function stepKnocked(dt){
  for(const [a,k] of knocked){
   k.t+=dt
   if(k.t>k.life||!(a.hp>0)||a.fall){knocked.delete(a);continue}
   if(k.t<TIDE.shove&&!basin?.guest){vel.copy(a.vel);a.vel.copy(k.d).multiplyScalar(TIDE.push*(1-k.t/TIDE.shove));pushing=true;moveActor(a,dt);pushing=false;a.vel.copy(vel)}
   applyProneBody(a,smooth(k.t/.25)*smooth((k.life-k.t)/.4))
  }
  if(selfKnock){
   selfKnock.t+=dt
   if(selfKnock.t<TIDE.shove&&player.hp>0){vel.copy(player.vel);player.vel.copy(selfKnock.d).multiplyScalar(TIDE.push*(1-selfKnock.t/TIDE.shove));pushing=true;moveActor(player,dt);pushing=false;player.vel.copy(vel)}
   else selfKnock=null
  }
 }
 const stunned=()=>elapsed<stunUntil

 // ---------- Lantern
 const lit=new Map(),litPaint=new T.SpriteMaterial({map:glow,color:0xffc23a,transparent:true,opacity:.75,depthTest:false,depthWrite:false,fog:false,blending:T.AdditiveBlending})
 function light(a){
  if(!a?.chest||!(a.hp>0))return
  const l=lit.get(a)
  if(l){const tell=l.until-elapsed<GLOW-1;l.until=elapsed+GLOW;return tell}
  const s=new T.Sprite(litPaint);s.scale.set(1.15,2.1,1);s.renderOrder=999;s.frustumCulled=false;scene.add(s)
  lit.set(a,{until:elapsed+GLOW,s})
  if(basin?.host)sendBasin({t:'lit',i:bodyIndex(a)})
  return true
 }
 function stepLit(){
  for(const [a,l] of lit){
   if(elapsed>l.until||!(a.hp>0)||!a.root.visible){scene.remove(l.s);lit.delete(a);continue}
   l.s.position.copy(a.root.position).addScaledVector(upAxis,.95)
   l.s.material.opacity=.75*smooth((l.until-elapsed)/.6)
  }
 }

 // ---------- Bramble
 const patches=[],thornShape=new T.ConeGeometry(.028,.5,5).translate(0,.25,0),thornPaint=std(0x2f3d18,{roughness:.8,emissive:0x1a3a06,emissiveIntensity:.6}),thornTip=flat(0x7dff4a)
 const tipShape=new T.ConeGeometry(.012,.09,5).translate(0,.5,0)
 let lastThorn=-9
 function grow(p,contact,side,live){
  if(off()||elapsed-lastThorn<THORNS.gap&&side===1)return
  if(side===1)lastThorn=elapsed
  p=p.clone();if(!contact?.n||contact.n.y<.5)p.y=solidY(p.x,p.z,p.y+.3)
  const near=patches.find(q=>q.p.distanceTo(p)<THORNS.merge)
  if(near){near.until=elapsed+THORNS.life;return}
  if(patches.length>=THORNS.most)wither(0)
  const g=group(scene,p.x,p.y,p.z)
  for(let i=0;i<9;i++){
   const a=i*2.4,r=.15+.75*Math.sqrt((i+.5)/9),t=group(g,r*cos(a),0,r*sin(a))
   t.rotation.set(rand(-.5,.5),rand(0,TAU),rand(-.5,.5));t.scale.setScalar(rand(.6,1.3))
   mesh(t,thornShape,thornPaint);mesh(t,tipShape,thornTip)
  }
  g.scale.set(1,.01,1)
  patches.push({p,g,side,live,until:elapsed+THORNS.life,tick:THORNS.every,t:0})
  if(side===1)share('thorn',{p:p.toArray()})
  noise(1100,.08/(1+camera.position.distanceTo(p)*.07),.3)
 }
 function wither(i){scene.remove(patches[i].g);patches.splice(i,1)}
 function stepThorns(dt){
  for(let i=patches.length-1;i>=0;i--){
   const q=patches[i];q.t+=dt
   q.g.scale.y=max(.01,smooth(q.t/.4)*smooth((q.until-elapsed)/.6))
   if(elapsed>q.until){wither(i);continue}
   if(!q.live||(q.tick-=dt)>0)continue
   q.tick+=THORNS.every
   const inside=a=>{const x=a.root.position.x-q.p.x,z=a.root.position.z-q.p.z;return x*x+z*z<THORNS.reach**2&&abs(a.root.position.y-q.p.y)<1.2}
   if(duel()){for(const a of Arena.foes())if(inside(a))Arena.harm(a,DUEL.thorn,THORN)}
   else for(const a of prey())if(inside(a))strike(a,THORNS.hurt,q.side)
  }
 }

 // ---------- Storm Crown
 function arc(a,b){
  const n=Math.ceil(a.distanceTo(b)*5),side=new V(rand(-1,1),rand(-1,1),rand(-1,1))
  for(let i=0;i<=n;i++){const u=i/n,q=a.clone().lerp(b,u),j=.35*sin(PI*u);q.add(new V(rand(-j,j),rand(-j,j),rand(-j,j)));puff(q,new V(),rand(.18,.35),.32,.1,'bolt')}
 }
 // Where the lightning jumps from the spot: the nearest enemy each time.
 function chain(p,list,skip=[]){
  const out=[],used=new Set(skip);let at=p
  for(let k=0;k<CROWNED.links.length;k++){
   let best=null,d0=CROWNED.jump
   for(const a of list){if(used.has(a))continue;const c=feet(a),d=c.distanceTo(at);if(d<d0&&wallRay(at,c.clone().sub(at).normalize(),d)>=d-.4){d0=d;best=a}}
   if(!best)break
   used.add(best);out.push(best);at=feet(best)
  }
  return out
 }
 function crown(p,side,live){
  flashBolt(p)
  if(!live){if(side===1)share('crown',{p:p.toArray()});return}
  let pts=[]
  if(duel()){
   around(p,DUEL.crown,1.2,2.5,CROWN)
   const got=chain(p,Arena.foes(),Arena.foes().filter(a=>feet(a).distanceTo(p)<2.5));let at=p
   got.forEach(a=>{const c=feet(a);arc(at,c);Arena.harm(a,DUEL.chain,CROWN);pts.push(c.toArray());at=c})
  }else{
   const spot=prey().filter(a=>feet(a).distanceTo(p)<CROWNED.near)
   for(const a of spot)strike(a,CROWNED.spot,side)
   const got=chain(p,prey().filter(a=>a.hp>0),spot);let at=p
   got.forEach((a,k)=>{const c=feet(a);arc(at,c);if(a.hp>0)strike(a,CROWNED.links[k],side);pts.push(c.toArray());at=c})
  }
  pts=pts.map(q=>q.map(n=>+n.toFixed(2)))
  if(side===1)share('crown',{p:p.toArray(),c:pts})
  else if(basin?.host)sendBasin({t:'arc',p:p.toArray(),c:pts})
 }
 function arcs(p,c){if(!Array.isArray(c))return;let at=p;for(const q of c.slice(0,4))if(trailVector(q)){const b=new V().fromArray(q);arc(at,b);at=b}}

 // ---------- Starfall
 const meteors=[],rock=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff0b8,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 const ring=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff0b8,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
 ring.visible=false;scene.add(ring)
 let charge=0,free=false,chargeTone=0
 // True while the trigger only charges the Starfall.
 const hold_=g=>g===STAR&&!free&&!off()
 function stepCharge(dt){
  const on=weapon===2&&!unarmed&&!carrying&&propIndex===STAR&&ammo>0&&!reload&&fireWait<=0&&state==='play'&&player.hp>0&&!off()&&!(basin?.pvp&&Arena.locked())
  if(on&&shoot){
   charge=min(1,charge+dt/STARS.charge)
   if((chargeTone-=dt)<=0){chargeTone=.2;tone(200+500*charge,220+520*charge,.04,.18)}
   const c=surfaceShot(camera.position,forward(),gunReachOf(STAR)),p=camera.position.clone().addScaledVector(forward(),c.distance)
   ring.visible=true;ring.position.copy(p).addScaledVector(upAxis,.2);ring.scale.setScalar(1+3*charge);ring.material.opacity=.25+.55*charge
   return
  }
  ring.visible=false
  if(on&&charge>=1){free=true;attack();free=false}
  charge=0
 }
 function meteor(p,side,live){
  const m=rock.clone();m.material=rock.material;m.scale.setScalar(2.4);scene.add(m)
  const from=p.clone().add(new V(rand(-12,12),46,rand(-12,12)))
  meteors.push({p:p.clone(),from,m,t:0,side,live})
  const v=1/(1+camera.position.distanceTo(p)*.04);tone(1600,180,.12*v,STARS.fall)
 }
 function stepMeteors(dt){
  for(let i=meteors.length-1;i>=0;i--){
   const m=meteors[i];m.t+=dt
   const u=min(1,m.t/STARS.fall);m.m.position.lerpVectors(m.from,m.p,u*u)
   for(let k=0;k<3;k++)puff(m.m.position,new V(rand(-1,1),rand(0,2),rand(-1,1)),rand(.4,.9),.9,.1,'star')
   if(u<1)continue
   scene.remove(m.m);meteors.splice(i,1)
   for(let k=0;k<90;k++)puff(m.p,new V(rand(-12,12),rand(1,12),rand(-12,12)),rand(.4,1.1),.8,.1,k%3?'fire':'star',-6)
   lamp.color.setHex(0xfff0b8);lamp.position.copy(m.p).addScaledVector(upAxis,2);glare=1
   const d=camera.position.distanceTo(m.p),v=1/(1+d*.04);noise(110,.9*v,1.6);noise(900,.5*v,.7);tone(55,25,.6*v,1.4)
   shake=max(shake,.08/(1+d*.05)*(prefs.motion===0?.2:1))
   if(!m.live)continue
   if(duel())around(m.p,DUEL.star,DUEL.starCore,DUEL.starReach,STAR)
   else burstAt(m.p.clone().addScaledVector(upAxis,.12),m.side,null,{power:STARS.power,core:STARS.core,reach:STARS.reach,safe:true})
  }
 }

 // ---------- hits on this machine's player in a duel, from another player's gun
 function wounded(w,source){
  if(w===PIN)hold(player,DUEL.pin)
  if(w===HOOK&&source)hook(player,source,DUEL.hookStop)
 }

 // ---------- per frame, messages, reset
 function step(dt){
  stepBurning(dt);stepCharges(dt);stepHoles(dt);stepBolts();stepCold(dt)
  stepPulls(dt);stepRopes(dt);stepFlare(dt);stepSpin(dt);stepDecoys(dt);stepKnocked(dt);stepLit();stepThorns(dt);stepMeteors(dt);stepCharge(dt)
  for(let i=nails.length-1;i>=0;i--)if(elapsed>nails[i].until){scene.remove(nails[i].n);nails.splice(i,1)}
  for(const [a,t] of holds)if(elapsed>t)holds.delete(a)
  for(const [a,g] of ghosts){
   if(elapsed>g.until||!(a.hp>0)){forget(a);continue}
   LegendKills.paint(a.root,LegendKills.GHOST,g.worn)
  }
  if(ghost>0){ghost-=dt;since+=dt;if(player.hp<=0||ghost<=0){ghost=.001;ghostOff()}}
  if(ghost>0){
   LegendKills.paint(overlay,LegendKills.GHOST,ownWorn)
   if(rnd()<dt*14)puff(camera.position.clone().addScaledVector(forward(),1.8).add(new V(rand(-1,1),rand(-1,.2),rand(-1,1))),new V(0,rand(.1,.5),0),.8,.12,.3,'wisp')
  }else if(ownWorn.size)undress(ownWorn)
  if(basinPeer&&peerGhost>elapsed&&basinPeer.hp>0)LegendKills.paint(basinPeer.root,LegendKills.GHOST,peerWorn)
  else if(peerWorn.size)undress(peerWorn)
  glare=max(0,glare-dt*1.5);lamp.intensity=38*glare*glare
  drawBits(dt);ui(dt)
 }
 let lastBreath=-9,lastDepth=-9,lastHole=-9
 // A duel: what another player's gun did. p is the arena's player record.
 const heard=new Map()
 function arena(who,m){
  if(!Arena.live()||!who?.avatar)return
  const a=who.avatar,foe=who.team!==Arena.teamOf(Arena.me)
  if(m.k==='ghost'){if(m.on===true&&a.hp>0){thaw(a);const g=ghosts.get(a);if(g)g.until=elapsed+GHOST+.2;else ghosts.set(a,{until:elapsed+GHOST+.2,worn:new Map()})}else{const g=ghosts.get(a);if(g)g.until=-1}return}
  if(m.k==='lit'){if(!foe&&m.to!==Arena.me){const t=Arena.others().find(q=>q.id===m.to)?.avatar;if(t)light(t)}return}
  if(!trailVector(m.p))return
  const key=who.id+m.k,gap={breath:.25,depth:.05,bolt:.12,hole:HOLE.rest*.7,flare:.3,nail:.05,decoy:.5,wave:.3,thorn:.1,crown:.5,meteor:1}[m.k]
  if(!gap||elapsed-(heard.get(key)??-9)<gap)return
  heard.set(key,elapsed)
  const p=new V().fromArray(m.p)
  if(m.k==='breath'){if(trailVector(m.d)){const d=new V().fromArray(m.d);if(abs(d.length()-1)<.05)flames(p.addScaledVector(upAxis,-.2),d.normalize())}}
  else if(m.k==='flare')flare(p)
  else if(m.k==='nail'){if(trailVector(m.d))nail(p,new V().fromArray(m.d).normalize())}
  else if(m.k==='decoy'){if(Number.isFinite(m.y))decoy(p,m.y,who,false)}
  else if(m.k==='wave'){
   if(!trailVector(m.d))return
   const d=new V().fromArray(m.d);if(abs(d.length()-1)>.05)return
   surge(p,d.normalize())
   if(foe&&Array.isArray(m.to)&&m.to.includes(Arena.me)&&player.hp>0&&player.root.position.distanceTo(p)<TIDE.range+3){
    const away=player.root.position.clone().sub(p).setY(0);if(away.lengthSq()<.01)away.copy(d)
    selfKnock={t:0,d:away.setY(0).normalize()};stunUntil=elapsed+DUEL.knock;hold(player,DUEL.knock)
   }
  }
  else if(m.k==='thorn'){if(patches.length<THORNS.most)grow(p,null,2,false)}
  else if(m.k==='crown'){flashBolt(p);arcs(p,m.c)}
  else if(m.k==='meteor'){if(meteors.length<4)meteor(p,2,false)}
  else if(m.k==='bolt')flashBolt(p)
  else if(m.k==='hole'){if(holes.length<6)open(p,2,false,foe)}
  else if(charges.length<30){const on=m.to===Arena.me?player:Arena.others().find(q=>q.id===m.to)?.avatar;attach(p,on?.chest&&center(on,p).distanceTo(p)<3?on:null,2,false)}
 }
 function message(m){
  if(!['breath','depth','hole','bolt','chill','ghost','ghostKill','nail','flare','burn','hook','lit','knock','wave','thorn','crown','arc','meteor','decoy'].includes(m.t))return false
  if(!basin?.duo||off())return true
  if(news(m))return true
  if(m.t==='ghost'){peerGhost=m.on===true&&basinPeer.hp>0?elapsed+GHOST+.2:0;return true}
  if(m.t==='ghostKill'){if(basin.guest)ghostOn();return true}
  if(m.t==='chill'){const a=basin.guest&&Number.isInteger(m.i)&&m.i>0?bodyActor(m.i):null;if(a&&a.hp>0&&!a.player&&!a.partner)chill(a);return true}
  if(m.t==='bolt'){if(basin.guest&&trailVector(m.p))flashBolt(new V().fromArray(m.p));return true}
  if(!trailVector(m.p)||!(basinPeer.hp>0)||basin.paused)return true
  const p=new V().fromArray(m.p),away=p.distanceTo(basinPeer.root.position)
  if(m.t==='breath'){
   if(!trailVector(m.d)||away>4||elapsed-lastBreath<.25)return true
   const d=new V().fromArray(m.d);if(abs(d.length()-1)>.05)return true
   lastBreath=elapsed;d.normalize();flames(p.clone().addScaledVector(upAxis,-.2),d)
   if(basin.host)burnAll(p,d,2)
  }else if(m.t==='hole'){
   if(away>gunReach[VOID]*1.3+5||elapsed-lastHole<HOLE.rest*.7)return true
   lastHole=elapsed;open(p,2,!!basin.host)
  }else{
   if(away>gunReach[DEPTH]*1.3+5||elapsed-lastDepth<.05||charges.length>30)return true
   lastDepth=elapsed
   const a=Number.isInteger(m.i)&&m.i>0?bodyActor(m.i):null
   attach(p,a&&!a.player&&!a.partner&&a.chest&&center(a,p).distanceTo(p)<3?a:null,2,!!basin.host)
  }
  return true
 }
 // Co-op: the 2.22 powers. The host decides damage, knocks and pulls; the guest draws.
 const last={}
 function news(m){
  const at=v=>trailVector(v)?new V().fromArray(v):null,body=i=>basin.guest&&Number.isInteger(i)&&i>0?bodyActor(i):null
  const often=(k,gap)=>{if(elapsed-(last[k]??-9)<gap)return true;last[k]=elapsed;return false}
  if(m.t==='nail'){const p=at(m.p),d=at(m.d);if(p&&d&&d.lengthSq()>.5&&!often('nail',.05))nail(p,d.normalize());return true}
  if(m.t==='flare'){const p=at(m.p);if(p&&!often('flare',.3))flare(p);return true}
  if(m.t==='burn'){const a=body(m.i);if(a?.hp>0&&!a.player&&!a.partner)burning.set(a,{left:FLARED.burn,next:.5,visual:true,gen:a.generation||0});return true}
  if(m.t==='hook'){const a=body(m.i),from=m.s===2?player:basinPeer;if(a?.chest)rope(from,a,min(HOOKED.life,max(0,dist(a,from)-HOOKED.stop)/HOOKED.speed+.15));return true}
  if(m.t==='lit'){const a=body(m.i);if(a&&!a.player&&!a.partner)light(a);return true}
  if(m.t==='knock'){const a=body(m.i),d=at(m.d);if(a?.hp>0&&d&&!a.partner)knock(a,d,false);return true}
  if(m.t==='arc'){const p=at(m.p);if(p&&basin.guest)arcs(p,m.c);return true}
  if(!(basinPeer.hp>0)||basin.paused)return true
  const p=at(m.p);if(!p)return true
  const away=p.distanceTo(basinPeer.root.position)
  if(m.t==='wave'){
   const d=at(m.d);if(!d||abs(d.length()-1)>.05||away>4||often('wave',.3))return true
   d.normalize();surge(p,d)
   if(basin.host)for(const a of quarry())if(movable(a)&&inWave(p,d,a))knock(a,d)
   return true
  }
  if(m.t==='thorn'){if(away<=gunReach[THORN]*1.3+5&&!often('thorn',.12))grow(p,null,2,!!basin.host);return true}
  if(m.t==='crown'){
   if(away>gunReach[CROWN]*1.3+5||often('crown',.5))return true
   if(basin.host)crown(p,2,true);else{flashBolt(p);arcs(p,m.c)}
   return true
  }
  if(m.t==='meteor'){if(away<=gunReach[STAR]*1.3+5&&!often('meteor',.9))meteor(p,2,!!basin.host);return true}
  if(m.t==='decoy'){if(away<4&&Number.isFinite(m.y)&&!often('decoy',.5))decoy(p,m.y,basinPeer,!!basin.host);return true}
  return true
 }
 function reset(){
  for(const c of charges)c.art.removeFromParent()
  for(const h of holes)scene.remove(h.art)
  for(const a of [...cold.keys(),...ghosts.keys()])forget(a)
  holes.length=pending.length=0;counts.fill(0);heard.clear();nextHole=sip=frost=0;lastHole=-9
  charges.length=bits.length=0;burning.clear();ghost=peerGhost=glare=veil=0;lamp.intensity=0;lastBreath=lastDepth=-9
  undress(ownWorn);undress(peerWorn);geo.setDrawRange(0,0)
  holds.clear();pulls.clear();knocked.clear();selfKnock=null;stunUntil=0;spin=charge=0;free=splitting=false;depth=0;flareLeft=0;flareLight.intensity=0;ring.visible=false
  for(const r of ropes){scene.remove(r.l);r.l.geometry.dispose()}ropes.length=0
  for(const n of nails)scene.remove(n.n);nails.length=0
  while(decoys.length)drop(0)
  for(const l of lit.values())scene.remove(l.s);lit.clear()
  while(patches.length)wither(0)
  for(const m of meteors)scene.remove(m.m);meteors.length=0
  for(const k in last)delete last[k]
 }
 return {BREATH,DEPTH,WRAITH,FROST,WAVE,STAR,SPIN,DECOY,breath,stick,fired,killed,ghostOn,struck,duelHit,landed,chill,slowOf,forget,arena,veilOf,step,message,reset,
  wave,aim,pierce,through,after,pace,charging:hold_,stunned,reloaded,lure,wounded,about,
  inspect:()=>({ghost,charges:charges.length,burning:burning.size,bits:bits.length,glare,holes:holes.length,cold:cold.size,ghosts:ghosts.size,count:counts[1],
   holds:holds.size,pulls:pulls.size,knocked:knocked.size,lit:lit.size,thorns:patches.length,meteors:meteors.length,decoys:decoys.length,spin,charge,flare:flareLeft,nails:nails.length,ropes:ropes.length})}
})()
