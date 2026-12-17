// Unpack indexed photogrammetry meshes selected and simplified offline.
const nearScans=[]
function unpackForest(){
for(let [name,parts] of Object.entries(GROVE))scanGeo[name]=parts.map(({n,data,low})=>{
let bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),v=new DataView(bytes.buffer)
let p=new Float32Array(n*3),norm=new Float32Array(n*3),uv=new Float32Array(n*2)
for(let i=0;i<n;i++){
let k=i*20
for(let d=0;d<3;d++){
p[3*i+d]=v.getFloat32(k+4*d,true);norm[3*i+d]=v.getInt8(k+12+d)/127}
uv[i*2]=v.getInt16(k+16,true)/8192;uv[2*i+1]=v.getInt16(k+18,true)/8192}
let g=new T.BufferGeometry()
g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('normal',new T.BufferAttribute(norm,3))
g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,20*n),1))
if(low){
let coarse=new T.BufferGeometry()
coarse.attributes=g.attributes
coarse.setIndex(new T.BufferAttribute(new Uint16Array(Uint8Array.from(atob(low),c=>c.charCodeAt(0)).buffer),1))
g.coarse=coarse}
return g})
}
// Fit the ground edges of each root scan to the local terrain, including on steep banks.
function rootFit(b,x,z,s,ang){
if(reserved(x,z,1.58))return
let g=b.geo.clone(),p=g.attributes.position
let y=ground(x,z)
for(let i=0;i<p.count;i++){
let u=p.getX(i)*s,v=p.getZ(i)*s
let X=x+u*cos(ang)+v*sin(ang),Z=z+v*cos(ang)-u*sin(ang)
let margin=smooth((hypot(u,v)/s-1.04)/.82)
p.setXYZ(i,X,ground(X,Z)+p.getY(i)*s*.7-s*(.28+.47*margin),Z)}
g.computeVertexNormals()
let m=mesh(scene,g,b.mat);m.castShadow=m.receiveShadow=true
nearScans.push({x,z,m,d:17,hi:g,lo:g.coarse||g})}
function branchTips(wood){
let foliage=wood[1].geo,branches=wood[2].geo
let pts=branches.attributes.position,p=foliage.attributes.position,idx=foliage.index.array
let grid=new Map(),scale=6
let at=(x,y,z)=>x+y*96+z*9216
for(let i=0;i<pts.count;i++){
let point=new V().fromBufferAttribute(pts,i)
let key=at(Math.floor(point.x*scale),Math.floor(point.y*scale),Math.floor(point.z*scale))
if(!grid.has(key))grid.set(key,[])
grid.get(key).push(point)}
let packed=[],a=new V(),b=new V(),v=new V()
for(let i=0;i<idx.length;i+=18){
a.fromBufferAttribute(p,idx[i]).lerp(b.fromBufferAttribute(p,idx[i+1]),.5)
let minD=.16,nearest=null
let X=Math.floor(a.x*scale),Y=Math.floor(a.y*scale),Z=Math.floor(a.z*scale)
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
let list=grid.get(at(X+x,Y+y,Z+z))
if(!list)continue
for(let pt of list){
let d=pt.distanceToSquared(a)
if(d<minD){nearest=pt;minD=d}}}
if(!nearest||minD<.000072)continue
v.subVectors(a,nearest).cross(upAxis).normalize().multiplyScalar(.0029)
packed.push(nearest.x-v.x,nearest.y,nearest.z-v.z,nearest.x+v.x,nearest.y,nearest.z+v.z,a.x,a.y,a.z)
packed.push(nearest.x,nearest.y-.0029,nearest.z,nearest.x,nearest.y+.0029,nearest.z,a.x,a.y,a.z)}
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(packed,3));g.computeVertexNormals()
let twigs=batch(g,lam(0x473d20,{side:T.DoubleSide}),false)
twigs.limit=16;wood.push(twigs)}
function scanSet(name,alpha=false,limit=32){
let mat=scanMat(name,alpha),arm=maps[name+'_arm']
if(arm){arm.flipY=false;arm.needsUpdate=true;mat.aoMap=mat.roughnessMap=arm;mat.aoMapIntensity=.85;mat.roughness=.96}
if(alpha){mat.emissive.setRGB(.073,.084,.04);mat.alphaTest=.39}
return scanGeo[name].map(geo=>Object.assign(batch(geo,mat),{limit}))}
function grove(){
let timber=[]
for(let k=1;k<=3;k++){
let n='island_tree_0'+k
let wood=scanSet(n,false,41)
let bark=wood[0],leaves=wood[1],branches=wood[2];bark.surface='wood'
leaves.mat=scanMat('island_tree_01',true,'_leaves')
leaves.mat.emissive.setRGB(.082,.098,.035)
leaves.mat.alphaTest=.31
branches.mat=scanMat('island_tree_01',false,'_branches')
branches.mat.side=T.DoubleSide
branchTips(wood);for(let part of wood)part.timber=true;bark.timber='trunk';timber.push(wood)}
let plants=scanSet('anthurium_botany_01',true,19),shrubs=scanSet('shrub_02',true,24)
let moss=scanSet('moss_01',true,11)
for(let b of moss){b.cast=false;b.floor="moss"}
const roots=scanSet('root_cluster_01',false,24)[0],fallen=scanSet('dead_tree_trunk_02')[0],stump=scanSet('tree_stump_01',false,24)[0],cliff=scanSet('rock_face_01',false,45)[0]
cliff.surface="stone";fallen.surface="wood";stump.surface="wood"
const piles=scanSet('rock_moss_set_02')
for(let b of piles){b.surface="stone";b.geo.computeBoundingBox();let size=b.geo.boundingBox.getSize(new V())
b.geo.center();b.geo.scale(2/size.x,2/size.y,2/size.z)}
let old=seed,trees=[]
seed=91021
function tree(x,z,k,sz,h,angle,base=ground(x,z),obstacle=true){
let y=obstacle?foundation(x,z,sz*.152,sz*.152)-.14:base-.17
for(let [i,b] of timber[k].entries())put(b,x,y,z,sz,h,sz,angle,0,0,i==1?choose([0xc7cd88,0x90b170,0xc7d985,0x8eb17d,0xabc790]):choose([0xb7b297,0xb5be9f,0x999b85]))
if(obstacle){
let r=sz*(k===2?.37:.273)
trees.push({x,z,r,angle,y,sz,k});solids.push({x,z,r,bottom:base-.25,top:base+h*1.55,grove:true})}}
// Shape sight lines around the trail and river, then grow out into the margins.
for(let d of [[-11.83,11.73,0,2.55,3.17,.43],[-5.48,9.64,1,1.88,3.95,3.82],[-5.5,17.6,0,2,2.71,5.6],[-13.21,16.5,1,2.72,4,4.6],[-12.6,5.9,1,1.76,3.4,4.08],[6.23,-3.28,0,2.46,3.72,3.19],[7.35,11.1,1,2.55,3.71,5.55],[-6.65,-10,0,2.27,2.66,1.2],[10.94,5,2,1.45,2.71,.47],[-15.21,-8,2,2.12,3.3,4.2],[4.58,4.7,0,1.57,2.58,2.4],[-5.28,.97,1,1.45,3.39,-1.4],[-8.7,-4.6,2,1.71,3.59,2.6]])tree(...d)
tree(templeX-2.31,2.46,0,2.16,2.53,.69,8.201,false)
for(let i=0;i<740;i++){
let a=rnd()*TAU,r=rand(5,42),x=r*sin(a),z=r*cos(a)
if(bank(x,z)<1.65||onTrail(x,z,1.3)||hypot(x+4,z-11)<3.36||abs(x)<8&&z< -11||hypot(x+8.15,z-15.7)<3.1||trees.some(t=>hypot(t.x-x,t.z-z)<(r>27?5.27:4.6)))continue
let k=choose([0,0,1,1,1,2]),s=rand(1.28,2.28)
tree(x,z,k,s,s*(k===0?rand(1.07,1.43):rand(1.38,1.86)),a+rand(-2.8,2.8))}
for(let row of [[-2.92,6.33,1.24],[-10.51,11.02,1.79],[-6.36,13.49,1.38],[4.05,5.87,2.27],[6.75,2.42,1.87],[-4.4,-6.71,2.4]]){
let [x,z,s]=row
for(let j=0;j<5;j++){let X=x+.36*sin(j*2.4),Z=z+.51*cos(j*2.4);put(plants[j%3],X,skinY(X,Z)-.072,Z,s,s,s,j*2.4)}}
let palms=botanicalBatch('palm')
let fern=detailBatches('fern_02',[0,2,3])
function groundPlant(b,x,z,s,y=ground(x,z),angle=rand(0,TAU)){
put(b,x,skinY(x,z)-.067,z,s,s,s,angle,rand(-.09,.09),rand(-.085,.085),choose([0xced693,0xabbc86,0xd5dfa4,0x91af73,0xa6b286]))}
for(let t of trees){
let {x,z,sz,angle,y}=t
if(hypot(x,z)>30)continue
if(t.k!==2&&rnd()<.61){
let X=x+sin(angle)*.28,Z=z+cos(angle)*.28
for(let i=0;i<6;i++)groundPlant(choose(fern),X+.13*cos(2.4*i),Z+.13*sin(i*2.4),rand(.75,1.74),y+rand(.47,1.98))
}
if(rnd()<.84){
let xx=x+1.86*sin(angle),zz=z+1.86*cos(angle)
if(bank(xx,zz)>.64&&!onTrail(xx,zz,1.3))groundPlant(palms,xx,zz,rand(1.19,2.47))}
if(rnd()<.53)rootFit(roots,x,z,sz*.42,angle)
for(let i=0;i<9;i++){
let a=rand(0,TAU),d=rand(.63,2.65)
let X=x+d*sin(a),Z=z+d*cos(a)
if(onTrail(X,Z,-.26)||bank(X,Z)<0||hypot(X+4,Z-11)<1.67)continue
groundPlant(i%3==0?choose(plants):choose(fern),X,Z,rand(.86,2.12))}
for(let i=0;i<95;i++){
let a=rand(0,TAU),d=rand(.34,1.02)*sz
let X=x+d*sin(a),Z=z+d*cos(a)
let s=rand(2.75,5.24)
put(choose(moss),X,ground(X,Z)-.012,Z,s,s,s,a)}
}
for(let j=0;j<174;j++){
let x=rand(-33,33),z=rand(-19,31)
if(x> -4.92&&x<1&&z>0&&z<11||onTrail(x,z,.97)||bank(x,z)<1.76||hypot(x+4,z-11)<3.25)continue
for(let k=0;k<3;k++)groundPlant(choose(shrubs),x+rand(-.95,.95),z+rand(-.96,.96),rand(.54,1.18))}
for(let j=0;j<61;j++){
let x=rand(-24,24),z=rand(-14,24)
if(bank(x,z)<1||onTrail(x,z,1.77)||hypot(x+4,z-11)<3)continue
let h=ground(x,z),s=rand(.63,1.13)
if(put(stump,x,foundation(x,z,s*.17,s*.17)-.06,z,s,s,s,rnd()*TAU))solids.push({x,z,r:.295*s,bottom:h-.4,top:h+.59*s,placed:true})
if(j%3===1)log(x,z,s*.82,rnd()*TAU)}
function log(x,z,s,a){
let h=skinY(x,z)
let delta=ground(x+s*cos(a),z-s*sin(a))-ground(x-s*cos(a),z+s*sin(a))
let tilt=clamp(Math.atan2(delta,2*s),-.49,.49)
let gap=Infinity
for(let j=-6;j<=6;j++){let dx=s*j*.218;gap=min(gap,h+dx*sin(tilt)-skinY(x+dx*cos(a),z-dx*sin(a)))}
h-=clamp(gap,-.048,.16)+.075
if(!put(fallen,x,h,z,s,s,s,a,0,tilt))return
for(let n=-1.62;n<1.86;n+=.48)solids.push({x:x+n*s*cos(a),z:z-n*s*sin(a),r:s*.31,placed:true,top:h+.52*s+n*s*sin(tilt),bottom:h-.34})}
log(1.28,-10.92,1.22,-.61)
put(cliff,-3.02,-.48,-14.84,1.26,1.48,1.05,.39)
put(cliff,4.36,-.52,-15.07,1.15,1.63,1.24,-.23)
for(let i=0;i<26;i++){
let a=i*2.4,r=rand(25.8,34),x=sin(a)*r,z=cos(a)*r
if(bank(x,z)<3.1)continue
let size=rand(.71,1.56),h=rand(.46,1.12),y=ground(x,z)
let built=put(piles[i%piles.length],x,y-.22,z,size,h,size*.88,a+PI)
if(built&&h>.52)solids.push({x,z,placed:true,r:size*.8,bottom:y-.43,top:y+h-.23})}
for(let [x,z,s] of [[-10.48,13.58,1.94],[-5.94,13.06,1.88],[-5.24,9,1.71],[-2.26,8.99,1.58],[2.21,3.2,2.15],[-5.3,-7.1,2.26]])groundPlant(plants[0],x,z,s)
seed=old
return piles}

// Large features reuse the basin's moss scans. Each piece belongs to exactly
// one cell, including the bank opposite the ford. No world-wide decoration list.
function makeFormations(tile,add,catalog){
 let rocks=catalog.formations,surfaces=[]
 let {cx,cz}=tile
 if(abs(cx)>99||abs(cz)>98)return
 let n=0
 function rock(x,z,y,r,h,depth,angle=0,c=0xbbb092,block=true){
  let index=n++%rocks.length
  if(x<cx-13||x>=cx+13||z<cz-13||z>=cz+13)return
  add(rocks[index],x,y,z,r,h,angle,c,'landmark',depth)
  if(abs(x-58)<4&&abs(z-12)<6&&y>6){
   let m=new T.Mesh(rocks[index].geo,rocks[index].mat)
   m.position.set(x,y,z);m.rotation.y=angle;m.scale.set(r,h,depth);m.updateMatrixWorld()
   surfaces.push(m)
  }
  if(block){
   let o={x,z,bottom:y-h*.96,top:y+h*.94,r:min(r,depth)*.84,formation:true}
   solids.push(o);tile.barriers.push(o)
  }
 }
 if(abs(cx-58)<23&&abs(cz-12)<23){
  let y=ground(58,12)
  for(let side of [-1,1]){
   let z=12+side*3.85
   rock(58,z,y+1.51,2.23,3.04,1.87,side*.33,0xb28862)
   rock(57.38,z+side*.41,y+2.66,1.54,2.06,1.38,side,0xb9a476)
   rock(58.17,z+side*.23,y+4.1,1.94,1.38,1.87,side*.73,0xc8b07d)
   rock(58.06,12+side*2.17,y+4.65,1.62,1.19,2.15,side*.17,0xc5a979)
   for(let i=0;i<5;i++){
    let x=54+i*2.09,Z=z+side*(1.83+sin(i*3.7))
    rock(x,Z,ground(x,Z)+.25,1.45,1.53+sin(i)*.44,1.32,i,0x989970)
   }
  }
  rock(58.08,12,y+4.8,1.53,1.02,2.11,-.23,0xc7a978)
  rock(58.16,11.2,y+5.55,1.17,.45,1.33,.63,0xa09464)
  drapeArch(tile,add,catalog,surfaces)
 }
 if(abs(cx+60)<24&&abs(cz-12)<24){
  for(let i=0;i<12;i++){
   let a=i*2.4,r=5.41+1.15*sin(i*4.8),x=-60+cos(a)*r,z=12+sin(a)*r
   if(highlandTrail(x,z)<1.91)continue
   rock(x,z,ground(x,z)-.08,.64+.24*sin(i),.65+.23*sin(i*7.5),.8,a,0xb0bc8b)
  }
 }
 if(abs(cx)<25&&abs(cz-62)<28){
  for(let side of [-1,1])for(let i=0;i<13;i++){
   let z=51+i*1.86,x=river(z)+side*(width(z)+3.56+.55*sin(i*4.3))
   let height=1.44+1.36*(1+sin(i*.73+side*.44))
   rock(x,z,ground(x,z)+.16,1.61,height,1.61,1.3*i,0x8a9b7d)
   let X=river(z)+side*(width(z)-.51+.23*sin(i*3.5))
   if(abs(z-62)>2.85)rock(X,z,ground(X,z)-.07,.64,.68+.3*sin(i*5),.77,i,0x86a084)
  }
 }
 if(abs(cx+9)<24&&abs(cz+56)<25){
  for(let side of [-1,1])for(let i=0;i<6;i++){
   let x=-9+side*(4.68+.78*sin(1.84*i)),z=-51-i*1.71
   let y=ground(x,z)
   rock(x,z,y-.18,1.25,.96+(.58+.55*cos(.92*i))*(side===1?2.34:1.4),1.23,i,0x858a8f)
   if(i%2===0)rock(x+side*.83,z+.42,y-.24,.86,1.95,.83,i+.66,0xb1b1b3)
  }
 }
}
// Tropical bracts, leaves and stems form one reusable vertex-coloured plant.
function heliconia(){
 let pieces=[]
 function append(g,tint){
  let p=g.attributes.position,c=color(tint),colors=[]
  for(let i=0;i<p.count;i++)colors.push(c.r,c.g,c.b)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.deleteAttribute('uv')
  pieces.push(g)
 }
 let stem=new T.CylinderGeometry(.008,.013,.92,5,1,true)
 stem.translate(0,.46,0);append(stem,0x658235)
 for(let i=0;i<6;i++){
  let a=i*2.4
  let blade=new T.OctahedronGeometry(1,1)
  blade.scale(.072,.25,.008)
  blade.rotateX(1.08-i*.082)
  blade.translate(0,.22+i*.059,.167)
  blade.rotateY(a)
  append(blade,[0x647c26,0x6c9433,0x4e711d][i%3])
  let petal=new T.OctahedronGeometry(1,1)
  petal.scale(.031,.105-i*.006,.033)
  petal.rotateZ((i%2?-.98:.98)+.1)
  petal.translate(i%2?.049:-.049,.651+.054*i,0)
  append(petal,[0xb02d16,0xd34112,0xe04f0e,0xeb680f,0xf99519,0xffbc30][i])
 }
 return {geo:merge(pieces),mat:lam(0xffffff,{vertexColors:true})}
}
function gladeFlowers(tile,add,catalog){
 if(abs(tile.cx+60)>24||abs(tile.cz-12)>24)return
 let flower=catalog.heliconia??=heliconia()
 for(let j=0;j<29;j++){
  let a=j*2.4,r=1.95+5.6*((j*29%67)/67),X=-60+cos(a)*r,Z=12+sin(a)*r
  for(let i=0;i<8;i++){
   let x=X+.63*sin(i*4.2+j),z=Z+.8*cos(i*3.83-j)
   if(x<tile.cx-13||x>=tile.cx+13||z<tile.cz-13||z>=tile.cz+13||highlandTrail(x,z)<1.04)continue
   let scale=.44+.69*(.5+.5*cos(i*3+j*4.8))
   add(flower,x,skinY(x,z)-.06,z,scale,scale,4.37*i+j,[0xe39570,0xffe096,0xfafcf9,0xce706e,0xe5c174][j%5],'blossom')
  }
 }
}

// Vegetation pockets deliberately follow the rock formations and leave
// the walking corridors open. They never consume the gameplay random stream.
function rockGardens(tile,add,catalog){
 let {cx,cz}=tile
 let fern=catalog.plants.find(b=>b.plant==='fern'),broad=catalog.plants.find(b=>b.plant==='broad')
 let palm=catalog.plants.find(b=>b.plant==='palm')||fern
 let plants=[fern,broad,fern,palm].filter(Boolean)
 if(!plants.length)return
 function clump(x,z,i,s){
  let b=plants[i%plants.length]
  if(abs(cx-x)>12.9999||abs(cz-z)>12.9999||highlandTrail(x,z)<1.03)return
  add(b,x,skinY(x,z)-.074,z,s,s*(.91+.23*sin(i)),2.37*i,[0xa8cd92,0x88a562,0xa8b880][i%3],'plant')
 }
 for(let side of [-1,1])for(let i=0;i<60;i++){
  let l=i*.243-7.2,v=.53+.46*sin(i*41.7+side),s=.56+.72*v
  if(abs(cx-58)<21&&abs(cz-12)<21)clump(58+l,12+side*(2.06+2.35*v),i,s*1.09)
  if(abs(cx+60)<21&&abs(cz-12)<21)clump(-60+l,12+side*(2.18+3.78*v),i,s)
  if(abs(cx+9)<20&&abs(cz+56)<23)clump(-9+side*(2.35+2.18*v),-56+l,i,s*.87)
  if(abs(cx)<25&&abs(cz-62)<24){
   let z=62+l*1.38
   clump(river(z)+side*(width(z)+1.34+1.47*v),z,i,s*1.17)
  }
 }
}
function drapeArch(tile,add,catalog,surfaces){
 let ivy=catalog.drape
 if(!ivy||!surfaces.length)return
 let ray=new T.Raycaster(new V(),new V(1,0,0),0,8)
 let base=ground(58,12)
 for(let i=0;i<24;i++){
  let z=7.56+i*.38+.16*sin(i*2.46)
  if(i%7===2||i===11||i===12)continue
  ray.ray.origin.set(54,base+4.53+.28*sin(i*2.4),z)
  let face=ray.intersectObjects(surfaces,false)[0]
  if(!face)continue
  let p=face.point
  let count=2+Math.floor(5*(.5+.5*sin(i*5.48)))
  for(let j=0;j<count;j++){
   let s=.41+.13*sin(i*3.1+j*.68)
   add(ivy,p.x-.036*j,p.y+.08-j*.195,z+.064*sin(j),s,s*1.34,1.55+.26*sin(i+j),0xadbc82,'drape')
  }
 }
}
