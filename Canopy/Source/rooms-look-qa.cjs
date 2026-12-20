// The same spots in and around the arena houses, for before and after pictures,
// and a check that the finish is complete and cheap.
// node rooms-look-qa.cjs <build.html> <label>
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const [,,file='Checks/Rooms.html',label='now']=process.argv
;(async()=>{
 const {browser,all,errors}=await openArena({file,names:['Juniper'],width:1280,height:720})
 try{
  const c=all[0];await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  await c.q("Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=a.shadow.visible=false});sanitize();prefs.immortal=true;overlay.visible=false;$('hud').hidden=true;hideHUD=true;basin.clock=40;0");await c.p.waitForTimeout(1200)
  if(await c.q("typeof BuildFinish!=='undefined'")){const t=Date.now();await c.q("{const t=performance.now();window.slice=0;window.slices=0;0}");const ok=await c.until('BuildFinish.left===0',3000).catch(()=>0);await c.q("{let n=0;const t=performance.now();while(BuildFinish.left&&n++<4000)BuildFinish.step(20);window.solved=performance.now()-t};0");console.log('     buildings with baked shadow',await c.q('BuildFinish.used'),'left',await c.q('BuildFinish.left'),'all near ones took',Math.round(await c.q('window.solved')),'ms of work')}
  // Spots in the frame of one station and one stockade.
  const spots=[['station','desk',1.6,.6,.35,-.16],['station','bed',-.6,.9,-1.05,-.2],['station','stores',1.5,-.6,2.35,-.14],['station','front',2.2,8.6,.25,.02],['station','side',8.4,1.5,1.45,0],['station','back',-1.6,-7.8,Math.PI+.2,0],['cells','cell',-2.4,1.7,-.35,-.12],['cells','front',-2.5,8.8,-.28,.02]]
  for(const [kind,name,x,z,yaw,pitch] of spots){
   await c.q(`{const c=camps.find(c=>c.kind==='${kind}'||'${kind}'==='station'&&c.kind!=='cells'&&c.kind!=='station');place(player,c.x+(${x}),c.z+(${z}));yaw=${yaw};pitch=${pitch};updatePlayer(0)};0`)
   await c.p.waitForTimeout(700);await c.shot(`room-${label}-${kind}-${name}`)
  }
  assert.deepEqual(errors,[]);console.log('room pictures taken')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
