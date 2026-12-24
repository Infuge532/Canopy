// 2.29: scopes you look through instead of a black screen with a hole in it.
// The gun stays up with its eyepiece in front of the eye. Only the glass
// magnifies: the world is drawn a second time through a narrow lens into a
// texture, and that texture is the picture in the eyepiece. Everything round
// it keeps its normal size and falls out of focus. The reticle is etched
// cross hairs with one lit dot in the middle, no ring.
const ScopeGlass=(()=>{
 const SHARE=.66        // glass height as a share of the screen height
 const FITTED=20        // the gunsmith's scope, measured over a full screen
 const lensCam=new T.PerspectiveCamera(6,1,.12,160),target=new T.WebGLRenderTarget(16,16,{type:T.HalfFloatType,samples:2})
 const view=ScopeGlassView // where the glass is, for the final image pass
 const eyeP=new V(),goal=new V(),off=new T.Vector2(),lag=new T.Vector2()
 let lens=null,power=0,lastYaw=0,lastPitch=0
 const material=new T.ShaderMaterial({fog:false,uniforms:{tex:{value:target.texture},power:{value:0},off:{value:off},lit:{value:new T.Color(.62,.0,.0)},fine:{value:1}},
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform sampler2D tex;uniform float power;uniform vec2 off;uniform vec3 lit;uniform float fine;
  float bar(float d,float w,float px){return 1.-smoothstep(w-px*.5,w+px*.5,abs(d));}
  void main(){
   float d=length(p),px=max(fwidth(p.x),.0005);
   // The picture bends and splits into colour a little at the very edge.
   vec2 u=.5+.5*p*(.985+.015*d*d),c=p*d*d*d*.0032;
   vec3 col=vec3(texture2D(tex,u+c).r,texture2D(tex,u).g,texture2D(tex,u-c).b)*vec3(.93,.98,.95);
   // Fine cross hairs, heavier outside, marks to judge a drop by.
   vec2 a=abs(p);
   float hair=max(.0016,px*.62),ink=0.;
   // A combat scope is clear glass with short posts at the edge; the cross
   // hairs and their marks come with the stronger scopes.
   ink=max(ink,bar(p.y,hair,px)*step(.035,a.x)*fine);
   ink=max(ink,bar(p.x,hair,px)*step(.035,a.y)*fine);
   float post=mix(.74,.56,fine);ink=max(ink,bar(p.y,.0085,px)*smoothstep(post,post+.015,a.x));
   ink=max(ink,bar(p.x,.0085,px)*smoothstep(post,post+.015,-p.y)*(1.-fine));ink=max(ink,bar(p.x,.0085,px)*smoothstep(post,post+.015,a.y)*fine);
   for(int i=1;i<5;i++){
    float k=float(i)*.11;
    ink=max(ink,bar(a.x-k,hair,px)*bar(p.y,.014,px)*fine);
    ink=max(ink,bar(a.y-k,hair,px)*bar(p.x,.014,px)*fine);
   }
   col*=1.-.97*ink;
   float dot_=1.-smoothstep(.011-px*.5,.011+px*.5,d);
   col=mix(col*(1.-.75*exp(-d*d*2200.)),lit,dot_)+lit*.22*exp(-d*d*2200.);
   // The eye has to sit behind the glass: off centre, or too far back, and
   // black closes in from the side.
   float open=mix(.2,1.,power),shade=1.-smoothstep(open-.14*open,open,length(p-off));
   col*=shade*smoothstep(0.,.35,power);
   col+=vec3(.0025,.0035,.0045)+vec3(.006,.009,.014)*pow(d,8.);
   gl_FragColor=vec4(col,1.);
  }`})
 const fits=i=>(compactActive||GunParts.scoped(0))&&gunScoped.has(i)||typeof Gunsmith!=='undefined'&&Gunsmith.hasScope(i)
 const fovOver=i=>GunParts.fov(i)||(i===3?scopeFov:gunScoped.has(i)?39+gunGlass[i]:FITTED)
 const spot=(host,i)=>gunScoped.has(i)?[GunParts.held(i),GunParts.held(i)?.userData.eye]:Gunsmith.scopeEye(i)
 function off_(){ // every frame starts without a scope; hold() puts it back
  power=0;view.value.w=0;if(lens)lens.visible=false}
 // Called once the gun has its pose for this frame: brings the eyepiece to the eye.
 function hold(host,i,level=.043){
  const w=smooth(clamp((zoom-.12)/.8))
  if(w<.001||!host.visible||weapon!==2||unarmed||!fits(i)){off_();return}
  const [model,eye]=spot(host,i)||[]
  if(!model||!eye){off_();return}
  if(!lens){
   lens=new T.Mesh(new T.CircleGeometry(1,96),material)
   // The eyepiece as the eye meets it: a black retaining ring, then the rubber cup.
   const turned=(pts,m)=>{const o=new T.Mesh(new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),96).rotateX(PI/2),m);o.frustumCulled=false;lens.add(o)}
   turned([[.985,.004],[1.0,.03],[1.045,.03],[1.05,.01]],std(0x1b1d1f,{roughness:.42,metalness:.7,side:T.DoubleSide}))
   turned([[1.05,.0],[1.055,.09],[1.075,.125],[1.12,.135],[1.17,.12],[1.195,.08],[1.2,-.4]],std(0x101112,{roughness:.86,side:T.DoubleSide}))
   lens.frustumCulled=false;lens.renderOrder=3;overlay.add(lens)}
  host.rotation.x-=level*w
  host.updateWorldMatrix(true,true)
  const size=model.matrixWorld.getMaxScaleOnAxis()*eye[3],tan=Math.tan(handCam.fov*PI/360),away=size/(tan*SHARE)
  model.localToWorld(eyeP.set(eye[0],eye[1],eye[2]))
  // A shot drives the scope back at the eye and lifts it a hair.
  const push=min(1.4,kick)*(prefs.motion??1)
  goal.set(0,size*.05*push,-away*(1-.13*push))
  host.position.addScaledVector(goal.sub(eyeP),w);host.updateWorldMatrix(true,true)
  model.localToWorld(lens.position.set(eye[0],eye[1],eye[2]))
  lens.scale.setScalar(size);lens.visible=true
  // How far the eye is off the axis: turning fast, walking, and recoil.
  const turnX=Math.atan2(sin(yaw-lastYaw),cos(yaw-lastYaw)),turnY=pitch-lastPitch;lastYaw=yaw;lastPitch=pitch
  const m=prefs.motion??1,step=min(1,player.vel.length()/3)
  lag.x+=(clamp(turnX*5,-.3,.3)*m-lag.x)*.16;lag.y+=(clamp(-turnY*5,-.3,.3)*m-lag.y)*.16
  off.set(lag.x+.035*m*step*sin(walk),lag.y+.03*m*step*cos(walk*2)-.13*push)
  material.uniforms.fine.value=fovOver(i)>22&&GunParts.sighted(i)?0:1
  power=smooth(clamp((zoom-.42)/.5));material.uniforms.power.value=power
  view.value.set(.5+lens.position.x/(-lens.position.z*tan*handCam.aspect)/2,.5+lens.position.y/(-lens.position.z*tan)/2,size/(-lens.position.z*tan)/2,smooth(zoom))
 }
 // The magnified picture, drawn just before the main view.
 function render(){
  if(!lens?.visible||!overlay.visible||power<.01){if(!overlay.visible)view.value.w=0;return}
  const px=clamp(Math.round(film.height*SHARE/32)*32,256,864)
  if(target.width!==px)target.setSize(px,px)
  lensCam.fov=2*Math.atan(Math.tan(fovOver(propIndex)*PI/360)*SHARE)*180/PI
  lensCam.far=camera.far;lensCam.updateProjectionMatrix()
  camera.matrixWorld.decompose(lensCam.position,lensCam.quaternion,goal);lensCam.updateMatrixWorld(true)
  const haze=scene.fog.density
  // Magnified, the jungle haze would hide everything worth looking at.
  if(scopedIn())scene.fog.density*=1-.74*smooth(zoom)
  renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,lensCam)
  scene.fog.density=haze;renderer.setRenderTarget(null)
 }
 return {hold,render,off:off_,fits,fovOver,view,lensCam,SHARE,get power(){return power},get lens(){return lens}}
})()
