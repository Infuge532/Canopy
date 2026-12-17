// node build.cjs --out=Checks/Map0.html --qa && node map-qa.cjs
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const out=path.resolve('../../evidence/map')
fs.mkdirSync(out,{recursive:true})
const report={errors:[],mapKeys:[]}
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
 const wait=s=>page.waitForFunction(s=>window.inspectWorld(s),s,{timeout:40000})
 const photo=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:94})
 const key=s=>page.keyboard.press(s)
 const open=async k=>{await key(k);await wait("state==='survey'&&$('mapSheet').open&&!$('survey').hidden")}
 const close=async k=>{await key(k);await wait("state==='play'&&!$('mapSheet').open")}
 page.on('pageerror',e=>{if(report.errors.length<4){report.errors.push(e.message.slice(0,200));console.error(report.errors.at(-1))}})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,140))})
 try{
  await page.goto(pathToFileURL(path.resolve('Checks/Map0.html')).href,{timeout:145000})
  await page.waitForFunction(()=>document.querySelector('#load')?.hidden&&window.inspectWorld,null,{timeout:160000})
  await check("lobbyHide();patrols=false;requestPlay(true);yaw=.056;pitch=.47;toastTime=0")
  await wait("state==='play'&&!!atlas")
  console.log('Game ready')
  await photo('compass-daylight')
  await check('pitch=.06')
  for(const k of ['m','v','n','g','Tab']){
   const before=await check('[elapsed,round,muted,hideHUD]')
   await open(k)
   let paused=await check('[elapsed,round,muted,hideHUD]')
   if(k==='m'){
    await wait('!!surveyTerrain&&!surveyJob')
    await photo('map-local')
    await key('Space')
    await wait('surveyRegion&&!!surveyIndex&&!surveyJob')
    await page.locator('[data-destination="17"]').click()
    await wait('prefs.waypoint===17&&lastSurvey>=0')
    await photo('map-region')
    await key('ArrowRight')
    assert.notEqual(await check('prefs.waypoint'),17)
    await key('Delete')
    assert.equal(await check('prefs.waypoint'),0)
    await key('Space')
    await wait('!surveyRegion&&!!surveyTerrain&&!surveyJob&&lastSurvey>=0')
    const hit=await check('surveyHits[0]')
    const rect=await page.locator('#survey').boundingBox()
    await page.mouse.click(rect.x+hit.x,rect.y+hit.y)
    assert.equal(await check('prefs.waypoint'),hit.id,JSON.stringify([hit,rect,await check('surveyHits[0]')]))
    report.waypoint=true
   }
   const current=await check('[elapsed,round,muted,hideHUD]')
   assert.deepEqual(current,paused)
   assert.deepEqual(before.slice(1),current.slice(1))
   await close(k)
   report.mapKeys.push(k)
  }
  await key('u')
  assert.equal(await check('muted'),true)
  const round=await check('round')
  await key('F8')
  assert.equal(await check('round'),round+1)
  report.sound=report.reset=true
  await key('h')
  await open('Tab');await close('Escape')
  assert(await check("hideHUD&&$('hud').hidden"))
  await key('h')
  await page.setViewportSize({width:900,height:560})
  await open('m')
  await wait('!surveyJob&&lastSurvey>=0')
  await photo('map-compact')
  await key('i')
  await wait("state==='pack'&&!$('mapSheet').open")
  await key('Tab')
  assert.equal(await check('state'),'pack')
  await key('Escape')
  await wait("state==='play'")
  report.hiddenHUD=report.inventory=true
  await key('Escape');await wait("state==='paused'")
  await key('Tab')
  assert.equal(await check('state'),'paused')
  await page.locator('#keys').click()
  await photo('map-help')
  await key('Escape')
  await page.locator('#start').click()
  await wait("state==='play'")
  await check("bindings.MapMain='KeyL';saveBindings()")
  await open('l');await close('l')
  assert(await check("keyName('MapMain')==='L'"))
  report.customMap=true
  await check("toBasinMenu();startBasin('solo','','Local')")
  await wait("state==='play'&&basin?.ready")
  await open('g')
  assert(await check('basin.ready&&state==="survey"'))
  await close('Escape')
  report.survival=true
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
