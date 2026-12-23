// node build.cjs --out=Checks/Theatre1.html --qa && node theatre-qa.cjs
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const local=path.join(require('node:os').homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
const out=path.resolve('../../evidence/1/interface')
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
 const browser=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--enable-unsafe-swiftshader']})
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
  await page.goto(pathToFileURL(path.resolve('Checks/Theatre1.html')).href,{timeout:145000})
  await page.waitForFunction(()=>document.querySelector('#load')?.hidden&&window.inspectWorld,null,{timeout:160000})
  const click=id=>page.locator('#'+id).click()
  await wait("Theatre.preview()")
  await page.waitForTimeout(1100)
  await photo('modes')
  report.frames=await check("['previewCanopy','previewJapan'].map(id=>$(id).getContext('2d').getImageData(24,24,1,1).data[3])")
  assert.deepEqual(report.frames,[255,255])
  await click('theatreSettings');await key('Escape')
  await click('chooseJapan')
  await page.waitForTimeout(300);await photo('missions')
  report.locked=await page.locator('#missionList button:disabled').count()
  assert.equal(report.locked,1)
  await page.locator('#missionList button:enabled').first().click()
  assert(await check("$('missionContinue').hidden"))
  await page.selectOption('#missionDifficulty','2')
  await page.waitForTimeout(300);await photo('options')
  await click('missionCreate');await wait("!$('storyRoom').hidden");await click('srBack')
  await click('missionJoin');await wait("!$('storyRoom').hidden&&!$('srCode').disabled");await key('Escape')
  assert(await check("Theatre.difficulty()===2&&Theatre.selected().id==='bamboo'"))
  report.squad=true
  await key('Escape');await key('Escape')
  await wait('Theatre.preview()')
  await page.setViewportSize({width:900,height:560})
  await page.waitForTimeout(700);await photo('compact')
  report.compact=await check("$('theatre').scrollHeight<=innerHeight+1")
  await click('chooseCanopy')
  await page.fill('#lobbyNick','TestPilot')
  await page.fill('#lobbyPass','LocalOnly'+Date.now())
  await click('lobbyAuthSubmit')
  await wait("!$('lobbyModes').hidden")
  await click('previousGames');await click('previousBack')
  await click('lobbyModeBack')
  await wait('Theatre.preview()')
  await click('chooseCanopy')
  await wait("!$('lobbyModes').hidden")
  report.profile=await check("$('lobbyPlayer').textContent==='TestPilot'&&!$('previousGames').hidden")
  assert(report.profile&&report.compact)
  await click('lobbyClassic');await wait("!lobbyIsOpen()&&!$('menu').hidden")
  await click('basinHome');await click('lobbyModeBack');await wait('Theatre.preview()')
  report.classic=true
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
