// Story-only presentation. Game state and synchronization belong to Campaign.
const Briefing=(()=>{
 const field=$('briefField'),menu=$('briefMenu'),actions=$('bfActions'),body=document.body
 const captionKey='canopy.story.subtitles'
 const label=document.createElement('label'),toggle=document.createElement('input')
 label.className='optLine';label.textContent='Dialogue subtitles'
 toggle.type='checkbox';toggle.id='storySubtitles';toggle.setAttribute('role','switch')
 toggle.checked=true
 try{toggle.checked=localStorage.getItem(captionKey)!=='off'}catch{}
 toggle.onchange=()=>{try{localStorage.setItem(captionKey,toggle.checked?'on':'off')}catch{}}
 label.append(toggle);$('fullHud').closest('label').after(label)
 let chapter=0,lastSaved=false,until=0,paused=false
 let chapters=7
 const chapterCode=n=>'Chapter '+String(n).padStart(2,'0')+' / '+String(chapters).padStart(2,'0')
 const button=k=>actions.querySelector('[data-story="'+k+'"]')
 function text(id,v){
  const s=String(v??'')
  if($(id).textContent!==s)$(id).textContent=s
 }
 function optional(id,value){
  const node=$(id)
  if(node.hidden!==!value)node.hidden=!value
  if(value)text(id,value)
 }
 function stopField(){
  field.hidden=true
  body.classList.remove('chapterActive','chapterMovie','chapterSpeech')
 }
 function hide(){
  stopField()
  menu.hidden=true;paused=false
  chapter=0;lastSaved=false;until=0
 }
 function frame(v){
  if(!v)return hide()
  chapters=v.chapters||7
  if(!menu.hidden){menu.hidden=true;paused=false}
  field.hidden=false
  body.classList.add('chapterActive')
  body.classList.toggle('chapterMovie',!!v.cinema)
  const lines=toggle.checked&&v.caption?.text
  body.classList.toggle('chapterSpeech',!!lines)
  if(chapter!==v.chapter||!!v.saved!==lastSaved){
   if(chapter!==v.chapter&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('briefTask').animate([{opacity:.15,translate:'-10px 0'},{opacity:1,translate:'0 0'}],{duration:219,easing:'ease-out'})
   chapter=v.chapter;lastSaved=!!v.saved
   until=v.saved?performance.now()+2600:0
  }
  const dist=Number.isFinite(v.distance)&&v.distance>1?Math.ceil(v.distance)+' m':''
  text('bfChapter',chapterCode(v.chapter));text('bfCall',v.call)
  text('bfTitle',v.title);text('bfGoal',v.objective)
  optional('bfRange',dist)
  const progress=Math.round(clamp(v.progress||0)*100)+'%'
  if(field.style.getPropertyValue('--progress')!==progress)field.style.setProperty('--progress',progress)
  $('bfSaved').hidden=performance.now()>until||!v.saved||!!v.cinema
  optional('bfAllies',!v.cinema&&v.counter)
  optional('bfHint',!v.cinema&&v.hint)
  optional('bfSkip',v.cinema&&v.skip)
  $('bfDialogue').hidden=!lines
  if(lines){optional('bfSpeaker',v.caption.speaker);text('bfLine',lines)}
 }
 function open(v,finished){
  stopField()
  const dead=!!v.dead,guest=!!v.guest,success=finished&&!dead
  paused=!dead&&!success
  const title=Campaign.current?.mission.title||typeof Theatre!=='undefined'&&Theatre.selected()?.title||'Operation Bamboo Cage'
  menu.classList.toggle('bf-win',success)
  text('bfParty',v.call?'Callsign  /  '+v.call:'')
  text('bfResult',success?'Mission complete':dead?'Mission failed':'Story mode  /  '+title)
  text('bfHeading',success?title:dead?'Fallen':'Paused')
  const count=String(v.counter||'').match(/(\d+)\s*\/\s*10/)
  text('bfDetail',success?v.result||(count?count[1]:'10')+' American soldiers rescued':dead?(v.cause||fieldHealth.cause||v.objective):v.objective)
  button('resume').hidden=!paused
  button('checkpoint').hidden=success||!v.saved||guest
  button('restart').hidden=guest
  button('restart').textContent=success?'Replay mission':'Restart mission'
  button('settings').hidden=success
  button('exit').textContent=success?'Return to main menu':'Return to campaign'
  button('continue').hidden=!success
  for(const el of actions.children)el.classList.remove('bf-primary')
  const primary=success?button('continue'):paused?button('resume'):v.saved&&!guest?button('checkpoint'):guest?button('exit'):button('restart')
  primary.classList.add('bf-primary')
  text('bfReportTitle',success?'Mission statistics':chapterCode(v.chapter)+'  ·  '+v.title)
  const stats=$('bfMetrics')
  stats.replaceChildren()
  for(const entry of v.stats||[]){
   let key=document.createElement('dt'),value=document.createElement('dd')
   key.textContent=entry.name;value.textContent=entry.value
   stats.append(key,value)
  }
  text('bfMultiplier','Squad difficulty   /   '+(Number(v.scale)||1).toFixed(1)+'×')
  menu.hidden=false;menu.scrollTop=0
  primary.focus({preventScroll:true})
 }
 actions.onclick=e=>{
  const target=e.target.closest('button[data-story]')
  if(!target||target.hidden||menu.hidden)return
  Campaign.action(target.dataset.story)
 }
 function back(){if(paused&&!menu.hidden)Campaign.action('resume')}
 addEventListener('keydown',e=>{
  if(menu.hidden||$('options').open||e.code!=='Escape')return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)back()
 },true)
 return {frame,hide,back,pause:v=>open(v,false),finish:v=>open(v,true)}
})()
