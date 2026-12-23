// 2.27 SoundBank: the recorded sounds. Each bank is one compressed file with
// many short sounds in it and an index of where they start, so a sound is
// played by naming it. Built by tools/audio/sound (real, public domain recordings).
const SoundBank=(()=>{
 const index={},banks=[],last={}
 let begun=false
 function load(){
  if(begun||!audio)return
  begun=true
  for(const k of ['steps','kit','guns','fx','impacts'])read(k)
 }
 // The two maps' own sounds are only unpacked for somebody who plays them.
 const loadMaps=()=>{if(!banks.includes('maps'))read('maps')}
 const asked={}
 function read(k){
   const list=DATA['snd_'+k+'_index'],body=DATA['snd_'+k];if(!list||!body||asked[k])return
   asked[k]=true
   audio.decodeAudioData(Uint8Array.from(atob(body),c=>c.charCodeAt(0)).buffer).then(buffer=>{
    banks.push(k);for(const [name,cuts] of Object.entries(list))index[name]={buffer,cuts}
   }).catch(e=>console.warn('Sound bank '+k,e))
 }
 const has=name=>!!index[name]
 // Never the same take twice running.
 function pick(name){
  const n=index[name].cuts.length;let i=Math.floor(Math.random()*n)
  if(n>1&&i===last[name])i=(i+1)%n
  return last[name]=i
 }
 // Plays one take into `out`. `loop` keeps it going until the source is stopped.
 function play(name,out,{gain=1,rate=1,at=0,take,loop=false,fade=0}={}){
  const e=index[name];if(!e||!audio)return null
  const [from,len]=e.cuts[(take??pick(name))%e.cuts.length],s=audio.createBufferSource(),g=audio.createGain(),t=max(at,audio.currentTime)
  s.buffer=e.buffer;s.playbackRate.value=rate;s.connect(g).connect(out)
  if(fade){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+fade)}else g.gain.value=gain
  if(loop){s.loop=true;s.loopStart=from+.02;s.loopEnd=from+len-.02;s.start(t,from+.02)}else s.start(t,from,len)
  s.onended=()=>{try{g.disconnect()}catch(e){}}
  s.level=g.gain;s.life=len/rate;return s
 }
 return {load,loadMaps,has,play,pick,index,banks}
})()
