// 2.25.0 Hearing: sound as information, after the way Rainbow Six Siege uses it.
// Every character other than you is heard through one shared path (it is
// called from CharacterCore.step, so players, bots, soldiers, partners and
// villagers all use it):
//  - Footsteps carry a long way: sprint 75 m, jog 65 m, walk 50 m, which is
//    right across every PvP map. They get quieter and duller with distance, so
//    you can tell how near somebody is. Crouching or lying down is silent, and
//    so is standing still: that is how you sneak up on somebody.
//  - Every step sounds like what it lands on: dirt, leaves, stone, wood, metal,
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
 function place(pos,gain,occl,d=0){
  if(voices>=(d>18?NEAR_VOICES:MAX_VOICES))return null
  const t=audio.currentTime,muf=audio.createBiquadFilter(),g=audio.createGain(),pan=audio.createPanner()
  muf.type='lowpass';muf.Q.value=.4;muf.frequency.value=WALL_CUT[occl]*(.45+.55*Math.exp(-d/45)) // air takes the top off far sounds
  g.gain.value=gain*WALL_GAIN[occl]
  pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=1e4;pan.rolloffFactor=0 // we shape distance ourselves
  pan.positionX?(pan.positionX.value=pos.x,pan.positionY.value=pos.y,pan.positionZ.value=pos.z):pan.setPosition(pos.x,pos.y,pos.z)
  muf.connect(g).connect(pan).connect(bus)
  voices++;setTimeout(()=>{voices--;try{muf.disconnect();g.disconnect();pan.disconnect()}catch(e){}},900)
  return {at:t,out:muf}
 }
 function flat(gain){
  const g=audio.createGain();g.gain.value=gain;g.connect(master)
  setTimeout(()=>{try{g.disconnect()}catch(e){}},900)
  return {at:audio.currentTime,out:g}
 }
 // Little synth parts that write into a placed voice.
 function hiss(v,delay,freq,level,dur,q=.8,kind='bandpass'){
  const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),t=v.at+delay
  s.buffer=noiseBuf;s.loop=true;s.playbackRate.value=.85+Math.random()*.3
  f.type=kind;f.Q.value=q;f.frequency.value=freq*(.94+Math.random()*.12)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+min(.008,dur*.15));g.gain.exponentialRampToValueAtTime(.0001,t+dur)
  s.connect(f).connect(g).connect(v.out);s.start(t,Math.random()*3);s.stop(t+dur+.02)
 }
 function ring(v,delay,f0,f1,level,dur,kind='sine'){
  const o=audio.createOscillator(),g=audio.createGain(),t=v.at+delay
  o.type=kind;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(max(20,f1),t+dur*.8)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
  o.connect(g).connect(v.out);o.start(t);o.stop(t+dur+.02)
 }
 // ---------- surfaces. Each step is a heel, then a roll onto the toe.
 // `hard` is 0..1.4 (prone..sprint), `gap` the heel-to-toe time.
 const SURFACE={
  dirt(v,h,gap){hiss(v,0,210,.5*h,.11,.9);hiss(v,0,1900,.12*h,.07);hiss(v,gap,2600,.1*h,.09,1.2);ring(v,0,96,48,.22*h,.09)},
  leaves(v,h,gap){hiss(v,0,240,.32*h,.1);hiss(v,.005,3400,.2*h,.22,.7);hiss(v,gap,4700,.15*h,.2,1.4);hiss(v,gap*1.7,2600,.08*h,.16)},
  gravel(v,h,gap){hiss(v,0,300,.32*h,.08);for(let i=0;i<4;i++)hiss(v,i*.018+Math.random()*.012,2800+Math.random()*2400,.12*h,.05,3);hiss(v,gap,3600,.12*h,.12,1.6)},
  stone(v,h,gap){hiss(v,0,1250,.26*h,.05,1.3);hiss(v,.002,3900,.11*h,.04,2);ring(v,0,150,70,.16*h,.07);hiss(v,gap,2300,.15*h,.06,1.6);if(h>1)hiss(v,gap+.02,5200,.05*h,.12,.7)},
  wood(v,h,gap){ring(v,0,190,118,.3*h,.15,'triangle');hiss(v,0,640,.28*h,.09,2.4);hiss(v,gap,1150,.15*h,.07,2);if(Math.random()<.18)ring(v,gap+.03,360,470,.03*h,.24,'sawtooth')},
  metal(v,h,gap){hiss(v,0,2900,.18*h,.04,1.5);for(const [f,a,d] of [[430,.13,.26],[1170,.08,.2],[2480,.05,.14],[3710,.03,.1]])ring(v,0,f*(.97+Math.random()*.06),f*.985,a*h,d);ring(v,gap,640,620,.06*h,.12);hiss(v,gap,3300,.08*h,.05,2)},
  grate(v,h,gap){for(let i=0;i<5;i++)hiss(v,i*.011,2300+i*380,.13*h,.035,4);ring(v,0,520,505,.06*h,.18);ring(v,gap,780,770,.05*h,.12)},
  cloth(v,h,gap){hiss(v,0,300,.28*h,.09);hiss(v,.01,1500,.07*h,.15,.6);hiss(v,gap,900,.06*h,.1)},
  rubber(v,h,gap){ring(v,0,120,62,.26*h,.08);hiss(v,0,420,.24*h,.06,1.4);hiss(v,gap,1900,.05*h,.05,2.5)},
  water(v,h,gap){hiss(v,0,1250,.36*h,.2,.7);hiss(v,.012,3500,.22*h,.26,.6);hiss(v,gap,780,.18*h,.18);ring(v,.02,420,180,.04*h,.12)},
 }
 // Boot sole and heel strike: the mid tones that tell you it is a person, and
 // that small speakers can play. On every surface, under its own sound.
 const BOOT=(v,h,gap)=>{hiss(v,0,620,.62*h,.07,1.1);hiss(v,.003,1350,.4*h,.045,1.2);hiss(v,gap,980,.34*h,.06,1.1);ring(v,0,310,165,.17*h,.06,'triangle')}
 const GEAR=(v,h)=>{for(let i=0;i<3;i++)hiss(v,.03+i*.024+Math.random()*.01,4100+Math.random()*1800,.05*h,.03,6);hiss(v,.01,1350,.05*h,.12,.6)}
 // ---------- what is underfoot
 function surfaceAt(x,y,z){
  if(typeof duelLotAt==='function'&&duelLotAt(x,z)&&typeof DuelMaps!=='undefined'){
   const s=DuelMaps.underfoot?.(x,y,z);if(s)return s
  }
  return typeof groundSurface==='function'?groundSurface({x,y,z}):'dirt'
 }
 // ---------- movement class from speed and stance
 function gait(speed,low,prone){
  if(prone>.5)return 'prone'
  if(low>.5)return 'crouch'
  return speed>5.6?'sprint':speed>3.9?'run':'walk'
 }
 // Loud close by, falling steadily the whole way out so distance can be judged,
 // and only fading to nothing over the last stretch.
 const carry=(d,range)=>1/(1+d*.042)*clamp((range-d)/(range*.35))
 function step(pos,how,surface,friend,s){
  if(!ready())return
  // A fox's feet do not carry like a man's, and a friend's matter less.
  const foot=s?.profile?clamp(s.profile.stats.foot/.75,.2,1.5):1
  const d=pos.distanceTo(camera.position),range=RANGE[how]*min(1,foot)*(friend?.6:1)
  if(!(d<range))return
  listen()
  const occl=between(camera.position,new V(pos.x,pos.y+.4,pos.z))
  const g=STEP*LEVEL[how]*carry(d,range)*(friend?.4:1)*foot
  if(g<.004)return
  const v=place(new V(pos.x,pos.y+.1,pos.z),g,occl,d);if(!v)return
  const h=LEVEL[how],gap=how==='sprint'?.05:how==='run'?.065:how==='walk'?.09:.12
  ;(SURFACE[surface]||SURFACE.dirt)(v,h,gap);if(foot>=.6)BOOT(v,h,gap)
  if((how==='sprint'||how==='run')&&s){s.gearStep=(s.gearStep||0)+1;if(s.gearStep%2===0&&d<RANGE.gear)GEAR(v,h)}
 }
 // Your own steps: the same sounds, centred and softer, as in Siege.
 function own(p,speed,low,prone,surface){
  if(!ready())return
  const how=gait(speed,low,prone),h=LEVEL[how],gap=how==='sprint'?.05:how==='run'?.065:how==='walk'?.09:.12
  const v=flat(OWN*h);(SURFACE[surface]||SURFACE.dirt)(v,h,gap)
 }
 function land(pos,force,surface,friend){
  if(!ready())return
  const d=pos.distanceTo(camera.position);if(d>RANGE.land)return
  listen()
  const g=1.7*clamp(force,.3,1.3)*carry(d,RANGE.land)*(friend?.4:1)
  const v=place(pos,g,between(camera.position,new V(pos.x,pos.y+.4,pos.z)),d);if(!v)return
  ring(v,0,82,38,.5,.22);hiss(v,0,260,.45,.16);(SURFACE[surface]||SURFACE.dirt)(v,1.3,.03);BOOT(v,1.2,.03);GEAR(v,1)
 }
 function reload(pos,stage,friend){
  if(!ready())return
  const d=pos.distanceTo(camera.position);if(d>RANGE.reload)return
  listen()
  const g=.8*Math.pow(1-d/RANGE.reload,1.2)*(friend?.5:1),v=place(new V(pos.x,pos.y+1.2,pos.z),g,between(camera.position,new V(pos.x,pos.y+1.2,pos.z)));if(!v)return
  if(stage==='out'){hiss(v,0,2600,.3,.03,3);ring(v,.005,1800,1600,.08,.05,'square');hiss(v,.06,700,.18,.08)}
  else if(stage==='in'){hiss(v,0,900,.32,.05,2);ring(v,.004,1250,1100,.12,.05,'square');hiss(v,.012,3300,.2,.03,4)}
  else{hiss(v,0,1900,.3,.04,3);ring(v,.03,950,800,.1,.06,'square');hiss(v,.07,2600,.28,.03,4)}
 }
 function swap(pos,friend){
  if(!ready())return
  const d=pos.distanceTo(camera.position);if(d>RANGE.swap)return
  listen()
  const v=place(new V(pos.x,pos.y+1.1,pos.z),.35*(1-d/RANGE.swap)*(friend?.6:1),between(camera.position,new V(pos.x,pos.y+1.1,pos.z)));if(!v)return
  hiss(v,0,1100,.2,.12,.8);hiss(v,.08,3800,.12,.04,4);ring(v,.09,1500,1350,.05,.05,'square')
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
 const api={track,own,step,land,reload,swap,loud,listen,surfaceAt,gait,between,RANGE,carry,get voices(){return voices},get ducked(){return audio?audio.currentTime<duckUntil:false}}
 return api
})()
