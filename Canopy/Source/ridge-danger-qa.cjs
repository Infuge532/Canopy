// How dangerous the last stand is for a player who only stands there, at each difficulty.
require('./ridge-qa.cjs')(async({q,start})=>{
 await start();await q("state='paused';Campaign.skipNow();0")
 const out=[]
 // Crouched behind the ledge the snipers should be unable to hit at all.
 for(const low of [false,true]){
  await q(`prefs.difficulty=1;player.hp=100;state='play';Campaign.enter(2);place(player,228.3,-27);state='paused';window.lost=0;0`)
  await q(`(()=>{for(let i=0;i<60*60;i++){state='play';if(player.hp<100){lost+=100-player.hp;player.hp=100}crouchLatch=${low};now+=1/60;TheatreWorld.frame(1/60);tick(1/60);Campaign.frame(1/60);if(i%12===0)openForest()}state='paused';crouchLatch=false;return 0})()`)
  console.log('duel',low?'crouched':'standing still',Math.round(await q('lost')),'damage a minute')
 }
 for(const level of [0,1,2,3])for(const where of ['open','behind sandbags']){
  await q(`prefs.difficulty=Campaign.current.difficulty=${level};player.hp=100;collapse=null;Campaign.current.flags.joined=false;state='play';for(const a of Ridge.foes())a.hp=0;place(player,${where==='open'?'230,-73.5':'230+12.4*Math.sin(.55)-.45,-79+12.4*Math.cos(.55)-.75'});Campaign.enter(4);state='paused';window.lost=0;window.low=100;0`)
  await q(`(()=>{for(let i=0;i<60*62;i++){state='play';if(player.hp<100){lost+=100-player.hp;player.hp=100}if(${where!=='open'}){crouchLatch=true}now+=1/60;TheatreWorld.frame(1/60);tick(1/60);Campaign.frame(1/60);if(i%12===0)openForest()}state='paused';crouchLatch=false;return 0})()`)
  out.push({difficulty:['Easy','Normal','Hard','Veteran'][level],where,damagePerMinute:Math.round(await q('lost')),alliesKilled:await q('Ridge.debug.killed')});console.log(JSON.stringify(out.at(-1)))
 }
}).then(e=>console.log(e.length?'ERRORS '+e[0]:'done')).catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
