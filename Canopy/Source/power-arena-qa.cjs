// Every legendary and mythic power in a real 1v1 between two linked copies.
// node build.cjs --out=Checks/Arena.html --qa && node power-arena-qa.cjs
const assert=require('node:assert/strict'),{openArena,joinRoom,startMatch}=require('./arena-harness.cjs')
let bad=0;const check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){bad++;console.log('FAIL '+n+'  '+String(e.message).slice(0,300))}}
;(async()=>{
 const {browser,all,errors}=await openArena(),[h,g]=all
 try{
  await joinRoom(all);await h.shot('power-room')
  await startMatch(all)
  await h.q('{const l=Arena.room.link,f=l.send;window.sent=[];l.send=(m,id)=>{if(m.t==="hit")sent.push([m.w,m.n,m.head,+elapsed.toFixed(2)]);f(m,id)}}0')
  // Two open spots about 5 m apart with a clear line between them.
  const S=await h.j(`(()=>{for(const [x,z] of Arena.spots)for(let k=0;k<24;k++){const t=k*TAU/24,X=x+5*cos(t),Z=z+5*sin(t),y=stairY(x,z);if(hypot(X-Arena.C.x,Z-Arena.C.z)>26||abs(stairY(X,Z)-y)>.3)continue
   const o=new V(x,y+1.2,z),d=new V(cos(t),0,sin(t));if(obstacle(o,d,5)>4.9&&travelClear(X,stairY(X,Z),Z,1.6,false)&&travelClear((x+X)/2,y,(z+Z)/2,1.6,false))return [[x,z],[X,Z]]}})()`)
  const face=(a,b)=>`Math.atan2(${a[0]-b[0]},${a[1]-b[1]})`
  let lastLife=-1
  const ready=async gun=>{
   await Promise.all([h.until('player.hp>0&&!collapse'),g.until('player.hp>0&&!collapse')])
   await g.q(`LegendPowers.reset();place(player,${S[1]});yaw=${face(S[1],S[0])};pitch=0;player.hp=100;0`)
   await h.q(`LegendPowers.reset();place(player,${S[0]});yaw=${face(S[0],S[1])};pitch=0;player.hp=100;reload=swap=fireWait=0;Arsenal.give(${gun});chooseVariant(${gun});ammo=propCapacity[${gun}];0`)
   const life=await g.j('[Arena.life,elapsed]');if(life[0]!==lastLife){lastLife=life[0];await g.until('elapsed>'+(life[1]+1.7))}
   await h.until('Arena.foes().length===1&&swap<=0')
   await h.until(`hypot(Arena.foes()[0].root.position.x-(${S[1][0]}),Arena.foes()[0].root.position.z-(${S[1][1]}))<.3`)
  }
  const aim=async()=>{await h.q('{const c=Arena.foes()[0].chest.getWorldPosition(new V());c.y-=.16;const t=c.sub(camera.position);yaw=Math.atan2(-t.x,-t.z);pitch=Math.atan2(t.y,hypot(t.x,t.z))}0');await h.until('weaponSpring.direction().angleTo(new V(0,0,-1).applyEuler(new T.Euler(pitch,yaw,0,"YXZ")))<.012',4000)}
  const fire=()=>h.q('fireWait=0;shoot=true;attack();shoot=false;0')
  const hp=()=>g.j('player.hp')

  await ready(32);await aim();await fire()
  let r=await g.until('LegendPowers.slowOf(player)<1',3000);check('Frostbite slows the rival',()=>assert.ok(r))
  r=await h.j('LegendPowers.inspect().cold');check('Frostbite paints the rival for the shooter',()=>assert.equal(r,1));await h.shot('power-frost');await g.shot('power-frost-victim')
  r=await g.until('LegendPowers.slowOf(player)===1',5000);check('the frost wears off',()=>assert.ok(r))

  await ready(33);await h.q('player.hp=40;0');await aim();await fire();r=await h.j('player.hp');check('Bloodmoon heals the shooter',()=>assert.ok(r>44&&r<47,r))

  await ready(34);for(let i=0;i<4;i++){await g.q('player.hp=100;0');await aim();await fire();await h.p.waitForTimeout(130)}
  await h.shot('power-storm')
  await g.p.waitForTimeout(300);r=await hp();check('Stormcaller: the fourth hit brings lightning ('+(100-r)+')',()=>assert.ok(100-r>=40&&100-r<=62,r))
  r=await h.j('LegendPowers.inspect().count');check('  and the count starts over',()=>assert.equal(r,0))

  await ready(35);
  const at=await g.j('player.root.position.toArray()');await h.q(`LegendPowers.stick(new V(${(S[0][0]+S[1][0])/2},stairY(${S[1]})+1,${(S[0][1]+S[1][1])/2}),null,35);0`);r=await g.until('LegendPowers.inspect().holes===1',3000);check('Singularity opens on both screens',()=>assert.ok(r))
  await g.until('LegendPowers.inspect().holes===0||player.root.position.distanceTo(new V('+at+'))>1.2',2400);await h.shot('power-hole');
  await g.until('LegendPowers.inspect().holes===0',6000);await g.p.waitForTimeout(300);const to=await g.j('player.root.position.toArray()');
  check('Singularity drags the rival ('+Math.hypot(to[0]-at[0],to[2]-at[2]).toFixed(1)+' m)',()=>assert.ok(Math.hypot(to[0]-at[0],to[2]-at[2])>1.2))
  r=await g.j('[player.hp,Arena.room.players.get(1).deaths]');check('Singularity hurts',()=>assert.ok(r[0]<100||r[1]>0,r.join()))

  await ready(15);await h.q('sent.length=0;0');await aim();await fire();r=await g.until('LegendPowers.inspect().charges===1&&player.hp<100',2500)?1:0;const first=await hp();if(!r)console.log('     ',await g.q('JSON.stringify([player.hp,Arena.life,LegendPowers.inspect()])'),await h.q('JSON.stringify([ammo,propIndex,LegendPowers.inspect(),Arena.foes().length])'))
  check('Leviathan sticks, seen by the rival',()=>{assert.equal(r,1);assert.ok(first>0&&first<100,first)})
  await h.shot('power-charge');await g.until('LegendPowers.inspect().charges===0',4000);await g.p.waitForTimeout(400);r=await hp();check('  and blows up ('+first+' to '+r+')',()=>assert.ok(r<first-25))

  await ready(12);await h.q('ammo=1;0');await h.q('pitch=0;yaw+=.2;0');await fire();await g.until('player.hp<100',2000);r=await hp();await h.p.waitForTimeout(150);await h.shot('power-breath')
  check('Dragonbreath breathes fire ('+(100-r)+')',()=>assert.ok(100-r>=25));await g.p.waitForTimeout(2200);const burnt=await hp();check('  and the rival burns on ('+burnt+')',()=>assert.ok(burnt<r||burnt===0))

  for(const [gun,look,name] of [[14,null,'Wraith'],[13,1,'Eclipse'],[11,2,'Tempest'],[32,4,'Frostbite kill']]){
   await ready(gun);await g.q('player.hp=5;0');await aim();await fire();r=await h.until('[...Arena.others()][0].avatar.hp<=0',4000);check(name+' kills',()=>assert.ok(r))
   if(look){await h.p.waitForTimeout(500);r=await h.j('Arena.others()[0].avatar.legend');check(name+' changes the body',()=>assert.equal(r,look));await h.shot('power-body'+gun)
    await h.until('Arena.foes().length===1',8000);r=await h.j('Arena.others()[0].avatar.legend');check('  and the next life looks normal',()=>assert.equal(r,0))}
   else{r=await h.j('LegendPowers.inspect().ghost');check('Wraith: the killer turns invisible',()=>assert.ok(r>0));r=await g.until('LegendPowers.inspect().ghosts===1',2500);check('  on the rival’s screen too',()=>assert.ok(r));r=await g.until('LegendPowers.inspect().ghosts===0',5000);check('  and it ends',()=>assert.ok(r))}
  }
  check('no errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
