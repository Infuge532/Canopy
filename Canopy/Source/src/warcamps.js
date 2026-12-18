// Bandit camps: three fortified camps out in the jungle, well away from the
// valley and the villages. Each has its own look (campKit.js), four guards, a
// tougher leader whose body holds better loot, and two padlocked crates. Cleared camps are manned again after a while. Free Roam and
// Survival only; in Duo the host mans them from the shared rival roster.
// (The valley buildings already use the name `camps`, so this is Warcamps.)
const Warcamps=(()=>{
 const GUARDS=4,BACK=300,LEADER_HP=240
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
 const CLEAR=13.6
 const rawReserved=reserved
 reserved=function(x,z,r=0){
  if(rawReserved(x,z,r))return true
  if(!sites)findSites()
  for(const c of sites)if(abs(x-c.x)<CLEAR+r&&abs(z-c.z)<CLEAR+r&&hypot(x-c.x,z-c.z)<CLEAR+r)return true
  return false
 }

 // ---------- the camp itself, built in campKit.js
 function fire(x,y,z){
  const g=group(scene,x,y,z),flame=[]
  for(let i=0;i<5;i++){
   const o=new T.Sprite(new T.SpriteMaterial({map:glow,color:[0xffe2a0,0xffa040,0xff8a2a,0xff6a1a,0xff5a12][i],transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.8}))
   o.position.set(rand(-.11,.11),.2+i*.11,rand(-.11,.11));g.add(o);flame.push(o)
  }
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff7a2a,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.25}))
  halo.position.y=.5;halo.scale.setScalar(4.2);g.add(halo)
  // Sparks and smoke going up past the pot.
  const drift=[];for(let i=0;i<9;i++){const o=new T.Sprite(new T.SpriteMaterial({map:glow,color:i<5?0xffb35a:0x8d8a84,transparent:true,blending:i<5?T.AdditiveBlending:T.NormalBlending,depthWrite:false,opacity:0}));g.add(o);drift.push({o,k:i/9,smoke:i>4})}
  fires.push({g,flame,halo,drift,phase:rand(0,TAU)})
 }
 function flagpole(c,i){
  const [u,w]=[2.9,-2.5],x=c.x+u*cos(c.face)+w*sin(c.face),z=c.z-u*sin(c.face)+w*cos(c.face),y=ground(x,z),g=group(scene,x,y,z)
  mesh(g,new T.CylinderGeometry(.045,.07,7.6,9),CampKit.materials().bark,0,3.7,0);mesh(g,new T.SphereGeometry(.09,10,8),CampKit.materials().brass||std(0xb48a3e),0,7.55,0)
  const cloth=mesh(g,new T.PlaneGeometry(1.15,2.1,8,8).translate(.62,0,0),CampKit.materials()[CampKit.THEMES[i%3].cloth],0,6.3,0);cloth.castShadow=true
  flags.push({cloth,base:cloth.geometry.attributes.position.array.slice(),phase:rand(0,TAU)})
  barrier({position:new V()},x,y+1.2,z,.2,2.4,.2)
 }
 function build(){
  if(built||!campProps?.old_military_crate||!viewModels[10])return
  built=true
  for(const [i,c] of findSites().entries()){c.y=ground(c.x,c.z);c.g=CampKit.build(c,i,fire).g;flagpole(c,i)}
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
 // Bandits wear a headscarf and a mask in the camp's colour, not an army helmet.
 const scarves=new Map()
 function outfit(a,i,lead){
  if(!a.helmet)return
  if(a.bandit===undefined)a.bandit=a.helmet.children.filter(o=>o!==a.beret)
  for(const o of a.bandit)o.visible=i<0
  if(a.scarf)a.scarf.visible=false
  if(i<0)return
  if(!scarves.has(i))scarves.set(i,std(CampKit.THEMES[i%3].wrap,{map:fabric,bumpMap:fabric,bumpScale:.001,roughness:1,side:T.DoubleSide}))
  a.scarves??={}
  if(!a.scarves[i]){
   const m=scarves.get(i),g=group(a.helmet,0,0,0)
   // Cloth pulled tight over the skull with folds, knotted at the back.
   const cap=new T.SphereGeometry(.134,28,16,0,TAU,0,PI*.56),p=cap.attributes.position
   for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),a=Math.atan2(x,z),f=1+.022*sin(a*5+y*38)*smooth((.134-y)/.1);p.setXYZ(j,x*f,y*.92+(z<0?.0:-.028*smooth(z/.13)),z*f*1.14)}
   cap.computeVertexNormals();mesh(g,cap,m,0,-.045,.014)
   ell(g,m,.02,-.085,.168,.03,.024,.022)
   for(const s of [-1,1]){const t=mesh(g,new T.PlaneGeometry(.045,.16,1,3),m,.02+s*.022,-.16,.18);t.rotation.set(.25,0,s*.22)}
   const mask=mesh(g,new T.CylinderGeometry(.112,.094,.115,18,1,true,PI*.56,PI*.88).scale(1,1,1.14),m,0,-.135,-.008)
   a.scarves[i]=g
  }
  a.scarf=a.scarves[i];a.scarf.visible=true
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
  const spots=[[1.1,6.9,PI],[-3.5,1.6,PI/2],[3.1,-1.1,PI+.5],[-2.2,-2.4,PI-.4],[0,-3.1,PI]]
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
   outfit(a,sites.indexOf(c),lead)
   a.leader=lead;beret(a,lead)
   if(lead){a.hp=LEADER_HP;c.leader=a}
   c.crew.push(a)
  })
  c.manned=true
  if(typeof Crates!=='undefined'){const i=sites.indexOf(c);if(c.restock)Crates.restock(i);if(c.restock&&duo())Crates.send({op:'stock',site:i});c.restock=true}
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
   f.g.visible=f.g.position.distanceToSquared(camera.position)<70*70
   if(f.g.visible)for(const q of f.drift){q.k=(q.k+dt*(q.smoke?.16:.45))%1;const u=q.k;q.o.position.set(.16*sin(u*9+f.phase+q.smoke*2)+(q.smoke?.5*u*u:0),.35+u*(q.smoke?3.4:1.7),.16*cos(u*7+f.phase));q.o.scale.setScalar(q.smoke?.4+u*1.5:.05);q.o.material.opacity=q.smoke?.2*(1-u)*min(1,u*5):(1-u)*.9}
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
  for(const a of actors){if(a.scarf?.visible)outfit(a,-1);if(a.camp)a.camp=null;if(a.leader){a.leader=false;beret(a,false)}}
  if(sites)for(const c of sites){c.crew=[];c.leader=null;c.manned=false;c.clearedAt=-1e9;c.leaderDown=false;c.restock=false}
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
