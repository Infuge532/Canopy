// The two lobbies and the mode cards. Saves Checks/lobby-*.jpg.
// node build.cjs --out=Checks/Arena.html --qa && node lobby-realms-qa.cjs
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const failed=[],check=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)failed.push(n)}
;(async()=>{
 const {browser,all:[h],errors}=await openArena({names:['Juniper'],width:1440,height:900}),p=h.p
 const shown=id=>h.q(`!!$('${id}')?.getClientRects().length`)
 try{
  await h.q("Theatre.init();Theatre.home();0");await p.waitForTimeout(1500)
  // Hover back and forth; no preview may go black while its card resizes.
  await p.evaluate(()=>{window.dark=0;window.looks=0;const c=[...document.querySelectorAll('#theatreChoices canvas')];(function look(){for(const k of c){const s=document.createElement('canvas');s.width=s.height=8;const g=s.getContext('2d');g.drawImage(k,0,0,8,8);const d=g.getImageData(0,0,8,8).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i]+d[i+1]+d[i+2];looks++;if(n<64*3*4)dark++}requestAnimationFrame(look)})()})
  for(let i=0;i<9;i++){await p.hover('#'+['chooseJapan','chooseArena','chooseCanopy'][i%3]);await p.waitForTimeout(330)}
  const seen=await p.evaluate(()=>[dark,looks]);console.log('     dark frames',seen);check('cards never flash black',seen[0]===0&&seen[1]>40)
  await p.hover('#chooseJapan');await p.waitForTimeout(700);await h.shot('lobby-cards')
  check('one card open at a time',await p.evaluate(()=>[...document.querySelectorAll('#theatreChoices .th-card')].filter(c=>getComputedStyle(c).flexGrow>1.5).length)===1)
  await p.click('#chooseArena');await p.waitForTimeout(900)
  check('arena opens its own screen with no sign-in',await shown('lobbyPvpModes')&&await shown('lobbyMaps')&&!await shown('lobbyAuth')&&!await shown('lobbyNights'))
  await p.click('#lobbyPvpHost');check('arena asks for a name',(await p.textContent('#lobbyNotice')).includes('2–16'))
  await p.fill('#arenaName','Juniper');await p.fill('#arenaCode','x');await p.click('#lobbyPvpJoin')
  check('a bad code is explained',(await p.textContent('#lobbyNotice')).includes('room code'))
  await p.fill('#arenaCode','')
  for(const m of ['ring','sluice','outpost','yard','meridian','drydock','ruins']){await p.click(`#lobbyMaps [data-map=${m}]`);await p.waitForTimeout(650);await h.shot('lobby-arena-'+m)}
  for(const [w,t] of [[1920,1080],[1280,720],[900,560],[800,520]]){await p.setViewportSize({width:w,height:t});await p.waitForTimeout(500);await h.shot('lobby-arena-'+w);const o=await p.evaluate(()=>{const l=document.getElementById('lobby');return [l.scrollWidth-l.clientWidth,l.scrollHeight-l.clientHeight]});console.log('     arena overflow',w,o);check('no sideways scroll '+w,o[0]<=0)}
  await p.setViewportSize({width:1440,height:900})
  await p.click('#lobbyPvpBots');await h.until("!$('pvpRoom').hidden");await p.waitForTimeout(300)
  check('practice room opens on the picked map',await h.q("Arena.room.map==='ruins'&&Arena.room.players.get(0).name==='Juniper'"))
  await p.click('#pvpLeave');await p.waitForTimeout(300);check('leaving returns to the arena',await shown('lobbyPvpModes'))
  await p.click('#lobbyPvpHost');await h.until("!$('pvpRoom').hidden&&$('pvpCode').textContent.length===8")
  check('a room can be created',await h.q("Arena.room.isHost&&Arena.room.map==='ruins'"))
  await p.click('#pvpLeave');await p.waitForTimeout(300)
  await p.click('#lobbyModeBack');check('Modes goes back to the arena card',await p.evaluate(()=>document.activeElement.id)==='chooseArena')
  await p.click('#chooseCanopy');await p.waitForTimeout(900);check('canopy signs in',await shown('lobbyAuth')&&await shown('lobbyNights')&&!await shown('lobbyMaps'));await h.shot('lobby-canopy-auth')
  await p.fill('#lobbyNick','TestPilot');await p.fill('#lobbyPass','river-test-only');await p.click('#lobbyAuthSubmit');await h.until("!$('lobbyModes').hidden");await p.waitForTimeout(500);await h.shot('lobby-canopy')
  for(const [w,t] of [[1920,1080],[1280,720],[900,560],[800,520]]){await p.setViewportSize({width:w,height:t});await p.waitForTimeout(500);await h.shot('lobby-canopy-'+w);const o=await p.evaluate(()=>{const l=document.getElementById('lobby');return [l.scrollWidth-l.clientWidth,l.scrollHeight-l.clientHeight]});console.log('     canopy overflow',w,o);check('no sideways scroll '+w,o[0]<=0)}
  await p.setViewportSize({width:1440,height:900})
  await p.click('#lobbyJoin');await p.waitForTimeout(400);await h.shot('lobby-join');await p.click('#lobbyBack')
  await p.click('#previousGames');await p.waitForTimeout(400);await h.shot('lobby-saves');await p.click('#previousBack')
  await p.click('#lobbyHost');await h.until("$('lobbyRoomCode').textContent.length>5",8000);await p.waitForTimeout(300);await h.shot('lobby-host');check('duo code shows',await shown('lobbyInvitation'));await p.click('#lobbyCancel');await p.waitForTimeout(500)
  check('cancel returns to canopy',await shown('lobbyModes'))
  await p.click('#lobbySolo');check('solo starts',await h.until("state==='play'"))
  check('no page errors',!errors.length);if(errors.length)console.log(errors.slice(0,4))
 }finally{await browser.close()}
 assert.deepEqual(failed,[])
})().catch(e=>{console.error(e.message);process.exit(1)})
