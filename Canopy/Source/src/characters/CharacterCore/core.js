// Shared transient motion state is never serialized with a character or Three scene.
const CharacterCore=(()=>{
 const records=new WeakMap(),cfg=DATA.response
 function attach(a,id,root){
  const profile=DATA.profiles[id]
  if(!profile||!root?.position)throw Error('Character contract '+id)
  const s={profile,root,last:root.position.clone(),speed:0,phase:0,force:0,suppression:0,near:false,dist:Infinity,zone:'',cover:null,check:0,track:[],time:0}
  records.set(a,s)
  return s
 }
 function get(a){return records.get(a)||attach(a,a.player?'player':a.partner?'partner':'rival',a.root)}
 function step(a,dt){
  const s=get(a),p=s.root.position,stat=s.profile.stats
  if(!(dt>0))return s
  const d=Math.hypot(p.x-s.last.x,p.z-s.last.z)
  s.last.copy(p)
  const velocity=d>Math.max(1,dt*17)?0:d/dt
  s.speed+=(velocity-s.speed)*(1-Math.exp(-12*dt))
  s.force=Math.max(0,s.force-dt*2.72)
  s.suppression*=Math.exp(-dt*cfg.bleed)
  s.dist=player?.root?p.distanceTo(player.root.position):Infinity
  s.near=s.dist<stat.near+(s.near?1.5:0)
  let phase=s.phase+(velocity?d:0)*6.283185/stat.stride
  if(!a.player&&s.near&&stat.foot&&velocity>.22&&audio&&s.root.visible&&Math.floor(phase/Math.PI)!==Math.floor(s.phase/Math.PI)&&p.y>=-.08){
   const pan=clamp(((p.x-camera.position.x)*cos(yaw)-(p.z-camera.position.z)*sin(yaw))/Math.max(s.dist,1),-1,1)
   const vol=cfg.stepVolume*stat.foot/(1+s.dist*.32)
   noise(128,vol,.066,0,pan);noise(1550,vol*.5,.13,.024,pan)
  }
  s.phase=phase%6.283185
  if(s.profile.ai==='patrol'&&basin?.host){
   s.time-=dt
   if(s.time<=0){s.time=.04;s.track.push({p:p.clone(),t:elapsed});if(s.track.length>7)s.track.shift()}
  }
  return s
 }
 function impact(a,zone,value){
  const s=get(a)
  s.zone=zone||'torso'
  s.force=clamp((Number(value)||24)/58,.09,1)
  s.suppression=Math.min(1,s.suppression+.33+s.force*.55)
  return s
 }
 function pass(from,to,actors,except){
  const line=new T.Line3(from,to),q=new V()
  for(let a of actors){
   if(!a.hp||a===except||a.root.visible===false)continue
   const s=get(a),ch=eye(a);ch.y-=.22
   const t=line.closestPointToPointParameter(ch,false)
   if(t<=0||t>1.02)continue
   const d=line.at(t,q).distanceTo(ch)
   if(d<cfg.pass){
    s.suppression=Math.min(1,s.suppression+.58*(1-d/cfg.pass))
    if(a.player&&prefs.cameraStyle!==0)shake=Math.max(shake,.009*s.suppression*(prefs.motion??1))
   }
  }
 }
 function steer(a,delta,enemy,dt){
  const s=get(a),p=a.root.position
  s.check-=dt
  if(!enemy||s.suppression<.07){s.cover=null;return}
  if(s.check<=0){
   s.check=.44
   const aim=eye(enemy),v=aim.clone().sub(p);v.y=0;v.normalize()
   const perp=new V(v.z,0,-v.x)
   let best=-1
   for(const side of [1,-1]){
    const spot=p.clone().addScaledVector(perp,side*2.15).addScaledVector(v,-.9)
    spot.y=stairY(spot.x,spot.z)+1.25
    if(Math.abs(spot.y-p.y-1.25)>.56)continue
    const score=fieldHealth.screen(aim,spot)+.09*side*a.strafe
    if(score>best){s.cover=spot;best=score}
   }
  }
  if(s.cover){const v=s.cover.clone().sub(p);v.y=0;if(v.lengthSq()>.35)delta.lerp(v.normalize(),Math.min(.94,cfg.flank*s.suppression+.28))}
 }
 function zone(hit){return hit?.part===3?'head':Math.abs(hit?.part)===1?'leg':Math.abs(hit?.part)===2?'arm':'torso'}
 function power(a,amt,dist,hit){
  if(amt>=105||!a)return amt
  const stat=get(a).profile.stats
  return amt*(1-(zone(hit)==='torso'?stat.armor:0))*(1-clamp((dist-14)/74)*.31)
 }
 return {attach,get,step,impact,pass,steer,zone,power}
})()
