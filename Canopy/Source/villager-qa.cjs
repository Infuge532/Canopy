// node build.cjs --out=Checks/villager.html --qa && node villager-qa.cjs
const assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1112,height:670}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,600));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/villager.html').href,{timeout:100000})
  await page.waitForSelector('#load',{state:'hidden',timeout:100000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const snap=async(name)=>{
   await inspect('animateWorld(now);openForest();treeDetail();updateGrowth();campusLighting();draw()')
   await page.screenshot({path:'Checks/villager-'+name+'.jpg',quality:89})
  }
  const stats=await inspect(`(()=>{
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
   patrols=false;resetRound();equip(0);state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=false
   if(villagers.length!==10)throw Error('population')
   if(new Set(villagers.map(r=>r.root.position.toArray().join(','))).size!==10)throw Error('overlap')
   let data=[]
   for(let t=0;t<2;t++){
    let town=villages[t],locals=villagers.filter(v=>v.town.name===town.name)
    place(player,town.x,town.z);updatePlayer(0)
    openForest();updateGrowth()
    let starts=locals.map(r=>r.root.position.clone()),travel=locals.map(()=>0),highest=0
    for(let i=0;i<650;i++){
     stepVillagers(.02)
     for(let [j,r] of locals.entries()){
      let p=r.root.position
      highest=max(highest,abs(p.y-solidY(p.x,p.z)))
      travel[j]+=p.distanceTo(starts[j]);starts[j].copy(p)
      if(!Number.isFinite(p.x+p.y+p.z))throw Error('pose')
     }
    }
    data.push({name:town.name,active:locals.filter(v=>v.root.visible).length,highest,travel:travel.map(v=>+v.toFixed(2))})
   }
   return data
  })()`)
  console.log(stats)
  assert.ok(stats.every(s=>s.active===5&&s.highest<.04&&s.travel.every(d=>d>.25)))
  for(let id of [0,1,2,5,6,9]){
   const guest=await inspect(`(()=>{
    resetVillagers()
    let r=villagers[${id}],p=r.root.position
    yaw=0;pitch=-.151
    place(player,p.x,p.z+2.36);updatePlayer(.016);openForest();updateGrowth()
    toastTime=0
    for(let i=0;i<74;i++)stepVillagers(1/60)
    r.root.updateMatrixWorld(true)
    let ankle=r.bones.FootR.node.getWorldPosition(new V()),height=ankle.y-solidY(ankle.x,ankle.z)
    let visible=[];r.figure.traverse(o=>{if(o.isSkinnedMesh&&o.visible)visible.push(o.name)})
    return {name:r.name,wave:r.wave,height,visible}
   })()`)
   console.log(guest)
   assert.ok(guest.visible.includes('Resident')&&Math.abs(guest.height-.103)<.15)
   if(id===0)assert.ok(guest.wave>.2)
   await snap('local'+id)
  }
  await inspect("place(player,-8.56,13.12);stepVillagers(.02)")
  assert.ok(await inspect('villagers.every(v=>!v.root.visible&&!actors.includes(v))'))
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
