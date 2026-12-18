// Rules around Mission 2: light, stealth, falls, checkpoints, and that Mission 1 still runs.
const assert=require('node:assert/strict')
require('./ridge-qa.cjs')(async({p,q,until,start,frames})=>{
 const run=(n,code='')=>q(`(()=>{for(let i=0;i<${n};i++){state='play';${code};now+=1/60;TheatreWorld.frame(1/60);tick(1/60);Campaign.frame(1/60);if(i%12===0)openForest()}state='paused';return 0})()`)
 const jump=async i=>{await q(`state='play';for(const a of Ridge.foes())a.hp=0;Campaign.enter(${i});state='paused';0`)}
 await start();await q("state='paused';Campaign.skipNow();Campaign.current.flags.camp=true;0");await jump(1)
 const test=async(name,f)=>{try{const r=await f();console.log('ok  ',name,r===undefined?'':JSON.stringify(r))}catch(e){console.log('FAIL',name,e.message.slice(0,300));process.exitCode=1}}
 await test('guards notice a walker in front, not a croucher behind',async()=>{
  await q("window.g=Ridge.foes()[0];const f=g.root.getWorldDirection(new V()).negate();place(player,g.root.position.x-f.x*4,g.root.position.z-f.z*4);crouchLatch=true;stance=.6;0")
  await run(60,"crouchLatch=true;stance=.6;g.ridge.turn=9;g.ridge.look=g.ridge.yaw");assert.equal(await q("g.ridge.alert"),false)
  await q("crouchLatch=false;{const f=g.root.getWorldDirection(new V()).negate();place(player,g.root.position.x+f.x*6,g.root.position.z+f.z*6)}0")
  await run(90,"g.ridge.turn=9");assert.equal(await q("g.ridge.alert"),true)
 })
 await q("prefs.immortal=true;0")
 await test('standing in the searchlight raises the alarm once',async()=>{
  await jump(2)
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
 await test('every ladder goes up and back down',async()=>{
  await q("prefs.immortal=true;player.hp=100;state='play';Campaign.enter(Ridge.debug.ids.indexOf('r-ravine'));state='paused';0")
  const out=[]
  for(let i=0;i<await q("Ladders.list.length");i++){
   if(i===1)await jump(6)
   await q(`{const l=Ladders.list[${i}];for(const a of Ridge.foes())a.hp=0;player.root.position.copy(l.foot);jump=up=0;player.vel.set(0,0,0);yaw=Math.atan2(-l.heading.x,-l.heading.z);state='play';window.took=Campaign.input('KeyE',false);state='paused'}0`)
   assert(await q("window.took&&Ladders.on"),'no grip on ladder '+i)
   await run(60*13,"if(Ladders.on)keys.add('KeyW');else keys.delete('KeyW')")
   const top=await q(`({on:Ladders.on,d:player.root.position.distanceTo(Ladders.list[${i}].step)})`);assert(!top.on&&top.d<.8,'top '+i+' '+JSON.stringify(top))
   await q(`{const l=Ladders.list[${i}];player.root.position.copy(l.step);state='play';window.took=Campaign.input('KeyE',false);state='paused'}0`);assert(await q("window.took"),'no grip at top '+i)
   await run(60*12,"if(Ladders.on)keys.add('KeyS');else keys.delete('KeyS')");await q("keys.clear();0")
   const low=await q(`({on:Ladders.on,d:player.root.position.distanceTo(Ladders.list[${i}].foot)})`);assert(!low.on&&low.d<1.2,'bottom '+i+' '+JSON.stringify(low));out.push(+(await q(`Ladders.list[${i}].len`)).toFixed(1))
  }
  assert.equal(out.length,4);return out
 })
 await test('guards stay on their side of the gorge',async()=>{
  await jump(2);await q("place(player,230,9.8);for(const a of Ridge.foes())a.ridge.alert=true;0");await run(60*14,"player.hp=100")
  const z=await q("Ridge.foes().map(a=>[+a.root.position.y.toFixed(1),+a.root.position.z.toFixed(1)])");assert(z.every(v=>v[0]>18),JSON.stringify(z));return z
 })
 await test('soldiers in the beam cannot shoot',async()=>{
  await jump(4);await q("for(const a of Ridge.foes())a.hp=0;{const s=Campaign.current;place(player,236.2,-14.5);player.root.position.copy(s.point);state='play';Campaign.input('KeyE',false);state='paused'}0")
  assert.equal(await q("Campaign.current.flags.light"),true)
  // Follow one man at a time with the light. He may pass behind a trunk, so count the moments he is lit.
  await q("window.lit=window.wrong=0;0")
  await run(60*10,"{const f=Ridge.foes().find(a=>!(a.ridge.lurk>0));if(f){const c=camera.position,v=eye(f);yaw=Math.atan2(c.x-v.x,c.z-v.z);pitch=Math.atan2(v.y-c.y,Math.hypot(v.x-c.x,v.z-c.z));if(Ridge.blinded(f)){lit++;if(f.cool<=0)wrong++}}}")
  const v=await q("[Ridge.foes().length,lit,wrong]");assert(v[0]>0&&v[1]>40&&!v[2],JSON.stringify(v));return v
 })
 await test('waves start deep in the trees, never in view',async()=>{
  const out=[]
  for(const i of [7,8]){
   await jump(i);await q("place(player,230,-73);window.near=99;window.known=new Set();window.seenN=0;0")
   await run(60*80,"for(const a of Ridge.foes()){const k=actors.indexOf(a)+'/'+a.generation;if(!known.has(k)){known.add(k);const u=a.root.position.x-230,z=a.root.position.z;near=Math.min(near,Math.hypot(u,z+79));if(Ridge.debug.wild(a.root.position.x,z)!==2)seenN++}}player.hp=100;if(Ridge.debug.clock%8<.02)for(const a of Ridge.foes())if(a.ridge.age>7)a.hp=0")
   out.push(await q("[known.size,+near.toFixed(1),seenN]"))
  }
  for(const [n,d,open] of out)assert(n>=20&&d>32&&!open,JSON.stringify(out));return out
 })
 for(const i of [0,1,2,3,4,5,6,7,8,9])await test('checkpoint '+(i+1)+' saves and loads',async()=>{
  await q("prefs.immortal=true;player.hp=100;0");await q("place(player,230,"+[104,57,12,0,-12,-27,-60,-77,-72,-74][i]+");0");await jump(i);await run(20)
  const a=await q("[Campaign.current.step.id,Ridge.foes().length,Ridge.cast().filter(a=>a.root.visible).length]")
  await q("Campaign.action('checkpoint');state='paused';0");await run(20)
  const b=await q("[Campaign.current.step.id,Ridge.foes().length,Ridge.cast().filter(a=>a.root.visible).length]")
  assert.deepEqual(b,a);assert.equal(b[1],[10,2,2,7,1,3,0,0,0,0][i]);return b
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
