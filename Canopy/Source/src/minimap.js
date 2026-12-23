// The minimap. It turns with you, you stand below its middle so more of it
// is what lies ahead, and it draws the place as it is built: walls with their
// doorways, cover, floors above and below, water, paths and trees.
//  land   outdoors, in 32 m squares painted a little at a time and kept
//  plan   the walled PvP maps, one drawing for each storey
//  marks  people, places and shots, drawn over it every frame
// What it says about enemies: in PvP only where a rival fired from, for two
// seconds, at the spot the shot came from. It never follows anybody. Solo and
// co-op show the same for rivals, and everyone while the field intel lasts.
const Minimap=(()=>{
 const nav=$('nav'),canvas=$('topo'),c=canvas.getContext('2d')
 // Everything is laid out on a square of S, whatever size it is on the screen.
 const S=270,EDGE=14,FEET=.63,SHOT=2
 const FLOOR=[[27,38,37],[80,94,88],[146,156,140]],VOID='#0a1412',BONE='#ece3cd'
 const work=[],slice=(job,first)=>first?work.unshift(job):work.push(job)
 const mod=(a,n)=>((a%n)+n)%n,turn=a=>Math.atan2(sin(a),cos(a))
 function sheet(w,h=w){const o=document.createElement('canvas');o.width=w;o.height=h;return o}
 // Runs the painting that is waiting, for up to `ms`.
 function labour(ms){
  const end=performance.now()+ms
  while(work.length){
   if(work[0].next().done)work.shift()
   if(performance.now()>=end)return
  }
 }

 // ---------- walls, the same way for both: what a barrier is to somebody whose
 // floor is at `base`. 2 blocks the view, 1 is cover, 0 is not in the way.
 const stands=(low,high,base)=>high-base<.42||low-base>1.45?0:high-base>1.45?2:1
 function shape(g,o,least){
  const w=max(o.w,least),d=max(o.d,least)
  for(const [i,[u,v]] of [[-w,-d],[w,-d],[w,d],[-w,d]].entries()){
   const x=o.x+u*o.c+v*o.s,z=o.z-u*o.s+v*o.c
   i?g.lineTo(x,z):g.moveTo(x,z)
  }
  g.closePath()
 }
 function drawWalls(g,list,baseOf,px){
  const tall=new Path2D(),big=new Path2D(),cover=new Path2D()
  for(const o of list){
   const base=baseOf(o);if(base===null)continue
   const k=stands(o.low,o.high,base);if(!k)continue
   shape(k===1?cover:min(o.w,o.d)>.45?big:tall,o,k===1?.12:.15)
  }
  g.lineJoin='miter'
  g.lineWidth=3/px;g.strokeStyle='#0c1715b8';g.stroke(cover);g.stroke(big);g.stroke(tall)
  g.fillStyle='#87927f';g.fill(cover)
  g.fillStyle='#222c29';g.fill(big);g.lineWidth=1.5/px;g.strokeStyle='#d9d1b8';g.stroke(big)
  g.fillStyle=BONE;g.fill(tall)
 }

 // ---------- the walled PvP maps
 const PF=6,PW=10,plans=new Map()
 function lotHere(){
  const id=basin?.pvp?Arena.room?.map:null
  if(!id||id==='ring')return null
  if(id==='sluice')return SLUICE.y===null?null:{id,x:SLUICE.x,z:SLUICE.z,hw:13,hd:20,y:SLUICE.y,floor:sluiceFloor}
  const lot=DUEL_LOTS.find(l=>l.id===id)
  return lot&&lot.y!==null&&lot.floor?lot:null
 }
 // The storeys of a map: heights with enough floor on them, at least two metres apart.
 function storeys(lot){
  if(!lot.levels)return [0]
  const tally=new Map();let n=0
  for(let w=-lot.hd+.5;w<lot.hd;w++)for(let u=-lot.hw+.5;u<lot.hw;u++){n++;for(const h of lot.levels(u,w)){const k=Math.round(h*10)/10;tally.set(k,(tally.get(k)||0)+1)}}
  const out=[]
  for(const h of [...tally].filter(([,k])=>k>n*.06).map(([h])=>h).sort((a,b)=>a-b)){
   if(out.length&&h-out.at(-1)<2)out[out.length-1]=h;else out.push(h)
  }
  return out.length?out:[0]
 }
 function planOf(lot){
  let p=plans.get(lot.id)
  if(!p){
   plans.set(lot.id,p={lot,storey:0,stamp:null,checked:-9,floors:storeys(lot).map(h=>({h,floor:null,stairs:null,walls:null,job:false}))})
  }
  return p
 }
 function* paintFloor(p,f){
  const {lot}=p,W=lot.hw*2*PF,H=lot.hd*2*PF,o=sheet(W,H),g=o.getContext('2d'),img=g.createImageData(W,H),a=img.data
  const above=new Float32Array(W).fill(NaN),climb=new Float32Array(W).fill(NaN),up=lot.levels&&sheet(W,H),ug=up&&up.getContext('2d'),steps=up&&ug.createImageData(W,H)
  for(let j=0,i=0;j<H;j++){
   let left=NaN,side=NaN
   for(let k=0;k<W;k++,i+=4){
    const h=lot.floor((k+.5)/PF-lot.hw,(j+.5)/PF-lot.hd,f.h+.05),d=h-f.h
    // Light where you can walk, darker the lower it lies, nearly black a storey down.
    let t=lot.levels?d>.7?-1:d<-1.7?.2:.92+.36*d:clamp(.98+.24*d,.4,1.6),step=0
    const drop=max(abs(h-left)||0,abs(h-above[k])||0)
    if(t>=0){
     if(drop>.3)step=.55
     else if(drop>.014&&mod(h,.34)<.15)step=-.2 // treads: stripes along the slope
     t=clamp(t+step,0,2)
     const A=FLOOR[t<1?0:1],B=FLOOR[t<1?1:2],q=t<1?t:t-1
     for(let n=0;n<3;n++)a[i+n]=mix(A[n],B[n],q)
    }else{a[i]=14;a[i+1]=24;a[i+2]=22}
    a[i+3]=255;left=above[k]=h
    // Stairs up to the next storey: a surface over this floor that slopes.
    if(!up)continue
    const v=lot.levels((k+.5)/PF-lot.hw,(j+.5)/PF-lot.hd).find(v=>v>f.h+.3&&v<f.h+2.9)??NaN,rise=max(abs(v-side)||0,abs(v-climb[k])||0)
    if(rise>.014&&rise<.3){const q=mod(v,.34)<.15?.72:1;steps.data[i]=176*q;steps.data[i+1]=180*q;steps.data[i+2]=158*q;steps.data[i+3]=255}
    side=climb[k]=v
   }
   if(j%8===7)yield
  }
  g.putImageData(img,0,0);f.floor=o
  if(up){ug.putImageData(steps,0,0);f.stairs=up}
 }
 function paintWalls(p,f){
  const {lot}=p,o=f.walls||sheet(lot.hw*2*PW,lot.hd*2*PW),g=o.getContext('2d')
  const base=q=>{
   const h=lot.floor(clamp(q.x-lot.x,-lot.hw+.05,lot.hw-.05),clamp(q.z-lot.z,-lot.hd+.05,lot.hd-.05),f.h+.05)
   return lot.levels&&(h<f.h-1.7||h>f.h+.7)?null:lot.y+h
  }
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,o.width,o.height)
  g.setTransform(PW,0,0,PW,(lot.hw-lot.x)*PW,(lot.hd-lot.z)*PW)
  drawWalls(g,compound.filter(q=>abs(q.x-lot.x)<lot.hw+3&&abs(q.z-lot.z)<lot.hd+3),base,PW)
  g.fillStyle='#87927f';g.strokeStyle='#0c1715b8';g.lineWidth=2/PW
  for(const q of solids)if(abs(q.x-lot.x)<lot.hw&&abs(q.z-lot.z)<lot.hd){
   const b=base(q);if(b===null||!stands(q.bottom??b,q.top,b))continue
   g.beginPath();g.arc(q.x,q.z,max(.14,min(q.r,2)),0,TAU);g.stroke();g.fill()
  }
  f.walls=o
 }
 // Walls get shot out and doors in them open up, so the drawing follows them.
 function wallStamp(lot){
  let n=0
  for(const o of compound)if(abs(o.x-lot.x)<lot.hw+3&&abs(o.z-lot.z)<lot.hd+3)n+=1+(o.high-o.low)*3.7+o.w*1.3+o.high*.17
  return n+solids.length*1e-3
 }
 function drawPlan(p,s,alpha,storey){
  const f=p.floors[storey],{lot}=p
  if(!f.job){f.job=true;slice(paintFloor(p,f),true)}
  c.save();c.globalAlpha=alpha;c.translate(lot.x-lot.hw,lot.z-lot.hd)
  if(f.floor)c.drawImage(f.floor,0,0,lot.hw*2,lot.hd*2)
  else{c.fillStyle='#485450';c.fillRect(0,0,lot.hw*2,lot.hd*2)}
  if(!f.walls)paintWalls(p,f)
  c.drawImage(f.walls,0,0,lot.hw*2,lot.hd*2)
  if(f.stairs)c.drawImage(f.stairs,0,0,lot.hw*2,lot.hd*2)
  c.strokeStyle=BONE;c.lineWidth=2/s;c.strokeRect(0,0,lot.hw*2,lot.hd*2)
  c.restore()
 }
 let fade=1,from=0
 function plan(p,s,dt){
  const {lot,floors}=p,feet=player.root.position.y-lot.y
  if(elapsed-p.checked>.5||elapsed<p.checked){
   p.checked=elapsed
   const n=wallStamp(lot)
   if(n!==p.stamp){p.stamp=n;for(const f of floors)if(f.walls)paintWalls(p,f)}
  }
  // Change storey half way up the stairs, with some give so it does not flicker.
  let i=p.storey
  while(i<floors.length-1&&feet>mix(floors[i].h,floors[i+1].h,.58))i++
  while(i>0&&feet<mix(floors[i-1].h,floors[i].h,.42))i--
  if(i!==p.storey){from=p.storey;p.storey=i;fade=0}
  fade=min(1,fade+dt*6)
  if(fade<1&&floors[from])drawPlan(p,s,1,from)
  drawPlan(p,s,fade,p.storey)
 }

 // ---------- outdoors
 const CH=32,PX=8,CELL=.5,N=CH/CELL,land=new Map()
 let story=false,ridge=null // the country the squares were painted for
 const wetAt=z=>z>-15
 // Under zero on a path, over zero off it, in metres from its edge.
 function pathAt(x,z){
  return clamp(min(highlandTrail(x,z)-.94,lotRoad(x,z)-1.43,z>1&&onTrail(x,z)?-.5:.5),-.5,.5)
 }
 function* paintLand(t){
  const M=N+3,h=new Float32Array(M*M),r=new Float32Array(M*M)
  for(let j=0,i=0;j<M;j++){
   for(let k=0;k<M;k++,i++){const x=t.x+(k-1)*CELL,z=t.z+(j-1)*CELL;h[i]=stairY(x,z);r[i]=pathAt(x,z)}
   if(j%3===2)yield
  }
  const Q=CH*PX,B=Q+2,o=sheet(B),g=o.getContext('2d'),img=g.createImageData(B,B),a=img.data,step=1/(PX*CELL)
  for(let j=0,i=0;j<B;j++){
   const v=1+(j-.5)*step,v0=Math.floor(v),fv=v-v0,row=v0*M
   for(let k=0;k<B;k++,i+=4){
    const u=1+(k-.5)*step,u0=Math.floor(u),fu=u-u0,n=row+u0
    const p=h[n],q=h[n+1],p2=h[n+M],q2=h[n+M+1]
    const top=p+(q-p)*fu,low=p2+(q2-p2)*fu,y=top+(low-top)*fv
    const gx=((q-p)*(1-fv)+(q2-p2)*fv)/CELL,gz=(low-top)/CELL
    let R,G,L
    const wet=y<.01&&wetAt(t.z+(j-1)/PX)
    if(wet){const deep=clamp(-y/.9);R=52-22*deep;G=112-34*deep;L=130-30*deep}
    else{
     const lift=clamp(y/9),lit=clamp(-gx*.55-gz*.75,-1,1)*19,road=r[n]*(1-fu)*(1-fv)+r[n+1]*fu*(1-fv)+r[n+M]*(1-fu)*fv+r[n+M+1]*fu*fv
     R=52+42*lift;G=69+36*lift;L=58+26*lift
     const w=clamp(.5-road*5)
     R=mix(R,154,w);G=mix(G,137,w);L=mix(L,103,w)
     // A thin line for every metre climbed, and a pale edge along the water.
     const slope=hypot(gx,gz),line=slope>.05?clamp(1.15-abs(y-Math.round(y))/slope*PX):0
     const k2=lit+(w<.5?-13*line:0)+(y<.1&&wetAt(t.z)?16:0)
     R+=k2;G+=k2;L+=k2
    }
    a[i]=R;a[i+1]=G;a[i+2]=L;a[i+3]=255
   }
   if(j%16===15)yield
  }
  g.putImageData(img,0,0);t.ground=o;dress(t)
 }
 const near=(t,x,z,pad)=>x>t.x-pad&&x<t.x+CH+pad&&z>t.z-pad&&z<t.z+CH+pad
 function wallsOf(t){
  const list=new Set()
  for(let i=Math.floor((t.x-1)/4);i<=(t.x+CH+1)/4;i++)for(let j=Math.floor((t.z-1)/4);j<=(t.z+CH+1)/4;j++)
   for(const o of wallBuckets.get(i+j*65536)||noWalls)list.add(o)
  return list
 }
 function stampOf(t){
  let n=0
  for(const o of wallsOf(t))n+=1+(o.high-o.low)*3.7+o.w*1.3+o.high*.17
  for(const o of solids)if(near(t,o.x,o.z,2)&&o.top>-100)n+=.01
  return n
 }
 // Trees, houses and walls over the painted ground. Done again when they change.
 function dress(t){
  const o=t.image||sheet(CH*PX+2),g=o.getContext('2d')
  t.stamp=stampOf(t)
  g.setTransform(1,0,0,1,0,0);g.drawImage(t.ground,0,0)
  g.setTransform(PX,0,0,PX,1-t.x*PX,1-t.z*PX)
  const v=TheatreWorld.active&&DATA.region.airfield
  if(v&&near(t,v.x,v.z,40)){g.fillStyle='#8d8166';g.fillRect(v.x-v.span/2,v.z-v.length/2,v.span,v.length);g.strokeStyle='#c9b88d';g.lineWidth=.3;g.strokeRect(v.x-v.span/2,v.z-v.length/2,v.span,v.length)}
  g.fillStyle='#1d3127b0'
  for(const q of solids)if(near(t,q.x,q.z,3)&&q.top>-100){g.beginPath();g.arc(q.x,q.z,clamp(q.r*1.5,.35,1.7),0,TAU);g.fill()}
  // Trenches, with the two plank bridges over each.
  for(const d of ditches)if(near(t,d.x,d.z,20)){
   g.lineCap='round'
   for(const [ink,w] of [['#241f17',3.1],['#80694a',2.1]]){g.beginPath();g.lineWidth=w;g.strokeStyle=ink;for(let i=-14;i<=14;i+=.5)g.lineTo(cutX(d,i),i);g.stroke()}
   g.lineCap='butt';g.fillStyle='#cdb389';for(const w of [-5.5,5.5])g.fillRect(cutX(d,w)-2.2,w-1.4,4.4,2.8)
  }
  const room='#30352f'
  for(const s of camps)if(near(t,s.x,s.z,8)){g.fillStyle=room;g.fillRect(s.x-3.9,s.z-3,7.8,7.2)}
  for(const b of remoteBuildings)if(near(t,b.x,b.z,9)){
   g.fillStyle=room
   if(!b.lodge){g.fillRect(b.x-3.86,b.z-3.04,7.72,7.23);continue}
   g.save();g.translate(b.x,b.z);g.rotate(-b.a)
   if(b.form==='round'){g.beginPath();g.arc(0,0,3.2,0,TAU);g.fill()}else g.fillRect(-b.w/2,-b.d/2,b.w,b.d+b.porch)
   g.restore()
  }
  for(const town of villages)for(const s of town.plan.sites)if(near(t,s.x,s.z,10)){
   g.save();g.translate(s.x,s.z);g.rotate(-s.a);g.fillStyle=s.type==='field'?'#6f7a44':room;g.fillRect(-s.w/2,-s.d/2,s.w,s.d)
   if(s.type==='field'){g.strokeStyle='#8f9a58';g.lineWidth=.22;for(let i=-s.d/2+.6;i<s.d/2;i+=1.1){g.beginPath();g.moveTo(-s.w/2+.3,i);g.lineTo(s.w/2-.3,i);g.stroke()}}
   g.restore()
  }
  if(near(t,templeX,7.5,8)){g.fillStyle='#cfc6ab';for(let i=0;i<16;i++)g.fillRect(templeX-1.9,3.48+i*.5,3.8,.22)}
  drawWalls(g,wallsOf(t),q=>stairY(q.x,q.z),PX)
  t.image=o
 }
 let turnOf=0
 function terrain(px,pz,s,reach){
  if(story!==TheatreWorld.active||ridge!==ridgeLand){story=TheatreWorld.active;ridge=ridgeLand;land.clear();work.length=0}
  const list=[]
  for(let i=Math.floor((px-reach)/CH);i<=(px+reach)/CH;i++)for(let j=Math.floor((pz-reach)/CH);j<=(pz+reach)/CH;j++){
   const x=i*CH,z=j*CH,d=hypot(max(x-px,0,px-x-CH),max(z-pz,0,pz-z-CH))
   if(d<reach)list.push({k:i+'/'+j,x,z,d})
  }
  list.sort((a,b)=>a.d-b.d)
  c.fillStyle='#3b4c41';c.fillRect(px-reach,pz-reach,reach*2,reach*2)
  const pad=1/PX
  for(const q of list){
   let t=land.get(q.k)
   if(!t){t={x:q.x,z:q.z,image:null};land.set(q.k,t);slice(paintLand(t))}
   t.used=now
   if(t.image)c.drawImage(t.image,q.x-pad,q.z-pad,CH+2*pad,CH+2*pad)
  }
  // One square a frame is checked for felled trees and broken walls.
  const t=land.get(list[turnOf++%list.length].k)
  if(t.image&&stampOf(t)!==t.stamp)dress(t)
  if(land.size>48){
   const [k]=[...land].filter(([,t])=>t.image).sort((a,b)=>a[1].used-b[1].used)[0]||[]
   if(k!==undefined&&land.get(k).used<now)land.delete(k)
  }
  return !land.get(list[0].k).image
 }
 function reset(){land.clear();plans.clear();work.length=0;shots.clear()}

 // ---------- marks
 const shots=new Map()
 // A rival's shot in the arena, as everybody hears it (pvp.js).
 function heard(id,p){shots.set(id,{x:p.x,y:p.y,z:p.z,at:elapsed})}
 let view=null
 function place(p){
  const dx=(p.x-view.x)*view.s,dz=(p.z-view.z)*view.s,u=view.u+dx*view.co-dz*view.si,v=view.v+dz*view.co+dx*view.si
  return [u,v]
 }
 // Where a mark goes: its own place, or the rim in its direction. `far` is true there.
 function pin(p,inset=EDGE){
  let [u,v]=place(p)
  if(u>=inset&&u<=S-inset&&v>=inset&&v<=S-inset)return [u,v,false,0]
  const a=u-view.pu,b=v-view.pv
  const k=min(a>0?(S-inset-view.pu)/a:a<0?(inset-view.pu)/a:Infinity,b>0?(S-inset-view.pv)/b:b<0?(inset-view.pv)/b:Infinity)
  return [view.pu+a*k,view.pv+b*k,true,Math.atan2(a,-b)]
 }
 function outlined(ink,width=3){c.lineJoin='round';c.strokeStyle='#081210';c.lineWidth=width;c.stroke();c.fillStyle=ink;c.fill()}
 function wedge(u,v,a,ink,r=8){
  c.save();c.translate(u,v);c.rotate(a);c.beginPath();c.moveTo(0,-r);c.lineTo(r*.82,r*.62);c.lineTo(-r*.82,r*.62);c.closePath();outlined(ink);c.restore()
 }
 function person(u,v,a,ink,r){
  c.save();c.translate(u,v);c.rotate(a);c.beginPath();c.moveTo(0,-r*1.25);c.lineTo(r*.92,r*.9);c.lineTo(0,r*.42);c.lineTo(-r*.92,r*.9);c.closePath();outlined(ink,3.4);c.restore()
 }
 // A small tick over or under a mark on another storey.
 function storeyTick(u,v,dy,ink){
  if(abs(dy)<1.7)return
  const k=dy>0?-1:1;c.beginPath();c.moveTo(u-4.5,v+k*10);c.lineTo(u,v+k*15);c.lineTo(u+4.5,v+k*10);c.closePath();outlined(ink,2.4)
 }
 function star(u,v,ink,r=9){
  c.beginPath();for(let i=0;i<10;i++){const a=i*PI/5,k=i%2?r*.45:r;c.lineTo(u+k*sin(a),v-k*cos(a))}c.closePath();outlined(ink)
 }
 function diamond(u,v,ink,r=8){c.beginPath();c.moveTo(u,v-r);c.lineTo(u+r,v);c.lineTo(u,v+r);c.lineTo(u-r,v);c.closePath();outlined(ink)}
 function badge(u,v,glyph,ink,r=8){
  c.beginPath();c.arc(u,v,r,0,TAU);c.fillStyle='#081210e6';c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke()
  c.fillStyle=ink;c.font='bold '+Math.round(r*1.3)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(glyph,u,v+.5)
 }
 // Where a shot came from: a bright dot that fades, with one ring going out.
 function shot(p,age,life,ink){
  const [u,v,far,a]=pin(p),k=clamp(1-age/life)
  c.save();c.globalAlpha=smooth(min(1,k*1.8))
  if(far)wedge(u,v,a,ink,7)
  else{
   if(age<.5){c.beginPath();c.arc(u,v,6+age*26,0,TAU);c.strokeStyle=ink;c.lineWidth=2*(1-age*2);c.stroke()}
   c.beginPath();c.arc(u,v,5.2,0,TAU);outlined(ink)
   if(p.y!==undefined)storeyTick(u,v,p.y-player.root.position.y,ink)
  }
  c.restore()
 }
 function marks(lot){
  const arena=!!basin?.pvp,me=player.root.position,[alarm,friend,route]=fieldDisplay.palette(),rot=view.rot
  if(!arena){
   drawSquadPaths(c,place,true)
   for(const item of gear)if(item.g.visible&&hypot(item.g.position.x-me.x,item.g.position.z-me.z)<13){const [u,v,far]=pin(item.g.position,8);if(!far){c.fillStyle='#081210b0';c.fillRect(u-4.5,v-4.5,9,9);c.fillStyle='#eef4e2';c.fillRect(u-3.2,v-1,6.4,2);c.fillRect(u-1,v-3.2,2,6.4)}}
   for(const o of fieldObjects.values())if(o.type==='fire'){const [u,v,far]=pin(o.position,8);if(!far){c.beginPath();c.moveTo(u,v-6);c.quadraticCurveTo(u+6,v+1,u,v+5);c.quadraticCurveTo(u-6,v+1,u,v-6);outlined('#ff9d5c',2.4)}}
   for(const {tree} of timberFX.values())if(tree.fall<1){const [u,v,far]=pin(tree.position);if(!far)badge(u,v,'!',alarm,9)}
  }else if(lot){
   const r=Match.round
   if(Match.duel()&&r?.phase==='zone'){
    const z=Match.zoneSpot(),[u,v]=place(z),ink=r.who===0||r.who===1?'#'+Arena.ink(r.who).toString(16).padStart(6,'0'):'#ffffff'
    c.beginPath();c.arc(u,v,z.r*view.s,0,TAU);c.globalAlpha=.24;c.fillStyle=ink;c.fill();c.globalAlpha=1;c.lineWidth=2+.6*sin(elapsed*6);c.strokeStyle=ink;c.stroke()
    const q=pin(z);if(q[2])wedge(q[0],q[1],q[3],ink,8)
   }
   if(lot.id==='laststop')train(lot,alarm)
  }
  for(const src of fieldMarks)for(const p of src()){
   if(arena)continue
   const [u,v,far]=pin(p,p.edge?EDGE:8)
   if(!far||p.edge)badge(u,v,p.glyph,p.ink,far?7:8)
  }
  const target=!arena&&aim(route,alarm)
  if(arena)$('mapTarget').hidden=true
  if(!arena){
   // Guards show within 16 m, as they always have, so sneaking past them stays a job.
   for(const m of Ambush.chart().sort((a,b)=>a.foe-b.foe)){
    const [u,v,far]=pin(m.p);if(far&&!(m.foe&&m.far)||m.foe&&!m.far&&!m.hot&&hypot(m.p.x-me.x,m.p.z-me.z)>16)continue
    if(m.foe){c.beginPath();c.arc(u,v,far?4:5,0,TAU);c.fillStyle=m.hot?'#b9dcff':'#2f8bff';c.strokeStyle='#f2f8ff';c.lineWidth=1.6;c.fill();c.stroke()}
    else diamond(u,v,'#a5e05c',6)
   }
   if(intel>0)for(const a of actors.slice(1))if(a.hp>0){const [u,v,far]=pin(a.root.position,8);if(!far){c.beginPath();c.arc(u,v,4.6,0,TAU);outlined(alarm)}}
   for(const p of fieldDisplay.pings.values())shot(p,2.4-(p.until-elapsed),2.4,alarm)
   if(basin?.duo){
    const a=basinPeer,[u,v,far,b]=pin(a.root.position)
    if(a.hp<=0){if(!(far&&target))badge(u,v,'+',alarm,9)}
    else far?wedge(u,v,b,friend):person(u,v,rot-a.root.rotation.y,friend,7)
   }
  }else{
   for(const p of Arena.pins()){
    const [u,v,far,b]=pin(p)
    if(far)wedge(u,v,b,friend);else{person(u,v,rot-p.yaw,friend,7);if(lot)storeyTick(u,v,p.y-me.y,friend)}
   }
   for(const [id,p] of shots){const age=elapsed-p.at;if(age<0||age>SHOT)shots.delete(id);else shot(p,age,SHOT,alarm)}
  }
 }
 // The mission, the chosen waypoint, or a teammate who is down.
 function aim(route,alarm){
  const rescue=basin?.duo&&basinPeer.hp<=0&&player.hp>0,me=player.root.position
  const site=rescue?{x:basinPeer.root.position.x,z:basinPeer.root.position.z,name:'Revive teammate'}:storyMap.current(),task=storyMap.task()
  $('mapTarget').hidden=!site
  const mark=(p,ink,mission)=>{
   const [u,v,far,a]=pin(p,EDGE+3)
   if(far){wedge(u,v,a,ink,11);return}
   if(rescue)return
   if(mission)star(u,v,ink);else diamond(u,v,ink)
  }
  if(task&&!site?.mission)mark(task,route,true)
  if(site){
   const d=hypot(site.x-me.x,site.z-me.z)
   mark(site,rescue?alarm:route,site.mission)
   setText('mapTarget',(site.mission?'★  ':'◆  ')+site.name+(d<2?'  ·  Here':'  ·  '+Math.round(d)+' m'))
  }
  return !!site
 }
 // Last Stop's train is on a clock everybody can hear and see coming.
 function train(lot,alarm){
  const t=LastStopTrain.at();if(!t||!(t.warn>0)||plans.get(lot.id)?.storey)return
  const {u,from,to}=LastStop.TRACK
  c.save();c.translate(view.u,view.v);c.rotate(view.rot);c.scale(view.s,view.s);c.translate(lot.x-view.x,lot.z-view.z)
  c.globalAlpha=t.on?.5:.2+.2*sin(elapsed*9);c.fillStyle=alarm;c.fillRect(from,-lot.hd,to-from,lot.hd*2)
  if(t.on){const a=max(-lot.hd,t.w-LastStopTrain.HALF),b=min(lot.hd,t.w+LastStopTrain.HALF);if(b>a){c.globalAlpha=1;c.fillStyle=BONE;c.fillRect(u-1.45,a,2.9,b-a)}}
  c.restore()
 }

 // ---------- the frame
 // A square with two corners cut off, like the game's other plates.
 function plate(inset){
  const a=inset,b=S-inset,k=20-inset*.6,r=5
  c.beginPath();c.moveTo(a+r,a);c.lineTo(b-k,a);c.lineTo(b,a+k);c.lineTo(b,b-r);c.quadraticCurveTo(b,b,b-r,b);c.lineTo(a+k,b);c.lineTo(a,b-k);c.lineTo(a,a+r);c.quadraticCurveTo(a,a,a+r,a);c.closePath()
 }
 const shade=(()=>{const g=c.createRadialGradient(S/2,S/2,S*.42,S/2,S/2,S*.72);g.addColorStop(0,'#06100d00');g.addColorStop(1,'#06100dcc');return g})()
 let side=0,wide=0,whole=false,range=0,last=0
 new ResizeObserver(([e])=>{side=e.contentRect.width}).observe(canvas)
 function fit(){
  const px=Math.round((side||S)*min(prefs.hudScale,1.4)*min(devicePixelRatio||1,2))
  if(canvas.width!==px)canvas.width=canvas.height=px
  return px/S
 }
 // M in the arena: the whole map in place, right way up, while you keep playing.
 function overview(on=!whole){whole=on;nav.classList.toggle('whole',on);if(on)nav.hidden=false}
 function draw(){
  const dt=clamp(now-last,0,.1),lot=lotHere(),arena=!!basin?.pvp,p=player.root.position;last=now
  if(whole&&!arena)overview(false)
  wide=clamp(wide+(whole?dt:-dt)*6)
  const o=smooth(wide),goal=prefs.mapRange*(arena?.8:1)*(keys.has('ShiftLeft')&&keys.has('KeyW')?1.12:1)
  range=range?mix(range,goal,1-Math.exp(-dt*5)):goal
  const hw=lot?lot.hw:30,hd=lot?lot.hd:30,mid=lot||{x:0,z:8}
  const s=mix(S/2/range,(S-26)/2/max(hw,hd),o),rot=turn(yaw)*(1-o),x=mix(p.x,mid.x,o),z=mix(p.z,mid.z,o)
  view={s,rot,x,z,u:S/2,v:mix(S*FEET,S/2,o),co:cos(rot),si:sin(rot),pu:0,pv:0}
  ;[view.pu,view.pv]=place(p);view.pu=clamp(view.pu,EDGE+1,S-EDGE-1);view.pv=clamp(view.pv,EDGE+1,S-EDGE-1)
  const k=fit()
  c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,S,S);c.imageSmoothingQuality='high'
  c.save();plate(2);c.fillStyle=VOID;c.fill();c.clip()
  c.save();c.translate(view.u,view.v);c.rotate(rot);c.scale(s,s);c.translate(-x,-z)
  let bare=false
  if(lot)plan(planOf(lot),s,dt)
  else{
   bare=terrain(x,z,s,S*.86/s)
   if(arena){c.beginPath();c.arc(0,8,29,0,TAU);c.strokeStyle=BONE;c.lineWidth=2.4/s;c.stroke();c.beginPath();c.rect(-300,-300,600,600);c.arc(0,8,29,0,TAU,true);c.fillStyle='#07110fa8';c.fill()}
  }
  c.restore()
  c.fillStyle=shade;c.fillRect(0,0,S,S)
  // What you are looking at.
  const half=Math.atan(Math.tan(camera.fov*PI/360)*camera.aspect),face=rot-yaw,[u,v]=place(p),far=62
  const beam=c.createRadialGradient(u,v,4,u,v,far);beam.addColorStop(0,'#fff4c866');beam.addColorStop(1,'#fff4c800')
  c.fillStyle=beam;c.beginPath();c.moveTo(u,v);c.arc(u,v,far,face-PI/2-half,face-PI/2+half);c.fill()
  marks(lot)
  person(u,v,face,'#fffbe6',8.4)
  c.restore()
  plate(2);c.strokeStyle='#050c0ad0';c.lineWidth=4;c.stroke();plate(2.6);c.strokeStyle='#e8dfc49c';c.lineWidth=1.4;c.stroke()
  const [a,b]=pin({x:p.x,z:p.z-1e4},11)
  c.beginPath();c.arc(a,b,8,0,TAU);c.fillStyle='#07110ff0';c.fill();c.fillStyle='#ffcd78';c.font='bold 12px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('N',a,b+.5)
  labour(bare||lot&&!planOf(lot).floors[planOf(lot).storey].floor?4:1.3)
 }
 const title=()=>basin?.pvp?lotHere()?.id==='sluice'?'Sluice':lotHere()?DuelMaps.get(lotHere().id).name:'Village':''
 fieldMarks.push(()=>!basin?.pvp&&TownLife.cache?[{x:TownLife.cache.x,z:TownLife.cache.z,glyph:'$',ink:'#ffd27a',name:'Cache',edge:true}]:[])
 return {draw,heard,overview,reset,title,inspect:()=>({squares:land.size,waiting:work.length,storey:plans.get(lotHere()?.id)?.storey,floors:plans.get(lotHere()?.id)?.floors.map(f=>f.h),shots:shots.size,view})}
})()
