// Things that break: glass, crates, doors, rails, walls and whole houses.
//
// While a map is built, `Smash.soft(kind,fn)` tags every mesh and barrier made
// inside fn as one piece. The pieces are still merged with the rest of the map,
// so they cost no extra draw calls: consolidate() and the kit's done() record
// which vertices belong to which part of which piece.
//
// A piece is made of bodies: one board, one baluster, one wall. A body is left
// alone until something hits it; then it is cut into cells (fracture.js) and
// only the cells that were hit come out. After that the whole piece is looked
// at once: whatever no longer rests on the ground, through its neighbours,
// falls. Ids count up in building order, the same on every machine.
//
// Damage only ever adds up and nothing mends before the next match, so it does
// not matter in which order two machines hear about two shots.
const Smash=(()=>{
 const R=ImpactFX.R,F3=Fracture,hash=F3.hash,sets={},live=[]
 const hp={bottle:1,pane:100}
 const ZERO={position:new V()}
 let scope='town'
 // ---------- building
 const at=k=>sets[k]??(sets[k]=[])
 const open=key=>{scope=key;at(key)},close=()=>{scope='town'}
 function piece(kind,skin){const l=at(scope),p={key:scope,i:l.length,kind,skin,hp:hp[kind]??100,full:hp[kind]??100,ranges:[],walls:[],box:new T.Box3(),broken:false,parts:0};l.push(p);return p}
 function soft(kind,fn,skin='wood'){
  const was=softPiece;if(was&&!was.auto)return fn()
  softPiece=piece(kind,skin);try{return fn()}finally{softPiece=was}
 }
 // The same for a building in free roam: whatever fn builds is one house, with
 // the windows and crates in it still pieces of their own.
 function house(fn){
  if(softPiece)return fn()
  const p=softPiece=piece('house','wood');p.auto=true;try{return fn()}finally{softPiece=null;p.walls=p.walls.filter(o=>!o.lining&&!o.bridge)}
 }
 // A whole building made in the group g: everything in it that is not a piece
 // already becomes one, with the barriers that were laid for it.
 function survey(g){
  const p=piece('house','wood');p.auto=true
  g.traverse(o=>{if(o.isMesh&&!o.userData.piece)o.userData.piece=p})
  p.walls=(g.userData.barriers||[]).filter(o=>!o.lining&&!o.bridge)
  return p
 }
 // The old temple: blocks of stone that only a blast moves.
 function temple(color){const p=piece('house','stone');p.auto=p.heavy=true;p.color=color;return p}
 // Called for every mesh about to be merged: where its vertices will be.
 const spot=new V()
 function note(list,o,start,geo,matrix){
  hang(o,geo,matrix);const p=o.userData.piece;if(!p)return
  const count=geo.attributes.position.count
  if(p.kind==='pane'&&!p.edge)outline(p,o)
  for(let i=0,a=geo.attributes.position,s=p.auto?max(1,Math.floor(count/24)):1;i<a.count;i+=s)p.box.expandByPoint(spot.fromBufferAttribute(a,i).applyMatrix4(matrix))
  const r={start,count,piece:p,cell:-1,n:p.parts++,main:!!p.slab&&!o.userData.dress}
  if(p.kind!=='pane'&&!r.main){o.updateWorldMatrix(true,false);r.F=F3.frameOf(o.geometry,o.matrixWorld)}
  list.push(r)
 }
 function merged(m,list){
  if(!list.length)return
  m.userData.soft=list.sort((a,b)=>a.start-b.start)
  for(const r of list){r.mesh=m;r.piece.ranges.push(r)}
 }
 // Which piece, and which part of it, a triangle belongs to.
 function find(o,face){
  const l=o?.userData.soft;if(!l||face===undefined||face===null)return null
  const v=face*3;let a=0,b=l.length-1
  while(a<=b){const m=(a+b)>>1,r=l[m];if(v<r.start)b=m-1;else if(v>=r.start+r.count)a=m+1;else return r}
  return null
 }
 // A kit's panes are known by their material; `breaks` is set on those.
 const pane=o=>{if(o.material.userData?.breaks&&!o.userData.piece)o.userData.piece=piece('pane','glass')}
 const isPane=(o,face)=>find(o,face)?.piece.kind==='pane'

 // ---------- folding triangles away, and back
 function fold(r,gone){
  const a=r.mesh.geometry.attributes.position,A=a.array,s=r.start*3,n=r.count*3
  if(gone){if(r.saved)return;r.saved=A.slice(s,s+n);for(let i=0;i<n;i+=3){A[s+i]=r.saved[0];A[s+i+1]=r.saved[1];A[s+i+2]=r.saved[2]}}
  else{if(!r.saved)return;A.set(r.saved,s);r.saved=null}
  a.addUpdateRange(s,n);a.needsUpdate=true;renderer.shadowMap.needsUpdate=true
 }
 const drop=o=>{if(o.wasLow===undefined){o.wasLow=o.low;o.wasHigh=o.high}o.low=o.high=-999}
 const lift=o=>{if(o.wasLow!==undefined){o.low=o.wasLow;o.high=o.wasHigh}}

 // ---------- glass
 // The pane's outline in its own plane, from the mesh that stood for it.
 function outline(p,o){
  o.updateWorldMatrix(true,false)
  const a=o.geometry.attributes.position,q=o.geometry.parameters||{},get=i=>new V().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
  let pts
  if(o.geometry.type==='CircleGeometry'){pts=[];for(let i=1;i<a.count-1;i++)pts.push(get(i))}
  else if(o.geometry.type==='BoxGeometry')pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>new V(x*q.width/2,y*q.height/2,0).applyMatrix4(o.matrixWorld))
  else pts=[2,3,1,0].map(get)
  const c=pts.reduce((s,v)=>s.add(v),new V()).divideScalar(pts.length),x=pts[1].clone().sub(pts[0]).normalize(),n=x.clone().cross(pts[2].clone().sub(pts[1])).normalize(),y=n.clone().cross(x)
  p.c=c;p.x=x;p.y=y;p.n=n;p.mat=o.material;p.edge=pts.map(v=>{const d=v.clone().sub(c);return [d.dot(x),d.dot(y)]});p.reach=max(...p.edge.map(([a,b])=>hypot(a,b)))
  p.w=max(...p.edge.map(e=>abs(e[0])))*2;p.h=max(...p.edge.map(e=>abs(e[1])))*2
 }
 // Cut polygon `q` down to the convex outline `edge` (both anticlockwise).
 function clip(q,edge){
  for(let i=0;i<edge.length&&q.length;i++){
   const [ax,ay]=edge[i],[bx,by]=edge[(i+1)%edge.length],side=([x,y])=>(bx-ax)*(y-ay)-(by-ay)*(x-ax),out=[]
   q.forEach((v,j)=>{const w=q[(j+1)%q.length],s=side(v),t=side(w);if(s>=0)out.push(v);if(s>=0!==t>=0){const k=s/(s-t);out.push([v[0]+(w[0]-v[0])*k,v[1]+(w[1]-v[1])*k])}})
   q=out}
  return q
 }
 const within=(q,x,y)=>{for(let i=0;i<q.length;i++){const [a,b]=q[i],[c,d]=q[(i+1)%q.length];if((c-a)*(y-b)-(d-b)*(x-a)<-1e-7)return false}return true}
 // The star a round makes: spokes out from the hole, broken by rings.
 function crack(p,x,y){
  const seed=p.i*31+Math.round(x*97)*7+Math.round(y*89),N=9+Math.floor(hash(seed)*4),rings=[.012,.045,.12,.27,.55,1.05,2,4]
  const ang=[...Array(N)].map((_,i)=>(i+.75*hash(seed,i,1))/N*TAU),v=(i,j)=>{i=(i+N)%N;const a=ang[i]+(j>1?.16*(hash(seed,i,j+20)-.5):0),r=rings[j]*(.72+.6*hash(seed,i,j+40));return [x+cos(a)*r,y+sin(a)*r]}
  p.hit=[x,y];p.shards=[]
  for(let j=0;j<rings.length-1&&rings[j]*.7<p.reach*2;j++)for(let i=0;i<N;i++){
   const q=clip([v(i,j),v(i,j+1),v(i+1,j+1),v(i+1,j)],p.edge);if(q.length<3)continue
   let area=0;for(let k=1;k<q.length-1;k++)area+=abs((q[k][0]-q[0][0])*(q[k+1][1]-q[0][1])-(q[k][1]-q[0][1])*(q[k+1][0]-q[0][0]))/2
   if(area<2e-5)continue
   const c=q.reduce((s,w)=>[s[0]+w[0]/q.length,s[1]+w[1]/q.length],[0,0])
   // Pieces held by the frame can stay behind as teeth when the rest falls.
   const held=q.some(w=>p.edge.some((e,k)=>{const f=p.edge[(k+1)%p.edge.length],l=hypot(f[0]-e[0],f[1]-e[1]);return abs((f[0]-e[0])*(w[1]-e[1])-(f[1]-e[1])*(w[0]-e[0]))/l<.004}))
   p.shards.push({q,c,area,gone:j===0,tooth:held&&area<.03&&hash(seed,i,j+60)<.42})
  }
  for(const r of p.ranges)fold(r,true)
 }
 let lines=null
 const world=(p,x,y,z=0)=>p.c.clone().addScaledVector(p.x,x).addScaledVector(p.y,y).addScaledVector(p.n,z)
 // What is left of a cracked pane, drawn again after each change.
 function redraw(p){
  if(p.art){p.art.removeFromParent();for(const o of p.art.children)o.geometry.dispose();p.art=null}
  const left=p.shards.filter(s=>!s.gone);if(!left.length)return
  const pos=[],uv=[],nor=[],ln=[],put=(x,y)=>{pos.push(x,y,0);uv.push(x/p.w+.5,y/p.h+.5);nor.push(0,0,1)}
  for(const {q,c} of left){
   for(let k=1;k<q.length-1;k++){put(...q[0]);put(...q[k]);put(...q[k+1])}
   // Crack lines, thickest near the hole.
   q.forEach((a,k)=>{const b=q[(k+1)%q.length],dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy);if(l<.004||p.edge.some((e,i)=>{const f=p.edge[(i+1)%p.edge.length],L=hypot(f[0]-e[0],f[1]-e[1]),off=v=>abs((f[0]-e[0])*(v[1]-e[1])-(f[1]-e[1])*(v[0]-e[0]))/L;return off(a)<.003&&off(b)<.003}))return
    const d=hypot((a[0]+b[0])/2-p.hit[0],(a[1]+b[1])/2-p.hit[1]),w=.0011+.0022/(1+d*9),nx=-dy/l*w,ny=dx/l*w;void c
    for(const [X,Y] of [[a[0],a[1]],[b[0],b[1]],[b[0]+nx,b[1]+ny],[a[0],a[1]],[b[0]+nx,b[1]+ny],[a[0]+nx,a[1]+ny]])ln.push(X,Y,.001)})
  }
  // Powdered glass round the hole: a burst of fine short cracks.
  const seed=p.i*17+Math.round(p.hit[0]*91);for(let k=0;k<34;k++){const a=hash(seed,k)*TAU,r0=.012+.03*hash(seed,k,1),r1=r0+.015+.075*hash(seed,k,2)**2,w=.0009,b=a+.3*(hash(seed,k,3)-.5),P=[[p.hit[0]+cos(a)*r0,p.hit[1]+sin(a)*r0],[p.hit[0]+cos(b)*r1,p.hit[1]+sin(b)*r1]];if(P.some(v=>!left.some(s=>within(s.q,...v))))continue;const nx=-sin(a)*w,ny=cos(a)*w;for(const [X,Y] of [[P[0][0]-nx,P[0][1]-ny],[P[1][0],P[1][1]],[P[0][0]+nx,P[0][1]+ny]])ln.push(X,Y,.0012)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const n=pos.length/3;if(p.mat.userData.aged){const a=new Float32Array(n*4),b=new Float32Array(n*4);for(let i=0;i<n;i++){a.set([9,9,18,18],i*4);b.set([-1,0,0,1],i*4)}geo.setAttribute('rim',new T.BufferAttribute(a,4));geo.setAttribute('aged',new T.BufferAttribute(b,4))}
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(ln,3));lg.computeVertexNormals()
  lines??=Radiance.light(std(0xe9f3f1,{transparent:true,opacity:.62,roughness:.4,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
  const g=p.art=group(scene);g.matrixAutoUpdate=false;g.matrix.makeBasis(p.x,p.y,p.n).setPosition(p.c)
  // Town windows are solid dark boxes when whole; broken ones are clear glass.
  const mat=p.mat.transparent?p.mat:clear();for(const o of [mesh(g,geo,mat),mesh(g,lg,lines)]){o.raycast=()=>{};o.renderOrder=2}
  g.updateMatrixWorld(true)
 }
 let clearGlass=null
 const clear=()=>clearGlass??=Radiance.light(std(0xb9cfc2,{transparent:true,opacity:.24,roughness:.08,metalness:.1,depthWrite:false,envMapIntensity:1.8,side:T.DoubleSide}))
 const litter=[]
 function tumble(p,list,dir,force){
  const far=p.c.distanceTo(camera.position);if(far>60)return
  const most=far>28?12:42,by=[...list].sort((a,b)=>b.area-a.area).slice(0,most)
  for(const s of by){const n=s.area>.02&&far<18?3:1;for(let k=0;k<n;k++){const z=clamp(sqrt(s.area/n)*R(.8,1.3),.008,.17),v=new V(R(-.5,.5),R(-.4,.5),R(-.5,.5));if(dir)v.addScaledVector(dir,R(.4,2.2)*force);ImpactFX.fling('glass',world(p,s.c[0]+R(-.02,.02),s.c[1]+R(-.02,.02)),v,new V(z,z*R(.7,1.4),.09),0xffffff,7)}}
 }
 function shatter(p,dir,force,quiet){
  const fall=p.shards.filter(s=>!s.gone&&!s.tooth);for(const s of fall)s.gone=true
  p.broken=true;p.walls.forEach(drop);redraw(p)
  if(quiet)return
  tumble(p,fall,dir,force);ImpactFX.sound('glassBreak',p.c,1.15,60)
  const y=solidY(p.c.x,p.c.z,p.c.y+.1),drops=clamp(sqrt(max(0,p.c.y-y)*2/9.8),.12,1.3),spotAt=new V(p.c.x,y,p.c.z);if(dir)spotAt.addScaledVector(new V(dir.x,0,dir.z),.35)
  later(drops,()=>ImpactFX.sound('glassFall',spotAt,.75,34))
  litter.push({x:spotAt.x,y,z:spotAt.z,r:max(.55,p.w*.7)});if(litter.length>60)litter.shift()
  if(p.c.distanceTo(camera.position)<2.2)Lens.dust(.4)
 }
 function hitPane(p,point,dmg,dir,quiet){
  if(p.broken)return
  const d=point.clone().sub(p.c),x=clamp(d.dot(p.x),-p.w/2+.01,p.w/2-.01),y=clamp(d.dot(p.y),-p.h/2+.01,p.h/2-.01)
  p.hp-=dmg
  if(!p.shards)crack(p,x,y)
  // The place that was hit comes out, wider for a bigger round.
  const r=.012+.0011*dmg,out=p.shards.filter(s=>!s.gone&&(within(s.q,x,y)||hypot(s.c[0]-x,s.c[1]-y)<r));for(const s of out)s.gone=true
  if(p.hp<=0){tumble(p,out,dir,1);shatter(p,dir,1+dmg/90,quiet);return}
  redraw(p);if(quiet)return
  tumble(p,out,dir,1);const w=world(p,x,y);ImpactFX.sound('hitGlass',w,1,50)
  if(w.distanceTo(camera.position)<40)for(let i=0;i<7;i++){const z=R(.005,.016);ImpactFX.fling('glass',w,new V(R(-1,1),R(-.4,1),R(-1,1)).addScaledVector(dir||p.n,R(-.8,1.6)),new V(z,z,.05))}
 }
 // Every pane a straight line goes through, nearest first.
 function panes(from,dir,limit){
  const out=[]
  for(const l of live)for(const p of l){
   if(p.kind!=='pane'||p.broken||!p.n)continue
   const k=p.n.dot(dir);if(abs(k)<.02)continue
   const t=((p.c.x-from.x)*p.n.x+(p.c.y-from.y)*p.n.y+(p.c.z-from.z)*p.n.z)/k;if(t<.02||t>limit)continue
   const dx=from.x+dir.x*t-p.c.x,dy=from.y+dir.y*t-p.c.y,dz=from.z+dir.z*t-p.c.z,x=dx*p.x.x+dy*p.x.y+dz*p.x.z,y=dx*p.y.x+dy*p.y.y+dz*p.y.z
   if(abs(x)>p.w/2||abs(y)>p.h/2||!within(p.edge,x,y))continue
   if(p.shards&&!p.shards.some(s=>!s.gone&&within(s.q,x,y)))continue
   out.push({t,p,point:from.clone().addScaledVector(dir,t)})
  }
  return out.sort((a,b)=>a.t-b.t)
 }

 // ---------- what a thing is made of
 // cell: how big its bits are, metres (along the grain, across it). hp: what a
 // bit of it 4 cm thick takes. shot: the thickest that rounds break, by plate
 // and by bar. ram: whether the battering ram goes through it.
 const STUFF={
  wood:{cell:[.3,.105],hp:46,shot:[.2,.3],ram:true,tone:0x9f8f78,core:'wood',depth:.075},
  plaster:{cell:[.13,.13],hp:32,shot:[.24,.2],ram:true,tone:0xb5aa98,core:'plaster',depth:.03},
  cloth:{cell:[.22,.16],hp:26,shot:[.3,.3],ram:true,tone:0xd8ccb0,core:'plaster',depth:.02},
  tile:{cell:[.14,.14],hp:30,shot:[.09,.12],ram:true,tone:0xaca698,core:'stone',depth:.03},
  metal:{cell:[.3,.2],hp:150,shot:[0,.03],ram:true,tone:0x9a9a98,core:'metal',depth:.012},
  stone:{cell:[.26,.26],hp:60,shot:[.07,.19],ram:false,tone:0xa39c90,core:'stone',depth:.09},
  glass:{cell:[.1,.1],hp:12,shot:[1,1],ram:true,tone:0xffffff,core:'plaster',depth:.01}}
 const stuff=k=>STUFF[k]||null
 function skinOfMesh(m){
  const mat=m.material,n=skinNames.get(mat);if(n)return n
  if(mat===plaster)return 'plaster';if(mat===cement)return 'stone';if(mat===iron||mat===blackMetal)return 'metal';if(mat===burlap)return 'cloth';if(mat===lumber||mat===splitWood)return 'wood'
  return ImpactFX.skinOf(m)
 }
 // Paint, posters and stains: they lie on something, and go with it.
 const isFilm=m=>m.transparent||m.alphaTest>0||m.polygonOffset
 function bodies(p){
  if(p.bodies)return p.bodies
  const rs=[...p.ranges].sort((a,b)=>a.n-b.n),out=p.bodies=[],make=(ranges,F,o)=>{const b={p,n:out.length,ranges,F,skin:'wood',cells:null,gone:false,...o};for(const r of ranges)r.body=b;out.push(b);return b}
  const main=rs.filter(r=>r.main)
  if(p.slab){
   const {o,d,L,y0,y1}=p.frame,t=p.t,skins=main.map(r=>skinOfMesh(r.mesh)),first=p.skin&&p.skin!=='stone'?p.skin:skins.find(s=>s==='plaster'||s==='wood')||skins[0]||'stone'
   const F=F3.square({c:[o.x+d.x*L/2,o.y+(y0+y1)/2,o.z+d.z*L/2],a:[[d.x,0,d.z],[0,1,0]],h:[L/2,(y1-y0)/2,t/2]})
   make(main,F,{type:'plate',slab:true,skin:stuff(first)?first:'stone'})
  }
  for(const r of rs){if(r.main)continue
   const m=r.mesh.material,film=isFilm(m)&&skinOfMesh(r.mesh)!=='glass',F=r.F,[a,b,c]=F.h.map(h=>h*2),sk=skinOfMesh(r.mesh)
   const o={skin:sk,film}
   if(film)o.type='plate';else if(a<.17)o.type='bit';else if(b<=.36&&a>=2.1*b)o.type='bar';else if(c<=.3||a>2.6*c&&(sk==='stone'||sk==='plaster'))o.type='plate';else o.type=sk==='stone'||sk==='plaster'||sk==='tile'?'lump':'shell'
   if(!stuff(sk))o.fixed=true
   if(p.auto&&!film){
    // What you walk on stays: a hole in it would only be a picture of a hole.
    const flatish=abs(F.a[2][1])>.93&&o.type==='plate'
    if(flatish&&c<.5){const top=F.c[1]+F.h[2];let on=0;for(const [u,v] of [[0,0],[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]]){const q=F3.outF(F,[u*F.h[0],v*F.h[1],0]);if(abs(solidY(q[0],q[2],top+.12)-top)<.14)on++}if(on>=3)o.fixed=true}
   }
   make([r],F,o)}
  for(const b of out)traits(b)
  return out
 }
 function traits(b){
  const S=stuff(b.skin)||STUFF.stone,[a,w,c]=b.F.h.map(h=>h*2),thick=b.type==='bar'?w:b.type==='shell'?.05:c,p=b.p
  b.S=S;b.thick=thick
  b.shot=!b.fixed&&!p.heavy&&(b.film||b.type==='bit'||p.kind==='rail'||p.kind==='crate'||p.kind==='bottle'||thick<=S.shot[b.type==='bar'?1:0])
  b.ram=!b.fixed&&(S.ram&&!(b.skin==='metal'&&b.type!=='shell'&&thick>.07)&&!(b.skin==='metal'&&b.type==='shell'&&a>2.2)||b.film||b.type==='bit'||p.kind==='rail'||p.kind==='crate')
  b.lo=b.F.c[1]-F3.tall(b.F);b.hi=b.F.c[1]+F3.tall(b.F)
  b.r=hypot(...b.F.h)
  // A bit's strength goes with how much there is of it.
  b.hp=Math.round(clamp(S.hp*(b.type==='shell'?1:clamp(thick/.04,.3,b.skin==='stone'||b.skin==='plaster'?3:4.5)**.8),6,340))
  if(b.film)b.hp=8
  if(p.heavy)b.hp=88
  if(p.kind==='rail')b.hp=b.type==='bar'&&w<.2?34:62
 }

 // ---------- cutting a body into cells
 function split(b){
  if(b.cells)return b.cells
  const {F,p,S}=b,[a,w,c]=F.h.map(h=>h*2),n=(l,s,most=90)=>max(1,min(most,Math.round(l/s)));let N
  if(b.type==='bit')N=[1,1,1]
  else if(b.type==='bar'){const s=clamp(w*(b.skin==='wood'?1.25:1.05),.085,.34);N=[max(2,n(a,s)),1,1]}
  else if(b.type==='plate'){let [s,t]=S.cell;const big=clamp(sqrt(a*w/18),1,1.4);if(p.heavy){s=t=.34}else if(b.skin==='wood'&&c>.09)t=.15;s*=big;t*=big;N=[n(a,s,a>14?170:90),n(w,t),1]}
  else{const s=b.type==='lump'?.27:.21;N=[n(a,s,24),n(w,s,24),n(c,s,24)]}
  const G=b.G=F3.net(F,N,p.i*131+b.n*17+(p.auto?7:3)),lists=[],nm=new T.Matrix3(),q=new V(),m=new V()
  for(const r of b.ranges){
   fold(r,true);const g=r.mesh.geometry.attributes,pos=r.saved,M=r.mesh.matrixWorld,tris=[];nm.getNormalMatrix(M)
   for(let i=0;i<r.count;i++){const k=r.start+i;q.set(pos[i*3],pos[i*3+1],pos[i*3+2]).applyMatrix4(M);m.fromBufferAttribute(g.normal,k).applyMatrix3(nm).normalize()
    const v=F3.inF(F,q.x,q.y,q.z);v.push(m.x,m.y,m.z,g.uv?g.uv.getX(k):0,g.uv?g.uv.getY(k):0)
    if(g.rim)v.push(g.rim.getX(k),g.rim.getY(k),g.rim.getZ(k),g.rim.getW(k));else v.push(9,9,18,18)
    if(g.aged)v.push(g.aged.getX(k),g.aged.getY(k),g.aged.getZ(k),g.aged.getW(k));else v.push(-1,0,0,1);tris.push(v)}
   lists.push({r,tris})}
  const map=F3.cut(F,G,lists);b.cells=[...map.values()];b.byId=map
  for(const c of b.cells){
   const mid=[0,1,2].map(x=>(c.lo[x]+c.hi[x])/2),w=F3.outF(F,mid);c.b=b;c.at=new V(...w);c.F={c:w,a:F.a,h:[0,1,2].map(x=>(c.hi[x]-c.lo[x])/2)}
   const t=F3.tall(c.F);c.ylo=w[1]-t;c.yhi=w[1]+t;c.hp=b.hp;c.touch=null
   c.root=b.fixed||(b.slab?c.ylo<b.lo+.09||!p.free&&(c.yhi>b.hi-.09||c.lo[0]<-F.h[0]+.05||c.hi[0]>F.h[0]-.05):
    b.held==='ends'?c.lo[0]<-F.h[0]+.05||c.hi[0]>F.h[0]-.05:b.held==='side'?c.ylo<b.lo+.06||c.lo[1]<-F.h[1]+.05:b.root&&c.ylo<b.lo+.12)
  }
  build(p,b);return b.cells
 }
 // The cut surface joins one mesh a material for the whole piece.
 function build(p,b){
  p.cut??=new Map();const sums=new Map()
  for(const c of b.cells){c.ranges=[];for(const [r,l] of c.tris){let s=sums.get(r.mesh);if(!s)sums.set(r.mesh,s=[]);s.push([c,l])}}
  for(const [src,list] of sums){
   const key=src.uuid;let K=p.cut.get(key),n=list.reduce((s,[,l])=>s+l.length,0)
   const aged=!!src.geometry.attributes.rim,old=K?K.count:0,g=new T.BufferGeometry(),arr=(name,k)=>{const a=new Float32Array((old+n)*k);if(K)a.set(K.m.geometry.attributes[name].array);g.setAttribute(name,new T.BufferAttribute(a,k));return a}
   const P=arr('position',3),N=arr('normal',3),U=arr('uv',2),Rm=aged&&arr('rim',4),A=aged&&arr('aged',4)
   if(!K){const m=new T.Mesh(g,src.material);m.castShadow=src.castShadow;m.receiveShadow=true;m.renderOrder=src.renderOrder;m.userData.kind=src.userData.kind;m.userData.soft=[];m.userData.extent=p.box.clone().expandByScalar(.3);m.matrixAutoUpdate=false
    src.parent.updateWorldMatrix(true,false);m.matrix.copy(src.parent.matrixWorld).invert();src.parent.add(m);m.updateMatrixWorld(true);structures.push(m);p.cut.set(key,K={m,count:0})}
   else{K.m.geometry.dispose();K.m.geometry=g}
   g.boundingBox=p.box.clone().expandByScalar(.3);g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
   let k=old;for(const [c,l] of list){const r={mesh:K.m,start:k,count:l.length,piece:p,body:b,cell:c.id};c.ranges.push(r);K.m.userData.soft.push(r)
    for(const v of l){const w=F3.outF(b.F,v);P.set(w,k*3);N[k*3]=v[3];N[k*3+1]=v[4];N[k*3+2]=v[5];U[k*2]=v[6];U[k*2+1]=v[7];if(aged){for(let z=0;z<4;z++){Rm[k*4+z]=v[8+z];A[k*4+z]=v[12+z]}}k++}}
   K.count=k}
 }
 const style=b=>({wood:b.S.core==='wood',depth:b.S.depth,shell:b.type==='shell',rim:b.type==='shell'||b.skin==='metal'?0:b.S.core==='wood'?.012:.034})
 const toneOf=b=>b.p.color&&!b.p.auto&&b.slab?mixTone(b.p.color,b.S.tone):b.S.tone
 const mixTone=(a,b)=>new T.Color(a).lerp(new T.Color(b),.35).getHex()
 // Every broken face now showing, drawn again after a change.
 function faces(p){
  const by=new Map()
  for(const b of p.bodies){if(!b.cells||b.gone||b.film)continue
   const st=style(b);let into=null
   for(const c of b.cells){if(c.gone)continue
    const out=[];for(const nb of c.seg.keys())if(b.byId.get(nb)?.gone)F3.cap(c,nb,st,out)
    // The inside of a crate shows through the hole in it.
    if(st.shell)for(const l of c.tris.values())for(let i=0;i<l.length;i+=3){const [x,y,z]=[l[i],l[i+1],l[i+2]],e=[1,2].map(k=>[0,1,2].map(q=>l[i+k][q]-x[q])),n=[e[0][1]*e[1][2]-e[0][2]*e[1][1],e[0][2]*e[1][0]-e[0][0]*e[1][2],e[0][0]*e[1][1]-e[0][1]*e[1][0]],q=hypot(...n)||1,s=v=>[v[0]-n[0]/q*.026,v[1]-n[1]/q*.026,v[2]-n[2]/q*.026];out.push(s(x),s(z),s(y))}
    if(!out.length)continue
    if(!into){const k=b.S.core;into=by.get(k);if(!into)by.set(k,into={pos:[],nor:[],uv:[],col:[],soft:[],parent:b.ranges[0].mesh.parent})}
    const from=into.pos.length/3;F3.bake(b.F,out,toneOf(b),into);into.soft.push({start:from,count:into.pos.length/3-from,piece:p,body:b,cell:c.id})}}
  p.core??=new Map()
  for(const [k,m] of p.core)if(!by.has(k)){remove(m);p.core.delete(k)}
  for(const [k,d] of by){
   const g=new T.BufferGeometry();for(const [n,a,s] of [['position',d.pos,3],['normal',d.nor,3],['uv',d.uv,2],['color',d.col,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,s))
   let m=p.core.get(k)
   if(!m){m=new T.Mesh(g,F3.core(k));m.castShadow=m.receiveShadow=true;m.userData.kind=k==='wood'?'wood':k==='metal'?'metal':'stone';m.userData.extent=p.box.clone().expandByScalar(.3);m.matrixAutoUpdate=false;m.matrix.copy(d.parent.matrixWorld).invert();d.parent.add(m);m.updateMatrixWorld(true);structures.push(m);p.core.set(k,m)}
   else{m.geometry.dispose();m.geometry=g}
   m.userData.soft=d.soft;g.boundingBox=p.box.clone().expandByScalar(.3);g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())}
 }
 function remove(m){m.removeFromParent();m.geometry.dispose();const i=structures.indexOf(m);if(i>=0)structures.splice(i,1)}

 // ---------- what holds what up
 const aabb=F=>{const e=[0,1,2].map(i=>abs(F.a[0][i])*F.h[0]+abs(F.a[1][i])*F.h[1]+abs(F.a[2][i])*F.h[2]);return [F.c[0]-e[0],F.c[1]-e[1],F.c[2]-e[2],F.c[0]+e[0],F.c[1]+e[1],F.c[2]+e[2]]}
 function graph(p){
  if(p.graph)return
  p.graph=true;const B=bodies(p),grid=new Map(),GAP=p.auto?.05:.035
  for(const b of B){b.box=aabb(b.F);b.links=[]
   for(let i=Math.floor((b.box[0]-GAP)/1.5);i<=Math.floor((b.box[3]+GAP)/1.5);i++)for(let k=Math.floor((b.box[2]-GAP)/1.5);k<=Math.floor((b.box[5]+GAP)/1.5);k++){const key=i+k*65536;let l=grid.get(key);if(!l)grid.set(key,l=[]);l.push(b)}}
  const seen=new Set()
  for(const l of grid.values())for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j];if(a.film&&b.film)continue
   const A=a.box,C=b.box;if(A[0]>C[3]+GAP||C[0]>A[3]+GAP||A[1]>C[4]+GAP||C[1]>A[4]+GAP||A[2]>C[5]+GAP||C[2]>A[5]+GAP)continue
   const key=a.n*65536+b.n;if(seen.has(key))continue;seen.add(key);if(F3.meet(a.F,b.F,GAP)){a.links.push(b);b.links.push(a)}}
  const kind=p.kind
  for(const b of B){
   if(b.slab||b.fixed){b.root=true;continue}
   if(b.film)continue
   if(kind==='boards')b.held='ends',b.root=true
   else if(kind==='door')b.held='side',b.root=true
   else if(!b.dress){const y=solidY(b.F.c[0],b.F.c[2],b.lo+.4);b.root=b.lo<=y+.14||kind!=='house'&&b.lo<=p.box.min.y+.05}}
  // Whatever hangs in the air to begin with is held by something else.
  for(const b of B)b.steady=true
  let up=solve(p);for(const b of B)if(!up.has(b)&&!b.film)b.root=true
  for(const b of B)b.steady=false
  // Leaning as it was built is no reason to fall: only what is broken later is.
  for(let i=0;i<12;i++){up=solve(p,true);if(!up.shaky.size)break;for(const b of up.shaky)b.steady=true}
  up=solve(p);for(const b of B)if(!up.has(b)&&!b.film)b.steady=b.root=true
 }
 // The cells of a that touch the body b.
 function touching(a,b){a.near??=new Map();let l=a.near.get(b);if(!l){const G=b.p.auto?.06:.045;a.near.set(b,l=a.cells.filter(c=>F3.meet(c.F,b.F,G)))}return l}
 const HANG=.05
 // A body that is cut up but has lost nothing still counts as whole.
 function solve(p,once=false){
  const B=p.bodies,banned=new Set(),shaky=new Set();let up
  for(let round=0;round<14;round++){
   up=new Set();const todo=[],push=n=>{if(!up.has(n)&&!banned.has(n)){up.add(n);todo.push(n)}}
   for(const b of B){if(b.gone||b.film)continue;if(!b.torn){if(b.root)push(b)}else for(const c of b.cells)if(!c.gone&&c.root)push(c)}
   while(todo.length){const n=todo.pop()
    if(!n.b){ // a whole body
     for(const o of n.links){if(o.gone||o.film)continue
      if(!o.torn){push(o);continue}
      // A broken end that only hangs from what is above it comes down.
      for(const c of touching(o,n))if(!c.gone&&n.lo<c.yhi-HANG)push(c)}
    }else{const b=n.b
     for(const nb of n.seg.keys()){const c=b.byId.get(nb);if(c&&!c.gone)push(c)}
     for(const o of b.links){if(o.gone||o.film)continue
      if(!touching(b,o).includes(n))continue
      if(!o.torn){push(o);continue}
      for(const c of touching(o,b))if(!c.gone&&n.ylo<c.yhi-HANG&&F3.meet(n.F,c.F,.05))push(c)}}}
   // Something long or wide needs holding up near its middle.
   let fell=false
   const weigh=(b,list,F,members)=>{
    const wide=[0,1,2].filter(i=>abs(F.a[i][1])<.75&&F.h[i]>.4);if(!wide.length)return
    const lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9],see=G=>{const d=[G.c[0]-F.c[0],G.c[1]-F.c[1],G.c[2]-F.c[2]];for(const i of wide){const m=F3.dot3(d,F.a[i]),e=abs(F3.dot3(G.a[0],F.a[i]))*G.h[0]+abs(F3.dot3(G.a[1],F.a[i]))*G.h[1]+abs(F3.dot3(G.a[2],F.a[i]))*G.h[2],a=max(-F.h[i],m-e),z=min(F.h[i],m+e);if(a<=z){lo[i]=min(lo[i],a);hi[i]=max(hi[i],z)}}}
    for(const o of b.links){if(o.gone||o.film)continue
     if(!o.torn){if(up.has(o)&&o.lo<F.c[1]+F3.tall(F)-HANG&&(!list||list.some(c=>F3.meet(c.F,o.F,.06))))see(o.F)}
     else for(const c of touching(o,b))if(!c.gone&&up.has(c)&&c.ylo<F.c[1]+F3.tall(F)-HANG&&(!list||list.some(d=>F3.meet(c.F,d.F,.06))))see(c.F)}
    for(const i of wide){const slack=.16+F.h[i]*.16;if(lo[i]>slack||hi[i]<-slack){for(const m of members)banned.add(m);shaky.add(b);fell=true;return}}}
   for(const b of B){if(b.gone||b.film||b.steady)continue
    if(!b.torn){if(up.has(b)&&!b.root)weigh(b,null,b.F,[b]);continue}
    for(const set of clusters(b,c=>up.has(c))){if(set.some(c=>c.root))continue;weigh(b,set,boundsOf(b,set),set)}}
   if(!fell||once)break}
  up.shaky=shaky;return up
 }
 // Cells of one body still joined to each other.
 function clusters(b,want){
  const seen=new Set(),out=[]
  for(const c of b.cells){if(c.gone||seen.has(c)||!want(c))continue
   const set=[c];seen.add(c);for(let i=0;i<set.length;i++)for(const nb of set[i].seg.keys()){const d=b.byId.get(nb);if(d&&!d.gone&&!seen.has(d)&&want(d)){seen.add(d);set.push(d)}}
   out.push(set)}
  return out
 }
 function boundsOf(b,set){const lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];for(const c of set)for(let i=0;i<3;i++){lo[i]=min(lo[i],c.lo[i]);hi[i]=max(hi[i],c.hi[i])}return {c:F3.outF(b.F,[0,1,2].map(i=>(lo[i]+hi[i])/2)),a:b.F.a,h:[0,1,2].map(i=>(hi[i]-lo[i])/2)}}

 // ---------- coming off: as real lumps when there are few, else as bits
 let budget=0
 function throwOff(b,set,dir,push,lifted=0){
  if(b.film)return
  const F=set?boundsOf(b,set):b.F,c=new V(...F.c),far=c.distanceTo(camera.position),size=max(...F.h)*2
  if(far>62)return
  const small=size<.1||budget<=0||far>38&&size<.3
  if(!small&&!b.p.quiet){budget--
   const parts=[],by=new Map()
   if(set)for(const k of set)for(const [r,l] of k.tris){let s=by.get(r.mesh);if(!s)by.set(r.mesh,s={mat:r.mesh.material,aged:!!r.mesh.geometry.attributes.rim,pos:[],nor:[],uv:[],rim:[],agd:[]});for(const v of l){const w=F3.outF(b.F,v);s.pos.push(w[0],w[1],w[2]);s.nor.push(v[3],v[4],v[5]);s.uv.push(v[6],v[7]);if(s.aged){s.rim.push(v[8],v[9],v[10],v[11]);s.agd.push(v[12],v[13],v[14],v[15])}}}
   else for(const r of b.ranges){const g=r.mesh.geometry.attributes,M=r.mesh.matrixWorld,nm=new T.Matrix3().getNormalMatrix(M),s={mat:r.mesh.material,aged:!!g.rim,pos:[],nor:[],uv:[],rim:[],agd:[]},A=r.saved;by.set(r.mesh,s)
    for(let i=0;i<r.count;i++){const k=r.start+i;spot.set(A[i*3],A[i*3+1],A[i*3+2]).applyMatrix4(M);s.pos.push(spot.x,spot.y,spot.z);spot.fromBufferAttribute(g.normal,k).applyMatrix3(nm).normalize();s.nor.push(spot.x,spot.y,spot.z);s.uv.push(g.uv?g.uv.getX(k):0,g.uv?g.uv.getY(k):0);if(s.aged){s.rim.push(g.rim.getX(k),g.rim.getY(k),g.rim.getZ(k),g.rim.getW(k));s.agd.push(-1,0,0,g.aged.getW(k))}}}
   for(const s of by.values())if(!s.mat.transparent)parts.push(s)
   if(set){const on=new Set(set),out=[],st=style(b);for(const k of set)for(const nb of k.seg.keys())if(!on.has(b.byId.get(nb)))F3.cap(k,nb,st,out);if(out.length){const s={mat:F3.core(b.S.core),pos:[],nor:[],uv:[],col:[]};F3.bake(b.F,out,toneOf(b),s);parts.push(s)}}
   const k=1/(1+size*1.4),v=new V(R(-.5,.5),R(0,.7)*k,R(-.5,.5)).multiplyScalar(.5+push*.5*k),w=new V(R(-1,1),R(-1,1),R(-1,1)).multiplyScalar(R(.6,4.2)*k*(.4+push*.6));if(dir)v.addScaledVector(dir,push*R(.7,2)*k+.12)
   if(lifted)v.y+=lifted*k
   if(F3.launch(parts,F,F.c,F.h,v,w,b.skin))return
  }
  crumbs(b,c,F,dir,push,size)
 }
 function crumbs(b,c,F,dir,push,size,n=0){
  const far=c.distanceTo(camera.position);if(far>55)return
  n||=clamp(Math.round(size*7),1,7)*(far>24?.5:1)
  const v=()=>{const w=new V(R(-1,1),R(-.2,1.4),R(-1,1));if(dir)w.addScaledVector(dir,R(.2,1.6)*push);return w},q=()=>new V(...F3.outF(F,F.h.map(h=>R(-h,h))))
  if(b.skin==='wood')for(let i=0;i<n;i++)ImpactFX.fling('wood',q(),v(),new V(R(.008,.03),R(.004,.011),R(.05,.2)),0xd9bd90)
  else if(b.skin==='glass')for(let i=0;i<n*2;i++){const z=R(.012,.04);ImpactFX.fling('glass',q(),v(),new V(z,z*1.3,.1))}
  else for(let i=0;i<n;i++){const z=R(.012,.045);ImpactFX.fling('chip',q(),v(),new V(z*1.3,z*.75,z),b.S.tone,9)}
 }
 // One cell out. `how`: 0 it only fell, 1 it was hit.
 function cellOut(b,c){if(c.gone||c.strong&&!b.blown)return false;c.gone=b.torn=true;for(const r of c.ranges)fold(r,true);const p=b.p;(p.fresh??=new T.Box3()).expandByPoint(spot.set(c.at.x-c.F.h[0]*.7,c.ylo,c.at.z-c.F.h[0]*.7)).expandByPoint(spot.set(c.at.x+c.F.h[0]*.7,c.yhi,c.at.z+c.F.h[0]*.7));b.changed=p.changed=true;if(b.thick>.02)WallBlood.drop(c.at);return true}
 function wholeOut(b){if(b.gone)return;if(b.cells){for(const c of b.cells)cellOut(b,c);b.gone=true;return}for(const r of b.ranges)fold(r,true);b.gone=true;b.changed=b.p.changed=true;const x=aabb(b.F);(b.p.fresh??=new T.Box3()).expandByPoint(spot.set(x[0],x[1],x[2])).expandByPoint(spot.set(x[3],x[4],x[5]))}

 // ---------- damage: `reach(v)` gives what lands at a place, in hit points
 const sum=(c,d)=>{c.hp-=Math.round(d*16)/16;return c.hp<=0}
 function hurt(b,reach,dir,push,whole=false,first=null){
  if(b.gone||b.fixed)return 0
  graph(b.p)
  if(whole&&!b.cells){wholeOut(b);b.p.thrown.push([b,null,dir,push]);return 3}
  let n=0;const out=[]
  for(const c of split(b)){const d=c===first?reach(null):reach(c.at);if(!d||d<=0)continue;if(sum(c,d)&&cellOut(b,c)){out.push(c);n++}}
  for(const c of out)b.p.thrown.push([b,[c],dir,push])
  return n
 }
 const todo=new Set()
 function mark(p,dir,quiet,noise=0){p.thrown??=[];todo.add(p);p.way=dir;p.quiet=quiet;p.noise=max(p.noise||0,noise);dirty=true}
 // A round, at a point on one body.
 function hole(p,n,point,dmg,dir,quiet){
  const b=bodies(p)[n];if(!b||b.gone||b.fixed)return
  mark(p,dir,quiet);graph(p);split(b)
  let c=b.byId.get(b.G.at(F3.inF(b.F,point.x,point.y,point.z)))||null
  // On a broken face the round meets what is left just behind it.
  if(!c||c.gone){let near=.3;c=null;for(const k of b.cells){if(k.gone)continue;const l=F3.inF(k.F,point.x,point.y,point.z),d=hypot(...l.map((v,i)=>max(0,abs(v)-k.F.h[i])));if(d<near){near=d;c=k}}}
  const r=.09+.028*sqrt(max(0,dmg)/34)+(b.type==='bar'?0:.03)
  hurt(b,v=>v===null?dmg:dmg*.5*(1-v.distanceTo(point)/r),dir,.5+dmg/60,false,c)
 }
 // Everything of p round a point: `reach` as above, `can` picks the bodies.
 function area(p,point,r,reach,dir,push,can,swallow=0){
  let any=0;const q=[point.x,point.y,point.z]
  for(const b of bodies(p)){if(b.gone||!can(b))continue
   const l=F3.inF(b.F,...q),d=hypot(...l.map((v,i)=>max(0,abs(v)-b.F.h[i])));if(d>=r)continue
   any+=hurt(b,v=>v?reach(v):0,dir,push,!!swallow&&hypot(...l.map((v,i)=>abs(v)+b.F.h[i]))<swallow&&!b.slab)}
  return any
 }

 // ---------- after the dust: once a frame for each piece that changed
 function flush(){if(!todo.size)return;const l=[...todo];todo.clear();for(const p of l)after(p)
  // Taking one thing away can bring down what stood on it.
  if(todo.size)flush()}
 function after(p){
  const thrown=p.thrown.splice(0);if(!p.changed){p.noise=0;return}
  p.changed=false;p.touched=true;if(p.kind!=='pane'&&(inArena()||basin&&!basin.pvp))settling.set(p,1);const quiet=p.quiet,dir=p.way,B=p.bodies,fell=[]
  const up=solve(p)
  for(const b of B){if(b.gone||b.film)continue
   if(!b.torn){if(!up.has(b)){wholeOut(b);fell.push([b,null])}continue}
   const lost=clusters(b,c=>!up.has(c));for(const set of lost){for(const c of set)cellOut(b,Object.assign(c,{strong:false}));fell.push([b,set])}
   if(b.cells.every(c=>c.gone))b.gone=true
   // Too little left of a crate to stand: the rest of it goes too.
   else if(b.type==='shell'){const left=b.cells.filter(c=>!c.gone);if(left.reduce((s,c)=>s+c.area,0)<.42*b.cells.reduce((s,c)=>s+c.area,0)){for(const set of clusters(b,()=>true)){for(let i=0;i<set.length;i+=5)fell.push([b,set.slice(i,i+5)])}for(const c of left)cellOut(b,c);b.gone=true}}}
  films(p)
  for(const b of B)if(b.changed&&b.cells)ImpactFX.dropHoles(p,(q)=>{if(q.body!==b)return false;return !holds(b,q.at)});else if(b.changed)ImpactFX.dropHoles(p,q=>q.body===b)
  faces(p);refit(p);unhang(p,dir,quiet);loosePanes(p,dir,quiet);upper(p,dir,quiet)
  p.broken=B.every(b=>b.gone||b.film)
  if(p.fresh){opened(p.fresh.clone().expandByScalar(.35))
   if(!quiet)show2(p,thrown,fell,dir)
   p.fresh=null}
  for(const b of B)b.changed=b.blown=false
  // What has just come down may have been holding something else.
  if(fell.length){p.changed=true;todo.add(p)}
  p.noise=0;renderer.shadowMap.needsUpdate=true
 }
 function show2(p,thrown,fell,dir){
  const mid=p.fresh.getCenter(new V()),far=mid.distanceTo(camera.position);if(far>85)return
  const all=[...fell.map(([b,s])=>[b,s,dir,.35,1]),...thrown.map(t=>[...t,0])],size=([b,s])=>s?s.length*.12+(s.length===1?max(...s[0].F.h):0):b.r
  all.sort((a,b)=>size(b)-size(a));budget=far>30?14:46
  for(const [b,s,d,push,down] of all){if(!down&&b.skin!=='wood'&&s&&hash(b.n,s[0].id)<.45&&all.length>3){crumbs(b,s[0].at,s[0].F,d,push,.25);continue}throwOff(b,s,d,push)}
  // Dust, and what it sounds like: how much came away of what.
  const n=thrown.length+fell.reduce((s,[,c])=>s+(c?c.length:4),0),main=(fell[0]||thrown[0])?.[0]||p.bodies[0],k=main.skin,loud=clamp(.35+.16*sqrt(n),.4,1.7),tone=k==='wood'?0x75634a:k==='stone'?0x8f897c:0x9a9486
  if(k==='wood'||k==='cloth')ImpactFX.sound(n<3?'hitWood':'woodBreak',mid,loud,60,n<3?.75:clamp(1.15-.02*n,.75,1.1));else if(k==='metal')ImpactFX.sound('hitMetal',mid,loud,60,.6);else if(k==='glass')ImpactFX.sound('glassBreak',mid,.5,30,1.4);else{ImpactFX.sound('plasterBreak',mid,loud,60,k==='stone'?.8:1);if(k==='stone'||p.heavy)ImpactFX.sound('hitStone',mid,loud,60,.65)}
  if(far>60)return
  const spots=[...thrown,...fell].map(([b,s])=>s?s[Math.floor(s.length/2)].at:new V(...b.F.c)),puffs=min(far>25?4:12,1+Math.floor(n*.6))
  for(let i=0;i<puffs;i++){const q=spots[Math.floor(Math.random()*spots.length)];ImpactFX.puff(q,new V(R(-.7,.7),R(0,.6),R(-.7,.7)).addScaledVector(dir||upAxis,R(0,.8)),R(.35,.7)*(1+min(1.2,n*.03)),R(.8,2),tone,k==='wood'?.32:.44)}
  if(p.heavy)rubble(new V(mid.x,p.fresh.min.y+.2,mid.z),min(26,4+n*2),p.color||0x7d7667,dir)
  if(far<2.6)Lens.dust(clamp(n*.12,.2,1.6))
 }
 // Is there anything of b at this place still?
 const holds=(b,v)=>{if(b.gone)return false;if(!b.cells)return true;const l=F3.inF(b.F,v.x,v.y,v.z),c=b.byId.get(b.G.at(l));return !!c&&!c.gone}
 function stands(p,v,gap=.06,skip=null){for(const b of p.bodies){if(b.gone||b.film||b===skip)continue;const l=F3.inF(b.F,v.x,v.y,v.z);if(l.some((x,i)=>abs(x)>b.F.h[i]+gap))continue;if(!b.cells)return true;const c=b.byId.get(b.G.at(l.map((x,i)=>clamp(x,-b.F.h[i],b.F.h[i]))));if(c&&!c.gone)return true}return false}
 // Stains and posters go where the wall behind them has gone.
 function films(p){
  for(const b of p.bodies){if(!b.film||b.gone)continue
   const hosts=b.links.filter(o=>!o.film);if(!hosts.some(o=>o.changed))continue
   const at=v=>hosts.some(o=>{const l=F3.inF(o.F,v.x,v.y,v.z);return !l.some((x,i)=>abs(x)>o.F.h[i]+.09)&&holds(o,v)})
   if(!b.cells){const hit=hosts.some(o=>o.gone||o.cells&&touching(o,b).some(c=>c.gone));if(!hit)continue;split(b)}
   for(const c of b.cells)if(!c.gone&&!at(c.at))cellOut(b,c)
   b.changed=false;if(b.cells.every(c=>c.gone))b.gone=true}
 }

 // ---------- barriers. A damaged one is stood in for by narrow columns, each as
 // tall as what is left there, so a hole you can see is a hole you can use.
 function columns(p,w){
  if(w.cols)return w.cols
  const nx=clamp(Math.round(2*w.w/.3),1,60),nz=2*w.d<.8?1:clamp(Math.round(2*w.d/.45),2,14),cols=[],low=w.wasLow??w.low,high=w.wasHigh??w.high
  for(let i=0;i<nx;i++)for(let k=0;k<nz;k++)cols.push({i,k,u:-w.w+(i+.5)*2*w.w/nx,v:-w.d+(k+.5)*2*w.d/nz,items:[],slabs:null,was:null})
  Object.assign(w,{nx,nz,cols,links:[],bLow:low,bHigh:high})
  const F=F3.square({c:[w.x,(low+high)/2,w.z],a:[[w.c,0,-w.s],[0,1,0]],h:[w.w,(high-low)/2,w.d]})
  for(const b of p.bodies){if(b.film||b.type==='bit'||!F3.meet(F,b.F,-.004))continue
   w.links.push(b);const runs=spread(w,b.F);runs.forEach((r,n)=>{if(r)cols[n].items.push([b,r[0],r[1]])})}
  return cols
 }
 // How high a box stands in each column of the barrier w.
 function spread(w,F){
  const out=new Array(w.nx*w.nz).fill(null),at=F3.inF(F,w.x,F.c[1],w.z),R=hypot(w.w,w.d)+.3,from=[],to=[]
  // Only the stretch of a long wall that is near this barrier.
  for(let i=0;i<3;i++){const flat=abs(F.a[i][1])<.2;from.push(flat?max(-F.h[i],at[i]-R):-F.h[i]);to.push(flat?min(F.h[i],at[i]+R):F.h[i]);if(from[i]>to[i])return out}
  const n=from.map((v,i)=>clamp(Math.ceil((to[i]-v)/.14),1,70))
  for(let a=0;a<=n[0];a++)for(let b=0;b<=n[1];b++)for(let c=0;c<=n[2];c++){
   const q=F3.outF(F,[mix(from[0],to[0],a/n[0]),mix(from[1],to[1],b/n[1]),mix(from[2],to[2],c/n[2])]),dx=q[0]-w.x,dz=q[2]-w.z,u=dx*w.c-dz*w.s,v=dx*w.s+dz*w.c
   const i=Math.floor((u+w.w)/(2*w.w)*w.nx),k=w.nz===1?0:Math.floor((v+w.d)/(2*w.d)*w.nz);if(i<0||k<0||i>=w.nx||k>=w.nz||w.nz===1&&abs(v)>w.d+.25)continue
   const e=out[i+0*k]&&0;void e;const m=i*w.nz+k,r=out[m];if(!r)out[m]=[q[1],q[1]];else{if(q[1]<r[0])r[0]=q[1];if(q[1]>r[1])r[1]=q[1]}}
  return out
 }
 const fresh=[]
 function refit(p){
  for(const w of p.walls){
   if(w.off)continue
   columns(p,w);if(!w.links.some(b=>b.changed))continue
   const live=w.cols.map(()=>null)
   for(const b of w.links){if(!b.cells||b.gone||!b.cells.some(c=>c.gone))continue
    b.spans??=new Map();let S=b.spans.get(w);if(!S)b.spans.set(w,S=b.cells.map(c=>[c,spread(w,c.F)]))
    for(const [c,runs] of S)runs.forEach((r,n)=>{if(!r)return;const l=live[n]??(live[n]=new Map());let e=l.get(b);if(!e)l.set(b,e={all:0,left:[]});e.all++;if(!c.gone)e.left.push(r)})}
   const states=w.cols.map((q,n)=>{let hit=false;const runs=[]
    for(const [b,lo,hi] of q.items){const e=live[n]?.get(b);if(b.gone){hit=true;continue}if(e&&e.left.length<e.all){hit=true;runs.push(...e.left)}else runs.push([lo,hi])}
    if(!hit)return null
    runs.sort((a,b)=>a[0]-b[0]);const out=[];for(const [a,b] of runs){const l=out.at(-1);if(l&&a<l[1]+.16)l[1]=max(l[1],b);else out.push([a,b])}
    return out.filter(r=>r[1]-r[0]>.07).map(([a,b])=>[a<w.bLow+.14?w.bLow:max(a,w.bLow),b>w.bHigh-.14?w.bHigh:min(b,w.bHigh)]).filter(r=>r[1]>r[0]).slice(-3)})
   if(!states.some(Boolean))continue
   drop(w)
   w.cols.forEach((q,n)=>{const runs=states[n]||(q.items.length||w.links.some(b=>!b.gone)?[[w.bLow,w.bHigh]]:[])
    q.slabs??=[]
    runs.forEach((r,k)=>{let o=q.slabs[k];if(!o){o=barrier(ZERO,w.x+q.u*w.c+q.v*w.s,-999,w.z-q.u*w.s+q.v*w.c,2*w.w/w.nx+.02,.01,2*w.d/w.nz+(w.nz>1?.02:0),Math.atan2(w.s,w.c),w.m);if(w.mine)o.mine=true;q.slabs.push(o);fresh.push(o)}o.low=r[0];o.high=r[1]})
    for(let k=runs.length;k<q.slabs.length;k++)q.slabs[k].low=q.slabs[k].high=-999})
  }
  if(fresh.length)Bots.addWalls(fresh.splice(0))
 }
 // Bots learn of a new way through a moment later, many holes at a time.
 const gaps=[]
 function opened(box){if(!gaps.length)later(.12,()=>{Bots.patch(gaps.splice(0))});gaps.push(box.clone())}

 // ---------- walls. The wall keeps the triangles it was built with; the net it
 // comes apart by is only worked out when something first goes through it.
 // `thick` walls of brick and stone take a blast; rounds only chip them.
 function masonry({L,y0=0,y1,t,ang,place,roof=true,skin='stone',color=0x7d7667,arena=false,thin=null}){
  const p=piece('wall',skin),o=place(0,0),d=place(1,0).sub(o)
  Object.assign(p,{slab:true,heavy:!thin,arena,free:!roof,color,t,ang,n:new V(sin(ang),0,cos(ang)),Y:o.y,frame:{o,d,L,y0,y1}})
  return {piece:p,cut:g=>g,finish:()=>null,within(fn){const was=softPiece;softPiece=p;try{return fn()}finally{softPiece=was}}}
 }
 // The boxes a thin wall is made of, round its openings. `o` is wallRun's own
 // description of it. The grand maps lay their own faces and only tag them.
 function wall(o,run,{X,Y,Z,geo,lay,M}){
  const {len,at:along,ang}=run,y0=o.y0??0,m=masonry({L:len,y0,y1:o.y1,t:o.t,ang,skin:o.soft.skin||'plaster',color:o.soft.color,roof:!o.soft.free,thin:true,place:(s,y)=>{const [u,w]=along(0),[a,b]=along(1);return new V(X+u+(a-u)*s,Y+y,Z+w+(b-w)*s)}})
  const put=(l,r,lo,hi)=>{if(r-l<.03||hi-lo<.03)return
   const mid=(l+r)/2,[u,w]=along(mid),box=new T.BoxGeometry(r-l,hi-lo,o.t).toNonIndexed(),P=box.attributes.position,N=box.attributes.normal
   for(const [name,mat,test] of [['front',o.front,z=>z>.9],['back',o.back||o.front,z=>z<-.9],['edge',o.core||M.plaster,z=>abs(z)<.5]]){void name;const v=[],n=[];for(let i=0;i<P.count;i++)if(test(N.getZ(i))){v.push(P.getX(i),P.getY(i)+(lo+hi)/2,P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i))}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(v,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));m.within(()=>geo(lay(G,u,0,w,ang,o.s||2.32),mat,u,0,w,ang))}
   m.within(()=>barrier(ZERO,X+u,Y+(lo+hi)/2,Z+w,r-l,hi-lo,o.t,ang,m.piece.skin))}
  let s=0;for(const h of run.holes){const l=h.s-h.w/2,r=h.s+h.w/2,b=y0+(h.y||0);put(s,l,y0,o.y1);put(l,r,b+h.h,o.y1);put(l,r,y0,b);s=r}
  put(s,len,y0,o.y1);return m.piece
 }
 // A thick wall made of ordinary boxes in the group `g`. It starts at (x, z).
 function panel(g,{x,z,ang=0,L,y0=0,y1,t,color,skin,roof=false,arena=false}){
  const c=cos(ang),s=sin(ang),m=masonry({L,y0,y1,t,ang,color,skin,roof,arena,place:(a,y)=>new V(g.position.x+x+c*a,g.position.y+y,g.position.z+z-s*a)})
  return {piece:m.piece,take:m.within,done:()=>m.piece}
 }
 // A wall laid in separate blocks, each a lump of its own.
 function stack({t,ang,y1,place,color,wide,n,skin='stone'}){
  const p=piece('blocks',skin),o=place(0,0),d=place(1,0).sub(o)
  Object.assign(p,{heavy:true,free:true,color,t,ang,n:new V(sin(ang),0,cos(ang)),Y:o.y,frame:{o,d,L:wide*n,y0:0,y1}})
  const within=fn=>{const was=softPiece;softPiece=p;try{return fn()}finally{softPiece=was}}
  return {within,add:(i,j,lo,hi,fn)=>within(fn),finish(){}}
 }
 // Low cover of concrete or stone that only a blast breaks.
 function rock(fn,color=0x7d7667){soft('rock',()=>{const p=softPiece;p.heavy=true;p.color=color;fn()},'stone')}
 // ---------- what hangs on a wall. Panelling, frames and stains become parts of
 // it; a window, a door or boards of their own go when a third behind them has.
 const inWall=(p,v)=>{const {o,d}=p.frame,x=v.x-o.x,z=v.z-o.z;return [x*d.x+z*d.z,v.y-o.y,x*p.n.x+z*p.n.z]}
 const corner=new V(),middle=new V()
 function hang(o,geo,matrix){
  let own=o.userData.piece;const house=own?.auto?own:null,firm=o.userData.firm;if(house)own=null;if(own&&own.kind!=='pane'&&own.kind!=='door'&&own.kind!=='boards'||own?.held)return
  const walls=at(scope).filter(p=>p.frame);if(!walls.length)return
  geo.computeBoundingBox();const b=geo.boundingBox;b.getCenter(middle).applyMatrix4(matrix)
  for(const p of walls){
   if(firm&&!p.arena)continue // furniture with a barrier of its own stays
   const {L,y0,y1}=p.frame,[s,y,z]=inWall(p,middle);if(abs(z)>p.t/2+(p.arena?.36:.3)||s<-.05||s>L+.05||y<y0-.1||y>y1+.12)continue
   let a=9e9,A=-9e9,c=9e9,C=-9e9,e=9e9,E=-9e9
   const P=geo.attributes.position,step=max(1,Math.floor(P.count/400));for(let i=0;i<P.count;i+=step){const v=inWall(p,corner.fromBufferAttribute(P,i).applyMatrix4(matrix));a=min(a,v[0]);A=max(A,v[0]);c=min(c,v[1]);C=max(C,v[1]);e=min(e,v[2]);E=max(E,v[2])}
   // In a furnished house only flat things this far out hang on the wall.
   if(p.arena&&abs(z)>p.t/2+.2&&(firm||E-e>.2))continue
   if(E-e>p.t+.55||C-c>(y1-y0)*.75&&A-a<.6&&!o.userData.loose||A-a>L*.9&&L>3&&A-a>4)continue
   if(own){own.held=true;(p.hung??=[]).push({piece:own,rect:[a,A,c,C]});return}
   o.userData.piece=p;o.userData.dress=true;if(firm){p.walls.push(firm);const i=house?house.walls.indexOf(firm):-1;if(i>=0)house.walls.splice(i,1)}return
  }
 }
 // Barriers belonging to something in the wall, such as a barred window.
 function fit(p,s0,s1,y0,y1,fn){
  if(!p)return fn()
  const was=softPiece,box=softPiece={walls:[]};try{fn()}finally{softPiece=was}
  p.walls.push(...box.walls)
 }
 function unhang(p,dir,quiet){for(const h of p.hung||[]){const q=h.piece;if(q.broken)continue
  let n=0,out=0;const b=p.bodies[0];if(!b.cells||!b.slab)continue
  const [a,A,c,C]=h.rect;for(const k of b.cells){const s=k.s[0]+b.F.h[0],y=k.s[1]+b.F.h[1]+p.frame.y0;if(s>a-.3&&s<A+.3&&y>c-.3&&y<C+.3){n++;if(k.gone)out++}}
  if(out>=max(1,n*.34)){if(q.kind==='pane'){if(!q.n)continue;if(!q.shards)crack(q,0,0);q.hp=0;shatter(q,dir,1.4,quiet)}else burst(q,dir,quiet)}}}
 // A window whose frame has gone does not stay in the air.
 function loosePanes(p,dir,quiet){
  if(!p.fresh)return
  const box=p.fresh.clone().expandByScalar(.15)
  for(const q of sets[p.key]){if(q.kind!=='pane'||q.broken||!q.n||!q.box.intersectsBox(box))continue
   let n=0,held=0;q.edge.forEach((e,i)=>{const f=q.edge[(i+1)%q.edge.length];for(const t of [0,.5]){n++;const v=world(q,mix(e[0],f[0],t)*1.02,mix(e[1],f[1],t)*1.02);if(stands(p,v,.1))held++}})
   q.had??=held;if(held<n*.4&&q.had>held){if(!q.shards)crack(q,0,0);q.hp=0;shatter(q,dir,1.2,quiet)}}
 }
 // Whatever stood on it comes down as well.
 function upper(p,dir,quiet){
  if(p.kind==='wall'||p.kind==='pane'||!p.fresh)return
  for(const q of sets[p.key]){if(q===p||q.broken||q.kind!=='crate'&&q.kind!=='bottle'||q.box.isEmpty())continue
   const b=q.box;if(b.min.y<p.box.min.y+.05||b.min.y>p.box.max.y+.14||b.min.x>p.box.max.x-.04||b.max.x<p.box.min.x+.04||b.min.z>p.box.max.z-.04||b.max.z<p.box.min.z+.04)continue
   let had=0,on=0;for(let i=0;i<4;i++)for(let k=0;k<4;k++){const v=corner.set(mix(b.min.x,b.max.x,(i+.5)/4),b.min.y-.03,mix(b.min.z,b.max.z,(k+.5)/4));if(!p.bodies.some(o=>{const l=F3.inF(o.F,v.x,v.y,v.z);return !o.film&&!l.some((x,j)=>abs(x)>o.F.h[j]+.1)}))continue;had++;if(stands(p,v,.1))on++}
   if(had>2&&on<had*.5)burst(q,dir,quiet)}
 }
 // All of a piece at once: it comes apart into the bodies it was built from.
 function burst(p,dir,quiet){
  if(p.broken)return
  p.broken=true;mark(p,dir,quiet,1);graph(p)
  for(const b of bodies(p)){if(b.gone)continue
   if(b.type==='shell'||p.kind==='bottle'){for(const set of clusters(Object.assign(b,{cells:split(b)}),()=>true))for(let i=0;i<set.length;i+=4)p.thrown.push([b,set.slice(i,i+4),dir,.8])}
   else if(b.cells){for(const set of clusters(b,()=>true))p.thrown.push([b,set,dir,.5])}else p.thrown.push([b,null,dir,.5])
   b.blown=true;wholeOut(b)}
 }
 // Broken brick and stone lying where a wall was, until the match ends.
 let heap=null,heaped=0
 function rubble(at,n,color,dir){
  if(!heap){heap=new T.InstancedMesh(brokenStone(2),Radiance.light(std(0xffffff,{roughness:1})),340);heap.frustumCulled=false;heap.castShadow=heap.receiveShadow=true;heap.raycast=()=>{};heap.count=0;scene.add(heap)}
  const o=new T.Object3D(),tint=new T.Color();for(let k=0;k<n;k++){const i=heaped++%340,far=R(0,1)**.6*1.25,a=R(0,TAU),x=at.x+cos(a)*far+(dir?.x||0)*R(0,1.1),z=at.z+sin(a)*far+(dir?.z||0)*R(0,1.1),s=R(.05,.2)*(1.25-far*.5)
   o.position.set(x,solidY(x,z,at.y+.5)+s*.35,z);o.rotation.set(R(0,TAU),R(0,TAU),R(0,TAU));o.scale.set(s*1.3,s*.8,s);o.updateMatrix();heap.setMatrixAt(i,o.matrix);heap.setColorAt(i,tint.set(color).multiplyScalar(R(.55,.95)));heap.count=min(340,max(heap.count,i+1))}
  heap.instanceMatrix.needsUpdate=true;heap.instanceColor.needsUpdate=true
 }
 // ---------- one hit, on every machine: [piece, body, x, y, z, damage, dx, dy, dz]
 // body -1 is a boot or a blade: a small patch of whatever is there.
 const story=()=>typeof Campaign!=='undefined'&&!!Campaign.active
 const barred=p=>p.auto&&story()&&!inArena()
 function apply(key,h,quiet=false){
  const p=sets[key]?.[h[0]];if(!p||barred(p))return
  const point=new V(h[2],h[3],h[4]),dir=new V(h[6],h[7],h[8]),dmg=h[5];dirty=true
  if(p.kind==='pane'){if(p.n)hitPane(p,point,dmg,dir,quiet);return}
  if(p.broken||p.arena&&!inArena()&&story())return
  if(p.kind==='bottle'){if(h[1]>=-1)burst(p,dir,quiet);return}
  if(h[1]<0){mark(p,dir,quiet);area(p,point,.3,v=>dmg*(1-.75*v.distanceTo(point)/.3),dir,1.1,b=>b.shot);return}
  hole(p,h[1],point,dmg,dir,quiet)
 }
 // An explosion: worked out alike everywhere from where it was and how big.
 function blast(p,r,quiet=false){
  dirty=true
  if(!quiet&&state==='play'){const near=1-p.distanceTo(camera.position)/(r*2.6);if(near>0){Jolt.add(3.4*near);Lens.dust(2*near)}
   const y=solidY(p.x,p.z,p.y+.4);if(p.y-y<1.6)for(let i=0;i<9;i++)ImpactFX.puff(new V(p.x+R(-.5,.5),y+.15,p.z+R(-.5,.5)),new V(R(-3,3),R(.2,1.8),R(-3,3)),R(.9,1.7),R(1.4,3),0x9c9182,.42)}
  for(const l of live)for(const q of l){
   if(q.kind==='pane'){
    if(q.broken||!q.n)continue
    const d=q.c.distanceTo(p);if(d<r*1.7){const dir=q.c.clone().sub(p).normalize();if(!q.shards)crack(q,0,0);q.hp=0;shatter(q,dir,2.2,quiet)}
    else if(d<r*2.4)hitPane(q,q.c,40,q.c.clone().sub(p).normalize(),quiet);continue}
   if(q.broken||q.box.isEmpty()||barred(q)||q.arena&&!inArena()&&story())continue
   const wide=min(r*.5,3),thick=q.kind==='rock'||q.kind==='blocks'?min(r*.33,2.2):min(r*.29,2.4);if(q.box.distanceToPoint(p)>=wide)continue
   if(q.kind==='bottle'){burst(q,q.box.getCenter(new V()).sub(p).normalize(),quiet);continue}
   const dir=q.box.clampPoint(p,new V()).sub(p);if(dir.lengthSq()<.01)q.box.getCenter(dir).sub(p);dir.normalize();mark(q,dir,quiet,2)
   for(const b of bodies(q))if(!b.gone&&b.p.heavy)b.blown=true
   const heavy=b=>q.heavy||b.skin==='stone'||b.skin==='metal'&&b.thick>.05
   area(q,p,wide,v=>{const d=v.distanceTo(p);return 520*(1-d/wide)+40},dir,2.4,b=>!heavy(b),wide*.62)
   area(q,p,thick,v=>{const d=v.distanceTo(p);return d<thick?260*(1-d/thick)+62:0},dir,2,heavy)
  }
 }
 // The battering ram: a hole you can walk through, in anything but stone. The
 // place is where its head lands; the hole reaches from the shins to the head.
 function slam(p,dir,quiet=false){
  dirty=true;const flat=new V(dir.x,0,dir.z).normalize(),side=new V(flat.z,0,-flat.x),d=new V();let any=0
  if(!quiet){ImpactFX.sound('hitWood',p,1.7,70,.42);ImpactFX.sound('hitStone',p,.8,60,.5)}
  for(const l of live)for(const q of l){
   if(q.kind==='pane'){if(q.broken||!q.n)continue;d.copy(q.c).sub(p);const z=d.dot(flat);if(z>-.5&&z<1.1&&abs(d.dot(side))<.5+q.w*.3&&abs(d.y)<1+q.h*.3){if(!q.shards)crack(q,0,0);q.hp=0;shatter(q,flat,1.8,quiet);any++}continue}
   if(q.broken||q.box.isEmpty()||q.box.distanceToPoint(p)>1.2||barred(q)||q.arena&&!inArena()&&story())continue
   if(q.kind==='bottle'){if(q.box.distanceToPoint(p)<.6)burst(q,flat,quiet);continue}
   mark(q,flat,quiet,2)
   // A brick partition under its plaster takes two or three swings.
   const hard=q.heavy?.4:1;any+=area(q,p,1.25,v=>{d.copy(v).sub(p);const z=d.dot(flat);if(z<-.55||z>.95)return 0;const k=hypot(d.dot(side)/.62,d.y/1.08);return k>=1?0:hard*330*(1-.62*k*k)},flat,2.1,b=>b.ram)}
  return any+(inArena()?0:ramDoor(p))
 }

 // ---------- telling the others
 let queue=null
 const inArena=()=>typeof Arena!=='undefined'&&Arena.live?.()
 const send=m=>{if(inArena())Arena.say(m);else if(basin&&!basin.pvp)sendBasin(m)}
 const cut=(v,k=100)=>Math.round(v*k)/k
 function deal(p,body,point,dmg,dir){
  const h=[p.i,body,cut(point.x),cut(point.y),cut(point.z),cut(dmg,10),cut(dir.x),cut(dir.y),cut(dir.z)]
  if(!queue||queue.m!==p.key||queue.h.length>=24){const q=queue={t:'smash',m:p.key,h:[]};queueMicrotask(()=>{if(queue===q)queue=null;send(q)})}
  queue.h.push(h);apply(p.key,h)
 }
 const MOST=9 // the widest blast there is, the same limit on both ends
 function boom(p,r){const b=[cut(p.x),cut(p.y),cut(p.z),cut(clamp(r,0,MOST))];blast(new V(b[0],b[1],b[2]),b[3]);send({t:'smash',b})}
 function ram(p,dir){const r=[cut(p.x),cut(p.y),cut(p.z),cut(dir.x),cut(dir.y),cut(dir.z)];const n=slam(new V(r[0],r[1],r[2]),new V(r[3],r[4],r[5]));send({t:'smash',r});return n}
 // Two machines that hear of the same hits in another order can end up a cell
 // apart. A second after a piece has settled each one says what it makes of it,
 // and the one that has lost more tells the other which.
 const settling=new Map()
 const goneOf=p=>{const l=[];for(const b of p.bodies||[])if(!b.film){if(b.gone)l.push([b.n]);else if(b.torn){const c=b.cells.filter(c=>c.gone).map(c=>c.id).sort((a,b)=>a-b);if(c.length)l.push([b.n,...c])}}return l}
 const signOf=l=>{let h=7;for(const e of l)for(const v of [...e,-1])h=(Math.imul(h,31)+v+1)|0;return h}
 function settle(dt){
  if(!settling.size)return
  for(const [p,t] of settling)if(t>dt)settling.set(p,t-dt);else{settling.delete(p);send({t:'smash',m:p.key,k:[p.i,signOf(goneOf(p))]})}
 }
 function tell(p){
  let part=[],n=0;const all=goneOf(p),go=()=>{if(part.length)send({t:'smash',m:p.key,g:[p.i,...part]});part=[];n=0}
  for(const e of all)for(let i=1;i===1||i<e.length;i+=300){const q=e.length===1?e:[e[0],...e.slice(i,i+300)];if(n+q.length>900)go();part.push(q);n+=q.length}
  go()
 }
 function agree(p,l){
  const whole=v=>Number.isInteger(v)&&v>=0;graph(p);p.thrown??=[]
  let any=false;for(const e of l){if(!Array.isArray(e)||!e.length||e.length>301||!e.every(whole))continue
   const b=p.bodies[e[0]];if(!b||b.gone||b.fixed||b.film)continue
   if(e.length===1){wholeOut(b);any=true;continue}
   split(b);for(const id of e.slice(1)){const c=b.byId.get(id);if(c&&cellOut(b,Object.assign(c,{strong:false})))any=true}
   if(b.cells.every(c=>c.gone))b.gone=true}
  if(any){mark(p,new V(0,0,1),true);p.changed=true}
 }
 const fine=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
 // From another machine: checked before it is used.
 function hear(m){
  if(m.b!==undefined){if(fine(m.b,4))blast(new V(m.b[0],m.b[1],m.b[2]),clamp(m.b[3],0,MOST));return}
  if(m.r!==undefined){if(fine(m.r,6)&&hypot(m.r[3],m.r[5])>.05)slam(new V(m.r[0],m.r[1],m.r[2]),new V(m.r[3],m.r[4],m.r[5]));return}
  if(typeof m.m!=='string'||!Object.hasOwn(sets,m.m))return
  if(m.k!==undefined){const p=(fine(m.k,2)||fine(m.k,3))&&sets[m.m][m.k[0]];if(!p||p.kind==='pane'||settling.has(p)||todo.has(p))return
   // An answer carries a third number, so that nobody answers an answer.
   const mine=signOf(goneOf(p));if(mine!==m.k[1]){if(m.k.length===2)send({t:'smash',m:p.key,k:[p.i,mine,1]});tell(p)}return}
  if(m.g!==undefined){const p=Array.isArray(m.g)&&m.g.length<1000&&Number.isInteger(m.g[0])&&sets[m.m][m.g[0]];if(p&&p.kind!=='pane')agree(p,m.g.slice(1));return}
  if(!Array.isArray(m.h))return
  for(const h of m.h.slice(0,24))if(fine(h,9)&&Number.isInteger(h[0])&&Number.isInteger(h[1])){h[5]=clamp(h[5],0,400);apply(m.m,h)}
 }

 // ---------- shooting
 // How hard a gun's round hits, a rifle being one.
 const force=gun=>clamp((Arena.bite(gun)||34)/34,.3,3.4)
 const HARD={wood:[.34,.55],plaster:[.27,.5],cloth:[.4,.25],rubber:[.2,1.2],metal:[.035,.7],tile:[.06,1.1]}
 const bodyAt=c=>{const p=c?.piece;if(!p||p.kind==='pane')return null;bodies(p);return c.part?.body||null}
 // The way of a round: through glass freely, through thin wood, plaster and
 // cloth with less left each time, and no further than stone or steel.
 function pierce(from,dir,limit,gun){
  const F=force(gun),o=from.clone(),passed=[];let used=0,keep=1,c=surfaceShot(o,dir,limit)
  for(let n=0;n<4;n++){
   if(c.distance>=limit-used-.01||c.kind==='earth'||c.kind==='water')break
   const skin=c.skin,H=HARD[skin],b=bodyAt(c),hollow=b?.type==='shell'&&skin!=='metal';if(!H)break
   const q=o.clone().addScaledVector(dir,c.distance)
   let deep=H[0]*(skin==='metal'||skin==='tile'?1:min(1.5,sqrt(F)))
   if(hollow&&!b.cells){const l=F3.inF(b.F,q.x,q.y,q.z),d=b.F.a.map(a=>a[0]*dir.x+a[1]*dir.y+a[2]*dir.z),far=[0,1,2].reduce((m,i)=>abs(d[i])<1e-6?m:min(m,((d[i]>0?b.F.h[i]:-b.F.h[i])-l[i])/d[i]),9);deep=clamp(far+.05,.05,2.4)}
   const probe=q.clone().addScaledVector(dir,deep),back=surfaceShot(probe,dir.clone().negate(),deep,c.object)
   if(back.distance>=deep-.004||back.kind==='earth')break
   const thick=deep-back.distance,loss=hollow?.42/F:clamp((.1+thick*2.1)*H[1]/F,.04,1);if(keep*(1-loss)<.16)break
   const start=used+c.distance;used+=c.distance+thick+.012;o.addScaledVector(dir,c.distance+thick+.012);keep*=1-loss
   passed.push({at:start,out:used,contact:c,point:q,exit:probe.addScaledVector(dir,-back.distance),far:{...back,n:back.n},keep})
   c=surfaceShot(o,dir,limit-used)
  }
  return {...c,distance:used+c.distance,passed}
 }
 // Everything a round met on its way to `best`: marks, breaks, what it has left.
 function through(contact,from,dir,best,gun){
  const F=force(gun);let keep=1
  for(const s of contact.passed||[]){if(s.at>=best)break
   ImpactFX.strike(s.contact,s.point,dir,{power:F});if(s.out<best){keep=s.keep;ImpactFX.strike(s.far,s.exit,dir,{out:true,power:F,quiet:true})}
   touch(s.contact,s.point,dir,34*F)}
  glass(from,dir,best,gun)
  return keep
 }
 function glass(from,dir,best,gun){const d=34*force(gun);for(const g of panes(from,dir,best))deal(g.p,-1,g.point,d,dir)}
 // Damage where something breakable was hit.
 function touch(c,point,dir,dmg){const b=bodyAt(c);if(!b||b.gone||c.piece.broken||barred(c.piece))return;if(b.shot)deal(c.piece,b.n,point,dmg,dir)}
 // A bot's round, on the machine that runs the bots.
 function shot(from,to,gun){
  const dir=to.clone().sub(from),l=dir.length();if(l<.2)return
  dir.divideScalar(l);glass(from,dir,l+.02,gun);const start=to.clone().addScaledVector(dir,-min(.25,l*.5)),c=surfaceShot(start,dir,.5)
  if(c.piece&&c.distance<.48)touch(c,start.addScaledVector(dir,c.distance),dir,34*force(gun))
 }
 // A boot or a blade: breaks glass at once, and thin things in a few.
 function kick(from,dir,contact,reach){
  let did=false
  for(const g of panes(from,dir,min(reach+.25,contact.distance+.05))){deal(g.p,-1,g.point,120,dir);did=true}
  const b=contact.distance<reach?bodyAt(contact):null
  if(b&&!contact.piece.broken&&b.shot&&!barred(contact.piece)){const q=from.clone().addScaledVector(dir,contact.distance);did=true
   deal(contact.piece,-1,q,62,dir)
   ImpactFX.sound(contact.skin==='plaster'?'hitPlaster':'hitWood',q,1.2,30,.7);for(let i=0;i<3;i++)ImpactFX.puff(q,new V(R(-.6,.6),R(0,.6),R(-.6,.6)),.4,.9,contact.skin==='plaster'?0x8f897c:0x75634a,.4);Jolt.add(.5)}
  return did
 }
 const crunch=p=>{for(const l of litter)if(abs(p.y-l.y)<.5&&hypot(p.x-l.x,p.z-l.z)<l.r)return true;return false}

 // ---------- rounds and matches: what is broken stays broken until the next match
 const tidy=()=>{Lens.clear();Jolt.clear()}
 let dirty=false
 function reset(){
  queue=null;todo.clear();settling.clear();coming=[];waits.length=gaps.length=0;if(heap){heap.count=0;heaped=0}F3.clear();ImpactFX.clear();Lens.clear();Jolt.clear();litter.length=0
  if(!dirty)return
  dirty=false
  for(const l of Object.values(sets))for(const p of l){
   if(p.art){p.art.removeFromParent();for(const o of p.art.children)o.geometry.dispose();p.art=null}
   p.shards=null;p.hp=p.full;for(const r of p.ranges)fold(r,false)
   for(const K of p.cut?.values()||[])remove(K.m);for(const m of p.core?.values()||[])remove(m);p.cut=p.core=null
   for(const b of p.bodies||[]){b.gone=b.changed=b.blown=b.torn=false;b.cells=b.byId=b.G=b.near=b.spans=null}
   if(p.thrown)p.thrown.length=0
   if(p.broken||p.touched)for(const w of p.walls){lift(w);for(const q of w.cols||[])for(const o of q.slabs||[])o.low=o.high=-999}
   p.broken=p.touched=p.changed=false;p.fresh=null
  }
  renderer.shadowMap.needsUpdate=true
 }
 // Only the place being played is looked at.
 function show(key){live.length=0;for(const l of key==='ring'?[sets.town,sets.ring]:[sets[key]||sets.town])if(l)live.push(l)}
 const waits=[]
 const later=(t,fn)=>waits.push({t,fn})
 // The ram is on its way: what it will land on is cut up a little each frame
 // before it gets there, so that the blow itself costs next to nothing.
 let coming=[]
 function ready(p){
  coming=[];dirty=true
  for(const l of live)for(const q of l){
   if(q.kind==='pane'||q.kind==='bottle'||q.broken||q.box.isEmpty()||q.box.distanceToPoint(p)>1.2||barred(q)||q.arena&&!inArena()&&story())continue
   coming.push(()=>graph(q))
   for(const b of bodies(q)){if(b.gone||b.cells||b.fixed||b.film||!b.ram)continue
    const v=F3.inF(b.F,p.x,p.y,p.z);if(hypot(...v.map((v,i)=>max(0,abs(v)-b.F.h[i])))<1.2)coming.push(()=>{if(!b.gone)split(b)})}
   for(const w of q.walls)if(!w.off&&hypot(max(0,abs((p.x-w.x)*w.c-(p.z-w.z)*w.s)-w.w),max(0,abs((p.x-w.x)*w.s+(p.z-w.z)*w.c)-w.d))<1.2)coming.push(()=>columns(q,w))
  }
 }
 function prepare(){if(!coming.length)return;const t=performance.now();while(coming.length&&performance.now()-t<5)coming.shift()()}
 function step(dt){if(!live.length)show('town');flush();settle(dt);prepare();for(let i=waits.length-1;i>=0;i--)if((waits[i].t-=dt)<=0)waits.splice(i,1)[0].fn();F3.step(dt);ImpactFX.step(dt);Lens.step(dt)}
 return {soft,survey,house,temple,pane,open,close,note,merged,find,isPane,wall,panes,pierce,through,touch,glass,shot,kick,ram,ready,boom,hear,force,crunch,reset,tidy,masonry,panel,stack,rock,fit,show,step,flush,bodyAt,carry:1,
  get pieces(){return sets},get debug(){return {deal,apply,blast,burst,slam,bodies,graph,solve,split,live,stands,settling:()=>[...settling].map(([p,t])=>[p.i,t])}}}
})()
