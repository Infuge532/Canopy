// Sample a local QA recording at specified seconds for review. Never captures the desktop.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const name=process.argv[2]
if(!/^[a-zA-Z0-9-]+$/.test(name))throw Error('Invalid test name')
const base=path.resolve('../../evidence',name,'session')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']})
 try{
  const p=await b.newPage({viewport:{width:720,height:405}})
  await p.goto(require('node:url').pathToFileURL(path.join(base,'play.webm')).href,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
  await p.evaluate(async()=>{const v=document.querySelector('video');v.pause();v.controls=false;v.playbackRate=.25;v.style.cssText='width:100vw;height:100vh;position:fixed;inset:0'})
  for(const t of process.argv.slice(3).map(Number)){
   const img=await p.evaluate(async t=>{
    let v=document.querySelector('video')
    await new Promise(ok=>{v.onseeked=ok;v.currentTime=t})
    const c=document.createElement('canvas');c.width=720;c.height=405
    c.getContext('2d').drawImage(v,0,0,720,405)
    return c.toDataURL('image/jpeg',.89)
   },t)
   fs.writeFileSync(path.join(base,'frame-'+t+'.jpg'),Buffer.from(img.split(',')[1],'base64'))
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,260));process.exitCode=1})
