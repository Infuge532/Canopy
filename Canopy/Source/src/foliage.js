// Leaves the way a camera sees them. Three things made the old plants read as
// drawn: too few leaves, each too big; undersides that went black; and leaflets
// that thinned away to bare stems a few metres off.
//
// - Trees carry sprays: a card with a twig and some twenty small leaves, painted
//   once from the scanned leaf atlas, set where the scan has its leaves. A spray
//   is four triangles, so a full crown costs a fifth of the old sparse one.
// - Every plant is lit by the crown it belongs to, not by which way one leaf
//   happens to face, and the sun comes through it when it stands behind.
// - Cut-outs keep their coverage as they shrink with distance.
const Foliage=(()=>{
 const sun={value:new T.Color(0,0,0)},SIZE=1024,CELL=512
 // Leaf outlines in the atlas, as fractions: left, top, right, bottom (stem end).
 const LEAF=[[.012,.018,.148,.4],[.163,.018,.342,.392],[.36,.03,.488,.362],[.514,.048,.65,.364],[.69,.018,.82,.416],[.014,.628,.186,.955],[.212,.575,.356,.995],[.42,.598,.564,.995]]
 let sheets=null
 const dice=n=>{let s=n*7919+17;return (a=0,b=1)=>a+(b-a)*((s=s*16807%2147483647)/2147483647)}
 const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}

 // One leaf cut out of the atlas, with its own soft edge.
 let cutLeaves=null
 function cutouts(){
  if(cutLeaves)return cutLeaves
  const d=maps.island_tree_01_leaves_diff_1k.image,a=maps.island_tree_01_alpha.image
  return cutLeaves=LEAF.map(([x0,y0,x1,y1])=>{
   const w=160,h=Math.round(160*(y1-y0)/(x1-x0)),c=canvas(w,h),k=canvas(w,h),soft={willReadFrequently:true},q=c.getContext('2d',soft),r=k.getContext('2d',soft)
   q.drawImage(d,x0*d.width,y0*d.height,(x1-x0)*d.width,(y1-y0)*d.height,0,0,w,h)
   r.drawImage(a,x0*a.width,y0*a.height,(x1-x0)*a.width,(y1-y0)*a.height,0,0,w,h)
   const p=q.getImageData(0,0,w,h),m=r.getImageData(0,0,w,h).data
   for(let i=0;i<p.data.length;i+=4)p.data[i+3]=m[i]
   q.putImageData(p,0,0);return c})
 }
 // Four sprays on one sheet: colour, outline and which way each leaf leans.
 function paint(){
  if(sheets)return sheets
  const leaves=cutouts(),col=canvas(SIZE),cut=canvas(SIZE),nor=canvas(SIZE),[c,k,n]=[col,cut,nor].map(e=>e.getContext('2d')),r=dice(5)
  c.fillStyle='#39451f';c.fillRect(0,0,SIZE,SIZE);k.fillStyle='#000';k.fillRect(0,0,SIZE,SIZE);n.fillStyle='rgb(128,128,255)';n.fillRect(0,0,SIZE,SIZE)
  const white=leaves.map(l=>{const o=canvas(l.width,l.height),g=o.getContext('2d');g.drawImage(l,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);return o})
  for(let v=0;v<4;v++){
   const ox=v%2*CELL,oy=(v>>1)*CELL,all=[]
   for(const g of [c,k,n]){g.save();g.beginPath();g.rect(ox+3,oy+3,CELL-6,CELL-6);g.clip()}
   // A bent stem with side shoots; leaves stand off it in turn.
   const stem=(x,y,a,len,w,deep)=>{const pts=[];let X=x,Y=y,A=a;const step=len/12
    for(let i=0;i<12;i++){pts.push([X,Y,A]);A+=r(-.13,.13);X+=cos(A)*step;Y+=sin(A)*step}
    for(const [g,s] of [[c,'#4c4327'],[k,'#fff']]){g.strokeStyle=s;g.lineCap='round';pts.slice(1).forEach((p,i)=>{g.lineWidth=max(1.6,w*(1-i/14));g.beginPath();g.moveTo(pts[i][0],pts[i][1]);g.lineTo(p[0],p[1]);g.stroke()})}
    pts.forEach(([px,py,pa],i)=>{if(i<2&&deep===0)return;const side=i%2?1:-1
     if(deep===0&&i>2&&i%2===0&&i<11)stem(px,py,pa+side*r(.55,.95)*(i%4?1:-1),len*r(.34,.5),w*.55,1)
     else all.push([px,py,pa+side*r(.45,1.15),r(66,104)*(1-.25*deep)])
     if(i===11)all.push([px,py,pa,r(70,100)])})}
   stem(ox+CELL/2,oy+CELL-6,-PI/2,CELL*.72,7,0)
   // Undermost first, and darker.
   all.sort(()=>r()-.5).forEach(([x,y,a,L],i)=>{const t=i/all.length,j=(r()*8)|0,img=leaves[j],h=L,w=L*img.width/img.height*r(.85,1.05),lit=.5+.56*t+r(-.06,.06)
    c.save();c.translate(x,y);c.rotate(a+PI/2);c.filter=`brightness(${lit.toFixed(2)}) saturate(${r(.62,.86).toFixed(2)})`;c.drawImage(img,-w/2,-h,w,h);c.restore()
    k.save();k.translate(x,y);k.rotate(a+PI/2);k.drawImage(white[j],-w/2,-h,w,h);k.restore()
    // Folded along the midrib, and tipped as a whole.
    const o=canvas(img.width,img.height),g=o.getContext('2d'),tx=r(-.42,.42),ty=r(-.42,.42),fold=.4,ca=cos(a+PI/2),sa=sin(a+PI/2)
    const tone=s=>{let X=tx+s*fold*ca,Y=ty+s*fold*sa;const l=hypot(X,Y,1);return `rgb(${128+127*X/l|0},${128-127*Y/l|0},${128+127/l|0})`}
    g.drawImage(img,0,0);g.globalCompositeOperation='source-in';const f=g.createLinearGradient(0,0,o.width,0);f.addColorStop(0,tone(-1));f.addColorStop(.48,tone(-.35));f.addColorStop(.52,tone(.35));f.addColorStop(1,tone(1));g.fillStyle=f;g.fillRect(0,0,o.width,o.height)
    n.save();n.translate(x,y);n.rotate(a+PI/2);n.drawImage(o,-w/2,-h,w,h);n.restore()})
   for(const g of [c,k,n])g.restore()
  }
  const tex=(e,s)=>{const t=new T.CanvasTexture(e);t.colorSpace=s?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t}
  return sheets={map:tex(col,true),alphaMap:tex(cut),normalMap:tex(nor)}
 }

 // ---------- the light in leaves
 // up: how far the shading turns toward the sky, away from the leaf's own face.
 function wire(mat,{up=.5,crown=false,through=1}={}){
  if(mat.userData.leafy)return mat
  mat.userData.leafy=true;mat.alphaToCoverage=true
  const base=mat.onBeforeCompile,key=mat.customProgramCacheKey?.bind(mat)
  mat.onBeforeCompile=function(s,r){base?.call(this,s,r)
   s.uniforms.leafSun=sun;s.uniforms.leafRay=canopySun
   s.fragmentShader='uniform vec3 leafSun,leafRay;\n'+s.fragmentShader
   if(!s.fragmentShader.includes('#include <shadowmask_pars_fragment>'))s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
   s.fragmentShader=s.fragmentShader
    // Small cut-outs average to nothing as they shrink; give back what is lost.
    .replace('#include <alphatest_fragment>',`
     #ifdef USE_ALPHAMAP
     {vec2 e=vAlphaMapUv*float(textureSize(alphaMap,0).x);float lod=.5*log2(max(dot(dFdx(e),dFdx(e)),dot(dFdy(e),dFdy(e))));diffuseColor.a*=1.+.34*clamp(lod,0.,5.);}
     #endif
     #include <alphatest_fragment>`)
    .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
     {vec3 sky=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
     normal=normalize(${crown?'normalize(vNormal)':`mix(normal,sky,${up.toFixed(2)})`}+sky*.12);
     #ifdef USE_NORMALMAP_TANGENTSPACE
      tbn[2]=normal;
     #endif
     }`)
    // A leaf turned from the eye would mirror the whole sky; real ones are dull
    // on that side, and only faintly waxy on the other.
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     {vec3 eye=normalize(vViewPosition);float facing=dot(normal,eye);normal=normalize(normal+eye*max(0.,.3-facing));}`)
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n material.specularColor*=.16;')
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     {vec3 ray=normalize((viewMatrix*vec4(leafRay,0.)).xyz);
     float behind=max(0.,dot(-geometryViewDir,ray)),thin=.16+.24*max(0.,-dot(normal,ray))+1.05*pow(behind,5.);
     // Skylight comes through a leaf as well, greener than it went in.
     reflectedLight.indirectDiffuse*=vec3(1.3,1.5,.82);reflectedLight.directDiffuse*=vec3(1.08,1.16,.84);
     reflectedLight.directDiffuse+=RECIPROCAL_PI*pow(diffuseColor.rgb,vec3(.86))*vec3(1.05,1.16,.42)*leafSun*thin*getShadowMask()*${through.toFixed(2)};}`)
  }
  mat.customProgramCacheKey=()=>(key?key():'')+'leaf'+up+crown+through
  return mat
 }

 // ---------- sprays on a scanned tree
 let sprayMat=null
 function sprays(){
  if(sprayMat)return sprayMat
  const t=paint(),m=std(0xffffff,{...t,side:T.DoubleSide,alphaTest:.42,roughness:.62,vertexColors:true,envMapIntensity:.8})
  m.normalScale.set(.8,.8)
  m.onBeforeCompile=s=>{wireCanopy(s)
   s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n if(length(vViewPosition)<.28)discard;')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.5,canopyAir.y);diffuseColor.rgb*=1.-.16*canopyAir.y;')
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+canopyBend('smoothstep(.02,.41,length(position))'))}
  return sprayMat=wire(m,{crown:true,through:1.1})
 }
 // `count` sprays of `size` for the leaves of one scanned crown (8 corners a
 // leaf, stem end last), evenly over the places where the scan has leaves.
 function crownOf(src,count,size,salt){
  const p=src.attributes.position,n=src.attributes.normal,total=Math.floor(p.count/8),r=dice(salt),a=new V(),b=new V(),mid=new V(),box=new T.Box3().setFromBufferAttribute(p),c=box.getCenter(new V()),half=box.getSize(new V()).multiplyScalar(.5)
  c.y-=half.y*.25
  const picks=[...Array(total).keys()].map(i=>[r(),i]).sort((x,y)=>x[0]-y[0]).map(e=>e[1]),near=new Map(),gap=size*.36,cell=v=>Math.round(v.x/gap)+','+Math.round(v.y/gap)+','+Math.round(v.z/gap),chosen=[],spare=[]
  for(const i of picks){a.set(0,0,0);for(let k=0;k<8;k++)a.add(b.fromBufferAttribute(p,i*8+k));a.multiplyScalar(.125);const key=cell(a);if(near.has(key)){spare.push(i);continue}near.set(key,1);chosen.push(i)}
  const list=[...chosen,...spare].slice(0,count),P=[],N=[],U=[],C=[],I=[],dir=new V(),side=new V(),face=new V(),out=new V(),q=new V(),nn=new V()
  list.forEach((i,j)=>{
   mid.set(0,0,0);for(let k=0;k<8;k++)mid.add(b.fromBufferAttribute(p,i*8+k));mid.multiplyScalar(.125)
   out.copy(mid).sub(c).divide(half);const rim=min(1,out.length());out.normalize()
   // It reaches outward and up, and hangs a little at the tip.
   dir.fromBufferAttribute(p,i*8+7).sub(b.fromBufferAttribute(p,i*8)).normalize().multiplyScalar(.5).addScaledVector(out,.9).add(b.set(r(-.4,.4),r(-.1,.45),r(-.4,.4))).normalize()
   face.fromBufferAttribute(n,i*8).add(b.set(r(-.5,.5),r(.2,.9),r(-.5,.5)));face.addScaledVector(dir,-face.dot(dir)).normalize();side.crossVectors(dir,face)
   const s=size*r(.78,1.25),v=j%4,u0=v%2*.5,v0=1-(v>>1)*.5-.5,base=P.length/3,shade=mix(.62,1.06,smooth((rim-.3)/.6))*(.82+.18*clamp((mid.y-box.min.y)/(2*half.y)))*r(.86,1.1),warm=r(-.05,.07)
   for(let row=0;row<3;row++)for(const e of [-1,1]){
    const t=row/2;q.copy(mid).addScaledVector(dir,(t-.42)*s).addScaledVector(side,e*s*.5).addScaledVector(face,-.16*s*t*t-.05*s);q.y-=.1*s*t*t
    P.push(q.x,q.y,q.z);nn.copy(q).sub(c).divide(half).normalize().multiplyScalar(.8).addScaledVector(face,.35);nn.y+=.3;nn.normalize();N.push(nn.x,nn.y,nn.z)
    U.push(u0+(e*.5+.5)*.5,v0+t*.5);C.push(shade*(1+warm),shade,shade*(1-warm))}
   for(let k=0;k<2;k++){const f=base+k*2;I.push(f,f+1,f+2,f+2,f+1,f+3)}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3))
  g.setIndex(I);g.userData.full=src
  // Far off, two flat halves do for the bend.
  const far=[];for(let i=0;i<I.length;i+=12){const f=i/2;far.push(f,f+1,f+4,f+4,f+1,f+5)}
  g.coarse=new T.BufferGeometry();g.coarse.attributes=g.attributes;g.coarse.setIndex(far)
  return g
 }
 // Called once, when the scans have been unpacked and before anything is planted.
 function dress(){
  for(const [k,count,size] of [[1,1700,.52],[2,1300,.46],[3,1050,.36]]){const g=scanGeo['island_tree_0'+k];if(g?.[1]&&!g[1].userData.full)g[1]=crownOf(g[1],count,size,k)}
 }
 // The sun as the leaves see it; called with the rest of the canopy each frame.
 const light=from=>sun.value.copy(from.color).multiplyScalar(from.intensity)
 // ---------- creepers and fallen leaves, painted from the scanned leaves
 function creeper(W=512,H=1024){
  const L=cutouts(),e=canvas(W,H),c=e.getContext('2d'),r=dice(31)
  for(let pass=0;pass<2;pass++)for(let s=0;s<13;s++){let x=20+s*(W-40)/12+r(-10,10),y=-8;const len=H*r(.38,.97)*(pass?1:.8);c.strokeStyle=pass?'#3b3520':'#262313';c.lineWidth=r(2,4);let turn=r(-.3,.3)
   while(y<len){const px=x,py=y;y+=11;turn+=r(-.16,.16);turn*=.93;x+=turn*9;x=clamp(x,16,W-16);c.beginPath();c.moveTo(px,py);c.lineTo(x,y);c.stroke()
    for(const side of [-1,1]){if(r()<.24)continue;const l=L[(r()*8)|0],h=r(30,52)*(1-.35*y/H),w=h*l.width/l.height*1.15;c.save();c.translate(x,y);c.rotate(PI+side*r(-.95,-.2));c.filter=`brightness(${(pass?r(.66,1.02):r(.36,.55)).toFixed(2)}) saturate(${r(.55,.82).toFixed(2)})`;c.drawImage(l,-w/2,-h,w,h);c.restore()}}}
  return spread(e,'#2f3a1b')
 }
 // Fallen leaves, brown and curled, thick in the middle or strewn evenly.
 function fallen(size,n,heap,seed=61){
  const L=cutouts(),e=canvas(size),c=e.getContext('2d'),r=dice(seed)
  for(let i=0;i<n;i++){const a=r(0,TAU),d=size*.47*sqrt(r())*(heap?.45+.55*r():1),x=heap?size/2+cos(a)*d:r(0,size),y=heap?size/2+sin(a)*d:r(0,size),l=L[(r()*8)|0],h=size*r(.034,.066),w=h*l.width/l.height*r(.6,1.05)
   c.save();c.translate(x,y);c.rotate(r(0,TAU));c.filter='brightness(.2) blur(2px)';c.globalAlpha=.5;c.drawImage(l,-w/2+2,-h/2+3,w,h);c.globalAlpha=1
   c.filter=`sepia(${r(.45,.95).toFixed(2)}) saturate(${r(.5,1.15).toFixed(2)}) hue-rotate(${r(-26,4)|0}deg) brightness(${(r(.95,2.3)*(.75+.25*i/n)).toFixed(2)})`;c.drawImage(l,-w/2,-h/2,w,h);c.restore()}
  return spread(e,'#5a4226')
 }
 // A mat of moss: thousands of little cushions, thick in the middle and broken
 // into tufts at the edge, with soil showing between them.
 function moss(N=512){
  const r=dice(97),H=new Float32Array(N*N),K=new Float32Array(N*N),lobes=[...Array(9)].map(()=>[r(.3,.7)*N,r(.3,.7)*N,r(.12,.27)*N])
  const thick=(x,y)=>{let k=0;for(const l of lobes)k=max(k,1-hypot(x-l[0],y-l[1])/l[2]);return k-1.6*max(0,hypot(x/N-.5,y/N-.5)-.36)}
  for(let i=0;i<13000;i++){const x=r(4,N-4),y=r(4,N-4),k=thick(x,y);if(k<.015||r()>.12+3*k)continue
   const w=r(2,6.5)*(.75+.5*max(0,k)),top=r(.45,1)*(.6+.4*max(0,k)),tone=r(.55,1.25)
   for(let j=max(0,y-w|0);j<=min(N-1,y+w);j++)for(let q=max(0,x-w|0);q<=min(N-1,x+w);q++){const d=hypot(q-x,j-y)/w;if(d>=1)continue;const h=top*sqrt(1-d*d),n=j*N+q;if(h>H[n]){H[n]=h;K[n]=tone}}}
  const make=(fn,s)=>{const e=canvas(N),c=e.getContext('2d'),I=c.createImageData(N,N);fn(I.data);c.putImageData(I,0,0);const x=new T.CanvasTexture(e);x.colorSpace=s?T.SRGBColorSpace:T.NoColorSpace;x.anisotropy=8;return x},at=(x,y)=>H[clamp(y,0,N-1)*N+clamp(x,0,N-1)]
  return {map:make(D=>{for(let k=0;k<N*N;k++){const v=(.62+.45*H[k])*(K[k]||.75)*r(.86,1.12);D[k*4]=132*v;D[k*4+1]=142*v;D[k*4+2]=70*v;D[k*4+3]=255}},true),
   alphaMap:make(D=>{for(let k=0;k<N*N;k++){const x=k%N,y=k/N|0;D[k*4]=D[k*4+1]=D[k*4+2]=235*smooth(clamp((H[k]+at(x-2,y)+at(x+2,y)+at(x,y-2)+at(x,y+2))/1.5));D[k*4+3]=255}}),
   normalMap:make(D=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=(y*N+x)*4,a=(at(x-1,y)-at(x+1,y))*1.7,b=(at(x,y+1)-at(x,y-1))*1.7,l=hypot(a,b,1);D[k]=127.5+127.5*a/l;D[k+1]=127.5+127.5*b/l;D[k+2]=127.5+127.5/l;D[k+3]=255}})}
 }
 // Colour runs on under the edges, so a leaf far off has no dark outline.
 function spread(e,under){const o=canvas(e.width,e.height),k=canvas(e.width,e.height),c=o.getContext('2d'),q=k.getContext('2d');c.fillStyle=under;c.fillRect(0,0,o.width,o.height);c.filter='blur(6px)';c.drawImage(e,0,0);c.filter='none';c.drawImage(e,0,0)
  q.drawImage(e,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#fff';q.fillRect(0,0,k.width,k.height);q.globalCompositeOperation='destination-over';q.fillStyle='#000';q.fillRect(0,0,k.width,k.height)
  const t=(e,s)=>{const x=new T.CanvasTexture(e);x.colorSpace=s?T.SRGBColorSpace:T.NoColorSpace;x.anisotropy=8;return x};return {map:t(o,true),alphaMap:t(k)}}
 return {creeper,fallen,moss,dress,wire,sprays,light,paint}
})()
