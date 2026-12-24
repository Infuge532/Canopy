// Snapshot storage is scoped to the signed-in profile. The verifier's second
// block is never persisted. AES-GCM also protects against accidental edits.
let saveProfile=null,saveTask=null
const saveDatabase='CanopyCheckpoint1',saveEncoder=new TextEncoder()
const saveRandom=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
function setSaveProfile(name,key){saveProfile=key?{name,key}:null}
function saveBusy(){return !!saveTask}
function saveTransaction(mode,work){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(saveDatabase,1)
  req.onupgradeneeded=()=>{
   let records=req.result.createObjectStore('games',{keyPath:'id'})
   records.createIndex('owner','owner')
  }
  req.onerror=req.onblocked=()=>reject(req.error||Error('Storage unavailable'))
  req.onsuccess=()=>{
   const db=req.result
   try{
    let tx=db.transaction('games',mode),r=work(tx.objectStore('games'))
    tx.oncomplete=()=>{db.close();resolve(r.result)}
    tx.onabort=()=>{db.close();reject(tx.error)}
   }catch(e){db.close();reject(e)}
  }
 })
}
async function writeSave(data){
 const profile=saveProfile,iv=crypto.getRandomValues(new Uint8Array(12))
 const id=profile.name+':'+data.mode+':'+data.id,plain=saveEncoder.encode(JSON.stringify(data))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:saveEncoder.encode(id)},profile.key,plain)
 if(saveProfile!==profile)throw Error('Profile changed')
 await saveTransaction('readwrite',store=>store.put({id,owner:profile.name,iv,cipher}))
}
async function decryptSave(entry,profile){
 if(!entry||!profile||profile.name!==entry.owner)return null
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:entry.iv,additionalData:saveEncoder.encode(entry.id)},profile.key,entry.cipher)
 let data=JSON.parse(new TextDecoder().decode(bytes))
 if(data.version!==1||!['host','join','classic','solo'].includes(data.mode)||!data.world||entry.id!==profile.name+':'+data.mode+':'+data.id)return null
 return data
}
async function lookupSave(id,mode='join'){
 let p=saveProfile
 return decryptSave(await saveTransaction('readonly',s=>s.get(p.name+':'+mode+':'+id)),p)
}
async function showPreviousGames(resume,active){
 const list=$('savedList'),p=saveProfile
 try{
  const rows=await saveTransaction('readonly',s=>s.index('owner').getAll(p.name))
  const summary=[]
  for(let row of rows){
   if(!active())return
   let data=await decryptSave(row,p).catch(()=>null)
   if(data)summary.push({id:data.id,time:data.time,mode:data.mode,partner:data.partner,day:data.world.day,elapsed:data.world.elapsed})
  }
  if(!active())return
  list.replaceChildren()
  for(let r of summary.sort((a,b)=>b.time-a.time)){
   let el=document.createElement('button'),title=document.createElement('strong'),action=document.createElement('b'),detail=document.createElement('small')
   title.textContent=({classic:'Free roam',solo:'Solo survival',host:'Duo host',join:'Duo guest'})[r.mode]
   action.textContent=r.mode==='join'?'Rejoin':r.mode==='host'?'Reopen room':'Resume'
   let party=r.partner?' · '+r.partner:''
   detail.textContent=(r.mode==='classic'?Math.floor(r.elapsed/60)+' min':'Day '+r.day)+party+' · '+new Date(r.time).toLocaleString()
   el.type='button';el.append(title,action,detail);list.append(el)
   el.onclick=async()=>{
    el.disabled=true
    try{let data=await lookupSave(r.id,r.mode);if(active()&&data)resume(data)}
    catch{if(active())lobbyStatus('Unable to open this save.')}
    finally{el.disabled=false}
   }
  }
  if(!summary.length)list.textContent=rows.length?'No readable games on this profile.':'No saved games yet. Pause a game and choose Save and leave.'
  else if(rows.length>summary.length)lobbyStatus('Some older entries could not be read.')
 }catch{if(active())list.textContent='Could not open local saves. Enable storage and try again.'}
}
const saveFields=(obj,keys)=>Object.fromEntries(keys.split(' ').filter(k=>typeof obj[k]==='boolean'||Number.isFinite(obj[k])).map(k=>[k,obj[k]]))
const saveVector=v=>v?.toArray()
const savedNumber=n=>Number.isFinite(n)&&Math.abs(n)<1e7
const savedPoint=p=>Array.isArray(p)&&p.length===3&&p.every(savedNumber)&&p.every(n=>Math.abs(n)<1e6)
function encodeSurvivor(){
 const rest=restingAt
 return {p:saveVector(player.root.position),v:saveVector(player.vel),hp:player.hp,yaw,pitch,kills,
  craft:craftSave(),hunger,starve,dressings,guard,boost,intel,badgeOn,lampOn,weapon,ammo,propIndex,propStock:propStock.slice(),guns:Arsenal.save(),gunParts:Gunsmith.save(),unarmed,
  previousTool,previousVariant,stock:{...stock},belt:belt.slice(),loadout:loadout.slice(),jump,up,walk,stance,step,crouchLatch,rollCooldown,lastDamage,
  deathReport:player.hp?'':fieldHealth.cause,fireWait,reload,carry:carrying?.id||'',waypoint:prefs.waypoint,
  seat:rest&&{id:rest.s.id,origin:saveVector(rest.start),...saveFields(rest,'angle weight lie flat out')}}
}
// A guest can supply only their own compact player state, never scene objects,
// DOM fragments or arbitrary keys in a host's inventory.
function validSurvivor(data){
 const d=data
 return d&&savedPoint(d.p)&&savedPoint(d.v)&&[d.hp,d.yaw,d.pitch,d.kills,d.hunger,d.starve,d.dressings,d.guard,d.boost,d.intel,d.ammo,d.jump,d.up,d.walk,d.stance,d.step,d.rollCooldown,d.lastDamage,d.fireWait,d.reload].every(savedNumber)
  &&d.hp>=0&&d.hp<=100&&d.hunger>=0&&d.hunger<=100&&abs(d.pitch)<1.7&&d.dressings>=0&&d.guard>=0
  &&Number.isInteger(d.weapon)&&d.weapon>=0&&d.weapon<=6&&Number.isInteger(d.propIndex)&&d.propIndex>=0&&d.propIndex<propCapacity.length
  &&Array.isArray(d.propStock)&&[4,11,16,36,propCapacity.length].includes(d.propStock.length)&&d.propStock.every(savedNumber)
  &&Array.isArray(d.belt)&&d.belt.length===4&&d.belt.every(k=>typeof k==='string'&&Object.hasOwn(kitInfo,k))
  &&d.stock&&typeof d.stock==='object'&&Object.values(d.stock).every(v=>savedNumber(v)&&v>=0)
  &&typeof d.carry==='string'&&d.carry.length<128
  &&(!d.seat||Number.isInteger(d.seat.id)&&seats[d.seat.id]&&savedPoint(d.seat.origin)&&[d.seat.angle,d.seat.weight,d.seat.lie].every(savedNumber))
}
function restoreSurvivor(d){
 if(!validSurvivor(d))throw Error('Incomplete inventory')
 // A checkpoint stores durable world state, not held inputs or in-flight
 // interactions. Clear those first so an old action cannot lock the next run.
 sanitize();clearStride();resetRoll();cancelExchange();clearPlacement()
 aim=shoot=false;zoom=0;inspection=inspectWeight=kick=swing=hit=hurt=0
 fireWait=reload=swap=0;traversal=null;rolling=false;restingAt=null;carrying=null
 endTakedown?.(true)
 place(player,d.p[0],d.p[2]);player.root.position.fromArray(d.p);player.vel.fromArray(d.v)
 player.hp=prefs.immortal?100:d.hp;yaw=d.yaw;pitch=d.pitch;kills=d.kills;hunger=d.hunger;starve=d.starve
 dressings=d.dressings;guard=d.guard;boost=d.boost;intel=d.intel
 toggleBadge(d.badgeOn===true);lampOn=d.lampOn===true
 for(let k of Object.keys(kitInfo))stock[k]=d.stock[k]??(k==='ram'?1:0)
 craftRestore(d.craft)
 belt.splice(0,4,...d.belt)
 propStock.splice(0,propStock.length,...d.propStock,...propCapacity.slice(d.propStock.length));propIndex=d.propIndex;Arsenal.load(d.guns);if(!Arsenal.has(propIndex))propIndex=0;compactActive=propIndex>0
 loadoutRestore(d.loadout)
 unarmed=d.unarmed===true;weapon=d.weapon;ammo=propIndex===d.propIndex?d.ammo:propStock[propIndex];Gunsmith.load(d.gunParts)
 previousTool=Number.isInteger(d.previousTool)&&d.previousTool>=1&&d.previousTool<=6?d.previousTool:2
 previousVariant=validGun(d.previousVariant)?d.previousVariant:0
 $('fieldKeys').dataset.active=unarmed?'unarmed':propNames[propIndex]
 jump=clamp(d.jump,0,2);up=clamp(d.up,-6,6);walk=d.walk;step=d.step
 stance=clamp(d.stance,.55,1);crouchLatch=d.crouchLatch===true;rollCooldown=d.rollCooldown;lastDamage=d.lastDamage
 reload=clamp(d.reload,0,1.56);fireWait=clamp(d.fireWait,0,1)
 if(Number.isInteger(d.waypoint)&&d.waypoint>=0&&d.waypoint<=chartSites.length){
  prefs.waypoint=d.waypoint;$('waypoint').value=d.waypoint
 }
 if(d.seat)restingAt={s:seats[d.seat.id],start:new V().fromArray(d.seat.origin),...saveFields(d.seat,'angle weight lie flat out')}
 if(!player.hp){
  fieldHealth.cause=typeof d.deathReport==='string'&&d.deathReport?d.deathReport.slice(0,95):'Down when the checkpoint was saved'
  setText('downCause',fieldHealth.cause)
  collapse={time:1.5,from:player.root.position.clone().add(new V(0,1.6,0)),look:pitch,roll:1,heading:yaw,landed:true,saved:true}
  player.root.visible=player.shadow.visible=overlay.visible=false;$('down').hidden=false;updateFall(0)
  // Keep a recovered checkpoint usable. A downed save opens at the recovery
  // screen instead of entering the simulation with movement disabled.
  state='lost';$('hud').hidden=true
  showMenu('lost');setText('eyebrow','Checkpoint recovery');setText('title','DOWN');
  setText('brief',fieldHealth.cause+' · Choose Retry to return to the last safe point.')
  setText('action','Retry')
 }else{
  collapse=null;player.recovery=null;player.root.visible=player.shadow.visible=overlay.visible=true
  $('down').hidden=true;$('blackout').style.opacity='0';$('hud').hidden=hideHUD
  camera.fov=prefs.fov||75;camera.updateProjectionMatrix();updatePlayer(0)
 }
}
function encodePatrol(a){
 let fall=a.fall&&{time:a.fall.time,close:a.fall.close,nodes:Object.entries(a.fall.nodes).map(([k,n])=>[k,saveVector(n.p),saveVector(n.old)])}
 return {p:saveVector(a.root.position),v:saveVector(a.vel),rotation:a.root.rotation.y,post:saveVector(a.post),woodlandPost:a.woodlandPost,
  target:a.target===basinPeer?-2:actors.indexOf(a.target),visible:a.root.visible,fall,
  data:saveFields(a,'hp generation readyAfter cool strafe wander think roam dead roving reaction flinch'),
  condition:typeof encodeCondition==='function'?encodeCondition(a):null}
}
function restorePatrol(a,d){
 place(a,d.p[0],d.p[2]);a.root.position.fromArray(d.p);a.vel.fromArray(d.v);a.root.rotation.y=d.rotation
 Object.assign(a,d.data);a.root.visible=a.shadow.visible=d.visible
 a.target=d.target===-2?basinPeer:actors[d.target]||null;a.post=d.post&&new V().fromArray(d.post);a.woodlandPost=d.woodlandPost
 if(d.fall){
  a.closeContact=d.fall.close;startFall(a,null)
  for(let [k,p,old] of d.fall.nodes){
   let n=a.fall.nodes[k];n.p.fromArray(p);n.old.fromArray(old)
  }
  a.fall.time=d.fall.time;poseFall(a,0)
 }
 if(d.condition&&typeof restoreCondition==='function')restoreCondition(a,d.condition)
}

function encodeWorld(){
 const objects=[]
 for(let o of fieldObjects.values()){
  if(!['fox','bird','fire','marker'].includes(o.type))continue
  let a=o.animal
  objects.push({id:o.id,type:o.type,p:saveVector(o.position),q:o.root.quaternion.toArray(),owner:o.owner||0,
   expires:o.expires,portions:o.portions,ready:o.ready,
   animal:a&&saveFields(a,'alive speed block phase age wait heading side settled landed'),velocity:saveVector(a?.velocity)})
 }
 return {expedition:expeditionRow(true),elapsed,seed,entrance,patrols,activePatrols,round,cleared,fieldSeq,
  day:basin?.day||1,survival:basin&&saveFields(basin,'clock day spawned wait team endDelay'),
  npc:actors.slice(1).filter(a=>!a.campGuard).map(encodePatrol),items:gear.map(o=>+o.g.visible),cuts:[...treeHistory],objects,
  doors:shutters.map(d=>[d.open,d.t]),refuge:writeRefuge(),
  locals:villagers.map(r=>({
   p:saveVector(r.root.position),angle:r.root.rotation.y,route:r.route.map(saveVector),visitor:r.home.visitor===r,
   data:saveFields(r,'pace gait next pause time cool greeting wave watch panic peek visitIn stuck fallen injured')})),
  extras:typeof saveWorldExtras==='function'?saveWorldExtras():null}
}
function restoreFieldObjects(w){
 const kept=new Set(w.objects.map(o=>o.id))
 for(let o of fieldObjects.values())if(!kept.has(o.id)&&['fox','bird','fire','marker'].includes(o.type)){
  if(o.animal)o.animal.alive=false
  discardObject(o)
 }
 for(let d of w.objects){
  let o=fieldObjects.get(d.id)
  if(!o&&d.type==='marker'){
   let root=markerTemplate.clone();scene.add(root)
   o={id:d.id,type:'marker',root,position:root.position,expires:d.expires}
   fieldObjects.set(d.id,o)
  }
  if(!o&&d.type==='fire')o=makeFire(d.id,new V().fromArray(d.p))
  if(!o)continue
  o.position.fromArray(d.p);o.root.quaternion.fromArray(d.q)
  if(o.type==='fire'){
   o.portions=d.portions;o.ready=d.ready;o.spit.visible=!!o.portions
  }
  if(d.animal&&o.animal){
   Object.assign(o.animal,d.animal)
   if(d.velocity)o.animal.velocity=new V().fromArray(d.velocity)
   if(o.animal.shadow)o.animal.shadow.visible=o.animal.alive
  }
 }
 fieldSeq=w.fieldSeq
 for(let [id,row] of w.cuts)applyField({op:'chop',id,...row,side:0,quiet:true})
 if(w.extras&&typeof restoreWorldExtras==='function')restoreWorldExtras(w.extras)
}
function restoreCheckpoint(record){
 let w=record.world,d=record.mode==='join'?record.guest:record.host
 // Free roam and Survival games saved in 2.27.0 were on the island, far to the
 // west of this map. They open at the first start here with everything carried
 // and earned; its people, animals and loot stay behind. Mission checkpoints from
 // 2.27.0 were made on their own maps and load as they are.
 const moved=d?.p?.[0]<-600
 if(w.island&&!moved&&w.items.length!==gear.length)w.items=gear.map(()=>1)
 if(moved){
  record=structuredClone(record);w=record.world;d=record.mode==='join'?record.guest:record.host
  const crew=actors.slice(1).filter(a=>!a.campGuard),e=entries[0]
  w.entrance=0;w.npc=crew.map(a=>({...encodePatrol(a),target:-1}));w.items=gear.map(()=>1);w.locals=[];w.objects=[];w.cuts=[];w.doors=[]
  for(const [k,s] of [[0,record.host],[1,record.guest]])if(s?.p){const x=e[1]+k*1.3,z=e[2];s.p=[x,stairY(x,z),z];s.v=[0,0,0];s.yaw=e[3];s.waypoint=0;s.carry='';s.seat=null;s.jump=s.up=0}
 }
 if(!validSurvivor(d)||w.npc.length<actors.slice(1).filter(a=>!a.campGuard).length||w.items.length!==gear.length&&w.items.length!==gear.length-craftGear().length)throw Error('Incompatible save')
 elapsed=w.elapsed;entrance=w.entrance;round=w.round;patrols=w.patrols;activePatrols=w.activePatrols;cleared=w.cleared
 if(basin&&w.survival){
  Object.assign(basin,w.survival)
  let phase=basin.clock%basinCycle
  setBasinLight(phase<basinDay?.5*phase/basinDay:.5+.5*(phase-basinDay)/basinNight)
  basin.lastLight=basin.clock
 }
 if(!basin){
  setText('entryNo',String(entrance+1).padStart(2,'0')+' / '+entries.length)
  setText('entry',entries[entrance][0].toUpperCase()+'   ⇄')
  setText('mode',patrols?'Patrols on':'Explore only')
  $('stat').hidden=!activePatrols
 }
 {const crew=actors.slice(1).filter(a=>!a.campGuard);w.npc.forEach((a,i)=>{if(crew[i])restorePatrol(crew[i],a)})}
 w.items.forEach((v,i)=>gear[i].g.visible=!!v)
 w.doors.forEach(([open,t],i)=>{let d=shutters[i];if(d){d.open=open;d.t=t;moveShutter(d)}})
 readRefuge(w.refuge)
 w.locals.forEach((s,i)=>{
  let r=villagers[i];if(!r)return
  r.root.position.fromArray(s.p);r.root.rotation.y=s.angle
  Object.assign(r,s.data);r.route=s.route.map(v=>new V().fromArray(v))
  if(!basin?.guest)r.remote=null
  if(s.visitor)r.home.visitor=r
 })
 if(moved){fieldSeq=max(fieldSeq,w.fieldSeq||0);const purse=w.extras?.economy;if(purse)Economy.load({cash:purse.cash,clock:purse.clock})}else restoreFieldObjects(w)
 restoreSurvivor(d)
 applyExpedition(w.expedition,true)
 if(basin?.duo){
  let partner=basin.guest?record.host:record.guest
  if(validSurvivor(partner)){
   place(basinPeer,partner.p[0],partner.p[2]);basinPeer.root.position.fromArray(partner.p)
   basinPeer.root.rotation.y=partner.yaw;basinPeer.hp=partner.hp
  }
  basinPeer.partner=true
 }
 for(let [side,person] of [[1,record.host],[2,record.guest]]){
  if(!person?.carry)continue
  let o=fieldObjects.get(person.carry)
  if(o&&['body','fox'].includes(o.type)){o.owner=side;prepareLift(o);if(side===mySide())carrying=o}
 }
 seed=w.seed;lastCell='';atlas=null;chartJob=null;surveyTerrain=surveyIndex=surveyJob=null
 refreshWorld=true;renderer.shadowMap.needsUpdate=true
 if(!collapse)updatePlayer(0)
 hud();toast('Game restored')
}
$('inventoryButton').after($('saveLeave'))
function updateSaveButton(){
 $('saveLeave').hidden=state!=='paused'||!saveProfile||!!basin?.ended||!!breachPlay
}
function clearSaveTask(){
 clearTimeout(saveTask?.timeout);saveTask=null
 if($('saving').open)$('saving').close()
}
function saveStatus(phase){
 setText('saveNotice',phase)
 if(!$('saving').open)$('saving').showModal()
}
function saveAbort(msg,tell=true){
 if(!saveTask)return
 if(tell&&basin?.duo)sendBasin({t:'checkpoint',op:'abort'})
 clearSaveTask()
 setText('msg',msg||'Unable to save. Check available storage and try again.')
}
function saveStart(){
 if(saveTask||!saveProfile)return
 if(state==='pack'){
  $('inventory').hidden=true
  if(typeof closeInspect==='function')closeInspect()
 }
 if(state!=='paused')showMenu('paused')
 saveTask={b:basin,timeout:setTimeout(()=>saveAbort('No save confirmation. Check the connection and retry.'),24000)}
 saveStatus(basin?.duo?'Waiting for both players…':'Writing this game to your profile…')
 return saveTask
}
$('saving').oncancel=e=>e.preventDefault()
function saveComplete(){
 const hostOnly=saveTask?.hostOnly
 clearSaveTask()
 toBasinMenu(hostOnly?'Saved by your host. Local storage was unavailable. Ask your host for the room code.':'Saved to Previous games.')
}
$('saveLeave').onclick=async()=>{
 if(state!=='paused'||!saveProfile||saveTask||basin?.ended)return
 const task=saveStart()
 try{
  if(basin?.duo){
   if(basin.guest){sendBasin({t:'checkpoint',op:'request'});return}
   prepareDuoSave(task);return
  }
  await writeSave({version:1,id:saveRandom(),time:Date.now(),mode:basin?'solo':'classic',host:encodeSurvivor(),world:encodeWorld()})
  if(saveTask===task)saveComplete()
 }catch{if(saveTask===task)saveAbort()}
}
function prepareDuoSave(task){
 if(!basin?.host||!task||task.id)return
 const host=encodeSurvivor()
 if(!validSurvivor(host))return saveAbort('A player is not ready. Resume and try again.')
 publishBasin()
 task.id=saveRandom();task.secret=saveRandom();task.host=host
 sendBasin({t:'checkpoint',op:'prepare',id:task.id,secret:task.secret,host})
}
function duoRecord(task){
 return {version:1,id:task.id,secret:task.secret,code:basin.code,time:Date.now(),
   mode:basin.host?'host':'join',partner:basin.peerName,host:task.host,guest:task.guest,world:encodeWorld()}
}
function handleSaveMessage(m){
 if(m.t!=='checkpoint')return false
 if(!basin?.duo||!basin?.ready||basin.ended)return true
 processSaveMessage(m).catch(()=>saveAbort())
 return true
}
const savedID=s=>typeof s==='string'&&/^[0-9a-f]{32}$/.test(s)
async function processSaveMessage(m){
 const b=basin
 if(m.op==='abort')return saveAbort('Save interrupted. Both players can try again.',false)
 if(m.op==='request'&&b.host){prepareDuoSave(saveTask||saveStart());return}
 if(m.op==='prepare'&&b.guest&&savedID(m.id)&&savedID(m.secret)&&validSurvivor(m.host)&&!saveTask?.id){
  let task=saveTask||saveStart()
  Object.assign(task,{id:m.id,secret:m.secret,host:m.host,guest:encodeSurvivor()})
  publishBasin()
  sendBasin({t:'checkpoint',op:'snapshot',id:m.id,guest:task.guest})
  return
 }
 const task=saveTask
 if(!task||m.id!==task.id)return
 if(m.op==='snapshot'&&b.host&&!task.guest&&validSurvivor(m.guest)){
  task.guest=m.guest
  saveStatus('Saving both players and the world…')
  await writeSave(duoRecord(task))
  if(task!==saveTask)return
  task.persisted=true;sendBasin({t:'checkpoint',op:'commit',id:task.id})
 }else if(m.op==='commit'&&b.guest&&!task.writing){
  task.writing=true
  try{await writeSave(duoRecord(task))}catch{task.hostOnly=true}
  if(task!==saveTask)return
  task.persisted=true;sendBasin({t:'checkpoint',op:'ack',id:task.id})
 }else if(m.op==='ack'&&b.host&&task.persisted){
  sendBasin({t:'checkpoint',op:'done',id:task.id})
  saveComplete()
 }else if(m.op==='done'&&b.guest&&task.persisted)saveComplete()
}

// Reopen on the original room code. Prove possession of the profile's encrypted
// checkpoint with a fresh challenge, never by trusting the nickname alone.
async function checkpointProof(secret,id,nonce){
 const key=await crypto.subtle.importKey('raw',saveEncoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 const bytes=await crypto.subtle.sign('HMAC',key,saveEncoder.encode(id+':'+nonce))
 return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}
function offerRestoredRoom(b,transfer=false){
 if(basin!==b||!b.host||b.admitted)return
 b.admitted=true
 const d=b.restore
 if(transfer&&!sendTerrain(d.world))return toBasinMenu('Saved region could not be transferred. Try again.')
 b.transfer=transfer
 const ok=basinLink.send({t:'continue',host:d.host,guest:d.guest,elapsed:d.world.elapsed,survival:d.world.survival})
 if(!ok)return toBasinMenu('Could not send the saved game. Please reopen the room.')
 lobbyStatus('Waiting for your teammate to resume…')
}
async function restoreHandshake(b,m,fail){
 if(m.t==='hello'&&!b.greeted){
  if(m.protocol!==25||m.host!==!b.host||typeof m.name!=='string'||!/^[A-Za-z0-9_-]{2,16}$/.test(m.name)){
   fail('The room requires the same version of Canopy.');return
  }
  b.greeted=true;b.peerName=m.name
  if(b.host){
   if(!b.restore){beginBasin();return}
   lobbyStatus('Checking the saved room…');return
  }
  if(!m.checkpoint){
   if(b.restore)return fail('This is a new room. Ask the host to reopen your saved game.')
   beginBasin();return
  }
  if(!savedID(m.checkpoint)||!savedID(m.nonce))return fail('Invalid saved room.')
  if(b.restore&&b.restore.id!==m.checkpoint)return fail('The host opened another save. Join with the current room code.')
  let d=await lookupSave(m.checkpoint).catch(()=>null)
  const valid=d&&d.mode==='join'&&d.code===b.code&&d.partner===m.name
  const proof=valid?await checkpointProof(d.secret,d.id,m.nonce):''
  if(basin!==b)return
  b.restore=valid?d:null;b.pendingResume=true
  lobbyStatus(valid?'Restoring this game…':'Waiting for the host to approve this device…')
  basinLink.send({t:'verify',proof})
  return
 }
 if(!b.greeted)return fail('Unexpected room response.')
 if(b.host&&b.restore&&m.t==='verify'&&!b.checked){
  b.checked=true
  const saved=b.restore
  const proof=await checkpointProof(saved.secret,saved.id,b.nonce)
  if(basin!==b)return
  if(m.proof===proof&&saved.partner===b.peerName)return offerRestoredRoom(b)
  $('saveInvite').hidden=false;$('lobbyInvitation').hidden=true
  setText('inviteMessage',b.peerName+' wants to take '+saved.partner+'’s saved place. This device could not verify the original profile. Confirm with your friend before allowing access.')
  $('inviteAccept').onclick=()=>{if(basin===b){$('saveInvite').hidden=true;offerRestoredRoom(b,true)}}
  $('inviteReject').onclick=()=>fail('Request declined. Your save is unchanged.')
  lobbyStatus('Confirm your returning teammate.')
  return
 }
 if(b.guest&&b.pendingResume&&m.t==='terrain'){
  if(!receiveTerrain(b,m))fail('Invalid region data.')
  return
 }
 if(b.guest&&b.pendingResume&&m.t==='continue'&&validSurvivor(m.host)&&validSurvivor(m.guest)&&savedNumber(m.elapsed)&&savedNumber(m.survival?.clock)){
  b.incoming={host:m.host,guest:m.guest,elapsed:m.elapsed,survival:saveFields(m.survival,'clock day spawned wait team endDelay')}
  basinLink.send({t:'restored'})
  beginBasin()
  return
 }
 if(b.host&&b.admitted&&m.t==='restored'){beginBasin();return}
 fail('Could not confirm the saved room.')
}

// A returning partner may be on a different computer. Send only the extra
// world data missing from regular replication. Never accept scene snapshots
// or unfiltered object properties from another client.
function sendTerrain(w){
 if(w.objects.length>1024||w.cuts.length>8192)return false
 let n=Math.max(1,Math.ceil(w.objects.length/20),Math.ceil(w.cuts.length/80))
 for(let i=0;i<n;i++){
  if(!basinLink.send({t:'terrain',fieldSeq:w.fieldSeq,
   objects:w.objects.slice(i*20,i*20+20),cuts:w.cuts.slice(i*80,i*80+80)}))return false
 }
 return true
}
function receiveTerrain(b,m){
 if(!Number.isSafeInteger(m.fieldSeq)||m.fieldSeq<0||m.fieldSeq>1e7||
    !Array.isArray(m.objects)||m.objects.length>20||!Array.isArray(m.cuts)||m.cuts.length>80)return false
 const w=b.terrain??={objects:[],cuts:[],fieldSeq:m.fieldSeq}
 if(w.objects.length+m.objects.length>1024||w.cuts.length+m.cuts.length>8192)return false
 for(let d of m.objects){
  if(!d||typeof d.id!=='string'||d.id.length>64||!savedPoint(d.p)||
   !Array.isArray(d.q)||d.q.length!==4||!d.q.every(v=>Number.isFinite(v)&&abs(v)<=1.001))return false
  let {id,type,p,q}=d,o={id,type,p,q}
  if(type==='fire'&&/^(camp|placed)\d+$/.test(id)&&savedNumber(d.portions)&&savedNumber(d.ready)){
   o.portions=d.portions;o.ready=d.ready
  }else if(type==='marker'&&/^(body\d+\/\d+|fox\d+)$/.test(id)&&savedNumber(d.expires))o.expires=d.expires
  else if((type==='fox'&&/^fox\d+$/.test(id)||type==='bird'&&/^bird\d+$/.test(id))&&d.animal){
   o.animal=saveFields(d.animal,'alive speed block phase age wait heading side settled landed')
   if(savedPoint(d.velocity))o.velocity=d.velocity
  }else return false
  w.objects.push(o)
 }
 for(let entry of m.cuts){
  if(!Array.isArray(entry)||entry.length!==2||!entry[1])return false
  let [id,{x,z,at,count}]=entry
  if(![x,z,at].every(savedNumber)||typeof id!=='string'||!/^t-?\d{1,8}\.\d{3}\/-?\d{1,8}\.\d{3}$/.test(id)||![1,2,3].includes(count))return false
  w.cuts.push([id,{x,z,at,count}])
 }
 return true
}
