let traversal=null
// Use the same broad phase, thickness and world heights as walking.
function travelClear(x,y,z,height,landing,obstacles=solids){
 for(let o of wallsNear(x,z,.235)){
  if(o.high<=y+.042||o.low>=y+height||abs(x-o.x)>o.w+o.d+.235||abs(z-o.z)>o.w+o.d+.235)continue
  let [u,v]=localWall(o,x,z)
  if(abs(u)<o.w+.235&&abs(v)<o.d+.235)return false
 }
 for(let o of obstacles)if(o.top>y+.043&&o.bottom<y+height&&hypot(o.x-x,o.z-z)<o.r+.235)return false
 if(landing&&actors.some(a=>a!==player&&a.hp>0&&hypot(a.root.position.x-x,a.root.position.z-z)<.67))return false
 return true
}
function travelSample(v,t){
 if(v.move&&v.plan)return Mantle.sample(v,t)
 if(v.auto&&!v.move)return lowTravelSample(v,t)
 let rise=smooth((t-.05)/.257),lower=smooth((t-.716)/.284)
 let slide=smooth((t-.262)/.46)
 let y=mix(mix(v.start.y,v.top,rise),v.end.y,lower)
 let p=v.start.clone().lerp(v.end,slide)
 p.y=y+.035*sin(PI*slide)
 let tuck=smooth((t-.035)/.24)*(1-smooth((t-.719)/.281))
 let stance=mix(v.initialStance??1,.557,tuck)
 // During descent we are already beyond the opening. Recover the original
 // standing height once, instead of blending a second time across a threshold.
 if(t>.719)stance=mix(.557,1,lower)
 return {p,tuck,stance}
}
function planTraversal(start,x,z,top,label,anchor,low=null){
  let end=new V(x,stairY(x,z),z)
  if(abs(end.y-start.y)>1.8||top-start.y>(label==='Vault window'?1.56:1.9)||end.y>top+.08)return null
  let heading=end.clone().sub(start);heading.y=0
  let reach=heading.length()
  if(reach<.36)return null
  heading.normalize()
  let v={start,end,top,label,age:0,phase:0,initialStance:stance,heading,anchor,duration:.65,move:'window'}
  if(low)Object.assign(v,low,{auto:true,move:undefined,duration:(lowVaultSamples.length-1)/60})
  let near=solids.filter(o=>abs(start.x-o.x)<reach+o.r+.26&&abs(start.z-o.z)<reach+o.r+.26)
  let steps=max(27,Math.ceil(reach/.047))
  for(let i=0;i<=steps;i++){
   let pose=travelSample(v,i/steps),p=pose.p
   if(!travelClear(p.x,p.y,p.z,1.68*pose.stance,i>=steps-2,near))return null
   if(skinY(p.x,p.z)>p.y+.125)return null
  }
  return v
 }
function travelRoute(){
 if(carrying||meleeFX||useFX||cutting||traversal||collapse||basin?.paused||swap>.035)return null
 let start=player.root.position.clone(),fx=-sin(yaw),fz=-cos(yaw)
 // In the air, only something to grab.
 if(jump>0)return up<3.2?Mantle.find():null
 const plan=(...args)=>planTraversal(start,...args)
 for(let c of camps){
  if(c.kind!=='cabin'||abs(c.x-start.x)>5.2||abs(c.z-start.z)>4.4)continue
  for(let s of [-1,1]){
   for(let [x,z,nx,nz,h] of [[c.x+2.27*s,c.z+3,0,1,1.135],[c.x+3.806*s,c.z,s,0,1.17]]){
    let d=(start.x-x)*nx+(start.z-z)*nz,a=(start.x-x)*nz-(start.z-z)*nx
    if(abs(d)>1.23||abs(d)<.29||abs(a)>.43||Math.sign(d)*(fx*nx+fz*nz)>-.71)continue
    let anchor=new V(x+nz*a*.55,c.h+(nx?1.136:1.084),z-nx*a*.55)
    for(let clearance of (nx?[.66,.54,.87]:[.605,.47,.427,.755])){
     let route=plan(x-nx*Math.sign(d)*clearance+nz*a*.45,z-nz*Math.sign(d)*clearance-nx*a*.45,c.h+h,'Vault window',anchor)
     if(route)return route
    }
   }
  }
 }
 const climb=Mantle.find();if(climb)return climb
 let x=start.x+fx*1.33,z=start.z+fz*1.33,h=stairY(x,z)-start.y
 if(h>=.5&&h<=1.8)return plan(x,z,start.y+h+.12,'Climb ledge',new V(x-fx*.28,start.y+h,z-fz*.28))
 return null
}
function tryTravel(path=travelRoute()){
 if(!path)return false
 if(reload){reload=0;clack()}
 path.floor=Mantle.floor;traversal=path;shoot=aim=false;inspection=0;up=0;player.vel.set(0,0,0)
 noise(365,.098,.22)
 return true
}
function advanceTravel(dt){
 if(traversal.ladder){Ladders.advance(dt);return}
 let v=traversal
 // Pulling back in the first part lets go and drops to where it started.
 if(v.plan&&!v.back&&v.phase<.4&&keys.has('KeyS'))v.back=true
 v.age=v.back?max(0,v.age-dt*1.5):v.age+dt
 let t=v.phase=clamp(v.age/v.duration),pose=travelSample(v,t),p=pose.p
 player.root.position.copy(p)
 player.vel.set(0,0,0)
 stance=pose.stance;jump=max(.001,p.y-stairY(p.x,p.z,p.y));up=0
 landing=.38*smooth((t-.927)/.073)
 if(t>=.243&&!v.planted){
  v.planted=true;noise(v.label==='Vault window'?345:630,.132,.139,0,-.2)
  noise(1680,.042,.16,.034,.21)
 }
 if(t>=.659&&!v.released){v.released=true;noise(982,.074,.19)}
 if(v.back&&!v.age){stepCamera.ready=false;traversal=null;jump=0;stance=v.initialStance;Mantle.floor=v.floor??null;stepSound(p);return}
 if(t===1){
  // The stair smoothing must not ease in from the ground we climbed off.
  stepCamera.ready=false
  traversal=null;jump=0;stance=v.last??1;step=1.43;Mantle.floor=v.onto&&v.end.y>stairY(v.end.x,v.end.z,v.end.y)+.02?v.end.y:null
  if(v.plan&&!v.onto&&v.end.y-v.ground>.05){jump=v.end.y-v.ground;up=-1.6;Mantle.drop(v.ground)}
  if(v.plan&&!v.auto&&keys.has('KeyW'))player.vel.copy(v.heading).multiplyScalar(min(5.5,max(v.speed,2.4))*.85)
  if(v.auto&&keys.has("KeyW"))player.vel.copy(v.heading).multiplyScalar(v.speed*.72)
  stepSound(p)
 }
}

// BEGIN LowVault.blend
const lowVaultSamples=[[-0.0,0.0,0.0],[0.002466,0.001407,0.026065],[0.008709,0.011259,0.094352],[0.017,0.038,0.19],[0.025872,0.092044,0.299908],[0.034919,0.176756,0.418009],[0.044,0.29,0.54],[0.052899,0.427437,0.660602],[0.061097,0.575896,0.770648],[0.068,0.72,0.86],[0.073532,0.845393,0.921389],[0.079693,0.941807,0.959028],[0.089,1.0,0.98],[0.10361,1.027319,0.991563],[0.124242,1.04085,0.9975],[0.151253,1.045956,0.999688],[0.185,1.048,1.0],[0.225596,1.051301,0.999641],[0.272172,1.056007,0.998517],[0.323614,1.061225,0.996559],[0.378809,1.066059,0.9937],[0.436642,1.069616,0.98987],[0.496,1.071,0.985],[0.555779,1.069016,0.978833],[0.614919,1.064088,0.970354],[0.672369,1.057752,0.958358],[0.727079,1.051544,0.941642],[0.778,1.047,0.919],[0.824053,1.044466,0.889337],[0.864049,1.039525,0.851987],[0.89677,1.026572,0.806394],[0.921,1.0,0.752],[0.936315,0.946871,0.68901],[0.945466,0.86302,0.620672],[0.952,0.756,0.551],[0.958777,0.633688,0.483547],[0.965914,0.505254,0.420046],[0.972844,0.380194,0.361772],[0.979,0.268,0.31],[0.983993,0.176369,0.264286],[0.988156,0.105802,0.217301],[0.992,0.055,0.16],[0.995788,0.022362,0.089418],[0.998783,0.00507,0.026931],[1.0,0.0,0.0]]
// END LowVault.blend

// Terrain and registered obstacles share the physical player footprint.
// Never classify an active campfire or the tall lobes of a tree as a step.
const bootStep=.405
function trailSupport(o){
 if(o.treeID||o.grove||o.formation&&o.r>1.05)return false
 if(!o.placed&&o.r===.46)for(let f of fieldObjects.values())if(f.ring===o)return false
 return true
}
function onStep(x,z,base,y,near){
 let height=base
 for(let o of near){
  if(o.top<=height||o.bottom>base+.16||o.top>y+bootStep||!trailSupport(o))continue
  if((x-o.x)**2+(z-o.z)**2<(o.r+.14)**2)height=o.top
 }
 // Bunkers, stairs and trench linings already supply their own floor
 // through stairY. Their railings and ledges retain their authored blocking.
 return height
}
function gradeMotion(p,x,z,dt){
 // Use the same interpolated ground as the feet. Intent across a steep
 // contour survives, but climbing into it becomes a downhill slide.
 if(jump>0||dt<=0||onTrail(p.x,p.z)||deckHeight(p.x,p.z,p.y)!==undefined)return [x,z]
 let h=.216,gx=(skinY(p.x+h,p.z)-skinY(p.x-h,p.z))/(2*h),gz=(skinY(p.x,p.z+h)-skinY(p.x,p.z-h))/(2*h)
 let slope=hypot(gx,gz)
 if(slope<=1.04)return [x,z]
 gx/=slope;gz/=slope
 let rise=max(0,(x-p.x)*gx+(z-p.z)*gz)
 let slip=min(.124,dt*min(2.88,(slope-1.04)*2.36))
 let sink=rise*smooth((slope-1.04)/.19)+slip
 return [x-gx*sink,z-gz*sink]
}
function lowTravelSample(v,t){
 const f=clamp(t)*(lowVaultSamples.length-1),i=Math.floor(f)
 let a=lowVaultSamples[i],b=lowVaultSamples[min(i+1,lowVaultSamples.length-1)]
 let u=mix(a[0],b[0],f-i),rise=mix(a[1],b[1],f-i),tuck=mix(a[2],b[2],f-i)
 // When starting already pressed against the obstacle, hold horizontal
 // travel until the soles have cleared the near edge.
 u=clamp((u-v.hold)/(1-v.hold))
 let p=v.start.clone().lerp(v.end,u)
 p.y=mix(p.y,v.top,rise)
 return {p,tuck,stance:mix(v.initialStance,.69,tuck)}
}
function lowTravelPath(near){
 let start=player.root.position.clone()
 let heading=player.vel.clone();heading.y=0;heading.normalize()
 if(-sin(yaw)*heading.x-cos(yaw)*heading.z<.74)return null
 let best=null,edge=Infinity
 for(let o of near){
  let h=o.top-start.y
  if(h<=bootStep||h>.785||o.bottom>start.y+.15||o.r>1.02||!trailSupport(o))continue
  let dx=o.x-start.x,dz=o.z-start.z
  let along=dx*heading.x+dz*heading.z,side=abs(dx*heading.z-dz*heading.x)
  if(along<=0||side>o.r+.026)continue
  let depth=sqrt(max(0,o.r*o.r-side*side))
  let front=along-depth
  if(front<edge&&front<=.505){best={o,along,depth};edge=front}
 }
 if(!best)return null
 let {o,along,depth}=best
 let contact=start.clone().addScaledVector(heading,edge+.075)
 contact.y=o.top
 let initial=max(1.08,along+depth+.51)
 for(let extra of [0,.26,.51]){
  let d=initial+extra
  if(d>2.71)break
  let point=start.clone().addScaledVector(heading,d)
  let info={hold:clamp(.108-(edge-.241)/d,0,.13),speed:player.vel.length()}
  let path=planTraversal(start,point.x,point.z,o.top+.088,'Low vault',contact,info)
  if(path&&abs(path.end.y-start.y)<.57)return path
 }
 return null
}
function autoTravel(near){
 if(stride.low||stride.slide||stride.swim||state!=='play'||!keys.has('KeyW')||player.vel.lengthSq()<2.25||crouching()||jump||aim||shoot||restingAt||traversal||rolling||carrying||collapse||meleeFX||reload||pickupTime>0||cutting||useFX||clinch||exchange||placement||bearGrip||heldToken||basin?.paused||swap>.04)return false
 if(prefs.autoMantle===0)return false
 const route=lowTravelPath(near)||Mantle.auto()
 if(!route)return false
 route.auto=true
 return tryTravel(route)
}
