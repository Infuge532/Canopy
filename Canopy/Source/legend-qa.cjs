// Eclipse and Storm Crown kills: the look of the body, the Eclipse loot and its sale.
// npm run test:legend. The shots are fired through the game's own trigger.
const assert=require('node:assert/strict'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,500))}}
require('./camp-harness.cjs')('Checks/Legend.html',async({q,p,shot,start,errors})=>{
 await start()
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`))
 await q(`(()=>{
  // Level open ground, so trees and slopes do not decide a result.
  const base=player.root.position.clone();let spot=null
  for(let ring=0;!spot&&ring<60;ring++)for(let i=0;!spot&&i<12;i++)for(let k=0;!spot&&k<12;k++){const x=base.x+ring*1.5*cos(i*TAU/12),z=base.z+ring*1.5*sin(i*TAU/12),y=stairY(x,z),t=k*TAU/12;let ok=y>.05
   for(let d=-1;ok&&d<13;d+=.4){const X=x-sin(t)*d,Z=z-cos(t)*d,Y=stairY(X,Z);ok=abs(Y-y)<.35&&travelClear(X,Y,Z,1.6,false)&&!inVillage(X,Z,2)}
   if(ok&&obstacle(new V(x,y+1.4,z),new V(-sin(t),0,-cos(t)),12)>11.5)spot={o:new V(x,y,z),yaw:t}}
  window.cq={...spot,
   clear(){for(const a of actors.slice(1)){a.hp=0;a.fall=null;a.root.visible=a.shadow.visible=false}for(const r of villagers)r.root.position.set(400+r.id*3,0,400)},
   player(){endTakedown(true);meleeFX=null;place(player,cq.o.x,cq.o.z);yaw=cq.yaw;pitch=0;fireWait=swap=reload=0;unarmed=false;weapon=2;shoot=false;keys.clear();prefs.immortal=true},
   put(a,gap,hp=100){const x=cq.o.x-sin(cq.yaw)*gap,z=cq.o.z-cos(cq.yaw)*gap
    if(a.villager){if(a.downed)residentRevive(a);a.mode='daily';a.route=[];a.pause=99;a.root.position.set(x,stairY(x,z),z);a.root.visible=a.shadow.visible=true;a.path=[a.root.position.clone(),a.root.position.clone()];a.next=0}
    else{place(a,x,z);a.generation=(a.generation||0)+1;a.holdPost=true;a.post=a.root.position.clone()}
    a.hp=hp;a.root.rotation.y=cq.yaw+PI;a.vel.set(0,0,0)},
   hold(a,gap){const x=cq.o.x-sin(cq.yaw)*gap,z=cq.o.z-cos(cq.yaw)*gap;a.root.position.set(x,stairY(x,z),z);a.root.rotation.y=cq.yaw+PI;a.vel.set(0,0,0);a.think=1;a.target=null;a.cool=9},
   aimAt(p){const t=p.clone().sub(camera.position);yaw=Math.atan2(-t.x,-t.z);pitch=Math.atan2(t.y,hypot(t.x,t.z))}}
 })();0`)
 await q(`for(const i of [3,13,48])Arsenal.give(i,true);
  window.kill=(a,gun,gap)=>{cq.clear();cq.player();cq.put(a,gap);kq.live(()=>chooseVariant(gun));for(let i=0;i<45;i++){cq.hold(a,gap);kq.step(1)}
   let n=0;while(a.hp>0&&n<12){cq.hold(a,gap);const c=a.chest.getWorldPosition(new V());c.y-=.04;cq.aimAt(c);ammo=propCapacity[propIndex];fireWait=reload=0;kq.step(1);cq.aimAt(c);kq.live(()=>{shoot=true;attack();shoot=false});n++;for(let i=0;i<6&&a.hp>0;i++)kq.step(1)}
   return n}
  window.mats=o=>{const l=[];o.root.traverse(m=>{if(m.isMesh)l.push(...(Array.isArray(m.material)?m.material:[m.material]).map(x=>x.customProgramCacheKey().slice(0,8)))});return l}
  window.look=(p,gap=3)=>{const s=cq.yaw;place(player,p.x+sin(s)*gap,p.z+cos(s)*gap);kq.step(1);cq.aimAt(p);kq.step(2);cq.aimAt(p);kq.show()}
  window.kept=a=>[...fieldObjects.values()].filter(o=>o.type==='body'&&o.id.startsWith('body'+bodyIndex(a)+'/')).at(-1);0`)

 // ---- Eclipse
 await q('window.A=actors[1];window.n=kill(A,13,9);kq.step(25);look(A.fall.nodes.Hips.p.clone());0')
 let s=await j('[n,A.hp,A.legend,new Set(mats(A)).size,mats(A)[0]]')
 check('one Eclipse shot drops a rival and blacks out every part',()=>assert.deepEqual(s,[1,0,1,1,'legend1|']))
 await shot('legend-eclipse-falling')
 await q('kq.step(260);window.bod=kept(A);look(bod.position.clone());0')
 s=await j('[!!bod,bod.legend,new Set(mats(bod)).size,mats(bod)[0]]')
 check('the settled body stays black',()=>assert.deepEqual(s,[true,1,1,'legend1|']));await shot('legend-eclipse')
 await q('look(bod.position.clone(),1.7);kq.live(()=>supplies(.016));0')
 s=await j("[$('pickName').textContent,$('pick').hidden]");check('the prompt offers Eclipse loot',()=>assert.deepEqual(s,['Take Eclipse loot',false]))
 await q("window.cash0=Economy.cash;kq.live(()=>Economy.use());0")
 s=await j('[Economy.cash-cash0,stock.shard]');check('searching pays more cash and at least one shard',()=>{assert.ok(s[0]>=18);assert.ok(s[1]>=1)})
 await q('look(bod.position.clone(),1.7);kq.live(()=>supplies(.016));0');s=await j("$('pickName').textContent+$('pick').hidden");check('a body pays once',()=>assert.ok(!/Eclipse loot.*false/.test(s),s))

 // ---- save and load
 await q('window.sv=JSON.parse(JSON.stringify(encodeSurvivor()));window.had=stock.shard;window.bid=bod.id;stock.shard=0;restoreSurvivor(sv);kq.step(2);0')
 s=await j('[stock.shard===had,fieldObjects.get(bid)?.legend,mats(fieldObjects.get(bid))[0]]');check('loot and the black body survive a save',()=>assert.deepEqual(s,[true,1,'legend1|']))

 // ---- the same soldier comes back looking normal, and other guns leave no mark
 await q('window.A=actors[1];cq.clear();cq.player();cq.put(A,6);kq.step(3);0')
 s=await j("[A.legend,mats(A).filter(k=>k.startsWith('legend')).length]");check('a soldier who returns looks normal again',()=>assert.deepEqual(s,[0,0]))
 await q('kill(A,3,9);kq.step(300);0');s=await j("[A.legend||0,kept(A)?.legend||0,mats(kept(A)).filter(k=>k.startsWith('legend')).length]")
 check('the plain sniper leaves a plain body',()=>assert.deepEqual(s,[0,0,0]))

 // ---- Storm Crown
 await q('window.A=actors[2];window.n=kill(A,48,9);kq.step(22);look(A.fall.nodes.Hips.p.clone());0')
 s=await j('[n,A.hp,A.legend,new Set(mats(A)).size,mats(A)[0]]')
 check('one Storm Crown shot, and the body is electric',()=>assert.deepEqual(s,[1,0,2,1,'legend2|']))
 s=await j('LegendKills.inspect()');check('arcs and light are on',()=>{assert.ok(s.bolts>5);assert.ok(s.lamp>0)});await shot('legend-storm-falling')
 await q('kq.step(280);window.bod=kept(A);look(bod.position.clone(),2.4);0');s=await j('[bod.legend,new Set(mats(bod)).size,mats(bod)[0],LegendKills.inspect().bolts>0]')
 check('it goes on crackling once it lies still',()=>assert.deepEqual(s,[2,1,'legend2|',true]));await shot('legend-storm')
 s=await j("(()=>{const k=['shard','blackcoin','corona','umbra','crown'],a=k.map(qty).join();look(bod.position.clone(),1.7);kq.live(()=>supplies(.016));const l=$('pickName').textContent;kq.live(()=>Economy.use());return [l,a===k.map(qty).join()]})()")
 check('electric bodies have ordinary loot',()=>assert.deepEqual(s,['Search body',true]))

 // ---- villagers and grenades after the kill
 await q('window.R=villagers[0];kill(R,13,8);kq.step(20);0');s=await j('[R.hp,R.legend,new Set(mats(R)).size]');check('villagers black out too',()=>assert.deepEqual(s,[0,1,1]))
 await q('window.A=actors[3];kill(A,13,8);kq.step(300);window.bod=kept(A);dismember(bod,bod.id,30,bod.position.clone().add(new V(.2,0,.2)),5,100);kq.step(60);0')
 s=await j("(()=>{const l=[...fieldObjects.values()].filter(o=>o.type==='limb');return [l.length>0,l.every(o=>mats(o).every(k=>k.startsWith('legend1'))),mats(bod).every(k=>k.startsWith('legend1'))]})()")
 check('loose pieces of a black body are black',()=>assert.deepEqual(s,[true,true,true]))

 // ---- how much it pays, over many bodies
 const pay=await j(`(()=>{const worth=k=>Economy.price(0,k,'sell'),sum=()=>Economy.cash+Object.keys(stock).filter(k=>['tags','lighter','watch','shard','blackcoin','corona','umbra','crown'].includes(k)).reduce((t,k)=>t+stock[k]*worth(k),0)
  const run=(e)=>{const a=sum();for(let i=0;i<4000;i++)Economy.rollFor(false,false,e);return (sum()-a)/4000};return [run(false),run(true)]})()`)
 console.log('average worth: normal $'+pay[0].toFixed(0)+', Eclipse $'+pay[1].toFixed(0));check('Eclipse bodies are worth at least four times as much',()=>assert.ok(pay[1]>pay[0]*4))

 // ---- selling
 await q("for(const k of ['shard','blackcoin','corona','umbra','crown'])stock[k]=2;state='play';Economy.show('trade',0);0")
 await p.waitForTimeout(100);await p.locator('#trade .row',{hasText:'Eclipse crown'}).scrollIntoViewIfNeeded();await shot('legend-sell')
 s=await j('[Economy.cash]');await p.locator('#trade .row',{hasText:'Eclipse crown'}).locator('button').click()
 const after=await j('[Economy.cash,stock.crown]');check('a trader buys the crown for $1000',()=>assert.deepEqual(after,[s[0]+1000,1]))
 await q("closeInventory();state='play';openInventory();0");await p.waitForTimeout(150)
 await p.locator('#inventory [data-entry="umbra"]').first().click();await shot('legend-pack')
 await q("closeInventory();state='paused';0")
 check('no errors in the page',()=>assert.deepEqual(errors,[]))
},{w:1280,h:720}).then(()=>{if(failed.length){console.log(failed.length+' failed');process.exit(1)}console.log('all good')}).catch(e=>{console.error(e);process.exit(1)})
