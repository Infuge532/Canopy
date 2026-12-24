// A single group holds the mission overlay. The original spatial buckets
// receive Story barriers only for the duration of the operation.
const TheatreWorld=(()=>{
 let root,active=false,parts=[],weather=0
 const defs=[],walls=new Set(),region=DATA.region
 function box(x,y,z,w,h,d,angle=0,m='wood'){
  if(![x,y,z,w,h,d,angle].every(Number.isFinite)||Math.min(w,h,d)<=0)throw Error('Invalid mission obstacle '+[x,y,z,w,h,d])
  const desc=[x,y,z,w,h,d,angle,m]
  defs.push(desc)
  if(active)walls.add(barrier(root,...desc))
  return desc
 }
 function strip(gone){
  function clean(a){for(let i=a.length-1;i>=0;i--)if(gone.has(a[i]))a.splice(i,1)}
  clean(compound)
  for(let [key,bucket] of wallBuckets){clean(bucket);if(!bucket.length)wallBuckets.delete(key)}
 }
 function disableWalls(){strip(walls);walls.clear()}
 // Scene-specific walls: gone with the scene, never part of the permanent set.
 function temporary(...desc){const w=barrier(root,...desc);walls.add(w);return w}
 function remove(w){if(w&&walls.delete(w))strip(new Set([w]))}
 function field(x,z,pad=0){
  const v=region.airfield
  return Math.max(Math.abs(x-v.x)-v.span/2,Math.abs(z-v.z)-v.length/2)-pad
 }
 // West of the strip the jungle floor carries on at runway height with slow
 // rises and dips. It meets the natural hills and both huts over long blends.
 const huts=[[-85,36.5],[-87,92.5]]
 function shelf(x,z,level){
  const v=region.airfield,out=v.x-v.span/2-x
  if(out<=0||out>46||z<38||z>92)return level
  let w=(1-smooth((out-27)/18))*smooth((z-38)/9)*(1-smooth((z-80)/11))
  for(const [a,b] of huts)w*=smooth((Math.hypot(Math.max(0,Math.abs(x-a)-4.2),Math.max(0,Math.abs(z-b)-4.2))-.6)/8)
  if(!w)return level
  const roll=.34*sin(x*.23+z*.16)+.24*sin(z*.31-x*.12)+.1*sin(x*.6+z*.47)
  return mix(level,v.y-.62*smooth(out/15)+roll*smooth(out/7),w)
 }
 // Dense jungle where the ambush comes from.
 const wild=(x,z)=>x< -82.2&&x> -114&&z>42.5&&z<86&&huts.every(([a,b])=>Math.abs(x-a)>6.6||Math.abs(z-b)>7)
 const reloadField=()=>reload(t=>field(t.cx,t.cz,75)<=0)
 // Drop the loaded forest tiles that match, so they grow again on the current land.
 function reload(test){
  lastCell=''
  for(let [id,t] of regions)if(test(t)){
   for(let key of t.ids||[])if(woods.get(key)?.tile===t){forgetTimber(key);woods.delete(key)}
   scene.remove(t.root);t.ground?.dispose()
   for(let m of t.root.children)if(m.isInstancedMesh){m.dispose();for(const g of new Set([m.geometry,m.userData.hi,m.userData.lo]))if(g)dropShape(g)}
   for(let o of t.barriers){let i=solids.indexOf(o);if(i>=0)solids.splice(i,1)}
   fieldHealth.release(t);regions.delete(id)
  }
 }
 function enable(on){
  on=!!on
  if(on===active)return
  if(!root){
   root=group(scene);root.visible=false;root.name='Pacific Theatre'
   const before=seed
   try{
    seed=19440615
    parts=[typeof Occupation!=='undefined'&&Occupation,typeof PacificDetail!=='undefined'&&PacificDetail,typeof Meadow!=="undefined"&&Meadow].filter(Boolean)
    for(let m of parts)m.build(root)
   }finally{seed=before}
  }
  if(on){
   for(const desc of defs)walls.add(barrier(root,...desc))
   weather=0
  }else{disableWalls();restoreBasinLight()}
  TrailNavigation.reset()
  root.visible=active=on
  reloadField()
  for(let m of parts)m.show?.(on)
  if(on)frame(0)
  refreshWorld=true
  renderer.shadowMap.needsUpdate=true
 }
 function frame(dt){
  if(!active)return
  for(const m of parts)m.frame?.(dt)
  if(ridgeLand){ridgeLand.light(weather);return}
  setBasinLight(region.dawn+Math.min(.12,elapsed/15120))
  scene.fog.density+=region.fog+weather*.007
 }
 return {enable,reload,box,temporary,remove,frame,field,shelf,wild,get landmarks(){return ridgeLand?ridgeLand.sites:region.sites},get active(){return active},get root(){return root},get obstacles(){return walls.size},rain(n){weather=clamp(n)}}
})()
