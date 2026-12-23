// 2.26: the Drydock, 36 x 56 m, for 2v2. The Halcyon Star, on her blocks in an
// emptied dock at sunset, half cut up for scrap. Three heights, all joined:
//  deep   the dock floor, wet and dark, under the whole length of the ship
//  middle the quays on both sides, and through the hold by way of two holes torn
//         in her plates on each side
//  high   the deck, reached by gangways from the quays and by stairs in the hold
// Both ends are the same. u runs across, w from end to end; heights in metres.
const Drydock=(()=>{
 const UP=3.2,DEEP=-2.6,QW=9
 // Half her breadth at the height of the deck, at the hold's floor and at the keel.
 const taper=(w,full,end)=>{const a=abs(w);return a<=full?1:a>=end?0:Math.sqrt(max(0,1-((a-full)/(end-full))**2))}
 const beam=w=>5.1*taper(w,12.5,19.8),bilge=w=>4.7*taper(w,11,18.6),keel=w=>3.4*taper(w,9.5,16.6)
 const inside=(u,w)=>abs(u)<beam(w)-.05
 const levels=mapLevels([
  // the quays, and the aprons at both ends
  {u0:-18.5,u1:18.5,w0:-28.5,w1:28.5,h:0,once:true,cut:(u,w)=>abs(u)<QW&&abs(w)<20.5},
  // the dock floor, with a ramp down each side of both ends
  {u0:-QW,u1:QW,w0:-20.5,w1:20.5,h:DEEP,once:true},
  {u0:-QW,u1:-5.6,w0:14.5,w1:20.5,ax:'w',h:DEEP,h2:0},{u0:5.6,u1:QW,w0:14.5,w1:20.5,ax:'w',h:DEEP,h2:0},
  // the hold, and the planks out through the holes in her side
  {u0:-4.85,u1:4.85,w0:-13,w1:13,h:0,once:true},
  {u0:-QW-.1,u1:-4.6,w0:8.1,w1:9.9,h:0},{u0:4.6,u1:QW+.1,w0:5.1,w1:6.9,h:0},
  // the deck, open over the hold at the two hatches
  {u0:-5.1,u1:5.1,w0:-19.6,w1:19.6,h:UP,once:true,cut:(u,w)=>!inside(u,w)||abs(u)<2.5&&abs(w)>4.4&&abs(w)<11.2},
  {u0:2.72,u1:4.78,w0:7.7,w1:10.3,h:UP+.13},
  // stairs out of the hold; gangways up from the quays
  {u0:-2.4,u1:-1,w0:5.6,w1:11.2,ax:'w',h:0,h2:UP},
  {u0:-12.6,u1:-5,w0:-1,w1:1,ax:'u',h:0,h2:UP,once:true},{u0:5,u1:12.6,w0:-1,w1:1,ax:'u',h:UP,h2:0,once:true}])
 const info={name:'Drydock',best:'2v2',light:.21,end:26.6,blocks:[3,4],light3:[-3.2,9.4],zone:{u:0,w:0,r:2.4,h:0},stage:{u:1.6,w:-3.2,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}}
 const spawns=[[-2.4,26.2],[2.4,26.2],[-9,25.8],[9,25.8]]

 function build(t0){
  GrandKit.materials(t0.M)
  const t=GrandKit.tools(t0),{X,Y,Z,M,K,P,PB,solid,geo,sheet,wallRun,flight,plant,patch,onFloor,heap,curve,chain,barrel,drums,crates,crate,trash,tanks,locker,bin,boxes,pallet,reel,container,tires}=t
  const ends=[-1,1]
  const bulb=(u,y,w,kind='sodium',reach=9,power=1)=>{K.ball(kind==='cool'?M.bulb:kind==='sodium'?M.sodiumBulb:M.lampWarm,[u,y,w],.06,10);K.glow(kind,u,y,w);lamps.push(new V(X+u,Y+y,Z+w));K.bulbs.push({x:X+u,y:Y+y,z:Z+w,cool:kind==='cool',reach,power})}

  // ---------- the dock itself
  for(const k of ends)sheet(M.quay,k<0?-18:QW,k<0?-QW:18,-28,28,0)
  for(const s of ends)sheet(M.quay,-QW,QW,s>0?20.5:-28,s>0?28:-20.5,0)
  sheet(M.dockFloor,-QW,QW,-20.5,20.5,DEEP)
  // Its walls go down in steps, as dock walls do, with a stone lip on top.
  for(const k of ends){
   for(let i=0;i<8;i++){const w=-17.94+i*5.125;PB(M.dockWall,k*(QW+.25),DEEP/2-.02,w,.5,-DEEP,5.12,true,0,0,.03);K.bev(M.concrete,k*(QW+.12),-.09,w,.62,.2,5.09,0,.035)
    K.bev(M.dockWall,k*(QW-.13),DEEP+.35,w,.28,.7,5.1,0,.03);K.wall(M.slime,k*(QW-.275),DEEP+.36,w,5.1,.72,-k*PI/2);K.wall(M.slime,k*(QW-.012),DEEP/2-.4,w,5.12,1.8,-k*PI/2);K.wall(M.rustRun,k*(QW-.02),-1,w+1.2,2,1.7,-k*PI/2)}
   solid(k*(QW-.13),DEEP+.3,0,.28,.6,28.8)
   // Fenders, ladders and mooring rings along the walls.
   for(const w of [-12.5,-3.6,3.6,12.5]){const a=k>0?-PI/2:PI/2;K.ladder(k*(QW-.06),DEEP,-.02,w,a,.42,M.metal);K.dec(new T.TorusGeometry(.16,.03,8,20),M.metal,k*(QW-.06),-.55,w+1.5).rotation.y=PI/2}
   for(const w of [-10,-1.8,1.8,10])tyreHang(k*(QW-.18),-1.15,w)}
  for(const s of ends){PB(M.dockWall,0,DEEP/2-.02,s*20.72,11.2,-DEEP,.45,true,0,0,.03);K.wall(M.slime,0,DEEP/2-.4,s*20.485,11.1,1.8,s>0?PI:0);K.bev(M.concrete,0,-.09,s*20.62,11.1,.2,.66,0,.035)
   // The ramps down, ribbed so trucks could hold on them.
   for(const k of ends){const L=hypot(6,DEEP),a=Math.atan2(-DEEP,6),u=k*7.3,o=K.bev(M.dockFloor,u,DEEP/2-.13,s*17.5,3.4,.26,L,0,.02);o.rotation.set(-s*a,0,0,'YXZ')
    for(let i=0;i<14;i++){const v=(i+.5)/14,b=K.bev(M.concrete,u,DEEP*(1-v)+.005,s*(14.5+6*v),3.3,.025,.09,0,.008);b.rotation.set(-s*a,0,0,'YXZ')}
    for(let i=0;i<8;i++){const v=(i+.5)/8,h=DEEP*(1-v)-.14;solid(u,(DEEP-.2+h)/2,s*(14.5+6*v),3.4,h-DEEP+.2,.75)}
    // The ramp's open side: a wall that falls with it.
    const sh=new T.Shape([[0,DEEP],[6,DEEP],[6,.02],[0,DEEP+.02]].map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false});g.translate(0,0,-.1);const o2=geo(t.lay(g,k*5.55,0,0),M.dockWall,k*5.55,0,s*14.5,-s*PI/2);void o2
    K.rail([k*5.55,-.9,s*18.5],[k*5.55,-.02,s*20.4],1,M.rail,1)}}
  // Rails and tracks down the quays; bollards with rope to the ship.
  for(const k of ends){for(const d of [10.6,12.4]){K.bev(M.metal,k*d,.02,0,.09,.07,41,0,.015);K.wall(M.rustRun,0,0,0,.001,.001);K.floor(M.grimeRun,k*d,0,.6,41,0,.011)}
   for(const w of [-16.5,-7,7,16.5]){bollard(k*9.75,w);const bw=Math.sign(w)*(abs(w)>10?18.2:11.6),bu=k*(beam(bw)-.05);curve([[k*9.75,.36,w],[k*(9.75+abs(bu))/2,abs(w)>10?1.4:1.5,(w+bw)/2],[bu,UP+.75,bw]],.035,M.rope,16,6)}
   for(let w=-26;w<27;w+=2.6)K.bev(M.yellowPaint,k*9.42,.006,w,.14,.014,1.5,0,.003)}

  // ---------- the ship
  // Lofted from three ribs of numbers, plate by plate, so the holes are real
  // holes: any plate whose middle falls in one is left out, its torn edge bent.
  const holes=[];for(const s of ends){holes.push({k:-1,w:s*9,h:1.25,rw:1.35,rh:1.5},{k:1,w:s*6,h:1.25,rw:1.35,rh:1.5})}
  const prof=(w,y)=>{ // half breadth at a height
   const a=keel(w),b=bilge(w),c=beam(w);if(y<=-.62)return a;if(y<0)return mix(a,b,Math.sin((y+.62)/.62*PI/2));return mix(b,c,y/UP)}
  const lift=w=>{const e=smooth((abs(w)-11.5)/8);return -.68+1.5*e*e} // the keel rises at the ends
  const HS=[-.68,-.5,-.25,0,.35,.7,1.05,1.4,1.75,2.1,2.45,2.8,UP,UP+.35,UP+.72,UP+1.05],WS=[];for(let w=-19.8;w<=19.81;w+=.4)WS.push(w)
  const skin=(mat,test,inner=0)=>{for(const k of ends)for(let z=0;z<9;z++){const pos=[],w0=z*11,quad=[]
   for(let i=w0;i<Math.min(w0+11,WS.length-1);i++)for(let j=0;j<HS.length-1;j++){const wa=WS[i],wb=WS[i+1],ya=HS[j],yb=HS[j+1],wm=(wa+wb)/2,ym=(ya+yb)/2;if(!test(ym,wm))continue
     const hole=holes.find(o=>o.k===k&&((wm-o.w)/o.rw)**2+((ym-o.h)/o.rh)**2<1+.22*sin(Math.atan2(ym-o.h,wm-o.w)*5+o.w));if(hole)continue
     const pt=(w,y)=>{const yy=Math.max(y,lift(w));let u=prof(w,y)+(y>UP?.06*(y-UP):0)-inner;const n=holes.find(o=>o.k===k&&((w-o.w)/o.rw)**2+((y-o.h)/o.rh)**2<1.75);if(n&&y>-.2){const d=sqrt(((w-n.w)/n.rw)**2+((y-n.h)/n.rh)**2);u+=.26*max(0,1.32-d)*sin(w*9+y*7)}return [k*max(.02,u),yy,w]}
     quad.push([pt(wa,ya),pt(wb,ya),pt(wb,yb),pt(wa,yb)])}
   if(!quad.length)continue
   for(const [a,b,c,d] of quad)for(const p of k>0!==!!inner?[a,c,b,a,d,c]:[a,b,c,a,c,d])pos.push(...p)
   const wc=(WS[w0]+WS[Math.min(w0+11,WS.length-1)])/2,uc=k*3.5;for(let i=0;i<pos.length;i+=3){pos[i]-=uc;pos[i+2]-=wc}
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g=U.mergeVertices(g,.001);g.computeVertexNormals();g=g.toNonIndexed();const uv=[],p=g.attributes.position;for(let i=0;i<p.count;i++)uv.push((p.getZ(i)+wc)/4.6,(p.getY(i)+(abs(p.getY(i))<-1?0:0))/4.6);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo(g,mat,uc,0,wc)}}
  skin(M.hullRed,y=>y<.6);skin(M.hullTop,(y,w)=>y>.6&&(y<UP||abs(w)>1.15));skin(M.hullIn,(y,w)=>y>0&&y<UP&&abs(w)<13.2,.1);skin(M.shipWhite,(y,w)=>y>UP&&abs(w)<19.2&&abs(w)>1.15,.07)
  skin(M.shade,(y,w)=>y<UP+1&&(y<UP||abs(w)>1.15),.27)
  // Torn lips round the holes: strips of plate curled in and out.
  for(const o of holes)for(let i=0;i<22;i++){const a=i/22*TAU,r2=1+.09*sin(a*5+o.w),w=o.w+cos(a)*o.rw*r2,y=o.h+sin(a)*o.rh*r2;if(y<.12)continue;const u=o.k*(prof(w,y)-.03),c=K.dbev(i%3?M.hullTop:M.primer,u+o.k*(.06+.1*abs(sin(i*2.3))),y-.1*sin(a),w-.1*cos(a),.03,.2+.14*abs(sin(i*4)),.3,0,.006);c.rotation.set(a-PI/2,o.k*(.5+.5*sin(i*3.1)),.5*sin(i*1.7),'YXZ')}
  // A flat belt of white at the sheer, the waterline, a rubbing strake.
  for(const k of ends)for(let i=0;i<WS.length-1;i++){const a=WS[i],b=WS[i+1];if(beam(a)<.3||beam(b)<.3)continue;K.bar([k*(beam(a)+.03),UP-.05,a],[k*(beam(b)+.03),UP-.05,b],.06,M.hullTop,6);if(abs((a+b)/2)>1.15)K.bar([k*(beam(a)+.075),UP+1.06,a],[k*(beam(b)+.075),UP+1.06,b],.045,M.shipWhite,6)}
  for(const k of ends)for(const e of ends){K.sbar([k*5.12,UP-.1,e*1.2],[k*5.12,UP+1.25,e*1.2],.06,M.yellow,10);solid(k*4.98,UP+.52,e*1.35,.2,1.05,.34,0,'metal')}
  for(const s of ends){const u=5.02;K.wall(M.shipName,-u*1.004,2.35,s*3.8,5.4,1.35,-PI/2);K.wall(M.shipName,u*1.004,2.35,s*11,4.2,1.05,PI/2);for(const k of ends){K.wall(M.draft,k*(prof(12.4,.9)+.02),.9,s*12.4,.5,2,k*PI/2);for(let i=0;i<5;i++)K.wall(M.fouling,k*(prof(2+i*2.6,.15)+.02),.05,s*(1.6+i*2.7),2.5,.9,k*PI/2);for(let i=0;i<4;i++)K.wall(M.rustRun,k*(prof(2+i*3,2)+.035),1.95,s*(1.5+i*3.4),2.4,1.7,k*PI/2)}}
  // Her keel plate, seen from below, and weed on it.
  for(let i=0;i<20;i++){const w=-14.25+i*1.5,b=keel(w);if(b<.3)continue;K.bev(M.hullRed,0,-.7+max(0,lift(w)+.68),w,b*2,.1,1.52,0,.02)}
  for(const k of ends)for(const w of [-6,-2,2,6])K.bar([k*2.9,-.72,w-1.9],[k*2.9,-.72,w+1.9],.05,M.hullRed,6)
  // Solid: her sides in short lengths with the holes left open, floor and deck.
  for(const k of ends)for(let w=-19.4;w<19.5;w+=.8){const c=w,b=beam(c);if(b<.5)continue;const slope=(beam(c+.4)-beam(c-.4))/.8,a=k*Math.atan(slope),hole=holes.find(o=>o.k===k&&abs(c-o.w)<o.rw-.1),u=k*(b-.12),len=.84*hypot(1,slope)
   const seg=(lo,hi)=>solid(u,(lo+hi)/2,c,.2,hi-lo,len,a,'metal')
   if(hole){seg(2.62,UP+1.05);seg(-.62,-.12)}else if(abs(c)<1.2)seg(-.62,UP-.02);else if(abs(c)<13.4)seg(-.62,UP+1.05);else seg(lift(c),UP+1.05)}
  for(let i=0;i<18;i++){const w=-12.75+i*1.5;solid(0,-.17,w,bilge(w)*2+.1,.34,1.5,0,'metal');K.bev(M.deckPlate,0,-.06,w,bilge(w)*2-.02,.12,1.49,0,.012)}
  for(const s of ends)for(let i=0;i<4;i++){const w=s*(14.2+i*1.5),b=min(keel(w)+.6,bilge(w));if(b>.5)solid(0,(lift(w)+.9)/2+.0,w,b*2,.9-lift(w),1.5,0,'metal')}

  // ---------- the hold
  // Bulkheads close it off fore and aft; frames down both sides; beams above.
  for(const s of ends){PB(M.hullIn,0,UP/2,s*13.15,9.6,UP,.16,true,0,0,.01);for(let i=0;i<8;i++)K.bev(M.hullIn,-3.9+i*1.12,UP/2,s*13.02,.07,UP-.1,.12,0,.01);K.bev(M.hullIn,0,1.7,s*13,9.3,.09,.16,0,.01)
   hatchDoor(2.6,s*13.05,s)}
  for(const k of ends)for(let w=-12;w<=12;w+=1.2){if(holes.some(o=>o.k===k&&abs(w-o.w)<o.rw+.15))continue;const pts=[.02,.8,1.6,2.4,UP-.1].map(y=>[k*(prof(w,y)-.2),y,w]);for(let i=0;i<4;i++){const [a,b]=[pts[i],pts[i+1]],o=K.bev(M.hullIn,(a[0]+b[0])/2,(a[1]+b[1])/2,w,.2,b[1]-a[1]+.02,.05,0,.008);o.rotation.z=-Math.atan2(b[0]-a[0],b[1]-a[1])}K.bev(M.hullIn,k*(prof(w,1)-.31),1.6,w,.03,3.1,.16,0,.006)}
  for(const k of ends)for(const y of [1.05,2.1])for(let w=-12;w<12;w+=1.2){if(holes.some(o=>o.k===k&&abs(w+.6-o.w)<o.rw+.8))continue;K.bev(M.hullIn,k*(prof(w+.6,y)-.17),y,w+.6,.14,.04,1.2,0,.006)}
  // Deck slabs: solid everywhere but over the hatches.
  const over=(w0,w1,hatch)=>{const dw=hatch?.8:abs(w0+w1)>28?.2:.8;for(let w=w0;w<w1-.01;w+=dw){const c=w+dw/2,b=min(beam(w),beam(w+dw))-.03;if(b<.3)continue;if(hatch)for(const k of ends){const wd=b-2.5;K.bev(M.deckPlate,k*(2.5+wd/2),UP-.05,c,wd,.1,dw,0,.004);solid(k*(2.5+wd/2),UP-.1,c,wd,.2,dw,0,'metal')}else{geo(t.lay(new T.BoxGeometry(b*2,.1,dw),0,UP-.05,c),M.deckPlate,0,UP-.05,c);solid(0,UP-.1,c,b*2,.2,dw,0,'metal')}}}
  over(-19.6,-11.2);over(-11.2,-4.4,true);over(-4.4,4.4);over(4.4,11.2,true);over(11.2,19.6)
  for(let w=-12.6;w<=12.7;w+=1.4){const open=abs(w)>4.4&&abs(w)<11.2;for(const k of ends){if(open)K.bev(M.hullIn,k*3.65,UP-.24,w,2.2,.26,.08,0,.01);else if(k>0)K.bev(M.hullIn,0,UP-.24,w,9.4,.26,.08,0,.01)}}
  for(const k of ends)K.bev(M.hullIn,k*2.6,UP-.28,0,.12,.36,25.6,0,.015)
  // Pillars, ladders up through the hatches, coamings to lean on.
  for(const s of ends){for(const k of ends)for(const w of [3.6,11.7]){K.sbar([k*2.6,0,s*w],[k*2.6,UP-.4,s*w],.09,M.hullIn,12);solid(k*2.6,UP/2,s*w,.2,UP,.2,0,'metal');K.bev(M.hullIn,k*2.6,.04,s*w,.4,.08,.4,0,.01)}
   flight({a:[-1.7,s*5.6],b:[-1.7,s*11.2],h0:0,h1:UP,wide:1.4,mat:M.deckPlate,open:true,rise:.2,stringer:M.yellow,kind:'metal'})
   // Rails down the open side of the stair.
   for(const x of [-.98]){const n=6;for(let i=0;i<=n;i++){const v=i/n;K.bar([x,v*UP,s*(5.6+5.6*v)],[x,v*UP+1,s*(5.6+5.6*v)],.02,M.rail,6)}for(const h of [.55,1])K.bar([x,h,s*5.6],[x,UP+h,s*11.2],.022,M.rail,6)}
   for(const k of ends){const u=k*2.55;K.bev(M.yellow,u,UP+.28,s*7.8,.12,.56,6.9,0,.02);solid(u,UP+.28,s*7.8,.14,.56,6.9,0,'metal');K.bev(M.hazard,u,UP+.6,s*7.8,.2,.06,6.95,0,.012)}
   K.bev(M.yellow,0,UP+.28,s*4.4,5.2,.56,.12,0,.02);solid(0,UP+.28,s*4.4,5.2,.56,.14,0,'metal');K.bev(M.yellow,.8,UP+.28,s*11.25,3.4,.56,.12,0,.02);solid(.8,UP+.28,s*11.25,3.4,.56,.14,0,'metal')
   // Hatch covers slid half off and left on the deck.
   K.bev(M.hullTop,3.75,UP+.065,s*9,2.05,.13,2.6,0,.03);for(const k of ends)K.bev(M.primer,3.75+k*.6,UP+.15,s*9,.09,.05,2.5,0,.01)
   // Cargo left in the hold: cover to cross behind.
   Smash.soft('crate',()=>{PB(M.wood,3.3,.55,s*3.1,1.5,1.1,1.1,true,.1*s,0,.03);strap(3.3,.55,s*3.1,1.5,1.1,1.1,.1*s)});Smash.soft('crate',()=>PB(M.wood,3.45,1.42,s*3.15,1,.64,.9,true,-.1*s,0,.03))
   Smash.soft('crate',()=>{PB(M.wood,-3.4,.5,s*4.1,1.3,1,1.3,true,-.12*s,0,.03);strap(-3.4,.5,s*4.1,1.3,1,1.3,-.12*s)})
   Smash.soft('crate',()=>{PB(M.wood,.9,.45,s*9.2,1.4,.9,1.1,true,.3*s,0,.03);strap(.9,.45,s*9.2,1.4,.9,1.1,.3*s)});barrelRow(4.1,s*10.6);tarpHeap(-3.8,s*11.9,s)
   K.floor(M.oil,1.4,s*5.4,2.4,2,s,.014);K.floor(M.wet,-.4,s*7.4,3.4,2.6,.4,.013);K.floor(M.oil,-3,s*1.6,1.8,1.6,2,.014);K.floor(M.puddle,1.4,s*7.4,2.6,2,.9,.016);K.floor(M.litter,3.6,s*8,1.6,3,0,.013)
   for(const k of ends){bulb(k*4.1,2.62,s*12.2,'sodium',8,.9);K.bar([k*4.1,2.95,s*12.2],[k*4.1,2.68,s*12.2],.012,M.cable,4);cage(k*4.1,2.62,s*12.2)}
   chain([1.7,UP-.35,s*3.6],[2.2,.7,s*3.7],.02,.1);chain([-4.3,2.6,s*6.4],[-4.2,2.5,s*8],.35,.08)}
  bulb(0,2.62,1.9,'sodium',9,1.1);cage(0,2.62,1.9);bulb(0,2.62,-1.9,'sodium',9,1.1);cage(0,2.62,-1.9)
  // The engine they lifted out and never got off the ship: the middle's cover.
  engine(0,0)

  // ---------- on deck
  // The house amidships closes the long view from bow to stern.
  {const H=2.5,y=UP;for(const s of ends){wallRun({a:[-3.4,s*3.1],b:[3.4,s*3.1],y0:y,y1:y+H,t:.14,front:M.shipWhite,back:M.shipWhite,edge:M.shipWhite,plain:M.shipWhite,kind:'metal',holes:[{s:1.2,w:.95,h:2,kind:'door'},{s:3.9,w:.55,h:.55,y:1.2,kind:'arch'},{s:5.4,w:.55,h:.55,y:1.2,kind:'arch'}]})
    for(const u of [.5,2]){const g=new T.TorusGeometry(.3,.045,8,24);K.dec(g,M.brassOld,u,y+1.47,s*3.19);K.dec(new T.CircleGeometry(.28,20),M.dirtyPane,u,y+1.47,s*3.18,s>0?0:PI)}
    K.wall(M.rustRun,1.2,y+.7,s*3.19,3.6,1.3,s>0?0:PI);K.wall(M.rustRun,-2.6,y+1.6,s*3.19,1.4,1.5,s>0?0:PI);wallRun({a:[s*3.4,-3.1],b:[s*3.4,3.1],y0:y,y1:y+H,t:.14,front:M.shipWhite,back:M.shipWhite,edge:M.shipWhite,plain:M.shipWhite,kind:'metal',holes:[{s:1.5,w:.55,h:.55,y:1.2,kind:'arch'},{s:3.1,w:1.1,h:2,kind:'door'},{s:4.7,w:.55,h:.55,y:1.2,kind:'arch'}]})
    lifebuoy(-1.1,y+1.5,s*3.22,s);K.fixture(-.35,y+2.2,s*3.18,s>0?0:PI,'warm',.6)}
   PB(M.shipWhite,0,y+H+.08,0,7.2,.16,6.6,true,0,0,.04);K.bev(M.shipWhite,0,y+H+.2,0,7.3,.06,6.7,0,.02);for(const s of ends){K.rail([-3.5,y+H+.2,s*3.2],[3.5,y+H+.2,s*3.2],.9,M.shipWhite,1.4);K.rail([s*3.5,y+H+.2,-3.2],[s*3.5,y+H+.2,3.2],.9,M.shipWhite,1.4)}
   // Wheel, chart table and a dead radio inside; bridge and funnel above.
   PB(M.teak,0,y+.45,0,1.5,.9,.7,true,.08,0,.03);onFloor(y+.1,()=>{K.floor(M.litter,.6,1.2,2.6,2,.4,.013);K.floor(M.dust,-1,-1,4,4,0,.012)});K.dbev(M.paper,.1,y+.91,0,.9,.006,.6,.2,.002)
   K.bev(M.shipWhite,0,y+H+.95,0,3.8,1.5,2.6,0,.08);for(const s of ends){K.bev(M.glass,0,y+H+1.25,s*1.31,3.3,.62,.03,0,.01);for(let i=0;i<4;i++)K.bev(M.shipWhite,-1.1+i*.75,y+H+1.25,s*1.33,.07,.66,.03,0,.01);K.bev(M.glass,s*1.91,y+H+1.25,0,.03,.62,2.1,0,.01);K.wall(M.rustRun,.3,y+H+.6,s*1.32,3.4,1,s>0?0:PI)}
   const f=new T.CylinderGeometry(.62,.72,2,28);f.scale(.82,1,1.25);geo(t.lay(f,0,y,0),M.hullRed,0,y+H+2.6,0);const top=new T.CylinderGeometry(.66,.64,.5,28);top.scale(.82,1,1.25);geo(t.lay(top,0,y,0),M.soot,0,y+H+3.6,0);const bd=new T.CylinderGeometry(.66,.68,.3,28);bd.scale(.82,1,1.25);geo(t.lay(bd,0,y,0),M.shipWhite,0,y+H+2.9,0)
   K.bar([1.3,y+H+1.7,0],[1.3,y+H+5.4,0],.05,M.shipWhite,8,.03);K.bar([.5,y+H+4.4,0],[2.1,y+H+4.4,0],.025,M.shipWhite,6);K.glow('red',1.3,y+H+5.45,0);for(const s of ends){K.sag([1.3,y+H+5.2,0],[0,y+1.1,s*18.4],.35,.012,M.wire);K.sag([1.3,y+H+4.8,0],[0,y+.9,s*13],.25,.01,M.wire)}}
  for(const s of ends){onFloor(UP+.1,()=>{
    K.floor(M.oil,-3.6,s*6.6,1.7,1.5,1,.013);K.floor(M.puddle,1.2,s*13.4,2.4,1.8,.6,.015);K.floor(M.litter,-3.7,s*10,1.6,2.6,0,.013);K.floor(M.puddle,3.6,s*5.4,1.5,2.2,.2,.015)})
   // Winch and windlass, vents, coils of rope.
   winch(0,s*14.6,s);for(const k of ends){ventCowl(k*4.1,s*12.6,k,s);ventCowl(k*2.2,s*16.9,-k,s);bitts(k*3.7,s*14.9);ropeCoil(k*2.7,s*12.9,UP)}
   PB(M.primer,-4.3,UP+.5,s*7.6,.95,1,1.7,true,0,0,.04);for(const x of ends)K.bev(M.hullIn,-4.3+x*.3,UP+.5,s*7.6,.06,1.03,1.74,0,.01)
   // Bow and stern railings above the bulwark; a flagstaff with nothing on it.
   K.bar([0,UP,s*18.9],[0,UP+2.6,s*19.7],.03,M.shipWhite,7);bulb(0,UP+2.3,s*15.8,'sodium',8,1);K.bar([0,UP,s*15.8],[0,UP+2.3,s*15.8],.045,M.shipWhite,8);solid(0,UP+1.1,s*15.8,.12,2.2,.12,0,'metal')}

  // ---------- gangways and planks
  for(const k of ends){const a=[k*12.6,0],b=[k*5,0];flight({a,b,h0:0,h1:UP,wide:1.9,mat:M.galv,open:true,rise:.2,stringer:M.yellow,kind:'metal'})
   for(const s of ends){const n=6;for(let i=0;i<=n;i++){const v=i/n,u=k*(12.6-7.6*v);K.bar([u,v*UP,s*1.02],[u,v*UP+1,s*1.02],.022,M.rail,6)}for(const h of [.55,1])K.bar([k*12.6,h,s*1.02],[k*5,UP+h,s*1.02],.024,M.rail,6)}
   // Trestles that carry it over the trench.
   for(const u of [6.9]){for(const s of ends){K.sbar([k*u,DEEP,s*1.2],[k*u,1.95,s*.9],.07,M.steel,8);solid(k*u,-.4,s*1.05,.16,4.4,.16,0,'metal')}K.bar([k*u,-1.6,-1.15],[k*u,.8,.95],.035,M.steel,6);K.bar([k*u,-1.6,1.15],[k*u,.8,-.95],.035,M.steel,6)}
   // Bulwark cut away where the gangway lands.
   K.bev(M.galv,k*5.05,UP+.02,0,.7,.05,2,0,.01)}
  for(const s of ends)for(const [k,w] of [[-1,9],[1,6]]){const u=k*6.85;for(let i=0;i<5;i++)K.bev(M.timber,u+.04*sin(i*4),-.045,s*(w-.72+i*.36),4.6,.09,.34,.012*sin(i*3),.012);solid(u,-.06,s*w,4.6,.12,1.8,0,'wood');for(const x of [-1.3,1.2])K.bev(M.steel,u+x,-.15,s*w,.12,.12,1.9,0,.01)
   K.sbar([u,DEEP,s*w],[u,-.2,s*w],.08,M.steel,8);solid(u,DEEP/2,s*w,.18,-DEEP,.18,0,'metal');for(const e of ends)K.rail([k*8.9,0,s*w+e*.88],[k*5.4,0,s*w+e*.88],.95,M.rail,1.2)}

  // ---------- under her
  // Keel blocks in three rows, oak on concrete, wedges driven in.
  for(let i=0;i<9;i++){const w=-14+i*3.5,g2=lift(w)-DEEP-.06;if(keel(w)<.4)continue;for(const u of [-2.6,0,2.6]){if(abs(u)>keel(w)-.3)continue;const cut=(i+(u?1:0))%2&&u;block3(u,w,g2,cut)}}
  // Shores holding her upright from the dock walls.
  for(const k of ends)for(const w of [-11.6,-3.6,3.6,11.6]){const a=[k*(QW-.3),-1.9,w],b=[k*(prof(w,.9)+.05),.75,w];K.sbar(a,b,.13,M.timber,10);K.dbev(M.timber,a[0],a[1],w,.2,.5,.5,0,.03);K.dbev(M.timber,b[0],b[1],w,.1,.5,.5,0,.02)}
  K.floor(M.puddle,-6.4,0,3.4,9,.05,.02);K.floor(M.puddle,6.3,-3,3.2,7,.1,.02);K.floor(M.puddle,6.4,7.6,3,6,-.1,.02);K.floor(M.puddle,0,2.4,4,6,.3,.02);K.floor(M.puddle,-6.6,-10,3.2,6,.2,.02);K.floor(M.puddle,.4,-8,3.6,5,1.1,.02)
  for(const s of ends){K.floor(M.puddle,0,s*17.6,8,4.4,0,.021);K.floor(M.grimeRun,-7,s*6,3,9,0,.012);K.floor(M.grimeRun,7,s*4,3,9,0,.012)
   drumsAt(-7.6,s*4.6,DEEP);crateAt(6.9,s*10.6,DEEP,.2*s);crateAt(-6.6,s*13.2,DEEP,-.3*s);sheetPile(7.4,s*1.9,DEEP);heapScrap(-1.4,s*17.8,s)
   for(const k of ends){bulb(k*(QW-.35),-.55,s*7.8,'sodium',9,1);K.dbev(M.metal,k*(QW-.14),-.5,s*7.8,.3,.12,.24,0,.02);cage(k*(QW-.35),-.55,s*7.8);bulb(k*3.3,-1,s*11.4,'cool',7,.45);K.bar([k*3.3,-.7,s*11.4],[k*3.3,-.95,s*11.4],.012,M.cable,4)}
   // Rudder and screw aft, anchors forward: the ship has two ends of her own.
   if(s>0)screw(0,s*17.4);else for(const k of ends)anchor(k*2.6,s*16.6,k)}
  chain([2.6,2.2,-16.9],[4.6,DEEP+.05,-18.2],.5,.16);chain([-2.6,2.2,-16.9],[-4.4,DEEP+.05,-18],.5,.16)

  // ---------- the quays: stacks, sheds, and gates at both ends
  for(const s of ends){
   container(-15.6,s*8.2,0,s>0?M.blue:M.red);container(15.4,s*12.6,0,s>0?M.green:M.orange);container(14.4,s*4.2,PI/2,M.grey)
   // Tall crates on the quay close the line from gate to gate.
   Smash.soft('crate',()=>{PB(M.wood,-12.45,.85,s*9.2,1.7,1.7,1.5,true,.06*s,0,.03);strap(-12.45,.85,s*9.2,1.7,1.7,1.5,.06*s)});Smash.soft('crate',()=>PB(M.wood,-12.4,2.2,s*9.2,1.6,.98,1.2,true,-.05*s,0,.03))
   container(-15.6,s*16,0,M.orange);if(s>0)container(-15.6,s*16,0,M.grey,2.59);else container(-15.6,s*16,0,M.blue,2.59)
   crates(-11.4,s*13.6,3,.2*s);crates(11.8,s*9,2,-.3*s);pallet(-11.6,s*5,.1);tarpHeap(-11.6,s*5,s);sheetPile(11.6,s*16.4,0)
   reel(-13.6,s*3,.4*s);solid(-13.6,.55,s*3,1.3,1.1,1.3);tires(13,s*17.6,4);solid(13,.5,s*17.6,.85,1,.85,0,'rubber');drums(-11.8,s*18.6,[M.drumBlue,M.drumRed,M.drumOlive]);solid(-11.7,.45,s*18.8,1.3,.9,1.2)
   // The dock office wall before the apron: brick, tall windows, wide gates.
   const run=wallRun({blast:{color:0x5e463b},a:[-18,s*22.4],b:[18,s*22.4],y1:4.4,t:.4,front:M.brick,back:M.brick,plain:M.concrete,holes:[{s:5.4,w:2.3,h:2.9,kind:'door'},{s:10.2,w:2.1,h:2.5,kind:'break'},{s:25.8,w:2.1,h:2.5,kind:'break'},{s:30.6,w:2.3,h:2.9,kind:'door'},{s:14.2,w:1.5,h:1.5,y:1.7,kind:'arch'},{s:18,w:1.5,h:1.5,y:1.7,kind:'arch'},{s:21.8,w:1.5,h:1.5,y:1.7,kind:'arch'}]})
   for(let i=0;i<4;i++){K.bev(M.concrete,-13.5+i*9,4.48,s*22.4,8.98,.18,.62,0,.04)}for(const x of [-18,-9.9,-5,5,9.9,18])K.bev(M.brick,x*.985,2.2,s*22.4,.5,4.5,.62,0,.03)
   for(const h of run.holes)if(h.kind==='door'){const u=h.s-18;for(const k of ends)K.bev(M.steel,u+k*(h.w/2+.04),1.45,s*22.4,.12,2.9,.5,0,.015);K.bev(M.steel,u,2.98,s*22.4,h.w+.3,.2,.5,0,.02);K.wall(M.hazard,u,3.2,s*(22.4-.215),h.w+.2,.18,s>0?PI:0);const dw=K.bev(M.shutter,u+(u<0?-1:1)*(h.w*.86),1.45,s*(22.4-.3),h.w,2.8,.07,0,.01);void dw;K.bar([u-(u<0?2.4:1.3),3.1,s*(22.4-.3)],[u+(u<0?1.3:2.4),3.1,s*(22.4-.3)],.03,M.metal,6)}
    else if(h.kind==='arch'){const u=h.s-18;for(let i=1;i<4;i++)K.bar([u-.75+i*.375,1.7,s*22.4],[u-.75+i*.375,3.1,s*22.4],.02,M.metal,4);for(const y of [2.1,2.5])K.bar([u-.75,y,s*22.4],[u+.75,y,s*22.4],.02,M.metal,4);if(u)K.wall(M.dirtyPane,u,2.3,s*22.4,1.4,1.1,0);Smash.fit(run.heavy,h.s-.75,h.s+.75,1.7,3.2,()=>solid(u,2.45,s*22.4,1.5,1.5,.1,0,'metal'))}
    else{for(const e of ends)heap(h.s-18+e*1.1,s*(22.4-.5*e),0,.9,.7,.4,[M.brick,M.concrete],{n:26,solidIt:false,slabs:1})}
   // More that breaks, the same at both ends: boards over the middle window,
   // crates by the gates, and a plaster office wall with glass on the east quay.
   Smash.soft('boards',()=>{for(let i=0;i<5;i++)K.dbev(M.planks,.03*sin(i*3),1.86+i*.29,s*(22.4+.23),1.8,.2,.03,0,.006,.05*sin(i*2.7+s))})
   crates(-14.9,s*20.7,3,.2*s);crates(13.6,s*20.3,3,-.2*s);K.partition([11.3,s*6.9],[14.1,s*6.9],{h:2.4,holes:[{s:1.4,w:1.2,y:1,h:.9,fill:'glass'}]})
   // Blast screens behind the broken openings: no clear line down the quays.
   for(const k of ends){const u=k*7.9,w=s*23.75;K.bev(M.primer,u,1.45,w,3.1,2.9,.07,0,.012);for(let i=0;i<7;i++)K.bev(M.primer,u-1.38+i*.46,1.45,w,.1,2.86,.15,0,.02);for(const y of [.35,2.6])K.bev(M.steel,u,y,w,3.16,.1,.2,0,.015);K.bev(M.hazard,u,2.93,w,3.14,.07,.17,0,.01);for(const e of ends){K.bar([u+e*1.2,0,w+s*.8],[u+e*1.2,1.9,w+s*.06],.04,M.steel,8);K.wall(M.rustRun,u+e*.7,1.5,w-s*.1,1.6,2.4,s>0?PI:0)}solid(u,1.45,w,3.1,2.9,.18,0,'metal')}
   for(const x of [-7.6,-2,2,7.6]){K.wall(M.rustRun,x,2.8,s*(22.4-.21),2,2,s>0?PI:0);K.wall(M.damp,x+1,1.6,s*(22.4+.21),2.6,2.6,s>0?0:PI)}
   K.wall(M.stencil,0,3.62,s*(22.4+.215),3.6,.7,s>0?0:PI,K.st('KEEP CLEAR'));for(const k of ends){K.fixture(k*8,3.3,s*(22.4+.2),s>0?0:PI,'sodium',1);K.fixture(k*15.2,3.3,s*(22.4-.2),s>0?PI:0,'sodium',1)}
   // The apron: a truck bed, pallets, lockers.
   container(15.3,s*25.2,PI/2,s>0?M.red:M.blue);crates(-14.6,s*25.6,3,.1);pallet(4.9,s*25.5,.2,null,'sacks');solid(4.9,.4,s*25.5,1.2,.8,1.2,.2,'sand');pallet(-4.9,s*25.6,-.1);tarpHeap(-4.9,s*25.6,-s)
   K.floor(M.tyre,-5,s*25,2.4,6,.2,.012);K.floor(M.oil,3,s*25.6,2.4,2,1,.013);K.floor(M.puddle,-1.4,s*24.2,3,2.2,.4,.015);K.floor(M.puddle,13.2,s*7.4,2.6,3,.2,.015);K.floor(M.puddle,-13,s*10.6,2,3.4,.2,.015)
   for(const k of ends){K.floor(M.tyre,k*11.5,s*12,2.2,12,0,.012);K.floor(M.oil,k*13,s*1.4,2.4,2,s,.013);K.floor(M.crack,k*13.6,s*14,3,3,s,.014);K.floor(M.litter,k*17,s*20,1.8,3,0,.013);patch(k*17.4,s*20.6,0,7,.6,[['grass_medium_01',6],['fern_02',4]],1);patch(k*17.5,s*2.4,0,6,.5,[['grass_medium_01',6],['fern_02',4]],1);patch(k*9.5,s*13.2,0,4,.35,[['grass_medium_01',6]],1)}}
  // Outer walls: sheet piling and blast walls, with the yard's lights over them.
  for(const k of ends){solid(k*18.15,2,0,.3,4.4,56.6,0,'metal');for(let i=0;i<94;i++){const w=-27.9+i*.6;K.bev(i%7?M.primer:M.grey,k*(18.12+.06*(i%2)),2.05,w,.14,4.1+.16*sin(i*2.1),.58,0,.03)}K.bev(M.steel,k*18.02,3.7,0,.14,.24,56,0,.02);K.bev(M.steel,k*18.02,1.1,0,.14,.2,56,0,.02);for(let i=0;i<9;i++)K.wall(M.rustRun,k*17.94,2.4,-24+i*6,5.8,3,-k*PI/2)}
  for(const s of ends){solid(0,2,s*28.15,36.6,4.4,.3,0,'metal');for(let i=0;i<60;i++){const u=-17.7+i*.6;K.bev(i%9?M.primer:M.grey,u,2.05,s*(28.12+.06*(i%2)),.58,4.1+.14*sin(i*1.7),.14,0,.03)}K.bev(M.steel,0,3.7,s*28.02,36,.24,.14,0,.02);K.wall(M.rustRun,-8,2.4,s*27.94,12,3,s>0?PI:0);K.wall(M.rustRun,8,2.4,s*27.94,12,3,s>0?PI:0);for(const k of ends)K.fixture(k*5.4,3.2,s*27.96,s>0?PI:0,'sodium',1)}
  crane(-13.4,0);sheds();welders();if(K.real)for(const s of ends){locker(17.35,s*22.4,-PI/2);locker(17.35,s*23.2,-PI/2);bin(-17.4,s*24.6,PI/2);trash(-17.3,s*23.4,4);boxes(9,s*27.4,s>0?PI:0);trash(8,s*27.5,3);K.put('hand_truck',-9.4,0,s*27.55,s>0?PI:0,1,-.1);tanks(-8,s*27.4,[[-.2,.1*s],[.15,.05*s],[0,-.25*s]])}
  t.finish()

  // ---------- pieces
  function tyreHang(u,y,w){if(K.real)K.put('old_tyre',u,y,w,PI/2,1.5);else{const g=new T.TorusGeometry(.34,.13,10,22);g.rotateY(PI/2);K.dec(g,M.tire,u,y,w)}K.bar([u,y+.34,w-.1],[u*1.012,-.02,w-.14],.014,M.rope,5);K.bar([u,y+.34,w+.1],[u*1.012,-.02,w+.14],.014,M.rope,5)}
  function bollard(u,w){const g=new T.LatheGeometry([[0,0],[.26,0],[.26,.05],[.16,.1],[.14,.36],[.2,.42],[.24,.5],[.22,.58],[.1,.62],[0,.63]].map(p=>new T.Vector2(...p)),20);geo(t.lay(g,u,0,w),M.metal,u,0,w);solid(u,.3,w,.36,.6,.36,0,'metal');for(let i=0;i<3;i++){const r2=new T.TorusGeometry(.18+.012*i,.032,6,20);r2.rotateX(PI/2+.05*i);K.dec(r2,M.rope,u,.2+i*.06,w)}}
  function cage(u,y,w){for(let i=0;i<5;i++){const a=i/5*TAU;curve([[u,y+.1,w],[u+.09*cos(a),y+.02,w+.09*sin(a)],[u+.06*cos(a),y-.09,w+.06*sin(a)],[u,y-.11,w]],.005,M.metal,8,4)}K.dec(new T.CylinderGeometry(.05,.07,.08,10),M.metal,u,y+.1,w)}
  function strap(u,y,w,a,h,d,r2){for(const k of [-.3,.3]){K.bev(M.metal,u+k*a*cos(r2),y,w-k*a*sin(r2),.06,h+.02,d+.02,r2,.006)}K.wall(M.stencil,u+sin(r2)*(d/2+.012),y+.1,w+cos(r2)*(d/2+.012),a*.6,.18,r2,K.st('TALLIS-4'));K.wall(M.stencil,u-sin(r2)*(d/2+.012),y+.1,w-cos(r2)*(d/2+.012),a*.6,.18,r2+PI,K.st('OKRA LINE'))}
  function barrelRow(u,w){for(let i=0;i<3;i++)barrel(u-.1*(i%2),w-.62+i*.62,[M.drumOlive,M.drumRed,M.drumBlue][i],0);solid(u-.05,.45,w,.62,.9,1.9,0,'metal')}
  function drumsAt(u,w,y){for(const [a,b,m] of [[0,0,M.drumBlue],[.63,.08,M.drumOlive],[.28,.6,M.drumRed]])barrel(u+a,w+b,m,y);solid(u+.3,y+.45,w+.25,1.25,.9,1.15,0,'metal')}
  function crateAt(u,w,y,a){if(K.real){Smash.soft('crate',()=>{crate(u,y+.6,w,1.4,1.2,1.4,a,.11);K.wall(M.stencilDark,u+.713*sin(a),y+.6,w+.713*cos(a),.9,.225,a,K.st('OKRA LINE'))});crate(u+.1,y+1.5,w,.9,.6,.9,a+.4,.08);return}Smash.soft('crate',()=>{PB(M.wood,u,y+.6,w,1.4,1.2,1.4,true,a,0,.03);strap(u,y+.6,w,1.4,1.2,1.4,a)});Smash.soft('crate',()=>PB(M.wood,u+.1,y+1.5,w,.9,.6,.9,true,a+.4,0,.03))}
  function sheetPile(u,w,y){for(let i=0;i<9;i++){const o=K.bev(i%3?M.primer:M.steel,u+.06*sin(i*3),y+.1+i*.06,w+.07*cos(i*5),1.3-.03*i,.045,2.3-.1*(i%3),.05*sin(i*2),.006);void o}for(const e of ends)K.bev(M.timber,u,y+.04,w+e*.7,1.4,.09,.12,0,.01);solid(u,y+.32,w,1.35,.64,2.3,0,'metal')}
  function tarpHeap(u,w,s){const g=new T.BoxGeometry(1.7,1.1,1.5,12,8,12),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),e=(y+.55)/1.1;p.setXYZ(i,x*(1.08-.16*e)+.03*sin(z*13+y*7),y+(y>.5?.07*sin(x*5)+.06*sin(z*6):0),z*(1.08-.16*e)+.03*sin(x*15+y*9))}g.computeVertexNormals();geo(t.lay(g,u,.5,w,0,1.2),M.tarp,u,.53,w,.1*s);solid(u,.53,w,1.65,1.08,1.45,.1*s,'sand');for(const k of ends){curve([[u-.95,.05,w+k*.4],[u-.7,1.02,w+k*.42],[u,1.16,w+k*.4],[u+.7,1.02,w+k*.38],[u+.95,.05,w+k*.42]],.014,M.rope,20,5)}}
  function hatchDoor(u,w,s){const z=w-s*.1;K.bev(M.primer,u,1.05,z,.95,1.95,.08,0,.05);K.bev(M.hullIn,u,1.05,z+s*.02,1.12,2.12,.05,0,.04);const g=new T.TorusGeometry(.17,.02,8,22);K.dec(g,M.brassOld,u,1.1,z-s*.09);for(let i=0;i<3;i++){const a=i*PI/3;K.bar([u-.17*cos(a),1.1-.17*sin(a),z-s*.09],[u+.17*cos(a),1.1+.17*sin(a),z-s*.09],.012,M.brassOld,5)}for(const y of [.45,1.65])for(const k of ends)K.dbev(M.metal,u+k*.46,y,z-s*.05,.16,.07,.06,0,.01)}
  function block3(u,w,h,gap){const y=DEEP;K.bev(M.concrete,u,y+.28,w,1.15,.56,.95,0,.03);K.bev(M.timber,u,y+(h-(gap?.3:0))/2+.28,w,.78,h-(gap?.3:0)-.6,.72,0,.01);let c=y+.56;const lay2=h-.56-(gap?.3:0),n=Math.max(1,Math.round(lay2/.26));for(let i=0;i<n;i++){const hh=lay2/n;K.bev(M.timber,u+.02*sin(i*5+w),c+hh/2,w+.02*cos(i*3+u),i%2?1.05:.86,hh-.012,i%2?.8:1,.03*sin(i*4+w),.02);c+=hh}if(!gap)for(const k of ends){const o=K.bev(M.timber,u+k*.4,c-.02,w,.4,.07,.3,0,.01,k*.12);void o}solid(u,y+h/2,w,1.05,h,.92,0,'wood')}
  function engine(u,w){PB(M.primer,u,.3,w,1.15,.6,2.3,true,.3,0,.05);const at=(x,z)=>[u+x*cos(.3)+z*sin(.3),w-x*sin(.3)+z*cos(.3)];{const [a,b]=at(0,0);K.bev(M.olive,a,.78,b,.82,.42,2.06,.3,.05)}for(let i=0;i<5;i++){const [a,b]=at(0,-.8+i*.4);K.bev(M.steel,a,1.06,b,.6,.2,.32,.3,.03);K.dec(new T.CylinderGeometry(.09,.11,.14,14),M.brassOld,a,1.22,b);const [c,d]=at(.52,-.8+i*.4);curve([[a,1.14,b],[(a+c)/2,1.2,(b+d)/2],[c,1,d],[c,.55,d]],.045,M.hullRed,14,8)}
   {const [a,b]=at(0,-1.24),f=new T.CylinderGeometry(.52,.52,.14,30);f.rotateX(PI/2);K.dec(f,M.metal,a,.56,b,.3);const f2=new T.TorusGeometry(.46,.06,8,30);K.dec(f2,M.steel,a,.56,b,.3)}{const [a,b]=at(-.52,0);K.bar([a+.27*1,.86,b-.9],[a-.3,.86,b+.9],.055,M.galv,10)}solid(u,.6,w,1.2,1.2,2.4,.3,'metal');for(const s of ends)chain([...(p=>[p[0],1.1,p[1]])(at(0,s*.9))],[s*.3,UP-.35,s*.5],0,.1);K.floor(M.oil,u+.3,w+.2,3.4,3.2,.6,.016)}
  function winch(u,w,s){PB(M.primer,u,UP+.14,w,2.3,.28,1.3,true,0,0,.03);const d=new T.CylinderGeometry(.34,.34,1.1,26);d.rotateZ(PI/2);K.dec(d,M.steel,u,UP+.68,w);for(let i=0;i<13;i++){const g=new T.TorusGeometry(.37,.033,6,24);g.rotateY(PI/2);K.dec(g,M.rope,u-.48+i*.08,UP+.68,w)}for(const k of ends){const g=new T.CylinderGeometry(.52,.52,.07,28);g.rotateZ(PI/2);K.dec(g,M.primer,u+k*.6,UP+.68,w);K.bev(M.primer,u+k*.82,UP+.62,w,.24,.72,.7,0,.04);const e=new T.LatheGeometry([[0,0],[.2,0],[.13,.1],[.13,.2],[.22,.32],[0,.32]].map(p=>new T.Vector2(...p)),18);e.rotateZ(-k*PI/2);K.dec(e,M.metal,u+k*.95,UP+.68,w)}solid(u,UP+.6,w,2.2,.8,1.1,0,'metal');void s}
  function ventCowl(u,w,k,s){const y=UP;K.bar([u,y,w],[u,y+.85,w],.15,M.shipWhite,16);curve([[u,y+.8,w],[u,y+1.02,w],[u+.06*k,y+1.16,w+.06*s],[u+.2*k,y+1.22,w+.18*s]],.17,M.shipWhite,12,16);const g=new T.CylinderGeometry(.28,.18,.2,20,1,true);const o=K.dec(g,M.shipWhite,u+.24*k,y+1.24,w+.22*s);o.quaternion.setFromUnitVectors(new V(0,1,0),new V(k,.25,s).normalize());const c=K.dec(new T.CircleGeometry(.2,18),M.soot,u+.24*k,y+1.24,w+.22*s);c.quaternion.setFromUnitVectors(new V(0,0,1),new V(k,.25,s).normalize());solid(u,y+.55,w,.34,1.1,.34,0,'metal')}
  function bitts(u,w){K.bev(M.metal,u,UP+.03,w,.4,.06,.95,0,.015);for(const k of ends){K.bar([u,UP,w+k*.28],[u,UP+.42,w+k*.28],.1,M.metal,14);K.dec(new T.CylinderGeometry(.13,.13,.05,14),M.metal,u,UP+.43,w+k*.28)}solid(u,UP+.22,w,.3,.44,.9,0,'metal')}
  function ropeCoil(u,w,y){for(let i=0;i<4;i++)for(const r2 of [.34,.26]){const g=new T.TorusGeometry(r2-.012*i,.034,6,26);g.rotateX(PI/2);K.dec(g,M.rope,u+.015*sin(i*4),y+.035+i*.06,w+.015*cos(i*3))}}
  function lifebuoy(u,y,w,s){if(K.real){K.put('lifebuoy',u,y+.03,w,s>0?0:PI,.9);return}const g=new T.TorusGeometry(.3,.07,12,30);K.dec(g,M.shipWhite,u,y,w);for(let i=0;i<4;i++){const h=new T.TorusGeometry(.3,.076,12,8,.5);h.rotateZ(i*PI/2+.5);K.dec(h,M.hullRed,u,y,w)}void s}
  function anchor(u,w,k){const y=1.95;K.bar([u*1.0+k*.12,y+.75,w],[u+k*.3,y-.45,w],.07,M.metal,10);const g=new T.TorusGeometry(.5,.075,8,20,PI);g.rotateZ(PI);K.dec(g,M.metal,u+k*.34,y-.1,w,PI/2);for(const e of ends){const p=K.dbev(M.metal,u+k*.36,y+.0,w+e*.5,.08,.34,.2,0,.02);p.rotation.x=e*.5}K.wall(M.rustRun,u+k*.16,y-1.1,w,1.4,1.6,k*PI/2)}
  function screw(u,w){const y=-.75;K.bar([u,y,w-2.4],[u,y,w+.3],.13,M.steel,12);const hub=new T.SphereGeometry(.24,18,12);hub.scale(1,1,1.5);K.dec(hub,M.brassOld,u,y,w+.3);for(let i=0;i<4;i++){const a=i*PI/2+.5,sh=new T.Shape();sh.moveTo(-.1,.15);sh.bezierCurveTo(-.6,.5,-.5,1.25,.05,1.35);sh.bezierCurveTo(.5,1.3,.42,.55,.12,.15);const g=new T.ExtrudeGeometry(sh,{depth:.045,bevelEnabled:true,bevelSize:.02,bevelThickness:.015,bevelSegments:1,curveSegments:12}),p=g.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j),yy=p.getY(j);p.setZ(j,p.getZ(j)+x*.55*(1-yy*.35))}g.computeVertexNormals();g.rotateZ(a);K.dec(g,M.brassOld,u,y,w+.3)}
   PB(M.hullRed,u,-.35,w+1.35,.2,2.6,1.3,true,0,0,.06);solid(u,y,w-.6,.3,.3,2.6,0,'metal');solid(u,y,w+.35,1.6,1.6,.2,0,'metal');K.wall(M.fouling,u+.11,-.8,w+1.35,1.2,1.4,PI/2);K.wall(M.fouling,u-.11,-.8,w+1.35,1.2,1.4,-PI/2)}
  function heapScrap(u,w,s){heap(u,w,DEEP,1.5,1,.8,[M.primer,M.steel,M.hullTop],{n:46,slabs:4});for(let i=0;i<9;i++){const a=i*1.7;K.bar([u+cos(a)*.9,DEEP+.3,w+sin(a)*.5],[u+cos(a+2)*.7,DEEP+.9+.4*abs(sin(i*3)),w+sin(a+2)*.6],.035,i%2?M.primer:M.steel,6)}void s}
  // A tower crane on the west quay's rails, its jib out over the ship.
  function crane(u,w){for(const a of ends)for(const b of ends){PB(M.yellow,u+a*1.4,2.1,w+b*2.2,.34,4.2,.34,true,0,0,.03);K.bev(M.metal,u+a*1.4,.16,w+b*2.2,.5,.32,.9,0,.04)}
   for(const b of ends){K.sbar([u-1.4,.7,w+b*2.2],[u+1.4,3.9,w+b*2.2],.06,M.yellow,8);K.sbar([u+1.4,.7,w+b*2.2],[u-1.4,3.9,w+b*2.2],.06,M.yellow,8)}for(const a of ends){K.sbar([u+a*1.4,3.3,w-2.2],[u+a*1.4,4,w],.05,M.yellow,8);K.sbar([u+a*1.4,3.3,w+2.2],[u+a*1.4,4,w],.05,M.yellow,8)}
   K.bev(M.yellow,u,4.35,w,3.3,.34,4.9,0,.04);const r2=.62;for(const a of ends)for(const b of ends)K.bar([u+a*r2,4.5,w+b*r2],[u+a*r2,15.5,w+b*r2],.07,M.yellow,7);for(let i=0;i<9;i++){const y=4.6+i*1.2,y2=y+1.2,f=i%2?1:-1;for(const e of ends){K.bar([u-f*r2,y,w+e*r2],[u+f*r2,y2,w+e*r2],.032,M.yellow,5);K.bar([u+e*r2,y,w-f*r2],[u+e*r2,y2,w+f*r2],.032,M.yellow,5);K.bar([u-r2,y2,w+e*r2],[u+r2,y2,w+e*r2],.03,M.yellow,5);K.bar([u+e*r2,y2,w-r2],[u+e*r2,y2,w+r2],.03,M.yellow,5)}}K.ladder(u+.3,4.5,15,w+.5,0,.36,M.metal)
   K.bev(M.yellow,u+.9,15,w+.95,1.3,1.5,1.3,0,.06);K.bev(M.glass,u+1.56,15.15,w+.95,.03,.9,1.1,0,.01);K.bev(M.glass,u+.9,15.15,w+1.61,1.1,.9,.03,0,.01);K.bev(M.steel,u,15.75,w,1.7,.3,1.7,0,.04)
   const tip=22;for(const z of [-.45,.45])K.bar([u-7,16.1,w+z],[u+tip,16.1,w+z],.055,M.yellow,6);K.bar([u-1,17.2,w],[u+tip-.6,17,w],.055,M.yellow,6);for(let i=0;i<19;i++){const x=u-.8+i*1.2;for(const z of [-.45,.45]){K.bar([x,16.1,w+z],[x+.6,17.15,w],.026,M.yellow,4);K.bar([x+.6,17.15,w],[x+1.2,16.1,w+z],.026,M.yellow,4)}K.bar([x,16.1,w-.45],[x+1.2,16.1,w+.45],.022,M.yellow,4)}
   for(let i=0;i<3;i++)K.bev(M.concrete,u-6.4+i*.75,15.4,w,.66,1.5,1.3,0,.05);K.bar([u,17.2,w],[u,19.6,w],.08,M.yellow,7);K.bar([u,19.6,w],[u+15,17.1,w],.018,M.wire,4);K.bar([u,19.6,w],[u-6.6,16.2,w],.018,M.wire,4);K.glow('red',u,19.7,w);K.glow('red',u+tip,16.3,w)
   // On the hook: a plate cut from her side, swung out over the deck.
   const hu=u+18.6,hw=w+0;K.bev(M.metal,hu,15.85,hw,.9,.3,1,0,.03);for(const a of [-.14,.14])K.bar([hu+a,15.7,hw],[hu+a*.8,10.6,hw],.016,M.wire,4);K.bev(M.yellow,hu,10.4,hw,.45,.5,.3,0,.05);K.dec(new T.TorusGeometry(.17,.045,8,18,PI*1.45),M.metal,hu,10,hw).rotation.z=-.7;for(const a of ends)chain([hu,9.95,hw],[hu+a*.9,9,hw+.1*a],0,.09);const pl=K.bev(M.hullTop,hu,8.15,hw,2.5,1.8,.06,.35,.01,.06);void pl}
  // Workshops on the east quay and a gantry walk, all beyond reach.
  function sheds(){for(const s of ends){const u=23.4,w=s*13;K.bev(M.grey,u,3.4,w,8,6.8,17,0,.05);for(let i=0;i<15;i++)K.bev(M.primer,u-4.03,3.4,w-7.9+i*1.13,.08,6.7,.16,0,.02);const g=new T.CylinderGeometry(4.3,4.3,17.4,20,1,false,0,PI);g.rotateX(PI/2);g.scale(1,.42,1);g.rotateZ(0);K.dec(g,M.shutter,u,6.7,w,0);for(let i=0;i<4;i++){K.bev(M.glass,u-4.06,5.2,w-6+i*4,.05,1.1,2.4,0,.01);K.glow('warm',u-4.2,5.2,w-6+i*4)}
    const v=-23.2;K.bev(M.brick,v,4,w,7.4,8,15,0,.05);for(let i=0;i<5;i++){K.bev(M.concrete,v+3.72,5.7,w-5.6+i*2.8,.1,2,1.4,0,.02);K.bev(M.glass,v+3.78,5.7,w-5.6+i*2.8,.04,1.8,1.2,0,.01)}for(let i=0;i<4;i++){const sh=new T.Shape([[-1.9,0],[1.9,0],[1.9,.5],[-1.9,1.9]].map(p=>new T.Vector2(...p))),q2=new T.ExtrudeGeometry(sh,{depth:7.6,bevelEnabled:false});q2.translate(0,0,-3.8);q2.rotateY(PI/2);K.dec(t.lay(q2,v,8,w),M.grey,v,8,w-5.6+i*3.75)}
    const cg=new T.CylinderGeometry(.55,.8,11,20);K.dec(t.lay(cg,v,0,0),M.brick,v-1.6,9,s*24.5);K.haze(M.hazeWarm,0,2.6,s*33,60,8,s>0?PI:0)}
   for(const k of ends)K.haze(M.hazeWarm,k*30,3,0,70,9,-k*PI/2);
   for(const s of ends)for(const k of ends){const u=k*16.9,w=s*19.6;K.bar([u,0,w],[u,8.6,w],.1,M.steel,10,.06);solid(u,1.5,w,.24,3,.24,0,'metal');K.bev(M.steel,u,8.65,w,1.5,.1,.14,0,.02);for(const e of [-.5,0,.5])K.flood(u+e,8.85,w,Math.atan2(-k,-s*.7),'sodium',1);K.floor(M.sodium,k*13.6,s*17.6,8,8,0,.02);lamps.push(new V(X+u,Y+8.4,Z+w))}}
  // Somebody left the arc burning on the west side: a point of blue-white
  // light, a stage of planks, bottles, sparks falling into the dock.
  function welders(){for(const s of ends){const u=-5.75,w=s*12.6;K.bev(M.timber,u-.45,1.02,w,.9,.06,2.4,0,.01);for(const e of ends){K.bar([u-.05,1.05,w+e*1.1],[u-.05,3.9,w+e*.9],.014,M.cable,4);K.bar([u-.85,1.05,w+e*1.1],[u-.4,3.6,w+e*.9],.014,M.cable,4);K.rail([u-.9,1.04,w-1.15],[u-.9,1.04,w+1.15],.9,M.rail,1.1)}for(const e of [-.16,.16]){K.bar([-11.2+e,.04,s*11.2],[-11.2+e,1.2,s*11.2],.11,e<0?M.navy:M.hullRed,14);K.dec(new T.SphereGeometry(.11,12,8),e<0?M.navy:M.hullRed,-11.2+e,1.2,s*11.2);K.bar([-11.2+e,1.28,s*11.2],[-11.2+e,1.4,s*11.2],.03,M.brassOld,8)}curve([[-11.1,1.36,s*11.2],[-10.2,.5,s*11.5],[-9.4,.05,s*12],[-8.4,-.9,s*12.4],[-6.4,1.15,s*12.6]],.014,M.hullRed,30,5);solid(-11.2,.7,s*11.2,.6,1.4,.3,0,'metal')
     const g=new T.PlaneGeometry(.012,.16),l=[];for(let i=0;i<70;i++){const v=rnd();l.push([u+.32-.5*rnd()*v,1.7-3.6*v*v,w+(rnd()-.5)*.9*v,1,rnd()*TAU,0,(rnd()-.5)*.9])}if(s>0){K.many(g,M.spark,l);K.ball(M.arc,[u+.36,1.7,w],.05,10);K.glow('cool',u+.3,1.7,w);K.glow('cool',u+.3,1.7,w);K.bulbs.push({x:X+u+.1,y:Y+1.7,z:Z+w,cool:true,reach:7,power:.6})}}}
 }
 return {info,levels,spawns,build}
})()
