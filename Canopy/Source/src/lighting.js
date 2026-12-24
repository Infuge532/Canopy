// Section 23.9 — all tier changes are local renderer state. The sun is the
// existing cached 64m coverage. A second, snapped orthographic projector only
// covers the near 16m. Both share one sun, one BRDF and one direct-light term.
// This integration is for the pinned Three r170 lights_fragment_begin chunk.
const canopyCloseLight=new T.DirectionalLight(0xffffff,0)
canopyCloseLight.castShadow=true
canopyCloseLight.shadow.mapSize.set(2048,2048)
Object.assign(canopyCloseLight.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:.2,far:65})
canopyCloseLight.shadow.camera.updateProjectionMatrix()
Object.assign(canopyCloseLight.shadow,{normalBias:.011,bias:-.00012,autoUpdate:false})
let lastCloseCell=''
{
 const code=T.ShaderChunk.lights_fragment_begin
 const start=code.indexOf('directionalLight = directionalLights[ i ];')
 const end=code.indexOf('}',start)
 if(start<0||end<0)throw Error('Canopy needs the r170 directional lighting chunk')
 const cascades=`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 2 && NUM_DIR_LIGHTS == 2
#if UNROLLED_LOOP_INDEX == 0
 directionalLight=directionalLights[0];
 getDirectionalLightInfo(directionalLight,directLight);
 if(receiveShadow && directLight.visible){
   vec4 coord=vDirectionalShadowCoord[1];
   vec3 edge=abs(coord.xyz/coord.w-0.5);
   float nearWeight=1.-smoothstep(.39,.495,max(max(edge.x,edge.y),edge.z));
   float result=1.;
   if(nearWeight<1.){
     directionalLightShadow=directionalLightShadows[0];
     result=getShadow(directionalShadowMap[0],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[0]);
   }
   if(nearWeight>0.){
     directionalLightShadow=directionalLightShadows[1];
     float inner=getShadow(directionalShadowMap[1],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,coord);
     result=mix(result,inner,nearWeight);
   }
   directLight.color*=result;
 }
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#endif
#else
`+code.slice(start,end)+'\n#endif\n'
 T.ShaderChunk.lights_fragment_begin=code.slice(0,start)+cascades+code.slice(end)
}
const canopyContact={value:new T.Vector4(0,-88,0,0)}
const canopyAir={value:new T.Vector2(1,.11)}
const canopySun={value:new V(-12,26,-19).normalize()}
function prepareCanopy(){
 updateAnkleContact();Foliage.light(sun)
 let p=camera.position
 if(player)canopyContact.value.set(player.root.position.x,player.root.position.y,player.root.position.z,1)
 else canopyContact.value.w=0
 // The existing survival light cycle supplies cool dawn moisture and dry noon.
 // Use the same phase for wind and shading on both clients without extra RNG.
 let sunHeight=basinLighting?.active?max(0,basinLighting.dir.y):.76
 let humidity=.085+.54*(1-smooth(sunHeight/.57))
 canopyAir.value.set(.82+humidity*.49,humidity)
 if(basinLighting?.active)canopySun.value.copy(basinLighting.dir)
 else canopySun.value.subVectors(sun.position,sun.target.position).normalize()
 let detail=ultra&&prefs.shade>=2048&&renderer.capabilities.maxTextures>=16
 let close=canopyCloseLight
 if(detail&&!close.parent){scene.add(close,close.target);lastCloseCell=''}
 if(!detail&&close.parent){
  scene.remove(close,close.target)
  close.shadow.map?.dispose();close.shadow.map=null
 }
 sun.shadow.autoUpdate=!detail
 if(!detail)return
 const far=renderer.shadowMap.needsUpdate||!sun.shadow.map
 const x=Math.round(p.x/3)*3,z=Math.round(p.z/3)*3,y=Math.round(p.y/4)*4
 const cell=x+','+z+','+y
 if(far||lastCloseCell!==cell||!close.shadow.map){
  lastCloseCell=cell
  close.target.position.set(x,y,z)
  close.position.subVectors(sun.position,sun.target.position).add(close.target.position)
  sun.shadow.needsUpdate=far
  close.shadow.needsUpdate=renderer.shadowMap.needsUpdate=true
 }
}
// Shared wind field for all procedural and scanned leaves. Work in world
// space, then convert the deflection back to the instance's local axes.
const propWash={value:new T.Vector4(0,0,0,0)}
const canopyUniforms='uniform vec4 propWash;uniform vec4 canopyContact;uniform vec2 canopyAir;\n'
function canopyBend(weight){
 return `
#ifdef USE_INSTANCING
 mat4 trunkSpace=modelMatrix*instanceMatrix;
 vec3 leaf=(trunkSpace*vec4(position,1.)).xyz;
 vec3 flex=leaf-canopyContact.xyz;
 float strain=${weight};
 float drift=dot(leaf.xz,vec2(.52,.25))-canopyClock*1.21;
 float gust=sin(drift)+.32*cos(drift*1.67+leaf.y*1.42);
 vec3 deflect=vec3(.023,.008,.012)*strain*canopyAir.x*gust;
 if(canopyContact.w>.5&&abs(flex.y-.69)<.98&&dot(flex.xz,flex.xz)<.73){
   float push=(1.-smoothstep(.12,.84,length(flex.xz)))*strain*smoothstep(-.08,.2,flex.y);
   deflect.xz+=normalize(flex.xz+vec2(.001))*push*.36;
   deflect.y-=push*.22;
 }
 if(propWash.w>.001){
   vec3 gap=leaf-propWash.xyz;
   gap.x-=sign(gap.x)*3.9;
   float falloff=1.-smoothstep(1.,11.6,length(gap*vec3(1.,1.,.54)));
   float force=strain*propWash.w*falloff*smoothstep(-4.,2.,gap.z);
   deflect+=force*vec3(.29*sign(gap.x)+.087*sin(drift*9.),-.13+.05*gust,.34+.06*cos(drift*12.));
 }
 mat3 axes=mat3(trunkSpace);
 transformed+=(deflect*axes)/max(vec3(.002),vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2])));
#endif
`
}
function wireCanopy(s){
 s.uniforms.propWash=propWash;s.uniforms.canopyContact=canopyContact;s.uniforms.canopyAir=canopyAir
 s.uniforms.canopyClock=leavesTime
 s.vertexShader=canopyUniforms+'uniform float canopyClock;\n'+s.vertexShader
 s.fragmentShader='uniform vec2 canopyAir;\n'+s.fragmentShader
}

// Reflection only needs the existing coarse silhouettes. Restore the exact
// same geometry before rendering shadows, recursive cameras and main view.
const mirrorGeometries=[]
function renderCanopyMirror(){
 for(let list of [habitatLOD,nearScans,grassPatches])for(let entry of list){
  const m=entry.m||entry.obj,low=entry.lo||entry.coarse
  if(!m.visible||!low||low===m.geometry)continue
  mirrorGeometries.push(m,m.geometry)
  m.geometry=low
 }
 try{renderer.render(scene,mirror)}
 finally{
  for(let i=0;i<mirrorGeometries.length;i+=2)mirrorGeometries[i].geometry=mirrorGeometries[i+1]
  mirrorGeometries.length=0
 }
}
// Evaluate screen-space occlusion, broad bloom and canopy scattering at half
// resolution, then combine in a single full-resolution ACES resolve. The alpha
// lane is view depth: resolve rejects the opposite side of a depth edge.
const canopyBuffer=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
const canopyQuad=new T.Scene()
const canopyGBuffer=new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:grade.uniforms,vertexShader:grade.vertexShader,
 fragmentShader:`
 varying vec2 v;
 uniform mat4 lightView;
 uniform vec2 lens,pixel;
 uniform vec3 sunVector;
 uniform sampler2D sunDepth,tex,depthMap;
 uniform float daylightGain;
 ${grade.fragmentShader.slice(grade.fragmentShader.indexOf('float distFor('),grade.fragmentShader.indexOf('void main(){'))}
 uniform vec4 mood;
 void main(){
   float raw=texture2D(depthMap,v).r;
   bool hand=raw<.47;
   float depth=distFor(raw);
   float noise=rng(gl_FragCoord.xy);
   vec2 axis=vec2(cos(noise*6.283),sin(noise*6.283));
   vec2 dv=vec2(pixel.x/pixel.y,1.);
   float radius=hand?.028:clamp(.147/max(.2,depth),.004,.069);
   mat2 rot=mat2(-.737,.676,-.676,-.737);
   float occ=0.,glow=0.;
   for(int i=0;i<12;i++){
     float f=(float(i)+.73)/12.;
     axis=rot*axis;
     vec2 du=axis*dv*f;
     float other=texture2D(depthMap,v+du*radius).r;
     float delta=(depth-distFor(other))/depth;
     if((other<.47)==hand){
       float nearOcc=smoothstep(.0005,.013,delta-.65*f*radius)*(1.-smoothstep(.048,.25,delta));
       occ+=nearOcc*(hand?.55:1.-smoothstep(9.,30.,depth));
     }
     vec3 c=texture2D(tex,v+du*.043).rgb;
     float g=min(4.,lum(c));
     glow+=g*smoothstep(.59,1.61,g);
   }
   float ao=clamp(1.-1.52*occ/12.,.5,1.);
   if(mood.x>.5&&!hand){
     // Each tap with the one opposite it: along any flat surface the two even
     // out exactly, so only real corners and creases darken.
     float o2=0.,rad=clamp(.3/max(.3,depth),.003,.1);
     for(int i=0;i<8;i++){
       float f=(float(i)+.4+.5*noise)/8.;axis=rot*axis;vec2 du=axis*dv*f*rad;
       float a=texture2D(depthMap,v+du).r,b=texture2D(depthMap,v-du).r;if(a<.47||b<.47)continue;
       float k=.5*depth*(1./distFor(a)+1./distFor(b))-1.,want=.05*f*min(1.,rad*depth*2.4);
       o2+=smoothstep(want*.25,want*2.4,k)*(1.-smoothstep(.35,1.1,k*depth/.3));
     }
     // A wider ring for what the sky cannot reach: under a crate, at the foot of a wall.
     float o3=0.,wide=clamp(.95/max(.6,depth),.012,.24);
     for(int i=0;i<7;i++){
       float f=(float(i)+.3+.6*noise)/7.;axis=rot*axis;vec2 du=axis*dv*f*wide;
       float a=texture2D(depthMap,v+du).r,b=texture2D(depthMap,v-du).r;if(a<.47||b<.47)continue;
       float k=.5*depth*(1./distFor(a)+1./distFor(b))-1.,want=.07*f*min(1.,wide*depth*1.3);
       o3+=smoothstep(want*.2,want*2.2,k)*(1.-smoothstep(.5,1.5,k*depth/.9));
     }
     ao=mix(1.,clamp(1.-1.1*o2/8.,.3,1.)*clamp(1.-.72*o3/7.,.42,1.),1.-smoothstep(14.,38.,depth));
   }
   float scatter=0.;
   if(!hand&&daylightGain>.01){
     vec3 ray=vec3((v*2.-1.)*lens,-1.);
     float lengthView=min(depth,25./length(ray));
     vec3 stepView=mat3(lightView)*ray*(lengthView/14.);
     vec3 at=lightView[3].xyz+stepView*noise;
     float sunlight=0.;
     for(int j=0;j<14;j++){
       float sampleZ=dot(texture2D(sunDepth,at.xy),vec4(.99609375,.003890991,.0000152,.0000000596));
       float bound=max(abs(at.x-.5),abs(at.y-.5));
       sunlight+=step(at.z,sampleZ)*(1.-smoothstep(.445,.496,bound));
       at+=stepView;
     }
     float facing=pow(max(0.,dot(normalize(ray),sunVector)),3.);
     scatter=sunlight*lengthView*(.000123+.00091*facing)*daylightGain;
   }
   gl_FragColor=vec4(ao,glow/12.,scatter,depth);
 }`})
mesh(canopyQuad,new T.PlaneGeometry(2,2),canopyGBuffer)
const prevCanopyLook=new V(),canopyLookDelta=new V()
let prevCanopyTime=-1
function resolveCanopy(){
 const u=grade.uniforms
 u.submerged.value=stride.deep||camera.position.y<-.01&&bank(camera.position.x,camera.position.z)<.15?smooth((.06-camera.position.y)/.175):0
 u.damageLens.value=smooth(hurt/.67)*prefs.motion
 u.daylightGain.value=basinLighting?.active?smooth(basinLighting.dir.y/.54):1
 const bodyMode=camStyle()===2
 const fatigue=bodyMode&&player&&state==='play'?smooth(1-player.hp/42):0
 u.wearCam.value.set(+bodyMode,fatigue,+(camStyle()===0),u.daylightGain.value*(mount.room?0:1))
 u.wearLens.value.set(optics.distortion,optics.aberration,optics.grain,0)
 if(bodyMode&&!MapMood.on())u.expose.value*=mount.adaptation
 u.lensBlur.value=Number(!!prefs.blur)
 let dt=now-prevCanopyTime
 let drift=u.angular.value.set(0,0)
 if(prefs.blur&&dt>.001&&dt<.09&&prefs.motion&&state==='play'){
  canopyLookDelta.copy(prevCanopyLook).transformDirection(camera.matrixWorldInverse)
  if(canopyLookDelta.z<-.96)
   drift.set(canopyLookDelta.x/u.lens.value.x,canopyLookDelta.y/u.lens.value.y)
    .multiplyScalar(.00184*prefs.motion/dt).clampLength(0,.009)
 }
 camera.getWorldDirection(prevCanopyLook);prevCanopyTime=now
 if(!prefs.cinematic)return
 const w=Math.ceil(film.width/2),h=Math.ceil(film.height/2)
 if(canopyBuffer.width!==w||canopyBuffer.height!==h)canopyBuffer.setSize(w,h)
 u.contactTex.value=canopyBuffer.texture
 renderer.setRenderTarget(canopyBuffer);renderer.render(canopyQuad,flatCam)
 renderer.setRenderTarget(null)
}

// A single draw for all nearby moving contacts, reusing the actual rigged
// ankle positions so a foot lifts cleanly away from its footprint on stairs.
const ankleContact=new T.InstancedMesh(
 new T.PlaneGeometry(.39,.53).rotateX(-PI/2),
 new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  vertexShader:`
  varying vec2 q;
  varying float density;
  void main(){
   q=uv*2.-1.;density=instanceColor.r;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
  varying vec2 q;
  varying float density;
  void main(){
   float falloff=max(0.,1.-dot(q,q));
   gl_FragColor=vec4(.002,.004,.002,density*falloff*falloff);
  }`
 }),64)
ankleContact.frustumCulled=false
ankleContact.visible=false
ankleContact.renderOrder=-1
scene.add(ankleContact)
const contactJoint=new V(),contactMatrix=new T.Matrix4(),contactShade=new T.Color()
function updateAnkleContact(){
 ankleContact.count=0
 function stamp(a){
  if(!a?.feet||!a.root.visible||!a.skin.visible||a.root.position.distanceToSquared(camera.position)>196)return
  for(let foot of a.feet){
   if(!foot||ankleContact.count>=64)continue
   foot.getWorldPosition(contactJoint)
   let {x,y,z}=contactJoint,h=stairY(x,z,y)
   if(h<0||y<h-.1||y>h+.38)continue
   let opacity=(1-smooth((y-h-.109)/.266))*.54
   contactShade.setRGB(opacity,0,0)
   contactMatrix.makeRotationY(a.root.rotation.y)
   contactMatrix.setPosition(x,h+.016,z)
   ankleContact.setMatrixAt(ankleContact.count,contactMatrix)
   ankleContact.setColorAt(ankleContact.count++,contactShade)
  }
 }
 for(let a of actors)stamp(a)
 stamp(basinPeer)
 ankleContact.visible=ankleContact.count>0
 if(ankleContact.visible){
  ankleContact.instanceMatrix.needsUpdate=ankleContact.instanceColor.needsUpdate=true
 }
}

// START GENERATED ACES
/* pmndrs postprocessing 6.39.6 ToneMappingEffect (Zlib)
Adapted to the combined Canopy film resolve.
Copyright © 2015 Raoul van Rüschen

This software is provided 'as-is', without any express or implied warranty. In
no event will the authors be held liable for any damages arising from the use of
this software.

Permission is granted to anyone to use this software for any purpose, including
commercial applications, and to alter it and redistribute it freely, subject to
the following restrictions:

1. The origin of this software must not be misrepresented; you must not claim
   that you wrote the original software. If you use this software in a product,
   an acknowledgment in the product documentation would be appreciated but is
   not required.

2. Altered source versions must be plainly marked as such, and must not be
   misrepresented as being the original software.

3. This notice may not be removed or altered from any source distribution.

*/
grade.fragmentShader="#define TONE_MAPPING_MODE 6\n#define toneMapping(texel) ACESFilmicToneMapping(texel)\n#include <tonemapping_pars_fragment>\nuniform float whitePoint;\n#if TONE_MAPPING_MODE == 2 || TONE_MAPPING_MODE == 3\nuniform float middleGrey;\n#if TONE_MAPPING_MODE == 3\nuniform lowp sampler2D luminanceBuffer;\n#else\nuniform float averageLuminance;\n#endif\nvec3 Reinhard2ToneMapping(vec3 color){color*=toneMappingExposure;float l=luminance(color);\n#if TONE_MAPPING_MODE == 3\nfloat lumAvg=unpackRGBAToFloat(texture2D(luminanceBuffer,vec2(0.5)));\n#else\nfloat lumAvg=averageLuminance;\n#endif\nfloat lumScaled=(l*middleGrey)/max(lumAvg,1e-6);float lumCompressed=lumScaled*(1.0+lumScaled/(whitePoint*whitePoint));lumCompressed/=(1.0+lumScaled);return clamp(lumCompressed*color,0.0,1.0);}\n#elif TONE_MAPPING_MODE == 4\n#define A 0.15\n#define B 0.50\n#define C 0.10\n#define D 0.20\n#define E 0.02\n#define F 0.30\nvec3 Uncharted2Helper(const in vec3 x){return((x*(A*x+C*B)+D*E)/(x*(A*x+B)+D*F))-E/F;}vec3 Uncharted2ToneMapping(vec3 color){color*=toneMappingExposure;return clamp(Uncharted2Helper(color)/Uncharted2Helper(vec3(whitePoint)),0.0,1.0);}\n#endif\nvoid mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){\n#if TONE_MAPPING_MODE == 2 || TONE_MAPPING_MODE == 3\noutputColor=vec4(Reinhard2ToneMapping(inputColor.rgb),inputColor.a);\n#elif TONE_MAPPING_MODE == 4\noutputColor=vec4(Uncharted2ToneMapping(inputColor.rgb),inputColor.a);\n#else\noutputColor=vec4(toneMapping(inputColor.rgb),inputColor.a);\n#endif\n}\n"+grade.fragmentShader
