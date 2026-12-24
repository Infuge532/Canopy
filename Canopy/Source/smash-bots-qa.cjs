// Bots and breakables, and the story side: node smash-bots-qa.cjs <qa build>
const {openArena,breaks}=require('./arena-harness.cjs')
;(async()=>{const {browser,all,errors}=await openArena({file:process.argv[2],names:['Juniper'],width:640,height:400});let bad=0;const c=all[0],ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x)}
try{
 // Story and free roam first: shoot what is in front, nothing may throw.
 await c.q("prefs.effects=2;prefs.immortal=true;startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 const town=JSON.parse(await c.q("JSON.stringify({keys:Object.keys(Smash.pieces),town:(Smash.pieces.town||[]).length})"));ok('free roam has breakable windows',town.town>0,JSON.stringify(town))
 const r=JSON.parse(await c.q(`(()=>{let shots=0;const t0=performance.now();for(let i=0;i<120;i++){const a=i*.31;resolveAttack(false,camera.position.clone(),new V(sin(a),-.12+.2*sin(i),cos(a)).normalize(),60,0);shots++}return JSON.stringify({shots,ms:+((performance.now()-t0)/shots).toFixed(2),stats:ImpactFX.stats})})()`));ok('120 rounds in free roam',r.stats.holes>0,JSON.stringify(r));ok('a round costs under 6 ms, first cuts and all',r.ms<6,r.ms)
 await c.q("Smash.boom(player.root.position.clone(),4);0");await c.p.waitForTimeout(1500)
 // The town: houses, camps and the rest come apart, crates and windows with them.
 const kinds=JSON.parse(await c.q("(()=>{const k={};for(const p of Smash.pieces.town)k[p.kind]=(k[p.kind]||0)+1;return JSON.stringify(k)})()"));ok('free roam buildings are breakable',kinds.house>200,JSON.stringify(kinds))
 // In a story mission they hold, except for the pieces that were always loose.
 await c.q(breaks+";Smash.reset();0")
 const story=JSON.parse(await c.q("(()=>{const p=Smash.pieces.town.find(p=>p.auto&&!p.heavy&&p.walls.length>20),q=p.box.getCenter(new V());const was=Object.getOwnPropertyDescriptor(Campaign,'active');Object.defineProperty(Campaign,'active',{value:true,configurable:true,writable:true});Smash.boom(q,6);Smash.flush();const held=BK.lost(p);if(was)Object.defineProperty(Campaign,'active',was);else delete Campaign.active;Smash.boom(q,6);Smash.flush();const lost=BK.lost(p);Smash.reset();return JSON.stringify({held,lost,active:Campaign.active})})()"));ok('a building holds in the story and breaks in free roam',story.held===0&&story.lost>5,JSON.stringify(story))
 // A sight line through a wall opens once the wall has gone, for bots too.
 const see=JSON.parse(await c.q("(()=>{const id='meridian';DuelMaps.build(id);DuelMaps.show(id);Smash.show(id);const [i,s]=BK.walls(id,false)[0],p=Smash.pieces.meridian[i],A=BK.spot(p,s,.7,1.4),d=p.n.clone().negate(),before=wallRay(A,d,1.4);for(let i=0;i<49;i++)resolveAttack(false,A.clone().add(new V(0,(i%7-3)*.09,0)).addScaledVector(p.frame.d,(Math.floor(i/7)-3)*.09),d.clone(),80,0);Smash.flush();const after=wallRay(A,d,1.4),gone=BK.lost(p);Smash.reset();return JSON.stringify({before,after,gone,reset:wallRay(A,d,1.4)})})()"));ok('sight line opens through a hole',see.before<1.3&&see.after>=1.39&&see.reset<1.3,JSON.stringify(see))
 ok('no errors',!errors.length,errors.slice(0,4).join(' | '))
}catch(e){bad++;console.log('STOPPED',String(e.stack||e).slice(0,700))}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(bad?1:0)}})()
