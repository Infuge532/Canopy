// What a round does to the thing it hits, in every mode. Each material has its
// own hole, chips, dust and sound:
//   stone, plaster, tile, metal, wood, cloth, rubber, glass, dirt.
// Everything here is local presentation drawn from fixed pools (one draw call a
// pool), and Math.random only, so the seeded world is never disturbed.
const ImpactFX=(()=>{
 const R=(a=0,b=1)=>a+(b-a)*Math.random(),ROWS=['stone','plaster','metal','wood','tile','cloth','glass'],COLS=3
 // size: metres across the drawn cell. chip: colour, how many, how big. dust: colour, puffs, size.
 const LOOK={
  stone:{size:[.15,.22],chip:[0xa8a296,9,.014],dust:[0x85807a,4,.34],sound:'hitStone'},
  plaster:{size:[.13,.2],chip:[0xb0a692,10,.013],dust:[0x8f897c,5,.36],sound:'hitPlaster'},
  tile:{size:[.17,.26],chip:[0xd9d5ca,9,.013],dust:[0x8d8a84,3,.26],sound:'hitTile'},
  metal:{size:[.075,.1],chip:null,dust:[0x8a8a88,1,.14],sparks:9,sound:'hitMetal'},
  wood:{size:[.075,.115],chip:null,splinters:9,dust:[0x7d6749,3,.24],sound:'hitWood'},
  cloth:{size:[.035,.05],chip:null,dust:[0xa79c84,3,.26],sound:'hitDirt'},
  rubber:{size:[.03,.04],chip:null,dust:[0x55534f,1,.14],sound:'hitDirt',row:'cloth'},
  glass:{size:[.17,.28],chip:null,glass:5,dust:null,sound:'hitGlass'},
  dirt:{chip:[0x57462f,10,.014],dust:[0x7c6a50,5,.4],sound:'hitDirt'}}
 LOOK.gravel=LOOK.dirt;LOOK.sand={...LOOK.cloth};LOOK.grate=LOOK.metal
 const known=k=>LOOK[k]?k:'stone'
 // What a surface is made of. The PvP maps know their materials by name; the
 // older places carry a kind on each merged mesh.
 function skinOf(o){
  if(!o)return 'dirt'
  const mat=Array.isArray(o.material)?o.material[0]:o.material,named=skinNames.get(mat)
  if(named)return known(named)
  const k=o.userData.kind
  if(k==='wood'&&mat?.metalness>.45)return 'metal'
  return known(k)
 }

 // ---------- holes: one sheet of pictures, with a height sheet for real craters
 const N=256
 function sheet(height){
  const c0=document.createElement('canvas');c0.width=N*COLS;c0.height=N*ROWS.length
  const c=c0.getContext('2d')
  if(height){c.fillStyle='#808080';c.fillRect(0,0,c0.width,c0.height)}
  let s=1
  const r=(a=0,b=1)=>a+(b-a)*((s=s*16807%2147483647)/2147483647)
  const blob=(rad,rough,col,n=26,sq=1)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU,q=rad*(1-rough+2*rough*r());c.lineTo(cos(a)*q,sin(a)*q*sq)}c.closePath();c.fill()}
  const ring=(rad,stops)=>{const g=c.createRadialGradient(0,0,0,0,0,rad);for(const [t,col] of stops)g.addColorStop(t,col);c.fillStyle=g;c.beginPath();c.arc(0,0,rad,0,TAU);c.fill()}
  const crack=(len,w,col,from=0)=>{let a=r(0,TAU),x=cos(a)*from,y=sin(a)*from;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);for(let d=from;d<len;d+=9){a+=r(-.35,.35);x+=cos(a)*9;y+=sin(a)*9;c.lineTo(x,y)}c.stroke()}
  ROWS.forEach((kind,j)=>{for(let i=0;i<COLS;i++){
   s=9973*(j*COLS+i+1)
   c.save();c.beginPath();c.rect(i*N,j*N,N,N);c.clip();c.translate(i*N+N/2,j*N+N/2);c.lineCap=c.lineJoin='round'
   if(kind==='stone'||kind==='plaster'||kind==='tile'){
    const pale={stone:'#b9b3a7',plaster:'#b3a994',tile:'#cdc8bc'}[kind],deep={stone:'#5b564d',plaster:'#6f644f',tile:'#6d675c'}[kind]
    if(height){
     blob(62,.2,'#6a6a6a');blob(52,.22,'#565656');blob(38,.22,'#404040');ring(24,[[0,'#050505'],[.6,'#141414'],[1,'#40404000']])
     if(kind==='tile')for(let k=0;k<7;k++)crack(122,2.2,'#4a4a4a',30)
    }else{
     ring(112,[[0,'rgba(60,54,46,.42)'],[.5,'rgba(84,78,68,.2)'],[1,'rgba(90,84,74,0)']])
     for(let k=0;k<(kind==='tile'?7:4);k++)crack(kind==='tile'?122:r(66,104),kind==='tile'?1.8:1.1,'rgba(38,33,27,.72)',28)
     // A chipped face: pale fresh break, facets, then the dark hole.
     blob(62,.2,pale);for(let k=0;k<16;k++){const a=r(0,TAU),q=r(10,50);c.fillStyle=k%2?'rgba(255,252,244,.2)':'rgba(40,34,27,.2)';c.beginPath();c.moveTo(cos(a)*q,sin(a)*q);c.lineTo(cos(a+.5)*(q+r(6,16)),sin(a+.5)*(q+12));c.lineTo(cos(a-.3)*(q+14),sin(a-.3)*(q+r(5,14)));c.fill()}
     blob(33,.25,deep);ring(24,[[0,'#0b0907'],[.62,'#14110d'],[1,'rgba(30,26,20,0)']])
    }
   }else if(kind==='metal'){
    if(height){ring(88,[[0,'#101010'],[.32,'#1c1c1c'],[.44,'#d8d8d8'],[.6,'#8c8c8c'],[.8,'#767676'],[1,'#808080']])}
    else{ring(116,[[0,'rgba(24,24,24,.6)'],[.45,'rgba(36,35,34,.36)'],[1,'rgba(40,40,40,0)']]);blob(48,.12,'#a9aaa6');blob(39,.12,'#d5d6d1');blob(29,.12,'#17191a');blob(22,.1,'#020303')}
   }else if(kind==='wood'){
    // Split along the grain, which runs up the cell.
    if(height){c.scale(.62,1);blob(66,.25,'#626262');blob(44,.25,'#464646');ring(28,[[0,'#060606'],[.7,'#181818'],[1,'#46464600']])}
    else{for(let k=0;k<20;k++){const x=r(-26,26),l=r(36,112)*(1-abs(x)/50);c.strokeStyle=k%3?'rgba(214,180,128,.9)':'rgba(66,44,24,.85)';c.lineWidth=r(1.4,5);c.beginPath();c.moveTo(x,-l*r(.5,1));c.lineTo(x+r(-5,5),l*r(.5,1));c.stroke()}
     blob(34,.28,'#8b6638');blob(26,.25,'#3a2613');blob(18,.2,'#0c0805')}
   }else if(kind==='cloth'){
    if(height)ring(60,[[0,'#101010'],[.7,'#4a4a4a'],[1,'#808080']])
    else{ring(100,[[0,'rgba(30,26,20,.7)'],[1,'rgba(30,26,20,0)']]);for(let k=0;k<26;k++){const a=r(0,TAU);c.strokeStyle='rgba(50,42,30,.8)';c.lineWidth=3;c.beginPath();c.moveTo(cos(a)*34,sin(a)*34);c.lineTo(cos(a)*r(44,64),sin(a)*r(44,64));c.stroke()}blob(40,.16,'#070605')}
   }else if(!height){ // glass: a clean hole in a white star, for panes that never fall
    ring(70,[[0,'rgba(235,245,245,.75)'],[.5,'rgba(225,238,238,.3)'],[1,'rgba(225,238,238,0)']])
    for(let k=0;k<17;k++)crack(r(60,124),r(.7,2),'rgba(236,246,246,.85)',8);for(const q of [26,48,80])for(let k=0;k<9;k++){const a=r(0,TAU);c.strokeStyle='rgba(236,246,246,.6)';c.lineWidth=1;c.beginPath();c.arc(0,0,q*r(.85,1.15),a,a+r(.2,.7));c.stroke()}
    blob(12,.2,'#0a0d0d')
   }
   c.restore()
  }})
  const t=new T.CanvasTexture(c0);t.colorSpace=height?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;return t
 }
 const HOLES=360,holes=[];let holeMesh=null,holeAt=0
 const tmp=new T.Object3D(),zAxis=new V(0,0,1),HIDE=new T.Matrix4().makeScale(0,0,0).setPosition(0,-900,0)
 // An instanced material whose copies each show their own cell and strength.
 function instanced(mat,{cells=false,fade=false}={}){
  Radiance.light(mat);const base=mat.onBeforeCompile
  mat.onBeforeCompile=(s,r)=>{base.call(mat,s,r)
   if(cells)s.vertexShader='attribute vec2 aCell;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vMapUv=vMapUv*vec2(${(1/COLS).toFixed(6)},${(1/ROWS.length).toFixed(6)})+aCell;
    #ifdef USE_BUMPMAP
     vBumpMapUv=vMapUv;
    #endif`)
   if(fade){s.vertexShader='attribute float aFade;varying float vFade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFade=aFade;')
    s.fragmentShader='varying float vFade;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vFade;')}}
  mat.customProgramCacheKey=()=>'impactFX'+(+cells)+(+fade)
  return mat
 }
 function pool(geo,mat,n){const m=new T.InstancedMesh(geo,mat,n);for(let i=0;i<n;i++)m.setMatrixAt(i,HIDE);m.count=0;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.raycast=()=>{};scene.add(m);return m}
 function hole(contact,point,skin,scale=1){
  const row=ROWS.indexOf(LOOK[skin].row||skin);if(row<0)return
  if(!holeMesh){
   const mat=instanced(std(0xffffff,{map:sheet(false),bumpMap:sheet(true),bumpScale:5,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{cells:true}),g=new T.PlaneGeometry(1,1)
   g.setAttribute('aCell',new T.InstancedBufferAttribute(new Float32Array(HOLES*2),2));holeMesh=pool(g,mat,HOLES);holeMesh.renderOrder=3
  }
  const i=holeAt++%HOLES,n=contact.n,[a,b]=LOOK[skin].size,s=R(a,b)*scale
  tmp.position.copy(point).addScaledVector(n,.003);tmp.quaternion.setFromUnitVectors(zAxis,n)
  // Wood splits along its grain: up a post, along a plank. Anything else turns freely.
  tmp.rotateZ(skin==='wood'?(contact.up===false?PI/2:0)+R(-.08,.08):R(0,TAU));tmp.scale.set(s,s,s);tmp.updateMatrix()
  holeMesh.setMatrixAt(i,tmp.matrix);holeMesh.count=min(HOLES,max(holeMesh.count,i+1));holeMesh.instanceMatrix.needsUpdate=true
  const at=holeMesh.geometry.attributes.aCell;at.setXY(i,(Math.random()*COLS|0)/COLS,1-(row+1)/ROWS.length);at.needsUpdate=true
  holes[i]={piece:contact.piece||null,cell:contact.cell}
 }
 // Holes in something that has gone, or in one chunk of it.
 function dropHoles(piece,cell){
  if(!holeMesh)return
  holes.forEach((h,i)=>{if(h?.piece===piece&&(cell===undefined||h.cell===cell)){holeMesh.setMatrixAt(i,HIDE);h.piece=null;holeMesh.instanceMatrix.needsUpdate=true}})
 }

 // ---------- loose pieces: they fly, bounce once or twice, and stay on the floor
 const loose={}
 function kindPool(k){
  if(loose[k])return loose[k]
  let geo,mat,n
  if(k==='glass'){geo=new T.BufferGeometry();const v=[[-.5,-.42,0],[.55,-.3,0],[.02,.58,0]].map(p=>new V(...p)),f=[];for(const z of [.03,-.03])for(const i of z>0?[0,1,2]:[0,2,1])f.push(v[i].x,v[i].y,z);for(let i=0;i<3;i++){const a=v[i],b=v[(i+1)%3];f.push(a.x,a.y,.03,a.x,a.y,-.03,b.x,b.y,-.03,a.x,a.y,.03,b.x,b.y,-.03,b.x,b.y,.03)}
   geo.setAttribute('position',new T.Float32BufferAttribute(f,3));geo.computeVertexNormals();mat=std(0xcfe0dc,{roughness:.06,metalness:.15,transparent:true,opacity:.5,envMapIntensity:2.2,side:T.DoubleSide,depthWrite:false});n=560}
  else if(k==='wood'){geo=new T.BoxGeometry(1,1,1);mat=std(0xffffff,{map:lumber.map,roughness:.88});n=300}
  else{geo=new T.DodecahedronGeometry(.6,0);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const q=1+.35*sin(p.getX(i)*9+p.getY(i)*7);p.setXYZ(i,p.getX(i)*q,p.getY(i)*q*.7,p.getZ(i)*q)}geo.computeVertexNormals();mat=std(0xffffff,{roughness:.95});n=420}
  Radiance.light(mat)
  const m=pool(geo,mat,n);m.setColorAt(0,new T.Color(1,1,1));return loose[k]={m,n,at:0,list:[]}
 }
 const shade=new T.Color()
 function fling(k,p,v,size,color=0xffffff,spin=14){
  const P=kindPool(k),i=P.at++%P.n,o=P.list[i]??(P.list[i]={p:new V(),v:new V(),q:new T.Quaternion(),a:new V(),s:new V()})
  o.p.copy(p);o.v.copy(v);o.s.copy(size);o.a.set(R(-1,1),R(-1,1),R(-1,1)).normalize();o.w=R(.3,1)*spin;o.q.setFromAxisAngle(o.a,R(0,TAU));o.live=true;o.hops=0;o.t=0;o.k=k
  shade.set(color).multiplyScalar(R(.78,1.12));P.m.setColorAt(i,shade);P.m.instanceColor.needsUpdate=true;P.m.count=min(P.n,max(P.m.count,i+1))
 }
 const turn=new T.Quaternion(),flatOut=new T.Quaternion()
 function stepLoose(dt){
  for(const k in loose){const P=loose[k];let moved=false
   for(let i=0;i<P.list.length;i++){const o=P.list[i];if(!o?.live)continue
    moved=true;o.t+=dt;o.v.y-=9.8*dt;o.v.multiplyScalar(1-min(.5,dt*.6));o.p.addScaledVector(o.v,dt);o.q.premultiply(turn.setFromAxisAngle(o.a,o.w*dt))
    if(o.v.y<0){const y=solidY(o.p.x,o.p.z,o.p.y+.25)
     if(o.p.y<y+.012){o.p.y=y+.008
      if(o.hops++<2&&o.v.y<-.9){o.v.y*=-R(.16,.34);o.v.x*=.55;o.v.z*=.55;o.w*=.6}
      else{o.live=false // it comes to rest on its flat side
       if(k==='glass')o.q.setFromAxisAngle(upAxis,R(0,TAU)).multiply(flatOut.setFromAxisAngle(new V(1,0,0),-PI/2+R(-.05,.05)))
       else if(k==='wood')o.q.setFromAxisAngle(upAxis,R(0,TAU)),o.p.y+=o.s.y/2;else o.p.y+=o.s.y*.2}}}
    if(o.t>7)o.live=false
    tmp.position.copy(o.p);tmp.quaternion.copy(o.q);tmp.scale.copy(o.s);tmp.updateMatrix();P.m.setMatrixAt(i,tmp.matrix)}
   if(moved)P.m.instanceMatrix.needsUpdate=true}
 }

 // ---------- dust that hangs, and sparks that do not
 const DUST=150,SPARKS=160,dusts=[],sparks=[];let dustMesh=null,dustAt=0,sparkMesh=null,sparkAt=0
 function puff(p,v,size,life,color,alpha=.5,grow=2.6){
  if(!dustMesh){
   const map=canvasTex(128,128,c=>{for(let i=0;i<34;i++){const a=i*2.4,q=5.4*sqrt(i),x=64+cos(a)*q,y=64+sin(a)*q,r=30-q*.42,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}})
   const g=new T.PlaneGeometry(1,1);g.setAttribute('aFade',new T.InstancedBufferAttribute(new Float32Array(DUST),1))
   dustMesh=pool(g,instanced(new T.MeshLambertMaterial({color:0xffffff,map,transparent:true,depthWrite:false}),{fade:true}),DUST);dustMesh.receiveShadow=false;dustMesh.renderOrder=6;dustMesh.setColorAt(0,shade.set(0xffffff))
  }
  const i=dustAt++%DUST,o=dusts[i]??(dusts[i]={p:new V(),v:new V()})
  o.p.copy(p);o.v.copy(v);o.t=0;o.size=size;o.life=life;o.alpha=alpha;o.grow=grow;o.roll=R(0,TAU);o.live=true
  dustMesh.setColorAt(i,shade.set(color));dustMesh.instanceColor.needsUpdate=true;dustMesh.count=min(DUST,max(dustMesh.count,i+1))
 }
 function spark(p,v,life){
  if(!sparkMesh){const m=flat(0xffc27a,{transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});m.color.multiplyScalar(5);sparkMesh=pool(new T.BoxGeometry(1,1,1),m,SPARKS);sparkMesh.receiveShadow=false;sparkMesh.renderOrder=7}
  const o=sparks[sparkAt%SPARKS]??(sparks[sparkAt%SPARKS]={p:new V(),v:new V()});sparkAt++;o.p.copy(p);o.v.copy(v);o.t=0;o.life=life;o.live=true
 }
 function stepAir(dt){
  if(dustMesh){let on=false;const f=dustMesh.geometry.attributes.aFade
   for(let i=0;i<dusts.length;i++){const o=dusts[i];if(!o?.live)continue
    on=true;o.t+=dt;const t=o.t/o.life
    if(t>=1){o.live=false;dustMesh.setMatrixAt(i,HIDE);continue}
    o.v.multiplyScalar(1-min(.9,dt*3.4));o.v.y-=dt*.12;o.p.addScaledVector(o.v,dt);const s=o.size*(.35+o.grow*(1-(1-t)**2.4)/2.6)
    tmp.position.copy(o.p);tmp.quaternion.copy(camera.quaternion);tmp.rotateZ(o.roll+t*.3);tmp.scale.setScalar(s);tmp.updateMatrix();dustMesh.setMatrixAt(i,tmp.matrix)
    // Never a flat grey screen when it drifts past your face.
    f.setX(i,o.alpha*min(1,t*14)*(1-t)**1.5*clamp((o.p.distanceTo(camera.position)-.25)/.8))}
   if(on){dustMesh.instanceMatrix.needsUpdate=true;f.needsUpdate=true}}
  if(sparkMesh){let n=0
   for(const o of sparks){if(!o.live)continue;o.t+=dt;if(o.t>o.life){o.live=false;continue}
    o.v.y-=9.8*dt;o.p.addScaledVector(o.v,dt);const l=o.v.length(),k=1-o.t/o.life;tmp.position.copy(o.p);tmp.quaternion.setFromUnitVectors(zAxis,o.v.clone().divideScalar(l||1));tmp.scale.set(.004*k,.004*k,min(.12,l*.013));tmp.updateMatrix();sparkMesh.setMatrixAt(n++,tmp.matrix)}
   sparkMesh.count=n;sparkMesh.instanceMatrix.needsUpdate=true}
 }

 // ---------- the sound of it, from where it happened
 const heard={}
 function sound(name,p,gain=1,range=40,rate=1){
  if(!Hearing.ready()||!SoundBank.has(name))return null
  const d=p.distanceTo(camera.position),t=audio.currentTime;if(d>range||t-(heard[name]??-1)<.035)return null
  heard[name]=t;Hearing.listen()
  const v=Hearing.place(p,gain/(1+d*.16)*clamp((range-d)/(range*.3)),d>1.5?min(3,Hearing.between(camera.position,p)):0,d,2200);if(!v)return null
  return SoundBank.play(name,v.out,{at:v.at,rate:rate*R(.94,1.07)})
 }

 const around=(n,wide)=>{const v=new V(R(-1,1),R(-1,1),R(-1,1)).normalize().multiplyScalar(wide).add(n);return v}
 // A round has struck. `dir` is the way it was going; `out` marks a far side,
 // where it comes through dragging more with it.
 function strike(contact,point,dir,{out=false,power=1,quiet=false}={}){
  const skin=contact.skin||known(contact.kind),L=LOOK[skin],n=contact.n,far=point.distanceTo(camera.position),few=far>32?.35:far>18?.7:1,k=power*(out?1.5:1)
  if(!contact.fragile)hole(contact,point,skin,(out?1.25:1)*clamp(.75+.25*power,.8,1.5))
  if(!quiet)sound(L.sound,point,out?.5:.95,46)
  if(far>70)return
  // Off a hard face the pieces come back; on the far side they carry on.
  const face=n.clone(),slide=dir?dir.clone().addScaledVector(n,-dir.dot(n)):new V(),at=point.clone().addScaledVector(n,.02)
  if(L.chip){const [c,q,s]=L.chip;for(let i=0;i<q*few*k;i++){const z=s*R(.35,1.5)*(i%7?1:1.8);fling('chip',at,around(face,.62).multiplyScalar(R(.8,3.6)).addScaledVector(slide,R(0,1.3)),new V(z,z*R(.5,1),z*R(.6,1)),c)}}
  if(L.splinters)for(let i=0;i<L.splinters*few*k;i++)fling('wood',at,around(face,.6).multiplyScalar(R(.8,3.4)).addScaledVector(slide,R(0,1.2)),new V(R(.002,.006),R(.002,.005),R(.015,.06)),0xb08a58)
  if(L.glass)for(let i=0;i<L.glass*few;i++){const z=R(.006,.018);fling('glass',at,around(face,.6).multiplyScalar(R(.5,2.2)),new V(z,z,z*.5))}
  if(L.sparks){for(let i=0;i<L.sparks*few*k;i++)spark(at,around(face,.9).multiplyScalar(R(1.5,7)).addScaledVector(slide,R(1,6)),R(.08,.34))
   // A shallow hit on steel sometimes sings away.
   if(!out&&dir&&abs(dir.dot(n))<.5&&Math.random()<.45)sound('ricochet',point,.55,40)}
  if(L.dust){const [c,q,s]=L.dust;for(let i=0;i<Math.ceil(q*few);i++)puff(at,around(face,.45).multiplyScalar(R(.3,1.5)*(i?1:1.6)),s*R(.7,1.25)*sqrt(k),R(.55,1.5),c,R(.34,.6))
   if(far<2.4)Lens.dust(clamp(1.2-far*.4))}
 }
 // Somebody else's round, as this machine sees it land.
 function remote(from,to,gun){
  const dir=to.clone().sub(from),len=dir.length();if(len<.3||to.distanceTo(camera.position)>75)return
  dir.divideScalar(len)
  const start=to.clone().addScaledVector(dir,-min(.3,len*.5)),c=surfaceShot(start,dir,min(.3,len*.5)+.2)
  if(c.distance>=min(.3,len*.5)+.195)return
  const p=start.addScaledVector(dir,c.distance);if(c.kind==='water'||c.kind==='earth')leaveMark(c,p,dir);else strike(c,p,dir,{power:Smash.force(gun)})
 }
 const step=dt=>{stepLoose(dt);stepAir(dt)}
 function clear(){
  for(const k in loose){loose[k].m.count=0;loose[k].list.length=0;loose[k].at=0}
  if(holeMesh){holeMesh.count=0;holeAt=0;holes.length=0}
  for(const o of dusts)if(o)o.live=false;if(dustMesh){dustMesh.count=0;dusts.length=0;dustAt=0}
  for(const o of sparks)o.live=false
 }
 return {strike,remote,hole,dropHoles,fling,puff,spark,sound,skinOf,step,clear,known,instanced,pool,HIDE,R,get stats(){return {holes:holes.filter(Boolean).length,glass:loose.glass?.list.length|0,wood:loose.wood?.list.length|0,chip:loose.chip?.list.length|0,dust:dusts.filter(o=>o?.live).length}}}
})()

// Specks on the lens of the worn camera: dust from a wall that burst beside
// you, blood from somebody shot at arm's length. They dry out and fade.
const Lens=(()=>{
 let el=null,c=null,marks=[],shown=false
 function make(){el=document.createElement('canvas');el.width=960;el.height=540;el.id='lensSpecks';el.setAttribute('aria-hidden','true');el.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';$('vignette').after(el);c=el.getContext('2d')}
 const worn=()=>state==='play'&&camStyle()===2
 function add(n,r0,r1,color,alpha,life){
  if(!worn()||!n)return
  if(!el)make()
  // Mostly toward the edges, so the middle of the view stays usable.
  for(let i=0;i<n;i++){const a=Math.random()*TAU,q=.42+.75*Math.random();marks.push({x:480+cos(a)*q*480,y:270+sin(a)*q*270,r:r0+(r1-r0)*Math.random()**3,color,alpha:alpha*(.5+.5*Math.random()),life:life*(.6+.7*Math.random()),t:0,s:.7+.6*Math.random(),run:0})}
  if(marks.length>70)marks.splice(0,marks.length-70)
 }
 const dust=k=>add(Math.round(9*k),2,13,'150,140,122',.34,5),blood=k=>(prefs.effects|0)>1&&add(Math.round(11*k),2,19,'74,6,8',.62,6.5)
 let clock=0
 function step(dt){
  if(!marks.length){if(shown){c.clearRect(0,0,960,540);shown=false}return}
  for(const m of marks)m.t+=dt
  if((clock+=dt)<.05)return
  clock=0;marks=worn()?marks.filter(m=>m.t<m.life):[];c.clearRect(0,0,960,540);shown=true
  for(const m of marks){const f=m.alpha*min(1,m.t*12)*(1-smooth((m.t/m.life-.45)/.55)),g=c.createRadialGradient(m.x,m.y,m.r*.25,m.x,m.y,m.r);g.addColorStop(0,`rgba(${m.color},${f})`);g.addColorStop(.6,`rgba(${m.color},${f*.7})`);g.addColorStop(1,`rgba(${m.color},0)`);c.fillStyle=g;c.beginPath();c.ellipse(m.x,m.y,m.r,m.r*m.s,0,0,TAU);c.fill()}
 }
 return {dust,blood,step,clear(){marks=[]},get count(){return marks.length}}
})()

// The camera is knocked when you are hit or something goes off beside you.
const Jolt=(()=>{
 let p=0,r=0,vp=0,vr=0
 function add(power,side=0){const k=power*(prefs.motion??1);vp+=k*1.5;vr+=k*1.9*(side||(Math.random()<.5?-1:1))}
 function apply(dt){
  if(!p&&!r&&!vp&&!vr)return
  const s=min(dt,.033);vp+=(-190*p-17*vp)*s;vr+=(-150*r-13*vr)*s;p+=vp*s;r+=vr*s
  if(abs(p)+abs(r)+abs(vp)*.05+abs(vr)*.05<1e-4){p=r=vp=vr=0;return}
  camera.rotation.x+=clamp(p,-.09,.09);camera.rotation.z+=clamp(r,-.12,.12)
 }
 return {add,apply,clear(){p=r=vp=vr=0}}
})()
