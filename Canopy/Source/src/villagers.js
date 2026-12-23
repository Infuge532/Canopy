// Residents use a separate rig, routine and health pool from patrols.
const villagers=[]
let welcomeUntil=0
// People who live alone in the lodges. Same figures and bodies as the villagers,
// without a town, a home or a daily round. `slot` numbers their bodies.
const hermits=[]
let makeResident=null
const residentWardrobe=[
 ['Lina',0xb97651,0x277074,0x615849,0x17120f,''],
 ['Teo',0x9c6141,0x9a5539,0x384a51,0x17120f,'Crop'],
 ['Mara',0xc78c63,0x64654c,0x323d48,0x17120f,'Spectacles'],
 ['Ivo',0x7b4a36,0xbc9d62,0x4e615b,0x17120f,'Crop'],
 ['Sel',0xb67a58,0x476079,0x56483b,0x9a958e,'Crop'],
 ['Ner',0xb37f60,0x90523a,0x39434e,0x17120f,'Twist Spectacles'],
 ['Kira',0x916047,0x536d52,0x4d4740,0x17120f,'Pony'],
 ['Ari',0xc28560,0x345d66,0x645745,0x17120f,'Twist'],
 ['Jo',0x81523c,0x775469,0x3d5058,0x17120f,''],
 ['Nico',0xb17956,0x88734a,0x534333,0x9a958e,'Crop Spectacles']
]
// What people call them. The wardrobe keeps the names of the sculpted faces.
const residentNames=['Yuki','Kenji','Chiyo','Tetsuo','Genzo','Isamu','Aiko','Ryota','Fumiko','Kyuzo']
const residentLines=[
 'Irasshai! Welcome. The produce hall is on the main street, across from the mochi shop.',
 'Yo. Have a look around. You can rest at Matsu House.',
 'Konnichiwa! Try the mochi. They pounded it this morning.',
 'Passing through? The repair shop is up the street, past the ryokan.',
 'Maa, sit in the shade of the sakura. There is room for everyone.',
 'Yokoso. Our cloth market is up the lane, before the shrine.',
 'Looking for pottery? Follow the kiln smoke, west of the square.',
 'We have just opened the studio. Dozo, come in.',
 'The cloth market is by the dye racks. You can\u2019t miss the indigo.',
 'Hello, tabibito. Bow at the torii before you walk through it.'
]
// The atlas stores one skin per quadrant. Profile weights are Blender shape
// keys. Stable choices keep the two sessions in the same wardrobe and face.
const residentPortraits=[
 [0,.06,.23,0,.62],[3,0,.36,.54,0],[0,.18,0,.12,.66],[1,.23,.48,.15,0],
 [3,.05,.33,.61,0],[3,.06,.27,.25,.21],[2,.77,.11,0,.09],[0,.13,.74,0,0],
 [2,.39,0,.07,.52],[3,0,.14,.85,0]
]
// Structural face keys stay editable in Blender. At load, fold only the
// chosen identity into this person's rest surface, then discard its unused
// identity channels. This halves the number of active facial morph layers.
function portraitPlan(m){
 if(!m?.userData.canopyPortrait||m.userData.authoredPBR||!m.morphTargetDictionary||!m.geometry.morphTargetsRelative)return null
 const keys=Object.keys(m.morphTargetDictionary).sort((a,b)=>m.morphTargetDictionary[a]-m.morphTargetDictionary[b])
 const dynamic=keys.map((name,i)=>/^(Profile[A-D]|Face[A-Z])/.test(name)?-1:i).filter(i=>i>=0)
 return dynamic.length===keys.length?null:{keys,dynamic}
}
function sculptResident(m,index){
 const plan=portraitPlan(m)
 if(!plan)return
 const {keys,dynamic}=plan
 const name=residentWardrobe[index][0],profile=residentPortraits[index]
 const poses={ProfileA:profile[1],ProfileB:profile[2],ProfileC:profile[3],ProfileD:profile[4],['Face'+name]:1}
 const g=m.geometry
 for(const [attr,deltas] of Object.entries(g.morphAttributes)){
  const axis=g.attributes[attr]
  if(!axis)continue
  for(let [label,weight] of Object.entries(poses)){
   const d=deltas[m.morphTargetDictionary[label]]
   if(!d||!weight)continue
   for(let i=0;i<axis.count;i++)axis.setXYZ(i,axis.getX(i)+d.getX(i)*weight,axis.getY(i)+d.getY(i)*weight,axis.getZ(i)+d.getZ(i)*weight)
  }
  g.morphAttributes[attr]=dynamic.map(i=>deltas[i])
 }
 if(g.attributes.normal)g.normalizeNormals()
 m.morphTargetInfluences=dynamic.map(i=>m.morphTargetInfluences[i])
 m.morphTargetDictionary=Object.fromEntries(dynamic.map((col,i)=>[keys[col],i]))
 m.userData.identity=name
}
function residentTakes(asset){
 const plan=portraitPlan(asset.scene.getObjectByName('Resident'))
 return asset.animations.filter(clip=>residentClips.includes(clip.name)).map(clip=>{
  const body=[],face=[]
  for(const track of clip.tracks){
   if(!track.name.endsWith('.morphTargetInfluences')){body.push(track);continue}
   const label=track.name.split('.')[0]
   if(!asset.scene.getObjectByName(label))continue
   if(plan&&label==='Resident'&&track.getValueSize()===plan.keys.length){
    const {dynamic,keys}=plan,v=new Float32Array(track.times.length*dynamic.length)
    for(let i=0;i<track.times.length;i++)for(let j=0;j<dynamic.length;j++)
     v[i*dynamic.length+j]=track.values[i*keys.length+dynamic[j]]
    face.push(new T.NumberKeyframeTrack(track.name,track.times,v,track.getInterpolation()))
   }else face.push(track)
  }
  return {name:clip.name,body:new T.AnimationClip(clip.name,clip.duration,body),
          face:face.length?new T.AnimationClip(clip.name+' | facial controls',clip.duration,face):null}
 })
}
// Iris pigment in linear light. Use the same neutral corneal response across
// the cast. The glint moves with reflected light rather than with the pupil.
// Arch, outer tilt and left-right bias in millimetres. The same small
// correction is applied to the brow card and its individually modelled hairs.
const residentArch=[[1.2,.5,-.28],[-.53,-.89,.34],[1.54,.71,.22],[-.72,-.26,-.44],
 [.62,-.86,.41],[-.49,.28,-.37],[1.1,-.26,.33],[.91,.96,-.28],[1.21,-.62,.42],[-.68,-1.01,-.26]]
const residentIris=[0x231b13,0x1d1711,0x261e16,0x1b1510,0x2a241c,0x1e1812,0x241c13,0x1c1610,0x221a12,0x2c261e]
function dressResidentEyes(m,index){
 const mat=m.material
 mat.roughness=.22;mat.envMapIntensity=.83
 mat.color.setRGB(1.02,1.01,1)
 mat.customProgramCacheKey=()=> 'residentIris22'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.irisPigment={value:new T.Color(residentIris[index])}
  shader.fragmentShader='uniform vec3 irisPigment;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   #ifdef USE_MAP
    vec2 center=vMapUv.x<.5?vec2(.292,.708):vec2(.708,.292);
    vec2 uvIris=vMapUv-center;
    float r=length(uvIris);
    float fw=clamp(fwidth(r),.002,.037);
    float disc=1.-smoothstep(.108-fw,.117+fw,r);
    float pupil=smoothstep(.032-fw,.042+fw,r);
    float rim=1.-.51*smoothstep(.079,.113,r);
    vec3 detail=diffuseColor.rgb;
    float rings=clamp(detail.r*8.2,.19,1.17);
    vec3 iris=irisPigment*rings*rim*pupil+vec3(.004,.003,.002);
    float upperLid=.73+.21*smoothstep(-.12,.08,uvIris.y);
    float veins=dot(detail,vec3(.3,.5,.2));
    diffuseColor.rgb=upperLid*mix(mix(detail,vec3(veins),.75)*.93,iris,disc);
   #endif
  `)
 }
}
function fitPortrait(m,style,index){
 const tile=residentPortraits[index][0],name=m.name
 const family=name.replace(/Far$/,'')
 const skin=family==='Resident',cloth=['Stripe','Linen','Cotton'].includes(family)
 const hair=['Crop','Twist','Wave','Pony','Lashes','CloseDetail'].includes(name)
 const mat=m.material=m.material.clone()
 const g=m.geometry=m.geometry.clone(),{position:p,uv}=g.attributes
 if(name==='Resident')sculptResident(m,index)
 if(name!=='Fingernails'){NihonDress.reshape(m,index);NihonDress.trim(m,index)}
 const dye=new T.Color(style[2]),denim=new T.Color(style[3]),tint=new Float32Array(p.count*3)
 const cool=style[5].includes('Wave')||style[5].includes('Pony')
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const face=smooth((y-1.46)/.085)
  const chest=smooth((y-.74)/.32)*(1-smooth((y-1.24)/.24))
  const waist=chest*(.086*cos(index*3.45+.6)-(cool?.077:0))
  const width=face*.045*sin(index*3.98)+waist
  const depth=face*.042*cos(index*2.73)+waist
  if(name==='BrowFibers'||name==='CloseDetail'){
   const [arch,slope,asym]=residentArch[index],t=clamp((abs(x)-.013)/.047)
   y+=.001*(arch*sin(PI*t)+slope*(t-.5)+asym*Math.sign(x))
   z+=.00032
  }
  const sx=1+width,sz=1+depth
  p.setXYZ(i,x*sx,y,z*sz)
  // Fit the animated offsets to the same head breadth and finger size as
  // the neutral mesh. Normals use the inverse of this local scale.
  if(g.morphAttributes.position){
   for(const d of g.morphAttributes.position)d.setXYZ(i,d.getX(i)*sx,d.getY(i),d.getZ(i)*sz)
   if(g.morphAttributes.normal)for(const d of g.morphAttributes.normal)d.setXYZ(i,d.getX(i)/sx,d.getY(i),d.getZ(i)/sz)
  }
  const normal=g.attributes.normal
  if(normal){
   const nx=normal.getX(i)/sx,ny=normal.getY(i),nz=normal.getZ(i)/sz,inv=1/(hypot(nx,ny,nz)||1)
   normal.setXYZ(i,nx*inv,ny*inv,nz*inv)
  }
  if(skin){
   uv.setXY(i,uv.getX(i)+.5*(tile%2),uv.getY(i)+.5*(tile>>1))
   const neck=.74+.26*smooth((y-1.455)/.066)
   const temple=1-.17*smooth((y-1.64)/.056)
   const socket=smooth((z-.042)/.027)*Math.exp(-(((abs(x)-.032)/.024)**2+((y-1.612)/.015)**2))
   const cheek=smooth((z-.052)/.023)*Math.exp(-(((abs(x)-.044)/.021)**2+((y-1.582)/.022)**2))
   const ao=(y<1.32?1:neck*temple*(1-.21*socket))*(g.attributes.color?.getX(i)??1)
   const lip=NihonDress.woman(index)?smooth((z-.08)/.012)*Math.exp(-((x/.021)**4)-(((y-1.5475)/.0075)**4)):0
   tint.set([ao*(1+.044*cheek),ao*(1-.087*cheek-.4*lip),ao*(1-.09*cheek-.36*lip)],i*3)
  }else if(cloth){
   const mix=smooth((y-.907)/.112)
   for(let c=0;c<3;c++){
    const k='rgb'[c]
    const tone=family==='Cotton'?.13+1.78*dye[k]:family==='Linen'?.36+4.4*dye[k]:.6+2.33*dye[k]
    tint[i*3+c]=(.58+denim[k]*1.26)*(1-mix)+tone*mix
   }
  }
 }
 if(skin||cloth){
  g.setAttribute('color',new T.BufferAttribute(tint,3));mat.vertexColors=true
  mat.bumpMap=mat.map;mat.bumpScale=skin?.00033:.00024
 }
 if(skin){
  // Body shape and face identity are independent of the animated controls.
  mat.roughness=.58
  mat.envMapIntensity=.45
  mat.color.set([0xffdcc5,0xf1e2ce,0xffe4c9,0xf1dfc5,0xd8c6b3,0xffdec2,0xf2dac6,0xf6d6bd,0xffdbc2,0xe3cab9][index])
 }
 if(hair){
  mat.transparent=false;mat.opacity=1;mat.alphaTest=name==='Lashes'?.22:.34
  mat.depthWrite=true;mat.side=T.DoubleSide
  mat.color.set(name==='Pony'?0x3a302b:0x4a3f39)
  mat.bumpMap=mat.map;mat.bumpScale=.00063;mat.roughness=.84
  if(index===4||index===9)mat.color.setRGB(2.2,2.05,1.85)
 }
 if(name==='Iris')dressResidentEyes(m,index)
 if(name==='BrowFibers'||name==='CloseDetail'){
  const hairTint=new T.Color(style[4])
  const grey=index===4||index===9
  if(name==='BrowFibers'){
   mat.side=T.DoubleSide;mat.vertexColors=true
   mat.color.setScalar(grey?2.3:.42).lerp(hairTint,.21)
  }else{
   mat.alphaTest=[.31,.23,.35,.24,.28,.26,.32,.37,.29,.24][index]
   mat.color.setScalar(grey?2:.45).lerp(hairTint,.26)
  }
 }
 if(family==='Shoes')mat.color.set(index%2?0x574339:0x7c664d)
 m.receiveShadow=true;m.frustumCulled=false
}
function tintResident(m,style,index){
 // Opt-in Blender Object custom property. An atlas uses ordinary UVs and
 // must bypass the original material-zone decoder and body deformation.
 if(m.userData.authoredPBR===true||m.userData.authoredPBR===1){
  m.material=Array.isArray(m.material)?m.material.map(v=>v.clone()):m.material.clone()
  m.receiveShadow=true
  m.frustumCulled=false
  return
 }
 if(typeof styleResidentDetail==='function'&&styleResidentDetail(m,style,index))return
 if(m.userData.canopyPortrait){
  fitPortrait(m,style,index)
  if(typeof finishResidentDetail==='function')finishResidentDetail(m,style,index)
  return
 }
 let [,skin,shirt,trousers,hair]=style
 const colors=[skin,skin,skin,hair,0x181515,0xcbb89d,0x92584a,shirt,shirt,0xccbb99,trousers,trousers,
  0x5e4331,0x312f2b,0xc49865,0x97693e,0x963d34,0x6d7741,index%2?0xa99369:0xb9a374,0x82765a,0x334c4b,0x423831,0xa3644d].map(n=>new T.Color(n))
 for(let [i,k] of [[1,.52],[2,1.06],[8,.62],[11,.65]])colors[i].multiplyScalar(k)
 let g=m.geometry=m.geometry.clone(),{position:p,color:c,uv}=g.attributes
 let zones=new Float32Array(p.count)
 for(let i=0;i<p.count;i++){
  let id=Math.floor(uv.getX(i)*32),col=colors[id],x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  let u=x+.59*z,v=y+.16*z
  let value=1+.058*sin(136*u+249*v)*cos(47*u-81*v)
  zones[i]=id
  let head=smooth((y-1.473)/.08),jaw=1-smooth((y-1.52)/.098)
  let faceX=.066*sin(index*2.6+.3)+jaw*.078*cos(index*3.1)
  let faceZ=.076*cos(index*3.4-.32)
  const waist=smooth((y-.7)/.22)*(1-smooth((y-1.08)/.31))
  const shoulder=smooth((y-1.12)/.17)*(1-smooth((y-1.37)/.09))
  const body=.106*cos(index*3.95+.49),breadth=.071*sin(index*1.37)
  const mass=waist*body+shoulder*breadth
  const shape=m.name==='GardenHat'?0:head
  const cheek=shape*Math.exp(-(((y-1.581)/.033)**2))*sin(index*4.6)*.039
  const nose=shape*smooth((z-.094)/.023)*.088*cos(index*2.5)
  if(m.name==='MarketBag'||m.name==='Apron'){
   // Legacy accessories arrive on a neutral form. Fit their straps to the
   // same torso profile as the portrait garments, including distant LODs.
   const cool=style[5].includes('Wave')||style[5].includes('Pony')
   const chest=smooth((y-.74)/.32)*(1-smooth((y-1.24)/.24))
   const scale=1+chest*(.086*cos(index*3.45+.6)-(cool?.077:0))
   const clearance=(m.name==='MarketBag'?.009:.004)*smooth((y-.87)/.22)*(1-smooth((y-1.34)/.12))
   p.setXYZ(i,x*scale,y,z*scale+clearance*clamp(z/.09,-1,1))
  }else p.setXYZ(i,x*(1+shape*faceX+mass+cheek),y,z*(1+shape*faceZ+mass*1.23+nose))
  if(id===7)value*=.84+.17*clamp((y-.9)/.41)
  if(id===10)value*=.74+.24*clamp((y-.07)/.32)
  if(id===0)value*=.88+.1*clamp(1.6*z+.68)+.036*cos(y*221+x*81)
  if(id===3)value*=.82+.15*cos(x*492+y*213)
  let rose=0
  if(id===0&&y>1.42){
   const spot=(a,b,w,h)=>Math.exp(-(((abs(x)-a)/w)**2+((y-b)/h)**2))
   if(z>0){
    value*=1-.27*spot(.034,1.614,.026,.014)-.14*spot(.017,1.56,.018,.013)-.12*spot(.011,1.53,.022,.008)
    rose=.136*spot(.047,1.585,.023,.015)+.07*spot(.003,1.573,.016,.009)
   }
   value*=.68+.32*smooth((y-1.468)/.049)
  }
  if(id===7&&abs(x)<.187)value*=.75+.25*smooth((1.45-y)/.092)
  c.setXYZ(i,col.r*value*(1+rose),col.g*value*(1-.61*rose),col.b*value*(1-.4*rose))
  uv.setXY(i,u*5.65,v*5.65)
 }
 m.material=std(0xffffff,{vertexColors:true,bumpMap:fabric,bumpScale:.00023,roughness:.89,envMapIntensity:.63})
 g.setAttribute('marketZone',new T.BufferAttribute(zones,1))
 m.material.customProgramCacheKey=()=> 'residentCloth2'
 m.material.onBeforeCompile=shader=>{
  shader.uniforms.weavePattern={value:[1,2,0,1,2,2,1,0,1,2][index]}
  shader.vertexShader='attribute float marketZone; varying float zone;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nzone=marketZone;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   if(zone<2.5||abs(zone-22.)<.45) roughnessFactor=.57;
   if(abs(zone-4.)<.45||abs(zone-5.)<.45) roughnessFactor=.31;
   if(abs(zone-3.)<.45) roughnessFactor=.72;
   if(abs(zone-14.)<.45) roughnessFactor=.42;
  `)
  shader.fragmentShader='uniform float weavePattern; varying float zone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(zone<2.5){
    float freckle=texture2D(bumpMap,vBumpMapUv*1.43).r-.5;
    diffuseColor.rgb*=vec3(1.+.143*freckle,1.+.19*freckle,1.+.231*freckle);
   }
   if(abs(zone-3.)<.45){
    float strand=texture2D(bumpMap,vBumpMapUv*vec2(.87,.17)).r;
    diffuseColor.rgb*=.72+.54*strand;
   }
   if(abs(zone-7.)<.45||abs(zone-18.)<.45||abs(zone-10.)<.45){
    vec2 grid=vBumpMapUv*3.7;
    float yarn=texture2D(bumpMap,vBumpMapUv).r;
    diffuseColor.rgb*=.83+.31*yarn;
    if(abs(zone-7.)<.45&&weavePattern>.5){
     vec2 fw=clamp(fwidth(grid)*.58,.014,.37);
     vec2 w=abs(fract(grid)-.5);
     vec2 bars=1.-smoothstep(vec2(.142)-fw,vec2(.142)+fw,w);
     vec2 lines=1.-smoothstep(vec2(.028)-fw,vec2(.028)+fw,abs(w-.237));
     float crossStripe=step(1.5,weavePattern);
     float shade=bars.y+bars.x*crossStripe;
     diffuseColor.rgb*=1.-.255*shade;
     diffuseColor.rgb+=vec3(.056,.049,.034)*(lines.y+lines.x*crossStripe);
    }
   }
  `)
 }
 m.receiveShadow=true
 m.frustumCulled=false
}
async function buildVillagers(){
 const asset=await glb('villager'),takes=residentTakes(asset)
 let mat=flat(0x09120d,{map:glow,depthWrite:false,transparent:true,opacity:.68})
 let shadowGeo=new T.PlaneGeometry(.92,.77).rotateX(-PI/2)
 makeResident=(town,id,route,style,list)=>{
  let figure=S.clone(asset.scene),root=group(scene)
  root.name=town.name+' / '+style[0]
  root.add(figure)
  let size=[.95,1.044,.969,1.012,.978,1.026,.948,1.004,.977,.991][id]
  figure.scale.set(size*(.977+.054*sin(id*8.9)),size,size)
  root.updateMatrixWorld(true)
  let selected=new Set(['Resident','ResidentFar','Iris','Lashes','Mouth','BrowFibers',...style[5].split(' ').filter(Boolean)]),skeleton,bones={},lod=[]
  for(const item of ['Linen','Stripe','Cotton','Shoes']){
   if(selected.has(item)&&figure.getObjectByName(item+'Far'))selected.add(item+'Far')
  }
  if(typeof addResidentDetail==='function')addResidentDetail(selected,figure,id)
  figure.traverse(o=>{
   if(o.isSkinnedMesh){
    o.visible=selected.has(o.name)
    if(!o.visible)return
    skeleton??=o.skeleton;o.skeleton=skeleton
    tintResident(o,style,id);lod.push(o)
    if(selected.has(o.name+'Far'))o.userData.lodBody=true
   }
   if(o.isBone){
    let inv=o.parent.getWorldQuaternion(new T.Quaternion()).invert()
    bones[o.name]={node:o,restWorld:o.getWorldQuaternion(new T.Quaternion()),base:o.quaternion.clone(),anchor:o.position.clone(),
     x:new V(1,0,0).applyQuaternion(inv),y:new V(0,1,0).applyQuaternion(inv),z:new V(0,0,1).applyQuaternion(inv)}
   }
  })
  lod.push(...NihonDress.make(lod.find(o=>o.name==='Resident'),id,!!style.bare))
  let shadow=mesh(root,shadowGeo,mat,0,.023,0)
  for(let s of [-1,1])mesh(shadow,shadowGeo,mat,s*.11,.003,.032).scale.set(.42,1,.67)
  const path=route.map(([x,z])=>new V(x,solidY(x,z),z))
  list.push({id,town,root,figure,shadow,path,size,bones,lod,eyes:lod.find(o=>o.name==='Iris'),face:lod.find(o=>o.name==='Resident'),playback:createResidentPlayer(figure,typeof residentPersonality==='function'?residentPersonality(takes,id,figure):takes),name:style.who||residentNames[id],speed:.76+.083*(id%4),tmp:new T.Quaternion()})
  const r=list[list.length-1]
  assembleResident(r)
  figure.rotation.y=PI // front on -Z, like every other character
  equipResident(r)
  return r
 }
 for(let [t,town] of settlementRoutes.entries())for(let [i,route] of town.routes.entries())makeResident(town,t*5+i,route,residentWardrobe[t*5+i],villagers)
 resetVillagers()
}
// Bake the fitted outfit into one indexed skin. The animation mixer has already
// bound the original, named shape channels. Keep those objects off-scene as
// controls so no animation tracks, face identities or expression timing change.
// The GLB layers all share the same bind space, weights and joint ordering.
function assembleResident(r){
 const geometry=new T.BufferGeometry(),materials=[],layers=[],rig=r.face.skeleton
 const vertexCount=r.lod.reduce((sum,o)=>sum+o.geometry.attributes.position.count,0)
 const indexCount=r.lod.reduce((sum,o)=>sum+o.geometry.index.count,0)
 const indices=vertexCount<65535?new Uint16Array(indexCount):new Uint32Array(indexCount)
 const fields={position:3,normal:3,color:3,uv:2,skinIndex:4,skinWeight:4}
 if(r.lod.some(o=>o.geometry.attributes.marketZone))fields.marketZone=1
 for(const [key,size] of Object.entries(fields)){
  const data=key==='skinIndex'?new Uint16Array(vertexCount*size):new Float32Array(vertexCount*size)
  if(key==='color')data.fill(1)
  const attr=new T.BufferAttribute(data,size)
  if(key==='position'||key==='normal')attr.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute(key,attr)
 }
 let first=0,start=0
 // Pack all deforming features together so GPU updates skip static clothing.
 const ordered=r.lod.slice().sort((a,b)=>Number(!!b.morphTargetInfluences)-Number(!!a.morphTargetInfluences))
 for(const o of ordered){
  const g=o.geometry,count=g.attributes.position.count,materialIndex=materials.length
  for(const [key,size] of Object.entries(fields)){
   const src=g.attributes[key],dst=geometry.attributes[key].array
   if(!src)continue
   if(src.itemSize===size&&!src.normalized&&!src.isInterleavedBufferAttribute)dst.set(src.array,first*size)
   else for(let i=0;i<count;i++){
    const offset=(first+i)*size
    dst[offset]=src.getX(i)
    if(size>1)dst[offset+1]=src.getY(i)
    if(size>2)dst[offset+2]=src.getZ(i)
    if(size>3)dst[offset+3]=src.getW(i)
   }
   // Share immutable UVs, colours, weights and static surfaces with the
   // detached controls. Only animated shapes need separate rest positions.
   const rest=o.morphTargetInfluences&&(key==='position'||key==='normal')
   if(!rest&&!o.userData.authoredPBR)g.setAttribute(key,new T.BufferAttribute(dst.subarray(first*size,(first+count)*size),size))
  }
  for(let i=0;i<g.index.count;i++)indices[start+i]=first+g.index.getX(i)
  const groups=[]
  if(Array.isArray(o.material)){
   materials.push(...o.material)
   for(const part of g.groups)groups.push({start:start+part.start,count:part.count,materialIndex:materialIndex+part.materialIndex})
  }else{
   materials.push(o.material)
   groups.push({start,count:g.index.count,materialIndex})
  }
  // Avoid a full-body GPU texture for every eyelid, nail and facial channel.
  // Only index the nonzero entries of Blender's relative shape deltas.
  const shapes=(o.morphTargetInfluences||[]).map((_,i)=>{
   const p=g.morphAttributes.position?.[i]?.array,n=g.morphAttributes.normal?.[i]?.array
   const changed=[]
   for(let k=0;k<3*count;k+=3)if(p&&(p[k]||p[k+1]||p[k+2])||n&&(n[k]||n[k+1]||n[k+2]))changed.push(k)
   return {p,n,indices:count*3<65536?new Uint16Array(changed):new Uint32Array(changed),weight:0}
  })
  layers.push({o,first,groups,shapes})
  first+=count;start+=g.index.count
 }
 geometry.setIndex(new T.BufferAttribute(indices,1))
 const body=new T.SkinnedMesh(geometry,materials)
 body.name='Resident'
 body.bind(rig,r.face.bindMatrix)
 body.receiveShadow=true;body.frustumCulled=false
 body.castShadow=r.lod.some(o=>o.castShadow)
 const parent=r.face.parent,donors=[]
 r.figure.traverse(o=>{if(o.isSkinnedMesh)donors.push(o)})
 for(const o of donors)o.removeFromParent()
 parent.add(body)
 r.suit={body,layers}
}
// Swap draw groups in place. Changing LOD allocates no new geometry or skin.
function selectResidentGroups(r){
 const {body,layers}=r.suit,groups=body.geometry.groups
 groups.length=0
 for(const layer of layers)if(layer.o.visible)for(const group of layer.groups)groups.push(group)
}
function updateResidentMorphs(r){
 const {body,layers}=r.suit,{position,normal}=body.geometry.attributes
 for(const {o,first,shapes} of layers){
  if(!o.visible||!shapes.length)continue
  let changed=false
  for(let i=0;i<shapes.length;i++)if(shapes[i].weight!==o.morphTargetInfluences[i]){
   shapes[i].weight=o.morphTargetInfluences[i];changed=true
  }
  if(!changed)continue
  // Always evaluate from the fitted rest pose. Repeated expressions must
  // return exactly to neutral, even after a long period at the far LOD.
  const source=o.geometry.attributes,offset=first*3
  const P=position.array,N=normal.array
  P.set(source.position.array,offset);N.set(source.normal.array,offset)
  for(const {p,n,indices,weight} of shapes)if(weight){
   for(let i=0;i<indices.length;i++){
    const j=indices[i],k=offset+j
    if(p){P[k]+=p[j]*weight;P[k+1]+=p[j+1]*weight;P[k+2]+=p[j+2]*weight}
    if(n){N[k]+=n[j]*weight;N[k+1]+=n[j+1]*weight;N[k+2]+=n[j+2]*weight}
   }
  }
  const length=source.position.count*3
  for(const attr of [position,normal]){
   // Pending writes are coalesced even if several simulation steps precede
   // the next draw, or the character temporarily leaves the camera's view.
   const range=attr.updateRanges[0]
   if(range){
    const end=max(offset+length,range.start+range.count)
    range.start=min(offset,range.start);range.count=end-range.start
   }else attr.addUpdateRange(offset,length)
   attr.needsUpdate=true
  }
 }
}
function resetVillagers(){
 welcomeUntil=0
 resetRefuge()
 for(let r of villagers){
  let i=[1,0,2,2,3,7,0,1,0,5][r.id]%r.path.length,start=r.path[i]
  r.next=(i+1)%r.path.length
  let dest=r.path[r.next]
  r.root.position.copy(start)
  r.root.rotation.y=faceAlong(dest.x-start.x,dest.z-start.z)
  Object.assign(r,{pace:0,gait:r.id*1.74,pause:r.id%3*.79,time:r.id*.43,cool:0,greeting:0,wave:0,watch:0})
  fieldRig.attach(r,'villager')
  resetResidentPlayer(r)
  r.root.visible=false
  poseResident(r,0)
 }
}
// Playback is sampled explicitly. The route drives stride phase while all
// residents can share the same immutable 60 Hz tracks from Blender.
const residentClips=['Idle','Walk','Greet','Visit','Startle','Flight','Shelter','Cover','Flinch','Settle']
function createResidentPlayer(figure,takes){
 const mixer=new T.AnimationMixer(figure),actions={},features={}
 function track(clip){
  const action=mixer.clipAction(clip)
  action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true
  action.setEffectiveWeight(0).play();action.paused=true
  return action
 }
 for(const take of takes){
  actions[take.name]=track(take.body)
  if(take.face)features[take.name]=track(take.face)
 }
 for(let name of residentClips)if(!actions[name])throw Error('Missing resident clip '+name)
 // Sample the eyelid closure from the artist's Idle animation on its own
 // clock during travel. This avoids one forced blink on every footfall.
 const lidClip=features.Idle?.getClip()
 const lidTrack=lidClip?.tracks.find(t=>t.name==='Lashes.morphTargetInfluences')
 const blink=lidTrack?.createInterpolant()
 const lids=[figure.getObjectByName('Resident'),figure.getObjectByName('Lashes')]
  .filter(o=>o?.morphTargetDictionary?.Blink!==undefined)
  .map(o=>({o,k:o.morphTargetDictionary.Blink,last:null}))
 const personal=lidClip?.name.startsWith('Idle · ')
 return {mixer,actions,features,personal,weights:{},target:{},ground:0,blink,lids,lidSpan:lidClip?.duration,
  blinkIndex:figure.getObjectByName('Lashes')?.morphTargetDictionary?.Blink,
  point:new V(),aim:new V(),q:new T.Quaternion(),eyeX:0,eyeY:0}
}
function resetResidentPlayer(r){
 let s=r.playback
 Object.assign(s,{eyeX:0,eyeY:0,speechRate:[1.03,.927,1.056,1.08,.952,.986,1.033,1.1,.933,.903][r.id],stride:(r.id*.373)%1,panic:0,previousPanic:0,waving:false,hello:0,ground:0,dominant:'Idle'})
 for(let name of residentClips)s.weights[name]=name==='Idle'?1:0
}
function residentLevel(r,level){
 const s=r.playback
 if(s.level===level)return
 s.level=level
 for(let o of r.lod)o.visible=o.name.endsWith('Far')?level===2:o.userData.lodBody?level!==2:
  o.userData.detailRange==='near'||o.name==='Lashes'||o.name==='Spectacles'?level===0:
  o.userData.detailRange==='mid'||o.name==='CloseDetail'||o.name==='Iris'?level<2:true
 selectResidentGroups(r)
}
function poseResident(r,look,dt=0){
 fieldRig.restore(r)
 let s=r.playback,{actions,target,weights}=s
 // Hysteresis keeps detail from flickering when a visitor stops at a boundary.
 const range=r.root.position.distanceToSquared(camera.position)
 const mid=r.behavior.profile.stats.near
 const level=range<(s.level===0?9:7)**2?0:range<(mid+(s.level===2?-1:2))**2?1:2
 residentLevel(r,level)
 for(let name of residentClips)target[name]=0
 let pace=r.hp?mix(r.pace,clamp(r.behavior?.speed??r.pace,0,r.pace*1.15),.44):0,run=smooth((pace-1.2)/1.9),travel=smooth(pace/.69)
 const stride=mix(.96,2.45,run)
 s.stride=(s.stride+dt*pace/(stride*r.size))%1
 if(r.panic>s.previousPanic+.035)s.panic=actions.Startle.getClip().duration
 s.previousPanic=r.panic
 s.panic=max(0,s.panic-dt)
 if(r.wave>.04&&!s.waving){s.waving=true;s.hello=0}
 if(r.wave<.01)s.waving=false
 s.hello+=dt
 if(!r.hp)target.Settle=1
 else if(r.mode==='shelter')target.Shelter=1
 else if(r.mode==='away'||r.mode==='surrender')target.Cover=1
 else{
  target.Greet=clamp(r.wave)*(1-travel)
  target.Walk=travel*(1-run)
  target.Flight=travel*run
  target[r.mode==='inside'||r.pause>.31?'Visit':'Idle']=(1-travel)-target.Greet
  for(let [key,gain] of [['Startle',smooth(s.panic/.19)],['Flinch',smooth(r.injured/.128)]]){
   if(!gain)continue
   for(let name of residentClips)target[name]*=1-gain
   target[key]=gain
  }
 }
 // Wounds and takedowns lower a resident through the authored crouch.
 const low=r.hp?clamp(max(r.lowPose||0,r.bleed?.low||0)):0
 if(low>.01){for(let name of residentClips)target[name]*=1-low;target.Cover+=low}
 const blend=1-Math.exp(-dt*((target.Startle||target.Flinch)?36:target.Settle?28:target.Shelter||target.Cover?11:15))
 let dominant='Idle'
 for(let name of residentClips)weights[name]=mix(weights[name],target[name],blend)
 for(let name of residentClips){
  const w=weights[name]
  if(w>weights[dominant])dominant=name
  let act=actions[name],duration=act.getClip().duration
  // A greeting is a bow: the face speaks, the arms stay at the sides.
  const bw=name==='Greet'?0:name==='Idle'?w+weights.Greet:w
  act.setEffectiveWeight(bw>.00008?bw:0)
  const face=s.features[name]
  // Let the longer Blender performance continue through ordinary walking
  // and pauses. Preserve most of each interacting pose and all urgent ones.
  let fw=w
  if(s.personal){
   if(name==='Walk')fw*=.42
   if(name==='Visit')fw*=.69
   if(name==='Idle')fw+=.58*weights.Walk+.31*weights.Visit
  }
  if(face)face.setEffectiveWeight(fw>.00008?fw:0)
  if(w<.00008&&fw<.00008)continue
  if(name==='Walk'||name==='Flight')act.time=s.stride*duration
  else if(name==='Greet')act.time=min(s.hello,duration)
  else if(name==='Startle')act.time=duration-s.panic
  else if(name==='Flinch')act.time=duration*(1-clamp(r.injured/.26))
  else if(name==='Settle')act.time=duration*r.fallen
  else act.time=(r.time*(.96+.008*r.id))%duration
  if(face){
   // Distinct lip timing, blinks and gaze beats. Preserve skeletal footfall
   // phase and lock a final expression to the last frame of a one-shot take.
   const cycle=act.time/duration
   if(name==='Greet')face.time=min(s.hello*s.speechRate,face.getClip().duration)
   else if(name==='Visit'||name==='Idle'||name==='Cover'||name==='Shelter')face.time=(r.time*s.speechRate+.713*r.id)%face.getClip().duration
   else face.time=duration*clamp(cycle+.34*(s.speechRate-1)*sin(PI*cycle))
  }
 }
 s.dominant=dominant
 // Restore the mixer samples before adding look and ground offsets. The
 // property mixer skips writes on consecutive frames of the same pose.
 if(s.cleanHead){r.bones.Head.node.quaternion.copy(s.cleanHead);r.bones.Chest.node.quaternion.copy(s.cleanChest);r.bones.Pelvis.node.position.y=s.cleanH}
 const eyes=r.eyes
 if(eyes&&s.sampleEye)for(let i=0;i<s.sampleEye.length;i++)eyes.morphTargetInfluences[i]=s.sampleEye[i]
 for(const lid of s.lids)if(lid.last!==null)lid.o.morphTargetInfluences[lid.k]=lid.last
 if(s.talkKeep?.length)TownLife.talkClean(r)
 s.mixer.update(0)
 if(s.blink&&s.blinkIndex!==undefined){
  const travelBlink=(weights.Walk+.72*weights.Flight)*s.blink.evaluate((r.time*s.speechRate+.713*r.id)%s.lidSpan)[s.blinkIndex]
  for(const lid of s.lids){
   lid.last=lid.o.morphTargetInfluences[lid.k]
   lid.o.morphTargetInfluences[lid.k]=max(lid.last,travelBlink)
  }
 }
 ;(s.cleanHead??=new T.Quaternion()).copy(r.bones.Head.node.quaternion)
 s.cleanH=r.bones.Pelvis.node.position.y
 ;(s.cleanChest??=new T.Quaternion()).copy(r.bones.Chest.node.quaternion)
 const bow=weights.Greet*smooth(s.hello/.55)*(1-smooth((s.hello-1.15)/.7))
 if(bow>.001){r.bones.Chest.node.quaternion.premultiply(r.tmp.setFromAxisAngle(r.bones.Chest.x,.46*bow));r.bones.Head.node.quaternion.premultiply(r.tmp.setFromAxisAngle(r.bones.Head.x,.24*bow))}
 let head=r.bones.Head
 if(look)head.node.quaternion.premultiply(r.tmp.setFromAxisAngle(head.y,look*.68))
 // 2.24: a resident you are talking to talks back with face, head and hands.
 if(r.talk&&typeof TownLife!=='undefined')TownLife.talkPose(r,dt)
 if(eyes?.morphTargetDictionary?.LookEast!==undefined){
  const values=eyes.morphTargetInfluences,dict=eyes.morphTargetDictionary
  s.sampleEye??=new Float32Array(values.length)
  s.sampleEye.set(values)
  if(r.root.visible&&level!==2&&r.hp){
   const weight=clamp(max(r.watch||0,r.wave||0))*clamp(1-weights.Startle-weights.Cover-weights.Shelter-weights.Flight)
   let tx=0,ty=0
   if(weight>.001){
    head.node.getWorldPosition(s.point)
    head.node.getWorldQuaternion(s.q)
    s.aim.copy(camera.position).sub(s.point).applyQuaternion(s.q.invert()).applyQuaternion(head.restWorld)
    s.aim.y-=.086*r.size;s.aim.z-=.068*r.size
    if(s.aim.z>.12){
     tx=weight*clamp(Math.atan2(s.aim.x,s.aim.z)/.262,-.92,.92)
     ty=weight*clamp(Math.atan2(s.aim.y,hypot(s.aim.x,s.aim.z))/.173,-.86,.86)
    }
   }
   const lag=1-Math.exp(-dt*(14+2.4*(r.id%4)))
   s.eyeX=mix(s.eyeX,tx,lag);s.eyeY=mix(s.eyeY,ty,lag)
   const x=clamp((values[dict.LookEast]-values[dict.LookWest])*(1-.88*weight)+s.eyeX,-1,1)
   const y=clamp((values[dict.LookHigh]-values[dict.LookLow])*(1-.81*weight)+s.eyeY,-1,1)
   values[dict.LookEast]=max(x,0);values[dict.LookWest]=max(-x,0)
   values[dict.LookHigh]=max(y,0);values[dict.LookLow]=max(-y,0)
  }
 }
 if(r.root.visible)updateResidentMorphs(r)
 if(r.hp&&r.root.visible){
  // The support plane changes on porches and forest roots. Only correct
  // contact height, preserving airborne frames and the authored pelvis arc.
  let gap=Infinity
  for(let side of ['L','R']){
   let p=r.bones['Foot'+side].node.getWorldPosition(s.foot??=new V())
   gap=min(gap,p.y-solidY(p.x,p.z)-.103*r.size)
  }
  let fix=clamp(-gap/r.size,-.066,.116)
  if(run>.48&&fix<0)fix=0
  s.ground=mix(s.ground,fix,1-Math.exp(-dt*25))
  r.bones.Pelvis.node.position.y+=s.ground
 }
 fieldRig.solve(r,dt,1.04)
}
function stepVillagers(dt){
 if(!villagers.length)return
 // During Mission 3 the town's people belong to the story.
 if(Mango.active){Mango.people(dt);return}
 let playerPos=player.root.position
 welcomeUntil=max(0,welcomeUntil-dt)
 for(let r of villagers){
  let {root,path,town}=r,p=root.position
  root.visible=p.distanceToSquared(playerPos)<(prefs.detail?64:45)**2
  const nearby=root.visible||!!(basin?.duo&&basinPeer.hp>0&&p.distanceToSquared(basinPeer.root.position)<52*52)
  if(stepResidentBody(r,dt))continue
  if(r.hp)fieldRig.step(r,dt)
  if(!root.visible&&r.dynamicFall)fieldRig.release(r)
  if(updateRefuge(r,dt,nearby))continue
  let goal=path[r.next],dx=goal.x-p.x,dz=goal.z-p.z,d=hypot(dx,dz)
  let rx=playerPos.x-p.x,rz=playerPos.z-p.z,near=hypot(rx,rz)
  r.pause=max(0,r.pause-dt);r.cool=max(0,r.cool-dt);r.greeting=max(0,r.greeting-dt)
  if(!d||d<.125){
   r.next=(r.next+1)%path.length
   r.pause=1.15+((r.id+r.next)%4)*.68
  }
  let turn=faceAlong(dx,dz),toward=faceAlong(rx,rz)
  if(near<2.78&&near>.2&&!r.cool&&!welcomeUntil&&!collapse&&!carrying&&player.hp>0&&!r.talk){
   let target=p.clone();target.y+=1.42*r.size
   let delta=target.sub(camera.position),range=delta.length()
   if(delta.normalize().dot(forward())>.66&&wallRay(camera.position,delta,range)>range-.11){
    r.greeting=2.58;r.cool=22;welcomeUntil=6.6
    if(toastTime<=0)toast(r.name+'  /  '+residentLines[r.id])
   }
  }
  if(r.greeting||r.talk||near<1.05)turn=toward
  let error=fieldRig.turn(r,turn,dt,6.3,5.9)
  let pace=(r.greeting||r.talk||r.pause||near<.9||abs(error)>1.26)?0:r.speed*residentStride(r)
  r.pace=fieldRig.pace(r,pace,dt)
  let x=p.x+dx/max(.001,d)*r.pace*dt,z=p.z+dz/max(.001,d)*r.pace*dt
  // Separation applies only to the resident, never to the player's input.
  function shift(peer,radius){
   let u=x-peer.x,v=z-peer.z,dist=hypot(u,v)
   if(dist>=radius)return
   if(dist<.001){x+=(r.id%2?1:-1)*dt;return}
   let factor=min(1.5*dt,radius-dist)/dist
   x+=factor*u;z+=factor*v
  }
  shift(playerPos,.78)
  for(let other of villagers)if(other!==r&&other.town===town)shift(other.root.position,.56)
  let [X,Z]=wallSlide(x,p.y,z,.204,1.63)
  p.set(X,solidY(X,Z),Z)
  r.gait+=dt*r.pace*4.99/r.size
  r.wave=mix(r.wave,smooth(r.greeting/.53),1-Math.exp(-dt*6.8))
  r.watch=mix(r.watch,near<3.7||r.talk?1:0,1-Math.exp(-dt*4.5))
  let glance=toward-root.rotation.y
  poseResident(r,r.watch*clamp(Math.atan2(sin(glance),cos(glance)),-.91,.91),dt)
 }
}
