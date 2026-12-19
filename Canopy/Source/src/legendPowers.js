// Powers of three found guns.
//  Dragonbreath: the last shell in the drum is a wide breath of fire.
//  Wraith: a kill makes the shooter nearly invisible for three seconds.
//  Leviathan: the round sticks where it lands and blows up a second later.
// The host decides all damage. A guest asks for a breath or a charge, and each
// side draws the other's. Neither player is hurt by these.
const LegendPowers=(()=>{
 const BREATH=12,WRAITH=14,DEPTH=15
 const FIRE={range:10,wide:.42,near:150,far:55},CHARGE={power:170,core:1.5,reach:5,safe:true}
 const GHOST=3,GRACE=.4,FUSE=1
 // Effects never draw from the world's own random numbers.
 const rnd=Math.random,rand=(a,b)=>a+(b-a)*rnd()
 const off=()=>!!basin?.pvp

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
  wisp:()=>[1.3,.2,.5],fuse:()=>[.35,1.1,1.8]}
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
 function heat(p,d,target){
  const to=target.clone().sub(p),l=to.length()
  if(l>FIRE.range)return 0
  if(l>.8){
   to.multiplyScalar(1/l)
   if(to.dot(d)<cos(FIRE.wide+.35/l)||wallRay(p,to,l)<l-.35)return 0
  }
  return mix(FIRE.near,FIRE.far,smooth(l/FIRE.range))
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
   f.left-=dt;f.next-=dt
   if(f.left<=0||(a.generation||0)!==f.gen||a.hp>0&&!a.root.visible){burning.delete(a);continue}
   if(rnd()<dt*34){
    const p=(a.hp>0||a.fall?a.chest.getWorldPosition(new V()):fieldObjects.get(bodyId(a))?.position.clone())
    if(p)puff(p.add(new V(rand(-.28,.28),rand(-.5,.3),rand(-.28,.28))),new V(rand(-.2,.2),rand(.3,1),rand(-.2,.2)),rand(.4,.8),.28,.1,'fire',1.8)
   }
   if(f.next<=0&&a.hp>0){f.next=.5;strike(a,12,f.side);if(a.hp<=0)char(a,a.root.position.clone().add(new V(rand(-.4,.4),0,rand(-.4,.4))))}
  }
 }
 function breath(p,d){
  if(off())return
  flames(p.clone().add(new V(.16*(1-zoom),-.13,0).applyQuaternion(camera.quaternion)),d)
  shake=max(shake,.05*(prefs.motion===0?.2:1))
  if(basin?.duo)sendBasin({t:'breath',p:p.toArray(),d:d.toArray()})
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
 function stick(p,a){
  if(off())return
  attach(p,a||null,1,!basin?.guest)
  if(basin?.duo)sendBasin({t:'depth',p:p.toArray(),i:a?bodyIndex(a):undefined})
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
   if(c.live)burstAt(c.p.clone().addScaledVector(upAxis,.12),c.side,null,CHARGE)
  }
 }

 // ---------- Wraith
 let ghost=0,since=0,tag=null,shown='',veil=0,peerGhost=0
 const ownWorn=new Map(),peerWorn=new Map()
 function ghostOn(){
  if(off()||player.hp<=0)return
  if(!(ghost>0)){since=0;tone(880,330,.1,.5);noise(760,.1,.6)}
  ghost=GHOST
  for(const a of actors)if(a.target===player&&dist(a,player)>3.5){a.target=null;a.think=rand(.15,.35)}
  if(basin?.duo)sendBasin({t:'ghost',on:true})
 }
 function ghostOff(){
  if(!(ghost>0))return
  ghost=0;tone(300,620,.06,.25)
  if(basin?.duo)sendBasin({t:'ghost',on:false})
 }
 function undress(worn){for(const [m,{was,now}] of worn)if(m.material===now)m.material=was;worn.clear()}
 // The burst that made the kill may finish. After that a shot gives you away.
 function fired(){if(ghost>0&&since>GRACE)ghostOff()}
 function killed(a,gun,source){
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
    '#legendVeil{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 42%,#ff3d6e30 74%,#1a0410c0 100%)}'
   document.head.appendChild(css)
   const v=document.createElement('div');v.id='legendVeil';$('hud').prepend(v)
   tag=document.createElement('div');tag.id='legendTag';tag.hidden=true;$('hud').appendChild(tag)
   tag.veil=v
  }
  veil+=((ghost>0?min(1,ghost*2):0)-veil)*(1-Math.exp(-dt*9))
  tag.veil.style.opacity=veil.toFixed(2)
  const drum=weapon===2&&!unarmed&&!carrying&&propIndex===BREATH&&ammo===1&&!reload&&!off()
  const text=ghost>0?'Ghost walk   /   '+ghost.toFixed(1)+' s':drum?'Last shell   /   Fire breath':''
  if(text!==shown){shown=text;tag.textContent=text;tag.hidden=!text}
 }

 // ---------- per frame, messages, reset
 function step(dt){
  stepBurning(dt);stepCharges(dt)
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
 let lastBreath=-9,lastDepth=-9
 function message(m){
  if(!['breath','depth','ghost','ghostKill'].includes(m.t))return false
  if(!basin?.duo||off())return true
  if(m.t==='ghost'){peerGhost=m.on===true&&basinPeer.hp>0?elapsed+GHOST+.2:0;return true}
  if(m.t==='ghostKill'){if(basin.guest)ghostOn();return true}
  if(!trailVector(m.p)||!(basinPeer.hp>0)||basin.paused)return true
  const p=new V().fromArray(m.p),away=p.distanceTo(basinPeer.root.position)
  if(m.t==='breath'){
   if(!trailVector(m.d)||away>4||elapsed-lastBreath<.25)return true
   const d=new V().fromArray(m.d);if(abs(d.length()-1)>.05)return true
   lastBreath=elapsed;d.normalize();flames(p.clone().addScaledVector(upAxis,-.2),d)
   if(basin.host)burnAll(p,d,2)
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
  charges.length=bits.length=0;burning.clear();ghost=peerGhost=glare=veil=0;lamp.intensity=0;lastBreath=lastDepth=-9
  undress(ownWorn);undress(peerWorn);geo.setDrawRange(0,0)
 }
 return {BREATH,DEPTH,breath,stick,fired,killed,veilOf,step,message,reset,
  inspect:()=>({ghost,charges:charges.length,burning:burning.size,bits:bits.length,glare})}
})()
