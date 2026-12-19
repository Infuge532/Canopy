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
 return {prepare,dress,reset,frame}
})()

