let entrance=0,patrols=true,activePatrols=true
$('mode').onclick=()=>{
patrols=!patrols;setText('mode',patrols?'Patrols on':'Explore only')
if(state==='menu')setText('brief',patrols?'Explore the cabins, stockades and trenches. Watch for patrols.':'Explore without military patrols. Watch for bears in the woods.')
else setText('msg','Mode applies on the next reset.')}

const entries=[['Temple Trail',-8.15,15.7,.045,.087],['River Basin',-4,11,-.32,.02],['Field Station',-17,14.4,0,-.072],['West Trench',cutX(ditches[0],12.7),12.7,.06,-.32],['West Stockade',-17,-.71,0,-.08],['Survey Cabin',15,-1.57,0,-.08],['East Stockade',15,14.4,0,-.07],['East Trench',cutX(ditches[1],12.7),12.7,-.14,-.32],['Palm Relay',18,28.34,0,-.01],['Fern Annex',-18,28.34,0,-.01],...wildSites.map(s=>[s.name,s.x,s.z+4.1,0,.035]),...villages.map(t=>[t.name,t.x,t.z+3.6,0,-.036]),['Bear Trail',77,78,0,-.062]]
const startPos=()=>entries[entrance].slice(1,3)
function lookStart(){yaw=entries[entrance][3];pitch=entries[entrance][4]}
$('entry').onclick=e=>{
entrance=(entrance+(e?.shiftKey?entries.length-1:1))%entries.length
refreshWorld=true;setText('entryNo',String(entrance+1).padStart(2,'0')+' / '+entries.length);setText('entry',entries[entrance][0].toUpperCase()+'   ⇄')
if(state=='menu'){overlay.visible=!lobbyIsOpen();lookStart();place(player,...startPos());updatePlayer(0)}
else setText('msg','Next reset starts at '+entries[entrance][0]+'.')}
let inspection=0,inspectWeight=0,swayX=0,swayY=0,tilt=0,runWeight=0,hideHUD=false
let state='menu',yaw=-.32,pitch=0,weapon=2,ammo=30,zoom=0,aim=false,shoot=false,player,round=0,elapsed=0,kills=0,walk=0,jump=0,up=0,stance=1,step=0,swap=0,fireWait=0,reload=0,kick=0,swing=0,hit=0,hurt=0,lastDamage=0,toastTime=0,now=0,shake=0,captured=false
const keys=new Set(),blood=[],traces=[],red=std(0x880907,{roughness:.145}),bloodGeo=new T.IcosahedronGeometry(.025,1),scar=flat(0x690700,{transparent:true,opacity:.76,depthWrite:false}),pools=[]
const dust=flat(0xb19b6a),smoke=flat(0xeddfc1)
const compass=$('compass').getContext('2d'),circle=new T.CircleGeometry(1,18).rotateX(-PI/2)
const forward=()=>camera.getWorldDirection(new V()),dist=(a,b)=>a.root.position.distanceTo(b.root.position),eye=a=>a.root.position.clone().add(new V(0,a.player?stance*1.56:1.35,0))
function setText(id,s){const el=$(id);if(el.textContent!=s)keyed.lines.has(id)?keyed(el,String(s)):el.textContent=s}
function toast(text){setText('toast',text);toastTime=2.15;$('toast').animate([{opacity:0,translate:'0 -16px'},{opacity:1,translate:'0 0'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'})}
function equip(n){if(compactActive&&n===2){chooseVariant(0);return}if(compactActive&&n!==2&&!carrying&&!meleeFX?.held){propStock[propIndex]=ammo;propIndex=0;ammo=propStock[0];compactActive=false;$('fieldKeys').dataset.active=''}if(carrying||n>2&&!belt[n-3]||n==weapon||meleeFX?.held)return;cancelChopping();cancelExchange();unarmed=n===0;$('fieldKeys').dataset.active=unarmed?'unarmed':'';meleeFX=null;inspection=inspectWeight=0;weapon=n;reload=0;swap=.34;shoot=false;aim=false;clack();swing=0}
function sanitize(){if(heldToken&&!heldToken.released)holsterToken();cancelExchange();keys.clear();aim=shoot=false;GunFeel.forget()}
function showMenu(kind){
if(typeof VoiceDesk!=="undefined")VoiceDesk.stop()
closeBreachMenu(false)
captured=false;$('view').style.cursor=''
state=kind;$('entry').disabled=false;sanitize();kick=0;flash.visible=false;$('menu').hidden=false;$('hud').hidden=true;$('help').hidden=true
const paused=kind==='paused';$('inventoryButton').hidden=!paused||!!rolling||!!breachPlay||!!bearGrip
setText('title',paused?'PAUSED':'FALLEN')
setText('eyebrow','Round '+String(round).padStart(2,'0')+'  /  '+(paused?'On hold':'Eliminated'))
setText('brief',kills+' kill'+(kills==1?'':'s')+'  ·  '+Math.floor(elapsed)+'s  ·  '+actors.slice(1).filter(a=>a.hp>0).length+' patrols left')
if(kind==='lost'&&fieldHealth.cause)setText('brief',fieldHealth.cause)
setText('action',paused?'Resume':'Reset');$('reset').hidden=!paused;$('msg').textContent=''
if(document.pointerLockElement)document.exitPointerLock()
if(basin)basinMenu()
if(typeof updateSaveButton==='function')updateSaveButton()
if(typeof Campaign!=='undefined'&&Campaign.active)Campaign.pause()
}
function requestPlay(reset){
 if(typeof saveBusy==='function'&&saveBusy())return
if(state==='play')return
// A save made while down gets back up at a safe point and keeps its run. Any
// other Retry after a death goes on to the normal new run below.
if(state==='lost'&&collapse?.saved){
 const spot=Campaign.active?player.root.position:fieldHealth.start[0]
 const [x,z]=spot?[spot.x,spot.z]:startPos()
 reset=false;releaseRagdoll(player);collapse=null
 place(player,x,z);player.hp=prefs.immortal?100:55
 fieldHealth.reset(true);lastDamage=elapsed;if(basin)basin.endDelay=0
 player.root.visible=player.shadow.visible=overlay.visible=true
 $('down').hidden=true;$('blackout').style.opacity='0'
 camera.fov=prefs.fov||75;camera.updateProjectionMatrix();updatePlayer(0)
}
const fresh=reset&&state==='menu'||!!basin?.introPending
$('msg').textContent=''
try{startAudio()}catch(e){console.warn('Audio unavailable',e)}
if(reset)resetRound()
state='play';$('menu').hidden=true;$('hud').hidden=hideHUD||!!collapse||!!breachPlay;$('help').hidden=true;sanitize()
if(basin)basin.introPending=false
if(fresh&&!basin?.pvp&&typeof Skydive!=='undefined')Skydive.arm()
const view=$('view')
view.focus({preventScroll:true});view.style.cursor='none'
// Embedded browsers can reject pointer lock or never report a result.
mapPlayHint()
try{view.requestPointerLock?.()?.catch(()=>{})}catch{}
}
document.addEventListener('pointerlockchange',()=>{
if(document.pointerLockElement===$('view')){
if(state!=='play'||breachChoice){document.exitPointerLock();return}
captured=true;mapPlayHint()
}else if(captured&&state==='play')showMenu('paused')
})
$('start').onclick=()=>basin?.ended?toBasinMenu():requestPlay(state!='paused')
$('reset').onclick=()=>{if(!basin)requestPlay(true)}
$('keys').onclick=()=>$('help').hidden=false
$('close').onclick=()=>$('help').hidden=true
$('mute').onclick=toggleSound
$('full').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{setText('msg','Fullscreen unavailable in this window.')}}
addEventListener('blur',()=>{sanitize();if(state==='play'&&!(basin?.pvp&&Match.showing))showMenu('paused')})
document.oncontextmenu=e=>e.preventDefault()
addEventListener('mousemove',e=>{
if(state!='play'||DuelKills.held||Campaign.cinematic||Skydive.cinema||collapse||bearGrip||breachBusy()||Crates.busy)return
if(pullMotion(e.movementY))return
let f=.0000225*Number($('sens').value)*(1-zoom*(GunParts.scoped(propIndex)?1-Math.tan(GunParts.fov(propIndex)*PI/360)/.84:compactActive&&gunScoped.has(propIndex)?.87:.54))*(1-spy*.82)*mix(1,prefs.adsSensitivity??1,zoom)
swayX=clamp(swayX+e.movementX*f,-.114,.114);swayY=clamp(swayY+e.movementY*f,-.103,.103)
weaponSpring.mouse(e.movementX*f,e.movementY*f)})
function inputAction(code,down,repeat=false){let a=actionFor(code);if(!a)return;if(basin?.pvp&&down){if(Match.showing){Match.skip();return}}if(!down){if(a==='Mouse0')releaseToken();keys.delete(a);if(a==='Mouse0')shoot=false;if(a==='Mouse2')aim=false;return}if($('theatre')?.hidden===false||$('storyRoom')?.hidden===false||lobbyIsOpen()||$('options').open||$('itemInspect')?.open)return;if(typeof Campaign!=='undefined'&&Campaign.active&&Campaign.input(a,repeat))return;if(state==='play'&&typeof Skydive!=='undefined'&&Skydive.input(a,repeat))return;if(Crates.busy&&state==='play'){if(!repeat&&Crates.BEAT)keys.add(a);return}if(bearGrip&&a==='Mouse0'&&!repeat&&state==='play'&&craftSpray())return;if(bearGrip||breachBusy())return;if(mapActions.includes(a)){if(!repeat)openSurvey();return}if(a==='KeyM'&&!repeat)toggleSound();if(state==='pack'){if(!repeat&&a==='KeyI')closeInventory();else if(!repeat&&a==='KeyQ')useStored('aid');else if(!repeat&&a==='KeyE')$('grab').click();else if(!repeat&&/^Digit[2-6]$/.test(a)&&!$('inventory').hidden)packKey(+a.at(-1)-2);return}if(restInput(a,repeat))return
if(rolling&&!['KeyM','KeyH','KeyV','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(a))return
if(traversal&&!traversal.ladder&&weapon===2&&(a==='Mouse0'||a==='Mouse2')){if(a==='Mouse2')aim=true;else if(!repeat){shoot=true;GunFeel.press()}return}
if(traversal&&['Mouse0','Mouse2','KeyR','KeyI','KeyQ','KeyX','KeyF','KeyB','Space'].includes(a)||traversal&&a.startsWith('Digit'))return;if(heldToken&&a==='KeyI')holsterToken();if(a==='KeyI'&&!repeat&&!placement&&$('help').hidden){openInventory();return}if(collapse&&state==='play'&&!repeat&&DeathView.skip(a))return;if(state!=='play'||collapse||DuelKills.held)return
if(stride.swim&&['Mouse0','Mouse2','KeyC','KeyR','KeyF','Digit9','KeyT'].includes(a))return
if(!placement&&fieldTokenInput(a,repeat))return
if(typeof placementInput==='function'&&placementInput(a,repeat))return
if(a==='KeyE'&&!repeat&&openBreachMenu())return
if(a==='KeyE'&&!repeat&&(Crates.use()||Lodges.use()||TownLife.use()||Economy.use()))return
if(!repeat&&strideButton(a))return
if(a==='ControlLeft'&&!repeat&&!keys.has(a)&&prefs.toggleCrouch)crouchLatch=!crouchLatch
keys.add(a)
if(a==='Digit0'&&!repeat){toggleFists();return}
if(unarmed&&!carrying&&(a==='Mouse0'||a==='Mouse2')){if(!repeat){if(a==='Mouse0')beginPunch();else beginClinch()}return}
if(unarmed&&(a==='KeyR'||a==='KeyF'))return
if(['KeyP','Digit7','Digit8'].includes(a)&&!repeat){let i=a==='KeyP'?1:a==='Digit7'?2:3;chooseVariant(propIndex===i?0:i);return}
if(/^Digit[2-6]$/.test(a)){if(!repeat&&!handsFull())holdSlot(+a.at(-1)-2);return}
if(a==='KeyC'){if(!repeat)startRoll();return}
if(a==='Mouse0'){if(!repeat){inspection=0;shoot=true;GunFeel.press();attack()}return}if(a==='Mouse2'&&!carrying&&(weapon<=2||craftHeld()==='spyglass')){inspection=0;aim=true;return}if(repeat)return;if(a==='Digit1')equip(1);if(a==='KeyE'&&!traversal&&!tryRevive()&&!useRoom())fieldAction();if(a==='KeyX')fieldDrop();if(a==='KeyB'&&carrying?.type==='body')requestField('bury',carrying);if(a==='KeyQ'&&!takedown&&!(basin?.pvp&&DuelKills.ambush())&&!beginTakedown()&&!traversal&&!carrying&&!useFX)useStored('aid');if(a==='KeyV')$('nav').hidden=!$('nav').hidden;if(a==='KeyH'){hideHUD=!hideHUD;$('hud').hidden=hideHUD}if(!basin&&a==='KeyN')resetRound();if(a==='KeyF'&&!meleeFX&&!reload)inspection=inspection?0:2.8;if(a==='KeyR')refill();if(a==='Space'&&!traversal&&!stride.waiting&&!tryTravel()&&jump<=0)stride.waiting=.085}
addEventListener('mousedown',e=>{if(bindingCapture){e.preventDefault();e.stopImmediatePropagation();captureBinding('Mouse'+e.button);return}if(state==='play'&&!e.target.closest('button'))inputAction('Mouse'+e.button,true)},true)
addEventListener('mouseup',e=>inputAction('Mouse'+e.button,false))
addEventListener('wheel',e=>{if(state==='play'&&!bearGrip&&!breachBusy()&&!placement&&!collapse&&!restingAt&&!traversal&&!rolling){holsterToken();if(!handsFull())stepSlot(e.deltaY>0?1:-1)}})
addEventListener('keyup',e=>inputAction(e.code,false))
addEventListener('keydown',e=>{if(breachChoice){breachKey(e);return}if(bindingCapture){e.preventDefault();e.stopImmediatePropagation();captureBinding(e.code);return}if($('theatre')?.hidden===false||$('storyRoom')?.hidden===false||lobbyIsOpen()||$('options').open||$('itemInspect')?.open)return;if(e.code==='Escape'){if(!$('help').hidden){$('help').hidden=true;return}if(state==='pack'){if(packDrag?.on){endDrag(false);return}closeInventory();return}if(state==='play')showMenu('paused');return}if(e.code==='Tab'&&state!=='play')return;if(actionFor(e.code)){e.preventDefault();inputAction(e.code,true,e.repeat)}},true)
function place(a,x,z){
if(typeof releaseRagdoll==="function")releaseRagdoll(a)
clearCondition(a)
if(a.player){resetRoll();clearStride();weaponSpring.reset()}
a.heardAt=-10;a.stepAt=-9;a.stepUntil=0;a.ear=null
a.attending=null;a.attempts=0;a.seenAt=-1;a.navTurn=0;a.navTime=0
a.strideSpeed=a.floorOffset=0;restoreCast(a);clearClothFX(a);a.accum=0
let p=a.root.position;p.set(x,stairY(x,z),z)
a.closeContact=false;a.root.visible=true;a.shadow.visible=true;a.fall=null;a.reaction=0;a.flinch=0;a.wetStep=0
if(a.prop){a.prop.visible=true;a.raised=0;a.helmet.rotation.set(0,0,0);a.harness.rotation.set(0,0,0)}
a.root.rotation.set(0,0,0,'YXZ');a.root.scale.setScalar(1)
Object.assign(a,{hp:100,flare:0,cool:rand(1.2,2.1),think:0,target:null,strafe:rand(-1,1),wander:rand(0,6.28),roam:0,dead:0})
a.vel.set(0,0,0);CharacterCore.attach(a,a.player?"player":a.partner?"partner":"rival",a.root);animateActor(a,.1,0)}
function resetRound(){
clearStride();GunFeel.reset()
if(typeof Skydive!=='undefined')Skydive.reset()
if(typeof Dropzone!=='undefined')Dropzone.reset()
if(typeof Economy!=='undefined')Economy.reset()
LegendPowers.reset()
if(typeof TownLife!=='undefined')TownLife.reset()
if(typeof Lodges!=='undefined')Lodges.reset()
if(typeof Warcamps!=='undefined')Warcamps.reset()
if(typeof Helidrop!=='undefined')Helidrop.reset()
if(typeof Crates!=='undefined')Crates.reset()
fieldHealth.reset()
resetExpedition()
traversal=null;unarmed=false;cancelExchange();resetRooms();clearMist();resetContacts()
if(carrying)releaseLoad(carrying);resetFoxes();clearSupplies();Arsenal.reset();Gunsmith.reset();resetDamage();clearLens();pickupTime=0
resetKnifeKills();$('pullCue').hidden=true;meleeFX=null;bladeFilm.value=bladeCover.value=poseDepth=0;round++;elapsed=kills=jump=up=walk=zoom=kick=swing=step=hit=hurt=fireWait=reload=shake=swap=0;lastDamage=-10;stance=1;collapse=null;landing=stagger=lateral=0;cleared=false;activePatrols=patrols;overlay.visible=true
$('blackout').style.opacity='0';$('down').hidden=true;$('hud').hidden=hideHUD;$('stat').hidden=!patrols

for(let b of steam)retireSteam(b.s);steam.length=0;flareLamp.intensity=0
for(let x of ripples)x.z=-50
sanitize();inspection=inspectWeight=swayX=swayY=tilt=runWeight=0;lookStart();propReset();ammo=30;weapon=2
for(let a of [...blood,...traces])retireBit(a.obj)
blood.length=traces.length=0
place(player,...startPos())
for(let i=1;i<actors.length;i++){
let x,z,tries=0
do{let a=Math.random()*TAU,r=7+Math.random()*17
x=sin(a)*r;z=cos(a)*r
if(i==1&&entrance===1&&tries<25){z=-3+Math.random()*7;x=river(z)-width(z)-1.2}
tries++}while(tries<550&&(reserved(x,z,.6)||z< -13||bank(x,z)<.5||hypot(x-player.root.position.x,z-player.root.position.z)<7.4||solids.some(o=>hypot(x-o.x,z-o.z)<o.r+.56)||actors.slice(0,i).some(o=>hypot(x-o.root.position.x,z-o.root.position.z)<4.6)))
if(!entrance&&i<=2){x=templeX+(i==1?-1.02:1.02)+rand(-.31,.31);z=(i==1?8.24:5.51)+rand(-.8,.71)}
if(i>=8)stationGuard(actors[i],i)
else{place(actors[i],x,z);actors[i].root.rotation.y=PI}
if(!activePatrols){actors[i].hp=0;actors[i].root.visible=actors[i].shadow.visible=false}}
if(basin)resetBasinActors()
else if(!Campaign.active)toast(entries[entrance][0]+(activePatrols?'   /   Patrols active':'   /   Free exploration'));
if(typeof resetFrontierPatrols==='function')resetFrontierPatrols()
if(typeof resetVillagers==='function')resetVillagers()
updatePlayer(0);hud()}
function moveActor(a,dt){
dt*=LegendPowers.slowOf(a)
let p=a.root.position,x=p.x+dt*a.vel.x,z=p.z+dt*a.vel.z
if(!a.player&&!a.post&&!basin&&!TheatreWorld.active){
z=max(z,-14.4)
let r=hypot(x,z)
if(r>26.4){x*=26.4/r;z*=26.4/r}}
let stuck=false
for(let b of actors){
 if(a===b||b.hp<=0||abs(p.y-b.root.position.y)>1.72)continue
 let dx=x-b.root.position.x,dz=z-b.root.position.z,d=hypot(dx,dz)
 if(d<.63&&d>.001){
  let correction=min(.085,.63-d)/d
  x+=dx*correction;z+=dz*correction
 }
}
// Resolve in short steps, including displacement from other actors. Recheck
// corners after wall sliding so a wall cannot push the player through a trunk.
let nearby=LodgeLand.under(p)?[]:solids
if(a.player){
 ;[x,z]=gradeMotion(p,x,z,dt)
 if(basin?.pvp)[x,z]=Arena.bound(x,z)
 let span=1+hypot(x-p.x,z-p.z)
 nearby=nearby.filter(o=>abs(p.x-o.x)<o.r+span&&abs(p.z-o.z)<o.r+span)
 if(dt>0&&autoTravel(nearby))return false
}
let X=p.x,Z=p.z,steps=max(1,Math.ceil(hypot(x-X,z-Z)/.14))
let stepX=(x-X)/steps,stepZ=(z-Z)/steps,radius=a.player?.235:.28
let height=a.player?1.59*stance:1.6
for(let j=0;j<steps;j++){
 let ox=X,oz=Z
 X+=stepX;Z+=stepZ
 for(let pass=0;pass<3;pass++){
  let fromX=X,fromZ=Z
  for(let o of nearby){
   let rr=o.r+radius,dx=X-o.x,dz=Z-o.z
   if(abs(dx)>=rr||abs(dz)>=rr||o.top<p.y+.24||o.bottom>p.y+height)continue
   let d=dx*dx+dz*dz
   if(d>=rr*rr)continue
   if(a.player&&!jump&&o.top<=p.y+bootStep&&o.bottom<=p.y+.16&&trailSupport(o))continue
   if(d<1e-10){dx=ox-o.x;dz=oz-o.z;d=dx*dx+dz*dz;if(!d){dx=1;d=1}}
   let scale=(rr+.00001)/sqrt(d)
   X=o.x+dx*scale;Z=o.z+dz*scale
  }
  ;[X,Z]=wallSlide(X,p.y,Z,radius,height,a.player&&!jump?bootStep:0)
  if(abs(X-fromX)+abs(Z-fromZ)<.00001)break
  stuck=true
 }
}
if(a.player&&jump>0&&!(Skydive.air&&jump>2.2)&&(LodgeLand.view||lotBuilding(X,Z)||camps.some(c=>abs(c.x-X)<3.81&&abs(c.z-Z)<3))){
let ceiling=2.47-1.673*stance
if(jump>ceiling){jump=ceiling;up=min(0,up)}}
if(a.player&&jump>0){
 // Story aircraft: the wing is a ceiling, not a wall to slide off.
 const room=Airframe.headroom(X,Z)-.02-height-stairY(X,Z,p.y)
 if(room>-.1&&jump>room){jump=max(0,room);up=min(0,up)}
}
let base=stairY(X,Z,p.y)
if(a.player){base=onStep(X,Z,base,jump?p.y-jump:p.y,nearby);base=Mantle.settle(X,Z,base,p.y)}
if(a.player&&jump>0&&bridgeZone(X,Z,.245)&&base<trenchRim(Z)-.39){
 let clearance=max(0,trenchRim(Z)-.08-1.72*stance-base)
 if(jump>clearance){jump=clearance;up=min(0,up)}
}
if(!a.player&&a!==basinPeer&&!Mango.active&&typeof inVillage==='function'&&inVillage(X,Z,4))return true
p.set(X,base+(a.player?jump:0),Z);return stuck||X!==x||Z!==z}
function updatePlayer(dt){
if(basin?.pvp&&player.hp<=0){player.vel.set(0,0,0);return}
weaponSpring.step(dt)
// Held still during a duel's count: the keys may be down already.
const k=s=>+keys.has(s),dx=k('KeyD')-k('KeyA'),dz=k('KeyS')-k('KeyW'),c=crouching(),sprinting=strideUpdate(dt,dx,dz)
updatePulse()
const turn=dt*2.15*(1-zoom*.64)
if(!meleeFX?.held){
yaw+=turn*(k('ArrowLeft')-k('ArrowRight'))
pitch=clamp(pitch+turn*(k('ArrowUp')-k('ArrowDown')),-1.566,1.49)}
let p=player.root.position
strideVelocity(new V(dx,0,dz).normalize().applyAxisAngle(upAxis,yaw),sprinting,dt)
rollCooldown=max(0,rollCooldown-dt)
if(rolling)advanceRoll(dt);else if(restingAt)positionRest(dt,p);else if(traversal)advanceTravel(dt);else{
let airborne=jump>0
if(!Skydive.fly(dt)){up-=dt*12;jump=max(0,jump+dt*up)}
landing*=Math.exp(-dt*8.3);stagger*=Math.exp(-dt*8)
if(!jump){if(airborne){landing=stride.land=clamp(-up/5.5);if(up< -7.6&&!stride.swim)startRoll();foot(p.y<.09);step=1.36;if(ground(p.x,p.z)<0)splash(p.x,p.z,1.5)}up=0}
moveActor(player,dt)
stance=strideStance(c,p,dt)}
let vel=player.vel.length();if(!jump){step-=dt*vel;walk+=dt*vel*2.06}
if(vel>.48&&step<=0&&!jump&&!stride.slide){step=stride.swim?1.75:stride.low?.79:1.53;footCue(p,vel);if(p.y<0)splash(p.x+cos(yaw)*.12*sin(walk),p.z-sin(yaw)*.12*sin(walk),.58+vel*.135)}
player.root.rotation.y=yaw;player.root.scale.y=1
animateActor(player,dt,vel)
if(stride.prone&&typeof applyProneBody==='function')applyProneBody(player,stride.prone)
if(rolling)rollBody(player,rolling.phase,rolling.heading)
kickLeg(player)
camera.position.copy(p);camera.position.y+=1.645*stance+sin(2*walk)*(player.motionSample ? .14 : 1)*(.021+.022*runWeight)*min(1,vel/3)*(jump||prefs.headBob===false||stride.swim?0:1)-.036*stagger
let fx=meleeFX,back=withdrawal(fx)
let contactWeight=fx?.contact?smooth((fx.age-.18)/.15)*(1-smooth((back-.12)/.39)):0
let effort=fx?.tension||0,release=sin(PI*clamp((back-.073)/.29))*contactWeight
let lean=.29+.178*smooth((-pitch-.81)/.68)
if(fx?.held){
let center=fx.held.chest.getWorldPosition(new V())
center.y+=.9*(knifeTakes[fx.kind]?.aim[1]||0)
let gap=hypot(center.x-p.x,center.z-p.z)
fx.distance=clamp(gap-.93,-.18,.43)
fx.center=center
}
if(typeof travelLean==='function')lean=travelLean(lean);else if(traversal)lean=0
if(contactWeight)lean=mix(lean,fx.distance-.042*effort,contactWeight)-.041*release+.1*kickView(fx)
let toward=new V(-sin(yaw),0,-cos(yaw))
if(lean<0)toward.negate()
lean=Math.sign(lean)*max(0,wallRay(camera.position,toward,abs(lean)+.079)-.079)
camera.position.x-=sin(yaw)*lean;camera.position.z-=cos(yaw)*lean
swayX*=Math.exp(-dt*10);swayY*=Math.exp(-dt*10)
{const run=sprinting&&vel>3&&!jump&&!shoot;runWeight=mix(runWeight,run?1:0,1-Math.exp(-dt*GunFeel.runRate(run)))}
tilt=mix(tilt,(.008*sin(walk)*min(1,vel/3)-.022*dx-.22*swayX)*(1-.72*zoom),1-Math.exp(-dt*9))
let framing=pitch,pan=yaw
if(contactWeight&&fx.center){
let v=fx.center.clone().sub(camera.position)
let vertical=Math.atan2(v.y,hypot(v.x,v.z))
let angle=Math.atan2(-v.x,-v.z)-yaw
pan+=clamp(Math.atan2(sin(angle),cos(angle)),-.4,.4)*contactWeight*.79
framing+=clamp(vertical-pitch+.05,-.49,.49)*contactWeight*.85
framing+=.022*release-.012*effort*contactWeight-.1*kickView(fx)}
camera.rotation.set(framing+stride.springX+shake*(rnd()-.5)+(prefs.headBob===false?0:.0032)*cos(walk*2)*min(1,vel/3),pan+stride.springY,tilt-.014*contactWeight+.018*release+(prefs.headBob===false?0:player.motionSample ? .007 : .036)*sin(walk)*runWeight+stagger*lateral*.085,'YXZ')
if(prefs.headBob!==false&&!jump&&!stride.swim&&!traversal)CapturedStride.eye(player,camera,(prefs.motion??1)*(1-.84*zoom),yaw)
const zooming=aim&&!unarmed&&!carrying&&weapon===2&&!reload&&!rolling&&!traversal&&!restingAt&&!useFX&&pickupTime<=0&&swap<.15
zoom=GunFeel.aimStep(zooming,dt)
camera.fov=80-contactWeight*4-zoom*41+runWeight*5.7+landing*2.2;if(typeof bodyCamera==='function')bodyCamera(dt,p,vel,framing,pan,contactWeight);weaponSpring.body(dt,p);if(typeof lensMount==="function")lensMount(dt,p,vel,framing,pan);if(restingAt)restCamera();if(rolling)rollCamera()
if(compactActive&&weapon===2&&!unarmed)camera.fov+=glassFovShift(propIndex,zoom)
Jolt.apply(dt);craftLens(dt);protectEye(p);updateLamp();camera.updateProjectionMatrix()
if(riverNoise)riverNoise.gain.setTargetAtTime(.018+.12/(1+max(bank(p.x,p.z),0)*.5)+.14/(1+hypot(p.x,p.z+14)*.3),audio.currentTime,.19)
if(!(basin?.pvp&&Match.duel())&&(!basin||hunger>20)&&elapsed-lastDamage>(boost?2:6))player.hp=min(100,player.hp+dt*(boost?9:4))
}
function hands(dt){
restoreTrailHands();GunMotion.step(dt);ScopeGlass.off()
if(reload||aim||shoot||meleeFX)inspection=0
inspection=max(0,inspection-dt);inspectWeight=mix(inspectWeight,inspection>0?1:0,1-Math.exp(-dt*9))
let movement=(jump?.14:1)*min(1,player.vel.length()/4)*(1-zoom),bob=movement*sin(walk)*.014,breath=.004*sin(2*now)*(1-zoom),r=typeof ReloadWorks!=='undefined'?0:sin(PI*clamp(reload/1.56)),d=sin(PI*clamp(swap/.34)),lower=clamp((-pitch-.74)*1.2)
rig.visible=!carrying&&weapon==2;blade.visible=freeHand.visible=!carrying&&weapon===1;
rig.position.set(mix(.165,0,zoom)+bob+r*.045,mix(-.227,-(rig.userData.sightY??.124),zoom)+breath+movement*.009*cos(walk*2)-.156*r-lower*.16*(1-zoom),mix(-.421,-.369,zoom)+kick*.046*GunFeel.back())
rig.rotation.set(.085*(1-zoom)+kick*.049*GunFeel.tip()-.36*r,.169*(1-zoom)-r*.24,-.086*(1-zoom)+r*.94+bob*1.7)
blade.position.set(.243+bob*.63,-.188+breath-.22*d-lower*.1,-.429)
blade.rotation.set(.386,.911,-.295)
if(blade.visible)gesture(dt)
knifePose(blade,freeHand)
rig.rotation.y+=(swayX*.38+runWeight*.24)*(1-zoom);rig.rotation.x+=swayY*.33*(1-zoom)-runWeight*.16;rig.rotation.z+=runWeight*.29
rig.position.x+=lower*.245*(1-zoom);rig.position.y-=runWeight*.053;rig.position.x-=runWeight*.107
if(inspectWeight>.001&&weapon===2){
let w=inspectWeight
rig.position.lerp(new V(.066,-.093,-.536),w)
rig.rotation.set(mix(rig.rotation.x,.43,w),mix(rig.rotation.y,.88+.1*sin(inspection*2.6),w),mix(rig.rotation.z,-.53,w))}
let dip=up*.009+landing*.093+stagger*.045
for(let item of [rig,blade,freeHand]){
item.position.y+=sin(walk*2)*.023*runWeight-dip
item.position.x+=cos(walk)*.047*runWeight
item.rotation.x+=up*.024+landing*.14+stagger*.075;item.rotation.z+=sin(walk)*.089*runWeight+stagger*.078*lateral}
blade.rotation.y+=swayX*.53
foreSleeve.visible=leftSleeve.visible=blade.visible
if(blade.visible){
lockContact()
tether(foreSleeve,blade.localToWorld(rightCuff.clone()),new V(.44,-.45,-.041))
tether(leftSleeve,freeHand.position,new V(-.42,-.441,-.033))}
weaponSpring.pose();fieldHands(dt,bob,breath,d);animateKit(dt,bob,breath,d);if(!compactActive&&rig.visible){GunMotion.pose(rig,0);ScopeGlass.hold(rig,0,0);GunMotion.aimHand();Arsenal.issued()}if(typeof reloadHands==='function')reloadHands(dt);variantFrame(dt);brawlHands(dt,bob,breath);travelHands(dt);if(rolling)rollHands();GunFeel.frame(dt);applyFingerDynamics(dt);trailHands();centerScreenArtwork()
if(spy>.3)for(let g of overlay.children)if(!g.isLight&&g.visible){trailHidden.push(g);g.visible=false}
}
function refill(){if(!carrying&&weapon==2&&ammo<(propCapacity[propIndex])&&!reload){reload=1.56;if(typeof ReloadWorks!=='undefined')ReloadWorks.begin();else clack();aim=false}}
function obstacle(origin,dir,limit){
let nearest=wallRay(origin,dir,limit),den=dir.x*dir.x+dir.z*dir.z
if(den>.001&&!LodgeLand.hollow(origin.x,origin.y,origin.z))for(let o of solids){
let x=o.x-origin.x,z=o.z-origin.z,t=(x*dir.x+z*dir.z)/den
if(t<0||t>nearest+o.r+1)continue
let q=o.r*o.r-(x-t*dir.x)**2-(z-t*dir.z)**2
if(q<=0)continue
let entry=max(.001,t-sqrt(q/den)),y=origin.y+dir.y*entry
if(y<o.top&&y>o.bottom)nearest=min(nearest,entry)}
for(let t=.4;t<nearest;t+=.42){
 const x=origin.x+t*dir.x,y=origin.y+dir.y*t,z=origin.z+t*dir.z
 if(y<skinY(x,z)&&!LodgeLand.hollow(x,y,z))return min(t,LodgeLand.split(origin,dir,nearest))}
return LodgeLand.split(origin,dir,nearest)}
function particles(point,isBlood,n=9){
if(isBlood){contactSpray(point);return}
for(let i=0;i<n;i++){
let obj=Bits.take(bloodGeo,rnd()>.5?dust:smoke);obj.position.copy(point)
let r=rand(.081,.455);obj.scale.set(r,r*1.12,r);blood.push({obj,vel:new V(rand(-1.72,1.72),rand(-.45,2.47),rand(-1.72,1.72)),life:rand(.44,.81)})}}
const tracerMat=flat(0xffda78,{transparent:true,opacity:.52}),tracerGeo=new T.BoxGeometry(.006,.006,1)
function trace(a,b){
let obj=Bits.take(tracerGeo,tracerMat);obj.position.lerpVectors(a,b,.5);obj.scale.z=a.distanceTo(b);obj.lookAt(b);traces.push({obj,life:.058})}
// Shaders for the pooled bits, built with everything else while loading.
function warmBits(){for(const m of [dust,smoke])Bits.kind(bloodGeo,m);Bits.kind(tracerGeo,tracerMat);Bits.kind(dropGeo,dropMat,4);warmHits()}
// Being hit knocks the camera away from the shot and flecks its lens.
function jar(source,n){
 const p=source?.root?.position,side=p?Math.sign((p.x-camera.position.x)*cos(yaw)-(p.z-camera.position.z)*sin(yaw))||1:0
 Jolt.add(clamp(.7+n/32,.7,2.4),side);if(n>4)Lens.blood(clamp(.35+n/90,.35,1.2))
}
function damage(a,amt,source,point,surface=null,kind=null,origin=null){
 if(a.villager){residentHit(a,amt,source||player,point,surface,kind);return}
 if(a.camp&&source?.camp===a.camp)return // camp and drop crews do not shoot each other
 if(a.ally&&(Ambush.shields(a,source,point)||Front().shields(a,point)))return
if(a===player&&!basin?.pvp){
 if(takedown)return // the player cannot act during the takedown
 fieldHealth.enforce()
 amt=fieldHealth.incoming(amt,source,kind)
 if(amt<=0)return
}
if(a.hp<=0||a===meleeFX?.held)return
if(Campaign.active&&typeof StoryEncounter!=='undefined'&&StoryEncounter.remoteDamage(a,amt,source,surface))return
if(basin?.pvp){if(a===player)Arena.wound(amt,null);return}
if(basin?.duo){
  if(a===basinPeer){if(basin.host)sendBasin({t:'hurt',i:actors.indexOf(source),n:amt});return}
  if(basin.guest&&source===player){
    tagBasin({t:'tag',i:actors.indexOf(a),gen:a.generation,n:amt,w:surface?.gun||0,u:surface?.u||undefined,anchor:surface?.anchor,at:basin.clock})
    GunFeel.mark(amt===105?'head':'body');return
  }
}
if(source?.player&&surface&&!a.player)amt=CharacterCore.power(a,amt,dist(a,source),surface)
if(surface?.gun&&!a.player)amt=gunPower(amt,surface.gun,dist(a,source),a.hp,surface.count,gunFarOf(surface.u))
CharacterCore.impact(a,CharacterCore.zone(surface),amt)
if(a.player&&guard>0){let blocked=min(guard,amt*.72);guard-=blocked;amt-=blocked}
if(a.player&&Campaign.active)Campaign.current.stats.damage+=min(a.hp,amt)
// A player's head shot always drops a living enemy, whatever its health.
const headKill=amt===105&&source?.player&&!a.player&&!a.partner&&!a.ally&&!a.ridge?.boss
// Damage tune-up from the gunsmith. A head shot keeps its value.
if(surface?.u&&!a.player&&amt!==105)amt*=gunBoostOf(surface.u)
if(a.ridge?.boss)amt=min(amt,amt===105?95:60)
a.hp=headKill?0:max(0,a.hp-amt);impactMotion(a,source,point,amt)
if(!a.player&&!(kind==='blast'&&a.hp<=0&&prefs.effects>1))bloodHit(a,amt,source,point,surface)
if(a.player){
$('hp').animate([{transform:'scale(1.22)',color:'#ff573b'},{transform:'scale(1)',color:'inherit'}],{duration:355})
hurt=.76;lastDamage=elapsed;fieldHealth.notice(source,kind,origin);jar(source,amt)
}else if(source){
if(point&&takedown?.a!==a)particles(point,true,source.player?12:5)
syncImpact(a,amt,point)
if(source.player){GunFeel.mark(!a.hp?'kill':amt===105?'head':'body')}
noteCondition(a,source,surface)
a.target=a.condition?.yielded?null:source;a.think=.64}
if(source&&!a.player&&surface?.gun)LegendPowers.struck(a,surface.gun,source)
if(a.hp===0){
if(typeof fieldDisplay!=='undefined')fieldDisplay.elimination?.(a,source)
if(a.player){if(carrying)requestField('drop',carrying);firstPersonFall(player,source);return}
if(source?.player){kills++;if(!Campaign.active)toast('Rival eliminated') }
if(basin){basin.team++;a.readyAfter=basin.clock+5}
LegendKills.mark(a,surface?.gun,source)
a.dead=.001;startFall(a,source);if(amt===105)breakCostume(a)
}}
function attack(){
// A Starfall trigger held through the countdown stays held, and charges once it ends.
if(basin?.pvp&&Arena.locked()&&shoot&&weapon===2&&player.hp>0&&LegendPowers.charging(propIndex))return
if(basin?.pvp&&(Arena.locked()||DuelKills.held||DuelKills.ambush())){shoot=false;return}
if(traversal?.ladder)return
// Sliding or in the air: checked before the sprint lock, since both start from a run.
if(weapon===1&&!unarmed&&!carrying&&!meleeFX&&!takedown&&!basin?.paused){
if(stride.slide>0){if(beginScene(slideReady())){shoot=false;return}wantLunge()}
else if(jump>0&&!stride.swim){if(beginScene(dropReady())){shoot=false;return}if(lungeAhead()){wantLunge();shoot=false;return}}
}
if(stride.block>0||stride.slide>.31||stride.swim)return
if(reload>0&&shoot&&typeof ReloadWorks!=='undefined'&&ReloadWorks.cancelForFire())reload=0
if(state!='play'||restingAt||rolling||traversal&&!Mantle.mayFire()||useFX||basin?.paused||meleeFX||fireWait>0||swap>0||reload>0||player.hp<=0)return
if(unarmed&&!carrying){beginPunch();shoot=false;return}
if(carrying||weapon>2){fieldUse();shoot=false;return}
let melee=weapon==1
if(!melee&&!ammo){refill();return}
// The Starfall only charges while the trigger is down. It fires on release (legendPowers.js).
if(!melee&&LegendPowers.charging(propIndex))return
fireWait=melee?.52:GunFeel.cycle(propIndex)*LegendPowers.pace(propIndex)
if(melee){
if(beginScene(dropReady()||wallReady()))return
const take=nextKnifeTake()
if(take.scene&&beginScene(take.scene))return
meleeFX={age:0,held:false,contact:false,...take};noise(840,.19,.17,.044,.16);return}
else{if(Campaign.active)Campaign.current.stats.shots++;ammo--;LegendPowers.fired();const hush=typeof Gunsmith!=='undefined'&&Gunsmith.quiet();if(!hush)craftState.shotAt=elapsed;pulseView();GunFeel.shot(propIndex);shake=.012;if(hush)Gunsmith.shotSound();else{fxShot(false);Dropzone.heard(player.root.position)}if(!gunAuto.has(propIndex))shoot=false;report()
flash.material.rotation=rnd()*TAU}
weaponSpring.shoot()}
function resolveAttack(melee,from=camera.position.clone(),dir=forward(),limit=melee?1.17:gunReachOf(propIndex),gun=propIndex){
const u=melee?0:gunShotCode(gun)
// Dev Test Gun (pvp.js): the round goes to the nearest rival, through walls.
if(!melee&&basin?.pvp&&Arena.dev?.(gun)){const t=Arena.devTarget(from,dir);if(t){Arena.strike(t.a,41,t.point,null,gun,false,true);Arena.fired(t.point,gun,from);trace(new V(.16*(1-zoom),-.135,-.94).applyQuaternion(camera.quaternion).add(from),t.point);hit=.19;$('mark').style.color='#fff';return}}
let contact=melee?surfaceShot(from,dir,limit):LegendPowers.pierce(from,dir,limit,gun),best=contact.distance,victim=null,amount=0
let ray=new T.Ray(from,dir),fabric=null
for(let a of [...actors.slice(1),...(basin?.pvp?Arena.foes():[])]){
if(a.hp<=0)continue
if(!melee){
 const contact=clothRay(a,ray,best)
 if(contact&&contact.distance<best){victim=a;best=contact.distance;amount=contact.value;fabric=contact}
 continue
}
for(let [y,rad,value] of [[1.58,.244,105],[1.23,.37,41],[.83,.337,36],[.38,.315,28]]){
let center=value===105?a.head.getWorldPosition(new V()).addScaledVector(upAxis,.075):a.root.position.clone().add(new V(0,y,0))
let p=ray.intersectSphere(new T.Sphere(center,rad+(melee?.115:0)),new V())
if(!p)continue
let t=p.distanceTo(from)
if(t<best){victim=a;amount=melee?110:value;best=t}
}}
let down=null,settled=null,animal=null,winged=null,head=false
function testSphere(center,r){
let contact=ray.intersectSphere(new T.Sphere(center,r),new V())
if(!contact||contact.distanceTo(from)>=best)return false
best=contact.distanceTo(from);return true}
if(!melee){
for(let a of everybody().slice(1))if(a.fall){
let f=a.fall
for(let n of f.body){
if(n===f.nodes.HeadTop_End)continue
if(testSphere(n.p,n===f.nodes.Neck?.122:n.r+.025)){down=a;head=false}}
if(testSphere(f.nodes.Neck.p.clone().lerp(f.nodes.Hips.p,.53),.243)){down=a;head=false}
if(!a.broken&&testSphere(f.nodes.HeadTop_End.p.clone().lerp(f.nodes.Neck.p,.388),.174)){down=a;head=true}}}
if(!melee)for(let o of fieldObjects.values()){
 if(o.type!=='body'||o.owner||ray.distanceSqToPoint(o.position)>5)continue
 for(let [name,r] of [['Hips',.24],['Spine2',.25],['Head',.145],['LeftLeg',.126],['RightLeg',.126]]){
  let joint=o.root.getObjectByName('mixamorig'+name)
  if(joint&&!(prefs.effects>1&&cutHas(o.cut,{Head:3,LeftLeg:-1,RightLeg:1}[name]))&&testSphere(joint.getWorldPosition(new V()),r)){settled=o;head=name==='Head'}
 }
}
for(let f of foxes)if(f.alive){
for(let [z,y,r] of [[.32,.555,.15],[.14,.42,.164],[-.108,.419,.169],[-.215,.387,.135]]){
if(testSphere(new V(0,y,z).multiplyScalar(f.size/.52).applyQuaternion(f.root.quaternion).add(f.root.position),r))animal=f}}
for(let b of flight)if(b.alive&&testSphere(b.bird.position,.197))winged=b
const resident=residentContact(ray,best,melee)
if(resident)best=resident.point.distanceTo(from)
const wild=bearContact(ray,best,melee)
if(wild)best=wild.distance
const token=melee?null:tokenContact(ray,best)
if(token)best=token.distance
const chest=melee?null:Crates.hit(ray,best)
if(chest)best=chest.distance
let point=ray.at(best,new V())
const kicked=melee&&!victim&&Smash.kick(from,dir,contact,limit)
if(!melee)Smash.carry=Smash.through(contact,from,dir,best,gun)
if(!melee)CharacterCore.pass(from,point,actors,player)
if(chest)Crates.strike(chest,point)
else if(token){hit=.15;$('mark').style.color='#ff642b';issueTrail({op:'shoot',id:token.o.id})}
else if(wild)strikeWild(wild,melee,gun)
else if(resident&&melee)holdFrame(resident.r,point)
else if(resident){
 // The quick spheres pick the resident, the figure itself gives the exact wound.
 const skin=clothRay(resident.r,ray,limit)
 residentHit(resident.r,skin?.value??resident.amount,player,skin?.point||point,{...(skin||{part:resident.amount===105?3:resident.amount===28?1:0}),gun,u})
}
else if(winged)requestField('hunt',winged.cargo)
else if(animal)requestField('hunt',animal.cargo)
else if(settled)restingContact(settled,point,head,ray)
else if(down)fallenContact(down,point,head,ray)
else if(victim?.rival)Arena.strike(victim,amount,point,fabric&&{...fabric,gun},gun,melee)
else if(victim&&melee)holdFrame(victim,point)
else if(victim){damage(victim,amount,player,point,fabric&&{...fabric,gun,u})}
else if(best<limit){if(melee){if(!kicked){particles(point,false,3);ImpactFX.strike(contact,point,dir,{power:.4})}}else{leaveMark(contact,point,dir,Smash.force(gun));Smash.touch(contact,point,dir,34*Smash.force(gun))}}
Smash.carry=1
if(!melee&&best<limit)LegendPowers.stick(point,victim||resident?.r||down,gun)
const onSurface=!melee&&best<limit&&!chest&&!token&&!wild&&!resident&&!winged&&!animal&&!settled&&!down&&!victim
if(!melee&&victim&&!victim.ally)LegendPowers.landed(gun)
if(!melee&&basin?.pvp)Arena.fired(point,gun,from)
if(!melee&&(gunPellets[gun]||ammo%3==0)&&(gun===3||from.distanceToSquared(camera.position)<.01))trace(gun===3?from.clone():new V(.16*(1-zoom),-.135,-.94).applyQuaternion(camera.quaternion).add(from),point)
if(!melee)LegendPowers.after(from,dir,point,best<limit,contact,onSurface,limit-best,gun)
return best<limit
}
function thinkAI(a,dt){
const stress=CharacterCore.get(a).suppression
a.lowPose=mix(a.lowPose||0,max(clamp((stress-.15)*1.42),Ambush.fighting?Ambush.crouch(a):a.ridge?.low||0),1-Math.exp(-dt*8))
if(fieldHealth.quiet()||Skydive.hidden()){a.target=null;fieldHealth.focus(a,null);animateActor(a,dt,0);return}
if(withdrawPatrol(a,dt))return
let skill=difficultyLevels[prefs.difficulty]
let p=a.root.position,rad=hypot(p.x,p.z)
a.think-=dt;a.cool-=dt;a.roam-=dt
if(a.think<=0||a.target?.hp<=0){
// Rivals are bolder at night and pick fights from further off.
a.target=null;let closest=Ambush.active?Ambush.sees:a.ridge?Front().sees(a):skill.range*(!Campaign.active&&Economy.night()?1.35:1),origin=eye(a)
for(let b of Campaign.active?(Ambush.active?Ambush.targets(a):a.ridge?Front().targets(a):StoryEncounter.targets()):basin?(basin.duo?[player,basinPeer]:[player]):actors){
if(a===b||b.hp<=0||a.camp&&b.camp===a.camp||unseenBehind(a,b))continue
let d=craftReach(a,b,dist(a,b))
if(d>=closest||(!b.player&&!b.partner&&!b.ally&&d>8.75))continue
if(fieldHealth.screen(origin,eye(b))<runRules.rivals.dense){a.target=b;closest=d}}
a.think=rand(.22,.35)*skill.tempo}
if(a.roam<=0){a.wander=rand(0,TAU);a.roam=rand(.85,2.9);a.strafe=rand(-1,1)}
if(a.target&&!Mango.active&&typeof inVillage==='function'&&inVillage(a.target.root.position.x,a.target.root.position.z,2))a.target=null
let enemy=a.target,dest=new V(cos(a.wander),0,sin(a.wander)),angle=0
fieldHealth.focus(a,enemy)
if(enemy){
let delta=enemy.root.position.clone().sub(p);delta.y=0;let d=delta.length();delta.normalize()
dest.copy(delta).multiplyScalar(d>(a.standoff||10)?1:d<3?-.56:.06).addScaledVector(new V(-delta.z,0,delta.x),a.strafe*.64)
angle=Math.atan2(-delta.x,-delta.z)
if(a.cool<=0&&(!Ambush.fighting||Ambush.exposed(a))&&elapsed>2.4&&elapsed-a.seenAt>=a.reactionDelay){
let origin=eye(a),v=eye(enemy).sub(origin),l=v.length()
const cover=fieldHealth.screen(origin,eye(enemy))
if(cover<runRules.rivals.dense){
let right=new V(cos(yaw),0,-sin(yaw)),pan=right.dot(p.clone().sub(player.root.position).normalize())
if(!Ambush.active||Ambush.audible())fxShot(true,pan,1/(1+dist(player,a)*.09));a.flare=.09;if(typeof fieldDisplay!=='undefined')fieldDisplay.ping?.(a)
let chance=fieldHealth.chance(a,enemy,d,cover,skill)*(1-.52*stress)*(1+(Campaign.current?.scale?.accuracy||0));a.attempts++
let hits=rnd()<chance,point=eye(enemy);point.y-=.25
if(hits){
 const surface=enemy.player||enemy.partner||enemy.ally?null:clothRay(enemy,new T.Ray(origin,point.clone().sub(origin).normalize()),l+.61)
 damage(enemy,enemy.player||enemy.partner?rand(7,13)*skill.power:rand(15,25),a,surface?.point||point,surface)
}
else point.add(new V(rand(-1.8,1.8),rand(-1.3,1),rand(-1.8,1.8)))
let tip=a.prop.localToWorld(new V(0,.01,-.59))
CharacterCore.pass(origin,point,[enemy],a)
if(typeof fieldHearing!=="undefined")fieldHearing.flyby(origin,point)
trace(tip,point)
// A miss goes on to hit something, and leaves its mark there.
if(!hits&&d<45){const way=point.clone().sub(origin).normalize(),c=surfaceShot(origin,way,l+14)
if(c.distance<l+13.9){const at=origin.clone().addScaledVector(way,c.distance);if(at.distanceTo(camera.position)<40)leaveMark(c,at,way);Smash.glass(origin,way,c.distance,0);Smash.touch(c,at,way,34)}}
}
a.cool=(Ambush.active?rand(1.05,2.3):rand(.43,.93))*skill.tempo*(1+.29*(a.condition?.body||0))}
}
if(a.post&&!enemy&&hypot(p.x-a.post.x,p.z-a.post.z)>(a.roving?8:3.3))dest.set(a.post.x-p.x,0,a.post.z-p.z).normalize()
// Drop-zone rivals hold their spot until they have seen a survivor.
if((a.dropIn||a.holdPost)&&a.target)a.alerted=true
if(basin&&!enemy&&(!(a.dropIn||a.holdPost)||a.alerted)){
let mate=nearestSurvivor(a),q=mate.root.position
if(unseenBehind(a,mate))dest.set(-sin(a.root.rotation.y),0,-cos(a.root.rotation.y));else dest.set(q.x-p.x,0,q.z-p.z).normalize()
a.navTime=max(0,(a.navTime||0)-dt)
dest.applyAxisAngle(upAxis,a.navTime>0?a.navTurn:.39*sin(basin.clock*.8+(a.phase||0)))}
if(!basin&&!a.post&&(rad>25||p.z< -13.7)){dest.set(-p.x,0,-p.z).normalize();dest.applyAxisAngle(upAxis,a.strafe*.69)}
// Off to a sound, then a look round where it was.
let search=null
if(!enemy&&a.heardPoint&&(elapsed-a.heardAt<2.4||elapsed<(a.stepUntil||0))){dest.copy(a.heardPoint).sub(p);dest.y=0;if(dest.lengthSq()>.6){dest.normalize();a.searchYaw=Math.atan2(-dest.x,-dest.z)}else{dest.set(0,0,0);search=(a.searchYaw??a.root.rotation.y)+1.1*sin(elapsed*1.9)}}
CharacterCore.steer(a,dest,enemy,dt)
if(!enemy)angle=search??Math.atan2(-dest.x,-dest.z)
a.reaction=max(0,a.reaction-dt)
a.vel.lerp(dest.multiplyScalar((enemy?2.28*skill.speed:Ambush.fighting?3.3:1.31)*conditionStride(a)*(1-2.6*a.reaction)),min(1,dt*6))
if(Ambush.fighting){Ambush.hold(a,dt);angle=Ambush.face(a,angle)}
else if(a.ridge)angle=Front().hold(a,dt,angle)
if(moveActor(a,dt)){a.wander+=1.41;a.strafe=-a.strafe;if(basin&&!enemy&&a.navTime<=0){a.navTurn=(actors.indexOf(a)%2?1:-1)*1.36;a.navTime=.87}}
a.wetStep-=dt*a.vel.length()
if(p.y<0&&a.wetStep<=0&&a.vel.length()>.45){splash(p.x,p.z,.71);a.wetStep=1.21}
animateActor(a,dt,a.vel.length())
let goal=angle-(enemy?a.prop.rotation.y:0),rot=a.root.rotation.y
a.root.rotation.y+=Math.atan2(sin(goal-rot),cos(goal-rot))*min(1,dt*9)
}

function hud(){
fieldHealth.draw()
let h=Math.ceil(player.hp)
let gait=stride.slide?'Sliding':stride.low?'Prone':stride.swim?'Swimming':stride.dash?'Surge':rolling?'Rolling':restingAt?(restingAt.lie>.5?'Resting':'Seated'):jump>.02?'Airborne':stance<.83?'Crouched':runWeight>.52?'Sprint':player.vel.length()>.56?'Moving':'Standing'
let cue=$('gait')
if(cue.textContent!==gait){
cue.textContent=gait
cue.animate([{opacity:0,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:190,easing:'ease-out'})}
$('pace').style.transform='scaleX('+clamp(player.vel.length()/6.4)+')'
setText('hp',prefs.immortal&&!basin?.pvp?'∞':h);$('hpbar').style.width=h+'%';$('hpbar').style.background=h<32?'var(--alarm)':'#fff';$('health').style.setProperty('--hp',h)
setText('ammo',weapon==2?String(ammo).padStart(2,'0'):'');setText('ammoLabel',weapon==2?String(propCapacity[propIndex]):'')
setText('weaponLabel',weapon==2?(gunCards[propIndex].label):'Field knife')
if(Crates.busy)$('pick').hidden=true
setText('alive',actors.slice(1).filter(a=>a.hp>0).length);setText('kills',kills)
GunFeel.drawMark();$('mark').style.opacity=hit>0&&!meleeFX?.contact?1:0;$('dmg').style.opacity=hurt;$('ping').style.opacity=hurt
$('toast').hidden=toastTime<=0
let status=reload?'Reloading':!ammo&&weapon==2?keyName('KeyR')+'   /   Reload':''
$('reloadBar').style.transform='scaleX('+(reload?1-reload/1.56:0)+')'
$('health').classList.toggle('critical',player.hp<30)
if(!status&&!traversal&&!restingAt&&!rolling&&!Crates.busy){let path=travelRoute();if(path)status=keyName('Space')+'  /  '+path.label}
if(!status&&slideReady())status=keyName('Mouse0')+'   /   Slide kill'
if(!status&&dropReady())status=keyName('Mouse0')+'   /   Drop kill'
if(!status&&basin?.pvp&&DuelKills.target())status=keyName('Mouse0')+'   /   Takedown'
if(!status&&takedownTarget())status=keyName('KeyQ')+'   /   Slit throat'
$('status').hidden=!status;setText('status',status)
drawCompass(compass,yaw)
fieldHud()
if(unarmed&&!carrying&&!useFX){
 setText('weaponLabel',Mango.basket?'Mango basket':clinch?'Grapple':'Unarmed')
 setText('ammo','');setText('ammoLabel',Mango.basket?'':clinch?keyName('Mouse0')+'  Strike':keyName('Mouse2')+'  Hold')
}
if(basin)basinHud()
trailHud();craftDrawMarks();bleedHud();GunBar.paint()
}
// Drops of blood and bullet streaks in the air.
function stepBits(dt){
for(let list of [blood,traces])for(let i=list.length-1;i>=0;i--){
let a=list[i];a.life-=dt
if(a.vel){
a.vel.y-=dt*10;a.obj.position.addScaledVector(a.vel,dt)
let p=a.obj.position
if(a.water)a.obj.quaternion.setFromUnitVectors(upAxis,a.vel.clone().normalize())
if(a.water?p.y<0:p.y<=solidY(p.x,p.z)+.009){

a.life=-1}}
if(a.life<0){retireBit(a.obj);list.splice(i,1)}}
}
function tick(dt){
if(Campaign.cinematic){endTakedown(true);elapsed+=dt;return}
fieldHealth.enforce()
if(basin){if(basin.paused)return;stepBasin(dt);if(basin.pvp&&Arena.step(dt)){elapsed+=dt;stepBits(dt);updateSteam(dt);return}if(basin.ended)return}
if(Skydive.cinema){elapsed+=dt;Skydive.frame(dt);return}
LodgeLand.look(player.root.position);elapsed+=dt;stepExpedition(dt);weaponSpring.advance(dt)
Smash.step(dt);updateDamage(dt);updateContacts(dt);updateBleeding(dt);stepField(dt);if(typeof stepVillagers==='function')stepVillagers(dt);if(typeof CustomCast!=='undefined')CustomCast.step(dt);stepRooms(dt);stepHomeDoors(dt);if(!collapse)supplies(dt);updateSteam(dt);updateFoxes(dt)
fireWait=GunFeel.cool(fireWait,dt);GunFeel.recoil(dt);swap=max(0,swap-dt);kick=GunFeel.kickNow();swing=max(0,swing-dt);shake*=Math.exp(-dt*21)
hurt=max(0,hurt-dt*1.07);hit-=dt;toastTime-=dt
GunFeel.reloadStep(dt)
if(collapse){if(rolling)resetRoll();updateFall(dt);if(basin&&!basin.pvp){setText('downText','Down')}}
else if(bearGrip){pinView(dt)}
else if(DuelKills.held){}
else if(takedown)stepTakedown(dt)
else if(Crates.busy)Crates.play(dt)
else if(!breachPlay){updatePlayer(dt);advanceMelee(dt);stepLunge();stepExchange(dt);if((shoot||GunFeel.wanted())&&weapon===2)attack()}
if(!TheatreWorld.active&&typeof stepFrontierPatrols==='function')stepFrontierPatrols(dt)
for(let a of actors){
if(state!='play')break
tickClothFX(a,dt)
if(takedown?.a===a&&a.hp>0){followCloth(a);continue}
if(a.hp<=0){
if(a.fall){poseFall(a,dt);followCloth(a);if(a.fall.time>=3.85&&!basin?.guest)keepFallen(a)}
continue}
if(!a.player&&a.hp>0){if(a===meleeFX?.held||a===clinch?.a){a.reaction=max(0,a.reaction-dt);animateActor(a,dt,0);if(a===clinch?.a)heldReaction(a,clasp)}else if(Campaign.guest())animateActor(a,dt,a.vel.length());else if(basin?.guest)applyReplica(a,dt);else if(basin&&a.partnerHeld)animateActor(a,dt,0);else outerPatrol(a,dt);updatePatrolArt(a);followCloth(a)}
}
partnerTakedown(dt);partnerScene(dt)
stepBits(dt)

LegendKills.step(dt);LegendPowers.step(dt)
if(!basin&&!cleared&&!Dropzone.armed&&activePatrols&&state=='play'&&player.hp>0&&actors.slice(1).every(a=>a.hp<=0)){
cleared=true;toast('Area clear   /   '+keyName('KeyN')+' for new patrols')}
}
let last=0,due=0,previousState=''
function run(ms){
requestAnimationFrame(run)
if(state!=='play'){hideGlass();$('crosshair').hidden=true}
if(typeof pollMenuPad==='function')pollMenuPad(ms)
if(state==='survey'){last=ms*.001;previousState=state;survey();return}
if($('mapSheet').open)closeSurvey(false)
// 2.24: talking to a villager is 'pack' too, but the world goes on around you.
let talk=state==='pack'&&typeof TownLife!=='undefined'&&TownLife.talking()
let seconds=ms*.001,changed=state!==previousState,resting=['lost','paused','pack'].includes(state)&&!talk
if(document.hidden||resting&&!refreshWorld){last=seconds;previousState=state;return}
if(!changed&&!refreshWorld&&ms+.8<due)return
let interval=state==='menu'?100:1000/(prefs.cap||1000)
due=changed||refreshWorld||ms-due>interval?ms+interval:due+interval
// A long frame counts as a twentieth of a second at most, and tick() below never
// steps further than 23 ms, so nothing is carried through a wall by a stall.
let dt=changed?.001:min(.05,max(0,seconds-last))
const began=performance.now()
if(changed&&state==='play'&&!['paused','pack','survey'].includes(previousState))Warm.begin()
last=seconds;previousState=state;refreshWorld=false
if(basin?.pvp)dt*=Match.pace()
now+=dt
if(typeof TheatreWorld!=="undefined"&&TheatreWorld.active)TheatreWorld.frame(dt)
if(state=='play'){
for(let left=dt;left>0&&state=='play';left-=.023)tick(min(.023,left))
if(!collapse&&state==='play'&&!Campaign.cinematic&&!Skydive.cinema)hud()
if(typeof Campaign!=='undefined'&&Campaign.active&&state==='play')Campaign.frame(dt)
}
else if(talk)TownLife.talkFrame(dt)
DeathView.watch()
if(basin?.pvp)Arena.frame()
if(state=='menu'){lookStart();camera.rotation.set(pitch,yaw,0,'YXZ')}if(state!='paused'&&state!=='pack'){animateWorld(now);fauna.forEach(f=>f(now,dt));if(!breachPlay&&!Campaign.cinematic&&!Skydive.cinema)hands(dt);if(state==='play')Skydive.render(dt);Dropzone.step(dt);Economy.step(dt);TownLife.step(dt);TownLook.step(dt);Gunsmith.step(dt);Arsenal.step(dt);Warcamps.step(dt);Helidrop.step(dt);Crates.step(dt);Lodges.step(dt);tickThroats(dt)}
openForest();campusLighting();Lodges.light();updatePortraitMaps();updateGrowth();treeDetail();updateTrail();survey();ShotLight.light();draw();if(typeof Theatre!=='undefined'&&Theatre.preview()&&typeof locationPreview==='function')locationPreview();viewPulse.intensity=0;if(typeof fieldDisplay!=='undefined')fieldDisplay.frame?.()
drawCrosshair();if(state==='play')Warm.step()
Sharp.frame(ms,performance.now()-began)
}
async function init(){
// Asking the driver whether each shader built well stops everything until it has.
// Only the tests need the answer.
renderer.debug.checkShaderErrors=location.search.includes('classic')&&!location.search.includes('fast')
readSettings()
let loading=document.querySelector('#load small')
loading.textContent='Preparing materials'
await loadTextures;await scans();unpackForest();Foliage.dress();loading.textContent='Growing the basin'
await new Promise(requestAnimationFrame)
seed=25237;terrain();foliage();streams()
loading.textContent='Fitting the expedition kit'
await new Promise(requestAnimationFrame)
const [raw,donor,fox]=await chars,model=fieldCast(raw,donor)
await rapierReady;armSource=model.scene;handSource=raw.scene;arms();fieldGloves();daylight();handSource=armSource=null;wildlife(fox,await glb('flightBird'));player=soldier(model,true);place(player,...startPos())
for(let i=0;i<17;i++){let a=soldier(model);a.root.visible=false;a.shadow.visible=false}
warmGibs();basinPeer=soldier(model);actors.pop();basinPeer.root.visible=basinPeer.shadow.visible=false;basinPeer.hp=0
loading.textContent='Opening the trails';await new Promise(requestAnimationFrame)
grow();prepareFists();await prepareVariants();equipPatrolArt();await surgeReady;await campAssets;await construct();craftStockWorld();buildField();prepareItems();if(typeof buildVillagers==='function')await buildVillagers();if(typeof Economy!=='undefined')Economy.build();if(typeof TownLook!=='undefined')TownLook.build();prepareBreach(model);await prepareExpedition();ImpactFX.warm();warmBits();for(const k of ['wood','plaster','stone','metal'])Fracture.core(k)
if(typeof Flight!=='undefined')await Flight.prepare(model)
await Skydive.prepare(model)
if(typeof Climb!=='undefined'&&DATA.stairway)await Climb.prepare()
player.ambushModel=model;prepareTakedown(model)
if(typeof StoryCast!=='undefined')await StoryCast.prepare(model)
Lodges.prepare()
if(typeof CustomCast!=='undefined')await CustomCast.prepare()
if(typeof RescueSaw!=='undefined')await RescueSaw.prepare()
updatePlayer(0);Arena.warm();overlay.visible=!lobbyIsOpen();$('load').hidden=true;
if(typeof Theatre!=='undefined'&&!(typeof LiveCanopyTest!=='undefined'&&location.search.includes('classic')))Theatre.init()
requestAnimationFrame(run)}
init().catch(e=>{console.error(e);$('load').textContent='Could not load the jungle. Open this file in Chrome or Edge.'})
