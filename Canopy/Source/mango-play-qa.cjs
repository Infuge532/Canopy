// A scripted player finishes Mission 3 with the real movement, aim and weapons.
// node build.cjs --out=Checks/Mango.html --qa && node mango-play-qa.cjs [--from=m-hall] [--to=m-walk]
// Two halves can run side by side: --to=m-press and --from=m-walk.
const assert=require('node:assert/strict'),fs=require('fs')
const opt=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]
const ids=['m-watch','m-market','m-shop','m-quiet','m-hall','m-houses','m-press','m-walk','m-wire','m-square','m-night'],from=ids.indexOf(opt('from')||'m-watch'),to=ids.indexOf(opt('to')||'m-night')
require('./mango-qa.cjs')(async({p,q,start,frames,snap,report})=>{
 const count="({walls:compound.length,structures:structures.length,solids:solids.length})",before=await q(count)
 await start();await q("state='paused';0")
 await q(`window.bot=(()=>{
  const dt=1/60;let path=[],goal=null,age=0,hold=0
  const run=f=>{state='play';try{return f()}finally{if(state==='play')state='paused'}}
  const face=v=>{const c=camera.position;yaw=Math.atan2(c.x-v.x,c.z-v.z);pitch=clamp(Math.atan2(v.y-c.y,Math.hypot(v.x-c.x,v.z-c.z)),-1.5,1.5)}
  function walk(u,v,run){
   const x=u-150,z=v+98,a=player.root.position
   if(!goal||Math.hypot(goal.x-x,goal.z-z)>1||age++>90||!path.length){goal={x,z};age=0;path=TrailNavigation.path(a,new V(x,0,z))}
   while(path.length&&Math.hypot(path[0].x-a.x,path[0].z-a.z)<.5)path.shift()
   const n=path[0];if(!n||Math.hypot(a.x-x,a.z-z)<.7){keys.delete('KeyW');return true}
   yaw=Math.atan2(a.x-n.x,a.z-n.z);pitch=0;keys.add('KeyW');run?keys.add('ShiftLeft'):keys.delete('ShiftLeft');return false
  }
  const clear=a=>obstacle(camera.position.clone(),eye(a).sub(camera.position).normalize(),camera.position.distanceTo(eye(a)))>camera.position.distanceTo(eye(a))-.5
  function fight(range=60){
   keys.delete('KeyW')
   const see=Mango.foes().filter(a=>dist(a,player)<range&&a.root.visible&&!(a.ridge.hop>0)&&clear(a)).sort((a,b)=>dist(a,player)-dist(b,player))
   if(reload||!ammo){shoot=false;if(!reload)refill();hold=0;return see.length}
   const t=see[0];if(!t){shoot=false;hold=0;return 0}
   const v=t.chest.getWorldPosition(new V()),miss=.62*(.6+dist(t,player)*.045);v.x+=(Math.random()-.5)*miss;v.z+=(Math.random()-.5)*miss;v.y+=(Math.random()-.5)*miss*.7;face(v)
   shoot=(hold+=dt)>.8&&Math.sin(elapsed*9)>-.2;return see.length
  }
  function hunt(range=60,near=null){
   if(fight(range))return
   const f=Mango.foes().sort((a,b)=>dist(a,player)-dist(b,player))[0];if(f&&!(near&&dist(f,player)>near))walk(f.root.position.x+150,f.root.position.z-98,false);return !f
  }
  const use=()=>Campaign.input('KeyE',false)
  function step(n,brain){return run(()=>{for(let i=0;i<n&&state==='play';i++){brain?.();now+=dt;if(TheatreWorld.active)TheatreWorld.frame(dt);tick(dt);Campaign.frame(dt);if(i%12===0)openForest();if(Campaign.current?.done)break}return 0})}
  return {walk,fight,hunt,step,face,run,use}
 })();0`)
 const info=()=>q("(()=>{const s=Campaign.current,v=player.root.position;return {step:s.step?.id,cinema:s.cinema,done:s.done,hp:Math.round(player.hp),at:[+(v.x+150).toFixed(1),+v.y.toFixed(1),+(v.z-98).toFixed(1)],foes:Mango.foes().length,counter:s.counter,objective:s.objective,hint:s.hint,spotted:s.stats.spotted||0,kills,t:Math.round(s.stageTime)}})()")
 const act=async(name,brain,seconds,done)=>{let t=0;while(t<seconds){await q(`bot.step(60,()=>{${brain}})`);t++;const r=await info();if(r.hp<=0)return {...r,seconds:t,failed:name+' died'};if(done(r))return {...r,seconds:t};if(t%20===0)console.log(name,t,JSON.stringify(r))}return {...await info(),seconds:t,failed:name+' timed out'}}
 const ok=(id,r)=>{console.log(id,JSON.stringify(r));report[id]=r;assert(!r.failed,r.failed);return r}
 const S="const s=Campaign.current,f=s.flags;if(s.cinema)return;",G="const b=Ridge.kit.bombs.find(b=>b.p.distanceTo(player.root.position)<6.5);if(b){shoot=false;const p=player.root.position,v=p.clone().sub(b.p).setY(0).normalize();bot.walk(p.x+150+v.x*5,p.z-98+v.z*5,true);return}"
 const plays={
  'm-watch':[S+"if(Mango.foes().some(a=>a.ridge.alert)){bot.hunt(40);return}crouchLatch=true;if(player.root.position.x<-186&&!window.north){if(bot.walk(-46,-12))window.north=1;return}if(bot.walk(-25,-17.2)){crouchLatch=false;bot.use()}",140],
  'm-market':[S+"crouchLatch=false;const l=[[-13.8,-4.4],[5.2,4.9],[14.7,-3.8]],i=[0,1,2].find(i=>!((f.talked||0)&1<<i));if(i!==undefined&&bot.walk(...l[i])&&!Lines.busy(s))bot.use();window.heat=Math.max(window.heat||0,Mango.debug.heat)",150],
  'm-shop':[S+"if(bot.walk(-19.1,-3.1))bot.use()",60],
  'm-quiet':[S+"bot.hunt(30)",200],'m-hall':[S+"bot.hunt(30)",150],
  'm-houses':[S+"if(!bot.hunt(30)&&Mango.foes().length)return;const h=[[-9.5,13.6],[10.5,14.2]],i=[0,1].find(i=>!((f.freed||0)&1<<i));if(i!==undefined&&bot.walk(...h[i]))bot.use()",220],
  'm-press':[S+"if(Mango.foes().length){bot.hunt(30);return}if(f.fuse){bot.walk(2,-6,true);return}if(bot.walk(16.3,-.5))bot.use()",200],
  'm-walk':[S+G+"if(bot.fight(34))return;const m=[...Mango.debug.folk.values()].filter(a=>a.walk!==undefined&&!a.gone);if(m.length){const v=m[0].r.root.position;bot.walk(Math.max(-52,v.x+150-3),v.z-98)}else bot.hunt(40)",330],
  'm-wire':[S+"const i=[0,1,2].find(i=>!((f.wired||0)&1<<i));if(i===undefined)bot.walk(-1.5,-5.3);else if(bot.walk(...Mango.debug.CHARGES[i]))bot.use()",150],
  'm-square':[S+G+"window.boss||=!!f.boss;window.late||=!!f.late;if(f.ripe&&!f.plunged&&!f.late){if(bot.walk(-1.5,-5.3,true)||Math.hypot(player.root.position.x+151.5,player.root.position.z-92.7)<2.2)bot.use();return}if(bot.fight(46))return;if(Math.hypot(player.root.position.x+152.5,player.root.position.z-93.3)>1.4)bot.walk(-2.5,-4.7);else if(Mango.foes().length&&Mango.foes().length<4)bot.hunt(50)",420],
  'm-night':[S+"if(bot.walk(.4,1.6))bot.use()",70]
 }
 const scene=async name=>ok(name,await act(name,'',60,r=>!r.cinema))
 if(!from)await scene('arrive')
 else{await q(`bot.run(()=>{Campaign.skipNow();Campaign.enter(${from});place(player,Campaign.current.step.x,Campaign.current.step.z)});0`)
  if(ids[from]==='m-walk')await q("place(player,-161,93);0")}
 for(let i=from;i<=to;i++){
  const id=ids[i],[brain,limit]=plays[id];let r
  // A person would try again from the checkpoint. More than twice is too hard.
  for(let go=0;go<3;go++){
   r=await act(id,brain,limit,r=>r.step!==id||r.cinema);if(!/died/.test(r.failed||''))break
   console.log('DIED in',id,JSON.stringify(r));report.deaths=(report.deaths||0)+1;await q("bot.run(()=>Campaign.action('checkpoint'));keys.clear();shoot=false;0")
  }
  await q("keys.clear();shoot=false;0");ok(id,r)
  if(r.cinema)await scene(r.cinema)
 }
 if(to===10){const end=await q("({done:Campaign.current.done,title:$('bfHeading').textContent,detail:$('bfDetail').textContent,stats:$('bfMetrics').textContent,hidden:$('briefMenu').hidden})");console.log(JSON.stringify(end));assert(end.done&&!end.hidden);await frames(6);await snap('end'+from)}
 console.log(JSON.stringify(await q("({heat:window.heat,boss:window.boss,late:window.late,kills})")))
 await q("Campaign.exit();0");const after=await q(count.replace('({','({land:!!ridgeLand,mango:Mango.active,'))
 console.log(JSON.stringify({before,after}));assert.equal(after.land,false);assert.equal(after.walls,before.walls);assert.equal(after.structures,before.structures)
 fs.writeFileSync('Checks/mango-play-'+from+'.json',JSON.stringify(report,null,1))
}).then(e=>{console.log(e.length?'ERRORS '+[...new Set(e)].slice(0,5).join('\n'):'PASSED');if(e.length)process.exitCode=1}).catch(e=>{console.error('FAILED',e.message.slice(0,900));process.exitCode=1})
