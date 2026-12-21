// Every gun: the rounds you can see match the count, a real-time reload from
// empty fills it, the magazine ends up back in the gun, and nothing throws.
// node reload-qa.cjs <build.html>
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const [,,file='Checks/Reload.html']=process.argv
;(async()=>{
 const {browser,all,errors}=await openArena({file,names:['Juniper'],width:1280,height:720})
 const bad=[]
 try{
  const c=all[0];await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  await c.q("Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});sanitize();prefs.immortal=true;0");await c.p.waitForTimeout(1000)
  const n=await c.q('gunCards.length')
  for(let i=0;i<n;i++){
   await c.q(`sanitize();Arsenal.give(${i},true);weapon=2;unarmed=false;if(propIndex!==${i}){propStock[propIndex]=ammo;propIndex=${i};compactActive=${i}!==0}ammo=propCapacity[${i}];swap=reload=0;0`);await c.p.waitForTimeout(150)
   const info=await c.j(`(()=>{const g=ReloadWorks.gunFor(${i});if(!g)return null;const cap=propCapacity[${i}];const r={style:g.style,kind:g.magKind||'',prof:!!g.prof,drum:!!g.drum,cap,fit:g.slots?.fit??null,rounds:!!g.rounds};return r})()`)
   if(!info){bad.push(i+' no reload setup');continue}
   // Count check at a few levels.
   if(info.rounds){
    for(const k of [info.cap,5,1,0].filter(k=>k<=info.cap)){
     await c.q(`ammo=${k};0`);await c.p.waitForTimeout(320)
     const seen=await c.q(`ReloadWorks.gunFor(${i}).rounds.a.count`),fit=await c.q(`ReloadWorks.gunFor(${i}).slots.fit`)
     if(seen!==Math.min(k,fit))bad.push(`${i} shows ${seen} rounds with ${k} (fit ${fit})`)
    }
   }
   // Real-time reload from empty.
   await c.q(`ammo=0;refill();0`)
   const ok=await c.until('reload===0',12000)
   const end=await c.j(`({ammo,cap:propCapacity[${i}],home:(()=>{const g=ReloadWorks.gunFor(${i});if(!g.mag)return true;const h=g.mag.userData.home;return g.mag.visible&&g.mag.position.distanceTo(h.p)<1e-6})()})`)
   if(!ok||end.ammo!==end.cap)bad.push(`${i} reload ended at ${end.ammo}/${end.cap}`)
   if(!end.home)bad.push(`${i} magazine not back home`)
   console.log(String(i).padStart(2),info.style.padEnd(8),info.kind.padEnd(8),'cap',info.cap,'fit',info.fit,ok?'':'TIMEOUT')
  }
  // Shell guns can be cut short by firing.
  await c.q(`sanitize();propStock[propIndex]=ammo;propIndex=5;compactActive=true;ammo=1;swap=reload=fireWait=0;refill();0`);await c.p.waitForTimeout(500)
  const before=await c.q('ammo');await c.q('shoot=true;attack();0');await c.p.waitForTimeout(100)
  const after=await c.j('({reload,ammo})');if(after.reload!==0)bad.push('pump reload did not stop for a shot');console.log('pump interrupt: had',before,'now',after)
  if(errors.length)bad.push(...errors.slice(0,5))
  console.log(bad.length?'PROBLEMS\n'+bad.join('\n'):'all guns pass')
  if(bad.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
