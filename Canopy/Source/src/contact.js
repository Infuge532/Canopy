// A 26 m terrain chunk has 88 intervals. Use the same triangular interpolation
// for dressing, footprints, the map and physics as the visible ground mesh.
const gridRate=88/26
let reliefMaps=[],valleyGrid
function sampleRelief(tex){
let c=document.createElement('canvas'),w=c.width=tex.image.width,h=c.height=tex.image.height
let ctx=c.getContext('2d')
ctx.drawImage(tex.image,0,0)
let pixels=ctx.getImageData(0,0,w,h).data
return (x,z,k)=>{
let u=(x+52)/104*k,v=(z+52)/104*k
let col=Math.floor((u-Math.floor(u))*w),row=Math.floor((v-Math.floor(v))*h)
return pixels[(row*w+col)*4]/255}}
function altitude(x,z,y,coverage,rough=1){
let detail=mix(reliefMaps[0](x,z,38),reliefMaps[1](x,z,46),coverage)
let relief=.026*sin(x*5.7-z*3.7)*cos(z*4.3+x)*smooth(bank(x,z)+.55)+clamp((detail-.47)*.125,-.036,.034)
if(abs(z)<15&&abs(x)>20&&abs(x)<31){
 let d=abs(x-cutX(ditches[x>0?1:0],z))
 relief*=max(smooth((d-1.73)/.65),smooth(abs(z)-14))
}
return y+relief*rough}
function skinY(x,z){
if(!valleyGrid)return ground(x,z)
let grid=valleyGrid,u=(x+52)*gridRate,v=(z+52)*gridRate,n=352
if(u<0||v<0||u>=352||v>=352){
let i=Math.floor(x/26),j=Math.floor(z/26)
grid=regions.get(i+','+j)?.ground?.attributes.position
if(!grid)return ground(x,z)
n=88;u=(x-i*26)*gridRate;v=(z-j*26)*gridRate}
let i=Math.floor(u),j=Math.floor(v),k=j*(n+1)+i,s=u-i,t=v-j
let b=grid.getY(k+1),c=grid.getY(k+n+1)
if(s+t<=1)return grid.getY(k)*(1-s-t)+b*s+c*t
return grid.getY(k+n+2)*(s+t-1)+b*(1-t)+c*(1-s)}
function solidY(x,z,feet){
let deck=deckHeight(x,z,feet)
if(deck!==undefined)return deck
if(abs(x-templeX)<1.93&&z<11.4&&z>3.4)return 1.19+.162*Math.ceil((11.4-z)/.5)
if(abs(x-templeX)<1.94&&z>=-1.37&&z<=3.4)return 3.81
return skinY(x,z)}
function slopeAlign(o,x,z){
let dyX=skinY(x+.104,z)-skinY(x-.104,z),dyZ=skinY(x,z+.104)-skinY(x,z-.104)
let normal=new V(-dyX,.208,-dyZ).normalize()
o.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(upAxis,normal))
o.updateMatrix()}
function foundation(x,z,w,d){
let low=skinY(x,z)
for(let s of [-1,1])for(let j of [-1,1])low=min(low,skinY(x+w*s,z+d*j))
return low}
// Find the highest walkable surface directly underneath the item, before
// placing it. Only static support meshes participate, never the pickup itself.
function restSupplies(){
for(let {g} of gear){
let p=g.position,ray=new T.Raycaster(p.clone().addScaledVector(upAxis,.14),new V(0,-1,0),0,.68)
let surfaces=structures.filter(o=>o.parent!==scene&&!o.isInstancedMesh&&o.userData.extent?.containsPoint(new V(p.x,clamp(p.y,o.userData.extent.min.y,o.userData.extent.max.y),p.z)))
let h=ray.intersectObjects(surfaces,false)[0]
let y=h?h.point.y:solidY(p.x,p.z)
let box=new T.Box3()
g.updateMatrixWorld(true)
g.traverse(o=>{if(o.isMesh)box.expandByObject(o,true)})
p.y+=y-box.min.y+.001
g.updateMatrixWorld(true)}}


function ledgeLevel(x,z){
let ray=new T.Raycaster(new V(x,20,z),new V(0,-1,0),0,22),top=skinY(x,z)
for(let b of batches.keys())if(b.surface==='stone'){
let rock=new T.Mesh(b.geo,b.mat)
for(let [mat] of b.list){
if(abs(mat.elements[12]-x)>6||abs(mat.elements[14]-z)>6)continue
rock.matrixWorld.copy(mat)
let hit=ray.intersectObject(rock,false)[0]
if(hit)top=max(top,hit.point.y)}}
return top}
