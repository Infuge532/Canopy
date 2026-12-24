const scanGeo={}
async function scans(){
await Promise.all(Object.entries(SCANS).map(async ([name,g])=>{
let src=await loader.parseAsync(JSON.stringify(g),'')
scanGeo[name]=src.scene.children.map(m=>m.geometry)
}))
maps.env.mapping=T.EquirectangularReflectionMapping
scene.environment=maps.env;scene.environmentIntensity=.49
overlay.environment=maps.env;overlay.environmentIntensity=1.6
}
function scanMat(n,alpha=true,channel=''){
let map=maps[n+channel+'_diff_1k'],normalMap=maps[n+channel+'_nor_gl_1k'],alphaMap=alpha?maps[n+'_alpha']:null
for(let m of [map,normalMap,alphaMap])if(m){m.flipY=false;m.needsUpdate=true}
let mat=std(0xffffff,{map,normalMap,alphaMap,side:alpha?T.DoubleSide:T.FrontSide,alphaTest:alpha?.36:0,roughness:.69})
if(alpha){
mat.emissiveMap=map;mat.emissive.setRGB(.045,.055,.022)
mat.onBeforeCompile=s=>{
 wireCanopy(s)
 s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',
 '#include <alphatest_fragment>\n if(length(vViewPosition)<.28)discard;')
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.3,canopyAir.y);diffuseColor.rgb*=1.-.16*canopyAir.y;')
 s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+canopyBend('smoothstep(.02,.41,length(position))'))
}
Foliage.wire(mat,{up:n.startsWith('grass')?.72:.42})
}
return mat}
function detailBatches(name,indices,cast=true){
let m=scanMat(name,name!='rock_moss_set_01')
let limit=({rock_moss_set_01:49,fern_02:25,calathea_orbifolia_01:27,grass_medium_01:16})[name]||29
return indices.map(i=>Object.assign(batch(scanGeo[name][i],m,cast),{limit}))}
function addTrees(){
let bark=batch(scanGeo.pachira_aquatica_01[1],scanMat('pachira_aquatica_01',false,'_bark'))
let canopy=batch(scanGeo.pachira_aquatica_01[5],scanMat('pachira_aquatica_01',true,'_leaves'))
bark.timber='trunk';canopy.timber=true;bark.limit=canopy.limit=48
for(let i=0;i<112;i++){
let x=rand(-24,24),z=rand(-17,23),y=ground(x,z),s=rand(2.3,5.5),a=rand(0,TAU)
if(onTrail(x,z,.82)||y<0||bank(x,z)<3.6||hypot(x+4,z-11)<4.8||z>0&&z<11&&x<1&&x>-5.6)continue
for(let b of [bark,canopy])put(b,x,y-.12,z,s,s,s,a)}
for(let [x,z,s] of [[-7.4,3.9,3.4],[5.3,1.3,5.7],[-6.7,9.2,4.9],[2.8,-6,4.5],[-5,-8,3.9],[6.9,7.3,4.8]])for(let b of [bark,canopy])put(b,x,ground(x,z)-.14,z,s,s,s,1.23)}


// Resolve the two perspective projections into one color and depth target.
const film=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:4})
const reflection=new T.WebGLRenderTarget(768,432,{type:T.HalfFloatType})
const mirror=camera.clone(),reflectionVP=new T.Matrix4()
const renderFrame=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
const pixel=new T.Vector2()
// Where the scope's glass sits in the picture: centre, radius, how far up it is (scopeGlass.js).
const ScopeGlassView={value:new T.Vector4(.5,.5,.3,0)}
const grade=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{
faint:{value:new T.Vector4()}, // eyelids 0 open to 1 shut, blur, lost colour
wearCam:{value:new T.Vector4()},wearLens:{value:new T.Vector4()},toneMappingExposure:{value:1},damageLens:{value:0},contactTex:{value:null},angular:{value:new T.Vector2()},lensBlur:{value:0},daylightGain:{value:1},submerged:{value:0},
heat:{value:new T.Vector4()},heatMotion:{value:0},sunDepth:{value:null},lightView:{value:new T.Matrix4()},lens:{value:new T.Vector2()},sunVector:{value:new V()},
tex:{value:film.texture},depthMap:{value:film.depthTexture},pixel:{value:pixel},clock:leavesTime,aiming:{value:0},scopeLens:ScopeGlassView,expose:{value:1.0},quality:{value:1},
// The PvP maps' picture (mapMood.js): on, saturation, contrast, grain.
mood:{value:new T.Vector4(0,1,0,0)},moodLow:{value:new T.Color(1,1,1)},moodHigh:{value:new T.Color(1,1,1)},moodKey:{value:.2},meterTex:{value:null},haloA:{value:null},haloB:{value:null}},
vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:`
varying vec2 v;
uniform mat4 lightView;
uniform vec4 wearCam,wearLens,faint,mood;uniform vec3 moodLow,moodHigh;uniform sampler2D meterTex,haloA,haloB;
uniform vec4 heat;uniform float heatMotion,damageLens,lensBlur,daylightGain,submerged;
uniform vec2 angular;uniform sampler2D contactTex;
uniform vec2 lens;
uniform vec3 sunVector;
uniform sampler2D sunDepth;
uniform sampler2D tex,depthMap;uniform float clock,aiming,expose,quality;uniform vec2 pixel;uniform vec4 scopeLens;
float distFor(float z){
 if(z<.47)return .015*5./(5.-z/.42*4.985);
 return .032*160./(160.-z*159.968);
}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float rng(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.005837))));}
void main(){
 vec2 q=v*2.-1.;
 float r=dot(q,q);
 float bend=(1.-aiming*.68)*mix(.087,0.,wearCam.z);
 float bodyWarp=1.-wearLens.x*(2.-r)*.58*(1.-aiming*.82);
 vec2 u=.5+.5*q*mix(1.+bend*(1.-r),bodyWarp,wearCam.x);
 u=clamp(u,vec2(.002),vec2(.998));
 if(heat.w>0.){
  vec2 local=(u-heat.xy)*vec2(pixel.y/pixel.x,1.)/heat.z;
  float mask=1.-smoothstep(.09,1.,dot(local,local));
  if(mask>0.&&distFor(texture2D(depthMap,u).r)>heat.w-.22){
   float phase=local.y*18.-clock*7.3;
   u.x+=mask*.00072*heatMotion*(sin(phase+local.x*4.)+.46*sin(phase*1.7+clock));
  }
 }
 vec3 col=texture2D(tex,u).rgb;
 if(damageLens>.001||wearCam.x>.5){
   vec2 shift=q*r*(.00068*damageLens+wearCam.x*wearLens.y*smoothstep(.24,1.66,r));
   col.r=texture2D(tex,u+shift).r;
   col.b=texture2D(tex,u-shift).b;
 }
 float raw=texture2D(depthMap,u).r;
 bool gun=raw<.47;
 // Inside the scope's glass is a finished picture: keep it sharp and unshaded.
 bool glass=scopeLens.w>.01&&length((u-scopeLens.xy)*vec2(pixel.y/pixel.x,1.))<scopeLens.z;
 float depth=distFor(raw);
 if(lensBlur>.5&&dot(angular,angular)>0.00000009){
   vec2 sweep=angular*mix(.52,1.,smoothstep(.015,.82,r))*(glass?.2:gun?.55:1.);
   col=col*.36+.22*(texture2D(tex,u+sweep*.48).rgb+texture2D(tex,u-sweep*.48).rgb)
       +.1*(texture2D(tex,u+sweep).rgb+texture2D(tex,u-sweep).rgb);
 }
 if(quality>0.){
   if(aiming>.018){
     float focus=distFor(texture2D(depthMap,vec2(.5)).r);
     if(focus<1.)focus=8.;
     float coc=aiming*smoothstep(.002,.17,r)*(gun?.00298:
       .00213*smoothstep(.021,.24,abs(1./max(.2,focus)-1./max(.2,depth))));
     coc=glass?0.:max(coc,scopeLens.w*aiming*.0052);
     if(coc>.00019){
      vec2 a=vec2(0.,.94);
      mat2 spin=mat2(-.737,.676,-.676,-.737);
      vec3 defocus=vec3(0.);
      for(int i=0;i<8;i++){
        a=spin*a;
        defocus+=texture2D(tex,u+a*coc*sqrt((float(i)+1.)/8.)*vec2(pixel.x/pixel.y,1.)).rgb;
      }
      col=mix(col,defocus*.125,min(.92,coc*540.));
     }
   }
   if(!glass){
   vec4 fx=texture2D(contactTex,u);
   float sameSurface=1.-smoothstep(.032,.25,abs(fx.a-depth)/max(.1,depth));
   if(mood.x>.5){
     // Smooth the shading over neighbours at the same depth.
     float s=0.,n=.0001;for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec4 f=texture2D(contactTex,u+(vec2(float(i),float(j))-1.5)*pixel*2.);float w=1.-smoothstep(.01,.06,abs(f.a-depth)/max(.1,depth));s+=f.r*w;n+=w;}
     col*=n>.5?s/n:1.;fx.b*=.1;
   }else{
     col*=mix(1.,fx.r,sameSurface);
     col+=fx.g*vec3(.081,.078,.068);
   }
   col+=vec3(1.,.862,.61)*fx.b*(.12+.88*sameSurface)*(gun?0.:1.);
   }
 }
 if(submerged>.001){
   vec3 extinction=exp(-vec3(.205,.081,.062)*min(18.,depth+.51)*submerged);
   vec3 haze=vec3(.014,.106,.094)*(.26+.74*daylightGain);
   col=mix(haze,col,extinction);
   col*=mix(vec3(1.),vec3(.66,.95,.91),submerged);
 }
 if(wearCam.x>.5){
   if(wearCam.y>.01){
     vec2 b=pixel*(1.35+2.7*wearCam.y);
     vec3 bleed=.25*(texture2D(tex,u+b).rgb+texture2D(tex,u-b).rgb+
                       texture2D(tex,u+vec2(b.x,-b.y)).rgb+texture2D(tex,u+vec2(-b.x,b.y)).rgb);
     col=mix(col,bleed,wearCam.y*smoothstep(.05,1.25,r)*.76);
     col=mix(col,vec3(lum(col)),wearCam.y*.68);
   }
   if(wearCam.w>.02&&sunVector.z<-.28){
     vec2 star=-sunVector.xy/(sunVector.z*lens);
     float shade=texture2D(depthMap,clamp(.5+.5*star,vec2(.003),vec2(.997))).r;
     float glint=smoothstep(.9985,.99996,shade)*wearCam.w*(1.-smoothstep(.93,1.19,max(abs(star.x),abs(star.y))));
     vec2 g=q-star;
     g.x*=pixel.y/pixel.x;
     float flare=.036/(.13+dot(g,g)*6.)+.029*exp(-abs(g.y)*74.-abs(g.x));
     vec2 speck=v*vec2(91.,55.);
     float dust=step(.93,rng(floor(speck)))*(1.-smoothstep(.023,.31,length(fract(speck)-.5)));
     col+=vec3(1.,.82,.55)*glint*(flare+.018*dust+.016*exp(-length(q+star*.43)*6.));
   }
 }
 if(faint.y>.002){
   // Eyes that no longer focus: two rings, wider toward the edge.
   vec2 wide=vec2(pixel.x/pixel.y,1.)*faint.y*(.0065+.0065*r);vec3 soft=col;
   for(int i=0;i<12;i++){float a=float(i)*2.39996;soft+=texture2D(tex,clamp(u+vec2(cos(a),sin(a))*wide*sqrt((float(i)+1.)/12.),vec2(.002),vec2(.998))).rgb;}
   col=soft/13.;
 }
 float gain=1.;
 if(mood.x>.5){
   gain=texture2D(meterTex,vec2(.5)).g;
   // The hard edge a small sensor puts on everything, then light that spills.
   vec3 round=.25*(texture2D(tex,u+vec2(pixel.x,0.)*1.1).rgb+texture2D(tex,u-vec2(pixel.x,0.)*1.1).rgb+texture2D(tex,u+vec2(0.,pixel.y)*1.1).rgb+texture2D(tex,u-vec2(0.,pixel.y)*1.1).rgb);
   vec3 edge=col-round;col=max(vec3(0.),col+clamp(edge*.5,-col*.35,col*.35)*(1.-aiming*.5));
   col+=(texture2D(haloA,u).rgb*.16+texture2D(haloB,u).rgb*.2)/gain;
 }
 float l=lum(col);
 col=mix(vec3(l),col,vec3(.92,.94,.88)*(1.-faint.z)*mood.y);
 col*=mood.x<.5?vec3(1.02,1.,.994):vec3(.95,1.012,1.);
 col+=vec3(.001,.004,.0095)*max(0.,1.-l*4.)*(1.-mood.x);
 vec4 mapped;
 mainImage(vec4(col*expose*1.18*gain,1.),v,mapped);
 col=mapped.rgb;
 col=pow(col,vec3(.94));
 col*=1.-smoothstep(.19,2.,r)*.32;
 col*=1.-smoothstep(1.51,1.925,r)*.39;
 col*=1.-.12*wearCam.x*smoothstep(.45,1.87,r);
 if(mood.x>.5){
   float g=lum(col);
   col=mix(col,col*col*(3.-2.*col),mood.z);
   col*=mix(moodLow,moodHigh,smoothstep(.08,.7,g));
   // Sensor noise: coarse, a little coloured, worst where the picture was lifted.
   vec2 cell=floor(gl_FragCoord.xy/max(1.,floor(.4+1./(pixel.y*800.))));float t=mod(floor(clock*24.),97.);
   vec3 n=fract(sin(vec3(dot(cell,vec2(12.9898,78.233)),dot(cell,vec2(39.346,11.135)),dot(cell,vec2(73.156,52.235)))+t*vec3(3.1,5.7,7.3))*43758.5453)-.5;
   n=mix(vec3(n.x),n,.35);
   col+=n*mood.w*(.55+.7*smoothstep(1.,3.2,gain))*(1.15-g)*(.35+.65*smoothstep(.0,.12,g));
   // The barrel of the lens closes round the corners.
   if(wearCam.x>.5){vec2 k=pow(abs(q),vec2(5.));float rim=1.-smoothstep(1.22,1.96,k.x+k.y);col*=mix(.1,1.,rim);}
 }
 col+=(rng(gl_FragCoord.xy+fract(clock)*101.)-.5)*(.004+.009*lum(col)+wearCam.x*wearLens.z*(1.-mood.x))*(1.-wearCam.z);
 if(faint.x>.001){
   // Two curved lids that meet a little below the middle, soft at the lashes,
   // with the dark red of light through skin along the edge.
   float o=1.-faint.x,arc=1.-.34*q.x*q.x,top=-.12+2.2*o*arc,low=-.12-1.8*o*arc,f=.17;
   float seen=smoothstep(top,top-f,q.y)*smoothstep(low,low+f,q.y);
   vec3 skin=vec3(.0035,.0012,.001)+vec3(.05,.007,.004)*seen*(1.-seen)*4.*o;
   col=mix(skin,col,seen);
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`})
mesh(renderFrame,new T.PlaneGeometry(2,2),grade)
let renderIndex=0,ultra=true
function draw(){
renderer.getDrawingBufferSize(pixel)
if(film.width!=pixel.x||film.height!=pixel.y)film.setSize(pixel.x,pixel.y)
pixel.set(1/pixel.x,1/pixel.y)
// Render the expensive second camera only near water and only while the
// river could be in view. The static sky reflection fades in at the edge.
camera.updateMatrixWorld(true)
Bits.draw()
prepareCanopy()
let margin=bank(camera.position.x,camera.position.z)
let toward=(river(camera.position.z)-camera.position.x)*(-camera.matrixWorld.elements[8])
let shouldReflect=prefs.mirrorOn&&camera.position.y>.014&&margin<17&&!(margin>4&&toward<-.72*(margin+2))
if(shouldReflect&&(refreshMirror.value===0||renderIndex++%(ultra?4:8)==0)){
mirror.copy(camera)
mirror.position.y*=-1
let f=forward();f.y*=-1;mirror.up.set(0,-1,0);mirror.lookAt(f.add(mirror.position))
mirror.updateMatrixWorld(true);reflectionVP.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
renderer.setRenderTarget(reflection);renderer.clear()
water.visible=false;skyGroup.position.copy(mirror.position)
let old=renderer.shadowMap.needsUpdate
renderer.shadowMap.needsUpdate=false
renderCanopyMirror()
renderer.shadowMap.needsUpdate=old
water.visible=true;skyGroup.position.copy(camera.position)
}
refreshMirror.value=shouldReflect?1-smooth((margin-10)/7):0
LaserSight.frame();ScopeGlass.render()
renderer.setRenderTarget(film);renderer.clear()
FarBodies.swap();Gather.swap()
try{renderer.render(scene,camera)}finally{Gather.back();FarBodies.back()}
handCam.updateProjectionMatrix()
let e=handCam.projectionMatrix.elements
if(poseDepth&&blade.visible&&meleeFX?.held){
let world=camera.projectionMatrix.elements
e[10]=world[10];e[14]=world[14]*poseDepth
}else{
 // When a tucked wrist brushes projecting trim, reserve the nearest
 // part of the depth buffer for the overlay. Keep hand-to-hand depth.
 const zRange=.42-.397*smooth(armLag.wall)
 e[10]=zRange*e[10]+1-zRange;e[14]*=zRange
}
renderer.render(overlay,handCam)
renderer.setRenderTarget(null)
let uniforms=grade.uniforms
let haze=uniforms.heat.value
haze.w=0
if(prefs.cinematic&&prefs.motion&&fireLight.intensity>.01){
 let site=fireLight.position.clone();site.y+=.33
 site.applyMatrix4(camera.matrixWorldInverse)
 let distance=-site.z
 site.applyMatrix4(camera.projectionMatrix)
 if(distance>.35&&distance<8.5){
  haze.set(.5+.5*site.x,.5+.5*site.y,.31/distance,distance)
  uniforms.heatMotion.value=prefs.motion*(1-smooth((distance-3)/5.5))
 }
}
uniforms.lightView.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld)
uniforms.lens.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
uniforms.sunVector.value.subVectors(sun.position,sun.target.position).transformDirection(camera.matrixWorldInverse)
uniforms.sunDepth.value=sun.shadow.map?.texture||null
uniforms.quality.value=prefs.cinematic?1:-1
grade.uniforms.aiming.value=zoom
grade.uniforms.expose.value=1.015-.25*max(pitch,0)*!MapMood.on()+kick*.15
MapMood.measure()
resolveCanopy()
renderer.clear();renderer.render(renderFrame,flatCam)
}
function daylight(){
let dapple=canvasTex(512,512,(g,w,h)=>{
g.fillStyle='#e7ebd6';g.fillRect(0,0,w,h)
g.filter='blur(3px)'
for(let j=0;j<55;j++){
let x=rnd()*w,y=rnd()*h
for(let i=0;i<37;i++){
g.fillStyle=choose(['#272e1855','#171c10dc','#2922159a'])
g.beginPath();g.ellipse(x+rand(-62,62),y+rand(-54,54),rand(4,24),rand(5,16),rnd()*PI,0,TAU);g.fill()
}}})
for(let [x,y,z,tx,ty,tz,p] of [[-5,12,7,-9,2,8,1380],[-11,14,1,-7,6,3,830],[-3,9,13,-10,1,15,840],[4,11,-6,-1,0,-4,1380]]){
let light=new T.SpotLight(0xffeec8,p,22,.52,.67,2);light.map=dapple
light.position.set(x,y,z);light.target.position.set(tx,ty,tz);scene.add(light,light.target)}
}

// The mount runs after the authored gait, before the camera sweep. Its state
// is an additive angular error; it never changes player pose or input yaw.
const optics=DATA.camera
const mount={
 x:0,y:0,dx:0,dy:0,tilt:0,yaw:0,pitch:0,round:-1,style:-1,room:false,
 adaptation:1,age:0,strain:0,previous:new V(),jitterX:0,jitterY:0
}
function bodyFieldAngle(){
 const value=prefs.fov
 return Math.round(value<80?mix(optics.minFov,optics.fov,clamp((value-70)/10)):mix(optics.fov,optics.maxFov,clamp((value-80)/30)))
}
function cameraNoise(t){
 // Smooth 1D gradient noise. Samples depend only on simulation time.
 const i=Math.floor(t),f=t-i
 const gradient=j=>sin(j*13.41+cos(j*.943)*29)
 return mix(f*gradient(i),(f-1)*gradient(i+1),f*f*f*(f*(6*f-15)+10))*2
}
function lensMount(dt,p,vel,framing,pan){
 const m=mount,tune=optics,style=camStyle(),k=prefs.motion
 const fresh=m.style!==style||m.round!==round||!dt||p.distanceToSquared(m.previous)>9
 if(fresh){
  Object.assign(m,{x:0,y:0,dx:0,dy:0,tilt:0,pitch:framing,yaw:pan,style,round,age:0})
 }
 m.previous.copy(p)
 m.age-=dt
 if(m.age<=0){
  m.age=.067
  const building=outpostReady&&lotBuilding(p.x,p.z)||camps.find(c=>abs(p.x-c.x)<3.75&&p.z-c.z> -3&&p.z-c.z<3)
  m.room=!!LodgeLand.view||!!building&&(building.lodge?building.form!=='ruin'&&lodgeLocal(building,p.x,p.z)[1]<building.d/2:p.z-building.z<3.01&&p.y<building.h+3.05)
 }
 const target=m.room?tune.indoorExposure:tune.outdoorExposure
 m.adaptation=fresh?target:mix(m.adaptation,target,1-Math.exp(-dt*(target<m.adaptation?tune.lightAdapt:tune.darkAdapt)))
 m.strain=clamp(m.strain+dt*(runWeight>.55?.205:-.115))
 if(typeof fieldHearing!=='undefined')fieldHearing.update(dt,m.room,m.strain)
 if(style===0){
  // Keep vault, collision and lean offsets while removing handheld motion.
  if(!traversal&&!stride.slide&&!stride.swim&&!rolling){
   camera.rotation.x=mix(framing,camera.rotation.x,.4)
   camera.rotation.z*=abs(stride.lean)>.02?1:.2
  }
  return
 }
 if(style!==2)return
 camera.fov+=(prefs.cameraStyle===2?bodyFieldAngle()-prefs.fov:6)*(1-zoom)
 if(rolling||restingAt||stride.swim){m.style=-1;return}
 const da=pan-m.yaw
 m.x=clamp(m.x-Math.atan2(sin(da),cos(da)),-tune.turnLimit,tune.turnLimit)
 m.y=clamp(m.y+m.pitch-framing,-tune.turnLimit,tune.turnLimit)
 m.yaw=pan;m.pitch=framing
 const w=tune.turnFrequency,d=2*w*tune.dampingRatio
 for(let left=dt;left>0;left-=1/120){
  const h=min(left,1/120)
  m.dx-=(w*w*m.x+d*m.dx)*h;m.dy-=(w*w*m.y+d*m.dy)*h
  m.x+=m.dx*h;m.y+=m.dy*h
 }
 const strafe=clamp((player.vel.x*cos(pan)-player.vel.z*sin(pan))/4,-1,1)
 m.tilt=mix(m.tilt,-strafe*tune.rollLimit,1-Math.exp(-dt*tune.rollResponse))
 const ad=clamp(1-zoom),gain=k*ad*(1-.84*clamp(abs(framing)/1.48))
 const breath=prefs.headBob?gain:0
 const stepAmount=breath*clamp(vel/3)*(jump||traversal||stride.slide?0:1)
 const low=clamp(1-player.hp/45)
 const shakeGain=breath*tune.handheld*(.66+1.3*runWeight+1.12*m.strain+1.82*low)
 m.jitterX=shakeGain*(cameraNoise(now*9.3)+.48*cameraNoise(now*18.7))
 m.jitterY=shakeGain*(cameraNoise(now*11+73.2)+.39*cameraNoise(now*16+59.5))
 camera.rotation.y+=gain*m.x+m.jitterX
 camera.rotation.x+=gain*(m.y-stride.land*tune.landingKick)+m.jitterY
 camera.rotation.z+=gain*m.tilt+stepAmount*.011*sin(walk+.44)-.38*m.jitterX
 camera.position.y+=tune.verticalOffset*ad*stance*(1-stride.prone)+stepAmount*tune.stepAmplitude*sin(walk*2-.56)
}
