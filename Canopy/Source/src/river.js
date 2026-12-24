// Each clump contains separate tapered, curved blades. Keep the vertex data
// in a few reusable meshes and let the GPU bend the tips at runtime.
const grassPatches=[],track=Array.from({length:8},()=>new T.Vector3(500,500,0))
function grow(){
let saved=seed;seed=563483
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
mat.onBeforeCompile=s=>{
wireCanopy(s)
s.uniforms.time=leavesTime;s.uniforms.tracks={value:track}
s.vertexShader='uniform float time;uniform vec3 tracks[8];\n'+s.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
vec3 worldBase=(modelMatrix*instanceMatrix[3]).xyz;
float phase=dot(worldBase.xz,vec2(1.29,.81))+position.x*5.;
float breeze=.6*sin(time*1.81+phase)+.31*sin(3.5*time+phase*2.)+.09*sin(6.2*time+phase);
vec2 offset=vec2(breeze*.058,.024*cos(phase+time*2.2))*canopyAir.x;
float push=0.;
if(distance(cameraPosition.xz,worldBase.xz)<8.)for(int i=0;i<8;i++){
 vec2 delta=worldBase.xz-tracks[i].xy;
 float m=tracks[i].z*(1.-smoothstep(.03,.69,length(delta)));
 offset+=delta*m*1.45;
 push=max(push,m);
}
transformed.y*=1.-push*.61*uv.y;
vec3 bend=vec3(offset.x,0.,offset.y);
transformed+=transpose(mat3(instanceMatrix))*bend*uv.y*uv.y;
`)
s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
normal=normalize(normal*.54+mat3(viewMatrix)*vec3(0.,.85,0.));
`)}
Foliage.wire(mat,{up:.3,through:.9})
function tuft(n){
let vertices=[],indices=[],uv=[],colors=[],steps=n<12?2:4
for(let j=0;j<n;j++){
let a=rand(0,TAU),r=sqrt(rnd())*.15,X=sin(a),Z=cos(a),x=r*X,z=r*Z
let length=rand(.14,.46)*(1.17-r*2.26),width=rand(.0025,.0075),bend=rand(.07,.32),twist=rand(-1.6,1.6)
let c=choose([0x6d7a3c,0x55702f,0x838b48,0x5d7a3d,0xa3935a,0x4f6f3c,0xb39d68,0x71803f]),base=vertices.length/3
for(let i=0;i<=steps;i++){
let t=i/steps,w=width*(1-t**1.65),u=a+t*twist
let shade=color(c).multiplyScalar(.34+.72*sqrt(t))
for(let side of [-1,1]){
vertices.push(x+X*bend*t*t+cos(u)*w*side,length*(t-.26*t*t*t),z+Z*bend*t*t-sin(u)*w*side)
uv.push(side,t);colors.push(shade.r,shade.g,shade.b)}
if(i){let b=base+i*2;indices.push(b-2,b-1,b);if(i<steps)indices.push(b,b-1,b+1)}
}}
let g=new T.BufferGeometry()
for(let [k,v,n] of [['position',vertices,3],['uv',uv,2],['color',colors,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n))
g.setIndex(indices);g.computeVertexNormals();return g}
let full=tuft(34),coarse=tuft(11)
for(let gx=-30;gx<30;gx+=6)for(let gz=-18;gz<30;gz+=6){
let mats=[]
for(let i=0;i<670;i++){
let x=gx+rnd()*6,z=gz+rnd()*6,y=ground(x,z),b=bank(x,z)
if(y<.038||hypot(x,z)>31)continue
let patch=.5+.24*sin(2.73*x+.5*z)+.23*sin(z*3.5+.7*x)+.15*cos(x*5.7-z*4.6)
let path=abs(b-1.6-.56*sin(.8*z))
if(onTrail(x,z)){path=abs(x-templeX)-(z<11.4?1.52:.06);if(path<.46)continue}
let amount=smooth((path-.25)/.98)
if(rnd()>amount*(.54+patch)+.044)continue
let size=rand(.45,1.17)*(.66+.88*patch)*(.34+.84*amount)
if(b<.64)size*=1.39
dummy.rotation.set(0,rand(0,TAU),0);dummy.position.set(x,skinY(x,z)-.042,z);dummy.scale.set(size,size,size);dummy.updateMatrix()
if(!reserved(x,z))mats.push(dummy.matrix.clone())}
if(!mats.length)continue
let own=ownShape(full),obj=new T.InstancedMesh(own,mat,mats.length)
mats.forEach((m,i)=>obj.setMatrixAt(i,m));obj.receiveShadow=true;scene.add(obj)
grassPatches.push({obj,x:gx+3,z:gz+3,full:own,coarse:ownShape(coarse)})}
seed=saved}
function updateGrowth(){
// Reserve a track for the camera owner, who is hidden in first person.
let origin=player.root.position
track[0].set(origin.x,origin.z,origin.y-stairY(origin.x,origin.z)<.45?1:0)
let j=1
for(let a of actors){
 if(a===player||!a.root.visible||j===track.length)continue
 let p=a.root.position
 if(p.distanceToSquared(origin)>81||p.y-stairY(p.x,p.z)>.45)continue
 track[j++].set(p.x,p.z,1)
}
for(;j<track.length;j++)track[j].z=0
for(let b of grassPatches){
let d=hypot(camera.position.x-b.x,camera.position.z-b.z)
b.obj.visible=d<(prefs.detail===2?23:prefs.detail?16:12)
b.obj.geometry=d<(prefs.detail===2?9:prefs.detail?7:4)?b.full:b.coarse
b.obj.count=!prefs.detail?Math.floor(b.obj.instanceMatrix.count*(d<7?.69:.24)):d<11?b.obj.instanceMatrix.count:Math.floor(b.obj.instanceMatrix.count*.47)
}}
const ripples=Array.from({length:14},()=>new T.Vector4(0,0,-50,0))
let rippleIndex=0
const dropGeo=new T.SphereGeometry(1,9,6),dropMat=std(0x98c1c7,{transparent:true,opacity:.54,roughness:.09,metalness:.64,envMapIntensity:3,depthWrite:false})
function splash(x,z,force=1){
if(ground(x,z)>.018)return
ripples[rippleIndex++%ripples.length].set(x,z,now,force)
for(let j=0;j<Math.ceil(23*force);j++){
let ang=rnd()*TAU,r=rand(.31,1.63)*force,k=rand(.003,.015)*force
let obj=Bits.take(dropGeo,dropMat,4);obj.position.set(x,.036,z);obj.scale.set(k,k*rand(1.31,2.12),k)
let vel=new V(sin(ang)*r,rand(.6,2.6)*force,cos(ang)*r)
blood.push({obj,vel,life:.68,water:true})}
let distance=hypot(camera.position.x-x,camera.position.z-z)
if(distance<15){let amp=.36*force/(1+distance*.37)
noise(1300,amp,.35);noise(3550,amp*.8,.47,.078)
for(let i=0;i<4;i++)tone(rand(240,480),rand(620,1240),amp*.076,.078,.055*i)}}
function riverbed(){
let n=256,h=new Uint8Array(n*n)
for(let i=0;i<n*n;i++)h[i]=255*clamp(.5-ground((i%n+.5)/n*24-12,(Math.floor(i/n)+.5)/n*56-22)*.6)
let t=new T.DataTexture(h,n,n,T.RedFormat)
t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
const flowing=`
uniform vec2 canopyAir;uniform vec3 canopySun;
uniform sampler2D wave,skyTex,refImage,bed;uniform float liveMirror;
uniform mat4 refVP;
uniform float time;
uniform vec4 circles[14];
varying vec3 p;
void main(){
 vec2 q=p.xz;
 float depth=max(0.,(texture2D(bed,(q+vec2(12.,22.))/vec2(24.,56.)).r-.5)*1.667);
 if(q.y>33.)depth=clamp((2.3+.5*sin(q.y*.38)+1.45*exp(-pow(abs(q.y-62.)/8.2,2.))-abs(q.x-2.65*sin(q.y*.2)-1.9*cos(q.y*.09)))*.56,0.,.57);
 float turbulence=1.-smoothstep(1.,5.8,distance(q,vec2(.86,-13.5)));
 vec2 flow=vec2(.021*sin(q.y*.23),.085+.034*turbulence);
 vec2 uv=q*.119-flow*time;
 vec2 n=texture2D(wave,uv).xy+texture2D(wave,q.yx*.307-vec2(.112,.009)*time).yx-1.;
 n+=.34*(texture2D(wave,q*.65+vec2(.034,-.136)*time).rg-.5);
 float froth=0.;
 float surfaceFoam=smoothstep(.41,.73,texture2D(wave,q*.98+time*.11).r);
 for(int i=0;i<14;i++){
   float age=time-circles[i].z;
   if(age<0.||age>2.)continue;
   vec2 offset=q-circles[i].xy;float d=length(offset);
   float crest=d-age*1.37+.046*n.x+.015*sin(offset.x*17.+offset.y*11.);
   float weight=circles[i].w*exp(-abs(crest)*6.-1.45*age);
   n+=offset/max(.02,d)*weight*sin(crest*39.)*1.15;
   froth+=weight*max(.0,sin(crest*41.))*.103;
   froth+=.086*exp(-abs(crest+.12)*28.-age*1.73)*circles[i].w;
   froth+=surfaceFoam*exp(-d*3.-age*4.)*circles[i].w;
 }
 float nearFalls=1.-smoothstep(0.,4.9,distance(q,vec2(.86,-13.5)));
 float edge=1.-smoothstep(.015,.128,depth);
 float fine=texture2D(wave,q*.36-flow*time).g;
 froth+=smoothstep(.47,.69,fine)*(.28*edge+nearFalls*.99);
 n*=.73+.52*turbulence+.24*canopyAir.x;
 vec3 N=normalize(vec3(n.x*.21,1.,n.y*.19)),v=normalize(p-cameraPosition);
 if(!gl_FrontFacing){
   float cosine=max(.0,dot(v,N));
   float mirrorWeight=1.-smoothstep(.598,.734,cosine);
   vec3 underside=mix(vec3(.29,.49,.38),vec3(.028,.165,.123),mirrorWeight);
   underside*=.88+.53*fine+.18*n.y;
   gl_FragColor=vec4(mix(underside,vec3(.69,.84,.75),min(.64,froth)),.23+.55*mirrorWeight);
   #include <colorspace_fragment>
   return;
 }
 vec3 r=reflect(v,N);
 float f=.02+.98*pow(1.-max(0.,dot(-v,N)),4.2);
 vec3 sky=texture2D(skyTex,vec2(.5+atan(r.z,r.x)/6.283,.5+asin(clamp(r.y,-1.,1.))/3.14159)).rgb;
 vec4 clip=refVP*vec4(p,1.);
 vec2 coords=clip.xy/clip.w*.5+.5+n*vec2(.019,.051);
 float inside=smoothstep(.0,.064,min(min(coords.x,1.-coords.x),min(coords.y,1.-coords.y)));
 // Muddy water gives back how bright the sky is more than its colour.
 vec3 env=mix(sky,vec3(dot(sky,vec3(.25,.6,.15))),.72)*vec3(.35,.39,.36);
 if(liveMirror>.0&&clip.w>0.){vec3 seen=texture2D(refImage,clamp(coords,.001,.999)).rgb;env=mix(env,mix(seen,vec3(dot(seen,vec3(.25,.6,.15))),.6),.93*inside*liveMirror);}
 float glint=pow(max(dot(r,canopySun),0.),138.)*smoothstep(0.,.38,canopySun.y);
 float glow=pow(max(0.,1.-abs(n.x+.46*n.y)*4.1),7.);
 vec3 base=mix(vec3(.105,.112,.07),vec3(.03,.047,.034),smoothstep(.0,.5,depth))*(.86+.22*fine+.2*glow);
 // Distorted patterns are strongest over shallow, sunlit patches. Keep the
 // original riverbed visible through the clear margins.
 float caustic=(1.-smoothstep(.006,.105,abs(n.x*.55+n.y*.74+fine*.13)))*smoothstep(.02,.42,canopySun.y);
 float shallows=(1.-smoothstep(.12,.41,depth))*smoothstep(.01,.065,depth);
 base+=vec3(.05,.052,.03)*caustic*shallows;
 vec3 c=mix(base,env,clamp(.13+f,0.,.96))+vec3(1.,.88,.67)*glint*2.65;
 c=mix(c,vec3(.7,.72,.66),min(.8,froth*.8));
 gl_FragColor=vec4(mix(c,vec3(.4,.42,.37),smoothstep(12.,55.,length(p-cameraPosition))*.47),clamp(.16+depth*.73+f*.67+froth,.17,.98));
 #include <colorspace_fragment>
}`

