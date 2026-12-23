// Close-up layers authored on the same skeleton as the base portrait.
// The primary hair cards and skin remain present at every detail level.
function addResidentDetail(selected,figure,id){
 selected.add('Fingernails')
 for(const name of ['Crop','Twist','Pony','Wave'])if(selected.has(name))selected.add(name+'Fiber')
}
function styleResidentDetail(m,style,index){
 if(m.name==='Fingernails'||m.name.endsWith('Fiber'))m.userData.detailRange='near'
 // fitPortrait applies the same body proportions to the nail beds and
 // hairline as to the underlying morphs. Preserve its geometry pass.
 return false
}
function finishResidentDetail(m,style,index){
 const name=m.name,family=name.replace(/Far$/,''),mat=m.material
 if(family==='Resident'){
  mat.roughness=mat.roughnessMap?1:.58
  mat.envMapIntensity=.48
  if(name==='Resident'){
   if(mat.normalMap){
    mat.normalMap.wrapS=mat.normalMap.wrapT=T.RepeatWrapping
    mat.normalMap.needsUpdate=true
   }
   mat.customProgramCacheKey=()=> 'canopySkinDetail22'
   mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     #ifdef USE_NORMALMAP_TANGENTSPACE
      // Fine relief follows the skin's undeformed atlas. Mip filtering
      // and an explicit distance fade keep the close detail from sparkling.
      vec2 detailUv=vNormalMapUv*7.0;
      float poreFade=1.-smoothstep(0.52,3.6,length(vViewPosition));
      vec2 pore=(texture2D(normalMap,detailUv).xy*2.-1.)*normalScale;
      normal=normalize(normal+tbn*vec3(pore*.62*poreFade,0.));
      roughnessFactor=clamp(roughnessFactor+.18*length(pore)*poreFade,.31,.91);
     #endif
    `).replace('#include <lights_fragment_end>',`
     #include <lights_fragment_end>
     float edgeSoftness=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);
     reflectedLight.indirectDiffuse*=vec3(1.0,.99,.98)+vec3(.17,.074,.036)*edgeSoftness;
    `)
   }
  }
  if(typeof uniqueResidentSkin==='function'){
   if(name==='Resident')uniqueResidentSkin(m,index)
   else if(maps['portrait'+NihonDress.portrait[index]]){
    // Keep the same complexion and UV island on the decimated mesh.
    mat.color.setRGB(...residentTone(index))
    mat.map=mat.bumpMap=preparePortraitMap(maps['portrait'+NihonDress.portrait[index]].clone(),index)
   }
  }
  return
 }
 if(name==='Fingernails'){
  // Vertex pigment defines the pale free edge, lunula and pink nail bed.
  mat.vertexColors=!!m.geometry.attributes.color
  mat.color.set(style[1]).lerp(new T.Color(0xffeee5),.46)
  mat.roughness=.357+.046*sin(index*2.49);mat.envMapIntensity=.52
  return
 }
 if(name.endsWith('Fiber')){
  mat.vertexColors=!!m.geometry.attributes.color
  // The workbench defaults to dark chestnut, encoded in the fibre
  // pigment itself. Replace that tint while preserving strand contrast.
  const dye=m.userData.fiberDye||[1,1,1]
  mat.color.set(style[4]).multiplyScalar(1.15)
  mat.color.r/=dye[0];mat.color.g/=dye[1];mat.color.b/=dye[2]
  mat.side=T.DoubleSide;mat.envMapIntensity=.49
  return
 }
 if(['Pony','Crop','Twist','Wave'].includes(name)){
  // Blend the painted alpha cards into the fitted perimeter. Colour
  // variation derives from position, so adjacent UV seams stay continuous.
  const g=m.geometry,p=g.attributes.position,colors=new Float32Array(3*p.count)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const crown=smooth((y-1.57)/.182)
   const strand=.54*sin(187*x+68*z+23*y+index)+.46*sin(390*x+39*y+72*z)
   const pigment=.766+.26*crown+.117*strand
   colors.set([pigment,pigment*(1-.036*strand),pigment*(1-.064*strand)],i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));mat.vertexColors=true
  mat.roughness=.708;mat.bumpScale=.00039;mat.envMapIntensity=.56
  mat.alphaTest=name==='Pony'?.29:.31
  mat.customProgramCacheKey=()=> 'canopyHairDetail22'
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor-.23*(diffuseColor.r-.19),.49,.79);
   `)
  }
  return
 }
 if(['Linen','Stripe','Cotton'].includes(family)){
  mat.roughness=mat.roughnessMap?1:.81;mat.envMapIntensity=.52
  if(name===family){
   mat.customProgramCacheKey=()=> 'canopyGarmentDetail22'
   mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     #ifdef USE_MAP
      vec2 yarn=vMapUv*vec2(2160.,3570.);
      float weaveFade=1.-smoothstep(.52,2.83,length(fwidth(yarn)));
      float stitch=sin(yarn.x)*cos(yarn.y)*weaveFade;
      diffuseColor.rgb*=1.+.066*stitch;
      roughnessFactor=clamp(roughnessFactor+.048*stitch,.58,.99);
     #endif
    `)
   }
  }
 }
}
