// Only nickname and live room state leave this device. No credentials are sent.
function sendBasin(data){if(basin?.duo&&basin.ready&&!basin.ended)basinLink?.send(data)}
function avatarRow(a){
  let p=a.root.position
  return [Math.round(p.x*100)/100,Math.round(p.y*100)/100,Math.round(p.z*100)/100,
    Math.round(a.root.rotation.y*100)/100,Math.ceil(a.hp),a.generation||0,Math.round(a.vel.length()*100)/100,a.flare>0?1:0]
}
function validRow(row,most=100){
  return Array.isArray(row)&&row.length===8&&row.every(v=>Number.isFinite(v)&&abs(v)<1e6)&&row[4]>=0&&row[4]<=most&&Number.isInteger(row[5])
}
function publishBasin(){
  let b=basin
  if(!b?.duo||b.ended)return
  let m={t:'sync',me:avatarRow(player),paused:state!=='play',held:meleeFX?.held?bodyIndex(meleeFX.held):0}
  m.cut=takedownRow();m.act=sceneRow()
  m.prone=Math.round(stride.prone*100);m.armed=!!weaponShown()||!!heldToken
  if(craftState.cloak)m.cloak=craftCloaked()?2:1
  if(heldToken)m.take=[trailNames.indexOf(heldToken.take),+min(heldToken.time,43).toFixed(3),heldToken.kind,+heldToken.released]
  if(b.host){m.expedition=expeditionRow();m.refuge=writeRefuge();m.conditions=actors.slice(1).map(encodeCondition)}
  if(unarmed)m.combo=[exchange?.side||0,Math.round((exchange?.t||0)*100)/100,Math.round(clasp*100)/100,clinch?actors.indexOf(clinch.a):0]
  if(compactActive||reload)m.variant=[propIndex,Math.round(reload/1.56*1000)/1000]
  m.gesture=localGesture().map(v=>Math.round(v*1000)/1000)
  if(restingAt)m.seat=[restingAt.s.id,+smooth(restingAt.weight).toFixed(3),+smooth(restingAt.lie).toFixed(3)]
  if(b.host)m.doors=shutters.reduce((mask,d)=>mask|(+d.open<<d.id),0)
  if(b.host){
    m.left=actors.slice(1).map(a=>Number(!a.hp&&!a.fall&&!a.root.visible));m.clock=b.clock;m.team=b.team;m.npc=actors.slice(1).map(avatarRow)
    m.wild=foxes.map(f=>[f.root.position.x,f.root.position.z,f.root.rotation.y].map(n=>Math.round(n*100)/100));m.items=gear.map(o=>+o.g.visible)
  }
  if(b.guest){
    // Keep an idle link alive while skipping redundant pose frames.
    const sig=JSON.stringify(m),t=performance.now()
    if(b.signature===sig&&t-b.lastPose<500)return
    b.signature=sig;b.lastPose=t
  }
  sendBasin(m)
}
function applyReplica(a,dt){
  let r=a.replica;if(!r)return
  interpolateMotion(a,dt)
  a.flare=r[7]?.036:0
  animateActor(a,dt,clamp(r[6],0,7))
  if(a===basinPeer)remoteVariant(a,a.viewIndex||0)
  if(a===basinPeer&&a.combo&&!a.lifting&&!a.remoteRoll&&!a.sitting&&!a.using&&!a.remoteVault){a.prop.visible=false;brawlGesture(a,...a.combo)}
  if(a.sitting){a.prop.visible=false;restPose(a,a.sitting[1],a.sitting[2])}
  if(a===basinPeer){partnerExpedition(a,dt);if(a.prone&&typeof applyProneBody==='function')applyProneBody(a,a.prone)}
}
function stepPartner(dt){
  let a=basinPeer
  if(a.fall){poseFall(a,dt);return}
  if(a.hp>0)applyReplica(a,dt)
}
function receiveAvatar(a,r){
  let isMate=a===basinPeer
  if(!isMate&&a===meleeFX?.held&&r[4]>0&&a.generation===r[5])return
  if(a===meleeFX?.held){meleeFX=null;bladeCover.value=poseDepth=0;$('pullCue').hidden=true}
  if(!r[4]){
    if(a.trailArt)for(let o of a.trailArt)o.visible=false
    if(a.heldKit)a.heldKit.visible=false
    if(isMate)hideKnife(a)
    a.replica=a.sample=null
    if(a.hp>0){
      if(!isMate&&dist(a,player)>37&&r[5]===0){a.root.visible=a.shadow.visible=false}
      else{startFall(a,player);if(a.pendingCut){a.pendingCut=false;breakCostume(a)}releaseGib(a)}
    }
    a.hp=0;return
  }
  if(a.hp<=0||a.generation!==r[5]){
    if(!isMate&&a.fall)keepFallen(a);place(a,r[0],r[2]);a.root.rotation.y=r[3];a.generation=r[5]
  }
  queueMotion(a,r)
  a.replica=r;a.hp=r[4]
}
function receiveBasin(m){
  if(m.t==='smash'){Smash.hear(m);return}
  if(trailMessage(m)||craftMessage(m)||LegendKills.message(m)||LegendPowers.message(m)||Crates.message(m)||Lodges.message(m))return
  if(typeof handleSaveMessage==='function'&&handleSaveMessage(m))return
  if(m.t==='reaction'&&basin?.guest){readImpact(m);return}
  if(m.t==='gib'&&basin?.guest){receiveGib(m);return}
  if(m.t==='field'||m.t==='order'){handleField(m);return}
  const b=basin
  if(handleRefugeMessage(m,b))return
  if(m.t==='door'&&b.host&&Number.isInteger(m.i)&&typeof m.open==='boolean'){
    let d=shutters[m.i]
    if(d&&basinPeer.hp>0&&basinPeer.root.position.distanceTo(d.point)<3.6)setDoor(d,m.open)
    return
  }
  if(m.t==='sync'){
    if(!validRow(m.me)||typeof m.paused!=='boolean')return
    if(b.guest&&(!Number.isFinite(m.clock)||m.clock<0||m.clock>basinGoal||!Number.isInteger(m.team)||
      !Array.isArray(m.npc)||m.npc.length!==actors.length-1||!m.npc.every(r=>validRow(r,400))||
      !Array.isArray(m.items)||m.items.length!==gear.length||!m.items.every(n=>n===0||n===1)))return
    b.paused=m.paused
    basinPeer.wearsCloak=m.cloak>0;basinPeer.cloaked=m.cloak===2
    basinPeer.armedShown=m.armed===true;remoteTake(basinPeer,m.take)
    if(b.guest){readRefuge(m.refuge);applyExpedition(m.expedition)}
    let combo=m.combo
    basinPeer.combo=Array.isArray(combo)&&combo.length===4&&combo.every(Number.isFinite)&&abs(combo[0])<=1&&combo[1]>=0&&combo[1]<=1&&combo[2]>=0&&combo[2]<=1?combo:null
    let v=m.variant
    basinPeer.viewIndex=Array.isArray(v)&&Number.isInteger(v[0])&&v[0]>0&&validGun(v[0])?v[0]:0
    basinPeer.reloadPose=Array.isArray(v)&&Number.isFinite(v[1])?clamp(v[1]):0
    readGesture(basinPeer,m.gesture)
    receiveAvatar(basinPeer,m.me)
    basinPeer.prone=Number.isFinite(m.prone)?clamp(m.prone*.01):0
    readSeat(basinPeer,m.seat)
    readTakedown(basinPeer,m);readScene(basinPeer,m)
    if(b.guest&&Number.isInteger(m.doors))for(let d of shutters)setDoor(d,!!(m.doors&(1<<d.id)),true)
    if(b.host){for(const r of villagers)r.partnerHeld=m.held===bodyIndex(r)&&basinPeer.hp>0&&(dist(basinPeer,r)<2.1||basinPeer.scene?.a===r)
      for(let i=1;i<actors.length;i++)actors[i].partnerHeld=(m.held===i||basinPeer.combo?.[3]===i)&&basinPeer.hp>0&&(dist(basinPeer,actors[i])<2.1||basinPeer.scene?.a===actors[i])}
    else{
      b.clock=m.clock;b.team=m.team
      if(Array.isArray(m.wild))foxes.forEach((f,i)=>{let v=m.wild[i];if(f.alive&&Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&abs(n)<500)){let [x,z,r]=v;f.root.position.set(x,stairY(x,z)+.016,z);f.root.rotation.y=r}})
      let day=min(10,Math.floor(b.clock/basinCycle)+1)
      if(day!==b.day){b.day=day;refreshBasinKit()}
      m.npc.forEach((r,i)=>{
       let a=actors[i+1]
       if(!r[4]&&m.left?.[i]===1&&a.hp>0){a.root.visible=a.shadow.visible=false;a.hp=0;return}
       receiveAvatar(a,r)
       if(Array.isArray(m.conditions))restoreCondition(a,m.conditions[i])
      })
      m.items.forEach((n,i)=>gear[i].g.visible=!!n)
      if(nearItem&&!nearItem.g.visible){nearItem=null;$('pick').hidden=true}
    }
    return
  }
  if(m.t==='revive'&&player.hp<=0&&dist(player,basinPeer)<4){
    let p=player.root.position
    collapse=null;overlay.visible=true;player.root.visible=player.shadow.visible=true
    fieldHealth.reset(true);player.hp=prefs.immortal||m.full===true?100:55;lastDamage=elapsed;hurt=stagger=0
    $('down').hidden=true;$('blackout').style.opacity='0';$('hud').hidden=hideHUD
    updatePlayer(0);toast('Back on your feet');publishBasin()
    return
  }
  if(b.guest){
    if(m.t==='hurt'&&Number.isInteger(m.i)&&m.i>0&&m.i<actors.length&&Number.isFinite(m.n)&&m.n>0&&m.n<=22){
      damage(player,m.n,actors[m.i]||null)
    }else if(m.t==='kit'&&Number.isInteger(m.i)&&gear[m.i]&&b.claim===m.i){
      b.claim=null
      if(m.ok){gear[m.i].g.visible=false;acceptPickup(gear[m.i].kind)}
      else toast('Already taken')
      if(state==='pack')inventoryView()
    }else if(m.t==='end'&&typeof m.win==='boolean'&&Number.isInteger(m.team)){
      b.team=m.team;endBasin(m.win)
    }
  }else if(b.host){
    if(m.t==='kit'&&Number.isInteger(m.i)){
      let item=gear[m.i]
      let ok=!!(item?.g.visible&&item.g.position.distanceTo(basinPeer.root.position)<3.6&&basinPeer.hp>0)
      if(ok){
        item.g.visible=false
        if(nearItem===item){nearItem=null;$('pick').hidden=true}
        if(state==='pack')inventoryView()
      }
      sendBasin({t:'kit',i:m.i,ok});return
    }
    if(m.t==='tag'&&Number.isInteger(m.i)&&m.i>0&&m.i<actors.length&&[28,36,41,105,110].includes(m.n)&&(m.w===undefined||validGun(m.w))&&validPellets(m.c)){
      let a=actors[m.i]
      if(a.hp<=0||a.generation!==m.gen||basinPeer.hp<=0||a===meleeFX?.held||dist(a,basinPeer)>(m.n===110?3:gunReach[m.w||0]*gunFarOf(m.u)+2))return
      if(b.clock-(b.lastTag??-1)<.04)return
      b.lastTag=b.clock;a.closeContact=m.n===110
      const anchor=decodeAnchor(a,m.anchor)
      if(m.anchor&&!anchor)return
      const contact=anchor?skinPoint(anchor):(m.n===105?a.head:a.chest).getWorldPosition(new V())
      if(anchor){
       const shift=clamp(Number.isFinite(m.at)?b.clock-m.at:0,0,.2)
       const samples=CharacterCore.get(a).track
       const historic=samples.find(q=>q.t>=elapsed-shift-.025)
       const test=contact.clone()
       if(historic&&historic.p.distanceToSquared(a.root.position)<1)test.add(historic.p).sub(a.root.position)
       const origin=eye(basinPeer),delta=test.sub(origin),range=delta.length()
       if(range>gunReach[m.w||0]*gunFarOf(m.u)+1||!LegendPowers.through(m.w)&&obstacle(origin,delta.normalize(),range)<range-.38)return
      }
      const amount=anchor?(anchor.part===3?105:abs(anchor.part)===1?28:41):m.n
      damage(a,anchor?CharacterCore.power(a,amount,dist(a,basinPeer),anchor):amount===110?max(110,a.hp):amount,basinPeer,contact,anchor||m.w&&m.n!==110?{part:anchor?anchor.part:m.n===105?3:0,anchor:m.anchor,gun:m.w,count:m.c,u:gunUpCode(m.u)}:null)
      publishBasin()
    }
  }
}
function tryRevive(){
  if(!basin?.duo||basinPeer.hp>0||dist(player,basinPeer)>2.6)return false
  let full=stock.trauma>0
  if(!dressings&&!full){toast('A field dressing or trauma kit is needed');return true}
  if((basin.revivedAt??-2)+1<basin.clock){
    if(full)stock.trauma--;else dressings--
    basin.revivedAt=basin.clock;sendBasin({t:'revive',full});toast((full?'Trauma kit':'Dressing')+' used for '+basin.peerName)}
  return true
}
function markMate(c,x,z){
  if(!basin?.duo)return
  let p=basinPeer.root.position,dx=(p.x-x)*10,dz=(p.z-z)*10
  let k=min(1,112/max(.1,hypot(dx,dz)))
  c.fillStyle=basinPeer.hp?'#70f5dc':'#ffb463';c.strokeStyle='#0b1e16';c.lineWidth=3
  c.beginPath();c.arc(dx*k,dz*k,8,0,TAU);c.fill();c.stroke()
}
