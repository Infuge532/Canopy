// Duel mode on Sluice, the loadout screen and the win sequence, by two linked copies.
// node build.cjs --out=Checks/Arena.html --qa && node match-qa.cjs
const {openArena,joinRoom}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const failed=[],check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed.push(n);console.log('FAIL '+n+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
;(async()=>{
 const {browser,all,errors}=await openArena({file:process.argv[2]||'Checks/Arena.html',wire:{delay:30}}),[h,g]=all,each=f=>Promise.all(all.map(f))
 const ready=async()=>{for(const c of all)await c.p.locator('#pvpReady').click();await h.until("$('pvpReady').textContent==='Start match'");await h.p.locator('#pvpReady').click()}
 // The guest or host goes down, as if the other one had shot them.
 const kill=(v,k,w=7)=>v.q(`Arena.wound(400,Arena.others().find(p=>p.name==='${k.name}'),{w:${w},head:false});player.hp`)
 const fight=()=>each(c=>c.until("state==='play'&&Match.round&&Match.round.phase==='fight'&&!Match.frozen()&&player.hp===100",15000))
 try{
  await joinRoom(all)
  // ---- the room
  await h.p.locator('[data-pvp=slot1]').click();await h.p.locator('[data-pvp=gun9]').hover();await h.p.waitForTimeout(250)
  const cmp=await h.j("[[...document.querySelectorAll('#pvpStats em')].map(e=>e.textContent),$('pvpBigName').textContent]");console.log('     compared',JSON.stringify(cmp));check('hovering compares with the gun in the slot',()=>assert.ok(cmp[0].filter(Boolean).length>=4))
  await h.p.locator('[data-pvp=gun9]').click();const p=await h.j("JSON.parse(localStorage.getItem('canopy-arena-loadout'))");check('a slot takes the gun that is clicked',()=>assert.equal(p[1],9))
  for(const [w,t] of [[1280,720],[900,560],[1440,900],[1920,1080]]){
   await h.p.setViewportSize({width:w,height:t});await h.p.waitForTimeout(120)
   const m=await h.p.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),small=[];for(const e of document.querySelectorAll('#pvpRoom *'))if(e.childElementCount===0&&e.textContent.trim()&&e.offsetParent&&parseFloat(getComputedStyle(e).fontSize)<16)small.push(e.className||e.id||e.tagName);const cut=[...document.querySelectorAll('#pvpRoom button,#pvpRoom b')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&!e.closest('.pvpPlayer')).map(e=>e.textContent.slice(0,20));return {ready:[q('#pvpReady').top>=0,q('#pvpReady').bottom<=innerHeight],leave:q('#pvpLeave').bottom<=innerHeight,guns:Math.round(q('#pvpGuns').height),big:Math.round(q('#pvpBigPic').height),small:[...new Set(small)],cut}})
   console.log('     room '+w+'x'+t,JSON.stringify(m));check('the loadout fits '+w+'x'+t,()=>{assert.ok(m.ready[0]&&m.ready[1]);assert.ok(m.guns>100&&m.big>90);assert.deepEqual(m.small,[]);assert.deepEqual(m.cut,[])});await h.shot('room-'+w)}
  await h.p.setViewportSize({width:1280,height:760})
  await h.p.locator('#pvpDuel').click();await h.p.locator('#pvpSluice').click();await g.until("Arena.room.map==='sluice'&&Arena.room.mode==='duel'");check('the host picks map and match type, the guest sees it',()=>0);await g.shot('room-duel')
  // ---- round one
  await ready();await each(c=>c.until("Match.round?.n===1&&Match.count3>0"))
  await h.p.keyboard.down('KeyW');await h.p.waitForTimeout(900)
  const s=await each(c=>c.j("({p:[player.root.position.x-SLUICE.x,player.root.position.y-SLUICE.y,player.root.position.z-SLUICE.z].map(n=>+n.toFixed(2)),kit:loadout.filter(n=>Number.isInteger(n)),v:+player.vel.length().toFixed(2),locked:Arena.locked(),count:Match.count3,dome:Arena.force().visible})"));console.log('     start',JSON.stringify(s));await each((c,i)=>c.shot('duel-start-'+i))
  check('both start at their own end, held still',()=>{assert.ok(s[0].p[2]*s[1].p[2]<0&&Math.abs(s[0].p[2])>16);assert.ok(s.every(v=>v.v<.05&&v.locked&&!v.dome))});check('both hold the same two guns',()=>{assert.equal(s[0].kit.length,2);assert.deepEqual(s[0].kit,s[1].kit)})
  await fight();await h.p.waitForTimeout(350);const gone=await h.j("player.vel.length()");await h.p.keyboard.up('KeyW');check('a key held through the count starts the run',()=>assert.ok(gone>1,String(gone)))
  // ---- health stays down, the round goes to the survivor
  await h.q("player.hp=60;lastDamage=-99;0");await h.p.waitForTimeout(700);const hp=await h.q('player.hp');check('health does not come back',()=>assert.equal(hp,60))
  await kill(g,h);await each(c=>c.until("Match.show?.kind==='round'&&Match.show.t>1.4"));await each((c,i)=>c.shot('duel-won-'+i))
  const w=await each(c=>c.j("[$('matchTitle').textContent,$('matchWhy').textContent,Arena.room.score]"));console.log('     ',JSON.stringify(w));check('round won and lost, with the reason',()=>assert.deepEqual(w.map(v=>v[0]+'/'+v[1]),['ROUND WON/Elimination','ROUND LOST/Elimination']))
  // ---- both at once
  await fight();await Promise.all([kill(g,h),kill(h,g)]);await h.until("Match.show?.kind==='round'&&Match.show.t>.7");const d=await h.j("[$('matchTitle').textContent,Arena.room.score,Match.round.n]");check('two deaths together are a draw, nobody scores',()=>assert.deepEqual(d,['DRAW',[1,0],2]))
  await fight();const n=await h.q('Match.round.n');check('a drawn round is played again',()=>assert.equal(n,2))
  // ---- the zone
  await h.q("Match.told.at-=Match.FIGHT;0");await each(c=>c.until("Match.round.phase==='zone'"));await g.q("{const z=Match.zoneSpot();place(player,z.x,z.z);0}");await g.until('Match.round.part>.4');await g.shot('duel-zone');await h.shot('duel-zone-foe')
  await each(c=>c.until("Match.show?.kind==='round'"));const z=await g.j("[Match.show.why,Arena.room.score]");check('holding the zone wins the round',()=>assert.deepEqual(z,['Zone held',[1,1]]))
  await fight();const r3=await each(c=>c.j("[Math.sign(player.root.position.z-SLUICE.z),loadout.filter(Number.isInteger).join(),Match.round.n]"));console.log('     round 3',JSON.stringify(r3));check('ends and guns change after two rounds',()=>{assert.equal(r3[0][0],-Math.sign(s[0].p[2]));assert.notEqual(r3[0][1],s[0].kit.join())})
  // ---- time up: more health wins
  await h.q("player.hp=40;0");await h.p.waitForTimeout(250);await h.q("Match.told.at-=Match.FIGHT+Match.ZONE+3000;0");await g.until("Match.show?.kind==='round'");const hlt=await g.j("[Match.show.why,Arena.room.score]");check('at the end of the zone, health decides',()=>assert.deepEqual(hlt,['More health',[1,2]]))
  // ---- the last round, with a real shot
  await h.q("Arena.room.score[0]=Match.TO-1;0");await fight()
  for(const [c,u,w2,f] of [[h,-3.4,12.6,0],[g,-3.4,7.6,Math.PI]])await c.q(`place(player,SLUICE.x+${u},SLUICE.z+${w2});yaw=${f};pitch=0;0`)
  await h.p.waitForTimeout(700);await h.q("aim=true;0");await h.p.waitForTimeout(500)
  const aim=setInterval(()=>h.q("{const e=Arena.foes()[0];if(e){const q=e.chest.getWorldPosition(new V()).sub(camera.position);yaw=Math.atan2(-q.x,-q.z);pitch=Math.atan2(q.y,Math.hypot(q.x,q.z))}};0").catch(()=>{}),40)
  const fire=setInterval(()=>h.q("inputAction('Mouse0',true);inputAction('Mouse0',false);0").catch(()=>{}),60)
  const over=await each(c=>c.until("Match.showing",12000));clearInterval(aim);clearInterval(fire);check('the last kill ends the match for both',()=>assert.ok(over.every(Boolean)))
  const film=[];for(const [stage,t] of [['replay',2.2],['replay',3.2],['win',4.9],['win',7]]){await each(c=>c.until(`Match.show?.t>${t}`));film.push(await each(c=>c.j("[Match.show.stage,+Match.show.t.toFixed(1),$('matchTitle').textContent,$('matchTag').hidden?'':$('matchTag').textContent,$('matchButtons').hidden]")));await each((c,i)=>c.shot('end-'+t+'-'+i))}
  console.log('     film',JSON.stringify(film));check('slow motion, replay, then the winner on both screens',()=>{assert.equal(film[0][0][0],'replay');assert.equal(film[0][1][0],'replay');assert.deepEqual(film[3].map(f=>f[2]),['YOU WIN','YOU LOSE']);assert.ok(film[3].every(f=>!f[4]))})
  const focus=await each(c=>c.p.evaluate(()=>document.activeElement?.id));check('Rematch is already selected',()=>assert.deepEqual(focus,['matchAgain','matchAgain']))
  // ---- rematch, then skip, then leaving
  await g.p.keyboard.press('Enter');await g.until("$('matchAgain').disabled");const wait=await g.p.locator('#matchAgain').textContent();await h.p.locator('#matchAgain').click()
  const again=await each(c=>c.until("!Match.showing&&Match.round?.n===1&&Arena.room.score.join()==='0,0'"));check('a rematch starts once both accept',()=>{assert.ok(again.every(Boolean));assert.equal(wait,'Waiting for the others')})
  await h.q("Arena.room.score[1]=Match.TO-1;0");await fight();await kill(h,g);await each(c=>c.until('Match.show?.t>1.6&&Match.showing'));await h.p.keyboard.press('Space');const sk=await each(c=>c.j('[Match.show.t>4.2,Match.show.stage]'));check('one player can skip without the other',()=>assert.deepEqual(sk.map(v=>v[0]),[true,false]))
  await each(c=>c.until("!$('matchButtons').hidden"));await g.q('toBasinMenu();0');const left=await h.until("$('matchAgain').disabled&&$('matchAgain').textContent==='They left'");check('someone leaving at the end is said on the screen',()=>assert.ok(left))
  await h.p.locator('#matchGuns').click();const back=await h.until("!$('pvpRoom').hidden&&!Match.showing");check('the way back to the guns works',()=>assert.ok(back))
  await h.q('toBasinMenu();0');const menu=await h.j("[document.body.className,$('matchClock').hidden,$('pvpHud').hidden]");check('nothing is left on the menu',()=>{assert.ok(!/inArena|matchEnd/.test(menu[0]));assert.ok(menu[1]&&menu[2])})
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 if(failed.length)process.exit(1);console.log('match checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
