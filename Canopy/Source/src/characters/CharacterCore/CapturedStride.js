// Retargeted CMU walk and run. Match to the leg mixer's normalized time, so
// acceleration, changes of direction and short crossfades don't reset foot phase.
const CapturedStride=(()=>{
 const cycles=[]
 function cycle(take,base,n){
  if(!take?.frames)return null
  const start=take.cycleStart??base, count=Math.min(take.cycleFrames??n,take.frames.length-start)
  const v=take.frames.slice(start,start+count)
  const mean=new Float32Array(7)
  // Subtract the small end-to-end bias of the source cycle. Preserve the
  // original slopes near the seam with a smooth correction.
  const curve=v.map((r,k)=>r.slice(12,19).map((x,j)=>{
   const u=k/(count-1),value=x-(v[count-1][12+j]-v[0][12+j])*u*u*(3-2*u)
   mean[j]+=value/count;return value
  }))
  for(const row of curve)for(let j=0;j<7;j++)row[j]-=mean[j]
  return curve
 }
 const data=DATA.captured?.clips
 cycles.push(cycle(data?.walk,16,67),cycle(data?.run,10,45))
 function layer(a,gait,run,speed,strafe,air,low){
  if(!gait||!cycles[0]||!cycles[1])return
  const h=a.motionSample??=new Float32Array(7)
  const gain=Math.min(1,speed/1.3)*(1-air)*(1-low*.69)*(1-.53*strafe)
  const move=gait.time/gait.getClip().duration
  h.fill(0)
  if(gain<.002)return
  for(let l=0;l<2;l++){
   const rows=cycles[l],f=((move+1)%1)*(rows.length-1),i=Math.floor(f),u=f-i
   for(let j=0;j<7;j++)h[j]+=gain*(l?run:1-run)*mix(rows[i][j],rows[i+1][j],u)
  }
  // The base walk already contains a pelvis turn. Distribute only the residual
  // through the three links above the planted legs, before solving the wrists.
  a.hips.rotateY(h[0]*.16)
  a.spine.rotateY(-h[0]*.14+h[1]*.28)
  a.chest.rotateY(h[1]*.34)
  a.chest.rotateX(h[2]*.21)
  a.spine.rotateZ(h[3]*.36)
  a.neck.rotateZ(-h[3]*.22)
 }
 function eye(a,view,level,yaw){
  const h=a.motionSample
  if(!h||level<.001)return
  const x=h[4]*level*.64,z=h[6]*level*.29
  view.position.x+=cos(yaw)*x+sin(yaw)*z
  view.position.y+=h[5]*level*.85
  view.position.z+=cos(yaw)*z-sin(yaw)*x
  view.rotation.z+=h[3]*.24*level
  view.rotation.x+=h[2]*.062*level
 }
 return {layer,eye,enabled:!!(cycles[0]&&cycles[1])}
})()
