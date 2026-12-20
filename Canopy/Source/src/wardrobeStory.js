// Wardrobe.blend is authored in the shared suit bind space, headwear in portrait space.
const WardrobeStory=(()=>{
 let kit,loading,flapClip
 const instances=new WeakMap(), materials=new Map(),hidden=new T.MeshStandardMaterial({visible:false})
 async function prepare(){
  if(!loading)loading=glb('wardrobe').then(asset=>{
   kit=asset.scene;flapClip=asset.animations.find(c=>c.name==='FlapCloth')
   if(!flapClip||!kit.getObjectByName('M1'))throw Error('Invalid period wardrobe')
  })
  return loading
 }
 function reset(a){
  const w=instances.get(a)
  if(!w)return
  for(const n of w.nodes)n.removeFromParent()
  for(const [target,key,mat] of w.original)target[key]=mat
  instances.delete(a)
 }
 function dye(source,tint,wear=0){
  const key=source.uuid+'_'+tint+'_'+wear
  if(materials.has(key))return materials.get(key)
  const m=source.clone();m.color.setHex(tint)
  if(wear){
   m.roughness=.94;m.metalness=.01
   m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 fatigueRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfatigueRest=position;')
    s.fragmentShader='varying vec3 fatigueRest;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 weave=vec2(fatigueRest.x+.42*fatigueRest.z,fatigueRest.y+.28*fatigueRest.z);
     float sweat=exp(-52.*pow(abs(fatigueRest.y-1.39),2.))*smoothstep(.05,.14,abs(fatigueRest.x));
     float fleck=sin(weave.x*82.+sin(weave.y*133.))*cos(weave.y*97.+sin(weave.x*39.));
     float mud=1.-smoothstep(.15,.56,fatigueRest.y+.073*fleck);
     float grime=clamp(${wear.toFixed(2)}*(.3+.34*fleck+.32*sin(weave.x*16.-weave.y*22.)+.22*cos(weave.y*51.))+.46*mud,0.,.85);
     float fade=dot(diffuseColor.rgb/max(diffuse,vec3(.001)),vec3(.3,.6,.1));
     diffuseColor.rgb=diffuse*(.57+.48*min(fade*2.65,1.))*(1.-sweat*.24);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.058,.036,.018),grime);
    `)
   }
   m.customProgramCacheKey=()=> 'periodHBT'+wear
  }
  materials.set(key,m)
  return m
 }
 // --- Skin wrap. Garments are authored as rigid shells in the suit's bind
 // space. Bolted to one spine bone they cannot follow the shoulders, hips
 // or knees, so the suit underneath pushed through them in every pose and
 // the two layers shredded into each other. Each garment vertex now takes
 // its bone weights from the nearest suit vertices, so cloth and body bend
 // together on the one shared skeleton: clips, IK, ragdoll and gibs.
 const wraps=new Map(),SKIP=new Set(['Object_97','Object_99','Object_109','Object_111'])
 // Each patrol palette has its own copy of the same suit. Key the fitting
 // by shape and weights so it is worked out once, not once per palette.
 const sigs=new WeakMap()
 function sig(g){
  if(sigs.has(g))return sigs.get(g)
  const P=g.attributes.position,W=g.attributes.skinWeight,n=P.count,step=Math.max(1,n>>6)
  let h=n+':'+g.index.count
  for(let i=0;i<n;i+=step)h+=','+P.getX(i).toFixed(4)+P.getY(i).toFixed(4)+W.getX(i).toFixed(3)
  sigs.set(g,h);return h
 }
 const BODY=new Set(['Object_107','Object_113','Object_115','Object_123'])
 function donor(suit){
  // Body surface only. Head, cap and headset would pull collars to the skull.
  const g=suit.geometry.userData.whole||suit.geometry,id=sig(g)
  let d=wraps.get(id)
  if(d)return d
  const P=g.attributes.position,J=g.attributes.skinIndex,W=g.attributes.skinWeight
  const slots=suit.userData.slots||[]
  // Triangles in a coarse grid, each filed under every cell its box touches.
  const cell=.04,grid=new Map(),key=(x,y,z)=>x+','+y+','+z,tris=[]
  for(const q of g.groups.length?g.groups:[{start:0,count:g.index.count,materialIndex:0}]){
   // The cloth of the suit only: pouches and pads ride on their own bones.
   if(slots.length&&!BODY.has(slots[q.materialIndex]))continue
   for(let j=q.start;j<q.start+q.count;j+=3){
    const t=[g.index.getX(j),g.index.getX(j+1),g.index.getX(j+2)],id=tris.length;tris.push(t)
    const lo=[0,1,2].map(c=>Math.floor(Math.min(...t.map(v=>P.getComponent(v,c)))/cell)),hi=[0,1,2].map(c=>Math.floor(Math.max(...t.map(v=>P.getComponent(v,c)))/cell))
    for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){
     const k=key(x,y,z);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(id)
    }
   }
  }
  d={P,J,W,grid,cell,key,tris,cache:new Map()}
  wraps.set(id,d);return d
 }
 // Closest point on a triangle (Ericson), as barycentric weights.
 const _a=new V(),_b=new V(),_c=new V(),_p=new V(),_t=new T.Triangle(),_q=new V(),_w=new V()
 // Weights at the closest point on the suit, interpolated across that
 // triangle, so a garment vertex moves exactly as the suit beneath it.
 function transfer(d,x,y,z,out,o){
  const {P,J,W,grid,cell,key,tris}=d,cx=Math.floor(x/cell),cy=Math.floor(y/cell),cz=Math.floor(z/cell)
  _p.set(x,y,z)
  let best=1e9,hit=null,bary=null,seen=new Set()
  for(let r=0;r<8;r++){
   for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
    if(Math.max(Math.abs(i),Math.abs(j),Math.abs(k))!==r)continue
    const l=grid.get(key(cx+i,cy+j,cz+k));if(!l)continue
    for(const id of l){
     if(seen.has(id))continue;seen.add(id)
     const t=tris[id]
     _t.set(_a.fromBufferAttribute(P,t[0]),_b.fromBufferAttribute(P,t[1]),_c.fromBufferAttribute(P,t[2]))
     _t.closestPointToPoint(_p,_q);const d2=_q.distanceToSquared(_p)
     if(d2<best){best=d2;hit=t;_t.getBarycoord(_q,_w);bary=_w.toArray()}
    }
   }
   // A ring further out can't hold anything closer than r cells away.
   if(hit&&Math.sqrt(best)<r*cell)break
  }
  const acc=new Map()
  if(hit)hit.forEach((v,n)=>{const f=bary[n];if(!(f>0))return
   for(let c=0;c<4;c++){const w=W.getComponent(v,c);if(w>0){const b=J.getComponent(v,c);acc.set(b,(acc.get(b)||0)+w*f)}}})
  const top=[...acc].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((s,t)=>s+t[1],0)||1
  for(let c=0;c<4;c++)out[o+c]=top[c]?.[0]??0
  return top.map(t=>t[1]/sum)
 }
 function wrapGeometry(src,matrix,d){
  const id=src.uuid+matrix.elements.map(v=>v.toFixed(5)).join(',')
  if(d.cache.has(id))return d.cache.get(id)
  const g=src.clone();g.applyMatrix4(matrix)
  if(matrix.determinant()<0&&g.index){const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}}
  if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()])
  const P=g.attributes.position,n=P.count,joints=new Uint16Array(n*4),weights=new Float32Array(n*4)
  for(let i=0;i<n;i++){
   const w=transfer(d,P.getX(i),P.getY(i),P.getZ(i),joints,i*4)
   for(let c=0;c<4;c++)weights[i*4+c]=w[c]||0
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.computeBoundingBox();g.boundingSphere=new T.Sphere(new V(0,.94,0),1.69)
  d.cache.set(id,g);return g
 }
 // Swap a fitted rigid piece for skinned meshes on the suit's own skeleton.
 function wrap(a,obj,suit){
  const d=donor(suit),holder=new T.Group()
  holder.name=obj.name;holder.userData.wrapped=true
  obj.updateMatrixWorld(true)
  obj.traverse(n=>{
   if(!n.isMesh)return
   const s=new T.SkinnedMesh(wrapGeometry(n.geometry,n.matrixWorld,d),n.material)
   s.name=n.name;s.receiveShadow=true;s.castShadow=n.castShadow
   s.frustumCulled=true;s.boundingSphere=new T.Sphere(new V(0,.94,0),1.69)
   s.bind(suit.skeleton,suit.bindMatrix)
   holder.add(s)
  })
  return holder
 }
 // Hidden surface removal under clothing. Where a garment closes over a
 // layer below it (suit under blouse, shirt under blouse, trouser under
 // puttee) the two surfaces sit millimetres apart and fight for depth.
 // Drop the triangles that are fully covered, as body meshes do in games.
 const covers=new Map(),OVER={Shirt:['suit'],Blouse:['suit','Shirt'],Puttee:['suit']}
 function coverage(geos){
  // geos: [{g,name}] in bind space. Grid of outer surface points.
  const cell=.03,grid=new Map(),pts=[]
  for(const {g,name} of geos){
   const P=g.attributes.position,N=g.attributes.normal
   for(let i=0;i<P.count;i++){
    const k=Math.floor(P.getX(i)/cell)+','+Math.floor(P.getY(i)/cell)+','+Math.floor(P.getZ(i)/cell)
    let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(pts.length)
    pts.push([P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i),name])
   }
  }
  // Under the surface, close to it and not beyond its edge.
  return (x,y,z,layer)=>{
   const cx=Math.floor(x/cell),cy=Math.floor(y/cell),cz=Math.floor(z/cell)
   let best=1e9,hit=null
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
    const l=grid.get((cx+i)+','+(cy+j)+','+(cz+k));if(!l)continue
    for(const n of l){const q=pts[n];if(!OVER[q[6]]?.includes(layer))continue
     const d=(q[0]-x)**2+(q[1]-y)**2+(q[2]-z)**2;if(d<best){best=d;hit=q}}
   }
   if(!hit)return false
   const dx=x-hit[0],dy=y-hit[1],dz=z-hit[2],depth=dx*hit[3]+dy*hit[4]+dz*hit[5]
   const side=Math.sqrt(Math.max(0,best-depth*depth))
   return depth<(layer==="suit"?.035:.006)&&depth>-.08&&side<.024
  }
 }
 function cull(base,test,keep,layer){
  const I=base.index,P=base.attributes.position,out=[],groups=[]
  const inside=new Uint8Array(P.count)
  for(let i=0;i<P.count;i++)inside[i]=test(P.getX(i),P.getY(i),P.getZ(i),layer)?1:0
  for(const q of base.groups.length?base.groups:[{start:0,count:I.count,materialIndex:0}]){
   const start=out.length
   for(let j=q.start;j<q.start+q.count;j+=3){
    const a=I.getX(j),b=I.getX(j+1),c=I.getX(j+2)
    if(keep(q.materialIndex)&&inside[a]&&inside[b]&&inside[c])continue
    out.push(a,b,c)
   }
   groups.push([start,out.length-start,q.materialIndex])
  }
  return {index:out,groups:base.groups.length?groups:[]}
 }
 // Same attributes, fewer triangles. One copy per suit and garment set.
 const built=new WeakMap()
 function trimmed(base,plan,key){
  let m=built.get(base);if(!m)built.set(base,m=new Map())
  if(m.has(key))return m.get(key)
  const g=new T.BufferGeometry()
  Object.assign(g.attributes,base.attributes);Object.assign(g.morphAttributes,base.morphAttributes)
  g.morphTargetsRelative=base.morphTargetsRelative
  g.boundingSphere=base.boundingSphere;g.boundingBox=base.boundingBox
  g.setIndex(plan.index);for(const [s,n,i] of plan.groups)g.addGroup(s,n,i)
  m.set(key,g);return g
 }
 function hideCovered(a,w,suit){
  const worn=[]
  for(const node of w.nodes)if(node.userData.wrapped&&OVER[node.name])node.traverse(n=>{if(n.isSkinnedMesh)worn.push({g:n.geometry,name:node.name,mesh:n})})
  if(!worn.length)return
  // A body that was blown apart earlier carries a cut copy. Start whole.
  const whole=suit.geometry.userData.whole||suit.geometry
  const key=sig(whole)+worn.map(o=>o.g.uuid).join()
  let set=covers.get(key)
  if(!set){
   const test=coverage(worn),slots=suit.userData.slots||[]
   set={suit:cull(whole,test,i=>!SKIP.has(slots[i]),'suit'),parts:new Map()}
   for(const o of worn)if(o.name==='Shirt')set.parts.set(o.g,trimmed(o.g,cull(o.g,test,()=>true,'Shirt'),key))
   covers.set(key,set)
  }
  w.original.push([suit,'geometry',whole]);suit.geometry=trimmed(whole,set.suit,key)
  for(const o of worn)if(set.parts.has(o.g))o.mesh.geometry=set.parts.get(o.g)
 }
 const WORN=new Set(['Shirt','Blouse','Belt','Brace','Captain','Pack','Puttee'])
 function dress(a,p,face){
  reset(a)
  if(!kit)return
  const i=p.index||0,guard=p.role==='guard',lost=['hayes','prisoner'].includes(p.role),jack=p.role==='jackson',pilot=p.role==='miller'
  const tone=guard?[0x3f74c9,0x3565b5,0x4a82d6][i%3]:lost?[0x8a805f,0x897f64,0x797653][i%3]:pilot?0x805d43:p.role==='elias'?0x4f5a45:[0x84835c,0x777d58,0x898464][i%3]
  const w={nodes:[],original:[],age:i*.17}
  instances.set(a,w)
  const suit=a.webbing,slots=suit?.userData?.slots||[]
  function wardrobeSlot(key,m,container,id){
   if(['Object_101','Object_103','Object_105','Object_117','Object_119','Object_121','PatrolWebbing'].includes(key)){
    // The source webbing material is shared even across game modes.
    w.original.push([container,id,m]);container[id]=hidden
   }else if(['Object_107','Object_113'].includes(key)){
    w.original.push([container,id,m])
    container[id]=dye(m,key==='Object_113'&&pilot?0x9c845c:tone,lost?.88:.29)
   }
  }
  if(slots.length)slots.forEach((key,j)=>wardrobeSlot(key,suit.material[j],suit.material,j))
  else a.skin.children.forEach(o=>{if(o.isSkinnedMesh)wardrobeSlot(o.name,o.material,o,'material')})
  function piece(name,parent){
   const obj=kit.getObjectByName(name).clone()
   obj.traverse(n=>{
    if(!n.isMesh)return
    n.receiveShadow=true
    if(n.material.name==='HBT')n.material=dye(n.material,tone,name==='Blouse'||name==='Shirt'?(lost?.61:.21):0)
    if(guard&&n.material.name==='Webbing')n.material=dye(n.material,i%2?0x2d4468:0x263a5c)
   })
   parent.add(obj);w.nodes.push(obj)
   return obj
  }
  const helmet=p.gear?.helmet||(guard?(i%2?'cap':'type90'):pilot?'flight':lost?(i===2?'bandana':'none'):p.role==='elias'?'none':'bare')
  if(face&&!a.player){
   const headpiece={cap:'FieldCap',flight:'Flight',bandana:'Bandana',type90:'Type90',bare:'M1',netted:'M1',canvas:'M1'}[helmet]
   if(headpiece){
    const hat=piece(headpiece,face)
    if(jack){hat.rotation.x=.105;hat.position.y=.008}
    if(helmet==='netted'||helmet==='canvas')piece(helmet==='netted'?'Net':'Cover',face)
   }
  }
  const sk=suit?.skeleton||a.skin.children.find(n=>n.isSkinnedMesh)?.skeleton
  if(!sk||a.player)return
  const mounts=new Map()
  function mount(part){
   if(!mounts.has(part)){
    const idx=sk.bones.findIndex(b=>b.name==='mixamorig'+part)
    if(idx<0)throw Error('No costume anchor '+part)
    const attachment=new T.Group()
    attachment.applyMatrix4(sk.boneInverses[idx])
    sk.bones[idx].add(attachment);w.nodes.push(attachment);mounts.set(part,attachment)
   }
   return mounts.get(part)
  }
  const chest=mount('Spine2')
  piece('Shirt',chest)
  const blouse=piece('Blouse',mount('Spine1'))
  if(lost)blouse.scale.set(.974,1,.965)
  if(!lost&&!pilot){
   piece('Belt',mount('Hips'));piece('Brace',chest)
   if(jack)piece('Captain',chest)
   else if(!guard||i%3===0){
    piece('Pack',chest)
    w.flap=piece('Flap',chest)
    w.flap.position.set(0,1.474,-.28)
   }
   if(guard){
    piece('Puttee',mount('LeftLeg'))
    piece('Puttee',mount('RightLeg')).scale.x=-1
   }
  }
  SoldierFinish.clothe(a,p,w)
  // Body garments bend with the suit. Flap keeps its baked cloth track.
  w.nodes=w.nodes.map(obj=>{
   if(!WORN.has(obj.name)||!obj.parent?.parent?.isBone)return obj
   obj.removeFromParent()
   const worn=wrap(a,obj,suit)
   a.skin.add(worn);return worn
  })
  hideCovered(a,w,suit)
  if(lost&&i===1)piece('Bandage',a.skin.getObjectByName('mixamorigRightArm')).position.y=.065
  if(p.role==='hayes'||lost&&i===0)piece('Cord',mount('LeftFoot')).position.x=.16
 }
 function frame(a,dt){
  const w=instances.get(a)
  if(!w?.flap)return
  w.age=(w.age+dt*(.64+.29*Math.min(a.strideSpeed||0,4)))%flapClip.duration
  w.interpolant??=flapClip.tracks[0].createInterpolant()
  w.flap.quaternion.fromArray(w.interpolant.evaluate(w.age))
 }
 // Fit every garment set once on the loading screen, not mid-mission.
 function warm(a){
  if(!kit||!a?.webbing||a.pacific)return
  for(const list of Object.values(DATA.story?.roles||{}))for(const p of list){dress(a,p,null);reset(a)}
 }
 return {prepare,dress,reset,frame,warm}
})()

