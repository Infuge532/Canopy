// Two players meet through the arena screen itself: create, copy the code, join.
// node build.cjs --out=Checks/Arena.html --qa && node lobby-join-qa.cjs
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {browser,all:[h,g],errors}=await openArena()
 try{
  for(const c of [h,g]){await c.q("Theatre.init();Theatre.home();0");await c.p.click('#chooseArena');await c.p.fill('#arenaName',c.name)}
  await h.p.click('#lobbyMaps [data-map=yard]');await h.p.click('#lobbyPvpHost')
  assert.ok(await h.until("!$('pvpRoom').hidden&&/^[A-Z0-9]{8}$/.test($('pvpCode').textContent)"))
  await g.p.fill('#arenaCode',(await h.p.textContent('#pvpCode')).toLowerCase());await g.p.press('#arenaCode','Enter')
  assert.ok(await g.until("!$('pvpRoom').hidden&&Arena.room.players.size===2"))
  assert.equal(await g.q('Arena.room.map'),'yard');assert.deepEqual(errors,[]);console.log('ok   friend joins by code and gets the host\'s map')
  await h.p.click('#pvpLeave');assert.ok(await g.until("lobbyIsOpen()&&!$('lobbyPvpModes').hidden&&$('lobbyNotice').textContent.length>5"))
  console.log('ok   guest is told when the host leaves:',await g.p.textContent('#lobbyNotice'))
  await g.p.fill('#arenaCode','ZZZZZZZZ');await g.p.click('#lobbyPvpJoin');assert.ok(await g.until("!$('lobbyPvpModes').hidden&&$('lobbyNotice').textContent.length>5"))
  console.log('ok   wrong code:',await g.p.textContent('#lobbyNotice'))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
