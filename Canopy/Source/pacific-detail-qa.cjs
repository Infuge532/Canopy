// node build.cjs --qa --out=Checks/Detail02.html && node pacific-detail-qa.cjs
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
require('./mission-qa.cjs')(async ({p,q})=>{
 const out=path.resolve(__dirname,'../../evidence/2/detail')
 fs.mkdirSync(out,{recursive:true})
 let data=await q(`(()=>{
  state='paused';refreshWorld=false;overlay.visible=false;player.root.visible=false
  for(let id of ['lobby','theatre','menu','hud'])$(id).hidden=true
  const before=compound.length
  TheatreWorld.enable(true)
  const root=TheatreWorld.root.getObjectByName('Pacific interiors and earthworks')
  let meshes=0,finite=true
  root.traverse(o=>{if(o.isInstancedMesh){meshes++;finite=finite&&o.instanceMatrix.array.every(Number.isFinite)}})
  const samples=[]
  for(let d of ditches)for(let sign of [-1,1]){
   let ok=true
   for(let n=0;n<=35;n++){
    let z=sign*(3.7+.1*n),x=cutX(d,z),h=trenchFloor(z)+.096
    let [xx,zz]=wallSlide(x,h,z,.241,1.68)
    if(hypot(xx-x,zz-z)>.018)ok=false
   }
   samples.push(ok)
  }
  TheatreWorld.enable(false)
  const returned=compound.length===before&&!root.visible
  TheatreWorld.enable(true)
  refreshWorld=false
  return {samples,returned,meshes,finite,...PacificDetail.stats}
 })()`)
 console.log(data)
 async function view(name,position){
  const visible=await q(`(()=>{
   const [eye,aim]=${position}
   camera.position.copy(eye);camera.lookAt(aim);camera.fov=73;camera.updateProjectionMatrix()
   openForest();treeDetail();updateGrowth();campusLighting();TheatreWorld.frame(1/60);draw()
   return TheatreWorld.root.getObjectByName('Pacific interiors and earthworks').children.filter(o=>o.visible).map(o=>o.name)
  })()`)
  data[name]=visible
  await p.screenshot({path:path.join(out,name+'.jpg'),quality:94})
 }
 await view('quarters','[new V(-17,3.16,10.95),new V(-16.54,2.88,6.8)]')
 await view('ledger','[new V(-17.51,3.19,8.09),new V(-17.33,2.86,6.45)]')
 await view('dugout','[new V(cutX(ditches[0],3.39),2.263,3.39),new V(cutX(ditches[0],5.5),1.94,5.5)]')
 await view('crossing','[new V(cutX(ditches[1],-5.5)-3.6,4.72,-5.5),new V(cutX(ditches[1],-5.5),3.18,-5.5)]')
 await view('home','[new V(-152,villages[0].h+1.49,88.6),new V(-151,villages[0].h+1.31,84.54)]')
 fs.writeFileSync(path.join(out,'detail.json'),JSON.stringify(data,null,2))
 assert.ok(data.returned&&data.finite&&data.rooms===58&&data.crossings===4&&data.samples.every(Boolean))
},{build:'Detail02',viewport:{width:1120,height:675}}).catch(e=>{console.error(e);process.exitCode=1})
