// node build.cjs --out=Checks/Stacks200.html --qa && node stacking-qa.cjs
const assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:850,height:508}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,600));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/Stacks200.html').href,{timeout:60000})
  await page.waitForSelector('#load',{state:'hidden',timeout:60000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const snap=async(name)=>{
   await inspect('openForest();treeDetail();updateGrowth();campusLighting();draw()')
   await page.screenshot({path:'Checks/stack-'+name+'.jpg',quality:89})
  }
  const first=await inspect(`(()=>{
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
   patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=true

   yaw=0;pitch=-.64;place(player,-8.56,13.12);updatePlayer(.016)
   let bodies=[],heights=[],clearances=[]
   for(let i=1;i<=3;i++){
    let a=actors[i]
    place(a,-8.56+i*3.1,11.9);a.closeContact=true;startFall(a,null)
    for(let j=0;j<201;j++)poseFall(a,.02)
    keepFallen(a)
    let o=fieldObjects.get('body'+i+'/'+(a.generation||0))
    applyField({op:'lift',side:1,id:o.id})
    for(let j=0;j<24;j++)hands(1/60)
    applyField({op:'drop',side:1,id:o.id,x:-8.56,z:11.7,bearing:0})
    for(let j=0;j<105;j++)stepCarry(.02)
    let hip=o.shell[0].p
    heights.push(hip.y-solidY(hip.x,hip.z,hip.y))
    for(let base of bodies){
     let minGap=Infinity
     for(let s of o.shell)for(let e of base.shell)minGap=min(minGap,s.p.distanceTo(e.p)-s.r-e.r)
     clearances.push(minGap)
    }
    bodies.push(o)
   }
   return {heights,clearances,support:bodies.map(o=>o.support),size:JSON.stringify(saveBody(bodies[0])).length}
  })()`)
  console.log(first)
  if(process.env.STACK_SHOTS)await snap('pile')
  const restored=await inspect(`(()=>{
   let bodies=[...fieldObjects.values()].filter(o=>o.type==='body')
   let data=bodies.map(saveBody)
   bodies.forEach(o=>discardObject(o,true))
   let copies=data.map(restoreBody)
   let peak=copies[2].shell[0].p.y,jitter=max(...copies.map((o,i)=>o.shell[0].p.distanceTo(bodies[i].shell[0].p)))
   discardObject(copies[0]);discardObject(copies[1])
   for(let j=0;j<110;j++)stepCarry(.02)
   return {jitter,fall:peak-copies[2].shell[0].p.y}
  })()`)
  console.log(restored)
  assert.ok(first.heights[2]>first.heights[0]+.4&&first.clearances.every(v=>v>-.001))
  assert.ok(restored.jitter<.003&&restored.fall>.34)
  const view=await inspect(`(()=>{
   place(player,-16.87,8.33)
   yaw=0;pitch=-.421;updatePlayer(.016)
   camera.position.set(-16.87,3.12,8.33);camera.rotation.set(pitch,yaw,0,'YXZ')
   stock.can=4;beginPlacement('can')
   if(!placement)throw Error('no preview')
   for(let i=0;i<22;i++)hands(.016)
   let a=placement
   return {valid:a.valid,point:a.point,templates:[...placementModels].map(([k,m])=>[k,m.size.toArray().map(n=>+n.toFixed(2))])}
  })()`)
  console.log(JSON.stringify(view))
  if(process.env.STACK_SHOTS)await snap('table')
  const result=await inspect(`(()=>{
   placementInput('Mouse0',false)
   let start=heldKit.position.clone()
   for(let i=0;i<14;i++){stepPlacement(1/30);hands(1/30)}
   let distance=start.distanceTo(heldKit.position)
   stepPlacement(1/30);hands(1/30)
   let target=placement.point.clone().project(camera)
   let grip=kitGrip.localToWorld(placementModels.get('can').template.children[0].position.clone().negate()).project(handCam)
   let alignment=hypot(target.x-grip.x,target.y-grip.y)
   for(let i=0;i<15;i++){stepPlacement(1/30);hands(1/30)}
   let records=saveWorldExtras(),item=records.items[0],after=stock.can
   if(!item)throw Error('no table item')
   let o=fieldObjects.get(item.id)
   discardObject(o);restoreWorldExtras(records);fieldPrompt()
   let focus=fieldFocus?.type
   fieldAction();let pickup=stock.can
   place(player,-18.99,7.30)
   camera.position.set(-18.99,3.1,7.30);camera.lookAt(-20.34,2.9065,7.30)
   beginPlacement('can')
   let shelfSites=[]
   for(let z of [7.435,6.43,7.35,6.55])for(let y of [2.9065,2.4615,2.0165,3.3515])for(let x of [-20.24,-20.32,-20.43]){
    camera.position.set(-18.99,y+.26,z);camera.lookAt(x,y,z)
    previewPlacement()
    if(placement.valid)shelfSites.push({x,y,z,p:placement.point})
   }
   let t=shelfSites[0]
   if(t){camera.position.set(-18.99,t.y+.26,t.z);camera.lookAt(t.x,t.y,t.z);previewPlacement()}
   let shelf=placement.valid,shelfPoint=placement.point
   let shelfRetrieval=false;if(shelf){placementInput('Mouse0',false);for(let i=0;i<31;i++)stepPlacement(.033);fieldPrompt();shelfRetrieval=fieldFocus?.type==='stored';fieldAction()}else placementInput('Mouse2',false)
   camera.position.set(-17,3.12,10.5);camera.lookAt(-17,1.56,9.25)
   beginPlacement('can');let floor=placement.valid,floorPoint=placement.point
   camera.lookAt(-17,3.18,8.5);previewPlacement()
   let blocked=!placement.valid
   clearPlacement()
   return {distance,alignment,after,pickup,shelf,sites:shelfSites.length,shelfRetrieval,shelfPoint,floor,floorPoint,focus,blocked}
  })()`)
  console.log(result)

  assert.ok(view.templates.every(([k,v])=>v.every(n=>n>.001&&n<1)))
  assert.ok(view.valid&&result.shelf&&result.shelfRetrieval&&result.floor&&result.blocked&&result.focus==='stored'&&result.distance>.21&&result.alignment<.08&&result.after===3&&result.pickup===4)
  const network=await inspect(`(()=>{
   let original=basin,wire=basinLink,sent=[]
   let source=[...fieldObjects.values()].find(o=>o.type==='body')
   let actor=basinPeer;place(actor,-17,10.5)
   actor.hp=100;actor.partner=true
   basin={host:true,duo:true,ready:true,clock:20}
   basinLink={send:m=>sent.push(JSON.parse(JSON.stringify(m)))}
   let point=new V(-17,1.582,9.25)
   authorizeField({op:'store',kind:'can',x:point.x,y:point.y,z:point.z,angle:0},2)
   let item=sent.shift()
   if(item.op!=='store')throw Error('host store '+JSON.stringify(item))
   discardObject(fieldObjects.get(item.id))
   basin={guest:true,duo:true,ready:true,clock:20}
   let n=stock.can
   handleField(item);handleField(item)
   let consumed=n-stock.can
   basin={host:true,duo:true,ready:true,clock:20}
   applyField({op:'lift',side:1,id:source.id});hands(.02)
   let packet=saveWorldExtras()
   syncWorldExtras()
   releaseLoad(source);discardObject(source,true);discardObject(fieldObjects.get(item.id))
   basin={guest:true,duo:true,ready:true,clock:20}
   for(let m of sent)handleField(m)
   let recovered=fieldObjects.get(source.id)?.owner===1&&fieldObjects.get(item.id)?.kind==='can'
   let size=max(...sent.map(m=>JSON.stringify(m).length))
   let benefit=stock.can===n-1
   basin=original;basinLink=wire
   return {consumed,benefit,recovered,size,carried:packet.poses.some(p=>p.owner===1)}
  })()`)
  console.log(network)
  assert.ok(network.recovered&&network.consumed===1&&network.benefit&&network.carried&&network.size<32000)
  require('fs').writeFileSync('Checks/stack-placement.json',JSON.stringify({first,restored,view,result,network},null,2))
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,650));process.exitCode=1})

