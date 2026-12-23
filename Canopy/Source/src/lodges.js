// What happens in the scattered lodges (lodgePlan.js places them, lodgeKit.js
// builds them): hidden hatches, what the crates hold this time, squatters,
// cellar guards, and the few people who live out there and will talk. Contents
// and squatters are dealt again every run. Free Roam and Survival only.
const Lodges=(()=>{
 const sites=lodgeSites,HERMITS=[24,28,34,41],REACH=2.5
 const crates=new Map(),folk=[],pool=[],marked=new Set()
 let ready=false,focus=null,reachScore=Infinity,deal=null,live=false,clock=0,dark=1,think=0
 const pick=l=>l[Math.floor(Math.random()*l.length)],odd=(a,b)=>Math.round(a+(b-a)*Math.random()),chance=p=>Math.random()<p
 const story=()=>Arsenal.story()||TheatreWorld.active
 const at=(c,u,y,w)=>{const p=lodgeWorld(c,u,w);return new V(p.x,c.fl+y,p.z)}

 // ---------- what is in the crates
 // Guns are rolled by rarity, legendary and mythic included (Crates.rollGun).
 const gun=(where='lodge')=>Crates.rollGun(where)
 const LOOT={
  supplies:()=>({title:'Supplies',cash:odd(5,30),items:[[pick(['can','ration','fruit']),odd(1,2)],[pick(['water','aid']),1],...(chance(.4)?[[pick(['coffee','herb','chart','lamp']),1]]:[])]}),
  cash:()=>({title:'Somebody’s savings',cash:odd(70,170),items:chance(.5)?[[pick(['lighter','watch']),1]]:[]}),
  medic:()=>({title:'Medicine box',cash:0,items:[['aid',2],['trauma',1],...(chance(.5)?[['adrenaline',1]]:[])]}),
  gun:()=>{const g=gun();return g===undefined?LOOT.rare():{title:'Gun crate',cash:odd(20,60),gun:g,items:[]}},
  part:()=>{const p=Crates.sparePart();return p?{title:'Gunsmith’s box',cash:odd(20,60),part:p,items:[['armor',1]]}:LOOT.cash()},
  rare:()=>({title:'Rare find',rare:true,cash:odd(30,90),items:[[pick(['idol','pearls','goldbar','ruby','mask']),1]]}),
  smuggler:()=>({title:'Smugglers’ haul',rare:true,cash:odd(150,300),items:[['goldbar',1],['pearls',1],['lighter',2]]}),
  armory:()=>{const g=gun('arms');return {title:'Hidden armory',rare:true,cash:odd(60,140),gun:g,part:g===undefined?Crates.sparePart():undefined,items:[['armor',1],['trauma',1]]}},
  radio:()=>({title:'Army strongbox',rare:true,cash:odd(120,240),part:Crates.sparePart(),items:[['armor',1],['watch',2],['chart',1]]}),
  shrine:()=>({title:'Temple offering',rare:true,cash:0,items:[['mask',1],['idol',1]]}),
  still:()=>({title:'Brewer’s strongbox',rare:true,cash:odd(220,380),items:[['watch',1],['lighter',1]]}),
  mine:()=>({title:'Miner’s strongbox',rare:true,cash:odd(20,60),items:[['ruby',2]]})
 }
 const LOCKED=new Set(['gun','rare'])
 const shuffle=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l}
 function dealOut(){
  // One crate in five lodges is missing: somebody got there first.
  const kinds=[...Array(9).fill('none'),...Array(14).fill('supplies'),...Array(8).fill('cash'),...Array(4).fill('medic'),...Array(3).fill('gun'),...Array(3).fill('part'),...Array(3).fill('rare')]
  shuffle(kinds)
  const can=shuffle(sites.filter(c=>!HERMITS.includes(c.n)).map(c=>c.n)),crew={}
  for(const n of can.slice(0,15)){const c=sites[n];crew[n]=c.form==='shack'?1:c.w>6?odd(2,3):odd(1,2)}
  deal={kinds,crew,dead:{},under:Object.fromEntries(lodgeCellars.map(c=>[c.n,['radio','armory'].includes(c.cellar.kind)||chance(.4)?(c.cellar.vault?2:1):0])),gone:{}}
 }
 function stockAll(){
  for(const [id,q] of crates){
   const kind=q.deep?null:deal.kinds[q.c.n],lock=q.deep?q.deep>1:LOCKED.has(kind)
   const loot=q.deep===1?LOOT[pick(['supplies','medic','cash'])]:q.deep===2?LOOT[q.c.cellar.kind]:q.deep===3?LOOT.rare:LOOT[kind]||LOOT.supplies
   // A cache-style crate is likelier to hide a gun than a plain box.
   q.crate.loot=q.crate.kind==='cache'?()=>{const l=loot();if(l.gun===undefined)l.gun=Crates.rollGun('cache',.3);return l}:loot
   q.crate.home={locked:lock};Crates.stock(q.crate,lock);hideCrate(q.crate,kind==='none')
  }
 }
 function hideCrate(k,on){k.gone=on;k.g.visible=!on;if(k.wall){k.wall.hi??=k.wall.high;k.wall.high=on?-1e4:k.wall.hi}}

 function prepare(){
  const m=LodgeKit.material
  for(const c of sites){
   const put=(id,kind,l,deep,locked)=>{const y=l.y+.005;crates.set(id,{c,deep,crate:Crates.add(id,kind,l.x,y,l.z,l.a,{locked,loot:LOOT.supplies})})}
   put('L'+c.n,c.n%3===1?'cache':'loot',c.loot,0,false)
   if(c.cellar){const l=c.cellar.loot;put('L'+c.n+'a','loot',l[0],1,false);put('L'+c.n+'b','arms',l[1],2,true);if(l[2])put('L'+c.n+'c','loot',l[2],3,true)}
  }
  for(const c of lodgeCellars)setHatch(c,0,0)
  for(const [i,n] of HERMITS.entries()){
   const c=sites[n],p=c.posts[c.form==='round'?1:0],h=PEOPLE[i],style=residentWardrobe[h.look].slice();style.who=h.who;style[2]=h.shirt;style[3]=h.trousers
   const r=makeResident({name:c.name},h.look,[[p.x,p.z],[p.x,p.z]],style,hermits)
   Object.assign(r,{hermit:true,slot:villagers.length+i,name:h.who,face0:p.a})
   folk.push({r,c,i,p,said:0,...h});settle(folk[i])
  }
  dealOut();stockAll();ready=true
 }

 // ---------- hatches. `move` slides the cover off, `lift` raises the leaves.
 function setHatch(c,move,lift){
  const q=c.cellar;q.move=move;q.lift=lift
  const k=smooth(move),l=smooth(lift)
  if(q.roll){q.cov.visible=move<1;q.roll.visible=move>0;q.cov.scale.x=max(.001,1-k);q.cov.position.x=q.x1*k;q.roll.position.x=mix(q.x0-.2,q.x1+.3,k);q.roll.rotation.z=-k*9}
  else q.cov.position.x=q.slide*k
  q.back.rotation.x=-1.72*l+.06*sin(l*PI*3)*(1-l);q.front.rotation.x=1.5*l
  q.open=lift>.55
  const on=(o,v)=>{o.low=v?o.lo:-1e4;o.high=v?o.hi:-1e4}
  if(q.wallShut)on(q.wallShut,move<.5)
  q.wallOpen.forEach((o,i)=>on(o,i===2?move>=.5:q.open))
 }
 const COVER={rug:['Pull back the rug','There is a trapdoor under the rug'],bed:['Drag the bed aside','Scrape marks  /  There is a trapdoor under the bed'],crates:['Shift the crates','The crates weigh nothing  /  There is a trapdoor under them']}
 const going=new Set()
 function work(c,what){
  const q=c.cellar
  if(what==='cover'){if(q.move>0)return;q.move=.001;going.add(c);noise(q.cover==='rug'?900:260,.5,.2);if(q.cover!=='rug')for(let i=0;i<6;i++)tone(120+i*9,80+i*6,.05,.16,i*.13,0,'sawtooth')}
  else{if(q.move<1&&what!=='force')return;if(q.lift>0)return;q.move=1;q.lift=.001;going.add(c);for(let i=0;i<7;i++)tone(190+i*21,140+i*27,.05,.1,i*.08,0,'sawtooth')}
 }
 function swing(dt){
  for(const c of going){
   const q=c.cellar;let move=q.move,lift=q.lift
   if(move>0&&move<1){move=min(1,move+dt/1.05);if(move===1&&hypot(player.root.position.x-c.x,player.root.position.z-c.z)<7)toast(COVER[q.cover][1])}
   else if(lift>0&&lift<1){lift=min(1,lift+dt/1.15);if(lift===1){noise(240,.5,.22);tone(90,44,.3,.2);shake=.012;renderer.shadowMap.needsUpdate=true}}
   else{going.delete(c);continue}
   setHatch(c,move,lift)
  }
 }

 // ---------- people who live out here
 const PEOPLE=[
  {who:'Old Heita',look:9,shirt:0x6d5a3a,trousers:0x3b3a33,lines:['You walk loud. Sit, sit. Nobody visits since the scarves came.','Forty years I have mended roofs here. Half of them hide something.'],gift:'fruit'},
  {who:'Hachiro',look:7,shirt:0x7a4a2c,trousers:0x2f3d3a,lines:['Easy with the rifle. I only keep bees.','I hear men digging at night. Digging down, not graves.'],gift:'ration'},
  {who:'Umio',look:4,shirt:0x34506b,trousers:0x463a2c,lines:['Lost my boat in the last flood. The shack floats better.','Never trust a lodge with a straight rug.'],gift:'water'},
  {who:'Sayo',look:2,shirt:0x5b6f58,trousers:0x3a2f3d,lines:['If you are hurt, there are bandages. If you are lost, so am I.','The old shrine was not built for any kami I know. Mind the steps.'],gift:'aid'}]
 const IDLE=['Watch the tree line.','Some houses out there are empty. Some only look it.','Come back when it rains. I will have stories.']
 function talk(h){
  const p=h.r.root.position
  h.r.greeting=2.4
  let line
  if(h.said===0){line=h.lines[0]}
  else if(h.said===1){line='Take this, you look thin.';storeItem(h.gift);tone(620,840,.06,.08)}
  else if(h.said===2){
   const c=lodgeCellars.filter(c=>!marked.has(c.n)).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))[0]
   if(c){marked.add(c.n);line='There is a cellar under '+c.name+'. '+{rug:'Look under the rug.',bed:'Move the bed.',crates:'Shift the stack of crates.'}[c.cellar.cover]+' I put it on your map.'}else line=h.lines[1]
  }else line=h.said===3?h.lines[1]:IDLE[(h.said+h.i)%IDLE.length]
  h.said++;toast(h.who+'  /  '+line);toastTime=5.2
 }
 // Stand a hermit back in their own room, alive and well.
 function settle(h){
  const r=h.r
  Object.assign(r,{hp:100,mode:'daily',route:[],panic:0,peek:0,stuck:0,fallen:0,remote:null,injured:0,pace:0,gait:0,pause:9,time:h.i*3.1,cool:0,greeting:0,wave:0,watch:0,scared:0})
  if(r.downed||r.fall)residentRevive(r)
  r.figure.rotation.set(0,PI,0);r.figure.position.set(0,0,0)
  r.root.position.set(h.p.x,h.c.fl,h.p.z);r.root.rotation.set(0,h.p.a,0)
  fieldRig.attach(r,'villager');resetResidentPlayer(r);r.root.visible=false;poseResident(r,0)
 }
 function stepFolk(dt){
  for(const h of folk){
   const r=h.r,p=r.root.position,q=player.root.position,d=hypot(q.x-p.x,q.z-p.z)
   r.root.visible=live&&!h.gone&&d<48
   if(!live||!r.root.visible&&r.hp)continue
   if(stepResidentBody(r,dt)){if(h.gone)r.root.visible=!!r.fall;continue}
   fieldRig.step(r,dt);r.time+=dt;r.greeting=max(0,r.greeting-dt);r.injured=max(0,r.injured-dt)
   const afraid=r.scared>elapsed,toward=faceAlong(q.x-p.x,q.z-p.z)
   r.mode=afraid?'shelter':'daily'
   fieldRig.turn(r,d<7?toward:h.p.a,dt,4.2,4)
   r.pace=0;r.wave=mix(r.wave,afraid?0:smooth(r.greeting/.5),1-Math.exp(-dt*6.8));r.watch=mix(r.watch,d<5?1:0,1-Math.exp(-dt*4.5))
   const g=toward-r.root.rotation.y
   poseResident(r,r.watch*clamp(Math.atan2(sin(g),cos(g)),-.9,.9),dt)
  }
 }
 // One of them died. They stay dead for the rest of the run.
 function lost(r,tell=true){const h=folk.find(h=>h.r===r);if(h){h.gone=true;if(tell&&basin?.duo)sendBasin({t:'lodge',n:h.c.n,op:'lost'})}}
 function drop(a){const i=actors.indexOf(a);if(i>=0){if(typeof releaseRagdoll==='function')releaseRagdoll(a);actors.splice(i,1)}a.hp=0;a.fall=null;a.root.visible=a.shadow.visible=false;a.camp=null;a.holdPost=false;a.post=null}

 // ---------- squatters and cellar guards
 const duo=()=>!!basin?.duo
 const active=()=>state==='play'&&!story()&&!Campaign.active&&(basin||activePatrols)&&!basin?.guest&&!Skydive.cinema&&!Skydive.air
 function recruit(){
  if(duo())return actors.slice(1).find(a=>a.hp<=0&&!a.fall&&a!==basinPeer&&!a.campGuard&&basin.clock>=(a.readyAfter||0))
  const a=pool.find(a=>a.hp<=0&&!a.fall&&!a.camp);if(a)return a
  if(pool.length>=9||!player.ambushModel)return
  const b=soldier(player.ambushModel);actors.pop();b.root.visible=b.shadow.visible=false;b.hp=0;b.campGuard=true;dressPatrolProp(b);pool.push(b);return b
 }
 function post(c,s,key,deep){
  const a=recruit();if(!a)return false
  if(!actors.includes(a))actors.push(a)
  a.woodlandPost=null;a.roving=false;a.target=null;a.dropIn=false;a.bounty=0
  place(a,s.x,s.z);a.root.position.y=deep?c.fl-c.cellar.D:c.fl
  a.post=new V(s.x,0,s.z);a.holdPost=true;a.alerted=false;a.camp=c;a.lodgeKey=key;a.root.rotation.y=s.a;a.root.visible=a.shadow.visible=false
  if(basin){a.generation=++basin.spawned;a.partnerHeld=false;a.readyAfter=duo()?0:Infinity}
  Warcamps.outfit(a,c.n%3);if(deep)a.hp=130
  ;(c.crew??=[]).push(a);return true
 }
 function people(){
  for(const c of sites){
   const d=hypot(player.root.position.x-c.x,player.root.position.z-c.z),e=duo()&&basinPeer.hp>0?hypot(basinPeer.root.position.x-c.x,basinPeer.root.position.z-c.z):1e9,n=min(d,e)
   const crew=c.crew||[]
   if(crew.length){
    for(let i=crew.length-1;i>=0;i--){
     const a=crew[i]
     if(a.camp!==c){crew.splice(i,1);continue}
     if(a.hp<=0){(deal.dead[c.n]??=[]).push(a.lodgeKey);a.camp=null;a.holdPost=false;crew.splice(i,1)
      if(!crew.length&&n<45)toast(c.name+' cleared')}
     else if(n>110&&!a.target){if(duo()){a.hp=0;a.root.visible=a.shadow.visible=false;a.camp=null}else drop(a);crew.splice(i,1)}
    }
   }
   if(n>78||n<37)continue
   const gone=deal.dead[c.n]||[],have=new Set(crew.map(a=>a.lodgeKey))
   const want=[];for(let i=0;i<(deal.crew[c.n]||0);i++)want.push(['u'+i,i===1?c.outposts[c.n%3]:c.posts[i%c.posts.length],false])
   if(c.cellar)for(let i=0;i<(deal.under[c.n]||0);i++)want.push(['d'+i,c.cellar.posts[i],true])
   for(const [key,s,deep] of want)if(s&&!have.has(key)&&!gone.includes(key)&&!post(c,s,key,deep))return
  }
 }
 function heard(p){
  if(!live||LodgeLand.view)return // the earth swallows a shot fired in a cellar
  for(const c of sites)for(const a of c.crew||[]){
   if(a.hp<=0||a.target||a.lodgeKey?.[0]==='d')continue
   const q=a.root.position;if(hypot(q.x-p.x,q.z-p.z)>45)continue
   a.alerted=true;a.heardAt=elapsed;a.heardPoint??=new V();a.heardPoint.copy(p)
  }
 }
 {const base=Dropzone.heard;Dropzone.heard=p=>{base(p);heard(p)}}

 // ---------- prompts
 function prompt(){
  focus=null;reachScore=Infinity
  if(!ready||state!=='play'||story()||carrying||traversal||collapse||restingAt||rolling||meleeFX||takedown||Crates.busy||Skydive.cinema||Skydive.air)return
  let best=Infinity,label=''
  if(fieldFocus)best=min(best,inReach(fieldFocus.position,2.95))
  if(nearItem)best=min(best,inReach(nearItem.g.position,2.6))
  if(roomFocus)best=min(best,inReach(roomFocus.point,2.5))
  for(const c of lodgeCellars){
   const q=c.cellar;if(abs(c.x-camera.position.x)>9||abs(c.z-camera.position.z)>9||LodgeLand.view||q.lift>0||q.move>0&&q.move<1)continue
   const d=q.spot.distanceTo(camera.position);if(d>REACH+.3)continue
   const s=d*(1.5-q.spot.clone().sub(camera.position).normalize().dot(forward()))
   if(s<best){best=s;focus={c,what:q.move?'lift':'cover'};label=q.move?'Open the trapdoor':COVER[q.cover][0]}
  }
  for(const h of folk){if(h.gone||!h.r.hp||!h.r.root.visible||h.r.scared>elapsed)continue;const p=h.r.root.position.clone();p.y+=1.35;const s=inReach(p,2.7);if(s<best){best=s;focus={h};label='Talk to '+h.who}}
  if(!focus)return
  reachScore=best
  fieldFocus=nearItem=roomFocus=null
  $('pick').hidden=false;setText('interactKey',keyName('KeyE'));setText('pickName',label)
 }
 function use(){
  const f=focus;if(!f||state!=='play')return false
  focus=null
  if(f.h){talk(f.h);return true}
  work(f.c,f.what);if(basin?.duo)sendBasin({t:'lodge',n:f.c.n,op:f.what});return true
 }
 function message(m){
  if(m?.t!=='lodge')return false
  const c=Number.isInteger(m.n)&&sites[m.n]
  if(c&&m.op==='lost'){const h=folk.find(h=>h.c===c);if(h&&h.r.hp){h.r.hp=0;residentDown(h.r,basinPeer);lost(h.r,false)}return true}
  if(c?.cellar&&['cover','lift'].includes(m.op))work(c,m.op==='lift'?'force':'cover')
  return true
 }

 // ---------- daylight does not reach a cellar
 // Underground, the lantern light that normally follows the nearest lamp hangs
 // in the middle of the room instead. No extra light, so nothing costs more.
 const lamp=new V(),lantern={distance:lanternLight.distance,decay:lanternLight.decay}
 const dim=[]
 function light(){
  if(!dim.length)for(const [o,k,low] of [[scene,'environmentIntensity',.2],[overlay,'environmentIntensity',.4],[hemi,'intensity',.17],[sun,'intensity',.04],[canopyCloseLight,'intensity',.04]])dim.push({o,k,low,base:o[k],last:NaN})
  const c=LodgeLand.view,goal=c?0:1
  if(c){const q=c.cellar,[u]=lodgeLocal(c,player.root.position.x,player.root.position.z),p=q.vault&&u>4.4?at(c,7.3,-1.15,.4):at(c,.7,-.95,(q.z1+q.zf)/2);if(p.distanceToSquared(lamp)>30)lamp.copy(p);else lamp.lerp(p,.08);lanternLight.position.copy(lamp)}
  lanternLight.distance=c?15:lantern.distance;lanternLight.decay=c?1.35:lantern.decay
  if(c)lanternLight.intensity=(1-dark)*(15+.5*sin(7.1*now)+.35*sin(19*now))
  dark=mix(dark,goal,1-Math.exp(-.06*(goal?4:3)));if(abs(dark-goal)<.004)dark=goal
  for(const d of dim){if(d.o[d.k]!==d.last)d.base=d.o[d.k];d.last=d.o[d.k]=d.base*mix(d.low,1,dark)}
 }

 // ---------- each frame
 function step(dt){
  if(!ready)return
  const on=!story()&&!Campaign.active
  // Crates out of sight leave the scene, so the renderer has nothing to walk.
  for(const {crate:k} of crates.values()){if(k.gone)k.g.visible=false;if(k.g.visible!==!!k.g.parent)k.g.visible?scene.add(k.g):scene.remove(k.g)}
  for(const c of lodgeCellars)c.cellar.g.visible=abs(c.x-camera.position.x)<40&&abs(c.z-camera.position.z)<40
  swing(dt);clock+=dt;live=on&&state==='play'&&!Skydive.cinema
  stepFolk(dt)
  if(!active())return
  think-=dt;if(think<=0){think=.3;people()}
 }
 function reset(){
  if(!ready)return
  for(const c of sites)c.crew=[]
  for(const a of pool)drop(a)
  for(const h of folk){h.said=0;h.gone=false;settle(h)}
  for(const c of lodgeCellars)setHatch(c,0,0)
  going.clear();marked.clear();LodgeLand.look(null);dealOut();stockAll()
 }
 const save=()=>({deal:{...deal,dead:deal.dead},hatch:lodgeCellars.filter(c=>c.cellar.move>0).map(c=>[c.n,c.cellar.lift>0?2:1]),marked:[...marked],said:folk.map(h=>[h.said,h.gone?1:0]),
  crates:[...crates].filter(([,q])=>q.crate.state!=='shut'||q.crate.locked!==q.crate.home?.locked).map(([id,q])=>[id,q.crate.got?.taken||q.crate.state==='empty'?2:q.crate.state==='locked'?0:1])})
 function load(d){
  if(!ready||!Array.isArray(d?.deal?.kinds)||d.deal.kinds.length!==sites.length)return
  deal={kinds:d.deal.kinds.map(String),crew:{...d.deal.crew},dead:{...d.deal.dead},under:{...d.deal.under},gone:{}}
  stockAll()
  for(const [id,s] of d.crates||[]){const q=crates.get(id)?.crate;if(!q||!s)continue;Crates.stock(q,false);if(s===2)Crates.drained(q)}
  for(const [n,s] of d.hatch||[])if(sites[n]?.cellar)setHatch(sites[n],1,s>1?1:0)
  for(const n of d.marked||[])if(sites[n]?.cellar)marked.add(n)
  for(const [i,[s,g]] of (d.said||[]).entries())if(folk[i]){folk[i].said=s;folk[i].gone=!!g;if(g){folk[i].r.hp=0;folk[i].r.downed=true}}
 }
 {const s=saveWorldExtras,l=restoreWorldExtras
  saveWorldExtras=function(){const d=s();if(d&&ready)d.lodges=save();return d}
  restoreWorldExtras=function(d){l(d);if(d?.lodges)load(d.lodges)}}
 fieldMarks.push(()=>live?[...marked].map(n=>({x:sites[n].x,z:sites[n].z,glyph:'?',ink:sites[n].cellar.lift>0?'#9aa39a':'#ffcf6f',name:'Cellar under '+sites[n].name})):[])
 return {prepare,step,reset,prompt,use,message,light,lost,work,setHatch,LOOT,
  get score(){return reachScore},get deal(){return deal},get folk(){return folk},get crates(){return crates},get pool(){return pool}}
})()
