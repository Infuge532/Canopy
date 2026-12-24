// How things come apart. A part of the world is one of three shapes: a bar (a
// post, a baluster, a rail), a plate (a wall, a plank, a sheet) or a hollow
// shell (a crate, a drum). The first time something hits it, its own triangles
// are cut along an uneven net of cells, so what breaks out has the outline of a
// real break and still wears the paint it had. Nothing is cut before that.
//
// The net is worked out from numbers alone, never from chance, so every machine
// in a match cuts the same thing the same way.
const Fracture=(()=>{
 const R=ImpactFX.R
 const hash=(a,b=0,c=0)=>{let h=Math.imul(a+1,374761393)^Math.imul(b+7,668265263)^Math.imul(c+13,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}

 // ---------- frames: a centre, three axes and half sizes, as plain numbers
 const v0=new V()
 function frameOf(geo,matrix){
  if(!geo.boundingBox)geo.computeBoundingBox()
  const b=geo.boundingBox,e=matrix.elements,c=b.getCenter(v0),F={c:[0,0,0],a:[],h:[]},cx=c.x,cy=c.y,cz=c.z
  for(let i=0;i<3;i++)F.c[i]=e[i]*cx+e[4+i]*cy+e[8+i]*cz+e[12+i]
  const half=[(b.max.x-b.min.x)/2,(b.max.y-b.min.y)/2,(b.max.z-b.min.z)/2],ax=[0,1,2].map(i=>{const l=hypot(e[i*4],e[i*4+1],e[i*4+2])||1;return {h:half[i]*l,v:[e[i*4]/l,e[i*4+1]/l,e[i*4+2]/l]}})
  ax.sort((p,q)=>q.h-p.h);F.h=ax.map(a=>a.h);F.a=ax.map(a=>a.v);return square(F)
 }
 const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const square=F=>{F.a[2]=cross3(F.a[0],F.a[1]);return F}
 const inF=(F,x,y,z)=>{x-=F.c[0];y-=F.c[1];z-=F.c[2];return F.a.map(a=>a[0]*x+a[1]*y+a[2]*z)}
 const outF=(F,p)=>[0,1,2].map(i=>F.c[i]+F.a[0][i]*p[0]+F.a[1][i]*p[1]+F.a[2][i]*p[2])
 const tall=F=>abs(F.a[0][1])*F.h[0]+abs(F.a[1][1])*F.h[1]+abs(F.a[2][1])*F.h[2]
 // Do two turned boxes come within `gap` of each other?
 // Asked many thousands of times by one hit, so it makes nothing new.
 const mD=new Float64Array(9),mE=new Float64Array(9),mT=new Float64Array(3)
 function meet(A,B,gap){
  const ac=A.c,bc=B.c,ah=A.h,bh=B.h,x=bc[0]-ac[0],y=bc[1]-ac[1],z=bc[2]-ac[2]
  const far=(A.far??=hypot(ah[0],ah[1],ah[2]))+(B.far??=hypot(bh[0],bh[1],bh[2]))+gap*1.75
  if(x*x+y*y+z*z>far*far)return false
  for(let i=0;i<3;i++){const a=A.a[i],t=mT[i]=a[0]*x+a[1]*y+a[2]*z;let r=ah[i]+gap
   for(let j=0;j<3;j++){const b=B.a[j],d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];mD[i*3+j]=d;r+=bh[j]*(mE[i*3+j]=abs(d))}
   if(abs(t)>r)return false}
  for(let j=0;j<3;j++){const b=B.a[j];if(abs(b[0]*x+b[1]*y+b[2]*z)>bh[j]+gap+ah[0]*mE[j]+ah[1]*mE[3+j]+ah[2]*mE[6+j])return false}
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){const d=mD[i*3+j],l=1-d*d;if(l<1e-4)continue
   const i1=(i+1)%3,i2=(i+2)%3,j1=(j+1)%3,j2=(j+2)%3
   if(abs(mT[i2]*mD[i1*3+j]-mT[i1]*mD[i2*3+j])>ah[i1]*mE[i2*3+j]+ah[i2]*mE[i1*3+j]+bh[j1]*mE[i*3+j2]+bh[j2]*mE[i*3+j1]+gap)return false}
  return true
 }

 // ---------- the net
 // `n`: cells along each axis. Each cell is everything nearest to its own site.
 function net(F,n,salt){
  const s=F.h.map((h,i)=>2*h/n[i]),big=max(...s.filter((_,i)=>n[i]>1),.02),w=s.map((v,i)=>1/(n[i]>1?v*v:big*big))
  const site=(i,j,k)=>[i,j,k].map((q,x)=>n[x]>1?-F.h[x]+(q+.5+.74*(hash(salt+x*31,i+j*57,k)-.5))*s[x]:(hash(salt+x*31,i+j*57,k)-.5)*min(1.1*F.h[x],big*.5))
  const id=(i,j,k)=>i+n[0]*(j+n[1]*k),flat=n[2]===1,off=[]
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-1;c<=1;c++)if((a||b||c)&&(n[1]>1||!b)&&(n[2]>1||!c)&&(flat||abs(a)<2&&abs(b)<2))off.push([a,b,c])
  off.sort((p,q)=>p[0]*p[0]+p[1]*p[1]+p[2]*p[2]-q[0]*q[0]-q[1]*q[1]-q[2]*q[2])
  function planes(i,j,k){
   const A=site(i,j,k),out=[]
   // Two slices of the cell, front and back, tell which neighbours touch it.
   let rings=flat&&n[1]>1?[-F.h[2],F.h[2]].map(z=>[[-3,-3],[3,-3],[3,3],[-3,3]].map(([x,y])=>[A[0]+x*s[0],A[1]+y*s[1],z])):null
   for(const [a,b,c] of off){const I=i+a,J=j+b,K=k+c;if(I<0||J<0||K<0||I>=n[0]||J>=n[1]||K>=n[2])continue
    const B=site(I,J,K),N=[0,1,2].map(x=>w[x]*(B[x]-A[x])),l=hypot(...N)||1;let d=0;for(let x=0;x<3;x++){d+=w[x]*(B[x]*B[x]-A[x]*A[x])/2;N[x]/=l}d/=l
    if(rings){if(!rings.some(r=>r.some(v=>N[0]*v[0]+N[1]*v[1]+N[2]*v[2]>d)))continue
     rings=rings.map(r=>{const o=[];r.forEach((v,q)=>{const u=r[(q+1)%r.length],e=N[0]*v[0]+N[1]*v[1]+N[2]*v[2]-d,f=N[0]*u[0]+N[1]*u[1]+N[2]*u[2]-d;if(e<=0)o.push(v);if(e<=0!==f<=0){const t=e/(e-f);o.push([v[0]+(u[0]-v[0])*t,v[1]+(u[1]-v[1])*t,v[2]])}});return o})}
    out.push({N,d,nb:id(I,J,K)})}
   return {A,out}
  }
  // The cell a point is in.
  function at(p){
   const c=p.map((v,x)=>n[x]>1?Math.floor((v+F.h[x])/s[x]):0);let best=-1,far=1e9
   for(let i=max(0,c[0]-1);i<=min(n[0]-1,c[0]+1);i++)for(let j=max(0,c[1]-1);j<=min(n[1]-1,c[1]+1);j++)for(let k=max(0,c[2]-1);k<=min(n[2]-1,c[2]+1);k++){
    const q=site(i,j,k),d=w[0]*(q[0]-p[0])**2+w[1]*(q[1]-p[1])**2+w[2]*(q[2]-p[2])**2;if(d<far){far=d;best=id(i,j,k)}}
   return best
  }
  return {n,s,site,planes,at,id}
 }
 // Triangles, sixteen numbers a corner: place (in the frame), normal, uv, rim, aged.
 const STR=16
 function clip(q,N,d){
  const out=[];let any=false
  for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],e=N[0]*a[0]+N[1]*a[1]+N[2]*a[2]-d,f=N[0]*b[0]+N[1]*b[1]+N[2]*b[2]-d
   if(e<=0)out.push(a);else any=true
   if(e<=0!==f<=0){const t=e/(e-f),v=new Array(STR);for(let k=0;k<STR;k++)v[k]=a[k]+(b[k]-a[k])*t;out.push(v)}}
  return any?out:q
 }
 // Cut the triangles of `lists` ([{r,tris}]) among the cells of the net.
 function cut(F,G,lists){
  const cells=new Map(),plan=new Map(),{n,s}=G
  for(const {r,tris} of lists)for(let f=0;f<tris.length;f+=3){
   const t=[tris[f],tris[f+1],tris[f+2]],lo=[],hi=[]
   for(let x=0;x<3;x++){if(n[x]===1){lo.push(0);hi.push(0);continue}const a=min(t[0][x],t[1][x],t[2][x]),b=max(t[0][x],t[1][x],t[2][x]);lo.push(max(0,min(n[x]-1,Math.floor((a+F.h[x])/s[x]-1.05))));hi.push(max(0,min(n[x]-1,Math.floor((b+F.h[x])/s[x]+1.05))))}
   for(let k=lo[2];k<=hi[2];k++)for(let j=lo[1];j<=hi[1];j++)for(let i=lo[0];i<=hi[0];i++){
    const key=G.id(i,j,k);let P=plan.get(key);if(!P)plan.set(key,P=G.planes(i,j,k))
    // Most cells near a triangle turn out not to touch it at all.
    let miss=false;for(const p of P.out){const N=p.N,d=p.d;if(N[0]*t[0][0]+N[1]*t[0][1]+N[2]*t[0][2]>=d&&N[0]*t[1][0]+N[1]*t[1][1]+N[2]*t[1][2]>=d&&N[0]*t[2][0]+N[1]*t[2][1]+N[2]*t[2][2]>=d){miss=true;break}}
    if(miss)continue
    let q=t;for(const p of P.out){q=clip(q,p.N,p.d);if(q.length<3)break}
    if(q.length<3)continue
    const o=q[0];let area=0;for(let m=1;m<q.length-1;m++){const u=[0,1,2].map(x=>q[m][x]-o[x]),v=[0,1,2].map(x=>q[m+1][x]-o[x]);area+=hypot(...cross3(u,v))/2}
    if(area<1e-7)continue
    let c=cells.get(key);if(!c)cells.set(key,c={id:key,i,j,k,s:P.A,planes:P.out,tris:new Map(),seg:new Map(),lo:[9e9,9e9,9e9],hi:[-9e9,-9e9,-9e9],area:0,gone:false})
    c.area+=area;for(const v of q)for(let x=0;x<3;x++){if(v[x]<c.lo[x])c.lo[x]=v[x];if(v[x]>c.hi[x])c.hi[x]=v[x]}
    let list=c.tris.get(r);if(!list)c.tris.set(r,list=[]);for(let m=1;m<q.length-1;m++)list.push(q[0],q[m],q[m+1])
    if(q===t)continue
    for(let m=0;m<q.length;m++){const a=q[m],b=q[(m+1)%q.length];for(const p of P.out)if(abs(p.N[0]*a[0]+p.N[1]*a[1]+p.N[2]*a[2]-p.d)<1e-5&&abs(p.N[0]*b[0]+p.N[1]*b[1]+p.N[2]*b[2]-p.d)<1e-5&&hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>1e-5){let l=c.seg.get(p.nb);if(!l)c.seg.set(p.nb,l=[]);const e=[1,2].map(z=>[0,1,2].map(x=>q[(m+z)%q.length][x]-a[x])),nn=cross3(e[0],e[1]);l.push([a,b,nn]);break}}
   }}
  return cells
 }
 // The broken face between a cell and one that has gone: rough stone bulges,
 // wood comes away in splinters. Written into `out` as [x,y,z] in the frame.
 const TH=.026
 function cap(c,nb,style,out){
  const S=c.seg.get(nb),P=c.planes.find(p=>p.nb===nb);if(!S||!P)return
  const N=P.N
  if(style.shell){for(const [a,b,t] of S){const l=hypot(...t)||1,q=v=>[v[0]-t[0]/l*TH,v[1]-t[1]/l*TH,v[2]-t[2]/l*TH],A=q(a),B=q(b);out.push(a,b,B,a,B,A)}return}
  let x=0,y=0,z=0;for(const [a,b] of S){x+=a[0]+b[0];y+=a[1]+b[1];z+=a[2]+b[2]}const k=1/(S.length*2),C=[x*k,y*k,z*k];let reach=0;for(const [a] of S)reach=max(reach,hypot(a[0]-C[0],a[1]-C[1],a[2]-C[2]))
  const tag=c.id*7+nb,D=min(style.depth,reach*1.5),dome=C.map((v,i)=>v+N[i]*D*(.35+.5*hash(tag,3)))
  const mid=new Map(),inner=v=>{const key=Math.round(v[0]*500)+','+Math.round(v[1]*500)+','+Math.round(v[2]*500);let m=mid.get(key);if(!m){const h=hash(tag,Math.round(v[0]*311)+Math.round(v[1]*173),Math.round(v[2]*97)),e=D*(style.wood?h*h*1.5:.3+.6*h),t=.32+.2*hash(tag+1,Math.round(h*999));mid.set(key,m=[0,1,2].map(i=>mix(v[i],C[i],t)+N[i]*e))}return m}
  for(const [a,b] of S){const A=inner(a),B=inner(b);out.push(a,b,B,a,B,A,A,B,dome)}
  if(!style.rim)return
  // On the face, the skin flakes back from the break a little way, unevenly.
  for(const [a,b,t] of S){const l=hypot(...t)||1,u=t.map(v=>v/l),L=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(abs(dot3(u,N))>.6||L<.012)continue
   const back=N.map((v,i)=>-(v-u[i]*dot3(u,N))),n=max(1,Math.ceil(L/.026)),at=k=>{const f=k/n,p=[0,1,2].map(i=>mix(a[i],b[i],f)+u[i]*.0016),h=hash(tag+k*7,Math.round(p[0]*400),Math.round(p[1]*400)),w=style.rim*(.12+1.1*h*h)*(k===0||k===n?.7:1);return [p,p.map((v,i)=>v+back[i]*w)]}
   let q=at(0);for(let k=1;k<=n;k++){const e=at(k);out.push(q[0],e[0],e[1],q[0],e[1],q[1]);q=e}}
 }

 // ---------- broken faces: one texture for each kind of stuff
 const cores={}
 function core(kind){
  if(cores[kind])return cores[kind]
  const map=canvasTex(256,256,(c,w,h)=>{let s=77;const r=(a=0,b=1)=>a+(b-a)*((s=s*16807%2147483647)/2147483647)
   c.fillStyle=kind==='wood'?'#b8a68a':'#c6c2ba';c.fillRect(0,0,w,h)
   if(kind==='wood')for(let i=0;i<420;i++){const x=r(0,w),l=r(20,150),y=r(-40,h);c.strokeStyle=i%3?`rgba(${r(205,232)|0},${r(188,212)|0},${r(152,180)|0},${r(.2,.6)})`:`rgba(78,58,38,${r(.15,.5)})`;c.lineWidth=r(.6,2.6);c.beginPath();c.moveTo(x,y);c.lineTo(x+r(-4,4),y+l);c.stroke()}
   else for(let i=0;i<900;i++){const x=r(0,w),y=r(0,h),q=r(1,kind==='stone'?11:6),v=r(0,1);c.fillStyle=v>.5?`rgba(255,252,244,${r(.05,.3)})`:`rgba(52,46,38,${r(.05,.32)})`;c.beginPath();for(let k=0;k<6;k++)c.lineTo(x+cos(k*1.05)*q*r(.5,1),y+sin(k*1.05)*q*r(.5,1));c.fill()}
  });map.wrapS=map.wrapT=T.RepeatWrapping
  return cores[kind]=Radiance.light(std(0xffffff,{map,vertexColors:true,roughness:kind==='metal'?.5:.96,metalness:kind==='metal'?.6:0,side:T.DoubleSide}))
 }
 const tint=new T.Color()
 // Corners in the frame `F` to plain arrays in the world, flat shaded.
 function bake(F,tris,color,into){
  const e1=new V(),e2=new V();tint.set(color)
  for(let i=0;i<tris.length;i+=3){const p=[0,1,2].map(k=>outF(F,tris[i+k]));e1.set(p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]);e2.set(p[2][0]-p[0][0],p[2][1]-p[0][1],p[2][2]-p[0][2]);e1.cross(e2).normalize()
   const j=.8+.26*hash(i,Math.round(p[0][0]*71),Math.round(p[0][1]*53))
   for(let k=0;k<3;k++){const q=tris[i+k];into.pos.push(...p[k]);into.nor.push(e1.x,e1.y,e1.z);into.uv.push((q[1]+q[2]*.7)*2.1,(q[0]+q[2]*.7)*2.1);into.col.push(tint.r*j,tint.g*j,tint.b*j)}}
 }

 // ---------- loose lumps: real pieces of the thing, which fall, knock and lie.
 // One mesh a material; a lump moves by having its own corners written again.
 const ROOM=24000,pools=new Map(),lumps=[],MOST=130
 function pool(mat,aged,tinted){
  let P=pools.get(mat);if(P)return P
  const g=new T.BufferGeometry(),put=(n,k)=>{const a=new T.BufferAttribute(new Float32Array(ROOM*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a)}
  put('position',3);put('normal',3);put('uv',2);if(aged){put('rim',4);put('aged',4)}if(tinted)put('color',3)
  const m=new T.Mesh(g,mat);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.raycast=()=>{};m.matrixAutoUpdate=false;scene.add(m);g.setDrawRange(0,0)
  pools.set(mat,P={m,g,at:0,top:0,own:[],aged,tinted});return P
 }
 function room(P,n){
  if(P.at+n>ROOM)P.at=0
  const a=P.at,b=a+n;P.at=b;P.top=max(P.top,b)
  // Whatever lay here longest makes way.
  P.own=P.own.filter(o=>{if(o.start>=b||o.start+o.count<=a)return true;wipe(P,o);o.lump.live=false;return false})
  P.g.setDrawRange(0,P.top);return a
 }
 const flag=(a,s,n)=>{a.addUpdateRange(s*a.itemSize,n*a.itemSize);a.needsUpdate=true}
 function wipe(P,o){P.g.attributes.position.array.fill(0,o.start*3,(o.start+o.count)*3);flag(P.g.attributes.position,o.start,o.count)}
 // parts: [{mat,aged,pos,nor,uv,rim,agd,col}] in world space. F: the frame the
 // lump's half sizes `h` are measured in, `c` its centre.
 function launch(parts,F,c,h,v,w,skin,life=0){
  let live=0;for(const l of lumps)if(!l.rest)live++
  if(live>=MOST)return null
  const L={p:new V(...c),q:new T.Quaternion(),v:v.clone(),w:w.clone(),h:h.map(x=>max(x,.006)),a:F.a.map(a=>new V(...a)),parts:[],skin,t:0,still:0,rest:false,live:true,hit:0,floor:null,look:0}
  L.i=[L.h[1]**2+L.h[2]**2,L.h[0]**2+L.h[2]**2,L.h[0]**2+L.h[1]**2].map(x=>3/max(x,.0016))
  for(const s of parts){const n=s.pos.length/3;if(!n||n>ROOM/4)continue
   const P=pool(s.mat,s.aged,!!s.col),start=room(P,n),A=P.g.attributes,base=new Float32Array(n*3)
   for(let i=0;i<n*3;i++)base[i]=s.pos[i]-c[i%3]
   A.uv.array.set(s.uv,start*2);flag(A.uv,start,n)
   if(P.aged){if(s.rim){A.rim.array.set(s.rim,start*4);A.aged.array.set(s.agd,start*4);for(let i=0;i<n;i++)A.aged.array[(start+i)*4]=-1}flag(A.rim,start,n);flag(A.aged,start,n)}
   if(P.tinted){A.color.array.set(s.col,start*3);flag(A.color,start,n)}
   const o={P,start,count:n,base,nor:Float32Array.from(s.nor),lump:L};P.own.push(o);L.parts.push(o)}
  if(!L.parts.length)return null
  lumps.push(L);place(L);return L
 }
 const tmp=new V(),rr=new V(),vc=new V(),im=new V(),dq=new T.Quaternion()
 function place(L){
  const {x,y,z,w}=L.q,m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]
  for(const o of L.parts){const P=o.P.g.attributes.position.array,N=o.P.g.attributes.normal.array,b=o.base,n=o.nor
   for(let i=0,j=o.start*3;i<b.length;i+=3,j+=3){const a=b[i],c=b[i+1],d=b[i+2],e=n[i],f=n[i+1],g=n[i+2]
    P[j]=L.p.x+m[0]*a+m[1]*c+m[2]*d;P[j+1]=L.p.y+m[3]*a+m[4]*c+m[5]*d;P[j+2]=L.p.z+m[6]*a+m[7]*c+m[8]*d
    N[j]=m[0]*e+m[1]*f+m[2]*g;N[j+1]=m[3]*e+m[4]*f+m[5]*g;N[j+2]=m[6]*e+m[7]*f+m[8]*g}
   flag(o.P.g.attributes.position,o.start,o.count);flag(o.P.g.attributes.normal,o.start,o.count)}
 }
 // Inverse inertia times a vector, in the lump's own axes.
 const ax=[new V(),new V(),new V()]
 const spinBy=(L,t)=>{const o=im.set(0,0,0);for(let i=0;i<3;i++)o.addScaledVector(ax[i],t.dot(ax[i])*L.i[i]);return o}
 const NOISE={wood:['hitWood',.62],plaster:['hitPlaster',.7],stone:['hitStone',.6],tile:['hitTile',.8],metal:['hitMetal',.7]}
 function move(L,dt){
  L.t+=dt;L.v.y-=9.8*dt;L.v.multiplyScalar(1-dt*.12);L.w.multiplyScalar(1-dt*.5)
  L.p.addScaledVector(L.v,dt);const s=L.w.length();if(s>1e-5)L.q.premultiply(dq.setFromAxisAngle(tmp.copy(L.w).divideScalar(s),min(s,24)*dt)).normalize()
  if(L.look--<=0){L.floor=solidY(L.p.x,L.p.z,L.p.y+.25);L.look=6}
  for(let i=0;i<3;i++)ax[i].copy(L.a[i]).applyQuaternion(L.q)
  let deep=0,hits=0
  for(let k=0;k<8;k++){
   rr.set(0,0,0);for(let i=0;i<3;i++)rr.addScaledVector(ax[i],(k>>i&1?1:-1)*L.h[i])
   const y=L.p.y+rr.y-L.floor;if(y>=0)continue
   hits++;deep=max(deep,-y);vc.copy(L.w).cross(rr).add(L.v);const vn=vc.y
   if(vn<0){
    if(vn<-1.6&&L.t-L.hit>.14&&max(...L.h)>.07){L.hit=L.t;const n=NOISE[L.skin]||NOISE.wood;ImpactFX.sound(n[0],L.p,clamp(-vn*.22*sqrt(max(...L.h)*2.5),.12,1.5),38,n[1]);if(L.h[0]*L.h[1]>.05)for(let q=0;q<3;q++)ImpactFX.puff(new V(L.p.x+R(-L.h[0],L.h[0]),L.floor+.06,L.p.z+R(-L.h[0],L.h[0])),new V(R(-1.2,1.2),R(.1,.6),R(-1.2,1.2)),R(.5,1),R(.8,1.8),0x857a66,.34)}
    const up=tmp.set(0,1,0).clone(),t=rr.clone().cross(up),k1=1+spinBy(L,t).cross(rr).y,j=-(1+(vn<-1?.16:0))*vn/max(k1,.2)
    L.v.y+=j;L.w.add(spinBy(L,t).multiplyScalar(j))
    // Friction, along whichever way this corner slides.
    const sl=vc.clone();sl.y=0;const l=sl.length();if(l>1e-4){sl.divideScalar(l);const f=rr.clone().cross(sl),kf=1+spinBy(L,f).cross(rr).dot(sl),g=min(.62*j,l/max(kf,.2));L.v.addScaledVector(sl,-g);L.w.add(spinBy(L,f).multiplyScalar(-g))}}
  }
  if(deep)L.p.y+=min(deep,.2)*.55
  if(hits>1){L.w.multiplyScalar(1-dt*3);L.v.x*=1-dt*2.4;L.v.z*=1-dt*2.4}
  if(hits&&L.v.lengthSq()+L.w.lengthSq()*.04<.03){if((L.still+=dt)>.22)L.rest=true}else L.still=0
  if(L.t>9)L.rest=true
 }
 function step(dt){
  if(!lumps.length)return
  let any=false,settled=false;const n=max(1,min(4,Math.ceil(dt/.0085))),q=min(dt,.05)/n
  for(let i=lumps.length-1;i>=0;i--){const L=lumps[i];if(!L.live||L.rest&&L.t<0){lumps.splice(i,1);continue}
   if(L.rest)continue
   any=true;for(let k=0;k<n&&!L.rest;k++)move(L,q)
   place(L);if(L.rest)settled=true}
  if(settled)renderer.shadowMap.needsUpdate=true
 }
 function clear(){lumps.length=0;for(const P of pools.values()){P.own.length=0;P.at=P.top=0;P.g.setDrawRange(0,0)}}
 return {hash,frameOf,square,inF,outF,tall,meet,dot3,net,cut,cap,core,bake,launch,step,clear,STR,get lumps(){return lumps}}
})()
