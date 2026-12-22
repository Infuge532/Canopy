// Guns you find, bandit camps, crates, stashes and villager kills.
// node build.cjs --out=Checks/Camp.html --qa && node camp-qa.cjs
const assert=require('node:assert/strict'),failed=[],out={}
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,400))}}
require('./camp-harness.cjs')('Checks/Camp.html',async({q,shot,start,errors})=>{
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
   aimAt(p){const t=p.clone().sub(camera.position);yaw=Math.atan2(-t.x,-t.z);pitch=Math.atan2(t.y,hypot(t.x,t.z))},
   // Shots to drop a target, aiming at the chest every time.
   shots(a,gun,gap){cq.clear();cq.player();cq.put(a,gap);kq.live(()=>chooseVariant(gun));for(let i=0;i<30;i++){cq.hold(a,gap);kq.step(1)}
    let n=0;while(a.hp>0&&n<40){cq.hold(a,gap);const c=a.chest.getWorldPosition(new V());c.y-=.04;cq.aimAt(c);ammo=propCapacity[propIndex];fireWait=reload=0;kq.step(1);cq.aimAt(c);const was=ammo;kq.live(()=>{shoot=true;attack();shoot=false});n++;for(let i=0;i<6&&a.hp>0;i++){kq.step(1)}}
    return n}}
 })();0`)

 // ---- starting kit
 const first=await j('[Arsenal.list(),propIndex,weapon]');check('a run starts with the AR-07 only',()=>assert.deepEqual(first,[[0],0,2]))
 await q(`for(const k of ['KeyP','Digit7','Digit8']){kq.live(()=>inputAction(bindings[k],true));kq.step(3);kq.live(()=>inputAction(bindings[k],false))};0`)
 const locked=await j("[propIndex,$('toast').textContent]");check('guns not found yet cannot be drawn',()=>{assert.equal(locked[0],0);assert.match(locked[1],/not found yet/)})

 // ---- each gun
 await q('for(let i=1;i<11;i++)Arsenal.give(i,true);0')
 out.shots={}
 for(let g=0;g<11;g++){out.shots[g]=[await q(`cq.shots(actors[3],${g},${[5,6].includes(g)?4:9})`),await q(`cq.shots(villagers[2],${g},${[5,6].includes(g)?4:9})`)]}
 console.log('shots to drop [soldier, villager]',JSON.stringify(out.shots))
 check('damage differs by gun',()=>{const s=i=>out.shots[i][0];assert.ok(s(0)>=3&&s(2)>s(0)&&s(4)===2&&s(5)<=2&&s(6)<=2&&s(7)<=3&&s(9)===1&&s(10)===1&&s(3)===1);for(const [a,b] of Object.values(out.shots))assert.ok(b<40&&abs(a-b)<=1,a+'/'+b);function abs(x){return Math.abs(x)}})
 const far=await q('cq.shots(actors[3],5,11)');check('the shotgun fades with range',()=>assert.ok(far>=out.shots[5][0]))
 const cyc=await q(`(()=>{cq.player();loadout.splice(0,5,0,4,7,9,10);kq.live(()=>chooseVariant(0));kq.step(30);const seen=[];for(const n of [3,4,5,6,2]){kq.live(()=>inputAction(bindings['Digit'+n],true));kq.step(30);kq.live(()=>inputAction(bindings['Digit'+n],false));seen.push(propIndex)}return seen.join()})()`)
 check('2 to 6 draw the gun in each slot',()=>assert.equal(cyc,'4,7,9,10,0'))
 const knife=await q(`(()=>{kq.live(()=>chooseVariant(7));kq.step(30);kq.live(()=>equip(1));kq.step(30);kq.live(()=>inputAction(bindings.Digit4,true));kq.step(30);return [weapon,propIndex].join()})()`)
 check('a slot key brings its gun back after the knife',()=>assert.equal(knife,'2,7'))

 // ---- villagers die like soldiers
 for(const kind of ['flurry','backhand','overhead','gut','switch','counter','sweep','neckspin','throat']){
  const r=await j(`(()=>{const a=villagers[4];cq.clear();cq.player();weapon=1;cq.put(a,1.05);kq.step(2);cq.hold(a,1.05);a.hp=100;knifeBag=['${kind}']
   ${kind==='throat'?"kq.live(()=>inputAction(bindings.KeyQ,true));kq.live(()=>inputAction(bindings.KeyQ,false))":"kq.live(()=>{shoot=true;attack();shoot=false})"}
   const seen=new Set;let bad=0;for(let i=0;i<290;i++){kq.step(1);if(meleeFX?.held===a||takedown?.a===a)seen.add(takedown?.kind||meleeFX.kind);a.root.traverse(o=>{if(o.isBone&&!o.quaternion.toArray().every(Number.isFinite))bad++})
    if(a.hp>0&&!$('pick').hidden&&!$('hud').hidden&&meleeFX?.held&&/Talk/.test($('pickName').textContent))seen.add('prompt');if(i<120&&!a.root.visible)bad++}
   return [a.hp,[...seen],bad,!!(a.fall||a.fallen||a.downed)]})()`)
  check('villager '+kind,()=>assert.deepEqual(r,[0,[kind],0,true]))
 }
 const blast=await j(`(()=>{cq.clear();cq.player();const a=villagers[5];cq.put(a,6);kq.step(3);cq.hold(a,6);const p=a.root.position.clone().add(new V(.4,.2,.1));let cut=0
  for(let t=0;t<4&&!cut;t++){if(t){cq.put(a,6);kq.step(3);cq.hold(a,6)}const o={id:9000+t,p:p.clone(),kind:0,side:1,art:new T.Group(),v:new V(),time:0};thrownTokens.set(o.id,o);popToken(o);kq.step(4);cut=a.cut||0}
  return [a.hp,cut,[...fieldObjects.values()].filter(o=>o.type==='limb').length]})()`).catch(e=>String(e))
 console.log('blast',JSON.stringify(blast));check('a grenade tears a villager apart',()=>{assert.equal(blast[0],0);assert.ok(blast[1]>0)})

 // ---- crates
 await q('resetRound();state="paused";cq.clear();kq.step(3);0')
 const fresh=await j('[Arsenal.list(),Crates.inspect().filter(c=>c[0][0]!=="L").map(c=>c[2]),Crates.plan.slice().sort()]')
 check('a new run takes the guns back and locks the crates',()=>{assert.deepEqual(fresh[0],[0]);assert.equal(fresh[1].filter(s=>s==='locked').length,6);assert.equal(fresh[1].filter(s=>s==='shut').length,9);assert.equal(fresh[2].filter(k=>k==='midas').length,1)})
 // Each camp's own gun hangs on the wall of the boss's tent: E takes it off.
 const wall=[];for(const i of [0,1,2])wall.push(await j(`(()=>{const q=Crates.mounts.get('w${i}'),a=q.a;cq.clear();cq.player();place(player,q.x+1.1*sin(a),q.z+1.1*cos(a));yaw=a;pitch=-.18;kq.step(4);const log=[$('pick').hidden,$('pickName').textContent,q.o.visible]
  kq.live(()=>inputAction(bindings.KeyE,true));kq.live(()=>inputAction(bindings.KeyE,false));kq.step(4);log.push(Arsenal.has(${7+i}),propIndex,weapon,q.o.visible);return log})()`))
 console.log('wall',JSON.stringify(wall));await shot('camp-wall-gun')
 check('each camp hangs its own gun on the wall, and E takes it off',()=>{wall.forEach((w,i)=>{assert.deepEqual(w,[false,'Take the '+['Viper AK','Ridge Hammer','Blackwater'][i]+'   /   off the wall',true,true,7+i,2,false])})})
 const openOne=id=>j(`(()=>{const c=Crates.all.get('${id}'),a=c.a;cq.clear();cq.player();place(player,c.x+1.5*sin(a),c.z+1.5*cos(a));yaw=a;pitch=-.4;kq.step(4);const log=[$('pickName').textContent]
  const E=()=>{kq.live(()=>inputAction(bindings.KeyE,true));kq.live(()=>inputAction(bindings.KeyE,false))}
  if(c.state==='locked'){E();log.push(Crates.busy,c.state);cq.aimAt(c.lock.getWorldPosition(new V()).add(new V(0,-.03,0)));kq.step(1);cq.aimAt(c.lock.getWorldPosition(new V()).add(new V(0,-.03,0)));kq.live(()=>{shoot=true;attack();shoot=false});kq.step(8);log.push(c.state);kq.step(20);kq.live(()=>equip(1));kq.step(25)}
  const name=$('pickName').textContent;E();log.push(Crates.busy);let n=0;while(Crates.busy&&n++<400)kq.step(1);log.push(n,c.state,c.got?.gun??-1,propIndex,weapon,Arsenal.owned.join(),player.root.visible);return log})()`)
 out.crates={}
 for(const id of ['a0','a1','a2','b0','b1','b2'])out.crates[id]=await openOne(id)
 console.log(JSON.stringify(out.crates))
 check('camp crates: E is refused, one shot breaks the lock, then it opens',()=>{for(const c of Object.values(out.crates)){assert.match(c[0],/lock/i);assert.equal(c[1],false);assert.equal(c[2],'locked');assert.equal(c[3],'shut');assert.equal(c[4],true);assert.equal(c[6],'empty');assert.equal(c.at(-1),true)}})
 check('each arms crate holds a random gun you did not have, straight into the hands',()=>{for(const i of [0,1,2]){const c=out.crates['a'+i];assert.ok(c[7]>0&&c[7]!==10&&![7,8,9].includes(c[7]),String(c[7]));assert.equal(c[8],c[7]);assert.equal(c[9],2)}})
 const stash=[];for(let i=0;i<9;i++)stash.push(await openOne('s'+i));console.log(JSON.stringify(stash.map(s=>[s[0],s[2],s[4]])))
 check('stashes open without a lock and one holds Midas',()=>{assert.ok(stash.every(s=>/Open hidden stash/.test(s[0])&&s[3]==='empty'),JSON.stringify(stash));assert.equal(stash.filter(s=>s[4]===10).length,1)})
 const rare=await j("[stock.goldbar,stock.idol,stock.pearls,Economy.price(0,'goldbar','sell')]");check('stashes hold valuables that traders buy',()=>{assert.ok(rare[0]>0&&rare[3]>=200)})
 const again=await j("(()=>{const c=Crates.all.get('a0');place(player,c.x+1.5*sin(c.a),c.z+1.5*cos(c.a));yaw=c.a;pitch=-.4;kq.step(3);return [$('pick').hidden,$('pickName').textContent]})()");check('an empty crate offers nothing',()=>assert.ok(again[0]||!/crate|stash/i.test(again[1])))

 // ---- saves
 const saved=await j('(()=>{const s=encodeSurvivor(),w=saveWorldExtras();window.sv=JSON.parse(JSON.stringify([s,w]));return [s.guns,w.crates]})()')
 await q('resetRound();state="paused";kq.step(2);0');await q('restoreWorldExtras(sv[1]);restoreSurvivor(sv[0]);kq.step(2);0')
 const back=await j('[Arsenal.list(),Crates.inspect().filter(c=>c[2]==="empty").length,propIndex]')
 check('guns and opened crates survive a save',()=>{assert.deepEqual(back[0],saved[0].slice().sort((a,b)=>a-b));assert.equal(back[1],15)})
 const old=await j('(()=>{const s=JSON.parse(JSON.stringify(sv[0]));delete s.guns;s.propStock=s.propStock.slice(0,4);s.propIndex=2;restoreSurvivor(s);return [Arsenal.list(),propIndex,propStock.length]})()')
 check('a save from before this update keeps its four guns',()=>assert.deepEqual(old,[[0,1,2,3],2,50]))

 // ---- camps: manned, hostile, restocked
 const men=await j(`(()=>{patrols=true;resetRound();state='paused';let n=0;while(!Warcamps.live&&n++<400)kq.step(1);kq.step(5);return [Warcamps.inspect().sites.map(s=>s[5]),Warcamps.sites.map(c=>c.crew.map(a=>!!a.scarf?.visible))]})()`)
 console.log(JSON.stringify(men));check('every camp has four bandits and a leader in camp colours',()=>{assert.deepEqual(men[0],[5,5,5]);assert.ok(men[1].flat().every(Boolean))})
 const fight=await j(`(()=>{prefs.immortal=true;const c=Warcamps.sites[0],a=c.face;place(player,c.x+10.5*sin(a),c.z+10.5*cos(a));yaw=a;let flares=0;for(let i=0;i<900;i++){kq.step(1);if(c.crew.some(b=>b.flare>0))flares++}return [flares,c.crew.map(b=>+hypot(b.root.position.x-c.x,b.root.position.z-c.z).toFixed(1)),lastDamage]})()`)
 console.log('fight',JSON.stringify(fight));check('bandits shoot at someone in the gate',()=>assert.ok(fight[0]>0))
 const refill=await j(`(()=>{const c=Warcamps.sites[0];for(const k of ['a0','b0']){const o=Crates.all.get(k);Crates.breakLock(o,false);o.got={taken:true,items:[]};o.state='empty'}for(const b of c.crew)b.hp=0;kq.step(3);place(player,entries[0][1],entries[0][2]);const m=c.manned;c.clearedAt=-9999;kq.step(5);return [m,c.manned,Crates.all.get('a0').state,Crates.all.get('b0').state]})()`)
 check('a camp that is manned again has fresh locked crates',()=>assert.deepEqual(refill,[false,true,'locked','locked']))
 const drop=await j(`(()=>{cq.clear();Helidrop.now();let n=0;while(!Crates.all.get('drop')&&n++<6000)kq.step(1);const c=Crates.all.get('drop');return c?[c.state,c.kind,Helidrop.phase]:null})()`)
 check('a supply drop lands a padlocked crate',()=>assert.ok(drop&&drop[0]==='locked'))
 const dropOpen=await openOne('drop');const left=await j('[Helidrop.pins().length]');check('the supply drop opens the same way and leaves the map',()=>{assert.equal(dropOpen[6],'empty');assert.equal(left[0],0)})
 check('no page errors',()=>assert.deepEqual(errors,[]))
},{w:640,h:360}).then(()=>{console.log(failed.length?'FAILED: '+failed.join(', '):'ALL PASSED');process.exitCode=failed.length?1:0}).catch(e=>{console.log(e);process.exitCode=1})
