// The field suit supplies the skeleton, motion mixer, injury anchors and IK.
// Wardrobe changes are reversible, including actors shared with the original game.
const StoryCast=(()=>{
 const people=new Map(),reused=new Set()
 let model
 async function prepare(template){
  model=template
  if(typeof Portraits!=='undefined')await Portraits.prepare()
  if(typeof WardrobeStory!=='undefined'){await WardrobeStory.prepare();WardrobeStory.warm(actors.find(a=>a.webbing&&!a.player&&!a.pacific))}
 }
 function profile(role,i){
  const choices=DATA.story?.roles?.[role]
  return choices?.[i%choices.length]||{...DATA.profiles.rival,name:role,role,index:i,height:1.77,width:1}
 }
 function release(a){
  const look=a.pacific
  if(!look)return
  if(typeof WardrobeStory!=='undefined')WardrobeStory.reset(a)
  for(let [node,value] of look.saved)node.visible=value
  look.face.removeFromParent()
  a.pacific=null
  a.root.scale.setScalar(1);reused.delete(a)
  CharacterCore.attach(a,a.partner?'partner':'rival',a.root)
 }
 function dress(a,role,i){
  const p=profile(role,i)
  if(a.pacific?.profile===p){scale(a);return a}
  release(a)
  const saved=[[a.helmet,a.helmet.visible]]
  a.skin.traverse(node=>{if(patrolMaskParts.has(node.name))saved.push([node,node.visible])})
  for(const [node] of saved)node.visible=false
  const skin=typeof Portraits!=='undefined'?Portraits.make(p):new T.Group()
  a.root.add(skin)
  a.pacific={saved,face:skin,profile:p,focus:null,look:0,dist:Infinity}
  if(typeof WardrobeStory!=='undefined')WardrobeStory.dress(a,p,skin)
  scale(a);face(a,0)
  return a
 }
 function scale(a){
  const p=a.pacific.profile,h=(p.height>5?p.height*.01:p.height)/1.78
  a.root.scale.set(h*p.width,h,h*p.width)
  CharacterCore.attach(a,p.id,a.root)
 }
 function actor(role,i=0){
  let k=role+'/'+i
  if(!people.has(k)){
   const a=soldier(model);actors.pop()
   place(a,-70,51);a.prop.visible=false;a.shadow.visible=a.root.visible=false
   a.phase=people.size*1.71
   a.friend=true
   dress(a,role,i)
   people.set(k,a)
  }
  return people.get(k)
 }
 function guard(a,i){
  dress(a,'guard',i)
  reused.add(a)
 }
 function deploy(a,p,yaw=0){
  const profile=a.pacific.profile
  place(a,p.x,p.z)
  a.root.rotation.y=yaw;a.prop.visible=profile.role==='guard'||profile.role==='jackson'
  a.shadow.visible=a.root.visible=true
  a.helmet.visible=false
  scale(a);face(a,0);return a
 }
 function face(a,dt,speech){
  const d=a.pacific;if(!d)return
  if(typeof WardrobeStory!=='undefined')WardrobeStory.frame?.(a,dt)
  const g=d.face
  d.dist=a.root.position.distanceTo(camera.position)
  g.visible=(d.dist<max(74,patrolSight())||Campaign.cinematic)&&!(prefs.effects>1&&(a.cut|0)&1)
  if(!g.visible)return
  const p=a.root.worldToLocal(a.head.getWorldPosition(new V()))
  const axis=a.crown?a.root.worldToLocal(a.crown.getWorldPosition(new V())).sub(p).normalize():new V(0,1,0)
  if(axis.lengthSq()<.7)axis.set(0,1,0)
  g.position.copy(p).addScaledVector(axis,.104);g.position.z-=.012
  g.quaternion.setFromUnitVectors(new V(0,1,0),axis)
  const c=Campaign.current?.caption,tag=d.profile.name||''
  const line=!!c&&(c.speaker.toLowerCase().includes(tag.toLowerCase())||c.speaker.toLowerCase().includes(d.profile.role))
  d.look=mix(d.look,(a.helmet.rotation.y||0)*.66+(line?.055*sin(3.4*now):0),1-Math.exp(-dt*9))
  g.rotateY(d.look)
  if(d.dist<13&&typeof Portraits!=='undefined')Portraits.frame(g,dt,speech??d.phoneme??line)
 }
 function relax(a,dt,gesture='',time=0){
  const p=a.pacific?.profile
  if(!p)return
  const r=CharacterCore.get(a)
  const k=clamp((a.strideSpeed||0)/1.56)
  const at=(name,t)=>{const a=companionArt[name],i=Math.floor(t);return new V().fromArray(a[i]).lerp(new V().fromArray(a[Math.min(120,i+1)]),t-i)}
  for(const [arm,fore,hand,side] of a.joints){
   const f=((r.phase/TAU+(side>0?.5:0))%1)*60
   const restFrame=((now+a.phase)%2)*60
   let local=at('Stand',restFrame).lerp(at('Stride',f),k)
   if((p.role==='hayes'||p.role==='prisoner'&&p.index%3===1)&&side===1)local.lerp(at('Brace',restFrame),.92)
   if(gesture&&side===1)local.lerp(at(gesture,clamp(time)*120),1)
   local.x*=side
   let hip=arm.getWorldPosition(new V()),elbow=fore.getWorldPosition(new V()),wrist=hand.getWorldPosition(new V())
   const pole=new V(side*.4,-.31,.94).applyQuaternion(a.root.quaternion)
   const axis=hand.getWorldQuaternion(new T.Quaternion())
   solveBodyChain(a,{thigh:arm,shin:fore,foot:hand},side>0?1:0,hip,elbow,wrist,a.root.localToWorld(local),pole,axis)
  }
  followPads(a)
 }
 function idle(a,dt,focus=null){
  if(!a.root.visible)return
  a.vel.setScalar(0)
  if(focus){
   let v=focus.clone().sub(a.root.position),t=Math.atan2(-v.x,-v.z)-a.root.rotation.y
   a.root.rotation.y+=Math.atan2(sin(t),cos(t))*(1-Math.exp(-dt*5))
  }
  animateActor(a,dt,0);if(!a.prop.visible)relax(a,dt);face(a,dt)
 }
 function hide(){
  for(const a of people.values()){a.root.visible=a.shadow.visible=false;a.vel.setScalar(0);releaseRagdoll(a)}
  for(const a of [...reused])release(a)
 }
 function officers(s,st){
  if(st.id==='landing'){
   const captain=actor('jackson')
   deploy(captain,TrailNavigation.safe(-69,52),.75)
   const pilot=actor('miller')
   deploy(pilot,TrailNavigation.safe(-69,49),-.65)
   pilot.prop.visible=false
  }
 }
 Campaign.register({
  enter:officers,
  tick(s,dt){
   if(s.cinema)return
   if(s.step.id==='landing')idle(actor('jackson'),dt,player.root.position)
   const pilot=people.get('miller/0')
   if(pilot?.root.visible){if(pilot.root.position.distanceToSquared(player.root.position)<900)idle(pilot,dt,player.root.position);else pilot.root.visible=pilot.shadow.visible=false}
   for(const a of reused)if(a.root.visible)face(a,dt)
  },
  clear:hide,exit:hide
 })
 return {prepare,actor,relax,guard,deploy,face,idle,profile,people,hide,release}
})()
