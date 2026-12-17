const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline:true,viewport:{width:800,height:450}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 try{
  await p.goto(pathToFileURL(path.resolve('Checks/Scoring09.html')).href,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:90000})
  await p.click('#chooseJapan');await p.click('#missionList button:enabled');await p.click('#missionSingle')
  await p.waitForFunction(()=>window.inspectWorld('Campaign.active'))
  const q=code=>p.evaluate(text=>window.inspectWorld(text),code)
  const cue=async name=>{
   await p.waitForFunction(expected=>window.inspectWorld('StoryScore.cue')===expected,name,{timeout:15000})
   return await q('[StoryScore.cue,StoryScore.decoded,StoryScore.volume,StoryScore.motor]')
  }
  const report=[]
  await q("state='play';startAudio();Campaign.frame(.13)")
  report.push(await cue('tension'))
  await p.waitForFunction(()=>window.inspectWorld('StoryScore.motor')>0,null,{timeout:10000})
  await q("state='paused';Campaign.current.flightTime=24;Campaign.frame(.13)")
  report.push(await cue('quiet'))
  await q("(()=>{const v=$('musicVolume');v.value='33';v.dispatchEvent(new Event('input'));Campaign.skipNow();Campaign.enter(5);const a=StoryEncounter.living()[0];a.root.visible=true;a.root.position.copy(player.root.position).add(new V(2,0,0));a.target=player;Campaign.frame(.13)})()")
  report.push(await cue('combat'))
  await q("Campaign.current.cinema='ending';Campaign.current.flightTime=20;Campaign.frame(.13)")
  report.push(await cue('hope'))
  await q('Campaign.exit()')
  if(await q('StoryScore.decoded||StoryScore.cue'))throw Error('score not released')
  if(errors.length)throw Error(errors.join('\n'))
  const folder=path.resolve('../../evidence/9/music')
  fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'playback.json'),JSON.stringify(report,null,2))
  console.log(report);if(report.at(-1)[2]!==.33||report.at(-1)[1]!==5)throw Error('score level or decoding')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
