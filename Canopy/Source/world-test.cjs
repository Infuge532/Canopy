const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1184,height:668}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,400))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,290));console.log(m.text().slice(0,850))}})
await p.goto(require('url').pathToFileURL(process.cwd()+'/'+(process.argv[2]||'Checks/world.html')).href,{timeout:80000})
await p.waitForSelector('#load',{state:'hidden',timeout:65000})
let inspect=s=>p.evaluate(q=>window.inspectWorld(q),s)
let stats=await inspect(`(()=>{
let row=[],trees=[...woods.values()].filter(t=>!t.tile&&t.parts.some(p=>p.trunk)&&t.position.length()<21)
let solidsBefore=solids.length
for(let tree of trees.slice(0,12)){
 let {x,z}=tree.position
 for(let count of [1,2,3]){
   let op={op:'chop',id:tree.id,x:x+1.9,z,side:1,at:fieldTime(),count}
   applyField(op);applyField(op)
   if(count===1&&barkMarks.has(tree.id))row.push('notch')
 }
 let f=timberFX.get(tree.id)
 if(!f)throw Error('missing timber')
 for(let i=0;i<115;i++)tickTimber(.03)
 row.push([tree.fall,f.blocks.length,tree.parts.every(p=>p.pose.elements.every(Number.isFinite)&&p.pose.elements[13]>-50),f.blocks.every(b=>b.top>=solidY(b.x,b.z))])
}
let settled=timberFX.size
resetField()
let restored=solids.length===solidsBefore&&trees.every(t=>!t.fall&&t.parts.every(p=>p.pose===null||p.pose===undefined))
let oldBasin=basin,oldPeer=basinPeer
basin={host:true}
basinPeer={hp:100,root:{position:new V(221,0,169)}}
openForest()
let tile=regions.get('8,6'),id=[...tile.ids][0],tree=woods.get(id),{x,z}=tree.position
if(tile.root.visible)throw Error('Peer-only cell rendered')
basin=oldBasin;basinPeer=oldPeer
applyField({op:'chop',id,x:x+1,z,side:1,at:fieldTime(),count:3})
for(let i=0;i<115;i++)tickTimber(.03)
let before=tree.parts[0].pose.clone()
lastCell='';openForest()
let unloaded=!woods.has(id)&&!timberFX.has(id)
makeRegion(8,6)
let reloaded=woods.get(id)
let persisted=!!reloaded?.fall&&reloaded.parts[0].pose.equals(before)&&timberFX.has(id)
resetField()
return {row,settled,restored,unloaded,persisted}})()`)
console.log(stats)
assert.equal(stats.settled,12)
assert.equal(stats.row.filter(r=>r==='notch').length,12)
for(let row of stats.row.filter(Array.isArray)){assert.equal(row[0],1);assert.equal(row[2],true);assert.equal(row[3],true)}
assert.ok(stats.restored&&stats.unloaded&&stats.persisted)
await inspect(`$('lobby').style.display='none';patrols=false;state='play';$('hud').hidden=true;$('menu').hidden=true;resetRound();place(player,-9.56,14.99);yaw=0;pitch=-.75;updatePlayer(.01);hideHUD=true;$('hud').hidden=true`)
if(process.env.CANOPY_PROFILE){
let profile=await inspect(`(()=>{
 let summary=[],tags=new Map(),fx=[]
 for(let [key,list] of Object.entries(scanGeo))for(let [n,g] of list.entries()){
  tags.set(g,key+'#'+n);if(g.coarse)tags.set(g.coarse,key+'#'+n+'L')
 }
 for(let [x,z] of [[-9.56,14.99],[128,104]]){
 place(player,x,z);yaw=0;pitch=-.2;updatePlayer(.01)
 for(let detail of [0,1,2]){
 prefs.detail=detail;lastCell=''
 for(let n=0;n<15;n++)openForest()
 updateGrowth();treeDetail()
 for(let t of woods.values())if(t.tile){
  for(let part of t.parts)if(part.index>=0){
   let m=new T.Matrix4()
   part.mesh.getMatrixAt(part.index,m)
   let src=part.pose||part.matrix
   if(!part.mesh.visible||part.index>=part.mesh.count||m.elements.some((v,i)=>Math.abs(v-src.elements[i])>.0001))throw Error('Lost tree instance '+t.id)
  }
 }
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
 let f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 let total=0,frag={}
 scene.traverseVisible(m=>{
 if(!m.isMesh||m.frustumCulled&&!f.intersectsObject(m))return
 let g=m.geometry,n=(g.index?.count??g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)
 total+=n
 let tag=(tags.get(g)||m.userData.floor||m.userData.kind||(grassPatches.find(t=>t.obj===m)?'grass':g.type))
 frag[tag]=(frag[tag]||0)+n
 })
 summary.push({x,detail,total,dominant:Object.entries(frag).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([k,v])=>k+'='+Math.round(v/1e3)).join(' ')})
 }
 }
 prefs.detail=profiles.eco.detail;lastCell='';place(player,-9.56,14.99);openForest()
 return summary
})()`)
console.table(profile)
}
let fires=await inspect(`(()=>{
 prefs.cinematic=true;pitch=-.75;updatePlayer(.01);stepField(.016)
 let rings=[...fieldObjects.values()].filter(o=>o.type==='fire')
 if(!rings.every(f=>f.ash&&f.flames&&f.ring&&f.flames.scale.y>.8))throw Error('Missing campfire rig')
 if(!(fireFlux.value>0&&fireLight.intensity===fireFlux.value))throw Error('Missing fire illumination')
 return rings.length
})()`)
console.log(fires+' campfires verified')
await p.waitForTimeout(675)
await p.screenshot({path:'Checks/world-day.jpg',quality:88})
await inspect('setBasinLight(.76)')
await p.waitForTimeout(540)
await p.screenshot({path:'Checks/world-night.jpg',quality:88})
assert.deepEqual(errors,[])
console.log('World checks passed')
}finally{await browser.close()}
})()
