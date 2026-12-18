// Helicopter supply drop: every so often a supply helicopter flies in, lands
// in a jungle clearing somewhere between 60 and 200 m from the player, drops
// off a crate and five guards, and leaves. The landing zone is marked on the
// map and on the HUD with a countdown. Whoever opens the crate first gets it;
// if the clock runs out, the enemy carries it off. Free Roam and Survival
// only, first one about three minutes in. In Duo the host runs it.
const Helidrop=(()=>{
 const FIRST=180,GAP=[480,600],HOLD=300,GUARDS=5,PAD=9.5
 let zones=null,heli=null,crate=null,pool=[],phase='idle',clock=0,next=FIRST,t=0,lz=null,crew=[],hud=null,focus=null
 let thump=null,whine=null,dust=[]

 // ---------- landing zones
 // Fixed clearings, worked out the same way on every machine, that the jungle
 // cells keep free of trees and brush.
 const rawReserved=reserved
 function findZones(){
  if(zones)return zones
  const camps=()=>typeof Warcamps!=='undefined'&&Warcamps.sites||[]
  const ok=(x,z)=>{
   if(abs(x)>165||abs(z)>165)return false
   if(abs(x)<48&&abs(z)<44)return false
   if(x< -40&&z> -30&&z<160)return false
   if(inVillage(x,z,24))return false
   if(frontierSites.some(c=>hypot(c.x-x,c.z-z)<22))return false
   if(camps().some(c=>hypot(c.x-x,c.z-z)<45))return false
   if(bank(x,z)<3||rawReserved(x,z,3))return false
   const h=ground(x,z)
   for(let k=0;k<10;k++){
    const u=x+8*cos(k*TAU/10),v=z+8*sin(k*TAU/10)
    if(bank(u,v)<1.5||abs(ground(u,v)-h)>1.7)return false
    if(abs(ground(x+4*cos(k*TAU/10),z+4*sin(k*TAU/10))-h)>.85)return false
   }
   return true
  }
  const all=[]
  for(let x=-162;x<=162;x+=6)for(let z=-162;z<=162;z+=6)if(ok(x,z))all.push({x,z,s:abs(ground(x,z)-ground(x+4,z))+abs(ground(x,z)-ground(x,z+4))})
  all.sort((a,b)=>a.s-b.s)
  zones=[]
  for(const p of all)if(zones.length<16&&zones.every(q=>hypot(q.x-p.x,q.z-p.z)>=55))zones.push({x:p.x,z:p.z})
  return zones
 }
 reserved=function(x,z,r=0){
  if(rawReserved(x,z,r))return true
  if(!zones)findZones()
  for(const c of zones)if(abs(x-c.x)<PAD+r&&abs(z-c.z)<PAD+r&&hypot(x-c.x,z-c.z)<PAD+r)return true
  return false
 }

 // ---------- the helicopter
 function model(){
  const g=group(scene,0,-500,0)
  const olive=std(0x4a5236,{roughness:.6,metalness:.25}),dark=std(0x1d211b,{roughness:.7,metalness:.3})
  const glass=std(0x1b2a33,{roughness:.1,metalness:.6}),blade=std(0x22241f,{roughness:.6,metalness:.2})
  // Body along -z (nose) to +z (tail).
  const body=mesh(g,new T.SphereGeometry(1,20,14).scale(1.25,1.15,2.9),olive,0,1.75,-.6)
  mesh(g,new T.SphereGeometry(1,16,10,0,TAU,0,PI/2).scale(1.05,.8,1.4).rotateX(-PI/2.4),glass,0,2.05,-2.45)
  mesh(g,new T.BoxGeometry(2.2,1.3,2.2),olive,0,1.85,.4)
  for(const s of [-1,1])mesh(g,new T.BoxGeometry(.04,1.05,1.5),dark,s*1.11,1.75,.1) // open side doors
  mesh(g,new T.CylinderGeometry(.22,.45,6.4,10).rotateX(PI/2),olive,0,2.3,4.4)
  const fin=mesh(g,new T.BoxGeometry(.12,1.6,1),olive,0,3,7.4);fin.rotation.x=-.35
  mesh(g,new T.BoxGeometry(1.9,.08,.6),olive,0,2.4,6.9)
  mesh(g,new T.CylinderGeometry(.5,.6,.55,12),dark,0,3.05,-.2) // engine housing
  mesh(g,new T.CylinderGeometry(.09,.09,.6,8),dark,0,3.5,-.2)
  for(const s of [-1,1]){
   mesh(g,new T.CylinderGeometry(.06,.06,4.6,8).rotateX(PI/2),dark,s*1.15,.06,-.3)
   for(const z of [-1.5,.9]){const o=mesh(g,new T.CylinderGeometry(.05,.05,.9,6),dark,s*1.05,.48,z);o.rotation.z=s*.35}
  }
  const rotor=group(g,0,3.82,-.2)
  for(let i=0;i<4;i++){const o=mesh(rotor,new T.BoxGeometry(.32,.04,6.2).translate(0,0,3.1),blade,0,0,0);o.rotation.y=i*PI/2}
  mesh(rotor,new T.CylinderGeometry(.22,.22,.18,10),dark,0,0,0)
  // A soft blur disc so the spinning rotor reads at speed.
  const disc=mesh(rotor,new T.CircleGeometry(6.2,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x111111,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}),0,.02,0)
  const tail=group(g,.18,3,7.6)
  for(let i=0;i<2;i++){const o=mesh(tail,new T.BoxGeometry(.03,1.5,.16),blade,0,0,0);o.rotation.x=i*PI/2}
  // Red and green running lights.
  for(const [x,c] of [[-1.2,0xff3030],[1.2,0x30ff60]]){
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
   s.position.set(x,1.9,-.4);s.scale.setScalar(.6);g.add(s)
  }
  g.traverse(o=>{if(o.isMesh&&o!==disc)o.castShadow=true})
  g.visible=false
  return {g,rotor,tail,disc,body}
 }
 function makeCrate(){
  const g=group(scene,0,-500,0)
  prop(g,'old_military_crate',0,0,0,0,1.35)
  const box=mesh(g,new T.BoxGeometry(.9,.1,.1),std(0xd9692b,{roughness:.6}),0,1.12,0)
  box.visible=true
  // An orange smoke marker that rises from the crate while it is up for grabs.
  const puffs=[]
  for(let i=0;i<10;i++){
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff8a3a,transparent:true,depthWrite:false,opacity:.0}))
   g.add(s);puffs.push({s,age:i/10})
  }
  g.visible=false
  return {g,puffs}
 }
 function dustRing(){
  for(let i=0;i<8;i++){
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xb9a27a,transparent:true,depthWrite:false,opacity:0}))
   scene.add(s);dust.push({s,a:i*TAU/8})
  }
 }

 // ---------- the HUD line
 function ui(){
  if(hud)return
  const css=document.createElement('style')
  css.textContent='#heliDrop{position:absolute;left:3vw;top:calc(4vh + 100px);font-size:13px;letter-spacing:.14em;text-transform:uppercase;border-left:2px solid #ff9a4a}'+
   '#heliDrop b{color:#ffb070;margin-right:8px}#heliDrop span{color:#f6f1dc}'
  document.head.appendChild(css)
  hud=document.createElement('div');hud.id='heliDrop';hud.className='tag';hud.hidden=true
  hud.innerHTML='<b>Supply drop</b><span></span>'
  $('hud').appendChild(hud)
 }
 const compass=(dx,dz)=>['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(dx,-dz)*4/PI)+8)%8]
 const clockText=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')

 // ---------- guards
 const eligible=()=>state==='play'&&!(typeof Campaign!=='undefined'&&Campaign.active)&&(basin||activePatrols)&&!basin?.guest
 const duo=()=>!!basin?.duo
 function grow(){
  if(pool.length>=GUARDS||!player?.ambushModel)return pool.length>=GUARDS
  const a=soldier(player.ambushModel);actors.pop()
  a.root.visible=a.shadow.visible=false;a.hp=0;a.campGuard=true
  dressPatrolProp(a)
  pool.push(a)
  return pool.length>=GUARDS
 }
 function guards(){
  let list
  if(duo())list=actors.slice(1).filter(a=>a.hp<=0&&a!==basinPeer&&!a.campGuard&&(!basin||basin.clock>=(a.readyAfter||0))).slice(0,GUARDS)
  else list=pool.filter(a=>a.hp<=0||!actors.includes(a))
  crew=[]
  list.forEach((a,k)=>{
   const ang=lz.face+PI/2+k*TAU/GUARDS+rand(-.2,.2),r=rand(5.5,8)
   const x=lz.x+r*sin(ang),z=lz.z+r*cos(ang)
   if(a.fall)keepFallen(a)
   if(!actors.includes(a))actors.push(a)
   a.woodlandPost=null;a.roving=false;a.target=null;a.dropIn=false;a.bounty=0;a.leader=false;a.camp=lz
   // They jump out by the doors and spread to their spots around the crate.
   const door=k%2?1:-1
   place(a,lz.x+door*1.9*cos(lz.face),lz.z-door*1.9*sin(lz.face))
   a.post=new V(x,0,z);a.holdPost=true;a.alerted=false
   a.root.rotation.y=ang
   a.root.visible=a.shadow.visible=false
   if(basin){a.generation=++basin.spawned;a.partnerHeld=false;a.readyAfter=duo()?0:Infinity}
   crew.push(a)
  })
 }
 function release(){
  for(const a of crew)if(a.camp===lz)a.camp=null
 }

 // ---------- the event
 function pick(){
  const p=player.root.position,list=findZones().filter(z=>{const d=hypot(z.x-p.x,z.z-p.z);return d>=60&&d<=200})
  if(!list.length)return null
  const z=list[Math.floor(rnd()*list.length)]
  return {x:z.x,z:z.z,y:ground(z.x,z.z),face:rand(0,TAU)}
 }
 function begin(){
  lz=pick()
  if(!lz){next=clock+30;return}
  if(!heli){heli=model();crate=makeCrate();dustRing()}
  ui()
  phase='inbound';t=0
  const from=lz.face+PI+rand(-.5,.5)
  lz.from=new V(lz.x+260*sin(from),lz.y+55,lz.z+260*cos(from))
  heli.g.visible=true
  const p=player.root.position
  toast('Supply helicopter inbound   /   '+Math.round(hypot(lz.x-p.x,lz.z-p.z))+' m '+compass(lz.x-p.x,lz.z-p.z)+'   ·   Guarded')
  tone(560,560,.06,.12);tone(560,560,.06,.12,.22)
 }
 // Where the helicopter is at time t of each phase.
 function fly(dt){
  const g=heli.g,above=new V(lz.x,lz.y+26,lz.z),pad=new V(lz.x,lz.y,lz.z)
  let spin=1
  if(phase==='inbound'){
   const k=smooth(min(1,t/20))
   g.position.lerpVectors(lz.from,above,k)
   const d=above.clone().sub(lz.from)
   g.rotation.set(-.18*(1-k)*sin(PI*k)-.08*(1-k),Math.atan2(-d.x,-d.z),0,'YXZ')
   if(t>=20){phase='descend';t=0}
  }else if(phase==='descend'){
   const k=smooth(min(1,t/9))
   g.position.lerpVectors(above,pad,k)
   g.rotation.x=.06*sin(t*1.3)*(1-k)
   if(t>=9){phase='landed';t=0;land()}
  }else if(phase==='landed'){
   g.position.copy(pad)
   if(t>=7){phase='leave';t=0;lz.away=new V(lz.x-300*sin(lz.face),lz.y+70,lz.z-300*cos(lz.face))}
  }else if(phase==='leave'){
   const up=smooth(min(1,t/6)),go=smooth(clamp((t-4)/18))
   g.position.set(lz.x,lz.y+up*24,lz.z).lerp(lz.away,go)
   g.rotation.set(-.22*go*(1-go)*4,g.rotation.y,0,'YXZ')
   if(t>=22){g.visible=false;g.position.y=-500;phase=crate.g.visible?'hold':'idle'}
  }
  heli.rotor.rotation.y+=dt*28*spin;heli.tail.rotation.x+=dt*60
  heli.disc.material.opacity=.14+.06*sin(elapsed*31)
  // Dust kicked up under the rotor near the ground.
  const low=heli.g.visible?clamp(1-(g.position.y-lz.y)/14):0
  for(const d of dust){
   d.a+=dt*.9
   const r=4+2.5*sin(elapsed*2+d.a*3)
   d.s.position.set(lz.x+r*cos(d.a),lz.y+.6,lz.z+r*sin(d.a));d.s.scale.setScalar(3.2+low*2)
   d.s.material.opacity=low*.32
  }
 }
 function land(){
  crate.g.visible=true
  const cx=lz.x+3.2*sin(lz.face+PI/2),cz=lz.z+3.2*cos(lz.face+PI/2)
  crate.g.position.set(cx,ground(cx,cz),cz);crate.g.rotation.y=lz.face
  lz.crate=new V(cx,ground(cx,cz)+.6,cz)
  lz.until=HOLD
  guards()
  noise(160,.2,.6);noise(600,.08,.3,.1)
 }
 function sound(){
  if(!audio)return
  if(!thump){thump=noise(70,0,1,0,0,true,1.4);whine=noise(2400,0,1,0,0,true,4)}
  if(!thump)return
  const on=heli&&heli.g.visible&&state==='play'
  const d=on?heli.g.position.distanceTo(camera.position):999
  const v=on?clamp(1-d/260)**1.6:0
  const beat=.5+.5*max(0,sin(elapsed*TAU*10.5))**3
  thump.gain.value=v*(.18+.5*beat)
  whine.gain.value=v*.05
 }
 function open(){
  if(!crate?.g.visible)return
  crate.g.visible=false;release()
  const cash=Math.round(rand(120,260)),got=[]
  Economy.earn(cash)
  const add=(k,n=1)=>{for(let i=0;i<n;i++)storeItem(k);got.push(kitNames[k]+(n>1?' ×'+n:''))}
  add('aid',2);add(rnd()<.5?'ration':'can');add('water')
  if(rnd()<.6)add('armor')
  if(rnd()<.4)add('watch')
  let part=''
  if(typeof Gunsmith!=='undefined'&&rnd()<.45){
   const opts=[]
   for(let g=0;g<4;g++)for(const [k,p] of Object.entries(Gunsmith.PARTS))if(p.guns.includes(g)&&!Gunsmith.inspect().own[g+':'+k])opts.push([g,k])
   if(opts.length){const [g,k]=opts[Math.floor(rnd()*opts.length)];Gunsmith.give(g,k);part=Gunsmith.PARTS[k].name+' for the '+Gunsmith.GUNS[g]}
  }
  toast('Supply crate   /   $'+cash+'   ·   '+got.join(', ')+(part?'   ·   '+part:''))
  tone(520,780,.08,.2);tone(780,1170,.06,.22,.12)
  noise(900,.12,.16);noise(2400,.05,.1,.06)
  phase=phase==='hold'?'idle':phase
  next=clock+rand(...GAP)
 }
 function lost(){
  crate.g.visible=false;release()
  toast('The supply drop is gone   /   The enemy carried it off')
  phase=phase==='hold'?'idle':phase
  next=clock+rand(...GAP)
  // Guards far from the player go with it.
  if(!duo())for(const a of crew)if(a.hp>0&&a.camp==null&&dist(a,player)>70){a.hp=0;a.root.visible=a.shadow.visible=false;a.post=null;a.holdPost=false}
 }

 function step(dt){
  if(!heli&&phase==='idle'&&!eligible())return
  sound()
  if(heli)fly(dt)
  if(crate?.g.visible)for(const p of crate.puffs){
   p.age=(p.age+dt*.16)%1
   p.s.position.set(.3*sin(p.age*9),1+p.age*7,.3*cos(p.age*7));p.s.scale.setScalar(.8+p.age*3.6)
   p.s.material.opacity=.38*(1-p.age)*min(1,p.age*6)
  }
  if(!eligible()||Skydive?.cinema||Skydive?.air){if(hud)hud.hidden=true;return}
  if(!duo()&&!grow())return
  clock+=dt;t+=dt
  if(phase==='idle'&&clock>=next)begin()
  if(crate?.g.visible){
   lz.until-=dt
   if(lz.until<=0)lost()
  }
  // HUD line while the drop is on its way or waiting.
  const up=phase!=='idle'&&lz&&(crate?.g.visible||phase==='inbound'||phase==='descend')
  if(hud){
   hud.hidden=!up
   if(up){
    const p=player.root.position,d=Math.round(hypot(lz.x-p.x,lz.z-p.z))
    const when=crate.g.visible?clockText(max(0,lz.until)):'landing'
    hud.querySelector('span').textContent=d+' m '+compass(lz.x-p.x,lz.z-p.z)+'   ·   '+when
   }
  }
 }
 function prompt(){
  focus=null
  if(state!=='play'||!crate?.g.visible||!lz?.crate||carrying||traversal||collapse)return
  const s=inReach(lz.crate,2.8)
  if(s===Infinity)return
  focus='crate'
  fieldFocus=nearItem=roomFocus=null
  $('pick').hidden=false;setText('interactKey',keyName('KeyE'));setText('pickName','Open supply crate')
 }
 function use(){
  if(focus!=='crate'||state!=='play')return false
  focus=null;open();return true
 }
 function reset(){
  phase='idle';clock=0;next=FIRST;t=0;focus=null
  if(heli){heli.g.visible=false;heli.g.position.y=-500}
  if(crate)crate.g.visible=false
  for(const d of dust)d.s.material.opacity=0
  if(hud)hud.hidden=true
  for(const a of pool){
   const i=actors.indexOf(a)
   if(i>=0){if(typeof releaseRagdoll==='function')releaseRagdoll(a);actors.splice(i,1)}
   a.hp=0;a.fall=null;a.root.visible=a.shadow.visible=false;a.camp=null;a.holdPost=false;a.post=null
  }
  crew=[];lz=null
 }
 const pins=()=>phase!=='idle'&&lz&&(crate?.g.visible||phase==='inbound'||phase==='descend')?[{x:lz.x,z:lz.z,glyph:'H',ink:'#ffa24a',name:'Supply drop'}]:[]
 return {step,reset,prompt,use,pins,
  get zones(){return findZones()},get phase(){return phase},get lz(){return lz},
  // For checks: start the next drop now.
  now(){next=clock},
  inspect(){return {phase,clock:+clock.toFixed(1),next:+next.toFixed(1),zones:findZones().length,pool:pool.length,
   lz:lz&&[lz.x,lz.z,+(lz.until??0).toFixed(1)],heli:heli&&heli.g.position.toArray().map(v=>+v.toFixed(1)),
   crate:!!crate?.g.visible,crew:crew.map(a=>[Math.ceil(a.hp),+a.root.position.x.toFixed(1),+a.root.position.z.toFixed(1)])}}}
})()
fieldMarks.push(Helidrop.pins)
