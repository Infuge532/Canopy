// World-space door transitions and paired local/remote cinematic stand-ins.
// These are staged visual interactions. Inventory and ammunition are unchanged.
const splinterGeo=new T.BoxGeometry(1,1,1)
const breachMethods=['Kicking it down','Shooting it open','Cutting it open'],breachSpans=performances.takes.slice(0,3).map(t=>(t.frames.length-1)/performances.fps)
const doorStates=['open','locking','locked','breaching','broken']
let breachChoice=null,breachPlay=null,breachPending=null,breachCast=[],otherBreach=null
function prepareBreach(model){
 const saved=seed
 for(let i=0;i<2;i++){
  const a=soldier(model);actors.pop()
  a.tool=artProp(a.root,'hatchet',1.53)
  a.root.visible=a.shadow.visible=false
  breachCast.push(a)
 }
 seed=saved
}
function breachBusy(){return !!(breachChoice||breachPending||breachPlay)}
function breachOwner(){return basin?.guest?2:1}
function nearThreshold(a,d){
 if(!a||a.hp<=0||!d||d.phase!=='locked')return false
 const p=a.root.position,q=d.point
 if(p.z<q.z||abs(p.x-q.x)>1.54||abs(p.y-d.c.h)>.61||hypot(p.x-q.x,p.z-q.z)>2.65)return false
 const eye=p.clone().add(new V(0,1.22,0)),dir=q.clone().sub(eye),len=dir.length()
 return wallRay(eye,dir.normalize(),len)>=len-.21
}
function reachableLock(){
 if(collapse||carrying||restingAt||rolling||traversal||jump||cutting||meleeFX||exchange||clinch||reload||useFX||basin?.paused)return
 const p=player.root.position
 return homeDoors.find(d=>nearThreshold(player,d)&&
  (d.point.z-p.z)*-cos(yaw)+(d.point.x-p.x)*-sin(yaw)>.39*hypot(p.x-d.point.x,p.z-d.point.z))
}
function breachPrompt(){
 if(breachBusy()){$('pick').hidden=true;return}
 if(!reachableLock())return
 roomFocus=nearItem=fieldFocus=null
 $('pick').hidden=false;setText('interactKey',keyName('KeyE'));setText('pickName','Locked door  /  Breach')
}
function openBreachMenu(){
 const d=reachableLock()
 if(!d||breachBusy())return false
 sanitize();player.vel.setScalar(0);inspection=0
 breachChoice=d;captured=false
 if(document.pointerLockElement)document.exitPointerLock()
 $('view').style.cursor='';$('pick').hidden=true
 setText('breachSite',d.c.name+' '+d.c.tag)
 $('breachMenu').showModal()
 return true
}
function closeBreachMenu(restore=true){
 if(!breachChoice)return
 breachChoice=null;$('breachMenu').close()
 if(!restore||state!=='play')return
 const v=$('view');v.focus({preventScroll:true});v.style.cursor='none'
 try{v.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function breachKey(e){
 if(e.code==='Escape'){e.preventDefault();closeBreachMenu()}
 else if(/^Digit[1-3]$/.test(e.code)){e.preventDefault();if(!e.repeat)chooseBreach(Number(e.code.at(-1))-1)}
}
$('breachMenu').oncancel=e=>{e.preventDefault();closeBreachMenu()}
$('cancelBreach').onclick=()=>closeBreachMenu()
for(let b of $('breachMenu').querySelectorAll('[data-breach]'))b.onclick=()=>chooseBreach(+b.dataset.breach)
function chooseBreach(method){
 const d=breachChoice
 closeBreachMenu()
 if(!nearThreshold(player,d)||state!=='play'||basin?.paused)return
 if(basin?.guest){
  breachPending={d,wait:3}
  sendBasin({t:'breach',i:d.id,method})
 }else startBreach(d,method,1)
}
function startBreach(d,method,owner){
 if(!nearThreshold(owner===1?player:basinPeer,d)||!Number.isInteger(method)||!breachMethods[method]||homeDoors.some(o=>o.scene?.owner===owner))return false
 d.phase='breaching';d.scene={owner,method,age:0}
 return true
}
function clearTake(remote){
 const take=remote?otherBreach:breachPlay
 if(!take)return
 take.a.root.visible=take.a.shadow.visible=false
 if(remote){
  otherBreach=null
  if(basin?.duo&&basinPeer.hp>0)basinPeer.root.visible=basinPeer.shadow.visible=true
 }else{
  breachPlay=null
  $('breachStrip').hidden=true
  if(!collapse){
   overlay.visible=player.root.visible=player.shadow.visible=true
   $('hud').hidden=hideHUD||state!=='play'
   if(state==='play')updatePlayer(0)
  }
 }
}
function resetBreach(){
 closeBreachMenu(false);breachPending=null
 clearTake(false);clearTake(true)
 if(basinPeer)basinPeer.armedShown=false
}
function startTake(d,remote){
 const a=breachCast[+remote],{method}=d.scene
 const saved=seed
 place(a,d.c.x,d.point.z+(method===1?1.28:.95))
 seed=saved
 const take={a,d,method,last:-1}
 if(remote)otherBreach=take
 else{
  breachPlay=take;breachPending=null;sanitize();player.vel.setScalar(0)
  zoom=runWeight=0;hideGlass();overlay.visible=false
  $('hud').hidden=true;$('breachStrip').hidden=hideHUD
  setText('breachAction',breachMethods[method])
 }
 return take
}
function stepTake(d,remote,dt){
 let take=remote?otherBreach:breachPlay
 if(take&&take.d!==d){clearTake(remote);take=null}
 if(!d)return
 if(!take)take=startTake(d,remote)
 const {method,a}=take,owner=remote?basinPeer:player
 owner.root.visible=owner.shadow.visible=false
 const u=clamp(d.scene.age/breachSpans[method])
 const frame=performanceFrame(method,d.scene.age)
 doorPerformance(a,d,method,frame)
 const beats=(method===0?[59]:method===1?[33,56]:[34,83]).map(f=>f/(breachSpans[method]*60))
 for(let at of beats)if(take.last<at&&u>=at&&d.point.distanceTo(camera.position)<20){
  if(method===1)fxShot(false,0,.57)
  roomSound(d.point,method===0?'thump':'stop')
  const p=d.point.clone().add(new V(.06,-.1,.16))
  particles(p,false,7)
  const saved=seed
  for(let j=0;j<13;j++){
   let obj=mesh(scene,splinterGeo,j%2?splitWood:lumber)
   obj.position.copy(p);obj.position.y+=rand(-.17,.19)
   obj.scale.set(rand(.008,.028),rand(.027,.155),rand(.011,.024))
   obj.rotation.set(rand(0,PI),rand(0,PI),rand(0,PI))
   traces.push({obj,life:rand(.48,.84),vel:new V(rand(-1.8,1.8),rand(-.51,2.09),rand(.1,1.64))})
  }
  seed=saved
 }
 take.last=u
 if(remote)return
 const {x,z}=d.point
 camera.position.set(x+frame.control(0),d.c.h+frame.control(1),z+1+frame.control(2))
 camera.lookAt(x,d.c.h+1.005,z+.61)
 camera.fov=54-2*sin(u*PI);camera.updateProjectionMatrix()
 $('breachProgress').style.transform='scaleX('+u+')'
}
function stepHomeDoors(dt){
 let local=null,remote=null
 for(let d of homeDoors){
  if(d.phase==='locking'&&!basin?.guest){
   if(homeOccupied(d)){
    d.phase='open';setHomePanels(d,0)
    if(d.visitor?.hp)seekWoods(d.visitor,player)
    d.visitor=null
   }else{
    setHomePanels(d,d.closed+dt*2.08)
    if(d.closed===1){d.phase='locked';roomSound(d.point,'stop');renderer.shadowMap.needsUpdate=true}
   }
  }
  if(d.scene){
   const s=d.scene,person=s.owner===breachOwner()?player:basinPeer
   const span=breachSpans[s.method]
   s.age=min(span,s.age+dt)
   if(!basin?.guest&&!person.hp&&s.age/span<.62){
    d.scene=null;d.phase='locked';setHomePanels(d,1);continue
   }
   const take=performanceFrame(s.method,s.age)
   const value=clamp(1-(take.control(6)+take.control(7))/3.104)
   setHomePanels(d,value,take)
   if(s.age>=span&&!basin?.guest){
    d.broken=true;d.phase='broken';d.scene=null;setHomePanels(d,0)
    renderer.shadowMap.needsUpdate=true;continue
   }
   if(s.owner===breachOwner()){if(!collapse&&player.hp)local=d}
   else if(person.hp)remote=d
  }
 }
 if(breachChoice&&(!nearThreshold(player,breachChoice)||collapse))closeBreachMenu()
 if(breachPending&&((breachPending.wait-=dt)<0||breachPending.d.phase!=='locked'||collapse))breachPending=null
 stepTake(local,false,dt);stepTake(remote,true,dt)
}
