// 2.27 MapSound: The Meridian and Drydock each sound like the place they are.
//  - Two beds a map, crossfaded by where you stand: the hotel's wind-blown hall
//    and its overgrown terrace; the ship's windy deck and the dark hold below.
//  - Sounds with a place in 3D: drips over the pool, a door working upstairs,
//    chains on the crane, the hull settling, a far ship's horn. They come at
//    random and are only scenery: never a thud that could pass for a footstep,
//    and always quieter than one.
//  - The room answers. Steps, reloads, gunfire and scenery all ring in the space
//    you are standing in: a marble hall, a tiled pool, a steel hold, open deck.
// u runs across the map, w along it, h is height above its floor (see mapLevels).
const MapSound=(()=>{
 // Echoes: how long (s), how bright (Hz), how much, and the pitches a steel room rings at.
 const ROOMS={
  hall:{long:2.3,top:4200,wet:.42},rooms:{long:.55,top:3000,wet:.22},loft:{long:.8,top:4500,wet:.13},pool:{long:1.5,top:6500,wet:.42},garden:{long:.7,top:3600,wet:.09},entry:{long:1.4,top:3800,wet:.32},
  hold:{long:1.9,top:3400,wet:.46,steel:[96,143,211,318,476,713]},dock:{long:2.7,top:2600,wet:.34},deck:{long:1.1,top:2200,wet:.08},
  ticket:{long:2.1,top:4600,wet:.4},platform:{long:2.6,top:3600,wet:.46},car:{long:.4,top:3800,wet:.24,steel:[131,204,297,433]},tunnel:{long:3.1,top:2300,wet:.5},shop:{long:.5,top:3200,wet:.2},plant:{long:1.1,top:2800,wet:.34}}
 // where(u,w,h): the room, and how much of the second bed is heard there.
 const MAPS={
  meridian:{beds:['meridian','meridian2'],level:.62,
   where(u,w,h){
    if(abs(w)>20)return ['entry',.12]
    if(u>7.2)return h<-.5?['pool',.75]:['garden',1]
    if(u< -7.2)return h>2.4?['loft',.6]:['rooms',.15]
    return ['hall',.1]},
   loops:[['trickle',[16.4,1.2,0],.5,7],['hum',[-16.8,1,14.9],.16,4],['hum',[-16.8,1,-14.9],.16,4]],
   // sound, places, gain, seconds between, how far it carries (m)
   calls:[['drip',[[13,-1.3,-3],[13,-1.3,3],[11,-1.3,0],[0,.1,5],[-3,.1,-7],[-13,.1,8],[-14,.1,-8],[4,.1,-15]],.42,[.5,2.2],26],
    ['creak',[[-6,3.2,10],[6,3.2,-10],[0,3.2,14],[-14,3.2,9],[-14,3.2,-9]],.3,[7,17],34],
    ['door',[[-10.3,1.2,7],[-10.3,1.2,-7],[7.2,1.2,11],[-18,1.6,0]],.26,[16,34],40],
    ['bird',[[0,8,8],[0,8,-8],[16,5,18],[16,5,-18],[-15,5,4]],.34,[5,13],60],
    ['wind',[[0,8,0],[-15,5,12],[-15,5,-12]],.4,[11,24],60]]},
  drydock:{beds:['drydock','drydock2'],level:.62,
   where(u,w,h){
    if(abs(u)<4.95&&abs(w)<13.1&&h>-.6&&h<2.9)return ['hold',1]
    if(h< -1)return ['dock',.7]
    return ['deck',0]},
   loops:[['hum',[0,2.6,1.9],.2,4],['hum',[0,2.6,-1.9],.2,4],['trickle',[-8.6,-2.4,16],.4,6],['lap',[0,-2.4,-19.5],.5,8],['lap',[0,-2.4,19.5],.5,8]],
   calls:[['groan',[[0,1.6,9],[0,1.6,-9],[3,-.5,0],[-3,-.5,14],[3,-.5,-14]],.36,[8,19],55],
    ['chain',[[5.2,10,0],[5.2,8,0],[-5,3.4,12],[5,3.4,-12]],.26,[7,16],45],
    ['clank',[[-13.4,9,0],[16.9,6,19.6],[-16.9,6,-19.6],[3,2.8,-11]],.16,[14,30],50],
    ['drip',[[-7,-2.5,4],[7,-2.5,-4],[-2,-2.5,10],[2,-2.5,-10],[4,.1,7],[-4,.1,-7]],.42,[.6,2.4],24],
    ['horn',[[-120,8,90],[140,8,-60]],.3,[38,80],0],
    ['wind',[[0,7,10],[0,7,-10],[-14,12,0]],.42,[10,22],60]]},
  // 2.32: Last Stop. Wind down the stairs and a wet, humming dark, from the beds
  // the other two maps already carry.
  laststop:{beds:['meridian','drydock2'],level:.55,
   where(u,w,h){
    if(h>2.4&&abs(w)<13.4)return u>6.1?['shop',.35]:['ticket',.2]
    if(abs(w)>20.4)return ['ticket',0]
    if(u< -13.5)return ['car',.7]
    if(u>11.3)return ['plant',1]
    if(u>6.1)return ['tunnel',1]
    return ['platform',.55]},
   loops:[['hum',[16,1.4,11],.34,4],['hum',[16,1.4,-11],.34,4],['hum',[-10,1,6.6],.2,3],['hum',[-10,1,-6.6],.2,3],['trickle',[-8,.2,26.8],.5,7],['trickle',[-8,.2,-26.8],.5,7],['trickle',[14.6,.3,2.6],.4,5],['trickle',[14.6,.3,-2.6],.4,5]],
   calls:[['drip',[[-5.6,0,2.2],[-5.6,0,-2.2],[7.6,0,4],[7.6,0,-4],[-.6,-1,19],[-.6,-1,-19],[2.6,0,8],[2.6,0,-8],[13,3.8,9]],.42,[.5,2],26],
    ['groan',[[-15,1,6],[-15,1,-6],[-15,1,0]],.26,[14,30],40],['clank',[[8,2.7,15],[8,2.7,-15],[14.6,1,0]],.14,[16,34],40],
    ['door',[[-8,2,30],[-8,2,-30]],.2,[24,48],45],['wind',[[-.6,1,26],[-.6,1,-26],[-8,3,28],[-8,3,-28]],.42,[9,20],60]]}}
 let on=null,bus=null,send=null,rooms={},room='',beds=null,loops=[],next=[],lot=null
 // One room's echo: a few early slaps, then a tail that darkens as it dies.
 function echoOf(R,seed){
  const rate=audio.sampleRate,n=Math.ceil(R.long*rate),b=audio.createBuffer(2,n,rate);let s=seed*7919+17
  const dice=()=>{s=(s*16807)%2147483647;return s/1073741823.5-1}
  for(let c=0;c<2;c++){
   const d=b.getChannelData(c);let lp=0,hp=0,sum=0
   for(let i=0;i<n;i++){
    const t=i/rate,open=1-Math.exp(-TAU*R.top*(.25+.75*Math.exp(-3*t/R.long))/rate)
    lp+=(dice()-lp)*open;hp+=(lp-hp)*.012
    d[i]=(lp-hp)*Math.exp(-6.2*t/R.long)*min(1,t/.006)
   }
   for(let k=0;k<7;k++){const i=Math.floor(rate*(.008+.011*k*(1+.3*dice())+.004*c));if(i<n)d[i]+=.22*Math.exp(-k*.35)*(k%2?-1:1)}
   for(const [k,f] of (R.steel||[]).entries())for(let i=0;i<n;i++){const t=i/rate;d[i]+=.014/(1+k*.4)*sin(TAU*f*(1+.004*c)*t+k)*Math.exp(-4.4*t/R.long)}
   for(let i=0;i<n;i++)sum+=d[i]*d[i]
   const g=1/Math.sqrt(sum);for(let i=0;i<n;i++)d[i]*=g
  }
  return b
 }
 // Decoded when a map is first played, kept for the rest of the session.
 const kept={}
 function decode(key){return kept[key]??=audio.decodeAudioData(Uint8Array.from(atob(DATA[key]),c=>c.charCodeAt(0)).buffer)}
 function start(id){
  const M=MAPS[id];on=id;lot=DUEL_LOTS.find(l=>l.id===id);room=''
  bus=audio.createGain();bus.gain.value=0;bus.gain.setTargetAtTime(1,audio.currentTime,.8);bus.connect(master)
  send=audio.createGain();rooms={};SoundBank.loadMaps()
  const mine=bus,names=new Set();for(let u=-18;u<=18;u+=2)for(let w=-24;w<=24;w+=2)for(const h of [-2,0,3.4])names.add(M.where(u,w,h)[0])
  let k=0
  for(const name of names){
   const v=audio.createConvolver(),g=audio.createGain();v.normalize=false;v.buffer=echoOf(ROOMS[name],++k);g.gain.value=0;send.connect(g).connect(v).connect(mine);rooms[name]=g
  }
  beds=M.beds.map(()=>{const g=audio.createGain();g.gain.value=0;g.connect(mine);return g})
  M.beds.forEach((b,i)=>decode('amb_'+b).then(buffer=>{
   if(bus!==mine)return
   const s=audio.createBufferSource();s.buffer=buffer;s.loop=true;s.loopEnd=min(32,buffer.duration);s.connect(beds[i]);s.start(0,Math.random()*30);loops.push({s})
  }).catch(e=>console.warn('Map sound',e)))
  next=M.calls.map(c=>elapsed+rand(1,c[3][1]*.7))
 }
 function stop(){
  if(!on)return
  const b=bus,l=loops,g=send;on=bus=send=beds=lot=null;loops=[];rooms={}
  b.gain.cancelScheduledValues(audio.currentTime);b.gain.setTargetAtTime(0,audio.currentTime,.4)
  setTimeout(()=>{for(const x of l)try{x.s.stop()}catch(e){}g.disconnect();b.disconnect()},2500)
 }
 const spot=([u,h,w])=>new V(lot.x+u,(lot.y||0)+h,lot.z+w)
 // A steady sound with a place, like a humming lamp: nothing past its reach.
 function hold(name,at,gain,reach){
  const p=spot(at),pan=audio.createPanner(),g=audio.createGain();g.gain.value=0
  pan.panningModel='HRTF';pan.rolloffFactor=0;pan.positionX?(pan.positionX.value=p.x,pan.positionY.value=p.y,pan.positionZ.value=p.z):pan.setPosition(p.x,p.y,p.z)
  g.connect(pan).connect(bus);const s=SoundBank.play(name,g,{loop:true});if(s)loops.push({s,g,p,gain,reach})
 }
 let placed=null
 // Which PvP map is being played, if it is one of these two.
 const playing=()=>typeof basin!=='undefined'&&basin?.pvp&&state==='play'&&!menuOn&&typeof Arena!=='undefined'&&MAPS[Arena.room?.map]?Arena.room.map:null
 function step(){
  if(!audio||audio.state==='closed')return
  const id=playing();if(id!==on){stop();if(id)start(id)}
  if(!on)return
  const M=MAPS[on],p=camera.position,t=audio.currentTime,u=p.x-lot.x,w=p.z-lot.z,h=p.y-(lot.y||0)-1.5
  const [name,second]=M.where(u,w,h)
  Hearing.listen()
  if(name!==room){room=name;for(const k in rooms)rooms[k].gain.setTargetAtTime(k===name?ROOMS[k].wet:0,t,.18)}
  // After dusk the birds stop and the beds sink; the crickets come from mapAmbience.
  const night=pvpPhase>.505&&pvpPhase<.985,level=M.level*(night?.7:1)
  beds[0].gain.setTargetAtTime(level*cos(second*PI/2),t,.35);beds[1].gain.setTargetAtTime(level*sin(second*PI/2)*(night&&on==='meridian'?.35:1),t,.35)
  if(!SoundBank.has('drip'))return
  if(placed!==bus){placed=bus;for(const l of M.loops)hold(...l)}
  for(const l of loops)if(l.g){const d=l.p.distanceTo(p);l.g.gain.setTargetAtTime(d>l.reach*3?0:l.gain/(1+(d/l.reach*2)**2),t,.15)}
  M.calls.forEach(([sound,places,gain,[a,b],carry],i)=>{
   if(elapsed<next[i])return
   next[i]=elapsed+rand(a,b)
   if(sound==='bird'&&night)return
   const at=spot(places[Math.floor(Math.random()*places.length)]),d=at.distanceTo(p),g=gain*(carry?clamp(1-d/carry)**1.3:1)
   if(g<.01)return
   const v=Hearing.place(at,g,carry?min(2,Hearing.between(p,at)):0,0,14000)
   if(v)SoundBank.play(sound,v.out,{rate:.92+Math.random()*.16})
  })
 }
 return {step,stop,input:()=>send,MAPS,ROOMS,get on(){return on},get room(){return room},get beds(){return beds}}
})()
