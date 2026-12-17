// First-person tool animation. Resolve the strike against a bark instance once,
// then project that world point into the narrower first-person camera.
let cutting=null
const swingDuration=.8,contactTime=.36
// Trace the actual trunk, including instances culled or compacted on another client.
function barkPoint(tree,eye=camera.position){
 let center=tree.position.clone()
 center.y=clamp(eye.y-.36,tree.position.y-.08,tree.position.y+.32)
 let dir=center.clone().sub(eye).normalize()
 let part=tree.parts.find(p=>p.trunk)
 tree.faceNormal=null
 if(part){
  let proxy=new T.Mesh(part.hi,part.mesh.material)
  proxy.matrixWorld.copy(part.matrix)
  if(tree.tile){proxy.matrixWorld.elements[12]+=tree.tile.cx;proxy.matrixWorld.elements[14]+=tree.tile.cz}
  let ray=new T.Raycaster(eye,dir,.025,eye.distanceTo(center)+tree.solid.r+.37)
  for(let height of [0,.13,-.16,.23]){
   ray.ray.direction.copy(center).addScaledVector(upAxis,height).sub(eye).normalize()
   let hit=ray.intersectObject(proxy,false)[0]
   if(!hit)continue
   let normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(proxy.matrixWorld))
   if(normal.dot(ray.ray.direction)>0)normal.negate()
   tree.faceNormal=normal
   return hit.point
  }
  // A leaning or forked trunk can leave clear air on the centre line. Resolve
  // that uncommon miss against the closest real face, once per strike.
  let geometry=part.hi,indices=geometry.index?.array,vertices=geometry.attributes.position
  let seek=center.clone().addScaledVector(dir,-tree.solid.r)
  let candidate=new V(),point=new V(),normal=new V(),triangle=new T.Triangle(),best=Infinity
  for(let i=0;i<(indices?.length||vertices.count);i+=3){
   triangle.a.fromBufferAttribute(vertices,indices?indices[i]:i).applyMatrix4(proxy.matrixWorld)
   triangle.b.fromBufferAttribute(vertices,indices?indices[i+1]:i+1).applyMatrix4(proxy.matrixWorld)
   triangle.c.fromBufferAttribute(vertices,indices?indices[i+2]:i+2).applyMatrix4(proxy.matrixWorld)
   triangle.closestPointToPoint(seek,candidate)
   let score=candidate.distanceToSquared(seek)
   if(score<best){
    triangle.getNormal(normal)
    if(normal.lengthSq()<.01)continue
    if(normal.dot(dir)>0)normal.negate()
    best=score;point.copy(candidate);tree.faceNormal=normal.clone()
   }
  }
  if(tree.faceNormal)return point
 }
 return center.addScaledVector(dir,-min(tree.solid.r,eye.distanceTo(center)*.65))
}
function startChopping(tree){
 if(chopTime>0||carrying||!tree||tree.fall)return
 cutting={tree,point:barkPoint(tree),impact:false,repeat:true,pass:cuts.get(tree.id)||0}
 fireWait=chopTime=swingDuration
}
function advanceChopping(dt){
 let fx=cutting
 chopTime=max(0,chopTime-dt)
 if(!fx)return
 if(carrying||collapse||belt[weapon-3]!=='axe'){cancelChopping();return}
 let t=swingDuration-chopTime
 if(!fx.whoosh&&t>.19){noise(654,.051,.216,0,.32);fx.whoosh=true}
 if(!fx.impact&&t>=contactTime){
  fx.impact=true
  let o=fx.tree
  if(o.fall||!woods.has(o.id)||!Number.isFinite(inReach(o.position,2.55,true))){
   fx.repeat=false;return
  }
  requestField('chop',o)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)shake=max(shake,.009)
 }
 if(!chopTime){
  cutting=null
  if(fx.repeat&&keys.has('Mouse0')&&fieldFocus===fx.tree&&!fx.tree.fall)startChopping(fx.tree)
 }
}
function cancelChopping(){cutting=null;chopTime=0}
function forestryHands(bob,breath,dip){
 let fx=cutting,t=fx?swingDuration-chopTime:0
 let lift=smooth(t/.207)*(1-smooth((t-.205)/.153))
 let contact=smooth((t-.196)/.164)*(1-smooth((t-.445)/.305))
 let back=smooth((t-.435)/.14)*(1-smooth((t-.575)/.225))
 let jolt=fx?.impact?Math.exp(-28*(t-contactTime))*sin(84*(t-contactTime)):0
 let variation=(fx?.pass||0)-1
 handTool.position.set(.241+bob-swayX*.06+.118*lift+.025*back,-.185+breath-.19*dip+.123*lift-.051*back-.06*runWeight,-.469+.108*lift+.04*back)
 handTool.rotation.set(-.245+.72*lift-.21*back+.65*swayY,.39-.49*lift+.28*back,-.215-.55*lift+bob+.12*runWeight,'YXZ')
 if(contact&&fx){
  camera.updateMatrixWorld()
  let point=fx.point.clone().applyMatrix4(camera.matrixWorldInverse)
  let distance=max(.2,-point.z)
  let factor=Math.tan(handCam.fov*PI/360)/Math.tan(camera.fov*PI/360)
  point.multiplyScalar(.765/distance)
  point.x=clamp(point.x*factor,-.29,.24)
  point.y=clamp(point.y*factor,-.294,.235)
  let q=new T.Quaternion().setFromEuler(new T.Euler(-.86+.09*variation+.038*jolt,.67,-.055+.145*variation,'YXZ'))
  // Front edge of the bundled hatchet in grip-local space.
  let edge=new V(0,.239,-.152).applyQuaternion(q)
  point.sub(edge);point.z+=.013*jolt
  handTool.position.lerp(point,contact);handTool.quaternion.slerp(q,contact)
 }
 let elbow=new V(.425+.06*lift,-.435+.114*lift,-.035-.12*contact)
 tether(axeArm,handTool.localToWorld(axeCuff.clone()),elbow)
}
function woodHud(){
 let o=fieldFocus?.type==='tree'?fieldFocus:cutting?.tree
 let bar=$('woodCue')
 bar.hidden=!o||!!carrying||belt[weapon-3]!=='axe'
 if(bar.hidden)return
 let n=cuts.get(o.id)||0
 setText('woodAction',n===3?'Felled':cutting?'Chopping':'Hold to chop')
 setText('woodKey',keyName('Mouse0'))
 setText('woodCount',n+' / 3')
 if(bar.dataset.count!==String(n)){
  bar.dataset.count=n
  bar.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('cut',i<n))
 }
}

// Two ragged wood lips and a dark central bevel intersect the bark.
const barkMarks=new Map()
let notchGeo,notchMat
function markTimber(tree,n,point){
 let mark=barkMarks.get(tree.id)
 if(n>=3||!tree.faceNormal){mark?.removeFromParent();barkMarks.delete(tree.id);return}
 if(!notchMat){
  let pos=[],shade=[],tone=[0x755032,0xf3c580,0x75411c,0x331b0e,0xb87743,0xe9ac64]
  function profile(i,j){
   let t=i/13,y=(1-t)*t*4
   return [(t-.5)*2,y*([-.92,-.68,-.11,.05,.49,.73,.95][j]+.115*sin(i*23+j*3)),
    y*([-1.35,.73,.09,-.19,.31,.7,-1.35][j]+.08*sin(i*9+j))]
  }
  for(let i=0;i<13;i++)for(let j=0;j<6;j++){
   let c=color(tone[j]).multiplyScalar(.88+.12*sin(i*4+j))
   for(let [a,b] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
    pos.push(...profile(i+a,j+b));shade.push(c.r,c.g,c.b)
   }
  }
  notchGeo=new T.BufferGeometry()
  notchGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  notchGeo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  notchGeo.computeVertexNormals()
  notchMat=std(0xffffff,{vertexColors:true,roughness:.93,side:T.DoubleSide})
 }
 if(!mark){mark=mesh(scene,notchGeo,notchMat);mark.receiveShadow=true;barkMarks.set(tree.id,mark)}
 let normal=tree.faceNormal
 mark.position.copy(point).addScaledVector(normal,.003)
 mark.lookAt(mark.position.clone().add(normal))
 mark.rotateZ(.08);mark.scale.set(min(tree.solid.r*.52,.052+n*.027),.017*n,.025)
}
