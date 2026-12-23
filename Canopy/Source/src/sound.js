let audio,muffle,master,noiseBuf,riverNoise,muted=false,chirpTimer,ambBus=null,menuOn=false,bedOn=false,pvpPhase=.2
function volume(){
if(master)master.gain.setTargetAtTime(muted?0:.68,audio.currentTime,.025)
$('speaker').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
}
function toggleSound(){muted=!muted;volume()}
function voice(src,level,dur,delay,pan,filter){
let t=audio.currentTime+delay,gain=audio.createGain(),p=audio.createStereoPanner()
p.pan.value=clamp(pan,-1,1)
src.connect(filter||gain);if(filter)filter.connect(gain)
gain.connect(p).connect(master)
gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level,t+min(.018,dur*.12));gain.gain.exponentialRampToValueAtTime(.0001,t+dur)
src.start(t);src.stop(t+dur+.015)
}
function tone(f,end,vol,dur,delay=0,pan=0,kind='sine'){
if(!audio)return
let o=audio.createOscillator();o.type=kind;o.frequency.setValueAtTime(f,audio.currentTime+delay)
o.frequency.exponentialRampToValueAtTime(end,audio.currentTime+delay+dur*.73);voice(o,vol,dur,delay,pan)}
function noise(freq,level,dur,delay=0,pan=0,loop=false,q=.65){
if(!audio)return
let s=audio.createBufferSource(),f=audio.createBiquadFilter()
s.buffer=noiseBuf;s.loop=true;s.playbackRate.value=.85+Math.random()*.3
f.type='bandpass';f.Q.value=q;f.frequency.value=freq
if(loop){let g=audio.createGain();g.gain.value=level;s.connect(f).connect(g).connect(ambBus||master);s.start();return g}
voice(s,level,dur,delay,pan,f)}
function jungle(){
if(!audio||audio.state==='closed')return
if(menuOn||bedOn){chirpTimer=setTimeout(jungle,1500);return}
let pan=Math.random()*1.9-.95,pitch=rand(1480,3350),n=rand(2,5),v=rand(.009,.028)
for(let i=0;i<n;i++){
let t=.17*i,p=pitch*(1+sin(i*2.3)*.146)
tone(p,p*1.46,v,.122,t,pan);tone(p*1.39,p*.8,v*.81,.148,t+.065,pan);tone(p*2,p*2.3,v*.18,.12,t,pan)}
if(rnd()<.32)for(let i=0;i<3;i++)tone(590-i*38,310,.047,.48,1+.32*i,-pan)
chirpTimer=setTimeout(jungle,rand(1150,3900))}
function startAudio(){
if(audio){audio.resume();return}
audio=new AudioContext()
master=audio.createGain()
const limiter=audio.createDynamicsCompressor()
limiter.threshold.value=-12;limiter.knee.value=6;limiter.ratio.value=5
limiter.attack.value=.003;limiter.release.value=.18
muffle=audio.createBiquadFilter();muffle.type='lowpass';muffle.frequency.value=19000;muffle.Q.value=.001
master.connect(muffle).connect(limiter).connect(audio.destination);volume()
SoundBank.load();ambBus=audio.createGain();ambBus.connect(master);menuMusic();mapAmbience();setInterval(MapSound.step,120)
noiseBuf=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate)
let v=noiseBuf.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1
noise(430,.105,0,0,0,true);noise(8100,.021,0,0,0,true,2)
riverNoise=noise(2240,.116,0,0,0,true,.49)
if(DATA.birds)audio.decodeAudioData(Uint8Array.from(atob(DATA.birds),c=>c.charCodeAt(0)).buffer).then(buffer=>{
let song=audio.createBufferSource(),g=audio.createGain()
song.buffer=buffer;song.loop=true;g.gain.value=.31;song.connect(g).connect(ambBus);song.start()
}).catch(()=>{})
jungle()
setInterval(()=>{if(audio.state!='running'||menuOn||bedOn)return
let pan=rand(-1,1)
for(let j=0;j<5;j++)tone(4930,4720,.007,.05,j*.068,pan)},1150)}
// 2.24.5: original dark tactical music on the start menus (mode select, the
// title menu, the lobby and the PvP room) in place of the jungle ambience.
// It fades in over about two seconds and out when a round starts; the jungle
// comes back as it goes. The sound toggle mutes it with everything else.
const MENU_LOOP=45.714285714
function menuScene(){
 const vis=id=>{const e=document.getElementById(id);return !!e&&!e.hidden}
 if(state==='play'||vis('load'))return false
 return vis('theatre')||vis('lobby')||vis('pvpRoom')||vis('menu')&&!!document.getElementById('reset')?.hidden
}
function menuMusic(){
 if(!DATA.menu)return
 const g=audio.createGain();g.gain.value=0;g.connect(master)
 let song=null,want=false
 audio.decodeAudioData(Uint8Array.from(atob(DATA.menu),c=>c.charCodeAt(0)).buffer).then(buffer=>{
  song=audio.createBufferSource();song.buffer=buffer;song.loop=true;song.loopStart=0;song.loopEnd=Math.min(MENU_LOOP,buffer.duration);song.connect(g);song.start()
 }).catch(()=>{})
 setInterval(()=>{
  if(!audio||audio.state==='closed')return
  const now=menuScene();if(now===want&&song)return
  want=now;menuOn=now&&!!song
  const t=audio.currentTime
  g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(menuOn?.62:0,t,menuOn?.7:.35)
  ambBus.gain.cancelScheduledValues(t);ambBus.gain.setTargetAtTime(menuOn||bedOn?0:1,t,menuOn?.4:1.2)
 },250)
}
// 2.24.7: each PvP map has a sound bed of its own in place of the jungle:
// the Yard's harbour hum, creaking
// steel and a ship's horn; insects, dripping water and wind in the Ruins;
// a deep echoing concrete channel at Sluice. After dusk the bed drops and
// crickets come in. Village keeps the jungle. All fade; the toggle mutes all.
const AMB_LOOP=32
function mapAmbience(){
 const gains={}
 for(const k of ['yard','ruins','sluice','night']){
  if(!DATA['amb_'+k])continue
  const g=audio.createGain();g.gain.value=0;g.connect(master);gains[k]=g
  audio.decodeAudioData(Uint8Array.from(atob(DATA['amb_'+k]),c=>c.charCodeAt(0)).buffer).then(buf=>{const s=audio.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=0;s.loopEnd=Math.min(AMB_LOOP,buf.duration);s.connect(g);s.start()}).catch(()=>{})
 }
 let was=''
 setInterval(()=>{
  if(!audio||audio.state==='closed')return
  const map=typeof basin!=='undefined'&&basin?.pvp&&state==='play'&&!menuOn&&typeof Arena!=='undefined'?Arena.room?.map:null
  // The Meridian and Drydock have theirs from MapSound.
  const own=!!map&&!!MapSound.MAPS[map],bed=map&&(gains[map]||own)?map:null,dark=!!bed&&pvpPhase>.505&&pvpPhase<.985
  const key=bed+':'+dark;if(key===was)return;was=key;bedOn=!!bed
  const t=audio.currentTime
  for(const k in gains){const g=gains[k];g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(k===bed?(dark?.36:.6):k==='night'&&dark?.6:0,t,bed?1.1:.5)}
  if(!menuOn){ambBus.gain.cancelScheduledValues(t);ambBus.gain.setTargetAtTime(bedOn?0:1,t,bedOn?.6:1.2)}
 },300)
}
function fxShot(bot,pan=0,vol=1,kind){
if(!audio)return
const inside=fieldHearing.inside
if(!bot){GunSound.play({gun:kind??propIndex,pan,level:.62*gunLoud[kind??propIndex]*vol,inside});return}
// Callers give a volume that already falls with distance: read the distance back
// from it, and let the shared mix do the fading.
const far=vol<1?(1/max(.05,vol)-1)/.09:0
GunSound.play({gun:kind??7,pan,level:.34*max(1,vol),dist:far,inside,works:false})}
function clack(){if(SoundBank.has('magIn')){const g=audio.createGain();g.connect(master);SoundBank.play('magIn',g,{gain:.55});SoundBank.play('bolt',g,{gain:.4,at:audio.currentTime+.12});return}
noise(2250,.29,.093);tone(390,178,.13,.087,0,0,'triangle');noise(1860,.27,.095,.125)}
// A landing or a single heavy step: the recorded one for whatever is underfoot.
function foot(wet){if(SoundBank.has('dirt')&&player){const p=player.root.position;Hearing.ownLand(wet?'water':Hearing.surfaceAt(p.x,p.y,p.z));return}
noise(wet?1550:470,.22,.19);noise(wet?3620:2800,wet?.2:.067,.23,.018);tone(rand(82,115),42,.13,.14);if(!wet)noise(rand(3210,4810),.062,.17,.075,rand(-.31,.31))}


function stepSound(p){
if(Hearing.hushed())return
if(SoundBank.has('dirt')){Hearing.ownLand(p.y<.025?'water':Hearing.surfaceAt(p.x,p.y,p.z),.6);return}
if(deckHeight(p.x,p.z)===undefined){foot(p.y<.025);return}
let stone=camps.some(c=>c.kind==='cells'&&abs(c.x-p.x)<3.9&&abs(c.z-p.z)<4.2)
let pressure=stance<.84?.53:1
let strideTone=.92+Math.random()*.16
noise((stone?938:466)*strideTone,.131*pressure,.108)
noise(3670*strideTone,.033*pressure,.126,.021,sin(walk)*.2)
tone(stone?172:123,56,.096,.141*pressure)
if(!stone){noise(225,.077*pressure,.19,.019);tone(rand(267,304),174,.148,.029)}
else noise(1718,.059*pressure,.136,.056)}

// Short, separate Foley cues, played by the animation's contact/release events.
function contactAudio(){
let pitch=.94+Math.random()*.12
noise(2910*pitch,.21,.059,0,.04)
tone(175*pitch,54,.31,.18,.004)
noise(313*pitch,.48,.22,.005,.08,false,.82)
noise(912*pitch,.33,.095,.021,.06,false,1.23)
noise(1380*pitch,.144,.119,.066,-.1)
tone(438*pitch,119,.061,.091,.043,.05,'triangle')}
function pullAudio(){
noise(680,.17,.202,0,.11,false,1.6)
noise(1654,.105,.117,.035,.15)
tone(167,314,.049,.108,.036,.19,'triangle')
noise(416,.27,.124,.078,.21)
noise(2810,.15,.074,.107,.26)
noise(832,.12,.165,.147,.32)}

function roomSound(point,kind){
 if(!audio||muted)return
 let v=point.clone().sub(camera.position),d=v.length()
 if(d>17)return
 let p=clamp((v.x*cos(yaw)-v.z*sin(yaw))/max(1,d),-1,1)
 let level=.27/(1+d*.46)
 if(kind==='slide'){
  noise(569,level,.54,0,p,false,1.8);noise(1742,level*.33,.33,.11,p)
  tone(212,127,level*.38,.44,.01,p,'triangle')
 }else if(kind==='stop'){
  noise(1051,level,.076,0,p);tone(173,72,level,.119,.015,p)
 }else if(kind==='page'){
  noise(2450,level*.44,.23,0,p);noise(3810,level*.25,.21,.12,p)
 }else{
  noise(868,level*.53,.26,0,p);tone(118,63,level*.67,.199,.085,p)
 }
}

// Two damped reflection paths crossfade continuously at doorways. Both feed
// the original low-pass and limiter, including underwater and blast filtering.
const fieldHearing=(()=>{
 const paths=[]
 let inside=false,breathAt=0,lastHurt=-1,previousVault=false,lastImpact=-1
 function addPath(times,feedback,cutoff){
  const send=audio.createGain(),filter=audio.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=cutoff
  send.gain.value=0;master.connect(filter).connect(send)
  times.forEach((delay,i)=>{
   const time=audio.createDelay(.5),echo=audio.createGain(),side=audio.createStereoPanner()
   time.delayTime.value=delay;echo.gain.value=feedback
   side.pan.value=i?.63:-.63
   send.connect(time).connect(side).connect(muffle)
   const damp=audio.createBiquadFilter()
   damp.frequency.value=cutoff*.64;damp.type='lowpass'
   time.connect(damp).connect(echo).connect(time)
  })
  return send.gain
 }
 function prepare(){
  if(!audio||paths.length)return
  paths.push(addPath([.073,.162],.255,2350),addPath([.021,.038],.51,4650))
 }
 function exhale(gain,grunt=false){
  if(inaudible())return
  noise(915,.071*gain,.214,0,.024,false,.58)
  noise(603,.055*gain,.31,.07,-.032,false,.83)
  if(grunt){
   tone(122,67,.084*gain,.195,0,0,'triangle')
   tone(244,134,.027*gain,.15,.016)
  }else noise(1470,.042*gain,.37,.42,.032,false,.64)
 }
 function inaudible(){return !audio||muted||audio.state!=='running'}
 function update(dt,room,strain){
  if(!audio)return
  const first=!paths.length
  prepare()
  if(first||inside!==room){
   inside=room
   paths[0].setTargetAtTime(room?.016:.08,audio.currentTime,.135)
   paths[1].setTargetAtTime(room?.147:.008,audio.currentTime,.104)
  }
  if(state!=='play'||!player||player.hp<=0||stride.deep){previousVault=false;return}
  const effort=clamp(max(strain,runWeight*.74,1-player.hp/52))
  const t=audio.currentTime
  if(lastDamage!==lastHurt&&lastDamage>=0&&elapsed-lastDamage<.1){
   exhale(1.2,true);breathAt=t+.43
  }else if(traversal&&!previousVault){exhale(.82,true);breathAt=t+.56}
  else if(effort>.18&&t>breathAt){
   exhale(effort);breathAt=t+1.52-.66*effort
  }
  lastHurt=lastDamage;previousVault=!!traversal
 }
 function flyby(a,b){
  if(inaudible()||!a||!b)return
  const v=b.clone().sub(a),p=camera.position
  const f=clamp(p.clone().sub(a).dot(v)/max(.01,v.lengthSq()))
  const d=a.clone().addScaledVector(v,f).sub(p),length=d.length()
  if(length>4.4||f<.06||length<.12)return
  // The crack of the round going past, then its whizz, from where it passed you.
  const at=p.clone().add(d),near=1-length/4.4
  ImpactFX.sound('crack',at,.5+1.1*near,9);if(Math.random()<.4+.6*near)ImpactFX.sound('whiz',at,.3+.75*near,9)
 }
 function impact(p){
  if(inaudible()||!p||audio.currentTime-lastImpact<.082)return
  const d=p.clone().sub(camera.position),length=d.length()
  if(length>17)return
  lastImpact=audio.currentTime
  const pan=clamp((d.x*cos(yaw)-d.z*sin(yaw))/max(1,length),-1,1),v=.083/(1+length*.23)
  noise(2050,v,.096,.028,pan)
  if(length>1.6&&Math.random()<.3)tone(2030,735,v*.54,.147,.038,pan)
 }
 return {update,flyby,impact,paths,get inside(){return inside}}
})()
