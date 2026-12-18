// Town look: market stalls with keepers, a well on the square, bunting,
// lantern posts that light up after dark, benches, barrels and signs.
const TownLook=(()=>{
 let built=false
 const lamps=[],lights=[],stalls=[],keepers=[]
 const ZERO={position:new V()}
 const STYLE=[
  {awning:['#c8452f','#f3e3c0'],flags:[0xb4523c,0xd0a850,0x4f7d62,0xe4d8bd,0x4c7390]},
  {awning:['#2f6f8f','#f1e6cc'],flags:[0x7a527f,0xd0a24c,0x4a8274,0xe4d8bd,0xb96346]}
 ]
 const KEEPER=[4,9],SMITHS=[3,6]

 function mats(){
  const m={
   wood:lumber||std(0x8a6a48,{roughness:.86}),
   dark:std(0x4a3524,{roughness:.9}),
   stone:cement||std(0x8f8a80,{roughness:.95}),
   cloth:canvasCloth||std(0xcdbb94,{roughness:.95}),
   sack:burlap||std(0xa08a5c,{roughness:1}),
   iron:iron||std(0x3c3f42,{roughness:.6,metalness:.5}),
   water:std(0x1e3a3c,{roughness:.15,metalness:.1}),
   string:std(0x3a2c20,{roughness:1}),
   lampGlass:new T.MeshStandardMaterial({color:0xffd18a,emissive:0xffa64a,emissiveIntensity:0,roughness:.4})
  }
  return m
 }
 const fruitMats=[0xf2a93b,0xd8362f,0x7cba3a,0xf3d34a,0x8a3d6e].map(c=>std(c,{roughness:.55}))

 function striped(cols){
  const map=canvasTex(256,64,(p,W,H)=>{for(let i=0;i<8;i++){p.fillStyle=cols[i%2];p.fillRect(i*W/8,0,W/8,H)}
   p.fillStyle='rgba(0,0,0,.12)';p.fillRect(0,H-8,W,8)})
  return std(0xffffff,{map,roughness:.9,side:T.DoubleSide})
 }
 function signMat(text,sub,bg='#2b3a2c'){
  const map=canvasTex(512,160,(p,W,H)=>{
   p.fillStyle=bg;p.fillRect(0,0,W,H);p.strokeStyle='#e2c27f';p.lineWidth=6;p.strokeRect(9,9,W-18,H-18)
   p.fillStyle='#fff1d2';p.font='bold 60px Arial';p.textAlign='center';p.fillText(text,W/2,sub?82:100,W-40)
   if(sub){p.fillStyle='#ffc46b';p.font='bold 26px monospace';p.fillText(sub,W/2,128,W-40)}})
  return std(0xffffff,{map,roughness:.8})
 }
 function plate(g,m,x,y,z,w,h,angle=0){
  const o=part(g,m,x,y,z,w,h,.05,angle);o.geometry.setAttribute('uv',new T.BoxGeometry().attributes.uv);return o
 }
 function cyl(g,m,x,y,z,r,h,seg=12,r2=r){const o=mesh(g,new T.CylinderGeometry(r,r2,h,seg),m,x,y,z);return o}
 // A barrier in world space; barrier() only reads the group's position.
 function solid(x,y,z,w,h,d,angle=0){barrier(ZERO,x,y,z,w,h,d,angle)}
 function glowAt(g,x,y,z,size=1.3){
  const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffb05a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
  s.scale.setScalar(size);s.position.set(x,y,z);g.add(s);return s
 }

 // ---------- pieces
 function lanternPost(M,wx,wz,h=3.1,arm=0){
  const y=stairY(wx,wz),g=group(scene,wx,y,wz)
  part(g,M.dark,0,h/2,0,.14,h,.14,0,true)
  part(g,M.dark,0,h-.08,.28,.07,.07,.62)
  part(g,M.dark,0,.06,0,.36,.12,.36)
  g.rotation.y=arm
  const lamp=prop(g,'wooden_lantern_01',0,h-.62,.52,0,.85)
  const glass=cyl(g,M.lampGlass,0,h-.36,.52,.07,.2,8)
  lamps.push({glass,sprite:glowAt(g,0,h-.36,.52,.9),phase:Math.random()*TAU,lamp})
  solid(wx,y+h/2,wz,.24,h,.24)
  return g
 }
 function bunting(M,style,a,b,y,sag=1){
  const pts=[]
  for(let i=0;i<=24;i++){const t=i/24;pts.push(new V(a.x+(b.x-a.x)*t,a.y+y+(b.y-a.y)*t-sag*4*t*(1-t),a.z+(b.z-a.z)*t))}
  const curve=new T.CatmullRomCurve3(pts)
  mesh(scene,new T.TubeGeometry(curve,48,.012,4,false),M.string)
  const len=curve.getLength(),n=Math.floor(len/.55),pos=[],col=[],c=new T.Color()
  for(let i=1;i<n;i++){
   const p=curve.getPointAt(i/n),tan=curve.getTangentAt(i/n),side=new V(tan.x,0,tan.z).normalize().multiplyScalar(.17)
   c.setHex(style.flags[i%style.flags.length])
   pos.push(p.x-side.x,p.y,p.z-side.z,p.x+side.x,p.y,p.z+side.z,p.x,p.y-.36,p.z)
   for(let k=0;k<3;k++)col.push(c.r,c.g,c.b)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.computeVertexNormals()
  mesh(scene,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide}))
 }
 function pole(M,wx,wz,h=4.6){
  const y=stairY(wx,wz),g=group(scene,wx,y,wz)
  part(g,M.dark,0,h/2,0,.16,h,.16,0,true)
  solid(wx,y+h/2,wz,.26,h,.26)
  return new V(wx,y+h-.25,wz)
 }
 function barrel(M,g,x,z,s=1){
  const y=0
  cyl(g,M.wood,x,y+.45*s,z,.3*s,.9*s,12,.27*s)
  for(const k of [.18,.72])cyl(g,M.iron,x,y+k*s,z,.305*s,.04*s,12)
  cyl(g,M.dark,x,y+.905*s,z,.27*s,.015,12)
 }
 function sack(M,g,x,y,z,s=1){
  const o=mesh(g,new T.SphereGeometry(.26*s,10,8),M.sack,x,y+.2*s,z);o.scale.set(1,.78,.85);return o
 }
 function fruitPile(g,x,y,z,k){
  const m=fruitMats[k%fruitMats.length],geo=new T.SphereGeometry(.065,8,6)
  for(let i=0;i<14;i++){const a=i*2.4,r=.05+.03*(i%4);mesh(g,geo,m,x+cos(a)*r*1.6,y+.05+(i>9?.06:0),z+sin(a)*r)}
 }

 // Market stall. Front faces local +z; the keeper stands behind at local z -.45.
 function stall(M,t,style,wx,wz,angle,kind){
  const y=stairY(wx,wz),g=group(scene,wx,y,wz);g.rotation.y=angle
  for(const [x,z] of [[-1.25,-.75],[1.25,-.75],[-1.25,.75],[1.25,.75]])part(g,M.wood,x,1.2,z,.1,2.4-(z>0?.2:0),.1)
  part(g,M.wood,0,.86,.55,2.6,.08,.7)
  part(g,M.dark,0,.43,.85,2.6,.82,.06)
  part(g,M.dark,0,.43,.25,2.6,.82,.06)
  const awn=part(g,striped(style.awning),0,2.3,.1,2.9,.04,2.1);awn.rotation.x=-.22
  const valance=plate(g,striped(style.awning),0,2.13,1.2,2.9,.24)
  valance.rotation.x=-.05
  plate(g,signMat(kind[0],kind[1]),0,2.75,-.6,1.9,.5)
  const goods=group(g,0,0,0)
  if(kind[0]==='GUNSMITH'){
   // Gun parts laid out on a cloth: cans, scopes, magazines and a rifle body.
   part(goods,M.cloth,0,.905,.55,2.3,.01,.6)
   for(let i=0;i<3;i++){const o=cyl(goods,M.iron,-.95+i*.22,.94,.4,.025,.17,10);o.rotation.z=PI/2}
   for(let i=0;i<2;i++){const o=cyl(goods,M.iron,-.3+i*.3,.95,.72,.03,.22,10);o.rotation.z=PI/2;cyl(goods,M.lampGlass,-.3+i*.3+.112,.95,.72,.032,.004,10).rotation.z=PI/2}
   for(let i=0;i<4;i++)part(goods,M.iron,.45+i*.11,.96,.42,.04,.1,.05,0,false,.25)
   part(goods,M.dark,.55,.935,.72,.75,.05,.07);part(goods,M.iron,.25,.935,.72,.5,.03,.03)
   part(goods,M.iron,1.05,1.0,.55,.12,.16,.12)
  }else for(let i=0;i<4;i++){
   const bx=-.9+i*.6
   cyl(goods,M.sack,bx,.94,.55,.2,.1,10,.16)
   fruitPile(goods,bx,.98,.55,i+(t?2:0))
  }
  sack(M,goods,1.6,0,.9);sack(M,goods,1.9,0,.5,.9);sack(M,goods,1.75,.3,.75,.8)
  barrel(M,goods,-1.75,.6,.85)
  const crate=prop(goods,'old_military_crate',-1.6,0,-.55,.3,.55)
  // A cloth thrown over the counter at night.
  const cover=part(g,M.cloth,0,.97,.55,2.7,.16,.8);cover.visible=false
  const c=cos(angle),s=sin(angle),wpt=(x,z)=>new V(wx+x*c+z*s,y,wz-x*s+z*c)
  // Counter, posts and the barrel/sacks block movement.
  const ctr=wpt(0,.55);solid(ctr.x,y+.5,ctr.z,2.7,1,.8,angle)
  // The back stays open so the keeper can go home at night or run for cover.
  for(const x of [-1.25,1.25]){const p=wpt(x,-.15);solid(p.x,y+1.2,p.z,.12,2.4,1.5,angle)}
  const lamp=prop(g,'wooden_lantern_01',1.05,1.6,1.05,0,.7)
  const glass=cyl(g,M.lampGlass,1.05,1.82,1.05,.06,.16,8)
  lamps.push({glass,sprite:glowAt(g,1.05,1.82,1.05,.8),phase:Math.random()*TAU,lamp})
  const st={t,g,goods,cover,crate,front:wpt(0,2),behind:[wpt(-.6,-.38),wpt(.6,-.38),wpt(0,-.4)]}
  stalls.push(st);return st
 }
 function well(M,wx,wz){
  const y=stairY(wx,wz),g=group(scene,wx,y,wz)
  const stone=M.stone
  const ring=mesh(g,new T.CylinderGeometry(.95,1,.78,20,1,true),stone,0,.39,0);ring.material=stone
  mesh(g,new T.CylinderGeometry(.78,.78,.78,20,1,true),stone,0,.39,0).material.side=T.DoubleSide
  mesh(g,new T.RingGeometry(.78,1.0,20),stone,0,.785,0).rotation.x=-PI/2
  mesh(g,new T.CircleGeometry(.78,20),M.water,0,.32,0).rotation.x=-PI/2
  for(const k of [-1,1])part(g,M.wood,k*.86,1.25,0,.12,2.5,.12)
  part(g,M.wood,0,1.95,0,1.9,.08,.08)
  const r1=part(g,M.wood,0,2.55,.38,2.2,.05,.85);r1.rotation.x=.55
  const r2=part(g,M.wood,0,2.55,-.38,2.2,.05,.85);r2.rotation.x=-.55
  cyl(g,M.wood,0,1.45,0,.12,.2,10,.1)
  part(g,M.string,0,1.7,0,.015,.5,.015)
  // Flagstones around the well.
  const pave=mesh(g,new T.RingGeometry(1.0,2.4,28,1),stone,0,.03,0);pave.rotation.x=-PI/2
  pave.material=stone.clone();pave.material.polygonOffset=true;pave.material.polygonOffsetFactor=-2;pave.material.color.multiplyScalar(.82)
  solid(wx,y+.4,wz,1.9,.8,1.9)
  const glass=cyl(g,M.lampGlass,0,1.62,.36,.06,.16,8)
  prop(g,'wooden_lantern_01',0,1.4,.36,0,.7)
  lamps.push({glass,sprite:glowAt(g,0,1.66,.36,1),phase:1})
  const light=new T.PointLight(0xffb468,0,20,1.5);light.position.set(0,2.2,0);g.add(light);lights.push(light)
 }
 function bench(M,wx,wz,angle){
  const y=stairY(wx,wz),g=group(scene,wx,y,wz);g.rotation.y=angle
  part(g,M.wood,0,.45,0,1.7,.07,.42)
  part(g,M.wood,0,.78,-.2,1.7,.3,.05)
  for(const k of [-.7,.7])part(g,M.dark,k,.22,0,.08,.44,.38)
  solid(wx,y+.3,wz,1.7,.6,.45,angle)
 }
 function planter(M,wx,wz,angle,k){
  const y=stairY(wx,wz),g=group(scene,wx,y,wz);g.rotation.y=angle
  part(g,M.wood,0,.22,0,1.2,.44,.45)
  TownKit.flowerBox({g},0,.36,0,1.1,k)
  solid(wx,y+.25,wz,1.2,.5,.45,angle)
 }
 function welcome(M,t,wx,wz,angle){
  const y=stairY(wx,wz),g=group(scene,wx,y,wz);g.rotation.y=angle
  for(const k of [-.95,.95])part(g,M.dark,k,1.3,0,.14,2.6,.14)
  plate(g,signMat(t.name.toUpperCase(),'TRADER  /  WELL  /  STASH','#33291f'),0,2.1,.08,2.1,.66)
  solid(wx,y+1.3,wz,2.1,2.6,.2,angle)
 }

 function build(){
  if(built||!villages[0]?.buildings?.length)return
  built=true
  const M=mats(),before=new Set(scene.children)
  const KIND=[['FRUIT','FRESH TODAY'],['SPICE','& DRIED GOODS'],['FISH','FROM THE RIVER'],['CLOTH','& THREAD']]
  for(let t=0;t<villages.length&&t<STYLE.length;t++){
   const v=villages[t],st=STYLE[t],W=(u,w)=>[v.x+u,v.z+w]
   const p=v.plan,[s0,s1,s2]=p.stalls
   stall(M,t,st,...W(s0[0],s0[1]),s0[2],KIND[t*2])
   stall(M,t,st,...W(s1[0],s1[1]),s1[2],KIND[t*2+1])
   stall(M,t,{awning:['#2d3a2f','#c9b98f'],flags:st.flags},...W(s2[0],s2[1]),s2[2],['GUNSMITH','SCOPES · SILENCERS · MAGS'])
   well(M,...W(...p.well))
   for(const [a,b,c,d] of p.strings)bunting(M,st,pole(M,...W(a,b)),pole(M,...W(c,d)),0,.8)
   for(const [a,b,r] of p.lanterns)lanternPost(M,...W(a,b),3.1,r)
   for(const [a,b,r] of p.benches)bench(M,...W(a,b),r)
   for(const [i,[a,b,r]] of p.planters.entries())planter(M,...W(a,b),r,t+i)
   for(const [a,b,r] of p.signs)welcome(M,v,...W(a,b),r)
   for(const [a,b] of p.yards){
    const [x,z]=W(a,b),y=group(scene,x,stairY(x,z),z)
    barrel(M,y,0,0);barrel(M,y,.65,.1,.9);sack(M,y,.3,0,.55);solid(x+.3,stairY(x,z)+.45,z,1.3,.9,.7)
   }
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
  for(const l of lamps){keep.add(l.glass);keep.add(l.sprite)}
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
   l.glass.material.emissiveIntensity=f*2.4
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
