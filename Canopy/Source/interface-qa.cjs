// node build.cjs --qa --out=Checks/interface.html && node interface-qa.cjs
// Uses a temporary local profile, a single page and no multiplayer services.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const fs=require('node:fs')
const report={errors:[]}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,180)))
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'Checks/interface.html')).href,{timeout:90000})
  await page.waitForSelector('#load',{state:'hidden',timeout:90000})
  await page.waitForFunction(()=>typeof window.inspectWorld==='function')
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const wait=code=>page.waitForFunction(code=>window.inspectWorld(code),code)
  const key=button=>page.keyboard.press(button)
  const controller=index=>inspect(`(()=>{
    const buttons=Array.from({length:16},(_,i)=>({pressed:i===${index}}))
    Object.defineProperty(navigator,'getGamepads',{value:()=>[{mapping:'standard',buttons,axes:[0,0]}],configurable:true})
    try{
     pollMenuPad(performance.now())
     buttons[${index}].pressed=false
     pollMenuPad(performance.now())
     return document.activeElement.id
    }finally{delete navigator.getGamepads}
   })()`)
  await page.focus('#lobbySettings')
  await controller(0)
  assert(await inspect("$('options').open"),'Controller A opens Settings')
  await page.focus('#mapRange')
  await controller(15)
  assert.equal(await inspect('prefs.mapRange'),24)
  assert.equal(await controller(13),'waypoint')
  await controller(15)
  await page.selectOption('#motion','0.5')
  await page.click('#options summary')
  assert.deepEqual(await inspect("[keyName('Digit0'),actionFor('Digit0')]"),['0','Digit0'])
  await page.click('[data-action="Digit0"]')
  await key('u')
  report.hands=await inspect(`[actionFor('KeyU'),document.querySelector('#help [data-actions="Digit0"]').textContent,$('slot0').textContent]`)
  assert.deepEqual(report.hands,['Digit0','U','UCOMBAT'])
  await page.click('[data-action="KeyG"]')
  await key('j')
  report.labels=await inspect(`[keyName('KeyG'),document.querySelector('#help [data-actions="KeyG"]').textContent,document.activeElement.dataset.action]`)
  assert.deepEqual(report.labels,['J','J','KeyG'])
  await controller(1)
  assert.equal(await inspect("$('options').open"),false)
  // Re-run the actual startup preference reader without a second world load.
  report.settings=await inspect(`(()=>{
    Object.assign(prefs,{mapRange:10,motion:0,waypoint:0})
    readSettings()
    return [prefs.mapRange,prefs.motion,prefs.waypoint,$('waypoint').selectedOptions[0].textContent]
   })()`)
  assert.deepEqual(report.settings.slice(0,3),[24,.5,1])
  assert.match(report.settings[3],/Field Station/i)
  await page.fill('#lobbyNick','BasinTest')
  await page.fill('#lobbyPass','local-test-only')
  await page.click('#lobbyAuthSubmit')
  await page.click('#lobbySolo')
  await wait("state==='play'&&atlas&&$('mapTarget').textContent")
  report.waypoint=await inspect(`[$('mapTarget').textContent,$('surveyHint').textContent,atlas.width]`)
  assert.match(report.waypoint[0],/Field Station/i)
  assert.match(report.waypoint[1],/J.*24/)
  await page.keyboard.down('j')
  await wait("!$('survey').hidden")
  // Check the offscreen cartography drawing as well as the displayed label.
  report.surveyMarker=await inspect(`(()=>{
    const p=chartSites[prefs.waypoint-1],c=$('survey').getContext('2d'),f=surveyFrame(player.root.position)
    return [...c.getImageData(540+f.s*(p.x-f.x),360+f.s*(p.z-f.z)-30,1,1).data]
   })()`)
  assert(report.surveyMarker[0]>190&&report.surveyMarker[1]>140&&report.surveyMarker[2]<160)
  await page.keyboard.up('j')
  await wait("$('survey').hidden")
  await controller(9)
  await wait("state==='paused'")
  // Verify the layout without simulating combat or changing the local save.
  report.layouts=[]
  await page.focus('#keys')
  await controller(0)
  await wait("!$('help').hidden")
  for(let [width,height] of [[900,560],[1920,1080]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(350)
   let test=await inspect(`(()=>{
    const help=$('help'),keys=$('fieldKeys'),hud=$('hud')
    const layout={helpVisible:!help.hidden,helpOverflow:help.scrollWidth-help.clientWidth}
    const hidden=hud.hidden,active=keys.dataset.active
    hud.hidden=false;keys.dataset.active='unarmed'
    const rect=id=>$(id).getBoundingClientRect()
    const box=rect('fieldKeys'),slots=rect('slots')
    const overlap=id=>{let b=rect(id);return b.left<box.right&&b.right>box.left&&b.top<box.bottom&&b.bottom>box.top}
    layout.within=box.left>0&&box.right<innerWidth&&box.top>innerHeight/2&&box.bottom<slots.top
    layout.conflicts=['slots','mag','health','bagKey','pack'].filter(overlap)
    layout.names=[...keys.children].filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.id)
    layout.highlighted=rect('slot0').width>0&&$('slot0').textContent.includes('COMBAT')&&!$('reticle')
    hud.hidden=hidden;keys.dataset.active=active||''
    return layout
   })()`)
   report.layouts.push({width,height,...test})
   assert(test.helpVisible&&test.helpOverflow<2&&test.within&&test.highlighted)
   assert.deepEqual(test.conflicts,[])
   assert.deepEqual(test.names,[])
   if(process.env.CANOPY_UI_CAPTURES){
    await page.screenshot({path:'Checks/interface-help-'+width+'.jpg'})
    await inspect("$('menu').hidden=true;$('hud').hidden=false;$('fieldKeys').dataset.active='unarmed'")
    await page.waitForTimeout(370)
    await page.screenshot({path:'Checks/interface-hud-'+width+'.jpg'})
    await inspect("$('menu').hidden=false;$('hud').hidden=true;$('fieldKeys').dataset.active=''")
   }
  }
  await controller(1)
  await wait("$('help').hidden")
  await page.focus('#inventoryButton')
  await controller(0)
  await wait("state==='pack'")
  await page.locator('.kitRow[data-item="axe"] button',{hasText:'Inspect'}).click()
  const pixels=()=>page.evaluate(()=>document.getElementById('itemCanvas').toDataURL().slice(-5000))
  const before=await pixels()
  await key('ArrowLeft')
  await wait('!itemFrame')
  assert.notEqual(await pixels(),before)
  await key('Escape')
  await wait("state==='pack'&&!itemPreview&&!$('itemInspect').open")
  report.items=await inspect(`Object.keys(kitInfo).filter(k=>{
    inspectPack(k)
    const rendered=itemPreview?.pixels.some((v,i)=>i%4===3&&v>120)
    closeInspect()
    return rendered
   })`)
  assert(report.items.length>=14)
  assert.deepEqual(report.items,await inspect('Object.keys(kitInfo)'))
  await controller(1)
  await wait("state==='paused'")
  await controller(9)
  await wait("state==='play'")
  report.controller='Simulated D-pad, A, B and Start'
  report.resumed=true
  assert.deepEqual(report.errors,[])
  report.passed=true
 }finally{
  await browser.close()
  console.log(JSON.stringify(report))
  fs.mkdirSync('Checks',{recursive:true})
  fs.writeFileSync('Checks/interface-qa.json',JSON.stringify(report,null,2)+'\n')
 }
})().catch(e=>{console.error(e);process.exitCode=1})

