// A single mark shared by the layers of one costume. Rest coordinates stay
// attached to the skinned triangles, including across the texture's UV seams.
function fitClothFX(a,mat){
  const fx=a.clothFX??={
    origin:{value:new V()},axis:{value:new T.Vector2(0,1)},
    phase:{value:new T.Vector4(0,0,0,0)},active:false,
    // Bullet wound stains (bloodFX.js): rest position and spread, count and wetness.
    wounds:{value:Array.from({length:6},()=>new T.Vector4())},woundState:{value:new T.Vector2()},
    // Blast burns (gibs.js): how charred, and how hot the embers still are.
    burn:{value:new T.Vector2()}
  }
  mat.customProgramCacheKey=()=>'canopy-cloth-v3'
  mat.onBeforeCompile=s=>{
    s.uniforms.clothOrigin=fx.origin
    s.uniforms.clothAxis=fx.axis
    s.uniforms.clothPhase=fx.phase
    s.uniforms.detailDye=costumeDye
    s.uniforms.clothWounds=fx.wounds
    s.uniforms.clothWoundState=fx.woundState
    s.uniforms.clothBurn=fx.burn
    s.vertexShader='uniform vec3 clothOrigin; uniform vec2 clothAxis; varying vec3 clothDelta,clothBind;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
clothBind=position;
vec3 clothRest=position-clothOrigin;
clothDelta=vec3(dot(clothRest.xz,vec2(clothAxis.y,-clothAxis.x)),clothRest.y,dot(clothRest.xz,clothAxis));`)
    s.fragmentShader=clothPrelude+s.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n'+clothFinish+bloodStainGLSL)
  }
}

function clearClothFX(a){
  if(!a.clothFX)return
  a.clothFX.active=false
  a.clothFX.phase.value.set(0,0,0,0)
}
function startClothFX(a,restPoint){
  const fx=a.clothFX
  if(!fx)return
  fx.origin.value.copy(restPoint)
  const axis=fx.axis.value.set(restPoint.x,restPoint.z)
  if(axis.lengthSq()<1e-6)axis.set(0,1)
  else axis.normalize()
  fx.age=0
  fx.release=null
  fx.active=true
  tickClothFX(a,0)
}
function releaseClothFX(a){
  const fx=a.clothFX
  if(fx?.active&&fx.release===null)fx.release=0
}
function tickClothFX(a,dt){
  const fx=a.clothFX
  if(!fx?.active)return
  fx.age+=dt
  if(fx.release!==null)fx.release+=dt
  const t=fx.release??0
  // Visibility, spread, tension along the seam, and damp sheen.
  fx.phase.value.set(smooth(fx.age/.12),.26*smooth(fx.age/.45)+.74*(1-Math.exp(-t*1.65)),
    smooth(t/.16),1-smooth((t-1.5)/10))
  if(t>=12)fx.active=false
}

const clothPrelude=`
uniform vec4 clothPhase;
uniform float detailDye;
uniform vec4 clothWounds[6];
uniform vec2 clothWoundState,clothBurn;
varying vec3 clothDelta,clothBind;
float clothHash(vec2 p){
  vec3 k=fract(p.xyx*vec3(.1031,.1030,.0973));
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}
float clothNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(clothHash(i),clothHash(i+vec2(1.,0.)),f.x),
             mix(clothHash(i+vec2(0.,1.)),clothHash(i+1.),f.x),f.y)-.5;
}
`
const clothFinish=`
// Dyed canvas varies in model space, so the mottling follows a moving arm
// and remains in the same place through a transfer to a new skeleton.
vec2 textileUV=clothBind.xy+clothBind.z*vec2(.67,-.43);
float textilePx=length(fwidth(textileUV));
if(textilePx<.008){
 float nearFabric=1.-smoothstep(.003,.008,textilePx);
 float yarn=sin(textileUV.x*2324.)*cos(textileUV.y*2131.);
 float twill=sin(1180.*(textileUV.y+.47*textileUV.x));
 float micro=(1.-smoothstep(.0009,.0026,textilePx))*(.15*yarn+.071*twill);
 float fade=clothNoise(textileUV*28.)+.43*clothNoise(textileUV*91.);
 float dye=smoothstep(-.27,.24,fade);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.84+.29*dye+micro),nearFabric);
 diffuseColor.rgb+=nearFabric*(.0012+.0039*dye*dye);
 roughnessFactor=clamp(roughnessFactor+nearFabric*(micro*.24-.073*dye),.23,.99);
}
if(clothPhase.x>0.){
  vec2 patchP=clothDelta.xy;
  float px=clamp(length(fwidth(patchP))*.48,.0006,.006);
  float layer=clothPhase.x*(1.-smoothstep(.045,.097,abs(clothDelta.z)));
  float spread=clothPhase.y;
  float grain=clothNoise(patchP*220.);
  float irregular=clothNoise(patchP*39.)+.4*grain;
  vec2 radius=vec2(.016,.013)+vec2(.086,.104)*spread;
  vec2 offset=patchP+vec2(.012,.049)*spread;
  float edge=length(offset/radius)+.28*irregular+.1*grain;
  float dye=layer*(1.-smoothstep(.69,1.05,edge));
  float damp=dye*clothPhase.w*(1.-smoothstep(.22,.88,edge));
  vec3 textile=diffuseColor.rgb;
  vec3 burgundy=mix(textile*.72,textile*vec3(.56,.134,.2)+vec3(.106,.006,.015)*(.9+.25*irregular),detailDye);
  diffuseColor.rgb=mix(textile,burgundy,dye*.94);
  roughnessFactor=mix(roughnessFactor,.37+.13*grain,damp);

  // A short diagonal split has a dark textile backing and raised loose yarn.
  vec2 seam=mat2(.80,-.60,.60,.80)*patchP;
  float taper=1.-smoothstep(.007,.032+.011*clothPhase.z,abs(seam.x));
  float across=seam.y+.0035*clothNoise(vec2(seam.x*124.,5.))+.0016*grain;
  float gap=abs(across)-(.0028+.0032*clothPhase.z)*taper;
  float body=layer*taper;
  float backing=body*(1.-smoothstep(-px,px,gap));
  float rim=body*(1.-smoothstep(px,px+.004,abs(gap-.0018)));
  float yarn=smoothstep(-.18,.31,grain+.14*sin(1750.*seam.x));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.004,.005),backing);
  diffuseColor.rgb+=vec3(.27,.202,.125)*rim*(.16+.78*yarn);
  roughnessFactor=mix(roughnessFactor,.92,max(backing,rim));

  // Derive the small fabric ridges from the same mask as the color pass.
  float relief=.0016*rim-.0014*backing;
  vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
  vec3 u=cross(dy,normal),v=cross(normal,dx);
  float area=dot(dx,u);
  vec3 slope=dFdx(relief)*u+dFdy(relief)*v;
  normal=normalize(normal-sign(area)*slope/max(abs(area),1e-7));
}
`

// Detached uniforms preserve the captured garment when the original actor
// is reused. Deform the cloth only, never the skeleton or its floor contacts.
function drapeSuit(o,a){
 // A resident stays down, so the kept body goes on using its burns and stains.
 if(a.villager){o.villager=a.name;o.clothFX=a.clothFX}
 const motion=o.fabric={value:new T.Vector4(0,0,0,0)}
 o.drapeMaterials=[]
 o.root.traverse(m=>{
  if(!m.isSkinnedMesh||m.userData.fxPart)return
  if(m.userData.slots){
   m.material=m.material.map((mat,i)=>{
    const slot=m.userData.slots[i]
    if(drapeLayers.has(slot))return drapeLayer(mat)
    if(!patrolMaskParts.has(slot))return mat
    let copy=mat.clone();o.drapeMaterials.push(copy);return copy
   })
   linkPatrolSlots(m)
  }else if(drapeLayers.has(m.name))m.material=drapeLayer(m.material)
 })
 function drapeLayer(original){
  let mat=original.clone()
  o.drapeMaterials.push(mat)
  fitClothFX(o,mat)
  const costume=mat.onBeforeCompile
  mat.customProgramCacheKey=()=> 'canopy-detached-cloth-v4'
  mat.onBeforeCompile=shader=>{
   costume(shader)
   shader.uniforms.fabricTime=leavesTime
   shader.uniforms.fabricMotion=motion
   shader.vertexShader='uniform float fabricTime; uniform vec4 fabricMotion;\n'+
    shader.vertexShader.replace('#include <skinning_vertex>',`
     #include <skinning_vertex>
     vec3 fabricWorld=(modelMatrix*vec4(transformed,1.)).xyz;
     float clothFree=smoothstep(.024,.144,fabricWorld.y-fabricMotion.y);
     float hem=smoothstep(.29,.64,position.y)*(1.-smoothstep(1.4,1.55,position.y));
     float gustPhase=fabricTime*1.3+fabricMotion.w;
     float ripple=sin(gustPhase*3.1+position.y*29.+position.z*17.)
                 +.32*sin(gustPhase*5.1+position.x*36.-position.y*16.);
     float crease=sin(position.y*56.+position.x*17.+fabricTime*21.);
     float offset=clothFree*hem*(fabricMotion.x*ripple+fabricMotion.z*crease);
     transformed+=objectNormal*offset;
    `)
  }
  return mat
 }
 if(o.clothFX&&a.clothFX)for(let key of ['origin','axis','phase'])o.clothFX[key].value.copy(a.clothFX[key].value)
 copyStains(o,a);copyCut(o,a)
}
function moveDrape(o,dt,held=false){
 if(!o.fabric)return
 let v=o.fabric.value,p=o.root.position
 let gust=leavesTime.value*1.3+p.x*.8+p.z*.44
 let near=held||camera.position.distanceToSquared(p)<144
 let flutter=near?(.0028+.00175*sin(gust)+.0011*cos(gust*2.64)):0
 let exposure=held?.7:o.covered?.13:1
 let passer=held?0:clamp(1-camera.position.distanceTo(p)*.38)*clamp(player.vel.length()*.29)
 let sag=held?-.99:o.floorY??p.y
 v.x=mix(v.x,flutter*exposure+passer*.005,1-Math.exp(-dt*9))
 v.y=sag
 v.z*=Math.exp(-dt*4.1)
 if(!held)v.w=p.x*.8+p.z*.44
}

const costumeDye={value:0}
