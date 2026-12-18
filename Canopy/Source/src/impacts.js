// A sliding mask deforms and shades the terrain itself. Persist the marks
// in world space, including after a region has streamed out and back in.
const patchAt=new T.Vector2(),scuffMap=canvasTex(1024,1024,()=>{}),dents=[],chips=[]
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
 while(chips.length&&elapsed-chips[0].userData.birth>=42){
  const m=chips.shift();m.removeFromParent();m.material.dispose()
 }
 for(let o of chips){
  let age=elapsed-o.userData.birth
  if(age<=30)break
  o.material.opacity=1-smooth((age-30)/12)
 }
 if(dents.length&&elapsed>=repaintAt&&elapsed-dents[0].made>=30){
  while(dents.length&&elapsed-dents[0].made>=42)dents.shift()
  repaintAt=elapsed+.25;paintSoil()
 }
let {x,z}=camera.position
if(abs(x-patchAt.x)>9||abs(z-patchAt.y)>9){
patchAt.set(x,z);if(dents.length)paintSoil()}}
const markMaterial={}
function impactTexture(kind){
if(markMaterial[kind])return markMaterial[kind]
let map=canvasTex(128,128,c=>{
let edge=kind==='wood'?'#b99b66':kind==='metal'?'#a8a8a1':'#9c9280'
for(let n=0;n<32;n++){
let a=rnd()*TAU
c.strokeStyle=n%2?'#362a20ba':edge;c.lineWidth=rand(.68,4.63)
let r=rand(29,58)
c.beginPath();c.moveTo(64,64);c.lineTo(64+cos(a)*r,64+sin(a)*r);c.stroke()}
let grad=c.createRadialGradient(63,62,3,64,64,34)
grad.addColorStop(0,'#080605');grad.addColorStop(.52,'#130e0a');grad.addColorStop(.7,'#332c23');grad.addColorStop(.8,edge);grad.addColorStop(1,'#332a1c00')
c.fillStyle=grad;c.fillRect(0,0,128,128)})
return markMaterial[kind]=std(0xffffff,{map,roughness:.86,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})}
const stampPlane=new T.PlaneGeometry(1,1)
function surfaceShot(from,dir,limit){
let end=limit
for(let t=.09;t<limit;t+=.139){
let x=from.x+t*dir.x,z=from.z+t*dir.z,y=from.y+t*dir.y
if(y<max(0,skinY(x,z))&&!LodgeLand.hollow(x,y,z)){
let low=max(0,t-.139),high=t
for(let n=0;n<8;n++){
let m=(low+high)*.5,X=from.x+dir.x*m,Z=from.z+dir.z*m
if(from.y+dir.y*m<max(0,skinY(X,Z))&&!LodgeLand.hollow(X,from.y+dir.y*m,Z))high=m;else low=m}
end=high;break}}
let ray=new T.Raycaster(from,dir,.015,end+.055),objects=structures.filter(o=>o.visible&&(!o.userData.extent||ray.ray.intersectsBox(o.userData.extent)))
for(let t of regions.values())for(let m of t.root.children)if(m.visible&&['stone','wood'].includes(m.userData.kind))objects.push(m)
// Reduce the remaining distance as we go.
let h=null
for(let o of objects){
let hits=ray.intersectObject(o,false)
if(hits.length&&hits[0].distance<ray.far){h=hits[0];ray.far=h.distance}}
if(h&&h.distance<end+.045){
let matrix=h.object.matrixWorld.clone()
if(h.instanceId!==undefined){let instance=new T.Matrix4();h.object.getMatrixAt(h.instanceId,instance);matrix.multiply(instance)}
let n=h.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(matrix))
if(n.dot(dir)>0)n.negate()
return {distance:h.distance,n,kind:h.object.userData.kind}}
return {distance:end,kind:from.y+dir.y*end<.001?'water':'earth',n:upAxis}}
function leaveMark(contact,point){
if(contact.kind==='water'){splash(point.x,point.z,1.28);return}
if(contact.kind==='earth'){
let p={made:elapsed,x:point.x,z:point.z,r:rand(4.2,6.53)}
dents.push(p)
if(dents.length>192){dents.shift();paintSoil()}else soilStamp(p)}
else{
let o=mesh(scene,stampPlane,impactTexture(contact.kind).clone());o.userData.birth=elapsed
o.position.copy(point).addScaledVector(contact.n,.003)
o.quaternion.setFromUnitVectors(new V(0,0,1),contact.n)
o.rotateZ(rnd()*TAU);o.scale.setScalar(rand(.109,.156))
o.renderOrder=3;chips.push(o)
if(chips.length>135){const old=chips.shift();old.removeFromParent();old.material.dispose()}}
particles(point,false,8)
if(contact.kind==='wood')noise(1470,.15,.112)
else if(contact.kind!=='earth')tone(1570,720,.054,.113)
else noise(241,.132,.12)
for(let b of blood.slice(-8)){
b.vel.multiplyScalar(.64).addScaledVector(contact.n,rand(.62,1.83))
if(contact.kind==='wood'){b.obj.material=impactWood;b.obj.scale.x*=4.8;b.obj.rotation.z=rand(-1,1)}
else if(contact.kind!=='earth'&&b.life<.61){b.obj.material=impactLight;b.life*=.32;b.obj.scale.y*=3.3}
else b.obj.scale.x*=1.7}}
function wipeMarks(){
for(let m of chips){scene.remove(m);m.material.dispose()}
repaintAt=0
dents.length=chips.length=0;paintSoil()}


const impactWood=std(0x946337),impactLight=flat(0xffde8a)
