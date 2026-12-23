// A PvP map and Mission 3 in one sitting: neither may leave its light, camera,
// walls or people behind for the other.
// node build.cjs --out=Checks/Arena.html --qa && node cross-mission-qa.cjs [qa build] [map,map]
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const failed=[],check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed.push(n);console.log('FAIL '+n+'  '+String(e.message).replace(/\s+/g,' ').slice(0,400))}}
;(async()=>{const {browser,all,errors}=await openArena({file:process.argv[2]||'Checks/Arena.html',names:['Juniper'],width:1280,height:720}),c=all[0]
// Daylight moves on between the two looks, so colours may differ by a hair.
const tint=(a,b)=>Math.max(...[0,2,4].map(i=>Math.abs(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16))))
const wait=ms=>c.p.waitForTimeout(ms)
const look="({mood:grade.uniforms.mood.value.x,cam:camStyle(),own:prefs.cameraStyle,env:scene.environment?.uuid,gun:overlay.environment?.uuid,ei:scene.environmentIntensity,den:scene.fog.density,fog:scene.fog.color.getHexString(),walls:compound.length,solids:solids.length,mango:Mango.active,campaign:!!Campaign.active,pvp:!!basin?.pvp})"
const mission=async()=>{await c.q("$('lobby').hidden=true;Campaign.start({mission:DATA.missions.find(m=>m.id==='mango'),difficulty:1,mode:'restart'});0");const on=await c.until("state==='play'&&Mango.active",60000);await c.q('Campaign.skipNow();0');await wait(1500);const v=await c.j(look);return {on,...v}}
const leaveMission=async()=>{await c.q("state='play';Campaign.exit?Campaign.exit():Campaign.stop();0");await wait(500)}
// Through the menus, as a player goes: mode card, map, practice, ready.
const arena=async map=>{c.p.setDefaultTimeout(40000);if(await c.p.isVisible('#theatreBack')&&!await c.p.isVisible('#chooseArena')){await c.p.click('#theatreBack');await wait(700)}await c.p.click('#chooseArena');await wait(700);await c.p.fill('#arenaName','Juniper');await c.p.click(`#lobbyMaps [data-map=${map}]`);await c.p.click('#lobbyPvpBots');await c.until("!$('pvpRoom').hidden&&Arena.room.players.size===2");await c.p.click('#pvpReady');await wait(300);if(await c.q("Arena.room.phase!=='play'"))await c.p.click('#pvpReady');const on=await c.until(`state==='play'&&Arena.room.phase==='play'&&MapMood.ready&&MapMood.id==='${map}'`,40000);await wait(1500);const v=await c.j(look);return {on,...v,menu:await c.q("['lobby','theatre'].some(k=>$(k)?.getClientRects().length>0)")}}
const leaveArena=async()=>{await c.q('Arena.close();0').catch(()=>{});await c.q('endBasin?.();0').catch(()=>{});await wait(500)}
try{
 await c.q('prefs.immortal=true;0')
 const first=await mission();check('Mission 3 starts',()=>assert.ok(first.on&&first.mango&&!first.mood));await c.shot('cross-mission-before-'+(process.argv[3]||'all'));await leaveMission()
 for(const map of (process.argv[3]||'ring,yard').split(',')){
  const a=await arena(map);await c.shot('cross-'+map);check(map+' after the mission: own light, body camera, no mission left on',()=>{assert.ok(a.on);assert.equal(a.mood,1);assert.equal(a.cam,2);assert.equal(a.mango,false);assert.equal(a.campaign,false);assert.equal(a.menu,false,'a menu is over the match')})
  await leaveArena()
  const m=await mission();await c.shot('cross-mission-after-'+map)
  check('Mission 3 after '+map+' looks and is built as it was',()=>{assert.ok(m.on);for(const k of ['mood','env','gun'])assert.equal(m[k],first[k],k);assert.ok(tint(m.fog,first.fog)<=4,'fog '+m.fog+' '+first.fog);assert.equal(m.cam,m.own);assert.equal(m.pvp,false);for(const k of ['ei','den'])assert.ok(Math.abs(m[k]/first[k]-1)<.05,k+' '+m[k]+' '+first[k])})
  console.log('     walls',first.walls,'->',m.walls,' solids',first.solids,'->',m.solids)
  await leaveMission()
 }
 check('no page errors',()=>assert.deepEqual(errors.slice(0,4),[]))
}catch(e){console.log('FAIL stopped: '+String(e.stack).slice(0,700),errors.slice(0,3));failed.push('run')}
finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);console.log(failed.length?failed.length+' failed':'cross checks passed');process.exit(failed.length?1:0)}})()
