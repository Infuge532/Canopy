// How the guns handle: aim and sprint-out times, recoil, staged reloads, hit
// marks and muzzle flash. Damage, rate of fire and magazines are in viewProps.js.
// Times are seconds, angles are degrees in the tables and radians in use.
const GunFeel=(()=>{
 const RAD=PI/180,EASE=2.2,LOADED=.6,FLASH=.03,BUFFER=.1
 const classes={pistol:[.16,.1],smg:[.2,.13],shotgun:[.23,.15],rifle:[.25,.18],marksman:[.36,.26],lmg:[.38,.26],sniper:[.48,.35]}
 const kinds=['rifle','pistol','smg','sniper','pistol','shotgun','shotgun','rifle','lmg','marksman','pistol','rifle','shotgun','sniper','rifle','marksman',
  'pistol','pistol','smg','smg','smg','rifle','rifle','rifle','rifle','rifle','shotgun','shotgun','lmg','marksman','marksman','rifle','smg','rifle','rifle','lmg',
  'pistol','pistol','smg','marksman','smg','pistol','lmg','rifle','shotgun','smg','lmg','shotgun','sniper','lmg']
 const aimTime=i=>classes[kinds[i]][0],sprintTime=i=>classes[kinds[i]][1]
 const armed=()=>weapon===2&&!unarmed

 // ---------- aiming, reversible from any point
 // Progress is read back from zoom, so code that resets zoom needs no changes.
 function aimStep(on,dt){
  const t=1-(1-clamp(zoom))**(1/EASE),next=clamp(t+(on?1:-1.15)*dt/aimTime(propIndex))
  return 1-(1-next)**EASE
 }
 // The gun is back up exactly when it may fire.
 const runRate=on=>on||!armed()?8:3.2/sprintTime(propIndex)
 const sprintBlock=()=>armed()?sprintTime(propIndex):.15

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
 function climb(i,n=0){const slow=gunWait[i]>.3;return (.12+.42*gunKick[i])*(slow?2.6:1)*(n>8?.7:1)}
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
  GunSound.step();GunFinish.step();GunFinish.light();BuildFinish.step()
  Sluice.step(1/60)
  const quiet=typeof Gunsmith!=='undefined'&&Gunsmith.quiet(),on=since<FLASH&&armed()&&!quiet&&state==='play'&&prefs.effects>=0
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
 return {aimStep,runRate,sprintBlock,press,wanted,forget(){want=-1},cool,cycle,shot,recoil,pull,kickNow,back:()=>jump2(propIndex),tip,reloadStep,mark,drawMark,frame,lit,reset,muzzle,
  aimTime,sprintTime,climb,path,kinds,LOADED,FLASH,get up(){return up},get side(){return side},get since(){return since}}
})()

// ---- Gun sound ---------------------------------------------------------------
// Every shot is four layers: the crack, the working parts, the low thump and the
// tail that comes back from the place it was fired in. Each layer is drawn once
// as a short sound, in five versions, and mixed for the gun and the distance.
const GunSound=(()=>{
 const COPIES=5,store=new Map(),last={}
 // Every gun belongs to a class, and every class has its own voice: a pistol
 // snaps and is gone, an SMG chatters thin, a rifle cracks with a body behind
 // it, a sniper splits the air and then rolls across the valley, a shotgun is
 // a wide dull blast, a hand cannon booms and rings.
 const families=['rifle','pistol','smg','sniper','magnum','shotgun','shotgun','rifle','lmg','dmr','magnum','rifle','shotgun','sniper','rifle','dmr',
  'smg','magnum','smg','smg','smg','dmr','rifle','rifle','dmr','dmr','shotgun','shotgun','lmg','sniper','dmr','rifle','smg','rifle','rifle','launcher',
  'nail','launcher','smg','launcher','smg','pistol','lmg','rifle','shotgun','smg','lmg','shotgun','sniper','launcher']
 // hard: how hard the front edge hits. bright: how long the hiss stays open.
 // snap/ring: the crack's two decays (s). thump: [start Hz, end Hz, decay s].
 // body: weight of the low thump. boom: the far rolling report (0 = none).
 const CLASS={
  pistol:  {hard:.85,bright:.85,snap:.0042,ring:.026,thump:[270,96,.032],body:1.1,boom:0,  tail:.75},
  magnum:  {hard:1.25,bright:.7,snap:.0085,ring:.07, thump:[150,40,.14], body:1.9,boom:.75,tail:1.15},
  smg:     {hard:.7, bright:1.15,snap:.0036,ring:.022,thump:[240,84,.036],body:.95,boom:0, tail:.6},
  rifle:   {hard:1,  bright:1,  snap:.0065,ring:.045,thump:[165,52,.075],body:1.5,boom:.28,tail:1},
  dmr:     {hard:1.15,bright:.95,snap:.0075,ring:.06,thump:[142,44,.1],  body:1.75,boom:.5,tail:1.1},
  lmg:     {hard:1.05,bright:.82,snap:.007,ring:.05, thump:[128,40,.09], body:1.95,boom:.42,tail:1.05},
  sniper:  {hard:1.4,bright:1.3,snap:.0028,ring:.08, thump:[108,30,.17], body:2.1,boom:1.25,tail:1.35},
  shotgun: {hard:.95,bright:.5, snap:.013,ring:.09,  thump:[118,34,.15], body:2.5,boom:.9, tail:1.2},
  launcher:{hard:.3, bright:.3, snap:.02, ring:.05,  thump:[88,28,.21],  body:2.3,boom:.6, tail:.9},
  nail:    {hard:.55,bright:1.5,snap:.0022,ring:.014,thump:[420,190,.02],body:.45,boom:0, tail:.3}}
 const actions=['auto','auto','auto','bolt','wheel','pump','break','auto','auto','auto','auto','auto','auto','bolt','auto','auto',
  'auto','auto','auto','auto','auto','auto','auto','auto','auto','bolt','auto','pump','auto','bolt','auto','auto','auto','auto','auto','break',
  'auto','break','auto','bolt','auto','auto','auto','auto','pump','auto','auto','pump','bolt','break']
 // Small deterministic noise, so every copy of the game has the same set.
 function dice(n){let s=n*7919+17;return ()=>{s=(s*16807)%2147483647;return s/1073741823.5-1}}
 const drive=(x,k)=>Math.tanh(x*k)
 const shapes={
  crack(t,r,f,s,q){ // a hard front, then a fast darkening hiss
   const C=CLASS[f],open=.9*Math.exp(-t/(.012*C.bright))+.1*min(1,C.bright)
   s.lp=(s.lp||0)+(r()-(s.lp||0))*open
   const edge=f==='sniper'?.0006:.0011,front=t<edge?1-t/edge*2:0
   return drive((front*1.3+s.lp*(1.5*Math.exp(-t/C.snap)+.5*Math.exp(-t/C.ring)))*C.hard,2.2)
  },
  thump(t,r,f,s,q){
   const C=CLASS[f],[a,b,d]=C.thump,h=b+(a*(1+.06*q)-b)*Math.exp(-t/.022)
   s.ph=(s.ph||0)+TAU*h/s.rate;s.lp=(s.lp||0)+(r()-(s.lp||0))*.07
   return drive((sin(s.ph)*1.1+s.lp*C.body)*Math.exp(-t/d)*min(1,t/.0015),1.7)
  },
  boom(t,r,f,s,q){ // the report rolling back off hills and trees, felt more than heard
   const C=CLASS[f]
   s.lp=(s.lp||0)+(r()-(s.lp||0))*.018;s.lp2=(s.lp2||0)+(s.lp-(s.lp2||0))*.05
   let e=Math.exp(-t/(.22+.35*C.boom))*min(1,t/.012)
   for(const [at,v] of [[.09+.02*q,.75],[.23-.02*q,.55],[.41+.03*q,.35],[.66,.2]])if(t>at)e+=v*Math.exp(-(t-at)/.16)*min(1,(t-at)/.03)
   return drive(s.lp2*e*9,1.4)
  },
  works(t,r,f,s,q){
   const hits={auto:[[.018,2600,1],[.052,1750,.8]],bolt:[[.34,1500,.9],[.43,2300,.7],[.6,1300,1],[.68,2500,.8]],pump:[[.27,900,1],[.31,1900,.8],[.46,1050,1],[.5,2200,.9]],wheel:[[.03,2100,.6],[.16,2700,.35]],break:[[.02,1500,.5]]}[f]
   let x=0
   for(const [at,hz,v] of hits){const u=t-at-.004*q;if(u>0&&u<.09)x+=v*Math.exp(-u/.011)*(sin(TAU*hz*u)*.5+sin(TAU*hz*1.73*u)*.25+r()*.5)}
   return x*.8
  },
  tail(t,r,f,s,q){
   const open=f==='open',d=open?.34:.13,dark=open?.16*Math.exp(-t/.4)+.02:.3*Math.exp(-t/.12)+.05
   s.lp=(s.lp||0)+(r()-(s.lp||0))*dark
   let e=Math.exp(-t/d)*min(1,t/(open?.03:.004))
   // Far slopes answer late; walls answer at once and often.
   for(const [at,v] of open?[[.17+.02*q,.6],[.31-.03*q,.38],[.52+.04*q,.2]]:[[.019+.002*q,.8],[.041,.6],[.067-.004*q,.42],[.098,.26]])if(t>at)e+=v*Math.exp(-(t-at)/(d*.45))
   return drive(s.lp*e*(open?3.6:2.6),1.2)
  }
 }
 const length={crack:.22,thump:.7,works:.8,tail:1.5,boom:1.9},insideLength=.6
 function buffer(layer,kind,n){
  const key=layer+kind+n;if(store.has(key))return store.get(key)
  const rate=audio.sampleRate,len=Math.ceil(rate*(kind==='closed'?insideLength:layer==='works'&&kind==='auto'?.16:length[layer])),b=audio.createBuffer(1,len,rate),d=b.getChannelData(0)
  const r=dice(n*31+key.length*7+layer.charCodeAt(0)+kind.charCodeAt(1)),s={rate},q=n-(COPIES-1)/2
  for(let i=0;i<len;i++)d[i]=shapes[layer](i/rate,r,kind,s,q*.5)*min(1,(len-i)/(rate*.02))
  store.set(key,b);return b
 }
 // Never the same version twice running.
 function pick(layer,kind){
  const key=layer+kind;let n=Math.floor(Math.random()*COPIES);if(n===last[key])n=(n+1)%COPIES
  last[key]=n;return buffer(layer,kind,n)
 }
 // Draw the set a little at a time, so the first shot costs nothing.
 const jobs=[];let warming=false
 function warm(){
  if(warming||!audio)return
  warming=true
  for(let n=0;n<COPIES;n++){for(const f of Object.keys(CLASS)){jobs.push(['crack',f,n],['thump',f,n]);if(CLASS[f].boom)jobs.push(['boom',f,n])};for(const f of ['auto','bolt','pump','wheel','break'])jobs.push(['works',f,n]);jobs.push(['tail','open',n],['tail','closed',n])}
 }
 function step(){warm();const j=jobs.shift();if(j)buffer(...j)}
 // What each layer is worth at a distance in metres, behind cover or not.
 function levels(d,inside,blocked){
  const near=1/(1+d*.09),wall=blocked?.55:1
  return {crack:near**1.35*wall,thump:near*(blocked?.8:1),works:max(0,1-d/9)*.45,tail:(.34+.3*(1-near))*near**.35*(inside?1.15:1)*wall,boom:near**.3*(inside?.35:1)*(blocked?.85:1),
   cutoff:clamp(19000*Math.exp(-d/26)*(blocked?.22:1),480,19000),delay:min(.2,d/343)}
 }
 function play({gun,pan=0,level=1,dist=0,inside=false,blocked=false,works=true,after=0}){
  if(!audio||audio.state==='closed')return
  if(typeof Hearing!=='undefined')Hearing.loud(level,dist) // HDR: shots near you duck steps for a moment
  const m=levels(dist,inside,blocked),t=audio.currentTime+m.delay+after,out=audio.createBiquadFilter(),side=audio.createStereoPanner()
  out.type='lowpass';out.frequency.value=m.cutoff;out.Q.value=.3;side.pan.value=clamp(pan,-1,1);out.connect(side).connect(master)
  const tune=mix(1,gunTone[gun]??1,.55)*(.975+Math.random()*.05),f=families[gun]
  const put=(layer,kind,v,rate)=>{if(v<.004)return;const s=audio.createBufferSource(),g=audio.createGain();s.buffer=pick(layer,kind);s.playbackRate.value=rate;g.gain.value=v*level;s.connect(g).connect(out);s.start(t)}
  put('crack',f,m.crack,tune);put('thump',f,m.thump*.95,tune);put('tail',inside?'closed':'open',m.tail*CLASS[f].tail,mix(1,tune,.5))
  if(CLASS[f].boom)put('boom',f,m.boom*CLASS[f].boom*.8,mix(1,tune,.35))
  if(works)put('works',actions[gun],m.works,1)
 }
 return {play,levels,buffer,pick,step,families,actions,CLASS,COPIES,get ready(){return warming&&!jobs.length}}
})()
