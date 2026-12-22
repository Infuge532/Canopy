// Trees for the island. Every tree on the map is known from the start, so the
// ones close by are real models and all the rest, out to the far shore, are
// small pictures of the same models standing in the same places.
const IsleWoods=(()=>{
 const kinds=[],rows=new Map()
 let list=[],atlas=null,far=null,ready=false
 const eye=new T.Vector3(1e6,0,0)

 // ---------- palm and cedar, built once each
 function leafMap(kind){
  const map=canvasTex(256,1024,(p,W,H)=>{
   p.clearRect(0,0,W,H);p.lineCap='round'
   if(kind==='palm'){
    const n=74
    for(let i=0;i<n;i++)for(const s of [-1,1]){
     const t=(i+.5*rnd())/n,y=H-t*H*.985-4,reach=W*.49*Math.pow(sin(PI*(.1+.86*t)),.55),drop=reach*(.62+.2*rnd())
     const g=p.createLinearGradient(W/2,y,W/2+s*reach,y-drop)
     const v=choose([0,12,-10,22]);g.addColorStop(0,`rgb(${92+v},${116+v},${46+v*.4})`);g.addColorStop(.75,`rgb(${108+v},${138+v},${54+v*.4})`);g.addColorStop(1,`rgb(${150+v},${146+v},${80})`)
     p.fillStyle=g;const w=8.6*(1-.35*t)
     p.beginPath();p.moveTo(W/2,y+w*.6);p.quadraticCurveTo(W/2+s*reach*.6,y-drop*.35+w*.5,W/2+s*reach,y-drop);p.quadraticCurveTo(W/2+s*reach*.5,y-drop*.5-w*.4,W/2,y-w*.6);p.fill()
    }
    p.strokeStyle='#a39a56';p.lineWidth=9;p.beginPath();p.moveTo(W/2,H);p.lineTo(W/2,8);p.stroke()
    p.strokeStyle='#6d7436';p.lineWidth=3;p.beginPath();p.moveTo(W/2+4,H);p.lineTo(W/2+3,8);p.stroke()
   }else{
    const sprig=(x,y,a,l,w)=>{
     const dx=sin(a),dy=-cos(a);p.strokeStyle='#4a3b26';p.lineWidth=w;p.beginPath();p.moveTo(x,y);p.lineTo(x+dx*l,y+dy*l);p.stroke()
     for(let k=0;k<l/2.1;k++){const t=k*2.1/l,X=x+dx*l*t,Y=y+dy*l*t;for(const s of [-1,1]){const b=a+s*(.72+.3*rnd()),q=(14+9*rnd())*(1-.45*t);const v=rnd()*34;p.strokeStyle=`rgb(${48+v},${82+v},${50+v*.7})`;p.lineWidth=2.6;p.beginPath();p.moveTo(X,Y);p.lineTo(X+sin(b)*q,Y-cos(b)*q);p.stroke()}}
    }
    for(let i=0;i<30;i++)for(const s of [-1,1]){const t=.03+.95*(i+rnd()*.5)/30;sprig(W/2,H-t*H,s*(1.02-.3*t),W*.5*Math.pow(sin(PI*(.16+.8*t)),.6),3)}
    sprig(W/2,H,0,H*.97,8)
   }
  });map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=8;return map
 }
 // A drooping blade: three points across, folded along the rib.
 function blade(o,at,dir,len,width,droop,fold,tint,steps){
  const p=at.clone(),d=dir.clone().normalize(),side=new V().crossVectors(d,upAxis).normalize(),base=o.p.length/3
  for(let i=0;i<=steps;i++){
   const t=i/steps,up=new V().crossVectors(side,d).normalize(),w=width*(i===steps?.35:1)
   for(const k of [-1,0,1]){
    const q=p.clone().addScaledVector(side,k*w).addScaledVector(up,-abs(k)*w*fold)
    o.p.push(q.x,q.y,q.z);o.uv.push(.5+k*.5,t);const n=up.clone().multiplyScalar(.55).addScaledVector(upAxis,.7).addScaledVector(side,k*.35).normalize();o.n.push(n.x,n.y,n.z);const s=.72+.34*t;o.c.push(tint.r*s,tint.g*s,tint.b*s)
   }
   if(i<steps){const a=base+i*3;for(const k of [0,1])o.i.push(a+k,a+k+3,a+k+1,a+k+1,a+k+3,a+k+4)}
   p.addScaledVector(d,len/steps);d.y-=droop/steps;d.normalize()
  }
 }
 const open=()=>({p:[],n:[],uv:[],c:[],i:[]})
 function close(o){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(o.c,3));g.setIndex(o.i);return g}
 function trunk(path,radius,repeat){ // a tube through the points
  const n=path.length,K=9,p=[],uv=[],ids=[]
  for(let i=0;i<n;i++)for(let k=0;k<=K;k++){const a=k*TAU/K,r=radius(i/(n-1));p.push(path[i].x+cos(a)*r,path[i].y,path[i].z+sin(a)*r);uv.push(k/K*2,i/(n-1)*repeat)}
  for(let i=0;i<n-1;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k;ids.push(a,a+K+1,a+1,a+1,a+K+1,a+K+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g
 }
 function palm(v){
  const H=[7.6,6.1,9.4][v],lean=[1.1,2.1,.5][v],path=[]
  for(let i=0;i<=11;i++){const t=i/11;path.push(new V(lean*t*t,H*t-.25*(1-t),.18*sin(t*4+v)*t))}
  const top=path[11],o=open(),green=color(0xffffff),dead=color(0xd6a860)
  for(let i=0;i<19;i++){
   const a=i*2.39996+v,lift=1.25-1.75*i/18,old=i>16
   blade(o,top.clone().add(new V(0,.02,0)),new V(cos(a),lift,sin(a)),(3.35-.5*abs(i/18-.45))*(old?.85:1),old?.34:.56,1.15+.55*rnd(),old?.9:.42,old?dead:green,7)
  }
  const nuts=[];for(let i=0;i<6;i++){const g=new T.SphereGeometry(.13,8,6);g.translate(top.x+.2*cos(i*1.1),top.y-.16-.05*(i%2),top.z+.2*sin(i*1.1));nuts.push(g)}
  return {wood:merge([trunk(path,t=>.13+.17*Math.exp(-t*9)+.02*sin(t*60)*(1-t),9),...nuts].map(g=>{const c=g.index?g.toNonIndexed():g;return c})),leaf:close(o)}
 }
 function cedar(v){
  const H=[11.5,14.5][v],path=[],o=open()
  for(let i=0;i<=8;i++){const t=i/8;path.push(new V(.12*sin(t*3+v)*t,H*t-.3*(1-t),.1*cos(t*2.4)*t))}
  const rings=v?19:15
  for(let r=0;r<rings;r++){
   const t=r/(rings-1),y=H*(.16+.81*t),n=r>rings-3?4:7,l=((v?2.0:2.35)*Math.pow(1-t,.8)+.42)*(.8+.42*rnd())
   for(let i=0;i<n;i++){if(t<.75&&rnd()<.13)continue;const a=i*TAU/n+r*1.13+rnd()*.8,tone=color(choose([0x9fb184,0x8ba273,0x7a9168,0xb0ba8a]));blade(o,new V(0,y+rnd()*.6-.2,0),new V(cos(a),-.06+.62*t+.2*rnd(),sin(a)),l*(.62+.62*rnd()),l*.34+.14,.95,.3,tone,4)}
  }
  blade(o,new V(0,H*.93,0),new V(.05,1,0),1.3,.35,.05,.2,color(0xffffff),2)
  return {wood:trunk(path,t=>.29*(1-t)+.03+.13*Math.exp(-t*14),6),leaf:close(o)}
 }
 function sway(mat){
  mat.onBeforeCompile=s=>{
   s.uniforms.gust=leavesTime
   s.vertexShader='uniform float gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
float phase=gust*1.15+(modelMatrix*instanceMatrix[3]).x*.21+position.y*.3;
float tipping=uv.y*uv.y;
transformed.y+=tipping*.11*sin(phase*1.7+position.x*1.3+position.z);
transformed.x+=(.035*tipping+.0016*position.y*position.y*.5)*sin(phase);`)
  };mat.customProgramCacheKey=()=>'isle-leaf';return mat
 }
 function prepare(){
  const saved=seed;seed=77123
  for(const k of [1,2,3])kinds.push({set:scanGeo['island_tree_0'+k].map(g=>[...batches.keys()].find(b=>b.geo===g)),tints:[0xa7a58b,0xa8bf88,0xa7a58b]})
  const pm=leafMap('palm'),cm=leafMap('cedar')
  const palmBark=std(0xd8c7a6,{map:maps.palm_tree_bark,roughness:.95}),cedarBark=std(0xb09a86,{map:maps.bark_brown_02,normalMap:maps.bark_brown_02_norm,roughness:.95})
  const leaf=(map,e)=>sway(new T.MeshStandardMaterial({map,alphaTest:.42,side:T.DoubleSide,vertexColors:true,roughness:.62,emissive:e}))
  const pl=leaf(pm,0x0b1004),cl=leaf(cm,0x050a05)
  const make=(g,bark,lm)=>{const a=batch(g.wood,bark),b=batch(g.leaf,lm);a.timber='trunk';a.surface='wood';b.timber=true;return [a,b]}
  for(const v of [0,1,2])kinds.push({set:make(palm(v),palmBark,pl),tints:[0xffffff,0xffffff]})
  for(const v of [0,1])kinds.push({set:make(cedar(v),cedarBark,cl),tints:[0xffffff,0xffffff]})
  seed=saved
 }

 // ---------- where they stand
 function plant(){
  const lo=Math.floor((ISLE.x-ISLE.half)/26),hi=Math.floor((ISLE.x+ISLE.half)/26),zi=Math.floor(-ISLE.half/26),zo=Math.floor(ISLE.half/26)
  for(let i=lo;i<=hi;i++)for(let j=zi;j<=zo;j++){
   const cell=[]
   for(let k=0;k<36;k++){
    const r=q=>Isle.hash(i*37+k,j*41-k,q),x=i*26+(k%6+.12+.76*r(1))*26/6,z=j*26+(Math.floor(k/6)+.12+.76*r(2))*26/6
    const f=Isle.trees(x,z);if(r(3)>f*.98)continue
    const h=Isle.height(x,z);if(h<.95||Isle.roadGap(x,z)<2.1||reserved(x,z,1.1)||lotRoad(x,z)<1.6)continue
    const kind=Isle.treeKind(x,z),beach=Isle.sand(x,z)>.35
    let n,s,t
    if(kind===0||beach){n=3+Math.floor(r(4)*3);if(!beach&&r(5)<.25)n=Math.floor(r(6)*3);s=n>2?.82+.42*r(7):1.3+.6*r(7);t=n>2?.84+.4*r(8):1.25+.3*r(8)}
    else if(kind===2){n=6+(r(4)<.45?1:0);s=.72+.5*r(7);t=.75+.45*r(8)}
    else{const giant=f>.68&&r(9)<.1;n=r(4)<.06?3+Math.floor(r(6)*3):Math.floor(r(6)*3);s=n>2?.9+.35*r(7):giant?2.7+.7*r(7):1.3+.95*r(7);t=n>2?.95+.35*r(8):1.2+.36*r(8)}
    cell.push({x,z,n,s,h:n>2?s*t:s*t,a:r(10)*TAU,shade:.8+.36*r(11),warm:r(12)})
   }
   if(cell.length)rows.set(i+','+j,cell)
  }
  list=[...rows.values()].flat()
  for(const t of list)t.y=Isle.height(t.x,t.z)
 }
 const cell=(i,j)=>rows.get(i+','+j)||[]

 // ---------- pictures for the distance
 const CELL=320
 function shoot(){
  const cols=kinds.length,rt=new T.WebGLRenderTarget(CELL*cols,CELL*2,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:8})
  const stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100),keep=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  renderer.setRenderTarget(rt);renderer.setClearColor(0x1c2612,0);renderer.clear()
  kinds.forEach((k,n)=>{
   const box=new T.Box3();stage.clear()
   k.set.forEach((b,i)=>{
    b.geo.computeBoundingBox();box.union(b.geo.boundingBox)
    const src=b.mat,m=new T.MeshBasicMaterial({map:src.map||null,color:src.map?color(k.tints[i]??0xa7a58b):src.color,side:T.DoubleSide,vertexColors:!!src.vertexColors,alphaTest:src.alphaTest?.22:0,alphaMap:src.alphaMap||null})
    const o=new T.Mesh(b.geo,m);o.frustumCulled=false;stage.add(o)
   })
   const w=max(abs(box.min.x),abs(box.max.x),abs(box.min.z),abs(box.max.z))*1.02,y0=max(-.4,box.min.y),y1=box.max.y*1.02
   k.w=w;k.y0=y0;k.y1=y1
   cam.left=-w;cam.right=w;cam.bottom=y0;cam.top=y1;cam.position.set(0,0,50);cam.rotation.set(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
   rt.viewport.set(n*CELL,0,CELL,CELL);renderer.setRenderTarget(rt);renderer.render(stage,cam)
   cam.bottom=-w;cam.top=w;cam.position.set(0,50,0);cam.rotation.set(-PI/2,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
   rt.viewport.set(n*CELL,CELL,CELL,CELL);renderer.setRenderTarget(rt);renderer.render(stage,cam)
  })
  rt.viewport.set(0,0,CELL*cols,CELL*2);renderer.setRenderTarget(keep);renderer.setClearColor(clear,alpha)
  atlas=rt.texture
 }
 const light={value:new T.Color(1,1,1)},fogTint={value:new T.Color()},haze={value:.004},mask={value:null},cut={value:new T.Vector4(1e6,0,30,0)}
 function build(){
  if(ready)return;ready=true
  plant();shoot()
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=list.length
  const at=new Float32Array(list.length*4),size=new Float32Array(list.length*4),tone=new Float32Array(list.length*4)
  list.forEach((t,i)=>{const k=kinds[t.n];at.set([t.x,t.y-.22,t.z,t.n],i*4);size.set([k.w*t.s,k.y0*t.h,k.y1*t.h,t.a],i*4);tone.set([t.shade*(1+.13*t.warm),t.shade,t.shade*(1-.16*t.warm),0],i*4)})
  g.setAttribute('at',new T.InstancedBufferAttribute(at,4));g.setAttribute('size',new T.InstancedBufferAttribute(size,4));g.setAttribute('tone',new T.InstancedBufferAttribute(tone,4))
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{atlas:{value:atlas},light,fogTint,haze,mask,cut,columns:{value:kinds.length}},
   vertexShader:`attribute vec4 at,size,tone;uniform sampler2D mask;uniform vec4 cut;uniform float columns;varying vec2 vuv;varying vec3 vtone;varying float vdist,vup,vtop;
void main(){
 vec2 id=floor(at.xz/26.)+vec2(80.,32.);
 float loaded=texture2D(mask,(id+.5)/vec2(64.)).r;
 vec3 eye=cameraPosition-at.xyz;vdist=length(eye);
 bool hide=loaded>.5&&distance(at.xz,cut.xy)<cut.z;
 float up=eye.y/max(.01,vdist);
 vec3 right=normalize(vec3(eye.z,0.,-eye.x)+vec3(1e-5));
 float mirror=fract(size.w*3.7)>.5?-1.:1.;
 vec3 p;
 if(up>.72){float c=cos(size.w),s=sin(size.w);vec2 q=vec2(position.x,position.y*2.-1.);q=vec2(q.x*c-q.y*s,q.x*s+q.y*c);p=at.xyz+vec3(q.x*size.x,size.z*.72,q.y*size.x);vtop=1.;vuv=vec2((at.w+.5+position.x*.496)/columns,.5+.5*(.004+.992*position.y));}
 else{vec3 rise=normalize(mix(vec3(0.,1.,0.),cross(normalize(eye),right),up*.55));p=at.xyz+right*position.x*size.x*mirror+rise*mix(size.y,size.z,position.y);vtop=0.;vuv=vec2((at.w+.5+position.x*.496)/columns,.5*(.004+.992*position.y));}
 vup=position.y;vtone=tone.rgb;
 gl_Position=hide?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
}`,
   fragmentShader:`uniform sampler2D atlas;uniform vec3 light,fogTint;uniform float haze;varying vec2 vuv;varying vec3 vtone;varying float vdist,vup,vtop;
void main(){
 vec4 c=texture2D(atlas,vuv);float lim=mix(.42,.2,smoothstep(40.,220.,vdist));if(c.a<lim)discard;
 vec3 col=c.rgb/max(.35,c.a)*vtone*light*mix(mix(.42,1.12,vup),.98,vtop);
 float f=1.-exp(-haze*haze*vdist*vdist);
 gl_FragColor=vec4(mix(col,fogTint,f),1.);
 #include <colorspace_fragment>
}`})
  far=new T.Mesh(g,m);far.frustumCulled=false;far.visible=false;far.name='Far trees';scene.add(far)
 }
 return {prepare,build,cell,kinds,get list(){return list},get far(){return far},light,fogTint,haze,mask,cut}
})()
