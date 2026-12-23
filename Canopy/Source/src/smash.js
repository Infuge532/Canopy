// Things that break: glass, wooden crates and doors, bottles, and thin walls.
//
// While a map is built, `Smash.soft(kind,fn)` tags every mesh and barrier made
// inside fn as one piece. The pieces are still merged with the rest of the map,
// so they cost no extra draw calls: consolidate() and the kit's done() record
// which vertices belong to which piece, and breaking one folds its triangles
// away. Ids count up in building order, which is the same on every machine.
//
// Damage only ever adds up and nothing mends before the next round, so it does
// not matter in which order two machines hear about two shots.
const Smash=(()=>{
 const R=ImpactFX.R,sets={},live=[],PLY=.42
 const hp={crate:150,door:95,bottle:1,pane:100,cell:88}
 const ZERO={position:new V()}
 let scope='town'
 // ---------- building
 const at=k=>sets[k]??(sets[k]=[])
 const open=key=>{scope=key;at(key)},close=()=>{scope='town'}
 function piece(kind,skin){const l=at(scope),p={key:scope,i:l.length,kind,skin,hp:hp[kind]??100,full:hp[kind]??100,ranges:[],walls:[],box:new T.Box3(),broken:false};l.push(p);return p}
 function soft(kind,fn,skin='wood'){
  if(softPiece)return fn()
  softPiece=piece(kind,skin);try{return fn()}finally{softPiece=null}
 }
 // Called for every mesh about to be merged: where its vertices will be.
 const spot=new V()
 function note(list,o,start,geo,matrix){
  const p=o.userData.piece;if(!p)return
  const count=geo.attributes.position.count
  if(p.kind==='pane'&&!p.edge)outline(p,o)
  if(p.kind!=='wall')for(let i=0,a=geo.attributes.position;i<a.count;i++)p.box.expandByPoint(spot.fromBufferAttribute(a,i).applyMatrix4(matrix))
  const cells=o.userData.cells
  if(cells)for(const [c,s,n] of cells)list.push({start:start+s,count:n,piece:p,cell:c})
  else list.push({start,count,piece:p,cell:-1})
 }
 function merged(m,list){
  if(!list.length)return
  m.userData.soft=list.sort((a,b)=>a.start-b.start)
  for(const r of list){r.mesh=m;(r.cell<0?r.piece.ranges:r.piece.cells[r.cell].ranges).push(r)}
 }
 // Which piece a triangle belongs to.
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
 const hash=(a,b=0,c=0)=>{let h=Math.imul(a+1,374761393)^Math.imul(b+7,668265263)^Math.imul(c+13,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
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

 // ---------- crates, doors, bottles
 function burst(p,dir,quiet){
  if(p.broken)return
  p.broken=true;for(const r of p.ranges)fold(r,true);p.walls.forEach(drop);ImpactFX.dropHoles(p)
  const b=p.box,c=b.getCenter(new V()),s=b.getSize(new V())
  // Whatever stood on it comes down as well.
  for(const q of sets[p.key])if(!q.broken&&(q.kind==='crate'||q.kind==='bottle')&&q!==p&&abs(q.box.min.y-b.max.y)<.13&&q.box.min.x<b.max.x-.06&&q.box.max.x>b.min.x+.06&&q.box.min.z<b.max.z-.06&&q.box.max.z>b.min.z+.06)burst(q,dir,quiet)
  if(quiet)return
  const far=c.distanceTo(camera.position),inside=()=>new V(R(b.min.x,b.max.x),R(b.min.y,b.max.y),R(b.min.z,b.max.z))
  const push=(up=1)=>{const v=new V(R(-1.4,1.4),R(.2,2.2)*up,R(-1.4,1.4));if(dir)v.addScaledVector(dir,R(.4,2.4));return v}
  if(p.kind==='bottle'){ImpactFX.sound('glassBreak',c,.5,26,1.5);for(let i=0;i<12;i++){const z=R(.012,.04);ImpactFX.fling('glass',inside(),push(.6),new V(z,z*1.3,.1))}return}
  ImpactFX.sound('woodBreak',c,1.2,60)
  if(far>60)return
  const big=far>28?8:20,l=clamp(max(s.x,s.z)*.62,.3,.9)
  for(let i=0;i<big;i++)ImpactFX.fling('wood',inside(),push(),new V(R(.05,.11),R(.012,.024),l*R(.35,1)),0xd8c3a0,6)
  for(let i=0;i<big*1.5;i++)ImpactFX.fling('wood',inside(),push(1.3),new V(R(.006,.02),R(.004,.012),R(.05,.2)),0xe2cda6)
  for(let i=0;i<6;i++)ImpactFX.puff(inside(),push(.3).multiplyScalar(.5),R(.5,1),R(.8,1.8),0x75634a,.42)
  if(far<2.6)Lens.dust(.9)
 }

 // ---------- thin walls: a net of cells over the run, each its own chunk.
 // `o` is wallRun's own description of the wall; `keep(s,y)` names what stays.
 function wall(o,run,{X,Y,Z,geo,lay,M}){
  const {len,at:along,ang}=run,H=o.y1-(o.y0??0),y0=o.y0??0,t=o.t,holes=run.holes,keep=o.soft.keep||(()=>false)
  const stops=[0,len];for(const h of holes)stops.push(h.s-h.w/2,h.s+h.w/2);stops.sort((a,b)=>a-b)
  const tops=[0,H];for(const h of holes)if(!tops.some(v=>abs(v-h.h)<.06))tops.push(h.h);if(o.soft.low)tops.push(o.soft.low);tops.sort((a,b)=>a-b)
  const net=stops=>{const out=[];for(let i=0;i<stops.length-1;i++){const a=stops[i],b=stops[i+1];if(b-a<.02)continue;const n=max(1,Math.round((b-a)/PLY));for(let k=0;k<n;k++)out.push({v:a+(b-a)*k/n,hard:k===0})}out.push({v:stops.at(-1),hard:true});return out}
  const xs=net(stops),ys=net(tops),nx=xs.length-1,ny=ys.length-1,free=(i,j)=>{const s=(xs[i].v+xs[i+1].v)/2,y=(ys[j].v+ys[j+1].v)/2;return !holes.some(h=>abs(s-h.s)<h.w/2&&y<h.h)}
  const salt=Math.round(o.a[0]*13+o.a[1]*71),torn=i=>holes.some(h=>h.kind==='break'&&abs(abs(xs[i].v-h.s)-h.w/2)<.02)
  const knot=(i,j)=>{let x=xs[i].v,y=ys[j].v;const g=PLY*.38;if(!xs[i].hard||torn(i)&&y>.05&&y<H-.05)x+=g*(2*hash(salt,i,j)-1);if(!ys[j].hard||(ys[j].v>.05&&ys[j].v<H-.05&&!o.soft.low))y+=g*(2*hash(salt+5,i,j)-1);return [x,y]}
  // Pieces of about seven metres, so each joins the block it stands in.
  const parts=max(1,Math.round(len/7))
  for(let q=0;q<parts;q++){
   const i0=Math.round(nx*q/parts),i1=Math.round(nx*(q+1)/parts),p=piece('wall','plaster');p.cells=[];p.cols=[];p.t=t
   const mid=(xs[i0].v+xs[i1].v)/2,[mu,mw]=along(mid),buf={front:[],back:[],side:[]},cuts={front:[],back:[],side:[]}
   for(let i=i0;i<i1;i++){const col=[];p.cols.push(col);for(let j=0;j<ny;j++){
    if(!free(i,j))continue
    const c=p.cells.length,k=[knot(i,j),knot(i+1,j),knot(i+1,j+1),knot(i,j+1)].map(([x,y])=>[x-mid,y+y0]),z=t/2,s=(xs[i].v+xs[i+1].v)/2,y=(ys[j].v+ys[j+1].v)/2,add=(name,...v)=>{const b=buf[name],from=b.length/3;for(const w of v)b.push(...w);cuts[name].push([c,from,v.length])}
    // Every edge has a kink in it, the same one for both its neighbours.
    const seam=(a,b,h,flat)=>{const v=flat?0:.075*(2*h-1),l=hypot(b[0]-a[0],b[1]-a[1])||1,m=.35+.3*((h*7)%1),s=a[0]+a[1]<b[0]+b[1]?1:-1,u=s>0?a:b,w=s>0?b:a;return [u[0]+(w[0]-u[0])*m-(w[1]-u[1])/l*v,u[1]+(w[1]-u[1])*m+(w[0]-u[0])/l*v]}
    const g=[k[0],seam(k[0],k[1],hash(salt+9,i,j),j===0||ys[j].hard&&!torn(i)&&!torn(i+1)&&ys[j].v<.05),k[1],seam(k[1],k[2],hash(salt+17,i+1,j),i+1===nx||xs[i+1].hard&&!torn(i+1)),k[2],seam(k[2],k[3],hash(salt+9,i,j+1),j+1===ny),k[3],seam(k[3],k[0],hash(salt+17,i,j),i===0||xs[i].hard&&!torn(i))]
    const f=g.map(([x,y])=>[x,y,z]),b=g.map(([x,y])=>[x,y,-z]),cx=g.reduce((q,v)=>q+v[0]/8,0),cy=g.reduce((q,v)=>q+v[1]/8,0),F=[],B=[],e=[]
    for(let n=0;n<8;n++){const m=(n+1)%8;F.push([cx,cy,z],f[n],f[m]);B.push([cx,cy,-z],b[m],b[n]);e.push(f[n],b[n],b[m],f[n],b[m],f[m])}
    add('front',...F);add('back',...B);add('side',...e)
    const [cu,cw]=along(s);col.push(c)
    p.cells.push({i:i-i0,j,s,y:y+y0,lo:ys[j].v+y0,hi:ys[j+1].v+y0,at:new V(X+cu,Y+y+y0,Z+cw),hp:hp.cell,gone:false,strong:!!keep(s,y),root:j===0||j===ny-1||i===0||i===nx-1,ranges:[]})
   }}
   p.box.setFromPoints(p.cells.map(c=>c.at)).expandByScalar(.4);p.n=new V(sin(ang),0,cos(ang))
   for(const name in buf){const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(buf[name],3));G.computeVertexNormals();softPiece=p;const m=geo(lay(G,mu,0,mw,ang,o.s||2.32),name==='front'?o.front:name==='back'?(o.back||o.front):M.plaster,mu,0,mw,ang);softPiece=null;m.userData.cells=cuts[name]}
   // Whole, it is a few plain slabs; the narrow ones come with the first hole.
   const slab=(a,b,lo,hi)=>{if(b-a<.03||hi-lo<.03)return;const [u,w]=along((a+b)/2);p.walls.push(barrier(ZERO,X+u,Y+(lo+hi)/2,Z+w,b-a,hi-lo,t,ang,'plaster'))}
   let s=xs[i0].v;const end=xs[i1].v;for(const h of holes){const l=max(xs[i0].v,h.s-h.w/2),r=min(end,h.s+h.w/2);if(r<=l)continue;slab(s,l,y0,y0+H);slab(l,r,y0+h.h,y0+H);s=r}
   slab(s,end,y0,y0+H)
   p.column=n=>{const i=i0+n,m=(xs[i].v+xs[i+1].v)/2,[u,w]=along(m);return [X+u,Z+w,xs[i+1].v-xs[i].v+.02]};p.Y=Y;p.ang=ang
  }
 }
 // The barrier of a holed wall: each column keeps one slab per standing run.
 function refit(p){
  if(!p.slim){
   p.walls.forEach(drop);p.slim=p.slimAll||p.cols.map(()=>[])
   if(!p.slimAll){p.slimAll=p.slim;const made=[];p.cols.forEach((col,n)=>{const [x,z,w]=p.column(n);for(let k=0;k<3;k++){const o=barrier(ZERO,x,-999,z,w,.01,p.t,p.ang,'plaster');p.slim[n].push(o);made.push(o)}});Bots.addWalls(made)}
  }
  p.cols.forEach((col,n)=>{const runs=[];for(const c of col){const q=p.cells[c];if(q.gone)continue;const l=runs.at(-1);if(l&&abs(l[1]-q.lo)<.01)l[1]=q.hi;else runs.push([q.lo,q.hi])}
   p.slim[n].forEach((o,k)=>{o.low=runs[k]?p.Y+runs[k][0]:-999;o.high=runs[k]?p.Y+runs[k][1]:-999})})
 }
 function cellOut(p,c,dir,quiet){
  const q=p.cells[c];if(q.gone||q.strong)return false
  q.gone=true;for(const r of q.ranges)fold(r,true);ImpactFX.dropHoles(p,c);WallBlood.drop(q.at)
  if(quiet)return true
  const far=q.at.distanceTo(camera.position);if(far>55)return true
  const n=far>22?4:11,v=()=>{const w=new V(R(-.9,.9),R(-.2,1.5),R(-.9,.9)),k=dir?Math.sign(dir.dot(p.n))||1:(Math.random()<.5?1:-1);return w.addScaledVector(p.n,k*R(.3,2.6))}
  for(let i=0;i<n;i++){const z=R(.02,.085)*(i<3?1.5:1);ImpactFX.fling('chip',q.at.clone().add(new V(R(-.18,.18),R(-.18,.18),R(-.18,.18))),v(),new V(z*1.3,z*.5,z),0xd6cebd,8)}
  for(let i=0;i<4;i++)ImpactFX.fling('wood',q.at.clone().add(new V(R(-.15,.15),R(-.15,.15),R(-.15,.15))),v(),new V(R(.02,.032),.007,R(.12,.34)),0xcbb48e,6)
  for(let i=0;i<3;i++)ImpactFX.puff(q.at,v().multiplyScalar(.45),R(.6,1.15),R(1,2.4),0x8f897c,.5)
  if(far<2.4)Lens.dust(.7)
  return true
 }
 // Chunks no longer joined to the floor, the ceiling or the next wall fall too.
 function settle(p,dir,quiet){
  const key=(i,j)=>i*64+j,by=new Map();p.cells.forEach((q,c)=>{if(!q.gone)by.set(key(q.i,q.j),c)})
  // The edge of a piece in the middle of a wall leans on its neighbour.
  const wide=p.cols.length-1,seen=new Set(),todo=[...by.values()].filter(c=>{const q=p.cells[c];return q.root||q.strong||q.i===0||q.i===wide})
  for(const c of todo)seen.add(c)
  while(todo.length){const q=p.cells[todo.pop()];for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=by.get(key(q.i+a,q.j+b));if(n!==undefined&&!seen.has(n)){seen.add(n);todo.push(n)}}}
  for(const c of by.values())if(!seen.has(c))cellOut(p,c,dir,quiet)
 }
 function hitCells(p,list,dir,quiet){
  let any=false;for(const [c,dmg] of list){const q=p.cells[c];if(!q||q.gone||q.strong)continue;q.hp-=dmg;if(q.hp<=0)any=cellOut(p,c,dir,quiet)||any}
  if(!any)return
  p.touched=true;settle(p,dir,quiet);refit(p)
  if(!quiet)ImpactFX.sound('plasterBreak',p.cells[list[0][0]].at,1.1,55)
 }
 const near=(p,point,r)=>p.cells.map((q,c)=>[c,q.at.distanceTo(point)]).filter(([,d])=>d<r)

 // ---------- one hit, on every machine: [piece, cell, x, y, z, damage, dx, dy, dz]
 function apply(key,h,quiet=false){
  const p=sets[key]?.[h[0]];if(!p)return
  const point=new V(h[2],h[3],h[4]),dir=new V(h[6],h[7],h[8]),dmg=h[5];dirty=true
  if(p.kind==='pane'){if(p.n)hitPane(p,point,dmg,dir,quiet);return}
  if(p.kind==='wall'){
   if(h[1]<0){hitCells(p,near(p,point,.46).map(([c,d])=>[c,dmg*(1-.4*d/.46)]),dir,quiet);return}
   hitCells(p,[[h[1],dmg]],dir,quiet);return}
  if(p.broken)return
  p.hp-=dmg;if(p.hp<=0)burst(p,dir,quiet)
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
   if(q.kind==='wall'){if(q.box.distanceToPoint(p)<r*.62){const c=near(q,p,r*.62).map(([c,d])=>[c,220*(1-d/(r*.62))+40]);if(c.length)hitCells(q,c,q.cells[c[0][0]].at.clone().sub(p).normalize(),quiet)}continue}
   if(q.broken||q.box.isEmpty())continue
   const d=q.box.distanceToPoint(p);if(d<r*.7){q.hp-=260*(1-d/(r*.7))+30;if(q.hp<=0)burst(q,q.box.getCenter(new V()).sub(p).normalize(),quiet)}
  }
 }

 // ---------- telling the others
 let queue=null
 const inArena=()=>typeof Arena!=='undefined'&&Arena.live?.()
 const send=m=>{if(inArena())Arena.say(m);else if(basin&&!basin.pvp)sendBasin(m)}
 const cut=(v,k=100)=>Math.round(v*k)/k
 function deal(p,cell,point,dmg,dir){
  const h=[p.i,cell,cut(point.x),cut(point.y),cut(point.z),cut(dmg,10),cut(dir.x),cut(dir.y),cut(dir.z)]
  if(!queue||queue.m!==p.key||queue.h.length>=24){const q=queue={t:'smash',m:p.key,h:[]};queueMicrotask(()=>{if(queue===q)queue=null;send(q)})}
  queue.h.push(h);apply(p.key,h)
 }
 function boom(p,r){const b=[cut(p.x),cut(p.y),cut(p.z),cut(r)];blast(new V(b[0],b[1],b[2]),b[3]);send({t:'smash',b})}
 const fine=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
 // From another machine: checked before it is used.
 function hear(m){
  if(m.b!==undefined){if(fine(m.b,4))blast(new V(m.b[0],m.b[1],m.b[2]),clamp(m.b[3],0,7));return}
  if(typeof m.m!=='string'||!Object.hasOwn(sets,m.m)||!Array.isArray(m.h))return
  for(const h of m.h.slice(0,24))if(fine(h,9)&&Number.isInteger(h[0])&&Number.isInteger(h[1])){h[5]=clamp(h[5],0,400);apply(m.m,h)}
 }

 // ---------- shooting
 // How hard a gun's round hits, a rifle being one.
 const force=gun=>clamp((Arena.bite(gun)||34)/34,.3,3.4)
 const HARD={wood:[.34,.55],plaster:[.27,.5],cloth:[.4,.25],rubber:[.2,1.2],metal:[.035,.7],tile:[.06,1.1]}
 // The way of a round: through glass freely, through thin wood, plaster and
 // cloth with less left each time, and no further than stone or steel.
 function pierce(from,dir,limit,gun){
  const F=force(gun),o=from.clone(),passed=[];let used=0,keep=1,c=surfaceShot(o,dir,limit)
  for(let n=0;n<4;n++){
   if(c.distance>=limit-used-.01||c.kind==='earth'||c.kind==='water')break
   const skin=c.skin,H=HARD[skin];if(!H)break
   const q=o.clone().addScaledVector(dir,c.distance),hollow=c.piece&&c.piece.kind!=='wall'
   let deep=H[0]*(skin==='metal'||skin==='tile'?1:min(1.5,sqrt(F)))
   if(hollow){const b=c.piece.box,far=[0,1,2].reduce((m,k)=>{const a='xyz'[k],d=dir[a];return abs(d)<1e-6?m:min(m,((d>0?b.max[a]:b.min[a])-q[a])/d)},9);deep=clamp(far+.05,.05,2.4)}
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
 function touch(c,point,dir,dmg){if(c?.piece&&!c.piece.broken&&c.piece.kind!=='pane')deal(c.piece,c.cell,point,c.piece.kind==='wall'?dmg*1.05:dmg,dir)}
 // A bot's round, on the machine that runs the bots.
 function shot(from,to,gun){
  const dir=to.clone().sub(from),l=dir.length();if(l<.2)return
  dir.divideScalar(l);glass(from,dir,l+.02,gun);const start=to.clone().addScaledVector(dir,-min(.25,l*.5)),c=surfaceShot(start,dir,.5)
  if(c.piece&&c.distance<.48)touch(c,start.addScaledVector(dir,c.distance),dir,34*force(gun))
 }
 // A boot or a blade: breaks glass at once, a crate in three, a wall in two.
 function kick(from,dir,contact,reach){
  let did=false
  for(const g of panes(from,dir,min(reach+.25,contact.distance+.05))){deal(g.p,-1,g.point,120,dir);did=true}
  if(contact.distance<reach&&contact.piece&&!contact.piece.broken){const q=from.clone().addScaledVector(dir,contact.distance);did=true
   if(contact.piece.kind==='wall')deal(contact.piece,-1,q,62,dir);else deal(contact.piece,-1,q,56,dir)
   ImpactFX.sound(contact.skin==='plaster'?'hitPlaster':'hitWood',q,1.2,30,.7);for(let i=0;i<3;i++)ImpactFX.puff(q,new V(R(-.6,.6),R(0,.6),R(-.6,.6)),.4,.9,contact.skin==='plaster'?0x8f897c:0x75634a,.4);Jolt.add(.5)}
  return did
 }
 const crunch=p=>{for(const l of litter)if(abs(p.y-l.y)<.5&&hypot(p.x-l.x,p.z-l.z)<l.r)return true;return false}

 // ---------- rounds
 let dirty=false
 function reset(){
  queue=null;waits.length=0;ImpactFX.clear();Lens.clear();Jolt.clear();litter.length=0
  if(!dirty)return
  dirty=false
  for(const l of Object.values(sets))for(const p of l){
   if(p.art){p.art.removeFromParent();for(const o of p.art.children)o.geometry.dispose();p.art=null}
   p.shards=null;p.hp=p.full;for(const r of p.ranges)fold(r,false)
   if(p.cells){if(p.slim){for(const s of p.slim)for(const o of s)o.low=o.high=-999;p.slim=null}for(const q of p.cells){q.hp=hp.cell;q.gone=false;for(const r of q.ranges)fold(r,false)}}
   if(p.broken||p.touched)p.walls.forEach(lift);p.broken=p.touched=false
  }
 }
 // Only the place being played is looked at.
 function show(key){live.length=0;const l=sets[key]||sets.town;if(l)live.push(l)}
 const waits=[]
 const later=(t,fn)=>waits.push({t,fn})
 function step(dt){if(!live.length)show('town');for(let i=waits.length-1;i>=0;i--)if((waits[i].t-=dt)<=0)waits.splice(i,1)[0].fn();ImpactFX.step(dt);Lens.step(dt)}
 return {soft,pane,open,close,note,merged,find,isPane,wall,panes,pierce,through,touch,glass,shot,kick,boom,hear,force,crunch,reset,show,step,carry:1,
  get pieces(){return sets},get debug(){return {deal,apply,blast,burst}}}
})()
