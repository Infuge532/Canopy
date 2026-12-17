const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline:true,viewport:{width:800,height:450}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 try{
  await p.goto(pathToFileURL(path.resolve('Checks/Guide06.html')).href,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:90000})
  await p.click('#chooseJapan');await p.click('#missionList button:enabled');await p.click('#missionSingle')
  await p.waitForFunction(()=>window.inspectWorld('Campaign.active'))
  const report=await p.evaluate(()=>window.inspectWorld(`(()=>{
    if(Campaign.cinematic)Campaign.input('Space',false)
    state='paused'
    const s=Campaign.current
    Campaign.enter(1)
    const a=Escort.capt(),p=a.root.position,h=player.root.position
    const origin=p.clone()
    for(let i=0;i<130;i++){now+=.04;Campaign.frame(.04)}
    const lead=p.distanceTo(origin),waiting=a.vel.length()
    const routes=[]
    for(const st of s.mission.steps.slice(1,10)){
     const path=TrailNavigation.path(p,TrailNavigation.safe(st.x,st.z))
     routes.push([st.id,path.length])
    }
    let walked=0
    player.vel.z=-2
    for(let i=0;i<1100&&s.index===1;i++){
      const old=p.clone();h.copy(p).add(new V(-1.21,0,.64));now+=.04;Campaign.frame(.04)
      walked+=p.distanceTo(old)
    }
    const end=p.toArray(),reached=s.index
    Campaign.save()
    p.x+=9
    Campaign.action('checkpoint');state='paused'
    const restore=p.distanceTo(new V(...end))
    const patrol=actors[1]
    StoryCast.guard(patrol,1)
    const placeGuard=TrailNavigation.safe(p.x+.5,p.z-1.8)
    StoryCast.deploy(patrol,placeGuard)
    let support=false
    for(let j=0;j<125;j++){
     now+=.04; Campaign.frame(.04)
     if(a.flare>0&&a.target===patrol)support=true
     if(patrol.target===a)throw Error('Guide incorrectly entered target roster')
    }
    return {lead,waiting,routes,walked,end,reached,restore,support}
  })()`))
  if(errors.length)throw Error(errors.join('\n'))
  const folder=path.resolve('../../evidence/6/guide')
  fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'path.json'),JSON.stringify(report,null,2))
  console.log(report);if(!report.support||report.lead<.9||report.waiting>.15||report.reached!==2||report.restore>.7)throw Error('guide progression')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
