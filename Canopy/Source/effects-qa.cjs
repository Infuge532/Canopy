const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true})
let errors=[]
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>{if(errors.length<3)console.log(e.stack.slice(0,310));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,400));errors.push(m.text().slice(0,90))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'After')+'.html').href,{timeout:95000})
 await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})
 let q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 const shot=label=>p.screenshot({path:'Checks/'+label+'.jpg',quality:90})
 await q("startBasin('classic');patrols=false;requestPlay(true);prefs.cap=30;prefs.immortal=true;refreshWorld=true")
 await p.waitForTimeout(1200)
 await p.keyboard.press('p');await p.waitForFunction(()=>window.inspectWorld('swap===0&&propIndex===1'));await p.waitForTimeout(420)
 assert.ok(await q('compactActive&&viewRig.visible&&!rig.visible&&ammo===12'))
 await shot('Pistol')
 await q("ammo=9;inputAction('KeyR',true);inputAction('KeyR',false)")
 await p.waitForTimeout(2200)
 assert.ok(await q("ammo===12&&reload===0"))
 for(let [key,slot] of [['Digit7',2],['Digit8',3]]){
  await p.keyboard.press(key);await p.waitForFunction(i=>window.inspectWorld('swap===0&&propIndex==='+i),slot);await p.waitForTimeout(290)
  assert.ok(await q('compactActive&&viewRig.visible&&propIndex==='+slot+'&&viewModels[propIndex].visible'))
  await shot(slot===2?'SMG':'Sniper')
 }
 await p.keyboard.press('Digit2');await p.waitForTimeout(600)
 assert.ok(await q('!compactActive&&ammo===30&&rig.visible'))
 let stats=await q(`(()=>{
 const check=(ok,name)=>{if(!ok)throw Error(name)}
 let origin=player.root.position.clone(),a=actors[2],sides=[],n=0
 let x=origin.x,z=origin.z-2.8
 pitch=-.16;yaw=0;updatePlayer(.016)
 for(let mode of [0,1,2]){
  prefs.effects=mode;setEffectsMode();resetContacts()
  place(a,x,z);a.root.rotation.y=PI;animateActor(a,.01,0)
  let v=a.head.getWorldPosition(new V())
  damage(a,105,player,v);check(a.fall,'fall')
  updateContacts(.016);draw()
  check((dropMesh.count>0)===(mode>0),'particles '+mode)
  if(mode===2)check(a.fxTrim?.visible&&a.covered.length,'skin')
  else check(!a.fxTrim?.visible,'covered')
  for(let i=0;i<246;i++){
   poseFall(a,1/60);updateContacts(1/60)
   if(i===46||i===122)draw()
   check(a.fall.body.every(u=>Number.isFinite(u.p.y)),'joints')
   n++
  }
  check(a.fall.landed,'landed')
  sides.push({mode,hidden:a.covered.length,films:films.filter(a=>a.live).length,trim:!!a.fxTrim?.visible})
  check((mode===2)===films.some(a=>a.live),'material '+mode)
  if(mode===2){
   let film=films.find(o=>o.live),prior=film.goal
   let pt=new V(film.x,film.y+.1,film.z)
   fallenContact(a,pt,false);check(film.goal>prior,'flow')
   keepFallen(a)
   let o=Array.from(fieldObjects.values()).find(o=>o.type==='body')
   check(o?.root.getObjectByName('canopy_trim')?.visible,'clone')
   restingContact(o,pt,false);check(carrySettling.has(o),'settled reaction')
   for(let i=0;i<130;i++)stepCarry(.016)
   check(!carrySettling.has(o),'rest')
   prefs.effects=0;setEffectsMode()
   check(!o.root.getObjectByName('canopy_trim')?.visible&&!films.some(f=>f.live),'clean')
  }
 }
 prefs.effects=2;setEffectsMode()
 for(let i=0;i<130;i++){contactSpray(origin,true);updateContacts(.016)}
 check(drops.length<=192&&sprays.length<=4&&contactClouds.length<=12,'resource bound')
 resetRound()
 check(!compactActive&&dropMesh.count===0&&actors.every(a=>!a.broken),'reset')
 return {sides,frames:n,peakDroplets:drops.length,peakClouds:contactClouds.length}
 })()`)
 console.log(stats)
 let run=await q(`(()=>{
 let dt=1/48,frames=0,campsVisited=0
 prefs.effects=0;setEffectsMode()
 for(let j=0;j<entries.length;j++){
  entrance=j;resetRound();campsVisited++
  for(let i=0;i<210;i++){
   if(i===12)keys.add('KeyW')
   if(i===39)keys.delete('KeyW')
   if(i===100)inputAction('Space',true)
   if(i===101)inputAction('Space',false)
   yaw+=.006
   tick(dt);hands(dt)
   if(!Number.isFinite(camera.position.y))throw Error('invalid pose '+j)
   frames++
  }
 }
 startBasin('solo','', 'Testing')
 let days=0
 for(let d=0;d<10;d++){
  basin.clock=d*basinCycle+basinDay-.1
  for(let i=0;i<35;i++)tick(dt)
  basin.clock=(d+1)*basinCycle-.1
  for(let i=0;i<35;i++)tick(dt)
  days++
 }
 return {frames,campsVisited,days,ended:basin.ended}
 })()`)
 console.log(run)
 await p.waitForTimeout(430)
 assert.ok(run.ended);assert.equal(errors.length,0)
 fs.writeFileSync('Checks/effects.json',JSON.stringify({stats,run,errors},null,2))
}finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,570));process.exitCode=1})
