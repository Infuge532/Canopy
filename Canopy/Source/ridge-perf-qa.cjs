// Frame times at the busiest spots, drawn for real. Run it with nothing else going on.
// Long frames are listed with what the game was doing, so a stall can be traced.
require('./ridge-qa.cjs')(async({p,q,start,until})=>{
 await start();await q("Campaign.skipNow();prefs.immortal=true;prefs.cap=0;Campaign.current.flags.camp=true;0")
 await q(`window.slow=[];{let busy=0;const wrap=(o,k,n)=>{const f=o[k];o[k]=function(...a){const t=performance.now(),c=renderer.info.programs.length,r=f.apply(this,a),d=performance.now()-t;busy+=d;if(d>50)slow.push({n,ms:Math.round(d),clock:+Ridge.debug.clock.toFixed(1),programs:renderer.info.programs.length-c,names:renderer.info.programs.slice(c).map(p=>p.name).join()});return r}}
  wrap(TrailNavigation,'path','path');wrap(TrailNavigation,'safe','safe');wrap(TrailNavigation,'build','grid');wrap(renderer,'render','render')
  new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.duration>90)slow.push({n:'task',ms:Math.round(e.duration),at:Math.round(e.startTime)})}).observe({type:'longtask'})}0`)
 const measure=async(name,i,u,z,turn,ready,frames=240)=>{
  await q(`for(const a of Ridge.foes())a.hp=0;Campaign.enter(${i});place(player,230+${u},${z});yaw=${turn};pitch=-.03;slow.length=0;0`)
  await until(ready,60000);const setup=await q('slow.splice(0)')
  const r=await p.evaluate(n=>new Promise(ok=>{const t=[];let last=performance.now();const f=now=>{t.push(now-last);last=now;t.length<n?requestAnimationFrame(f):ok(t.slice(5))};requestAnimationFrame(f)}),frames),s=r.slice().sort((a,b)=>a-b)
  console.log(name.padEnd(12),'median',s[s.length>>1].toFixed(1),'p95',s[Math.floor(s.length*.95)].toFixed(1),'worst',s.at(-1).toFixed(0)+' ms','foes',await q('Ridge.foes().length'),'| during:',JSON.stringify(await q('slow')).slice(0,700),'| loading:',JSON.stringify(setup).slice(0,500))
 }
 await measure('camp',0,1.5,90,0,'Campaign.current.stageTime>2');await measure('river',3,30,0,Math.PI/2,'Campaign.current.stageTime>2');await measure('tower',4,0,-12,0,'Campaign.current.stageTime>2')
 await measure('hold',7,-2,-73,Math.PI/2,'Ridge.foes().length>=6');for(let k=0;k<2;k++)await measure('last attack',8,-2,-73,Math.PI/2,'Ridge.foes().length>=6',1500)
},{width:1920,height:1080}).then(e=>console.log(e.length?'ERRORS '+e[0]:'clean'))
