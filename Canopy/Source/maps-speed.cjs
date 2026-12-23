// Frame times on every PvP map, all from one load. Run it with nothing else going on.
// node maps-speed.cjs <qa build> [eco,ultra] [map,map]
const {openArena}=require('./arena-harness.cjs'),{VIEWS}=require('./maps-look.cjs')
;(async()=>{const [,,file,looks='eco,ultra',only]=process.argv,{browser,all,errors}=await openArena({file,names:['Juniper'],width:1600,height:900}),c=all[0]
try{await c.q("prefs.immortal=true;startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000);await c.q("actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=a.shadow.visible=false});for(const o of gear)o.g.visible=false;prefs.cap=5;state='map';0")
 for(const map of only?only.split(','):Object.keys(VIEWS)){
  await c.q(`(()=>{const id='${map}';if(id==='sluice'){Sluice.build();Sluice.prepare?.()}else if(id!=='ring')DuelMaps.build(id);Radiance.show(id);DuelMaps.show(id);const mood=typeof MapMood!=='undefined';window.moodReady=mood?MapMood.show(id,true):0;const m=id==='ring'?{X:0,Z:8}:id==='sluice'?Sluice:DuelMaps.get(id);window.LM={X:m.X,Z:m.Z,mood,fl:id==='ring'?(u,w)=>stairY(u,8+w):id==='sluice'?()=>SLUICE.y:()=>m.floorAt(0,m.END)};setBasinLight(id==='ring'?.2:id==='sluice'?Sluice.light:DuelMaps.INFO[id].light??.2);return 0})()`)
  await c.q('Promise.resolve(window.moodReady).then(()=>0)')
  for(const look of looks.split(',')){
   await c.q(`Object.assign(prefs,profiles.${look});if(LM.mood)prefs.cameraStyle=2;applySettings(false);prefs.cap=5;0`)
   // Each frame ends with a read-back, so the graphics card's own time counts.
   const r=await c.j(`(()=>{const m=LM,out=[],gl=renderer.getContext(),px=new Uint8Array(4);let calls=0,tris=0;for(const v of ${JSON.stringify(Object.values(VIEWS[map]).slice(0,4))}){const y=m.fl(v[0],v[2]),t=[];player.root.position.set(m.X+v[0],y,m.Z+v[2]);camera.position.set(m.X+v[0],y+v[1],m.Z+v[2]);camera.lookAt(m.X+v[3],y+v[4],m.Z+v[5]);camera.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;for(let i=0;i<36;i++){const a=performance.now();draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-a)}t.splice(0,8);t.sort((a,b)=>a-b);out.push([t[t.length>>1],t[Math.floor(t.length*.95)]])}return out})()`)
   const avg=k=>(r.reduce((s,v)=>s+v[k],0)/r.length).toFixed(1);console.log(map.padEnd(9),look.padEnd(6),'middle',avg(0),'slow 5%',avg(1),'worst view',Math.max(...r.map(v=>v[0])).toFixed(1),'ms')}
 }
 console.log('errors',errors.slice(0,3))
}catch(e){console.log('stopped',String(e.stack).slice(0,600))}
finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(0)}})()
