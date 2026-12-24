// Three levels of entirely fictional, local presentation. All geometry and
// timing here are visual. They never change player controls or the score.
const dropCap=480,sprays=[],films=[],drops=[],dropletMatrix=new T.Object3D()
const fxWet=std(0x4c0504,{roughness:.22,side:T.DoubleSide})
const fxDark=std(0x240404,{roughness:.37}),fxLight=std(0xb69370,{roughness:.33})
for(const m of [fxWet,fxDark,fxLight])Radiance.light(m)
const dropMesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),fxWet,dropCap)
dropMesh.count=0;dropMesh.frustumCulled=false;dropMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(dropMesh)
let surgeGeometry,dropIndex=0,filmIndex=0,sprayIndex=0,filmClock=0,priorFX
const surgeReady=glb('surge').then(asset=>{
 asset.scene.traverse(m=>{if(m.isMesh&&!surgeGeometry)surgeGeometry=m.geometry})
})
function resetContacts(){
 for(let a of contactClouds)a.sprite.visible=false
 for(let pool of [sprays,films,drops])for(let a of pool){a.live=false;if(a.mesh)a.mesh.visible=false}
 dropMesh.count=0;filmIndex=dropIndex=sprayIndex=0
 resetBleeding()
}
function setEffectsMode(){
 if(priorFX===prefs.effects)return
 priorFX=prefs.effects;costumeDye.value=prefs.effects===2?1:0
 if(!player)return
 resetContacts();clearMist()
 for(let a of everybody())if(!a.player&&a.skin)syncCostume(a.skin,prefs.effects>1&&!!(a.broken||a.cut))
 for(let o of fieldObjects.values())if(o.type==='body')syncCostume(o.root,prefs.effects>1)
 syncGibs()
}
function syncCostume(root,active){
 root.traverse(m=>{
  if(m.userData.fxPart)m.visible=active&&!!m.userData.showCut
  if(m.userData.covered)m.visible=!active
 })
}
function resetCostume(a){
 if(a.fxTrim){a.fxTrim.visible=false;a.fxTrim.userData.showCut=false}
 for(let m of a.covered||[]){m.visible=true;delete m.userData.covered}
 a.covered=[];a.broken=false;a.contactPatch=null
}
function breakCostume(a){
 if(!a?.fall||a.broken||a.player||a.partner)return
 a.covered??=[]
 a.broken=true
 if(prefs.effects<2)return
 let n=a.fall.nodes.Neck
 let bone=n.bone,top=a.fall.nodes.HeadTop_End
 let trim=a.fxTrim
 if(!trim){
  trim=a.fxTrim=bone.getObjectByName('canopy_trim')||new T.Group();trim.name='canopy_trim'
  trim.userData.fxPart=true
  ell(trim,fxDark,0,.006,0,.092,.046,.078)
  for(let i=0;i<13;i++){
   let angle=i*TAU/13,r=.046+.01*cos(i*29.6)
   ell(trim,i%3===0?fxDark:fxWet,r*cos(angle),.024,r*sin(angle),.027,.021+.013*sin(angle*3),.024)
  }
  ell(trim,fxLight,0,.038,.007,.018,.013,.014)
  // Curved strands are part of the outfit's replacement mesh. The material
  // groups are batched once and follow the deforming skeleton even on lifts.
  for(let i=0;i<5;i++){
   let b=i*TAU/5,pts=[]
   for(let j=0;j<=7;j++){
    let t=j/7,s=b+.6*t+.13*sin(t*7),r=.019+.044*t
    pts.push(new V(r*cos(s),.03+.043*sin(PI*t)-.019*t,r*sin(s)))
   }
   mesh(trim,new T.TubeGeometry(new T.CatmullRomCurve3(pts),13,.0028,5,false),i%2?fxDark:fxWet)
  }
  stitch(trim);bone.add(trim)
 }
 trim.visible=trim.userData.showCut=true
 for(let id of [97,99,109,111]){
  let m=a.skin.getObjectByName('Object_'+id)
  if(m?.visible){a.covered.push(m);m.userData.covered=true;m.visible=false}
 }
 // A resident's head is part of the one skin, so it is cut out of the mesh.
 const whole=a.load||a
 if(whole.villager){whole.cut=(whole.cut|0)|1;showCut(whole)}
 let local=bone.worldToLocal(top.p.clone())
 if(local.lengthSq()>.000001)trim.quaternion.setFromUnitVectors(upAxis,local.normalize())
 let scale=bone.getWorldScale(new V())
 trim.scale.set(1/abs(scale.x||1),1/abs(scale.y||1),1/abs(scale.z||1))
 contactSpray(n.p,true)
}
function sprayAt(i){
 let s=sprays[i]
 if(!s){
  const material=fxWet.clone()
  material.transparent=true;material.depthWrite=false
  s=sprays[i]={mesh:mesh(scene,surgeGeometry,material)}
  s.mesh.castShadow=false;s.mesh.receiveShadow=false;s.mesh.visible=false
 }
 return s
}
// One of everything a hit on somebody leaves, out of sight, so that Warm finds
// their shaders. The first hit of a match used to stop to build them.
function warmHits(){
 wallMark(0);if(surgeGeometry)sprayAt(0)
 for(const [geo,mat] of [[fabricPatch,markClothMaterial],[woundPatch,woundMaterial],[woundPatch,throatMaterial]])mesh(scene,geo,mat).visible=false
}
function contactSpray(p,large=false){
 if(!p||!Number.isFinite(p.x)||camera.position.distanceToSquared(p)>42*42)return
 if(!prefs.effects){impactPuff(p,4);return}
 const full=prefs.effects>1
 if(full&&surgeGeometry){
  let i=sprayIndex++%4,s=sprayAt(i)
  s.mesh.position.copy(p);s.mesh.rotation.set(rand(-.6,.6),rand(0,TAU),rand(-1.2,1.2))
  s.live=s.mesh.visible=true;s.age=0;s.size=large?.1:.045
  s.mesh.scale.setScalar(.008);s.mesh.material.opacity=.92
 }
 let amount=(large?70:30)*(full?1:.45)
 for(let j=0;j<amount;j++){
  let index=dropIndex++%dropCap,o=drops[index]??(drops[index]={p:new V(),v:new V()})
  o.live=true;o.p.copy(p);o.age=0
  let theta=rand(0,TAU),r=rand(.36,large?2.24:1.31)
  o.v.set(cos(theta)*r,rand(-.46,large?2:1.4),sin(theta)*r)
  o.size=.0018+(large?.009:.0062)*Math.random()**3
 }
 if(full){
  if(!impactMap)impactPuff(p,0)
  for(let i=0;i<3;i++){
   let m=contactClouds[cloudIndex++%12]
   if(!m){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:impactMap,color:0x84121b,transparent:true,depthWrite:false}))
    scene.add(sprite);m={sprite,v:new V()};contactClouds.push(m)
   }
   m.sprite.position.copy(p);m.sprite.visible=true;m.sprite.material.opacity=.3
   m.sprite.scale.setScalar(.036);m.age=0;m.v.set(rand(-.34,.34),rand(.05,.31),rand(-.27,.27))
  }
 }
}
const contactClouds=[]
let cloudIndex=0
function wetSurface(p,r=.38){
 if(prefs.effects<2||!p)return
 const y=solidY(p.x,p.z)
 if(y<.04){if(camera.position.distanceToSquared(p)<300)splash(p.x,p.z,.5);return}
 let film=films.find(f=>f.live&&hypot(p.x-f.x,p.z-f.z)<.49&&abs(f.y-y)<.23)
 if(film){
  film.base=film.radius;film.goal=min(.91,Math.sqrt(film.goal**2+r*r*.8))
  film.age=0;film.duration=2.25;film.mesh.material.opacity=.97
  return film
 }
 let idx=filmIndex++%22
 film=films[idx]
 if(!film){
  let geo=new T.PlaneGeometry(2,2,20,20)
  geo.rotateX(-PI/2)
  let material=std(0x1f0202,{roughness:.2,transparent:true,opacity:.97,depthWrite:false,
    side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  Radiance.light(material);const lit=material.onBeforeCompile
  material.customProgramCacheKey=()=>'blood pool'
  material.onBeforeCompile=s=>{
   lit(s)
   s.vertexShader='varying vec3 vPool;\n'+s.vertexShader.replace('#include <begin_vertex>','vPool=vec3(uv*2.-1.,fract(modelMatrix[3].x*.37+modelMatrix[3].z*.61)*6.283);\n#include <begin_vertex>')
   s.fragmentShader='varying vec3 vPool;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    float d=length(vPool.xy),a=atan(vPool.y,vPool.x);
    // Pools find the low spots: a few broad lobes, a slightly uneven edge.
    float k=vPool.z,rim=.75+.085*sin(2.*a+k)+.07*sin(3.*a+2.3*k)+.038*sin(5.*a+k*1.7)+.016*sin(9.*a-k)+.006*sin(19.*a+k);
    float vein=.5+.5*sin(58.*d+sin(a*7.)*2.+.72*sin(vPool.x*55.)+cos(vPool.y*35.));
    float wet=smoothstep(.0,.16,rim-d);
    diffuseColor.a*=smoothstep(-.02,.04,rim-d+vein*.006);
    if(diffuseColor.a<.025)discard;
    diffuseColor.rgb*=mix(2.1,.8,smoothstep(0.,.42,rim-d));
    #include <roughnessmap_fragment>
    roughnessFactor=mix(.42,.1,wet);
    `)
  }
  let obj=mesh(scene,geo,material)
  obj.receiveShadow=true;obj.castShadow=false;obj.renderOrder=2;obj.frustumCulled=false
  film=films[idx]={mesh:obj}
 }
 Object.assign(film,{x:p.x,y,z:p.z,goal:r,base:.052,radius:.052,live:true,age:0,duration:6.5,tilt:rand(0,TAU)})
 film.mesh.position.set(p.x,y,p.z);film.mesh.visible=true;film.mesh.material.opacity=.97
 fitFilm(film);return film
}
function fitFilm(f){
 let geo=f.mesh.geometry,pos=geo.attributes.position,uv=geo.attributes.uv
 let c=cos(f.tilt),s=sin(f.tilt)
 for(let i=0;i<pos.count;i++){
  let a=(uv.getX(i)*2-1)*f.radius,b=(1-uv.getY(i)*2)*f.radius*.73
  let x=c*a-s*b,z=c*b+s*a,dy=solidY(f.x+x,f.z+z)-f.y
  if(abs(dy)>.12){x*=.52;z*=.52;dy=solidY(f.x+x,f.z+z)-f.y}
  pos.setXYZ(i,x,dy+.008,z)
 }
 pos.needsUpdate=true;geo.computeVertexNormals()
}
const dropDir=new V()
function updateContacts(dt){
 let count=0
 for(let a of drops)if(a.live){
  a.age+=dt;a.v.y-=dt*9.7;a.p.addScaledVector(a.v,dt)
  if(a.age>1.25||a.p.y<solidY(a.p.x,a.p.z)+.008){a.live=false;continue}
  dropletMatrix.position.copy(a.p)
  dropletMatrix.quaternion.setFromUnitVectors(upAxis,dropDir.copy(a.v).normalize())
  dropletMatrix.scale.set(a.size,a.size*(1+a.v.length()*1.04),a.size)
  dropletMatrix.updateMatrix();dropMesh.setMatrixAt(count++,dropletMatrix.matrix)
 }
 dropMesh.count=count;dropMesh.visible=!!count
 if(count)dropMesh.instanceMatrix.needsUpdate=true
 for(let m of contactClouds)if(m.sprite.visible){
  let t=(m.age+=dt)/.41
  if(t>=1||prefs.effects<2){m.sprite.visible=false;continue}
  m.sprite.position.addScaledVector(m.v,dt);m.sprite.scale.setScalar(.081+t*.39)
  m.sprite.material.opacity=.35*(1-t)**2
 }
 for(let a of sprays)if(a.live){
  let t=(a.age+=dt)/.235
  if(t>=1){a.live=a.mesh.visible=false;continue}
  a.mesh.scale.setScalar(a.size*(.14+.86*smooth(t)));a.mesh.scale.y*=1-.35*t
  a.mesh.position.y-=dt*t*.26;a.mesh.material.opacity=.83*(1-smooth(t))
 }
 if((filmClock+=dt)<.065)return
 for(let a of films)if(a.live){
  a.age+=filmClock
  if(a.age>92){a.mesh.visible=a.live=false;continue}
  a.mesh.visible=camera.position.distanceToSquared(a.mesh.position)<34**2
  if(!a.mesh.visible)continue
  let t=clamp(a.age/a.duration),size=mix(a.base,a.goal,1-(1-t)**2.3)
  if(abs(size-a.radius)>.001){a.radius=size;fitFilm(a)}
  a.mesh.material.roughness=.22+.31*smooth((a.age-7)/60)
  a.mesh.material.opacity=.93*(1-smooth((a.age-72)/20))
 }
 filmClock=0
}

function restingContact(o,point,high,ray){
 if(o.owner)return
 let d=carrySettling.get(o)
 if(!d){
  d={age:.4,momentum:new V(),contact:true}
  releaseJoints(o,d);d.proxy.broken=!!o.root.getObjectByName('canopy_trim')?.userData.showCut
  carrySettling.set(o,d)
 }
 if(d.proxy)fallenContact(d.proxy,point,high,ray)
}
function syncImpact(a,amount,point,anchor){
 if(!basin?.host||a.player||a.partner)return
 sendBasin({t:'reaction',i:bodyIndex(a),gen:a.generation||0,amount,point:point?.toArray().map(x=>Math.round(x*100)/100),...(a.villager&&anchor?{anchor}:{})})
}
function readImpact(m){
 let a=bodyActor(m.i)
 if(!Number.isInteger(m.i)||m.i<=0||!a||m.gen!==(a.generation||0)||!Number.isFinite(m.amount))return
 let p=a.chest.getWorldPosition(new V())
 if(Array.isArray(m.point)&&m.point.length===3&&m.point.every(Number.isFinite)){
  let v=new V(...m.point);if(v.distanceToSquared(p)<9)p=v
 }
 if(m.amount===105){a.pendingCut=true;if(a.fall)breakCostume(a)}
 if(a.hp>0)impactMotion(a,basinPeer)
 contactSpray(p)
 bloodHit(a,m.amount,basinPeer,p,null)
 if(a.villager&&m.anchor)addClothMark(a,m.anchor)
}
