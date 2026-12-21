// The final-kill replay flies the real round: from where it left to where it hit,
// and shot rivals keep their bullet holes. Two linked copies, 1v1 on Sluice.
// node build.cjs --out=Checks/Arena.html --qa && node final-shot-qa.cjs
const {openArena,joinRoom}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const failed=[],check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed.push(n);console.log('FAIL '+n+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
;(async()=>{
 const {browser,all,errors}=await openArena({file:process.argv[2]||'Checks/Arena.html',wire:{delay:30}}),[h,g]=all,each=f=>Promise.all(all.map(f))
 const fight=()=>each(c=>c.until("state==='play'&&Match.round&&Match.round.phase==='fight'&&!Match.frozen()&&player.hp===100",15000))
 try{
  await joinRoom(all)
  await h.p.locator('#pvpDuel').click();await h.p.locator('#pvpSluice').click();await g.until("Arena.room.map==='sluice'&&Arena.room.mode==='duel'")
  for(const c of all)await c.p.locator('#pvpReady').click();await h.until("$('pvpReady').textContent==='Start match'");await h.p.locator('#pvpReady').click()
  await h.q("Arena.room.score[0]=Match.TO-1;0");await fight()
  for(const [c,u,w2,f] of [[h,-3.4,12.6,0],[g,-3.4,7.6,Math.PI]])await c.q(`place(player,SLUICE.x+${u},SLUICE.z+${w2});yaw=${f};pitch=0;0`)
  await h.p.waitForTimeout(700);await h.q("aim=true;0");await h.p.waitForTimeout(500)
  // Low, at the hips: well away from the middle of the chest.
  const aim=setInterval(()=>h.q("{const e=Arena.foes()[0];if(e){const q=e.root.position.clone().add(new V(0,.86,0)).sub(camera.position);yaw=Math.atan2(-q.x,-q.z);pitch=Math.atan2(q.y,Math.hypot(q.x,q.z))}};0").catch(()=>{}),40)
  const fire=setInterval(()=>h.q("inputAction('Mouse0',true);inputAction('Mouse0',false);0").catch(()=>{}),90)
  let holes=0;const peek=setInterval(()=>h.q("Arena.foes()[0]?.wounds?.length||0").then(n=>{holes=Math.max(holes,n)}).catch(()=>{}),50)
  const over=await each(c=>c.until("Match.showing",12000));clearInterval(aim);clearInterval(fire);clearInterval(peek)
  check('the last kill ends the match',()=>assert.ok(over.every(Boolean)))
  check('shots leave bullet holes on the rival',()=>assert.ok(holes>=1,'holes '+holes))
  await each(c=>c.until("Match.show?.bullet?.phase==='lead'&&Match.show.bullet.t>.5",20000));await each((c,i)=>c.shot('final-lead-'+i))
  const got=await each(c=>c.until("Match.show?.bullet?.phase==='fly'",20000))
  check('both machines reach the slow round',()=>assert.ok(got.every(Boolean)))
  const r=await each(c=>c.j(`(()=>{const s=Match.show,B=s.bullet,vic=s.victim===Arena.me?Arena.double():Arena.room.players.get(s.victim).avatar
   const c=vic.root.position.clone().add(new V(0,1.32,0)),p=B.hit?.p?new V(...B.hit.p):null,o=B.shot?.o?new V(...B.shot.o):null
   return {anchor:!!B.spot,hitP:!!p,toHit:p?+B.to.distanceTo(p).toFixed(3):null,toChest:+B.to.distanceTo(c).toFixed(3),y:+(B.to.y-vic.root.position.y).toFixed(2),fromO:o?+B.from.distanceTo(o).toFixed(3):null}})()`))
  console.log('     ',JSON.stringify(r))
  check('the replay round lands where it really hit',()=>r.forEach(v=>{assert.ok(v.hitP);assert.ok(v.toHit<.45,'off by '+v.toHit)}))
  check('it follows the real hit, not a fixed chest point',()=>r.forEach(v=>assert.ok(v.anchor,JSON.stringify(v))))
  check('the replay round leaves from where it really left',()=>r.forEach(v=>assert.ok(v.fromO!==null&&v.fromO<1.2,JSON.stringify(v))))
  await each((c,i)=>c.shot('final-fly-'+i))
  await each(c=>c.until("Match.show?.bullet?.phase==='fall'",20000));await each(c=>c.p.waitForTimeout(400))
  const after=await each(c=>c.j("(()=>{const s=Match.show,vic=s.victim===Arena.me?Arena.double():Arena.room.players.get(s.victim).avatar;return vic.wounds.length})()"))
  console.log('      holes in the replay',JSON.stringify(after));check('the replayed hit leaves its hole',()=>assert.ok(after.every(n=>n>=1)))
  await each((c,i)=>c.shot('final-fall-'+i))
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 console.log(failed.length?failed.length+' failed':'final shot: every check passed');process.exit(failed.length?1:0)
})()
