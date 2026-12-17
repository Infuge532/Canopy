// node build.cjs --out=Checks/costume.html --qa && node costume-qa.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 let report={ok:false,errors:[]}
 try{
 let page=await browser.newPage({viewport:{width:1216,height:760}})
 page.on('pageerror',e=>{console.log(e.message);report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text().slice(0,630));console.error(report.errors.at(-1))}})
 await page.goto(require('url').pathToFileURL(process.cwd()+'/'+(process.argv[2]||'Checks/costume.html')).href,{timeout:90000})
 await page.waitForFunction(()=>document.getElementById('load').hidden||document.getElementById('load').textContent.includes('Could not load'),null,{timeout:75000})
 assert.deepEqual(report.errors,[])
 const qa=code=>page.evaluate(s=>window.inspectWorld(s),code)
 const snap=async label=>{
  await qa('openForest();treeDetail();updateGrowth();campusLighting();draw()')
  await page.screenshot({path:'Checks/costume-'+label+'.jpg',quality:92})
 }
 await qa(`$('lobby').style.display='none';$('menu').hidden=$('hud').hidden=true;patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=false;keys.clear();yaw=0;pitch=-.11;place(player,-8.56,13.12);updatePlayer(.016)`)
 report.rest=await qa(`(()=>{
  let a=actors[1],s,objects={},depth=[]
  let r=n=>Math.round(n*1000)
  a.skin.traverse(o=>{if(!o.isSkinnedMesh)return
   s=o.skeleton
   let p=o.geometry.attributes.position,b=new T.Box3().setFromBufferAttribute(p)
   objects[o.name]=[p.count,b.min.toArray().map(r),b.max.toArray().map(r)]
   for(let i=0;i<p.count;i++){
    let x=r(p.getX(i)),y=r(p.getY(i)),z=r(p.getZ(i))
    if(y<500||y>1800||abs(x)>350)continue
    let j=Math.round(y/50),k=Math.round(abs(x)/50)
    let band=depth[j]??=[]
    let cells=band[k]??=[]
    cells.push(z)
   }
  })
  let bounds=depth.map((b,j)=>b&&[j*50,...b.map(v=>v?[min(...v),max(...v)]:null)])
  let joints=Object.fromEntries(s.bones.map((b,i)=>[b.name.slice(9),new V().setFromMatrixPosition(s.boneInverses[i].clone().invert()).toArray().map(r)]).filter(([n])=>!n.match(/Hand.+|Toe|_End/)))
  return {objects,bounds,joints}
 })()`)
 fs.writeFileSync('Checks/costume-rest.json',JSON.stringify(report.rest))
 await qa(`(()=>{player.root.visible=false;for(let i=1;i<=2;i++){
  let a=actors[i];place(a,-8.56+(i-1.5)*.84,11.86);a.root.rotation.y=i===1?Math.PI+.32:-.27
  for(let j=0;j<26;j++)animateActor(a,1/60,0)
  a.prop.visible=false
 }
 camera.position.set(-8.56,2.21,13.58);camera.rotation.set(-.086,0,0,'YXZ')
 })()`)
 await snap('standing')
 report.stance=await qa(`(()=>{
  let a=actors[1],skeleton=a.webbing.skeleton
  return ['Hips','LeftUpLeg','LeftLeg','LeftFoot','RightFoot','RightLeg','Spine2','Head'].map(n=>{
   let b=a.skin.getObjectByName('mixamorig'+n)
   return [n,...a.root.worldToLocal(b.getWorldPosition(new V())).toArray().map(x=>Math.round(x*1000))]
  })
 })()`)
 console.log(report.stance)
 report.lift=await qa(`(()=>{
  let a=actors[1];actors[2].root.visible=false
  player.root.visible=true;overlay.visible=true;yaw=0;pitch=-.11;place(player,-8.56,13.12);updatePlayer(.016)
  place(a,-8.56,11.91);a.closeContact=true;startFall(a,null)
  for(let i=0;i<201;i++)poseFall(a,.02)
  keepFallen(a)
  let o=[...fieldObjects.values()].find(o=>o.type==='body')
  let web=o.root.getObjectByName('PatrolWebbing')
  if(!web||web.skeleton!==o.skeleton||web.skeleton===a.webbing.skeleton)throw Error('Detached webbing')
  requestField('lift',o)
  for(let i=0;i<88;i++)hands(1/60)
  let v=new V()
  for(let i=0;i<web.geometry.attributes.position.count;i+=9){
   web.getVertexPosition(i,v)
   if(!v.toArray().every(Number.isFinite))throw Error('Invalid garment')
  }
  return {wornPieces:suitParts.parts,sharedSkeleton:web.skeleton===o.skeleton,lifted:o.root.parent===loadHands}
 })()`)
 console.log(report.lift)
 assert.ok(report.lift.lifted)
 await snap('held')
 report.drop=await qa(`(()=>{
  let o=carrying
  player.vel.set(-2.3,0,-.4)
  for(let i=0;i<65;i++){player.root.rotation.y+=.028;hands(1/60)}
  player.vel.set(0,0,0)
  player.root.rotation.y=yaw;pitch=-.77;updatePlayer(.016)
  requestField('drop',o);hands(.016)
  let d=carrySettling.get(o)
  if(!d||o.root.parent!==scene||o.owner)throw Error('release')
  for(let i=0;i<128;i++){stepCarry(1/60);moveDrape(o,1/60)}
  let p=o.root.position.clone(),wind=o.fabric.value.x
  for(let i=0;i<100;i++){leavesTime.value+=.02;stepCarry(.02);moveDrape(o,.02)}
  let gaps=d.proxy.fall.body.map(n=>n.p.y-solidY(n.p.x,n.p.z)-n.r)
  let gear=o.root.getObjectByName('PatrolWebbing')
  return {contact:d.contact,rest:!carrySettling.has(o),drift:p.distanceTo(o.root.position),floor:min(...gaps),sharedSkeleton:gear.skeleton===o.skeleton}
 })()`)
 console.log(report.drop)
 assert.ok(report.drop.contact&&report.drop.rest&&!report.drop.drift&&report.drop.sharedSkeleton&&report.drop.floor>-.06)
 await snap('setdown')
 assert.deepEqual(report.errors,[])
 report.ok=true
 }finally{
 fs.writeFileSync('Checks/costume.json',JSON.stringify(report,null,2));await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
