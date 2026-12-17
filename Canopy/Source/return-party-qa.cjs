// Build with node build.cjs --qa --out=Checks/Return8.html
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const dest=path.resolve('../../evidence/8/party');fs.mkdirSync(dest,{recursive:true})
require('./mission-qa.cjs')(async({p,q})=>{
 await p.click('#chooseJapan');await p.click('#missionList button:enabled');await p.click('#missionSingle')
 await p.waitForFunction(()=>window.inspectWorld('Campaign.active'))
 if(await q('Campaign.cinematic'))await q("Campaign.input('Space',false)")
 const report=await q(`(()=>{
  state='paused';prefs.immortal=true
  const s=Campaign.current
  player.root.position.set(-17,stairY(-17,-.48),-.48)
  Campaign.enter(11);Campaign.enter(12)
  const group=ReturnParty.actors()
  const locate=()=>group.map(a=>a.root.position.clone())
  const dt=1/15,tick=()=>{elapsed+=dt;ReturnParty.tick(s,dt)}
  const initial=locate()
  const danger=StoryEncounter.living()[0]
  if(danger){danger.flare=.1;tick();danger.flare=0}
  const crouch=Math.max(...group.map(a=>a.lowPose||0))
  StoryEncounter.retire()
  function travel(x,z){
   const p=player.root.position,r=TrailNavigation.path(p,{x,z})
   for(const point of r){
    const delta=point.clone().sub(p),steps=Math.ceil(delta.length()/.235)
    player.vel.copy(delta).normalize().multiplyScalar(3.1)
    for(let j=0;j<steps;j++){p.addScaledVector(delta,1/steps);tick()}
   }
   player.vel.setScalar(0)
   for(let j=0;j<90;j++)tick()
   return {length:r.length,points:locate(),leader:p.clone()}
  }
  const first=travel(-17,14)
  Campaign.save()
  group[0].root.position.x+=5
  Campaign.action('checkpoint');state='paused'
  const loaded=locate(),error=Math.max(...loaded.map((point,i)=>point.distanceTo(first.points[i])))
  Campaign.enter(13);StoryEncounter.retire()
  const home=travel(-70,51)
  Campaign.enter(15);StoryEncounter.retire()
  for(let j=0;j<210;j++)tick()
  const end=locate(),assembly=end.map(p=>Math.hypot(p.x+66,p.z-53))
  ReturnParty.freeze(group[0]);for(let j=0;j<6;j++)tick()
  const freezeError=group[0].root.position.distanceTo(end[0])
  return {initial,crouch,first,error,home,end,assembly,freezeError,names:group.map(a=>a.pacific.profile.name)}
 })()`)
 fs.writeFileSync(path.join(dest,'result.json'),JSON.stringify(report,null,2))
 console.log(report.names,report.first.length,report.error,report.home.length,report.assembly,report.crouch)
 assert.equal(report.names.length,10)
 assert.equal(report.names[0],'Hayes')
 assert.ok(report.first.length&&report.home.length)
 assert.ok(report.error<.01&&report.freezeError===0)
 assert.ok(report.crouch>.1)
 assert.ok(report.assembly.every(d=>d<7))
 report.passed=true
 fs.writeFileSync(path.join(dest,'result.json'),JSON.stringify(report,null,2))
},{build:'Return8',evidence:'Return8',timeout:240000,actionTimeout:90000}).catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1})
