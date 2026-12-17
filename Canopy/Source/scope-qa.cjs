// Run after node build.cjs --qa --out=Checks/Glass210.html
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const label=process.argv.includes('--before')?'before':'after'
const report={errors:[],frames:[],label}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,160)))
  page.on('console',m=>{if(m.type()==='error'&&report.errors.length<6)report.errors.push(m.text().slice(0,140))})
  await page.goto(pathToFileURL(path.resolve('Checks/Glass210.html')).href,{timeout:150000})
  await page.waitForFunction(()=>document.getElementById('load').hidden&&typeof window.inspectWorld==='function',null,{timeout:150000})
  const check=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const wait=code=>page.waitForFunction(code=>window.inspectWorld(code),code)
  const snap=name=>page.screenshot({path:'Checks/Glass210-'+label+'-'+name+'.jpg',quality:95})
  await check(`(()=>{
   lobbyHide();patrols=false;state='play';$('menu').hidden=true;resetRound();$('hud').hidden=false
   toastTime=0;pitch=.063;yaw=.055;overlay.visible=true;refreshWorld=true
  })()`)
  await wait("state==='play'&&!swap&&!!atlas")
  await page.mouse.move(640,360)
  await check('yaw=.055;pitch=.063')
  await page.mouse.down({button:'right'})
  await wait("zoom>.995&&$('glassView').hidden")
  await snap('ar')
  report.ar=await check("[propIndex,camera.fov]")
  assert.equal(report.ar[0],0)
  assert(Math.abs(report.ar[1]-39)<.5)
  await page.mouse.up({button:'right'})
  await wait('zoom<.01')
  for(let [key,name] of [['7','prism'],['8','halo']]){
   await page.keyboard.press(key)
   await wait('swap===0&&viewRig.visible')
   await snap(name+'-entry')
   await page.mouse.down({button:'right'})
   await wait("!$('glassView').hidden&&zoom>.995")
   const frame=await check(`(()=>{
    let c=$('glassLens'),box=c.getBoundingClientRect(),ctx=c.getContext('2d')
    return {name:$('glassView').dataset.frame,visible:getComputedStyle($('glassView')).opacity,
     centered:Math.abs(box.left+box.width/2-innerWidth/2)<.3&&Math.abs(box.top+box.height/2-innerHeight/2)<.3,
     centerAlpha:ctx.getImageData(c.width/2,c.height/2,1,1).data[3],fov:camera.fov,
     slots:getComputedStyle($('slots')).visibility,dot:!!$('reticle')}
   })()`)
   report.frames.push(frame)
   await snap(name)
   assert.equal(frame.name,name)
   assert(Math.abs(frame.fov-(key==='7'?52:9))<.5)
   if(label==='after'){
    if(key==='7'){
     assert(await check("compactFrame.visible&&fieldGlyph.visible&&fieldGlyph.material.map.image===rig.children.find(o=>o.children.some(q=>q.renderOrder===4)).children.find(q=>q.renderOrder===4).material.map.image"))
     assert(await check("getComputedStyle($('glassLens')).visibility==='hidden'"))
     report.compactSharedArt=true
    }else{
     assert(frame.centerAlpha>220)
     assert(await check("getComputedStyle($('glassLens')).visibility==='visible'"))
     report.circularArt=true
    }
   }
   assert(frame.centered&&!frame.dot&&frame.slots==='hidden'&&frame.visible==='1')
   await page.mouse.up({button:'right'})
   await wait("$('glassView').hidden&&zoom<.01")
   assert(await check("getComputedStyle($('slots')).visibility==='visible'"))
  }
  assert(report.frames[1].fov<report.frames[0].fov)
  await page.setViewportSize({width:900,height:560})
  await check('prefs.motion=0')
  await page.mouse.down({button:'right'})
  await wait("!$('glassView').hidden&&zoom>.995")
  assert.equal(await check("$('glassLens').style.transform"),'none')
  await snap('compact')
  await page.keyboard.press('Escape')
  await wait("state==='paused'&&$('glassView').hidden")
  await page.mouse.up({button:'right'})
  await page.click('#start')
  await wait("state==='play'&&zoom<.01")
  await page.keyboard.press('7')
  await wait('swap===0')
  await page.mouse.down({button:'right'})
  await wait("!$('glassView').hidden&&zoom>.995")
  await snap('compact-prism')
  await page.keyboard.press('0')
  await wait("unarmed&&$('glassView').hidden")
  await page.mouse.up({button:'right'})
  report.pause=report.unarmed=report.reducedMotion=true
  assert.deepEqual(report.errors,[])
  report.passed=true
 }finally{
  await browser.close()
  fs.writeFileSync('Checks/Glass210-'+label+'.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))
 }
})().catch(e=>{console.error(e);process.exitCode=1})

