// 2.24.4: bots for the PvP arena. They fill a room for a 1v1 or a 2v2, as
// rivals or team-mates, beside people or with nobody else online. Only the
// host runs them. Each is a player in the room like anybody else: the host
// sends its poses, shots, hits and death through the same messages a person's
// machine sends (pvp.js), so a guest sees it move, shoot, bleed and fall, and
// the final kill replay records it. They never exist outside PvP.
//
// They play by what a person could know. Everything they see is tested along a
// line of sight against the map's walls, posts, trees and floors; footsteps
// (ears.js) and gunfire are heard, roughly; hits tell them where from. Aim is a hand on a
// mouse: a reaction time, a flick that overshoots and settles, a tremor that
// grows with range and movement, recoil pulled down imperfectly, and a choice
// of head or body. Nothing locks on, nothing sees through a wall.
const Bots=(()=>{
 let rng=Math.random
 const R=(a=0,b=1)=>a+(b-a)*rng(),pickOne=a=>a[Math.floor(rng()*a.length)]
 const gauss=()=>{let u=0;while(!u)u=rng();return sqrt(-2*Math.log(u))*cos(TAU*rng())}
 const wrap=a=>Math.atan2(sin(a),cos(a)),toward=(a,b,s)=>a<b?min(b,a+s):max(b,a-s)
 const EYE=1.62,LOW=.33,RADIUS=.28
 // Skill. react: seconds from seeing to moving the hand. notice: seconds to
 // pick out somebody in the middle of the view. omega/zeta: the hand as a
 // spring, quicker and steadier higher up; below 1 zeta overshoots. err: aim
 // error after a flick, per radian of flick, that settles over `settle`.
 // jitter: hand tremor in radians at 25 m. comp: how much recoil is pulled
 // down. head: how often the head is the mark. tol: how far off the mark a
 // shot is still taken, in mark sizes. tap: quickest finger on a semi-auto.
 const LEVELS=[
  {name:'Recruit',react:[.42,.68],notice:.6,omega:7,zeta:.5,turn:6,err:.2,settle:.7,jitter:.013,comp:.3,head:.08,tol:2.5,tap:.28,strafe:.25,crouch:.08,cover:.35,push:.3,think:[.4,.7],fov:1.0,hear:.55,burst:[4,8],pre:.35,flank:.1},
  {name:'Regular',react:[.3,.47],notice:.4,omega:9.5,zeta:.56,turn:8.5,err:.13,settle:.48,jitter:.0085,comp:.5,head:.22,tol:1.9,tap:.21,strafe:.5,crouch:.18,cover:.6,push:.45,think:[.28,.48],fov:1.1,hear:.75,burst:[3,6],pre:.6,flank:.3},
  {name:'Veteran',react:[.24,.36],notice:.28,omega:12.5,zeta:.63,turn:11,err:.085,settle:.32,jitter:.0058,comp:.68,head:.4,tol:1.5,tap:.16,strafe:.75,crouch:.28,cover:.8,push:.6,think:[.19,.33],fov:1.2,hear:.9,burst:[2,5],pre:.82,flank:.5},
  {name:'Elite',react:[.19,.27],notice:.2,omega:15,zeta:.7,turn:14,err:.06,settle:.22,jitter:.005,comp:.8,head:.5,tol:1.25,tap:.13,strafe:.9,crouch:.34,cover:.9,push:.72,think:[.13,.23],fov:1.25,hear:1,burst:[2,4],pre:.95,flank:.65}]
 // Made up for Canopy. All of them pass the room's name check.
 const NAMES=['Kestrel','Marrow','Juniper','Halden','Corvo','Sable','Tamsin','Ferro','Wren','Oskar','Lumen','Brisk','Talon','Vesper','Rook','Ember','Quill','Dorian','Calder','Pike','Sorrel','Hollis','Ansel','Mirelle','Tobin','Greer','Lazlo','Odessa']
 // How far each kind of gun stays useful, metres.
 const RANGE={shotgun:9,smg:19,pistol:20,rifle:46,lmg:44,marksman:80,sniper:150}
 const SPEED={sprint:6.3,jog:4.8,walk:3.2,ads:2.45,crouch:2}

 // ---------- the world, through an adapter so a test can use a mock map
 // area(): {x0,x1,z0,z1,step,inside(x,z,pad)}; floor(x,z,feet); bound(x,z);
 // walls: barrier boxes {x,z,low,high,w,d,c,s}; solids: posts and trunks
 // {x,z,r,bottom,top}; power(gun,part,metres); bullet(o,d,limit) optional, the
 // same test the player's rounds use; wet(x,z) optional.
 let W=null,grid=null,buckets=null
 function use(world){W=world;grid=null;buckets=null;laneSets=null;atlas=null}
 const local=(o,x,z)=>{const dx=x-o.x,dz=z-o.z;return [dx*o.c-dz*o.s,dx*o.s+dz*o.c]}
 function bucket(){
  if(buckets)return buckets
  buckets=new Map()
  for(const o of W.walls){const e=o.w+o.d+1;for(let i=Math.floor((o.x-e)/4);i<=Math.floor((o.x+e)/4);i++)for(let j=Math.floor((o.z-e)/4);j<=Math.floor((o.z+e)/4);j++){const k=i+j*65536;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o)}}
  return buckets
 }
 // A wall that has been holed is stood in for by narrow ones (smash.js).
 function addWalls(list){if(W){W.walls.push(...list);buckets=null}}
 const none=[],near=(x,z)=>bucket().get(Math.floor(x/4)+Math.floor(z/4)*65536)||none
 // The walls along a ray: the same sum as wallRay in camp.js, on this map only.
 function rayWalls(p,d,limit){
  const ex=p.x+d.x*limit,ez=p.z+d.z*limit,lx=min(p.x,ex),hx=max(p.x,ex),lz=min(p.z,ez),hz=max(p.z,ez)
  const list=limit<3?near(p.x,p.z).concat(near(ex,ez)):W.walls
  for(const o of list){
   const r=o.w+o.d;if(o.x+r<lx||o.x-r>hx||o.z+r<lz||o.z-r>hz)continue
   const [x,z]=local(o,p.x,p.z),dx=d.x*o.c-d.z*o.s,dz=d.x*o.s+d.z*o.c
   const a=(-o.w-x)/(dx||1e-9),b=(o.w-x)/(dx||1e-9),c=(-o.d-z)/(dz||1e-9),e=(o.d-z)/(dz||1e-9)
   const f=(o.low-p.y)/(d.y||1e-9),g=(o.high-p.y)/(d.y||1e-9)
   const start=max(min(a,b),min(c,e),min(f,g)),end=min(max(a,b),max(c,e),max(f,g))
   if(start<=end&&end>0&&start>=0)limit=min(limit,start)
  }
  return limit
 }
 function raySolids(p,d,limit){
  const den=d.x*d.x+d.z*d.z;if(den<.001)return limit
  for(const o of W.solids){
   const x=o.x-p.x,z=o.z-p.z,t=(x*d.x+z*d.z)/den
   if(t<0||t>limit+o.r)continue
   const q=o.r*o.r-(x-t*d.x)**2-(z-t*d.z)**2;if(q<=0)continue
   const at=max(.001,t-sqrt(q/den)),y=p.y+d.y*at
   if(y<o.top&&y>o.bottom)limit=min(limit,at)
  }
  return limit
 }
 // Open distance along a ray, quick (walls and trunks) or exact (as a round).
 const quick=(p,d,limit)=>raySolids(p,d,rayWalls(p,d,limit))
 function sight(p,d,limit){const q=quick(p,d,limit);return q<limit-.05||!W.bullet?q:min(q,W.bullet(p,d,limit))}
 function clearTo(a,b,exact){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=hypot(x,y,z);if(l<.05)return true
  const d={x:x/l,y:y/l,z:z/l};return (exact?sight:quick)(a,d,l)>=l-.12
 }
 // Pushed out of walls and trunks, as people are (wallSlide in camp.js).
 function slide(x,y,z,r=RADIUS,height=1.6){
  for(let pass=0;pass<2;pass++){
   for(const o of near(x,z)){
    if(o.high<y+.27||o.low>y+height||abs(x-o.x)>o.w+o.d+r||abs(z-o.z)>o.w+o.d+r)continue
    const [u,v]=local(o,x,z),a=o.w+r-abs(u),b=o.d+r-abs(v)
    if(a<=0||b<=0)continue
    const du=a<b?(u<0?-a:a):0,dv=a<b?0:v<0?-b:b
    x+=du*o.c+dv*o.s;z+=dv*o.c-du*o.s
   }
   for(const o of W.solids){
    if(o.top<y+.3||o.bottom>y+height)continue
    const dx=x-o.x,dz=z-o.z,rr=o.r+r,d2=dx*dx+dz*dz
    if(d2>=rr*rr)continue
    if(d2<1e-8){x=o.x+rr;continue}
    const s=rr/sqrt(d2);x=o.x+dx*s;z=o.z+dz*s
   }
  }
  return [x,z]
 }

 // ---------- the map as a grid of places to stand, with the steps between
 // 2.26: maps with floors above floors give every height at a spot (W.levels).
 // The grid then has layers: cell k is i + j*nx in layer (k / plan) and `to`
 // holds the cell each step leads to, which may be in another layer (stairs).
 // On a map with one floor there is one layer and all is as it was.
 const DIRS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]
 const colOf=k=>{const c=k%grid.plan,i=c%grid.nx;return [i,(c-i)/grid.nx]}
 function build(){
  const A=W.area(),s=A.step||.5,nx=Math.ceil((A.x1-A.x0)/s)+1,nz=Math.ceil((A.z1-A.z0)/s)+1,plan=nx*nz
  const rows=new Array(plan);let nl=1
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const x=A.x0+i*s,z=A.z0+j*s;if(!A.inside(x,z,-.4))continue
   const l=rows[i+j*nx]=W.levels?W.levels(x,z):[W.floor(x,z)];nl=max(nl,l.length)
  }
  const n=plan*nl
  const g=grid={x0:A.x0,z0:A.z0,s,nx,nz,nl,plan,n,h:new Float32Array(n),ok:new Uint8Array(n),link:new Uint8Array(n),to:new Int32Array(n*8).fill(-1),wet:new Uint8Array(n),edge:new Uint8Array(n),A}
  g.open=new Uint8Array(n)
  for(let c=0;c<plan;c++)if(rows[c])rows[c].forEach((y,l)=>{
   // A floor close over this one leaves no room to stand: the foot of a stair.
   if(!Number.isFinite(y)||rows[c].some(h=>h>y+.01&&h<y+1.5))return
   const k=c+l*plan,i=c%nx,x=A.x0+i*s,z=A.z0+(c-i)/nx*s
   g.h[k]=y;g.open[k]=1
   const [u,v]=slide(x,y,z,.3);if(hypot(u-x,v-z)>.04)return
   g.ok[k]=1;if(W.wet?.(x,z))g.wet[k]=1
  })
  for(let k=0;k<n;k++)join(g,k)
  // Cells beside a wall or a step are where cover is.
  for(let k=0;k<n;k++)if(g.ok[k])g.edge[k]=g.link[k]!==255?1:0
  return g
 }
 // The steps from one cell to those round it.
 function join(g,k){
   const {nx,nz,nl,plan}=g,some=(c,y)=>{for(let l=0;l<nl;l++)if(g.ok[c+l*plan]&&(nl===1||abs(g.h[c+l*plan]-y)<1.2))return true;return false}
   if(!g.ok[k])return
   const [i,j]=colOf(k)
   for(let d=0;d<4;d++){
    const I=i+DIRS[d][0],J=j+DIRS[d][1];if(I<0||J<0||I>=nx||J>=nz)continue
    if(d%2&&!(some(i+DIRS[d][0]+j*nx,g.h[k])&&some(i+(j+DIRS[d][1])*nx,g.h[k])))continue
    let m=-1
    for(let l=0;l<nl;l++){const q=I+J*nx+l*plan;if(g.ok[q]&&(m<0||abs(g.h[q]-g.h[k])<abs(g.h[m]-g.h[k])))m=q}
    if(m<0||nl>1&&abs(g.h[m]-g.h[k])>.46||!passable(g,k,m)||nl>1&&!(tread(at(k),at(m))&&tread(at(m),at(k))))continue
    g.link[k]|=1<<d;g.to[k*8+d]=m
    // The way back goes to the floor nearest in height, whoever asked last.
    const o=g.to[m*8+d+4];if(o<0||abs(g.h[k]-g.h[m])<abs(g.h[o]-g.h[m])){g.link[m]|=1<<(d+4);g.to[m*8+d+4]=k}
   }
 }
 // Something in the way has gone (smash.js): look again at the ground round it.
 function patch(boxes){
  const g=grid;if(!g||!W)return
  const near=new Set()
  for(const b of boxes){const i0=Math.floor((b.min.x-.6-g.x0)/g.s),i1=Math.ceil((b.max.x+.6-g.x0)/g.s),j0=Math.floor((b.min.z-.6-g.z0)/g.s),j1=Math.ceil((b.max.z+.6-g.z0)/g.s)
   for(let j=max(0,j0);j<=min(g.nz-1,j1);j++)for(let i=max(0,i0);i<=min(g.nx-1,i1);i++)for(let l=0;l<g.nl;l++)near.add(i+j*g.nx+l*g.plan)}
  for(const k of near){if(!g.open[k]||g.ok[k])continue
   const [i,j]=colOf(k),x=g.x0+i*g.s,z=g.z0+j*g.s,[u,v]=slide(x,g.h[k],z,.3);if(hypot(u-x,v-z)<=.04){g.ok[k]=1;if(W.wet?.(x,z))g.wet[k]=1}}
  for(const k of near)join(g,k)
  for(const k of near)if(g.ok[k])g.edge[k]=g.link[k]!==255?1:0
 }
 // Can a person walk straight from cell k to cell m?
 function passable(g,k,m){
  const a=at(k),b=at(m),dy=b.y-a.y,len=hypot(b.x-a.x,b.z-a.z)
  if(dy>.42+.5*len||dy<-.85)return false
  const d={x:(b.x-a.x)/len,y:0,z:(b.z-a.z)/len}
  for(const y of [max(a.y,b.y)+.5,max(a.y,b.y)+1.3]){const p={x:a.x,y,z:a.z};if(quick(p,d,len+.25)<len+.2)return false}
  return true
 }
 // 2.26.1: the same walk a body takes (legs), a few centimetres at a time. The
 // rays above let a bot aim for the side of a gangway, through its rail.
 function tread(a,b){
  let {x,y,z}=a;const n=Math.ceil(hypot(b.x-a.x,b.z-a.z)/.12),limit=n+4
  for(let i=0;i<limit;i++){
   const dx=b.x-x,dz=b.z-z,d=hypot(dx,dz);if(d<.14)return abs(b.y-y)<.5
   const s=min(.12,d);let [u,v]=slide(x+dx/d*s,y,z+dz/d*s)
   const h=W.floor(u,v,y+.4);if(!Number.isFinite(h)||h-y>.45||h-y<-.9)return false
   x=u;z=v;y=h
  }
  return false
 }
 const at=k=>{const [i,j]=colOf(k);return {x:grid.x0+i*grid.s,y:grid.h[k],z:grid.z0+j*grid.s}}
 // The cell at a spot; with floors above floors, the one at the height given.
 function cell(x,z,y){
  const g=grid,i=Math.round((x-g.x0)/g.s),j=Math.round((z-g.z0)/g.s)
  if(i<0||j<0||i>=g.nx||j>=g.nz)return -1
  const c=i+j*g.nx;if(g.nl===1||y===undefined)return c
  let best=c;for(let l=1;l<g.nl;l++){const k=c+l*g.plan;if(g.ok[k]&&(!g.ok[best]||abs(g.h[k]-y)<abs(g.h[best]-y)))best=k}
  return best
 }
 // The nearest cell anybody could stand in.
 function standAt(x,z,y){
  const g=grid,c=cell(x,z,y)
  if(c>=0&&g.ok[c]&&(y===undefined||abs(g.h[c]-y)<1.2))return c
  let best=-1,score=Infinity,far=-1,farScore=Infinity
  const i0=Math.round((x-g.x0)/g.s),j0=Math.round((z-g.z0)/g.s)
  for(let r=1;r<=8&&best<0;r++)for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){
   if(i<0||j<0||i>=g.nx||j>=g.nz)continue
   for(let l=0;l<g.nl;l++){
    const k=i+j*g.nx+l*g.plan;if(!g.ok[k])continue
    const p=at(k),s=hypot(p.x-x,p.z-z)+(y===undefined?0:abs(p.y-y)*2)
    if(y!==undefined&&g.nl>1&&abs(p.y-y)>=1.2){if(s<farScore){farScore=s;far=k}continue}
    if(s<score){score=s;best=k}
   }
  }
  return best<0?far:best
 }
 // A* over the cells. `extra(k)` adds a cost, for routes out of a rival's view.
 let stamp=0,seen=null,cost=null,from,shut=null
 function route(a,b,extra,most=9000){
  const g=grid;if(a<0||b<0)return null
  if(!seen||seen.length!==g.n){seen=new Uint32Array(g.n);cost=new Float32Array(g.n);from=new Int32Array(g.n);shut=new Uint32Array(g.n)}
  stamp++;const heap=[],push=(k,f)=>{heap.push([f,k]);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}}
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top}
  const [bx,bz]=colOf(b),hint=k=>{const [i,j]=colOf(k),x=abs(i-bx),z=abs(j-bz);return g.s*(max(x,z)+.414*min(x,z))}
  seen[a]=stamp;cost[a]=0;from[a]=-1;push(a,hint(a))
  let n=0;const late=W?.map==='laststop'&&LastStopTrain.danger()
  while(heap.length&&n++<most){
   const [,k]=pop()
   // Each square is opened once: equal costs rounded to 32 bits would otherwise
   // put the same square back for ever.
   if(shut[k]===stamp){n--;continue}shut[k]=stamp
   if(k===b){const list=[];for(let c=b;c>=0;c=from[c])list.push(c);return list.reverse()}
   const l=g.link[k]
   for(let d=0;d<8;d++){
    if(!(l>>d&1))continue
    const m=g.to[k*8+d],c=cost[k]+g.s*(d%2?1.414:1)*(g.wet[m]?2.5:1)*(g.edge[m]?1:1.04)+(extra?extra(m):0)+(late&&(()=>{const p=at(m);return LastStopTrain.trench(p.x,p.y,p.z)})()?30:0)
    if(shut[m]===stamp||seen[m]===stamp&&c>=cost[m])continue
    seen[m]=stamp;cost[m]=c;from[m]=k;push(m,c+hint(m))
   }
  }
  return null
 }
 // Straight lines where they are clear: the cells become a few corners.
 function walkable(a,b){
  const len=hypot(b.x-a.x,b.z-a.z);if(len<.05)return true
  let y=a.y
  for(let t=.25;t<len;t+=.25){
   const c=cell(a.x+(b.x-a.x)*t/len,a.z+(b.z-a.z)*t/len,y);if(c<0||!grid.ok[c]||grid.h[c]-y>.32||grid.h[c]-y<-.6)return false;y=grid.h[c]
  }
  if(grid.nl>1&&abs(b.y-y)>.5)return false
  const d={x:(b.x-a.x)/len,y:0,z:(b.z-a.z)/len}
  for(const lift of [.5,1.3])if(quick({x:a.x,y:max(a.y,b.y)+lift,z:a.z},d,len)<len-.05)return false
  for(const side of [-1,1]){const o={x:a.x-d.z*side*RADIUS,y:max(a.y,b.y)+.6,z:a.z+d.x*side*RADIUS};if(quick(o,d,len)<len-.05)return false}
  return grid.nl===1||tread(a,b)
 }
 function corners(list){
  if(!list||!list.length)return []
  const pts=list.map(at),out=[pts[0]]
  let i=0
  while(i<pts.length-1){
   let j=min(pts.length-1,i+40)
   while(j>i+1&&!walkable(pts[i],pts[j]))j--
   out.push(pts[j]);i=j
  }
  return out
 }

 // ---------- bodies: where a person's head and chest are, and what a round hits
 const height=e=>1-LOW*(e.low||0)
 const headOf=e=>({x:e.x,y:e.y+1.6*height(e),z:e.z})
 const chestOf=e=>({x:e.x,y:e.y+1.28*height(e),z:e.z})
 const eyeOf=b=>({x:b.x,y:b.y+EYE*height(b),z:b.z})
 // [height, radius, part]. The part is what Arena.power reads: 105 the head,
 // 41 the chest and belly, 28 the legs.
 const PARTS=[[1.6,.13,105],[1.3,.23,41],[1.0,.21,41],[.78,.2,41],[.42,.16,28]]
 function strike(o,d,limit,e){
  let best=null
  for(const [y,r,part] of PARTS){
   const c={x:e.x,y:e.y+y*height(e),z:e.z},x=c.x-o.x,yy=c.y-o.y,z=c.z-o.z,t=x*d.x+yy*d.y+z*d.z
   if(t<0||t>limit)continue
   const q=r*r-(x*x+yy*yy+z*z-t*t);if(q<0)continue
   const hit=t-sqrt(q);if(!best||hit<best.t)best={t:hit,part}
  }
  return best
 }

 // ---------- guns
 // Bots carry standard guns, whatever parts this player has on theirs.
 const {gunWait,gunKick,gunReload,gunPellets,gunScoped,propCapacity}=GunParts.stock
 const kind=g=>GunFeel.kinds[g]||'rifle'
 const cap=g=>propCapacity[g]||10
 const reloadTime=g=>1.56/(gunReload[g]||1)
 const auto=g=>gunAuto.has(g)
 const climb=g=>(.12+.42*(gunKick[g]??.6))*(gunWait[g]>.3?2.6:1)*PI/180
 const aimTime=g=>GunFeel.aimTime?.(g)??.25
 // How quickly it could take somebody down at a distance, roughly, for picking
 // the gun to hold: one shotgun blast up close beats three rifle rounds.
 function worth(g,d){
  const pel=gunPellets[g]?.[0]||1,spread=gunPellets[g]?.[1]||0,reach=RANGE[kind(g)]||40
  const per=W.power(g,41,d)*(pel>1?pel*min(1,(.32/max(.32,spread*d*1.4))**2):1)
  const shots=Math.ceil(100/max(1,per)),time=(shots-1)*max(.06,gunWait[g]||.3)+.2+(shots>cap(g)?reloadTime(g):0)
  return clamp(1.3-d/reach)*(gunScoped.has(g)&&d<7?.45:1)/time
 }
 function loadout(style,map){
  const ok=k=>gunIds.filter(i=>gunTier[i]<4&&kind(i)===k&&i!==10)
  const from=(...k)=>pickOne(k.flatMap(ok).filter(i=>!pick.includes(i)))
  const big=map!=='ruins',pick=[]
  if(style==='rush'){pick.push(from('smg','shotgun'));pick.push(from('rifle'));pick.push(from('pistol'))}
  else if(style==='marksman'&&big){pick.push(from('rifle'));pick.push(from('marksman','sniper'));pick.push(from('smg','pistol'))}
  else{pick.push(from('rifle','lmg'));pick.push(from('smg','shotgun'));pick.push(from('pistol'))}
  return pick.map(g=>g??0)
 }

 // ---------- one bot
 function make(p,lv){
  const style=pickOne(['rush','rifle','rifle','marksman'])
  return {id:p.id,name:p.name,team:p.team,lv,L:LEVELS[lv],style,aggro:style==='rush'?R(.65,.95):style==='marksman'?R(.15,.45):R(.35,.75),patience:R(.4,1),
   x:0,y:0,z:0,vx:0,vz:0,yaw:0,pitch:0,vy:0,vp:0,low:0,wantLow:false,ads:0,wantAds:false,hp:0,alive:false,life:0,diedAt:-1e9,bornAt:0,lastHurt:-1e9,shotAt:-1e9,
   kit:[0,1,4],slot:0,gun:0,mag:[0,0,0],reload:0,swap:0,next:0,fireWait:0,burst:0,pause:0,flare:0,kick:{y:0,p:0},noise:{y:0,p:0},err:{y:0,p:0},
   mem:new Map(),looks:new Map(),visible:[],target:null,reactAt:0,part:'chest',mode:'roam',plan:null,path:[],dest:null,pace:'jog',look:null,glance:0,
   strafe:1,strafeAt:0,peek:null,hold:0,stuck:0,think:0,dealt:new Map(),seenAt:-1e9,lastPos:null,sound:0,intel:newIntel()}
 }
 function arm(bot,kit){
  bot.kit=kit.slice(0,3);bot.mag=bot.kit.map(cap);bot.slot=0;bot.gun=bot.kit[0];bot.reload=bot.swap=bot.fireWait=bot.burst=bot.pause=0;bot.ads=0
 }
 function spawnAt(bot,x,z,yaw,now){
  const y=W.floor(x,z)
  Object.assign(bot,{x,y,z,vx:0,vz:0,yaw,pitch:0,vy:0,vp:0,low:0,wantLow:false,hp:100,alive:true,bornAt:now,lastHurt:-1e9,target:null,visible:[],mode:'roam',plan:null,path:[],dest:null,look:null,peek:null,hold:0,stuck:0,think:0,lastPos:null,post:null,cut:null,entry:null})
  bot.life++;bot.kick={y:0,p:0};bot.noise={y:0,p:0};bot.err={y:0,p:0}
  bot.mem.clear();bot.looks.clear();bot.dealt.clear()
 }
 const agentOf=(ctx,id)=>ctx.agents.find(a=>a.id===id)
 const foesOf=(bot,ctx)=>ctx.agents.filter(a=>a.team!==bot.team&&a.alive)
 const palsOf=(bot,ctx)=>ctx.agents.filter(a=>a.team===bot.team&&a.id!==bot.id&&a.alive)

 // ---------- seeing and hearing
 // True when any of head, chest or hips can be seen from the bot's eyes.
 function canSee(bot,e,exact=true){
  const eye=eyeOf(bot)
  for(const p of [headOf(e),chestOf(e),{x:e.x,y:e.y+.9*height(e),z:e.z}])if(clearTo(eye,p,exact))return p
  return null
 }
 function perceive(bot,ctx,dt){
  const L=bot.L,now=ctx.now
  bot.visible=[]
  for(const e of ctx.agents){
   if(e.team===bot.team)continue
   const m=bot.mem.get(e.id),look=bot.looks.get(e.id)||{vis:0,at:0,los:null}
   bot.looks.set(e.id,look)
   if(!e.alive){const h=bot.dealt.get(e.id);if(h&&h.life===e.life&&now-h.at<2500&&!h.kill){h.kill=1;bot.intel.kills.push({x:bot.x,z:bot.z,lane:bot.plan?.lane,t:now})}}
   if(!e.alive||m&&m.life!==e.life){bot.mem.delete(e.id);look.vis=0;look.los=null;if(!e.alive)continue}
   const dx=e.x-bot.x,dz=e.z-bot.z,d=hypot(dx,dz),off=abs(wrap(Math.atan2(-dx,-dz)-bot.yaw))
   let los=null
   // Somebody right behind is felt there, but a silent one has to be at the shoulder.
   const mute=(e.low||0)>.5||hypot(e.vx||0,e.vz||0)<.48
   if(d<130&&(off<L.fov||d<(mute?1.2:2.5)||m?.seen&&now-m.t<1200)){
    if(now>=look.at){look.at=now+(d<15?60:120);look.los=canSee(bot,e)}
    los=look.los
   }else look.los=null
   const speed=hypot(e.vx||0,e.vz||0)
   if(los){
    const rate=(off<.35?1:off<.8?.6:.32)*(speed>2?1.4:1)*clamp(24/max(1,d),.45,2.4)*((e.low||0)>.5&&speed<.6?.75:1)/L.notice
    look.vis=min(1.5,look.vis+dt*rate)
    if(look.vis>=1||m?.seen&&now-m.t<1500){
     look.vis=max(look.vis,1)
     bot.mem.set(e.id,{x:e.x,y:e.y,z:e.z,vx:e.vx||0,vz:e.vz||0,t:now,seen:true,life:e.life,reload:!!e.reload});bot.visible.push(e);bot.seenAt=now
     if(now-(bot.noted||0)>600){bot.noted=now;note(bot,e.x,e.z,now,1,e.y)}
    }
   }else{
    look.vis=max(0,look.vis-dt*.9)
    // 2.29.0: footsteps, one at a time (ears.js). Their own feet and gun cover them.
    const f=listen(bot,e,look,d,speed,now,dt)
    if(f&&(!m||now-m.t>(m.heard?800:500))){
     const h={x:e.x+gauss()*f,y:e.y,z:e.z+gauss()*f,vx:0,vz:0,t:now,seen:false,heard:true,life:e.life};bot.mem.set(e.id,h)
     if(now-(bot.noted||0)>900){bot.noted=now;note(bot,h.x,h.z,now,.5,h.y)}
     // Eyes to the sound, and a moment later a decision about it.
     if(bot.target==null&&!bot.visible.length&&bot.mode!=='cover'){bot.look={x:h.x,y:h.y+1.5,z:h.z};bot.glance=now+R(600,1000);bot.think=min(bot.think,R(.1,.3)*(2-L.hear));if(bot.pace==='sprint')bot.pace='jog'}
    }
   }
  }
 }
 // One rival's steps in a bot's ears: 0, or how rough the place it heard is.
 function listen(bot,e,look,d,speed,now,dt){
  const how=Ears.gait(speed,e.soft?1:e.low||0)
  if(e.air||!Ears.REACH[how]){look.walked=0;return 0}
  look.walked=(look.walked||0)+speed*dt
  if(look.walked<1.53)return 0
  look.walked%=1.53
  const own=Ears.gait(hypot(bot.vx,bot.vz),bot.low),cover=(own==='sprint'?.6:own==='run'?.8:1)*(now-bot.shotAt<800?.4:1)
  return Ears.step(look.ear??={},now/1000,how,hypot(d,e.y-bot.y),bot.L.hear*cover,()=>Ears.layers(eyeOf(bot),{x:e.x,y:e.y+.4,z:e.z},W.walls))
 }
 // A shot heard, or a hit taken, from somebody: roughly where they are.
 function heard(bot,e,now,fuzz){
  if(!e||e.team===bot.team||!e.alive)return
  const m=bot.mem.get(e.id);if(m?.seen&&now-m.t<400)return
  const d=hypot(e.x-bot.x,e.z-bot.z),f=fuzz??(.5+d*.05)
  if(d>85)return
  const h={x:e.x+gauss()*f,y:e.y,z:e.z+gauss()*f,vx:0,vz:0,t:now,seen:false,heard:true,life:e.life};bot.mem.set(e.id,h)
  if(bot.intel&&now-(bot.noted||0)>900){bot.noted=now;note(bot,h.x,h.z,now,.4,h.y)}
 }
 // Team-mates who are bots call out what they see.
 function share(bot,ctx,all){
  for(const o of all){
   if(o===bot||o.team!==bot.team||!o.alive)continue
   for(const [id,m] of bot.mem){const h=o.mem.get(id);if(!h||h.t<m.t-250)o.mem.set(id,{...m,seen:false,told:true})}
  }
 }

 // ---------- the hand on the mouse
 function aimAt(bot,p){
  const e=eyeOf(bot),x=p.x-e.x,y=p.y-e.y,z=p.z-e.z
  return {y:Math.atan2(-x,-z),p:Math.atan2(y,hypot(x,z))}
 }
 function partOf(bot,e){return bot.part==='head'?headOf(e):chestOf(e)}
 // The point the hand is trying to put the crosshair on.
 function goal(bot,ctx){
  const t=bot.target!=null&&agentOf(ctx,bot.target)
  if(t&&t.alive&&bot.visible.includes(t)&&ctx.now>=bot.reactAt){
   return partOf(bot,t)
  }
  if(bot.look)return bot.look
  const v=hypot(bot.vx,bot.vz)
  if(v>.5)return {x:bot.x+bot.vx/v*8,y:bot.y+EYE,z:bot.z+bot.vz/v*8}
  return null
 }
 function hand(bot,ctx,dt){
  const L=bot.L,g=goal(bot,ctx)
  // The error left from the last flick settles away.
  const k=Math.exp(-dt/L.settle);bot.err.y*=k;bot.err.p*=k
  if(g){
   const want=aimAt(bot,g),dy=wrap(want.y+bot.err.y-bot.yaw),dp=want.p+bot.err.p-bot.pitch
   const fighting=bot.visible.length>0,w=fighting?L.omega:L.omega*.55,z=L.zeta,top=fighting?L.turn:L.turn*.45
   // A practised hand moves with a strafing target instead of chasing it.
   let follow=0
   const t=fighting&&bot.target!=null&&agentOf(ctx,bot.target)
   if(t&&ctx.now>=bot.reactAt){const dx=t.x-bot.x,dz=t.z-bot.z,d2=max(1,dx*dx+dz*dz),vx=(t.vx||0)-bot.vx,vz=(t.vz||0)-bot.vz;follow=(dz*vx-dx*vz)/d2*L.pre}
   bot.vy+=(w*w*dy+2*z*w*(follow-bot.vy))*dt;bot.vp+=(w*w*dp-2*z*w*bot.vp)*dt
   bot.vy=clamp(bot.vy,-top,top);bot.vp=clamp(bot.vp,-top,top)
  }else{bot.vy*=Math.exp(-dt*8);bot.vp*=Math.exp(-dt*8)}
  bot.yaw=wrap(bot.yaw+bot.vy*dt);bot.pitch=clamp(bot.pitch+bot.vp*dt,-1.2,1.2)
  // Tremor, larger when moving, hip firing or far off. In radians.
  const t=bot.target!=null&&agentOf(ctx,bot.target),d=t?hypot(t.x-bot.x,t.z-bot.z):20
  const shake=L.jitter*(1+d/25)*(1+.45*hypot(bot.vx,bot.vz)/4.8)*(1.35-.4*bot.ads)*(1-.15*bot.low)
  for(const a of ['y','p']){bot.noise[a]+=-bot.noise[a]/.35*dt+shake*sqrt(2*dt/.35)*gauss()}
  // Recoil climbs, then comes back down as the hand pulls it.
  const back=Math.exp(-dt*(4+6*L.comp));bot.kick.y*=back;bot.kick.p*=back
 }
 const cross=bot=>({y:bot.yaw+bot.noise.y+bot.kick.y,p:bot.pitch+bot.noise.p+bot.kick.p})
 const dirOf=(y,p)=>({x:-sin(y)*cos(p),y:sin(p),z:-cos(y)*cos(p)})
 // A new mark: wait for the eyes, then flick with an error that has to settle.
 function engage(bot,e,ctx){
  const L=bot.L,now=ctx.now,first=bot.target!==e.id
  const d=hypot(e.x-bot.x,e.z-bot.z),off=abs(wrap(aimAt(bot,headOf(e)).y-bot.yaw))
  // The same person back in sight a moment later: half expected already.
  const back=first&&bot.lastTarget===e.id&&now-(bot.lostAt??-1e9)<700
  bot.target=e.id;bot.lastTarget=e.id
  if(first){
   bot.reactAt=now+1000*R(...L.react)*(off>.6?1.25:1)*(bot.hp<40?1.1:1)*(back?.4:1)
   const flick=off+.15,e0=L.err*flick
   // Mostly past the mark in the way the hand was moving, a little off line.
   const dir=Math.sign(wrap(aimAt(bot,headOf(e)).y-bot.yaw))||1
   bot.err={y:dir*e0*R(.3,1)+gauss()*e0*.4,p:gauss()*e0*.5}
   bot.burst=0;bot.pause=0
  }
  if(first&&!back){
   const close=d<9&&['smg','shotgun'].includes(kind(bot.gun))
   bot.part=!close&&rng()<L.head*clamp(1.25-d/45,.2,1)?'head':'chest'
  }
 }

 // ---------- the trigger
 function trigger(bot,ctx,dt){
  const L=bot.L,now=ctx.now,t=bot.target!=null&&agentOf(ctx,bot.target)
  if(!t||!t.alive||!bot.visible.includes(t)){bot.burst=0;return}
  if(ctx.noFire||bot.reload>0||bot.swap>0||now<bot.reactAt)return
  if(bot.mag[bot.slot]<=0){out(bot,ctx);return}
  if(bot.fireWait>0)return
  if(bot.pause>0){bot.pause-=dt;return}
  const d=hypot(t.x-bot.x,t.z-bot.z),aim=partOf(bot,t),c=cross(bot),want=aimAt(bot,aim)
  const off=hypot(wrap(want.y-c.y)*cos(want.p),want.p-c.p),size=Math.atan2(bot.part==='head'?.12:.24,max(1,d))
  const k=kind(bot.gun),shotgun=k==='shotgun'
  if(d>11&&!shotgun&&bot.ads<.7){bot.wantAds=true;return}
  if(off>size*L.tol*(bot.burst>0?1.5:1)*(d<6?1.7:1)*(shotgun?1.6:1))return
  if(!fire(bot,ctx,t))return
  if(auto(bot.gun)){
   if(bot.burst<=0)bot.burst=d<9?Math.round(R(7,14)):d>32?Math.round(R(1,2.5)):Math.round(R(...L.burst))
   bot.burst--;bot.fireWait=gunWait[bot.gun]
   if(bot.burst<=0)bot.pause=R(.12,.32)*clamp(d/18,.5,2)*(1.4-L.comp*.6)
  }else bot.fireWait=max(gunWait[bot.gun]||.3,L.tap*R(.85,1.35)*(d>30?1.4:1))
 }
 // Out of rounds: another loaded gun is quicker than a reload up close.
 function out(bot,ctx){
  if(bot.reload>0||bot.swap>0)return
  const t=bot.target!=null&&agentOf(ctx,bot.target),d=t?hypot(t.x-bot.x,t.z-bot.z):30
  const other=bot.kit.findIndex((g,i)=>i!==bot.slot&&bot.mag[i]>0&&worth(g,d)>0)
  if(other>=0&&bot.visible.length&&reloadTime(bot.gun)>.9)choose(bot,other)
  else startReload(bot)
 }
 function startReload(bot){if(bot.reload>0||bot.swap>0||bot.mag[bot.slot]>=cap(bot.gun))return;bot.reload=reloadTime(bot.gun);bot.reloadOf=bot.reload;bot.burst=0;bot.wantAds=false}
 function choose(bot,i){if(i===bot.slot||bot.reload>0||i<0)return;bot.next=i;bot.swap=.42;bot.burst=0;bot.ads=0}
 // One pull of the trigger, every pellet with it. Rounds stop at the first
 // wall, post, floor or body, as the player's do.
 function fire(bot,ctx,t){
  const g=bot.gun,c=cross(bot),eye=eyeOf(bot),reach=gunReach[g]||68
  const base=dirOf(c.y,c.p),pel=gunPellets[g],count=pel?pel[0]:1,spread=pel?pel[1]*(1-.35*bot.ads):(1-bot.ads)*.03+.0012
  const right={x:cos(c.y),y:0,z:-sin(c.y)},up={x:sin(c.y)*sin(c.p),y:cos(c.p),z:cos(c.y)*sin(c.p)}
  // Never through a team-mate: hold and move instead.
  const pals=ctx.agents.filter(a=>a.team===bot.team&&a.id!==bot.id&&a.alive),wall0=quick(eye,base,reach)
  for(const p of pals){const s=strike(eye,base,wall0,p);if(s){bot.pause=.15;bot.strafeAt=0;return false}}
  const hits=new Map(),ends=[]
  for(let i=0;i<count;i++){
   const a=i*2.39996+rng()*.5,r=pel?spread*sqrt((i+.4)/count):spread*sqrt(rng())
   const d={x:base.x+right.x*cos(a)*r+up.x*sin(a)*r,y:base.y+up.y*sin(a)*r,z:base.z+right.z*cos(a)*r+up.z*sin(a)*r}
   const l=hypot(d.x,d.y,d.z);d.x/=l;d.y/=l;d.z/=l
   let best=sight(eye,d,reach),who=null,part=0
   for(const e of ctx.agents){
    if(e.id===bot.id||!e.alive)continue
    const s=strike(eye,d,best,e);if(s&&s.t<best){best=s.t;who=e;part=s.part}
   }
   ends.push({x:eye.x+d.x*best,y:eye.y+d.y*best,z:eye.z+d.z*best})
   if(who&&who.team!==bot.team){const h=hits.get(who.id)||{n:0,head:false,e:who,p:ends[ends.length-1]};h.n+=W.power(g,part,best);h.head||=part===105;hits.set(who.id,h)}
  }
  bot.mag[bot.slot]--;bot.shotAt=ctx.now;bot.flare=.06;bot.sound=ctx.now
  const kick=climb(g)*(1-.55*bot.L.comp)*(1-.3*bot.low)
  bot.kick.p+=kick;bot.kick.y+=gauss()*kick*.35
  ctx.emit(bot,{t:'shot',w:g,to:ends.slice(0,4).map(p=>[p.x,p.y,p.z].map(n=>+n.toFixed(2))),o:[eye.x,eye.y,eye.z].map(n=>+n.toFixed(2))})
  for(const [id,h] of hits){
   const n=+h.n.toFixed(1);if(n<=0)continue
   ctx.emit(bot,{t:'hit',to:id,life:h.e.life,n,w:g,head:h.head,p:[h.p.x,h.p.y,h.p.z].map(n=>+n.toFixed(3))})
   const m=bot.dealt.get(id);bot.dealt.set(id,{n:(m&&m.life===h.e.life&&ctx.now-m.at<7000?m.n:0)+n,at:ctx.now,life:h.e.life})
  }
  return true
 }

 // ---------- taking hits
 function hurt(bot,n,by,ctx){
  if(!bot.alive)return false
  bot.hp-=n;bot.lastHurt=ctx.now
  // Aim punch, and a turn toward where it came from.
  bot.vy+=gauss()*1.2;bot.vp+=R(.3,1.4)
  if(by){heard(bot,by,ctx.now,1);if(!bot.visible.length){const m=bot.mem.get(by.id);if(m)bot.look={x:m.x,y:m.y+1.5,z:m.z}}}
  if(bot.mode!=='cover'&&bot.hp<55&&rng()<bot.L.cover)bot.think=0
  return bot.hp<=0
 }

 // ---------- places: cover, a peek beside it, a spot to hold
 const threatEyes=(bot,ctx)=>{
  const out=[];for(const [id,m] of bot.mem){if(ctx.now-m.t>9000)continue;const e=agentOf(ctx,id);if(!e||!e.alive)continue;out.push({x:m.x,y:m.y+EYE,z:m.z,id})}
  return out
 }
 // The best place near by that the threats cannot see, with a place to look out.
 function findCover(bot,ctx,threats,radius=11){
  const g=grid,here=standAt(bot.x,bot.z,bot.y);if(here<0||!threats.length)return null
  const want=RANGE[kind(bot.gun)]*.45,list=[]
  const [i0,j0]=colOf(here),r=Math.ceil(radius/g.s)
  for(let l=0;l<g.nl;l++)for(let j=j0-r;j<=j0+r;j+=1)for(let i=i0-r;i<=i0+r;i+=1){
   if(i<0||j<0||i>=g.nx||j>=g.nz)continue
   const k=i+j*g.nx+l*g.plan;if(!g.ok[k]||!g.edge[k])continue
   const p=at(k),d=hypot(p.x-bot.x,p.z-bot.z)+(l||g.nl>1?abs(p.y-bot.y)*2:0);if(d>radius)continue
   list.push({k,p,d})
  }
  list.sort((a,b)=>a.d-b.d)
  const good=[]
  for(const c of list.slice(0,60)){
   const {p}=c,head={x:p.x,y:p.y+1.55,z:p.z},low={x:p.x,y:p.y+1.08,z:p.z}
   let full=true,half=true,close=Infinity
   for(const t of threats){
    close=min(close,hypot(t.x-p.x,t.z-p.z))
    if(clearTo(t,head))full=false
    if(clearTo(t,low))half=false
    if(!half)break
   }
   if(!half)continue
   if(close<4.5)continue
   good.push({k:c.k,p,full,s:(full?3:1.8)-c.d*.22-abs(close-want)*.03-(g.wet[c.k]?1:0)})
  }
  // Somewhere close by to look out from, for the few best.
  good.sort((a,b)=>b.s-a.s)
  let best=null
  for(const c of good.slice(0,5)){
   c.peek=peekFrom(c.k,threats[0]);if(c.peek)c.s+=1.2;else if(c.full)c.s-=.6
   if(!best||c.s>best.s)best=c
  }
  return best
 }
 function peekFrom(k,t){
  const g=grid,p=at(k),[i0,j0]=colOf(k),r=Math.ceil(1.6/g.s)
  let best=null
  for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){
   if(i<0||j<0||i>=g.nx||j>=g.nz)continue
   const m=cell(g.x0+i*g.s,g.z0+j*g.s,p.y);if(!g.ok[m]||m===k)continue
   const q=at(m),d=hypot(q.x-p.x,q.z-p.z);if(d>1.6||abs(q.y-p.y)>.4)continue
   if(!clearTo(t,{x:q.x,y:q.y+1.5,z:q.z}))continue
   if(!best||d<best.d)best={k:m,p:q,d}
  }
  // Crouched behind something waist high: standing up is the peek.
  if(!best&&clearTo(t,{x:p.x,y:p.y+1.55,z:p.z}))best={k,p,d:0,stand:true}
  return best
 }
 // A place to watch `focus` from: some cover, a clear view, not too close.
 function holdSpot(bot,ctx,focus,radius=9){
  const g=grid,here=standAt(bot.x,bot.z,bot.y);if(here<0)return null
  const [i0,j0]=colOf(here),r=Math.ceil(radius/g.s),f={x:focus.x,y:focus.y+1.3,z:focus.z}
  let best=null,tries=0
  for(let n=0;n<90&&tries<26;n++){
   const i=i0+Math.round(R(-r,r)),j=j0+Math.round(R(-r,r));if(i<0||j<0||i>=g.nx||j>=g.nz)continue
   const k=i+j*g.nx+(g.nl>1?Math.floor(rng()*g.nl)*g.plan:0);if(!g.ok[k]||!g.edge[k])continue
   const p=at(k),d=hypot(p.x-focus.x,p.z-focus.z);if(d<6)continue
   tries++
   if(!clearTo({x:p.x,y:p.y+1.55,z:p.z},f))continue
   const s=-abs(d-RANGE[kind(bot.kit[0])]*.45)*.05-hypot(p.x-bot.x,p.z-bot.z)*.1+(ctx.pals.some(o=>hypot(o.x-p.x,o.z-p.z)<4)?-2:0)+R(0,.6)
   if(!best||s>best.s)best={k,p,s}
  }
  return best
 }
 // Somewhere to go with nothing known: the middle, the far side, or a long look.
 function roamGoal(bot,ctx){
  const g=grid,enemy=ctx.home[1-bot.team]||ctx.center,c=ctx.center
  // 2.24.10: somewhere on one of the lanes, any of them, not the middle line.
  const lanes=lanesFor(ctx,bot.team)
  if(lanes.length>1)for(let n=0;n<12;n++){
   const l=pickOne(lanes),t=R(.35,.85)*(.6+bot.aggro*.5),F=l.F
   const x=F.a.x+F.ax.x*F.L*t,z=F.a.z+F.ax.z*F.L*t,off=laneAt(l,t)-across(F,x,z)
   const k=standAt(x+F.p.x*off+gauss(),z+F.p.z*off+gauss(),l.high);if(k<0)continue
   const p=at(k);if(ctx.pals.some(o=>hypot(o.x-p.x,o.z-p.z)<5))continue
   return k
  }
  for(let n=0;n<40;n++){
   const u=rng(),x=mix(c.x,enemy.x,u*bot.aggro*1.2)+gauss()*5,z=mix(c.z,enemy.z,u*bot.aggro*1.2)+gauss()*5
   const k=standAt(x,z);if(k<0)continue
   const p=at(k);if(ctx.pals.some(o=>hypot(o.x-p.x,o.z-p.z)<5))continue
   return k
  }
  return standAt(c.x,c.z,g.nl>1?c.y:undefined)
 }
 // A long look somewhere to the front, the way a person checks an angle.
 function glanceAt(bot,ctx){
  const eye=eyeOf(bot),v=hypot(bot.vx,bot.vz),ahead=v>.5?Math.atan2(-bot.vx,-bot.vz):bot.yaw
  const enemy=ctx.home[1-bot.team]||ctx.center,side=Math.atan2(-(enemy.x-bot.x),-(enemy.z-bot.z))
  let best=null
  for(let n=0;n<6;n++){
   const a=ahead+R(-1.3,1.3),d=dirOf(a,0),open=quick(eye,d,35),s=open-abs(wrap(a-side))*6+R(0,4)
   if(!best||s>best.s)best={s,p:{x:eye.x+d.x*min(open,25),y:bot.y+1.45,z:eye.z+d.z*min(open,25)}}
  }
  return best&&best.p
 }

 // ---------- 2.24.10: lanes, and a memory of the match
 // The real ways across a map, found once from the walking grid: routes from
 // one end to the other kept near different lines across it, merged where they
 // come out the same. Each lane has waypoints and a strong spot to hold.
 // MEMORY: how much each level goes by what it remembers of the match.
 // SLIP: how often a life forgets it all and just goes somewhere, as people do.
 const MEMORY=[.3,.55,.78,.9],SLIP=[.3,.2,.13,.08],HOLD=[.2,.3,.4,.45]
 let laneSets=null
 const frameOf=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,L=hypot(dx,dz)||1,ax={x:dx/L,z:dz/L};return {a,L,ax,p:{x:-ax.z,z:ax.x},m:{x:(a.x+b.x)/2,z:(a.z+b.z)/2}}}
 const along=(F,x,z)=>((x-F.a.x)*F.ax.x+(z-F.a.z)*F.ax.z)/F.L
 const across=(F,x,z)=>(x-F.m.x)*F.p.x+(z-F.m.z)*F.p.z
 // Where across the map a lane runs at a point along it.
 const laneAt=(l,t)=>{const s=l.sig;t=clamp(t,.3,.7);return t<.5?mix(s[0],s[1],(t-.3)/.2):mix(s[1],s[2],(t-.5)/.2)}
 function lanesFor(ctx,team){
  laneSets??=new Map()
  const a=ctx.home[team],b=ctx.home[1-team];if(!a||!b||!grid)return []
  const key=team+':'+a.x.toFixed(1)+','+a.z.toFixed(1)
  if(!laneSets.has(key))laneSets.set(key,findLanes(a,b))
  return laneSets.get(key)
 }
 function findLanes(a,b){
  const F=frameOf(a,b),A=grid.A
  const reach=s=>{let r=0;for(let d=.5;d<60;d+=.5){if(!A.inside(F.m.x+F.p.x*d*s,F.m.z+F.p.z*d*s,-.4))break;r=d}return r}
  const lo=-reach(-1),hi=reach(1),from=standAt(a.x,a.z),to=standAt(b.x,b.z)
  if(from<0||to<0)return []
  const out=[],tall=grid.nl>1
  for(let n=0;n<(tall?18:9);n++){
   // Where there is an upstairs, half the tries keep to it.
   const o=mix(lo,hi,(n%9+.5)/9)*.92,lift=n>8,low=a.y||0
   const extra=m=>{const p=at(m),t=clamp(along(F,p.x,p.z)),w=sin(PI*t)**.6,off=max(0,abs(across(F,p.x,p.z)-o)-1.4)
    // Upstairs the middle stretch is what counts: how it gets there is its own affair.
    if(lift)return abs(t-.5)<.12?30*clamp((low+2.6-p.y)/2.6)+.9*off:0
    return 1.8*w*off}
   const list=route(from,to,extra,80000);if(!list)continue
   const near=t=>{let best=list[0],d=9;for(const k of list){const p=at(k),e=abs(along(F,p.x,p.z)-t);if(e<d){d=e;best=k}}return best}
   const sig=[.3,.5,.7].map(t=>{const p=at(near(t));return across(F,p.x,p.z)}),high=at(near(.5)).y
   if(out.some(l=>l.sig.every((s,i)=>abs(s-sig[i])<2.6)&&(!tall||abs(l.high-high)<1.5)))continue
   let len=0;for(let i=1;i<list.length;i++){const p=at(list[i-1]),q=at(list[i]);len+=hypot(q.x-p.x,q.z-p.z)}
   out.push({o,sig,high:tall?high:undefined,len,cells:list,way:[.24,.44,.62,.8].map(near),F})
  }
  out.sort((p,q)=>p.sig[1]-q.sig[1])
  // At most four: drop the one closest to its neighbours.
  // The ways upstairs are few: they stay while others can go.
  const upper=l=>tall&&l.high-(a.y||0)>2
  while(out.length>(tall?7:4)){let worst=1,gap=Infinity;for(let i=1;i<out.length-1;i++){if(upper(out[i])&&out.filter(upper).length<3)continue;const d=min(out[i].sig[1]-out[i-1].sig[1],out[i+1].sig[1]-out[i].sig[1]);if(d<gap){gap=d;worst=i}}out.splice(worst,1)}
  out.forEach((l,i)=>{l.id=i;l.spot=strongSpot(F,l,a.y||0)})
  return out
 }
 // On the lane, between a third and two thirds of the way: wide views toward
 // the far end, height, and something to stand beside.
 function strongSpot(F,l,y0){
  let best=null
  const base=Math.atan2(-F.ax.x,-F.ax.z)
  for(let i=0;i<l.cells.length;i+=2){
   const k=l.cells[i],p=at(k),t=along(F,p.x,p.z);if(t<.3||t>.62)continue
   const eye={x:p.x,y:p.y+EYE,z:p.z};let open=0
   for(let r=-3;r<=3;r++){const a=base+r*.3;open+=min(30,quick(eye,{x:-sin(a),y:0,z:-cos(a)},30))/30}
   const s=open+clamp(p.y-y0,-1,2.5)*.8+(grid.edge[k]?1:0)
   if(!best||s>best.s)best={s,k}
  }
  return best?best.k:-1
 }
 function laneOf(lanes,x,z,y){
  let best=-1,d=Infinity
  for(const l of lanes){const t=along(l.F,x,z),e=abs(across(l.F,x,z)-laneAt(l,t))+(y===undefined||l.high===undefined?0:abs(y-l.high)*1.5);if(e<d){d=e;best=l.id}}
  return best
 }
 const laneBias=l=>m=>{const p=at(m),t=clamp(along(l.F,p.x,p.z)),w=sin(PI*t)**.6;return 1.4*w*max(0,abs(across(l.F,p.x,p.z)-laneAt(l,t))-1.6)+(l.high===undefined?0:.8*w*max(0,abs(p.y-l.high)-1))}
 // What a bot remembers of the match: where rivals were seen or heard (merged
 // into spots that fade over a minute and a half), the last place, and where
 // it died and where it got kills, with the lane it was on.
 const newIntel=()=>({spots:[],last:null,deaths:[],kills:[],used:[]})
 const fresh=(t,now,span)=>Math.exp(-max(0,now-t)/span)
 function note(bot,x,z,now,w,y){
  const I=bot.intel;I.last={x,z,y,t:now,w}
  const s=I.spots.find(s=>hypot(s.x-x,s.z-z)<4&&(y===undefined||s.y===undefined||abs(s.y-y)<1.6))
  if(s){s.n=s.n*fresh(s.t,now,90000)+w;s.x=mix(s.x,x,.3);s.z=mix(s.z,z,.3);s.t=now}
  else{I.spots.push({x,z,y,n:w,t:now});if(I.spots.length>24){I.spots.sort((p,q)=>q.n*fresh(q.t,now,90000)-p.n*fresh(p.t,now,90000));I.spots.length=24}}
 }
 // The likeliest place for a rival, away from `not`.
 function hotSpot(bot,now,not,far=6){
  let best=null,score=.35
  for(const s of bot.intel.spots){if(not&&hypot(s.x-not.x,s.z-not.z)<far)continue;const v=s.n*fresh(s.t,now,90000);if(v>score){score=v;best=s}}
  return best
 }
 // A new life: which lane, whether to hold its strong spot, and where it heads
 // in the end. Lower levels go less by memory and slip more.
 function choosePlan(bot,ctx){
  const lanes=lanesFor(ctx,bot.team);if(!lanes.length)return null
  const now=ctx.now,I=bot.intel,mem=MEMORY[bot.lv]??.5,slip=rng()<(SLIP[bot.lv]??.2)
  const short=min(...lanes.map(l=>l.len)),used=I.used.slice(-2)
  const last=I.last&&now-I.last.t<35000?I.last:null,hot=hotSpot(bot,now),where=slip?null:last||hot
  const foe=where?laneOf(lanes,where.x,where.z,where.y):-1,flank=rng()<bot.L.flank*.8+.1
  const w=lanes.map(l=>{
   let v=1
   if(bot.style==='rush')v*=max(.45,(short/l.len)**3)
   if(bot.style==='marksman'&&l.spot>=0)v*=1.3
   if(used[1]===l.id)v*=.5
   if(used[0]===l.id&&used[1]===l.id)v*=.4
   if(!slip){
    for(const d of I.deaths)if(d.lane===l.id)v*=1-.6*mem*fresh(d.t,now,60000)
    for(const k of I.kills)if(k.lane===l.id)v*=1+.4*mem*fresh(k.t,now,60000)
    if(foe>=0&&lanes.length>1){const gap=abs(l.id-foe);if(flank)v*=gap===1?1+2*mem:gap?1-.5*mem:1;else v*=gap?1-.4*mem:1+1.6*mem}
   }
   return max(.04,v)
  })
  let r=rng()*w.reduce((s,v)=>s+v,0),id=0
  while(id<w.length-1&&(r-=w[id])>0)id++
  const l=lanes[id];I.used.push(id);if(I.used.length>6)I.used.shift()
  // Heading for where a rival was, a little off: memory is not exact.
  const target=where&&rng()<mem+.1?{x:where.x+gauss()*(3.5-2*mem),z:where.z+gauss()*(3.5-2*mem),y:grid.nl>1?where.y:undefined}:null
  // Holding a strong spot is for when nothing is known; a remembered rival is gone after.
  const hold=!target&&l.spot>=0&&rng()<(1-bot.aggro)*bot.patience*(HOLD[bot.lv]??.3)+(bot.style==='marksman'?.15:0)
  let way=l.way.slice()
  if(hold){const ts=along(l.F,at(l.spot).x,at(l.spot).z);way=way.filter(k=>along(l.F,at(k).x,at(k).z)<ts-.05);way.push(l.spot,...l.way.filter(k=>along(l.F,at(k).x,at(k).z)>ts+.05))}
  return {lane:id,way,i:0,life:bot.life,target,hold,holdUntil:0,stage:'lane',sweeps:0}
 }
 // Where to look on the way: a remembered spot ahead, aimed at before it can
 // be seen, the way a person pre-aims an angle; otherwise a look along the way.
 function preAim(bot,ctx){
  const eye=eyeOf(bot),v=hypot(bot.vx,bot.vz),ahead=v>.5?Math.atan2(-bot.vx,-bot.vz):bot.yaw
  let best=null,score=0
  for(const s of bot.intel.spots){
   const d=hypot(s.x-bot.x,s.z-bot.z);if(d<4||d>32)continue
   const off=abs(wrap(Math.atan2(-(s.x-bot.x),-(s.z-bot.z))-ahead));if(off>1.75)continue
   const val=s.n*fresh(s.t,ctx.now,90000)*(1.2-off/2)/(1+d/20);if(val>score){score=val;best=s}
  }
  if(best&&rng()<MEMORY[bot.lv])return {x:best.x,y:W.floor(best.x,best.z,best.y)+1.45,z:best.z}
  return glanceAt(bot,ctx)
 }
 // Following the plan. False when there is nothing left to do but roam.
 function follow(bot,ctx){
  const P=bot.plan,now=ctx.now,l=lanesFor(ctx,bot.team)[P.lane];if(!l)return false
  const F=l.F,t=along(F,bot.x,bot.z),L=bot.L
  bot.wantLow=false;bot.wantAds=false
  const lookAbout=()=>{if(now>bot.glance){bot.glance=now+R(900,2000);bot.look=rng()<L.pre?preAim(bot,ctx):null}}
  if(P.stage==='lane'){
   if(P.target&&t>=along(F,P.target.x,P.target.z)-.08)P.stage='check'
   else{
    // Past a waypoint, or at it: the next. At the strong spot, a wait.
    for(;P.i<P.way.length;P.i++){
     const k=P.way[P.i],p=at(k),d=hypot(p.x-bot.x,p.z-bot.z)
     if(P.hold&&k===l.spot){
      if(d>=1.8){if(!P.holdUntil)break;continue}
      if(!P.holdUntil)P.holdUntil=now+1000*R(3,9)*(.5+bot.patience)
      if(now<P.holdUntil){
       bot.path=[];bot.mode='lane'
       const h=hotSpot(bot,now),f=h||ctx.home[1-bot.team]||ctx.center
       bot.look={x:f.x,y:W.floor(f.x,f.z,f.y)+1.45,z:f.z};bot.wantAds=true;bot.wantLow=rng()<L.crouch*1.5
       return true
      }
      continue
     }
     if(d<2.2||along(F,p.x,p.z)<t-.05)continue
     break
    }
    if(P.i>=P.way.length)P.stage=P.target?'check':'sweep'
    else{
     const k=P.way[P.i]
     if(bot.mode!=='lane'||bot.destK!==k||!bot.path.length){bot.mode='lane';bot.peek=null;if(!go(bot,k,null,laneBias(l))){P.i++;return true}}
     bot.pace=t<.28&&!ctx.duel&&bot.hp>80?'sprint':'jog';lookAbout();return true
    }
   }
  }
  if(P.stage==='check'){
   const g=P.target,k=standAt(g.x,g.z,g.y)
   if(k<0||hypot(g.x-bot.x,g.z-bot.z)<2.6){
    // There: a few seconds checking the corners around it before moving on.
    if(k>=0&&!P.at){P.at=now+1000*R(1.5,4)*(.6+bot.patience)}
    if(k>=0&&now<P.at){bot.path=[];bot.mode='check';bot.wantAds=true;if(now>bot.glance){bot.glance=now+R(500,1100);bot.look=glanceAt(bot,ctx)}return true}
    P.stage='sweep'
   }
   else{
    if(bot.mode!=='check'||bot.destK!==k||!bot.path.length){bot.mode='check';bot.peek=null;if(!go(bot,k)){P.stage='sweep';return true}}
    const d=hypot(g.x-bot.x,g.z-bot.z)
    bot.pace=d<14&&L.pre>.6?'walk':'jog';bot.wantAds=d<18&&L.pre>.5
    if(now>bot.glance){bot.glance=now+R(700,1500);bot.look=rng()<.6+.3*MEMORY[bot.lv]?{x:g.x,y:W.floor(g.x,g.z,g.y)+1.45,z:g.z}:glanceAt(bot,ctx)}
    return true
   }
  }
  // Then the other places rivals have turned up, a few of them.
  if(P.stage==='sweep'){
   if(P.sweeps>2)return false
   if(bot.mode!=='sweep'||!bot.path.length){
    const s=hotSpot(bot,now,bot,8);if(!s)return false
    P.sweeps++;bot.mode='sweep';bot.peek=null;if(!go(bot,standAt(s.x,s.z,grid.nl>1?s.y:undefined)))return false
   }
   bot.pace='jog';lookAbout();return true
  }
  return false
 }
 // ---------- 2.26.1: knowing the map (botMaps.js)
 // Places are laid at both ends once, with the ways into each one's view worked
 // out from the real walls. A bot on such a map holds places, not lanes: it
 // opens to one, watches its angles in turn, and moves on to another when it
 // has been seen there, has killed from there, has waited long enough or the
 // fight has gone elsewhere, going round out of sight.
 let atlas=null
 function lore(){
  if(atlas)return atlas.posts.length?atlas:null
  atlas={posts:[],areas:[]}
  const D=typeof BotMaps!=='undefined'&&BotMaps[W?.map];if(!D||!grid)return null
  const place=(u,h,w)=>({x:W.X+u,y:W.Y+h,z:W.Z+w}),main=new Set(),q=[]
  // Only ground that joins up with the middle counts.
  const s0=standAt(W.X,W.Z,W.Y);if(s0>=0){main.add(s0);q.push(s0)}
  while(q.length){const k=q.pop();for(let d=0;d<8;d++)if(grid.link[k]>>d&1){const m=grid.to[k*8+d];if(!main.has(m)){main.add(m);q.push(m)}}}
  atlas.areas=D.areas
  const gates=[];for(const e of [1,-1])for(const [u,h,w] of D.gates)if(w||e>0)gates.push(place(u,h,w*e))
  for(const e of [1,-1])for(const [name,area,u,h,w,suits,open] of D.posts){
   const p=place(u,h,w*e),k=standAt(p.x,p.z,p.y),q=k>=0&&at(k)
   if(!q||!main.has(k)||hypot(q.x-p.x,q.z-p.z)>1.6||abs(q.y-p.y)>.7)continue
   atlas.posts.push({id:atlas.posts.length,name,area,end:e,suits,open,k,p:q,eye:{x:q.x,y:q.y+EYE,z:q.z}})
  }
  for(const o of atlas.posts){
   o.views=[];const add=(g,v)=>{const d=hypot(g.x-o.p.x,g.z-o.p.z),t={x:g.x,y:g.y+1.35,z:g.z};if(d>3.5&&!o.views.some(b=>abs(wrap(Math.atan2(-(b.x-o.p.x),-(b.z-o.p.z))-Math.atan2(-(t.x-o.p.x),-(t.z-o.p.z))))<.16&&abs(b.y-t.y)<1)&&clearTo(o.eye,t))o.views.push({...t,v})}
   for(const g of gates)add(g,1);for(const b of atlas.posts)if(b!==o)add(b.p,.6)
  }
  return atlas.posts.length?atlas:null
 }
 function areaAt(x,y,z){
  if(!lore())return ''
  const u=x-W.X,w=z-W.Z,h=y-W.Y;for(const a of atlas.areas)if(u>=a[1]&&u<=a[2]&&w>=a[3]&&w<=a[4]&&h>=a[5]&&h<=a[6])return a[0]
  return ''
 }
 const knows=bot=>bot.know!==false&&!!lore()
 // Where a rival most likely is: seen or heard lately; else where they come from.
 // People know a rival comes back at the end away from them, so bots do too.
 function hunch(bot,ctx){
  const I=bot.intel,span=ctx.duel?14000:9000
  if(I.last&&ctx.now-I.last.t<span)return {x:I.last.x,y:I.last.y??bot.y,z:I.last.z,sure:1-(ctx.now-I.last.t)/span*.6}
  if(ctx.duel){const h=ctx.home[1-bot.team];const t=clamp((ctx.roundAge||0)/22);return {x:mix(h.x,ctx.center.x,t),y:h.y,z:mix(h.z,ctx.center.z,t),sure:.3}}
  const us=[bot,...ctx.pals],far=h=>min(...us.map(o=>hypot(o.x-h.x,o.z-h.z))),h=far(ctx.home[0])>far(ctx.home[1])?ctx.home[0]:ctx.home[1]
  return {x:mix(h.x,ctx.center.x,.35),y:h.y,z:mix(h.z,ctx.center.z,.35),sure:.35}
 }
 const suit=(bot,o,d)=>{const k=kind(bot.kit[0]),long=k==='sniper'||k==='marksman'||bot.kit.some(g=>['sniper','marksman'].includes(kind(g))),near=k==='smg'||k==='shotgun';return (o.suits==='long'?(long?.9:near?-.5:.4):o.suits==='close'?(near?.8:long?-.7:0):.35)}
 // The best place to go next. `need`: a spot it must have in view.
 function choosePost(bot,ctx,{f,opening,need,reach=60}={}){
  if(!lore())return null
  const now=ctx.now,mem=MEMORY[bot.lv]??.5,noise=1.5-mem,home=ctx.home[bot.team],recent=bot.beat||(bot.beat=[])
  const span=hypot(home.x-ctx.center.x,home.z-ctx.center.z)||1,want=RANGE[kind(bot.kit[0])]*.5
  let best=null
  for(const o of atlas.posts){
   const d=hypot(o.p.x-bot.x,o.p.z-bot.z)+abs(o.p.y-bot.y)*2.2;if(d>reach||bot.post&&bot.post.o===o)continue
   const df=hypot(o.p.x-f.x,o.p.z-f.z),adv=((o.p.x-home.x)*(ctx.center.x-home.x)+(o.p.z-home.z)*(ctx.center.z-home.z))/(span*span)
   let s=suit(bot,o,df)+gauss()*.45*noise
   if(opening){if(adv>1.02||o.p.x===home.x)continue;s+=o.open*1.3+adv*(.4+bot.aggro)}
   else s+=o.open*.3-d*.055
   const sees=clearTo(o.eye,{x:f.x,y:f.y+1.35,z:f.z})
   if(need&&!sees)continue
   s+=(sees?1.5:0)*(opening?.3:f.sure+.25)-abs(df-clamp(want,7,20))*.045
   if(df<5)s-=1.6*(1.2-bot.aggro)
   // Nobody waits in the mouth of the other side's spawn.
   if(abs(o.p.z-W.Z)>17&&hypot(o.p.x-home.x,o.p.z-home.z)>span*1.4)s-=ctx.duel?1:2.2
   if(o.p.y-f.y>2)s+=.45
   const i=recent.lastIndexOf(o.id);if(i>=0)s-=1.5/(recent.length-i)
   for(const v of bot.intel.deaths)if(hypot(v.x-o.p.x,v.z-o.p.z)<4)s-=1.2*mem*fresh(v.t,now,60000)
   for(const v of bot.intel.kills)if(hypot(v.x-o.p.x,v.z-o.p.z)<4)s+=.5*mem*fresh(v.t,now,60000)
   for(const p of ctx.pals){
    // A place of one's own; best of all, the same spot from another side.
    const at2=p.bot?.post?.o?.p||p,g=hypot(at2.x-o.p.x,at2.z-o.p.z);if(g<6)s-=2.4*(1-g/6)+.6
    if(p.bot?.post?.o.area===o.area)s-=.6
    const a=abs(wrap(Math.atan2(o.p.x-f.x,o.p.z-f.z)-Math.atan2(at2.x-f.x,at2.z-f.z)));if(a>.7&&a<2.5&&sees)s+=.7*mem
   }
   if(!best||s>best.s)best={s,o}
  }
  return best&&best.o
 }
 // The freshest trail of anybody, and the look that goes with it: the crosshair
 // stays on where they were, or on the way they would come from there.
 const trail=(bot,ctx)=>{let b=null;for(const [id,m] of bot.mem)if(ctx.now-m.t<(m.seen?7000:4500)&&agentOf(ctx,id)?.alive&&(!b||m.t>b.t))b=m;return b}
 // Where somebody walking here from their last place comes into view first: the
 // edge a person holds instead of the wall in front of them.
 function entry(bot,ctx,m){
  const E=bot.entry;if(E&&ctx.now<E.next&&hypot(E.x-bot.x,E.z-bot.z)<1.2&&hypot(E.mx-m.x,E.mz-m.z)<2)return E.p
  const eye=eyeOf(bot),list=route(standAt(m.x,m.z,m.y),standAt(bot.x,bot.z,bot.y),null,3500);let p=null
  if(list)for(let i=0;i<list.length;i++){const q=at(list[i]),t={x:q.x,y:q.y+1.45,z:q.z};if(clearTo(eye,t)){p=t;break}}
  bot.entry={x:bot.x,z:bot.z,mx:m.x,mz:m.z,next:ctx.now+R(500,900),p};return p
 }
 function keepOn(bot,ctx,o){
  const m=trail(bot,ctx);if(!m)return null
  if(o&&rng()<MEMORY[bot.lv]){const p=entry(bot,ctx,m);if(p)return p}
  const t={x:m.x,y:m.y+1.5,z:m.z};if(!o||clearTo(o.eye,t))return t
  let best=t,score=.5;const a=Math.atan2(-(m.x-o.p.x),-(m.z-o.p.z))
  for(const v of o.views){const e=abs(wrap(Math.atan2(-(v.x-o.p.x),-(v.z-o.p.z))-a))+hypot(v.x-m.x,v.z-m.z)*.03;if(e<score){score=e;best=v}}
  return best
 }
 function takePost(bot,ctx,o,why){
  const f=hunch(bot,ctx),eye={x:f.x,y:f.y+EYE,z:f.z}
  // Round out of sight when it is known where they are; less so when in a hurry.
  if(!go(bot,o.k,f.sure>.55&&rng()<MEMORY[bot.lv]?[eye]:null)&&!go(bot,o.k))return false
  bot.post={o,why,at:0,until:0,turn:0,look:null,kills:bot.intel.kills.length,life:bot.life};bot.mode='post';bot.peek=null
  bot.beat.push(o.id);if(bot.beat.length>5)bot.beat.shift()
  return true
 }
 // Which angle to watch now: toward where they should be first, then the others.
 function watchFrom(bot,ctx,o){
  const f=hunch(bot,ctx);if(!o.views.length)return glanceAt(bot,ctx)
  const a=Math.atan2(-(f.x-o.p.x),-(f.z-o.p.z)),P=bot.post||{}
  let best=null,score=-Infinity
  for(const v of o.views){const off=abs(wrap(Math.atan2(-(v.x-o.p.x),-(v.z-o.p.z))-a)),s=v.v-off*.8+(v===P.look?-1.2:0)+(hypot(v.x-f.x,v.z-f.z)<6?.8:0)+R(0,.9);if(s>score){score=s;best=v}}
  return best
 }
 // While walking: the crosshair on the next corner before it opens up.
 function cornerLook(bot,ctx){
  const n=bot.path[0],m=bot.path[1];if(n&&m&&hypot(n.x-bot.x,n.z-bot.z)<4.5&&hypot(m.x-n.x,m.z-n.z)>1)return {x:m.x,y:m.y+1.45,z:m.z}
  return rng()<bot.L.pre?preAim(bot,ctx):null
 }
 function patrol(bot,ctx){
  const now=ctx.now,L=bot.L,old=bot.post
  if(old&&old.life!==bot.life)bot.post=null
  let P=bot.post
  if(!P){
   const first=bot.beatLife!==bot.life;bot.beatLife=bot.life
   const o=choosePost(bot,ctx,{f:hunch(bot,ctx),opening:first});return !!o&&takePost(bot,ctx,o,first?'open':'rotate')
  }
  const there=hypot(P.o.p.x-bot.x,P.o.p.z-bot.z)<.9&&abs(P.o.p.y-bot.y)<1
  if(!there){
   if(bot.mode!=='post'||bot.destK!==P.o.k||!bot.path.length){bot.mode='post';bot.peek=null;if(!go(bot,P.o.k)){bot.post=null;return false}}
   const f=hunch(bot,ctx),d=hypot(f.x-bot.x,f.z-bot.z)
   bot.pace=d<13&&f.sure>.5&&L.pre>.6?'walk':d>26&&bot.hp>70&&(!ctx.duel||P.why==='open')?'sprint':'jog'
   bot.wantLow=false;bot.wantAds=bot.pace==='walk'
   if(now>bot.glance){bot.glance=now+R(450,1000);const t=trail(bot,ctx);bot.look=t&&hypot(t.x-bot.x,t.z-bot.z)<24?keepOn(bot,ctx):bot.pace==='sprint'?null:cornerLook(bot,ctx)}
   return true
  }
  // Arrived: hold it a while. Aggressive ones are off again soon.
  const f=hunch(bot,ctx)
  if(!P.at){P.at=now;P.until=now+1000*R(1.6,4.2)*(.5+bot.patience)*(1.35-bot.aggro*.7)*(P.o.suits==='long'?1.25:1)*(ctx.duel?1.35:1);P.turn=0}
  if(bot.intel.kills.length>P.kills){P.kills=bot.intel.kills.length;P.until=min(P.until,now+R(500,1500))}
  if(bot.lastHurt>P.at)P.until=min(P.until,bot.lastHurt+R(600,1600))
  if(now>=P.until){
   const o=choosePost(bot,ctx,{f});if(o&&takePost(bot,ctx,o,'rotate'))return true
   bot.post=null;return false
  }
  bot.mode='post';bot.path=[];bot.wantAds=true
  if(now>P.turn){P.turn=now+R(700,1700);P.look=watchFrom(bot,ctx,P.o);if(rng()<.35)bot.wantLow=rng()<L.crouch}
  bot.look=keepOn(bot,ctx,P.o)||P.look
  return true
 }
 // Somebody out of sight whose place is known: not down the same line they are
 // watching, but to where that place can be seen from another side.
 function cutOff(bot,ctx,m){
  const now=ctx.now,C=bot.cut
  if(C&&C.id===m.id&&C.life===bot.life&&hypot(C.x-m.x,C.z-m.z)<7&&now<C.end){
   const d=hypot(C.o.p.x-bot.x,C.o.p.z-bot.z)
   if(d>.9){if(bot.destK!==C.o.k||!bot.path.length)if(!go(bot,C.o.k,[{x:m.x,y:m.y+EYE,z:m.z}])){bot.cut=null;return false}}
   else{if(!C.until)C.until=now+1000*R(1,2.6)*(.6+bot.patience);if(now>C.until){bot.cut=null;bot.cutNo=now+6000;return false}bot.path=[]}
   bot.mode='cut';bot.peek=null;bot.look={x:m.x,y:m.y+1.5,z:m.z};bot.pace=d>7?'jog':'walk';bot.wantAds=d<5;bot.wantLow=false;return true
  }
  bot.cut=null
  if(now<(bot.cutNo||0))return false
  const gap=hypot(m.x-bot.x,m.z-bot.z);if(gap<7||rng()>.35+.6*MEMORY[bot.lv]){bot.cutNo=now+2500;return false}
  const o=choosePost(bot,ctx,{f:{x:m.x,y:m.y,z:m.z,sure:1},need:true,reach:min(26,gap+9)});if(!o){bot.cutNo=now+1500;return false}
  bot.cut={id:m.id,life:bot.life,x:m.x,z:m.z,o,end:now+12000,until:0}
  return cutOff(bot,ctx,m)
 }
 // The zone in a duel round: one goes in, the other covers it from outside.
 function overwatch(bot,ctx,z){
  const pal=ctx.pals[0];if(!pal)return false
  const mine=hypot(bot.x-z.x,bot.z-z.z)+abs(bot.y-z.y)*3,his=hypot(pal.x-z.x,pal.z-z.z)+abs(pal.y-z.y)*3
  if(mine<his||mine===his&&bot.id<pal.id)return false
  const f={x:z.x,y:z.y,z:z.z,sure:1};let P=bot.post
  if(!P||P.why!=='zone'||P.life!==bot.life){const o=choosePost(bot,ctx,{f,need:true,reach:24});if(!o||!takePost(bot,ctx,o,'zone'))return false;P=bot.post}
  const d=hypot(P.o.p.x-bot.x,P.o.p.z-bot.z);if(d>.9&&(!bot.path.length||bot.destK!==P.o.k)&&!go(bot,P.o.k)){bot.post=null;return false}
  bot.mode='post';bot.peek=null;if(d<=.9)bot.path=[];bot.pace='jog';bot.wantAds=d<=.9;bot.wantLow=false
  if(ctx.now>P.turn){P.turn=ctx.now+R(800,1600);P.look=rng()<.6?{x:z.x,y:z.y+1.3,z:z.z}:watchFrom(bot,ctx,P.o)}
  bot.look=d<=.9?P.look:cornerLook(bot,ctx);return true
 }
 // ---------- choosing what to do
 const knownFoes=(bot,ctx)=>[...bot.mem.entries()].filter(([id,m])=>ctx.now-m.t<(m.seen?12000:7000)&&agentOf(ctx,id)?.alive).map(([id,m])=>({id,...m}))
 function go(bot,k,danger,bias){
  if(k<0)return false
  const a=standAt(bot.x,bot.z,bot.y);if(a<0)return false
  let extra=bias||null
  if(danger&&danger.length){
   const cache=new Map()
   extra=m=>{if(cache.has(m))return cache.get(m)+(bias?bias(m):0);if(cache.size>500)return bias?bias(m):0;const p=at(m),q={x:p.x,y:p.y+1.3,z:p.z};let c=0;for(const t of danger)if(hypot(t.x-q.x,t.z-q.z)<45&&clearTo(t,q))c+=3.5;cache.set(m,c);return c+(bias?bias(m):0)}
  }
  const list=route(a,k,extra)
  if(!list)return false
  bot.path=corners(list).slice(1);bot.dest=at(k);bot.destK=k
  return true
 }
 function think(bot,ctx){
  ctx.pals??=palsOf(bot,ctx)
  const L=bot.L,now=ctx.now,known=knownFoes(bot,ctx),vis=bot.visible
  // The mark: whoever is seen, the nearest and the one already aimed at first.
  if(vis.length){
   let best=null,score=-Infinity
   for(const e of vis){
    const d=hypot(e.x-bot.x,e.z-bot.z),off=abs(wrap(aimAt(bot,chestOf(e)).y-bot.yaw)),hurtBy=bot.dealt.get(e.id)
    const s=-d*.06-off*1.6+(e.id===bot.target?1.2:0)+(hurtBy&&hurtBy.life===e.life?hurtBy.n*.01:0)
    if(s>score){score=s;best=e}
   }
   engage(bot,best,ctx)
  }else if(bot.target!=null){bot.lostAt=now;bot.target=null}
  // Best gun for the distance, if it is worth the change.
  const t=bot.target!=null&&agentOf(ctx,bot.target),near=known.length?min(...known.map(m=>hypot(m.x-bot.x,m.z-bot.z))):25
  const d=t?hypot(t.x-bot.x,t.z-bot.z):near
  if(bot.reload<=0&&bot.swap<=0){
   let pick=bot.slot,best=worth(bot.gun,d)*(bot.mag[bot.slot]>0?1:.2)
   bot.kit.forEach((g,i)=>{const v=worth(g,d)*(bot.mag[i]>0?1:.2);if(v>best*(vis.length?1.6:1.15)){best=v;pick=i}})
   if(pick!==bot.slot)choose(bot,pick)
  }
  // Reload when nothing is in view.
  if(!vis.length&&bot.mag[bot.slot]<cap(bot.gun)*.45&&now-bot.seenAt>900)startReload(bot)
  const low=bot.hp<(ctx.duel?42:55),dealt=t&&bot.dealt.get(t.id),weak=t&&dealt&&dealt.life===t.life&&now-dealt.at<5000&&dealt.n>=55
  const reloading=t&&(t.reload||known.find(m=>m.id===t.id)?.reload)
  const many=vis.length>1&&palsOf(bot,ctx).length===0
  if(vis.length){
   const pressed=bot.reload>0||low||many||bot.mag[bot.slot]<=0,pk=bot.peek,close=t&&d<6
   // On the way to cover: keep going, shooting on the move.
   if(bot.mode==='cover'&&pk?.state==='go'&&pressed&&!close){bot.look=null;return}
   // Behind it, looking out, or found from the side.
   if(bot.mode==='cover'&&pk&&pk.state!=='go'&&!(pk.state==='hide'&&close)){fight(bot,ctx,'peek');return}
   if(pressed&&bot.mode!=='cover'&&rng()<L.cover+.2&&!close){if(cover(bot,ctx))return}
   fight(bot,ctx,(weak||reloading)&&rng()<L.push+.25?'push':'stand');return
  }
  if(bot.mode==='cover'&&bot.peek){
   // Behind cover: wait out a reload or the health, then look again.
   if(bot.peek.tries<3+bot.patience*3||bot.reload>0||low&&!ctx.duel)return
  }
  if(low&&!ctx.duel&&known.length&&now-bot.lastHurt<6000){if(cover(bot,ctx))return}
  if(known.length){
   const m=known.sort((a,b)=>b.t-a.t)[0]
   // Just lost sight: a careful player keeps the crosshair on that spot a moment.
   if(bot.mode==='fight'&&m.seen&&now-m.t<900+2600*bot.patience*(1-bot.aggro)){bot.look={x:m.x,y:m.y+1.5,z:m.z};bot.wantAds=hypot(m.x-bot.x,m.z-bot.z)>10;return}
   // On a map it knows, only a close and fresh trail is run down. Anything
   // further off is a reason to be somewhere that sees it, not to run at it.
   if(knows(bot)){
    const gap=hypot(m.x-bot.x,m.z-bot.z)+abs(m.y-bot.y)*2,age=now-m.t
    // One hurt and hiding is finished before it mends.
    const cut=bot.dealt.get(m.id),weak=cut&&cut.life===m.life&&now-cut.at<6000&&cut.n>=45&&!low&&gap<24
    if(!weak&&cutOff(bot,ctx,m))return
    if(!weak&&(gap>8+8*bot.aggro||age>(m.seen?5000:2500)+3000*bot.aggro)){if(patrol(bot,ctx))return}
   }
   if(bot.mode!=='hunt'||!bot.dest||hypot(bot.dest.x-m.x,bot.dest.z-m.z)>3||!bot.path.length){
    // A team-mate already on the way: go round instead.
    const flank=rng()<L.flank+(ctx.pals.length?.25:0)
    bot.mode='hunt';bot.peek=null
    // Nowhere to walk to from here (up on something): look about instead.
    if(!go(bot,standAt(m.x,m.z,m.y),flank?[{x:m.x,y:m.y+EYE,z:m.z}]:null)&&!go(bot,roamGoal(bot,ctx)))bot.path=[]
   }
   bot.look={x:m.x,y:m.y+1.5,z:m.z}
   bot.pace=hypot(m.x-bot.x,m.z-bot.z)<12&&L.pre>.6?'walk':'jog'
   bot.wantLow=false;bot.wantAds=hypot(m.x-bot.x,m.z-bot.z)<22&&L.pre>.5
   return
  }
  if(ctx.zone){
   if(knows(bot)&&overwatch(bot,ctx,ctx.zone))return
   const z=ctx.zone,inside=hypot(bot.x-z.x,bot.z-z.z)<z.r-.3
   if(!inside&&(bot.mode!=='zone'||!bot.path.length)){bot.mode='zone';bot.peek=null;const k=standAt(z.x+gauss()*z.r*.4,z.z+gauss()*z.r*.4,z.y);go(bot,k)}
   if(inside){bot.mode='zone';bot.path=[];bot.dest=null}
   bot.pace='jog';bot.look=null;bot.wantAds=false
   if(inside){const enemy=ctx.home[1-bot.team]||ctx.center;bot.look={x:enemy.x,y:z.y+1.5,z:enemy.z};bot.wantLow=rng()<L.crouch}
   return
  }
  if(knows(bot)&&patrol(bot,ctx))return
  // Nothing known. Early in a duel round the careful ones hold an angle.
  if(ctx.duel&&ctx.roundAge<9+bot.patience*10&&bot.aggro<.6){
   if(bot.mode!=='hold'){
    const s=holdSpot(bot,ctx,ctx.zoneAt||ctx.center)
    if(s){bot.mode='hold';go(bot,s.k);bot.hold=now+1000*R(5,12)*bot.patience;bot.look={x:(ctx.zoneAt||ctx.center).x,y:(ctx.zoneAt||ctx.center).y+1.5,z:(ctx.zoneAt||ctx.center).z}}
   }
   if(bot.mode==='hold'&&now<bot.hold){bot.pace='jog';bot.wantAds=!bot.path.length;bot.wantLow=!bot.path.length&&rng()<L.crouch;return}
  }
  // 2.24.10: a lane, a strong spot and the places rivals were, before roaming.
  if(bot.plan?.life!==bot.life)bot.plan=choosePlan(bot,ctx)
  if(bot.plan&&bot.plan.stage!=='done'){if(follow(bot,ctx))return;bot.plan.stage='done'}
  if(bot.mode!=='roam'||!bot.path.length||now>(bot.roamUntil||0)){
   bot.mode='roam';bot.peek=null;go(bot,roamGoal(bot,ctx));bot.roamUntil=now+R(7000,14000)
  }
  bot.wantLow=false;bot.wantAds=false
  bot.pace=hypot(bot.x-ctx.center.x,bot.z-ctx.center.z)>18&&!ctx.duel&&bot.hp>80?'sprint':'jog'
  if(now>bot.glance){bot.glance=now+R(900,2000);bot.look=rng()<L.pre?glanceAt(bot,ctx):null}
 }
 function cover(bot,ctx){
  const c=findCover(bot,ctx,threatEyes(bot,ctx))
  if(!c)return false
  if(!go(bot,c.k))return false
  bot.mode='cover';bot.peek={state:'go',k:c.k,p:c.p,full:c.full,spot:c.peek,tries:0,until:0}
  bot.pace='jog';bot.wantAds=false;bot.wantLow=false
  return true
 }
 // In a fight: strafe, crouch, push, or keep peeking from cover.
 function fight(bot,ctx,how){
  const L=bot.L,t=agentOf(ctx,bot.target)
  if(!t)return
  const d=hypot(t.x-bot.x,t.z-bot.z)
  bot.look=null;bot.wantAds=d>10&&kind(bot.gun)!=='shotgun'
  if(how==='peek')return
  bot.mode='fight';bot.peek=null
  bot.pace=bot.wantAds?'ads':'jog'
  bot.push=how==='push'||d>RANGE[kind(bot.gun)]*.8&&bot.aggro>.4
  bot.back=d<4&&kind(bot.gun)!=='shotgun'
  bot.path=[];bot.dest=null
  if(rng()<L.crouch*(d>12?1:.4))bot.wantLow=!bot.wantLow;else if(bot.wantLow&&rng()<.4)bot.wantLow=false
 }

 // ---------- moving the body
 function legs(bot,ctx,dt){
  const L=bot.L,now=ctx.now
  let wx=0,wz=0,speed=SPEED[bot.pace]||SPEED.jog
  // Behind cover: hide, then step out to look, then back.
  const pk=bot.peek
  if(bot.mode==='cover'&&pk){
   if(pk.state==='go'&&!bot.path.length){pk.state='hide';pk.until=now+1000*R(.4,1.2)}
   if(pk.state==='hide'){
    bot.wantLow=!pk.full;bot.wantAds=false
    const m=threatEyes(bot,ctx)[0];if(m)bot.look={x:m.x,y:m.y-.1,z:m.z}
    // 2.26.1: on a map it knows, up and aimed at the way in, not crouched at a wall.
    if(m&&(pk.ready??=knows(bot)&&rng()<MEMORY[bot.lv])){const t=trail(bot,ctx),p=t&&entry(bot,ctx,t);if(p){bot.look=p;bot.wantAds=true}}
    if(now>pk.until&&bot.reload<=0&&(ctx.duel||bot.hp>45||!m)){
     const spot=m?peekFrom(pk.k,m):null
     if(spot){pk.state='peek';pk.spot=spot;pk.until=now+1000*R(.7,1.6);pk.tries++;bot.wantAds=true}
     else pk.tries+=2,pk.until=now+600
    }
   }
   if(pk.state==='peek'){
    if(pk.spot.stand)bot.wantLow=false
    else{bot.path=[pk.spot.p]}
    bot.pace='ads'
    const busy=bot.visible.length&&bot.burst>0
    if(now>pk.until&&!busy||now-bot.lastHurt<250||bot.mag[bot.slot]<=0){pk.state='back';bot.path=[at(pk.k)];pk.until=now+1000*R(.5,1.4)*(1.3-L.cover*.4)}
   }
   if(pk.state==='back'&&!bot.path.length){pk.state='hide'}
  }
  if(bot.mode==='fight'){
   const t=agentOf(ctx,bot.target)
   if(t){
    const dx=t.x-bot.x,dz=t.z-bot.z,d=hypot(dx,dz)||1,fx=dx/d,fz=dz/d
    if(now>bot.strafeAt){bot.strafe=rng()<.5?-1:1;bot.strafeAt=now+1000*R(.22,.7)*(1.6-L.strafe)}
    // Stand still for the shot that counts, the way a person stops to shoot.
    const settle=bot.fireWait<=0&&bot.burst<=0&&d>18&&rng()<L.strafe*.6
    const side=rng()<L.strafe?1:.2
    wx=-fz*bot.strafe*side;wz=fx*bot.strafe*side
    if(bot.push){wx+=fx*.8;wz+=fz*.8}
    if(bot.back){wx-=fx*.6;wz-=fz*.6}
    if(settle){wx*=.1;wz*=.1}
    speed=bot.wantLow?SPEED.crouch:bot.wantAds?SPEED.ads:SPEED.jog
    // Do not walk off the walkable map while strafing.
    const k=cell(bot.x+wx*.8,bot.z+wz*.8,bot.y);if(k<0||!grid.ok[k]){bot.strafe*=-1;bot.strafeAt=now+400;wx=-wx;wz=-wz}
   }
  }else if(bot.path.length){
   const n=bot.path[0],dx=n.x-bot.x,dz=n.z-bot.z,d=hypot(dx,dz)
   if(d<.32){bot.path.shift()}
   else{wx=dx/d;wz=dz/d;if(d<1.2&&bot.path.length===1)speed=min(speed,d*3+.5)}
  }
  if(bot.wantLow)speed=min(speed,SPEED.crouch)
  if(bot.ads>.5)speed=min(speed,SPEED.ads)
  // A sprint faces where it goes; it is no use backing away at a run.
  if(bot.pace==='sprint'&&(bot.look||bot.visible.length))speed=SPEED.jog
  if(ctx.rooted){speed=0;bot.vx=bot.vz=0}
  // Keep apart from everybody else.
  for(const o of ctx.agents){if(o.id===bot.id||!o.alive)continue;const x=bot.x-o.x,z=bot.z-o.z,q=hypot(x,z);if(q<.9&&q>.01){wx+=x/q*(.9-q)*2;wz+=z/q*(.9-q)*2}}
  const l=hypot(wx,wz);if(l>1){wx/=l;wz/=l}
  const rate=l>.05?30:46,k=1-Math.exp(-dt*rate)
  if(!ctx.rooted){bot.vx+=(wx*speed-bot.vx)*k;bot.vz+=(wz*speed-bot.vz)*k}
  let x=bot.x+bot.vx*dt,z=bot.z+bot.vz*dt
  // Last Stop: nobody steps down in front of a train they can hear.
  if(W.map==='laststop'&&!LastStopTrain.trench(bot.x,bot.y,bot.z)&&LastStopTrain.trench(x+Math.sign(bot.vx)*.35,W.floor(x+Math.sign(bot.vx)*.35,z,bot.y),z)&&LastStopTrain.danger()){x=bot.x;z=bot.z;bot.vx=bot.vz=0}
  ;[x,z]=slide(x,bot.y,z);[x,z]=W.bound(x,z)
  const c=cell(x,z),y=W.floor(x,z,bot.y+.4)
  if(c<0||!Number.isFinite(y)||y-bot.y>.45||y-bot.y<-.9){x=bot.x;z=bot.z;bot.vx*=.3;bot.vz*=.3}
  const moved=hypot(x-bot.x,z-bot.z)
  bot.x=x;bot.z=z;bot.y=Number.isFinite(y)?y:bot.y
  // Stuck against something: plan again, or step aside.
  if(l>.5&&speed>1&&moved<speed*dt*.25){if((bot.stuck+=dt)>.7){bot.stuck=0;ctx.door?.(bot);if(bot.dest&&bot.mode!=='fight')go(bot,bot.destK);else bot.strafe*=-1;if(!bot.path.length)bot.think=0}}
  else bot.stuck=max(0,bot.stuck-dt)
  bot.low=toward(bot.low,bot.wantLow?1:0,dt*5)
  bot.ads=toward(bot.ads,bot.wantAds&&bot.reload<=0&&bot.swap<=0?1:0,dt/aimTime(bot.gun))
 }

 // ---------- one step of one bot
 // A death: the lane it happened on, and where the one who did it was (the
 // kill feed and the death view show that much to a person too).
 function died(bot,by,now){
  bot.intel.deaths.push({x:bot.x,z:bot.z,lane:bot.plan?.lane,t:now});if(bot.intel.deaths.length>12)bot.intel.deaths.shift()
  if(by)note(bot,by.x,by.z,now,1.5,by.y)
 }
 function tick(bot,ctx,dt){
  if(!bot.alive)return
  bot.fireWait=max(0,bot.fireWait-dt);bot.flare=max(0,bot.flare-dt)
  if(bot.swap>0&&(bot.swap-=dt)<=0){bot.swap=0;bot.slot=bot.next;bot.gun=bot.kit[bot.slot]}
  if(bot.reload>0&&(bot.reload-=dt)<=0){bot.reload=0;bot.mag[bot.slot]=cap(bot.gun)}
  ctx.pals=palsOf(bot,ctx)
  perceive(bot,ctx,dt)
  // Somebody new in sight changes the plan at once.
  if(bot.visible.length&&bot.target==null)bot.think=0
  if((bot.think-=dt)<=0){bot.think=R(...bot.L.think);think(bot,ctx)}
  // 2.24.6: the hand in short steps, so the aim spring stays steady when the
  // network beat that runs the bots is slow.
  for(let k=Math.ceil(dt/.008),i=0;i<k;i++)hand(bot,ctx,dt/k)
  legs(bot,ctx,dt)
  trigger(bot,ctx,dt)
  // Health comes back between fights, except in a duel.
  if(!ctx.duel&&ctx.now-bot.lastHurt>6000)bot.hp=min(100,bot.hp+dt*4)
 }

 // ---------- in the arena (pvp.js): the host runs every bot of the room
 const all=new Map()
 let last=0,round=null
 const has=id=>all.has(id)
 function gameWorld(){
  const M=Arena.walled(),C=Arena.C,E=Arena.R-.5
  const area=M?{x0:M.X-M.EDGE[0],x1:M.X+M.EDGE[0],z0:M.Z-M.EDGE[1],z1:M.Z+M.EDGE[1],step:.5,inside:(x,z,pad=0)=>abs(x-M.X)<=M.EDGE[0]+pad&&abs(z-M.Z)<=M.EDGE[1]+pad}
   :{x0:C.x-E,x1:C.x+E,z0:C.z-E,z1:C.z+E,step:.6,inside:(x,z,pad=0)=>hypot(x-C.x,z-C.z)<=E+pad}
  const inArea=(x,z,r)=>x+r>area.x0-1&&x-r<area.x1+1&&z+r>area.z0-1&&z-r<area.z1+1
  return {area:()=>area,floor:(x,z,feet)=>stairY(x,z,feet),bound:(x,z)=>Arena.bound(x,z),power:(g,part,d)=>Arena.power(g,part,d),
   walls:compound.filter(o=>inArea(o.x,o.z,o.w+o.d)),solids:solids.filter(o=>inArea(o.x,o.z,o.r)&&o.top-o.bottom>.3),
   wet:M?null:(x,z)=>bank(x,z)<.9,
   levels:M?.levelsAt?(x,z)=>M.levelsAt(x-M.X,z-M.Z):null,
   map:Arena.room.map,X:M?.X,Z:M?.Z,Y:DUEL_LOTS.find(l=>l.id===Arena.room.map)?.y,
   bullet:(p,d,limit)=>surfaceShot(new V(p.x,p.y,p.z),new V(d.x,d.y,d.z),limit).distance}
 }
 // Everybody in the room as the bots see them: where, how fast, crouched or not.
 function agents(){
  const r=Arena.room,list=[]
  for(const p of r.players.values()){
   if(p.bot){const s=all.get(p.id);if(s)list.push({id:p.id,team:p.team,alive:s.alive&&s.hp>0,x:s.x,y:s.y,z:s.z,vx:s.vx,vz:s.vz,low:s.low,life:s.life,reload:s.reload>0,bot:s});continue}
   if(p.id===Arena.me){const q=player.root.position;list.push({id:p.id,team:p.team,alive:player.hp>0&&!collapse,x:q.x,y:q.y,z:q.z,vx:player.vel.x,vz:player.vel.z,low:clamp((1-stance)/.32),air:jump>0,soft:softly(),life:Arena.life,reload:reload>0});continue}
   const a=p.avatar;if(!a)continue
   const q=a.root.position
   list.push({id:p.id,team:p.team,alive:a.hp>0&&!a.fall&&!!a.replica,x:q.x,y:q.y,z:q.z,vx:a.vel.x,vz:a.vel.z,low:max(a.lowPose||0,a.prone||0),air:(a.airPose||0)>.05,life:a.generation,reload:(a.reloadPose||0)>0})
  }
  return list
 }
 // Every bot in the room gets a body to play. In a duel they all use the round's two guns.
 function begin(){
  const r=Arena.room;if(!r?.isHost)return
  use(gameWorld());build();lore()
  last=performance.now();round=null
  for(const id of [...all.keys()])if(!r.players.get(id)?.bot)all.delete(id)
  for(const p of r.players.values())if(p.bot){
   const s=all.get(p.id)||make(p,r.level??1);all.set(p.id,s)
   Object.assign(s,{team:p.team,name:p.name,lv:r.level??1,L:LEVELS[r.level??1],alive:false,hp:0,diedAt:-1e9,spawnDue:Match.duel()?Infinity:0,intel:newIntel(),plan:null})
   arm(s,loadout(s.style,r.map))
  }
 }
 function clear(){all.clear();grid=null;W=null;atlas=null;buckets=null;round=null;laneSets=null}
 function forget(id){all.delete(id)}
 function homes(){
  const r=Arena.room,M=Arena.walled(),out=[]
  for(const team of [0,1]){
   const side=(team?1:-1)*(Match.swap?-1:1)
   if(M)out.push({x:M.X,y:stairY(M.X,M.Z+M.END*side),z:M.Z+M.END*side})
   else{const C=Arena.C;out.push({x:C.x+side*18,y:stairY(C.x+side*18,C.z),z:C.z})}
  }
  return out
 }
 function bring(s,first,now){
  const r=Arena.room,foes=agents().filter(a=>a.team!==s.team&&a.alive)
  const index=[...r.players.values()].filter(p=>p.team===s.team&&p.id!==s.id&&p.id<s.id).length
  const [x,z,yaw]=Arena.spotFor(s.team,index,first,foes)
  spawnAt(s,x,z,yaw,now)
  if(Match.kit)arm(s,Match.kit);else arm(s,s.kit)
 }
 // Called on the network beat. Real time, so it carries on in a hidden window.
 // 2.24.11: in the duel countdown bots move too; nobody fires until it ends.
 function step(){
  const r=Arena.room;if(!r?.isHost||r.phase!=='play'||!all.size)return
  if(!grid)begin()
  const now=performance.now(),dt=clamp((now-last)/1000,0,.1);last=now
  if(Match.showing)return
  const duel=Match.duel(),rd=Match.round
  // A new duel round: everybody back to their end with the round's guns.
  if(duel&&rd&&rd!==round){round=rd;for(const s of all.values()){s.alive=false;s.spawnDue=0}}
  const list=agents(),zoneOn=duel&&rd?.phase==='zone',z=zoneOn||duel?Match.zoneSpot():null
  const ctx={now,agents:list,duel,rooted:duel&&rd?.phase==='done',noFire:Arena.locked4bots(),zone:zoneOn?z:null,zoneAt:z,
   center:z||{x:Arena.walled()?.X??Arena.C.x,y:Arena.walled()?.levelsAt?Match.zoneSpot().y:0,z:Arena.walled()?.Z??Arena.C.z},home:homes(),roundAge:rd?(Arena.hostNow()-rd.at-Match.FREEZE)/1000:99,
   emit:(s,m)=>Arena.botSay(s.id,m),door:s=>Arena.botDoor(s)}
  if(!ctx.center.y)ctx.center.y=W.floor(ctx.center.x,ctx.center.z)
  for(const s of all.values()){
   const p=r.players.get(s.id);if(!p){all.delete(s.id);continue}
   s.team=p.team
   if(!s.alive){
    if(now>=s.spawnDue&&!(duel&&rd?.phase==='done')){bring(s,duel||s.life===0,now);s.posed=0}
    else{if(now-(s.posed||0)>400){s.posed=now;pose(s,now)}continue}
   }
   // Held in a knife takedown: still, and at the end of it, dead.
   const scene=DuelKills.scene
   if(scene&&scene.vid===s.id){
    s.vx=s.vz=0;const a=p.avatar
    if(a){s.x=a.root.position.x;s.z=a.root.position.z}
    const end=scene.kind?scene.time?.release:cutTime.drop
    if(Number.isFinite(end)&&scene.t>=end-.05&&!scene.dead){die(s,scene.kid,-1,false,now)}
    continue
   }
   if(scene&&scene.kid===s.id)continue
   tick(s,ctx,dt)
   pose(s,now)
  }
  // Bots on one side tell each other what they saw.
  for(const s of all.values())if(s.alive)share(s,ctx,all.values())
 }
 function pose(s,now){
  const row=[+s.x.toFixed(2),+s.y.toFixed(2),+s.z.toFixed(2),+s.yaw.toFixed(2),max(0,Math.ceil(s.hp)),s.life,+hypot(s.vx,s.vz).toFixed(2),s.flare>0?1:0]
  if(!s.alive)row[4]=0
  const g=[+s.pitch.toFixed(3),+(1-.32*s.low).toFixed(3),0,0,-1,0,2,-1,0,-1,0,0,+s.ads.toFixed(3),0,0,0]
  Arena.botSay(s.id,{t:'pose',c:Math.round(now),p:row,a:g,g:s.swap>0?s.kit[s.next]:s.gun,r:s.reload>0?+clamp(1-s.reload/(s.reloadOf||1)).toFixed(2):0,l:0})
 }
 function die(s,by,w,head,now){
  if(!s.alive)return
  s.alive=false;s.hp=0;s.diedAt=now;s.spawnDue=Match.duel()?Infinity:now+3000
  died(s,agents().find(a=>a.id===by&&a.id!==s.id),now)
  // The death first, so everybody's view of the fall knows who it was from.
  Arena.botSay(s.id,{t:'died',by,w,head:!!head})
  if(Arena.room?.phase==='play'){pose(s,now);s.posed=now}
 }
 // A hit on a bot, from anybody's machine (pvp.js both()).
 function wound(id,n,from,m){
  const s=all.get(id),r=Arena.room;if(!s||!s.alive||!r||r.phase!=='play')return
  const now=performance.now()
  if(m.life!==s.life||!Number.isFinite(n)||from?.team===s.team)return
  // Fresh from a spawn, as for people: safe unless they have fired.
  if(now-s.bornAt<1500&&s.shotAt<s.bornAt)return
  if(Match.frozen())return
  const by=agents().find(a=>a.id===from?.id)
  if(hurt(s,clamp(n,0,400),by,{now}))die(s,from?.id??s.id,Number.isInteger(m.w)?m.w:-2,!!m.head,now)
 }
 // Gunfire from anybody: every bot near enough hears it.
 // A suppressed gun carries only a short way.
 function gunfire(id,quiet){
  if(!all.size)return
  const e=agents().find(a=>a.id===id);if(!e)return
  const now=performance.now()
  for(const s of all.values())if(s.alive&&s.team!==e.team&&!(quiet&&hypot(e.x-s.x,e.z-s.z)>12))heard(s,e,now)
 }
 return {addWalls,patch,LEVELS,NAMES,has,begin,step,wound,gunfire,clear,forget,get all(){return all},
  // For bots-test.cjs: the brain with a mock map.
  _t:{share,areaAt,lore,choosePost,patrol,use,build,make,arm,spawnAt,tick,think,lanesFor,choosePlan,follow,note,died,laneOf,along,across,newIntel,MEMORY,perceive,canSee,findCover,peekFrom,holdSpot,route,corners,standAt,cell,at,hurt,heard,engage,fire,trigger,hand,cross,aimAt,strike,worth,loadout,quick,sight,slide,seed:f=>{rng=f},get grid(){return grid}}}
})()
