// The host serializes outcomes, not path searches. door.scene.age is a shared
// clock so the partner sees the same take while retaining their own camera.
function writeRefuge(){
 const q=n=>Math.round(n*1000)/1000
 return {
  people:villagers.map(r=>{
   const p=r.root.position
   return [q(p.x),q(p.y),q(p.z),q(r.root.rotation.y),civilStates.indexOf(r.mode),r.hp,q(r.pace),q(r.wave),q(r.panic),q(r.injured),q(r.fallen)]
  }),
  doors:homeDoors.map(d=>[doorStates.indexOf(d.phase),q(d.closed),d.scene?.owner||0,d.scene?.method||0,q(d.scene?.age||0)])
 }
}
function readRefuge(data){
 const valid=(rows,n,len)=>Array.isArray(rows)&&rows.length===n&&rows.every(row=>
  Array.isArray(row)&&row.length===len&&row.every(v=>Number.isFinite(v)&&abs(v)<10000))
 if(!valid(data?.people,villagers.length,11)||!valid(data?.doors,homeDoors.length,5))return
 if(!data.people.every(([x,y,z,angle,m,h,p,w,t,i,f],id)=>{
  const town=villagers[id].town
  return abs(x-town.x)<36&&abs(z-town.z)<36&&abs(y-villagers[id].home.c.h)<24&&civilStates[m]&&h>=0&&h<=100&&p>=0&&p<=5&&[w,t,i,f].every(k=>k>=0&&k<=1)
 }))return
 if(!data.doors.every(([s,v,o,m,t])=>doorStates[s]&&v>=0&&v<=1&&[0,1,2].includes(o)&&!!o===(doorStates[s]==='breaching')&&breachMethods[m]&&t>=0&&t<=breachSpans[m]))return
 data.people.forEach((row,id)=>{
  let r=villagers[id]
  const [x,y,z,angle,m,h,p,w,t,i,f]=row
  if(!r.remote||r.root.position.distanceToSquared(new V(x,y,z))>16){
   r.root.position.set(x,y,z);r.root.rotation.y=angle
  }
  if(r.remote&&h<r.hp){
   const loss=r.hp-h
   CharacterCore.impact(r,loss===28?'leg':'torso',loss)
  }
  const fell=r.remote&&!h&&r.hp>0&&f<.6
  Object.assign(r,{remote:row,mode:civilStates[m],hp:h,pace:p,wave:w,panic:t,injured:i,fallen:f})
  if(fell)residentDown(r,nearestSurvivor(r))
 })
 data.doors.forEach(([s,v,o,m,t],id)=>{
  let d=homeDoors[id],phase=doorStates[s]
  if(phase!==d.phase){
   if(phase==='locking'||phase==='locked')roomSound(d.point,phase==='locking'?'slide':'stop')
   renderer.shadowMap.needsUpdate=true
  }
  d.phase=phase;d.broken=phase==='broken'
  d.scene=o?{owner:o,method:m,age:max(t,d.scene?.age||0)}:null
  if(!o&&d.closed!==v)setHomePanels(d,v)
 })
}
function handleRefugeMessage(m,b){
 if(m.t==='busyDoor'){
  if(b.guest&&breachPending?.d.id===m.i)breachPending=null
  return true
 }
 if(m.t!=='breach'&&m.t!=='civil')return false
 if(!b.host||!Number.isInteger(m.i)||!basinPeer.hp||b.ended||b.paused||state!=='play')return true
 if(m.t==='breach'){
  if(!startBreach(homeDoors[m.i],m.method,2))sendBasin({t:'busyDoor',i:m.i})
  return true
 }
 const r=villagers[m.i]
 if(!r?.hp||![28,36,41,105,110].includes(m.n)||m.w!==undefined&&!validGun(m.w)||!validPellets(m.c))return true
 const anchor=m.anchor&&decodeAnchor(r,m.anchor)
 if(m.anchor&&!anchor)return true
 const origin=basinPeer.root.position.clone().add(new V(0,1.48,0))
 const dir=r.root.position.clone().add(new V(0,r.size*1.23,0)).sub(origin),distance=dir.length()
 if(distance<=(m.n===110||!basinPeer.armedShown?2.5:gunReach[m.w||0]*gunFarOf(m.u)+1)&&obstacle(origin,dir.normalize(),distance)>=distance-.27){
  const point=anchor?skinPoint(anchor):(m.n===105?r.head:r.chest).getWorldPosition(new V())
  r.closeContact=m.n===110
  residentHit(r,anchor?(anchor.part===3?105:abs(anchor.part)===1?28:41):m.n,basinPeer,point,anchor?{part:anchor.part,anchor:m.anchor,gun:m.w,count:m.c,u:gunUpCode(m.u)}:null)
 }
 return true
}
