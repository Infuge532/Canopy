// The sandbox profile stays in the original lobby. The mode picker receives
// no credentials and never creates or replaces a saved game.
const Theatre=(()=>{
 const root=$('theatre'),choices=$('theatreChoices'),campaign=$('theatreCampaign')
 const list=$('missionList'),options=$('missionOptions'),japan=$('previewJapan')
 let page='home',selected=null,ready=false
 const choose=(id)=>$(id)?.focus({preventScroll:true})
 // Pointing at a card selects it, so only one card is ever open.
 for(const card of choices.children)card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')card.focus({preventScroll:true})})
 function show(next){
  page=next
  const home=page==='home',brief=page==='mission'
  if(lobbyIsOpen())lobbyHide()
  $('menu').inert=true
  root.hidden=false
  choices.hidden=!home;campaign.hidden=home
  list.hidden=brief;options.hidden=!brief
  $('theatreBack').hidden=home
  $('theatreTitle').textContent=home?'Select mode':brief?'Mission options':'Select mission'
  FrontBar.mount(root,'play',{loadout:()=>{const at=page;hide();Arena.bench(()=>at==='mission'?mission():at==='missions'?missions():Theatre.home())}})
  const panel=home?$('chooseJapan'):$('theatreArt')
  if(japan.parentElement!==panel)panel.prepend(japan)
  root.scrollTop=0
 }
 function init(){
  if(ready)return
  ready=true
  let level=prefs.difficulty
  try{
   const saved=localStorage.getItem('canopy.campaign.difficulty')
   if(saved&&/^[0-3]$/.test(saved))level=Number(saved)
  }catch{}
  $('missionDifficulty').value=String(level)
  for(const missionData of DATA.missions){
   const button=document.createElement('button'),code=document.createElement('span'),name=document.createElement('b')
   const side=document.createElement('span')
   button.className='th-mission';button.type='button'
   button.dataset.mission=missionData.id
   button.disabled=!!missionData.locked
   code.textContent='Mission '+String(missionData.number).padStart(2,'0')
   name.textContent=missionData.locked?'Classified':missionData.title
   side.className='th-next'
   if(missionData.locked){
    side.innerHTML='<svg viewBox="0 0 24 24" aria-label="Locked" role="img"><rect x="5" y="10" width="14" height="11" rx="1.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>'
   }else{
    selected??=missionData
    side.textContent='→'
    button.onclick=()=>{selected=missionData;mission()}
   }
   button.append(code,name,side);list.append(button)
  }
  home()
 }
 function home(card='chooseCanopy'){
  show('home')
  choose(card)
 }
 function missions(){
  show('missions')
  setText('campaignLabel','Campaign')
  setText('campaignTitle','Story Mode')
  setText('campaignNote','Captain Jackson and his squad take the jungle half of Japan, one base at a time.')
  list.querySelector('button:enabled')?.focus({preventScroll:true})
 }
 function mission(){
  if(!selected)return missions()
  show('mission')
  setText('campaignLabel','Mission '+String(selected.number).padStart(2,'0'))
  setText('campaignTitle',selected.title)
  setText('campaignNote',selected.description||selected.synopsis||'Reach the camp, find Sergeant Hayes and get the prisoners back to safety.')
  const saved=!!StoryLobby.saved(selected.id)
  $('missionContinue').hidden=!saved
  $('missionSingle').className=saved?'th-secondary':'th-primary'
  choose(saved?'missionContinue':'missionSingle')
 }
 function hide(){
  root.hidden=true
  $('menu').inert=false
 }
 function back(){
  if(page==='mission')missions()
  else if(page==='missions'){home();choose('chooseJapan')}
 }
 $('chooseCanopy').onclick=()=>{hide();lobbyShow('','canopy')}
 $('chooseJapan').onclick=missions
 $('chooseArena').onclick=()=>{hide();lobbyShow('','arena')}
 $('theatreBack').onclick=back
 $('missionDifficulty').onchange=()=>{
  try{localStorage.setItem('canopy.campaign.difficulty',$('missionDifficulty').value)}catch{}
 }
 for(const [key,action] of Object.entries({Single:'solo',Create:'create',Join:'join',Restart:'restart',Continue:'continue'})){
  $('mission'+key).onclick=()=>{
   if(!selected||selected.locked)return
   hide()
   StoryLobby.start(action,selected.id)
  }
 }
 root.addEventListener('keydown',e=>{
  if(e.code==='Escape'){e.preventDefault();e.stopPropagation();back()}
 })
 return {init,home,mission,hide,back,preview:()=>!root.hidden&&page==='home',
  difficulty:()=>Number($('missionDifficulty').value),selected:()=>selected}
})()
