// node build.cjs --out=Checks/Ragdoll06.html --qa && node ragdoll-qa.cjs
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1112,height:670}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,600));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/Ragdoll06.html').href,{timeout:180000})
  await page.waitForSelector('#load',{state:'hidden',timeout:180000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const out='../../evidence/06/motion/'
  fs.mkdirSync(out,{recursive:true})
  const snap=async(name)=>{
   await inspect('openForest();treeDetail();updateGrowth();campusLighting();draw()')
   await page.screenshot({path:out+'game-'+name+'.jpg',quality:94})
  }
  const report={}
  await inspect(`
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
   patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=false
   yaw=0;pitch=-.37;place(player,-8.6,14.15);updatePlayer(1/60);player.root.visible=false;player.shadow.visible=false
   window.trial=actors[1]
   window.testFrame=(frames)=>{for(let i=0;i<frames;i++){now+=1/60;poseFall(trial,1/60)}}
   window.poseProbe=()=>{
    let f=trial.fall,hip=f.nodes.Hips.p,neck=f.nodes.Neck.p
    const sim=f.sim
    return {capsules:sim.bodies.length,joints:sim.links.length,hinges:sim.links.filter(l=>l.hinge).length,
     t:f.time,hip:hip.toArray(),neck:neck.toArray(),clearance:hip.y-solidY(hip.x,hip.z,hip.y),
     maxError:max(...f.limbs.map(([u,v])=>abs(u.p.distanceTo(v.p)-u.initial.distanceTo(v.initial)))),
     floor:min(...f.body.map(n=>n.p.y-solidY(n.p.x,n.p.z,n.p.y))),
     finite:f.body.every(n=>n.p.toArray().every(Number.isFinite)),released:!sim.world}
   }
   window.testLook=(p)=>{camera.position.copy(p).add(new V(2.12,1.3,2.08));camera.lookAt(p);camera.updateProjectionMatrix()}
   place(trial,-8.58,8.6)
   trial.root.rotation.y=PI;trial.root.updateMatrixWorld(true)
   testLook(trial.chest.getWorldPosition(new V()))
  `)
  report.partial=await inspect(`(()=>{
   let a=trial,leg=a.legs[0],p=leg.shin.getWorldPosition(new V()).lerp(leg.foot.getWorldPosition(new V()),.3)
   impactMotion(a,player,p,33)
   let peak=0,anchor=a.contactMotion.start
   for(let i=0;i<35;i++){
    animateActor(a,1/60,0)
    if(a.partial)peak=max(peak,a.partial.sim.bodies[0].q.angleTo(new T.Quaternion()))
   }
   return {peak,anchor,reset:!a.partial}
  })()`)
  await inspect(`trial.hp=0;impactMotion(trial,{root:{position:new V(-8.6,2,6)}},trial.chest.getWorldPosition(new V()),63)
    startFall(trial,null);testFrame(6)`)
  report.start=await inspect('poseProbe()')
  await snap('release')
  await inspect('testFrame(27);testLook(trial.fall.nodes.Hips.p)')
  await snap('tumble')
  report.mid=await inspect('poseProbe()')
  report.save=await inspect(`(()=>{
   let data=JSON.parse(JSON.stringify(encodePatrol(trial)))
   let old=trial.fall.nodes.Hips.p.clone()
   restorePatrol(trial,data)
   return {drift:old.distanceTo(trial.fall.nodes.Hips.p),size:JSON.stringify(data).length}
  })()`)
  await inspect('testFrame(219);testLook(trial.fall.nodes.Hips.p)')
  report.stairs=await inspect('poseProbe()')
  await snap('stairs')
  report.flat=await inspect(`(()=>{
   place(trial,-8.41,12.97);trial.hp=0;startFall(trial,null);testFrame(240);testLook(trial.fall.nodes.Hips.p)
   return poseProbe()
  })()`)
  await snap('settled')
  report.drop=await inspect(`(()=>{
   keepFallen(trial)
   let obj=[...fieldObjects.values()].find(o=>o.type==='body')
   applyField({op:'lift',side:1,id:obj.id})
   for(let i=0;i<28;i++)hands(.016)
   applyField({op:'drop',side:1,id:obj.id,x:-8.56,z:11.7,bearing:0})
   let count=0
   for(let i=0;i<140;i++){
    stepCarry(.017)
    count=max(count,carrySettling.get(obj)?.proxy?.fall.sim?.bodies.length||0)
   }
   return {count,complete:!carrySettling.has(obj),position:obj.root.position.toArray(),stored:JSON.stringify(saveBody(obj)).length}
  })()`)
  report.first=await inspect(`(()=>{
    firstPersonFall()
    for(let i=0;i<238;i++)updateFall(1/60)
    return {camera:camera.position.toArray(),settled:player.recovery.time,capsules:player.recovery.sim.bodies.length}
  })()`)
  report.stats=await inspect('({...dollStats,engine:RAPIER.version()})')
  fs.writeFileSync(out+'ragdoll.json',JSON.stringify(report,null,2))
  console.log(report)
  assert.ok(report.partial.reset&&report.partial.peak>.01)
  assert.ok(report.save.drift<.005)
  assert.ok(report.stairs.capsules===10&&report.stairs.hinges===4)
  for(let sample of [report.stairs,report.flat]){
   assert.ok(sample.finite&&sample.released&&sample.clearance>.04&&sample.clearance<.58&&sample.maxError<.03)
  }
  assert.ok(report.drop.complete&&report.drop.count===10)
  assert.ok(report.first.settled>=3.85&&report.first.camera.every(Number.isFinite))
  assert.equal(report.stats.created,report.stats.freed)
  assert.equal(report.stats.rejected,0)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
