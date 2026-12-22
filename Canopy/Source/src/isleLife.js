// Life on the island in Free Roam and Survival: where a run starts, who holds
// each named place, where loose loot lies and what every stretch is called.
// The story and the arenas keep their own ground and never come through here.
const valley=()=>typeof Campaign!=='undefined'&&Campaign.active||typeof TheatreWorld!=='undefined'&&!!TheatreWorld.active||!!basin?.pvp
const IsleLife=(()=>{
 const NEAR=140,FAR=205,BACK=300,CLEAR=34
 // How many of the seventeen shared rivals a place may hold in Free Roam.
 const CREW={harbour:9,city:11,airfield:9,dam:6,quarry:7,station:8,fort:9,temple:7,stilts:5,farm:6,sawmill:6,resort:7,light:4,fuel:3}
 const PAY={harbour:140,city:180,airfield:150,dam:90,quarry:100,station:140,fort:170,temple:120,stilts:80,farm:80,sawmill:80,resort:110,light:60,fuel:50}
 const holds=Isle.places.map(p=>({p,id:p.id,name:p.name,x:ISLE.x+p.u,z:ISLE.z+p.v,w:p.pad[0]||22,d:p.pad[1]||22,crew:[],size:0,done:-1e9,seen:false}))
 let clock=0,wait=0,sign=null,signTime=0,signed='',dealt=null,homes=null
 const edge=(h,x,z)=>hypot(max(0,abs(x-h.x)-h.w),max(0,abs(z-h.z)-h.d))
 const spots=id=>IsleSites.posts.filter(q=>q.id===id||id==='dam'&&q.id==='lake')

 // ---------- where a run starts: on the road into each place, facing it
 function starts(){
  for(const e of entries){
   const t=[...islePlaces,...villages].find(t=>t.name===e[0]);if(!t)continue
   const h=holds.find(h=>h.name===t.name),w=h?.w??31,d=h?.d??31;let best=null
   for(const r of Isle.lanes)for(let i=2;i<r.line.length-2;i+=2){
    const [u,v,y]=r.line[i],x=ISLE.x+u,z=ISLE.z+v,out=hypot(max(0,abs(x-t.x)-w),max(0,abs(z-t.z)-d))
    if(y<.8||r.line[i][3])continue
    const s=abs(out-(h?16:-9))+(h&&out<5?40:0);if(!best||s<best.s)best={s,x,z}
   }
   if(!best||best.s>60){best=null;for(let k=0;k<64;k++){const a=k*TAU/16,q=max(w,d)+8+6*Math.floor(k/16),x=t.x+q*cos(a),z=t.z+q*sin(a);if(ground(x,z)>1&&!IsleView.busy(x,z,1)){best={x,z};break}}}
   if(!best)best={x:t.x,z:t.z}
   e[1]=best.x;e[2]=best.z;e[3]=Math.atan2(-(t.x-best.x),-(t.z-best.z));e[4]=.02
  }
 }

 // ---------- loose loot. The list itself never changes length, only where
 // each thing lies, so old saves and Duo keep the same numbering.
 function deal(){
  const story=valley()
  homes??=gear.map(o=>o.g.position.clone())
  if(dealt===story)return
  dealt=story;let n=0
  const list=IsleSites.spots.flatMap(q=>[q]).concat(IsleSites.spots.map((q,i)=>({...q,x:q.x+.46*cos(i*2.4),z:q.z+.46*sin(i*2.4),second:true})))
  // Spread the kinds about: step through the list with a stride that shares no factor with it.
  const stride_=(()=>{let k=37;while(list.length%k===0)k+=2;return k})()
  gear.forEach((o,i)=>{
   const h=homes[i];if(h.x<-600)return
   if(story){o.g.position.copy(h);return}
   const q=list[n++*stride_%list.length]
   let y=q.y;const top=stairY(q.x,q.z,q.y+.3);if(top!==undefined&&abs(top-q.y)<.7)y=top
   o.g.position.set(q.x,y+(h.y-stairY(h.x,h.z,h.y+.2)>.02&&h.y-stairY(h.x,h.z,h.y+.2)<.3?h.y-stairY(h.x,h.z,h.y+.2):.03),q.z)
  })
 }

 // ---------- garrisons
 function stand(a,q,home){
  if(a.fall)keepFallen(a)
  a.woodlandPost=null;a.roving=false;a.target=null;a.dropIn=false;a.bounty=0
  place(a,q.x,q.z)
  // The post may be on an upper floor or a roof; those men hold still.
  const p=a.root.position;p.y=q.up?q.y:stairY(q.x,q.z,q.y+.4)
  a.perch=!!q.up;a.post=new V(q.x,0,q.z);a.holdPost=true;a.alerted=false;a.home=home
  a.root.rotation.y=q.face??rand(0,TAU)
  a.root.visible=a.shadow.visible=false
  if(basin){a.generation=++basin.spawned;a.partnerHeld=false}
 }
 const free=a=>a!==basinPeer&&!a.campGuard&&!a.camp&&a.hp<=0&&(!a.fall||a.fall.time>3.9)&&!a.bounty&&(!basin||basin.clock>=(a.readyAfter||0))
 const people=()=>basin?.duo&&basinPeer.hp>0?[player,basinPeer]:[player]
 function shut(a){a.hp=0;a.home=null;a.post=null;a.perch=a.holdPost=a.dropIn=false;a.fall=null;a.root.visible=a.shadow.visible=false}
 function release(h){for(const a of h.crew)if(a.hp>0&&a.home===h.id&&!a.bounty)shut(a);h.crew=[];h.manned=false}
 const away=(x,z)=>min(...people().map(a=>hypot(a.root.position.x-x,a.root.position.z-z)))
 // Nobody appears in plain view: close by, a man needs a wall or a hill in front of him.
 function hidden(q){
  const at=new V(q.x,q.y+1.3,q.z)
  return people().every(a=>{if(!a.hp)return true;const from=eye(a),v=at.clone().sub(from),d=v.length();return obstacle(from,v.normalize(),d)<d-.4})
 }
 function mix_(list){for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
 function man(h){
  const limit=basin?min(5,h.quota):h.quota
  const pool=actors.slice(1).filter(free)
  if(pool.length<min(3,limit))return false
  // Lookouts first, then the men on the ground.
  const all=spots(h.id),up=mix_(all.filter(q=>q.up)).slice(0,Math.ceil(limit*.4)),low=mix_(all.filter(q=>!q.up)),rest=all.filter(q=>q.up&&!up.includes(q)),pick=[]
  for(const q of [...up,...low,...rest]){
   if(pick.length>=min(limit,pool.length))break
   const d=away(q.x,q.z);if(d<CLEAR||d<95&&!hidden(q))continue
   if(pick.some(o=>hypot(o.x-q.x,o.z-q.z)<3.5&&abs(o.y-q.y)<2))continue
   pick.push(q)
  }
  if(pick.length<2)return false
  h.crew=pick.map((q,i)=>{stand(pool[i],q,h.id);return pool[i]});h.size=pick.length;h.manned=true
  return true
 }
 const left=h=>h.crew.filter(a=>a.hp>0&&a.home===h.id).length

 function step(dt){
  if(sign&&signTime>0){signTime-=dt;if(signTime<=0)sign.style.opacity=0}
  if(state!=='play'||valley())return
  const p=player.root.position
  if(p.x>-600)return
  clock+=dt;wait-=dt
  welcome(p)
  if(wait>0)return
  wait=.55
  tend(p)
  if(basin?.guest||basin?.ended||!activePatrols||Skydive.cinema||Skydive.air)return
  // Walking off from the drop squad frees those men for the rest of the island.
  if(Dropzone.holding()){
   if(away(Dropzone.spot.x,Dropzone.spot.z)<FAR+20)return
   Dropzone.leave()
  }
  for(const a of actors.slice(1))if(a.hp>0&&a!==basinPeer&&!a.camp&&!a.home&&!a.campGuard&&!a.bounty&&!a.partnerHeld&&away(a.root.position.x,a.root.position.z)>FAR)shut(a)
  for(const h of holds){h.far=min(...people().map(a=>edge(h,a.root.position.x,a.root.position.z)));if(h.manned&&h.far>FAR-30)release(h)}
  // Nearest first: there are only seventeen men, and they belong where the player is heading.
  for(const h of holds.slice().sort((a,b)=>a.far-b.far)){
   const d=h.far
   if(h.manned){
    const n=left(h)
    if(!n){
     h.manned=false
     if(d<70&&h.crew.filter(a=>a.home===h.id||a.hp<=0).length){h.done=clock;const pay=PAY[h.id]||60;Economy.earn(pay);announce(h.name+' secured','$'+pay+'   ·   Keep what you find');h.crew=[]}
    }
    continue
   }
   if(d>NEAR||clock-h.done<BACK||basin&&typeof basinOpponents==='function'&&basinOpponents()>9)continue
   h.quota=CREW[h.id]||5
   const want=basin?min(5,h.quota):h.quota
   for(const o of holds.filter(o=>o.manned&&o.far>max(75,d+30)&&!o.crew.some(a=>a.hp>0&&(a.target||a.bounty||a.alerted))).sort((a,b)=>b.far-a.far)){
    if(actors.slice(1).filter(free).length>=want)break
    release(o)
   }
   man(h)
  }
 }

 // ---------- foxes keep to whichever part of the island people are in
 function tend(p){
  if(typeof foxes==='undefined')return
  for(const f of foxes){
   if(!f.alive||f.cargo?.owner||f.root.position.distanceTo(p)<95)continue
   for(let i=0;i<12;i++){
    const a=rand(0,TAU),r=rand(30,62),x=p.x+r*cos(a),z=p.z+r*sin(a)
    if(bank(x,z)<1.5||reserved(x,z,1)||Isle.trees(x,z)<.2)continue
    f.root.position.set(x,stairY(x,z)+.016,z);f.wait=0;f.speed=0;break
   }
  }
 }

 // ---------- names
 const REGIONS=[['Halcyon Mountain',-112,-128,112],['Redstone Hills',205,-190,92],['Anselm Cape',10,-268,92],['Ixora Forest',-262,-96,104],['Kestrel Valley',40,-30,74],['Ironwood',-150,26,78],
  ['Pelican Lagoon',206,190,70],['Broadleaf Fields',40,176,72],['Condor Plain',-168,214,82],['Coral Bay',-6,300,92],['Orchid Terraces',-300,118,72],['Calder Coast',282,20,86],['Black Creek',-66,150,52],['Viper Woods',110,-232,74],['Lantern Cape',330,-120,60]]
 function area(x,z){
  if(x>-600)return ''
  const u=x-ISLE.x,v=z-ISLE.z
  let best=null,b=14;for(const h of holds){const d=edge(h,x,z);if(d<b){b=d;best=h.name}}
  if(best)return best
  for(const c of Warcamps.sites||[])if(hypot(c.x-x,c.z-z)<24)return c.name
  if(Isle.height(x,z)<-.2)return hypot(u,v)>300?'Open water':'Kestrel River'
  let name='',s=1;for(const [n,a,c,r] of REGIONS){const d=hypot(u-a,v-c)/r;if(d<s){s=d;name=n}}
  return name||(hypot(u,v)>300?'Outer Shore':'Heartwood')
 }
 function banner(){
  if(sign)return
  const css=document.createElement('style')
  css.textContent='#isleSign{position:absolute;left:50%;top:19vh;transform:translateX(-50%);text-align:center;pointer-events:none;opacity:0;transition:opacity .55s;white-space:nowrap}'+
   '#isleSign b{display:block;font-size:38px;letter-spacing:.2em;margin-right:-.2em;text-transform:uppercase;color:#f8f4e2;text-shadow:0 2px 14px #000d}'+
   '#isleSign i{display:block;width:64px;height:2px;margin:9px auto 8px;background:var(--hot,#ff8a4a)}'+
   '#isleSign span{font-size:14px;letter-spacing:.14em;color:#ffe0bd;text-shadow:0 1px 7px #000d}'
  document.head.appendChild(css)
  sign=document.createElement('div');sign.id='isleSign';sign.innerHTML='<b></b><i></i><span></span>';$('hud').appendChild(sign)
 }
 function announce(a,b,time=3.6){banner();sign.querySelector('b').textContent=a;sign.querySelector('span').textContent=b;sign.style.opacity=1;signTime=time}
 function welcome(p){
  if(Skydive.cinema||Skydive.air)return
  let here=null;for(const h of holds)if(edge(h,p.x,p.z)<4)here=h
  const town=here?null:villages.find(t=>inVillage(p.x,p.z)&&hypot(t.x-p.x,t.z-p.z)<44),t=here||town
  if(!t){if(signed&&!holds.some(h=>h.name===signed&&edge(h,p.x,p.z)<30))signed='';return}
  if(signed===t.name)return
  signed=t.name;if(here?.seen&&clock-here.seen<150)return
  if(here)here.seen=clock||1
  announce(t.name,here?here.p.text||'':'Safe ground   ·   traders and work')
 }

 // ---------- runs
 function reset(){
  clock=wait=0;signed='';signTime=0;if(sign)sign.style.opacity=0
  for(const h of holds){h.crew=[];h.manned=false;h.done=-1e9;h.seen=false}
  for(const a of actors){a.home=null;a.perch=false}
  deal()
 }
 // Open water ends a good swim past the last beach.
 let warned=-99
 function offshore(x,z){
  const u=x-ISLE.x,r=hypot(u,z),R=505
  if(r<=R)return [x,z]
  if(elapsed-warned>7){warned=elapsed;toast('Open sea   /   The current pushes you back')}
  return [ISLE.x+u*R/r,z*R/r]
 }
 // After a save is loaded: who holds which place, and which were cleared a short while ago.
 const secured=()=>holds.filter(h=>clock-h.done<BACK).map(h=>[h.id,Math.round(clock-h.done)])
 function adopt(list){
  for(const h of holds){
   h.crew=actors.slice(1).filter(a=>a.hp>0&&a.home===h.id);h.manned=!!h.crew.length;h.size=h.crew.length
   const s=Array.isArray(list)&&list.find(s=>s?.[0]===h.id);h.done=s&&Number.isFinite(s[1])?clock-max(0,s[1]):-1e9
  }
 }
 // The seventeen who meet a parachute landing: the men of the nearest places.
 function squad(land,count,gap){
  const list=IsleSites.posts.map(q=>({...q,d:hypot(q.x-land.x,q.z-land.z)})).filter(q=>q.d>=gap&&q.d<150).sort((a,b)=>a.d-b.d),out=[]
  for(const q of list){if(out.length>=count)break;if(out.every(o=>hypot(o.x-q.x,o.z-q.z)>4||abs(o.y-q.y)>2))out.push(q)}
  return out
 }
 return {starts,deal,reset,step,area,announce,stand,squad,secured,adopt,offshore,holds,left,edge,
  inspect(){return {clock:+clock.toFixed(1),holds:holds.filter(h=>h.manned).map(h=>[h.name,left(h),h.size]),alive:actors.slice(1).filter(a=>a.hp>0).length}}}
})()
