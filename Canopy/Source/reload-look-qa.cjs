// Pictures of the reload, frozen at set points, for chosen guns.
// node reload-look-qa.cjs <build.html> <label> <guns> [points] [ammo]
const {openArena}=require('./arena-harness.cjs'),fs=require('fs')
const [,,file='Checks/Reload.html',label='r',list='0,1,2,7',pts='0,.1,.2,.35,.5,.6,.7,.85',left='5']=process.argv
;(async()=>{
 const {browser,all,errors}=await openArena({file,names:['Juniper'],width:1280,height:720})
 try{
  const c=all[0];await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  await c.q("Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});sanitize();0");await c.p.waitForTimeout(1500)
  const spot=await c.j("(()=>{for(let i=0;i<4000;i++){const x=14+(i%60)*.5,z=14+Math.floor(i/60)*.5;if(bank(x,z)>3&&!reserved(x,z,2)&&!solids.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+1.5))return [x,z]}return [12,12]})()")
  await c.q(`place(player,${spot[0]},${spot[1]});yaw=2.2;pitch=-.15;prefs.immortal=true;0`);await c.p.waitForTimeout(800)
  for(const i of list.split(',').map(Number)){
   await c.q(`sanitize();Arsenal.give(${i},true);weapon=2;unarmed=false;if(propIndex!==${i}){propStock[propIndex]=ammo;propIndex=${i};compactActive=${i}!==0}ammo=Math.min(${left},propCapacity[${i}]);swap=reload=0;window.__rate=gunReload[${i}];0`);await c.p.waitForTimeout(300)
   await c.shot(`rl-${label}-${String(i).padStart(2,'0')}-idle`)
   await c.q(`refill();gunReload[${i}]=0;0`)
   for(const t of pts.split(',').map(Number)){
    await c.q(`window.__seek?__seek(${t}):(reload=1.56*(1-${t})||.0001);0`);await c.p.waitForTimeout(140)
    await c.shot(`rl-${label}-${String(i).padStart(2,'0')}-${String(Math.round(t*100)).padStart(3,'0')}`)
   }
   await c.q(`gunReload[${i}]=window.__rate;reload=0;0`)
  }
  if(errors.length)console.log('ERRORS',errors.slice(0,5))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
