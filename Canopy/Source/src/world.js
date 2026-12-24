const $=id=>document.getElementById(id),V=T.Vector3,PI=Math.PI,TAU=PI*2,{sin,cos,abs,hypot,max,min,sqrt}=Math
const clamp=(a,l=0,h=1)=>max(l,min(h,a)), mix=(a,b,t)=>a+(b-a)*t,smooth=t=>clamp(t)**2*(3-2*clamp(t))
let outpostReady=false
// Mission 2 reshapes a stretch of far jungle while it is being played (ridge.js).
let ridgeLand=null
// The duel map Sluice stands far out in the jungle on ground of its own. Its
// floor is one height for every spot: gatehouses 0, bank up to 2.2, basin -1.
const SLUICE={x:420,z:-60,y:null}
function sluiceFloor(u,w){
 const a=abs(w)
 if(a>=15)return 0
 if(u<-5)return 2.2*clamp((15-a)/4.5)
 if(u<=5)return -clamp((15-a)/3)
 if(u<7&&abs(a-8)<1)return (u-5)/2-1
 return 0
}
function sluiceNear(x,z,pad=0){return abs(x-SLUICE.x)<=13+pad&&abs(z-SLUICE.z)<=20+pad}
// 2.24: more PvP-only maps out past Sluice (duelMaps.js), each on a flat lot of
// its own. Their floor heights come from duelMaps.js; the lot is levelled here
// so the ground under them never shows. Nothing is built until a match is
// played on one, and the solo game never goes there.
const DUEL_LOTS=[{id:'yard',x:420,z:70,hw:16,hd:22,y:null},{id:'ruins',x:540,z:70,hw:14,hd:14,y:null},
 // 2.26: two big ones with floors above floors. `dig` is how far the soil goes down.
 {id:'meridian',x:660,z:-70,hw:18,hd:26,y:null,dig:2.6},{id:'drydock',x:660,z:80,hw:18,hd:28,y:null,dig:3.7},
 {id:'laststop',x:790,z:0,hw:17,hd:27,y:null,dig:2}]
function duelLotAt(x,z,pad=0){if(x<380)return null;for(const m of DUEL_LOTS)if(abs(x-m.x)<=m.hw+pad&&abs(z-m.z)<=m.hd+pad)return m;return null}
function duelGround(x,z,level){
 for(const m of DUEL_LOTS){
  if(m.y===0)continue
  const out=hypot(max(0,abs(x-m.x)-m.hw-.4),max(0,abs(z-m.z)-m.hd-.4))
  if(out>16)continue
  if(m.y===null){m.y=0;m.y=ground(m.x,m.z)}
  return out?mix(m.y+.35+1.5*smooth(out/5),level,smooth((out-5)/11)):m.y-(m.dig||1.9)
 }
 return level
}
function sluiceGround(x,z,level){
 const out=hypot(max(0,abs(x-SLUICE.x)-13.4),max(0,abs(z-SLUICE.z)-20.4))
 if(out>16)return level
 if(SLUICE.y===null){SLUICE.y=0;SLUICE.y=ground(SLUICE.x,SLUICE.z);}
 // Under the floors the soil stays out of sight; outside it rises to a bank.
 return out?mix(SLUICE.y+.35+1.5*smooth(out/5),level,smooth((out-5)/11)):SLUICE.y-1.9
}
let seed=25237
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const rand=(a,b)=>mix(a,b,rnd()),choose=a=>a[Math.floor(rnd()*a.length)]
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance',alpha:false})
renderer.autoClear=false
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene(),camera=new T.PerspectiveCamera(71,innerWidth/innerHeight,.032,160)
const overlay=new T.Scene(),handCam=new T.PerspectiveCamera(65,camera.aspect,.015,5)
const fullRatio=()=>min(max(1.11,devicePixelRatio),1.5,2380/innerWidth);let ratio=fullRatio()
function resize(){renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);camera.aspect=handCam.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();handCam.updateProjectionMatrix()}
addEventListener('resize',resize);resize()
const color=c=>new T.Color(c),texLoader=new T.TextureLoader(),maps={}
const loadTextures=Promise.all(Object.entries(DATA).filter(([k,v])=>typeof v==='string'&&v.startsWith('data:')).map(async ([k,v])=>{
const tx=await texLoader.loadAsync(v);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4
if(k!='water'&&!/norm|nor_gl|alpha|_arm|Displacement/.test(k))tx.colorSpace=T.SRGBColorSpace;maps[k]=tx
}))
function canvasTex(w,h,fn){
let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h)
let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function halo(){return canvasTex(128,128,g=>{let a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'white');a.addColorStop(.32,'#ffffff71');a.addColorStop(1,'#ffffff00');g.fillStyle=a;g.fillRect(0,0,128,128)})}
const glow=halo()
// The breakable thing being built just now (smash.js), or null.
let softPiece=null
function mesh(parent,geo,mat,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);if(softPiece)m.userData.piece=softPiece;return m}
// What each named material is made of, for bullet holes and their sound.
const skinNames=new WeakMap(),skinTone=new WeakMap(),SKINS=[
 ['glass',/^(glass|pane|dirtyPane|mirror)$/],
 ['plaster',/^(plaster\w*|rosy|paperWall|mossWall|white|ochre)$/],
 ['tile',/^(marble\w*|terrazzo|mosaic|tile|glaze|clay)$/],
 ['metal',/^(ghost|rust|rusted|tealPaint|paint|roofIron|steel|galv|rail|shutter|louvre|grey|drum\w*|brass\w*|farMetal|wire|navy|olive|yellow|yellowPaint|metal|cable|hull\w*|shipWhite|deckPlate|primer|mesh|chain|grille|iron|tin|strip)$/],
 ['wood',/^(wood|planks|pallet|card|bark|root|teak|ebony|parquet|timber|thatch|dark|plank|cream|bamboo)$/],
 ['dirt',/^(earth|mud|moss|leaf|soil|gravel\w*|litter|crust|loaf)$/],
 ['cloth',/^(liner|net|green2|wrap|paper|runner|velvet\w*|linen|tarp|rope|crimson|mustard|indigo|jade|plum|fringe)$/],
 ['rubber',/^(rubber|tire|tyre)$/],
 ['stone',/^(slab|rubble|ashlar|block[AB]|concrete|pale|precast|dock|paving|rock|sandstone|yardSlab|farStone|brick|quay|dockWall|dockFloor|verdigris|stone)$/]]
// Named surfaces the list above does not know. They keep stopping rounds as they
// always have; this is only for how a hit on them looks and sounds.
const skinLooks=new WeakMap(),LOOKS=[
 ['metal',/^(blue|red|green|orange|hazard|panel|enamel|trainIn|trainOut|trainDoor|trainBand|steelPole|escStep|railTop)$/],
 ['tile',/^(statFloor|statTile|statGreen|hallFloor)$/],['stone',/^(statSlab|statConc|trackBed|tactile)$/],
 ['plaster',/^(statPlaster|shopWall)$/],['rubber',/^(lino|handRubber|black)$/],['cloth',/^moquette$/]]
function nameSkins(set,extra=[]){for(const [k,m] of Object.entries(set))if(m?.isMaterial&&!skinNames.has(m)){if(!extra.length){const s=LOOKS.find(([,re])=>re.test(k));if(s)skinLooks.set(m,s[0])}const s=[...extra,...SKINS].find(([,re])=>re.test(k));if(s)skinNames.set(m,s[0]);if(/brick/i.test(k))skinTone.set(m,0xd98d6c)}}
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const lam=(c,o={})=>new T.MeshLambertMaterial({color:c,...o}),flat=(c,o={})=>new T.MeshBasicMaterial({color:c,...o})
function line(g,a,b,r,r2=r,n=8){let d=b.clone().sub(a),v=new T.CylinderGeometry(r2,r,d.length(),n);v.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()));v.translate(...a.clone().lerp(b,.5).toArray());g.push(v)}
function merge(gs){return U.mergeGeometries(gs.map(g=>g.index?g.toNonIndexed():g))}
const river=z=>sin(z*.2)*2.65+1.9*cos(z*.09),width=z=>2.3+.5*sin(z*.38)+2.2*Math.exp(-(((z+13)/5)**2))+1.45*Math.exp(-(((z-62)/8.2)**2)),bank=(x,z)=>abs(x-river(z))-width(z)
// Broad weathered ridges beyond the original expedition sites. All shape
// functions operate in world space so adjacent 26 m cells sample the same field.
function highlandHeight(x,z,r,b,h){
 if(r<38)return h
  let trailWeight=0
 if(abs(x-77)<9&&abs(z-73)<14){
   let path=trailWeight=smooth((9-abs(x-77))/6)*smooth((14-abs(z-73))/7)
   h=mix(h,4.97+.083*sin(z*.72)+.048*cos(x*1.13),path)
   if(path===1)return h
  }
  let high=(1.21*sin(x*.096+sin(z*.074)*1.1)+.77*sin(z*.118-x*.045)+.43*cos(x*.202+z*.069))
 h+=smooth((r-38)/17)*smooth((b-.9)/9)*high*(1-trailWeight)
 if(z>-3&&z<28){
  let arch=1-smooth((hypot((x-58)*.71,z-12)-2)/9)
  let glade=1-smooth((hypot(x+60,z-12)-6.5)/7.5)
  if(arch)h=mix(h,3.17+2.5*smooth((abs(z-12)-2.1)/5)+.128*sin(x*.83+z*.57),arch)
  if(glade)h=mix(h,4.48+.075*sin(x*.63+z*.8)+.08*sin(z*.51),glade)
 }
 if(z<-34&&z>-78&&abs(x+9)<18){
  let saddle=1-smooth((abs(x+9+.68*sin(z*.45))-2.7)/11.5)
  let ridge=smooth((-z-34)/20)*(1-smooth((-z-58)/12))
  h=mix(h,9.65+5.3*ridge+.22*cos(z*.67+x*.14),saddle*smooth((-z-34)/10)*(1-smooth((-z-67)/11)))
 }
 if(z>45&&z<79&&b>1){
  let cut=1-smooth(abs(z-62)/17)
  h+=cut*smooth((b-1)/5.8)*(1-smooth((b-7)/8))*2.4
 }
 return h
}
// Matching clearances for vegetation, stone placement and worn footpaths.
function highlandTrail(x,z){
 if(abs(x)>40&&z>4&&z<20)return abs(z-12-1.54*sin((abs(x)-(x>0?58:60))*.24))+max(0,abs(x)-72)
 if(z<-31&&z>-67&&abs(x+9)<7)return abs(x+9+1.6*sin((z+56)*.26))+max(0,-z-58)
 if(z>35&&z<86&&x>-5&&x<13)return abs(x-river(z)-width(z)-.78)
 return 99
}
function highlandClear(x,z){
 if(abs(x-77)<2.33&&z>66&&z<80)return true
 if(abs(x)>41&&abs(z-12)<12){
  if(hypot(x+60,z-12)<9.1||hypot((x-58)*.78,z-12)<7.4)return true
 }
 if(z<-48&&hypot(x+9,z+56)<8.25)return true
 return abs(z-62)<10.4&&abs(x)<10.5
}
function ground(x,z){
let b=bank(x,z),r=hypot(x,z)
let waves=.65*sin(.28*x+.3*z)+.52*cos(x*.32-z*.24)+.32*sin(.65*x+.23*z)+.09*sin(x*1.8-z*.7)
let raw= -.58+.94*smooth((b+1.45)/2.8)+(.95+waves)*smooth((b-.35)/7)+.07*sin(2*z+x)*smooth(b)+.07*cos(x*.86+z*.4)+min(11,max(0,r-26))**1.25*.165*smooth((b+.85)/8)+smooth((-z-16)/5)*4.7
raw=highlandHeight(x,z,r,b,raw)
let w=smooth((5.8-abs(x-templeX))/3.35)*smooth((z+5)/4)*smooth((19-z)/3.5)
let level=excavation(x,z,mix(raw,trailY(z)-.08,w))
if(x< -52&&typeof TheatreWorld!=='undefined'&&TheatreWorld.active){
 level=TheatreWorld.shelf(x,z,level)
 level=mix(DATA.region.airfield.y,level,smooth(TheatreWorld.field(x,z)/3))
}
if(ridgeLand)level=ridgeLand.height(x,z,level)
if(abs(x-SLUICE.x)<30&&abs(z-SLUICE.z)<37&&SLUICE.y!==0)level=sluiceGround(x,z,level)
if(x>370)level=duelGround(x,z,level)
return level
}
const sun=new T.DirectionalLight(0xffeac9,5.21),hemi=new T.HemisphereLight(0xe0f2ff,0xab9671,1.13)
sun.position.set(-12,26,-19);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096)
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.2,far:80});sun.shadow.normalBias=.022;sun.shadow.bias=-.00027
sun.shadow.camera.updateProjectionMatrix();scene.add(sun,hemi,sun.target)
scene.fog=new T.FogExp2(0xa8b9b1,.023)
const solids=[],batches=new Map(),skyGroup=group(scene)
let water,fall,foam,air,leavesTime={value:0}
function batch(geo,mat,cast=true){let b={geo,mat,cast,list:[]};batches.set(b,b);return b}
let hideTree=false,clearTrail=true
const dummy=new T.Object3D()
function put(b,x,y,z,sx=1,sy=sx,sz=sx,ry=0,rx=0,rz=0,c=0xffffff){
if(!dressingSites&&reserved(x,z,min(.85,sx*.39))||hideTree||clearTrail&&onTrail(x,z,min(.44,sx*.46))&&y<ground(x,z)+4)return
if(b.plant==='litter'||b.floor==='leaf')y=solidY(x,z)+.006
else if(b.floor==='stick')y=skinY(x,z)-.009
else if(b.floor==='moss')y=skinY(x,z)-.018
else if(b.floor==='ground'||b.plant==='shrub'||b.plant==='broad'||b.plant==='palm')y=skinY(x,z)-.064
else if(b.plant==='fern'&&abs(y-ground(x,z))<.24)y=skinY(x,z)-.079
dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(sx,sy,sz)
if(b.floor==='leaf'||b.floor==='stick'||b.floor==='moss'||b.plant==='litter'&&deckHeight(x,z)===undefined&&!onTrail(x,z))slopeAlign(dummy,x,z)
else dummy.updateMatrix()
if(['shrub','palm','broad','fern'].includes(b.plant))fieldHealth.plant(x,y,z,min(1.6,sx*.56),sy*(b.plant==='fern'?.72:1.09))
b.list.push([dummy.matrix.clone(),color(c),b.timber]);return true}
// Patches that draw the same plant share its corners on the graphics card, but
// each has a handle of its own. With one between them the driver had to be
// told again, for every patch in every picture, where its instances are.
function ownShape(g){
 const o=new T.BufferGeometry();o.attributes=g.attributes;o.index=g.index;o.groups=g.groups;o.drawRange=g.drawRange
 o.morphAttributes=g.morphAttributes;o.morphTargetsRelative=g.morphTargetsRelative
 if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox()
 o.boundingSphere=g.boundingSphere;o.boundingBox=g.boundingBox;return o
}
// Frees only the handle. The corners belong to every other patch too.
function dropShape(o){o.attributes={};o.index=null;o.dispose()}
function bake(){
for(const b of batches.keys()){
if(!b.list.length)continue
// River stones and skyline boulders share the same scanned meshes.
if(!b.limit&&scanGeo.rock_moss_set_01.includes(b.geo))b.limit=49
const cells=new Map()
for(let item of b.list){let p=item[0].elements,s=b.low?8:b.limit?9:16,key=b.list.length<60&&!b.limit&&!b.low?0:Math.floor(p[12]/s)+Math.floor(p[14]/s)*65536
if(!cells.has(key))cells.set(key,[]);cells.get(key).push(item)}
for(let entries of cells.values()){
let hi=ownShape(b.geo),m=new T.InstancedMesh(hi,b.mat,entries.length)
entries.forEach(([matrix,c,timber],i)=>{if(timber)registerTree(m,i,matrix,null,timber);m.setMatrixAt(i,matrix);m.setColorAt(i,c)})
m.userData.floor=b.floor||b.plant;m.receiveShadow=true;m.castShadow=b.cast;scene.add(m);if(b.surface){m.userData.kind=b.surface;structures.push(m)}
if(b.limit){m.computeBoundingSphere();let center=m.boundingSphere.center;nearScans.push({m,hi,lo:b.geo.coarse?ownShape(b.geo.coarse):hi,x:center.x,z:center.z,d:b.limit+Math.min(8,m.boundingSphere.radius)})}
if(b.low){m.computeBoundingSphere();let c=m.boundingSphere.center;habitatLOD.push({m,hi,lo:ownShape(b.low),x:c.x,z:c.z,span:Math.min(8,m.boundingSphere.radius)})}};b.list=[]
}
renderer.shadowMap.needsUpdate=true
}
let soilMaterial,valleyFloor
function landSurface(cx,cz,span,n){
let g=new T.PlaneGeometry(span,span,n,n).rotateX(-PI/2),p=g.attributes.position,cc=[]
for(let i=0;i<p.count;i++){
let x=p.getX(i)+cx,z=p.getZ(i)+cz,b=bank(x,z),y=ground(x,z)
g.attributes.uv.setXY(i,(x+52)/104,(52-z)/104)

let patch=sin(x*.54-z*.46)*.63+.45*cos(x*.8+z*.3)+.25*sin(2*x+z)
let path=abs(b-1.6-.56*sin(.8*z))
let trail=onTrail(x,z)?smooth((abs(x-templeX)+patch*.37-.73)/1.37):1
if(hypot(x,z)>35)trail*=mix(1,.14+.86*smooth((highlandTrail(x,z)+patch*.18-.46)/1.06),smooth((hypot(x,z)-35)/8))
trail*=.13+.87*smooth((lotRoad(x,z)+patch*.21-.56)/1.54)
let coverage=trail*smooth((path+patch*.45-.4)/1.8)*smooth(b/2)
if(x< -52&&typeof TheatreWorld!=='undefined'&&TheatreWorld.active)coverage*=.045+.955*smooth((TheatreWorld.field(x,z)+2+.35*patch)/2)
p.setY(i,altitude(x,z,y,coverage))
cc.push(coverage,trail*smooth((b-2.4+patch*2)/2),.65+.35*smooth((y+.2)/.65)+.13*patch)
}
g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.computeVertexNormals()
return g}
// Split only the render index. The dense height grid stays intact for feet,
// items, trails and physics. All chunks share attributes and one material.
function valleyChunks(g,mat){
 const root=group(scene),base=g.index.array,p=g.attributes.position
 for(let row=0;row<352;row+=88)for(let col=0;col<352;col+=88){
  let chunk=new T.BufferGeometry(),indices=new Uint32Array(88*88*6)
  let yMin=Infinity,yMax=-Infinity
  for(let j=0;j<=88;j++){
   let start=((row+j)*352+col)*6
   if(j<88)indices.set(base.subarray(start,start+88*6),j*88*6)
   for(let i=0;i<=88;i++){
    let y=p.getY((row+j)*353+col+i)
    yMin=min(y,yMin);yMax=max(y,yMax)
   }
  }
  chunk.attributes=g.attributes
  chunk.setIndex(new T.BufferAttribute(indices,1))
  let x=col*26/88-52,z=row*26/88-52
  chunk.boundingBox=new T.Box3(new V(x,yMin-.09,z),new V(x+26,yMax+.09,z+26))
  chunk.boundingSphere=chunk.boundingBox.getBoundingSphere(new T.Sphere())
  mesh(root,chunk,mat).receiveShadow=true
 }
 return root
}
function terrain(){
indexOutposts()
reliefMaps=[maps.forest_ground_06_Displacement,maps.forest_leaves_04_Displacement].map(sampleRelief)
const sky=mesh(skyGroup,new T.SphereGeometry(109,48,24),flat(0xffffff,{map:maps.sky,side:T.BackSide,fog:false}));sky.rotation.y=2.7
const flare=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff2be,blending:T.AdditiveBlending,fog:false,transparent:true,depthWrite:false}))
flare.position.set(-20.5,45,-72);flare.scale.setScalar(66);skyGroup.add(flare)
mesh(skyGroup,new T.SphereGeometry(2.2,20,16),flat(0xffffec,{fog:false}),-20.5,45,-72)
let g=landSurface(0,0,104,352);valleyGrid=g.attributes.position
let mat=std(0xffffff,{map:maps.forest_ground_06_Diffuse,normalMap:maps.forest_ground_06_nor_gl,vertexColors:true,roughness:.78})
mat.onBeforeCompile=s=>{
wireCanopy(s)
s.uniforms.fireAt={value:fireLight.position};s.uniforms.firePower=fireFlux
s.uniforms.scuffs={value:scuffMap};s.uniforms.patchAt={value:patchAt}
s.uniforms.loamN={value:maps.forest_leaves_04_nor_gl};s.uniforms.soil={value:maps.forest_leaves_04_Diffuse};s.uniforms.grass={value:maps.leafy_grass}
s.uniforms.earth={value:maps.forest_ground_06_Displacement};s.uniforms.leafDepth={value:maps.forest_leaves_04_Displacement}
s.vertexShader='uniform sampler2D scuffs;uniform vec2 patchAt;varying vec2 soilXZ;varying float soilHeight;uniform sampler2D earth,leafDepth;\n'+s.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
soilXZ=(modelMatrix*vec4(position,1.)).xz;
soilHeight=(modelMatrix*vec4(position,1.)).y;
vec2 traceUV=(soilXZ-patchAt)/32.+.5;
transformed.y-=.038*texture2D(scuffs,traceUV).r;
`)
s.fragmentShader='uniform vec3 fireAt;uniform float firePower;uniform sampler2D scuffs;uniform vec2 patchAt;varying vec2 soilXZ;varying float soilHeight;uniform sampler2D soil,grass,loamN,earth,leafDepth;\n'+s.fragmentShader.replace('#include <map_fragment>',`
vec2 uv0=vMapUv*38.;
vec2 uv1=vMapUv*46.;
vec3 base=texture2D(map,uv0).rgb;
vec3 loam=texture2D(soil,uv1).rgb;
vec3 green=texture2D(grass,uv0*.78).rgb*vec3(.36,.52,.24);
float dirtH=texture2D(earth,uv0).r;
float leavesH=texture2D(leafDepth,uv1).r;
float grit=texture2D(earth,uv0*.24).r-.44;
float cover=smoothstep(.28,.73,vColor.r*.83+grit*.69+leavesH*.47-dirtH*.33);
float turf=smoothstep(.3,1.,vColor.g+grit*1.3-dirtH*.22)*.66;
diffuseColor.rgb=mix(mix(base,loam,cover),green,turf)*vColor.b*(.52+.76*mix(dirtH,leavesH,cover)+grit*.42);
vec3 im=texture2D(scuffs,(soilXZ-patchAt)/32.+.5).rgb;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.021,.012,.006),im.g*.82);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003,.001,.0005),im.r);
diffuseColor.rgb+=vec3(.095,.061,.033)*im.b;
// Damp earth darkens along low banks. Break up repeated patches with the
// low-frequency displacement sample already in the shader.
float wetTrack=(1.-turf)*(1.-smoothstep(.34,.68,dirtH+grit*.55));
float damp=max(1.-smoothstep(.01,.39,soilHeight+grit*.18),(.07+canopyAir.y)*(.25+wetTrack));
damp=clamp(damp,0.,1.);
float highland=smoothstep(31.,43.,length(soilXZ));
float shadeBand=highland*smoothstep(.22,.91,vColor.g+grit*.38);
float scatteredLeaves=highland*(1.-vColor.r)*smoothstep(.63,.84,leavesH+.24*grit);
diffuseColor.rgb=mix(diffuseColor.rgb,loam*.65,scatteredLeaves*.44);
diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.77,.44),shadeBand);
diffuseColor.rgb*=mix(vec3(.94,.932,.88),vec3(1.08,1.047,1.01),smoothstep(-.18,.24,grit))*(1.-damp*.33);
vec2 fromFire=soilXZ-fireAt.xz;
if(firePower>.01&&dot(fromFire,fromFire)<2.25){
 // Short moving ground shadows from the pit stones, no cube-map pass.
 float spokes=sin(atan(fromFire.y,fromFire.x+.00001)*8.+firePower*.067);
 diffuseColor.rgb*=1.-(1.-smoothstep(.25,1.5,length(fromFire)))*(.14+.24*smoothstep(.22,.97,spokes));
}
`).replace('#include <color_fragment>','').replace('#include <normal_fragment_maps>',`
vec3 ns=mix(texture2D(normalMap,uv0).xyz,texture2D(loamN,uv1).xyz,cover)*2.-1.;
normal=normalize(tbn*ns);
roughnessFactor=mix(roughnessFactor,.29,damp*.92);
`);stainShader(s,true)}
soilMaterial=mat;valleyFloor=valleyChunks(g,mat)
}
function botanicalBatch(name,cast=true){
let b=batch(null,null,cast);b.plant=name;return b
}
// Secondary rock scans ship without a simplified index. Collapse spatially
// coincident edges once, retaining the original vertex attributes and UVs.
function rockLod(g){
 if(g.coarse)return
 let pos=g.attributes.position,index=g.index?.array,indices=[]
 if(pos.count<1250)return
 g.computeBoundingBox()
 let {min:low,max:high}=g.boundingBox
 let size=high.clone().sub(low),cells=new Map(),mapping=new Uint32Array(pos.count)
 for(let i=0;i<pos.count;i++){
  let x=Math.round(17*(pos.getX(i)-low.x)/max(.0001,size.x))
  let y=Math.round(17*(pos.getY(i)-low.y)/max(.0001,size.y))
  let z=Math.round(17*(pos.getZ(i)-low.z)/max(.0001,size.z))
  let key=x+y*32+z*1024
  if(!cells.has(key))cells.set(key,i)
  mapping[i]=cells.get(key)
 }
 for(let i=0;i<(index?.length||pos.count);i+=3){
  let a=mapping[index?index[i]:i],b=mapping[index?index[i+1]:i+1],c=mapping[index?index[i+2]:i+2]
  if(a!==b&&a!==c&&b!==c)indices.push(a,b,c)
 }
 if(indices.length){
  g.coarse=new T.BufferGeometry()
  g.coarse.attributes=g.attributes
  g.coarse.setIndex(indices)
 }
}
function foliage(){
maps.bark_brown_02.repeat.set(1,3);maps.bark_brown_02_norm.repeat.set(1,3)
let stone=std(0xffffff,{map:maps.mossy_rock,normalMap:maps.mossy_rock_norm})
const rocks=grove()
const scannedRocks=detailBatches('rock_moss_set_01',[2,0,5])
for(let b of scannedRocks){b.surface="stone";let geo=b.geo;geo.computeBoundingBox();let dim=geo.boundingBox.getSize(new V());geo.center();geo.scale(2/dim.x,2/dim.y,2/dim.z);rockLod(geo)}
const scannedGrass=detailBatches('grass_medium_01',[3,4,5],false),scannedFern=detailBatches('fern_02',[0,2,3]),scannedBroad=detailBatches('calathea_orbifolia_01',[1,3])
// Keep the layout seed independent of the number of vertices in each plant.
seed=435825005
let shrub=botanicalBatch('shrub'),bush=botanicalBatch('broad'),ferns=botanicalBatch('fern')
roughStone(stone);for(let b of scannedRocks)roughStone(b.mat)
function rock(x,z,s,h,dy=0){
let y=skinY(x,z)+dy
let shape=choose(rocks)
if(s>.6&&hypot(x,z)<23&&h<2.35)shape=scannedRocks[Math.floor(abs(x*3+z*1.4))%3]
let built=put(shape,x,y,z,s,h,s*.88,rnd()*TAU,rand(-.17,.17),rand(-.16,.16),choose([0xa3a38a,0x868880,0x9c9d86,0xbbbaa5]))
if(built&&h>.32)solids.push({x,z,r:s*.9,bottom:y-h,top:y+h*.94,placed:true})
}
for(let i=0;i<165;i++){
let x=rand(-34,34),z=rand(-30,34),s=rand(.36,2.6)
if(hypot(x+4,z-11)<5||bank(x,z)<1.8||x>-6&&x<4&&z<9&&z>-18)continue
rock(x,z,s,s*rand(.41,.94))}
for(let i=0;i<74;i++){let z=rand(-17,25),x=river(z)+choose([-1,1])*(width(z)+rand(-1.45,.55)),s=rand(.15,.87);rock(x,z,s,s*rand(.41,1))}
for(let i=-4;i<=4;i++){let x=river(-17)+i*2.34;rock(x,-18+rand(-.4,.5),2.65,rand(4,6));if(abs(i)>0)rock(x,-15.9,1.9,rand(2,5))}
rock(3.8,3.6,1.88,1.58);rock(-6.7,5.4,1.3,1)
let pebbles=batch(new T.IcosahedronGeometry(1,1),stone,false)
for(let i=0;i<2950;i++){
let z=rand(-19,27),x=river(z)+choose([-1,1])*(width(z)+rand(-.8,3.2)),s=rand(.025,.16)
put(pebbles,x,skinY(x,z)-.008,z,s,s*.56,s*.75,rnd()*TAU,0,0,choose([0xbdaa8e,0x70726a,0xafb29a]))}
pebbles.floor="pebble";pebbles.limit=15;pebbles.geo.coarse=new T.IcosahedronGeometry(1,0)
let blades=[]
for(let i=0;i<13;i++){let v=rand(-.24,.24),u=rand(-.24,.24),d=rand(.17,.57);blades.push(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([u-.025,0,v,u+.025,0,v,u*1.58,d,v*1.64],3)))}
let gg=merge(blades);gg.computeVertexNormals()
for(let i=0;i<gg.attributes.normal.count;i++)gg.attributes.normal.setXYZ(i,0,.8,.6)
const grass=batch(gg,lam(0xffffff,{side:T.DoubleSide,emissive:0x122204}),false)
grass.mat.onBeforeCompile=s=>{wireCanopy(s);s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n"+canopyBend("smoothstep(0.,.28,position.y)"))}
const petal=batch(new T.SphereGeometry(1,10,7),std(0xde3818,{emissive:0x380800}),false)
const stem=batch(new T.CylinderGeometry(.007,.014,1,6),lam(0x427031),false)
function plant(x,z,s,k){
let y=ground(x,z)
if(hypot(x+3,z-9)<1.35)s*=.48
let idx=Math.floor(abs(x*12+z*5)),k2=k
if(hypot(x,z)<26){
if(k==grass&&idx%3!=1){k2=scannedGrass[idx%3];s*=1.61}
if(k==ferns&&idx%6){k2=scannedFern[idx%3];s*=2.17}
if(k==bush){k2=scannedBroad[idx%2];s*=2.22}}
let spin=rnd()*TAU,tint=choose([0x63993c,0x96bf53,0xc2d875,0x84b765,0xb5ca4d])
if(k2!==grass&&y>.01)put(k2,x,skinY(x,z)-(k2==k?.076:.059),z,s,s,s,spin,0,0,tint)
if(k==ferns&&rnd()<.037){
let L=clamp(s*.55,.45,1.18)
y=skinY(x,z)-.034
let count=stem.list.length;put(stem,x,y+L*.5,z,1,L,1)
if(stem.list.length===count)return
for(let j=0;j<8;j++)put(petal,x+sin(j*3.1)*.029,y+L-.247+j*.036,z+cos(j*3.1)*.029,.018,.079-j*.005,.023,j*3.1,.69)
}
}
for(let i=0;i<7400;i++){
let x=rand(-34,34),z=rand(-31,34),b=bank(x,z)
if(b<-.27||hypot(x+4,z-11)<1.55||b<2.7&&b>.48&&rnd()<.92)continue
if(i<5650)plant(x,z,rand(.51,1.38),grass)
else if(b<1)plant(x,z,rand(.32,.76),ferns)
else plant(x,z,rand(.39,1.25),choose([bush,bush,ferns,ferns]))
}
for(let [x,z,s,k] of [[-5.55,9.4,1.48,bush],[-2.4,9.5,.92,ferns],[-6,8.4,1.26,ferns],[3,2,1.85,bush],[2.2,3,1.44,ferns],[-6,4,1.4,bush]])plant(x,z,s,k)
addTrees()
for(let i=0;i<200;i++){
let z=rand(-16,23),x=river(z)+choose([-1,1])*(width(z)+rand(.15,3.8))
if(hypot(x+4,z-11)<2)continue
let b=choose(scannedFern),s=rand(.63,1.95)
put(b,x,skinY(x,z)-.048,z,s,s,s,rand(0,TAU))}
for(let i=solids.length-1;i>=0;i--)if(!solids[i].placed&&onTrail(solids[i].x,solids[i].z,solids[i].r*.81))solids.splice(i,1)
clearTrail=false;ruins();
for(let i=solids.length-1;i>=0;i--){let o=solids[i];if(!o.placed&&reserved(o.x,o.z,min(.85,o.r)))solids.splice(i,1)}
soilCover();reclaim();replant();bake()
}
function streams(){
const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{canopySun,canopyAir,circles:{value:ripples},bed:{value:riverbed()},liveMirror:refreshMirror,refImage:{value:reflection.texture},refVP:{value:reflectionVP},time:leavesTime,wave:{value:maps.water},skyTex:{value:maps.sky}},
vertexShader:`varying vec3 p; uniform float time;
void main(){p=(modelMatrix*vec4(position,1.)).xyz;p.y+=.011*sin(p.z*4.1-time*3.8+p.x*.9)+.008*cos(p.x*6.4+time*1.78-p.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:flowing})
water=mesh(scene,new T.PlaneGeometry(24,99,100,310).rotateX(-PI/2),m,0,0,3);water.renderOrder=1
let fx=river(-17)
const ribbon=canvasTex(256,512,(g,w,h)=>{
for(let i=0;i<1300;i++){g.fillStyle='rgba(224,255,251,'+rand(.06, .38)+')';let x=rand(0,w),y=rand(0,h),d=rand(.5,4),l=rand(22,170);g.fillRect(x,y,d,l);g.fillRect(x,y-h,d,l)}
})
ribbon.wrapT=T.RepeatWrapping
let fg=new T.PlaneGeometry(3.24,5.48,96,52),pt=fg.attributes.position
for(let i=0;i<pt.count;i++){
let x=pt.getX(i),y=pt.getY(i),f=y/5.48+.5,t=abs(x)/1.62
pt.setXYZ(i,x*(1.16-f*.24+.056*sin(x*7)),y+.23*sin(x*7)*f-.49*t,-1.23*f**5+.116*cos(x*13)+.19*sin(x*4.42))
}
fall=mesh(scene,fg,flat(0xdefaff,{map:ribbon,transparent:true,opacity:.89,side:T.DoubleSide}),fx,2.47,-14.47);fall.rotation.x=-.14;fall.renderOrder=2
fall.material.depthWrite=false;cascade(fall.material)
for(let j=0;j<3;j++){
let sheet=fall.clone();sheet.material=fall.material.clone()
sheet.position.x+=j==1?1.36:j==2?-1.38:.34;sheet.position.z+=.3+j*.12;sheet.position.y-=j*.25;sheet.scale.set(j?.31:.69,.92,1);sheet.material.opacity=.49;cascade(sheet.material);scene.add(sheet)}
foam=group(scene,fx,0,-14.25)
let spray=new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,opacity:.22})
for(let i=0;i<31;i++){let s=new T.Sprite(spray);s.scale.setScalar(rand(.77,2.64));s.position.set(rand(-1.95,1.95),0,rand(-.6,1));foam.add(s)}
let p=[]
for(let i=0;i<600;i++)p.push(rand(-26,26),rand(.6,10),rand(-27,26))
air=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3)),new T.PointsMaterial({color:0xfff69a,size:.072,map:glow,transparent:true,opacity:.76,depthWrite:false,blending:T.AdditiveBlending}))
scene.add(air)}
function cascade(mat){
mat.onBeforeCompile=s=>{
s.uniforms.rush=leavesTime;s.uniforms.torrent={value:maps.water}
s.vertexShader='uniform float rush;\n'+s.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
float wave=sin(position.x*16.+position.y*3.+rush*13.);
transformed.z+=(.045+.073*(1.-uv.y))*wave+.047*cos(position.x*24.-position.y*2.3-rush*8.);
transformed.x+=.048*sin(position.y*3.+rush*6.+position.x*11.);
`)
s.fragmentShader='uniform float rush;uniform sampler2D torrent;\n'+s.fragmentShader.replace('#include <map_fragment>',`
vec2 p=vec2(vMapUv.x, vMapUv.y-rush*1.45);
float curl=texture2D(torrent,vec2(p.x*.36,p.y*.13+rush*.19)).r-.5;
vec2 q=vec2(p.x+curl*.069,p.y+curl*.12);
float froth=texture2D(torrent,vec2(q.x*.55,q.y*.17+rush*.16)).g;
float f=texture2D(map,vec2(q.x,q.y+1.31*rush)).a;
float edge=smoothstep(.0,.145,min(p.x,1.-p.x)+curl*.07);
float band=.54+.23*sin(q.x*27.)+.18*sin(q.x*11.-.5)+.08*cos(q.x*92.);
float spray=smoothstep(.16,.85,band+froth*.65-.27)*edge;
float mist=1.-smoothstep(.09,.63,p.y);
diffuseColor.rgb=mix(vec3(.063,.138,.143),vec3(.84,.93,.94),clamp(.13+froth*.61+curl*.52+mist*.25+f*.13,0.,1.))*(.57+.42*band);
diffuseColor.a*=spray*(.62+.3*f+.28*mist);
`)}}
function animateWorld(t){
leavesTime.value=t;skyGroup.position.copy(camera.position);air.position.set(sin(t*.4),.5*cos(t*.6),sin(.31*t))
fall.material.map.offset.y=t*1.45
foam.children.forEach((s,i)=>s.position.y=.19+.16*sin(t*3.2+i*6.81))
}
