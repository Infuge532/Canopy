// Run after node build.cjs --qa --out=Checks/Glass210.html (or pass another build)
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const local=path.join(require('node:os').homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
const label=process.argv.includes('--before')?'before':'after'
const report={errors:[],frames:[],label}
;(async()=>{
 const browser=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:process.env.CHROME_CHANNEL||'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,160)))
  page.on('console',m=>{if(m.type()==='error'&&report.errors.length<6)report.errors.push(m.text().slice(0,140))})
  await page.goto(pathToFileURL(path.resolve(process.argv.find(a=>a.endsWith('.html'))||'Checks/Glass210.html')).href+'?classic',{timeout:150000})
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
  for(let [key,name] of [['7','prism'],['8','scope']]){
   await check('Arsenal.give('+(key==='7'?2:3)+',true);chooseVariant('+(key==='7'?2:3)+');0')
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
   assert(Math.abs(frame.fov-(key==='7'?52:46))<.5)
   if(label==='after'){
    if(key==='7'){
     assert(await check("compactFrame.visible&&fieldGlyph.visible&&fieldGlyph.material.map.image===rig.children.find(o=>o.children.some(q=>q.renderOrder===4)).children.find(q=>q.renderOrder===4).material.map.image"))
     assert(await check("getComputedStyle($('glassLens')).visibility==='hidden'"))
     report.compactSharedArt=true
    }else{
     assert(await check("viewRig.visible&&ScopeGlass.lens.visible&&getComputedStyle($('glassLens')).visibility==='hidden'"))
     assert(await check("ScopeGlass.lensCam.fov<7&&Math.hypot(ScopeGlass.view.value.x-.5,ScopeGlass.view.value.y-.5)<.01"))
     report.glassMagnifies=true
    }
   }
   assert(frame.centered&&!frame.dot&&frame.visible==='1')
   await page.mouse.up({button:'right'})
   await wait("$('glassView').hidden&&zoom<.01")
  }
    await page.setViewportSize({width:900,height:560})
  await check('prefs.motion=0')
  await page.mouse.down({button:'right'})
  await wait("!$('glassView').hidden&&zoom>.995")
  assert(await check('ScopeGlass.lens.visible'))
  await snap('compact')
  await page.keyboard.press('Escape')
  await wait("state==='paused'&&$('glassView').hidden")
  await page.mouse.up({button:'right'})
  await page.click('#start')
  await wait("state==='play'&&zoom<.01")
  await check('chooseVariant(2);0')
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
  await Promise.race([browser.close(),new Promise(r=>setTimeout(r,4000))])
  fs.writeFileSync('Checks/Glass210-'+label+'.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))
  if(report.passed)process.exit(0)
 }
})().catch(e=>{console.error(e);process.exitCode=1})

