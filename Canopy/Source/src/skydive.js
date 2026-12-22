// Free Roam and Survival open with a short jump from the transport. The
// cutscene runs on puppets, then hands the player a live freefall and a
// steerable canopy over the normal start area. Plane coordinates are the
// transport model's own: nose toward -Z, cargo door on the port (-X) side.
const Skydive=(()=>{
 const HEIGHT=150,SPEED=34,DOOR=[-1.33,0,4.55]
 const T_EXT=3.4,T_SHOT3=7.0,T_SHOT4=8.55,T_BLEND=9.55,T_END=10.45
 const JUMP=[7.3,7.88],AUTO=62,LAND_SINK=4.9
 let model,craft,door,props=[],lamp,lampOn,lampOff,ready=false
 let s=null,air=null,peer={chute:null,last:null,sink:0,time:0},drapes=[]
 const haze=new T.Color(0xc4d2dc),fogTint={base:new T.Color(),set:null}
 let away=null,floor=null,floorY=-2,bars,label,hint,baseFar=160,fogSet=-1,fogBase=0,sound=null
 const vec=(x,y,z)=>new V(x,y,z)
 const ease=x=>smooth(clamp(x))
 // ---------- assets
 async function prepare(suit){
  model=suit
  baseFar=camera.far
  buildOverlay()
  buildFloor()
  if(!DATA.transport)return
  try{
   const gl=await glb('transport')
   craft=gl.scene;craft.visible=false;scene.add(craft)
   // The fuselage would shadow its own cabin from the sun at altitude.
   craft.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false}})
   door=craft.getObjectByName('CargoDoor')
   props=['PropL','PropR'].map(n=>craft.getObjectByName(n)).filter(Boolean)
   lampOff=new T.MeshBasicMaterial({color:0x5a0d06})
   lampOn=new T.MeshBasicMaterial({color:0x29ff5a})
   const red=new T.MeshBasicMaterial({color:0xff2a14})
   lamp=new T.Group();craft.add(lamp);lamp.position.set(-1.25,2.02,3.35)
   lamp.userData.red=mesh(lamp,new T.SphereGeometry(.045,12,8),red,0,0,-.07);lamp.userData.redOn=red
   lamp.userData.green=mesh(lamp,new T.SphereGeometry(.045,12,8),lampOff,0,0,.07)
   mesh(lamp,new T.BoxGeometry(.05,.09,.26),std(0x1d2119,{roughness:.6}),.03,0,0)
   ready=true
  }catch(e){console.warn('Skydive plane unavailable',e)}
 }
 // The valley streams in around the player, so from altitude a wide,
 // hazy jungle floor stands in for everything past the loaded ground.
 const TILE=70
 function buildFloor(){
  const map=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#2f3e22';c.fillRect(0,0,w,h)
   let seed=7;const r=()=>((seed=(seed*16807)%2147483647)/2147483647)
   // Soft overlapping crowns, wrapped so the tile repeats without seams.
   for(let i=0;i<1400;i++){
    const x=r()*w,y=r()*h,size=5+r()*r()*34,g=r()
    const tone=g<.35?[30,46,24]:g<.7?[58,77,40]:g<.92?[78,96,52]:[96,104,60]
    for(const dx of [-w,0,w])for(const dy of [-h,0,h]){
     if(x+dx<-size||x+dx>w+size||y+dy<-size||y+dy>h+size)continue
     const grad=c.createRadialGradient(x+dx-size*.3,y+dy-size*.3,size*.1,x+dx,y+dy,size)
     grad.addColorStop(0,`rgba(${tone.map(v=>v+22).join(',')},.95)`)
     grad.addColorStop(.7,`rgba(${tone.join(',')},.85)`)
     grad.addColorStop(1,`rgba(${tone.join(',')},0)`)
     c.fillStyle=grad;c.beginPath();c.arc(x+dx,y+dy,size,0,TAU);c.fill()
    }
   }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(60,60)
  floor=new T.Mesh(new T.PlaneGeometry(TILE*60,TILE*60).rotateX(-PI/2),new T.MeshBasicMaterial({map,color:0xb9c4a4}))
  floor.visible=false;floor.renderOrder=-1;scene.add(floor)
 }
 function buildOverlay(){
  const hud=$('hud')
  bars=document.createElement('div');bars.id='skyBars';bars.hidden=true
  bars.style.cssText='position:absolute;inset:0;pointer-events:none;transition:opacity .5s'
  const bar=top=>{const b=document.createElement('div');b.style.cssText='position:absolute;left:0;right:0;height:10.5vh;background:#020604;'+(top?'top:0':'bottom:0');bars.appendChild(b);return b}
  bar(true);const low=bar(false)
  label=document.createElement('div')
  label.style.cssText='position:absolute;left:5.6vw;bottom:2.6vh;letter-spacing:.16em;font-size:13px;text-transform:uppercase;color:#f8f7e9;opacity:0;transition:opacity .9s'
  low.appendChild(label)
  const skip=document.createElement('div');skip.className='skySkip'
  skip.style.cssText='position:absolute;right:5.6vw;bottom:3.4vh;letter-spacing:.14em;font-size:12px;color:#f8f7e9;opacity:.66'
  low.appendChild(skip)
  hint=document.createElement('div');hint.id='skyHint';hint.hidden=true
  hint.style.cssText='position:absolute;left:0;right:0;bottom:17vh;text-align:center;letter-spacing:.15em;font-size:13px;text-transform:uppercase;color:#fffef2;text-shadow:0 2px 6px #000b;pointer-events:none'
  hud.parentNode.insertBefore(bars,hud);hud.parentNode.insertBefore(hint,hud)
 }
 // ---------- parachute
 function chuteTexture(){
  return canvasTex(512,128,(c,w,h)=>{
   for(let i=0;i<9;i++){
    c.fillStyle=i%2?'#5d6440':i===4?'#c7a35a':'#757b50';c.fillRect(i*w/9,0,w/9+1,h)
    c.fillStyle='#0000001c';c.fillRect(i*w/9,0,2,h)
   }
   c.fillStyle='#ffffff10';for(let y=0;y<h;y+=6)c.fillRect(0,y,w,1)
   c.fillStyle='#00000030';c.fillRect(0,h-10,w,10)
  })
 }
 let chuteMap
 function makeChute(){
  chuteMap??=chuteTexture()
  const span=8.4,chord=3.1,R=7.4
  const g=new T.BoxGeometry(span,.46,chord,30,1,8),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   // Airfoil: thick rounded nose at -Z, thin tail at +Z.
   const u=(z/chord)+.5,thick=.25+.95*Math.pow(max(0,1-u),.6)*(.4+1.6*u)
   y*=thick;if(u<.08)y*=.6+u*5
   const a=x/R
   p.setXYZ(i,R*sin(a),y+R*cos(a)-R,z)
  }
  g.computeVertexNormals()
  const cloth=new T.MeshStandardMaterial({map:chuteMap,roughness:.92,side:T.DoubleSide,transparent:true,opacity:1})
  const group=new T.Group(),canopy=new T.Mesh(g,cloth);group.add(canopy)
  canopy.castShadow=true
  // Suspension lines run from four rows under the canopy to two risers.
  const anchors=[]
  for(let i=0;i<=8;i++)for(const z of [-1.2,-.4,.4,1.15]){
   const a=(i/8-.5)*span/R
   anchors.push(vec(R*sin(a),R*cos(a)-R-.2,z))
  }
  const lines=new T.BufferGeometry(),pts=new Float32Array(anchors.length*6)
  lines.setAttribute('position',new T.BufferAttribute(pts,3))
  const cord=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x2c2f25,transparent:true,opacity:.75}))
  group.add(cord);group.visible=false;scene.add(group)
  return {group,canopy,cord,anchors,cloth,open:0}
 }
 // Canopy sits above the jumper; open runs 0..1 with a short overshoot.
 function setChute(c,at,heading,open,risers){
  c.group.visible=open>0
  if(!c.group.visible)return
  const o=clamp(open),burst=sin(PI*clamp(open*1.3))*.12
  const height=mix(1.8,6.4,ease(o*1.25))
  c.group.position.copy(at);c.group.rotation.set(0,heading,0,'YXZ')
  c.canopy.position.set(0,height,0)
  c.canopy.scale.set(mix(.12,1,ease(o*1.1))+burst,mix(.5,1,o),mix(.35,1,ease(o*1.4)))
  c.canopy.rotation.set(.09+.05*sin(now*1.7),0,.025*sin(now*1.3))
  const arr=c.cord.geometry.attributes.position,v=new V()
  c.anchors.forEach((a,i)=>{
   v.copy(a).multiply(c.canopy.scale).applyEuler(c.canopy.rotation).add(c.canopy.position)
   const r=risers?.[a.x<0?0:1]||vec(a.x<0?-.22:.22,1.5,0)
   arr.setXYZ(i*2,v.x,v.y,v.z);arr.setXYZ(i*2+1,r.x,r.y,r.z)
  })
  arr.needsUpdate=true
 }
 // A landed canopy settles downwind onto the ground, then fades.
 function drape(c,at,heading){
  const d={c,at:at.clone(),heading,t:0}
  drapes.push(d)
 }
 function stepDrapes(dt){
  for(let i=drapes.length-1;i>=0;i--){
   const d=drapes[i],c=d.c;d.t+=dt
   const u=ease(d.t/2.3),f=vec(-sin(d.heading),0,-cos(d.heading))
   const base=ground(d.at.x+f.x*4,d.at.z+f.z*4)
   c.group.visible=true
   c.group.position.copy(d.at).addScaledVector(f,3.2*u);c.group.position.y=mix(d.at.y,base,u)
   c.canopy.position.set(0,mix(6.4,.35,u),0)
   c.canopy.rotation.set(mix(.09,-1.35,u),0,.1*u)
   c.canopy.scale.set(1,mix(1,.25,u),mix(1,.9,u))
   c.cord.visible=u<.6
   const fade=1-clamp((d.t-9)/2.5)
   c.cloth.opacity=fade
   if(fade<=0){c.group.visible=false;c.cord.visible=true;c.cloth.opacity=1;c.open=0;drapes.splice(i,1)}
  }
 }
 const chutes={}
 function chuteFor(key){return chutes[key]??=makeChute()}
 // ---------- puppets
 const puppets=[]
 function puppet(i){
  if(!puppets[i]){
   const a=soldier(model);actors.pop()
   a.root.visible=a.shadow.visible=false;a.prop.visible=false;a.root.name='Jumper '+i
   puppets[i]=a
  }
  return puppets[i]
 }
 // Arms reach toward goals given in the jumper's own space.
 function reach(a,goals){
  a.root.updateMatrixWorld(true)
  for(const [arm,fore,hand,sn] of a.joints){
   const start=arm.getWorldPosition(new V()),elbow=fore.getWorldPosition(new V()),wrist=hand.getWorldPosition(new V())
   const g=goals[sn>0?1:0];if(!g)continue
   const goal=a.root.localToWorld(g.clone())
   const pole=vec(sn*.5,-.7,.35).applyQuaternion(a.root.quaternion)
   solveBodyChain(a,{thigh:arm,shin:fore,foot:hand},sn>0?1:0,start,elbow,wrist,goal,pole,hand.getWorldQuaternion(new T.Quaternion()))
  }
 }
 const spread=[vec(-.78,1.62,.12),vec(.78,1.62,.12)]
 const toggles=[vec(-.28,2.08,-.05),vec(.28,2.08,-.05)]
 // ---------- sound
 function startSound(){
  if(!audio||sound)return
  try{
   const out=audio.createGain();out.gain.value=0;out.connect(master)
   const low=audio.createBiquadFilter();low.type='lowpass';low.frequency.value=420;low.connect(out)
   const hum=[58,87,116].map((f,i)=>{const o=audio.createOscillator();o.type=i?'triangle':'sawtooth';o.frequency.value=f;const g=audio.createGain();g.gain.value=[.22,.1,.05][i];o.connect(g).connect(low);o.start();return o})
   const rush=audio.createBufferSource();rush.buffer=noiseBuf;rush.loop=true
   const band=audio.createBiquadFilter();band.type='bandpass';band.frequency.value=160;band.Q.value=.5
   const rg=audio.createGain();rg.gain.value=.55;rush.connect(band).connect(rg).connect(low);rush.start()
   const wind=audio.createBufferSource();wind.buffer=noiseBuf;wind.loop=true;wind.playbackRate.value=.7
   const wf=audio.createBiquadFilter();wf.type='bandpass';wf.frequency.value=650;wf.Q.value=.35
   const wg=audio.createGain();wg.gain.value=0;wind.connect(wf).connect(wg).connect(master);wind.start()
   sound={out,low,hum,rush,wind,wf,wg}
  }catch(e){sound=null}
 }
 function mixSound(engine,cabin,windLevel){
  if(!sound)return
  const t=audio.currentTime
  sound.out.gain.setTargetAtTime(muted?0:engine,t,.12)
  sound.low.frequency.setTargetAtTime(cabin?300:900,t,.2)
  sound.wg.gain.setTargetAtTime(muted?0:windLevel,t,.15)
  sound.wf.frequency.setTargetAtTime(400+600*clamp(windLevel*2),t,.2)
 }
 function stopSound(){
  if(!sound)return
  const x=sound;sound=null
  try{
   const t=audio.currentTime
   x.out.gain.setTargetAtTime(0,t,.3);x.wg.gain.setTargetAtTime(0,t,.3)
   setTimeout(()=>{try{x.hum.forEach(o=>o.stop());x.rush.stop();x.wind.stop()}catch{}},1500)
  }catch{}
 }
 function whump(){noise(210,.42,.55);noise(900,.2,.32,.05);tone(96,44,.24,.42)}
 function doorSound(){noise(420,.25,.4);noise(1600,.14,.22,.06);tone(140,70,.14,.3,0,0,'triangle')}
 // ---------- cutscene
 function arm(){
  if(!ready||!player||Campaign.active||(typeof TheatreWorld!=='undefined'&&TheatreWorld.active))return false
  const q=typeof location!=='undefined'?location.search:''
  // QA builds keep their old instant starts unless a check asks for the intro.
  if(/[?&]nointro\b/.test(q)||window.LiveCanopyTest&&!/[?&]intro\b/.test(q))return false
  reset()
  if(typeof Dropzone!=='undefined')Dropzone.populate()
  const p=player.root.position
  const heading=yaw,dir=vec(-sin(heading),0,-cos(heading)),port=vec(-cos(heading),0,sin(heading))
  const land=p.clone();land.y=ground(p.x,p.z)
  floorY=min(land.y-6,-1.5)
  const duo=!!basin?.duo
  // Jumpers keep the plane's speed and lose it to drag before they steer.
  // About 40 m of carry in freefall and 40 m of neutral glide under canopy.
  const exit=land.clone().addScaledVector(dir,-82).addScaledVector(port,-3.2)
  exit.y=land.y+HEIGHT
  const quat=new T.Quaternion().setFromAxisAngle(upAxis,heading)
  const doorOffset=vec(...DOOR).applyQuaternion(quat)
  const origin=exit.clone().sub(doorOffset).addScaledVector(dir,-SPEED*JUMP[0])
  const count=duo?2:1,me=duo&&basin.guest?1:0
  const jumpers=[]
  for(let i=0;i<count;i++){
   const a=puppet(i)
   a.root.visible=true;a.shadow.visible=false;a.prop.visible=false;a.lowPose=0;a.airPose=0
   jumpers.push({a,i,out:false,pos:new V(),vel:new V(),time:0,local:vec(i?.35:-.15,0,i?-.6:.6),face:PI})
  }
  s={t:0,heading,dir,port,quat,land,origin,jumpers,me,count,duo,mode:basin?(duo?'Duo Survival':'Solo Survival'):'Free Roam',
     doorOpen:0,shake:0,doorCue:false,lampCue:false,flyAway:0}
  craft.visible=true;lamp.userData.green.material=lampOff;lamp.userData.red.material=lamp.userData.redOn
  if(basin?.duo)basinPeer.root.visible=basinPeer.shadow.visible=false
  $('hud').hidden=true;$('crosshair').hidden=true
  bars.hidden=false;bars.style.opacity=1
  bars.querySelector('.skySkip').textContent=keyName('Space')+'   /   SKIP'
  label.textContent='Canopy   /   '+s.mode;label.style.opacity=0
  setTimeout(()=>{if(s)label.style.opacity=.9},500)
  startSound()
  place(player,p.x,p.z)
  player.root.visible=player.shadow.visible=false;overlay.visible=false
  frame(0)
  return true
 }
 function craftAt(t){
  const c=s.origin.clone().addScaledVector(s.dir,SPEED*t)
  craft.position.copy(c)
  craft.rotation.set(.012*sin(t*.53),s.heading,.035*sin(t*.71)+.012*sin(t*2.3),'YXZ')
  craft.updateMatrixWorld(true)
  return c
 }
 function planeLocal(x,y,z,frame=true){
  if(frame)return craft.localToWorld(vec(x,y,z))
  return vec(x,y,z).applyQuaternion(s.quat).add(craft.position)
 }
 function stepJumper(j,dt){
  const a=j.a,t=s.t
  if(!j.out){
   // Walk aft along the aisle, then step into the doorway and crouch.
   let speed=0,target,face=PI
   if(j.i===0){
    const w=ease((t-4.0)/2.1),d=ease((t-6.1)/.5)
    target=vec(mix(-.15,-.62,w),0,mix(.6,4.0,w)).lerp(vec(-.95,0,4.55),d)
    speed=(t>4&&t<6.1?1.6:t>6.1&&t<6.6?.9:0)
    face=t<6.1?PI:mix(PI,PI*.5,d)
    a.lowPose=ease((t-6.5)/.6)*.75
   }else{
    const w=ease((t-4.3)/2.0),d=ease((t-JUMP[0]-.05)/.45)
    target=vec(mix(.35,-.25,w),0,mix(-.6,3.25,w)).lerp(vec(-.95,0,4.55),d)
    speed=(t>4.3&&t<6.3?1.6:t>JUMP[0]&&t<JUMP[1]?1.3:0)
    face=t<JUMP[0]?PI:mix(PI,PI*.5,d)
    a.lowPose=ease((t-JUMP[0]-.3)/.25)*.7
   }
   // Plane local yaw PI faces aft (+Z), PI/2 faces the port door.
   a.root.position.copy(planeLocal(target.x,target.y,target.z))
   a.root.quaternion.copy(craft.quaternion);a.root.rotateY(face)
   const fwd=vec(0,0,-1).applyQuaternion(a.root.quaternion)
   a.vel.copy(fwd).multiplyScalar(speed)
   animateActor(a,dt,speed)
   if(t>=JUMP[j.i]){
    j.out=true;j.time=0
    j.pos.copy(planeLocal(-1.45,0,4.55))
    j.vel.copy(s.dir).multiplyScalar(SPEED).addScaledVector(s.port,3.4);j.vel.y=1.9
    if(j.i===s.me&&!s.silent)noise(1200,.12,.3)
   }
   return
  }
  j.time+=dt
  fall(j.pos,j.vel,dt,.82)
  // Turn into the wind, arch belly-down and spread the arms.
  const turn=ease(j.time/.9),arch=ease((j.time-.15)/.85)
  const yawOut=s.heading+PI*.5*(1-turn)
  a.root.position.copy(j.pos)
  a.root.rotation.set(-PI*.5*.88*arch+.25*sin(j.time*7)*(1-arch),yawOut,.3*sin(j.time*5.3)*(1-arch),'YXZ')
  a.vel.set(0,0,0);a.lowPose=0;a.airPose=1
  animateActor(a,dt,0)
  reach(a,spread)
 }
 // Shared freefall model: gravity, quadratic drag toward about 48 m/s and
 // horizontal drag that bleeds off the plane's speed.
 function fall(pos,vel,dt,drag){
  vel.y+=dt*(-9.8-.0042*vel.y*abs(vel.y))
  const k=Math.exp(-dt*drag);vel.x*=k;vel.z*=k
  pos.addScaledVector(vel,dt)
 }
 function look(from,to){camera.position.copy(from);camera.up.set(0,1,0);camera.lookAt(to)}
 function frame(dt){
  if(!s)return
  s.t+=dt
  const t=s.t
  const c=craftAt(t)
  if(door)door.rotation.y=ease((t-3.7)/1.2)*1.52
  if(t>3.7&&!s.doorCue){s.doorCue=true;if(!s.silent)doorSound()}
  if(t>5.9&&!s.lampCue){s.lampCue=true;lamp.userData.green.material=lampOn;lamp.userData.red.material=lampOff;if(!s.silent)tone(880,880,.06,.18)}
  for(const o of props)o.rotation.z+=dt*24
  for(const j of s.jumpers)stepJumper(j,dt)
  const me=s.jumpers[s.me]
  // Keep the network position with the jumper so the partner can see it.
  const at=me.out?me.pos:me.a.root.position
  player.root.position.copy(at);jump=max(0,at.y-ground(at.x,at.z));up=me.out?me.vel.y:0
  if(s.duo)basinPeer.root.visible=basinPeer.shadow.visible=false
  if(s.silent)return
  // Camera shots.
  camera.fov=58
  if(t<T_EXT){
   const u=ease(t/T_EXT)
   const from=planeLocal(mix(-9,-15,u),mix(-3.4,1.4,u),mix(-25,4,u),false)
   look(from,planeLocal(0,.8,mix(-2,2,u),false))
  }else if(t<T_SHOT3){
   const u=ease((t-T_EXT)/(T_SHOT3-T_EXT))
   const from=planeLocal(.62,1.62,mix(-3.1,-1.7,u))
   from.y+=.006*sin(t*31)
   look(from,planeLocal(mix(-.6,-.95,u),mix(1.05,.95,u),4.4))
  }else if(t<T_SHOT4){
   const u=ease((t-JUMP[0])/1.0)
   const from=planeLocal(-5.4,-.3,mix(2.2,4.0,u),false)
   const target=planeLocal(-1.33,.9,4.6,false).lerp(me.out?me.pos:me.a.root.position,u*.85)
   look(from,target)
  }else{
   const u=ease((t-T_SHOT4)/(T_BLEND-T_SHOT4))
   const chase=me.pos.clone().addScaledVector(s.dir,mix(-3.2,-5.2,u)).addScaledVector(s.port,mix(2.4,1.2,u));chase.y+=mix(1.2,3.2,u)
   const view=me.pos.clone().addScaledVector(s.dir,7);view.y-=2.4
   if(t<T_BLEND)look(chase,view)
   else{
    const b=ease((t-T_BLEND)/(T_END-T_BLEND))
    const eyeAt=me.pos.clone().addScaledVector(s.dir,.2);eyeAt.y+=.35
    camera.position.copy(chase.lerp(eyeAt,b))
    const q0=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,view,upAxis))
    const q1=new T.Quaternion().setFromEuler(new T.Euler(-.72,s.heading,0,'YXZ'))
    camera.quaternion.copy(q0.slerp(q1,b))
    me.a.root.visible=b<.55
    camera.fov=mix(58,80,b)
   }
  }
  if(t>=T_END)handoff()
 }
 function handoff(){
  const me=s.jumpers[s.me]
  const p=me.pos.clone()
  for(const j of s.jumpers){j.a.root.visible=false;j.a.airPose=0;j.a.lowPose=0}
  // Partner puppets give way to the live partner, already in the air.
  if(basin?.duo)basinPeer.root.visible=true
  player.root.visible=true;overlay.visible=true
  $('hud').hidden=hideHUD
  bars.style.opacity=0;setTimeout(()=>{if(!s)bars.hidden=true},520)
  air={mode:'free',time:0,vel:me.vel.clone().setY(0),open:0,pull:false,landed:false,chute:chuteFor('player')}
  yaw=s.heading;pitch=-.72
  player.root.position.copy(p)
  jump=max(1,p.y-ground(p.x,p.z));up=me.vel.y
  camera.up.set(0,1,0)
  s.flyAway=0
  away={origin:s.origin,dir:s.dir,quat:s.quat,t:s.t,heading:s.heading}
  s=null
  sanitize()
 }
 function skip(){
  if(!s)return
  s.silent=true
  while(s&&s.t<T_END)frame(1/30)
  if(s){s.silent=false;handoff()}
 }
 // ---------- live freefall and canopy, driven from updatePlayer.
 function fly(dt){
  if(!air||air.landed)return false
  air.time+=dt
  const k=c=>+keys.has(c),fw=k('KeyW')-k('KeyS'),side=k('KeyD')-k('KeyA')
  const f=vec(-sin(yaw),0,-cos(yaw)),r=vec(cos(yaw),0,-sin(yaw))
  if(air.mode==='free'){
   up+=dt*(-9.8-.0042*up*abs(up))
   const want=f.clone().multiplyScalar(max(0,fw)*11-min(0,fw)*-2).addScaledVector(r,side*4.5)
   air.vel.lerp(want,1-Math.exp(-dt*.8))
   if(air.pull&&air.time>.35||jump<AUTO)openChute()
  }else{
   air.open=min(1,air.open+dt/1.35)
   const flare=jump<4&&fw<0
   const sink=flare?-2.1:fw<0?-3.7:fw>0?-6.1:-LAND_SINK
   up=mix(up,sink,1-Math.exp(-dt*(air.open<1?3.4:5)))
   const glide=fw>0?6.6:fw<0?(flare?.8:1.4):3.4
   const want=f.clone().multiplyScalar(glide).addScaledVector(r,side*2.6)
   air.vel.lerp(want,1-Math.exp(-dt*1.7))
  }
  player.vel.copy(air.vel)
  jump=max(0,jump+dt*up)
  if(!jump)land()
  return true
 }
 function openChute(){
  if(air.mode!=='free')return
  air.mode='canopy';air.open=0
  shake=max(shake,.05);whump()
 }
 function land(){
  const c=air.chute,p=player.root.position
  // Touch down soft enough that the normal landing never turns into a roll.
  up=max(up,-LAND_SINK)
  drape(c,vec(p.x,ground(p.x,p.z),p.z),yaw)
  air.landed=true;air=null
  hint.hidden=true
  noise(300,.22,.35)
  stopSound()
 }
 // ---------- per-frame visuals, after the world has stepped.
 function render(dt){
  stepDrapes(dt)
  if(away&&craft?.visible){
   const k=away;k.t+=dt
   const c=k.origin.clone().addScaledVector(k.dir,SPEED*k.t)
   craft.position.copy(c);craft.rotation.set(0,k.heading,.03*sin(k.t*.7),'YXZ')
   for(const o of props)o.rotation.z+=dt*24
   if(k.t>34){craft.visible=false;away=null}
  }
  let altitude=camera.position.y-ground(camera.position.x,camera.position.z)
  if(s){
   $('crosshair').hidden=true;$('hud').hidden=true
   const inside=s.t>=T_EXT&&s.t<T_SHOT3
   mixSound(inside?.36:.22+.12*ease((s.t-6)/1.5)*(1-ease((s.t-8.6)/1.2)),inside,s.t>T_SHOT3?.08+.14*ease((s.t-7.6)/1.5):inside&&s.doorOpen>0?.05:0)
   s.doorOpen=ease((s.t-3.7)/1.2)
   camera.updateProjectionMatrix()
  }
  if(air&&state==='play'){
   const p=player.root.position
   // Hands go away in the air; risers are held overhead under canopy.
   for(const o of [rig,blade,freeHand])o.visible=false
   $('crosshair').hidden=true
   const c=air.chute
   if(air.mode==='canopy'){
    setChute(c,p,yaw,air.open,null)
    hint.textContent=keyName('KeyW')+' / '+keyName('KeyS')+'   speed   ·   '+keyName('KeyA')+' / '+keyName('KeyD')+'   steer   ·   '+Math.round(jump)+' m'
   }else{
    c.group.visible=false
    hint.textContent=keyName('Space')+'   /   open parachute   ·   '+Math.round(jump)+' m'
    camera.rotation.x+=(rnd()-.5)*.006;camera.rotation.y+=(rnd()-.5)*.006
    camera.fov+=6;camera.updateProjectionMatrix()
   }
   hint.hidden=false
   const speed=hypot(air.vel.x,air.vel.z,up)
   mixSound(0,false,air.mode==='free'?.1+.25*clamp(speed/48):.035+.03*clamp(speed/8))
  }
  stepPeer(dt)
  if(floor){
   floor.visible=!!(s||air)&&altitude>10&&!onIsle(camera.position.x)
   if(floor.visible)floor.position.set(Math.round(camera.position.x/TILE)*TILE,floorY,Math.round(camera.position.z/TILE)*TILE)
  }
  // Lift the sky dome and thin the haze so the ground reads from altitude.
  const high=s||air?clamp((altitude-4)/30):0
  if(scene.fog){
   const fog=scene.fog
   if(fog.density!==fogSet)fogBase=fog.density
   if(!fogTint.set||!fog.color.equals(fogTint.set))fogTint.base.copy(fog.color)
   if(high>0){
    fog.density=fogSet=mix(fogBase,min(fogBase,onIsle(camera.position.x)?.0019:.0034),ease(high))
    fogTint.set=fog.color.copy(fogTint.base).lerp(haze,.55*ease(high)).clone()
   }else if(fogSet>=0){fog.density=fogBase;fogSet=-1;fog.color.copy(fogTint.base);fogTint.set=null}
  }
  // The dome is centred on the camera, so growing it only uncovers the
  // distant floor; it looks the same.
  const aloft=!!(s||air)&&altitude>8
  const isle=onIsle(camera.position.x),lift=aloft?16:isle?8:1;isleSky.value=isle?1:0
  skyGroup.scale.setScalar(lift)
  const far=aloft?1900:isle?IsleView.far:baseFar
  if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}
 }
 // The partner's own canopy, read from its replicated height and sink rate.
 function stepPeer(dt){
  const c=chutes.peer
  if(!basin?.duo||!basinPeer||basinPeer.hp<=0||!basinPeer.root.visible){if(c&&!drapes.some(d=>d.c===c))c.group.visible=false;peer.last=null;return}
  const p=basinPeer.root.position,height=p.y-ground(p.x,p.z)
  if(peer.last&&dt>0)peer.sink=mix(peer.sink,(peer.last-p.y)/dt,1-Math.exp(-dt*4))
  peer.last=p.y
  if(height>2.2&&peer.sink>.5){
   peer.time+=dt
   basinPeer.airPose=1
   const k=chuteFor('peer')
   if(peer.sink<16){
    peer.open=min(1,(peer.open||0)+dt/1.35)
    setChute(k,p,basinPeer.root.rotation.y,peer.open,null)
    reach(basinPeer,toggles)
   }else{
    k.group.visible=false;peer.open=0
    basinPeer.root.rotation.x=-PI*.44
    reach(basinPeer,spread)
   }
   peer.flying=true
  }else if(peer.flying){
   peer.flying=false;basinPeer.root.rotation.x=0
   if(peer.open>0)drape(chuteFor('peer'),vec(p.x,ground(p.x,p.z),p.z),basinPeer.root.rotation.y)
   peer.open=0
  }
 }
 function input(a,repeat){
  if(s){
   if(a==='Space'&&!repeat)skip()
   return a!=='KeyM'
  }
  if(air){
   if(a==='Space'){if(!repeat)air.pull=true;return true}
   return ['Mouse0','Mouse2','KeyC','KeyE','KeyR','KeyQ','KeyX','KeyF','KeyB','KeyI','ControlLeft'].includes(a)||a.startsWith('Digit')
  }
  return false
 }
 function reset(){
  if(s||air){stopSound()}
  for(const j of s?.jumpers||[]){j.a.root.visible=false}
  s=null;air=null;away=null
  if(craft)craft.visible=false
  if(floor)floor.visible=false
  if(bars){bars.hidden=true;hint.hidden=true}
  for(const d of drapes)d.c.group.visible=false
  drapes.length=0
  for(const c of Object.values(chutes))c.group.visible=false
  peer={chute:null,last:null,sink:0,time:0}
  if(player&&!Campaign.active)player.root.visible=true
  if(fogSet>=0&&scene.fog){scene.fog.density=fogBase;fogSet=-1}
  if(fogTint.set&&scene.fog){scene.fog.color.copy(fogTint.base);fogTint.set=null}
  if(skyGroup)skyGroup.scale.setScalar(onIsle(camera.position.x)?8:1)
  const far=onIsle(camera.position.x)?IsleView.far:baseFar;if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}
 }
 return {prepare,arm,frame,fly,render,input,reset,skip,
  get cinema(){return !!s},get air(){return !!air},get mode(){return air?.mode||null},get ready(){return ready},
  // Patrols hold fire on jumpers still in the sky.
  hidden(){return !!s||!!air||!!(basin?.duo&&peer.flying)},
  inspect(){return {cinema:!!s,t:s?.t??null,land:s?[+s.land.x.toFixed(1),+s.land.z.toFixed(1)]:null,jumpers:s?s.jumpers.map(j=>j.out):null,air:air?{mode:air.mode,open:air.open,time:air.time}:null,jump,up,craft:!!craft?.visible,drapes:drapes.length}}}
})()
