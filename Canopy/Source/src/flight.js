// Scene animation is sampled from Blender at 60 Hz, in aircraft-local metres.
const Flight=(()=>{
 let model,craft,door,props=[],wheels=[],cabinLamp,paper,passengers=[],crew=[],active=false
 const vec=(x,y,z)=>new V(x,y,z)
 const dock=DATA.region.airfield
 function sample(name,t){
  const a=flightArt[name],f=clamp(t*60,0,a.length-1),i=Math.floor(f)
  if(f===i)return a[i]
  return a[i].map((v,k)=>mix(v,a[i+1][k],f-i))
 }
 function mount(name){return craft.getObjectByName(name)}
 async function prepare(suit){
  model=suit
  if(!DATA.transport)return
  const gl=await glb('transport')
  craft=gl.scene;scene.add(craft);craft.visible=false
  craft.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=true}})
  door=mount('CargoDoor')
  props=['PropL','PropR'].map(mount).filter(Boolean);wheels=['WheelL','WheelR','TailWheel'].map(mount).filter(Boolean)
  cabinLamp=new T.PointLight(0xffd7a0,4.8,5.4,1.45)
  cabinLamp.position.set(.08,1.86,-1.3);craft.add(cabinLamp)
  const map=canvasTex(512,384,(c,w,h)=>{
   c.fillStyle='#bfb589';c.fillRect(0,0,w,h)
   c.strokeStyle='#484e3899'
   for(let i=0;i<31;i++){
    c.beginPath();for(let x=0;x<=w;x+=4)c.lineTo(x,14*i+24*sin(x*.03+i*.21)+6*cos(x*.092+i*.5));c.stroke()
   }
   c.strokeStyle='#577c89';c.lineWidth=7;c.beginPath()
   for(let y=0;y<=h;y++)c.lineTo(225+72*sin(y*.027)+21*sin(y*.075),y)
   c.stroke();c.strokeStyle='#92362a';c.lineWidth=5;c.beginPath();c.moveTo(68,310);c.lineTo(196,244);c.lineTo(302,104);c.stroke()
   c.beginPath();c.arc(302,104,24,0,TAU);c.stroke()
  })
  paper=new T.Group()
  for(let i=0;i<4;i++){
   const g=new T.PlaneGeometry(.108,.27),uv=g.attributes.uv
   for(let k=0;k<4;k++)uv.setX(k,(uv.getX(k)+i)/4)
   let o=mesh(paper,g,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.91}),.106*(i-1.5),0,0)
   o.rotation.y=i%2?.18:-.18
  }
  scene.add(paper);paper.visible=false
 }
 function locate(t,depart=false){
  const a=sample(depart?'Departure':'Transport',t)
  craft.position.set(dock.x+a[0],dock.y+a[1],a[2])
  craft.rotation.set(a[3],a[4],a[5],'YXZ')
  craft.updateMatrixWorld(true)
 }
 function local(x,y,z){return craft.localToWorld(vec(x,y,z))}
 function parts(dt,power,touch,rolling,open){
  if(door)door.rotation.y=open*1.52
  for(let o of props)o.rotation.z+=dt*power*22.5
  for(let w of wheels)w.rotation.x-=dt*rolling*12
  cabinLamp.intensity=active?3.7+.15*sin(43*now):0
  if(typeof Runway!=='undefined')Runway.frame(dt,craft,power,touch,rolling)
 }
 function seat(i){
  if(!passengers[i]){
   const a=soldier(model);actors.pop()
   a.root.visible=false;a.shadow.visible=false;a.prop.visible=false;a.root.name='Passenger '+i
   place(a,-66,46);a.prop.visible=false;a.shadow.visible=false
   passengers[i]=a
  }
  return passengers[i]
 }
 function showCrew(s,amount){
  for(let i=0;i<amount;i++){
   const n=Math.max(1,s.members.length)
   const a=typeof StoryCast!=='undefined'?StoryCast.actor(i===0?'jackson':i<=n?'player':i===n+1?'hayes':'prisoner',i===0?0:i<=n?i-1:i===n+1?0:i-n-1):seat(i)
   assign(a,i,n,!!s.flightEnding)
   a.root.visible=true;a.shadow.visible=false;a.prop.visible=false;crew.push(a)
  }
 }
 function assign(a,original,n,home){
  // Reserve the seat across the aisle for Hayes on the way home.
  const i=home?(original===n+1?1:original===1?n+1:original):original
  const side=i===0?1:i%2?-1:1
  const free=side===1?[4,3,2,1,0,6,7,8,9,10]:[5,4,3,2,1,0,7,8,9]
  const idx=i===0?5:i===1?6:free[Math.floor((i-2)/2)]
  a.seatX=side*.965;a.seatZ=-4.95+idx*.844
 }
 function passenger(a,n,index,dt,t){
  assign(a,n+1+index,n,true)
  a.root.visible=true;a.prop.visible=false
  sit(a,index+1,t,dt,.08,0,0)
  StoryCast.face(a,dt)
 }
 function clearCrew(){for(let a of crew)a.root.visible=a.shadow.visible=false;crew.length=0;if(paper)paper.visible=false}
 function poseCrew(t,dt,depart){
  const [lean,unfold,head]=depart?[.09,0,0]:sample('Briefing controls',t)
  for(let i=0;i<crew.length;i++){
   sit(crew[i],i,t,dt,lean,head,unfold)
  }
 }
 function sit(a,i,t,dt,lean,head,unfold){
   const side=Math.sign(a.seatX)
   a.root.position.copy(local(a.seatX,.003,a.seatZ))
   a.root.quaternion.copy(craft.quaternion)
   a.root.rotateY(side*PI*.5)
   a.target=null;a.vel.setScalar(0)
   animateActor(a,dt,0);restPose(a,1,0);a.shadow.visible=false
   a.chest.rotateX(-.11*lean-.027*sin(t*2+i*1.41))
   a.head.rotateY(!i?head:.17*cos(.84*t+i))
   a.head.rotateX(-lean*.13)
   
   if(i===0&&unfold>.01){
    for(let [arm,fore,hand,sn] of a.joints){
     let start=arm.getWorldPosition(new V()),elbow=fore.getWorldPosition(new V()),wrist=hand.getWorldPosition(new V())
     let goal=a.root.localToWorld(vec(.202*sn,.68+.24*unfold,-.396))
     let pole=vec(sn*.62,-.78,.28).applyQuaternion(a.root.quaternion)
     solveBodyChain(a,{thigh:arm,shin:fore,foot:hand},sn>0?1:0,start,elbow,wrist,wrist.clone().lerp(goal,unfold),pole,hand.getWorldQuaternion(new T.Quaternion()))
    }
    const p=a.joints.map(j=>j[2].getWorldPosition(new V()))
    paper.visible=true;paper.position.copy(p[0]).lerp(p[1],.5)
    paper.quaternion.copy(a.root.quaternion);paper.rotateX(-.91);paper.scale.set(1,unfold,1)
   }else if(i===0)paper.visible=false
 }
 function parked(){
  Horizon.frame(false)
  active=false;clearCrew()
  if(!craft)return
  locate(117);craft.visible=true;parts(0,0,0,0,1)
 }
 function leave(s){
  Horizon.frame(false)
  active=false;clearCrew();Lines.hide();Lines.stop(s)
  s.cinema=false;s.skip='';s.caption=null
  player.root.visible=player.shadow.visible=true;overlay.visible=true
  $('hud').hidden=hideHUD;camera.up.set(0,1,0)
  sanitize()
  if(s.flightEnding){craft.visible=false;renderer.domElement.style.opacity='';Campaign.finish();return}
  parked()
  player.root.position.set(-70,6.4,51);for(let i=0;i<25;i++)openForest()
  TrailNavigation.reset()
  const p=TrailNavigation.safe(-70,51)
  place(player,p.x,p.z);yaw=-1.10;pitch=-.03;updatePlayer(0)
  Campaign.enter(0)
 }
 function begin(s,depart=false){
  s.flightEnding=depart;s.landedCue=false
  if(!craft){if(depart)Campaign.finish();else Campaign.enter(0);return}
  clearCrew()
  if(depart)TheatreWorld.rain(.14)
  active=true;s.cinema=depart?'ending':'opening';s.flightTime=0;s.skip='SPACE   /   SKIP'
  craft.visible=true;overlay.visible=player.root.visible=player.shadow.visible=false;$('hud').hidden=true;sanitize()
  showCrew(s,Math.min(21,Math.max(1,s.members.length)+1+(depart?10:0)))
  Lines.play(s,depart?'ending':'opening')
  if(!depart)Lines.title(s,0)
  if(typeof ObjectiveSite!=='undefined')ObjectiveSite.hide()
 }
 function pose(s,dt){
  const t=s.flightTime+=dt,end=s.flightEnding
  if(t>=(end?50:117)){leave(s);return}
  if(end)renderer.domElement.style.opacity=String(1-smooth((t-46)/3.8))
  if(!end){
   Lines.title(s,t)
   if(t>=90&&!s.landedCue){s.landedCue=true;Lines.play(s,'landing')}
  }
  Lines.seek(s,!end&&t>=90?t-90:t)
  locate(t,end)
  Horizon.frame(end?t>=20:t<94)
  scene.fog.density=mix(.023,.010,smooth((craft.position.y-10)/21))
  if(end&&basinLighting?.active){
   const gold=smooth((t-24)/17)
   basinLighting.sky.uniforms.amber.value=.23+.67*gold
   scene.fog.color.lerp(new T.Color(0xf7c88c),.46*gold)
  }
  if(!end&&t<107){player.root.position.set(-66,6.4,Math.max(51,craft.position.z));openForest()}
  const r=end?smooth((t-16)/12):1-smooth((t-94.5)/9)
  const engine=end?.2+.8*smooth((t-12)/11):1-.95*smooth((t-97)/11)
  const touch=end?smooth((t-22)/4)*(1-smooth((t-27)/3)):smooth((t-94.33)/.2)*(1-smooth((t-95.1)/2.6))
  const open=end?1-smooth((t-10)/3):sample('Cargo hinge',t)[0]
  parts(dt,engine,touch,r,open)
  const inside=end?(t<16||t>34&&t<44):(t>=16.6&&t<90.5)
  if(inside||!end&&t>103){poseCrew(t,dt,end)}
  for(let [i,a] of crew.entries())a.root.visible=inside
  if(!inside)paper.visible=false
  let focus,eye,fov=inside?71:58
  if(end){
   if(inside){
    const counter=t>5.8&&t<11
    const close=t>34
    eye=local(close?-.15:.02,1.23+.06*sin(t*.52),close?.27:1.1-.035*min(10,t))
    focus=local(counter?-.89:.9,1.12,counter?.087:-.73)
    fov=close?52:64
   }
   else{
    const far=smooth((t-40)/7)
    eye=vec(-78,dock.y+4+(t-16)*.51,47-(t-16)*2.35)
    eye.lerp(vec(-90,craft.position.y-1.5,-19),far)
    focus=local(0,0,-.5)
   }
  }else{
   eye=local(...sample('Cabin camera',t))
   const zoom=smooth((t-16)/3)
   focus=local(0,0,0).lerp(local(.864,1.16-.135*sample('Briefing controls',t)[1],-.74),zoom*(1-smooth((t-89)/2)))
   if(t>15&&t<18)focus.lerp(local(.2,1.29,-2.1),smooth((t-15)/1.2)*(1-smooth((t-16.8)/1.2)))
   if(t>102)focus.lerp(local(-1.2,.88,4.51),smooth((t-102)/4))
   if(t>109){
    const mixEye=smooth((t-109)/2.4)
    eye.lerp(local(...sample('Aisle exit',t)),mixEye)
    focus.lerp(local(0,1.26,5.6),mixEye)
    focus.lerp(local(-4.65,.65,5),smooth((t-112)/1.97))
    if(t>115){let f=smooth((t-115)/2);focus.lerp(vec(-66,7.92,49),f);fov=mix(fov,80,f)}
   }
  }
  const force=(prefs.motion??1)*(.0035*engine+.047*touch)
  eye.y+=sin(t*53)*force;eye.x+=sin(t*29+.88)*force
  camera.position.copy(eye);camera.up.set(0,1,0)
  camera.lookAt(focus);camera.rotateZ(force*sin(t*21)*.36)
  camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
  if(inside&&typeof StoryCast!=='undefined')for(let a of crew)StoryCast.face(a,dt)
 }
 function setup(){
  if(typeof Runway!=='undefined')Runway.build()
  parked()
 }
 Campaign.register({
  setup,opening:s=>s.mission.id==='mango'?Mango.begin(s,'mango-arrive'):s.mission.id==='ridge'?Ridge.begin(s,'ridge-arrive'):begin(s),say:(s,key)=>Lines.play(s,key),
  tick(s,dt){
   if(active)pose(s,dt)
   else{
    Lines.frame(s,dt)
    if(craft&&craft.visible)parts(dt,s.engineWash||0,s.engineWash*.16||0,0,1)
   }
  },
  skip(s){if(active)leave(s)},
  clear(s){renderer.domElement.style.opacity='';active=false;clearCrew();Lines.stop(s);Lines.hide();parked()},
  exit(){if(craft)craft.visible=false;if(typeof Runway!=='undefined')Runway.hide()}
 })
 return {prepare,begin,leave,pose,parked,seat,passenger,local,get craft(){return craft},get active(){return active},get crew(){return crew}}
})()
