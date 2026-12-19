// Gunsmith: scopes, silencers and bigger magazines for each gun, sold by one
// resident in each town and fitted on the spot. Parts last for
// one game: a new game starts with plain guns, and a saved game brings back its
// own. Each one can be taken off again at the bench. The shop
// screen is one gun, three upgrades and one button on each.
const Gunsmith=(()=>{
 const GUNS=['Rifle','Pistol','SMG','Sniper']
 const PARTS={
  scope:{name:'Scope',price:120,guns:[0,1,2],about:()=>'Zooms in closer when you aim.'},
  silencer:{name:'Silencer',price:150,guns:[0,1,2,3],about:()=>'Nobody hears you shoot.'},
  mag:{name:'Bigger mag',price:90,guns:[0,1,2,3],about:g=>base[g]+' → '+bigMag(g)+' rounds before a reload.'}
 }
 const SMITH=[3,6] // Ivo in Mango Crossing, Kira in Orchid Flats
 const base=propCapacity.slice(),bigMag=g=>Math.round(base[g]*1.5)
 let profile={own:{},on:{}},art=null,scopeView=null,built=false

 // Older versions kept parts on the device for every game.
 try{localStorage.removeItem('canopy.gunsmith.v1')}catch{}
 const id=(g,p)=>g+':'+p
 const owns=(g,p)=>!!profile.own[id(g,p)]
 const fitted=(g,p)=>owns(g,p)&&profile.on[id(g,p)]!==false
 function gun(){return weapon===2&&!unarmed?propIndex:-1}
 function quiet(){const g=gun();return g>=0&&fitted(g,'silencer')}
 function scoped(){const g=gun();return g>=0&&g!==3&&fitted(g,'scope')&&zoom>.55&&state==='play'}
 function aimFov(){const g=gun();return g>=0&&g!==3&&fitted(g,'scope')?20:39}
 // Magazine size follows the fitted part. Rounds above the new size go back.
 function apply(){
  for(let g=0;g<4;g++){
   const cap=fitted(g,'mag')?bigMag(g):base[g]
   propCapacity[g]=cap
   if(g===propIndex){if(ammo>cap)ammo=cap}else if(propStock[g]>cap)propStock[g]=cap
  }
 }
 function give(g,p){profile.own[id(g,p)]=true;profile.on[id(g,p)]=true;apply()}
 function buy(g,p){
  const part=PARTS[p]
  if(owns(g,p)||Economy.cash<part.price)return false
  Economy.earn(-part.price);give(g,p)
  noise(2400,.1,.1);noise(900,.12,.14,.05);tone(300,520,.08,.1,.08)
  return true
 }
 function toggle(g,p){
  if(!owns(g,p))return
  profile.on[id(g,p)]=!fitted(g,p);apply();clack()
 }
 // Muffled crack used in place of the full report.
 function shotSound(){
  const gun=gunTone[propIndex]
  noise(2900*gun,.2,.07);noise(700*gun,.16,.12,.008);tone(240*gun,90,.12,.08,0,0,'triangle');noise(5200,.05,.05,.03)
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
  const s=1/f.scale,black=std(0x16181a,{roughness:.45,metalness:.6}),glass=std(0x0b1a22,{roughness:.1,metalness:.3,emissive:0x0a2733,emissiveIntensity:.4})
  const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),f.dir)
  const tube=(r,l,m,at)=>{const o=new T.Mesh(new T.CylinderGeometry(r*s,r*s,l*s,16),m);o.quaternion.copy(q);o.position.copy(at);o.userData.gunsmith=true;o.frustumCulled=false;return o}
  const out={}
  // Silencer: a long can that starts at the muzzle.
  {
   const len=[.15,.1,.13,.16][g],r=[.019,.016,.018,.021][g]
   const can=new T.Group()
   can.add(tube(r,len,black,f.front.clone().addScaledVector(f.dir,len*s/2)))
   can.add(tube(r*1.08,len*.08,black,f.front.clone().addScaledVector(f.dir,len*s*.06)))
   out.silencer=can
  }
  // Scope: a tube on two rings over the middle of the gun.
  if(g!==3){
   const len=[.17,.11,.15][g],r=[.019,.014,.017][g],y=f.top+(g===0?.012:.028)*s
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
   out.scope=sc
  }
  // Extended magazine: a long box hanging under the middle of the gun.
  {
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
  art=[partsFor(rig,0),...[1,2,3].map(g=>viewModels[g]&&partsFor(viewModels[g],g))]
  const css=document.createElement('style')
  css.textContent='#gsScope{position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(circle at 50% 50%,#0000 0 31vh,#000 31.4vh);transition:opacity .08s}'+
   '#gsScope:before,#gsScope:after{content:"";position:absolute;left:50%;top:50%;background:#000c}'+
   '#gsScope:before{width:62vh;height:1.5px;transform:translate(-50%,-50%)}#gsScope:after{height:62vh;width:1.5px;transform:translate(-50%,-50%)}'
  document.head.appendChild(css)
  scopeView=document.createElement('div');scopeView.id='gsScope';scopeView.style.opacity=0;document.body.appendChild(scopeView)
 }
 function step(){
  if(!built){built=true;apply()}
  if(!art&&rig.children.length&&viewModels[3])build()
  if(!art)return
  for(let g=0;g<4;g++){const a=art[g];if(!a)continue;for(const p in a)a[p].visible=fitted(g,p)}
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
   const o=gunSubject(g)
   for(const c of [...o.children])if(c.name.startsWith('gs:')||g===0&&parts.includes('scope')&&c.isGroup&&c.children.some(m=>m.renderOrder===4))c.removeFromParent()
   for(const p of parts)if(art?.[g]?.[p]){const c=art[g][p].clone();c.visible=true;o.add(c)}
   photoGun(key,o,960,460);photos.set(key,kitPhotos[key]||kitPhotos['gun'+g]||'');delete kitPhotos[key]
  }
  return photos.get(key)
 }
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
 // Draws the whole shop into the talk panel's sheet.
 function shop(sheet,topic,{who,talk,leave}){
  const guns=GUNS.map((_,k)=>k).filter(Arsenal.has)
  if(!guns.includes(topic.gun))topic.gun=guns.includes(propIndex)?propIndex:guns[0]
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
   const fits=Object.keys(PARTS).filter(p=>PARTS[p].guns.includes(k))
   b.append(make('b','',gunCards[k].name),make('small','',fits.filter(p=>owns(k,p)).length+' of '+fits.length));list.append(b)
  }
  if(Arsenal.list().some(k=>k>3))list.append(make('p','smithNote','Other guns you found can’t be upgraded.'))

  const view=make('div','smithView'),src=photo(g)
  if(src){const i=make('img');i.alt=gunCards[g].name;i.draggable=false;i.src=src;view.append(i)}
  view.append(make('h3','',gunCards[g].name))

  const cards=make('div','smithCards')
  for(const [p,part] of Object.entries(PARTS)){
   const fits=part.guns.includes(g),own=owns(g,p),on=fitted(g,p),short=part.price-Economy.cash
   const c=make('article','smithCard'+(on?' on':''))
   const pic=make('div','smithIcon');pic.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+ICON[p]+'</svg>'
   c.append(pic,make('h4','',part.name),make('p','',fits?part.about(g):'This gun already has one.'))
   if(!fits)c.append(make('div','smithState','Built in'))
   else if(own){
    c.append(make('div','smithState',on?'✓ On your gun':'Off, still yours'))
    c.append(button(p,on?'ghost':'go',on?'Take off':'Put on',()=>{toggle(g,p);redraw()}))
   }else{
    const b=button(p,'go',short>0?'$'+part.price+'  ·  need $'+short+' more':'Buy  $'+part.price,()=>{if(buy(g,p))redraw()})
    b.disabled=short>0;c.append(b)
   }
   cards.append(c)
  }
  const main=make('div','smithMain');main.append(view,cards)
  const body=make('div','smithBody');body.append(list,main)
  const foot=make('footer','smithFoot');foot.append(button('talk','ghost','Just talk',talk),button('done','ghost','Done',leave))
  sheet.replaceChildren(top,body,foot)
  if(held)[...sheet.querySelectorAll('button')].find(b=>b.dataset.smith===held&&!b.disabled)?.focus({preventScroll:true})
 }
 function reset(){profile={own:{},on:{}};apply()}
 // Parts travel inside the saved game: 1 is fitted, 0 is owned but taken off.
 function save(){
  const d={}
  for(const k in profile.own)d[k]=profile.on[k]===false?0:1
  return d
 }
 function load(d){
  profile={own:{},on:{}}
  if(d&&typeof d==='object')for(let g=0;g<4;g++)for(const p in PARTS){
   const k=id(g,p)
   if(PARTS[p].guns.includes(g)&&(d[k]===0||d[k]===1)){profile.own[k]=true;profile.on[k]=d[k]===1}
  }
  apply()
 }
 function inspect(){return {own:profile.own,on:profile.on,cap:propCapacity.slice(),art:!!art,scoped:scoped(),quiet:quiet()}}
 return {step,quiet,aimFov,shotSound,give,buy,toggle,isSmith,smithOf,shop,inspect,PARTS,GUNS,SMITH,reset,save,load}
})()
