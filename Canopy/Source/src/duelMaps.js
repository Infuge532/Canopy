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
 // light: the sun's place in the day each map is dressed for, as setBasinLight
 // takes it (0 sunrise, .25 noon, .5 sunset): Outpost late afternoon, the Yard
 // at dusk under its sodium lamps, the Ruins at a misty dawn.
 const INFO={
  outpost:{name:'Outpost',best:'1v1',light:.45,end:13.4,zone:{u:0,w:0,r:1.9},stage:{u:2.2,w:-4.2,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}},
  yard:{name:'Container Yard',best:'2v2',light:.49,end:20,zone:{u:.5,w:0,r:1.4},stage:{u:.5,w:-2.6,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}},
  ruins:{name:'Temple Ruins',best:'1v1 or 2v2',light:.03,end:12.4,zone:{u:0,w:0,r:2.2},stage:{u:2.5,w:2.5,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}}}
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
 // 2.26: the big maps, each in a file of its own, with floors above floors.
 const GRAND={meridian:Meridian,drydock:Drydock}
 for(const id in GRAND)INFO[id]=GRAND[id].info
 for(const id in lots){const G=GRAND[id];lots[id].floor=G?G.levels.at:floorOf(id);if(G)lots[id].levels=G.levels.all}
 const has=id=>!!lots[id]
 const ids=Object.keys(INFO)

 // ---------- the interface pvp.js and match.js use (Sluice has the same)
 // Built map objects by id. (Not `maps`: that name is the game's texture table.)
 const made={}
 function get(id){
  if(made[id])return made[id]
  const L=lots[id],I=INFO[id],HALF=[L.hw,L.hd],EDGE=[L.hw-.26,L.hd-.26]
  const m=made[id]={id,name:I.name,best:I.best,get X(){return L.x},get Z(){return L.z},HALF,EDGE,END:I.end,zone:I.zone,ring:null,built:false,
   inside:(x,z,pad=0)=>abs(x-L.x)<=HALF[0]+pad&&abs(z-L.z)<=HALF[1]+pad,
   bound:(x,z)=>[L.x+clamp(x-L.x,-EDGE[0],EDGE[0]),L.z+clamp(z-L.z,-EDGE[1],EDGE[1])],
   floorAt:(u,w,feet)=>(L.y||0)+L.floor(u,w,feet),
   levelsAt:L.levels?(u,w)=>L.levels(u,w).map(h=>(L.y||0)+h):null,
   // Two places in each end's pocket; `end` is 1 for the +w end.
   spawns:end=>SPAWNS[id].map(([u,w])=>({x:L.x+u,z:L.z+w*end,yaw:Math.atan2(u*.35,w*end)})),
   showZone(on,ink,part=0){const r=m.ring;if(!r)return;r.visible=on;if(on){r.material.color.set(ink);r.scale.setScalar(1+.02*sin(now*5));r.material.opacity=.55+.4*part}},
   stage(){const s=I.stage;return {x:L.x+s.u,y:L.y+.1,z:L.z+s.w,yaw:s.yaw,from:s.from,look:s.look}}}
  return m
 }
 const SPAWNS={outpost:[[-2.6,13.3],[2.6,13.3],[-6.8,13],[6.8,13]],yard:[[-3,20],[3,20],[-9,19.6],[8,19.8]],ruins:[[-2.4,12.3],[2.4,12.3],[-7,12],[7,12]]}
 for(const id in GRAND)SPAWNS[id]=GRAND[id].spawns
 function hideZones(){for(const m of Object.values(made))if(m.ring)m.ring.visible=false}
 // Footsteps: metal on the dock and the containers' ramps, stone elsewhere.
 function footing(x,z){const L=duelLotAt(x,z);return L?.id==='yard'&&x-L.x>10?'wood':'stone'}
 // 2.25.0: what a foot lands on, read from the material of the lot's solid
 // blocks right under it (merged by material, so one ray is cheap). Used by
 // Hearing for every step heard on a PvP map. Null when nothing is found.
 let kindsReady=false;const feet={},kinds=new WeakMap(),probe=new T.Raycaster(),downward=new V(0,-1,0)
 const KIND={stone:/^(ashlar|block[AB]|concrete|pale|precast|dock|paving|rock|sandstone|yardSlab|farStone|crack|form|line|lineY|hazard|stencil|stencilDark|STENCIL|glyph|brick|rosy|plaster|quay|dockWall|dockFloor|verdigris)$/,
  metal:/^(steel|galv|rail|shutter|louvre|blue|red|green|orange|grey|drum\w*|brass|farMetal|wire|navy|olive|yellow|yellowPaint|metal|cable|hull\w*|shipWhite|deckPlate|primer|brassOld)$/,
  tile:/^(marble\w*|terrazzo|mosaic)$/,grate:/^(mesh|chain|grille)$/,wood:/^(wood|planks|pallet|card|bark|root|teak|ebony|parquet|timber|thatch)$/,dirt:/^(earth|mud|moss|leaf)$/,gravel:/^(gravelPatch|litter)$/,
  water:/^(wet|pool|coolPool|oil)$/,cloth:/^(liner|net|green2|wrap|paper|runner|velvet\w*|linen|tarp|rope)$/,rubber:/^(rubber|tire|tyre)$/}
 function kindOf(mat){
  if(!mat)return null
  if(!kindsReady&&M){kindsReady=true;for(const [k,v] of Object.entries(M))for(const [kind,re] of Object.entries(KIND))if(v&&typeof v==='object'&&re.test(k)&&!kinds.has(v))kinds.set(v,kind)}
  return kinds.get(Array.isArray(mat)?mat[0]:mat)||null
 }
 function underfoot(x,y,z){
  const L=duelLotAt(x,z),list=L&&feet[L.id];if(!list)return footing(x,z)
  probe.set(new V(x,y+.55,z),downward);probe.far=1.4
  for(const h of probe.intersectObjects(list,true)){const k=kindOf(h.object.material);if(k)return k}
  return footing(x,z)
 }

 // ---------- building
 let M=null
 function materials(){
  if(M)return M
  const tin=(c,r=.55)=>{const o=std(c,{map:maps.concrete_wall_007_diff_1k,normalMap:maps.rusty_corrugated_iron_nor_gl_1k,roughness:r,metalness:.3,side:T.DoubleSide});if(typeof BuildFinish!=='undefined')BuildFinish.age(o,'rusty_corrugated_iron');stainable(o,true);return o}
  M={concrete:surface('concrete_wall_007',0xb3ad9b),pale:surface('cracked_concrete_wall',0xd2cdbb),
   wood:splitWood,planks:lumber,metal:blackMetal,
   blue:tin(0x35618a),red:tin(0x8e3426),green:tin(0x4a6e3e),orange:tin(0xb8692c),grey:tin(0x8a8e8f),
  }
  for(const k of ['concrete','pale'])stainable(M[k],true)
  // 2.24.1 dressing materials. Small generated patterns (wire mesh, chain
  // link, netting, ground grit) and the game's own scanned surfaces.
  const wireTex=(draw,n=128)=>{const t=canvasTex(n,n,(c,w,h)=>{c.clearRect(0,0,w,h);draw(c,w,h)});t.wrapS=t.wrapT=T.RepeatWrapping;return t}
  const grid=wireTex((c,w,h)=>{c.strokeStyle='#c9ccc6';c.lineWidth=5;for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*w/4,0);c.lineTo(i*w/4,h);c.stroke();c.beginPath();c.moveTo(0,i*h/4);c.lineTo(w,i*h/4);c.stroke()}});grid.repeat.set(4,4)
  const chainT=wireTex((c,w,h)=>{c.strokeStyle='#b8bcb6';c.lineWidth=3;for(let i=-8;i<16;i++){c.beginPath();c.moveTo(i*16,0);c.lineTo(i*16+h,h);c.stroke();c.beginPath();c.moveTo(i*16,h);c.lineTo(i*16+h,0);c.stroke()}});chainT.repeat.set(8,4)
  const netT=wireTex((c,w,h)=>{c.strokeStyle='#3b3f27';c.lineWidth=2;for(let i=-16;i<32;i++){c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24+w*.5,h);c.stroke();c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24-w*.5,h);c.stroke()}for(let i=0;i<520;i++){const x=i*149.7%w,y=i*83.3%h,r=6+i%12;c.fillStyle=['#4d5f2d','#39491f','#67703a','#5b4c2b','#2d3b1b'][i%5];c.beginPath();c.ellipse(x,y,r,r*.42,i*1.3,0,TAU);c.fill()}},256);netT.repeat.set(3,3)
  const grit=(base,spots,n=256)=>{const t=canvasTex(n,n,(c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);for(let i=0;i<4200;i++){c.fillStyle=spots[i%spots.length];c.globalAlpha=.08+.25*((i*.618)%1);const r=.6+((i*.37)%1)*2.4;c.beginPath();c.arc(i*97.3%w,i*57.1%h,r,0,TAU);c.fill()}c.globalAlpha=1});t.wrapS=t.wrapT=T.RepeatWrapping;return t}
  const dirtT=grit('#5b4a33',['#3f3121','#7a664a','#2f2618','#8c7a5a','#55603a'])
  M.liner=surface('hessian_380',0xa08f66);M.earth=std(0xffffff,{map:dirtT,roughness:1})
  M.mesh=std(0xc2c6c0,{map:grid,alphaTest:.5,side:T.DoubleSide,metalness:.6,roughness:.45})
  M.chain=std(0xb4b8b2,{map:chainT,alphaTest:.4,side:T.DoubleSide,metalness:.6,roughness:.45});M.wire=std(0x9a9d98,{metalness:.7,roughness:.4})
  M.net=std(0xaaa892,{map:netT,alphaTest:.35,side:T.DoubleSide,roughness:1})
  M.precast=surface('concrete_wall_007',0xc4bfae);stainable(M.precast,true);M.stain=std(0x2a2620,{transparent:true,opacity:.22,depthWrite:false,roughness:1})
  M.oil=std(0x0d0d0c,{transparent:true,opacity:.45,depthWrite:false,roughness:.25})
  M.yellowPaint=std(0xc89a25,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.3,roughness:.55});M.pallet=lumber;M.wrap=std(0xd8dcd6,{transparent:true,opacity:.86,roughness:.25,metalness:.1})
  M.tire=std(0x161616,{roughness:.92});M.cable=std(0x1d1f1c,{roughness:.6})
  M.drumBlue=std(0x2c4f7c,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.4,roughness:.5});M.drumRed=std(0x8a2c22,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.4,roughness:.5});M.drumOlive=std(0x4a5530,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.4,roughness:.55})
  // Broken stone: the rock scan reads as raw fracture on small chips and rubble.
  M.rock=surface('rock_face_01',0x9a968a)
  finish()
  return M
 }
 // ---------- 2.24.4 finish: scanned surfaces in place of the flat colours,
 // painted decals and wear, and the mood pieces (glows, haze, mist). Every
 // pattern is drawn here, from a fixed seed, and is original.
 function finish(){
  let q=7741;const r=()=>(q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296
  const has=n=>typeof DATA==='undefined'||!!DATA[n]
  // A scanned photo surface by its DATA name; *_diff_1k sets first, then the plain ones.
  const scan=(n,tint,o={})=>{const map=maps[n+'_diff_1k']||maps[n]||maps[n+'_Diffuse'],normalMap=maps[n+'_nor_gl_1k']||maps[n+'_norm']||maps[n+'_nor_gl'];const m=std(tint,{map,normalMap,roughness:.9,...o});if(m.normalScale)m.normalScale.set(.8,.8);return m}
  // Weather and edge wear from BuildFinish for the new surfaces too.
  const wear=(m,kind,look,edge,bare)=>{if(typeof BuildFinish==='undefined')return m;BuildFinish.kinds[kind]??={a:look,edge,bare};BuildFinish.age(m,kind);stainable(m,true);return m}
  const tex=(w,h,draw,rep=null)=>{const t=canvasTex(w,h,(c,W,H)=>{c.clearRect(0,0,W,H);draw(c,W,H)});t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(...rep);return t}
  const speck=(c,W,H,n,cols,a0,a1,s0,s1)=>{for(let i=0;i<n;i++){c.globalAlpha=a0+(a1-a0)*r();c.fillStyle=cols[i%cols.length];const s=s0+(s1-s0)*r()**2;c.beginPath();c.ellipse(r()*W,r()*H,s,s*(.4+.6*r()),r()*PI,0,TAU);c.fill()}c.globalAlpha=1}
  const decal=(map,o={})=>std(0xffffff,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,roughness:.9,...o})
  // Safety paint: yellow and black bands, chipped to bare metal and dirty low down.
  const hazardT=tex(256,256,(c,W,H)=>{c.fillStyle='#c99a22';c.fillRect(0,0,W,H);c.fillStyle='#1d1b17';for(let i=-4;i<8;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64+32,0);c.lineTo(i*64+32+H,H);c.lineTo(i*64+H,H);c.fill()}
   speck(c,W,H,900,['#6d6a62','#4a3a26','#8a7a55','#2a2520'],.15,.6,.5,3);for(let i=0;i<60;i++){c.globalAlpha=.25;c.fillStyle='#3b2a18';c.fillRect(r()*W,r()*H,1+r()*2,6+r()*30)}c.globalAlpha=1})
  M.hazard=wear(std(0xffffff,{map:hazardT,normalMap:maps.rusty_corrugated_iron_nor_gl_1k,metalness:.35,roughness:.62}),'duel_paint',[.55,.6,.45,.05],.6,0x8a8478)
  if(M.hazard.normalScale)M.hazard.normalScale.set(.15,.15)
  // Painted steel: the rust scan under a coat of paint, worn through at the edges.
  const paint=(tint,rough=.55,metal=.45)=>wear(std(tint,{map:maps.concrete_wall_007_diff_1k,metalness:metal,roughness:rough}),'duel_paint',[.55,.6,.45,.05],.6,0x8a8478)
  M.steel=paint(0x6f8079);M.yellow=paint(0xd49a1e,.5,.35);M.rail=paint(0xb8a24a,.5,.4);M.navy=paint(0x46617c);M.olive=paint(0x6c7552,.7,.3)
  M.galv=std(0xa9aca8,{map:maps.concrete_wall_007_diff_1k,metalness:.75,roughness:.42})
  M.rubber=std(0x161513,{map:maps.hessian_380_diff_1k,roughness:.92})
  M.glass=std(0x1d2522,{metalness:.6,roughness:.12,envMapIntensity:1.4})
  // Ground and stone: scanned photo surfaces.
  M.mud=wear(scan('brown_mud_leaves_01',0xd2c3a3),'duel_mud',[.2,0,0,.5],0,0x6b5a44)
  M.paving=wear(scan('large_sandstone_blocks',0xbdb4a0),'duel_stone',[.75,.55,0,.75],.45,0xd8ccb0)
  M.ashlar=wear(scan('large_sandstone_blocks',0xa79f8a),'duel_stone',[.75,.55,0,.75],.45,0xd8ccb0)
  M.sandstone=wear(scan('mossy_sandstone',0xc2bba5),'duel_mossy',[.8,.6,0,1],.35,0xcfc4a6)
  // Single dressed stones: lichen-spotted and pitted rock, no block joints of their own.
  M.blockA=wear(scan('mossy_rock',0xd2c8ad),'duel_mossy',[.8,.6,0,1],.35,0xcfc4a6);M.blockB=wear(scan('rock_pitted_mossy',0xa49d90),'duel_stone',[.75,.55,0,.75],.45,0xd8ccb0)
  M.bark=scan('palm_tree_bark',0x5e574b);M.root=scan('bark_brown_02',0x7c6d5a)
  M.yardSlab=wear(surface('concrete_wall_007',0x8e8a80,.86),'concrete_wall_007');M.dock=surface('cracked_concrete_wall',0xa8a395);stainable(M.dock,true);stainable(M.yardSlab,true)
  // Moss as the scan cuts it: torn patches, not a green plank.
  M.moss=std(0xb8c290,{map:maps.moss_01_diff_1k,normalMap:maps.moss_01_nor_gl_1k,alphaMap:maps.moss_01_alpha,alphaTest:.4,roughness:.95,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1})
  if(!has('moss_01_alpha'))M.moss.alphaMap=null
  // Hanging vines and creepers, drawn as leaves on strands.
  const vineT=tex(256,512,(c,W,H)=>{for(let s=0;s<9;s++){let x=12+s*29+r()*10,y=0;c.strokeStyle='#2e3a18';c.lineWidth=2;c.beginPath();c.moveTo(x,0);const len=H*(.45+.55*r());while(y<len){y+=6;x+=Math.sin(y*.03+s)*1.6;c.lineTo(x,y);if(r()<.55){c.save();c.translate(x,y);c.rotate((r()-.5)*2.4);c.fillStyle=['#3f5a1e','#2f4a17','#55702a','#4b5f22','#6b7b33'][(r()*5)|0];c.beginPath();c.ellipse(5,0,9+r()*6,4+r()*2,0,0,TAU);c.fill();c.restore()}}c.stroke()}})
  M.leaf=std(0xffffff,{map:vineT,alphaTest:.45,side:T.DoubleSide,roughness:.8})
  // Worn line paint for the yard.
  const lineT=tex(64,256,(c,W,H)=>{c.fillStyle='#e6dfc4';c.fillRect(0,0,W,H);c.globalCompositeOperation='destination-out';speck(c,W,H,500,['#000'],.3,1,1,7);c.globalCompositeOperation='source-over';speck(c,W,H,300,['#59544a','#8a8270'],.2,.5,1,3)})
  M.line=decal(lineT,{roughness:.75});M.lineY=decal(lineT,{color:0xe0b23a,roughness:.75})
  // One sheet of stencils and markings, each in a 256 x 64 cell.
  const STENCIL=['BAY 01','BAY 02','BAY 03','STACK C','STACK D','NO STEP','KEEP CLEAR','DANGER  HV','LANE 3','LANE 4','FIRE POINT','B-7','AMMO','FUEL','DRAIN','EXIT  >','AREA 9','TALLIS-4','OKRA LINE','GATE B','GATE A','NO SMOKING','WATCH STEP','CNPU 204118','DOCK 2','DOCK 1','SPILL KIT','MUSTER','PUMP 2','LEVEL','TLKU 551902','> > >']
  M.STENCIL=STENCIL
  const stencilT=tex(1024,512,(c,W,H)=>{c.textAlign='center';c.textBaseline='middle';STENCIL.forEach((s,i)=>{const x=(i%4)*256+128,y=((i/4)|0)*64+32;c.fillStyle='#ece5cf';c.font='bold 40px Arial';c.fillText(s,x,y,236);c.fillStyle='#000';for(const k of [-1,0,1]){c.globalCompositeOperation='destination-out';c.fillRect(x-120+60*(k+1)+r()*40,y-22,2,44)}c.globalCompositeOperation='source-over'})
   c.globalCompositeOperation='destination-out';speck(c,W,H,2600,['#000'],.2,.9,.5,3.5);c.globalCompositeOperation='source-over'})
  M.stencil=decal(stencilT,{color:0xd9d2bf});M.stencilDark=decal(stencilT,{color:0x22201c})
  // Cracks, rust runs, oil, tyre marks and leaf litter: alpha decals.
  const crackT=tex(256,256,(c,W,H)=>{c.strokeStyle='#14110d';for(let k=0;k<5;k++){let x=W/2+(r()-.5)*40,y=H/2+(r()-.5)*40,a=r()*TAU;c.lineWidth=2.4;c.beginPath();c.moveTo(x,y);for(let i=0;i<26;i++){a+=(r()-.5)*.9;x+=Math.cos(a)*6;y+=Math.sin(a)*6;c.lineTo(x,y);c.lineWidth=max(.6,2.4-i*.08);if(r()<.12){c.stroke();c.beginPath();c.moveTo(x,y)}}c.stroke()}})
  M.crack=decal(crackT,{roughness:.95})
  const runT=tex(256,256,(c,W,H)=>{for(let i=0;i<34;i++){const x=6+r()*244,w=1+r()*3.5,top=r()*H*.2,g=c.createLinearGradient(0,top,0,top+H*(.3+.6*r()));g.addColorStop(0,'rgba(92,42,14,.55)');g.addColorStop(.35,'rgba(70,34,14,.28)');g.addColorStop(1,'rgba(60,30,12,0)');c.fillStyle=g;c.fillRect(x,top,w,H)}})
  M.rustRun=decal(runT,{roughness:.8});M.grimeRun=decal(runT,{color:0x3c3a36,roughness:.95})
  const oilT=tex(256,256,(c,W,H)=>{for(let i=0;i<26;i++){const x=W/2+(r()-.5)*W*.5,y=H/2+(r()-.5)*H*.5,s=20+r()*60,g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,'rgba(8,8,7,.75)');g.addColorStop(.7,'rgba(12,11,9,.35)');g.addColorStop(1,'rgba(12,11,9,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,s,0,TAU);c.fill()}})
  M.oil=decal(oilT,{roughness:.18,metalness:.2});M.wet=decal(oilT,{color:0x4a463c,roughness:.05,opacity:.55})
  const tyreT=tex(128,512,(c,W,H)=>{for(const x0 of [30,98]){for(let y=0;y<H;y+=6){c.globalAlpha=.25+.4*r();c.fillStyle='#0d0c0b';c.fillRect(x0-14+Math.sin(y*.012)*6,y,28,3)}}c.globalAlpha=1})
  M.tyre=decal(tyreT,{roughness:.6})
  const litterT=tex(512,512,(c,W,H)=>{for(let i=0;i<420;i++){c.save();c.translate(r()*W,r()*H);c.rotate(r()*TAU);c.fillStyle=['#6b4a24','#7d5a2c','#4f3a1c','#8c6d38','#5a5a26','#3f4a1f'][(r()*6)|0];c.globalAlpha=.7+.3*r();const s=5+r()*9;c.beginPath();c.ellipse(0,0,s,s*.42,0,0,TAU);c.fill();c.strokeStyle='rgba(30,20,10,.6)';c.lineWidth=1;c.beginPath();c.moveTo(-s,0);c.lineTo(s,0);c.stroke();c.restore()}c.globalAlpha=1;speck(c,W,H,500,['#2a241a','#5d5240'],.3,.7,.5,2)})
  M.litter=decal(litterT,{alphaTest:.3,transparent:false,depthWrite:true,roughness:.95})
  const gravelT=tex(512,512,(c,W,H)=>{speck(c,W,H,5200,['#6f6a60','#8d877a','#4e4a43','#a39c8c','#5e5a50'],.75,1,1.2,4.5);c.globalCompositeOperation='destination-in';const g=c.createRadialGradient(W/2,H/2,W*.2,W/2,H/2,W*.5);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H)})
  M.gravelPatch=decal(gravelT,{roughness:.95})
  // Ruin carving: an invented band of steps, spirals and eyes cut into the stone.
  const glyphT=tex(512,128,(c,W,H)=>{c.strokeStyle='rgba(20,16,10,.8)';c.lineWidth=5;for(let i=0;i<8;i++){const x=32+i*64,k=i%4;c.beginPath();if(k===0){for(let a=0;a<TAU*2.2;a+=.2){const rr=4+a*3.2;c.lineTo(x+Math.cos(a)*rr,64+Math.sin(a)*rr)}}else if(k===1){c.moveTo(x-24,100);c.lineTo(x-24,76);c.lineTo(x-8,76);c.lineTo(x-8,52);c.lineTo(x+8,52);c.lineTo(x+8,28);c.lineTo(x+24,28)}else if(k===2){c.ellipse(x,64,24,14,0,0,TAU);c.moveTo(x+7,64);c.arc(x,64,7,0,TAU)}else{c.moveTo(x-22,30);c.lineTo(x,98);c.lineTo(x+22,30);c.moveTo(x-12,30);c.lineTo(x,62);c.lineTo(x+12,30)}c.stroke()}c.strokeRect(6,8,W-12,H-16)})
  M.glyph=decal(glyphT,{roughness:.95})
  // Cast concrete: the joints of the formwork panels and the tie holes in rows.
  const formT=tex(256,128,(c,W,H)=>{c.strokeStyle='rgba(28,25,20,.55)';c.lineWidth=2;c.strokeRect(1,1,W-2,H-2);c.strokeStyle='rgba(255,250,235,.12)';c.lineWidth=1;c.strokeRect(4,4,W-8,H-8)
   for(const x of [32,96,160,224])for(const y of [26,102]){const g=c.createRadialGradient(x,y,0,x,y,10);g.addColorStop(0,'rgba(20,16,12,.9)');g.addColorStop(.35,'rgba(30,24,18,.7)');g.addColorStop(.6,'rgba(90,50,22,.25)');g.addColorStop(1,'rgba(90,50,22,0)');c.fillStyle=g;c.fillRect(x-10,y-10,20,20)
    const v=c.createLinearGradient(0,y,0,y+40+r()*40);v.addColorStop(0,'rgba(80,44,18,.22)');v.addColorStop(1,'rgba(80,44,18,0)');c.fillStyle=v;c.fillRect(x-1.5,y,3,80)}})
  M.form=decal(formT,{roughness:.9})
  // Lights and air: these cost one draw call each for the whole lot.
  const glowT=tex(128,128,(c,W,H)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,H)})
  M.glowT=glowT
  // 2.26: the mask is the glow over black. The picture alone is white all
  // over with only its see-through part fading, which as a mask is a hard disc.
  const glowMask=tex(128,128,(c,W,H)=>{c.fillStyle='#000';c.fillRect(0,0,W,H);c.drawImage(glowT.image,0,0)})
  const add=(color,opacity)=>std(0x000000,{emissive:color,emissiveMap:glowMask,alphaMap:glowMask,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,roughness:1})
  M.pool=add(0xffc98a,.3);M.sodium=add(0xff9a3c,.4);M.coolPool=add(0xcfe2ff,.25)
  M.bulb=std(0x2a2418,{emissive:0xfff1cf,emissiveIntensity:2.2,roughness:.4});M.sodiumBulb=std(0x30200c,{emissive:0xffa04a,emissiveIntensity:2.4,roughness:.4});M.redBulb=std(0x300a08,{emissive:0xff3020,emissiveIntensity:2,roughness:.4})
  const hazeT=tex(256,128,(c,W,H)=>{for(let i=0;i<40;i++){const x=r()*W,y=H*(.35+.4*r()),s=30+r()*60,g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,H)}c.globalCompositeOperation='destination-in';const v=c.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(.45,'#000');v.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=v;c.fillRect(0,0,W,H);const u=c.createLinearGradient(0,0,W,0);u.addColorStop(0,'rgba(0,0,0,0)');u.addColorStop(.2,'#000');u.addColorStop(.8,'#000');u.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=u;c.fillRect(0,0,W,H)})
  const haze=(color,opacity)=>flat(color,{map:hazeT,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
  M.hazeWarm=haze(0xf2c48c,.5);M.hazeCool=haze(0x9fb0bd,.45);M.mist=haze(0xe6ece8,.55);M.hazeGreen=haze(0xb8c7a2,.42);M.groundMist=haze(0xe6ece8,.2)
  const rayT=tex(64,256,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='destination-in';const u=c.createLinearGradient(0,0,W,0);u.addColorStop(0,'rgba(0,0,0,0)');u.addColorStop(.5,'#000');u.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=u;c.fillRect(0,0,W,H)})
  M.ray=flat(0xfff1d6,{map:rayT,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  // Grilles, louvres and windows.
  const grilleT=tex(128,128,(c,W,H)=>{c.fillStyle='#1b1c1b';c.fillRect(0,0,W,H);c.strokeStyle='#8d918c';c.lineWidth=3;for(let i=8;i<64;i+=9){c.beginPath();c.arc(64,64,i,0,TAU);c.stroke()}c.beginPath();c.moveTo(0,64);c.lineTo(W,64);c.moveTo(64,0);c.lineTo(64,H);c.stroke()})
  M.grille=std(0xffffff,{map:grilleT,metalness:.5,roughness:.5})
  const louvreT=tex(128,128,(c,W,H)=>{c.fillStyle='#9a9c97';c.fillRect(0,0,W,H);for(let y=6;y<H;y+=12){c.fillStyle='#262624';c.fillRect(6,y,W-12,6);c.fillStyle='#c9cbc5';c.fillRect(6,y+6,W-12,1)}speck(c,W,H,200,['#5a3a20','#3a3a36'],.2,.5,1,3)})
  M.louvre=std(0xffffff,{map:louvreT,metalness:.4,roughness:.55})
  const shutterT=tex(256,256,(c,W,H)=>{c.fillStyle='#8f938e';c.fillRect(0,0,W,H);for(let y=0;y<H;y+=10){c.fillStyle='#5f625e';c.fillRect(0,y,W,2);c.fillStyle='#b3b7b0';c.fillRect(0,y+2,W,1)}speck(c,W,H,700,['#5a3a1c','#3e2c1c','#6b6b63'],.15,.5,1,5)})
  M.shutter=std(0xffffff,{map:shutterT,metalness:.5,roughness:.55})
  // Brass for spent cases, cardboard and paper.
  M.brass=std(0xb88a3a,{metalness:.9,roughness:.32});M.paper=std(0xd9d2bd,{roughness:.95,side:T.DoubleSide});M.card=std(0x9b7a50,{map:maps.hessian_380_diff_1k,roughness:.95})
  M.green2=std(0x3c4a26,{map:maps.hessian_380_diff_1k,roughness:.95})
  M.far=std(0x515b4c,{roughness:1});M.farStone=std(0x9a947f,{map:maps.mossy_sandstone,roughness:1});M.farMetal=std(0x6c706d,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.3,roughness:.7})
 }
 // ---------- 2.24.4 kit: shared by the three lots and Sluice. Pieces made with
 // bev/sbar join the lot's merged blocks (they stop bullets, like the rest of a
 // structure); everything else goes into one decor group per lot that bullets
 // pass through: decals, fixtures, glows, plants, haze and the backdrop. The
 // decor group is merged by material at the end, so it costs a few draw calls.
 function kit({X,Y,Z,block,floorY,M}){
  const bulbs=[],D=group(scene,X,Y,Z),glows={warm:[],sodium:[],red:[],cool:[]},greens=[]
  const dec=(geo,mat,u,y,w,a=0)=>{const o=mesh(D,geo,mat,u,y,w);o.rotation.y=a;return o}
  // World-scale box projection: 2.32 m to one repeat of a scan, as part() does.
  const wuv=(g,s=2.32)=>{g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),ou=rnd(),ov=rnd()
   for(let i=0;i<p.count;i++){const ax=abs(n.getX(i)),ay=abs(n.getY(i)),az=abs(n.getZ(i));let a,b;if(ay>=ax&&ay>=az){a=p.getX(i);b=p.getZ(i)}else if(ax>=az){a=p.getZ(i);b=p.getY(i)}else{a=p.getX(i);b=p.getY(i)}uv[i*2]=ou+a/s;uv[i*2+1]=ov+b/s}
   g.setAttribute('uv',new T.BufferAttribute(uv,2));return g}
  const bevGeo=(wu,h,d,r)=>wuv(new B.RoundedBoxGeometry(wu,h,d,1,max(.002,min(r,wu/2.1,h/2.1,d/2.1))))
  const bev=(mat,u,y,w,wu,h,d,a=0,r=.04,roll=0)=>{const b=block(u,w),o=mesh(b,bevGeo(wu,h,d,r),mat,X+u-b.position.x,y,Z+w-b.position.z);o.rotation.set(0,a,roll,'YXZ');return o}
  const dbev=(mat,u,y,w,wu,h,d,a=0,r=.03,roll=0)=>{const o=dec(bevGeo(wu,h,d,r),mat,u,y,w);o.rotation.set(0,a,roll,'YXZ');return o}
  const segGeo=(a,b,r,n=8,r2=r)=>{const A=new V(...a),E=new V(...b),d=E.clone().sub(A),g=new T.CylinderGeometry(r2,r,d.length(),n,1);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()));g.translate(...A.lerp(E,.5).toArray());return g}
  const bar=(a,b,r,mat,n=8,r2=r)=>mesh(D,segGeo(a,b,r,n,r2),mat)
  const sbar=(a,b,r,mat,n=8)=>{const bl=block(a[0],a[2]),g=segGeo(a,b,r,n);g.translate(X-bl.position.x,0,Z-bl.position.z);return mesh(bl,g,mat)}
  const ball=(mat,p,r,n=8)=>mesh(D,new T.SphereGeometry(r,n,Math.max(4,n/2)),mat,...p)
  // A pipe through points, with a collar at each bend.
  const pipe=(pts,r,mat,n=10)=>{for(let i=1;i<pts.length;i++)bar(pts[i-1],pts[i],r,mat,n);for(let i=1;i<pts.length-1;i++)ball(mat,pts[i],r*1.18,n)
   for(let i=1;i<pts.length;i++){const a=new V(...pts[i-1]),b=new V(...pts[i]),len=a.distanceTo(b);for(let t=1.2;t<len-.3;t+=2.4){const p=a.clone().lerp(b,t/len).toArray(),q=a.clone().lerp(b,(t+.04)/len).toArray();bar(p,q,r*1.22,M.metal,n)}}}
  // A cable hanging between two points.
  const sag=(a,b,drop,r,mat=M.cable)=>{const A=new V(...a),E=new V(...b),C=A.clone().lerp(E,.5);C.y-=drop*2;mesh(D,new T.TubeGeometry(new T.QuadraticBezierCurve3(A,C,E),14,r,4),mat)}
  // Decals: a cell of the stencil sheet, or the whole of any other decal map.
  const cell=(g,i,cols=4,rows=8)=>{const uv=g.attributes.uv,cx=i%cols,cy=(i/cols)|0;for(let k=0;k<uv.count;k++)uv.setXY(k,(cx+uv.getX(k))/cols,1-(cy+1-uv.getY(k))/rows);return g}
  const st=s=>max(0,M.STENCIL.indexOf(s))
  const floor=(mat,u,w,sx,sz,a=0,lift=.012,c=null)=>{const g=new T.PlaneGeometry(sx,sz).rotateX(-PI/2);if(c!==null)cell(g,c);return dec(g,mat,u,floorY(u,w)+lift,w,a)}
  // A wall decal faces where `a` points: 0 is +w, PI/2 is +u.
  const wall=(mat,u,y,w,sx,sy,a=0,c=null)=>{const g=new T.PlaneGeometry(sx,sy);if(c!==null)cell(g,c);return dec(g,mat,u,y,w,a)}
  const fw=(a,d)=>[sin(a)*d,cos(a)*d]
  const glow=(kind,u,y,w)=>glows[kind].push(u,y,w)
  // A wall lamp: plate, arm, shade and lit lens, its glow, the pool it throws.
  const fixture=(u,y,w,a,kind='warm',pool=1)=>{const [fu,fq]=fw(a,1),bulb=kind==='sodium'?M.sodiumBulb:kind==='cool'?M.bulb:M.bulb
   dbev(M.metal,u+fu*.02,y,w+fq*.02,.16,.24,.04,a,.01)
   bar([u+fu*.03,y+.06,w+fq*.03],[u+fu*.2,y+.13,w+fq*.2],.014,M.metal,6)
   dbev(M.navy,u+fu*.25,y+.14,w+fq*.25,.34,.08,.2,a,.02);dbev(bulb,u+fu*.25,y+.095,w+fq*.25,.28,.02,.14,a,.005)
   glow(kind,u+fu*.27,y+.05,w+fq*.27);lamps.push(new V(X+u+fu*.25,Y+y,Z+w+fq*.25));bulbs.push({x:X+u+fu*.3,y:Y+y,z:Z+w+fq*.3,cool:kind==='cool'})
   if(pool)floor(kind==='sodium'?M.sodium:kind==='cool'?M.coolPool:M.pool,u+fu*(.6+y*.12),w+fq*(.6+y*.12),2.2*pool+y*.5,2.2*pool+y*.5,0,.02)}
  // A floodlight on a pole or a mast head: square lamp head, visor, glow.
  const flood=(u,y,w,a,kind='sodium',big=1)=>{const [fu,fq]=fw(a,1);dbev(M.metal,u,y,w,.42*big,.34*big,.16,a,.02);dbev(kind==='sodium'?M.sodiumBulb:M.bulb,u+fu*.085,y,w+fq*.085,.36*big,.28*big,.01,a,.004)
   dbev(M.metal,u+fu*.14,y+.19*big,w+fq*.14,.44*big,.02,.16,a,.004,-.25);glow(kind,u+fu*.2,y,w+fq*.2)}
  const ladder=(u,y0,y1,w,a,width=.42,mat=M.metal)=>{const c=cos(a),s=sin(a);for(const k of [-1,1])bar([u+k*width/2*c,y0,w-k*width/2*s],[u+k*width/2*c,y1,w-k*width/2*s],.022,mat,6);for(let y=y0+.25;y<y1-.05;y+=.3)bar([u-width/2*c,y,w+width/2*s],[u+width/2*c,y,w-width/2*s],.014,mat,6)}
  const rail=(a,b,h=1,mat=M.rail,posts=1.6)=>{const A=new V(...a),E=new V(...b),n=Math.max(1,Math.round(A.distanceTo(E)/posts));for(let i=0;i<=n;i++){const p=A.clone().lerp(E,i/n);bar([p.x,p.y,p.z],[p.x,p.y+h,p.z],.022,mat,6)}for(const k of [h,h*.5])bar([A.x,A.y+k,A.z],[E.x,E.y+k,E.z],.02,mat,6)}
  // A boxed air-conditioning unit hung on a wall, facing a.
  const aircon=(u,y,w,a)=>{const [fu,fq]=fw(a,1);dbev(M.galv,u+fu*.3,y,w+fq*.3,.9,.62,.55,a,.03);wall(M.grille,u+fu*.58,y,w+fq*.58,.46,.46,a);for(const k of [-.3,.3]){const c=cos(a),s=sin(a);bar([u+k*c,y-.33,w-k*s],[u+k*c+fu*.55,y-.33,w-k*s+fq*.55],.015,M.metal,4)}
   pipe([[u+fu*.08,y-.2,w+fq*.08],[u+fu*.08,y-.9,w+fq*.08]],.018,M.cable,6);wall(M.rustRun,u+fu*.015,y-.9,w+fq*.015,.5,1.2,a)}
  const vent=(u,y,w,h=.7,r=.09)=>{bar([u,y,w],[u,y+h,w],r,M.galv,10);mesh(D,new T.ConeGeometry(r*2.1,r*1.4,10),M.galv,u,y+h+r*.6,w)}
  const box3=(mat,u,y,w,wu,h,d,a=0)=>dbev(mat,u,y,w,wu,h,d,a,.012)
  // Formwork panels over a wall face from (u0,w0) to (u1,w1), between heights y0 and y1, facing a.
  const panels=(u0,w0,u1,w1,y0,y1,a,pw=2.4,ph=1.2)=>{const len=hypot(u1-u0,w1-w0),n=Math.max(1,Math.round(len/pw)),m=Math.max(1,Math.round((y1-y0)/ph)),sw=len/n,sh=(y1-y0)/m
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){const t=(i+.5)/n;wall(M.form,u0+(u1-u0)*t,y0+(j+.5)*sh,w0+(w1-w0)*t,sw,sh,a)}}
  // Instanced scatter, one draw call per kind: [u,y,w,scale,yaw,pitch,roll,scaleY].
  const many=(geo,mat,list,shadow=false)=>{if(!list.length)return null;const im=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D()
   list.forEach(([u,y,w,s=1,ry=0,rx=0,rz=0,sy=s],i)=>{o.position.set(u,y,w);o.rotation.set(rx,ry,rz);o.scale.set(s,sy,s);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=shadow;im.receiveShadow=true;D.add(im);return im}
  // Spent cases, chips, papers and stones over an area, all on the floor.
  const casings=(u,w,r,n)=>{const l=[];for(let i=0;i<n;i++){const a=rnd()*TAU,d=r*Math.sqrt(rnd()),uu=u+d*cos(a),ww=w+d*sin(a);l.push([uu,floorY(uu,ww)+.006,ww,1,rnd()*TAU,PI/2,0])}return l}
  const chips=(u,w,r,n,s=.05)=>{const l=[];for(let i=0;i<n;i++){const a=rnd()*TAU,d=r*Math.sqrt(rnd()),uu=u+d*cos(a),ww=w+d*sin(a),k=s*(.4+rnd());l.push([uu,floorY(uu,ww)+k*.3,ww,k,rnd()*TAU,rnd()*PI,0,k*.6])}return l}
  const green=(u,w,n,spread,kind='fern',scale=1)=>{for(let i=0;i<n;i++){const uu=u+(rnd()-.5)*spread*2,ww=w+(rnd()-.5)*spread*2;greens.push([kind,uu,floorY(uu,ww),ww,(.65+rnd()*.5)*scale,rnd()*TAU,i])}}
  const haze=(mat,u,y,w,wd,ht,a=0)=>dec(new T.PlaneGeometry(wd,ht),mat,u,y,w,a)
  function done(){
   for(const [k,size,color] of [['warm',.9,0xffd9a0],['sodium',2.6,0xffa149],['red',.8,0xff4a30],['cool',1.6,0xdbe8ff]]){if(!glows[k].length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(glows[k],3));D.add(new T.Points(g,new T.PointsMaterial({map:M.glowT,color,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true})))}
   if(typeof scanGeo!=='undefined'&&typeof scanMat==='function'){
    const sets={fern:scanGeo.fern_02&&[2,3].map(i=>scanGeo.fern_02[i]).filter(Boolean),grass:scanGeo.grass_medium_01&&[3,4,5].map(i=>scanGeo.grass_medium_01[i]).filter(Boolean)}
    if(sets.grass?.length)M.grass??=scanMat('grass_medium_01',true)
    for(const kind of ['fern','grass']){const geos=sets[kind];if(!geos?.length)continue;const mat=kind==='fern'?(M.fernScan??=scanMat('fern_02',true)):M.grass;geos.forEach((g,j)=>many(g,mat,greens.filter(e=>e[0]===kind&&e[6]%geos.length===j).map(([,u,y,w,s,a])=>[u,y,w,s,a])))}
   }
   // Merge the rest by material.
   const sets=new Map();D.updateMatrixWorld(true)
   for(const o of [...D.children]){if(!o.isMesh||o.isInstancedMesh)continue
    let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();o.updateMatrix();g.applyMatrix4(o.matrix)
    for(const n in g.attributes)if(!['position','normal','uv'].includes(n))g.deleteAttribute(n)
    if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
    if(!sets.has(o.material))sets.set(o.material,[]);sets.get(o.material).push(g);D.remove(o)}
   for(const [mat,list] of sets){const g=U.mergeGeometries(list),n=g.attributes.position.count
    if(mat.userData.aged){const rim=new Float32Array(n*4),aged=new Float32Array(n*4),p=g.attributes.position;for(let i=0;i<n;i++){rim.set([9,9,18,18],i*4);aged.set([-1,0,0,p.getY(i)-floorY(p.getX(i),p.getZ(i))],i*4)}g.setAttribute('rim',new T.BufferAttribute(rim,4));g.setAttribute('aged',new T.BufferAttribute(aged,4))}
    const o=mesh(D,g,mat);o.castShadow=!mat.transparent&&!mat.alphaTest&&mat.blending===T.NormalBlending&&!mat.userData.noShadow;o.receiveShadow=true}
   D.updateMatrixWorld(true);for(const o of D.children)o.matrixAutoUpdate=false;D.matrixAutoUpdate=false
   if(typeof forts!=='undefined'){D.userData.reach=40;forts.push(D)}
  }
  return {bulbs,feet:undefined,D,dec,wuv,bev,dbev,bevGeo,segGeo,bar,sbar,ball,pipe,sag,floor,wall,st,fw,glow,fixture,flood,ladder,rail,aircon,vent,box3,many,casings,chips,green,haze,panels,done}
 }
 function build(id){
  const m=get(id);if(m.built)return m
  const L=lots[id];if(L.y===null)ground(L.x,L.z)
  m.built=true;materials()
  const keep=seed;seed=51017+id.length*977
  const Y=L.y,X=L.x,Z=L.z,blocks=new Map(),before=GRAND[id]?new Set(scene.children):null
  // Blocks of the lot, each merged on its own so it carries its own shadow.
  const cells=GRAND[id]?.info.blocks
  const block=(u,w)=>{
   // The big maps are cut finer, so every piece is small enough for baked corners.
   if(cells){const [a,b]=cells,i=clamp(Math.floor((u/L.hw+1)/2*a),0,a-1),j=clamp(Math.floor((w/L.hd+1)/2*b),0,b-1),k=i+j*a;if(!blocks.has(k))blocks.set(k,group(scene,X+((i+.5)/a*2-1)*L.hw,Y,Z+((j+.5)/b*2-1)*L.hd));return blocks.get(k)}
   const i=u<0?0:1,j=w<-L.hd/3?0:w<L.hd/3?1:2,k=i+j*2;if(!blocks.has(k))blocks.set(k,group(scene,X+(i?L.hw/2:-L.hw/2),Y,Z+(j-1)*L.hd*2/3));return blocks.get(k)}
  const P=(mat,u,y,w,wu,h,d,solid=true,angle=0,roll=0)=>{const g=block(u,w);return part(g,mat,X+u-g.position.x,y,Z+w-g.position.z,wu,h,d,angle,solid,roll)}
  const both=(mat,u,y,w,...r)=>w?[1,-1].map(s=>P(mat,u,y,w*s,...r)):[P(mat,u,y,0,...r)]
  const cyl=(mat,u,y,w,r,h,n=18,solid=true)=>{const g=block(u,w),o=mesh(g,new T.CylinderGeometry(r,r*1.02,h,n),mat,X+u-g.position.x,y,Z+w-g.position.z);if(solid)barrier(g,X+u-g.position.x,y,Z+w-g.position.z,r*1.8,h,r*1.8,0,'stone');return o}
  const floorY=(u,w,feet)=>L.floor(u,w,feet??K?.feet)
  // Floor slabs in two-metre squares; their joints show.
  const slabs=(mat,alt)=>{for(let w=-L.hd+1;w<L.hd;w+=2)for(let u=-L.hw+1;u<L.hw;u+=2){if(SHAPE[id].ramps.some(([u0,u1,w0,w1])=>u>u0&&u<u1&&w>w0&&w<w1))continue;const f=floorY(u,w),lift=.008*sin(u*7+w*3);P(((u*7+w*3)%5+5)%5===0&&alt?alt:mat,u,f-.15+lift,w,1.985,.3,1.985,false)}}
  const ramp=(mat,[u0,u1,w0,w1,h0,h1])=>{const len=hypot(w1-w0,h1-h0),o=P(mat,(u0+u1)/2,(h0+h1)/2-.16,(w0+w1)/2,u1-u0,.3,len+.06,false);o.rotation.set(-Math.atan2(h1-h0,w1-w0),0,0,'YXZ')}
  // The outer wall, with a gatehouse at each end the spawns stand in.
  const walls=(mat,trim,height=4.4)=>{
   for(const s of [-1,1]){P(mat,s*(L.hw+.15),height/2-.2,0,.3,height,L.hd*2+.6);for(let w=-L.hd+3;w<L.hd;w+=6)P(trim,s*(L.hw-.02),height/2-.15,w,.3,height+.1,.34,false)}
   for(const s of [-1,1]){P(mat,0,height/2-.2,s*(L.hd+.15),L.hw*2+.6,height,.3);P(trim,0,height-.12,s*(L.hd-.02),L.hw*2,.24,.34,false)}
  }
  const mood=id==='yard'?'sodium':'warm',face={outpost:.17,yard:.2,ruins:0}[id]
  const lamp=(u,y,w)=>{const du=L.hw-abs(u),dw=L.hd-abs(w)
   if(min(du,dw)<3.2){const [pu,pw]=dw<=du?[u,Math.sign(w)*(L.hd+face-.02)]:[Math.sign(u)*(L.hw+face-.02),w];K.fixture(pu,y,pw,dw<=du?(w>0?PI:0):(u>0?-PI/2:PI/2),mood)
    if(id==='outpost')K.bar([pu+Math.sign(pu)*.06*(dw>du),2.7,pw+Math.sign(pw)*.06*(dw<=du)],[pu+Math.sign(pu)*.06*(dw>du),y+.4,pw+Math.sign(pw)*.06*(dw<=du)],.05,M.wood,6);return}
   // Under a roof: a caged pendant on its flex.
   K.bar([u,y+.4,w],[u,y+.1,w],.008,M.cable,4);K.dbev(M.navy,u,y+.08,w,.3,.06,.3,0,.02);K.ball(M.bulb,[u,y,w],.05,10)
   for(let i=0;i<4;i++){const a=i*PI/2;K.bar([u+.13*cos(a),y+.06,w+.13*sin(a)],[u+.07*cos(a),y-.1,w+.07*sin(a)],.006,M.metal,4)}
   K.glow('warm',u,y-.02,w);lamps.push(new V(X+u,Y+y,Z+w));K.floor(M.pool,u,w,3.4,3.4,0,.02)}
  const bags=(u,w,len,rows=3,a=0)=>{const g=block(u,w),n=Math.max(2,Math.round(len/.6)),c=cos(a),s=sin(a);for(let r=0;r<rows;r++)for(let i=0;i<n-(r%2);i++){const t=(i-(n-1)/2+(r%2)*.5)*.6;sandbag(g,X+u+t*c-g.position.x,floorY(u,w)+.13+r*.24,Z+w-t*s-g.position.z,a)}barrier(g,X+u-g.position.x,floorY(u,w)+rows*.12,Z+w-g.position.z,len+.1,rows*.24,.5,a,'sand')}
  const crates=(u,w,n=3,a=0)=>{const y=floorY(u,w);for(const [du,dy,dw,s] of [[-.42,0,0,0],[.42,0,0,.06],[0,.55,.02,-.05]].slice(0,n))P(M.wood,u+du*cos(a),y+dy+.275,w-du*sin(a)+dw,.8,.55,.82,true,a+s);for(const k of [-.7,.7])P(M.metal,u+k*cos(a),y+.28,w-k*sin(a),.03,.56,.86,false,a)}
  const jerseyGeo=len=>{const sh=new T.Shape();for(const [x,y] of [[-.3,0],[.3,0],[.3,.07],[.11,.3],[.08,.8],[-.08,.8],[-.11,.3],[-.3,.07]])x===-.3&&y===0?sh.moveTo(x,y):sh.lineTo(x,y);const g=new T.ExtrudeGeometry(sh,{depth:len,bevelEnabled:true,bevelThickness:.02,bevelSize:.015,bevelSegments:1,steps:1});g.translate(0,0,-len/2);return K.wuv(g)}
  const jersey=(u,w,len,a=0)=>{const y=floorY(u,w),g=block(u,w);barrier(g,X+u-g.position.x,y+.18,Z+w-g.position.z,len,.36,.6,a)
   const o=mesh(g,jerseyGeo(len),M.pale,X+u-g.position.x,y,Z+w-g.position.z);o.rotation.y=a+PI/2
   const c=cos(a),s=sin(a);for(const k of [-1,1]){K.wall(M.hazard,u+k*.096*s,y+.62,w+k*.096*c,len*.9,.07,a+(k<0?PI:0));K.wall(M.stencilDark,u+k*.104*s+.3*c,y+.42,w+k*.104*c-.3*s,.5,.13,a+(k<0?PI:0),K.st('KEEP CLEAR'))}
   K.floor(M.grimeRun,u,w,len+.3,.9,a,.011)}
  // A shipping container: corrugated sides, door end with locking bars,
  // corner castings. 6.06 x 2.59 x 2.44 m; turn is 0 along w, PI/2 across.
  const container=(u,w,turn,mat,y0=null,open=false)=>{
   const y=y0??floorY(u,w),c=cos(turn),s=sin(turn),at=(a,b)=>[u+a*c+b*s,w-a*s+b*c]
   const [cu,cw]=at(0,0);P(mat,cu,y+1.295,cw,2.44,2.59,6.06,true,turn)
   for(let i=0;i<24;i++){const z=-2.9+i*.252;for(const k of [-1,1]){const [x,q]=at(k*1.235,z);P(mat,x,y+1.3,q,.03,2.36,.1,false,turn)}}
   for(const e of [-1,1]){for(const k of [-1,1])for(const yy of [.08,2.51]){const [x,q]=at(k*1.15,e*2.96);P(M.metal,x,y+yy,q,.18,.16,.18,false,turn)}
    const [x,q]=at(0,e*3.035);if(e>0){for(const k of [-.75,-.25,.25,.75]){const [bx,bq]=at(k,3.06);P(M.steel,bx,y+1.3,bq,.05,2.3,.05,false,turn)}P(M.metal,x,y+1.3,q,2.3,2.35,.02,false,turn)}else P(mat,x,y+1.3,q,2.3,2.35,.04,false,turn)}
   P(M.metal,cu,y+2.6,cw,2.44,.04,6.06,false,turn)
   const pick=(abs(u*7+w*3+y*5)|0)%4,name=['OKRA LINE','TALLIS-4','OKRA LINE','TALLIS-4'][pick],code=['CNPU 204118','TLKU 551902'][pick%2]
   for(const k of [-1,1]){const [x,q]=at(k*1.258,.2),f=turn+k*PI/2;K.wall(M.stencil,x,y+1.95,q,2.6,.65,f,K.st(name));const [x2,q2]=at(k*1.259,-2);K.wall(M.stencil,x2,y+2.32,q2,1.1,.28,f,K.st(code));const [x3,q3]=at(k*1.26,0);K.wall(M.rustRun,x3,y+1.25,q3,5.7,2.3,f)}
   {const [x,q]=at(.55,3.085);K.wall(M.stencil,x,y+2.15,q,.9,.23,turn,K.st(code));for(const k of [-1,1])for(const yy of [.35,1.3,2.25]){const [hx,hq]=at(k*1.14,3.07);K.box3(M.metal,hx,y+yy,hq,.06,.16,.05,turn)}}
   if(y<.1)K.floor(M.grimeRun,cu,cw,2.9,6.6,turn,.011)
  }
  // A broken stone wall: blocks laid in courses, the top knocked down unevenly.
  const ruinWall=(u0,w0,u1,w1,h,seedOff=0)=>{
   const len=hypot(u1-u0,w1-w0),a=Math.atan2(u1-u0,w1-w0),n=Math.max(2,Math.round(len/.9)),y0=floorY((u0+u1)/2,(w0+w1)/2)
   for(let i=0;i<n;i++){const t=(i+.5)/n,u=u0+(u1-u0)*t,w=w0+(w1-w0)*t,top=h*(.55+.45*abs(sin(i*1.7+abs(seedOff))))
    for(let y=0;y<top;y+=.45){const hh=min(.45,top-y),k=(i+Math.round(y/.45))%3;K.bev(k?M.blockA:M.blockB,u+.03*sin(i*5+y*3),y0+y+hh/2,w,.78-.04*(k===2),hh-.025,len/n-.035,a+.02*sin(i*3+y*7),.045)}
    // 2.24.11: each stretch collides as high as its own blocks, so the knocked-down
    // top can be climbed where it is low and stood on where it is laid.
    const g=block(u,w);barrier(g,X+u-g.position.x,y0+top/2,Z+w-g.position.z,.8,top,len/n,a,'stone')
    if(rnd()<.45)K.green(u+.6*cos(a),w-.6*sin(a),2,.3,rnd()<.5?'fern':'grass',.8)}
   P(M.moss,(u0+u1)/2,y0+h*.56,(w0+w1)/2,.84,.06,len*.6,false,a)
   for(const k of [-1,1])K.wall(M.glyph,(u0+u1)/2+k*.4*cos(a),y0+min(.9,h*.3)+.12,(w0+w1)/2-k*.4*sin(a),min(len*.8,3),.42,a+k*PI/2)
   K.floor(M.litter,(u0+u1)/2,(w0+w1)/2,1.9,len+.8,a,.012);K.floor(M.moss,(u0+u1)/2+.5*cos(a),(w0+w1)/2-.5*sin(a),1.2,len*.7,a,.016)
  }
  const column=(u,w,h,broken=false)=>{const y=floorY(u,w);PB(M.blockB,u,y+.2,w,1,.4,1,true,0,0,.05);K.bev(M.blockA,u,y+.45,w,.86,.1,.86,0,.03)
   // A fluted shaft: twenty shallow grooves, slightly tapered.
   const g=new T.CylinderGeometry(.33,.37,h,40,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),k=1-.035*max(0,cos(a*20))**2;p.setX(i,x*k);p.setZ(i,z*k)}g.computeVertexNormals()
   const b=block(u,w);mesh(b,g,M.blockA,X+u-b.position.x,y+.5+h/2,Z+w-b.position.z);barrier(b,X+u-b.position.x,y+.5+h/2,Z+w-b.position.z,.66,h,.66,0,'stone');if(!broken)barrier(b,X+u-b.position.x,y+.6+h+.17,Z+w-b.position.z,1,.34,1,0,'stone')
   if(!broken){K.bev(M.blockB,u,y+.6+h,w,1,.2,1,0,.05);K.bev(M.blockA,u,y+.75+h,w,.86,.14,.86,0,.03);K.floor(M.moss,u,w,1.3,1.3,rnd()*TAU,.014)}else{K.dbev(M.moss,u,y+.51+h,w,.6,.04,.6,0,.01);rubble(u+.6,w+.4,.5,5,M.blockB)}
   K.green(u+.55,w-.4,2,.25,'grass',.7)}
  const fallen=(u,w,a,len=2.4)=>{const g=block(u,w),y=floorY(u,w),o=mesh(g,new T.CylinderGeometry(.36,.36,len,24),M.blockA,X+u-g.position.x,y+.36,Z+w-g.position.z);o.rotation.set(PI/2,a,0,'YXZ');barrier(g,X+u-g.position.x,y+.36,Z+w-g.position.z,.72,.72,len,a,'stone')}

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
   const face=Math.atan2(-u,-w)
   for(const k of [-.55,-.18,.18,.55])K.flood(u+k*cos(a),y+6.25,w-k*sin(a),face,mood==='sodium'?'sodium':'cool',.8)
   K.ladder(u,y+.9,y+6,w+.2,0,.3);K.wall(M.stencilDark,u+.905*sin(a),y+.55,w+.905*cos(a),.7,.17,a,K.st('DANGER  HV'))
   if(mood==='sodium')K.floor(M.sodium,u*.85,w*.85,9,9,0,.025);lamps.push(new V(X+u,Y+y+6.1,Z+w))}
  const chainFence=(u0,w0,u1,w1,h=2.4)=>{const len=hypot(u1-u0,w1-w0),a=Math.atan2(u1-u0,w1-w0),n=Math.max(1,Math.round(len/2.5)),y=floorY((u0+u1)/2,(w0+w1)/2)
   for(let i=0;i<=n;i++){const t=i/n;geo(new T.CylinderGeometry(.03,.03,h+.3,8),M.metal,u0+(u1-u0)*t,y+(h+.3)/2,w0+(w1-w0)*t)}
   P(M.chain,(u0+u1)/2,y+h/2,(w0+w1)/2,.01,h,len,false,a)
   const coil=new T.TorusGeometry(.2,.008,4,10);for(let i=0;i<len/.22;i++){const t=(i+.5)*.22/len;const o=geo(coil.clone(),M.wire,u0+(u1-u0)*t,y+h+.3,w0+(w1-w0)*t,a);o.rotation.z=.4}}
  const net=(u,w,wu,wd,h)=>{const y=floorY(u,w),g=new T.PlaneGeometry(wu,wd,10,10).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=max(abs(x)/(wu/2),abs(z)/(wd/2));p.setY(i,-.35*(1-e*e)+.05*sin(x*3+z*2)-(e>.98?.6:0))}g.computeVertexNormals();geo(g,M.net,u,y+h,w);M.net.userData.soft=1
   for(const k of [-1,1])for(const j of [-1,1])geo(new T.CylinderGeometry(.035,.035,h,6),M.wood,u+k*(wu/2-.1),y+h/2,w+j*(wd/2-.1))}
  const rubble=(u,w,r=1.2,n=14,mat=M.precast)=>{const y=floorY(u,w);for(let i=0;i<n;i++){const a=rnd()*TAU,d=rnd()*r,s=.08+rnd()*.28,o=geo(new T.DodecahedronGeometry(s,0),mat,u+d*cos(a),y+s*.5,w+d*sin(a),rnd()*TAU);o.rotation.x=rnd()*PI;o.scale.y=.6+rnd()*.5}}
  const stain=(u,w,r,mat=M.oil)=>K.floor(mat,u,w,r*2.4,r*2,rnd()*TAU,.013+rnd()*.004)
  const plants=(u,w,n=3,spread=.8)=>{K.green(u,w,n-1,spread,'fern');K.green(u,w,n-1,spread*1.3,'grass',.8)}
  const mast=(u,w,h=7)=>{const y=floorY(u,w);geo(new T.CylinderGeometry(.03,.05,h,8),M.metal,u,y+h/2,w);for(const a of [0,TAU/3,2*TAU/3]){const end=new V(X+u+2.2*cos(a),Y+y,Z+w+2.2*sin(a)),top=new V(X+u,Y+y+h*.8,Z+w),d=end.clone().sub(top),c=new T.CylinderGeometry(.006,.006,d.length(),4),b=block(u,w),o=mesh(b,c,M.wire);o.position.copy(top).add(end).multiplyScalar(.5).sub(b.position);o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())}}
  const ammo=(u,w)=>{const y=floorY(u,w);for(let i=0;i<5;i++){const r=i<3?0:1,k=i<3?i-1:i-3.5;P(M.drumOlive,u+k*.32,y+.11+r*.22,w+.02*sin(i),.28,.2,.16,false,.05*sin(i*3));P(M.metal,u+k*.32,y+.22+r*.22,w+.02*sin(i),.1,.02,.04,false)}}
  const sign=(u,y,w,text,sub,a=0,wd=1.6,ht=.5)=>{const b=block(u,w);placard(b,X+u-b.position.x,y,Z+w-b.position.z,text,sub,wd,ht,a)}
  const wallsSolid=(height)=>{
   for(const s of [-1,1])solid(s*(L.hw+.15),height/2-.2,0,.3,height,L.hd*2+.6)
   for(const s of [-1,1])solid(0,height/2-.2,s*(L.hd+.15),L.hw*2+.6,height,.3)
  }
  const K=kit({X,Y,Z,block,floorY,M,P})

  // ---------- 2.24.4 details: shapes with real edges in place of plain boxes.
  // A bevelled block keeps the barrier P would have made, so nothing plays different.
  const PB=(mat,u,y,w,wu,h,d,isSolid=true,a=0,roll=0,r=.04)=>{const o=K.bev(mat,u,y,w,wu,h,d,a,r,roll);if(isSolid){const g=block(u,w);barrier(g,X+u-g.position.x,y,Z+w-g.position.z,wu,h,d,a)}return o}

  if(id==='outpost'){
   P(M.mud,0,-.15,0,L.hw*2,.3,L.hd*2,false);wallsSolid(4)
   // Perimeter: two rows of earth-filled bastions outside the line, wire on top.
   for(const s of [-1,1]){hesco(s*(L.hw+.7),0,L.hd*2+1.6,0,1.4,false);hesco(s*(L.hw+.7),0,L.hd*2+1.6,0,1.4,false,1.42)
    hesco(0,s*(L.hd+.7),L.hw*2+.4,PI/2,1.4,false);hesco(0,s*(L.hd+.7),L.hw*2+.4,PI/2,1.4,false,1.42)}
   for(const s of [-1,1]){chainFence(s*(L.hw+.7),-L.hd-.7,s*(L.hw+.7),L.hd+.7,.9);chainFence(-L.hw-.7,s*(L.hd+.7),L.hw+.7,s*(L.hd+.7),.9)}
   // Concrete pad under the bunker, its edge broken into the mud.
   K.bev(M.concrete,0,.02,0,9,.08,9,0,.03)
   // The bunker: thick walls, a door at each end, slit windows at the sides, a flat roof.
   for(const s of [-1,1]){PB(M.concrete,s*3.15,1.3,0,.5,2.6,6.8,true,0,0,.05);PB(M.concrete,s*2.05,1.3,s*3.15,1.7,2.6,.5,true,0,0,.05);PB(M.concrete,-s*2.05,1.3,s*3.15,1.7,2.6,.5,true,0,0,.05);PB(M.concrete,0,2.3,s*3.15,2.4,.6,.5,true,0,0,.04)}
   // 2.24.11: the roof, its parapet and the door awnings are solid, so a climb
   // up ends standing on them, never inside them.
   PB(M.concrete,0,2.85,0,7,.5,7,true,0,0,.07);K.bev(M.pale,0,2.62,0,7.14,.05,7.14,0,.02);P(M.hazard,0,2.62,3.42,1.4,.08,.05,false);P(M.hazard,0,2.62,-3.42,1.4,.08,.05,false)
   for(const s of [-1,1]){P(M.metal,s*3.42,1.65,0,.04,.35,2.2,false);bags(s*4.4,1.8,1.8,2,PI/2)}
   lamp(0,2.45,0)
   // Sandbag lines and crates in both halves.
   for(const s of [-1,1]){bags(-5.5,s*7.4,3,3);bags(5.8,s*6.6,2.4,3);crates(-8.8,s*4.4,3,.3*s);jersey(0,s*8.6,2.6);bags(-2.4,s*11.2,2,2)}
   for(const k of [-1,1])crates(8.4*k,9.8*k,2,-.2)
   // A watchtower at one corner of each half, a supply shed on each flank (turned
   // about the middle, so both ends get the same).
   for(const k of [-1,1]){const u=-8.4*k,w=-9.6*k;for(const a of [-1,1])for(const b of [-1,1])P(M.wood,u+a*.9,1.9,w+b*.9,.16,3.8,.16);P(M.planks,u,3.1,w,2.2,.1,2.2,true);for(const b of [-1,1])P(M.planks,u,3.55,w+b*1.05,2.2,.8,.06,true);P(M.grey,u,4.48,w,2.7,.05,2.7,false,0,.08*k);solid(u,4.48,w,2.7,.16,2.7);bags(u+1.6*k,w,1.8,2,PI/2)
    // Braced legs, roof posts, a ladder up the inside face, a rail on the open sides.
    for(const a of [-1,1]){K.sbar([u+a*.9,.3,w-.9],[u+a*.9,2.9,w+.9],.035,M.wood,6);K.sbar([u+a*.9,.3,w+.9],[u+a*.9,2.9,w-.9],.035,M.wood,6);K.sbar([u-.9,.5,w+a*.9],[u+.9,2.7,w+a*.9],.035,M.wood,6)}
    for(const a of [-1,1])for(const b of [-1,1])K.sbar([u+a*1.02,3.15,w+b*1.02],[u+a*1.02,4.46,w+b*1.02],.04,M.wood,6)
    K.ladder(u+1.02*k,0,3.1,w,PI/2,.4,M.wood);for(const b of [-1,1])K.rail([u-1.05,3.15,w+b*1.05],[u+1.05,3.15,w+b*1.05],.95,M.wood,1.05)
    K.flood(u-.9*k,4.15,w-.9*k,Math.atan2(k,k),'cool',.8);K.glow('red',u,4.55,w)
    for(let i=0;i<5;i++){const t=-.8+i*.4;K.dbev(M.planks,u+t,3.17,w,.18,.03,2.15,0,.008)}
    K.many(new T.CylinderGeometry(.0055,.0055,.045,6),M.brass,K.casings(u,w,1.6,40))}
   // The supply sheds: tin walls on a timber frame, an awning, a lamp and a sign.
   for(const k of [-1,1]){const u=8.6*k;P(M.green,u-.1*k,1.25,0,.08,2.5,2.8);P(M.green,u,2.55,0,2.4,.1,3.2,true);P(M.green,u+1.05*k,1.25,0,.08,2.5,2.8);crates(u,0,3,PI/2)
    for(const b of [-1,1])for(const a of [-.1,1.05])K.sbar([u+a*k,0,b*1.45],[u+a*k,2.52,b*1.45],.05,M.wood,6)
    K.bev(M.grey,u-.6*k,2.42,0,.9,.04,3.4,0,.01,.18*k);K.fixture(u-.14*k,2.1,.9,-PI/2*k,'warm',.8)
    K.wall(M.stencil,u-.15*k,1.6,-.6,1,.25,-PI/2*k,K.st('AMMO'));K.wall(M.stencilDark,u-.15*k,1.25,-.6,1,.25,-PI/2*k,K.st('NO SMOKING'));K.wall(M.rustRun,u-.15*k,1.2,0,2.6,2,-PI/2*k)}
   for(const s of [-1,1])placard(block(0,s*14),X-block(0,s*14).position.x+3.2,2.5,Z+s*14.83-block(0,s*14).position.z,'FIREBASE  KILO',s>0?'SOUTH  /  BLUE LINE':'NORTH  /  RED LINE',2.3,.62,s>0?PI:0)
   for(const s of [-1,1]){lamp(-6,3.2,s*13.6);lamp(6,3.2,s*13.6)}
   // Dressing, the same at both ends.
   for(const s of [-1,1]){
    for(const k of [-1,1]){lightTower(k*9.6,s*12.2,k*.3);solid(k*9.6,.45,s*12.2,1.2,.9,1.8,k*.3,'metal')}
    drums(-9.6,s*2.2,[M.drumOlive,M.drumOlive,M.drumRed]);solid(-9.4,.45,s*2.4,1.3,.9,1.2)
    // 2.24.11: the same by the east shed, so its roof is reached the same way.
    drums(9.4,s*2.2,[M.drumOlive,M.drumRed,M.drumOlive]);solid(9.6,.45,s*2.4,1.3,.9,1.2)
    pallet(4.2,s*10.6,.1*s,null,'sacks');solid(4.2,.4,s*10.6,1.2,.8,1.2,.1*s,'sand')
    net(-5.5,s*7.6,4.4,3.2,2.5);rubble(3.6,s*3.8,.9,10,M.concrete);rubble(-3.8,s*-3.6,.7,8,M.concrete)
    for(const k of [-1,1])plants(k*(L.hw-1),s*(L.hd-2.6),3,.7)
    tires(9.8,s*7.8,3);ammo(-1.2,s*9.6)
    sign(0,1.9,s*3.42+s*.02,'ARMORY','KEEP CLEAR',s>0?0:PI,1.2,.34)
   }
   mast(-3.75,0,8)
   // The bunker dressed: a sandbag parapet on the roof, steel door frames,
   // a tin awning over each door, cable runs and a vent box.
   {const g=block(0,0);for(const s of [-1,1])for(let i=0;i<11;i++){const t=-3.1+i*.62;sandbag(g,X+t-g.position.x,3.23,Z+s*3.25-g.position.z,0);sandbag(g,X+s*3.25-g.position.x,3.23,Z+t-g.position.z,PI/2)}
    for(const s of [-1,1]){barrier(g,X-g.position.x,3.23,Z+s*3.25-g.position.z,7,.27,.44,0,'sand');barrier(g,X+s*3.25-g.position.x,3.23,Z-g.position.z,.44,.27,6.06,0,'sand')}}
   // A way up: a stack of crates at a corner of the bunker, one at each end.
   for(const s of [-1,1]){crates(s*2.7,s*4.05,3,0);P(M.wood,s*2.7+.05*s,1.375,s*4.05+.02,.8,.55,.82,true,.04*s)}
   for(const s of [-1,1]){for(const k of [-1,1])K.bev(M.steel,k*1.22,1,s*3.42,.1,2,.12,0,.015);K.bev(M.steel,0,2.02,s*3.42,2.54,.12,.12,0,.015)
    P(M.grey,0,2.55,s*3.95,3,.05,1.2,true,0,0);for(const k of [-1,1])geo(new T.CylinderGeometry(.03,.03,2.5,6),M.metal,k*1.4,1.27,s*4.5)
    P(M.cable,s*3.43,2.2,1.6,.04,.04,3,false);K.dbev(M.galv,s*3.5,2.4,-2.2,.3,.5,.6,0,.02)}
   dressOutpost()
  }
  if(id==='yard'){
   slabs(M.yardSlab,M.dock);wallsSolid(4.6)
   // Precast blast walls round the yard, gaps and stains between them.
   for(const s of [-1,1]){tWalls(s*(L.hw+.35),0,L.hd*2+.6,0,4.6);tWalls(0,s*(L.hd+.35),L.hw*2-.6,PI/2,4.6)}
   for(const f of SHAPE.yard.ramps)ramp(M.galv,f)
   // The loading dock: a deck at 1.2 m with a face you can climb, and a rail.
   PB(M.dock,9.85,.6,0,.3,1.2,20.1,true,0,0,.03);P(M.hazard,9.72,1.16,0,.04,.08,20,false)
   for(const s of [-1,1])PB(M.dock,9.85,.3,s*12,.3,.6,4,true,0,0,.03)
   for(let w=-9;w<=9;w+=2)K.bev(M.rubber,9.66,.62,w,.14,.5,.36,0,.03)
   for(const w of [-7,0,7])container(13.4,w,0,[M.grey,M.blue,M.red][(w/7+1)|0],1.2)
   // Lanes of containers, the same from either end; a two-high stack and a
   // gap at the middle line, where the zone is.
   for(const s of [-1,1]){
    container(-13,s*13,0,M.orange);container(-6,s*9,PI/2,s>0?M.blue:M.red);container(3,s*12.5,PI/2,M.green)
    container(6.5,s*5,0,M.grey);crates(-2.5,s*16.5,3,.2*s);jersey(5.5,s*17,2.4,.3*s)
   }
   container(-12.5,0,0,M.blue);container(-12.5,0,0,M.red,2.59)
   container(-4,0,PI/2,M.orange);container(5,0,PI/2,M.blue)
   // A gantry crane over the middle lane: box-section legs on bogies, two
   // trussed girders, the trolley, its cab and the hook block on four falls.
   for(const s of [-1,1])for(const e of [-1,1]){PB(M.yellow,s*8.6,4.6,e*3.6,.45,9.2,.45,true,0,0,.05);PB(M.yellow,s*8.6,.25,e*3.6,1.3,.5,.8,true,0,0,.05)
    for(const k of [-.4,.4]){const o=K.dec(new T.CylinderGeometry(.22,.22,.18,16).rotateZ(PI/2),M.metal,s*8.6,.22,e*3.6+k);void o}}
   for(const s of [-1,1]){K.sbar([s*8.6,5,-3.4],[s*8.6,8.9,3.4],.07,M.yellow,8);K.sbar([s*8.6,5,3.4],[s*8.6,8.9,-3.4],.07,M.yellow,8);K.bev(M.yellow,s*8.6,9.1,0,.5,.5,7.6,0,.04)}
   for(const e of [-1,1]){for(const y of [9.15,9.75])K.bev(M.yellow,0,y,e*3.6,18,.2,.26,0,.03)
    for(let i=0;i<=14;i++){const u=-8.4+i*1.2;K.sbar([u,9.2,e*3.6],[u,9.7,e*3.6],.035,M.yellow,6);if(i<14)K.sbar([u,9.2,e*3.6],[u+1.2,9.7,e*3.6],.03,M.yellow,6)}
    K.rail([-8.6,9.86,e*3.85],[8.6,9.86,e*3.85],.9,M.rail,2.15);K.glow('red',e*8.6,10.05,e*3.6)}
   K.bev(M.yellow,0,9.1,0,1.6,.6,7.6,0,.05);K.bev(M.metal,0,8.65,0,1.3,.3,1.6,0,.04)
   for(const a of [-.2,.2])for(const b of [-.2,.2])K.bar([a,8.5,b],[a*.8,4.05,b*.8],.012,M.wire,5)
   K.bev(M.yellow,0,3.9,0,.7,.3,.7,0,.05);K.dec(new T.TorusGeometry(.16,.045,8,16,PI*1.4),M.metal,0,3.55,0).rotation.set(0,0,-.6)
   // The operator's cab under the girder at one leg, with its ladder.
   K.bev(M.yellow,-7.3,7.7,-3.6,1.6,1.7,1.5,0,.06);K.bev(M.glass,-7.3,7.95,-2.84,1.3,.8,.05,0,.01);K.bev(M.glass,-6.48,7.95,-3.6,.05,.8,1.1,0,.01);K.bev(M.metal,-7.3,6.82,-3.6,1.8,.06,1.7,0,.01)
   K.ladder(-8.6,0,8.8,-3.12,0,.4);K.ladder(8.6,0,8.8,3.12,PI,.4)
   for(const e of [-1,1]){K.flood(e*3,8.95,e*3.85,Math.atan2(0,-e),'sodium',.9);K.floor(M.sodium,e*3,e*1.5,7,7,0,.024)}
   for(const s of [-1,1]){placard(block(0,s*20),X-block(0,s*20).position.x-4,2.6,Z+s*21.83-block(0,s*20).position.z,'CANOPY  FREIGHT',s>0?'GATE  B':'GATE  A',2.6,.66,s>0?PI:0);lamp(-8,3.6,s*21.6);lamp(8,3.6,s*21.6);lamp(13,3.4,s*9)}
   // Painted lane lines.
   for(const u of [-9.6,8.8])P(M.line,u,.006,0,.12,.012,34,false)
   // Dressing, the same at both ends: light towers, wrapped pallets, drums,
   // tyres, cable reels, oil on the asphalt, the crane's hook block.
   for(const s of [-1,1]){
    for(const k of [-1,1]){lightTower(k*14.2,s*18.4,PI/2);solid(k*14.2,.45,s*18.4,1.2,.9,1.8,PI/2,'metal')}
    pallet(-9.4,s*4.4,0,null,'wrap');pallet(-8.2,s*4.4,0,null,'wrap');solid(-8.8,.6,s*4.4,2.4,1.2,1.2)
    drums(0,s*15.2,[M.drumBlue,M.drumBlue,M.drumRed,M.drumBlue]);solid(.1,.45,s*15.4,1.3,.9,1.2)
    tires(-14.6,s*8.6,4);solid(-14.6,.5,s*8.6,.85,1,.85,0,'rubber');reel(6.8,s*10.6,.3*s);solid(6.8,.55,s*10.6,1.3,1.1,1.3)
    stain(-2,s*6,1.3);stain(4.5,s*13,.9);stain(-8,s*16,1.1);stain(13,s*3,.8)
    for(let w=1;w<=17;w+=4)P(M.line,0,.007,s*w,.12,.012,2,false)
   }
   dressYard();propsYard()
  }
  if(id==='ruins'){
   slabs(M.paving,M.ashlar);walls(M.ashlar,M.sandstone,3.6)
   for(const f of SHAPE.ruins.ramps)ramp(M.ashlar,f)
   // The plaza's retaining walls, low enough to climb, with steps of rubble.
   for(const s of [-1,1]){PB(M.ashlar,s*4.15,-.4,0,.3,.8,8.6,true,0,0,.04);for(const k of [-1,1]){PB(M.ashlar,s*3,-.4,k*4.15,2,.8,.3,true,0,0,.04);PB(M.ashlar,s*2.15,-.4,k*6,.3,.8,4,false,0,0,.04)}}
   // A broken altar in the middle of the plaza, low cover.
   PB(M.blockB,0,-.45,0,1.8,.7,1.1,true,0,0,.06);K.bev(M.blockA,0,-.02,0,1.4,.16,.8,.04,.05);K.dbev(M.moss,.3,.07,.1,.7,.03,.5,.2,.01)
   for(const s of [-1,1])K.wall(M.glyph,0,-.45,s*.556,1.5,.42,s>0?0:PI)
   for(const s of [-1,1]){
    ruinWall(-12.5,s*3,-8.5,s*3,2.6,s);ruinWall(8.5,s*2.2,12.5,s*5.2,2.2,s*2);ruinWall(-7.5,s*8.6,-3.4,s*8.6,1.3,s*3);ruinWall(3.6,s*9,7.8,s*9,2.4,s*4)
    column(-6.4,s*5.6,2.8,s>0);column(6.4,s*5.6,3.1,s<0);column(-10.8,s*9.6,2.2,true);column(10.6,s*10.8,2.6,false)
    fallen(-9.2,s*6.4,.9*s);crates(9.6,s*1.2,2,.4*s)
   }
   for(const s of [-1,1])for(const k of [-1,1]){lamp(k*4,2.6,s*13.6)}
   // Creepers down the outer walls, rooted along the top.
   for(let i=0;i<14;i++){const s=i%2?1:-1,w=-12+i*1.8,h=1.6+.6*(i%3);K.wall(M.leaf,s*(L.hw-.03),3.5-h/2,w,.9,h,s>0?-PI/2:PI/2)}
   // An arched gate at each end, rubble, moss and ferns in the cracks.
   for(const s of [-1,1]){
    for(const k of [-1,1]){for(let j=0;j<5;j++)K.bev(j%2?M.blockA:M.blockB,k*1.35,.3+j*.6,s*13.6,.7-.02*(j%2),.58,.8,.03*sin(j*2+k),.04);solid(k*1.35,1.5,s*13.6,.7,3,.8)}
    for(let i=0;i<=10;i++){const a=PI*i/10,r=1.35;K.bev(i===5?M.blockB:M.blockA,-r*cos(a),3+r*.75*sin(a),s*13.6,.5,.34,.8,0,.035,a-PI/2);if(i===5)K.wall(M.glyph,0,3+r*.75,s*13.6+s*.405,.42,.3,s>0?0:PI)}
    rubble(-10.6,s*1.4,1.3,14,M.rock);rubble(10.2,s*7.4,1,10,M.blockA);rubble(-1.8,s*9.6,.7,8,M.rock)
    for(const [u,w] of [[-11.5,4.5],[11.2,12],[-6.2,12.6],[5.5,7.2],[-3.5,4.8],[9.2,-.4]])plants(u,s*w,3,.7)
    for(const [u,w,r] of [[-7,2,1.1],[6,10.5,.9],[0,6.6,.8]])K.floor(M.moss,u,s*w,r*2,r*1.6,.4*s,.014)
   }
   // 2.24.11: a survey team's kit left in the ruins: a generator against the
   // west wall (solid, low cover), work lights on stands, a grid of string and
   // pegs over the plaza floor, buckets and a sieve.
   {const u=-12.45,w=0;K.bev(M.olive,u,.55,w,.9,.9,1.6,0,.05);K.bev(M.metal,u,1.03,w,.7,.06,1.3,0,.01);for(const k of [-.55,.55])K.dec(new T.CylinderGeometry(.18,.18,.12,14).rotateZ(PI/2),M.tire,u+.48,.2,w+k)
    K.box3(M.metal,u+.46,.7,w-.3,.02,.3,.4);K.wall(M.stencilDark,u+.455,.9,w+.35,.5,.12,PI/2,K.st('7 KVA'));K.pipe([[u-.2,1.06,w-.5],[u-.2,1.4,w-.5]],.03,M.metal,6);solid(u,.55,w,.92,1.1,1.62,0,'metal')
    K.sag([u+.3,.3,w+.8],[-9.6,.02,2.6],.2,.012,M.cable);K.sag([u+.3,.3,w-.8],[-9.6,.02,-2.6],.2,.012,M.cable)}
   for(const s of [-1,1]){const u=-9.6,w=s*2.6;for(const a of [0,2.1,4.2])K.bar([u,0,w],[u+.35*cos(a),0,w+.35*sin(a)],.012,M.metal,4);K.bar([u,0,w],[u,1.9,w],.02,M.yellowPaint,6);K.dbev(M.yellowPaint,u,1.95,w,.36,.24,.12,Math.atan2(-u,-w),.02);K.glow('warm',u,1.95,w)
    for(let i=-3;i<=3;i++){K.bar([i,-.8+.12,s*.1],[i,-.8+.12,s*3.9],.004,M.paper,3);K.bar([-3,-.8+.12,s*(.6+i*.5+1.5)],[3,-.8+.12,s*(.6+i*.5+1.5)],.004,M.paper,3)}
    K.dec(new T.CylinderGeometry(.16,.13,.28,14),M.drumBlue,2.6,-.8+.14,s*3.1);K.dec(new T.CylinderGeometry(.16,.13,.28,14),M.drumRed,-2.7,-.8+.14,s*2.7);K.dec(new T.CylinderGeometry(.28,.28,.08,16),M.wood,1.9,-.8+.04,s*2.2)}
   dressRuins()
  }
  // ---------- 2.24.4 dressing, per lot. Nothing here has a barrier.
  function dressOutpost(){
   // The ground: mud worn to gravel on the paths, puddles at the doors,
   // duckboards from each gate to the bunker, leaf litter blown to the walls.
   for(const s of [-1,1]){
    for(const [u,w,r] of [[0,6,2.2],[0,11,2],[-4.5,4.5,1.6],[4.8,3.5,1.8],[-7.5,9.5,1.6],[7,12.6,1.4],[0,2.6,2.6]])K.floor(M.gravelPatch,u,s*w,r*2,r*2,rnd()*TAU,.012)
    for(const [u,w,r] of [[.6,4.1,.9],[-1.2,13.2,.7],[-9.5,7,.8],[6.8,1.6,.6]])K.floor(M.wet,u,s*w,r*2.3,r*1.7,rnd()*TAU,.016)
    for(let w=3.7;w<8;w+=.16)K.dbev(M.planks,0,.06,s*w,1,.04,.11,.02*sin(w*9),.01)
    for(let w=9.4;w<12.7;w+=.16)K.dbev(M.planks,0,.06,s*w,1,.04,.11,.02*sin(w*9),.01)
    for(const k of [-.4,.4]){K.dbev(M.wood,k,.02,s*5.85,.08,.04,4.3,0,.01);K.dbev(M.wood,k,.02,s*11.05,.08,.04,3.3,0,.01)}
    K.floor(M.tyre,-2.8,s*12.4,1.4,4.5,.3*s,.013)
    for(let i=0;i<8;i++){const u=-L.hw+1.2+i*2.7;K.floor(M.litter,u,s*(L.hd-.7),2.6,1.3,0,.014)}
    for(let i=0;i<10;i++){const w=-L.hd+1.6+i*3;K.floor(M.litter,s*(L.hw-.7),w,1.3,2.8,0,.014)}
    // Grass and ferns along the foot of the bastions.
    for(let u=-L.hw+.8;u<L.hw;u+=1.4)K.green(u,s*(L.hd-.35),1,.35,'grass',.9)
    for(let w=-L.hd+1;w<L.hd;w+=1.5)K.green(s*(L.hw-.35),w,1,.35,rnd()<.3?'fern':'grass',.9)
    // Spent brass behind the sandbag lines, chips of concrete off the bunker.
    K.many(new T.CylinderGeometry(.0055,.0055,.045,6),M.brass,[...K.casings(-5.5,s*8.1,1.4,40),...K.casings(5.8,s*7.3,1.2,30),...K.casings(-2.4,s*11.9,1,20)])
    K.many(new T.DodecahedronGeometry(1,0),M.concrete,[...K.chips(3.6*s,3.6*s,2.2,30),...K.chips(0,s*3.6,1.4,18)],true)
    K.many(new T.PlaneGeometry(.21,.29).rotateX(-PI/2),M.paper,K.chips(-1.2,s*10,1.6,7,1).map(e=>[e[0],e[1]*0+floorY(e[0],e[2])+.008,e[2],1,e[4]]))
    // The bunker's walls: number, cracks, rust runs under the slits, an air
    // conditioner, a conduit with its junction box, rebar out of the roof.
    for(const k of [-1,1])K.wall(M.stencilDark,k*2.05,1.95,s*3.405,.9,.23,s>0?0:PI,K.st('B-7'))
    K.panels(s*3.401,-3.4,s*3.401,3.4,0,2.6,s*PI/2,2.27,1.3);for(const k of [-1,1])K.panels(k*1.2,s*3.401,k*2.9,s*3.401,0,2.6,s>0?0:PI,1.7,1.3)
    K.wall(M.crack,-2.3*s,1.2,s*3.405,1.4,1.4,s>0?0:PI);K.wall(M.crack,s*3.405,.9,2.2*s,1.6,1.6,s*PI/2)
    K.wall(M.rustRun,s*3.43,1.15,0,2.3,.9,s*PI/2);K.wall(M.grimeRun,s*3.41,1.3,-2.4*s,1.6,2.6,s*PI/2)
    K.aircon(s*3.4,2.05,s*2.4,s*PI/2)
    K.pipe([[s*3.44,.1,-3],[s*3.44,2.3,-3],[s*3.44,2.3,3]],.022,M.galv,6);K.box3(M.galv,s*3.48,1.4,-3,.1,.3,.24,s*PI/2)
    for(const k of [-1,1]){K.bar([k*3.42,3.05,s*3.42],[k*3.45,3.45,s*3.43],.008,M.drumRed,5);K.bar([k*3.3,3.05,s*3.42],[k*3.28,3.38,s*3.46],.008,M.drumRed,5)}
    K.vent(-1.6*s,3.1,1.8*s,.6,.08)
   }
   // Roof kit: a radio whip and a dish on its mount.
   K.bar([2.6,3.1,-2.6],[2.6,6.4,-2.6],.012,M.metal,5);K.bar([-2.5,3.1,2.4],[-2.5,5.2,2.4],.012,M.metal,5)
   {const d=K.dec(new T.SphereGeometry(.55,16,8,0,TAU,0,.9),M.galv,2.4,3.75,2.3);d.rotation.set(-.9,.8,0);K.bar([2.4,3.1,2.3],[2.4,3.6,2.3],.04,M.metal,8)}
   K.sag([2.6,4.2,-2.6],[L.hw+.7,3.1,-L.hd+1],.4,.008,M.cable)
   // Past the bastions: four guard towers, a lattice radio mast with its lamps,
   // a fuel tank and generator. The jungle itself grows right up to the wire.
   for(const s of [-1,1])for(const k of [-1,1]){const u=k*(L.hw+5),w=s*(L.hd+5),h=7.2
    for(const a of [-1,1])for(const b of [-1,1])K.bar([u+a*1.1,0,w+b*1.1],[u+a*.95,h,w+b*.95],.09,M.wood,6)
    for(const a of [-1,1]){K.bar([u+a*1.05,1,w-1.05],[u+a*1,h-.6,w+1],.04,M.wood,5);K.bar([u-1.05,1.2,w+a*1.05],[u+1,h-.8,w+a*1],.04,M.wood,5)}
    K.dbev(M.planks,u,h,w,2.6,.12,2.6,0,.02);K.dbev(M.green,u,h+.55,w,2.5,1,2.5,0,.02);K.dbev(M.glass,u,h+1.25,w,2.52,.4,2.52,0,.01);K.dbev(M.grey,u,h+1.62,w,3.1,.08,3.1,.2,.01,.06)
    K.flood(u-k*1.2,h+1.1,w-s*1.2,Math.atan2(-k,-s),'cool',1);K.glow('red',u,h+1.8,w)}
   {const u=L.hw+12,h=22;for(let i=0;i<3;i++){const a=i*TAU/3,b=(i+1)*TAU/3;K.bar([u+1.2*cos(a),0,1.2*sin(a)],[u+.25*cos(a),h,.25*sin(a)],.05,M.galv,6);for(let y=0;y<h-1;y+=1.6){const r0=1.2-.95*y/h,r1=1.2-.95*(y+1.6)/h;K.bar([u+r0*cos(a),y,r0*sin(a)],[u+r1*cos(b),y+1.6,r1*sin(b)],.018,M.galv,4)}}
    for(const [y,k] of [[h,0],[h*.66,1],[h*.33,2]])K.glow('red',u,y+.1,0);for(const a of [0,TAU/3,2*TAU/3])K.sag([u,h*.8,0],[u+11*cos(a),0,11*sin(a)],.3,.008,M.wire)
    K.bar([u,h,0],[u,h+3,0],.025,M.metal,5)}
   {const u=-L.hw-6;K.dec(new T.CylinderGeometry(1.3,1.3,6,20).rotateZ(PI/2).rotateY(PI/2),M.olive,u,1.7,-3);for(const k of [-2,0,2])K.dbev(M.metal,u,.35,-3+k,2.4,.7,.3,0,.03);K.dbev(M.olive,u,1.3,5,2.2,2.6,4,0,.06);K.vent(u+.6,2.6,6.4,1.4,.08)}
   // Late-afternoon haze: warm sheets in the air past the walls.
   for(let i=0;i<16;i++){const a=i/16*TAU,d=21+4*(i%3),u=sin(a)*d,w=cos(a)*d*1.15;K.haze(M.hazeWarm,u,6+3*(i%2),w,22,10,a+PI)}
  }
  function dressYard(){
   for(const s of [-1,1]){
    // Paint: yellow kerb lines, bay numbers, arrows, a hatched box at the ramp
    // foot, tyre tracks out of the gate, drains and puddles from the rain.
    for(const u of [-9.6,8.8])K.floor(M.lineY,u+(u<0?-.3:.3),0,.1,34,0,.014)
    for(const [i,w] of [[0,6],[1,11],[2,16]])K.floor(M.stencil,-12.2,s*w,2.4,.6,s>0?PI/2:-PI/2,.015,K.st(['BAY 01','BAY 02','BAY 03'][i]))
    K.floor(M.stencil,1.5,s*8,2.2,.55,s>0?0:PI,.015,K.st('LANE 3'));K.floor(M.stencil,1.5,s*18.6,2.2,.55,s>0?0:PI,.015,K.st('> > >'))
    K.floor(M.stencil,-7,s*19.5,2.6,.65,s>0?0:PI,.015,K.st('STACK C'));K.floor(M.stencil,7.5,s*1.6,2.4,.6,s>0?0:PI,.015,K.st('KEEP CLEAR'))
    for(let i=0;i<5;i++)K.floor(M.hazard,13,s*(14.6+i*.6),2.6,.28,.6,.014)
    for(const [u,w,a] of [[-2,17,.1],[3,15,-.2],[-6,12,.05]])K.floor(M.tyre,u,s*w,1.2,6,a*s,.013)
    for(const [u,w] of [[-1,10.2],[6,15.8],[-10.5,8]]){K.dbev(M.louvre,u,.01,s*w,.6,.03,.6,0,.005);K.floor(M.wet,u+.4,s*(w+.3),2.4,1.6,rnd()*TAU,.016)}
    for(const [u,w,r] of [[2.2,7.5,1.1],[-7.5,13.5,.9],[9,20,.8],[-14,15.5,1],[4,19.5,.7],[-3.5,3.4,.8]])K.floor(M.wet,u,s*w,r*2.6,r*1.8,rnd()*TAU,.016)
    for(const [u,w] of [[-9,10],[5,2.2],[11,18],[-5,20.5],[0,12.2]])K.floor(M.crack,u,s*w,2.2,2.2,rnd()*TAU,.014)
    // Rubbish at the foot of the walls, weeds in the joints.
    for(let u=-L.hw+1;u<L.hw;u+=1.6)K.green(u,s*(L.hd-.4),1,.3,'grass',.7)
    for(let w=-L.hd+1.5;w<L.hd;w+=2.2)K.green(-s*(L.hw-.4),w,1,.3,'grass',.7)
    K.many(new T.DodecahedronGeometry(1,0),M.concrete,[...K.chips(-14.8,s*3,1.5,14),...K.chips(0,s*21,2,14)],true)
    K.many(new T.PlaneGeometry(.21,.29).rotateX(-PI/2),M.paper,K.chips(-3,s*15.5,2.4,9,1).map(e=>[e[0],floorY(e[0],e[2])+.008,e[2],1,e[4]]))
    K.many(new T.CylinderGeometry(.0055,.0055,.045,6),M.brass,[...K.casings(-3,s*16,1.6,30),...K.casings(5.5,s*16.2,1.4,25),...K.casings(-6,s*7,1.6,20)])
    // The dock: levellers with hazard edges, a stencil, lamps on the warehouse wall.
    for(const w of [-4,4]){K.dbev(M.galv,10.6,1.205,s*w,1.4,.03,2.2,0,.01);K.floor(M.hazard,10.02,s*w,.16,2.2,0,.025)}
    K.wall(M.stencilDark,9.69,.75,s*5.5,1.1,.28,-PI/2,K.st(s>0?'DOCK 2':'DOCK 1'));K.panels(9.695,s*.05,9.695,s*10,0,1.2,-PI/2,2.5,1.2)
    // Rust runs down the precast walls, from every lifting loop.
    for(let w=-L.hd+1;w<L.hd;w+=2.44)K.wall(M.grimeRun,-(L.hw+.19),3,w,1,3,PI/2)
   }
   // Past the walls: a warehouse behind the dock, stacks of boxes three and
   // four high, two quay cranes, high masts with sodium lamps.
   {const u0=L.hw+1.2,u1=L.hw+15,h=10.5,uc=(u0+u1)/2
    K.dec(K.wuv(new T.BoxGeometry(u1-u0,h,40)),M.farMetal,uc,h/2,0);K.dbev(M.grey,uc,h+.4,0,u1-u0+.8,.25,40.8,0,.02,0)
    for(const w of [-12,-4,4,12]){K.wall(M.shutter,u0-.02,3.2,w,4.2,5,-PI/2);K.dbev(M.hazard,u0-.08,5.85,w,.12,.3,4.5,0,.01);K.fixture(u0-.02,7.2,w+2.6,-PI/2,'sodium',0)}
    K.wall(M.stencil,u0-.03,8.6,0,6,1.5,-PI/2,K.st('TALLIS-4'));for(let w=-16;w<=16;w+=8)K.vent(uc,h+.5,w,1.2,.18)}
   const cols=[M.blue,M.red,M.green,M.orange,M.grey]
   for(const s of [-1,1]){
    for(let i=0;i<6;i++){const u=-L.hw-4.5-((i/2)|0)*3,w=s*(i%2?6:13),n=3+(i%2);for(let k=0;k<n;k++)K.dec(K.wuv(new T.BoxGeometry(2.44,2.59,6.06)),cols[(i+k)%5],u,1.3+k*2.6,w)}
    for(let i=0;i<5;i++){const u=-14+i*6.5,w=s*(L.hd+5.5+(i%2)*3),n=2+(i*3)%3;for(let k=0;k<n;k++)K.dec(K.wuv(new T.BoxGeometry(6.06,2.59,2.44)),cols[(i*2+k)%5],u,1.3+k*2.6,w)}
    // A quay crane: two portal frames, the boom over the end, its lamps.
    {const w=s*(L.hd+30),h=26;for(const u of [-12,12])for(const e of [-5,5]){K.bar([u,0,w+e],[u,h,w+e],.5,M.yellow,8)}
     for(const u of [-12,12]){K.bar([u,h,w-5],[u,h,w+5],.45,M.yellow,8);K.bar([u,10,w-5],[u,10,w+5],.35,M.yellow,8);K.bar([u,10,w-5],[u,h,w+5],.2,M.yellow,6)}
     for(const e of [-5,5])K.bar([-12,h+1,w+e],[12,h+1,w+e],.6,M.yellow,8);K.dbev(M.yellow,0,h+1,w+s*14,4,1.6,44,0,.1);K.dbev(M.grey,-6,h-1,w,5,3,6,0,.1)
     for(const u of [-12,12])K.glow('red',u,h+2,w+s*36);K.glow('red',0,h+2.2,w);for(const u of [-8,0,8])K.flood(u,h-.4,w-s*6,s>0?PI:0,'sodium',1.6)}
    for(const u of [-26,26]){const w=s*14,h=24;K.bar([u,0,w],[u,h,w],.22,M.galv,8,.32);K.dbev(M.metal,u,h,w,2.4,.3,2.4,0,.02);for(const k of [-.8,0,.8])K.flood(u+k,h-.4,w-.9*Math.sign(u)*0,Math.atan2(-u,-w),'sodium',1.4)}
   }
   // Evening damp: a cold grey haze past the walls.
   for(let i=0;i<14;i++){const a=i/14*TAU,d=26+5*(i%3),u=sin(a)*d*.85,w=cos(a)*d*1.1;K.haze(M.hazeCool,u,7+4*(i%2),w,26,14,a+PI)}
  }
  // ---------- 2.24.11: more of a working yard. Every solid piece here has a
  // barrier the size of what you see, so it can be climbed, stood on and
  // shot past the same way; each is mirrored at both ends.
  function propsYard(){
   for(const s of [-1,1]){
    // A forklift parked against the cross container, forks down.
    {const u=-4.6,w=s*11.8,a=s>0?0:PI,c=cos(a),q=sin(a),at=(du,dw)=>[u+du*c+dw*q,w-du*q+dw*c]
     K.bev(M.yellow,u,.62,w,1.16,.84,1.9,a,.06)
     {const [x,z]=at(0,.78);K.bev(M.metal,x,.98,z,1.1,.5,.45,a,.06)}
     for(const k of [-.5,.5])for(const e of [-.55,.6]){const [x,z]=at(k,e),g=new T.CylinderGeometry(.27,.27,.22,18).rotateZ(PI/2);geo(g,M.tire,x,.27,z,a)}
     // The overhead guard: posts at the four corners and a plate on top.
     for(const k of [-.48,.48]){const [x,z]=at(k,.9),[x2,z2]=at(k,-.85);K.sbar([x,.95,z],[x,2.05,z],.04,M.metal,6);K.sbar([x2,1.1,z2],[x2,2.05,z2],.035,M.metal,6)}
     {const [x,z]=at(0,0);K.bev(M.metal,x,2.08,z,1.1,.05,1.9,a,.01);solid(x,1.05,z,1.2,2.1,1.95,a,'metal')}
     for(const k of [-.48,.48]){const [x,z]=at(k,-1.05);K.bar([x,.06,z],[x,2.4,z],.045,M.metal,6)}
     for(const k of [-.25,.25]){const [x,z]=at(k,-1.6);K.box3(M.metal,x,.05,z,.1,.04,1.1,a)}
     {const [x,z]=at(0,.25);K.box3(M.rubber,x,1.18,z,.45,.1,.45,a)}
     {const [x,z]=at(.59,0);K.wall(M.stencilDark,x,.75,z,.8,.2,a+PI/2,K.st('FLT 07'))}}
    // Two caged water totes against the long container: a step up onto its roof.
    for(const k of [0,1]){const u=4.65,w=s*(5.6+k*1.25)
     P(M.liner,u,.6,w,.98,1.0,1.08,false);P(M.mesh,u,.62,w,1.03,1.04,1.13,false);K.box3(M.metal,u,.06,w,1.1,.12,1.2);K.box3(M.blue,u,1.12,w,.3,.08,.3)
     solid(u,.58,w,1.06,1.16,1.16,0,'metal')}
    // Pallets three high, wrapped, beside the cross container on the far side.
    {const u=5.4,w=s*14.6;for(let i=0;i<3;i++)pallet(u,w,0,i*.42,null);P(M.wrap,u,1.02,w,1.05,.5,1.1,false);solid(u,.64,w,1.18,1.28,1.18,0,'wood')}
    // Hoses coiled on the asphalt, chocks, cones by the dock ramp.
    for(const [u,w] of [[11.2,16.4],[11.9,16.9],[12.6,16.4]]){geo(new T.ConeGeometry(.17,.55,14),M.orange,u,.275,s*w);geo(new T.CylinderGeometry(.21,.21,.03,14),M.orange,u,.015,s*w)}
    {const g=new T.TorusGeometry(.38,.035,6,28).rotateX(PI/2);for(let i=0;i<4;i++)geo(g.clone(),M.cable,-1.8+.02*i,.04+i*.06,s*13.6)}
    for(const k of [-.3,.3])K.box3(M.yellowPaint,-3.6+k,.06,s*9.4,.18,.12,.28)
    // A barrier arm across the gate road, raised, and a guard post beside it.
    {const w=s*21.1;PB(M.grey,-9,1,w,1.2,2,1.2,true,0,0,.05);K.bev(M.glass,-9,1.45,w-s*.61,.9,.6,.03,0,.01);K.bev(M.metal,-9,2.04,w,1.4,.08,1.4,0,.02)
     K.bar([-7.9,.05,w],[-7.9,1.05,w],.08,M.yellowPaint,10);K.bar([-7.9,1.05,w],[-6.2,3.4,w],.045,M.yellowPaint,6)}
   }
  }
  function dressRuins(){
   const plaza=-.8
   for(const s of [-1,1]){
    // Paving: moss in the joints, leaf litter, cracks, a dew-wet sheen in the plaza.
    for(let i=0;i<16;i++){const u=(rnd()-.5)*2*(L.hw-1.5),w=s*(1+rnd()*(L.hd-2));K.floor(i%3?M.litter:M.moss,u,w,1.4+rnd(),1.2+rnd(),rnd()*TAU,.013)}
    for(let i=0;i<8;i++){const u=(rnd()-.5)*2*(L.hw-2),w=s*(2+rnd()*(L.hd-4));K.floor(M.crack,u,w,1.8,1.8,rnd()*TAU,.014)}
    for(const [u,w] of [[-1.5,2],[2.2,1.4],[1,3.2]])K.floor(M.wet,u,s*w,2.4,1.8,rnd()*TAU,.016)
    for(let i=0;i<24;i++){const u=(rnd()-.5)*2*(L.hw-.6),w=s*(rnd()*(L.hd-.6));if(abs(u)<4.2&&abs(w)<4.2)continue;K.green(u,w,1,.1,'grass',.55)}
    for(let u=-L.hw+.8;u<L.hw;u+=1.8)K.green(u,s*(L.hd-.35),1,.3,rnd()<.3?'fern':'grass',.9)
    for(let w=-L.hd+1;w<L.hd;w+=1.8)K.green(s*(L.hw-.35),w,1,.3,rnd()<.3?'fern':'grass',.9)
    K.many(new T.DodecahedronGeometry(1,0),M.rock,[...K.chips(-10.6,s*1.4,2.4,24,.07),...K.chips(10.2,s*7.4,2,18,.07),...K.chips(0,s*12.5,2.5,16,.06)],true)
    K.many(new T.CylinderGeometry(.0055,.0055,.045,6),M.brass,[...K.casings(-6.4,s*5.6,1.5,25),...K.casings(5.6,s*9.6,1.8,25)])
    // Expedition kit: string lights between the columns over the plaza.
    {const a=[-6.4,3.6,s*5.6],b=[6.4,3.9,s*5.6];K.sag(a,b,.6,.006,M.cable);for(let i=1;i<10;i++){const t=i/10,u=-6.4+12.8*t,y=3.6+.3*t-2.4*t*(1-t)-.05,w=s*5.6;K.ball(M.bulb,[u,y,w],.035,6);K.glow('warm',u,y,w)}}
    // Roots of the trees outside, over the wall and down the inside face.
    for(const [u0,k] of [[-6,1],[5,-1],[9.5,1]]){const w0=s*(L.hd+.15),r=.07+.04*abs(k);const pts=[[u0+1.5*k,0,s*(L.hd+2.2)],[u0+.8*k,2.6,s*(L.hd+.9)],[u0+.3*k,3.75,w0],[u0,2.4,s*(L.hd-.12)],[u0-.4*k,.6,s*(L.hd-.14)],[u0-.9*k,.05,s*(L.hd-.6)]].map(p=>new V(...p))
     K.dec(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,r,6),M.root,0,0,0);K.dec(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p,i)=>p.clone().add(new V(.25*k*(i>2),0,0)))),20,r*.5,5),M.root,0,0,0)}
   }
   // Coping broken along the top of the outer walls.
   for(const s of [-1,1]){for(let w=-L.hd+.6;w<L.hd;w+=.9)if(rnd()<.7)K.bev(M.blockA,s*(L.hw+.15),3.4+.12*rnd(),w,.5,.2+.25*rnd(),.85,.05*(rnd()-.5),.04)
    for(let u=-L.hw+.6;u<L.hw;u+=.9)if(abs(u)>2.2&&rnd()<.7)K.bev(M.blockA,u,3.4+.12*rnd(),s*(L.hd+.15),.85,.2+.25*rnd(),.5,.05*(rnd()-.5),.04)}
   // Past the walls: a stepped platform on each flank, broken towers at the
   // ends, carved stones in the undergrowth. The jungle stands all round.
   for(const s of [-1,1]){const u=s*(L.hw+16)
    for(let t=0;t<5;t++){const wd=22-t*3.6,dp=16-t*2.8,h=2.4;K.dec(K.wuv(new B.RoundedBoxGeometry(dp,h,wd,1,.15)),t%2?M.farStone:M.ashlar,u,h*(t+.5)-.2,0)}
    K.dbev(M.ashlar,u,12.6,0,3.5,3.2,4.5,0,.1);K.dec(new T.BoxGeometry(1.2,1,4),M.far,u-s*1.4,12.6,0)
    for(const w of [-1,1]){const tw=w*(L.hd+9),tu=s*7;for(let y=0;y<9;y+=1.5)K.dbev(y%3?M.blockA:M.blockB,tu,y+.75,tw,2.6-y*.08,1.45,2.6-y*.08,.04*sin(y),.08);K.dbev(M.blockB,tu+.5,9.8,tw,1.2,1.4,1.6,.3,.08)}
    for(const w of [-8,0,8])K.dbev(M.blockA,s*(L.hw+3),1.1,w+2*s,.6,2.2,.9,.4*s,.08,.12*s)}
   // Morning mist: low in the plaza and the lanes, thicker past the walls, and
   // sun through the canopy in slanting rays.
   for(let i=0;i<4;i++){const g=new T.PlaneGeometry(8.5,8.5).rotateX(-PI/2);K.dec(g,M.groundMist,0,plaza+.2+i*.18,0,i*.5)}
   for(const s of [-1,1])for(let i=0;i<2;i++){const g=new T.PlaneGeometry(L.hw*2-1,L.hd-5).rotateX(-PI/2);K.dec(g,M.groundMist,0,.18+i*.3,s*(L.hd/2+2),i*PI)}
   for(let i=0;i<14;i++){const a=i/14*TAU,d=17+4*(i%3),u=sin(a)*d,w=cos(a)*d;K.haze(M.mist,u,3.5+3*(i%2),w,20,9,a+PI)}
   for(let i=0;i<7;i++){const u=-8+i*2.7,w=-6+((i*5)%7)*2;const o=K.dec(new T.PlaneGeometry(1.6+(i%3)*.6,14),M.ray,u,5,w,.5+i*.4);o.rotation.x=.35;o.rotation.z=-.42}
  }
  if(GRAND[id])GRAND[id].build({m,L,X,Y,Z,M,K,P,PB,both,cyl,block,floorY,solid,geo,crates,barrel,drums,pallet,tires,reel,rubble,container,sign,stain,plants,ammo,chainFence,bags,jersey})
  K.done()
  for(const g of blocks.values())consolidate(g)
  feet[id]=[...blocks.values()]
  m.ring=mesh(scene,new T.RingGeometry(m.zone.r-.12,m.zone.r,64).rotateX(-PI/2),flat(0xffffff,{transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide}),X+m.zone.u,Y+L.floor(m.zone.u,m.zone.w,m.zone.h)+.045,Z+m.zone.w);m.ring.visible=false;m.ring.renderOrder=3
  // Shots test structures by their bounds, worked out once.
  for(const o of structures)if(!o.userData.extent&&!o.isInstancedMesh){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();o.updateWorldMatrix(true,false);o.userData.extent=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)}
  if(GRAND[id]){
   for(const g of blocks.values())for(const o of g.children){const f=o.material?.userData;if(f?.noCast)o.castShadow=false;if(f?.castOnly){o.castShadow=true;o.receiveShadow=false}}
   // Dirt gathers at the foot of a wall: measure from the floor that each piece
   // stands on, which here may be upstairs or down in the dock.
   for(const g of blocks.values())for(const o of g.children){const p=o.geometry?.attributes.position,w=o.geometry?.attributes.aged;if(!p||!w||o.geometry.index)continue
    for(let i=0;i<p.count;i+=3){let k=i;for(let j=1;j<3;j++)if(p.getY(i+j)<p.getY(k))k=i+j;const cu=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,cw=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,base=L.floor(mix(p.getX(k),cu,.1)+g.position.x-X,mix(p.getZ(k),cw,.1)+g.position.z-Z,p.getY(k)+.05);for(let j=0;j<3;j++)w.setW(i+j,max(0,p.getY(i+j)-base))}}
   const r=GRAND[id].info.light3,pad=1.5
   Radiance.bake(id,{x0:X-L.hw-pad,x1:X+L.hw+pad,y0:Y+r[0],y1:Y+r[1],z0:Z-L.hd-pad,z1:Z+L.hd+pad},compound.filter(o=>abs(o.x-X)<L.hw+4&&abs(o.z-Z)<L.hd+4),K.bulbs)
   for(const g of [K.D,...blocks.values()])g.traverse(o=>{if(o.isMesh)Radiance.light(o.material)})
  }
  if(before)m.parts=scene.children.filter(o=>!before.has(o))
  seed=keep
  return m
 }
 // The big maps are only drawn while a match is on them.
 const show=id=>{for(const k of Object.keys(GRAND))for(const o of get(k)?.parts||[])o.visible=k===id}
 return {ids,has,get,build,show,hideZones,surface:footing,underfoot,INFO,kit,materials,get lots(){return lots}}
})()
