// Every gun, from empty and part full: over a whole reload no hand, magazine
// or gun jumps between frames, and everything ends where it began.
// node reload-smooth-qa.cjs <build.html>
const {openArena}=require('./arena-harness.cjs')
const [,,file='Checks/Reload.html']=process.argv
;(async()=>{
 const {browser,all,errors}=await openArena({file,names:['Juniper'],width:640,height:360})
 const c=all[0],bad=[];let worst=[0,'']
 await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",60000)
 const n=await c.q('gunCards.length')
 for(let i=0;i<n;i++)for(const left of [0,1]){
  await c.q(`sanitize();Arsenal.give(${i},true);weapon=2;unarmed=false;propIndex=${i};compactActive=${i}!==0;ammo=${left};swap=reload=0;0`)
  if(left&&await c.q(`propCapacity[${i}]`)<2)continue
  await c.p.waitForTimeout(40)
  const r=await c.j(`(()=>{refill();const g=ReloadWorks.gunFor(${i}),N=400,out=[];let was=null,first=null,last=null
   for(let k=0;k<=N;k++){const x=ReloadWorks.choreo(g,k/N),now={gun:x.pos.clone(),left:x.left.p.clone(),right:x.right.p.clone(),mag:x.mag&&x.magShow?x.mag.at.clone():null,turn:x.left.q.clone(),rot:x.rot.clone()}
    for(const p of ['gun','left','right'])if(!Number.isFinite(now[p].x+now[p].y+now[p].z))out.push([p+' NaN',k/N,9])
    if(was){for(const p of ['gun','left','right','mag'])if(now[p]&&was[p])out.push([p,k/N,now[p].distanceTo(was[p])]);out.push(['wrist',k/N,now.turn.angleTo(was.turn)*.1]);out.push(['tilt',k/N,now.rot.distanceTo(was.rot)*.2])}
    was=now;first??=now;last=now}
   const g0=last.gun.length()+last.left.distanceTo(g.restL.p)+last.right.distanceTo(g.restR.p);reload=0;ammo=propCapacity[${i}]
   return {top:out.sort((a,b)=>b[2]-a[2]).slice(0,2),end:g0,start:first.left.distanceTo(g.restL.p)+first.gun.length(),s:g.style}})()`)
  const [p,t,d]=r.top[0];if(d>worst[0])worst=[d,`gun ${i} ${p} at ${t}`]
  if(d>.03)bad.push(`${i} ${r.s} ${left?'part full':'empty'}: ${p} jumps ${(d*100).toFixed(1)} cm at ${t}`)
  if(r.end>.012||r.start>.012)bad.push(`${i} ${r.s} ${left?'part full':'empty'}: does not start and end at rest ${r.start.toFixed(3)} ${r.end.toFixed(3)}`)
 }
 bad.push(...errors.slice(0,4))
 console.log('guns',n,'largest step',(worst[0]*100).toFixed(1)+' cm',worst[1]);console.log(bad.length?'PROBLEMS\n'+bad.join('\n'):'every reload is smooth')
 process.exit(bad.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
