// The light and the camera picture of the PvP maps. Each map has a real overcast
// sky (a photographed one, Poly Haven CC0) that lights it, its own mist and sun,
// and the picture is read the way a body-worn camera reads it: it opens up in
// the dark and burns out in the light, all by measuring what is on screen.
// Outside PvP nothing here runs and every value goes back to what it was.
const MapMood=(()=>{
 // sky: which picture, turned by `turn`; gain: how bright it looks; env: how much
 // it lights; sun, tint: the weak sun through cloud; fog [colour, density];
 // key: brightness the camera aims for; look [saturation, contrast, grain];
 // low, high: colour of the shadows and of the lights.
 const base={sky:'overcast_soil',turn:0,gain:1,env:.82,sun:1.5,tint:0xf3efe6,fog:[0x9aa09f,.011],key:.235,look:[.8,.4,.034],low:0xf0f6f7,high:0xfbfcfb,gun:.6}
 const MOODS={
  ring:{...base,sky:'overcast',turn:2.2,env:.74,sun:3.9,tint:0xffecd0,fog:[0x9aa3a0,.0085],key:.3,look:[.92,.42,.028],low:0xeef4f6},
  sluice:{...base,sky:'overcast_soil',turn:.6,env:.8,sun:2.3,fog:[0x929b98,.0095],look:[.88,.5,.032],low:0xeaf2f2},
  yard:{...base,sky:'overcast_soil',turn:3.4,env:.76,sun:2.7,tint:0xfff2e0,fog:[0x99a1a6,.0062],look:[.9,.54,.032],low:0xe8f0f6},
  ruins:{...base,sky:'misty_morning',turn:1.1,gain:1.25,env:.84,sun:3.7,tint:0xffe9c6,fog:[0x9da5a0,.0092],key:.265,look:[.9,.46,.03],low:0xecf3f3},
  meridian:{...base,sky:'overcast',turn:4.1,env:.84,sun:4,tint:0xffeed4,fog:[0xa8aaa3,.0066],key:.25,look:[.88,.48,.034],low:0xecf2f2},
  drydock:{...base,sky:'overcast_soil',turn:5.2,env:.78,sun:2.5,fog:[0x929ba1,.007],look:[.88,.52,.033],low:0xe7eff4},
  // Under the street at night: next to no sky, the lamps do the work.
  laststop:{...base,sky:'overcast_soil',turn:1.4,env:.9,sun:1.2,fog:[0x7f8a8c,.0115],key:.21,look:[.86,.5,.04],low:0xe6f0f2}}
 let id=null,forced=false,m=null,photo=null,env=null,kept=null,wanted=null
 const on=()=>!!m
 const picture={value:new T.Texture()},envs=new Map(),making=new Map(),balance={}
 function dome(){
  if(photo)return photo
  return photo=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sky:picture,turn:{value:0},gain:{value:new T.Color(1,1,1)},mist:{value:new T.Color()},night:{value:0},warm:{value:0},sunDir:{value:new V()}},
   vertexShader:'varying vec3 ray;void main(){ray=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D sky;uniform float turn,night,warm;uniform vec3 gain,mist,sunDir;varying vec3 ray;
    float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 r=normalize(ray);float a=atan(r.z,r.x)+turn,e=asin(clamp(r.y,-1.,1.));
     vec2 uv=vec2(a/6.28318531+.5,max(.505,e/3.14159265+.5));
     vec3 c=pow(textureLod(sky,uv,0.).rgb,vec3(2.2))*8.;
     // Finer cloud than the photograph holds, in the same drift.
     vec2 p=r.xz/(.22+max(0.,r.y))*2.3;float f=n2(p)*.5+n2(p*2.3+7.)*.28+n2(p*5.1+3.)*.14+n2(p*11.)*.08;
     c*=.86+.3*f;
     c=mix(c,c*vec3(1.35,.74,.42)+vec3(.5,.17,.05)*pow(max(0.,dot(r,sunDir)),6.),warm);
     c*=gain;
     float haze=1.-smoothstep(-.02,.5,r.y);c=mix(c,mist,haze*haze*.96);
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`})}
 const entry=name=>{const e=Real.entries.get('sky_'+name)||(Real.tex('sky_'+name,{flip:true}),Real.entries.get('sky_'+name));e.base.wrapS=T.RepeatWrapping;e.base.wrapT=T.ClampToEdgeWrapping;e.base.generateMipmaps=false;e.base.minFilter=T.LinearFilter;return e}
 async function load(name){
  await Real.wakeOne(entry(name))
  if(!envs.has(name))await(making.get(name)||making.set(name,(async()=>{const d=await Real.sky(name),half=new Uint16Array(d.length),sum=[0,0,0];
   // An overcast sky is grey: take the photograph's own colour cast out.
   for(let i=64*256*4;i<d.length;i+=4)for(let k=0;k<3;k++)sum[k]+=min(d[i+k],3)
   const mid=(sum[0]+sum[1]+sum[2])/3,wb=sum.map(v=>mix(1,mid/v,.85));balance[name]=wb;for(let i=0;i<d.length;i++)if(i%4<3)d[i]*=wb[i%4]

   // Below the horizon the light comes off wet ground, not off a second sky.
   for(let y=0;y<128;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,down=clamp((63-y)/6);for(let k=0;k<3;k++){const up=d[(clamp(127-y,64,127)*256+x)*4+k];half[i+k]=T.DataUtils.toHalfFloat(mix(d[i+k],up*[.2,.19,.17][k],down))}half[i+3]=15360}
   const t=new T.DataTexture(half,256,128,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;t.magFilter=t.minFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;envs.set(name,t)})().finally(()=>making.delete(name))).get(name))
  return envs.get(name)}
 // Get a map's light and surfaces ready; called as the match begins.
 function show(map,force=false){
  if(!MOODS[map]||!Real.pack)return hide()
  // Until this map's own sky is in, the last one must not light it.
  id=map;m=MOODS[map];forced=force;fresh=true;env=null
  const parts=map==='sluice'?Sluice.parts:DuelMaps.has(map)?DuelMaps.get(map).parts:[]
  const token=wanted={}
  const e=entry(m.sky),woken=Real.wake(parts||[],e)
  // Unpacked in the room already: light the first picture with it. A sky that
  // came in later was another size, and every shader was built twice.
  if(e.state===2&&envs.has(m.sky)){picture.value=e.base;env=envs.get(m.sky)}
  return Promise.all([woken,load(m.sky)]).then(([,t])=>{if(wanted!==token||!m)return;picture.value=e.base;env=t;if(basinLighting?.active)apply(basinLighting,last)})}
 // The map chosen in the room: get its sky in before anyone presses start.
 function ahead(map){const sky=MOODS[map]?.sky;if(sky&&Real.pack&&!(envs.has(sky)&&entry(sky).state))load(sky).catch(()=>{})}
 function hide(){
  if(!m&&!kept)return Promise.resolve()
  m=id=null;wanted=null;forced=false;env=null
  if(kept){scene.environment=kept.env;overlay.environment=kept.gun;scene.environmentRotation.y=overlay.environmentRotation.y=0;kept=null;if(basinLighting)basinLighting.dome.material=basinLighting.active?basinLighting.sky:basinLighting.originalSky}
  Real.sleep();Radiance.show(null);grade.uniforms.mood.value.set(0,1,0,0);return Promise.resolve()}
 let last=.2,level=1,sunLevel=1
 // After setBasinLight has set the hour: put this map's own weather on it.
 function apply(light,phase){
  last=phase
  if(m&&!forced&&!basin?.pvp)hide()
  if(!m||!env)return
  kept??={env:scene.environment,gun:overlay.environment}
  const a=phase*TAU,up=sin(a),day=smooth((up+.16)/.55),night=smooth((-up+.02)/.4),low=(1-smooth(abs(up-.02)/.4))*(1-night)
  const u=dome().uniforms;light.dome.material=photo;light.stars.visible=false
  const fog=new T.Color(m.fog[0]),dark=new T.Color(0x0b1016),amber=new T.Color(0xc98a5c)
  fog.lerp(amber,low*.45).lerp(dark,night*.97)
  scene.fog.color.copy(fog);scene.fog.density=m.fog[1]*(1+.35*low+.2*night)
  const lum=.035+.965*day
  u.turn.value=m.turn;u.gain.value.setRGB(1,1,1).lerp(new T.Color(.5,.68,1),night).multiplyScalar(m.gain*mix(lum,.022,night));const wb=balance[m.sky];u.gain.value.r*=wb[0];u.gain.value.g*=wb[1];u.gain.value.b*=wb[2];u.mist.value.copy(fog).multiplyScalar(1.12);u.warm.value=low*.62;u.night.value=night;u.sunDir.value.copy(light.dir)
  scene.environment=env;overlay.environment=env
  scene.environmentRotation.set(0,m.turn,0);overlay.environmentRotation.set(0,m.turn,0)
  const amb=m.env*mix(.12+.88*day,.13,night);scene.environmentIntensity=amb
  const tint=new T.Color(m.tint).lerp(amber,low*.7).lerp(new T.Color(0x9db8e0),night)
  for(const {light:l,base:b,indirect} of light.lights){
   const gun=l!==sun&&l!==hemi&&!l.isSpotLight
   if(l===sun){l.color.copy(tint);l.intensity=m.sun*mix(day,.2,night)*(1+.5*low)}
   else if(l===hemi){l.color.copy(fog).lerp(new T.Color(1,1,1),.5*(1-night));l.groundColor.set(0x4a4740);l.intensity=.22*mix(1,.3,night)}
   else if(l.isSpotLight)l.intensity=0
   else if(gun){l.color.set(indirect?0xe4e9ea:l.userData.rim?0xdfe6ea:m.tint).lerp(new T.Color(0x9db8e0),night);l.intensity=b*m.gun*(indirect?.5:.62)*mix(1,.14,night)}
  }
  base0=light.lights.filter(e=>e.light!==sun&&e.light!==hemi&&!e.light.isSpotLight).map(e=>[e.light,e.light.intensity,e.light.color.clone()]);env0=2*amb;overlay.environmentIntensity=env0
  for(let [k,v] of light.leaves)k.emissiveIntensity=v*.35*mix(1,.05,night)
  air.material.opacity=light.dustAlpha*.35
  // Sunbeams go with the sun, and mist with nothing to light it is hardly there.
  const M=DuelMaps.materials();for(const k of ['ray','mist','hazeWarm','hazeCool','hazeGreen']){const h=M[k];if(!h)continue;h.userData.day??=h.opacity;h.opacity=h.userData.day*mix(1,k==='ray'?0:.1,night)}
  const g=grade.uniforms;g.mood.value.set(1,m.look[0],m.look[1],m.look[2]);g.moodLow.value.setHex(m.low,T.LinearSRGBColorSpace);g.moodHigh.value.setHex(m.high,T.LinearSRGBColorSpace);g.moodKey.value=m.key*mix(1,.66,night)
 }
 let base0=[],env0=1,soft=1,fresh=true
 // Lamps close by light the gun from where they are: how strong here, and which
 // way it gets brighter. gunFinish.js turns the key light toward them.
 const lamp={power:0,share:0,dir:new V(0,1,0)},toLamp=new V(),glowOf=q=>q?q[2]+q[3]:0,amber0=new T.Color(0xffd3a0)
 let lampAt=0
 function lampHere(p,q,dt){
  let L=0
  if(q&&(lampAt-=dt)<0){lampAt=.12;const e=.75,at=(x,y,z)=>glowOf(Radiance.sample(id,p.x+x,p.y+y,p.z+z)??q);toLamp.set(at(e,0,0)-at(-e,0,0),at(0,e,0)-at(0,-e,0),at(0,0,e)-at(0,0,-e))}
  if(q)L=min(1.6,2.8*sqrt(glowOf(q)))
  const k=1-Math.exp(-dt*6);lamp.power=mix(lamp.power,L,k);if(toLamp.lengthSq()>1e-6)lamp.dir.lerp(dir0.copy(toLamp).normalize(),k).normalize();lamp.share=lamp.power/(lamp.power+soft*1.1+.01)
 }
 const dir0=new V()
 // The gun in hand is drawn on its own, so it is told how dark the room is.
 function frame(dt){
  if(!m||!env)return
  if(m&&!forced&&!basin?.pvp){hide();return}
  const p=camera.position,q=Radiance.sample(id,p.x,p.y,p.z),k=q?clamp(.2+.95*q[0]+.5*q[1]+1.7*(q[2]+q[3]),.2,1.1):1
  soft=fresh?k:mix(soft,k,1-Math.exp(-dt*5))
  lampHere(p,q,dt)
  overlay.environmentIntensity=env0*soft+.3*lamp.power
  // The key (first) light carries the lamp; the others only a little of it.
  base0.forEach(([l,v,c],i)=>{const key=l.isDirectionalLight&&!l.userData.rim,add=lamp.power*(key?1.7:.4);l.intensity=v*soft+add;l.color.copy(c).lerp(amber0,add/(add+v*soft+.01))})}

 // ---------- the camera's meter, and light spilling round what is too bright
 const small=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 let meters=null,halo=null,quad=null,which=0
 const vert='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:vert,fragmentShader:'varying vec2 v;\n'+fragmentShader})
 let meter,bright,spread
 function setup(){
  meters=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}));halo=[small(),small(),small()]
  meter=pass({tex:grade.uniforms.tex,depthMap:grade.uniforms.depthMap,was:{value:null},step:{value:0},key:grade.uniforms.moodKey,seed:{value:0}},`uniform sampler2D tex,depthMap,was;uniform float step,key,seed;
   void main(){float s=0.,n=0.;for(int j=0;j<10;j++)for(int i=0;i<14;i++){vec2 u=(vec2(float(i),float(j))+.5+.4*vec2(sin(seed+float(j)*2.1),cos(seed*1.3+float(i)*1.7)))/vec2(14.,10.);
     if(texture2D(depthMap,u).r<.47)continue;vec2 q=u*2.-1.;float w=1.4-.8*dot(q,q)*.5;float l=dot(texture2D(tex,u).rgb,vec3(.2126,.7152,.0722));s+=w*log(clamp(l,.004,2.6));n+=w;}
    float l=n>0.?s/n:log(key),old=texture2D(was,vec2(.5)).r;
    // Quick to close, slow to open, like a small camera.
    float k=l>old?1.-exp(-step*4.2):1.-exp(-step*1.7);l=step<0.?l:mix(old,l,k);
    // It evens things out, but not all the way: dark places still read as dark.
    float g=clamp(pow(key/exp(l),.74),.34,3.6);gl_FragColor=vec4(l,g,0.,1.);}`)
  bright=pass({tex:grade.uniforms.tex,px:{value:new T.Vector2()},gain:{value:null}},`uniform sampler2D tex,gain;uniform vec2 px;
   void main(){vec3 s=vec3(0.);float g=texture2D(gain,vec2(.5)).g;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 c=min(texture2D(tex,v+vec2(float(i),float(j))*px).rgb*g,vec3(6.));float l=dot(c,vec3(.2126,.7152,.0722));s+=c*smoothstep(.62,1.7,l)/(1.+l*.25);}gl_FragColor=vec4(s/9.,1.);}`)
  spread=pass({tex:{value:null},px:{value:new T.Vector2()}},`uniform sampler2D tex;uniform vec2 px;
   void main(){vec3 s=vec3(0.);float n=0.;for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,a=float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*sqrt(f)*px*5.5;float w=1.-f*.7;s+=texture2D(tex,v+o).rgb*w;n+=w;}gl_FragColor=vec4(s/n,1.);}`)
  quad=new T.Scene();mesh(quad,new T.PlaneGeometry(2,2),meter)}
 const run=(mat,to)=>{quad.children[0].material=mat;renderer.setRenderTarget(to);renderer.render(quad,flatCam)}
 let clock=0
 // Called once a frame, between drawing the world and grading it.
 function measure(){
  if(!m||!env)return
  if(!meters)setup()
  const t=performance.now()/1000,dt=clamp(t-clock,.001,.12);clock=t;frame(dt)
  meter.uniforms.was.value=meters[which].texture;meter.uniforms.step.value=fresh?-1:dt;meter.uniforms.seed.value=t*7%100;which^=1;run(meter,meters[which]);fresh=false
  const w=Math.max(2,film.width>>2),h=Math.max(2,film.height>>2);if(halo[0].width!==w||halo[0].height!==h){halo[0].setSize(w,h);halo[1].setSize(w>>1,h>>1);halo[2].setSize(w>>2,h>>2)}
  bright.uniforms.px.value.set(1.3/film.width*2,1.3/film.height*2);bright.uniforms.gain.value=meters[which].texture;run(bright,halo[0])
  spread.uniforms.tex.value=halo[0].texture;spread.uniforms.px.value.set(1/w,1/h);run(spread,halo[1])
  spread.uniforms.tex.value=halo[1].texture;spread.uniforms.px.value.set(2.6/w,2.6/h);run(spread,halo[2])
  renderer.setRenderTarget(null)
  const g=grade.uniforms;g.meterTex.value=meters[which].texture;g.haloA.value=halo[1].texture;g.haloB.value=halo[2].texture}
 // A new life or a cut to another view starts with the camera already settled.
 const cut=()=>{fresh=true}
 return {MOODS,show,ahead,hide,apply,measure,cut,on,lamp,get id(){return id},get ready(){return !!env}}
})()
// In PvP the player wears the camera unless they turned that off in Options.
function camStyle(){return basin?.pvp&&prefs.arenaCam&&MapMood.on()?2:prefs.cameraStyle}
