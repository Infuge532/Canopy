// node build.cjs --out=Checks/roll.html --qa && node controls-qa.cjs
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const report={errors:[]}
const sample=process.argv.includes('--capture')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1152,height:648}})
  page.setDefaultTimeout(70000)
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,180)))
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  await page.goto(pathToFileURL(path.resolve('Checks/roll.html')).href,{timeout:90000})
  await page.waitForSelector('#load',{state:'hidden'})
  await page.waitForFunction(()=>typeof window.inspectWorld==='function')
  report.defaults=await inspect("[prefs.toggleCrouch,prefs.effects,keyName('KeyC')]")
  assert.deepEqual(report.defaults,[true,2,'C'])
  await page.click('#lobbySettings')
  await page.click('#toggleCrouch')
  await page.selectOption('#effects','1')
  await page.click('#options summary')
  await page.click('[data-action="KeyC"]')
  await page.keyboard.press('t')
  await page.click('[data-action="KeyP"]')
  await page.keyboard.press('y')
  report.sidearm=await inspect(`[keyName('KeyP'),actionFor('KeyY'),document.querySelector('#help [data-actions="KeyP"]').textContent,$('fieldKeys').textContent]`)
  assert.deepEqual(report.sidearm.slice(0,3),['Y','KeyP','Y'])
  assert.match(report.sidearm[3],/Y · Sidearm/)
  report.equipment=await inspect(`[actionFor('Digit7'),actionFor('Digit8'),$('hintDigit7').textContent,$('hintDigit8').textContent]`)
  assert.deepEqual(report.equipment,['Digit7','Digit8','7 · SMG','8 · Sniper'])
  await page.click('#optDone')
  report.restored=await inspect(`(()=>{
   prefs.toggleCrouch=true;prefs.effects=0;readSettings()
   return [prefs.toggleCrouch,prefs.effects,keyName('KeyC'),document.querySelector('#help [data-actions="KeyC"]').textContent]
  })()`)
  assert.deepEqual(report.restored,[false,1,'T','T'])
  const surveys=await inspect(`(()=>{
    lobbyHide();patrols=false;resetRound();state='play';$('menu').hidden=true
    let canvas=$('survey'),p=player.root.position
    const mapImage=()=>{
      renderSurvey(canvas.getContext('2d'))
      for(let n=0;n<256&&surveyJob;n++)surveyJob.advance()&&(surveyJob=null)
      renderSurvey(canvas.getContext('2d'))
      return canvas.toDataURL('image/jpeg',.87)
    }
    const send=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}))
    keys.add('KeyG')
    send('ArrowRight')
    const local=mapImage(),first=prefs.waypoint
    const firstSite=chartSites[0],f=surveyFrame(p)
    const marker=canvas.getContext('2d').getImageData(540+f.s*(firstSite.x-f.x),360+f.s*(firstSite.z-f.z)-30,1,1).data[0]
    send('Tab')
    const atlas=mapImage(),count=chartSites.length,regional=surveyRegion
    window.dispatchEvent(new WheelEvent('wheel',{deltaY:-1,cancelable:true}))
    let visited=0
    for(let t of chartSites){
      place(player,t.x,t.z+4)
      let f=surveyFrame(p)
      if(abs((p.x-f.x)*f.s)<490&&abs((p.z-f.z)*f.s)<257&&abs((t.x-f.x)*f.s)<500&&abs((t.z-f.z)*f.s)<265)visited++
    }
    place(player,wildSites[0].x,wildSites[0].z+4)
    prefs.waypoint=chartSites.indexOf(wildSites[0])+1
    const east=mapImage()
    keys.clear()
    state='paused'
    return {first,count,visited,marker,regional,wheel:!surveyRegion,east,atlas,local}
  })()`)
  for(let k of ['east','atlas','local']){
   if(sample)fs.writeFileSync('Checks/survey-'+k+'.jpg',Buffer.from(surveys[k].split(',')[1],'base64'))
   delete surveys[k]
  }
  report.survey=surveys
  assert.equal(surveys.first,1);assert(surveys.marker>190)
  assert(surveys.visited===surveys.count&&surveys.count>=16&&surveys.regional&&surveys.wheel)
  let result=await inspect(`(()=>{
   lobbyHide();patrols=false;resetRound();state='play';$('menu').hidden=true;$('hud').hidden=true
   const test={},frame=()=>{updatePlayer(.016);hands(.016)}
   const press=code=>{inputAction(code,true);inputAction(code,false)}
   inputAction('ControlLeft',true)
   for(let i=0;i<26;i++)frame()
   test.hold=[stance]
   inputAction('ControlLeft',false)
   for(let i=0;i<26;i++)frame()
   test.hold.push(stance)
   prefs.toggleCrouch=true;applySettings(true,false)
   inputAction('ControlLeft',true);inputAction('ControlLeft',true,true);inputAction('ControlLeft',false)
   for(let i=0;i<26;i++)frame()
   test.toggle=[stance]
   press('ControlRight')
   for(let i=0;i<26;i++)frame()
   test.toggle.push(stance)
   const p=player.root.position,start=p.clone()
   const findRoute=()=>{
    for(let i=0;i<16;i++){
     yaw=i*Math.PI/8
     press('KeyT')
     if(rolling)return i
    }
    throw Error('No roll from spawn')
   }
   test.heading=findRoute()
   const captures=${sample}?document.createElement('canvas'):null
   let captured=0
   if(captures){captures.width=1152;captures.height=864;overlay.visible=true}
   let previous=p.clone(),minY=20,peak=0,tilt=0,arms=0,inverted=0,groundError=0
   for(let i=0;i<68;i++){
    if(i===6){press('Space');press('KeyI');press('Digit3');press('KeyE')}
    frame()
    if(!rolling)break
    if(captures&&rolling.phase>(captured+.5)/12&&captured<12){
     openForest();draw()
     captures.getContext('2d').drawImage(renderer.domElement,captured%3*384,Math.floor(captured/3)*216,384,216)
     captured++
    }
    if(braceHands.every(b=>b.arm.visible&&b.palm.visible))arms++
    let hip=player.hips.getWorldPosition(new V()),head=player.head.getWorldPosition(new V())
    if(hip.y>head.y)inverted++
    minY=min(minY,head.y-p.y);peak=max(peak,p.distanceTo(previous));tilt=max(tilt,abs(camera.rotation.z))
    groundError=max(groundError,abs(p.y-stairY(p.x,p.z)));previous.copy(p)
   }
   Object.assign(test,{state,weapon,jump,arms,inverted,minY,peak,tilt,groundError,distance:p.distanceTo(start),ended:!rolling,cooldownBlocked:!startRoll()})
   place(player,start.x,start.z);prefs.motion=0
   const i=findRoute(),heading=rolling.heading.clone(),obstacle=start.clone().addScaledVector(heading,1.18)
   let solid={x:obstacle.x,z:obstacle.z,r:.26,top:obstacle.y+2,bottom:obstacle.y-1}
   solids.push(solid)
   let reduced=0
   try{
    for(let n=0;n<64;n++){frame();reduced=max(reduced,abs(camera.rotation.z))}
    test.minimalBank=reduced;test.stopped=p.distanceTo(start)
    place(player,start.x,start.z)
    test.blocked=!startRoll()
   }finally{solids.splice(solids.indexOf(solid),1)}
   jump=.13;test.airborneBlocked=!startRoll();jump=0
   place(player,start.x,start.z);yaw=i*Math.PI/8
   inputAction('KeyA',true);test.left=startRoll()&&rolling.heading.dot(new V(-1,0,0).applyAxisAngle(upAxis,yaw))>.999
   inputAction('KeyA',false)
   place(player,start.x,start.z)
   test.reset=!rolling&&!crouchLatch&&!rollCooldown
   test.walls=0
   for(let c of camps.filter(c=>c.kind==='cabin')){
    place(player,c.x+2.27,c.z+3.72);yaw=0
    if(!startRoll())test.walls++
   }
   if(captures)test.strip=captures.toDataURL('image/jpeg',.87)
   test.cabins=camps.filter(c=>c.kind==='cabin').length
   state='paused'
   return test
  })()`)
  if(result.strip){
   fs.writeFileSync('Checks/roll-frames.jpg',Buffer.from(result.strip.split(',')[1],'base64'))
   delete result.strip
  }
  Object.assign(report,result)
  console.log('movement',JSON.stringify(result))
  for(let pair of [report.hold,report.toggle])assert(pair[0]<.71&&pair[1]>.98)
  assert.equal(report.state,'play');assert.equal(report.weapon,2);assert.equal(report.jump,0)
  assert(report.arms>10&&report.inverted>6&&report.minY>.08)
  assert(report.distance>1.3&&report.distance<2.8&&report.peak<.115&&report.groundError<.001)
  assert(report.tilt>.55&&report.minimalBank<.001)
  assert(report.stopped>.1&&report.stopped<.72)
  assert(report.ended&&report.cooldownBlocked&&report.blocked&&report.airborneBlocked&&report.left&&report.reset)
  assert(report.walls===report.cabins&&report.walls>0)
  assert.deepEqual(report.errors,[])
  report.passed=true
 }finally{
  await browser.close()
  fs.writeFileSync('Checks/roll.json',JSON.stringify(report,null,2)+'\n')
 }
})().catch(e=>{console.error(e);process.exitCode=1})
