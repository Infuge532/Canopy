// Short, cancelable animation exchanges. Their contact points are the
// actor's broad gameplay bounds, independent of character anatomy.
const fists=[]
let unarmed=false,previousTool=2,previousVariant=0,exchange=null,clinch=null,clasp=0,nextHand=1
// Retarget captured arm paths in the camera and on the shared avatar.
// Offsets are measured from the take's moving neutral pose. This removes the
// performer's travel while preserving the timing of both hands and the torso.
const capturedExchange=(()=>{
 const takes=new Map()
 const smoothWindow=t=>smooth(t/.18)*smooth((1-t)/.19)
 function vector(row,offset,mirror=1){
  return new V(row[offset]*mirror,row[offset+1],row[offset+2])
 }
 function choose(side){
  if(takes.has(side))return takes.get(side)
  let best=null,score=-Infinity
  for(const name of ['punch','boxing']){
   const clip=DATA.captured?.clips?.[name]
   if(!clip?.frames||!clip?.strikes)continue
   for(const strike of clip.strikes){
    const {start,peak,end}=strike
    const a=clip.frames[start],b=clip.frames[end],p=clip.frames[peak]
    if(!a||!b||!p||start>=peak||peak>=end||end-start<6||p.length<16)continue
    const mirror=strike.side===side?1:-1
    const index=strike.side<0?0:3
    const middle=(peak-start)/(end-start)
    const reach=vector(p,index,mirror).sub(vector(a,index,mirror).lerp(vector(b,index,mirror),middle))
    const strength=reach.length()
    if(!(strength>.047))continue
    // Prefer an isolated reach over the middle of a multi-hit combination.
    // The latter can contain somebody else's next beat in its return path.
    let deviation=0
    const axis=reach.clone().normalize()
    for(let i=start;i<=end;i++){
     const delta=vector(clip.frames[i],index,mirror).sub(
      vector(a,index,mirror).lerp(vector(b,index,mirror),(i-start)/(end-start)))
     deviation+=delta.addScaledVector(axis,-delta.dot(axis)).length()/(strength*(end-start))
    }
    const quality=Math.min(.54,strength)-.23*reach.z-deviation-.13*Math.abs(middle-.42)+(mirror===1?.22:0)+(name==='punch'?.087:0)
    if(quality<=score)continue
    score=quality
    // Preserve the observed arc in metres. Only the start and end of the
    // reach are fitted to each avatar's shoulder breadth and lens.
    const target=new V(-.149*side,.081,-.288)
    const rotation=new T.Quaternion().setFromUnitVectors(reach.clone().normalize(),target.clone().normalize())
    best={name,start,peak,end,mirror,side,clip,a,b,rotation,reach,strength,gain:target.length()/strength}
   }
  }
  takes.set(side,best);return best
 }
 function pose(side,t){
  if(!side||t<=0||t>=1)return null
  const take=choose(side)
  if(!take)return null
  const {start,peak,end,mirror,clip,a,b,rotation,reach,strength,gain}=take
  // The multiplayer phase is authoritative. Match the captured peak to the
  // existing contact event, keeping the exact same cooldown and hit rules.
  const frame=t<.426?mix(start,peak,t/.426):mix(peak,end,(t-.426)/.574)
  const x=Math.floor(frame),lo=clip.frames[x],hi=clip.frames[Math.min(end,x+1)]
  const frac=(frame-start)/(end-start),fade=smoothWindow(t)
  const delta=j=>mix(lo[j],hi[j],frame-x)-mix(a[j],b[j],frac)
  const change=(j,maxLength)=>new V(delta(j)*mirror,delta(j+1),delta(j+2)).clampLength(0,maxLength)
  function limb(s){
   const offset=s*mirror<0?0:3,active=s===side
   const hand=change(offset,strength*1.18)
   const bend=change(offset+6,.34)
   const extension=active?clamp(hand.dot(reach)/(strength*strength))*fade:0
   if(active)hand.applyQuaternion(rotation).multiplyScalar(gain)
   else hand.multiplyScalar(.59).clampLength(0,.121)
   const offsetHand=hand.multiplyScalar(fade)
   const offsetElbow=bend.multiplyScalar(fade*.71)
   return {offsetHand,offsetElbow,extension}
  }
  const angle=(j,sign=1)=>clamp(Math.atan2(sin(delta(j)),cos(delta(j))),-.47,.47)*sign*fade
  return {limb,yaw:angle(13,mirror),pitch:angle(14),roll:angle(15,mirror),pelvis:angle(12,mirror),fade,frame}
 }
 return {choose,pose}
})()
function prepareFists(){
 for(let side of [-1,1]){
  let arm=group(overlay),palm=freeHand.clone()
  addFittedSleeve(arm);overlay.add(palm)
  palm.scale.set(side*.805,.805,.805)
  arm.visible=palm.visible=false;fists.push({arm,palm,side})
 }
}
function cancelExchange(){
 exchange=clinch=null;clasp=0
}
function toggleFists(){
 if(meleeFX||carrying||restingAt||rolling||traversal||collapse||useFX||basin?.paused)return
 if(unarmed){equip(previousTool);if(previousVariant)chooseVariant(previousVariant);return}
 previousTool=weapon;previousVariant=propIndex
 equip(0);toast('Unarmed   /   '+keyName('Mouse0')+' Strike    '+keyName('Mouse2')+' Hold')
}
function closeOpponent(range){
 const eye=camera.position,dir=forward()
 let best=null,score=-Infinity
 for(let a of actors){
  if(a===player||a.hp<=0||!a.root.visible||a.partnerHeld||a.fall||dist(player,a)>range)continue
  const v=a.chest.getWorldPosition(new V()).sub(eye)
  v.y+=.12
  let d=v.length()
  if(!d)continue
  v.normalize()
  const dot=v.dot(dir)
  if(dot<.54||wallRay(eye,v,d)<d-.1)continue
  let weight=dot-.125*d
  if(weight>score){best=a;score=weight}
 }
 return best
}
function beginPunch(){
 if(!unarmed||exchange||jump||carrying||clinch?.release||traversal||rolling||restingAt||collapse||useFX||swap>.09||basin?.paused||state!=='play')return
 let side=clinch?1:nextHand
 nextHand=-side
 exchange={t:0,span:clinch?.445:side===1?.48:.431,side,arc:rand(-.66,.66),impact:false}
 noise(736,.126,.162,.045,side*.27)
}
function beginClinch(){
 if(!unarmed||clinch||jump||carrying||traversal||rolling||restingAt||collapse||useFX||basin?.paused)return
 let a=closeOpponent(1.47)
 if(!a){toast('Move closer to a rival');return}
 clinch={a,age:0};a.vel.setScalar(0);a.cool=max(.45,a.cool)
 roomSound(a.root.position,'sit')
}
function stepExchange(dt){
 if(!unarmed||carrying||traversal||rolling||restingAt||collapse||useFX){cancelExchange();return}
 if(clinch){
  const a=clinch.a
  clinch.age+=dt
  if(!keys.has('Mouse2')||a.hp<=0||jump||dist(a,player)>1.64||clinch.age>3.3||closeOpponent(1.66)!==a)clinch=null
  else{a.vel.setScalar(0);a.flare=0;a.cool=max(a.cool,.25)}
 }
 clasp=mix(clasp,clinch?1:0,1-Math.exp(-dt*15))
 if(!exchange)return
 let e=exchange
 e.t+=dt/e.span
 if(e.t>.426&&!e.impact){
  e.impact=true
  let a=clinch?.a||closeOpponent(1.55)
  const dir=forward(),origin=camera.position
  const target=!clinch&&residentContact(new T.Ray(origin,dir),obstacle(origin,dir,a?min(dist(player,a),1.55):1.55),true)
  if(target)residentHit(target.r,28,player,target.point)
  else if(a){
   let p=a.chest.getWorldPosition(new V()).addScaledVector(upAxis,.13)
   damage(a,28,player,p)
   a.reaction=.32;a.flinch=e.side;a.cool=max(a.cool,.22)
   shake=.006*(prefs.motion||0)
   noise(293,.28,.146,.009,e.side*.15);tone(126,54,.13,.104);noise(1280,.1,.093)
   if(!a.hp)clinch=null
  }
 }
 if(e.t>=1){exchange=null;if(keys.has('Mouse0'))beginPunch()}
}
function brawlHands(dt,bob,breath){
 let show=unarmed&&!Mango.basket&&!carrying&&!restingAt&&!collapse&&!traversal&&!rolling&&!useFX&&pickupTime<=0
 const take=show&&exchange?capturedExchange.pose(exchange.side,exchange.t):null
 if(take&&player?.hp>0&&!stride.prone&&!stride.swim)brawlGesture(player,exchange.side,exchange.t,clasp,take)
 for(let {side,palm,arm} of fists){
  palm.visible=arm.visible=show
  if(!show)continue
  let t=exchange?.side===side?exchange.t:0
  const path=take?.limb(side)
  let strike=path?.extension??(smooth((t-.083)/.34)*(1-smooth((t-.467)/.492)))
  let hold=side===-1?clasp:0
  let arc=(exchange?.arc||0)*sin(PI*t)
  let draw=path?0:sin(PI*clamp(t/.21)),dip=sin(PI*swap/.34)
  let x=side*(.189+.019*draw-.157*strike)+bob+.07*arc
  let y=-.161+.012*side+.039*sin(now*1.77+side)*.18+.077*strike+.046*arc+.015*draw-.21*dip+breath
  let z=-.385-.28*strike+.042*draw+side*.019
  palm.position.set(x,y-.047*runWeight+.022*side*runWeight*sin(walk),z)
  if(path){
   const r=path.offsetHand
   const x0=side*.189+bob+.014*arc
   const y0=-.161+.012*side+.007*sin(now*1.77+side)-.21*dip+breath
   const z0=-.385+.019*side
   palm.position.set(x0+clamp(r.x,-.238,.238),y0+clamp(r.y,-.123,.187)+.009*arc-.047*runWeight,
    clamp(z0+r.z,-.738,-.257))
  }
  if(hold>.001){
   let local=new V(-.09,-.036,-.511)
   if(clinch){
    let p=clinch.a.chest.getWorldPosition(new V()).addScaledVector(upAxis,.143)
    camera.worldToLocal(p)
    let lens=Math.tan(handCam.fov*PI/360)/Math.tan(camera.fov*PI/360)
    local.x=clamp(p.x*lens*.53/max(.22,-p.z)-.081,-.27,.076)
    local.y=clamp(p.y*lens*.53/max(.22,-p.z),-.23,.055)
   }
   palm.position.lerp(local,hold)
  }
  // Keep each wrist in line with its forearm at rest, then rotate the
  // glove into the active animation instead of snapping to a second pose.
  let open=max(strike,hold),sway=(1-open)*(prefs.motion??1)
  palm.rotation.set(-.55-.77*strike-.62*hold+.12*arc+.021*sway*sin(now*1.53+side),
   side*(-.64+1.12*strike+.89*hold)+.076*sway*side*sin(walk),
   side*(.44+.22*strike+.32*hold)+arc*.34,'YXZ')
  let w=palm.children[0].morphTargetInfluences
  w[0]=.035+.026*sin(now*2+side)+.32*hold;w[1]=.1*hold;w[2]=.028*(1-strike)
  const elbow=new V(side*(.321+.062*draw),-.43-.048*strike,-.047)
  if(path){
   const e=path.offsetElbow
   elbow.add(e);elbow.y=Math.min(-.302,elbow.y);elbow.z=clamp(elbow.z,-.33,-.021)
   const follow=palm.position.clone().sub(elbow).normalize()
   const direction=new V(0,1,0).applyQuaternion(palm.quaternion)
   const adjust=new T.Quaternion().setFromUnitVectors(direction,follow)
   palm.quaternion.premultiply(new T.Quaternion().slerp(adjust,take.fade*(.24+.37*strike)))
   palm.rotateY(take.yaw*.27);palm.rotateZ(take.roll*.32)
  }
  tether(arm,palm.position,elbow)
 }
}
function brawlGesture(a,left,phase,grab,take=capturedExchange.pose(left,phase)){
 if(take){
  a.chest.rotateY(take.yaw*.59+take.pelvis*.19)
  a.chest.rotateX(take.pitch*.37)
  a.chest.rotateZ(take.roll*.41)
  a.root.updateMatrixWorld(true)
 }
 const local=b=>a.root.worldToLocal(b.getWorldPosition(new V()))
 let chest=local(a.chest)
 for(let [arm,fore,hand,s] of a.joints){
  const f=s===left?smooth(phase/.42)*(1-smooth((phase-.46)/.52)):0,g=s<0?grab:0
  let start=local(arm),end=new V(chest.x+s*(.175-.11*f),chest.y+.174-.06*g,chest.z-.27-.42*f-.26*g)
  let elbow=start.clone().lerp(end,.48).add(new V(s*.115,-.259+.19*f,.055))
  if(take){
   const path=take.limb(s)
   const measured=chest.clone().add(new V(s*.175,.174,-.27)).addScaledVector(path.offsetHand,1.14)
   measured.x+=s*.06*path.extension
   measured.z-=.061*path.extension
   end.lerp(measured,1-g)
   elbow=start.clone().lerp(end,.48).add(new V(s*.115,-.259+.19*path.extension,.055)).add(path.offsetElbow)
  }
  aimLimb(arm,fore,elbow.sub(start).applyQuaternion(a.root.quaternion))
  aimLimb(fore,hand,a.root.localToWorld(end).sub(fore.getWorldPosition(new V())))
 }
}
function heldReaction(a,w){
 if(!a?.chest||a.hp<=0)return
 a.chest.rotateX(.089*w);a.head.rotateZ(.119*w+.035*w*sin(now*7))
 if(a.prop)a.prop.visible=false
}
