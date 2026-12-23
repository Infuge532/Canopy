// Bots and breakables, and the story side: node smash-bots-qa.cjs <qa build>
const {openArena}=require('./arena-harness.cjs')
;(async()=>{const {browser,all,errors}=await openArena({file:process.argv[2],names:['Juniper'],width:640,height:400});let bad=0;const c=all[0],ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x)}
try{
 // Story and free roam first: shoot what is in front, nothing may throw.
 await c.q("prefs.effects=2;prefs.immortal=true;startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 const town=JSON.parse(await c.q("JSON.stringify({keys:Object.keys(Smash.pieces),town:(Smash.pieces.town||[]).length})"));ok('free roam has breakable windows',town.town>0,JSON.stringify(town))
 const r=JSON.parse(await c.q(`(()=>{let shots=0;const t0=performance.now();for(let i=0;i<120;i++){const a=i*.31;resolveAttack(false,camera.position.clone(),new V(sin(a),-.12+.2*sin(i),cos(a)).normalize(),60,0);shots++}return JSON.stringify({shots,ms:+((performance.now()-t0)/shots).toFixed(2),stats:ImpactFX.stats})})()`));ok('120 rounds in free roam',r.stats.holes>0,JSON.stringify(r));ok('a round costs under 3.5 ms',r.ms<3.5,r.ms)
 await c.q("Smash.boom(player.root.position.clone(),4);0");await c.p.waitForTimeout(1500)
 // A sight line through a wall opens once the wall has gone, for bots too.
 const see=JSON.parse(await c.q(`(()=>{const id='meridian';DuelMaps.build(id);DuelMaps.show(id);Smash.show(id);const p=Smash.pieces.meridian.find(p=>p.kind==='wall'&&!p.heavy),q=p.cells.find(q=>!q.strong&&q.y>1.2&&q.y<1.8&&q.i>3),A=q.at.clone().addScaledVector(p.n,.7),B=q.at.clone().addScaledVector(p.n,-.7),d=B.clone().sub(A).normalize(),before=wallRay(A,d,1.4),low=p.walls.length;for(let i=0;i<8;i++)resolveAttack(false,A.clone(),d.clone(),80,0);const after=wallRay(A,d,1.4),gone=p.cells.filter(q=>q.gone).length;Smash.reset();return JSON.stringify({before,after,gone,reset:wallRay(A,d,1.4)})})()`));ok('sight line opens through a hole',see.before<1.3&&see.after>=1.39&&see.reset<1.3,JSON.stringify(see))
 ok('no errors',!errors.length,errors.slice(0,4).join(' | '))
}catch(e){bad++;console.log('STOPPED',String(e.stack||e).slice(0,700))}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(bad?1:0)}})()
