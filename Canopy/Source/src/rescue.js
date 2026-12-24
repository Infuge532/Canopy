// One world-space scene spans the interaction, recovery and checkpoint.
// The gate and the survivors stay live after the control handoff.
const Rescue=(()=>{
 const bounce=new T.PointLight(0xffe0b6,0,5,1.55)
 bounce.position.set(-17.24,3.98,-2.48);bounce.visible=false;scene.add(bounce)
 const cut=new V(-16.55,3.09,-3.48),look=new V(-16.78,3.13,-3.48)
 let open=false,prepared=false,progress=0,base,called=false
 const crew=()=>typeof PrisonCast!=='undefined'?PrisonCast.men():[]
 function hide(){
  bounce.visible=false
  if(typeof Bamboo!=='undefined')Bamboo.hide()
  if(typeof PrisonCast!=='undefined')PrisonCast.hide()
  if(typeof RescueSaw!=='undefined')RescueSaw.hide()
  open=prepared=called=false;progress=0
 }
 function place(s,broken){
  open=broken
  if(typeof Bamboo!=='undefined')Bamboo.show(broken)
  const door=shutters.find(d=>d.c===camps[1])
  if(door){door.open=true;door.t=1;moveShutter(door)}
  if(!prepared){
   if(typeof PrisonCast!=='undefined'){PrisonCast.place();if(broken)PrisonCast.finish()}
   prepared=true
  }
  TrailNavigation.reset()
 }
 function enter(s,st,restored){
  if(s.mission.id!=='bamboo')return
  if(st.id==='prison'||st.id==='gate'){
   place(s,false)
   const cap=Escort.capt()
   if(!cap.root.visible||cap.root.position.distanceToSquared(s.point)>225)StoryCast.deploy(cap,TrailNavigation.safe(-20,-1.8),-.85)
   if(st.id==='gate'){
    s.hint='Approach the bamboo gate'
    s.point.set(-17,2.04,-2.72)
   }
  }else if(st.chapter>=6){
   place(s,true)
   if(st.id==='rescue'){
    s.counter='Allies rescued   /   10/10'
    if(!restored)toast('10/10 allies rescued')
   }
  }
 }
 function begin(s,who){
  if(!prepared)place(s,false)
  bounce.visible=true;s.cinema='rescue';s.rescueTime=0;s.initiator=who;s.skip='Space   /   Skip';s.progress=0
  progress=0;called=false;sanitize()
  base={eye:camera.position.clone(),target:camera.position.clone().addScaledVector(forward(),1.6),fov:camera.fov}
  player.root.visible=player.shadow.visible=overlay.visible=false
  $('hud').hidden=true
  if(typeof ObjectiveSite!=='undefined')ObjectiveSite.hide()
  const captain=Escort.capt()
  StoryCast.deploy(captain,TrailNavigation.safe(-20.52,-1.35),.29)
  captain.prop.visible=true;Lines.play(s,'cage')
 }
 function complete(s){
  s.flags.gate=s.flags.broken=true
  bounce.visible=false;s.stats.rescued=10;open=true
  if(typeof RescueSaw!=='undefined')RescueSaw.hide()
  if(typeof Bamboo!=='undefined')Bamboo.pose(17)
  if(typeof PrisonCast!=='undefined')PrisonCast.finish()
  s.cinema=false;s.skip='';sanitize()
  camera.up.set(0,1,0)
  player.root.visible=player.shadow.visible=overlay.visible=true
  player.root.position.set(-17,stairY(-17,-.48),-.48)
  player.vel.set(0,0,0)
  jump=0;up=0;yaw=0;pitch=-.03;updatePlayer(0);$('hud').hidden=hideHUD
  Lines.stop(s);Campaign.enter(s.mission.steps.findIndex(r=>r.id==='rescue'))
 }
 function movie(s,dt){
  const t=s.rescueTime+=dt
  bounce.intensity=3.9*smooth(t/.92)*(1-.7*smooth((t-16)/4))*(1-smooth((t-30)/2))
  if(t>=32){complete(s);return}
  if(t>=17&&!called){
   called=true;open=true;Lines.play(s,'rescue')
   if(typeof RescueSaw!=='undefined')RescueSaw.hide()
  }
  Lines.seek(s,t<17?t:t-17)
  if(typeof Bamboo!=='undefined')Bamboo.pose(min(17,t))
  const v=(x,y,z)=>new V(x,y,z)
  let p=base.eye.clone(),g=base.target.clone(),f=smooth(t/1.36)
  p.lerp(v(-17.03,3.54,-2.72),f)
  g.lerp(v(-17,3.43,-4.68),f)
  const reach=smooth((t-4.6)/1.3),step=smooth((t-15)/2.6)
  p.lerp(v(-17,3.31,-2.8),reach).lerp(v(-17.16,3.52,-1.5),step)
  g.lerp(look,reach).lerp(v(-17,3.2,-4.1),step)
  if(t>=17){
   const a=smooth((t-17)/5)
   p.lerp(v(-17.44,3.65,.41),a)
   g.lerp(v(-17,3.23,-2.81),a)
  }
  camera.position.copy(p);camera.lookAt(g);camera.fov=mix(base.fov,77,f)-15*step+22*smooth((t-18)/4)
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
  if(t<17&&typeof RescueSaw!=='undefined')RescueSaw.frame(t,cut)
  if(typeof PrisonCast!=='undefined'){
   if(t<17)PrisonCast.frame(t,dt)
   else PrisonCast.release(t-17,dt)
  }
  const a=Escort.capt()
  if(a.root.visible){
   a.prop.visible=t<17
   StoryCast.idle(a,dt,t<17?v(-18,3,4):crew()[0]?.root.position)
   if(t>=20.5&&t<22.5)StoryCast.relax(a,dt,'Reach',(t-20.5)/2)
  }
 }
 function tick(s,dt){
  if(s.cinema==='rescue'){movie(s,dt);return}
  if(s.cinema||!prepared||open)return
  if(typeof PrisonCast!=='undefined')PrisonCast.frame(0,dt)
  const a=Escort.capt()
  if(a.root.visible)StoryCast.idle(a,dt,player.root.position)
  if(s.step.id!=='gate'||collapse)return
  const near=player.root.position.distanceTo(s.point)<s.step.radius
  const held=near&&keys.has('KeyE')&&!carrying&&!traversal&&!rolling
  progress=held?min(1,progress+dt/.92):max(0,progress-dt*3.5)
  s.hint=near?'Hold '+keyName('KeyE')+'   /   Free prisoners':'Approach the bamboo gate'
  s.progress=progress
  if(progress>=1){keys.delete('KeyE');progress=0;Campaign.activate(s.room?.local||0)}
 }
 Campaign.register({enter,tick,clear:hide,exit:hide,
  interact(s,st,who){if(st.id==='gate'){s.consume=true;begin(s,who)}},
  skip(s){if(s.cinema==='rescue')complete(s)},
  save(s,out){out.cage={broken:open}},
  restore(s,extra){if(extra.cage?.broken)place(s,true)}
 })
 return {begin,complete,crew,get open(){return open}}
})()
