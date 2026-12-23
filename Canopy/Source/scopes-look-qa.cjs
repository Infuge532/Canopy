// Pictures through every scope, and the checks behind them: the gun stays up,
// only the glass magnifies, and the dot and laser sit where the round lands.
// node scopes-look-qa.cjs <build.html> <label> [gun numbers]
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const [,,file='Checks/Scope.html',label='now',list='3,9,13,15,29,30,48,0,2,24,10']=process.argv
;(async()=>{
 const {browser,all,errors}=await openArena({file,names:['Juniper'],width:1280,height:720})
 try{
  const c=all[0];await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  await c.q("Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});sanitize();0");await c.p.waitForTimeout(1200)
  // Somewhere with the longest open line of sight.
  const spot=await c.j(`(()=>{let best=[0];for(let i=0;i<500;i++){const x=-60+(i%25)*5,z=-60+Math.floor(i/25)*6;if(bank(x,z)<3||reserved(x,z,2)||solids.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+1.5))continue
   for(let k=0;k<8;k++){const a=k*TAU/8,d=obstacle(new V(x,skinY(x,z)+1.6,z),new V(-sin(a),.0,-cos(a)),70);if(d<69&&d>best[0])best=[d,x,z,a]}}return best})()`)
  await c.q(`place(player,${spot[1]},${spot[2]});yaw=${spot[3]};pitch=0;prefs.immortal=true;0`);await c.p.waitForTimeout(700)
  for(const i of list.split(',').map(Number)){
   const scope=await c.q(`(()=>{sanitize();Arsenal.give(${i},true);weapon=2;unarmed=false;if(propIndex!==${i}){propStock[propIndex]=ammo;propIndex=${i};compactActive=${i}!==0}ammo=propCapacity[${i}];swap=reload=0;if([0,2,10].includes(${i})&&Gunsmith.PARTS.scope.guns.includes(${i}))Gunsmith.give(${i},'scope');return ScopeGlass.fits(${i})})()`)
   await c.p.waitForTimeout(500);const n=label+'-'+String(i).padStart(2,'0');await c.shot('sc-hip-'+n)
   await c.q('aim=true;0');await c.until('zoom>.995');await c.p.waitForTimeout(350);await c.shot('sc-aim-'+n)
   if(scope){
    const r=await c.j(`({up:(compactActive?viewRig:rig).visible,lens:ScopeGlass.lens.visible,v:ScopeGlass.view.value.toArray(),fov:camera.fov,narrow:ScopeGlass.lensCam.fov,laser:LaserSight.pool[0]?.beam.visible||false,want:gunScoped.has(propIndex)&&compactActive,
     miss:LaserSight.pool[0]?.dot.visible?(()=>{const p=LaserSight.pool[0].u.b.value.clone().project(camera);return Math.hypot(p.x,p.y)})():0})`)
    console.log(i,JSON.stringify(r));assert.ok(r.up&&r.lens);assert.ok(Math.hypot(r.v[0]-.5,r.v[1]-.5)<.01,'glass off centre');assert.ok(r.fov>40&&r.narrow<15);assert.equal(r.laser,r.want);assert.ok(r.miss<.002,'laser off the dot')
   }
   await c.q('aim=false;0');await c.until('zoom<.01');assert.equal(await c.q('!!ScopeGlass.lens?.visible'),false)
  }
  assert.deepEqual(errors,[]);console.log('scopes ok')
 }finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,4000))])}
 process.exit(0) // Chrome sometimes never says it has closed
})().catch(e=>{console.error(e);process.exit(1)})
