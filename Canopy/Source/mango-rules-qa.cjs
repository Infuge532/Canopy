// Rules around Mission 3: disguise, noise, villagers, checkpoints and the late trucks.
// node build.cjs --out=Checks/Mango.html --qa && node mango-rules-qa.cjs
const assert=require('node:assert/strict')
require('./mango-qa.cjs')(async({p,q,start})=>{
 const run=(n,code='')=>q(`(()=>{for(let i=0;i<${n};i++){state='play';${code};now+=1/60;TheatreWorld.frame(1/60);tick(1/60);Campaign.frame(1/60);if(i%12===0)openForest()}state='paused';return 0})()`)
 const jump=async(i,u,v)=>{await q(`state='play';for(const a of Mango.foes())a.hp=0;Campaign.enter(${i});place(player,-150+${u},98+${v});keys.clear();state='paused';0`)}
 const test=async(name,f)=>{try{const r=await f();console.log('ok  ',name,r===undefined?'':JSON.stringify(r))}catch(e){console.log('FAIL',name,e.message.slice(0,300));process.exitCode=1}}
 const s=x=>q('Campaign.current.'+x)
 await start();await q("state='play';Campaign.skipNow();state='paused';0")
 await test('a shot at the gate wakes the patrol, and clothes wait until it is over',async()=>{
  await q("prefs.immortal=true;Campaign.current.stats.shots++;0");await run(20);assert.equal(await s('blocked'),true);assert.equal(await s('stats.spotted'),1)
  await q("for(const a of Mango.foes())a.hp=0;0");await run(5);assert.equal(await s('blocked'),false)
 })
 await test('no weapon in the market, and the guards leave a walker alone',async()=>{
  await jump(1,-22,-5);await run(10);assert.equal(await q('unarmed'),true)
  assert.equal(await q("state='play';const r=['Mouse0','Digit2','KeyR','KeyI'].every(k=>Campaign.input(k,false))&&!Campaign.input('KeyW',false);state='paused';r".replace(/^(.*)$/,'(()=>{$1;return r})()').replace(';r;',';')),true)
  await run(240);assert.equal(await q('player.hp'),100);assert.equal(await q('Mango.foes().some(a=>a.target||a.ridge.alert)'),false)
 })
 await test('running beside a guard gets you caught, not killed',async()=>{
  const before=await s('stats.spotted');await q("place(player,-148.6,95.4);0");await run(200,"player.vel.set(6.4,0,0);jump=.2");await q("jump=0;0")
  assert(await s('stats.spotted')>before);assert.equal(await q('player.hp'),100);assert(await q('player.root.position.x<-165'),'not taken back')
 })
 await test('the gun comes back after the shop',async()=>{
  await jump(2,-19.1,-3.1);await run(10);await q("state='play';Campaign.input('KeyE',false);state='paused';0");assert.equal(await s('cinema'),'mango-lantern')
  await q("state='play';Campaign.skipNow();state='paused';0");await run(5);assert.equal(await s('step.id'),'m-quiet');assert.deepEqual(await q('[unarmed,weapon]'),[false,2])
 })
 await test('the press hides a shot, and quiet does not',async()=>{
  await q("prefs.immortal=true;Campaign.current.stageTime=8.9;place(player,-171.2,100.3);0");await run(20);assert.deepEqual(await q("Mango.foes().filter(a=>a.ridge.alert).map(a=>[a.root.position.x+150,a.root.position.z-98,dist(a,player)].map(Math.round).join())"),[],'somebody saw the player first');await q("Campaign.current.stats.shots++;0");await run(30);assert.deepEqual(await q("Mango.foes().filter(a=>a.ridge.alert).map(a=>[a.root.position.x+150,a.root.position.z-98,dist(a,player)].map(Math.round).join())"),[],'heard over the press')
  await q("Campaign.current.stageTime=16;0");await q("Campaign.current.stats.shots++;0");await run(30);assert(await q("Mango.foes().every(a=>a.ridge.alert)"));assert(await s('flags.extra')>0)
  await run(600);return {inn:6-await s('flags.extra')}
 })
 await test('villagers cannot be hurt. Two warnings, then the player goes down',async()=>{
  await jump(4,-6,-9.4);await q("prefs.immortal=false;player.hp=100;for(const a of Mango.foes())a.hp=0;0")
  const hit="(()=>{elapsed+=2;damage(villagers[0],60,player);return [villagers[0].hp,player.hp]})()"
  assert.deepEqual(await q(hit),[100,100]);assert.deepEqual(await q(hit),[100,100]);const [v,h]=await q("state='play';"+hit);assert.equal(v,100);assert(h<=0)
  await q("Campaign.action('checkpoint');state='paused';0");assert.equal(await s('step.id'),'m-hall');assert.equal(await q('player.hp>0&&Mango.foes().length===6'),true)
 })
 await test('every chapter can be loaded from its checkpoint',async()=>{
  const out=[];for(let i=0;i<11;i++){await jump(i,0,4);await run(4);await q("Campaign.action('checkpoint');state='paused';0");await run(20);out.push([await s('step.id'),await q('Mango.foes().length')]);assert.equal(await s('index'),i)}
  assert.deepEqual(out.map(o=>o[1]),[4,8,8,8,6,8,7,0,0,0,0]);return out.map(o=>o[1]).join()
 })
 await test('missing the plunger lets all four trucks in',async()=>{
  await jump(9,-20,-14);await q("prefs.immortal=true;0");let late=0;for(let i=0;i<45&&!late;i++){await run(60);late=await s('flags.late')}
  assert(late);assert.equal(await s('flags.burnt'),0);let tail=0;for(let i=0;i<30&&!tail;i++){await run(60,"for(const a of Mango.foes())if(!(a.ridge.hop>0)&&a.ridge.age>1)a.hp=0");tail=await q('Mango.debug.fight.off[3]')}assert(tail>0);return {total:await q('Mango.debug.TOTAL(Campaign.current)')}
 })
 await test('leaving gives the village back',async()=>{
  const flags=()=>q(`(()=>{const l=[];scene.getObjectByName('Pacific Theatre').traverse(o=>{if(o.isMesh&&o.material.name==='Occupation flag')l.push(o.visible)});return l.join()})()`)
  await q('Campaign.enter(10);0');assert.match(await flags(),/^false(,false)*$/)
  await q("Campaign.exit();0");assert.equal(await q('Mango.active||!!ridgeLand||villagers.some(r=>r.hp<100)'),false);assert.equal(await q('Economy.night()===true||Economy.night()===false'),true);assert.match(await flags(),/^true(,true)*$/)
 })
}).then(e=>{console.log(e.length?'ERRORS '+[...new Set(e)].slice(0,4).join('\n'):'DONE');if(e.length)process.exitCode=1}).catch(e=>{console.error('FAILED',e.message.slice(0,600));process.exitCode=1})
