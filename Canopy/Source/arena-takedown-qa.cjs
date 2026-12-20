// Takedowns on three screens at once: the attacker's, the victim's and an
// onlooker's, with one-way delay added. `--photos` saves pictures instead.
// node build.cjs --out=Checks/Arena.html --qa && node arena-takedown-qa.cjs
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const photos=process.argv.includes('--photos'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,260))}}
const lane="(()=>{const flat=(x,z,y,m)=>{const b=Arena.bound(x,z);return b[0]===x&&b[1]===z&&Math.abs(stairY(x,z)-y)<m&&travelClear(x,stairY(x,z),z,1.6,false)};for(let i=0;i<9000;i++){const x=-24+(i%97)*.5,z=-14+Math.floor(i/97)*.5,y=stairY(x,z);if(y<.1||!flat(x+2.6,z+1,y,.5))continue;let ok=true;for(let a=-2;a<=2&&ok;a++)for(let k=-7;k<=1&&ok;k++)ok=flat(x+a*.5,z+k*.5,y,.25);if(ok&&obstacle(new V(x,y+.45,z-1.2),new V(0,0,-1),2)>1.9&&obstacle(new V(x+2.6,y+1.5,z+1),new V(-2.6,-.3,-1.6).normalize(),3)>2.6)return [x,z]}return null})()"
const recorder=`(()=>{window.rec=[];const P=b=>{b.root.updateMatrixWorld(true);return b.chest.getWorldPosition(new V()).toArray()};const f=()=>{const s=DuelKills.scene;if(s){if(window.stopAt!==undefined&&s.u>=window.stopAt){s.began=1e15;window.heldAt=s.u;state='paused';window.stopAt=undefined;window.stopped=true}else if(s.local>.16)window.rec.push({w:performance.timeOrigin+performance.now(),u:s.u,t:s.t,kind:s.kind||'throat',own:s.own,k:P(s.k),v:s.dead?null:P(s.a),knife:heldKnife(s.k).visible,seen:[s.k.root.visible,s.a.root.visible]})}requestAnimationFrame(f)};f()})()`
const lerpAt=(list,w,key)=>{const i=list.findIndex(r=>r.w>=w);if(i<1||!list[i][key]||!list[i-1][key])return null;const a=list[i-1],b=list[i],q=(w-a.w)/(b.w-a.w||1);return Array.isArray(a[key])?a[key].map((v,j)=>v+(b[key][j]-v)*q):a[key]+(b[key]-a[key])*q}
;(async()=>{
 const wire={delay:0},{browser,all,errors}=await openArena({names:['Juniper','Rowan','Maple'],width:960,height:600,wire})
 try{
  const [h]=all,by=n=>all.find(c=>c.name===n),each=f=>Promise.all(all.map(f))
  await h.q("startBasin('pvp-host','','Juniper');0");await h.until("!$('pvpRoom').hidden&&!$('pvpCode').textContent.includes('·')")
  await h.p.locator('#pvpTwo').click();const code=await h.p.locator('#pvpCode').textContent()
  for(const c of all.slice(1)){await c.q(`startBasin('pvp-join','${code}','${c.name}');0`);await c.until("!$('pvpRoom').hidden")}
  await each(c=>c.q('prefs.cap=40;prefs.immortal=false;0'))
  await h.until('Arena.room.players.size===3');await startMatch(all);await each(c=>c.q(recorder+';0'))
  const team=await h.j("[...Arena.room.players.values()].map(p=>[p.name,p.team])"),[x,z]=await h.j(lane),side=Object.fromEntries(team)
  const foeOf=c=>all.filter(o=>side[o.name]!==side[c.name])
  const av=n=>`[...Arena.room.players.values()].find(p=>p.name==='${n}').avatar`
  const alive=()=>each(c=>c.until("player.hp===100&&!collapse&&!DuelKills.scene&&state==='play'&&elapsed-Arena.born>1.7",12000))
  // The victim stands facing away, the attacker a step behind, the third looks on.
  const set=async(k,v,o)=>{
   await alive()
   await v.q(`place(player,${x},${z-1.2});yaw=0;pitch=0;0`);await k.q(`place(player,${x},${z});yaw=0;pitch=0;weapon=1;swap=0;fireWait=0;0`)
   if(o)await o.q(`place(player,${x+2.6},${z+1});yaw=${Math.atan2(2.6,1.6)};pitch=-.12;0`)
   for(const c of all)for(const [n,zz] of [[k.name,z],[v.name,z-1.2]])if(c.name!==n)await c.until(`Math.hypot(${av(n)}.root.position.x-(${x}),${av(n)}.root.position.z-(${zz}))<.12&&Math.abs(Math.sin(${av(n)}.root.rotation.y))<.05`)
   await each(c=>c.q('window.rec.length=0;0'))
  }
  const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',')
  const cases=photos?(only||['throat','neckspin','wall','sweep']).map(m=>[m,0]):[['throat',0],['neckspin',0],['sweep',0],['throat',100],['neckspin',200],['sweep',200]]
  let turn=0
  for(const [move,delay] of cases){
   wire.delay=delay
   // Attackers take turns, so the host and the guests each get to do it.
   const k=photos?by('Rowan'):all[turn++%3],v=foeOf(k)[0],o=all.find(c=>c!==k&&c!==v)
   await set(k,v,o);await h.q(`DuelKills.next='${move}';0`)
   if(move==='wall'){ // needs a wall in front of him
    const w=await h.j("(()=>{for(let i=0;i<9000;i++){const x=-24+(i%97)*.5,z=-12+Math.floor(i/97)*.5;if(!Arena.bound(x,z)||Arena.bound(x,z)[0]!==x)continue;for(let k=0;k<8;k++){const r=k*TAU/8,f=new V(-sin(r),0,-cos(r)),O=new V(x,stairY(x,z),z),p=O.clone().addScaledVector(f,-1.1);if(!travelClear(O.x,O.y,O.z,1.7,false)||!travelClear(p.x,stairY(p.x,p.z),p.z,1.7,false)||Math.abs(stairY(p.x,p.z)-O.y)>.1)continue;if(sceneSetup('wall',{root:{position:O,rotation:{y:r}}},p,r)&&obstacle(O.clone().add(new V(0,1.2,0)),f.clone().applyAxisAngle(upAxis,2),3)>2.9)return [x,z,p.x,p.z,r]}}return null})()")
    if(!w){console.log('     no wall found');continue}
    await v.q(`place(player,${w[0]},${w[1]});yaw=${w[4]};0`);await k.q(`place(player,${w[2]},${w[3]});yaw=${w[4]};weapon=1;0`)
    for(const c of all)for(const [n,a,b] of [[k.name,w[2],w[3]],[v.name,w[0],w[1]]])if(c.name!==n)await c.until(`Math.hypot(${av(n)}.root.position.x-(${a}),${av(n)}.root.position.z-(${b}))<.12`)
    await h.q(`DuelKills.next='wall';0`)
   }
   await k.until('!!DuelKills.target()',4000)
   if(photos){
    // The onlooker films from the side, gun out of the way.
    await o.q(`{const a=${av(v.name)},k=${av(k.name)},c=a.root.position.clone().lerp(k.root.position,.5),d=a.root.position.clone().sub(k.root.position).setY(0).normalize();let best=-1;for(const i of [1,-1,.7,-.7,1.3,-1.3]){const n=d.clone().applyAxisAngle(upAxis,i*PI/2),f=c.clone().add(new V(0,1.2,0)),r=Math.min(2.7,obstacle(f,n,3)-.3)-.5*fieldHealth.leafCover(f,f.clone().addScaledVector(n,2.5));if(r>best){best=r;place(player,c.x+n.x*Math.max(1.6,r),c.z+n.z*Math.max(1.6,r))}}updatePlayer(0);const q=c.clone().add(new V(0,.95,0)).sub(camera.position);yaw=Math.atan2(-q.x,-q.z);pitch=Math.atan2(q.y,Math.hypot(q.x,q.z));overlay.visible=false};0`)
    const stops=move==='throat'?[.45,.95]:[.6,1.15]
    await each(c=>c.q('window.stopAt='+stops[0]+';window.stopped=false;0'))
    await k.q("inputAction('Mouse0',true);inputAction('Mouse0',false);0")
    for(const [i,s] of stops.entries()){
     await each(c=>c.until('window.stopped===true',4000));await each(c=>c.q('refreshWorld=true;0'))
     for(const [c,n] of [[k,'killer'],[v,'victim'],[o,'onlooker']]){await c.p.waitForTimeout(120);await c.shot(`td-${move}-${i}-${n}`)}
     await each(c=>c.q(`window.stopped=false;window.stopAt=${stops[i+1]??'undefined'};if(DuelKills.scene)DuelKills.scene.began=performance.now()-window.heldAt*1000;state='play';0`))
    }
    await v.until('!!collapse',4000);await v.until('collapse?.time>.5');await v.shot(`td-${move}-2-victim`);await o.shot(`td-${move}-2-onlooker`)
    await k.q("weapon=2;0");continue
   }
   const was=(await h.j('Arena.room.score')).join()
   await k.q("inputAction('Mouse0',true);inputAction('Mouse0',false);0")
   const died=await v.until('player.hp<=0&&!!collapse',5000)
   await each(c=>c.until('!DuelKills.scene',5000))
   const [rk,rv,ro]=await Promise.all([k,v,o].map(c=>c.j('window.rec')))
   const label=`${move} by ${k===h?'the host':'a guest'}, ${delay} ms each way`
   let worst=0,clock=0,n=0,where=''
   for(const r of rk){for(const other of [rv,ro])for(const part of ['k','v']){const q=lerpAt(other,r.w,part),mine=r[part];if(!q||!mine)continue;n++;const off=Math.hypot(...mine.map((v,i)=>v-q[i]));if(off>worst){worst=off;where=part+(other===rv?' victim':' onlooker')+' at '+r.u.toFixed(2)};clock=Math.max(clock,Math.abs(lerpAt(other,r.w,'u')-r.u))}}
   const len=rk.length?rk.at(-1).u:0
   console.log(`     ${label}: frames ${[rk,rv,ro].map(r=>r.length)}, clocks within ${(clock*1000).toFixed(0)} ms, bodies within ${(worst*100).toFixed(1)} cm (${where}), ${len.toFixed(2)} s`)
   check(label+': plays on all three screens',()=>{assert.ok(died);for(const r of [rk,rv,ro]){assert.ok(r.length>8);assert.ok(r.every(f=>f.kind===move));assert.ok(r.some(f=>f.knife))}assert.ok(rv.every(f=>f.seen[0])&&ro.every(f=>f.seen[0]&&f.seen[1]))})
   check(label+': the bodies match',()=>{assert.ok(n>20);assert.ok(worst<.3,worst.toFixed(3))})
   check(label+': under 1.85 s and scored once',()=>assert.ok(len<1.9))
   await h.until(`Arena.room.score.join()!=='${was}'`);const now=await h.j('Arena.room.score');check(label+': one kill',()=>assert.equal(now[0]+now[1],was.split(',').reduce((a,b)=>a+ +b,0)+1))
   await k.until("overlay.visible&&!$('hud').hidden",3000);await k.q("weapon=2;0")
   const clean=await v.until("player.hp===100&&!collapse&&overlay.visible&&!$('hud').hidden",9000);check(label+': the victim comes back with a clean view',()=>assert.ok(clean))
  }
  if(!photos){
   // The attacker is shot before the knife is in: the victim walks away.
   wire.delay=60
   const k=by('Juniper'),v=foeOf(k)[0],o=all.find(c=>c!==k&&c!==v),shooter=`[...Arena.room.players.values()].find(p=>p.name==='${v.name}')`
   await set(k,v,o);await h.q("DuelKills.next='throat';0");await k.until('!!DuelKills.target()',4000)
   await k.q("inputAction('Mouse0',true);inputAction('Mouse0',false);0");await k.until('DuelKills.scene?.u>.2');await k.q(`Arena.wound(400,${shooter},{w:0});0`)
   await each(c=>c.until('!DuelKills.scene',4000));const free=await v.j("[player.hp,overlay.visible,!!collapse,$('hud').hidden]"),dead=await k.q('player.hp')
   check('killing the attacker early frees the victim',()=>{assert.equal(dead,0);assert.deepEqual(free,[100,true,false,false])})
   // An onlooker sees a hit land.
   await alive();await v.q(`place(player,${x},${z-1.2});0`);await o.q(`window.sawHit=false;(()=>{const f=()=>{if(!Arena.room)return;const a=${av(v.name)};if(a?.reaction>0)window.sawHit=true;requestAnimationFrame(f)};f()})();0`)
   await k.q(`{const a=${av(v.name)};Arena.strike(a,41,a.chest.getWorldPosition(new V()),null,7,false)};0`);const saw=await o.until('window.sawHit===true',3000);check('an onlooker sees the flinch from a hit',()=>assert.ok(saw))
   // From the front, nothing but an ordinary stab.
   await set(k,v,o);await v.q('yaw=PI;0');await k.until(`Math.cos(${av(v.name)}.root.rotation.y)<-.9`);const front=await k.q('!!DuelKills.target()');check('no takedown from the front',()=>assert.equal(front,false))
   // A refused request still lands as a stab.
   await v.q('yaw=0;0');await k.until('!!DuelKills.target()');await h.q("window.keep=travelClear;travelClear=()=>false;0")
   await k.q("fireWait=0;inputAction('Mouse0',true);inputAction('Mouse0',false);0");const hurt=await v.until('player.hp<100',4000),scene=await v.q('!!DuelKills.scene');await h.q('travelClear=window.keep;0')
   check('with no room for one, the stab still counts',()=>assert.ok(hurt&&!scene))
   // The attacker leaves in the middle.
   const g=by('Maple'),w=foeOf(g)[0],t=all.find(c=>c!==g&&c!==w);await set(g,w,t);await h.q("DuelKills.next='throat';0");await g.until('!!DuelKills.target()',4000)
   await g.q("fireWait=0;inputAction('Mouse0',true);inputAction('Mouse0',false);0");await w.until('DuelKills.scene?.u>.15');await g.q('toBasinMenu();0')
   const ok=await w.until("!DuelKills.scene",4000),hp=await w.q('player.hp');check('the attacker leaving frees the victim',()=>{assert.ok(ok);assert.equal(hp,100)})
  }
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 if(failed.length)process.exit(1);console.log('takedown checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
