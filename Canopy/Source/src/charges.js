// Local game inventory. No physical device parameters or weapon simulation.
// The two tokens share a field effect, cooldowns and a host-owned ledger.
const blastPower=250,blastCore=2.2,blastReach=8.2
let heldToken=null,tokenSerial=0,trailStock,guideAge=0
const thrownTokens=new Map(),guideDots=group(scene),guideShape=new T.SphereGeometry(.024,8,6)
const guideColor=flat(0xffd48b,{transparent:true,opacity:.86,depthWrite:false})
const guideMark=mesh(scene,new T.RingGeometry(.043,.051,40),guideColor)
guideColor.side=T.DoubleSide
guideMark.visible=guideDots.visible=false
for(let i=0;i<23;i++)mesh(guideDots,guideShape,guideColor)
// Placed stickies allowed per player: the kit holds few, the setting is only
// capped so a save or a co-op update stays a sane size.
const stickyLimit=100,burstStep=6
let burstLeft=burstStep
const endless=kind=>!!kind&&prefs.endlessSticky
const tossKit=[4,3] // grenades and sticky bombs everyone starts with
function newStock(){trailStock=[tossKit.slice(),tossKit.slice()]}
function holsterToken(){
 if(!heldToken)return
 $('fieldKeys').dataset.active=weapon===2?propNames[propIndex]:''
 heldToken=null;guideMark.visible=guideDots.visible=false;shoot=aim=false
}
function takeToken(kind){
 if(heldToken?.kind===kind){holsterToken();return}
 if(!endless(kind)&&!trailStock[mySide()-1][kind]){toast('No more in your field kit');return}
 if(useFX||rolling||traversal||carrying||cutting||placement||meleeFX||restingAt||exchange||clinch||reload||pickupTime>0)return
 shoot=aim=false;inspection=0;guideAge=0
 heldToken={kind,take:kind?'DrawDisc':'DrawOrb',time:0,press:false,send:false,released:false}
 noise(670,.079,.19)
}
function fieldTokenInput(a,repeat){
 let h=heldToken
 if(a==='KeyY'){
  if(!repeat){
   const any=[...thrownTokens.values()].some(o=>o.side===mySide()&&o.kind===1)
   if(any)issueTrail({op:'signal'})
   else toast('No sticky placed')
  }
  return true
 }
 if(h?.take==='Set'&&a==='Mouse0'&&!repeat&&endless(h.kind))h.again=true
 if(h&&['Cast','Set'].includes(h.take))return !['KeyW','KeyA','KeyS','KeyD','ControlLeft','ShiftLeft','KeyV','KeyH','KeyM'].includes(a)
 if(a==='Digit9'||a==='KeyT'){
  if(!repeat)takeToken(Number(a==='KeyT'))
  return true
 }
 if(!h)return false
 if(a==='Mouse2'){
  if(h.kind||h.short){holsterToken();return true}
  h.short=true;guideAge=0;return true
 }
 if(a==='Mouse0'){
  if(!repeat){h.press=true;if(h.kind)h.send=true}
  return true
 }
 if(a.startsWith('Digit')||['KeyP','KeyE','KeyQ','KeyR','KeyI','KeyZ','KeyC','KeyF','Space'].includes(a))holsterToken()
 return false
}
function releaseToken(){
 if(heldToken?.press&&!heldToken.kind)heldToken.send=true
}
function targetPatch(){
 const dir=forward(),p=camera.position.clone(),s=surfaceShot(p,dir,2.45)
 if(s.kind==='water'||s.distance>=2.45)return null
 const n=s.n.clone()
 if(s.kind==='earth'){
  let x=p.x+dir.x*s.distance,z=p.z+dir.z*s.distance
  n.set(skinY(x-.06,z)-skinY(x+.06,z),.12,skinY(x,z-.06)-skinY(x,z+.06)).normalize()
 }
 p.addScaledVector(dir,s.distance).addScaledVector(n,.027)
 return {p,n}
}
function castVector(){
 let p=camera.position.clone(),d=forward()
 return heldToken?.short?{p,v:d.multiplyScalar(5.7).addScaledVector(upAxis,1.06)}:{p,v:d.multiplyScalar(12.4).addScaledVector(upAxis,2.32)}
}
function castStep(o,dt){
 if(o.rest)return true
 let {p,v}=o
 v.y-=dt*13.8
 let len=v.length()*dt
 if(len<.0001)return false
 let dir=v.clone().normalize(),gap=obstacle(p,dir,len)
 if(gap<len-.0001){
  p.addScaledVector(dir,max(0,gap-.014));v.multiplyScalar(-.21);v.y=min(v.y,.62)
  return true
 }
 p.addScaledVector(v,dt)
 let floor=max(.017,solidY(p.x,p.z,p.y))+.056
 if(p.y<=floor){
  p.y=floor
  v.set(v.x*.56,abs(v.y)*.285,v.z*.56)
  if(v.y<.78||floor<.1){
   let sx=skinY(p.x-.16,p.z)-skinY(p.x+.16,p.z),sz=skinY(p.x,p.z-.16)-skinY(p.x,p.z+.16)
   if(floor>.1&&hypot(sx,sz)>.039&&Math.abs(floor-skinY(p.x,p.z))<.1){
    v.set(clamp(v.x+sx*1.25,-1.3,1.3),.12,clamp(v.z+sz*1.25,-1.3,1.3))
    return false
   }
   o.rest=true;v.set(0,0,0)
  }
  return true
 }
 return false
}
function showGuide(h){
 guideDots.visible=h.take==='Aim'&&!h.kind
 guideMark.visible=false
 if(h.kind&&h.take!=='Set'){
  let contact=targetPatch()
  h.valid=!!contact
  if(!contact)return
  guideMark.visible=true;guideMark.position.copy(contact.p)
  guideMark.quaternion.setFromUnitVectors(new V(0,0,1),contact.n)
 }else if(guideDots.visible){
  let path=castVector(),end=false
  for(let [i,o] of guideDots.children.entries()){
   o.visible=!end
   if(end)continue
   for(let j=0;j<3&&!end;j++)end=castStep(path,1/36)
   o.position.copy(path.p);o.scale.setScalar(.67+i*.072)
  }
 }
}
function moveToken(dt){
 let h=heldToken
 if(!h)return
 if(player.hp<=0||collapse||bearGrip||breachBusy()||restingAt||traversal||rolling||useFX||carrying){holsterToken();return}
 h.time+=dt;guideAge-=dt
 if(h.take.startsWith('Draw')&&h.time>=34/60&&h.press){
  if(h.kind){
   let spot=targetPatch()
   if(!spot){h.press=h.send=false;toast('Move closer to a surface')}
   else {h.take='Set';h.time=0;h.spot=spot}
  }else {h.take='Aim';h.time=0}
 }
 if(h.take==='Aim'&&!h.send&&!h.craft){h.clock=min(2.2,(h.clock||0)+dt);if(h.clock>=2.2)h.send=true}
 if(h.take==='Aim'&&h.send&&h.time>=22/60){h.take='Cast';h.time=0;noise(476,.12,.23)}
 if(h.take==='Cast'||h.take==='Set'){
  guideDots.visible=guideMark.visible=false
  if(!h.released&&h.time>=(h.kind?22:14)/60){
   h.released=true
   if(h.kind){
    let spot=targetPatch()
    if(spot&&spot.p.distanceTo(h.spot.p)<.86){
     issueTrail({op:'stick',p:spot.p.toArray(),v:spot.n.toArray(),free:endless(1)})
     noise(310,.33,.126)
    }else toast('Surface out of reach')
   }else{
    const {p,v}=castVector()
    if(h.craft)craftCast(h.craft,p,v)
    else issueTrail({op:'cast',p:p.toArray(),v:v.toArray(),clock:h.clock||0})
   }
  }
  // With endless stickies the next one is already in hand.
  if(h.take==='Set'&&endless(h.kind)&&h.time>30/60){
   const again=!!h.again
   heldToken={kind:1,take:'DrawDisc',time:34/60,press:again,send:again,released:false};guideAge=0
  }else if(h.time>41/60){holsterToken();swap=.19}
 }else if(guideAge<=0){showGuide(h);guideAge=1/24}
}
function issueTrail(m){
 if(basin?.guest)sendBasin({t:'trail',...m})
 else acceptToken(m,1)
}
function acceptToken(m,side){
 const actor=side===1?player:basinPeer
 if(!actor?.hp||basin?.paused)return
 if(m.op==='signal'){
  for(let o of [...thrownTokens.values()])if(o.side===side&&o.kind)burst(o)
  return
 }
 if(m.op==='shoot'){
  const o=thrownTokens.get(m.id)
  if(o&&o.p.distanceTo(actor.root.position)<gunReach[3]+4){o.side=side;popToken(o)}
  return
 }
 if(!['cast','stick'].includes(m.op)||!trailVector(m.p)||!trailVector(m.v))return
 let kind=Number(m.op==='stick'),stock=trailStock[side-1],free=!!kind&&m.free===true,p=new V().fromArray(m.p),v=new V().fromArray(m.v)
 if(!free&&!stock[kind]||p.distanceTo(actor.root.position)>(kind?5.24:3.46)||v.length()>(kind?1.02:15.1))return
 if(kind&&[...thrownTokens.values()].filter(o=>o.side===side&&o.kind).length>=(free?stickyLimit:6)){
  if(side===1)toast('Trigger the placed stickies first')
  else sendBasin({t:'trailFull'})
  return
 }
 if(!free)stock[kind]--
 addToken(++tokenSerial,kind,side,p,v,kind||!Number.isFinite(m.clock)?0:clamp(m.clock,0,2.2),false)
 if(kind&&side===1)toast('Sticky placed    /    '+keyName('KeyY')+'   Trigger')
}
function addToken(id,kind,side,p,v,time,rest){
 let art=trailModels[kind].clone()
 scene.add(art);art.visible=true;art.position.copy(p)
 if(kind)art.quaternion.setFromUnitVectors(upAxis,v.clone().normalize())
 thrownTokens.set(id,{art,kind,side,p,v,time,id,rest})
}
// Nearest live grenade or sticky a bullet reaches before anything else.
function tokenContact(ray,best){
 let found=null
 for(let o of thrownTokens.values()){
  const p=ray.intersectSphere(new T.Sphere(o.p,o.kind?.17:.15),new V()),d=p?p.distanceTo(ray.origin):Infinity
  if(d<best){best=d;found={o,distance:d}}
 }
 return found
}
// Goes off now, or within a few frames when a big cluster is triggered at once.
function burst(o){
 if(burstLeft>0){burstLeft--;popToken(o)}
 else o.lit=true
}
function popToken(o){
 if(!thrownTokens.delete(o.id))return
 o.art.removeFromParent()
 burstAt(o.p.clone(),o.side,o.id)
}
// One explosion. `safe` leaves both players out of it.
function burstAt(p,side,id=null,{power=blastPower,core=blastCore,reach=blastReach,safe=false}={}){
 lightBloom(p)
 sendBasin({t:'trailBloom',p:p.toArray(),id})
 function pulse(pos,height){
  let dir=pos.clone().addScaledVector(upAxis,height).sub(p),d=dir.length()
  if(d>=reach)return 0
  let value=power*(1-smooth((d-core)/(reach-core)))
  if(d>.3&&wallRay(p,dir.normalize(),d)<d-.16)return 0
  return Math.ceil(value)
 }
 const torn=new Map()
 for(let a of [...actors,...(basin?.duo?[basinPeer]:[])]){
  if(!a.hp||safe&&(a.player||a.partner||a===basinPeer))continue
  let n=pulse(a.root.position,.81)
  if(!n)continue
  if(a===basinPeer)sendBasin({t:'trailHurt',points:n,kind:'blast',p:p.toArray()})
  else damage(a,n,a.player?null:side===2?basinPeer:player,null,null,'blast',p)
  if(a!==basinPeer&&!a.player&&a.clothFX){if(a.hp<=0)torn.set(a,n);else scorchBody(a,.15+.4*n/100)}
 }
 for(let r of [...villagers,...hermits]){
  if(!r.hp)continue
  let n=pulse(r.root.position,.84)
  if(!n)continue
  residentHit(r,n,side===2?basinPeer:player,null,null,'blast')
  if(r.hp<=0)torn.set(r,n);else scorchBody(r,.15+.4*n/100)
 }
 blastBodies(p,pulse,torn);Crates.blast(p);Smash.boom(p,reach)
 for(let b of forestBears){
  if(!b.hp)continue
  let n=pulse(b.root.position,.78)
  if(n)woundBear(b,n,b.root.position.clone().addScaledVector(upAxis,.84),b.i%2?1:-1,side)
 }
 for(let f of [...foxes,...flight]){
  if(!f.alive||!f.cargo)continue
  let n=pulse((f.root||f.bird).position,f.bird?0:.32)
  if(n>=22){
   let pos=(side===1?player:basinPeer).root.position
   authorizeField({op:'hunt',id:f.cargo.id,x:pos.x,z:pos.z},side)
  }
 }
 // A blast sets off every sticky it reaches. Each one is removed before it
 // bursts, so a chain always ends.
 for(let near of [...thrownTokens.values()])if(near.kind&&!near.lit&&pulse(near.p,0))burst(near)
}
function stepTokens(dt){
 moveToken(dt)
 for(let a of embers)stepBloom(a,dt)
 for(let s of scorchPatch)if(s.visible){s.age+=dt;s.material.opacity=.81*(1-smooth((s.age-14)/7));s.visible=s.age<21}
 burstLeft=burstStep
 for(let o of [...thrownTokens.values()]){
  if(o.kind){if(o.lit&&burstLeft>0&&!basin?.guest&&thrownTokens.has(o.id)){burstLeft--;popToken(o)}continue}
  o.time+=dt
  if(!o.rest){
   if(castStep(o,dt)&&o.p.distanceTo(camera.position)<12)noise(514,.089,.078)
   o.art.position.copy(o.p);o.art.rotateX(dt*6.5);o.art.rotateZ(dt*4.3)
  }
  if(o.time>=3-1e-8&&!basin?.guest)popToken(o)
 }
}
function trailHud(){
 let h=heldToken,stack=trailStock[mySide()-1]
 let live=0,nearest=Infinity
 for(let o of thrownTokens.values()){
  if(o.side!==mySide())continue
  if(o.kind)live++
  else nearest=min(nearest,max(0,3-o.time))
 }
 let box=$('trailInfo')
 $('hud').classList.toggle('wildHold',!!bearGrip)
 box.hidden=bearGrip?!stock.spray:!h&&!live&&nearest===Infinity
 if(bearGrip){if(stock.spray)setText('trailInfo',keyName('Mouse0')+'  Bear spray');setText('gait','Pinned');$('status').hidden=$('pick').hidden=true;return}
 if(box.hidden)return
 let info=[]
 if(h){
  setText('ammo',endless(h.kind)?'∞':String(h.craft?qty(h.craft):stack[h.kind]).padStart(2,'0'))
  setText('ammoLabel',h.craft?'READY':h.kind?'STICKY':'GRENADE')
  setText('weaponLabel',h.craft?kitNames[h.craft].toUpperCase():h.kind?'ADHESIVE   /   FIELD KIT':'TIMED   /   FIELD KIT')
  $('status').hidden=$('pick').hidden=true
  $('fieldKeys').dataset.active=h.craft?'':h.kind?'sticky':'grenade'
  if(!h.craft)for(let k=0;k<=6;k++)$('slot'+k).classList.remove('active')
  if(!['Cast','Set'].includes(h.take))info.push(h.kind?(h.valid?keyName('Mouse0')+'  Attach':'Face a nearby surface'):h.take==='Aim'?'Release to throw':'Hold '+keyName('Mouse0')+' to aim',keyName('Mouse2')+(!h.kind&&!h.short?'  Short arc':'  Cancel'))
 }
 if(h?.take==='Aim'&&!h.kind&&!h.craft)info.push((3-(h.clock||0)).toFixed(1)+' s')
 if(live)info.push(live+' placed    '+keyName('KeyY')+'  Trigger')
 if(nearest!==Infinity)info.push(nearest.toFixed(1)+' s')
 box.hidden=!info.length;setText('trailInfo',info.join('   /   '))
}
