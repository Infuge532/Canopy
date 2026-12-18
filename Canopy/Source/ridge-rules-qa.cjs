// Rules around Mission 2: light, stealth, falls, checkpoints, and that Mission 1 still runs.
const assert=require('node:assert/strict')
require('./ridge-qa.cjs')(async({p,q,until,start,frames})=>{
 const run=(n,code='')=>q(`(()=>{for(let i=0;i<${n};i++){state='play';${code};now+=1/60;TheatreWorld.frame(1/60);tick(1/60);Campaign.frame(1/60);if(i%12===0)openForest()}state='paused';return 0})()`)
 const jump=async i=>{await q(`state='play';for(const a of Ridge.foes())a.hp=0;Campaign.enter(${i});state='paused';0`)}
 await start();await q("state='paused';Campaign.skipNow();0")
 const test=async(name,f)=>{try{const r=await f();console.log('ok  ',name,r===undefined?'':JSON.stringify(r))}catch(e){console.log('FAIL',name,e.message.slice(0,300));process.exitCode=1}}
 await test('guards notice a walker in front, not a croucher behind',async()=>{
  await q("window.g=Ridge.foes()[0];const f=g.root.getWorldDirection(new V()).negate();place(player,g.root.position.x-f.x*4,g.root.position.z-f.z*4);crouchLatch=true;stance=.6;0")
  await run(60,"crouchLatch=true;stance=.6;g.ridge.turn=9;g.ridge.look=g.ridge.yaw");assert.equal(await q("g.ridge.alert"),false)
  await q("crouchLatch=false;{const f=g.root.getWorldDirection(new V()).negate();place(player,g.root.position.x+f.x*6,g.root.position.z+f.z*6)}0")
  await run(90,"g.ridge.turn=9");assert.equal(await q("g.ridge.alert"),true)
 })
 await q("prefs.immortal=true;0")
 await test('standing in the searchlight raises the alarm once',async()=>{
  await jump(1);await q("0")
  // Follow the light with the player for a second.
  await q("place(player,230,4);0")
  let hit=false
  for(let t=0;t<40&&!hit;t++){await run(60);hit=await q("!!Campaign.current.flags.spotted")}
  assert(hit,'never spotted in 40 s in the middle of the bridge');assert.equal(await q("Campaign.current.stats.spotted"),1);assert(await q("Ridge.foes().every(a=>a.ridge.alert)"))
 })
 await test('hiding behind the sandbags is safe',async()=>{
  await q("Campaign.action('checkpoint');state='paused';prefs.immortal=true;place(player,226,13.6);0");await run(60*25)
  return assert.equal(await q("!!Campaign.current.flags.spotted"),false)
 })
 await test('a bullet puts the searchlight out',async()=>{
  await q("place(player,230,12.5);0");await run(10)
  await q("{const c=camera.position,v=new V(230+6.2,ground(236.2,-14.5)+4.2+1.32,-13.45);yaw=Math.atan2(c.x-v.x,c.z-v.z);pitch=Math.atan2(v.y-c.y,Math.hypot(v.x-c.x,v.z-c.z));weapon=2;ammo=30;swap=reload=fireWait=0}0")
  await run(6);await run(3,"shoot=true");await q("shoot=false;0");await run(10)
  assert.equal(await q("!!Campaign.current.flags.lamp"),true)
 })
 await test('falling off the bridge hurts and puts you back',async()=>{
  await q("prefs.immortal=false;player.hp=100;place(player,236,0);0");const y=await q("player.root.position.y");await run(30)
  const r=await q("({hp:player.hp,y:player.root.position.y,z:player.root.position.z})");assert(y<13&&r.y>19&&r.hp<80&&r.hp>40,JSON.stringify([y,r]));return r
 })
 for(const i of [0,1,2,3,4,5])await test('checkpoint '+(i+1)+' saves and loads',async()=>{
  await q("prefs.immortal=true;player.hp=100;0");await q("place(player,230,"+[57,12,-13,-27,-77,-74][i]+");0");await jump(i);await run(20)
  const a=await q("[Campaign.current.step.id,Ridge.foes().length,Ridge.cast().filter(a=>a.root.visible).length]")
  await q("Campaign.action('checkpoint');state='paused';0");await run(20)
  const b=await q("[Campaign.current.step.id,Ridge.foes().length,Ridge.cast().filter(a=>a.root.visible).length]")
  assert.deepEqual(b,a);assert.equal(b[1],[2,2,3,0,0,0][i]);return b
 })
 await test('it continues from the menu after leaving',async()=>{
  await q("Campaign.exit();0");assert.equal(await q("Campaign.saved('ridge')"),true);await start('continue');await q("state='paused';0");await run(10)
  assert.equal(await q("Campaign.current.step.id"),'r-dawn')
 })
 await test('Mission 1 still plays after Mission 2',async()=>{
  await q("prefs.immortal=false;Campaign.exit();0");await q("$('lobby').hidden=true;Campaign.start({mission:DATA.missions.find(m=>m.id==='bamboo'),difficulty:1,mode:'restart'});0");await until("state==='play'")
  assert.equal(await q("Campaign.current.cinema"),'opening');await q("Campaign.skipNow();prefs.immortal=true;state='paused';0");await run(30)
  assert.equal(await q("Ridge.active"),false)
  const out=[]
  for(const i of [1,2,4,5,7,9,10,11,13]){await jump(i);await run(50);out.push(await q("Campaign.current.step.id+':'+StoryEncounter.living().length+':'+Math.round(Math.hypot(Escort.capt().root.position.x-player.root.position.x,Escort.capt().root.position.z-player.root.position.z))"))}
  await q("place(player,-70.4,53);0");await jump(14);await run(20);assert.equal(await q("Campaign.current.cinema"),'ambush')
  await q("state='play';Campaign.skipNow();state='paused';0");await run(60);assert.equal(await q("Ambush.living().length"),30)
  await jump(15);await run(40);return out
 })
}).then(e=>{console.log(e.length?'ERRORS '+[...new Set(e)].slice(0,5).join('\n'):'no page errors');if(e.length)process.exitCode=1}).catch(e=>{console.error('FAILED',e.stack.slice(0,900));process.exitCode=1})
