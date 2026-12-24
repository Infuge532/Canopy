// Finds the same routes in two builds and compares how long they are and how long they took.
// node nav-qa.cjs Checks/Perf.html Checks/Base.html
const {openArena}=require('./arena-harness.cjs')
const ask=file=>openArena({file,names:['J'],width:640,height:360}).then(async({browser,all:[c],errors})=>{
 const {q,j,until}=c
 await q("startBasin('solo');0");await until("state==='play'&&player.hp>0",30000)
 const out=await j(`(()=>{TrailNavigation.reset();let t=performance.now();TrailNavigation.build();const grid=performance.now()-t,rows=[];let s=7;const r=()=>(s=s*16807%2147483647)/2147483647
  for(let n=0;n<60;n++){const a=new V(-80+r()*110,0,-16+r()*92),b=new V(-80+r()*110,0,-16+r()*92);t=performance.now();const w=TrailNavigation.path(a,b),ms=performance.now()-t;let c=0
   for(let i=1;i<w.length;i++){const p=w[i-1],k=w[i];c+=(p.x!==k.x&&p.z!==k.z?1.414:1)+Math.abs(p.y-k.y)*1.2+Math.max(0,-k.y)*1.4}
   rows.push([w.length,c,ms,w.length?[w[0].x,w[0].z,w.at(-1).x,w.at(-1).z].join():''])}return {grid,rows}})()`)
 await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);return {...out,errors}})
;(async()=>{const a=await ask(process.argv[2]),b=await ask(process.argv[3])
 const ms=x=>{const s=x.rows.map(r=>r[2]).sort((p,q)=>p-q);return `median ${s[30].toFixed(1)} worst ${s.at(-1).toFixed(1)} ms, grid ${x.grid.toFixed(0)} ms`}
 let worse=0,none=0,ends=0;a.rows.forEach((r,i)=>{const o=b.rows[i];if(!o[0])none++;if(!!r[0]!==!!o[0]||Math.abs(r[1]-o[1])>.05)worse++;if(r[3]!==o[3])ends++})
 console.log('new',ms(a));console.log('old',ms(b));console.log(worse||ends||a.errors.length?'FAIL':'PASS',`60 routes, ${none} with no way through, ${worse} of a different length, ${ends} with different ends`,a.errors.slice(0,2))
 process.exit(worse||ends?1:0)})()
