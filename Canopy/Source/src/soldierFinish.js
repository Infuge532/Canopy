// Close-up finish for story soldiers. Opt in with "finish":"close" in
// data/characters/story.json. It changes materials and the silhouette of the
// headwear only, so skeleton, clips, hit zones, gore and ragdolls are shared.
const SoldierFinish=(()=>{
 const uses=p=>p?.finish==='close'
 // Hair is only trimmed where a helmet or cap hides the rest of it.
 const covered=p=>['type90','cap','bare','netted','canvas'].includes(p?.gear?.helmet)
 const NOISE=`
  varying vec3 finishRest;
  float fHash(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float fNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
   return mix(mix(mix(fHash(i),fHash(i+vec3(1,0,0)),f.x),mix(fHash(i+vec3(0,1,0)),fHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(fHash(i+vec3(0,0,1)),fHash(i+vec3(1,0,1)),f.x),mix(fHash(i+vec3(0,1,1)),fHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fFbm(vec3 p){return .55*fNoise(p)+.29*fNoise(p*2.07+3.1)+.16*fNoise(p*4.3+7.7);}
  float fFine3(vec3 p){return fFbm(p*160.);}
  vec3 fBump(vec3 view,vec3 n,vec2 slope,float face){
   vec3 sx=dFdx(view),sy=dFdy(view),a=cross(sy,n),b=cross(n,sx);float d=dot(sx,a)*face;
   return normalize(abs(d)*n-sign(d)*(slope.x*a+slope.y*b));}
 `
 function extend(m,key,edit,at=[0,0,0]){
  if(at.some(Boolean))key+='@'+at
  const before=m.onBeforeCompile
  m.customProgramCacheKey=()=>'soldierFinish/'+key
  m.onBeforeCompile=(s,r)=>{
   before?.call(m,s,r)
   s.vertexShader='varying vec3 finishRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfinishRest=position+vec3('+at.map(v=>v.toFixed(4))+');')
   edit(s)
  }
  return m
 }
 function swap(s,from,to){
  if(!s.fragmentShader.includes(from))throw Error('Soldier finish lost its anchor: '+from.slice(0,60))
  s.fragmentShader=s.fragmentShader.replace(from,()=>to)
 }

 // --- Skin: the resident's own 2K map, lips on the modelled lips, warm
 // shadow edge, oily T-zone, pores, sweat and a little jungle dirt.
 const skins=new Map()
 // The crease between the lips is the darkest baked spot on the midline.
 function crease(g){
  const p=g.attributes.position,c=g.attributes.color;let best=9,y=1.5368
  if(c)for(let i=0;i<p.count;i++)if(abs(p.getX(i))<.0035&&p.getZ(i)>.085&&abs(p.getY(i)-1.54)<.02&&c.getX(i)<best){best=c.getX(i);y=p.getY(i)}
  return y*1000+.8
 }
 function skin(m,id,g,p){
  const lipLine=crease(g)
  extend(m,'skin',s=>{
   s.uniforms.finishLip={value:lipLine};s.uniforms.finishHair={value:new T.Color(p?.face?.hair||'#26221f').multiplyScalar(.55).addScalar(.012)}
   swap(s,'float mouth=length(vec2(mm.x*.036,(mm.y-1547.)*.082));','float bow=1.6*exp(-pow((abs(mm.x)-6.)*.22,2.))-.045*abs(mm.x);float mouth=length(vec2(mm.x*.039,(mm.y-finishLip-bow)*(mm.y>finishLip?.104:.094)));')
   swap(s,'mix(diffuseColor.rgb,vec3(natural)*vec3(1.24,.85,.78),lips*.62)','mix(diffuseColor.rgb,vec3(natural)*vec3(1.33,.80,.71),lips*.34)')
   swap(s,'vec3(.39,.32,.295),.85*step(.061,site.z)','vec3(.25,.15,.125),.8*step(.061,site.z)')
   swap(s,'float strand=beardMask.x','float strand=(1.-lips)*beardMask.x')
   s.fragmentShader='uniform float finishLip;uniform vec3 finishHair;\n'+NOISE+s.fragmentShader
   swap(s,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec3 fmm=finishRest*1000.;
    float fFront=smoothstep(30.,72.,fmm.z);
    float fT=fFront*max(exp(-pow(fmm.x/15.,2.))*smoothstep(1545.,1562.,fmm.y),smoothstep(1634.,1650.,fmm.y));
    float fSweat=smoothstep(.56,.78,fFbm(finishRest*vec3(95.,62.,95.)));
    float fPore=fNoise(finishRest*2100.);
    float fNear=1.-smoothstep(.00022,.0009,length(fwidth(finishRest)));
    roughnessFactor=clamp(.60-.15*fT-.12*fSweat*fFront+.10*(fPore-.5)*fNear,.3,.8);
    float fDirt=smoothstep(.50,.80,fFbm(finishRest*vec3(34.,27.,34.)+4.))*(.30+.70*smoothstep(1592.,1530.,fmm.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.47,.39),fDirt*.42);
    // Wet lid margin sits in the shade of the lashes. Brow hair roots.
    float fEye=length(vec2((abs(fmm.x)-32.)/25.,(fmm.y-1612.)/9.5));
    diffuseColor.rgb*=1.-.27*fFront*(1.-smoothstep(.70,.98,fEye));
    float fScalp=smoothstep(1571.,1592.,fmm.y+6.*(fFine3(finishRest)-.5))*(1.-smoothstep(-22.,-4.,fmm.z));
    diffuseColor.rgb=mix(diffuseColor.rgb,finishHair,fScalp*(.66+.2*fPore));
    float fBrow=exp(-pow((fmm.y-1636.+.15*abs(abs(fmm.x)-37.))/5.,2.))*smoothstep(10.,19.,abs(fmm.x))*(1.-smoothstep(48.,62.,abs(fmm.x)));
    diffuseColor.rgb*=1.-fFront*fBrow*vec3(.40,.46,.50);
    float fLip=1.-smoothstep(.8,1.05,length(vec2(fmm.x*.039,(fmm.y-finishLip)*.1)));
    roughnessFactor=mix(roughnessFactor,.43,fLip*fFront);`)
   swap(s,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 q=finishRest*1500.,dx=dFdx(finishRest)*1500.,dy=dFdy(finishRest)*1500.;float h=fNoise(q);
     normal=fBump(-vViewPosition,normal,vec2(fNoise(q+dx)-h,fNoise(q+dy)-h)*.00010*fNear,faceDirection);}`)
   swap(s,'#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {float nl=dot(normal,directionalLights[0].direction);
     float edge=smoothstep(-.32,.04,nl)*(1.-smoothstep(.04,.46,nl));
     reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.034,.010,.005)*edge;}
    #endif`)
  })
  m.bumpScale=.00022
  const slot=skins.get(id)||{id,medium:m.map,native:null,loading:false,seen:-99,materials:new Set()}
  skins.set(id,slot);slot.materials.add(m);m.map=m.bumpMap=slot.native||slot.medium
  return m
 }
 const show=(slot,t)=>{slot.native=t;for(const m of slot.materials)m.map=m.bumpMap=t||slot.medium}
 // Runs with the resident texture budget, since far faces stop updating.
 function sweep(){
  for(const slot of skins.values())if(slot.native&&!(now>=slot.seen&&now-slot.seen<6)){
   const old=slot.native;show(slot,null);old.dispose()
  }
 }
 // Load the sharp map only while that face is close, and give it back later.
 function near(p,id,d2){
  const slot=uses(p)&&skins.get(id)
  if(!slot)return
  if(d2<81)slot.seen=now
  if(d2>=81||slot.native||slot.loading||!DATA.portraits)return
  let used=0;for(const o of skins.values())if(o.native||o.loading)used++
  if(used>=[2,3,5][prefs.detail])return
  slot.loading=true
  texLoader.load('data:image/jpeg;base64,'+DATA.portraits[id],t=>{
   slot.loading=false;preparePortraitMap(t,id);t.anisotropy=8;show(slot,t)
  },undefined,()=>{slot.loading=false;slot.seen=-99})
 }

 function eyes(m){
  return extend(m,'eyes',s=>{
   swap(s,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    #ifdef USE_MAP
    {vec2 fe=vMapUv-(vMapUv.x<.5?vec2(.292,.708):vec2(.708,.292));float fr=length(fe);
     float white=smoothstep(.112,.124,fr);
     float g=dot(diffuseColor.rgb,vec3(.3,.59,.11));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(g)*vec3(.80,.755,.70),white*.75);
     diffuseColor.rgb*=1.-.5*smoothstep(.12,.25,fr);
     diffuseColor.rgb*=1.-.6*exp(-pow((fr-.112)*95.,2.));}
    #endif`)
  })
 }
 // Cut the hairline per pixel, with strands of uneven length.
 function hair(m,p){
  const cap=p?.gear?.helmet==='cap'
  return extend(m,'hair',s=>{
   s.uniforms.finishTop={value:cap?1.64:9}
   s.fragmentShader='uniform float finishTop;\n'+NOISE+s.fragmentShader
   swap(s,'#include <alphatest_fragment>',`#include <alphatest_fragment>
    {float cut=1.598-.024*smoothstep(-.015,-.065,finishRest.z)+.007*fNoise(vec3(finishRest.x*900.,finishRest.y*90.,finishRest.z*900.));
     if(finishRest.y<cut||finishRest.y>finishTop||(finishTop<2.&&finishRest.z<-.02))discard;}`)
  })
 }
 function material(name,m,id,g,p){
  if(name==='Resident')return skin(m,id,g,p)
  if(/^(Crop|Twist)$/.test(name))return covered(p)?hair(m,p):m
  if(name==='Iris')return eyes(m)
  if(name==='Lashes'){m.alphaTest=.63;m.color.setRGB(.10,.08,.065);m.bumpMap=null}
  if(name==='BrowFibers'){m.roughness=.9;m.envMapIntensity=.4}
  return m
 }
 // The source eyeballs lack a wedge beside the nose. Back each one with its
 // own mirror image. Mirrored east is the mirror of west, so gaze still works.
 const balls=new WeakMap()
 function wholeEyes(g){
  if(balls.has(g))return balls.get(g)
  const p=g.attributes.position,uv=g.attributes.uv,n=p.count,centre={}
  for(const side of [-1,1]){
   // Least-squares sphere: |v|^2 = 2c.v + k
   const A=Array.from({length:4},()=>Array(5).fill(0))
   for(let i=0;i<n;i++){
    if(Math.sign(p.getX(i))!==side)continue
    const x=p.getX(i)*100,y=(p.getY(i)-1.612)*100,z=p.getZ(i)*100,row=[2*x,2*y,2*z,1,x*x+y*y+z*z]
    for(let a=0;a<4;a++)for(let b=0;b<5;b++)A[a][b]+=row[a]*row[b]
   }
   for(let a=0;a<4;a++){
    let k=a;for(let j=a+1;j<4;j++)if(abs(A[j][a])>abs(A[k][a]))k=j;
    [A[a],A[k]]=[A[k],A[a]]
    for(let j=0;j<4;j++)if(j!==a){const q=A[j][a]/A[a][a];for(let b=a;b<5;b++)A[j][b]-=q*A[a][b]}
   }
   centre[side]=A[0][4]/A[0][0]/100
  }
  const o=new T.BufferGeometry(),mid=i=>centre[Math.sign(p.getX(i))||1]
  const twice=(a,edit)=>{
   const c=new T.BufferAttribute(new Float32Array(a.count*2*a.itemSize),a.itemSize);c.name=a.name
   for(let i=0;i<n;i++)for(let k=0;k<a.itemSize;k++){c.setComponent(i,k,a.getComponent(i,k));c.setComponent(i+n,k,edit(a.getComponent(i,k),k,i))}
   return c
  }
  const flip=(v,k)=>k?v:-v
  for(const [k,a] of Object.entries(g.attributes)){
   if(/^skin/.test(k))continue
   o.setAttribute(k,twice(a,k==='position'?(v,c,i)=>c===0?2*mid(i)-v:c===2?v-.00012:v:k==='normal'?flip:k==='uv'?(v,c,i)=>c?v:2*(uv.getX(i)<.5?.292:.708)-v:v=>v))
  }
  const idx=g.index?[...g.index.array]:[...Array(n).keys()],more=[]
  for(let i=0;i<idx.length;i+=3)more.push(idx[i]+n,idx[i+2]+n,idx[i+1]+n)
  o.setIndex(idx.concat(more));o.morphTargetsRelative=g.morphTargetsRelative
  const pair={LookEast:'LookWest',LookWest:'LookEast'}
  for(const [k,list] of Object.entries(g.morphAttributes))o.morphAttributes[k]=list.map(a=>{
   const other=list.find(b=>b.name===(pair[a.name]||a.name))||a
   return twice(a,(v,c,i)=>flip(other.getComponent(i,c),c))
  })
  balls.set(g,o);return o
 }
 // A short military cut: nothing below the hairline, close to the skull.
 const cuts=new WeakMap()
 function geometry(name,g,who){
  if(name==='Iris')return wholeEyes(g)
  if(!covered(who)||!/^(Crop|Twist)/.test(name))return g
  if(cuts.has(g))return cuts.get(g)
  const o=g.clone(),p=o.attributes.position,s=name.startsWith('Twist')?.93:.95
  if(name.endsWith('Fiber'))o.setIndex([])
  else for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*s,p.getY(i)>1.70?1.70+(p.getY(i)-1.70)*.6:p.getY(i),p.getZ(i)*s)
  cuts.set(g,o);return o
 }

 // --- Curved (PN) triangles round off a coarse mesh using its own normals.
 const rounded=new WeakMap()
 function round(g,n){
  if(rounded.has(g))return rounded.get(g)
  const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv
  const count=g.index?g.index.count:P.count,at=i=>g.index?g.index.getX(i):i
  const pos=[],nor=[],uv=[],idx=[],v=()=>new V()
  for(let t=0;t<count;t+=3){
   const k=[at(t),at(t+1),at(t+2)]
   const p=k.map(i=>v().fromBufferAttribute(P,i)),m=k.map(i=>v().fromBufferAttribute(N,i).normalize())
   const edge=(a,b)=>p[a].clone().multiplyScalar(2).add(p[b]).addScaledVector(m[a],-p[b].clone().sub(p[a]).dot(m[a])).divideScalar(3)
   const c={b210:edge(0,1),b120:edge(1,0),b021:edge(1,2),b012:edge(2,1),b102:edge(2,0),b201:edge(0,2)}
   const E=v();for(const e of Object.values(c))E.addScaledVector(e,1/6)
   const mid=E.clone().addScaledVector(E.clone().sub(p[0].clone().add(p[1]).add(p[2]).divideScalar(3)),.5)
   const base=pos.length/3,row=(a,b)=>base+a*(n+1)-a*(a-1)/2+b
   for(let a=0;a<=n;a++)for(let b=0;b<=n-a;b++){
    const y=a/n,z=b/n,x=1-y-z,q=v()
    for(const [w,e] of [[x*x*x,p[0]],[y*y*y,p[1]],[z*z*z,p[2]],[3*x*x*y,c.b210],[3*x*y*y,c.b120],[3*y*y*z,c.b021],[3*y*z*z,c.b012],[3*x*z*z,c.b102],[3*x*x*z,c.b201],[6*x*y*z,mid]])q.addScaledVector(e,w)
    const r=v().addScaledVector(m[0],x).addScaledVector(m[1],y).addScaledVector(m[2],z).normalize()
    pos.push(q.x,q.y,q.z);nor.push(r.x,r.y,r.z)
    if(U)uv.push(U.getX(k[0])*x+U.getX(k[1])*y+U.getX(k[2])*z,U.getY(k[0])*x+U.getY(k[1])*y+U.getY(k[2])*z)
    if(a<n&&b<n-a){idx.push(row(a,b),row(a+1,b),row(a,b+1));if(b<n-a-1)idx.push(row(a+1,b),row(a+1,b+1),row(a,b+1))}
   }
  }
  const o=new T.BufferGeometry()
  o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  if(U)o.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  o.setIndex(idx);o.computeBoundingSphere();rounded.set(g,o);return o
 }

 // Lay a net or canvas cover over the steel shell it is worn on.
 const draped=new WeakMap()
 function drape(g,nodes,gap){
  if(draped.has(g))return draped.get(g)
  let shell
  for(const n of nodes)if(n.name==='M1')n.traverse(m=>{if(m.isMesh&&/Parkerized/.test(m.material.name)||m.isMesh&&m.material.userData.finishShell)shell=m.geometry})
  if(!shell)return g
  const base=rounded.get(shell)||shell,P=base.attributes.position.array,I=base.index.array,tris=new Float32Array(I.length*3),cy=.03
  for(let i=0;i<I.length;i++){tris[i*3]=P[I[i]*3];tris[i*3+1]=P[I[i]*3+1]-cy;tris[i*3+2]=P[I[i]*3+2]}
  // Farthest crossing of a ray from inside the helmet.
  function reach(x,y,z){
   let far=0
   for(let i=0;i<tris.length;i+=9){
    const ax=tris[i],ay=tris[i+1],az=tris[i+2],e=tris[i+3]-ax,f=tris[i+4]-ay,h=tris[i+5]-az,j=tris[i+6]-ax,k=tris[i+7]-ay,l=tris[i+8]-az
    const px=y*l-z*k,py=z*j-x*l,pz=x*k-y*j,det=e*px+f*py+h*pz
    if(abs(det)<1e-12)continue
    const u=-(ax*px+ay*py+az*pz)/det;if(u<-1e-4||u>1.0001)continue
    const qx=-(ay*h-az*f),qy=-(az*e-ax*h),qz=-(ax*f-ay*e),v=(x*qx+y*qy+z*qz)/det;if(v<-1e-4||u+v>1.0001)continue
    const t=(j*qx+k*qy+l*qz)/det;if(t>far)far=t
   }
   return far
  }
  const o=g.clone(),p=o.attributes.position,d=new V()
  for(let i=0;i<p.count;i++){
   d.fromBufferAttribute(p,i);d.y-=cy;d.normalize()
   let t=reach(d.x,d.y,d.z)
   for(let n=0;!t&&n<12;n++){d.y+=.03;d.normalize();t=reach(d.x,d.y,d.z)}
   if(t)p.setXYZ(i,d.x*(t+gap),d.y*(t+gap)+cy,d.z*(t+gap))
  }
  o.computeVertexNormals();o.computeBoundingSphere();draped.set(g,o);return o
 }

 // --- Field paint and field cloth, both fixed to the rest pose.
 const made=new Map()
 const once=(key,fn)=>{if(!made.has(key))made.set(key,fn());return made.get(key)}
 const steel=(src,hex)=>once('steel'+src.uuid+hex,()=>{
  const m=src.clone();m.color.setHex(hex);m.userData.finishShell=true;m.metalness=.1;m.roughness=.75;m.envMapIntensity=.7
  return extend(m,'steel',s=>{
   s.fragmentShader=NOISE+s.fragmentShader
   swap(s,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float fBlot=fFbm(finishRest*31.),fFine=fFbm(finishRest*210.);
    float fRim=1.-smoothstep(.0,.032,finishRest.y);
    float fChip=smoothstep(.73-.13*fRim,.77-.13*fRim,fFine*.62+fNoise(finishRest*74.)*.38);
    float fMud=smoothstep(.47,.72,fBlot+.30*fRim)*(.45+.55*fFine);
    diffuseColor.rgb*=.74+.48*fBlot+.14*(fFine-.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.078,.048),fMud*.62);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.115,.095),fChip*.8);
    roughnessFactor=mix(.60+.26*fBlot,.94,fMud);roughnessFactor=mix(roughnessFactor,.45,fChip);`)
   swap(s,'#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.65,fChip);')
   swap(s,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 q=finishRest,dx=dFdx(q),dy=dFdy(q);
     #define fH(p) (.00009*fNoise((p)*420.)+.00042*fNoise((p)*27.))
     float h=fH(q);normal=fBump(-vViewPosition,normal,vec2(fH(q+dx)-h,fH(q+dy)-h),faceDirection);}`)
  })
 })
 const cloth=(src,hex,at)=>once('cloth'+src.uuid+hex+(at||''),()=>{
  const m=src.clone();m.color.setHex(hex);m.roughness=.93;m.metalness=0;m.envMapIntensity=.55
  if('sheen' in m&&m.isMeshPhysicalMaterial)m.sheen=0
  const weave=maps.denim_fabric_norm
  return extend(m,'cloth'+(m.map?1:0)+(m.normalMap?1:0),s=>{
   s.uniforms.finishWeave={value:weave}
   s.fragmentShader='uniform sampler2D finishWeave;\n'+NOISE+`
    // Broad drape runs along the cloth, with tight creases at elbow and waist.
    float fDrape(vec3 p){
     float warp=fNoise(p*9.)*2.4;
     float fold=1.-abs(2.*fNoise(vec3(p.x*17.,p.y*31.,p.z*17.)+warp)-1.);
     float pinch=exp(-pow((p.y-1.16)*9.,2.));
     return .0030*fold*fold+.0034*fNoise(vec3(p.x*8.,p.y*46.,p.z*8.)+warp)*pinch+.0010*fNoise(p*83.);}
   `+s.fragmentShader
   swap(s,'#include <roughnessmap_fragment>',`
    {vec3 p=finishRest;float g=dot(diffuseColor.rgb/max(diffuse,vec3(.001)),vec3(.3,.6,.1));
     float big=fFbm(p*7.),small=fFbm(p*44.),drape=fDrape(p)/.0052;
     diffuseColor.rgb=diffuse*(.60+.40*min(g*1.8,1.))*(.70+.42*big+.14*small);
     diffuseColor.rgb*=.74+.36*clamp(drape,0.,1.);
     float sun=smoothstep(1.36,1.50,p.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(1.16,1.18,1.2),.10+.20*sun*big);
     float sweat=smoothstep(.45,.65,big)*exp(-pow((p.y-1.40)*8.,2.))*smoothstep(.07,.16,abs(p.x));
     diffuseColor.rgb*=1.-.34*sweat;
     float mud=clamp(1.15*(1.-smoothstep(.12,.62,p.y+.16*(big-.5)))*small*1.5+.55*smoothstep(.60,.78,big*.6+small*.45),0.,.8);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.082,.058,.033),mud);}
    #include <roughnessmap_fragment>`)
   swap(s,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 q=finishRest,dx=dFdx(q),dy=dFdy(q);float px=length(dx)+length(dy);
     float h=fDrape(q);vec2 slope=vec2(fDrape(q+dx)-h,fDrape(q+dy)-h)*(1.-smoothstep(.006,.02,px));
     normal=fBump(-vViewPosition,normal,slope,faceDirection);
     vec2 tuv=vec2(q.x+q.z,q.y)*6.5;vec3 tn=texture2D(finishWeave,tuv).xyz*2.-1.;
     normal=normalize(normal+vec3(tn.xy*.34*(1.-smoothstep(.0009,.004,px)),0.));}`)
  },at)
 })
 const leather=src=>once('leather'+src.uuid,()=>{
  // Matte, so the flat brim cannot mirror the bright sky at a low angle.
  const m=new T.MeshLambertMaterial({color:0x2e1d12,side:src.side});m.name=src.name;return m})
 // Called once the shared wardrobe has fitted the pieces.
 function clothe(a,p,w){
  if(!uses(p)||p.gear?.helmet==='flight')return
  const i=p.index||0,guard=p.role==='guard'
  const blue={tone:[0x3d66a6,0x35598f,0x4a72a8][i%3],trouser:[0x365a94,0x3a5c8c,0x32548a][(i+(i>2?1:0))%3],strap:i%2?0x453a2c:0x4a3d2b,cap:[0x30507f,0x2b4770][i%4>1?1:0]}
  // Allies keep the dye the wardrobe already chose for them.
  const own=(m,k)=>guard?blue[k]:k==='strap'?m.color.clone().multiplyScalar(.6).getHex():m.color.getHex()
  for(const node of w.nodes){
   const onHead=/^(Type90|FieldCap|M1|Net|Cover)$/.test(node.name)
   const at=node.name==='Flap'?[0,1.474,-.28]:onHead?[0,1.62,0]:undefined
   node.traverse(n=>{
    if(!n.isMesh)return
    const kind=n.material.name
    if(kind==='Parkerized enamel'){n.geometry=round(n.geometry,3);n.material=steel(n.material,guard?0x454a30:0x4b5036)}
    else if(node.name==='Net')n.geometry=drape(n.geometry,w.nodes,.0021)
    else if(kind==='HBT'){if(node.name==='Cover')n.geometry=drape(round(n.geometry,3),w.nodes,.0030);n.material=cloth(n.material,own(n.material,'tone'),at)}
    else if(kind==='Webbing'&&node.name==='FieldCap'){n.geometry=round(n.geometry,3);n.material=cloth(n.material,blue.cap,at)}
    else if(kind==='Webbing'&&!onHead)n.material=cloth(n.material,own(n.material,'strap'),at)
    else if(kind==='Horsehide'&&node.name==='FieldCap')n.material=leather(n.material)
   })
   // Lift the steel off the brows. Net and cover ride on the rounded shell.
   if(/^(Type90|M1|Net|Cover)$/.test(node.name)){
    node.position.y+=node.name==='Type90'?.0125:.015;node.position.z+=.004;node.rotation.x=max(node.rotation.x,.075)
   }
  }
  const suit=a.webbing,slots=suit?.userData.slots||[]
  slots.forEach((k,i)=>{if((k==='Object_107'||k==='Object_113')&&suit.material[i].visible)suit.material[i]=cloth(suit.material[i],own(suit.material[i],'trouser'))})
 }
 return {uses,material,geometry,clothe,near,sweep}
})()
