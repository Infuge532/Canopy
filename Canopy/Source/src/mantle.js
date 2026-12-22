// Climbing anything with an edge: walls, crates, rocks and steep banks. The edge
// is found by feeling forward from the player at body width, the top by looking
// down from just past it. The height picks the move, and the whole path is
// checked with the player's own footprint before the feet leave the ground.
const Mantle=(()=>{
 const REACH=.95,MOST=2.3,THIN=.6,FACING=.64,STEP=.2
 // 2.24.11: in PvP a pull-up reaches a shipping container's roof (2.6 m), as in
 // other modern shooters; the solo game keeps its 2.3 m.
 const most=()=>basin?.pvp?2.75:MOST
 // and an edge with nothing under it (a roof over a doorway or a thin wall) is
 // taken hold of up to arm's reach, not just chest high.
 const grab=()=>basin?.pvp?2.15:1.45
 // Seconds, how far the gun goes down (0 to 1), and which hands are needed.
 const moves={
  vault:{time:.4,stow:.2,hands:1,fire:.7,label:'Vault',top:.36},
  low:{time:.45,stow:.5,hands:1,fire:.85,label:'Climb up',top:.46},
  mantle:{time:.65,stow:.85,hands:2,label:'Climb up',top:.52},
  pull:{time:.9,stow:1,hands:2,label:'Pull up',top:.6},
  window:{time:.65,stow:.6,hands:2,label:'Vault window'}}
 const stands=o=>o.r!==undefined?o.r>=.34&&trailSupport(o):min(o.w,o.d)>=.2

 // ---------- standing on top of things
 // Rocks are one long list, so keep the few around each spot for a moment.
 const cells=new Map();let cellsAt=-9,cellsOf=-1
 function rocksNear(x,z){
  if(cellsOf!==solids.length||now-cellsAt>2||now<cellsAt){cells.clear();cellsOf=solids.length;cellsAt=now}
  const i=Math.floor(x/4),j=Math.floor(z/4),key=i+j*65536;let l=cells.get(key)
  if(!l)cells.set(key,l=solids.filter(o=>o.x+o.r>i*4-.3&&o.x-o.r<i*4+4.3&&o.z+o.r>j*4-.3&&o.z-o.r<j*4+4.3&&stands(o)))
  return l
 }
 // The highest top under (x,z) that is no higher than y.
 // Trench boards hold him up once he is on them, but are never walked up onto.
 function support(x,z,y,pad=.08,step=0){
  let best=-Infinity
  for(const o of wallsNear(x,z,.2)){
   if(o.high>(o.lining?y-step:y)||o.high<=best||!stands(o))continue
   const [u,v]=localWall(o,x,z);if(abs(u)<o.w+pad&&abs(v)<o.d+pad)best=o.high
  }
  for(const o of rocksNear(x,z))if(o.top<=y&&o.top>best&&(o.x-x)**2+(o.z-z)**2<(o.r+pad)**2)best=o.top
  return best
 }
 let falling=false,ground=0
 let floor=null // the top the player is standing on, if it is not plain ground
 const reset=()=>{floor=null;falling=false}
 const drop=y=>{floor=null;falling=true;ground=y}
 // Called with the ground worked out for this step. Keeps the feet on a top,
 // lands a jump on one, and lets the player fall off the side.
 function settle(x,z,base,feet){
  // Having left a top, the height above the ground is kept even where the
  // ground itself falls away or rises underneath.
  if(falling&&jump>0&&!Skydive.air){
   jump=max(0,ground+jump-base);ground=base
   if(!jump){falling=false;landing=stride.land=clamp(-up/5.5);up=0;foot(false)}
  }else falling=false
  // Off the bank's edge in Sluice is a fall too.
  if(!falling&&!(jump>0)&&feet-base>.45&&(onIsle(x)||sluiceNear(x,z)||duelLotAt(x,z))){up=0;jump=feet-base;falling=true;ground=base;floor=null;return base}
  const top=support(x,z,feet+(jump>0?.05:bootStep),.08,jump>0?0:bootStep-.06)
  if(top>base+.02){
   if(jump>0){
    const over=(floor??base)+jump-top
    if(over>.03){const was=floor;floor=top;if(was!==top)jump=over;return top}
    landing=stride.land=clamp(-up/5.5);foot(false);jump=0
   }
   floor=top;return top
  }
  if(floor!==null){
   const drop=feet-base;floor=null
   if(drop>.3){if(!(jump>0))up=0;jump=drop;falling=true;ground=base}
  }
  return base
 }

 // ---------- finding an edge
 function stuff(x,z,feet,near){ // the highest thing in a body's way at this point
  let top=stairY(x,z,feet),o=null
  for(const w of wallsNear(x,z,.1)){
   if(w.high<=top||w.low>feet+grab())continue
   const [u,v]=localWall(w,x,z);if(abs(u)<=w.w&&abs(v)<=w.d){top=w.high;o=w}
  }
  for(const r of near)if(r.top>top&&r.bottom<feet+1.45&&(r.x-x)**2+(r.z-z)**2<r.r*r.r){top=r.top;o=r}
  return {top,o}
 }
 function square(o,x,z,fx,fz){ // how squarely the player faces the side being climbed
  if(o.r!==undefined){const dx=o.x-x,dz=o.z-z,d=hypot(dx,dz)||1;return (dx*fx+dz*fz)/d}
  const [u,v]=localWall(o,x,z),a=abs(fx*o.c-fz*o.s),b=abs(fx*o.s+fz*o.c)
  return o.w-abs(u)<o.d-abs(v)?a:b
 }
 function edge(start,fx,fz,near){
  const at=(d,side=0)=>stuff(start.x+fx*d-fz*side,start.z+fz*d+fx*side,start.y,near)
  let d=.2,hit=null,ground=start.y
  for(;d<=REACH;d+=.04){
   const s=at(d);if(s.top-start.y>bootStep&&(s.o||s.top-ground>.2)){hit=s;break}
   if(!s.o)ground=s.top
  }
  if(!hit)return null
  // Bisect to the face, so the body stops just short of it.
  let a=d-.04,b=d
  for(let i=0;i<5;i++){const m=(a+b)/2;if(at(m).top-start.y>bootStep)b=m;else a=m}
  const front=b;if(!hit.o){ // a bank: climb to where it levels off
   let t=at(front+.3).top;for(const e of [.45,.6])if(at(front+e).top-t>.35)return null
   hit={top:max(t,at(front+.4).top),o:null}
  }else if(square(hit.o,start.x+fx*front,start.z+fz*front,fx,fz)<FACING)return null
  // As wide as the shoulders, and anything stacked on top.
  let top=hit.top
  for(const side of [-.2,0,.2])for(const e of [.02,.12,.24]){const s=at(front+e,side);if(s.top>top)top=s.top}
  if(top-start.y>most()||top-start.y<=bootStep)return null
  let depth=0;while(depth<2.4&&at(front+depth+.02).top>top-.25)depth+=.06
  return {front,top,depth,o:hit.o,at}
 }

 // ---------- the path: up first, then over, then down
 function timing(v){
  const hold=clamp((v.front-.245)/v.reach,0,.9),tr=v.lift
  return {hold,tr}
 }
 function sample(v,t){
  const {hold,tr}=v.plan,over=v.top+.03
  let u
  if(t<tr){const q=t/tr;u=hold*(v.move==='vault'?q:q*(2-q))}
  else{const q=(t-tr)/(1-tr),m=v.move==='vault'?hold*(1-tr)/tr:0;u=hold*(2*q**3-3*q*q+1)+m*(q**3-2*q*q+q)+(3*q*q-2*q**3)+.3*(q**3-q*q)}
  // Going over, he only starts down once his heels are past the far side.
  const p=v.start.clone().lerp(v.end,clamp(u)),rise=smooth(clamp(t/tr)),fall=v.onto?smooth((t-.8)/.2):clamp((clamp(u)-v.past)/(1-v.past))**2
  p.y=mix(mix(v.start.y,over,rise),v.end.y,fall)
  // The eye climbs about half as far as the body does.
  const tuck=smooth(t/tr)*(1-smooth((t-(v.onto?.62:.6))/(v.onto?.38:.4)))
  return {p,tuck,stance:mix(mix(v.initialStance,v.last,smooth((t-.6)/.4)),v.fold,tuck)}
 }
 const clearOf=(x,z)=>!(basin?.pvp&&Arena.others().some(p=>p.avatar?.hp>0&&hypot(p.avatar.root.position.x-x,p.avatar.root.position.z-z)<.6))
 function route(start,heading,near,h,e,dist,y,onto,move){
  // Over the far side the move lets go near the top and he drops the rest.
  const end=start.clone().addScaledVector(heading,dist);end.y=onto?y:max(y,e.top-.22)
  if(!onto&&!travelClear(end.x,y+STEP,end.z,.85,true,near))return null
  if(basin?.pvp){const [x,z]=Arena.bound(end.x,end.z);if(hypot(x-end.x,z-end.z)>.01)return null}
  if(y-start.y<-3.6||!clearOf(end.x,end.z))return null
  const m=moves[move],natural=clamp((1.645-.55*h)/1.645,.55,.95)
  for(const lift of [m.top,.5])for(const fold of [natural,.5])for(const last of [1,.66]){
   const v={start:start.clone(),end,top:e.top,label:onto||h<=1.1?m.label:'Climb over',age:0,phase:0,initialStance:stance,heading:heading.clone(),
    anchor:start.clone().addScaledVector(heading,e.front+.06).setY(e.top),duration:m.time,move,onto,rise:h,front:e.front,reach:dist,ground:y,past:clamp((e.front+e.depth+.25)/dist,0,.97),lift,fold,last,speed:player.vel.length()}
   v.plan=timing(v)
   const n=max(24,Math.ceil(dist/.05));let ok=true
   for(let i=0;i<=n&&ok;i++){
    const s=sample(v,i/n),p=s.p
    // Boards a little prouder than the rest are stepped over, as in walking.
    ok=travelClear(p.x,p.y+STEP,p.z,1.64*s.stance-STEP,i>=n-1,near)&&skinY(p.x,p.z)<=p.y+.2
   }
   if(ok)return v
  }
  return null
 }
 function find(start=player.root.position.clone(),heading=new V(-sin(yaw),0,-cos(yaw)),limit=most()){
  const near=solids.filter(o=>abs(o.x-start.x)<o.r+3.4&&abs(o.z-start.z)<o.r+3.4)
  const e=edge(start,heading.x,heading.z,near)
  if(!e)return null
  const h=e.top-start.y;if(h>limit)return null
  const climb=h<=1.1?'low':h<=1.7?'mantle':'pull'
  const over=()=>{
   for(const extra of [.4,.55,.75]){
    const d=e.front+e.depth+extra,x=start.x+heading.x*d,z=start.z+heading.z*d
    const s=e.at(d);if(s.top>e.top-.3)continue
    const y=max(stairY(x,z,start.y),support(x,z,e.top)),v=route(start,heading,near,h,e,d,y,false,h<=1.1?'vault':climb);if(v)return v
   }
  }
  const onto=()=>{
   // The landing has to be something to stand on; the edge itself need not be.
   for(const extra of [.42,.3,.6,.95,1.3]){
    const d=e.front+extra,x=start.x+heading.x*d,z=start.z+heading.z*d
    const y=max(stairY(x,z,e.top),support(x,z,e.top+.06))
    if(abs(y-e.top)>.3)continue
    const ahead=max(stairY(x+heading.x*.3,z+heading.z*.3,e.top),support(x+heading.x*.3,z+heading.z*.3,e.top+.3))
    if(ahead-y>.21)continue // steeper than 35 degrees
    // A kerb or low rail just past the edge is cleared in the same move.
    let crest=e.top;for(let k=e.front;k<d;k+=.08)crest=max(crest,e.at(k).top)
    if(crest>e.top+.5)break
    const v=route(start,heading,near,h,crest>e.top?{...e,top:crest}:e,d,y,true,climb);if(v)return v
   }
  }
  return (e.depth<THIN?over()||onto():onto()||(h<=1.1&&e.depth<1.3?over():null))||null
 }
 // ---------- while it runs
 const gun=()=>moves[traversal?.move]
 const mayFire=()=>{const f=gun()?.fire;return !!f&&traversal.phase>f&&!traversal.back}
 // The run button carries you over low things. Set in Options.
 function auto(){
  const mode=prefs.autoMantle
  if(!mode||runWeight<.5||!keys.has('ShiftLeft')||player.vel.lengthSq()<16)return null
  const h=player.vel.clone().setY(0).normalize();if(-sin(yaw)*h.x-cos(yaw)*h.z<.8)return null
  return find(undefined,h,mode===1?1.1:most())
 }
 // For the other player's screen: how high the edge is above the feet just now.
 const ledge=()=>traversal&&!traversal.ladder&&traversal.anchor?clamp(traversal.anchor.y-player.root.position.y,-1,2.4):0
 return {find,sample,support,settle,reset,drop,stands,moves,gun,mayFire,auto,ledge,edge,set floor(y){floor=y},get floor(){return floor}}
})()
