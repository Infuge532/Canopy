// The glove draws a worn field prop from the suit. Every channel is
// sampled from the same timer, so an interrupted animation needs no cleanup.
let packRig
function preparePackHands(support){
 const palm=freeHand.clone(),arm=group(overlay),watch=support.children.at(-1).clone()
 watch.scale.setScalar(.81)
 overlay.add(watch)
 overlay.add(palm)
 addFittedSleeve(arm)
 palm.scale.setScalar(.84)
 function fieldProp(tint){
  const g=group(overlay)
  const finish=graphite.clone()
  finish.color.set(0x40423e)
  finish.metalness=.48;finish.roughness=.61
  const strap=std(tint,{map:fabric,bumpMap:wear,bumpScale:.00046,roughness:.89})
  const rubbed=std(0x62625b,{map:wear,roughness:.51,metalness:.34})
  box(g,finish,0,0,0,.084,.123,.06,.008)
  for(let s of [-1,1]){
   box(g,rubber,0,s*.055,0,.085,.004,.061,.001)
   box(g,rubbed,0,s*.058,0,.084,.005,.06,.002)
  }
  const band=group(g,0,-.017,0);band.rotation.z=-.086
  box(band,strap,0,0,0,.088,.027,.064,.004)
  box(band,strap,.018,.001,.032,.04,.024,.002,.001).rotation.z=.04
  for(let i=0;i<8;i++)box(band,thread,.001+i*.003,-.011,.033,.00072,.0027+.0021*sin(i*1.7),.0008).rotation.z=i*.11
  for(let i=0;i<6;i++){
   let x=(i-2.5)*.009
   box(g,rubbed,x,.039+.008*sin(i*3),.0301,.00037,.003+.002*cos(i*2.31),.0002).rotation.z=-.57+i*.19
  }
  g.visible=false
  return g
 }
 palm.visible=arm.visible=watch.visible=false
 packRig={palm,arm,watch,support,spent:fieldProp(0x726855),fresh:fieldProp(0x7a7965),last:0}
}
function reloadHands(dt){
 if(!packRig)return
 let {palm,arm,watch,support,spent,fresh}=packRig
 palm.visible=arm.visible=watch.visible=spent.visible=fresh.visible=false
 support.visible=true
 // 2.25: the AR-07 reloads with its own magazine (ReloadWorks).
 if(typeof ReloadWorks!=='undefined'){
  const on=reload&&rig.visible&&!compactActive&&!carrying&&!collapse&&!useFX&&!rolling&&!traversal&&!restingAt
  if(on){support.visible=false;palm.visible=arm.visible=true}
  if(rig.visible&&!compactActive)ReloadWorks.rifle(dt,on?{palm,arm,support}:{support})
  return
 }
 if(!reload||!rig.visible||compactActive||carrying||collapse||useFX||rolling||traversal||restingAt){
  if(!reload)packRig.last=0
  return
 }
 const t=1-clamp(reload/1.56),r=sin(PI*t)
 const reach=smooth(t/.202),down=smooth((t-.235)/.211),up=smooth((t-.483)/.204)
 const press=smooth((t-.659)/.144),back=smooth((t-.803)/.189)
 let settle=sin(PI*press)
 rig.position.add(new V(-.043*r,.164*r+.019*settle,-.04*r))
 rig.rotation.y-=.094*r
 rig.rotation.z+=.096*settle
 let wrist=rig.localToWorld(new V(-.112,-.107,-.185))
 let center=new V(-.079,-.073,-.469),suit=new V(-.244,-.377,-.331)
 let anchor=center.clone().lerp(suit,down)
 anchor.x-=sin(PI*down)*.042
 anchor.lerp(new V(-.103,-.081,-.445),up)
 anchor.y+=.037*sin(PI*up)
 anchor.lerp(new V(.045,-.154,-.516),press)
 let palmPoint=anchor.clone().add(new V(-.058,-.042,.044))
 palm.position.copy(wrist).lerp(palmPoint,reach*(1-back))
 palm.position.y+=.052*sin(PI*back)
 palm.rotation.set(-1.16+.37*reach-.26*press,-.47+.18*down-.32*press,-.225-.46*sin(down*PI)+.22*up,'YXZ')
 let weights=palm.children[0].morphTargetInfluences
 let open=smooth((t-.197)/.11)*(1-smooth((t-.398)/.142))+.81*sin(PI*back)
 weights[0]=.16+.51*open;weights[1]=.26*(1-open);weights[2]=.033+.1*open
 let elbow=new V(-.397-.061*down,-.432,-.08)
 tether(arm,palm.position,elbow)
 support.visible=t<.018||t>.987
 palm.visible=arm.visible=watch.visible=!support.visible
 // Carry the wrist display along the sleeve, preserving its perpendicular
 // offset even as the elbow and palm change direction independently.
 const line=palm.position.clone().sub(elbow).normalize()
 let across=new V(.13,.8,.9-.37*down+.35*up)
 across.addScaledVector(line,-across.dot(line)).normalize()
 let right=line.clone().cross(across).normalize()
 watch.position.copy(palm.position).addScaledVector(line,-.082).addScaledVector(across,.048)
 watch.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,across,line.negate()))

 if(t<.21&&palm.visible){
  spent.visible=true
  spent.position.copy(palm.position).add(new V(.058,.042,-.044))
  spent.rotation.set(.13,.21,-.08)
 }
 if(t>.438&&t<.829){
  fresh.visible=true
  fresh.position.copy(anchor)
  fresh.rotation.set(.06-.278*press,.35+.31*press,.29-.38*up+.61*press)
  fresh.position.z-=.083*smooth((t-.78)/.049)
 }
 if(packRig.last<t&&dt>0){
  if(packRig.last<.21&&t>=.21&&t<.36){noise(585,.07,.132);tossProp(center)}
  if(packRig.last<.546&&t>=.546)noise(1250,.041,.139)
  if(packRig.last<.798&&t>=.798)noise(337,.061,.125)
 }
 packRig.last=t
}

// A short-lived cosmetic object travels in world space after the hand opens.
// The pool reuses the same materials as the suit and never creates pickups.
const discardedProps=[]
function clearTossedProps(){
 if(typeof ReloadWorks!=='undefined')ReloadWorks.reset()
 for(let d of discardedProps){d.g.visible=false;d.age=0}
 if(packRig)packRig.last=0
}
function tossProp(point){
 let d=discardedProps.find(o=>!o.g.visible)
 if(!d&&discardedProps.length<4){
  d={g:packRig.spent.clone(),velocity:new V(),spin:new V()}
  scene.add(d.g);discardedProps.push(d)
 }
 d??=discardedProps.reduce((a,b)=>a.age>b.age?a:b)
 let {g,velocity,spin}=d
 g.visible=true;d.age=d.hits=0;d.asleep=false
 // Match the overlay projection at the instant the prop leaves the hand.
 let lens=Math.tan(camera.fov*PI/360)/Math.tan(handCam.fov*PI/360)
 let delta=point.clone();delta.z/=lens
 delta.applyQuaternion(camera.quaternion)
 let span=max(.01,wallRay(camera.position,delta.clone().normalize(),delta.length()+.071)-.071)
 delta.clampLength(0,span)
 g.position.copy(camera.position).add(delta)
 g.quaternion.copy(camera.quaternion).multiply(packRig.spent.quaternion)
 g.scale.setScalar(1)
 velocity.set(-1.61,.956,-3.84).applyAxisAngle(upAxis,yaw).addScaledVector(player.vel,.36)
 velocity.y+=.82*sin(pitch)
 spin.set(-9.87,5.93,7.71)
}
function stepTossedProps(dt){
 if(state!=='play'||basin?.paused)return
 if(typeof ReloadWorks!=='undefined')ReloadWorks.world(dt)
 for(let d of discardedProps){
  let {g,velocity:v,spin}=d
  if(!g.visible)continue
  d.age+=dt
  if(d.age>=4.2){g.visible=false;continue}
  g.scale.setScalar(1-smooth((d.age-3.68)/.52))
  if(d.asleep)continue
  let p=g.position
  for(let remain=min(dt,.1);remain>0;remain-=1/120){
   let h=min(remain,1/120)
   v.y-=10.4*h
   let advance=v.length()*h,dir=v.clone().normalize()
   if(wallRay(p,dir,advance+.039)<advance+.035){v.x*=-.31;v.z*=-.31;spin.multiplyScalar(.76)}
   p.addScaledVector(v,h)
   g.rotateX(h*spin.x);g.rotateY(h*spin.y);g.rotateZ(h*spin.z)
   let floor=max(0,solidY(p.x,p.z))
   if(p.y>floor+.053)continue
   let wet=floor<.024
   p.y=floor+.053;d.hits++
   if(d.hits===1){
    if(wet)splash(p.x,p.z,.32)
    else noise(deckHeight(p.x,p.z)!==undefined?1385:680,.076,.082)
   }
   v.y=abs(v.y)*.348;v.x*=.56;v.z*=.56;spin.multiplyScalar(.55)
   if(wet||v.y<.39||d.hits>=3){
    let normal=new V(solidY(p.x-.08,p.z)-solidY(p.x+.08,p.z),.16,
      solidY(p.x,p.z-.08)-solidY(p.x,p.z+.08)).normalize()
    g.rotation.set(-PI/2,0,g.rotation.z,'XYZ')
    g.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(upAxis,normal))
    d.asleep=true;p.y=floor+.034
    break
   }
  }
 }
}
