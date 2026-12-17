const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
require('./mission-qa.cjs')(async({p,q,snap,out})=>{
 await q("Theatre.hide();StoryLobby.start('solo');state='play';prefs.immortal=true;Campaign.input('Space',false);state='paused'")
 const run=(code,n=0,show=false)=>q(`(()=>{
  const s=Campaign.current
  state='play';${code}
  for(let j=0;j<${n};j++){now+=.05;elapsed+=.05;Campaign.frame(.05)}
  if(${show}){if(!s.cinema&&!s.done){updatePlayer(0);hud();hands(.016)}
   animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();updateTrail();draw();fieldDisplay.frame()}
  state='paused'
  const chairs=ReturnParty.actors().map(a=>a.root.position.toArray())
  return {id:s.step.id,cinema:s.cinema,total:s.stats.boarded,done:s.done,positions:chairs,current:Boarding.active,label:s.counter}
 })()`)
 const trace=[]
 let a=await run(`Campaign.enter(11);s.stats.rescued=10;Campaign.enter(12);
  StoryEncounter.retire();player.root.position.copy(s.point);s.stageTime=1;Campaign.frame(.02);
  if(s.step.id!=='home')throw Error('not home')
  player.root.position.copy(s.point)
  for(let j=0;j<28;j++)openForest()
  const group=ReturnParty.actors()
  group.forEach((a,i)=>StoryCast.deploy(a,TrailNavigation.safe(-67+i%4,54+Math.floor(i/4)),0))
  s.stageTime=1;Campaign.frame(.02)
  yaw=-1.25;pitch=-.06;player.root.position.set(-72.3,6.4,53.3)
  `,16,true)
 assert.equal(a.id,'extract');await snap('defend')
 let climb=false,recovered=false
 for(let t=0;t<85&&a.id!=='board';t++){
  a=await run('',20)
  trace.push(a)
  if(!climb&&a.current.riser?.t>.8){
   await run('yaw=-1.08;pitch=-.033;',1,true);await snap('climb');climb=true
  }
  if(!recovered&&a.total===5){
   a=await run("showMenu('paused');Campaign.action('checkpoint');",1)
   assert.equal(a.total,5);recovered=true
  }
 }
 fs.writeFileSync(path.join(out,'boarding.json'),JSON.stringify(trace,null,1))
 console.log(a.label,a.current.lead,a.current.riser,climb,recovered)
 assert.equal(a.id,'board');assert.equal(a.total,10)
 assert.equal(new Set(a.positions.map(v=>v.join(','))).size,10)
 a=await run("player.root.position.copy(s.point);Campaign.input('KeyE',false);",1,true)
 assert.equal(a.cinema,'ending')
 for(const [id,t] of [['rollcall',3],['hayes',7],['roll',21],['takeoff',30],['cabin',39],['sun',45.75]]){
  await run('s.flightTime='+t,1,true);await snap(id)
 }
 a=await run('s.flightTime=49.99;',1,true)
 assert(a.done);await snap('statistics')
 console.log('passed')
},{timeout:280000})
