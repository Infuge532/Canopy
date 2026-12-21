// Shared close-up materials, custom profiles and animated overlays.
let bladeFilm={value:0},bladeCover={value:0}
function detailMetal(mat){
mat.onBeforeCompile=s=>{
s.uniforms.scratches={value:wear}
s.vertexShader='varying vec3 castPoint;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncastPoint=position;')
s.fragmentShader='varying vec3 castPoint;uniform sampler2D scratches;\n'+s.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>
vec2 smp=vec2(castPoint.z+castPoint.x*.63,castPoint.y+castPoint.x*.46)*3.2;
float patina=texture2D(scratches,smp).r;
float rim=clamp(length(fwidth(normalize(vNormal)))*1.82,0.,1.);
diffuseColor.rgb*=.87+.38*patina;
diffuseColor.rgb+=vec3(.13,.123,.11)*rim*smoothstep(.32,.7,patina);
`).replace('#include <roughnessmap_fragment>',`
#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+.18*(patina-.46)-.09*rim,.22,.72);
`)}
}
function fieldKnife(g){
const bevel=std(0x888884,{roughness:.31,metalness:.78,envMapIntensity:.76,side:T.DoubleSide,vertexColors:true})
bevel.onBeforeCompile=s=>{
s.uniforms.steelgrain={value:wear};s.uniforms.residue=bladeFilm
s.vertexShader='varying vec2 face;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nface=uv;')
s.fragmentShader='varying vec2 face;uniform sampler2D steelgrain;uniform float residue;\n'+s.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>

float grain=texture2D(steelgrain,face).r;
float line=texture2D(steelgrain,vec2(face.x*.32,face.y)).g;
float grainY=texture2D(steelgrain,vec2(face.x*.07,face.y*1.6)).r;
float brushed=.77+.28*grain+.3*line+.25*grainY;
float glint=.52*exp(-abs(face.y-.054)*126.)+.28*exp(-abs(face.y-.625)*194.);
diffuseColor.rgb=diffuseColor.rgb*brushed+vec3(.22,.235,.24)*glint;
float mark=residue*smoothstep(.46,.58,face.x*.53+grain*.28+line*.19+.05*sin(face.y*74.));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.109,.002,.003)*(.47+grain),mark);
`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+.13*grain,.21,mark);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-mark;')}
let pos=[],uv=[],col=[],ix=[]
for(let sign of [-1,1])for(let strip=0;strip<6;strip++){
let start=pos.length/3
for(let i=0;i<=68;i++){
let t=i/68,tip=clamp((t-.57)/.43),hi=.023-.014*tip**1.56,lo=-.026+.035*tip**2.45+.004*(1-smooth((t-.045)/.07))
let h=hi-lo,th=.0043*(1-tip**2)
let sections=[[0,0],[.054,.29],[.48,1],[.63,1],[.76,.96],[.967,.87],[1,0]]
for(let k=0;k<2;k++){
let [y,x]=sections[strip+k],c=[1.24,.47,.22,.28,.21,.75][strip]
pos.push(sign*x*th,lo+y*h,-.089-t*.269);uv.push(t,y);col.push(c,c,c)
}
let a=start+i*2;if(i)ix.push(a-2,a-1,a,a,a-1,a+1)
}}
let geom=new T.BufferGeometry()
for(let [name,data,size] of [['position',pos,3],['uv',uv,2],['color',col,3]])geom.setAttribute(name,new T.Float32BufferAttribute(data,size))
geom.setIndex(ix);geom.computeVertexNormals();mesh(g,geom,bevel)
let grip=collar(g,rubber,0,0,.009,.026,.195,.001);grip.scale.y=1.21
for(let j=0;j<17;j++)collar(g,thread,0,0,-.075+j*.011,.027,.006,.023).scale.y=1.2
box(g,graphite,0,0,-.089,.044,.096,.017,.008).rotation.x=.12
for(let side of [-1,1]){
screw(g,.0215*side,0,-.089,.005,side*PI/2)
let logo=panel(g,.0045*side,.006,-.129,.041,.012,marking('CNP  /  07','SIERRA'),side*PI/2)
logo.material.opacity=.67}
collar(g,graphite,0,0,.11,.029,.019,.002)
for(let i=0;i<10;i++)box(g,steel,0,.023,-.096-i*.0047,.007,.002,.002,.0007)
}
function atelier(g){
for(let mat of [graphite,edge,black,ceramic])detailMetal(mat)
graphite.color.set(0x494e51);black.color.set(0x25272a);edge.color.set(0x838680)
// The 2.24 rifle carries its own detail; these pieces belong to the old body.
if(g.userData.modern)return
let optic=g.children.find(o=>o.isGroup&&abs(o.position.y-.124)<.001)
for(let s of [-1,1]){
let x=.054*s
for(let i=0;i<3;i++)box(optic,black,x,-.017,.008+i*.012,.002,.019,.006,.001).rotation.x=.22
screw(optic,x,-.004,.029,.004,s*PI/2)
cable(optic,edge,[[.046*s,-.025,.043],[.046*s,.02,.043],[.04*s,.036,.043],[.025*s,.039,.043],[0,.041,.043]],.00062)
let cap=group(g,s*.038,.013,.149);cap.rotation.y=s*PI/2
collar(cap,black,0,0,.004,.017,.012,.003)
collar(cap,edge,0,0,.011,.014,.002,.011)
screw(cap,0,0,.012,.009)
box(g,edge,s*.033,.021,.21,.012,.013,.086,.004)
for(let i=0;i<7;i++)box(g,black,s*.04,.021,.19+.007*i,.003,.012,.003,.001).rotation.x=-.26
}
cable(g,black,[[-.032,.03,.24],[-.051,.043,.202],[-.048,.046,.142],[-.03,.035,.086]],.004)
panel(g,-.037,.007,.224,.043,.018,marking('07 / A','C N P'),-PI/2)
let dial=group(g,-.035,.049,.17);dial.rotation.x=-PI/2
collar(dial,graphite,0,0,0,.017,.021,.001)
collar(dial,edge,0,0,.01,.016,.003,.013)
for(let j=0;j<24;j++){
let a=j*TAU/24
box(dial,black,.017*sin(a),.017*cos(a),0,.002,.002,.014,.0006).rotation.z=-a}
screw(dial,0,0,.011,.008)
}

