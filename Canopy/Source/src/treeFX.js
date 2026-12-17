// Retain original meshes, stable ids and collision on both sides of a stream seam.
// No meshes are allocated per frame. A replay contains only the count and approach.
const treeHistory=new Map(),timberFX=new Map(),woodSplinters=[],dustPuffs=[]
let chipShape,chipFinish,leafShape,leafFinish,dustMat
function woodSound(at){
 let dx=at.x-camera.position.x,dz=at.z-camera.position.z,r=hypot(dx,dz)
 let pan=(dx*cos(yaw)-dz*sin(yaw))/max(1,r)
 return (hz,gain,time,delay=0)=>{if(r<25)noise(hz,gain*(1-smooth(r/25))/(1+r*.14),time,delay,pan)}
}
function scatterBark(p,dir,count,leaves=false){
 if(p.distanceToSquared(camera.position)>18*18)return
 chipShape??=new T.TetrahedronGeometry(1)
 chipFinish??=[lam(0xc49356),lam(0x734628),lam(0xe5b976)]
 leafShape??=new T.OctahedronGeometry(1)
 leafFinish??=[lam(0x91a750),lam(0x75894d),lam(0x508343)]
 for(let i=0;i<(prefs.detail?count:Math.ceil(count*.52))&&woodSplinters.length<72;i++){
  let m=mesh(scene,leaves?leafShape:chipShape,(leaves?leafFinish:chipFinish)[i%3],p.x,p.y,p.z)
  m.scale.set(rand(.012,.046),rand(.004,.012),rand(.003,.009))
  let v=new V(rand(-1.7,1.7),rand(.56,2.8),rand(-1.7,1.7)).addScaledVector(dir,rand(.22,1.45))
  if(leaves){
   m.scale.set(.087,.008,.034)
   m.position.addScaledVector(dir,rand(-.8,1.84))
   m.position.y+=rand(.36,1.22)
   v.multiplyScalar(.64)
  }
  woodSplinters.push({m,v,leaves,spin:rand(-18,18),life:leaves?rand(1.37,2.7):rand(.52,.92)})
 }
}
function treeDust(at,d){
 if(!dustMat){
  let map=canvasTex(128,128,c=>{let g=c.createRadialGradient(64,64,4,64,64,62)
   g.addColorStop(0,'rgba(196,178,140,.55)');g.addColorStop(.5,'rgba(170,152,118,.28)');g.addColorStop(1,'rgba(150,135,105,0)')
   c.fillStyle=g;c.fillRect(0,0,128,128)})
  dustMat=new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:.8})}
 for(let i=0;i<(prefs.detail?16:8)&&dustPuffs.length<46;i++){
  let s={m:new T.Sprite(dustMat.clone())}
  let along=rand(-1.55,1.55),x=at.x+d.x*along+rand(-.4,.4),z=at.z+d.z*along+rand(-.4,.4)
  s.m.position.set(x,solidY(x,z)+rand(.04,.19),z)
  s.v=new V(rand(-.6,.6),rand(.25,.9),rand(-.6,.6));s.age=0;s.life=rand(1.3,2.3);s.size=rand(.5,1.1)
  s.m.material.rotation=rand(0,TAU);scene.add(s.m);dustPuffs.push(s)}
}
function timberScan(name){
 let geo=scanGeo[name][0],batch=[...batches.keys()].find(b=>b.geo===geo)
 let m=mesh(scene,geo.coarse||geo,batch.mat)
 m.receiveShadow=m.castShadow=true
 return m
}
function forgetTimber(id){
 let f=timberFX.get(id)
 if(f){
  for(let b of f.blocks){let i=solids.indexOf(b);if(i>=0)solids.splice(i,1)}
  scene.remove(f.stump)
  timberFX.delete(id)
 }
 barkMarks.get(id)?.removeFromParent();barkMarks.delete(id)
}
function timberPlan(tree,d){
 let p=tree.position,y=solidY(p.x,p.z),r=tree.solid.r
 let trunk=tree.parts.find(a=>a.trunk)
 if(!trunk.hi.boundingBox)trunk.hi.computeBoundingBox()
 let height=clamp(trunk.hi.boundingBox.max.y*trunk.matrix.elements[5],2.4,13)
 // Route the crown away from nearby walls when an open landing exists.
 let origin=p.clone(),best=-Infinity,heading=d
 for(let theta of [0,.57,-.57,1.14,-1.14,1.8,-1.8,2.5,-2.5,PI]){
  let dir=d.clone().applyAxisAngle(upAxis,theta)
  let score=wallRay(origin,dir,height)-abs(theta)*.36
  if(score>best){best=score;heading=dir}
  if(score>=height-.035)break
 }
 d.copy(heading)
 let pivot=p.clone();pivot.y=y+clamp(r*.62,.165,.39)
 let pitch=-.62
 for(let i=1;i<=11;i++){
  let distance=height*.72*i/11
  let target=solidY(p.x+d.x*distance,p.z+d.z*distance)+clamp(r*.46,.07,.22)*(1-i/16)
  pitch=max(pitch,Math.atan2(target-pivot.y,distance))
 }
 tree.lean=PI/2-clamp(pitch,-.56,.61)
 tree.axis=new V(d.z,0,-d.x)
 tree.pivot=pivot
 if(tree.tile){tree.pivot.x-=tree.tile.cx;tree.pivot.z-=tree.tile.cz}
 tree.height=height
 tree.duration=1.57+height*.087
}
// Rotate trunks and all branches around exactly the same world-space hinge.
// Post-impact rebound decays rapidly. The last frame retains the resting matrix.
function treePose(o,t){
 let a=clamp(t/.79),rest=clamp((t-.79)/.21)
 let angle=t?o.lean*(a*a*(1.32-.32*a))-.036*sin(rest*PI*2.3)*Math.exp(-5*rest)*(1-rest):0
 let spin=t?new T.Matrix4().makeRotationAxis(o.axis,angle):null
 if(spin){
  let v=o.pivot.clone().applyMatrix4(spin)
  spin.setPosition(o.pivot.clone().sub(v))
 }
 for(let part of o.parts){
  let {mesh,index,matrix}=part
  if(spin){
   part.pose??=new T.Matrix4()
   part.pose.multiplyMatrices(spin,matrix)
  }else part.pose=null
  if(index>=0){mesh.setMatrixAt(index,part.pose||matrix);mesh.instanceMatrix.needsUpdate=true}
 }
 for(let solid of o.blockers)solid.top=t>=.59?o.position.y-.73:o.top
}
// Slice the actual oriented bark in local height bands. Track the trunk core
// up to the fork, leaving treetop leaves passable.
function landedCollision(f){
 let {tree,d}=f,part=tree.parts.find(v=>v.trunk)
 let verts=part.hi.attributes.position,point=new V(),slices=[]
 let transform=part.pose.clone()
 if(tree.tile){transform.elements[12]+=tree.tile.cx;transform.elements[14]+=tree.tile.cz}
 for(let i=0;i<verts.count;i++){
  let h=verts.getY(i)*part.matrix.elements[5]
  if(h<.39||h>tree.height*.64)continue
  let index=Math.floor(h/.39)
  let v=slices[index]??={p:new V(),n:0}
  v.p.add(point.fromBufferAttribute(verts,i).applyMatrix4(transform));v.n++
 }
 for(let v of slices)if(v){
  let p=v.p.multiplyScalar(1/v.n)
  let r=clamp(tree.solid.r*.6,.2,.44)
  let b={x:p.x,z:p.z,r,bottom:p.y-r,top:p.y+r,placed:true}
  if(b.top<solidY(b.x,b.z)+.06)continue
  f.blocks.push(b);solids.push(b)
 }
 let p=tree.position
 f.impact=p.clone().addScaledVector(d,tree.height*.54)
 f.impact.y=solidY(f.impact.x,f.impact.z)
}
function cutTimber(tree,n,x,z,mine,quiet=false,at=fieldTime()){
 let p=tree.position,d=new V(p.x-x,0,p.z-z)
 if(d.lengthSq()<.001)d.set(1,0,0)
 d.normalize()
 let hitAt=mine&&cutting?.tree===tree?cutting.point:barkPoint(tree,new V(x,stairY(x,z)+1.58,z))
 markTimber(tree,n,hitAt)
 let sound=woodSound(hitAt)
 if(!quiet){
  scatterBark(hitAt,d.clone().negate(),9+3*n)
  sound(1780,.125,.068);sound(329-34*n,.27,.17,.012)
  if(mine&&prefs.motion)shake=max(shake,.009)
 }
 if(n!==3)return
 timberPlan(tree,d)
 let stump=timberScan('tree_stump_01')
 stump.position.set(p.x,skinY(p.x,p.z)-.034,p.z)
 stump.scale.setScalar(clamp(tree.solid.r*1.83,.57,1.27))
 stump.rotation.y=Math.atan2(d.x,d.z)
 let f={tree,d,stump,age:quiet?tree.duration:clamp(fieldTime()-at,0,.32),blocks:[]}
 timberFX.set(tree.id,f)
 tree.fall=quiet?1:.001
 if(quiet){
  treePose(tree,1);landedCollision(f)
  renderer.shadowMap.needsUpdate=true
 }else{
  sound(990,.13,.46,.09);sound(170,.22,.84,.19);sound(580,.1,.27,.52)
  for(let i=0;i<8;i++)sound(rand(1300,3200),rand(.08,.17),rand(.03,.12),.05+i*.087)
  for(let i=0;i<5;i++)sound(rand(420,760),rand(.11,.18),rand(.06,.12),.2+i*.147)
  sound(92,.2,1.36,.3)
 }
}
function tickTimber(dt){
 tickMist(dt)
 for(let i=dustPuffs.length-1;i>=0;i--){
  let s=dustPuffs[i];s.age+=dt
  if(s.age>=s.life){scene.remove(s.m);s.m.material.dispose();dustPuffs.splice(i,1);continue}
  let k=s.age/s.life;s.v.multiplyScalar(Math.exp(-dt*1.6));s.v.y+=dt*.05
  s.m.position.addScaledVector(s.v,dt);s.m.scale.setScalar(s.size*(1+2.6*Math.sqrt(k)))
  s.m.material.opacity=.75*smooth(k/.08)*(1-k)}
 for(let i=woodSplinters.length-1;i>=0;i--){
  let c=woodSplinters[i],p=c.m.position
  c.life-=dt
  if(c.life<=0){scene.remove(c.m);woodSplinters.splice(i,1);continue}
  if(!c.landed){
   c.v.y-=dt*(c.leaves?3.2:9.81);p.addScaledVector(c.v,dt)
   c.m.rotation.z+=dt*c.spin;c.m.rotation.x+=dt*13
   let h=solidY(p.x,p.z)+.012
   if(p.y<h){p.y=h;c.landed=true;c.m.rotation.set(0,c.spin,0)}
  }
  if(c.life<.21)c.m.scale.multiplyScalar(Math.exp(-dt*10))
 }
 for(let f of timberFX.values()){
  let {tree,d,stump}=f
  let near=camera.position.distanceToSquared(stump.position)<32*32
  stump.visible=near
  if(tree.fall===1)continue
  f.age+=dt
  let prev=tree.fall
  tree.fall=min(1,f.age/tree.duration)
  treePose(tree,tree.fall)
  if(prev<.79&&tree.fall>=.79){
   landedCollision(f)
   if(near){
    let sound=woodSound(f.impact)
    sound(118,.38,.58);sound(1650,.16,.54);sound(52,.62,.9);sound(78,.4,.7,.06);sound(260,.16,.5,.03)
    if(f.impact.y<0)splash(f.impact.x,f.impact.z,1.3)
    else treeDust(f.impact,d)
    if(camera.position.distanceToSquared(f.impact)<49&&prefs.motion)shake=max(shake,.014)
    scatterBark(f.impact.clone().addScaledVector(upAxis,.2),d,16)
    scatterBark(f.impact,d,21,true)
   }
  }
  if(prev<1&&tree.fall===1){renderer.shadowMap.needsUpdate=true;lastCell='';atlas=sheet=null}
 }
}
function clearTimber(){
 for(let id of treeHistory.keys())forgetTimber(id)
 treeHistory.clear()
 for(let c of woodSplinters)scene.remove(c.m)
 for(let c of dustPuffs){scene.remove(c.m);c.m.material.dispose()}
 woodSplinters.length=dustPuffs.length=0
}
