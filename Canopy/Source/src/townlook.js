// Town look: market stalls with keepers, a well on the square, strings of paper
// lanterns, stone lanterns that light up after dark, benches, gates and signs.
const TownLook=(()=>{
 let built=false
 const lamps=[],lights=[],stalls=[],keepers=[]
 const ZERO={position:new V()}
 const KEEPER=[4,9],SMITHS=[3,6]

 // A frame for the Japanese kit, standing on the ground at a world position.
 function at(x,z,a=0){const y=stairY(x,z),g=group(scene,x,y,z);g.rotation.y=a;return {g,X:x,Y:y,Z:z,a}}
 function mats(){return {cloth:canvasCloth||std(0xcdbb94,{roughness:.95}),iron:iron||std(0x3c3f42,{roughness:.6,metalness:.5}),dark:Nihon.mat('kuro'),glass:std(0x5d7f88,{roughness:.1,metalness:.2})}}
 function cyl(g,m,x,y,z,r,h,seg=12,r2=r){return mesh(g,new T.CylinderGeometry(r,r2,h,seg),m,x,y,z)}
 // A barrier in world space; barrier() only reads the group's position.
 function solid(x,y,z,w,h,d,angle=0){barrier(ZERO,x,y,z,w,h,d,angle)}
 function glowAt(g,x,y,z,size=1.3){
  const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffb05a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
  s.scale.setScalar(size);s.position.set(x,y,z);g.add(s);return s
 }

 // ---------- pieces
 function lamp(f,x,y,z,size){lamps.push({sprite:glowAt(f.g,x,y,z,size),phase:Math.random()*TAU})}
 function garland(a,b){
  const ends=[a,b].map(([x,z])=>{const f=at(x,z),y=4.5;mesh(f.g,new T.CylinderGeometry(.06,.075,y,9),Nihon.mat('takeold'),0,y/2,0);solid(x,f.Y+y/2,z,.2,y,.2);return f})
  const f=ends[0],[p,q]=ends;Nihon.garland(f,[0,4.35,0],[q.X-p.X,4.35+q.Y-p.Y,q.Z-p.Z],Math.round(hypot(q.X-p.X,q.Z-p.Z)/.95),null,.8)
 }

 // Market stall. Front faces local +z; the keeper stands behind at local z -.45.
 function stall(M,t,wx,wz,angle,kind){
  const f=at(wx,wz,angle),g=f.g,y=f.Y
  Nihon.stall(f,kind,t)
  const goods=group(g,0,0,0)
  if(kind==='smith'){
   // Gun parts laid out on a cloth: cans, scopes, magazines and a rifle body.
   part(goods,Nihon.mat('ai'),0,.905,.55,2.3,.01,.6)
   for(let i=0;i<3;i++){const o=cyl(goods,M.iron,-.95+i*.22,.94,.4,.025,.17,10);o.rotation.z=PI/2}
   for(let i=0;i<2;i++){const o=cyl(goods,M.iron,-.3+i*.3,.95,.72,.03,.22,10);o.rotation.z=PI/2;cyl(goods,M.glass,-.3+i*.3+.112,.95,.72,.032,.004,10).rotation.z=PI/2}
   for(let i=0;i<4;i++)part(goods,M.iron,.45+i*.11,.96,.42,.04,.1,.05,0,false,.25)
   part(goods,M.dark,.55,.935,.72,.75,.05,.07);part(goods,M.iron,.25,.935,.72,.5,.03,.03)
   part(goods,M.iron,1.05,1.0,.55,.12,.16,.12)
  }else Nihon.ware({...f,g:goods},kind)
  // Forty pieces of fruit are one mesh to a basket's colour, not forty.
  {let plain=true,cast=false,shade=false;goods.traverse(o=>{if(!o.isMesh)return;if(Array.isArray(o.material))plain=false;cast||=o.castShadow;shade||=o.receiveShadow})
   if(plain){stitch(goods);for(const o of goods.children){o.castShadow=cast;o.receiveShadow=shade;o.matrixAutoUpdate=false}}}
  // A cloth thrown over the counter at night.
  const cover=part(g,M.cloth,0,.97,.55,2.7,.16,.8);cover.visible=false
  const c=cos(angle),s=sin(angle),wpt=(x,z)=>new V(wx+x*c+z*s,y,wz-x*s+z*c)
  const ctr=wpt(0,.55);solid(ctr.x,y+.5,ctr.z,2.7,1,.8,angle)
  // The back stays open so the keeper can go home at night or run for cover.
  for(const x of [-1.25,1.25]){const p=wpt(x,-.15);solid(p.x,y+1.2,p.z,.12,2.4,1.5,angle)}
  for(const k of [-1,1])lamp(f,k*1.38,1.78,1.27,1)
  const st={t,g,goods,cover,front:wpt(0,2),behind:[wpt(-.6,-.38),wpt(.6,-.38),wpt(0,-.4)]}
  stalls.push(st);return st
 }
 function well(wx,wz){
  const f=at(wx,wz);Nihon.well(f);solid(wx,f.Y+.4,wz,1.9,.8,1.9);for(const a of [-1,1])for(const b of [-1,1])solid(wx+a*.95,f.Y+1.25,wz+b*.8,.14,2.5,.14)
  for(const k of [-1,1])lamp(f,k*.95,2.02,.98,1)
  const light=new T.PointLight(0xffb468,0,20,1.5);light.position.set(0,2.2,0);f.g.add(light);lights.push(light)
 }

 function build(){
  if(built||!villages[0]?.buildings?.length)return
  built=true
  const M=mats(),before=new Set(scene.children)
  const KIND=['fruit','spice','fish','cloth']
  for(let t=0;t<villages.length;t++){
   const v=villages[t],W=(u,w)=>[v.x+u,v.z+w]
   const p=v.plan,[s0,s1,s2]=p.stalls
   stall(M,t,...W(s0[0],s0[1]),s0[2],KIND[t*2])
   stall(M,t,...W(s1[0],s1[1]),s1[2],KIND[t*2+1])
   stall(M,t,...W(s2[0],s2[1]),s2[2],'smith')
   well(...W(...p.well))
   for(const [a,b,c,d] of p.strings)garland(W(a,b),W(c,d))
   for(const [a,b] of p.lanterns){const f=at(...W(a,b));Nihon.toro(f,0,0,1.12);lamp(f,0,1.39,0,1.1)}
   for(const [a,b,r] of p.benches)Nihon.shougi(at(...W(a,b),r),0,0)
   for(const [i,[a,b,r]] of p.planters.entries()){
    const f=at(...W(a,b),r);part(f.g,Nihon.mat('hinoki'),0,.3,0,1.3,.05,.42);for(const k of [-1,1])part(f.g,Nihon.mat('beam'),k*.5,.14,0,.07,.28,.36)
    for(let k=0;k<3;k++)Nihon.bonsai(f,(k-1)*.42,.325,0,.95+.2*((k+i)%2),k+i+t);solid(f.X,f.Y+.35,f.Z,1.3,.7,.45,r)
   }
   for(const [a,b,r] of p.signs){const f=at(...W(a,b),r);Nihon.gate(f,t);solid(f.X,f.Y+1.3,f.Z,2.1,2.6,.2,r);for(const k of [-1,1])lamp(f,k*1.28,2.32,.14,1.1)}
   for(const [a,b] of p.yards)Nihon.PROPS.sake(at(...W(a,b)),3)
   // One resident in each town keeps a stall by day.
   for(const [rid,s] of [[KEEPER[t],stalls[t*3]],[SMITHS[t],stalls[t*3+2]]]){
   const r=villagers.find(r=>r.id===rid)
   if(r&&s){
    r.keeper=t
    r.path=s.behind.map(p=>new V(p.x,solidY(p.x,p.z),p.z));r.next=1
    const p=r.path[0];r.root.position.set(p.x,p.y,p.z)
    keepers.push({r,s})
   }
   }
  }
  settle(scene.children.filter(o=>!before.has(o)))
 }

 // Street furniture is hundreds of small boxes. Once placed, merge everything
 // that never moves or lights up into one mesh per material and village.
 function settle(roots){
  const keep=new Set()
  for(const l of lamps)keep.add(l.sprite)
  for(const k of stalls){keep.add(k.goods);keep.add(k.cover)}
  scene.updateMatrixWorld(true)
  for(const v of villages){
   const sets=new Map()
   const walk=o=>{
    if(keep.has(o)||o.isLight||o.isSprite)return
    if(o.isMesh&&!Array.isArray(o.material)&&!o.isSkinnedMesh){
     let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
     geo.applyMatrix4(new T.Matrix4().makeTranslation(-v.x,-v.h,-v.z).multiply(o.matrixWorld))
     const color=!!geo.attributes.color
     for(const n in geo.attributes)if(!['position','normal','uv','color'].includes(n))geo.deleteAttribute(n)
     if(!geo.attributes.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))
     const key=o.material.uuid+color
     if(!sets.has(key))sets.set(key,{m:o.material,list:[]})
     sets.get(key).list.push(geo);o.userData.merged=true
    }
    for(const c of o.children)walk(c)
   }
   const mine=roots.filter(o=>hypot(new T.Box3().setFromObject(o).getCenter(v1).x-v.x,v1.z-v.z)<60)
   mine.forEach(walk)
   const g=group(scene,v.x,v.h,v.z);g.userData.reach=30;g.name=v.name+' street'
   for(const {m,list} of sets.values()){const o=mesh(g,U.mergeGeometries(list),m);o.castShadow=!m.transparent;o.receiveShadow=true}
   forts.push(g)
   const drop=[];for(const r of mine)r.traverse(o=>{if(o.userData.merged)drop.push(o)})
   for(const o of drop){if(o.children.length){o.geometry=new T.BufferGeometry();o.visible=o.children.length>0}else o.removeFromParent()}
  }
 }
 const v1=new V()

 let lit=0
 function step(dt){
  if(!built)return
  const dark=typeof Economy!=='undefined'&&Economy.night()
  lit+=((dark?1:0)-lit)*min(1,dt*.8)
  for(const l of lamps){
   const f=lit*(.9+.1*sin(elapsed*7+l.phase)*sin(elapsed*3.1+l.phase*2))
   l.sprite.material.opacity=f*.55
  }
  for(const L of lights)L.intensity=lit*34
  TownKit.step(dt,lit)
  for(const s of stalls){s.goods.visible=!dark;s.cover.visible=dark}
  for(const k of keepers){
   const r=k.r
   if(r.mode==='daily'&&!dark)r.visitIn=max(r.visitIn||0,30)
  }
 }
 function inspect(){
  return {stalls:stalls.length,lamps:lamps.length,lights:lights.map(l=>+l.intensity.toFixed(1)),lit:+lit.toFixed(2),
   keepers:keepers.map(({r})=>[r.name,r.mode,+r.root.position.x.toFixed(1),+r.root.position.z.toFixed(1)])}
 }
 return {build,step,inspect,get stalls(){return stalls}}
})()
