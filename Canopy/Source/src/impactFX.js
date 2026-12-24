// What a round does to the thing it hits, in every mode. Each material has its
// own hole, chips, dust and sound:
//   stone, plaster, tile, metal, wood, cloth, rubber, glass, dirt.
// Everything here is local presentation drawn from fixed pools (one draw call a
// pool), and Math.random only, so the seeded world is never disturbed.
const ImpactFX=(()=>{
 const R=(a=0,b=1)=>a+(b-a)*Math.random(),ROWS=['stone','plaster','metal','wood','tile','cloth','glass','brick'],COLS=6
 // size: metres across the drawn cell. chip: colour, how many, how big. dust: colour, puffs, size.
 const LOOK={
  stone:{size:[.16,.33],chip:[0xa8a296,13,.013],dust:[0x8d8880,6,.44],sound:'hitStone'},
  plaster:{size:[.17,.35],chip:[0xb0a692,14,.012],dust:[0x9a9486,7,.46],sound:'hitPlaster'},
  tile:{size:[.17,.3],chip:[0xd9d5ca,9,.013],dust:[0x8d8a84,3,.26],sound:'hitTile'},
  metal:{size:[.09,.14],chip:null,dust:[0x8a8a88,1,.14],sparks:14,sound:'hitMetal'},
  wood:{size:[.095,.15],chip:null,splinters:9,dust:[0x7d6749,3,.24],sound:'hitWood'},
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

 // ---------- holes: one sheet of pictures, with a height sheet for real craters.
 // Drawn a pixel at a time from noise, so a chip in plaster has the ragged edge,
 // the flat facets and the small dark bore of a real one, and no two look alike.
 const N=224
 let sheets=null
 function sheet(height){return (sheets??=draw())[height?1:0]}
 function draw(){
  const W=N*COLS,H=N*ROWS.length,made=[0,1].map(()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c}),[cc,hc]=made.map(c=>c.getContext('2d')),A=cc.createImageData(W,H),B=hc.createImageData(W,H)
  let s=4211;const r=(a=0,b=1)=>a+(b-a)*((s=s*16807%2147483647)/2147483647)
  // Smooth noise, from one small table.
  const Q=64,tab=new Float32Array(Q*Q);for(let i=0;i<tab.length;i++)tab[i]=r()
  const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=i&63,b=i+1&63,c=(j&63)*Q,d=(j+1&63)*Q;return (tab[a+c]*(1-u)+tab[b+c]*u)*(1-v)+(tab[a+d]*(1-u)+tab[b+d]*u)*v}
  const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1+7,y*2.1+3)*.3+noise(x*4.3+1,y*4.3+9)*.15,step=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
  // Flat facets: the nearest of a scatter of points, each with its own tilt.
  const facets=n=>[...Array(n)].map(()=>[r(-1,1),r(-1,1),r(-1,1),r(-1,1),r()])
  const near=(F,x,y)=>{let b=null,d=9;for(const f of F){const e=(f[0]-x)**2+(f[1]-y)**2;if(e<d){d=e;b=f}}return b}
  // The skin that flakes off, and what is under it.
  const tone={stone:[[126,120,109],[108,103,95]],plaster:[[152,142,125],[122,111,96]],brick:[[152,142,125],[124,82,63]],tile:[[166,161,150],[118,114,106]]}
  const out=(k,R0,G0,B0,a,h)=>{A.data[k]=R0;A.data[k+1]=G0;A.data[k+2]=B0;A.data[k+3]=clamp(a)*255;const v=clamp(h)*255;B.data[k]=B.data[k+1]=B.data[k+2]=v;B.data[k+3]=255}
  ROWS.forEach((kind,row)=>{for(let col=0;col<COLS;col++){
   const ox=r(0,60),oy=r(0,60),F=facets(17),big=r(.8,1.2),lean=r(-.35,.35),turn=r(0,TAU),bore=r(.06,.078),slip=r(-.06,.06)
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=(i+.5)/N*2-1,y=(j+.5)/N*2-1,k=((row*N+j)*W+col*N+i)*4,d=hypot(x,y),g=fbm(x*9+ox,y*9+oy),fine=noise(x*34+ox,y*34+oy)
    if(d>=1){out(k,120,112,100,0,.5);continue}
    const a=Math.atan2(y,x)
    if(tone[kind]){
     // Two layers go: a skin that breaks off in flat angular flakes, and inside
     // it a rough pit in the harder stuff below, with the round's own bore. The
     // first pictures are small clean pocks, the last ones wide ragged breaks.
     const f=near(F,x*2.4,y*2.4),fx=f[0]/2.4,fy=f[1]/2.4,jag=mix(d,hypot(fx,fy),.55),aj=Math.atan2(fy,fx),wide=[.18,.24,.31,.38,.45,.52][col]
     const wob=noise(cos(a)*1.6+ox+9,sin(a)*1.6+oy)*.7+noise(cos(aj)*4+ox,sin(aj)*4+oy)*.3
     const skin=min(.8+.1*fine,wide*(.4+1.2*wob)*(1+lean*cos(a-turn))),q=jag/skin+.1*(fine-.5),pitR=max(.115,skin*(.42+.3*noise(cos(a)*2.3+oy,sin(a)*2.3+ox))),e=d/pitR+.22*(g-.5)
     const [T0,T1]=tone[kind],B0=hypot(x-slip,y+slip)/bore/(.84+.32*noise(cos(a)*3+ox,sin(a)*3)),tilt=f[2]*(x-fx)+f[3]*(y-fy)
     if(q<1||e<1){
      const inPit=step(1.02,.9,e),bowl=max(0,1-e)**.6,hollow=step(1.45,.8,B0),grit=kind==='stone'||kind==='plaster'?step(.62,.72,noise(x*21+oy,y*21+ox)):0
      const m0=.98+.2*(f[4]-.5)+.16*(g-.5)+.1*(fine-.5)-.16*step(.8,1,q),m1=.95+.34*(g-.5)+.22*(fine-.5)+.34*grit-.42*bowl,dark=1-.95*hollow
      const c=n=>(T0[n]*m0*(1-inPit)+T1[n]*m1*inPit)*dark
      out(k,c(0),c(1),c(2),max(step(1,.96,q),step(1,.92,e)),.5-.07*step(1,.9,q)+tilt*.1*(1-inPit)-inPit*(.07+.17*bowl)+.06*inPit*(g-.5)+.05*grit*inPit-.24*hollow)
     }else{
      // Pale powder blown outward in streaks, with a little soot close in.
      const far=clamp((d-skin*.8)/(1-skin*.8)),ray=noise(a*4.6+ox,d*1.4+oy)*.65+g*.35,h=(1-far)**2*step(.34,.7,ray),soot=max(0,1-far*4)*.35,m=(1.06+.16*(g-.5))*(1-soot)
      out(k,T0[0]*m,T0[1]*m,T0[2]*m,h*.5*step(1,.75,d),.5)
     }
    }else if(kind==='metal'){
     // Punched clean through: a dished ring, bare metal, flaked paint.
     const o=noise(cos(a)*2+ox,sin(a)*2+oy),q=d/(.215*(.94+.12*o)),flake=.36+.34*noise(cos(a)*2.4+ox+4,sin(a)*2.4+oy)+.07*fine,dish=max(0,1-d/.92)**2
     if(q<1){const m=q>.8?46*(q-.8)*5:0;out(k,m+4,m+4,m+4,1,.02+.2*q**6)}
     else{const lip=max(0,1-(q-1)/.42),bare=step(flake+.02,flake-.03,d),scr=.8+.32*noise(x*4+y*30+ox,y*4-x*30),v=(118+78*lip)*scr
      out(k,mix(38,v,bare),mix(36,v*.99,bare),mix(33,v*.96,bare),bare?max(bare,.2):.42*max(0,1-(d-flake)/.42)**1.6*(.5+.5*g),.5-.24*dish+.17*lip*(.7+.5*o)-(bare&&d>flake-.05?.03:0))}
    }else if(kind==='wood'){
     // Split along the grain, which runs up the cell.
     const lane=Math.floor((x+1)*15+.8*noise(y*3+ox,3)),L=(.2+.68*tab[(lane*7+col*13)&4095]**1.4)*max(0,1-(abs(x)/.33)**2)*(y<0?.75+.5*tab[(lane*11+5)&4095]:1),e=abs(y)/max(L,.001),pit=hypot(x*1.18,y*.84)/(.158*(.84+.36*noise(cos(a)*2.4+ox,sin(a)*2.4+oy))),fib=.7+.5*noise(x*46+ox,y*3.2+oy)
     if(pit<1.12){const v=step(.72,1.12,pit);out(k,14+112*v*fib,9+74*v*fib,5+42*v*fib,1,.04+.3*v)}
     else if(e<1&&L>.05){const up=1-e,m=fib*(.72+.45*tab[(lane*3+1)&4095]);out(k,168*m,129*m,84*m,step(1,.86,e)*.96,.42+.2*tab[(lane*5+2)&4095]-.12*up)}
     else{const h=max(0,1-d/.5);out(k,58,40,24,h*h*.5*(.4+.8*g),.5)}
    }else if(kind==='cloth'){
     const q=d/(.3*(.75+.5*noise(cos(a)*3+ox,sin(a)*3+oy))),fray=noise(a*9+ox,d*3)
     if(q<1)out(k,9,8,6,1,.1);else{const h=max(0,1-(q-1)/.9);out(k,64,55,40,h*(fray>.5?.85:.25)*step(1,.8,d),.5-.12*h)}
    }else out(k,0,0,0,0,.5)
   }}})
  cc.putImageData(A,0,0);hc.putImageData(B,0,0)
  // Hairline cracks, and the white star in a pane that never falls.
  const c=cc,h=hc
  ROWS.forEach((kind,row)=>{for(let col=0;col<COLS;col++){
   const cx=(col+.5)*N,cy=(row+.5)*N,line=(from,len,w,ink,dig,wander=.34)=>{let a=r(0,TAU),x=cx+cos(a)*from,y=cy+sin(a)*from;for(const [g,color,lw] of [[c,ink,w],[h,dig,w*1.5]])if(color){g.strokeStyle=color;g.lineWidth=lw}
    c.beginPath();h.beginPath();c.moveTo(x,y);h.moveTo(x,y);for(let d=from;d<len;d+=7){a+=r(-wander,wander);x+=cos(a)*7;y+=sin(a)*7;c.lineTo(x,y);h.lineTo(x,y)}c.stroke();if(dig)h.stroke()}
   for(const g of [c,h]){g.save();g.beginPath();g.rect(col*N,row*N,N,N);g.clip()}
   if(kind==='stone'||kind==='plaster'||kind==='brick')for(let k=0;k<(col>1?2+col%3:col);k++)line(18+col*7,r(56,106),r(.5,1.3),'rgba(34,29,24,.62)','#565656',.42)
   if(kind==='tile')for(let k=0;k<4+col%3;k++)line(24,r(70,108),r(.8,1.5),'rgba(30,26,22,.75)','#505050',.16)
   if(kind==='glass'){const g=c.createRadialGradient(cx,cy,0,cx,cy,62);for(const [t,q] of [[0,'rgba(235,245,245,.75)'],[.5,'rgba(225,238,238,.3)'],[1,'rgba(225,238,238,0)']])g.addColorStop(t,q);c.fillStyle=g;c.beginPath();c.arc(cx,cy,62,0,TAU);c.fill()
    for(let k=0;k<17;k++)line(7,r(52,108),r(.7,2),'rgba(236,246,246,.85)',null);for(const q of [23,42,70])for(let k=0;k<9;k++){const a=r(0,TAU);c.strokeStyle='rgba(236,246,246,.6)';c.lineWidth=1;c.beginPath();c.arc(cx,cy,q*r(.85,1.15),a,a+r(.2,.7));c.stroke()}
    c.fillStyle='#0a0d0d';c.beginPath();c.arc(cx,cy,10,0,TAU);c.fill()}
   for(const g of [c,h])g.restore()
  }})
  return made.map((q,i)=>{const t=new T.CanvasTexture(q);t.colorSpace=i?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;return t})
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
 // Drawn while the game loads, so that the first shot does not wait for it.
 function warm(){
  if(holeMesh)return
  const mat=instanced(std(0xffffff,{map:sheet(false),bumpMap:sheet(true),bumpScale:4.2,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{cells:true}),g=new T.PlaneGeometry(1,1)
  g.setAttribute('aCell',new T.InstancedBufferAttribute(new Float32Array(HOLES*2),2));holeMesh=pool(g,mat,HOLES);holeMesh.renderOrder=3;holeMesh.setColorAt(0,new T.Color(1,1,1))
  for(const k of ['glass','wood','chip'])kindPool(k)
  air()
 }
 function hole(contact,point,skin,scale=1){
  const red=skinTone.get(contact.object?.material),row=ROWS.indexOf(red&&skin==='plaster'?'brick':LOOK[skin].row||skin);if(row<0)return
  warm()
  const i=holeAt++%HOLES,n=contact.n,[a,b]=LOOK[skin].size,s=(a+(b-a)*Math.random()**1.7)*scale
  tmp.position.copy(point).addScaledVector(n,.003);tmp.quaternion.setFromUnitVectors(zAxis,n)
  // Wood splits along its grain: up a post, along a plank. Anything else turns freely.
  tmp.rotateZ(skin==='wood'?(contact.up===false?PI/2:0)+R(-.08,.08):R(0,TAU));tmp.scale.set(s*(Math.random()<.5?-1:1)*R(.86,1.14),s,s);if(tmp.scale.x<0){tmp.scale.x*=-1;tmp.rotateZ(PI)}tmp.updateMatrix()
  holeMesh.setMatrixAt(i,tmp.matrix);holeMesh.count=min(HOLES,max(holeMesh.count,i+1));holeMesh.instanceMatrix.needsUpdate=true
  const at=holeMesh.geometry.attributes.aCell;at.setXY(i,(Math.random()*COLS|0)/COLS,1-(row+1)/ROWS.length);at.needsUpdate=true
  // The bare stuff under the skin is never quite one colour; brick is red.
  holeMesh.setColorAt(i,shade.set(red&&skin!=='plaster'?red:0xffffff).multiplyScalar(R(.8,1.12)));holeMesh.instanceColor.needsUpdate=true
  holes[i]={piece:contact.piece||null,body:contact.part?.body||Smash.bodyAt(contact),at:point.clone(),r:s*.3,m:tmp.matrix.clone()}
 }
 // Holes in something that has gone, or in one chunk of it.
 function dropHoles(piece,gone){
  if(!holeMesh)return
  holes.forEach((h,i)=>{if(h?.piece===piece&&(!gone||gone(h))){holeMesh.setMatrixAt(i,HIDE);h.piece=null;holeMesh.instanceMatrix.needsUpdate=true}})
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
 function air(){
  if(!dustMesh){
   const map=canvasTex(128,128,c=>{for(let i=0;i<34;i++){const a=i*2.4,q=5.4*sqrt(i),x=64+cos(a)*q,y=64+sin(a)*q,r=30-q*.42,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}})
   const g=new T.PlaneGeometry(1,1);g.setAttribute('aFade',new T.InstancedBufferAttribute(new Float32Array(DUST),1))
   dustMesh=pool(g,instanced(new T.MeshLambertMaterial({color:0xffffff,map,transparent:true,depthWrite:false}),{fade:true}),DUST);dustMesh.receiveShadow=false;dustMesh.renderOrder=6;dustMesh.setColorAt(0,shade.set(0xffffff))
  }
  if(!sparkMesh){const m=flat(0xffa050,{transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});m.color.multiplyScalar(3.4);sparkMesh=pool(new T.BoxGeometry(1,1,1),m,SPARKS);sparkMesh.receiveShadow=false;sparkMesh.renderOrder=7}
 }
 function puff(p,v,size,life,color,alpha=.5,grow=2.6){
  air()
  const i=dustAt++%DUST,o=dusts[i]??(dusts[i]={p:new V(),v:new V()})
  o.p.copy(p);o.v.copy(v);o.t=0;o.size=size;o.life=life;o.alpha=alpha;o.grow=grow;o.roll=R(0,TAU);o.live=true
  dustMesh.setColorAt(i,shade.set(color));dustMesh.instanceColor.needsUpdate=true;dustMesh.count=min(DUST,max(dustMesh.count,i+1))
 }
 function spark(p,v,life){
  air()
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
    o.v.y-=9.8*dt;o.p.addScaledVector(o.v,dt);const l=o.v.length(),k=1-o.t/o.life;tmp.position.copy(o.p);tmp.quaternion.setFromUnitVectors(zAxis,o.v.clone().divideScalar(l||1));tmp.scale.set(.0026*k,.0026*k,min(.085,l*.0085));tmp.updateMatrix();sparkMesh.setMatrixAt(n++,tmp.matrix)}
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
  const mat=contact.object?.material,skin=skinLooks.get(Array.isArray(mat)?mat[0]:mat)||contact.skin||known(contact.kind),L=LOOK[skin],n=contact.n,far=point.distanceTo(camera.position),few=far>32?.35:far>18?.7:1,k=power*(out?1.5:1)
  if(!contact.fragile)hole(contact,point,skin,(out?1.25:1)*clamp(.75+.25*power,.8,1.5))
  if(!quiet)sound(L.sound,point,out?.5:.95,46)
  if(far>70)return
  // Off a hard face the pieces come back; on the far side they carry on.
  const face=n.clone(),slide=dir?dir.clone().addScaledVector(n,-dir.dot(n)):new V(),at=point.clone().addScaledVector(n,.02)
  if(L.chip){const [c,q,s]=L.chip;for(let i=0;i<q*few*k;i++){const z=s*R(.35,1.5)*(i%7?1:1.8);fling('chip',at,around(face,.62).multiplyScalar(R(.8,3.6)).addScaledVector(slide,R(0,1.3)),new V(z,z*R(.5,1),z*R(.6,1)),i%2&&skinTone.has(mat)?0x9a5a42:c)}}
  if(L.splinters)for(let i=0;i<L.splinters*few*k;i++)fling('wood',at,around(face,.6).multiplyScalar(R(.8,3.4)).addScaledVector(slide,R(0,1.2)),new V(R(.002,.006),R(.002,.005),R(.015,.06)),0xb08a58)
  if(L.glass)for(let i=0;i<L.glass*few;i++){const z=R(.006,.018);fling('glass',at,around(face,.6).multiplyScalar(R(.5,2.2)),new V(z,z,z*.5))}
  if(L.sparks){for(let i=0;i<L.sparks*few*k;i++)spark(at,around(face,.9).multiplyScalar(R(1.5,7)).addScaledVector(slide,R(1,6)),R(.08,.34))
   // A shallow hit on steel sometimes sings away.
   if(!out&&dir&&abs(dir.dot(n))<.5&&Math.random()<.45)sound('ricochet',point,.55,40)}
  if(L.dust){const [c,q,s]=L.dust;for(let i=0;i<Math.ceil(q*few);i++)puff(at,around(face,i?.45:.15).multiplyScalar(R(.3,1.5)*(i?1:2.4)),s*R(.7,1.25)*sqrt(k),R(.7,2.3),c,R(.3,.62))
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
 return {warm,strike,remote,hole,dropHoles,fling,puff,spark,sound,skinOf,step,clear,known,instanced,pool,HIDE,R,get stats(){return {holes:holes.filter(Boolean).length,glass:loose.glass?.list.length|0,wood:loose.wood?.list.length|0,chip:loose.chip?.list.length|0,dust:dusts.filter(o=>o?.live).length}}}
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
