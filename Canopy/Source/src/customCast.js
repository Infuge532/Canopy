// Drop-in characters. Every .glb in data/characters/custom becomes a person in
// the world (MetaHumans exported through Blender, or any rigged glTF). A
// same-named .json beside it sets height, place and clip names. See
// docs/METAHUMANS.md. They stand, idle, wander and turn toward the player.
// They sit outside CharacterCore for now: no combat, damage, ragdoll or co-op
// sync, and they use their own skeleton and clips.
const CustomCast=(()=>{
 const cast=[],FADE=.3
 const defaults={height:1.78,wander:0,walkSpeed:1.25,notice:6,drawDistance:90,turn:0,inPlace:true,hairClip:true}
 // Own dice per character so the world's shared rnd() sequence is untouched.
 function dice(id){
  let s=2166136261
  for(const c of id)s=Math.imul(s^c.charCodeAt(0),16777619)
  s=(s>>>0)||1
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
 }
 function pick(clips,name,pattern,id){
  if(name){
   const c=clips.find(c=>c.name===name)
   if(c)return c
   console.warn('Custom character '+id+': no clip named "'+name+'". Clips: '+clips.map(c=>c.name).join(', '))
  }
  return clips.find(c=>pattern.test(c.name))||null
 }
 // Engine exports often carry root motion. Remove the steady travel from the
 // top bone and its children so the game moves the body, and keep the sway.
 function holdInPlace(clip,art){
  let top=null
  art.traverse(o=>{if(!top&&o.isBone&&!o.parent?.isBone)top=o})
  if(!top)return
  const names=new Set([top,...top.children.filter(b=>b.isBone)].map(b=>b.name+'.position'))
  for(const track of clip.tracks){
   if(!names.has(track.name))continue
   const t=track.times,v=track.values,n=t.length-1
   if(n<1)continue
   const span=t[n]-t[0]||1,dx=v[n*3]-v[0],dz=v[n*3+2]-v[2]
   for(let i=0;i<=n;i++){const f=(t[i]-t[0])/span;v[i*3]-=dx*f;v[i*3+2]-=dz*f}
  }
 }
 // Scale to a real height, stand the feet on y=0 and centre the body.
 function fit(art,height){
  art.updateMatrixWorld(true)
  const box=new T.Box3(),part=new T.Box3()
  art.traverse(o=>{
   if(!o.isMesh)return
   if(o.isSkinnedMesh){o.computeBoundingBox();part.copy(o.boundingBox)}
   else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();part.copy(o.geometry.boundingBox)}
   box.union(part.applyMatrix4(o.matrixWorld))
  })
  const size=box.getSize(new V())
  if(!(size.y>0))throw Error('no visible mesh')
  const pivot=new T.Group()
  pivot.add(art)
  pivot.scale.setScalar(height/size.y)
  art.position.x-=(box.min.x+box.max.x)/2;art.position.y-=box.min.y;art.position.z-=(box.min.z+box.max.z)/2
  return {pivot,raw:size.y}
 }
 function dress(art,cfg){
  art.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=false;o.receiveShadow=true
   if(o.isSkinnedMesh)o.frustumCulled=false
   if(!cfg.hairClip)return
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    // Sorted see-through hair cards flicker. Clip them instead.
    if(m?.transparent&&/hair|brow|lash|beard|fuzz|groom/i.test(m.name+' '+o.name)){m.transparent=false;m.alphaTest=.4;m.depthWrite=true}
   }
  })
 }
 function home(spot,i,id){
  if(Array.isArray(spot.position))return {x:+spot.position[0],z:+spot.position[1]}
  const at=String(spot.at||'Temple Trail').toLowerCase()
  let where=entries.find(e=>e[0].toLowerCase()===at)
  if(!where){console.warn('Custom character '+id+': no place called "'+spot.at+'". Using '+entries[0][0]+'.');where=entries[0]}
  const [ox,oz]=Array.isArray(spot.offset)?spot.offset:[(i%4)*1.6-2.4,-4.5-Math.floor(i/4)*1.6]
  return {x:where[1]+ox,z:where[2]+oz}
 }
 function play(c,take,once=false){
  if(!take||c.take===take)return
  const next=c.mixer.clipAction(take)
  next.reset().setLoop(once?T.LoopOnce:T.LoopRepeat,Infinity).setEffectiveWeight(1).play()
  next.clampWhenFinished=once
  if(c.action){c.action.crossFadeTo(next,FADE,false)}
  c.action=next;c.take=take
 }
 function spawn(model,cfg,spot,i){
  const art=S.clone(model.scene)
  dress(art,cfg)
  const {pivot,raw}=fit(art,cfg.height)
  const root=group(scene)
  pivot.rotation.y=(cfg.turn||0)*PI/180
  root.add(pivot)
  const shade=mesh(root,new T.PlaneGeometry(.95,.95),flat(0x100a04,{transparent:true,map:glow,opacity:.55,depthWrite:false}))
  shade.rotation.x=-PI/2;shade.position.y=.03
  const clips=model.animations.map(c=>c.clone())
  const takes={
   idle:pick(clips,cfg.idle,/idle|stand|breath/i,cfg.id)||clips[0]||null,
   walk:pick(clips,cfg.walk,/walk/i,cfg.id),
   greet:pick(clips,cfg.greet,/wave|greet|hello/i,cfg.id)
  }
  if(cfg.inPlace)for(const k of ['idle','walk'])if(takes[k])holdInPlace(takes[k],art)
  const p=home(spot,i,cfg.id),c={id:cfg.id+(i?'-'+i:''),cfg,root,art,raw,takes,mixer:new T.AnimationMixer(art),home:p,
   goal:null,wait:0,greeted:false,take:null,action:null,roll:dice(cfg.id+':'+i)}
  root.position.set(p.x,solidY(p.x,p.z),p.z)
  root.rotation.y=(+spot.facing||0)*PI/180
  if(root.position.y<0)console.warn('Custom character '+c.id+' stands in water at '+p.x.toFixed(1)+', '+p.z.toFixed(1))
  c.wait=1+c.roll()*4
  c.mixer.addEventListener('finished',()=>{if(c.take===takes.greet)play(c,takes.idle)})
  play(c,takes.idle)
  if(cfg.wander>0&&!takes.walk)console.warn('Custom character '+cfg.id+' has no walk clip, so it will stand still.')
  return c
 }
 async function prepare(){
  for(const entry of DATA.customCast||[]){
   const cfg={...defaults,...entry}
   try{
    const bytes=Uint8Array.from(atob(entry.glb),ch=>ch.charCodeAt(0))
    const model=await new G.GLTFLoader().parseAsync(bytes.buffer,'')
    const spots=Array.isArray(cfg.spots)&&cfg.spots.length?cfg.spots:[{}]
    spots.forEach((spot,i)=>cast.push(spawn(model,cfg,spot,i)))
   }catch(e){console.warn('Custom character '+entry.id+' was skipped: '+(e?.message||e))}
   delete entry.glb
  }
 }
 function turnTo(c,x,z,dt,rate=5){
  const goal=Math.atan2(x-c.root.position.x,z-c.root.position.z),r=c.root.rotation.y
  c.root.rotation.y+=Math.atan2(sin(goal-r),cos(goal-r))*min(1,dt*rate)
 }
 function wander(c,dt){
  const p=c.root.position,cfg=c.cfg
  if(!c.goal){
   c.wait-=dt
   if(c.wait>0)return
   for(let k=0;k<6&&!c.goal;k++){
    const a=c.roll()*TAU,r=cfg.wander*sqrt(c.roll()),x=c.home.x+cos(a)*r,z=c.home.z+sin(a)*r
    if(hypot(x-p.x,z-p.z)>.8&&solidY(x,z)>.02)c.goal={x,z}
   }
   if(!c.goal){c.wait=2;return}
   play(c,c.takes.walk)
  }
  const dx=c.goal.x-p.x,dz=c.goal.z-p.z,d=hypot(dx,dz)
  if(d<.3){c.goal=null;c.wait=3+c.roll()*6;play(c,c.takes.idle);return}
  const s=min(d,cfg.walkSpeed*dt)
  p.x+=dx/d*s;p.z+=dz/d*s;p.y=solidY(p.x,p.z)
  turnTo(c,c.goal.x,c.goal.z,dt)
 }
 function step(dt){
  if(!cast.length)return
  const story=typeof Campaign!=='undefined'&&Campaign.active,theatre=typeof TheatreWorld!=='undefined'&&TheatreWorld.active
  const me=player?.root?.position
  for(const c of cast){
   const p=c.root.position,d=me?hypot(me.x-p.x,me.z-p.z):Infinity
   c.root.visible=!theatre&&(!story||c.cfg.story)&&d<c.cfg.drawDistance
   if(!c.root.visible)continue
   if(d<c.cfg.notice&&player.hp>0){
    if(c.goal){c.goal=null;c.wait=4;play(c,c.takes.idle)}
    turnTo(c,me.x,me.z,dt,3)
    if(!c.greeted&&c.takes.greet){c.greeted=true;play(c,c.takes.greet,true)}
   }
   else{
    if(d>c.cfg.notice+4)c.greeted=false
    if(c.cfg.wander>0&&c.takes.walk)wander(c,dt)
   }
   c.mixer.update(dt)
  }
 }
 function list(){return cast.map(c=>({id:c.id,height:c.cfg.height,sourceHeight:+c.raw.toFixed(3),clips:Object.fromEntries(Object.entries(c.takes).map(([k,v])=>[k,v?.name||null])),
  playing:c.take?.name||null,visible:c.root.visible,position:c.root.position.toArray().map(n=>+n.toFixed(2))}))}
 return {prepare,step,list}
})()
