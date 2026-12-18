// Enemy camps: three fortified camps out in the jungle, well away from the
// valley and the villages. Each one has a sandbag ring, tents, crates, a
// campfire and a flag, three guards and a tougher leader whose body holds
// better loot. Cleared camps are manned again after a while. Free Roam and
// Survival only; in Duo the host mans them from the shared rival roster.
// (The valley buildings already use the name `camps`, so this is Warcamps.)
const Warcamps=(()=>{
 const GUARDS=3,BACK=300,LEADER_HP=240
 const NAMES=['Viper Camp','Red Ridge Camp','Black Creek Camp']
 let sites=null,built=false,live=false,pool=[],retry=0
 const fires=[],flags=[]

 // ---------- where the camps go
 // Deterministic, so both Duo players build the same camps in the same spots.
 function findSites(){
  if(sites)return sites
  const ok=(x,z)=>{
   if(abs(x)>160||abs(z)>160)return false
   if(abs(x)<60&&abs(z)<55)return false
   if(inVillage(x,z,30))return false
   if(frontierSites.some(c=>hypot(c.x-x,c.z-z)<26))return false
   // Leave the story theatre's strip and jungle alone.
   if(x< -40&&z> -30&&z<160)return false
   if(bank(x,z)<5||rawReserved(x,z,4))return false
   const h=ground(x,z)
   for(let k=0;k<12;k++){
    const u=x+10*cos(k*PI/6),v=z+10*sin(k*PI/6)
    if(bank(u,v)<2.5||abs(ground(u,v)-h)>1.6)return false
    const m=x+5*cos(k*PI/6),n=z+5*sin(k*PI/6)
    if(abs(ground(m,n)-h)>.9)return false
   }
   return true
  }
  // Best open ground first, keeping the camps well apart.
  const all=[]
  for(let x=-156;x<=156;x+=4)for(let z=-156;z<=156;z+=4)if(ok(x,z))all.push({x,z,s:abs(hypot(x,z)-118)+.2*abs(ground(x,z)-ground(x+6,z+6))})
  all.sort((a,b)=>a.s-b.s)
  const found=[]
  for(const p of all){if(found.length<3&&found.every(q=>hypot(q.x-p.x,q.z-p.z)>=100))found.push(p)}
  sites=found.map((p,i)=>({x:p.x,z:p.z,name:NAMES[i],crew:[],leader:null,clearedAt:-1e9,manned:false,face:Math.atan2(-p.x,-p.z)}))
  return sites
 }

 // The jungle cells skip reserved ground, so the camp yards stay clear of
 // trees and brush. The sites are worked out once, from the plain rule.
 const CLEAR=11.5
 const rawReserved=reserved
 reserved=function(x,z,r=0){
  if(rawReserved(x,z,r))return true
  if(!sites)findSites()
  for(const c of sites)if(abs(x-c.x)<CLEAR+r&&abs(z-c.z)<CLEAR+r&&hypot(x-c.x,z-c.z)<CLEAR+r)return true
  return false
 }

 // ---------- the camp itself
 function mats(){
  return {
   sack:(()=>{const m=burlap?burlap.clone():std(0xa08a5c,{roughness:1});m.color=new T.Color(0xd8c79c);return m})(),
   wood:lumber||std(0x7a5a3a,{roughness:.9}),
   tent:std(0x56603e,{roughness:.95,side:T.DoubleSide}),
   dark:std(0x262a22,{roughness:1}),
   iron:iron||std(0x3c3f42,{roughness:.6,metalness:.5}),
   drum:std(0x3f5236,{roughness:.6,metalness:.3}),
   rust:std(0x7a3e22,{roughness:.8,metalness:.2}),
   stone:std(0x6d6a62,{roughness:1}),
   ash:std(0x1c1a18,{roughness:1}),
   flag:std(0xffffff,{side:T.DoubleSide,roughness:.9,map:canvasTex(256,160,(p,W,H)=>{
    p.fillStyle='#7c1d17';p.fillRect(0,0,W,H);p.fillStyle='#16110f';p.fillRect(0,H*.38,W,H*.24)
    p.beginPath();p.arc(W*.5,H*.5,H*.28,0,TAU);p.fill();p.fillStyle='#d9b45a'
    p.beginPath();for(let i=0;i<10;i++){const r=i%2?H*.1:H*.24,a=-PI/2+i*PI/5;p.lineTo(W*.5+r*cos(a),H*.5+r*sin(a))}p.fill()})})
  }
 }
 // A short run of stacked sandbags, with a collision box the height of the wall.
 function sandbags(M,g,x,z,angle,len){
  const y=ground(g.position.x+x,g.position.z+z)-g.position.y
  const n=Math.max(2,Math.round(len/.62))
  for(let row=0;row<3;row++){
   const off=row%2?.31:0,count=row===2?n-1:n
   for(let i=0;i<count;i++){
    const u=-len/2+.31+off+i*(len-.62)/max(1,n-1)
    const bx=x+u*cos(angle),bz=z-u*sin(angle)
    part(g,M.sack,bx,y+.17+row*.3,bz,.6,.3,.42+row*-.04,angle+rand(-.08,.08))
   }
  }
  barrier(g,x,y+.6,z,len,1.2,.6,angle)
 }
 function tent(M,g,x,z,angle){
  const y=ground(g.position.x+x,g.position.z+z)-g.position.y
  const t=group(g,x,y,z);t.rotation.y=angle
  for(const s of [-1,1]){const o=mesh(t,new T.BoxGeometry(2.05,.04,3.4),M.tent,s*.7,.76,0);o.rotation.z=s*.82}
  mesh(t,new T.CylinderGeometry(.04,.04,3.6,6).rotateX(PI/2),M.wood,0,1.47,0)
  for(const e of [-1.7,1.7])mesh(t,new T.CylinderGeometry(.035,.035,1.5,6),M.wood,0,.75,e)
  // A dark back wall and a bedroll you can see through the open front.
  const back=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1.42,0,0,1.42,0,0,0,1.47,0],3));back.computeVertexNormals()
  mesh(t,back,M.dark,0,0,-1.68)
  mesh(t,new T.BoxGeometry(.7,.08,1.9),M.dark,-.4,.05,-.5)
  barrier(g,x,y+.75,z,2.7,1.5,3.4,angle)
 }
 function drum(M,g,x,z,m){
  const y=ground(g.position.x+x,g.position.z+z)-g.position.y
  mesh(g,new T.CylinderGeometry(.29,.29,.88,14),m,x,y+.44,z)
  barrier(g,x,y+.44,z,.58,.88,.58)
 }
 function campfire(M,g,x,z){
  const y=ground(g.position.x+x,g.position.z+z)-g.position.y
  for(let i=0;i<9;i++){const a=i*TAU/9;mesh(g,new T.DodecahedronGeometry(.14),M.stone,x+.5*cos(a),y+.06,z+.5*sin(a))}
  mesh(g,new T.CylinderGeometry(.45,.45,.04,14),M.ash,x,y+.02,z)
  for(let i=0;i<3;i++){const o=mesh(g,new T.CylinderGeometry(.06,.07,.8,6),M.wood,x,y+.16,z);o.rotation.set(1.25,i*TAU/3,0,'YXZ')}
  const flame=[]
  for(let i=0;i<3;i++){
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:i?0xff8a2a:0xffd27a,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.8}))
   s.position.set(x+rand(-.08,.08),y+.35+i*.12,z+rand(-.08,.08));s.scale.setScalar(.9-i*.2);g.add(s);flame.push(s)
  }
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff7a2a,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.25}))
  halo.position.set(x,y+.5,z);halo.scale.setScalar(4.2);g.add(halo)
  fires.push({flame,halo,phase:rand(0,TAU)})
 }
 function flagpole(M,g,x,z){
  const y=ground(g.position.x+x,g.position.z+z)-g.position.y
  mesh(g,new T.CylinderGeometry(.05,.06,5.2,8),M.iron,x,y+2.6,z)
  const cloth=mesh(g,new T.PlaneGeometry(1.5,.95,8,1).translate(.75,0,0),M.flag,x+.05,y+4.6,z)
  flags.push({cloth,base:cloth.geometry.attributes.position.array.slice(),phase:rand(0,TAU)})
  barrier(g,x,y+1.2,z,.2,2.4,.2)
 }
 function build(){
  if(built||!campProps?.old_military_crate)return
  built=true
  const M=mats()
  for(const c of findSites()){
   const y=ground(c.x,c.z),g=group(scene,c.x,y,c.z)
   c.g=g;c.y=y
   // A ring of sandbag walls with two openings, one facing the valley.
   const R=7.6
   for(let k=0;k<12;k++){
    const a=c.face+k*TAU/12
    if(k===0||k===6)continue
    const x=R*sin(a),z=R*cos(a)
    sandbags(M,g,x,z,a+PI/2,R*TAU/12-.4)
   }
   // Tents on either side of the yard, crates and drums by the walls.
   const L=(u,w)=>[u*cos(c.face)+w*sin(c.face),-u*sin(c.face)+w*cos(c.face)]
   tent(M,g,...L(-3.6,-1),c.face+PI/2);tent(M,g,...L(3.6,-1),c.face-PI/2)
   campfire(M,g,...L(0,1.2))
   flagpole(M,g,...L(1.6,-4.6))
   for(const [u,w,s,r] of [[-4.6,3.4,1,.3],[-4,4.4,.8,1.1],[4.8,3,1,-.4],[-1.2,-5.2,.9,.1]]){
    const [x,z]=L(u,w),gy=ground(c.x+x,c.z+z)-y
    prop(g,'old_military_crate',x,gy,z,c.face+r,s);barrier(g,x,gy+.4*s,z,.9*s,.8*s,.7*s,c.face+r)
   }
   drum(M,g,...L(5,1.6),M.drum);drum(M,g,...L(5.5,.9),M.rust);drum(M,g,...L(-5.2,1.9),M.drum)
   const [sx,sz]=L(-2.2,3.2);prop(g,'wooden_stool_01',sx,ground(c.x+sx,c.z+sz)-y,sz,0,1)
   // Gun rack by the flag.
   const [rx,rz]=L(-1.6,-5.4),ry=ground(c.x+rx,c.z+rz)-y
   const rack=group(g,rx,ry,rz);rack.rotation.y=c.face
   mesh(rack,new T.BoxGeometry(1.6,.08,.12),M.wood,0,.9,0);mesh(rack,new T.BoxGeometry(1.6,.08,.12),M.wood,0,.3,.2)
   for(const e of [-.75,.75])mesh(rack,new T.BoxGeometry(.08,1,.08),M.wood,e,.5,0)
   for(let i=0;i<4;i++){const o=mesh(rack,new T.BoxGeometry(.05,1.05,.09),M.iron,-.5+i*.33,.6,.08);o.rotation.x=-.18}
  }
 }

 // ---------- who mans them
 const eligible=()=>state==='play'&&!(typeof Campaign!=='undefined'&&Campaign.active)&&(basin||activePatrols)&&!basin?.guest
 const duo=()=>!!basin?.duo
 // Solo: the camps have their own soldiers on top of the usual 17 rivals.
 // Duo: the host borrows dead rivals, because the guest only mirrors those 17.
 function grow(){
  if(pool.length>=sites.length*(GUARDS+1)||!player?.ambushModel)return pool.length>=sites.length*(GUARDS+1)
  const a=soldier(player.ambushModel);actors.pop()
  a.root.visible=a.shadow.visible=false;a.hp=0;a.campGuard=true
  dressPatrolProp(a)
  pool.push(a)
  return pool.length>=sites.length*(GUARDS+1)
 }
 function crewOf(c){
  if(duo()){
   const free=actors.slice(1).filter(a=>a.hp<=0&&a!==basinPeer&&!a.campGuard&&(!basin||basin.clock>=(a.readyAfter||0)))
   return free.length>=GUARDS+1?free.slice(0,GUARDS+1):null
  }
  const i=sites.indexOf(c),crew=pool.slice(i*(GUARDS+1),(i+1)*(GUARDS+1))
  return crew.length===GUARDS+1?crew:null
 }
 function beret(a,on){
  if(!a.beret){
   const g=group(a.helmet,0,.03,0)
   const cap=mesh(g,new T.SphereGeometry(.15,14,8,0,TAU,0,PI/2).scale(1,.45,1.05),std(0x8c1a14,{roughness:.9}),0,0,0)
   cap.rotation.z=.18
   mesh(g,new T.TorusGeometry(.145,.018,6,18).rotateX(PI/2),std(0x1a1410,{roughness:.9}),0,0,0)
   mesh(g,new T.CircleGeometry(.035,10),std(0xd9b45a,{metalness:.6,roughness:.4}),.02,.03,-.14)
   a.beret=g
  }
  a.beret.visible=on
 }
 function man(c){
  const crew=crewOf(c)
  if(!crew)return false
  const L=(u,w)=>[c.x+u*cos(c.face)+w*sin(c.face),c.z-u*sin(c.face)+w*cos(c.face)]
  const spots=[[0,6.2,0],[-5.4,-2.6,-PI/2],[5.2,-3.2,PI/2],[0,-1.8,PI]]
  c.crew=[];c.leader=null
  crew.forEach((a,k)=>{
   const [u,w,turn]=spots[k],[x,z]=L(u,w)
   if(a.fall)keepFallen(a)
   if(!actors.includes(a))actors.push(a)
   a.woodlandPost=null;a.roving=false;a.target=null;a.dropIn=false;a.bounty=0
   place(a,x,z)
   a.post=new V(x,0,z);a.holdPost=true;a.alerted=false;a.camp=c
   a.root.rotation.y=c.face+turn
   a.root.visible=a.shadow.visible=false
   if(basin){a.generation=++basin.spawned;a.partnerHeld=false;a.readyAfter=duo()?0:Infinity}
   const lead=k===GUARDS
   a.leader=lead;beret(a,lead)
   if(lead){a.hp=LEADER_HP;c.leader=a}
   c.crew.push(a)
  })
  c.manned=true
  return true
 }
 function left(c){return c.crew.filter(a=>a.hp>0&&a.camp===c).length}

 // A shot from the player draws camp guards in earshot toward it.
 const HEAR=60
 function heard(p){
  if(!live)return
  for(const c of sites)for(const a of c.crew){
   if(a.hp<=0||a.camp!==c||a.target)continue
   const q=a.root.position,d=hypot(q.x-p.x,q.z-p.z)
   if(d>HEAR)continue
   a.alerted=true;a.heardAt=elapsed;a.heardPoint??=new V();a.heardPoint.copy(p)
   a.post=new V(q.x+(p.x-q.x)*.3,0,q.z+(p.z-q.z)*.3)
  }
 }
 if(typeof Dropzone!=='undefined'){const base=Dropzone.heard;Dropzone.heard=p=>{base(p);heard(p)}}

 let clock=0
 function step(dt){
  if(!sites)findSites()
  build()
  for(const f of fires){
   const k=.75+.25*sin(elapsed*13+f.phase)*sin(elapsed*7.3+f.phase*2)
   f.flame.forEach((s,i)=>{s.material.opacity=k*(.85-i*.15);s.scale.setScalar((.9-i*.2)*(.85+.3*k))})
   f.halo.material.opacity=(Economy?.night?.()?.45:.18)*k
  }
  for(const f of flags){
   const a=f.cloth.geometry.attributes.position,b=f.base
   for(let i=0;i<a.count;i++){const x=b[i*3];a.array[i*3+2]=b[i*3+2]+.12*x*sin(elapsed*3.2+f.phase-x*3)}
   a.needsUpdate=true
  }
  if(!eligible()||!built)return
  if(Skydive?.cinema||Skydive?.air)return
  clock+=dt
  if(!duo()&&!grow())return
  if(!live){
   live=true
   for(const c of sites)man(c)
   return
  }
  retry-=dt
  for(const c of sites){
   // A borrowed leader that came back as an ordinary rival loses the beret.
   if(c.leader&&c.leader.hp>0&&c.leader.camp!==c){c.leader.leader=false;beret(c.leader,false);c.leader=null}
   if(!c.manned){
    if(clock-c.clearedAt<BACK||retry>0)continue
    const p=player.root.position
    if(hypot(p.x-c.x,p.z-c.z)<90)continue
    if(!man(c))retry=20
    continue
   }
   for(const a of c.crew)if(a.camp===c&&a.hp<=0){a.camp=null;a.holdPost=false}
   if(c.leader&&c.leader.hp<=0&&!c.leaderDown){
    c.leaderDown=true
    toast(c.name+' leader down   /   Search the body for better loot')
   }
   if(!left(c)){
    c.manned=false;c.clearedAt=clock;c.leaderDown=false
    for(const a of c.crew)if(a.camp===c)a.camp=null
    toast(c.name+' cleared   /   It will be manned again later')
    tone(440,660,.07,.2);tone(660,990,.06,.2,.12)
   }
  }
 }
 function reset(){
  live=false;clock=0;retry=0
  for(const a of pool){
   const i=actors.indexOf(a)
   if(i>=0){if(typeof releaseRagdoll==='function')releaseRagdoll(a);actors.splice(i,1)}
   a.hp=0;a.fall=null;a.root.visible=a.shadow.visible=false;a.camp=null;a.leader=false;a.holdPost=false;a.post=null
  }
  for(const a of actors){if(a.camp)a.camp=null;if(a.leader){a.leader=false;beret(a,false)}}
  if(sites)for(const c of sites){c.crew=[];c.leader=null;c.manned=false;c.clearedAt=-1e9;c.leaderDown=false}
 }

 // ---------- map marks
 const pins=()=>(sites&&live?sites:[]).map(c=>({x:c.x,z:c.z,glyph:'X',ink:c.manned?'#ff6a55':'#9aa39a',name:c.name+(c.manned?'':' (cleared)')}))
 return {step,reset,heard,pins,
  get sites(){return sites},get live(){return live},
  inspect(){return {built,live,pool:pool.length,actors:actors.length,
   sites:(sites||[]).map(c=>[c.name,c.x,c.z,+(c.y??0).toFixed(1),c.manned?1:0,left(c),c.leader?Math.ceil(c.leader.hp):0])}}}
})()

// Extra marks on the minimap and the full map, from any module that lists them.
const fieldMarks=[]
{
 const basePins=mapPins
 mapPins=function(c,x,z,s){
  basePins(c,x,z,s)
  const co=cos(yaw),si=sin(yaw)
  for(const src of fieldMarks)for(const p of src()){
   let dx=(p.x-x)*s,dz=(p.z-z)*s,d=hypot(dx,dz),k=min(1,112/max(d,.001))
   mapSymbol(c,(dx*co-dz*si)*k,(dz*co+dx*si)*k,p.glyph,p.ink,p.r||11)
  }
 }
 const baseSurvey=renderSurvey
 renderSurvey=function(c){
  const skip=surveyJob&&lastSurvey>=0
  baseSurvey(c)
  if(skip)return
  const canvas=c.canvas,rect=canvas.getBoundingClientRect(),w=rect.width||canvas.width,h=rect.height||canvas.height
  if(!w||!h)return
  const ratio=rect.width?min(2,devicePixelRatio||1):1,scale=clamp(min(w/980,h/580),.8,1.65)
  const X=w/(2*scale),Z=h/(2*scale)
  const {x,z,s}=surveyFrame(player.root.position,X,Z)
  c.save();c.setTransform(scale*ratio,0,0,scale*ratio,canvas.width/2,canvas.height/2)
  for(const src of fieldMarks)for(const p of src()){
   let u=(p.x-x)*s,v=(p.z-z)*s
   const k=max(1,abs(u)/(X-16),abs(v)/(Z-16)),edge=k>1
   u/=k;v/=k
   mapSymbol(c,u,v,p.glyph,p.ink,edge?10:13)
   if(p.name&&!edge){c.font='bold 13px Consolas';c.textAlign='center';c.fillStyle='#101f1dcc'
    const tw=c.measureText(p.name.toUpperCase()).width/2+6;c.fillRect(u-tw,v+17,2*tw,19)
    c.fillStyle=p.ink;c.fillText(p.name.toUpperCase(),u,v+31)}
  }
  c.restore()
 }
}
fieldMarks.push(Warcamps.pins)
