// Consolidate rigid accessories while keeping articulated joints separate.
function stitch(parent){
let parts=new Map()
parent.updateMatrixWorld(true)
let undo=parent.matrixWorld.clone().invert()
parent.traverse(o=>{
if(!o.isMesh)return
let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
g.applyMatrix4(new T.Matrix4().multiplyMatrices(undo,o.matrixWorld))
if(!parts.has(o.material))parts.set(o.material,[])
parts.get(o.material).push(g)})
parent.clear()
for(let [mat,pieces] of parts)mesh(parent,merge(pieces),mat).receiveShadow=true
}
const wardrobe=[0x545947,0x384143,0x625d4e,0x484f43,0x484745,0x574e40,0x525957]
function fatigues(o,index){
let g=o.geometry=o.geometry.clone(),p=g.attributes.position,idx=g.index.array,keep=[]
// Remove the hood and vertical collar from the underlying animation mesh.
for(let i=0;i<idx.length;i+=3){
let mid=(p.getZ(idx[i])+p.getZ(idx[i+1])+p.getZ(idx[i+2]))/3
let x=abs((p.getX(idx[i])+p.getX(idx[i+1])+p.getX(idx[i+2]))/3)
if(mid>145&&x<20)continue
keep.push(idx[i],idx[i+1],idx[i+2])}
g.setIndex(keep)
o.material.onBeforeCompile=s=>{
s.uniforms.clothPrint={value:camo.map};s.uniforms.textile={value:maps.denim_fabric_norm};s.uniforms.tint={value:color(wardrobe[index%7])}
s.vertexShader='varying vec3 suit;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsuit=position;')
s.fragmentShader='uniform sampler2D clothPrint,textile;uniform vec3 tint;varying vec3 suit;\n'+s.fragmentShader.replace('#include <map_fragment>',`
#include <map_fragment>
vec2 seam=vec2(suit.x+.47*suit.y,suit.z+.69*suit.y+.27*suit.x);
float greyscale=dot(diffuseColor.rgb,vec3(.32,.51,.17));
vec3 printCol=texture2D(clothPrint,seam*.013).rgb*.46+texture2D(clothPrint,suit.xz*.016-suit.y*.018).rgb*.54;
float wrinkle=sin(seam.y*1.54+sin(seam.x*.41)+suit.y*.27);
vec3 fatigues=tint*(.23+.051*wrinkle+greyscale*.45)+min(printCol,vec3(.22))*.44;
float fabricMask=smoothstep(16.,25.,suit.z)*(1.-smoothstep(68.,76.,abs(suit.x)));
diffuseColor.rgb=mix(vec3(.023,.025,.024)*(.64+greyscale),fatigues,fabricMask);
`).replace('#include <normal_fragment_maps>',`
#include <normal_fragment_maps>
vec3 thread=texture2D(textile,seam*.041).xyz-.5;
normal=normalize(normal+vec3(thread.xy*.58+vec2(.013,.032)*wrinkle,.0));
`)}
o.material.roughness=.89}
function fieldHead(h,index){
let hood=std(wardrobe[index%7],{map:fabric,normalMap:maps.denim_fabric_norm})
let shell=std(wardrobe[(index+2)%7],{map:wear,roughness:.73})
let lensMat=std(index%3?0x403e32:0x2d414d,{roughness:.19,metalness:.57,envMapIntensity:1.65})
// Sculpted cloth head covering. Each ring varies in breadth, depth and forward offset.
const rings=[[-.218,.081,.081,.04],[-.17,.096,.084,.035],[-.131,.085,.078,.014],[-.116,.072,.091,-.021],[-.096,.081,.105,-.018],[-.064,.09,.111,-.012],[-.033,.094,.114,-.011],[-.004,.092,.108,-.007],[.054,.088,.101,.002],[.095,.07,.082,0],[.107,.03,.05,0]]
let pos=[],uv=[],ids=[]
for(let [i,[y,w,d,z]] of rings.entries())for(let k=0;k<=32;k++){
let a=TAU*k/32,r=1+.024*sin(i*3.73+cos(a)*2.73+sin(a)*3)
let nose=.023*Math.exp(-(((y+.045)/.025)**2))*max(0,cos(a))**32
pos.push(w*sin(a)*r,y,z-d*cos(a)*r-nose);uv.push(k/32,i/10)
let j=i*33+k;if(i&&k)ids.push(j-34,j,j-33,j-34,j-1,j)}
let g=new T.BufferGeometry()
g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals()
mesh(h,g,hood)
for(let j=0;j<3;j++)ell(h,hood,0,-.174-j*.019,.019,.114+j*.009,.035,.107).rotation.z=.11*sin(j+index)
ell(h,shell,0,.042,.002,.124,.106,.14)
ell(h,black,0,.014,.002,.125,.036,.143)
ell(h,shell,0,.027,.003,.127,.032,.146)
for(let s of [-1,1]){
let lensGroup=group(h,s*.044,-.026,-.111);lensGroup.rotation.y=-s*.27;lensGroup.rotation.z=s*.102
box(lensGroup,black,0,0,0,.094,.056,.033,.015)
box(lensGroup,lensMat,0,0,-.012,.081,.043,.023,.011)
cable(h,black,[[s*.079,-.029,-.109],[s*.103,-.015,-.069],[s*.11,-.021,.017]],.012)
box(h,shell,s*.116,-.047,.004,.044,.095,.079,.021)
box(h,black,s*.121,.016,0,.025,.033,.151,.01)
box(h,trim,s*.134,.016,.017,.006,.015,.064,.002)
for(let k=0;k<3;k++)box(h,black,s*.139,-.046+k*.009,.005,.004,.004,.032,.001)
cable(h,rubber,[[s*.106,-.051,.019],[s*.077,-.086,-.066],[s*.036,-.113,-.105],[0,-.115,-.107]],.007)
cable(h,packCloth,[[s*.084,.009,-.101],[s*.044,.13,-.05],[s*.044,.127,.073],[s*.08,.014,.11]],.005)
}
box(h,graphite,0,.057,-.136,.055,.064,.017,.006)
box(h,black,0,.064,-.147,.032,.033,.011,.003)
cable(h,black,[[-.128,-.055,-.016],[-.136,-.073,-.085],[-.09,-.074,-.133],[-.027,-.079,-.15]],.003)
ell(h,rubber,-.027,-.079,-.15,.021,.01,.012)
stitch(h)}
function straps(a,index){
let chest=a.harness
for(let s of [-1,1]){
cable(chest,packCloth,[[s*.144,-.11,-.16],[s*.142,.102,-.102],[s*.15,.118,.054],[s*.135,-.068,.17]],.027)
box(chest,trim,s*.13,.016,-.162,.044,.023,.009,.003)
for(let k=0;k<3;k++)box(chest,black,s*.111,-.035+k*.027,-.184,.084,.015,.007,.003)}
cable(chest,black,[[-.19,-.04,-.17],[-.196,.087,-.1],[-.138,.133,-.042],[-.08,.129,.04]],.006)
box(chest,graphite,-.169,.003,-.169,.055,.096,.039,.009)
for(let i=0;i<6;i++)box(chest,black,-.169,-.017+i*.008,-.19,.047,.005,.005)
if(index%2===0)tube(chest,black,new V(.17,.019,.196),new V(.186,.299,.228),.005)
stitch(chest);stitch(a.prop);a.guards=[]
for(let s of [-1,1]){
let prefix='mixamorig'+(s>0?'Right':'Left')
let upper=a.skin.getObjectByName(prefix+'Arm'),lower=a.skin.getObjectByName(prefix+'Leg')
let shoulder=group(a.root),knee=group(a.root)
a.guards.push({shoulder,upper,knee,lower,s})
let uniform=std(wardrobe[index],{map:fabric,normalMap:maps.denim_fabric_norm})
ell(shoulder,uniform,0,0,0,.088,.127,.094)
box(shoulder,packCloth,s*.072,-.009,0,.041,.145,.122,.018)
box(shoulder,cloth,s*.095,-.004,0,.012,.084,.093,.005)
for(let i=0;i<2;i++)for(let k of [-1,1])box(shoulder,trim,s*.102,.008-i*.024,k*.014,.004,.009,.037,.001).rotation.x=k*.55
ell(knee,packCloth,0,.009,0,.079,.033,.085)
ell(knee,cloth,0,-.064,0,.073,.022,.081)
ell(knee,graphite,0,0,-.069,.063,.079,.034)
for(let j=0;j<3;j++)box(knee,rubber,0,.013-j*.017,-.101,.072,.008,.007,.003)
stitch(knee);stitch(shoulder)
let leg=a.skin.getObjectByName('mixamorig'+(s>0?'Right':'Left')+'UpLeg')
let pouch=group(leg,0,19,0)
let scale=leg.getWorldScale(new V()).x
pouch.scale.setScalar(1/scale);pouch.position.y=.19/scale
ell(pouch,black,0,0,0,.095,.024,.097)
box(pouch,cloth,.087*s,0,0,.058,.161,.132,.019)
box(pouch,packCloth,.115*s,-.034,0,.024,.068,.135,.01)
stitch(pouch)}
}
