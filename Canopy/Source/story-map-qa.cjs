// Build with node build.cjs --qa --out=Checks/StoryMap2.html
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const destination=path.resolve('../../evidence/2/map')
fs.mkdirSync(destination,{recursive:true})
const report={}
require('./mission-qa.cjs')(async({p,q})=>{
 const photo=async name=>{await p.waitForTimeout(310);return p.screenshot({path:path.join(destination,name+'.jpg'),quality:94,timeout:90000})}
 const wait=expr=>p.waitForFunction(s=>window.inspectWorld(s),expr,{timeout:45000})
 await p.waitForTimeout(1250)
 await photo('updated-preview')
 await p.click('#chooseCanopy')
 await q("lobbyHide();patrols=false;requestPlay(true);prefs.waypoint=9;TheatreWorld.enable(true);yaw=0;pitch=0")
 await wait("TheatreWorld.active&&state==='play'")
 const start=await q(`(()=>{
  const sites=storyMap.sites()
  // Exercise the future Campaign.marker API with a local fixture only.
  if(typeof Campaign==='undefined')globalThis.Campaign={active:true,marker:()=>({x:-17,z:-1.6,title:'Find Hayes'})}
  return sites.map(t=>[t.name,t.x,t.z])
 })()`)
 const landmarks=await q("TheatreWorld.landmarks")
 for(const site of landmarks)assert(start.some(([n,x,z])=>n===site.name&&x===site.x&&z===site.z))
 report.landmarks=landmarks
 assert(start.some(([n])=>n==='Temple Trail')&&start.some(([n])=>n==='River Basin'))
 report.sites=start.length;report.keys=[]
 for(const k of ['m','v','n','g','Tab']){
  await p.keyboard.press(k);await wait("state==='survey'&&$('mapSheet').open")
  if(k==='m'){
   await wait('!!surveyTerrain&&!surveyJob')
   assert(await q("$('mapTitle').textContent.includes('Japan')&&$('mapList').textContent.includes('捕虜収容所')"))
   report.objective=await q("$('missionMapTask')?.textContent")
   await photo('story-local')
   await p.locator('#mapList button').filter({hasText:'Bamboo Prison'}).click()
   assert(await q("storyMap.current().name==='Bamboo Prison'&&prefs.waypoint===9"))
   await p.keyboard.press('Space');await wait('!!surveyIndex&&!surveyJob')
   await photo('story-region')
   await p.keyboard.press('Delete')
   assert(await q("storyMap.waypoint()===0"))
  }
  await p.keyboard.press(k);await wait("state==='play'")
  report.keys.push(k)
 }
 await q("TheatreWorld.enable(false);if(globalThis.Campaign)delete globalThis.Campaign")
 await p.keyboard.press('m')
 await wait("state==='survey'&&!surveyJob&&!!surveyTerrain")
 report.sandbox=await q("!$('mapSheet').classList.contains('occupied')&&$('mapTitle').textContent==='Field map'&&roamSites.some(t=>t.name===storyMap.current().name)&&!$('mapList').textContent.includes('Bamboo Prison')")
 assert(report.sandbox)
 await photo('sandbox-restore')
 report.passed=true
 fs.writeFileSync(path.join(destination,'results.json'),JSON.stringify(report,null,2));console.log(report)
},{build:'StoryMap2',evidence:'StoryMap2',actionTimeout:90000}).catch(e=>{console.error(e.stack.slice(0,400));process.exitCode=1})
