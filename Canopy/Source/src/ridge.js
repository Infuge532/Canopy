// Mission 2, The Man on the Ridge. A stretch of far jungle (world x around 230)
// becomes Red Ridge while the mission runs: a supply camp, a climb, a rope bridge
// that comes down, the river under it, a searchlight tower, a sniper ledge and a
// hilltop signal station ringed by jungle. Soldiers use the shared rival
// roster, aim, damage and ragdolls. Companions draw fire but cannot die.
const Ridge=(()=>{
 const X0=230,DECK=20,HILL=23,HUT={x:X0,z:-84,w:8,d:7,y:HILL+.14}
 const START=104,CAMP=76,SEND=75
 const ids=['r-camp','r-climb','r-bridge','r-ravine','r-lamp','r-duel','r-station','r-hold','r-assault','r-dawn']
 const past=(s,id)=>s.index>=ids.indexOf(id)
 const holding=id=>id==='r-hold'||id==='r-assault'
 // Angles run round the station from south (0) through east (+) to north (PI).
 const battles={
  'r-hold':[{at:9,n:8,arcs:[1.2],line:'east'},{at:40,n:14,arcs:[-1.25,1.35,2.75],line:'sides'}],
  'r-assault':[{at:3,n:12,arcs:[-1.2,-2.5],line:'west'},{at:36,n:14,arcs:[1.15,2.7,-1.5],line:'smoke',smoke:true},{at:72,n:12,arcs:[2.35,-2.35,1.1],line:'major',boss:true}]}
 const TOTAL=id=>(battles[id]||[]).reduce((n,w)=>n+w.n,0)
 const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
 const away=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const at=(u,z,up=0)=>new V(X0+u,stairY(X0+u,z)+up,z)

 // --- land -----------------------------------------------------------------
 const knots=[[-200,16.5],[-43,16.5],[-30,20.5],[-8.6,20.5],[8.6,DECK],[16,DECK],[30,14.4],[36,14],[56,8],[200,8]]
 function grade(z){
  let i=1;while(i<knots.length-1&&knots[i][0]<z)i++
  const [a,p]=knots[i-1],[b,q]=knots[i]
  return mix(p,q,smooth((z-a)/(b-a))*.35+clamp((z-a)/(b-a))*.65)
 }
 const bend=z=>6.5*sin((z-12)*.105)*smooth((z-12)/9)
 const half=z=>z>19?2.7+10.6*smooth((15.5-abs(z-CAMP))/5):z>-9?mix(8,2.7,smooth((z-13)/6)):z>-30?11:17
 const hill=(u,z)=>hypot(u,z+79)
 const ravine=(u,z)=>1-smooth((abs(z+.7*sin(u*.33)+.3*sin(u*.9))-6.3)/2)
 const towers=[[-11,-61.5,3.6],[11,-62.5,3.6],[6.2,-14.5,4.2]]
 const perch=(x,z)=>towers.some(([a,b])=>abs(x-X0-a)<1.5&&abs(z-b)<1.5)
 const stream=u=>-.7*sin(u*.33)-.3*sin(u*.9)
 const ledge=[[-5.2,-27.2],[-1.7,-28],[1.9,-28],[5.3,-27.3]]
 function height(x,z,level){
  const u=x-X0
  if(abs(u)>62||z>138||z<-146)return level
  const w=smooth((62-abs(u))/12)*smooth((138-z)/14)*smooth((z+146)/14)
  const bump=.16*sin(x*.7+z*.31)+.11*sin(z*.9-x*.43)
  const rock=1.5*sin(x*.31+z*.17)+1.1*sin(z*.43-x*.21)+.5*sin(x*.9+z*.7)
  // A cut path between rock shoulders.
  const d=abs(u-bend(z))-half(z)
  let path=grade(z)+bump*smooth((d+3)/3)+smooth(d/6.5)*(6.2+rock)
  // A round hill, ringed by higher ground.
  const r=hill(u,z)
  const knoll=HILL-6.6*smooth((r-18)/15)+bump*smooth((r-13)/6)+smooth((r-44)/10)*(7+rock)
  let h=mix(path,knoll,smooth((-40-z)/9))
  h=mix(h,5.5+.16*sin(x*.6)+.1*sin(x*1.7+z*2.1)-.5*(1-smooth((abs(z-stream(u))-.6)/1.9)),abs(z)<11?ravine(u,z):0)
  return mix(level,h,w)
 }
 // Trees need elbow room. Grass may grow everywhere but the worn path and huts.
 function roomy(x,z,r){
  const u=x-X0
  if(abs(u)>62||z>138||z<-146)return false
  if(abs(z)<10.5&&r>.2)return true
  const d=abs(u-bend(z))-half(z),h=hill(u,z)
  if(z<-40){
   if(abs(u)<HUT.w/2+.8+r&&abs(z-HUT.z)<HUT.d/2+.9+r)return true
   if(r<.2)return false
   return h<21+r||abs(u)<15&&z>-66||r>=.6&&h<35&&hash(Math.round(x*3)+Math.round(z*7))<.55
  }
  if(z>60&&z<92){if(r<.2)return hypot(u-bend(CAMP),z-CAMP)<9.5||abs(u-bend(z))<1.1;return d<.9+r}
  if(r<.2)return z>14&&d<-1.75
  return d<(z>19?.9:.3)+r
 }
 // Where extra jungle grows: 1 beside the route, 2 in the ring the soldiers use.
 function wild(x,z){
  const u=x-X0,r=hill(u,z)
  if(abs(u)>50||z>124||z<-130)return 0
  if(z<-42)return abs(u)<15&&z>-66||towers.some(([a,b])=>hypot(u-a,z-b)<3.1)||r<21||r>48?0:2
  if(abs(z)<11)return 0
  const d=abs(u-bend(z))-half(z)
  return d>1.1&&d<12&&(z>14||z<-10)?1:0
 }
 let broken=false
 const SAG=.62
 function deck(x,z,feet=Infinity){
  if(feet===-Infinity)feet=Infinity
  const u=x-X0
  if(!broken&&abs(u)<1.02&&abs(z)<=9){
   const y=mix(DECK+.1,20.6,(9-z)/18)-SAG*(1-(z/9)**2)
   if(feet>y-1.1)return y
   return
  }
  if(abs(u)<HUT.w/2&&abs(z-HUT.z)<HUT.d/2)return HUT.y
  for(const [a,b,h] of towers)if(abs(u-a)<1.35&&abs(z-b)<1.35){
   const y=ground(X0+a,b)+h
   if(feet>y-1.1)return y
  }
 }
 const sites=[{name:'Supply Camp',x:X0,z:CAMP},{name:'Red Ridge',x:X0,z:34},{name:'Rope Bridge',x:X0,z:0},{name:'Searchlight',x:X0+6.2,z:-14.5},{name:'Sniper Ledge',x:X0,z:-26},{name:'Signal Station',x:X0,z:-84}]
 // Night at first. The sun comes up while Elias explains the machine.
 let sky=-.085,wantSky=-.085
 function light(weather){
  setBasinLight(sky)
  const night=smooth((.01-sky)/.07)
  // Moonlight: keep silhouettes readable without turning the night into day.
  for(const {light:l} of basinLighting.lights)l.intensity*=1+1.05*night
  scene.environmentIntensity*=1+1.25*night
  scene.fog.density=mix(.0115,.0135,night)+weather*.0035
 }
 const land={height,clear:roomy,deck,light,sites,wild,perch,near:(x,z)=>abs(x-X0)<70&&z>-150&&z<140,road:()=>99}
 let active=false
 function arm(on){
  on=!!on
  if(on===active)return
  active=on;ridgeLand=on?land:null;sky=wantSky=-.085
  if(on)TrailNavigation.area(X0-46,-126,185,481);else TrailNavigation.area()
 }

 // --- scenery --------------------------------------------------------------
 let bridge=[],debris,rails=[],railDesc=[],river,riverMap,fireSpots=[],fireGlow,flareGlow,flareLamp,ladderUp,officerSet,sashSprites=[]
 let root,door,lamp,beam,pool,spot,room,antenna,plans,plateProp,antennaGlow,paperMap,glints=[],built=[]
 const solidsOf=[]
 // Collision is listed once and raised again every time the mission starts.
 const wall=(x,y,z,w,h,d,angle=0,m='wood')=>solidsOf.push([x,y,z,w,h,d,angle,m])
 function slab(g,m,x,y,z,w,h,d,angle=0,solid=true,kind='wood'){
  part(g,m,x,y,z,w,h,d,angle)
  if(solid)wall(g.position.x+x,g.position.y+y,g.position.z+z,w,h,d,angle,kind)
 }
 function bags(g,x,z,angle,len,rows=4){
  const n=Math.max(2,Math.round(len/.62))
  let base=Infinity
  for(const k of [-1,0,1])base=min(base,ground(x+k*len*.5*cos(angle),z-k*len*.5*sin(angle)))
  for(let row=0;row<rows;row++){
   const count=row%2?n-1:n
   for(let i=0;i<count;i++){
    const u=-len/2+.31+(row%2?.31:0)+i*(len-.62)/Math.max(1,n-1)
    sandbag(g,x+u*cos(angle),base+.1+row*.225,z-u*sin(angle),angle)
   }
  }
  wall(x,base+rows*.1225,z,len,rows*.245,.5,angle,'sand')
 }
 function tower(g,u,z,h){
  const y=ground(X0+u,z),x=X0+u,top=y+h
  for(const a of [-1.1,1.1])for(const b of [-1.1,1.1]){
   part(g,splitWood,x+a,y+(h+2.1)/2-.2,z+b,.16,h+2.5,.16)
   wall(x+a,y+h/2,z+b,.2,h,.2)
  }
  part(g,lumber,x,top-.06,z,2.7,.12,2.7);wall(x,top-.1,z,2.7,.16,2.7)
  for(const [a,b,w,d] of [[0,1.28,2.7,.09],[-.92,-1.28,.86,.09],[.92,-1.28,.86,.09],[1.28,0,.09,2.6],[-1.28,0,.09,2.6]]){
   part(g,lumber,x+a,top+.46,z+b,w,.92,d);wall(x+a,top+.46,z+b,w,.92,d)
  }
  const base=z-1.98
  rungs(g,Ladders.add({foot:new V(x,ground(x,base),base),head:new V(x,top+.02,z-1.6),step:new V(x,top,z-.72),reach:.8}),splitWood)
  part(g,iron,x,top+2.28,z,3.1,.07,3.1,0,false,.07)
 }
 // Side rails and rungs along a ladder's own line. The rails carry on past the top.
 function rungs(g,l,mat,w=.56,over=.95){
  const side=new V(-l.heading.z,0,l.heading.x),out=l.heading.clone().multiplyScalar(.3),n=Math.floor(l.len/.34)
  const at=(k,s)=>l.foot.clone().addScaledVector(l.dir,k).addScaledVector(side,s*w/2).add(out)
  for(const s of [-1,1])for(let k=0;k<l.len+over;k+=1.2)tube(g,mat,at(k-.05,s),at(Math.min(l.len+over,k+1.2),s),.034)
  for(let i=1;i<=n;i++)tube(g,mat,at(i*.34,-1),at(i*.34,1),.022)
 }
 // The cliff leans, so the ladder is laid along it and held clear of the rock.
 function cliffLadder(g){
  const x=X0-8,y=z=>ground(x,z)
  let a=-3,b
  while(y(a-.1)-y(-3)<.55&&a>-12)a-=.1
  for(b=a;y(b)<19.8&&b>-15;)b-=.1
  const low=y(a),high=y(b)
  let off=.1
  for(let i=0;i<=40;i++){const t=i/40;while(off<3&&y(mix(a,b,t)+off-.3)>mix(low,high,t)-.1)off+=.05}
  const foot=new V(x,y(a+off),a+off),head=new V(x,high+.05,b+off)
  ladderUp=Ladders.add({foot,head,step:new V(x,y(b-1),b-1),reach:1.1})
  rungs(g,ladderUp,std(0x8d7650,{roughness:1}))
  for(const s of [-.42,.42])part(g,splitWood,x+s,y(b-.5)+.4,b-.5,.13,1.1,.13)
 }
 function setBridge(down){
  broken=down
  for(const w of rails)TheatreWorld.remove(w)
  rails=down?[]:railDesc.map(d=>TheatreWorld.temporary(...d))
  hang(down?1:0);debris.visible=down
  TrailNavigation.reset()
 }
 // Both halves swing down from their own posts.
 function hang(k){for(const [i,b] of bridge.entries()){b.rotation.x=(i?1:-1)*1.16*k;b.updateMatrix();b.updateMatrixWorld(true)}}
 function build(){
  if(root)return
  const before=seed;seed=19441102
  root=new T.Group();root.name='Red Ridge';scene.add(root)
  const g=group(root)
  // Rope bridge: planks follow the same curve as the walking surface. Each half
  // is its own group, hinged at its posts.
  for(const s of [1,-1]){const b=group(root,X0,DECK+.1,9.1*s);b.userData.dynamic=true;bridge.push(b)}
  const span=z=>bridge[z>=0?0:1]
  for(let i=0;i<46;i++){
   const z=-8.85+i*17.7/45,y=deck(X0,z),b=span(z)
   part(b,i%3?lumber:splitWood,rand(-.03,.03),y-.045-b.position.y,z-b.position.z,1.72+rand(-.08,.08),.07,.31,rand(-.035,.035))
  }
  const rope=std(0x8d7650,{roughness:1})
  for(const s of [-1,1]){
   for(const up of [.5,1.02]){
    let last=null
    for(let i=0;i<=20;i++){
     const z=-9.3+i*18.6/20,p=new V(X0+s*.93,mix(DECK+.1,20.6,(9-z)/18)-SAG*(1-(clamp(z,-9,9)/9)**2)+up,z)
     if(last){const b=span((last.z+z)/2);tube(b,rope,last.clone().sub(b.position),p.clone().sub(b.position),.021)}
     last=p
     if(up>1&&i%2===0){const b=span(z),q=p.clone().sub(b.position);tube(b,rope,q,new V(q.x,q.y-1.04,q.z),.012)}
    }
   }
   for(const z of [-9.3,9.3]){const y=ground(X0+s*1,z);part(g,splitWood,X0+s*1,y+.62,z,.2,1.7,.2);wall(X0+s*1,y+.6,z,.22,1.5,.22)}
   // Low rails follow the sag: they stop feet, not bullets or sight.
   for(let i=0;i<9;i++){const z=-8.1+i*2.025;railDesc.push([X0+s*.99,deck(X0,z)+.2,z,.07,.95,2.1,0,'wood'])}
  }
  // What is left of it on the river bed.
  debris=group(root)
  for(let i=0;i<15;i++){const x=X0+rand(-3.4,3.4),z=rand(-3.6,3.6),o=part(debris,i%3?lumber:splitWood,x,ground(x,z)+.07,z,1.7,.07,.3,rand(0,PI));o.rotation.x=rand(-.14,.14)}
  for(const b of [...bridge,debris])consolidated(b)
  cliffLadder(g)
  for(const t of towers)tower(g,...t)
  // Cover on the near side of the bridge, then along the sniper ledge.
  for(const [u,z,a,n,rows] of [[-3.6,12.2,.15,2.2],[4.1,12.6,-.2,2.2],...ledge.map(([u,z],i)=>[u,z,(i-1.5)*-.09,2.1,6]),[-6.4,-18,.5,1.9],[5.1,-20,-.4,1.9],[-7.5,-44,.3,2.2],[6.4,-46,-.2,2.2],[-1,-50,0,2.1]])bags(g,X0+u,z,a,n,rows)
  // The ring of sandbags around the station, open where the path comes in.
  for(const a of [-2.35,-1.75,-1.15,-.55,.55,1.15,1.75,2.35])bags(g,X0+12.4*sin(a),-79+12.4*cos(a),a,3.4,5)
  const boxes=[[-2.8,-73.4,.3,1],[-3.6,-74.2,.9,.8],[5.2,-75.5,-.3,1],[-8.2,-80.5,.2,1],[8.4,-84,1.2,1],[-7,-26,.4,.9],[3.2,-58.5,.2,1]]
  for(const [u,z,a,s] of boxes){
   const y=ground(X0+u,z)
   prop(g,'old_military_crate',X0+u,y-.02,z,a,s);wall(X0+u,y+.4*s,z,.9*s,.82*s,.7*s,a)
  }
  hut(g)
  mast(g)
  consolidated(g)
  dress()
  // A crate by the fire holds the map in the last scene.
  plans=group(root,X0-.4,0,-72.6);plans.position.y=ground(plans.position.x,plans.position.z)
  const crate=campProps.old_military_crate.clone();crate.scale.set(1.35,1,1.2);plans.add(crate)
  plans.updateMatrixWorld(true)
  const size=new T.Box3().setFromObject(crate)
  const top=size.max.y-plans.position.y
  wall(plans.position.x,plans.position.y+top/2,plans.position.z,1.2,top,.85)
  paperMap=canvasTex(1024,720,drawMap)
  const sheet=mesh(plans,new T.PlaneGeometry(1.02,.72).rotateX(-PI/2),std(0xffffff,{map:paperMap,roughness:.92}),0,top+.012,0)
  sheet.receiveShadow=true
  plateProp=plate();plateProp.position.set(.3,top+.03,.08);plateProp.rotation.y=.4;plans.add(plateProp)
  door=group(root,HUT.x-.62,HUT.y,HUT.z+HUT.d/2)
  part(door,lumber,.62,1.04,0,1.22,2.06,.07)
  for(const y of [.35,1.7])part(door,iron,.6,y,.05,1.1,.07,.02)
  searchlight()
  officerSet=officerArt();officerSet.visible=false;root.add(officerSet)
  flareGlow=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff5a3c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));flareGlow.visible=false;root.add(flareGlow)
  flareLamp=new T.PointLight(0xff5638,0,95,1.1);root.add(flareLamp)
  for(let i=0;i<3;i++){
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xe9f4ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
   s.visible=false;root.add(s);glints.push(s)
  }
  room=new T.PointLight(0xffb765,0,11,1.6);room.position.set(HUT.x+1.1,HUT.y+1.95,HUT.z-1.2);root.add(room)
  root.visible=false
  seed=before
 }
 // Every area gets its own merged group, so the ones behind you are culled.
 function dress(){
  const zone=(name,fill)=>{const g=group(root);g.name=name;fill(RidgeKit.make(g,wall),g);consolidated(g)}
  const halo=s=>{root.add(s);sashSprites.push(s)}
  const fire=(x,z)=>{const f=campFlames(root);f.position.set(x,ground(x,z)+.04,z);f.scale.setScalar(1.15);fireSpots.push(new V(x,ground(x,z)+.75,z))}
  zone('Supply camp',(k,g)=>{
   const cx=X0+bend(CAMP),c=(u,w)=>[cx+u,CAMP+w]
   for(const [u,w,a,s] of [[-8.7,-4.2,PI/2,1],[-9,2.6,PI/2-.1,1],[8.9,-3.2,-PI/2,1.06],[8.8,3.6,-PI/2+.12,1],[-5.6,-9.4,.25,1]])k.tent(...c(u,w),a,s)
   k.pit(...c(0,.8));fire(...c(0,.8))
   k.bench(...c(-2.1,.9),PI/2+.1);k.bench(...c(2.2,.5),PI/2-.2);k.log(...c(.1,-1.6),.1,1.9,.19)
   k.table(...c(5.2,-6),.45);k.rack(...c(-3.2,-7.4),.3)
   k.stack(...c(6.3,7.6),.35);k.stack(...c(-7.2,7.4),-.5);k.crate(...c(6.9,-7.6),.9);k.crate(...c(-5.6,5.3),.2,.8)
   for(const [u,w,r,l] of [[8.6,8.2],[9.2,7.4,1],[8,9],[-9.6,-.8,1],[7.1,9.6,1,1]])k.drum(...c(u,w),!!r,!!l)
   k.laundry(...c(-6.2,-1),PI/2-.3,3.8);k.woodpile(...c(-3.7,4.9),.8);k.cart(...c(5.6,11),.6)
   k.wire(...c(-6.2,13.1),.08);k.wire(...c(7.4,13),-.12)
   for(const [u,w,a] of [[-3.7,12.1,.12],[3.8,11.9,-.1],[-4.4,-11.6,.1],[4.8,-11.2,-.2]])bags(g,...c(u,w),a,2.2,4)
   halo(k.lantern(...c(-2.7,10.3)));halo(k.lantern(...c(3.9,-7.6)));halo(k.lantern(...c(2.9,-11)))
   k.sign(...c(2.7,14.6),.1,'立入禁止')
  })
  zone('Trail',k=>{
   const t=(z,off)=>[X0+bend(z)+off,z]
   k.log(...t(97.6,-1.7),.12,2.7,.24);k.log(...t(99.4,2.9),1.2,3,.2);k.rock(...t(94.6,3.3),.9);k.rock(...t(101.5,-3.4),1.1)
   k.log(...t(57,3.2),1.35,3.4,.23);k.rock(...t(60.5,-3.1),.8);k.cart(...t(50.5,2.9),1.2);k.crate(...t(48.6,3.1),.4,.8);k.rock(...t(46,-3.2),1)
   k.log(...t(42.4,-2.9),1.7,3,.2);k.wire(...t(36,3.6),1.3,2.6);k.rock(...t(33,-3),.75);k.sign(...t(30.6,2.5),-.25,'赤尾根')
   k.crate(...t(27.2,2.5),.3);k.crate(...t(24.3,-2.6),1.1,.85);halo(k.lantern(...t(25.4,2.4)));k.log(...t(20.4,-3.2),1.2,2.6,.2)
   // The near bank of the ravine.
   k.stack(X0-6.6,12.8,.7);k.drum(X0+6.7,12.9);k.drum(X0+7.3,12.2,true);k.spool(X0+6.5,15.2,.5);k.rock(X0-7.2,16.4,1)
  })
  zone('River',k=>{
   const r=(u,z)=>[X0+u,stream(u)+z]
   for(const [u,z,s] of [[43.6,3.6,1.5],[35.5,-3.9,1.2],[33,3.4,.8],[30.6,4.6,1.4],[27.4,-4.4,1],[23.6,3.8,1.15],[12.7,-4.6,1.3],[9.4,4.3,1],[6.5,-4,.8],[2.4,4.7,1.25],[-1.8,-4.8,1.2],[-5.4,4.4,1.1],[-11,3.4,1.5],[-12.4,-3.4,1.4],[21.4,-2.3,.7],[5.2,2.4,.6],[38.4,2.4,.6],[-9.6,1.6,.6]])k.rock(...r(u,z),s)
   // Ledges break up the walls of the gorge.
   for(let i=0;i<30;i++){const e=i%2?1:-1,u=-18+2.2*i+1.4*hash(i);if(abs(u)<2||abs(u+8)<2.2&&e<0)continue;const lift=7.2+11*hash(i*3.3);let z=e*5.8;while(abs(z)<9.4&&ground(X0+u,z)<lift+.5)z+=e*.12;const s=1+1.5*hash(i*7.1);k.rock(X0+u,z+e*s*.62,s,i,lift)}
   // Log jams close both ends.
   for(const u of [46.5,-15.5]){for(let i=0;i<4;i++)k.log(X0+u+(i%2)*.7,[-3,-.9,1.4,3.1][i],PI/2+.3*(i%3-1),2.9,.3);k.rock(X0+u+.6,-3.6,1.8);k.rock(X0+u+.6,3.4,2);k.rock(X0+u+.8,0,1.5);wall(X0+u,8.4,0,1.2,7,17)}
   for(const [u,z,a,l] of [[40.2,-3.6,.4,3.2],[31.4,1.8,-.5,2.6],[25,-2.9,.9,2.8],[8,2.9,.3,3.4],[-4,-2.7,-.7,2.6]])k.log(...r(u,z),a,l,.19)
   k.tent(...r(17.6,-4.2),.15,.94);k.stack(...r(14.6,4),.2);k.crate(...r(19.8,3.9),.7);k.drum(...r(20.8,4.3),true);k.table(...r(12.2,3.7),.1)
   k.pit(...r(14.9,-2.9));fire(...r(14.9,-2.9));k.crate(...r(-4.2,-4.2),.3,.9);k.crate(...r(1,-4.3),.9,.85)
   halo(k.lantern(...r(20.6,-3.5)));halo(k.lantern(...r(4,3.7)));halo(k.lantern(...r(-6.4,-3.5),2.1))
  })
  zone('Ledge',k=>{
   const p=(u,z)=>[X0+u,z]
   k.tent(...p(-8.6,-20.4),PI/2-.1);k.tent(...p(-8.9,-33),PI/2+.1);k.stack(...p(8.7,-19.8),.3);k.crate(...p(9.2,-12.4),.5)
   k.spool(...p(8.8,-24),.8);k.drum(...p(9.2,-30));k.drum(...p(9.8,-29.2),true);k.drum(...p(8.8,-31.1),false,true)
   k.wire(...p(-6,-37.4),.15);k.wire(...p(6.2,-38.2),-.2);k.log(...p(4.6,-23),.5,2.6);k.rock(...p(-4.7,-22.4),.8);k.rock(...p(9.3,-35.6),1.2)
   k.bench(...p(2.6,-18.2),.4);k.table(...p(3.6,-20.6),.2);k.woodpile(...p(-5.4,-14.6),.5);halo(k.lantern(...p(-5.9,-12)));halo(k.lantern(...p(4.1,-16.9)))
   // Up to the station.
   k.wire(...p(-9.6,-50),.3);k.wire(...p(9.8,-52),-.3);k.log(...p(5.4,-54.4),.4,3,.22);k.rock(...p(-5.8,-56.6),1);k.rock(...p(12.6,-48),1.5);k.rock(...p(-12.8,-46),1.6)
   k.log(...p(-7.4,-42),.2,2.8);k.drum(...p(7.6,-58),true,true);k.crate(...p(-8.2,-59),.4,.9)
  })
  zone('Signal station',k=>{
   const p=(u,z)=>[X0+u,z]
   k.generator(...p(6.2,-88),.1);k.spool(...p(7.4,-85.4),.7);k.drum(...p(5.6,-89.8));k.drum(...p(6.3,-90.3),true)
   k.stack(...p(-6.6,-87),.5);k.stack(...p(-1.4,-91.5),-.1);k.rack(...p(-4.9,-81.6),PI/2);k.woodpile(...p(6.9,-79.4),.2)
   k.drum(...p(-7.4,-78));k.drum(...p(-8,-77.3),true);k.table(...p(6.8,-71.2),-.5);k.bench(...p(-5.4,-70.6),.6);k.stretcher(...p(-5.2,-74.6),.6)
   for(const [u,z] of [[3.4,-79.7],[-9.4,-74.6],[9.6,-76.4],[1.6,-92.6]])halo(k.lantern(...p(u,z)))
   // Wire outside the sandbags, with gaps wide enough to rush.
   for(const b of [-2.75,-2,-1.35,-.75,.8,1.45,2.1,2.8])k.wire(X0+17*sin(b),-79+17*cos(b),b,2.9)
   for(const b of [-2.4,-1.7,-1,1.1,1.8,2.45])k.log(X0+20*sin(b),-79+20*cos(b),b+.5,2.8,.21)
   // Cable from the generator to the mast and the hut.
   const line=[[6.2,-88],[4.9,-89],[3.6,-89.4]];for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i];k.pole(blackMetal,new V(X0+a,ground(X0+a,b)+.05,b),new V(X0+c,ground(X0+c,d)+.05,d),.018)}
  })
  fireGlow=new T.PointLight(0xff8a3c,0,17,1.5);root.add(fireGlow)
  // The river itself: shallow, with a slow current drawn into the texture.
  riverMap=canvasTex(256,512,(p,w,h)=>{p.fillStyle='#22383a';p.fillRect(0,0,w,h);for(let i=0;i<420;i++){p.strokeStyle='rgba('+(i%3?'150,185,180':'12,26,28')+','+(.05+.16*hash(i))+')';p.lineWidth=1+2*hash(i+7);const x=hash(i*3)*w,y=hash(i*5)*h,l=20+70*hash(i*9);for(const o of [0,-h]){p.beginPath();p.moveTo(x,y+o);p.bezierCurveTo(x+6,y+o+l*.3,x-6,y+o+l*.6,x+3*sin(i),y+o+l);p.stroke()}}})
  riverMap.wrapS=riverMap.wrapT=T.RepeatWrapping
  const geo=new T.PlaneGeometry(5.6,64,4,64).rotateX(-PI/2).rotateY(PI/2),v=geo.attributes.position,uv=geo.attributes.uv
  for(let i=0;i<v.count;i++){const u=v.getX(i)+15.5;uv.setXY(i,uv.getX(i)*1.3,u/9);v.setZ(i,v.getZ(i)+stream(u))}
  river=mesh(root,geo,std(0xffffff,{map:riverMap,roughness:.12,metalness:.05,transparent:true,opacity:.8}),X0+15.5,5.36,0);river.receiveShadow=true
 }
 // A peaked cap and a sword, carried along with whoever leads the last rush.
 function officerArt(){
  const g=new T.Group(),cap=group(g),blade=group(g),cloth=std(0x4c4a33,{map:fabric,roughness:.95}),red=std(0x8c1a14,{roughness:.9}),gold=std(0xc9a14a,{roughness:.35,metalness:.8})
  cap.name='cap';blade.name='sword'
  mesh(cap,new T.CylinderGeometry(.152,.132,.085,20),cloth,0,.03,0);mesh(cap,new T.CylinderGeometry(.136,.136,.03,20),red,0,-.015,0)
  const peak=mesh(cap,new T.CylinderGeometry(.15,.15,.012,20,1,false,PI-.95,1.9),blackMetal,0,-.028,-.035);peak.rotation.x=.16
  mesh(cap,new T.CylinderGeometry(.016,.016,.01,10).rotateX(PI/2),gold,0,.02,-.148)
  mesh(blade,new T.BoxGeometry(.012,.74,.034),std(0xdfe6ea,{roughness:.16,metalness:.95}),0,.5,0);mesh(blade,new T.CylinderGeometry(.045,.045,.014,14),gold,0,.125,0);mesh(blade,new T.CylinderGeometry(.015,.016,.24,8),red,0,0,0)
  g.traverse(o=>{if(o.isMesh)o.castShadow=true})
  return g
 }
 function wearOfficer(a,raised=0,officerKit=officerSet){
  if(!a?.root.visible||a.hp<=0&&!raised){officerKit.visible=false;return}
  officerKit.visible=true
  const cap=officerKit.getObjectByName('cap'),blade=officerKit.getObjectByName('sword'),turn=new T.Quaternion().setFromAxisAngle(upAxis,a.root.rotation.y)
  const head=a.head.getWorldPosition(new V()),top=a.crown?a.crown.getWorldPosition(new V()):head.clone().add(new V(0,.2,0)),axis=top.sub(head).normalize()
  cap.position.copy(head).addScaledVector(axis,.205);cap.quaternion.setFromUnitVectors(upAxis,axis).multiply(turn)
  const hand=a.joints.find(j=>j[3]===1)[2].getWorldPosition(new V()),hip=a.hips.getWorldPosition(new V()).add(new V(-.2,-.02,.02).applyQuaternion(turn))
  blade.position.lerpVectors(hip,hand,raised)
  blade.quaternion.copy(turn).multiply(new T.Quaternion().setFromEuler(new T.Euler(mix(-2.3,-.35,raised),0,mix(.1,-.1,raised))))
 }
 // Merge the static boards by material and let bullets mark them.
 function consolidated(g){
  const n=structures.length
  consolidate(g)
  // Out of the valley's distance culling: that one measures from the old map.
  forts.splice(forts.indexOf(g),1);g.visible=true
  const fresh=structures.splice(n)
  built.push(...fresh)
  for(const m of fresh){m.geometry.computeBoundingBox();m.userData.extent=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)}
 }
 function hut(g){
  const {x,z,w,d,y}=HUT,H=2.65
  part(g,lumber,x,y-.11,z,w,.2,d)
  const n=z+d/2,s=z-d/2
  // Front wall with the doorway in the middle.
  for(const k of [-1,1])slab(g,lumber,x+k*(w/4+.32),y+H/2,n,w/2-.64,H,.12)
  part(g,lumber,x,y+2.38,n,1.3,.56,.12);wall(x,y+2.38,n,1.3,.56,.12)
  slab(g,lumber,x,y+H/2,s,w,H,.12)
  // Side walls with a long window each.
  for(const k of [-1,1]){
   const X=x+k*w/2
   slab(g,lumber,X,y+.5,z,.12,1,d)
   slab(g,lumber,X,y+2.3,z,.12,.7,d)
   for(const e of [-d/2+.35,d/2-.35])slab(g,lumber,X,y+1.47,z+e,.12,1,.7)
   part(g,splitWood,X,y+1.47,z,.09,1,.08)
  }
  for(const a of [-w/2,w/2])for(const b of [-d/2,d/2])part(g,splitWood,x+a,y+H/2-.1,z+b,.2,H+.3,.2)
  for(const k of [-1,1])part(g,iron,x+k*w/4,y+H+.36,z,w/2+.55,.06,d+1,0,false,-k*.17)
  part(g,splitWood,x,y+H+.67,z,.14,.12,d+1)
  wall(x,y+H+.3,z,w,.2,d)
  for(const b of [-1,1])part(g,lumber,x,y+H+.3,z+b*d/2,w*.72,.5,.08)
  // Radio bench on the back wall, shelf and a stool.
  slab(g,lumber,x,y+.79,s+.5,2.7,.07,.75);for(const a of [-1.25,1.25])part(g,splitWood,x+a,y+.38,s+.5,.09,.78,.6)
  wall(x,y+.4,s+.5,2.7,.8,.75)
  for(let i=0;i<9;i++)part(g,i%3?burlap:blackMetal,x-3.4+i*.16,y+1.62,s+.22,.11,.3,.22)
  part(g,lumber,x-2.8,y+1.45,s+.22,1.7,.05,.3)
  const radio=ObjectiveSite.inspect('radio');radio.scale.setScalar(1.25);radio.position.set(x+.05,y+.83,s+.42);radio.rotation.y=0;root.add(radio)
  const lantern=campProps.wooden_lantern_01.clone();lantern.position.set(x+1.05,y+.83,s+.5);root.add(lantern)
  const stool=campProps.wooden_stool_01.clone();stool.position.set(x,y,s+1.32);root.add(stool)
 }
 function mast(g){
  const x=X0+2.9,z=-89.6,y=ground(x,z)
  for(const a of [-.45,.45])for(const b of [-.45,.45])tube(g,iron,new V(x+a,y-.2,z+b),new V(x+a*.25,y+13,z+b*.25),.035)
  for(let i=0;i<10;i++){const k=1-.75*i/11,h=y+.8+i*1.24;tube(g,iron,new V(x-.45*k,h,z-.45*k),new V(x+.4*k,h+1.1,z+.4*k),.018);tube(g,iron,new V(x+.45*k,h,z-.45*k),new V(x-.4*k,h+1.1,z+.4*k),.018)}
  wall(x,y+1.5,z,1,3,1,0,'metal')
  antenna=new V(x,y+13.1,z)
  antennaGlow=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff3b22,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  antennaGlow.position.copy(antenna);antennaGlow.scale.setScalar(1.6);root.add(antennaGlow)
 }
 function plate(){
  const holes=p=>{for(let i=0;i<190;i++)if(hash(i*3.7)<.52){p.beginPath();p.arc(34+(i%19)*25,36+Math.floor(i/19)*23.5,6.2,0,TAU);p.fill()}}
  const map=canvasTex(512,288,(p,w,h)=>{p.fillStyle='#c79a43';p.fillRect(0,0,w,h);for(let i=0;i<500;i++){p.fillStyle=i%2?'#e6bd6333':'#7a551d33';p.fillRect(hash(i)*w,hash(i+9)*h,16,1.5)}p.fillStyle='#171007';holes(p)})
  const o=new T.Mesh(new T.BoxGeometry(.21,.006,.12),std(0xffffff,{map,metalness:.75,roughness:.34}))
  o.castShadow=true;return o
 }
 // The campaign map. Two sectors get their green ring in the closing shot.
 let marked=0
 function drawMap(p,w,h,marks=marked){
  p.fillStyle='#d9c79b';p.fillRect(0,0,w,h)
  for(let i=0;i<700;i++){p.fillStyle=i%2?'#8b74441c':'#fff6d81c';p.fillRect(hash(i)*w,hash(i+50)*h,22,2)}
  p.strokeStyle='#5c4c30';p.lineWidth=2
  for(let i=0;i<11;i++){p.globalAlpha=.28;p.beginPath();for(let x=0;x<=w;x+=8)p.lineTo(x,40+i*64+26*sin(x*.011+i*.7)+9*sin(x*.037+i));p.stroke()}
  p.globalAlpha=1;p.strokeStyle='#3e6f82';p.lineWidth=7;p.beginPath();for(let y=0;y<=h;y+=8)p.lineTo(560+70*sin(y*.011)+20*sin(y*.04),y);p.stroke()
  p.strokeStyle='#2b2317';p.lineWidth=5;p.strokeRect(14,14,w-28,h-28)
  const spots=[[170,560,'BAMBOO VALLEY'],[330,330,'RED RIDGE'],[480,470,marks>2?'MANKATSUJI':''],[200,140,''],[640,250,''],[430,110,''],[760,520,''],[820,330,''],[860,120,'']]
  p.textAlign='center';p.font='bold 30px Georgia'
  for(const [i,[x,y,name]] of spots.entries()){
   const on=i<marks
   p.lineWidth=on?9:4;p.strokeStyle=on?'#2c8a3a':'#8f2c20';p.beginPath();p.arc(x,y,on?46:30,0,TAU);p.stroke()
   p.fillStyle=on?'#2c8a3a':'#8f2c20';p.beginPath();p.arc(x,y,8,0,TAU);p.fill()
   if(name){p.fillStyle='#2a2116';p.fillText(name,x,y+86)}
  }
 }
 function mark(n){
  if(marked===n)return
  marked=n;const c=paperMap.image;drawMap(c.getContext('2d'),c.width,c.height);paperMap.needsUpdate=true
 }

 // --- searchlight ----------------------------------------------------------
 const LAMP=()=>new V(X0+towers[2][0],ground(X0+towers[2][0],towers[2][1])+towers[2][2]+1.32,towers[2][1]+1.05)
 let lampDead=false,seen=0,shotsBefore=0,lampAt=null
 function searchlight(){
  lampAt=LAMP()
  lamp=group(root,lampAt.x,lampAt.y,lampAt.z)
  mesh(lamp,new T.CylinderGeometry(.3,.22,.36,16).rotateX(PI/2),blackMetal)
  const face=mesh(lamp,new T.CircleGeometry(.27,20),flat(0xfff6d8,{fog:false}),0,0,.19);face.name='face'
  beam=mesh(root,new T.CylinderGeometry(.24,1.9,1,22,1,true).translate(0,-.5,0).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:'varying float k;varying float e;void main(){k=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);e=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',
   fragmentShader:'varying float k;varying float e;void main(){gl_FragColor=vec4(1.,.94,.78,.19*pow(e,1.6)*mix(.35,1.,k));}'}))
  beam.frustumCulled=false
  pool=mesh(root,new T.CircleGeometry(2.1,32).rotateX(-PI/2),flat(0xfff0c4,{map:glow,transparent:true,opacity:.34,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
  spot=new T.SpotLight(0xfff0cc,0,48,.085,.42,1.05);spot.position.copy(lampAt);root.add(spot,spot.target)
 }
 function sweep(t){
  const z=2.2+8.2*sin(t*.31),x=X0+6.2*sin(t*.83)
  return new V(x,abs(x-X0)<1?deck(x,clamp(z,-9,9)):max(z>7.6?ground(x,z):15,12),z)
 }
 const onTower=p=>Math.hypot(p.x-X0-towers[2][0],p.z-towers[2][1])<1.6&&p.y>lampAt.y-2.4
 const taken=s=>s.step?.id==='r-lamp'&&!!s.flags.light
 let aimed=null,tell=0
 function lampFrame(s,dt){
  const id=s.step?.id,mine=taken(s)
  const on=mine||!lampDead&&(s.cinema?s.cinema==='ridge-fall':['r-climb','r-bridge','r-ravine','r-lamp'].includes(id))
  beam.visible=pool.visible=on;spot.intensity=on?mine?420:230:0;lamp.getObjectByName('face').visible=on
  if(!on){seen=0;return}
  lampAt=LAMP();if(mine)lampAt.add(new V(1.05,.5,-2.05))
  lamp.position.copy(lampAt);spot.position.copy(lampAt);spot.angle=mine?.15:.085
  let goal=sweep(id==='r-bridge'?s.stageTime:now)
  if(mine){
   // The light follows the eyes of whoever stands on the platform.
   if(onTower(player.root.position)&&player.hp>0){
    const dir=forward(),from=camera.position.clone(),d=Math.min(58,obstacle(from.clone(),dir,58))
    goal=from.addScaledVector(dir,Math.max(6,d))
    if((tell-=dt)<0){tell=.1;const g=goal.toArray().map(v=>Math.round(v*10)/10);if(Campaign.guest())s.room.send({kind:'ridge-aim',p:g});else s.flags.aim=g}
   }else goal=s.flags.aim?new V(...s.flags.aim):at(0,-40)
   aimed=aimed?aimed.lerp(goal,1-Math.exp(-dt*16)):goal.clone();goal=aimed
  }else aimed=null
  lamp.lookAt(goal);spot.target.position.copy(goal);spot.target.updateMatrixWorld()
  const far=lampAt.distanceTo(goal)
  beam.position.copy(lampAt);beam.lookAt(goal);beam.scale.set(mine?1.7:1,mine?1.7:1,far+1)
  pool.position.copy(goal);pool.position.y=mine?max(goal.y,ground(goal.x,goal.z)+.06):goal.y+.06;pool.visible=mine||goal.y>19;pool.scale.setScalar(mine?1.7:1)
  if(s.cinema||id!=='r-bridge')return
  const p=player.root.position,d=Math.hypot(p.x-goal.x,p.z-goal.z),low=stance<.83||stride.low
  if(player.hp>0&&d<(low?1.55:2.05)&&p.z<9.6){
   seen+=dt
   if(seen>(low?.75:.4)&&!s.flags.spotted)spotted(s)
  }else seen=max(0,seen-dt*.7)
 }
 // Soldiers caught in the beam shield their eyes, slow down and cannot aim.
 function blinded(a){
  if(!aimed||!taken(Campaign.current))return false
  const v=eye(a).sub(lampAt),d=v.length(),dir=aimed.clone().sub(lampAt).normalize()
  if(d>62||v.divideScalar(d).dot(dir)<.987)return false
  // A trunk or a wall in the way keeps him in the dark. Checked a few times a second.
  const r=a.ridge
  if(!(elapsed-(r.litAt??-1)<.2)){r.litAt=elapsed;r.lit=obstacle(lampAt.clone().addScaledVector(v,.6),v.clone(),d)>d-1.2}
  return r.lit
 }
 function spotted(s){
  if(Campaign.guest()){if(!s.flags.told){s.flags.told=true;s.room.send({kind:'ridge-seen'})}return}
  s.flags.spotted=true;s.stats.spotted=(s.stats.spotted||0)+1
  toast('Spotted');tone(520,470,.06,.7);tone(390,350,.05,.7,.2)
  wake();Lines.play(s,'spotted')
 }
 // A bullet through the glass puts the light out. Everybody hears it.
 function lampShot(s){
  if(s.stats.shots===shotsBefore)return
  shotsBefore=s.stats.shots
  const loud=!(typeof Gunsmith!=='undefined'&&Gunsmith.quiet())
  if(s.step.id==='r-climb'||s.step.id==='r-bridge')if(loud)wake(player.root.position,46)
  if(lampDead||s.step.id!=='r-bridge')return
  const dir=forward(),v=lampAt.clone().sub(camera.position),k=v.dot(dir)
  if(k<0||v.lengthSq()-k*k>.2||obstacle(camera.position.clone(),dir,k)<k-1.2)return
  if(Campaign.guest())s.room.send({kind:'ridge-lamp'});else killLamp(s)
 }
 function killLamp(s){
  if(lampDead)return
  lampDead=s.flags.lamp=true;particles(lampAt,false,12);tone(1900,500,.12,.22);noise(3200,.3,.2)
  if(!s.flags.spotted)Lines.play(s,'lampout')
  wake()
 }

 // --- shared effects -------------------------------------------------------
 // The host decides when one happens. Every player sees and hears it.
 let birds=[],bombs=[],marker=null,smokeId=9e5,timers=[]
 const loud=(p,k=.07)=>1/(1+k*p.distanceTo(camera.position))
 const later=(t,f)=>timers.push({t,f})
 function rustle(p,n=12){
  const v=loud(p)
  noise(2700,.3*v,.42);noise(1500,.22*v,.6,.12);noise(3400,.14*v,.3,.3)
  M_leaf??=std(0x5f7d3c,{roughness:.9,side:T.DoubleSide});G_leaf??=new T.PlaneGeometry(.13,.07)
  for(let i=0;i<n;i++){
   const o=Bits.take(G_leaf,M_leaf);o.position.set(p.x+rand(-1.5,1.5),p.y+rand(.8,2.6),p.z+rand(-1.5,1.5));o.rotation.set(rand(0,6),rand(0,6),0)
   blood.push({obj:o,vel:new V(rand(-1.4,1.4),rand(1,3.4),rand(-1.4,1.4)),life:rand(.5,1.1)})
  }
 }
 let M_leaf,G_leaf,M_bird,G_bird
 function flock(p){
  M_bird??=flat(0x11150f,{side:T.DoubleSide});G_bird??=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,-.12,0,0,.16,.44,0,.04],3))
  for(let i=0;i<9;i++){
   const g=group(scene,p.x+rand(-2,2),p.y+rand(2,4),p.z+rand(-2,2)),l=mesh(g,G_bird,M_bird),r=mesh(g,G_bird,M_bird);r.scale.x=-1
   const a=rand(0,TAU);birds.push({g,l,r,age:rand(-.5,0),v:new V(3.4*cos(a),rand(3.2,5),3.4*sin(a)),k:rand(13,18)})
  }
  const v=loud(p,.04);for(let i=0;i<6;i++){noise(1900+i*170,.16*v,.09,i*.11);tone(2300+rand(-400,500),1700,.035*v,.09,.1+i*.17)}
 }
 const whistle=()=>{tone(2280,2420,.075,.55);tone(2330,2470,.05,.55,.01);tone(2280,2380,.075,1,.72);tone(2330,2430,.05,1,.73)}
 function bomb(p,v){
  const o=mesh(scene,new T.SphereGeometry(.062,12,10),blackMetal,p.x,p.y,p.z);tube(o,blackMetal,new V(0,.05,0),new V(0,.12,0),.02)
  const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff3a20,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(.5);o.add(s)
  bombs.push({art:o,s,p:p.clone(),v:v.clone(),time:0,rest:false})
 }
 function burst(o){
  const p=o.p
  o.art.removeFromParent();o.s.material.dispose();lightBloom(p.clone());particles(p,false,14);shake=Math.max(shake,.05*loud(p,.12))
  // Each game hurts its own player. Cover between you and the blast saves you.
  const v=player.root.position.clone().add(new V(0,.8,0)).sub(p),d=v.length()
  if(player.hp>0&&d<6.4&&!Campaign.cinematic&&!(d>.4&&wallRay(p.clone().add(new V(0,.15,0)),v.normalize(),d)<d-.2))damage(player,Math.ceil([38,55,70,85][prefs.difficulty]*(1-smooth((d-1.3)/5.1))),null,null,null,'blast',p.clone())
 }
 function play(m){
  const p=Array.isArray(m.p)&&m.p.every(Number.isFinite)?new V(...m.p):new V()
  if(m.fx==='stir')rustle(p,m.n||12)
  if(m.fx==='flock'){rustle(p,16);flock(p)}
  if(m.fx==='whistle')whistle()
  if(m.fx==='bomb'&&m.v?.every(Number.isFinite))bomb(p,new V(...m.v))
  if(m.fx==='smoke')craftAddThrown({id:++smokeId,kind:'smoke',side:2,p:p.toArray(),v:m.v||[0,0,0]})
 }
 function cue(fx,p,extra={}){
  const s=Campaign.current,m={kind:'ridge-fx',fx,p:p?[p.x,p.y,p.z].map(v=>Math.round(v*100)/100):null,...extra}
  play(m);if(s?.room?.host)s.room.send(m)
 }
 // The part that needs no ridge, so any mission can use it.
 function stepFx(dt){
  for(const q of timers.splice(0)){if((q.t-=dt)<=0)q.f();else timers.push(q)}
  for(const b of birds){b.age+=dt;if(b.age<0)continue;b.g.position.addScaledVector(b.v,dt);b.g.rotation.y=Math.atan2(-b.v.x,-b.v.z);const f=.85*sin(b.age*b.k);b.l.rotation.z=f;b.r.rotation.z=-f;if(b.age>4.5)b.g.removeFromParent()}
  birds=birds.filter(b=>b.age<=4.5)
  let close=null
  for(const o of [...bombs]){
   o.time+=dt
   if(!o.rest&&castStep(o,dt))noise(514,.09*loud(o.p),.08)
   o.art.position.copy(o.p);if(!o.rest)o.art.rotateX(dt*7)
   o.s.material.opacity=sin(o.time*(9+o.time*7))>0?.9:.15
   if(o.p.distanceTo(player.root.position)<7.5)close=o
   if(o.time>=3.1){bombs.splice(bombs.indexOf(o),1);burst(o)}
  }
  if(close&&marker!==close&&player.hp>0){toast('Grenade!   /   Move');tone(900,900,.08,.09);tone(900,900,.08,.09,.14)}
  marker=close
 }
 function effects(s,dt){
  stepFx(dt)
  // Fires, lanterns and the river.
  const flick=.82+.12*sin(now*11.3)+.1*sin(now*17.1+1)
  const at=s.cinema?camera.position:player.root.position,f=fireSpots.reduce((a,b)=>a.distanceToSquared(at)<b.distanceToSquared(at)?a:b)
  fireGlow.position.copy(f);fireGlow.intensity=f.distanceTo(at)<48?26*flick:0
  for(const [i,h] of sashSprites.entries())h.material.opacity=.2+.03*sin(now*7+i*2)
  riverMap.offset.y=-now*.13%1
  flareFrame(s)
 }
 // Red flares hang over the station while the last attack runs.
 function flareFrame(s){
  let age=-1,n=0
  if(s.cinema==='ridge-flares')age=s.flightTime-4
  else if(!s.cinema&&s.step?.id==='r-assault'){n=Math.floor((s.stageTime+9)/25);age=(s.stageTime+9)%25-1}
  const on=age>0&&age<17,rise=smooth(age/1.6),life=on?smooth(age/.9)*(1-smooth((age-13.5)/3.5)):0
  flareGlow.visible=on;flareLamp.intensity=0
  if(!on)return
  const a=n?n*2.4:-1.2,p=new V(X0+15*sin(a)+.8*sin(age*.9),HILL+mix(2,27,rise)-.75*Math.max(0,age-1.6),-79+15*cos(a))
  flareGlow.position.copy(p);flareGlow.scale.setScalar((5.5+.6*sin(now*31))*Math.max(.05,life))
  flareLamp.position.copy(p);flareLamp.intensity=165*life*(.94+.06*sin(now*37))
 }
 function quiet(){
  for(const b of birds)b.g.removeFromParent();for(const o of bombs)o.art.removeFromParent()
  birds=[];bombs=[];timers=[];marker=null
  for(const o of [...craftLive.values()])if(o.id>9e5&&o.side===2)craftRemove(o)
  if(flareGlow){flareGlow.visible=false;flareLamp.intensity=0;officerSet.visible=false}
 }

 // --- soldiers -------------------------------------------------------------
 let slots=[],clock=0,sent=0,sending=0,killed=0,pending=0,nextWave=0,wave=0,ofWave=0,warned=false,bombIn=9,done=0
 const foes=()=>slots.map(i=>actors[i]).filter(a=>a.hp>0&&a.ridge&&!a.condition?.yielded)
 function retire(){
  for(const i of slots){actors[i].ridge=null;actors[i].standoff=0}
  bossAt=0
  StoryEncounter.retire();slots=[]
 }
 let bossAt=0
 function station(i,x,z,kind,yaw=0,extra={}){
  const a=actors[i]
  if(!slots.includes(i))slots.push(i)
  releaseRagdoll(a);a.generation=(a.generation||0)+1
  place(a,x,z);StoryCast.guard(a,i%6)
  a.root.rotation.y=yaw;a.roving=false;a.target=null;a.standoff=0;a.post=a.root.position.clone()
  a.hp=100*(1+(Campaign.current.scale?.health||0))
  a.ridge={kind,alert:false,yaw,low:0,age:0,...extra}
  a.root.visible=a.shadow.visible=true
  StoryEncounter.adopt('ridge',slots)
  return a
 }
 const safe=(u,z)=>TrailNavigation.safe(X0+u,z)||at(u,z)
 function deploy(id){
  if(Campaign.guest())return
  const g=(i,u,z,kind,yaw,extra)=>{const p=kind==='sniper'?{x:X0+u,z}:safe(u,z);return station(i,p.x,p.z,kind,yaw,extra)}
  if(id==='r-camp'){
   const cx=bend(CAMP),face=(u,w,a,b)=>Math.atan2(u-a,w-b)
   const men=[[-2.9,10.4,PI],[2.8,10.2,PI*1.05],[-1.1,3.4,0,0,.8],[2.2,3,0,0,.8],[2.5,-1.6,0,0,.8],[-2.4,-1.9,0,0,.8],[4,-4.7,0,5.2,-6],[-3.8,-5.7,0,-3.2,-7.4],[6.2,1.6,PI*.9],[.7,-10,PI*.95]]
   for(const [i,[u,w,yaw,a,b]] of men.entries())g(i+1,cx+u,CAMP+w,'watch',a===undefined?yaw:face(u,w,a,b))
  }
  if(id==='r-climb'){g(1,bend(41)+.4,41,'watch',PI*.8);g(2,bend(26)-.5,26,'watch',PI)}
  if(id==='r-bridge'){g(3,-2.6,-12.6,'watch',PI*.9);g(4,2.4,-16,'watch',-PI*.85)}
  // They face upstream of you, with the fire and the crates for cover.
  if(id==='r-ravine')for(const [i,[u,w]] of [[23.6,.9],[20.2,-1],[16.9,1.3],[12.6,-1.6],[7.4,1.2],[1.4,-.8],[-4.6,1.3]].entries())g(i+1,u,stream(u)+w,'watch',-PI/2+(i%3-1)*.35)
  if(id==='r-lamp'){const t=towers[2];station(8,X0+t[0],t[1]+.35,'gunner',PI)}
  if(id==='r-duel'){
   g(5,towers[0][0],towers[0][1],'sniper',PI,{phase:'down',left:2.2});g(6,towers[1][0],towers[1][1],'sniper',PI,{phase:'down',left:4.6})
   g(7,0,-63.4,'sniper',PI,{phase:'down',left:6.6})
  }
 }
 function wake(from=null,range=Infinity){
  for(const a of foes())if(a.ridge.kind!=='sniper'&&(!from||away(a.root.position,from)<range)&&!a.ridge.alert){
   // In the camp the alarm takes time to spread: far men are slower to grab a rifle.
   if(from&&Campaign.current.step.id==='r-camp'){a.ridge.wakeAt??=elapsed+.4+away(a.root.position,from)*.2+hash(actors.indexOf(a));continue}
   a.ridge.alert=true;a.think=0;a.cool=Math.max(a.cool,.6)
  }
 }
 const sees=a=>a.ridge.alert?48:15
 const HUT_MID={x:X0,z:-79}
 const squadMates=()=>cast().filter(a=>a.root.visible&&a.ally)
 function targets(a){
  const r=a.ridge
  if(r.kind==='sniper')return []
  if(r.lurk>0||blinded(a))return []
  const hazy=craftLive.size?p=>craftSmoked(eye(a),eye(p)):()=>false
  const list=StoryEncounter.targets().filter(p=>p.hp>0)
  if(r.alert){
   // Roughly half go for the players when they can see one. The rest take whoever
   // is closest, which is usually a squadmate at the sandbags.
   const bold=hash(actors.indexOf(a)*3.3+(a.generation||0))<[.25,.4,.55,.7][prefs.difficulty]
   const open=bold?list.filter(p=>dist(a,p)<40&&fieldHealth.screen(eye(a),eye(p))<runRules.rivals.dense):[]
   return (open.length?open:[...list,...squadMates()]).filter(p=>!hazy(p))
  }
  // Before the alarm a guard only notices what he could really see or hear.
  const f=a.root.getWorldDirection(new V()).negate()
  return list.filter(p=>{
   const v=p.root.position.clone().sub(a.root.position),d=v.length();v.normalize()
   const low=p===player?stance<.83||stride.low:(p.lowPose||0)>.4
   const front=v.dot(f)>.35
   return d<(front?(low?6.5:13):(p===player&&player.vel.length()>3.6?6:low?1.1:2.1))
  })
 }
 // Runs inside the shared rival step, after it has chosen a velocity.
 function hold(a,dt,angle){
  const r=a.ridge;r.age+=dt
  // Nobody chases a target over the edge of the gorge.
  const q=a.root.position;if(q.y>15&&q.z<0&&q.z>-60&&q.z+a.vel.z*.25>-10.7)a.vel.z=Math.min(a.vel.z,q.z>-10.7?-.8:0)
  if(r.wakeAt&&!r.alert&&elapsed>r.wakeAt){r.alert=true;a.think=0;a.cool=Math.max(a.cool,.6)}
  if(a.target&&!r.alert&&r.kind!=='sniper'){wake(a.root.position,30);r.alert=true}
  if(a.hp<r.hp-.5){r.hurt=elapsed;if(!r.alert&&r.kind!=='sniper'){r.alert=true;wake(a.root.position,14)}}
  r.hp=a.hp
  if(r.kind==='sniper'){
   a.vel.set(0,0,0);a.cool=9
   const t=r.target?.root.position||player.root.position,p=a.root.position
   return Math.atan2(p.x-t.x,p.z-t.z)
  }
  if(blinded(a)){r.low=mix(r.low,.55,1-Math.exp(-dt*8));if(r.age<26)a.vel.multiplyScalar(.35);a.cool=Math.max(a.cool,.7);r.dark=elapsed;return angle}
  if(r.kind==='gunner'){a.vel.set(0,0,0);return a.target?angle:(r.alert?null:heardSteps(a))??r.yaw+.5*sin(elapsed*.6)}
  if(r.kind==='wave'){
   // They wait in the leaves, then push through them.
   if(r.lurk>0){r.lurk-=dt;r.low=1;a.vel.set(0,0,0);a.cool=Math.max(a.cool,.8);return Math.atan2(a.root.position.x-a.post.x,a.root.position.z-a.post.z)}
   r.low=mix(r.low,0,1-Math.exp(-dt*4))
   const deep=r.edge&&away(a.root.position,HUT_MID)>r.edge
   if(deep)a.cool=Math.max(a.cool,.35)
   else if(r.edge&&!r.out){r.out=true;if(StoryEncounter.targets().some(t=>dist(a,t)<42))cue('stir',a.root.position,{n:7})}
   if(r.boss)a.cool-=dt*.55
   // Anyone left behind walks a real route round the wire and the trees.
   if(r.hunt&&!(a.target&&dist(a,a.target)<12)){
    const p=a.root.position
    if((r.plan=(r.plan||0)-dt)<0){
     r.plan=2.5+hash(actors.indexOf(a))
     const t=StoryEncounter.targets().filter(t=>t.hp>0).sort((x,y)=>dist(a,x)-dist(a,y))[0]
     r.route=t?TrailNavigation.path(p,t.root.position):[]
    }
    while(r.route?.length&&away(r.route[0],p)<.4)r.route.shift()
    const n=r.route?.[0]
    if(n){const v=new V(n.x-p.x,0,n.z-p.z).normalize().multiplyScalar(2.9);a.vel.lerp(v,1-Math.exp(-dt*10));return a.target?angle:Math.atan2(-v.x,-v.z)}
   }
  }
  if(r.kind==='watch'&&!r.alert){
   if(away(a.root.position,a.post)>2.2)return angle
   a.vel.multiplyScalar(.0);const ear=heardSteps(a);if(ear!==null)return ear
   r.turn=(r.turn||0)-dt
   if(r.turn<0){r.turn=3+hash(elapsed+a.post.x)*3.5;r.look=r.yaw+(hash(elapsed*3+a.post.z)-.5)*2.1}
   return r.look??r.yaw
  }
  if(r.kind==='wave'&&!a.target){
   const p=a.root.position,v=a.post.clone().sub(p);v.y=0
   if(v.length()>1.6){
    v.normalize().multiplyScalar(2.9);if(r.age<r.swerve)v.applyAxisAngle(upAxis,r.side*.95)
    a.vel.lerp(v,1-Math.exp(-dt*6))
   }
   // Nobody stays wedged behind a tree.
   if(!r.from)r.from=p.clone()
   if((r.check=(r.check||1)-dt)<0){r.check=1;if(away(p,r.from)<.55){r.swerve=r.age+1.3;r.side=r.side>0?-1:1}r.from.copy(p)}
   return a.vel.lengthSq()>.2?Math.atan2(-a.vel.x,-a.vel.z):angle
  }
  return angle
 }
 // Snipers stay down, show a glint, then fire. Cover and movement decide it.
 function snipers(s,dt){
  const list=foes().filter(a=>a.ridge.kind==='sniper')
  glints.forEach(g=>g.visible=false)
  const men=StoryEncounter.targets().filter(p=>p.hp>0)
  for(const [i,a] of list.entries()){
   const r=a.ridge
   r.low=mix(r.low,r.phase==='down'?1:0,1-Math.exp(-dt*9))
   if(!Campaign.guest())r.left-=dt
   if(r.phase==='aim'){
    const g=glints[i%3],k=clamp(1-r.left/(r.full||2.5)),p=eye(a)
    g.visible=true;g.position.copy(p).add(new V(0,.02,.45));g.scale.setScalar(.5+1.9*k*k*(.8+.2*sin(now*40)))
   }
   if(Campaign.guest()||!men.length)continue
   if(r.phase==='down'&&r.left<0){
    r.target=men[Math.floor(Math.random()*men.length)]
    if(r.target.root.position.z>-9.5){r.left=1.5;continue}
    // One glint at a time, so there is always a moment to shoot back.
    if(list.some(b=>b.ridge.phase==='aim')){r.left=.5+Math.random()*.5;continue}
    r.phase='aim';r.left=r.full=[3,2.5,2.1,1.8][prefs.difficulty]+.3*Math.random();tone(2100,2300,.012,.09)
   }else if(r.phase==='aim'&&r.left<0){
    const p=r.target,from=eye(a),to=eye(p);to.y-=.16
    const open=fieldHealth.screen(from,to)<runRules.rivals.dense
    const v=p.vel.length(),odds=(v>2.6?.2:v>1?.45:.7)*[.6,.9,1.05,1.2][prefs.difficulty]
    a.flare=.1;fxShot(true,0,.85)
    if(open&&Math.random()<odds)damage(p,[20,30,40,50][prefs.difficulty],a,to)
    else to.add(new V(rand(-.9,.9),rand(-.9,.3),rand(-.4,.4)))
    if(!open)particles(to.lerp(from,.02),false,3)
    trace(a.prop.localToWorld(new V(0,.01,-.59)),to)
    r.phase='rest';r.left=.5
   }else if(r.phase==='rest'&&r.left<0){r.phase='down';r.left=1.9+Math.random()*2.2}
  }
  return list.length
 }
 // Waves form up deep in the trees, out of sight, and are heard before they are seen.
 const arc=(b,r)=>({x:X0+r*sin(b),z:-79+r*cos(b)})
 function hidden(b,i){
  for(let k=0;k<14;k++){
   const t=b+(hash(i*3.1+k*1.7+clock)-.5)*(.7+k*.05),r=38.5+3*hash(i+k*5.3),q=safe(r*sin(t),-79+r*cos(t))
   if(Math.abs(q.x-X0)<16&&q.z>-62||away(q,HUT_MID)<33)continue
   if(StoryEncounter.targets().every(p=>away(q,p.root.position)>17)&&foes().every(a=>away(q,a.root.position)>1))return [q,t]
  }
 }
 const vacant=()=>{for(let i=1;i<actors.length;i++)if(!(actors[i].hp>0&&actors[i].ridge)&&!actors[i].fall)return i;return 0}
 function waves(s,dt){
  const id=s.step.id,list=battles[id],total=TOTAL(id),w=list[wave],live=foes()
  nextWave-=dt
  // A cleared wave brings the next one sooner.
  if(w&&!ofWave&&!live.length&&wave&&clock<w.at-5)clock=w.at-5
  if(w&&!warned&&clock>w.at-4.4){
   warned=true
   cue('whistle')
   for(const [i,b] of w.arcs.entries())for(let k=0;k<3;k++)later(.5+i*.35+k*1.15,()=>{const q=arc(b+(k-1)*.17,29-k*2);cue(k?'stir':'flock',new V(q.x,ground(q.x,q.z)+.5,q.z))})
   if(w.smoke)for(const b of w.arcs)for(const k of [-.16,.16])later(2.6+k,()=>{const q=arc(b+k,16);cue('smoke',new V(q.x,ground(q.x,q.z)+3.4,q.z),{v:[-2.2*sin(b),.5,-2.2*cos(b)]})})
   once(s,w.line)
  }
  if(w&&clock>w.at&&ofWave<w.n&&live.length<14&&nextWave<0){
   const i=vacant(),b=w.arcs[ofWave%w.arcs.length],found=i&&hidden(b,pending)
   if(found){
    const [p,t]=found,boss=!!w.boss&&!ofWave,near=t+(hash(pending*7.7)-.5)*.5
    const a=station(i,p.x,p.z,'wave',Math.atan2(p.x-X0,p.z+79),{alert:true,swerve:0,side:pending%2?1:-1,lurk:.7+1.6*hash(pending*2.3),low:1,edge:27,boss})
    a.post=at(16.2*sin(near),-79+16.2*cos(near));a.standoff=boss?11:13+hash(pending*5)*5;a.cool=1.2+hash(pending)
    if(boss){a.hp=[420,560,680,800][prefs.difficulty]*(1+(s.scale?.health||0));a.ridge.full=a.hp;bossAt=s.flags.boss=i}
    pending++;ofWave++;nextWave=ofWave%5?.22:1.1
   }else nextWave=.3
   if(ofWave>=w.n){wave++;ofWave=0;warned=false}
  }
  // Late stragglers come straight for the squad.
  const last=pending>=total&&live.length<4
  for(const a of live)if(a.ridge.age>38&&!a.target||a.ridge.age>75||last&&a.ridge.age>12){
   a.standoff=8;a.ridge.hunt=true
   const t=StoryEncounter.targets().find(p=>p.hp>0);if(t)a.post=t.root.position.clone()
   if(a.ridge.age>95&&away(a.root.position,player.root.position)>24||a.root.position.y<12){
    const b=Math.atan2(a.root.position.x-X0,a.root.position.z+79),q=safe(25*sin(b),-79+25*cos(b));place(a,q.x,q.z);StoryCast.guard(a,actors.indexOf(a)%6);a.ridge.age=20
   }
  }
  killed=pending-foes().length
 }
 // Now and then somebody throws a grenade at a player who has stayed put.
 function grenadier(s,dt){
  if((bombIn-=dt)>0)return
  bombIn=[15,11,8.5,6.5][prefs.difficulty]+3*Math.random()
  const a=foes().find(a=>a.target&&(a.target===player||a.target.partner)&&!(a.ridge.lurk>0)&&!blinded(a)&&dist(a,a.target)>9&&dist(a,a.target)<26)
  if(!a){bombIn=1.5;return}
  const p=eye(a),q=a.target.root.position.clone().add(new V(rand(-1.8,1.8),.1,rand(-1.8,1.8))),T=1.35
  a.cool=Math.max(a.cool,1.6);cue('bomb',p,{v:[(q.x-p.x)/T,(q.y-p.y)/T+6.9*T,(q.z-p.z)/T].map(v=>Math.round(v*100)/100)})
 }
 // After the light is taken, eight men try to take it back.
 function counter(s,dt){
  nextWave-=dt
  if(pending<8&&nextWave<0){
   const i=vacant(),k=pending%2?1:-1,q=safe(k*(18+3*hash(pending)),-50-5*hash(pending*3))
   if(i){
    if(pending<2)cue('stir',q,{n:14})
    const a=station(i,q.x,q.z,'wave',PI,{alert:true,swerve:0,side:k,lurk:.6+hash(pending),low:1})
    a.post=at(k*(1.5+4*hash(pending*7)),-23-3*hash(pending*2));a.standoff=11+4*hash(pending);pending++;nextWave=pending%4?.4:3.4
   }
  }
  const live=foes();killed=pending-live.length
  // Anyone wedged in the trees walks out where the squad can see him.
  for(const a of live)if(a.ridge.age>45&&a.root.position.z<-38&&!a.target){const k=a.root.position.x>X0?1:-1,q=safe(k*9,-40);place(a,q.x,q.z);StoryCast.guard(a,actors.indexOf(a)%6);a.ridge.age=20}
  for(const a of live)if(a.ridge.age>35){a.standoff=7;a.ridge.hunt=true;const t=StoryEncounter.targets().find(p=>p.hp>0);if(t)a.post=at(clamp(t.root.position.x-X0,-8,8),Math.min(-11.5,t.root.position.z-2))}
 }

 // --- companions -----------------------------------------------------------
 const roles=[['jackson',0],['sergeant',0],['player',1],['elias',0]]
 const cast=()=>roles.map(([r,i])=>StoryCast.actor(r,i))
 const person=k=>StoryCast.actor(...roles[k])
 const solo=s=>!s.members.length||s.members.length<2
 const party=s=>s.step?.id==='r-ravine'&&!s.cinema?[0]:[0,1,...(solo(s)?[2]:[]),...(past(s,'r-hold')||past(s,'r-station')&&s.flags.elias?[3]:[])]
 const posts=[[-3.2,-69.2],[3.4,-69],[7.6,-72.4],[-7.4,-72.2]]
 let mates=new Map()
 function bring(s,k,p,yaw=0){
  const a=person(k)
  Escort.reset(a);StoryCast.deploy(a,p,yaw);a.ally=true;a.lowPose=0;a.target=null;a.prop.visible=false
  mates.set(k,{cool:1+hash(k),scan:0})
  return a
 }
 function muster(s){
  const p=player.root.position,id=s.step.id
  for(const k of [0,1,2,3])if(!party(s).includes(k)&&mates.has(k)){const a=person(k);a.root.visible=a.shadow.visible=false;mates.delete(k)}
  for(const k of party(s)){
   const a=person(k)
   if(a.root.visible&&a.root.position.distanceTo(p)<26&&mates.has(k))continue
   // Hayes and Baker went the long way round and are waiting by the tower.
   const q=k===3?eliasSpot(s):id==='r-lamp'&&k?at(k===1?1.4:3,-16.4-k):TrailNavigation.safe(p.x+[-1.2,1.3,-.3,0][k],p.z+[1,1.9,2.8,0][k])||p
   bring(s,k,q,k===3?PI:yaw)
  }
 }
 const eliasSpot=()=>({x:HUT.x,z:HUT.z-HUT.d/2+1.32})
 function goalFor(s,k){
  const p=player.root.position,id=s.step.id
  if(holding(id))return at(...posts[k])
  if(id==='r-ravine')return at(clamp(p.x-X0+2.3,-13,43),stream(p.x-X0+2.3)+.4)
  if(id==='r-lamp')return at([-2.6,.6,-4.6][k],[-17.8,-19,-16.4][k])
  if(id==='r-camp'&&!foes().some(a=>a.ridge.alert))return at(bend(98)+[-1.7,1.3,.2][k],Math.max([97.9,98.7,99.8][k],p.z-1.5))
  if(id==='r-dawn')return k===3?at(.5,-73.6):at(...[[-1.9,-73.5],[-1.5,-71.2],[.9,-71.1]][k])
  if(id==='r-duel')return at(...ledge[[0,2,3][k]].map((v,i)=>i?v+1.05:v))
  if(id==='r-station')return at([-1.6,1.7,-.4][k],Math.max(-77.6,p.z+[-3.4,1.6,3][k]))
  // Jackson keeps a few steps ahead, the others behind. On the bridge they
  // wait for the player to get over first.
  let z=p.z+[-3.6,2.2,3.4][k]
  if(id==='r-climb'||id==='r-camp'){z=Math.max(z,id==='r-camp'?67:12.4+k*.9);if(foes().length)z=Math.max(z,p.z+1.6+k)}
  else if(p.z>-9.2)return at([-3.5,4,-2.6][k],13.4)
  else z=Math.max(z,-11.5+k)
  return at((z>19?bend(z)+[0,.9,-.9][k]:[-1.4,1.6,-.2][k]),z)
 }
 function shields(a,point){
  if(!active||!a.ally)return false
  CharacterCore.impact(a,'torso',8)
  a.reaction=Math.max(a.reaction||0,.14);a.flinch=Math.random()<.5?-1:1
  if(point&&a.root.position.distanceTo(camera.position)<24)particles(point,false,2)
  return true
 }
 function companions(s,dt){
  const enemies=foes().filter(a=>a.ridge.alert&&a.ridge.kind!=='sniper'),all=party(s).map(person),id=s.step.id
  for(const k of party(s)){
   const a=person(k),m=mates.get(k)
   if(!m||!a.root.visible)continue
   if(k===3&&id==='r-hold'&&!s.flags.joined){writing(a,dt);continue}
   if(id==='r-lamp'&&!s.flags.light&&!foes().some(a=>a.ridge.alert))a.prop.visible=false
   m.cool-=dt;m.scan-=dt;a.reaction=Math.max(0,(a.reaction||0)-dt)
   if(m.scan<0||a.target?.hp<=0){
    m.scan=.35+Math.random()*.2;a.target=null
    const from=eye(a)
    for(const b of enemies.filter(b=>dist(a,b)<42).sort((p,q)=>dist(a,p)-dist(a,q)).slice(0,5))
     if(fieldHealth.screen(from,eye(b))<runRules.rivals.dense){a.target=b;break}
   }
   const foe=a.target,goal=goalFor(s,k),far=away(a.root.position,goal)
   const under=id==='r-duel'||holding(id)&&(!foe||m.cool>.5),calm=id==='r-camp'&&!enemies.length
   a.lowPose=mix(a.lowPose||0,under&&far<1.2||calm?.9:id==='r-climb'||id==='r-bridge'?.3:0,1-Math.exp(-dt*6))
   a.prop.visible=!!foe||holding(id)||id==='r-duel'
   const focus=foe?.root.position||(far<1?id==='r-duel'?at(0,-62):holding(id)?at(posts[k][0]*5,-79+(posts[k][1]+79)*5):player.root.position:null)
   Escort.follow(a,goal,dt,{speed:Math.min(5.2,2.3+far*.35),radius:.45,focus,separate:all,hold:!!foe&&!holding(id)&&far<14})
   if(far>40){const q=TrailNavigation.safe(player.root.position.x,player.root.position.z+2);if(q){StoryCast.deploy(a,q,0);Escort.reset(a)}}
   if(!foe||m.cool>0||a.lowPose>.5)continue
   const start=eye(a),aim=eye(foe);aim.y-=.22
   if(a.root.getWorldDirection(new V()).dot(aim.clone().sub(start).normalize())>-.7)continue
   const ace=k===3
   m.cool=ace?.55+Math.random()*.3:1+Math.random()*.8;a.flare=.09
   const tip=a.prop.localToWorld(new V(0,.01,-.59));fxShot(true,0,.6/(1+dist(player,a)*.08))
   if(Math.random()<(foe.ridge?.dark>elapsed-.5?.7:ace?.6:holding(id)?.19:.24)*(foe.ridge?.boss?.5:1))damage(foe,ace?52:22+Math.random()*10,a,aim,null)
   else aim.add(new V(rand(-1.1,1.1),rand(-.5,.6),rand(-1.1,1.1)))
   trace(tip,aim)
  }
 }
 function writing(a,dt){
  const e=eliasSpot()
  a.root.position.set(e.x,HUT.y,e.z);a.root.rotation.y=0;a.vel.set(0,0,0);a.target=null;a.prop.visible=false;a.lowPose=0
  animateActor(a,dt,0);restPose(a,1,0);StoryCast.face(a,dt)
 }

 // --- the twelve guards Elias already dealt with ---------------------------
 const fallen=[[-1.9,-82.2,.4],[1.8,-82.9,2.3],[-2.7,-84.6,1.2],[2.6,-85.3,-.6],[-1.1,-85.5,2.9],[.9,-78.3,.9],[-3.1,-78.6,-1.2],[3.6,-77.2,2.1],[-5.4,-76,.2],[5.8,-80.2,1.5],[-6.2,-82.6,-2.2],[-.5,-74.8,-.4]]
 function bodies(on){
  for(const [i,[u,z,turn]] of fallen.entries()){
   if(!on&&!StoryCast.people.has('guard/'+(20+i)))continue
   const a=StoryCast.actor('guard',20+i)
   if(!on){a.root.visible=a.shadow.visible=false;continue}
   if(a.root.visible)continue
   StoryCast.deploy(a,{x:X0+u,z},0);a.shadow.visible=false;a.prop.visible=false
   animateActor(a,.1,0)
   for(const [n,[arm,fore]] of a.joints.entries()){arm.rotateX((hash(i*5+n)-.3)*1.1);arm.rotateZ((hash(i*9+n)-.5)*1.1);fore.rotateX(hash(i*3+n)*.9)}
   for(const [n,leg] of a.legs.entries()){leg.thigh.rotateX((hash(i*7+n)-.5)*.6);leg.shin.rotateX(-hash(i*11+n)*.7)}
   const back=hash(i*13)<.5
   a.root.rotation.set(back?PI/2-.04:-PI/2+.04,turn,0,'YXZ')
   a.root.position.y=stairY(X0+u,z)+(back?.17:.14)
   a.root.updateMatrixWorld(true);StoryCast.face(a,0)
   wetSurface(new V(X0+u+.6*sin(turn)*(back?1:-1),a.root.position.y,z+.6*cos(turn)*(back?1:-1)),.3+hash(i)*.2)
  }
 }

 // --- flow -----------------------------------------------------------------
 let fresh=0,grown=0,open=0,talk=0,said=new Set(),blocker=null
 function shut(on){
  if(on&&!blocker)blocker=TheatreWorld.temporary(HUT.x,HUT.y+1.04,HUT.z+HUT.d/2,1.24,2.08,.1)
  if(!on&&blocker){TheatreWorld.remove(blocker);blocker=null}
 }
 function setup(){
  if(!active)return
  build();root.visible=true
  for(const desc of solidsOf)TheatreWorld.temporary(...desc)
  structures.push(...built)
  setBridge(false);quiet()
  lampDead=false;seen=0;shotsBefore=0;marked=1;mark(0);open=0;blocker=null;shut(true)
  mates.clear();said.clear();troop(true);troop(false)
  TrailNavigation.reset();renderer.shadowMap.needsUpdate=true
 }
 function enter(s,st,restored){
  if(!active)return
  const id=st.id
  done=0
  if(restored){retire();mates.clear()}
  lampDead=!!s.flags.lamp;shotsBefore=s.stats.shots
 const opened=past(s,'r-hold')
  if(opened){open=1;shut(false)}
  if(broken!==past(s,'r-ravine'))setBridge(past(s,'r-ravine'))
  wantSky=id==='r-dawn'?-.008:holding(id)?-.05:-.085
  if(restored)sky=wantSky
  lastCell=''
  for(let i=0;i<12;i++)openForest()
  TrailNavigation.reset()
  aimed=null;timers=[]
  if(id==='r-lamp')s.flags.light=false
  s.point=id==='r-station'?at(0,HUT.z+HUT.d/2+1.05):id==='r-lamp'?new V(X0+towers[2][0],LAMP().y-1.32,towers[2][1]):id==='r-ravine'?ladderUp.step.clone():TrailNavigation.safe(st.x,st.z)||at(0,st.z)
  if(id==='r-lamp'||id==='r-ravine')ObjectiveSite.show({...st,x:s.point.x,z:s.point.z})
  if(past(s,'r-station'))bodies(true)
  if(!Campaign.guest())muster(s)
  if(id==='r-duel'||id==='r-lamp'||holding(id))for(const a of foes())a.hp=0,a.root.visible=a.shadow.visible=false
  deploy(id)
  clock=sent=sending=killed=pending=nextWave=wave=ofWave=0;warned=false;bombIn=14;bossAt=0;s.flags.boss=0
  if(id==='r-hold'){s.blocked=true;s.flags.joined=false}
  if(['r-duel','r-camp','r-bridge','r-assault'].includes(id))s.blocked=true
  const line={'r-camp':s.flags.camp?'':'near','r-climb':'climb','r-bridge':'ledge','r-ravine':'river','r-lamp':'tower','r-duel':'duel','r-hold':'hold','r-assault':'assault','r-dawn':restored?'':'held'}[id]
  if(line&&!Campaign.guest())talk=id==='r-camp'?2.5:id==='r-climb'?4:.9,said.delete(line),s.flags.line=line;else s.flags.line=''
 }
 function once(s,key){if(said.has(key)||Campaign.guest())return;said.add(key);Lines.play(s,key)}
 // A long drop hurts, from a tower ladder or over the edge of the gorge.
 let peak=0,air=false
 function tumble(){
  const y=player.root.position.y
  if(Ladders.on||!(jump>0)){
   if(air&&!Ladders.on&&peak-y>6.5&&past(Campaign.current,'r-ravine')&&player.hp>0)damage(player,Math.min(60,Math.round((peak-y)*3.4)),null,null,null,'fall')
   air=false;peak=y
  }else{air=true;peak=Math.max(peak,y)}
 }
 // Off the bridge is a long way down.
 function drop(s){
  const p=player.root.position
  if(p.y>13.5||abs(p.z)>10||abs(p.x-X0)>60||player.hp<=0||past(s,'r-ravine')||Ladders.on)return
  const z=11.5,q=TrailNavigation.safe(X0,z)
  $('blackout').animate([{opacity:1},{opacity:1,offset:.4},{opacity:0}],{duration:900})
  jump=up=0;player.vel.set(0,0,0);place(player,q.x,q.z)
  if(prefs.immortal)return
  player.hp=Math.max(1,player.hpBefore??player.hp);damage(player,34,null,null,null,'fall');toast('You fell into the ravine')
 }
 function tick(s,dt){
  if(!active||!root)return
  sky=mix(sky,wantSky,1-Math.exp(-dt*(s.cinema==='ridge-dawn'?.06:.12)))
  const blink=sin(now*2.2)>0?1:.12
  antennaGlow.material.opacity=blink
  room.intensity=past(s,'r-duel')||s.cinema?(17+1.1*sin(now*13)+.6*sin(now*31)):0
  door.rotation.y=-open*1.95
  lampFrame(s,dt);if(dt)effects(s,dt)
  if(s.cinema!=='ridge-flares')wearOfficer(s.step?.id==='r-assault'&&s.flags.boss?actors[s.flags.boss]:null)
  if(s.cinema){if(scenes[s.cinema])film(s,dt);return}
  if(s.done||!s.step||!dt)return
  drop(s);tumble();player.hpBefore=player.hp
  // Trees and rocks stream in with the player. Walkers need the current map.
  if((fresh-=dt)<0){fresh=.6;let k=0;for(const id of regions.keys())for(let i=0;i<id.length;i++)k=(k*31+id.charCodeAt(i))|0;if(k!==grown){grown=k;TrailNavigation.reset()}}
  lampShot(s)
  const id=s.step.id,p=player.root.position
  if(Campaign.guest()){
   snipers(s,dt)
   s.hint=Ladders.hint()
   if(past(s,'r-station'))bodies(true)
   const e=person(3);if(id==='r-hold'&&!s.flags.joined&&e.root.visible)writing(e,dt)
   return
  }
  if(s.flags.line&&(talk-=dt)<0&&!Lines.busy(s)){once(s,s.flags.line);s.flags.line=''}
  companions(s,dt)
  const near=()=>StoryEncounter.targets().filter(a=>a.hp>0)
  if(id==='r-camp'){
   const left=foes(),loud=left.some(a=>a.ridge.alert)
   s.blocked=true
   if(!s.flags.camp){
    s.objective='Follow Captain Jackson';s.counter=''
    if(near().some(a=>a.root.position.z<98.6&&abs(a.root.position.x-X0)<40)){s.flags.camp=true;begin(s,'ridge-camp');return}
   }else{
    s.objective='Clear the supply camp';s.counter='Soldiers left   '+left.length+'/10'
    s.hint=loud?left.length&&left.length<4?Math.round(Math.min(...left.map(a=>dist(a,player))))+' m away':'':left.length>8?'Stay low. '+keyName('Mouse0')+' with the knife from behind is silent':''
    if(loud&&left.length>4&&s.stageTime>1)once(s,'loud')
   }
   if(!left.length){done+=dt;s.counter='Camp clear';once(s,'cleared');if(done>2.4){s.blocked=false;Campaign.enter(s.index+1);return}}
  }
  if(id==='r-climb'){
   const n=foes().length
   s.counter=''
   if(n&&foes().some(a=>away(a.root.position,p)<24))s.hint=keyName('Mouse0')+' with the knife behind a guard is silent'
   else s.hint=''
  }
  if(id==='r-bridge'){
   s.blocked=true
   s.counter=lampDead?'Searchlight out':s.flags.spotted?'Spotted':''
   s.hint=lampDead||s.flags.spotted||p.z<8?'':'Crouch and cross when the light swings away'
   if(near().some(a=>a.root.position.z<.6&&a.root.position.z>-9&&a.root.position.y>18&&abs(a.root.position.x-X0)<1.4)){begin(s,'ridge-fall');return}
  }
  if(id==='r-ravine'){
   const left=foes().length;s.counter=left?'Soldiers on the river   '+left:'River clear';s.hint=''
   if(p.x<X0+8)once(s,'ladder')
  }
  if(id==='r-lamp'){
   s.hint=''
   if(!s.flags.light){s.counter='';s.objective='Climb the searchlight tower'}
   else{
    counter(s,dt);s.blocked=true
    s.objective='Blind them with the light';s.counter='Soldiers left   '+(8-killed)+'/8'
    s.hint=onTower(p)?'The light goes where you look. Soldiers caught in it cannot shoot.':'Climb back up to aim the light'
    if(pending>=8&&killed>=8){done+=dt;s.counter='They fell back';if(done>2.2){s.blocked=false;s.flags.lamp=lampDead=true;Campaign.enter(s.index+1);return}}
   }
  }
  if(id==='r-duel'){
   clock+=dt
   const n=snipers(s,dt)
   s.blocked=true;s.counter='Snipers left   '+n+'/3'
   s.objective='Shoot the three snipers'
   s.hint=clock<14&&propIndex!==3?keyName('Digit8')+' takes out the sniper rifle':''
   if(!n){done+=dt;s.counter='Snipers down';if(done>1.6){s.blocked=false;once(s,'duelwon');Campaign.enter(s.index+1);return}}
  }else glints.forEach(g=>g.visible=false)
  if(id==='r-station'&&p.z<-66)once(s,'quiet')
  if(holding(id)){
   const total=TOTAL(id)
   clock+=dt;s.blocked=true
   waves(s,dt);if(id==='r-assault')grenadier(s,dt)
   const boss=bossAt&&actors[bossAt],alive=boss?.hp>0&&boss.ridge?.boss
   if(id==='r-hold'){
    sending+=dt;sent=Math.min(1,sending/SEND);s.progress=sent
    if(sent>.5)once(s,'half')
    if(sent>=1&&!s.flags.joined){s.flags.joined=true;once(s,'join')}
   }
   s.counter=alive?'Major Kuroda   '+Math.ceil(100*boss.hp/boss.ridge.full)+'%':'Soldiers left   '+(total-killed)+'/'+total
   s.objective=id==='r-assault'?alive?'Stop Major Kuroda':'Hold the station':sent<1?'Hold the station   /   Message '+Math.floor(sent*100)+'%':'Finish them off'
   if(s.flags.boss&&!alive&&bossAt)once(s,'bossdown')
   if(killed>=total&&(id!=='r-hold'||sent>=1||(sending+=dt*9))){
    if(id==='r-hold'&&sent<1)return
    s.progress=id==='r-hold'?1:0;done+=dt;s.counter=id==='r-hold'?'They stopped':'The ridge is quiet'
    if(done>2.6&&player.hp>0&&!collapse){
     s.blocked=false
     if(id==='r-hold')begin(s,'ridge-flares');else Campaign.enter(s.index+1)
     return
    }
   }
  }
  const rung=Ladders.hint();if(rung&&!(id==='r-lamp'&&!s.flags.light&&onTower(p)&&!Ladders.on))s.hint=rung
 }

 // --- scenes ---------------------------------------------------------------
 const ease=(t,a,b)=>smooth((t-a)/(b-a))
 let extras=[],crowd=[],fell=0
 // Twelve soldiers who only appear in scenes, made once when the mission loads.
 function troop(on){
  if(on||crowd.length)crowd=Array.from({length:12},(_,i)=>StoryCast.actor('guard',40+i))
  for(const a of crowd){a.root.visible=a.shadow.visible=!!on;a.lowPose=0;a.vel.set(0,0,0)}
  return crowd
 }
 // Put one hand somewhere in the world, after the body has been posed.
 function reachFor(a,side,p){
  const [arm,fore,hand]=a.joints.find(j=>j[3]===side)||a.joints[0]
  a.root.updateMatrixWorld(true)
  solveBodyChain(a,{thigh:arm,shin:fore,foot:hand},side>0?1:0,arm.getWorldPosition(new V()),fore.getWorldPosition(new V()),hand.getWorldPosition(new V()),p.clone(),new V(side*.5,-.5,.5).applyQuaternion(a.root.quaternion),hand.getWorldQuaternion(new T.Quaternion()))
 }
 function stand(s,list){
  const ids=s.members.length?s.members.map(m=>m.id).sort((a,b)=>a-b):[0]
  extras=ids.slice(0,list.length).map((id,i)=>{
   const a=StoryCast.actor('player',i),[u,z,y]=list[i]
   StoryCast.deploy(a,{x:X0+u,z},y);a.prop.visible=false;a.lowPose=0;return a
  })
  return extras
 }
 function look(e,f,fov){
  const shakeBy=(prefs.motion??1)*.006
  camera.up.set(0,1,0);camera.position.copy(e);camera.position.y+=sin(now*1.7)*shakeBy;camera.position.x+=sin(now*1.1)*shakeBy
  camera.lookAt(f);camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 }
 const put=(s,k,u,z,yaw)=>{const a=bring(s,k,{x:X0+u,z},yaw);a.prop.visible=false;return a}
 const all=s=>[...party(s).map(person),...extras]
 function idle(s,dt,low=0,focus={}){
  for(const a of all(s)){
   if(a.sitting){writing(a,dt);continue}
   a.lowPose=mix(a.lowPose||0,low,1-Math.exp(-dt*5));StoryCast.idle(a,dt,focus[a.pacific.profile.role]||focus.any||null)
  }
 }
 const scenes={
  'ridge-arrive':{time:26,
   open(s){
    const z=START
    put(s,0,bend(z)-.35,z-1.5,.15);put(s,1,bend(z)+1.05,z-.7,0);if(solo(s))put(s,2,bend(z)+.75,z+1.25,0)
    stand(s,[[bend(z)-.65,z+.7,0],[bend(z)+.75,z+1.25,0],[bend(z)-1.3,z+2,0],[bend(z)+.1,z+2.5,0],[bend(z)-.7,z+3.2,0],[bend(z)+1,z+3.4,0]])
    for(const a of all(s))a.lowPose=1
    Lines.title(s,0,s.mission.card)
   },
   frame(s,t,dt){
    Lines.title(s,t,s.mission.card)
    const j=person(0).root.position,z=START
    idle(s,dt,1,{any:t>13.4&&t<15.6||t>18.4&&t<22.2?j:at(bend(START-18),START-18),jackson:t>8.3&&t<22.2?(extras[0]?.root.position):at(bend(START-18),START-18)})
    if(t<8.2){const k=ease(t,3,8.2);look(at(bend(z)+mix(2.1,1.5,k),z+mix(4.8,3.9,k),mix(2.3,1.15,k)),at(bend(START-10),START-10,mix(5.2,2,k)),mix(54,50,k))}
    else if(t<13.4)look(at(bend(z)-.9,z-3.6,.82),j.clone().add(new V(.12,.98,0)),34)
    else if(t<15.6)look(at(bend(z)+.15,z-1,.86),extras[0].root.position.clone().add(new V(.05,.98,0)),38)
    else if(t<18.4)look(at(bend(z)-.95,z-3.4,.8),j.clone().add(new V(.12,.98,0)),32)
    else if(t<22.2){const b=solo(s)?person(2):extras[1]||extras[0];look(at(bend(z)-.35,z-.75,.95),b.root.position.clone().add(new V(0,.98,0)),40)}
    else{const k=ease(t,22.2,26);look(at(bend(z)+mix(-.2,-.6,k),z+mix(3.4,1.1,k),mix(1.9,1.64,k)),at(bend(START-13),START-13,2),mix(58,78,k))}
   },
   close(s){
    Lines.hide()
    const p=TrailNavigation.safe(X0+bend(START+1),START+1.4);place(player,p.x,p.z);yaw=.2;pitch=.02
    if(s.index===0&&!s.begun){s.begun=true;Campaign.enter(0)}
   }},
  'ridge-camp':{time:11.5,keep:true,
   open(s){
    const z=98
    put(s,0,bend(z)-1.5,z-.1,0);put(s,1,bend(z)+1.1,z+.5,0);if(solo(s))put(s,2,bend(z)+.2,z+1.5,0)
    for(const a of all(s))a.lowPose=1
   },
   frame(s,t,dt){
    const c=at(bend(CAMP),CAMP),j=person(0).root.position
    idle(s,dt,1,{any:c})
    for(const a of foes()){a.vel.set(0,0,0);animateActor(a,dt,0);StoryCast.face(a,dt)}
    if(t<3.6){const k=ease(t,0,3.6);look(j.clone().add(new V(mix(1.9,1.2,k),mix(1.5,1.25,k),mix(2.7,2,k))),c.clone().add(new V(0,1,4)),mix(58,50,k))}
    else if(t<7.8){const k=ease(t,3.6,7.8);look(c.clone().add(new V(mix(12.5,4,k),mix(7.2,4.6,k),mix(13,9.5,k))),c.clone().add(new V(mix(1.5,0,k),.6,0)),mix(56,48,k))}
    else{const k=ease(t,7.8,11.5);look(c.clone().add(new V(mix(-3.6,-3.1,k),.95,mix(3.4,4.1,k))),c.clone().add(new V(.6,1.1,.2)),mix(46,40,k))}
   },
   close(s){mates.clear();if(!Campaign.guest())muster(s)}},
  'ridge-fall':{time:17.5,
   open(s){
    setBridge(false)
    put(s,0,-.1,6.2,0);put(s,1,.5,13.2,0);if(solo(s))put(s,2,-.7,14,0)
    stand(s,[[.05,3.4,0],[-.35,4.6,0],[.4,5,0],[-.3,7.2,0],[.35,7.6,0],[0,8.2,0]])
    const g=troop(true)
    for(const [i,a] of g.entries()){const on=i<2;a.root.visible=a.shadow.visible=on;if(on)StoryCast.deploy(a,{x:X0+[-1.55,1.7][i],z:[-9.9,-10.4][i]},PI)}
    g[0].prop.visible=false;fell=0
   },
   frame(s,t,dt){
    const you=extras[0],j=person(0),cap=j.root.position,[axe,mate]=crowd
    // The walk across, then both halves go.
    const go=Math.min(t,4.3),swing=t<4.3?0:Math.min(1,ease(t,4.3,5.35)+.07*sin((t-5.3)*7)*Math.exp(-Math.max(0,t-5.3)*2.4)*(t>5.3?1:0))
    if(t<6||t>12.4)hang(swing*(t>4.3?1:0));else hang(1+.012*sin(t*2.1))
    idle(s,dt,0,{any:at(0,-20)})
    for(const a of crowd)if(a.root.visible){animateActor(a,dt,0);StoryCast.face(a,dt)}
    const walkers=[[you,3.4],[extras[1],4.6],[extras[2],5],[j,6.2]]
    if(t<4.3){
     for(const [a,z] of walkers)if(a){a.root.position.set(a.root.position.x,0,z-go*1.05);a.root.position.y=deck(X0,clamp(a.root.position.z,-8.9,8.9))??DECK;a.root.rotation.y=0;animateActor(a,dt,1.05);StoryCast.relax(a,dt);StoryCast.face(a,dt)}
    }
    const chop=Math.max(0,sin((t-2.5)*5.2))
    if(axe.root.visible){const p=at(-.99,-9.3).setY(DECK+1.25);reachFor(axe,1,new V(p.x-.1,p.y+.55*chop,p.z-.14));officerSet.visible=false}
    if(t>2.4&&t<4.3&&Math.floor((t-2.5)*5.2/TAU)!==Math.floor((t-dt-2.5)*5.2/TAU)){noise(760,.5,.1);particles(at(-.95,-9.2).setY(DECK+1.2),false,4)}
    if(t>=4.3&&fell<1){fell=1;noise(240,.8,.9);noise(1400,.6,.5);noise(620,.6,.7,.35);tone(120,40,.5,.8);for(let i=0;i<6;i++)particles(at(rand(-1,1),rand(-8,0)).setY(DECK+.4),false,5);axe.root.visible=axe.shadow.visible=mate.root.visible=mate.shadow.visible=true}
    // Jackson holds on to what is left of the bridge, and to you.
    const hung=(L,n)=>new V(X0,DECK+.1-L*sin(1.16)+n*cos(1.16),9.1-L*cos(1.16)-n*sin(1.16))
    if(t>=4.3&&t<12.2){
     const drop=ease(t,4.3,5.35),slip=.16*ease(t,9.2,10.4),pull=t>11.3?(t-11.3)**2*5:0
     for(const a of extras.slice(1))a.root.visible=a.shadow.visible=false
     const seat=hung(5.3,.3),grip=hung(4.1,.1),low=hung(6.95+slip,1.05)
     if(t<5.5)seat.lerpVectors(new V(X0,deck(X0,1.7)??DECK,1.7),hung(5.2,.28),drop),low.lerpVectors(new V(X0,deck(X0,-1)??DECK,-1),hung(6.95,1.05),drop)
     cap.copy(seat);cap.y-=pull*.4;you.root.position.copy(low);you.root.position.y-=pull
     for(const a of [j,you]){a.root.rotation.y=a===j?.15:PI;a.prop.visible=false;a.vel.set(0,0,0)}
     you.root.rotation.y=PI;j.root.rotation.set(-.62*drop,.15,0,'YXZ');j.lowPose=.45*drop;you.lowPose=0
     animateActor(j,dt,0);animateActor(you,dt,0)
     const hand=low.clone().add(new V(.12,1.98,.12));hand.y-=pull
     j.root.position.copy(seat).y-=pull*.4
     reachFor(j,-1,grip);reachFor(j,1,hand);reachFor(you,1,hand);StoryCast.face(j,dt);StoryCast.face(you,dt)
     if(t>10.5&&fell<2){fell=2;noise(1700,.5,.12);noise(700,.4,.2,.05);particles(grip,false,6)}
     if(t>11.25&&fell<3){fell=3;noise(900,.6,.2);tone(260,60,.3,.6)}
    }
    const P=hung(5.6,.6)
    renderer.domElement.style.opacity=String(t>12&&t<14.4?t<12.5?1-ease(t,12.1,12.5):ease(t,13.5,14.4):1)
    if(t<2.4){const k=ease(t,0,2.4);look(at(mix(7.4,6.6,k),mix(5.5,3.4,k)).setY(DECK+mix(2.9,2.2,k)),at(0,mix(3.4,1.8,k)).setY(DECK+.8),mix(52,47,k))}
    else if(t<4.3)look(at(.55,-12.1).setY(DECK+1.75),at(-.75,-8.6).setY(DECK+1.1),44)
    else if(t<5.9){const k=ease(t,4.3,5.9);look(at(11.5,-2.2).setY(DECK+mix(2.4,.6,k)),at(0,2.6).setY(DECK-mix(.4,5,k)),58)}
    else if(t<8.6){const k=ease(t,5.9,8.6);look(P.clone().add(new V(mix(4,3.4,k),.9,mix(-2.6,-2.2,k))),P.clone().add(new V(0,.75,-.2)),mix(50,45,k))}
    else if(t<11.35)look(you.root.position.clone().add(new V(.28,1.42,-.42)),j.head.getWorldPosition(new V()),mix(56,50,ease(t,8.6,11)))
    else if(t<12.6){const k=(t-11.35)/1.2;look(new V(X0+.3,mix(14.4,6.2,k*k),mix(4.4,2,k)),new V(X0,18.5,7),mix(58,74,k))}
    else{
     if(fell<4){fell=4;noise(420,1,1.6);noise(1900,.6,.9,.05);noise(260,.7,2.6,.3);for(const a of [...all(s),...crowd])a.root.visible=a.shadow.visible=false;hang(1);debris.visible=true;j.root.rotation.set(0,0,0);player.root.position.set(X0+41,ground(X0+41,stream(41)),stream(41));lastCell=''}
     const k=ease(t,13.4,17.5),x=X0+mix(43.4,41,k),y=ground(x,stream(x-X0))
     look(new V(x,max(y+mix(.62,1.5,k),5.75),stream(x-X0)+.2),new V(X0+28,y+mix(2.6,1.5,k),.5),mix(84,78,k))
     camera.rotateZ(.34*(1-ease(t,13.6,16.6))*cos(t*1.6))
    }
   },
   close(s){
    renderer.domElement.style.opacity='';person(0).root.rotation.set(0,0,0);troop(false);setBridge(true);s.flags.spotted=!!s.flags.spotted
    const n=s.room?.local||0,u=40.6+.9*(n%3),q=TrailNavigation.safe(X0+u,stream(u)+.7*(Math.floor(n/3)%3-.5))||at(u,stream(u))
    place(player,q.x,q.z);yaw=PI/2;pitch=.02;mates.clear()
    if(!Campaign.guest()){s.flags['r-bridge']=true;Campaign.enter(s.index+1)}
   }},
  'ridge-flares':{time:15.5,
   open(s){
    s.flags.joined=true;s.flags.elias=true
    put(s,0,-7.1,-72.7,PI/2);put(s,1,-4.6,-69.6,PI/2+.3);if(solo(s))put(s,2,-6.2,-75.2,PI/2);put(s,3,-4.5,-73.9,PI/2)
    stand(s,[[-6.8,-70.9,PI/2],[-6.3,-76.6,PI/2],[-5.4,-77.6,PI/2],[-5.6,-70.2,PI/2],[-4.4,-76.2,PI/2],[-3.4,-71.4,PI/2]])
    for(const a of all(s))a.prop.visible=true
    for(const [i,a] of troop(true).entries()){
     const b=-1.2+(i-5.5)*.095,r=i?30.5+1.8*hash(i*3):27.2,q=i?safe(r*sin(b),-79+r*cos(b)):safe(27.2*sin(-1.2),-79+27.2*cos(-1.2))
     StoryCast.deploy(a,q,Math.atan2(q.x-X0,q.z+79));a.lowPose=1;a.home=q.clone();a.prop.visible=!!i
    }
    fell=0
   },
   frame(s,t,dt){
    const west=at(-30,-68),e=person(3).root.position,j=person(0).root.position,boss=crowd[0],b=boss.home
    idle(s,dt,t>13?.8:.15,{any:west})
    const up=ease(t,6.3,8.4),run=Math.max(0,t-12.7),raised=ease(t,10.5,11.2)
    for(const [i,a] of crowd.entries()){
     a.lowPose=1-ease(t,6.2+hash(i)*1.3,7.4+hash(i)*1.3)
     const d=new V(X0,0,-79).sub(a.home).setY(0).normalize(),k=run*(3+hash(i*7)),x=a.home.x+d.x*k,z=a.home.z+d.z*k
     a.root.position.set(x,stairY(x,z),z);a.vel.copy(d).multiplyScalar(run?3.4:0);animateActor(a,dt,run?3.4:0);StoryCast.face(a,dt)
    }
    const aim=boss.root.position.clone().add(new V(0,2.05,0)).add(new V(X0,0,-79).sub(b).setY(0).normalize().multiplyScalar(mix(-.1,.25,raised))).add(new V(.42,0,0).applyAxisAngle(upAxis,boss.root.rotation.y))
    if(raised>0)reachFor(boss,1,aim);wearOfficer(boss,raised)
    if(t>3.3&&fell<1){fell=1;whistle()}
    if(t>4&&fell<2){fell=2;noise(3000,.4,1.4);tone(500,1900,.06,1.1)}
    if(t>6.3&&fell<3){fell=3;rustle(at(-26,-69),20);flock(at(-27,-66))}
    if(t>12.6&&fell<4){fell=4;whistle();rustle(at(-25,-70),20)}
    const out=new V(X0,0,-79).sub(b).setY(0).normalize(),side=new V(-out.z,0,out.x)
    if(t<2.9){const k=ease(t,0,2.9);look(e.clone().add(new V(mix(-1.75,-1.55,k),1.52,.12)),e.clone().add(new V(0,1.5,0)),mix(44,38,k))}
    else if(t<6.3){const k=ease(t,2.9,6.3);look(j.clone().add(new V(mix(2.6,2,k),mix(1.95,1.8,k),mix(1.3,.9,k))),at(-27,-68).setY(HILL+mix(-3,1.5,k)),mix(58,52,k))}
    else if(t<10.2){const k=ease(t,6.3,10.2);const eyeAt=b.clone().addScaledVector(out,4.6).addScaledVector(side,mix(-5.4,4.2,k));eyeAt.y=Math.max(b.y+1.7,ground(eyeAt.x,eyeAt.z)+1.3);look(eyeAt,b.clone().addScaledVector(out,-3).addScaledVector(side,mix(-2.4,2.2,k)).add(new V(0,1.05,0)),mix(52,46,k))}
    else if(t<12.7){const k=ease(t,10.2,12.7);look(b.clone().addScaledVector(out,mix(2.1,1.7,k)).addScaledVector(side,.7).add(new V(0,1.05,0)),b.clone().add(new V(0,1.72,0)),mix(44,39,k))}
    else look(b.clone().addScaledVector(out,11).add(new V(0,2,0)).setY(Math.max(ground(b.x+out.x*11,b.z+out.z*11)+2.1,b.y+1.6)),boss.root.position.clone().add(new V(0,1.25,0)),mix(46,58,run/2.8))
   },
   close(s){
    troop(false);officerSet.visible=false;mates.clear()
    const n=s.room?.local||0,p=safe(-2.4+1.5*(n%3),-72.6-1.3*Math.floor(n/3));place(player,p.x,p.z);yaw=PI/2-.1;pitch=-.04
    ammo=propCapacity[propIndex];player.hp=Math.max(player.hp,100)
    if(!Campaign.guest()){s.flags['r-hold']=true;Campaign.enter(s.index+1)}
   }},
  'ridge-door':{time:33,
   open(s){
    bodies(true)
    const n=HUT.z+HUT.d/2
    put(s,0,.95,n+1.5,.2);put(s,1,-1.2,n+1.9,-.1);if(solo(s))put(s,2,.35,n+2.6,0)
    const e=put(s,3,0,HUT.z-HUT.d/2+1.32,0);e.sitting=true;s.flags.elias=true
    stand(s,[[-.05,n+.95,0],[.35,n+2.6,0],[-.9,n+2.9,0],[1.2,n+2.8,0],[0,n+3.5,0],[-1.6,n+3.4,0]])
    open=0
   },
   frame(s,t,dt){
    const n=HUT.z+HUT.d/2,e=person(3),y=HUT.y
    const was=open;open=t<1.25?0:ease(t,1.25,1.5)
    if(!was&&open){shut(false);noise(190,.7,.3);noise(1300,.4,.16);tone(96,50,.4,.25);for(let i=0;i<3;i++)particles(new V(HUT.x,y+1,n),false,5)}
    // They step inside once the dust settles.
    const go=ease(t,11.6,14.2),inside=[[.95,n-1.25],[-1.35,n-1.5],[.15,n-.7]]
    for(const k of [0,1,2]){const a=person(k);if(k===2&&!solo(s))continue;const [u,z]=inside[k],from=[[.95,n+1.5],[-1.2,n+1.9],[.35,n+2.6]][k];a.root.position.set(X0+mix(from[0],u,go),0,mix(from[1],z,go));a.root.position.y=stairY(a.root.position.x,a.root.position.z)}
    const you=extras[0];if(you){you.root.position.set(X0+mix(-.05,-.55,go),0,mix(n+.95,n-.95,go));you.root.position.y=stairY(you.root.position.x,you.root.position.z)}
    if(t>24&&e.sitting){e.sitting=false;e.root.position.set(X0+.15,HUT.y,HUT.z-HUT.d/2+1.95);e.root.rotation.y=2.5}
    const eyes=e.root.position.clone().add(new V(0,1.2,0))
    idle(s,dt,0,{any:eyes,elias:person(0).root.position})
    if(t<2.6)look(new V(HUT.x+1.5,y+1.35,HUT.z-.4),new V(HUT.x-.15,y+1.15,n),58)
    else if(t<6.1){const k=ease(t,2.6,6.1);look(new V(HUT.x-.35,y+mix(1.75,1.5,k),n+mix(.5,-.7,k)),new V(HUT.x+.1,y+mix(.5,1.05,k),HUT.z-HUT.d/2+.9),mix(64,52,k))}
    else if(t<12.1)look(new V(HUT.x-1.05,y+1.3,HUT.z-HUT.d/2+2.5),eyes.clone().add(new V(.05,-.08,0)),mix(44,39,ease(t,6.1,12)))
    else if(t<15)look(new V(HUT.x+.5,y+1.45,HUT.z-.9),new V(HUT.x-.05,y+1.42,n-1),50)
    else if(t<20.4)look(new V(HUT.x+1.2,y+1.15,HUT.z-HUT.d/2+2.3),eyes.clone().add(new V(0,-.06,0)),37)
    else if(t<23.8)look(new V(HUT.x+.1,y+1.5,HUT.z-.35),person(0).root.position.clone().add(new V(0,1.55,0)),32)
    else{const k=ease(t,24,33);look(new V(HUT.x+mix(-.55,-.35,k),y+1.62,HUT.z-mix(.2,.75,k)),e.root.position.clone().add(new V(0,1.56,0)),mix(40,33,k))}
   },
   close(s){
    for(const a of extras)a.root.visible=a.shadow.visible=false
    person(3).sitting=false;open=1;shut(false);TrailNavigation.reset()
    const p=at(0,-77.8);place(player,p.x,p.z);yaw=PI;pitch=-.02
    ammo=propCapacity[propIndex];player.hp=Math.max(player.hp,100)
    mates.clear()
    if(!Campaign.guest()){s.flags['r-station']=true;Campaign.enter(s.index+1)}
   }},
  'ridge-dawn':{time:39,
   open(s){
    bodies(false);mark(0);wantSky=.052
    const x=-.4
    put(s,3,x+.1,-73.75,PI);put(s,0,x-1.15,-72.4,-PI/2-.2);put(s,1,x+1.2,-72.1,PI/2+.3);if(solo(s))put(s,2,x+.75,-71.2,.4)
    stand(s,[[x-.55,-71.2,-.2],[x+.75,-71.2,.4],[x-1.6,-71.2,-.6],[x+1.7,-71,.6],[x,-70.6,0],[x-1,-70.4,0]])
    ObjectiveSite.hide()
   },
   frame(s,t,dt){
    const c=plans.position.clone().add(new V(0,.9,0)),e=person(3).root.position,j=person(0).root.position,h=person(1).root.position
    idle(s,dt,0,{any:t<14||t>16.6&&t<20?e:c,elias:t>22.4&&t<26?j:c,jackson:t>19.6&&t<24?e:c})
    if(t>27.2)mark(1);if(t>29.4)mark(2)
    if(t<6.2){const k=ease(t,0,6.2);look(c.clone().add(new V(mix(1.1,.62,k),mix(.75,.5,k),mix(1.15,.62,k))),c.clone().add(new V(.16,-.12,0)),mix(44,34,k))}
    else if(t<14)look(e.clone().add(new V(mix(.7,.4,ease(t,6,14)),1.5,1.75)),e.clone().add(new V(0,1.56,0)),34)
    else if(t<16.6)look(h.clone().add(new V(-1.5,1.55,-.55)),h.clone().add(new V(0,1.6,0)),34)
    else if(t<19.7)look(e.clone().add(new V(-.35,1.56,1.35)),e.clone().add(new V(0,1.58,0)),29)
    else if(t<22.4)look(j.clone().add(new V(1.5,1.6,.35)),j.clone().add(new V(0,1.62,0)),33)
    else if(t<26)look(e.clone().add(new V(.55,1.6,1.5)),e.clone().add(new V(0,1.57,0)),32)
    else if(t<32.4){const k=ease(t,26,32.4);look(c.clone().add(new V(mix(-.05,-.14,k),mix(1.05,.9,k),.42)),c.clone().add(new V(-.1,-.1,.1)),44)}
    else{const k=ease(t,32.4,39);look(c.clone().add(new V(mix(2.7,4.6,k),mix(1.15,3.3,k),mix(2.4,6.6,k))),c.clone().add(new V(0,mix(.5,1.2,k),-1)),mix(46,54,k));renderer.domElement.style.opacity=String(1-ease(t,36.6,38.8))}
   },
   close(){renderer.domElement.style.opacity='';for(const a of extras)a.root.visible=a.shadow.visible=false;mark(2);Campaign.finish()}}
 }
 const words={'ridge-arrive':'arrive','ridge-camp':'campview','ridge-fall':'fall','ridge-flares':'flares','ridge-door':'door','ridge-dawn':'dawn'}
 function begin(s,id){
  const c=scenes[id]
  if(!c||s.cinema===id)return
  build();root.visible=true;sanitize()
  if(carrying)requestField('drop',carrying)
  if(traversal?.ladder)traversal=null
  for(const o of bombs)o.art.removeFromParent()
  bombs=[];timers=[]
  if(id==='ridge-dawn')TheatreWorld.rain(0)
  s.cinema=id;s.flightTime=0;s.skip='Space   /   Skip';s.hint=''
  player.root.visible=player.shadow.visible=overlay.visible=false;$('hud').hidden=true
  glints.forEach(g=>g.visible=false)
  ObjectiveSite.hide()
  if(id!=='ridge-arrive'&&!c.keep)for(const a of foes()){a.hp=0;a.root.visible=a.shadow.visible=false}
  c.open(s);Lines.play(s,words[id])
 }
 function film(s,dt){
  const c=scenes[s.cinema],t=s.flightTime+=dt
  if(t>=c.time){complete(s);return}
  for(const list of [blood,traces])for(let i=list.length-1;i>=0;i--){const o=list[i];o.life-=dt;if(o.vel){o.vel.y-=dt*10;o.obj.position.addScaledVector(o.vel,dt)}if(o.life<0){scene.remove(o.obj);list.splice(i,1)}}
  c.frame(s,t,dt);Lines.seek(s,t)
 }
 function complete(s){
  const c=scenes[s.cinema]
  if(!c)return
  s.cinema=false;s.skip='';sanitize();Lines.stop(s)
  for(const a of extras)a.root.visible=a.shadow.visible=false
  extras=[];renderer.domElement.style.opacity=''
  player.root.visible=player.shadow.visible=overlay.visible=true;camera.up.set(0,1,0);$('hud').hidden=hideHUD
  jump=up=0
  c.close(s)
  if(s.done||!Campaign.active)return
  updatePlayer(0)
 }
 function clear(){
  if(!root)return
  retire();bodies(false);troop(false);quiet();if(traversal?.ladder)traversal=null;glints.forEach(g=>g.visible=false)
  for(const a of extras)a.root.visible=a.shadow.visible=false
  extras=[];mates.clear();said.clear();open=0;seen=0;done=0
  for(const [r,i] of roles){const a=StoryCast.people.get(r+'/'+i);if(a){a.ally=false;a.sitting=false;a.lowPose=0}}
  renderer.domElement.style.opacity=''
  if(active&&!blocker)shut(true)
 }
 function exit(){
  clear()
  if(!root)return
  root.visible=false;blocker=null;rails=[];broken=false;fireGlow.intensity=0;lastCell='';spot.intensity=room.intensity=0
  for(const m of built){const i=structures.indexOf(m);if(i>=0)structures.splice(i,1)}
 }
 Campaign.register({setup,enter,tick,clear,exit,
  interact(s,st,who){
   if(st.id==='r-lamp'){
    s.consume=true
    if(s.flags.light||foes().some(a=>a.ridge.kind==='gunner'&&a.hp>0))return
    s.flags.light=true;s.flags.lamp=lampDead=false;s.flags.aim=null;pending=killed=0;nextWave=2.2;done=0;s.blocked=true
    tone(210,640,.09,.5);noise(900,.2,.12);once(s,'light')
   }
   if(st.id==='r-station'){s.consume=true;begin(s,'ridge-door')}
   if(st.id==='r-dawn'){s.consume=true;begin(s,'ridge-dawn')}
  },
  skip(s){if(scenes[s.cinema])complete(s)},
  receive(s,m){
   if(!active||!m)return
   if(m.kind==='ridge-fx'){if(s.room&&!s.room.host)play(m);return}
   if(!s.room?.host)return
   if(m.kind==='ridge-aim'&&taken(s)&&!onTower(player.root.position)&&Array.isArray(m.p)&&m.p.length===3&&m.p.every(v=>Number.isFinite(v)&&abs(v)<999))s.flags.aim=m.p
   if(m.kind==='ridge-lamp'&&s.step.id==='r-bridge')killLamp(s)
   if(m.kind==='ridge-seen'&&s.step.id==='r-bridge'&&!s.flags.spotted)spotted(s)
  }})
 // Dry under the station roof, for the rain.
 const roof=p=>active&&abs(p.x-HUT.x)<HUT.w/2&&abs(p.z-HUT.z)<HUT.d/2?{x:HUT.x,z:HUT.z-.5,h:HUT.y}:null
 return {arm,roof,blinded,begin,complete,targets,sees,hold,shields,cast,foes,wake,get active(){return active},get root(){return root},
  // Distant trees are drawn while the fight comes out of them.
  get reach(){const s=active&&Campaign.current;return s&&(holding(s.step?.id)||s.cinema==='ridge-flares')?13:['r-camp','r-lamp','r-duel'].includes(s.step?.id)?7:0},
  use:()=>active&&(Ladders.on||Ladders.grab()),release:()=>active&&Ladders.drop(),block:()=>false,
  // Shared with the later missions.
  kit:{rustle,flock,whistle,bomb,play,later,stepFx,quiet,look,reachFor,plate,officerArt,wearOfficer,drawMap,get bombs(){return bombs}},
  debug:{towers,bend,at,battles,TOTAL,wild,stream,hang,setBridge,cue,ids,get broken(){return broken},get clock(){return clock},get bombs(){return bombs},set clock(v){clock=v},set sending(v){sending=v},get sent(){return sent},get killed(){return killed},get sky(){return sky},set sky(v){sky=wantSky=v}}}
})()
