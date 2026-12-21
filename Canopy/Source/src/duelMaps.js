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
    for(let y=0;y<top;y+=.45){const hh=min(.45,top-y),o=P((i+Math.round(y/.45))%3?M.stone:M.stoneDark,u,y0+y+hh/2,w,.78,hh-.02,len/n-.03,false,a+.02*sin(i*3+y*7));void o}}
   const g=block((u0+u1)/2,(w0+w1)/2);barrier(g,X+(u0+u1)/2-g.position.x,y0+h*.4,Z+(w0+w1)/2-g.position.z,.8,h*.8,len,a,'stone')
   P(M.moss,(u0+u1)/2,y0+h*.56,(w0+w1)/2,.84,.06,len*.6,false,a)
  }
  const column=(u,w,h,broken=false)=>{const y=floorY(u,w);P(M.stoneDark,u,y+.2,w,1,.4,1);cyl(M.stone,u,y+.4+h/2,w,.36,h,14);if(!broken){P(M.stoneDark,u,y+.5+h,w,1,.2,1,false);P(M.stone,u,y+.65+h,w,.86,.14,.86,false)}else P(M.moss,u,y+.42+h,w,.6,.04,.6,false)}
  const fallen=(u,w,a,len=2.4)=>{const g=block(u,w),y=floorY(u,w),o=mesh(g,new T.CylinderGeometry(.36,.36,len,14),M.stone,X+u-g.position.x,y+.36,Z+w-g.position.z);o.rotation.set(PI/2,a,0,'YXZ');barrier(g,X+u-g.position.x,y+.36,Z+w-g.position.z,.72,.72,len,a,'stone')}

  if(id==='outpost'){
   slabs(M.concrete,M.pale);walls(M.pale,M.concrete,4)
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
  }
  if(id==='yard'){
   slabs(M.concrete,M.pale);walls(M.concrete,M.pale,4.6)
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
  }
  if(id==='ruins'){
   slabs(M.stone,M.stoneDark);walls(M.stone,M.stoneDark,3.6)
   for(const f of SHAPE.ruins.ramps)ramp(M.stoneDark,f)
   // The plaza's retaining walls, low enough to climb, with steps of rubble.
   for(const s of [-1,1]){P(M.stoneDark,s*4.15,-.4,0,.3,.8,8.6);for(const k of [-1,1]){P(M.stoneDark,s*3,-.4,k*4.15,2,.8,.3);P(M.stoneDark,s*2.15,-.4,k*6,.3,.8,4,false)}}
   // A broken altar in the middle of the plaza, low cover.
   P(M.stoneDark,0,-.45,0,1.8,.7,1.1);P(M.stone,0,-.02,0,1.4,.16,.8,false);P(M.moss,.3,.07,.1,.7,.03,.5,false)
   for(const s of [-1,1]){
    ruinWall(-12.5,s*3,-8.5,s*3,2.6,s);ruinWall(8.5,s*2.2,12.5,s*5.2,2.2,s*2);ruinWall(-7.5,s*8.6,-3.4,s*8.6,1.3,s*3);ruinWall(3.6,s*9,7.8,s*9,2.4,s*4)
    column(-6.4,s*5.6,2.8,s>0);column(6.4,s*5.6,3.1,s<0);column(-10.8,s*9.6,2.2,true);column(10.6,s*10.8,2.6,false)
    fallen(-9.2,s*6.4,.9*s);crates(9.6,s*1.2,2,.4*s)
   }
   for(const s of [-1,1])for(const k of [-1,1]){lamp(k*4,2.6,s*13.6)}
   // Vines down the outer walls.
   for(let i=0;i<14;i++){const s=i%2?1:-1,w=-12+i*1.8;P(M.leaf,s*(L.hw-.06),2.2-.4*(i%3),w,.04,1.6+.6*(i%3),.7,false)}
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
