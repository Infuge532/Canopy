// The Meridian's guardrails: every gun breaks them, and both players see it.
// A rail breaks where it is hit: a baluster cut near the foot loses what is
// above the cut, and the ones beside it stay. node rail-qa.cjs <qa build>
const {openArena,joinRoom,startMatch,breaks}=require('./arena-harness.cjs')
;(async()=>{const {browser,all,errors}=await openArena({file:process.argv[2],width:1200,height:700}),[h,g]=all;let bad=0
const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x)}
try{
 await joinRoom(all);await h.q("Arena.room.map='meridian';Arena.room.mode='ten';0");await h.p.locator('#pvpReady').waitFor();await h.q("Arena.room.map='meridian';0");await startMatch(all)
 for(const c of all)await c.q(breaks);const state=c=>c.q("BK.state('meridian')")
 const a=await state(h);ok('same pieces on both',a===await state(g),JSON.parse(a).filter(p=>p[0]==='rail').length+' rail sections')
 ok('each rail has triangles',await h.q("Smash.pieces.meridian.filter(p=>p.kind==='rail').every(p=>p.ranges.length>1&&!p.box.isEmpty())"))
 const one=JSON.parse(await h.q(`(()=>{for(const p of Smash.pieces.meridian.filter(p=>p.kind==='rail')){Smash.debug.graph(p);const posts=p.bodies.filter(b=>b.type==='bar'&&abs(b.F.a[0][1])>.9&&b.hi-b.lo>.5&&!b.fixed&&b.thick<.2);if(posts.length<5)continue
   for(const b of posts.slice(2,-2)){const t=new V(b.F.c[0],b.lo+.22,b.F.c[2]);for(let k=0;k<8;k++){const d=new V(cos(k*PI/4),0,sin(k*PI/4)),f=t.clone().addScaledVector(d,1);if(Smash.bodyAt(surfaceShot(f,d.clone().negate(),1.4))!==b)continue
    for(let i=0;i<4&&!b.torn&&!b.gone;i++)resolveAttack(false,f.clone(),d.clone().negate(),60,0);Smash.flush();const left=(b.cells||[]).filter(c=>!c.gone);return JSON.stringify({top:+(b.hi-b.lo).toFixed(2),left:left.length?+(Math.max(...left.map(c=>c.yhi))-b.lo).toFixed(2):0,stub:left.length,others:posts.filter(q=>q!==b&&(q.gone||q.torn)).length,whole:p.broken})}}}return '{}'})()`))
 ok('shot low, a baluster loses its top and leaves a stub, the rest stands',one.stub>0&&one.left<one.top*.55&&!one.others&&!one.whole,JSON.stringify(one))
 const r=JSON.parse(await h.q(`(()=>{const l=Smash.pieces.meridian.filter(p=>p.kind==='rail'),out=[];let k=0
  for(const gun of gunIds){let done=null
   while(!done&&k<l.length*3){const p=l[k++%l.length];if(p.broken)continue;Smash.debug.graph(p);for(const b of p.bodies){if(b.gone||b.fixed||b.film||!b.shot)continue;const t=new V(...b.F.c)
    for(let n=0;n<8&&!done;n++){const d=new V(cos(n*PI/4),.15,sin(n*PI/4)).normalize(),f=t.clone().addScaledVector(d,1.2);if(Smash.bodyAt(surfaceShot(f,d.clone().negate(),1.4))!==b)continue
     const was=BK.lost(p);let s=0;while(BK.lost(p)===was&&s<24){resolveAttack(false,f.clone(),d.clone().negate(),60,gun);Smash.flush();s++}
     done=[gun,s,BK.lost(p)>was]}if(done)break}}
   out.push(done||[gun,-1])}return JSON.stringify(out)})()`))
 ok('every gun breaks a rail',r.every(e=>e[2]),r.map(e=>e[0]+':'+e[1]).join(' '))
 await h.p.waitForTimeout(3500);{const A=JSON.parse(await state(h)),B=JSON.parse(await state(g)),d=A.map((p,i)=>[i,p,B[i]]).filter(([,p,q])=>p+''!==q+'');ok('both players see the same',!d.length,JSON.stringify(d.slice(0,8)))}
 console.log('errors',errors.slice(0,5));if(errors.length)bad++
}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(bad?1:0)}})().catch(e=>{console.error(e);process.exit(1)})
