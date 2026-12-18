const StoryLobby=(()=>{
 const root=$('storyRoom'),form=$('srForm'),list=$('srList'),name=$('srName'),voice=$('srVoice'),join=$('srCode')
 let room=null,host=false
 const message=m=>setText('srMessage',m)
 const saved=()=>typeof Campaign!=='undefined'&&Campaign.saved(Theatre.selected()?.id||'bamboo')
 function dispose(){room?.close();room=null;root.hidden=true}
 function back(){dispose();Theatre.mission()}
 function failed(s){
  if(typeof Campaign!=='undefined'&&Campaign.active){Campaign.disconnected(s);return}
  form.hidden=false;list.hidden=true;$('srConnect').disabled=false;message(s)
 }
 function roster(r){
  if(r.playing){if(typeof Campaign!=='undefined')Campaign.roster(r);return}
  form.hidden=true;list.hidden=false
  setText('srTitle','Squad roster')
  setText('srInvite',r.id)
  setText('srScale',r.list().length+' / 10   •   '+r.tier.count.toFixed(1)+'× OPPOSITION')
  const people=$('srPeople');people.replaceChildren()
  for(const p of r.list()){
   const row=document.createElement('div')
   if(p.ready)row.className='isReady'
   for(const v of [p.sign,p.nick+(p.id===r.local?' (you)':''),DATA.squad.voices[p.voice],p.ready?'Ready':'Waiting']){
    const e=document.createElement('span');e.textContent=v;row.append(e)
   }
   people.append(row)
  }
  const local=r.list().find(p=>p.id===r.local)
  setText('srReady',local?.ready?'Stand down':'Ready')
  $('srGo').hidden=!r.host;$('srGo').disabled=!r.ready()
  message(r.list().length===1?'Share your room code with a teammate.':r.ready()?'The squad is ready.':'All players must be ready to deploy.')
 }
 function begin(mode,r=null){
  if(typeof Campaign==='undefined'){Theatre.mission();return}
  root.hidden=true
  // A joining player gets the host's mission, whichever one they had picked.
  const mission=r&&DATA.missions.find(m=>m.id===r.mission&&!m.locked)||Theatre.selected()
  Campaign.start({mission,difficulty:r?r.level:Theatre.difficulty(),room:r,mode})
 }
 function start(choice){
  dispose()
  if(!['create','join'].includes(choice)){begin(choice);return}
  root.hidden=false;host=choice==='create';form.hidden=false;list.hidden=true
  $('srCodeField').hidden=join.disabled=host;join.required=!host;join.value=''
  try{name.value=localStorage.getItem('canopy.recentProfile.v1')||'Scout';voice.value=localStorage.getItem('canopy.squad.voice')||'0'}catch{name.value='Scout'}
  setText('srTitle',host?'Form a squad':'Join a squad')
  setText('srKicker','MISSION '+Theatre.selected().number+'   /   '+Theatre.selected().title)
  setText('srConnect',host?'Create room':'Join room');$('srConnect').disabled=false
  message('Up to ten players. Online rooms use the Canopy connection service.')
  ;(host?name:join).focus()
 }
 for(const [i,n] of DATA.squad.voices.entries())voice.add(new Option(n,String(i)))
 form.onsubmit=e=>{
  e.preventDefault();room?.close()
  try{localStorage.setItem('canopy.squad.voice',voice.value)}catch{}
  $('srConnect').disabled=true;message(host?'Opening room…':'Contacting host…')
  room=MissionRoom.create({host,room:join.value.trim().toUpperCase(),difficulty:Theatre.difficulty(),mission:Theatre.selected()?.id,nick:name.value,voice:Number(voice.value),notify:roster,error:failed,boot:r=>begin('squad',r),receive:(m,who)=>{if(typeof Campaign!=='undefined')Campaign.receive(m,who)}})
 }
 $('srReady').onclick=()=>room?.toggle()
 $('srGo').onclick=()=>room?.launch()
 $('srBack').onclick=back
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden){e.stopImmediatePropagation();back()}},true)
 return {start,saved,back,dispose,roster}
})()
