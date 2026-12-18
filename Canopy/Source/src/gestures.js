// Convert the pose samples to palm-relative directions. Keep the suit's hand
// proportions, binding, UVs and vertex weights. Bake four blend shapes at load.
let pickupTime=0,leftPalm,rightCuff
const leftSleeve=group(overlay)
function palmFrame(wrist,index,middle,pinky){
let z=pinky.clone().sub(index).normalize(),x=middle.clone().sub(wrist).cross(z).normalize()
return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z))}
function articulatedHand(){
let suit=S.clone(armSource);suit.quaternion.identity();suit.updateMatrixWorld(true)
let o=suit.getObjectByName('Object_115'),bones=o.skeleton.bones
let joint=n=>bones.find(b=>b.name==='mixamorigLeftHand'+n)
let pos=n=>joint(n).getWorldPosition(new V())
let origin=pos(''),basis=palmFrame(origin,pos('Index1'),pos('Middle1'),pos('Pinky1')),inv=basis.clone().invert()
let scale=.078/pos('Index1').distanceTo(pos('Pinky1'))
let geo=o.geometry.clone(),index=geo.index.array,keep=[]
for(let i=0;i<index.length;i+=3)if(geo.attributes.position.getX(index[i])>0)keep.push(index[i],index[i+1],index[i+2])
geo.setIndex(keep)
let fingerIDs=new Uint8Array(geo.attributes.position.count)
for(let vertex of new Set(keep)){
 let name=bones[geo.attributes.skinIndex.getX(vertex)]?.name||''
 fingerIDs[vertex]=1+['Thumb','Index','Middle','Ring','Pinky'].findIndex(f=>name.includes(f))
}
geo.userData.fingerIDs=fingerIDs
geo.deleteAttribute('skinWeight');geo.deleteAttribute('skinIndex')
let bind=bones.map(b=>b.quaternion.clone())
function pose(data){
bones.forEach((b,i)=>b.quaternion.copy(bind[i]));suit.updateMatrixWorld(true)
let p=n=>new V(...data[n])
let basisIn=palmFrame(p('Wrist'),p('IndexKnuckle'),p('MiddleKnuckle'),p('PinkyKnuckle')).invert()
let rot=basis.clone().multiply(basisIn)
for(let finger of ['Thumb','Index','Middle','Ring','Pinky']){
let names=finger==='Thumb'?['ThumbMetacarpalJoint','ThumbProximalJoint','ThumbDistalJoint','ThumbTip']:['Knuckle','MiddleJoint','DistalJoint','Tip'].map(n=>finger+n)
for(let i=1;i<=3;i++){
let b=joint(finger+i),next=joint(finger+(i+1))
if(!b||!next)continue
let dir=p(names[i]).sub(p(names[i-1])).applyQuaternion(rot)
aimLimb(b,next,dir)}}
let buf=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
for(let i=0;i<buf.count;i++){
let v=o.getVertexPosition(i,new V()).sub(origin).applyQuaternion(inv).multiplyScalar(scale)
buf.setXYZ(i,v.x,v.y,v.z)}
geo.setAttribute('position',buf);geo.deleteAttribute('normal');geo.computeVertexNormals()
return [buf,geo.attributes.normal.clone()]}
let shapes=[POSES.Grab,POSES.Open,POSES.Pinch,POSES.Flat].map(pose)
geo.setAttribute('position',shapes[0][0]);geo.setAttribute('normal',shapes[0][1])
for(let [i,k] of ['position','normal'].entries())geo.morphAttributes[k]=shapes.slice(1).map(pair=>pair[i])
let mat=o.material.clone();mat.color.setRGB(.59,.65,.57);mat.side=T.DoubleSide;mat.bumpMap=fabric;mat.bumpScale=.00026
styleGlove(mat,geo);prepareDigitChannels(geo)
leftPalm=mesh(freeHand,geo,mat);leftPalm.frustumCulled=false
// Keep a stable attachment socket for item grips. The elastic gusset is sewn into the mesh.
group(freeHand).name='Glove | wrist socket'
fitHandPanels(freeHand)
sleeve(leftSleeve,new V(-.001,-.4,0),new V(0,0,0))}
function tether(g,wrist,elbow){
let arm=wrist.clone().sub(elbow)
g.position.copy(wrist)
g.quaternion.setFromUnitVectors(upAxis,arm.clone().normalize())
g.scale.set(.79,arm.length()/.4,.79)}
function gesture(dt){
let age=meleeFX?.age||0, back=withdrawal(meleeFX)
let extend=smooth((age-.055)/.175)*(1-smooth(back/.32))
let grip=blade.userData.flex.morphTargetInfluences
grip[0]=mix(grip[0],clamp(.14+.045*sin(now*2.2)+extend+.3*runWeight+.19*inspectWeight),1-Math.exp(-21*dt))
let pose=inspectWeight,grab=sin(PI*clamp(pickupTime/.52))
let speed=clamp(player.vel.length()*.27),stride=sin(walk-.2)*speed,low=clamp((-pitch-.72)*1.19)
let breath=sin(now*2.2)*.003
let dip=sin(PI*clamp(swap/.34))*.24+.109*low
let turn=clamp(swayX*6,-.68,.68)
freeHand.scale.setScalar(.79)
blade.scale.setScalar(.80)
freeHand.position.set(-.27-.049*extend+.074*pose+.156*grab-.022*stride+.04*turn,
-.282+breath+.011*speed*cos(walk*2+.38)+.063*extend+.035*pose+.076*grab-dip,
-.453-.029*stride-.07*extend-.024*pose-.164*grab)
freeHand.quaternion.setFromEuler(new T.Euler(0,PI,0))
freeHand.rotateX(1.28-.18*extend+.21*grab+.08*stride)
freeHand.rotateZ(1.06+.14*turn-.17*extend+.26*pose)
freeHand.rotateY(-.24+.09*sin(now*1.7)+.12*stride+.12*extend)
let weights=[.45+.065*sin(now*1.51)+.18*extend,.047+.32*pose+.84*grab,.058+.025*sin(now*2)]
let sum=max(1.03,weights.reduce((a,b)=>a+b))
for(let j=0;j<3;j++)leftPalm.morphTargetInfluences[j]=mix(leftPalm.morphTargetInfluences[j],weights[j]/sum*(1-.46*runWeight),1-Math.exp(-16*dt))
blade.position.x+=.014*stride+.02*turn+.074*grab
blade.position.y+=.009*stride-.082*grab
blade.position.z+=.019*stride
blade.rotation.x+=.055*stride+.017*cos(now*2.61)+swayY*.35
blade.rotation.z+=.058*stride-.021*sin(now*2.15)
}

// Sample just the three vertices under the costume contact, even during a pose blend.
// The same barycentric coordinates give us the position in the undeformed fabric.
function garmentPatch(a,point,aim){
a.root.updateMatrixWorld(true)
let center=a.chest.getWorldPosition(new V())
let bias=point.clone().sub(center)
bias.y=clamp(bias.y*.16,-.058,.036)
let lateral=new V(1,0,0).applyQuaternion(camera.quaternion)
center.addScaledVector(lateral,clamp(bias.dot(lateral)*.32,-.067,.067))
center.y+=bias.y-.024
if(aim){center.addScaledVector(lateral,aim[0]);center.y+=aim[1]}
let origin=camera.position.clone()
origin.y=center.y+clamp((origin.y-center.y)*.62,-.21,.24)
let meshes=a.webbing?[a.webbing]:[]
let ray=new T.Raycaster(origin,center.clone().sub(origin).normalize())
let hits=ray.intersectObjects(meshes,false)
let panel=h=>h.object.userData.slots?.[h.face.materialIndex]
let hit=hits.find(h=>['Object_105','Object_103'].includes(panel(h)))||hits.find(h=>panel(h)==='Object_107')||a.villager&&hits[0]
if(!hit)return {bone:a.chest,offset:a.chest.worldToLocal(center)}
let {object:mesh,face,barycoord}=hit
let ids=[face.a,face.b,face.c],weights=barycoord.toArray()
let rest=new V(),v=new V()
ids.forEach((id,i)=>rest.addScaledVector(v.fromBufferAttribute(mesh.geometry.attributes.position,id),weights[i]))
return {mesh,ids,weights,rest}}
function garmentPoint(patch){
if(patch.bone)return patch.bone.localToWorld(patch.offset.clone())
let {mesh,ids,weights}=patch
mesh.parent.updateWorldMatrix(true,true)
let p=new V(),v=new V()
for(let i=0;i<3;i++)p.addScaledVector(mesh.getVertexPosition(ids[i],v),weights[i])
return p.applyMatrix4(mesh.matrixWorld)}

// Keep the separate view-model FOV, but transform the scene depth into the
// same space as the hands. This lets the actual uniform occlude the model.
let poseDepth=0
function lockContact(){
let fx=meleeFX
poseDepth=0
if(!fx?.contact)return
let back=withdrawal(fx)
if(fx.held){
camera.updateMatrixWorld(true)
let point=garmentPoint(fx.patch).applyMatrix4(camera.matrixWorldInverse)
let distance=-point.z
// A bad point must never reach the projection: it would blank the whole body.
if(!(distance>=.05)||!Number.isFinite(point.x+point.y))return
let lens=Math.tan(handCam.fov*PI/360)/Math.tan(camera.fov*PI/360)
let depth=clamp(.552+.2*(distance-.72),.499,.692)
poseDepth=depth/distance
point.multiplyScalar(poseDepth)
point.x*=lens;point.y*=lens
let contact=new V(0,.004,-.358+.269*bladeCover.value).multiplyScalar(blade.scale.x).applyQuaternion(blade.quaternion)
let target=point.sub(contact)
let blend=fx.lock??smooth((fx.age-(fx.lockAt??.17))/.079)
blade.position.lerp(target,blend)
fx.lastPosition=blade.position.clone()
fx.lastRotation=blade.quaternion.clone()
}else if(fx.lastPosition){
let carry=1-smooth((back-fx.detachTime)/.125)
blade.position.lerp(fx.lastPosition,carry)
blade.quaternion.slerp(fx.lastRotation,carry)
}}
