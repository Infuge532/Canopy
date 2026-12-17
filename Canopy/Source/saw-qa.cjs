const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline:true,viewport:{width:800,height:450}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 try{
  await p.goto(pathToFileURL(path.resolve('Checks/Saw07.html')).href,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:90000})
  await p.click('#chooseJapan');await p.click('#missionList button:enabled');await p.click('#missionSingle')
  await p.waitForFunction(()=>window.inspectWorld('Campaign.active'))
  const report=await p.evaluate(()=>window.inspectWorld(`(()=>{
    state='play'
    if(Campaign.cinematic)Campaign.input('Space',false)
    state='paused'
    const s=Campaign.current
    Campaign.enter(s.mission.steps.findIndex(st=>st.id==='gate'))
    Rescue.begin(s,0)
    const g=scene.getObjectByName('Break the lashing'),saw=g.getObjectByName('Saw')
    const left=g.getObjectByName('Bamboo grasp'),right=g.getObjectByName('Handle grasp')
    const local=(x,y,z)=>new V(x,y,z)
    const rows=[]
    let peak=0,error=0,minZ=1,span=0
    for(let i=0;i<=690;i++){
     const t=5.9+i/60
     if(i%30===0){s.rescueTime=t-.001;Campaign.frame(.001)}
     else RescueSaw.frame(t,local(-16.55,3.09,-3.48))
     if(t<6||t>15.64)continue
     g.updateMatrixWorld(true)
     if(!g.visible)throw Error('Gesture hidden '+t)
     peak=Math.max(peak,g.getObjectByName('Sawdust').count)
     if(t>7.12&&t<14.5){
      const grasp=right.localToWorld(local(-.029,.074,-.009))
      error=Math.max(error,grasp.distanceTo(saw.getWorldPosition(new V())))
      const rail=left.localToWorld(local(-.029,.074,-.009))
      const teeth=saw.localToWorld(local(-saw.position.x+.032,0,-.049))
      const screen=grasp.clone().project(camera)
      span=Math.max(span,Math.abs(screen.x))
      minZ=Math.min(minZ,teeth.z+3.48)
      if(!Number.isFinite(screen.x)||!Number.isFinite(screen.y))throw Error('Projection')
      if(i%30===0)rows.push({t,grip:grasp.toArray(),brace:rail.toArray(),kerf:teeth.toArray(),screen:screen.toArray()})
     }
    }
    RescueSaw.hide()
    return {peak,error,minZ,span,rows,hidden:!g.visible}
  })()`))
  if(errors.length)throw Error(errors.join('\n'))
  const folder=path.resolve('../../evidence/7/saw')
  fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'contact.json'),JSON.stringify(report,null,2))
  console.log({...report,rows:report.rows.slice(0,1)});if(report.error>.001||report.peak<8||report.minZ<.008||report.span>.99||!report.hidden)throw Error('saw contact')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
