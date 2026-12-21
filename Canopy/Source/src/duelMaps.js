// 2.24: three more PvP maps, for 1v1 and 2v2 only. Each stands on its own
// levelled lot far out past Sluice (DUEL_LOTS in world.js) and is built the
// first time a match is played on it, so the solo game never holds them.
// Like Sluice, each is the same from either end; u runs across, w from end
// to end, both from the middle of the lot; the floor datum is the lot's y.
//  Outpost         22 x 30 m  a jungle firebase: a concrete bunker in the
//                  middle, sandbag lines, a watchtower and a supply shed.
//  Container Yard  32 x 44 m  shipping containers in lanes, a raised loading
//                  dock down one side with ramps at both ends, a gantry crane.
//  Temple Ruins    28 x 28 m  broken stone walls and columns round a sunken
//                  plaza, ramps down at both ends, vines and fallen stones.
const DuelMaps=(()=>{
 const lots=Object.fromEntries(DUEL_LOTS.map(m=>[m.id,m]))
 const INFO={
  outpost:{name:'Outpost',best:'1v1',end:13.4,zone:{u:0,w:0,r:1.9},stage:{u:2.2,w:-4.2,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}},
  yard:{name:'Container Yard',best:'2v2',end:20,zone:{u:.5,w:0,r:1.4},stage:{u:.5,w:-2.6,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}},
  ruins:{name:'Temple Ruins',best:'1v1 or 2v2',end:12.4,zone:{u:0,w:0,r:2.2},stage:{u:2.5,w:2.5,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}}}
 // Raised and sunken ground: [u0,u1,w0,w1,height] boxes and ramps
 // [u0,u1,w0,w1,h at w0,h at w1], mirrored to both ends where w is not 0.
 const SHAPE={
  outpost:{flats:[],ramps:[]},
  yard:{flats:[[10,16,-10,10,1.2]],ramps:[[10,16,10,14,1.2,0],[10,16,-14,-10,0,1.2]]},
  ruins:{flats:[[-4,4,-4,4,-.8]],ramps:[[-2,2,4,8,-.8,0],[-2,2,-8,-4,0,-.8]]}}
 function floorOf(id){
  const {flats,ramps}=SHAPE[id]
  return (u,w)=>{
   for(const [u0,u1,w0,w1,h0,h1] of ramps)if(u>=u0&&u<=u1&&w>=w0&&w<=w1)return h0+(h1-h0)*(w-w0)/(w1-w0)
   for(const [u0,u1,w0,w1,h] of flats)if(u>=u0&&u<=u1&&w>=w0&&w<=w1)return h
   return 0
  }
 }
 for(const id in lots)lots[id].floor=floorOf(id)
 const has=id=>!!lots[id]
 const ids=Object.keys(INFO)

 // ---------- the interface pvp.js and match.js use (Sluice has the same)
 const maps={}
 function get(id){
  if(maps[id])return maps[id]
  const L=lots[id],I=INFO[id],HALF=[L.hw,L.hd],EDGE=[L.hw-.26,L.hd-.26]
  const m=maps[id]={id,name:I.name,best:I.best,get X(){return L.x},get Z(){return L.z},HALF,EDGE,END:I.end,zone:I.zone,ring:null,built:false,
   inside:(x,z,pad=0)=>abs(x-L.x)<=HALF[0]+pad&&abs(z-L.z)<=HALF[1]+pad,
   bound:(x,z)=>[L.x+clamp(x-L.x,-EDGE[0],EDGE[0]),L.z+clamp(z-L.z,-EDGE[1],EDGE[1])],
   floorAt:(u,w)=>(L.y||0)+L.floor(u,w),
   // Two places in each end's pocket; `end` is 1 for the +w end.
   spawns:end=>SPAWNS[id].map(([u,w])=>({x:L.x+u,z:L.z+w*end,yaw:Math.atan2(u*.35,w*end)})),
   showZone(on,ink,part=0){const r=m.ring;if(!r)return;r.visible=on;if(on){r.material.color.set(ink);r.scale.setScalar(1+.02*sin(now*5));r.material.opacity=.55+.4*part}},
   stage(){const s=I.stage;return {x:L.x+s.u,z:L.z+s.w,yaw:s.yaw,from:s.from,look:s.look}}}
  return m
 }
 const SPAWNS={outpost:[[-2.6,13.3],[2.6,13.3],[-6.8,13],[6.8,13]],yard:[[-3,20],[3,20],[-9,19.6],[8,19.8]],ruins:[[-2.4,12.3],[2.4,12.3],[-7,12],[7,12]]}
 function hideZones(){for(const m of Object.values(maps))if(m.ring)m.ring.visible=false}
 // Footsteps: metal on the dock and the containers' ramps, stone elsewhere.
 function footing(x,z){const L=duelLotAt(x,z);return L?.id==='yard'&&x-L.x>10?'wood':'stone'}

 // ---------- building
 let M=null
 function materials(){
  if(M)return M
  const tin=(c,r=.55)=>{const o=surface('rusty_corrugated_iron',c,r);stainable(o,true);return o}
  M={concrete:surface('concrete_wall_007',0xb3ad9b),pale:surface('cracked_concrete_wall',0xd2cdbb),
   stone:surface('cracked_concrete_wall',0xa49f86),stoneDark:surface('concrete_wall_007',0x8a8771),moss:std(0x3e5a24,{roughness:.95}),
   wood:splitWood,planks:lumber,bag:burlap,metal:blackMetal,
   blue:tin(0x3e6f9a),red:tin(0x9b3a2a),green:tin(0x4c7a43),orange:tin(0xc77834),grey:tin(0x8c9194),
   hazard:std(0xc79a2c,{roughness:.6}),line:std(0xe9e2c4,{roughness:.8}),strip:flat(0xfff0c8),
   steel:std(0x5d6f68,{metalness:.55,roughness:.5}),yellow:std(0xd6a62a,{metalness:.3,roughness:.5}),leaf:std(0x2f4f1f,{roughness:.9,side:T.DoubleSide})}
  for(const k of ['concrete','pale','stone','stoneDark'])stainable(M[k],true)
  // 2.24.1 dressing materials. Small generated patterns (wire mesh, chain
  // link, netting, ground grit) and the game's own scanned surfaces.
  const wireTex=(draw,n=128)=>{const t=canvasTex(n,n,(c,w,h)=>{c.clearRect(0,0,w,h);draw(c,w,h)});t.wrapS=t.wrapT=T.RepeatWrapping;return t}
  const grid=wireTex((c,w,h)=>{c.strokeStyle='#c9ccc6';c.lineWidth=5;for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*w/4,0);c.lineTo(i*w/4,h);c.stroke();c.beginPath();c.moveTo(0,i*h/4);c.lineTo(w,i*h/4);c.stroke()}});grid.repeat.set(4,4)
  const chainT=wireTex((c,w,h)=>{c.strokeStyle='#b8bcb6';c.lineWidth=3;for(let i=-8;i<16;i++){c.beginPath();c.moveTo(i*16,0);c.lineTo(i*16+h,h);c.stroke();c.beginPath();c.moveTo(i*16,h);c.lineTo(i*16+h,0);c.stroke()}});chainT.repeat.set(8,4)
  const netT=wireTex((c,w,h)=>{c.strokeStyle='#3b3f27';c.lineWidth=2;for(let i=-16;i<32;i++){c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24+w*.5,h);c.stroke();c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24-w*.5,h);c.stroke()}for(let i=0;i<520;i++){const x=i*149.7%w,y=i*83.3%h,r=6+i%12;c.fillStyle=['#4d5f2d','#39491f','#67703a','#5b4c2b','#2d3b1b'][i%5];c.beginPath();c.ellipse(x,y,r,r*.42,i*1.3,0,TAU);c.fill()}},256);netT.repeat.set(3,3)
  const grit=(base,spots,n=256)=>{const t=canvasTex(n,n,(c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);for(let i=0;i<4200;i++){c.fillStyle=spots[i%spots.length];c.globalAlpha=.08+.25*((i*.618)%1);const r=.6+((i*.37)%1)*2.4;c.beginPath();c.arc(i*97.3%w,i*57.1%h,r,0,TAU);c.fill()}c.globalAlpha=1});t.wrapS=t.wrapT=T.RepeatWrapping;return t}
  const asphaltT=grit('#3a3b3a',['#1d1e1f','#5c5d5a','#2a2b2c','#6e6c66']);asphaltT.repeat.set(1,1)
  const dirtT=grit('#5b4a33',['#3f3121','#7a664a','#2f2618','#8c7a5a','#55603a'])
  M.liner=surface('hessian_380',0xa08f66);M.earth=std(0xffffff,{map:dirtT,roughness:1});M.dirt=std(0xffffff,{map:dirtT,bumpMap:dirtT,bumpScale:1.4,roughness:1})
  M.mesh=std(0xc2c6c0,{map:grid,alphaTest:.5,side:T.DoubleSide,metalness:.6,roughness:.45})
  M.chain=std(0xb4b8b2,{map:chainT,alphaTest:.4,side:T.DoubleSide,metalness:.6,roughness:.45});M.wire=std(0x9a9d98,{metalness:.7,roughness:.4})
  M.net=std(0xffffff,{map:netT,alphaTest:.35,side:T.DoubleSide,roughness:1})
  M.precast=surface('concrete_wall_007',0xc4bfae);stainable(M.precast,true);M.stain=std(0x2a2620,{transparent:true,opacity:.22,depthWrite:false,roughness:1})
  M.asphalt=std(0xffffff,{map:asphaltT,bumpMap:asphaltT,bumpScale:.8,roughness:.92});M.oil=std(0x0d0d0c,{transparent:true,opacity:.45,depthWrite:false,roughness:.25})
  M.yellowPaint=std(0xc89a25,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.3,roughness:.55});M.pallet=lumber;M.wrap=std(0xd8dcd6,{transparent:true,opacity:.86,roughness:.25,metalness:.1})
  M.tire=std(0x161616,{roughness:.92});M.cable=std(0x1d1f1c,{roughness:.6})
  M.drumBlue=std(0x2c4f7c,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.4,roughness:.5});M.drumRed=std(0x8a2c22,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.4,roughness:.5});M.drumOlive=std(0x4a5530,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.4,roughness:.55})
  M.rock=surface('rock_face_01',0xa6a594);M.rockDark=surface('rock_face_01',0x84836f);M.mossy=surface('moss_01',0x9fb070)
  M.fern=typeof scanMat==='function'&&typeof scanGeo!=='undefined'&&scanGeo.fern_02?scanMat('fern_02',true):M.leaf
  return M
 }
 function build(id){
  const m=get(id);if(m.built)return m
  const L=lots[id];if(L.y===null)ground(L.x,L.z)
  m.built=true;materials()
  const keep=seed;seed=51017+id.length*977
  const Y=L.y,X=L.x,Z=L.z,blocks=new Map()
  // Blocks of the lot, each merged on its own so it carries its own shadow.
  const block=(u,w)=>{const i=u<0?0:1,j=w<-L.hd/3?0:w<L.hd/3?1:2,k=i+j*2;if(!blocks.has(k))blocks.set(k,group(scene,X+(i?L.hw/2:-L.hw/2),Y,Z+(j-1)*L.hd*2/3));return blocks.get(k)}
  const P=(mat,u,y,w,wu,h,d,solid=true,angle=0,roll=0)=>{const g=block(u,w);return part(g,mat,X+u-g.position.x,y,Z+w-g.position.z,wu,h,d,angle,solid,roll)}
  const both=(mat,u,y,w,...r)=>w?[1,-1].map(s=>P(mat,u,y,w*s,...r)):[P(mat,u,y,0,...r)]
  const cyl=(mat,u,y,w,r,h,n=18,solid=true)=>{const g=block(u,w),o=mesh(g,new T.CylinderGeometry(r,r*1.02,h,n),mat,X+u-g.position.x,y,Z+w-g.position.z);if(solid)barrier(g,X+u-g.position.x,y,Z+w-g.position.z,r*1.8,h,r*1.8,0,'stone');return o}
  const floorY=(u,w)=>L.floor(u,w)
  // Floor slabs in two-metre squares; their joints show.
  const slabs=(mat,alt)=>{for(let w=-L.hd+1;w<L.hd;w+=2)for(let u=-L.hw+1;u<L.hw;u+=2){if(SHAPE[id].ramps.some(([u0,u1,w0,w1])=>u>u0&&u<u1&&w>w0&&w<w1))continue;const f=floorY(u,w),lift=.008*sin(u*7+w*3);P(((u*7+w*3)%5+5)%5===0&&alt?alt:mat,u,f-.15+lift,w,1.985,.3,1.985,false)}}
  const ramp=(mat,[u0,u1,w0,w1,h0,h1])=>{const len=hypot(w1-w0,h1-h0),o=P(mat,(u0+u1)/2,(h0+h1)/2-.16,(w0+w1)/2,u1-u0,.3,len+.06,false);o.rotation.set(-Math.atan2(h1-h0,w1-w0),0,0,'YXZ')}
  // The outer wall, with a gatehouse at each end the spawns stand in.
  const walls=(mat,trim,height=4.4)=>{
   for(const s of [-1,1]){P(mat,s*(L.hw+.15),height/2-.2,0,.3,height,L.hd*2+.6);for(let w=-L.hd+3;w<L.hd;w+=6)P(trim,s*(L.hw-.02),height/2-.15,w,.3,height+.1,.34,false)}
   for(const s of [-1,1]){P(mat,0,height/2-.2,s*(L.hd+.15),L.hw*2+.6,height,.3);P(trim,0,height-.12,s*(L.hd-.02),L.hw*2,.24,.34,false)}
  }
  const lamp=(u,y,w)=>{lamps.push(new V(X+u,Y+y,Z+w));P(M.strip,u,y,w,.5,.05,.12,false);P(M.metal,u,y+.08,w,.6,.1,.16,false)}
  const bags=(u,w,len,rows=3,a=0)=>{const g=block(u,w),n=Math.max(2,Math.round(len/.6)),c=cos(a),s=sin(a);for(let r=0;r<rows;r++)for(let i=0;i<n-(r%2);i++){const t=(i-(n-1)/2+(r%2)*.5)*.6;sandbag(g,X+u+t*c-g.position.x,floorY(u,w)+.13+r*.24,Z+w-t*s-g.position.z,a)}barrier(g,X+u-g.position.x,floorY(u,w)+rows*.12,Z+w-g.position.z,len+.1,rows*.24,.5,a,'sand')}
  const crates=(u,w,n=3,a=0)=>{const y=floorY(u,w);for(const [du,dy,dw,s] of [[-.42,0,0,0],[.42,0,0,.06],[0,.55,.02,-.05]].slice(0,n))P(M.wood,u+du*cos(a),y+dy+.275,w-du*sin(a)+dw,.8,.55,.82,true,a+s);for(const k of [-.7,.7])P(M.metal,u+k*cos(a),y+.28,w-k*sin(a),.03,.56,.86,false,a)}
  const jersey=(u,w,len,a=0)=>{const y=floorY(u,w);P(M.pale,u,y+.18,w,len,.36,.6,true,a);P(M.pale,u,y+.55,w,len,.4,.3,false,a);P(M.hazard,u,y+.4,w,len*.96,.06,.62,false,a)}
  // A shipping container: corrugated sides, door end with locking bars,
  // corner castings. 6.06 x 2.59 x 2.44 m; turn is 0 along w, PI/2 across.
  const container=(u,w,turn,mat,y0=null,open=false)=>{
   const y=y0??floorY(u,w),c=cos(turn),s=sin(turn),at=(a,b)=>[u+a*c+b*s,w-a*s+b*c]
   const [cu,cw]=at(0,0);P(mat,cu,y+1.295,cw,2.44,2.59,6.06,true,turn)
   for(let i=0;i<24;i++){const z=-2.9+i*.252;for(const k of [-1,1]){const [x,q]=at(k*1.235,z);P(mat,x,y+1.3,q,.03,2.36,.1,false,turn)}}
   for(const e of [-1,1]){for(const k of [-1,1])for(const yy of [.08,2.51]){const [x,q]=at(k*1.15,e*2.96);P(M.metal,x,y+yy,q,.18,.16,.18,false,turn)}
    const [x,q]=at(0,e*3.035);if(e>0){for(const k of [-.75,-.25,.25,.75]){const [bx,bq]=at(k,3.06);P(M.steel,bx,y+1.3,bq,.05,2.3,.05,false,turn)}P(M.metal,x,y+1.3,q,2.3,2.35,.02,false,turn)}else P(mat,x,y+1.3,q,2.3,2.35,.04,false,turn)}
   P(M.metal,cu,y+2.6,cw,2.44,.04,6.06,false,turn)
  }
  // A broken stone wall: blocks laid in courses, the top knocked down unevenly.
  const ruinWall=(u0,w0,u1,w1,h,seedOff=0)=>{
   const len=hypot(u1-u0,w1-w0),a=Math.atan2(u1-u0,w1-w0),n=Math.max(2,Math.round(len/.9)),y0=floorY((u0+u1)/2,(w0+w1)/2)
   for(let i=0;i<n;i++){const t=(i+.5)/n,u=u0+(u1-u0)*t,w=w0+(w1-w0)*t,top=h*(.55+.45*abs(sin(i*1.7+seedOff)))
    for(let y=0;y<top;y+=.45){const hh=min(.45,top-y),o=P((i+Math.round(y/.45))%3?M.rock:M.rockDark,u,y0+y+hh/2,w,.78,hh-.02,len/n-.03,false,a+.02*sin(i*3+y*7));void o}}
   const g=block((u0+u1)/2,(w0+w1)/2);barrier(g,X+(u0+u1)/2-g.position.x,y0+h*.4,Z+(w0+w1)/2-g.position.z,.8,h*.8,len,a,'stone')
   P(M.moss,(u0+u1)/2,y0+h*.56,(w0+w1)/2,.84,.06,len*.6,false,a)
  }
  const column=(u,w,h,broken=false)=>{const y=floorY(u,w);P(M.rockDark,u,y+.2,w,1,.4,1);P(M.rock,u,y+.45,w,.86,.1,.86,false)
   // A fluted shaft: twenty shallow grooves, slightly tapered.
   const g=new T.CylinderGeometry(.33,.37,h,40,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),k=1-.035*max(0,cos(a*20))**2;p.setX(i,x*k);p.setZ(i,z*k)}g.computeVertexNormals()
   const b=block(u,w);mesh(b,g,M.rock,X+u-b.position.x,y+.5+h/2,Z+w-b.position.z);barrier(b,X+u-b.position.x,y+.5+h/2,Z+w-b.position.z,.66,h,.66,0,'stone')
   if(!broken){P(M.rockDark,u,y+.6+h,w,1,.2,1,false);P(M.rock,u,y+.75+h,w,.86,.14,.86,false)}else{P(M.mossy,u,y+.52+h,w,.6,.04,.6,false);rubble(u+.6,w+.4,.5,5,M.rock)}}
  const fallen=(u,w,a,len=2.4)=>{const g=block(u,w),y=floorY(u,w),o=mesh(g,new T.CylinderGeometry(.36,.36,len,24),M.rock,X+u-g.position.x,y+.36,Z+w-g.position.z);o.rotation.set(PI/2,a,0,'YXZ');barrier(g,X+u-g.position.x,y+.36,Z+w-g.position.z,.72,.72,len,a,'stone')}

  // ---------- 2.24.1 dressing: the detail that makes a lot read as a real
  // place. All of it is original art. Solid pieces are placed in mirrored
  // pairs so both ends still play the same; the rest is decoration.
  const solid=(u,y,w,wu,h,d,a=0,kind='stone')=>{const g=block(u,w);barrier(g,X+u-g.position.x,y,Z+w-g.position.z,wu,h,d,a,kind)}
  const geo=(g,mat,u,y,w,a=0)=>{const b=block(u,w),o=mesh(b,g,mat,X+u-b.position.x,y,Z+w-b.position.z);o.rotation.y=a;return o}
  // HESCO-style bastions: wire-mesh cages lined with fabric and filled with earth.
  const hesco=(u,w,len,a=0,h=1.4,isSolid=true,lift=0)=>{
   const n=Math.max(1,Math.round(len/1.05)),c=cos(a),s=sin(a),y=floorY(u,w)+lift
   for(let i=0;i<n;i++){const t=(i-(n-1)/2)*1.05,uu=u+t*s,ww=w+t*c
    P(M.liner,uu,y+h/2,ww,.98,h,.98,false,a);P(M.mesh,uu,y+h/2,ww,1.03,h+.02,1.03,false,a);P(M.earth,uu,y+h+.02,ww,.94,.06,.94,false,a)
    for(const k of [-1,1])for(const j of [-1,1])P(M.metal,uu+k*.515*c+j*.515*s,y+h/2,ww-k*.515*s+j*.515*c,.025,h+.04,.025,false,a)}
   if(isSolid)solid(u,y+h/2,w,1.05,h,n*1.05,a,'sand')
  }
  // Precast blast walls: tall slabs on a wide foot, gaps between, lifting loops.
  const tWalls=(u,w,len,a=0,h=3.6)=>{
   const n=Math.max(1,Math.round(len/1.22)),c=cos(a),s=sin(a),y=floorY(u,w)
   for(let i=0;i<n;i++){const t=(i-(n-1)/2)*1.22,uu=u+t*s,ww=w+t*c,lean=.012*sin(i*2.3)
    P(M.precast,uu,y+h/2+.3,ww,.3,h-.6,1.18,false,a,lean);P(M.precast,uu,y+.3,ww,1.1,.6,1.18,false,a)
    for(const k of [-.3,.3]){const r=new T.TorusGeometry(.06,.012,6,12);const o=geo(r,M.metal,uu+k*s,y+h+.02,ww+k*c,a+PI/2);void o}
    P(M.stain,uu-.16*c,y+h*.5,ww+.16*s,.004,h*.8,1.0,false,a)}
  }
  const barrel=(u,w,mat,y0=null,tip=0)=>{const y=y0??floorY(u,w),b=block(u,w)
   const body=new T.LatheGeometry([[0,0],[.29,0],[.3,.02],[.29,.04],[.29,.29],[.305,.3],[.29,.31],[.29,.57],[.305,.58],[.29,.59],[.29,.86],[.3,.88],[.28,.9],[0,.9]].map(([r,q])=>new T.Vector2(r,q)),22)
   const o=mesh(b,body,mat,X+u-b.position.x,y,Z+w-b.position.z);o.rotation.set(tip,rnd()*TAU,0)
   mesh(b,new T.CylinderGeometry(.035,.035,.03,10),M.metal,X+u-b.position.x+.14,y+.91,Z+w-b.position.z)}
  const drums=(u,w,mats,a=0)=>{const pts=[[0,0],[.62,.05],[.3,.56],[-.34,.5]];mats.forEach((m,i)=>{const [p,q]=pts[i%4];barrel(u+p*cos(a)+q*sin(a),w-p*sin(a)+q*cos(a),m)})}
  const pallet=(u,w,a=0,y0=null,load=null)=>{const y=y0??floorY(u,w)
   for(const k of [-.5,0,.5])P(M.pallet,u+k*sin(a),y+.05,w+k*cos(a),1.0,.1,.1,false,a+PI/2)
   for(let i=0;i<7;i++){const t=-.53+i*.177;P(M.pallet,u+t*sin(a),y+.12,w+t*cos(a),1.18,.022,.1,false,a)}
   if(load==='sacks')for(let r=0;r<2;r++)for(const k of [-.3,.3])for(const j of [-.25,.25])sandbag(block(u,w),X+u+k*cos(a)+j*sin(a)-block(u,w).position.x,y+.25+r*.24,Z+w-k*sin(a)+j*cos(a)-block(u,w).position.z,a+PI/2)
   if(load==='wrap')P(M.wrap,u,y+.6,w,1.05,.9,1.1,false,a)}
  const tires=(u,w,n=4)=>{const y=floorY(u,w);for(let i=0;i<n;i++){const t=new T.TorusGeometry(.32,.13,10,20);t.rotateX(PI/2);geo(t,M.tire,u+.02*sin(i*3),y+.13+i*.25,w+.02*cos(i*5))}}
  const reel=(u,w,a=0)=>{const y=floorY(u,w),g=new T.CylinderGeometry(.55,.55,.08,20);g.rotateX(PI/2);for(const k of [-.32,.32]){const o=geo(g.clone(),M.pallet,u+k*cos(a),y+.55,w-k*sin(a),a+PI/2);void o}const core=new T.CylinderGeometry(.36,.36,.6,18);core.rotateZ(PI/2);geo(core,M.cable,u,y+.55,w,a)}
  const lightTower=(u,w,a=0)=>{const y=floorY(u,w)
   P(M.yellowPaint,u,y+.45,w,1.2,.9,1.8,false,a);P(M.metal,u,y+.02,w,1.5,.04,2.1,false,a)
   const mast=new T.CylinderGeometry(.06,.09,5.2,10);geo(mast,M.metal,u,y+3.4,w)
   P(M.metal,u,y+6.05,w,1.5,.08,.08,false,a)
   for(const k of [-.55,-.18,.18,.55]){P(M.metal,u+k*cos(a),y+6.2,w-k*sin(a),.32,.24,.14,false,a);P(M.strip,u+k*cos(a),y+6.2,w-k*sin(a)-.075*cos(a),.26,.18,.01,false,a)}
   lamps.push(new V(X+u,Y+y+6.1,Z+w))}
  const chainFence=(u0,w0,u1,w1,h=2.4)=>{const len=hypot(u1-u0,w1-w0),a=Math.atan2(u1-u0,w1-w0),n=Math.max(1,Math.round(len/2.5)),y=floorY((u0+u1)/2,(w0+w1)/2)
   for(let i=0;i<=n;i++){const t=i/n;geo(new T.CylinderGeometry(.03,.03,h+.3,8),M.metal,u0+(u1-u0)*t,y+(h+.3)/2,w0+(w1-w0)*t)}
   P(M.chain,(u0+u1)/2,y+h/2,(w0+w1)/2,.01,h,len,false,a)
   const coil=new T.TorusGeometry(.2,.008,4,10);for(let i=0;i<len/.22;i++){const t=(i+.5)*.22/len;const o=geo(coil.clone(),M.wire,u0+(u1-u0)*t,y+h+.3,w0+(w1-w0)*t,a);o.rotation.z=.4}}
  const net=(u,w,wu,wd,h)=>{const y=floorY(u,w),g=new T.PlaneGeometry(wu,wd,10,10).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=max(abs(x)/(wu/2),abs(z)/(wd/2));p.setY(i,-.35*(1-e*e)+.05*sin(x*3+z*2)-(e>.98?.6:0))}g.computeVertexNormals();geo(g,M.net,u,y+h,w)
   for(const k of [-1,1])for(const j of [-1,1])geo(new T.CylinderGeometry(.035,.035,h,6),M.wood,u+k*(wu/2-.1),y+h/2,w+j*(wd/2-.1))}
  const rubble=(u,w,r=1.2,n=14,mat=M.precast)=>{const y=floorY(u,w);for(let i=0;i<n;i++){const a=rnd()*TAU,d=rnd()*r,s=.08+rnd()*.28,o=geo(new T.DodecahedronGeometry(s,0),mat,u+d*cos(a),y+s*.5,w+d*sin(a),rnd()*TAU);o.rotation.x=rnd()*PI;o.scale.y=.6+rnd()*.5}}
  const stain=(u,w,r,mat=M.oil)=>{const y=floorY(u,w);const g=new T.CircleGeometry(r,18).rotateX(-PI/2),p=g.attributes.position;for(let i=1;i<p.count;i++){const k=.65+.5*rnd();p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}geo(g,mat,u,y+.012+rnd()*.004,w,rnd()*TAU)}
  const plants=(u,w,n=3,spread=.8)=>{if(typeof scanGeo==='undefined'||!scanGeo.fern_02)return;const y=floorY(u,w);for(let i=0;i<n;i++){const g=scanGeo.fern_02[[0,2,3][i%3]];if(!g)continue;const o=geo(g,M.fern,u+(rnd()-.5)*spread*2,y,w+(rnd()-.5)*spread*2,rnd()*TAU);o.scale.setScalar(.7+rnd()*.5)}}
  const mast=(u,w,h=7)=>{const y=floorY(u,w);geo(new T.CylinderGeometry(.03,.05,h,8),M.metal,u,y+h/2,w);for(const a of [0,TAU/3,2*TAU/3]){const end=new V(X+u+2.2*cos(a),Y+y,Z+w+2.2*sin(a)),top=new V(X+u,Y+y+h*.8,Z+w),d=end.clone().sub(top),c=new T.CylinderGeometry(.006,.006,d.length(),4),b=block(u,w),o=mesh(b,c,M.wire);o.position.copy(top).add(end).multiplyScalar(.5).sub(b.position);o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())}}
  const ammo=(u,w)=>{const y=floorY(u,w);for(let i=0;i<5;i++){const r=i<3?0:1,k=i<3?i-1:i-3.5;P(M.drumOlive,u+k*.32,y+.11+r*.22,w+.02*sin(i),.28,.2,.16,false,.05*sin(i*3));P(M.metal,u+k*.32,y+.22+r*.22,w+.02*sin(i),.1,.02,.04,false)}}
  const sign=(u,y,w,text,sub,a=0,wd=1.6,ht=.5)=>{const b=block(u,w);placard(b,X+u-b.position.x,y,Z+w-b.position.z,text,sub,wd,ht,a)}
  const wallsSolid=(height)=>{
   for(const s of [-1,1])solid(s*(L.hw+.15),height/2-.2,0,.3,height,L.hd*2+.6)
   for(const s of [-1,1])solid(0,height/2-.2,s*(L.hd+.15),L.hw*2+.6,height,.3)
  }

  if(id==='outpost'){
   P(M.dirt,0,-.15,0,L.hw*2,.3,L.hd*2,false);wallsSolid(4)
   // Perimeter: two rows of earth-filled bastions outside the line, wire on top.
   for(const s of [-1,1]){hesco(s*(L.hw+.7),0,L.hd*2+1.6,0,1.4,false);hesco(s*(L.hw+.7),0,L.hd*2+1.6,0,1.4,false,1.42)
    hesco(0,s*(L.hd+.7),L.hw*2+.4,PI/2,1.4,false);hesco(0,s*(L.hd+.7),L.hw*2+.4,PI/2,1.4,false,1.42)}
   for(const s of [-1,1]){chainFence(s*(L.hw+.7),-L.hd-.7,s*(L.hw+.7),L.hd+.7,.9);chainFence(-L.hw-.7,s*(L.hd+.7),L.hw+.7,s*(L.hd+.7),.9)}
   // Concrete pad under the bunker.
   P(M.concrete,0,.02,0,9,.06,9,false)
   // The bunker: thick walls, a door at each end, slit windows at the sides, a flat roof.
   for(const s of [-1,1]){P(M.concrete,s*3.15,1.3,0,.5,2.6,6.8);P(M.concrete,s*2.05,1.3,s*3.15,1.7,2.6,.5);P(M.concrete,-s*2.05,1.3,s*3.15,1.7,2.6,.5);P(M.concrete,0,2.3,s*3.15,2.4,.6,.5,false)}
   P(M.concrete,0,2.85,0,7,.5,7,false);P(M.hazard,0,2.62,3.42,1.4,.08,.05,false);P(M.hazard,0,2.62,-3.42,1.4,.08,.05,false)
   for(const s of [-1,1]){P(M.metal,s*3.42,1.65,0,.04,.35,2.2,false);bags(s*4.4,1.8,1.8,2,PI/2)}
   lamp(0,2.45,0)
   // Sandbag lines and crates in both halves.
   for(const s of [-1,1]){bags(-5.5,s*7.4,3,3);bags(5.8,s*6.6,2.4,3);crates(-8.8,s*4.4,3,.3*s);jersey(0,s*8.6,2.6);bags(-2.4,s*11.2,2,2)}
   for(const k of [-1,1])crates(8.4*k,9.8*k,2,-.2)
   // A watchtower at one corner of each half, a supply shed on each flank (turned
   // about the middle, so both ends get the same).
   for(const k of [-1,1]){const u=-8.4*k,w=-9.6*k;for(const a of [-1,1])for(const b of [-1,1])P(M.wood,u+a*.9,1.9,w+b*.9,.16,3.8,.16);P(M.planks,u,3.1,w,2.2,.1,2.2,false);for(const b of [-1,1])P(M.planks,u,3.55,w+b*1.05,2.2,.8,.06,false);P(M.metal,u,4.4,w,2.6,.06,2.6,false);bags(u+1.6*k,w,1.8,2,PI/2)}
   for(const k of [-1,1]){const u=8.6*k;P(M.green,u-.1*k,1.25,0,.08,2.5,2.8);P(M.green,u,2.55,0,2.4,.1,3.2,false);P(M.green,u+1.05*k,1.25,0,.08,2.5,2.8);crates(u,0,3,PI/2)}
   for(const s of [-1,1])placard(block(0,s*14),X-block(0,s*14).position.x+3.2,2.5,Z+s*14.83-block(0,s*14).position.z,'FIREBASE  KILO',s>0?'SOUTH  /  BLUE LINE':'NORTH  /  RED LINE',2.3,.62,s>0?PI:0)
   for(const s of [-1,1]){lamp(-6,3.2,s*13.6);lamp(6,3.2,s*13.6)}
   // Dressing, the same at both ends.
   for(const s of [-1,1]){
    for(const k of [-1,1]){lightTower(k*9.6,s*12.2,k*.3);solid(k*9.6,.45,s*12.2,1.2,.9,1.8,k*.3,'metal')}
    drums(-9.6,s*2.2,[M.drumOlive,M.drumOlive,M.drumRed]);solid(-9.4,.45,s*2.4,1.3,.9,1.2)
    pallet(4.2,s*10.6,.1*s,null,'sacks');solid(4.2,.4,s*10.6,1.2,.8,1.2,.1*s,'sand')
    net(-5.5,s*7.6,4.4,3.2,2.5);rubble(3.6,s*3.8,.9,10,M.concrete);rubble(-3.8,s*-3.6,.7,8,M.concrete)
    for(const k of [-1,1])plants(k*(L.hw-1),s*(L.hd-2.6),3,.7)
    tires(9.8,s*7.8,3);ammo(-1.2,s*9.6)
    sign(0,1.9,s*3.42+s*.02,'ARMORY','KEEP CLEAR',s>0?0:PI,1.2,.34)
   }
   mast(-3.75,0,8)
   // The bunker dressed: a sandbag parapet on the roof, steel door frames,
   // a tin awning over each door, cable runs and a vent box.
   {const g=block(0,0);for(const s of [-1,1])for(let i=0;i<11;i++){const t=-3.1+i*.62;sandbag(g,X+t-g.position.x,3.23,Z+s*3.25-g.position.z,0);sandbag(g,X+s*3.25-g.position.x,3.23,Z+t-g.position.z,PI/2)}}
   for(const s of [-1,1]){for(const k of [-1,1])P(M.metal,k*1.22,1,s*3.42,.08,2,.1,false);P(M.metal,0,2.02,s*3.42,2.52,.1,.1,false)
    P(M.grey,0,2.55,s*3.95,3,.05,1.2,false,0,0);for(const k of [-1,1])geo(new T.CylinderGeometry(.03,.03,2.5,6),M.metal,k*1.4,1.27,s*4.5)
    P(M.cable,s*3.43,2.2,1.6,.04,.04,3,false);P(M.metal,s*3.5,2.4,-2.2,.3,.5,.6,false)}
  }
  if(id==='yard'){
   slabs(M.asphalt,M.asphalt);wallsSolid(4.6)
   // Precast blast walls round the yard, gaps and stains between them.
   for(const s of [-1,1]){tWalls(s*(L.hw+.35),0,L.hd*2+.6,0,4.6);tWalls(0,s*(L.hd+.35),L.hw*2-.6,PI/2,4.6)}
   for(const f of SHAPE.yard.ramps)ramp(M.metal,f)
   // The loading dock: a deck at 1.2 m with a face you can climb, and a rail.
   P(M.concrete,9.85,.6,0,.3,1.2,20.1);P(M.hazard,9.72,1.16,0,.04,.08,20,false)
   for(const s of [-1,1])P(M.concrete,9.85,.3,s*12,.3,.6,4)
   for(let w=-9;w<=9;w+=2)P(M.metal,9.72,.6,w,.05,1.1,.12,false)
   for(const w of [-7,0,7])container(13.4,w,0,[M.grey,M.blue,M.red][(w/7+1)|0],1.2)
   // Lanes of containers, the same from either end; a two-high stack and a
   // gap at the middle line, where the zone is.
   for(const s of [-1,1]){
    container(-13,s*13,0,M.orange);container(-6,s*9,PI/2,s>0?M.blue:M.red);container(3,s*12.5,PI/2,M.green)
    container(6.5,s*5,0,M.grey);crates(-2.5,s*16.5,3,.2*s);jersey(5.5,s*17,2.4,.3*s)
   }
   container(-12.5,0,0,M.blue);container(-12.5,0,0,M.red,2.59)
   container(-4,0,PI/2,M.orange);container(5,0,PI/2,M.blue)
   // A gantry crane over the middle lane: legs at the edges, a beam overhead.
   for(const s of [-1,1])for(const e of [-1,1]){P(M.yellow,s*8.6,4.6,e*3.6,.45,9.2,.45);P(M.metal,s*8.6,.2,e*3.6,.9,.4,.9,false)}
   for(const e of [-1,1])P(M.yellow,0,9.4,e*3.6,18,.6,.5,false);P(M.yellow,0,9.1,0,1.6,.6,7.6,false);P(M.metal,0,6.5,0,.08,5,.08,false);P(M.yellow,0,3.9,0,.7,.3,.7,false)
   for(const s of [-1,1]){placard(block(0,s*20),X-block(0,s*20).position.x-4,2.6,Z+s*21.83-block(0,s*20).position.z,'CANOPY  FREIGHT',s>0?'GATE  B':'GATE  A',2.6,.66,s>0?PI:0);lamp(-8,3.6,s*21.6);lamp(8,3.6,s*21.6);lamp(13,3.4,s*9)}
   // Painted lane lines.
   for(const u of [-9.6,8.8])P(M.line,u,.006,0,.12,.012,34,false)
   // Dressing, the same at both ends: light towers, wrapped pallets, drums,
   // tyres, cable reels, oil on the asphalt, the crane's hook block.
   for(const s of [-1,1]){
    for(const k of [-1,1]){lightTower(k*14.2,s*18.4,PI/2);solid(k*14.2,.45,s*18.4,1.2,.9,1.8,PI/2,'metal')}
    pallet(-9.4,s*4.4,0,null,'wrap');pallet(-8.2,s*4.4,0,null,'wrap');solid(-8.8,.6,s*4.4,2.4,1.2,1.2)
    drums(0,s*15.2,[M.drumBlue,M.drumBlue,M.drumRed,M.drumBlue]);solid(.1,.45,s*15.4,1.3,.9,1.2)
    tires(-14.6,s*8.6,4);reel(6.8,s*10.6,.3*s);solid(6.8,.55,s*10.6,1.3,1.1,1.3)
    stain(-2,s*6,1.3);stain(4.5,s*13,.9);stain(-8,s*16,1.1);stain(13,s*3,.8)
    for(let w=1;w<=17;w+=4)P(M.line,0,.007,s*w,.12,.012,2,false)
   }
   P(M.metal,0,6.6,0,.5,.6,.4,false);for(const k of [-.12,.12])geo(new T.CylinderGeometry(.012,.012,2.6,6),M.wire,k,7.9,0)
  }
  if(id==='ruins'){
   slabs(M.rock,M.rockDark);walls(M.rock,M.rockDark,3.6)
   for(const f of SHAPE.ruins.ramps)ramp(M.rockDark,f)
   // The plaza's retaining walls, low enough to climb, with steps of rubble.
   for(const s of [-1,1]){P(M.rockDark,s*4.15,-.4,0,.3,.8,8.6);for(const k of [-1,1]){P(M.rockDark,s*3,-.4,k*4.15,2,.8,.3);P(M.rockDark,s*2.15,-.4,k*6,.3,.8,4,false)}}
   // A broken altar in the middle of the plaza, low cover.
   P(M.rockDark,0,-.45,0,1.8,.7,1.1);P(M.rock,0,-.02,0,1.4,.16,.8,false);P(M.moss,.3,.07,.1,.7,.03,.5,false)
   for(const s of [-1,1]){
    ruinWall(-12.5,s*3,-8.5,s*3,2.6,s);ruinWall(8.5,s*2.2,12.5,s*5.2,2.2,s*2);ruinWall(-7.5,s*8.6,-3.4,s*8.6,1.3,s*3);ruinWall(3.6,s*9,7.8,s*9,2.4,s*4)
    column(-6.4,s*5.6,2.8,s>0);column(6.4,s*5.6,3.1,s<0);column(-10.8,s*9.6,2.2,true);column(10.6,s*10.8,2.6,false)
    fallen(-9.2,s*6.4,.9*s);crates(9.6,s*1.2,2,.4*s)
   }
   for(const s of [-1,1])for(const k of [-1,1]){lamp(k*4,2.6,s*13.6)}
   // Vines down the outer walls.
   for(let i=0;i<14;i++){const s=i%2?1:-1,w=-12+i*1.8;P(M.leaf,s*(L.hw-.06),2.2-.4*(i%3),w,.04,1.6+.6*(i%3),.7,false)}
   // An arched gate at each end, rubble, moss and ferns in the cracks.
   for(const s of [-1,1]){
    for(const k of [-1,1]){P(M.rockDark,k*1.35,1.5,s*13.6,.7,3,.8);solid(k*1.35,1.5,s*13.6,.7,3,.8)}
    for(let i=0;i<=10;i++){const a=PI*i/10,r=1.35,o=P(M.rock,-r*cos(a),3+r*.75*sin(a),s*13.6,.5,.34,.8,false);o.rotation.set(0,0,a-PI/2)}
    rubble(-10.6,s*1.4,1.3,14,M.rock);rubble(10.2,s*7.4,1,10,M.rock);rubble(-1.8,s*9.6,.7,8,M.rockDark)
    for(const [u,w] of [[-11.5,4.5],[11.2,12],[-6.2,12.6],[5.5,7.2],[-3.5,4.8],[9.2,-.4]])plants(u,s*w,3,.7)
    for(const [u,w,r] of [[-7,2,1.1],[6,10.5,.9],[0,6.6,.8]])P(M.mossy,u,floorY(u,s*w)+.012,s*w,r*2,.012,r*1.6,false,.4*s)
   }
  }
  for(const g of blocks.values())consolidate(g)
  m.ring=mesh(scene,new T.RingGeometry(m.zone.r-.12,m.zone.r,64).rotateX(-PI/2),flat(0xffffff,{transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide}),X+m.zone.u,Y+floorY(m.zone.u,m.zone.w)+.045,Z+m.zone.w);m.ring.visible=false;m.ring.renderOrder=3
  // Shots test structures by their bounds, worked out once.
  for(const o of structures)if(!o.userData.extent&&!o.isInstancedMesh){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();o.updateWorldMatrix(true,false);o.userData.extent=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)}
  seed=keep
  return m
 }
 return {ids,has,get,build,hideZones,surface:footing,INFO,get lots(){return lots}}
})()
