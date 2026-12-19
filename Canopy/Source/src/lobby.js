// Authentication stays in the renderer. The game only receives the nickname.
const {lobbyShow,lobbyHide,lobbyStatus,lobbyIsOpen,lobbyRetry}=(()=>{
  const byId=id=>document.getElementById(id)
  const root=byId('lobby'), loading=byId('load'), menu=byId('menu')
  const panel=root.querySelector('.lb-panel')
  const modeBack=document.createElement('button')
  modeBack.className='lb-sub';modeBack.id='lobbyModeBack';modeBack.type='button'
  modeBack.textContent='←  Modes'
  byId('lobbyUpdates').prepend(modeBack)
  modeBack.onclick=()=>{if(!busy)Theatre.home()}
  const previous=byId('saveShelf'),previousButton=byId('previousGames')
  const auth=byId('lobbyAuth'), modes=byId('lobbyModes'), pvpModes=byId('lobbyPvpModes'), join=byId('lobbyJoinForm')
  const sources=byId('lobbySourceForm'), waiting=byId('lobbyWaiting')
  const nick=byId('lobbyNick'), pass=byId('lobbyPass'), room=byId('lobbyCode')
  const notice=byId('lobbyNotice'), roomCode=byId('lobbyRoomCode'), url=byId('lobbyUrl')
  const keyFor=name=>'canopy.profile.v1:'+name.toLowerCase()
  const lastKey='canopy.recentProfile.v1', validName=/^[a-zA-Z0-9_-]{2,16}$/
  const validCode=/^[A-Z0-9]{6,8}$/
  modes.insertBefore(previousButton,byId('lobbyClassic'))
  previousButton.hidden=false;panel.insertBefore(previous,join)
  waiting.append(byId('saveInvite'))
  let name='',create=true,busy=false,screen=auth,attempt=0

  function say(message='',error=false){
    notice.toggleAttribute('data-error',error)
    notice.textContent=message
  }
  function invalid(input,message){
    input.setAttribute('aria-invalid','true')
    input.setAttribute('aria-describedby',notice.id)
    say(message,true)
    input.focus()
  }
  function clearErrors(){
    for(const input of root.querySelectorAll('[aria-invalid]')){
      input.removeAttribute('aria-invalid')
      input.removeAttribute('aria-describedby')
    }
    say()
  }
  function setBusy(value){
    busy=value
    for(const button of root.querySelectorAll('button'))button.disabled=value
    for(const field of root.querySelectorAll('input'))field.readOnly=value
    panel.setAttribute('aria-busy',String(value))
  }
  function focusFirst(){
    if(root.hidden||root.inert)return
    const target=screen===auth?(nick.value?pass:nick):screen===modes?byId('lobbySolo'):screen===pvpModes?byId('lobbyPvpHost'):
      screen===previous?(byId('savedList').querySelector('button')||byId('previousBack')):screen===waiting?byId('lobbyCancel'):screen===sources?byId('lobbyFolder'):room
    target.focus({preventScroll:true})
    if(root.scrollHeight>root.clientHeight&&target.getBoundingClientRect().bottom>innerHeight)
      panel.scrollIntoView({block:'nearest'})
  }
  function showScreen(next,message=''){
    if(next!==auth)pass.value=''
    clearErrors()
    screen=next;byId('saveInvite').hidden=true
    for(const el of [auth,modes,pvpModes,join,sources,waiting,previous])el.hidden=el!==next
    byId('lobbyCancel').hidden=next!==waiting
    modeBack.hidden=next!==auth&&next!==modes
    byId('lobbyUpdates').hidden=next===waiting||next===sources
    say(message)
    focusFirst()
  }
  function reveal(show){
    pass.type=show?'text':'password'
    byId('lobbyReveal').textContent=show?'Hide':'Show'
    byId('lobbyReveal').setAttribute('aria-pressed',String(show))
  }
  function authMode(isCreate){
    create=isCreate
    pass.value=''
    reveal(false)
    pass.autocomplete=create?'new-password':'current-password'
    byId('lobbyAuthTitle').textContent=byId('lobbyAction').textContent=create?'Create profile':'Sign in'
    byId('lobbyQuestion').textContent=create?'Already have a profile?':'New to this browser?'
    byId('lobbyAuthSwitch').textContent=create?'Sign in':'Create profile'
    showScreen(auth)
  }
  function lobbyIsOpen(){return !root.hidden}
  function lobbyShow(message=''){
    attempt++
    root.hidden=false
    menu.inert=true
    room.value=roomCode.textContent=''
    showScreen(name?modes:auth,message)
  }
  function lobbyHide(){
    attempt++
    root.hidden=true
    menu.inert=false
    pass.value=room.value=roomCode.textContent=''
    clearErrors()
  }
  function lobbyStatus(message,code=''){
    if(root.hidden)return
    const normalized=String(code).trim().toUpperCase()
    if(screen===waiting&&validCode.test(normalized)){
      roomCode.textContent=normalized
      byId('lobbyInvitation').hidden=false
    }
    say(message)
  }
  // PBKDF2 verification data is specific to one browser profile. Never
  // serialize the passphrase or forward it to a game or update handler.
  async function verifier(secret,salt){
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveBits'])
    const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},key,512)
    return {digest:btoa(String.fromCharCode(...new Uint8Array(bytes,0,32))),
      key:await crypto.subtle.importKey('raw',bytes.slice(32),'AES-GCM',false,['encrypt','decrypt'])}
  }
  byId('lobbyCredentials').onsubmit=async e=>{
    e.preventDefault()
    if(busy||screen!==auth)return
    clearErrors()
    const entered=nick.value.trim()
    if(!validName.test(entered))return invalid(nick,'Use 2–16 letters, digits, hyphens or underscores.')
    if(pass.value.length<8||!pass.value.trim())return invalid(pass,'Use a passphrase with at least 8 characters.')
    if(!window.crypto?.subtle)return say('Open the desktop app or use a browser with Web Crypto support.',true)
    setBusy(true)
    say(create?'Creating profile…':'Checking passphrase…')
    try{
      const key=keyFor(entered),stored=localStorage.getItem(key)
      if(create&&stored)return invalid(nick,'That nickname already has a profile here. Sign in or choose a different name.')
      if(!create&&!stored)return invalid(nick,'No local profile found. Check the nickname or create a profile here.')
      const record=create?{name:entered,salt:Array.from(crypto.getRandomValues(new Uint8Array(16)))}:JSON.parse(stored)
      if(!validName.test(record.name)||keyFor(record.name)!==key||!Array.isArray(record.salt)||record.salt.length!==16)
        return say('This profile is unreadable. Create a profile under another nickname.',true)
      const {digest:check,key:saveKey}=await verifier(pass.value,new Uint8Array(record.salt))
      if(create){
        if(localStorage.getItem(key)!==null)return invalid(nick,'This nickname is already taken on this device.')
        record.digest=check
        localStorage.setItem(key,JSON.stringify(record))
      }else if(check!==record.digest){
        return invalid(pass,'Incorrect passphrase. Please try again.')
      }
      name=record.name;setSaveProfile(name,saveKey)
      byId('lobbyPlayer').textContent=nick.value=name
      try{localStorage.setItem(lastKey,name)}catch{}
      showScreen(modes)
    }catch{
      say('The local profile could not be opened. Allow local storage in this browser and try again.',true)
    }finally{
      pass.value=''
      reveal(false)
      setBusy(false)
      if(screen===modes)focusFirst()
    }
  }
  byId('lobbyReveal').onclick=()=>reveal(pass.type==='password')
  byId('lobbyAuthSwitch').onclick=()=>{
    if(!create)nick.value=''
    authMode(!create)
  }
  byId('lobbySignOut').onclick=()=>{
    name='';setSaveProfile('',null);byId('savedList').replaceChildren()
    byId('lobbyPlayer').textContent=''
    room.value=roomCode.textContent=''
    authMode(false)
  }
  async function start(mode,code='',checkpoint=null){
    if(busy||!name||screen===waiting)return
    const ticket=++attempt
    const pvp=mode==='pvp-host'||mode==='pvp-join',duo=mode==='host'||mode==='join'||pvp
    byId('lobbyWaitLabel').textContent=pvp?'Private PvP · 1v1':duo?'Private duo':'Solo'
    byId('lobbyWaitTitle').textContent=duo?'Room lobby':'Entering the basin'
    byId('lobbyWaitNote').hidden=!duo
    byId('lobbyInvitation').hidden=true
    byId('lobbyCopy').textContent='Copy code'
    roomCode.textContent=''
    showScreen(waiting,mode==='host'?'Creating a room…':mode==='join'?'Connecting to room…':'Starting…')
    try{
      await startBasin(mode,code,name,checkpoint)
    }catch{
      if(ticket===attempt&&lobbyIsOpen())say('Could not start this session. Cancel and try again.',true)
    }
  }
  previousButton.onclick=async()=>{
    const ticket=++attempt
    byId('savedList').textContent='Loading saved games…'
    showScreen(previous)
    await showPreviousGames(record=>{
      if(screen===previous&&name)start(record.mode,record.code,record)
    },()=>screen===previous&&attempt===ticket)
    if(screen===previous)focusFirst()
  }
  byId('previousBack').onclick=()=>{attempt++;showScreen(modes)}
  byId('lobbySolo').onclick=()=>start('solo')
  byId('lobbyPvp').onclick=()=>{pvpModes.dataset.join='false';showScreen(pvpModes)}
  byId('lobbyPvpHost').onclick=()=>start('pvp-host')
  byId('lobbyPvpJoin').onclick=()=>{pvpModes.dataset.join='true';room.value='';byId('lobbyJoinTag').textContent='Original basin · 1v1';byId('lobbyJoinTitle').textContent='Join a PvP room';byId('lobbyJoinNote').textContent='Enter the eight character room code from your friend.';showScreen(join)}
  byId('lobbyPvpBack').onclick=()=>showScreen(modes)
  byId('lobbyClassic').onclick=()=>start('classic')
  byId('lobbyHost').onclick=()=>start('host')
  byId('lobbyJoin').onclick=()=>{pvpModes.dataset.join='false';room.value='';byId('lobbyJoinTag').textContent='Two players vs AI';byId('lobbyJoinTitle').textContent='Join a duo';byId('lobbyJoinNote').textContent='Ask your friend for the private code shown in their lobby.';showScreen(join)}
  byId('lobbyBack').onclick=()=>showScreen(modes)
  join.onsubmit=e=>{
    e.preventDefault()
    const code=room.value.trim().toUpperCase()
    if(!validCode.test(code))return invalid(room,'Enter the 6–8 letters or digits in the room code.')
    start(pvpModes.dataset.join==='true'?'pvp-join':'join',code)
  }
  byId('lobbyCopy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(roomCode.textContent)
      byId('lobbyCopy').textContent='Copied'
    }catch{
      const range=document.createRange(),selected=getSelection()
      range.selectNodeContents(roomCode)
      selected.removeAllRanges()
      selected.addRange(range)
      byId('lobbyCopy').textContent='Press Ctrl+C'
    }
  }
  byId('lobbyCancel').onclick=async()=>{
    const ticket=++attempt
    byId('lobbyCancel').disabled=true
    try{await cancelBasin()}
    finally{
      byId('lobbyCancel').disabled=false
      if(ticket===attempt)lobbyShow()
    }
  }
  async function update(...args){
    if(busy)return
    setBusy(true)
    clearErrors()
    say('Checking for updates…')
    try{
      const message=await updateBasin(...args)
      say(message||'Update check complete.')
    }catch{
      say('Could not check for updates. Check the source and try again.',true)
    }finally{setBusy(false)}
  }
  // Update downloads in the background, then the same button restarts the game.
  const updateButton=byId('lobbyUpdate'),updateText=byId('lobbyUpdateText')
  let updateReady=false,checking=false
  updateButton.onclick=async()=>{
    if(busy||checking)return
    if(updateReady){say('Restarting…');if(!await window.canopyDesktop.restart())say('Could not restart. Quit and reopen Canopy.',true);return}
    checking=true
    say('Checking for updates…')
    try{const message=await updateBasin();say(message,/^Update check failed/.test(message))}
    catch{say('Could not check for updates. Try again later.',true)}
    finally{checking=false}
  }
  window.canopyDesktop?.onUpdate?.(({ready,percent,version})=>{
    updateReady=!!ready
    updateText.textContent=ready?'Restart to update':percent!==undefined?'Updating '+percent+'%':'Update'
    updateButton.title=version?'Canopy '+version:''
  })
  byId('lobbySource').hidden=!window.canopyDesktop
  byId('lobbySource').onclick=()=>{url.value='';showScreen(sources)}
  byId('lobbyFolder').onclick=()=>update('folder')
  byId('lobbySourceBack').onclick=()=>{url.value='';showScreen(name?modes:auth)}
  sources.onsubmit=e=>{
    e.preventDefault()
    let address
    try{address=new URL(url.value.trim())}catch{}
    if(!address||address.protocol!=='https:'||address.username||address.password)
      return invalid(url,'Enter an HTTPS address without a username or password.')
    update(address.href)
  }
  root.addEventListener('input',clearErrors)
  document.addEventListener('keydown',e=>{
    if(!lobbyIsOpen())return
    // Keep game shortcuts out of the profile and room inputs.
    e.stopPropagation()
    if(e.key==='Escape'&&!busy){
      if(screen===auth||screen===modes)modeBack.click()
      else if(screen===join)byId('lobbyBack').click()
        if(screen===previous)byId('previousBack').click()
      if(screen===waiting)byId('lobbyCancel').click()
      if(screen===sources)byId('lobbySourceBack').click()
    }
    if(e.key==='Tab'){
      const stops=[...root.querySelectorAll('input,button:not(:disabled)')].filter(el=>el.getClientRects().length)
      if(!stops.length)return
      const index=stops.indexOf(document.activeElement)
      if(index<0||(e.shiftKey?index===0:index===stops.length-1)){
        e.preventDefault()
        stops[e.shiftKey?stops.length-1:0].focus()
      }
    }
  })
  try{
    const recent=localStorage.getItem(lastKey)
    if(recent&&validName.test(recent)&&localStorage.getItem(keyFor(recent))){
      nick.value=recent
      create=false
    }
  }catch{}
  menu.inert=true
  authMode(create)
  function ready(){
    root.inert=false
    focusFirst()
  }
  if(loading.hidden)ready()
  else{
    const observer=new MutationObserver(()=>{
      if(!loading.hidden)return
      observer.disconnect()
      ready()
    })
    observer.observe(loading,{attributes:true,attributeFilter:['hidden']})
  }
  function lobbyRetry(){
    if(!basin?.ended)return
    const {duo,host,code,name:playerName}=basin
    if(!duo){startBasin('solo','',playerName);return}
    toBasinMenu()
    if(name)start(host?'host':'join',code)
  }
  return {lobbyShow,lobbyHide,lobbyStatus,lobbyIsOpen,lobbyRetry}
})()
