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
 const PISTOL=new Set([1,10,16,17,36,37,41]),TUBE=new Set([5,26,27,44,47]),BOLT=new Set([3,13,29,30,48])
 const SHELLS=new Set([5,6,12,26,27,44,47]),NINE=new Set([1,2,10,16,18,19,20,32,38,40,45,41]),CELLS=new Set([35,49])
 const CLEAR=new Set(['stanag','stick','curve','ak','box','short','bull','drum','core'])
 const guns=new Map(),TRACED=new Set([28,42,46])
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
  g.link=cartridges(b,{type:'rifle',r:.0054,L:.078},BELT_N)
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
 const FILL={mag:.585,bolt:.585,belt:.6,pistol:.56,revolver:.55,break:.56,single:.56}
 const window_=[.12,.84]
 function shellAt(k,n){return window_[0]+(window_[1]-window_[0])*(k+.72)/n}
 // GunFeel calls this as the timer runs. It decides when rounds go in.
 function load(was,at,done){
  if(!plan||plan.i!==propIndex)begin()
  const cap=propCapacity[propIndex]
  if(plan.style==='tube'||plan.style==='lever'){
   const n=max(1,plan.missing)
   for(let k=0;k<n;k++){const s=shellAt(k,n);if(was<s&&at>=s&&ammo<cap){ammo++;plan.shells++;if(typeof GunMotion!=='undefined')GunMotion.tap(.8);noise(1500,.12,.05);tone(620,300,.04,.05)}}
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
 const TAPS={mag:[[.13,.5],[.585,1.25],[.72,.6],[.77,1.1]],bolt:[[.13,.5],[.585,1.1],[.72,.7],[.8,1]],belt:[[.13,.6],[.6,1.2],[.66,.7]],pistol:[[.1,.5],[.56,1.3],[.67,1.1]],revolver:[[.1,.6],[.25,1],[.55,.7],[.7,1.4]],break:[[.1,1.2],[.56,.6],[.68,1.5]],single:[[.14,.7],[.56,.6],[.66,1]]}
 function sounds(g,t){
  if(!plan)return
  const p=plan.last,hit=x=>p<x&&t>=x,s=plan.style
  if(s==='mag'||s==='bolt'||s==='belt'){
   if(hit(.1)){noise(2600,.14,.03);noise(900,.06,.1,.02)}
   if(hit(.32))noise(420,.05,.16)
   if(hit(.5))noise(1250,.07,.06)
   if(hit(.585)){noise(2250,.28,.05);tone(390,178,.08,.09)}
   if(plan.empty&&s!=='belt'){if(hit(.72))noise(1700,.17,.07);if(hit(.77)){noise(2100,.3,.08);tone(240,120,.1,.12)}}
   if(s==='belt'&&hit(.66))noise(1400,.09,.12)
  }
  if(s==='pistol'){
   if(hit(.1))noise(2700,.13,.03)
   if(hit(.28))noise(420,.05,.14)
   if(hit(.48))noise(1250,.07,.05)
   if(hit(.56)){noise(2300,.24,.05);tone(420,200,.07,.08)}
   if(plan.empty&&hit(.67)){noise(2400,.32,.06);tone(300,140,.08,.1)}
  }
  if(s==='revolver'){
   if(hit(.1))noise(2400,.14,.04)
   if(hit(.25)){noise(1900,.12,.05);for(let k=0;k<6;k++)tone(3300+k*140,3100,.03,.04,.12+k*.045)}
   if(hit(.55))noise(1600,.12,.05)
   if(hit(.7)){noise(2600,.22,.05);tone(500,260,.05,.07)}
  }
  if(s==='break'){
   if(hit(.1)){noise(1800,.16,.06);tone(300,150,.06,.08)}
   if(hit(.25)){noise(900,.08,.06);tone(2200,2000,.04,.05,.35)}
   if(hit(.56))noise(1500,.1,.05)
   if(hit(.68)){noise(2100,.3,.07);tone(260,130,.08,.12)}
  }
  if((s==='tube'||s==='lever')&&plan.empty){if(hit(.9))noise(1500,.18,.07);if(hit(.95)){noise(1900,.25,.07);tone(260,130,.07,.1)}}
  if(s==='single'){if(hit(.14))noise(1700,.15,.06);if(hit(.56))noise(1500,.1,.05);if(hit(.66)){noise(2100,.25,.06)}}
  // The same moments are felt: the gun jolts as each part goes home.
  if(typeof GunMotion!=='undefined')for(const [x,k] of TAPS[s]||[])if((x<.62||s!=='mag'&&s!=='pistol'||plan.empty)&&hit(x))GunMotion.tap(k)
  if(s==='bolt'&&!plan.empty){if(hit(.72))noise(1600,.14,.05);if(hit(.8))noise(2000,.22,.06)}
 }

 // ---------------------------------------------------------------- choreography
 const S=x=>smooth(clamp(x))
 function track(t,keys){
  if(t<=keys[0][0])return keys[0][1]
  for(let k=1;k<keys.length;k++)if(t<=keys[k][0]){const [t0,a]=keys[k-1],[t1,b]=keys[k];return a.clone().lerp(b,S((t-t0)/max(1e-4,t1-t0)))}
  return keys.at(-1)[1]
 }
 const POUCH=new V(-.2,-.34,.16),SHELL_GRIP=new V(.03,.03,-.012)
 // Returns {hand (model space), grip 0..1 (closed), pose offsets, mag offset}
 function choreo(g,t){
  const s=g.style,out={hand:g.hold.clone(),grip:0,reach:0,pos:new V(),rot:new V(),mag:null,magShow:true,bolt:0,boltTurn:0,pump:0,right:null,fresh:false}
  const w=S(t/.12)*(1-S((t-.86)/.14))
  const grabAt=g.grab?g.grab.clone().add(new V(-.036,-.026,.008)):g.hold.clone()
  const down=g.axis?g.axis.clone().multiplyScalar(-1):new V(0,-1,0)
  const boltHand=g.boltAt.clone().add(new V(-.03,-.02,.02))
  if(s==='mag'||s==='bolt'||s==='belt'){
   out.rot.set(.3*w,.4*w,-.85*w);out.pos.set(-.1*w,.14*w,.02*w)
   const out1=grabAt.clone().addScaledVector(down,.11).add(new V(-.03,0,.02))
   const below=grabAt.clone().addScaledVector(down,.075).add(new V(-.012,0,.01))
   const keys=[[0,g.hold],[.09,grabAt],[.13,grabAt],[.22,out1],[.3,POUCH],[.4,POUCH],[.5,below],[.565,grabAt],[.6,grabAt.clone().add(new V(0,-.006,0))]]
   const empty=plan?.empty&&s!=='belt'
   if(empty||s==='bolt')keys.push([.68,boltHand],[.74,boltHand.clone().add(new V(0,0,.05))],[.77,boltHand.clone().add(new V(0,.01,.06))],[.88,g.hold],[1,g.hold])
   else keys.push([.72,g.hold.clone().add(new V(-.01,-.02,.03))],[.88,g.hold],[1,g.hold])
   out.hand=track(t,keys)
   out.grip=t<.09?S(t/.09)*.3:t<.24?1:t<.3?1-S((t-.24)/.06):t<.6?1:t<.66?1-S((t-.6)/.06):0
   out.reach=t<.06?S(t/.06):t>.88?1-S((t-.88)/.12):1
   // The magazine rides in the hand while it is out.
   if(t>=.13&&t<.24){out.mag=out.hand.clone().sub(grabAt)}
   else if(t>=.24&&t<.38){out.magShow=false}
   else if(t>=.38&&t<.565){out.mag=out.hand.clone().sub(grabAt);out.fresh=true}
   const seat=S((t-.565)/.03)*(1-S((t-.6)/.08))
   out.pos.y+=.012*seat;out.rot.x+=.06*seat
   if(empty||s==='bolt'){
    const back=S((t-.7)/.04)*(1-S((t-.77)/.025))
    out.bolt=back
    if(s==='bolt')out.boltTurn=S((t-.68)/.03)*(1-S((t-.8)/.04))
    out.pos.z+=.006*back
   }
  }
  if(s==='pistol'){
   out.rot.set(.5*w,.38*w,-.55*w);out.pos.set(-.09*w,.16*w,.02*w)
   const base=g.grab.clone().add(new V(-.01,-.03,.012)),under=base.clone().addScaledVector(down,.08)
   const slide=g.boltAt.clone().add(new V(-.012,.03,.03))
   const keys=[[0,g.hold],[.1,g.hold.clone().add(new V(-.04,-.04,.04))],[.2,POUCH],[.3,POUCH],[.44,under],[.53,base],[.58,base.clone().add(new V(0,-.006,0))]]
   if(plan?.empty)keys.push([.63,slide],[.66,slide.clone().add(new V(0,0,.03))],[.7,slide.clone().add(new V(-.01,.01,.035))],[.84,g.hold],[1,g.hold])
   else keys.push([.72,g.hold.clone().add(new V(-.02,-.02,.03))],[.86,g.hold],[1,g.hold])
   out.hand=track(t,keys)
   out.grip=t>=.28&&t<.56?1:t>=.63&&t<.68?.8:0;out.reach=t<.06?S(t/.06):t>.86?1-S((t-.86)/.14):1
   // Dropped free by the thumb, then a fresh one up the grip.
   if(t>=.1&&t<.12)out.mag=down.clone().multiplyScalar(.12*S((t-.1)/.02))
   else if(t>=.12&&t<.34)out.magShow=false
   else if(t>=.34&&t<.56){out.mag=out.hand.clone().sub(base);out.fresh=true}
   const seat=S((t-.56)/.02)*(1-S((t-.58)/.08));out.pos.y+=.01*seat;out.rot.x+=.05*seat
   // The slide stays back until the release.
   out.slideLock=plan?.empty?(t<.665?1:1-S((t-.665)/.015)):0
  }
  if(s==='revolver'){
   const swing=S((t-.06)/.08)*(1-S((t-.66)/.06))
   const up=S((t-.16)/.06)*(1-S((t-.3)/.08)),low=S((t-.32)/.08)*(1-S((t-.7)/.1))
   out.rot.set(.3*w+.95*up-.25*low,.2*w,-.55*w);out.pos.set(-.04*w,.05*w-.02*up,.03*w)
   const cyl=new V(-.06,g.boreY-.02,-.008)
   out.cylinder=swing
   const rear=cyl.clone().add(new V(-.004,-.012,.075))
   const keys=[[0,g.hold],[.08,cyl.clone().add(new V(-.01,-.03,.02))],[.18,cyl.clone().add(new V(-.012,-.035,.02))],[.26,cyl.clone().add(new V(-.02,-.03,.0))],[.32,POUCH],[.4,POUCH],[.5,rear.clone().add(new V(0,-.01,.05))],[.55,rear],[.6,rear.clone().add(new V(-.02,-.04,.04))],[.66,cyl.clone().add(new V(-.02,-.03,.02))],[.74,cyl.clone().add(new V(.012,-.03,.02))],[.86,g.hold],[1,g.hold]]
   out.hand=track(t,keys);out.grip=t>=.38&&t<.56?1:t<.3&&t>.06?.6:0;out.reach=t<.06?S(t/.06):t>.86?1-S((t-.86)/.14):1
   out.eject=S((t-.21)/.04)
   out.speed=t>=.38&&t<.58
  }
  if(s==='break'){
   const open=S((t-.06)/.06)*(1-S((t-.64)/.06))
   out.open=open
   out.rot.set(-.18*w+.12*S((t-.62)/.06)*(1-S((t-.72)/.08)),.22*w,-.45*w);out.pos.set(-.04*w,.04*w,.03*w)
   const breech=new V(-.01,g.boreY+.02,.03)
   const keys=[[0,g.hold],[.06,g.hold],[.2,g.hold.clone().add(new V(-.02,-.02,.04))],[.3,POUCH],[.38,POUCH],[.48,breech.clone().add(new V(-.02,.03,.08))],[.56,breech.clone().add(new V(-.02,.0,.03))],[.62,g.hold.clone().add(new V(0,-.03,.04))],[.74,g.hold],[1,g.hold]]
   out.hand=track(t,keys);out.grip=t>=.36&&t<.56?1:0;out.reach=t>.18&&t<.66?1:0
   out.eject=S((t-.18)/.05)
   out.carry=t>=.38&&t<.56
  }
  if(s==='tube'||s==='lever'){
   out.rot.set(.18*w,.34*w,-1.05*w);out.pos.set(-.09*w,.13*w,.02*w)
   const n=max(1,plan?.missing||1),a=window_[0],span=(window_[1]-a)/n,port=g.loadPort
   const k=Math.floor(clamp((t-a)/span,0,n-1e-6)),u=(t-a)/span-k
   // The shell is what is placed: up to the port, then thumbed in forward.
   const below=port.clone().add(new V(-.03,-.07,.06)),mouth=port.clone().add(new V(0,-.016,.03)),home=port.clone().add(new V(0,.002,-.045))
   if(t<a){out.hand=track(t,[[0,g.hold],[a,below.clone().sub(SHELL_GRIP)]]);out.reach=S(t/.06)}
   else if(t<window_[1]){
    const p=u<.4?below.clone().lerp(mouth,S(u/.4)):u<.68?mouth.clone().lerp(home,S((u-.4)/.28)):home.clone().lerp(below,S((u-.68)/.32))
    out.shell=u<.68?p:null
    out.hand=p.clone().sub(SHELL_GRIP)
    out.grip=u<.68?1:0;out.reach=1;out.carry=u<.68
   }else{
    const pump=g.pumpAt?g.pumpAt.clone().add(new V(-.035,-.03,0)):g.hold
    const keys=plan?.empty?[[window_[1],POUCH],[.89,pump],[.93,pump.clone().add(new V(0,0,.085))],[.96,pump],[1,g.hold]]:[[window_[1],POUCH],[1,g.hold]]
    out.hand=track(t,keys);out.reach=1-S((t-.92)/.08)
    if(plan?.empty)out.pump=S((t-.89)/.04)*(1-S((t-.93)/.03))
   }
  }
  if(s==='single'){
   out.rot.set(.15*w,.24*w,-.5*w);out.pos.set(-.05*w,.04*w,.03*w)
   const port=g.port.clone().add(new V(-.05,.0,.0))
   const keys=[[0,g.hold],[.1,boltHand],[.14,boltHand.clone().add(new V(0,0,.05))],[.24,POUCH],[.34,POUCH],[.48,port.clone().add(new V(-.02,.03,.04))],[.56,port],[.6,boltHand.clone().add(new V(0,0,.05))],[.66,boltHand],[.8,g.hold],[1,g.hold]]
   out.hand=track(t,keys);out.grip=t>=.32&&t<.56?1:t>.1&&t<.16||t>.6&&t<.66?.8:0;out.reach=t<.06?S(t/.06):t>.8?1-S((t-.8)/.2):1
   out.bolt=S((t-.1)/.04)*(1-S((t-.62)/.04));out.carry=t>=.34&&t<.56
  }
  out.w=w
  return out
 }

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
 // Place the support hand at a point in the gun's own frame.
 function placeHand(g,palm,arm,shoulder,c,mirror){
  g.model.updateWorldMatrix(true,false)
  const world=g.model.localToWorld(c.hand.clone())
  palm.parent.updateWorldMatrix(true,false)
  palm.position.copy(palm.parent.worldToLocal(world.clone()))
  const r=c.reach,grip=c.grip
  const e=new T.Euler(-1.18+.63*r-.35*grip,-.29-.43*r,-.24-.22*r+.25*grip,'YXZ')
  const q=new T.Quaternion().setFromEuler(e)
  if(mirror){const mq=g.model.getWorldQuaternion(new T.Quaternion()),pq=palm.parent.getWorldQuaternion(new T.Quaternion()).invert();q.premultiply(mq).premultiply(pq)}
  palm.quaternion.copy(q)
  const weights=palm.children[0]?.morphTargetInfluences
  if(weights){weights[0]=.12+.5*r*(1-grip);weights[1]=.06+.23*r+.55*grip;weights[2]=.12+.1*grip}
  if(arm)tether(arm,palm.getWorldPosition(new V()),shoulder)
 }
 function partsFor(g,c,t){
  const u=g.u,set=(p,x=0,y=0,z=0)=>{const h=p.userData.home;if(h)p.position.copy(h.p).add(new V(x,y,z))}
  // Magazine: home, in the hand, or gone.
  if(g.mag){
   g.mag.visible=c.magShow
   const h=g.mag.userData.home
   if(h){g.mag.position.copy(h.p);g.mag.quaternion.copy(h.q);if(c.mag)g.mag.position.add(c.mag)}
   if(g.rounds)showStack(g,c.fresh?propCapacity[g.i]:shown(g))
  }
  if(g.bolt&&(c.bolt||c.boltTurn)){
   if(u.slide)set(g.bolt,0,0,.05*c.bolt)
   else if(g.style==='bolt'){const a=1.02*c.boltTurn;g.bolt.rotation.z=a;set(g.bolt,.038*sin(a),.038-.038*cos(a),.072*c.bolt)}
   else set(g.bolt,0,0,.05*c.bolt)
  }
  // An automatic that ran dry stays open until the handle is worked.
  const shut=typeof GunMotion!=='undefined'&&!GunMotion.AK.has(g.i)&&g.style==='mag'&&plan?.empty&&u.bolt===g.bolt&&g.bolt&&!u.pump?t<.745?1:1-S((t-.755)/.02):0
  if(shut>0)set(g.bolt,0,0,.05*shut)
  if(u.slide&&c.slideLock!==undefined&&!(c.bolt>0))set(u.slide,0,0,.05*c.slideLock)
  if(u.pump&&c.pump)set(u.pump,0,0,.085*c.pump)
  if(g.cyl){
   set(u.drum,-.05*c.cylinder,-.01*c.cylinder,0)
   const live=c.speed||t>=.55&&t<1?6:shown(g)
   if(t<.25)orderCylinder(g,shown(g),.03*c.eject,true)
   else if(t<.55)orderCylinder(g,0,0,false)
   else orderCylinder(g,t>=.55?6:shown(g),0,true)
   if(c.speed){
    // The speedloader: six rounds round a black hub, held at the rear.
    const hub=c.hand.clone().add(new V(.036,.026,-.008)).sub(u.drum.position)
    g.loader.visible=true;g.loader.position.copy(c.hand.clone().add(new V(.036,.026,.0)))
    g.hand.show(0)
   }else g.loader.visible=false
   if(c.speed){g.cylHand=true;for(let k=0;k<6;k++){const a=(k+.5)*TAU/6;g.hand.n>=6&&g.hand.set(k,tmpM.makeTranslation(g.loader.position.x+.0205*cos(a),g.loader.position.y+.0205*sin(a),g.loader.position.z-g.cal.L/2))}g.hand.show(6)}
  }
  if(g.brl){
   u.barrels.rotation.x=-.62*c.open
   if(t<.18)orderBarrels(g,shown(g),.0,true)
   else if(t<.56)orderBarrels(g,0,.02*c.eject,t<.24)
   else orderBarrels(g,2,0,false)
   if(c.carry){for(let k=0;k<2;k++)g.hand.set(k,tmpM.makeTranslation(c.hand.x+.03+(k?.02:0),c.hand.y+.03,c.hand.z-.01));g.hand.show(2)}else g.hand.show(0)
  }
  if((g.style==='tube'||g.style==='lever'||g.style==='single')&&g.hand){
   if(c.carry){
    const p=c.shell||c.hand.clone().add(SHELL_GRIP)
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
  if((s==='mag'||s==='bolt'||s==='belt')&&hit(.24))dropMag(g,new V(-.6,-.7,-1.5))
  if(s==='pistol'&&hit(.12))dropMag(g,g.axis.clone().multiplyScalar(-1.1).add(new V(-.2,0,-1.3)))
  if(s==='revolver'){
   if(hit(.26))for(let k=0;k<6;k++){const ch=g.chambers[k],o=g.u.drum.localToWorld(new V(ch.x,ch.y,ch.z+.04));throwCase(g,overlayPoint(o),new V((Math.random()-.5)*.6,-1.4-Math.random()*.6,.3),true)}
   if(hit(.58))dropObject(g.loader,new V(-.3,-.8,-1.2),.012)
  }
  if(s==='break'&&hit(.24))for(let k=0;k<2;k++){const ch=g.chambers[k],o=g.u.barrels.localToWorld(new V(ch.x,ch.y,ch.z+.05));throwCase(g,overlayPoint(o),new V(k?.5:-.3,1.4,1.6),true)}
 }
 function overlayPoint(world){return world.clone()}

 // ---------------------------------------------------------------- run every frame
 // compact: the found guns in viewRig. Rifle: the issued AR-07 in rig.
 function frameGun(g,dt,palm,arm,shoulder,mirror){
  if(!g)return null
  const t=reload>0&&plan&&plan.i===g.i?1-reload/SPAN:-1
  casings(g,dt)
  if(t<0){if(plan&&!(reload>0))plan=null;idle(g);return null}
  const c=choreo(g,t)
  partsFor(g,c,t)
  events(g,c,t)
  sounds(g,t)
  plan.last=t
  if(palm)placeHand(g,palm,arm,shoulder,c,mirror)
  return c
 }
 function compact(i,dt){
  const g=gunFor(i)
  if(!g)return
  if(plan&&reload>0&&plan.i===i){
   // Pose first, then the hand follows the gun.
   const t=1-reload/SPAN,c=choreo(g,t)
   viewRig.position.add(c.pos);viewRig.rotation.x+=c.rot.x;viewRig.rotation.y+=c.rot.y;viewRig.rotation.z+=c.rot.z
  }
  const sup=viewHands.find(h=>h.side<0)
  frameGun(g,dt,plan&&reload>0?sup?.palm:null,sup?.arm,new V(-.381,-.428,-.03),false)
 }
 function rifle(dt,hand){
  const g=gunFor(0)
  if(!g)return false
  const on=plan&&reload>0&&plan.i===0
  // The rifle's support glove is where the hand starts and ends.
  if(!on&&hand?.support){g.model.updateWorldMatrix(true,false);g.hold=g.model.worldToLocal(hand.support.getWorldPosition(new V()))}
  if(on){
   const t=1-reload/SPAN,c=choreo(g,t)
   rig.position.add(c.pos);rig.rotation.x+=c.rot.x;rig.rotation.y+=c.rot.y;rig.rotation.z+=c.rot.z
  }
  frameGun(g,dt,on?hand?.palm:null,hand?.arm,new V(-.397,-.432,-.08),true)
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

 return {prepare,begin,load,pace,cancelForFire,compact,rifle,world,reset,gunFor,get plan(){return plan},styleOf,guns,dropped,flying}
})()
