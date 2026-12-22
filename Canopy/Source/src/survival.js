// Ten nights. The room host advances time, owns each NPC slot and arbitrates pickups.
// A second avatar is deliberately outside the opponents list.
const basinDay=600,basinNight=300,basinCycle=basinDay+basinNight,basinGoal=10*basinCycle
let basin=null,basinPeer=null,basinLink=null,basinTimer=null,roomTicket=0
function updateBasin(source){
  return window.canopyDesktop?.update(source)??Promise.resolve('Open the installed Canopy app to update.')}
function leaveBasin(){
  clearPlacement()
  clearSaveTask();$('saveLeave').hidden=true
  roomTicket++
  clearInterval(basinTimer);basinTimer=null
  let link=basinLink;basinLink=null;link?.close()
  basin=null;restoreBasinLight()
  if(basinPeer){basinPeer.root.visible=basinPeer.shadow.visible=false;basinPeer.hp=0}
  $('survival').hidden=$('teamWait').hidden=$('partnerLabel').hidden=true
  Arena.close()
  $('mode').hidden=$('entry').disabled=false
  $('entry').hidden=$('entryNo').hidden=false
  $('start').disabled=false;$('reset').hidden=true
  $('inventoryButton').hidden=true
}
function cancelBasin(){leaveBasin()}
function toBasinMenu(message='',classic=false){
  leaveBasin();captured=false;sanitize()
  if(document.pointerLockElement)document.exitPointerLock()
  if($('options').open)$('options').close()
  $('view').style.cursor=''
  entrance=0;patrols=true;state='menu'
  resetRound();state='menu';round=0
  for(const a of actors.slice(1)){a.root.visible=a.shadow.visible=false;a.hp=0}
  $('hud').hidden=$('inventory').hidden=$('help').hidden=true
  $('menu').hidden=false;overlay.visible=classic
  setText('title','CANOPY');setText('eyebrow','Jungle skirmish')
  setText('brief','Sixteen places to start from. Press the place name to change it.')
  setText('action','Deploy');setText('msg','');setText('entry',entries[0][0].toUpperCase()+'   ⇄')
  setText('entryNo','01 / '+entries.length);setText('mode','Patrols on')
  refreshWorld=true
  if(classic)lobbyHide();else lobbyShow(message)
}
$('basinHome').onclick=()=>toBasinMenu()

function startBasin(mode,code,nickname,checkpoint=null){
  if(!player)return
  if(mode==='classic'){
    toBasinMenu('',true)
    if(checkpoint){
      try{hideHUD=false;entrance=checkpoint.world.entrance;patrols=checkpoint.world.patrols;resetRound();restoreCheckpoint(checkpoint);requestPlay(false)}
      catch(e){console.warn('Restore failed',e.name);toBasinMenu('Could not restore this version of the game.')}
    }
    return
  }
  if(mode==='pvp-host'||mode==='pvp-join'){Arena.open(mode,code,nickname);return}
  // A game still in play would skip the reset, and its death timer with it.
  leaveBasin();state='menu'
  let host=mode==='host',duo=mode!=='solo'
  const b=basin={duo,host,guest:mode==='join',name:nickname,peerName:'',clock:0,day:1,
    team:0,spawned:0,wait:0,ready:false,paused:duo,ended:false,last:performance.now(),sent:0,kit:0,code,restore:checkpoint,nonce:saveRandom()}
  if(!duo){beginBasin();return}
  const ticket=roomTicket
  const fail=msg=>{if(ticket===roomTicket)toBasinMenu(msg)}
  lobbyStatus(host?'Opening a private room…':'Looking for your room…')
  try{
    basinLink=openDuoLink({host,code,
      onCode:id=>{
       if(ticket===roomTicket){b.code=id;lobbyStatus(checkpoint?'Give your teammate the original room code.':'Share this code with your teammate.',id)}
      },
      onOpen:()=>{
       if(ticket===roomTicket)basinLink.send({t:'hello',protocol:23,name:b.name,host,
        ...(host&&checkpoint?{checkpoint:checkpoint.id,nonce:b.nonce}:{})})
      },
      onClose:msg=>{
       if(b.ended)return
       if(ticket===roomTicket&&saveTask?.persisted)saveComplete()
       else fail(msg||'Your teammate left the room.')
      },
      onMessage:m=>{
       if(ticket!==roomTicket||!m||typeof m!=='object'||Array.isArray(m))return
       b.last=performance.now()
       if(!b.ready){restoreHandshake(b,m,fail).catch(()=>fail('The saved room could not be restored.'));return}
       if(!b.ended)receiveBasin(m)
      }})
  }catch{fail('Room unavailable. Check your connection and try again.')}
}
function beginBasin(){
  let b=basin
  lobbyHide();hideHUD=false;entrance=0;patrols=true;round=0
  $('mode').hidden=$('entry').hidden=$('entryNo').hidden=true
  $('survival').hidden=false;$('nav').hidden=false
  if(b.duo){
    state='menu';resetRound()
    b.introPending=!b.incoming&&!b.restore
    if(b.incoming){
     let local=b.restore?.world||encodeWorld()
     restoreCheckpoint({mode:'join',...b.incoming,world:{...local,...b.terrain,elapsed:b.incoming.elapsed,survival:b.incoming.survival}})
    }else if(b.restore)restoreCheckpoint(b.restore)
    showMenu('paused')
    setText('title','READY');setText('eyebrow','Duo   /   '+b.peerName+' connected')
    setText('brief','Both players choose Ready to start. Pausing opens a break for both.')
    setText('action','Ready')
  }else if(b.restore){
    try{resetRound();restoreCheckpoint(b.restore);requestPlay(false)}
    catch(e){console.warn('Restore failed',e.name);toBasinMenu('Could not restore this version of the game.');return}
  }else requestPlay(true)
  b.ready=true;b.last=performance.now()
  if(b.duo){
    basinTimer=setInterval(()=>{
      if(b!==basin||b.ended)return
      if(performance.now()-b.last>30000){toBasinMenu('Connection lost. Start another room to reconnect.');return}
      publishBasin()
    },75)
    publishBasin()
    if(b.host&&b.restore&&b.transfer&&typeof syncWorldExtras==='function')setTimeout(()=>{
     if(b===basin&&!b.ended)syncWorldExtras()
    },250)
  }
  b.restore=b.incoming=b.terrain=null
}
function resetBasinActors(){
  let b=basin
  if(b.pvp){Arena.reset();return}
  b.clock=0;b.day=1;b.spawned=b.team=b.wait=0
  b.endDelay=0;b.lastLight=-1;b.ended=false
  for(const a of actors.slice(1)){
    a.hp=0;a.root.visible=a.shadow.visible=false;releaseRagdoll(a);a.fall=null;a.post=null;a.roving=false
    a.generation=0;a.replica=null;a.readyAfter=0;a.partnerHeld=false
    clearClothFX(a)
  }
  if(b.duo){
    let x=entries[0][1],z=entries[0][2],side=b.guest?1:-1
    place(player,x+side*.68,z)
    place(basinPeer,x-side*.68,z);basinPeer.replica=null;basinPeer.partner=true
  }
  fieldHealth.newRun()
  dressings=2
  if(!b.guest)for(let i=0;i<(b.duo?3:2);i++)spawnBasinActor()
  setBasinLight(0)
  toast('Day 01   /   Survive ten nights')
}
function spawnBasinActor(){
  let b=basin
  let a=actors.slice(1).find(a=>a.hp<=0&&b.clock>=a.readyAfter)
  if(!a)return
  let base=b.duo&&basinPeer.hp>0&&(!player.hp||b.spawned%2)?basinPeer:player
  let p=base.root.position
  for(let i=0;i<96;i++){
    let r=rand(runRules.spawn.minDistance+1,runRules.spawn.maxDistance),angle=rand(0,TAU)
    let x=p.x+r*cos(angle),z=p.z+r*sin(angle)
    if(bank(x,z)<.78||reserved(x,z,1)||stairY(x,z)<.08)continue
    if(solids.some(o=>o.top> -100&&hypot(o.x-x,o.z-z)<o.r+.55))continue
    if(actors.some(q=>q.hp>0&&hypot(x-q.root.position.x,z-q.root.position.z)<(q.player?10:2.3)))continue
    if(b.duo&&hypot(basinPeer.root.position.x-x,basinPeer.root.position.z-z)<10)continue
    if(!fieldHealth.validSpawn(x,z))continue
    if(a.fall)keepFallen(a);a.post=a.woodlandPost=null;a.roving=false;a.dropIn=false;a.holdPost=false;a.bounty=0;a.home=null;a.perch=false;place(a,x,z);a.generation=++b.spawned;a.target=null;a.partnerHeld=false
    a.root.visible=a.shadow.visible=false;a.root.rotation.y=Math.atan2(x-p.x,z-p.z);return
  }
}
// The men holding a place on the island stay there, so they are not part of the hunt.
function basinHunters(){return actors.slice(1).filter(a=>a.hp>0&&!a.camp&&!a.home).length}
function basinOpponents(){return actors.slice(1).filter(a=>a.hp>0&&!a.camp).length}
function nearestSurvivor(a){
  if(!basin?.duo||basinPeer.hp<=0)return player
  return player.hp<=0||dist(a,basinPeer)<dist(a,player)?basinPeer:player
}
function endBasin(win){
  let b=basin
  if(!b||b.ended)return
  b.ended=true
  if(b.host)basinLink?.send({t:'end',win,team:b.team})
  clearInterval(basinTimer);$('inventory').hidden=true
  $('survival').hidden=$('down').hidden=$('teamWait').hidden=$('partnerLabel').hidden=true
  $('blackout').style.opacity='0';$('dmg').style.opacity='0'
  DeathView.reset();showMenu('lost');setText('eyebrow',win?'Ten nights survived':'Expedition ended')
  setText('title',win?'VICTORY':'FALLEN')
  setText('brief',(win?10:Math.floor(b.clock/basinCycle))+' of 10 nights   ·   '+b.team+' patrols defeated   ·   '+(b.duo?'Duo':'Solo'))
  if(!win&&fieldHealth.cause)setText('brief',fieldHealth.cause+'   ·   Day '+b.day)
  setText('action','Lobby')
}
function refreshBasinKit(){
  newStock()
  for(let item of gear)item.g.visible=true
  nearItem=null
  toast('Dawn   /   Supplies restocked')
}
function stepBasin(dt){
  let b=basin
  if(!b||b.ended)return
  if(b.pvp)return
  if(!b.guest){
    if(player.hp<=0&&(!b.duo||basinPeer.hp<=0)){
      b.endDelay+=dt;if(b.endDelay>max(1.8,DeathView.length()))endBasin(false)
      return
    }
    b.endDelay=0
    let old=b.clock%basinCycle
    b.clock+=dt
    if(b.clock>=basinGoal){endBasin(true);return}
    let day=1+Math.floor(b.clock/basinCycle)
    if(day!==b.day){b.day=day;refreshBasinKit()}
    if(old<basinDay&&b.clock%basinCycle>=basinDay)toast('Night '+String(day).padStart(2,'0')+'   /   Stay together')
    let dark=b.clock%basinCycle>=basinDay
    let cap=min(17,2+Math.floor((day-1)*.67)+(dark?4:0)+(b.duo?2:0))
    b.wait-=dt
    if(b.wait<=0){
      for(let a of actors.slice(1))if(a.hp>0&&!a.dropIn&&!a.holdPost&&dist(a,nearestSurvivor(a))>runRules.spawn.maxDistance+28){
        a.hp=0;releaseRagdoll(a);a.fall=null;a.readyAfter=0;a.root.visible=a.shadow.visible=false}
      if(basinHunters()<cap&&!Dropzone.holding())spawnBasinActor()
      b.wait=dark?max(3.2,8-.43*day):max(6,16-.84*day)
    }
  }
  let within=b.clock%basinCycle
  if(abs(b.clock-b.lastLight)>.12){
    setBasinLight(within<basinDay?.5*within/basinDay:.5+.5*(within-basinDay)/basinNight)
    b.lastLight=b.clock
  }
  if(b.duo)stepPartner(dt)
}
function basinMenu(){
  let b=basin
  if(!b)return
  $('reset').hidden=true;$('entry').disabled=true
  if(b.pvp){setText('title','MENU');setText('eyebrow','PvP arena');setText('brief','The match keeps going while this is open.');return}
  setText('eyebrow',(b.duo?'Duo':'Solo')+'   /   Survival')
  setText('brief','Day '+b.day+' of 10   ·   '+b.team+' patrols defeated'+(b.duo?'   ·   Paused for both players':''))
}
function basinHud(){
  let b=basin
  if(!b||b.ended)return
  if(b.pvp)return
  let within=b.clock%basinCycle,dark=within>=basinDay
  let secs=Math.ceil((dark?basinCycle:basinDay)-within)
  let left=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')
  setText('sunPhase',(dark?'Night ':'Day ')+String(b.day).padStart(2,'0')+' / 10')
  setText('sunLeft',left+' to '+(dark?'dawn':'dusk'))
  $('cycleLine').style.transform='scaleX('+within/basinCycle+')'
  $('teamInfo').hidden=!b.duo
  if(b.duo){
    let distance=dist(player,basinPeer),hp=Math.ceil(basinPeer.hp)
    let advice=hp?hp+' HP':distance<2.6?(dressings||stock.trauma?'E · Revive':'Find a dressing'):'Down'
    setText('teamInfo',b.peerName+'  /  '+advice+'  /  '+Math.round(distance)+' m')
    let pos=basinPeer.root.position.clone().add(new V(0,hp?2:.72,0)).project(camera)
    let label=$('partnerLabel')
    label.hidden=pos.z>1||pos.z<0||abs(pos.x)>.97||abs(pos.y)>.94
    if(!label.hidden){
      label.style.left=(50+pos.x*50)+'%';label.style.top=(50-pos.y*50)+'%'
      setText('partnerLabel',(hp?'◆ ':'✚ ')+b.peerName)
    }
    $('teamWait').hidden=!b.paused||state!=='play'
    if(b.paused)setText('teamWait','Waiting for '+b.peerName+' to resume')
  }
  $('stat').hidden=false;setText('kills',b.team)
}
