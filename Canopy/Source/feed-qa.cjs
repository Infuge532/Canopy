// Every gun whose rounds you can see: a shot at full ammo moves them (the
// stack pushes up, the drum turns, the belt climbs), they settle back to the
// rest pose, the machine guns show tracers, and nothing throws.
// node feed-qa.cjs <build.html> [shotsDir]
const {openArena}=require('./arena-harness.cjs')
const [,,file='Checks/Feed.html',dir='']=process.argv
;(async()=>{
 const {browser,all,errors}=await openArena({file,names:['Juniper'],width:1280,height:720})
 const bad=[]
 try{
  const c=all[0];await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  await c.q("Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});sanitize();prefs.immortal=true;0");await c.p.waitForTimeout(1000)
  const n=await c.q('gunCards.length');let moved=0
  for(let i=0;i<n;i++){
   await c.q(`sanitize();Arsenal.give(${i},true);weapon=2;unarmed=false;if(propIndex!==${i}){propStock[propIndex]=ammo;propIndex=${i};compactActive=${i}!==0}ammo=propCapacity[${i}];swap=reload=0;0`);await c.p.waitForTimeout(250)
   const g=await c.j(`(()=>{const g=ReloadWorks.gunFor(${i});return g?{rounds:!!(g.rounds&&g.slots),belt:!!g.link,tracer:g.tracer?g.tracer.count:-1,clear:g.rounds?g.rounds.a.count:0}:null})()`)
   if(!g||!(g.rounds||g.belt))continue
   // Watch every frame for the next half second, then shoot once.
   await c.q(`(()=>{const g=ReloadWorks.gunFor(${i}),R=g.link||g.rounds,key=()=>Array.from(R.a.instanceMatrix.array.slice(0,16*Math.max(1,R.a.count))).map(v=>v.toFixed(5)).join()
    const rest=key(),w=window.__feed={peak:0,changed:false,k:0,done:false};fireWait=0;shoot=true;attack();shoot=false
    const tick=()=>{w.peak=Math.max(w.peak,g.sf||0,g.feed||0);if(key()!==rest)w.changed=true;if(++w.k<30)requestAnimationFrame(tick);else{w.back=key()===rest||!(g.sf>0||g.feed>0);w.done=true}}
    requestAnimationFrame(tick)})(),0`)
   await c.until('window.__feed.done',10000)
   const seen=await c.j('window.__feed')
   const ammo=await c.q('ammo'),cap=await c.q(`propCapacity[${i}]`)
   const line=`${String(i).padStart(2)} ${g.belt?'belt':'stack'} rounds ${g.clear}${g.tracer>=0?' tracers '+g.tracer:''} moved ${seen.changed} peak ${seen.peak.toFixed(2)}`
   console.log(line)
   if(ammo!==cap-1){console.log('   (shot did not fire, ammo '+ammo+')');continue}
   if(!seen.changed)bad.push(i+' rounds did not move on a shot')
   if(!seen.back)bad.push(i+' rounds did not settle')
   if([8,28,42,46].includes(i)&&!(g.tracer>0))bad.push(i+' machine gun has no tracers')
   moved++
   if(dir&&[8,28,42,46,0,24].includes(i))await c.p.screenshot({path:`${dir}/feed-${i}.png`,clip:{x:560,y:330,width:520,height:390}})
  }
  console.log('guns checked',moved)
  if(moved<20)bad.push('only '+moved+' guns fired')
  if(errors.length)bad.push(...errors.slice(0,5))
  console.log(bad.length?'PROBLEMS\n'+bad.join('\n'):'every visible round feeds')
  if(bad.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
