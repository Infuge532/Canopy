// Mission time drives every transition, including late joins and pause/resume.
const Lines=(()=>{
 const clips=new WeakMap(),listeners=new Set()
 const card=document.createElement('div')
 card.id='pacificCard';card.hidden=true
 card.innerHTML='<div><strong>Pacific Theater</strong><span>Japanese-occupied territory</span><small>0615 hours</small></div>'
 document.body.append(card)
 const fade=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 function hide(){card.hidden=true}
 function title(s,t,words=['Pacific Theater','Japanese-occupied territory','0615 hours']){
  if(!Number.isFinite(t)||t<0||t>=10)return hide()
  card.hidden=false
  for(const [i,w] of words.entries())if(card.firstElementChild.children[i].textContent!==w)card.firstElementChild.children[i].textContent=w
  const style=card.style
  style.backgroundColor='rgba(0,0,0,'+(1-fade((t-5)/4))+')'
  for(let i=0;i<3;i++){
   const line=card.firstElementChild.children[i]
   line.style.opacity=fade((t-.3-i*1.3)/1.45)*(1-fade((t-5.8)/3.6))
  }
 }
 function roster(s){
  if(s.members?.length)return s.members.slice().sort((a,b)=>a.id-b.id)
  let voice=0
  try{voice=Number(localStorage.getItem('canopy.squad.voice'))||0}catch{}
  return [{sign:s.call||'Able',voice,id:0}]
 }
 function cues(s,key){
  const data=s.mission.dialogue,team=roster(s),n=team.length,mode=n===1?'solo':n===2?'pair':'group'
  // Disconnected slots do not leave orders addressed to an absent player.
  const address=str=>str.replace(/\b(Able|Baker|Charlie)(?=,)/g,sign=>team[['Able','Baker','Charlie'].indexOf(sign)]?.sign||sign)
  const rows=typeof key==='object'?[key]:data[key]||Object.values(data).flat().filter(r=>r.id===key)
  let next=0,result=[]
  for(const r of rows){
   if(!r||r.squadSize&&!r.squadSize.includes(mode))continue
   let spoken=r[mode]??r.text
   if(!spoken)continue
   spoken=address(spoken)
   const text=address(r[mode]??r.subtitle??spoken)
   const who=r.chorus?team:Number.isInteger(r.playerTurn)?[team[r.playerTurn%n]]:[]
   const speaker=r.chorus&&n>1?'Squad':who[0]?.sign||r.speaker
   const start=Number.isFinite(r.at)&&data[key]?r.at:next
   let duration=Math.min(14,Math.max(2,.55+text.split(/\s+/).length*.41))
   const cast=who.map((p,i)=>({sign:p.sign,voice:p.voice,id:p.id,delay:(r.staggerMs||0)*i*.001}))
   if(typeof VoiceDesk!=="undefined")duration=Math.max(1.5,VoiceDesk.duration(r.id,mode,cast,n)+.15||duration,DATA.speech?.lines?.[r.id]?0:duration)
   result.push({id:r.id,speaker,text,spoken,cast,mode,start,end:start+duration,
    channel:r.channel,emotion:r.emotion,audio:r.audio,viseme:r.viseme,language:r.language||'en',voice:r.voice})
   next=start+duration+.4
  }
  for(let i=1;i<result.length;i++)result[i-1].end=Math.min(result[i-1].end,result[i].start-.07)
  return result
 }
 // Audio and facial animation subscribers receive cue-local seconds, including seeks.
 function emit(s,cue,t){for(const listener of listeners)listener(s,cue,cue?t-cue.start:0)}
 function stop(s){
  if(!s)return
  const clip=clips.get(s)
  clips.delete(s);s.caption=null;s.captionTime=0
  if(clip?.active)emit(s,null,0)
 }
 function seek(s,seconds){
  const clip=clips.get(s)
  if(!clip||!Number.isFinite(seconds))return
  if(clip.members!==s.members){
   clip.members=s.members;clip.rows=cues(s,clip.key)
  }
  clip.time=Math.max(0,seconds)
  const cue=clip.rows.find(c=>c.start<=clip.time&&c.end>clip.time)||null
  if(cue!==clip.active){
   clip.active=cue
   s.caption=cue?{speaker:cue.speaker,text:cue.text}:null
   if(!cue)emit(s,null,0)
  }
  if(cue)emit(s,cue,clip.time)
 }
 function frame(s,dt){
  const clip=clips.get(s)
  if(clip)seek(s,clip.time+dt)
 }
 function play(s,key){
  stop(s)
  const rows=cues(s,key)
  if(!rows.length)return
  clips.set(s,{key,rows,members:s.members,active:null,time:0});seek(s,0)
 }
 function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
 function busy(s){const c=clips.get(s);return !!c&&c.time<(c.rows.at(-1)?.end||0)+.75}
 return {play,frame,seek,stop,hide,title,subscribe,busy,cues,current:s=>clips.get(s)}
})()
