// Checks both villages: residents' rounds stay clear, and every shop, door,
// trader, board and stash can be walked to from the square.
// node build.cjs --out=Checks/Town.html --qa && node town-qa.cjs
const {chromium}=require('playwright')
;(async()=>{
const chrome=process.env.CHROME,browser=await chromium.launch({...(chrome?{executablePath:chrome}:{channel:'chrome'}),headless:true}),errors=[]
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>errors.push(e.stack.slice(0,500)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/Town.html').href+'?classic',{timeout:95000})
 await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})
 const q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 await q("patrols=false;$('lobby').hidden=true;requestPlay(true);prefs.immortal=true;0")
 await p.waitForFunction(()=>window.inspectWorld("state==='play'&&elapsed>.5"),null,{timeout:30000})
 const out=await q(`(()=>{
  if(Skydive.cinema||Skydive.air)Skydive.reset();state='paused'
  const bad=[],lost=[],homes=[]
  for(const [t,v] of villages.entries()){
   place(player,v.x+1,v.z+5);for(let i=0;i<60;i++)openForest();updateGrowth()
   const clear=(x,z,r=.24)=>{const y=solidY(x,z),[u,w]=wallSlide(x,y,z,r,1.65);return abs(u-x)+abs(w-z)<.001&&!solids.some(o=>o.top>y+.2&&o.bottom<y+1.6&&(o.x-x)**2+(o.z-z)**2<(o.r+r)**2)}
   for(const r of villagers.filter(r=>r.town.name===v.name))r.path.forEach((a,i)=>{
    const b=r.path[(i+1)%r.path.length],n=Math.ceil(a.distanceTo(b)/.2)
    for(let k=0;k<=n;k++){const x=mix(a.x,b.x,k/n),z=mix(a.z,b.z,k/n);if(!clear(x,z,r.keeper!==undefined||r.trader!==undefined?.204:.3)){bad.push([v.name,r.name,r.keeper!==undefined||r.trader!==undefined?'keeper':'round',i,+(x-v.x).toFixed(1),+(z-v.z).toFixed(1)]);break}}
   })
   // Flood the walkable ground from the square at quarter-metre steps.
   const n=281,id=(i,j)=>i+j*n,seen=new Uint8Array(n*n),start=[Math.round((1.2+35)*4),Math.round((8+35)*4)],todo=[start];seen[id(...start)]=1
   while(todo.length){const [i,j]=todo.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b;if(I<0||J<0||I>=n||J>=n||seen[id(I,J)])continue;if(!clear(v.x+I/4-35,v.z+J/4-35))continue;seen[id(I,J)]=1;todo.push([I,J])}}
   const near=(x,z,r)=>{for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(seen[id(i,j)]&&hypot(v.x+i/4-35-x,v.z+j/4-35-z)<r)return true;return false}
   for(const s of v.plan.sites){
    const at=(x,z)=>[s.x+x*s.c+z*s.s,s.z-x*s.s+z*s.c]
    const spots={front:[...at(0,s.d/2+2),1.4]}
    if(['shop','inn','forge','shed','chapel'].includes(s.type))spots.inside=[...at(s.type==='shop'?-s.w/2+1.3:0,s.type==='shop'?0:.6),.5]
    for(const [k,[x,z,r]] of Object.entries(spots))if(!near(x,z,r))lost.push([v.name,s.name,k])
   }
   for(const b of v.buildings)if(!near(b.x,b.z,.6))lost.push([v.name,b.name,'inside'])
   for(const [k,[a,b,h]] of v.plan.stalls.entries())if(!near(v.x+a+2*sin(h),v.z+b+2*cos(h),.5))lost.push([v.name,'stall '+k])
   const bd=v.buildings[t?5:4];if(!near(bd.x-5.3,bd.z+5.6,.6))lost.push([v.name,'bounty board']);if(!near(bd.x+2.41,bd.z+1.7,.6))lost.push([v.name,'trader']);const st=v.buildings[3];if(!near(st.x-2.62,st.z+3.48,2))lost.push([v.name,'stash'])
   for(const r of villagers.filter(r=>r.town.name===v.name)){const c=r.home.c,was=r.root.position.clone();homes.push([r.name,planRefuge(r,new V(c.x,c.h,c.z+4.75)).length]);r.root.position.copy(was)}
   // Flat ground right across the village.
   let hi=-99,lo=99;for(let a=-28;a<=28;a+=2)for(let b=-28;b<=28;b+=2){const y=ground(v.x+a,v.z+b);hi=max(hi,y);lo=min(lo,y)}
   if(hi-lo>.02)lost.push([v.name,'uneven',+(hi-lo).toFixed(2)])
  }
  return {bad,lost,homes,stalls:TownLook.inspect().stalls,keepers:TownLook.inspect().keepers}
 })()`)
 console.log(JSON.stringify(out,null,1).replace(/\n\s{4,}/g,' '),'errors',errors)
 if(errors.length||out.bad.length||out.lost.length||out.homes.some(h=>!h[1]))process.exitCode=1
}finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,900));process.exitCode=1})
