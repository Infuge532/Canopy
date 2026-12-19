// Dying, retrying and loading a save must never lock the player. The game's own
// loop, buttons and load path are used. node build.cjs --out=Checks/Recover.html --qa && node recover-qa.cjs
const assert=require('node:assert/strict'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
require('./camp-harness.cjs')(process.argv[2]||'Checks/Recover.html',async({p,q,start,errors})=>{
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`))
 const until=(s,ms=25000)=>p.waitForFunction(x=>window.inspectWorld(x),s,{timeout:ms}).then(()=>true,()=>false)
 const part=async(name,f)=>{try{await f()}catch(e){check(name,()=>{throw e})}}
 // The live loop runs, time passes, and W moves the player.
 const alive=async name=>{
  const on=await until("state==='play'&&player.hp>0&&!collapse")
  const a=await j('[state,player.hp,!!collapse,elapsed]')
  await q("Skydive.reset();window.from=player.root.position.clone();inputAction('KeyW',true);0")
  const moved=await until('elapsed>'+(a[3]+.4)+'&&Math.hypot(player.root.position.x-from.x,player.root.position.z-from.z)>.4',9000)
  await q("inputAction('KeyW',false);0")
  const b=await j("[state,elapsed,player.root.position.toArray().every(Number.isFinite),$('menu').hidden,$('down').hidden,overlay.visible]")
  check(name+': in the game and able to walk',()=>assert.ok(on&&moved&&b[2]&&b[3]&&b[4]&&b[5],JSON.stringify([on,moved,a,b])))
 }
 const die=async()=>{await q("state='play';prefs.immortal=false;elapsed=Math.max(elapsed,60);guard=0;damage(player,400,null);0");const ok=await until("state==='lost'&&!$('menu').hidden",30000);if(!ok)console.log('     stuck at '+JSON.stringify(await j("{state,hp:player.hp,fall:collapse?.time,elapsed,ended:basin?.ended,end:basin?.endDelay,paused:basin?.paused,immortal:prefs.immortal,jump:!!Skydive.cinema,air:!!Skydive.air,menu:$('menu').hidden,lobby:lobbyIsOpen(),bear:!!bearGrip,crate:!!Crates.busy}")));return ok}
 const snap="(()=>{window.sv=JSON.parse(JSON.stringify({version:1,mode:basin?'solo':'classic',host:encodeSurvivor(),world:encodeWorld()}));return 0})()"
 const load=mode=>q(`startBasin('${mode}','','Tester',structuredClone(sv));0`)
 for(const mode of ['classic','solo']){
  await part(mode+' death',async()=>{
   await start(mode);await q("Gunsmith.give(0,'mag');0")
   const shown=await die();check(mode+': dying opens the Retry screen',()=>assert.ok(shown))
   await p.locator('#start').click({timeout:8000});await alive(mode+', Retry after dying')
   if(await q("typeof Gunsmith.save==='function'")){const s=await j('[propCapacity[0],Gunsmith.save()]');check(mode+': the new run has plain guns',()=>assert.deepEqual(s,[30,{}]))}
   const again=await die();check(mode+': can die again',()=>assert.ok(again))
   await p.locator('#start').click({timeout:8000});await alive(mode+', second Retry')
  })
  await part(mode+' loading',async()=>{
   await start(mode);await q("prefs.immortal=false;player.hp=80;kills=3;Gunsmith.give(0,'mag');ammo=4;refill();aim=shoot=true;state='paused';0");await q(snap)
   await q('toBasinMenu();0');await load(mode);await alive(mode+', loading a save')
   let s=await j('[aim,shoot,kills,propCapacity[0]]');check(mode+': the save keeps its run',()=>assert.deepEqual(s,[false,false,3,45]))
   await start(mode);await q("prefs.immortal=false;kills=5;Gunsmith.give(0,'mag');state='paused';player.hp=0;0");await q(snap)
   await q('toBasinMenu();0');await load(mode);await alive(mode+', loading a save made while down')
   s=await j('[kills,propCapacity[0]]');check(mode+': that save keeps its run too',()=>assert.deepEqual(s,[5,45]))
  })
 }
 await part('PvP',async()=>{
  // One side of a duel, with no network.
  await q("startBasin('solo');state='menu';Object.assign(basin,{pvp:true,host:true,duo:false,ended:false,paused:false,peerName:'Rival'});basin.pvpReady=basin.peerReady=true;requestPlay(true);pvpArenaVisible(true);prefs.immortal=false;0")
  await q("Skydive.reset();elapsed=60;damage(player,400,basinPeer);0")
  const s=await j('[player.hp,basin.pvpScore.guest]');check('PvP: a kill scores',()=>assert.deepEqual(s,[0,1]))
  await alive('PvP, respawning')
 })
 check('no page errors',()=>assert.deepEqual(errors,[]))
}).then(()=>{if(failed.length)process.exit(1);console.log('recovery checks passed')}).catch(e=>{console.error(e);process.exit(1)})
