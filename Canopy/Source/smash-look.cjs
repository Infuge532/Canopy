// Stills of what breaks: node smash-look.cjs <qa build> [map,...] [walls]
// `walls` shows the thick walls and new cover, before and after a grenade.
// Fires from a set place at a set place, then lets the pieces fly for a moment.
const {openArena}=require('./arena-harness.cjs')
// [name, eye u,h,w, target u,h,w, gun, rounds, spread, seconds, blast radius?]
const SHOTS={
 meridian:[['wall1',[-13.6,1.6,6.6],[-13.4,1.6,3.6],0,1,0,.05],['wall2',[-13.6,1.6,6.6],[-13.4,1.6,3.6],0,26,.35,.25],['wall3',[-13.6,1.6,6.6],[-13.4,1.5,3.6],0,60,.6,1.6],['blast',[-12,1.6,14.4],[-14,1.2,9.8],3,0,0,1.4,3.4],
  ['pane1',[4.9,4.9,-15],[7.2,4.7,-15.6],0,2,.3,.05],['bar',[14.6,1.6,1],[17.8,1.5,.9],0,8,.4,.5],['marble',[0,1.6,-14],[4.6,1.4,-15.5],0,5,.3,.06]],
 drydock:[['crate1',[.4,1.6,6.2],[3.3,.6,3.1],0,3,.2,.05],['crate2',[.4,1.6,6.2],[3.3,.6,3.1],0,8,.1,.35],['crate3',[.4,1.6,6.2],[3.3,.6,3.1],0,6,.1,1.6],['office1',[-3.4,1.7,25],[-3.8,2.4,22.4],0,1,0,.04],['office2',[-3.4,1.7,25],[-3.7,2.2,22.4],0,3,.2,.45],['steel',[-13.2,1.6,13],[-14.4,1.5,15.5],0,5,.25,.05]],
 laststop:[['glass',[-3.6,5.4,-1],[-6.3,5.5,0],0,2,.3,.05],['booth',[-10.8,5.4,3.4],[-8.8,4.6,1.3],0,14,.4,.5],['carpane',[-9,1.6,10.4],[-13.5,1.4,12.4],0,3,.5,.05],['shop',[3.2,5.4,4.2],[6.1,5.2,2.9],0,4,.4,.06],['shopwall',[7.6,5.4,7],[9.05,4.8,6.6],0,16,.4,.6],['vend',[-10,1.6,9],[-10.2,1.2,6.6],0,4,.4,.2],['tile',[-8,1.6,17],[-9.7,1.6,20.4],0,5,.4,.06],['blast',[3.4,1.6,12.2],[6.1,1.2,9],3,0,0,1.4,3.4]],
 yard:[['concrete',[-6,1.6,12],[-8,1.4,10],0,5,.4,.06],['crates',[-1,1.5,14.2],[-2.5,.7,16.5],0,3,.3,.06],['crates2',[-1,1.5,14.2],[-2.5,.5,16.5],0,14,.4,.5]],
 ruins:[['stone',[0,1.65,12.6],[-3,1,8],0,5,.3,.06]],sluice:[['wall',[-9.6,3.85,9.4],[-12,3.2,7],0,5,.3,.06]],
 ring:[['window',[3,1.6,12],[0,1.5,4],0,1,0,.05]]}
// [name, eye u,h,w, target u,h,w]: once whole, once after a grenade at the target.
const WALLS={
 yard:[['brick',[-7.4,1.6,13.4],[-7,.4,17.4]],['planks',[1.6,1.6,14.8],[2,.4,18]],['office',[-.2,1.6,8.6],[-.6,.4,5.7]],['lane',[3,1.65,20],[2,1.2,8]]],
 ruins:[['stone',[8.6,1.6,12.4],[5.6,.4,9.7]],['screen',[.6,1.6,7.2],[.4,.4,10.4]],['shelter',[10.6,1.6,5.6],[10.6,.4,8.8]]],
 sluice:[['culvert',[10.6,1.6,14.4],[11,.4,11.9]],['screen',[-8.6,3.8,5.4],[-8.4,2.6,8.4]],['cover',[10,1.6,3.8],[10,.4,.8]],['block',[-1,.8,7.4],[-3.1,-.6,5.6]]],
 drydock:[['shed',[-4.4,1.6,18.2],[-6,.4,22]],['window',[2.6,1.6,25.6],[.4,1.4,22.7]],['office',[12.6,1.6,10.4],[12.6,.4,7.2]]],
 meridian:[['lobby',[-2.6,1.6,-1.6],[-6.8,.4,0]],['cross',[-6,1.6,24],[-6.6,.4,20.4]],['rooms',[-11.6,5.2,6.6],[-15.6,3.9,9.5]],['hall',[-4,1.6,22],[-9.4,.5,24.4]]],
 laststop:[['booth',[-4.4,5.4,2.4],[-7.4,4.2,1]],['shops',[2.6,5.4,4.6],[6.4,4.2,3.4]],['arch',[3,1.6,12],[6.2,.5,9]],['tunnel',[7.6,1.6,6],[11.3,.5,9]]],
 ring:[['house',[-15.4,1.6,2.6],[-15,.4,-2.6]],['stores',[-7,1.6,8.6],[-7,.4,7]],['back',[-17,1.6,1.4],[-17,.4,-1.7]]]}
;(async()=>{const [file,which='meridian,drydock,yard',set]=process.argv.slice(2),{browser,all,errors}=await openArena({file,names:['Juniper'],width:1440,height:810})
try{const c=all[0];await c.q("Object.assign(prefs,profiles.ultra);prefs.scale=1440;prefs.cameraStyle=2;prefs.immortal=true;applySettings(false);startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 await c.q(`{const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}#view,#lensSpecks{visibility:visible!important}';document.head.append(st)}0`)
 for(const map of which.split(',')){
  console.log(map,await c.q(`(()=>{const id='${map}';actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=a.shadow.visible=false});let X=0,Z=8,Y=0,light=.75;if(id==='ring')Y=null;else if(id==='sluice'){Sluice.build();X=Sluice.X;Z=Sluice.Z;Y=SLUICE.y;light=Sluice.light}else{DuelMaps.build(id);const m=DuelMaps.get(id);X=m.X;Z=m.Z;Y=DUEL_LOTS.find(l=>l.id===id).y;light=m.light}
   Radiance.show(id);DuelMaps.show(id);window.moodReady=MapMood.show(id,true);setBasinLight(light);for(const o of gear)o.g.visible=false;for(const k of Crates.all.values())k.g.visible=false;player.root.visible=false;Smash.show(id);window.LM={X,Y,Z}
   const s=Smash.pieces[id]||Smash.pieces.town,n={};for(const p of s){const k=p.heavy&&p.kind==='wall'?'thick':p.kind;n[k]=(n[k]||0)+1}return JSON.stringify({...n,cells:s.filter(p=>p.cells).reduce((k,p)=>k+p.cells.length,0),noVerts:s.filter(p=>p.kind!=='wall'&&!p.ranges.length).length,noOutline:s.filter(p=>p.kind==='pane'&&!p.edge).length,walls:compound.length})})()`))
  await c.q('Promise.resolve(window.moodReady).then(()=>0)')
  if(set)await c.q('Arena.live=()=>true;Arena.say=()=>0;0')
  for(const [n,e,t,gun,rounds,spread,secs,r] of set?WALLS[map].flatMap(([n,e,t])=>[[n+'-a',e,t,0,0,0,0],[n+'-b',e,t,0,0,0,2.6,8.2]]):SHOTS[map]){
   console.log(' ',n,await c.q(`(()=>{const m=LM,at=v=>new V(m.X+v[0],(m.Y??stairY(m.X+v[0],m.Z+v[2]))+v[1],m.Z+v[2]),e=at(${JSON.stringify(e)}),t=at(${JSON.stringify(t)});state='map';player.root.position.set(e.x,e.y-1.6,e.z);camera.position.copy(e);camera.lookAt(t);camera.fov=70;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);const out={},t0=performance.now()
    for(let i=0;i<${rounds};i++){const d=t.clone().add(new V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(${spread}*2)).sub(e).normalize(),c=Smash.pierce(e,d,60,${gun}),p=e.clone().addScaledVector(d,c.distance);Smash.through(c,e,d,c.distance,${gun});leaveMark(c,p,d,Smash.force(${gun}));Smash.touch(c,p,d,34*Smash.force(${gun}));const k=[...c.passed.map(s=>s.contact.skin),c.skin+(c.piece?':'+c.piece.kind:'')].join('>');out[k]=(out[k]||0)+1}
    ${r?`Smash.boom(t,${r});`:''}const ms=performance.now()-t0;for(let i=0;i<${Math.round(secs*60)};i++)Smash.step(1/60);return JSON.stringify({out,ms:Math.round(ms),...ImpactFX.stats})})()`))
   await c.p.waitForTimeout(700);await c.shot('smash-'+map+'-'+n)}
 }
 console.log('errors',errors.slice(0,6))
}catch(e){console.log('STOPPED',String(e.stack||e).slice(0,900));process.exitCode=1}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(process.exitCode||0)}})().catch(e=>{console.error(e);process.exit(1)})
