// node build.cjs --out=Checks/Hud06.html --qa && node hud06-qa.cjs
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const out=path.resolve('../../evidence/06/interface')
fs.mkdirSync(out,{recursive:true})
const report={errors:[]}
const s=fs.readFileSync('src/bindings.js','utf8').split('function showBindings')[0]
const init=Function('localStorage',s+';return {bindings,bindingNames}')
for(let legacy of [{},{KeyM:'KeyM',KeyN:'KeyN',KeyV:'KeyV',KeyG:'KeyG'},{KeyI:'KeyM',KeyM:'KeyI',KeyQ:'Tab',KeyG:'KeyK',KeyV:'KeyU',KeyN:'F8',KeyR:'KeyJ'},{MapMain:'KeyL',MapView:'KeyB',KeyB:'KeyV',KeyM:'KeyM',KeyN:'KeyN',MapNorth:'KeyU'}]){
 const {bindings,bindingNames}=init({getItem:()=>JSON.stringify(legacy)})
 const values=Object.values(bindings)
 assert.equal(values.length,bindingNames.length)
 assert.equal(new Set(values).size,values.length)
 if(legacy.KeyI||legacy.MapMain){
  for(const [action,key]of Object.entries(legacy))assert.equal(bindings[action],key)
 }else{
  assert.deepEqual([bindings.MapMain,bindings.MapView,bindings.MapNorth,bindings.KeyG,bindings.MapTab,bindings.KeyM,bindings.KeyN],['KeyM','KeyV','KeyN','KeyG','Tab','KeyU','F8'])
 }
}
report.legacyBindings=true
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const check=s=>page.evaluate(s=>window.inspectWorld(s),s)
 const wait=s=>page.waitForFunction(s=>window.inspectWorld(s),s,{timeout:85000})
 const photo=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:94})
 const key=s=>page.keyboard.press(s)
 const open=async k=>{await key(k);await wait("state==='survey'&&$('mapSheet').open&&!$('survey').hidden")}
 const close=async k=>{await key(k);await wait("state==='play'&&!$('mapSheet').open")}
 page.on('pageerror',e=>{if(report.errors.length<4){report.errors.push(e.message.slice(0,200));console.error(report.errors.at(-1))}})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,140))})
 try{
  await page.goto(pathToFileURL(path.resolve('Checks/Hud06.html')).href,{timeout:145000})
  await page.waitForFunction(()=>document.querySelector('#load')?.hidden&&window.inspectWorld,null,{timeout:160000})
  await page.locator('#lobbySettings').click()
  await page.selectOption('#cameraStyle','2')
  await page.locator('#recording').click()
  await check("prefs.cameraStyle=0;readSettings()")
  assert(await check('prefs.cameraStyle===2&&prefs.recording'))
  await page.waitForTimeout(250);await photo('settings')
  await page.locator('#closeOpt').click()
  await check("lobbyHide();patrols=false;requestPlay(true);yaw=.056;pitch=.04;toastTime=0")
  await wait("state==='play'&&!!atlas&&$('recStamp').textContent.includes(':')")
  report.body=await check("[camera.fov,grade.uniforms.wearCam.value.x,getComputedStyle($('health')).visibility,getComputedStyle($('mag')).visibility,getComputedStyle($('recStamp')).display]")
  assert.deepEqual(report.body,[96,1,'hidden','hidden','flex'])
  await photo('bodycam')
  await key('f')
  await wait("getComputedStyle($('mag')).visibility==='visible'")
  await page.waitForTimeout(380)
  await photo('inspect')
  report.motion=await check(`(()=>{
    let v=player.root.position
    mount.previous.copy(v);mount.yaw=0;mount.pitch=0;mount.x=mount.dx=0
    let min=0,max=0
    for(let i=0;i<65;i++){
     camera.fov=80;lensMount(1/120,v,1,0,.053)
     min=Math.min(min,mount.x);max=Math.max(max,mount.x)
    }
    let c=camps[0],indoor=new V(c.x,c.h,c.z),outdoor=v.clone()
    lensMount(.02,indoor,0,0,.053)
    const room=mount.room,light=mount.adaptation,paths=fieldHearing.paths.length
    mount.room=true;mount.age=0;mount.previous.copy(outdoor)
    lensMount(.02,outdoor,0,0,.053)
    const transition=mount.adaptation
    for(let i=0;i<110;i++)lensMount(.02,outdoor,0,0,.053)
    const outdoorLight=mount.adaptation
    fieldHearing.flyby(camera.position.clone().add(new V(.8,0,-4)),camera.position.clone().add(new V(.8,0,4)))
    fieldHearing.impact(camera.position.clone().add(new V(1,1,3)))
    afterSound(2)
    return {min,max,room,light,transition,outdoorLight,paths}
  })()`)
  console.log(report.motion)
  assert(report.motion.min<-.02&&report.motion.max>.0001&&report.motion.room&&report.motion.light>report.motion.transition&&report.motion.transition>report.motion.outdoorLight&&report.motion.paths===2)
  await page.waitForTimeout(230)
  report.muffle=await check('muffle.frequency.value')
  assert(report.muffle<18500)
  await check("prefs.cameraNumbers=true;inspection=0;player.hp=17;lastDamage=elapsed;applySettings(false,false)")
  await wait("grade.uniforms.wearCam.value.y>.2&&getComputedStyle($('health')).visibility==='visible'")
  await photo('fatigue')
  await check("player.hp=100;$('cameraStyle').value='0';$('cameraStyle').dispatchEvent(new Event('change'))")
  assert(await check("!prefs.blur"))
  await wait("grade.uniforms.wearCam.value.z===1")
  await photo('classic')
  await check("prefs.cameraStyle=1;applySettings(false,false)")
  await wait("grade.uniforms.wearCam.value.z===0&&grade.uniforms.wearCam.value.x===0")
  await photo('realistic')
  assert.deepEqual(report.errors,[])
  report.passed=true
 }catch(e){
  console.log(await check("[state,$('mapSheet').open,!!surveyJob,!!surveyIndex,prefs.waypoint]").catch(()=>null))
  throw e
 }finally{
  await browser.close()
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))
 }
})().catch(e=>{console.error(e.stack.slice(0,450));process.exitCode=1})
