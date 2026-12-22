// Survival uses the existing sky dome, fog and light rig. Keep the shadow
// projector fixed relative to streamed terrain so its map can stay cached.
const isleSky={value:0}
let basinLighting=null
function makeBasinLighting(){
const dome=skyGroup.children.find(o=>o.material.map===maps.sky)
const sunArt=skyGroup.children.filter(o=>o!==dome).map(o=>[o,o.visible])
const dir=new V(),tint=new T.Color(),horizon=new T.Color()
const sky=new T.ShaderMaterial({
side:T.BackSide,depthWrite:false,
uniforms:{panorama:{value:maps.sky},sunDirection:{value:dir},mist:{value:horizon},
day:{value:1},amber:{value:0},night:{value:0},isle:isleSky},
vertexShader:`
varying vec2 skyUV;
varying vec3 skyRay;
void main(){
 skyUV=uv;
 skyRay=mat3(modelMatrix)*position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,
fragmentShader:`
uniform sampler2D panorama;
uniform vec3 sunDirection,mist;
uniform float day,amber,night,isle;
varying vec2 skyUV;
varying vec3 skyRay;
void main(){
 vec3 ray=normalize(skyRay);
 vec3 cloud=texture2D(panorama,skyUV).rgb;
 float height=smoothstep(-.06,.75,ray.y);
 float proximity=dot(ray,sunDirection);
 float haze=1.-smoothstep(-.04,.37,ray.y);
 float cover=clamp(dot(cloud,vec3(.22,.68,.10)),0.,1.);
 vec3 blue=mix(vec3(.025,.064,.126),vec3(.004,.011,.034),height);
 blue+=cloud*vec3(.026,.041,.074);
 vec3 dusk=mix(vec3(.69,.215,.09),vec3(.038,.066,.15),smoothstep(-.1,.49,ray.y));
 dusk+=mix(vec3(.12,.06,.07),vec3(.72,.35,.13),max(0.,proximity))*cover;
 vec3 col=mix(blue,cloud,day);
 col=mix(col,dusk,amber*.9);
 col=mix(col,mist,haze*.66);
 float solar=distance(ray,sunDirection);
 float moon=distance(ray,-sunDirection);
 float up=smoothstep(-.035,.04,ray.y);
 vec3 sunlight=mix(vec3(1.,.87,.60),vec3(1.,.46,.14),amber);
 col+=up*sunlight*(3.*(1.-smoothstep(.020,.024,solar))+.33*exp(-solar*10.)+.69*exp(-solar*39.));
 float lunarDisc=1.-smoothstep(.022,.025,moon);
 float maria=texture2D(panorama,vec2(.6,.5)+(ray+sunDirection).xy*5.).r;
 col+=up*night*vec3(.57,.74,1.)*(lunarDisc*(.81+.43*maria)+.16*exp(-moon*16.)+.27*exp(-moon*62.));
 // Two ridgelines soften the streaming horizon. Directional coordinates keep
 // silhouettes continuous through camera turns and the panorama seam.
 if(ray.y<.3&&isle<.5){
  vec2 d=normalize(ray.xz+vec2(.00001));
  float spine=.124+.066*sin(d.x*11.+d.y*6.)+.052*sin(d.y*19.-3.*d.x);
  float angle=atan(d.x,d.y);
  float crag=abs(sin(113.*angle+.6*sin(17.*angle)))+.58*abs(sin(247.*angle))+.31*abs(cos(487.*angle));
  float cut=.015*sin(d.x*48.+d.y*37.)+.009*sin(d.y*99.-d.x*75.)+.011*(crag-1.);
  float ridge=.052+.039*sin(d.y*12.+d.x*15.)+.024*cos(d.x*22.-d.y*29.)-.006*crag;
  float farRange=1.-smoothstep(spine+cut-.004,spine+cut+.004,ray.y);
  float foot=1.-smoothstep(ridge-cut-.005,ridge-cut+.006,ray.y);
  float fade=smoothstep(-.09,.115,ray.y);
  col=mix(col,mist*vec3(.79,.86,.89),farRange*.93);
  col=mix(col,mist*vec3(.48,.62,.68),foot*.73);
  col=mix(mist,col,.25+.75*fade);
 }
 if(isle>.5){
  // Open sea all round: a clean horizon with two far islands on it.
  vec2 d=normalize(ray.xz+vec2(.00001));float a=atan(d.x,d.y);
  float hills=max(.030*exp(-pow((a-1.1)*5.,2.))+.012*exp(-pow((a-1.42)*9.,2.)),.041*exp(-pow((a+2.2)*6.,2.))+.017*exp(-pow((a+1.8)*8.,2.)));
  hills+=(.004*sin(a*60.)+.002*sin(a*141.))*step(.004,hills);
  col=mix(col,mist*vec3(.80,.87,.93),(1.-smoothstep(hills-.0015,hills+.0015,ray.y))*step(.003,hills)*.75);
  col=mix(mist,col,smoothstep(-.012,.05,ray.y));
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`})
// One static point batch. Local random state leaves world generation alone.
let starSeed=92741
const random=()=>((starSeed=(Math.imul(starSeed,1664525)+1013904223)>>>0)/4294967296)
let positions=[],colors=[]
for(let i=0;i<1280;i++){
let y=.09+.91*random(),r=sqrt(1-y*y),angle=random()*TAU
let power=(.14+random()**5*1.7)*smooth((y-.09)/.24)
positions.push(101*r*cos(angle),101*y,101*r*sin(angle))
colors.push(power*(.72+random()*.35),power*.88,power)}
const stars=new T.Points(new T.BufferGeometry()
.setAttribute('position',new T.Float32BufferAttribute(positions,3))
.setAttribute('color',new T.Float32BufferAttribute(colors,3)),
new T.PointsMaterial({map:glow,vertexColors:true,size:2.3,sizeAttenuation:false,
fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
stars.frustumCulled=false
const riverMat=water.material
// Reuse the live ripple, reflection and time uniforms. The river's custom
// shader supplies its own lighting, so it needs the same transition.
const riverSky=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
uniforms:{...riverMat.uniforms,basinTint:{value:tint}},vertexShader:riverMat.vertexShader,
fragmentShader:'uniform vec3 basinTint;\n'+riverMat.fragmentShader.replaceAll(
'#include <colorspace_fragment>','gl_FragColor.rgb*=basinTint;\n#include <colorspace_fragment>')})
const lights=[sun,hemi,...scene.children.filter(o=>o.isSpotLight&&o.map),
...overlay.children.filter(o=>o.isDirectionalLight||o.isHemisphereLight)]
.map(light=>({light,base:light.intensity,original:light.color.clone(),
ground:light.groundColor?.clone(),indirect:!!light.isHemisphereLight}))
const leaves=[...new Set([...batches.keys()].map(b=>b.mat))]
.filter(m=>m?.emissive&&m.emissive.g>.002).map(m=>[m,m.emissiveIntensity])
const sheets=scene.children.filter(o=>o.geometry===fall.geometry).map(o=>[o.material,o.material.opacity])
const mist=foam.children[0].material
return {active:false,dome,originalSky:dome.material,sunArt,sky,stars,dir,horizon,tint,
riverMat,riverSky,lights,leaves,sheets,mist,spray:mist.color.clone(),
fog:scene.fog.color.clone(),density:.023,ambient:scene.environmentIntensity,
foreground:overlay.environmentIntensity,dust:air.material.color.clone(),dustAlpha:air.material.opacity,
gold:color(0xffa663),dusk:color(0xd48569),dawn:color(0xf1bb8d),twilight:color(0x9293be),
blue:color(0x92bafb),ground:color(0x64769f),nightFog:color(0x344a6b),
nightWater:color(0x617da5),warmWater:color(0xe7b89d),firefly:color(0xffcc65)}
}
function setBasinLight(phase){
if(!Number.isFinite(phase)||!water||!air||!foam||!fall)return
const light=basinLighting||(basinLighting=makeBasinLighting())
if(!light.active){
light.active=true
light.dome.material=light.sky;water.material=light.riverSky
for(let [o] of light.sunArt)o.visible=false
skyGroup.add(light.stars)}
let angle=phase*TAU,elevation=sin(angle),east=cos(angle)
let day=smooth((elevation+.19)/.83),night=smooth((-elevation+.005)/.48)
let amber=1-smooth(abs(elevation-.042)/.43)
let warmth=amber*(1-night),gold=east>0?light.dawn:light.dusk
light.dir.set(.908*east-.285*elevation,.735*elevation,-.419*east-.619*elevation).normalize()
let u=light.sky.uniforms
u.day.value=day;u.night.value=night;u.amber.value=warmth
light.stars.material.opacity=night*.86
light.stars.visible=night>.005
light.horizon.copy(light.nightFog).lerp(light.fog,day).lerp(gold,warmth*.83)
scene.fog.color.copy(light.horizon)
scene.fog.density=IsleView.clear(night,warmth)??light.density+.005*night+.007*warmth
scene.environmentIntensity=light.ambient*(.23+.77*day+.2*warmth)
overlay.environmentIntensity=light.foreground*(.5+.5*day+.12*warmth)
for(let {light:l,base,original,ground,indirect} of light.lights){
let warm=indirect?light.twilight:light.gold
l.color.copy(original).lerp(warm,warmth*.86).lerp(light.blue,night*.93)
if(ground)l.groundColor.copy(ground).lerp(gold,warmth*.42).lerp(light.ground,night)
let amount=indirect?.63+.37*day:l.isSpotLight?.065+.935*day+.21*warmth:.145+.855*day+.16*warmth
l.intensity=base*amount}
for(let [m,value] of light.leaves)m.emissiveIntensity=value*(.12+.88*day+.18*warmth)
light.tint.setRGB(1,1,1).lerp(light.warmWater,warmth).lerp(light.nightWater,night)
light.mist.color.copy(light.spray).multiply(light.tint)
for(let [m,value] of light.sheets)m.opacity=value*(.24+.76*day+.27*warmth)
air.material.color.copy(light.dust).lerp(light.firefly,night*.78)
air.material.opacity=light.dustAlpha*(1-.25*night)
}
function restoreBasinLight(){
const light=basinLighting
if(!light?.active)return
light.active=false
light.dome.material=light.originalSky;water.material=light.riverMat
for(let [o,visible] of light.sunArt)o.visible=visible
skyGroup.remove(light.stars)
scene.fog.color.copy(light.fog);scene.fog.density=IsleView.clear()??light.density
scene.environmentIntensity=light.ambient;overlay.environmentIntensity=light.foreground
for(let {light:l,base,original,ground} of light.lights){
l.color.copy(original);l.intensity=base
if(ground)l.groundColor.copy(ground)}
for(let [m,value] of light.leaves)m.emissiveIntensity=value
light.mist.color.copy(light.spray)
for(let [m,value] of light.sheets)m.opacity=value
air.material.color.copy(light.dust);air.material.opacity=light.dustAlpha
}
