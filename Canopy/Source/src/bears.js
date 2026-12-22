// Brown bears are streamed by territory. The host owns their state and the
// floating-point timeline. The guest interpolates the same Blender actions.
const territories=[[-1527.5,137.3],[-1412.9,14.7],[-990.2,-217.1],[-1369.7,307.5],[-1132.9,-135.3],[-1231,16.8],[-1113.4,-277.7],[-981.3,29.7]]
const forestBears=[],wildTakes=['Idle','Walk','Charge','Pounce','Maul','FlinchL','FlinchR','Fall']
let bearGrip=null,wildModel=null
function spawnBear(i){
 unifyBearSkin(wildModel.scene)
 const root=group(scene),skin=S.clone(wildModel.scene)
 root.add(skin)
 let coat
 skin.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false;o.receiveShadow=true;o.castShadow=false
  if(o.isSkinnedMesh&&o.userData.coatIndex>=0){
   o.material=o.material.slice()
   let j=o.userData.coatIndex
   coat=o.material[j]=o.material[j].clone()
  }
 })
 let mixer=new T.AnimationMixer(skin),clips={}
 for(let take of wildModel.animations){
  let action=clips[take.name]=mixer.clipAction(take)
  if(!['Idle','Walk','Charge','Maul'].includes(take.name)){
   action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true
  }
 }
 let shade=mesh(root,new T.PlaneGeometry(1.76,3.18),flat(0x100a04,{transparent:true,map:glow,opacity:.89,depthWrite:false}))
 shade.rotation.x=-PI/2;shade.position.y=.033
 return {root,coat,clips,mixer,i,mask:skin.getObjectByName('Head'),shade}
}
function wildAction(b,next,phase=0){
 let old=b.clips[b.mode],clip=b.clips[next]
 if(!clip)throw Error('Missing wildlife track '+next)
 if(next==='Fall'&&phase<.08&&b.root.visible)fieldRig.begin(b,bearSegments(b),new V(sin(b.root.rotation.y),0,cos(b.root.rotation.y)).multiplyScalar(b.travelSpeed*.24))
 if(old&&old!==clip)old.fadeOut(.17)
 clip.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play()
 if(old&&old!==clip)clip.fadeIn(.17)
 clip.time=phase%clip.getClip().duration
 if(next==='Fall')clip.time=min(phase,1.6)
 b.mode=next;b.time=phase;b.mixer.update(0)
}
function seedWildlife(){
 freeGrip()
 for(let [i,[x,z]] of territories.entries()){
  let b=forestBears[i]??(forestBears[i]=spawnBear(i))
  b.mixer.stopAllAction()
  Object.assign(b,{hp:155,mode:null,time:0,life:0,alert:0,owner:0,rest:0,remote:null,wait:0,leap:null,
   wander:2+i%4,facing:i*2.41,awake:false,scared:0,post:false,bleed:0,block:0})
  b.root.position.set(x,skinY(x,z),z);b.root.rotation.set(0,b.facing,0,'YXZ');b.root.visible=false
  fieldRig.attach(b,'bear');wildAction(b,'Idle')
 }
}
function freeGrip(){
 if(!bearGrip)return
 bearGrip=null
 if(player.hp>0){player.root.visible=true;overlay.visible=true;pitch=-.11}
}
function canGrip(){
 return player.hp>0&&!breachBusy()&&!restingAt&&!rolling&&!collapse&&!traversal&&!meleeFX&&!bearGrip
}
function holdByBear(b){
 if(!canGrip())return false
 if(carrying)requestField('drop',carrying)
 clearPlacement();holsterToken();cancelExchange();sanitize()
 reload=zoom=jump=up=inspection=0;player.vel.set(0,0,0)
 player.root.visible=false;overlay.visible=true
 bearGrip={b,time:0,from:camera.position.clone(),start:camera.quaternion.clone()}
 noise(144,.55,.35);tone(99,34,.27,.46)
 return true
}
function pinView(dt){
 const p=bearGrip,b=p.b;p.time+=dt
 const t=p.time,rows=expeditionArt.takes
 let v=t<28/60?trailFrame(rows.Brace,t):trailFrame(rows.Resist,(t-28/60)%1.4)
 const s=smooth(t/.39),strength=prefs.motion===0?.19:prefs.motion===1?.56:1
 let floor=player.root.position,theta=b.root.rotation.y
 let head=b.mask?.getWorldPosition(new V())||b.root.localToWorld(new V(0,1,.8))
 let pos=new V(floor.x+sin(theta)*.39+cos(theta)*v[20],floor.y+.413+v[21],floor.z+cos(theta)*.39-sin(theta)*v[20])
 pos.y=max(skinY(pos.x,pos.z)+.24,pos.y)
 camera.position.lerpVectors(p.from,pos,s)
 yaw=theta
 let d=head.sub(camera.position)
 pitch=clamp(Math.atan2(d.y-.066,max(.23,hypot(d.x,d.z))),-.35,1.09)
 camera.rotation.set(pitch+v[23]*strength,yaw+v[24]*strength,v[25]*strength,'YXZ')
 camera.quaternion.slerp(p.start,1-s)
 camera.fov=mix(80,91,s);camera.updateProjectionMatrix()
}
function bearContact(ray,limit,melee){
 let found=null
 for(let b of forestBears){
  if(!b.hp||!b.root.visible||ray.distanceSqToPoint(b.root.position)>7)continue
  b.root.updateMatrixWorld(true)
  // Skinned anchor positions follow shoulder, spine and head motion.
  for(let [name,r,z,y] of [['Head',.38,1.02,1.03],['Chest',.5,.42,.87],['Spine',.48,0,.86],['Pelvis',.445,-.59,.78],['ForearmL',.208,.43,.38],['ForearmR',.208,.43,.38],['ThighL',.27,-.6,.47],['ThighR',.27,-.6,.47]]){
   let joint=b.root.getObjectByName(name)
   let center=joint?joint.getWorldPosition(new V()):b.root.localToWorld(new V(0,y,z))
   let at=ray.intersectSphere(new T.Sphere(center,r+(melee?.13:0)),new V())
   if(!at)continue
   let distance=at.distanceTo(ray.origin)
   if(distance>=limit)continue
   limit=distance;found={b,at,distance,side:b.root.worldToLocal(at.clone()).x>=0?1:-1}
  }
 }
 return found
}
function strikeWild(contact,melee,gun=0){
 let {b,at,side}=contact
 hit=.145;$('mark').style.color='#fff'
 const u=melee?0:gunShotCode(gun)
 if(basin?.guest)tagBasin({t:'wildTag',i:b.i,p:at.toArray(),close:!!melee,w:gun,u:u||undefined})
 else woundBear(b,melee?46:gunPower(39,gun,dist(b,player),100,1,gunFarOf(u))*gunBoostOf(u),at,side,1)
}
function woundBear(b,points,p,side,owner){
 if(!b.hp)return
 let local=b.root.worldToLocal(p.clone())
 CharacterCore.impact(b,local.z>.8&&local.y>.77?'head':local.y<.47?'leg':'torso',points)
 b.hp=max(0,b.hp-points);b.alert=11;b.owner=owner;b.rest=.4
 b.leap=null
 if(bearGrip?.b===b)freeGrip()
 contactSpray(p)
 if(owner===1&&!b.hp&&p.distanceTo(camera.position)<65)toast('Bear down')
 if(p.distanceTo(camera.position)<22){noise(236,.24,.21);tone(109,55,.13,.26)}
 wildAction(b,side>0?'FlinchL':'FlinchR')
 sendBasin({t:'wildFx',p:p.toArray()})
}
function walkableBear(x,z,b,margin=.51){
 if(bank(x,z)<.76||inVillage(x,z)||reserved(x,z,.74))return false
 let p=b.root.position,y=skinY(x,z)
 if(abs(y-p.y)>.33&&b.awake)return false
 return !solids.some(o=>o.top>y+.32&&o.bottom<y+1.27&&(o.x-x)**2+(o.z-z)**2<(o.r+margin)**2)
}
function alignBear(b,dt){
 fieldRig.terrain(b,dt,skinY,.67,.37,.38,.28,.016,.61)
}
function bearSound(b,force){
 let v=force/(1+.14*camera.position.distanceTo(b.root.position))
 if(v<.035)return
 noise(156,.64*v,.58);noise(421,.4*v,.27,.097);tone(96,47,.29*v,.42,0,0,'triangle')
 tone(72,45,.19*v,.34,.23,0,'triangle')
}
function bearBrain(b,dt,d,other){
 const o=b.root,p=o.position,old=b.time
 b.time+=dt;b.life+=dt;b.rest=max(0,b.rest-dt);b.alert=max(0,b.alert-dt)
 if(b.mode==='Fall')return
 if(b.mode.startsWith('Flinch')){
  if(b.time<.36)return
  if(!b.hp){wildAction(b,'Fall');b.owner=0;return}
  wildAction(b,'Charge')
 }
 if(!b.hp)return
 let mate=other<d?2:1
 if(!['Pounce','Maul'].includes(b.mode))b.owner=mate
 const target=b.owner===1?player:basinPeer
 let u=target.root.position,dx=u.x-p.x,dz=u.z-p.z,dist=hypot(dx,dz)
 const scared=b.scared>0
 if(scared)b.scared-=dt
 let safe=scared||fieldHealth.quiet()||target.hp<=0||abs(u.y-p.y)>1.85||reserved(u.x,u.z,.04)||inVillage(u.x,u.z)
 if(b.mode==='Maul'){
  if(!safe&&b.time<3.98&&dist<2.32&&(b.owner!==1||bearGrip?.b===b)){
   if([.38,1.02].some(offset=>Math.floor((old-offset)/1.4)!==Math.floor((b.time-offset)/1.4))){
    bearSound(b,.79)
    if(b.owner===1)damage(player,34,null,null,null,'wild',p)
    else sendBasin({t:'trailHurt',points:34,kind:'wild',p:p.toArray()})
   }
   return
  }
  if(bearGrip?.b===b)freeGrip()
  b.rest=5;b.alert=0;b.owner=0;wildAction(b,'Idle');return
 }
 if(b.mode==='Pounce'){
  const l=b.leap
  if(!l){wildAction(b,'Idle');return}
  let u=smooth((b.time-.21)/.59)
  let x=mix(l[0],l[2],u),z=mix(l[1],l[3],u)
  if(walkableBear(x,z,b)){p.x=x;p.z=z;alignBear(b,dt)}
  if(b.time>=.79){
   b.leap=null
   let clear=obstacle(p.clone().addScaledVector(upAxis,.91),new V(dx,0,dz).normalize(),dist)>=dist-.14
   if(!safe&&dist<=1.74&&clear&&(b.owner===1?holdByBear(b):!basinPeer.remoteRoll&&!basinPeer.remoteVault&&!basinPeer.sitting)){
    o.rotation.y=Math.atan2(dx,dz);wildAction(b,'Maul');bearSound(b,1)
   }else{b.rest=1.43;wildAction(b,'Idle')}
  }
  return
 }
 if(!safe&&dist<13&&!b.alert&&b.rest<=0&&b.life>2.25){
  let from=p.clone().addScaledVector(upAxis,1.04)
  let dir=u.clone().addScaledVector(upAxis,1.14).sub(from)
  if(obstacle(from,dir.normalize(),dist)>=dist-.24){b.alert=9;bearSound(b,1);b.wait=.82}
 }
 b.wait=max(0,b.wait-dt)
 let chase=!safe&&b.alert>0&&dist<32&&b.rest<=0
 let angle=Math.atan2(dx,dz)
 if(scared){angle=Math.atan2(-dx,-dz);b.wait=0;b.facing=angle}
 else if(!chase){
  b.wander-=dt
  if(b.wander<0){
   let [x,z]=territories[b.i]
   b.facing=hypot(x-p.x,z-p.z)>6?Math.atan2(x-p.x,z-p.z):o.rotation.y+sin(b.life*3.71)*1.86
   b.wander=2.6+sin(b.life)
   b.wait=1.24
  }
  angle=b.facing
 }
 let change=fieldRig.turn(b,angle,dt,17,chase||scared?4.3:1.3)
 if(chase&&abs(change)<.42&&dist<3.85&&!b.wait){
  const m=max(0,dist-1.33)/max(.001,dist)
  let end=[p.x+dx*m,p.z+dz*m]
  if(walkableBear(...end,b)){
   b.leap=[p.x,p.z,...end]
   wildAction(b,'Pounce');bearSound(b,.93);return
  }
 }
 let walk=!b.wait&&abs(change)<1.4&&(!chase||dist>1.27)&&b.life>2.19
 let next=walk?(chase||scared?'Charge':'Walk'):'Idle'
 if(b.mode!==next)wildAction(b,next)
 let speed=fieldRig.pace(b,walk?(chase||scared?5.27:1.16):0,dt)
 if(!walk)return
 let len=dt*speed
 b.clips[next].setEffectiveTimeScale(clamp(speed/(chase||scared?5.27:1.16),.32,1.3))
 for(let turn of [0,.55,-.55,1.06,-1.06,1.52,-1.52]){
  let v=o.rotation.y+turn,x=p.x+sin(v)*len,z=p.z+cos(v)*len
  if(!walkableBear(x,z,b))continue
  p.x=x;p.z=z;alignBear(b,dt)
  if(turn&&!chase)b.facing=v
  return
 }
 b.wait=.26;b.facing+=1.94
}
// Story Mode lands on one bear's territory. It stays away for the mission.
function offMission(b){
 if(!TheatreWorld.active||TheatreWorld.field(...territories[b.i])>25)return false
 if(bearGrip?.b===b)freeGrip()
 b.hp=0;b.alert=b.owner=0;b.root.visible=false
 return true
}
function stepBears(dt){
 for(let b of forestBears){
  if(offMission(b))continue
  if(b.hp)fieldRig.step(b,dt)
  let o=b.root,p=o.position,d=player.hp>0?p.distanceTo(player.root.position):Infinity
  let other=basin?.duo&&basinPeer.hp>0?p.distanceTo(basinPeer.root.position):Infinity
  let view=p.distanceTo(camera.position)
  o.visible=view<(prefs.detail?50:35)
  if(b.coat)b.coat.visible=view<(prefs.detail?b.behavior.profile.stats.near+1:9)
  if(!o.visible&&b.dynamicFall)fieldRig.release(b)
  if(!o.visible&&min(d,other)>33&&b.mode!=='Maul'&&!b.mode.startsWith('Flinch'))continue
  if(!b.awake){
   if(!basin?.guest&&b.hp&&!walkableBear(p.x,p.z,b,.83)){
    for(let i=1;i<97;i++){
     let x=p.x+sin(i*2.399)*sqrt(i),z=p.z+cos(i*2.399)*sqrt(i)
     if(walkableBear(x,z,b,.8)){p.x=x;p.z=z;break}
    }
   }
   alignBear(b,0);b.awake=true
  }
  if(!basin?.guest)bearBrain(b,dt,d,other)
  else if(b.remote){
   const r=b.remote,k=1-Math.exp(-dt*23)
   p.lerp(r.point,k);o.rotation.y+=Math.atan2(sin(r.angle-o.rotation.y),cos(r.angle-o.rotation.y))*k
   alignBear(b,dt)
   b.time+=dt
   if(b.mode==='Maul'&&b.owner===2&&canGrip())holdByBear(b)
  }
  if(b.mode==='Fall'&&b.time>.88){
   if(!b.post){b.post=true;wetSurface(p,.27);if(view<18)noise(149,.43,.36)}
   if(b.time>1.4+b.bleed*.9&&b.bleed<3){b.bleed++;wetSurface(p,.32)}
  }
  if(o.visible){fieldRig.restore(b);b.mixer.update(dt);fieldRig.solve(b,dt,1.44);o.updateMatrixWorld(true)}
 }
 if(bearGrip&&(bearGrip.b.mode!=='Maul'||player.hp<=0))freeGrip()
}

function bearSegments(b){
 let nodes={},chains=[['Pelvis','Chest',.30,64],['Chest','Neck',.24,23,'Pelvis'],['Neck','Head',.17,14,'Chest']]
 for(let side of ['L','R'])for(let [from,middle,to] of [['Shoulder','Forearm','FrontPaw'],['Thigh','Shin','HindPaw']]){
  let a=from+side,c=middle+side,d=to+side
  chains.push([a,c,.105,7,from==='Shoulder'?'Chest':'Pelvis'],[c,d,.078,4,a,true])
 }
 for(let [a,c] of chains)for(let key of [a,c])nodes[key]=b.root.getObjectByName(key)
 return {nodes,chains}
}
