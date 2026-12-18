// 60 Hz baked samples from cast/Threshold.blend. Resolve the suit once.
// Each row contains the local hip position, local joint rotations and the
// director channels (camera XYZ, prop tilt and shift, two door angles).
const performances=DATA.performance,channelStart=3+performances.bones.length*4
function performanceFrame(index,time){
 const f=performances.takes[index].frames
 const t=clamp(time*performances.fps,0,f.length-1),i=Math.floor(t),alpha=t-i
 const one=f[i],two=f[Math.min(i+1,f.length-1)]
 return {one,two,alpha,at:j=>mix(one[j],two[j],alpha),control:j=>mix(one[channelStart+j],two[channelStart+j],alpha)}
}
function sampleSkeleton(a,s,weight=1,upperOnly=false){
 a.performanceBones??=performances.bones.map(n=>a.skin.getObjectByName('mixamorig'+n))
 const {one,two,alpha}=s,r=new T.Quaternion(),q=new T.Quaternion()
 if(!upperOnly)a.hips.position.lerp(new V(s.at(0),s.at(1),s.at(2)),weight)
 for(let i=upperOnly?1:0;i<a.performanceBones.length;i++){
  if(upperOnly&&/Leg|Foot|Toe/.test(performances.bones[i]))continue
  let k=3+i*4
  q.fromArray(one,k).slerp(r.fromArray(two,k),alpha).normalize()
  a.performanceBones[i].quaternion.slerp(q,weight)
 }
}
function fittedGear(a){
 if(a.villager)return // no helmet, vest or pads
 a.root.updateMatrixWorld(true)
 a.helmet.position.copy(a.root.worldToLocal(a.head.getWorldPosition(new V()))).add(new V(0,.143,-.026))
 a.harness.position.copy(a.root.worldToLocal(a.chest.getWorldPosition(new V())))
 followPads(a)
}
function doorPerformance(a,d,method,s){
 a.root.position.set(d.c.x,d.c.h,d.point.z+1)
 a.root.rotation.set(0,0,0)
 a.skin.position.y=0
 sampleSkeleton(a,s)
 fittedGear(a)
 a.shadow.position.set(d.c.x,d.c.h+.021,d.point.z+.96)
 a.shadow.scale.set(.78,1,.67)
 a.prop.visible=method===1;a.tool.visible=method===2
 if(method===1){
  a.prop.position.copy(a.harness.position).add(new V(.092,.127,-.304+s.control(4)))
  a.prop.rotation.set(s.control(3),0,0)
  a.spark.visible=s.control(3)>.107
 }else if(method===2){
  a.tool.position.copy(a.root.worldToLocal(a.hand.getWorldPosition(new V())))
  a.tool.rotation.set(s.control(3),PI,-.12)
 }
}
