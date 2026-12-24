// 2.35: what keeps the frame rate steady. Hidden things are left alone, small
// flying bits are drawn together and used again, far soldiers are drawn with
// fewer triangles, and the picture gives up a little sharpness before it
// gives up smoothness.

// ---------- where everything is
// The scene holds some 13,000 objects and shows about 2,000. three.js works
// out the place of every one, for every picture. A hidden branch is now visited
// every sixteenth time, so nothing in it is ever far out of date, and it is
// always worked out in full in the picture it comes back in.
{
 let turn=0
 const visit=(o,force)=>{
  if(o.matrixAutoUpdate)o.updateMatrix()
  if(o.matrixWorldNeedsUpdate||force){
   if(o.matrixWorldAutoUpdate){if(o.parent===null)o.matrixWorld.copy(o.matrix);else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)}
   o.matrixWorldNeedsUpdate=false;force=true
  }
  const l=o.children
  for(let i=0,n=l.length;i<n;i++){
   const c=l[i]
   // Bones are read by whatever wears them, wherever that is.
   if(!c.visible&&!c.isBone&&(turn+c.id&15)){if(force)c.matrixWorldNeedsUpdate=true;continue}
   // Anything with an update of its own (skinned meshes, cameras, lights) keeps it.
   if(c.updateMatrixWorld===T.Object3D.prototype.updateMatrixWorld)visit(c,force);else c.updateMatrixWorld(force)
  }
 }
 for(const s of [scene,overlay])s.updateMatrixWorld=function(force){
  if(force)return T.Scene.prototype.updateMatrixWorld.call(this,true)
  turn++;visit(this,false)
 }
}

// ---------- small bits in the air: drops, puffs, tracers
// Each kind is one instanced mesh, so a splash is one draw call, not thirty.
// A bit is a plain Object3D that is never in the scene and is used again.
const Bits=(()=>{
 const kinds=[],MOST=256
 function kind(geo,mat,order=0){
  let k=kinds.find(k=>k.geo===geo&&k.mat===mat)
  if(!k){
   const m=new T.InstancedMesh(geo,mat,MOST);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.visible=false;m.frustumCulled=false;m.renderOrder=order;m.raycast=()=>{}
   scene.add(m);kinds.push(k={geo,mat,m,live:[],spare:[]})
  }
  return k
 }
 function take(geo,mat,order){
  const k=kind(geo,mat,order)
  // Full: the oldest makes room, long before anyone could count them.
  if(k.live.length>=MOST){const o=k.live.shift();o.bit=null;}
  const o=k.spare.pop()||new T.Object3D();o.bit=k;o.position.set(0,0,0);o.quaternion.identity();o.scale.setScalar(1);k.live.push(o);return o
 }
 // True if it was one of ours.
 function give(o){
  if(o.bit===undefined)return false
  const k=o.bit;if(k){const i=k.live.indexOf(o);if(i>=0){k.live[i]=k.live[k.live.length-1];k.live.pop();k.spare.push(o)}o.bit=null}
  return true
 }
 function draw(){
  for(const {m,live} of kinds){
   const n=live.length;if(!n&&!m.visible)continue
   for(let i=0;i<n;i++){live[i].updateMatrix();m.setMatrixAt(i,live[i].matrix)}
   m.count=n;m.visible=n>0
   if(n){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n*16);m.instanceMatrix.needsUpdate=true}
  }
 }
 // Shaders built while loading, not at the first splash.
 return {take,give,draw,kind,kinds}
})()
// Takes one flying thing out of the air, pooled or not.
function retireBit(o){if(!Bits.give(o))scene.remove(o)}

// ---------- soldiers far away
// The same swap the plants use for reflections: the coarse mesh is only in
// place while the picture is drawn, so hits, wounds and costumes never see it.
const FarBodies=(()=>{
 const made=new WeakMap(),swapped=[],HEAVY=9000,CELL=.017
 let busy=false
 function coarse(g){
  let c=made.get(g)
  if(c)return c.index===g.index?c.lo:null
  if(busy||!g.index||!Offload.threaded)return null
  const p=g.attributes.position,n=g.index.count
  if(!p||n<HEAVY*3||p.isInterleavedBufferAttribute)return null
  busy=true;made.set(g,c={index:g.index,lo:null})
  Offload.ask('thin',{p:p.array.slice(0,p.count*3),index:Uint32Array.from(g.index.array.subarray(0,n)),cell:CELL,groups:g.groups.length?g.groups.map(k=>[k.start,k.count,k.materialIndex]):[[0,n,0]]},r=>{
   busy=false
   if(r.index.length>n*.75)return // hardly lighter: not worth the swap
   const lo=new T.BufferGeometry();lo.attributes=g.attributes;lo.morphAttributes=g.morphAttributes;lo.morphTargetsRelative=g.morphTargetsRelative
   lo.boundingSphere=g.boundingSphere;lo.boundingBox=g.boundingBox;lo.setIndex(new T.BufferAttribute(r.index,1))
   if(g.groups.length)for(const [s,k,m] of r.groups)lo.addGroup(s,k,m)
   c.lo=lo
  })
  return null
 }
 const at=new V()
 function swap(){
  // By size on screen, so a zoomed lens keeps the full figure for longer.
  const near=[10,15,24][prefs.detail]*Math.tan(80*PI/360)/Math.tan(camera.fov*PI/360)
  const each=a=>{
   const m=a?.webbing;if(!m?.isSkinnedMesh||!a.root.visible||!m.visible)return
   if(at.copy(a.root.position).distanceToSquared(camera.position)<near*near)return
   const lo=coarse(m.geometry);if(lo){swapped.push(m,m.geometry);m.geometry=lo}
  }
  for(const a of actors)if(a!==player)each(a)
 }
 function back(){for(let i=0;i<swapped.length;i+=2)swapped[i].geometry=swapped[i+1];swapped.length=0}
 return {swap,back,coarse,made}
})()

// ---------- plants and stones drawn together
// Plants are kept in small patches, so each can be near, far or out of sight by
// itself. Most hold one to three plants, and each was a draw call. While the
// main picture is drawn, the small patches in view that share a shape and a
// material are drawn as one; everything else still sees the patches.
const Gather=(()=>{
 const FEW=12,groups=new Map(),hidden=[],box=new T.Frustum(),view=new T.Matrix4()
 let turn=0,calls=0
 function add(m){
  // Near and far versions can share corners and differ in triangles alone.
  const shape=m.geometry.index||m.geometry.attributes
  let byMat=groups.get(shape);if(!byMat)groups.set(shape,byMat=new Map())
  let g=byMat.get(m.material);if(!g)byMat.set(m.material,g={list:[],was:[],turn:0,m:null})
  if(g.turn!==turn){g.turn=turn;g.list.length=0}
  g.list.push(m)
 }
 function fill(g){
  const list=g.list,was=g.was;let n=0,same=was.length===list.length*3
  for(let i=0;i<list.length;i++){
   const m=list[i],a=m.instanceMatrix.version,b=m.instanceColor?m.instanceColor.version:-1;n+=m.count
   if(was[i*3]!==m||was[i*3+1]!==a||was[i*3+2]!==b){same=false;was[i*3]=m;was[i*3+1]=a;was[i*3+2]=b}
  }
  was.length=list.length*3
  if(same&&g.m){g.m.visible=true;return}
  if(!g.m||g.m.instanceMatrix.count<n){
   if(g.m){scene.remove(g.m);dropShape(g.m.geometry);g.m.dispose()}
   const from=list[0],m=g.m=new T.InstancedMesh(ownShape(from.geometry),from.material,Math.ceil(n*1.5)+8)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   if(from.instanceColor){m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3);m.instanceColor.setUsage(T.DynamicDrawUsage)}
   m.receiveShadow=from.receiveShadow;m.castShadow=false;m.frustumCulled=false;m.matrixAutoUpdate=false;m.raycast=()=>{};scene.add(m)
  }
  const m=g.m;let k=0
  for(const o of list){
   m.instanceMatrix.array.set(o.instanceMatrix.array.subarray(0,o.count*16),k*16)
   if(m.instanceColor)m.instanceColor.array.set(o.instanceColor.array.subarray(0,o.count*3),k*3)
   k+=o.count
  }
  m.count=n;m.visible=true
  for(const [a,w] of [[m.instanceMatrix,16],[m.instanceColor,3]])if(a){a.clearUpdateRanges();a.addUpdateRange(0,n*w);a.needsUpdate=true}
 }
 function swap(){
  // Shadows are drawn inside the same call and need every patch, in view or not.
  if(renderer.shadowMap.needsUpdate||renderer.shadowMap.autoUpdate)return
  turn++;calls=0
  box.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const list of [nearScans,habitatLOD])for(let i=0;i<list.length;i++){
   const m=list[i].m
   if(!m.visible||!m.isInstancedMesh||m.count>FEW||!m.count||m.parent!==scene||m.children.length||Array.isArray(m.material)||!box.intersectsObject(m))continue
   add(m)
  }
  for(const byMat of groups.values())for(const g of byMat.values()){
   if(g.turn!==turn||g.list.length<2)continue
   fill(g);calls+=g.list.length-1
   for(const m of g.list){m.visible=false;hidden.push(m)}
  }
 }
 function back(){
  for(const m of hidden)m.visible=true
  hidden.length=0
  for(const byMat of groups.values())for(const g of byMat.values())if(g.m)g.m.visible=false
 }
 return {swap,back,get saved(){return calls}}
})()

// ---------- sharpness that follows the load
// When the graphics card is what holds a frame up, draw fewer pixels; when it
// has kept up for a while, try more again. If the script is what is slow,
// fewer pixels would not help, so nothing changes.
const Sharp=(()=>{
 const steps=[1,.9,.8,.7,.6],gaps=[],works=[];let at=0,last=0,good=0,patience=6,raised=-1e9
 const median=l=>l.slice().sort((a,b)=>a-b)[l.length>>1]
 function set(n){at=n;gaps.length=works.length=0;fitRender()}
 function frame(ms,work){
  const gap=ms-last;last=ms
  if(!prefs.autoScale||state!=='play'||document.hidden){gaps.length=works.length=0;if(!prefs.autoScale&&at)set(0);return}
  if(gap>250)return // came back from somewhere else
  gaps.push(gap);works.push(work)
  if(gaps.length<40)return
  const g=median(gaps),w=median(works),goal=1000/(prefs.cap||60);gaps.length=works.length=0
  if(g>goal*1.22&&w<g*.7){
   good=0;if(at<steps.length-1){if(ms-raised<8000)patience=min(120,patience*2);set(at+1)}
  }else if(at&&g<goal*1.08){good+=40*g/1000;if(good>patience){good=0;raised=ms;set(at-1)}}
  else good=0
 }
 return {frame,get scale(){return steps[at]},_set:set}
})()

// ---------- shaders, before they are needed
// A shader is built the first time something wearing it is seen, which froze
// the picture mid-fight. From the start of a round, whatever is there but not
// yet in view gets its shader built in small batches, each waiting for the last:
// a hundred at once would hold up the ones the picture needs now. It has to be
// for the buffer the game draws into; shaders for the screen are different ones.
const Warm=(()=>{
 let list=[],batch=[]
 const traits=(o,g=o.geometry)=>{const a=g?.attributes||{};return [+!!o.isSkinnedMesh,+!!o.isInstancedMesh,+!!o.instanceColor,+!!o.receiveShadow,o.type,+!!a.uv,+!!a.uv1,+!!a.color,+!!a.tangent,Object.entries(g?.morphAttributes||{}).map(([k,l])=>k+l.length).join('')].join('')}
 function begin(){
  list=[];batch=[]
  // The hands are lit by their own lights, so what is in both needs a shader for each.
  for(const [s,cam,seen] of [[scene,camera,new Set()],[overlay,handCam,new Set()]])s.traverse(o=>{
   if(!o.material||!o.geometry)return
   const k=[o.geometry,o.userData.hi,o.userData.lo].filter(g=>g?.isBufferGeometry).map(g=>traits(o,g)).join('|');let fresh=false
   for(const m of [].concat(o.material)){const id=m.uuid+k;if(!seen.has(id)){seen.add(id);fresh=true}}
   if(fresh)list.push([o,s,cam])
  })
  list.reverse()
 }
 // A shadow is drawn with a plain material three.js makes itself. One of the same
 // kind, kept here, keeps its shader too.
 const depths=new Map(),dark=new T.Scene(),turned={[T.FrontSide]:T.BackSide,[T.BackSide]:T.FrontSide,[T.DoubleSide]:T.DoubleSide}
 function shadow(o,m,cam){
  const k=[traits(o),m.side,m.shadowSide,m.map?.channel,m.alphaMap?.channel,m.alphaTest>0].join()
  if(depths.has(k))return
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:m.shadowSide??turned[m.side],map:m.map||null,alphaMap:m.alphaMap||null,alphaTest:m.alphaTest})
  depths.set(k,d);const was=o.material;o.material=d;try{renderer.compile(o,cam,dark)}finally{o.material=was}
  batch.push(d)
 }
 // Clear two-sided things are drawn back first, then front, with a shader each.
 const built=m=>{const l=renderer.properties.get(m).programs;if(l)for(const p of l.values())if(!p.isReady())return false;return true}
 // compile() looks through everything below what it is given, so give it a stand-in.
 function one([o,s,cam]){
  if(!o.parent)return
  // Near and far shapes can carry different corners, which is another shader.
  const kids=o.children,now=o.geometry;o.children=[]
  try{for(const g of new Set([now,o.userData.hi,o.userData.lo]))if(g?.isBufferGeometry){o.geometry=g;renderer.compile(o,cam,s);if(o.castShadow&&!o.customDepthMaterial)for(const m of [].concat(o.material))shadow(o,m,cam)}}finally{o.children=kids;o.geometry=now}
  batch.push(...[].concat(o.material))
 }
 function step(budget=2){
  if(!list.length&&!batch.length)return
  if(batch.length&&!batch.every(built))return
  // Ask for what is in each one now: the answer waits for the graphics card.
  for(const m of batch)for(const p of renderer.properties.get(m).programs?.values()||[]){p.getUniforms();p.getAttributes()}
  batch=[];const end=performance.now()+budget,old=renderer.getRenderTarget()
  renderer.setRenderTarget(film)
  try{for(let i=0;i<24&&list.length&&performance.now()<end;i++)one(list.pop())}finally{renderer.setRenderTarget(old)}
 }
 return {begin,step,get left(){return list.length}}
})()
