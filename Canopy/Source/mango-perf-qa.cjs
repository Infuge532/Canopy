// Frame times at the busiest spots, drawn for real. Run it with nothing else going on.
// Long frames are listed with what the game was doing, so a stall can be traced.
require('./mango-qa.cjs')(async({p,q,start,until})=>{
 await start();await q("Campaign.skipNow();prefs.immortal=true;prefs.cap=0;0")
 await q(`window.slow=[];{let busy=0;const wrap=(o,k,n)=>{const f=o[k];o[k]=function(...a){const t=performance.now(),c=renderer.info.programs.length,r=f.apply(this,a),d=performance.now()-t;busy+=d;if(d>50)slow.push({n,ms:Math.round(d),clock:+elapsed.toFixed(1),programs:renderer.info.programs.length-c,names:renderer.info.programs.slice(c).map(p=>p.name).join()});return r}}
  wrap(TrailNavigation,'path','path');wrap(TrailNavigation,'safe','safe');wrap(TrailNavigation,'build','grid');wrap(renderer,'render','render')
  new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.duration>90)slow.push({n:'task',ms:Math.round(e.duration),at:Math.round(e.startTime)})}).observe({type:'longtask'})}0`)
 const measure=async(name,i,u,z,turn,ready,frames=240)=>{
  await q(`for(const a of Mango.foes())a.hp=0;Campaign.enter(${i});place(player,-150+${u},98+${z});yaw=${turn};pitch=-.03;slow.length=0;0`)
  await until(ready,60000);const setup=await q('slow.splice(0)')
  const r=await p.evaluate(n=>new Promise(ok=>{const t=[];let last=performance.now();const f=now=>{t.push(now-last);last=now;t.length<n?requestAnimationFrame(f):ok(t.slice(5))};requestAnimationFrame(f)}),frames),s=r.slice().sort((a,b)=>a-b)
  console.log(name.padEnd(12),'median',s[s.length>>1].toFixed(1),'p95',s[Math.floor(s.length*.95)].toFixed(1),'worst',s.at(-1).toFixed(0)+' ms','foes',await q('Mango.foes().length'),'| during:',JSON.stringify((await q('slow')).sort((a,b)=>b.ms-a.ms).slice(0,5)),'| loading:',JSON.stringify(setup.length))
 }
 await measure('knoll',0,-49,13,-1.2,'Campaign.current.stageTime>2');await measure('market',1,-14,-6.4,-1.57,'Campaign.current.stageTime>2');await measure('walk',7,-16,-5,1.57,'Mango.foes().length>=3',500)
 await measure('trucks',9,-2.5,-4.7,-1.57,'Mango.foes().length>=6',900);await measure('fire',10,2,3.4,.1,'Campaign.current.stageTime>2')
},{width:1920,height:1080}).then(e=>console.log(e.length?'ERRORS '+e[0]:'clean'))
