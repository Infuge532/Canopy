// Drop-in clearance: after the skydive intro, the valley holds one rival in
// every building and the rest of the squad scattered outdoors. The player lands
// out of their sight and has to clear them all. Survival waves wait until the
// drop zone is clear; a duo guest reads the same squad through replication.
const Dropzone=(()=>{
 const SAFE=30          // no rival within this many metres of the landing spot
 const CENTER={x:0,z:8} // middle of the camp valley
 const HEAR=45          // how far a gunshot carries to the drop squad
 let armed=false,done=false,total=0,seen=0,shownLeft=-1,box=null,banner=null,bannerTime=0

 function ui(){
  if(box)return
  const css=document.createElement('style')
  css.textContent='#dropLeft{position:absolute;left:3vw;top:calc(4vh + 58px);font-size:13px;letter-spacing:.14em;text-transform:uppercase;border-left:2px solid var(--hot)}'+
   '#dropLeft b{font-size:19px;margin-left:8px;color:#ffb38a}'+
   '#dropClear{position:absolute;left:50%;top:30vh;transform:translateX(-50%);text-align:center;pointer-events:none;opacity:0;transition:opacity .45s}'+
   '#dropClear b{display:block;font-size:46px;letter-spacing:.2em;color:#f6f1dc;text-shadow:0 2px 12px #000c}'+
   '#dropClear span{display:block;margin-top:6px;font-size:14px;letter-spacing:.16em;color:#ffc9a4;text-shadow:0 1px 6px #000c}'
  document.head.appendChild(css)
  box=document.createElement('div');box.id='dropLeft';box.className='tag';box.hidden=true
  box.innerHTML='Enemies left<b>0</b>'
  banner=document.createElement('div');banner.id='dropClear';banner.hidden=true
  banner.innerHTML='<b>AREA CLEARED</b><span></span>'
  const hud=$('hud');hud.appendChild(box);hud.appendChild(banner)
 }
 // Where the player comes down: the chosen start if no building is near it,
 // otherwise the nearest dry, open ground out of sight of every building.
 // No randomness, so both duo players work out the same spot.
 let landCache=null
 function landing(){
  const e=entries[entrance]||entries[0]
  if(landCache?.e===e)return landCache.p
  const far=(x,z)=>camps.every(c=>hypot(c.x-x,c.z-z)>=SAFE+4)
  const dry=(x,z)=>bank(x,z)>=3&&!reserved(x,z,2)&&!inVillage(x,z,6)&&!solids.some(o=>hypot(x-o.x,z-o.z)<o.r+3)
  const flat=(x,z)=>abs(ground(x+2,z)-ground(x-2,z))<1.1&&abs(ground(x,z+2)-ground(x,z-2))<1.1
  // The canopy can land a few metres off target, so the ring around it must be dry too.
  const ok=(x,z)=>far(x,z)&&dry(x,z)&&flat(x,z)&&[0,1,2,3,4,5,6,7].every(k=>bank(x+7*cos(k*PI/4),z+7*sin(k*PI/4))>=1.5)
  let best=null,score=1e9
  if(ok(e[1],e[2]))best={x:e[1],z:e[2]}
  else for(let x=-80;x<=80;x+=2)for(let z=-70;z<=80;z+=2){
   const d=hypot(x-e[1],z-e[2])
   if(d<score&&ok(x,z)){best={x,z};score=d}
  }
  best=best||{x:e[1],z:e[2]}
  landCache={e,p:best}
  return best
 }
 // Inside each cabin, stockade and relay, on its floor and clear of furniture.
 function indoor(c){
  const z=c.z+(c.kind==='station'?.71:c.kind==='cells'?.84:-1.06)
  return {x:c.x+1.41,z,site:c}
 }
 function outdoor(land,taken,count){
  const out=[]
  const ok=(x,z,gap)=>{
   if(hypot(x-land.x,z-land.z)<SAFE)return false
   if(bank(x,z)<.8||reserved(x,z,1))return false
   if(solids.some(o=>hypot(x-o.x,z-o.z)<o.r+.7))return false
   if(camps.some(c=>abs(x-c.x)<6&&abs(z-c.z)<6.5))return false
   return [...taken,...out].every(p=>hypot(x-p.x,z-p.z)>=gap)
  }
  // One in each trench first, then the open ground between the buildings.
  for(const d of ditches){
   if(out.length>=count)break
   for(let i=0;i<40;i++){
    const z=d.z+rand(-6,6),x=cutX(d,z)
    if(ok(x,z,7)){out.push({x,z});break}
   }
  }
  for(let gap of [10,8,6,4.5])for(let i=0;i<400&&out.length<count;i++){
   const x=rand(-44,44),z=rand(-13,40)
   if(ok(x,z,gap))out.push({x,z})
  }
  return out
 }
 function post(a,p,face){
  if(a.fall)keepFallen(a)
  a.woodlandPost=null;a.roving=false;a.target=null
  place(a,p.x,p.z)
  a.post=new V(p.x,0,p.z);a.dropIn=true;a.holdPost=false;a.bounty=0;a.alerted=false
  a.root.rotation.y=face
  a.root.visible=a.shadow.visible=false
  if(basin){a.generation=++basin.spawned;a.partnerHeld=false;a.readyAfter=0}
 }
 // Called by the skydive intro as it starts, before the landing spot is used.
 function populate(){
  reset()
  if(!basin&&!activePatrols)return
  ui()
  const land=landing(),side=basin?.duo?(basin.guest?1:-1):0
  place(player,land.x+side*.68,land.z)
  if(basin?.duo){place(basinPeer,land.x-side*.68,land.z);basinPeer.replica=null;basinPeer.partner=true}
  // Face the valley so the plane, the jump and the glide all look at it.
  const dx=CENTER.x-land.x,dz=CENTER.z-land.z
  if(hypot(dx,dz)>1)yaw=Math.atan2(-dx,-dz)
  armed=true
  if(basin?.guest){total=0;return}
  const pool=actors.slice(1)
  const inside=camps.map(indoor)
  const spots=[...inside,...outdoor(land,inside,pool.length-inside.length)]
  for(const [i,a] of pool.entries()){
   const p=spots[i]
   if(!p){a.hp=0;a.dropIn=false;a.post=null;a.root.visible=a.shadow.visible=false;continue}
   // Indoor rivals watch their door; outdoor ones face the landing side.
   const face=p.site?PI:Math.atan2(land.x-p.x,land.z-p.z)+PI+rand(-.6,.6)
   post(a,p,face)
  }
  total=pool.filter(a=>a.dropIn&&a.hp>0).length
 }
 // A shot from the player draws nearby drop-zone rivals out toward the sound.
 let lastHeard=-9
 function heard(p){
  if(!armed||done||basin?.guest||elapsed-lastHeard<.5)return
  lastHeard=elapsed
  for(const a of actors){
   if(!a.dropIn||a.hp<=0||a.target)continue
   const q=a.root.position,d=hypot(q.x-p.x,q.z-p.z)
   if(d>HEAR)continue
   a.alerted=true;a.heardAt=elapsed;a.heardPoint??=new V();a.heardPoint.copy(p)
   // Move the post most of the way to the noise so they keep searching there.
   const k=d>12?.65:.3
   a.post=new V(q.x+(p.x-q.x)*k,0,q.z+(p.z-q.z)*k)
  }
 }
 function alive(){
  if(basin?.guest)return actors.slice(1).filter(a=>a.hp>0).length
  return actors.slice(1).filter(a=>a.dropIn&&a.hp>0).length
 }
 function step(dt){
  if(banner&&bannerTime>0){
   bannerTime-=dt
   if(bannerTime<=0){banner.style.opacity=0;setTimeout(()=>{if(bannerTime<=0)banner.hidden=true},500)}
  }
  if(!armed||done||!box)return
  const show=state==='play'&&!Skydive.cinema
  const left=alive()
  if(basin?.guest){seen=max(seen,left);total=max(total,left)}else seen=total
  box.hidden=!show||!seen
  if(left!==shownLeft){box.querySelector('b').textContent=left;shownLeft=left}
  if(!show||!seen||left>0)return
  if(Skydive.air||player.hp<=0)return
  done=true;box.hidden=true
  if(!basin)cleared=true
  banner.querySelector('span').textContent=basin?'All '+total+' enemies down   /   Survival patrols start now':'All '+total+' enemies down'
  banner.hidden=false;banner.style.opacity=1;bannerTime=4.2
  toast('Area cleared   /   '+total+' of '+total+' enemies down')
 }
 function reset(){
  armed=done=false;total=seen=0;shownLeft=-1;bannerTime=0
  if(box)box.hidden=true
  if(banner){banner.hidden=true;banner.style.opacity=0}
  for(const a of actors)a.dropIn=false
 }
 return {populate,step,reset,heard,
  get armed(){return armed},get done(){return done},get total(){return total},
  // Waves and outpost guards hold back while the drop squad is still up.
  holding(){return armed&&!done},
  left:alive,
  inspect(){
   return {armed,done,total,left:alive(),land:landing(),
    rivals:actors.slice(1).map(a=>{const p=a.root.position;return [+p.x.toFixed(1),+p.y.toFixed(2),+p.z.toFixed(1),Math.ceil(a.hp),a.dropIn?1:0]})}
  }}
})()
