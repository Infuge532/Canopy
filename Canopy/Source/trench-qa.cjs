const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const br=await chromium.launch({channel:'chrome',headless:true}),errors=[]
 try{
 const p=await br.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'After')+'.html').href,{timeout:95000})
 await p.waitForFunction(()=>typeof inspectWorld==='function'&&document.querySelector('#load').hidden,null,{timeout:95000})
 let q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 await q("startBasin('classic');patrols=false;entrance=0;requestPlay(true);prefs.cap=0;refreshWorld=true")
 await p.waitForTimeout(850)
 let result=await q(`(()=>{
 const p=player.root.position,problems=[]
 let routes=0,underpasses=0,presses=0,ceilings=0,steps=0,maxStep=0
 const place=(x,y,z)=>{jump=up=0;stance=1;p.set(x,y,z);player.vel.set(0,0,0)}
 for(let t of ditches){
  for(let z of [-5.5,5.5]){
   for(let side of [-1,1])for(let fps of [20,60,120])for(let line of [-.85,0,.85]){
    let u=z+line,c=cutX(t,u),x=c+2.29*side
    place(x,stairY(x,u),u)
    player.vel.x=-side*6.4
    for(let i=0;i<Math.ceil(.71*fps);i++){
     let y=p.y;moveActor(player,1/fps);steps++;maxStep=max(maxStep,abs(y-p.y))
     if(abs(y-p.y)>.205||p.y<trenchRim(u)-.18||abs(p.z-u)>.16){problems.push(['deck',t.x,u,side,fps,...p.toArray(),y,JSON.stringify({x,c:cutX(t,u),walls:wallsNear(p.x,p.z,.235).filter(o=>o.high>p.y+.22&&o.low<p.y+1.63&&abs(localWall(o,p.x,p.z)[0])<o.w+.25&&abs(localWall(o,p.x,p.z)[1])<o.d+.25),rocks:solids.filter(o=>hypot(o.x-p.x,o.z-p.z)<o.r+.253).map(o=>[o.x,o.z,o.r])})]);break}
    }
    if((p.x-c)*side>-2.05)problems.push(['exit',t.x,u,side,fps,...p.toArray()])
    routes++
   }
   place(cutX(t,z),trenchFloor(z)+.096,z)
   jump=.84;up=1;moveActor(player,1/30)
   if(p.y+1.72>trenchRim(z)-.075)problems.push(['ceiling',t.x,z,p.y]);ceilings++
  }
  for(let sign of [-1,1])for(let fps of [20,60,120]){
   let z=-sign*14.15;place(cutX(t,z),stairY(cutX(t,z),z),z)
   for(let i=0;i<fps*6&&sign*p.z<14;i++){
    let y=p.y
    player.vel.z=6.4*sign
    player.vel.x=(cutX(t,p.z+player.vel.z/fps)-p.x)*fps
    moveActor(player,1/fps);steps++
    if(abs(y-p.y)>.26||abs(p.x-cutX(t,p.z))>.93){problems.push(['below',t.x,sign,fps,...p.toArray(),y,JSON.stringify({x,c:cutX(t,u),walls:wallsNear(p.x,p.z,.235).filter(o=>o.high>p.y+.22&&o.low<p.y+1.63&&abs(localWall(o,p.x,p.z)[0])<o.w+.25&&abs(localWall(o,p.x,p.z)[1])<o.d+.25),rocks:solids.filter(o=>hypot(o.x-p.x,o.z-p.z)<o.r+.253).map(o=>[o.x,o.z,o.r])})]);break}
   }
   if(sign*p.z<14)problems.push(['blocked',t.x,sign,fps,...p.toArray()])
   underpasses++
  }
  for(let z=-10;z<=10;z+=.5)for(let side of [-1,1]){
   place(cutX(t,z),trenchFloor(z)+.096,z)
   player.vel.x=side*6.4
   for(let i=0;i<6;i++){moveActor(player,.05);steps++}
   if(abs(p.x-cutX(t,p.z))>.84||p.y-jump>max(trenchFloor(p.z),Mantle.support(p.x,p.z,trenchFloor(p.z)+bootStep+.1))+.175)problems.push(['leak',t.x,z,side,...p.toArray()])
   presses++
  }
 }
 return {routes,underpasses,presses,ceilings,steps,maxStep,errors:problems.length,examples:problems.slice(0,5)}
 })()`)
 console.log(result)
 for(let [name,x,z,yaw,pitch] of [['bridge','cutX(ditches[0],5.5)+2.46',5.5,1.57,-.38],['trench','cutX(ditches[1],3)',3,3.12,-.08]]){
 await q('player.root.position.set('+x+',stairY('+x+','+z+'),'+z+');player.vel.set(0,0,0);yaw='+yaw+';pitch='+pitch+';refreshWorld=true')
 await p.waitForTimeout(700)
 const stats=await q(`new Promise(resolve=>{
 let samples=[],old=draw
 draw=()=>{samples.push(performance.now());old()
 if(samples.length===91){
 draw=old
 let delays=samples.slice(1).map((x,i)=>x-samples[i]).sort((a,b)=>a-b)
 resolve({fps:+(90000/(samples[90]-samples[0])).toFixed(1),median:delays[45],p95:delays[85]})
 }}
 })`)
 result[name]=stats;console.log(name,stats)
 await p.screenshot({path:'Checks/'+name+'.jpg',quality:89})
 }
 fs.writeFileSync('Checks/trench.json',JSON.stringify(result,null,2))
 assert.deepEqual(errors,[]);assert.equal(result.errors,0)
 }finally{await br.close()}
})()
