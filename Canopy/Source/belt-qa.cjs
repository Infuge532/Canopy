// Belt gun: every shot pulls the belt up one link, a fresh round rises from
// the box, the tail end runs out near empty, and nothing throws.
// node belt-qa.cjs <build.html> [shotsDir]
const {openArena}=require('./arena-harness.cjs')
const [,,file='Checks/Belt.html',dir='']=process.argv
;(async()=>{
 const {browser,all,errors}=await openArena({file,names:['Juniper'],width:1280,height:720})
 const bad=[]
 try{
  const c=all[0];await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  await c.q("Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});sanitize();prefs.immortal=true;0");await c.p.waitForTimeout(1000)
  await c.q(`sanitize();Arsenal.give(8,true);weapon=2;unarmed=false;if(propIndex!==8){propStock[propIndex]=ammo;propIndex=8;compactActive=true}ammo=propCapacity[8];swap=reload=0;0`);await c.p.waitForTimeout(400)
  const look=()=>c.j(`(()=>{const g=ReloadWorks.gunFor(8),e=g.link.a.instanceMatrix.array;const t=g.tracer.instanceMatrix.array;return {n:g.link.a.count,tracers:g.tracer.count,feed:g.feed,slap:g.slap,top:[e[12],e[13]],tracer:[t[12],t[13]]}})()`)
  const full=await look();console.log('full belt',full)
  if(full.n!==13)bad.push('full belt shows '+full.n+' rounds')
  if(dir)await c.p.screenshot({path:dir+'/belt-full.png'})
  // One shot: the belt is mid-climb right after.
  await c.q('fireWait=0;shoot=true;attack();shoot=false;0');await c.p.waitForTimeout(16)
  const mid=await look();console.log('after shot',mid)
  if(!(mid.feed>0||mid.slap>.1))bad.push('belt did not move on a shot')
  if(dir)await c.p.screenshot({path:dir+'/belt-mid.png'})
  await c.p.waitForTimeout(400)
  const settled=await look();console.log('settled',settled)
  if(settled.feed!==0)bad.push('belt never settled: '+settled.feed)
  if(Math.hypot(settled.top[0]-full.top[0],settled.top[1]-full.top[1])>1e-5)bad.push('settled belt is not back in its rest spot')
  // With a full belt the tracers mark the rounds: after a shot they are one link further up.
  if(!(full.tracers>=3))bad.push('full belt has '+full.tracers+' tracers')
  if(Math.hypot(settled.tracer[0]-full.tracer[0],settled.tracer[1]-full.tracer[1])<.004)bad.push('tracers did not move up with a full belt')
  if(dir){for(let k=0;k<4;k++){await c.q('fireWait=0;shoot=true;attack();shoot=false;0');await c.p.waitForTimeout(220);await c.p.screenshot({path:dir+'/belt-step'+k+'.png',clip:{x:640,y:380,width:360,height:240}})}await c.q('ammo=100;0')}
  // Hold the trigger for a burst.
  for(let k=0;k<12;k++){await c.q('fireWait=0;shoot=true;attack();shoot=false;0');await c.p.waitForTimeout(60)}
  const burst=await look();console.log('burst',burst,'ammo',await c.q('ammo'))
  if(dir)await c.p.screenshot({path:dir+'/belt-burst.png'})
  // Near empty the tail end shows.
  for(const k of [5,1,0]){await c.q(`ammo=${k};0`);await c.p.waitForTimeout(400);const s=await look();console.log('ammo',k,'rounds',s.n);if(s.n!==k)bad.push(`${k} left shows ${s.n}`)}
  if(dir){await c.q('ammo=5;0');await c.p.waitForTimeout(300);await c.p.screenshot({path:dir+'/belt-five.png'})}
  if(errors.length)bad.push(...errors.slice(0,5))
  console.log(bad.length?'PROBLEMS\n'+bad.join('\n'):'belt feeds')
  if(bad.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
