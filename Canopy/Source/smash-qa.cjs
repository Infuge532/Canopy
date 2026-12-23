// Two real copies of the game in one match: what one breaks, both see broken.
// node smash-qa.cjs <qa build> [map]
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs')
;(async()=>{const [file,map='meridian']=process.argv.slice(2),{browser,all,errors}=await openArena({file,width:900,height:560}),[h,g]=all;let bad=0
const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x)}
try{
 await joinRoom(all);await h.q(`Arena.room.map='${map}';Arena.room.mode='ten';0`);await h.p.locator('#pvpReady').waitFor()
 await h.q("Arena.room.map='"+map+"';0");await startMatch(all)
 ok('both on the map',(await g.q('Arena.room.map'))===map,await g.q('Arena.room.map'))
 for(const c of all)await c.q("prefs.cameraStyle=2;prefs.effects=2;0")
 const key=map==='ring'?'town':map
 const state=c=>c.q(`JSON.stringify(Smash.pieces['${key}'].map(p=>[p.kind,Math.round(p.hp),p.broken?1:0,p.cells?p.cells.filter(q=>q.gone).length:p.shards?p.shards.filter(s=>s.gone).length:0]))`)
 const first=[await state(h),await state(g)];ok('same pieces, same order',first[0]===first[1],JSON.parse(first[0]).length)
 // Fire for real: stand before a piece and send a round through resolveAttack.
 const fire=(c,kind,n,gun=0)=>c.q(`(()=>{const l=Smash.pieces['${key}'],p=l.find(p=>p.kind==='${kind}'&&!p.broken&&!p.heavy&&(p.kind!=='wall'||p.cells.some(q=>!q.strong&&!q.gone&&q.y>1.2)));if(!p)return 'none';const q=p.cells?.find(q=>!q.strong&&!q.gone&&q.y>1.2&&q.i>2),t=p.c?p.c.clone():q?q.at.clone():p.box.getCenter(new V()),n=p.n?p.n.clone():new V(1,0,.2).normalize()
   let from=null;for(const a of [0,PI,.6,-.6,2.5,-2.5,1.57,-1.57]){const d=n.clone().applyAxisAngle(upAxis,a),f=t.clone().addScaledVector(d,1.1);const c=surfaceShot(f,d.clone().negate(),1.4);if(p.kind==='pane'?c.distance>1.05:c.piece===p){from=f;break}}
   if(!from)return 'no line';const dir=t.clone().sub(from).normalize();for(let i=0;i<${n};i++)resolveAttack(false,from.clone(),dir.clone(),60,${gun});return l.indexOf(p)+' hp '+Math.round(p.hp)+(p.broken?' broken':'')+(p.cells?' gone '+p.cells.filter(q=>q.gone).length:'')})()`)
 const wait=()=>h.p.waitForTimeout(350)
 for(const [c,kind,n] of [[h,'pane',1],[g,'pane',4],[g,'crate',6],[h,'bottle',1],[h,'wall',4],[g,'wall',3],[g,'door',4]]){const r=await fire(c,kind,n);await wait();const a=await state(h),b=await state(g);if(r==='none')continue;ok(c.name+' hits '+kind,a===b&&r!=='no line',r)}
 ok('holes on the other screen',(await g.q('ImpactFX.stats.holes'))>0,await g.q('JSON.stringify(ImpactFX.stats)'))
 // An explosion, and a kick.
 await h.q(`(()=>{const p=Smash.pieces['${key}'].filter(p=>p.kind==='wall'||p.kind==='crate'||p.kind==='pane').at(-1);Smash.boom(p.c||p.box.getCenter(new V()),3.2)})()`);await wait()
 ok('explosion',await state(h)===await state(g))
 // Shooting through: a thin wall takes some of the damage, stone all of it.
 console.log('   through',await h.q(`(()=>{const out=[];for(const p of Smash.pieces['${key}'].filter(p=>p.kind==='wall'&&!p.heavy).slice(0,3)){const q=p.cells.find(q=>!q.gone&&q.y>1.5&&!q.strong);if(!q)continue;const f=q.at.clone().addScaledVector(p.n,.8),c=Smash.pierce(f,p.n.clone().negate(),30,0);out.push(c.passed.map(s=>s.contact.skin+' '+s.keep.toFixed(2)).join(',')+' > '+c.skin)}return JSON.stringify(out)})()`))
 // A thick wall: rounds and boots leave it standing, one grenade makes a way through, and it is still open next round.
 const thick=JSON.parse(await h.q(`(()=>{const l=Smash.pieces['${key}'],hits=[];for(const p of l){if(!(p.heavy&&p.kind==='wall')||p.frame.y0>1||p.frame.y1<1.9)continue
   for(let s=1.6;s<p.frame.L-1.6;s+=.5){const near=p.cells.filter(q=>!q.gone&&!q.thin&&abs(q.s-s)<1.1&&q.y<p.frame.y0+1.9);if(near.length<9)continue;const c=p.frame.o.clone().addScaledVector(p.frame.d,s);c.y+=p.frame.y0
    const A=c.clone().addScaledVector(p.n,.95),B=c.clone().addScaledVector(p.n,-.95),fa=solidY(A.x,A.z,c.y+.5),fb=solidY(B.x,B.z,c.y+.5);if(abs(fa-c.y)>.3||abs(fb-c.y)>.3)continue
    const clear=q=>{const v=new V(q.x,c.y+1.2,q.z);return !compound.some(o=>{if(p.walls.includes(o)||o.high<c.y+.3||o.low>c.y+1.6)return false;const [u,w]=localWall(o,v.x,v.z);return abs(u)<o.w+.32&&abs(w)<o.d+.32})};if(!clear(A)||!clear(B))continue
    hits.push([l.indexOf(p),s]);break}}
   return JSON.stringify(hits)})()`));console.log('   thick walls to try',thick.length)
 if(thick.length){
  // How much of a person's height is clear, at the best of three places a step apart (studs and posts stay up).
  const probe=(c,i,s)=>c.q(`(()=>{const p=Smash.pieces['${key}'][${i}];let best=0;for(const off of [0,-.5,.5]){const c=p.frame.o.clone().addScaledVector(p.frame.d,${s}+off);c.y+=p.frame.y0;let open=0;for(const h of [.5,1,1.6]){const a=c.clone().addScaledVector(p.n,.9);a.y+=h;if(wallRay(a,p.n.clone().negate(),1.8)>=1.79)open++}best=max(best,open)}return best})()`),count=(c,i)=>c.q(`Smash.pieces['${key}'][${i}].cells.filter(q=>q.gone).length`)
  let n=0;for(const [i,s] of thick.slice(0,8)){const had=await count(g,i)
   await h.q(`(()=>{const p=Smash.pieces['${key}'][${i}],c=p.frame.o.clone().addScaledVector(p.frame.d,${s});c.y+=p.frame.y0+1.1;const a=c.clone().addScaledVector(p.n,.9),d=p.n.clone().negate();for(let k=0;k<20;k++)resolveAttack(false,a.clone(),d.clone(),60,0);Smash.kick(a,d,surfaceShot(a,d,2),2)})()`);await wait()
   const held=await count(g,i)===had;await (n%2?g:h).q(`(()=>{const p=Smash.pieces['${key}'][${i}],c=p.frame.o.clone().addScaledVector(p.frame.d,${s}).addScaledVector(p.n,.5);c.y+=p.frame.y0+.15;Smash.boom(c,8.2)})()`);await wait()
   const a=await probe(h,i,s),b=await probe(g,i,s);ok('thick wall '+i+' at '+s+': 20 rounds hold, a grenade opens it on both screens',held&&a===3&&b===3,[held,a,b].join());n++}
  ok('both agree on every wall',await state(h)===await state(g))
  const kept=await state(h);for(const c of all)await c.q("Smash.tidy();0");ok('a new round leaves it broken',await state(h)===kept)}
 // A hostile message changes nothing and throws nothing.
 const before=await state(g);await h.q(`for(const m of [{t:'smash'},{t:'smash',m:'__proto__',h:[[0,0,0,0,0,9,0,0,0]]},{t:'smash',m:'${key}',h:[[99999,0,0,0,0,9,0,0,0],[0,0,null,0,0,9,0,0,0],'x']},{t:'smash',b:[1,2,'a',9]}])Arena.say(m);0`);await wait();ok('bad messages ignored',before===await state(g))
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
