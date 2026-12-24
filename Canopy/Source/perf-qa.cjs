// Frame times, draw calls and garbage in real play, drawn for real at 1080p.
// Run it with nothing else going on.
//   node build.cjs --out=Checks/Perf.html --qa && node perf-qa.cjs Checks/Perf.html [look] [scene,scene] [profile]
// look: eco | balanced | ultra. Vsync is off, so "frame" is what the machine can do.
const {openArena}=require('./arena-harness.cjs'),fs=require('fs'),{chromium}=require('playwright')
const [,,file='Checks/Perf.html',look='balanced',only='',profile='']=process.argv
const launch=chromium.launch.bind(chromium)
chromium.launch=o=>launch({...o,args:[...o.args,'--disable-gpu-vsync','--disable-frame-rate-limit','--enable-precise-memory-info','--js-flags=--expose-gc','--autoplay-policy=no-user-gesture-required']})
const want=n=>!only||only.split(',').includes(n)
;(async()=>{
 const {browser,all:[c],errors}=await openArena({file,names:['Juniper'],width:1920,height:1080,query:'&fast'}),{p,q,j,until}=c
 const cdp=await p.context().newCDPSession(p)
 try{
  await q(`Object.assign(prefs,profiles['${look}'],{cap:0,immortal:true,...('autoScale' in prefs&&{autoScale:false})});applySettings(false);0`)
  await q(`window.PERF={cost:{},on:false,cpu:[],gap:[],calls:[],tris:[],slow:[]};{
   const raf=window.requestAnimationFrame.bind(window);let last=0
   renderer.info.autoReset=false
   // What a slow frame was doing: time in a few big steps, and shaders built.
   const time=(o,k,n=k)=>{const g=o[k];if(typeof g!=='function')return;o[k]=function(...a){const t=performance.now();try{return g.apply(this,a)}finally{PERF.cost[n]=(PERF.cost[n]||0)+performance.now()-t}}}
   time(renderer,'render');time(Smash,'step','smash');time(ImpactFX,'strike');time(BuildFinish,'step','bake');time(LegendPowers,'step','powers');time(CharacterCore,'steer');time(GunFeel,'press');if(typeof Offload!=='undefined')time(Offload,'ask','send');time(GunFinish,'step','gun');if(typeof LaserSight!=='undefined')time(LaserSight,'frame','laser');if(typeof FarBodies!=='undefined')time(FarBodies,'swap');time(T.BufferGeometry.prototype,'toNonIndexed');if(typeof Fracture!=='undefined')time(Fracture,'step','fracture');time(TrailNavigation,'path');time(TrailNavigation,'build','grid');for(const k of ['Crates','Warcamps','Helidrop','Economy','TownLife','TownLook','Gunsmith','Arsenal','Lodges'])try{time(eval(k),'step',k)}catch{};time(T.Raycaster.prototype,'intersectObject','ray');time(T.Raycaster.prototype,'intersectObjects','rays')
   window.requestAnimationFrame=f=>raf(ms=>{if(f!==run)return f(ms)
    if(PERF.step)PERF.step()
    renderer.info.reset();PERF.cost={};const np=renderer.info.programs.length;const t=performance.now();f(ms);const e=performance.now()
    if(PERF.on){PERF.cpu.push(e-t);if(last)PERF.gap.push(t-last);PERF.calls.push(renderer.info.render.calls);PERF.tris.push(renderer.info.render.triangles);if(e-t>30)PERF.slow.push([Math.round(e-t),renderer.info.programs.slice(np).map(p=>p.name+(p.cacheKey.includes('gun-finish')?'/gun':'')).join('+'),Object.entries(PERF.cost).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+' '+v.toFixed(0)).join(', ')])}
    last=t})}0`)
  const measure=async(name,step,secs=6)=>{
   await q(`PERF.step=()=>{${step}};0`);await p.waitForTimeout(2000)
   await p.evaluate(()=>window.gc?.())
   if(profile){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start')
    await cdp.send('HeapProfiler.startSampling',{samplingInterval:16384,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})}
   await q("for(const k of ['cpu','gap','calls','tris','slow'])PERF[k]=[];PERF.on=true;0")
   await p.waitForTimeout(secs*1000)
   const r=await j('(PERF.on=false,{cpu:PERF.cpu,gap:PERF.gap,calls:PERF.calls,tris:PERF.tris,slow:PERF.slow,state,foes:actors.slice(1).filter(a=>a.hp>0).length,size:[film.width,film.height],geo:renderer.info.memory.geometries})')
   const s=a=>a.slice().sort((x,y)=>x-y),at=(a,f)=>a.length?s(a)[Math.min(a.length-1,Math.floor(a.length*f))]:0,avg=a=>a.reduce((x,y)=>x+y,0)/a.length
   console.log(name.padEnd(9),`frame med ${at(r.gap,.5).toFixed(1)} p95 ${at(r.gap,.95).toFixed(1)} p99 ${at(r.gap,.99).toFixed(1)} max ${at(r.gap,1).toFixed(0)} ms | script med ${at(r.cpu,.5).toFixed(1)} p99 ${at(r.cpu,.99).toFixed(1)} max ${at(r.cpu,1).toFixed(0)} | calls ${avg(r.calls).toFixed(0)} tris ${(avg(r.tris)/1e6).toFixed(2)}M | n ${r.gap.length} ${r.state} foes ${r.foes} ${r.size}`)
   if(r.slow.length)console.log('   slow frames (ms, new shaders, where):',r.slow.length,JSON.stringify(r.slow.sort((a,b)=>b[0]-a[0]).slice(0,8)))
   if(profile){
    const {profile:P}=await cdp.send('Profiler.stop'),self=new Map(),dt=P.timeDeltas,byId=new Map(P.nodes.map(n=>[n.id,n]))
    P.samples.forEach((id,i)=>{const n=byId.get(id).callFrame,k=n.functionName||'(anon '+n.lineNumber+':'+n.columnNumber+')';self.set(k,(self.get(k)||0)+dt[i])})
    // time under a function, itself included
    const kids=new Map(),own=new Map();P.samples.forEach((id,i)=>own.set(id,(own.get(id)||0)+dt[i]))
    const tot=n=>{let t=own.get(n.id)||0;for(const k of n.children||[])t+=tot(byId.get(k));kids.set(n.id,t);return t};tot(P.nodes[0])
    const incl=new Map(),walk=(n,seen)=>{const k=n.callFrame.functionName;const fresh=k&&!seen.has(k);if(fresh){incl.set(k,(incl.get(k)||0)+kids.get(n.id));seen.add(k)}for(const c of n.children||[])walk(byId.get(c),seen);if(fresh)seen.delete(k)};walk(P.nodes[0],new Set())
    const all=dt.reduce((a,b)=>a+b,0),top=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>k+' '+(100*v/all).toFixed(1)).join(', ')
    console.log('   self %:',top(self,26));console.log('   under %:',top(incl,46))
    const up=new Map(),par=new Map();for(const n of P.nodes)for(const k of n.children||[])par.set(k,n)
    for(const n of P.nodes)if(/updateMatrixWorld|updateWorldMatrix/.test(n.callFrame.functionName)){let a=par.get(n.id);if(/updateMatrixWorld|updateWorldMatrix/.test(a?.callFrame.functionName))continue;const k=[];for(let i=0;a&&i<3;i++,a=par.get(a.id))k.push(a.callFrame.functionName||'anon:'+a.callFrame.lineNumber);const w=k.join('<');up.set(w,(up.get(w)||0)+kids.get(n.id))}
    console.log('   matrices asked for by %:',top(up,14))
    const {profile:H}=await cdp.send('HeapProfiler.stopSampling'),mem=new Map();let sum=0
    const hw=n=>{const k=(n.callFrame.functionName||'anon')+':'+n.callFrame.lineNumber;mem.set(k,(mem.get(k)||0)+n.selfSize);sum+=n.selfSize;n.children.forEach(hw)};hw(H.head)
    console.log(`   garbage ${(sum/1024/Math.max(1,r.gap.length)).toFixed(0)} KB a frame:`,[...mem].sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>k+' '+(100*v/sum).toFixed(1)).join(', '))
   }
  }
  const turn="yaw+=.008;pitch=-.03;"
  if(want('walk')||want('fight')||want('village')){
   await q("startBasin('solo');0");await until("state==='play'&&player.hp>0",30000);await q("Skydive.reset?.();prefs.immortal=true;0");await p.waitForTimeout(1500)
  }
  if(want('walk'))await measure('walk',turn+"for(const a of actors.slice(1)){a.hp=0;a.root.visible=false}")
  if(want('fight')){
   // Everyone close by and shooting, and the player holding the trigger down.
   await q("window.FIGHT=0;0")
   await measure('fight',"if(FIGHT++%600===0){actors.slice(1,13).forEach((a,i)=>{if(a.fall)return;a.hp=1e5;a.root.visible=true;place(a,player.root.position.x+9*sin(i*.52),player.root.position.z+9*cos(i*.52))})}"+turn+"weapon=2;ammo=30;reload=0;shoot=true;")
   await q("shoot=false;0")
  }
  for(const m of ['meridian','drydock','laststop','yard'])if(want(m)){
   await q("window.PERF.step=null;Arena.leave?.();0").catch(()=>{});await p.waitForTimeout(500)
   await q("Arena.open('pvp-practice','','Juniper');0");await until("!$('pvpRoom').hidden&&basin?.players.size>1")
   await q(`basin.map='${m}';0`);await p.waitForTimeout(300)
   for(let i=0;i<4&&await q("state!=='play'");i++){await p.locator('#pvpReady').click().catch(()=>{});await p.waitForTimeout(1200)}
   await until("state==='play'&&elapsed>4",60000)
   await measure(m,turn+"player.hp=100;weapon=2;ammo=30;reload=0;shoot=true;")
   await q("shoot=false;0")
  }
 }catch(e){console.log('FAIL',String(e.stack).slice(0,900));process.exitCode=1}
 if(errors.length)console.log('errors',errors.slice(0,3))
 await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit()
})()
