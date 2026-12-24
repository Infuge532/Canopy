// How the guns handle: aim and sprint-out times, recoil, staged reloads, hit
// marks and muzzle flash. Damage, rate of fire and magazines are in viewProps.js.
// Times are seconds, angles are degrees in the tables and radians in use.
const GunFeel=(()=>{
 const RAD=PI/180,EASE=2.2,LOADED=.6,FLASH=.03,BUFFER=.1
 const classes={pistol:[.16,.1],smg:[.2,.13],shotgun:[.23,.15],rifle:[.25,.18],marksman:[.36,.26],lmg:[.38,.26],sniper:[.48,.35]}
 const kinds=['rifle','pistol','smg','sniper','pistol','shotgun','shotgun','rifle','lmg','marksman','pistol','rifle','shotgun','sniper','rifle','marksman',
  'pistol','pistol','smg','smg','smg','rifle','rifle','rifle','rifle','rifle','shotgun','shotgun','lmg','marksman','marksman','rifle','smg','rifle','rifle','lmg',
  'pistol','pistol','smg','marksman','smg','pistol','lmg','rifle','shotgun','smg','lmg','shotgun','sniper','lmg']
 const aimTime=i=>classes[kinds[i]][0],sprintTime=i=>classes[kinds[i]][1],aiming=i=>aimTime(i)*GunParts.aim(i),running=i=>sprintTime(i)*GunParts.run(i)
 const armed=()=>weapon===2&&!unarmed

 // ---------- aiming, reversible from any point
 // Progress is read back from zoom, so code that resets zoom needs no changes.
 function aimStep(on,dt){
  const t=1-(1-clamp(zoom))**(1/EASE),next=clamp(t+(on?1:-1.15)*dt/aiming(propIndex))
  return 1-(1-next)**EASE
 }
 // The gun is back up exactly when it may fire.
 const runRate=on=>on||!armed()?8:3.2/running(propIndex)
 const sprintBlock=()=>armed()?running(propIndex):.15

 // ---------- a click just before the gun is ready still counts
 let want=-1,late=0
 function press(){want=elapsed+BUFFER+(armed()?max(stride.block,0):0)}
 const wanted=()=>armed()&&elapsed<want
 // The part of a tick left over when a shot became ready goes toward the next
 // one, so the rate of fire is the same at any frame rate.
 function cool(wait,dt){late=wait>0?max(0,dt-wait):0;return max(0,wait-dt)}
 function cycle(i){const w=gunWait[i]-min(late,.034);late=0;return w}

 // ---------- camera recoil: real, learnable, and it lets go
 let up=0,side=0,goalUp=0,goalSide=0,count=0,since=9,back=0
 // Sideways drift follows the same path every time, different for each gun.
 const path=(i,n)=>.75*sin(n*.83+i*1.7)+.45*sin(n*.31+i*.9)
 function climb(i,n=0){const slow=gunWait[i]>.3;return (.12+.42*gunKick[i])*(slow?2.6:1)*(n>8?.7:1)*GunParts.steady(i)}
 function shot(i,random=Math.random){
  if(since>.35)count=0
  const n=count++,f=()=>1+(random()-.5)*.25
  goalUp+=climb(i,n)*RAD*f();goalSide+=.3*climb(i,n)*path(i,n)*RAD*f()
  since=0;want=-1;if(typeof GunMotion!=='undefined')GunMotion.shot(i)
 }
 function recoil(dt){
  since+=dt
  // A light pull to centre while firing, a firm one after the last shot.
  const hold=since<gunWait[propIndex]+.04,q=Math.exp(-dt*(hold?2.5:11))
  goalUp*=q;goalSide*=q
  const k=1-Math.exp(-dt*70);up=mix(up,goalUp,k);side=mix(side,goalSide,k)
  if(!hold&&abs(up)+abs(side)<.00002)up=side=goalUp=goalSide=0
 }
 // Pulling down takes the climb away first. Letting go then has nothing left to
 // undo, so the view never drops below where the player put it.
 function pull(dy){
  if(dy<=0||goalUp<=0)return dy
  const eat=min(goalUp,dy);goalUp-=eat;up=max(0,up-eat);return dy-eat
 }
 // ---------- the gun itself jumps back on its own spring
 function kickNow(){
  if(since>=.12)return 0
  if(since<.02)return smooth(since/.02)
  const t=(since-.02)/.1;return (1-t)**2*(1-.35*sin(PI*t))
 }
 const jump2=i=>clamp(.45+.4*gunKick[i],.5,1)          // of 4.6 cm
 const tip=()=>(1-.88*zoom)*.6                          // muzzle rise, nearly none on the sights

 // ---------- reloads in stages
 const progress=()=>reload>0?1-reload/1.56:0
 function reloadStep(dt){
  if(!(reload>0))return
  const was=progress();reload=max(0,reload-dt*gunReload[propIndex]*(typeof ReloadWorks!=='undefined'?ReloadWorks.pace():1))
  const at=reload?progress():1
  // 2.25: ReloadWorks puts the rounds in when the magazine seats or each shell goes in.
  if(typeof ReloadWorks!=='undefined'&&ReloadWorks.load(was,at,!reload))return
  // The magazine is in: the rounds count, even if the rest is cut short.
  if(was<LOADED&&at>=LOADED||!reload&&ammo<propCapacity[propIndex]){
   ammo=propCapacity[propIndex];clack();$('ammoArt').animate([{opacity:.1},{opacity:1}],{duration:245})
  }else if(!reload)noise(1860,.2,.08)
 }

 // ---------- hit marks: body, head and kill
 const marks={body:{ink:'#ffffff',wide:2.8,time:.12},head:{ink:'#ffe27a',wide:4.6,time:.16},kill:{ink:'#ff3b30',wide:4.2,time:.26}}
 const rank={body:0,head:1,kill:2}
 let markKind='',markAt=-9,tickAt=-9
 function mark(kind){
  const t=elapsed
  if(!(t-markAt<marks[markKind]?.time&&rank[markKind]>rank[kind])){markKind=kind;markAt=t;hit=marks[kind].time;$('mark').style.color=marks[kind].ink}
  // Eight pellets are one hit to the ear.
  if(kind!=='kill'&&t-tickAt<.04)return
  tickAt=t
  const p=.97+Math.random()*.06
  noise(5200*p,.17,.034,0,0,false,1.1);tone(1850*p,1450*p,.05,.04)
  if(kind==='head'){tone(3150*p,3090*p,.075,.13,.004);tone(4720*p,4650*p,.035,.16,.004)}
  if(kind==='kill'){tone(150*p,52,.3,.2);tone(1240*p,1230*p,.1,.22,.035);tone(1860*p,1850*p,.05,.26,.035)}
 }
 function drawMark(){
  const el=$('mark'),m=marks[markKind],age=elapsed-markAt,fresh=m&&age<m.time+.05
  el.firstElementChild.setAttribute('stroke-width',fresh?m.wide:2.8)
  el.style.transform='translate(-50%,-50%) scale('+(fresh&&markKind==='kill'?1+.3*smooth(age/.2):1).toFixed(3)+')'
 }

 // ---------- muzzle flash, for every gun
 const tips=[]
 let spark=null
 function muzzle(i){
  if(tips[i])return tips[i]
  const g=viewModels[i],v=new V(),pts=[]
  viewRig.updateMatrixWorld(true);g.updateMatrixWorld(true)
  const inv=viewRig.matrixWorld.clone().invert()
  g.traverse(m=>{
   if(!m.isMesh||m.userData.gunsmith)return
   const p=m.geometry.attributes.position,step=Math.max(1,Math.floor(p.count/3000)),mat=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld)
   for(let k=0;k<p.count;k+=step)pts.push(v.fromBufferAttribute(p,k).applyMatrix4(mat).clone())
  })
  const front=Math.min(...pts.map(p=>p.z)),near=pts.filter(p=>p.z<front+.012),at=new V()
  for(const p of near)at.add(p)
  return tips[i]=at.multiplyScalar(1/max(1,near.length)).setZ(front-.03)
 }
 function frame(dt=1/60){
  Offload.step();GunFinish.step();GunFinish.light(dt);BuildFinish.step();photoStep()
  Sluice.step(dt)
  const quiet=typeof Gunsmith!=='undefined'&&Gunsmith.quiet()||GunParts.dim(propIndex),on=since<FLASH&&armed()&&!quiet&&state==='play'&&prefs.effects>=0
  if(!spark&&viewRig){spark=flash.clone();spark.material=flash.material.clone();viewRig.add(spark)}
  const size=(.3+.13*gunLoud[propIndex])*(1-.5*zoom),dim=1-.5*zoom
  flash.visible=on&&!compactActive&&rig.visible;flash.scale.setScalar(size);flash.material.opacity=dim
  if(!spark)return
  spark.visible=on&&compactActive&&viewRig.visible
  if(spark.visible){spark.position.copy(muzzle(propIndex));spark.scale.setScalar(size);spark.material.opacity=dim;spark.material.rotation=flash.material.rotation}
  GunMotion.effects(dt,[flash,spark])
 }
 const lit=()=>since<FLASH&&armed()
 function reset(){up=side=goalUp=goalSide=count=late=0;since=9;want=-1;markKind='';if(typeof GunMotion!=='undefined')GunMotion.reset()}
 return {aimStep,runRate,sprintBlock,press,wanted,cool,cycle,shot,recoil,pull,kickNow,back:()=>jump2(propIndex),tip,reloadStep,mark,drawMark,frame,lit,reset,muzzle,forget:i=>{if(i===undefined)want=-1;else delete tips[i]},
  aimTime,sprintTime,climb,path,kinds,LOADED,FLASH,get up(){return up},get side(){return side},get since(){return since}}
})()

// ---- Gun sound ---------------------------------------------------------------
// 2.27: every gun has a voice of its own, made from recordings of real guns (an
// AR-15 for the AR-07, an AK-47 for the Viper, a Mosin for the Sniper) and, for
// the legendary and mythic ones, what they do: the Singularity swallows its own
// shot, the Hydra fires three heads. tools/audio/sound/guns.py
// makes them. Each has three close takes, and one recorded from far away that
// takes over as the shooter gets farther off.
const GunSound=(()=>{
 // What kind of gun each is: how it kicks (gunMotion) and how loud its works are.
 const families=['rifle','pistol','smg','sniper','magnum','shotgun','shotgun','rifle','lmg','dmr','magnum','rifle','shotgun','sniper','rifle','dmr',
  'smg','magnum','smg','smg','smg','dmr','rifle','rifle','dmr','dmr','shotgun','shotgun','lmg','sniper','dmr','rifle','smg','rifle','rifle','launcher',
  'nail','launcher','smg','launcher','smg','pistol','lmg','rifle','shotgun','smg','lmg','shotgun','sniper','launcher']
 const actions=['auto','auto','auto','bolt','wheel','pump','break','auto','auto','auto','auto','auto','auto','bolt','auto','auto',
  'auto','auto','auto','auto','auto','auto','auto','auto','auto','bolt','auto','pump','auto','bolt','auto','auto','auto','auto','auto','break',
  'auto','break','auto','bolt','auto','auto','auto','auto','pump','auto','auto','pump','bolt','break']
 // What each layer is worth at a distance in metres, behind cover or not.
 function levels(d,inside,blocked){
  const wall=blocked?.6:1,over=smooth(clamp((d-9)/36))
  return {near:(1-over)/(1+d*.075)*wall,far:over*.8/(1+max(0,d-20)*.012)*(blocked?.75:1),works:max(0,1-d/9)*.5,
   cutoff:clamp(19000*Math.exp(-d/60)*(blocked?.2:1),700,19000),delay:min(.2,d/343)}
 }
 const after={bolt:[['bolt',.36]],pump:[['bolt',.3]]}
 // pos: where the shooter stands, for a shot placed in 3D. hush: a suppressor.
 function play({gun,pan=0,level=1,dist=0,inside=false,blocked=false,works=true,after:wait=0,pos=null,hush=false}){
  if(!audio||audio.state==='closed'||muted||!SoundBank.has('g'+gun))return
  if(typeof Hearing!=='undefined'&&!hush)Hearing.loud(level,dist) // HDR: shots near you duck steps for a moment
  const m=levels(dist,inside,blocked),t=audio.currentTime+m.delay+wait,out=audio.createBiquadFilter(),echo=typeof MapSound!=='undefined'&&MapSound.input()
  out.type='lowpass';out.frequency.value=hush?1500:m.cutoff;out.Q.value=.3
  let side
  if(pos&&dist>1.5){
   Hearing.listen();side=audio.createPanner();side.panningModel='HRTF';side.rolloffFactor=0
   side.positionX?(side.positionX.value=pos.x,side.positionY.value=pos.y,side.positionZ.value=pos.z):side.setPosition(pos.x,pos.y,pos.z)
  }else{side=audio.createStereoPanner();side.pan.value=clamp(pan,-1,1)}
  out.connect(side).connect(master)
  const wet=echo&&audio.createGain();if(wet){wet.gain.value=hush?.2:.3+.4*clamp(dist/35);out.connect(wet).connect(echo)}
  const rate=.985+Math.random()*.03,v=level*(hush?.45:1.45)
  let life=0
  const put=(name,g,at,r=rate)=>{if(g<.004)return;const s=SoundBank.play(name,out,{gain:g*v,rate:r,at});if(s)life=max(life,at-audio.currentTime+s.life)}
  put('g'+gun,m.near,t);if(!hush)put('g'+gun+'f',m.far,t)
  if(works)for(const [name,at] of after[actions[gun]]||[])put(name,m.works,t+at,1)
  setTimeout(()=>{try{out.disconnect();side.disconnect();wet&&wet.disconnect()}catch(e){}},life*1000+200)
 }
 return {play,levels,families,actions,get ready(){return SoundBank.has('g0')}}
})()
// What a power does, heard from where it happens. Returns the sound, so one that
// goes on can be followed or stopped.
function powerSound(name,p,gain=1,{rate=1,reach=.06}={}){
 if(!audio||muted||!SoundBank.has(name))return null
 const d=p?p.distanceTo(camera.position):0,g=gain/(1+d*reach)
 if(g<.01)return null
 if(!p||d<.8){const n=audio.createGain();n.connect(master);const s=SoundBank.play(name,n,{gain:g,rate});setTimeout(()=>{try{n.disconnect()}catch(e){}},s.life*1000+300);return s}
 Hearing.listen()
 const v=Hearing.place(p,g,min(2,Hearing.between(camera.position,p)),0,6000);if(!v)return null
 Hearing.loud(min(1,gain)*.7,d)
 return SoundBank.play(name,v.out,{gain:1,rate,at:v.at+min(.15,d/343)})
}
