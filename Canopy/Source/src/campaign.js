// Mission sequencing, checkpoint persistence and hooks. Game-world changes
// stay in runtime modules registered through the same event bus.
const Campaign=(()=>{
 let s=null,old=null,modules=[],check=null,unavailable=false
 const handler=(event,...args)=>{for(let obj of modules)obj[event]?.(s,...args)}
 const key=id=>'canopy.pacific.v1.'+id
 const present=()=>s?.mission.steps[s.index]
 const guest=()=>!!s?.room&&!s.room.host
 function load(id){
  try{
   const v=JSON.parse(localStorage.getItem(key(id)))
   if(v&&v.id===id&&v.version===1&&Number.isInteger(v.index)&&validSurvivor(v.host)&&v.world?.npc?.length===actors.length-1)return v
  }catch{}
  return null
 }
 function save(){
  if(!s||guest()||player.hp<=0||collapse)return
  const extras={}
  handler('save',extras)
  const data={version:1,id:s.mission.id,index:s.index,flags:s.flags,difficulty:s.difficulty,stats:s.stats,host:encodeSurvivor(),world:encodeWorld(),extras}
  try{
   const str=JSON.stringify(data)
   check=JSON.parse(str)
   localStorage.setItem(key(data.id),str)
   unavailable=false;s.saved=2.7
  }catch{unavailable=true;toast('Checkpoint unavailable on this device')}
 }
 function start({mission,difficulty,room=null,mode}){
  const resume=mode==='continue'?load(mission.id):null
  if(s){exit(false,true)}
  if(basin)toBasinMenu()
  old={entrance,patrols,difficulty:prefs.difficulty,waypoint:prefs.waypoint}
  lobbyHide();Theatre.hide()
  entrance=0;patrols=false;prefs.waypoint=null
  prefs.difficulty=resume?.difficulty??difficulty
  $('menu').inert=false;state='paused'
  s={mission,difficulty:prefs.difficulty,room,mode,index:0,flags:{},stats:{shots:0,rescued:0,boarded:0,damage:0,food:0,walked:0},caption:null,captionTime:0,cinema:false,stageTime:0,progress:0,skip:'',saved:0,scale:room?.tier||MissionRoom.tier(1),call:DATA.squad.callsigns[room?.local||0],members:room?.list()||[],hint:'',done:false}
  check=null
  Ridge.arm(mission.id==='ridge');Mango.arm(mission.id==='mango')
  TheatreWorld.enable(true)
  resetRound()
  $('help').hidden=true;overlay.visible=true
  const from=mission.start||{x:-70,z:51,near:[-60,46],yaw:1.57}
  player.root.position.set(from.near[0],stairY(...from.near),from.near[1])
  for(let i=0;i<28;i++)openForest()
  TrailNavigation.reset()
  const spawn=TrailNavigation.safe(from.x,from.z)
  place(player,spawn.x,spawn.z);yaw=from.yaw;pitch=-.045
  updatePlayer(0)
  handler('setup')
  if(resume&&mission.steps[resume.index]){
   check=resume;restore(resume)
  }else{
   s.index=0;s.step=mission.steps[0]
   if(modules.some(o=>o.opening))handler('opening')
   else enter(0)
  }
  requestPlay(false)
 }
 function restore(c){
  if(!s||!c)return
  sanitize();handler('clear');resetRound()
  s.cinema=false;s.done=false;s.caption=null
  s.index=c.index;s.flags=structuredClone(c.flags);s.stats=structuredClone(c.stats)
  prefs.difficulty=s.difficulty=c.difficulty
  restoreCheckpoint(structuredClone(c))
  for(let i=0;i<24;i++)openForest()
  TrailNavigation.reset();handler('restore',structuredClone(c.extras)||{})
  enter(c.index,true)
  updatePlayer(0);overlay.visible=true
 }
 function enter(index,restored=false){
  const st=s.mission.steps[index]
  if(!st){finish();return}
  Object.assign(s,{index,step:st,stageTime:0,hint:'',progress:0,objective:'',counter:'',blocked:false})
  if(st.checkpoint&&s.room)s.scale=s.room.tier
  const x=['trench','radio'].includes(st.id)?cutX(ditches[0],st.z):st.x
  s.point=TrailNavigation.safe(x,st.z)||new V(st.x,stairY(st.x,st.z),st.z)
  if(typeof ObjectiveSite!=='undefined')ObjectiveSite.show({...st,x:s.point.x,z:s.point.z})
  handler('enter',st,restored)
  if(!restored&&st.checkpoint)save()
 }
 function distance(){
  if(!s?.point)return Infinity
  const a=player.root.position,b=s.point
  return Math.hypot(a.x-b.x,a.z-b.z,(a.y-b.y)*.36)
 }
 function marker(){const st=present();return st&&s.point&&!s.cinema?{x:s.point.x,z:s.point.z,title:s.objective||st.objective}:null}
 function activate(who=0){
  if(!s||s.cinema||s.done||s.blocked||collapse)return
  const st=present()
  if(guest()){s.room.send({kind:'use',id:st.id});return}
  s.consume=false
  handler('interact',st,who)
  if(s.consume)return
  if(typeof ObjectiveSite!=='undefined')ObjectiveSite.take(st)
  s.flags[st.id]=true
  if(st.dialogue&&st.id!=='prison')say(st.dialogue)
  enter(s.index+1)
 }
 function say(id){
  const seq=s?.mission.dialogue?.[id]
  if(!seq?.length)return
  if(modules.some(o=>o.say)){handler('say',id);return}
  const row=seq[0]
  s.caption={speaker:row.speaker,text:row.solo||row.text};s.captionTime=4
 }
 function input(a,repeat){
  if(state!=='play'||!s)return false
  if(a==='KeyN')return true
  if(s.cinema){if(!repeat&&(a==='Space'||a==='KeyE')){if(s.room&&typeof SquadPlay!=='undefined')SquadPlay.vote();else handler('skip')};return true}
  const st=present()
  if(Front().block(a,repeat))return true
  if(a==='Space'&&Front().release())return true
  if(a==='KeyE'&&!repeat&&!(st?.action&&!s.blocked&&distance()<=st.radius)&&Front().use())return true
  if(a==='KeyE'&&st?.action&&distance()<=st.radius&&!collapse&&!carrying&&!traversal&&!rolling){
   if(st.id==='gate'){keys.add(a);return true}
   if(!repeat)activate(s.room?.local||0)
   return true
  }
  return false
 }
 function view(){
  const st=present(),t=Math.floor(elapsed),dist=distance()
  return {chapter:st.chapter,title:st.title,objective:typeof MissionJobs!=='undefined'?MissionJobs.objective(s,st):s.objective||st.objective,distance:Number.isFinite(dist)?dist:0,call:s.call,
   hint:s.hint||(!s.cinema&&!s.blocked&&st.action&&dist<=st.radius?'['+keyName('KeyE')+'] '+st.action:''),
   caption:s.caption,counter:s.counter,progress:s.progress,cinema:!!s.cinema,skip:s.skip,saved:s.saved>0,dead:!!collapse||!player.hp,
   stats:[{name:'Time',value:Math.floor(t/60)+':'+String(t%60).padStart(2,'0')},{name:'Enemies defeated',value:kills},{name:'Shots fired',value:s.stats.shots},...(s.mission.id==='ridge'?[{name:'Times spotted',value:s.stats.spotted||0}]:s.mission.id==='mango'?[{name:'Villagers walked out',value:(s.stats.saved||0)+'/8'},{name:'Times noticed',value:s.stats.spotted||0}]:[{name:'Men rescued',value:s.stats.rescued+'/10'},{name:'Boarded',value:s.stats.boarded+'/10'}]),{name:'Squad size',value:s.members.length||1},{name:'Damage received',value:Math.round(s.stats.damage)},{name:'Food consumed',value:s.stats.food},{name:'Distance',value:Math.round(s.stats.walked)+' m'},{name:'Difficulty',value:['Easy','Normal','Hard','Veteran'][s.difficulty]},{name:'Score',value:Math.round((100*(s.mission.id==='ridge'?(s.done?10:0):s.stats.boarded)+25*kills)*s.scale.count*(1+s.difficulty*.25))}],
   scale:s.scale.count,guest:guest(),chapters:s.mission.steps.at(-1).chapter,result:s.mission.result}
 }
 function frame(dt){
  if(!s||s.done)return
  if(!s.cinema&&!collapse)s.stats.walked+=Math.min(9,player.vel.length())*dt
  s.stageTime+=dt;s.saved=Math.max(0,s.saved-dt)
  if(s.captionTime>0&&(s.captionTime-=dt)<=0)s.caption=null
  if(!s.cinema&&typeof ObjectiveSite!=='undefined')ObjectiveSite.frame(dt)
  handler('tick',dt)
  if(!s||s.done)return
  const st=present()
  if(!guest()&&!s.cinema&&!collapse&&!s.blocked&&!st.action&&s.stageTime>.55&&distance()<=st.radius)activate()
  if(s&&!s.done&&typeof Briefing!=='undefined')Briefing.frame(view())
 }
 function pause(){
  if(!s||s.done)return
  $('menu').hidden=true
  if(typeof Briefing!=='undefined')Briefing.pause({...view(),saved:!!check})
 }
 function finish(){
  s.done=true;handler('finished');sanitize();state='paused';$('hud').hidden=true
  if(document.pointerLockElement)document.exitPointerLock()
  if(typeof Briefing!=='undefined')Briefing.finish(view())
 }
 function exit(home=false,preserve=false){
  if(!s)return
  handler('clear');handler('exit')
  if(typeof Briefing!=='undefined')Briefing.hide()
  if(typeof ObjectiveSite!=='undefined')ObjectiveSite.hide()
  if(!preserve){s.room?.close();StoryLobby.dispose()}
  TheatreWorld.enable(false);Ridge.arm(false);Mango.arm(false)
  prefs.difficulty=old.difficulty;prefs.waypoint=old.waypoint
  entrance=old.entrance;patrols=old.patrols
  s=null;check=null;state='menu';resetRound();state='menu'
  overlay.visible=false;$('hud').hidden=$('menu').hidden=$('help').hidden=true
  if(!preserve){if(home)Theatre.home();else Theatre.mission()}
 }
 function action(a){
  if(!s)return
  if(a==='settings'){$('options').showModal();return}
  if(a==='exit'||a==='continue'){exit(a==='exit'&&s.done);return}
  if(a==='restart'||a==='checkpoint'&&!check){
   if(guest())return
   const {mission,room,difficulty}=s
   if(typeof Briefing!=='undefined')Briefing.hide()
   start({mission,difficulty,room,mode:room?'squad':'restart'});return
  }
  if(a==='checkpoint'&&check)restore(check)
  if(typeof Briefing!=='undefined')Briefing.hide()
  requestPlay(false)
 }
 function resetGuest(){
  if(!guest())return
  sanitize();handler('clear');resetRound()
  s.cinema=false;s.done=false;s.caption=null;s.flags={};s.index=0;s.step=s.mission.steps[0]
  player.root.visible=player.shadow.visible=overlay.visible=true;$('hud').hidden=hideHUD
  TrailNavigation.reset()
 }
 return {resetGuest,skipNow:()=>handler("skip"),start,action,input,marker,view,frame,pause,save,enter,activate,say,finish,guest,exit,
  get active(){return !!s},get current(){return s},get cinematic(){return !!s?.cinema},register:m=>modules.push(m),
  saved:id=>!!load(id),roster:r=>{if(s){s.members=r.list();handler('roster',r)}},
  receive:(m,who)=>{if(s)handler('receive',m,who)},disconnected:msg=>{if(s){exit();toast(msg)}}
 }
})()
