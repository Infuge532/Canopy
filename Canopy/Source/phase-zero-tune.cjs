// Local development aid. Opens a disposable profile and only injects the tuner
// in a QA page. No writes to the production bundle or the source data.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const check=process.argv.includes('--test'),out='../../evidence/field/'
;(async()=>{
 const browser=await chromium.launch({headless:check,channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1320,height:780}})
  await p.goto(pathToFileURL(path.resolve('Checks/Field0.html')).href,{timeout:150000})
  await p.waitForFunction(()=>typeof window.inspectWorld==='function'&&document.getElementById('load').hidden,null,{timeout:110000})
  await p.addScriptTag({path:'../../tools/animation/node_modules/lil-gui/dist/lil-gui.umd.min.js'})
  await p.evaluate(()=>{
   const r=window.inspectWorld('runRules'),original=structuredClone(r),gui=new lil.GUI({title:'Canopy  /  Survival · QA',width:310})
   gui.domElement.style.cssText+=';z-index:2147483400;top:18px;right:18px;'
   const spawn=gui.addFolder('Expedition start')
   spawn.add(r.spawn,'minDistance',40,72,1).name('Minimum range (m)').onChange(n=>r.spawn.maxDistance=Math.max(n+1,r.spawn.maxDistance))
   spawn.add(r.spawn,'maxDistance',65,95,1).name('Search extent (m)').listen().onChange(n=>r.spawn.maxDistance=Math.max(r.spawn.minDistance+1,n))
   spawn.add(r.spawn,'safeSeconds',0,9,.1).name('Protection (s)')
   spawn.add(r.spawn,'quietSeconds',0,12,.1).name('Quiet start (s)')
   const rival=gui.addFolder('Rival response')
   for(let i=0;i<4;++i)rival.add(r.rivals.reaction,String(i),.1,1.5,.01).name('Delay · level '+(i+1)+' (s)')
   rival.add(r.rivals,'dense',.1,1,.01).name('Brush opacity')
   const cap=rival.add(r.rivals,'damageLimit',5,100,1).name('Health cap per second')
   // HP is fixed by the save schema and the HUD. Display its value read-only.
   gui.add(r,'capacity').name('Player HP').disable()
   gui.add({reset(){Object.assign(r.spawn,original.spawn);Object.assign(r.rivals.reaction,original.rivals.reaction);r.rivals.dense=original.rivals.dense;r.rivals.damageLimit=original.rivals.damageLimit;for(const c of gui.controllersRecursive())c.updateDisplay()}},'reset').name('Restore this session')
   gui.add({save(){const file=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=file;a.download='survival.json';a.click();setTimeout(()=>URL.revokeObjectURL(file),1000)}},'save').name('Export survival.json')
   window.tune={gui,cap}
   window.addEventListener('keydown',e=>{if(e.code==='F6'&&!e.repeat){e.preventDefault();gui.show(gui._hidden)}})
   window.inspectWorld("lobbyHide();startBasin('solo','','Studio')")
  })
  if(!check){
   p.on('download',async d=>{const file='Checks/tuning-'+Date.now()+'.json';await d.saveAs(file);console.log('Saved',file)})
   console.log('F6 toggles the tuning panel. Exported JSON stays in Checks/. Close the window to exit.')
   await p.waitForEvent('close',{timeout:0})
   return
  }
  await p.waitForTimeout(1700)
  const result=await p.evaluate(()=>{
   const h=window.inspectWorld('fieldHealth'),r=window.inspectWorld('runRules'),a=window.inspectWorld('actors[1]')
   window.inspectWorld('elapsed=8')
   const start=r.rivals.damageLimit
   window.tune.cap.setValue(20)
   h.recent.length=0
   const clamped=h.incoming(80,a)
   window.tune.gui.controllers.find(c=>c.property==='reset').object.reset()
   return {start,clamped,reset:r.rivals.damageLimit,displayed:window.tune.gui.controllersRecursive().length}
  })
  assert.equal(result.start,26);assert.equal(result.clamped,20);assert.equal(result.reset,result.start)
  fs.mkdirSync(out,{recursive:true});await p.screenshot({path:out+'tuning.jpg',quality:91})
  fs.writeFileSync(out+'tuning.json',JSON.stringify(result,null,2));console.log(result)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,440));process.exitCode=1})
