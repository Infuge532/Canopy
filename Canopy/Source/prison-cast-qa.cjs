// Offline deterministic path checks, independent of camera, frame rate and the Three renderer.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const dest=path.resolve(__dirname,'../../evidence/7/prisoners')
const code=fs.readFileSync(path.join(__dirname,'src/prisonCast.js'),'utf8')
const {sample}=Function('clamp','mix',code+';return PrisonCast')((x,l=0,h=1)=>Math.max(l,Math.min(h,x)),(a,b,k)=>a+(b-a)*k)
const report={interval:0.01,duration:15,actors:10,samples:0,minimumSpacing:Infinity,doorCrossings:[],finish:[]}
for(let k=0;k<=1500;k++){
 const t=k*.01,spots=Array.from({length:10},(_,i)=>sample(i,t))
 for(const [i,p] of spots.entries()){
  const prev=sample(i,t-.01)
  assert.ok(Number.isFinite(p.x+p.z))
  assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<.014,'Unexpected discontinuity')
  if(prev.z< -3.48&&p.z>=-3.48)report.doorCrossings.push({actor:i,time:t,x:p.x})
  if(p.z>=-3.8&&p.z<=-2.55)assert.ok(Math.abs(p.x+17)<.18,'Outside door clearance')
  for(const other of spots.slice(0,i)){
   const d=Math.hypot(p.x-other.x,p.z-other.z)
   report.minimumSpacing=Math.min(report.minimumSpacing,d)
   assert.ok(d>.65,'Insufficient center spacing '+t)
  }
  if(k===1500){
   assert.ok(Math.abs(p.x+17)>.8&&p.z>=-2.15&&p.z<=-1.25)
   assert.deepEqual(p,sample(i,14.99))
   report.finish.push(p)
  }
  report.samples++
 }
}
assert.deepEqual(report.doorCrossings.map(q=>q.actor),Array.from({length:10},(_,i)=>i))
report.minimumSpacing=+report.minimumSpacing.toFixed(4)
report.passed=true
fs.mkdirSync(dest,{recursive:true})
fs.writeFileSync(path.join(dest,'spacing.json'),JSON.stringify(report,null,2))
console.log(report)
