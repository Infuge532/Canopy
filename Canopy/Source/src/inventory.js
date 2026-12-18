const packIcons={
aid:'<rect x="7" y="19" width="66" height="47" rx="9" fill="#767e58"/><path d="M7 39H73M13 20V65M66 20V65" stroke="#353d30" stroke-width="4"/><rect x="24" y="26" width="32" height="30" rx="3" fill="#ddd4ae"/><path d="M37 30H43V38H51V44H43V52H37V44H29V38H37Z" fill="#a44930"/>',
armor:'<path d="M16 8L29 7Q40 31 51 7L64 8L60 27L71 36L68 70H12L9 36L20 27Z" fill="#767963"/><path d="M15 44H65M15 53H65M15 62H65M21 9V25M59 9V25" stroke-width="6" stroke="#414936"/><rect x="25" y="26" width="30" height="11" fill="#b2a174"/><path d="M24 40V67M40 40V67M56 40V67" stroke="#a09e78" stroke-width="3"/>',
water:'<rect x="30" y="6" width="20" height="13" rx="3" fill="#949589"/><path d="M31 19C18 21 15 29 15 41V58Q15 70 40 70T65 58V41Q65 21 49 19Z" fill="#6a7551"/><path d="M24 38Q24 29 31 27" stroke="#a6af89" stroke-width="4" fill="none"/><path d="M14 42H66V53H14Z" fill="#b7a777"/><rect x="33" y="41" width="14" height="14" rx="2" fill="#44483b"/>',
chart:'<path d="M5 20L27 12L51 20L75 11V60L51 69L27 61L5 69Z" fill="#cfbd8c"/><path d="M27 12V61L51 69V20Z" fill="#b3a273"/><path d="M11 26Q62 22 31 46T73 55" fill="none" stroke="#507570" stroke-width="4"/><path d="M55 28L65 38M55 38L65 28" stroke="#99412b" stroke-width="4"/>'}
Object.assign(packIcons,{
 axe:'<path d="M20 75L43 11" stroke="#c49161" stroke-width="9"/><path fill="#b4bcb1" d="M24 6L68 19Q70 34 57 44L44 27L20 20Z"/>',
 fire:'<path fill="#ff7f3d" d="M25 61Q6 49 26 26L30 35Q44 18 38 4Q55 13 54 32L62 24Q75 51 52 61Z"/><path fill="#ffe6a6" d="M33 59Q27 50 44 34Q40 44 51 49L47 59Z"/><path d="M11 70L69 60M11 60L69 70" stroke="#bc9365" stroke-width="6"/>',
 can:'<rect x="17" y="15" width="46" height="54" rx="7" fill="#bb552c"/><path d="M16 17H64M16 66H64" stroke="#bbbca7" stroke-width="6"/><path d="M17 32H63V50H17Z" fill="#e9d8ae"/><ellipse cx="40" cy="13" rx="23" ry="6" fill="#979c91"/>',
 fruit:'<circle cx="30" cy="46" r="22" fill="#c44c2a"/><circle cx="54" cy="49" r="18" fill="#df853c"/><path fill="#92a154" d="M29 27Q11 28 14 7Q35 8 29 27Q33 6 61 13Q50 31 29 27"/>',
 bird:'<path fill="#829e9f" d="M9 67L26 42Q25 6 53 20L62 29L75 35L62 39Q58 60 30 56Z"/><circle cx="50" cy="28" r="3" fill="#16211f"/>',
 meal:'<path d="M17 26L60 65" stroke="#f4dfb6" stroke-width="13"/><ellipse cx="46" cy="43" rx="25" ry="20" transform="rotate(40 46 43)" fill="#b56538"/><path d="M33 32L43 26M40 41L53 33M49 50L62 43" stroke="#623c24" stroke-width="4"/>',
 wood:'<path d="M16 59L51 20M35 67L68 31" stroke="#ae784e" stroke-width="18"/><path d="M16 59L17 58M35 67L36 66" stroke-linecap="round" stroke="#f0d49d" stroke-width="16"/>'
})
Object.assign(kitNames,{badge:'Relay insignia',lamp:'Field light',ration:'Trail mix',axe:'Wood axe',fire:'Campfire',can:'Canned beans',fruit:'Wild fruit',meal:'Roast',bird:'Game bird',wood:'Firewood'})
const kitInfo={
 badge:['Gold border for your navigation display.','Wear'],lamp:['Hands-free light for evening patrols.','Switch on'],ration:['Restores 25 hunger.','Eat'],
 axe:['Face a tree and chop three times.'],fire:['Place on open ground. Pack it up when empty.'],
 can:['Restores 38 hunger.','Eat'],fruit:['Restores 18 hunger.','Eat'],meal:['Restores 50 hunger.','Eat'],
 aid:['Restores 45 health.','Use'],armor:['Adds 60 protection.','Wear'],water:['Faster recovery for 75 seconds.','Drink'],
 chart:['Reveals patrols for 120 seconds.','Read'],bird:['Cook at a campfire for one serving.'],wood:['Three logs make a portable campfire.','Craft']}
const stock={},belt=['axe','fire','can','aid']
let returnPaused=false,hunger=85,editSlot=-1
const qty=k=>k==='aid'?dressings:stock[k]||0
const kitPhotos={}
const icon=k=>kitPhotos[k]?'<img class="kitPhoto" alt="" src="'+kitPhotos[k]+'">':'<svg viewBox="0 0 80 80" aria-hidden="true">'+packIcons[k]+'</svg>'
// Shoot a transparent thumbnail once per prop, with the live geometry and textures.
// All transforms apply to clones. The field renderer resumes on its previous target.
 function packSubject(k){
  if(k==='axe')return campArt.hatchet.clone()
  if(k==='fire'){
   let g=flameTemplate.clone()
   g.getObjectByName('roast')?.removeFromParent()
   g.traverse(o=>{if(o.isSprite)o.visible=false})
   return g
  }
  if(k==='meal'){
   let g=flameTemplate.getObjectByName('roast').clone()
   g.children.slice(0,3).forEach(o=>o.removeFromParent())
   return g
  }
  if(k==='bird')return S.clone(flight[0].bird)
  if(k==='wood'){
   let geometry=scanGeo.dead_tree_trunk_02[0],source=[...batches.keys()].find(b=>b.geo===geometry)
   let stack=new T.Group()
   for(let i=0;i<3;i++){
    let piece=new T.Mesh(geometry,source.mat)
    piece.position.set(i*.16,i===2?.47:0,i===0?-.29:.29);piece.rotation.y=i*.13;stack.add(piece)
   }
   return stack
  }
  if(craftKinds.has(k))return craftModel(k)
  let g=gear.find(o=>o.kind===k)?.g.clone()
  if(g)for(let child of g.children)child.visible=true
  return g
 }
 const packAngles={armor:[1.15,.07,-.15],water:[.16,.29,.1],axe:[.08,-1.22,-.64],chart:[.99,-.22,.04],aid:[.65,.38,-.08],bird:[.23,1.24,.22],meal:[.89,.26,-.2],wood:[.54,-.61,.25],fire:[.32,-.2,0],can:[.24,-.12,.12]}
function prepareKitIcons(){
 if(Object.keys(kitPhotos).length)return
 const size=160,studio=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.01,50)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 const pixels=new Uint8Array(size*size*4),img=ctx.createImageData(size,size)
 const target=new T.WebGLRenderTarget(size,size,{colorSpace:T.SRGBColorSpace})
 const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),clear=renderer.getClearColor(new T.Color()),shadows=renderer.shadowMap.enabled
 const light=(c,p,x,y,z)=>{let l=new T.DirectionalLight(c,p);l.position.set(x,y,z);studio.add(l)}
 studio.environment=scene.environment;studio.environmentIntensity=.65
 studio.add(new T.HemisphereLight(0xe4f2ff,0xd6ba99,1.2))
 light(0xffe3bc,3.3,-3,5,4);light(0x99d8ff,4,3,3,-2)
 lens.position.z=12
 try{
  renderer.shadowMap.enabled=false;renderer.setRenderTarget(target);renderer.setClearColor(0,0)
  let frame=group(studio),pivot=group(frame)
  for(let k of Object.keys(kitInfo)){
   try{
    let g=packSubject(k);if(!g)continue
    g.visible=true;g.position.set(0,0,0);g.rotation.set(0,0,0)
    frame.position.set(0,0,0);pivot.clear();pivot.add(g)
    pivot.rotation.set(...(packAngles[k]||[.4,.36,-.08]),'ZXY')
    frame.updateMatrixWorld(true);let bounds=new T.Box3().setFromObject(pivot,true),dims=bounds.getSize(new V())
    frame.position.copy(bounds.getCenter(new V())).negate()
    lens.zoom=1.82/max(dims.x,dims.y,.001);lens.updateProjectionMatrix()
    renderer.clear();renderer.render(studio,lens)
    renderer.readRenderTargetPixels(target,0,0,size,size,pixels)
    for(let y=0;y<size;y++)img.data.set(pixels.subarray(y*size*4,(y+1)*size*4),(size-y-1)*size*4)
    if(k==='fire')for(let i=0;i<img.data.length;i+=4)img.data[i+3]=max(img.data[i+3],img.data[i])
    if(!pixels.some((v,i)=>i%4===3&&v>120))continue;ctx.putImageData(img,0,0);kitPhotos[k]=canvas.toDataURL('image/png')
   }catch(e){console.warn('Using field symbol for '+k,e)}
  }
 }finally{
  renderer.setRenderTarget(prev);renderer.setClearColor(clear,alpha);renderer.shadowMap.enabled=shadows
  target.dispose();slotStamp=''
 }
}
function stockReset(){
 for(let k in kitInfo)stock[k]=0
 Object.assign(stock,{axe:1,fire:1,can:1})
 belt.splice(0,4,'axe','fire','can','aid')
 hunger=85;editSlot=-1;$('inventory').hidden=true
 toggleBadge(false);lampOn=false;resetField()
}
function storeItem(k){
 if(k==='aid')dressings++;else stock[k]++
 return kitNames[k]+'   /   '+keyName('KeyI')+' for inventory'
}
function canUse(k){
 return qty(k)>0&&(!['meal','can','fruit','ration'].includes(k)||hunger<100)&&
 (k!=='aid'||player.hp<100)&&(k!=='armor'||guard<60)&&(k!=='wood'||stock.wood>=3)&&!craftBlocked(k)
}
function useStored(k){
 if(carrying||collapse||player.hp<=0)return
 if(!canUse(k)){toast(!qty(k)?'Out of '+kitNames[k]:craftKinds.has(k)?craftBlocked(k):k==='wood'?'Requires 3 logs':k==='aid'?'Health full':k==='armor'?'Already protected':'Already full');return}
 if(craftKinds.has(k))return craftUse(k)
 if(k==='aid')useAid()
 else{
  if(k==='badge'){toggleBadge(!badgeOn)}
  else if(k==='lamp'){lampOn=!lampOn;roomSound(camera.position,'stop')}
  else if(k==='wood'){stock.wood-=3;stock.fire++;toast('Campfire crafted')}
  else if(kitInfo[k][1]){
   stock[k]--
   if(k==='armor'){guard=60;craftState.vest=true}
   else if(k==='water')boost+=75
   else if(k==='chart')intel+=120
   else {hunger=min(100,hunger+({can:38,fruit:18,meal:50,ration:25})[k]);if(Campaign.active)Campaign.current.stats.food++}
   toast(kitNames[k]+'   /   '+(qty(k)||'None')+' left')
  }else return
  tone(553,652,.09,.09)
 }
 if(k!=='badge'&&k!=='lamp')playItemUse(k)
 if(state==='pack')inventoryView(k)
}
function assignItem(k){
 if(carrying||meleeFX?.held)return
 let old=belt.indexOf(k),i=editSlot
 if(i<0)i=old>=0?old:weapon>2?weapon-3:3
 if(old>=0)belt[old]=belt[i]
 cancelChopping();belt[i]=k;editSlot=-1;equip(i+3);inventoryView(k)
}
function inventoryView(changed){
 let info={aid:player.hp>=100?'Health full':'',water:boost?Math.ceil(boost)+'s active':'',chart:intel?Math.ceil(intel)+'s active':'',armor:guard?Math.ceil(guard)+' protection':'',...craftInfo()}
 for(let [id,value] of [['kitHealth',player.hp],['kitFood',hunger]]){
  setText(id,Math.ceil(value)+' / 100')
  $(id).parentNode.style.setProperty('--fill',value+'%')
  $(id).parentNode.classList.toggle('low',value<=20)
 }
 let editor=$('beltEditor'),grid=$('supplyGrid'),offset=grid.scrollTop
 let focus=document.activeElement?.dataset.packFocus
 grid.replaceChildren();editor.replaceChildren()
 let note=document.createElement('div')
 note.setAttribute('aria-live','polite')
 note.textContent=carrying?'Hands full · Drop your load before equipping':editSlot<0?'Select a quick slot, then choose Equip':'Equipping to slot '+keyName('Digit'+(editSlot+3))
 editor.append(note)
 belt.forEach((k,i)=>{
  let b=document.createElement('button');b.className=(editSlot===i||editSlot<0&&weapon===i+3)?'selected':''
  b.innerHTML='<kbd></kbd>'+icon(k)+'<span></span><small></small>'
  b.querySelector('kbd').textContent=keyName('Digit'+(i+3))
  b.querySelector('span').textContent=kitNames[k]
  b.querySelector('small').textContent='×'+qty(k)
  b.classList.toggle('empty',!qty(k));b.disabled=!!carrying
  b.setAttribute('aria-pressed',String(editSlot===i));b.dataset.packFocus='slot'+i
  b.onclick=()=>{editSlot=i===editSlot?-1:i;inventoryView()};editor.append(b)
 })
 for(let k in kitInfo){
  let count=qty(k),slot=belt.indexOf(k)
  if(!count&&craftKinds.has(k)&&craftStory())continue
  let row=document.createElement('div')
  row.dataset.item=k
  row.className='kitRow'+(!count?' empty':'')+(slot>=0&&weapon===slot+3?' current':'')
  row.innerHTML=icon(k)+'<div><h3>'+kitNames[k]+'</h3><p>'+kitInfo[k][0]+'</p><div class="kitTag"></div></div><aside></aside>'
  row.querySelector('.kitTag').textContent=[count+' stored',slot>=0?'Slot '+keyName('Digit'+(slot+3)):'',info[k]].filter(Boolean).join(' / ')
  function button(label,disabled,fn){let b=document.createElement('button');b.textContent=label;b.dataset.packFocus=k+row.lastChild.childElementCount;b.disabled=!!(disabled||carrying||meleeFX?.held);b.onclick=fn;row.lastChild.append(b)}
  if(craftRecipes[k])button('Craft',!canCraft(k),()=>craftMake(k))
  if(!['wood','bird','lamp','badge','herb','fish','cloak','tags','lighter','watch'].includes(k))button(slot>=0&&weapon===slot+3&&editSlot<0?'Active':'Equip',!count,()=>assignItem(k))
  button('Inspect',false,()=>inspectPack(k))
  if(typeof placeableItem==='function'&&placeableItem(k))button('Place',!count||!!carrying,()=>{returnPaused=false;closeInventory();beginPlacement(k)})
  if(kitInfo[k][1])button(k==='badge'&&badgeOn||k==='cloak'&&craftState.cloak?'Remove':k==='lamp'&&lampOn?'Switch off':kitInfo[k][1],!canUse(k),()=>useStored(k))
  grid.append(row)
  if(k===changed)row.animate([{backgroundColor:'#d3b87748'},{backgroundColor:'transparent'}],{duration:500})
 }

 grid.scrollTop=offset
 if(focus)Array.from($('inventory').querySelectorAll('[data-pack-focus]')).find(b=>b.dataset.packFocus===focus)?.focus({preventScroll:true})
let nearest=gear.filter(o=>o.g.visible).sort((a,b)=>a.g.position.distanceTo(camera.position)-b.g.position.distanceTo(camera.position))[0]
$('grab').hidden=!nearItem
if(nearItem)setText('grab','Take '+kitNames[nearItem.kind])
let help=basin?'Supplies return at dawn.':'All supplies collected. Reset to restock.'
if(nearest){
let p=nearest.g.position,dx=p.x-camera.position.x,dz=p.z-camera.position.z
let dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(dx,-dz)*4/PI)+8)%8]
help=nearItem?'Within reach   /   '+kitNames[nearItem.kind]:'Nearest   /   '+kitNames[nearest.kind]+'   ·   '+Math.ceil(hypot(dx,dz))+' m '+dir+(locationName(p.x,p.z)?'   ·   '+locationName(p.x,p.z):'')}
setText('bagHelp',help+(nearest?'   ·   '+keyName('KeyE')+' to collect':''))
setText('backPlay',returnPaused?'Back to pause':'Resume')
if(changed)revealKitRow(changed)}
function revealKitRow(k){
 let row=Array.from($('supplyGrid').children).find(o=>o.dataset.item===k)
 row?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function openInventory(){
 prepareKitIcons()
if(bearGrip||collapse||!['play','paused'].includes(state))return
returnPaused=state==='paused';state='pack';sanitize();captured=false
if(document.pointerLockElement)document.exitPointerLock()
$('view').style.cursor='';$('menu').hidden=true;$('hud').hidden=true
editSlot=-1;inventoryView();$('inventory').hidden=false;$('supplyGrid').scrollTop=0;revealKitRow(belt[weapon-3]);$('backPlay').focus({preventScroll:true})}
function closeInventory(){
 if(typeof closeInspect==='function')closeInspect()
if(state!=='pack')return
$('inventory').hidden=true
if(returnPaused)showMenu('paused')
else requestPlay(false)}
$('inventoryButton').onclick=$('bagKey').onclick=openInventory
$('bagBack').onclick=$('backPlay').onclick=closeInventory
$('grab').onclick=()=>{let k=nearItem?.kind;takeItem();inventoryView(k)}
