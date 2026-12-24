// Physical inputs are mapped to the game's existing action codes.
const bindingDefaults={KeyW:'KeyW',KeyS:'KeyS',KeyA:'KeyA',KeyD:'KeyD',ShiftLeft:'ShiftLeft',ControlLeft:'ControlLeft',Space:'Space',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight',Mouse0:'Mouse0',Mouse2:'Mouse2',Digit1:'Digit1',Digit2:'Digit2',KeyR:'KeyR',KeyF:'KeyF',KeyG:'KeyG',KeyI:'KeyI',KeyE:'KeyE',KeyQ:'KeyQ',KeyV:'KeyJ',KeyH:'KeyH',KeyM:'KeyU',KeyN:'F8',Digit3:'Digit3',Digit4:'Digit4',Digit5:'Digit5',Digit6:'Digit6',KeyX:'KeyX',KeyB:'KeyB',KeyC:'KeyC',KeyP:'KeyP',Digit7:'Digit7',Digit8:'Digit8',Digit0:'Digit0',KeyZ:'KeyZ',Digit9:'Digit9',KeyT:'KeyT',KeyY:'KeyY',MapMain:'KeyM',MapView:'KeyV',MapNorth:'KeyN',MapTab:'Tab',KeyL:'KeyL',AltLeft:'AltLeft',Wheel:'Mouse1'}
const bindingNames=['Move forward','Move backward','Move left','Move right','Sprint','Crouch','Jump','Look up','Look down','Look left','Look right','Attack','Aim / zoom','Knife','Quick slot 2','Reload','Inspect','Field map · survey','Inventory','Take / revive','Slit throat / use dressing','Minimap','HUD','Sound','New round','Quick slot 3','Quick slot 4','Quick slot 5','Quick slot 6','Drop load / pack fire','Bury carried NPC','Roll','Toggle sidearm','SMG','Sniper','Unarmed combat','Place item','Grenade','Sticky','Trigger stickies','Field map','Field map · alternate 1','Field map · alternate 2','Field map · alternate 3','Prone','Walk / lean','Equipment wheel']
const restoredActions=new Set(),boundBeforeUpgrade=new Set()
let bindings={...bindingDefaults},bindingCapture=null
// A legacy preset often contains every default. Move the four old defaults
// only when untouched. A custom assignment always wins over a new shortcut.
try{
 const saved=JSON.parse(localStorage.getItem('canopy.bindings.v1'))
 if(saved&&typeof saved==='object'){
  const legacy=!Object.hasOwn(saved,'MapMain')
  for(const action in bindings){
   const value=saved[action]
   if(legacy&&['KeyM','KeyN','KeyV'].includes(action)&&value===action)continue
   if(typeof value!=='string'||!/^(Mouse[0-4]|[A-Za-z][A-Za-z0-9]{0,30})$/.test(value)||value==='Escape'||restoredActions.has(value))continue
   bindings[action]=value;restoredActions.add(value);boundBeforeUpgrade.add(action)
  }
 }
}catch{}
// Assign unoccupied keys only to new actions when loading a legacy preset.
// Prior custom bindings take precedence even when they use a new default.
for(let action in bindings){
 if(!boundBeforeUpgrade.has(action)&&Object.keys(bindings).some(k=>k!==action&&bindings[k]===bindings[action]))
  bindings[action]=['KeyK','KeyL','KeyO','KeyU','F8','KeyM','KeyN','KeyV','Tab',...Object.values(bindingDefaults),'F6','F7','F9','Home','End','Backquote','BracketLeft','BracketRight'].find(k=>!Object.values(bindings).includes(k))
}
const keyName=k=>bindingLabel(bindings[k])
function bindingLabel(v){return ({Mouse0:'Left mouse',Mouse1:'Middle mouse',Mouse2:'Right mouse',Mouse3:'Mouse back',Mouse4:'Mouse forward',Space:'Space',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl'})[v]||v.replace(/^Key/,'').replace(/^Digit/,'')}
function showBindings(){
 $('mute').title='Toggle sound ('+keyName('KeyM')+')'
 $('reset').title='Reset round ('+keyName('KeyN')+')'
 setText('downKey',keyName('KeyN')+'  /  Reset')
 setText('mapKeys',mapActions.map(keyName).join(' · '))
 if(typeof mapPlayHint==='function')mapPlayHint()
 const combat=$('slot0')
 combat.firstElementChild.textContent=keyName('Digit0')
 combat.title=keyName('Digit0')+' · Unarmed combat'
 for(let [key,label] of [['KeyC','Roll'],['KeyP','Sidearm'],['Digit7','SMG'],['Digit8','Sniper'],['Digit9','Grenade'],['KeyT','Sticky']]){
  const el=$('hint'+key),cap=document.createElement('kbd'),sep=document.createElement('i')
  cap.textContent=keyName(key);sep.textContent=' · '
  el.replaceChildren(cap,sep,label)
  el.title=cap.textContent+' · '+label
 }
 for(let el of document.querySelectorAll('#help [data-actions]')){
  let codes=el.dataset.actions.split(' ')
  el.dataset.initial??=el.textContent
  if(codes.every(k=>bindings[k]===bindingDefaults[k]))el.textContent=el.dataset.initial
  else{
   let label=codes.map(keyName).join(codes.length>2?' ':' / ')
   if(codes[0]==='KeyN')label='Esc / '+label
   if(codes.length===6&&codes[0]==='Digit1')label+=' or wheel'
   if(el.dataset.initial.startsWith('HOLD'))label='Hold '+label
   el.textContent=label.toUpperCase()
  }
 }
 let box=$('bindingList');box.replaceChildren();Object.keys(bindings).forEach((action,i)=>{let row=document.createElement('div'),button=document.createElement('button'),label=document.createElement('span');row.className='optLine';label.textContent=bindingNames[i];button.type='button';button.setAttribute('aria-label',bindingNames[i]+' · '+keyName(action));button.dataset.action=action;button.textContent=bindingCapture===action?'Press a key or mouse button…':bindingLabel(bindings[action]);button.onclick=()=>{bindingCapture=action;showBindings();box.querySelector('[data-action='+action+']')?.focus({preventScroll:true})};row.append(label,button);box.append(row)})}
function saveBindings(){try{localStorage.setItem('canopy.bindings.v1',JSON.stringify(bindings))}catch{}showBindings()}
function captureBinding(input){if(!bindingCapture)return false;if(input!=='Escape'){let old=bindings[bindingCapture],other=Object.keys(bindings).find(k=>k!==bindingCapture&&bindings[k]===input);bindings[bindingCapture]=input;if(other)bindings[other]=old;saveBindings()}let done=bindingCapture;bindingCapture=null;showBindings();$('bindingList').querySelector('[data-action='+done+']')?.focus({preventScroll:true});return true}
function actionFor(input){
 let action=Object.keys(bindings).find(k=>bindings[k]===input)
 if(!action&&input==='Numpad0'&&bindings.Digit0==='Digit0')return 'Digit0'
 if(!action&&input==='AltRight'&&bindings.AltLeft==='AltLeft')return 'AltLeft'
 if(!action&&input==='ShiftRight'&&bindings.ShiftLeft==='ShiftLeft')return 'ShiftLeft'
 if(!action&&input==='ControlRight'&&bindings.ControlLeft==='ControlLeft')return 'ControlLeft'
 return action
}
$('resetBindings').onclick=()=>{bindings={...bindingDefaults};bindingCapture=null;saveBindings()}
showBindings()

// Keep keyboard and controller focus inside the active surface. Native form
// inputs retain editing, select, Tab, and submit behaviour.
function activeMenuSurface(){
 if($('mapSheet').open)return $('mapSheet')
 if($('breachMenu').open)return $('breachMenu')
 if(!$('load').hidden)return null
 if($('itemInspect').open)return $('itemInspect')
 if($('options').open)return $('options')
 if($('briefMenu')?.hidden===false)return $('briefMenu')
 if($('storyRoom')?.hidden===false)return $('storyRoom')
 if($('theatre')?.hidden===false)return $('theatre')
 if(lobbyIsOpen())return $('lobby')
 if(!$('inventory').hidden)return $('inventory')
 if($('talk')?.hidden===false)return $('talk')
 if(!$('help').hidden)return $('help')
 return $('menu').hidden?null:$('menu')
}
function menuStops(root){
 return [...root.querySelectorAll('button:enabled,input:enabled,select:enabled,summary')].filter(el=>el.getClientRects().length&&!el.closest('[inert]'))
}
let padNode=null,padIndex=0,padNext=0,padPrevious=0
function cleanPadFocus(){
 if(padNode)padNode.removeAttribute('data-pad-focus')
 padNode=null
}
function nudgeMenu(direction,pad=false){
 let root=activeMenuSurface()
 if(!root)return
 let items=menuStops(root),length=items.length
 if(!length)return
 let ix=items.indexOf(document.activeElement)
 if(ix<0)ix=pad&&padIndex<length?padIndex:0
 else ix=(ix+direction+length)%length
 cleanPadFocus()
 let el=items[ix]
 el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})
 if(pad){padIndex=ix;padNode=el;el.setAttribute('data-pad-focus','')}
}
addEventListener('pointerdown',cleanPadFocus,true)
addEventListener('keydown',ev=>{
 cleanPadFocus()
 if(bindingCapture||!$('load').hidden)return
 if($('itemInspect').open){
  ev.stopImmediatePropagation()
  if(ev.key.startsWith('Arrow')){
   ev.preventDefault()
   turnItem(ev.key==='ArrowRight'?.25:ev.key==='ArrowLeft'?-.25:0,ev.key==='ArrowDown'?.19:ev.key==='ArrowUp'?-.19:0)
  }
  return
 }
 if($('options').open){
  // The local profile's Tab trap must not steal focus from a modal.
  if(ev.key==='Tab'||ev.key==='Escape')ev.stopImmediatePropagation()
  return
 }
 if(lobbyIsOpen())return
 let root=activeMenuSurface()
 if(!root)return
 let focused=document.activeElement
 if(ev.key==='Tab'&&root!==$('menu')){
  let list=menuStops(root),i=list.indexOf(focused)
  if(i<0||ev.shiftKey&&i===0||!ev.shiftKey&&i===list.length-1){
   ev.preventDefault();ev.stopImmediatePropagation()
   let el=ev.shiftKey?list.at(-1):list[0];el?.focus()}
  return
 }
 if(focused.matches('input,select')&&ev.key!=='Escape'){ev.stopImmediatePropagation();return}
 if(ev.code==='Space'&&focused.matches('button')){ev.stopImmediatePropagation();return}
 if(ev.key.startsWith('Arrow')){
  ev.preventDefault();ev.stopImmediatePropagation()
  nudgeMenu(ev.key==='ArrowUp'||ev.key==='ArrowLeft'?-1:1)
 }
},true)
function pollMenuPad(ms){
 if(!navigator.getGamepads||document.hidden||!document.hasFocus())return
 let gamepad
 try{gamepad=Array.from(navigator.getGamepads()).find(p=>p?.mapping==='standard')}catch{return}
 if(!gamepad){padPrevious=0;return}
 let pressed=i=>gamepad.buttons[i]?.pressed
 let mask=(pressed(0)?1:0)|(pressed(1)?2:0)|(pressed(9)?4:0)|(pressed(12)||gamepad.axes[1]<-.58?8:0)|(pressed(13)||gamepad.axes[1]>.58?16:0)|(pressed(14)||gamepad.axes[0]<-.58?32:0)|(pressed(15)||gamepad.axes[0]>.58?64:0)|(pressed(4)?128:0)|(pressed(5)?256:0)
 let fresh=mask&~padPrevious;padPrevious=mask
 if(!mask||!$('load').hidden)return
 if(bindingCapture){if(fresh&2)captureBinding('Escape');return}
 if(fresh&384&&state!=='play'){FrontBar.step(fresh&128?-1:1);return}
 let root=activeMenuSurface()
 if(!root){if(fresh&4&&state==='play'&&!collapse)showMenu('paused');return}
 if(fresh&2||fresh&4){
  if(root===$('mapSheet'))closeSurvey()
  else if(root===$('breachMenu'))closeBreachMenu()
  else if(root===$('itemInspect'))closeInspect()
  else if(root===$('options'))$('options').close()
  else if(root===$('inventory')||root===$('talk'))closeInventory()
  else if(root===$('help'))$('close').click()
  else if(root===$('menu')&&state==='paused')$('start').click()
  else if(root===$('briefMenu'))Briefing.back()
  else if(root===$('storyRoom'))StoryLobby.back()
  else if(root===$('theatre'))Theatre.back()
  else if(root===$('lobby'))for(let id of ['previousBack','lobbyBack','lobbyCancel','lobbyModeBack'])if($(id).getClientRects().length){$(id).click();break}
  return
 }
 let dir=mask&40?-1:1
 if(mask&120&&((fresh&120)||ms>padNext)){
  padNext=ms+(fresh&120?350:145)
  let el=document.activeElement
  if(mask&96&&root.contains(el)&&el.matches('select,input[type=range]')){
   if(el.matches('select'))el.selectedIndex=clamp(el.selectedIndex+dir,0,el.options.length-1)
   else if(dir>0)el.stepUp();else el.stepDown()
   el.dispatchEvent(new Event('change',{bubbles:true}))
  }else nudgeMenu(dir,true)
 }
 if(fresh&1){
  let el=document.activeElement
  if(!root.contains(el)||!menuStops(root).includes(el)){nudgeMenu(0,true);return}
  if(el.matches('select')){el.selectedIndex=(el.selectedIndex+1)%el.options.length;el.dispatchEvent(new Event('change',{bubbles:true}))}
  else if(el.matches('input:not([type=checkbox])'))nudgeMenu(1,true)
  else el.click()
 }
}
