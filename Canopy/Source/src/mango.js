// Mission 3, Mango Crossing. The free roam village becomes an occupied town: walk
// in unarmed, find out what it builds, then take it back street by street. The
// town's own people play the villagers. They can never be hurt here. Soldiers use
// the same rival roster, aim, damage and ragdolls as Mission 2.
// Positions are metres from the village centre: u is east, v is south.
const Mango=(()=>{
 const X0=-150,Z0=98,K=()=>Ridge.kit
 const ids=['m-watch','m-market','m-shop','m-quiet','m-hall','m-houses','m-press','m-walk','m-wire','m-square','m-night']
 const past=(s,id)=>s.index>=ids.indexOf(id)
 const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
 const away=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const at=(u,v,up=0)=>new V(X0+u,stairY(X0+u,Z0+v)+up,Z0+v)
 const U=p=>p.x-X0,W=p=>p.z-Z0
 const ease=(t,a,b)=>smooth((t-a)/(b-a))
 const quietTime=s=>['m-market','m-shop'].includes(s?.step?.id)

 // --- land -----------------------------------------------------------------
 // The town sits in a bowl. Both roads are cut through its banks.
 const west=[[-26,-3.2,3.14],[-34,-2.6,3.4],[-44,-1.6,3.8],[-54,1,3.9],[-66,3.4,4.2]]
 const east=[[27,-6.8,3.14],[36,-4.6,3.3],[42,-1.5,3.6],[45.5,6,3.9],[46,18,4.1],[44,34,4.4],[40,52,4.7]]
 const KNOLL=[-49,13]
 function along(line,u,v){
  let best=99,y=0
  for(let i=1;i<line.length;i++){
   const [a,b,p]=line[i-1],[c,d,q]=line[i],k=clamp(((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2)),r=hypot(u-mix(a,c,k),v-mix(b,d,k))
   if(r<best){best=r;y=mix(p,q,k)}
  }
  return [best,y]
 }
 function road(x,z){
  const u=x-X0,v=z-Z0
  if(abs(u)>72||abs(v)>62)return 99
  const [d]=along(u<0?west:east,u,v)
  return max(0,d-1.5)+.18*sin(u*1.7+v*.6)
 }
 function height(x,z,level){
  const u=x-X0,v=z-Z0
  if(abs(u)>78||abs(v)>70||abs(u)<27&&abs(v)<30)return level
  const k=hypot(u-KNOLL[0],v-KNOLL[1])
  if(k<16)level=mix(6.7+.1*sin(u*1.3+v),level,smooth((k-4)/11))
  const [d,y]=along(u<0?west:east,u,v)
  return d<11?mix(y+.05*sin(u*.8)*sin(v*.9),level,smooth((d-2.5)/7.5)):level
 }
 // Trees stay off the roads and out of the view from the knoll.
 function roomy(x,z,r){
  const u=x-X0,v=z-Z0
  if(abs(u)>72||abs(v)>62)return false
  const [d]=along(u<0?west:east,u,v)
  if(d<1.15+r*(r>.2?1:.4)+(r>.2?1.6:0))return true
  if(r<.2||u>-27)return false
  if(hypot(u-KNOLL[0],v-KNOLL[1])<4.6+r)return true
  const k=(u-KNOLL[0])/(-27-KNOLL[0]);return k>0&&k<1.1&&abs(v-mix(13,1,k))<3+8*k
 }
 // Close jungle in the bands soldiers come out of.
 function wild(x,z){
  const u=x-X0,v=z-Z0
  if(roomy(x,z,1))return 0
  if(abs(u)<34&&abs(v)>35&&abs(v)<50)return 1
  const [d]=along(u<0?west:east,u,v);return d>5&&d<17&&abs(u)>32&&abs(u)<62?1:0
 }
 const sites=[{name:'Mango Crossing',x:X0,z:Z0},{name:'General Store',x:X0-20.9,z:Z0+1.2},{name:'Produce Hall',x:X0-6,z:Z0-13.8},{name:'Forge',x:X0+14.6,z:Z0+1.4},{name:'Palm Knoll',x:X0-49,z:Z0+13},{name:'East Road',x:X0+40,z:Z0-3}]
 // One clock runs the whole day: 0 is sunrise, .5 is sunset.
 const hours={'m-watch':.032,'m-market':.075,'m-shop':.1,'m-quiet':.12,'m-hall':.16,'m-houses':.21,'m-press':.27,'m-walk':.35,'m-wire':.43,'m-square':.512,'m-night':.53}
 let sky=.03,wantSky=.03,lampsLit=false
 function light(weather){
  setBasinLight(sky)
  const e=sin(sky*TAU),night=smooth((.06-e)/.26)
  for(const {light:l} of basinLighting.lights)l.intensity*=1+1.05*night
  scene.environmentIntensity*=1+1.2*night
  scene.fog.density=mix(.0088,.0115,night)+.0035*smooth((.36-e)/.3)*(1-night)+weather*.0035
  lampsLit=e<.17&&sky>.3
 }
 const land={height,clear:roomy,deck:()=>undefined,light,sites,wild,perch:()=>false,road,near:(x,z)=>hypot(x-X0,z-Z0)<92}
 let active=false
 function arm(on){
  on=!!on
  if(on===active)return
  active=on;ridgeLand=on?land:null;sky=wantSky=.03;lampsLit=false
  if(on)TrailNavigation.area(X0-66,Z0-48,230,204);else TrailNavigation.area()
  TheatreWorld.reload(t=>hypot(t.cx-X0,t.cz-Z0)<125)
 }

 // --- scenery --------------------------------------------------------------
 let root,built=[],coverBuilt=[],coverWalls=[],machine,benches=[],trucks=[],charges=[],satchel,flags,plunge,book,desk,cover,feast,fire,fireLamp,headLamp,forgeLamp,planMap,sheet,beads,officer,baskets=[],pack=null,halos=[]
 const solidsOf=[],coverOf=[]
 const wallInto=list=>(x,y,z,w,h,d,angle=0,m='wood')=>list.push([x,y,z,w,h,d,angle,m])
 const wall=wallInto(solidsOf)
 function merged(g,into=built){
  const n=structures.length
  consolidate(g)
  forts.splice(forts.indexOf(g),1);g.visible=true
  const fresh=structures.splice(n);into.push(...fresh)
  for(const m of fresh){m.geometry.computeBoundingBox();m.userData.extent=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)}
 }
 function bags(g,put,u,v,angle,len,rows=4){
  const n=Math.max(2,Math.round(len/.62)),x=X0+u,z=Z0+v
  let base=Infinity;for(const k of [-1,0,1])base=min(base,ground(x+k*len*.5*cos(angle),z-k*len*.5*sin(angle)))
  for(let row=0;row<rows;row++){const count=row%2?n-1:n;for(let i=0;i<count;i++){const q=-len/2+.31+(row%2?.31:0)+i*(len-.62)/Math.max(1,n-1);sandbag(g,x+q*cos(angle),base+.1+row*.225,z-q*sin(angle),angle)}}
  put(x,base+rows*.1225,z,len,rows*.245,.5,angle,'sand')
 }
 const PRESS=[16.5,1.15],PLUNGER=[-1.5,-5.3],CHARGES=[[33,-5.3],[38.6,-3.2],[43.6,1.4]],FIRE=[1.1,-1]
 const posts=[[-3.4,-7.4],[-3.1,-2.4],[3.2,1.7],[-6.3,-4.6]]
 function build(){
  if(root)return
  const before=seed;seed=19441224
  root=new T.Group();root.name='Mango Crossing, occupied';scene.add(root)
  const p=(u,v)=>[X0+u,Z0+v],halo=s=>{root.add(s);halos.push(s)}
  // What the soldiers brought: a gate at each road, stores, wire and flags.
  let g=group(root);let k=RidgeKit.make(g,wall)
  bags(g,wall,-31.6,-6.6,PI/2-.1,2.6);bags(g,wall,-31.4,1.2,PI/2+.1,2.6);k.wire(...p(-34.4,3.4),PI/2+.2,2.8);k.wire(...p(-34.6,-8.8),PI/2-.2,2.8)
  k.sign(...p(-33.6,1.9),-PI/2,'立入禁止');halo(k.lantern(...p(-30.4,-7.4)));k.crate(...p(-30.2,2.4),.3);k.drum(...p(-29.9,-6.4));k.bench(...p(-29.2,1.4),PI/2)
  bags(g,wall,31.2,-9.4,PI/2+.15,2.4);bags(g,wall,31.6,-3.2,PI/2-.1,2.2);k.sign(...p(31.2,-2),PI/2,'停車');halo(k.lantern(...p(30.2,-9.2)))
  k.stack(...p(-11.6,-10.4),.2);k.crate(...p(-9.8,-9.6),1);k.drum(...p(-1.2,-10.4));k.drum(...p(-.6,-10.9),true);k.rack(...p(8.4,-10.9),0)
  k.table(...p(-22.8,-9.6),.2);k.stack(...p(21.4,-11.6),.4);k.drum(...p(19.6,-12.3));k.drum(...p(20.2,-12.8),true);k.drum(...p(19.4,-13),true,true)
  k.generator(...p(10.2,4.6),PI/2);k.spool(...p(18.9,-1.9),.4);k.crate(...p(12,-1.5),.2,.9)
  k.crate(...p(-12.6,8.8),.4);k.stack(...p(4.4,9.6),-.3);k.woodpile(...p(-1.6,11.8),.3);k.cart(...p(16.7,21.8),2.4);k.crate(...p(-4.8,16.6),.7,.9);k.drum(...p(5.6,17.4));k.stack(...p(24.4,7.2),.3)
  k.log(...p(-40.6,-5.6),.2,3,.22);k.rock(...p(-41.8,2.4),1.1);k.rock(...p(-37.2,3),.9);k.log(...p(-47.6,4.2),-.3,3.2,.24);k.rock(...p(-46.4,-6.6),1.3);k.rock(...p(-52.8,-3.4),1);k.log(...p(-36,-7.6),.1,2.8,.22)
  k.table(...p(12.3,.35),.06)
  merged(g)
  flags=group(root)
  for(const [u,v,y,a] of [[-31.9,-6,2.4,-PI/2],[-8.75,-10.72,2.25,0],[11.4,-1.35,2.1,PI],[4.3,-9.95,2.5,0],[31.4,-9.4,2.3,PI/2]]){
   const o=MangoKit.banner(flags,X0+u,ground(X0+u,Z0+v)+y,Z0+v,a);if(abs(u)>30)tube(flags,splitWood,new V(X0+u,ground(X0+u,Z0+v)-.2,Z0+v),new V(X0+u,ground(X0+u,Z0+v)+3.25,Z0+v),.045)
  }
  machine=MangoKit.press(root,X0+PRESS[0],stairY(X0+PRESS[0],Z0+PRESS[1]),Z0+PRESS[1],PI);wall(machine.root.position.x,machine.root.position.y+1.2,machine.root.position.z,1.9,2.4,1.35,0,'metal')
  for(const [i,[u,v,a]] of [[-8.6,-12.6,PI/2],[-3.5,-14.9,-PI/2],[-8.5,-15.2,PI/2]].entries()){const b=MangoKit.bench(root,X0+u,Z0+v,a,i);benches.push(b);wall(X0+u,b.g.position.y+.45,Z0+v,1.7,.9,.8,a)}
  desk=at(12.3,.35,.795);book=MangoKit.ledger();book.position.copy(desk);book.rotation.y=.1;root.add(book)
  // Carried things.
  for(let i=0;i<8;i++){const b=MangoKit.basket(9,i<5);b.visible=false;root.add(b);baskets.push(b)}
  pack=MangoKit.basket(11,false,.2);pack.visible=false;overlay.add(pack);pack.scale.setScalar(.84);for(const o of pack.children){o.material=o.material.clone();o.material.color.multiplyScalar(.62)}
  officer=K().officerArt();officer.visible=false;root.add(officer);beads=MangoKit.abacus();beads.visible=false;root.add(beads)
  for(const [u,v] of CHARGES){const c=MangoKit.charge(root);c.g.position.copy(at(u,v,.01));c.g.rotation.y=hash(u)*3;charges.push(c)}
  satchel=MangoKit.charge(root);satchel.g.position.set(X0+PRESS[0]-.2,stairY(X0+PRESS[0],Z0+PRESS[1])+.18,Z0+PRESS[1]-.72);satchel.g.rotation.y=PI/2
  plunge=MangoKit.plunger(root,X0+PLUNGER[0],Z0+PLUNGER[1],-PI/2)
  for(let i=0;i<4;i++)trucks.push(MangoKit.truck(root))
  // Barricades the squad drags into the square before dark.
  const put=wallInto(coverOf);cover=group(root);k=RidgeKit.make(cover,put)
  for(const [u,v,a,n,r] of [[.4,-7.2,PI/2,2.2,4],[.6,-3.5,PI/2+.15,2.3,4],[-3.2,-9.4,.1,2.3,4],[4.7,1.8,1.1,2.2,4],[-1.8,6.8,.1,2.4,4],[-8.6,-5.6,PI/2,2,3],[-6.9,4.9,.4,2,4]])bags(cover,put,u,v,a,n,r)
  k.cart(...p(6.4,-7.9),1.3);k.stack(...p(2.6,-8.2),.6);k.crate(...p(7.2,-3.1),.8);k.crate(...p(-5.4,1.5),.3)
  merged(cover,coverBuilt);cover.visible=false
  // After dark: a fire, a map on a crate and something to eat.
  feast=group(root);k=RidgeKit.make(feast,()=>{});k.pit(...p(...FIRE))
  const box=campProps.old_military_crate.clone();box.position.copy(at(-1.3,.7));box.scale.set(1.35,1,1.2);feast.add(box);feast.updateMatrixWorld(true)
  const top=new T.Box3().setFromObject(box).max.y;planMap=canvasTex(1024,720,(p,w,h)=>K().drawMap(p,w,h,2))
  merged(feast,[]);feast.visible=false
  sheet=mesh(root,new T.PlaneGeometry(1.02,.72).rotateX(-PI/2),std(0xffffff,{map:planMap,roughness:.92}),X0-1.3,top+.012,Z0+.7);sheet.receiveShadow=true
  const flames=campFlames(root);flames.position.copy(at(...FIRE,.04));flames.scale.setScalar(1.25);fire=flames
  for(const [u,v,i] of [[2.9,1.1,5],[-.2,-2.7,6],[-2.7,1.9,7]]){const b=baskets[i].clone();b.visible=true;b.position.copy(at(u,v,.01));feast.add(b)}
  // Three lights live here for the whole mission. They are dimmed, never removed.
  fireLamp=new T.PointLight(0xff8a3c,0,17,1.5);fireLamp.position.copy(at(...FIRE,.85));root.add(fireLamp)
  headLamp=new T.SpotLight(0xffe2a8,0,46,.34,.6,1.1);root.add(headLamp,headLamp.target)
  forgeLamp=new T.PointLight(0xffa04a,0,10,1.6);forgeLamp.position.copy(at(14.4,1.9,2));root.add(forgeLamp)
  kids();root.visible=false;seed=before
 }
 let marked=2
 function mark(n){if(marked===n)return;marked=n;const c=planMap.image;K().drawMap(c.getContext('2d'),c.width,c.height,n);planMap.needsUpdate=true}

 // --- the people of the town -----------------------------------------------
 // Ten adults from both villages, and two children who are only on stage while
 // nobody is fighting.
 const NAMES={lina:0,teo:1,mara:2,ivo:3,sel:4,ner:5,kira:6,ari:7,jo:8,nico:9,kid1:10,kid2:11}
 const young=[]
 let folk=new Map(),tellIn=0
 function kids(){
  if(young.length)return
  for(const [i,look] of [6,8].entries()){
   const style=residentWardrobe[look].slice();style[0]=i?'Tomo':'Mina';style[2]=i?0x8a5a3c:0x5d7a86;style[5]=i?'Crop Linen':'Pony Stripe'
   const r=makeResident({name:'Mango Crossing'},look,[[X0,Z0],[X0,Z0]],style,young)
   Object.assign(r,{hermit:true,slot:villagers.length+40+i})
   r.root.scale.setScalar(i?.66:.72);r.bones.Head.node.scale.setScalar(1.17);calm(r)
  }
 }
 function calm(r){
  Object.assign(r,{hp:100,mode:'daily',route:[],panic:0,peek:0,stuck:0,fallen:0,remote:null,injured:0,pace:0,gait:0,pause:0,time:r.id*3.1,cool:0,greeting:0,wave:0,watch:0,lowPose:0,chat:null,react:null,talk:null})
  if(r.downed||r.fall)residentRevive(r)
  r.figure.rotation.set(0,PI,0);r.figure.position.set(0,0,0);r.root.rotation.set(0,0,0)
  fieldRig.attach(r,'villager');resetResidentPlayer(r)
 }
 const body=k=>k<10?villagers[k]:young[k-10]
 const both=()=>[...villagers,...young]
 // Put somebody on stage. `beat` is a loop of points they walk.
 function person(name,u,v,yaw=0,extra={}){
  const k=NAMES[name],r=body(k);if(!r)return
  calm(r);r.root.position.copy(at(u,v));r.root.rotation.y=yaw
  const f={k,r,yaw,low:0,speed:0,job:'daily',beat:null,i:0,wait:0,goal:null,load:null,look:null,...extra};folk.set(k,f);return f
 }
 function send(f,u,v,speed=1.2){f.goal=at(u,v);f.route=null;f.speed=speed}
 function leave(){folk.clear();for(const r of both())r.root.visible=false;for(const b of baskets)b.visible=false}
 function people(dt){
  const guest=Campaign.guest(),eyeAt=Campaign.cinematic?camera.position:player.root.position
  for(const r of both())if(!folk.has(r===villagers[r.id]?r.id:10+young.indexOf(r)))r.root.visible=false
  let used=0
  for(const f of folk.values()){
   const {r}=f,p=r.root.position
   r.root.visible=!f.gone&&p.distanceToSquared(eyeAt)<(Campaign.cinematic?90:62)**2
   if(f.gone)continue
   fieldRig.step(r,dt);r.time+=dt;r.injured=max(0,r.injured-dt)
   let want=0,dir=null
   if(guest&&f.net){
    const [x,z,yaw,pace]=f.net,q=1-Math.exp(-dt*12);p.x=mix(p.x,x,q);p.z=mix(p.z,z,q);p.y=solidY(p.x,p.z);f.yaw=yaw;want=pace
   }else{
    if(f.beat&&!f.goal&&(f.wait-=dt)<0){f.i=(f.i+1)%f.beat.length;f.goal=at(...f.beat[f.i]);f.route=null}
    if(f.goal&&f.low<.5){
     if(!f.route){f.route=f.straight?[f.goal]:TrailNavigation.path(p,f.goal);if(!f.route.length)f.route=[f.goal]}
     while(f.route.length&&away(f.route[0],p)<.3)f.route.shift()
     const n=f.route[0]
     if(n){dir=new V(n.x-p.x,0,n.z-p.z).normalize();want=f.speed||1.15}
     else{f.goal=null;f.route=null;f.wait=f.beat?1.4+2.6*hash(f.k+f.i*3):0;if(f.beat&&f.face)f.yaw=f.face[f.i%f.face.length]}
    }
    if(dir)f.yaw=faceAlong(dir.x,dir.z)
   }
   const err=fieldRig.turn(r,f.look&&!dir?faceAlong(f.look.x-p.x,f.look.z-p.z):f.yaw,dt,6.3,5.9)
   r.pace=fieldRig.pace(r,abs(err)>1.3?0:want,dt)
   if(dir&&!guest){const [x,z]=wallSlide(p.x+dir.x*r.pace*dt,p.y,p.z+dir.z*r.pace*dt,.2,1.5);p.set(x,solidY(x,z),z)}
   r.lowPose=mix(r.lowPose||0,f.low,1-Math.exp(-dt*5));r.mode=f.job==='work'&&want<.1?'inside':'daily'
   r.wave=mix(r.wave,f.wave?1:0,1-Math.exp(-dt*6));r.watch=mix(r.watch,f.look?1:0,1-Math.exp(-dt*4))
   if(r.root.visible)poseResident(r,0,dt)
   if(f.load&&r.root.visible){const b=baskets.find((b,i)=>(i<5)===(f.load==='brass')&&!b.taken);if(b){b.taken=true;used++;b.visible=true;const h=r.bones.Head.node.getWorldPosition(new V());b.position.copy(h).y+=.19*r.root.scale.y*r.size;b.rotation.y=r.root.rotation.y;b.scale.setScalar(f.k>9?.8:1)}}
  }
  for(const b of baskets){if(!b.taken)b.visible=false;b.taken=false}
  if(!guest&&Campaign.current?.room?.host&&(tellIn-=dt)<0){tellIn=.2;Campaign.current.room.send({kind:'mango-folk',list:[...folk.values()].filter(f=>!f.gone).map(f=>[f.k,...[f.r.root.position.x,f.r.root.position.z,f.yaw,f.r.pace].map(v=>Math.round(v*100)/100),f.low,f.job==='work'?1:0,f.load==='brass'?2:f.load?1:0,f.wave?1:0])})}
 }
 function tellFolk(list){
  if(!Array.isArray(list))return
  const here=new Set()
  for(const q of list){
   const [k,x,z,yaw,pace,low,work,load,wave]=q,name=Object.keys(NAMES)[k];if(!name||![x,z,yaw,pace,low].every(Number.isFinite))continue
   here.add(k);let f=folk.get(k);if(!f){f=person(name,x-X0,z-Z0,yaw);if(!f)continue}
   Object.assign(f,{net:[x,z,yaw,pace],low,job:work?'work':'daily',load:[null,'mango','brass'][load],wave:!!wave,gone:false})
  }
  for(const k of [...folk.keys()])if(!here.has(k))folk.delete(k)
 }
 // A bullet near a villager does nothing to them. The first is a warning. More
 // than that and the squad has failed the people it came for.
 let hits=0,hitAt=-9
 function hurt(r,a){
  const s=Campaign.current;if(!s||s.cinema||a!==player&&!a?.partner)return
  if(elapsed-hitAt<1.1)return
  hitAt=elapsed;hits++;r.panic=1
  if(hits<3){toast('Hold your fire   /   Villagers');if(!Campaign.guest())Lines.play(s,'mercy')}
  else if(a===player){fieldHealth.cause='You fired on the villagers.';hits=0;const was=prefs.immortal;prefs.immortal=false;damage(player,999,null,null,null,'fall');prefs.immortal=was}
 }

 // --- soldiers -------------------------------------------------------------
 let slots=[],pathed=0,bossAt=0,alarmed=false,shotsBefore=0
 // Works on a guest too, whose copies of the soldiers carry no orders.
 const hostile=()=>actors.slice(1).filter(a=>a.hp>0&&!a.condition?.yielded&&(Campaign.guest()||a.ridge))
 const foes=()=>slots.map(i=>actors[i]).filter(a=>a.hp>0&&a.ridge&&!a.condition?.yielded)
 function retire(){for(const i of slots){actors[i].ridge=null;actors[i].standoff=0}bossAt=0;StoryEncounter.retire();slots=[]}
 function sweep(){for(const a of foes()){a.hp=0;a.root.visible=a.shadow.visible=false}}
 function station(i,u,v,kind,yaw=0,extra={}){
  const a=actors[i],q=TrailNavigation.safe(X0+u,Z0+v)||at(u,v)
  if(!slots.includes(i))slots.push(i)
  releaseRagdoll(a);a.generation=(a.generation||0)+1
  place(a,q.x,q.z);StoryCast.guard(a,i%6)
  a.root.rotation.y=yaw;a.roving=false;a.target=null;a.standoff=0;a.post=a.root.position.clone()
  a.hp=100*(1+(Campaign.current.scale?.health||0))
  a.ridge={kind,alert:false,yaw,low:0,age:0,hp:a.hp,beatAt:0,...extra}
  a.root.visible=a.shadow.visible=true
  StoryEncounter.adopt('ridge',slots);return a
 }
 const vacant=()=>{for(let i=1;i<actors.length;i++)if(!(actors[i].hp>0&&actors[i].ridge)&&!actors[i].fall)return i;return 0}
 const E_=-PI/2,W_=PI/2,S_=PI,N_=0
 // [u, v, yaw, beat]. A beat is a loop of points he walks before the alarm.
 const watch={
  'm-watch':[[-32.6,-5.2,W_],[-32.4,-.4,W_*1.2],[-27,-7,S_,[[-26.8,-6.5],[-25.4,12]]],[-26,-5,S_,[[-27.6,-5.4],[-26.4,10.6]]]],
  'm-market':[[-16,-5.4,E_,[[-16,-5.4],[-3,-5]]],[8,-6.6,E_,[[6,-6.4],[22,-6]]],[1.4,-1.8,S_],[9.2,-8.2,S_],[-9.6,6.4,N_,[[-9.6,6.4],[-3.8,9.4]]],[-8.4,-8.8,S_],[18,18.4,W_,[[18,18.4],[-4,19.6]]],[25.6,3,W_,[[25.6,2],[25.4,11.6]]]],
  'm-quiet':[[-14,-5.4,E_,[[-13,-5.4],[-2,-5]]],[8,-6.6,E_,[[7,-6.4],[23,-6]]],[1.2,-1.6,W_],[9.4,-8.2,S_],[-9.6,6.4,N_],[-18,18.4,E_,[[-19,18.2],[-3,19.4]]],[6,20,E_,[[5,20],[20,18.2]]],[25.4,4,N_,[[25.6,2],[25.4,11.6]]]],
  'm-hall':[[-8.8,-8.7,S_],[-3.2,-8.6,S_],[-6.2,-12.2,S_],[-7.2,-14,E_],[-4.8,-13.4,W_],[-5.8,-15.6,S_]],
  'm-houses':[[-9.6,18.2,S_],[-10.6,13.6,S_],[-8.2,11.8,W_],[10.4,18.8,S_],[9.4,14.2,S_],[11.8,12.4,E_],[0,19.6,W_,[[-4,19.4],[4,20]]],[2,13,N_]],
  'm-press':[[11.4,-3.9,W_],[18.6,-4.6,E_],[14.2,-.6,N_],[13.2,1.6,N_],[17.2,-1.6,W_],[20.6,-5,W_,[[21,-6],[26.6,3]]],[9.8,3.8,W_]]
 }
 const pressLoud=s=>!machine?.blown&&s&&past(s,'m-market')&&!past(s,'m-walk')&&(s.stageTime+3)%12<6
 function rouse(a,range=13){
  if(!a.ridge.alert){a.ridge.alert=true;a.ridge.wokeAt=elapsed;a.think=0;a.cool=max(a.cool,.7)}
  for(const b of foes())if(b!==a&&!b.ridge.alert&&b.ridge.kind!=='calm'&&away(a.root.position,b.root.position)<range){b.ridge.alert=true;b.ridge.wokeAt=elapsed;b.think=0;b.cool=max(b.cool,.9+hash(actors.indexOf(b))*.6)}
 }
 // Somebody got a shout or a shot out. Everybody hears it.
 function alarm(s){
  if(alarmed||!foes().length)return
  alarmed=true;s.stats.spotted=(s.stats.spotted||0)+1;toast('They know you are here');K().whistle()
  for(const a of foes())rouse(a,0)
  if(s.step.id==='m-quiet'){once(s,'heard');s.flags.extra=6}
 }
 const sees=a=>a.ridge.alert?46:17
 const squad=()=>cast().slice(0,4).filter(a=>a.root.visible&&a.ally)
 function targets(a){
  const r=a.ridge;if(r.kind==='calm'||r.lurk>0)return []
  const hazy=craftLive.size?p=>craftSmoked(eye(a),eye(p)):()=>false,list=StoryEncounter.targets().filter(p=>p.hp>0)
  if(r.alert){
   const bold=hash(actors.indexOf(a)*3.3+(a.generation||0))<[.25,.4,.55,.7][prefs.difficulty]
   const open=bold?list.filter(p=>dist(a,p)<40&&fieldHealth.screen(eye(a),eye(p))<runRules.rivals.dense):[]
   return (open.length?open:[...list,...squad()]).filter(p=>!hazy(p))
  }
  const f=a.root.getWorldDirection(new V()).negate()
  return list.filter(p=>{
   const v=p.root.position.clone().sub(a.root.position),d=v.length();v.normalize()
   const low=p===player?stance<.83||stride.low:(p.lowPose||0)>.4
   return d<(v.dot(f)>.35?(low?6.5:14):(low?1:p===player&&player.vel.length()>5.6?7:p===player&&player.vel.length()>2?3.2:2))
  })
 }
 // Walk a real route round walls. Only one path is worked out per frame.
 function walk(a,goal,speed,dt){
  const r=a.ridge,p=a.root.position
  if((r.plan=(r.plan||0)-dt)<0&&pathed!==now){pathed=now;r.plan=2.4+1.6*hash(actors.indexOf(a)+r.age);r.route=TrailNavigation.path(p,goal)}
  while(r.route?.length&&away(r.route[0],p)<.4)r.route.shift()
  // Nobody stays wedged behind a barrel.
  if((r.check=(r.check??1)-dt)<0){r.check=1.2;if(r.from&&away(p,r.from)<.3&&away(p,goal)>1.6){r.plan=0;r.side=(r.side||1)*-1;r.swerve=r.age+.7}r.from=p.clone()}
  const n=r.route?.[0]
  if(!n){a.vel.multiplyScalar(Math.exp(-dt*9));return null}
  const v=new V(n.x-p.x,0,n.z-p.z).normalize().multiplyScalar(speed*conditionStride(a));if(r.age<(r.swerve||0))v.applyAxisAngle(upAxis,r.side*1.1)
  a.vel.lerp(v,1-Math.exp(-dt*9));return Math.atan2(-v.x,-v.z)
 }
 function hold(a,dt,angle){
  const r=a.ridge,p=a.root.position,s=Campaign.current;r.age+=dt
  if(a.hp<r.hp-.5&&r.kind!=='calm')rouse(a)
  r.hp=a.hp
  if(a.target&&!r.alert)rouse(a)
  if(r.kind==='calm'||!r.alert){
   if(r.stare>elapsed&&r.stareAt){a.vel.multiplyScalar(0);return Math.atan2(p.x-r.stareAt.x,p.z-r.stareAt.z)}
   // Steps: he stops and turns to look.
   const ear=r.kind==='calm'?null:heardSteps(a);if(ear!==null){a.vel.multiplyScalar(0);return ear}
   if(r.beat){
    if(r.rest>0){r.rest-=dt;a.vel.multiplyScalar(Math.exp(-dt*9));return r.look??angle}
    const g=at(...r.beat[r.beatAt%r.beat.length])
    if(away(p,g)<.9){r.beatAt++;r.rest=1.6+2.4*hash(r.age);r.look=a.root.rotation.y+(hash(r.age*3)-.5)*1.6;r.plan=0;return r.look}
    return walk(a,g,1.25,dt)??angle
   }
   if(away(p,a.post)>1.6)return walk(a,a.post,1.3,dt)??angle
   a.vel.multiplyScalar(0);r.turn=(r.turn||0)-dt
   if(r.turn<0){r.turn=3+hash(elapsed+a.post.x)*3.5;r.look=r.yaw+(hash(elapsed*3+a.post.z)-.5)*1.9}
   return r.look??r.yaw
  }
  if(r.lurk>0){r.lurk-=dt;r.low=1;a.vel.set(0,0,0);a.cool=max(a.cool,.8);return angle}
  r.low=mix(r.low,0,1-Math.exp(-dt*4));if(r.boss)a.cool-=dt*.5
  if(a.target){r.plan=0;if(!r.boss&&a.vel.length()<.4&&hash(actors.indexOf(a)+Math.floor(r.age/4))<.4)r.low=mix(r.low,.8,1-Math.exp(-dt*6));return angle}
  // Room guards wait a while by their post. Everybody else comes looking.
  const t=StoryEncounter.targets().filter(t=>t.hp>0).sort((x,y)=>dist(a,x)-dist(a,y))[0]
  if(r.kind==='watch'&&r.age<26&&away(p,a.post)<9&&!(t&&dist(a,t)<9)){a.vel.multiplyScalar(Math.exp(-dt*7));return t?Math.atan2(p.x-t.root.position.x,p.z-t.root.position.z):angle}
  return t?walk(a,t.root.position,r.kind==='wave'?3:2.5,dt)??angle:angle
 }
 // The first of these spots that no player can see. Nobody pops into view.
 function unseen(spots,k=0,near=15){
  const men=StoryEncounter.targets().filter(p=>p.hp>0)
  for(let i=0;i<spots.length*3;i++){
   const [u,v]=spots[(i+k)%spots.length],j=i<spots.length?.9:2.6,q=TrailNavigation.safe(X0+u+(hash(k*3.1+i)-.5)*2*j,Z0+v+(hash(k*7.7+i)-.5)*2*j)
   if(!q||foes().some(a=>away(a.root.position,q)<1))continue
   if(men.every(p=>{const d=away(q,p.root.position);if(d<near)return false;if(d>44)return true;const e=eye(p),t=q.clone();t.y+=1.3;const l=e.distanceTo(t);return obstacle(e,t.sub(e).normalize(),l)<l-.6}))return q
  }
  return null
 }
 function wave(spots,extra={},near=15){
  const i=vacant();if(!i)return null
  const q=unseen(spots,(clockN++),near);if(!q)return null
  const a=station(i,U(q),W(q),'wave',Math.atan2(q.x-X0,q.z-Z0),{alert:true,low:1,lurk:.3+.7*hash(clockN*2.3),...extra})
  a.standoff=extra.boss?10:9+6*hash(clockN);a.cool=1+hash(clockN);return a
 }
 let clockN=0

 // --- the convoy -----------------------------------------------------------
 let track=null,rideSound=0
 const STOPS=[10.2,18.8]
 function convoy(){
  if(track)return track
  const pts=[[40,50],[44,34],[46,19],[45.2,7],[42,-1.2],[36,-4.6],[28,-6.7],[19,-6.2],[10,-6.6],[4,-6.2]].map(([u,v])=>new V(X0+u,0,Z0+v))
  const curve=new T.CatmullRomCurve3(pts,false,'centripetal'),len=curve.getLength()
  const find=(u,v)=>{let best=0,d=1e9;for(let i=0;i<=400;i++){const q=curve.getPointAt(i/400),e=hypot(q.x-X0-u,q.z-Z0-v);if(e<d){d=e;best=i/400*len}}return best}
  return track={curve,len,s:[find(10.4,-6.6),find(18.6,-6.2),find(34.4,-5.1),find(42.4,-.6)],late:[find(26.6,-6.8),find(35,-5)]}
 }
 function seat(t,s){
  const {curve,len}=convoy(),k=clamp(s/len),q=curve.getPointAt(k),d=curve.getTangentAt(k),y=ground(q.x,q.z),f=ground(q.x+d.x*1.8,q.z+d.z*1.8),b=ground(q.x-d.x*1.8,q.z-d.z*1.8)
  t.root.position.set(q.x,(y+f+b)/3+.02,q.z);t.root.rotation.set(-Math.atan2(f-b,3.6),Math.atan2(d.x,d.z),0,'YXZ')
  for(const w of t.wheels)w.rotation.x+=(s-t.s)/.44
  t.s=s
 }
 function block(t,on){
  if(on===!!t.wall)return
  if(on){const p=t.root.position;t.wall=TheatreWorld.temporary(p.x,p.y+1.15,p.z,2.1,2.3,5.5,t.root.rotation.y,'metal')}else{TheatreWorld.remove(t.wall);t.wall=null}
  TrailNavigation.reset()
 }
 // Every enemy flag in the village, the old ones on the workshops too.
 function hang(on){flags.visible=on;scene.getObjectByName('Pacific Theatre')?.traverse(o=>{if(o.isMesh&&o.material.name==='Occupation flag')o.visible=on})}
 const embers=low=>TownKit.mat('coal').emissive.setHex(low?0x3a0d02:0xff4a0c)
 function park(){for(const t of trucks){block(t,false);t.burn(false);t.root.visible=false;t.s=0;t.light(1)}headLamp.intensity=0}
 function drive(dt,s){
  // The host moves them. Guests follow the distances in the shared flags.
  const list=s.flags.convoy;if(!Array.isArray(list))return
  let loudest=0
  for(const [i,t] of trucks.entries()){
   const want=list[i];if(!(want>0)){t.root.visible=false;continue}
   t.root.visible=true;const was=t.s;seat(t,Campaign.guest()&&t.s?mix(t.s,want,1-Math.exp(-dt*8)):want)
   const moving=t.s-was>.004,burnt=!!((s.flags.burnt||0)&(1<<i));t.burn(burnt)
   const p=player.root.position,l=p.clone().sub(t.root.position).applyAxisAngle(upAxis,-t.root.rotation.y)
   if(moving&&player.hp>0&&!Campaign.cinematic&&abs(l.x)<1.25&&abs(l.z)<3){if(!(t.hitAt>elapsed-1)){t.hitAt=elapsed;damage(player,45,null,null,null,'fall')}player.root.position.addScaledVector(new V(Math.sign(l.x)||1,0,0).applyAxisAngle(upAxis,t.root.rotation.y),.4)}
   block(t,!moving&&!Campaign.cinematic);if(!burnt)loudest=max(loudest,(moving?1:.35)/(1+.05*t.root.position.distanceTo(camera.position)))
  }
  const lead=trucks.find(t=>t.root.visible&&!t.burnt);headLamp.intensity=lead?230:0
  if(lead){const y=lead.root.rotation.y;headLamp.position.copy(lead.root.position).add(new V(2.6*sin(y),1.2,2.6*cos(y)));headLamp.target.position.copy(headLamp.position).add(new V(12*sin(y),-1.4,12*cos(y)));headLamp.target.updateMatrixWorld()}
  if(loudest>.02&&(rideSound-=dt)<0){rideSound=.17;noise(92+20*hash(now),.5*loudest,.24);tone(46+6*hash(now*3),40,.18*loudest,.2,0,0,'sawtooth')}
 }
 // One explosion, on every screen. Each game hurts its own player.
 function boom(p){
  lightBloom(p.clone());particles(p,false,18);const d=p.distanceTo(player.root.position);shake=max(shake,.07/(1+.06*d))
  if(player.hp>0&&d<6.5&&!Campaign.cinematic)damage(player,Math.ceil(90*(1-smooth((d-1.5)/5))),null,null,null,'blast',p.clone())
  if(!Campaign.guest())for(const a of foes())if(a.root.position.distanceTo(p)<6.5)damage(a,220,player,null,null,'blast',p.clone())
 }
 function cue(fx,p,extra={}){
  const s=Campaign.current,m={kind:'mango-fx',fx,p:p?[p.x,p.y,p.z].map(v=>Math.round(v*100)/100):null,...extra}
  play(m);if(s?.room?.host)s.room.send(m)
 }
 function play(m){if(m.fx==='boom'){if(m.p?.every(Number.isFinite))boom(new V(...m.p))}else if(m.fx==='caught')caught();else K().play(m)}

 // --- companions -----------------------------------------------------------
 const roles=[['jackson',0],['sergeant',0],['player',1],['elias',0],['guard',60]]
 const cast=()=>roles.map(([r,i])=>StoryCast.actor(r,i))
 const mate=k=>StoryCast.actor(...roles[k])
 const solo=s=>!s.members.length||s.members.length<2
 const party=s=>quietTime(s)&&!s.cinema?[]:[0,1,...(solo(s)?[2]:[]),3]
 let mates=new Map()
 function bring(s,k,p,yaw=0){
  const a=mate(k);Escort.reset(a);StoryCast.deploy(a,p,yaw);a.ally=true;a.lowPose=0;a.target=null;a.prop.visible=false
  mates.set(k,{cool:1+hash(k),scan:0});return a
 }
 const behind=(k,far=1)=>{const [x,z]=[[-1.5,2.2],[1.6,2.6],[-.4,3.8],[2.6,4.2]][k],p=player.root.position;return new V(p.x+(x*cos(yaw)+z*sin(yaw))*far,p.y,p.z+(z*cos(yaw)-x*sin(yaw))*far)}
 function muster(s){
  const list=party(s)
  for(const k of [0,1,2,3])if(!list.includes(k)){const a=mate(k);a.root.visible=a.shadow.visible=false;mates.delete(k)}
  for(const k of list){
   const a=mate(k);if(a.root.visible&&mates.has(k)&&away(a.root.position,player.root.position)<26)continue
   const q=behind(k),p=TrailNavigation.safe(q.x,q.z)||player.root.position;bring(s,k,p,yaw)
  }
 }
 const SEATS=[[-1.1,-2.6,2.7],[3.2,-2.2,-2.2],[3.4,.4,-1.3],[-1,1.9,.6]]
 function goalFor(s,k){
  const id=s.step.id
  if(id==='m-square'||id==='m-wire'&&(s.flags.wired||0)===7)return at(...posts[k])
  if(id==='m-night')return at(SEATS[k][0],SEATS[k][1])
  if(id==='m-watch'&&!foes().some(a=>a.ridge.alert))return behind(k,1.5)
  return behind(k)
 }
 function shields(a,point){
  if(!active||!a.ally)return false
  CharacterCore.impact(a,'torso',8);a.reaction=max(a.reaction||0,.14);a.flinch=rnd()<.5?-1:1
  if(point&&a.root.position.distanceTo(camera.position)<24)particles(point,false,2)
  return true
 }
 function companions(s,dt){
  const enemies=foes().filter(a=>a.ridge.alert&&!(a.ridge.lurk>0)),list=party(s),all=list.map(mate),id=s.step.id,dug=id==='m-square'
  for(const k of list){
   const a=mate(k),m=mates.get(k);if(!m||!a.root.visible)continue
   m.cool-=dt;m.scan-=dt;a.reaction=max(0,(a.reaction||0)-dt)
   if(m.scan<0||a.target?.hp<=0){
    m.scan=.35+rnd()*.2;a.target=null;const from=eye(a)
    for(const b of enemies.filter(b=>dist(a,b)<38).sort((p,q)=>dist(a,p)-dist(a,q)).slice(0,5))if(fieldHealth.screen(from,eye(b))<runRules.rivals.dense){a.target=b;break}
   }
   const foe=a.target,goal=goalFor(s,k),far=away(a.root.position,goal),sneaking=['m-watch','m-quiet'].includes(id)&&!enemies.length
   a.lowPose=mix(a.lowPose||0,dug&&far<1.2&&(!foe||m.cool>.5)||id==='m-night'&&far<1?.95:sneaking?.7:0,1-Math.exp(-dt*6))
   a.prop.visible=!!foe||dug||!['m-night','m-wire'].includes(id)
   Escort.follow(a,goal,dt,{speed:min(5.2,(sneaking?1.7:2.3)+far*.35),radius:.5,focus:foe?.root.position||(far<1?id==='m-night'?at(...FIRE):dug?at(posts[k][0]*4,posts[k][1]*4):null:null),separate:all,hold:!!foe&&!dug&&far<13})
   if(far>38){const q=TrailNavigation.safe(goal.x,goal.z);if(q){StoryCast.deploy(a,q,0);Escort.reset(a)}}
   if(!foe||m.cool>0||a.lowPose>.5)continue
   const start=eye(a),aim=eye(foe);aim.y-=.22
   if(a.root.getWorldDirection(new V()).dot(aim.clone().sub(start).normalize())>-.7)continue
   m.cool=k===3?.7+rnd()*.4:1+rnd()*.8;a.flare=.09
   const tip=a.prop.localToWorld(new V(0,.01,-.59));fxShot(true,0,.6/(1+dist(player,a)*.08))
   if(rnd()<(k===3?.4:.24)*(dug?.62:1)*(foe.ridge?.boss?.5:1))damage(foe,k===3?46:22+rnd()*10,a,aim,null)
   else aim.add(new V(rand(-1.1,1.1),rand(-.5,.6),rand(-1.1,1.1)))
   trace(tip,aim)
  }
 }

 // --- Captain Arai, the Bookkeeper -----------------------------------------
 const COUNT=[[-9.4,-4],[-2,-2.6],[4.8,-3.8],[9.6,-4.4],[2.2,5.4],[-6.4,4.2]]
 let round_=0,pauseA=0
 function bookkeeper(s,dt){
  const a=mate(4);if(Campaign.guest())return
  if(!a.root.visible){StoryCast.deploy(a,at(...COUNT[0]),E_);a.prop.visible=false;a.ally=false;round_=1;pauseA=2}
  const g=at(...COUNT[round_%COUNT.length]);pauseA-=dt
  if(Escort.follow(a,g,dt,{speed:pauseA>0?0:1.05,radius:.7,focus:pauseA>0?at(...COUNT[(round_+2)%COUNT.length]):null})&&pauseA<0){round_++;pauseA=3.4}
 }
 const hideArai=()=>{const a=mate(4);a.root.visible=a.shadow.visible=false}
 function dressArai(s){
  const boss=s.flags.boss&&actors[s.flags.boss],a=boss?.hp>0?boss:mate(4)
  K().wearOfficer(a.root.visible?a:null,0,officer)
  beads.visible=a.root.visible&&a===mate(4)
  if(beads.visible){const h=a.joints.find(j=>j[3]===-1)[2].getWorldPosition(new V());beads.position.copy(h).add(new V(-.03,.02,-.1).applyAxisAngle(upAxis,a.root.rotation.y));beads.rotation.set(-.5,a.root.rotation.y,0,'YXZ')}
 }

 // --- walking in unarmed ---------------------------------------------------
 let heat=0,still=0,basketK=0
 const TALK=[['sel',-13.8,-3.2],['teo',5.3,3.4],['ivo',14.7,-2.3]],LINES=['sel','teo','ivo']
 // Everybody has their own suspicion. It is never shared.
 function suspicion(s,dt){
  const p=player.root.position,v=player.vel.length();let rise=0
  still=v<.4?still+dt:0
  for(const a of [...hostile(),mate(4)]){
   if(!a.root.visible)continue
   const d=dist(a,player);if(d>10)continue
   const to=p.clone().sub(a.root.position).setY(0).normalize(),front=to.dot(a.root.getWorldDirection(new V()).negate())>.1
   let r=0
   if(v>5.6||jump>0)r+=.5;if((stance<.83||stride.low)&&front)r+=.42
   if(d<1.9)r+=.4;else if(d<2.8&&front)r+=.22
   if(still>5&&d<5&&front&&!Lines.busy(s))r+=.13
   r*=front?1:.45
   if(r>.1&&a.ridge&&!Campaign.guest()){a.ridge.stare=elapsed+1.2;a.ridge.stareAt=p.clone()}
   rise=max(rise,r)
  }
  if(U(p)>-9.4&&U(p)<-2.4&&W(p)<-10.9&&W(p)>-17)rise=max(rise,.34)
  heat=clamp(heat+(rise?rise*[.8,1,1.12,1.25][prefs.difficulty]:-.13)*dt)
  if(heat>.5&&rise)once(s,'look')
  s.progress=heat
  if(heat>=1)caught()
 }
 function caught(){
  const s=Campaign.current;heat=0;still=0
  if(Campaign.guest())s.room.send({kind:'mango-caught'});else{s.stats.spotted=(s.stats.spotted||0)+1;said.delete('caught');once(s,'caught')}
  $('blackout').animate([{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:1700})
  jump=up=0;player.vel.set(0,0,0);const q=TrailNavigation.safe(X0-24.5,Z0-16.8);place(player,q.x,q.z);yaw=-2.4;pitch=0
  toast('They noticed you   /   Walk, keep your distance')
 }
 const WALKING=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ControlLeft','KeyC','KeyZ','Space','KeyE','KeyM','KeyH','KeyV','Escape','Tab','KeyP'])
 const stop=a=>active&&quietTime(Campaign.current)&&!WALKING.has(a)
 // Both hands carry the basket. It rides low, so the view stays open.
 function hands(){
  const s=Campaign.current,on=active&&quietTime(s)&&!s.cinema&&unarmed&&!collapse;if(!pack)return false
  pack.visible=on;if(!on)return false
  stowHands(1);const v=min(1,player.vel.length()*.3),y=-.325+.011*sin(now*13)*v+.003*sin(now*2.2)-.05*max(0,-pitch),x=.008*sin(now*6.5)*v
  pack.position.set(x,y,-.6);pack.rotation.set(.16,.3,0)
  for(const {side,palm,arm} of braceHands){
   palm.position.set(x+side*.186,y+.085,-.57);palm.rotation.set(-1.15,side*.5,side*.9,'YXZ')
   const w=palm.children[0].morphTargetInfluences;w[0]=.25;w[1]=0;w[2]=.45;palm.visible=arm.visible=true
   tether(arm,palm.position,new V(side*.42,-.62,-.08))
  }
  return true
 }

 // --- chapters -------------------------------------------------------------
 let fresh=0,grown=0,talk=0,said=new Set(),done=0,shoutIn=0,fuse=0,fails=0
 let fight=null,bombIn=9
 function once(s,key){if(said.has(key)||Campaign.guest())return false;said.add(key);Lines.play(s,key);return true}
 function barricades(on){
  if(cover.visible===on)return
  cover.visible=on
  if(on){coverWalls=coverOf.map(d=>TheatreWorld.temporary(...d));structures.push(...coverBuilt)}
  else{for(const w of coverWalls)TheatreWorld.remove(w);coverWalls=[];for(const m of coverBuilt){const i=structures.indexOf(m);if(i>=0)structures.splice(i,1)}}
  TrailNavigation.reset()
 }
 // The press lies over on its side once the charge has gone off.
 function wreck(on){
  if(machine.blown===on)return
  machine.blown=on;machine.lamp.visible=!on
  machine.root.rotation.set(on?-.16:0,PI,on?.2:0);machine.wheel.position.set(on?-1.5:-1.05,on?.62:2.28,on?.7:-.12);machine.wheel.rotation.set(0,on?.5:0,on?1.15:0);machine.ram.position.y=on?1.32:1.95;machine.ram.rotation.z=on?.35:0
  for(const g of [machine.body,machine.wheel,machine.ram])for(const o of g.children){o.userData.own??=o.material;o.material=on?MangoKit.mats().char:o.userData.own}
 }
 // Who is where in each chapter. Mara keeps the shop through all of it.
 const store=(x,z)=>[-20.9-x*.995-z*.0998,1.2+x*.0998-z*.995]
 const WALKERS=['lina','teo','sel','kira','ari','jo','ner','nico']
 function staging(id){
  leave()
  const mara=()=>person('mara',...store(.3,.3),PI*.5)
  if(id==='m-watch'||id==='m-market'||id==='m-shop'){
   person('lina',-6,-8.6,S_,{beat:[[-5.4,-8.8],[-3,-4.6],[12,-3],[-3,-4.4]],load:'brass'})
   person('kira',9,-4,0,{beat:[[13,-2.6],[-1,-4],[-6.6,-8.6],[0,-4.6]],load:'brass'})
   person('ari',-8,3.6,0,{beat:[[-7,2.6],[6.8,4.6],[1,7.2]],load:'mango'})
   person('jo',14,18,0,{beat:[[18,18.6],[-6,19.2]],load:'mango'})
   person('nico',-7.4,-12.7,W_,{job:'work'});person('ner',-4.9,-14.8,E_,{job:'work'});mara()
   for(const [n,u,v] of TALK)person(n,u,v,n==='teo'?-1.9:0,n==='ivo'?{job:'work'}:{})
  }else if(['m-quiet','m-hall','m-houses','m-press'].includes(id)){
   const low={low:.9};mara()
   person('sel',-14.6,1.4,0,low);person('teo',...store(-1.9,1.2),0,low);person('ivo',12.2,1.9,1.2,{job:'work'})
   person('lina',-7.5,-12.6,W_,id==='m-quiet'?{job:'work'}:low);person('nico',-4.6,-14.9,E_,id==='m-quiet'?{job:'work'}:low)
   person('kira',-11.4,11.6,2.2,low);person('ari',-7.7,14.6,1,low);person('jo',8.8,12,2.4,low);person('ner',12.4,14.8,.8,low)
  }else if(id==='m-walk'){
   mara();person('ivo',15,-2,0,{})
   for(const [i,n] of WALKERS.entries())person(n,-15-(i>>1)*1.5,-4.9-(i%2)*1.2,W_,{walk:i})
  }else mara()
 }
 // The lane, as a line the eight walk along.
 const LANE=[[-13,-5.3],[-20,-5.4],[-27,-3.4],[-34,-2.6],[-44,-1.6],[-51,.2],[-56,7.5]]
 function laneAt(d){for(let i=1;i<LANE.length;i++){const [a,b]=LANE[i-1],[c,e]=LANE[i],l=hypot(c-a,e-b);if(d<=l||i===LANE.length-1){const k=d/l;return [mix(a,c,min(k,1)),mix(b,e,min(k,1))]}d-=l}}
 const HOMES=[['cedar',-9.5,13,['kira','ari']],['moon',10.5,13.6,['jo','ner']]]
 const ROADSIDE=[[-37,-15],[-43,-14],[-49,-13],[-39,12],[-45,14],[-55,-9],[-58,14],[-34,15]]
 const NORTH=[[-15,-29],[-2,-28],[9,-27],[22,-24],[-27,-28],[15,-29]],SOUTH=[[-13,32],[-2,32],[7,32],[24,21],[-27,16],[17,30]]
 function fillIn(list,extra){
  if(foes().length>=[9,11,12,14][prefs.difficulty])return false
  const a=wave(list,extra,++fails>40?9:15);if(a){fails=0;return a}
  return false
 }
 function deploy(id){
  retire();alarmed=false
  const key=id==='m-shop'?'m-market':id
  for(const [i,[u,v,yaw,beat]] of (watch[key]||[]).entries()){const a=station(i+1,u,v,key==='m-market'?'calm':'watch',yaw,{beat:beat||null});if(beat)a.ridge.rest=2*hash(i)}
 }
 function setup(){
  if(!active)return
  build();root.visible=true
  for(const d of solidsOf)TheatreWorld.temporary(...d)
  structures.push(...built);cover.visible=true;barricades(false)
  mates.clear();said.clear();park();wreck(false);hang(true);feast.visible=false;marked=0;mark(1);hits=0;heat=0;fight=null
  for(let i=0;i<8;i++)StoryCast.actor('guard',40+i)
  for(let i=0;i<8;i++){const a=StoryCast.actor('guard',40+i);a.root.visible=a.shadow.visible=false}
  hideArai();K().quiet();TrailNavigation.reset();renderer.shadowMap.needsUpdate=true
 }
 function enter(s,st,restored){
  if(!active)return
  embers(false)
  const id=st.id,host=!Campaign.guest()
  if(restored){retire();mates.clear();said.clear()}
  done=talk=0;fuse=0;fails=0;heat=0;still=0;shoutIn=0;clockN=s.index*17;shotsBefore=s.stats.shots;alarmed=false;hits=0
  wantSky=hours[id];if(restored)sky=wantSky
  wreck(past(s,'m-walk'));barricades(past(s,'m-wire'));feast.visible=id==='m-night';sheet.visible=feast.visible;hang(id!=='m-night');book.visible=past(s,'m-press')&&!past(s,'m-wire')
  for(const [i,c] of charges.entries())c.g.visible=past(s,'m-square')&&id==='m-square'&&!s.flags.burnt
  plunge.g.visible=past(s,'m-wire')&&id!=='m-night'
  if(id!=='m-square'){if(id!=='m-night')park();fight=null}
  for(let i=0;i<8;i++)openForest()
  TrailNavigation.reset()
  if(quietTime(s))equip(0);else if(unarmed)equip(2)
  if(!['m-market','m-shop'].includes(id))hideArai()
  if(host){
   if(!(id==='m-shop'&&!restored)){deploy(id);staging(id)}
   muster(s)
   s.flags.line=''
   if(id==='m-market')s.flags.talked=0
   if(id==='m-quiet')s.flags.extra=0
   if(id==='m-houses')s.flags.freed=0
   if(id==='m-press')s.flags.fuse=0
   if(id==='m-walk'){s.flags.saved=0;s.flags.gone=0;fight={d:0,sent:0,next:0}}
   if(id==='m-wire')s.flags.wired=0
   if(id==='m-square'){Object.assign(s.flags,{convoy:START_AT.slice(),burnt:0,ripe:0,plunged:0,late:0,boss:0});fight={off:[0,0,0,0],next:0,wave:-1,left:0,sent:0,rest:0,ripe:0,killed:0};bombIn=16}
   if(id==='m-night'){s.flags.convoy=null;park()}
   const line={'m-watch':'sneak','m-market':'market','m-quiet':'quiet','m-hall':'hall','m-houses':'houses','m-press':'press','m-walk':'walk','m-wire':'wire','m-square':'square','m-night':'after'}[id]
   if(line){said.delete(line);talk=id==='m-watch'?1.6:.9;s.flags.line=line}
  }
  if(!st.action||['m-watch','m-press'].includes(id))s.blocked=true
  if(id==='m-shop'||id==='m-night')s.blocked=false
  if(id==='m-watch'&&!restored&&s.index===0)s.blocked=false
  aimPoint(s,true)
 }
 const START_AT=[62,53,44,35]
 // Where the marker goes. Worked out from shared flags, so everybody agrees.
 let shown=null
 function pointFor(s){
  const id=s.step.id,p=player.root.position,close=list=>list.reduce((a,b)=>!a||hypot(U(p)-b[0],W(p)-b[1])<hypot(U(p)-a[0],W(p)-a[1])?b:a,null)
  const last=()=>{const f=hostile();return f.length&&f.length<5?close(f.map(a=>[U(a.root.position),W(a.root.position)])):null}
  if(id==='m-market')return close(TALK.filter((_,i)=>!((s.flags.talked||0)&1<<i)).map(([,u,v])=>[u,v]))
  if(id==='m-houses')return close(HOMES.filter((_,i)=>!((s.flags.freed||0)&1<<i)).map(([,u,v])=>[u,v]))||last()
  if(id==='m-wire')return close(CHARGES.filter((_,i)=>!((s.flags.wired||0)&1<<i)))||PLUNGER
  if(id==='m-square')return s.flags.ripe&&!s.flags.plunged&&!s.flags.late?PLUNGER:last()
  if(id==='m-quiet'||id==='m-hall')return last()
  return null
 }
 function aimPoint(s,first){
  const q=pointFor(s)||[s.step.x-X0,s.step.z-Z0]
  if(!first&&shown&&hypot(q[0]-shown[0],q[1]-shown[1])<(pointFor(s)?2.2:.3))return
  shown=q;s.point=s.step.action?TrailNavigation.safe(X0+q[0],Z0+q[1])||at(...q):at(...q);ObjectiveSite.show({...s.step,x:s.point.x,z:s.point.z})
 }
 // Everything the use key can do here. A guest asks the host to do it.
 function reachable(s){
  const id=s.step?.id,p=player.root.position,d=(u,v)=>hypot(U(p)-u,W(p)-v),guards=hostile()
  if(id==='m-market')for(const [i,[n,u,v]] of TALK.entries())if(!((s.flags.talked||0)&1<<i)&&d(u,v)<2.3)return {what:'talk',i,hint:'Talk to '+n[0].toUpperCase()+n.slice(1)}
  if(id==='m-houses')for(const [i,[,u,v]] of HOMES.entries())if(!((s.flags.freed||0)&1<<i)&&d(u,v)<3.5&&!guards.some(a=>hypot(U(a.root.position)-u,W(a.root.position)-v)<4))return {what:'free',i,hint:'Cut them loose'}
  if(id==='m-wire'){
   for(const [i,[u,v]] of CHARGES.entries())if(!((s.flags.wired||0)&1<<i)&&d(u,v)<2.3)return {what:'wire',i,hint:'Set the charge'}
  }
  if(id==='m-square'&&s.flags.ripe&&!s.flags.plunged&&!s.flags.late&&d(...PLUNGER)<2.6)return {what:'plunge',i:0,hint:'Push the plunger'}
  return null
 }
 function use(){
  const s=Campaign.current;if(!active||!s||s.cinema||s.done||collapse)return false
  const r=reachable(s);if(!r)return quietTime(s)
  if(Campaign.guest())s.room.send({kind:'mango-use',id:s.step.id,what:r.what,i:r.i});else act(s,r.what,r.i)
  return true
 }
 function act(s,what,i){
  const id=s.step.id
  if(what==='talk'&&id==='m-market'&&i<3&&!Lines.busy(s)){s.flags.talked|=1<<i;const f=folk.get(NAMES[TALK[i][0]]);if(f){f.look=player.root.position;f.lookFor=6}said.delete(LINES[i]);once(s,LINES[i])}
  if(what==='free'&&id==='m-houses'&&i<2&&!foes().some(a=>hypot(U(a.root.position)-HOMES[i][1],W(a.root.position)-HOMES[i][2])<4)){s.flags.freed|=1<<i;for(const n of HOMES[i][3]){const f=folk.get(NAMES[n]);if(f){f.low=0;f.wave=true;f.look=player.root.position;f.lookFor=5}}noise(900,.3,.12);once(s,'thanks')}
  if(what==='wire'&&id==='m-wire'&&i<3){s.flags.wired|=1<<i;noise(700,.3,.1);tone(500,900,.05,.1)}
  if(what==='plunge'&&id==='m-square'&&s.flags.ripe&&!s.flags.plunged&&!s.flags.late){
   s.flags.plunged=1;tone(140,70,.4,.12);for(const [n,[u,v]] of CHARGES.entries())K().later(.18+n*.26,()=>cue('boom',at(u,v,.5)))
   K().later(.5,()=>{const q=Campaign.current;if(q===s&&s.step.id==='m-square'){s.flags.burnt=12;once(s,'door')}})
  }
 }
 // Things every player sees, worked out from the shared state.
 function effects(s,dt){
  K().stepFx(dt)
  const loud=pressLoud(s)&&!s.cinema,p=machine.root.position,d=p.distanceTo(camera.position),id=s.step?.id
  if(!machine.blown){
   const t=(s.stageTime+3)%12
   if(loud){machine.wheel.rotation.x-=dt*6.2;const k=(t*1.9)%1;machine.ram.position.y=1.95-.55*(k<.22?smooth(k/.22):1-smooth((k-.22)/.5));if(k<machine.last){noise(150,.75/(1+d*.05),.16);tone(84,42,.42/(1+d*.05),.2);noise(1900,.16/(1+d*.08),.05,.02)}machine.last=k}
   else machine.ram.position.y=mix(machine.ram.position.y,1.95,1-Math.exp(-dt*5))
  }
  const night=smooth((.2-sin(sky*TAU))/.25)*(sky>.3?1:.55),flick=.84+.1*sin(now*11.3)+.08*sin(now*17.1+1)
  forgeLamp.intensity=machine.blown?0:14*flick;for(const b of benches)b.flame.material.opacity=.7*flick
  for(const h of halos)h.material.opacity=(.12+.6*night)*(.92+.08*sin(now*9+h.id))
  fire.visible=feast.visible;fireLamp.intensity=feast.visible?(27*night+7)*flick:s.flags.fuse&&id==='m-press'?6*flick:0
  const wired=s.flags.wired||0
  for(const [i,c] of charges.entries()){if(id==='m-wire'||s.cinema==='mango-trucks')c.g.visible=!!(wired&1<<i);if(id==='m-square')c.g.visible=!s.flags.burnt;c.light.material.opacity=sin(now*4+i)>.4?.9:.08}
  satchel.g.visible=id==='m-press'&&!!s.flags.fuse&&!machine.blown;satchel.light.material.opacity=sin(now*16)>0?.95:.1
  plunge.rod.position.y=mix(plunge.rod.position.y,s.flags.plunged?.2:.36,1-Math.exp(-dt*24))
  if(id==='m-square'||s.cinema==='mango-trucks')drive(dt,s)
  dressArai(s)
 }
 function clearOf(s,line,wait=2.2,dt=0){
  // The step is won. Give the line a moment before the next chapter.
  if(line)once(s,line);done+=dt
  if(done>wait&&!Lines.busy(s)){s.blocked=false;return true}
  return false
 }
 function hint(s){
  const r=reachable(s),id=s.step.id,key=keyName('KeyE')
  if(r)return '['+key+'] '+r.hint
  if(id==='m-watch')return s.blocked?'':s.stageTime<16?'Stay low and keep behind them':''
  if(id==='m-market')return heat>.35?'Too close. Walk away':s.stageTime<14?'Walk like you belong here. No running':''
  if(id==='m-quiet')return pressLoud(s)?'The press is loud. Shoot now':'Quiet. Wait for the press, or use the knife'
  if(id==='m-walk')return 'Stay with them. They stop when soldiers are close'
  if(id==='m-square'&&s.flags.ripe&&!s.flags.plunged&&!s.flags.late)return 'Get to the plunger'
  return ''
 }
 function tick(s,dt){
  if(!active||!root)return
  sky=mix(sky,wantSky,1-Math.exp(-dt*(s.cinema?.3:.09)))
  if(s.step||s.cinema)effects(s,dt)
  if(s.cinema){if(scenes[s.cinema])film(s,dt);return}
  if(s.done||!s.step||!dt)return
  if((fresh-=dt)<0){fresh=.6;let k=0;for(const id of regions.keys())for(let i=0;i<id.length;i++)k=(k*31+id.charCodeAt(i))|0;if(k!==grown){grown=k;TrailNavigation.reset()}}
  const id=s.step.id,p=player.root.position,guest=Campaign.guest()
  if(quietTime(s)&&!collapse){if(!unarmed)equip(0);suspicion(s,dt)}
  aimPoint(s);if(!s.step.action||s.blocked)s.hint=hint(s);else s.hint=id==='m-watch'&&Campaign.marker()&&hypot(p.x-s.point.x,p.z-s.point.z)>s.step.radius?hint(s):''
  for(const f of folk.values())if(f.lookFor>0&&(f.lookFor-=dt)<=0){f.look=null;f.wave=false}
  if(guest)return
  if(s.flags.line&&(talk-=dt)<0&&!Lines.busy(s)){once(s,s.flags.line);s.flags.line=''}
  companions(s,dt)
  const left=foes(),near=()=>StoryEncounter.targets().filter(a=>a.hp>0)
  // Gunfire carries, unless the press is running or the gun is silenced.
  if(s.stats.shots!==shotsBefore){
   shotsBefore=s.stats.shots
   if(!alarmed&&['m-watch','m-quiet','m-hall','m-houses','m-press'].includes(id)&&left.length){
    if(Gunsmith.quiet()){for(const a of left)if(dist(a,player)<7)rouse(a,0)}
    else if(id==='m-quiet'&&pressLoud(s)){for(const a of left)if(dist(a,player)<6)rouse(a,0)}
    else if(id==='m-watch'||id==='m-quiet')alarm(s)
    else for(const a of left)if(dist(a,player)<(id==='m-hall'?13:16))rouse(a,0)
   }
  }
  if(['m-watch','m-quiet'].includes(id)&&!alarmed&&left.some(a=>a.ridge.alert)){if((shoutIn+=dt)>1.5)alarm(s)}else shoutIn=0
  // Anybody lost in the trees tries again from somewhere else.
  for(const a of left)if(a.ridge.alert&&!a.target&&a.ridge.age>55&&near().every(t=>dist(a,t)>24)){const q=unseen(W(a.root.position)<0?NORTH:SOUTH,clockN++,12);if(q){place(a,q.x,q.z);StoryCast.guard(a,actors.indexOf(a)%6);a.root.visible=a.shadow.visible=true}a.ridge.age=20}
  if(id==='m-watch'){s.blocked=left.some(a=>a.ridge.alert);s.counter=s.blocked?'Soldiers left   '+left.length:'';s.objective=s.blocked?'Deal with the patrol':''}
  if(id==='m-market'){
   bookkeeper(s,dt);const n=[0,1,2].filter(i=>(s.flags.talked||0)&1<<i).length;s.counter='People found   '+n+'/3'
   if(n>1&&!Lines.busy(s))once(s,'counting')
   if(n===3&&said.has('counting')&&!Lines.busy(s)){once(s,'known');done+=dt;if(done>1.2&&!Lines.busy(s)){s.flags['m-market']=true;Campaign.enter(s.index+1)}return}
  }
  if(id==='m-shop')bookkeeper(s,dt)
  if(id==='m-quiet'){
   if(s.flags.extra>0&&(fails+=0,true)&&(fuse-=dt)<0){fuse=.7;const a=wave([[4.3,-16],[2.6,-15],[6.2,-15],[4.3,-13]],{},5);if(a)s.flags.extra--}
   if(pressLoud(s)&&s.stageTime>9)once(s,'running')
   s.counter='Guards left   '+(left.length+(s.flags.extra||0))
   if(!left.length&&!s.flags.extra&&clearOf(s,'yardclear',1.6,dt)){Campaign.enter(s.index+1);return}
  }
  if(id==='m-hall'){
   s.counter=left.length?'Guards left   '+left.length:'Hall clear'
   if(!left.length){for(const n of ['lina','nico']){const f=folk.get(NAMES[n]);if(f)f.low=0}if(clearOf(s,'hallclear',1.8,dt)){Campaign.enter(s.index+1);return}}
  }
  if(id==='m-houses'){
   const n=[0,1].filter(i=>(s.flags.freed||0)&1<<i).length;s.counter='Families freed   '+n+'/2'
   if(n===2){s.objective=left.length?'Clear the south lane':'';if(!left.length&&clearOf(s,null,1.4,dt)){Campaign.enter(s.index+1);return}}
  }
  if(id==='m-press'){
   if(!s.flags.fuse){s.blocked=left.length>0;s.counter=left.length?'Guards left   '+left.length:'';s.objective=left.length?'Clear the forge':''
    const f=folk.get(NAMES.ivo);if(!left.length&&f&&!f.out){f.out=true;f.job='daily';send(f,3,-7.4,2.6)}}
   else{
    s.blocked=true;s.objective=fuse>0?'Get out of the forge':'';if(fuse>0){const was=Math.ceil(fuse);fuse-=dt;s.counter='Fuse   '+max(0,Math.ceil(fuse));if(Math.ceil(fuse)!==was)tone(1150,1150,.07,.06);if(fuse<=0){cue('boom',at(...PRESS,1.1));wreck(true);s.flags.blown=true;done=0}}
    else{s.counter='';done+=dt;if(done>2.4&&player.hp>0&&!collapse){begin(s,'mango-ledger');return}}
   }
  }
  if(id==='m-walk'){walkers(s,dt,left);if(s.step.id!==id)return}
  if(id==='m-wire'){
   const n=[0,1,2].filter(i=>(s.flags.wired||0)&1<<i).length
   s.counter=n<3?'Charges set   '+n+'/3':'';s.objective=n<3?'':'Get back to the square'
   if(n===3&&near().some(t=>away(t.root.position,at(...PLUNGER))<5)){begin(s,'mango-trucks');return}
  }
  if(id==='m-square')square(s,dt,left)
 }
 function walkers(s,dt,left){
  const list=[...folk.values()].filter(f=>f.walk!==undefined&&!f.gone),men=StoryEncounter.targets().filter(t=>t.hp>0)
  const danger=left.some(a=>a.ridge.alert&&list.some(f=>away(a.root.position,f.r.root.position)<(a.target?24:13)))
  const with_=list.some(f=>men.some(t=>away(t.root.position,f.r.root.position)<12))
  if(!danger&&with_)fight.d+=dt*1.32
  for(const f of list){
   const [u,v]=laneAt(max(0,fight.d-(f.walk>>1)*1.7)),side=f.walk%2?.65:-.65
   f.low=danger?.95:0
   if(!danger){const g=at(u,v+side);if(away(g,f.r.root.position)>.5){f.goal=g;f.route=null;f.straight=true;f.speed=min(2.6,1.2+away(g,f.r.root.position)*.5)}}
   else f.goal=null
   if(U(f.r.root.position)<-52){if(!f.saved){f.saved=true;s.flags.saved++;s.stats.saved=max(s.stats.saved||0,s.flags.saved)}f.wave=false;if(W(f.r.root.position)>5.4)f.gone=true}
  }
  const plan=[[6,5],[18,6],[30,7]]
  if(fight.sent<3&&fight.d>plan[fight.sent][0]){if(!fight.count){fight.count=plan[fight.sent][1];cue('stir',at(...ROADSIDE[fight.sent],1),{n:14});if(!fight.sent)once(s,'ambush')}
   if((fight.next-=dt)<0){fight.next=.5;if(fillIn(ROADSIDE,{}))if(!--fight.count)fight.sent++}}
  if(fight.sent===2&&!left.length)once(s,'walkhalf')
  const n=s.flags.saved||0;s.counter='Villagers safe   '+n+'/8'+(left.length?'      Soldiers   '+left.length:'');s.progress=n/8
  s.objective=danger?'Keep the soldiers off them':''
  if(n>=8&&fight.sent>=3&&!left.length&&clearOf(s,'walkdone',1.5,dt))Campaign.enter(s.index+1)
 }
 // --- the square -----------------------------------------------------------
 const WAVES=[['north',8,NORTH],['south',8,SOUTH],[null,10,[...NORTH,...SOUTH]]]
 const TOTAL=s=>16+(s.flags.late?12:0)+26+7
 function square(s,dt,left){
  const c=convoy(),L=s.flags.convoy.slice(),F=s.flags,cap=[10,12,13,15][prefs.difficulty]
  for(let i=0;i<4;i++){
   if(F.burnt&1<<i)continue
   const goal=i>1&&F.late?c.late[i-2]:c.s[i];let to=min(goal,L[i]+clamp((goal-L[i])*1.1+.3,0,6)*dt);if(i&&!(F.burnt&1<<(i-1)))to=min(to,max(L[i],L[i-1]-7.6));L[i]=max(L[i],to)
   const n=i<2?8:F.late?6:0
   if(goal-L[i]<.2&&fight.off[i]<n&&left.length<cap&&(fight.next-=dt)<0){fight.next=.5;if(hopOut(trucks[i]))fight.off[i]++}
  }
  F.convoy=L.map(v=>Math.round(v*1000)/1000)
  if(!F.ripe&&c.s[3]-L[3]<.3&&c.s[2]-L[2]<.3){F.ripe=1;said.delete('now');once(s,'now')}
  if(F.ripe&&!F.plunged&&!F.late&&(fight.ripe+=dt)>[24,19,16,14][prefs.difficulty]){F.late=1;once(s,'late')}
  const outAll=fight.off[0]+fight.off[1]>=16&&(F.burnt||F.late&&fight.off[2]+fight.off[3]>=12)
  if(outAll&&!fight.left&&left.length<=(fight.wave>1?0:3)&&fight.wave<4){
   if((fight.rest+=dt)>2.6){
    fight.rest=0;fight.wave++
    if(fight.wave<3){const [line,n]=WAVES[fight.wave];fight.left=n;cue('whistle');if(line)once(s,line)}
    else if(fight.wave===3){fight.left=7;once(s,'bookkeeper')}
   }
  }
  if(fight.left&&(fight.next-=dt)<0){
   fight.next=.55
   if(fight.wave<3){const a=fillIn(WAVES[fight.wave][2],{});if(a)fight.left--}
   else{
    // He walks in past the trucks, with four men round him.
    const boss=!F.boss,hp=[420,560,680,800][prefs.difficulty],a=wave([[37,-8],[41,-6],[36,3],[33,-12],[44,2]],boss?{boss:true}:{},12)
    if(a){fight.left--;if(boss){a.ridge.boss=true;a.hp=a.ridge.hp=a.ridge.full=hp;F.boss=bossAt=actors.indexOf(a)}}
   }
  }
  for(const a of left){const r=a.ridge;if(r.hop>0){r.hop=max(0,r.hop-dt);const k=1-r.hop/.62;a.vel.set(0,0,0);a.root.position.lerpVectors(r.from_,r.to_,smooth(k));a.root.position.y+=.35*sin(PI*k);a.cool=max(a.cool,.8)}}
  grenadier(dt)
  const boss=F.boss&&actors[F.boss],alive=boss?.hp>0&&boss.ridge?.boss,sent=fight.off.reduce((a,b)=>a+b,0)+[0,8,16,26,33][fight.wave+1]-(fight.wave>=0?fight.left:0),dead=sent-left.length
  s.counter=alive?'Captain Arai   '+Math.ceil(100*boss.hp/boss.ridge.full)+'%':'Soldiers left   '+max(0,TOTAL(s)-dead)
  s.objective=F.ripe&&!F.plunged&&!F.late?'Push the plunger':alive?'Stop Captain Arai':''
  if(F.boss&&!alive)once(s,'araidown')
  if(fight.wave>=3&&!fight.left&&!left.length){s.counter='The square is quiet';if(player.hp>0&&!collapse&&clearOf(s,null,2.8,dt))Campaign.enter(s.index+1)}
 }
 function hopOut(t){
  const i=vacant();if(!i)return null
  const p=t.root.position,y=t.root.rotation.y,put=(x,z,up)=>new V(x,0,z).applyAxisAngle(upAxis,y).add(p).add(new V(0,up,0)),x=rand(-.6,.6)
  const land=put(x*1.6,-4.7,0),q=TrailNavigation.safe(land.x,land.z);if(!q||away(q,land)>1.6||foes().some(a=>away(a.root.position,q)<.7))return null
  const a=station(i,U(q),W(q),'wave',y,{alert:true,low:0,hop:.62,from_:put(x,-2.7,.9),to_:q.clone()});a.standoff=8+7*hash(clockN++);a.cool=1.4;a.root.position.copy(a.ridge.from_);return a
 }
 function grenadier(dt){
  if((bombIn-=dt)>0)return
  bombIn=[17,12,9,7][prefs.difficulty]+3*rnd()
  const a=foes().find(a=>a.target&&(a.target===player||a.target.partner)&&!(a.ridge.lurk>0)&&dist(a,a.target)>9&&dist(a,a.target)<25)
  if(!a){bombIn=1.5;return}
  const p=eye(a),q=a.target.root.position.clone().add(new V(rand(-1.8,1.8),.1,rand(-1.8,1.8))),T=1.35
  a.cool=max(a.cool,1.6);cue('bomb',p,{v:[(q.x-p.x)/T,(q.y-p.y)/T+6.9*T,(q.z-p.z)/T].map(v=>Math.round(v*100)/100)})
 }

 // --- scenes ---------------------------------------------------------------
 let extras=[],fell=0
 const crowd=i=>StoryCast.actor('guard',40+i)
 const aimYaw=(u,v,x,z)=>faceAlong(x-u,z-v)
 const eyeOf=(a,up=1.56)=>a.root.position.clone().add(new V(0,up*a.root.scale.y,0))
 const put=(s,k,u,v,x,z)=>{const a=bring(s,k,at(u,v),aimYaw(u,v,x,z));a.prop.visible=false;return a}
 const all=s=>[...[0,1,...(solo(s)?[2]:[]),3].map(mate),...extras]
 function stand(s,list,x,z){
  const ids=s.members.length?s.members.map(m=>m.id).sort((a,b)=>a-b):[0]
  extras=ids.slice(0,list.length).map((id,i)=>{const a=StoryCast.actor('player',i),[u,v]=list[i];StoryCast.deploy(a,at(u,v),aimYaw(u,v,x,z));a.prop.visible=false;a.lowPose=0;return a})
 }
 // Standing people turn towards whoever is talking.
 function idle(s,dt,focus,low=0){
  for(const a of all(s)){a.lowPose=mix(a.lowPose||0,typeof low==='function'?low(a):low,1-Math.exp(-dt*5));StoryCast.idle(a,dt,typeof focus==='function'?focus(a):focus)}
 }
 function soldier_(i,u,v,x,z){const a=crowd(i);StoryCast.deploy(a,at(u,v),aimYaw(u,v,x,z));a.root.visible=a.shadow.visible=true;a.prop.visible=true;a.lowPose=0;return a}
 function guards(dt){for(let i=0;i<8;i++){const a=crowd(i);if(!a.root.visible)continue;animateActor(a,dt,a.march||0);StoryCast.face(a,dt)}}
 function march(a,dt,u,v,speed){
  const p=a.root.position,g=at(u,v),d=away(p,g);a.march=d<.15?0:speed
  if(d>=.15){const n=g.sub(p).setY(0).normalize();a.root.rotation.y=faceAlong(n.x,n.z);p.addScaledVector(n,speed*dt);p.y=stairY(p.x,p.z);a.vel.copy(n).multiplyScalar(speed)}else a.vel.set(0,0,0)
 }
 const shot=(a,b,fov)=>K().look(a,b,fov)
 // A close view of somebody from in front of them. `side` slides the camera.
 function face(a,far=1.5,side=.35,fov=34,up=1.56,drift=0){
  const e=eyeOf(a,up*(1-.36*(a.lowPose||0))),d=new V(-sin(a.root.rotation.y),0,-cos(a.root.rotation.y)),r=new V(-d.z,0,d.x)
  shot(e.clone().addScaledVector(d,far-drift).addScaledVector(r,side).add(new V(0,.03,0)),e.clone().add(new V(0,-.03,0)),fov)
 }
 function faceOf(f,far=1.4,side=.3,fov=36,drift=0){
  const r=f.r,h=r.bones.Head.node.getWorldPosition(new V()),d=new V(-sin(r.root.rotation.y),0,-cos(r.root.rotation.y)),q=new V(-d.z,0,d.x)
  h.y+=.04;shot(h.clone().addScaledVector(d,far-drift).addScaledVector(q,side),h,fov)
 }
 // Ground and trees stream in round the player, so the hidden player stands where the scene is.
 function scout(u,v){const p=at(u,v);player.root.position.copy(p);lastCell='';for(let i=0;i<28;i++)openForest();TrailNavigation.reset()}
 const fade=v=>renderer.domElement.style.opacity=v>=1?'':String(max(0,v))
 const scenes={
  'mango-arrive':{time:30,
   open(s){
    scout(-24,1);const t=[-10,-3];put(s,0,-47.5,12.3,...t);put(s,1,-48.3,14.1,...t);if(solo(s))put(s,2,-49.8,14.4,...t);put(s,3,-48.2,10.9,...t)
    stand(s,[[-49.2,12.6],[-49.8,14.4],[-50.2,11.4],[-51,13],[-50.8,15],[-51.6,11.8]],...t);for(const a of all(s))a.lowPose=1
    leave();person('kid1',-7,-9.2,0,{load:'brass',straight:true});person('kid2',-7.8,-10.2,0,{load:'brass',straight:true})
    person('lina',10.4,-4.6,W_,{beat:[[-4,-7.6],[12,-4]],load:'brass'});person('nico',-7.4,-12.7,W_,{job:'work'});person('sel',-13.8,-3.2);person('teo',5.3,3.4,-1.9)
    soldier_(0,-8.8,-11.2,0,-5);soldier_(1,-1.9,-9.4,-1.9,0);soldier_(2,9.6,-8.2,0,-4);soldier_(3,-32.6,-5.2,-50,-3);soldier_(4,-32.4,-.4,-50,2);soldier_(5,1.6,-1.6,1,-9)
    fell=0
   },
   frame(s,t,dt){
    Lines.title(s,t,s.mission.card);if(t>.3&&!fell){fell=1;const k=[folk.get(10),folk.get(11)];for(const [i,f] of k.entries())if(f){f.goal=at(16,-5.4+i*.5);f.route=[at(-3,-5.4+i*.3),f.goal];f.speed=.94}}
    people(dt);march(crowd(0),dt,...(U(crowd(0).root.position)<-3.4?[-3.3,-5.5]:[13.6,-5.4]),.94);guards(dt)
    const j=mate(0),e=mate(3),town=at(-6,-5);idle(s,dt,t>22.4?a=>a===j?null:j.root.position:town,1)
    const kid=folk.get(10)?.r
    if(t<8.4){const k=ease(t,1.5,8.4);shot(at(mix(-55,-51.6,k),mix(17.6,15.2,k),mix(2.7,1.5,k)),at(mix(-26,-14,k),mix(3,-1,k),mix(1.5,1,k)),mix(52,36,k))}
    else if(t<11.8&&kid){const p=kid.root.position;shot(at(4.2,-1.9,.98),p.clone().add(new V(-.1,.82,.2)),mix(40,32,ease(t,8.4,11.8)))}
    else if(t<15.4)face(e,1.45,.42,36,1.56,.1*ease(t,11.8,15.4))
    else if(t<17.8)face(mate(1),1.5,-.4,37)
    else if(t<22.6&&kid){const p=kid.root.position;shot(p.clone().add(new V(1.5,1.62,.95)),p.clone().add(new V(-.08,1.12,0)),mix(42,35,ease(t,17.8,22.6)))}
    else if(t<27)face(j,1.35,.32,34,1.56,.12*ease(t,22.6,27))
    else{const k=ease(t,27,30);shot(at(mix(-50.6,-48.9,k),mix(15,13.4,k),mix(1.9,1.35,k)),at(-20,-3,.5),mix(50,62,k))}
   },
   close(s){
    Lines.hide();const p=TrailNavigation.safe(X0-49,Z0+13);place(player,p.x,p.z);yaw=-1.18;pitch=-.05
    if(s.index===0&&!s.begun){s.begun=true;Campaign.enter(0)}
   }},
  'mango-lantern':{time:32,
   open(s){
    scout(-5,0);const m=store(.3,.3),d=store(-1.9,3.2);put(s,0,...store(-1.75,-.5),...m);put(s,3,...store(-1,-1.35),...m);put(s,1,...store(-2.1,1.9),...d);if(solo(s))put(s,2,...d,...m)
    stand(s,[store(-1.35,.35),d,store(-2.4,-1.5),store(-1.9,-1.9),store(.6,-1.6),store(1.6,-1.2)],...m)
    leave();person('mara',...m,aimYaw(...m,...store(-1.5,.1)));person('sel',-13.8,-3.2);person('ner',-4.9,-14.8,E_,{job:'work'});person('nico',-7.4,-12.7,W_,{job:'work'});person('lina',-6,-8.2,S_,{beat:[[12,-4],[-6,-8.2]],load:'brass'});person('kira',9,-4,0,{beat:[[-6,-8],[12,-3]],load:'brass'})
    soldier_(0,-4.6,-9.1,-4.6,0);soldier_(1,-9.6,18.4,-9.6,30);soldier_(2,10.4,18.8,10.4,30);soldier_(3,13.4,-2.3,12,-12);soldier_(4,-7.4,-9.1,-7.4,0);fell=0
   },
   frame(s,t,dt){
    people(dt);guards(dt);const mara=folk.get(2),j=mate(0),b=solo(s)?mate(2):extras[1]||extras[0];if(mara)mara.look=j.root.position
    if(t>26&&b){const k=ease(t,26,27.6),[a,c]=[store(-1.9,3.2),store(-1.75,1.55)];b.root.position.copy(at(mix(a[0],c[0],k),mix(a[1],c[1],k)));b.prop.visible=true}
    idle(s,dt,a=>a===b&&t<27.6||a===mate(1)&&t<26.6?null:t>26.6?b.root.position:mara?.r.root.position)
    const P=(x,z,y)=>{const [u,v]=store(x,z);return at(u,v).setY(3.255+y)}
    if(t<5.4&&mara)faceOf(mara,mix(1.75,1.5,ease(t,0,5.4)),.42,40)
    else if(t<10.2){const k=ease(t,5.4,10.2),a=crowd(0);shot(a.root.position.clone().add(new V(mix(.62,.3,k),1.5,mix(1.75,1.45,k))),a.root.position.clone().add(new V(-.25,1.52,-.2)),38)}
    else if(t<12.9)face(extras[0]||j,1.15,-.35,38)
    else if(t<15.4){const k=ease(t,12.9,15.4);shot(at(mix(-5.4,-5.7,k),mix(-9.6,-11.2,k),1.6),at(-6.6,-15,.95),56)}
    else if(t<17.9){const k=ease(t,15.4,17.9);shot(at(mix(-1.8,-.4,k),20.6,1.75),at(mix(-10,6,k),15.6,1.4),54)}
    else if(t<20.4){const k=ease(t,17.9,20.4);shot(at(mix(11.8,12.8,k),-3.4,1.6),machine.root.position.clone().add(new V(0,1.5,0)),50)}
    else if(t<26.8&&mara)faceOf(mara,1.25,-.3,35,.12*ease(t,20.4,26.8))
    else{const k=ease(t,26.8,32);shot(P(mix(-.35,-.5,k),.72,1.52),eyeOf(b,1.42),mix(50,42,k))}
   },
   close(s){
    const [u,v]=store(-1.6,.8),p=TrailNavigation.safe(X0+u,Z0+v)||at(u,v);place(player,p.x,p.z);yaw=.1;pitch=0;ammo=propCapacity[propIndex];mates.clear()
    if(!Campaign.guest()){s.flags['m-shop']=true;Campaign.enter(s.index+1)}
   }},
  'mango-ledger':{time:38.5,
   open(s){
    scout(9,-3);wreck(true);book.visible=true
    const b=[12.3,.35];put(s,3,12.35,1.4,...b);put(s,0,13.75,.75,...b);put(s,1,13.6,-.75,...b);if(solo(s))put(s,2,12.2,-1.05,...b)
    stand(s,[[13.3,1.9],[12.2,-1.05],[14.4,-.1],[14.7,1.5],[14.5,-1.2],[11.2,-1.5]],...b);leave();person('mara',11,-2.6,aimYaw(11,-2.6,12.3,.3));person('ivo',15.6,-2.4,aimYaw(15.6,-2.4,16.5,1.2))
   },
   frame(s,t,dt){
    // Up close the coals are a low glow, not a bright block.
    embers(true)
    people(dt);const e=mate(3),j=mate(0),h=mate(1),b=solo(s)?mate(2):extras[1]||extras[0],B=desk.clone()
    const who=t<13.6?B:t<17?b.root.position:t<19.6?e.root.position:t<24?h.root.position:t<28.2?j.root.position:t<33.6?B:j.root.position
    idle(s,dt,a=>who===a.root.position?e.root.position:who)
    if(t<5.2){const k=ease(t,0,5.2);shot(B.clone().add(new V(mix(1.15,.5,k),mix(1.15,.72,k),mix(-1.2,-.5,k))),B.clone().add(new V(0,.03,.02)),mix(46,38,k))}
    else if(t<9.6){const k=ease(t,5.2,9.6);shot(B.clone().add(new V(mix(.16,.1,k),.5,.3)),B.clone().add(new V(mix(.14,.1,k),0,-.01)),36)}
    else if(t<13.6)face(e,1.5,.35,34)
    else if(t<17)face(b,1.4,-.35,36)
    else if(t<19.6)face(e,1.2,-.3,31)
    else if(t<24)face(h,1.4,.35,34)
    else if(t<28.2)face(j,1.35,.35,33)
    else if(t<31.2){const k=ease(t,28.2,31.2);shot(B.clone().add(new V(mix(-.1,-.13,k),mix(.44,.33,k),.24)),B.clone().add(new V(-.12,0,-.02)),34)}
    else if(t<33.6)face(e,1.15,.28,30)
    else{const k=ease(t,33.6,38.5);face(j,mix(1.3,1.15,k),-.3,33);fade(1-ease(t,37.6,38.4))}
   },
   close(s){
    fade(1);const p=TrailNavigation.safe(X0+9.4,Z0-3.2);place(player,p.x,p.z);yaw=W_;pitch=0;ammo=propCapacity[propIndex];player.hp=max(player.hp,100);mates.clear()
    if(!Campaign.guest()){s.flags['m-press']=true;Campaign.enter(s.index+1)}
   }},
  'mango-trucks':{time:13.5,
   open(s){
    scout(24,-3);s.flags.convoy=START_AT.map(()=>0);s.flags.burnt=0;barricades(true);wantSky=hours['m-square'];sky=max(sky,.478)
    for(const k of [0,1,...(solo(s)?[2]:[]),3])put(s,k,...posts[k],30,-6)
    stand(s,[[-1.9,-4.2],posts[2],[-2.6,-6.2],[-1.4,-2.2],[-4.4,-3.6],[-5,-6.4]],30,-6);leave();for(const a of all(s))a.prop.visible=true
   },
   frame(s,t,dt){
    s.flags.convoy=START_AT.map(v=>max(0,v-(13.5-t)*3.1));idle(s,dt,at(34,-6),t<4?0:.85)
    const lead=trucks[0].root.position,j=mate(0)
    if(t<2){const k=ease(t,0,2);shot(at(mix(-6.6,-6,k),-5.4,mix(2.3,2,k)),at(30,-5.6,1.4),mix(46,42,k))}
    else if(t<5){const k=ease(t,2,5);shot(at(mix(28.4,29,k),mix(-7.6,-7.2,k),1.6),at(45,3.5,1.2),mix(44,36,k))}
    else if(t<9.4){const k=ease(t,5,9.4);shot(at(mix(38.4,35.4,k),mix(-6.2,-7.3,k),mix(.8,1.05,k)),lead.clone().add(new V(0,1.3,0)),mix(44,50,k))}
    else face(j,1.5,.45,36,1.5,.15*ease(t,9.4,13.5))
   },
   close(s){
    const p=TrailNavigation.safe(X0+PLUNGER[0]-1,Z0+PLUNGER[1]+.7);place(player,p.x,p.z);yaw=E_;pitch=0;ammo=propCapacity[propIndex];player.hp=max(player.hp,100);mates.clear()
    if(!Campaign.guest()){s.flags['m-wire']=true;Campaign.enter(s.index+1)}
   }},
  'mango-night':{time:48.5,
   open(s){
    scout(1,-1);park();s.flags.convoy=null;hang(false);feast.visible=sheet.visible=true;wantSky=.545;sky=max(sky,.525);mark(2);const f=FIRE
    put(s,0,-2.45,.75,-1.3,.7);put(s,3,-1.25,-.35,-1.3,.7);put(s,1,3.05,.1,...f);if(solo(s))put(s,2,2.75,-2.1,...f)
    stand(s,[[.35,1.25],[2.75,-2.1],[1.6,1.4],[-.3,1.6],[3.4,1.1],[-.6,-2.4]],...f)
    leave();person('mara',1.6,-3.35,aimYaw(1.6,-3.35,2.75,-2.1),{});person('kid1',3.5,-1.05,aimYaw(3.5,-1.05,...f));person('kid2',2.35,1.05,aimYaw(2.35,1.05,...f))
    person('sel',-.3,-3.4,aimYaw(-.3,-3.4,...f));person('teo',-1.6,-3,aimYaw(-1.6,-3,...f));person('lina',4.2,-2.5,aimYaw(4.2,-2.5,...f));person('ivo',4.6,.5,aimYaw(4.6,.5,...f));person('nico',-3.7,-1.5,aimYaw(-3.7,-1.5,...f))
    ObjectiveSite.hide();fell=0
   },
   frame(s,t,dt){
    people(dt);const j=mate(0),e=mate(3),b=solo(s)?mate(2):extras[1]||extras[0],mara=folk.get(2),F=at(...FIRE,.5),M=sheet.position
    if(mara){mara.look=b.root.position;mara.load=t<7.4?'mango':null}
    const talkers=[j,e];idle(s,dt,a=>talkers.includes(a)?t>29&&t<36.6?M:a===j?e.root.position:t>17.8&&t<24.5||t>41?j.root.position:M:a===b&&t<11.6&&mara?mara.r.root.position:F,a=>a===mate(1)||a===extras[0]?.95:0)
    if(t>31.4)mark(3)
    if(t<2.1){const k=ease(t,0,2.1);shot(at(mix(7.2,6.6,k),mix(-2.4,-2.2,k),mix(2.6,2.3,k)),F.clone().add(new V(0,.3,0)),46)}
    else if(t<6.4&&mara)faceOf(mara,1.5,-.4,38,.1*ease(t,2.1,6.4))
    else if(t<11.7)face(b,1.45,.42,36,1.56,.12*ease(t,6.4,11.7))
    else if(t<17.8)face(e,1.45,.42,34,1.56,.12*ease(t,11.7,17.8))
    else if(t<23.6)face(j,1.45,-.4,34,1.56,.15*ease(t,17.8,23.6))
    else if(t<29.4){const k=ease(t,23.6,29.4);shot(at(mix(1.7,1.3,k),mix(4.6,3.7,k),mix(1.35,1.25,k)),F.clone().add(new V(-.3,.5,-.4)),mix(50,44,k))}
    else if(t<36.4){const k=ease(t,29.4,36.4);shot(M.clone().add(new V(mix(.05,.02,k),mix(1.05,.72,k),mix(.5,.34,k))),M.clone().add(new V(0,0,.02)),46)}
    else if(t<41)face(e,1.25,-.3,32)
    else if(t<44.2)face(j,1.3,.32,32)
    else{const k=ease(t,44.2,48.5);shot(at(mix(1.2,.4,k),mix(5.4,8.8,k),mix(2.1,6.4,k)),F.clone().add(new V(0,mix(.3,1.4,k),0)),mix(46,54,k));fade(1-ease(t,46.6,48.3))}
   },
   close(){fade(1);mark(3);leave();Campaign.finish()}}
 }
 const words={'mango-arrive':'arrive','mango-lantern':'lantern','mango-ledger':'ledger','mango-trucks':'trucks','mango-night':'night'}
 function begin(s,id){
  const c=scenes[id];if(!c||s.cinema===id)return
  build();root.visible=true;sanitize();if(carrying)requestField('drop',carrying);if(traversal?.ladder)traversal=null
  K().quiet();TheatreWorld.rain(0)
  s.cinema=id;s.flightTime=0;s.skip='SPACE   /   SKIP';s.hint='';hideArai()
  player.root.visible=player.shadow.visible=overlay.visible=false;$('hud').hidden=true;ObjectiveSite.hide()
  sweep();for(let i=0;i<8;i++){const a=crowd(i);a.root.visible=a.shadow.visible=false;a.march=0}
  for(const k of [0,1,2,3]){const a=mate(k);a.root.visible=a.shadow.visible=false}
  c.open(s);Lines.play(s,words[id])
 }
 function film(s,dt){
  const c=scenes[s.cinema],t=s.flightTime+=dt;if(t>=c.time){complete(s);return}
  stepBits(dt);c.frame(s,t,dt);Lines.seek(s,t)
 }
 function complete(s){
  const c=scenes[s.cinema];if(!c)return
  s.cinema=false;s.skip='';sanitize();Lines.stop(s)
  for(const a of extras)a.root.visible=a.shadow.visible=false
  extras=[];fade(1);for(let i=0;i<8;i++){const a=crowd(i);a.root.visible=a.shadow.visible=false}
  player.root.visible=player.shadow.visible=overlay.visible=true;camera.up.set(0,1,0);$('hud').hidden=hideHUD;jump=up=0
  c.close(s);if(s.done||!Campaign.active)return
  // Load the ground here, behind the cut, so the first steps are smooth.
  lastCell='';for(let i=0;i<28;i++)openForest();TrailNavigation.reset()
  $('blackout').animate([{opacity:1},{opacity:0}],{duration:650});updatePlayer(0)
 }
 function clear(){
  if(!root)return
  retire();park();leave();K().quiet();for(const a of extras)a.root.visible=a.shadow.visible=false
  for(let i=0;i<8;i++){const a=StoryCast.people.get('guard/'+(40+i));if(a)a.root.visible=a.shadow.visible=false}
  for(const [r,i] of roles){const a=StoryCast.people.get(r+'/'+i);if(a){a.ally=false;a.lowPose=0;a.root.visible=a.shadow.visible=false}}
  extras=[];mates.clear();said.clear();done=0;heat=0;fight=null;fade(1);officer.visible=beads.visible=false;pack.visible=false;shown=null
  if(active&&unarmed)equip(2)
 }
 function exit(){
  clear();if(!root)return
  barricades(false);hang(true);embers(false);root.visible=false;for(const l of [fireLamp,headLamp,forgeLamp])l.intensity=0
  for(const m of built){const i=structures.indexOf(m);if(i>=0)structures.splice(i,1)}
  for(const r of young)r.root.visible=false
  if(villagers.length)resetVillagers()
 }
 Campaign.register({setup,enter,tick,clear,exit,
  interact(s,st){
   if(!active)return
   if(st.id==='m-shop'){s.consume=true;begin(s,'mango-lantern')}
   if(st.id==='m-press'){s.consume=true;if(!s.flags.fuse&&!foes().length){s.flags.fuse=1;fuse=7;s.blocked=true;said.delete('fuse');once(s,'fuse');noise(2600,.3,1.2)}}
   if(st.id==='m-night'){s.consume=true;begin(s,'mango-night')}
  },
  skip(s){if(scenes[s.cinema])complete(s)},
  receive(s,m){
   if(!active||!m)return
   if(m.kind==='mango-fx'){if(s.room&&!s.room.host)play(m);return}
   if(m.kind==='mango-folk'){if(s.room&&!s.room.host)tellFolk(m.list);return}
   if(!s.room?.host||s.cinema||!s.step)return
   if(m.kind==='mango-caught'&&quietTime(s)){s.stats.spotted=(s.stats.spotted||0)+1;said.delete('caught');once(s,'caught')}
   if(m.kind==='mango-use'&&m.id===s.step.id&&Number.isInteger(m.i)&&m.i>=0&&typeof m.what==='string')act(s,m.what,m.i)
  }})
 // The store, the hall and the forge keep the rain off. It never rains here.
 return {arm,begin,complete,targets,sees,hold,shields,cast,foes,hurt,masked:()=>active&&pressLoud(Campaign.current),people,hands,use,block:stop,
  roof:()=>null,blinded:()=>false,release:()=>false,wake:()=>{for(const a of foes())rouse(a,0)},
  get active(){return active},get root(){return root},get basket(){return active&&unarmed&&quietTime(Campaign.current)},get lamps(){return active&&lampsLit},
  get reach(){const s=active&&Campaign.current;return s?s.cinema?16:['m-watch','m-walk','m-square'].includes(s.step?.id)?12:6:0},
  debug:{at,ids,trucks,folk,hours,CHARGES,PLUNGER,TALK,HOMES,TOTAL,reachable,convoy,machine:()=>machine,get heat(){return heat},get fight(){return fight},get fuse(){return fuse},set fuse(v){fuse=v},get sky(){return sky},set sky(v){sky=wantSky=v},mark,unseen,wave,laneAt}}
})()
// The mission that owns the shared hooks. Mission 2 unless Mission 3 is running.
const Front=()=>Mango.active?Mango:Ridge
