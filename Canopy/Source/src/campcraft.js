// World resources use stable IDs so both players can interact with the same objects.
const fieldObjects=new Map(),woods=new Map(),cuts=new Map()
const handTool=group(overlay),loadHands=group(overlay),axeArm=group(overlay),fireLight=new T.PointLight(0xff963b,0,5,1.7)
let carrying=null,fieldFocus=null,axeCuff,chopTime=0,loadModel=null,fieldSeq=0,starve=0,flameTemplate,markerTemplate,slotStamp=''
const mySide=()=>basin?.guest?2:1
const fieldTime=()=>basin?.clock??elapsed
// Cache cross sections in model space. Some photogrammetry sets have a
// pivot outside the trunk and several separated stems near walking height.
const barkProfiles=new WeakMap()
function trunkProfile(geometry,height){
 let profiles=barkProfiles.get(geometry)
 if(!profiles)barkProfiles.set(geometry,profiles=new Map())
 let bucket=Math.round(height*2)
 if(profiles.has(bucket))return profiles.get(bucket)
 let pos=geometry.attributes.position,pts=[]
 for(let i=0;i<pos.count;i++){
  let y=pos.getY(i)*bucket*.5
  if(y>.34&&y<1.7)pts.push([pos.getX(i),pos.getZ(i)])
 }
 if(pts.length<4)return [[0,0,.12]]
 function fit(points){
  let x=0,z=0
  for(let p of points){x+=p[0];z+=p[1]}
  x/=points.length;z/=points.length
  let r=points.map(p=>hypot(p[0]-x,p[1]-z)).sort((a,b)=>a-b)
  return [x,z,r[Math.floor(.94*r.length)]]
 }
 let main=fit(pts),profile=[main]
 if(main[2]>.54){
  // Follow the separate buttresses instead of using one impassable disk.
  let centers=Array.from({length:4},(_,i)=>[main[0]+.42*cos(i*PI/2),main[1]+.42*sin(i*PI/2)])
  for(let pass=0;pass<4;pass++){
   let sets=centers.map(()=>[])
   for(let p of pts){
    let minD=Infinity,nearest=0
    for(let i=0;i<centers.length;i++){
     let c=centers[i],d=(c[0]-p[0])**2+(c[1]-p[1])**2
     if(d<minD){minD=d;nearest=i}
    }
    sets[nearest].push(p)
   }
   centers=sets.filter(v=>v.length).map(fit)
  }
  profile=[[main[0],main[1],.25],...centers]
 }
 profiles.set(bucket,profile)
 return profile
}
function registerTree(mesh,index,matrix,tile,kind){
 let e=matrix.elements,x=e[12]+(tile?.cx||0),z=e[14]+(tile?.cz||0)
 let id='t'+x.toFixed(3)+'/'+z.toFixed(3)
 let tree=woods.get(id)
 if(!tree){
  let base=e[13],solid=!tile&&solids.find(o=>o.grove&&!o.treeID&&abs(o.x-x)<.002&&abs(o.z-z)<.002)
  if(!solid){
   solid={x,z,r:.21,bottom:base-.64,top:base+6,grove:!!tile}
   solids.push(solid);if(tile)tile.barriers.push(solid)
  }
  solid.bottom=min(solid.bottom,base-.64)
  solid.top=max(solid.top,base+4)
  solid.treeID=id
  tree={id,type:'tree',position:new V(x,base+1,z),solid,blockers:[solid],top:solid.top,parts:[],tile,fall:cuts.get(id)>=3?1:0}
  woods.set(id,tree)
  if(tile)(tile.ids??=new Set()).add(id)
 }
 if(kind==='trunk'){
  let profile=trunkProfile(mesh.geometry,e[5]),scale=hypot(e[0],e[2])
  for(let [i,[u,v,radius]] of profile.entries()){
   let cx=x+u*e[0]+v*e[8],cz=z+u*e[2]+v*e[10]
   let r=clamp(scale*radius+.035,.16,1.24)
   if(!i){
    Object.assign(tree.solid,{x:cx,z:cz,r})
    tree.offset=new V(cx-x,0,cz-z)
    tree.position.set(cx,stairY(cx,cz)+1,cz)
   }else{
    let lobe={...tree.solid,x:cx,z:cz,r}
    solids.push(lobe);tree.blockers.push(lobe);if(tile)tile.barriers.push(lobe)
   }
  }
 }
 let part={mesh,index,matrix,tree,trunk:kind==='trunk',hi:mesh.geometry}
 tree.parts.push(part)

 return part
}
function fieldGloves(){
 axeCuff=glove(handTool,0,0,0,false,.81)
 addFittedSleeve(axeArm)
 prepareCarryHands()
 handTool.visible=loadHands.visible=axeArm.visible=false
}
function buildField(){
 scene.add(fireLight)
 for(let i=solids.length-1;i>=0;i--)if(solids[i].grove&&!solids[i].treeID)solids.splice(i,1)
 let haft=std(0xc09769,{map:maps.wooden_rough_planks_diff_1k,roughness:.8})
 let axe=artProp(handTool,'hatchet',1.48,0,-.018,0)
 axe.rotation.set(-.16,PI,0)
 flameTemplate=new T.Group()
 artProp(flameTemplate,'stone_fire_pit',.76,0,.094,0)
 for(let i=0;i<4;i++){
  let a=i*1.07
  tube(flameTemplate,lumber,new V(-.29*sin(a),.15+i*.02,-.29*cos(a)),new V(.29*sin(a),.2+i*.018,.29*cos(a)),.051,.046,11)
 }
 let flames=campFlames(flameTemplate)
 let glowSprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff6d1d,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending}))
 glowSprite.position.y=.38;glowSprite.scale.setScalar(1.44);flames.add(glowSprite)
 let spit=group(flameTemplate);spit.name='roast'
 for(let i=0;i<3;i++){
  let a=i*TAU/3
  tube(spit,blackMetal,new V(.38*sin(a),.09,.38*cos(a)),new V(.17*sin(a),.515,.17*cos(a)),.013)
 }
 artProp(spit,'brass_pan_01',2.22,0,.51,0).rotation.y=-1.1
 for(let i=0;i<5;i++)ell(spit,haft,.084*cos(i*2.3),.589,.087*sin(i*2.3),.067,.043,.056)
 spit.visible=false
 markerTemplate=new T.Group()
 ell(markerTemplate,cement,0,.16,-.42,.19,.27,.095)
 ell(markerTemplate,haft,0,.025,0,.29,.09,.58)
 for(let i=3;i<=6;i++){
  let el=document.createElement('div');el.id='slot'+i;el.className='slot';$('slots').append(el)
 }
  resetField()
}
function makeFire(id,p){
 let root=flameTemplate.clone()
 scene.add(root);root.position.copy(p)
 let ring={x:p.x,z:p.z,r:.46,bottom:p.y-.21,top:p.y+.53};solids.push(ring)
 let o={id,ring,root,position:root.position,type:'fire',ash:root.getObjectByName('ash'),flames:root.getObjectByName('flames'),spit:root.getObjectByName('roast'),portions:0,ready:0}
 fieldObjects.set(id,o);return o
}
function discardObject(o,clearing=false){
 if(!clearing&&o.type==="body")wakeStack(o)
 if(o.rings)craftDiscard(o)
 if(o.ring){let i=solids.indexOf(o.ring);if(i>=0)solids.splice(i,1)}
 if(o===carrying)carrying=null
 if(o.type==='fox'||o.type==='bird')o.root.visible=false
 else{
  o.root.removeFromParent()
  if(o.type==='body'){
   o.skeleton?.dispose()
   for(let mat of o.drapeMaterials||[])mat.dispose()
  }
 }
 if(o.type==='limb')freeLimb(o)
 carrySettling.delete(o)
 fieldObjects.delete(o.id)
}
function resetField(){
 craftReset();resetCarry();clearPlacement();placedSeq=0;useFX=null
 cancelChopping()
 if(carrying)releaseLoad(carrying);for(let o of fieldObjects.values())discardObject(o,true)
 for(let id of cuts.keys()){let o=woods.get(id);if(o){o.last=-1;o.fall=0;treePose(o,0)}}
 clearTimber()
 cuts.clear();lastCell='';carrying=fieldFocus=null;chopTime=starve=fieldSeq=0;slotStamp=''
 for(let animal of [...foxes,...flight]){
  let type=animal.root?'fox':'bird',root=animal.root||animal.bird
  root.visible=true
  if(animal.shadow)animal.shadow.visible=true
  animal.cargo={id:type+animal.i,type,animal,root,position:root.position}
  fieldObjects.set(animal.cargo.id,animal.cargo)
 }
 for(let [i,[x,z]] of [[-9.56,13.15],[9.5,11],[-19,-.64],[17.3,-1.41]].entries())
  makeFire('camp'+i,new V(x,stairY(x,z),z))
 fireLight.intensity=fireFlux.value=0;renderer.shadowMap.needsUpdate=true
}
// Snapshot the settled pose. Geometry and textures stay shared, but the bones
// are independent of the actor slot even when the next patrol spawns.
function keepFallen(a){
 let f=a.fall
 if(!f||a.player||a===basinPeer)return
 let p=f.nodes.Hips.p.clone(),id=bodyId(a)
 let root=group(scene);root.position.set(p.x,stairY(p.x,p.z),p.z)
 a.root.updateMatrixWorld(true)
 let skin=S.clone(a.skin),skeleton
 skin.traverse(m=>{if(m.isSkinnedMesh){skeleton??=m.skeleton;m.skeleton=skeleton;m.frustumCulled=false}})
 root.add(skin)
 skin.applyMatrix4(a.root.matrixWorld);skin.position.sub(root.position)
 a.root.visible=false;a.shadow.visible=false;releaseRagdoll(a);a.fall=null
 fieldObjects.set(id,{id,root,type:'body',skeleton,position:root.position,expires:fieldTime()+2*basinCycle})
 drapeSuit(fieldObjects.get(id),a)
 groundBody(fieldObjects.get(id))
 if(basin?.host){sendBasin({t:'field',op:'settle',id,x:p.x,z:p.z,side:1,at:fieldTime()});replicateBody(fieldObjects.get(id))}
}
function fieldHands(dt,bob,breath,dip){
 let k=belt[weapon-3]
 handTool.visible=axeArm.visible=!carrying&&k==='axe'&&qty(k)>0&&!placement
 if(handTool.visible){
  forestryHands(bob,breath,dip)
 }
 paintLoad(dt,bob,breath)
}
function fieldHud(){
 placementPrompt()
 woodHud()
 let food=Math.ceil(hunger)
 setText('fed',food);$('foodRail').style.width=food+'%';$('foodRail').style.background=food<=20?'#ff6337':'#e8ae52'
 let stamp=belt.map(k=>k+qty(k)).join('/')+keyName('Digit1')+[2,3,4,5,6].map(i=>keyName('Digit'+i)).join()
 if(stamp!==slotStamp){
  slotStamp=stamp
  for(let i=1;i<=6;i++){
   let el=$('slot'+i),k=belt[i-3]
   if(k){el.innerHTML='<span></span>'+icon(k)+'<small>'+qty(k)+'</small>';el.classList.toggle('depleted',!qty(k))}
   el.firstChild.textContent=keyName('Digit'+i)
  }
 }
 for(let i=0;i<=6;i++)$('slot'+i).classList.toggle('active',!carrying&&weapon===i&&!(i===2&&compactActive))
 if(weapon>2||carrying||useFX){
  setText('ammo','');setText('ammoLabel','')
  setText('weaponLabel',carrying?'CARRYING  /  '+(carrying.type==='fox'?'FOX':carrying.type==='limb'?carrying.part.name.toUpperCase()+'  /  '+keyName('Mouse0')+'  THROW':carrying.villager?carrying.villager.toUpperCase():'PATROL'):kitNames[useFX?.kind||belt[weapon-3]].toUpperCase()+'  /  '+keyName('Mouse0'))
 }
}

function inReach(point,radius,tree=false){
 let dir=point.clone().sub(camera.position),d=dir.length()
 if(d>radius)return Infinity
 dir.normalize()
 let alignment=dir.dot(forward())
 if(alignment<(tree?.55:-.08)||wallRay(camera.position,dir,d)<d-.19)return Infinity
 return d*(1.5-alignment)
}
function fieldPrompt(){
 let best=nearItem&&!carrying?inReach(nearItem.g.position,2.6):Infinity
 fieldFocus=null
 function consider(o,r){
  let score=o.type==='stored'?storedReach(o,r):inReach(o.position,r,o.type==='tree')
  if(score<best){best=score;fieldFocus=o}
 }
 for(let o of fieldObjects.values()){
  if(o.owner||o.type==='marker'||carrying&&o.type!=='fire'||o.type==='limb'&&(o.flight||prefs.effects<2))continue
  if(o.animal&&(o.animal.alive||!(o.animal.landed||o.animal.settled)))continue
  consider(o,2.95)
 }
 if(!carrying&&belt[weapon-3]==='axe')for(let tree of woods.values())
  if(!tree.fall&&abs(tree.position.x-camera.position.x)<2.5&&abs(tree.position.z-camera.position.z)<2.5)consider(tree,2.55)
 let o=fieldFocus,text='',key='KeyE',x=keyName('KeyX')
 if(o?.type==='fire'){
  let secs=Math.ceil(o.ready-fieldTime())
  if(o.portions)text=secs>0?'Cooking  ·  '+secs+'s':'Collect roast ×'+o.portions
  else if(carrying)text=carrying.type==='body'||carrying.type==='limb'?'Burn remains':'Cook fox  ·  4 servings'
  else if(stock.bird)text='Cook bird  ·  1 serving     /     '+x+'  Pack fire'
  else if(stock.fish)text='Cook fish  ·  2 servings     /     '+x+'  Pack fire'
  else{text='Pack campfire';key='KeyX'}
 }else if(carrying){
  key='KeyX';text=carrying.type==='limb'?'Drop '+carrying.part.name+'    /    '+keyName('Mouse0')+'  Throw    /    Fire to burn':'Drop '+(carrying.type==='fox'?'fox  ·  Bring to a fire':(carrying.villager||'patrol')+'    /    '+keyName('KeyB')+'  Bury    /    Fire to burn')
 }else if(o?.type==='tree'){key='Mouse0';text='Chop  ·  '+(cuts.get(o.id)||0)+' / 3'}
 else if(o?.type==='stored')text='Take '+kitNames[o.kind]
 else if(o)text=o.type==='fox'?'Carry fox':o.type==='bird'?'Store game bird':o.type==='limb'?'Pick up '+o.part.name:'Carry '+(o.villager||'fallen patrol')
 else if(nearItem)text='Take '+kitNames[nearItem.kind]
 else if(belt[weapon-3]==='fire'&&stock.fire){key='Mouse0';text='Place campfire'}
 if(!carrying){let cue=craftPrompt(o);if(cue)[key,text]=cue}
 $('pick').hidden=!text||o?.type==='tree'||!!cutting;setText('interactKey',keyName(key));setText('pickName',text)
}
function fieldAction(){
 if(meleeFX||basin?.paused)return
 fieldPrompt()
 let o=fieldFocus
 if(o?.type==='fire'){
  if(o.portions){if(carrying)return toast('Drop your load first');return requestField('collect',o)}
  if(carrying?.type==='body'||carrying?.type==='limb')return requestField('burn',carrying,o.id)
  if(carrying||stock.bird)return requestField(carrying?'large':'small',o)
  if(stock.fish)return requestField('small',o,'fish')
  return requestField('pack',o)
 }
 if(carrying)return
 if(o?.type==='stored')return requestField('retrieve',o)
 if(craftBuilt.includes(o?.type))return craftTouch('collect',o)
 if(o&&o.type!=='tree')return requestField('lift',o)
 takeItem()
}
function fieldDrop(){
 if(basin?.paused||meleeFX)return
 if(carrying)return requestField('drop',carrying)
 fieldPrompt()
 if(fieldFocus?.type==='fire')requestField('pack',fieldFocus)
 else if(craftBuilt.includes(fieldFocus?.type))craftTouch('pack',fieldFocus)
}
function fieldUse(){
 if(carrying){tossLimb();return}
 let k=belt[weapon-3]
 if(!qty(k))return toast('No '+kitNames[k]+' left')
 if(craftKinds.has(k))return craftAction(k)
 if(k==='axe'){
  fieldPrompt()
  if(fieldFocus?.type!=='tree')return toast('Stand close and face a tree')
  startChopping(fieldFocus)
 }else if(k==='fire')requestField('place')
 else{fireWait=.32;useStored(k)}
}
function requestField(op,o,other){
 if(op==='place'&&!stock.fire||op==='small'&&!(other==='fish'?stock.fish:stock.bird))return
 let p=player.root.position,x=p.x-1.46*sin(yaw),z=p.z-1.46*cos(yaw)
 let msg={t:'order',op,id:o?.id,other,x,z}
 if(basin?.guest){if(!basin.pendingField||performance.now()-basin.pendingField>2500||op==='drop'){basin.pendingField=performance.now();sendBasin(msg)}}
 else authorizeField(msg,1)
}
function handleField(m){
 if(m.t==='order'&&basin.host)authorizeField(m,2)
 if(m.t==='field'&&basin.guest){
  if(m.side===2)basin.pendingField=false
  if(m.error){if(typeof m.error==='string')toast(m.error.slice(0,80));return}
  if(![1,2].includes(m.side)||typeof m.id!=='string'||m.id.length>60||![m.x,m.z,m.at].every(n=>Number.isFinite(n)&&abs(n)<1e6))return
  const key=[m.id,m.side,m.op,m.at].join('|')
  let seen=basin.seenField??=new Set()
  if(seen.has(key))return
  seen.add(key);if(seen.size>384)seen.delete(seen.values().next().value)
  if(m.op==='stores'&&Array.isArray(m.items)){for(let item of m.items.slice(0,20))if(item)placedObject(item);return}
  if(m.op==='pose'){restoreBody(m.record);return}
  if(m.op==='store'||m.op==='retrieve'){applyPlaced(m);return}
  applyField(m)
 }
}
function authorizeField(m,side){
 if(m.op==='toss')return authorizeToss(m,side)
 let actor=side===1?player:basinPeer,p=actor.root.position
 let {op,id,other,x,z}=m
 let fail=(error='Out of reach')=>side===1?toast(error):sendBasin({t:'field',side,error})
 if(!Number.isFinite(x)||!Number.isFinite(z)||hypot(x-p.x,z-p.z)>3.5||actor.hp<=0&&op!=='drop')return fail()
 if(typeof id!=='string'||id.length>60)id=''
 let o=op==='chop'?woods.get(id):fieldObjects.get(id)
 let load=Array.from(fieldObjects.values()).find(a=>a.owner===side)
 let at=fieldTime()
 if(op==="store"||op==="retrieve")return placeOrder(m,side,actor,load,fail)
 if(op==='place'&&Array.from(fieldObjects.values()).filter(f=>f.type==='fire').length>=32)return fail('Pack an existing fire first')
 if(op==='place'||op==='drop'||op==='bury'){
  let to=new V(x,stairY(x,z),z),dir=to.clone().sub(p);dir.y=0
  let blocked=wallRay(p.clone().addScaledVector(upAxis,.65),dir.clone().normalize(),dir.length())<dir.length()-.01||
    solids.some(s=>s.top>to.y&&hypot(x-s.x,z-s.z)<s.r+.38)||abs(to.y-p.y)>.85||to.y<.02
  if(op==='place'){
   if(load||blocked||deckHeight(x,z)!==undefined||Array.from(fieldObjects.values()).some(a=>a.type==='fire'&&a.position.distanceTo(to)<1.1))return fail('Find clear, level ground')
   id='placed'+(++fieldSeq)
  }else{
   if(!o||o!==load||op==='bury'&&o.type!=='body')return fail()
   if(blocked){x=p.x;z=p.z}
  }
 }else if(op==='burn'){
  let fire=fieldObjects.get(other)
  if(!o||o!==load||!['body','limb'].includes(o.type)||fire?.type!=='fire'||fire.portions||fire.position.distanceTo(p)>3.4)return fail()
 }else{
  if(!o||o.owner||o.position.distanceTo(p)>(op==='hunt'?90:3.6))return fail()
  if(op==='hunt'){
   if(!o.animal?.alive)return fail()
   x=o.position.x;z=o.position.z
  }else if(op==='chop'){
   if(load||o.fall||at-(o.last??-1)<.34)return fail()
   o.last=at;x=p.x;z=p.z
  }else if(op==='lift'){
   if(load||!['fox','bird','body','limb'].includes(o.type)||o.flight||o.animal&&(o.animal.alive||!(o.animal.landed||o.animal.settled)))return fail()
  }else if(o.type==='fire'){
   if(op==='collect'){if(load||!o.portions||at<o.ready)return fail('Still cooking')}
   else if(o.portions)return fail('Collect the food first')
   else if(op==='large'){if(load?.type!=='fox')return fail()}
   else if(!['pack','small'].includes(op)||load)return fail()
  }else return fail()
 }
 let msg={t:'field',op,id,x,z,side,at,load:load?.id}
 if(op==='small'&&other==='fish')msg.dish='fish'
 if(op==='drop'){
  let site=carrySite(actor,new V(x,0,z),o)
  msg.x=site.x;msg.z=site.z;msg.bearing=site.bearing
 }
 if(op==='chop')msg.count=(cuts.get(id)||0)+1
 applyField(msg);sendBasin(msg)
}
function releaseLoad(o){
 carrySettling.delete(o)
 if(o.rest)o.root.rotation.copy(o.rest)
 if(o.animal?.shadow)o.animal.shadow.visible=true
 if(carrying===o){
  carrying=null
  if(loadModel===o){o.root.removeFromParent();scene.add(o.root);o.root.rotation.copy(o.rest);o.root.scale.setScalar(1);loadModel=null}
 }
 o.owner=0;o.root.visible=true;o.root.position.copy(o.position);o.position=o.root.position
}
function applyField({op,id,x,z,side,at,load,count,bearing,dish,quiet=false}){
 let mine=side===mySide(),o=fieldObjects.get(id)
 let say=t=>{if(mine)toast(t)}
 let groundPos=()=>new V(x,stairY(x,z),z)
 if(op==='place'){
  if(o)return
  makeFire(id,groundPos());if(mine){stock.fire=max(0,stock.fire-1);playItemUse('fire')};say('Fire lit');return
 }
 if(op==='chop'){
  let tree=woods.get(id),old=cuts.get(id)||0,n=count??old+1
  if(!Number.isInteger(n)||n>3||n<=old)return
  cuts.set(id,n);treeHistory.set(id,{x,z,at,count:n})
  if(tree)cutTimber(tree,n,x,z,mine,quiet,at)
  if(n===3&&mine&&!quiet){stock.wood+=3;say('Firewood +3  /  Craft a fire in your pack')}
  return
 }
 if(op==='settle'&&basin?.guest){
  let a=everybody().slice(1).find(a=>bodyId(a)===id)
  if(!a||a.hp>0)return
  if(a.fall){for(let n=0;n<200&&a.fall.time<3.85;n++)poseFall(a,.02);keepFallen(a)}
  let body=fieldObjects.get(id)
  if(body?.type==='body'){body.position.copy(groundPos());groundBody(body);body.expires=at+2*basinCycle}
  return
 }
 if(!o)return
 if(op==='toss'){
  if(o.type==='limb'&&validToss(arguments[0]))applyToss(o,new V().fromArray(arguments[0].p),new V().fromArray(arguments[0].v))
  return
 }
 if(op==='rest'){
  if(o.type==='limb'&&!o.owner&&basin?.guest){
   const y=arguments[0].y
   o.flight=null;o.root.position.set(x,Number.isFinite(y)&&abs(y)<1e4?y:solidY(x,z)+o.r*.92,z);layLimb(o,1)
  }
  return
 }
 if(op==='hunt'&&o.animal?.alive){
  if(o.type==='fox'){o.position.copy(groundPos());hitFox(o.animal,o.position.clone())}
  else if(o.type==='bird')birdFall(o.animal,o.position.clone())
 }else if(op==='lift'){
  if(o.owner)return
  if(o.type==='bird'){if(mine)stock.bird++;discardObject(o);say('Game bird stored  /  Cook at a fire')}
  else{
   o.owner=side
   prepareLift(o)
   if(mine){carrying=o;sanitize();zoom=reload=0;inspection=0}
  }
 }else if(op==='drop'){
  let handoff=captureLoad(o,mine)
  releaseLoad(o);beginSetDown(o,groundPos(),mine,bearing,handoff)
 }else if(op==='burn'||op==='bury'){
  releaseLoad(o);discardObject(o)
  if(op==='bury'){
   let root=markerTemplate.clone();root.position.copy(groundPos());scene.add(root)
   fieldObjects.set(id,{type:'marker',id,root,position:root.position,expires:at+2*basinCycle})
   say((o.villager||'Patrol')+' buried')
  }else say('Remains burned')
 }else if(op==='pack'&&o.type==='fire'){
  if(mine)stock.fire++
  discardObject(o);say('Campfire packed')
 }else if(op==='small'||op==='large'){
  if(o.type!=='fire')return
  if(op==='large'){
   let fox=fieldObjects.get(load);if(!fox)return
   releaseLoad(fox);discardObject(fox)
  }else if(mine){if(dish==='fish')stock.fish=max(0,stock.fish-1);else stock.bird=max(0,stock.bird-1)}
  o.portions=op==='large'?4:dish==='fish'?2:1;o.ready=at+(o.portions===4?18:8);o.spit.visible=true
  say('Cooking  /  '+o.portions+' serving'+(o.portions>1?'s':''))
 }else if(op==='collect'&&o.type==='fire'){
  if(mine)stock.meal+=o.portions
  say('Roast +'+o.portions);o.portions=0;o.spit.visible=false
 }
 if(mine&&state==='pack')inventoryView()
}
function stepField(dt){
 stepPlacement(dt)
 if(useFX&&(useFX.age+=dt)>=useFX.duration)useFX=null
 let time=fieldTime();flameClock.value=time;fireScreenHeight.value=film.height*.53
 advanceChopping(dt)
 if(basin&&!collapse&&player.hp>0){
  let old=hunger
  hunger=max(0,hunger-dt*craftHunger()*(.107+.009*player.vel.length()))
  if(old>20&&hunger<=20)toast('Hungry  /  Eat to regain health')
  if(hunger<=0){
   starve+=dt
   if(starve>=3){starve-=3;damage(player,3,null,null,null,'hunger');toast('Starving  /  Eat food')}
  }else starve=0
 }
 tickTimber(dt)
 let nearest=Infinity
 for(let o of fieldObjects.values()){
  if(o.owner)continue
  if(o.expires<=time){discardObject(o);continue}
  if(o.type==='bird'||o.type==='fox')continue
  let d=o.position.distanceToSquared(camera.position)
  o.root.visible=d<(o.type==='body'?22*22:35*35)&&(o.type!=='limb'||prefs.effects>1)
  if(o.fabric&&o.root.visible)moveDrape(o,dt)
  if(o.type!=='fire'||!o.root.visible)continue
  o.ash.visible=d<(prefs.detail?196:81)
  o.flames.scale.y=.98+.055*sin(13*time+o.position.x)+.038*sin(29*time)
  if(o.portions)o.spit.rotation.x=.045*sin(now*2)
  if(d<nearest){nearest=d;fireLight.position.copy(o.position);fireLight.position.y+=.55}
 }
 hearthFeedback(nearest,time)
 stepGibs(dt)
 craftStep(dt)
 stepCarry(dt)
 if(typeof stepTossedProps==='function')stepTossedProps(dt)
}
