// node build.cjs --out=Checks/Stride05.html --qa && node stride-qa.cjs
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1112,height:670}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,600));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/Stride05.html').href,{timeout:180000})
  await page.waitForSelector('#load',{state:'hidden',timeout:180000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const out='../../evidence/05/motion/'
  fs.mkdirSync(out,{recursive:true})
  const snap=async(name)=>{
   await inspect('openForest();treeDetail();updateGrowth();campusLighting();draw()')
   await page.screenshot({path:out+'game-'+name+'.jpg',quality:94})
  }
  const report={}
  await inspect(`
    $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
    patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false
    yaw=0;pitch=-.1;overlay.visible=true;keys.clear();swap=0;runWeight=0
    Object.assign(prefs,{headBob:true,motion:1,fov:83})
    window.motionStep=(amount=1)=>{for(let i=0;i<amount;i++){now+=1/60;updatePlayer(1/60);hands(1/60)}}
    window.originStep=()=>{
     clearStride();resetRoll();pitch=-.1;yaw=0;stance=1;jump=up=0
     keys.clear();place(player,-8.56,13.12);motionStep(42)
    }
    originStep()`)
  const measure=async(label,cmd,picture=true)=>{
   report[label]=await inspect(`(()=>{${cmd};
    const vec=b=>player.root.worldToLocal(b.getWorldPosition(new V())).toArray()
    const pos=v=>v.toArray().map(x=>+x.toFixed(5))
    let p=player.root.position
    let numbers=[...camera.quaternion.toArray(),...vec(player.hips),...vec(player.head),...rig.rotation.toArray().slice(0,3)]
    if(!numbers.every(Number.isFinite))throw Error('Nonfinite pose')
    return {fpsCameraSample:60,fov:camera.fov,bank:camera.rotation.z*180/PI,eye:camera.position.y-p.y,quat:pos(camera.quaternion),wall:armLag.wall,rig:rig.visible,prone:stride.prone,slide:stride.slide,swim:stride.swim,phase:stride.stroke,arms:braceHands.filter(b=>b.palm.visible).length,hips:vec(player.hips),head:vec(player.head),landing:stride.land,roll:rolling?.phase}
   })()`)
   console.log(label,JSON.stringify(report[label]))
   if(picture)await snap(label)
  }
  await measure('standing','motionStep(3)')
  await measure('lean',"keys.add('AltLeft');keys.add('KeyD');motionStep(19)")
  await measure('sprint',"originStep();keys.add('KeyW');keys.add('ShiftLeft');motionStep(20)")
  await measure('slide',"strideButton('ControlLeft');keys.clear();motionStep(12)")
  await measure('anticipate',"originStep();stride.waiting=.085;motionStep(4)",false)
  await measure('jump',"motionStep(23)",false)
  await measure('landing',"for(let i=0;i<54&&!stride.land;i++)motionStep();motionStep(4)")
  await measure('prone',"originStep();strideButton('KeyL');motionStep(50)")
  await measure('crawl',"pitch=-.63;keys.add('KeyW');motionStep(34)")
  await measure('wall',`originStep();
   let c=camps.find(c=>c.kind==='cabin')
   if(c){
    place(player,c.x+1.11,c.z+4.43)
    keys.add('KeyW');motionStep(30);keys.clear();motionStep(19)
   }
  `)
  await measure('roll-start',`originStep();state='play'
   for(let i=0;i<8&&!rolling;i++){yaw=i*PI/4;startRoll()}
   state='paused';if(!rolling)throw Error('no roll')
   motionStep(8)`)
  await measure('roll-inverted','motionStep(10)')
  await measure('recover','motionStep(20)')
  await measure('swim',`originStep()
   let q=null
   for(let z=12;z>=-18&&!q;z-=.5)for(let x=-6;x<8;x+=.3){
    let y=stairY(x,z)
    if(y<-.55&&travelClear(x,y,z,1,false)){q={x,z};break}
   }
   if(!q)throw Error('no river')
   place(player,q.x,q.z);motionStep(39)`)
  await measure('swim-pull','motionStep(38)')
  await measure('waterline','crouchLatch=true;prefs.toggleCrouch=true;motionStep(19)')
  await measure('leave','originStep();motionStep(26)',false)
  await measure("reduced",`prefs.motion=0;prefs.headBob=false;originStep();state='play'
   for(let i=0;i<8&&!rolling;i++){yaw=i*PI/4;startRoll()}
   state='paused';motionStep(18)`,false)
  report.openings=await inspect(`(()=>{
   prefs.motion=1;originStep();let available=0,checked=0,blocked=[],center=0
   for(let c of camps.filter(c=>c.kind==='cabin')){
    // Test both front windows in both directions. Compare to the same
    // room without the projecting shutters, retaining all furniture.
    let list=compound.filter(o=>Math.abs(o.x-c.x)<3.5&&Math.abs(o.z-c.z-3.25)<.0001&&Math.abs(o.w-.3375)<.0001&&Math.abs(o.d-.0345)<.0001)
    if(list.length!==4)throw Error('shutter count '+list.length)
    if(list.every(o=>Math.abs(o.x-c.x)-Math.abs(o.c)*o.w-Math.abs(o.s)*o.d>.756))center++
    for(let s of [-1,1])for(let inside of [-1,1])for(let bias of [-.4,0,.4]){
     yaw=inside>0?0:PI;let z=c.z+3+.61*inside,x=c.x+2.27*s+bias
     place(player,x,z)
     let clear=travelRoute()?.label==='Vault window'
     list.forEach(o=>o.high=-Infinity)
     let availableBefore=travelRoute()?.label==='Vault window'
     list.forEach(o=>o.high=c.h+2.28)
     checked++;if(availableBefore){available++;if(!clear)blocked.push([c.name,s,inside,bias])}
    }
   }
   return {checked,available,blocked,center,cabins:camps.filter(c=>c.kind==='cabin').length}
  })()`)
  console.log('openings',report.openings)
  fs.writeFileSync(out+'camera.json',JSON.stringify(report,null,2))
  assert.equal(report.standing.fov,83)
  assert.ok(report.sprint.fov>87&&Math.abs(report.lean.bank)>12)
  assert.ok(report.slide.slide>0&&report.slide.eye<1.2)
  assert.ok(report.anticipate.eye<report.standing.eye&&report.landing.landing>.18)
  assert.ok(report.prone.prone>.99&&report.prone.hips[1]<.26)
  assert.ok(report.wall.wall>.55)
  assert.ok(report['roll-inverted'].roll>.47&&Math.abs(report['roll-inverted'].quat[3])<.33)
  assert.ok(!report.recover.roll)
  assert.ok(report.reduced.roll>.47&&Math.abs(report.reduced.bank)<.001)
  assert.ok(report.swim.swim&&report.swim.arms===2&&!report.swim.rig&&report.leave.rig&&!report.leave.arms)
  assert.equal(report.openings.center,report.openings.cabins)
  assert.ok(report.openings.available>0)
  assert.deepEqual(report.openings.blocked,[])
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()

