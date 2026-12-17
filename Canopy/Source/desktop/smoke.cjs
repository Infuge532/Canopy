const { _electron }=require('playwright')
const path=require('path')
const assert=require('node:assert/strict')
;(async()=>{
const app=await _electron.launch({executablePath:path.resolve(process.argv[2]||'../Canopy Windows/Canopy.exe'),args:['--user-data-dir='+path.resolve('cache/desktop-check-'+Date.now())],timeout:100000})
try{
 const p=await app.firstWindow()
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log('Error',String(e.stack).slice(0,300))})
 await p.waitForSelector('#load',{state:'hidden',timeout:100000})
 console.log('desktop',await p.title(),await app.evaluate(({app})=>[app.getName(),app.isPackaged,app.getAppPath()]))
 if(await p.locator('#lobbyNick').isVisible()){
   if((await p.textContent('#lobbyAction')).trim()!=='Create profile')await p.click('#lobbyAuthSwitch')
   await p.fill('#lobbyNick','QA'+Date.now().toString().slice(-8))
   await p.fill('#lobbyPass',require('node:crypto').randomBytes(15).toString('hex'))
   await p.click('#lobbyAuthSubmit')
 }
 await p.click('#lobbyClassic')
 await p.waitForSelector('#start')
 await p.click('#quality')
 await p.selectOption('#difficulty','3')
 await p.click('[data-look=eco]')
 if(!await p.isChecked('#immortal'))await p.check('#immortal')
 await p.click('#optDone')
 await p.click('#entry',{modifiers:['Shift']})
 assert.match(await p.textContent('#entry'),/BEAR TRAIL/i)
 await p.click('#entry',{modifiers:['Shift']})
 assert.match(await p.textContent('#entry'),/ORCHID FLATS/i)
 await p.click('#entry',{modifiers:['Shift']})
 assert.match(await p.textContent('#entry'),/MANGO CROSSING/i)
 await p.click('#start')
 await p.waitForSelector('#hud')
 await p.waitForTimeout(1250)
 await p.screenshot({path:'Checks/windows-village.jpg',quality:92})
 const version=require('./package.json').version
 assert((await p.title()).includes(version))
 assert((await p.textContent('.lb-brand')).includes(version))
 assert.equal(await p.locator('#reticle').count(),0)
 assert.equal(await p.textContent('#slot0'),'0COMBAT')
 await p.waitForSelector('#slot0',{state:'visible'})
 assert.equal(await p.locator('#slots .slot').count(),7)
 console.log('Version, seven slots, 0 COMBAT and no center dot verified')
 // Start faces north in Mango Crossing. Follow the north-west lane to 17A.
 await p.keyboard.down('a');await p.keyboard.down('w')
 try{
   await p.waitForFunction(()=>!document.querySelector('#pick').hidden&&document.querySelector('#pickName').textContent.includes('Locked'),null,{timeout:22500})
 }catch(error){
   await p.screenshot({path:'Checks/windows-route.jpg',quality:92})
   throw error
 }finally{await p.keyboard.up('w');await p.keyboard.up('a')}
 await p.keyboard.press('e')
 await p.waitForSelector('#breachMenu[open]',{timeout:3000})
 assert.deepEqual(await p.locator('#breachMenu [data-breach]').allTextContents(),['1Kick Down','2Shoot Down','3Cut Down'])
 await p.screenshot({path:'Checks/windows-door.jpg',quality:92})
 await p.keyboard.press('1')
 try{await p.waitForSelector('#breachStrip',{timeout:4000})}
 catch(e){
   await p.screenshot({path:'Checks/windows-missing.jpg',quality:92})
   console.log('Scene status',await p.evaluate(()=>['breachMenu','breachStrip','menu','hud','pick'].map(id=>{const el=document.getElementById(id);return [id,el.open,el.hidden,el.textContent.trim().slice(0,36)]})))
   throw e
 }
 await p.waitForTimeout(835)
 await p.screenshot({path:'Checks/windows-take.jpg',quality:92})
 await p.waitForSelector('#hud',{timeout:12000})
 await p.waitForSelector('#breachStrip',{state:'hidden',timeout:3000})
 console.log('Village door reached by walking, all choices present, cinematic and HUD restoration verified')
 await p.keyboard.down('Control');await p.keyboard.down('w')
 await p.waitForFunction(()=>document.querySelector('#gait').textContent==='Crouched',null,{timeout:9000})
 await p.keyboard.up('w');await p.keyboard.up('Control')
 assert.equal(await p.textContent('#hp'),'∞')
 for(const [key,label] of [['0','UNARMED'],['p','PISTOL'],['7','SMG'],['8','SNIPER'],['2','AR'],['1','FIELD KNIFE']]){
  await p.keyboard.press(key)
  await p.waitForFunction(t=>document.getElementById('weaponLabel').textContent.includes(t),label,{timeout:6500})
  console.log('Verified',label)
  if(key==='7'||key==='8'){
   await p.mouse.down({button:'right'})
   await p.waitForFunction(frame=>{
    const node=document.querySelector('#glassView')
    return !node.hidden&&node.dataset.frame===frame&&Number(getComputedStyle(node).opacity)>.94
   },key==='7'?'prism':'halo',{timeout:9500})
   await p.waitForTimeout(320)
   await p.screenshot({path:'Checks/windows-view-'+key+'.jpg',quality:91})
   await p.mouse.up({button:'right'})
   await p.waitForTimeout(470)
  }
  if(key==='0'){
   await p.waitForSelector('#slot0.active')
   await p.waitForTimeout(800)
   await p.screenshot({path:'Checks/windows-'+(process.argv[3]||'combat')+'.jpg',quality:92})
   await p.keyboard.press('0')
   await p.waitForSelector('#slot2.active',{timeout:6000})
   await p.keyboard.press('Numpad0')
   await p.waitForSelector('#slot0.active',{timeout:6000})
   console.log('Combat, restore and keypad verified')
  }
 }
 await p.mouse.wheel(0,-120)
 await p.waitForSelector('#slot0.active',{timeout:6000})
 console.log('Combat by wheel verified')
 for(const [key,tag] of [['9','GRENADE'],['t','STICKY']]){
  await p.keyboard.press(key)
  await p.waitForFunction(t=>document.getElementById('ammoLabel').textContent===t,tag,{timeout:8000})
  await p.waitForTimeout(1300)
  await p.screenshot({path:'Checks/windows-210-'+key+'.jpg',quality:92})
  await p.mouse.click(350,305,{button:'right'})
  await p.waitForFunction(()=>document.getElementById('trailInfo').hidden,null,{timeout:5500})
 }
 console.log('Verified both field item bindings and cancellation')
 await p.keyboard.press('Escape')
 await p.waitForSelector('#reset',{timeout:10000})
 await p.click('#quality')
 assert.equal(await p.inputValue('#difficulty'),'3')
 await p.click('#optDone')
 await p.click('#saveLeave',{timeout:6000})
 await p.waitForSelector('#previousGames',{timeout:12000})
 await p.click('#previousGames')
 await p.waitForSelector('#savedList button',{timeout:6500})
 await p.screenshot({path:'Checks/windows-saves.jpg',quality:94})
 await p.locator('#savedList button').first().click()
 await p.waitForSelector('#hud',{timeout:10000})
 await p.waitForSelector('#slot0.active',{timeout:5000})
 assert.equal(await p.textContent('#hp'),'∞')
 console.log('Desktop Save and Leave / Previous games resume verified')
 console.log('Windows deployed, Ctrl+W crouched, infinite health, pause, veteran',errors)
 assert.deepEqual(errors,[])
}finally{await app.close()}
})()
