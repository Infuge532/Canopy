// Dying, seen from inside. Hit, knees, ground, then the eyes: they blink, sag
// and close. One clock drives the camera, the eyelids and colour in the last
// screen pass, the sound and the things left lying in view. Two lengths: 2.2 s
// in PvP, where the respawn clock never waits for it, and 6 s everywhere else.
// Nothing here is sent to anyone. Others see the ordinary fall.
const DeathView=(()=>{
 // Seconds. A blink is [start, close, hold, open, how far shut it stays].
 const plans={
  long:{kick:.45,fall:1.35,settle:1.6,blinks:[[2.6,.12,.06,.22,.15],[3.7,.2,.15,.3,.3]],sag:[4.35,4.9,.5],close:[4.9,5.7],end:6,beats:[1.5,2.3,3.2,4.2,5.3]},
  short:{kick:.15,fall:.9,settle:1.2,blinks:[[1.2,.1,.06,.2,.18]],sag:[1.56,1.62,.24],close:[1.6,2.1],end:2.2,beats:[1,1.75]},
  fade:{kick:.1,fall:.8,settle:.8,blinks:[],sag:[9,9,0],close:[9,9],end:.8,beats:[]}}
 const SKIP=.8,faint=grade.uniforms.faint.value
 let v=null,props=null
 const mode=()=>prefs.deathScene===2?'fade':prefs.deathScene===1||basin?.pvp?'short':'long'
 // Waiting for a team-mate: he lies there awake, and only blinks.
 const waiting=()=>!!(basin?.duo&&basinPeer?.hp>0&&!basin.ended)

 // ---------- what the eyes do at time t
 function lidAt(p,t){
  let lid=0
  for(const [at,shut,hold,open,rest] of p.blinks){
   if(t<at)break
   const u=t-at
   lid=u<shut?mix(lid,1,smooth(u/shut)):u<shut+hold?1:mix(1,rest,smooth((u-shut-hold)/open))
  }
  const [a,b,half]=p.sag;if(t>a)lid=max(lid,mix(lid,half,smooth((t-a)/(b-a))))
  const [c,d]=p.close
  if(t>c){const q=clamp((t-c)/(d-c));lid=mix(lid,1,smooth(q))-.035*sin(PI*clamp((q-.7)/.2))*(q<.9?1:0)}
  return clamp(lid)
 }
 // ---------- the fall
 function begin(body,source){
  reset()
  const p=plans[mode()],from=camera.position.clone(),e=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ')
  // Away from the shot. Without one, forward.
  const away=source?.root?player.root.position.clone().sub(source.root.position).setY(0):new V(-sin(yaw),0,-cos(yaw))
  if(away.lengthSq()<.01)away.set(-sin(yaw),0,-cos(yaw))
  away.normalize()
  const ahead=new V(-sin(yaw),0,-cos(yaw)),right=new V(cos(yaw),0,-sin(yaw)),f=away.dot(ahead),r=away.dot(right)
  const way=abs(f)>=abs(r)?(f>0?'front':'back'):r>0?'right':'left'
  const dir=way==='front'?ahead:way==='back'?ahead.clone().negate():way==='right'?right:right.clone().negate()
  // A wall close behind is slumped against instead of fallen through.
  const chest=from.clone();chest.y-=.35
  const room=min(wallRay(chest,dir,1.5),obstacle(chest,dir,1.5)),slump=room<.8
  v={p,t:0,from,yaw:e.y,pitch:e.x,tilt:e.z,fov:camera.fov,way,dir,slump,reach:slump?max(0,room-.3):min(1.05,room-.35),side:way==='left'?1:way==='right'?-1:choose([-1,1]),beat:0,fade:p===plans.fade,kickPitch:-.09*f,kickRoll:-.08*r,blinkAt:0}
  drop()
  if(audio&&muffle&&!v.fade)sweep(6500,.1)
  noise(212,.29,.5);if(!v.fade){noise(915,.09,.24);noise(603,.07,.34,.06)}
 }
 const sweep=(hz,time)=>{const f=muffle.frequency;f.cancelScheduledValues(audio.currentTime);f.setTargetAtTime(hz,audio.currentTime,time)}
 const floorAt=(x,z)=>max(stairY(x,z,player.root.position.y),Mantle.support(x,z,player.root.position.y+.2))
 function step(dt){
  if(!v)return
  const {p}=v,was=v.t
  v.t+=dt
  // A downed team-mate stays awake: hold before the last part, blinking now and then.
  if(waiting()){const hold=min(p.settle+.6,(p.blinks[0]?.[0]??9)-.02);if(v.t>hold){v.t=hold;v.blinkAt+=dt}}else v.blinkAt=0
  const t=v.t,k=prefs.motion??1
  if(v.fade){still(t,dt);return}
  const kick=smooth(t/(p.kick*.5))*(1-smooth((t-p.kick*.5)/(p.kick*.8))),knees=(p.kick+p.fall)*.5
  const down=smooth((t-p.kick*.6)/(knees-p.kick*.6)),over=clamp((t-knees)/(p.fall-knees))**1.7
  const bounce=.03*sin(PI*clamp((t-p.fall)/(p.settle-p.fall)))
  const out=v.reach*(.22*down+.78*over),x=v.from.x+v.dir.x*out,z=v.from.z+v.dir.z*out,floor=floorAt(x,z)
  const last=floor+(v.slump?.62:.2),kneel=min(v.from.y,floor+1),y=mix(mix(v.from.y-.05*kick,max(last,kneel),down),last,over)+bounce
  camera.position.copy(cameraSweep(v.from,new V(x,y,z)))
  // Face down he sees along the ground; on his back, the sky and whoever did it.
  const goal=v.slump?{up:-.12,roll:.42}:{front:{up:.06,roll:1.2},back:{up:.62,roll:1.15},left:{up:.1,roll:1.22},right:{up:.1,roll:1.22}}[v.way]
  let up=v.pitch+v.kickPitch*kick-.34*sin(PI*clamp((t-p.kick*.6)/(p.fall-p.kick*.6)))*(v.way==='back'?-.6:1)
  up=mix(up,goal.up,over);let turn=v.yaw+.22*v.side*over,roll=mix(v.tilt+v.kickRoll*kick,goal.roll*v.side,over)*mix(.45,1,k)
  const killer=collapse?.killer
  if(killer?.root.visible){
   // Knifed by another player: go down looking at them.
   const q=killer.chest.getWorldPosition(new V()).sub(camera.position),a=Math.atan2(-q.x,-q.z)-turn,w=smooth(t/.4)
   turn+=Math.atan2(sin(a),cos(a))*w;up=mix(up,clamp(Math.atan2(q.y,hypot(q.x,q.z)),-.6,1.1),w);roll*=1-.55*w
  }
  // The head is never quite still.
  const alive=1-smooth((t-p.close[0])/(p.close[1]-p.close[0]));up+=.006*sin(t*2.1)*alive*k;turn+=.005*sin(t*1.3+1)*alive*k
  camera.rotation.set(up,turn,roll,'YXZ');camera.fov=mix(v.fov,78,smooth(t/p.fall));camera.updateProjectionMatrix()
  if(was<p.fall&&t>=p.fall){
   noise(174,.62,.41);tone(92,40,.22,.2);const wet=floor<.023;foot(wet);impactPuff(new V(x,floor+.03,z),5);if(wet)splash(x,z,1.52)
   if(muffle&&audio)sweep(900,.16)
   rest(x,z,floor,turn,v.side)
  }
  if(was<p.sag[0]&&t>=p.sag[0]&&muffle&&audio)sweep(210,.5)
  for(;v.beat<p.beats.length&&t>=p.beats[v.beat];v.beat++){const soft=1-.5*v.beat/p.beats.length;tone(64,44,.75*soft,.17);tone(54,38,.6*soft,.2,.2)}
  let lid=lidAt(p,t)
  if(v.blinkAt){const u=v.blinkAt%4.2;lid=u<.1?smooth(u/.1):u<.15?1:u<.42?1-smooth((u-.15)/.27):0;lid=max(lid,.12)}
  const late=smooth((t-p.settle)/(p.end-p.settle)),slow=.5+.5*sin(t*2.4)
  faint.set(lid,(.12*smooth(t/p.kick)+late*(.35+.3*slow)+.35*smooth((t-p.sag[0])/.5))*k,.45*smooth((t-p.fall)/(p.end*.5)),0)
  // One soft pulse of red at the hit, then a steady, dim edge. Never a beat.
  $('dmg').style.opacity=max(.5*(1-smooth(t/.7)),.2*smooth(t/p.settle)*(1-late))
  $('blackout').style.opacity=t>=p.end?1:0
  moveGun(dt)
 }
 // Simple fade: no roll, blur or blinking.
 function still(t,dt){
  camera.position.copy(v.from);camera.position.y-=.12*smooth(t/v.p.end);camera.position.copy(cameraSweep(v.from,camera.position))
  camera.rotation.set(v.pitch,v.yaw,0,'YXZ');camera.fov=v.fov;camera.updateProjectionMatrix()
  $('dmg').style.opacity=0;$('blackout').style.opacity=waiting()?.45:smooth(t/v.p.end);moveGun(dt)
 }

 // ---------- what is left in view: the gun, a hand, the blood
 function build(){
  props={palm:freeHand.clone(),arm:group(scene),guns:new Map(),gun:null}
  scene.add(props.palm);addFittedSleeve(props.arm)
  props.palm.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.frustumCulled=false;o.castShadow=true}})
  props.palm.scale.set(.82,.82,.82);props.palm.visible=props.arm.visible=false;props.palm.name='Own hand | death'
 }
 function gunCopy(i){
  if(!props)build()
  const fit=basin?.pvp&&GunParts.on[i]?GunParts.mine(i):null,id=i+GunParts.key(fit);let g=props.guns.get(id)
  if(!g){
   // The older models carry a turn of their own, so a parent lays them down.
   g=group(scene);const side=group(g),o=gunSubject(i,fit);o.visible=true;side.add(o);side.rotation.z=PI/2
   g.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(o),mid=box.getCenter(new V());side.position.set(-mid.x,-box.min.y,-mid.z)
   o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true}});props.guns.set(id,g);g.visible=false
  }
  return g
 }
 // Made ahead of time: building them at the moment of death froze the picture.
 function warm(list=[propIndex]){
  const seen=list.map(gunCopy);props.palm.visible=props.arm.visible=true;for(const g of seen)g.visible=true
  renderer.compile(scene,camera)
  props.palm.visible=props.arm.visible=false;for(const g of seen)g.visible=false
 }
 function drop(){
  if(!props)build()
  if(weapon!==2||unarmed||carrying)return
  const g=gunCopy(propIndex)
  const ahead=new V(-sin(yaw),0,-cos(yaw))
  g.position.copy(v.from).addScaledVector(ahead,.45);g.position.y-=.35;g.rotation.set(0,yaw,0,'YXZ');g.visible=true
  props.gun={g,vel:ahead.multiplyScalar(.9).add(new V(0,.4,0)),spin:choose([-1,1])*2.2,still:false}
 }
 function moveGun(dt){
  const o=props?.gun;if(!o||o.still)return
  const g=o.g;o.vel.y-=9.8*dt
  const step=o.vel.clone().multiplyScalar(dt),flat=new V(step.x,0,step.z),d=flat.length()
  if(d>1e-5&&wallRay(g.position,flat.clone().normalize(),d+.3)<d+.3){o.vel.x=o.vel.z=0;step.x=step.z=0}
  g.position.add(step);g.rotation.y+=o.spin*dt;g.rotation.x=-.5*smooth(clamp(-o.vel.y/3))
  const floor=floorAt(g.position.x,g.position.z)+.012
  if(g.position.y<=floor){g.position.y=floor;g.rotation.x=0;o.still=true;noise(1385,.16,.1);noise(540,.12,.14,.03)}
 }
 function rest(x,z,floor,turn,side){
  // The hand lies open on the ground just past his face, on the low side.
  const f=new V(-sin(turn),0,-cos(turn)),r=new V(cos(turn),0,-sin(turn))
  const at=new V(x,0,z).addScaledVector(f,.46).addScaledVector(r,-.13*side);at.y=floorAt(at.x,at.z)+.035
  const elbow=new V(x,0,z).addScaledVector(f,.2).addScaledVector(r,-.46*side);elbow.y=floorAt(elbow.x,elbow.z)+.07
  if(!v.slump&&abs(at.y-floor)<.3&&wallRay(new V(x,floor+.15,z),f,.6)>.58){
   const {palm,arm}=props;palm.position.copy(at);palm.rotation.set(-PI/2+.12,turn+.35*side,0,'YXZ');palm.visible=arm.visible=true;tether(arm,at,elbow)
   const w=palm.children[0]?.morphTargetInfluences;if(w){w[0]=.34;w[1]=.05;w[2]=.4}
  }
  // It spreads from under him. The Impact effects setting decides how much.
  const pool=new V(x,floor,z).addScaledVector(f,.3).addScaledVector(r,.1*side)
  if((prefs.effects|0)>1){wetSurface(pool,.3);queueSplat(pool.x,pool.z,.2,.5);queueSplat(pool.x+f.x*.12,pool.z+f.z*.12,.3,1.1);if(v.p.end>3)queueSplat(pool.x+f.x*.2,pool.z+f.z*.2,.42,2.2)}
  else if((prefs.effects|0)>0)queueSplat(pool.x,pool.z,.16,.4)
 }

 // ---------- ending it
 const length=()=>v?v.p.end:plans[mode()].end
 const over=()=>!v||v.t>=v.p.end
 // Any fire, jump or use key, once the fall has been seen.
 function skip(a){
  if(!v||v.t<SKIP||over()||waiting()||!['Space','Mouse0','KeyE','Enter'].includes(a))return false
  v.t=v.p.end;faint.set(1,0,0,0);$('blackout').style.opacity=1;return true
 }
 // One way out of everything above: lids, blur, colour, sound, hand and gun.
 function reset(){
  if(props){props.palm.visible=props.arm.visible=false;for(const g of props.guns.values())g.visible=false;props.gun=null}
  const was=!!v;v=null
  if(!was&&!faint.x&&!faint.y&&!faint.z)return
  faint.set(0,0,0,0);$('dmg').style.opacity=$('blackout').style.opacity='0'
  if(audio&&muffle)sweep(stride.submerged?820:19000,.05)
 }
 // Every drawn frame: however the death ended, nothing may be left behind.
 function watch(){if((v||faint.x||faint.y||faint.z)&&!collapse)reset()}
 // The menu over the last picture: eyes open again, colour gone.
 function toMenu(){faint.set(0,.5,.7,0);$('dmg').style.opacity='0';$('blackout').style.opacity=.33;if(audio&&muffle)sweep(19000,.2)}
 return {begin,step,skip,reset,watch,toMenu,warm,over,length,lidAt,plans,mode,get t(){return v?.t??null},get view(){return v},get props(){return props},faint}
})()
