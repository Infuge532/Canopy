const profiles={
eco:{cap:30,scale:720,detail:0,shade:1024,mirrorOn:false,cinematic:false},
balanced:{cap:60,scale:900,detail:1,shade:2048,mirrorOn:true,cinematic:false},
ultra:{cap:60,scale:1440,detail:2,shade:4096,mirrorOn:true,cinematic:true}}
const chartSites=roamSites
const oldSites=[...camps,...ditches,...wildSites,...frontierSites.filter(c=>!c.lodge)].sort((a,b)=>Number(a.tag)-Number(b.tag))
for(let [index,site] of chartSites.entries())$('waypoint').add(new Option(site.tag+' · '+site.name,index+1))
const prefs={...profiles.eco,immortal:false,endlessSticky:false,difficulty:1,toggleCrouch:true,autoMantle:1,deathScene:matchMedia('(prefers-reduced-motion: reduce)').matches?2:0,effects:2,motion:matchMedia('(prefers-reduced-motion: reduce)').matches?0.5:1,mapRange:16,waypoint:0,fov:80,adsSensitivity:1,headBob:!matchMedia('(prefers-reduced-motion: reduce)').matches,blur:false,hudScale:1,hudOpacity:1,colorblind:0,miniSize:1,fullHud:false,cameraStyle:1,cameraNumbers:false,recording:false},prefsKey='canopy.graphics.v1'
const refreshMirror={value:0}
let refreshWorld=true
function readSettings(){
try{
let saved=JSON.parse(localStorage.getItem(prefsKey))
for(let key in prefs){
let v=saved?.[key]
if(typeof prefs[key]==='boolean'){if(typeof v==='boolean')prefs[key]=v}
else if($(key).type==='range'){if(Number.isFinite(v))prefs[key]=clamp(v,+$(key).min,+$(key).max)}
else if([...$(key).options].some(o=>o.value===String(v)))prefs[key]=Number(v)}
}catch{}
applySettings(false)}
function applyInterface(){
 for(const key of ['fov','adsSensitivity','hudScale','hudOpacity'])
  setText(key+'Value',key==='fov'?prefs[key]+'°':Math.round(prefs[key]*100)+'%')
 const root=document.body
 root.dataset.vision=String(prefs.colorblind)
 root.dataset.camera=String(prefs.cameraStyle)
 root.classList.toggle('cameraNumbers',prefs.cameraNumbers)
 root.classList.toggle('cameraStamp',prefs.recording)
 $('camExtra').hidden=prefs.cameraStyle!==2
 if(prefs.cameraStyle===2)setText('fovValue',bodyFieldAngle()+'°')
 $('fov').setAttribute('aria-valuetext',$('fovValue').textContent)
 root.style.setProperty('--hud-opacity',prefs.hudOpacity)
 root.style.setProperty('--hud-scale',prefs.hudScale)
 root.style.setProperty('--mini-size',prefs.miniSize)
 root.classList.toggle('fullHud',prefs.fullHud)
}
for(const key of ['fov','adsSensitivity','hudScale','hudOpacity'])$(key).oninput=()=>{
 prefs[key]=Number($(key).value)
 applyInterface()
}
function fitRender(){
let height=prefs.scale
ratio=min(height/innerHeight,height*16/9/innerWidth,ultra?fullRatio():1)
resize();refreshWorld=true}
function applySettings(save=true,render=true){
if(render)refreshWorld=true
if(!prefs.toggleCrouch)crouchLatch=false
if(typeof setEffectsMode==='function')setEffectsMode()
let mode=Object.keys(profiles).find(k=>Object.entries(profiles[k]).every(([n,v])=>prefs[n]===v))
for(let button of document.querySelectorAll('[data-look]'))button.setAttribute('aria-pressed',button.dataset.look===mode)
for(let key in prefs){
if(typeof prefs[key]==='boolean')$(key).checked=prefs[key]
else $(key).value=prefs[key]}
applyInterface()
let label=({eco:'Low power',balanced:'Balanced',ultra:'Ultra'})[mode]||'Custom'
setText('lookName',label)
setText('optInfo',({eco:'Uses less CPU and GPU power with fewer detail passes.',balanced:'Sharper scenery and reflected trees at a moderate cost.',ultra:'Full lens effects, dense foliage and smooth edges.'})[mode]||'Custom graphics. Lower the frame limit to reduce processing.')
if(render){
let prev=ultra
ultra=prefs.cinematic&&prefs.scale>=1080
if(prev!==ultra||film.samples!==(ultra?4:0)){film.samples=ultra?4:0;film.dispose()}
if(sun.shadow.mapSize.x!==prefs.shade){
sun.shadow.mapSize.set(prefs.shade,prefs.shade)
sun.shadow.map?.dispose();sun.shadow.map=null}
refreshMirror.value=Number(prefs.mirrorOn)
lastCell='';renderIndex=0;renderer.shadowMap.needsUpdate=true
fitRender()}
if(prefs.immortal&&player){fieldHealth.enforce();if(!collapse){setText('hp','∞');$('hpbar').style.width='100%'}}
$('hp').classList.toggle('protected',prefs.immortal)
if(save)try{localStorage.setItem(prefsKey,JSON.stringify(prefs));setText('optSaved','Saved on this device')}catch{setText('optSaved','Applied for this session')}}
for(let b of document.querySelectorAll('[data-look]'))b.onclick=()=>{Object.assign(prefs,profiles[b.dataset.look]);applySettings()}
for(let key in prefs)$(key).onchange=()=>{
let input=$(key)
if(key==='cameraStyle'&&(prefs.cameraStyle===2)!==(input.value==='2')){
 // Keep explicit choices separate so switching lenses never overwrites the
 // player's normal blur preference (including an older saved preset).
 const body=input.value==='2'
 try{
  localStorage.setItem(body?'canopy.blur.normal':'canopy.blur.body',String(prefs.blur))
  const previous=localStorage.getItem(body?'canopy.blur.body':'canopy.blur.normal')
  prefs.blur=previous===null?body&&prefs.motion>0:previous==='true'
 }catch{}
}
prefs[key]=input.type==='checkbox'?input.checked:Number(input.value)
applySettings(true,Object.hasOwn(profiles.eco,key))}
$('quality').onclick=$('lobbySettings').onclick=()=>{$('options').showModal();$('options').scrollTop=0}
$('options').addEventListener('close',()=>{if(bindingCapture){bindingCapture=null;showBindings()}})
addEventListener('resize',fitRender)

const difficultyLevels=[
{range:10,tempo:1.42,speed:.78,accuracy:.47,power:.7},
{range:15,tempo:1,speed:1,accuracy:.73,power:1},
{range:18,tempo:.83,speed:1.1,accuracy:.92,power:1.16},
{range:21,tempo:.69,speed:1.18,accuracy:1.14,power:1.34}]
