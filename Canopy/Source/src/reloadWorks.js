// ReloadWorks (2.25): every gun reloads the way the real thing does.
//
// - The magazine is its own part (Arsenal and GunWorks build it as 'mag').
//   It holds real cartridges, and the rounds you can see are always the
//   rounds you have: five left means five in the magazine, none means an
//   empty magazine with the follower at the top. Detachable magazines are
//   smoked clear polymer so the stack can be read at a glance.
// - A reload is choreographed per kind of gun: magazine guns strip the old
//   magazine (it falls to the ground with whatever was left in it), fetch a
//   fresh one, seat it and, from empty, work the charging handle or bolt.
//   Pistols drop the magazine free and release the locked slide. The revolver
//   swings its cylinder out, ejects the six cases and takes a speedloader.
//   Pump and lever guns load one shell at a time through the port and can be
//   cut short by firing. The sawed-off breaks open, throws its shells and
//   takes two fresh ones. The belt gun swaps its ammo box and lays a new belt.
// - Every shot throws a spent case from the port (shotguns on the pump, bolt
//   guns on the bolt), and the belt gets shorter as it feeds.
// One timer drives everything: reload counts 1.56 down to 0, scaled by the
// gun's reload rate (and, for shell-at-a-time guns, by how many are missing).
const ReloadWorks=(()=>{
 const SPAN=1.56
 const PISTOL=new Set([1,10,16,17,36,37,41]),TUBE=new Set([5,26,27,47]),BOLT=new Set([3,13,29,30,48])
 const SHELLS=new Set([5,6,12,26,27,47]),NINE=new Set([1,2,10,16,18,19,20,32,38,40,45,41]),CELLS=new Set([35,49])
 const CLEAR=new Set(['stanag','stick','curve','ak','box','short','bull','drum','core'])
 const guns=new Map(),TRACED=new Set([28,42])
 let tracerM=null
 const tracerMat=()=>tracerM??=std(0xc8231a,{roughness:.5,metalness:.2})
 let plan=null,lastAmmo=-1,lastGun=-1,lastWeapon=-1,M=null
 const styleOf=i=>i===4?'revolver':i===6?'break':i===8?'belt':i===25?'lever':TUBE.has(i)?'tube':i===39?'single':PISTOL.has(i)?'pistol':BOLT.has(i)?'bolt':'mag'

 // ---------------------------------------------------------------- materials
 function mats(){
  if(M)return M
  const A=Arsenal.materials()
  M={brass:A.brass,steel:A.steel,hull:A.hull,black:A.black,
   copper:std(0xa4593a,{metalness:.9,roughness:.32,envMapIntensity:1.2}),
   spent:std(0x6e5530,{metalness:.75,roughness:.5}),
   primer:std(0xc9b48a,{metalness:.9,roughness:.3}),
   follower:std(0xb36a2a,{roughness:.6,metalness:0}),
   cell:flat(0x8fe9ff),spear:std(0x9aa0a3,{metalness:.9,roughness:.25})}
  return M
 }
 // Smoked clear polymer over the same finish, so the stack shows through.
 const clearOf=new Map()
 function smoked(m){
  if(!clearOf.has(m)){
   const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey
   c.transparent=true;c.opacity=.64;c.depthWrite=false;if(c.color)c.color.multiplyScalar(1.15)
   clearOf.set(m,c)
  }
  return clearOf.get(m)
 }

 // ---------------------------------------------------------------- cartridges
 // A round along -Z (bullet forward), centred on its length. Real proportions:
 // a rimmed head, an extractor groove, the case body, shoulder and neck for
 // rifle rounds, and an ogive bullet.
 function roundGeo(type,r,L){
  const out={}
  const lathe=(pts,n=14)=>{const g=new T.LatheGeometry(pts.map(([a,b])=>new T.Vector2(max(a,1e-5),b)),n);g.rotateX(-PI/2);return g}
  if(type==='shell'){
   // Brass head and the plastic hull with a folded crimp.
   out.case=lathe([[0,L/2],[r*1.04,L/2],[r*1.04,L/2-.0012],[r*.99,L/2-.0016],[r*.99,L/2-.012],[0,L/2-.012]])
   out.tip=lathe([[0,L/2-.012],[r*.97,L/2-.012],[r*.97,-L/2+.002],[r*.8,-L/2],[0,-L/2+.002]])
   out.caseMat='brass';out.tipMat='hull'
  }else if(type==='cell'){
   out.case=lathe([[0,L/2],[r,L/2],[r,L/2-L*.18],[0,L/2-L*.18]])
   out.tip=lathe([[0,L/2-L*.18],[r*.86,L/2-L*.18],[r*.86,-L/2],[0,-L/2]])
   out.caseMat='steel';out.tipMat='cell'
  }else if(type==='spear'){
   out.case=lathe([[0,L/2],[r,L/2],[r,-L/2+L*.12],[0,-L/2+L*.12]],8)
   out.tip=lathe([[0,-L/2+L*.12],[r*1.6,-L/2+L*.12],[0,-L/2]],8)
   out.caseMat='steel';out.tipMat='spear'
  }else{
   const pistol=type==='pistol',bl=L*(pistol?.42:.36),cl=L-bl
   const head=L/2,neck=head-cl,sh=pistol?neck:head-cl*.78
   out.case=lathe([[0,head],[r*.98,head],[r*.98,head-.0011],[r*.8,head-.0014],[r*.8,head-.0024],[r,head-.0028],[r*.97,sh],[pistol?r*.95:r*.66,pistol?neck:sh-cl*.08],[pistol?r*.95:r*.64,neck],[0,neck]])
   const br=pistol?r*.9:r*.6
   out.tip=lathe([[0,neck+.002],[br,neck+.002],[br,neck-bl*.3],[br*.78,neck-bl*.68],[br*.32,neck-bl*.96],[0,-L/2]])
   out.caseMat='brass';out.tipMat='copper'
  }
  return out
 }
 function caliber(i,g){
  if(SHELLS.has(i))return {type:'shell',r:.0093,L:.068}
  if(CELLS.has(i))return {type:'cell',r:.0095,L:.034}
  if(i===39)return {type:'spear',r:.0035,L:.2}
  if(i===4)return {type:'pistol',r:.0058,L:.041}
  if(i===17)return {type:'pistol',r:.0068,L:.04}
  if(NINE.has(i)||g.style==='pistol')return {type:'pistol',r:.005,L:.0295}
  if(i===3||BOLT.has(i)||i===9||i===24||i===34)return {type:'rifle',r:.006,L:.071}
  if(i===7||i===31||(g.u.boreR||0)>.0095)return {type:'rifle',r:.0056,L:.056}
  return {type:'rifle',r:.0049,L:.057}
 }
 // Instanced cartridges inside a host: count is set every frame.
 function cartridges(host,cal,n){
  const m=mats(),geo=roundGeo(cal.type,cal.r,cal.L)
  const a=new T.InstancedMesh(geo.case,m[geo.caseMat],n),b=new T.InstancedMesh(geo.tip,m[geo.tipMat],n)
  for(const o of [a,b]){o.frustumCulled=false;o.count=0;o.renderOrder=1;host.add(o)}
  return {a,b,n,geo,cal,set(k,mx){a.setMatrixAt(k,mx);b.setMatrixAt(k,mx);a.instanceMatrix.needsUpdate=b.instanceMatrix.needsUpdate=true},show(k){a.count=b.count=Math.max(0,Math.min(n,k))}}
 }

 // ---------------------------------------------------------------- magazine shape
 // Walk down the magazine with rays across it to find its front and back walls
 // at every height: that is the path the stack follows, curved or straight.
 const ray=new T.Raycaster()
 function profile(mag){
  const meshes=[];mag.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)meshes.push(o)})
  if(!meshes.length)return null
  mag.updateWorldMatrix(true,true)
  const box=new T.Box3()
  for(const o of meshes){o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrix))}
  const inv=new T.Matrix4().copy(mag.matrixWorld).invert(),q=mag.getWorldQuaternion(new T.Quaternion())
  const hit=(y,s)=>{
   const o=mag.localToWorld(new V(0,y,s*.6)),d=new V(0,0,-s).applyQuaternion(q)
   ray.set(o,d);ray.far=1.2
   const h=ray.intersectObjects(meshes,false)[0]
   return h?h.point.applyMatrix4(inv).z:null
  }
  const bands=[]
  for(let y=box.max.y-.002;y>box.min.y;y-=.0025){
   const back=hit(y,1),front=hit(y,-1)
   if(back===null||front===null||back-front<.008)continue
   bands.push({y,front,back,mid:(front+back)/2,depth:back-front})
  }
  if(bands.length<3)return null
  // The floor plate flares out: stop where the depth jumps.
  const ds=bands.map(b=>b.depth).sort((a,b)=>a-b),med=ds[Math.floor(ds.length/2)]
  let end=bands.length
  for(let k=Math.floor(bands.length*.5);k<bands.length;k++)if(bands[k].depth>med*1.18||bands[k].depth<med*.6){end=k;break}
  const path=bands.slice(0,end)
  const width=box.max.x-box.min.x
  // Arc length along the middle of the walls.
  let s=0;path[0].s=0
  for(let k=1;k<path.length;k++){s+=Math.hypot(path[k].mid-path[k-1].mid,path[k].y-path[k-1].y);path[k].s=s}
  return {path,length:s,width,box,med}
 }
 function along(p,s){
  const P=p.path
  if(s<=0)return P[0]
  for(let k=1;k<P.length;k++)if(P[k].s>=s){const a=P[k-1],b=P[k],f=(s-a.s)/max(1e-6,b.s-a.s);return {y:mix(a.y,b.y,f),mid:mix(a.mid,b.mid,f),back:mix(a.back,b.back,f),front:mix(a.front,b.front,f),depth:mix(a.depth,b.depth,f),tz:b.mid-a.mid,ty:b.y-a.y}}
  const a=P.at(-2),b=P.at(-1);return {...b,tz:b.mid-a.mid,ty:b.y-a.y}
 }
 // Slot matrices for a stack of cap rounds, top round first.
 function stackSlots(g,cap){
  const p=g.prof,r=g.cal.r,L=Math.min(g.cal.L,p.med*.94),two=p.width>=r*3.3&&g.cal.type!=='cell'
  const nat=two?r*1.08:r*2.05,usable=max(r,p.length-r*1.6)
  const pitch=max(nat*.45,Math.min(nat,cap>1?usable/(cap-1):nat))
  const fit=Math.min(cap,Math.floor(usable/pitch)+1)
  const out=[],sc=L/g.cal.L
  for(let k=0;k<=fit;k++){
   const at=along(p,r*.85+k*pitch),len=Math.hypot(at.tz,at.ty)||1
   // Each round lies across the magazine's spine, nose forward and, down a
   // curved magazine, a little up.
   const phi=Math.atan2(-at.tz/len,-at.ty/len)
   const x=two?(k%2?1:-1)*r*.98:0
   const z=at.back-.0012-L/2*Math.cos(phi)
   const m=new T.Matrix4().compose(new V(x,at.y-(two?0:0),z),new T.Quaternion().setFromAxisAngle(new V(1,0,0),phi),new V(1,1,sc))
   out.push(m)
  }
  return {mats:out,fit,pitch,two,L}
 }
 // Drums: the rounds lie across the drum in rings, fed from the top.
 function drumSlots(g,cap){
  const [cy,cz,R,W]=g.drum,r=g.cal.r,L=Math.min(g.cal.L,W*.9),rings=[R*.8,R*.6,R*.4].filter(q=>q>r*1.4)
  let total=0;const per=rings.map(q=>{const n=Math.floor(TAU*q/(r*2.05));total+=n;return n})
  const squeeze=Math.min(1,total/cap),out=[]
  for(let j=0;j<rings.length&&out.length<cap;j++){
   const n=Math.ceil(per[j]/squeeze*Math.min(1,cap/total)),q=rings[j]
   for(let k=0;k<n&&out.length<cap;k++){
    const a=PI/2-k*TAU/max(n,1)-j*.2
    out.push(new T.Matrix4().compose(new V(0,cy+q*sin(a),cz+q*cos(a)),new T.Quaternion().setFromAxisAngle(new V(0,1,0),PI/2),new V(1,1,L/g.cal.L)))
   }
  }
  return {mats:out,fit:out.length,pitch:0,two:false,L,drum:true}
 }

 // ---------------------------------------------------------------- per gun setup
 function center(o){const b=new T.Box3();o.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh){m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox.clone().applyMatrix4(m.matrix);b.union(bb)}});return b.isEmpty()?null:b.getCenter(new V())}
 function setup(i,model){
  const u=model.userData,g={i,model,u,style:styleOf(i),boreY:u.boreY??.036}
  g.cal=caliber(i,g)
  g.hold=gunHold[i]?.l?new V(...gunHold[i].l):new V(-.042,-.076,-.069)
  if(u.mag){
   g.mag=u.mag;g.magKind=u.magKind||'box'
   if(g.magKind==='drum')g.drum=u.drumAt||[g.boreY-.104,.026,.058,.046]
   if(CLEAR.has(g.magKind)){
    g.mag.traverse(o=>{if(o.isMesh&&!o.userData.gunsmith){o.material=smoked(o.material);o.renderOrder=2}})
   }
   if(g.magKind!=='beltbox'&&!g.drum)g.prof=profile(g.mag)
   const c=center(g.mag)||new V(0,g.boreY-.09,.03)
   g.magCenter=c
   // The way the magazine leaves the well: down its spine.
   if(g.prof){const P=g.prof.path,a=P[0],b=P.at(-1);g.axis=new V(0,a.y-b.y,a.mid-b.mid).normalize();g.grab=new V(0,mix(a.y,b.y,.62),mix(a.mid,b.mid,.62)+.004)}
   else{g.axis=new V(0,1,0);g.grab=c.clone()}
   if(g.magKind==='grip'){g.axis=new V(0,.104,-.021).normalize();g.grab=new V(0,g.boreY-.15,.09)}
   if(g.magKind==='beltbox'){g.axis=new V(0,1,0);g.grab=new V(-.03,g.boreY-.12,-.004)}
   if(!(g.magKind==='beltbox'||g.magKind==='tube'||g.magKind==='none')){
    g.rounds=cartridges(g.mag,g.cal,Math.max(8,Math.min(110,(propCapacity[i]||30)+2)))
    g.follower=mesh(g.mag,new T.BoxGeometry(1,1,1),mats().follower);g.follower.frustumCulled=false;g.follower.scale.setScalar(.001);g.follower.visible=false
    g.follower.renderOrder=1;g.follower.userData.reload=true
    g.rounds.b.userData.tip=true
    // Machine-gun drums and boxes carry belted ammo with a tracer every fourth round.
    if(TRACED.has(i)){g.tracer=new T.InstancedMesh(g.rounds.geo.tip,tracerMat(),g.rounds.n);g.tracer.frustumCulled=false;g.tracer.renderOrder=1;g.tracer.count=0;g.tracer.userData.tip=true;g.mag.add(g.tracer)}
   }
  }
  g.bolt=u.bolt||u.slide;g.boltAt=g.bolt?center(g.bolt):new V(.02,g.boreY+.01,.06)
  g.port=new V(.016,g.boreY+.008,.03)
  g.loadPort=new V(0,g.boreY-.052,.04)
  if(u.pump)g.pumpAt=center(u.pump)
  if(i===4)setupRevolver(g)
  if(i===6)setupBreak(g)
  if(i===8)setupBelt(g)
  // A spare to bring in by hand: shells, speedloader rounds, a spear.
  g.hand=cartridges(model,g.cal,i===4?6:2)
  if(i===4){g.loader=mesh(model,new T.CylinderGeometry(.022,.022,.012,18).rotateX(PI/2),mats().black);g.loader.visible=false;g.loader.frustumCulled=false;g.loader.userData.reload=true}
  g.slots=null;g.cap=-1
  guns.set(i,g)
  return g
 }
 function setupRevolver(g){
  const d=g.u.drum;g.chambers=[]
  g.cyl=cartridges(d,g.cal,6)
  for(let k=0;k<6;k++){const a=(k+.5)*TAU/6;g.chambers.push(new V(.0205*cos(a),.0205*sin(a),.0385-g.cal.L/2))}
  g.cylSpent=cartridges(d,{...g.cal},6);g.cylSpent.a.material=mats().spent;g.cylSpent.b.visible=false
 }
 function setupBreak(g){
  const b=g.u.barrels;g.chambers=[new V(-.0172,.018,-g.cal.L/2+.0012),new V(.0172,.018,-g.cal.L/2+.0012)]
  g.brl=cartridges(b,g.cal,2);g.brlSpent=cartridges(b,g.cal,2);g.brlSpent.a.material=mats().spent
 }
 // The belt is a live thing: it hangs from the feed tray down into the ammo
 // box along one curve, and every shot pulls it up one link. The top round
 // is stripped into the gun, each round climbs a step, a fresh one rises out
 // of the box, the empty link is thrown clear and the hanging belt swings.
 const BELT=13,BELT_N=15
 function setupBelt(g){
  const b=g.u.belt
  b.traverse(o=>{if(o.isMesh)o.visible=false})
  // Light and heavy rounds (gunParts.js) are told apart by their cases.
  const cases=b.children.find(o=>o.isMesh&&[Arsenal.materials().steel,Arsenal.materials().black].includes(o.material)&&!b.children.some(q=>q.material===Arsenal.materials().brass))
  g.link=cartridges(b,{type:'rifle',r:.0054,L:.078},BELT_N)
  if(cases)g.link.a.material=cases.material
  // Every fourth round is a tracer with a painted red tip, as on a real
  // belt, so you can watch the rounds climb into the gun shot by shot.
  g.tracer=new T.InstancedMesh(g.link.geo.tip,tracerMat(),BELT_N);g.tracer.frustumCulled=false;g.tracer.renderOrder=1;g.tracer.count=0;b.add(g.tracer)
  const links=new T.InstancedMesh(new T.BoxGeometry(.0118,.0028,.011),Arsenal.materials().black,BELT_N);links.frustumCulled=false;b.add(links);g.links=links
  g.feed=0;g.slap=0;g.swing=0;g.tug=0
  beltPose(g,BELT)
 }
 // Where along the belt (0 = in the feed tray, 1 = at the lip of the box).
 // Below 0 the round is being stripped sideways into the receiver.
 function beltAt(g,u,out){
  const y=g.boreY
  if(u<0)return out.set(-.026-u*.27,y+.014+u*.03,0)
  // The shot yanks the hanging belt up toward the tray and it swings back.
  const a=u*1.5,sw=g.slap*sin(g.swing)*.011*u,lift=g.tug*.009*u
  return out.set(-.026-.04*sin(a)+sw+lift*.4,y+.014-.095*(1-cos(a))*1.25-.02*u+lift,sw*.5)
 }
 const beltP=new V(),beltN=new V(),beltQ=new T.Quaternion(),beltE=new T.Euler(),ONE=new V(1,1,1),beltO=new V()
 function beltPose(g,count){
  // Round k (0 = next to fire) sits at (k+feed)/12; the one just fired at k=-1.
  // Each link lies along the curve, so the rounds turn as they come round it.
  const n=Math.min(count,BELT_N),f=Math.min(g.feed||0,1)
  let m=0,mt=0
  for(let k=-1;k<n;k++){
   const u=(k+f)/(BELT-1)
   if(u>1.001||u<-1/(BELT-1)+.004)continue
   if(m>=BELT_N)break
   beltAt(g,u,beltP);beltAt(g,u+.02,beltN)
   // The link plate lies along the belt (it is symmetric, so the direction
   // along the curve does not matter); a round being stripped tips into the tray.
   const ang=u<0?0:Math.atan2(beltN.y-beltP.y,beltN.x-beltP.x)
   beltQ.setFromEuler(beltE.set(u<0?u*4:0,0,ang))
   beltO.set(beltP.x,beltP.y,beltP.z-.009)
   g.link.a.setMatrixAt(m,tmpM.compose(beltO,beltQ,ONE))
   if((count-k)%4===0)g.tracer.setMatrixAt(mt++,tmpM)
   else g.link.b.setMatrixAt(m-mt,tmpM)
   beltO.set(beltP.x,beltP.y,beltP.z+.004)
   g.links.setMatrixAt(m,tmpM.compose(beltO,beltQ,ONE))
   m++
  }
  g.link.a.count=m;g.link.b.count=m-mt;g.tracer.count=mt;g.links.count=m
  for(const o of [g.link.a,g.link.b,g.tracer,g.links])o.instanceMatrix.needsUpdate=true
 }
 // Each shot: the belt has one more link to climb, and it gets a kick.
 function beltShot(g,shots){
  g.feed=Math.min(1.6,(g.feed||0)+shots)
  g.slap=Math.min(1,g.slap+.6);g.tug=1
  // The empty link drops out of the right side of the feed tray.
  if(g.model.visible!==false){
   g.model.updateWorldMatrix(true,false)
   const o=g.model.localToWorld(new V(.03,g.boreY+.004,.004)),q=g.model.getWorldQuaternion(tmpQ)
   const right=new V(1,0,0).applyQuaternion(q)
   throwCase(g,o,right.multiplyScalar(.7+Math.random()*.4).add(new V(0,-.2,.1)),false,'link')
  }
 }
 function beltTick(g,dt){
  // One link per shot, pulled up in a quick snap and held, so even a long
  // burst steps visibly instead of blurring.
  if(g.feed>0){
   const rate=1/Math.max(.05,Math.min(.08,(gunWait[g.i]||.09)*.75))
   g.feed=Math.max(0,g.feed-dt*rate*(g.feed>1?1.6:1))
  }
  g.swing+=dt*22;g.slap*=Math.exp(-dt*3.5);g.tug*=Math.exp(-dt*16)
  if(g.slap<.002)g.slap=0
  if(g.tug<.002)g.tug=0
 }
 function prepare(){
  for(let i=1;i<viewModels.length;i++)if(viewModels[i]?.userData&&viewModels[i].isGroup&&viewModels[i].name)try{setup(i,viewModels[i])}catch(e){console.warn('reload setup',i,e)}
 }
 function rifleBody(){return rig?.children.find(o=>o.name==='AR-07 body')}
 // Another body for the same gun (gunParts.js): its magazine, bolt and hands are
 // measured once, and kept for the next time it is put on.
 const kept=new WeakMap()
 function wear(i,model){
  const was=guns.get(i);if(was?.model===model)return
  if(was)kept.set(was.model,was)
  if(kept.has(model))guns.set(i,kept.get(model));else if(i||model.userData.mag)try{setup(i,model)}catch(e){console.warn('reload setup',i,e)}
  plan=null
 }
 function gunFor(i){
  if(guns.has(i))return guns.get(i)
  if(i===0){const b=rifleBody();if(b?.userData.mag)return setup(0,b)}
  return null
 }

 // ---------------------------------------------------------------- the plan
 function begin(){
  const i=propIndex,g=gunFor(i)
  const cap=propCapacity[i]
  plan={i,from:ammo,empty:ammo===0,missing:cap-ammo,dropped:false,fresh:false,loaded:false,shells:0,cases:false,last:0,style:g?.style||'mag'}
  if(plan.style==='tube'||plan.style==='lever')plan.pace=clamp(1.9/(.55+.3*plan.missing),.38,1.6)
  noise(2250,.08,.05)
 }
 const pace=()=>plan&&reload>0?plan.pace||1:1
 // When the rounds count, per style.
 const FILL={mag:.585,bolt:.585,belt:.6,pistol:.548,revolver:.55,break:.556,single:.56}
 const window_=[.12,.84]
 function shellAt(k,n){return window_[0]+(window_[1]-window_[0])*(k+.72)/n}
 // GunFeel calls this as the timer runs. It decides when rounds go in.
 function load(was,at,done){
  if(!plan||plan.i!==propIndex)begin()
  const cap=propCapacity[propIndex]
  if(plan.style==='tube'||plan.style==='lever'){
   const n=max(1,plan.missing)
   for(let k=0;k<n;k++){const s=shellAt(k,n);if(was<s&&at>=s&&ammo<cap){ammo++;plan.shells++;noise(1500,.12,.05);tone(620,300,.04,.05)}}
   if(done){while(plan.shells<plan.missing&&ammo<cap){ammo++;plan.shells++}}
  }else{
   const f=FILL[plan.style]??.6
   if(was<f&&at>=f||done&&!plan.loaded){if(!plan.loaded){ammo=cap;plan.loaded=true;$('ammoArt')?.animate([{opacity:.1},{opacity:1}],{duration:245})}}
  }
  if(done)plan=null
  return true
 }
 // Pump and lever guns stop loading to fire, as long as there is a shell in.
 function cancelForFire(){
  if(!plan||!(reload>0)||ammo<=0)return false
  if(plan.style!=='tube'&&plan.style!=='lever')return false
  plan=null;return true
 }

 // ---------------------------------------------------------------- sounds
 function cue(t,a,b,f){if(plan&&plan.last<t&&a<=t&&plan.last<a||false)f()}
 function sounds(g,t){
  if(!plan)return
  const p=plan.last,hit=x=>p<x&&t>=x,s=plan.style
  // Each noise lands on the moment the hand does it (see choreo).
  if(s==='mag'||s==='bolt'||s==='belt'){
   const how=s==='belt'?'none':chargeOf(g),work=(plan.empty||s==='bolt')&&how!=='none',big=s==='belt'||g.drum?.72:1
   if(hit(.09))noise(1100,.05,.07)
   if(hit(.128)){noise(2600*big,.17,.03);noise(900*big,.09,.1,.02)}
   if(hit(.31))noise(420,.05,.16)
   if(hit(.5))noise(1250*big,.09,.06)
   if(hit(.568)){noise(2250*big,.3,.05);noise(700*big,.14,.05);tone(390*big,178*big,.09,.09)}
   if(work&&how==='catch'&&hit(.712)){noise(2300,.32,.07);tone(250,120,.11,.12)}
   if(work&&how==='right'){
    if(s==='bolt'&&hit(.67))noise(2300,.12,.03)
    if(hit(.69))noise(1700,.2,.07)
    if(hit(s==='bolt'?.758:.75)){noise(2100,.3,.08);tone(240,120,.1,.12)}
   }
   if(work&&how==='left'){if(hit(.667))noise(1700,.2,.07);if(hit(.724)){noise(2100,.3,.08);tone(240,120,.1,.12)}}
   if(!work&&s!=='belt'&&hit(.653))noise(800,.12,.05)
   if(s==='belt'){if(hit(.64))noise(1400,.09,.12);if(hit(.73)){noise(1500,.26,.07);tone(210,110,.1,.12)}}
  }
  if(s==='pistol'){
   if(hit(.072))noise(2700,.15,.03)
   if(hit(.29))noise(420,.05,.14)
   if(hit(.475))noise(1250,.08,.05)
   if(hit(.542)){noise(2300,.26,.05);tone(420,200,.07,.08)}
   if(plan.empty&&hit(.637)){noise(2400,.32,.06);tone(300,140,.08,.1)}
  }
  if(s==='revolver'){
   if(hit(.075))noise(2400,.14,.04)
   if(hit(.2)){noise(1900,.12,.05);for(let k=0;k<6;k++)tone(3300+k*140,3100,.03,.04,.12+k*.045)}
   if(hit(.545))noise(1600,.14,.05)
   if(hit(.688)){noise(2600,.24,.05);tone(500,260,.05,.07)}
  }
  if(s==='break'){
   if(hit(.09)){noise(1800,.17,.06);tone(300,150,.06,.08)}
   if(hit(.18)){noise(900,.08,.06);tone(2200,2000,.04,.05,.35)}
   if(hit(.548))noise(1500,.12,.05)
   if(hit(.68)){noise(2100,.3,.07);tone(260,130,.08,.12)}
  }
  if((s==='tube'||s==='lever')&&plan.empty){if(hit(.9))noise(1500,.18,.07);if(hit(.95)){noise(1900,.25,.07);tone(260,130,.07,.1)}}
  if(s==='single'){if(hit(.1))noise(1700,.17,.06);if(hit(.553))noise(1500,.1,.05);if(hit(.65)){noise(2100,.26,.06)}}
 }

 // ---------------------------------------------------------------- choreography
 // 2.26: the whole reload is one continuous performance. The gun rides smooth
 // curves between working positions and is knocked about by what happens to it
 // (the magazine torn out, the new one driven home, the bolt slamming shut).
 // The magazine is carried by the hand, with its own turn and tilt. Hands are
 // placed by what they touch: a point, the way the fingers go, and the way the
 // back of the hand faces, fitted to each gun's own shape.
 const S=x=>smooth(clamp(x)),GLOVE=.79
 const v3=(x,y,z)=>new V(x,y,z)
 // Smooth curve through keys [t, a, b, c...]: passes through every one, never
 // overshoots it, and does not stop dead in between.
 function curve(keys,t,ch){
  const n=keys.length
  if(t<=keys[0][0])return keys[0][ch]
  if(t>=keys[n-1][0])return keys[n-1][ch]
  let k=1;while(t>keys[k][0])k++
  const a=keys[k-1],b=keys[k],h=b[0]-a[0],d=(b[ch]-a[ch])/h
  const side=(p,q,r)=>{const u=(q[ch]-p[ch])/(q[0]-p[0]),w=(r[ch]-q[ch])/(r[0]-q[0]);if(u*w<=0)return 0;const hu=q[0]-p[0],hw=r[0]-q[0];return 3*(hu+hw)/((2*hw+hu)/u+(hw+2*hu)/w)}
  const m0=k>1?side(keys[k-2],a,b):0,m1=k<n-1?side(a,b,keys[k+1]):0
  const s=(t-a[0])/h,s2=s*s,s3=s2*s
  return a[ch]+h*(m0*(s3-2*s2+s)+m1*(s3-s2))+(b[ch]-a[ch])*(3*s2-2*s3)
 }
 // A knock: rings and dies away, in real seconds whatever the reload's length.
 function knock(t,at,dur,freq=26,damp=11){
  const s=(t-at)*dur
  return s<=0||s>.7?0:Math.exp(-damp*s)*sin(freq*s)
 }
 // ---- hands. Glove space: fingers +y, back of the hand +x, little finger +z.
 // Points of the glove that do the touching, for a left hand.
 // Where the elbows are, in view: low and left, low and right, and out to the
 // side or underneath when the arm would otherwise cover the work.
 const ELBOW_L=v3(-.36,-.5,-.02),ELBOW_R=v3(.381,-.428,-.03),ELBOW_OUT=v3(-.4,-.72,-.3),ELBOW_LOW=v3(-.2,-.68,-.16)
 const FIST=v3(-.044,.112,-.012),PALM=v3(-.024,.095,-.008),TIPS=v3(-.078,.142,-.058)
 const R_SIDE=[v3(.35,0,-.94),v3(-1,0,-.35)],  // palm right, little finger down: round a magazine
  R_UNDER=[v3(.72,.12,-.68),v3(-.3,-.95,0)],   // palm up: under a fore-end
  R_HEEL=[v3(.3,.42,-.86),v3(-.45,-.85,-.25)], // heel of the hand under a pistol magazine
  R_PUSH=[v3(.1,.16,-.98),v3(-1,.1,-.1)],     // flat hand against the left side
  R_FEED=[v3(.5,.42,-.76),v3(-.5,-.85,0)],     // thumbing a shell up into a port
  R_POUCH=[v3(.15,-.55,-.8),v3(-.9,.1,-.3)],
  R_LAY=[v3(.6,.52,-.6),v3(-.62,.76,.02),ELBOW_OUT],    // palm down, laying a belt in
  R_HOOK=[v3(.42,.66,-.62),v3(-.86,.2,-.45),ELBOW_OUT]      // fingers round a charging handle on the left
 const OPEN={open:.55,pinch:0,flat:.1},HOLD={open:.3,pinch:0,flat:0},SNUG={open:.12,pinch:0,flat:0},FLAT={open:.1,pinch:0,flat:.8},PINCH={open:.05,pinch:.75,flat:0}
 const hx=new V(),hy=new V(),hz=new V(),hm=new T.Matrix4()
 function grasp(at,[F,D,E],left,f=HOLD,c=FIST){
  hy.copy(F).normalize();hx.copy(D).addScaledVector(hy,-D.dot(hy)).normalize();if(!left)hx.negate()
  hz.crossVectors(hx,hy)
  const q=new T.Quaternion().setFromRotationMatrix(hm.makeBasis(hx,hy,hz))
  return {p:at.clone().sub(v3(left?c.x:-c.x,c.y,c.z).multiplyScalar(GLOVE).applyQuaternion(q)),q,f,e:E||(left?ELBOW_L:ELBOW_R)}
 }
 function shift(h,x,y,z){return {...h,p:h.p.clone().add(v3(x,y,z))}}
 // keys: [[t, hand], ...]
 function reachTo(keys,t){
  const n=keys.length
  if(t<=keys[0][0])return keys[0][1]
  if(t>=keys[n-1][0])return keys[n-1][1]
  let k=1;while(t>keys[k][0])k++
  const flatKeys=keys.slice(max(0,k-2),k+2).map(([at,h])=>[at,h.p.x,h.p.y,h.p.z])
  const [t0,a]=keys[k-1],[t1,b]=keys[k],s=S((t-t0)/(t1-t0))
  return {p:v3(curve(flatKeys,t,1),curve(flatKeys,t,2),curve(flatKeys,t,3)),q:a.q.clone().slerp(b.q,s),e:a.e.clone().lerp(b.e,s),
   f:{open:mix(a.f.open,b.f.open,s),pinch:mix(a.f.pinch,b.f.pinch,s),flat:mix(a.f.flat,b.f.flat,s)}}
 }
 // Where the hands rest, measured on the gun itself so any shape is held.
 function solidParts(g){
  const out=[],mag=g.u.mag
  g.model.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.userData.reload||o.isSprite)return
   for(let p=o;p&&p!==g.model;p=p.parent)if(p===mag)return
   out.push(o)
  })
  return out
 }
 function feel(g,parts,from,dir,far){
  const q=g.model.getWorldQuaternion(new T.Quaternion())
  ray.set(g.model.localToWorld(from.clone()),dir.clone().applyQuaternion(q));ray.near=0;ray.far=far
  const h=ray.intersectObjects(parts,false)[0]
  return h?g.model.worldToLocal(h.point.clone()):null
 }
 function fitHands(g){
  g.model.updateWorldMatrix(true,true)
  const parts=solidParts(g),hand=gunHold[g.i],long=hand?!!hand.long:g.i!==1
  const back=v3(0,0,-1),ahead=v3(0,0,1),upward=v3(0,1,0)
  // Two slices through the grip give its middle and its rake.
  const slice=(y,z0,z1)=>{const a=feel(g,parts,v3(0,y,z1),back,z1-z0),b=feel(g,parts,v3(0,y,z0),ahead,z1-z0);return a&&b&&a.z-b.z>.015&&a.z-b.z<.09?v3(0,y,(a.z+b.z)/2):null}
  const [z0,z1]=long?[.1,.3]:[.045,.2],hi=slice(g.boreY-.1,z0,z1),lo=slice(g.boreY-(long?.135:.13),z0,z1)
  let at,down
  if(hi&&lo){down=lo.clone().sub(hi).normalize();at=hi.clone().addScaledVector(down,-.004)}
  else if(long){at=v3(0,g.boreY-.068,.2);down=v3(0,-.62,.78)} // the wrist of a straight stock
  else{at=v3(0,g.boreY-.1,.085);down=v3(0,-.97,.24)}
  const fore=v3(0,down.z,-down.y).normalize() // forward, square to the grip
  fore.z=-abs(fore.z);if(fore.y*down.y+fore.z*down.z>.01)fore.y*=-1
  g.gripAt=at;g.gripDown=down
  g.restR=grasp(at.clone().add(v3(.004,0,.004)),[fore.clone().add(v3(-.22,0,0)),v3(1,0,-.22)],false,{open:.2,pinch:.1,flat:0})
  if(g.i===0){ // the issued rifle's own support glove, so the change-over is not seen
   g.restL={p:v3(-.016,-.028,-.129),q:new T.Quaternion().setFromEuler(new T.Euler(-.15,0,-.48)),f:SNUG,e:ELBOW_L}
   g.restL.p.sub(FIST.clone().multiplyScalar(.84).applyQuaternion(g.restL.q))
  }else if(!long){
   // Cupped round the front of the other hand.
   g.restL=grasp(at.clone().add(v3(-.014,-.006,-.026)),[v3(.42,.1,-.9),v3(-1,-.1,-.42)],true,{open:.42,pinch:0,flat:0})
  }else{
   const z=(hand?.l||[0,0,-.13])[2],under=(q)=>feel(g,parts,v3(0,-.3,q),upward,.5)?.y
   const y=under(z)??g.boreY-.05,near=[under(z-.045),under(z+.045)].filter(n=>n!==undefined&&n>y+.03)
   if(near.length){ // a vertical foregrip
    g.restL=grasp(v3(0,mix(y,max(...near),.5),z),R_SIDE,true,SNUG)
   }else g.restL=grasp(v3(-.004,y-.002,z),R_UNDER,true,HOLD,PALM)
  }
  // Round the magazine.
  if(g.grab){
   const wide=g.drum?.03:g.magKind==='beltbox'?.03:0
   if(g.magKind==='grip')g.magHand=grasp(v3(0,g.boreY-.152,.1),R_HEEL,true,{open:.5,pinch:0,flat:0},PALM)
   // Low on it, so the rounds show above the hand.
   else g.magHand=grasp(g.grab.clone().addScaledVector(g.axis,g.prof?-min(.034,g.prof.length*.24):0).add(v3(-wide,0,0)),R_SIDE,true,wide?OPEN:{open:.34,pinch:0,flat:0})
  }
 }
 // How the action is closed from empty: 'catch' slaps the bolt release, 'left'
 // pulls a handle on the left, 'right' takes the firing hand off to do it.
 function chargeOf(g){
  if(g.style==='bolt')return 'right'
  if(g.style!=='mag'||!g.bolt)return 'none'
  if(g.magKind==='stanag')return 'catch'
  return g.boltAt.x<0?'left':'right'
 }
 const POUCH=v3(-.25,-.38,.1)
 // Round the handle of a hand-worked bolt, which turns up about its own middle
 // before it slides (the same path partsFor and GunMotion.parts give the bolt).
 const R_BOLT=[v3(-.5,.05,-.86),v3(.72,.68,-.3)]
 function boltHand(g,turn,pull){
  const k=GunMotion.knob(g.i),h=g.bolt.userData.home.p,a=1.02*turn,c=cos(a),s=sin(a)
  return grasp(v3(h.x+k.x*c-k.y*s+.038*s,h.y+k.x*s+k.y*c+.038-.038*c,h.z+k.z+.072*pull),R_BOLT,false,SNUG)
 }
 // An automatic run dry waits with its action open (GunMotion.parts), except an AK.
 const heldOpen=g=>g.style==='mag'&&!!g.bolt&&g.u.bolt===g.bolt&&!g.u.pump&&!GunMotion.AK.has(g.i)&&GunSound.actions[g.i]==='auto'
 // Gun poses: [x, y, z, pitch, yaw, roll] added to where it is held.
 const REST=[0,0,0,0,0,0]
 function poseOf(out,keys,t){
  const g=ch=>curve(keys,t,ch)
  out.pos.set(g(1),g(2),g(3));out.rot.set(g(4),g(5),g(6))
 }
 function bump(out,k,x,y,z,rx,ry,rz){out.pos.x+=k*x;out.pos.y+=k*y;out.pos.z+=k*z;out.rot.x+=k*rx;out.rot.y+=k*ry;out.rot.z+=k*rz}
 function choreo(g,at){
  if(!g.restL)fitHands(g)
  const s=g.style,t=at,dur=SPAN/((gunReload[g.i]||1)*(plan?.pace||1)),empty=!!plan?.empty
  const out={pos:new V(),rot:new V(),left:g.restL,right:g.restR,mag:null,magShow:true,bolt:0,boltTurn:0,pump:0,fresh:false,t}
  const K=(when,f,d)=>knock(t,when,dur,f,d)
  // Never quite still: breath and the weight of the gun on one hand.
  const w=S(t/.1)*(1-S((t-.86)/.14)),clock=at*dur
  const drop=g.axis?g.axis.clone().negate():v3(0,-1,0)
  // The magazine: [t, x, y, z, turn x, turn z] from its home in the well.
  const carried=(keys)=>{out.mag={at:v3(curve(keys,t,1),curve(keys,t,2),curve(keys,t,3)),turn:new T.Quaternion().setFromEuler(new T.Euler(curve(keys,t,4),0,curve(keys,t,5)))}}
  const withMag=m=>{ // the hand, moved exactly as the magazine is
   const o=g.magHand.p.clone().sub(g.grab).applyQuaternion(m.turn).add(g.grab).add(m.at)
   return {p:o,q:m.turn.clone().multiply(g.magHand.q),f:g.magHand.f,e:g.magHand.e}
  }
  const magAt=(x,y,z,rx,rz)=>({at:v3(x,y,z),turn:new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz))})
  if(s==='mag'||s==='bolt'||s==='belt'){
   const heavy=s==='belt'||g.drum?1.5:1,box=s==='belt',how=box?'none':chargeOf(g),work=(empty||s==='bolt')&&how!=='none'
   const rock=['curve','ak'].includes(g.magKind)?.42:0
   const up=g.i===0?.062:.03,look=[-.056,.078+up,.004,.2,.3,-.46],low=[-.036,.05+up*.7,.012,.1,.2,-.3],meet=[-.062,.092+up,0,.25,.32,-.52]
   const keys=[[0,...REST],[.085,...look],[.14,...look],[.21,-.05,.07+up,.014,.17,.27,-.4],[.34,...low],[.47,...meet],[.6,...meet]]
   if(work&&how==='right')keys.push([.69,-.075,.07,.006,.16,.06,.2],[.76,-.075,.066,.01,.15,.07,.22])
   else if(work&&how==='left'||box)keys.push([.67,-.02,.035,.0,.13,.24,-.24],[.75,-.018,.03,.004,.11,.22,-.2])
   else if(work)keys.push([.67,-.055,.07+up,.01,.17,.3,-.36],[.74,-.052,.064+up,.012,.15,.28,-.32])
   else keys.push([.68,-.04,.055+up*.8,.018,.13,.2,-.3])
   keys.push([.9,.002,-.006,.004,-.016,-.01,.02],[1,...REST])
   if(g.grab.z>.15)for(const k of keys)if(k[0]>.05&&k[0]<.62){k[1]-=.05;k[2]+=.055;k[3]-=.2;k[4]+=.1} // a magazine behind the grip: held out to see it
   poseOf(out,keys,t)
   // Out: down the well, clear, and flung away to the left. In: up from the
   // belt at a slant, find the well, rock it straight, drive it home.
   const D=n=>drop.clone().multiplyScalar(n),a=D(.035),b=D(.115),c=D(.17),e=D(.15),f=D(.07),h=D(.05),pouch=POUCH.clone().sub(g.grab)
   const OUT=[[.125,0,0,0,0,0],[.15,...a.toArray(),rock*.7,0],[.18,b.x-.02,b.y,b.z+.004,rock*.6+.08,.1],[.215,c.x-.13,c.y-.03,c.z+.05,.5,.75],[.24,c.x-.18,c.y-.1,c.z+.07,.7,1]]
   const IN=[[.36,pouch.x,pouch.y,pouch.z,-.5,.55],[.45,e.x-.07,e.y,e.z+.03,-.12+rock,.3],[.505,f.x-.006,f.y,f.z,rock*.8,.05],[.54,...h.toArray(),rock*.55,.012],[.578,0,0,0,0,0]]
   const at1=(K,i)=>magAt(...K[i].slice(1,4),K[i][4],K[i][5])
   if(t>=.125&&t<.205)carried(OUT);else if(t>=.205&&t<.36)out.magShow=false;else if(t>=.36&&t<.578){carried(IN);out.fresh=true}
   const pouchHand=grasp(POUCH.clone(),R_POUCH,true,OPEN)
   if(t>=.125&&t<.205||t>=.36&&t<.578)out.left=withMag(out.mag)
   else if(t<.125)out.left=reachTo([[0,g.restL],[.012,g.restL],[.085,shift(g.magHand,-.022,-.012,.004)],[.108,g.magHand],[.125,g.magHand]],t)
   else if(t<.36)out.left=reachTo([[.205,withMag((()=>{const m={};const o=out.mag;m.at=v3(curve(OUT,.205,1),curve(OUT,.205,2),curve(OUT,.205,3));m.turn=new T.Quaternion().setFromEuler(new T.Euler(curve(OUT,.205,4),0,curve(OUT,.205,5)));out.mag=o;return m})())],[.235,shift(withMag(at1(OUT,3)),-.03,-.03,.01)],[.31,pouchHand],[.36,withMag(at1(IN,0))]],t)
   else{
    const seated=g.magHand
    let k=[[.578,seated],[.6,seated]]
    if(work&&how==='catch'){
     const y=g.boreY-.03,z=.062
     k.push([.655,grasp(v3(-.068,y,z+.01),R_PUSH,true,FLAT,PALM)],[.69,grasp(v3(-.082,y+.004,z+.012),R_PUSH,true,FLAT,PALM)],[.715,grasp(v3(-.021,y,z),R_PUSH,true,FLAT,PALM)],[.735,grasp(v3(-.03,y,z),R_PUSH,true,FLAT,PALM)],[.88,g.restL])
    }else if(work&&how==='left'){
     const l=empty&&heldOpen(g)?.05:0,n=g.boltAt.clone().add(v3(-.012,.004,0)),hook=(dx,dy,dz)=>grasp(n.clone().add(v3(dx,dy-.014,dz)),R_HOOK,true,SNUG)
     k.push([.645,hook(-.02,.012,l-.012)],[.665,hook(0,0,l)],[.695,hook(0,0,.054)],[.715,hook(-.004,.002,.054)],[.75,hook(-.045,.02,.07)],[.89,g.restL])
    }else if(work)k.push([.68,g.restL])
    else if(box)k=[[.578,seated],[.6,seated],[.635,grasp(v3(-.055,g.boreY+.03,0),R_LAY,true,OPEN)],[.69,grasp(v3(-.012,g.boreY+.034,0),R_LAY,true,FLAT,PALM)],[.74,grasp(v3(-.012,g.boreY+.024,0),R_LAY,true,FLAT,PALM)],[.9,g.restL]]
    else k.push([.632,shift(seated,-.012,-.045,.008)],[.655,shift(seated,-.004,-.004,0)],[.675,shift(seated,-.01,-.02,.004)],[.88,g.restL])
    k.push([1,g.restL]);out.left=reachTo(k,t)
   }
   if(work&&how==='right'){
    const bolt=s==='bolt',n=g.boltAt.clone().add(v3(.012,.002,0)),l=empty&&heldOpen(g)?.05:0
    const hook=(dx,dy,dz)=>grasp(n.clone().add(v3(dx,dy,dz)),R_BOLT,false,SNUG)
    out.right=reachTo(bolt?[[0,g.restR],[.6,g.restR],[.655,shift(boltHand(g,0,0),.016,0,.012)],[.67,boltHand(g,0,0)],[.688,boltHand(g,1,0)],[.72,boltHand(g,1,1)],[.74,boltHand(g,1,1)],[.765,boltHand(g,1,0)],[.785,boltHand(g,0,0)],[.86,g.restR],[1,g.restR]]
     :[[0,g.restR],[.6,g.restR],[.655,hook(.016,0,l+.012)],[.67,hook(0,0,l)],[.688,hook(.004,0,l)],[.72,hook(.004,0,.056)],[.74,hook(.004,0,.056)],[.765,hook(.03,.012,.075)],[.79,hook(.03,.004,.08)],[.86,g.restR],[1,g.restR]],t)
    if(bolt)out.boltTurn=S((t-.67)/.018)*(1-S((t-.765)/.02))
    out.bolt=mix(l?1:0,l?1.1:1,S((t-.688)/.032))*(1-S((t-.742)/(bolt?.023:.01)))
    bump(out,K(.688,20,12),0,-.004,.014,.05,.02,-.03);bump(out,K(bolt?.765:.752,30,13),0,.004,-.018,-.06,0,.05)
   }else if(work&&how==='left'){
    const l=empty&&heldOpen(g)
    out.bolt=mix(l?1:0,l?1.08:1,S((t-.665)/.03))*(1-S((t-.718)/.01))
    bump(out,K(.665,20,12),0,-.004,.016,.05,.04,.02);bump(out,K(.728,30,13),0,.004,-.02,-.07,-.02,-.03)
   }else if(work){ // the bolt has been locked back since the last shot
    out.bolt=1-S((t-.715)/.012)
    bump(out,K(.715,30,12),.014,.003,-.016,-.05,-.06,.07)
   }
   // Torn out, driven home, and (from full) the slap underneath.
   bump(out,K(.13,22,10)*heavy,-.006,-.016,.004,-.05,.03,-.06)
   bump(out,K(.505,34,20),-.002,.004,0,.015,0,-.02)
   bump(out,K(.572,27,10)*heavy,-.004,.026,.004,.075,.02,.045)
   if(!work&&!box)bump(out,K(.655,30,13),0,.013,0,.04,0,.02)
   if(box)bump(out,K(.73,26,12),0,-.016,0,-.06,0,.03)
  }
  if(s==='pistol'){
   poseOf(out,[[0,...REST],[.08,-.045,.085,.02,.3,.24,-.34],[.15,-.045,.09,.02,.3,.25,-.36],[.3,-.034,.07,.022,.2,.18,-.24],[.45,-.05,.1,.016,.34,.26,-.4],[.58,-.05,.1,.016,.33,.26,-.38],[.68,-.03,.06,.012,.16,.14,-.18],[.88,.001,-.005,.002,-.02,-.01,.02],[1,...REST]],t)
   // Dropped free by its own weight; the hand is already going for the next.
   const fall=(t-.085)*dur,gone=.14
   if(fall>=0&&t<.36){const d=min(gone,.4*fall+4.9*fall*fall);if(d<gone&&!plan?.dropped)out.mag={at:drop.clone().multiplyScalar(d),turn:new T.Quaternion()};else out.magShow=false}
   const pouch=POUCH.clone().sub(g.grab),e=drop.clone().multiplyScalar(.13),f=drop.clone().multiplyScalar(.075),h=drop.clone().multiplyScalar(.05)
   const IN=[[.33,pouch.x,pouch.y,pouch.z,-.5,.6],[.435,e.x-.05,e.y,e.z+.03,-.24,.3],[.48,f.x-.004,f.y,f.z,-.04,.04],[.51,...h.toArray(),0,0],[.548,0,0,0,0,0]]
   if(t>=.33&&t<.548){out.magShow=true;carried(IN);out.fresh=true;out.left=withMag(out.mag)}
   else if(t<.33)out.left=reachTo([[0,g.restL],[.02,g.restL],[.09,shift(g.restL,-.07,-.05,.05)],[.24,grasp(POUCH.clone(),R_POUCH,true,OPEN)],[.29,grasp(POUCH.clone(),R_POUCH,true,OPEN)],[.33,withMag(magAt(pouch.x,pouch.y,pouch.z,-.5,.6))]],t)
   else out.left=reachTo([[.548,g.magHand],[.575,shift(g.magHand,0,-.004,0)],[.65,shift(g.restL,-.04,-.045,.01)],[.8,g.restL],[1,g.restL]],t)
   out.slideLock=empty?1-S((t-.64)/.012):0
   bump(out,K(.075,24,14),0,-.006,.002,.05,0,.04);bump(out,K(.542,28,11),0,.026,.002,.09,0,.04)
   if(empty)bump(out,K(.64,34,13),0,.006,-.018,-.13,0,.05)
  }
  if(s==='revolver'){
   out.cylinder=S((t-.06)/.07)*(1-S((t-.655)/.045))
   // Muzzle up to throw the empties, then down to feed.
   poseOf(out,[[0,...REST],[.1,-.035,.05,.03,.26,.22,-.42],[.2,-.045,.085,.05,1.02,.12,-.3],[.27,-.045,.08,.05,1,.12,-.3],[.4,-.05,.075,.03,-.02,.3,-.5],[.6,-.05,.08,.03,.02,.3,-.5],[.7,-.03,.05,.02,.12,.12,-.1],[.88,.001,-.005,.002,-.02,-.01,.02],[1,...REST]],t)
   const cyl=v3(-.05,g.boreY-.012,-.002),rear=v3(-.05,g.boreY-.01,.07),tips=[v3(.4,.62,-.68),v3(-.85,.1,-.45),ELBOW_LOW],feed=[v3(.3,.8,-.52),v3(-.62,-.1,-.75),ELBOW_LOW]
   const kh=[[0,g.restL],[.06,grasp(cyl.clone().add(v3(-.004,0,0)),tips,true,HOLD)],[.14,grasp(cyl,tips,true,HOLD)],[.2,grasp(cyl.clone().add(v3(-.006,-.004,-.05)),R_PUSH,true,FLAT,PALM)],[.235,grasp(cyl.clone().add(v3(-.006,-.004,-.032)),R_PUSH,true,FLAT,PALM)],[.33,grasp(POUCH.clone(),R_POUCH,true,OPEN)],[.38,grasp(POUCH.clone(),R_POUCH,true,HOLD)],[.48,grasp(rear.clone().add(v3(-.02,.01,.05)),feed,true,PINCH,TIPS)],[.55,grasp(rear,feed,true,PINCH,TIPS)],[.59,grasp(rear.clone().add(v3(-.03,-.03,.03)),feed,true,OPEN,TIPS)],[.645,grasp(cyl.clone().add(v3(-.03,0,0)),R_PUSH,true,FLAT,PALM)],[.7,grasp(v3(-.026,g.boreY-.01,-.002),R_PUSH,true,FLAT,PALM)],[.84,g.restL],[1,g.restL]]
   out.left=reachTo(kh,t);out.at=curve3([[.36,POUCH],[.48,rear.clone().add(v3(-.02,.01,.05))],[.55,rear]],t)
   out.eject=S((t-.2)/.03);out.speed=t>=.38&&t<.56
   bump(out,K(.2,26,12),0,.01,.012,.09,0,0);bump(out,K(.548,30,14),0,-.008,-.01,-.06,0,.03);bump(out,K(.69,30,12),.012,.004,0,-.04,-.05,.1)
  }
  if(s==='break'){
   out.open=S((t-.07)/.05)*(1-S((t-.655)/.03))
   poseOf(out,[[0,...REST],[.07,-.03,.03,.02,.06,.16,-.2],[.13,-.045,.05,.03,.26,.22,-.34],[.24,-.045,.07,.045,.34,.22,-.36],[.42,-.05,.075,.03,.2,.26,-.42],[.58,-.05,.075,.03,.2,.26,-.42],[.65,-.04,.05,.02,-.04,.16,-.24],[.72,-.03,.045,.015,.12,.12,-.14],[.88,.001,-.006,.002,-.02,-.01,.02],[1,...REST]],t)
   const breech=v3(-.002,g.boreY+.03,.03),feed=[v3(.6,.55,-.58),v3(-.74,.2,-.62),ELBOW_OUT],tilt=out.open*.05
   const held=shift(g.restL,0,-tilt,0)
   out.left=reachTo([[0,g.restL],[.07,g.restL],[.12,shift(g.restL,0,-.05,.004)],[.17,shift(g.restL,-.01,-.05,.01)],[.29,grasp(POUCH.clone(),R_POUCH,true,OPEN)],[.36,grasp(POUCH.clone(),R_POUCH,true,PINCH)],[.47,grasp(breech.clone().add(v3(-.02,.05,.07)),feed,true,PINCH,TIPS)],[.53,grasp(breech.clone().add(v3(0,.012,.026)),feed,true,PINCH,TIPS)],[.558,grasp(breech,feed,true,PINCH,TIPS)],[.6,shift(held,-.03,-.03,.03)],[.64,shift(g.restL,0,-.05,.004)],[.685,g.restL],[1,g.restL]],t)
   out.at=curve3([[.36,POUCH],[.47,breech.clone().add(v3(-.02,.05,.07))],[.53,breech.clone().add(v3(0,.012,.026))],[.558,breech]],t)
   out.eject=S((t-.18)/.05);out.carry=t>=.38&&t<.556
   bump(out,K(.11,24,10),0,-.012,.008,.08,0,-.05);bump(out,K(.18,26,14),0,.008,.004,.05,0,0);bump(out,K(.55,30,14),0,-.008,0,-.05,0,0);bump(out,K(.682,30,11),0,.016,-.006,.1,0,.08)
  }
  if(s==='tube'||s==='lever'){
   const n=max(1,plan?.missing||1),a=window_[0],b=window_[1],span=(b-a)/n,port=g.loadPort,rack=empty
   const work=[-.055,.085,.02,.16,.3,-.62]
   poseOf(out,[[0,...REST],[a*.8,...work],[b,...work],...(rack?[[b+.045,-.02,.03,.01,.08,.1,-.16],[.955,-.018,.026,.012,.07,.09,-.14]]:[[.93,-.004,0,.002,0,0,-.02]]),[1,...REST]],t)
   const below=port.clone().add(v3(-.035,-.075,.055)),mouth=port.clone().add(v3(-.002,-.02,.034)),home=port.clone().add(v3(0,.004,-.05))
   // The shell sits in the fingertips; the thumb follows it into the port.
   const held=p=>grasp(p,R_FEED,true,PINCH,TIPS)
   const k=Math.floor(clamp((t-a)/span,0,n-1e-6)),u=(t-a)/span-k
   if(t<a)out.left=reachTo([[0,g.restL],[.015,g.restL],[a*.6,grasp(v3(-.13,-.2,.1),R_FEED,true,OPEN)],[a,held(below)]],t)
   else if(t<b){
    const P=[[0,...below.toArray()],[.38,...mouth.toArray()],[.46,...mouth.toArray()],[.7,...home.toArray()],[.84,port.x-.05,port.y-.07,port.z],[1,...below.toArray()]]
    const p=v3(curve(P,u,1),curve(P,u,2),curve(P,u,3))
    out.shell=u<.7?p:null;out.carry=u<.7;out.left=held(p)
    // Dip to the belt between shells is off screen: the hand only shows the feed.
    for(const j of [k-1,k])if(j>=0){bump(out,K(a+(j+.4)*span,30,18),0,.004,.002,.014,0,.01);bump(out,K(a+(j+.7)*span,28,14),-.002,.011,-.008,.04,.01,.03)}
   }else{
    const drag=v3(0,0,.085)
    out.left=rack?reachTo([[b,held(below)],[.892,g.restL],[.925,shift(g.restL,...(g.u.pump?drag.toArray():[0,0,0]))],[.932,shift(g.restL,...(g.u.pump?drag.toArray():[0,0,0]))],[.955,g.restL],[1,g.restL]],t):reachTo([[b,held(below)],[.93,g.restL],[1,g.restL]],t)
    if(rack){
     out.pump=S((t-.895)/.03)*(1-S((t-.932)/.023))
     if(!g.u.pump)out.bolt=out.pump
     bump(out,K(.895,24,12),0,-.004,.022,.05,0,-.02);bump(out,K(.95,30,12),0,.004,-.024,-.05,0,.04)
    }
   }
  }
  if(s==='single'){
   poseOf(out,[[0,...REST],[.09,-.05,.06,.02,.14,.22,-.3],[.2,-.045,.06,.024,.14,.2,-.26],[.45,-.055,.08,.02,.18,.28,-.36],[.58,-.055,.078,.02,.17,.27,-.34],[.7,-.06,.06,.01,.13,.06,.12],[.88,.001,-.005,.002,-.02,-.01,.02],[1,...REST]],t)
   const port=g.port.clone().add(v3(-.02,.012,0)),R=[v3(-.5,.05,-.86),v3(.72,.68,-.3)],n=g.boltAt.clone().add(v3(.012,.002,0)),hook=(x,y,z)=>grasp(n.clone().add(v3(x,y,z)),R,false,SNUG),feed=[v3(.6,.55,-.58),v3(-.74,.2,-.62),ELBOW_OUT]
   out.right=reachTo([[0,g.restR],[.03,g.restR],[.08,hook(0,0,0)],[.1,hook(0,.01,0)],[.14,hook(0,.01,.054)],[.24,g.restR],[.58,g.restR],[.63,hook(0,.01,.054)],[.66,hook(0,.01,0)],[.68,hook(0,0,0)],[.8,g.restR],[1,g.restR]],t)
   const far=port.clone().add(v3(-.05,.05,.1)),pr=grasp(port,feed,true,PINCH,TIPS)
   out.left=reachTo([[0,g.restL],[.14,g.restL],[.27,grasp(POUCH.clone(),R_POUCH,true,OPEN)],[.34,grasp(POUCH.clone(),R_POUCH,true,PINCH)],[.46,grasp(far,feed,true,PINCH,TIPS)],[.56,pr],[.59,shift(pr,-.03,.02,.01)],[.72,g.restL],[1,g.restL]],t)
   out.at=curve3([[.34,POUCH],[.46,far],[.56,port]],t)
   out.bolt=S((t-.1)/.04)*(1-S((t-.63)/.03));out.boltTurn=S((t-.08)/.02)*(1-S((t-.66)/.02));out.carry=t>=.34&&t<.56
   bump(out,K(.12,22,12),0,-.004,.014,.05,0,-.03);bump(out,K(.555,30,15),0,-.006,-.006,-.04,0,0);bump(out,K(.655,30,12),0,.004,-.02,-.06,0,.05)
  }
  // The butt comes back into the shoulder.
  bump(out,K(.93,20,12),0,-.004,.005,-.012,0,.012)
  out.pos.x+=w*.0022*sin(clock*2.7);out.pos.y+=w*.0026*sin(clock*3.9+1);out.rot.z+=w*.012*sin(clock*2.3+.6);out.rot.x+=w*.007*sin(clock*3.3)
  out.w=w
  return out
 }
 function curve3(keys,t){const k=keys.map(([at,p])=>[at,p.x,p.y,p.z]);return v3(curve(k,t,1),curve(k,t,2),curve(k,t,3))}

 // ---------------------------------------------------------------- per frame
 const tmpM=new T.Matrix4(),tmpQ=new T.Quaternion(),tmpV=new V()
 function slotsFor(g){
  const cap=propCapacity[g.i]
  if(g.cap===cap)return g.slots
  g.cap=cap
  if(g.drum)g.slots=drumSlots(g,cap)
  else if(g.prof)g.slots=stackSlots(g,cap)
  else g.slots=null
  if(g.slots){
   g.slots.P=g.slots.mats.map(m=>{const p=new V(),q=new T.Quaternion(),sc=new V();m.decompose(p,q,sc);return {p,q,sc}})
  }
  if(g.slots&&g.rounds){
   const n=Math.min(g.rounds.n,g.slots.mats.length)
   for(let k=0;k<n;k++)g.rounds.set(k,g.slots.mats[k])
  }
  return g.slots
 }
 // Every shot the top round is stripped forward into the chamber and the
 // spring pushes the whole stack up one place (zig-zagging across a double
 // stack); in a drum the rounds turn one place round toward the feed.
 const stP=new V(),stQ=new T.Quaternion(),stS=new V()
 function showStack(g,count){
  const sl=slotsFor(g)
  if(!g.rounds||!sl){return}
  const n=Math.min(count,sl.fit,g.rounds.n),P=sl.P,last=P.length-1
  const f=reload>0?0:Math.min(g.sf||0,1),R=g.rounds,tr=g.tracer
  let m=0,mb=0,mt=0
  const put=(id)=>{R.a.setMatrixAt(m,tmpM);if(tr&&id%4===0)tr.setMatrixAt(mt++,tmpM);else R.b.setMatrixAt(mb++,tmpM);m++}
  for(let k=0;k<n;k++){
   const A=P[Math.min(k,last)],B=P[Math.min(k+1,last)]
   stP.lerpVectors(A.p,B.p,f);stQ.slerpQuaternions(A.q,B.q,f)
   tmpM.compose(stP,stQ,A.sc);put(count-k)
  }
  // The round being stripped: forward out of the lips and up into the chamber.
  if(f>0&&m<R.n){
   const A=P[0],s=1-f
   stP.copy(A.p);stP.z-=s*(sl.drum?.02:.045);stP.y+=s*(sl.drum?.03:.014);if(sl.two)stP.x*=1-s
   stQ.copy(A.q);tmpM.compose(stP,stQ,A.sc);put(count+1)
  }
  R.a.count=m;R.b.count=mb;if(tr)tr.count=mt
  R.a.instanceMatrix.needsUpdate=R.b.instanceMatrix.needsUpdate=true;if(tr)tr.instanceMatrix.needsUpdate=true
  // The follower rides under the last round, or at the lips when empty.
  const fo=g.follower
  if(sl.drum){fo.visible=false;return}
  fo.visible=true
  const depth=n+(n<sl.fit?f:0)
  const at=along(g.prof,g.cal.r*.85+depth*sl.pitch+(depth?g.cal.r*.2:0)),len=Math.hypot(at.tz,at.ty)||1,phi=Math.atan2(-at.tz/len,-at.ty/len)
  fo.position.set(0,at.y+(depth?0:g.cal.r*.6),at.mid);fo.rotation.set(phi,0,0)
  fo.scale.set(Math.max(.004,g.prof.width*.72),.0035,at.depth*.82)
 }
 function shown(g){return g.i===propIndex&&weapon===2?ammo:propStock[g.i]??propCapacity[g.i]}
 function idle(g){
  const u=g.u
  if(g.mag){const h=g.mag.userData.home;if(h){g.mag.position.copy(h.p);g.mag.quaternion.copy(h.q)}g.mag.visible=true}
  if(g.rounds)showStack(g,shown(g))
  // Run dry, the action stays open, as it does when the reload starts.
  if(shown(g)===0&&g.bolt?.userData.home&&(g.style==='pistol'||g.style==='mag'&&g.magKind==='stanag'))g.bolt.position.copy(g.bolt.userData.home.p).z+=.05
  if(g.hand)g.hand.show(0)
  if(g.loader)g.loader.visible=false
  if(g.cyl){
   const n=shown(g),fired=6-n
   for(let k=0;k<6;k++){g.cyl.set(k,tmpM.makeTranslation(g.chambers[k].x,g.chambers[k].y,g.chambers[k].z));g.cylSpent.set(k,tmpM.makeTranslation(g.chambers[k].x,g.chambers[k].y,g.chambers[k].z))}
   // Chambers under the hammer fire in turn; the fired ones keep their empty case.
   g.cylLive=n
   orderCylinder(g,n)
  }
  if(g.brl){
   const n=shown(g)
   for(let k=0;k<2;k++){g.brl.set(k,tmpM.makeTranslation(g.chambers[k].x,g.chambers[k].y,g.chambers[k].z));g.brlSpent.set(k,tmpM.makeTranslation(g.chambers[k].x,g.chambers[k].y,g.chambers[k].z))}
   // Right barrel fires first: live rounds fill from the left.
   orderBarrels(g,n)
  }
  if(g.link)beltPose(g,shown(g))
  // Gunsmith's extended magazine moves with the magazine.
  if(g.mag&&!g.gsDone){const gs=(g.i===0?rig:g.model).children.find(o=>o.name==='gs:mag');if(gs){g.mag.attach(gs);g.gsDone=true}}
 }
 function orderCylinder(g,live,dz=0,showSpent=true){
  // Live rounds in chambers 0..live-1, spent cases in the rest.
  for(let k=0;k<6;k++){
   const c=g.chambers[k]
   tmpM.makeTranslation(c.x,c.y,c.z+dz)
   if(k<live){g.cyl.set(k,tmpM)}
  }
  g.cyl.show(live)
  for(let k=live;k<6;k++){const c=g.chambers[k];g.cylSpent.set(k-live,tmpM.makeTranslation(c.x,c.y,c.z+dz))}
  g.cylSpent.show(showSpent?6-live:0)
 }
 function orderBarrels(g,live,dz=0,showSpent=true){
  for(let k=0;k<live;k++){const c=g.chambers[k];g.brl.set(k,tmpM.makeTranslation(c.x,c.y,c.z+dz))}
  g.brl.show(live)
  for(let k=live;k<2;k++){const c=g.chambers[k];g.brlSpent.set(k-live,tmpM.makeTranslation(c.x,c.y,c.z+dz))}
  g.brlSpent.show(showSpent?2-live:0)
 }
 // Put a glove where the performance wants it, in the gun's own frame.
 const mq=new T.Quaternion(),pq=new T.Quaternion()
 // A wrist inside the glove's open cuff, so a bent hand never shows a hole.
 function wristOf(palm,arm){
  palm.userData.wrist=true
  const hand=palm.children[0],P=hand?.geometry?.attributes.position;if(!P||!arm)return
  let cloth=null;arm.traverse(o=>{if(o.isMesh&&!cloth)cloth=o.material})
  // The glove shares its points with the whole suit: only the drawn ones count.
  hand.updateMatrix();const I=hand.geometry.index,n=I?I.count:P.count,box=new T.Box3(),low=new T.Box3(),p=new V()
  const at=i=>p.fromBufferAttribute(P,I?I.getX(i):i).applyMatrix4(hand.matrix)
  for(let i=0;i<n;i++)box.expandByPoint(at(i))
  const cut=box.min.y+(box.max.y-box.min.y)*.1
  for(let i=0;i<n;i++)if(at(i).y<cut)low.expandByPoint(p)
  const c=low.getCenter(new V()),d=low.getSize(new V()),m=new T.Mesh(new T.SphereGeometry(1,14,10),Array.isArray(cloth)?cloth[0]:cloth)
  m.name='wrist';m.position.set(c.x,low.min.y+d.x*.18,c.z);m.scale.set(d.x*.57,d.x*.48,d.z*.57);m.frustumCulled=false;m.layers.mask=hand.layers.mask;m.renderOrder=hand.renderOrder;palm.add(m)
 }
 function placeHand(g,palm,arm,elbow,h,left,size=GLOVE){
  if(!palm.userData.wrist)wristOf(palm,arm)
  g.model.updateWorldMatrix(true,false);palm.parent.updateWorldMatrix(true,false)
  palm.position.copy(palm.parent.worldToLocal(g.model.localToWorld(tmpV.copy(h.p))))
  palm.quaternion.copy(palm.parent.getWorldQuaternion(pq).invert()).multiply(g.model.getWorldQuaternion(mq)).multiply(h.q)
  palm.scale.set(left?size:-size,size,size)
  const m=palm.children[0]?.morphTargetInfluences
  if(m){m[0]=h.f.open;m[1]=h.f.pinch;m[2]=h.f.flat}
  if(!arm)return
  // The forearm follows the hand part of the way, so the wrist never folds
  // flat, and the cuff goes well up over the glove's edge.
  const at=palm.getWorldPosition(new V()),along=v3(0,1,0).applyQuaternion(palm.getWorldQuaternion(pq)),d=elbow.clone().sub(at),n=max(.42,d.length())
  d.normalize().addScaledVector(along,-.85).normalize()
  tether(arm,at.addScaledVector(along,.03),d.multiplyScalar(n).add(at))
  arm.scale.x=arm.scale.z=.73
 }
 function partsFor(g,c,t){
  const u=g.u,set=(p,x=0,y=0,z=0)=>{const h=p.userData.home;if(h)p.position.copy(h.p).add(new V(x,y,z))}
  // Magazine: home, in the hand, or gone.
  if(g.mag){
   g.mag.visible=c.magShow
   const h=g.mag.userData.home
   if(h){
    g.mag.position.copy(h.p);g.mag.quaternion.copy(h.q)
    // Turned about the place it is held, so it swings from the hand.
    if(c.mag){g.mag.position.sub(g.grab).applyQuaternion(c.mag.turn).add(g.grab).add(c.mag.at);g.mag.quaternion.premultiply(c.mag.turn)}
   }
   if(g.rounds)showStack(g,c.fresh?propCapacity[g.i]:shown(g))
  }
  // Set on every frame, so nothing is left part way when a movement ends.
  if(g.bolt&&u.slide){if(c.bolt)set(g.bolt,0,0,.05*c.bolt)}
  else if(g.bolt&&g.style==='bolt'){const a=1.02*c.boltTurn;g.bolt.rotation.z=a;set(g.bolt,.038*sin(a),.038-.038*cos(a),.072*c.bolt)}
  else if(g.bolt)set(g.bolt,0,0,.05*c.bolt)
  if(u.slide&&c.slideLock!==undefined&&!(c.bolt>0))set(u.slide,0,0,.05*c.slideLock)
  if(u.pump&&c.pump)set(u.pump,0,0,.085*c.pump)
  if(g.cyl){
   set(u.drum,-.05*c.cylinder,-.01*c.cylinder,0)
   const live=c.speed||t>=.55&&t<1?6:shown(g)
   if(t<.23)orderCylinder(g,shown(g),.03*c.eject,true)
   else if(t<.55)orderCylinder(g,0,0,false)
   else orderCylinder(g,t>=.55?6:shown(g),0,true)
   if(c.speed){
    // The speedloader: six rounds round a black hub, held at the rear.
    g.loader.visible=true;g.loader.position.copy(c.at)
    g.hand.show(0)
   }else{g.loader.visible=false;g.hand.show(0)}
   if(c.speed){g.cylHand=true;for(let k=0;k<6;k++){const a=(k+.5)*TAU/6;g.hand.n>=6&&g.hand.set(k,tmpM.makeTranslation(g.loader.position.x+.0205*cos(a),g.loader.position.y+.0205*sin(a),g.loader.position.z-g.cal.L/2))}g.hand.show(6)}
  }
  if(g.brl){
   u.barrels.rotation.x=-.62*c.open
   if(t<.18)orderBarrels(g,shown(g),.0,true)
   else if(t<.56)orderBarrels(g,0,.02*c.eject,t<.24)
   else orderBarrels(g,2,0,false)
   if(c.carry){for(let k=0;k<2;k++)g.hand.set(k,tmpM.makeTranslation(c.at.x+(k?.0172:-.0172),c.at.y-.012,c.at.z-.02));g.hand.show(2)}else g.hand.show(0)
  }
  if((g.style==='tube'||g.style==='lever'||g.style==='single')&&g.hand){
   if(c.carry){
    const p=c.shell||c.at
    g.hand.set(0,tmpM.compose(p,tmpQ.identity(),tmpV.set(1,1,1)));g.hand.show(1)
   }else g.hand.show(0)
  }
  if(g.link){
   // The old belt end is pulled out with the box; the new belt is laid in
   // from the tray down, link by link.
   let n=Math.min(BELT,shown(g))
   if(t>=.13&&t<.62)n=0
   else if(t>=.62&&t<.7)n=Math.min(n,Math.floor(BELT*S((t-.62)/.08)))
   g.feed=0;beltPose(g,n)
  }
 }
 // Events that happen once at a point in the reload.
 function events(g,c,t){
  if(!plan)return
  const p=plan.last,hit=x=>p<x&&t>=x
  const s=g.style
  if((s==='mag'||s==='bolt'||s==='belt')&&hit(.203))dropMag(g,new V(-1.5,-.5,-.7))
  if(s==='pistol'&&!plan.dropped&&t>.085&&t<.33&&!c.mag){plan.dropped=true;dropMag(g,g.axis.clone().multiplyScalar(-1.7).add(new V(-.1,0,-.3)))}
  if(s==='revolver'){
   if(hit(.225))for(let k=0;k<6;k++){const ch=g.chambers[k],o=g.u.drum.localToWorld(new V(ch.x,ch.y,ch.z+.04));throwCase(g,overlayPoint(o),new V((Math.random()-.5)*.6,-1.4-Math.random()*.6,.3),true)}
   if(hit(.56))dropObject(g.loader,new V(-.3,-.8,-1.2),.012)
  }
  if(s==='break'&&hit(.24))for(let k=0;k<2;k++){const ch=g.chambers[k],o=g.u.barrels.localToWorld(new V(ch.x,ch.y,ch.z+.05));throwCase(g,overlayPoint(o),new V(k?.55:-.25,1.15,.75),true)}
 }
 function overlayPoint(world){return world.clone()}

 // ---------------------------------------------------------------- run every frame
 // compact: the found guns in viewRig. Rifle: the issued AR-07 in rig.
 // A reload cut short (a sprint, a swap) eases out of its pose.
 const tail={i:-1,s:0,k:0,pos:new V(),rot:new V(),left:null,right:null}
 const running=g=>reload>0&&!!plan&&plan.i===g.i
 function settle(g,rigNow,c,dt){
  if(c){tail.i=g.i;tail.s=tail.k=1;tail.pos.copy(c.pos);tail.rot.copy(c.rot);tail.left=c.left;tail.right=c.right}
  else if(tail.i!==g.i)tail.s=tail.k=0
  else if(tail.s){tail.s=max(0,tail.s-dt/.27);tail.k=S(tail.s)}
  if(!tail.k)return
  rigNow.position.addScaledVector(tail.pos,tail.k)
  rigNow.rotation.x+=tail.rot.x*tail.k;rigNow.rotation.y+=tail.rot.y*tail.k;rigNow.rotation.z+=tail.rot.z*tail.k
 }
 const easeHand=(rest,last)=>!tail.k||!last?rest:{p:rest.p.clone().lerp(last.p,tail.k),q:rest.q.clone().slerp(last.q,tail.k),f:rest.f,e:rest.e.clone().lerp(last.e,tail.k)}
 function frameGun(g,dt,c){
  casings(g,dt)
  if(!c){if(plan&&!(reload>0))plan=null;idle(g);return}
  partsFor(g,c,c.t)
  events(g,c,c.t)
  sounds(g,c.t)
  plan.last=c.t
 }
 function compact(i,dt){
  const g=gunFor(i)
  if(!g)return
  if(!g.restL)fitHands(g)
  const c=running(g)?choreo(g,1-reload/SPAN):null
  settle(g,viewRig,c,dt)
  frameGun(g,dt,c)
  // Both hands, always: on the gun at rest, or doing the work.
  const pump=g.u.pump,slide=!c&&pump?pump.position.z-pump.userData.home.p.z:0
  for(const {side,palm,arm} of viewHands){
   const left=side<0
   let h=c?left?c.left:c.right:easeHand(left?g.restL:g.restR,left?tail.left:tail.right)
   if(left&&slide)h=shift(h,0,0,slide)
   // Between shots the firing hand leaves the grip to work a bolt.
   if(!left&&!c&&g.style==='bolt'){const b=GunMotion.bolt(i);b.hand*=1-smooth(zoom/.4);if(b.hand>.001){const w=boltHand(g,b.turn,b.pull);h={p:h.p.clone().lerp(w.p,b.hand),q:h.q.clone().slerp(w.q,b.hand),f:b.hand>.5?w.f:h.f,e:h.e}}}
   placeHand(g,palm,arm,h.e,h,left)
  }
 }
 function rifle(dt,hand){
  const g=gunFor(0)
  if(!g)return false
  if(!g.restL)fitHands(g)
  const c=running(g)?choreo(g,1-reload/SPAN):null
  settle(g,rig,c,dt)
  frameGun(g,dt,c)
  if(c&&hand?.palm)placeHand(g,hand.palm,hand.arm,c.left.e,c.left,true,.84)
  return true
 }

 // ---------------------------------------------------------------- spent cases (in view)
 const flying=[]
 let linkGeo=null
 function throwCase(g,at,vel,world,kind){
  let f=flying.find(o=>!o.m.visible)
  if(!f&&flying.length<24){const m=new T.Mesh(g.hand.geo.case,mats().spent);m.frustumCulled=false;m.renderOrder=3;overlay.add(m);f={m,v:new V(),w:new V()};flying.push(f)}
  f??=flying.reduce((a,b)=>a.age>b.age?a:b)
  if(kind==='link'){linkGeo??=new T.BoxGeometry(.0118,.0028,.011);f.m.geometry=linkGeo;f.m.material=Arsenal.materials().black}
  else{f.m.geometry=g.cal.type==='shell'?g.hand.geo.tip:g.hand.geo.case
  f.m.material=g.cal.type==='shell'?Arsenal.materials().hull:mats().brass}
  f.m.position.copy(at);f.m.quaternion.copy(g.model.getWorldQuaternion(tmpQ));f.m.visible=true
  f.v.copy(vel);f.w.set(8+Math.random()*10,4*Math.random(),12*Math.random());f.age=0
 }
 function casings(g,dt){
  // A shot spends a case: out of the port to the right, or later on the pump or bolt.
  const live=weapon===2&&g.i===propIndex&&!unarmed
  if(live&&lastGun===g.i&&lastWeapon===2&&ammo<lastAmmo&&!(reload>0)&&g.slots)g.sf=Math.min(1.6,(g.sf||0)+lastAmmo-ammo)
  if(g.sf>0)g.sf=Math.max(0,g.sf-Math.min(dt,1/30)/Math.max(.06,Math.min(.14,(gunWait[g.i]||.1)*.85))*(g.sf>1?1.6:1))
  if(live&&lastGun===g.i&&lastWeapon===2&&ammo<lastAmmo&&!(reload>0)&&!['revolver','break','single'].includes(g.style)){
   const n=Math.min(3,lastAmmo-ammo)
   if(g.link)beltShot(g,lastAmmo-ammo)
   for(let k=0;k<n;k++){
    const delay=g.style==='tube'||g.style==='lever'?gunWait[g.i]*.45:g.style==='bolt'?gunWait[g.i]*.5:0
    pending.push({g,at:delay+k*.012})
   }
  }
  if(live){lastAmmo=ammo;lastGun=g.i;lastWeapon=weapon}
  if(g.link)beltTick(g,dt)
  for(let k=pending.length-1;k>=0;k--){const p=pending[k];p.at-=dt;if(p.at<=0){pending.splice(k,1);if(p.g.model.visible!==false){p.g.model.updateWorldMatrix(true,false);const o=p.g.model.localToWorld(p.g.port.clone());const right=new V(1,0,0).applyQuaternion(p.g.model.getWorldQuaternion(tmpQ));throwCase(p.g,o,right.multiplyScalar(1.6+Math.random()*.6).add(new V(0,1.2+Math.random()*.5,.25)),false)}}}
  for(const f of flying){
   if(!f.m.visible)continue
   f.age+=dt
   if(f.age>.9){f.m.visible=false;continue}
   f.v.y-=9.8*dt;f.m.position.addScaledVector(f.v,dt)
   f.m.rotateX(f.w.x*dt);f.m.rotateY(f.w.y*dt);f.m.rotateZ(f.w.z*dt)
  }
 }
 const pending=[]

 // ---------------------------------------------------------------- dropped magazines (in the world)
 const dropped=[]
 function dropMag(g,vel){
  if(!g.mag)return
  g.mag.updateWorldMatrix(true,true)
  const copy=g.mag.clone(true)
  // Keep the rounds that were left in it.
  copy.traverse(o=>{if(o.isInstancedMesh){const src=g.mag.getObjectById?.(o.id);}})
  const live=g.rounds?Math.min(shown(g),g.slots?.fit??0):0
  copy.children.forEach(o=>{if(o.isInstancedMesh)o.count=o.userData.tip?Math.min(o.count,live):live})
  dropObject(copy,vel,.014,g.mag)
 }
 // The view layer's gun finishes only draw there, so a dropped part gets a
 // plain copy of each finish for the world.
 const worldOf=new Map()
 function worldly(m){
  if(!worldOf.has(m)){
   const c=new T.MeshStandardMaterial({color:m.color?.clone()??0xffffff,map:m.map||null,metalness:m.metalness??0,roughness:m.roughness??.6,emissive:m.emissive?.clone()??0x000000,emissiveIntensity:m.emissiveIntensity??1,transparent:!!m.transparent,opacity:m.opacity??1,depthWrite:m.depthWrite!==false,envMapIntensity:m.envMapIntensity??1,side:T.DoubleSide})
   if(m.isMeshBasicMaterial){c.emissive=m.color.clone();c.color.set(0)}
   worldOf.set(m,c)
  }
  return worldOf.get(m)
 }
 function dropObject(src,vel,radius,from=src){
  if(!src)return
  from.updateWorldMatrix(true,true)
  let d=dropped.find(o=>!o.g.visible)
  if(d){scene.remove(d.g)}
  else if(dropped.length>=6){d=dropped.reduce((a,b)=>a.age>b.age?a:b);scene.remove(d.g)}
  else{d={};dropped.push(d)}
  const inner=src===from?src.clone(true):src
  inner.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;o.material=worldly(o.material)}})
  // Pivot on the object's own middle (a magazine is built in the gun's frame).
  const mid=from.isMesh?new V():center(from)||new V()
  inner.position.copy(mid).multiplyScalar(-1);inner.quaternion.identity();inner.scale.set(1,1,1)
  inner.visible=true
  const g=new T.Group();g.add(inner)
  // From the view layer into the world: match where it was on screen.
  const p=new V(),q=new T.Quaternion(),s=new V()
  new T.Matrix4().multiplyMatrices(from.matrixWorld,new T.Matrix4().makeTranslation(mid.x,mid.y,mid.z)).decompose(p,q,s)
  const lens=Math.tan(camera.fov*PI/360)/Math.tan(handCam.fov*PI/360)
  const delta=p.clone();delta.z/=lens;delta.applyQuaternion(camera.quaternion)
  const span=max(.01,wallRay(camera.position,delta.clone().normalize(),delta.length()+.06)-.06)
  delta.clampLength(0,span)
  g.position.copy(camera.position).add(delta)
  g.quaternion.copy(camera.quaternion).multiply(q);g.scale.copy(s)
  g.visible=true;scene.add(g)
  Object.assign(d,{g,age:0,hits:0,asleep:false,r:radius,v:vel.clone().applyQuaternion(camera.quaternion).addScaledVector(player.vel,.6),w:new V(3+Math.random()*3,Math.random()*2,4+Math.random()*3)})
 }
 function world(dt){
  for(const d of dropped){
   const g=d.g
   if(!g?.visible)continue
   d.age+=dt
   if(d.age>=25){g.visible=false;scene.remove(g);continue}
   if(d.age>24)g.scale.setScalar(max(.01,25-d.age))
   if(d.asleep)continue
   const p=g.position,v=d.v
   for(let remain=min(dt,.1);remain>0;remain-=1/120){
    const h=min(remain,1/120)
    v.y-=9.8*h
    const adv=v.length()*h,dir=v.clone().normalize()
    if(adv>0&&wallRay(p,dir,adv+.03)<adv+.025){v.x*=-.3;v.z*=-.3}
    p.addScaledVector(v,h)
    g.rotateX(h*d.w.x);g.rotateZ(h*d.w.z)
    const floor=max(0,solidY(p.x,p.z))
    if(p.y>floor+d.r)continue
    const wet=floor<.024
    p.y=floor+d.r;d.hits++
    if(d.hits===1){if(wet)splash(p.x,p.z,.25);else{noise(deckHeight(p.x,p.z)!==undefined?1100:520,.09,.09);noise(1800,.04,.04,.05)}}
    v.y=abs(v.y)*.28;v.x*=.5;v.z*=.5;d.w.multiplyScalar(.5)
    if(wet||v.y<.35||d.hits>=3){
     // Comes to rest lying on its side.
     const e=new T.Euler().setFromQuaternion(g.quaternion,'YXZ')
     g.rotation.set(0,e.y,PI/2,'YXZ');d.asleep=true
     // Sit its lowest point just on the ground (the drawn ground rides a touch above solidY).
     p.y=floor;g.updateMatrixWorld(true);const box=new T.Box3().setFromObject(g)
     p.y+=floor-box.min.y+.022
     break
    }
   }
  }
 }
 function reset(){for(const d of dropped)if(d.g){d.g.visible=false;scene.remove(d.g)}for(const f of flying)f.m.visible=false;pending.length=0;plan=null}

 return {wear,fitHands,choreo,prepare,begin,load,pace,cancelForFire,compact,rifle,world,reset,gunFor,get plan(){return plan},styleOf,guns,dropped,flying}
})()
