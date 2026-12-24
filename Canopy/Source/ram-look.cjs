// Stills of the battering ram in the hands, and of free roam buildings coming
// apart: node ram-look.cjs <qa build> <hands|town,...>. Pictures go to Checks/.
const {openArena}=require('./arena-harness.cjs')
;(async()=>{const [file,which='hands']=process.argv.slice(2),{browser,all,errors}=await openArena({file,names:['Juniper'],width:1440,height:810}),c=all[0]
try{await c.q("Object.assign(prefs,profiles.ultra);prefs.scale=1440;prefs.cameraStyle=1;prefs.immortal=true;applySettings(false);startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 // Find the largest upright wall of the i-th kind of place, and the side with open ground.
 await c.q(`window.spot=(near,r,want)=>{let best=null,most=0;for(const p of Smash.pieces.town){if(!p.auto||p.box.isEmpty()||p.heavy)continue;const m=p.box.getCenter(new V());if(hypot(m.x-near[0],m.z-near[1])>r)continue
   Smash.debug.graph(p);for(const b of p.bodies){if(b.fixed||b.film||!b.ram||b.type!=='plate'||abs(b.F.a[2][1])>.3||b.hi-b.lo<1.4||want&&b.skin!==want)continue;const area=min(b.F.h[0],2.5)*min(b.F.h[1],1.5);if(area<=most)continue
    for(const s of [1,-1]){const n=new V(...b.F.a[2]).setY(0).normalize().multiplyScalar(s),c=new V(...b.F.c);c.y=solidY(c.x+n.x*2,c.z+n.z*2,b.lo+1)+1.5;const d=surfaceShot(c.clone().addScaledVector(n,b.F.h[2]+.06),n,4);if(d.distance<3.4)continue;most=area;best={c,n,p,b,y:c.y-1.5};break}}}return best};0`)
 if(which.includes('hands')){
  await c.q(`(()=>{const s=spot([-154,98],60);window.S0=s;state='play';loadout[4]='ram';const e=s.c.clone().addScaledVector(s.n,1.35);player.root.position.set(e.x,s.y,e.z);yaw=Math.atan2(s.n.x,s.n.z);pitch=0;actors.slice(1).forEach(a=>{a.hp=0});return 0})()`)
  console.log('equip',await c.q(`(()=>{const i=loadout.indexOf('ram');holdSlot(i);return JSON.stringify([loadout,belt,weapon])})()`))
  await c.p.waitForTimeout(1500);await c.shot('ram-0')
  console.log('held',await c.q("String(BatteringRam.held())+' '+weapon+' '+state"))
  await c.q("BatteringRam.begin();0");for(let i=1;i<=5;i++){await c.p.waitForTimeout(i===1?120:60);await c.shot('ram-'+i)}
  await c.p.waitForTimeout(900);await c.shot('ram-6')}
 if(which.includes('town')){await c.q(`{const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}#view{visibility:visible!important}';document.head.append(st)}state='paused';0`)
  const P=[['village',[-154,98],50],['shop',[146,-97],45,'plaster'],['lodge',[75,122],14],['camp',[-12,136],16],['cabin',[41,137],14],['tin',[80,68],16,'metal']];for(const [n,at,r,want] of P){
   const ok=await c.q(`(()=>{const s=window.S1=spot(${JSON.stringify(at)},${r},${JSON.stringify(want||'')});if(!s)return 'none';state='map';const side=new V(s.n.z,0,-s.n.x),e=s.c.clone().addScaledVector(s.n,3.3).addScaledVector(side,1);e.y=s.y+1.65;const t=s.c.clone();t.y=s.y+1.3;player.root.position.set(e.x,s.y,e.z);player.root.visible=false;for(const o of gear)o.g.visible=false;camera.position.copy(e);camera.lookAt(t);window.cam=[e,t];Smash.show('town')
    return JSON.stringify([s.b.skin,s.p.bodies.length,e.toArray().map(Math.round)])})()`);console.log(n,ok);if(ok==='none')continue
   const run=(js,secs)=>c.q(`(()=>{const s=S1,[e,t]=cam,d0=s.n.clone().negate();${js};Smash.flush();for(let i=0;i<${Math.round(secs*60)};i++)Smash.step(1/60);camera.position.copy(e);camera.lookAt(t);return 0})()`)
   await run('0',0);await c.p.waitForTimeout(500);await c.shot('town-'+n+'-0')
   await run(`for(let i=0;i<14;i++){const d=t.clone().add(new V(R1(),R1(),R1())).sub(e).normalize(),c=Smash.pierce(e,d,60,0),p=e.clone().addScaledVector(d,c.distance);Smash.through(c,e,d,p,0)}`.replaceAll('R1()','(Math.random()-.5)*1.2'),1.4);await c.p.waitForTimeout(400);await c.shot('town-'+n+'-1')
   await run(`{const q=s.c.clone();q.y=s.y+1.1;Smash.ram(q,d0)}`,1.6);await c.p.waitForTimeout(400);await c.shot('town-'+n+'-2')
   await run(`Smash.boom(s.c.clone().addScaledVector(s.n,.4),6)`,2);await c.p.waitForTimeout(400);await c.shot('town-'+n+'-3')}}
 console.log('errors',errors.slice(0,6))
}catch(e){console.log('STOPPED',String(e.stack||e).slice(0,1200));process.exitCode=1}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(process.exitCode||0)}})()
