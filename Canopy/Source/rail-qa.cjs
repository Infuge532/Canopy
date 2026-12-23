// The Meridian's guardrails: every gun breaks them, and both players see it.
// node rail-qa.cjs <qa build>
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs')
;(async()=>{const {browser,all,errors}=await openArena({file:process.argv[2],width:1200,height:700}),[h,g]=all;let bad=0
const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x)}
try{
 await joinRoom(all);await h.q("Arena.room.map='meridian';Arena.room.mode='ten';0");await h.p.locator('#pvpReady').waitFor();await h.q("Arena.room.map='meridian';0");await startMatch(all)
 const state=c=>c.q("JSON.stringify(Smash.pieces.meridian.map(p=>[p.kind,Math.round(p.hp),p.broken?1:0]))")
 const a=await state(h);ok('same pieces on both',a===await state(g),JSON.parse(a).filter(p=>p[0]==='rail').length+' rail sections')
 ok('each rail has triangles',await h.q("Smash.pieces.meridian.filter(p=>p.kind==='rail').every(p=>p.ranges.length>1&&!p.box.isEmpty())"))
 const r=JSON.parse(await h.q(`(()=>{const l=Smash.pieces.meridian.filter(p=>p.kind==='rail'),out=[];let k=0
  for(const gun of gunIds){let done=null
   while(!done&&k<l.length){const p=l[k++];if(p.broken||!p.walls.length)continue;const t=p.box.getCenter(new V());t.y=p.box.max.y-.1
    for(let n=0;n<16&&!done;n++){const d=new V(cos(n*PI/8),.25,sin(n*PI/8)).normalize(),f=t.clone().addScaledVector(d,1.3);if(surfaceShot(f,d.clone().negate(),1.5).piece!==p)continue
     let s=0;while(!p.broken&&s<20){resolveAttack(false,f.clone(),d.clone().negate(),60,gun);s++}
     done=[gun,s,p.broken,p.walls.every(w=>w.high<-900)]}}
   out.push(done||[gun,-1])}return JSON.stringify(out)})()`))
 ok('every gun breaks a rail',r.every(e=>e[2]&&e[3]),r.map(e=>e[0]+':'+e[1]).join(' '))
 await h.p.waitForTimeout(600);{const A=JSON.parse(await state(h)),B=JSON.parse(await state(g)),d=A.map((p,i)=>[i,p,B[i]]).filter(([,p,q])=>p[2]!==q[2]||!p[2]&&p[1]!==q[1]);ok('both players see the same',!d.length,JSON.stringify(d.slice(0,8)))}
 console.log('errors',errors.slice(0,5));if(errors.length)bad++
}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(bad?1:0)}})().catch(e=>{console.error(e);process.exit(1)})
