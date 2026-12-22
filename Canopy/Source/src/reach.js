// Keep the handcrafted valley. Continue its height field and texture coordinates
// outside the four edges, with deterministic groves as far as the player travels.
const regions=new Map()
let lastCell='',catalog
function makeRegion(i,j){
let cx=i*26+13,cz=j*26+13,root=group(scene,cx,0,cz),items=new Map(),barriers=[]
let tile={cx,cz,root,barriers}
if(abs(cx)>52||abs(cz)>52){
tile.ground=LodgeLand.carve(landSurface(cx,cz,26,88),cx,cz)
mesh(root,tile.ground,soilMaterial).receiveShadow=true}
regions.set(i+','+j,tile)
if(!catalog){
let all=[...batches.keys()]
let match=geo=>all.find(b=>b.geo===geo)
catalog={woods:[1,2,3].map(k=>scanGeo['island_tree_0'+k].map(match)),
plants:all.filter(b=>['fern','palm','broad','shrub'].includes(b.plant)&&b.low),
drape:all.find(b=>b.plant==='ivy'),
formations:[2,0,5].map(i=>({...match(scanGeo.rock_moss_set_01[i])})),
rocks:scanGeo.rock_moss_set_02.map(match).filter(Boolean).slice(0,2),
grass:{geo:grassPatches[0].full,low:grassPatches[0].coarse,mat:grassPatches[0].obj.material}}
}
let saved=seed;seed=(Math.imul(i,1566083941)^Math.imul(j,73856093)^52819)>>>0
let jungle=false
function add(b,x,y,z,s,h,angle,c,kind,depth=s){
if(!jungle&&TheatreWorld.active&&(TheatreWorld.field(x,z,kind==='wood'?3.8:.1)<0||kind==='wood'&&Math.abs(x-DATA.region.airfield.x)<20&&z>-31&&z<132))return
if(kind==='plant')fieldHealth.plant(x,y,z,min(1.6,s*.59),h*1.09,tile)
if(!items.has(b))items.set(b,{kind,list:[]})
dummy.position.set(x-cx,y,z-cz);dummy.rotation.set(0,angle,0);dummy.scale.set(s,h,depth);dummy.updateMatrix()
items.get(b).list.push([dummy.matrix.clone(),c])}
const isle=cx<-600
if(isle)isleGrowth(tile,add,catalog,i,j)
else{
for(let k=0;k<36;k++){
let x=cx-13+(k%6+rand(.14,.86))*26/6,z=cz-13+(Math.floor(k/6)+rand(.14,.86))*26/6
if(lotRoad(x,z)<1.69||highlandClear(x,z)||highlandTrail(x,z)<2.05||reserved(x,z,.7)||hypot(x,z)<40||bank(x,z)<1.55||rnd()<.21)continue
let y=skinY(x,z),s=rand(1.19,2.09),h=s*rand(1.17,1.57),angle=rand(0,TAU),set=choose(catalog.woods)
y=foundation(x,z,s*.145,s*.145)
for(let [n,b] of set.entries())add(b,x,y-.22,z,s,h,angle,n===1?0xa8bf88:0xa7a58b,'wood')
}
for(let k=0;k<363;k++){
let x=cx+rand(-13,13),z=cz+rand(-13,13),y=skinY(x,z)
if(lotRoad(x,z)<.994||highlandTrail(x,z)<1.17||highlandClear(x,z)&&(k<15||k%3)||reserved(x,z,.25)||hypot(x,z)<28&&z> -17||y<.06)continue
let rock=k<15,s=rock?rand(.26,1.04):rand(.43,1.36)
let b=choose(rock?catalog.rocks:catalog.plants)
if(b)add(b,x,y-.055,z,s,s*(rock?.62:1),rnd()*TAU,rock?0xbdb69f:choose([0xadc98a,0xa0bb79,0x8a9a52]),rock?'stone':'plant')
if(b&&rock&&s>.57&&!(TheatreWorld.active&&TheatreWorld.field(x,z,.1)<0)){let o={x,z,r:s*.79,bottom:y-.4,top:y+s*.6};solids.push(o);barriers.push(o)}}
for(let k=0;k<3400;k++){
let x=cx+rand(-13,13),z=cz+rand(-13,13)
if(abs(x-77)<.83&&z>66&&z<80)continue
if(lotRoad(x,z)<.54||highlandTrail(x,z)<.74||reserved(x,z)||hypot(x,z)<31&&z>=-18&&z<30&&abs(x)<30||bank(x,z)<.26)continue
let y=skinY(x,z),s=rand(.39,1.43)*(1.04+.38*sin(x+z*2))
add(catalog.grass,x,y-.04,z,s,s,rnd()*TAU,0xffffff,'grass')}
makeFormations(tile,add,catalog)
rockGardens(tile,add,catalog)
gladeFlowers(tile,add,catalog)
}
lotGardens(tile,add,catalog)
// Story: close jungle west of the strip. Trunks every three metres or so, with
// tall brush between them. Brush hides soldiers from people but does not block
// shots or the shared sight test.
if(TheatreWorld.active&&cx> -132&&cx< -65&&cz>26&&cz<104){
jungle=true
let trunks=[...items.values()].filter(v=>v.kind==='wood').flatMap(v=>v.list.map(([m])=>[m.elements[12]+cx,m.elements[14]+cz]))
for(let i=0;i<9;i++)for(let j=0;j<9;j++){
let x=cx-13+(i+rand(.12,.88))*26/9,z=cz-13+(j+rand(.12,.88))*26/9
if(!TheatreWorld.wild(x,z)||trunks.some(([u,v])=>hypot(u-x,v-z)<2.15))continue
trunks.push([x,z])
let s=rand(1.02,1.72),h=s*rand(1.25,1.8),angle=rand(0,TAU),set=choose(catalog.woods)
let y=foundation(x,z,s*.145,s*.145),tint=choose([0x7f9c58,0x6f8f4c,0x8fa763])
for(let [n,b] of set.entries())add(b,x,y-.22,z,s,h,angle,n===1?tint:0x8d8b70,'wood')
}
let brush=catalog.plants.filter(b=>b.plant!=='fern')
for(let k=0;k<190;k++){
let x=cx+rand(-13,13),z=cz+rand(-13,13),s=rand(1.05,2.1)
if(!TheatreWorld.wild(x+1.4,z))continue
add(choose(brush),x,skinY(x,z)-.07,z,s,s*rand(.95,1.35),rnd()*TAU,choose([0x86a860,0x6f9450,0x9db56c]),'brush')
}
jungle=false
}
// Mission 2: close jungle beside the route, and a deep ring around the station
// that soldiers form up in. Same rules as above: brush hides, trunks block.
if(ridgeLand?.wild&&abs(cx-230)<70&&cz>-150&&cz<140){
jungle=true
let trunks=[...items.values()].filter(v=>v.kind==='wood').flatMap(v=>v.list.map(([m])=>[m.elements[12]+cx,m.elements[14]+cz]))
for(let i=0;i<9;i++)for(let j=0;j<9;j++){
let x=cx-13+(i+rand(.12,.88))*26/9,z=cz-13+(j+rand(.12,.88))*26/9,w=ridgeLand.wild(x,z),lot=rnd()
if(!w||lot<(w===2?.2:.52)||trunks.some(([u,v])=>hypot(u-x,v-z)<2.3))continue
trunks.push([x,z])
let s=rand(1.02,1.75),h=s*rand(1.25,1.8),angle=rand(0,TAU),set=choose(catalog.woods)
let y=foundation(x,z,s*.145,s*.145),tint=choose([0x7f9c58,0x6f8f4c,0x8fa763])
for(let [n,b] of set.entries())add(b,x,y-.22,z,s,h,angle,n===1?tint:0x8d8b70,'wood')
}
let brush=catalog.plants.filter(b=>b.plant!=='fern')
for(let k=0;k<300;k++){
let x=cx+rand(-13,13),z=cz+rand(-13,13),s=rand(.95,2.05),w=ridgeLand.wild(x,z)
if(!w||w===1&&k%2)continue
if(w===2&&hypot(x-230,z+79)<25)s*=.72
add(choose(brush),x,skinY(x,z)-.07,z,s,s*rand(.95,1.35),rnd()*TAU,choose([0x86a860,0x6f9450,0x9db56c]),'brush')
}
jungle=false
}
for(let [b,{kind,list}] of items){
let m=new T.InstancedMesh(b.geo,b.mat,list.length)
for(let [k,[matrix,c]] of list.entries()){m.setMatrixAt(k,matrix);if(kind!=='grass')m.setColorAt(k,color(c))}
let bounds=new T.Box3()
for(let [matrix] of list)bounds.expandByPoint(new V().setFromMatrixPosition(matrix).add(root.position))
m.userData={kind,hi:b.geo,lo:b.low||b.geo.coarse||b.geo,bounds,trees:kind==="wood"?list:null}
if(kind==='grass'||kind==='plant'){
 m.userData.base=m.instanceMatrix.array.slice()
 m.userData.tint=m.instanceColor?.array.slice()
}
m.computeBoundingSphere()
// Keep a stable logical part for every tree, even outside the short draw range.
// Only the GPU slot changes when visible trees are compacted.
if(kind==='wood'){
 for(let [index,row] of list.entries())row[2]=registerTree(m,index,row[0],tile,b.timber)
 if(m.userData.hi!==m.userData.lo){
  // Keep a small high-detail instance batch beside the low-detail silhouettes.
  // Both reference the same transforms as the logical tree, including its fall.
  let near=new T.InstancedMesh(b.geo,b.mat,list.length)
  near.userData.nearTree=true;near.visible=false;near.count=0
  near.boundingSphere=m.boundingSphere.clone()
  near.receiveShadow=near.castShadow=true
  root.add(near);m.userData.near=near
 }
}
m.receiveShadow=true;m.castShadow=kind==='wood'||kind==='landmark';root.add(m)}
for(let id of tile.ids||[]){
 let row=treeHistory.get(id)
 if(row)cutTimber(woods.get(id),row.count,row.x,row.z,false,true,row.at)
}
seed=saved;return tile}
// A 26 m tile can straddle the player's feet and the fog boundary. Compact
// instances into the existing buffers on cell changes, keeping original data
// immutable. This prevents a single near plant from promoting an entire tile.
function compactUnderstory(m,tile,x,z,range){
 let {kind,base,tint,hi,lo}=m.userData
 let grass=kind==='grass',detail=prefs.detail
 let radius=grass?[10,13,16][detail]:[15,19,23][detail]
 if(range>radius){m.visible=false;return}
 let count=0,minD=Infinity,dx=tile.cx-x,dz=tile.cz-z
 let close=[4,6,9][detail]
 let dst=m.instanceMatrix.array,colors=m.instanceColor?.array
 for(let i=0,j=0;i<base.length;i+=16,j++){
  let u=base[i+12]+dx,v=base[i+14]+dz,d2=u*u+v*v
  if(d2>radius*radius)continue
  let d=sqrt(d2)
  // An instance has a stable rank. Fade density progressively outward.
  let rank=(j*1597%4093)/4093
  let fade=smooth((d-close)/(radius-close))
  let cap=grass?([.77,.92,1][detail]-.61*fade):1-.59*fade
  if(rank>cap)continue
  if(d<minD)minD=d
  for(let k=0;k<16;k++)dst[count*16+k]=base[i+k]
  if(tint)for(let k=0;k<3;k++)colors[count*3+k]=tint[j*3+k]
  count++
 }
 m.count=count;m.visible=count>0
 // High detail is kept for Ultra and the immediate area on Balanced. On
 // Eco all distant meshes use the same compact physical blade silhouettes.
 m.geometry=minD<(detail===2?4.6:detail?2.3:0)?hi:lo
 if(count){
  m.instanceMatrix.needsUpdate=true
  if(tint)m.instanceColor.needsUpdate=true
 }
}
function openForest(){
IsleView.frame()
let {x,z}=player.root.position,tile0=onIsle(x),key=Math.floor(x/4)+','+Math.floor(z/4)+','+ultra+','+prefs.detail
let peer=basin?.host&&basinPeer?.hp>0?basinPeer.root.position:null
if(peer)key+=','+Math.floor(peer.x/4)+','+Math.floor(peer.z/4)
if(lastCell===key)return
lastCell=key
water.position.z=max(3,Math.round(z/8)*8)
let wanted=new Map(),nx=Math.floor(x/26),nz=Math.floor(z/26)
for(let i=nx-3;i<=nx+3;i++)for(let j=nz-3;j<=nz+3;j++){
let dx=i*26+13-x,dz=j*26+13-z,d=hypot(max(0,abs(dx)-13),max(0,abs(dz)-13))
if(d>(prefs.detail?52:35))continue
let id=i+','+j
wanted.set(id,{i,j,d})}
// The host must still be able to validate interactions near a distant
// partner. Keep the touching cells loaded on CPU, outside all render passes.
if(peer){
 let px=Math.floor(peer.x/26),pz=Math.floor(peer.z/26)
 for(let i=px-1;i<=px+1;i++)for(let j=pz-1;j<=pz+1;j++){
  let id=i+','+j
  if(wanted.has(id))continue
  let dx=max(0,abs(i*26+13-peer.x)-13),dz=max(0,abs(j*26+13-peer.z)-13)
  if(hypot(dx,dz)<10)wanted.set(id,{i,j,d:0,remote:true})
 }
}
for(let [id,t] of regions)if(!wanted.has(id)){
for(let key of t.ids||[])if(woods.get(key)?.tile===t){forgetTimber(key);woods.delete(key)}
scene.remove(t.root);t.ground?.dispose()
for(let m of t.root.children)if(m.isInstancedMesh)m.dispose()
for(let o of t.barriers){let index=solids.indexOf(o);if(index>=0)solids.splice(index,1)}
fieldHealth.release(t);regions.delete(id)}
let built=0
for(let [id,{i,j,d,remote}] of [...wanted].sort((a,b)=>a[1].d-b[1].d)){
if(!regions.has(id)){
if(d>17&&built>=2){lastCell='';continue}
regions.set(id,makeRegion(i,j));built++}
let t=regions.get(id)
t.root.visible=!remote
if(remote)continue
for(let m of t.root.children)if(m.isInstancedMesh&&!m.userData.nearTree){
let {kind,hi,lo,bounds}=m.userData
let range=hypot(x-clamp(x,bounds.min.x,bounds.max.x),z-clamp(z,bounds.min.z,bounds.max.z))
if(kind==='grass'||kind==='plant'){compactUnderstory(m,t,x,z,range);continue}
m.visible=range<({brush:41,wood:tile0?56:42+(Ambush.reach||Ridge.reach),stone:27,landmark:51,blossom:31,drape:34})[kind]*(prefs.detail===2?1:prefs.detail?.83:.67)
m.geometry=kind==='wood'?lo:range<(kind==='landmark'?6:3)?hi:lo
if(kind==='wood'){
 let near=m.userData.near,visible=m.visible
 let close=[4.8,8.5,13][prefs.detail],far=tile0?[24,30,38][prefs.detail]:[23,27,33][prefs.detail]+(Ambush.reach||Ridge.reach)
 m.count=0
 if(near)near.count=0
 for(let [mat,c,part] of m.userData.trees){
  part.index=-1
  if(!visible)continue
  let tree=part.tree
  let distance=tile0?hypot(mat.elements[12]+t.cx-x,mat.elements[14]+t.cz-z):hypot(tree.position.x-x,tree.position.z-z)
  if(distance>far)continue
  let dest=near&&distance<close?near:m
  part.mesh=dest;part.index=dest.count++
  dest.setMatrixAt(part.index,part.pose||mat);dest.setColorAt(part.index,color(c))
 }
 for(let dest of [m,near])if(dest){
  dest.visible=dest.count>0
  if(dest.visible){
   dest.instanceMatrix.needsUpdate=true
   dest.instanceColor.needsUpdate=true
  }
 }
}
}}
if(tile0)IsleWoods.cut.value.set(x,z,[24,30,38][prefs.detail],0)
let target=sun.target.position
if(hypot(x-target.x,z-target.z)>18||hypot(x,z)<14&&target.length()>0){
if(hypot(x,z)<14)target.set(0,0,0)
else target.set(x,ground(x,z),z)
sun.position.set(-12,26,-19).add(target)
renderer.shadowMap.needsUpdate=true}}



// Only plants belong to the streamed cells. Their positions come from each
// lot rather than stream order; desks, labels and interaction ids stay fixed.
// Brush hugging the walls, thicker the longer nobody has lived there.
function lodgeGarden(b,tile,plant){
 if(abs(b.x-tile.cx)>21||abs(b.z-tile.cz)>21)return
 const wild=b.form==='ruin'?1.7:b.form==='block'?1.25:1,len=2*(b.w+b.d),n=Math.round(len*1.25*wild)
 for(let i=0;i<n;i++){
  let s=(i+.5*sin(i*7.3))/n*len,u,w,o=1.02+.3*sin(i*4.7)
  if(s<b.d){u=-b.w/2-o;w=s-b.d/2}else if(s<b.d+b.w){u=s-b.d-b.w/2;w=-b.d/2-o}
  else if(s<2*b.d+b.w){u=b.w/2+o;w=s-b.d-b.w-b.d/2}else{u=s-2*b.d-b.w-b.w/2;w=b.d/2+b.porch+o;if(abs(u)<1.7||b.form==='barn')continue}
  const p=lodgeWorld(b,u,w),k=b.n*31+i
  plant(p.x,p.z,k,(.4+.42*(1+sin(k*1.35)))*(.8+.2*wild))
 }
}
function lotGardens(tile,add,catalog){
 const {cx,cz}=tile
 const owned=(x,z)=>x>=cx-13&&x<cx+13&&z>=cz-13&&z<cz+13
 const fern=catalog.plants.find(b=>b.plant==='fern')
 const palm=catalog.plants.find(b=>b.plant==='palm')
 const broad=catalog.plants.find(b=>b.plant==='broad')
 if(!fern||!palm||!broad)return
 function plant(x,z,n,s){
  if(!owned(x,z)||townSite(x,z,.25))return
  let b=[broad,fern,fern,palm][n%4]
  add(b,x,skinY(x,z)-.083,z,s,s*(1+.2*cos(n*1.48)),n*2.41,[0xb5c583,0x96b16d,0x84a25c][n%3],'plant')
 }
 for(let b of remoteBuildings){
  if(b.lodge){lodgeGarden(b,tile,plant);continue}
  if(abs(b.x-cx)>19||abs(b.z-cz)>19)continue
  for(let side of [-1,1]){
   for(let i=0;i<11;i++){
    let n=b.variant*31+i
    let x=b.x+side*(4.32+.21*sin(n*1.78)),z=b.z-3.13+i*.688
    plant(x,z,n,.43+.515*(1+sin(n*1.348)))
   }
   for(let j=0;j<6;j++){
    let n=j+b.variant*13
    plant(b.x+side*(2.11+j*.32),b.z+4.49+.08*sin(j*1.12),n,.43+.18*cos(n*1.55))
    if(b.village&&j%2===0){
     let x=b.x+side*(2.18+j*.35),z=b.z+4.641+.07*sin(j)
     if(owned(x,z)){
      let flower=catalog.heliconia??=heliconia()
      add(flower,x,skinY(x,z)-.035,z,.71,.79+.11*sin(n),n*1.31,b.variant<6?0xffd997:0xeb9bc4,'blossom')
     }
    }
   }
  }
 }
 for(let t of villages){
  if(abs(t.x-cx)>48||abs(t.z-cz)>48)continue
  let grove=t.plan.trees
  for(let [i,[u,v,girth]] of grove.entries()){
   let x=t.x+u,z=t.z+v
   if(owned(x,z)){
    let size=girth
    let y=foundation(x,z,.22,.22)
    for(let [j,b] of catalog.woods[i%3].entries())add(b,x,y-.14,z,size,size*1.43,i*2.4,j===1?0xa8be81:0xb6a68e,'wood')
   }
   // The shade tree on the square has a bench around it instead of brush.
   if(i)for(let j=0;j<12;j++)plant(x+1.31*cos(j*2.4),z+1.37*sin(j*2.4),j+i,.49+.311*cos(i+j))
  }
  // Beds along the back and side walls, and along the fences.
  for(let s of t.plan.sites){
   if(['field','tower','granary','kiln'].includes(s.type))continue
   for(let j=0;j<14;j++){
    let side=j%3,k=(j*.618)%1-.5,u=side?(side===1?1:-1)*(s.w/2+.62):k*s.w,v=side?k*s.d*.9:-s.d/2-.62
    let x=s.x+u*s.c+v*s.s,z=s.z-u*s.s+v*s.c
    if(!townBusy(t,x,z,.2)&&townRoad(t,x,z)>.8)plant(x,z,j+s.w*9|0,.4+.3*((j*.37)%1))
   }
  }
  for(let [n,line] of t.plan.fences.entries())for(let i=1;i<line.length;i++){
   let [a,b]=line[i-1],[c,d]=line[i],len=hypot(c-a,d-b)
   for(let k=.6;k<len;k+=1.15){
    let x=t.x+a+(c-a)*k/len+.3*sin(k*9),z=t.z+b+(d-b)*k/len+.3*cos(k*7)
    if(!townBusy(t,x,z,.2)&&townRoad(t,x,z)>.8)plant(x,z,Math.round(k*3)+n,.34+.22*((k*2.7)%1))
   }
  }
 }
}

// What grows on one square of the island. Trees come from the fixed list in
// isleWoods.js; the rest is worked out here from the ground cover.
function isleGrowth(tile,add,catalog,i,j){
 const {cx,cz}=tile
 for(const t of IsleWoods.cell(i,j)){
  const k=IsleWoods.kinds[t.n],y=foundation(t.x,t.z,t.s*.145,t.s*.145)-.2,shade=t.shade
  for(const [n,b] of k.set.entries())add(b,t.x,y,t.z,t.s,t.h,t.a,color(k.tints[n]??0xa7a58b).multiplyScalar(shade*(n?1+.1*t.warm:1)),'wood')
 }
 const at=()=>[cx+rand(-13,13),cz+rand(-13,13)]
 for(let k=0;k<330;k++){
  const [x,z]=at(),rock=k<16,y=ground(x,z)
  if(y<.75||Isle.roadGap(x,z)<(rock?1.6:.7)||lotRoad(x,z)<.994||reserved(x,z,.3))continue
  const wild=Isle.trees(x,z),sand=Isle.sand(x,z),stone=Isle.stone(x,z)
  if(rock){
   if(rnd()>.25+stone)continue
   const s=rand(.26,.9)*(1+1.5*stone*rnd())
   add(choose(catalog.rocks),x,skinY(x,z)-.12*s,z,s,s*rand(.5,.8),rnd()*TAU,Isle.red(x,z)>.2?0xd8936a:sand>.4?0xd9cdb2:0xbdb69f,'stone')
   if(s>.55){const o={x,z,r:s*.79,bottom:y-.4,top:y+s*.6};solids.push(o);tile.barriers.push(o)}
   continue
  }
  if(rnd()>(.16+1.05*wild)*(1-.9*sand)*(1-.85*stone))continue
  const s=rand(.43,1.36)*(.8+.4*wild)
  add(choose(catalog.plants),x,skinY(x,z)-.055,z,s,s,rnd()*TAU,choose([0xadc98a,0xa0bb79,0x8a9a52,0xc0cf86]),'plant')
 }
 for(let k=0,most=3300+Math.round(1700*Isle.meadow(cx,cz));k<most;k++){
  const [x,z]=at(),y=ground(x,z)
  if(y<.9||rnd()<Isle.sand(x,z)*1.7-.1||rnd()<Isle.stone(x,z)*1.1||Isle.roadGap(x,z)<.35||lotRoad(x,z)<.54||reserved(x,z))continue
  const s=rand(.42,1.35)*(1.08+.42*sin(x*.31+z*.4))*(1+.35*Isle.meadow(x,z))
  add(catalog.grass,x,skinY(x,z)-.04,z,s,s,rnd()*TAU,0xffffff,'grass')
 }
 const cliffs=Math.round(5*Isle.stone(cx,cz))
 for(let k=0;k<cliffs+2;k++){
  const [x,z]=at(),y=ground(x,z),stone=Isle.stone(x,z)
  if(y<-.4||stone<.35&&!(y<1.2&&rnd()<.25)||Isle.roadGap(x,z)<3.4||reserved(x,z,2.4))continue
  const s=rand(1.1,2.7),h=s*rand(.55,1.05);add(choose(catalog.formations),x,y-h*.35,z,s,h,rnd()*TAU,Isle.red(x,z)>.2?0xe0a07a:0xbbb092,'landmark',s*rand(.75,1.1))
  const o={x,z,r:s*.86,bottom:y-h,top:y+h*.55};solids.push(o);tile.barriers.push(o)
 }
 lotGardens(tile,add,catalog)
}
