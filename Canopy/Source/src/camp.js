// Coordinates are shared by the terrain, collision system, navigation and props.
const camps=[
{x:-17,z:9,h:1.56,name:'Field Station',tag:'01',kind:'cabin'},
{x:-17,z:-6,h:2.04,name:'West Stockade',tag:'02',kind:'cells'},
{x:15,z:-7,h:1.67,name:'Survey Cabin',tag:'03',kind:'cabin'},
{x:15,z:9,h:1.65,name:'East Stockade',tag:'04',kind:'cells'},
{x:-33,z:8,h:3.65,name:'Cedar Lodge',tag:'07',kind:'cabin'},
{x:-33,z:-7,h:3.95,name:'Hill Clinic',tag:'08',kind:'cabin'},
{x:33,z:-7,h:3.71,name:'Pine Stores',tag:'09',kind:'cabin'},
{x:33,z:8,h:3.83,name:'Lookout',tag:'10',kind:'cabin'},
{x:18,z:22,h:2.25,name:'Palm Relay',tag:'11',kind:'station'},
{x:-18,z:22,h:2.26,name:'Fern Annex',tag:'12',kind:'station'}]
const ditches=[{x:-26,z:0,name:'West Trench',tag:'05'},{x:25,z:0,name:'East Trench',tag:'06'}]
const wildSites=[
 {name:'Sunstone Arch',x:58,z:12,tag:'13',kind:'landmark'},
 {name:'Sunbird Glade',x:-60,z:12,tag:'14',kind:'landmark'},
 {name:'Jade Ford',x:4,z:62,tag:'15',kind:'landmark'},
 {name:'Crown Ridge',x:-9,z:-56,tag:'16',kind:'landmark'}]
// Waypoint tags never depend on the current level of detail or stream order.
const villages=[
 {x:ISLE.x+Isle.towns[0].u,z:ISLE.z+Isle.towns[0].v,name:'Mango Crossing',tag:'17',kind:'village'},
 {x:ISLE.x+Isle.towns[1].u,z:ISLE.z+Isle.towns[1].v,name:'Orchid Flats',tag:'18',kind:'village'}
]
for(let [i,town] of villages.entries()){
 town.homes=[];town.workshops=[];town.buildings=[]
 for(let [k,[u,v]] of (i?[[-16,12],[17.5,14.5],[-15,-14],[17.5,1],[-12.8,-2],[12.5,-13.5]]:
  [[-20,-12.5],[23,-13],[-9.5,13],[10.5,13.6],[-6,-13.8],[14,-16]]).entries()){
  let x=town.x+u,z=town.z+v,kind=k<4?'home':'workshop'
  let name=k<4?['Palm House','Fern House','Cedar House','Moon House'][k]:
   (i?['Pottery Studio','Cloth Market']:['Produce Hall','Repair Shop'])[k-4]
  let building={x,z,h:0,kind,name,tag:town.tag+String.fromCharCode(65+k),entry:{x,z:z+4.9},village:town.tag,variant:i*6+k}
  town.buildings.push(building);(k<4?town.homes:town.workshops).push(building)
 }
}
// Daily rounds follow the streets. Each loop stays clear of walls and stalls.
const settlementRoutes=villages.map(({name,x,z},t)=>({name,x,z,routes:(t?[
 [[-16,18],[-7,18.4],[.5,18.5],[.2,10],[1.6,4],[1.6,-6],[1,10],[0,18]],
 [[-12.8,4.8],[-6,4.6],[1,4],[2,-7.4],[-8,-7.9],[2,-7.4],[0,4]],
 [[12.5,-7.8],[7,-7.2],[2,-7],[2,1],[2.4,-7]],
 [[17.5,6.2],[10,6.8],[3,4.6],[.4,10],[2.6,4.4]],
 [[.3,-19],[1.6,-9],[1.8,-1],[.2,8],[1.8,-1],[1.6,-9]]
]:[
 [[-20,-6],[-10,-5.4],[0,-5.4],[10,-6.8],[18,-6],[9,-6.4],[-2,-4.8]],
 [[-9.5,19.2],[1,19.8],[1.3,12],[1,7],[1.4,13],[0,19.4]],
 [[22,-6.4],[14,-6.4],[6,-5.8],[1,-2],[7,-6]],
 [[10.5,19.8],[19.4,18.4],[25.5,16.6],[26,12],[25.5,16.6],[19.4,18.4],[1.6,19.6]],
 [[-24.6,-3],[-26.2,4],[-25.4,11.6],[-19.4,18],[-25,11],[-25.8,3]]
]).map(loop=>loop.map(([u,v])=>[x+u,z+v]))}))
// Two huts the story's airstrip is built around stay where they were. The rest
// are the scattered lodges in lodgePlan.js. Tags run on from the villages.
const frontierSites=[
 ...lodgeSites.slice(0,2),
 {x:-85,z:36,h:0,name:'Amber Shelter',kind:'shelter',variant:2,entry:{x:-85,z:40.9}},
 ...lodgeSites.slice(2,9),
 {x:-87,z:92,h:0,name:'Stone Shelter',kind:'shelter',variant:10,entry:{x:-87,z:96.9}},
 ...lodgeSites.slice(9)
].map((c,i)=>Object.assign(c,{tag:String(19+i),variant:c.variant??i,guarded:!!c.guarded}))
const remoteBuildings=[...frontierSites,...villages.flatMap(t=>t.buildings)]
// The named places of the island, lettered on the map. `destinations` keeps its
// order for the story valley; `roamSites` is what Free Roam and Survival use.
const islePlaces=Isle.places.map((p,i)=>({x:ISLE.x+p.u,z:ISLE.z+p.v,name:p.name,tag:'ABCDEFGHIJKLMNOP'[i],kind:'landmark',isle:p.id}))
const roamSites=[...islePlaces,...villages,...frontierSites.filter(c=>c.lodge)]
const destinations=[...camps,...ditches,...wildSites,...villages,...frontierSites]

function cutX(t,z){return t.x+1.15*sin((z+t.x)*.31)+.35*sin(.67*z)}
function trenchDepth(z){return 1.96*smooth((14-abs(z))/4.6)}
// Keep the deck, cut faces and walking surface on the same longitudinal profile.
function trenchRim(z){return 2.83+.085*sin(z*.47)}
function trenchFloor(z){return trenchRim(z)-trenchDepth(z)}
function reserved(x,z,r=0){
if(x<-600)return IsleView.busy(x,z,r)||outpostReady&&lotClear(x,z,r)
if(ridgeLand?.clear(x,z,r))return true
if(sluiceNear(x,z,2.4+r))return true
if(duelLotAt(x,z,2.4+r))return true
if(outpostReady&&lotClear(x,z,r))return true
if(abs(x)<9||abs(x)>40||abs(z)>31)return false
for(let c of camps)if(abs(x-c.x)<4.51+r&&z-c.z> -3.68-r&&z-c.z<5.56+r)return true
return abs(z)<15+r&&abs(x-cutX(ditches[x>0?1:0],z))<(onSpan(z,1.2)?3.34:2.48)+r}
function excavation(x,z,h){
if(outpostReady)h=lotSurface(x,z,h)
if(abs(x)<8||abs(x)>42||abs(z)>31)return h
for(let c of camps){
let d=max(abs(x-c.x)-4.05,abs(z-c.z-.53)-3.92)
if(d<3.16)h=mix(h,c.h-.19,smooth(1-d/3.16))}
let t=ditches[x>0?1:0],d=abs(x-cutX(t,z))
if(d<6&&abs(z)<18){
let floor=trenchRim(z)
h=mix(h,floor,smooth((6-d)/3.65)*smooth((18-abs(z))/4))
h-=trenchDepth(z)*(1-smooth((d-1.31)/.43))}
for(let c of camps){
let dist=max(abs(x-c.x)-4.22,abs(z-c.z-.53)-3.95)
if(dist<1.18)h=mix(h,c.h-.19,1-smooth(dist/1.18))}
// Ease the earth up to the bridge. The nearest cabin grade used to
// pull one end of the crossing down through the planks.
if(d>1.72&&d<3.58&&onSpan(z,.69)){
 let weight=smooth((3.58-d)/1.22)*smooth((2.19-abs(abs(z)-5.5))/.69)
 h=mix(h,trenchRim(z)+.096*smooth((2.65-d)/.59),weight)
}
return h}
// A foot-height hint disambiguates the two floors at the same X/Z.
// Without one, ground dressing and path probes keep sampling the lower route.
function onSpan(z,pad=0){return abs(abs(z)-5.5)<=1.5+pad}
function bridgeZone(x,z,pad=0){
 return abs(x)>20&&abs(x)<31&&onSpan(z,pad)&&abs(x-cutX(ditches[x>0?1:0],z))<=2.19+pad
}
function deckHeight(x,z,feet=-Infinity){
if(x<-600){const y=IsleView.floor(x,z,feet);if(y!==undefined)return y}
if(sluiceNear(x,z)&&SLUICE.y)return SLUICE.y+sluiceFloor(x-SLUICE.x,z-SLUICE.z)
{const m=duelLotAt(x,z);if(m&&m.y)return m.y+(m.floor?m.floor(x-m.x,z-m.z,feet-m.y):0)}
if(ridgeLand){const y=ridgeLand.deck(x,z,feet);if(y!==undefined)return y}
if(outpostReady){
 const y=LodgeLand.floor(x,z,feet);if(y!==undefined)return y
 const b=lotBuilding(x,z);if(b)return b.lodge?b.fl:b.h
 const s=lodgeSteps(x,z);if(s!==undefined)return s}
if(x<-600||abs(x)<10||abs(z)>31)return
for(let c of camps)if(abs(x-c.x)<3.92&&z-c.z>=-3.05&&z-c.z<=4.21)return c.h
if(abs(z)>14.3||abs(x)<20||abs(x)>31)return
let d=abs(x-cutX(ditches[x>0?1:0],z))
if(d>2.32)return
let floor=trenchFloor(z),rim=trenchRim(z)
if(onSpan(z)&&feet>=rim-.39&&d<=2.19)return rim+.096
let planks=.096*(1-smooth((d-.8)/.34))-.062*smooth((abs(z)-13.55)/.45)
let y=mix(floor+max(0,planks),rim+.096*smooth((13.4-abs(z))/.55),smooth((d-1.19)/.56))
let blend=max(smooth((d-1.92)/.4),smooth((abs(z)-14)/.3))
return blend?mix(y,skinY(x,z),blend):y}
const compound=[],structures=[],forts=[],campProps={},gear=[],flight=[]
const propLoad=Promise.all(['old_military_crate','wooden_lantern_01','WoodenChair_01','wooden_stool_01'].map(async n=>{
let {scene:s}=await glb(n)
if(n==='old_military_crate')s.children.slice(5).forEach(o=>s.remove(o))
let b=new T.Box3().setFromObject(s),center=b.getCenter(new V())
s.position.set(-center.x,-b.min.y,-center.z)
let root=new T.Group();root.add(s);campProps[n]=root}))
let lumber,splitWood,iron,cement,plaster,burlap,blackMetal,canvasCloth
function surface(name,tint,roughness=.83){
let m=std(tint,{map:maps[name+'_diff_1k'],normalMap:maps[name+'_nor_gl_1k'],roughness,side:T.DoubleSide})
m.normalScale.set(.72,.72);return BuildFinish.age(m,name)}
// Permanent compound walls are binned with an extra half metre around their
// oriented extents. A capsule in one cell can check its own list only.
const wallBuckets=new Map()
function wallCell(x,z){return Math.floor(x/4)+Math.floor(z/4)*65536}
function wallsNear(x,z,r){
 if(r>.5)return compound
 return wallBuckets.get(wallCell(x,z))||noWalls
}
const noWalls=[]
function barrier(g,x,y,z,w,h,d,angle=0,m='wood'){
let cx=g.position.x+x,cy=g.position.y+y,cz=g.position.z+z
let o={x:cx,z:cz,low:cy-h/2,high:cy+h/2,w:w/2,d:d/2,c:cos(angle),s:sin(angle),m}
compound.push(o)
let ex=abs(o.c)*o.w+abs(o.s)*o.d+.5,ez=abs(o.s)*o.w+abs(o.c)*o.d+.5
for(let i=Math.floor((cx-ex)/4);i<=Math.floor((cx+ex)/4);i++)
 for(let j=Math.floor((cz-ez)/4);j<=Math.floor((cz+ez)/4);j++){
  let key=i+j*65536
  if(!wallBuckets.has(key))wallBuckets.set(key,[])
  wallBuckets.get(key).push(o)
 }
return o}
function localWall(o,x,z){let dx=x-o.x,dz=z-o.z;return [dx*o.c-dz*o.s,dx*o.s+dz*o.c]}
function wallSlide(x,y,z,r,height,step=0){
// Continuous inside face. Project onto the local tangent so a player
// pressing against the curved wall glides past the timber joints.
let channel=r>=.21&&abs(z)<13.5&&abs(x)>20&&abs(x)<31&&y<trenchRim(z)-.39
if(channel){
 let t=ditches[x>0?1:0],d=x-cutX(t,z)
 channel=abs(d)<1.55
 if(channel){
  let slope=.3565*cos((z+t.x)*.31)+.2345*cos(.67*z)
  let overlap=abs(d)-1.01+r*sqrt(1+slope*slope)
  if(overlap>0){
   let correction=Math.sign(d)*overlap/(1+slope*slope)
   x-=correction;z+=correction*slope
  }
 }
}
for(let o of wallsNear(x,z,r)){
if(channel&&o.lining)continue
if(o.high<y+.27||step&&!o.lining&&o.high<=y+step&&Mantle.stands(o)||o.low>y+height||abs(x-o.x)>o.w+o.d+r||abs(z-o.z)>o.w+o.d+r)continue
let [u,v]=localWall(o,x,z),a=o.w+r-abs(u),b=o.d+r-abs(v)
if(a<=0||b<=0)continue
let du=a<b?(u<0?-a:a):0,dv=a<b?0:v<0?-b:b
x+=du*o.c+dv*o.s;z+=dv*o.c-du*o.s}
return [x,z]}
function wallRay(p,dir,limit){
for(let o of wallsNear(p.x,p.z,limit)){
if(o.see)continue // chain link, glass houses and rope rails
if(abs(p.x-o.x)>limit+o.w+o.d||abs(p.z-o.z)>limit+o.w+o.d)continue
let [x,z]=localWall(o,p.x,p.z),dx=dir.x*o.c-dir.z*o.s,dz=dir.x*o.s+dir.z*o.c
let a=(-o.w-x)/(dx||1e-9),b=(o.w-x)/(dx||1e-9),c=(-o.d-z)/(dz||1e-9),d=(o.d-z)/(dz||1e-9)
let e=(o.low-p.y)/(dir.y||1e-9),f=(o.high-p.y)/(dir.y||1e-9)
let start=max(min(a,b),min(c,d),min(e,f)),end=min(max(a,b),max(c,d),max(e,f))
if(start<=end&&end>0&&start>=0)limit=min(limit,start)}
return limit}
function part(g,m,x,y,z,w,h,d,angle=0,solid=false,roll=0){
let geo=new T.BoxGeometry(w,h,d),uv=geo.attributes.uv
let a=rnd(),b=rnd()
for(let i=0;i<24;i++){
let u=uv.getX(i)*(i<8?d:w),v=uv.getY(i)*(i>=8&&i<16?d:h)
let scale=m===burlap?.68:m===lumber?1.75:2.32
if(m===splitWood&&h>max(w,d))uv.setXY(i,a+v/scale,b+u/scale)
else uv.setXY(i,a+u/scale,b+v/scale)}
let o=mesh(g,geo,m,x,y,z);o.rotation.set(0,angle,roll,'YXZ')
if(solid)barrier(g,x,y,z,w,h,d,angle)
return o}
function prop(g,name,x,y,z,angle=0,size=1){
let o=campProps[name].clone();g.add(o);o.position.set(x,y,z);o.rotation.y=angle;o.scale.setScalar(size);if(name==='wooden_stool_01')barrier(g,x,y+.23*size,z,.39*size,.46*size,.39*size,angle);return o}
function consolidate(g){
let sets=new Map();g.updateMatrixWorld(true)
let back=g.matrixWorld.clone().invert()
g.traverse(o=>{
if(!o.isMesh)return
let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
const local=new T.Matrix4().multiplyMatrices(back,o.matrixWorld)
geo.applyMatrix4(local)
for(let n in geo.attributes)if(!['position','normal','uv'].includes(n))geo.deleteAttribute(n)
geo.setAttribute('rim',new T.BufferAttribute(BuildFinish.rim(o.geometry,geo,local),4))
if(!sets.has(o.material))sets.set(o.material,[])
sets.get(o.material).push(geo)})
g.clear()
const whole=[...sets].map(([mat,parts])=>({mat,geo:U.mergeGeometries(parts)}))
BuildFinish.place(g,whole)
for(let {mat,geo:combined} of whole){
let m=mesh(g,combined,mat)
m.castShadow=!mat.transparent;m.receiveShadow=true
m.userData.kind=mat===cement||mat===plaster?'stone':mat===iron||mat===blackMetal?'metal':mat===burlap?'sand':'wood'
structures.push(m)}
// Merged surfaces remain fixed relative to this group, including on
// moving door panels. Precompute child matrices once.
g.updateMatrixWorld(true)
for(let o of g.children)o.matrixAutoUpdate=false
if(!g.userData.dynamic)g.matrixAutoUpdate=false
forts.push(g)}
function sandbag(g,x,y,z,angle){
let geo=new B.RoundedBoxGeometry(.609,.253,.423,1,.112),p=geo.attributes.position
for(let i=0;i<p.count;i++){
let u=p.getX(i),v=p.getY(i),q=p.getZ(i)
let tuck=.01*sin(76*u+q*3)+.005*cos(112*q+u*12)
p.setXYZ(i,u+.01*sin(24*q),v*(1-.49*(u/.312)**4)+.011*sin(u*26+q*12)+tuck*smooth(abs(u)*4),q*(1+.08*sin(23*u+v*5))+.012*cos(12*u)+.006*sin(59*u))}
geo.computeVertexNormals()
let bag=mesh(g,geo,burlap,x,y,z)
bag.rotation.set(rand(-.05,.05),angle+rand(-.048,.048),rand(-.075,.075))}
// Shear each plank along the trench, instead of rotating it around its
// centre. Adjacent ends now share both a horizontal axis and a slope.
function trenchPlank(g,t,mat,offset,z,width,length,depth,level){
 let x=cutX(t,z),y=level(z)
 let plank=part(g,mat,x-t.x+offset,y,z,width,depth,length)
 let geom=plank.geometry,p=geom.attributes.position
 for(let j=0;j<p.count;j++){
  let end=z+p.getZ(j)
  p.setXY(j,p.getX(j)+cutX(t,end)-x,p.getY(j)+level(end)-y)
 }
 geom.computeVertexNormals()
 return plank
}
function dig(t){
let g=group(scene,t.x,0,0)
for(let i=-14;i<14;i++){
let z=i+.5,x=cutX(t,z)-t.x,dx=cutX(t,i+1)-cutX(t,i),a=Math.atan(dx)
let y=trenchFloor(z),h=trenchDepth(z),top=trenchRim(z)
for(let j=0;j<4;j++){
 let f=i+.125+j*.25
 trenchPlank(g,t,splitWood,0,f,rand(1.72,1.83),.242,.105,
  u=>trenchFloor(u)+.044-.062*smooth((abs(u)-13.55)/.45))
}
if(h<.12)continue
let crossing=onSpan(z)
for(let s of [-1,1]){
 let X=x+s*1.25,span=hypot(dx,1)+.15
 // Extend the wall below the lowest point of the ramp segment, then
 // bridge the heightfield behind it with a cap flush to the bank.
 let bottom=min(trenchFloor(i),trenchFloor(i+1))-.14
 let mid=(top+bottom)/2
 part(g,lumber,X,mid,z,span,top-bottom+.12,.14,a-PI/2)
 let center=(cutX(t,i)+cutX(t,i+1))*.5-t.x
 barrier(g,center+s*1.548,mid,z,hypot(dx,1)+.045,top-bottom+.17,.74*cos(a),a-PI/2).lining=true
 part(g,splitWood,cutX(t,i)-t.x+s*1.095,top-h/2-.11,i,.139,h+.29,.16,a,false,rand(-.025,.025))
 barrier(g,cutX(t,i)-t.x+s*1.095,top-h/2-.11,i,.139,h+.29,.16,a).lining=true
 trenchPlank(g,t,splitWood,s*1.56,z,.9,1.002,.148,u=>trenchRim(u)+.022)
if(crossing)continue
// A single continuous bank barrier avoids snagging on individual sandbags.
let rail=h>1.2
if(rail){
 for(let layer=0;layer<2;layer++)for(let n=0;n<2;n++){
  let dz=n*.5-.25+layer*.047
  sandbag(g,center+s*(1.49-.055*layer)+dx*dz,top+.20+.216*layer,z+dz,a-PI/2)
 }
}else{
 trenchPlank(g,t,lumber,s*1.47,z,.24,1.005,.38,u=>trenchRim(u)+.268)
}
barrier(g,center+s*1.47,top+.264,z,hypot(dx,1)+.01,rail?.55:.41,(rail?.48:.24)*cos(a),a-PI/2,rail?'sand':'wood')
if(i%5===0&&h>1.8)part(g,iron,X-s*.084,top-.81,z,span,1.63,.037,a-PI/2)}
if(crossing){
 // Twelve transverse boards per metre with a flush top matching the caps.
 for(let j=0;j<12;j++){
  let u=i+(j+.5)/12
  trenchPlank(g,t,splitWood,0,u,4.38,.081,.119,v=>trenchRim(v)+.0365)
 }
 barrier(g,x,top+.0365,z,4.38,.119,1).bridge=true
 if(i===-6||i===5)for(let s of [-1,1]){
  let edge=z+s*1.43,bx=cutX(t,edge)-t.x,by=trenchRim(edge)+.096
  for(let k of [-1,0,1])part(g,lumber,bx+k*1.8,by+.43,edge,.113,.96,.113)
  for(let y of [.4,.88])part(g,lumber,bx,by+y,edge,3.88,.087,.08)
  barrier(g,bx,by+.45,edge,3.88,.92,.12)
  prop(g,'wooden_lantern_01',bx+s*1.8,by+.93,edge,0,.67)
 }
}
if(i===1||i===-8){
prop(g,'old_military_crate',x-.73,y+.096,z,PI/2,1.08)
barrier(g,x-.73,y+.26,z,.54,.35,.88)
supply(t.x+x-.73,y+.49,z,i===1?'aid':'water')}}
consolidate(g)}
async function construct(){
await propLoad
let saved=seed;seed=65183
lumber=surface('weathered_planks',0xbaa27d)
splitWood=surface('wooden_rough_planks',0xaf9573)
iron=surface('rusty_corrugated_iron',0x948e85,.55)
cement=surface('concrete_wall_007',0x928d79)
plaster=surface('cracked_concrete_wall',0xbdb8a4)
burlap=surface('hessian_380',0x827d5c)
blackMetal=std(0x403c34,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.26,roughness:.51})
canvasCloth=std(0x535440,{map:maps.hessian_380_diff_1k,roughness:.89})
for(let mat of [splitWood,cement,canvasCloth,lumber,plaster])stainable(mat,true)
for(let c of camps)c.kind==='station'?wayhouse(c):quarters(c)
for(let t of ditches)dig(t)
if(typeof buildOutposts==='function')buildOutposts()
IsleSites.build()
Sluice.build()
for(let m of structures){
if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
if(!m.isInstancedMesh){m.updateWorldMatrix(true,false);m.userData.extent=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)}}
restSupplies();seed=saved;renderer.shadowMap.needsUpdate=true}
// Plant only at the outward edge of plinths and behind trench timbers.
// These instances use the same wind and detail levels as the original forest.
let dressingSites=false
function reclaim(){
let old=seed;seed=6087;dressingSites=true
let ivy=botanicalBatch('ivy'),fern=botanicalBatch('fern'),litter=botanicalBatch('litter',false)
let greens=[0xb3b173,0x94a571,0x8ca446,0xacc27e]
function shrub(x,z,s){
put(fern,x,ground(x,z)-.055,z,s,s,s,rand(0,TAU),0,0,choose(greens))}
for(let c of camps){
for(let s of [-1,1]){
for(let i=0;i<16;i++){
let x=c.x+s*rand(1.44,4.42),z=c.z+rand(4.19,4.87)
shrub(x,z,rand(.25,.84))}
for(let i=0;i<18;i++)shrub(c.x+s*rand(4,4.52),c.z+rand(-3.36,3.9),rand(.49,1.18))
for(let i=0;i<13;i++){
let X=c.x+s*rand(1.43,3.84),Y=c.h+2.388
put(ivy,X,Y,c.z+4.32,rand(.39,.75),rand(.49,1.16),.65,0,PI+.21,0,choose(greens))}
for(let i=0;i<7;i++){
let X=c.x+s*3.975,Z=c.z+rand(-2.91,2.9)
put(ivy,X,c.h+2.553,Z,.76,rand(.87,1.54),.66,PI/2,PI,0,choose(greens))}}
for(let i=0;i<126;i++){
let X=c.x+rand(-3.8,3.8),Z=c.z+rand(2.81,5.64)
put(litter,X,stairY(X,Z)+.031,Z,rand(.065,.158),.078,rand(.089,.195),rand(0,TAU),0,rand(-.16,.16),choose([0x91663c,0x7e6f40,0x805231]))}}
for(let t of ditches)for(let j=0;j<80;j++){
let z=rand(-11.6,11.6),s=choose([-1,1]),x=cutX(t,z)+s*rand(1.88,2.86)
if(!onSpan(z,.22))shrub(x,z,rand(.37,.94))}
dressingSites=false;seed=old}
