// Money and trade: loot from fallen rivals, a carried cash balance, a trader in
// each village, a bounty board, a stash house that outlives a death, and a day
// and night clock that closes the shops. Carried cash belongs to the run and is
// saved with it. The stash and the houses you own are kept in this profile.
const Economy=(()=>{
 const STORE='canopy.stash.v1'
 // ---------- new pack items: valuables only traders want
 Object.assign(kitNames,{tags:'Dog tags',lighter:'Brass lighter',watch:'Field watch',goldbar:'Gold bar',idol:'Jade idol',pearls:'Pearl necklace',ruby:'Raw ruby',mask:'Golden mask',
  shard:'Eclipse shard',blackcoin:'Black sun coin',corona:'Corona ring',umbra:'Umbra heart',crown:'Eclipse crown'})
 Object.assign(kitInfo,{
  tags:['Taken from a fallen rival. Traders and bounty boards pay for them.'],
  lighter:['A heavy brass lighter. Sells well in Mango Crossing.'],
  watch:['A working field watch. Worth good money to a trader.'],
  goldbar:['Stamped and very heavy. Only ever found hidden. Traders pay a fortune for it.'],
  idol:['An old jade idol with gold eyes. Somebody buried it for a reason. Worth a great deal.'],
  pearls:['A string of river pearls. Rare, and worth good money.'],
  ruby:['Dug out of the rock by hand and never cut. Found in the cellars under the old lodges.'],
  mask:['A thin gold mask from a buried shrine. The eyes follow you. Few things out here are worth as much.'],
  shard:['A splinter of something that gives back no light. Left by everyone Eclipse kills. Traders pay well.'],
  blackcoin:['A black coin with a burning edge. Nobody knows who struck it. Only found on Eclipse kills.'],
  corona:['A ring of white fire around nothing at all. Cold to the touch. Only found on Eclipse kills.'],
  umbra:['It beats, slowly. Very rare, and worth a small fortune. Only found on Eclipse kills.'],
  crown:['The sun, blotted out and worn as a crown. The most valuable thing in the jungle. Only found on Eclipse kills.']})
 const sun=(x,y,r,w=4)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(r+w)+'" fill="#ff8a2a"/><circle cx="'+x+'" cy="'+y+'" r="'+(r+w*.45)+'" fill="#ffe9b8"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#07060a"/>'
 Object.assign(packIcons,{
  shard:'<path d="M38 4L58 30L46 76L24 52Z" fill="#0b0910" stroke="#ff9a3c" stroke-width="3"/><path d="M38 4L40 44L46 76M40 44L24 52M40 44L58 30" stroke="#ffdb9a" stroke-width="2" fill="none"/>',
  blackcoin:sun(40,40,27,5)+'<path d="M40 20V28M40 52V60M20 40H28M52 40H60M26 26L31 31M49 49L54 54M54 26L49 31M31 49L26 54" stroke="#ffb259" stroke-width="3"/><circle cx="40" cy="40" r="8" fill="none" stroke="#ffb259" stroke-width="3"/>',
  corona:'<circle cx="40" cy="40" r="25" fill="none" stroke="#ff8a2a" stroke-width="13"/><circle cx="40" cy="40" r="25" fill="none" stroke="#fff3d6" stroke-width="5"/><circle cx="59" cy="23" r="7" fill="#fff"/>',
  umbra:'<path d="M40 73C4 46 8 14 27 14Q37 14 40 25Q43 14 53 14C72 14 76 46 40 73Z" fill="#0a070f" stroke="#ff8a2a" stroke-width="4"/><path d="M40 25L34 39L45 46L37 60M34 39L22 35M45 46L58 38" stroke="#ffd48a" stroke-width="3" fill="none"/>',
  crown:'<path d="M10 66L6 26L24 42L40 12L56 42L74 26L70 66Z" fill="#0c0a12" stroke="#ff9a3c" stroke-width="4"/><path d="M13 58H67" stroke="#ffdb9a" stroke-width="3"/>'+sun(40,45,8,4)})
 Object.assign(packIcons,{
  tags:'<path d="M22 8Q40 30 58 8" stroke="#9aa39a" stroke-width="3" fill="none"/><rect x="18" y="24" width="26" height="42" rx="9" fill="#b9bdb1" transform="rotate(-12 31 45)"/><rect x="36" y="22" width="26" height="42" rx="9" fill="#d8dace" transform="rotate(10 49 43)"/><path d="M43 34H56M43 41H58M43 48H53" stroke="#6b716a" stroke-width="3" transform="rotate(10 49 43)"/>',
  lighter:'<rect x="24" y="26" width="32" height="44" rx="5" fill="#c49a45"/><rect x="24" y="14" width="22" height="14" rx="3" fill="#a77f34"/><path d="M50 20Q58 8 52 2Q64 12 56 22Z" fill="#ff8a3d"/><path d="M28 34H52M28 60H52" stroke="#8a6726" stroke-width="3"/>',
  watch:'<rect x="30" y="4" width="20" height="72" rx="4" fill="#5b5040"/><circle cx="40" cy="40" r="20" fill="#cdbf98" stroke="#7d6a45" stroke-width="5"/><path d="M40 40V27M40 40L49 45" stroke="#2c2a24" stroke-width="3"/>'})
 Object.assign(packIcons,{
  goldbar:'<path d="M16 52L26 30H58L68 52Z" fill="#f3bd45"/><path d="M26 30H58L54 22H30Z" fill="#ffdf8a"/><path d="M30 46H54" stroke="#a87718" stroke-width="3"/>',
  idol:'<path d="M24 70H56V62H24Z" fill="#2c7d58"/><path d="M28 62Q22 40 40 38Q58 40 52 62Z" fill="#3fae7c"/><circle cx="40" cy="26" r="13" fill="#52c592"/><circle cx="35" cy="25" r="3" fill="#ffd35e"/><circle cx="45" cy="25" r="3" fill="#ffd35e"/><path d="M30 14H50L46 8H34Z" fill="#ffd35e"/>',
  pearls:'<circle cx="40" cy="36" r="23" fill="none" stroke="#f4ede1" stroke-width="8" stroke-dasharray="1 9.5" stroke-linecap="round"/><circle cx="40" cy="63" r="7" fill="#ffd35e"/>',
  ruby:'<path d="M22 24H58L70 40L40 70L10 40Z" fill="#c21a3a"/><path d="M22 24L30 40H50L58 24ZM30 40L40 70L50 40Z" fill="#ee5570"/><path d="M10 40H70" stroke="#7d0d22" stroke-width="2"/>',
  mask:'<path d="M18 18Q40 4 62 18Q68 50 40 74Q12 50 18 18Z" fill="#f0bd48"/><path d="M24 34Q31 27 37 34Q31 39 24 34ZM43 34Q49 27 56 34Q49 39 43 34Z" fill="#33230c"/><path d="M40 34V50M31 59Q40 64 49 59" stroke="#8d6217" stroke-width="3" fill="none"/><path d="M24 18L30 8M40 13V4M56 18L50 8" stroke="#ffdf8a" stroke-width="4"/>'})
 const VALUABLES=['tags','lighter','watch','goldbar','idol','pearls','ruby','mask']
 // Eclipse loot, only on bodies the Eclipse rifle drops: [item, chance, chance on a leader].
 const ECLIPSE=[['shard',1,1],['blackcoin',.45,.8],['corona',.2,.45],['umbra',.08,.2],['crown',.025,.08]]
 const CASH='<rect x="8" y="22" width="60" height="34" rx="4" fill="#4f7d4a" transform="rotate(-8 38 39)"/><rect x="12" y="26" width="60" height="34" rx="4" fill="#79a96b"/><circle cx="42" cy="43" r="10" fill="#5e8f52"/><path d="M45 37Q38 35 38 40T46 46Q46 51 38 49M42 34V52" stroke="#e8f0d8" stroke-width="3" fill="none"/>'

 // ---------- prices. Each village pays more for some goods and sells others cheaper.
 const BUY={can:12,ration:10,fruit:6,aid:35,water:18,armor:85,chart:40,lamp:30}
 const SELL={tags:14,lighter:24,watch:46,bird:9,fruit:3,can:5,ration:4,aid:14,water:7,armor:30,chart:15,goldbar:210,idol:170,pearls:125,ruby:150,mask:320,shard:60,blackcoin:110,corona:240,umbra:420,crown:1000}
 const TOWNS=[
  {market:4,home:3,trader:0,note:'Cheap food. Pays well for watches and lighters.',
   buy:{can:.75,fruit:.7,ration:.8},sell:{watch:1.3,lighter:1.25,tags:.85}},
  {market:5,home:3,trader:5,note:'Cheap medicine and vests. Pays well for dog tags and game birds.',
   buy:{aid:.8,armor:.85,water:.8},sell:{tags:1.35,bird:1.4,watch:.9}}]
 const price=(t,k,side)=>Math.max(1,Math.round((side==='buy'?BUY:SELL)[k]*(TOWNS[t][side][k]||1)))
 const STASH_PRICE=250

 let cash=0,focus=null,panel=null,mode=null,hud=null,built=false
 let freeClock=0,freeLit=false,wasNight=false,lastLight=-9,deathSeen=false
 let job=null,jobSeq=0,offers=[[],[]],lootSeq=0
 const looted=new Set()
 let profile=readProfile()

 function readProfile(){
  try{
   const d=JSON.parse(localStorage.getItem(STORE)||'null')
   if(d&&Array.isArray(d.owned)&&Number.isFinite(d.cash)&&d.items&&typeof d.items==='object')return d
  }catch{}
  return {owned:[false,false],cash:0,items:{}}
 }
 function writeProfile(){try{localStorage.setItem(STORE,JSON.stringify(profile))}catch{}}

 // ---------- places in each village
 const town=t=>villages[t]
 const marketOf=t=>town(t).buildings[TOWNS[t].market]
 const homeOf=t=>town(t).buildings[TOWNS[t].home]
 const traderOf=t=>villagers.find(r=>r.id===TOWNS[t].trader)
 const spots=[]
 function world(c,x,y,z){return new V(c.x+x,c.h+y,c.z+z)}
 function build(){
  if(built||!villages[0]?.buildings?.length)return
  built=true
  const paper=std(0xe9dcb8,{roughness:.9}),board=std(0x6b4a2f,{roughness:.86}),post=std(0x4b3524,{roughness:.9})
  const steel=std(0x55606a,{roughness:.5,metalness:.55}),brass=std(0xb48a3e,{roughness:.4,metalness:.5})
  const sign=(text,sub,w=1.7)=>{
   const map=canvasTex(512,160,(p,W,H)=>{
    p.fillStyle='#2b3a2c';p.fillRect(0,0,W,H);p.strokeStyle='#e2c27f';p.lineWidth=5;p.strokeRect(8,8,W-16,H-16)
    p.fillStyle='#fff1d2';p.font='bold 64px Arial';p.textAlign='center';p.fillText(text,W/2,84,W-40)
    p.fillStyle='#ffc46b';p.font='bold 26px monospace';p.fillText(sub,W/2,128,W-40)})
   return {m:std(0xffffff,{map,roughness:.8}),w}
  }
  for(let t=0;t<villages.length&&t<TOWNS.length;t++){
   const c=marketOf(t),h=homeOf(t)
   // A trader's sign over the existing counter, facing the door.
   const g=group(scene,c.x,c.h,c.z)
   const s=sign('TRADER','BUY  /  SELL')
   const plate=part(g,s.m,2.41,1.92,1.18,1.5,.46,.04);plate.geometry.setAttribute('uv',new T.BoxGeometry().attributes.uv)
   for(const k of [-1,1])part(g,post,2.41+k*.6,2.35,1.18,.03,.4,.03)
   // Bounty board on two posts beside the porch.
   const b=group(scene,c.x-5.3,c.h,c.z+4.7)
   for(const k of [-1,1])part(b,post,k*.72,1.05,0,.12,2.1,.12)
   part(b,board,0,1.42,0,1.7,1.02,.07)
   const bs=sign('BOUNTIES','PAID ON RETURN')
   const top=part(b,bs.m,0,2.12,.01,1.5,.42,.05);top.geometry.setAttribute('uv',new T.BoxGeometry().attributes.uv)
   for(let i=0;i<5;i++)part(b,paper,-.58+i*.29,1.42+(i%2?.17:-.14),.045,.24,.32,.01,0,false,(i-2)*.05)
   barrier(b,0,1.05,0,1.8,2.1,.2)
   // A steel lockbox on the porch of the house you can buy.
   const hg=group(scene,h.x,h.h,h.z)
   part(hg,steel,-2.62,.25,3.48,.62,.5,.42,0,true)
   part(hg,brass,-2.62,.36,3.70,.12,.1,.02)
   const hs=sign('STASH','FOR SALE  /  $'+STASH_PRICE,1.1)
   const tag=part(hg,hs.m,-2.62,1.08,3.12,.9,.28,.03);tag.geometry.setAttribute('uv',new T.BoxGeometry().attributes.uv)
   hg.userData.stashSign=tag;hs.t=t
   spots.push({t,kind:'trade',point:world(c,2.41,1.0,.82),stand:world(c,2.41,0,1.7),reach:2.6})
   spots.push({t,kind:'board',point:new V(c.x-5.3,c.h+1.4,c.z+4.7),reach:2.5})
   spots.push({t,kind:'stash',point:world(h,-2.62,.72,3.48),reach:2.3,sign:tag})
   // The trader keeps to the space behind the counter in the daytime.
   const r=traderOf(t)
   if(r){
    r.trader=t
    r.path=[world(c,1.85,0,.08),world(c,2.95,0,.08),world(c,2.4,0,-.1)].map(p=>new V(p.x,solidY(p.x,p.z),p.z))
    r.next=1
    const p=r.path[0];r.root.position.set(p.x,p.y,p.z)
   }
  }
  updateSigns()
  for(let t=0;t<TOWNS.length;t++)makeOffers(t)
 }
 function updateSigns(){
  for(const s of spots)if(s.kind==='stash'){
   const owned=profile.owned[s.t]
   s.sign.material=s.sign.material.clone()
   const map=canvasTex(512,160,(p,W,H)=>{
    p.fillStyle=owned?'#21352d':'#3a2a20';p.fillRect(0,0,W,H);p.strokeStyle='#e2c27f';p.lineWidth=5;p.strokeRect(8,8,W-16,H-16)
    p.fillStyle='#fff1d2';p.font='bold 64px Arial';p.textAlign='center';p.fillText('STASH',W/2,84)
    p.fillStyle='#ffc46b';p.font='bold 26px monospace';p.fillText(owned?'YOURS':'FOR SALE  /  $'+STASH_PRICE,W/2,128)})
   s.sign.material.map=map;s.sign.material.needsUpdate=true
  }
 }

 // ---------- clock
 function phaseNow(){
  if(basin)return basin.clock%basinCycle
  return freeLit?freeClock%basinCycle:0
 }
 function night(){return Mango.lamps||(!!basin||freeLit)&&phaseNow()>=basinDay}
 function clock(dt){
  // Free Roam gets the survival day and night once the drop has happened.
  const story=typeof Campaign!=='undefined'&&Campaign.active||typeof TheatreWorld!=='undefined'&&TheatreWorld.active
  if(!basin&&!story&&state==='play'&&!Skydive.cinema&&!Skydive.air){
   if(!freeLit){freeLit=true;freeClock=70}
   freeClock+=dt
   if(abs(freeClock-lastLight)>.12){
    const w=freeClock%basinCycle
    setBasinLight(w<basinDay?.5*w/basinDay:.5+.5*(w-basinDay)/basinNight);lastLight=freeClock
   }
  }
  const n=night()
  if(n!==wasNight){
   wasNight=n
   if(state==='play'&&!Skydive.cinema&&!Mango.active)toast(n?'Night falls   /   Shops close and patrols grow bolder':'Dawn   /   The village shops are open')
  }
  if(!basin?.guest)for(const r of villagers){
   if(!r.hp||!r.home)continue
   if(n){
    if(r.mode==='daily'&&r.home.phase==='open'&&!r.home.visitor&&!(r.nightTry>elapsed)){r.nightTry=elapsed+8;goHome(r,true)}
    if(r.mode==='inside')r.pause=max(r.pause,3)
   }
   if(r.trader!==undefined&&r.mode==='daily'&&!n)r.visitIn=max(r.visitIn,30)
  }
 }

 // ---------- loot from fallen rivals
 function bodies(){
  const list=[]
  for(const a of everybody()){
   if(a.player||a.hp>0){if(a.lootKey&&a.hp>0)a.lootKey=0;continue}
   if(!a.fall?.nodes?.Hips||a.fall.time<.9)continue
   if(!a.lootKey)a.lootKey=++lootSeq
   if(!looted.has(a.lootKey))list.push({key:a.lootKey,p:a.fall.nodes.Hips.p,a})
  }
  for(const o of fieldObjects.values()){
   if(o.type!=='body'||o===carrying)continue
   const key=o.id
   if(!looted.has(key))list.push({key,p:o.position,o})
  }
  return list
 }
 // A body taken over by the field system keeps its loot state.
 const keepBody=keepFallen
 keepFallen=function(a){
  const key=a?.lootKey,id=bodyId(a)
  keepBody(a)
  if(key&&looted.has(key)&&fieldObjects.get(id)?.type==='body')looted.add(id)
  if(key)a.lootKey=0
 }
 function rollLoot(rich,villager,eclipse){
  const got=[],add=(k,n=1)=>{for(let i=0;i<n;i++)storeItem(k);got.push(kitNames[k]+(n>1?' ×'+n:''))}
  const money=Math.round(rand(6,30)*(rich?4:1)*(eclipse?3:1))
  if(eclipse)for(const [k,p,q] of ECLIPSE)if(rnd()<(rich?q:p))add(k,k==='shard'&&(rich||rnd()<.3)?2:1)
  if(!villager&&rnd()<.62)add('tags')
  if(rnd()<.26)add('lighter')
  if(rnd()<(rich?.6:.12))add('watch')
  if(rnd()<.38)add(['can','ration','aid','water'][Math.floor(rnd()*4)])
  if(rich&&rnd()<.5)add('armor')
  return {money,got}
 }
 function search(b){
  looted.add(b.key)
  const rich=!!(b.a?.leader||b.o?.leader)
  const eclipse=LegendKills.eclipsed(b.a||b.o),{money,got}=rollLoot(rich,!!(b.a||b.o)?.villager,eclipse)
  earn(money)
  noise(900,.12,.16);noise(2400,.05,.1,.06);tone(620,880,.06,.08,.12)
  if(eclipse){tone(210,840,.07,.5);tone(315,1260,.05,.6,.12)}
  toast((eclipse?'Eclipse loot':'Searched')+'   /   $'+money+(got.length?'   ·   '+got.join(', '):''))
 }

 // ---------- money
 function earn(n){
  cash=max(0,Math.round(cash+n))
  if(hud){hud.cash.textContent='$'+cash;hud.box.animate([{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:260})}
 }

 // ---------- bounties
 // A clearing job names a place where rivals already are, nearest to this
 // village. When the map is quiet, a fresh crew moves into a woodland building.
 const crewAt=(site,r=10)=>actors.filter(a=>!a.player&&a!==basinPeer&&a.hp>0&&!a.bounty&&hypot(a.root.position.x-site.x,a.root.position.z-site.z)<r)
 function makeOffers(t){
  const base=town(t),list=[]
  let site=null,count=0
  const held=destinations.filter(c=>c.name&&!villages.includes(c)&&!inVillage(c.x,c.z,8))
   .map(c=>({c,n:crewAt(c).length,d:hypot(c.x-base.x,c.z-base.z)})).filter(o=>o.n>=2).sort((a,b)=>a.d-b.d)
  if(held.length){site=held[0].c;count=held[0].n}
  else{
   const sites=frontierSites.filter(c=>{const d=hypot(c.x-base.x,c.z-base.z);return d>35&&d<120&&!inVillage(c.x,c.z,8)})
    .sort((a,b)=>hypot(a.x-base.x,a.z-base.z)-hypot(b.x-base.x,b.z-base.z))
   site=sites[(jobSeq+t)%max(1,sites.length)];count=3
  }
  if(site){
   const p=new V(site.x-base.x,0,site.z-base.z)
   const dir=['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(Math.atan2(p.x,-p.z)*4/PI)+8)%8]
   list.push({kind:'clear',site,count,held:!!held.length,reward:50+35*count,title:'Clear '+site.name,
    text:(held.length?count+' armed rivals are holding '+site.name:'A crew of three is moving into '+site.name)+', '+Math.round(hypot(p.x,p.z))+' m '+dir+' of here. Clear them out and the reward is paid on the spot.'})
  }
  list.push({kind:'bring',item:'bird',count:2,reward:t?55:45,title:'Two game birds',
   text:'The kitchen wants two game birds. Hand them in at this board.'})
  list.push({kind:'bring',item:'tags',count:3,reward:t?70:60,title:'Three sets of dog tags',
   text:'Proof that rival patrols are thinning out. Hand in three sets of dog tags.'})
  offers[t]=list
 }
 function crewFor(site){
  const free=actors.slice(1).filter(a=>a.hp<=0&&a!==basinPeer&&(!basin||basin.clock>=(a.readyAfter||0)))
  if(free.length<3)return null
  const pts=[[1.3,.9],[-2.6,6.3],[2.8,6.1],[0,8.4]]
  const out=[]
  for(const [u,v] of pts){
   let x=site.x+u,z=site.z+v
   if(site.lodge){const q=[site.posts[0],...site.outposts][pts.findIndex(p=>p[0]===u&&p[1]===v)];x=q.x;z=q.z}
   const [X,Z]=wallSlide(x,stairY(x,z),z,.3,1.6)
   if(hypot(X-x,Z-z)>.05||bank(x,z)<1)continue
   out.push({x,z})
   if(out.length===3)break
  }
  return out.length===3?{actors:free.slice(0,3),points:out}:null
 }
 function accept(t,i){
  const o=offers[t][i]
  if(!o||job)return
  if(o.kind==='clear'){
   if(basin?.guest){toast('Only the host can take a clearing job in Duo');return}
   const id=++jobSeq
   if(o.held){
    const crew=crewAt(o.site,12)
    if(!crew.length){toast('Nobody is left at '+o.site.name+'   /   Check the board again');makeOffers(t);return}
    for(const a of crew){a.bounty=id;a.holdPost=true}
    o.count=crew.length
   }else{
    const crew=crewFor(o.site)
    if(!crew){toast('No crew to send right now   /   Try again later');return}
    crew.actors.forEach((a,k)=>{
     const p=crew.points[k]
     if(a.fall)keepFallen(a)
     a.woodlandPost=null;a.roving=false;a.target=null;a.dropIn=false
     place(a,p.x,p.z);a.post=new V(p.x,0,p.z);a.holdPost=true;a.alerted=false;a.bounty=id
     a.root.rotation.y=PI
     a.root.visible=a.shadow.visible=false
     if(basin){a.generation=++basin.spawned;a.partnerHeld=false;a.readyAfter=0}
    })
   }
   job={...o,id,town:t}
  }else job={...o,id:++jobSeq,town:t}
  makeOffers(t)
  toast('Bounty taken   /   '+job.title)
 }
 function jobLeft(){
  if(!job)return 0
  if(job.kind==='clear')return actors.filter(a=>a.bounty===job.id&&a.hp>0).length
  return max(0,job.count-qty(job.item))
 }
 function finishJob(){
  if(!job)return
  if(job.kind==='bring'){for(let i=0;i<job.count;i++)stock[job.item]--}
  for(const a of actors)if(a.bounty===job.id)a.bounty=0
  earn(job.reward)
  toast('Bounty paid   /   '+job.title+'   ·   +$'+job.reward)
  tone(520,780,.08,.2);tone(780,1040,.06,.2,.12)
  job=null
 }
 function stepJob(){
  if(job?.kind==='clear'&&!jobLeft())finishJob()
 }

 // ---------- the interaction prompt and the E key
 function trader(t){
  const r=traderOf(t)
  return r&&r.hp>0&&r.mode==='daily'&&hypot(r.root.position.x-spots[t*3].point.x,r.root.position.z-spots[t*3].point.z)<2.6?r:null
 }
 function prompt(){
  focus=null
  if(state!=='play'||Mango.active||!built||carrying||traversal||collapse||Skydive.cinema||Skydive.air||restingAt)return
  // Compete with the other prompts on the same reach score they use.
  const shown=!$('pick').hidden
  let best=Infinity
  if(fieldFocus)best=min(best,inReach(fieldFocus.position,2.95))
  if(nearItem)best=min(best,inReach(nearItem.g.position,2.6))
  if(roomFocus)best=min(best,inReach(roomFocus.point,2.5))
  if(shown&&best===Infinity&&!fieldFocus)return
  let label=''
  for(const b of bodies()){
   const s=inReach(b.o?b.p:b.p.clone().setY(b.p.y+.1),2.95)
   // An unsearched body is searched before it can be carried.
   if(s<Infinity&&(s<best||b.o&&fieldFocus===b.o)){best=s;focus={kind:'body',b};label=LegendKills.eclipsed(b.a||b.o)?'Take Eclipse loot':'Search body'}
  }
  for(const s of spots){
   const score=inReach(s.point,s.reach+.4)
   if(score>=best)continue
   best=score
   if(s.kind==='trade'){focus={kind:'trade',s};label=night()?'Trader   /   Closed until dawn':trader(s.t)?'Trade with '+traderOf(s.t).name:'Trader   /   Nobody at the counter'}
   if(s.kind==='board'){focus={kind:'board',s};label='Bounty board'}
   if(s.kind==='stash'){focus={kind:'stash',s};label=profile.owned[s.t]?'Open your stash':'Buy this stash house   /   $'+STASH_PRICE}
  }
  if(!focus)return
  fieldFocus=nearItem=roomFocus=null
  $('pick').hidden=false;setText('interactKey',keyName('KeyE'));setText('pickName',label)
 }
 function use(){
  if(!focus||state!=='play')return false
  const f=focus
  if(f.kind==='body'){search(f.b);focus=null;return true}
  if(f.kind==='trade'){
   if(night()){toast('The trader has gone home   /   Come back at dawn');return true}
   if(!trader(f.s.t)){toast('Nobody is at the counter right now');return true}
   if(typeof TownLife!=='undefined'&&TownLife.hostile(f.s.t)){toast(traderOf(f.s.t).name+' won\u2019t trade with you after what you did');return true}
   open('trade',f.s.t);return true
  }
  if(f.kind==='board'){open('board',f.s.t);return true}
  if(f.kind==='stash'){
   if(!profile.owned[f.s.t]){
    if(cash<STASH_PRICE){toast('A stash house costs $'+STASH_PRICE+'   /   You have $'+cash);return true}
    earn(-STASH_PRICE);profile.owned[f.s.t]=true;writeProfile();updateSigns()
    toast('This house is yours   /   Your stash keeps cash and gear if you die')
    return true
   }
   open('stash',f.s.t);return true
  }
  return false
 }

 // ---------- panels
 function ui(){
  if(hud)return
  const css=document.createElement('style')
  css.textContent=
   '#cashTag{position:absolute;right:3vw;top:calc(4vh + 26px);font-size:13px;letter-spacing:.14em;text-transform:uppercase;border-right:2px solid var(--hot);text-align:right}'+
   '#cashTag b{font-size:22px;margin-left:8px;color:#ffd27a}#cashTag small{display:block;font-size:11px;opacity:.8;margin-top:3px;letter-spacing:.1em}'+
   '#trade{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#050b08b0;z-index:30}'+
   '#trade .sheet{width:min(860px,92vw);max-height:86vh;overflow:auto;background:linear-gradient(#11231bf5,#0b1712f5);border:1px solid #ffffff2a;border-left:3px solid var(--hot);padding:22px 26px}'+
   '#trade h2{margin:0;font-size:26px;letter-spacing:.12em;text-transform:uppercase}#trade .sub{opacity:.75;font-size:13px;margin:4px 0 14px;letter-spacing:.05em}'+
   '#trade .cols{display:grid;grid-template-columns:1fr 1fr;gap:18px}#trade h3{font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:#ffc77d;margin:6px 0}'+
   '#trade .row{display:flex;align-items:center;gap:10px;padding:4px 8px;border-bottom:1px solid #ffffff14}#trade .row svg,#trade .row img{width:30px;height:30px;flex:none}'+
   '#trade .row span{flex:1}#trade .row small{opacity:.65;margin-right:6px}#trade button{background:#ffffff14;padding:6px 12px;border:1px solid #ffffff30}'+
   '#trade button:hover:not(:disabled){background:var(--hot);color:#111}#trade button:disabled{opacity:.35;cursor:default}'+
   '#trade .foot{display:flex;justify-content:space-between;align-items:center;margin-top:16px}#trade .money{font-size:20px;color:#ffd27a}'+
   '#trade .job{padding:10px;border:1px solid #ffffff22;margin-bottom:10px}#trade .job p{margin:4px 0 8px;opacity:.85;font-size:14px}'
  document.head.appendChild(css)
  const box=document.createElement('div');box.id='cashTag';box.className='tag';box.hidden=true
  box.innerHTML='Cash<b>$0</b><small></small>'
  $('hud').appendChild(box)
  panel=document.createElement('div');panel.id='trade';panel.hidden=true
  panel.innerHTML='<div class="sheet"></div>'
  document.body.appendChild(panel)
  panel.addEventListener('mousedown',e=>e.stopPropagation())
  hud={box,cash:box.querySelector('b'),line:box.querySelector('small')}
 }
 function open(kind,t){
  ui()
  if(state!=='play')return
  mode={kind,t}
  if(typeof prepareKitIcons==='function')prepareKitIcons()
  returnPaused=false;state='pack';sanitize();captured=false
  if(document.pointerLockElement)document.exitPointerLock()
  $('view').style.cursor='';$('hud').hidden=true
  if(kind==='board'&&!job)makeOffers(t)
  panel.hidden=false;draw()
 }
 function close(){
  if(!panel||panel.hidden)return false
  panel.hidden=true;mode=null
  return true
 }
 function row(k,label,count,cost,btn,fn,disabled){
  const d=document.createElement('div');d.className='row'
  d.innerHTML=(k==='$'?'<svg viewBox="0 0 80 80" aria-hidden="true">'+CASH+'</svg>':icon(k))+'<span></span><small></small><button></button>'
  d.querySelector('span').textContent=label
  d.querySelector('small').textContent=count
  const b=d.querySelector('button');b.textContent=btn+(cost!==''?'  $'+cost:'');b.disabled=!!disabled;b.onclick=()=>{fn();draw()}
  return d
 }
 function draw(){
  if(!mode)return
  const sheet=panel.querySelector('.sheet'),t=mode.t,name=town(t).name
  sheet.replaceChildren()
  const h=document.createElement('h2'),sub=document.createElement('div');sub.className='sub'
  sheet.append(h,sub)
  const cols=document.createElement('div');cols.className='cols'
  const col=title=>{const c=document.createElement('div');const x=document.createElement('h3');x.textContent=title;c.append(x);cols.append(c);return c}
  if(mode.kind==='trade'){
   h.textContent=marketOf(t).name+'   /   '+name;sub.textContent=traderOf(t).name+' runs the counter. '+TOWNS[t].note
   const buy=col('Buy'),sell=col('Sell')
   for(const k of Object.keys(BUY)){const p=price(t,k,'buy');buy.append(row(k,kitNames[k],'×'+qty(k),p,'Buy',()=>{earn(-p);storeItem(k);tone(700,900,.05,.08)},cash<p))}
   for(const k of Object.keys(SELL)){
    const n=qty(k);if(!n&&!VALUABLES.includes(k))continue
    const p=price(t,k,'sell')
    sell.append(row(k,kitNames[k],'×'+n,p,'Sell',()=>{if(k==='aid')dressings--;else stock[k]--;earn(p);noise(1800,.06,.08)},!n))
   }
   sheet.append(cols)
  }else if(mode.kind==='board'){
   h.textContent='Bounty board   /   '+name;sub.textContent='One bounty at a time. Clearing jobs pay when the last of the crew falls.'
   if(job){
    const d=document.createElement('div');d.className='job'
    const left=jobLeft()
    d.innerHTML='<h3>Current bounty</h3><b></b><p></p>'
    d.querySelector('b').textContent=job.title+'   /   $'+job.reward
    d.querySelector('p').textContent=job.kind==='clear'?left+' of '+job.count+' still standing at '+job.site.name+'.':qty(job.item)+' of '+job.count+' in your pack.'
    const b=document.createElement('button')
    b.textContent=job.kind==='bring'?'Hand in':'Drop bounty'
    b.disabled=job.kind==='bring'&&left>0
    b.onclick=()=>{if(job.kind==='bring')finishJob();else{for(const a of actors)if(a.bounty===job.id){a.bounty=0}job=null}draw()}
    d.append(b);sheet.append(d)
   }
   for(const [i,o] of offers[t].entries()){
    const d=document.createElement('div');d.className='job'
    d.innerHTML='<b></b><p></p>'
    d.querySelector('b').textContent=o.title+'   /   $'+o.reward
    d.querySelector('p').textContent=o.text
    const b=document.createElement('button');b.textContent='Take bounty';b.disabled=!!job
    b.onclick=()=>{accept(t,i);draw()}
    d.append(b);sheet.append(d)
   }
  }else{
   h.textContent='Your stash   /   '+homeOf(t).name+', '+name
   sub.textContent='Anything here stays safe if you die, and carries over to new games.'
   const pack=col('Carried'),safe=col('In the stash')
   pack.append(row('$','Cash','$'+cash,'','Store all',()=>{profile.cash+=cash;earn(-cash);writeProfile()},!cash))
   safe.append(row('$','Cash','$'+profile.cash,'','Take all',()=>{earn(profile.cash);profile.cash=0;writeProfile()},!profile.cash))
   for(const k of Object.keys(kitInfo)){
    if(k==='axe'||k==='fire'||craftKinds.has(k))continue
    const n=qty(k),m=profile.items[k]||0
    if(n)pack.append(row(k,kitNames[k],'×'+n,'','Store',()=>{if(k==='aid')dressings--;else stock[k]--;profile.items[k]=(profile.items[k]||0)+1;writeProfile()}))
    if(m)safe.append(row(k,kitNames[k],'×'+m,'','Take',()=>{storeItem(k);profile.items[k]--;writeProfile()}))
   }
   sheet.append(cols)
  }
  const foot=document.createElement('div');foot.className='foot'
  foot.innerHTML='<span class="money"></span><button>Back to the game   /   Esc</button>'
  foot.querySelector('.money').textContent='Cash  $'+cash
  foot.querySelector('button').onclick=()=>closeInventory()
  sheet.append(foot)
 }

 // The inventory's close (Escape and the Back button) also closes these panels.
 const closePack=closeInventory
 closeInventory=function(){close();return closePack()}

 // The trader is used to armed customers. Only a raised gun, gunfire or a
 // rival in sight sends them indoors in the daytime.
 const baseThreat=seesThreat
 seesThreat=function(r){
  if(r.trader!==undefined&&!night()&&!aim&&elapsed-(craftState.shotAt??-99)>5){
   if(basin?.duo&&basinPeer.armedShown&&localSight(r,basinPeer))return basinPeer
   for(const a of actors)if(!a.player&&localSight(r,a))return a
   return null
  }
  return baseThreat(r)
 }

 // ---------- per frame
 function step(dt){
  build();ui()
  clock(dt)
  if(state==='play'&&player.hp<=0&&!deathSeen){
   deathSeen=true
   if(cash>0){toast('You dropped $'+cash+' when you went down');cash=0}
   if(job?.kind==='clear'){for(const a of actors)if(a.bounty===job.id)a.bounty=0;job=null}
  }
  if(player.hp>0)deathSeen=false
  stepJob()
  const show=state==='play'&&!Skydive.cinema&&!hideHUD
  hud.box.hidden=!show
  if(show){
   hud.cash.textContent='$'+cash
   let line=night()&&!Mango.active?'Night   /   shops closed':''
   if(job){
    let where=''
    if(job.kind==='clear'){
     const p=player.root.position,dx=job.site.x-p.x,dz=job.site.z-p.z
     where='   ·   '+Math.round(hypot(dx,dz))+' m '+['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(dx,-dz)*4/PI)+8)%8]
    }
    line='Bounty: '+job.title+'   ·   '+(job.kind==='clear'?jobLeft()+' left':qty(job.item)+'/'+job.count)+where
   }
   if(hud.line.textContent!==line)hud.line.textContent=line
  }
 }
 function reset(){
  cash=0;job=null;looted.clear();deathSeen=false;focus=null
  for(const a of actors){a.bounty=0;a.lootKey=0}
  if(freeLit&&!basin){restoreBasinLight();freeLit=false}
  freeClock=0;wasNight=false;lastLight=-9
  close()
 }
 function save(){return {cash,clock:basin?null:+freeClock.toFixed(1),looted:[...looted].filter(k=>typeof k==='string'),job:job?.kind==='bring'?{kind:job.kind,item:job.item,count:job.count,reward:job.reward,title:job.title,town:job.town,id:job.id}:null}}
 function load(d){
  cash=Number.isFinite(d?.cash)?max(0,Math.round(d.cash)):0
  if(!basin&&Number.isFinite(d?.clock)&&d.clock>0){freeClock=d.clock;freeLit=true;lastLight=-9}
  looted.clear();for(const k of (Array.isArray(d?.looted)?d.looted:[]))if(typeof k==='string')looted.add(k)
  job=d?.job?.kind==='bring'&&['bird','tags'].includes(d.job.item)&&Number.isFinite(d.job.reward)?d.job:null
  if(job)jobSeq=max(jobSeq,job.id|0)
 }
 // Carried cash, searched bodies and a hand-in bounty are saved with the run.
 const saveExtras=saveWorldExtras,loadExtras=restoreWorldExtras
 saveWorldExtras=function(){const d=saveExtras();if(d)d.economy=save();return d}
 restoreWorldExtras=function(d){loadExtras(d);if(d?.economy)load(d.economy)}
 return {build,step,prompt,use,close,reset,night,earn,save,load,price,rollFor:rollLoot,show:open,
  get cash(){return cash},get job(){return job},get profile(){return profile},
  inspect(){return {cash,job:job&&{title:job.title,left:jobLeft()},night:night(),freeClock:+freeClock.toFixed(1),spots:spots.length,
   bodies:bodies().length,offers:offers.map(l=>l.map(o=>o.title)),profile,traders:[0,1].map(t=>{const r=traderOf(t);return r&&[r.name,r.mode,+r.root.position.x.toFixed(1),+r.root.position.z.toFixed(1),!!trader(t)]})}},
  setClock(t){if(basin)basin.clock=t;else{freeClock=t;freeLit=true}lastLight=-9},
  goto(kind,t=0){const s=spots.find(s=>s.kind===kind&&s.t===t);return s&&[s.point.x,s.point.z]}}
})()
