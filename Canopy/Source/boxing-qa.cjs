const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline:true,viewport:{width:800,height:450}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 try{
  await p.goto(pathToFileURL(path.resolve('Checks/Capture08.html')).href,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:90000})
  const report=await p.evaluate(()=>window.inspectWorld(`(()=>{
    state='play';overlay.visible=true;keys.clear()
    if(!unarmed)toggleFists()
    const rows=[]
    const dt=1/120
    for(let i=0;i<85;i++){now+=dt;swap=max(0,swap-dt);updatePlayer(dt);hands(dt)}
    for(let j=0;j<4;j++){
     beginPunch()
     if(!exchange)throw Error('no gesture')
     const side=exchange.side,take=capturedExchange.choose(side),palm=fists.find(f=>f.side===side).palm
     const base=palm.position.clone()
     let last=base.clone(),peak=0,jump=0,peakAt=0,contact=0,previous=false,passive=0,body=0
     const idle=fists.find(f=>f.side!==side).palm,off=idle.position.clone()
     for(let f=0;f<=120&&exchange;f++){
      const t=exchange.t
      now+=dt;updatePlayer(dt);hands(dt)
      animateActor(basinPeer,dt,0);brawlGesture(basinPeer,side,t,0)
      const joint=basinPeer.joints.find(a=>a[3]===side)[2]
      body=Math.max(body,joint.getWorldPosition(new V()).distanceTo(basinPeer.chest.getWorldPosition(new V())))
      if(!palm.visible||!Number.isFinite(palm.quaternion.w)||!Number.isFinite(body))throw Error('pose '+JSON.stringify([side,palm.visible,palm.quaternion.w,body]))
      const travel=base.distanceTo(palm.position)
      if(travel>peak){peak=travel;peakAt=t}
      passive=Math.max(passive,idle.position.distanceTo(off))
      jump=Math.max(jump,palm.position.distanceTo(last))
      last.copy(palm.position);stepExchange(dt)
      if(exchange?.impact&&!previous)contact++
      previous=!!exchange?.impact
     }
     rows.push({side,clip:take?.name,start:take?.start,sourceSide:side*take.mirror,peak,peakAt,jump,passive,contact,body})
    }
    beginPunch();stepExchange(.071);equip(2);updatePlayer(dt);hands(dt);stepExchange(dt)
    state='paused'
    return {rows,hidden:fists.every(f=>!f.palm.visible&&!f.arm.visible),cancelled:!exchange}
  })()`))
  if(errors.length)throw Error(errors.join('\n'))
  const folder=path.resolve('../../evidence/8/capture')
  fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'boxing.json'),JSON.stringify(report,null,2))
  console.log(report);if(!report.hidden||!report.cancelled||report.rows.some(r=>!r.clip||r.contact!==1||r.peak<.24||r.peak>.46||r.jump>.09||r.passive<.01||r.body<.4))throw Error('capture pose')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
