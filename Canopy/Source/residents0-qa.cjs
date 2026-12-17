// node build.cjs --out=Checks/Residents0.html --qa && node residents0-qa.cjs
const fs=require('node:fs'),out='../../evidence/residents/'
fs.mkdirSync(out,{recursive:true})
const assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1112,height:670}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,600));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/Residents0.html').href,{timeout:100000})
  await page.waitForSelector('#load',{state:'hidden',timeout:100000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const snap=async(name)=>{
   await inspect('animateWorld(now);openForest();treeDetail();updateGrowth();campusLighting();draw()')
   await page.screenshot({path:out+name+'.jpg',quality:89})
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
  const skin=await inspect(`(()=>{
   resetVillagers()
   let worst=0,compared=0,bytes=0,shared=0,channels=0,levels=[],counts=[],durations=[]
   const cameraStart=camera.position.clone(),a=new V(),b=new V()
   for(const r of villagers){
    r.root.visible=true
    const render=[]
    r.figure.traverse(o=>{if(o.isSkinnedMesh)render.push(o)})
    if(render.length!==1)throw Error('Unexpected skin count '+render.length+' for '+r.name)
    const mesh=render[0],g=mesh.geometry
    bytes+=g.index.array.byteLength+Object.values(g.attributes).reduce((v,a)=>v+a.array.byteLength,0)
    for(const l of r.skin.layers){
     if(l.o.skeleton!==mesh.skeleton)throw Error('Unexpected skeleton')
     for(const [key,src] of Object.entries(l.o.geometry.attributes))if(g.attributes[key]?.array.buffer===src.array.buffer)shared+=src.array.byteLength
     for(const shape of l.shapes){bytes+=shape.indices.byteLength;channels++}
    }
    let previous=-1,history=[],groups=[]
    for(let frame=0;frame<192;frame++){
     camera.position.copy(r.root.position);camera.position.y+=1.56
     camera.position.z+=[2,12,26,15,2,2][Math.floor(frame/32)]
     r.time+=1/240;r.wave=frame<120?.9:0;r.pace=frame<120?0:.88
     const t=performance.now()
     poseResident(r,.12,1/240)
     durations.push(performance.now()-t)
     if(previous!==r.playback.level){
      history.push(previous=r.playback.level);groups.push(g.groups.length)
     }
     if(g.groups.length!==r.skin.layers.filter(l=>l.o.visible).reduce((v,l)=>v+l.groups.length,0))throw Error('LOD groups')
     if(frame%8)continue
     for(const l of r.skin.layers){
      if(!l.o.visible)continue
      for(const q of l.groups)if(!g.groups.includes(q))throw Error('LOD group missing')
      const source=l.o.geometry
      if(!l.shapes.length)continue
      for(let i=0;i<source.attributes.position.count;i+=11){
       T.Mesh.prototype.getVertexPosition.call(l.o,i,a)
       b.fromBufferAttribute(g.attributes.position,l.first+i)
       worst=Math.max(worst,a.distanceTo(b));compared++
      }
     }
    }
    levels.push(history);counts.push(groups)
   }
   camera.position.copy(cameraStart);resetVillagers()
   durations.sort((a,b)=>a-b)
   return {bytes,shared,channels,compared,worst,levels,counts,p95:durations[Math.floor(durations.length*.95)]}
  })()`)
  console.log('Combined resident skins',skin.bytes,skin.channels,skin.worst,skin.compared)
  assert.ok(skin.worst<0.000002&&skin.compared>100000&&skin.levels.every(x=>x.join()==='0,1,2,1,0'))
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
   if(id===5){
    await inspect('for(let i=0;i<45;i++){let r=villagers[5];r.wave=0;r.pace=.8;r.time+=1/240;poseResident(r,.12,1/240)}')
    await snap('transition')
   }
  }
  await inspect("place(player,-8.56,13.12);stepVillagers(.02)")
  assert.ok(await inspect('villagers.every(v=>!v.root.visible&&!actors.includes(v))'))
  assert.deepEqual(errors,[])
  fs.writeFileSync(out+'results.json',JSON.stringify({stats,skin,errors},null,2))
 }finally{await browser.close()}
})()
