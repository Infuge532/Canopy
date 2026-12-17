// node build.cjs --out=Checks/Hud05.html --qa && node hud05-qa.cjs
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const out=path.resolve('../../evidence/05/hud')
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
  await page.goto(pathToFileURL(path.resolve('Checks/Hud05.html')).href,{timeout:145000})
  await page.waitForFunction(()=>document.querySelector('#load')?.hidden&&window.inspectWorld,null,{timeout:160000})
  await page.locator('#lobbySettings').click()
  await wait("$('options').open")
  const cfg=await check(`(()=>{
   for(const [k,v] of Object.entries({fov:98,adsSensitivity:.75,hudOpacity:.9,hudScale:1.1,colorblind:2,miniSize:1.25})){
    $(k).value=v;$(k).dispatchEvent(new Event('change'))
   }
   $('headBob').click();$('blur').click()
   const saved=JSON.parse(localStorage.getItem(prefsKey))
   prefs.fov=76;prefs.adsSensitivity=1;prefs.hudScale=.8
   readSettings()
   return [prefs.fov,prefs.adsSensitivity,prefs.hudOpacity,prefs.hudScale,prefs.colorblind,prefs.miniSize,saved.headBob,saved.blur]
  })()`)
  report.preferences=cfg
  assert.deepEqual(cfg,[98,.75,.9,1.1,2,1.25,false,true])
  await photo('preferences')
  await check(`(()=>{
   const bs=Array.from({length:16},()=>({pressed:false}))
   Object.defineProperty(navigator,'getGamepads',{value:()=>[{mapping:'standard',buttons:bs,axes:[0,0]}],configurable:true})
   $('fov').focus()
   bs[14].pressed=true;pollMenuPad(10000);bs[14].pressed=false;pollMenuPad(10100)
   bs[1].pressed=true;pollMenuPad(10200);bs[1].pressed=false;pollMenuPad(10300)
  })()`)
  report.controller=await check("prefs.fov===97&&!$('options').open")
  assert(report.controller)
  await check("Object.assign(prefs,{fov:80,hudOpacity:1,hudScale:1,miniSize:1,colorblind:0,blur:false});applySettings(true,false);lobbyHide();patrols=false;requestPlay(true);yaw=.056;pitch=.04;toastTime=0")
  await wait("state==='play'&&!!atlas")
  console.log('Game ready')
  await wait("elapsed>3.5&&!$('hud').classList.contains('recent')")
  await photo('minimal')
  report.minimal=await check("getComputedStyle($('slots')).visibility==='hidden'")
  assert(report.minimal)
  await key('j');await wait("!$('nav').hidden&&getComputedStyle($('nav')).visibility==='visible'")
  await key('j');await wait("$('nav').hidden")
  await key('j');await wait("!$('nav').hidden")
  report.minimap=true
  report.camera=await check("(()=>{prefs.fov=92;updatePlayer(.016);const actual=camera.fov;prefs.fov=80;return actual})()")
  assert(Math.abs(report.camera-92)<.25)
  report.air=await check("(()=>{const before=stride.breath;stride.breath=.67;fieldDisplay.frame();const ok=!$('breathMeter').hidden&&$('airText').textContent==='67%';stride.breath=before;return ok})()")
  assert(report.air)
  await page.mouse.down({button:'middle'})
  await wait("!$('quickWheel').hidden")
  await page.mouse.wheel(0,120)
  await wait("$('wheelName').textContent==='Pistol'")
  await photo('wheel')
  await page.mouse.up({button:'middle'})
  await wait("$('quickWheel').hidden&&propIndex===1")
  report.wheel=true
  await key('2');await wait('propIndex===0')
  await key('m');await wait("state==='survey'");await key('m');await wait("state==='play'")
  report.map=true
  await page.setViewportSize({width:960,height:575})
  await check(`(()=>{
   const a=actors[1]
   a.hp=100;a.root.position.copy(player.root.position);a.root.position.z-=7;a.root.position.x+=3
   fieldDisplay.ping(a);fieldDisplay.elimination(actors[2],player)
   a.hp=100;activePatrols=false
   ammo=14;refill();prefs.waypoint=7;player.hp=24;lastDamage=elapsed
   thrownTokens.set('sample',{kind:0,side:1,id:'sample',p:player.root.position.clone().add(new V(3,0,3)),time:0,rest:true,art:new T.Group()})
  })()`)
  await wait("!$('reloadDial').hidden&&!$('alertToken').hidden&&!$('vitalsEdge').hidden")
  await photo('signals')
  report.signals=await check("[fieldDisplay.pings.size,$('feed').children.length,$('alertRange').textContent]")
  await check("thrownTokens.delete('sample');player.hp=100;actors[1].hp=0")
  await page.setViewportSize({width:1320,height:800})
  await check("prefs.waypoint=0;player.hp=1;guard=0;damage(player,15,actors[1],camera.position.clone())")
  await wait("!!collapse&&collapse.time>0.7||state==='lost'")
  await check("if(state==='play'&&collapse)collapse.time=4.97")
  await wait("state==='lost'&&!$('lastView').hidden")
  await page.waitForTimeout(700)
  await photo('replay')
  report.replay=await check("[$('action').textContent,$('brief').textContent,$('lastTime').textContent]")
  assert(report.replay[0]==='Retry'&&report.replay[1].includes('m'))
  await page.locator('#start').click()
  await wait("state==='play'&&player.hp===100")
  report.retry=true
  await check("toBasinMenu();startBasin('solo','','Local')")
  await wait("state==='play'&&basin.ready")
  await check("basin.clock=300;elapsed=40;player.hp=0;fieldHealth.notice(null,'hunger');firstPersonFall()")
  await wait("state==='lost'&&!$('lastView').hidden")
  await page.locator('#start').click()
  await wait("state==='play'&&basin.ready&&!basin.ended&&player.hp===100")
  report.soloRetry=true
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
