async function prepareExpedition(){
 prepareTrailArt()
 wildModel=await glb('bear')
 resetExpedition()
}
function resetExpedition(){
 holsterToken();restoreTrailHands()
 plumeWave.value.w=0;for(let a of embers){a.root.visible=false}bloomLamp.intensity=0
 for(const s of scorchPatch)s.visible=false
 for(let o of thrownTokens.values())o.art.removeFromParent()
 thrownTokens.clear();newStock();tokenSerial=0
 seedWildlife()
}
function stepExpedition(dt){
 stepTokens(dt);stepBears(dt)
}
function trailVector(p){
 return Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&abs(n)<1e6)
}
function expeditionRow(saved=false){
 const fmt=n=>saved?n:Math.round(n*1000)/1000
 return {
  bears:forestBears.map(b=>[...b.root.position.toArray().map(fmt),fmt(b.root.rotation.y),b.hp,wildTakes.indexOf(b.mode),
   fmt(b.time),b.owner,...(saved?[b.life,b.alert,b.rest,b.wait,b.wander,b.facing,b.leap]:[])]),
  items:[...thrownTokens.values()].map(o=>[o.id,o.kind,o.side,...o.p.toArray().map(fmt),...o.v.toArray().map(fmt),fmt(o.time),+o.rest]),
  stock:trailStock.map(s=>s.slice()),serial:tokenSerial
 }
}
function applyExpedition(data,saved=false){
 if(!data||!Array.isArray(data.bears)||data.bears.length!==forestBears.length||!Array.isArray(data.items)||data.items.length>240||
    !Array.isArray(data.stock)||data.stock.length!==2||!data.stock.every(a=>Array.isArray(a)&&a.length===2&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=4)))return
 trailStock=data.stock.map(a=>a.slice())
 if(Number.isSafeInteger(data.serial))tokenSerial=data.serial
 for(let [i,r] of data.bears.entries()){
  if(!Array.isArray(r)||r.length<8||!r.slice(0,8).every(x=>Number.isFinite(x)&&abs(x)<1e6)||
    !Number.isInteger(r[5])||!wildTakes[r[5]]||r[4]<0||r[4]>155||![0,1,2].includes(r[7]))continue
  let b=forestBears[i],mode=wildTakes[r[5]],p=new V().fromArray(r)
  if(!saved&&b.remote&&r[4]<b.hp)CharacterCore.impact(b,'torso',b.hp-r[4])
  b.hp=r[4];b.owner=r[7]
  if(saved||b.root.position.distanceToSquared(p)>9){b.root.position.copy(p);b.root.rotation.y=r[3];alignBear(b,0)}
  if(!saved)b.remote={point:p,angle:r[3]}
  else{
   ;[b.life,b.alert,b.rest,b.wait,b.wander,b.facing,b.leap]=r.slice(8)
   b.awake=true;b.remote=null
  }
  if(saved||mode!==b.mode||abs(b.time-r[6])>.24)wildAction(b,mode,r[6])
  if(saved&&mode==='Maul'&&b.owner===mySide()&&holdByBear(b))bearGrip.time=b.time
 }
 let live=new Set()
 for(let a of data.items){
  if(!Array.isArray(a)||a.length!==11||!a.every(n=>Number.isFinite(n)&&abs(n)<1e6)||
    !Number.isInteger(a[0])||![0,1].includes(a[1])||![1,2].includes(a[2]))continue
  let [id,kind,side]=a,p=new V().fromArray(a,3),v=new V().fromArray(a,6)
  live.add(id)
  let o=thrownTokens.get(id)
  if(!o){
   addToken(id,kind,side,p,v,a[9],!!a[10])
   if(!saved&&kind&&side===2)toast('Sticky placed    /    '+keyName('KeyY')+'   Trigger')
  }else{
   o.p.copy(p);o.v.copy(v);o.time=a[9];o.rest=!!a[10];o.art.position.copy(p)
  }
 }
 for(let [id,o] of thrownTokens)if(!live.has(id)){o.art.removeFromParent();thrownTokens.delete(id)}
}
function trailMessage(m){
 if(!basin?.duo||!m)return false
 if(basin.host){
  if(m.t==='trail'){acceptToken(m,2);return true}
  if(m.t==='wildTag'){
   if(!Number.isInteger(m.i)||!trailVector(m.p)||!basinPeer.hp||basin.paused)return true
   let b=forestBears[m.i],p=new V().fromArray(m.p)
   if(!b?.hp||b.root.position.distanceTo(p)>2.66||basinPeer.root.position.distanceTo(p)>(m.close?3.26:(validGun(m.w)?gunReach[m.w]:68)*gunFarOf(m.u)+3))return true
   let start=basinPeer.root.position.clone().addScaledVector(upAxis,1.45),d=p.clone().sub(start)
   if(wallRay(start,d.clone().normalize(),d.length())>=d.length()-.21)
    woundBear(b,m.close?46:gunPower(39,validGun(m.w)?m.w:0,dist(b,basinPeer),100,validPellets(m.c)?m.c:1,gunFarOf(m.u))*gunBoostOf(m.u),p,b.root.worldToLocal(p.clone()).x>0?1:-1,2)
   return true
  }
 }else if(basin.guest){
  if(m.t==='trailFull'){toast('Trigger the placed stickies first');return true}
  if(m.t==='trailBloom'&&trailVector(m.p)){
   let o=thrownTokens.get(m.id)
   if(o){o.art.removeFromParent();thrownTokens.delete(m.id)}
   lightBloom(new V().fromArray(m.p));return true
  }
  if(m.t==='wildFx'&&trailVector(m.p)){contactSpray(new V().fromArray(m.p));return true}
  if(m.t==='trailHurt'&&Number.isInteger(m.points)&&m.points>0&&m.points<=blastPower){damage(player,m.points,null,null,null,m.kind==='wild'?'wild':'blast',trailVector(m.p)?new V().fromArray(m.p):null);return true}
 }
 return false
}

// Partners see the same Blender take on the third-person skeleton. Only
// a bounded take id, time, and item type cross the network. IK retargets
// the sampled positions to the partner's chest and arm lengths.
const trailNames=['DrawOrb','DrawDisc','Aim','Cast','Set']
function remoteTake(a,row){
 if(!Array.isArray(row)||row.length!==4||!row.every(Number.isFinite)||!Number.isInteger(row[0])||
   !trailNames[row[0]]||row[1]<0||row[1]>44||![0,1].includes(row[2])){a.take210=null;return}
 let name=trailNames[row[0]],old=a.take210
 let t=old?.name===name&&abs(old.t-row[1])<.16?mix(old.t,row[1],.54):row[1]
 a.take210={name,t,kind:row[2],released:!!row[3]}
}
function partnerExpedition(a,dt){
 if(a.trailArt)for(let o of a.trailArt)o.visible=false
 const pin=forestBears.find(b=>b.mode==='Maul'&&b.owner===3-mySide()),h=a.take210
 if((!h&&!pin)||!a.hp||a.sitting||a.remoteRoll||a.using||a.lifting||a.remoteVault!=null)return
 a.prop.visible=false
 let frame,weight=1
 if(pin){
  let t=pin.time
  frame=trailFrame(t<28/60?expeditionArt.takes.Brace:expeditionArt.takes.Resist,t<28/60?t:(t-28/60)%1.4)
  weight=1-clamp(frame[21]/1.31)
  a.root.rotation.y=pin.root.rotation.y
  restPose(a,weight,1)
  a.skin.position.y-=weight*.446;a.harness.position.y-=weight*.446;a.helmet.position.y-=weight*.446
 }else{
  h.t+=dt
  frame=trailFrame(expeditionArt.takes[h.name],h.t)
 }
 a.root.updateMatrixWorld(true)
 let chest=a.root.worldToLocal(a.chest.getWorldPosition(new V())),hand
 for(let [arm,fore,wrist,s] of a.joints){
  let i=s<0?0:7,f=new V().fromArray(frame,i)
  let armBase=arm.getWorldPosition(new V()),elbow=fore.getWorldPosition(new V()),p=wrist.getWorldPosition(new V())
  let desired=pin?new V(f.x*1.29,-f.z,.05+f.y):new V(f.x,.23+f.y,f.z)
  let end=a.root.localToWorld(chest.clone().add(desired))
  let pole=new V(.6*s,-.66,pin?.35:.24).applyQuaternion(a.root.quaternion)
  solveBodyChain(a,{thigh:arm,shin:fore,foot:wrist},s>0?1:0,armBase,elbow,p,p.clone().lerp(end,weight),pole,wrist.getWorldQuaternion(new T.Quaternion()))
  if(s>0)hand=wrist
 }
 if(hand&&!pin&&!h.released){
  if(!a.trailArt)a.trailArt=trailModels.map(src=>{let o=src.clone();o.visible=false;a.root.add(o);return o})
  let o=a.trailArt[h.kind];o.visible=true
  o.position.copy(a.root.worldToLocal(hand.getWorldPosition(new V()))).add(new V().fromArray(frame,14).sub(new V().fromArray(frame,7)))
  o.rotation.set(frame[17],frame[18],frame[19],'YXZ')
 }
 followPads(a)
}
