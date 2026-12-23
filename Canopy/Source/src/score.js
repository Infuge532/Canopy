// The four cues share a recurring theme and tonal centre. Only the requested
// cue and the aircraft loop need to be decoded at mission start.
const StoryScore=(()=>{
 const key='canopy.story.music',ready=new Map()
 let level=.7,deck=null,episode=0,expected='',ending=false,clock=0,combat=0,shots=0
 let music=null,engine=null,monitor=0,context=null,duck=false
 const volume=()=>{
  if(music)music.gain.setTargetAtTime(level*(duck?.143:.365),audio.currentTime,duck?.096:.43)
 }
 function preferences(){
  try{
   const v=localStorage.getItem(key)
   if(v!==null&&Number.isFinite(+v))level=clamp(+v)
  }catch{}
  const row=document.createElement('label')
  row.className='optLine optRange'
  row.innerHTML='<span>Story music</span><input id="musicVolume" type="range" min="0" max="100" step="1"><output for="musicVolume"></output>'
  $('effects').closest('label').after(row)
  const input=$('musicVolume'),label=row.querySelector('output')
  label.value=(input.value=Math.round(100*level))+'%'
  input.addEventListener('input',()=>{
   level=input.valueAsNumber/100;label.value=input.value+'%';volume()
   try{localStorage.setItem(key,String(level))}catch{}
  })
 }
 function decode(name){
  if(!ready.has(name)){
   const raw=DATA.score?.[name]
   if(!raw)return Promise.resolve(null)
   const data=Uint8Array.from(atob(raw),c=>c.charCodeAt(0))
   ready.set(name,audio.decodeAudioData(data.buffer).catch(()=>null))
  }
  return ready.get(name)
 }
 function stop(track,seconds){
  if(!track)return
  const t=audio.currentTime
  track.gain.gain.cancelScheduledValues(t)
  track.gain.gain.setTargetAtTime(0,t,seconds*.21)
  track.source.stop(t+seconds+.08)
 }
 function play(name,buffer,bus,offset=0){
  const source=audio.createBufferSource(),gain=audio.createGain()
  source.buffer=buffer;source.loop=true;gain.gain.value=0
  source.connect(gain).connect(bus)
  source.onended=()=>{source.disconnect();gain.disconnect()}
  source.start(audio.currentTime,Math.max(0,offset)%buffer.duration)
  return {source,gain,name}
 }
 function setup(){
  if(!audio||!master||music)return
  if(context!==audio){context=audio;ready.clear()}
  const gen=episode
  music=audio.createGain();music.connect(master)
  music.gain.value=0;volume()
  // The game does not tick while a pause dialog or the results screen owns
  // input. Keep scheduled fades short, and leave no voices playing on exit.
  monitor=setInterval(()=>{
   if(!Campaign.active||Campaign.current.done){clear();return}
   if(!music)return
   const idle=state!=='play'||document.hidden
   if(idle){
    music.gain.setTargetAtTime(0,audio.currentTime,.074)
    if(engine)engine.gain.gain.setTargetAtTime(0,audio.currentTime,.089)
    clock=0
   }
  },175)
  decode('propeller').then(buf=>{
   if(gen!==episode||!buf||!music)return
   engine=play('propeller',buf,master)
  })
 }
 function crossfade(name,offset=0,restart=false){
  if(!music||name===expected&&!restart)return
  expected=name
  const gen=episode
  decode(name).then(buf=>{
   if(!buf||gen!==episode||name!==expected||!music)return
   const previous=deck
   const fade=name==='combat'?1.22:name==='hope'?3.16:2.31
   deck=play(name,buf,music,offset)
   deck.gain.gain.setTargetAtTime(1,audio.currentTime,fade*.235)
   stop(previous,fade)
  })
 }
 function select(s,dt){
  const t=s.flightTime||0
  if(s.cinema==='ending')return 'hope'
  if(s.cinema==='opening')return t<16||t>78&&t<107?'tension':'quiet'
  if(s.cinema==='ambush')return t<3.2?'tension':'combat'
  if(s.step?.id==='ambush')return Ambush.living().length?'combat':'hope'
  if(Front().active&&s.cinema)return s.cinema==='ridge-dawn'||s.cinema==='mango-night'?'hope':'tension'
  if(s.cinema==='rescue')return s.rescueTime<14.48?'tension':'hope'
  if(!Front().active&&s.step?.chapter===7||s.step?.id==='rescue'||s.engineWash>.02)return 'hope'
  let close=false,fight=false
  if(typeof StoryEncounter!=='undefined')for(const a of StoryEncounter.living()){
   if(!a.root.visible)continue
   const d=dist(a,player)
   if(d<29)close=true
   if(d<26&&(a.target||a.flare>0||a.reaction>.03))fight=true
  }
  combat=Math.max(0,combat-dt)
  if(fight||close&&s.stats.shots>shots)combat=5.32
  shots=s.stats.shots
  if(combat>0)return 'combat'
  if(s.step?.music)return s.step.music
  if(close||['river','radio','trench','gate','prison'].includes(s.step?.id))return 'tension'
  return 'quiet'
 }
 function aircraft(s){
  if(!engine)return
  const t=s.flightTime||0
  const intro=s.cinema==='opening',final=s.cinema==='ending'
  let power=s.engineWash||0,gain=power*.83
  if(intro){
   power=1-smooth((t-97)/11)
   gain=(.09+.405*smooth(t/12))*(1-.5*smooth((t-15)/2)+.46*smooth((t-89)/3))*(1-smooth((t-97)/12))
  }else if(final){
   power=.27+.73*smooth((t-12)/11)
   gain=(.18+.226*power)*(1-.43*smooth((t-33)/3))*(1-smooth((t-44)/6))
  }
  engine.source.playbackRate.setTargetAtTime(.62+.39*power,audio.currentTime,.48)
  engine.gain.gain.setTargetAtTime((duck?.51:.94)*gain,audio.currentTime,.213)
 }
 function tick(s,dt){
  if(!audio||!DATA.score||s.done)return
  setup()
  if(!music)return
  clock-=dt
  const end=s.cinema==='ending'
  if(clock>0&&end===ending)return
  const next=select(s,.12)
  const restart=end&&!ending
  ending=end;clock=.12
  duck=!!s.caption
  volume();aircraft(s)
  crossfade(next,restart?s.flightTime||0:0,restart)
  if(end&&s.flightTime>46)music.gain.setTargetAtTime(0,audio.currentTime,1.13)
 }
 function clear(){
  episode++
  clearInterval(monitor);monitor=0
  if(music){
   const old=music
   stop(deck,.65);stop(engine,.57)
   setTimeout(()=>old.disconnect(),900)
  }
  duck=ending=false
  deck=music=engine=null
  expected='';clock=combat=shots=0
 }
 preferences()
 Campaign.register({tick,clear,exit(){clear();ready.clear()}})
 return {get cue(){return deck?.name||''},get motor(){return engine?.gain.gain.value||0},get volume(){return level},get decoded(){return ready.size}}
})()
