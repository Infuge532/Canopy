// The battering ram: a steel tube with two grips, swung with both hands. It
// goes through anything that is not stone or heavy steel (Smash.slam says
// what). Everyone starts a PvP round with one, and it lies in the backpack in
// free roam. Hold the attack button to keep swinging.
//
// The movement is worked out here rather than recorded, so that the head of the
// ram stops on the wall that is really in front of you, however far away it is.
const BatteringRam=(()=>{
 const TIME=.92,HIT=.36,REACH=1.95,LONG=.74
 let swing=null,view=null,hold=null,model=null,seen=0
 const palms=[],arms=[]
 const held=()=>weapon>2&&!unarmed&&!carrying&&belt[weapon-3]==='ram'&&qty('ram')>0
 // Along -z, the head at the front.
 function build(){
  if(model)return model
  const g=model=new T.Group(),steel=std(0x33383a,{metalness:.55,roughness:.55,map:fabric,bumpMap:fabric,bumpScale:.0004}),worn=std(0x8d8f8c,{metalness:.8,roughness:.42,map:fabric}),grip=std(0x17191a,{roughness:.92,map:fabric}),paint=std(0xb5832a,{roughness:.72,map:fabric})
  const ring=(m,r,z,w,b=.004)=>{const o=new T.Mesh(new T.LatheGeometry([[0,-w/2],[r-b,-w/2],[r,-w/2+b],[r,w/2-b],[r-b,w/2],[0,w/2]].map(p=>new T.Vector2(...p)),30),m);o.rotation.x=-PI/2;o.position.z=z;g.add(o);return o}
  ring(steel,.054,0,LONG);ring(steel,.071,-LONG/2-.012,.07,.008);ring(worn,.078,-LONG/2-.056,.03,.007);ring(steel,.062,LONG/2,.035,.006)
  for(const z of [-.27,.255])ring(paint,.0555,z,.035,.001)
  // The front grip is on the left, the back one on the right.
  for(const [side,z] of [[-1,-.13],[1,.19]]){
   const h=new T.Group();h.position.z=z;h.rotation.z=-side*1.42;g.add(h)
   const line=new T.CatmullRomCurve3([[0,.046,-.082],[0,.106,-.078],[0,.125,-.054],[0,.125,.054],[0,.106,.078],[0,.046,.082]].map(p=>new V(...p)),false,'catmullrom',.2)
   h.add(new T.Mesh(new T.TubeGeometry(line,26,.0095,10,false),steel))
   const wrap=new T.Mesh(new T.CylinderGeometry(.0155,.0155,.1,16),grip);wrap.rotation.x=PI/2;wrap.position.y=.125;h.add(wrap)
   for(const e of [-1,1]){const w=new T.Mesh(new T.CylinderGeometry(.017,.02,.012,12),worn);w.position.set(0,.056,e*.082);h.add(w)}
  }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true})
  return g
 }
 function prepare(){
  view=group(overlay);hold=group(view);hold.add(build().clone());view.visible=false
  // Fists round the grips, the wrists below and outside them.
  for(const [left,z] of [[true,-.13],[false,.19]]){
   const p=group(hold,left?-.124:.124,.019,z),cuff=glove(p,0,0,0,left,0),q=p.children[p.children.length-1];q.rotation.set(0,0,0)
   p.rotation.set(-.1,left?-.12:.08,left?-.95:.95);palms.push({p,cuff,left})
   const a=group(overlay);addFittedSleeve(a);a.visible=false;arms.push(a)}
 }
 // 0 at rest, -1 drawn right back, +1 at the wall.
 const stroke=t=>-smooth(t/.25)*(1-smooth((t-.25)/.09))+smooth((t-.25)/(HIT-.25))*(1-smooth((t-HIT-.05)/.36))
 function begin(){
  if(swing||fireWait>0)return
  swing={t:0,hit:false,gap:0};fireWait=TIME
  const h=target();if(h){const at=h.point,feet=player.root.position.y;at.y=clamp(at.y-.22,feet+.45,feet+2.1);Smash.ready(at)}
 }
 function stop(){swing=null}
 // What the head would land on, straight ahead at chest height.
 function target(){
  const from=camera.position.clone(),dir=forward();from.y-=.28
  dir.y=clamp(dir.y,-.75,.5);dir.normalize()
  const c=surfaceShot(from,dir,REACH);if(c.kind==='earth'||c.kind==='water'||c.distance>=REACH-.001)return null
  return {c,dir,point:from.addScaledVector(dir,c.distance)}
 }
 function land(){
  if(inspection)inspection=0
  const h=target(),flat=new V(-sin(yaw),0,-cos(yaw))
  noise(300,.12,.16,0,.5)
  const at=h?.point||camera.position.clone().addScaledVector(flat,1.05),feet=player.root.position.y
  // Level with the hips when you look straight ahead, so that the hole starts
  // near the floor and ends above your head.
  if(h)at.y=clamp(at.y-.22,feet+.45,feet+2.1);else at.y=feet+1.1
  const n=Smash.ram(at,flat)
  if(!h&&!n)return
  swing.met=true;swing.gap=h?h.c.distance:.9
  Jolt.add(n?1.5:2.1);shake=max(shake,.012)
  if(typeof craftState!=='undefined')craftState.shotAt=elapsed
  if(!n){
   // Stone and heavy steel only ring.
   ImpactFX.sound(h.c.skin==='metal'?'hitMetal':'hitStone',h.point,1.5,60,.55);tone(96,52,.2,.16)
   for(let i=0;i<6;i++)ImpactFX.puff(h.point,h.c.n.clone().multiplyScalar(R(.4,1.4)).add(new V(R(-.4,.4),R(-.1,.5),R(-.4,.4))),R(.25,.5),R(.5,1.2),0x8f897c,.36)
   if(elapsed-seen>6){seen=elapsed;toast('Too solid for the ram')}
  }
 }
 const R=(a,b)=>a+(b-a)*Math.random()
 function step(dt){
  if(!swing)return
  if(!held()||player.hp<=0||state!=='play'&&state!=='pack'){stop();return}
  swing.t+=dt
  if(!swing.hit&&swing.t>=HIT-.02){swing.hit=true;land()}
  if(swing&&swing.t>=TIME){swing=null;if(keys.has('Mouse0')&&fireWait<=.02&&!rolling&&!traversal&&!basin?.paused){fireWait=0;begin()}}
 }
 function hands(dt,bob,breath,dip){
  if(!view)return
  const on=held()&&!placement&&!useFX&&!collapse&&!restingAt;view.visible=on;for(const a of arms)a.visible=on
  if(!on)return
  for(const a of [rig,foreSleeve,leftSleeve,blade,freeHand,handTool,axeArm,heldKit])a.visible=false
  const t=swing?.t??0,s=swing?stroke(t):0,back=max(0,-s),out=max(0,s),rock=swing?.met&&t>HIT?Math.exp(-15*(t-HIT))*sin(52*(t-HIT)):0
  // The head stops on the wall: nearer walls leave less room to swing.
  const push=swing?.met?clamp(swing.gap-.72,.1,.34):.34,low=clamp((-pitch-.6)*.5)
  view.position.set(.13-.05*out+.035*back+bob*.8-swayX*.05,-.27+breath*1.3-.2*dip+.035*back+.085*out-.05*runWeight-.05*low+.01*rock,-.47+.2*back-push*out+.018*rock)
  view.rotation.set(.1+.13*back-.1*out+.5*swayY+.03*rock,.16-.13*out+.1*back+.4*swayX,-.1+.07*out-.1*back+bob*.9+.02*rock,'YXZ')
  view.updateMatrixWorld(true);
  palms.forEach(({p,cuff,left},i)=>{const w=overlay.worldToLocal(p.localToWorld(cuff.clone())),e=new V(left?-.36:.46,-.56,left?-.12+.12*back:.1+.12*back);tether(arms[i],w,e)})
 }
 // For the other players: 0 when it is away, 1 at rest, up to 2 at the wall,
 // down to 0.5 drawn back.
 const pose=()=>held()&&!useFX&&player.hp>0?1+(swing?stroke(swing.t)*(stroke(swing.t)<0?.5:1):0):0
 // Another player holding it: both hands on the grips, the hips behind it.
 function partner(a,dt){
  const on=a.ramPose>0&&!a.remoteRoll&&!a.lifting&&!a.carrySupports&&!a.using&&a.remoteVault==null&&a.hp>0
  if(!on){if(a.ramModel)a.ramModel.visible=false;return}
  if(!a.ramModel){a.ramModel=build().clone();a.root.add(a.ramModel)}
  const q=a.ramShown=mix(a.ramShown??1,a.ramPose,1-Math.exp(-dt*30)),s=q<1?(q-1)*2:q-1,right=new V(1,0,0).applyQuaternion(a.root.quaternion)
  bendBone(a.spine,right,-.12*max(0,s)+.07*max(0,-s));bendBone(a.chest,upAxis,.22+.2*s);a.root.updateMatrixWorld(true)
  const ch=a.root.worldToLocal(a.chest.getWorldPosition(new V())),m=a.ramModel;m.visible=true
  m.position.set(ch.x+.05,ch.y-.31+.05*max(0,s),ch.z-.24-.2*s);m.rotation.set(.05,.06,0);m.updateMatrixWorld(true)
  const down=right.clone().multiplyScalar(.6).addScaledVector(upAxis,-.8)
  poseArm(a,1,m.localToWorld(new V(.13,.05,.25)),down,1);poseArm(a,0,m.localToWorld(new V(-.14,.03,-.05)),down.clone().addScaledVector(right,-1.2),1)
 }
 return {build,prepare,begin,stop,step,hands,pose,partner,held,get busy(){return !!swing},get rig(){return {view,hold,palms,arms}},TIME,HIT}
})()
