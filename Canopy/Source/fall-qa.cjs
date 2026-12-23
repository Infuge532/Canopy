// Every kind of fall, many times over, in the open and beside a wall: each must
// end on the floor. node fall-qa.cjs <qa build>
const {openArena}=require('./arena-harness.cjs')
;(async()=>{const {browser,all,errors}=await openArena({file:process.argv[2],names:['Juniper'],width:480,height:300});let bad=0
try{const c=all[0];await c.q("prefs.effects=2;prefs.immortal=true;startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 await c.q(`(()=>{const id='meridian';DuelMaps.build(id);const m=DuelMaps.get(id);DuelMaps.show(id);if(typeof Smash!=='undefined')Smash.show(id);state='map';window.LM={X:m.X,Y:DUEL_LOTS.find(l=>l.id===id).y,Z:m.Z}})()`)
 for(const place of ['wall','open'])for(const zone of ['head','leg','arm','torso']){const r=JSON.parse(await c.q(`(()=>{const out=[],was=dollStats.rejected;for(let n=0;n<10;n++){const a=actors[1+n%4];for(const b of actors.slice(1)){if(b.fall){freeRagdoll(b.fall.sim);b.fall=null}b.root.position.set(900+actors.indexOf(b)*9,0,900)}
  a.fall=null;place(a,LM.X-3.4,LM.Z);a.root.position.set(LM.X-3.4,LM.Y,LM.Z+${place==='wall'?20.95:18.6});a.root.rotation.y=PI;a.hp=50;a.dead=0;a.vel.set(0,0,0);a.bleed=null;animateActor(a,.03,0);a.root.updateMatrixWorld(true);player.root.position.set(LM.X-2.8,LM.Y,LM.Z+${place==='wall'?23.6:21.6})
  a.hp=0;a.fellTo='${zone}';startFall(a,player);let drop=0,most=0;for(let i=0;i<225;i++){poseFall(a,1/60);const k=a.fall.nodes.Neck.p.y-LM.Y;if(!drop&&k<.7)drop=i/60;most=max(most,k)}
  const f=a.fall.nodes;out.push([+(f.Neck.p.y-LM.Y).toFixed(2),+(f.Hips.p.y-LM.Y).toFixed(2),+drop.toFixed(2),+most.toFixed(2)])}
  return JSON.stringify({out,rejected:dollStats.rejected-was})})()`)),up=r.out.filter(v=>v[0]>.62||v[1]>.62).length,av=i=>(r.out.reduce((n,v)=>n+v[i],0)/r.out.length).toFixed(2)
  if(up>1||r.rejected)bad++;console.log(up>1||r.rejected?'FAIL':'ok  ',place,zone,'left propped',up,'of 10, rejected',r.rejected,'neck',av(0),'hips',av(1),'seconds to go down',av(2),'highest',av(3))}
 if(errors.length)bad++;console.log('errors',errors.slice(0,4))
}catch(e){bad++;console.log('STOPPED',String(e.stack||e).slice(0,700))}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(bad?1:0)}})()
