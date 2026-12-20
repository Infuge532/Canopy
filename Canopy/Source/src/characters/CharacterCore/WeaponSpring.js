// Responsive handling, expressed in radians and seconds. Blender clips retain
// control of the reload, grip changes, stance and contact motion.
const weaponSpring=(()=>{
 const k=DATA.response,shots=[]
 let x=0,y=0,px=0,py=0,vx=0,vy=0,head=0
 function reset(){x=y=px=py=vx=vy=head=shots.length=0}
 function active(){return prefs.cameraStyle===2&&!aim&&!reload&&!rolling&&!unarmed&&weapon===2&&!carrying&&!inspection&&!traversal&&!meleeFX}
 function mouse(dx,dy){
  dy=GunFeel.pull(dy)
  if(!active()){yaw-=dx;pitch=clamp(pitch-dy,-1.566,1.49);return}
  const nx=clamp(x-dx,-k.maxYaw,k.maxYaw),ny=clamp(y-dy,-k.maxPitch,k.maxPitch)
  yaw+=x-dx-nx;pitch=clamp(pitch+y-dy-ny,-1.566,1.49)
  x=nx;y=ny
 }
 function step(dt){
  const w=active()?Math.exp(-dt*4.85):0
  yaw+=x*(1-w);pitch=clamp(pitch+y*(1-w),-1.566,1.49);x*=w;y*=w
  const a=prefs.cameraStyle===0?0:(1-zoom)*(prefs.motion??1)
  const tx=-swayX*a*.21,ty=(-swayY*.23+kick*.044)*a
  for(let t=0;t<dt;t+=.008){
   let h=min(.008,dt-t)
   vx+=h*((tx-px)*k.stiffness-vx*k.damping);px+=h*vx
   vy+=h*((ty-py)*k.stiffness-vy*k.damping);py+=h*vy
  }
 }
 function body(dt,p){
  if(!player.head||prefs.cameraStyle===0||jump||traversal||rolling||stride.swim||stance<.85){head=0;return}
  const height=player.head.getWorldPosition(new V()).y-p.y
  const gap=clamp(height-1.58,-.08,.08)
  head+=(gap-head)*(1-Math.exp(-dt*10))
  camera.position.y+=head*k.bodyFollow*(prefs.motion??1)
 }
 function pose(){
  if(!rig.visible||reload||inspection||rolling||traversal||unarmed||carrying)return
  const dx=(x+px)*(1-zoom),dy=(y+py)*(1-zoom)
  rig.rotation.y+=dx;rig.rotation.x+=dy
  rig.position.x-=dx*.36;rig.position.y+=dy*.32
 }
 function direction(){
  return new V(0,0,-1).applyEuler(new T.Euler(active()?y:0,active()?x:0,0,'YXZ')).applyQuaternion(camera.quaternion).normalize()
 }
 function shoot(){
  const o=camera.position.clone(),d=LegendPowers.aim(propIndex,camera.position,direction())
  if(gunPellets[propIndex]){firePellets(o,d);return}
  if(propIndex!==3){resolveAttack(false,o,d);return}
  shots.push({o,v:d.multiplyScalar(k.roundVelocity),remaining:gunReach[3],gun:3})
 }
 function advance(dt){
  for(let i=shots.length-1;i>=0;i--){
   const s=shots[i],d=s.v.clone();d.y-=k.gravity*dt*.5
   const len=min(d.length()*dt,s.remaining);if(!len)continue
   d.normalize()
   if(resolveAttack(false,s.o,d,len,s.gun)||len>=s.remaining){shots.splice(i,1);continue}
   s.v.y-=dt*k.gravity;s.o.addScaledVector(d,len);s.remaining-=len
  }
 }
 return {reset,mouse,step,body,pose,shoot,advance,direction,shots}
})()
