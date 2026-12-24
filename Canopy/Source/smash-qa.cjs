// Two real copies of the game in one match: what one breaks, both see broken.
// node smash-qa.cjs <qa build> [map] [ten|duel]
const {openArena,joinRoom,startMatch,breaks}=require('./arena-harness.cjs')
;(async()=>{const [file,map='meridian',mode='ten']=process.argv.slice(2),{browser,all,errors}=await openArena({file,width:900,height:560}),[h,g]=all;let bad=0
const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x)}
try{
 await joinRoom(all);await h.q(`Arena.room.map='${map}';Arena.room.mode='${mode}';0`);await h.p.locator('#pvpReady').waitFor()
 await h.q("Arena.room.map='"+map+"';0");await startMatch(all)
 ok('both on the map',(await g.q('Arena.room.map'))===map,await g.q('Arena.room.map'))
 for(const c of all)await c.q("prefs.cameraStyle=2;prefs.effects=2;0")
 const key=map==='ring'?'town':map
 for(const c of all)await c.q(breaks)
 const state=c=>c.q(`BK.state('${key}')`)
 // Everybody starts with the battering ram, in the last slot.
 for(const c of all)ok(c.name+' starts with the battering ram',await c.q("stock.ram===1&&loadout[4]==='ram'"),await c.q('JSON.stringify([basin.mode||Arena.room.mode,loadout])'))
 const first=[await state(h),await state(g)];ok('same pieces, same order',first[0]===first[1],JSON.parse(first[0]).length)
 // Fire for real: stand before a piece and send a round through resolveAttack.
 const fire=(c,kind,n,gun=0)=>c.q(`(()=>{const l=Smash.pieces['${key}'];let seen=0;for(const p of l){if(p.kind!=='${kind}'||p.broken||p.heavy)continue;if(p.kind!=='pane')Smash.debug.bodies(p)
   seen++;const spots=p.kind==='pane'?[p.c.clone()]:p.bodies.filter(b=>!b.gone&&b.shot&&!b.film).slice(0,6).map(b=>new V(...b.F.c)).concat(p.box.getCenter(new V()))
   for(const t of spots)for(let a=0;a<12;a++){const d=new V(cos(a*PI/6),.1,sin(a*PI/6)).normalize(),f=t.clone().addScaledVector(d,1.1),c=surfaceShot(f,d.clone().negate(),1.4);if(c.piece!==p&&(p.kind!=='pane'||c.distance<1.05))continue
    const was=BK.lost(p);for(let i=0;i<${n};i++)resolveAttack(false,f.clone(),d.clone().negate(),60,${gun});Smash.flush();return l.indexOf(p)+' lost '+was+' > '+BK.lost(p)+(p.broken?' broken':'')}}
  return seen?'no line':'none'})()`)
 const wait=()=>h.p.waitForTimeout(350)
 for(const [c,kind,n] of [[h,'pane',1],[g,'pane',4],[g,'crate',6],[h,'bottle',1],[h,'wall',4],[g,'wall',3],[g,'door',4]]){const r=await fire(c,kind,n);await wait();const a=await state(h),b=await state(g);if(r==='none')continue;ok(c.name+' hits '+kind,a===b&&r!=='no line',r)}
 ok('holes on the other screen',(await g.q('ImpactFX.stats.holes'))>0,await g.q('JSON.stringify(ImpactFX.stats)'))
 // An explosion, and a kick.
 await h.q(`(()=>{const p=Smash.pieces['${key}'].filter(p=>p.kind==='wall'||p.kind==='crate'||p.kind==='pane').at(-1);Smash.boom(p.c||p.box.getCenter(new V()),3.2)})()`);await wait()
 ok('explosion',await state(h)===await state(g))
 // The ram, swung for real: through a wall in one go, seen by both.
 for(const c of [h,g]){const r=JSON.parse(await c.q(`(()=>{const w=BK.walls('${key}',false)[${c===h?0:1}];if(!w)return '0';window.RW=w;const p=Smash.pieces['${key}'][w[0]],e=BK.spot(p,w[1],.95,0);player.root.position.copy(e);player.root.position.y=solidY(e.x,e.z,e.y+.3);yaw=Math.atan2(p.n.x,p.n.z);pitch=0;Match.locked=false;holdSlot(4);return JSON.stringify(w)})()`))
  if(!r){console.log('   no thin wall to ram');continue}
  await h.p.waitForTimeout(700);await c.q('fireWait=0;BatteringRam.begin();0');const seen=c===h?g:h,pose=await (async()=>{let top=0;for(let i=0;i<24;i++){top=Math.max(top,await seen.q("[...Arena.room.players.values()].find(p=>p.id!==Arena.me).avatar.ramPose||0"));await h.p.waitForTimeout(20)}return top})()
  await h.p.waitForTimeout(700);const at=x=>x.q(`BK.wallAt(Smash.pieces['${key}'][${r[0]}],${r[1]})`),a=await at(h),b=await at(g);ok(c.name+' rams a way through wall '+r[0],a===3&&b===3,[a,b,await c.q('BatteringRam.held()')].join());ok('the other player sees the swing',pose>1,pose);ok('both agree',await state(h)===await state(g))}
 // A thick wall: rounds and boots leave it standing, a grenade makes a way through, and it is still open next round.
 const thick=JSON.parse(await h.q(`JSON.stringify(BK.walls('${key}',true))`));console.log('   thick walls to try',thick.length);let n=0
 for(const [i,s] of thick.slice(0,6)){const P=`const p=Smash.pieces['${key}'][${i}]`,had=await g.q(`BK.lost(Smash.pieces['${key}'][${i}])`)
  await h.q(`(()=>{${P},a=BK.spot(p,${s},.9,1.1),d=p.n.clone().negate();for(let k=0;k<20;k++)resolveAttack(false,a.clone(),d.clone(),60,0);Smash.kick(a,d,surfaceShot(a,d,2),2)})()`);await wait()
  const held=await g.q(`BK.lost(Smash.pieces['${key}'][${i}])`)===had;await (n%2?g:h).q(`(()=>{${P};Smash.boom(BK.spot(p,${s},.5,.15),8.2)})()`);await wait()
  const a=await h.q(`BK.wallAt(Smash.pieces['${key}'][${i}],${s})`),b=await g.q(`BK.wallAt(Smash.pieces['${key}'][${i}],${s})`);ok('thick wall '+i+' at '+s+': 20 rounds hold, a grenade opens it on both screens',held&&a===3&&b===3,[held,a,b].join());n++}
 ok('both agree on every wall',await state(h)===await state(g))
 const kept=await state(h);for(const c of all)await c.q("Smash.tidy();0");ok('a new round leaves it broken',await state(h)===kept)
 // A hostile message changes nothing and throws nothing.
 const before=await state(g);await h.q(`for(const m of [{t:'smash'},{t:'smash',m:'__proto__',h:[[0,0,0,0,0,9,0,0,0]]},{t:'smash',m:'${key}',h:[[99999,0,0,0,0,9,0,0,0],[0,0,null,0,0,9,0,0,0],'x']},{t:'smash',b:[1,2,'a',9]},{t:'smash',r:[1,2,3,0,0,0]},{t:'smash',r:[1,2,3]}])Arena.say(m);0`);await wait();ok('bad messages ignored',before===await state(g))
 // Falls: each kind of wound, on an avatar.
 for(const zone of ['head','leg','arm','torso']){await h.p.waitForTimeout(400);console.log('   fall',zone,await h.q(`(()=>{const a=[...Arena.room.players.values()].find(p=>p.id!==Arena.me).avatar;a.hp=1;a.fall=null;a.bleed=null;a.fellTo='${zone}';startFall(a,player);const y=[];let t=0;for(let i=0;i<180;i++){poseFall(a,1/60);if(i%30===0)y.push(+(a.fall.nodes.Neck.p.y-solidY(a.fall.nodes.Neck.p.x,a.fall.nodes.Neck.p.z,a.fall.nodes.Neck.p.y)).toFixed(2))}const r=JSON.stringify({manner:a.fall.manner,neck:y,moved:+a.fall.nodes.Hips.p.distanceTo(a.fall.nodes.Hips.initial).toFixed(2)});a.fall=null;return r})()`))}
 // Being hit, and a grenade close by.
 const hurt=JSON.parse(await g.q("(()=>{Lens.clear();player.hp=100;Match.locked=false;const foe=[...Arena.room.players.values()].find(p=>p.id!==Arena.me),was=camera.rotation.z;Arena.wound(20,foe);const n=Lens.count;Jolt.apply(.03);return JSON.stringify({n,hp:player.hp,style:camStyle(),state,roll:+(camera.rotation.z-was).toFixed(4)})})()"));ok('a hit flecks the lens and jolts the view',hurt.n>0&&hurt.roll!==0,JSON.stringify(hurt))
 // Ten seconds' worth of automatic fire from both sides in five, and what each frame took.
 for(const c of all)await c.q("(()=>{window.FT=[];let t=performance.now(),n=0;const s=camera.position.clone();(function f(){const now=performance.now();FT.push(now-t);t=now;if(FT.length<300){if(++n%3===0)for(let i=0;i<2;i++){const a=n*.13+i;resolveAttack(false,camera.position.clone(),new V(sin(a),.1*sin(n),cos(a)).normalize(),60,0)}requestAnimationFrame(f)}})()})()")
 await h.p.waitForTimeout(6500);console.log('   firefight frames',await h.q("(()=>{const s=FT.slice(5).sort((a,b)=>a-b);return JSON.stringify({n:s.length,middle:+s[s.length>>1].toFixed(1),slow5:+s[Math.floor(s.length*.95)].toFixed(1),worst:+s.at(-1).toFixed(1),fx:ImpactFX.stats})})()"));ok('still the same after a firefight',await state(h)===await state(g))
 await h.p.waitForTimeout(700);for(const c of all)await c.q('Smash.reset();0');const last=[await state(h),await state(g)];{const d=k=>{const A=JSON.parse(first[k]),B=JSON.parse(last[k]);return A.map((a,i)=>''+a===''+B[i]?'':i+': '+a+' > '+B[i]).filter(Boolean).slice(0,5).join(' ; ')};ok('whole again for a new match',last[0]===first[0]&&last[1]===first[1],d(0)+' | '+d(1))}
 ok('barriers back',(await h.q(`Smash.pieces['${key}'].every(p=>p.walls.every(o=>o.low>-900))`)))
 ok('no errors',!errors.length,errors.slice(0,4).join('\\n'))
}catch(e){console.log('STOPPED',String(e.stack||e).slice(0,900));process.exitCode=1}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(bad||process.exitCode?1:0)}})().catch(e=>{console.error(e);process.exit(1)})
