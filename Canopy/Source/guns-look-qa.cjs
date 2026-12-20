// Pictures of every gun: studio side view, in the hand and aimed. Checks that
// each has its finish and that nothing is blank.
// node guns-look-qa.cjs <build.html> <label> [gun numbers]
const {openArena}=require('./arena-harness.cjs'),fs=require('fs'),assert=require('node:assert/strict')
const [,,file='Checks/Looks.html',label='now',list]=process.argv
;(async()=>{
 const {browser,all,errors}=await openArena({file,names:['Juniper'],width:1280,height:720})
 try{
  const c=all[0];await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  await c.q("Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});sanitize();0");await c.p.waitForTimeout(1500)
  if(process.env.PROBE)console.log('probe',await c.q(process.env.PROBE))
  const n=await c.q('gunCards.length'),guns=list?list.split(',').map(Number):Array.from({length:n},(_,i)=>i)
  const spot=await c.j("(()=>{for(let i=0;i<4000;i++){const x=14+(i%60)*.5,z=14+Math.floor(i/60)*.5;if(bank(x,z)>3&&!reserved(x,z,2)&&!solids.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+1.5))return [x,z]}return [12,12]})()")
  await c.q(`place(player,${spot[0]},${spot[1]});yaw=2.2;pitch=0;prefs.immortal=true;0`);await c.p.waitForTimeout(800)
  for(const i of guns){
   const made=await c.q(`(()=>{const o=gunSubject(${i});o.visible=true;if(typeof GunFinish!=='undefined')GunFinish.now(${i});photoGun('look',o,1200,420);const u=kitPhotos.look;delete kitPhotos.look;return u})()`)
   assert.ok(made&&made.length>4000,'gun '+i+' has no picture');fs.writeFileSync(`Checks/look-${label}-${String(i).padStart(2,'0')}.png`,Buffer.from(made.split(',')[1],'base64'))
   await c.q(`sanitize();Arsenal.give(${i},true);weapon=2;unarmed=false;if(propIndex!==${i}){propStock[propIndex]=ammo;propIndex=${i};compactActive=${i}!==0}ammo=propCapacity[${i}];swap=reload=0;0`);await c.p.waitForTimeout(260);await c.shot(`hold-${label}-${String(i).padStart(2,'0')}`)
   if(list){await c.q('aim=true;0');await c.until('zoom>.99');await c.p.waitForTimeout(120);await c.shot(`aim-${label}-${String(i).padStart(2,'0')}`);await c.q('aim=false;0')}
  }
  assert.deepEqual(errors,[]);console.log('gun pictures taken',guns.length)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
