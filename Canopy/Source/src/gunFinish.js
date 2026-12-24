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
 // micro (2.26): the surface itself, in metres of depth: bead-blasted grain,
 // brushed machining lines along the gun, moulded polymer texture.
 const kinds={
  metal:{bare:0x8d9296,look:[.5,.24,.5,.18],rub:[1,.27],micro:[.00003,.000012,0]},
  steel:{bare:0xdfe3e5,look:[.3,.3,.14,.12],rub:[1,.17],micro:[0,.00004,0]},
  polymer:{bare:0x4a4d52,look:[.3,.1,.55,0],rub:[.02,.42],micro:[0,0,.00011]},
  wood:{bare:0x9a6f4c,look:[.3,.07,.5,0],rub:[0,.42],micro:[0,.00002,0]},
  paint:{bare:0x7b8084,look:[.42,.14,.3,0],rub:[.95,.26],micro:[.00001,0,0]},
  soft:{bare:0x8b8570,look:[.35,0,.6,0],rub:[0,.95],micro:[0,0,.00016]}}
 const done=new WeakMap,coated=new Set,near={value:0}
 // Anything closer than gunNear is let go in a fine dither.
 const FADE='if(gunNear>.001&&1./gl_FragCoord.w<gunNear*mix(.8,1.,fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))))discard;\n'
 function fade(mat){
  if(!mat||mat.userData.fades||coated.has(mat))return
  mat.userData.fades=true
  mat.onBeforeCompile=s=>{s.uniforms.gunNear=near;s.fragmentShader='uniform float gunNear;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',FADE+'#include <clipping_planes_fragment>')}
  mat.customProgramCacheKey=()=>'gun-fade'
 }
 function coat(mat,kind,scale=1){
  if(!mat||done.has(mat)||mat.isMeshBasicMaterial||mat.transparent)return
  const k=kinds[kind],uni={gunDetail:{value:pattern()},gunBare:{value:new T.Color(k.bare)},gunLook:{value:new T.Vector4(...k.look)},gunRub:{value:new T.Vector3(...k.rub,scale)},gunMicro:{value:new T.Vector3(...k.micro)}}
  done.set(mat,uni);mat.userData.sheen=mat.envMapIntensity;coated.add(mat)
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uni);s.uniforms.gunNear=near
   s.vertexShader='attribute vec2 gunFx;varying vec2 vFx;varying vec3 vGun,vGunN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFx=gunFx;vGun=position;vGunN=normal;')
   s.fragmentShader=`varying vec2 vFx;varying vec3 vGun,vGunN;uniform sampler2D gunDetail;uniform float gunNear;uniform vec3 gunBare,gunRub,gunMicro;uniform vec4 gunLook;
    vec4 gunTri(vec3 p,vec3 w){return texture2D(gunDetail,p.zy)*w.x+texture2D(gunDetail,p.xz)*w.y+texture2D(gunDetail,p.xy)*w.z;}
    float gunWorn=0.,gunTone=0.,gunGrain=0.,gunDeep=0.;
   `+s.fragmentShader.replace('#include <clipping_planes_fragment>',FADE+'#include <clipping_planes_fragment>').replace('#include <color_fragment>',`#include <color_fragment>
    vec3 gw=pow(abs(normalize(vGunN))+.001,vec3(5.));gw/=gw.x+gw.y+gw.z;
    vec3 gp=vGun*gunRub.z;
    vec4 fine=gunTri(gp*5.2,gw),wide=gunTri(gp*1.35+.37,gw);
    gunGrain=fine.r-.5;gunTone=wide.b-.5;
    // Machining runs along the gun: stretched far down its length, tight across it.
    float lines=texture2D(gunDetail,gp.zy*vec2(.22,3.4)).r*gw.x+texture2D(gunDetail,gp.zx*vec2(.22,3.4)).r*gw.y+texture2D(gunDetail,gp.xy*3.4).r*gw.z;
    // Edges rub through first, in patches; scratches cross the flats.
    float patchy=smoothstep(.34,.6,wide.b+.25*fine.r);
    float rub=vFx.x*gunLook.x*(.4+.6*patchy)*(1.-.75*vFx.y);
    float scratch=max(fine.g,.8*wide.g)*gunLook.y*smoothstep(.42,.6,wide.b+.1);
    gunWorn=clamp(rub+scratch*.7,0.,1.);
    // Relief, in metres, for the light to catch.
    vec4 mid=gunTri(gp*2.1+.13,gw);
    gunDeep=(fine.r+mid.r)*gunMicro.x+lines*gunMicro.y+(mid.r*.65+wide.r*.35)*gunMicro.z-scratch*.00006;
    // No milled face is dead flat: a slight crown lets light roll across it.
    gunDeep-=.0032*log(cosh((vGun.y*gunRub.z-.016)*46.));
    diffuseColor.rgb*=1.+.24*gunTone*gunLook.z+.08*gunGrain+.1*(lines-.5)*step(.000005,gunMicro.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,gunBare*(.82+.3*fine.r),gunWorn*.86);
    diffuseColor.rgb*=1.-.4*fine.a*gunLook.w;
    // Dust and old oil settle where nothing wipes them.
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.46+vec3(.009,.008,.0062),vFx.y*.7);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    // Handled places are polished by oil, the rest keeps its satin.
    roughnessFactor=clamp(roughnessFactor+gunTone*.3*gunLook.z+gunGrain*.07+vFx.y*.24,.09,1.);
    roughnessFactor=mix(roughnessFactor,gunRub.y+.1*gunGrain,gunWorn);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=mix(metalnessFactor,gunRub.x,gunWorn)*(1.-.45*vFx.y);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 qx=dFdx(-vViewPosition),qy=dFdy(-vViewPosition),r1=cross(qy,normal),r2=cross(normal,qx);float det=dot(qx,r1);
    vec3 lean=sign(det)*(dFdx(gunDeep)*r1+dFdy(gunDeep)*r2);float cap=abs(det)*.42,len=length(lean);
    if(len>cap)lean*=cap/len;
    normal=normalize(abs(det)*normal-lean);}`)
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
    {float shut=1.-.8*vFx.y;reflectedLight.indirectDiffuse*=shut;reflectedLight.indirectSpecular*=shut*shut;reflectedLight.directSpecular*=1.-.55*vFx.y;reflectedLight.directDiffuse*=1.-.3*vFx.y;}`)
  }
  mat.customProgramCacheKey=()=>'gun-finish-3'
  mat.needsUpdate=true
 }

 // ---------- what the metal reflects (2.26)
 // The sky photo tops out at white, so steel had nothing bright to catch. This
 // is the same place with its highlights opened up, plus the soft panels a
 // product photographer would hang: a long one overhead and two strips. It is
 // fixed to the world, so highlights run along the gun as the player turns.
 let studio=null
 function sky(){
  if(studio||typeof document==='undefined')return studio
  const img=maps.env?.image;if(!img?.width)return null
  const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H
  const x=c.getContext('2d',{willReadFrequently:true});if(!x)return null
  let px;try{x.drawImage(img,0,0,W,H);px=x.getImageData(0,0,W,H).data}catch(e){return null}
  const out=new Uint16Array(W*H*4),half=T.DataUtils.toHalfFloat,lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
  // [across 0-1, up 0-1, half width, half height, strength, warmth]
  const panels=[[.18,.77,.13,.045,9,.96],[.62,.72,.1,.035,7,1.06],[.41,.58,.012,.16,8,1],[.88,.6,.014,.15,9,.92],[.8,.88,.16,.05,4,1]]
  const soft=(d,e)=>{const t=Math.min(1,Math.max(0,(1-d)/e));return t*t*(3-2*t)}
  for(let j=0,p=0;j<H;j++){const v=1-(j+.5)/H
   for(let i=0;i<W;i++,p+=4){
    const u=(i+.5)/W;let r=lin(px[p]),g=lin(px[p+1]),b=lin(px[p+2]);const l=.2126*r+.7152*g+.0722*b
    // Neutral, deeper shadows and open highlights.
    const lift=.5+9*Math.max(0,l-.42)**1.6;r=(r*.72+l*.28)*lift;g=(g*.72+l*.28)*lift;b=(b*.72+l*.28)*lift
    if(v<.49){const f=.2+.55*v;r*=f;g*=f*.97;b*=f*.9}
    for(const [a,h,w,t,k,warm] of panels){let du=Math.abs(u-a);du=Math.min(du,1-du);const m=k*soft(du/w,.55)*soft(Math.abs(v-h)/t,.6);r+=m*warm;g+=m;b+=m*(2-warm)}
    const q=((H-1-j)*W+i)*4;out[q]=half(r);out[q+1]=half(g);out[q+2]=half(b);out[q+3]=half(1)
   }}
  studio=new T.DataTexture(out,W,H,T.RGBAFormat,T.HalfFloatType);studio.mapping=T.EquirectangularReflectionMapping
  studio.colorSpace=T.LinearSRGBColorSpace;studio.minFilter=studio.magFilter=T.LinearFilter;studio.wrapS=T.RepeatWrapping;studio.needsUpdate=true
  return studio
 }
 // Every frame: turn the reflections against the view and follow the light of
 // the place. The first-person layer never turns with the camera by itself.
 const turned=new T.Euler,turn=new T.Quaternion
 let base=0
 // On the sights the stock is against your cheek, too close to see: it fades
 // out of the bottom of the view instead of filling it.
 function light(){
  near.value=weapon===2&&!unarmed?(propIndex===0?.29:propIndex===23?0:.188)*smooth((zoom-.3)/.6):0
  const env=sky();if(!env)return
  base||=overlay.environmentIntensity||1.6
  turn.copy(camera.quaternion).invert();turned.setFromQuaternion(camera.quaternion,'XYZ');turned.set(-turned.x,-turned.y,-turned.z)
  const level=overlay.environmentIntensity/1.6
  for(const m of coated){
   if(m.envMap!==env){m.envMap=env;m.needsUpdate=true}
   m.envMapRotation.copy(turned);m.envMapIntensity=m.userData.sheen*level
  }
  Lamp.step(level)
 }
 // Photographs: the issued guns are pictured with their own materials, which
 // must reflect the studio, not the player's view. light() sets them back.
 function studioLight(){near.value=0;for(const m of coated){m.envMapRotation.set(-.32,1.05,0);m.envMapIntensity=m.userData.sheen*1.15}}
 // The sun lights the gun from where it really is, eased toward a flattering
 // side so the gun is never flat black, and a cool rim separates it from the
 // background.
 const Lamp=(()=>{
  let key=null,rim=null;const dir=new V,want=new V
  function step(){
   if(!key){key=overlay.children.find(o=>o.isDirectionalLight&&!o.userData.rim);rim=overlay.children.find(o=>o.userData.rim);if(!key)return}
   dir.copy(sun.position).sub(sun.target.position).normalize().applyQuaternion(turn)
   want.set(-.42,.78,.46).addScaledVector(dir,.85);if(want.y<.3)want.y=.3;if(want.z<.02)want.z=.02
   key.position.lerp(want.normalize().multiplyScalar(6),.18)
  }
  return {step}
 })()

 function bare(mat,color,wear){const u=done.get(mat);if(u){u.gunBare.value.set(color);u.gunLook.value.x*=wear}}

 // ---------- edges and recesses, per corner of every triangle
 // Positions are compared in the gun's own frame, so parts shade each other.
 // In slices, so that it can be spread over frames; survey() does it in one go.
 function survey(root,meshes){for(const _ of surveying(root,meshes));}
 function* surveying(root,meshes){
  root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),box=new T.Box3(),v=new V(),parts=[]
  for(const m of meshes){
   if(m.geometry.attributes.gunFx)continue
   if(m.geometry.index)m.geometry=m.geometry.toNonIndexed()
   const p=m.geometry.attributes.position,mat=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),q=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mat);q[i*3]=v.x;q[i*3+1]=v.y;q[i*3+2]=v.z;box.expandByPoint(v)}
   parts.push({m,q,n:p.count});yield
  }
  if(!parts.length)return
  const size=box.getSize(new V()),unit=Math.max(size.x,size.y,size.z)/170,pad=3;let work=0
  const nx=Math.ceil(size.x/unit)+pad*2,ny=Math.ceil(size.y/unit)+pad*2,nz=Math.ceil(size.z/unit)+pad*2,grid=new Uint8Array(nx*ny*nz)
  const cell=(x,y,z)=>{const i=((x-box.min.x)/unit+pad)|0,j=((y-box.min.y)/unit+pad)|0,k=((z-box.min.z)/unit+pad)|0;return i<0||j<0||k<0||i>=nx||j>=ny||k>=nz?-1:i+nx*(j+ny*k)}
  for(const {q,n} of parts)for(let t=0;t<n*3;t+=9){
   const ax=q[t],ay=q[t+1],az=q[t+2],bx=q[t+3]-ax,by=q[t+4]-ay,bz=q[t+5]-az,cx=q[t+6]-ax,cy=q[t+7]-ay,cz=q[t+8]-az
   const L=Math.max(Math.hypot(bx,by,bz),Math.hypot(cx,cy,cz),Math.hypot(bx-cx,by-cy,bz-cz)),s=Math.min(160,Math.ceil(L/unit*1.3)||1)
   for(let i=0;i<=s;i++)for(let j=0;j<=s-i;j++){const u=i/s,w=j/s,c=cell(ax+bx*u+cx*w,ay+by*u+cy*w,az+bz*u+cz*w);if(c>=0)grid[c]=1}
   work+=s*s+4;if(work>12000){work=0;yield}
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
    if(t%1500===0)yield
   }
   for(let t=0;t<n;t+=3){
    if(t%240===0)yield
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
  if(!hosts(i))return false
  const it=job?.i===i?job.it:ageing(i);while(!it.next().done);if(job?.i===i)job=null
  return true
 }
 function* ageing(i){
  const g=hosts(i)[0]
  const list=bodies(g).filter(o=>i||rig.children.slice(0,rig.userData.gunParts).some(c=>{for(let p=o;p;p=p.parent)if(p===c)return true}))
  yield* surveying(g,list)
  if(i<4)for(const o of list){const m=o.material,c=m.color,light=(c.r+c.g+c.b)/3,n=m.name||''
   coat(m,/Wood|Olive/i.test(n)?'paint':/Cord|rubber/i.test(n)||m.roughness>.85?'polymer':light>.2?'steel':'metal',i?({1:.286,2:.63,3:1.11}[i]||1):1)}
  ready.add(i)
 }
 // The gun in hand at once when the game starts, the rest in slices between
 // frames: a whole gun takes long enough to be felt as a stutter.
 let queue=null,job=null
 function step(){
  if(!queue){if(!now(propIndex))return;queue=gunIds.slice()}
  if(queue.length)queue=queue.filter(i=>!ready.has(i))
  if(!queue.length)return
  const held=queue.includes(propIndex),end=performance.now()+(state==='play'?held?5:2:$('pvpRoom').hidden?20:9)
  do{
   if(!job){const i=held&&!ready.has(propIndex)?propIndex:queue.find(i=>!ready.has(i)&&hosts(i));if(i===undefined)return;job={i,it:ageing(i)}}
   if(job.it.next().done)job=null
  }while(performance.now()<end)
 }
 // A gun built with other parts, aged as the rest are.
 const age=g=>survey(g,bodies(g))
 return {age,fade,coat,bare,pattern,now,step,light,sky,studio:studioLight,coated,survey,surveying,kinds,get left(){return queue?queue.length:gunIds.length}}
})()
