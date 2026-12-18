// A scripted player finishes Mission 2 with the real movement, aim and weapons.
// node build.cjs --out=Checks/Ridge.html --qa && node ridge-play-qa.cjs [--stealth]
const assert=require('node:assert/strict'),fs=require('fs')
// --steady shoots like a marksman. The default aims and reacts like a person.
const steady=process.argv.includes('--steady')
require('./ridge-qa.cjs')(async({p,q,until,start,frames,snap,report})=>{
 const before=await q("({walls:compound.length,structures:structures.length,solids:solids.length})")
 await start()
 await q("state='paused';0")
 await q(`window.bot=(()=>{
  const dt=1/60,log=[];let path=[],goal=null,age=0,best=0,hold=0
  const run=f=>{state='play';try{return f()}finally{if(state==='play')state='paused'}}
  const face=v=>{const c=camera.position;yaw=Math.atan2(c.x-v.x,c.z-v.z);pitch=clamp(Math.atan2(v.y-c.y,Math.hypot(v.x-c.x,v.z-c.z)),-1.5,1.5)}
  function walk(x,z,run){
   const a=player.root.position
   if(!goal||Math.hypot(goal.x-x,goal.z-z)>1||age++>90||!path.length){goal={x,z};age=0;path=TrailNavigation.path(a,new V(x,0,z))}
   while(path.length&&Math.hypot(path[0].x-a.x,path[0].z-a.z)<.5)path.shift()
   const n=path[0];if(!n||Math.hypot(a.x-x,a.z-z)<.6){keys.delete('KeyW');return true}
   yaw=Math.atan2(a.x-n.x,a.z-n.z);pitch=0;keys.add('KeyW');run?keys.add('ShiftLeft'):keys.delete('ShiftLeft');return false
  }
  // Shoot what can be seen, at a human pace.
  function fight(range=60){
   keys.delete('KeyW')
   const from=camera.position,see=Ridge.foes().filter(a=>dist(a,player)<range&&a.root.visible&&(a.ridge.low||0)<.6&&obstacle(from.clone(),eye(a).sub(from).normalize(),from.distanceTo(eye(a)))>from.distanceTo(eye(a))-.5).sort((a,b)=>dist(a,player)-dist(b,player))
   if(reload||!ammo){shoot=false;if(!reload)refill();hold=0;return see.length}
   const t=see[0];if(!t){shoot=false;hold=0;return 0}
   const v=t.chest.getWorldPosition(new V());const miss=(t.ridge.kind==='sniper'?.3:1)*(${steady?.35:.62})*(${steady}?1:.6+dist(t,player)*.045);v.x+=(Math.random()-.5)*miss;v.z+=(Math.random()-.5)*miss;v.y+=(Math.random()-.5)*miss*.7;face(v)
   shoot=(hold+=dt)>${steady?.45:1.1}&&Math.sin(elapsed*9)>-.2;return see.length
  }
  function step(n,brain){return run(()=>{for(let i=0;i<n&&state==='play';i++){brain?.();now+=dt;if(TheatreWorld.active)TheatreWorld.frame(dt);tick(dt);Campaign.frame(dt);if(i%12===0)openForest();if(Campaign.current?.done)break}return 0})}
  return {walk,fight,step,log,face,run}
 })();0`)
 const info=()=>q("(()=>{const s=Campaign.current,v=player.root.position;return {step:s.step?.id,cinema:s.cinema,done:s.done,hp:Math.round(player.hp),at:[+(v.x-230).toFixed(1),+v.y.toFixed(1),+v.z.toFixed(1)],foes:Ridge.foes().length,counter:s.counter,objective:s.objective,spotted:s.stats.spotted||0,kills,caption:s.caption?.text,mates:Ridge.cast().map(a=>a.root.visible?[+(a.root.position.x-230).toFixed(1),+a.root.position.y.toFixed(1),+a.root.position.z.toFixed(1)].join():'-').join(' | ')}})()")
 const act=async(name,brain,seconds,done)=>{let t=0;while(t<seconds){await q(`bot.step(60,()=>{${brain}})`);t++;const r=await info();if(r.hp<=0)return {...r,seconds:t,failed:name+' died'};if(done(r))return {...r,seconds:t};if(t%20===0)console.log(name,t,JSON.stringify(r),await q('JSON.stringify({keys:[...keys],shoot,reload,ammo,stance,yaw,vel:player.vel.length(),trav:!!traversal,roll:!!rolling,take:!!takedown,rest:!!restingAt,collapse:!!collapse,path:TrailNavigation.path(player.root.position,new V(230,0,12)).slice(0,4).map(v=>[v.x-230,v.z]),fire:fireWait,melee:!!meleeFX,breach:!!breachPlay,bear:!!bearGrip})'))}return {...await info(),seconds:t,failed:name+' timed out'}}
 const ok=r=>{console.log(JSON.stringify(r));assert(!r.failed,r.failed+' '+JSON.stringify(r));return r}
 const fightOn="if(Campaign.current.cinema)return;const b=Ridge.debug.bombs.find(b=>b.p.distanceTo(player.root.position)<6.5);if(b){shoot=false;const p=player.root.position,v=p.clone().sub(b.p).setY(0).normalize();bot.walk(p.x+v.x*5,p.z+v.z*5,true);return}if(!bot.fight(46))bot.walk(230+2*Math.sin(elapsed*.2),-73.4,false)"
 // --fights repeats only the two big battles, where most of the randomness is.
 if(process.argv.includes('--fights')){
  await q("state='play';Campaign.skipNow();Campaign.current.flags.camp=Campaign.current.flags.elias=true;state='paused';0")
  for(let k=0;k<3;k++)for(const [id,next] of [['r-hold','r-assault'],['r-assault','r-dawn']]){
   await q(`state='play';for(const a of Ridge.foes())a.hp=0;player.hp=100;ammo=30;Campaign.enter(Ridge.debug.ids.indexOf('${id}'));place(player,230,-73.4);state='paused';0`)
   const r=await act(id,fightOn,300,r=>r.step===next);console.log('FIGHT',id,r.failed||'won','in',r.seconds,'s, hp',r.hp);report[id+k]=r
   if(r.hp<=0)await q("Campaign.action('checkpoint');state='paused';0")
  }
  const all=Object.values(report);assert(!all.some(r=>/timed out/.test(r.failed)),'a fight never ended')
  assert(all.filter(r=>r.failed).length<=1,'the station is too hard to hold');return
 }
 // The opening plays to its end by itself.
 report.arrive=ok(await act('arrive','',40,r=>!r.cinema&&r.step==='r-camp'))
 assert.equal(report.arrive.foes,10)
 report.camp=ok(await act('camp',"if(Campaign.current.cinema)return;const w=Ridge.foes().sort((a,b)=>dist(a,player)-dist(b,player))[0];if(!(Campaign.current.flags.camp&&bot.fight(34))){if(!Campaign.current.flags.camp||!w)bot.walk(231.5,97,false);else bot.walk(w.root.position.x,w.root.position.z,false)}",260,r=>r.step==='r-climb'))
 assert.equal(report.camp.foes,2)
 report.climb=ok(await act('climb',"const n=Ridge.foes().filter(a=>dist(a,player)<26).length;if(!(n&&bot.fight(30)))bot.walk(230,12,false)",200,r=>r.step==='r-bridge'))
 report.bridge=ok(await act('bridge',"if(Campaign.current.cinema)return;if(Ridge.foes().some(a=>a.ridge.alert)&&bot.fight(22));else bot.walk(230,-4,false)",150,r=>r.step==='r-ravine'))
 // A second has passed by now, so a man may already be down or have given up. All seven must have been there.
 const river=await q("actors.slice(1,8).map(a=>({hp:Math.round(a.hp),gave:!!a.condition?.yielded,alert:!!a.ridge?.alert,here:!!a.ridge,x:+(a.root.position.x-230).toFixed(1)}))")
 console.log('river soldiers',JSON.stringify(river));assert(river.every(a=>a.here&&(a.hp>0||a.alert)),'a river soldier never arrived')
 assert.equal(river.filter(a=>a.hp>0&&!a.gave).length,report.bridge.foes)
 // Down the river, then up the cliff with the real keys.
 report.river=ok(await act('river',"if(Ladders.on){keys.add('KeyW');return}const l=Ladders.list.find(l=>l.len>10);if(bot.fight(34))return;if(bot.walk(l.foot.x,l.foot.z,false)||Math.hypot(player.root.position.x-l.foot.x,player.root.position.z-l.foot.z)<.9){yaw=Math.atan2(-l.heading.x,-l.heading.z);Campaign.input('KeyE',false)}",260,r=>r.step==='r-lamp'))
 assert(report.river.at[1]>18.5,'not on top of the cliff')
 report.lamp=ok(await act('lamp',"const s=Campaign.current,l=Ladders.list.find(l=>l.len<7&&l.foot.z>-20);if(s.flags.light){keys.delete('KeyW');if(!bot.fight(60)){const f=Ridge.foes()[0];if(f)bot.face(eye(f))}return}if(player.root.position.y>l.step.y-.2&&!Ladders.on){keys.delete('KeyW');if(!bot.fight(6)){Campaign.input('KeyE',false)}return}if(Ladders.on){keys.add('KeyW');return}if(Ridge.foes().length&&dist(player,Ridge.foes()[0])<14&&bot.fight(14))return;if(bot.walk(l.foot.x,l.foot.z,false)||Math.hypot(player.root.position.x-l.foot.x,player.root.position.z-l.foot.z)<.9){yaw=Math.atan2(-l.heading.x,-l.heading.z);Campaign.input('KeyE',false)}",260,r=>r.step==='r-duel'))
 assert.equal(report.lamp.foes,3)
 // Back down the same way.
 await act('down',"const l=Ladders.list.find(l=>l.len<7&&l.foot.z>-20);if(Ladders.on)keys.add('KeyS');else if(player.root.position.y>l.step.y-.2)Campaign.input('KeyE',false)",20,r=>r.at[1]<21.5);await q("keys.clear();0")
 await q("chooseVariant(3);0")
 report.duel=ok(await act('duel',"const p=player.root.position;if(!bot.ready){if(bot.walk(228.3,-26.9,true))bot.ready=true}else{const danger=Ridge.foes().some(a=>a.ridge.phase==='aim'&&a.ridge.left<.9);crouchLatch=danger;danger?(shoot=false):bot.fight(70)}",200,r=>r.step==='r-station'))
 await q("chooseVariant(0);crouchLatch=false;0")
 report.walk=ok(await act('station',"bot.walk(230,-79.4,false)",90,r=>Math.hypot(r.at[0],r.at[2]+79.4)<1.4))
 await q("bot.run(()=>Campaign.input('KeyE',false));0")
 const door=await info();assert.equal(door.cinema,'ridge-door')
 report.door=ok(await act('door','',45,r=>!r.cinema&&r.step==='r-hold'))
 report.hold=ok(await act('hold',fightOn,330,r=>r.step==='r-assault'))
 report.assault=ok(await act('assault',"window.sawBoss||=!!Campaign.current.flags.boss;"+fightOn,420,r=>r.step==='r-dawn'))
 assert(await q("window.sawBoss"),'the Major never came')
 assert(report.assault.kills>0)
 report.talk=ok(await act('talk',"bot.walk(230,-74.5,false)",40,r=>Math.hypot(r.at[0],r.at[2]+74.5)<2))
 await q("bot.run(()=>Campaign.input('KeyE',false));0")
 report.dawn=ok(await act('dawn','',60,r=>r.done))
 report.end=await q("({title:$('bfHeading').textContent,detail:$('bfDetail').textContent,stats:$('bfMetrics').textContent,hidden:$('briefMenu').hidden})")
 assert(!report.end.hidden);console.log(report.end)
 await frames(6);await snap('end')
 // Leaving puts the old world back.
 await q("Campaign.exit();0")
 const after=await q("({walls:compound.length,structures:structures.length,solids:solids.length,land:!!ridgeLand,ridge:Ridge.active,hill:ground(230,-79)})")
 report.cleanup={before,after};console.log(JSON.stringify(report.cleanup))
 assert.equal(after.land,false);assert.equal(after.walls,before.walls);assert.equal(after.structures,before.structures)
 fs.writeFileSync('Checks/ridge-play.json',JSON.stringify(report,null,1))
}).then(e=>{console.log(e.length?'ERRORS '+[...new Set(e)].slice(0,5).join('\n'):'PASSED');if(e.length)process.exitCode=1}).catch(e=>{console.error('FAILED',e.message.slice(0,900));process.exitCode=1})
