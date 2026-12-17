const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline:true,viewport:{width:800,height:450}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 try{
  await p.goto(pathToFileURL(path.resolve('Checks/Boarding08.html')).href,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:90000})
  const report=await p.evaluate(()=>window.inspectWorld(`(()=>{
    TheatreWorld.enable(true)
    Runway.build();Flight.parked()
    const door=new V(-67.6,stairY(-67.6,50.55),50.55),start=Climb.start(door)
    Climb.show(door)
    const top=Flight.local(-1.37,0,4.55),steps=scene.getObjectByName('BoardingStairs')
    const rows=[]
    for(let i=0;i<10;i++){
     const a=StoryCast.actor('prisoner',i);StoryCast.deploy(a,start,-Math.PI/2)
     let error=0,rail=0
     for(let f=0;f<=192;f++){
      const t=f/60
      Climb.frame(a,door,t,1/60)
      if(f%4===0&&!Number.isFinite(a.hips.getWorldPosition(new V()).y))throw Error('invalid hips')
      for(let n=1;n<=6;n++){
       if(f!==Math.round(n*192/9))continue
       const k=n%2,foot=a.legs[k].foot.getWorldPosition(new V())
       const goal=new V(top.x-.16+(n-6)*.28,start.y+(top.y-start.y)*n/6+.112*a.root.scale.y,top.z+(k?1:-1)*.103)
       error=Math.max(error,goal.distanceTo(foot))
       const hand=a.joints[1][2].getWorldPosition(new V())
       rail=Math.max(rail,Math.abs(top.z+.425-hand.z))
      }
     }
     rows.push({i,error,rail,end:a.root.position.toArray(),exit:Flight.local(-.48,0,4.55).distanceTo(a.root.position)})
     a.root.visible=false
    }
    Climb.hide()
    return {top:top.toArray(),start:start.toArray(),stepsHidden:!steps.visible,rows}
  })()`))
  if(errors.length)throw Error(errors.join('\n'))
  const folder=path.resolve('../../evidence/8/boarding')
  fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'contacts.json'),JSON.stringify(report,null,2))
  console.log(report);if(!report.stepsHidden||report.rows.some(r=>r.error>.04||r.rail>.07||r.exit>.01))throw Error('boarding pose')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
