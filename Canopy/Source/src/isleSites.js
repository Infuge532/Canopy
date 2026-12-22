// The island's named places, laid out by hand. Every place has its own frame:
// +u east and +v south in metres from the middle of its level ground, y up from
// that ground. Big shapes are drawn from across the island, small props only
// from near by. The plan itself (where, how high, which roads) is in isle.js.
const IsleSites=(()=>{
 const k=IsleKit,{sub,solid,wall,slab,roof}=k,made=[],spots=[],posts=[],jets=[]
 let built=false,saved=0
 // o.y: height of the ground here. Loot spots and guard posts are kept in world space.
 function site(id,X,Z,Y){
  const groups=new Map()
  function frame(u,v,a=0,y=0,small=false){
   const s=small?26:58,i=Math.round(u/s),j=Math.round(v/s),key=(small?'s':'b')+i+','+j
   if(!groups.has(key)){const g=group(scene,X+i*s,Y,Z+j*s);g.name=id+' '+key;g.userData.reach=small?48:330;g.userData.isle=true;groups.set(key,g)}
   const g=groups.get(key),q=group(g,X+u-g.position.x,y,Z+v-g.position.z);q.rotation.y=a;return {g:q,X:X+u,Y:Y+y,Z:Z+v,a}
  }
  const S={id,X,Z,Y,
   big:(u,v,a=0,y=0)=>frame(u,v,a,y),small:(u,v,a=0,y=0)=>frame(u,v,a,y,true),
   on:(u,v,a=0,small=true)=>frame(u,v,a,ground(X+u,Z+v)-Y,small),
   // Where crates and loose supplies can lie, and where rivals stand guard.
   loot:(u,v,y=0)=>spots.push({x:X+u,y:Y+y,z:Z+v,id}),
   guard:(u,v,y=0,face=null)=>posts.push({x:X+u,y:Y+y,z:Z+v,id,face,up:y>1.2}),
   open:(u,v,w,d,a=0,kind='open')=>IsleView.claim(X+u,Z+v,w,d,a,kind),
   close(){for(const g of groups.values())if(g.children.length)consolidate(g);made.push(id)}}
  return S
 }
 const named=id=>{const p=Isle.at(id);return site(id,ISLE.x+p.u,ISLE.z+p.v,p.y)}

 // ---------- Port Calder
 function harbour(){
  const S=named('harbour'),W=42
  S.open(0,0,42,56);k.sheet(S.big(0,0),'slabs',0,.03,0,84,112,9)
  // The quay face, with bollards and tyres.
  {const f=S.big(W,0);k.box(f,'concrete',-.6,-4.2,0,1.4,8.6,114);k.box(f,'yellow',-.5,.09,0,1.1,.12,114);for(let z=-52;z<=52;z+=8){k.can(f,'dark',-1.7,0,z,.26,.62,10,.36);for(const y of [-.7,-1.5]){const o=mesh(f.g,new T.TorusGeometry(.5,.17,7,14).rotateY(PI/2),k.mat('rubber'),.25,y,z+3);void o}}}
  // Gantry cranes straddle a rail track by the water.
  for(const [z,trolley] of [[-24,6],[17,-9]]){
   const f=S.big(30,z),H=23
   for(const x of [-6,6])for(const q of [-5,5]){k.box(f,'red',x,H/2,q,.9,H,.9);solid(f,x,2.2,q,1,4.4,1,0,'metal');k.box(f,'dark',x,.45,q,1.5,.9,2.4)}
   for(const q of [-5,5]){k.box(f,'red',0,H,q,13,1.1,.8);k.box(f,'red',0,6,q,12,.7,.6);k.stick(f,'red',[-6,6,q],[6,H,q],.2,6)}
   for(const x of [-6,6])k.box(f,'red',x,8.5,0,.7,.8,10)
   for(const q of [-1.7,1.7]){k.box(f,'red',10,H+1.2,q,50,1.2,.55);for(let i=0;i<12;i++)k.stick(f,'red',[-14+i*4,H+1.6,q],[-12+i*4,H+3.4,q],.09,4)}
   k.box(f,'red',10,H+3.4,0,50,.25,.3);for(const e of [-14,34])k.box(f,'red',e,H+1.2,0,.6,1.2,4)
   k.stick(f,'red',[0,H+10,0],[33,H+1.8,0],.12);k.stick(f,'red',[0,H+10,0],[-13,H+1.8,0],.12);for(const q of [-1.7,1.7])k.stick(f,'red',[-6*Math.sign(q),H,q],[0,H+10,0],.2)
   k.box(f,'white',4,H-1.6,3.4,2.4,2.2,2);k.box(f,'glass',5.22,H-1.5,3.4,.05,1.4,1.7);k.box(f,'white',-9,H+3.4,0,6,3,3.6)
   k.box(f,'dark',17+trolley,H+.4,0,2.6,.7,3.6);for(const s of [-1,1])for(const q of [-.9,.9])k.stick(f,'dark',[17+trolley+s,H,q],[17+trolley+s*.9,11.8,q],.025,4);k.box(f,'yellow',17+trolley,11.6,0,2.4,.35,6);k.container(f,17+trolley,8.9,0,0,'tinBlue')
   k.flight(f,'steel',-7.6,0,1,8.6,0,6.35,1);k.plate(f,'steel',-6.9,6.35,-5,2.6,1.4,.12)
  }
  for(const x of [24,36])k.box(S.big(x,0),'dark',0,.06,0,.12,.1,108)
  // The yard: lanes a truck wide, stacks up to three high, gaps to cut through.
  const plan=[[-7,-46,[3,2,3,1,0,2]],[-1.5,-46,[2,3,1,2,0,3]],[7,-46,[1,2,0,3,2,2]],[12.5,-46,[2,1,0,2,3,1]],[-7,18,[2,0,3,2,1]],[-1.5,18,[3,0,2,3,2]],[7,18,[1,2,2,0,3]],[12.5,18,[2,3,1,0,2]]]
  let n=3
  for(const [x,z,row] of plan)row.forEach((h,i)=>{const f=S.big(x,z+i*6.9);for(let j=0;j<h;j++)k.container(f,.12*sin(n*2+j),j*2.6,.15*cos(n+j*3),.02*sin(n*5+j),n*7+j*3+i,j===0&&n%5===0);n++})
  for(const [x,z,a,c] of [[2.4,-3.5,PI/2,1],[15,3,.35,3],[-13,48,.2,0]])k.container(S.big(x,z),0,0,0,a,c,true)
  // Sheds on the west side, offices between them.
  k.hall(S.big(-29,-34),{w:20,d:32,h:7.4,open:6.4,gate:5,wall:'tinBlue',roof:'tinGrey',loft:true,sign:'PORT CALDER  ·  SHED 1',signBack:'#17364f'})
  k.hall(S.big(-29,35),{w:20,d:30,h:7.4,open:6.4,gate:5,wall:'tinSand',roof:'tinRed',loft:true,sign:'PORT CALDER  ·  SHED 2',signBack:'#5b2a1c'})
  k.block(S.big(-31,-9,0),{w:14,d:9.5,n:3,wall:'plaster',use:'office',front:5,sign:'HARBOUR OFFICE'})
  for(const [x,z] of [[-32,-42],[-26,-38],[-33,-28],[-25,30],[-33,40],[-28,44],[-24,26]])for(let i=0;i<3;i++)k.pallet(S.small(x+(i%2)*1.5,z+Math.floor(i/2)*1.4),0,.05,0,.1*i,i+x*x|0)
  k.tank(S.big(-34,14.5),0,0,3.1,6,'white','DIESEL');k.tank(S.big(-26,16),0,0,2.2,4.6,'white')
  k.truck(S.small(-14,2.8),0,0,PI/2+.05,'blue',0);k.container(S.small(-15.1,2.8,PI/2),0,1.2,0,0,'tinOrange');k.truck(S.small(19,-9),0,0,.1,'olive',1);k.car(S.small(-20,11.5),0,0,1.2,'yellow')
  for(const [x,z,a] of [[-41,1.5,PI/2],[-41,11.5,PI/2]])k.jersey(S.small(x,z),0,0,a,1);k.sandbags(S.small(-37,1.2),0,0,.3,3);k.sandbags(S.small(27,-44),0,0,0,3.4)
  k.fence(S.big(0,0),[[-41.5,-1],[-41.5,-55.5],[20,-55.5]]);k.fence(S.big(0,0),[[-41.5,13],[-41.5,55.5],[20,55.5]])
  for(const [x,z] of [[-18,-52],[-18,-16],[-18,18],[-18,52],[20,-52],[20,-14],[20,30],[20,52]])k.lampPost(S.small(x,z),0,0,z>0?PI:0)
  for(const [x,z,q] of [[17,-18,5],[-12,-50,4],[3,53,6],[-20,-20,3]])k.barrels(S.small(x,z),0,0,q)
  {const f=S.small(-40.5,16);k.roadSign(sub(f,-4,0,-4,-PI/2),'PORT CALDER\nAuthorised traffic only')}
  ship(S)
  for(const [u,v] of [[-29,-44],[-32,-24],[-27,42],[-31,30],[2.4,-3.5],[15,3],[10,49],[-4,51]])S.loot(u,v,.05)
  S.loot(-30,-10,6.4);S.loot(50.5,-8,3.3);S.loot(50.5,31,3.4)
  for(const [u,v] of [[-37,5],[-16,-4],[3,-12],[20,2],[-22,-20],[1,14],[20,40],[-20,22],[34,-6],[-30,2]])S.guard(u,v)
  S.guard(50,10,3.25);S.guard(47,-16,3.25)
  S.close()
 }
 function ship(S){
  const f=S.big(51.2,-2,0,0),D=3.2,out=new T.Shape(),L=39,w=7.2
  out.moveTo(-w*.82,-L);out.lineTo(w*.82,-L);out.lineTo(w,-L+5);out.lineTo(w,20);out.quadraticCurveTo(w*.9,31,0,L);out.quadraticCurveTo(-w*.9,31,-w,20);out.lineTo(-w,-L+5);out.closePath()
  const hull=(y,h,m,q)=>{const g=new T.ExtrudeGeometry(out,{depth:h,bevelEnabled:false,curveSegments:7});g.rotateX(-PI/2);g.scale(q,1,1);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.25,u.getY(i)*.25);mesh(f.g,g,k.mat(m),0,y,0)}
  hull(-6,3.6,'rust',.93);hull(-2.45,D+2.35,'dark',1);hull(D-.12,.14,'rust',.985)
  for(const [z,d,q] of [[8,62,1],[-28,10,.62],[-35.5,6,.26]]){solid(f,0,-1.2,z,w*2*q,(D+1.1)*2-.2,d,0,'metal');k.deck(f,0,z,w*2*q,d,D)}
  // Bulwark, leaving the gangway open.
  for(const s of [-1,1])for(const [a,b] of s<0?[[-20,-9.2],[-6.8,38]]:[[-20,38]]){k.box(f,'dark',s*(w-.08),D+.5,(a+b)/2,.14,1,b-a);solid(f,s*(w-.08),D+.5,(a+b)/2,.2,1,b-a,0,'metal');k.box(f,'white',s*(w-.08),D+1.02,(a+b)/2,.22,.07,b-a)}
  for(const s of [-1,1]){k.stick(f,'white',[s*w,D+1,-20],[s*.5,D+1.3,-38.4],.06);solid(f,s*4,D+.5,-29,.2,1,19,s*.37,'metal')}
  k.box(f,'dark',0,D+.5,38.9,12,1,.14);solid(f,0,D+.5,38.9,12,1,.2,0,'metal')
  k.block(sub(f,0,D,27.6,PI),{w:11,d:9.6,n:3,h:2.9,base:.06,wall:'white',trim:'blue',use:'office',side:3,front:4})
  k.can(f,'red',0,D+9,31.5,1.3,3.4,18);k.can(f,'dark',0,D+12.2,31.5,1.34,.5,18);k.mast(f,0,25.6,3.2,.6,'white');f.g.children.at(-1)
  for(const [x,z,n,c] of [[-3.2,-10,2,0],[0,-10,3,3],[3.2,-10,1,1],[-3.2,-2.6,1,2],[3.2,-2.6,2,5],[0,5,2,1],[-3.2,5,1,4],[3.2,12,2,0],[-3.2,12,3,6]])for(let i=0;i<n;i++)k.container(f,x*.98,D+i*2.6,z,0,c+i*2)
  k.mast(f,0,-17,13,.9,'yellow');k.stick(f,'yellow',[0,D+9,-17],[4.6,D+13,-9],.13);k.can(f,'dark',0,D,-31,.5,.8,12)
  // Gangway up from the quay.
  const g=sub(f,-9.3,0,-8,-PI/2);k.flight(g,'steel',0,-.35,1.5,5.4,0,D,1);
  plaqueBig(f,'CALDER STAR',-w-.02,1.2,-24,7,1.3,-PI/2);plaqueBig(f,'CALDER STAR',w+.02,1.2,-24,7,1.3,PI/2)
  k.boat(S.big(47,48,.2,-2.5),0,.1,0,0,7.5,'red')
 }
 const plaqueBig=(f,t,x,y,z,w,h,a)=>k.plaque(f,t,x,y,z,w,h,a,'#22262a','#d8d5c8')

 // ---------- Santa Vela: four city blocks round a crossing
 function city(){
  const S=named('city'),f=S.big(0,0)
  S.open(0,0,43,43)
  // Pavements stand a hand's breadth above the roadway.
  for(const s of [-1,1])for(const q of [-1,1]){k.sheet(S.big(s*23.4,q*23.4),'slabs',0,.07,0,38.8,38.8,6);const e=S.big(s*23.4,q*23.4);k.box(e,'concrete',-s*19.3,.03,0,.25,.14,38.8);k.box(e,'concrete',0,.03,-q*19.3,38.8,.14,.25)}
  void f
  const B=(u,v,a,o)=>k.block(S.big(u,v,a),{base:.22,...o})
  // North side of the main street looks south; the south side looks north.
  B(-12.4,-10.8,0,{w:14,d:11.5,n:4,wall:'sun',trim:'dark',shop:true,awning:'red',sign:'CASA MORENA',balcony:true})
  B(-29,-10.6,0,{w:14.5,d:11,n:3,wall:'rose',trim:'white',shop:true,sign:'CINE VELA',signBack:'#5c1f2a',balcony:true,use:'store'})
  B(12.6,-10.6,0,{w:13.5,d:11,n:3,wall:'mint',trim:'white',shop:true,awning:'olive',sign:'FARMACIA',signBack:'#1f5a3a',use:'store'})
  B(29.5,-11.6,0,{w:15,d:13,n:5,wall:'plaster',trim:'dark',shop:true,sign:'HOTEL VELA',balcony:true,use:'home',h:3.05})
  B(-13,-30.6,PI/2,{w:13,d:10.5,n:2,wall:'sky',trim:'white',roof:'tile'})
  B(-29.5,-31,0,{w:13,d:11,n:3,wall:'plaster',trim:'dark',ruin:true})
  B(13.2,-31.4,-PI/2,{w:14,d:11,n:4,wall:'rose',trim:'dark',balcony:true})
  B(30,-32,0,{w:14.5,d:12,n:2,wall:'sun',trim:'white',roof:'tile',use:'office',sign:'ESCUELA',signBack:'#36506e'})
  B(-12.8,11.2,PI,{w:14,d:11.5,n:3,wall:'sky',trim:'white',shop:true,awning:'blue',sign:'MERCADO',signBack:'#214a66',use:'store'})
  B(-29.6,11.4,PI,{w:14,d:12,n:4,wall:'plaster',trim:'dark',shop:true,sign:'BANCO DE VELA',signBack:'#3b2f1a',use:'office'})
  B(-29.6,31.2,PI/2,{w:14,d:11.5,n:2,wall:'mint',trim:'dark',roof:'tile'})
  B(-12.6,31.4,PI,{w:13.5,d:11.5,n:3,wall:'sun',trim:'dark',ruin:true})
  B(31.4,33,PI,{w:14.5,d:11,n:3,wall:'rose',trim:'white',balcony:true})
  church(S)
  // Planks and a cable tray join the roofs, so the skyline is a route of its own.
  const link=(u,v,y,L,a)=>{const g=S.big(u,v,a);k.plate(g,'wood',0,y,0,1.1,L,.1);for(const s of [-1,1])k.stick(g,'steel',[s*.5,y-.1,-L/2],[s*.5,y-.1,L/2],.05)}
  link(-20.7,-10.8,9.52,3.8,PI/2);link(-20.9,11.4,9.52,3.6,PI/2)
  // The square: a fountain, benches, a bandstand of palms.
  {const g=S.big(17,17.6);k.can(g,'concrete',0,0,0,3.4,.62,24);k.can(g,'glass',0,.5,0,3.05,.14,24);k.can(g,'concrete',0,.4,0,.6,1.5,12);k.can(g,'concrete',0,1.8,0,1.5,.22,18,1.7);k.can(g,'concrete',0,2,0,.3,1.1,10);for(let i=0;i<8;i++){const a=i*TAU/8;solid(g,3.05*cos(a),.3,3.05*sin(a),.6,.62,2.6,-a,'stone')}solid(g,0,1.1,0,1.2,2.2,1.2,0,'stone');IsleView.claim(g.X,g.Z,3.6,3.6)
   for(let i=0;i<4;i++){const a=i*PI/2+PI/4,q=sub(g,7.2*sin(a),.07,7.2*cos(a),a);k.box(q,'wood',0,.45,0,2,.07,.5);k.box(q,'wood',0,.8,.26,2,.4,.05);for(const s of [-.8,.8])k.box(q,'dark',s,.22,0,.07,.44,.46);solid(q,0,.4,0,2,.8,.5)}
   for(let i=0;i<4;i++){const a=i*PI/2,q=sub(g,9*sin(a),0,9*cos(a));k.box(q,'concrete',0,.3,0,1.7,.6,1.7,true);k.box(q,'hedge',0,.85,0,1.5,.6,1.5)}}
  for(const [u,v,a,c,b] of [[-20,2.4,PI/2,'red'],[8,-2.2,-PI/2+.1,'white'],[-2,-24,.08,'blue',1],[2.3,-37,PI,'yellow'],[27,2.1,PI/2-.2,'rust',1],[-35,-2.3,-PI/2,'olive']])k.car(S.small(u,v),0,.05,a,c,!!b)
  k.truck(S.small(2.4,-14),0,0,.35,'olive',1);k.jersey(S.small(-40,-2.8),0,0,PI/2,3);k.jersey(S.small(40.5,3),0,0,PI/2,2);k.hesco(S.small(36.5,-3.4),0,0,PI/2,2);k.sandbags(S.small(-6.2,4.7),0,0,.4,3);k.sandbags(S.small(5.8,-5),0,0,-.5,3);k.sandbags(S.small(-3,-40),0,0,0,3.4)
  for(const [u,v,a] of [[-5,-4.6,0],[5.4,4.6,PI],[-21,-4.6,0],[21.5,-4.6,0],[-21,4.6,PI],[5,-22,-PI/2],[-5,-34,PI/2],[37,4.6,PI]])k.lampPost(S.small(u,v),0,0,a,5.6)
  for(let i=0;i<5;i++){const u=-34+i*17,g=S.small(u,0);k.stick(g,'dark',[0,6.2,-5],[0,5.5,0],.012,3);k.stick(g,'dark',[0,5.5,0],[0,6.2,5],.012,3);for(let j=-4;j<=4;j++){const y=5.5+.7*(j/5)**2;const p=mesh(g.g,new T.ConeGeometry(.2,.42,3,1,true).rotateX(PI),k.twin(['red','yellow','blue','white'][(i+j+8)%4]),0,y-.2,j);void p}}
  for(const [u,v] of [[-22,-20],[21,-22],[-21.5,21],[22.6,31],[39,-24],[-38.5,20]]){const g=S.small(u,v);for(let i=0;i<3;i++)k.box(g,i%2?'olive':'steel',i*1.5-1.5,.7,0,1.3,1.3,.9,true);k.pallet(g,.4,.07,1.9,.3,u*7|0)}
  for(const [u,v,y] of [[-12,-12,.25],[-12,-12,9.7],[-29,-11,3.4],[13,-11,.25],[30,-12,.25],[31,-13,12.6],[-13,-31,3.4],[13,-32,6.5],[30,-32,3.4],[-13,12,.25],[-30,12,9.6],[-30,31,.25],[31,33,6.5],[18,30,.3]])S.loot(u,v,y)
  for(const [u,v] of [[-36,0],[-18,1],[0,-6],[1,-26],[18,0],[38,-1],[8,12],[24,24],[-21,-22],[-21,24],[2,38]])S.guard(u,v)
  S.guard(-12,-12,12.7);S.guard(28,-12,15.6);S.guard(-29,12,12.7)
  S.close()
 }
 function church(S){
  const f=S.big(13,33.5,PI),t=.4,w=9,d=15
  k.box(f,'concrete',0,-.1,0,w+.6,.8,d+.6);k.deck(f,0,0,w,d,.3,.3,true);k.deck(f,0,d/2+.6,3,1.2,.15,.15,true)
  const H=7.2,win=n=>[...Array(n)].map((_,i)=>[(i+.5)/n*(d-1)-(d-1)/2,1,1.9,4.6,null])
  wall(f,k.mat('plaster'),0,d/2,0,w,.3,H,[[0,1.9,.3,3.2,null]],'dark',t);wall(f,k.mat('plaster'),0,-d/2,PI,w,.3,H,[[0,1.6,2.4,5.2,null]],'dark',t)
  for(const s of [-1,1])wall(f,k.mat('plaster'),s*w/2,0,s*PI/2,d,.3,H,win(4),'dark',t)
  roof(f,'tile','front',-w/2-.5,w/2+.5,-d/2-.5,d/2+.5,H,3.4,k.mat('plaster'),.5);for(let i=0;i<4;i++)for(const s of [-1,1]){const q=sub(f,s*1.95,.3,3.2-i*1.9);k.box(q,'wood',0,.45,0,2.6,.07,.42);k.box(q,'wood',0,.72,.24,2.6,.5,.05);solid(q,0,.45,.1,2.6,.9,.4)}
  k.box(f,'concrete',0,.8,-d/2+1.6,2.4,1,.9,true);k.box(f,'plank',0,3.4,-d/2+.5,.2,2.4,.12);k.box(f,'plank',0,3.9,-d/2+.5,1.3,.2,.12)
  // The bell tower: a stair in the middle of town that sees all of it.
  const g=sub(f,-w/2-2.6,0,d/2-2.4),T2=4.6
  for(let n=0;n<4;n++){const y=.3+n*3.4;for(const [x,z,a] of [[0,T2/2,0],[0,-T2/2,PI],[T2/2,0,PI/2],[-T2/2,0,-PI/2]])wall(g,k.mat('plaster'),x,z,a,T2,y,y+3.4,n===3?[[0,1.8,y+1,y+2.9,null]]:n===0&&a===0?[[.9,1.2,y,y+2.3,null]]:[[0,.5,y+1.3,y+2.4,null]],'dark',.3)
   if(n<3){const L=n%2?-1:1;k.flight(g,'raw',L*1.35,-.1,1.25,3.3,y,y+3.4,L,false);k.plate(g,'wood',-L*.65,y+3.4,0,2.9,T2-.3,.16);k.plate(g,'wood',L*1.45,y+3.4,L>0?-1.95:1.95,1.35,.55,.16)}}
  k.deck(g,0,0,T2,T2,.3,.3,true);roof(g,'tile','hip',-T2/2-.4,T2/2+.4,-T2/2-.4,T2/2+.4,13.95,2.6);const b=mesh(g.g,new T.CylinderGeometry(.22,.55,.8,14,1,true),k.twin('yellow'),0,13.1,0);void b
  IsleView.claim(f.X,f.Z,w/2+3,d/2+1,f.a);S.guard(13+w/2+2.6,33.5-d/2+2.4,10.6)
 }

 // ---------- Condor Airfield
 function airfield(){
  const S=named('airfield'),L=192,rv=15
  S.open(0,rv,97,9.6);k.sheet(S.big(0,rv),'tar',0,.03,0,L,19,11)
  S.open(-8,-9,64,11);k.sheet(S.big(-8,-9),'slabs',0,.028,0,128,22,9);S.open(63,-16,14,17);k.sheet(S.big(63,-16),'slabs',0,.028,0,28,34,9)
  for(const u of [-72,72]){S.open(u,3,5.4,4);k.sheet(S.big(u,3),'tar',0,.034,0,11,8,11)}
  {const paint=(u,v,w,d,m='white')=>k.box(S.big(u,v),m,0,.045,0,w,.02,d);for(let i=-11;i<=11;i++)paint(i*7.6,rv,4.2,.42);for(const s of [-1,1]){paint(0,rv+s*9,L-4,.3);for(let i=0;i<6;i++)paint(s*88,rv-6.4+i*2.56,8,1.2);paint(s*66,rv-3.4,9,1.6);paint(s*66,rv+3.4,9,1.6)}for(let i=0;i<14;i++)paint(-68+i*9.4,-1.2,5,.2,'yellow')}
  for(let i=0;i<=16;i++)for(const s of [-1,1]){const g=S.small(-96+i*12,rv+s*10);k.can(g,'yellow',0,0,0,.1,.3,8);k.can(g,'lamp',0,.3,0,.08,.12,8)}
  for(const [u,c,o] of [[-58,'tinGrey',12],[-34,'tinGreen',12],[-10,'tinGrey',12]])k.hall(S.big(u,-23),{w:20,d:17,h:7.2,open:o,gate:5.6,wall:c,roof:'tinGrey',rise:3.4,through:false,sign:'HANGAR '+(1+(u+58)/24)})
  k.plane(S.big(-58,-23),0,.5,0,'white',{trim:'red',s:.82});k.plane(S.big(-34,-6),0,0,.25,'olive',{trim:'dark',s:1.05});k.plane(S.big(6,-7),0,0,-.4,'white',{trim:'blue',s:.95});k.plane(S.big(38,-9),0,0,.5,'white',{trim:'yellow',s:.8})
  // One that did not make it, off the end of the runway.
  {const g=S.big(-84,24,1.1);k.plane(g,0,0,.2,'rust',{trim:'dark',s:1.15,belly:true,lost:1,pitch:.07});k.rubble(sub(g,3,0,2),0,0,2.4,10,'rust');k.barrels(sub(g,-4,0,-5),0,0,4)}
  tower(S,26,-23);k.block(S.big(63,-25,0),{w:22,d:11,n:2,wall:'white',trim:'blue',front:8,use:'office',sign:'CONDOR  ·  ARRIVALS',signBack:'#1c4a7a',h:3.4})
  k.heli(S.big(63,-7),0,0,-.5,'olive');{const g=S.big(63,-7);const r=mesh(g.g,new T.RingGeometry(4.5,4.9,36).rotateX(-PI/2),k.mat('yellow'),0,.05,0);void r;for(const s of [-1,1])k.box(g,'white',s*1.1,.05,0,.5,.02,3.4);k.box(g,'white',0,.05,0,1.8,.02,.5)}
  k.tank(S.big(88,-26),0,0,3.2,5,'white','AVGAS');k.tank(S.big(96,-26),0,0,3.2,5,'white');k.fence(S.big(92,-26),[[-6,6],[9,6],[9,-6],[-6,-6],[-6,2.5]]);k.truck(S.small(84,-14),0,0,1.9,'white',3);k.truck(S.small(16,-13),0,0,1.3,'olive',1)
  k.dish(S.big(45,-28),0,5,0,2.6,.6,.8);k.stick(S.big(45,-28),'steel',[0,0,0],[0,3.6,0],.3);k.mast(S.big(50,-29),0,0,17,1.3)
  for(const u of [-93,90]){const g=S.small(u,-3);k.stick(g,'white',[0,0,0],[0,5,0],.06);const c=mesh(g.g,new T.CylinderGeometry(.42,.2,2.4,12,1,true).rotateZ(PI/2-.25),k.twin('red'),1.2,4.75,0);void c;solid(g,0,1.4,0,.2,2.8,.2)}
  k.fence(S.big(0,0),[[-103,-33],[34,-33]]);k.fence(S.big(0,0),[[46,-33],[103,-33],[103,-10]]);k.fence(S.big(0,0),[[-103,-33],[-103,33]])
  for(const [u,v,a] of [[40,-30,0],[36,-2,.4],[-20,2,0],[-76,-14,PI/2],[78,3,PI/2]])k.sandbags(S.small(u,v),0,0,a,3.4);for(const [u,v] of [[32,-32],[48,-32]])k.jersey(S.small(u,v),0,0,PI/2,1)
  k.watch(S.big(-97,-27),0,0,.6);k.watch(S.big(98,24),0,0,-2.2)
  for(const [u,v,q] of [[-46,-14,0],[-22,-15,1],[2,-15,2],[-68,-16,2],[52,-14,0],[76,-20,3],[-60,-28,1],[-38,-28,0],[-14,-28,3]]){k.pallet(S.small(u,v),0,.03,0,.2*q,q);k.pallet(S.small(u+1.6,v+.3),0,.03,0,-.1,q+1)}
  for(const [u,v] of [[-46,-31],[-22,-31],[14,-31],[70,-9]])k.lampPost(S.small(u,v),0,0,0,8)
  for(const [u,v,y] of [[-64,-28,.1],[-40,-20,.1],[-16,-28,.1],[-5,-20,.1],[60,-26,.25],[66,-26,3.7],[26,-23,13.4],[-82,20,.1],[92,-22,.1]])S.loot(u,v,y)
  for(const [u,v] of [[-58,-10],[-34,-12],[-10,-10],[20,-12],[40,-16],[62,-14],[0,14],[-66,12],[60,14],[34,-28]])S.guard(u,v)
  S.guard(26,-23,16.6);S.guard(-97.6,-27,5.3);S.guard(98,24,5.3)
  S.close()
 }
 function tower(S,u,v){ // control tower: four storeys of stairs under a glass cab
  const f=S.big(u,v),{Y}=k.block(f,{w:7,d:7.4,n:4,wall:'concrete',trim:'white',use:'office',front:2,back:2,side:1,h:3.2})
  void Y;const y=13.02
  for(const [x,z,a] of [[0,3.3,0],[3.3,.6,PI/2]]){const g=sub(f,x*1,0,z,a);k.box(g,'white',0,y+.45,.3,a?5.6:6.6,.9,.16);k.box(g,'pane',0,y+1.65,.3,a?5.6:6.6,1.5,.05);solid(g,0,y+.45,.3,a?5.6:6.6,.9,.2)}
  for(const s of [-1,1])for(const q of [-1,1])k.box(f,'white',s*3.5,y+1.4,q*3.6,.2,2.8,.2)
  k.box(f,'white',0,y+2.85,0,8.6,.3,9);solid(f,0,y+2.85,0,8.6,.3,9);k.deck(f,0,0,8.6,9,y+3);k.box(f,'red',0,y+3.05,0,8.7,.12,9.1);k.mast(sub(f,2,y+3,2),0,0,5,.6);k.dish(f,-2,y+4.2,-1.5,.9,.4,1)
  for(let i=0;i<3;i++)k.box(f,'steel',-1.2+i*1.6,y+.5,2.4,1.4,.95,.7,true)
 }

 // ---------- Kestrel Dam
 function dam(){
  const p=Isle.at('dam'),S=site('dam',ISLE.x+p.u,ISLE.z-77.5,17.4),f=S.big(0,0),L=78,T2=6.7
  const prof=new T.Shape();prof.moveTo(-T2,.02);prof.lineTo(T2,.02);prof.lineTo(T2+.2,-3);prof.lineTo(T2+7,-21);prof.lineTo(-T2-1.4,-21);prof.lineTo(-T2,-3);prof.closePath()
  const g=new T.ExtrudeGeometry(prof,{depth:L,bevelEnabled:false});g.translate(0,0,-L/2);g.rotateY(-PI/2);{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.22,u.getY(i)*.22)};mesh(f.g,g,k.mat('concrete'),0,0,0)
  solid(f,0,-10.6,0,L,21,T2*2,0,'stone');solid(f,0,-14,T2+1.8,L,14,3.6,0,'stone');solid(f,0,-17,T2+4.4,L,8,3,0,'stone');k.deck(f,0,0,L,T2*2,.03)
  for(const s of [-1,1]){for(let i=0;i<13;i++){const x=-36+i*6;if(s>0&&abs(x+30)<2.5)continue;k.box(f,'concrete',x,.5,s*(T2-.2),5.4,1,.4,true);k.box(f,'concrete',x+3,.65,s*(T2-.2),.6,1.3,.55)}}
  for(let i=0;i<9;i++)k.box(f,'concrete',-32+i*8,-9,T2+2.6,1.5,18,5.4)
  // Gate houses on the crest, sluice frames and a travelling crane.
  for(const x of [-14,14]){const q=sub(f,x,0,-T2+1.7);k.box(q,'concrete',0,2.1,0,5.6,4.2,3,true);k.box(q,'tinRed',0,4.3,0,6.2,.25,3.6);k.box(q,'glass',0,2.6,1.52,3.4,1.1,.05);k.box(q,'steel',2.2,1.1,1.53,.9,2.1,.05)}
  for(const x of [-6,0,6]){for(const s of [-1,1])k.box(f,'steel',x+s*1.5,-4.4,-T2-.6,.4,13,.8);k.box(f,'rust',x,-9,-T2-.5,2.8,5,.3);k.box(f,'steel',x,2.2,-T2-.2,3.4,.4,.9);k.can(f,'yellow',x,2.4,-T2-.2,.36,.6,12)}
  for(const s of [-1,1])for(const q of [-1,1])k.box(f,'yellow',24+s*2,3.4,q*5.4,.35,6.8,.35);for(const q of [-1,1])k.box(f,'yellow',24,6.8,q*5.4,4.6,.5,.4);k.box(f,'yellow',24,7.2,0,1.2,.7,12.6);k.box(f,'dark',24,6.6,3,1.4,.8,1.2);k.stick(f,'dark',[24,6.3,3],[24,3.4,3],.03,4)
  // A stair tower down the dry side to the turbine hall at the foot.
  for(let n=0;n<4;n++){const y=-4.15*n,d=n%2?-1:1;k.flight(sub(f,-30+3.1*0,0,T2+7.6+n*1.55-.8,PI/2),'steel',0,0,1.3,6.2,y-4.15,y,d);k.plate(sub(f,-30-d*3.9,0,T2+7.6+n*1.55-1.55),'steel',0,y,0,1.6,3,.12);k.railing(f,[-30-d*4.7,T2+7.6+n*1.55-3],[-30-d*4.7,T2+7.6+n*1.55],y)}
  k.plate(f,'steel',-32.6,0,T2+2.6,3,8,.14);for(const x of [-34,-31.2])k.railing(f,[x,T2+.2],[x,T2+6.4],0);for(const [x,z] of [[-34,13],[-26,13],[-34,19],[-26,19]])k.box(f,'steel',x,-9.5,z,.25,19,.25)
  k.plate(f,'concrete',-16,-16.6,T2+13.4,38,13,1.6);k.hall(sub(f,-6,-16.6,T2+13.2),{w:16,d:10,h:5.4,open:3.4,gate:3,wall:'concrete',roof:'tinGrey',rise:1.8,through:true,floor:false,sideDoor:false,sign:'KESTREL 2'})
  for(const x of [-10,-6,-2]){const q=sub(f,x,-16.6,T2+13);k.can(q,'blue',0,0,0,1.3,1.6,20);k.can(q,'steel',0,1.6,0,.9,1,20);solid(q,0,1.2,0,2.2,2.4,2.2,0,'metal')}
  for(const x of [8,16]){k.can(sub(f,x,-13.4,T2+5.4),'dark',0,-.8,0,1.2,1.4,18);jet(f,x,-12.6,T2+6.2)}
  for(const [x,z,a] of [[-24,2.2,0],[20,-2.4,.1],[33,2.5,0]])k.sandbags(f,x,z,a,3);k.car(S.small(-10,1.8),0,.03,PI/2-.15,'rust',true);k.truck(S.small(9,-1.8),0,.03,-PI/2,'olive',1);k.jersey(S.small(-36,-1.7),0,0,PI/2,1);k.jersey(S.small(37,3.2),0,0,PI/2,1);for(let i=0;i<5;i++)k.lampPost(S.small(-32+i*16,T2-.9),0,0,PI,5)
  // The empty lake: stranded boats and the drowned chapel.
  const l=Isle.lake,D=site('lake',ISLE.x+l.u,ISLE.z+l.v,ground(ISLE.x+l.u,ISLE.z+l.v))
  for(const [u,v,a,c,L2] of [[-14,8,.6,'blue',7],[12,-6,2.2,'red',6],[20,10,-.4,'white',8]]){const q=D.on(u,v,a);q.g.rotation.z=.22;k.boat(q,0,-.12,0,0,L2,c,L2>6)}
  {const q=D.on(-4,-6,.35,false);k.box(q,'stone',0,2.4,-3.6,5.6,4.8,.5,true);for(const s of [-1,1]){k.box(q,'stone',s*2.8,1.4,-1.2,.5,2.8,4.4,true);k.box(q,'stone',s*2.8,.6,2.6,.5,1.2,2.8,true)}k.box(q,'stone',-1.8,1.5,4,1.9,3,.5,true);k.box(q,'stone',1.9,.8,4,1.6,1.6,.5,true);const t=sub(q,0,0,-5.6);for(const s of [-1,1])for(const e of [-1,1])k.box(t,'stone',s*1.4,4.4,e*1.4,.7,8.8,.7,true);for(const y of [3,6,8.8]){k.box(t,'stone',0,y,1.4,3.4,.5,.6);k.box(t,'stone',0,y,-1.4,3.4,.5,.6);k.box(t,'stone',1.4,y,0,.6,.5,3.4);k.box(t,'stone',-1.4,y,0,.6,.5,3.4)}roof(t,'tile','hip',-2,2,-2,2,9,2.2);k.rubble(q,3.8,1,2,9,'stone');D.loot(-4,-6,.1)}
  k.rubble(D.on(22,-12),0,0,2.2,10);k.barrels(D.on(4,14),0,0,5)
  for(const [u,v,y] of [[-6,20,-16.5],[-14,-4,.1],[24,1,.1]])S.loot(u,v,y);D.loot(14,-4,.1)
  for(const [u,v] of [[-24,0],[-8,3],[8,3],[24,-2],[34,0]])S.guard(u,v,.03);S.guard(-14,22,-16.5);D.guard(-2,4);D.guard(10,-8)
  S.close();D.close()
 }
 function jet(f,x,y,z){
  const c=new T.CatmullRomCurve3([[0,0,0],[0,-.3,2.6],[0,-1.7,5],[0,-3.7,6.6]].map(p=>new V(...p))),g=new T.TubeGeometry(c,18,.72,10,false),p=K0(f,x,y,z)
  const o=new T.Mesh(g,null);o.position.copy(p);jets.push(o)
 }
 const K0=(f,x,y,z)=>k.world(f,x,y,z)

 // ---------- Redstone Quarry
 function quarry(){
  const p=Isle.at('quarry'),S=site('quarry',ISLE.x+p.u,ISLE.z+p.v,9.2),f=S.big(0,0)
  // Crusher house, hopper and conveyors to the spoil heaps.
  {const q=S.on(-9,4,.25,false);for(const s of [-1,1])for(const e of [-1,1]){k.box(q,'steel',s*2.6,3.4,e*2.6,.35,6.8,.35);solid(q,s*2.6,1.5,e*2.6,.4,3,.4)}k.plate(q,'steel',0,4.4,0,6,6,.2);k.box(q,'tinOrange',0,6.6,-.6,4.4,4.2,3.8,true);k.box(q,'tinGrey',0,8.8,-.6,4.9,.2,4.3);k.flight(q,'steel',3.8,.6,1.1,6,0,4.4,1);k.plate(q,'steel',3.4,4.4,-2.7,1.9,.9,.12);k.railing(q,[-3,3],[3,3],4.4);k.railing(q,[-3,-3],[-3,3],4.4)}
  const belt=(u,v,a,L,y0,y1)=>{const q=S.on(u,v,a,false),m=(y0+y1)/2,ang=Math.atan2(y1-y0,L);const o=k.box(q,'dark',0,m,0,1.1,.12,hypot(L,y1-y0));o.rotation.set(ang,0,0);for(const s of [-1,1]){const r=k.box(q,'yellow',s*.62,m,0,.1,.4,hypot(L,y1-y0));r.rotation.set(ang,0,0)}for(let i=0;i<4;i++){const t=(i+.5)/4,z=L/2-t*L,y=mix(y0,y1,t);for(const s of [-1,1])k.stick(q,'steel',[s*.6,0,z],[s*.6,y,z],.06)}k.deck(q,0,0,1.2,L,y1+.08,y0+.08)}
  belt(-1,-3,-1.0,15,.6,6.2);belt(-17,-2,1.2,13,1,5.4)
  for(const [u,v,r,h] of [[7,-7.5,5,4.4],[-23,-4,3.6,3],[12,9,3.2,2.4]]){const q=S.on(u,v,0,false);const c=new T.ConeGeometry(r,h,16,4),P=c.attributes.position;for(let i=0;i<P.count;i++){const n=1+.12*sin(P.getX(i)*3+P.getZ(i)*2);P.setX(i,P.getX(i)*n);P.setZ(i,P.getZ(i)*n)}c.computeVertexNormals();mesh(q.g,c,gravel(),0,h/2-.1,0);for(let i=0;i<4;i++)solid(q,0,h*(i+.5)/4,0,r*1.55*(1-(i+.5)/4),h/4,r*1.55*(1-(i+.5)/4),.4*i,'stone')}
  // An excavator, two haul trucks and the site huts.
  {const q=S.on(8,2,-.7);for(const s of [-1,1]){k.box(q,'dark',s*1.15,.45,0,.6,.9,3.8);solid(q,s*1.15,.45,0,.6,.9,3.8,0,'metal')}k.box(q,'yellow',0,1.5,-.4,2.6,1.1,3.2);k.box(q,'yellow',0,2.2,-1.4,2.5,.7,1.4);k.box(q,'glass',-.75,2.6,.6,1,1.4,1.3);k.stick(q,'yellow',[.3,1.8,1],[.3,5,4],.24,6);k.stick(q,'yellow',[.3,5,4],[.3,2.2,6.6],.18,6);k.stick(q,'steel',[.3,2.4,1.6],[.3,4.2,2.8],.09);k.box(q,'steel',.3,1.8,6.7,1.3,1,1);solid(q,0,1.9,-.4,2.6,2,3.2,0,'metal')}
  k.truck(S.on(1,12),0,0,2.6,'yellow',0);k.truck(S.on(-12,17),0,0,.4,'yellow',0);k.rubble(sub(S.on(1,12),0,1.2,0),-.6,1,1,8,'rust')
  k.container(S.on(16,-2,.3,false),0,0,0,0,'tinWhite',true);k.container(S.on(-20,10,-.2,false),0,0,0,0,'tinOrange',true);k.hall(S.on(-5,30,0,false),{w:10,d:8,h:4,open:3.6,gate:3.2,wall:'tinOrange',roof:'tinGrey',rise:1.4,sign:'REDSTONE'})
  k.fence(S.on(0,38,0,false),[[-22,0],[-5,0]],2);k.watch(S.on(10,34,0,false),0,0,.3);k.roadSign(S.on(-4,46),'REDSTONE QUARRY\nHard hats beyond this point','#6a3a1c')
  for(const [u,v,q] of [[-3,-12,5],[17,4,3],[-15,14,4]])k.barrels(S.on(u,v),0,0,q);for(const [u,v,a] of [[2,20,0],[-14,24,.4],[12,-13,1]])k.sandbags(S.on(u,v),0,0,a,3)
  for(const [u,v] of [[16,-2],[-20,10],[-5,30],[4,-14],[13,2]])S.loot(u,v,.1);for(const [u,v] of [[0,4],[-15,8],[10,-3],[-4,24],[6,30],[3,-14],[-2,40]])S.guard(u,v);S.guard(-9,4,4.4)
  void f;S.close()
 }
 let grit=null
 const gravel=()=>grit||(grit=std(0xb06a48,{roughness:1,map:maps.forest_ground_06_Diffuse}))

 // ---------- Halcyon Station
 function station(){
  const S=named('station');S.open(0,0,24,20);k.sheet(S.big(0,0),'slabs',0,.03,0,48,40,8)
  for(const [u,v,r,h] of [[-12,-10,5.2,3.2],[13,-11,4,2.6]]){
   const q=S.big(u,v);k.can(q,'concrete',0,0,0,r*.92,h,24);const n=14;for(let i=0;i<n;i++){const a=i*TAU/n;solid(q,cos(a)*r*.86,h/2,sin(a)*r*.86,.5,h,2*r*.86*Math.tan(PI/n)+.1,-a,'stone')}
   const d=new T.IcosahedronGeometry(r,2);mesh(q.g,d,domeSkin(),0,h+r*.62,0);solid(q,0,h+r*.6,0,r*1.35,r*1.5,r*1.35);IsleView.claim(q.X,q.Z,r,r)
   k.box(q,'steel',0,1.1,r*.93,1.2,2.2,.12)
  }
  k.block(S.big(-10,8.5,0),{w:19,d:9.5,n:2,wall:'concrete',trim:'steel',use:'office',front:6,sign:'HALCYON STATION',signBack:'#2a3b46'});k.block(S.big(13.6,8,-PI/2),{w:10,d:8,n:1,wall:'concrete',trim:'steel',use:'store'})
  k.mast(S.big(1.5,-14),0,0,27,2);k.dish(S.big(3,-3),0,3.8,0,3.4,2.4,.75);k.can(S.big(3,-3),'steel',0,0,0,.5,2.2,14);solid(S.big(3,-3),0,1.2,0,1,2.4,1,0,'metal')
  k.tank(S.big(21,-4),0,0,1.5,3,'olive');for(let i=0;i<2;i++){const q=S.small(21,2+i*3.2);k.box(q,'olive',0,.85,0,1.4,1.7,2.6,true);k.can(q,'dark',.3,1.7,.6,.1,.7,8)}
  k.fence(S.big(0,0),[[-23.6,19.4],[-23.6,-19.4],[23.6,-19.4],[23.6,19.4],[-2,19.4]]);k.watch(S.big(-20.4,16),0,0,.9);k.watch(S.big(20,-15.6),0,0,-2)
  for(const [u,v,a] of [[4,14,0],[-3,1,.7],[8.6,-6,1.4]])k.sandbags(S.small(u,v),0,0,a,3);k.hesco(S.small(8,18),0,0,0,3);k.truck(S.small(4,7),0,0,.2,'olive',1)
  for(const [u,v] of [[-22,4],[22.5,14],[0,-18]])k.lampPost(S.small(u,v),0,0,0,5);for(const [u,v] of [[-19,2],[17,-5],[19,16]])k.pallet(S.small(u,v),0,.03,0,.3,u&3)
  for(const [u,v,y] of [[-12,9,.25],[-8,8,3.4],[13.6,8,.25],[17,-14,.1],[-20,-3,.1]])S.loot(u,v,y);for(const [u,v] of [[0,4],[-16,1],[8,-1],[6,16],[-4,-9],[18,1]])S.guard(u,v);S.guard(-8,9,6.4);S.guard(-20.8,16,5.3);S.guard(19.6,-15.6,5.3)
  S.close()
 }
 let skin=null
 const domeSkin=()=>skin||(skin=std(0xf0efe8,{roughness:.55,flatShading:true}))

 // ---------- Fort Anselm
 function fort(){
  const S=named('fort'),A=28,Bz=22,H=5.6,m='fort';S.open(0,0,A,Bz);k.sheet(S.big(0,0),'slabs',0,.03,0,A*2,Bz*2,7)
  const run=(u,v,a,L,gate)=>{const f=S.big(u,v,a);const parts=gate?[[-(L/4+1.2),L/2-2.4],[L/4+1.2,L/2-2.4]]:[[0,L]];for(const [x,l] of parts){k.box(f,m,x,H/2-.6,0,l,H+1.2,2.8,true)}
   if(gate){k.box(f,m,0,H-.7,0,4.9,1.4,2.8);solid(f,0,H-.7,0,4.9,1.4,2.8,0,'stone');for(const s of [-1,1]){const d=k.box(f,'plank',s*3.1,2.1,2.4,.16,4.2,2.3,true)}}
   k.deck(f,0,0,L,2.8,H);for(let i=0;i<L/2.1;i++)k.box(f,m,-L/2+1+i*2.1,H+.65,1.15,1.25,1.3,.5);k.box(f,m,0,H+.25,1.15,L,.5,.5);solid(f,0,H+.45,1.15,L,.9,.5,0,'stone')}
  run(0,Bz,0,A*2-6,true);run(0,-Bz,PI,A*2-6);run(A,0,PI/2,Bz*2-6);run(-A,0,-PI/2,Bz*2-6)
  for(const s of [-1,1])for(const q of [-1,1]){const f=S.big(s*A,q*Bz),r=4.3,h=q<0?8.4:H;k.can(f,m,0,-1.2,0,r+.35,h+1.2,20,r);const n=12;for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;solid(f,cos(a)*(r-.7),h/2,sin(a)*(r-.7),1.3,h-.05,2.3,-a,'stone')}k.deck(f,0,0,r*1.72,r*1.72,h);for(let i=0;i<14;i++){const a=i*TAU/14;if(h===H&&(cos(a)*s<-.72||sin(a)*q<-.72))continue;const g=sub(f,(r-.2)*sin(a),h,(r-.2)*cos(a),a);k.box(g,m,0,.6,0,1.15,1.2,.5);solid(g,0,.5,0,1.3,1,.5)}if(h>H){k.flight(sub(f,-s*4.9,0,3.0,0),'stone',0,0,1.4,3.6,H,h,1,false)}}
  // Stairs to the walls from the yard.
  k.flight(S.big(-A+2.4,6),'fort',0,0,1.9,8,0,H,1,false);k.plate(S.big(-A+2.4,1),'fort',0,H,0,2,2.2,.3);k.flight(S.big(A-2.4,-4),'fort',0,0,1.9,8,0,H,-1,false);k.plate(S.big(A-2.4,1),'fort',0,H,0,2,2.2,.3)
  k.block(S.big(0,-13.5,0),{w:19,d:10,n:3,wall:'fort',trim:'dark',use:'home',front:4,h:3.3,sign:'FORT ANSELM  ·  1794',signBack:'#2d2a24'})
  k.block(S.big(-17.5,-12.5,PI/2),{w:11,d:7.6,n:1,wall:'fort',trim:'dark',roof:'tile',use:'store'});k.block(S.big(17.5,-12,-PI/2),{w:12,d:7.6,n:2,wall:'fort',trim:'dark',roof:'tile'})
  k.block(S.big(17,12.5,-PI/2),{w:11,d:7.4,n:1,wall:'fort',trim:'dark',roof:'tile',use:'store'})
  // Guns on the north wall, looking out to sea.
  for(const x of [-14,-5,5,14]){const g=S.small(x,-Bz+.3,PI,H);for(const s of [-1,1]){k.box(g,'plank',s*.38,.42,-.2,.14,.6,1.7);for(const q of [-.6,.5]){const o=mesh(g.g,new T.CylinderGeometry(.24,.24,.12,14).rotateZ(PI/2),k.mat('plank'),s*.5,.24,q)}}const c=mesh(g.g,new T.CylinderGeometry(.17,.27,2.5,16).rotateX(PI/2),k.mat('dark'),0,.82,.35);void c;solid(g,0,.5,0,1,1,1.8,0,'metal')}
  {const g=S.big(-6,6);k.can(g,'fort',0,0,0,1.3,.9,16);solid(g,0,.45,0,2.3,.9,2.3,0,'stone');for(const s of [-1,1])k.box(g,'plank',s*1.1,1.6,0,.16,2.4,.16);roof(g,'tile','side',-1.7,1.7,-1.3,1.3,2.8,.8)}
  k.stick(S.big(6,4),'white',[0,0,0],[0,11,0],.08);{const o=mesh(S.big(6,4).g,new T.PlaneGeometry(3,1.8,6,1),k.twin('red'),1.6,9.8,0);void o}
  k.truck(S.small(6,12),0,0,-.3,'olive',1);k.hesco(S.small(-3,14),0,0,0,2);k.sandbags(S.small(3.6,17),0,0,0,2.6);for(const [u,v,q] of [[-12,10,4],[-20,14,1],[11,0,3],[-11,-4,5]]){k.barrels(S.small(u,v),0,0,q);k.pallet(S.small(u+2,v+.6),0,.03,0,.4,q)}
  for(const [u,v,y] of [[-2,-14,.25],[4,-14,3.6],[0,-14,6.9],[-17.5,-12.5,.25],[17,12,.25],[17,-12,.25],[-14,14,.1]])S.loot(u,v,y);for(const [u,v] of [[0,20],[-10,2],[10,6],[0,-5],[-21,10],[20,2]])S.guard(u,v);S.guard(0,-Bz,H);S.guard(-A,-4,H);S.guard(A,6,H);S.guard(8,Bz,H)
  S.close()
 }

 // ---------- Temple of Ixora
 function temple(){
  const S=named('temple'),f=S.big(0,-5);S.open(0,0,20,20,0,'grass');
  // Six steps up to a shrine you can stand in, with a stair on the south face.
  const n=6,h=1.35;for(let i=0;i<n;i++){const w=24-i*3.2;k.box(f,i%2?'stone':'temple',0,h*(i+.5)-.3*(i===0),0,w,h+.6*(i===0),w);solid(f,0,h*(i+.5),0,w,h-.04,w,0,'stone');k.deck(f,0,0,w,w,h*(i+1));k.box(f,'stone',0,h*(i+1)-.09,0,w+.35,.2,w+.35)}
  const T1=n*h;k.flight(f,'stone',0,12.1-3.6,4.2,12.2,0,T1,1,false);for(const s of [-1,1]){const o=k.box(f,'stone',s*2.5,T1/2-.1,8.4,.8,.8,14.8);o.rotation.set(Math.atan2(T1,12.2),0,0);const q=sub(f,s*3.3,0,14.8);k.box(q,'stone',0,.9,0,1.5,1.8,1.5,true);k.blob(q,'stone',0,2.3,0,.6,.7,.6);k.blob(q,'stone',0,2.35,.5,.35,.3,.35)}
  for(const s of [-1,1])for(const q of [-1,1])k.box(f,'stone',s*2.6,T1+1.5,q*2.4,1,3,1,true);k.box(f,'stone',0,T1+1.5,-2.6,5,3,.6,true);k.box(f,'stone',0,T1+3.25,0,7,.6,6.6,true);k.box(f,'stone',0,T1+3.9,0,5,.7,4.6);k.box(f,'stone',0,T1+4.6,0,3,.7,2.8);k.box(f,'stone',0,T1+.4,-1.5,1.6,.8,1,true);k.blob(f,'jade',0,T1+1.15,-1.5,.32,.42,.3)
  for(const [u,v,a] of [[-17,10,.4],[17,9,-.5],[-16,-13,1.2],[17,-13,2]]){const q=S.big(u,v,a);k.box(q,'stone',0,.4,0,4.6,.8,4.6,true);k.deck(q,0,0,4.6,4.6,.8);for(const s of [-1,1])for(const e of [-1,1])if(u<0||s+e<2){k.can(q,'stone',s*1.6,.8,e*1.6,.34,2.7,12);solid(q,s*1.6,2.1,e*1.6,.6,2.7,.6,0,'stone')}k.box(q,'stone',0,3.65,-1,4.4,.4,2.4);k.rubble(q,1.6,3,1.4,8,'stone')}
  for(let i=0;i<10;i++){const s=i%2?-1:1,q=S.small(s*4.4,13+Math.floor(i/2)*2.6);if(i===5||i===8){k.can(q,'stone',0,0,0,.4,1.1,12);const o=mesh(q.g,new T.CylinderGeometry(.36,.38,2.4,12).rotateZ(PI/2),k.mat('stone'),s*1.9,.34,.5);void o;solid(q,0,.55,0,.7,1.1,.7,0,'stone');continue}k.can(q,'stone',0,0,0,.38,3.4,12);k.box(q,'stone',0,3.5,0,1,.35,1);solid(q,0,1.7,0,.7,3.4,.7,0,'stone')}
  for(const [u,v] of [[-10,17],[11,16],[-20,-2],[21,0]]){const q=S.small(u,v,u*.3);k.box(q,'stone',0,1.3,0,1.1,2.6,.45,true);for(let j=0;j<4;j++)k.box(q,'temple',0,.5+j*.55,.24,.75,.32,.06)}
  {const q=S.small(-6,20,.5);k.box(q,'canvas',0,1.05,0,2.6,.05,2.8).rotation.x=0;for(const s of [-1,1])for(const e of [-1,1])k.stick(q,'plank',[s*1.25,0,e*1.35],[s*1.25,1.05,e*1.35],.04);k.pallet(q,2.4,0,0,.2,1);k.pallet(q,2.6,0,1.6,.6,0)}k.sandbags(S.small(6,21),0,0,.2,3);k.barrels(S.small(-12,4),0,0,3)
  S.loot(0,-6.5,T1+.05);for(const [u,v,y] of [[-17,10,.85],[17,9,.85],[-4,20,.05],[-16,-13,.85],[17,-13,.85]])S.loot(u,v,y);for(const [u,v] of [[0,18],[-9,12],[10,12],[-18,2],[18,-3],[-8,-20]])S.guard(u,v);S.guard(0,-2,T1)
  S.close()
 }

 // ---------- Pelican Stilts
 function stilts(){
  const S=site('stilts',ISLE.x+206,ISLE.z+216,0),Y=1.35,f0=S.big(0,0)
  const walk=(u,v,a,L,w=2.4)=>{const f=S.big(u,v,a);k.plate(f,'wood',0,Y,0,w,L,.14);for(let i=0;i<=Math.floor(L/3.4);i++)for(const s of [-1,1]){const z=-L/2+.3+i*3.4;if(z>L/2)continue;k.stick(f,'plank',[s*(w/2-.1),-3,z],[s*(w/2-.1),Y+(i%2?.9:.05),z],.1,7)}for(const s of [-1,1])k.stick(f,'plank',[s*(w/2-.1),Y+.85,-L/2+.3],[s*(w/2-.1),Y+.85,L/2-.3],.035,4)}
  const hut=(u,v,a,w,d,c,name)=>{const f=S.big(u,v,a);k.plate(f,'wood',0,Y,0,w+2.4,d+2.8,.16);for(const x of [-1,0,1])for(const z of [-1,0,1])k.stick(f,'plank',[x*(w/2+.7),-3,z*(d/2+.9)],[x*(w/2+.7),Y,z*(d/2+.9)],.13,7)
   const y=Y+.02,H=y+2.5;wall(f,k.mat(c),0,d/2,0,w,y,H,[[-w*.24,1.2,y,y+2.1,null],[w*.24,1.1,y+.9,y+1.9,null]],'dark',.12);wall(f,k.mat(c),0,-d/2,PI,w,y,H,[[0,1.2,y+.9,y+1.9,null]],'dark',.12);for(const s of [-1,1])wall(f,k.mat(c),s*w/2,0,s*PI/2,d,y,H,[[0,1.2,y+.9,y+1.9,null]],'dark',.12)
   roof(f,'thatch','side',-w/2-.8,w/2+.8,-d/2-1.2,d/2+1.4,H,1.9,k.mat(c),.8);k.box(f,'plank',w/2-1,y+.45,-d/2+.7,1.7,.9,.9,true);k.box(f,'sack',-w/2+.9,y+.12,-d/2+1.1,1.4,.22,1.9);k.railing(f,[-w/2-1.1,d/2+1.3],[-w/2+.4,d/2+1.3],Y,'plank');if(name)k.plaque(f,name,0,H+.35,d/2+1.05,2.4,.5,0,'#24505a')}
  // A long pier from the road, a cross walk, and houses off it.
  {const f=S.big(0,-52);k.plate(f,'wood',0,Y,-6,3,7,.14);k.flight(f,'wood',0,-11,2.6,3,.1,Y,-1,false)}
  walk(0,-25,0,50,2.8);walk(-16,-24,PI/2,30);walk(17,-14,PI/2,32);walk(-18,-1,PI/2,34);walk(18,8,PI/2,34);walk(-34,-12,0,24);walk(35,-3,0,24);walk(0,14,0,28,2.8);walk(0,27.5,PI/2,20,4)
  hut(-22,-30,0,6,5,'bamboo','BAIT & TACKLE');hut(-10,-17.6,PI,5.6,4.6,'teal');hut(24,-20.2,0,6,5,'plank','PELICAN INN');hut(10.6,-7.6,PI,5.4,4.6,'bamboo');hut(-14,5.6,PI,6,5,'blue');hut(-28,-7.6,0,5.4,4.8,'plank');hut(14,1.8,0,5.2,4.4,'red');hut(26,14.4,PI,6,5,'bamboo');hut(-40,-2,PI/2,5.4,4.8,'cream');hut(41,-4,-PI/2,5.4,4.8,'teal')
  for(const [u,v,a,L,c] of [[-5.4,-36,.1,6.5,'blue'],[5,-30,3.3,6,'red'],[-6,20,.4,8,'white'],[8,22,2.6,6,'yellow'],[-24,6,1.4,6,'red'],[30,-8,1.8,7,'blue'],[44,10,.5,9,'white'],[-46,-16,2.9,6,'yellow']])k.boat(S.big(u,v,a),0,-.28,0,0,L,c,L>6)
  for(const [u,v] of [[3,28],[-7,27.6],[-30,-1],[30,8]]){const f=S.small(u,v,u,Y);for(const s of [-1,1])k.stick(f,'plank',[s*1,0,0],[s*1,1.7,0],.04);for(const y of [1,1.6])k.stick(f,'plank',[-1,y,0],[1,y,0],.025);for(let i=0;i<6;i++)k.box(f,'steel',-.8+i*.32,1.4,0,.1,.34,.03)}
  for(const [u,v] of [[-1,-16],[1,-34],[-20,-1],[20,8],[8,28]])k.pallet(S.small(u,v,0,Y),u%2?.7:-.7,0,0,.2,u&3);for(const [u,v] of [[-22,-30],[24,-20],[26,14],[-14,5.6],[41,-4],[5,27.5]])S.loot(u,v,Y+.05);for(const [u,v] of [[0,-40],[0,-20],[-18,-24],[18,-14],[0,4],[20,8],[-20,-1]])S.guard(u,v,Y)
  k.roadSign(S.on(8,-60),'PELICAN STILTS\nFresh fish  ·  Boats','#24505a');void f0;S.close()
 }

 // ---------- Broadleaf Farm
 function farm(){
  const S=named('farm')
  k.hall(S.big(-22,-19,PI/2),{w:12,d:17,h:5.4,open:4,gate:3.8,wall:'red2',roof:'tinGrey',rise:4.4,frame:'plank',floor:false,loft:true,sideDoor:false,sign:'BROADLEAF',signBack:'#7c2f22'})
  for(const [u,v] of [[-32,-6],[-26.6,-5]]){const f=S.big(u,v);k.can(f,'tinWhite',0,0,0,2.2,9,22);k.can(f,'steel',0,9,0,2.3,1.8,22,.3);const n=10;for(let i=0;i<n;i++){const a=i*TAU/n;solid(f,cos(a)*2,4.5,sin(a)*2,.4,9,1.4,-a,'metal')}IsleView.claim(f.X,f.Z,2.4,2.4)}
  k.block(S.big(21,-22,0),{w:13,d:9.5,n:2,wall:'cream',trim:'dark',roof:'tile',form:'side',rise:2.8,balcony:true,rail:'wood'})
  // The glass house.
  {const f=S.big(-24,20),D=20;k.deck(f,0,0,9,D,.06,.06,true);k.sheet(f,'slabs',0,.04,0,9,D,7);for(let i=0;i<=8;i++){const z=-D/2+i*D/8;for(const s of [-1,1]){k.stick(f,'white',[s*4.5,0,z],[s*4.5,2.7,z],.05,5);k.stick(f,'white',[s*4.5,2.7,z],[0,4.5,z],.05,5)}}for(const s of [-1,1]){k.box(f,'pane',s*4.5,1.4,0,.03,2.6,D);solid(f,s*4.5,1.35,0,.06,2.7,D,0,'glass').see=true;slab(f,k.mat('pane'),[0,4.5,-D/2],[0,4.5,D/2],[s*4.5,2.7,D/2],[s*4.5,2.7,-D/2],.02);k.box(f,'white',s*4.5,.2,0,.12,.4,D);k.box(f,'soil',s*2.4,.45,0,1.6,.7,D-3,true);for(let i=0;i<20;i++)k.blob(f,'leaf',s*2.4+.35*sin(i*4),1,-D/2+2+i*.84,.4,.45,.4)}for(const s of [-1,1]){k.box(f,'pane',s*2.8,1.4,D/2,3.4,2.7,.03);solid(f,s*2.8,1.35,D/2,3.4,2.7,.06).see=true}k.box(f,'pane',0,1.4,-D/2,9,2.7,.03);solid(f,0,1.35,-D/2,9,2.7,.06).see=true;IsleView.claim(f.X,f.Z,4.8,D/2+.3)}
  // Fields in rows: tall maize you can hide in, low greens you cannot.
  const field=(u,v,w,d,tall,a=0)=>{const f=S.small(u,v,a),n=Math.floor(d/(tall?1.05:1.3));S.open(u,v,w/2,d/2,a,'grass');k.box(f,'soil',0,-.05,0,w,.16,d);for(let i=0;i<n;i++){const z=-d/2+.6+i*d/n;if(tall){const g=new T.PlaneGeometry(w-.6,2.3),q=g.attributes.uv;for(let j=0;j<4;j++)q.setX(j,q.getX(j)*w/2.2);const o=mesh(f.g,g,k.mat('crop'),0,1.15,z);o.rotation.x=.05*sin(i*3)}else for(let j=0;j<w/1.1;j++)k.blob(f,j%5===4?'jade':'leaf',-w/2+.6+j*1.1,.2,z,.3,.22,.3)}}
  field(22,2,15,14,true);field(4,-22,14,16,false);field(25,22,17,14,true);field(-5,24,13,13,false);field(4,2,13,9,true)
  {const f=S.big(8,24.5);for(const s of [-1,1])for(const q of [-1,1])k.stick(f,'steel',[s*1.1,0,q*1.1],[s*.25,9,q*.25],.07,5);for(const y of [2.5,5,7.2])for(const s of [-1,1]){const r=1.1-.85*y/9;k.stick(f,'steel',[-r,y,s*r],[r,y,s*r],.035,4);k.stick(f,'steel',[s*r,y,-r],[s*r,y,r],.035,4)}const w=sub(f,0,9.2,.6,.4);for(let i=0;i<12;i++){const a=i*TAU/12,o=k.box(w,'tinWhite',sin(a)*1.1,cos(a)*1.1,0,.42,1.5,.04);o.rotation.z=-a;o.rotation.y=.4}k.box(w,'tinRed',0,0,-1.7,.04,.8,1.2);solid(f,0,2,0,1.4,4,1.4)}
  {const f=S.small(-10,-9,.6);k.box(f,'green2',0,1.05,.3,.9,.7,2.6);k.box(f,'green2',0,1.5,-1.1,1.4,.2,1.2);for(const s of [-1,1]){k.wheel(f,s*.85,.78,-1.1,.78,.36);k.wheel(f,s*.6,.42,1.3,.42,.24);k.box(f,'green2',s*.75,1.65,-1.1,.35,.12,1.3)}k.stick(f,'dark',[.25,1.4,1],[.25,2.3,1],.05);for(const s of [-1,1])k.stick(f,'dark',[s*.6,1.6,-1.6],[s*.6,2.9,-1.6],.03);k.box(f,'dark',0,2.92,-1.2,1.5,.06,1.4);solid(f,0,1,0,1.7,2,3.2,0,'metal')}
  for(const [u,v,a] of [[-13,-26,0],[-12,-23.8,.2],[-14.6,-24.4,1],[-8,-3,.4],[-6.4,-3.4,1.5],[33,12,.7],[32,-10,0],[-34,8,.2],[-34,9.8,.1]])k.hay(S.small(u,v),0,0,a)
  for(const line of [[[-36,-33],[36,-33],[36,-14]],[[36,-6],[36,33],[8,33]],[[-6,33],[-36,33],[-36,0]]]){const f=S.big(0,0);for(let i=1;i<line.length;i++){const [a,b]=[line[i-1],line[i]],L=hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/2.6);for(let j=0;j<=n;j++)k.box(f,'plank',mix(a[0],b[0],j/n),.6,mix(a[1],b[1],j/n),.13,1.2,.13);for(const y of [.5,.95])k.stick(f,'plank',[a[0],y,a[1]],[b[0],y,b[1]],.05,4);solid(f,(a[0]+b[0])/2,.55,(a[1]+b[1])/2,L,1.1,.12,-Math.atan2(b[1]-a[1],b[0]-a[0]))}}
  for(const [u,v,y] of [[-22,-17,.05],[-26,-22,.05],[21,-22,.25],[24,-22,3.4],[-24,16,.1],[-10,-6,.05]])S.loot(u,v,y);for(const [u,v] of [[-12,-15],[-16,0],[12,-12],[14,12],[-14,14],[26,-14],[0,12]])S.guard(u,v)
  S.close()
 }

 // ---------- Ironwood Mill
 function mill(){
  const S=named('sawmill');S.open(0,0,22,18,0,'grass')
  k.hall(S.big(-11,-9,0),{w:12,d:18,h:5.2,open:5,gate:4,wall:'plank',roof:'tinRed',rise:2.8,frame:'plank',floor:false,sideDoor:false,sign:'IRONWOOD MILL',signBack:'#3d2c1a'});k.hall(S.big(11,-11,PI/2),{w:10,d:15,h:4.8,open:4.4,gate:3.8,wall:'tinGreen',roof:'tinGrey',rise:2.2,frame:'plank',floor:false})
  {const f=S.big(-11,-9);k.box(f,'wood',1.6,.8,0,1.4,.16,11,false);solid(f,1.6,.45,0,1.4,.9,11);for(let i=0;i<6;i++)for(const s of [-1,1])k.box(f,'plank',1.6+s*.55,.38,-5+i*2,.14,.76,.14);const o=mesh(f.g,new T.CylinderGeometry(.85,.85,.03,30).rotateZ(PI/2),k.mat('steel'),1.6,1,0);void o;k.stick(f,'plank',[1.6,1.25,1.4],[1.6,1.25,5.2],.32,10);k.box(f,'steel',3.2,.7,0,1.2,1.4,1.6,true)}
  const logs=(u,v,a,n,L=7)=>{const f=S.big(u,v,a);let y=0;for(let j=n;j>0;j--){for(let i=0;i<j;i++)k.stick(f,'plank',[(i-(j-1)/2)*.74,.37+y,-L/2+.2*sin(i*3+j)],[(i-(j-1)/2)*.74,.37+y,L/2+.2*sin(i*5+j)],.36,10);solid(f,0,.37+y,0,j*.74,.7,L);y+=.63}k.deck(f,0,0,n*.5,L,y+.2)}
  logs(4,8,PI/2,5);logs(4,13.4,PI/2,4);logs(-9,12,.15,4,6);logs(19,3,0,5,8);logs(-21,2,0,4,7)
  for(const [u,v,h] of [[14,-1,4],[16,-1,3],[12,-2,2],[-3,-14,4],[-3,-11,3]]){const f=S.small(u,v,.05*u);for(let i=0;i<h*4;i++)k.box(f,'wood',0,.12+i*.18,0,1.3,.1,3.2);solid(f,0,h*.36,0,1.3,h*.72,3.2)}
  k.truck(S.small(-1,1),0,0,1.75,'red',2);k.block(S.big(19,12.6,-PI/2),{w:7.6,d:6,n:1,wall:'plank',trim:'cream',roof:'tinGreen',use:'office'});k.barrels(S.small(-18,-12),0,0,5);k.watch(S.big(-20,14),0,0,.8,4.4)
  {const f=S.small(2,-15);const c=new T.ConeGeometry(2.4,1.7,14);mesh(f.g,c,sawdust(),0,.8,0);solid(f,0,.6,0,2.6,1.2,2.6)}for(const [u,v,a] of [[9,3.5,.3],[-14,5,0]])k.sandbags(S.small(u,v),0,0,a,2.6)
  for(const [u,v,y] of [[-14,-14,.05],[11,-11,.05],[19,12,.25],[-8,-3,.05]])S.loot(u,v,y);for(const [u,v] of [[-4,-5],[3,3],[12,-5],[-16,8],[12,14]])S.guard(u,v);S.guard(-20.6,14,4.5)
  S.close()
 }
 let dust=null
 const sawdust=()=>dust||(dust=std(0xd3ab6a,{roughness:1,map:maps.forest_ground_06_Diffuse}))

 // ---------- Coral Bay Hotel
 function resort(){
  const S=named('resort');S.open(4,1,30,13);k.sheet(S.big(4,1),'slabs',0,.03,0,60,26,7)
  k.block(S.big(-4,-10,0),{w:27,d:10,n:4,wall:'white',trim:'blue',balcony:true,front:7,sign:'CORAL BAY HOTEL',signBack:'#1f6f86',h:3.1});k.block(S.big(20,-6,-PI/2),{w:17,d:9.5,n:3,wall:'rose',trim:'white',balcony:true,ruin:false})
  // An empty pool, deep enough to fight in.
  {const f=S.big(-2,7.6),w=17,d=8,D=1.7;for(const [x,z,a,b] of [[0,d/2+.3,w+1.2,.6],[0,-d/2-.3,w+1.2,.6],[w/2+.3,0,.6,d],[-w/2-.3,0,.6,d]])k.box(f,'white',x,.12,z,a,.2,b);k.box(f,'sky',0,.055,0,w,.03,d);k.box(f,'blue',0,.075,0,w-.6,.02,.3);for(const s of [-1,1])k.stick(f,'steel',[-w/2+.6,.1,s*.4],[-w/2+.6,1.1,s*.4],.03);k.box(f,'white',w/2-.4,.7,0,1.6,.08,.6);k.box(f,'white',w/2+.2,.4,0,.4,.6,.6);void D}
  // The bar, with stools round it.
  {const f=S.big(-22,8),r=2.6;for(let i=0;i<6;i++){const a=i*TAU/6;k.stick(f,'plank',[r*cos(a),0,r*sin(a)],[r*cos(a),2.7,r*sin(a)],.1);if(i!==4){const q=sub(f,2*cos(a+PI/6),0,2*sin(a+PI/6),-a-PI/6+PI/2);k.box(q,'bamboo',0,.55,0,2,1.1,.4,true);k.box(q,'plank',0,1.12,0,2.2,.07,.6);can0(q,0,1)}}const c=mesh(f.g,new T.ConeGeometry(4.2,2,12,1),TownKit.mat('thatch'),0,3.6,0);void c;IsleView.claim(f.X,f.Z,3,3)}
  for(const [u,v,a] of [[-32,-9,.3],[-34,2,.9],[31,9,-.6]])k.block(S.big(u,v,a),{w:6.6,d:5.6,n:1,wall:'bamboo',trim:'dark',roof:'thatch',form:'hip',rise:2.2});
  for(const [u,v,c] of [[-13,15.5,'red'],[-7,16.4,'yellow'],[0,15.8,'blue'],[7,16.6,'red'],[14,15.7,'yellow']])k.umbrella(S.on(u,v),0,0,c)
  // Beach below: parasols, boats pulled up, a jetty out over the reef.
  for(const [u,v,c] of [[-20,27,'blue'],[-12,29,'red'],[-2,28,'yellow'],[10,30,'blue'],[20,27,'red']])if(ground(S.X+u,S.Z+v)>.6)k.umbrella(S.on(u,v),0,0,c)
  {let v=20;while(ground(S.X-28,S.Z+v)>1&&v<60)v++;const f=S.big(-28,v+13,0,-S.Y);k.plate(f,'wood',0,1.3,0,2.6,34,.14);for(let i=0;i<10;i++)for(const s of [-1,1])k.stick(f,'plank',[s*1.2,-6,-16+i*3.6],[s*1.2,i%2?1.3:2.2,-16+i*3.6],.12,7);k.plate(f,'wood',0,1.3,18.5,8,5,.14);k.boat(S.big(-32,v+22,.1,-S.Y),0,-.25,0,0,9,'white');k.boat(S.big(-24,v+10,3.2,-S.Y),0,-.2,0,0,6,'red',false);S.loot(-28,v+31,1.4-S.Y);S.guard(-28,v+20,1.35-S.Y)}
  k.car(S.small(12,-14),0,0,1.3,'white');k.car(S.small(27,-15),0,0,.2,'rust',true);k.sandbags(S.small(9,2),0,0,.2,3);k.sandbags(S.small(-16,1),0,0,-.2,3);for(const [u,v] of [[-16,14],[16,13],[10,-3]])k.lampPost(S.small(u,v),0,0,PI,4.4)
  for(const [u,v,y] of [[-8,-10,.25],[2,-10,3.4],[-10,-10,6.5],[20,-6,.25],[20,-4,3.4],[-32,-9,.25],[-22,8,.05]])S.loot(u,v,y);for(const [u,v] of [[-10,0],[4,1],[12,8],[-20,3],[-26,-6],[24,12]])S.guard(u,v);S.guard(-6,-9,12.6);S.guard(20,-6,9.5)
  S.close()
 }
 const can0=(q,x,n)=>{for(let i=0;i<n;i++){k.can(q,'plank',x,0,.95,.05,.7,6);k.can(q,'red',x,.7,.95,.2,.07,12)}}

 // ---------- Cape Lantern
 let beam=null
 function light(){
  const S=named('light'),f=S.big(2,0),n=6,h=3.5,r0=4.4,r1=3.1
  k.can(f,'concrete',0,-.5,0,5.6,.75,26);k.deck(f,0,0,8.6,8.6,.25,.25,true)
  // White and red bands, a square stair winding up inside.
  for(let i=0;i<n;i++){const a=mix(r0,r1,i/n),b=mix(r0,r1,(i+1)/n),y=.25+i*h,o=mesh(f.g,new T.CylinderGeometry(b,a,h,28,1,true,i===0?.26:0,i===0?TAU-.52:TAU),k.twin(i%2?'red':'white'),0,y+h/2,0);void o;const m=14;for(let j=0;j<m;j++){const q=(j+.5)*TAU/m,R=(a+b)/2;if(i===0&&cos(q)>.95)continue;solid(f,R*sin(q),y+h/2,R*cos(q),2*R*Math.tan(PI/m)+.1,h,.24,q,'stone')}
   if(i===0){k.box(f,'white',0,y+2.9,r0-.1,2.6,1.3,.3);solid(f,0,y+2.95,r0-.1,2.4,1.1,.3);for(const s of [-1,1])k.box(f,'dark',s*1.12,y+1.15,r0,.2,2.3,.5)}
   const L=i%2?-1:1;k.flight(f,'steel',L*1.25,0,1.2,3.6,y,y+h,L);if(i<n-1){k.plate(f,'steel',-L*.75,y+h,0,2.7,3.9,.12);k.plate(f,'steel',L*1.25,y+h,L>0?-2.05:2.05,1.3,.5,.12)}}
  const Y=.25+n*h;k.plate(f,'steel',-.75-.0,Y,0,3.4,6.8,.2);k.plate(f,'steel',2.1,Y,L6(n),3,2.2,.2);k.can(f,'steel',0,Y-.35,0,4.4,.35,26,4.6)
  for(const s of [0,1,2,3]){const a=s*PI/2;const q=sub(f,4.3*sin(a),Y,4.3*cos(a),a);k.railing(q,[-4.3,0],[4.3,0],0,'white')}k.deck(f,0,3.6,8.6,1.6,Y);k.deck(f,0,-3.6,8.6,1.6,Y);k.deck(f,3.6,0,1.5,8.6,Y);k.deck(f,-3.6,0,1.5,8.6,Y)
  for(let i=0;i<8;i++){const a=i*TAU/8;k.stick(f,'dark',[2.1*sin(a),Y,2.1*cos(a)],[2.1*sin(a),Y+3.4,2.1*cos(a)],.05,5)}k.can(f,'pane',0,Y+.8,0,2.1,2.4,24);k.can(f,'lamp',0,Y+1.4,0,.5,1.2,16);k.can(f,'red',0,Y+3.4,0,2.5,1.5,24,.2);k.stick(f,'dark',[0,Y+4.8,0],[0,Y+6.4,0],.04)
  IsleView.claim(f.X,f.Z,5,5);beam={x:f.X,y:f.Y+Y+2,z:f.Z}
  k.block(S.big(-9,-4,PI/2),{w:8.6,d:6.6,n:1,wall:'white',trim:'red',roof:'tile'});k.block(S.big(-7,8.6,PI),{w:6,d:4.6,n:1,wall:'white',trim:'red',roof:'tile',use:'store'});k.boat(S.small(8,9,1.1),0,.1,0,0,6,'red');k.barrels(S.small(-2,-10),0,0,4);k.pallet(S.small(6,-9),0,0,0,.3,1)
  k.fence(S.big(0,0),[[-13,-13.5],[13.5,-13.5],[13.5,13.5],[2,13.5]],1.2)
  for(const [u,v,y] of [[-9,-4,.25],[-7,8.6,.25],[1.2,0,Y+.05],[5,-10,.1]])S.loot(u,v,y);for(const [u,v] of [[-3,3],[-5,-9],[8,3]])S.guard(u,v);S.guard(1,3.5,Y);S.close()
 }
 const L6=n=>n%2?-1.2:1.2

 // ---------- Crossroads Fuel
 function fuel(){
  const S=named('fuel');S.open(1,1,12,9);k.sheet(S.big(1,1),'tar',0,.03,0,24,18,8)
  {const f=S.big(2,4);k.box(f,'white',0,4.4,0,13,.6,7.4);k.box(f,'red',0,4.4,0,13.1,.22,7.5);solid(f,0,4.4,0,13,.6,7.4,0,'metal');k.deck(f,0,0,13,7.4,4.7);for(const x of [-4,4]){k.box(f,'white',x,2.1,0,.4,4.2,.4,true);k.box(f,'concrete',x,.12,0,1.4,.24,4.4);for(const z of [-1.3,1.3]){k.box(f,'red',x,1,z,.62,1.5,.9,true);k.box(f,'white',x,1.45,z+.46,.46,.4,.03);k.stick(f,'dark',[x+.34,1.5,z],[x+.4,.6,z+.3],.03,4)}for(const z of [-2,2])k.box(f,'lamp',x,4.08,z,1.4,.05,.3)}}
  k.block(S.big(1,-7.4,0),{w:12,d:6,n:1,wall:'white',trim:'red',shop:true,use:'store',sign:'CROSSROADS FUEL',signBack:'#a83226'})
  k.car(S.small(-1.6,4),0,0,.1,'blue');k.truck(S.small(9.4,8),0,0,1.2,'white',3);k.car(S.small(-10,-5),0,0,.6,'rust',true);k.barrels(S.small(9,-7),0,0,5);{const f=S.big(-10,8);for(const s of [-.8,.8])k.box(f,'steel',s,3,0,.16,6,.16);k.box(f,'white',0,5.4,0,2.8,2.4,.3);k.plaque(f,'FUEL\nOpen',0,5.4,.17,2.6,2.2,0,'#a83226');k.plaque(f,'FUEL\nOpen',0,5.4,-.17,2.6,2.2,PI,'#a83226');solid(f,0,1.5,0,1.8,3,.2)}
  S.loot(2,-7.4,.25);S.loot(-3,-7.6,.25);S.guard(5,0);S.guard(-6,1);S.guard(3,9);S.close()
 }

 // ---------- along the roads
 function roadside(){
  const S=site('road',ISLE.x,ISLE.z,0),height=(u,v)=>Isle.height(ISLE.x+u,ISLE.z+v)
  // Bridges first: the paved surface is laid on top of them afterwards.
  for(const b of Isle.bridges){
   const line=b.road.line,w=b.road.w+.9
   for(let i=b.from;i<b.to;i++){const [u,v,y]=line[i],[p,q,y2]=line[i+1],L=hypot(p-u,q-v),a=Math.atan2(p-u,q-v),f=S.big((u+p)/2,(v+q)/2,a,(y+y2)/2);tilt=-Math.atan2(y2-y,L);k.box(f,'concrete',0,-.55,0,w*2,.86,L+.25).rotation.x=tilt;solid(f,0,-.55,0,w*2,.8,L+.2,0,'stone');k.deck(f,0,0,w*2,L+.3,(y-y2)/2,(y2-y)/2)
    for(const s of [-1,1]){k.box(f,'concrete',s*(w-.18),.42,0,.32,.84,L+.2,true).rotation.x=tilt;k.box(f,'concrete',s*(w-.18),.86,0,.46,.12,L+.24).rotation.x=tilt}if(i%3===1)for(const s of [-1,1])k.box(f,'concrete',s*(w-1.4),-3.6,0,1,6,1.4,true);if(i%4===2)for(const s of [-1,1])k.lampPost(sub(f,s*(w-.3),.8,0,0),0,0,s>0?-PI/2:PI/2,4.6)}
  }
  // Power lines beside the main roads.
  for(const [id,side,off] of [['main',-1,3.2],['north',1,3.4],['south',1,3.2],['fort',-1,3]]){
   const r=Isle.lanes.find(l=>l.id===id),line=r.line;let last=null,run=0
   for(let i=2;i<line.length-2;i++){run+=3;if(run<33)continue;const [u,v]=line[i],[p,q]=line[i+1],L=hypot(p-u,q-v),nx=-(q-v)/L*side,nz=(p-u)/L*side,x=u+nx*(r.w+off),z=v+nz*(r.w+off),y=height(x,z),X=ISLE.x+x,Z=ISLE.z+z
    if(y<1.4||IsleView.busy(X,Z,1)||Isle.towns.some(t=>abs(x-t.u)<44&&abs(z-t.v)<48)||Isle.roadGap(X,Z)<1.2){last=null;run=20;continue}
    run=0;const a=Math.atan2(p-u,q-v),f=S.big(x,z,a,y);k.pole(f,0,0);if(last&&hypot(last.x-x,last.z-z)<52){const g=S.big((x+last.x)/2,(z+last.z)/2,0,0),mx=(x+last.x)/2,mz=(z+last.z)/2;for(const s of [-.9,-.35,.35,.9]){const A=[last.x+cos(last.a)*s-mx,last.y+7.7,last.z-sin(last.a)*s-mz],C=[x+cos(a)*s-mx,y+7.7,z-sin(a)*s-mz];let P=A;for(let j=1;j<=5;j++){const t=j/5,Q=[mix(A[0],C[0],t),mix(A[1],C[1],t)-1.5*4*t*(1-t),mix(A[2],C[2],t)];k.stick(g,'dark',P,Q,.013,3);P=Q}}}last={x,z,y,a}}
  }
  // Steel barriers where the ground falls away beside the road.
  for(const r of Isle.lanes){if(r.kind!=='tar')continue;const line=r.line;for(let i=1;i<line.length;i++){if(line[i][3]||line[i-1][3])continue;const [u,v]=line[i-1],[p,q]=line[i],L=hypot(p-u,q-v),a=Math.atan2(p-u,q-v);for(const s of [-1,1]){const nx=(q-v)/L*s,nz=-(p-u)/L*s,x=(u+p)/2+nx*(r.w+.8),z=(v+q)/2+nz*(r.w+.8),y=height(x,z);if(y-height(x+nx*8,z+nz*8)<3.1||IsleView.busy(ISLE.x+x,ISLE.z+z,.6)||Isle.roadGap(ISLE.x+x,ISLE.z+z)<.4||abs(v+77.5)<5&&abs(u-45)<40)continue;const f=S.small(x,z,a,y);k.box(f,'tinWhite',0,.62,0,.07,.3,L+.1);k.stick(f,'steel',[s*-.06,-.2,0],[s*-.06,.7,0],.05,5);solid(f,0,.45,0,.12,.9,L,0,'metal')}}}
  // Checkpoints, breakdowns and signs.
  const near=(id,t,side=0,turn=0)=>{const r=Isle.lanes.find(l=>l.id===id).line,i=clamp(Math.floor(r.length*t),1,r.length-2),[u,v]=r[i],[p,q]=r[i+1],L=hypot(p-u,q-v),a=Math.atan2(p-u,q-v),x=u-(q-v)/L*side,z=v+(p-u)/L*side;return S.small(x,z,a+turn,height(x,z))}
  for(const [id,t,kind] of [['main',.205,0],['north',.42,1],['south',.40,2],['fort',.55,0],['main',.70,1],['summit',.3,2],['coast',.55,1],['west',.5,2],['dam',.42,1],['south',.78,1]]){const f=near(id,t);if(kind===0){k.jersey(f,-1.6,0,0,1);k.jersey(f,2.6,-2.4,.1,1);k.sandbags(f,3.4,1.2,.2,2.6);k.barrels(f,-3.6,1.6,0,3);k.truck(f,-1.8,5.5,.4,'olive',1)}else if(kind===1){k.car(f,1.4,0,.7,'rust',true);k.car(f,-1.6,4.4,-.25,choose(['white','red','blue']))}else{k.truck(f,.8,0,1.1,'olive',2);k.pallet(f,-2.6,0,3,.4,1)}const p=k.world(f,0,0,0);posts.push({x:p.x+1.5,y:p.y,z:p.z-4,id:'road',face:null})}
  for(const [id,t,side,text] of [['main',.33,5.6,'MANGO CROSSING\nSanta Vela   ←   Airfield'],['north',.09,5.4,'NORTH ROAD\nQuarry  ·  Dam  ·  Lighthouse'],['south',.06,5.4,'BAY ROAD\nAirfield  ·  Coral Bay'],['fort',.04,4.9,'CAPE ROAD\nFort Anselm'],['summit',.03,4.8,'SUMMIT ROAD\nHalcyon Station'],['main',.93,5.6,'ORCHID FLATS\nPottery  ·  Cloth  ·  Tea'],['main',.03,5.6,'SANTA VELA\nPort Calder behind you']])k.roadSign(near(id,t,side,id==='main'?PI:0),text)
  // Wrecks and lookouts off the beaten track, each worth the walk.
  const off=(u,v,a,big)=>S.on(u,v,a,!big)
  {const f=off(-70,-196,.7,true);k.heli(f,0,0,0,'olive',true);k.rubble(f,2.6,-2,1.6,8,'olive');spots.push({x:f.X+3,y:f.Y,z:f.Z+2,id:'wild'})}
  {const f=off(-292,-6,1.9,true);k.plane(f,0,0,0,'white',{trim:'red',s:1.2,belly:true,lost:-1,pitch:.05});spots.push({x:f.X+3.4,y:ground(f.X+3.4,f.Z+3),z:f.Z+3,id:'wild'})}
  {const f=off(262,-52,.4,true);k.mast(f,0,0,34,2.2);k.box(f,'concrete',4,1.2,0,3,2.4,3,true);k.fence(f,[[-4,-4],[7,-4],[7,4],[-4,4],[-4,-1]]);spots.push({x:f.X+2,y:f.Y,z:f.Z+3,id:'wild'})}
  {const f=off(112,-300,.2,true);k.watch(f,0,0,0,6);k.sandbags(f,2.6,3,.4,3);spots.push({x:f.X-2,y:f.Y,z:f.Z+2,id:'wild'})}
  {const f=off(-196,280,.8,true);k.boat(f,0,.2,0,.2,14,'rust');k.barrels(f,4,2,0,4);spots.push({x:f.X+5,y:f.Y,z:f.Z-2,id:'wild'})}
  // A rope bridge over the gorge, below the dam.
  {let a=62,b=94;const v=-22;const y=Math.max(9,Math.min(height(56,v),height(98,v)));a=60;b=97;while(height(a,v)<y-.6&&a>46)a--;while(height(b,v)<y-.6&&b<112)b++;const L=b-a,n=Math.ceil(L/2.4),sag=t=>-1.9*4*t*(1-t),f=S.big((a+b)/2,v,0,0);for(let i=0;i<n;i++){const t=(i+.5)/n,x=(t-.5)*L,l=L/n,g=sub(f,x,y+sag(t),0,-PI/2);const y0=sag(i/n)-sag(t),y1=sag((i+1)/n)-sag(t);k.deck(g,0,0,1.7,l+.06,y1,y0);for(let j=0;j<6;j++){const o=k.box(g,'wood',0,mix(y1,y0,(j+.5)/6)-.05,-l/2+(j+.5)*l/6,1.6,.06,l/6-.07);void o}for(const s of [-1,1]){k.stick(g,'plank',[s*.85,y0+1,l/2],[s*.85,y1+1,-l/2],.03,4);k.stick(g,'plank',[s*.85,y0-.04,l/2],[s*.85,y1-.04,-l/2],.035,4);k.stick(g,'plank',[s*.85,y0,l/2],[s*.85,y0+1,l/2],.018,4)}solid(g,-.92,.5,0,.08,1,l,0,'rope').see=true;solid(g,.92,.5,0,.08,1,l,0,'rope').see=true}for(const e of [a,b])for(const s of [-1,1]){k.stick(f,'plank',[e-(a+b)/2,y-1.5,s*.95],[e-(a+b)/2,y+1.7,s*.95],.14,8)}}
  S.close()
 }

 // ---------- everything, once
 // ---------- The two villages. Their streets, shops and homes come from
 // townPlan.js; what is added here gives each one a skyline and somewhere to go.
 const clockFace=(f,x,y,z,a=0,r=.95)=>{const g=sub(f,x,y,z,a),t=canvasTex(256,256,(p,W)=>{p.fillStyle='#f6efd9';p.beginPath();p.arc(W/2,W/2,W/2-4,0,TAU);p.fill();p.lineWidth=12;p.strokeStyle='#3b2c20';p.stroke();for(let i=0;i<12;i++){p.save();p.translate(W/2,W/2);p.rotate(i*TAU/12);p.fillStyle='#2b2018';p.fillRect(-5,-W/2+18,10,i%3?18:32);p.restore()}p.lineCap='round';p.lineWidth=11;p.beginPath();p.moveTo(W/2,W/2);p.lineTo(W/2-52,W/2-28);p.stroke();p.lineWidth=7;p.beginPath();p.moveTo(W/2,W/2);p.lineTo(W/2+32,W/2-88);p.stroke()});mesh(g.g,new T.CircleGeometry(r,28),std(0xffffff,{map:t,roughness:.7}),0,0,0)}
 function gate(S,u,v,a,text,back,w=9){ // an arch over the road in, high enough for a truck
  const f=S.big(u,v,a,ground(S.X+u,S.Z+v)-S.Y);S.open(u,v,w/2+2.6,5,a,'grass')
  for(const s of [-1,1]){const x=s*w/2;k.box(f,'plaster',x,2.2,0,1.1,5.2,1.1);solid(f,x,2.4,0,1.1,5,1.1,0,'stone');k.box(f,'fort',x,.3,0,1.4,1.4,1.4);roof(f,'tile','side',x-.95,x+.95,-.95,.95,4.8,.7);const l=k.box(f,'lamp',x,3.6,.62,.26,.42,.16);void l}
  k.box(f,'plank',0,4.35,0,w-1,.34,.34);k.box(f,'plank',0,5.35,0,w-1,.26,.3);for(const s of [-1,1])k.plaque(f,text,0,4.85,s*.2,min(w-1.6,6.4),.78,s>0?0:PI,back)
  for(let i=0;i<7;i++)k.can(f,i%2?'sail':'red',(i-3)*(w-2)/7,3.98,0,.16,.34,8,.12)
 }
 function mango(){
  const t=Isle.towns[0],S=site('mango',ISLE.x+t.u,ISLE.z+t.v,t.y)
  // Town hall on the north side: arcade, balcony, and a clock tower you can climb.
  {const f=S.big(0,-39),b=k.block(f,{backdoor:false,w:17,d:9,n:2,wall:'sun',trim:'white',roof:'tile',rise:3,front:5,balcony:true,rail:'white',use:'office',sign:'TOWN HALL',signBack:'#7a2f1d',h:3.4});void b
   for(let i=0;i<6;i++){const x=-7.5+i*3;k.can(f,'white',x,0,6.3,.24,3.5,14,.2);solid(f,x,1.7,6.3,.4,3.4,.4,0,'stone')}k.box(f,'white',0,3.55,5.7,16.4,.2,1.6)
   const g=S.big(12.2,-39),H=13.2,w=4.4;for(const [x,z,a,open] of [[0,w/2,0,1],[0,-w/2,PI,0],[w/2,0,PI/2,0],[-w/2,0,-PI/2,0]])for(const [lo,hi,hole] of [[0,3.4,open?[0,1.3,.1,2.4,null]:null],[3.4,7.4,[0,1,4.4,5.8,'sash']],[7.4,H,[0,1,8.2,9.6,'sash']]])wall(g,k.mat('sun'),x,z,a,w,lo,hi,hole?[hole]:[],'white',.26)
   for(const s of [-1,1])k.box(g,'white',s*.72,1.25,w/2+.08,.16,2.5,.34);k.box(g,'white',0,2.5,w/2+.08,1.7,.18,.4)
   k.deck(g,0,0,w,w,.12,.12,true);for(let q=0;q<4;q++){const s=q%2?-1:1,y=q*3.3+.12;k.flight(g,'plank',s*1.2,0,1.05,2.9,y,y+3.3,q%2?-1:1,false);k.plate(g,'plank',0,y+3.3,(q%2?1:-1)*1.75,w-.4,.8,.14)}
   k.plate(g,'concrete',.8,H+.12,0,w-1.6,w,.2);for(const [a,x,z] of [[0,0,w/2],[PI,0,-w/2],[PI/2,w/2,0],[-PI/2,-w/2,0]]){const e=sub(g,x,0,z,a);k.box(e,'white',0,H-.1,.1,w+.5,.3,.3);clockFace(e,0,11.4,.16);k.box(e,'white',0,H+.55,0,w,.9,.2);solid(e,0,H+.55,0,w,.9,.2,0,'stone')}
   for(const s of [-1,1])for(const q of [-1,1])k.box(g,'white',s*(w/2-.2),H+1.9,q*(w/2-.2),.36,3.6,.36);roof(g,'tile','hip',-w/2-.5,w/2+.5,-w/2-.5,w/2+.5,H+3.6,2.3);k.can(g,'brass',0,H+2.2,0,.55,.8,18,.3);IsleView.claim(g.X,g.Z,w/2+.4,w/2+.4)
   S.loot(12.2,-37.6,.15);S.loot(-3,-39,.25);S.loot(2,-39.6,3.65)}
  S.open(3,-33,15,6,0,'grass');S.open(20,44,6,10,0,'grass')
  // The hall stands at the brow of the village ground: a stone terrace carries its back half.
  {const f=S.big(3.4,-40.4);k.box(f,'fort',0,-2.2,0,25,4.3,13.4);solid(f,0,-2.25,0,25,4.3,13.4,0,'stone')}
  // School and its bell, football ground, and rows of mango trees.
  {const f=S.on(24,45,-PI/2,false);k.block(f,{w:15,d:8,n:2,wall:'mint',trim:'white',roof:'tinRed',rise:2.2,front:6,sign:'MANGO CROSSING SCHOOL',signBack:'#1d4b3a',use:'office',awning:'tinGreen'});const g=S.on(17.2,37);for(const s of [-1,1])k.stick(g,'plank',[s*.8,0,0],[s*.8,2.7,0],.08);k.box(g,'plank',0,2.7,0,2.1,.16,.2);k.can(g,'brass',0,2.05,0,.3,.42,14,.14);S.loot(24,45,.25);S.loot(25,43,3.35)}
  {const U=-8,V=46,w=17,d=11.5;S.open(U,V,w+1,d+1,0,'clear');const at=(u,v)=>S.on(U+u,V+v,0,false)
   for(const [u,v,a,b] of [[0,-d,w*2,.12],[0,d,w*2,.12],[-w,0,.12,d*2],[w,0,.12,d*2],[0,0,.12,d*2],[-w+4,-5,.1,.1]]){const long=max(a,b),n=Math.ceil(long/3);for(let i=0;i<n;i++){const q=(i+.5)/n*long-long/2,X=a>b?u+q:u,Z=a>b?v:v+q;k.box(at(X,Z),'white',0,.035,0,a>b?long/n:.12,.03,a>b?.12:long/n)}}
   for(let i=0;i<20;i++){const a=i*TAU/20;k.box(at(3.6*cos(a),3.6*sin(a)),'white',0,.035,0,1.14,.03,.1,false,-a+PI/2)}
   for(const s of [-1,1]){const f=S.on(U+s*w,V,s>0?-PI/2:PI/2,false);for(const x of [-2.4,2.4]){k.stick(f,'white',[x,0,0],[x,2.3,0],.06,8);k.stick(f,'white',[x,2.3,0],[x,0,-1.5],.035);solid(f,x,1.1,0,.14,2.2,.14,0,'metal')}k.stick(f,'white',[-2.4,2.3,0],[2.4,2.3,0],.06,8);k.box(f,'mesh',0,1.15,-1.2,4.8,2.3,.02).rotation.x=.5}
   for(const s of [-1,1]){const f=S.on(U,V+s*(d+2.6),s>0?PI:0,false);for(let i=0;i<3;i++){k.box(f,'plank',0,.42+i*.42,-i*.75,12,.1,.6);solid(f,0,.24+i*.21,-i*.75,12,.42+i*.42,.6);for(const x of [-5,0,5])k.box(f,'steel',x,.2+i*.2,-i*.75,.1,.42+i*.42,.5)}k.deck(f,0,0,12,.6,.47);k.deck(f,0,-.75,12,.6,.89);k.deck(f,0,-1.5,12,.6,1.31)}
   for(const [u,v,a] of [[-w-1,-d-1,.8],[w+1,-d-1,-.8],[-w-1,d+1,2.4],[w+1,d+1,-2.4]])k.lampPost(S.on(U+u,V+v),0,0,a,7.4)
   {const o=mesh(S.on(U+2,V+1).g,new T.IcosahedronGeometry(.13,2),k.mat('white'),0,.13,0);void o}}
  gate(S,-33.5,-1,PI/2,'MANGO CROSSING','#7a3b16');gate(S,34.4,-4.6,PI/2+.1,'MANGO CROSSING','#7a3b16')
  // A covered fruit market between the hall and the square.
  for(const [i,u] of [-13,-7.6,7.4].entries()){const f=S.on(u-1,-31.4,0,false),c=['red','tinBlue','yellow'][i];for(const s of [-1,1])for(const q of [-1,1])k.stick(f,'plank',[s*1.9,0,q*1.1],[s*1.9,2.5,q*1.1],.06);for(let j=0;j<6;j++){const x=(j-2.5)*.72;slab(f,k.mat(j%2?'sail':c),[x-.36,2.9,-.1],[x+.36,2.9,-.1],[x+.36,2.4,1.7],[x-.36,2.4,1.7],.03);slab(f,k.mat(j%2?'sail':c),[x+.36,2.9,-.1],[x-.36,2.9,-.1],[x-.36,2.4,-1.7],[x+.36,2.4,-1.7],.03)}
   k.box(f,'plank',0,.85,.7,3.7,.1,1);solid(f,0,.45,.7,3.7,.9,1);for(let j=0;j<4;j++){const x=-1.35+j*.9;k.box(f,'wood',x,.98,.7,.78,.18,.8);for(let n=0;n<9;n++){const o=mesh(f.g,new T.IcosahedronGeometry(.1,1),k.mat(['yellow','red','green','tinOrange'][(j+i)%4]),x-.24+(n%3)*.24,1.1,.46+Math.floor(n/3)*.24);void o}}}
  S.close()
 }
 function orchid(){
  const t=Isle.towns[1],S=site('orchid',ISLE.x+t.u,ISLE.z+t.v,t.y)
  // The pagoda: four floors, a stair to the top, and the best view in the west.
  S.open(-24,-38,10,11,0,'clear');S.open(-8,-37,9,7,0,'grass')
  {const f=S.on(-24,-39.5,0,false);let y=0,w=9.4;k.box(f,'fort',0,-.3,0,12.4,1.3,12.4);k.deck(f,0,0,12.4,12.4,.35,.35,true);k.box(f,'fort',0,.05,6.7,3,.36,1.2)
   const b=k.block(sub(f,0,.17,0),{w:7.6,d:7.6,n:4,wall:'red2',trim:'dark',h:3,front:2,back:2,side:2,use:'home',sign:'ORCHID PAGODA',signBack:'#3a1420'});y=.17+.18
   for(let i=1;i<=4;i++){const Y=y+i*3-.2,o=7.6/2+1.5-i*.1,q=3.8;for(const a of [0,PI/2,PI,-PI/2]){const e=sub(f,0,Y,0,a);slab(e,k.mat(i%2?'tinGreen':'tinGreen'),[-q,.55,q],[q,.55,q],[o+.1,-.12,o],[-o-.1,-.12,o],.09);k.stick(e,'red',[-o,-.16,o],[o,-.16,o],.07);for(const s of [-1,1])k.stick(e,'brass',[s*o,-.1,o],[s*(o+.42),.3,o+.42],.05)}}
   void b;void w
   {const e=sub(f,0,y+12,0);for(const s of [-1,1])for(const q of [-1,1]){k.box(e,'red',s*2.7,1.45,q*2.7,.26,2.9,.26)}roof(e,'tinGreen','hip',-4.3,4.3,-4.3,4.3,2.9,2.4);k.can(e,'brass',0,5.1,0,.14,2.6,10,.02);for(let i=0;i<4;i++)k.can(e,'brass',0,5.6+i*.4,0,.34-i*.06,.08,16)}
   for(const [x,z] of [[-5.4,7.4],[5.4,7.4]]){k.can(f,'fort',x,0,z,.42,1.1,8,.3);k.box(f,'lamp',x,1.35,z,.44,.5,.44);roof(f,'stone','hip',x-.5,x+.5,z-.5,z+.5,1.6,.36);solid(f,x,.8,z,.6,1.6,.6)}
   S.loot(-24,-39,.6);S.loot(-23,-40,6.5);S.loot(-24.6,-38.6,9.5)}
  // Orchid terraces, in bloom, and paddies at the foot of them.
  const BEDS=['pinkBed','whiteBed','violetBed','goldBed']
  for(let i=0;i<4;i++){const u=-301-t.u-i*9.5,L=27-i*3,Y=8.2-i*1.9-t.y
   if(i<3){S.open(u,0,4.4,L+.6,0,'clear');for(let r=0;r<5;r++){const f=S.big(u-3+r*1.5,0,0,Y);for(const [a,b] of [[-L,-1.4],[1.4,L]]){const g=new T.PlaneGeometry(b-a,.72),q=g.attributes.uv;for(let j=0;j<4;j++)q.setX(j,q.getX(j)*(b-a)/1.6);for(const s of [-.16,.16]){const o=mesh(f.g,g.clone().rotateY(PI/2).rotateZ(s*1.5),k.mat(BEDS[(r+i*2+(a>0?1:0))%4]),s,.36,(a+b)/2);o.castShadow=false}k.box(f,'soil',0,.03,(a+b)/2,.7,.12,b-a)}}}
   else{S.open(u,0,4.6,L+.6,0,'clear');const f=S.big(u,0,0,Y);k.box(f,'paddy',0,.03,0,8.2,.05,L*2);for(let r=0;r<9;r++){const g=new T.PlaneGeometry(L*2-1,.5),q=g.attributes.uv;for(let j=0;j<4;j++)q.setX(j,q.getX(j)*L*1.1);const o=mesh(f.g,g.rotateY(PI/2),k.mat('rice'),-3.6+r*.9,.28,0);o.castShadow=false}for(const z of [-L,-L/3,L/3,L])k.box(f,'soil',0,.08,z,8.6,.22,.5)}
   {const f=S.big(u-4.6,0,0,Y);for(let j=0;j<Math.round(L*2/2.6);j++){const z=-L+1.3+j*2.6;k.box(f,'fort',0,-.55,z,.42,1.5+.12*sin(j*3),2.56)}}}
  // Two glass houses, a gate at the north road, and boats drawn up below.
  for(const v of [-37,-27.5]){const f=S.on(17,v,PI/2,false),D=13;k.deck(f,0,0,6,D,.12,.12,true);k.box(f,'concrete',0,-.2,0,6.2,.6,D+.2);for(let i=0;i<=6;i++){const z=-D/2+i*D/6;for(const s of [-1,1]){k.stick(f,'white',[s*3,0,z],[s*3,2.4,z],.045,5);k.stick(f,'white',[s*3,2.4,z],[0,3.7,z],.045,5)}}k.stick(f,'white',[0,3.7,-D/2],[0,3.7,D/2],.05,5)
   for(const s of [-1,1]){k.box(f,'pane',s*3,1.25,0,.03,2.3,D);slab(f,k.mat('pane'),[s*3,2.4,-D/2],[s*3,2.4,D/2],[0,3.7,D/2],[0,3.7,-D/2],.02);for(let i=0;i<4;i++){k.box(f,'plank',s*1.7,.75,-4.6+i*3.1,1.5,.09,2.6);solid(f,s*1.7,.4,-4.6+i*3.1,1.5,.8,2.6);const g=new T.PlaneGeometry(2.4,.6);for(const q of [-.35,0,.35]){const o=mesh(f.g,g.clone().rotateY(PI/2),k.mat(BEDS[(i+(s>0?2:0))%4]),s*1.7+q,1.08,-4.6+i*3.1);o.castShadow=false}}}
   IsleView.claim(f.X,f.Z,3.2,D/2+.2,f.a);S.loot(17,v,.15)}
  gate(S,0,-41.5,0,'ORCHID FLATS','#5a1f45',7.4);gate(S,1,40.6,0,'ORCHID FLATS','#5a1f45',8.4)
  S.close()
 }

 function build(){
  if(built)return;built=true;saved=seed;seed=90211
  const M=k.M;M.temple=TownKit.mat('stone').clone();M.temple.color.multiplyScalar(2.1);M.fort=TownKit.mat('stone').clone();M.fort.color.set(0xeadcbc).multiplyScalar(2.05);const bloom=(n,ink)=>{ // a strip of plants in flower, stems and all
   const t=canvasTex(256,128,(p,W,H)=>{p.clearRect(0,0,W,H);for(let i=0;i<70;i++){const x=rnd()*W,h=rand(50,112),v=rnd()*46;p.strokeStyle=`rgb(${58+v},${104+v},${44+v*.6})`;p.lineWidth=rand(2.5,6);p.beginPath();p.moveTo(x,H);p.quadraticCurveTo(x+rand(-9,9),H-h*.5,x+rand(-15,15),H-h);p.stroke()}
    if(ink)for(let i=0;i<62;i++){const x=rnd()*W,y=rand(12,66),r=rand(5,10);for(const o of [0,W,-W]){p.fillStyle=ink;for(let q=0;q<5;q++){const a=q*TAU/5+i;p.beginPath();p.ellipse(x+o+r*.62*cos(a),y+r*.62*sin(a),r*.6,r*.42,a,0,TAU);p.fill()}p.fillStyle='#fff3b0';p.beginPath();p.arc(x+o,y,r*.24,0,TAU);p.fill()}}});t.wrapS=T.RepeatWrapping;t.anisotropy=8
   M[n]=new T.MeshStandardMaterial({map:t,alphaTest:.4,side:T.DoubleSide,roughness:.85})};bloom('pinkBed','#f0529f');bloom('whiteBed','#fbf6f2');bloom('violetBed','#8c55dd');bloom('goldBed','#f5b821');bloom('rice','');M.paddy=std(0x6f9c98,{roughness:.08,metalness:.1});M.red2=TownKit.mat('red');M.green2=k.mat('olive')
  for(const f of [harbour,city,airfield,dam,quarry,station,fort,temple,stilts,farm,mill,resort,light,fuel,mango,orchid,roadside]){try{f()}catch(e){console.error('Island site '+f.name+': '+e.stack)}}
  const water=flat(0xd8f4fa,{map:fall.material.map,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false});for(const o of jets){o.material=water;o.renderOrder=2;IsleView.root?.add(o);if(!o.parent)scene.add(o)}
  seed=saved
 }
 return {build,spots,posts,made,get beam(){return beam},jets}
})()
