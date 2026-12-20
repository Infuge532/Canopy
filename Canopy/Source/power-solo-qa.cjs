// The four newer powers and every new gun outside PvP.  node power-solo-qa.cjs
const fs=require('fs'),assert=require('node:assert/strict'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,400))}}
const setup=fs.readFileSync('legend-qa.cjs','utf8').split('\n').slice(7,33).join('\n')
require('./camp-harness.cjs')('Checks/Arena.html',async({q,p,shot,start,errors})=>{
 await start()
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`))
 await eval('(async()=>{'+setup+'\n})()')
 await q(`for(let i=16;i<36;i++)Arsenal.give(i,true);window.A=actors[1];window.Near=actors[2];
  window.one=(a,gap)=>{cq.hold(a,gap);const c=a.chest.getWorldPosition(new V());c.y-=.04;cq.aimAt(c);kq.step(1);cq.aimAt(c);fireWait=reload=swap=0;kq.live(()=>{shoot=true;attack();shoot=false})}
  window.set=(gun,hp=900,gap=6)=>{cq.clear();cq.player();LegendPowers.reset();cq.put(A,gap,hp);kq.live(()=>chooseVariant(gun));for(let i=0;i<45;i++){cq.hold(A,gap);kq.step(1)}ammo=propCapacity[gun]};0`)
 await q('set(32);one(A,6);kq.step(3);0');let s=await j('[A.hp,LegendPowers.slowOf(A),LegendPowers.inspect().cold]');check('Frostbite slows an enemy',()=>assert.ok(s[0]<900&&s[1]<1&&s[2]===1,s.join()));await q('kq.show();0');await shot('solo-frost')
 await q('for(let i=0;i<110;i++){cq.hold(A,6);kq.step(1)}0');s=await j('LegendPowers.slowOf(A)');check('and it thaws',()=>assert.equal(s,1))
 await q('set(33);prefs.immortal=false;player.hp=50;one(A,6);0');s=await j('player.hp');check('Bloodmoon heals',()=>assert.equal(Math.round(s),56))
 await q('set(34);for(let i=0;i<4;i++){one(A,6);window.before=A.hp;kq.step(2)}kq.show();0');await shot('solo-storm');s=await j('[before,A.hp]');check('Stormcaller strikes on the fourth hit',()=>assert.ok(s[0]-s[1]>=60,s.join()))
 await q('set(35);cq.put(Near,9,900);one(A,6);A.hp=900;window.was=Near.root.position.clone();0')
 await q("window.H=LegendPowers.inspect().holes;for(let i=0;i<60;i++){for(const a of [A,Near]){a.think=1;a.target=null;a.vel.set(0,0,0)}kq.step(1)}kq.show();0");await shot('solo-hole');s=await j('[H,Near.root.position.distanceTo(was)]');check('Singularity opens and drags others in',()=>assert.ok(s[0]===1&&s[1]>.5,s.join()))
 await q('for(let i=0;i<130;i++)kq.step(1);0');s=await j('[LegendPowers.inspect().holes,A.hp]');check('then collapses and hurts',()=>assert.ok(s[0]===0&&s[1]<800,s.join()))
 // Each new gun drops a plain rival, and gets its picture taken.
 for(let i=16;i<36;i++){s=await j(`kill(A,${i},5)`);const hp=await j('A.hp');check('gun '+i+' drops a rival in '+s,()=>assert.ok(hp===0&&s<=5,[s,hp].join()))}
 for(const i of [16,17,22,28,30,32,33,34,35]){await q(`set(${i},100,30);zoom=0;kq.step(2);kq.show();0`);await shot('gun-'+i)}
 for(const i of [17,21,22,34]){await q(`set(${i},100,30);aim=true;kq.step(40);kq.show();0`);await shot('aim-'+i);await q('aim=false;0')}
 // One sheet with every gun.
 await q('prepareKitIcons();0');const pics=await j('gunCards.map((c,i)=>[c.name,kitPhotos["gun"+i]])')
 check('every gun has a picture',()=>assert.ok(pics.every(x=>x[1])))
 const page=await (await p.context().browser().newContext()).newPage();await page.setViewportSize({width:1500,height:1000});await page.setContent('<body style="background:#1b3a2f;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:8px">'+pics.map(x=>`<div><img src="${x[1]}" style="width:100%;height:135px;object-fit:contain"><br>${x[0]}</div>`).join(''));await page.screenshot({path:'Checks/gun-sheet.jpg',type:'jpeg',quality:88})
 check('no errors',()=>assert.deepEqual(errors,[]))
}).then(()=>process.exit(failed.length?1:0)).catch(e=>{console.error(e);process.exit(1)})
