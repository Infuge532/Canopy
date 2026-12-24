// Contact anchors are a mesh id, triangle number and two barycentric weights.
// No persistent world-space sticker or rigid attachment to an unrelated joint.
const fabricMark=canvasTex(128,128,(c,w)=>{
 const fade=c.createRadialGradient(64,64,3,64,64,63)
 for(const [k,v] of [[0,'#170c0b'],[.28,'#251211'],[.41,'#612523'],[.72,'#7c2823ab'],[1,'#57211900']])fade.addColorStop(k,v)
 c.fillStyle=fade;c.fillRect(0,0,w,w)
 for(let j=0;j<34;j++){
  const u=j*2.39996,r=17+sin(j*13)*6
  c.beginPath();c.moveTo(64+cos(u)*r,64+sin(u)*r)
  c.lineTo(64+cos(u)*(r+10),64+sin(u)*(r+10))
  c.strokeStyle=j%3?'#e5bd8985':'#230d0ad6';c.lineWidth=1.7;c.stroke()
 }
 c.beginPath();c.ellipse(64,64,14,18,.67,0,TAU);c.fillStyle='#130c0a';c.fill()
})
const markClothMaterial=new T.MeshBasicMaterial({map:fabricMark,transparent:true,alphaTest:.05,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
const fabricPatch=new T.PlaneGeometry(.094,.094)
function clothMeshes(a){
 if(!a.contactMeshes){
  a.contactMeshes=[]
  a.skin.traverse(o=>{if(o.isSkinnedMesh)a.contactMeshes.push(o)})
 }
 return a.contactMeshes
}
function clothRay(a,ray,range){
 const p=a.root.position
 if(ray.distanceSqToPoint(p)>4.95||p.distanceToSquared(ray.origin)>(range+2.3)**2)return
 a.root.updateMatrixWorld(true)
 const test=new T.Raycaster(ray.origin,ray.direction,.006,range)
 const hit=test.intersectObjects(clothMeshes(a).filter(o=>o.visible),false)[0]
 if(a.pacific){
  const center=a.pacific.face.getWorldPosition(new V()),point=ray.intersectSphere(new T.Sphere(center,.129),new V())
  if(point){const distance=point.distanceTo(ray.origin);if(distance<range&&distance<(hit?.distance??Infinity))return {point,part:3,distance,value:105}}
 }
 if(!hit)return
 const {object,faceIndex,point,face}=hit
 const verts=[face.a,face.b,face.c].map(i=>object.localToWorld(object.getVertexPosition(i,new V())))
 const uv=T.Triangle.getBarycoord(point,...verts,new V())
 if(!uv)return
 const anchor=[object.name,faceIndex,+uv.x.toFixed(5),+uv.y.toFixed(5)]
 const part=clothZone(object,face,uv)
 return {point,anchor,part,distance:hit.distance,value:part===3?105:abs(part)===1?28:41}
}
function clothZone(obj,face,weights){
 const {skinIndex:j,skinWeight:w}=obj.geometry.attributes
 let maxWeight=0,part=''
 for(let [v,k] of [[face.a,weights.x],[face.b,weights.y],[face.c,weights.z]])for(let c=0;c<4;c++){
  const score=w.getComponent(v,c)*k
  if(score>maxWeight){
   maxWeight=score
   let joint=obj.skeleton.bones[j.getComponent(v,c)]
   // Boot panels and knee guards are weighted to helper bones.
   while(joint?.isBone&&!/Leg|Foot|Toe|Head|Neck|Hips|Spine|Arm|Hand/.test(joint.name))joint=joint.parent
   part=joint?.name||''
  }
 }
 if(/Head|Neck/.test(part))return 3
 if(/Arm|Hand/.test(part))return part.includes('Right')?2:-2
 if(/Leg|Foot|Toe/.test(part))return part.includes('Right')?1:-1
 return 0
}
function decodeAnchor(a,v){
 if(!Array.isArray(v)||v.length!==4||!Number.isInteger(v[1])||v[1]<0||!v.slice(2).every(n=>Number.isFinite(n)&&n>=-.0001&&n<=1.0001)||v[2]+v[3]>1.0001)return
 const o=clothMeshes(a).find(o=>o.name===v[0])
 if(!o)return
 const g=o.geometry,k=v[1]*3
 if(k+2>=(g.index?.count??g.attributes.position.count))return
 const f=[0,1,2].map(i=>g.index?g.index.getX(k+i):k+i)
 const w=new V(v[2],v[3],1-v[2]-v[3])
 return {o,f,w,part:clothZone(o,{a:f[0],b:f[1],c:f[2]},w)}
}
function skinPoint({o,f,w},normal){
 const [x,y,z]=f.map(i=>o.localToWorld(o.getVertexPosition(i,new V())))
 if(normal)T.Triangle.getNormal(x,y,z,normal)
 return x.multiplyScalar(w.x).addScaledVector(y,w.y).addScaledVector(z,w.z)
}
function addClothMark(a,v){
 const anchor=decodeAnchor(a,v)
 if(!anchor||a.wounds.length>=6)return
 const obj=mesh(a.root,fabricPatch,markClothMaterial)
 obj.renderOrder=2;a.wounds.push({...anchor,v,obj})
}
function followCloth(a){
 if(!(a.wounds?.length||a.bleed?.exits?.length)||!a.root.visible)return
 a.root.updateMatrixWorld(true)
 const inv=a.root.getWorldQuaternion(new T.Quaternion()).invert()
 for(const m of a.wounds){
  const n=new V(),v=skinPoint(m,n)
  // Gone with the limb it was in, or with the head after a head shot.
  m.obj.visible=m.o.visible&&!(prefs.effects>1&&(cutHas(a.cut,m.part)||a.broken&&m.part===3))
  m.obj.position.copy(a.root.worldToLocal(v.addScaledVector(n,.0024)))
  m.obj.quaternion.setFromUnitVectors(new V(0,0,1),n.applyQuaternion(inv))
  woundLook(m,n,inv)
 }
 followExits(a,inv)
}
function clearCondition(a){
 clearBleeding(a)
 for(const m of a.wounds||[])m.obj.removeFromParent()
 a.wounds=[];a.condition=null
 if(a.discard){a.discard.removeFromParent();a.discard=null}
}
function escapePoint(a,threat,cover){
 const start=a.root.position,origin=threat?.root.position||player.root.position
 const away=start.clone().sub(origin);away.y=0
 if(away.lengthSq()<.02)away.set(0,0,1)
 away.normalize()
 const from=start.clone().addScaledVector(upAxis,.82)
 let best=-Infinity,point=start.clone()
 for(let r of [4.3,7.9,11.4])for(let angle of [0,.58,-.58,1.13,-1.13,1.62,-1.62,2.22,-2.22]){
  const dir=away.clone().applyAxisAngle(upAxis,angle)
  const available=min(r,obstacle(from,dir,r+.62)-.57)
  if(available<1.1)continue
  const q=start.clone().addScaledVector(dir,available);q.y=stairY(q.x,q.z,start.y)
  if(inVillage(q.x,q.z,4)||abs(q.y-start.y)>2.1)continue
  let score=available*(1.1+.47*dir.dot(away))
  if(cover){
   const p=origin.clone().addScaledVector(upAxis,1.3),v=q.clone().addScaledVector(upAxis,.95).sub(p),dist=v.length()
   if(obstacle(p,v.normalize(),dist)<dist-.22)score+=24
  }
  if(score>best){best=score;point=q}
 }
 return point.toArray()
}
function noteCondition(a,source,surface){
 if(a.player||a.partner||!a.hp||!surface)return
 const c=a.condition??={hits:0,leg:0,body:0,retreat:0,age:0,yielded:false,goal:null,drop:null}
 c.hits++
 if(surface.anchor)addClothMark(a,surface.anchor)
 if(abs(surface.part)===1)c.leg=surface.part
 else c.body=min(2,c.body+1)
 if(c.hits===1&&rnd()<.10){
  c.yielded=true;c.age=0;c.retreat=0
  const p=a.prop.getWorldPosition(new V())
  c.drop=[...p.toArray(),a.root.rotation.y]
  a.flare=0;a.target=null
 }else if(!c.yielded&&rnd()<.43)c.retreat=rand(2.5,4.8)
 if(c.retreat||c.yielded)c.goal=escapePoint(a,source,!c.yielded)
}
function conditionStride(a){
 const c=a.condition
 return !c?1:(c.leg?.57:1)*(1-.17*c.body)
}
function withdrawPatrol(a,dt){
 const c=a.condition,p=a.root.position
 if(!c||(!c.yielded&&c.retreat<=0))return false
 c.retreat=max(0,c.retreat-dt)
 const stopped=c.yielded&&c.age<1.84
 let v=new V().fromArray(c.goal||p.toArray()).sub(p);v.y=0
 if(v.lengthSq()<.59&&!stopped){
  if(!c.yielded){c.retreat=0;return false}
  c.goal=escapePoint(a,nearestSurvivor(a),false)
  v.fromArray(c.goal).sub(p);v.y=0
 }
 a.target=null;a.think=.28;a.reaction=max(0,a.reaction-dt)
 v.normalize()
 let goal=Math.atan2(-v.x,-v.z)-a.root.rotation.y
 if(!stopped)a.root.rotation.y+=Math.atan2(sin(goal),cos(goal))*min(1,dt*6)
 a.vel.lerp(v.multiplyScalar(stopped?0:(c.yielded?3.96:3.23)*conditionStride(a)),min(1,dt*8))
 if(moveActor(a,dt)&&!stopped){
  c.block=(c.block||0)+dt
  if(c.block>.38){c.goal=escapePoint(a,nearestSurvivor(a),!c.yielded);c.block=0}
 }else c.block=0
 animateActor(a,dt,a.vel.length())
 return true
}
function conditionPose(a,dt){
 const c=a.condition
 if(!c)return
 c.age+=dt
 const speed=clamp(a.vel.length()/1.2)
 if(c.leg){
  const t=(c.age*(.81+speed*.48)+(c.leg===1?0:.515))%(62/60)
  const f=performanceFrame(3,t)
  const j=c.leg>0?1:0
  const leg=a.legs[j]
  for(const [k,b] of [[18,leg.thigh],[19,leg.shin],[20,leg.foot]]){
   const offset=3+k*4,q=new T.Quaternion().fromArray(f.one,offset).slerp(new T.Quaternion().fromArray(f.two,offset),f.alpha)
   // Use the authored right step directly. For left feet the matching left
   // track has its own rest basis, so phase the step on that side.
   if(!j)q.fromArray(f.one,offset-32).slerp(new T.Quaternion().fromArray(f.two,offset-32),f.alpha)
   b.quaternion.slerp(q,.38*speed)
  }
  a.hips.position.y+=(f.at(1)-.987)*speed*.63
  sampleTorso(a,f,.75)
 }
 if(c.body)sampleTorso(a,performanceFrame(4,c.age%(85/60)),.44+.18*c.body)
 if(c.yielded){
  const f=performanceFrame(5,c.age)
  a.prop.visible=false;a.spark.visible=false
  sampleSkeleton(a,f,smooth(c.age/.23)*(1-smooth((c.age-1.53)/.47)))
  sampleSkeleton(a,f,smooth(c.age/.23),true)
  if(c.age>1.56)sampleSkeleton(a,performanceFrame(6,(c.age-1.56)%.8),smooth((c.age-1.56)/.61),true)
  updateDiscard(a,c,f)
 }
 fittedGear(a)
}
function sampleTorso(a,f,t){
 for(let i=1;i<=5;i++){
  const k=3+i*4,b=a.skin.getObjectByName('mixamorig'+performances.bones[i])
  b.quaternion.slerp(new T.Quaternion().fromArray(f.one,k).slerp(new T.Quaternion().fromArray(f.two,k),f.alpha),t)
 }
}
function updateDiscard(a,c,f){
 if(!c.drop)return
 if(!a.discard){
  a.discard=a.prop.clone()
  for(let j=0;j<a.prop.children.length;j++)if(a.prop.children[j]===a.spark)a.discard.children[j].visible=false
  scene.add(a.discard)
 }
 const [x,y,z,r]=c.drop,p=a.discard
 p.visible=true
 p.position.set(x+cos(r)*f.control(5),mix(y,solidY(x,z)+.06,f.control(4)),z-sin(r)*f.control(5))
 p.rotation.set(-.17*(1-f.control(4)),r,f.control(3),'YXZ')
}
function encodeCondition(a){
 const c=a.condition
 if(!c)return null
 return [c.hits,c.leg,c.body,+c.retreat.toFixed(3),+c.age.toFixed(3),+c.yielded,c.goal,c.drop,a.wounds.map(m=>m.v)]
}
function restoreCondition(a,row){
 if(!row){if(a.condition)clearCondition(a);return}
 if(!Array.isArray(row)||row.length!==9)return
 const [hits,leg,body,retreat,age,yielded,goal,drop,marks]=row
 const clean=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(v=>Number.isFinite(v)&&abs(v)<1e5)
 if(!clean(row.slice(0,6),6)||![-1,0,1].includes(leg)||![0,1,2].includes(body)||!Array.isArray(marks)||marks.length>6||
    (goal&&!clean(goal,3))||(drop&&!clean(drop,4))||(yielded&&!drop))return
 a.condition={hits,leg,body,retreat,age,yielded:!!yielded,goal,drop}
 for(let i=a.wounds.length;i<marks.length;i++)addClothMark(a,marks[i])
 if(yielded){a.prop.visible=false;updateDiscard(a,a.condition,performanceFrame(5,age))}
}
