// The Starfall in a real 1v1: hold the trigger, let go, and the meteor hurts the rival.
// node build.cjs --out=Checks/Arena.html --qa && node star-arena-qa.cjs
const assert=require('node:assert/strict'),{openArena,joinRoom,startMatch}=require('./arena-harness.cjs')
let bad=0;const check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){bad++;console.log('FAIL '+n+'  '+String(e.message).slice(0,300))}}
;(async()=>{
 const {browser,all,errors}=await openArena(),[h,g]=all
 try{
  await joinRoom(all);await startMatch(all)
  await h.q('{const l=Arena.room.link,f=l.send;window.sent=[];l.send=(m,id)=>{if(m.t==="hit"||m.t==="power")sent.push(m);f(m,id)}}0')
  const S=await h.j(`(()=>{for(const [x,z] of Arena.spots)for(let k=0;k<24;k++){const t=k*TAU/24,X=x+8*cos(t),Z=z+8*sin(t),y=stairY(x,z);if(hypot(X-Arena.C.x,Z-Arena.C.z)>26||abs(stairY(X,Z)-y)>.3)continue
   const o=new V(x,y+1.2,z),d=new V(cos(t),0,sin(t));if(obstacle(o,d,8)>7.9&&travelClear(X,stairY(X,Z),Z,1.6,false)&&travelClear((x+X)/2,y,(z+Z)/2,1.6,false))return [[x,z],[X,Z]]}})()`)
  const face=(a,b)=>`Math.atan2(${a[0]-b[0]},${a[1]-b[1]})`
  let lastLife=-1
  const ready=async(pitch,ammo=3)=>{
   await Promise.all([h.until('player.hp>0&&!collapse'),g.until('player.hp>0&&!collapse')])
   await g.q(`LegendPowers.reset();place(player,${S[1]});yaw=${face(S[1],S[0])};pitch=0;player.hp=100;0`)
   await h.q(`LegendPowers.reset();shoot=false;sent.length=0;place(player,${S[0]});yaw=${face(S[0],S[1])};pitch=${pitch};player.hp=100;reload=swap=fireWait=0;Arsenal.give(49);chooseVariant(49);ammo=${ammo};0`)
   const life=await g.j('[Arena.life,elapsed]');if(life[0]!==lastLife){lastLife=life[0];await g.until('elapsed>'+(life[1]+1.7))}
   await h.until('Arena.foes().length===1&&swap<=0&&fireWait<=0')
   await h.until(`hypot(Arena.foes()[0].root.position.x-(${S[1][0]}),Arena.foes()[0].root.position.z-(${S[1][1]}))<.3`)
  }
  const cases=[['at the rival','-Math.atan2(.45,8)'],['at the ground by their feet','-Math.atan2(1.5,8)'],['at the ground short of them','-Math.atan2(1.6,6)'],['just over their head','.06'],['at the sky','.7']]
  await h.p.mouse.move(640,380) // before aiming: moving the mouse turns the view
  for(const [name,pitch] of cases){
   await ready(pitch)
   // The mouse button held down for real, as a player holds it.
   await h.p.mouse.down();await h.p.waitForTimeout(500)
   const mid=await h.j('[shoot,LegendPowers.inspect().charge,state,!!document.pointerLockElement,$("legendTag").textContent]')
   if(!mid[0])await h.q('shoot=true;0')
   const full=await h.until('LegendPowers.inspect().charge>=1',4000),before=await h.j('ammo')
   await h.p.mouse.up();await h.q('shoot=false;0')
   const seen=await g.until('LegendPowers.inspect().meteors>0',2500);await h.p.waitForTimeout(1500)
   const r={mid,full,used:before-await h.j('ammo'),seen,hp:await g.j('player.hp'),sent:await h.j('sent.map(m=>[m.t,m.k||m.w,m.n,m.p&&m.p.map(n=>+n.toFixed(1))])'),me:await h.j('camera.position.toArray().map(n=>+n.toFixed(1))')}
   console.log('    ',name,JSON.stringify(r))
   check('Starfall '+name+': charges, fires, both see the meteor',()=>assert.ok(full&&r.used===1&&seen))
   if(name!=='at the sky'&&name!=='just over their head')check('  and it hurts the rival ('+(100-r.hp)+')',()=>assert.ok(r.hp<=70,r.hp))
  }
  // Held from the countdown on, the trigger charges as soon as the match starts.
  await ready('-Math.atan2(1.5,8)');await h.q("window.lock0=Arena.locked;0")
  await h.q('Arena.locked=()=>true;shoot=true;0');await h.p.waitForTimeout(500);const held=await h.j('[shoot,LegendPowers.inspect().charge]')
  await h.q('Arena.locked=lock0;0');const goes=await h.until('LegendPowers.inspect().charge>=1',3000);await h.q('shoot=false;0')
  check('a trigger held through the countdown charges once it ends',()=>{assert.deepEqual(held,[true,0]);assert.ok(goes)})
  check('no errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
