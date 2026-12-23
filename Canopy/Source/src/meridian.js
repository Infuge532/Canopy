// 2.26: the Meridian, 36 x 52 m, for 2v2. A grand hotel of the thirties that
// the jungle has had for sixty years. Three ways through it, on two floors:
//  middle  the lobby under a broken glass roof, a stair up from each side, the
//          chandelier where it fell. The balcony runs all the way round above.
//  west    guest rooms, holes knocked from one to the next; the floor above
//          them has lost its roof. A fallen slab leads up in the middle room.
//  east    the terrace: a drained pool to drop into, and the bar beside it.
// Both ends are the same. u runs across, w from end to end; heights in metres.
const Meridian=(()=>{
 const UP=3.2
 const levels=mapLevels([
  {u0:-18.5,u1:18.5,w0:-26.5,w1:26.5,h:0,once:true,cut:(u,w)=>u>10&&u<16&&abs(w)<8},
  // the pool: deep in the middle, wide steps up at both ends
  {u0:10,u1:16,w0:-5,w1:5,h:-1.4,once:true},{u0:10,u1:16,w0:5,w1:8,ax:'w',h:-1.4,h2:0},
  // the grand stairs and the balcony round the lobby
  {u0:-2.05,u1:2.05,w0:6,w1:12,ax:'w',h:0,h2:UP},{u0:-4.5,u1:4.5,w0:12,w1:14.5,h:UP},
  {u0:4.5,u1:7.45,w0:0,w1:19.8,h:UP},{u0:-7.45,u1:-4.5,w0:0,w1:19.8,h:UP},
  // the floor over the guest rooms, and the slab that fell out of it
  {u0:-18.4,u1:-7.45,w0:0,w1:19.8,h:UP,cut:(u,w)=>u>-17&&u<-12&&abs(w)<1.9},
  {u0:-17,u1:-12.4,w0:0,w1:1.15,ax:'u',h:UP,h2:0}])
 const info={name:'The Meridian',best:'2v2',light:.23,end:24.4,blocks:[3,4],light3:[-1.9,9.6],zone:{u:0,w:0,r:2.5,h:0},stage:{u:1.9,w:-3.4,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}}
 const spawns=[[-2.2,24.2],[2.2,24.2],[-8.5,23.6],[8.5,23.6]]

 function build(t0){
  GrandKit.materials(t0.M)
  const t=GrandKit.tools(t0),{X,Y,Z,M,K,P,PB,solid,geo,sheet,wallRun,trim,dado,onWall,flight,balustrade,baluster,plant,patch,tree,vines,onFloor,heap,curve,chain,barrel,crates,rubble}=t
  const ends=[-1,1],near=(x,y,e=.2)=>abs(x-y)<e
  const bulb=(u,y,w,kind='warm',reach=9,power=1)=>{K.ball(kind==='cool'?M.bulb:M.lampWarm,[u,y,w],.05,10);K.glow(kind,u,y,w);lamps.push(new V(X+u,Y+y,Z+w));K.bulbs.push({x:X+u,y:Y+y,z:Z+w,cool:kind==='cool',reach,power})}
  const ragged=(lo,hi,k)=>s=>{const n=.5+.27*sin(s*.83+k)+.15*sin(s*2.1+k*3)+.12*sin(s*5.3+k*7);return lo+(hi-lo)*clamp(n)+.04*sin(s*19+k)}

  // ---------- floors
  sheet(M.marble,-7.2,7.2,-20,20,0);for(const s of ends)sheet(M.marble,-18,18,s>0?20:-26,s>0?26:-20,0)
  sheet(M.parquet,-18,-7.2,-20,20,0)
  sheet(M.terrazzo,7.2,10,-20,20,0);sheet(M.terrazzo,16,18,-20,20,0);for(const s of ends)sheet(M.terrazzo,10,16,s>0?8:-20,s>0?20:-8,0)
  sheet(M.mosaic,10,16,-5,5,-1.4);for(const s of ends){flight({a:[13,s*5],b:[13,s*8],h0:-1.4,h1:0,wide:6,mat:M.mosaic,rise:.2,base:-1.7,kind:'stone'})}
  for(const k of [10,16]){geo(t.lay(new T.PlaneGeometry(16,1.5).rotateY(k<12?PI/2:-PI/2),k,-.7,0),M.mosaic,k,-.7,0);solid(k<12?9.8:16.2,-.72,0,.4,1.44,16.2)}
  for(const s of ends)solid(13,-.75,s*8.2,6.4,1.42,.3)
  // Coping round the pool, a few stones gone.
  for(const k of [9.82,16.18])for(let i=0;i<16;i++)if((i*7+k|0)%9)K.bev(M.marblePale,k+.02*sin(i*3),.02,-7.5+i,.44,.09,.97,.01*sin(i*5),.03)
  for(const s of ends)for(let i=0;i<6;i++)K.bev(M.marblePale,10.5+i,.02,s*8.2,.97,.09,.44,.01*sin(i*5),.03)

  // ---------- the lobby's long walls, in two storeys
  const LW=20,doorsW=[3,12,28,37].map((s,i)=>({s,w:i%3?1.7:1.25,h:i%3?2.55:2.3,kind:'door'}))
  const west0=wallRun({blast:{color:0x8f8573},a:[-7.2,-LW],b:[-7.2,LW],y1:UP-.1,t:.36,front:M.paperWall,back:M.plaster,holes:doorsW})
  const west1=wallRun({blast:{color:0x8f8573},a:[-7.2,-LW],b:[-7.2,LW],y0:UP-.1,y1:8,t:.36,front:M.rosy,back:M.plaster,holes:[{s:5,w:1.5,h:2.2,y:1.05,kind:'arch'},{s:10.3,w:1.5,h:2.2,y:1.05,kind:'arch'},{s:14.8,w:2.3,h:2.7,kind:'break'},{s:25.2,w:2.3,h:2.7,kind:'break'},{s:29.7,w:1.5,h:2.2,y:1.05,kind:'arch'},{s:35,w:1.5,h:2.2,y:1.05,kind:'arch'}].map(h=>h.y?h:{...h})})
  const east0=wallRun({blast:{color:0x8f8573},a:[7.2,-LW],b:[7.2,LW],y1:UP-.1,t:.36,front:M.plaster,back:M.rosy,holes:[9,16,24,31].map((s,i)=>({s,w:i%3?2.1:1.6,h:i%3?2.8:2.5,kind:'arch'}))})
  const east1=wallRun({blast:{color:0x8f8573},a:[7.2,-LW],b:[7.2,LW],y0:UP-.1,y1:8,t:.36,front:M.plaster,back:M.rosy,holes:[{s:4.4,w:1.5,h:2.3,y:.95,kind:'arch'},{s:8.6,w:1.5,h:2.3,y:.95,kind:'arch'},{s:13,w:2,h:2.6,kind:'break'},{s:17.4,w:1.6,h:2.4,y:.95,kind:'arch'},{s:22.6,w:1.6,h:2.4,y:.95,kind:'arch'},{s:27,w:2,h:2.6,kind:'break'},{s:31.4,w:1.5,h:2.3,y:.95,kind:'arch'},{s:35.6,w:1.5,h:2.3,y:.95,kind:'arch'}]})
  // Panelling, skirting and cornices.
  for(const [run,side] of [[west0,-1],[east0,1]])dado(run,side)
  for(const [run,side] of [[west1,-1],[east1,1]]){trim(run,M.ebony,UP+.09,.18,.05,side,{y0:UP-.1});trim(run,M.marblePale,6.6,.1,.07,side,{y0:UP-.1});trim(run,M.marblePale,7.7,.26,.16,side,{y0:UP-.1,r:.05})}
  trim(east1,M.marblePale,7.9,.34,.3,-1,{y0:0,r:.05});trim(east1,M.marblePale,UP+.02,.18,.14,-1,{lo:UP+.2,hi:UP+.25,y0:UP-.1,r:.04})
  // Frames in the arches: posts, a transom, a fan of bars, some glass left.
  const archFrame=(run,s,y,wd,h,mat,{panes=.4,door=false}={})=>{const [u,w]=run.at(s),c=cos(run.ang),q=-sin(run.ang),R=wd/2,sp=y+h-R,at=(x,yy)=>[u+c*x,yy,w+q*x]
   for(const k of [-1,1])K.bar(at(k*(R-.04),y),at(k*(R-.04),sp),.035,mat,6);const arc=[];for(let i=0;i<=12;i++)arc.push(at(-cos(i*PI/12)*(R-.04),sp+sin(i*PI/12)*(R-.04)));curve(arc,.035,mat,14,6)
   K.bar(at(-R,sp),at(R,sp),.03,mat,6);for(let i=1;i<6;i++){const a=i*PI/6;K.bar(at(-cos(a)*R*.28,sp+sin(a)*R*.28),at(-cos(a)*(R-.05),sp+sin(a)*(R-.05)),.012,mat,4)}
   if(!door){K.bar(at(0,y),at(0,sp),.022,mat,5);const n=Math.max(1,Math.round((sp-y)/.45));for(let i=1;i<n;i++)K.bar(at(-R,y+(sp-y)*i/n),at(R,y+(sp-y)*i/n),.013,mat,4)
    for(let i=0;i<n;i++)for(const k of [-1,1])if(rnd()<panes)K.wall(rnd()<.6?M.dirtyPane:M.pane,...at(k*R/2,y+(sp-y)*(i+.5)/n),R*.94,(sp-y)/n*.94,run.ang)}}
  for(const h of east1.holes)if(h.kind==='arch')archFrame(east1,h.s,UP-.1+h.y,h.w,h.h,M.verdigris)
  for(const h of west1.holes)if(h.kind==='arch')archFrame(west1,h.s,UP-.1+h.y,h.w,h.h,M.verdigris)
  for(const h of east0.holes){archFrame(east0,h.s,0,h.w,h.h,M.verdigris,{door:true})
   // French doors, one leaf still hung and standing open against the wall.
   const [u,w]=east0.at(h.s),R=h.w/2,k=h.s>20?1:-1,dh=h.h-R;for(const [e,a] of [[k,1.25],[-k,1.5]]){if(e<0&&h.w<2)continue;const W=R-.08,cu=u+.1+sin(a)*W/2,cw=w+e*(R-.05)+e*cos(a)*W/2*.6;const o=(x,y,ww,hh)=>K.dbev(M.verdigris,cu+x*sin(a),y,cw+x*cos(a)*e*.6,.045,hh,ww,Math.atan2(sin(a),cos(a)*e*.6),.008)
     o(-W/2+.04,dh/2,.08,dh-.06);o(W/2-.04,dh/2,.08,dh-.06);for(const y of [.1,.7,dh-.09])o(0,y,W,.13);o(0,.4,W-.1,.5);if(rnd()<.7)K.wall(M.dirtyPane,cu,.7+(dh-.8)/2,cw,W-.12,dh-.95,Math.atan2(sin(a),cos(a)*e*.6)+PI/2)}}
  for(const h of west0.holes){const [u,w]=west0.at(h.s);for(const side of [-1,1]){for(const k of [-1,1])K.bev(M.ebony,u+side*.2,h.h/2,w+k*(h.w/2+.05),.05,h.h,.13,0,.012);K.bev(M.ebony,u+side*.2,h.h+.07,w,.05,.16,h.w+.36,0,.02)}}

  // ---------- end walls and the halls people come in by
  for(const s of ends){
   const flip=s<0,aa=[-18,s*20],bb=[18,s*20],inside=flip?'front':'back',R0={blast:{color:0x8f8573},a:aa,b:bb,y1:UP-.1,t:.36,front:M.plaster,back:M.plaster,holes:[{s:4,w:1.45,h:2.4,kind:'door'},{s:18,w:2.8,h:2.85,kind:'arch'},{s:31,w:1.9,h:2.7,kind:'arch'}]}
   void inside
   const low=wallRun(R0);for(const side of [-1,1]){if(side===s)dado(low,side);else trim(low,M.ebony,.08,.16,.055,side)}
   archFrame(low,18,0,2.8,2.85,M.brassOld,{door:true});archFrame(low,31,0,1.9,2.7,M.verdigris,{door:true})
   // Over the lobby: a tall window. Over the rooms: what is left of the wall.
   const high=wallRun({a:[-7.2,s*20],b:[7.2,s*20],y0:UP-.1,y1:8,t:.36,front:M.plaster,back:M.plaster,holes:[{s:3.2,w:1.6,h:3,y:.9,kind:'arch'},{s:7.2,w:2.6,h:3.7,y:.7,kind:'arch'},{s:11.2,w:1.6,h:3,y:.9,kind:'arch'}]})
   for(const h of high.holes)archFrame(high,h.s,UP-.1+h.y,h.w,h.h,M.verdigris,{panes:.55});trim(high,M.marblePale,7.7,.26,.16,-s,{y0:UP-.1,r:.05})
   wallRun({a:[-18,s*20],b:[-7.2,s*20],y0:UP-.1,y1:5.6,t:.36,front:s>0?M.plaster:M.rosy,back:s>0?M.rosy:M.plaster,top:ragged(3.75,5.4,s+2)})
   wallRun({a:[7.2,s*20],b:[18,s*20],y0:UP-.1,y1:4.3,t:.36,front:s>0?M.plaster:M.rosy,back:s>0?M.rosy:M.plaster});K.bev(M.marblePale,12.7,4.34,s*20,10.8,.12,.5,0,.03)
   // The gable under the glass: a half moon with a window in it.
   {const sh=new T.Shape();sh.moveTo(-7.2,0);for(let i=0;i<=20;i++){const a=PI-i*PI/20;sh.lineTo(7.2*cos(a),2.45*sin(a))}const ho=new T.Path();ho.moveTo(-5.2,.35);for(let i=0;i<=16;i++){const a=PI-i*PI/16;ho.lineTo(5.2*cos(a),.35+1.55*sin(a))}sh.holes.push(ho);const g=new T.ExtrudeGeometry(sh,{depth:.3,bevelEnabled:false});g.translate(0,0,-.15);geo(t.lay(g,0,8,s*20),M.plaster,0,8,s*20)
    for(let i=1;i<9;i++){const a=i*PI/9;K.bar([-cos(a)*1,8.35+sin(a)*.4,s*20],[-cos(a)*5.2,8.35+sin(a)*1.55,s*20],.03,M.verdigris,5)}}

   // The entrance hall: tall windows boarded over, a coffered ceiling, benches.
   const out=wallRun({a:[-18,s*26.15],b:[18,s*26.15],y1:4,t:.3,front:M.plaster,back:M.plaster,holes:[3,8.2,13.4,22.6,27.8,33].map(x=>({s:x,w:1.9,h:2.55,y:.75,kind:'arch'}))});dado(out,-s,.72);trim(out,M.marblePale,3.75,.24,.14,-s,{r:.05})
   out.holes.forEach((h,i)=>{archFrame(out,h.s,.75,h.w,h.h,M.ebony,{panes:.7});solid(out.at(h.s)[0],2,s*26.2,2,2.6,.1);if(i%3!==1)for(let j=0;j<4+i%3;j++){const [u,w]=onWall(out,h.s,-s,.03);K.dbev(M.timber,u+.05*sin(j*3+i),1+j*.44,w,2.3-.2*(j%2),.17,.03,(s>0?PI:0),.006,.06*sin(j*2.7+i*5))}
    vines(out.at(h.s)[0]+.4*sin(i*3),3.7,s*25.9,1.1+.7*(i%3),.8,s>0?PI:0)})
   for(const k of ends){const side=wallRun({a:[k*18.15,s>0?20:-26],b:[k*18.15,s>0?26:-20],y1:4,t:.3,front:M.plaster,back:M.plaster});dado(side,k,.72)}
   sheet(M.plaster,-18,18,s>0?20:-26,s>0?26:-20,3.98,{down:true});P(M.concrete,0,4.1,s*23.1,36.6,.22,6.4,false);solid(0,4.1,s*23.1,36.6,.24,6.4)
   for(let u=-15;u<=15;u+=6)K.bev(M.plaster,u,3.86,s*23.1,.34,.26,5.9,0,.04);for(const w of [21.6,24.6])K.bev(M.plaster,0,3.88,s*w,35.8,.22,.28,0,.04)
   // The hotel's name over the way in, in brass letters that have mostly held on.
   for(const [u,a] of [[0,s>0?0:PI]]){const g=t.block(u,s*20);void g;K.wall(M.pictures,u,0,0,.001,.001,a)}
   for(const k of ends){K.fixture(k*3.1,2.25,s*20.2,s>0?0:PI,'warm',.8);K.fixture(k*11,2.35,s*25.98,s>0?PI:0,'warm',.8)}
   // Benches, a fallen planter, luggage nobody came back for.
   for(const k of ends){const u=k*5.6;K.bev(M.teak,u,.42,s*21.1,1.9,.08,.5,0,.02);for(const e of ends)K.bev(M.teak,u+e*.82,.2,s*21.1,.09,.4,.46,0,.015);K.bev(M.velvet,u,.49,s*21.1,1.8,.09,.44,0,.04);solid(u,.27,s*21.1,1.9,.54,.5,0,'wood')}
   for(const [u,w] of [[-12.6,24.9],[12.6,24.9]]){pot(u,s*w,.42,.62);patch(u,s*w,.6,5,.22,[['fern_02',2],['calathea_orbifolia_01',3]],1.5)}
   crates(-9.4,s*24.7,3,.2*s);crates(14.8,s*21.7,3,-.2*s)
   luggage(6.6,s*24.8,.4*s);luggage(-15.9,s*22,-.5*s)
   K.floor(M.runner,0,s*23,2.3,5.8,0,.014);K.floor(M.dust,-6,s*23,5,5,1);K.floor(M.dust,8,s*22.6,6,5,2);K.floor(M.drift,3.4,s*25,2.6,1.6,.4,.016);K.floor(M.drift,-10,s*25.1,3,1.5,2.2,.016);K.floor(M.puddle,-4.2,s*22.6,2.4,1.9,.7,.016)
  }

  // ---------- outer walls: rooms to the west, garden wall to the east
  const outW=wallRun({a:[-18.15,-20],b:[-18.15,20],y1:UP-.1,t:.34,front:M.rosy,back:M.paperWall,holes:[2,7,13.3,20,26.7,33,38].map((s,i)=>({s,w:i%2?1.6:1.2,h:1.75,y:.8,kind:i===3?'break':'door'}))})
  outW.holes.forEach((h,i)=>{const [u,w]=outW.at(h.s);solid(u-.1,1.7,w,.1,1.8,h.w)
   for(const k of ends)K.bev(M.ebony,u+.19,.8+h.h/2,w+k*(h.w/2+.04),.05,h.h+.1,.1,0,.01);K.bev(M.ebony,u+.2,.78,w,.14,.06,h.w+.3,0,.015);if(i===3)return
   for(const k of ends){const a=.35+.5*((i*3+k+1)%3)/3,W=h.w/2;const cu=u+.2+sin(a)*W/2,cw=w+k*(h.w/2)+k*cos(a)*W/2*.2,ry=k*a*.9,bx=(y,hh,x,ww,rr=0)=>{const o=K.dbev(M.verdigris,cu+x*sin(ry),y,cw+x*cos(ry),.03,hh,ww,ry,.004);o.rotation.z=rr};for(const x of ends)bx(.8+h.h/2,h.h-.06,x*(W/2-.05),.06);for(const y of [.86,.8+h.h/2,.74+h.h])bx(y,.07,0,W-.1);for(let j=0;j<20;j++)if((j*7+i*3)%11)bx(.92+j*(h.h-.2)/20,.055,0,W-.12,.6)}
   vines(u+.24,2.75,w+.3*sin(i*3),1.2+.5*(i%3),.9,PI/2)})
  trim(outW,M.ebony,.08,.16,.055,-1)
  wallRun({a:[-18.15,-20],b:[-18.15,20],y0:UP-.1,y1:5.8,t:.34,front:M.rosy,back:M.rosy,top:s=>ragged(3.7,5.5,1)(20-abs(s-20))})
  const outE=wallRun({a:[18.15,-20],b:[18.15,20],y1:3.7,t:.3,front:M.rosy,back:M.rosy});for(let i=0;i<8;i++)K.bev(M.marblePale,18.15,3.76,-17.5+i*5,.5,.14,4.98,0,.04)
  for(let i=0;i<9;i++)K.bev(M.rosy,18,1.85,-20+i*5,.34,3.7,.46,0,.03);trim(outE,M.marblePale,.2,.4,.06,1,{r:.02})

  // ---------- the guest rooms
  const CW=10.3,room=wallRun({a:[-CW,-20],b:[-CW,20],y1:UP-.1,t:.2,soft:{low:1,keep:(s,y)=>y<1||y>1.8&&y<2.7&&(abs(s-5.2)<.35||abs(s-34.8)<.35)},front:M.paperWall,back:M.paperWall,plain:M.ebony,holes:[2,7,13.4,17.3,22.7,26.6,33,38].map((s,i)=>({s,w:1.2,h:2.2,kind:i===2||i===5?'break':'door'}))})
  for(const side of ends)dado(room,side)
  for(const h of room.holes)if(h.kind==='door'){const [u,w]=room.at(h.s);for(const side of ends){for(const k of ends)K.bev(M.ebony,u+side*.115,h.h/2,w+k*(h.w/2+.045),.04,h.h,.11,0,.01);K.bev(M.ebony,u+side*.115,h.h+.06,w,.04,.13,h.w+.3,0,.015)}
   // The door itself, pushed back into the room.
   const e=w>0?1:-1,a=.25+.2*abs(sin(w));Smash.soft('door',()=>{K.bev(M.teak,u-.14-.5*cos(a),1.08,w+e*(.6-.5*sin(a)*.3)+e*.02,1.02,2.12,.045,e*a*.35,.01);K.ball(M.brassOld,[u-1,1.02,w+e*.5],.035,8)})}
  for(const s of ends)for(const [w,u] of [[3.6,-15.6],[9.8,-12.4],[16,-15.6]]){const run=wallRun({a:[-18,s*w],b:[-CW,s*w],y1:UP-.1,t:.2,soft:{},front:M.paperWall,back:M.paperWall,holes:[{s:u+18,w:1.75,h:2.25,kind:'break'}]});for(const side of ends){trim(run,M.ebony,.08,.16,.05,side)}
   heapSmall(u+.9,s*(w-.6),.7);heapSmall(u-.8,s*(w+.55),.55)
   // Laths left sticking out of the hole.
   for(let i=0;i<7;i++){const x=u-.86+(i%2)*1.72+.03*sin(i*5),y=.5+i*.24;K.bar([x,y,s*w-.06],[x+(i%2?-1:1)*(.1+.16*abs(sin(i*3))),y+.03*sin(i),s*w+.05*sin(i*7)],.012,M.timber,4)}}
  // Ceilings and the floor above, open over the middle room.
  const deck=(u0,u1,w0,w1,top,under)=>{sheet(top,u0,u1,w0,w1,UP);sheet(under,u0,u1,w0,w1,UP-.24,{down:true});solid((u0+u1)/2,UP-.12,(w0+w1)/2,u1-u0,.24,w1-w0)}
  for(const s of ends)deck(-18,-7.4,s>0?1.9:-20,s>0?20:-1.9,M.mud,M.plaster)
  deck(-18,-17,-1.9,1.9,M.mud,M.plaster);deck(-12,-7.4,-1.9,1.9,M.mud,M.plaster)
  // The torn edge of the hole: slab ends, bent bars.
  for(let i=0;i<26;i++){const p=i/26*(2*5+2*3.8),e=p<5?[-17+p,-1.9,0]:p<8.8?[-12,-1.9+(p-5),1]:p<13.8?[-12-(p-8.8),1.9,2]:[-17,1.9-(p-13.8),3];if(e[2]===3)continue;const o=K.bev(M.concrete,e[0]+.09*sin(i*5),UP-.12,e[1]+.09*cos(i*3),.8,.25-.03*(i%2),.34,e[2]%2?PI/2:0,.05,.04*sin(i*7));void o
   const d=[[0,1],[-1,0],[0,-1]][e[2]];K.bar([e[0],UP-.13,e[1]],[e[0]+d[0]*(.3+.2*sin(i*4)),UP-.18-.14*abs(sin(i*2)),e[1]+d[1]*(.3+.2*sin(i*4))],.009,M.metal,4)}
  // The slab that came down, now the way up.
  {const L=hypot(4.6,UP),a=Math.atan2(UP,4.6),o=K.bev(M.quay,-14.7,UP/2-.14,0,L+.15,.26,2.34,0,.05,-a);void o;for(let i=0;i<9;i++){const x=-12.7-i*.5,h=(x+12.4)/-4.6*UP;solid(x,(h-.16)/2,0,.5,Math.max(.06,h-.16),2.3)}
   for(let i=0;i<7;i++){const x=-13-i*.6,h=(x+12.4)/-4.6*UP;for(const k of ends){const s2=.2+.1*sin(i*3+k);const b=K.bev(i%2?M.concrete:M.brick,x,h*.42,k*(1.05+.08*sin(i)),.6,h*.82,.3,.1*sin(i*4),.05);void b;void s2}}
   heapSmall(-13.2,1.5,.6);heapSmall(-13.4,-1.5,.6);K.wall(M.runner,0,0,0,.001,.001)
   for(let i=0;i<8;i++){const k=i%2?1:-1,x=-12.9-i*.5,h=(x+12.4)/-4.6*UP;K.bar([x,h-.1,k*1.1],[x+.1,h+.1+.16*abs(sin(i*3)),k*(1.3+.1*sin(i))],.009,M.metal,4)}}
  // The corridor: caved in at the middle, a runner down the rest.
  heap(-8.8,0,0,1.55,1.7,2.95,[M.concrete,M.brick,M.plaster],{n:150,slabs:6});solid(-8.8,1.4,0,2.9,2.8,2.1)
  for(const s of ends){for(let w=2.6;w<19;w+=2.9)K.floor(M.runner,-8.75,s*(w+1.45),1.35,2.9,0,.012);K.fixture(-7.4,2.2,s*5.2,-PI/2,'warm',.7);K.fixture(-10.18,2.2,s*14.8,PI/2,'warm',.7)
   for(const [w,i] of [[3.9,0],[10.6,1],[14.6,2]]){const [u,ww,a]=onWall(west0,20+s*w,1);picture(u,1.62,ww,a,i+(s>0?1:0),.62,.62,.05*sin(i*4+s))}}

  // Bedrooms: the same solid pieces at both ends, dressed a little differently.
  for(const s of ends){
   bed(-16.6,s*7.6,s,0);wardrobe(-11.2,s*9.2,0,s);chair(-13.6,s*4.6,.5*s,M.velvetGreen)
   bed(-12.6,s*14.6,s,1);wardrobe(-17.55,s*11.4,PI/2,s);K.bev(M.teak,-16.8,.4,s*14.9,.9,.8,.5,.1,.02);solid(-16.8,.4,s*14.9,.9,.8,.5,.1,'wood')
   bath(-11.6,s*17.2,s);chair(-17.2,s*18.6,-.7*s,M.velvet)
   bulb(-16.8,1,s*14.9,'warm',7,.8);bulb(-14.4,2.5,s*6.8,'warm',7,.7);K.bar([-14.4,2.95,s*6.8],[-14.4,2.55,s*6.8],.006,M.cable,4)
   for(const [u,w,z] of [[-14,7,3.4],[-13.4,13.4,3.6],[-14,18,3],[-15.4,2.6,3]]){K.floor(M.dust,u,s*w,z,z,u);K.floor(M.drift,u+1.4,s*(w+.6),1.6,1.3,w,.015)}
   K.floor(M.puddle,-15.6,s*5.6,2.2,1.8,1,.016);K.floor(M.puddle,-8.9,s*11.6,1.7,2.2,.4,.016);K.floor(M.damp,-14,s*12.4,3,3,1,.013)
   for(const [w,x,y,z] of [[6.6,-18+.19,2,2.4],[13,-18+.19,1.9,2.6]]){K.wall(M.damp,x,y,s*w+1.6,z,z*.9,PI/2)}
   for(const [ww,sz,yy] of [[4.6,1.5,1.9],[12,1.8,2],[16.6,1.4,1.7]]){const [u,w,a]=onWall(west0,20+s*ww,1);K.wall(ww>12?M.peelDamp:M.peelBrick,u,yy,w,sz,sz,a)}
   // Something green in every room where the light gets to.
   patch(-17.3,s*5,0,5,.5,[['fern_02',4],['grass_medium_01',6]],1);patch(-17.2,s*12.8,0,4,.4,[['fern_02',4]],1);patch(-13,s*2.8,0,6,.8,[['fern_02',4],['calathea_orbifolia_01',4],['grass_medium_01',6]],1)
   for(const w of [6,8.6,12,15])vines(-11.6-2*abs(sin(w)),2.94,s*w,.7+.5*abs(sin(w*3)),.6,w,2)
  }
  rootsDown(-16.9,-1.7);rootsDown(-12.1,1.6)

  // ---------- the floor with no roof: broken partitions for cover, all green
  for(const s of ends){
   for(const [w,lo,hi] of [[3.6,.7,1.5],[9.8,.9,2.1],[16,.8,1.9]])wallRun({blast:{color:0x8f8573},a:[-18,s*w],b:[-13.6,s*w],y0:UP,y1:UP+hi,t:.2,front:M.paperWall,back:M.paperWall,top:ragged(UP+lo*.6,UP+hi,w+s)})
   wallRun({blast:{color:0x8f8573},a:[-CW,s*5.6],b:[-CW,s*11.4],y0:UP,y1:UP+1.6,t:.2,front:M.paperWall,back:M.paperWall,top:x=>ragged(UP+.8,UP+1.6,3)(s>0?x:x)})
   onFloor(UP+.1,()=>{K.floor(M.litter,-14,s*7,7,6,.2,.014);K.floor(M.litter,-12,s*14.6,8,5,1.9,.014);K.floor(M.puddle,-13.4,s*12.2,3,2.3,.4,.017);K.floor(M.puddle,-9.2,s*4.2,2,1.7,1.4,.017)
    for(const [u,w,z] of [[-16.6,5.6,2.6],[-11.4,8.2,2.4],[-16.4,17.8,2.8],[-9,17.6,2.4],[-15.8,11.8,2]]){K.floor(M.moss,u,s*w,z,z*.8,u*w,.02);K.floor(M.moss,u+.7,s*w+.5,z*.7,z*.6,w,.023)}})
   patch(-16.9,s*5,UP,12,1.1,[['fern_02',4],['grass_medium_01',6],['anthurium_botany_01',4]],1.3);patch(-17,s*17.6,UP,14,1.2,[['fern_02',4],['calathea_orbifolia_01',5],['grass_medium_01',6]],1.4);patch(-11.2,s*18.4,UP,9,1,[['fern_02',4],['anthurium_botany_01',4]],1.2);patch(-11.6,s*8.6,UP,8,.7,[['fern_02',4],['grass_medium_01',6]],1)
   for(const [u,w,n,sp] of [[-15.4,7.4,22,1.6],[-12.4,14.6,24,1.9],[-9.2,9.4,16,1.1],[-14.4,18.2,18,1.4],[-9,3.2,12,.9],[-16.8,13,14,1]])patch(u,s*w,UP,n,sp,[['grass_medium_01',6],['grass_medium_01',6],['fern_02',4],['anthurium_botany_01',4]],1.25)
   plant('shrub_02',2,-9,UP-.05,s*17.4,1.2,s*2);plant('shrub_02',3,-13.2,UP-.05,s*16.9,1,1);plant('shrub_02',0,-17.3,UP-.05,s*11,1.1,s);plant('shrub_02',1,-17.2,UP-.02,s*14.6,1.2,2)
   heapSmall(-14.2,s*10.6,.9,UP);heapSmall(-12.4,s*4.4,.7,UP);crates3(-9.2,s*13.4,UP)
   tree(3,-16.8,UP-.12,s*8.2,1.5,s*1.3);solid(-16.8,UP+1,s*8.2,.4,2,.4,0,'wood')
  }

  // ---------- the lobby
  // Balcony and the bridges at the stair heads.
  const gallery=(u0,u1,w0,w1)=>{sheet(M.marble,u0,u1,w0,w1,UP);sheet(M.plaster,u0,u1,w0,w1,UP-.3,{down:true});solid((u0+u1)/2,UP-.15,(w0+w1)/2,u1-u0,.3,w1-w0)}
  gallery(-7.05,-4.5,-19.85,19.85);gallery(4.5,7.05,-19.85,19.85);for(const s of ends)gallery(-4.5,4.5,s>0?12:-14.5,s>0?14.5:-12)
  const edge=(u0,w0,u1,w1)=>{const len=hypot(u1-u0,w1-w0),along=abs(w1-w0)>abs(u1-u0);K.bev(M.marblePale,(u0+u1)/2,UP-.17,(w0+w1)/2,along?.12:len,.36,along?len:.12,0,.03);K.bev(M.brassOld,(u0+u1)/2,UP-.29,(w0+w1)/2,along?.15:len,.03,along?len:.15,0,.008);K.bev(M.brassOld,(u0+u1)/2,UP-.05,(w0+w1)/2,along?.15:len,.03,along?len:.15,0,.008)}
  for(const k of ends){for(let i=0;i<6;i++)edge(k*4.5,-12+i*4,k*4.5,-8+i*4);for(const s of ends){edge(k*4.5,s*14.5,k*4.5,s*19.8);edge(k*2.05,s*12,k*4.5,s*12)}}
  const slopeTurned=new T.LatheGeometry([[.055,0],[.055,.05],[.035,.07],[.03,.12],[.062,.26],[.066,.33],[.04,.5],[.028,.58],[.045,.62],[.05,.68],[.05,.8]].map(p=>new T.Vector2(...p)),10)
  for(const s of ends){edge(-4.5,s*14.5,4.5,s*14.5)
   for(const k of ends){
    balustrade([k*4.5,s*1.2],[k*4.5,s*4.6],UP);balustrade([k*4.5,s*6.9],[k*4.5,s*11.95],UP);balustrade([k*4.5,s*14.55],[k*4.5,s*19.6],UP);balustrade([k*2.2,s*12.05],[k*4.35,s*12.05],UP,{post:false})
    // Where the rail went over: stumps, and the piece of it down below.
    for(let i=0;i<4;i++)K.bev(M.marblePale,k*4.5+.03*sin(i*5),UP+.06+.03*(i%2),s*(4.95+i*.5),.13,.12+.1*(i%3)*.5,.13,i,.03)
    const o=K.bev(M.marblePale,k*3.5,.16,s*5.4,.26,.13,1.7,.5*k*s,.04);void o;K.bev(M.marblePale,k*3.1,.1,s*4.4,.22,.2,.5,1.1*k,.05)}
   balustrade([-4.35,s*14.5],[4.35,s*14.5],UP,{post:false})
   // The grand stair, with its runner and sloping rails.
   flight({a:[0,s*6],b:[0,s*12],h0:0,h1:UP,wide:4,mat:M.marblePale,runner:M.runner})
   for(const k of ends){const u=k*2.02,parts=8,each=3,L=hypot(6,UP)/parts,a=Math.atan2(UP,6)
    // Eight sections, each of which can be shot out on its own.
    for(let i=0;i<parts;i++)Smash.soft('rail',()=>{const v=(i+.5)/parts
     for(let j=0;j<each;j++){const q=(i+(j+.5)/each)/parts;baluster(slopeTurned,u,q*UP+.02,s*(6+6*q),1,j*.7)}
     for(const [dy,hh,ww] of [[.92,.12,.26],[.06,.14,.28]]){const o=K.bev(M.marblePale,u,v*UP+dy,s*(6+6*v),ww,hh,L,0,.035);o.rotation.set(-s*a,0,0,'YXZ')}
     solid(u,v*UP+.3,s*(6+6*v),.18,1.2,.76)},'stone')
    K.bev(M.marblePale,u,.62,s*5.86,.42,1.24,.42,0,.04);K.bev(M.marblePale,u,1.28,s*5.86,.52,.1,.52,0,.03);solid(u,.62,s*5.86,.42,1.24,.42);lampLady(u,1.33,s*5.86,k)
    K.bev(M.marblePale,u,UP+.56,s*12.02,.32,1.12,.32,0,.03);solid(u,UP+.56,s*12.02,.32,1.12,.32)}
   // The stair's back: panelling, the lift that never came back up.
   PB(M.marblePale,0,(UP-.3)/2,s*12.1,4.1,UP-.3,.16,true,0,0,.02);const fz=(x,y,ww,hh,d,m,roll=0,r2=.006)=>K.dbev(m,x,y,s*(12.18+d/2),ww,hh,d,0,r2,roll)
   for(const k of ends){fz(k*1.62,1.45,.62,2.7,.05,M.teak,0,.015);for(let i=0;i<4;i++)fz(k*(1.42+i*.13),1.45,.03,2.5,.075,M.brassOld);fz(k*1.02,1.2,.14,2.4,.1,M.brassOld,0,.02);fz(k*.47,1.15,.9,2.26,.04,M.verdigris);for(let i=0;i<7;i++)fz(k*(.06+.3+.13*i*.72),.62+.0*i,.018,1.1,.055,M.brassOld);for(let i=0;i<6;i++){const a2=.18+i*.23;fz(k*(.05+.36*sin(a2)),1.2+.5*cos(a2),.02,.92,.055,M.brassOld,-k*a2)}fz(k*.92,1.2,.025,2.2,.06,M.brassOld)}
   fz(0,2.44,2.3,.14,.12,M.brassOld,0,.02);{const g=new T.CircleGeometry(.4,28,0,PI);K.dec(g,M.enamel,0,2.51,s*12.24,s>0?0:PI);const rg=new T.TorusGeometry(.4,.025,6,28,PI);K.dec(rg,M.brassOld,0,2.51,s*12.24);for(let i=0;i<7;i++){const a2=PI*(i+.5)/7;fz(.32*cos(a2),2.51+.32*sin(a2),.02,.07,.075,M.soot,a2-PI/2)}fz(.1,2.64,.022,.3,.085,M.soot,-.7)}
   for(const k of ends){K.dec(new T.CylinderGeometry(.09,.05,.3,12),M.enamel,k*1.18,1.95,s*12.3);bulb(k*1.18,2.12,s*12.36,'warm',7,.7)}
  }
  // Columns: fluted, brass at foot and head, from the floor through to the roof.
  const shaft=(u,w,y0,y1,broken=0,mat=M.marblePale)=>{const h=(broken||y1-y0),g=new T.CylinderGeometry(.235,.26,h-.3,32,broken?6:1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),k=hypot(x,z)<.05?1:1-.06*max(0,cos(a*16));let y=p.getY(i);if(broken&&y>h*.5-.35)y+=.2*cos(a+1)+.05*sin(a*5);p.setXYZ(i,x*k,y,z*k)}g.computeVertexNormals();geo(t.lay(g,u,y0,w),mat,u,y0+h/2+.05,w)
   K.bev(M.marblePale,u,y0+.09,w,.66,.18,.66,0,.03);K.bev(M.brassOld,u,y0+.21,w,.58,.05,.58,PI/8,.02)
   if(!broken){for(const [yy,ww,hh] of [[y1-.34,.56,.05],[y1-.22,.66,.16],[y1-.07,.8,.14]])K.bev(yy===y1-.34?M.brassOld:M.marblePale,u,yy,w,ww,hh,ww,0,.03);for(let i=0;i<8;i++){const a=i*PI/4;K.dbev(M.brassOld,u+.3*sin(a),y1-.46,w+.3*cos(a),.09,.22,.02,a,.008)}}
   solid(u,y0+h/2,w,.48,h,.48)}
    for(const k of ends)for(const s of ends){for(const w of [2.9,8,16.9])shaft(k*4.42,s*w,0,UP-.3);shaft(k*4.42,s*13.2,0,UP-.3)
   shaft(k*4.72,s*2.9,UP,7.95);if(k*s>0)shaft(k*4.72,s*8,UP,7.95);else shaft(k*4.72,s*8,UP,7.95,1.35);shaft(k*4.72,s*13.2,UP,7.95)}
  // Tie beams at the springing, over the columns.
  for(const k of ends)for(let i=0;i<5;i++)K.bev(M.plaster,k*4.72,8.02,-16+i*8,.42,.3,7.98,0,.05)

  // The glass roof: arched ribs, purlins, and the panes that have lasted.
  {const arc=a=>[-7.3*cos(a),8.05+2.45*sin(a)],n=16;for(let i=0;i<=n;i++){const w=-19.8+i*39.6/n,pts=[];for(let j=0;j<=14;j++){const [u,y]=arc(j*PI/14);pts.push([u,y,w])}
    const bent=i===8||i===5||i===11;if(bent){curve(pts.slice(0,6).concat([[pts[6][0]-.1,pts[6][1]-.9,w+.2],[pts[6][0]-.2,pts[6][1]-2.1,w+.5]]),.06,M.verdigris,20,6);curve(pts.slice(9),.06,M.verdigris,14,6)}else curve(pts,i%4?.05:.08,M.verdigris,22,6)}
   for(let j=1;j<10;j++){const [u,y]=arc(j*PI/10);for(let i=0;i<4;i++)if(!((j===5||j===4)&&(i===1||i===2)&&(i+j)%2))K.bar([u,y,-19.8+i*9.9],[u,y,-9.9+i*9.9],j===5?.05:.028,M.verdigris,5)}
   for(let i=0;i<n;i++)for(let j=0;j<10;j++){const w=-19.8+(i+.5)*39.6/n,edge2=min(i,n-1-i),k=((i*37+j*61+((i*j)%5)*13)%97)/97;if(k>(edge2<4?.62:.2)+.18*(j<1||j>8))continue;const a0=j*PI/10,a1=(j+1)*PI/10,[u0,y0]=arc(a0),[u1,y1]=arc(a1),L=hypot(u1-u0,y1-y0),g=new T.PlaneGeometry(L*.97,39.6/n*.96).rotateX(-PI/2);const o=K.dec(g,k<.4?M.dirtyPane:M.pane,(u0+u1)/2,(y0+y1)/2,w);o.rotation.z=Math.atan2(y1-y0,u1-u0)}
   // Leaves lying along the gutters, creepers let down through the gaps.
   for(const k of ends)for(let i=0;i<9;i++){const w=-17.6+i*4.4;vines(k*(6.7-.2*(i%2)),7.8,w,1.6+1.7*abs(sin(i*2.3+k)),1.1,-k*PI/2,2)}
   for(let i=0;i<15;i++){const w=-18+i*2.6,a=.6+1.9*abs(sin(i*4.1)),[u,y]=arc(a);vines(u,y,w,1.8+2.6*abs(sin(i*1.7)),.55,i,2)}}
  // Sunlight in the dust, down the line the sun shadows fall on.
  const sunDir=new V(12,-26,19).normalize(),beam=(u,y,w,len,wide)=>{for(const r2 of [0,PI/2]){const g=new T.PlaneGeometry(wide,len),q=new T.Quaternion().setFromUnitVectors(new V(0,-1,0),sunDir).multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),r2));g.applyQuaternion(q);g.translate(...sunDir.clone().multiplyScalar(len/2).toArray());K.dec(g,M.ray,u,y,w)}}
  for(const [u,w,z] of [[-3.8,-6,1.5],[-1.6,-3.4,1.2],[-4.6,1.4,1.7],[-2.4,-10,1.1],[-3.2,5.6,1.3],[-5,-14.6,1.2],[-3.9,9.8,1.4],[-1.2,-17,.9]])beam(u,9.7,w,11,z)

  // The chandelier, where it came down.
  {const c=[0,.62,0],tilt=.2,ringAt=(R,y,n,rad)=>{const g=new T.TorusGeometry(R,rad,8,40);g.rotateX(PI/2);g.rotateZ(tilt);K.dec(g,M.brassOld,c[0]+.02,y,c[2]);for(let i=0;i<n;i++){const a=i/n*TAU,x=R*cos(a),z=R*sin(a),yy=y+x*Math.tan(tilt)*.98;K.bar([x,yy,z],[x,yy+.16,z],.022,M.brassOld,6);K.dec(new T.CylinderGeometry(.05,.03,.04,8),M.brassOld,x,yy+.17,z);if(i%3)K.dec(new T.SphereGeometry(.035,8,6),M.crystal,x,yy+.24,z)
     for(let j=0;j<3;j++)drops.push([x*(1-.08*j),yy-.08-.07*j,z*(1-.08*j),.028+.008*(j%2),a+j,.3,0,.06])
     curve([[0,y+.28,0],[x*.35,y+.42+.35*x*Math.tan(tilt),z*.35],[x*.75,y+.06+.75*x*Math.tan(tilt),z*.75],[x,yy,z]],.018,M.brassOld,12,5)}}
   const drops=[];ringAt(1.15,.5,16,.045);ringAt(.72,.86,10,.035)
   K.dec(new T.SphereGeometry(.2,16,10),M.brassOld,0,.74,0);K.dec(new T.CylinderGeometry(.05,.09,.9,12).rotateZ(-.28),M.brassOld,.12,1.2,0);K.dec(new T.SphereGeometry(.11,14,8),M.brassOld,.25,1.66,0)
   for(let i=0;i<240;i++){const a=rnd()*TAU,d=.4+rnd()*2.1;drops.push([cos(a)*d,.03,sin(a)*d,.018+.02*rnd(),a,PI/2,rnd()*3,.04])}
   K.many(new T.OctahedronGeometry(1),M.crystal,drops,false);solid(0,.42,0,1.7,.84,1.7,PI/4,'metal');solid(0,.42,0,2.2,.7,1,0,'metal');solid(0,.42,0,1,.7,2.2,0,'metal')
   chain([.3,1.7,0],[1.5,.05,.9],.2,.12);chain([1.5,.04,.9],[2.1,.04,-.4],0,.12);chain([-.4,10.2,.6],[-.35,6.9,.6],0,.12)
   // It broke the floor: slabs stood on end, a spider of cracks.
   for(let i=0;i<13;i++){const a=i/13*TAU+.2*sin(i*3),d=1.45+.22*sin(i*5),o=K.bev(i%2?M.marblePale:M.quay,cos(a)*d,.05,sin(a)*d,.42+.16*sin(i*7),.07,.4,-a,.012);o.rotation.x=.16*sin(i*3);o.rotation.z=.2+.1*sin(i*5)}
   K.floor(M.crack,0,0,5.4,5.4,.3,.014);K.floor(M.crack,.5,.4,4,4,1.9,.015);K.floor(M.dust,0,0,6.4,6.4,0,.012)}

  // Desks, sofas, palms, a piano: what was in the lobby.
  for(const s of ends){
   const du=-2.95,dw=s*17;PB(M.teak,du,.52,dw,2.7,1.04,.62,true,0,0,.02);K.bev(M.marblePale,du,1.08,dw,2.9,.08,.8,0,.03);for(const k of [-.9,0,.9]){K.bev(M.ebony,du+k,.52,dw-s*.325,.74,.78,.03,0,.015);K.bev(M.brassOld,du+k,.52,dw-s*.345,.5,.5,.012,PI*0,.004)}K.bev(M.brassOld,du,.06,dw-s*.34,2.7,.1,.03,0,.008)
   // On it: the bell, the register, a lamp; behind it the keys.
   K.dec(new T.SphereGeometry(.06,14,7,0,TAU,0,PI/2),M.brassOld,du+.5,1.125,dw-s*.1);K.dbev(M.ebony,du-.2,1.145,dw+s*.05,.5,.05,.36,.1,.01);K.dbev(M.paper,du-.2,1.173,dw+s*.05,.46,.012,.32,.1,.002)
   K.bar([du-.95,1.12,dw],[du-.95,1.42,dw],.018,M.brassOld,8);K.dec(new T.CylinderGeometry(.1,.2,.18,18,1,true),M.velvetGreen,du-.95,1.5,dw);bulb(du-.95,1.46,dw,'warm',8,1)
   K.bev(M.ebony,du,1.72,s*19.74,2.6,1.3,.09,0,.02);for(let i=0;i<9;i++)for(let j=0;j<4;j++){const u=du-1.08+i*.27,y=1.28+j*.3;K.dbev(M.teak,u,y,s*19.68,.21,.22,.05,0,.006);if((i*3+j*5+(s>0))%4)K.dbev(M.brassOld,u,y-.02,s*19.64,.03,.11,.012,.2*sin(i*j),.004)}
   // Side tables with sofas round them on the other side.
   sofa(3.1,s*2.5,PI/2+.12*s,M.velvet,s);
   pianoOrTrolley(-3.05,s*4.1,s)
   for(const [k,w] of [[1,15.6],[-1,15.2]]){pot(k*6.5,s*w,.36,.6);plant('pachira_aquatica_01',1,k*6.5,.5,s*w,1.5,s+k);plant('pachira_aquatica_01',5,k*6.5,.5,s*w,1.5,s+k);solid(k*6.5,.35,s*w,.6,.7,.6)}
   // The tree that came up through the floor behind the desk.
   tree(2,3.1,-.12,s*17.5,2.35,s*1.1+.5);solid(3.1,2,s*17.5,.62,4.4,.62,.4,'wood');plant('root_cluster_01',0,3.1,-.06,s*17.5,.62,s,0,0,.5);for(let i=0;i<11;i++){const a=i/11*TAU,d=1+.3*sin(i*4),o=K.bev(i%2?M.marblePale:M.quay,3.1+cos(a)*d,.06,s*17.5+sin(a)*d,.5,.07,.46,-a,.012);o.rotation.z=-.25-.12*sin(i*3)}
   patch(3.1,s*17.5,0,16,1.5,[['fern_02',4],['calathea_orbifolia_01',5],['anthurium_botany_01',4],['grass_medium_01',6]],1.2);K.floor(M.moss,3.4,s*16.6,2.4,1.8,.6,.02);K.floor(M.moss,2.5,s*18.4,2.2,1.6,2,.02)
   // Leaves, dust, damp, puddles under the gaps.
   for(const [u,w,z,m] of [[-1.2,4.4,3.2,M.puddle],[3.4,8.8,2.3,M.puddle],[-3.2,10.4,2,M.puddle],[1.2,15.8,2.6,M.puddle]])K.floor(m,u,s*w,z,z*.8,u+w,.017)
   for(const [u,w,z] of [[-5.9,3.4,3],[5.9,6.8,3],[-3.4,8.6,2.6],[5.8,18.2,2.6],[-5.6,18.4,2.6],[1.7,3.2,2.4]])K.floor(M.drift,u,s*w,z,z*.62,u*w,.016)
   for(const [u,w,z] of [[-3,3,6],[4,9,6],[0,17,7]]){K.floor(M.dust,u,s*w,z,z,w,.012);K.casingsDone=1}
   for(const k of ends)for(const [w,y,z] of [[1.6,2,1.5],[6.2,1.9,1.9],[14.2,2,1.7]]){const run=k<0?west0:east0,[u,ww,a]=onWall(run,20+s*w,k<0?-1:1);if(run.holes.some(h=>abs(h.s-20-s*w)<h.w/2+z*.45))continue;K.wall(k*s>0?M.peelBrick:M.peelDamp,u,y,ww,z,z,a)}
   for(const k of ends)for(const w of [4,11.5,17.8]){const run=k<0?west1:east1,[u,ww,a]=onWall(run,20+s*w,k<0?-1:1);if(run.holes.some(h=>abs(h.s-20-s*w)<h.w/2+1))continue;K.wall(M.damp,u,6.4,ww,2.8,2.8,a);K.wall(M.peelBrick,u,5.4,ww+.5,1.6,1.6,a)}
   for(const [w,i] of [[2.2,0],[10,2]]){const [u,ww,a]=onWall(west0,20+s*w,-1);picture(u,1.85,ww,a,i,.8,.8,.04*s)}
   // Balcony: planters gone wild, leaves, chairs turned over.
   onFloor(UP+.1,()=>{for(const k of ends){K.floor(M.drift,k*6.3,s*4,2.4,1.5,s+k,.016);K.floor(M.drift,k*5.8,s*11,2,1.4,k,.016);K.floor(M.moss,k*6.6,s*8.6,1.6,1.2,s,.02);K.floor(M.dust,k*5.8,s*15,3,5,0,.013)}K.floor(M.runner,0,s*13.25,2.3,8.8,PI/2,.014);K.floor(M.puddle,2.8,s*13.4,1.7,1.4,1,.02)})
   for(const k of ends){const u=k*6.55,w=s*10.2;PB(M.teak,u,UP+.4,w,.6,.8,1.7,true,0,0,.03);patch(u,w,UP+.78,8,.55,[['fern_02',4],['calathea_orbifolia_01',4]],1.3);vines(k*4.36,UP-.1,s*9.4,1.7,1.4,k>0?-PI/2:PI/2);vines(k*4.36,UP-.1,s*16,1.3,1.6,k>0?-PI/2:PI/2);vines(k*4.36,UP-.05,s*3.6,1.1,1.1,k>0?-PI/2:PI/2)
    chair(k*6.3,s*18.6,k*(PI/2)+.3*s,k>0?M.velvet:M.velvetGreen,UP)}
   vines(-3.2,UP-.05,s*11.93,1.4,1.4,0);vines(3.4,UP-.05,s*11.93,1.1,1.2,0)
   for(const k of ends){K.fixture(k*7.0,2.35,s*13.4,-k*PI/2,'warm',.8);K.fixture(k*7,5.4,s*16.3,-k*PI/2,'warm',0)}
  }

  // ---------- the terrace
  for(const s of ends){
   // Raised beds with walls of green, so nobody sees from end to end.
   for(const [u,w,wu,wd,h] of [[13,15.4,5,1.3,.75],[8.55,12.6,1.5,1.1,.7]]){PB(M.rosy,u,h/2,s*w,wu,h,wd,true,0,0,.03);K.bev(M.marblePale,u,h+.03,s*w,wu+.14,.08,wd+.14,0,.025)
    const big=wu>3;patch(u,s*w,h,big?34:9,big?1:.45,[['fern_02',4],['calathea_orbifolia_01',5],['anthurium_botany_01',4],['grass_medium_01',6]],1.7);if(big){for(let i=0;i<7;i++)plant('shrub_02',i%4,u-2.1+i*.7,h-.05,s*(w+.15*sin(i*4)),1.25+.25*sin(i*3),i*2.1);solid(u,h+.98,s*w,wu-.1,2.06,wd-.3,0,'wood')}else plant('shrub_02',1,u,h-.05,s*w,.95,s)}
   // Sun loungers, parasols, tables.
   lounger(9,s*6.3,.12*s);lounger(9.05,s*3.9,-.1);lounger(17,s*6.6,PI+.1*s);parasol(9.1,s*9.4,s);table(17,s*11.6,s)
   PB(M.rosy,17.1,.45,s*14.4,1.7,.9,1.1,true,0,0,.03);patch(17.1,s*14.4,.88,10,.6,[['fern_02',4],['calathea_orbifolia_01',4]],1.5)
   // Two real trees over the garden, roots in the paving.
   tree(1,16.9,-.1,s*17.4,2,s);solid(16.9,1.6,s*17.4,.5,3.4,.5,.4,'wood');plant('root_cluster_01',0,16.9,-.08,s*17.4,.6,s*2,0,0,.4)
   patch(9,s*18.4,0,14,1.3,[['fern_02',4],['grass_medium_01',6],['calathea_orbifolia_01',4]],1.3);patch(17.2,s*8.8,0,8,.7,[['fern_02',4],['grass_medium_01',6]],1.1);patch(17.3,s*18.8,0,10,.9,[['fern_02',4],['anthurium_botany_01',4]],1.3)
   for(let i=0;i<8;i++)vines(17.97,3.75-.1*(i%2),s*(2.4+i*2.2),1.4+1.4*abs(sin(i*2.7)),1.5,-PI/2,2);for(let i=0;i<4;i++)vines(7.42,7.7,s*(6.4+i*4),2.2+2*abs(sin(i*3.1)),1.6,PI/2,2);vines(7.42,3.1,s*7.2,1.8,1.3,PI/2);vines(12.4,4.25,s*19.78,1.7,2,s>0?PI:0)
   for(const [u,w,z] of [[8.6,2,2.6],[12.4,10.6,3],[17,3.8,2]]){K.floor(M.puddle,u,s*w,z,z*.7,w,.016)}for(const [u,w,z] of [[8.4,7.6,2.4],[15,12,3],[10.6,17.8,3],[17.2,10,2]])K.floor(M.drift,u,s*w,z,z*.6,u+w,.015);for(const [u,w,z] of [[9.4,15,2.2],[14.6,9.2,1.8],[11,11.6,1.6]])K.floor(M.moss,u,s*w,z,z*.8,w,.018);K.floor(M.crack,11.6,s*13,2.6,2.6,1);K.floor(M.crack,8.8,s*16,2.2,2.2,2)
   for(const k of [10.02,15.98])K.wall(M.damp,k,-.7,s*3.4,4,1.4,k<12?PI/2:-PI/2)
   // Pool ladder, depth marks, leaves along the bottom step.
   for(const k of [-.22,.22])curve([[10.12,-1,s*2.4+k],[10.12,.25,s*2.4+k],[10,.62,s*2.4+k],[9.72,.6,s*2.4+k],[9.66,.05,s*2.4+k]],.022,M.galv,18,8);for(let i=0;i<3;i++)K.bar([10.12,-.25-i*.3,s*2.4-.22],[10.12,-.25-i*.3,s*2.4+.22],.018,M.galv,6)
   K.floor(M.drift,12.6,s*4.4,4.4,1.5,0,.02);K.floor(M.drift,11,s*1.6,1.8,1.6,1,.02);patch(15.3,s*4.2,-1.4,7,.5,[['fern_02',4],['grass_medium_01',6]],1);K.floor(M.moss,14.6,s*3.6,2,1.6,s,.022)
   K.fixture(7.4,2.5,s*7.6,PI/2,'warm',.8);K.fixture(7.4,2.5,s*13,PI/2,'warm',.8)
  }
  K.floor(M.puddle,13,0,5.4,6.6,.2,.018);K.floor(M.puddle,14,-1.6,3,2.4,1.2,.019)
  // A trunk that came over the wall and lies across the deep end.
  plant('dead_tree_trunk_02',0,13,-1.24,0,1.35,.32);solid(13,-1,0,5.2,.8,.95,.32,'wood');patch(12.4,.5,-1.4,8,1.4,[['fern_02',4],['grass_medium_01',6]],1)
  barHouse()
  // The name along the front, over the terrace.
  letters('MERIDIAN',7.46,6.95,0,PI/2,.95)

  // ---------- behind the walls: more hotel, more jungle
  for(const s of ends){for(let i=0;i<4;i++){tree(1+i%3,-20.6-1.6*(i%2),-.9,s*(3+i*5.6),2.4+.5*sin(i*3),i*2+s);tree(1+(i+1)%3,21+1.7*(i%2),-.9,s*(2+i*6),2.5+.4*sin(i*5),i*1.7)}}
  for(const s of ends)for(let i=0;i<4;i++)tree(1+(i+2)%3,-12+i*8,-.9,s*(29+1.4*(i%2)),2.4+.4*sin(i*4),i*2.6)
  t.finish()

  // ---------- the furniture itself
  function heapSmall(u,w,r,y=0){heap(u,w,y,r,r*.8,r*.42,[M.concrete,M.brick],{n:16+r*20|0,solidIt:false,slabs:1})}
  function pot(u,w,r,h,y=0){const g=new T.LatheGeometry([[0,0],[r*.62,0],[r*.7,.04],[r*.92,h*.5],[r,h*.86],[r*1.08,h*.9],[r*1.08,h],[r*.92,h],[r*.88,h*.86],[0,h*.84]].map(p=>new T.Vector2(...p)),28);geo(t.lay(g,u,y,w),near(r,.36,.01)?M.verdigris:M.rosy,u,y,w);K.dec(new T.CylinderGeometry(r*.88,r*.88,.03,20),M.earth,u,y+h*.86,w);if(!y&&r>.4)solid(u,h/2,w,r*1.7,h,r*1.7)}
  function picture(u,y,w,a,i,wd,ht,roll=0){const g=new T.PlaneGeometry(wd,ht),uv=g.attributes.uv;for(let k=0;k<4;k++)uv.setXY(k,(i%2+uv.getX(k))/2,1-((i>>1)%2+1-uv.getY(k))/2);const fu=sin(a),fq=cos(a),o=K.dec(g,M.pictures,u+fu*.045,y,w+fq*.045);o.rotation.set(0,a,roll,'YXZ');K.dbev(M.brassOld,u+fu*.015,y,w+fq*.015,wd+.12,ht+.12,.04,a,.015,roll)}
  function letters(text,u,y,w,a,size){const c2=[];[...text].forEach((ch,i)=>c2.push(ch));const n=c2.length,gap=size*1.12
   const box=(x,yy,ww,hh,i)=>{const cu=u+cos(a)*x,cw=w-sin(a)*x;K.dbev(M.marblePale,cu+.09,yy,cw,ww,hh,.14,a,.012,i===5?-.22:0)}
   const S=size,q=S*.17,glyph={M:[[-.36,.5,.17,1],[.36,.5,.17,1],[-.14,.62,.17,.56],[.14,.62,.17,.56]],E:[[-.24,.5,.17,1],[.05,.93,.5,.15],[.02,.5,.42,.15],[.05,.07,.5,.15]],R:[[-.24,.5,.17,1],[.05,.93,.5,.15],[.05,.5,.5,.15],[.26,.72,.17,.5],[.2,.22,.17,.46]],I:[[0,.5,.18,1]],D:[[-.24,.5,.17,1],[.02,.93,.42,.15],[.02,.07,.42,.15],[.26,.5,.17,.78]],A:[[-.24,.45,.17,.9],[.24,.45,.17,.9],[0,.93,.44,.15],[0,.42,.34,.15]],N:[[-.27,.5,.17,1],[.27,.5,.17,1],[0,.55,.2,.62]]}
   c2.forEach((ch,i)=>{if(i===3)return;for(const [x,yy,ww,hh] of glyph[ch])box((i-(n-1)/2)*gap+x*S,y+(i===5?-.12:0)+(yy-.5)*S,ww*S,hh*S,i)});void q}
  function lampLady(u,y,w,k){K.dec(new T.CylinderGeometry(.09,.13,.1,14),M.brassOld,u,y+.05,w);curve([[u,y+.1,w],[u+.03*k,y+.4,w],[u-.02*k,y+.7,w],[u,y+.95,w]],.035,M.brassOld,16,8);for(let i=0;i<7;i++){const a=i/7*TAU;K.dbev(M.brassOld,u+.1*sin(a),y+1.02,w+.1*cos(a),.1,.22,.012,a,.004)}K.dec(new T.SphereGeometry(.13,18,12),M.lampWarm,u,y+1.12,w);bulb(u,y+1.12,w,'warm',9,1)}
  function chair(u,w,a,cloth,y=0){if(K.real){P(M.ghost,u,y+.45,w,.78,.9,.72,false,a);K.put('ArmChair_01',u,y,w,a,1.02);solid(u,y+.36,w,.86,.72,.78,a,'sand');return}const c=cos(a),s=sin(a),at=(x,z)=>[u+x*c+z*s,w-x*s+z*c],b=(m,x,yy,z,ww,h,d,r=.05,roll=0)=>{const [p,q]=at(x,z);K.bev(m,p,y+yy,q,ww,h,d,a,r,roll)};b(cloth,0,.3,0,.74,.24,.7,.07);b(cloth,0,.47,.02,.6,.14,.58,.06);b(cloth,0,.72,-.31,.74,.66,.17,.08);for(const k of ends){b(cloth,k*.38,.47,.02,.15,.3,.7,.06);for(const z of ends)b(M.ebony,k*.32,.09,z*.28,.06,.18,.06,.01)}solid(u,y+.36,w,.86,.72,.78,a,'sand')}
  function sofa(u,w,a,cloth,e){const c=cos(a),s=sin(a),at=(x,z)=>[u+x*c+z*s,w-x*s+z*c],b=(m,x,yy,z,ww,h,d,r=.05,roll=0)=>{const [p,q]=at(x,z);K.bev(m,p,yy,q,ww,h,d,a,r,roll)};if(K.real){P(M.ghost,u,.48,w,2.16,.95,.9,false,a);const [p,q]=at(0,.08);K.put('sofa_02',p,0,q,a,1.2);solid(u,.52,w,2.2,1.04,.92,a,'sand');patch(p,q,.5,2,.5,[['grass_medium_01',6]],.7);return}b(cloth,0,.28,0,2.1,.26,.86,.07);for(const k of [-.52,.52])b(cloth,k,.47,.05,.98,.17,.68,.07,.02*k);b(cloth,0,.74,-.36,2.1,.66,.2,.09);for(const k of ends){b(cloth,k*1.02,.47,.02,.2,.36,.86,.08);for(const z of ends)b(M.ebony,k*.94,.08,z*.34,.07,.16,.07,.01)}b(M.linen,.5,.58,.16,.44,.12,.4,.05,.2);solid(u,.52,w,2.2,1.04,.92,a,'sand');const [p,q]=at(0,.1);patch(p,q,.55,3,.5,[['fern_02',4],['grass_medium_01',6]],.8);K.floor(M.drift,p,q,2,1.2,a,.016);void e}
  function pianoOrTrolley(u,w,s){
   if(s>0){const sh=new T.Shape();sh.moveTo(-.74,0);sh.lineTo(.74,0);sh.lineTo(.74,-.9);sh.bezierCurveTo(.7,-1.25,.3,-1.1,.12,-1.45);sh.bezierCurveTo(-.05,-1.75,-.7,-1.75,-.74,-1.3);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:.3,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:14});g.rotateX(PI/2);const a=.5,o=geo(t.lay(g.clone(),u,.95,w),M.ebony,u,.98,w-.4,a);void o
     const lid=new T.ExtrudeGeometry(sh,{depth:.025,bevelEnabled:false,curveSegments:14});lid.rotateX(PI/2);lid.translate(.74,0,0);lid.rotateZ(-.62);lid.translate(-.74,0,0);geo(t.lay(lid,u,1,w),M.ebony,u,1.02,w-.4,a);const c=cos(a),q=sin(a),at=(x,z)=>[u+x*c+z*q,w-.4-x*q+z*c]
     for(const [x,z] of [[-.6,-.15],[.6,-.15],[-.3,-1.3]]){const [p,r2]=at(x,z);K.bar([p,0,r2],[p,.7,r2],.05,M.ebony,8,.075)}{const [p,r2]=at(0,.1);K.bev(M.ebony,p,.74,r2,1.44,.1,.26,a,.02);K.bev(M.enamel,p,.8,r2,1.24,.02,.15,a,.004);for(let i=0;i<24;i++)if(i%7!==2&&i%7!==6){const [k,l]=at(-.6+i*.052,.065);K.dbev(M.soot,k,.82,l,.02,.02,.09,a,.002)}}{const [p,r2]=at(0,.75);K.bev(M.velvet,p,.46,r2,.8,.1,.36,a+.2,.03);for(const x of ends)K.bar([p+x*.3,0,r2],[p+x*.3,.42,r2],.03,M.ebony,6)}K.bar(at(.5,-.6).reduce((v,x,i)=>i?[v[0],1,x]:[x],[]),at(.35,-.6).reduce((v,x,i)=>i?[v[0],1.6,x]:[x],[]),.012,M.brassOld,5)}
   else{ // The porter's trolley with everything still on it.
     const a=.4,c=cos(a),q=sin(a),W=w+.35,at=(x,z)=>[u+x*c+z*q,W-x*q+z*c];K.bev(M.velvet,u,.3,W,1.5,.07,.82,a,.02);K.bev(M.brassOld,u,.25,W,1.56,.05,.88,a,.015);for(const x of ends){const [p,r2]=at(x*.7,0),[p1,r1]=at(x*.7,-.38),[p2,r3]=at(x*.7,.38);for(const [m,n] of [[p1,r1],[p2,r3]]){K.bar([m,.28,n],[m,1.45,n],.02,M.brassOld,8);const o=K.dec(new T.CylinderGeometry(.11,.11,.05,14).rotateZ(PI/2),M.rubber,m,.11,n);o.rotation.y=a}curve([[p1,1.45,r1],[p,1.82,r2],[p2,1.45,r3]],.02,M.brassOld,14,8)}{const [p,r2]=at(-.7,0),[m,n]=at(.7,0);K.bar([p,1.74,r2],[m,1.74,n],.018,M.brassOld,8)}
     luggage(u-.2,W,a,.34);luggage(u+.35,W+.05,a+.2,.34)}
   solid(u,.55,w-.05,1.5,1.1,1.6,.45,'wood')}
  function luggage(u,w,a,y=0){if(K.real){const one=(x,yy,z,t,k,flat)=>{const c=cos(a+t),s=sin(a+t),X2=u+x*cos(a)+z*sin(a)-.455*k*c,W=w-x*sin(a)+z*cos(a)+.455*k*s;K.put('vintage_suitcase',flat?X2-.28*k*s:X2,y+yy,flat?W-.28*k*c:W,a+t,k,flat?PI/2:0)}
   P(M.ghost,u,y+.28,w,.9,.54,.5,false,a);one(0,.13,0,0,1.05,true);one(.03,.38,.02,.22,.92,true);if(!y){one(.62,0,.1,1.2,1,false);{const p=u+.62*cos(a)+.1*sin(a),q=w-.62*sin(a)+.1*cos(a);P(M.ghost,p,.28,q,.88,.54,.24,false,a+1.2);solid(p,.28,q,.88,.54,.24,a+1.2,'wood')}solid(u,.28,w,.95,.56,.55,a,'wood')}return}
   const c=cos(a),s=sin(a),bag=(x,yy,z,ww,h,d,m,r=0)=>{const p=u+x*c+z*s,q=w-x*s+z*c;K.bev(m,p,y+yy,q,ww,h,d,a+r,.035);for(const k of ends){K.dbev(M.ebony,p+k*ww*.3*cos(a+r),y+yy,q-k*ww*.3*sin(a+r),.05,h+.012,d+.012,a+r,.006);K.dbev(M.brassOld,p+k*ww*.3*cos(a+r)+sin(a+r)*(d/2+.008),y+yy+h*.2,q-k*ww*.3*sin(a+r)+cos(a+r)*(d/2+.008),.06,.05,.012,a+r,.003)}K.dec(new T.TorusGeometry(.06,.012,6,12,PI),M.ebony,p,y+yy+h/2,q).rotation.y=a+r};bag(0,.17,0,.8,.34,.46,M.card);bag(.05,.45,.02,.62,.2,.4,M.velvet,.18);if(!y){bag(.72,.26,.1,.2,.52,.62,M.linen,.3);solid(u,.28,w,.95,.56,.55,a,'wood')}}
  function bed(u,w,s,k){const a=k?PI/2:0,c=cos(a),q=sin(a),at=(x,z)=>[u+x*c+z*q,w-x*q+z*c],b=(m,x,y,z,ww,h,d,r=.03,roll=0)=>{const [p,l]=at(x,z);return K.bev(m,p,y,l,ww,h,d,a,r,roll)};b(M.ebony,0,.26,0,2.05,.18,1.5);b(M.linen,.02,.44,0,1.94,.22,1.42,.09);b(M.ebony,-1.02,.66,0,.08,1.3,1.56,.04);b(M.ebony,1.03,.4,0,.07,.78,1.52,.04);for(const z of [-.36,.36])b(M.linen,-.72,.6,z,.4,.14,.56,.06,.08*z);const o=b(k?M.velvetGreen:M.velvet,.34,.565,.06,1.2,.06,1.5,.025);o.rotation.y+=.06;for(const x of ends)for(const z of ends)b(M.ebony,x*.96,.09,z*.7,.08,.18,.08,.01);solid(u,.32,w,2.1,.64,1.56,a,'wood');const [p,l]=at(-1.02,0);solid(p,.66,l,.1,1.3,1.56,a,'wood');const [m,n]=at(.3,s*.2);patch(m,n,.58,3,.4,[['fern_02',4],['grass_medium_01',6]],.8)}
  function wardrobe(u,w,a,s){const b=(m,x,y,z,ww,h,d,r=.02)=>K.bev(m,u+x*cos(a)+z*sin(a),y,w-x*sin(a)+z*cos(a),ww,h,d,a,r);b(M.teak,0,1.02,0,1.3,2.04,.56);b(M.ebony,0,2.08,0,1.42,.1,.66,.03);b(M.ebony,0,.06,0,1.36,.12,.6);const f=a?1:-s;for(const k of ends){b(M.ebony,k*.32,1.04,f*.285,.58,1.8,.03);b(k*s>0?M.mirror:M.teak,k*.32,1.1,f*.305,.42,1.5,.012,.004);const p=[k*.06,f*.33];K.ball(M.brassOld,[u+p[0]*cos(a)+p[1]*sin(a),1,w-p[0]*sin(a)+p[1]*cos(a)],.025,8)}solid(u,1.04,w,1.34,2.1,.6,a,'wood')}
  function bath(u,w,s){const g=new T.SphereGeometry(1,28,12,0,TAU,PI/2,PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*.82,p.getY(i)*.5,p.getZ(i)*.4);g.computeVertexNormals();geo(g,M.enamel,u,.62,w);const rim=new T.TorusGeometry(1,.045,8,36);rim.rotateX(PI/2);rim.scale(.82,1,.4);geo(rim,M.enamel,u,.62,w);for(const x of ends)for(const z of ends)K.bar([u+x*.5,0,w+z*.22],[u+x*.46,.25,w+z*.2],.03,M.brassOld,7);curve([[u+.86,.2,w],[u+.86,.86,w],[u+.78,.94,w],[u+.66,.88,w]],.018,M.brassOld,14,7);K.dec(new T.CircleGeometry(1,24).rotateX(-PI/2).scale(.76,1,.35),M.puddle,u,.5,w);solid(u,.33,w,1.7,.66,.84,0,'metal');patch(u-.2,w,.42,4,.3,[['fern_02',4]],.9);K.wall(M.damp,-10.42,1.5,s*18.9,2,2,-PI/2)}
  function crates3(u,w,y){Smash.soft('crate',()=>chest(u,w,y))}
  function chest(u,w,y){PB(M.teak,u,y+.42,w,1.1,.84,.6,true,.3,0,.03);K.bev(M.ebony,u,y+.86,w,1.18,.05,.68,.3,.015);for(let i=0;i<3;i++)K.dbev(M.ebony,u+.31*sin(.3),y+.18+i*.25,w+.31*cos(.3),.98,.2,.02,.3,.006)}
  function rootsDown(u,w){for(let i=0;i<7;i++){const a=i*1.9,x=u+.25*sin(a),z=w+.25*cos(a),len=1.6+1.3*abs(sin(i*3.3));curve([[x,UP+.1,z],[x+.06*sin(i*5),UP-len*.3,z+.05*cos(i*3)],[x-.07*sin(i*2),UP-len*.7,z+.06*sin(i*4)],[x+.05*cos(i),UP-len,z]],.012+.01*(i%3),M.root,16,5)}}
  function lounger(u,w,a){const c=cos(a),s=sin(a),at=(x,z)=>[u+x*c+z*s,w-x*s+z*c],b=(m,x,y,z,ww,h,d,r=.015,rx=0)=>{const [p,q]=at(x,z),o=K.bev(m,p,y,q,ww,h,d,a,r);o.rotation.x=rx};for(const k of ends)b(M.teak,k*.31,.3,0,.05,.07,1.9);for(let i=0;i<11;i++)b(M.teak,0,.345,-.2+i*.11,.6,.02,.08,.005);for(let i=0;i<6;i++)b(M.teak,0,.38+i*.075,-.32-i*.09,.6,.02,.08,.005,.7);for(const k of ends)for(const z of [-.75,.75])b(M.teak,k*.3,.14,z,.05,.28,.05,.008);b(M.linen,0,.385,.36,.56,.06,1.04,.025);solid(u,.25,w,.7,.5,1.9,a,'wood')}
  function parasol(u,w,s){K.bar([u,0,w],[u+.35,2.35,w+.2*s],.03,M.teak,8);const g=new T.ConeGeometry(1.35,.55,8,1,true);const o=K.dec(g,M.linen,u+.38,2.3,w+.22*s);o.rotation.set(.16*s,.3,-.2);for(let i=0;i<8;i++){const a=i/8*TAU+.3;K.bar([u+.38,2.5,w+.22*s],[u+.38+1.3*cos(a),2.06-.22*cos(a),w+.22*s+1.3*sin(a)],.01,M.teak,4)}K.bev(M.marblePale,u,.06,w,.6,.12,.6,.2,.04);patch(u+.4,w+.3,0,4,.5,[['grass_medium_01',6],['fern_02',4]],1)}
  function table(u,w,s){K.dec(new T.CylinderGeometry(.5,.5,.035,28),M.marblePale,u,.74,w);K.bar([u,0,w],[u,.72,w],.035,M.verdigris,8);K.dec(new T.CylinderGeometry(.26,.3,.04,18),M.verdigris,u,.02,w);solid(u,.38,w,.8,.76,.8,0,'metal');for(const [x,z,a] of [[-.75,.2,.6],[.3,.8*s,2.6]]){const p=u+x,q=w+z;K.dec(new T.CylinderGeometry(.2,.2,.03,16),M.verdigris,p,.45,q);for(let i=0;i<4;i++){const b=a+i*PI/2;K.bar([p+.16*cos(b),.44,q+.16*sin(b)],[p+.22*cos(b),0,q+.22*sin(b)],.012,M.verdigris,5)}curve([[p+.18*cos(a),.45,q+.18*sin(a)],[p+.26*cos(a+.3),.85,q+.26*sin(a+.3)],[p+.26*cos(a+1.2),.85,q+.26*sin(a+1.2)],[p+.18*cos(a+1.57),.45,q+.18*sin(a+1.57)]],.012,M.verdigris,16,5)}K.dec(new T.CylinderGeometry(.035,.035,.2,10),M.bottleGreen,u+.12,.86,w);K.dec(new T.CylinderGeometry(.012,.02,.08,8),M.bottleGreen,u+.12,1,w)}
  // The bar: a teak counter, shelves with a few bottles left, a thatched roof.
  function barHouse(){
   PB(M.teak,16.45,.54,0,.5,1.08,4.6,true,0,0,.02);K.bev(M.marblePale,16.42,1.11,0,.72,.07,4.8,0,.03);for(let i=0;i<9;i++)K.bev(M.ebony,16.18,.56,-2+i*.5,.03,.86,.4,0,.012);K.bar([16.08,.22,-2.3],[16.08,.22,2.3],.025,M.brassOld,8)
   for(let j=0;j<3;j++)K.bev(M.teak,17.84,1.2+j*.42,0,.26,.04,3.6,0,.01);K.bev(M.mirror,17.97,1.7,0,.02,1.2,3.4,0,.004);for(const w of [-1.8,1.8])K.bev(M.teak,17.84,1.3,w,.3,2.5,.07,0,.015);PB(M.teak,17.76,.48,0,.42,.96,3.7,true,0,0,.02)
   for(let i=0;i<26;i++){const j=i%3,w=-1.6+((i*.618)%1)*3.2,m=[M.bottleGreen,M.bottleAmber,M.enamel][i%5%3],h=.2+.08*(i%2);Smash.soft('bottle',()=>{geo(new T.CylinderGeometry(.036,.038,h,10),m,17.8+.05*sin(i*3),1.22+j*.42+h/2,w);geo(new T.CylinderGeometry(.012,.028,.09,8),m,17.8+.05*sin(i*3),1.22+j*.42+h+.045,w)},'glass')}
   for(const s of ends){K.bev(M.teak,15.7,1.35,s*2.7,.13,2.7,.13,0,.02);solid(15.7,1.35,s*2.7,.16,2.7,.16,0,'wood');for(const k of [.55,1.5]){const u=15.62,w=s*k;K.dec(new T.CylinderGeometry(.17,.17,.07,18),M.velvetGreen,u,.76,w);K.bar([u,.02,w],[u,.73,w],.022,M.brassOld,7);K.dec(new T.CylinderGeometry(.05,.19,.05,16),M.brassOld,u,.03,w)}}
   for(let j=0;j<7;j++){const g=new T.BoxGeometry(.62,.09,6.5,5,1,44),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i);p.setXYZ(i,x+(x<-.28?.09*sin(z*37+j)+.06*sin(z*91):0),y+.02*sin(z*53+j*3)+.02*sin(x*41+z*11),z+(abs(z)>3.2?.08*sin(x*31+j*5):0))}g.computeVertexNormals();const u=15.45+j*.41,o=geo(t.lay(g,u,3,0,0,.8),M.thatch,u,2.68+j*.052,0);o.rotation.z=.26}
   {const g=new T.PlaneGeometry(.035,.5,1,3);g.translate(0,-.25,0);const l=[];for(let i=0;i<1500;i++){const j=(rnd()*8)|0,edge=i%3===0,u=edge?15.2+rnd()*2.9:15.18+j*.41,w=edge?(rnd()<.5?-1:1)*(3.22+.05*rnd()):-3.25+rnd()*6.5;l.push([u,2.74+(u-15.2)*.13+.03*rnd(),w,.7+.6*rnd(),edge?(rnd()-.5)*.8:PI/2+(rnd()-.5)*.9,(rnd()-.5)*.5,(edge?0:.35)+(rnd()-.5)*.6])}K.many(g,M.straw,l,true)}
   solid(16.75,2.86,0,2.8,.24,6.2,0,'wood');for(const w of [-2.7,0,2.7])K.bar([15.3,2.56,w],[18,2.9,w],.05,M.teak,7)
   for(let i=0;i<9;i++){const w=-2.6+i*.65;bulbSmall(15.36,2.45-.12*sin((i+.5)*PI/3)**2,w)}curve([...Array(10)].map((_,i)=>[15.36,2.52-.14*sin(i*PI/3)**2,-2.9+i*.645]),.007,M.cable,40,4);bulb(16.6,2.35,0,'warm',9,1.2)
   vines(15.4,2.72,1.7,1,1.2,-PI/2);vines(15.4,2.72,-2.2,.8,1,-PI/2)}
  function bulbSmall(u,y,w){K.ball(M.lampWarm,[u,y,w],.035,8);if((w*10|0)%3===0)K.glow('warm',u,y,w)}
 }
 return {info,levels,spawns,build}
})()
