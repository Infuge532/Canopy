// What makes a gun look used. Worked out once from each gun's own shape: bright
// metal where edges have rubbed, shadow in the recesses, and a finish for each
// kind of surface (steel, polymer, wood, paint) with scratches, oil and smudges
// laid in the gun's own space so nothing stretches. Shape is never changed.
const GunFinish=(()=>{
 // One picture holds four patterns: grain, scratches, smudges, pits.
 let detail=null
 function pattern(){
  if(detail)return detail
  const N=1024,d=new Uint8Array(N*N*4);let s=90210
  const rand1=()=>(s=(s*16807)%2147483647)/2147483647
  const field=(cells,soft)=>{const g=Float32Array.from({length:cells*cells},rand1);return (x,y)=>{const u=x*cells/N,v=y*cells/N,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,f=soft?a*a*(3-2*a):a,h=soft?b*b*(3-2*b):b,at=(p,q)=>g[(p%cells)+(q%cells)*cells];return (at(i,j)*(1-f)+at(i+1,j)*f)*(1-h)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*h}}
  const big=field(7,1),mid=field(23,1),small=field(90,1),lines=new Float32Array(N*N)
  for(let i=0;i<330;i++){ // scratches: mostly short, nearly straight, fading at both ends
   let x=rand1()*N,y=rand1()*N;const a=rand1()*6.283,len=14+rand1()**3*150,bend=(rand1()-.5)*.003,depth=.25+.75*rand1()**2
   for(let k=0;k<len;k++){const t=a+bend*k;x+=Math.cos(t);y+=Math.sin(t);const p=((Math.floor(x)%N+N)%N)+((Math.floor(y)%N+N)%N)*N;lines[p]=Math.max(lines[p],depth*Math.sin(Math.PI*k/len))}
  }
  for(let y=0,p=0;y<N;y++)for(let x=0;x<N;x++,p++){
   d[p*4]=255*Math.min(1,.55*rand1()+.45*small(x,y));d[p*4+1]=255*lines[p]
   d[p*4+2]=255*(.5*big(x,y)+.32*mid(x,y)+.18*small(x,y));d[p*4+3]=255*(rand1()<.012?1:0)
  }
  detail=new T.DataTexture(d,N,N,T.RGBAFormat);detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.magFilter=T.LinearFilter;detail.minFilter=T.LinearMipmapLinearFilter;detail.generateMipmaps=true;detail.anisotropy=4;detail.needsUpdate=true
  return detail
 }
 // bare: colour under the finish. look: how much edge wear, scratches, smudge, pits.
 const kinds={
  metal:{bare:0x9aa0a3,look:[1,.34,.55,.3],rub:[.95,.3]},
  steel:{bare:0xc3c8ca,look:[.5,.4,.55,.45],rub:[.95,.24]},
  polymer:{bare:0x50545a,look:[.5,.16,.75,0],rub:[.05,.5]},
  wood:{bare:0x7d5a3e,look:[.35,.07,.6,0],rub:[0,.5]},
  paint:{bare:0x8f9598,look:[1,.3,.45,0],rub:[.85,.34]},
  soft:{bare:0x8b8570,look:[.35,0,.6,0],rub:[0,.95]}}
 const done=new WeakMap
 function coat(mat,kind,scale=1){
  if(!mat||done.has(mat)||mat.isMeshBasicMaterial||mat.transparent)return
  const k=kinds[kind],uni={gunDetail:{value:pattern()},gunBare:{value:new T.Color(k.bare)},gunLook:{value:new T.Vector4(...k.look)},gunRub:{value:new T.Vector3(...k.rub,scale)}}
  done.set(mat,uni)
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uni)
   s.vertexShader='attribute vec2 gunFx;varying vec2 vFx;varying vec3 vGun,vGunN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFx=gunFx;vGun=position;vGunN=normal;')
   s.fragmentShader=`varying vec2 vFx;varying vec3 vGun,vGunN;uniform sampler2D gunDetail;uniform vec3 gunBare,gunRub;uniform vec4 gunLook;
    vec4 gunTri(vec3 p,vec3 w){return texture2D(gunDetail,p.zy)*w.x+texture2D(gunDetail,p.xz)*w.y+texture2D(gunDetail,p.xy)*w.z;}
    float gunWorn=0.,gunTone=0.,gunGrain=0.;
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 gw=pow(abs(normalize(vGunN))+.001,vec3(5.));gw/=gw.x+gw.y+gw.z;
    vec3 gp=vGun*gunRub.z;
    vec4 fine=gunTri(gp*5.2,gw),wide=gunTri(gp*1.35+.37,gw);
    gunGrain=fine.r-.5;gunTone=wide.b-.5;
    // Edges rub through first, in patches; scratches cross the flats.
    float patchy=smoothstep(.36,.62,wide.b+.25*fine.r);
    float rub=vFx.x*gunLook.x*(.28+.72*patchy)*(1.-.75*vFx.y);
    float scratch=max(fine.g,.8*wide.g)*gunLook.y*smoothstep(.4,.6,wide.b+.12);
    gunWorn=clamp(rub+scratch*.75,0.,1.);
    diffuseColor.rgb*=1.+.34*gunTone*gunLook.z+.12*gunGrain;
    diffuseColor.rgb=mix(diffuseColor.rgb,gunBare*(.8+.4*fine.r),gunWorn*.82);
    diffuseColor.rgb*=1.-.55*fine.a*gunLook.w;
    // Dust and old oil settle where nothing wipes them.
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.42+vec3(.012,.0105,.008),vFx.y*.82);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+gunTone*.42*gunLook.z+gunGrain*.16+vFx.y*.22,.12,1.);
    roughnessFactor=mix(roughnessFactor,gunRub.y+.12*gunGrain,gunWorn);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=mix(metalnessFactor,gunRub.x,gunWorn)*(1.-.5*vFx.y);`)
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
    {float shut=1.-.78*vFx.y;reflectedLight.indirectDiffuse*=shut;reflectedLight.indirectSpecular*=shut*shut;reflectedLight.directSpecular*=1.-.5*vFx.y;}`)
  }
  mat.customProgramCacheKey=()=>'gun-finish-1'
  mat.needsUpdate=true
 }

 function bare(mat,color,wear){const u=done.get(mat);if(u){u.gunBare.value.set(color);u.gunLook.value.x*=wear}}

 // ---------- edges and recesses, per corner of every triangle
 // Positions are compared in the gun's own frame, so parts shade each other.
 function survey(root,meshes){
  root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),box=new T.Box3(),v=new V(),parts=[]
  for(const m of meshes){
   if(m.geometry.attributes.gunFx)continue
   if(m.geometry.index)m.geometry=m.geometry.toNonIndexed()
   const p=m.geometry.attributes.position,mat=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),q=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mat);q[i*3]=v.x;q[i*3+1]=v.y;q[i*3+2]=v.z;box.expandByPoint(v)}
   parts.push({m,q,n:p.count})
  }
  if(!parts.length)return
  const size=box.getSize(new V()),unit=Math.max(size.x,size.y,size.z)/170,pad=3
  const nx=Math.ceil(size.x/unit)+pad*2,ny=Math.ceil(size.y/unit)+pad*2,nz=Math.ceil(size.z/unit)+pad*2,grid=new Uint8Array(nx*ny*nz)
  const cell=(x,y,z)=>{const i=((x-box.min.x)/unit+pad)|0,j=((y-box.min.y)/unit+pad)|0,k=((z-box.min.z)/unit+pad)|0;return i<0||j<0||k<0||i>=nx||j>=ny||k>=nz?-1:i+nx*(j+ny*k)}
  for(const {q,n} of parts)for(let t=0;t<n*3;t+=9){
   const ax=q[t],ay=q[t+1],az=q[t+2],bx=q[t+3]-ax,by=q[t+4]-ay,bz=q[t+5]-az,cx=q[t+6]-ax,cy=q[t+7]-ay,cz=q[t+8]-az
   const L=Math.max(Math.hypot(bx,by,bz),Math.hypot(cx,cy,cz),Math.hypot(bx-cx,by-cy,bz-cz)),s=Math.min(160,Math.ceil(L/unit*1.3)||1)
   for(let i=0;i<=s;i++)for(let j=0;j<=s-i;j++){const u=i/s,w=j/s,c=cell(ax+bx*u+cx*w,ay+by*u+cy*w,az+bz*u+cz*w);if(c>=0)grid[c]=1}
  }
  const rays=[];for(let i=0;i<14;i++){const y=1-(i+.5)/14*.94,r=Math.sqrt(1-y*y),a=i*2.39996;rays.push([r*Math.cos(a),y,r*Math.sin(a)])}
  for(const {m,q,n} of parts){
   const fx=new Float32Array(n*2),near=new Map(),key=i=>Math.round(q[i*3]*8e3)+','+Math.round(q[i*3+1]*8e3)+','+Math.round(q[i*3+2]*8e3),face=new Float32Array(n),seen=new Map()
   for(let t=0;t<n;t+=3){
    const a=t*3,b=a+3,c=a+6,ux=q[b]-q[a],uy=q[b+1]-q[a+1],uz=q[b+2]-q[a+2],wx=q[c]-q[a],wy=q[c+1]-q[a+1],wz=q[c+2]-q[a+2]
    let x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;const A=Math.hypot(x,y,z)||1e-12,L=Math.max(Math.hypot(ux,uy,uz),Math.hypot(wx,wy,wz),Math.hypot(ux-wx,uy-wy,uz-wz))
    x/=A;y/=A;z/=A;face[t]=x;face[t+1]=y;face[t+2]=z
    const thin=A/(L||1) // how wide the strip is: bevels are narrow
    for(let i=0;i<3;i++){const k=key(t+i);let l=near.get(k);if(!l)near.set(k,l=[]);l.push(x,y,z,thin)}
   }
   for(let t=0;t<n;t+=3){
    const x=face[t],y=face[t+1],z=face[t+2];let turn=1,mine=9,broad=0
    for(let i=0;i<3;i++){const l=near.get(key(t+i));for(let j=0;j<l.length;j+=4){const d=x*l[j]+y*l[j+1]+z*l[j+2];if(d>.05)turn=Math.min(turn,d);if(d<.985)broad=Math.max(broad,l[j+3]);if(d>.9999)mine=Math.min(mine,l[j+3])}}
    // A narrow strip that bends away from its neighbours is a worn edge.
    const edge=turn<.965&&broad>unit*1.5?Math.max(0,1-mine/(unit*1.15))*Math.min(1,(1-turn)*3.4):0
    for(let i=0;i<3;i++){
     const o=(t+i)*3,k=key(t+i)+'|'+Math.round(x*4)+Math.round(y*4)+Math.round(z*4);let shut=seen.get(k)
     if(shut===undefined){
      // A frame around the face, then rays out into the space in front of it.
      const hx=Math.abs(y)<.9?0:1,hy=Math.abs(y)<.9?1:0;let tx=hy*z,ty=-hx*z,tz=hx*y-hy*x;const T1=Math.hypot(tx,ty,tz)||1;tx/=T1;ty/=T1;tz/=T1
      const sx=y*tz-z*ty,sy=z*tx-x*tz,sz=x*ty-y*tx;let hit=0
      for(const [a,b,c] of rays){const dx=tx*a+x*b+sx*c,dy=ty*a+y*b+sy*c,dz=tz*a+z*b+sz*c
       for(let d=2.1;d<13;d+=1.35){const g=cell(q[o]+(x*1.2+dx*d)*unit,q[o+1]+(y*1.2+dy*d)*unit,q[o+2]+(z*1.2+dz*d)*unit);if(g<0)break;if(grid[g]){hit+=1-d/16;break}}}
      seen.set(k,shut=Math.min(1,Math.max(0,hit/rays.length*1.55-.1)))
     }
     fx[(t+i)*2]=edge;fx[(t+i)*2+1]=shut
    }
   }
   m.geometry.setAttribute('gunFx',new T.BufferAttribute(fx,2))
  }
 }
 const bodies=g=>{const l=[];g.traverse(o=>{if(o.isMesh&&!o.userData.gunsmith&&!o.isSkinnedMesh&&o.material&&!Array.isArray(o.material)&&!o.material.isMeshBasicMaterial&&!o.material.transparent)l.push(o)});return l}
 const ready=new Set
 const hosts=i=>i?viewModels[i]&&[viewModels[i]]:rig.children.length&&[rig]
 function now(i){
  if(ready.has(i))return true
  const h=hosts(i);if(!h)return false
  ready.add(i);const g=h[0]
  const list=bodies(g).filter(o=>i||rig.children.slice(0,rig.userData.gunParts).some(c=>{for(let p=o;p;p=p.parent)if(p===c)return true}))
  survey(g,list)
  if(i<4)for(const o of list){const m=o.material,c=m.color,light=(c.r+c.g+c.b)/3,n=m.name||''
   coat(m,/Wood|Olive/i.test(n)?'paint':/Cord|rubber/i.test(n)||m.roughness>.85?'polymer':light>.2?'steel':'metal',i?({1:.286,2:.63,3:1.11}[i]||1):1)}
  return true
 }
 // The first gun at once, the rest one at a time between frames.
 let queue=null
 function step(){
  queue??=gunCards.map((_,i)=>i)
  if(!queue.length)return
  const wants=queue.includes(propIndex)?propIndex:queue[0]
  if(now(wants))queue=queue.filter(i=>i!==wants)
 }
 return {coat,bare,pattern,now,step,survey,kinds,get left(){return queue?queue.length:gunCards.length}}
})()
