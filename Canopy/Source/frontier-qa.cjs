// node build.cjs --out=Checks/Frontier.html --qa && node frontier-qa.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 let report={ok:false,errors:[]}
 try{
 const page=await browser.newPage({viewport:{width:1120,height:704}})
 page.on('pageerror',e=>{console.log(e.message);report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text().slice(0,570));console.error(report.errors.at(-1))}})
 await page.goto(require('url').pathToFileURL(process.cwd()+'/'+(process.argv[2]||'Checks/Frontier.html')).href,{timeout:90000})
 await page.waitForFunction(()=>document.getElementById('load').hidden||document.getElementById('load').textContent.includes('Could not load'),null,{timeout:90000})
 assert.deepEqual(report.errors,[])
 const qa=code=>page.evaluate(s=>window.inspectWorld(s),code)
 await qa(`$('lobby').style.display='none';$('menu').hidden=$('hud').hidden=true;patrols=true;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=false;keys.clear();yaw=0;pitch=-.11`)
 report.sites=await qa(`(()=>{
  const results={woods:frontierSites.length,villages:villages.length,homes:villages.map(v=>v.homes.length),shops:villages.map(v=>v.workshops.length),entered:0,exited:0,supplies:0,navigation:chartSites.length,trees:[],errors:[],loops:0}
  for(let c of remoteBuildings){
   player.root.position.set(c.x,c.h,c.entry.z)
   lastCell='';openForest()
   let inside=[]
   for(let t of woods.values())if(abs(t.position.x-c.x)<4.1&&abs(t.position.z-c.z-.5)<4.1)inside.push(t.id)
   if(inside.length)results.trees.push([c.tag,...inside])
   if(abs(solidY(c.x,c.z)-c.h)>.001||abs(stairY(c.x,c.z)-c.h)>.001)results.errors.push('floor '+c.tag)
   if(!c.group?.children.length)results.errors.push('mesh '+c.tag)
   if(c.item?.g?.position?.y>c.h+.78&&c.item.g.position.y<c.h+1.34)results.supplies++
   else results.errors.push('item '+c.tag)
   player.vel.set(0,0,-2)
   for(let i=0;i<60;i++)moveActor(player,.044)
   let p=player.root.position
   if(p.z<c.z&&abs(p.x-c.x)<.09)results.entered++
   else results.errors.push(['enter',c.tag,p.toArray()])
   player.vel.z=2
   for(let i=0;i<60;i++)moveActor(player,.044)
   if(p.z>c.z+4.69&&abs(p.x-c.x)<.09)results.exited++
   else results.errors.push(['exit',c.tag,p.toArray()])
  }
  player.vel.setScalar(0)
  for(let v of settlementRoutes)for(let loop of v.routes){
   for(let [i,p] of loop.entries()){
    let end=loop[(i+1)%loop.length]
    for(let k=0;k<=16;k++){
     let x=mix(p[0],end[0],k/16),z=mix(p[1],end[1],k/16),y=solidY(x,z)
     let [a,b]=wallSlide(x,y,z,.28,1.72)
     if(hypot(a-x,b-z)>.001)results.errors.push(['route',v.name,x,z])
    }
   }
   results.loops++
  }
  return results
 })()`)
 console.log('sites',JSON.stringify(report.sites).slice(0,680))
 report.persist=await qa(`(()=>{
  let c=frontierSites[0],ref=c.group,item=c.item
  item.g.visible=false
  for(let t of [c,villages[1],c]){
   player.root.position.set(t.x,t.h,t.z+3)
   lastCell='';openForest()
  }
  let persisted=c.group===ref&&ref.parent===scene&&c.item===item&&!item.g.visible
  item.g.visible=true
  return persisted
 })()`)
 assert.equal(report.persist,true)
 report.patrols=await qa(`(()=>{
  patrols=true;resetRound()
  let guards=actors.filter(a=>a.woodlandPost&&a.hp>0)
  let normal=guards.length,safe=guards.every(a=>!inVillage(a.root.position.x,a.root.position.z,21))
  patrols=false;resetRound()
  let none=actors.slice(1).every(a=>!a.hp&&!a.root.visible)
  let old=basin
  basin={clock:12,duo:false,spawned:0}
  activePatrols=true
  for(let a of actors.slice(1))a.readyAfter=0
  resetFrontierPatrols()
  let c=woodlandPosts[0]
  player.root.position.set(c.x,c.h,c.z+13)
  stepFrontierPatrols(.45);stepFrontierPatrols(.45)
  let hosted=basin.spawned
  basin=old;patrols=false;resetRound()
  return {normal,safe,none,hosted}
 })()`)
 console.log('patrols',report.patrols)
 for(let [name,command] of [['village','villages[0]'],['east','villages[1]'],['wood','frontierSites[0]'],['inside','villages[1].workshops[0]']]){
  await qa(`(()=>{
   overlay.visible=false;$('hud').hidden=true;hideHUD=true
   let c=${command},interior='${name}'==='inside',v=c.kind==='village'
   let x=c.x+(v?5.21:interior?-1.1:1.08),z=c.z+(v?3.7:interior?2.16:9.1)
   place(player,x,z);player.root.visible=player.shadow.visible=false
   lastCell='';for(let i=0;i<17;i++)openForest()
   camera.position.set(x,solidY(x,z)+1.62,z)
   camera.rotation.set(interior?-.16:v?-.053:.028,v?.27:interior?-.43:.127,0,'YXZ')
   camera.updateMatrixWorld(true)
   yaw=camera.rotation.y;pitch=camera.rotation.x
   setBasinLight(.284)
   if(typeof stepVillagers==='function')for(let i=0;i<24;i++)stepVillagers(.038)
   updateGrowth();treeDetail();animateWorld(8.84);campusLighting()
   renderer.shadowMap.needsUpdate=true
   draw()
  })()`)
  await page.screenshot({path:'Checks/frontier-'+name+'.jpg',quality:89})
 }
 report.atlas=await qa(`(()=>{
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=710
  let ctx=canvas.getContext('2d')
  surveyRegion=true;prefs.waypoint=18
  for(let i=0;i<200;i++)if(surveyFrame(player.root.position).map?.span===412)break
  renderSurvey(ctx)
  return canvas.toDataURL('image/jpeg',.9)
 })()`)
 fs.writeFileSync('Checks/frontier-atlas.jpg',Buffer.from(report.atlas.split(',')[1],'base64'));delete report.atlas
 assert.equal(report.sites.woods,36);assert.equal(report.sites.homes.join(','),'4,4');assert.equal(report.sites.shops.join(','),'2,2')
 assert.equal(report.sites.entered,48);assert.equal(report.sites.exited,48);assert.equal(report.sites.supplies,48)
 assert.deepEqual(report.sites.errors,[]);assert.deepEqual(report.sites.trees,[])
 assert.deepEqual(report.patrols,{normal:5,safe:true,none:true,hosted:1})
 assert.deepEqual(report.errors,[])
 report.ok=true
 }finally{
 fs.writeFileSync('Checks/frontier.json',JSON.stringify(report,null,2));await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})

