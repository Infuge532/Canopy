// A sliding mask deforms and shades the terrain itself. Persist the marks
// in world space, including after a region has streamed out and back in.
const patchAt=new T.Vector2(),scuffMap=canvasTex(1024,1024,()=>{}),dents=[]
scuffMap.flipY=false;scuffMap.colorSpace=T.NoColorSpace
scuffMap.minFilter=T.LinearFilter;scuffMap.generateMipmaps=false
scuffMap.wrapS=scuffMap.wrapT=T.ClampToEdgeWrapping
function soilStamp(p){
let c=scuffMap.image.getContext('2d'),x=(p.x-patchAt.x)*32+512,z=(p.z-patchAt.y)*32+512
if(x<10||z<10||x>1014||z>1014)return
c.globalAlpha=1-smooth(((elapsed-p.made)-30)/12)
let r=p.r,grad=c.createRadialGradient(x,z,0,x,z,r)
grad.addColorStop(0,'#ffff00');grad.addColorStop(.24,'#ffff00');grad.addColorStop(.54,'#1ed900')
grad.addColorStop(.64,'#00409b');grad.addColorStop(1,'#00000000')
c.fillStyle=grad;c.beginPath()
for(let i=0;i<18;i++){
let a=i*TAU/18,f=r*(.95+.143*sin(i*23+x))
c.lineTo(x+cos(a)*f,z+sin(a)*f)}
c.closePath();c.fill();c.globalAlpha=1;scuffMap.needsUpdate=true}
function paintSoil(){
scuffMap.image.getContext('2d').clearRect(0,0,1024,1024)
for(let p of dents)soilStamp(p)
scuffMap.needsUpdate=true}
let repaintAt=0
function followSoil(){
 if(dents.length&&elapsed>=repaintAt&&elapsed-dents[0].made>=30){
  while(dents.length&&elapsed-dents[0].made>=42)dents.shift()
  repaintAt=elapsed+.25;paintSoil()
 }
let {x,z}=camera.position
if(abs(x-patchAt.x)>9||abs(z-patchAt.y)>9){
patchAt.set(x,z);if(dents.length)paintSoil()}}
// `only`: look at one object and nothing else, for finding its far side.
const shotEntry=new V()
function surfaceShot(from,dir,limit,only=null){
let end=limit
for(let t=.09;t<limit;t+=.139){
let x=from.x+t*dir.x,z=from.z+t*dir.z,y=from.y+t*dir.y
if(y<max(0,skinY(x,z))&&!LodgeLand.hollow(x,y,z)){
let low=max(0,t-.139),high=t
for(let n=0;n<8;n++){
let m=(low+high)*.5,X=from.x+dir.x*m,Z=from.z+dir.z*m
if(from.y+dir.y*m<max(0,skinY(X,Z))&&!LodgeLand.hollow(X,from.y+dir.y*m,Z))high=m;else low=m}
end=high;break}}
let ray=new T.Raycaster(from,dir,.015,end+.055),objects=[]
if(only)objects.push([only,0])
else{
for(const o of structures){if(!o.visible)continue
const e=o.userData.extent,far=!e||e.containsPoint(from)?0:ray.ray.intersectBox(e,shotEntry)?shotEntry.distanceTo(from):Infinity
if(far<=ray.far)objects.push([o,far])}
for(let t of regions.values())for(let m of t.root.children)if(m.visible&&['stone','wood'].includes(m.userData.kind))objects.push([m,0])
objects.sort((a,b)=>a[1]-b[1])}
// Nearest first, so what lies behind the closest hit is never looked at.
let h=null
for(const [o,far] of objects){
if(far>ray.far)break
let hits=ray.intersectObject(o,false)
// A round goes through glass: panes are looked at on their own (smash.js).
const first=o.userData.soft?hits.find(k=>!Smash.isPane(o,k.faceIndex)):hits[0]
if(first&&first.distance<ray.far){h=first;ray.far=h.distance}}
if(h&&h.distance<end+.045){
let matrix=h.object.matrixWorld.clone()
if(h.instanceId!==undefined){let instance=new T.Matrix4();h.object.getMatrixAt(h.instanceId,instance);matrix.multiply(instance)}
let n=h.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(matrix))
if(n.dot(dir)>0)n.negate()
const part=Smash.find(h.object,h.faceIndex)
return {distance:h.distance,n,object:h.object,kind:h.object.userData.kind,piece:part?.piece||null,cell:part?.cell??-1,up:part?.piece.kind!=='crate',skin:part&&!part.piece.heavy?part.piece.skin:ImpactFX.skinOf(h.object)}}
return {distance:end,skin:'dirt',kind:from.y+dir.y*end<.001?'water':'earth',n:upAxis}}
function leaveMark(contact,point,dir=null,power=1){
if(contact.kind==='water'){splash(point.x,point.z,1.28);return}
if(contact.kind==='earth'){
let p={made:elapsed,x:point.x,z:point.z,r:rand(4.2,6.53)}
dents.push(p)
if(dents.length>192){dents.shift();paintSoil()}else soilStamp(p)
contact={...contact,skin:'dirt'}}
ImpactFX.strike(contact,point,dir,{power})}
function wipeMarks(){
repaintAt=0;dents.length=0;paintSoil();Smash.reset()}
const impactLight=flat(0xffde8a)
