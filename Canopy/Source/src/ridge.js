// Mission 2, The Man on the Ridge. A stretch of far jungle (world x around 230)
// becomes Red Ridge while the mission runs: a climb, a rope bridge over a ravine,
// a sniper ledge and a hilltop signal station. Soldiers use the shared rival
// roster, aim, damage and ragdolls. Companions draw fire but cannot die.
const Ridge=(()=>{
 const X0=230,DECK=20,HILL=23,HUT={x:X0,z:-84,w:8,d:7,y:HILL+.14}
 const TOTAL=30,SEND=100,RUSH=[6,36,68]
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
 const half=z=>z>19?2.7:z>-9?mix(8,2.7,smooth((z-13)/6)):z>-30?11:17
 const hill=(u,z)=>hypot(u,z+79)
 const ravine=(u,z)=>1-smooth((abs(z+.7*sin(u*.33)+.3*sin(u*.9))-6.3)/2)
 const towers=[[-11,-61.5,3.6],[11,-62.5,3.6],[6.2,-14.5,4.2]]
 const ledge=[[-5.2,-27.2],[-1.7,-28],[1.9,-28],[5.3,-27.3]]
 function height(x,z,level){
  const u=x-X0
  if(abs(u)>62||z>84||z<-132)return level
  const w=smooth((62-abs(u))/12)*smooth((84-z)/12)*smooth((z+132)/14)
  const bump=.16*sin(x*.7+z*.31)+.11*sin(z*.9-x*.43)
  const rock=1.5*sin(x*.31+z*.17)+1.1*sin(z*.43-x*.21)+.5*sin(x*.9+z*.7)
  // A cut path between rock shoulders.
  const d=abs(u-bend(z))-half(z)
  let path=grade(z)+bump*smooth((d+3)/3)+smooth(d/6.5)*(6.2+rock)
  // A round hill, ringed by higher ground.
  const r=hill(u,z)
  const knoll=HILL-6.6*smooth((r-18)/15)+bump*smooth((r-13)/6)+smooth((r-38)/11)*(7+rock)
  let h=mix(path,knoll,smooth((-40-z)/9))
  h=mix(h,5.4+.5*sin(x*.6),abs(z)<11?ravine(u,z):0)
  return mix(level,h,w)
 }
 // Trees need elbow room. Grass may grow everywhere but the worn path and huts.
 function roomy(x,z,r){
  const u=x-X0
  if(abs(u)>62||z>84||z<-132)return false
  if(abs(z)<10.5&&r>.2)return true
  const d=abs(u-bend(z))-half(z),h=hill(u,z)
  if(z<-40){
   if(abs(u)<HUT.w/2+.8+r&&abs(z-HUT.z)<HUT.d/2+.9+r)return true
   if(r<.2)return false
   return h<21+r||abs(u)<15&&z>-66||r>=.6&&h<35&&hash(Math.round(x*3)+Math.round(z*7))<.55
  }
  if(r<.2)return z>14&&d<-1.75
  return d<(z>19?.9:.3)+r
 }
 const SAG=.62
 function deck(x,z,feet=Infinity){
  if(feet===-Infinity)feet=Infinity
  const u=x-X0
  if(abs(u)<1.02&&abs(z)<=9){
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
 const sites=[{name:'Red Ridge',x:X0,z:34},{name:'Rope Bridge',x:X0,z:0},{name:'Sniper Ledge',x:X0,z:-26},{name:'Signal Station',x:X0,z:-84}]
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
 const land={height,clear:roomy,deck,light,sites}
 let active=false
 function arm(on){
  on=!!on
  if(on===active)return
  active=on;ridgeLand=on?land:null;sky=wantSky=-.085
  if(on)TrailNavigation.area(X0-40,-118,161,361);else TrailNavigation.area()
 }

 // --- scenery --------------------------------------------------------------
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
  for(const [a,b,w,d] of [[0,1.28,2.7,.09],[0,-1.28,2.7,.09],[1.28,0,.09,2.6],[-1.28,0,.09,2.6]]){
   part(g,lumber,x+a,top+.46,z+b,w,.92,d);wall(x+a,top+.46,z+b,w,.92,d)
  }
  for(let i=1;i<Math.floor(h/.42);i++)part(g,splitWood,x,y+i*.42,z-1.42,.62,.07,.07)
  part(g,iron,x,top+2.28,z,3.1,.07,3.1,0,false,.07)
 }
 function build(){
  if(root)return
  const before=seed;seed=19441102
  root=new T.Group();root.name='Red Ridge';scene.add(root)
  const g=group(root)
  // Rope bridge: planks follow the same curve as the walking surface.
  for(let i=0;i<46;i++){
   const z=-8.85+i*17.7/45,y=deck(X0,z)
   part(g,i%3?lumber:splitWood,X0+rand(-.03,.03),y-.045,z,1.72+rand(-.08,.08),.07,.31,rand(-.035,.035))
  }
  const rope=std(0x8d7650,{roughness:1})
  for(const s of [-1,1]){
   for(const up of [.5,1.02]){
    let last=null
    for(let i=0;i<=20;i++){
     const z=-9.3+i*18.6/20,p=new V(X0+s*.93,mix(DECK+.1,20.6,(9-z)/18)-SAG*(1-(clamp(z,-9,9)/9)**2)+up,z)
     if(last)tube(g,rope,last,p,.021)
     last=p
     if(up>1&&i%2===0)tube(g,rope,p,new V(p.x,p.y-1.04,z),.012)
    }
   }
   for(const z of [-9.3,9.3]){const y=ground(X0+s*1,z);part(g,splitWood,X0+s*1,y+.62,z,.2,1.7,.2);wall(X0+s*1,y+.6,z,.22,1.5,.22)}
   // Low rails follow the sag: they stop feet, not bullets or sight.
   for(let i=0;i<9;i++){const z=-8.1+i*2.025;wall(X0+s*.99,deck(X0,z)+.2,z,.07,.95,2.1)}
  }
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
  for(let i=0;i<3;i++){
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xe9f4ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
   s.visible=false;root.add(s);glints.push(s)
  }
  room=new T.PointLight(0xffb765,0,11,1.6);room.position.set(HUT.x+1.1,HUT.y+1.95,HUT.z-1.2);root.add(room)
  root.visible=false
  seed=before
 }
 // Merge the static boards by material and let bullets mark them.
 function consolidated(g){
  const n=structures.length
  consolidate(g)
  // Out of the valley's distance culling: that one measures from the old map.
  forts.splice(forts.indexOf(g),1);g.visible=true
  built=structures.splice(n)
  for(const m of built){m.geometry.computeBoundingBox();m.userData.extent=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)}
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
 function drawMap(p,w,h){
  p.fillStyle='#d9c79b';p.fillRect(0,0,w,h)
  for(let i=0;i<700;i++){p.fillStyle=i%2?'#8b74441c':'#fff6d81c';p.fillRect(hash(i)*w,hash(i+50)*h,22,2)}
  p.strokeStyle='#5c4c30';p.lineWidth=2
  for(let i=0;i<11;i++){p.globalAlpha=.28;p.beginPath();for(let x=0;x<=w;x+=8)p.lineTo(x,40+i*64+26*sin(x*.011+i*.7)+9*sin(x*.037+i));p.stroke()}
  p.globalAlpha=1;p.strokeStyle='#3e6f82';p.lineWidth=7;p.beginPath();for(let y=0;y<=h;y+=8)p.lineTo(560+70*sin(y*.011)+20*sin(y*.04),y);p.stroke()
  p.strokeStyle='#2b2317';p.lineWidth=5;p.strokeRect(14,14,w-28,h-28)
  const spots=[[170,560,'BAMBOO VALLEY'],[330,330,'RED RIDGE'],[200,140,''],[480,470,''],[640,250,''],[430,110,''],[760,520,''],[820,330,''],[860,120,'']]
  p.textAlign='center';p.font='bold 30px Georgia'
  for(const [i,[x,y,name]] of spots.entries()){
   const on=i<marked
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
 function lampFrame(s,dt){
  const on=!lampDead&&['r-climb','r-bridge'].includes(s.step?.id)||!lampDead&&s.cinema==='ridge-arrive'
  beam.visible=pool.visible=on;spot.intensity=on?230:0;lamp.getObjectByName('face').visible=on
  if(!on){seen=0;return}
  const goal=sweep(s.step?.id==='r-bridge'?s.stageTime:now)
  lamp.lookAt(goal);spot.target.position.copy(goal);spot.target.updateMatrixWorld()
  beam.position.copy(lampAt);beam.lookAt(goal);beam.scale.set(1,1,lampAt.distanceTo(goal)+1)
  pool.position.copy(goal);pool.position.y+=.06;pool.visible=goal.y>19
  if(s.cinema||s.step.id!=='r-bridge')return
  const p=player.root.position,d=Math.hypot(p.x-goal.x,p.z-goal.z),low=stance<.83||stride.low
  if(player.hp>0&&d<(low?1.55:2.05)&&p.z<9.6){
   seen+=dt
   if(seen>(low?.75:.4)&&!s.flags.spotted)spotted(s)
  }else seen=max(0,seen-dt*.7)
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

 // --- soldiers -------------------------------------------------------------
 let slots=[],clock=0,sent=0,killed=0,pending=0,nextWave=0,ready=false,done=0
 const foes=()=>slots.map(i=>actors[i]).filter(a=>a.hp>0&&a.ridge&&!a.condition?.yielded)
 function retire(){
  for(const i of slots){actors[i].ridge=null;actors[i].standoff=0}
  StoryEncounter.retire();slots=[]
 }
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
  if(id==='r-climb'){g(1,bend(41)+.4,41,'watch',PI*.8);g(2,bend(26)-.5,26,'watch',PI)}
  if(id==='r-bridge'){g(3,-2.6,-12.6,'watch',PI*.9);g(4,2.4,-16,'watch',-PI*.85)}
  if(id==='r-duel'){
   g(5,towers[0][0],towers[0][1],'sniper',PI,{phase:'down',left:2.2});g(6,towers[1][0],towers[1][1],'sniper',PI,{phase:'down',left:4.6})
   g(7,0,-63.4,'sniper',PI,{phase:'down',left:6.6})
  }
 }
 function wake(from=null,range=Infinity){
  for(const a of foes())if(a.ridge.kind!=='sniper'&&(!from||away(a.root.position,from)<range)&&!a.ridge.alert){a.ridge.alert=true;a.think=0;a.cool=Math.max(a.cool,.6)}
 }
 const sees=a=>a.ridge.alert?48:15
 const squadMates=()=>cast().filter(a=>a.root.visible&&a.ally)
 function targets(a){
  const r=a.ridge
  if(r.kind==='sniper')return []
  const list=StoryEncounter.targets().filter(p=>p.hp>0)
  if(r.alert){
   // Roughly half go for the players when they can see one. The rest take whoever
   // is closest, which is usually a squadmate at the sandbags.
   const bold=hash(actors.indexOf(a)*3.3+(a.generation||0))<[.25,.4,.55,.7][prefs.difficulty]
   const open=bold?list.filter(p=>dist(a,p)<40&&fieldHealth.screen(eye(a),eye(p))<runRules.rivals.dense):[]
   return open.length?open:[...list,...squadMates()]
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
  if(a.target&&!r.alert&&r.kind!=='sniper'){wake(a.root.position,30);r.alert=true}
  if(a.hp<r.hp-.5){r.hurt=elapsed;if(!r.alert&&r.kind!=='sniper'){r.alert=true;wake(a.root.position,14)}}
  r.hp=a.hp
  if(r.kind==='sniper'){
   a.vel.set(0,0,0);a.cool=9
   const t=r.target?.root.position||player.root.position,p=a.root.position
   return Math.atan2(p.x-t.x,p.z-t.z)
  }
  if(r.kind==='watch'&&!r.alert){
   if(away(a.root.position,a.post)>2.2)return angle
   a.vel.multiplyScalar(.0);r.turn=(r.turn||0)-dt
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
 // Three rushes of ten, each from a wider arc than the last.
 function waves(s,dt){
  const live=foes(),due=10*RUSH.filter(t=>clock>=t).length
  nextWave-=dt
  if(pending<due&&live.length<14&&nextWave<0){
   for(let i=1;i<actors.length;i++){
    const a=actors[i]
    if(a.hp>0&&a.ridge||a.fall)continue
    const wide=[.8,1.5,2.2][Math.floor(pending/10)],u=(hash(pending*3.1+1)*2-1)*wide
    let p=null
    for(let k=0;k<9&&!p;k++){
     const b=u+k*.17*(k%2?1:-1),q=safe(33*sin(b),-79+33*cos(b))
     if(StoryEncounter.targets().every(t=>away(q,t.root.position)>19))p=q
    }
    if(!p)break
    const near=(hash(pending*7.7)-.5)*1.6+u*.6
    const b=station(i,p.x,p.z,'wave',Math.atan2(p.x-X0,p.z+79),{alert:true,swerve:0,side:pending%2?1:-1})
    b.post=at(17*sin(near),-79+17*cos(near));b.standoff=15+hash(pending*5)*5;b.cool=1.2+hash(pending)
    pending++;nextWave=pending%5?.35:2.4
    break
   }
   if(nextWave<0)nextWave=.4
  }
  // Late stragglers come straight for the squad.
  const last=pending>=TOTAL&&live.length<4
  for(const a of live)if(a.ridge.age>38&&!a.target||a.ridge.age>75||last&&a.ridge.age>12){
   a.standoff=8
   const t=StoryEncounter.targets().find(p=>p.hp>0);if(t)a.post=t.root.position.clone()
   if(a.ridge.age>95&&away(a.root.position,player.root.position)>24||a.root.position.y<12){
    const q=safe(21*sin(a.ridge.side),-79+21*cos(a.ridge.side));place(a,q.x,q.z);StoryCast.guard(a,actors.indexOf(a)%6);a.ridge.age=20
   }
  }
  killed=pending-foes().length
 }

 // --- companions -----------------------------------------------------------
 const roles=[['jackson',0],['sergeant',0],['player',1],['elias',0]]
 const cast=()=>roles.map(([r,i])=>StoryCast.actor(r,i))
 const person=k=>StoryCast.actor(...roles[k])
 const solo=s=>!s.members.length||s.members.length<2
 const party=s=>[0,1,...(solo(s)?[2]:[]),...(s.index>=4||s.flags.elias?[3]:[])]
 const posts=[[-3.2,-69.2],[3.4,-69],[7.6,-72.4],[-7.4,-72.2]]
 let mates=new Map()
 function bring(s,k,p,yaw=0){
  const a=person(k)
  Escort.reset(a);StoryCast.deploy(a,p,yaw);a.ally=true;a.lowPose=0;a.target=null;a.prop.visible=false
  mates.set(k,{cool:1+hash(k),scan:0})
  return a
 }
 function muster(s){
  const p=player.root.position
  for(const k of party(s)){
   const a=person(k)
   if(a.root.visible&&a.root.position.distanceTo(p)<26&&mates.has(k))continue
   const q=k===3?eliasSpot(s):TrailNavigation.safe(p.x+[-1.2,1.3,-.3,0][k],p.z+[1,1.9,2.8,0][k])||p
   bring(s,k,q,k===3?PI:yaw)
  }
 }
 const eliasSpot=()=>({x:HUT.x,z:HUT.z-HUT.d/2+1.32})
 function goalFor(s,k){
  const p=player.root.position,id=s.step.id
  if(id==='r-hold')return at(...posts[k])
  if(id==='r-dawn')return k===3?at(.5,-73.6):at(...[[-1.9,-73.5],[-1.5,-71.2],[.9,-71.1]][k])
  if(id==='r-duel')return at(...ledge[[0,2,3][k]].map((v,i)=>i?v+1.05:v))
  if(id==='r-station')return at([-1.6,1.7,-.4][k],Math.max(-77.6,p.z+[-3.4,1.6,3][k]))
  // Jackson keeps a few steps ahead, the others behind. On the bridge they
  // wait for the player to get over first.
  let z=p.z+[-3.6,2.2,3.4][k]
  if(id==='r-climb'){z=Math.max(z,12.4+k*.9);if(foes().length)z=Math.max(z,p.z+1.6+k)}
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
   m.cool-=dt;m.scan-=dt;a.reaction=Math.max(0,(a.reaction||0)-dt)
   if(m.scan<0||a.target?.hp<=0){
    m.scan=.35+Math.random()*.2;a.target=null
    const from=eye(a)
    for(const b of enemies.filter(b=>dist(a,b)<42).sort((p,q)=>dist(a,p)-dist(a,q)).slice(0,5))
     if(fieldHealth.screen(from,eye(b))<runRules.rivals.dense){a.target=b;break}
   }
   const foe=a.target,goal=goalFor(s,k),far=away(a.root.position,goal)
   const under=id==='r-duel'||id==='r-hold'&&(!foe||m.cool>.5)
   a.lowPose=mix(a.lowPose||0,under&&far<1.2?.9:id==='r-climb'||id==='r-bridge'?.3:0,1-Math.exp(-dt*6))
   a.prop.visible=!!foe||id==='r-hold'||id==='r-duel'
   const focus=foe?.root.position||(far<1?id==='r-duel'?at(0,-62):id==='r-hold'?at(posts[k][0]*3,-45):player.root.position:null)
   Escort.follow(a,goal,dt,{speed:Math.min(5.2,2.3+far*.35),radius:.45,focus,separate:all,hold:!!foe&&id!=='r-hold'&&far<14})
   if(far>40){const q=TrailNavigation.safe(player.root.position.x,player.root.position.z+2);if(q){StoryCast.deploy(a,q,0);Escort.reset(a)}}
   if(!foe||m.cool>0||a.lowPose>.5)continue
   const start=eye(a),aim=eye(foe);aim.y-=.22
   if(a.root.getWorldDirection(new V()).dot(aim.clone().sub(start).normalize())>-.7)continue
   const ace=k===3
   m.cool=ace?.55+Math.random()*.3:1+Math.random()*.8;a.flare=.09
   const tip=a.prop.localToWorld(new V(0,.01,-.59));fxShot(true,0,.6/(1+dist(player,a)*.08))
   if(Math.random()<(ace?.72:.24))damage(foe,ace?52:22+Math.random()*10,a,aim,null)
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
  lampDead=false;seen=0;shotsBefore=0;marked=1;mark(0);open=0;blocker=null;shut(true)
  mates.clear();said.clear()
  TrailNavigation.reset();renderer.shadowMap.needsUpdate=true
 }
 function enter(s,st,restored){
  if(!active)return
  const id=st.id
  done=0
  if(restored){retire();mates.clear()}
  lampDead=!!s.flags.lamp;shotsBefore=s.stats.shots
  const opened=s.index>=4
  if(opened){open=1;shut(false)}
  wantSky=id==='r-dawn'?-.008:id==='r-hold'?-.05:-.085
  if(restored)sky=wantSky
  for(let i=0;i<12;i++)openForest()
  TrailNavigation.reset()
  s.point=id==='r-station'?at(0,HUT.z+HUT.d/2+1.05):TrailNavigation.safe(st.x,st.z)||at(0,st.z)
  if(s.index>=3)bodies(true)
  if(!Campaign.guest())muster(s)
  if(id==='r-duel'||id==='r-hold')for(const a of foes())a.hp=0,a.root.visible=a.shadow.visible=false
  deploy(id)
  clock=sent=killed=pending=0;nextWave=0
  if(id==='r-hold'){s.blocked=true;s.flags.joined=false}
  if(id==='r-duel')s.blocked=true
  const line={'r-climb':'climb','r-bridge':'ledge','r-duel':'duel','r-hold':'hold','r-dawn':restored?'':'held'}[id]
  if(line&&!Campaign.guest())talk=id==='r-climb'?5:.9,said.delete(line),s.flags.line=line;else s.flags.line=''
 }
 function once(s,key){if(said.has(key)||Campaign.guest())return;said.add(key);Lines.play(s,key)}
 // Off the bridge is a long way down.
 function drop(s){
  const p=player.root.position
  if(p.y>13.5||abs(p.z)>10||abs(p.x-X0)>60||player.hp<=0)return
  const z=p.z>0||!s.flags.crossed?11.5:-11.5,q=TrailNavigation.safe(X0,z)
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
  room.intensity=s.index>=2?(17+1.1*sin(now*13)+.6*sin(now*31)):0
  door.rotation.y=-open*1.95
  lampFrame(s,dt)
  if(s.cinema){if(scenes[s.cinema])film(s,dt);return}
  if(s.done||!s.step||!dt)return
  drop(s);player.hpBefore=player.hp
  // Trees and rocks stream in with the player. Walkers need the current map.
  if((fresh-=dt)<0){fresh=.6;let k=0;for(const id of regions.keys())for(let i=0;i<id.length;i++)k=(k*31+id.charCodeAt(i))|0;if(k!==grown){grown=k;TrailNavigation.reset()}}
  lampShot(s)
  const id=s.step.id,p=player.root.position
  if(Campaign.guest()){
   snipers(s,dt);if(p.z<-9.4)s.flags.crossed=true
   if(s.index>=3)bodies(true)
   const e=person(3);if(id==='r-hold'&&!s.flags.joined&&e.root.visible)writing(e,dt)
   return
  }
  if(s.flags.line&&(talk-=dt)<0&&!Lines.busy(s)){once(s,s.flags.line);s.flags.line=''}
  if(p.z<-9.4)s.flags.crossed=true
  companions(s,dt)
  if(id==='r-climb'){
   const n=foes().length
   s.counter=''
   if(n&&foes().some(a=>away(a.root.position,p)<24))s.hint=keyName('Mouse0')+' with the knife behind a guard is silent'
   else s.hint=''
  }
  if(id==='r-bridge'){
   s.counter=lampDead?'Searchlight out':s.flags.spotted?'Spotted':''
   s.hint=lampDead||s.flags.spotted||p.z<8?'':'Crouch and cross when the light swings away'
  }
  if(id==='r-duel'){
   clock+=dt
   const n=snipers(s,dt)
   s.blocked=true;s.counter='Snipers left   '+n+'/3'
   s.objective='Shoot the three snipers'
   s.hint=clock<14&&propIndex!==3?keyName('Digit8')+' takes out the sniper rifle':''
   if(!n){done+=dt;s.counter='Snipers down';if(done>1.6){s.blocked=false;once(s,'duelwon');Campaign.enter(s.index+1)}}
  }else glints.forEach(g=>g.visible=false)
  if(id==='r-station'&&p.z<-66)once(s,'quiet')
  if(id==='r-hold'){
   clock+=dt;s.blocked=true
   waves(s,dt)
   sent=Math.min(1,clock/SEND);s.progress=sent
   s.counter='Soldiers left   '+(TOTAL-killed)+'/'+TOTAL
   s.objective=sent<1?'Hold the station   /   Message '+Math.floor(sent*100)+'%':'Finish them off'
   if(clock>SEND*.5)once(s,'half')
   if(sent>=1&&!s.flags.joined){s.flags.joined=true;once(s,'join')}
   if(killed>=TOTAL){
    if(!s.flags.joined)s.flags.joined=true
    s.progress=1;done+=dt;s.counter='The ridge is quiet'
    if(done>2.6&&player.hp>0&&!collapse){s.blocked=false;Campaign.enter(s.index+1)}
   }
  }
 }

 // --- scenes ---------------------------------------------------------------
 const ease=(t,a,b)=>smooth((t-a)/(b-a))
 let extras=[]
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
    const z=56
    put(s,0,bend(z)-.35,z-1.5,.15);put(s,1,bend(z)+1.05,z-.7,0);if(solo(s))put(s,2,bend(z)+.75,z+1.25,0)
    stand(s,[[bend(z)-.65,z+.7,0],[bend(z)+.75,z+1.25,0],[bend(z)-1.3,z+2,0],[bend(z)+.1,z+2.5,0],[bend(z)-.7,z+3.2,0],[bend(z)+1,z+3.4,0]])
    for(const a of all(s))a.lowPose=1
    Lines.title(s,0,s.mission.card)
   },
   frame(s,t,dt){
    Lines.title(s,t,s.mission.card)
    const j=person(0).root.position,z=56
    idle(s,dt,1,{any:t>13.4&&t<15.6||t>18.4&&t<22.2?j:at(bend(38),38),jackson:t>8.3&&t<22.2?(extras[0]?.root.position):at(bend(38),38)})
    if(t<8.2){const k=ease(t,3,8.2);look(at(bend(z)+mix(2.1,1.5,k),z+mix(4.8,3.9,k),mix(2.3,1.15,k)),at(bend(46),46,mix(5.2,2,k)),mix(54,50,k))}
    else if(t<13.4)look(at(bend(z)-.9,z-3.6,.82),j.clone().add(new V(.12,.98,0)),34)
    else if(t<15.6)look(at(bend(z)+.15,z-1,.86),extras[0].root.position.clone().add(new V(.05,.98,0)),38)
    else if(t<18.4)look(at(bend(z)-.95,z-3.4,.8),j.clone().add(new V(.12,.98,0)),32)
    else if(t<22.2){const b=solo(s)?person(2):extras[1]||extras[0];look(at(bend(z)-.35,z-.75,.95),b.root.position.clone().add(new V(0,.98,0)),40)}
    else{const k=ease(t,22.2,26);look(at(bend(z)+mix(-.2,-.6,k),z+mix(3.4,1.1,k),mix(1.9,1.64,k)),at(bend(43),43,2),mix(58,78,k))}
   },
   close(s){
    Lines.hide()
    const p=TrailNavigation.safe(X0+bend(57),57.4);place(player,p.x,p.z);yaw=.2;pitch=.02
    if(s.index===0&&!s.begun){s.begun=true;Campaign.enter(0)}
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
 const words={'ridge-arrive':'arrive','ridge-door':'door','ridge-dawn':'dawn'}
 function begin(s,id){
  const c=scenes[id]
  if(!c||s.cinema===id)return
  build();root.visible=true;sanitize()
  if(carrying)requestField('drop',carrying)
  if(id==='ridge-dawn')TheatreWorld.rain(0)
  s.cinema=id;s.flightTime=0;s.skip='SPACE   /   SKIP';s.hint=''
  player.root.visible=player.shadow.visible=overlay.visible=false;$('hud').hidden=true
  glints.forEach(g=>g.visible=false)
  ObjectiveSite.hide()
  if(id!=='ridge-arrive')for(const a of foes()){a.hp=0;a.root.visible=a.shadow.visible=false}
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
  extras=[]
  player.root.visible=player.shadow.visible=overlay.visible=true;camera.up.set(0,1,0);$('hud').hidden=hideHUD
  jump=up=0
  c.close(s)
  if(s.done||!Campaign.active)return
  updatePlayer(0)
 }
 function clear(){
  if(!root)return
  retire();bodies(false);glints.forEach(g=>g.visible=false)
  for(const a of extras)a.root.visible=a.shadow.visible=false
  extras=[];mates.clear();said.clear();open=0;seen=0;done=0
  for(const [r,i] of roles){const a=StoryCast.people.get(r+'/'+i);if(a){a.ally=false;a.sitting=false;a.lowPose=0}}
  renderer.domElement.style.opacity=''
  if(active&&!blocker)shut(true)
 }
 function exit(){
  clear()
  if(!root)return
  root.visible=false;blocker=null;spot.intensity=room.intensity=0
  for(const m of built){const i=structures.indexOf(m);if(i>=0)structures.splice(i,1)}
 }
 Campaign.register({setup,enter,tick,clear,exit,
  interact(s,st,who){
   if(st.id==='r-station'){s.consume=true;begin(s,'ridge-door')}
   if(st.id==='r-dawn'){s.consume=true;begin(s,'ridge-dawn')}
  },
  skip(s){if(scenes[s.cinema])complete(s)},
  receive(s,m){
   if(!active||!s.room?.host||!m)return
   if(m.kind==='ridge-lamp'&&s.step.id==='r-bridge')killLamp(s)
   if(m.kind==='ridge-seen'&&s.step.id==='r-bridge'&&!s.flags.spotted)spotted(s)
  }})
 // Dry under the station roof, for the rain.
 const roof=p=>active&&abs(p.x-HUT.x)<HUT.w/2&&abs(p.z-HUT.z)<HUT.d/2?{x:HUT.x,z:HUT.z-.5,h:HUT.y}:null
 return {arm,roof,begin,complete,targets,sees,hold,shields,cast,foes,wake,get active(){return active},get root(){return root},
  debug:{towers,bend,at,get sent(){return sent},get killed(){return killed},get sky(){return sky},set sky(v){sky=wantSky=v}}}
})()
