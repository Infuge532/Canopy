// 2.35: rays against big meshes. three.js tests every triangle, and on a
// soldier it works out the pose of every corner of every one of 41,000. Here a
// quick pass picks the few triangles the ray could touch, and three.js's own
// test then decides, so a hit is exactly what it always was.
const FastRay=(()=>{
 const BIG=400,plain=T.Mesh.prototype._computeIntersections,trees=new WeakMap(),found=[],stack=new Uint32Array(256)
 const one=new T.Matrix4();let off=false
 // Hands each picked triangle to the original test, in the original order.
 function judge(o,ray,hits,local){
  if(!found.length)return
  found.sort((a,b)=>a-b)
  const range=o.geometry.drawRange,{start,count}=range
  try{for(const t of found){const s=t*3;if(s<start||s>=start+count)continue;range.start=s;range.count=3;plain.call(o,ray,hits,local)}}
  finally{range.start=start;range.count=count}
 }

 // ---------- things that stand still: a box tree, made on the second thread
 // the first time a ray comes near. Until then the old way does the work.
 function treeOf(o){
  const g=o.geometry,a=g.attributes.position,key=g.index||a;let t=key&&trees.get(key)
  if(t){
   // A breakable mesh only ever folds its triangles away and back (smash.js),
   // which the tree covers. Any other change to the shape needs a new one.
   if(t.a===a&&t.index===g.index&&(t.soft||t.version===a.version))return t.data
   if(t.misses>2)return null
  }
  if(!a||a.isInterleavedBufferAttribute||!(a.array instanceof Float32Array)||a.itemSize!==3||g.morphAttributes.position||!Offload.threaded)return null
  const soft=o.userData.soft,p=a.array.slice(0,a.count*3)
  if(soft)for(const r of soft)if(r.saved)p.set(r.saved,r.start*3)
  t={a,index:g.index,soft:!!soft,version:a.version,data:null,misses:(t?.misses||0)+(t?1:0)};trees.set(key,t)
  const mine=t;Offload.ask('tree',{p,index:g.index?g.index.array.slice(0,g.index.count):null},d=>{mine.data=d})
  return null
 }
 function walk({bounds,links,order},ray){
  const ox=ray.origin.x,oy=ray.origin.y,oz=ray.origin.z,ix=1/(ray.direction.x||1e-20),iy=1/(ray.direction.y||1e-20),iz=1/(ray.direction.z||1e-20)
  let top=0;stack[top++]=0
  while(top){
   const n=stack[--top],b=n*6,e=1e-4
   let a=(bounds[b]-e-ox)*ix,c=(bounds[b+3]+e-ox)*ix,near=a<c?a:c,far=a<c?c:a
   a=(bounds[b+1]-e-oy)*iy;c=(bounds[b+4]+e-oy)*iy;if((a<c?a:c)>near)near=a<c?a:c;if((a<c?c:a)<far)far=a<c?c:a
   a=(bounds[b+2]-e-oz)*iz;c=(bounds[b+5]+e-oz)*iz;if((a<c?a:c)>near)near=a<c?a:c;if((a<c?c:a)<far)far=a<c?c:a
   if(!(near<=far&&far>=0))continue
   const first=links[n*2],many=links[n*2+1]
   if(many)for(let i=first;i<first+many;i++)found.push(order[i])
   else{if(top>250)return false;stack[top++]=first;stack[top++]=first+1}
  }
  return true
 }

 // ---------- people: every corner posed once, and kept while the pose holds
 const poses=new WeakMap(),m1=new T.Matrix4()
 function pose(o){
  const g=o.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,sk=o.skeleton,n=p.count,B=sk.bones.length
  const morph=g.morphAttributes.position,force=o.morphTargetInfluences
  let c=poses.get(o)
  if(!c||c.at.length<n*3||c.mats.length!==B*12)poses.set(o,c={at:new Float32Array(n*3),mats:new Float64Array(B*12),old:new Float64Array(B*12+8),g:null})
  const M=c.mats;let same=c.g===g&&c.version===p.version
  for(let i=0;i<B;i++){
   m1.multiplyMatrices(sk.bones[i].matrixWorld,sk.boneInverses[i]).multiply(o.bindMatrix).premultiply(o.bindMatrixInverse)
   const e=m1.elements,k=i*12
   M[k]=e[0];M[k+1]=e[4];M[k+2]=e[8];M[k+3]=e[12];M[k+4]=e[1];M[k+5]=e[5];M[k+6]=e[9];M[k+7]=e[13];M[k+8]=e[2];M[k+9]=e[6];M[k+10]=e[10];M[k+11]=e[14]
  }
  for(let i=0;i<M.length;i++)if(c.old[i]!==M[i]){c.old[i]=M[i];same=false}
  if(morph&&force)for(let i=0;i<8;i++)if(c.old[B*12+i]!==(force[i]||0)){c.old[B*12+i]=force[i]||0;same=false}
  if(same)return c.at
  c.g=g;c.version=p.version
  const P=p.array,I=si.array,W=sw.array,A=c.at
  const lift=morph&&force?morph.map((a,i)=>[a.array,force[i]||0]).filter(a=>a[1]):[]
  for(let v=0;v<n;v++){
   let x=P[v*3],y=P[v*3+1],z=P[v*3+2]
   for(const [d,f] of lift){x+=d[v*3]*f;y+=d[v*3+1]*f;z+=d[v*3+2]*f}
   let X=0,Y=0,Z=0
   for(let j=0;j<4;j++){const w=W[v*4+j];if(w){const k=I[v*4+j]*12;X+=w*(M[k]*x+M[k+1]*y+M[k+2]*z+M[k+3]);Y+=w*(M[k+4]*x+M[k+5]*y+M[k+6]*z+M[k+7]);Z+=w*(M[k+8]*x+M[k+9]*y+M[k+10]*z+M[k+11])}}
   A[v*3]=X;A[v*3+1]=Y;A[v*3+2]=Z
  }
  return A
 }
 const simple=(a,n,type)=>a&&!a.isInterleavedBufferAttribute&&!a.normalized&&a.itemSize===n&&(!type||a.array instanceof type)
 // Whether pose() can read this mesh. Affine, plain arrays, at most eight relative morphs.
 function readable(o){
  const g=o.geometry,m=g.morphAttributes.position,a=g.attributes
  return simple(a.position,3,Float32Array)&&simple(a.skinIndex,4)&&simple(a.skinWeight,4,Float32Array)&&(!m||g.morphTargetsRelative&&m.length<=8&&m.every(d=>simple(d,3,Float32Array)))
 }
 // Triangles the ray passes through or very close to. Both sides count: three.js minds the side.
 function graze(A,index,n,ray){
  const {x:ox,y:oy,z:oz}=ray.origin,{x:dx,y:dy,z:dz}=ray.direction,slack=.01
  for(let t=0;t<n;t++){
   const a=(index?index[t*3]:t*3)*3,b=(index?index[t*3+1]:t*3+1)*3,c=(index?index[t*3+2]:t*3+2)*3
   const ax=A[a],ay=A[a+1],az=A[a+2],ux=A[b]-ax,uy=A[b+1]-ay,uz=A[b+2]-az,vx=A[c]-ax,vy=A[c+1]-ay,vz=A[c+2]-az
   const px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx;let det=ux*px+uy*py+uz*pz
   const sx=ox-ax,sy=oy-ay,sz=oz-az;let u=sx*px+sy*py+sz*pz
   if(det<0){det=-det;u=-u}
   const e=det*slack+1e-10
   if(u<-e||u>det+e)continue
   const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux;let v=dx*qx+dy*qy+dz*qz
   if(ux*px+uy*py+uz*pz<0)v=-v
   if(v<-e||u+v>det+e)continue
   found.push(t)
  }
 }
 T.Mesh.prototype._computeIntersections=function(ray,hits,local){
  const g=this.geometry,n=(g.index?g.index.count:g.attributes.position?.count||0)/3|0
  if(off||n<BIG)return plain.call(this,ray,hits,local)
  found.length=0
  if(this.isSkinnedMesh){
   if(!readable(this))return plain.call(this,ray,hits,local)
   graze(pose(this),g.index?.array,n,local)
  }else{
   const tree=treeOf(this)
   if(!tree||!walk(tree,local)){found.length=0;return plain.call(this,ray,hits,local)}
  }
  judge(this,ray,hits,local)
 }
 return {trees,ready:g=>!!trees.get(g.index||g.attributes.position)?.data,plain:f=>{off=true;try{return f()}finally{off=false}}}
})()
