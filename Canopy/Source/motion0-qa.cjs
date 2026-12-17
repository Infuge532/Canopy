// node build.cjs --out=Checks/Motion0.html --qa && node motion0-qa.cjs
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1112,height:670}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,600));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/Motion0.html').href,{timeout:180000})
  await page.waitForSelector('#load',{state:'hidden',timeout:180000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const out='../../evidence/motion/'
  fs.mkdirSync(out,{recursive:true})
  const snap=async(name)=>{
   await inspect('openForest();treeDetail();updateGrowth();campusLighting();draw()')
   await page.screenshot({path:out+'game-'+name+'.jpg',quality:94})
  }
  await inspect(`
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
   patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false
   yaw=0;pitch=-.1;place(player,-8.56,13.12);updatePlayer(.016)
   overlay.visible=true;keys.clear();swap=0;runWeight=0
  `)
  const settled=async pose=>{
   const stats=await inspect(`(()=>{${pose};for(let i=0;i<18;i++){now+=1/60;hands(1/60)}
    let arms=0
    overlay.traverseVisible(m=>{
     if(m.name==='HBT | sleeved forearm')arms++
     if(m.morphTargetInfluences&&!m.morphTargetInfluences.every(v=>Number.isFinite(v)&&v>=-.001&&v<1.01))throw Error('Invalid finger pose')
    })
    return {arms,armFov:handCam.fov,worldFov:camera.fov,blendRate:handArt.fps}
   })()`)
   console.log(pose,stats)
   assert.ok(stats.arms>=1&&stats.blendRate===60)
  }
  await settled('toggleFists();swap=0')
  await snap('01-rest')
  await settled('clasp=.89')
  await snap('02-reach')
  await settled("clasp=0;toggleFists();swap=0;playItemUse('fruit');useFX.age=.66")
  await snap('03-apple')
  await settled("playItemUse('water');useFX.age=.31")
  await snap('04-water')
  await settled("playItemUse('chart');useFX.age=.44")
  await snap('05-map')
  await settled("useFX=null;equip(2);swap=0")
  await snap('06-watch')
  await settled("reload=1.31")
  await snap('07-lift')
  await settled("reload=0;equip(1);swap=0")
  await snap('08-tool')
  await inspect(`player.root.visible=overlay.visible=false;for(let i=1;i<=2;i++){
   let a=actors[i];place(a,-8.56+(i-1.5)*.84,11.86);a.root.rotation.y=i===1?Math.PI+.32:-.27
   for(let j=0;j<26;j++)animateActor(a,1/60,0)
   a.prop.visible=false
  }
  camera.position.set(-8.56,2.21,13.58);camera.rotation.set(-.086,0,0,'YXZ')`)
  await snap('09-patrol')
  const report=await inspect(`(()=>{
   const a=actors[1],m=a.webbing,g=m.geometry
   const n=g.attributes.position.count
   let meshes=0,skeletons=new Set(),maxError=0
   a.skin.traverse(o=>{if(o.isSkinnedMesh){meshes++;skeletons.add(o.skeleton)}})
   const weights=g.attributes.skinWeight,indices=g.attributes.skinIndex
   for(let i=0;i<n;i++){
    let weight=0
    for(let k=0;k<4;k++){
     weight+=weights.getComponent(i,k)
     if(indices.getComponent(i,k)>=m.skeleton.bones.length)throw Error('Bad group')
    }
    maxError=max(maxError,abs(weight-1))
   }
   let samples=0,stats={},check=[],v=new V()
   const dt=1/240
   for(let [name,take] of Object.entries(a.actions)){
    for(const track of Object.values(a.actions))track.weight=track===take?1:0
    a.root.rotation.y=0;a.prop.visible=false;a.target=name==='aim_idle'?player:null
    let minArm=Infinity,minHead=Infinity,minWrist=Infinity,frames=Math.ceil(take.getClip().duration/dt)
    take.time=0;take.timeScale=1
    for(let i=0;i<frames;i++){
     for(let [b,q,p] of a.basePose){b.quaternion.copy(q);b.position.copy(p)}
     a.mixer.update(dt)
     for(let [b,q,p] of a.basePose){q.copy(b.quaternion);p.copy(b.position)}
     now+=dt;pose(a,dt);a.root.updateMatrixWorld(true)
     const point=b=>new V().setFromMatrixPosition(b.matrixWorld)
     let chest=point(a.chest),head=point(a.head)
     for(let [u,b,h] of a.joints){
      minArm=min(minArm,point(b).distanceTo(chest))
      minHead=min(minHead,point(h).distanceTo(head))
      minWrist=min(minWrist,point(h).distanceTo(chest))
     }
     if(i%12===0)for(let j=0;j<n;j+=151){
      m.getVertexPosition(j,v)
      if(!v.toArray().every(Number.isFinite))throw Error('Nonfinite deformation')
     }
     samples++
    }
    stats[name]={frames,minElbowToSpine:minArm,minWristToHead:minHead,minWristToSpine:minWrist}
   }
   const clone=S.clone(a.skin),loose={root:clone};drapeSuit(loose,a)
   const copy=clone.getObjectByName('PatrolWebbing'),mask=copy.getObjectByName('Object_99')
   mask.visible=false
   let independent=copy.skeleton!==m.skeleton&&copy.geometry===m.geometry&&!copy.material[1].visible&&m.material[1].visible
   for(let material of loose.drapeMaterials)material.dispose()
   copy.skeleton.dispose()
   return {meshes,skeletons:skeletons.size,groups:g.groups.length,vertices:n,triangles:g.index.count/3,
    independent,maxWeightError:maxError,samples,simulatedTimeStep:dt,stats}
  })()`)
  console.log(report)
  fs.writeFileSync(out+'checks.json',JSON.stringify(report,null,2))
  assert.ok(report.meshes===1&&report.skeletons===1&&report.independent&&report.maxWeightError<1e-5)
  for(const clip of Object.values(report.stats))assert.ok(clip.minElbowToSpine>.2&&clip.minWristToHead>.15&&clip.minWristToSpine>.31)
  const poses=[]
  for(let low of [0,.5,1]){
   const data=await inspect(`(()=>{
    for(let i=1;i<=2;i++){
     let a=actors[i];a.target=null;a.lowPose=${low};a.root.rotation.y=i===1?Math.PI+.24:-.31
     a.prop.visible=true
     for(let j=0;j<58;j++){now+=.016;animateActor(a,.016,0)}
    }
    let a=actors[1],m=a.webbing,g=m.geometry
    a.root.updateMatrixWorld(true)
    let pos=[],idx=[],slot=[],v=new V()
    const inv=new T.Matrix4().makeTranslation(...a.root.position.clone().negate().toArray())
    for(let i=0;i<g.attributes.position.count;i++){
     m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).applyMatrix4(inv)
     pos.push(v.toArray().map(f=>+f.toFixed(5)))
    }
    for(let group of g.groups){
     if(!m.material[group.materialIndex].visible)continue
     for(let i=group.start;i<group.start+group.count;i+=3){
      idx.push([g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)])
      slot.push(group.materialIndex)
     }
    }
    return {pos,idx,slot,names:m.userData.slots}
   })()`)
   poses.push(data)
   await snap('10-stance-'+low)
  }
  fs.writeFileSync('Checks/pose0.json',JSON.stringify(poses))
  // Isolate the four corrected donor loops on the dressed actor, at the
  // repaired sample times. Stay in place to make comparisons possible.
  for(const [clip,time] of [['mocap_walk_F',.8],['mocap_run_F',.017],['jump_loop',.033],['crouch_idle',.017]]){
   await inspect(`(()=>{
    for(let i=1;i<=2;i++){
     const a=actors[i],take=a.actions['${clip}']
     for(const track of Object.values(a.actions))track.weight=track===take?1:0
     for(const [b,q,p] of a.basePose){b.quaternion.copy(q);b.position.copy(p)}
     take.time=${time};a.mixer.update(0)
     for(const [b,q,p] of a.basePose){q.copy(b.quaternion);p.copy(b.position)}
     a.webbing.morphTargetInfluences[0]='${clip}'==='crouch_idle'?1:0
     a.skin.position.y=0;a.root.updateMatrixWorld(true)
     a.skin.position.y=.118+a.root.position.y-min(...a.feet.map(b=>b.matrixWorld.elements[13]))
     pose(a,1/60);a.root.updateMatrixWorld(true)
    }
    camera.position.set(-8.56,1.65,14.07);camera.rotation.set(-.016,0,0,'YXZ')
   })()`)
   await snap(clip)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
