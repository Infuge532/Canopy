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
  wisp:()=>[1.3,.2,.5],fuse:()=>[.35,1.1,1.8],bolt:t=>[1.6-t,2.2-t,3],void:t=>[.9-.5*t,.2,1.9-t],ice:()=>[.5,1,1.4]}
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
   if(f.next<=0&&a.hp>0){f.next=.5;strike(a,12,f.side);if(a.hp<=0)char(a,a.root.position.clone().add(new V(rand(-.4,.4),0,rand(-.4,.4))))}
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
  if(gun!==DEPTH&&gun!==VOID||off())return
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
 }

 // ---------- Frostbite and Bloodmoon
 const cold=new Map()
 function chill(a){
  const c=cold.get(a);if(c){c.until=elapsed+CHILL;return}
  cold.set(a,{until:elapsed+CHILL,worn:new Map()})
  if(a===player)noise(4300,.16,.3)
 }
 const slowOf=a=>cold.size&&cold.has(a)?SLOW:1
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
 function forget(a){thaw(a);const g=ghosts.get(a);if(g){undress(g.worn);ghosts.delete(a)}}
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
  const text=ghost>0?'Ghost walk   /   '+ghost.toFixed(1)+' s':drum?'Last shell   /   Fire breath':cold.has(player)?'Frozen':
   held===STORM&&!basin?.guest?'Lightning   /   '+counts[1]+' of '+BOLT.every:held===VOID?wait>0?'Black hole   /   '+Math.ceil(wait)+' s':'Black hole   /   Ready':''
  if(text!==shown){shown=text;tag.textContent=text;tag.hidden=!text}
 }

 // ---------- per frame, messages, reset
 function step(dt){
  stepBurning(dt);stepCharges(dt);stepHoles(dt);stepBolts();stepCold(dt)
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
  if(!trailVector(m.p))return
  const key=who.id+m.k,gap={breath:.25,depth:.05,bolt:.12,hole:HOLE.rest*.7}[m.k]
  if(!gap||elapsed-(heard.get(key)??-9)<gap)return
  heard.set(key,elapsed)
  const p=new V().fromArray(m.p)
  if(m.k==='breath'){if(trailVector(m.d)){const d=new V().fromArray(m.d);if(abs(d.length()-1)<.05)flames(p.addScaledVector(upAxis,-.2),d.normalize())}}
  else if(m.k==='bolt')flashBolt(p)
  else if(m.k==='hole'){if(holes.length<6)open(p,2,false,foe)}
  else if(charges.length<30){const on=m.to===Arena.me?player:Arena.others().find(q=>q.id===m.to)?.avatar;attach(p,on?.chest&&center(on,p).distanceTo(p)<3?on:null,2,false)}
 }
 function message(m){
  if(!['breath','depth','hole','bolt','chill','ghost','ghostKill'].includes(m.t))return false
  if(!basin?.duo||off())return true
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
 function reset(){
  for(const c of charges)c.art.removeFromParent()
  for(const h of holes)scene.remove(h.art)
  for(const a of [...cold.keys(),...ghosts.keys()])forget(a)
  holes.length=pending.length=0;counts.fill(0);heard.clear();nextHole=sip=frost=0;lastHole=-9
  charges.length=bits.length=0;burning.clear();ghost=peerGhost=glare=veil=0;lamp.intensity=0;lastBreath=lastDepth=-9
  undress(ownWorn);undress(peerWorn);geo.setDrawRange(0,0)
 }
 return {BREATH,DEPTH,WRAITH,FROST,breath,stick,fired,killed,ghostOn,struck,duelHit,landed,chill,slowOf,forget,arena,veilOf,step,message,reset,
  inspect:()=>({ghost,charges:charges.length,burning:burning.size,bits:bits.length,glare,holes:holes.length,cold:cold.size,ghosts:ghosts.size,count:counts[1]})}
})()
