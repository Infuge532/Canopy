const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dest=path.resolve('../../evidence/6/jobs');fs.mkdirSync(dest,{recursive:true})
const report={}
require('./mission-qa.cjs')(async({p,q})=>{
 await p.click('#chooseJapan')
 await p.click('#missionList button:enabled')
 await p.click('#missionSingle')
 await p.waitForFunction(()=>window.inspectWorld('Campaign.active'))
 if(await q("Campaign.cinematic"))await q("Campaign.input('Space',false)")
 report.matrix=await q(`(()=>{
  const r=[],mission=Campaign.current.mission
  for(let n=1;n<=10;n++){
   const members=DATA.squad.callsigns.slice(0,n).map((sign,id)=>({id,sign}))
   let tested=0
   for(let step of mission.steps){
    let rows=[],men=[]
    for(const member of members){
     const s={mission,members,call:member.sign,step}
     const a=MissionJobs.assignment(s),line=MissionJobs.objective(s),route=MissionJobs.routes(s)
     if(a.sign!==member.sign||!line.includes(step.objective)||!a.text)throw Error('Objective '+step.id)
     if(step.chapter===4&&(route.length!==Math.min(n,3)||!route[a.job].selected))throw Error('Path '+n)
     if(step.chapter>1&&!MissionJobs.orders(s)?.id)throw Error('Orders')
     men.push(...a.prisoners);tested++
    }
    if(men.sort((a,b)=>a-b).join()!=='0,1,2,3,4,5,6,7,8,9')throw Error('Escort')
   }
   r.push({n,tested})
  }
  return r
 })()`)
 console.log(report.matrix)
 await q("Campaign.enter(7);player.root.position.copy(Campaign.current.point).add(new V(0,0,4));Campaign.current.members=DATA.squad.callsigns.slice(0,3).map((sign,id)=>({sign,id}));Campaign.current.call='Baker';state='play';prefs.immortal=true")
 const photo=async name=>{await p.waitForTimeout(500);await p.screenshot({path:path.join(dest,name+'.jpg'),quality:93,timeout:90000})}
 await photo('assignment')
 await p.keyboard.press('m')
 await p.waitForFunction(()=>window.inspectWorld("state==='survey'&&!surveyJob&&!!surveyTerrain"))
 await photo('paths')
 report.marker=await q("storyMap.task().name")
 assert.ok(report.marker)
 report.passed=true
 fs.writeFileSync(path.join(dest,'results.json'),JSON.stringify(report,null,2))
},{build:'Jobs6',evidence:'Jobs6',actionTimeout:60000}).catch(e=>{console.error(e.stack.slice(0,400));process.exitCode=1})
