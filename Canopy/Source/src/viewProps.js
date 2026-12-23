// Camera-local prop art, with one authored glove rig shared across variants.
// Names, magazines and handling for every gun. Models and finds are in arsenal.js.
const propNames=['','pistol','smg','sniper','magnum','trench','sawed','viper','hammer','blackwater','midas','tempest','dragonbreath','eclipse','wraith','leviathan',
 'kestrel','boar','cricket','hornet','bulldog','ranger','jackal','mantis','condor','drover','badger','gator','rhino','falcon','longbow','mule','frostbite','bloodmoon','stormcaller','singularity',
 'rivet','flare','brushcutter','harpoon','yellowjacket','ricochet','ironwood','mirage','tidecaller','lantern','bramble','hydra','stormcrown','starfall'],propCapacity=[30,12,40,6,6,6,2,30,100,10,7,40,12,5,50,12,20,7,28,32,25,15,30,36,20,8,7,5,75,8,8,50,36,30,32,4,18,1,45,1,36,10,100,30,6,40,80,8,5,3],propStock=propCapacity.slice()
// Per-gun handling, indexed like propNames: rifle, pistol, SMG, sniper.
// The rifle hits harder and holds its damage at range. The SMG fires much
// faster, kicks less and fades past close range. A sniper hit always drops a rival.
// Guns 11 to 15, 32 to 35 and 40 to 49 are the legendary and mythic finds (see gunCards in arsenal.js).
const gunWait=[.118,.245,.066,.95,.4,.82,.26,.135,.088,.38,.32,.082,.3,1.15,.068,.2,.075,.36,.055,.075,.105,.21,.092,.088,.15,.55,.42,.75,.1,.7,.5,.1,.07,.1,.1,.9,.2,.5,.062,.9,.07,.26,.12,.11,.7,.065,.095,.55,1.1,1.2],gunKick=[.67,.53,.26,.95,1.15,1.5,1.9,.86,.6,.98,1.45,.55,1.35,1.3,.42,.8,.5,1.35,.2,.34,.5,.62,.5,.4,.95,1,1.25,1.5,.7,.85,1.1,.55,.32,.5,.45,1.2,.5,1,.24,1.1,.3,.6,.62,.5,1.4,.26,.7,1.3,1.25,1.4],gunReach=[68,68,68,150,68,40,26,68,68,120,68,95,44,220,120,200,45,68,45,60,60,90,64,80,110,100,40,80,80,150,180,70,70,90,110,120,55,60,45,40,55,70,75,85,35,55,75,40,200,150],scopeFov=9
// Reload speed, and the guns that keep firing while the trigger is down.
const gunReload=[1,1.1,1.05,.8,.72,.66,.85,.92,.44,.9,.95,1.05,.62,.7,1.2,1,1.2,.9,1.3,1.1,1,1,1.1,.95,.85,.7,.7,.65,.5,.95,.8,.8,1.15,1.05,1.1,.8,1,1.1,1.05,.8,1.15,1.1,.45,.9,.65,1.1,.5,.7,.75,.7],gunAuto=new Set([0,2,7,8,11,12,14,16,18,19,20,22,23,24,28,31,32,33,34,38,40,42,43,45,46]),gunScoped=new Set([3,9,13,15,29,30,48])
const gunTone=[1,1.14,1.46,.66,.74,.56,.5,.84,.78,.72,.58,.9,.52,.6,1.2,.7,1.35,.6,1.6,1.35,1,.92,1.12,1.06,.78,.72,.6,.52,.74,.8,.66,.95,1.3,.86,.95,.45,1.5,.8,1.5,.55,1.45,1.2,.8,1,.5,1.4,.75,.5,.62,.4],gunLoud=[1,.9,.62,1.25,1.15,1.35,1.45,1.08,1,1.1,1.4,1.05,1.4,1.5,.85,1.2,.7,1.3,.55,.7,.85,1.05,.9,.95,1.15,1.15,1.3,1.4,1.1,1.05,1.2,.95,.75,1.05,1.05,1.4,.55,.9,.6,.8,.7,.95,1.1,.95,1.35,.7,1.1,1.35,1.45,.6]
// Share of the rifle's damage each bullet or pellet does.
const gunHit=[1,1,.72,1,2.1,.42,.37,1.3,1.08,4.2,5.2,1.55,.55,9.5,2.3,6,.62,2.4,.55,.8,1.25,1.7,.95,1.15,1.8,3.2,.36,4.5,1.35,4,5,1.1,1.15,1.4,1.9,4.5,1.1,1,.5,2.2,.78,1.3,1.05,1.25,.4,.7,1.1,.42,7,2]
// Where the SMG and the shotguns start to fade, over how many metres, and how
// much they lose by the end: [start, span, loss]. Range tune-ups stretch it.
const gunFade={2:[14,26,.45],5:[9,22,.8],6:[4,11,.8],12:[12,24,.7],
 16:[10,20,.5],18:[10,20,.5],19:[16,24,.45],20:[14,24,.4],22:[24,30,.25],26:[8,20,.8],32:[22,30,.3],
 38:[10,20,.5],40:[16,26,.4],44:[8,20,.75],45:[14,24,.4],47:[10,22,.7]}
// far stretches the distances where the SMG and shotguns start to fade (Range tune-up).
function gunPower(amount,gun,distance,hp=100,count=1,far=1){
 // A round that came through a wall has less left (smash.js).
 if(Smash.carry<1&&amount<105)amount*=Smash.carry
 distance/=far
 if(gun===3)return amount===105&&hp<=105?amount:400
 if(amount===105&&hp<=105)return amount
 if(gun===2&&amount<105)return amount*.72*gunFadeAt(2,distance)
 if(gunPellets[gun])return amount*gunHit[gun]*count*gunFadeAt(gun,distance)
 if(gun>3)return amount*gunHit[gun]
 return amount
}
function gunFadeAt(gun,distance){const f=gunFade[gun];return f?1-f[2]*clamp((distance-f[0])/f[1]):1}
// Gunsmith tune-ups travel with each shot as one number, damage level times 4
// plus range level, so a partner's upgraded gun hits as hard on the host.
const gunUpCode=u=>Number.isInteger(u)&&u>0&&u<16?u:0
function gunBoostOf(u){return 1+.08*(gunUpCode(u)>>2)}
function gunFarOf(u){return 1+.1*(gunUpCode(u)&3)}
function gunShotCode(g){return typeof Gunsmith!=='undefined'?Gunsmith.code(g):0}
const gunReachOf=g=>gunReach[g]*gunFarOf(gunShotCode(g))
function scopedIn(){return compactActive&&gunScoped.has(propIndex)&&weapon===2&&!unarmed&&zoom>.35}
// Patrols are normally hidden past 33 m. The sniper scope and spyglass see further.
function patrolSight(){return scopedIn()?gunReach[propIndex]-10:spy>.2?95:33}
function drawCrosshair(){
 const el=$('crosshair')
 const on=state==='play'&&weapon===2&&!unarmed&&!carrying&&!meleeFX&&!collapse&&!Campaign.cinematic&&!Skydive.cinema&&!Skydive.air&&!useFX&&!restingAt&&!traversal&&!rolling&&!heldToken&&!placement&&!bearGrip&&!breachBusy()&&!stride.swim&&pickupTime<=0&&zoom<.3
 el.hidden=!on
 if(!on)return
 // Body camera lets the gun lead the view, so follow where the shot will go.
 let x=.5,y=.5
 if(camStyle()===2){
  camera.updateMatrixWorld()
  const v=weaponSpring.direction().add(camera.position).project(camera)
  x=.5+v.x/2;y=.5-v.y/2
 }
 el.style.left=x*100+'%';el.style.top=y*100+'%'
 el.style.opacity=((1-smooth(zoom/.3))*(reload||inspection>0||swap>.15?.35:1)).toFixed(2)
 // Call of Duty style: at rest the four lines sit open; firing pulls them in
 // tight on the dot, aiming collapses them onto it, and moving pushes them out.
 const now=performance.now()/1000,dt=min(.1,now-(crossAt||now));crossAt=now
 const firing=GunFeel.since<.32,moving=clamp(player.vel.length()/5),air=jump>.02?1:0
 const goal=firing?3:(11+9*moving+6*runWeight+8*air)*(1-smooth(zoom/.3))+2*smooth(zoom/.3)
 crossGap+=(goal-crossGap)*(1-Math.exp(-dt*(goal<crossGap?22:9)))
 el.style.setProperty('--gap',(crossGap+kick*2).toFixed(1)+'px')
}
let crossGap=11,crossAt=0
let compactActive=false,propIndex=0,compactFrame,fieldGlyph,defaultGlyph
const viewRig=group(overlay),viewHands=[],viewModels=[null],viewAssets=Promise.all(propNames.slice(1,4).map(glb))
viewRig.visible=false
const patrolSculpt=glb('patrol')
function equipPatrolArt(){
 if(!viewModels.patrol)return
 for(let a of actors)if(!a.player)dressPatrolProp(a)
}
function dressPatrolProp(a){
 if(!viewModels.patrol||!a.prop||a.relief)return
 let model=viewModels.patrol.clone()
 a.relief={model,old:a.prop.children.filter(o=>o!==a.spark)}
 a.prop.add(model);model.visible=false
}
function updatePatrolArt(a){
 if(!a.relief||!a.prop.visible)return
 let show=camera.position.distanceToSquared(a.root.position)<(prefs.detail?180:82)
 if(a.relief.model.visible===show)return
 a.relief.model.visible=show
 for(let o of a.relief.old)o.visible=!show
}
function remoteVariant(a,index){
 if(!a?.prop||!a.partner)return
 // A change of gun dips out of sight and comes up as the new one.
 if(a.shownGun===undefined)a.shownGun=index
 if(a.stowed){a.shownGun=index;a.wasStowed=true}
 else if(a.wasStowed){a.wasStowed=false;a.swapTime=.22}
 else if(index!==a.shownGun){if(!(a.swapTime>0))a.swapTime=.44;if(a.swapTime<=.24)a.shownGun=index}
 index=a.shownGun
 if(!a.models){
  a.models={old:a.prop.children.slice(),clones:[null]}
 }
 if(index&&!a.models.clones[index]&&viewModels[index]){
  const prop=index<4?viewModels[index].clone():Arsenal.worldModel(index),hand=index===1||!!gunHold[index]&&!gunHold[index].long
  prop.visible=true;a.prop.add(prop)
  prop.position.y-=hand?.02:0;prop.position.z-=hand?.038:0
  a.models.clones[index]=prop
 }
 for(let m of a.models.old)if(m!==a.spark)m.visible=!index
 for(const [k,o] of a.models.clones.entries())if(o)o.visible=k===index
}
function propReset(){
 propIndex=0;compactActive=false
 propStock.splice(0,propStock.length,...propCapacity);$('fieldKeys').dataset.active=''
}
async function prepareVariants(){
 let art=[...await viewAssets,await patrolSculpt]
 let grain=canvasTex(512,512,(c,w,h)=>{
  c.fillStyle='#e0dedb';c.fillRect(0,0,w,h)
  for(let i=0;i<46000;i++){
   c.fillStyle=i%4?'#272b2d44':'#ffffffaa'
   c.fillRect(i*471.079%512,i*143.651%512,i%19===0?6:1,.86)
  }
  c.lineWidth=.85
  for(let i=0;i<670;i++){
   let x=(i*155.763)%512,y=(i*317.363)%512
   c.strokeStyle=i%2?'#fcf9d868':'#3c392f73'
   c.beginPath();c.moveTo(x,y);c.lineTo(x+6+11*cos(i*.317),y+4*sin(i*.72));c.stroke()
  }
  for(let i=0;i<120;i++){
   c.fillStyle='#423f3731';c.fillRect(i*47.41%512,i*71.714%512,.59,2+i%13)
  }
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4
 for(let [index,{scene:model}] of art.entries()){
  viewRig.add(model);if(index===3)viewModels.patrol=model;else viewModels.push(model)
  model.rotation.y=PI/2;model.scale.setScalar([.286,.63,1.11,.77][index])
  model.position.set(0,[.006,-.011,-.012,-.018][index],[0,.032,-.067,-.085][index])
  if(index===3)model.visible=false
  model.traverse(m=>{
   if(!m.isMesh)return
   let mat=m.material
   mat.map=grain;mat.bumpMap=grain;mat.bumpScale=.0006;mat.envMapIntensity=1.18
   if(mat.name.includes('Glass'))shadeFieldGlass(m)
   else{
     mat.color.multiplyScalar(mat.name.includes('Olive')?.67:mat.name.includes('Slate')?.91:1.08)
     mat.roughnessMap=grain
     mat.roughness=Math.min(.83,mat.roughness*1.34)
     mat.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float wear=abs(dot(normalize(vNormal),normalize(vViewPosition)));
        float abrasion=pow(clamp(1.-wear,0.,1.),5.);
        diffuseColor.rgb+=vec3(.018,.021,.024)*abrasion;
        roughnessFactor=mix(roughnessFactor,.34,abrasion*.36);
      `)
     }
    }
   m.frustumCulled=false
  })
 }
 Arsenal.prepare()
 // Reuse the original Canopy artwork, including its material and surface
 // wear. This lives in the regular foreground pass, even outside zoom.
 const original=rig.children.find(g=>g.isGroup&&g.children.some(o=>o.renderOrder===4&&o.material?.map))
 if(original){
  defaultGlyph=original.children.find(o=>o.renderOrder===4)
  compactFrame=original.clone()
  compactFrame.position.set(0,.129,.044)
  compactFrame.scale.set(.965,.96,.91)
  fieldGlyph=compactFrame.children.find(o=>o.renderOrder===4)
  box(compactFrame,black,0,-.076,.009,.069,.039,.132,.008)
  box(compactFrame,graphite,0,-.067,.009,.076,.013,.139,.005)
  // Merge repeated opaque materials once. Keep the transparent layers
  // independent, including the original glyph's rendering order.
  const layers=compactFrame.children.filter(child=>child.material?.transparent)
  compactFrame.remove(...layers)
  stitch(compactFrame)
  compactFrame.add(...layers)
  compactFrame.visible=false
  viewRig.add(compactFrame)
 }
 for(let side of [1,-1]){
  let palm=freeHand.clone(),arm=group(overlay)
  viewRig.add(palm);palm.scale.set(side*.79,.79,.79)
  addFittedSleeve(arm);palm.visible=true;arm.visible=false
  viewHands.push({side,palm,arm})
 }
}
function chooseVariant(i){
 if(carrying||restingAt||rolling||traversal||meleeFX||useFX||reload||!propNames[i]&&i!==0)return
 if(!Arsenal.has(i)){Arsenal.missing(i);return}
 if(weapon!==2)equip(2)
 if(i===propIndex)return
 propStock[propIndex]=ammo;propIndex=i;ammo=propStock[i];compactActive=i!==0
 $('fieldKeys').dataset.active=propNames[i];reload=inspection=inspectWeight=0;swap=.34;shoot=aim=false
 noise(1480,.12,.12);noise(681,.13,.098,.065)
}
function variantFrame(dt){
 let on=compactActive&&rig.visible&&!traversal&&!rolling&&!restingAt&&!collapse&&!useFX&&pickupTime<=0
 const glass=on&&(propIndex===2||gunScoped.has(propIndex))&&!unarmed&&state==='play'&&swap<.15
 const shade=glass?showGlass(propIndex):hideGlass()
 viewRig.visible=on&&!(gunScoped.has(propIndex)&&shade>.84)
 for(let {arm} of viewHands)arm.visible=viewRig.visible
 if(!on){if(compactActive)rig.visible=false;return}
 rig.visible=false
 const selected=propIndex||1,hold=gunHold[selected],long=hold?!!hold.long:selected!==1
 if(compactFrame){compactFrame.visible=selected===2;fieldGlyph.visible=glass&&zoom>.67}
 for(let k=1;k<viewModels.length;k++)viewModels[k].visible=k===selected
 // 2.25: ReloadWorks poses the gun and the support hand through a reload.
 const RW=typeof ReloadWorks!=='undefined',cycle=reload>0&&!RW?1-reload/1.56:0,arc=sin(PI*cycle),reach=smooth((cycle-.08)/.28)*(1-smooth((cycle-.51)/.29))
 let w=inspectWeight,motion=min(1,player.vel.length()/4)*(1-zoom),walkBeat=motion*sin(walk)
 viewRig.position.set(mix(long?.163:.112,0,zoom)+.009*walkBeat-.045*arc-.077*w,
    mix(long?-.158:-.123,long?-.135:-.095,zoom)+.004*sin(now*2)+.008*motion*cos(2*walk)-.107*runWeight-.035*arc-.048*landing+.08*w,
    (long?-.476:-.49)+.046*kick*GunFeel.back()+.073*zoom-.04*w+.03*arc)
 if(glass&&gunScoped.has(propIndex))viewRig.position.y-=shade*.136
 Arsenal.frame(selected,cycle)
 viewRig.rotation.set(.043+.075*kick*GunFeel.tip()-.092*runWeight+.3*arc+up*.013+swayY*.11,
    ((long?.166:.202)+swayX*.22)*(1-zoom)+.34*arc+runWeight*.48+1.02*w,
    -.047*(1-zoom)-.64*arc+.18*runWeight+.016*walkBeat-.44*w,'YXZ')
 // Iron sights: level the gun and bring its sight line to the middle of the view.
 if(hold&&!gunScoped.has(selected)){
  const w=smooth(zoom)*(1-arc)
  viewRig.rotation.x-=.043*w;viewRig.position.y=mix(viewRig.position.y,-hold.sight-.0035,w)
 }
 if(selected===2&&compactFrame){
  // Retain the same existing zoom path and follow the authored hand pose.
  const frameBlend=smooth(zoom)
  viewRig.position.y+=frameBlend*(.135-compactFrame.position.y)
  viewRig.rotation.x-=frameBlend*.043
 }
 GunMotion.pose(viewRig,selected)
 for(let {side,palm,arm} of viewHands){
  const support=side<0
  let r=support?reach:0
  palm.position.set(support?-.038-.069*r:.031,support?-.049-.081*r:-.055,support?.112-.03*r:.141)
  if(long){
   let span=selected===2?-.069:-.148
   palm.position.set(support?-.042-.073*r:.038,support?-.076-.103*r:-.079,support?mix(span,.13,r):selected===2?.155:.204)
  }
  if(hold){
   const p=support?hold.l:hold.r,pump=support&&viewModels[selected].userData.pump
   palm.position.set(p[0]-(support?.07*r:0),p[1]-(support?.1*r:0),support?mix(p[2],.1,r):p[2])
   if(pump)palm.position.z+=pump.position.z-pump.userData.home.p.z
  }
  palm.rotation.set(-1.18+.63*r,support?-.29-.43*r:.26,side*.24-.22*r,'YXZ')
  let weights=palm.children[0].morphTargetInfluences
  if(weights){weights[0]=.12+(support?.091:0)+r*.54;weights[1]=.06+.23*r;weights[2]=.12+.027*sin(3*now)}
  if(!support&&!RW)GunMotion.rightHand(selected,palm)
  tether(arm,palm.getWorldPosition(new V()),new V(side*.381,-.428,-.03))
 }
 if(RW)ReloadWorks.compact(selected,dt)
}

// Neutral soft highlights across the existing dark material. One tiny static
// texture, projected in prop space so the original model UV seams stay hidden.
function shadeFieldGlass(m){
 const g=m.geometry,p=g.attributes.position,uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
 m.updateWorldMatrix(true,false)
 let points=[],bounds=new T.Box3()
 for(let i=0;i<p.count;i++){
  let q=new V().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
  points.push(q);bounds.expandByPoint(q)
 }
 let s=bounds.getSize(new V())
 points.forEach((q,i)=>uv.setXY(i,(q.x-bounds.min.x)/(s.x||1),(q.y-bounds.min.y)/(s.y||1)))
 g.setAttribute('uv',uv)
 let reflection=canvasTex(256,256,(c,w,h)=>{
  let light=c.createLinearGradient(14,0,160,h)
  for(let [k,ink] of [[0,'#657379'],[.22,'#364344'],[.42,'#1b2021'],[.59,'#202a2d'],[.79,'#394642'],[1,'#131922']])light.addColorStop(k,ink)
  c.fillStyle=light;c.fillRect(0,0,w,h)
  let edge=c.createRadialGradient(128,128,28,128,128,132)
  edge.addColorStop(0,'#0c111500');edge.addColorStop(.85,'#15191b33');edge.addColorStop(1,'#060b0ddd')
  c.fillStyle=edge;c.fillRect(0,0,w,h)
  c.strokeStyle='#f6ebe254';c.lineWidth=2.1
  c.beginPath();c.arc(128,128,121,3.6,4.9);c.stroke()
 })
 let mat=m.material
 mat.bumpMap=null;mat.map=reflection;mat.color.set(0xe6e4de)
 mat.metalness=.16;mat.roughness=.19;mat.envMapIntensity=.72
}

// Zoom and input are untouched. These are two presentations of the same
// in-game artwork, with a single cached 2D surround for the circular view.
// How far each found scope zooms in.
const gunGlass={9:-22,13:-27,15:-20,29:-20,30:-23,48:-24}
function glassFovShift(index,v){
 return gunGlass[index]?gunGlass[index]*smooth(v):index===3?(scopeFov-39)*smooth(v):index===2?13*v:0
}
function hideGlass(){
 const node=$('glassView')
 if(!node.hidden)node.hidden=true
 return 0
}
function showGlass(index){
 const full=gunScoped.has(index),w=smooth((zoom-(full?.19:.11))/(full?.66:.62))
 if(w<.004)return hideGlass()
 const host=$('glassView'),lens=$('glassLens')
 const mode=full?'halo':'prism'
 const size=min(1536,max(832,Math.round(min(innerWidth,innerHeight)*min(devicePixelRatio,1.5))))
 host.dataset.frame=mode
 const nativeFrame=!full&&!!compactFrame
 lens.style.visibility=nativeFrame?'hidden':''
 if(!nativeFrame&&(lens.dataset.cached!==mode||lens.width!==size)){
  lens.dataset.cached=mode
  lens.width=lens.height=size
  paintGlass(lens.getContext('2d'),size,full)
 }
 host.hidden=false
 host.style.opacity=w>.997?'1':w.toFixed(3)
 const flight=full?(1-smooth((zoom-.1)/.89))*prefs.motion:0
 lens.style.transform=flight<.001?'none':'scale('+(1-flight*.075).toFixed(3)+')'
 return w
}
function paintGlass(c,size,full){
 if(!c)return
 c.save();c.scale(size/1000,size/1000);c.translate(500,500)
 function paint(gradient,...stops){
  for(let [pos,ink] of stops)gradient.addColorStop(pos,ink)
  return gradient
 }
 function radial(radius,...stops){return paint(c.createRadialGradient(0,0,0,0,0,radius),...stops)}
 function stroke(r,ink,w,a=0,b=TAU){
  c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=ink;c.lineWidth=w;c.stroke()
 }
 if(full){
  // Diffuse graphite, two stepped bands and a soft reflected highlight.
  const shell=paint(c.createLinearGradient(110,-500,-150,480),
   [0,'#424542'],[.12,'#292d2b'],[.34,'#171b1b'],[.64,'#131617'],[.86,'#212321'],[1,'#31332e'])
  const rim=paint(c.createLinearGradient(-350,-440,290,450),
   [0,'#75766b'],[.26,'#343634'],[.6,'#171916'],[.85,'#444841'],[1,'#232423'])
  stroke(465,'#080a0a',80)
  stroke(469,shell,52)
  stroke(493,'#0f1111',9)
  stroke(486,rim,3.4)
  stroke(475,'#080b0bb0',5)
  stroke(471,'#62635955',2)
  stroke(449,'#101213',17)
  stroke(457,rim,3)
  stroke(441,'#090d0c',11)
  stroke(435,'#272b27',2.4)
  stroke(432,'#080a09',6)
  // An irregular, deliberately muted finish. The local sequence leaves the
  // map, wildlife and round seed identical for every graphics preset.
  let value=125
  function sample(){value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296}
  for(let i=0;i<22000;i++){
   let a=sample()*TAU,r=436+sample()*55
   c.fillStyle=i%3?'#06070338':'#ede7db20'
   c.fillRect(cos(a)*r,sin(a)*r,.65+sample()*1.5,.65+sample())
  }
  for(let i=0;i<105;i++){
   let a=sample()*TAU,r=sample()>.6?457:485
   stroke(r+sample()*3-1,'#dedad14d',sample()*1.6,a,a+sample()*.027)
  }
  c.save();c.beginPath();c.arc(0,0,431,0,TAU);c.clip()
  c.fillStyle=radial(431,[0,'#c1c1b900'],[.61,'#a8b8b903'],[.82,'#20303012'],[.94,'#1e292843'],[.991,'#0e1413ba'],[1,'#080908ee'])
  c.fillRect(-436,-436,872,872)
  c.fillStyle=paint(c.createLinearGradient(-200,-410,210,410),
   [0,'#ede8da1d'],[.26,'#e7eee402'],[.73,'#14202000'],[1,'#83979216'])
  c.fillRect(-436,-436,872,872)
  stroke(426,'#e2e2cd35',2,3.72,4.95)
  c.restore()
 }
 // The same tiny red artwork as the base game. No luminous chevrons,
 // status lights or extra graphics. A simple fallback protects older art.
 const glyph=fieldGlyph?.material.map.image
 if(glyph){
  c.shadowBlur=size*.003;c.shadowColor='#160908b2'
  c.imageSmoothingQuality='high'
  c.drawImage(glyph,-22,-22,44,44)
  c.shadowBlur=0;c.drawImage(glyph,-22,-22,44,44)
 }else{
  stroke(14,'#ff452c',1.6)
  c.fillStyle='#ff412a';c.beginPath();c.arc(0,0,2.2,0,TAU);c.fill()
 }
 c.restore()
}

// These transparent quads are display artwork. Center them in the foreground
// projection after breathing and hand animation, independently of the scene.
const displayCenter=new V()
function centerScreenArtwork(){
 if(!defaultGlyph)return
 defaultGlyph.visible=rig.visible&&zoom>.67
 for(let mark of [defaultGlyph,fieldGlyph]){
  if(!mark?.visible)continue
  let parent=mark.parent
  parent.updateWorldMatrix(true,false)
  let home=mark.userData.displayHome??=mark.position.clone()
  displayCenter.copy(home).applyMatrix4(parent.matrixWorld)
  displayCenter.x=displayCenter.y=0
  mark.position.copy(parent.worldToLocal(displayCenter))
 }
}
