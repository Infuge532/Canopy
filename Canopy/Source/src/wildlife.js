// The CharacterCore drives gameplay timing. These adapters bind the existing
// art hierarchies to that state and to one shared physical fall solver. No
// transient solver object belongs in a network packet or a saved loadout.
const fieldRig={
 attach(a,profile,root=a.root){
  this.release(a)
  a.behavior=CharacterCore.attach(a,profile,root)
  a.travelSpeed=0
 },
 step(a,dt){
  let state=CharacterCore.step(a,dt)
  if(state)a.behavior=state
  return a.behavior
 },
 pace(a,target,dt){
  const s=a.behavior
  if(s?.zone==='leg')target*=1-.41*s.force
  a.travelSpeed=mix(a.travelSpeed,target,1-Math.exp(-dt*(target>a.travelSpeed?13:20)))
  return a.travelSpeed
 },
 turn(a,heading,dt,rate,maxSpeed=9){
  let delta=heading-a.root.rotation.y
  let err=Math.atan2(sin(delta),cos(delta))
  a.root.rotation.y+=clamp(err*(1-Math.exp(-dt*rate)),-dt*maxSpeed,dt*maxSpeed)
  return err
 },
 terrain(a,dt,groundAt,half,width,tilt,bankAngle,height,centerWeight){
  let o=a.root,p=o.position,x=sin(o.rotation.y),z=cos(o.rotation.y)
  let front=groundAt(p.x+half*x,p.z+half*z),rear=groundAt(p.x-half*x,p.z-half*z)
  let left=groundAt(p.x+width*z,p.z-width*x),right=groundAt(p.x-width*z,p.z+width*x)
  let k=dt?1-Math.exp(-dt*13):1
  p.y=mix(groundAt(p.x,p.z),(front+rear)/2,centerWeight)+height
  o.rotation.x=mix(o.rotation.x,clamp(Math.atan2(rear-front,2*half),-tilt,tilt),k)
  o.rotation.z=mix(o.rotation.z,clamp(Math.atan2(left-right,2*width),-bankAngle,bankAngle),k)
 },
 // Keep the skin lengths and authored resting pose. Rapier takes full control
 // of the mapped segment orientations during the moving contact interval.
 release(a){
  this.restore(a)
  let f=a.dynamicFall
  if(f?.sim)freeRagdoll(f.sim)
  a.dynamicFall=null
 },
 restore(a){
  let f=a.dynamicFall
  if(!f?.mixed)return
  for(let [key,q] of Object.entries(f.rotation))f.nodes[key].quaternion.copy(q)
  f.nodes[f.anchor].position.copy(f.base)
  f.mixed=false
 },
 begin(a,rig,velocity){
  this.release(a)
  if(typeof createRagdoll!=='function')return
  let {nodes,chains}=rig,points={},rotation={}
  for(let [k,b] of Object.entries(nodes)){
   if(!b)return
   points[k]=b.getWorldPosition(new V())
   rotation[k]=b.quaternion.clone()
  }
  let sim=createRagdoll(points,chains,velocity)
  if(!sim)return
  let anchor=chains[0][0]
  a.dynamicFall={nodes,chains,points,rotation,sim,anchor,base:nodes[anchor].position.clone(),time:0,mixed:false}
 },
 solve(a,dt,span){
  let f=a.dynamicFall
  if(!f)return
  if(f.mixed)this.restore(a)
  f.time+=dt
  if(f.time>=span||!simulateRagdoll(f.sim,dt)){this.release(a);return}
  let gain=smooth(f.time/min(.24,span*.36))*(1-smooth((f.time/span-.66)/.34))
  const {nodes,chains,points,rotation,anchor}=f
  const base=nodes[anchor]
  f.base.copy(base.position);f.mixed=true
  for(let [key,q] of Object.entries(rotation))q.copy(nodes[key].quaternion)
  let delta=points[anchor].clone().sub(base.getWorldPosition(new V()))
  if(delta.lengthSq()>1.6){this.release(a);return}
  // The animated parent keeps its terrain root. Retain small dynamic
  // translation for visible interaction without disturbing co-op anchors.
  let goal=base.getWorldPosition(new V()).add(delta.clampLength(0,.16))
  base.position.lerp(base.parent.worldToLocal(goal),gain)
  let worldQ=new T.Quaternion(),swing=new T.Quaternion(),v=new V(),w=new V(),p=new V()
  for(let [from,to] of chains){
   let bone=nodes[from]
   bone.getWorldPosition(p)
   nodes[to].getWorldPosition(v).sub(p)
   w.subVectors(points[to],points[from])
   if(w.lengthSq()<.00001||v.lengthSq()<.00001)continue
   bone.parent.getWorldQuaternion(worldQ).invert()
   v.normalize().applyQuaternion(worldQ);w.normalize().applyQuaternion(worldQ)
   swing.setFromUnitVectors(v,w)
   const angle=2*Math.acos(clamp(abs(swing.w)))
   // Limit corrections at the large torso joint; gameplay stays on the
   // network-authoritative path and shoulder bones cannot wind up inverted.
   swing.multiply(rotation[from])
   bone.quaternion.slerp(swing,gain*min(1,(from===anchor?.42:1.23)/max(.001,angle)))
  }
 }
}
function foxSegments(a){
 let nodes={body:a.bones[0],head:a.bones[1],tail:a.bones[2],tip:a.bones[3]}
 let chains=[['body','head',.108,2.1],['tail','tip',.032,.16,'body']]
 for(let i=0;i<4;i++){
  let j=4+i*3,k='leg'+i,l='knee'+i,w='paw'+i
  nodes[k]=a.bones[j];nodes[l]=a.bones[j+1];nodes[w]=a.bones[j+2]
  chains.push([k,l,.035,.37,'body'],[l,w,.026,.17,k,true])
 }
 return {nodes,chains}
}

// Keep each animal's renderable body in one indexed skin. Missing UVs or
// vertex colors on a material layer receive neutral defaults. Inputs remain
// unchanged and the final attribute buffers are shared across instances.
function combineWildSkin(layers){
 let mesh=new T.BufferGeometry(),n=0,count=0
 for(let g of layers){n+=g.attributes.position.count;count+=g.index?.count??g.attributes.position.count}
 let index=new (n>65535?Uint32Array:Uint16Array)(count),first=0,base=0
 let widths={position:3,normal:3,uv:2,color:3,skinIndex:4,skinWeight:4}
 for(let [k,w] of Object.entries(widths)){
  let data=k==='skinIndex'?new Uint16Array(n*w):new Float32Array(n*w)
  if(k==='color')data.fill(1)
  mesh.setAttribute(k,new T.BufferAttribute(data,w))
 }
 for(let [material,g] of layers.entries()){
  let size=g.attributes.position.count,length=g.index?.count??size
  for(let [name,width] of Object.entries(widths)){
   let attr=g.attributes[name],output=mesh.attributes[name].array
   if(!attr)continue
   if(!attr.isInterleavedBufferAttribute&&!attr.normalized&&attr.itemSize===width)output.set(attr.array,base*width)
   else for(let i=0;i<size;i++)for(let j=0;j<width;j++)output[(base+i)*width+j]=attr.getComponent(i,j)
  }
  for(let i=0;i<length;i++)index[first+i]=base+(g.index?g.index.getX(i):i)
  mesh.addGroup(first,length,material);first+=length;base+=size
 }
 mesh.setIndex(new T.BufferAttribute(index,1))
 mesh.computeBoundingBox();mesh.computeBoundingSphere()
 return mesh
}
function unifyBearSkin(model){
 if(model.userData.joined)return
 let layers=[]
 model.traverse(m=>{if(m.isSkinnedMesh)layers.push(m)})
 let handle=layers.find(m=>m.name==='BearHide')
 if(!handle)throw Error('Missing bear hide')
 for(let o of layers){
  if(o.parent!==handle.parent||o.skeleton.bones.some((bone,i)=>bone!==handle.skeleton.bones[i]))
   throw Error('Bear layers must use a shared bind rig')
 }
 handle.userData.coatIndex=layers.findIndex(m=>m.name==='BearCoat')
 handle.geometry=combineWildSkin(layers.map(m=>m.geometry))
 handle.material=layers.map(m=>m.material)
 for(let o of layers)if(o!==handle)o.removeFromParent()
 model.userData.joined=true
}
// Articulate the static fox in its original metre-space mesh. Bind all four paws,
// lower legs, head and brush independently, sharing one skin across instances.
const foxes=[]
function spawnWildlife(asset){
let source=asset.scene.children[0],g=source.geometry.clone(),p=g.attributes.position
let joints=[[0,0,0],[0,.22,.36],[0,.03,-.45],[0,-.31,-.67]]
for(let z of [.356,-.349])for(let x of [-.117,.117])joints.push([x,.01,z],[x,-.388,z+(z>0?-.013:-.063)],[x,-.657,z])
let ids=[],weights=[]
for(let i=0;i<p.count;i++){
let x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=0,v=0,idx=0
if(z<-.49&&y>-.55){
idx=2;w=smooth((-z-.48)/.149);v=smooth((-z-.63)/.18)
}else if(y<.01){
idx=4+(x>0?3:0)+(z<0?6:0)
w=smooth((-.005-y)/.26)*smooth((abs(z)-.083)/.114)
v=smooth((-.262-y)/.236)
}else{
idx=1;w=smooth((z+y*.57-.398)/.253)}
let h=idx>=4?smooth((-.565-y)/.14):0
ids.push(0,idx,idx+1,idx+2);weights.push(1-w,w*(1-v),w*v*(1-h),w*v*h)}
g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
let m=source.material.clone();m.roughness=.91;m.metalness=0
let coat=brush(g,m),fullCoat=combineWildSkin([g,coat[0]])
for(let i=0;i<3;i++){
let fur=coat[1].clone()
fur.onBeforeCompile=coat[1].onBeforeCompile
let root=group(scene),body=new T.SkinnedMesh(fullCoat,[m,fur]),bones=[]
let size=[.54,.49,.51][i]
root.add(body);body.receiveShadow=true;body.frustumCulled=true;body.boundingSphere=new T.Sphere(new V(),1.34)
for(let [j,xyz] of joints.entries()){
let b=new T.Bone(),parent=j===0?-1:j===3||j>=4&&(j-4)%3!==0?j-1:0
b.position.fromArray(xyz)
if(parent>=0){bones[parent].add(b);b.position.sub(new V(...joints[parent]))}else body.add(b)
bones.push(b)}
root.updateMatrixWorld(true);body.bind(new T.Skeleton(bones));body.scale.setScalar(size)
let shadow=mesh(root,new T.PlaneGeometry(.63,1.29).rotateX(-PI/2),flat(0x080d04,{map:glow,transparent:true,opacity:.76,depthWrite:false}),0,.057,0)
foxes.push({root,body,bones,size,fur,shadow,i})}
resetFoxes()}
function resetFoxes(){
for(let f of foxes){
let [x,z]=[[-6.88,12.22],[8.9,-6],[-9.9,-9]][f.i]
Object.assign(f,{alive:true,speed:0,block:0,phase:0,age:0,wait:1.61+f.i,heading:-1.16+f.i*2})
f.root.position.set(x,stairY(x,z)+.016,z);f.root.rotation.set(0,f.heading,0,'YXZ')
f.body.rotation.set(0,0,0);f.body.position.set(0,.75*f.size,0)
fieldRig.attach(f,'fox')
for(let b of f.bones)b.rotation.set(0,0,0)}}
function updateFoxes(dt){
for(let f of foxes){
let {root,body,bones:b,size}=f,p=root.position,t=elapsed+f.i*5
f.fur.visible=p.distanceToSquared(camera.position)<(f.behavior.profile.stats.near*(ultra?.5:.272))**2
if(!f.alive){
 fieldRig.restore(f)
 if(!f.root.visible||f.cargo?.owner||carrySettling.has(f.cargo)){fieldRig.release(f);continue}
 foldFox(f,dt);fieldRig.solve(f,dt,.515);continue
}
let behavior=fieldRig.step(f,dt)
let dx=p.x-player.root.position.x,dz=p.z-player.root.position.z,dist=hypot(dx,dz)
f.wait-=dt;f.block=max(0,(f.block||0)-dt)
let flee=dist<3.05||dist<12&&(shoot||behavior?.suppression>.32)
if(flee&&!f.block||f.wait<=0){
f.heading=flee?Math.atan2(dx,dz):hypot(p.x,p.z)>22&&!onIsle(p.x)?Math.atan2(-p.x,-p.z):rand(-PI,PI)
f.speed=flee?3.45:rnd()<.31?0:rand(.85,1.85);f.wait=rand(1.25,3.3)}
let turn=fieldRig.turn(f,f.heading,dt,8.5,8.6)
let pace=fieldRig.pace(f,f.speed*(1-.69*smooth((abs(turn)-.56)/1.78)),dt)
let vx=sin(root.rotation.y),vz=cos(root.rotation.y)
let x=p.x+dt*vx*pace,z=p.z+dt*vz*pace,y=stairY(x,z)
if(abs(y-p.y)>.21||bank(x,z)<.24||reserved(x,z,.18)||solids.some(o=>o.top>y+.1&&o.bottom<y+.58&&hypot(x-o.x,z-o.z)<o.r+.18)){
f.heading+=PI*.78;pace=f.travelSpeed=f.speed=0;f.wait=.42;f.block=.63
}else p.set(x,y+.016,z)
fieldRig.terrain(f,dt,stairY,.21,.078,.48,.22,.016,.34)
f.phase=behavior.phase
let u=f.phase,a=min(1,pace),s=sin(t*2.06)
body.position.y=size*(.743+a*.047*abs(sin(u))+.006*s)
b[1].rotation.set(-.087+.094*sin(t*1.4),s*(a?.088:.52),.073*sin(t))
b[2].rotation.set(.29*a,.19*s,0);b[3].rotation.set(.36*a,.27*sin(t*2-.9),0)
for(let k=0;k<4;k++){
let j=4+3*k,q=u+(k===1||k===2?PI:0),lift=max(0,sin(q)),bend=k<2?1:-1
b[j].rotation.x=(.5*cos(q)-bend*lift*.44)*a
b[j+1].rotation.x=bend*lift*.98*a
b[j+2].rotation.x=-.68*(b[j].rotation.x+b[j+1].rotation.x)}}}
function hitFox(f,point){
CharacterCore.impact(f,'torso',100)
fieldRig.begin(f,foxSegments(f),new V(sin(f.root.rotation.y),0,cos(f.root.rotation.y)).multiplyScalar(f.travelSpeed*.52))
f.alive=false;f.side=rnd()<.5?1:-1
particles(point,true,6);hit=.17;$('mark').style.color='#f3c08d'
f.age=0;f.landed=false;f.startHead=f.bones[1].rotation.x;f.tail=f.bones[2].rotation.y
f.pose=[4,7,10,13].map(i=>f.bones[i].rotation.x)
f.knees=[5,8,11,14].map(i=>f.bones[i].rotation.x)}

function avianSegments(a){
 let nodes={},chains=[['Body','Gaze',.048,.31],['WingL','TipL',.022,.081,'Body'],['WingR','TipR',.022,.081,'Body']]
 for(let [a0,b] of chains)for(let key of [a0,b])nodes[key]=a.bird.getObjectByName(key)
 return {nodes,chains}
}
