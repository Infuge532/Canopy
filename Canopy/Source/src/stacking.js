// Each link is covered by overlapping spheres. Contact solves run at the same
// fixed substep as the joint constraints, with sleeping poses cached in world space.
const bodyRadii={Hips:.191,Neck:.173,HeadTop_End:.119}
const bodySpans=[['Hips','Neck',4],['Neck','HeadTop_End',2]]
for(let side of ['Left','Right']){
 for(let [key,r] of Object.entries({Arm:.11,ForeArm:.082,Hand:.071,UpLeg:.129,Leg:.105,Foot:.105}))bodyRadii[side+key]=r
 for(let [a,b,n] of [['UpLeg','Leg',3],['Leg','Foot',3],['Arm','ForeArm',2],['ForeArm','Hand',2]])bodySpans.push([side+a,side+b,n])
}
function bodyShell(nodes){
 let pts=[]
 for(let [name,r] of Object.entries(bodyRadii))pts.push({p:nodes[name].p,r,a:nodes[name]})
 for(let [a,b,n] of bodySpans)for(let i=1;i<=n;i++){
  let t=i/(n+1)
  pts.push({p:new V(),r:mix(bodyRadii[a],bodyRadii[b],t)+(a==='Hips'?.023:0),a:nodes[a],b:nodes[b],t})
 }
 return refreshShell(pts)
}
function refreshShell(pts){
 for(let s of pts)if(s.b)s.p.lerpVectors(s.a.p,s.b.p,s.t)
 return pts
}
function measuredShell(o){
 let nodes={}
 o.root.updateMatrixWorld(true)
 for(let name in bodyRadii)nodes[name]={p:o.root.getObjectByName('mixamorig'+name).getWorldPosition(new V())}
 return bodyShell(nodes)
}
function stackNeighbors(exclude,hip,f){
 let near=[]
 for(let o of fieldObjects.values()){
  if(o===exclude||o.type!=='body'||o.owner)continue
  let d=carrySettling.get(o)
  if(d){
   if(!d.proxy||f===d.proxy.fall)continue
   let other=d.proxy.fall
   if(other.nodes.Hips.p.distanceToSquared(hip)>7.84||f&&other.time<f.time)continue
   near.push({id:o.id,points:refreshShell(other.shell??=bodyShell(other.nodes))})
  }else{
   if(o.position.distanceToSquared(hip)>16)continue
   near.push({id:o.id,points:o.shell??=measuredShell(o)})
  }
 }
 return near
}
function prepareContacts(a,f){
 f.contacts=stackNeighbors(a.load,f.nodes.Hips.p,f)
 if(!a.load)for(let other of everybody()){
  let g=other.fall
  if(!g||g===f||g.nodes.Hips.p.distanceToSquared(f.nodes.Hips.p)>7.84)continue
  if(g.time<f.time||g.time===f.time&&bodyIndex(other)>bodyIndex(a))continue
  f.contacts.push({points:refreshShell(g.shell??=bodyShell(g.nodes))})
 }
 if(f.contacts.length)f.shell??=bodyShell(f.nodes)
}
// Resolve radial penetration with a small upward bias. Preserve tangential
// movement while damping friction and never feed penetration back into velocity.
function projectContacts(f){
 for(let s of refreshShell(f.shell)){
  let p=s.p
  for(let other of f.contacts)for(let e of other.points){
   let r=s.r+e.r,dx=p.x-e.p.x,dz=p.z-e.p.z,dy=p.y-e.p.y
   if(abs(dx)>=r||abs(dz)>=r||abs(dy)>=r)continue
   let d2=dx*dx+dy*dy+dz*dz
   if(d2>=r*r)continue
   let d=sqrt(d2),push=r-d
   dy=max(.022,dy)
   let l=push/sqrt(dx*dx+dy*dy+dz*dz)
   dx*=l;dz*=l;dy*=l
   if(s.b){
    let t=s.t,w=1/(t*t+(1-t)*(1-t))
    shiftContact(s.a,dx,dz,dy,w*(1-t));shiftContact(s.b,dx,dz,dy,w*t)
    p.lerpVectors(s.a.p,s.b.p,t)
   }else shiftContact(s.a,dx,dz,dy,1)
   f.snapped=f.stackHit=true
  }
 }
}
function shiftContact(n,dx,dz,dy,w){
 let p=n.p,old=n.old
 p.x+=dx*w;p.z+=dz*w;p.y+=dy*w
 old.x=mix(old.x+dx*w,p.x,.32);old.z=mix(old.z+dz*w,p.z,.32)
 old.y=min(p.y,old.y+dy*w)
}
function shellLift(shell,near){
 let lift=-Infinity,support=null
 for(let s of shell)for(let other of near)for(let e of other.points){
  let r=s.r+e.r,dx=s.p.x-e.p.x,dz=s.p.z-e.p.z
  let d2=r*r-dx*dx-dz*dz
  if(d2<=0||e.p.y-s.p.y>r+.018)continue
  let gap=e.p.y+sqrt(d2)-s.p.y
  if(gap>lift){lift=gap;support=other.id}
 }
 return {lift,support}
}
function restOnBodies(o,groundShift,exact=false){
 let shell=measuredShell(o),near=stackNeighbors(o,shell[0].p)
 let {lift,support}=shellLift(shell,near)
 let shift=exact?0:max(groundShift,lift)
 o.support=!!support&&lift>=shift-.036?support:null
 if(shift){
  o.root.position.y+=shift
  for(let point of shell)point.p.y+=shift
  o.root.updateMatrixWorld(true)
 }
 o.shell=shell
}
function raiseRelease(o,lower,orientation){
 let nearby=stackNeighbors(o,lower)
 if(!nearby.length)return
 let root=o.root,q=root.quaternion.clone(),p=root.position.clone()
 root.position.copy(lower);root.quaternion.copy(orientation)
 let shell=measuredShell(o),high=0
 for(let s of shell)for(let other of nearby)for(let e of other.points){
  let r=s.r+e.r,d2=r*r-(s.p.x-e.p.x)**2-(s.p.z-e.p.z)**2
  if(d2>0)high=max(high,e.p.y+sqrt(d2)-s.p.y)
 }
 lower.y+=high?high+.107:0
 root.position.copy(p);root.quaternion.copy(q);root.updateMatrixWorld(true)
}
function wakeStack(base){
 for(let o of fieldObjects.values()){
  if(o.type!=='body'||o.owner||o.support!==base.id||carrySettling.has(o))continue
  o.support=o.shell=null
  let d={age:.33,momentum:new V()}
  releaseJoints(o,d);carrySettling.set(o,d)
  wakeStack(o)
 }
}

// The host transmits the measured local transforms after the pose has slept,
// so clients running at different frame rates share collision surfaces.
function bodyTransforms(root){
 let all=[root,root.children[0]]
 root.traverse(m=>{if(m.isBone)all.push(m)})
 return all
}
function saveBody(o){
 let transforms=[]
 for(let m of bodyTransforms(o.root))transforms.push(...m.position.toArray(),...m.quaternion.toArray(),...m.scale.toArray())
 return {id:o.id,expires:o.expires,settling:carrySettling.has(o),pose:transforms.map(x=>Math.round(x*1e6)/1e6),support:o.support,...(o.cut?{cut:o.cut}:{}),...(o.legend?{legend:o.legend}:{})}
}
function replicateBody(o){
 if(basin?.host&&!o.owner)sendBasin({t:'field',op:'pose',id:o.id,x:o.position.x,z:o.position.z,side:1,at:fieldTime(),record:saveBody(o)})
}
function restoreBody(data){
 if(!data||typeof data.id!=='string'||!/^body\d+\/\d+$/.test(data.id)||!Number.isFinite(data.expires))return
 let {id,expires,pose}=data,a=bodyActor(+id.slice(4,id.indexOf('/')))
 let o=fieldObjects.get(id)
 if(!a?.skin||a.player||o&&(o.type!=='body'||o.owner)||!Array.isArray(pose)||pose.length>2500||!pose.every(x=>Number.isFinite(x)&&abs(x)<1e5))return
 if(!o){
  if(a.villager){residentLevel(a,1);showCut(a)}
  let root=new T.Group(),skin=S.clone(a.skin),skeleton
  root.add(skin)
  if(bodyTransforms(root).length*10!==pose.length)return
  skin.traverse(m=>{if(m.isSkinnedMesh){skeleton??=m.skeleton;m.skeleton=skeleton;m.frustumCulled=false}})
  scene.add(root)
  o={id,root,type:'body',skeleton,position:root.position}
  fieldObjects.set(id,o)
  drapeSuit(o,a)
  // The roster slot may have been blown apart itself. Start from a whole body.
  o.cut=0;if(o.clothFX?.burn)o.clothFX.burn.value.set(0,0)
  const extra=[];skin.traverse(m=>{if(m.name==='canopy_stump')extra.push(m)});for(const m of extra)m.removeFromParent()
  showCut(o)
 }
 let bones=bodyTransforms(o.root)
 if(bones.length*10!==pose.length)return
 carrySettling.delete(o)
 for(let [i,m] of bones.entries()){
  m.position.fromArray(pose,i*10)
  m.quaternion.fromArray(pose,i*10+3).normalize()
  m.scale.fromArray(pose,i*10+7)
 }
 const lost=Number.isInteger(data.cut)&&data.cut>0&&data.cut<32?data.cut&~(o.cut|0):0
 if(lost){o.root.updateMatrixWorld(true);if(lost&1)severHead(o);if(lost&30)scorchBody(o,1);addCut(o,lost);o.burnAt=undefined;if(o.clothFX?.burn)o.clothFX.burn.value.y=0}
 if(data.legend===1||data.legend===2)o.legend=data.legend
 o.expires=expires;o.support=typeof data.support==='string'?data.support:null
 o.root.updateMatrixWorld(true);o.cradle=o.flex=null
 o.shell=measuredShell(o)
 o.floorY=solidY(o.position.x,o.position.z,o.position.y)
 o.covered=deckHeight(o.position.x,o.position.z)!==undefined
 if(o.fabric)o.fabric.value.y=o.floorY
 if(data.settling&&!data.owner){
  let d={age:.33,momentum:new V()}
  releaseJoints(o,d);carrySettling.set(o,d)
 }
 return o
}
