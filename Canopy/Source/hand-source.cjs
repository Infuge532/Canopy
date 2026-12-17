// Extract shared glove topology after retargeting to the suit in the QA build.
const fs=require('node:fs'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'carry.html')).href,{timeout:90000})
  await page.waitForSelector('#load',{state:'hidden',timeout:90000})
  let data=await page.evaluate(()=>window.inspectWorld(`(()=>{
    let g=leftPalm.geometry
    let ids=[...new Set(g.index.array)]
    return {index:[...g.index.array],ids,position:[g.attributes.position,...g.morphAttributes.position.slice(0,3)].map(a=>ids.map(i=>new V().fromBufferAttribute(a,i).toArray())),finger:ids.map(i=>g.userData.fingerIDs[i]||0)}
  })()`))
  fs.mkdirSync('cache',{recursive:true})
  fs.writeFileSync('cache/hand_source.json',JSON.stringify(data))
  console.log(data.ids.length,data.index.length,new Set(data.finger))
 }finally{await browser.close()}
})()
