// Staging only. The shared field skeleton, mocap, skin and IK own every pose.
const PrisonCast=(()=>{
 const men=[],line=[0,-.75,.75,-1.49,1.49],standing=[false,true,false,false,true,false,false,true,false,false]
 const rise=[0,0,11.54,12.7,0,11,12,0,13.2,13.94]
 const first=i=>[line[i%5],i<5?-4.64:-5.61]
 const queue=Array.from({length:10},(_,i)=>{
  const side=i%2?1:-1
  const row=i<6?-1.26:-2.15
  const x=side*[2.65,2.65,1.69,1.69,.83,.83,2.27,2.27,1.32,1.32][i]
  const p=first(i),pts=[p]
  // Short turns take place inside the cage and beyond the open door leaves.
  if(i>=5)pts.push([p[0]*.88,-4.94])
  pts.push([p[0]*.44,-4.37],[0,-4.04],[0,-3.48],[0,-2.55],[side*.18,-2.27],[side*.56,-2.13],[x,row])
  const path=[{t:0,x:p[0],z:p[1]}]
  for(const [x,z] of pts.slice(1)){
   const prev=path.at(-1)
   path.push({t:prev.t+Math.hypot(x-prev.x,z-prev.z)/1.32,x,z})
  }
  const shift=1.28+i*1.19-path.find(v=>v.z===-3.48).t
  for(const v of path)v.t+=shift
  return path
 })
 function sample(i,t){
  const path=queue[i]
  let j=1
  while(j<path.length-1&&path[j].t<t)j++
  const a=path[j-1],b=path[j],k=clamp((t-a.t)/(b.t-a.t))
  return {x:-17+mix(a.x,b.x,k),z:mix(a.z,b.z,k)}
 }
 function position(a,x,z){
  a.root.position.set(x,z< -3?2.04:stairY(x,z),z)
 }
 function pose(a,dt,speed,seat,time,i){
  a.prop.visible=false
  animateActor(a,dt,speed)
  StoryCast.relax(a,dt)
  if(seat>.0001){
   restPose(a,seat,0)
   // Resting on the floor rather than a stool. Fold the knees over the
   // grounded ankles, leaving space between each row for the front man's back.
   const hip=a.hips.getWorldPosition(new V())
   hip.y-=.389*seat*a.root.scale.y
   a.hips.position.copy(a.hips.parent.worldToLocal(hip))
   for(const [j,leg] of a.legs.entries()){
    const side=j?1:-1
    const from=leg.thigh.getWorldPosition(new V()),knee=leg.shin.getWorldPosition(new V()),ankle=leg.foot.getWorldPosition(new V())
    const goal=ankle.clone();goal.y+=.389*seat*a.root.scale.y
    const pole=new V(side*.2,1,-.4).applyQuaternion(a.root.quaternion)
    solveBodyChain(a,leg,j,from,knee,ankle,goal,pole,leg.foot.getWorldQuaternion(new T.Quaternion()))
   }
   a.chest.rotateX(-.16*seat)
   a.harness.position.copy(a.root.worldToLocal(a.chest.getWorldPosition(new V())))
   followPads(a)
  }
  a.head.rotateY(.09*sin(time*.95+i*1.6)+.038*line[i%5])
  a.head.rotateX(-.07*seat+.026*sin(time*1.7+i))
  a.shadow.position.y=a.root.position.y+.055
  StoryCast.face(a,dt)
 }
 function frame(t,dt){
  for(const [i,a] of men.entries()){
   const [x,z]=first(i)
   position(a,x-17,z)
   a.root.rotation.y=PI+.26*x
   a.vel.setScalar(0)
   const seat=standing[i]?0:1-smooth((t-rise[i])/(i?1.68:2))
   pose(a,dt,0,seat,t,i)
  }
 }
 function release(t,dt){
  for(const [i,a] of men.entries()){
   const p=sample(i,t),pre=sample(i,t-.12),next=sample(i,t+.12)
   position(a,p.x,p.z)
   a.vel.set((next.x-pre.x)/.24,0,(next.z-pre.z)/.24)
   const speed=a.vel.length(),path=queue[i]
   const base=PI+.26*first(i)[0],target=PI+(i===0?1.18:clamp((p.x+17)*.31,-.85,.85))
   const turn=smooth((t-path[0].t+.39)/.5),settle=smooth((t-path.at(-1).t+.18)/.7)
   const facing=clamp(t,path[0].t,path.at(-1).t)
   const u=sample(i,facing-.26),v=sample(i,facing+.47)
   const travel=PI+Math.atan2(v.x-u.x,v.z-u.z)
   const yaw=mix(base,travel,turn)
   a.root.rotation.y=yaw+Math.atan2(sin(target-yaw),cos(target-yaw))*settle
   pose(a,dt,speed,0,t+17,i)
  }
 }
 function place(){
  if(!men.length)for(let i=0;i<10;i++)men.push(StoryCast.actor(i?'prisoner':'hayes',i))
  men.forEach((a,i)=>{
   const [x,z]=first(i)
   StoryCast.deploy(a,{x:-17+x,z},PI)
   a.strideSpeed=0
   for(const leg of a.legs)leg.lock=null
  })
  frame(0,.016)
 }
 function finish(){
  if(!men.length||!men[0].root.visible)place()
  for(const a of men){a.strideSpeed=0;for(const leg of a.legs)leg.lock=null}
  release(15,.12)
 }
 function hide(){
  for(const a of men){a.root.visible=a.shadow.visible=false;a.vel.setScalar(0)}
 }
 return {place,frame,release,finish,hide,men:()=>men,sample}
})()
