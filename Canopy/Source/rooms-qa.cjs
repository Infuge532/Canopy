const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 let br=await chromium.launch({channel:'chrome',headless:true}),errs=[]
 try{
 const p=await br.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>{console.log(e.stack.slice(0,410));errs.push(e.message)})
 p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,350));errs.push(e.text().slice(0,120))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'After')+'.html').href,{timeout:95000})
 await p.waitForFunction(()=>typeof inspectWorld==='function'&&document.querySelector('#load').hidden,null,{timeout:95000})
 let q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 const shot=label=>p.screenshot({path:'Checks/'+label+'.jpg',quality:89})
 await q("startBasin('classic');patrols=false;entrance=8;requestPlay(true);prefs.cap=30;refreshWorld=true")
 await p.waitForTimeout(1400);await shot('PalmRelay')
 const results=await q(`(()=>{
 const check=(ok,name)=>{if(!ok)throw Error(name)}
 let maxStep=0,steps=0,obstructed=[],untargetable=[],floating=[]
 function focus(o,x,z){
  let y=stairY(x,z)
  player.root.position.set(x,y,z);player.vel.set(0,0,0)
  yaw=Math.atan2(x-o.point.x,z-o.point.z)
  pitch=Math.atan2(o.point.y-y-1.645,Math.max(.02,Math.hypot(x-o.point.x,z-o.point.z)-.29))
  updatePlayer(0);supplies(0)
 }
 for(let d of shutters){
  let {x,z,h}=d.c
  focus(d,x,z+4.65)
  check(roomFocus===d,'door focus '+d.id)
  useRoom();stepRooms(.7)
  let origin=new V(x,h+1.23,z+4.68)
  check(d.t===0&&wallRay(origin,new V(0,0,-1),2.5)<1.58,'closed ray '+d.id)
  setDoor(d,true);stepRooms(.7)
  check(wallRay(origin,new V(0,0,-1),2.5)>2.42,'open ray '+d.id)
  player.root.position.set(x,h,z+3.18)
  setDoor(d,false);check(d.open,'safety')
 }
 for(let s of seats){
  let {x,z}=s.target
  let can=false
  for(let j of [0,1,-1,2,3,-3,4,-4]){
   let angle=s.yaw+j*PI/4
   let a=x-sin(angle)*1.03,b=z-cos(angle)*1.03
   focus(s,a,b)
   let wall=wallSlide(a,player.root.position.y,b,.235,1.6)
   if(wall&&hypot(wall[0]-a,wall[1]-b)>.05)continue
   if(roomFocus===s){can=true;break}
  }
  if(!can){obstructed.push(s.kind+s.id);continue}
  let start=player.root.position.clone()
  useRoom()
  function simulate(n){for(let i=0;i<n;i++){
   let eye=camera.position.clone();updatePlayer(1/60)
   check(Number.isFinite(camera.position.y),'pose');maxStep=max(maxStep,eye.distanceTo(camera.position));steps++
  }}
  simulate(40)
  check(player.root.position.distanceTo(s.target)<.01,'seat '+s.id)
  if(s.kind==='cot'){
   restInput('Space',false);simulate(46);check(camera.position.y-s.target.y<.86,'lie')
  }
  restInput('KeyE',false);simulate(90)
  check(!restingAt&&player.root.position.distanceTo(start)<.01,'exit')
 }
 for(let n of notes){
  focus(n,n.point.x,n.point.z+1.23)
  if(roomFocus!==n)untargetable.push(n.title)
 }
 for(let item of gear){
  let p=item.g.position
  if(!Number.isFinite(p.y)||p.y<stairY(p.x,p.z)-.09)floating.push(item.kind)
 }
 for(let k of ['ration','lamp','badge']){
  let item=gear.find(o=>o.kind===k),p=item.g.position
  focus({point:p},p.x,p.z+1.17)
  check(nearItem===item,'pickup focus '+k+' '+nearItem?.kind)
  takeItem();takeItem();check(qty(k)===1,'duplicate '+k)
  useStored(k);useFX=null
 }
 check(lampOn&&badgeOn&&hunger===100,'new gear')
 for(let i=0;i<60;i++)impactPuff(player.root.position)
 check(impactDust.length===28,'pool cap')
 tickMist(1);check(!impactDust.some(o=>o.o.visible),'cleanup')
 resetRound()
 check(!lampOn&&!badgeOn&&!restingAt&&shutters.every(d=>d.open)&&gear.every(o=>o.g.visible),'reset')
 return {doors:shutters.length,seats:seats.length,notes:notes.length,gear:gear.length,maxStep,steps,obstructed,untargetable,floating}
 })()`)
 console.log(results)
 fs.writeFileSync('Checks/rooms.json',JSON.stringify(results,null,2))
 await q("let s=seats.find(s=>s.kind==='bench');place(player,s.target.x,s.target.z-1);yaw=PI;roomFocus=s;useRoom();pitch=-.23")
 await p.waitForTimeout(1150);await shot('Bench')
 await q("restInput('KeyE',false)")
 await p.waitForTimeout(850)
 await q("let s=seats.at(-2);place(player,s.target.x+1,s.target.z);roomFocus=s;useRoom();pitch=-.2")
 await p.waitForTimeout(800);await q("restInput('Space',false)");await p.waitForTimeout(850);await shot('Cot')
 assert.deepEqual(errs,[]);assert.equal(results.obstructed.length+results.untargetable.length+results.floating.length,0)
 }finally{await br.close()}
})().catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1})
