// Offline unit tests independent of the renderer and network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dest=path.resolve(__dirname,'../../evidence/6/jobs');fs.mkdirSync(dest,{recursive:true})
const DATA={squadJobs:require('../../data/squadJobs.json'),prisoners:require('../../data/characters/prisoners.json')}
const mission={dialogue:require('../../data/missions/01-bamboo/dialogue.json'),steps:require('../../data/missions/01-bamboo/steps.json')}
let hook=null,plays=0,voiceBusy=false
const Campaign={register:m=>hook=m},Lines={busy:()=>voiceBusy,play:()=>plays++}
const moduleCode=fs.readFileSync(path.join(__dirname,'src/jobs.js'),'utf8')
const J=Function('DATA','$','Campaign','Lines','ditches','cutX',moduleCode+';return MissionJobs')(DATA,()=>({style:{}}),Campaign,Lines,[{x:-26}],(t,z)=>t.x+1.15*Math.sin((z+t.x)*.31)+.35*Math.sin(.67*z))
let tested=0
for(let n=1;n<=10;n++){
 const members=require('../../data/squad.json').callsigns.slice(0,n).map((sign,id)=>({id,sign}))
 for(const step of mission.steps){
  const men=[]
  for(const member of members){
   const s={mission,members,call:member.sign,step,stageTime:1}
   const a=J.assignment(s),line=J.objective(s),route=J.routes(s)
   assert.equal(a.sign,member.sign);assert.ok(line.includes(step.objective)&&a.text)
   if(step.chapter===4){assert.equal(route.length,Math.min(n,3));assert.ok(route[a.job].selected);assert.ok(route.every(r=>r.points.length>2))}
   if(step.chapter>1)assert.ok(J.orders(s)?.id)
   const prev=plays
   voiceBusy=true;hook.tick(s);voiceBusy=false;s.cinema=true;hook.tick(s)
   assert.equal(prev,plays)
   s.cinema=false;hook.tick(s);hook.tick(s)
   if(step.chapter>1&&!['letter','orders','board'].includes(step.id))assert.equal(plays,prev+1)
   men.push(...a.prisoners);tested++
  }
  assert.equal(men.sort((a,b)=>a-b).join(),'0,1,2,3,4,5,6,7,8,9')
 }
}
const report={tested,orders:plays,passed:true}
fs.writeFileSync(path.join(dest,'matrix.json'),JSON.stringify(report,null,2))
console.log(report)
