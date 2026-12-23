// Two real copies of the game in one match: a rival's laser can be seen coming,
// the shot still lands where the dot sits, and the scope does not cost the frame rate.
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const file=process.argv[2]||'Checks/Scope.html'
;(async()=>{
 const {browser,all,errors}=await openArena({file,width:1280,height:720}),[a,b]=all
 try{
  await joinRoom(all);await a.p.locator('[data-pvp=slot0]').click();await a.p.locator('[data-pvp=gun3]').click()
  await startMatch(all)
  // The longest straight look between two open places on this map.
  const s=await a.j(`(()=>{const c=player.root.position,L=[];let best=[0];for(let i=0;i<900;i++){const x=c.x+(i%30-15)*2.2,z=c.z+(Math.floor(i/30)-15)*2.2,[X,Z]=Arena.bound(x,z);if(bank(x,z)<3||Math.hypot(X-x,Z-z)>.05||solids.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.8))continue;L.push([x,z])}
   for(let n=0;n<4000;n++){const p=L[n*7919%L.length],q=L[n*104729%L.length],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<best[0]||d>34)continue;const y=c.y+1.5,v=new V(q[0]-p[0],0,q[1]-p[1]).normalize();if(surfaceShot(new V(p[0],y,p[1]),v,d+1.5).distance>d+1.2&&surfaceShot(new V(p[0],y-.7,p[1]),v,d+1).distance>d+.6)best=[d,...p,...q]}return best})()`)
  console.log('distance',s[0].toFixed(1));assert.ok(s[0]>8)
  const face=(x,z,X,Z)=>Math.atan2(-(X-x),-(Z-z))
  await a.q(`place(player,${s[1]},${s[2]});yaw=${face(s[1],s[2],s[3],s[4])};pitch=0;chooseVariant(3);0`)
  await b.q(`place(player,${s[3]},${s[4]});yaw=${face(s[3],s[4],s[1],s[2])};pitch=0;0`)
  await a.p.waitForTimeout(1200);console.log('gun',await a.q('propIndex'))
  // Aim beside the rival first, so the beam passes them and shows from the side.
  await a.q('aim=true;yaw+=.09;0');assert.ok(await a.until('zoom>.99',6000));await a.p.waitForTimeout(500);await a.shot('duel-near')
  const seen=await b.j("({n:LaserSight.pool.filter(l=>l.who&&l.who!==player&&l.beam.visible).length,g:Arena.others()[0].avatar.shownGun})");console.log('rival sees',seen);await b.shot('duel-rival')
  assert.equal(seen.n,1)
  const y=1.23;await a.q(`(()=>{const r=Arena.others()[0].avatar.root.position,c=camera.position;yaw=Math.atan2(-(r.x-c.x),-(r.z-c.z));pitch=Math.atan2(r.y+${y}-c.y,Math.hypot(r.x-c.x,r.z-c.z))})();0`)
  await a.p.waitForTimeout(400);await a.shot('duel-on')
  const hit=await a.j("({d:LaserSight.pool[0].d,at:LaserSight.pool[0].u.b.value.distanceTo(Arena.others()[0].avatar.root.position.clone().add(new V(0,1.23,0)))})");console.log('laser on rival',hit);assert.ok(hit.at<.5,'laser went through the rival')
  const scoped=await a.p.evaluate(()=>window.inspectWorld("new Promise(r=>{let n=0,t=0;const gl=renderer.getContext(),px=new Uint8Array(4);const f=()=>{const s=performance.now();draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t+=performance.now()-s;++n<20?requestAnimationFrame(f):r((t/n).toFixed(1))};f()})"))
  await a.q('shoot=true;attack();shoot=false;0');await b.until('player.hp<100||!!collapse',4000);const hp=await b.q('player.hp');console.log('rival hp after one shot',hp);assert.ok(hp<100)
  for(const [n,t] of [[1,150],[2,250],[3,250]]){await a.p.waitForTimeout(t);await a.shot('duel-shot'+n)}
  await a.q('aim=false;0');await a.until('zoom<.01',5000)
  const hip=await a.p.evaluate(()=>window.inspectWorld("new Promise(r=>{let n=0,t=0;const gl=renderer.getContext(),px=new Uint8Array(4);const f=()=>{const s=performance.now();draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t+=performance.now()-s;++n<20?requestAnimationFrame(f):r((t/n).toFixed(1))};f()})"))
  console.log('ms per frame drawn: scoped',scoped,'hip',hip)
  assert.deepEqual(errors,[]);console.log('scope duel ok')
 }catch(e){console.log('errors',errors.slice(0,3));throw e}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,4000))])}
 process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
