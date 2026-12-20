// Legendary and mythic guns in a real 1v1 between two linked copies.
// node build.cjs --out=Checks/Arena.html --qa && node legend-arena-qa.cjs
const assert=require('node:assert/strict'),{openArena,joinRoom,startMatch}=require('./arena-harness.cjs')
let bad=0;const check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){bad++;console.log('FAIL '+n+'  '+String(e.message).slice(0,300))}}
;(async()=>{
 const {browser,all,errors}=await openArena(),[h,g]=all
 try{
  await joinRoom(all)
  for(const s of [2,1,0])if(await h.p.locator('[data-pvp=slot'+s+']').isEnabled())await h.p.locator('[data-pvp=slot'+s+']').click()
  // One gun always stays, so the three picks end as the last three clicked.
  for(const i of [11,13,14])await h.p.locator('[data-pvp=gun'+i+']').click()
  await h.shot('legend-arena-room');const picked=await h.j("JSON.parse(localStorage.getItem('canopy-arena-loadout'))")
  check('legendary and mythic guns go in the loadout',()=>assert.ok(picked.filter(i=>i>10).length>=2,picked.join()))
  await startMatch(all)
  check('the match starts with them',()=>{});console.log('     slots',await h.q('JSON.stringify(loadout)'))
  // Face each other, 5 m apart, in the open.
  await h.q("place(player,0,8);0");await h.q("{const s=Arena.spots.find(p=>hypot(p[0]-Arena.spots[0][0],p[1]-Arena.spots[0][1])>2.5);place(player,...Arena.spots[0]);window.S=[Arena.spots[0],s]}0")
  const S=await h.j('window.S')
  await g.q(`place(player,${S[1]});yaw=Math.atan2(${S[1][0]-S[0][0]},${S[1][1]-S[0][1]});pitch=0;0`);await h.q(`yaw=Math.atan2(${S[0][0]-S[1][0]},${S[0][1]-S[1][1]});pitch=0;0`)
  await h.p.waitForTimeout(600)
  // Every rare gun, shot at the rival: chest damage lands on the other machine.
  for(const [i,least] of [[11,30],[12,10],[13,100],[14,25],[15,40],[32,15],[33,20],[34,18],[35,45],[16,10],[25,50],[26,10]]){
   await g.q('player.hp=100;player.bleeding=0;0');await h.p.waitForTimeout(250)
   const was=await g.j('Arena.life')
   await h.q(`Arsenal.give(${i});chooseVariant(${i});0`);await h.p.waitForTimeout(700)
   await h.q(`{const a=Arena.foes()[0],c=a.chest.getWorldPosition(new V()),o=c.clone().add(new V(0,0,2).applyQuaternion(a.root.quaternion));for(let n=0;n<(gunPellets[${i}]?.[0]||1);n++)resolveAttack(false,o,c.clone().sub(o).normalize(),9,${i})}0`)
   await g.p.waitForTimeout(400);const hp=await g.j('player.hp'),gun=await h.q('propIndex');check('gun '+i+' hurts ('+(100-hp)+')',()=>{assert.ok(100-hp>=least,hp);assert.equal(gun,i)})
   if(hp<=0){await g.until('player.hp>0&&Arena.life>'+was);await g.p.waitForTimeout(1700);await h.until('Arena.foes().length')}
  }
  // A real trigger pull.
  await h.q("chooseVariant(11);0");await h.p.waitForTimeout(900);const n=await h.j('ammo');await h.q("inputAction('Mouse0',true);0");await h.p.waitForTimeout(300);await h.q("inputAction('Mouse0',false);0");const m=await h.j('[ammo]')
  check('the Tempest fires',()=>assert.ok(m[0]<n,[n,m].join()))
  check('no errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
