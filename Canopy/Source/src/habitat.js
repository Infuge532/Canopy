// Botanical geometry. Build each archetype once and reuse it across the landscape.
const habitatLOD=[]
function botanical(kind,small=false){
let p=[],col=[],uv=[],ids=[]
function add(v,c,t,u){
p.push(v.x,v.y,v.z);col.push(c.r,c.g,c.b);uv.push(.5+.5*u,t);return p.length/3-1}
function blade(a,b,w,bow,c,steps,twist=0,spine=false){
const axis=b.clone().sub(a),d=axis.clone().normalize(),side=d.clone().cross(upAxis)
if(side.lengthSq()<.0001)side.set(1,0,0)
side.normalize().applyAxisAngle(d,twist)
let n=side.clone().cross(d).normalize()
let wide=kind==="broad"&&!spine
let start=p.length/3,nx=small||spine?2:wide?7:3
for(let j=0;j<=steps;j++){
let t=j/steps,h=spine?1-.89*t:Math.pow(sin(PI*(.018+.977*t)),kind==='palm'?.49:.71)
let loc=a.clone().addScaledVector(axis,t);loc.y+=bow*sin(t*PI)
for(let k=0;k<nx;k++){
let u=k*2/(nx-1)-1,ridge=abs(u)<.1
if(wide){loc.y+=.0002*sin(22*t+u*3.1);h*=1+.018*sin(22*t+u*3.1)}
let v=loc.clone().addScaledVector(side,u*h*w).addScaledVector(n,(wide?.185-.39*abs(u)+.055*sin(31*t+u*3):ridge?.26:-.1)*h*w)
let tint=c.clone().multiplyScalar((.57+.54*t)*(ridge?1.15:u<0?.88:1.05))
add(v,tint,t,u)
if(j&&k){let i=start+j*nx+k;ids.push(i-nx-1,i-1,i,i-nx-1,i,i-nx)}
}}
}
function leafTone(){return color(choose([0x789a45,0x668b43,0x86a745,0x577d30,0x5e7939,0x839943]))}
function vec(a,l,h){return new V(sin(a)*l,h,cos(a)*l)}
let base=new V()
if(kind==='palm'||kind==='fern'){
let palm=kind==='palm',N=palm?13:8
for(let i=0;i<N;i++){
let a=i*2.4+rand(-.22,.22),r=rand(.72,1.19),lift=palm?rand(-.4,.58):rand(.06,.88),bow=rand(.12,.32),tint=leafTone()
let tip=vec(a,r,lift)
blade(base,tip,palm?.012:.009,bow,color(0x989450),small?3:9,0,true)
let M=small?(palm?10:7):palm?30:15
for(let j=0;j<M;j++)for(let sign of [-1,1]){
let t=.12+.847*(j+rnd()*.36)/M
let pt=tip.clone().multiplyScalar(t);pt.y+=sin(PI*t)*bow
let l=(palm?.243:.174)*sin(PI*(.06+t*.889))**.68*rand(.76,1.07)
let end=pt.clone().add(vec(a+sign*rand(.8,1.44),l,-l*(palm?rand(.29,.87):rand(.04,.36))))
blade(pt,end,(small?.034:palm?.0135:.021)*rand(.74,1.3),.022,tint,small?2:3,rand(-.37,.37))
}}
}else if(kind==='branch'||kind==='shrub'||kind==='ivy'){
let ivy=kind==='ivy',NN=ivy?3:kind==='branch'?10:7
for(let i=0;i<NN;i++){
let a=i*2.4,r=rand(.58,1.14),height=rand(.02,.63)
let tip=ivy?new V(rand(-.41,.41),rand(.14,.57),rand(-.15,.15)):vec(a,r,height)
let origin=ivy?new V(0,-.49,0):base
blade(origin,tip,.011,.047,color(0x64552c),4,0,true)
let m=ivy?6:small?6:11
for(let j=0;j<m;j++){
let t=.08+.89*j/m,pt=origin.clone().lerp(tip,t)
pt.y+=.047*sin(t*PI)
for(let k of [-1,1]){
let l=rand(.12,.32)*(ivy?.77:1)
let b=ivy?new V(k*l,-.16,.08):vec(a+k*rand(.4,1.5),l,rand(-.1,.14))
let end=pt.clone().add(b)
blade(pt,end,l*(small?.46:.33),.039,leafTone(),small?2:3,ivy?rand(.71,1.63):rand(-.81,.85))
}}
}
}else{
for(let j=0;j<(kind==='litter'?1:11);j++){
let a=j*2.4,r=rand(.42,1.01),h=rand(.3,1.1)
let tip=vec(a,r,h)
if(kind==='litter')blade(new V(0,0,-.5),new V(0,0,.5),.22,.075,color(0xe4c491),5)
else{
let pt=tip.clone().multiplyScalar(.21)
blade(base,pt,.011,.03,color(0x6c8a37),2,0,true)
blade(pt,tip,rand(.113,.234),.16,leafTone(),small?5:12,rand(-.6,.6))}
}}
let geo=new T.BufferGeometry()
geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
geo.setIndex(ids);geo.computeVertexNormals();return geo}
function botMaterial(){
let m=lam(0xffffff,{side:T.DoubleSide,vertexColors:true,emissive:0x050802})
m.onBeforeCompile=s=>{
wireCanopy(s)
s.uniforms.canopyWave=plumeWave; s.uniforms.wind=leavesTime;s.uniforms.speckle={value:maps.leafy_grass}
s.vertexShader='varying vec2 leafUV;uniform float wind;uniform vec4 canopyWave;\n'+s.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
${canopyBend('min(1.,length(position))')}
leafUV=uv;float phase=wind*1.3+instanceMatrix[3].x*.8+instanceMatrix[3].z*.44;
float motion=min(1.,length(position))*.009;
transformed.x+=motion*(sin(phase+position.z*2.)+.3*cos(phase*2.43+position.y*4.));
transformed.y+=motion*.52*cos(phase*1.61+position.x*2.);
if(canopyWave.w>0.0){
 vec2 gap=(modelMatrix*instanceMatrix[3]).xz-canopyWave.xy;
 float r=length(gap),delta=r-canopyWave.z;
 float force=exp(-delta*delta*1.65)*canopyWave.w*motion;
 vec3 axis=normalize(vec3(gap.x,0.,gap.y)+vec3(.001));
 vec3 push=axis*mat3(modelMatrix)*mat3(instanceMatrix);
 transformed+=normalize(push+vec3(.0001))*force*8.7;
 transformed.y-=force*3.7;
}
`)
s.fragmentShader='varying vec2 leafUV;uniform sampler2D speckle;\n'+s.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>
float vein=abs(leafUV.x-.5)*2.;
float sizePx=max(fwidth(leafUV.x),fwidth(leafUV.y));
float ridge=1.-smoothstep(.0,.021,vein);
float ridges=sin((leafUV.y-.142*vein+.04*vein*vein)*103.);
float micro=1.-smoothstep(.012,.07,sizePx);
float mottle=texture2D(speckle,leafUV*.36).g;
diffuseColor.rgb*=.81+.23*leafUV.y+.51*mottle+micro*(.085*ridges+.47*ridge+.22*pow(max(0.,ridges),12.));
diffuseColor.rgb+=vec3(.008,.011,.003)*micro*ridge;
`).replace('#include <normal_fragment_maps>',`
normal=normalize(normal+mat3(viewMatrix)*vec3(.079*micro*ridges,.54,0.));
if (length(vViewPosition)<.34)discard;
`)}
return m}
function replant(){
let storeSeed=seed;seed=87321
let library={},material=botMaterial()
for(let b of batches.keys())if(b.plant){
let k=b.plant
if(!library[k])library[k]=[botanical(k),botanical(k,true)]
b.geo=library[k][0];b.low=library[k][1];b.mat=material}
seed=storeSeed}
function treeDetail(){
if(valleyFloor)valleyFloor.visible=hypot(max(0,abs(camera.position.x)-52),max(0,abs(camera.position.z)-52))<79
for(let b of nearScans){
let d=hypot(camera.position.x-b.x,camera.position.z-b.z)
b.m.visible=d<b.d*(prefs.detail===2?1:prefs.detail?.78:.61)
let distance=b.m.userData.floor==='pebble'?[3.9,5.1,6.8][prefs.detail]:[5,9,13][prefs.detail]
b.m.geometry=d<distance?b.hi:b.lo}
for(let b of habitatLOD){
let d=hypot(b.x-camera.position.x,b.z-camera.position.z)
b.m.geometry=d<([2.9,5.5,10][prefs.detail]+b.span*.63)?b.hi:b.lo
b.m.visible=d<(prefs.detail?39:25)+b.span
}}
function roughStone(material){
material.onBeforeCompile=s=>{
wireCanopy(s)
s.uniforms.moss={value:maps.leafy_grass}
s.uniforms.detail={value:maps.rock_pitted_mossy}
s.uniforms.stoneN={value:maps.mossy_rock_norm}
s.vertexShader='varying vec3 posWS;varying vec3 faceWS;\n'+s.vertexShader.replace('#include <project_vertex>',`
#include <project_vertex>
posWS=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
faceWS=inverseTransformDirection(transformedNormal,viewMatrix);
`)
s.fragmentShader='varying vec3 posWS;varying vec3 faceWS;uniform sampler2D moss,detail,stoneN;\n'+s.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>
vec3 wt=pow(abs(normalize(faceWS)),vec3(4.));
wt/=max(.001,wt.x+wt.y+wt.z);
vec3 ip=posWS*.68;
vec3 texrock=texture2D(detail,ip.zy).rgb*wt.x+texture2D(detail,ip.xz).rgb*wt.y+texture2D(detail,ip.xy).rgb*wt.z;
vec3 fleck=texture2D(moss,posWS.xz*.75+vec2(.23,-.32)*posWS.y).rgb;
float damp=max(1.-smoothstep(.04,.5+fleck.g*.65,posWS.y),canopyAir.y*smoothstep(-.24,.83,faceWS.y+.14+fleck.r));
float canopyMoss=smoothstep(.53,.92,faceWS.y+fleck.g*.92+.14*sin(ip.x*6.1+ip.z*5.));
vec3 grey=vec3(dot(texrock,vec3(.26,.6,.14)));
diffuseColor.rgb=mix(diffuseColor.rgb*.72+texrock*.092+grey*.044,vec3(.22,.26,.058)*fleck*2.1+texrock*.12,canopyMoss*.79);
diffuseColor.rgb*=mix(.59,1.,1.-damp);
`).replace('#include <roughnessmap_fragment>',`
#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.23,damp*(1.-.31*canopyMoss));
`).replace('#include <normal_fragment_maps>',`
#include <normal_fragment_maps>
vec3 bump=texture2D(stoneN,posWS.xz*1.71+posWS.y*.54).rgb*2.-1.;
normal=normalize(normal+mat3(viewMatrix)*vec3(bump.x,.08*bump.y,bump.y)*.28);
`)}
return material}
function soilCover(){
let saved=seed;seed=609294
let bark=std(0x796951,{map:maps.bark_brown_02,normalMap:maps.bark_brown_02_norm})
let sticks=[]
for(let i=0;i<5;i++){
let parts=[]
let start=new V(0,0,0)
for(let j=0;j<6;j++){
let to=new V((j+1)*.133,rand(.007,.048),rand(-.046,.046))
line(parts,start,to,.025-j*.003,.022-j*.003,6)
if(j==3)line(parts,start,to.clone().add(new V(0,.014,.154)),.012,.004,5)
start=to}
sticks.push(Object.assign(batch(merge(parts),bark,false),{floor:"stick"}))}
let leaf=batch(botanical('litter'),botMaterial(),false);leaf.floor='leaf'
for(let j=0;j<8200;j++){
let a=rnd()*TAU,r=sqrt(rnd())*28,x=sin(a)*r,z=cos(a)*r,y=ground(x,z)
if(y<.047||z< -14||onTrail(x,z))continue
let sz=rand(.046,.167),tilt=rand(-.3,.3)
put(leaf,x,y+.019,z,sz*.75,sz,sz*1.13,rand(0,TAU),tilt*.18,.021,choose([0x553219,0x996b34,0x96602c,0xc9b769,0x643310,0x969358]))
if(j%16===0)put(choose(sticks),x,y+.007,z,sz*6,sz*5,sz*6,rand(0,TAU))}
// Ferns on rock ledges and climbing plants soften the exposed waterfall rim.
let cliffFern=batch(botanical('fern'),botMaterial())
let drape=batch(botanical('ivy'),botMaterial())
for(let s of [-1,1])for(let i=0;i<24;i++){
let x=river(-17)+s*rand(1.67,6.8),z=rand(-15.9,-14.7)
let y=0
for(let rock of solids)if(rock.top>1.5&&rock.z< -15&&hypot(x-rock.x,z-rock.z)<rock.r*.94)y=max(y,rock.top)
if(y<1.4)continue
y=ledgeLevel(x,z);if(y<1.4)continue
put(cliffFern,x,y-.25,z,rand(.64,1.44),1.17,1.25,rnd()*TAU)
for(let j=0;j<3+i%5;j++)put(drape,x+.16*cos(j*.67+i),y-.19*j,z+.056+.017*j,.49+.163*sin(i),.59,.56,i+j*.2)}
let boulder=batch(scanGeo.rock_moss_set_01[2],roughStone(std(0xb3b7a2,{map:maps.mossy_rock,normalMap:maps.mossy_rock_norm})))
let bush=batch(botanical('shrub',true),botMaterial());bush.limit=38
for(let i=0;i<195;i++){
let a=rand(0,TAU),r=rand(27.6,40),x=sin(a)*r,z=cos(a)*r
if(bank(x,z)<.2||z<-17&&abs(x)<12)continue
let y=ground(x,z),s=rand(.81,2.97)
if(i%3===0)put(boulder,x,y-.28,z,s,s*rand(.51,1.19),s*.78,rnd()*TAU)
put(bush,x,y-.121,z,s*1.11,s*1.31,s,rnd()*TAU)}
seed=saved}
