// How a body comes down, by where the round went in: node fall-look.cjs <qa build>
const {openArena}=require('./arena-harness.cjs')
;(async()=>{const [file]=process.argv.slice(2),only=process.argv[3],{browser,all,errors}=await openArena({file,names:['Juniper'],width:960,height:600})
try{const c=all[0];await c.q("Object.assign(prefs,profiles.ultra);prefs.cameraStyle=2;prefs.effects=2;prefs.immortal=true;applySettings(false);startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 await c.q(`{const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}#view,#lensSpecks{visibility:visible!important}';document.head.append(st)}0`)
 await c.q(`(()=>{const id='meridian';DuelMaps.build(id);const m=DuelMaps.get(id);Radiance.show(id);DuelMaps.show(id);window.moodReady=MapMood.show(id,true);setBasinLight(m.light);for(const o of gear)o.g.visible=false;for(const k of Crates.all.values())k.g.visible=false;player.root.visible=false;Smash.show(id);actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=a.shadow.visible=false});window.LM={X:m.X,Y:DUEL_LOTS.find(l=>l.id===id).y,Z:m.Z}})()`)
 await c.q('Promise.resolve(window.moodReady).then(()=>0)')
 for(const [zone,h,amt,k] of [['head',1.66,105,1],['leg',.42,36,2],['arm',1.38,41,3],['torso',1.25,41,4]].filter(v=>!only||only.split(',').includes(v[0]))){
  console.log(zone,await c.q(`(()=>{const m=LM,a=actors[${k}],P=new V(m.X-3.4,m.Y,m.Z+20.95);for(const b of actors.slice(1)){b.root.visible=false;b.root.position.set(900+actors.indexOf(b)*9,0,900);if(b.fall){freeRagdoll(b.fall.sim);b.fall=null}}resetBleeding();Smash.reset();if(a.fall){freeRagdoll(a.fall.sim);a.fall=null}
   state='map';a.root.position.copy(P);a.root.rotation.y=PI;a.root.visible=true;a.hp=400;a.dead=0;a.vel.set(0,0,0);animateActor(a,.03,0);a.root.updateMatrixWorld(true)
   const e=new V(m.X-2.8,m.Y+1.6,m.Z+23.6);player.root.position.set(e.x,m.Y,e.z);camera.position.copy(e);camera.lookAt(P.x,m.Y+.95,P.z);camera.fov=62;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
   const t=new V(P.x${zone==='arm'?'+.24':zone==='leg'?'+.1':''},m.Y+${h},P.z),d=t.clone().sub(e).normalize(),s=clothRay(a,new T.Ray(e,d),20);damage(a,s?s.value:${amt},player,s?s.point:t,s||null);if(a.hp>0){a.hp=1;a.fellTo='${zone}';damage(a,s?s.value:${amt},player,s?s.point:t,s||null)}
   window.FA=a;return JSON.stringify({hit:!!s,dead:a.hp<=0,manner:a.fall?.manner,runs:WallBlood.stats})})()`))
  for(const [n,f] of [['a',18],['b',26],['c',130],['d',700]]){const r=await c.q(`(()=>{for(let i=0;i<${f};i++){elapsed+=1/60;poseFall(FA,1/60);followCloth(FA);updateBleeding(1/60);Smash.step(1/60)}const n=FA.fall.nodes;return JSON.stringify({neck:+(n.Neck.p.y-LM.Y).toFixed(2),hips:+(n.Hips.p.y-LM.Y).toFixed(2),...WallBlood.stats})})()`);await c.p.waitForTimeout(500);await c.shot('fall-'+zone+'-'+n);console.log('  ',n,r)}
 }
 console.log('errors',errors.slice(0,6))
}catch(e){console.log('STOPPED',String(e.stack||e).slice(0,900));process.exitCode=1}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(process.exitCode||0)}})().catch(e=>{console.error(e);process.exit(1)})
