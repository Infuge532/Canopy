// Dialogue is packed in the desktop release. Playback and the viseme track
// share the same offset, rate correction and stagger for each individual voice.
const VoiceDesk=(()=>{
 const db=DATA.speech,cache=new Map(),live=new Map(),errors=[]
 let gain,room,volume=.91,cursor=null,since=0,running=0
 const label=document.createElement('label'),slider=document.createElement('input')
 label.className='optLine';label.textContent='Dialogue volume'
 slider.type='range';slider.min='0';slider.max='1';slider.step='.01';slider.id='dialogueVolume'
 try{const v=localStorage.getItem('canopy.dialogueVol');if(v!=null)volume=clamp(Number(v))}catch{}
 slider.value=String(volume);label.append(slider);$('storySubtitles').closest('label').after(label)
 slider.oninput=()=>{
  volume=Number(slider.value)
  if(gain)gain.gain.setTargetAtTime(volume,audio.currentTime,.016)
  try{localStorage.setItem('canopy.dialogueVol',slider.value)}catch{}
 }
 function takes(cue,s){
  const line=db?.lines?.[cue.id]
  if(!line)return []
  const choices=line.takes[cue.mode]||line.takes.solo||[]
  const parts=cue.cast.length?cue.cast:[{voice:0,sign:cue.speaker,delay:0}]
  return parts.map(p=>{
   const key=line.parties?.[s.members.length]||choices[p.voice]||choices[0]
   const take=db.clips[key],delay=Math.min(p.delay||0,.45)
   if(!take)return null
   return {key,take,tag:p.sign,delay,rate:clamp(take.duration/Math.max(.25,cue.end-cue.start-delay-.018),1,1.35)}
  }).filter(Boolean)
 }
 function duration(id,mode,cast,n){
  if(!db?.lines?.[id])return 0
  const r=takes({id,mode,cast,start:0,end:100},{members:{length:n}})
  return r.reduce((t,v)=>Math.max(t,v.take.duration+v.delay),0)
 }
 function bus(){
  if(gain||!audio||!master)return
  gain=audio.createGain();gain.gain.value=volume;gain.connect(master)
  room=audio.createConvolver()
  const ir=audio.createBuffer(2,Math.ceil(.54*audio.sampleRate),audio.sampleRate)
  for(let i=0;i<2;i++){
   const channel=ir.getChannelData(i)
   for(let j=0;j<channel.length;j++)channel[j]=(2*Math.random()-1)*(1-j/channel.length)**3.4
  }
  room.buffer=ir;room.connect(gain)
 }
 function load(d){
  if(cache.has(d.key))return cache.get(d.key)
  const bytes=Uint8Array.from(atob(d.take.payload),c=>c.charCodeAt(0))
  const result=audio.decodeAudioData(bytes.buffer)
  cache.set(d.key,result)
  if(cache.size>25)cache.delete(cache.keys().next().value)
  return result
 }
 function nearest(tag){
  let best,d=Infinity
  const choose=a=>{
   if(!a?.root?.visible||!a.pacific)return
   const p=a.pacific.profile
   if(!(tag===p.name||tag.endsWith(' '+p.name)||tag==='Soldier'&&p.role==='guard'))return
   const r=a.root.position.distanceToSquared(camera.position)
   if(r<d){best=a;d=r}
  }
  for(const a of StoryCast.people.values())choose(a)
  if(tag==='Soldier')for(const a of actors)choose(a)
  return best
 }
 function stop(){
  for(const d of live.values()){
   if(d.a)d.a.pacific&&(d.a.pacific.phoneme=null)
   if(!d.src)continue
   const t=audio.currentTime
   d.out.gain.cancelScheduledValues(t);d.out.gain.setTargetAtTime(0,t,.006)
   try{d.src.stop(t+.035)}catch{}
  }
  live.clear();cursor=null
 }
 function begin(s,cue,d){
  const radio=/radio|intercom/i.test(cue.channel||'')
  d.radio=radio;d.a=nearest(d.tag)
  live.set(d.tag,d)
  if(!audio||!master)return
  bus()
  load(d).then(buffer=>{
   if(live.get(d.tag)!==d||cursor!==cue)return
   const src=audio.createBufferSource(),out=audio.createGain(),pan=audio.createStereoPanner()
   src.buffer=buffer;src.playbackRate.value=d.rate
   let head=src
   if(radio){
    for(const [type,hz] of [['highpass',285],['lowpass',3600],['peaking',1550]]){
     const f=audio.createBiquadFilter();f.type=type;f.frequency.value=hz;f.gain.value=3
     head.connect(f);head=f
    }
    const amp=audio.createWaveShaper()
    amp.curve=Float32Array.from({length:256},(_,i)=>.68*Math.tanh((i/127.5-1)*2.1))
    head.connect(amp);head=amp
   }
   head.connect(out).connect(pan).connect(gain)
   if(!radio){
    const send=audio.createGain()
    send.gain.value=s.cinema||s.step?.chapter===5?.18:s.step?.id==='trench'?.103:.042
    pan.connect(send).connect(room)
   }
   const t=audio.currentTime,elapsed=Math.max(0,since-d.delay)*d.rate
   if(elapsed>=buffer.duration)return
   d.src=src;d.pan=pan;d.out=out;d.at=t-since
   out.gain.value=.012;spatial(d,s)
   src.start(t+Math.max(0,d.delay-since),elapsed)
   running++
  }).catch(e=>{errors.push([d.key,String(e)]);console.warn('Voice playback',d.key,e)})
 }
 function spatial(d,s){
  let range=0,balance=0
  if(d.a?.root.visible&&!d.radio){
   const v=camera.worldToLocal(d.a.pacific.face.getWorldPosition(new V()))
   range=v.length();balance=clamp(v.x/Math.max(1,range),-.74,.74)
  }
  const amp=(d.radio?.82:1.12)/Math.max(1,Math.sqrt(live.size*.8))/(1+Math.max(0,range-2.5)*(s.cinema?.023:.068))
  d.out.gain.setTargetAtTime(amp,audio.currentTime,.027)
  d.pan.pan.setTargetAtTime(balance,audio.currentTime,.04)
 }
 function receive(s,cue,t){
  if(!cue){if(cursor)stop();return}
  if(cursor!==cue||t<since-.06||t>since+.46||[...live.values()].some(d=>d.src&&Math.abs(audio.currentTime-d.at-t)>.42)){
   stop();cursor=cue;since=t
   for(const d of takes(cue,s))begin(s,cue,d)
  }
  since=t
  for(const d of live.values()){
   if(d.src)spatial(d,s)
   if(!d.a)d.a=nearest(d.tag)
   if(!d.a?.pacific)continue
   const f=(t-d.delay)*db.fps*d.rate,i=Math.floor(f)
   const a=d.take.frames[i]||[0,0,0],b=d.take.frames[i+1]||a
   d.a.pacific.phoneme={open:mix(a[0],b[0],f-i),wide:mix(a[1],b[1],f-i),round:mix(a[2],b[2],f-i)}
  }
 }
 Lines.subscribe(receive)
 Campaign.register({clear:stop,exit:stop})
 return {stop,duration,takes,get count(){return running},get errors(){return errors},get live(){return live}}
})()
