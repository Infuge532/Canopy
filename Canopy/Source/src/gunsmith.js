// Gunsmith: parts and tune-ups for every gun you own, sold by one resident in
// each town and fitted on the spot. Parts (scope, silencer, bigger mag) go on
// and off for free once bought. Tune-ups raise one stat of one gun a level at a
// time, up to three levels. Everything bought lasts for one game: a new game
// starts with plain guns, and a saved game brings back its own.
const Gunsmith=(()=>{
 const GUNS=['Rifle','Pistol','SMG','Sniper',...gunCards.slice(4).map(c=>c.name)],ALL=GUNS.map((_,g)=>g)
 const without=(...l)=>ALL.filter(g=>!l.includes(g))
 const PARTS={
  scope:{name:'Scope',price:120,guns:without(...gunScoped,5,6,12,26,27,35,37,39,44,47,49),about:()=>'Zooms in closer when you aim.'},
  silencer:{name:'Silencer',price:150,guns:without(6),about:()=>'Nobody hears you shoot.'},
  mag:{name:'Bigger mag',price:90,guns:without(4,6,37,39,49),about:g=>base[g]+' → '+bigMag(g)+' rounds before a reload.'}
 }
 // Why a part is missing from a gun.
 const NOFIT=(g,p)=>p==='scope'&&gunScoped.has(g)?'Built in':'Doesn’t fit'
 // Tune-ups. Each level adds the step below; three levels at most.
 const MAX=3
 const TUNES={
  damage:{name:'Damage',step:.08,price:1.4,about:(g,n)=>'Hits '+pc(.08*n)+' harder.'},
  rate:{name:'Fire rate',step:.06,price:1.2,about:(g,n)=>'Fires '+pc(.06*n)+' faster.'},
  reload:{name:'Reload',step:.12,price:1,about:(g,n)=>'Reloads '+pc(.12*n)+' faster.'},
  control:{name:'Recoil',step:.15,price:1,about:(g,n)=>'Kicks '+pc(.15*n)+' less'+(gunPellets[g]?', pellets '+pc(.12*n)+' tighter.':'.')},
  range:{name:'Range',step:.1,price:1,about:(g,n)=>'Reaches '+pc(.1*n)+' farther.'}
 }
 const pc=x=>'+'+Math.round(x*100)+'%'
 // Price per level grows with the gun's rarity and with the level.
 const UNIT=[40,55,70,85,110,140,180] // by tier, up to Legendary and Mythic
 const tunePrice=(g,k,n=level(g,k))=>Math.round(UNIT[gunTier[g]??0]*(n+1)*TUNES[k].price/5)*5
 const SMITH=[3,6] // Ivo in Mango Crossing, Kira in Orchid Flats
 const base=propCapacity.slice(),bigMag=g=>Math.round(base[g]*1.5)
 const baseWait=gunWait.slice(),baseReload=gunReload.slice(),baseKick=gunKick.slice()
 const baseSpread=Object.fromEntries(Object.entries(gunPellets).map(([g,p])=>[g,p[1]]))
 const blank=()=>({own:{},on:{},lv:{}})
 let profile=blank(),art=null,scopeView=null,built=false

 // Older versions kept parts on the device for every game.
 try{localStorage.removeItem('canopy.gunsmith.v1')}catch{}
 const id=(g,p)=>g+':'+p
 const owns=(g,p)=>!!profile.own[id(g,p)]
 const fitted=(g,p)=>owns(g,p)&&PARTS[p].guns.includes(g)&&profile.on[id(g,p)]!==false
 function level(g,k){const n=profile.lv[id(g,k)];return Number.isInteger(n)?Math.max(0,Math.min(MAX,n)):0}
 function gun(){return weapon===2&&!unarmed?propIndex:-1}
 function quiet(){const g=gun();return g>=0&&fitted(g,'silencer')}
 function scoped(){const g=gun();return g>=0&&!gunScoped.has(g)&&fitted(g,'scope')&&zoom>.55&&state==='play'}
 function aimFov(){const g=gun();return g>=0&&!gunScoped.has(g)&&fitted(g,'scope')?20:39}
 // Damage and range levels of one gun as one number, sent with each shot so a
 // partner's upgrades count on the host too. See gunBoostOf in viewProps.js.
 function code(g){return Number.isInteger(g)&&g>=0&&g<GUNS.length?level(g,'damage')*4+level(g,'range'):0}
 // Magazine size follows the fitted part, handling follows the tune-ups.
 // Rounds above the new size go back.
 function apply(){
  for(const g of ALL){
   const cap=fitted(g,'mag')?bigMag(g):base[g]
   propCapacity[g]=cap
   if(g===propIndex){if(ammo>cap)ammo=cap}else if(propStock[g]>cap)propStock[g]=cap
   gunWait[g]=baseWait[g]*(1-TUNES.rate.step*level(g,'rate'))
   gunReload[g]=baseReload[g]*(1+TUNES.reload.step*level(g,'reload'))
   gunKick[g]=baseKick[g]*(1-TUNES.control.step*level(g,'control'))
   if(gunPellets[g])gunPellets[g][1]=baseSpread[g]*(1-.12*level(g,'control'))
  }
 }
 // Parts, and tune-ups found in crates.
 function give(g,p){
  if(TUNES[p]){if(level(g,p)>=MAX)return;profile.lv[id(g,p)]=level(g,p)+1;apply();return}
  profile.own[id(g,p)]=true;profile.on[id(g,p)]=true;apply()
 }
 const label=p=>TUNES[p]?TUNES[p].name+' tune-up':PARTS[p]?.name||p
 function chime(){noise(2400,.1,.1);noise(900,.12,.14,.05);tone(300,520,.08,.1,.08)}
 function buy(g,p){
  const part=PARTS[p]
  if(!part?.guns.includes(g)||owns(g,p)||Economy.cash<part.price)return false
  Economy.earn(-part.price);give(g,p);chime()
  return true
 }
 function tune(g,k){
  if(!TUNES[k]||!GUNS[g]||level(g,k)>=MAX)return false
  const price=tunePrice(g,k)
  if(Economy.cash<price)return false
  Economy.earn(-price);give(g,k);chime()
  return true
 }
 function toggle(g,p){
  if(!owns(g,p))return
  profile.on[id(g,p)]=!fitted(g,p);apply();clack()
 }
 // What is still left to give from a crate: a part first, then a tune-up.
 function spare(has){
  const parts=[],tunes=[]
  for(const g of ALL)if(has(g)){
   for(const [k,p] of Object.entries(PARTS))if(p.guns.includes(g)&&!owns(g,k))parts.push([g,k])
   for(const k in TUNES)if(level(g,k)<MAX)tunes.push([g,k])
  }
  return parts.length?parts:tunes
 }
 // How many of a gun's upgrades are bought, out of how many it can take.
 function count(g){
  const fits=Object.keys(PARTS).filter(p=>PARTS[p].guns.includes(g))
  let have=fits.filter(p=>owns(g,p)).length
  for(const k in TUNES)have+=level(g,k)
  return [have,fits.length+Object.keys(TUNES).length*MAX]
 }
 // The same gun through a suppressor, in place of the full report: its own
 // voice with the top gone, and the puff of gas out of the can.
 function shotSound(){
  GunSound.play({gun:propIndex,level:.62*gunLoud[propIndex],inside:fieldHearing.inside,hush:true})
  const gun=gunTone[propIndex];noise(2900*gun,.13,.07);noise(5200,.05,.05,.02)
 }

 // ---------- parts drawn on the first-person guns
 // Each part is placed from the gun's own mesh: the muzzle is the centre of the
 // front-most vertices, the rail is the top of the middle of the gun.
 function frameOf(host){
  host.updateMatrixWorld(true)
  const inv=new T.Matrix4().copy(host.matrixWorld).invert(),pts=[],v=new V()
  host.traverse(m=>{
   if(!m.isMesh||m.renderOrder===4||m.userData.gunsmith)return
   const pos=m.geometry.attributes.position,mat=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld)
   const step=Math.max(1,Math.floor(pos.count/4000))
   for(let i=0;i<pos.count;i+=step)pts.push(v.fromBufferAttribute(pos,i).applyMatrix4(mat).clone())
  })
  if(!pts.length)return null
  const box=new T.Box3().setFromPoints(pts),size=box.getSize(new V())
  const axis=size.x>=size.z?'x':'z'
  const sign=new V(axis==='x'?1:0,0,axis==='z'?1:0).applyQuaternion(host.quaternion).z<0?1:-1
  const along=p=>p[axis]*sign,len=size[axis]
  let lo=Infinity,hi=-Infinity
  for(const p of pts){const a=along(p);lo=min(lo,a);hi=max(hi,a)}
  const front=new V();let n=0
  for(const p of pts)if(along(p)>hi-len*.035){front.add(p);n++}
  front.multiplyScalar(1/n)
  const mid=(lo+hi)/2
  let top=-Infinity,bottom=Infinity
  for(const p of pts){const a=along(p);if(abs(a-mid)<len*.18){top=max(top,p.y);bottom=min(bottom,p.y)}}
  const dir=new V(axis==='x'?sign:0,0,axis==='z'?sign:0),scale=host.getWorldScale(new V()).x
  const at=a=>{const p=front.clone();p[axis]=a*sign;return p}
  return {front,top,bottom,mid,lo,hi,len,dir,scale,at}
 }
 function partsFor(host,g){
  const f=frameOf(host)
  if(!f)return null
  // The rifle shares its group with the hands, so its points are known values.
  if(g===0){f.top=.036;f.bottom=-.19;f.scale=host.getWorldScale(new V()).x}
  const s=1/f.scale,black=std(0x16181a,{roughness:.45,metalness:.6}),steelBand=std(0x6a6f72,{roughness:.35,metalness:.8}),rubberBand=std(0x151617,{roughness:.9}),bore=std(0x050505,{roughness:.9}),glass=std(0x0b1a22,{roughness:.1,metalness:.3,emissive:0x0a2733,emissiveIntensity:.4})
  const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),f.dir)
  const tube=(r,l,m,at)=>{const o=new T.Mesh(new T.CylinderGeometry(r*s,r*s,l*s,16),m);o.quaternion.copy(q);o.position.copy(at);o.userData.gunsmith=true;o.frustumCulled=false;return o}
  const out={}
  // Silencer: a long can that starts at the muzzle.
  {
   const len=[.15,.1,.13,.16][g]??(gunHold[g]?.long?.15:.11),r=[.019,.016,.018,.021][g]??(g===5?.021:gunHold[g]?.long?.019:.016)
   const can=new T.Group()
   can.add(tube(r,len,black,f.front.clone().addScaledVector(f.dir,len*s/2)))
   can.add(tube(r*1.08,len*.08,black,f.front.clone().addScaledVector(f.dir,len*s*.06)))
   // 2.24: knurled bands at both ends and a stepped front cap.
   const qz=new T.Quaternion().setFromUnitVectors(new V(0,0,1),f.dir)
   for(const a of [.13,.16,.19,.82,.85,.88]){const o=new T.Mesh(new T.TorusGeometry(r*s*1.005,.0008*s,6,20),steelBand);o.quaternion.copy(qz);o.position.copy(f.front).addScaledVector(f.dir,len*s*a);o.userData.gunsmith=true;o.frustumCulled=false;can.add(o)}
   can.add(tube(r*.88,len*.05,black,f.front.clone().addScaledVector(f.dir,len*s*1.02)))
   can.add(tube(r*.4,.002,bore,f.front.clone().addScaledVector(f.dir,len*s*1.046)))
   out.silencer=can
  }
  // Scope: a tube on two rings over the middle of the gun.
  if(PARTS.scope.guns.includes(g)){
   const len=[.17,.11,.15][g]??(gunHold[g]?.long?.16:.11),r=[.019,.014,.017][g]??(gunHold[g]?.long?.018:.014),y=f.top+(g===0?.012:g>3?.03:.028)*s
   const c=g===0?new V(0,y+.01,.03):f.at(f.mid+(g===2?.2:0)*f.len);c.y=g===0?c.y:g===2?f.top+.004*s:y
   const sc=new T.Group()
   sc.add(tube(r,len,black,c))
   sc.add(tube(r*1.35,len*.24,black,c.clone().addScaledVector(f.dir,len*s*.42)))
   sc.add(tube(r*1.25,len*.2,black,c.clone().addScaledVector(f.dir,-len*s*.42)))
   const lens=tube(r*1.2,.002,glass,c.clone().addScaledVector(f.dir,len*s*.53));sc.add(lens)
   for(const k of [-.25,.25]){
    const ring=new T.Mesh(new T.BoxGeometry(.012*s,.022*s,.012*s),black);ring.userData.gunsmith=true;ring.frustumCulled=false
    ring.position.copy(c.clone().addScaledVector(f.dir,len*s*k));ring.position.y-=r*s*1.2;sc.add(ring)
   }
   // 2.24: elevation and windage turrets, an eyepiece ring.
   const up=new T.Mesh(new T.CylinderGeometry(r*s*.62,r*s*.62,r*s*1.1,18),black);up.position.copy(c).addScaledVector(f.dir,len*s*.04);up.position.y+=r*s*1.35;up.userData.gunsmith=true;up.frustumCulled=false;sc.add(up)
   const side=new T.Mesh(new T.CylinderGeometry(r*s*.55,r*s*.55,r*s*1.1,18),black);side.position.copy(up.position);side.position.y-=r*s*1.35;const across=new V(-f.dir.z,0,f.dir.x);side.position.addScaledVector(across,r*s*1.3);side.quaternion.setFromUnitVectors(new V(0,1,0),across);side.userData.gunsmith=true;side.frustumCulled=false;sc.add(side)
   const eye=new T.Mesh(new T.TorusGeometry(r*s*1.2,r*s*.14,6,24),rubberBand);eye.quaternion.setFromUnitVectors(new V(0,0,1),f.dir);eye.position.copy(c).addScaledVector(f.dir,-len*s*.5);eye.userData.gunsmith=true;eye.frustumCulled=false;sc.add(eye)
   out.scope=sc
  }
  // Extended magazine: a long box hanging under the middle of the gun. The
  // found guns keep their own magazine shape and only hold more rounds.
  // The issued rifle gets a real 40-round magazine over its own.
  if(g===0&&rig.userData.modern&&typeof GunWorks!=='undefined'){const m=GunWorks.longMag();m.position.set(0,-.028,-.124);m.traverse(o=>{o.userData.gunsmith=true;o.frustumCulled=false});out.mag=m}
  else if(g<4){
   const w=[.05,.024,.028,.032][g],h=[.17,.1,.15,.1][g],d=[.1,.03,.045,.05][g]
   const c=g===0?new V(0,-.2,-.09):f.at(f.mid+(g===1?-.25:.05)*f.len);if(g)c.y=f.bottom-h*s*.3
   const m=new T.Mesh(new T.BoxGeometry(w*s,h*s,d*s),black);m.position.copy(c);m.userData.gunsmith=true;m.frustumCulled=false
   const yaw=Math.atan2(f.dir.x,f.dir.z);m.rotation.y=yaw;m.rotation.x=.12
   out.mag=m
  }
  for(const [p,o] of Object.entries(out)){o.name='gs:'+p;o.visible=false;o.traverse(m=>{m.userData.gunsmith=true;m.renderOrder=2});host.add(o)}
  return out
 }
 function build(){
  if(art)return
  art=[partsFor(rig,0),...ALL.slice(1).map(g=>viewModels[g]&&partsFor(viewModels[g],g))]
  const css=document.createElement('style')
  css.textContent='#gsScope{position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(circle at 50% 50%,#0000 0 31vh,#000 31.4vh);transition:opacity .08s}'+
   '#gsScope:before,#gsScope:after{content:"";position:absolute;left:50%;top:50%;background:#000c}'+
   '#gsScope:before{width:62vh;height:1.5px;transform:translate(-50%,-50%)}#gsScope:after{height:62vh;width:1.5px;transform:translate(-50%,-50%)}'
  document.head.appendChild(css)
  scopeView=document.createElement('div');scopeView.id='gsScope';scopeView.style.opacity=0;document.body.appendChild(scopeView)
 }
 function step(){
  if(!built){built=true;apply()}
  if(!art&&rig.children.length&&viewModels[3]&&viewModels[GUNS.length-1])build()
  if(!art)return
  for(const g of ALL){const a=art[g];if(!a)continue;for(const p in a)a[p].visible=fitted(g,p)}
  const dot=rig.children.find(o=>o.isGroup&&o.children.some(c=>c.renderOrder===4));if(dot)dot.visible=!fitted(0,'scope')
  const on=scoped()&&!collapse&&!Skydive.cinema
  scopeView.style.opacity=on?1:0
  if(on){rig.visible=false;viewRig.visible=false;$('crosshair').hidden=true}
 }

 // ---------- the bench, shown in the talk panel of the town's gunsmith
 const smithOf=t=>villagers.find(r=>r.id===SMITH[t])
 function isSmith(r){return SMITH.includes(r.id)}
 const ICON={
  scope:'<path d="M3 20l15 5h24l18-9v30l-18-9H18L3 42z"/><path d="M26 15h10v8H26zM20 39h6v11h-6zM36 39h6v11h-6zM15 50h32v5H15z"/>',
  silencer:'<path d="M4 29h10v8H4z"/><path d="M16 23h42v20H16z"/><path d="M24 23v20M32 23v20M40 23v20" stroke="#0b1712" stroke-width="2.5"/>',
  mag:'<path d="M20 6h22l-2 24 6 26-20 4-7-28z"/><path d="M22 18h17M22 28h16M24 38h17M26 48h17" stroke="#0b1712" stroke-width="2.5"/>'}
 const photos=new Map()
 // The gun as it looks right now, with the fitted parts on it.
 function photo(g){
  const parts=Object.keys(PARTS).filter(p=>fitted(g,p)),key='smith'+g+':'+parts
  if(!photos.has(key)){
   // Found guns come as a world copy holding the gun in its own frame.
   const o=gunSubject(g),host=g>3?o.children[0]:o
   for(const c of [...host.children])if(c.name.startsWith('gs:')||g===0&&parts.includes('scope')&&c.isGroup&&c.children.some(m=>m.renderOrder===4))c.removeFromParent()
   for(const p of parts)if(art?.[g]?.[p]){const c=art[g][p].clone();c.visible=true;c.traverse(m=>m.visible=true);host.add(c)}
   photoGun(key,o,960,460);photos.set(key,kitPhotos[key]||kitPhotos['gun'+g]||'');delete kitPhotos[key]
  }
  return photos.get(key)
 }
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
 // Draws the whole shop into the talk panel's sheet: your guns on the left,
 // the picked gun, then its parts or its tune-ups.
 const pips=n=>'●'.repeat(n)+'○'.repeat(MAX-n)
 function shop(sheet,topic,{who,talk,leave}){
  const guns=ALL.filter(Arsenal.has)
  if(!guns.includes(topic.gun))topic.gun=guns.includes(propIndex)?propIndex:guns[0]
  if(topic.tab!=='tune')topic.tab='parts'
  const g=topic.gun,held=sheet.contains(document.activeElement)&&document.activeElement.dataset.smith
  const redraw=()=>shop(sheet,topic,{who,talk,leave})
  const button=(id,cls,text,fn)=>{const b=make('button',cls,text);b.type='button';b.dataset.smith=id;b.onclick=fn;return b}
  const top=make('header','smithTop'),title=make('div');title.append(make('h2','','Upgrade your guns'),make('div','who',who))
  const purse=make('div','smithCash','$'+Economy.cash);purse.setAttribute('aria-label','Your cash: $'+Economy.cash)
  top.append(title,purse)

  const list=make('nav','smithGuns');list.setAttribute('aria-label','Your guns')
  for(const k of guns){
   const b=button('gun'+k,'smithGun'+(k===g?' on':''),null,()=>{topic.gun=k;redraw()})
   b.setAttribute('aria-pressed',String(k===g))
   if(kitPhotos['gun'+k]){const i=make('img');i.alt='';i.draggable=false;i.src=kitPhotos['gun'+k];b.append(i)}
   const [have,all]=count(k)
   b.append(make('b','',gunCards[k].name),make('small','',have+' of '+all));list.append(b)
  }

  const view=make('div','smithView'),src=photo(g)
  if(src){const i=make('img');i.alt=gunCards[g].name;i.draggable=false;i.src=src;view.append(i)}
  view.append(make('h3','',gunCards[g].name))

  const tabs=make('div','smithTabs');tabs.setAttribute('role','tablist')
  for(const [t,name] of [['parts','Parts'],['tune','Tune-ups']]){
   const b=button('tab-'+t,'smithTab'+(topic.tab===t?' on':''),name,()=>{topic.tab=t;redraw()})
   b.setAttribute('role','tab');b.setAttribute('aria-selected',String(topic.tab===t));tabs.append(b)
  }

  const cards=make('div','smithCards'+(topic.tab==='tune'?' tune':''))
  if(topic.tab==='parts')for(const [p,part] of Object.entries(PARTS)){
   const fits=part.guns.includes(g),own=owns(g,p),on=fitted(g,p),short=part.price-Economy.cash
   const c=make('article','smithCard'+(on?' on':'')+(fits?'':' off'))
   const pic=make('div','smithIcon');pic.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+ICON[p]+'</svg>'
   const why=fits?'':NOFIT(g,p)
   c.append(pic,make('h4','',part.name),make('p','',fits?part.about(g):why==='Built in'?'This gun already has one.':'Nothing like it fits this gun.'))
   if(!fits)c.append(make('div','smithState',why))
   else if(own){
    c.append(make('div','smithState',on?'✓ On your gun':'Off, still yours'))
    c.append(button(p,on?'ghost':'go',on?'Take off':'Put on',()=>{toggle(g,p);redraw()}))
   }else{
    const b=button(p,'go',short>0?'$'+part.price+'  ·  need $'+short+' more':'Buy  $'+part.price,()=>{if(buy(g,p))redraw()})
    b.disabled=short>0;c.append(b)
   }
   cards.append(c)
  }
  else for(const [k,t] of Object.entries(TUNES)){
   const n=level(g,k),done=n>=MAX,price=done?0:tunePrice(g,k),short=price-Economy.cash
   const c=make('article','smithCard tuneCard'+(n?' on':''))
   const h=make('h4','',t.name),lv=make('span','smithPips',pips(n));lv.setAttribute('aria-label','Level '+n+' of '+MAX);h.append(lv)
   c.append(h,make('p','',n?t.about(g,n):'Stock.'))
   if(done)c.append(make('div','smithState','✓ Fully tuned'))
   else{
    c.append(make('div','smithState','Next: '+t.about(g,n+1).replace(/\.$/,'')))
    const b=button('up-'+k,'go',short>0?'$'+price+' · need $'+short:'Buy  $'+price,()=>{if(tune(g,k))redraw()})
    b.disabled=short>0;c.append(b)
   }
   cards.append(c)
  }
  const main=make('div','smithMain');main.append(view,tabs,cards)
  const body=make('div','smithBody');body.append(list,main)
  const foot=make('footer','smithFoot');foot.append(button('talk','ghost','Just talk',talk),button('done','ghost','Done',leave))
  sheet.replaceChildren(top,body,foot)
  if(held)[...sheet.querySelectorAll('button')].find(b=>b.dataset.smith===held&&!b.disabled)?.focus({preventScroll:true})
 }
 function reset(){profile=blank();apply()}
 // Parts and tune-ups travel inside the saved game. A part is 1 when fitted and
 // 0 when owned but taken off; a tune-up is its level, 1 to 3. 2.17.0 saves
 // hold parts for the first four guns only and load as they are.
 function save(){
  const d={}
  for(const k in profile.own)d[k]=profile.on[k]===false?0:1
  for(const k in profile.lv)if(profile.lv[k]>0)d[k]=profile.lv[k]
  return d
 }
 function load(d){
  profile=blank()
  if(d&&typeof d==='object')for(const g of ALL){
   for(const p in PARTS){
    const k=id(g,p)
    if(PARTS[p].guns.includes(g)&&(d[k]===0||d[k]===1)){profile.own[k]=true;profile.on[k]=d[k]===1}
   }
   for(const t in TUNES){
    const k=id(g,t)
    if(Number.isInteger(d[k])&&d[k]>=1&&d[k]<=MAX)profile.lv[k]=d[k]
   }
  }
  apply()
 }
 function inspect(){return {own:profile.own,on:profile.on,lv:profile.lv,cap:propCapacity.slice(),wait:gunWait.slice(),reload:gunReload.slice(),kick:gunKick.slice(),art:!!art,scoped:scoped(),quiet:quiet()}}
 return {step,quiet,aimFov,shotSound,give,buy,tune,toggle,level,tunePrice,code,spare,count,label,isSmith,smithOf,shop,inspect,PARTS,TUNES,MAX,GUNS,SMITH,reset,save,load}
})()
