// Stills of things breaking, from set places: node break-look.cjs <qa build> <scene,...|all>
// Each scene is a list of steps; a picture is taken after each. Steps: shoot
// [gun, rounds, spread], ram, boom r, then let it fall for `secs`.
const {openArena}=require('./arena-harness.cjs')
const SCENES={
 rail:{map:'meridian',eye:[2.6,4.8,9.4],at:[4.5,3.9,9.4],steps:[{secs:0},{at:[4.5,3.75,9.18],shoot:[0,3,.012],secs:.16},{secs:1.4},{at:[4.5,4.32,9.8],shoot:[0,4,.03],secs:1.4},{at:[4.5,4.1,9.4],shoot:[0,26,.3],secs:1.8}]},
 stairrail:{map:'meridian',eye:[-.4,3.4,8],at:[2.02,2,8.6],steps:[{shoot:[0,14,.25],secs:1.6}]},
 wall:{map:'meridian',eye:[-12.6,1.6,5.6],at:[-12.2,1.5,3.6],steps:[{shoot:[0,3,.25],secs:.05},{shoot:[0,22,.3],secs:1.5},{ram:1,secs:.15},{secs:1.8}]},
 lobby:{map:'meridian',eye:[-4.4,1.6,-1.6],at:[-7,1.2,0],steps:[{shoot:[0,6,.3],secs:.3},{ram:1,secs:1.6},{ram:1,secs:1.6},{boom:8.2,secs:2}]},
 crate:{map:'drydock',eye:[.4,1.6,6.2],at:[3.3,.6,3.1],steps:[{shoot:[0,4,.12],secs:.3},{shoot:[0,12,.2],secs:1.5},{ram:1,secs:1.6}]},
 yard:{map:'yard',eye:[1.6,1.6,14.8],at:[2,1.1,18],steps:[{shoot:[0,12,.15],secs:1.4},{ram:1,secs:1.6}]},
 brick:{map:'yard',eye:[-7.4,1.6,13.4],at:[-7,.9,17.4],steps:[{shoot:[0,10,.3],secs:.3},{ram:1,secs:1},{boom:8.2,secs:2.2}]},
 holes:{map:'yard',fov:26,eye:[-7.4,1.6,14],at:[-7.9,1.2,17.4],steps:[{shoot:[0,9,.45],secs:1.2}]},
 holesteel:{map:'yard',fov:26,eye:[-6,1.6,12],at:[-8,1.4,10],steps:[{shoot:[0,9,.45],secs:1.2}]},
 holeswood:{map:'yard',fov:26,eye:[1.2,1.4,15.6],at:[1,1.5,18],steps:[{shoot:[2,9,.3],secs:1.2}]},
 holestone:{map:'yard',fov:26,eye:[2,1.4,19.4],at:[2,1.4,24],steps:[{shoot:[0,9,.45],secs:1.2}]},
 holepaper:{map:'meridian',fov:26,eye:[-12.6,1.6,5.6],at:[-12.2,1.7,3.6],steps:[{shoot:[2,6,.4],secs:1.2}]},
 pub:{map:'laststop',eye:[7.6,5.4,7],at:[9.05,4.8,6.6],steps:[{shoot:[0,16,.3],secs:1.5},{ram:1,secs:1.5}]}}
module.exports={SCENES}
if(require.main===module)(async()=>{const [file,which='all']=process.argv.slice(2),names=which==='all'?Object.keys(SCENES):which.split(','),{browser,all,errors}=await openArena({file,names:['Juniper'],width:1440,height:810})
try{const c=all[0];await c.q("Object.assign(prefs,profiles.ultra);prefs.scale=1440;prefs.cameraStyle=2;prefs.immortal=true;applySettings(false);startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 await c.q(`{const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}#view{visibility:visible!important}';document.head.append(st)}0`)
 let was='';for(const n of names){const S=SCENES[n]
  if(S.map!==was){was=S.map;await c.q(`(()=>{const id='${was}';actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=a.shadow.visible=false});let X=0,Z=0,Y=0,light=.75
   if(id!=='town'){if(id==='sluice'){Sluice.build();X=Sluice.X;Z=Sluice.Z;Y=SLUICE.y;light=Sluice.light}else{DuelMaps.build(id);const m=DuelMaps.get(id);X=m.X;Z=m.Z;Y=DUEL_LOTS.find(l=>l.id===id).y;light=m.light}
    Radiance.show(id);DuelMaps.show(id);window.moodReady=MapMood.show(id,true);setBasinLight(light);Arena.live=()=>true;Arena.say=()=>0}
   for(const o of gear)o.g.visible=false;player.root.visible=false;Smash.show(id);window.LM={X,Y,Z}})();0`);await c.q('Promise.resolve(window.moodReady).then(()=>0)')}
  let i=0;for(const s of S.steps){const at=s.at||S.at
   console.log(n,i,await c.q(`(()=>{const m=LM,abs3=v=>new V(m.X+v[0],m.Y+v[1],m.Z+v[2]),e=abs3(${JSON.stringify(s.eye||S.eye)}),t=abs3(${JSON.stringify(at)}),look=abs3(${JSON.stringify(S.at)});state='map';player.root.position.set(e.x,e.y-1.6,e.z);camera.position.copy(e);camera.lookAt(look);camera.fov=${S.fov||66};camera.updateProjectionMatrix();camera.updateMatrixWorld(true);const out={},t0=performance.now()
    ${s.shoot?`for(let i=0;i<${s.shoot[1]};i++){const d=t.clone().add(new V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(${s.shoot[2]}*2)).sub(e).normalize(),c=Smash.pierce(e,d,60,${s.shoot[0]}),p=e.clone().addScaledVector(d,c.distance);Smash.through(c,e,d,c.distance,${s.shoot[0]});leaveMark(c,p,d,Smash.force(${s.shoot[0]}));Smash.touch(c,p,d,34*Smash.force(${s.shoot[0]}));const k=c.skin+(c.piece?':'+c.piece.kind+':'+(c.part?.body?.type||''):'');out[k]=(out[k]||0)+1;Smash.flush()}`:''}
    ${s.ram?`{const d=t.clone().sub(e).normalize(),c=surfaceShot(e,d,9),q=e.clone().addScaledVector(d,c.distance);q.y=solidY(e.x,e.z,e.y)+1.05;out.ram=Smash.ram(q,d);Smash.flush()}`:''}
    ${s.boom?`Smash.boom(t,${s.boom});Smash.flush();`:''}const ms=performance.now()-t0;let worst=0;for(let i=0;i<${Math.round(s.secs*60)};i++){const t1=performance.now();Smash.step(1/60);worst=Math.max(worst,performance.now()-t1)}return JSON.stringify({out,ms:Math.round(ms),worst:+worst.toFixed(1),lumps:Fracture.lumps.length,...ImpactFX.stats})})()`))
   await c.p.waitForTimeout(600);await c.shot('break-'+n+'-'+i++)}
 }
 console.log('errors',errors.slice(0,6))
}catch(e){console.log('STOPPED',String(e.stack||e).slice(0,1200));process.exitCode=1}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(process.exitCode||0)}})().catch(e=>{console.error(e);process.exit(1)})
