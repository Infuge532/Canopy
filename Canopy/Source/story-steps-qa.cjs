// Story missions play no footsteps, yours or anybody else's; free roam still does,
// and guards still hear you. Real recordings are counted as they are played.
// node build.cjs --out=Checks/Mango.html --qa && node story-steps-qa.cjs [mission id | roam]
// With no name it does them all in turn; one name each lets them run side by side.
const assert=require('node:assert/strict'),only=process.argv[2]
const FEET=/^(dirt|leaves|stone|tile|wood|metal|gravel|water|rubber|glassStep)(Run)?$/
require('./mango-qa.cjs')(async({p,q,start,until,errors})=>{
 let failed=0;const check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed++;console.log('FAIL '+n+'  '+String(e.message).slice(0,300))}}
 await q(`startAudio();prefs.immortal=true;window.played=[];window.heardBy=0;window.others=0;
  {const o=SoundBank.play;SoundBank.play=(n,...a)=>{played.push(n);return o(n,...a)};const e=Ears.step;Ears.step=(...a)=>{heardBy++;return e(...a)}};0`)
 assert(await until("SoundBank.has('dirt')").then(()=>true))
 const walk=async()=>{
  await q("played.length=0;heardBy=0;window.odo=0;window.was=player.root.position.clone();window.odoT=setInterval(()=>{const n=player.root.position;odo+=Math.min(3,n.distanceTo(was));was.copy(n)},50);0")
  for(const k of ['KeyW','KeyS','KeyA','KeyD']){await p.keyboard.down(k);await p.waitForTimeout(2000);await p.keyboard.up(k)}
  // Somebody else's step and a vault, a metre away.
  await q("Hearing.step(player.root.position.clone().add(new V(1,0,0)),'run','dirt',false,{});stepSound(player.root.position);clearInterval(odoT);0")
  return JSON.parse(await q("JSON.stringify({played,heardBy,odo:+odo.toFixed(1),active:Campaign.active,cinema:Campaign.cinematic,state})"))
 }
 const show=(n,r)=>console.log(n,JSON.stringify({...r,played:r.played.length,feet:r.played.filter(x=>FEET.test(x)).length}))
 const ids=JSON.parse(await q("JSON.stringify(DATA.missions.filter(m=>!m.locked).map(m=>m.id))")).filter(id=>!only||id===only)
 assert.ok(ids.length||only==='roam','no such mission')
 for(const id of ids){
  await q("window.missionId='"+id+"';0");await start()
  await q("if(Campaign.cinematic)Campaign.skipNow();0");await until("!Campaign.cinematic&&state==='play'",20000).catch(()=>{})
  const r=await walk();show(id,r)
  check(id+': no footsteps',()=>{assert.ok(r.active&&!r.cinema);assert.deepEqual(r.played.filter(x=>FEET.test(x)),[])})
  check(id+': the player did walk',()=>assert.ok(r.odo>3,'walked '+r.odo))
  await q("Campaign.stop?.();Campaign.leave?.();Campaign.exit?.();0")
 }
 if(!only||only==='roam'){
 await p.reload();await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})
 await q(`startAudio();prefs.immortal=true;window.played=[];window.heardBy=0;{const o=SoundBank.play;SoundBank.play=(n,...a)=>{played.push(n);return o(n,...a)}};0`)
 await until("SoundBank.has('dirt')");await q("startBasin('solo');0");await until("state==='play'")
 const r=await walk();show('free roam',r)
 check('free roam keeps its footsteps',()=>assert.ok(!r.active&&r.played.filter(x=>FEET.test(x)).length>3))
 }
 check('no page errors',()=>assert.deepEqual(errors,[]))
 if(failed)process.exitCode=1
}).catch(e=>{console.log('FAIL',e.stack);process.exit(1)})
