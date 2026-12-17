let useFX=null
const fieldModels={},heldKit=group(overlay),itemArms=[],kitGrip=group(heldKit)
function prepareItems(){
 for(let side of [-1,1]){
  let palm=freeHand.clone(),arm=group(overlay)
  palm.visible=true;heldKit.add(palm);addFittedSleeve(arm)
  itemArms.push({side,palm,arm})
 }
 for(let k of ['aid','chart','water','armor','can','fruit','meal','fire','wood','ration']){
  let model=fieldModels[k]=group(kitGrip);model.visible=false
  let o=gear.find(o=>o.kind===k)
  if(o){
   let g=o.g.clone();model.add(g);g.position.set(0,0,0)
   if(k==='fruit'){g.children[1].visible=false;g.position.x=.063;showApple=applePortions(g)}
   if(k==='can'){
    let lid=group(g,0,.208,-.083);lid.name='tinLid'
    let tin=std(0x999284,{roughness:.31,metalness:.77})
    mesh(lid,new T.CylinderGeometry(.083,.083,.003,40),tin,0,0,.083)
    mesh(lid,new T.TorusGeometry(.019,.004,6,24),tin,0,.005,.133).rotation.x=PI/2
    mesh(g,new T.CylinderGeometry(.081,.081,.002,40),std(0x713018),0,.206,0)
    for(let i=0;i<30;i++){let a=i*2.4,r=.0125*sqrt(i);ell(g,std(i%2?0x8b3f21:0xaf5932),cos(a)*r,.206,sin(a)*r,.011,.002,.007)}
   }
   if(k==='aid')artProp(g,'medical_tape',1.4,0,.035,0)
   if(k==='water')g.scale.setScalar(.72)
  }else if(k==='meal'){
   artProp(model,'wooden_bowl_01',.71)
   for(let i=0;i<8;i++)ell(model,std(0x995029,{map:maps.wooden_rough_planks_diff_1k}),.05*cos(i*2.4),.063,.053*sin(i*2.4),.038,.022,.033)
  }else{
   for(let j=0;j<5;j++)tube(model,lumber,new V(-.143,.025+(j%2)*.049,(j-2)*.036),new V(.148,.025+(j%2)*.049,(j-2)*.036),.029,.025,12)
   for(let s of [-1,1])mesh(model,new T.TorusGeometry(.084,.007,8,24),burlap,.09*s,.05,0).rotation.y=PI/2
  }
 }
 if(campArt.hatchet){
  let axe=fieldModels.axe=group(kitGrip);axe.visible=false
  artProp(axe,'hatchet',1.18).rotation.z=PI/2
 }
 craftHandKit()
 preparePlacement()
 heldKit.visible=false
 fitAppleGloves()
}
function playItemUse(kind){
 if(!fieldModels[kind])return
 useFX={kind,age:0,duration:craftUseTime[kind]||['fruit','can','meal','ration'].includes(kind)?2.26:kind==='fire'?.66:kind==='chart'?1.52:1.19}
 aim=shoot=false
}
function animateKit(dt,bob,breath,dip){
 let fx=useFX,k=fx?.kind||belt[weapon-3],m=fieldModels[k]
 let putting=placement?.committed&&placement.kind===k
 heldKit.visible=!!(m&&(k!=='axe'||placement)&&(fx||qty(k)||putting)&&!carrying&&!collapse)
 for(let {arm} of itemArms)arm.visible=heldKit.visible
 if(!heldKit.visible)return
 for(let a of [handTool,axeArm,rig,foreSleeve,leftSleeve,blade,freeHand])a.visible=false
 for(let a of Object.values(fieldModels))a.visible=a===m
 let t=fx?clamp(fx.age/fx.duration):0,open=smooth((t-.16)/.25),rise=smooth((t-.32)/.3)*(1-smooth((t-.79)/.21)),down=smooth((t-.84)/.16)
 if(['fruit','can','meal','ration'].includes(k)){
  eatingCue(fx,t)
  const portions=fx?.bites||0
  if(k==='fruit')showApple(portions)
  if(k==='meal')m.children.slice(1).forEach((piece,i)=>piece.visible=i>=3*portions)
  if(k==='can')m.children[0].children.slice(-30).forEach((bean,i)=>bean.visible=i>=12*portions)
  rise=smooth((t-.16)/.158)*(1-smooth((t-.34)/.135))+smooth((t-.56)/.162)*(1-smooth((t-.74)/.13))
  open=smooth((t-.04)/.17)
 }
 let wide=['chart','armor','aid','wood','fire',...craftWide].includes(k),lift=['meal','can','water','fruit','ration','coffee'].includes(k)
 let reach=smooth(t/.22)*(1-smooth((t-.65)/.3))
 heldKit.position.set(.08*(1-reach)+bob,-.227+breath+.082*reach+(lift?.12:.045)*rise-.23*down-.18*dip-runWeight*.07,-.486-(wide?.084:0)+(lift?.205:0)*rise)
 heldKit.rotation.set(.16+(lift?.86*rise:0),-.21+.23*reach,-.07+.07*reach+bob)
 if(k==='fruit'){
  heldKit.position.y-=.074*rise;heldKit.position.z-=.063*rise
  heldKit.rotation.x-=.68*rise;heldKit.rotation.z+=.26*smooth((t-.36)/.2)
 }
 if(k==='fire')heldKit.position.z-=.24*reach
 if(k==='armor')heldKit.position.y-=.19*rise
 kitGrip.position.set(0,0,0)
 kitGrip.rotation.set(k==='chart'||k==='armor'?.53+.34*reach:0,0,0)
 kitGrip.scale.set(k==='chart'?.48+.52*reach:1,1,1)
 let cap=m.getObjectByName('lid'),lid=m.getObjectByName('tinLid')
 if(cap){cap.position.y=.249+open*.092;cap.rotation.y=open*4;cap.position.x=open*.15;cap.visible=t<.58}
 if(lid)lid.rotation.x=-open*2.22
 if(k==='aid'){
  let cover=m.getObjectByName('medical_box_lid')
  if(cover)cover.rotation.x=-1.67*open
 }
 let sample=putting?placementReach(placement,m):null
 for(let {side,palm,arm} of itemArms){
  let reachTop=side===1&&['water','can','aid'].includes(k)?smooth(t/.18)*(1-smooth((t-.42)/.21)):0
  let span=wide?.18:k==='meal'?.124:.087
  if(k==='chart')span=.269*kitGrip.scale.x
  if(k==='water'||k==='can')span=.128
  if(k==='fruit')span=.114
  palm.position.set(side*span*(1-.58*reachTop),.001+(k==='water'||k==='can'?.048:0)+.161*reachTop,.093)
  palm.scale.set(side*.83,.83,.83)
  palm.rotation.set(-1.09,side*.18,side*.38,'YXZ')
  let weights=palm.children[0].morphTargetInfluences
  if(weights){weights[0]=.36;weights[1]=.29*reachTop;weights[2]=wide?.19:0}
  if(k==='chart'){
   palm.position.set(side*span,-.025,.066)
   palm.rotation.set(-.96,side*.086,side*.164,'YXZ')
   weights[0]=.18;weights[1]=.41;weights[2]=.07
  }
  if(k==='water'||k==='can'){
   palm.position.x=side*mix(span,.101,reachTop)
   palm.position.z=.12+.016*reachTop
   palm.rotation.set(-1.09+.05*reachTop,side*.22,side*.26,'YXZ')
   weights[0]=.31+.16*reachTop
  }
  if(k==='fruit'){
   palm.position.set(.114*side,-.005,.103)
   palm.rotation.set(-.91,side*.37,side*.095,'YXZ')
   let gl=palm.children[0]
   gl.geometry=appleHands.get(side)
   weights[0]=.15+.45*rise;weights[1]=weights[2]=0
  }else palm.children[0].geometry=leftPalm.geometry
  if(sample){
   let i=side<0?6:12
   palm.position.fromArray(sample,i);palm.position.x+=side*(span*sample[19]-.087)
   palm.rotation.set(sample[i+3],sample[i+4],sample[i+5],'YXZ')
   if(weights)weights[0]=sample[18]
  }
  tether(arm,palm.getWorldPosition(new V()),new V(.36*side,-.43,-.031))
 }
}

// Preserve the scanned peel, including its UVs. Contract only the surface
// inside two scalloped areas, exposing pale flesh along the new contour.
function applePortions(g){
 let apple=g.children[0],skin
 apple.traverse(o=>{if(o.isMesh)skin=o})
 const base=skin.geometry,variants=[base],materials=[skin.material]
 const bounds=new T.Box3().setFromBufferAttribute(base.attributes.position)
 const size=bounds.getSize(new V()),center=bounds.getCenter(new V())
 const inv=apple.quaternion.clone().invert()
 for(let count=1;count<=2;count++){
  let geo=base.clone(),p=geo.attributes.position,mask=[]
  for(let i=0;i<p.count;i++){
   let local=new V().fromBufferAttribute(p,i).sub(center).divide(size).multiplyScalar(2).applyQuaternion(apple.quaternion)
   let change=0
   for(let j=0;j<count;j++){
    let d=new V(j?.51:-.52,.65,.62).normalize()
    let axial=local.dot(d),plane=local.clone().addScaledVector(d,-axial)
    let depth=.48+1.25*plane.lengthSq()+.022*sin(46*plane.x)+.014*sin(52*plane.z)
    let dent=max(0,axial-depth)
    change+=dent;local.addScaledVector(d,-dent)
   }
   local.applyQuaternion(inv).multiplyScalar(.5).multiply(size).add(center)
   p.setXYZ(i,local.x,local.y,local.z);mask.push(smooth(change/.049))
  }
  geo.computeVertexNormals();geo.setAttribute('pulp',new T.Float32BufferAttribute(mask,1))
  let mat=skin.material.clone()
  mat.onBeforeCompile=s=>{
   s.vertexShader='attribute float pulp; varying float bite;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbite=pulp;')
   s.fragmentShader='varying float bite;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.8,.44),smoothstep(.2,.65,bite));')
  }
  variants.push(geo);materials.push(mat)
 }
 return n=>{skin.geometry=variants[n];skin.material=materials[n]}
}
let showApple
function eatingCue(fx,t){
 if(!fx)return
 let count=Number(t>.321)+Number(t>.726)
 if(count>(fx.bites||0)){
  fx.bites=count
  if(fx.kind==='fruit'){noise(2640,.17,.14);noise(1275,.11,.115,.062);noise(3460,.076,.094,.139)}
  else noise(740,.072,.14)
 }
}

// Separate contact mesh per hand, using the glove's original bone assignments.
// Bake a relaxed cradle and a firmer grip so the render loop just blends them.
const appleHands=new Map()
function fitAppleGloves(){
 let apple=fieldModels.fruit,fruit
 apple.traverse(o=>{if(o.isMesh&&o.parent.visible)fruit=o})
 let geom=leftPalm.geometry,ids=geom.userData.fingerIDs
 let center=new V(0,.061,0),radii=new V(.078,.075,.076)
 let vert=new V(),normal=new V(),sample=new V()
 for(let side of [-1,1]){
  let glove=geom.clone(),transform=new T.Matrix4().compose(new V(.114*side,-.005,.103),
   new T.Quaternion().setFromEuler(new T.Euler(-.91,side*.37,side*.095,'YXZ')),new V(side*.83,.83,.83))
  let inverse=transform.clone().invert()
  const form=(pressure)=>{
   let result=geom.attributes.position.clone()
   for(let i of new Set(geom.index.array)){
    let finger=ids[i]||0
    let loosen=[.25,.24,.29,.23,.19,.15][finger]-.069*pressure
    vert.fromBufferAttribute(geom.attributes.position,i)
    sample.fromBufferAttribute(geom.morphAttributes.position[0],i)
    vert.lerp(sample,loosen).applyMatrix4(transform)
    normal.copy(vert).sub(center).divide(radii)
    let len=normal.length()
    if(len<1.34&&len>.001){
     // Keep the outer layers of the pads distinct from the contact surface.
     let shell=1.022+.14*(len-.9)
     let radius=max(shell,len-.028*pressure*smooth((1.34-len)/.25))
     vert.copy(normal).multiplyScalar(radius/len).multiply(radii).add(center)
    }
    vert.applyMatrix4(inverse)
    result.setXYZ(i,vert.x,vert.y,vert.z)
   }
   return result
  }
  glove.setAttribute('position',form(0));glove.computeVertexNormals()
  glove.morphAttributes.position=[form(1),glove.attributes.position,glove.attributes.position]
  glove.morphAttributes.normal=[glove.attributes.normal,glove.attributes.normal,glove.attributes.normal]
  appleHands.set(side,glove)
 }
}

// Camera-space tray and both wrist targets baked from PlacementReach.blend.
// Sample at render time so the timing is invariant to display refresh rate.
function placementReach(a,m){
 let sampleTime=clamp(a.age*60,0,placementTrack.length-1),n=Math.floor(sampleTime),f=sampleTime*.5
 let next=placementTrack[min(n+1,placementTrack.length-1)]
 let sample=placementTrack[n].map((v,i)=>mix(v,next[i],sampleTime-n))
 heldKit.position.fromArray(sample);heldKit.rotation.set(...sample.slice(3,6))
 kitGrip.rotation.x*=1-smooth(f/15);kitGrip.scale.x=mix(kitGrip.scale.x,1,smooth(f/15))
 // Match the preview's projection at contact. The overlay camera has a
 // different focal length from the world camera, especially on ultrawide.
 let reach=smooth((f-8)/7)*(1-smooth((f-18)/8))
 let scale=1
 if(reach>0){
  let origin=camera.worldToLocal(a.point.clone())
  let focal=handCam.projectionMatrix.elements[5],ratio=camera.projectionMatrix.elements[5]/focal
  let depth=max(.2,-origin.z),arm=-heldKit.position.z
  scale=clamp(arm*ratio/depth,.22,1.22)
  let q=camera.quaternion.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(upAxis,a.angle))
  let offset=placementModels.get(a.kind).template.children[0].position.clone().applyQuaternion(q).multiplyScalar(scale)
  let grip=new V(clamp(origin.x*scale,-.21,.21),clamp(origin.y*scale,-.24,.22),-arm)
  heldKit.position.lerp(grip,reach)
  let inverse=heldKit.quaternion.clone().invert()
  kitGrip.position.copy(offset.applyQuaternion(inverse)).multiplyScalar(reach)
  kitGrip.quaternion.slerp(inverse.multiply(q),reach)
  kitGrip.scale.lerp(new V(scale,scale,scale),reach)
  a.tint.opacity=.55*(1-reach)
 }
 sample[19]=mix(1,scale,reach)
 m.visible=!a.sent
 return sample
}
