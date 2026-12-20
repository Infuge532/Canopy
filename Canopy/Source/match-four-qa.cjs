// Duel with two a side: the first one down watches the team-mate, the round goes
// on, and a paused player does not hold anything up.
const {openArena,joinRoom}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const failed=[],check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed.push(n);console.log('FAIL '+n+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
;(async()=>{
 const {browser,all,errors}=await openArena({file:process.argv[2]||'Checks/Arena.html',names:['Juniper','Rowan','Maple','Cedar'],width:960,height:600}),[h]=all,each=f=>Promise.all(all.map(f))
 const kill=(v,k)=>v.q(`Arena.wound(400,Arena.others().find(p=>p.name==='${k.name}'),{w:7,head:false});0`)
 const fight=()=>each(c=>c.until("state==='play'&&Match.round?.phase==='fight'&&!Match.frozen()&&player.hp===100",20000))
 try{
  for(const c of all)await c.q('prefs.cap=20;prefs.immortal=false;0')
  await h.q("startBasin('pvp-host','','Juniper');0");await h.until("!$('pvpRoom').hidden&&$('pvpCode').textContent.length===8&&!$('pvpCode').textContent.includes('·')")
  await h.p.locator('#pvpTwo').click();const code=await h.p.locator('#pvpCode').textContent();for(const c of all.slice(1)){await c.q(`startBasin('pvp-join','${code}','${c.name}');0`);await c.until("!$('pvpRoom').hidden")}
  await h.until('Arena.room.players.size===4');await h.p.locator('#pvpDuel').click();await h.p.locator('#pvpSluice').click();await each(c=>c.until("Arena.room.mode==='duel'&&Arena.room.map==='sluice'"));await h.shot('room4')
  for(const c of all)await c.p.locator('#pvpReady').click();await h.until("$('pvpReady').textContent==='Start match'");await h.p.locator('#pvpReady').click();await fight()
  const at=await each(c=>c.j("[Arena.room.players.get(Arena.me).team,player.root.position.x-SLUICE.x,player.root.position.z-SLUICE.z].map(v=>+v.toFixed(1))"));console.log('     places',JSON.stringify(at))
  check('four different places, each team at its own end',()=>{assert.equal(new Set(at.map(v=>v.join())).size,4);for(const a of at)for(const b of at)assert.equal(a[0]===b[0],Math.sign(a[2])===Math.sign(b[2]))})
  const team=t=>all.filter((c,i)=>at[i][0]===t),[a,b]=team(0),[x,y]=team(1)
  await kill(a,x);const up=await a.until("$('toast').textContent.startsWith('Watching')&&!DeathView.view",6000);await a.p.waitForTimeout(400);await a.shot('duel-watch');const on=await a.j(`[camera.position.distanceTo(Arena.others().find(p=>p.name==='${b.name}').avatar.root.position),DeathView.faint.x,+$('blackout').style.opacity,Match.round.phase]`);console.log('     watching',JSON.stringify(on))
  check('the first one down watches the team-mate, eyes open, round still on',()=>{assert.ok(up);assert.ok(on[0]<4);assert.deepEqual(on.slice(1),[0,0,'fight'])})
  await y.q("showMenu('paused');0");await kill(b,x);const won=await Promise.all([a,b,x].map(c=>c.until("Match.show?.kind==='round'")));check('the round ends when the second one falls',()=>assert.ok(won.every(Boolean)))
  const sc=await h.j('Arena.room.score');check('one point, to the right side',()=>assert.deepEqual(sc,[0,1]))
  await each(c=>c.until("Match.round.n===2&&player.hp===100&&!collapse"));check('everyone is back for the next round',()=>0)
  // Someone paused when the match ends still gets the end of it.
  await h.q("Arena.room.score[1]=Match.TO-1;0");await Promise.all([a,b,x].map(c=>c.until("!Match.frozen()")));await kill(a,x);await kill(b,x)
  const end=await each(c=>c.until("!$('matchButtons').hidden",15000));await x.shot('end4-win');await a.shot('end4-lose');check('all four reach the end screen, the paused one too',()=>assert.ok(end.every(Boolean)))
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 if(failed.length)process.exit(1);console.log('four player duel checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
