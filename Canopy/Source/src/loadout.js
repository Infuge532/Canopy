// Five quick slots, keys 2 to 6, holding guns or supplies in any order, and the
// backpack screen that arranges them. Key 1 is always the knife. A slot entry is
// a gun index, a supply name, or null. `weapon` and `belt` stay the hand state
// the rest of the game reads; holdSlot() translates a slot into them.
// gunTier and tierNames live in arsenal.js, beside the guns.
// Kept in the backpack only: ingredients, worn gear and things to sell.
const bagOnly=new Set(['wood','bird','lamp','badge','herb','fish','cloak','tags','lighter','watch','goldbar','idol','pearls','ruby','mask','shard','blackcoin','corona','umbra','crown'])
let packPick=null,packHover=null,packDrag=null,slotPulse=-1,handNext=null

const isGun=e=>typeof e==='number'
const ownEntry=e=>e!=null&&(isGun(e)?Arsenal.has(e):qty(e)>0)
const entryName=e=>isGun(e)?gunCards[e].name:kitNames[e]
const entryCount=e=>isGun(e)?(e===propIndex?ammo:propStock[e]):qty(e)
const entryPic=e=>isGun(e)?(kitPicture('gun'+e)?'<img class="kitPhoto gunPhoto" alt="" draggable="false" src="'+kitPhotos['gun'+e]+'">':'<b class="gunWord">'+gunCards[e].name+'</b>'):icon(e)
const slotKey=i=>keyName('Digit'+(i+2))
const heldEntry=()=>carrying||unarmed?null:weapon===2?propIndex:weapon>2?belt[weapon-3]:null
const handsFull=()=>!!(carrying||meleeFX?.held)

function loadoutReset(){
 // Story missions issue four guns, so those start in the slots.
 loadout.splice(0,5,...(Arsenal.story()?[0,2,3,1,'aid']:[0,'axe','fire','can','aid']))
 slotSeen=handNext=null;packPick=packHover=null
}
function loadoutRestore(saved){
 const used=new Set(),ok=e=>!used.has(e)&&(isGun(e)?Number.isInteger(e)&&!!gunCards[e]&&Arsenal.has(e):typeof e==='string'&&Object.hasOwn(kitInfo,e)&&!bagOnly.has(e))
 if(Array.isArray(saved)&&saved.length===5)loadout.splice(0,5,...saved.map(e=>ok(e)?(used.add(e),e):null))
 else{
  // Runs saved before guns had slots: every gun found so far gets one.
  loadoutReset()
  for(const i of Arsenal.list())slotIn(i)
 }
 slotSeen=null
}
// Find a place for something just picked up. Supplies only take an empty slot.
// A gun always gets one: it moves a supply to the backpack, and once all five
// are guns it trades places with the gun in hand. Nothing is ever dropped.
function slotIn(e){
 let i=loadout.indexOf(e)
 if(i>=0)return i
 i=loadout.findIndex(k=>!ownEntry(k))
 if(i<0&&isGun(e)){
  // In a match the battering ram keeps its place.
  const free=k=>!isGun(k)&&!(k==='ram'&&basin?.pvp)
  i=loadout.findLastIndex(k=>free(k)&&k!==heldEntry())
  if(i<0)i=loadout.findLastIndex(free)
  if(i<0)i=loadout.indexOf(heldEntry())
  if(i<0)i=4
 }
 if(i>=0){loadout[i]=e;slotPulse=i}
 return i
}
function slotGains(){
 const now=new Set(Object.keys(kitInfo).filter(k=>!bagOnly.has(k)&&qty(k)>0))
 if(slotSeen)for(const k of now)if(!slotSeen.has(k))slotIn(k)
 slotSeen=now
}

function holdItem(k){
 let i=belt.indexOf(k)
 if(i<0){i=[3,2,1,0].find(n=>n!==weapon-3);belt[i]=k}
 equip(i+3)
}
function holdSlot(i){
 handNext=null
 const e=loadout[i]
 if(!ownEntry(e)){noise(420,.05,.06);return false}
 if(e===heldEntry())return true
 // Changing guns breaks off a reload instead of ignoring the key.
 if(!handsFull())reload=0
 if(isGun(e))chooseVariant(e);else holdItem(e)
 return true
}
// Mouse wheel: the knife, then every slot with something in it.
function stepSlot(d){
 const stops=[-1,...loadout.keys()].filter(i=>i<0||ownEntry(loadout[i]))
 const at=stops.indexOf(weapon===1?-1:loadout.indexOf(heldEntry()))
 const next=stops[((at<0?0:at+d)+stops.length)%stops.length]
 if(next<0)equip(1);else holdSlot(next)
}

// ---- The bar beside the ammo count ---------------------------------------
const barState=[]
// Runs with the simulation, so it works with the HUD hidden too.
function loadoutStep(){
 slotGains()
 if(handNext===null||useFX||handsFull()||rolling||traversal||restingAt)return
 const i=loadout.indexOf(handNext);handNext=null
 if(i>=0&&!unarmed)holdSlot(i)
}
function paintSlots(){
 prepareKitIcons()
 const held=heldEntry()
 for(let i=0;i<5;i++){
  const el=$('slot'+(i+2)),e=loadout[i],live=ownEntry(e),shown=live?e:null,s=barState[i]??={}
  const pic=live?GunBar.art(e):''
  if(s.shown!==shown||s.pic!==pic){
   s.shown=shown;s.pic=pic;s.n=null
   el.innerHTML='<span></span>'+pic+'<small></small>'
   el.classList.toggle('vacant',!live);el.setAttribute('aria-label',live?entryName(e):'Empty slot')
  }
  const key=GunBar.cap('Digit'+(i+2)),n=!live?'':isGun(e)||entryCount(e)>1?String(entryCount(e)):''
  if(el.firstChild.textContent!==key)el.firstChild.textContent=key
  if(s.n!==n){s.n=n;el.lastChild.innerHTML=GunBar.digits(n,3.2)}
  el.classList.toggle('low',live&&isGun(e)&&entryCount(e)<=propCapacity[e]*.2)
  el.classList.toggle('active',live&&!heldToken&&e===held)
 }
 const knife=$('slot1'),key=GunBar.cap('Digit1')
 if(knife.firstElementChild.textContent!==key)knife.firstElementChild.textContent=key
 knife.classList.toggle('active',!carrying&&!heldToken&&!unarmed&&weapon===1)
 if(slotPulse>=0){
  $('slot'+(slotPulse+2)).animate([{filter:'brightness(2.4)',scale:1.16},{filter:'none',scale:1}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'})
  slotPulse=-1
 }
}

// ---- Moving things --------------------------------------------------------
function packNote(text,warn=false){setText('slotNote',text);$('slotNote').classList.toggle('warn',warn)}
// `to` is a slot number, or -1 for the backpack.
function packMove(e,to){
 if(!ownEntry(e))return false
 if(handsFull()){packNote('Hands full. Drop your load first.',true);noise(420,.05,.07);return false}
 if(to>=0&&!isGun(e)&&bagOnly.has(e)){packNote(entryName(e)+' stays in the backpack',true);noise(420,.05,.07);return false}
 const from=loadout.indexOf(e),held=heldEntry(),slotted=loadout.includes(held)
 if(from===to)return false
 const out=to>=0?loadout[to]:null
 if(from>=0)loadout[from]=out
 if(to>=0)loadout[to]=e
 // Whatever was in hand stays there unless it just left the slots.
 if(slotted&&!loadout.includes(held)){
  const next=to>=0?to:loadout.findIndex(ownEntry)
  if(next<0)equip(1)
  // Hands still busy eating or bandaging switch as soon as they are free.
  else{holdSlot(next);handNext=loadout[next]}
 }
 packPick=e;packNote(to>=0?entryName(e)+'  →  slot '+slotKey(to):entryName(e)+'  →  backpack')
 tone(to>=0?620:430,to>=0?880:330,.05,.09);noise(1500,.04,.06)
 inventoryView();return true
}
// Right click, double click: straight into a slot, or back out of one.
function packQuick(e){
 if(loadout.includes(e)){packMove(e,-1);return}
 let to=loadout.findIndex(k=>!ownEntry(k))
 if(to<0)to=loadout.indexOf(heldEntry())
 packMove(e,to<0?4:to)
}
// Keys 2 to 6 with the pointer over something, or with it selected.
function packKey(i){
 const e=packHover??packPick
 if(e!=null&&ownEntry(e))packMove(e,i)
}
function dropSpot(x,y){
 const el=document.elementFromPoint(x,y),slot=el?.closest('#beltEditor [data-slot]')
 if(slot)return +slot.dataset.slot
 return el?.closest('#supplyGrid')?-1:null
}
function endDrag(apply,ev){
 const d=packDrag
 if(!d)return
 packDrag=null;$('packGhost').hidden=true;$('inventory').classList.remove('dragging')
 for(const el of document.querySelectorAll('#inventory .dropHere'))el.classList.remove('dropHere')
 if(!d.on)return
 // The click that follows a drag must not count as a selection.
 addEventListener('click',stopClick,{capture:true,once:true});setTimeout(()=>removeEventListener('click',stopClick,true))
 const to=apply?dropSpot(ev.clientX,ev.clientY):null
 if(to===null||!packMove(d.e,to))inventoryView()
}
function stopClick(ev){ev.stopPropagation();ev.preventDefault()}
addEventListener('pointermove',ev=>{
 const d=packDrag
 if(!d)return
 if(!d.on){
  if(hypot(ev.clientX-d.x,ev.clientY-d.y)<5)return
  d.on=true;const g=$('packGhost');g.innerHTML=entryPic(d.e);g.dataset.tier=isGun(d.e)?gunTier[d.e]:'';g.hidden=false
  $('inventory').classList.add('dragging');packPick=d.e
  for(const el of document.querySelectorAll('#inventory .cell'))el.classList.toggle('lifted',el.dataset.entry===String(d.e))
 }
 ev.preventDefault()
 $('packGhost').style.translate=ev.clientX+'px '+ev.clientY+'px'
 const to=dropSpot(ev.clientX,ev.clientY)
 for(const el of document.querySelectorAll('#beltEditor [data-slot]'))el.classList.toggle('dropHere',+el.dataset.slot===to)
 $('supplyGrid').classList.toggle('dropHere',to===-1&&loadout.includes(d.e))
})
addEventListener('pointerup',ev=>endDrag(true,ev))
addEventListener('pointercancel',()=>endDrag(false))
addEventListener('blur',()=>endDrag(false))

// ---- The screen -----------------------------------------------------------
function packCell(e,o={}){
 const b=document.createElement('button');b.type='button';b.className='cell'
 if(o.slot!==undefined){b.dataset.slot=o.slot;b.dataset.packFocus='slot'+o.slot;b.innerHTML='<kbd></kbd>';b.firstChild.textContent=slotKey(o.slot)}
 if(e==null){b.classList.add('vacant');b.setAttribute('aria-label',o.slot!==undefined?'Slot '+slotKey(o.slot)+', empty':'Empty');if(o.slot===undefined){b.disabled=true;b.tabIndex=-1}return b}
 b.dataset.entry=e;b.dataset.packFocus??='bag'+e;b.dataset.tier=isGun(e)?gunTier[e]:''
 b.insertAdjacentHTML('beforeend',entryPic(e)+'<span></span><small></small>')
 b.querySelector('span').textContent=entryName(e)
 b.querySelector('small').textContent=isGun(e)?entryCount(e):'×'+entryCount(e)
 b.setAttribute('aria-label',(o.slot!==undefined?'Slot '+slotKey(o.slot)+', ':'')+entryName(e)+', '+entryCount(e))
 b.classList.toggle('picked',packPick===e);b.setAttribute('aria-pressed',String(packPick===e))
 b.classList.toggle('held',e===heldEntry())
 b.onpointerdown=ev=>{if(ev.button===0)packDrag={e,x:ev.clientX,y:ev.clientY,on:false}}
 b.onpointerenter=()=>{packHover=e};b.onpointerleave=()=>{if(packHover===e)packHover=null}
 b.onclick=()=>{packPick=e;inventoryView()}
 b.ondblclick=()=>packQuick(e)
 b.oncontextmenu=ev=>{ev.preventDefault();packPick=e;packQuick(e)}
 return b
}
function statBar(name,value,figure){
 const row=document.createElement('i'),u=document.createElement('u'),e=document.createElement('em')
 row.textContent=name;u.style.setProperty('--v',Math.round(value*100)+'%');e.textContent=figure??'';row.append(u,e);return row
}
// Every number about a gun, as a two-column table under the bars.
function statTable(e){
 const box=document.createElement('dl');box.className='gunStats'
 for(const [k,v] of Arsenal.details(e)){const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=k;d.textContent=v;box.append(t,d)}
 return box
}
function packDetail(info){
 const box=$('packDetail'),make=typeof packPick==='string'&&packPick.startsWith('make:')?packPick.slice(5):null,e=make||packPick
 box.replaceChildren()
 const add=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;box.append(el);return el}
 if(e==null){add('p','Pick something to see what it does.','hintText');return}
 const pic=add('div','','bigPic');pic.innerHTML=entryPic(e);pic.dataset.tier=isGun(e)?gunTier[e]:''
 if(isGun(e))add('small',tierNames[gunTier[e]],'kitTag').dataset.tier=gunTier[e]
 add('h3',entryName(e));add('p',isGun(e)?gunCards[e].about:kitInfo[e][0])
 if(isGun(e)){
  for(const [n,v,f] of Arsenal.bars(e))box.append(statBar(n,v,f))
  box.append(statTable(e));add('p','Hits at close range on a rival without armour. Past 14 m every shot loses a little, up to 31% at 88 m.','statNote')
  add('div',entryCount(e)+' / '+propCapacity[e]+' rounds loaded','kitTag')
 }else if(!make)add('div',['×'+qty(e),info[e]].filter(Boolean).join('   /   '),'kitTag')
 const acts=add('div','','acts')
 const button=(label,disabled,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!!(disabled||handsFull());b.dataset.packFocus='act'+acts.childElementCount;b.onclick=fn;acts.append(b)}
 if(make){button('Craft',!canCraft(e),()=>{craftMake(e);packPick=e;inventoryView()});return}
 if(!isGun(e)){
  if(kitInfo[e][1])button(e==='badge'&&badgeOn||e==='cloak'&&craftState.cloak?'Remove':e==='lamp'&&lampOn?'Switch off':kitInfo[e][1],!canUse(e),()=>useStored(e))
  if(placeableItem(e))button('Place',false,()=>{returnPaused=false;closeInventory();beginPlacement(e)})
  button('Inspect',false,()=>inspectPack(e))
 }
 if(isGun(e)||!bagOnly.has(e)){
  const at=loadout.indexOf(e);add('div',at<0?'Put in slot':'In slot '+slotKey(at)+'  ·  move to','kitTag')
  const row=add('div','','slotPick')
  for(let i=0;i<5;i++){
   const b=document.createElement('button');b.type='button';b.textContent=slotKey(i);b.dataset.packFocus='to'+i
   b.disabled=handsFull();b.classList.toggle('on',i===at);b.setAttribute('aria-label','Put '+entryName(e)+' in slot '+slotKey(i));b.onclick=()=>packMove(e,i);row.append(b)
  }
  if(at>=0){const b=document.createElement('button');b.type='button';b.textContent='Backpack';b.className='wide';b.dataset.packFocus='toBag';b.disabled=handsFull();b.onclick=()=>packMove(e,-1);row.append(b)}
 }
}
function paintPack(info){
 const grid=$('supplyGrid'),row=$('beltEditor'),offset=grid.scrollTop,focus=document.activeElement?.dataset.packFocus
 if(!(typeof packPick==='string'&&packPick.startsWith('make:')&&canCraft(packPick.slice(5)))&&!ownEntry(packPick))packPick=heldEntry()??loadout.find(ownEntry)??null
 if(!ownEntry(packHover))packHover=null
 grid.replaceChildren();row.replaceChildren()
 const part=(title,list,least=0)=>{
  if(!list.length&&!least)return
  const h=document.createElement('h3'),cells=document.createElement('div');h.textContent=title;cells.className='cells'
  cells.append(...list);for(let n=list.length;n<least;n++)cells.append(packCell(null));grid.append(h,cells)
 }
 // Only what you are carrying, and only what is not already in a slot.
 const spare=Object.keys(kitInfo).filter(k=>qty(k)>0&&!loadout.includes(k))
 const guns=Arsenal.list().filter(i=>!loadout.includes(i)).map(i=>packCell(i))
 part('Guns',guns)
 part('Supplies',spare.filter(k=>!bagOnly.has(k)).map(k=>packCell(k)),guns.length?0:8)
 part('Materials and valuables',spare.filter(k=>bagOnly.has(k)).map(k=>packCell(k)))
 if(!craftStory())part('You can craft',Object.keys(craftRecipes).filter(canCraft).map(k=>{
  const b=document.createElement('button');b.type='button';b.className='cell craft';b.dataset.packFocus='make'+k
  b.innerHTML=entryPic(k)+'<span></span><small>+</small>';b.querySelector('span').textContent=kitNames[k]
  b.classList.toggle('picked',packPick==='make:'+k);b.onclick=()=>{packPick='make:'+k;inventoryView()};return b}))
 const knife=document.createElement('div');knife.className='cell fixed'+(weapon===1&&!carrying?' held':'')
 knife.innerHTML='<kbd></kbd>'+$('slot1').querySelector('svg').outerHTML+'<span>Knife</span>';knife.firstChild.textContent=keyName('Digit1')
 row.append(knife,...loadout.map((e,i)=>packCell(ownEntry(e)?e:null,{slot:i})))
 packDetail(info);grid.scrollTop=offset
 if(focus)[...$('inventory').querySelectorAll('[data-pack-focus]')].find(b=>b.dataset.packFocus===focus)?.focus({preventScroll:true})
}

// ---- Settings: everything there is to find --------------------------------
function gunSource(i){
 if(i===0)return 'You start with it.'
 if(gunTier[i]===6)return 'Mythic. The rarest find there is: any crate, stash, cache or supply drop might hold one, hidden stashes most often.'
 if(gunTier[i]===5)return 'Legendary. Very rare: any crate, stash, cache or supply drop might hold one, arms crates and hidden stashes most often.'
 if(i===10)return 'In one of the hidden stashes, under a camouflage net. A stake with red cloth marks each stash.'
 if(i>=7)return 'On the wall of the boss’s tent at '+['Viper Camp','Red Ridge','Black Creek'][i-7]+'. Now and then in a crate elsewhere.'
 return 'At random in bandit camp crates, supply drops, caches, hidden stashes and old lodges.'
}
function paintGuide(){
 prepareKitIcons()
 const list=$('guideList'),run=state!=='menu';list.replaceChildren()
 const part=(title,entries)=>{
  const h=document.createElement('div');h.className='optLabel';h.textContent=title;list.append(h)
  for(const e of entries){
   const own=run&&ownEntry(e),row=document.createElement('div'),text=document.createElement('div'),name=document.createElement('b'),about=document.createElement('p'),tag=document.createElement('span')
   row.className='guideRow'+(run&&!own?' missing':'');row.dataset.guide=e;row.innerHTML='<div class="guidePic"></div>';row.firstChild.innerHTML=entryPic(e);row.firstChild.dataset.tier=isGun(e)?gunTier[e]:''
   name.textContent=entryName(e);about.textContent=isGun(e)?gunCards[e].about+' '+gunSource(e):kitInfo[e][0]
   tag.textContent=!run?'':own?(isGun(e)?'Found':'You have '+qty(e)):isGun(e)?'Not found':'None';text.append(name,about);row.append(text,tag);list.append(row)
  }
 }
 part('Guns',gunIds);part('Supplies',Object.keys(kitInfo).filter(k=>!bagOnly.has(k)))
 part('Materials and valuables',Object.keys(kitInfo).filter(k=>bagOnly.has(k)))
}
$('itemGuide').addEventListener('toggle',()=>{if($('itemGuide').open)paintGuide()})
$('options').addEventListener('close',()=>{$('itemGuide').open=false})
