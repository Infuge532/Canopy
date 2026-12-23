// Sluice: an abandoned water station in the jungle, made only for duels. 40 by
// 26 metres, the same from either end. Three lanes: a raised bank on the west,
// a drained basin in the middle and a covered culvert on the east. An old water
// wheel stands on the centre line and blocks the view from end to end.
// u runs across (west to east), w along (end to end), both from the middle.
// SLUICE and the floor heights live in world.js, because the ground needs them.
const globalIron=()=>iron
const Sluice=(()=>{
 const {x:X,z:Z}=SLUICE,HALF=[13,20],EDGE=[12.74,19.74]
 const inside=(x,z,pad=0)=>abs(x-X)<=HALF[0]+pad&&abs(z-Z)<=HALF[1]+pad
 const bound=(x,z)=>[X+clamp(x-X,-EDGE[0],EDGE[0]),Z+clamp(z-Z,-EDGE[1],EDGE[1])]
 // Beside the wheel, in the open half of the basin.
 const zone={u:3.1,w:0,r:2.3}
 const held=p=>hypot(p.x-X-zone.u,p.z-Z-zone.w)<=zone.r&&p.y<SLUICE.y+.4
 // Two places in each pocket. `end` is 1 for the +w end.
 const spawns=end=>[[-3.4,17.6],[3.4,17.6],[-6,17.4],[6,17.4]].map(([u,w])=>({x:X+u,z:Z+w*end,yaw:Math.atan2(u,(w-14)*end)}))
 let built=false,wheel=null,ring=null,water=null,parts=[],bulbs=[],ready=null
 const cover=[]
 function build(){
  if(built)return
  built=true;ground(X,Z) // sets the level everything stands on
  const Y=SLUICE.y,keep=seed;seed=41877
  // Six blocks, small enough for each to carry its own baked shadow.
  const blocks=new Map(),block=(u,w)=>{const i=u<0?0:1,j=w<-6.67?0:w<6.67?1:2,k=i+j*2;if(!blocks.has(k))blocks.set(k,group(scene,X+(i?6.5:-6.5),Y,Z+(j-1)*13.33));return blocks.get(k)}
  // 2.24.4: painted safety bands, painted pipe and lamps from the duel maps' set.
  const M=DuelMaps.materials(),strip=M.bulb,hazard=M.hazard,pipe=M.steel,real=!!M.plasterMoss,before=new Set(scene.children);Smash.open('sluice');nameSkins(M)
  const iron=real?M.roofIron:globalIron(),splitWood=M.wood,blackMetal=M.metal
  const rust=real?M.rusted:surface('rusty_corrugated_iron',0xc06a38,.6),pale=real?M.plasterMoss:surface('cracked_concrete_wall',0xd2cdbb),slab=real?M.concrete:surface('concrete_wall_007',0xb3ad9b),paint=real?M.tealPaint:surface('rusty_corrugated_iron',0x6f8f8a,.6),ground2=real?M.slab:slab
  if(!real)for(const m of [rust,pale,slab,paint])stainable(m,true)
  // Size and middle in u, height above the floor datum, w.
  function P(mat,u,y,w,wu,h,d,solid=true,angle=0,roll=0){const g=block(u,w),o=part(g,mat,X+u-g.position.x,y,Z+w-g.position.z,wu,h,d,angle,solid,roll);return o}
  // The same piece at both ends.
  const both=(mat,u,y,w,...r)=>[1,-1].map(s=>P(mat,u,y,w*s,...r))
  const sloped=(mat,u0,u1,w0,y0,w1,y1,t=.3)=>{for(const s of [1,-1]){const len=hypot(w1-w0,y1-y0),o=P(mat,(u0+u1)/2,(y0+y1)/2-t/2,s*(w0+w1)/2,u1-u0,t,len+.06,false);o.rotation.set(-s*Math.atan2(y1-y0,w1-w0),0,0,'YXZ')}}
  const pipeRun=(mat,r,...pts)=>{for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],g=block(a[0],a[2]),at=p=>new V(X+p[0]-g.position.x,p[1],Z+p[2]-g.position.z);tube(g,mat,at(a),at(b),r);ell(g,mat,...at(b).toArray(),r*1.12,r*1.12,r*1.12)}}

  // ---- floors, in two metre slabs so the joints show
  for(let w=-19;w<20;w+=2)for(let u=-12;u<13;u+=2){
   const a=abs(w),lift=.008*sin(u*7+w*3)
   if(a===15&&u<7)P(ground2,u,-.15+lift,w+Math.sign(w)*.5,1.985,.3,.985,false) // stops at the doorway
   else if(a>15)P(ground2,u,-.15+lift,w,1.985,.3,1.985,false)
   else if(u>=7)P(ground2,u,-.15+lift,w,1.985,.3,1.985,false)
   else if(abs(u)<5&&a<12)P(ground2,u,-1.15+lift,w,1.985,.3,1.985,false)
   else if(u<-5&&a<10.4)P(ground2,u<-11.9?-12:u,2.05+lift,w,1.985,.3,1.985,false)
  }
  P(ground2,-5.5,2.05,0,1,.3,21,false);P(ground2,4.5,-1.15,0,1,.3,24,false);P(ground2,-4.5,-1.15,0,1,.3,24,false)
  sloped(ground2,-13,-5,15,0,10.5,2.2);sloped(ground2,-5,5,15,0,12,-1)
  for(const s of [1,-1])for(let i=0;i<7;i++)P(iron,-9,.3+i*.31,s*(14.4-i*.62),3,.05,.06,false)

  // ---- the two ends: roofed gatehouses with a way out to each lane
  for(const [u0,u1] of [[-13,-11.2],[-8.8,-1.2],[1.2,8.8],[11.2,13]])both(pale,(u0+u1)/2,1.7,15.2,u1-u0,3.4,.5)
  for(const u of [-10,0,10]){both(slab,u,2.86,15.2,2.4,1.1,.56);for(const k of [-1,1])both(hazard,u+k*1.24,1.15,14.93,.07,2.3,.05,false)}
  both(pale,0,1.7,19.95,26,3.4,.4)
  for(const s of [1,-1])for(const k of [-1,1])P(pale,12.95*k,2.1,s*17.5,.3,4.2,5)
  // 2.24.11: the gatehouse roofs and the culvert's roof are solid, so nobody
  // drops through them from a wall top or a jump.
  for(const s of [1,-1])for(const u of [-8.4,8.4])P(slab,u,3.5,s*17.5,9.4,.24,5.3,true)
  for(const u of [-12,-3.6,3.6,12])both(splitWood,u,3.3,17.5,.2,.22,5,false)
  for(const s of [1,-1]){for(const u of [-7,7])P(strip,u,3.3,s*17.5,1.5,.05,.12,false);placard(block(0,s*16),X-block(0,s*16).position.x-5,2.35,Z+s*15.5-block(0,s*16).position.z,'SLUICE 4',s>0?'SOUTH GATE':'NORTH GATE',2.3,.62,s>0?0:PI)}

  // ---- the outer walls
  for(let j=0;j<5;j++){const w=-12+j*6;P(pale,-13.05,2.1,w,.3,4.4,6);P(pale,13.05,2.1,w,.3,4.4,6);for(const u of [-12.86,12.86])P(slab,u,2.15,w+3,.3,4.5,.34,false)}
  // ---- west: the bank, its face, its rail, and one climb in the middle
  P(slab,-5.15,.6,0,.3,3.2,30)
  P(slab,-4.4,-.225,0,1.2,1.55,2.4);cover.push({u:-4.4,w:0,tall:false})
  for(const s of [1,-1]){for(let i=0;i<7;i++)P(blackMetal,-5.15,2.72,s*(1.5+i*1.5),.06,1.04,.06,false);for(const y of [2.72,3.2])P(blackMetal,-5.15,y,s*6,.05,.05,9.1,false);barrier({position:new V(X,Y,Z)},-5.15,2.72,s*6,.1,1.04,9.1,0,'metal')}
  // Wind screens: from up here nobody sees through the gatehouse doors, nor,
  // past the plates over the two ways through, into the culvert.
  for(const s of [1,-1]){P(paint,-5.15,3.1,s*10.2,.08,1.9,5.6);for(let i=0;i<4;i++)P(blackMetal,-5.06,3.1,s*(7.5+i*1.8),.07,1.96,.07,false);P(paint,5,1.8,s*8,.08,1.2,2)}
  // ---- east: the thick wall with two ways through, and the culvert's roof
  for(const [w,d] of [[0,14],[12,6],[-12,6]])P(slab,6,1.05,w,2,4.1,d)
  for(const s of [1,-1]){P(slab,6,2.75,s*8,2.02,.7,2);const o=P(pale,6,-.63,s*8,hypot(2,1)+.06,.24,2,false);o.rotation.set(0,0,Math.atan2(1,2),'YXZ');for(const k of [-1,1])P(hazard,4.97,.1,s*8+k*1.03,.05,2.2,.07,false)}
  for(let i=0;i<10;i++){const w=-13.5+i*3;P(i%3===1?paint:iron,10,2.74,w,6.1,.14,2.96,true);P(blackMetal,10,2.6,w+1.5,6,.16,.12,false)}
  for(const s of [1,-1])for(const w of [2.4,9.4])P(strip,12.7,2.2,s*w,.06,.09,1.7,false)

  // A thick wall along u that explosives open (smash.js).
  function thick(mat,u,y,w,len,h,t,inner=slab){
   const g=block(u,w),m=Smash.panel(g,{x:X+u-len/2-g.position.x,z:Z+w-g.position.z,L:len,y0:y,y1:y+h,t});m.take(()=>P(mat,u,y+h/2,w,len,h,t));return m.done(inner)
  }
  // ---- cover: matched pairs, and one piece on the centre line of each side lane
  const low=(u,w,n)=>{for(const s of [1,-1])one(u,w*s,false,n)},tall=(u,w,n)=>{for(const s of w?[1,-1]:[1])one(u,w*s,true,n)}
  function one(u,w,high,n){
   const y=sluiceFloor(u,w),h=high?2:1.1;cover.push({u,w,tall:high})
   if(n==='block')Smash.rock(()=>{P(pale,u,y+h/2,w,1.7,h,.8);P(hazard,u,y+h-.06,w+(w<0?-.41:.41),1.7,.1,.012,false);P(slab,u,y+.06,w,1.8,.12,.95,false)})
   else if(n==='crates'){for(const [a,b,c,d] of [[-.42,0,.8,0],[.42,0,.8,.06],[0,.55,.8,-.05]])Smash.soft('crate',()=>{P(splitWood,u+a,y+b+.275,w,c,.55,.82,true,d);if(!b)P(blackMetal,u+Math.sign(a)*.7,y+.28,w,.03,.56,.86,false)})}
   else if(n==='pump'){P(slab,u,y+.15,w,1.6,.3,1.5);P(paint,u,y+1.1,w,1.4,1.8,1.3);for(let i=0;i<5;i++)P(blackMetal,u,y+.6+i*.24,w+(w<0?.66:-.66),1,.07,.03,false);pipeRun(pipe,.11,[u+.5,y+1.6,w],[u+.5,y+2.2,w],[u+.5,y+2.2,w+(w<0?-1.3:1.3)]);}
   else if(n==='wall'){thick(slab,u,y,w,2.6,2,.9);for(const k of [-.9,0,.9])P(splitWood,u+k,y+1.1,w+.47,.18,1.9,.06,false,0,.04*k).userData.loose=true;P(paint,u-.5,y+1.5,w-.48,.8,.6,.06,false)}
   else if(n==='tank'){const g=block(u,w),c=mesh(g,new T.CylinderGeometry(.72,.72,2,26),rust,X+u-g.position.x,y+1,Z+w-g.position.z);for(const k of [.3,1,1.7])mesh(g,new T.TorusGeometry(.73,.03,8,30).rotateX(PI/2),blackMetal,c.position.x,y+k,c.position.z);barrier(g,c.position.x,y+1,c.position.z,1.36,2,1.36)}
  }
  low(-3.1,4.9,'block');low(3.2,7.1,'crates');tall(-2.4,9.7,'pump');low(-7.6,3.7,'crates');low(-11.5,7.4,'block');tall(-10,0,'wall');low(8.4,4.1,'crates');tall(11.8,7.9,'tank');tall(10,0,'wall')
  // More that breaks, the same at both ends: crates, a plaster office wall with
  // glass in the culvert, and a boarded screen on the bank.
  low(1.1,9.6,'crates');low(-10.4,4.9,'crates')
  {const K=DuelMaps.kit({X,Y,Z,block,floorY:sluiceFloor,M});for(const s of [1,-1]){
   K.partition([9.3,s*11.6],[12.8,s*11.6],{h:2.4,mat:pale,holes:[{s:1.75,w:1.2,y:1,h:.9,fill:'glass'}]})
   K.partition([-9.9,s*8.7],[-7.1,s*8.7],{h:1.95,wood:true,holes:[{s:1.4,w:.9,y:1,h:.6,fill:'boards'}]})}}

  // ---- the wheel
  {const g=block(.1,0),cx=X-g.position.x,cz=Z-g.position.z,o=wheel=group(scene,X,Y+1.15,Z),iron2=rust
   P(slab,-2.15,.45,0,.5,2.9,1.3);P(slab,2.15,.45,0,.5,2.9,1.3);part(g,iron2,cx,.55,cz,3.9,3.1,.16,0,false)
   barrier(g,cx,1,cz,4.8,4,.9,0,'metal')
   for(const q of [-.28,.28]){mesh(o,new T.TorusGeometry(2.02,.085,10,48),rust,0,0,q);mesh(o,new T.TorusGeometry(1.5,.05,8,40),rust,0,0,q);for(let i=0;i<8;i++){const a=i*TAU/8;tube(o,rust,new V(0,0,q),new V(2*cos(a),2*sin(a),q),.05)}}
   for(let i=0;i<16;i++){const a=i*TAU/16,b=part(o,iron,1.86*cos(a),1.86*sin(a),0,.5,.04,.5,0,false);b.rotation.z=a+.35}
   const hub=mesh(o,new T.CylinderGeometry(.24,.24,1.2,20),blackMetal,0,0,0);hub.rotation.x=PI/2
   o.userData.dynamic=true;consolidate(o);o.rotation.z=.2;o.updateMatrix()}

  // ---- pipes, cables, drips and what the last shift left behind
  pipeRun(pipe,.17,[-12.5,3.1,-14],[-12.5,3.1,14]);pipeRun(pipe,.1,[-12.55,2.75,-14],[-12.55,2.75,14])
  for(const s of [1,-1]){pipeRun(rust,.2,[4.8,1.6,s*13.6],[4.8,1.6,s*10.2],[4.8,-.7,s*10.2]);barrier(block(4.8,s*12),X+4.8-block(4.8,s*12).position.x,Y+1.6,Z+s*11.9-block(4.8,s*12).position.z,.42,.42,3.8,0,'metal') // 2.24.11: the pipe takes a foot
  for(let i=0;i<4;i++)P(blackMetal,-12.7,2.9,s*(2+i*3.4),.3,.6,.06,false)
   const g=block(-8,s*18),at=(u,w)=>[X+u-g.position.x,Z+s*w-g.position.z]
   {const [x,z]=at(-7.5,19.2);P(splitWood,-7.5,.78,s*19.2,2,.08,.8);for(const k of [-.85,.85])P(splitWood,-7.5+k,.37,s*19.2,.1,.74,.7,false);Clutter.sets.radio(g,x-.5,.82,z,s>0?PI:0);Clutter.sets.meal(g,x+.5,.82,z,.6)}
   {const [x,z]=at(-3,19);Clutter.sets.litter(g,x,0,z,7,1.5,.8)}
   {const e=block(8,s*18),x=X+9.6-e.position.x,z=Z+s*19-e.position.z;Clutter.sets.bucket(e,x,0,z);Clutter.sets.cooking(e,x-2.6,0,z-s*.3,1);Clutter.sets.hooks(e,X+4.6-e.position.x,1.9,Z+s*19.72-e.position.z,s>0?PI:0)}
   Clutter.sets.wires(block(-3,s*16),[[[0,3.3,0],[1.5,3.1,s*.8],[3.3,3.3,s*2.2]].map(p=>[p[0],p[1],p[2]+Z+s*16-block(-3,s*16).position.z])])
  }
  dress(Y,block)
  for(const g of blocks.values())consolidate(g)
  // Water still standing in the low middle of the basin.
  water=mesh(scene,new T.PlaneGeometry(9.2,6.4,1,1).rotateX(-PI/2),std(0x1d2a22,{roughness:.06,metalness:.1,transparent:true,opacity:.62,depthWrite:false,envMapIntensity:1.6}),X,Y-.975,Z);water.renderOrder=1;water.receiveShadow=true
  ring=mesh(scene,new T.RingGeometry(zone.r-.12,zone.r,64).rotateX(-PI/2),flat(0xffffff,{transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide}),X+zone.u,Y-.955,Z+zone.w);ring.visible=false;ring.renderOrder=3
  for(const s of [1,-1]){lamps.push(new V(X+10,Y+2.1,Z+s*5.4));lamps.push(new V(X,Y+2.6,Z+s*17.5))}
  parts=scene.children.filter(o=>!before.has(o))
  // Room light, worked out the first time someone plays here.
  ready=()=>{ready=null;Radiance.bake('sluice',{x0:X-14.5,x1:X+14.5,y0:Y-1.6,y1:Y+7,z0:Z-21.5,z1:Z+21.5},compound.filter(o=>abs(o.x-X)<17&&abs(o.z-Z)<24),bulbs);for(const g of parts)g.traverse(o=>{if(o.isMesh)Radiance.light(o.material)})}
  Smash.close();seed=keep
 }
 // ---- 2.24.4 dressing: none of it stops a bullet or a player, so every
 // sight line and lane plays as before. Decals, fixtures, valves and runs of
 // pipe, weeds, a dam and pylons past the walls, and a humid haze.
 function dress(Y,block){
  const M=DuelMaps.materials(),K=DuelMaps.kit({X,Y,Z,block,floorY:sluiceFloor,M})
  for(const s of [1,-1])for(const [u,w] of [[3.2,7.1],[-7.6,3.7],[8.4,4.1]])K.bottles(u,sluiceFloor(u,w*s)+1.1,w*s,3)
  // Lamps: lit lenses with their glow, caged pendants in the culvert.
  for(const s of [1,-1]){for(const w of [2.4,9.4]){K.glow('cool',12.62,2.2,s*w);K.floor(M.coolPool,11.4,s*w,4,4,0,.02)}
   for(const u of [-7,7]){K.glow('warm',u,3.25,s*17.5);K.floor(M.pool,u,s*17.5,4,4,0,.02)}
   K.bar([10,2.66,s*5.4],[10,2.25,s*5.4],.008,M.cable,4);K.dbev(M.navy,10,2.2,s*5.4,.3,.06,.3,0,.02);K.ball(M.bulb,[10,2.12,s*5.4],.05,10);K.glow('warm',10,2.1,s*5.4);K.floor(M.pool,10,s*5.4,3.6,3.6,0,.02)}
  for(const s of [1,-1]){
   // Basin: algae where the water stood, wet patches, a gauge on the wheel pier.
   K.floor(M.moss,0,s*3.7,8.6,1.3,0,.018);for(const [u,w] of [[-2.6,4.2],[2.8,3.8],[0,6.5],[-3.6,8.8],[3.9,9.6]])K.floor(M.wet,u,s*w,2.6,1.9,rnd()*TAU,.017)
   for(const [u,w] of [[-1.5,10.6],[2.4,9],[-3.4,2.2],[1,6.8]])K.floor(M.crack,u,s*w,2,2,rnd()*TAU,.015)
   K.dbev(M.paper,-2.15,.1,s*.665,.12,1.8,.02,0,.004);for(let i=0;i<7;i++)K.dbev(M.metal,-2.15,-.75+i*.25,s*.678,i%2?.06:.12,.025,.01,0,.003)
   K.wall(M.stencilDark,-2.41,1.2,s*.2,.8,.2,-PI/2,K.st('LEVEL'))
   // Walls: water lines, rust from every bracket, stencils, moss low down.
   K.panels(-12.895,s*.1,-12.895,s*15,0,4.2,PI/2);K.panels(12.895,s*.1,12.895,s*15,0,4.2,-PI/2);K.panels(-4.995,s*.1,-4.995,s*10.4,-1,2.1,PI/2)
   K.panels(4.995,s*15,4.995,s*9.05,-1,3.1,-PI/2,2.4,1.37);K.panels(4.995,s*6.95,4.995,s*.05,-1,3.1,-PI/2,2.3,1.37)
   for(const [u0,u1] of [[-8.8,-1.2],[1.2,8.8]])K.panels(u0,s*14.945,u1,s*14.945,0,3.4,s>0?PI:0)
   for(let w=3;w<15;w+=3){K.wall(M.grimeRun,-12.89,3.2,s*w,2.6,3.4,PI/2);K.wall(M.grimeRun,12.89,3.2,s*w,2.6,3.4,-PI/2)}
   for(let i=0;i<4;i++)K.wall(M.rustRun,-12.84,2.2,s*(2+i*3.4),.5,1.6,PI/2)
   K.wall(M.moss,-4.99,-.45,s*6,6,1,PI/2);K.wall(M.moss,4.99,-.35,s*3,4,1.1,-PI/2)
   K.wall(M.stencil,-12.87,1.7,s*12.2,1.4,.35,PI/2,K.st('PUMP 2'));K.wall(M.stencilDark,4.96,1.4,s*12.6,1.1,.28,-PI/2,K.st('NO STEP'))
   K.wall(M.stencil,12.87,1.5,s*12.8,1.2,.3,-PI/2,K.st('DRAIN'));K.wall(M.stencilDark,6,2.6,s*14.93,1.2,.3,s>0?PI:0,K.st('DANGER  HV'))
   K.wall(M.hazard,5,.35,s*14.93,3,.3,s>0?PI:0)
   // Valves and flanges on the pipe runs, a junction box with its conduit.
   for(const w of [-10,-2,6,12]){const o=K.dec(new T.TorusGeometry(.2,.022,6,16),M.drumRed,-12.3,3.1,s*w,PI/2);void o;K.bar([-12.5,3.1,s*w],[-12.32,3.1,s*w],.02,M.metal,6)}
   for(let w=-13;w<14;w+=2.6)K.dec(new T.CylinderGeometry(.21,.21,.05,14).rotateX(PI/2),M.metal,-12.5,3.1,s*w,0)
   K.box3(M.galv,-12.75,1.4,s*7.6,.12,.5,.38,PI/2);K.pipe([[-12.8,1.15,s*7.6],[-12.8,.1,s*7.6]],.02,M.galv,6);K.pipe([[-12.8,1.65,s*7.6],[-12.8,3.6,s*7.6]],.02,M.galv,6)
   // Weeds at the wall feet and in the joints; litter and spent brass.
   for(let w=1;w<19;w+=1.7){K.green(-12.55,s*w,1,.25,'grass',.8);K.green(12.55,s*w,1,.25,w%3<1?'fern':'grass',.8)}
   for(let u=-12;u<13;u+=1.8)K.green(u,s*19.55,1,.2,'grass',.7)
   for(const [u,w] of [[-4.6,11.4],[4.6,11],[-5,1.5],[-12,15.5],[12,15.6],[-8.8,10.6],[8.6,6.4]])K.green(u,s*w,2,.35,'fern',.8)
   K.many(new T.CylinderGeometry(.0055,.0055,.045,6),M.brass,[...K.casings(-3.1,s*5.6,1.2,22),...K.casings(8.4,s*4.8,1.2,18),...K.casings(-7.6,s*4.4,1,16)])
   K.many(brokenStone(1),M.concrete,[...K.chips(-10,s*1.4,1.6,14),...K.chips(4.4,s*14,1.4,10)],true)
  }
  // ---- 2.24.11: more of a working station. Solid pieces carry a barrier the
  // size of what you see, mirrored at both ends, clear of the four lanes.
  const solidAt=(u,y,w,wu,h,d,a=0,kind='metal')=>{const g=block(u,w);barrier(g,X+u-g.position.x,Y+y,Z+w-g.position.z,wu,h,d,a,kind)}
  for(const s of [1,-1]){
   // A control cabinet on the bank, against the outer wall: doors, a gauge, a lamp.
   {const u=-12.43,w=s*3.6,y=2.2;K.bev(M.grey,u,y+.9,w,.5,1.8,1.0,0,.03);for(const k of [-.25,.25])K.box3(M.metal,u+.26,y+1,w+k,.02,1.5,.46)
    K.box3(M.metal,u+.27,y+1.05,w-.02,.03,.18,.04);K.dec(new T.CylinderGeometry(.07,.07,.03,16).rotateZ(PI/2),M.paper,u+.28,y+1.5,w+.18);K.ball(M.bulb,[u+.28,y+1.72,w-.3],.03,8);K.glow('red',u+.29,y+1.72,w-.3)
    K.wall(M.stencilDark,u+.255,y+1.25,w+.2,.34,.09,PI/2,K.st('PANEL 4'));K.pipe([[u+.1,y+1.8,w],[u+.1,y+3,w]],.03,M.galv,6);solidAt(u,y+.9,w,.52,1.8,1.02)}
   // Drums on a pallet in the culvert, against the east wall.
   {const u=12.15,w=s*4.2;K.box3(M.planks,u,.07,w,1.15,.14,1.15);for(const [a,b,m] of [[-.28,-.28,M.drumBlue],[.28,-.28,M.drumBlue],[-.28,.28,M.drumRed],[.28,.28,M.drumBlue]]){K.dec(new T.CylinderGeometry(.27,.27,.86,18),m,u+a,.57,w+b);K.dec(new T.CylinderGeometry(.03,.03,.02,8),M.metal,u+a+.1,1.01,w+b)}
    K.wall(M.stencilDark,u-.56,.6,w,.5,.12,-PI/2,K.st('CHLORINE'));solidAt(u,.5,w,1.15,1.0,1.15,0,'metal')}
   // A valve pedestal in the basin's east corner: hand wheel, chain, tag.
   {const u=4.3,w=s*11.4,y=-1;K.bev(M.concrete,u,y+.08,w,.6,.16,.6,0,.03);K.dec(new T.CylinderGeometry(.13,.16,.9,14),M.drumRed,u,y+.61,w);K.dec(new T.TorusGeometry(.26,.025,6,20).rotateX(PI/2),M.metal,u,y+1.08,w)
    for(let i=0;i<4;i++){const a=i*PI/4;K.bar([u,y+1.08,w],[u+.26*cos(a),y+1.08,w+.26*sin(a)],.012,M.metal,4)}K.dbev(M.paper,u+.17,y+.75,w,.01,.09,.06,0,.002);solidAt(u,y+.55,w,.5,1.1,.5,0,'metal')}
   // Lockers in each gatehouse, against the side wall, one door hanging open.
   {const u=12.52,w=s*18.35;K.bev(M.green,u,.95,w,.48,1.9,1.5,0,.02);for(let i=0;i<3;i++){K.box3(M.metal,u-.25,1,w-.5+i*.5,.02,1.7,.44);for(let j=0;j<4;j++)K.box3(M.metal,u-.255,1.55+j*.04,w-.5+i*.5,.01,.015,.3)}
    const d=K.dbev(M.green,u-.45,1,w+.5,.02,1.7,.44,.9,.01);void d;solidAt(u,.95,w,.5,1.9,1.52)}
   // A life ring on the bank rail, a fire point by each gate, cable trays in the culvert.
   K.dec(new T.TorusGeometry(.3,.07,8,20).rotateY(PI/2),M.orange,-5.08,3.05,s*4.2);K.wall(M.stencil,-5.06,3.55,s*4.2,.5,.12,-PI/2,K.st('SLUICE 4'))
   {const u=-1.2,w=s*15.47;K.dec(new T.CylinderGeometry(.08,.08,.5,12),M.drumRed,u,1.05,w);K.wall(M.hazard,u,1.7,w,.4,.4,s>0?0:PI)}
   K.box3(M.galv,12.7,2.3,s*7,.25,.06,12);for(let i=0;i<6;i++)K.bar([12.6,2.3,s*(1.5+i*2)],[12.6,2.5,s*(1.5+i*2)],.01,M.metal,4)
   // A few chains hanging from the culvert roof, and a stencil at the deep end.
   for(const w of [3.2,8.6,12.4]){const n=5+((w*3)|0)%4;for(let i=0;i<n;i++)K.dec(new T.TorusGeometry(.035,.01,4,8),M.metal,9.2+.1*(w%2),2.62-i*.06,s*w,i%2?PI/2:0)}
   K.wall(M.stencilDark,-4.99,.2,s*11.2,1.4,.3,PI/2,K.st('DEEP WATER'))
  }
  // Past the walls: the old dam across the valley to the west, its spillway,
  // a water tower at each end, and pylons carrying the line over.
  K.dec(K.wuv(new T.BoxGeometry(6,9,70)),M.farStone,-26,3.5,0);K.dbev(M.concrete,-22.6,8.2,0,1.2,.6,70,0,.08);for(let w=-30;w<=30;w+=7.5)K.dbev(M.concrete,-22.9,4,w,1.6,8,1,0,.1)
  K.haze(M.mist,-21,2.5,0,14,6,PI/2);K.wall(M.wet,-22.95,3,4,4,7,PI/2)
  for(const s of [1,-1]){const w=s*27,u=-6;for(const a of [-1,1])for(const b of [-1,1])K.bar([u+a*2,0,w+b*2],[u+a*1.2,12,w+b*1.2],.16,M.galv,8)
   for(let y=2;y<12;y+=3.3)for(const a of [-1,1]){K.bar([u+a*1.9,y,w-1.9],[u+a*1.6,y+3.3,w+1.6],.05,M.galv,4);K.bar([u-1.9,y,w+a*1.9],[u+1.6,y+3.3,w+a*1.6],.05,M.galv,4)}
   K.dec(new T.CylinderGeometry(3,3,4,20),M.farMetal,u,14,w);K.dec(new T.ConeGeometry(3.3,1.4,20),M.farMetal,u,16.7,w);K.glow('red',u,17.5,w)}
  for(const w of [-34,34]){const u=18;K.bar([u-2.5,0,w],[u,22,w],.14,M.galv,6);K.bar([u+2.5,0,w],[u,22,w],.14,M.galv,6);K.bar([u-4,18,w],[u+4,18,w],.12,M.galv,6);for(let y=3;y<18;y+=3.5)K.bar([u-2.5+y*.11,y,w],[u+2.5-(y+3.5)*.11,y+3.5,w],.05,M.galv,4)
   for(const k of [-3.6,0,3.6])K.bar([u+k,18,w],[u+k,17.3,w],.04,M.metal,4)}
  for(const k of [-3.6,0,3.6])K.sag([18+k,17.3,-34],[18+k,17.3,34],2.6,.015,M.cable)
  // Humid air past the walls, a cool mist over the standing water.
  for(let i=0;i<14;i++){const a=i/14*TAU,d=24+4*(i%3),u=sin(a)*d*.8,w=cos(a)*d*1.1;K.haze(M.hazeGreen,u,6+3*(i%2),w,22,10,a+PI)}
  for(let i=0;i<2;i++){const g=new T.PlaneGeometry(9,6.2).rotateX(-PI/2);K.dec(g,M.groundMist,0,-.7+i*.3,0,i*PI)}
  bulbs=K.bulbs||[]
  K.done()
 }
 // The capture ring: its colour says who is standing in it.
 function showZone(on,ink,part=0){if(!ring)return;ring.visible=on;if(on){ring.material.color.set(ink);ring.scale.setScalar(1+.02*sin(now*5));ring.material.opacity=.55+.4*part}}
 const step=dt=>{if(wheel&&camera.position.distanceToSquared(wheel.position)<3600){wheel.rotation.z+=dt*.05;wheel.updateMatrix()}}
 return {X,Z,HALF,EDGE,END:17.5,light:.2,inside,bound,zone,held,spawns,build,showZone,step,cover,get built(){return built},get parts(){return parts},prepare(){ready?.()}}
})()
