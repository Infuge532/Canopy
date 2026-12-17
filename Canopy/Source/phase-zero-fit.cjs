// Refit 5 BVHs on the animated in-game patrol mesh. 1/240 s per test pose.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:880,height:570}})
  p.on('pageerror',e=>console.log(e.message))
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/Field0.html').href,{timeout:160000})
  await p.waitForSelector('#load',{state:'hidden',timeout:130000})
  await p.evaluate(()=>{window.THREE=window.inspectWorld('T')})
  await p.addScriptTag({path:'../../tools/animation/node_modules/three-mesh-bvh/build/index.umd.cjs'})
  const output=await p.evaluate(()=>window.inspectWorld(`(()=>{
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true;patrols=false;resetRound();state='paused'
   const a=actors[1],m=a.webbing,g=m.geometry,mat=new T.Matrix4(),v=new V()
   place(a,-8.56,11.86);a.root.rotation.y=0;a.prop.visible=false
   const groups={head:[0,1,6,7],hands:[9],elbows:[10],legs:[8,2],kit:[14]}
   const pairs=['hands-head','hands-kit','elbows-head','elbows-legs','legs-head','elbows-kit','hands-legs']
   const areas={}
   for(const [name,ids] of Object.entries(groups)){
    const src=new Map(),idx=[],geom=new T.BufferGeometry()
    for(const id of ids){
     const chunk=g.groups.find(group=>group.materialIndex===id)
     for(let i=chunk.start;i<chunk.start+chunk.count;i++){
      const k=g.index.getX(i)
      if(!src.has(k))src.set(k,src.size)
      idx.push(src.get(k))
     }
    }
    const xyz=new T.BufferAttribute(new Float32Array(src.size*3),3)
    geom.setAttribute('position',xyz);geom.setIndex(idx)
    areas[name]={xyz,geom,vertices:[...src.keys()]}
   }
   const res={samples:0,clips:{},step:1/240,pairs,triangles:Object.fromEntries(Object.entries(areas).map(([k,h])=>[k,h.geom.index.count/3]))}
   for(const [name,take] of Object.entries(a.actions)){
    for(const track of Object.values(a.actions))track.weight=track===take?1:0
    a.target=name==='aim_idle'?player:null
    const frames=Math.ceil(take.getClip().duration/res.step)
    take.time=0;take.timeScale=1
    const hits={}
    for(let i=0;i<frames;i++){
     for(let [b,q,pos] of a.basePose){b.quaternion.copy(q);b.position.copy(pos)}
     a.mixer.update(res.step)
     for(let [b,q,pos] of a.basePose){q.copy(b.quaternion);pos.copy(b.position)}
     now+=res.step;pose(a,res.step);a.root.updateMatrixWorld(true)
     for(const h of Object.values(areas)){
      const {xyz,geom,vertices}=h
      for(let j=0;j<vertices.length;j++){m.getVertexPosition(vertices[j],v);xyz.setXYZ(j,v.x,v.y,v.z)}
      if(!geom.boundsTree)geom.boundsTree=new MeshBVHLib.MeshBVH(geom,{setBoundingBox:false})
      else geom.boundsTree.refit()
     }
     for(const pair of pairs){
      const [x,y]=pair.split('-')
      const r=areas[x].geom.boundsTree.bvhcast(areas[y].geom.boundsTree,mat,{intersectsTriangles:(l,r)=>l.intersectsTriangle(r)})
      if(r){const hit=hits[pair]??={first:i,count:0};hit.count++}
     }
     res.samples++
    }
    res.clips[name]={frames,hits}
   }
   return res
  })()`))
  console.log(JSON.stringify(output))
  fs.writeFileSync('../../evidence/motion/surfaces.json',JSON.stringify(output,null,2))
  assert.equal(output.samples,3268)
  for(const action of Object.values(output.clips))assert.deepEqual(action.hits,{})
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1})
