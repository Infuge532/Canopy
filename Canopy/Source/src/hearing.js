// 2.25.0 Hearing: sound as information, after the way Rainbow Six Siege uses it.
// Every character other than you is heard through one shared path (it is
// called from CharacterCore.step, so players, bots, soldiers, partners and
// villagers all use it):
//  - 2.27: every step is a real recording, and proximity is what you hear most:
//    loud, heavy and full at your side, falling fast as they move off, until at
//    the far end of its range (sprint 75 m, jog 65, walk 50) it is a faint tick.
//    Crouching or lying down is silent, and so is standing still: that is how
//    you sneak up on somebody.
//  - Every step sounds like what it lands on: tile, dirt, leaves, stone, wood, metal,
//    grates, gravel, cloth, rubber, water.
//  - Sounds are placed in 3D (HRTF), so front/back and above/below read.
//  - Walls and floors in between dull a sound, but never hide it.
//  - Loud sounds near you (gunfire) duck the quiet ones for a moment.
//  - Team-mates' steps are quieter than enemies' so the enemy stands out.
//  - Landings, vaults, reloads (mag out, mag in), weapon swaps and gear rattle
//    on a sprint are heard too.
// Your own steps use the same surface sounds, quieter and centred.
const Hearing=(()=>{
 const RANGE={sprint:75,run:65,walk:50,crouch:0,prone:0,land:60,reload:24,swap:10,gear:22}
 const LEVEL={sprint:1.2,run:1,walk:.82,crouch:.34,prone:.18}
 // How loud a step at your side is. OWN is your own, kept well under it so
 // your feet never cover theirs.
 const STEP=2.3,OWN=.26
 // Past NEAR_VOICES sounds at once only the closer steps still get one.
 const MAX_VOICES=44,NEAR_VOICES=26
 // What 0, 1, 2 and 3 walls or floors leave of a sound: the pitch it is cut at,
 // and how much of it.
 const WALL_CUT=[17000,5200,3400,2500],WALL_GAIN=[1,.84,.72,.62]
 let bus=null,duck=null,voices=0,duckUntil=0,listenerAt=-1
 function ready(){
  if(!audio||audio.state==='closed'||muted)return false
  if(!bus){
   duck=audio.createGain();duck.connect(master)
   bus=audio.createGain();bus.gain.value=1;bus.connect(duck)
  }
  return true
 }
 // ---------- the listener follows the camera, so HRTF knows where "ahead" is
 function listen(){
  if(!ready()||listenerAt===elapsed)return
  listenerAt=elapsed
  const L=audio.listener,p=camera.position,f=new V(0,0,-1).applyQuaternion(camera.quaternion),u=new V(0,1,0).applyQuaternion(camera.quaternion),t=audio.currentTime
  if(L.positionX){
   L.positionX.setTargetAtTime(p.x,t,.01);L.positionY.setTargetAtTime(p.y,t,.01);L.positionZ.setTargetAtTime(p.z,t,.01)
   L.forwardX.setTargetAtTime(f.x,t,.01);L.forwardY.setTargetAtTime(f.y,t,.01);L.forwardZ.setTargetAtTime(f.z,t,.01)
   L.upX.setTargetAtTime(u.x,t,.01);L.upY.setTargetAtTime(u.y,t,.01);L.upZ.setTargetAtTime(u.z,t,.01)
  }else{L.setPosition(p.x,p.y,p.z);L.setOrientation(f.x,f.y,f.z,u.x,u.y,u.z)}
 }
 // ---------- HDR: something loud nearby pushes the quiet layer down
 function loud(level=1,dist=0){
  if(!ready())return
  const near=clamp(1-dist/22)*clamp(level*1.6)
  if(near<.08)return
  const t=audio.currentTime,floor=1-.38*near
  duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(min(floor,duck.gain.value),t,.012)
  duck.gain.setTargetAtTime(1,t+.1+.15*near,.16)
  duckUntil=t+.6
 }
 // ---------- what lies between: walls (box colliders) and floors
 function hits(o,a,dir,len){
  const [x,z]=localWall(o,a.x,a.z),dx=dir.x*o.c-dir.z*o.s,dz=dir.x*o.s+dir.z*o.c
  const p=(-o.w-x)/(dx||1e-9),q=(o.w-x)/(dx||1e-9),r=(-o.d-z)/(dz||1e-9),s=(o.d-z)/(dz||1e-9)
  const e=(o.low-a.y)/(dir.y||1e-9),f=(o.high-a.y)/(dir.y||1e-9)
  const start=max(min(p,q),min(r,s),min(e,f)),end=min(max(p,q),max(r,s),max(e,f))
  return start<=end&&start>.25&&end<len-.25
 }
 function between(from,to){
  const d=to.clone().sub(from),len=d.length();if(len<1.2)return 0
  const dir=d.divideScalar(len),mid=from.clone().addScaledVector(dir,len/2)
  let n=0
  if(typeof wallsNear==='function')for(const o of wallsNear(mid.x,mid.z,len/2+1)){if(hits(o,from,dir,len)&&++n>=3)break}
  // A storey apart: the floor between counts as one more layer, and in Siege
  // you hear people above or below you clearly enough to track them.
  if(abs(to.y-from.y)>2.3)n++
  return min(n,3)
 }
 // ---------- one placed sound: source(s) -> muffle -> gain -> 3D panner -> bus
 function place(pos,gain,occl,d=0,life=900){
  if(voices>=(d>18?NEAR_VOICES:MAX_VOICES))return null
  const t=audio.currentTime,muf=audio.createBiquadFilter(),g=audio.createGain(),pan=audio.createPanner()
  muf.type='lowpass';muf.Q.value=.4;muf.frequency.value=WALL_CUT[occl]*(.45+.55*Math.exp(-d/45)) // air takes the top off far sounds
  g.gain.value=gain*WALL_GAIN[occl]
  pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=1e4;pan.rolloffFactor=0 // we shape distance ourselves
  pan.positionX?(pan.positionX.value=pos.x,pan.positionY.value=pos.y,pan.positionZ.value=pos.z):pan.setPosition(pos.x,pos.y,pos.z)
  muf.connect(g).connect(pan).connect(bus)
  // The room answers too, and the farther off it is the more of what you hear is room.
  const echo=typeof MapSound!=='undefined'&&MapSound.input()
  if(echo){const w=audio.createGain();w.gain.value=.35+.9*clamp(d/30);g.connect(w).connect(echo)}
  voices++;setTimeout(()=>{voices--;try{muf.disconnect();g.disconnect();pan.disconnect()}catch(e){}},life)
  return {at:t,out:muf}
 }
 function flat(gain,pan=0){
  const g=audio.createGain(),s=audio.createStereoPanner(),echo=typeof MapSound!=='undefined'&&MapSound.input();g.gain.value=gain;s.pan.value=pan;g.connect(s).connect(master)
  if(echo)g.connect(echo)
  setTimeout(()=>{try{g.disconnect();s.disconnect()}catch(e){}},900)
  return {at:audio.currentTime,out:g}
 }
 // ---------- the recordings. Every step, landing and rattle of kit is a real one
 // (see SoundBank): boots on tile, stone, boards, iron stairs, gravel, earth,
 // leaves and water, a different take each time and never the same one twice.
 const LIKE={grate:'metal'},TRIM={leaves:.8,gravel:.86,gravelRun:.86,water:.82,waterRun:.85,cloth:.9,wood:1.1,metal:.92}
 const takes=(surface,how)=>{const s=LIKE[surface]||surface;return how==='sprint'||how==='run'||how==='land'?SoundBank.has(s+'Run')?s+'Run':SoundBank.has(s)?s:'dirt':SoundBank.has(s)?s:'dirt'}
 // One step into a voice. `near` is 1 at your side and 0 from 14 m: weight, the
 // roll of the sole and kit are close-up detail, gone a room away.
 function boots(v,surface,how,h,near=1){
  const name=takes(surface,how),rate=(how==='sprint'?1.05:how==='run'?1.01:.96)*(.95+Math.random()*.1)
  SoundBank.play(name,v.out,{gain:h*(TRIM[name]||1),rate,at:v.at})
  // Iron grating rings higher and thinner than plate.
  if(surface==='grate')SoundBank.play('metal',v.out,{gain:.4*h,rate:1.45,at:v.at+.012})
  if(near>0&&surface!=='cloth'&&surface!=='water')SoundBank.play('cloth',v.out,{gain:.55*h*near,rate:.82,at:v.at})
 }
 const kit=(v,h,delay=.03)=>SoundBank.play('gear',v.out,{gain:.5*h,rate:.94+Math.random()*.14,at:v.at+delay})
 // ---------- what is underfoot
 function surfaceAt(x,y,z){
  if(typeof duelLotAt==='function'&&duelLotAt(x,z)&&typeof DuelMaps!=='undefined'){
   const s=DuelMaps.underfoot?.(x,y,z);if(s)return s
  }
  return typeof groundSurface==='function'?groundSurface({x,y,z}):'dirt'
 }
 // Story missions play without footsteps, yours or anybody's. Only the sound goes:
 // guards still hear you (ears.js). Free roam and PvP keep theirs.
 const hushed=()=>typeof Campaign!=='undefined'&&Campaign.active
 // ---------- movement class from speed and stance
 function gait(speed,low,prone){
  if(prone>.5)return 'prone'
  if(low>.5)return 'crouch'
  return speed>5.6?'sprint':speed>3.9?'run':'walk'
 }
 // Proximity. At your shoulder a step is loud and full; it halves by 6 m, is a
 // fifth by 20, and past that is a faint, dull tick you have to listen for. It
 // only fades to nothing over the last stretch of its range.
 const carry=(d,range)=>1/(1+d*.17)*clamp((range-d)/(range*.35))
 const closeness=d=>clamp(1-d/14)
 function step(pos,how,surface,friend,s){
  if(hushed()||!ready())return
  // A fox's feet do not carry like a man's, and a friend's matter less.
  const foot=s?.profile?clamp(s.profile.stats.foot/.75,.2,1.5):1
  const d=pos.distanceTo(camera.position),range=RANGE[how]*min(1,foot)*(friend?.6:1)
  if(!(d<range))return
  listen()
  const occl=between(camera.position,new V(pos.x,pos.y+.4,pos.z))
  const g=STEP*LEVEL[how]*carry(d,range)*(friend?.4:1)*foot
  if(g<.004)return
  const v=place(new V(pos.x,pos.y+.1,pos.z),g,occl,d);if(!v)return
  boots(v,surface,how,1,foot>=.6?closeness(d):0);if(Smash.crunch(pos))SoundBank.play('glassStep',v.out,{gain:1.3,rate:.92+Math.random()*.16,at:v.at})
  if((how==='sprint'||how==='run')&&s){s.gearStep=(s.gearStep||0)+1;if(s.gearStep%2===0&&d<RANGE.gear)kit(v,how==='sprint'?.6:.4)}
 }
 // Your own steps: the same recordings, centred and softer, left and right in turn.
 let side=1
 function own(p,speed,low,prone,surface){
  if(hushed()||!ready())return
  const how=gait(speed,low,prone),v=flat(OWN*LEVEL[how],.13*(side=-side))
  boots(v,surface,how,1,how==='sprint'||how==='run'?.7:.35);if(Smash.crunch(p))SoundBank.play('glassStep',v.out,{gain:1.1,rate:.92+Math.random()*.16,at:v.at})
  if(how==='sprint'&&side>0)kit(v,.35)
 }
 // Your own landing, and any other single footfall the game asks for.
 function ownLand(surface,force=1){
  if(!ready())return
  const v=flat(OWN*2.1*force);boots(v,surface,'land',1,1);SoundBank.play('cloth',v.out,{gain:1,rate:.6,at:v.at});kit(v,.6,.05)
 }
 function land(pos,force,surface,friend){
  if(!ready())return
  const d=pos.distanceTo(camera.position);if(d>RANGE.land)return
  listen()
  const g=STEP*1.5*clamp(force,.3,1.3)*carry(d,RANGE.land)*(friend?.4:1)
  const v=place(pos,g,between(camera.position,new V(pos.x,pos.y+.4,pos.z)),d);if(!v)return
  boots(v,surface,'land',1,1);SoundBank.play('cloth',v.out,{gain:1,rate:.6,at:v.at});kit(v,.7,.05)
 }
 // Magazine out, magazine in, and the bolt: real rifle handling.
 function reload(pos,stage,friend){
  if(!ready())return
  const d=pos.distanceTo(camera.position);if(d>RANGE.reload)return
  listen()
  const g=1.5*Math.pow(1-d/RANGE.reload,1.6)*(friend?.5:1),v=place(new V(pos.x,pos.y+1.2,pos.z),g,between(camera.position,new V(pos.x,pos.y+1.2,pos.z)),d);if(!v)return
  SoundBank.play(stage==='out'?'magOut':stage==='in'?'magIn':'bolt',v.out,{gain:.9,rate:.95+Math.random()*.1,at:v.at})
 }
 function swap(pos,friend){
  if(!ready())return
  const d=pos.distanceTo(camera.position);if(d>RANGE.swap)return
  listen()
  const v=place(new V(pos.x,pos.y+1.1,pos.z),.8*(1-d/RANGE.swap)*(friend?.6:1),between(camera.position,new V(pos.x,pos.y+1.1,pos.z)),d);if(!v)return
  kit(v,1,0)
 }
 // ---------- one call per character per frame, from CharacterCore.step
 function friendly(a){
  if(a.player)return true
  if(typeof Arena!=='undefined'&&a.who&&Arena.live?.()){const mine=Arena.room?.players?.get(Arena.me)?.team;return mine!==undefined&&a.who.team===mine}
  return !!a.partner&&!a.rival
 }
 function track(a,s,stepped,dt){
  if(a.player||!a.root.visible||!(a.hp>0))return
  const p=a.root.position
  if(s.dist>RANGE.sprint+2){s.hy=p.y;s.vy=0;s.reloadWas=a.reloadPose||0;s.gunWas=a.viewIndex;return}
  const friend=friendly(a)
  // A landing: falling fast last frame, stopped now.
  const vy=dt>0&&s.hy!==undefined?(p.y-s.hy)/dt:0
  if(s.vy< -3.2&&vy>-.6)api.land(p,-s.vy/7,surfaceAt(p.x,p.y,p.z),friend)
  s.vy=s.vy===undefined?vy:mix(s.vy,vy,.6);s.hy=p.y
  if(stepped&&p.y>=-.08)api.step(p,gait(s.speed,a.lowPose||0,a.prone||0),surfaceAt(p.x,p.y,p.z),friend,s)
  else if(stepped&&p.y<-.08)api.step(p,gait(s.speed,a.lowPose||0,a.prone||0),'water',friend,s)
  const r=a.reloadPose||0,was=s.reloadWas||0
  if(was<.02&&r>=.02)reload(p,'out',friend)
  else if(was<.55&&r>=.55)reload(p,'in',friend)
  else if(was<.85&&r>=.85)reload(p,'charge',friend)
  s.reloadWas=r
  if(s.gunWas!==undefined&&a.viewIndex!==undefined&&a.viewIndex!==s.gunWas)swap(p,friend)
  s.gunWas=a.viewIndex
 }
 const api={hushed,track,own,ownLand,step,land,place,between,ready,reload,swap,loud,listen,surfaceAt,gait,RANGE,carry,get voices(){return voices},get ducked(){return audio?audio.currentTime<duckUntil:false}}
 return api
})()
