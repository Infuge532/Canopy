'use strict'
// node build.cjs --qa --out=Checks/Mission01.html
// node mission-qa.cjs Mission01
// In a scenario file run with the same build name as its first argument:
// require('./mission-qa.cjs')(async ({p,q,out,snap})=>{
//   console.log(await q('state')); await snap('opening')
// })
// Use --production to verify an uninstrumented build. It must not expose q.
const fs=require('node:fs/promises')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')

module.exports=async function missionQA(scenario,options={}){
 const args=process.argv.slice(2)
 const build=(options.build||args.find(x=>!x.startsWith('--'))||'Mission01').replace(/\.html$/i,'')
 const production=options.production??args.includes('--production')
 const outName=options.evidence||build
 const safe=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,90}$/.test(s)
 if(!safe(build)||!safe(outName))throw Error('Use a build and evidence folder name without path separators')
 const file=path.join(__dirname,'Checks',build+'.html')
 const out=path.resolve(__dirname,'../../evidence',outName)
 const timeout=options.timeout??180000,actionTimeout=options.actionTimeout??15000
 const errors=[]
 const report={build,production,errors,passed:false}
 const started=Date.now()
 let browser,p,deadline
 await fs.mkdir(out,{recursive:true})
 const snap=async name=>{
  if(!safe(name))throw Error('Invalid screenshot name')
  const dest=path.join(out,name+'.jpg')
  await p.screenshot({path:dest,quality:94,timeout:actionTimeout})
  return dest
 }
 try{
  await fs.access(file)
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  p=await browser.newPage({viewport:options.viewport||{width:1280,height:720},offline:true})
  p.setDefaultTimeout(actionTimeout)
  p.setDefaultNavigationTimeout(timeout)
  const flag=(kind,message)=>{
   const text=kind+' '+String(message).slice(0,650)
   if(errors.length<20&&!errors.includes(text))errors.push(text)
  }
  p.on('pageerror',e=>flag('page',e.message))
  p.on('console',m=>{if(m.type()==='error')flag('console',m.text())})
  p.on('crash',()=>flag('page','Renderer crashed'))
  p.on('request',r=>{if(/^https?:/.test(r.url()))flag('offline request',new URL(r.url()).origin)})
  const ready=async()=>{
   await p.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded'})
   await p.waitForFunction(()=>{
    const load=document.getElementById('load')
    if(!load)throw Error('Desktop readiness element #load is missing')
    if(!load.hidden&&/could not load/i.test(load.textContent))throw Error(load.textContent)
    return load.hidden
   },null,{polling:150,timeout})
   const state=await p.evaluate(()=>({
    title:document.title,start:!!document.getElementById('start'),
    hook:typeof window.inspectWorld==='function',
    lobbyInert:document.getElementById('lobby')?.inert
   }))
   Object.assign(report,state,{readyMs:Date.now()-started})
   if(!state.start)throw Error('Desktop initialization requires #start')
   if(state.hook===production)throw Error(production?'QA hook leaked into production':'Rebuild with --qa for scripted access')
  }
  await Promise.race([ready(),new Promise((_,reject)=>{
   deadline=setTimeout(()=>reject(Error('Canopy startup timed out after '+timeout+' ms')),timeout)
  })])
  clearTimeout(deadline)
  if(errors.length)throw Error(errors.join('\n'))
  const q=production?undefined:code=>p.evaluate(text=>window.inspectWorld(text),code)
  const result=await scenario({p,q,out,snap,build,errors})
  if(errors.length)throw Error(errors.join('\n'))
  report.passed=true
  return result
 }catch(e){
  report.failure=String(e.message||e).slice(0,1200)
  if(p&&!p.isClosed())await snap('startup-or-scenario-error').catch(()=>{})
  throw e
 }finally{
  clearTimeout(deadline)
  try{await browser?.close()}finally{
   report.elapsedMs=Date.now()-started
   await fs.writeFile(path.join(out,'mission-qa.json'),JSON.stringify(report,null,2)+'\n')
  }
 }
}

if(require.main===module)module.exports(async({p,out,snap})=>{
 await snap('opening')
 console.log(await p.title(),out)
}).catch(e=>{console.error(e.message);process.exitCode=1})
