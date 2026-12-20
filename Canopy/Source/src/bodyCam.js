// Fractional samples of the Blender timeline shown in source_assets/Stride.blend.
// FOV, wetness, camera clipping and input remain display-time controls.
function strideFrame(name,phase){
 const rows=strideArt[name],f=clamp(phase)*(rows.length-1),i=Math.floor(f)
 if(i===f)return rows[i]
 return rows[i].map((n,j)=>mix(n,rows[i+1][j],f-i))
}
const lensGait={round:-1,age:2,impact:0,prior:0,load:0,water:0,wetPhase:0}
function gaitCamera(dt,p,vel,k,contactWeight){
 const c=lensGait,s=stride
 if(c.round!==round){
  Object.assign(c,{round,age:2,prior:0,impact:0,load:0,water:0})
 }
 if(s.land>c.prior+.01){c.impact=clamp(s.land);c.age=0}
 c.prior=s.land
 c.age+=dt
 c.load=s.anticipate>0?s.anticipate:max(0,c.load-dt*11)
 c.water=clamp(c.water+(s.swim?dt*5:-dt*4))
 if(s.swim)c.wetPhase=s.stroke
 const idle=strideFrame('Idle',(now/3)%1),slide=strideFrame('Slide',s.slide?1-s.slide/paceConfig.slide:0)
 const bend=strideFrame('Lean',abs(s.lean)),turn=Math.sign(s.lean)
 const spring=strideFrame('Spring',c.load),land=strideFrame('Landing',c.age*60/26)
 const water=strideFrame('Stroke',c.wetPhase),wet=smooth(c.water)
 const breath=(prefs.headBob?1:0)*(1-zoom*.62)*(1-clamp(vel*.41))*(1-wet)
 const right=new V(cos(yaw),0,-sin(yaw)),ahead=new V(-sin(yaw),0,-cos(yaw))
 // Horizontal lean is gameplay displacement. Camera smoothing and
 // optional head movement never remove the ability to look around a corner.
 camera.position.addScaledVector(right,bend[0]*turn+k*(slide[0]+idle[0]*breath))
 camera.position.addScaledVector(ahead,k*(slide[2]+spring[2]+land[2]*c.impact))
 camera.position.y+=bend[1]+k*(slide[1]+spring[1]+land[1]*c.impact+idle[1]*breath+water[10]*wet)
 camera.rotation.x+=k*(slide[3]+spring[3]+land[3]*c.impact+idle[3]*breath)
 const bankControl=clamp(max(abs(s.lean),abs(slide[5])/.069813))
 camera.rotation.z=camera.rotation.z*(1-bankControl)+k*(bend[5]*turn+slide[5]+spring[5]+land[5]*c.impact+water[11]*wet)
 camera.fov=mix(prefs.fov??80,typeof Gunsmith!=='undefined'?Gunsmith.aimFov():39,zoom)-contactWeight*4+k*(s.rush*5+landing*2.2)
}
// Camera offsets are additive. Collision and actor coordinates remain in world space.
const stepCamera={anchor:new V(),floor:0,ready:false,round:-1}
function travelLean(amount){
 if(!traversal)return amount
 if(traversal.ladder)return 0
 let t=traversal.phase
 return amount*(1-.92*smooth(t/.26)*(1-smooth((t-.78)/.22)))
}
function bodyCamera(dt,p,vel,framing,pan,contactWeight){
 let k=prefs.motion??1,rest=stepCamera
 let rootFloor=p.y-jump
 if(!rest.ready||rest.round!==round||p.distanceToSquared(rest.anchor)>1||!dt||traversal){
  rest.ready=true;rest.round=round;rest.floor=rootFloor
 }else{
  // Follow stairs and door thresholds over several simulation steps rather
  // than interpolating the entire camera. Input and jumps remain immediate.
  rest.floor=mix(rest.floor,rootFloor,1-Math.exp(-dt*19))
  rest.floor=clamp(rest.floor,rootFloor-.32,rootFloor+.32)
 }
 rest.anchor.copy(p)
 let lean=0,t=traversal?.phase??0
 let reach=smooth(t/.31)*(1-smooth((t-.67)/.33))
 let bob=camera.position.y-p.y-1.645*stance
 camera.position.y=p.y+1.645*stance+bob*k+(traversal?0:rest.floor-rootFloor)
 let pitchFx=camera.rotation.x-framing,roll=camera.rotation.z
 if(traversal){
  // Keep the eye forward of the collar, even with the player's chin down.
  let heading=traversal.heading
  camera.position.addScaledVector(heading,.115*reach)
  lean=-.037*reach*sin(t*PI*1.4)
  pitchFx-=(traversal.move?.05:.424)*reach*(1-smooth((-framing-.51)/.69))
 }
 camera.rotation.set(framing+pitchFx*k,pan+(camera.rotation.y-pan)*k,(roll+lean)*k,'YXZ')
 gaitCamera(dt,p,vel,k,contactWeight)
 camera.fov-=k*1.42*reach
}
// Accessories can intersect the eye while tucking. Keep the feet and jacket
// visible and trim only the very nearest triangles on the local player.
function trimCollar(mat){
 mat.onBeforeCompile=shader=>{
  // The jacket rotates around the eye during a roll. Increase the local
  // collar cutout during the tuck without changing partner geometry.
  shader.uniforms.collarClip={get value(){
   let t=rolling?.phase??0
   return .031+.86*smooth(t/.17)*(1-smooth((t-.78)/.2))+.28*stride.prone+.145*lensGait.water
  }}
  shader.fragmentShader='uniform float collarClip;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
    '#include <clipping_planes_fragment>\nif(dot(vViewPosition,vViewPosition)<collarClip)discard;')
 }
 mat.customProgramCacheKey=()=> 'local-jacket-1.5'
}

// The camera has a physical near-plane envelope independent of the actor
// capsule. Test the swept sphere against the same registered trunks, rocks,
// furniture, moving shutters, door jambs and oriented walls as walking.
const lensContact={normal:new V(),delta:new V()}
function lensRadius(){
 let h=camera.near*Math.tan(camera.fov*PI/360)
 return max(.105,Math.sqrt(camera.near**2+h*h*(1+camera.aspect**2))+.019)
}
function cameraSweep(origin,desired){
 let radius=lensRadius(),eye=origin.clone(),dir=lensContact.delta.subVectors(desired,eye)
 let midX=origin.x+dir.x*.5,midZ=origin.z+dir.z*.5,range=.5*dir.length()+radius+.056
 let bottom=min(origin.y,desired.y)-radius-.047,top=max(origin.y,desired.y)+radius+.047
 let near=[]
 for(let o of wallsNear(midX,midZ,range)){
  if(o.high<bottom||o.low>top||abs(o.x-midX)>o.w+o.d+range||abs(o.z-midZ)>o.w+o.d+range)continue
  near.push(o)
 }
 for(let o of solids){
  if(abs(o.x-midX)>o.r+range||abs(o.z-midZ)>o.r+range||o.top<bottom||o.bottom>top)continue
  near.push(o)
 }
 let normal=lensContact.normal
 function clearance(){
  let closest=Infinity
  for(let o of near){
   let wall=o.w!==undefined,low=wall?o.low:o.bottom,high=wall?o.high:o.top
   let x=eye.x-o.x,z=eye.z-o.z,y=eye.y,dy=y-clamp(y,low,high)
   let dx,dz,depth,sideX,sideZ
   if(wall){
    let u=x*o.c-z*o.s,v=x*o.s+z*o.c
    let du=u-clamp(u,-o.w,o.w),dv=v-clamp(v,-o.d,o.d)
    dx=du*o.c+dv*o.s;dz=dv*o.c-du*o.s
    let edge=o.w-abs(u)<o.d-abs(v)
    depth=edge?o.w-abs(u):o.d-abs(v)
    sideX=edge?Math.sign(u||1)*o.c:Math.sign(v||1)*o.s
    sideZ=edge?-Math.sign(u||1)*o.s:Math.sign(v||1)*o.c
   }else{
    let r=hypot(x,z)
    sideX=r>1e-8?x/r:1;sideZ=r>1e-8?z/r:0;depth=o.r-r
    dx=max(0,-depth)*sideX;dz=max(0,-depth)*sideZ
   }
   let len=hypot(dx,dy,dz)
   if(len>1e-8){
    // A separating plane stays valid only while motion is outward.
    // Re-evaluate every face after sliding along a neighbouring object.
    if(len>=radius-1e-8&&dx*dir.x+dy*dir.y+dz*dir.z>=-1e-10)continue
    if(len<closest){closest=len;normal.set(dx/len,dy/len,dz/len)}
   }else{
    let d=min(depth,high-y,y-low)
    if(-d<closest){
     closest=-d
     if(d===depth)normal.set(sideX,0,sideZ)
     else normal.set(0,d===high-y?1:-1,0)
    }
   }
  }
  return closest-radius
 }
 // Conservative advancement uses the actual closest surface distance. At a
 // contact retain motion along the surface so falling beside a wall can finish.
 if(!near.length)eye.copy(desired)
 else for(let i=0;i<22;i++){
  let gap=clearance(),remain=dir.length()
  if(gap<.0008){
   if(gap<-1e-8)eye.addScaledVector(normal,.0001-gap)
   let dot=dir.dot(normal)
   if(dot<0)dir.addScaledVector(normal,-dot)
   if(remain<.00001&&gap>=0)break
   continue
  }
  if(gap>=remain){eye.add(dir);break}
  eye.addScaledVector(dir,gap/remain)
  dir.multiplyScalar(1-gap/remain)
 }
 // Choose the deck from the feet. A head beneath the bridge may itself
 // lie above the walking threshold used to select the upper deck.
 let feet=player.root.position.y
 let floor=stairY(eye.x,eye.z,feet)
 eye.y=max(eye.y,floor+radius+.018)
 if(bridgeZone(eye.x,eye.z,.04)&&feet<trenchRim(eye.z)-.39)
  eye.y=min(eye.y,trenchRim(eye.z)-.04-radius)
 return eye
}
function protectEye(p){
 const desired=camera.position
 let origin=new V(p.x,desired.y,p.z)
 desired.copy(cameraSweep(origin,desired))
}
