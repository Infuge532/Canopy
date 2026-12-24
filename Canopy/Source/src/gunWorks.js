// GunWorks: modern firearm modelling for Canopy (2.24, rebuilt 2.26). Every
// found long gun, the issued AR-07 and the sniper are built here from real
// proportions. Since 2.26 the parts are made the way the real ones are: the
// handguards are hollow with slots cut through to the barrel, receivers are
// milled with pockets and an open ejection port that shows the bolt carrier,
// brakes and flash hiders have real ports, optics have turned, knurled bodies
// and curved glass, and every sight stands on the rail it is clamped to. All
// original designs; no real maker's marks. Frame and units are Arsenal's:
// metres, -Z is the muzzle, y is the bore line.
const GunWorks=(()=>{
 // Height of the rail's top face over the bore, by receiver: optics clamp here.
 const RAIL={ar:.0302,battle:.034,lmg:.051,ak:.034,smg:.0262,bolt:.0302,shotgun:.0322,bullpup:.0362,launcher:.034,classic:.024,lever:.024}
 // Each archetype keeps the hand anchors the old bench used, so the hands and
 // sight line in gunHold still fit: grip front at z .155, trigger at z .12,
 // magwell between z 0 and .06, receiver from z -.08 to .22.
 // Where the top of the rail is, and how far over it an optic's line sits.
 const railTop=s=>(s.y??.036)+(s.slab?RAIL.ar:RAIL[s.kind||'ar']??.0302),OPTIC=.0338
 // How much lower than a rifle's the bottom of each fore-end hangs.
 const BELLY={ak:-.006,bolt:-.014,shotgun:-.0205,classic:-.0115,lever:-.0115,bullpup:-.0105,lmg:-.0055,launcher:-.0055,battle:-.0005}
 function build(k,s){
  if(s.alias)k.alias(s.alias)
  // A sight picked in the Loadout stands at its own height over this gun's rail.
  if(s.refit&&!(s.top==='irons'&&['ak','classic','lever','shotgun'].includes(s.kind)))s={...s,sightAt:railTop(s)+OPTIC}
  k.g.userData.sightAt=s.sightAt
  const y=s.y??.036,kind=s.kind||'ar',glow=!!s.glow,W=s.wide||1
  const metal=glow?s.m:(s.m==='brass'?'blue':s.m),furn=s.f,acc=s.a
  const b=.0088*(s.bore||1),tip=-s.len,hand=s.hand,shotgun=(s.bore||1)>=1.4&&kind!=='launcher'
  const aim=(s.sightAt??.1)-y // height of the sight line over the bore
  const body=kind==='classic'||kind==='lever'?'blue':metal
  // ---------------------------------------------------------------- barrel
  // k.as names the part being made, for the Loadout screen's parts view.
  k.as('Barrel');barrel(k,s,y,b*(s.fat||1),tip,hand,shotgun,glow?metal:s.barrel||'blue')
  k.as({brake:'Muzzle brake',comp:'Compensator',supp:'Suppressor',spear:'Harpoon',maw:'Launcher mouth',choke:'Choke',duck:'Duckbill'}[s.tip]||(s.tip&&s.tip!=='hider'?'Muzzle':'Flash hider'));muzzle(k,s,y,b,tip,shotgun)
  // ---------------------------------------------------------------- fore-end
  const fore=kind==='shotgun'?s.semi?'Fore-end':'Pump':kind==='classic'||kind==='lever'?'Fore-end':'Handguard'
  k.as(fore)
  if(kind==='ar'||kind==='battle'||kind==='lmg')mlok(k,s,y,hand,W,glow?acc:null,kind)
  else if(kind==='ak')akGuard(k,s,y,hand)
  else if(kind==='smg')smgGuard(k,s,y,Math.min(hand,tip+.055))
  else if(kind==='bolt')chassisGuard(k,s,y,hand)
  else if(kind==='shotgun')pumpGuard(k,s,y,hand,b)
  else if(kind==='bullpup')bullGuard(k,s,y,hand)
  else if(kind==='launcher')mlok(k,{...s,hg:s.hg||'solid'},y,hand,W,glow?acc:null,kind)
  else woodGuard(k,s,y,hand,b)
  if(s.mag==='tube'){
   k.as('Magazine tube');const r=b*(shotgun?.95:1.05),yy=y-(shotgun?.026:.024),e=tip+.07+(s.tube||0)
   k.lathe(body,[[0,-.06],[r,-.06],[r,e+.012],[0,e+.012]],yy,0,28)
   // The cap: a knurled band, a domed nose with a sling stud.
   k.gear(body,r*1.13,26,e-.004,e+.012,yy,0,.07);k.lathe(body,[[0,e-.004],[r*1.06,e-.004],[r*1.04,e-.009],[r*.7,e-.0125],[0,e-.0135]],yy,0,28)
   k.box(body,0,(y+yy)/2,e+.03,.012,y-yy,.012,.002);for(const q of [-1,1])k.screw(q*.0064,(y+yy)/2,e+.03,q,.002)
  }
  // ---------------------------------------------------------------- receiver
  k.as('Receiver');const mark=({ar:arReceiver,battle:battleReceiver,lmg:lmgReceiver,ak:akReceiver,smg:s.slab?arReceiver:smgReceiver,bolt:boltReceiver,shotgun:shotgunReceiver,classic:classicReceiver,lever:classicReceiver,bullpup:bullReceiver,launcher:battleReceiver}[kind]||arReceiver)(k,s,y,W,glow)
  // ---------------------------------------------------------------- magazine
  // 2.25: the magazine is its own part, so a reload can take it out.
  {const mg=k.part('mag');k.into(mg);if(s.mag==='drum'||s.mag==='core')k.as(s.mag==='drum'?'Drum magazine':'Core');magazine(k,s,y,W,glow);k.into();Object.assign(k.g.userData,{magKind:s.mag,kind,boreY:y,boreR:b})}
  // ---------------------------------------------------------------- trigger, grip
  const carved=kind==='classic'||kind==='lever'||s.stock==='wood'&&kind!=='ak'
  if(!carved){
   k.as('Trigger');trigger(k,y,glow?s.m:'black',s.trig);k.as('Grip')
   if(s.gripWood&&!s.gripType)akGrip(k,y);else grip(k,y,glow?s.gripCol||s.m:kind==='bullpup'?furn:furn==='wood'||furn==='dark'||furn==='tape'?'black':furn,glow,s.gripType)
  }else{const d=kind==='shotgun'?.05:.038;k.as('Trigger').guard('blue',.08,.165,y-d,.034);k.side('blue',F([[.072,y-d+.004],[.172,y-d+.004],[.172,y-d-.002],[.072,y-d-.002]],.0015),.0155,0,.001);k.trigger(.12,y-d-.002)}
  if(s.lever){k.as('Lever').wire('brass',[[0,y-.036,.05],[0,y-.07,.07],[0,y-.078,.12],[0,y-.1,.17],[0,y-.1,.215],[0,y-.07,.215],[0,y-.044,.18]],.0042,40);k.pin('steel',.0036,.034,y-.03,.056,0,16)}
  // ---------------------------------------------------------------- stock
  k.as('Stock');stock(k,s,y,glow)
  // ---------------------------------------------------------------- sights
  k.as({holo:'Holo sight',reflex:'Red dot sight',red:'Red dot sight',scope:'Long-range scope',lpvo:'Scope',prism:'Combat scope'}[s.top]||'Iron sights');sights(k,s,y,aim,glow,b,tip)
  // ---------------------------------------------------------------- kit
  // Foregrips go where the support hand holds the gun (gunHold), not by the muzzle.
  const held=s.holdZ??hand+.08,kitCol=glow?s.m:furn==='fde'?'fde':furn==='od'?'od':'black'
  const low=y+(BELLY[kind]||0),onRail=['ar','battle','launcher','bolt','bullpup'].includes(kind)||s.slab
  // On a pump gun the foregrip rides on the pump.
  const pump=k.g.userData.pump;if(pump)k.into(pump)
  k.as('Foregrip');if(s.under==='afg')afg(k,low,held-.035,kitCol)
  if(s.under==='vfg')vertical(k,low,held-.07,kitCol)
  if(s.under==='stub')stub(k,low,held,kitCol)
  if(pump)k.into()
  // Lights and lasers: on the top rail, or clamped to the side where there is none.
  const side=shotgun||kind==='classic'||kind==='lever',sz=side?hand-.06:hand+.03
  k.as('Weapon light');if(s.light){light(k,y,sz,glow?acc:null);if(side)sideClamp(k,y,sz,b)}
  k.as('Laser');if(s.laser??(s.top==='scope'||s.top==='lpvo')){if(onRail)laser(k,y,hand,glow?s.m:'black');else{sideLaser(k,y,sz,glow?s.m:'black');if(side)sideClamp(k,y,sz,b)}}
  k.as('Bipod');if(s.bipod)bipod(k,low+(kind==='bolt'?.014:0),hand,glow?s.m:'black')
  if(s.shield){
   // Vented heat shield over the barrel, on two bands.
   k.as('Heat shield');const r=b+.0072,z0=tip+.09,z1=-.075,n=Math.round((z1-z0)/.034);for(const a of [-.32,.42,PI/2,PI-.42,PI+.32])k.sector('blue',r-.0013,r,a-.13,a+.13,z0,z1,y,0,.0003)
   for(let i=0;i<=n;i++){const z=z0+i*(z1-z0-.011)/n;k.sector('blue',r-.0013,r+.0002,-.45,PI+.45,z,z+.011,y,0,.0003)}
   for(const z of [z0+.004,z1-.009]){k.sector('blue',b*.98,r+.0012,-.6,PI+.6,z,z+.006,y,0,.0005);for(const q of [-1,1])k.screw(q*(r+.0012),y-.004,z+.003,q,.002)}
  }
  if(s.skin){
   // Viper Camp's marks: a snakeskin wrap, a strip of red cloth on the barrel.
   k.as(fore).run('scale',[[-.0185,.0085],[-.0222,-.004],[-.0215,-.0165],[-.0145,-.0278],[.0145,-.0278],[.0215,-.0165],[.0222,-.004],[.0185,.0085]],-.225,-.13,y-.003,.001);for(const z of [-.2275,-.1325])k.run('tape',[[-.0188,.0088],[-.0226,-.004],[-.0219,-.0167],[-.0148,-.0282],[.0148,-.0282],[.0219,-.0167],[.0226,-.004],[.0188,.0088]],z,z+.005,y-.003,.001)
   k.as('Barrel');for(let i=0;i<3;i++)k.sector('red',b*.95,b*1.32+.0004*i,0,TAU,-.442+i*.0062,-.4345+i*.0062,y,0,.001);for(const [q,l,d] of [[.006,.068,.004],[.0095,.05,-.006]]){const o=k.side('red',F([[-.441,y-.004],[-.425,y-.004],[-.418+d,y-l],[-.427+d,y-l+.009],[-.44+d,y-l-.006]],.002),.0012,q,.0003);void o}
  }
  k.as(fore);if(s.wrap)for(let i=0;i<5;i++){const o=k.run('tape',[[-.0135,.0235],[-.0232,.0115],[-.0232,-.0145],[-.0118,-.0275],[.0118,-.0275],[.0232,-.0145],[.0232,.0115],[.0135,.0235]],-.0078,.0078,0,.0022);o.position.set(0,y,s.wrap+i*.0128);o.rotation.x=.1*(i%2?1:-1);o.rotation.y=.06*(i%3-1)}
  k.as('Shell holder');if(s.shells)saddle(k,y,W,glow?'hullGreen':'hull')
  k.as('Receiver')
  if(!glow){
   const cal=s.cal||(shotgun?'12 GA':s.top==='scope'?'.308 WIN':(s.bore||1)>1.1?'7.62x39':kind==='smg'?'9x19 MM':'5.56 MM')
   const [mx,my,mz,mw,mh]=mark||[-.0133*W,y-.026,.03,.06,.011]
   k.mark('CANOPY ARMS CO.\n'+(s.name||'').toUpperCase()+'  '+cal,mx,my,mz,mw,mh)
  }
  if(glow)glowLines(k,s,y,W)
  return k.g
 }
 // A rounded slot as a loop of points: centre, length, height, corner, lean.
 function slot(cx,cy,l,h,r=h/2,lean=0,n=2){
  const o=[],a=l/2-r,b=h/2-r
  for(const [sx,sy,t0] of [[1,1,0],[-1,1,PI/2],[-1,-1,PI],[1,-1,PI*1.5]])for(let i=0;i<=n;i++){const t=t0+i/n*PI/2,py=sy*b+r*sin(t);o.push([cx+sx*a+r*cos(t)+py*lean,cy+py])}
  return o
 }
 const hex=(cx,cy,r)=>Array.from({length:6},(_,i)=>[cx+r*cos(i*PI/3),cy+r*sin(i*PI/3)])
 // A collar round an axis across the gun, from x0 to x1.
 function cup(k,m,ri,ro,x0,x1,yy,z){const w=abs(x1-x0),o=k.sector(m,ri,ro,0,TAU,-w/2,w/2);o.rotation.y=PI/2;o.position.set((x0+x1)/2,yy,z);return o}
 // Pins, plain or with a hollow head, flush with a side face at x.
 function pins(k,x,list,r=.0032,mat='steel'){
  for(const [z,yy,rr=r] of list)for(const q of [-1,1]){k.pin(mat,rr,.0016,yy,z,q*(x+.0002),18);k.pin('bore',rr*.45,.0004,yy,z,q*(x+.0011),12)}
 }

 // ================================================================== barrel
 // Turned steel with real steps: a heavy chamber end, the gas block and its
 // tube, a shoulder and threads behind the muzzle device. Bolt guns are fluted.
 function barrel(k,s,y,b,tip,hand,shotgun,m){
  const kind=s.kind||'ar'
  if(shotgun||kind==='classic'||kind==='lever'){
   k.lathe(m,[[0,tip],[b*.94,tip],[b,tip+.0012],[b,-.12],[b*1.16,-.09],[b*1.16,-.04],[0,-.04]],y,0,32)
   k.lathe('bore',[[b*.8,tip-.0002],[b*.78,tip+.02],[0,tip+.02]],y,0,24);k.hole(b*.78,tip-.0004,y);return
  }
  if(kind==='launcher'){k.tube(m,b,tip,-.06,y,0,b,32);k.hole(b*.82,tip,y);return}
  const far=s.tip?tip:tip+.0,mid=hand-.02
  k.lathe(m,[[0,far],[b*.82,far],[b*.86,far+.001],[b*.86,far+.018],[b*1.0,far+.02],[b,mid],[b*1.12,mid+.006],[b*1.12,-.1],[b*1.45,-.085],[b*1.45,-.04],[0,-.04]],y,0,32)
  k.hole(b*.48,tip,y)
  if(kind==='bolt'){const z1=mid-.02,z0=Math.max(tip+.05,z1-.3);if(z1-z0>.05)k.flute(m,b*1.18,6,b*.26,z0,z1,y);return}
  if(kind==='smg'||kind==='bullpup'||kind==='ak')return
  // Gas block and tube, seen through the handguard's slots.
  const gz=hand+.034;k.box(m,0,y+.004,gz,b*2.7,b*3,.022,.002);k.tube('steel',.0026,gz,-.06,y+.0145,0,.0026,12);k.gear('steel',.0148,16,-.072,-.06,y,0,.1)
 }
 // ================================================================== barrel ends
 function muzzle(k,s,y,b,tip,shotgun){
  const t=s.tip,dev=s.glow?s.m:s.dev||'blue'
  if(!t&&shotgun)return
  if(t==='choke'){ // a long knurled tube screwed into the end of the barrel
   k.lathe(dev,[[b*.7,tip-.046],[b*.98,tip-.046],[b*1.06,tip-.0445],[b*1.06,tip-.004],[b*.98,tip],[b*.7,tip]],y,0,32);k.gear('steel',b*1.1,26,tip-.0445,tip-.031,y,0,.07);for(let i=0;i<3;i++)k.sector('gold',b*1.04,b*1.075,0,TAU,tip-.026+i*.005,tip-.0245+i*.005,y,0,.0003);k.hole(b*.68,tip-.0455,y);return}
  if(t==='duck'){ // a flattened spreader: two lips and an open slot between them
   k.lathe(dev,[[b*.7,tip-.016],[b*1.12,tip-.016],[b*1.18,tip-.014],[b*1.18,tip+.008],[b*.7,tip+.008]],y,0,30)
   for(const u of [-1,1])k.side(dev,F([[tip-.012,y+u*b*.35],[tip-.058,y+u*b*.62],[tip-.058,y+u*b*.92],[tip-.012,y+u*b*1.12]],.002),b*2.9,0,.0022)
   for(const q of [-1,1])k.box(dev,q*b*1.38,y,tip-.034,.0034,b*1.1,.044,.0012);k.box('bore',0,y,tip-.0575,b*2.3,b*1.1,.001,.0002);return}
  if(!t||t==='hider'){prongHider(k,y,b,tip,dev);return}
  if(t==='brake'){brake(k,y,b,tip,dev,s.glow?s.a:null,s.big||1);return}
  if(t==='comp'){
   // A three-port compensator: rings of a tube with the gaps open upward.
   const r=b*1.5
   k.lathe(dev,[[b*.5,tip+.006],[r*.96,tip+.006],[r,tip+.004],[r,tip-.006],[b*.5,tip-.006]],y,0,28)
   for(let i=0;i<4;i++){const z=tip-.006-i*.0115;k.sector(dev,b*.72,r,0,TAU,z-.0045-(i===3?.002:0),z,y,0,.0004)}
   k.sector(dev,b*.72,r,PI+.5,TAU-.5,tip-.046,tip-.004,y);for(const a of [0,PI])k.sector(dev,b*.9,r*.99,a-.24,a+.24,tip-.044,tip-.004,y)
   k.hole(b*.5,tip-.004,y);k.gear(dev,r*1.01,14,tip+.0005,tip+.005,y,0,.09)
   return
  }
  if(t==='supp'){can(k,y,b,tip,!shotgun,s.glow?s.m:'black',shotgun?1.32:1);return}
  // Legendary and mythic heads: the shapes of 2.22, on properly turned bodies.
  if(t==='fat'){
   const r=b*1.95,f=s.glow?s.f:'blue';k.lathe(f,[[b*.8,tip-.022],[r*.9,tip-.022],[r,tip-.019],[r,tip+.088],[r*.86,tip+.1],[b*1.05,tip+.104],[0,tip+.104]],y,0,36);k.hole(b*.8,tip-.018,y)
   for(let i=0;i<4;i++){k.sector(s.glow?s.a:'worn',r*.97,r*1.04,0,TAU,tip+i*.022,tip+.006+i*.022,y,0,.0006)}
   for(let i=0;i<5;i++){const a=i*TAU/5+PI/2,o=k.box('bore',r*.93*cos(a),y+r*.93*sin(a),tip-.0215,.0045,.0045,.004,.0008);o.rotation.z=a}
  }
  if(t==='coil'){for(let i=0;i<7;i++)k.gear(i%2?s.f:s.a,.0185+.001*i,i%2?18:36,tip-.001+i*.026,tip+.005+i*.026,y,0,i%2?.1:.02);for(const q of [-1,1])k.side(s.m,F([[tip-.05,y+.003],[tip+.12,y+.02],[tip+.12,y-.016],[tip-.02,y-.008]],.003),.006,q*.023,.0015,[slot(tip+.07,y+.001,.05,.01)]);k.lathe(s.m,[[b*.6,tip-.03],[b*1.3,tip-.03],[b*1.5,tip-.026],[b*1.5,tip+.165],[b*1.1,tip+.175],[0,tip+.175]],y,0,28);k.hole(b*.6,tip-.03,y)}
  if(t==='spear'){k.lathe('steel',[[0,tip-.176],[.0004,tip-.175],[.0125,tip-.1],[.0105,tip-.09],[.0045,tip-.084],[.0045,tip+.06],[0,tip+.06]],y,0,5);k.tube('steel',.0044,tip-.09,tip+.06,y,0,.0044,20);for(const q of [-1,1]){const o=k.side('steel',[[tip-.09,y],[tip-.05,y+.001],[tip-.048,y+.012]],.0022,q*.004,.0005);o.rotation.z=q*-.9;o.position.set(q*.004+y*Math.sin(q*-.9),y-y*Math.cos(.9),0)}k.ring('tape',.014,.004,y-.032,tip+.2);k.gear('worn',.018,24,-.013,.013,y-.032,tip+.2,.08,'x')}
  if(t==='crown'){k.lathe(s.f,[[b*.7,tip-.012],[b*1.7,tip-.012],[b*1.9,tip-.008],[b*1.9,tip+.03],[b*1.5,tip+.036],[0,tip+.036]],y,0,32);k.hole(b*.7,tip-.012,y);k.sector(s.f,b*2.1,b*2.5,0,TAU,tip+.016,tip+.023,y,0,.0008);for(let i=0;i<7;i++){const a=i*TAU/7+PI/2,o=k.box(i%2?s.a:s.f,b*2.3*cos(a),y+b*2.3*sin(a),tip-.004,.0035,.0045,.05,.0012);o.rotation.z=a}}
  if(t==='triple'){for(let i=0;i<3;i++){const a=i*TAU/3+PI/2,x=.017*cos(a),q=y+.017*sin(a);k.lathe(s.m,[[b*.6,tip-.03],[b*.8,tip-.03],[b*.86,tip-.028],[b*.86,tip+.14],[0,tip+.14]],q,x,24);k.hole(b*.6,tip-.03,q,x);k.sector(s.a,b*.86,b*1.0,0,TAU,tip-.022,tip-.018,q,x)}k.sector(s.m,.02,.0305,0,TAU,tip+.05,tip+.062,y);k.sector(s.m,.02,.0305,0,TAU,tip+.128,tip+.142,y)}
  // Dragonbreath: an open jaw with brass fangs, lit from the throat.
  if(t==='dragon'){
   k.lathe(s.m,[[b*1.05,tip-.02],[.0235,tip-.02],[.0245,tip-.017],[.0215,tip+.02],[.0185,tip+.05],[.0165,tip+.06],[0,tip+.06]],y,0,36);k.lathe('bore',[[b*1.08,tip-.0198],[b*.86,tip+.03],[0,tip+.03]],y,0,28)
   k.sector(s.a,b*.98,b*1.12,0,TAU,tip-.0225,tip-.0185,y);k.sector('brass',.0195,.0232,0,TAU,tip+.034,tip+.044,y,0,.0008)
   for(const u of [-1,1]){k.side(s.m,F([[tip+.045,y+u*.012],[tip+.006,y+u*.0265],[tip-.034,y+u*.0275],[tip-.066,y+u*.0195],[tip-.058,y+u*.0145],[tip-.018,y+u*.0135]],.004),.0335,0,.0062);for(const q of [-1,1])for(let i=0;i<2;i++){const o=k.lathe('brass',[[0,0],[.0026,.001],[.0004,.0125],[0,.0125]],0,0,8);o.position.set(q*.0092,y+u*.0158,tip-.052+i*.021);o.rotation.x=u*PI/2}}
   for(const q of [-1,1])k.side('brass',F([[tip-.004,y+.004],[tip+.03,y+.013],[tip+.052,y+.021],[tip+.028,y+.006]],.002),.0035,q*.0225,.001)
   return
  }
  // Wraith: rings of light carried on three thin rods round the barrel.
  if(t==='halo'){
   const z1=s.hand-.012,n=5;k.lathe(s.m,[[b*.6,tip-.05],[b*1.1,tip-.05],[b*1.25,tip-.047],[b*1.25,tip-.006],[b*1.1,tip],[0,tip]],y,0,30);k.hole(b*.6,tip-.0495,y)
   for(let i=0;i<n;i++){const z=tip+.02+i*(z1-tip-.03)/(n-1);k.sector(s.a,.0168,.0186,0,TAU,z-.0016,z+.0016,y,0,.0006);k.sector(s.m,.0186,.0216,0,TAU,z-.0042,z+.0042,y,0,.0012)}
   for(let i=0;i<3;i++){const a=PI/2+i*TAU/3;k.tube(s.m,.0024,tip+.014,z1+.008,y+.0212*sin(a),.0212*cos(a),.0024,10)}
   return
  }
  // Leviathan: a ceramic shroud pierced along its length, rings of light in the gaps.
  if(t==='shroud'){
   k.lathe(s.m,[[b*.8,tip-.075],[.0155,tip-.075],[.0178,tip-.071],[.0178,tip-.058],[b*.8,tip-.058]],y,0,36)
   for(let i=0;i<3;i++){const z=tip-.052+i*.036;k.lathe(s.m,[[.0142,z],[.0172,z],[.0178,z+.002],[.0178,z+.0245],[.0172,z+.0265],[.0142,z+.0265],[.0142,z]],y,0,36);k.sector(s.a,.0128,.0158,0,TAU,z+.0275,z+.0345,y,0,.0006)}
   k.tube('black',b*1.25,tip-.07,tip+.07,y,0,b*1.25,24);k.lathe(s.m,[[0,tip+.056],[.0178,tip+.056],[.0178,tip+.064],[.013,tip+.078],[0,tip+.078]],y,0,36);k.hole(b*.8,tip-.0745,y);return
  }
  if(t==='star'){k.sector(s.a,.0215,.0265,0,TAU,tip+.026,tip+.034,y);for(let i=0;i<5;i++){const a=i*TAU/5+PI/2,o=k.box(i%2?s.f:s.a,.034*cos(a),y+.034*sin(a),tip+.03,.007,.024,.012,.002);o.rotation.z=a-PI/2}k.lathe(s.m,[[b*.6,tip-.01],[b*1.1,tip-.01],[b*1.25,tip-.006],[b*1.25,tip+.05],[0,tip+.05]],y,0,32);k.hole(b*.6,tip-.01,y)}
  if(t==='lantern'){k.tube(s.a,.011,tip+.015,tip+.075,y);for(let i=0;i<6;i++){const a=i*TAU/6+PI/6;k.tube(s.f,.0018,tip+.008,tip+.082,y+.0165*sin(a),.0165*cos(a),.0018,8)}for(const z of [tip+.004,tip+.08])k.sector(s.f,b,.0195,0,TAU,z,z+.006,y,0,.0008);k.lathe(s.f,[[b*.7,tip-.012],[b*1.2,tip-.012],[.0185,tip+.004],[0,tip+.004]],y,0,28);k.hole(b*.7,tip-.012,y)}
  if(t==='maw'){k.lathe(s.m,[[.026,tip-.034],[.034,tip-.034],[.0365,tip-.03],[.0365,tip-.012],[.034,tip-.006],[.025,tip+.066],[.02,tip+.072],[0,tip+.072]],y,0,40);k.lathe('bore',[[.0262,tip-.0338],[.02,tip+.03],[0,tip+.03]],y,0,32);k.sector(s.a,.0255,.029,0,TAU,tip-.0365,tip-.0335,y);k.sector(s.a,.0275,.0295,0,TAU,tip+.036,tip+.04,y);for(let i=0;i<3;i++){const a=i*TAU/3+PI/2,o=k.box('ceramic',.036*cos(a),y+.036*sin(a),tip,.012,.008,.1,.003);o.rotation.z=a-PI/2}}
 }
 // Two-chamber brake: four walls with real side windows and vents on top.
 function brake(k,y,b,tip,m,acc,big=1){
  const r=b*1.55*big,L=.052*big,z0=tip-L,z1=tip+.001,c=r*.52
  const side=[slot(tip-L*.68,0,L*.3,r*1.02,.0012),slot(tip-L*.28,0,L*.3,r*1.02,.0012)]
  for(const q of [-1,1]){k.plate(m,z0,z1,[q*r,-c],[q*r,c],b*.42,side,y);k.plate(m,z0,z1,[q*r,c],[q*c,r],b*.42,[],y);k.plate(m,z0,z1,[q*r,-c],[q*c,-r],b*.42,[],y)}
  k.plate(m,z0,z1,[-c,r],[c,r],b*.42,[0,1,2,3].map(i=>slot(tip-L*.8+i*L*.2,0,.0032,c*1.1,.0012)),y);k.plate(m,z0,z1,[-c,-r],[c,-r],b*.42,[],y)
  for(const f of [.02,.47,.94])k.sector(m,b*.62,r*1.0,PI/4,PI/4+TAU-.001,tip-L*f-(f>.9?.004:.0045),tip-L*f+(f>.9?0:.0005),y,0,.0003)
  k.hole(b*.6,tip-.004,y);k.gear(m,b*1.42,16,tip+.001,tip+.007,y,0,.1)
  if(acc)for(const q of [-1,1])k.box(acc,q*r*1.004,y-c*.98,(z0+z1)/2,.001,.0016,L*.86,.0004)
 }
 // Three open prongs on a turned base.
 function prongHider(k,y,b,tip,mat='blue'){
  const r=b*1.42
  k.lathe(mat,[[b*.6,tip+.012],[r*.96,tip+.012],[r,tip+.0108],[r,tip-.012],[r*.95,tip-.0135],[b*.62,tip-.0135]],y,0,30)
  k.gear(mat,r*1.05,12,tip+.0015,tip+.0085,y,0,.12)
  for(let i=0;i<3;i++){const a=PI/2+PI/3+i*TAU/3;k.sector(mat,b*.7,r*.96,a-.78,a+.78,tip-.05,tip-.012,y,0,.0007)}
  k.hole(b*.6,tip-.011,y)
 }
 // A modern suppressor: a splined mount, a long can with a stepped, fluted front.
 function can(k,y,b,tip,label=true,m='black',big=1){
  const r=.0175*big
  k.lathe(m,[[b*.6,tip+.012],[r*.8,tip+.012],[r*.92,tip+.009],[r,tip+.004],[r,tip-.008],[b*.6,tip-.008]],y,0,40)
  k.gear(m,r*1.03,28,tip-.021,tip-.0085,y,0,.05)
  k.lathe(m,[[b*.7,tip-.0215],[r*.985,tip-.0215],[r,tip-.0225],[r,tip-.126],[r*.965,tip-.1275],[r*.965,tip-.131],[r,tip-.1325],[r,tip-.152],[r*.95,tip-.156],[r*.8,tip-.157],[r*.8,tip-.166],[r*.74,tip-.169],[b*.75,tip-.17]],y,0,40)
  for(let i=0;i<8;i++){const a=i*TAU/8+.2,o=k.box('bore',r*.8*cos(a),y+r*.8*sin(a),tip-.1625,.0016,.0024,.006,.0004);o.rotation.z=a}
  k.lathe('bore',[[b*.75,tip-.1702],[b*.7,tip-.15],[0,tip-.15]],y,0,24)
  if(label)k.mark('CNP  S-45\n5.56  QD',-r-.0003,y,tip-.08,.05,.011)
 }

 // ================================================================== fore-ends
 // Free-float handguard: eight walls round an open middle, so the barrel, the
 // gas tube and the light behind show through the slots. hg picks the pattern:
 // mlok (long slots), hex (honeycomb), rib (raked cuts), quad (rails), solid.
 function mlok(k,s,y,hand,W,acc,kind){
  const f=s.f==='wood'||s.f==='dark'||s.f==='worn'&&kind==='lmg'?(s.f==='worn'?'worn':'black'):s.f,r=kind==='lmg'||kind==='launcher'?1.2:1,hg=s.hg||'mlok'
  const hx=.0212*W*r,top=.0215*W*r,bot=-.0252*W*r,sh=.0098*W*r,lo=-.0128*W*r,tx=.0118*W*r,bx=.0102*W*r,z0=hand,z1=-.064,t=hg==='solid'?.0045:.0032
  const len=z1-z0,row=(gap,make,a=.02,e=.012)=>{const n=Math.max(1,Math.floor((len-a-e)/gap)),o=[];for(let i=0;i<n;i++)o.push(...[].concat(make(z0+a+gap/2+i*gap,i)));return o}
  const H=sh-lo
  const cuts={mlok:{side:()=>row(.042,z=>[slot(z,.0004,.032,.0072,.0034)]),up:()=>row(.028,z=>[slot(z,0,.017,.0052)]),low:()=>row(.042,z=>[slot(z,0,.032,.0066,.003)]),bot:()=>row(.042,z=>[slot(z,0,.032,.0068,.0032)])},
   hex:{side:()=>row(.0195,z=>[hex(z,.0052,.0052),hex(z+.00975,-.0052,.0052)]),up:()=>row(.0195,z=>[hex(z,0,.0042)]),low:()=>row(.0195,z=>[hex(z,0,.0044)]),bot:()=>row(.0195,z=>[hex(z,0,.005)])},
   rib:{side:()=>row(.026,z=>[slot(z,0,.0165,H*.7,.003,.55)]),up:()=>row(.026,z=>[slot(z,0,.0165,.0062,.003,.4)]),low:()=>row(.026,z=>[slot(z,0,.0165,.0066,.003,-.4)]),bot:()=>row(.042,z=>[slot(z,0,.032,.0066,.003)])},
   quad:{side:()=>[],up:()=>row(.0165,z=>[slot(z,0,.0105,.0055,.0027)]),low:()=>row(.0165,z=>[slot(z,0,.0105,.006,.003)]),bot:()=>[]},
   solid:{side:()=>[],up:()=>row(.03,z=>[slot(z,0,.02,.0045)]),low:()=>[],bot:()=>[]}}[hg]
  for(const q of [-1,1]){
   k.plate(f,z0,z1,[q*tx,top],[q*hx,sh],t,cuts.up(),y)
   k.plate(f,z0,z1,[q*hx,sh],[q*hx,lo],t,cuts.side(),y)
   k.plate(f,z0,z1,[q*hx,lo],[q*bx,bot],t,cuts.low(),y)
   if(hg==='quad')k.rail(z0+.004,z1-.004,hx+.0068,0,.0195*W,f,-q*PI/2,y-.0014)
   if(hg==='solid')for(let i=0;i<Math.floor(len/.019)-1;i++)k.box(f,q*(hx+.0004),y+(sh+lo)/2,z0+.022+i*.019,.0022,H*.86,.0098,.001)
   // The strip along the shoulder catches the light.
   if(acc)k.box(acc,q*(hx+.0002),y+sh-.0016,(z0+z1)/2,.0008,.0014,len-.03,.0004)
   k.screw(q*(hx+.0003),y+lo+.003,z1-.007,q,.0022)
  }
  k.plate(f,z0,z1,[-bx,bot],[bx,bot],t,cuts.bot(),y)
  if(hg==='quad')k.rail(z0+.004,z1-.004,-bot+.0068,0,.0195*W,f,PI,y)
  k.run(f,[[-tx,top-.004],[-tx,top],[tx,top],[tx,top-.004]],z0,z1,y,.0006)
  // The clamp ring where the guard meets the receiver.
  const sec=[[-tx,top],[-hx,sh],[-hx,lo],[-bx,bot],[bx,bot],[hx,lo],[hx,sh],[tx,top]].map(([a,c])=>[a*1.06,c*1.06])
  k.run(f,sec,z1-.002,-.0555,y,.0012)
  for(const q of [-1,1])for(const z of [-.0585])k.pin('steel',.0022,.0014,y+lo*.4,z,q*hx*1.062,12)
  const m=acc?s.m:kind==='launcher'?s.m:f==='fde'||f==='od'?f:'black'
  if(kind!=='lmg')k.rail(z0+.002,-.0575,(kind==='battle'||kind==='launcher'?RAIL.battle:RAIL.ar),0,.0205*W,m,0,y),k.box(m,0,y+((kind==='battle'||kind==='launcher'?RAIL.battle:RAIL.ar)+top)/2-.0035,(z0+z1)/2,.0135*W,Math.max(.002,(kind==='battle'||kind==='launcher'?RAIL.battle:RAIL.ar)-top-.005),len-.004,.0008)
  // QD sling socket low on the left.
  k.gear('steel',.0052,20,-hx-.0022,-hx+.0002,y-.003,-.082,.05,'x');k.pin('bore',.0033,.0006,y-.003,-.082,-hx-.0022,16)
 }
 function akGuard(k,s,y,hand){
  const f=s.f,z1=-.07,z0=Math.max(hand,-.31),b=.0088*(s.bore||1)
  // Lower handguard: carved, with the classic palm swell and finger grooves.
  const low=[[-.0175,.008],[-.0212,-.004],[-.0205,-.016],[-.014,-.0265],[.014,-.0265],[.0205,-.016],[.0212,-.004],[.0175,.008]]
  k.run(f,low,z0,z1,y-.003,.004)
  for(const q of [-1,1])k.side(f,F([[z0+.012,y-.006],[z1-.03,y-.006],[z1-.012,y-.014],[z1-.03,y-.021],[z0+.012,y-.021],[z0+.004,y-.014]],.005),.003,q*.0202,.0012)
  // Gas tube with its vents, and the upper guard over the barrel.
  k.tube('blue',.0074,z0-.066,z1+.01,y+.0195,0,.0074,20)
  for(let i=0;i<4;i++)for(const q of [-1,1])k.pin('bore',.0017,.0006,y+.0215,z0-.012-i*.011,q*.0073,10)
  k.run(f,[[-.0138,.006],[-.0145,-.003],[.0145,-.003],[.0138,.006],[.009,.012],[-.009,.012]],z0+.01,z1+.004,y+.019,.003)
  for(let i=0;i<3;i++)for(const q of [-1,1])k.box('bore',q*.0126,y+.0262,z0+.05+i*.05,.004,.0012,.026,.0005).rotation.z=-q*.95
  // Gas block, its cap and cleaning-rod lug; the front retainer.
  k.side('blue',F([[z0-.082,y-.012],[z0-.046,y-.012],[z0-.05,y+.012],[z0-.054,y+.0275],[z0-.072,y+.0275],[z0-.084,y+.006]],.003),.0185,0,.002)
  k.gear('blue',.0092,18,z0-.088,z0-.078,y+.0195,0,.08);k.box('blue',0,y-.004,z1+.008,.0265,.034,.014,.002);k.box('blue',0,y-.0035,z0-.003,.0275,.036,.009,.002)
  k.pin('steel',.0026,.0285,y-.006,z0-.003,0,12)
  k.tube('steel',.0021,-s.len+.075,z0,y-.0165,0,.0021,10)
  // Front sight post on its block, near the muzzle, with protective ears.
  const fz=-s.len+.075,h=(s.ironAt??s.sightAt??.1)-y
  k.lathe('blue',[[0,fz-.015],[b*1.5,fz-.015],[b*1.66,fz-.013],[b*1.66,fz+.013],[b*1.5,fz+.015],[0,fz+.015]],y,0,24)
  k.side('blue',F([[fz-.013,y+b],[fz-.007,y+h-.016],[fz+.007,y+h-.016],[fz+.013,y+b]],.002),.009,0,.0012,[slot(fz,y+h*.52,.0085,.01,.003)])
  for(const q of [-1,1])k.side('blue',F([[fz-.007,y+h-.022],[fz-.006,y+h+.001],[fz-.002,y+h+.004],[fz+.004,y+h+.002],[fz+.007,y+h-.022]],.002),.0024,q*.0068,.0007)
  k.post('blue',.0024,y+h-.018,y+h-.009,fz,0,12);k.post('steel',.0011,y+h-.01,y+h,fz,0,10)
  if(s.rail)k.rail(z0+.02,z1-.01,.032,0,.019,'black',0,y)
 }
 function smgGuard(k,s,y,hand){
  const f=s.f==='tape'?'black':s.f,z1=-.058,hx=.0212,t=.0034
  // A slim moulded shell with cooling slots; the cocking tube rides above it.
  const n=Math.max(1,Math.floor((z1-hand-.02)/.021)),row=(l,h,lean=0)=>Array.from({length:n},(_,i)=>slot(hand+.021+i*.021,0,l,h,Math.min(l,h)/2-.0002,lean))
  for(const q of [-1,1]){
   k.plate(f,hand,z1,[q*.0165,.0125],[q*hx,.004],t,[],y)
   k.plate(f,hand,z1,[q*hx,.004],[q*hx,-.0125],t,row(.0125,.0078,.35),y)
   k.plate(f,hand,z1,[q*hx,-.0125],[q*.0135,-.0235],t,row(.0125,.0055),y)
   if(s.glow)k.box(s.a,q*(hx+.0002),y+.0024,(hand+z1)/2,.0008,.0013,z1-hand-.012,.0004)
  }
  k.plate(f,hand,z1,[-.0135,-.0235],[.0135,-.0235],t,[],y);k.run(f,[[-.0165,.0085],[-.0165,.0125],[.0165,.0125],[.0165,.0085]],hand,z1,y,.0006)
  const sec=[[-.0165,.0125],[-hx,.004],[-hx,-.0125],[-.0135,-.0235],[.0135,-.0235],[hx,-.0125],[hx,.004],[.0165,.0125]].map(([a,c])=>[a*1.05,c*1.05])
  k.run(f,sec,hand-.002,hand+.006,y,.0012);k.run(f,sec,z1-.004,z1+.004,y,.0012)
  k.rail(hand+.01,z1-.004,.0296,0,.017,'black',PI,y)
  if(s.slab){k.rail(hand+.004,-.0575,RAIL.ar,0,.0195,s.glow?s.m:'black',0,y);k.box(s.glow?s.m:'black',0,y+.0175,(hand+z1)/2,.0135,.0125,z1-hand-.004,.001)}
  if(s.f==='tape')for(let i=0;i<Math.floor((z1-hand-.03)/.0115);i++){const o=k.run('tape',sec.map(([a,c])=>[a*1.05,c*1.06]),-.0066,.0066,0,.0016);o.position.set(0,y,hand+.022+i*.0115);o.rotation.x=.12*(i%2?1:-1);o.rotation.y=.07*(i%3-1)}
 }
 function chassisGuard(k,s,y,hand){
  const f=s.f==='wood'||s.f==='dark'||s.glow?s.f:poly(s.f)
  if(f==='wood'||f==='dark'){
   // Sporter stock fore-end, carved round, with a dark nose cap and a stud.
   k.run(f,[[-.0165,.01],[-.0215,-.004],[-.0205,-.02],[-.012,-.031],[.012,-.031],[.0205,-.02],[.0215,-.004],[.0165,.01]],hand+.022,-.06,y-.004,.004)
   k.run('dark',[[-.0165,.01],[-.0215,-.004],[-.0205,-.02],[-.012,-.031],[.012,-.031],[.0205,-.02],[.0215,-.004],[.0165,.01]].map(p=>[p[0]*.98,p[1]*.98]),hand-.012,hand+.0235,y-.004,.006)
   for(const q of [-1,1])checker(k,'dark',q*.0205,y-.0135,hand+.09,.07,.013,q)
   k.post('steel',.0036,y-.0385,y-.033,hand+.05,0,14);k.ring('steel',.0062,.0011,y-.043,hand+.05)
   return
  }
  // Aluminium chassis fore-end: hollow, tall slots, an ARCA rail under it.
  const hx=.0238,t=.0036,n=Math.max(1,Math.floor((-.058-hand-.03)/.046)),z1=-.058
  const row=(l,h,r)=>Array.from({length:n},(_,i)=>slot(hand+.038+i*.046,0,l,h,r))
  for(const q of [-1,1]){
   k.plate(f,hand,z1,[q*.0165,.0205],[q*hx,.011],t,row(.03,.0058,.0028),y-.002)
   k.plate(f,hand,z1,[q*hx,.011],[q*hx,-.0205],t,row(.034,.0165,.005),y-.002)
   k.plate(f,hand,z1,[q*hx,-.0205],[q*.0165,-.0305],t,[],y-.002)
  }
  k.plate(f,hand,z1,[-.0165,-.0305],[.0165,-.0305],t,[],y-.002);k.run(f,[[-.0165,.0165],[-.0165,.0205],[.0165,.0205],[.0165,.0165]],hand,z1,y-.002,.0006)
  k.run('black',[[-.013,0],[-.0195,-.0045],[-.0195,-.007],[.0195,-.007],[.0195,-.0045],[.013,0]],hand+.004,z1-.004,y-.0325,.0008)
  for(let i=0;i<Math.floor((z1-hand-.03)/.012);i++)k.box('bore',0,y-.0397,hand+.02+i*.012,.03,.0006,.0022,.0002)
  const sec=[[-.0165,.0205],[-hx,.011],[-hx,-.0205],[-.0165,-.0305],[.0165,-.0305],[hx,-.0205],[hx,.011],[.0165,.0205]].map(([a,c])=>[a*1.045,c*1.045]);k.run(f,sec,z1-.005,z1+.004,y-.002,.0014)
  k.rail(hand+.002,-.0575,RAIL.bolt,0,.0205,s.glow?s.m:f==='od'?'od':'black',0,y);k.box(s.glow?s.m:f==='od'?'od':'black',0,y+.0205,(hand+z1)/2,.0145,.0065,z1-hand-.004,.001)
 }
 // Cut checkering: a field of fine crossed lines on carved wood or a panel.
 function checker(k,m,x,y,z,l,h,q){
  // Diamond lines at a fixed slant, each clipped to the panel.
  k.box(m,x,y,z,.0011,h,l,.0005)
  const L=l/2-.0012,H=h/2-.0012,t=Math.tan(.6),step=.0052
  for(const d of [-1,1])for(let c=-(L+H*t);c<=L+H*t;c+=step){
   const y0=max(-H,(-L-c)/t),y1=min(H,(L-c)/t);if(y1-y0<.002)continue
   const mid=(y0+y1)/2,o=k.box(m,x+q*.0007,y+mid,z+d*(c+mid*t),.0009,(y1-y0)/Math.cos(.6),.0015,.0002);o.rotation.x=d*.6
  }
 }
 function pumpGuard(k,s,y,hand,b){
  // The pump: an action bar on each side and a slide over the magazine tube.
  const p=k.part('pump'),f=s.f==='wood'||s.f==='dark'||s.glow?s.f:poly(s.f),z0=hand+.03,z1=hand+.2,yy=y-.022
  k.into(p)
  if(f==='wood'||f==='dark'){
   k.run(f,[[-.0185,.018],[-.0232,.004],[-.0215,-.013],[-.012,-.0215],[.012,-.0215],[.0215,-.013],[.0232,.004],[.0185,.018]],z0,z1,yy,.005)
   for(let i=0;i<11;i++)k.sector(f,.0195,.0238,PI*.96,TAU+PI*.04,z0+.024+i*.0125,z0+.031+i*.0125,yy,0,.0012)
   k.lathe('blue',[[b*.95,z0-.002],[.0185,z0-.002],[.019,z0],[.019,z0+.006],[b*.95,z0+.006]],yy-.003,0,28)
  }else{
   const sec=[[-.0185,.017],[-.0238,.005],[-.0225,-.012],[-.014,-.0215],[.014,-.0215],[.0225,-.012],[.0238,.005],[.0185,.017]]
   k.run(f,sec,z0,z1,yy,.003);k.run(f,sec.map(([a,c])=>[a*1.07,c*1.09]),z0-.004,z0+.012,yy,.003);k.run(f,sec.map(([a,c])=>[a*1.07,c*1.09]),z1-.012,z1+.004,yy,.003)
   for(let i=0;i<13;i++)k.run(f,sec.map(([a,c])=>[a*1.05,c*1.05]),z0+.0185+i*.0104,z0+.0245+i*.0104,yy,.0016)
   if(s.glow)for(const q of [-1,1])k.box(s.a,q*.0243,yy+.0045,(z0+z1)/2,.001,.0016,.15,.0004)
  }
  for(const q of [-1,1])k.box('steel',q*.0128,y-.012,z1+.05,.0022,.0065,.11,.0008)
  k.into()
 }
 function bullGuard(k,s,y,hand){
  const f=s.glow?s.f:poly(s.f),z1=-.03,hx=.0245,t=.0036
  const n=Math.max(1,Math.floor((z1-hand-.03)/.027)),row=(l,h,r,q=0)=>Array.from({length:n},(_,i)=>slot(hand+.03+i*.027,0,l,h,r,q))
  for(const q of [-1,1]){
   k.plate(f,hand,z1,[q*.0165,.0225],[q*hx,.009],t,row(.0165,.006,.0028),y)
   k.plate(f,hand,z1,[q*hx,.009],[q*hx,-.018],t,row(.0165,.0155,.004,.4),y)
   k.plate(f,hand,z1,[q*hx,-.018],[q*.015,-.034],t,[],y)
  }
  k.plate(f,hand,z1,[-.015,-.034],[.015,-.034],t,[],y);k.run(f,[[-.0165,.018],[-.0165,.0225],[.0165,.0225],[.0165,.018]],hand,z1,y,.0006)
  const sec=[[-.0165,.0225],[-hx,.009],[-hx,-.018],[-.015,-.034],[.015,-.034],[hx,-.018],[hx,.009],[.0165,.0225]].map(([a,c])=>[a*1.05,c*1.04]);k.run(f,sec,hand-.003,hand+.008,y,.002);k.run(f,sec,z1-.006,z1+.006,y,.002)
  for(let i=0;i<8;i++)k.box(f,0,y-.0345,hand+.026+i*.0145,.024,.002,.006,.0009)
  k.rail(hand+.004,-.035,RAIL.bullpup,0,.0205,'black',0,y);k.box('black',0,y+.0265,(hand+z1)/2,.0145,.0075,z1-hand-.006,.001)
 }
 function woodGuard(k,s,y,hand,b){
  const f=s.f==='black'?'wood':s.f
  // Carved fore-end on the barrel, banded at both ends, with checkered flats.
  k.run(f,[[-.017,.0125],[-.0222,-.001],[-.021,-.018],[-.012,-.0285],[.012,-.0285],[.021,-.018],[.0222,-.001],[.017,.0125]],hand,-.07,y-.005,.004)
  for(const q of [-1,1])checker(k,'dark',q*.0212,y-.0145,(hand-.07)/2-.01,Math.min(.1,(-.07-hand)*.5),.014,q)
  for(const [z,w] of [[hand+.012,.009],[-.0745,.007]]){k.run('blue',[[-.0175,.0135],[-.0231,-.001],[-.0218,-.0185],[-.0125,-.0295],[.0125,-.0295],[.0218,-.0185],[.0231,-.001],[.0175,.0135]],z-w/2,z+w/2,y-.005,.0012);k.pin('steel',.0022,.047,y-.016,z,0,12)}
  k.ring('steel',.0075,.0013,y-.043,hand+.012).rotation.y=PI/2
 }
 const poly=f=>['wood','dark','tape','worn','blue'].includes(f)?'black':f

 // ================================================================== receivers
 // Upper and lower, split at the pivot line. The upper is a real section with
 // the right wall cut open at the port: the bolt carrier slides behind it.
 // Right: port door on its hinge, forward assist, deflector, magazine release.
 // Left: bolt catch, selector with its markings. T-handle at the back.
 function arReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='brass'?'blue':s.m==='blue'||s.m==='black'?'anod':s.m,w=.026*W,hw=w/2,R=RAIL.ar
  const z0=-.0565,z1=.176,wall=.0042
  k.run(m,[[-hw,-.012],[-hw,.008],[-.0096,.0165],[.0096,.0165],[hw-wall,.0128],[hw-wall,-.012]],z0,z1,y,.0013)
  k.plate(m,z0,z1,[hw,-.012],[hw,.008],wall,[slot(.068,.0028,.054,.0118,.002)],y,.0009)
  k.plate(m,z0,z1,[hw,.008],[.0096,.0165],.003,[],y,.0007)
  // The bolt carrier behind the port, with its extractor and gas rings.
  k.box('bore',hw-wall+.0002,y+.0008,.068,.0006,.0114,.053,.0002)
  const ch=k.part('bolt');k.into(ch)
  k.tube('steel',.0098,.043,.0925,y+.0006,hw-wall-.0076,.0098,28);k.box('steel',hw-wall+.0021,y+.0028,.05,.0012,.003,.0125,.0006);for(let i=0;i<3;i++)k.box('bore',hw-wall+.0021,y-.0008,.066+i*.006,.0006,.0072,.0014,.0002);k.into()
  // Port door, open: a thin stamped plate on a sprung hinge rod.
  k.side(m,F([[.041,y-.0195],[.095,y-.0195],[.095,y-.0095],[.041,y-.0095]],.0024),.0011,hw+.0024,.0004);k.side(m,F([[.046,y-.017],[.09,y-.017],[.09,y-.0125],[.046,y-.0125]],.0018),.0008,hw+.0032,.0003)
  k.tube('steel',.0011,.036,.1,y-.0088,hw+.0016,.0011,10);for(let i=0;i<7;i++)k.sector('steel',.0010,.0018,0,TAU,.0605+i*.0022,.0617+i*.0022,y-.0088,hw+.0016,.0001);k.pin('steel',.0014,.0022,y-.0145,.093,hw+.0034,10)
  // Deflector and forward assist: a sloped boss with a serrated plunger.
  k.side(m,F([[.099,y+.0005],[.117,y+.0005],[.117,y+.0125],[.108,y+.0125]],.0022),.0062,hw+.0018,.0018)
  {const o=k.lathe(m,[[0,-.018],[.0052,-.016],[.0064,-.008],[.0064,.006],[.0055,.0075],[0,.0075]],0,0,24);o.position.set(hw+.0048,y+.0025,.143);o.rotation.y=.36;const c=k.gear('steel',.0057,18,.0076,.0125,0,0,.12);c.position.copy(o.position).add(new T.Vector3(.0036,0,.0098));c.rotation.y=.36}
  // A raised fence and a milled line along each flat; lightening scallops.
  for(const q of [-1,1]){k.box(m,q*(hw+.0002),y-.0095,q>0?-.013:.045,.0012,.0032,q>0?.075:.2,.0006);k.screw(q*(hw+.0002),y+.0015,-.046,q,.002)}
  k.side(m,F([[-.03,y-.004],[.1,y-.004],[.106,y+.0045],[-.024,y+.0045]],.002),.0012,-hw-.0003,.0005)
  k.box(m,0,y+(R+.0165)/2-.0032,.0585,.0145,.0078,.228,.0008);k.rail(-.0555,.1735,y+R,0,.0205*W,m)
  // Charging handle: a wide T with serrated latches, over the stock tube.
  k.run(m,[[-.0088,-.0045],[-.0088,.0035],[.0088,.0035],[.0088,-.0045]],.172,.19,y+.0205,.001)
  k.side(m,F([[.186,y+.0155],[.1985,y+.0155],[.2005,y+.02],[.1985,y+.0245],[.186,y+.0245]],.002),.031,0,.0014)
  for(const q of [-1,1]){k.side(m,F([[.184,y+.0165],[.2015,y+.0165],[.2035,y+.02],[.2015,y+.0238],[.184,y+.0238]],.002),.0085,q*.0178,.0012);for(let i=0;i<5;i++)k.box('bore',q*.0222,y+.0202,.1862+i*.003,.0008,.0062,.0011,.0002)}
  // Lower: forged shape with a flared well, milled pockets, a raised fence
  // round the magazine release.
  const lw=w*.985,lh=lw/2
  const low=F([[-.036,y-.012],[.172,y-.012],[.179,y-.0155],[.179,y-.033],[.17,y-.044],[.134,y-.044],[.122,y-.04],[.0625,y-.04],[.0605,y-.046],[.0545,y-.0605],[-.0185,y-.0605],[-.0245,y-.05],[-.036,y-.034]],.003)
  k.body(m,low,lw,{r:.0013,deep:.0017,both:[F([[-.0205,y-.0195],[.046,y-.0195],[.0475,y-.0365],[.0435,y-.0505],[-.0125,y-.0505],[-.0205,y-.0385]],.0035)],
   left:[F([[.0725,y-.0205],[.1265,y-.0205],[.1265,y-.0345],[.0725,y-.0345]],.003)],right:[F([[.082,y-.0205],[.1295,y-.0205],[.1295,y-.0345],[.082,y-.0345]],.003)]})
  k.side(m,F([[-.0215,y-.0565],[.0575,y-.0565],[.0565,y-.0625],[-.0205,y-.0625]],.002),lw*1.13,0,.0016)
  for(const q of [-1,1])for(let i=0;i<4;i++)k.box(m,q*(lh-.0008),y-.0265-i*.0062,.0145,.0011,.0022,.052-.003*i,.0007)
  pins(k,lh,[[-.0285,y-.0235,.0042],[.1605,y-.0205,.0042],[.1035,y-.0275,.0028],[.1235,y-.0275,.0028]])
  for(const q of [-1,1])for(const [z,yy] of [[-.0285,y-.0235],[.1605,y-.0205]])cup(k,m,.0044,.0066,q*(lh-.0004),q*(lh+.0008),yy,z)
  // Left: bolt catch, selector.
  const xl=-lh
  k.side('blue',F([[.0535,y-.0155],[.0675,y-.0155],[.0675,y-.024],[.0635,y-.0345],[.0545,y-.0345]],.002),.0024,xl-.0009,.0009);for(let i=0;i<4;i++)k.box('bore',xl-.0022,y-.0172-i*.0019,.0605,.0004,.0008,.0105,.0002)
  k.pin('steel',.0014,.003,y-.0275,.0592,xl-.0008,10)
  selector(k,m,xl,y-.0235,.1405,-1);selector(k,m,-xl,y-.0235,.1405,1)
  // Right: magazine release in its fence.
  cup(k,m,.0058,.0079,lh-.0004,lh+.0018,y-.0335,.0655)
  k.gear('blue',.005,16,lh-.001,lh+.0028,y-.0335,.0655,.1,'x');k.pin('bore',.0019,.0005,y-.0335,.0655,lh+.0029,12)
  // Rear: receiver extension and its castle nut.
  if(s.stock!=='bull'&&s.stock!=='collapsible'&&s.stock!=='skeleton'){k.lathe('blue',[[0,.174],[.0172,.174],[.0172,.18],[.016,.182],[.016,.201],[0,.201]],y-.006,0,28);k.gear('blue',.0182,8,.183,.19,y-.006,0,.1)}
  return [xl+.0008,y-.0275,.0995,.0465,.0085]
 }
 // A selector drum with its lever, and the safe / fire marks round it.
 function selector(k,m,x,y,z,q){
  k.pin(m,.0066,.0022,y,z,x+q*.0008,24);k.pin('steel',.0022,.0006,y,z,x+q*.0021,12)
  const o=k.side(m,F([[-.0165,-.0024],[.003,-.0034],[.0045,0],[.003,.0034],[-.0165,.0024]],.0018),.0026,0,.0008);o.position.set(x+q*.0027,y,z);o.rotation.x=q<0?-.12:-.12
  for(const [a,c] of [[2.95,'steel'],[2.05,'glowRed']])k.box(c,x+q*.0001,y+.0112*sin(a),z+.0112*cos(a),.0005,.0017,.0017,.0002)
 }
 // Battle rifle: a tall extruded upper with slots along the side for the
 // reciprocating handle, a long rail, and a polymer lower.
 function battleReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='blue'||s.m==='black'?(s.f==='fde'?'fde':'anod'):s.m,w=.0305*W,hw=w/2,f=glow?s.f:poly(s.f),R=RAIL.battle,z0=-.0565,z1=.188,wall=.005
  k.run(m,[[-hw+wall,-.0145],[-hw+wall,.0165],[-.0105,.0215],[.0105,.0215],[hw-wall,.0165],[hw-wall,-.0145]],z0,z1,y,.0014)
  k.plate(m,z0,z1,[hw,-.0145],[hw,.0125],wall,[slot(.07,.0022,.062,.0136,.0022),slot(-.02,.0065,.045,.0045)],y,.0009)
  k.plate(m,z0,z1,[-hw,-.0145],[-hw,.0125],wall,[slot(.045,.0075,.17,.0056),slot(.13,-.0055,.05,.0052,.0022),slot(.02,-.0055,.09,.0052,.0022)],y,.0009)
  for(const q of [-1,1])k.plate(m,z0,z1,[q*hw,.0125],[q*.0105,.0215],.0036,[],y,.0008)
  k.box('bore',hw-wall+.0002,y,.05,.0005,.022,.12,.0002);k.box('bore',-hw+wall-.0002,y,.05,.0005,.024,.2,.0002)
  k.box(m,0,y+(R+.0215)/2-.0032,.066,.0145,.0072,.24,.0008);k.rail(-.0555,.187,y+R,0,.0205*W,m)
  const ch=k.part('bolt');k.into(ch)
  k.tube('steel',.0104,.04,.1,y,hw-wall-.008,.0104,28);k.box('steel',-hw+wall-.0012,y+.0062,.0,.0012,.0042,.06,.0004)
  k.lathe('black',[[0,0],[.0038,.0005],[.0046,.003],[.0046,.0105],[.0066,.0125],[.0066,.0185],[.0052,.0205],[0,.0205]],0,0,20).rotation.y=-PI/2;{const o=ch.children.at(-1);o.position.set(-hw+.002,y+.0062,-.008)};k.into()
  // Deflector behind the port.
  k.side(m,F([[.103,y-.0075],[.122,y-.0075],[.122,y+.0105],[.112,y+.0105]],.0025),.0056,hw+.0014,.0018)
  const lw=w*1.02,lh=lw/2
  k.body(f,F([[-.036,y-.0145],[.19,y-.0145],[.197,y-.03],[.19,y-.046],[.13,y-.046],[.12,y-.04],[.0725,y-.04],[.0695,y-.063],[-.0205,y-.063],[-.031,y-.04]],.004),lw,{r:.0016,deep:.0019,both:[F([[-.0165,y-.0225],[.057,y-.0225],[.056,y-.0535],[-.0105,y-.0535],[-.0175,y-.0385]],.004)],left:[F([[.0765,y-.022],[.125,y-.022],[.125,y-.0355],[.0765,y-.0355]],.003)],right:[F([[.082,y-.022],[.125,y-.022],[.125,y-.0355],[.082,y-.0355]],.003)]})
  for(const q of [-1,1])for(let i=0;i<4;i++){const o=k.box(f,q*(lh-.0008),y-.038,.0-.002+i*.0155,.0012,.0215,.0042,.0008);o.rotation.x=.25}
  k.side(f,F([[-.0235,y-.059],[.0725,y-.059],[.0715,y-.0655],[-.0225,y-.0655]],.0022),lw*1.12,0,.0018)
  pins(k,lh,[[.165,y-.0245,.004],[-.0265,y-.0245,.004],[.1035,y-.029,.0028]])
  selector(k,m,-lh,y-.025,.142,-1);selector(k,m,lh,y-.025,.142,1)
  k.side('blue',F([[.0605,y-.018],[.074,y-.018],[.073,y-.031],[.0625,y-.031]],.002),.0022,-lh-.0008,.0008);k.gear('blue',.0052,16,lh-.001,lh+.0026,y-.0335,.0725,.1,'x')
  if(!['collapsible','skeleton','bull'].includes(s.stock)){k.lathe('blue',[[0,.186],[.0168,.186],[.0168,.2],[0,.2]],y-.006,0,28)}
  return [-lh+.001,y-.0288,.101,.044,.009]
 }
 // Machine gun: a riveted box receiver, a feed cover that opens, the tray and
 // its belt guide on the left, a barrel with a carry handle and heat shield.
 function lmgReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='black'?'blue':s.m,w=.042*W,hw=w/2
  k.body(m,F([[-.08,y+.022],[-.072,y+.026],[.2,y+.026],[.21,y+.014],[.21,y-.04],[.13,y-.046],[-.08,y-.044]],.003),w,{r:.0016,deep:.0016,
   left:[F([[-.066,y-.002],[.03,y-.002],[.03,y-.017],[-.066,y-.017]],.003),F([[.052,y+.012],[.17,y+.012],[.182,y+.002],[.182,y-.016],[.052,y-.016]],.004)],
   right:[F([[.034,y+.009],[.104,y+.009],[.104,y-.012],[.034,y-.012]],.003),slot(-.022,y-.0025,.08,.0065),F([[.122,y+.012],[.172,y+.012],[.182,y+.004],[.182,y-.02],[.122,y-.02]],.004)]})
  // Rolled rails along the bottom edge, and rows of rivets.
  for(const q of [-1,1]){k.box(m,q*(hw+.0004),y-.0275,.062,.0022,.0045,.268,.0009);for(let i=0;i<9;i++)k.pin(m,.0022,.0016,y-.0365,-.066+i*.0305,q*(hw+.0004),12)}
  k.box('bore',hw-.0014,y-.0015,.069,.0006,.02,.068,.0003);k.side(m,F([[.032,y-.0145],[.106,y-.0145],[.106,y-.0245],[.032,y-.0245]],.002),.0014,hw+.0026,.0005)
  // Feed cover: domed, ribbed, hinged at the front, with a latch at the back.
  const cover=k.part('belt');k.into(cover);k.as('Feed cover')
  k.run(m,[[-hw*.95,.0],[-hw*.95,.007],[-hw*.66,.0152],[hw*.66,.0152],[hw*.95,.007],[hw*.95,.0]],-.036,.128,y+.0262,.0018)
  for(const q of [-1,1])for(let i=0;i<5;i++)k.box(m,q*hw*.93,y+.0312,-.018+i*.028,.0022,.005,.018,.0009)
  k.box(m,0,y+.0425,.046,.0145,.0062,.158,.0008);k.rail(-.032,.124,y+RAIL.lmg,0,.0205,m);k.into()
  k.pin('steel',.0036,w*.99,y+.0295,-.04,0,18);k.side(m,F([[.13,y+.026],[.147,y+.026],[.144,y+.037],[.131,y+.0395]],.002),w*.5,0,.0014);for(let i=0;i<4;i++)k.box('bore',0,y+.0385-i*.0006,.1325+i*.003,w*.42,.0006,.0012,.0002)
  // Feed tray lip and the belt guide.
  k.side('steel',F([[-.018,y+.0195],[.05,y+.0195],[.05,y+.0245],[-.018,y+.0245]],.0015),.016,-hw-.004,.0012);for(const z of [-.017,.049])k.box('steel',-hw-.0045,y+.0255,z,.015,.008,.003,.0008)
  // Carry handle, folded to the left over the barrel join.
  k.as('Carry handle');k.gear(m,.0152,14,-.094,-.081,y,0,.09);k.wire(m,[[0,y+.014,-.088],[-.006,y+.045,-.092],[-.008,y+.062,-.1],[-.008,y+.065,-.118]],.0038,16);k.lathe('black',[[0,-.178],[.0068,-.177],[.0078,-.17],[.007,-.15],[.0078,-.13],[.0068,-.114],[0,-.113]],y+.066,-.008,20)
  k.as('Receiver')
  const ch=k.part('bolt');k.into(ch);k.box('steel',hw-.0018,y-.0015,.069,.0016,.0145,.05,.0006);k.box('steel',hw+.003,y-.0025,-.022,.008,.005,.012,.0012);k.gear('black',.0062,14,hw+.006,hw+.02,y-.0025,-.022,.08,'x');k.into()
  pins(k,hw+.0002,[[.186,y-.012,.004],[-.066,y+.012,.0034]]);selector(k,m,-hw,y-.036,.142,-1)
  // Heat shield over the barrel ahead of the guard: a slotted, curved plate.
  k.as('Heat shield');if(!s.tip||s.tip==='brake'||s.tip==='hider'){const z1=s.hand-.006,z0=-s.len+.03;if(z1-z0>.06){for(const a of [.5,PI/2,PI-.5])k.sector(m,.0158,.0172,a-.12,a+.12,z0,z1,y,0,.0003);for(let i=0;i<=Math.floor((z1-z0)/.021);i++)k.sector(m,.0158,.0174,.38,PI-.38,z0+i*(z1-z0-.007)/Math.floor((z1-z0)/.021),z0+.007+i*(z1-z0-.007)/Math.floor((z1-z0)/.021),y,0,.0003)}}
  k.as('Receiver')
  return [-hw+.0012,y-.0025,.117,.062,.0135]
 }
 // Kalashnikov family: a stamped shell with dimples and rivets, a ribbed,
 // rounded dust cover, the long selector lever and an open port under it.
 function akReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='black'?'blue':s.m,w=.0315*W,hw=w/2,h=(s.ironAt??s.sightAt??.1)-y
  k.body(m,F([[-.07,y+.0125],[.196,y+.0125],[.206,y+.002],[.206,y-.04],[.062,y-.0445],[-.07,y-.0445]],.0025),w,{r:.0012,deep:.0014,both:[slot(.0205,y-.0225,.034,.0105,.004)],left:[slot(.13,y-.006,.088,.0048,.0022)],right:[]})
  // Dust cover with raised ribs, its rear catch button.
  const dome=[[-.0148,-.001],[-.0152,.008],[-.0118,.0162],[-.006,.0188],[.006,.0188],[.0118,.0162],[.0152,.008],[.0148,-.001]]
  k.run(m,dome,-.012,.203,y+.0115,.0014);for(let i=0;i<7;i++)k.run(m,dome.map(([a,c])=>[a*1.035,c>0?c*1.04:c]),.052+i*.0205,.0585+i*.0205,y+.0115,.0011)
  k.box('steel',0,y+.0215,.2045,.0085,.0075,.004,.0018)
  // Rear sight block, its leaf set up to the sight line, the notch.
  k.side(m,F([[-.074,y+.012],[-.009,y+.012],[-.009,y+.0265],[-.03,y+.0315],[-.066,y+.0315],[-.076,y+.0225]],.002),.0205,0,.0014)
  k.side('blue',F([[-.068,y+.0305],[-.0175,y+h-.0085],[-.0135,y+h+.0002],[-.0165,y+h+.0002],[-.022,y+h-.0055],[-.068,y+.0335]],.001),.0125,0,.0008);k.box('bore',0,y+h-.0014,-.0152,.0026,.0036,.0046,.0002)
  k.gear('steel',.0042,16,-.0092,.0092,y+(h+.031)/2,-.043,.1,'x')
  // Rivets.
  for(const q of [-1,1])for(const [z,yy,r=.0023] of [[-.052,y-.03],[-.052,y-.012],[-.034,y-.034],[.078,y-.034],[.098,y-.034],[.178,y-.012],[.178,y-.03],[.064,y-.012,.0028],[.112,y-.018,.0028]]){k.lathe('steel',[[0,0],[r,0],[r*.94,.0007],[r*.5,.0012],[0,.0013]],0,0,14).rotation.y=q*PI/2;const o=k.g.children.at(-1);o.position.set(q*(hw+.0001),yy,z)}
  // Port and carrier, the charging handle, the selector lever.
  k.box('bore',.0146,y+.0145,.064,.0022,.0112,.058,.0006)
  const ch=k.part('bolt');k.into(ch);k.box('steel',.0148,y+.0145,.074,.0034,.0092,.066,.0014);k.wire('steel',[[.0155,y+.0145,.046],[.0225,y+.015,.0445],[.0295,y+.0165,.046],[.0365,y+.0175,.0495]],.0037,14);mesh(ch,new T.SphereGeometry(.0043,14,10),M().steel,.0366,y+.0175,.0496);k.into()
  const xr=hw+.0012;k.side(m,F([[.046,y-.0005],[.07,y+.0045],[.188,y+.0045],[.196,y],[.188,y-.006],[.074,y-.0045],[.05,y-.0095]],.002),.0017,xr,.0006);k.box(m,xr+.0014,y-.0045,.05,.0026,.0085,.0065,.0009);k.pin('steel',.0048,.0022,y-.0008,.188,xr+.0006,18)
  k.side(m,F([[.0595,y-.0445],[.0665,y-.0445],[.0705,y-.0585],[.0655,y-.0615]],.0015),.0125,0,.001)
  if(s.siderail)k.side(m,F([[.05,y-.004],[.13,y-.004],[.13,y-.016],[.05,y-.016]],.002),.004,-hw-.0015,.0012)
  return [-hw+.0001,y-.022,.145,.05,.0125]
 }
 // Compact submachine gun: a tubular upper with a cocking tube over the barrel
 // and its knob in a slot, a moulded lower with a paddle release.
 function smgReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='black'||s.m==='blue'?'anod':s.m,f=glow?s.f:poly(s.f),w=.028*W,hw=w/2,R=RAIL.smg
  // Upper: a stamped tube with flats, opened at the port.
  const arc=(r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [r*cos(a),r*sin(a)]})
  const full=[...arc(.0162,-.45,PI+.45,22),[-hw,-.0165],[hw,-.0165]],cut=[...arc(.0162,.95,PI+.45,16),[-hw,-.0165],[hw,-.0165],[hw,-.0065],[.0085,-.0065],[.0085,.0105]]
  k.run(m,full,-.0565,.043,y+.002,.0011);k.run(m,cut,.0425,.0965,y+.002,.0002);k.run(m,full,.096,.174,y+.002,.0011)
  for(const z of [-.05,.1,.166])k.run(m,full.map(([a,c])=>[a*1.035,c*1.03]),z-.0035,z+.0035,y+.002,.001)
  for(const q of [-1,1])k.box(m,q*.0162,y+.0015,q<0?.03:.135,.0014,.0036,q<0?.13:.055,.0006)
  k.box('bore',.0088,y+.004,.0695,.0006,.0165,.053,.0002)
  // Cocking tube with a real slot, seen from the left.
  k.lathe(m,[[0,-.152],[.0062,-.152],[.0082,-.149],[.0082,-.138],[.0077,-.137],[.0077,-.05],[0,-.05]],y+.0212,0,24);k.box('bore',-.0074,y+.0225,-.095,.0012,.0042,.062,.0004)
  const ch=k.part('bolt');k.into(ch);k.tube('steel',.0092,.046,.095,y+.0036,.0022,.0092,26);k.box('steel',.0112,y+.0062,.052,.0012,.003,.011,.0004)
  k.as('Charging handle');k.lathe('black',[[0,0],[.0032,0],[.0032,.005],[.0056,.007],[.0056,.0125],[.0042,.0145],[0,.0145]],0,0,18).rotation.y=-PI/2;ch.children.at(-1).position.set(-.0062,y+.0225,-.112);k.into()
  k.box(m,0,y+R-.0085,.065,.0145,.006,.196,.0008);k.rail(-.03,.16,y+R,0,.0195,m)
  // Lower.
  const lh=hw*1.02
  k.body(f,F([[-.032,y-.0145],[.18,y-.0145],[.1855,y-.031],[.176,y-.0425],[.13,y-.0425],[.12,y-.04],[.0495,y-.04],[.0475,y-.052],[-.0105,y-.052],[-.0165,y-.0425],[-.032,y-.0345]],.0035),lh*2,{r:.0014,deep:.0017,both:[F([[-.007,y-.0215],[.036,y-.0215],[.036,y-.0455],[-.007,y-.0455]],.0035),F([[.0655,y-.021],[.126,y-.021],[.126,y-.0345],[.0655,y-.0345]],.0035)]})
  for(const q of [-1,1])for(let i=0;i<4;i++)k.box(f,q*(lh-.0007),y-.0255-i*.0054,.0145,.0011,.0022,.036,.0007)
  k.side(f,F([[-.0135,y-.0485],[.051,y-.0485],[.0505,y-.0545],[-.0128,y-.0545]],.002),lh*2.18,0,.0016)
  k.side('blue',F([[.0545,y-.0405],[.0585,y-.0405],[.0605,y-.0545],[.0565,y-.0565]],.0012),.014,0,.0008)
  pins(k,lh,[[.166,y-.0235,.0038],[-.024,y-.0245,.0038]]);selector(k,f,-lh,y-.0255,.1435,-1);selector(k,f,lh,y-.0255,.1435,1)
  if(!['collapsible','skeleton','bull','fold','wire'].includes(s.stock))k.lathe('blue',[[0,.172],[.0158,.172],[.0158,.2],[0,.2]],y-.004,0,26)
  return [-lh+.0009,y-.0278,.0958,.052,.0098]
 }
 // Precision bolt action: a round action bedded in its stock, cut open at the
 // port so the bolt body shows, a bolt with flutes and a big knob, a rail.
 function boltReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='brass'?'blue':s.m,f=glow?s.f:s.f==='wood'||s.f==='dark'?s.f:poly(s.f),wood=f==='wood'||f==='dark',r=.0162
  const arc=(a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [r*cos(a),r*sin(a)]})
  const full=arc(0,TAU*(27/28),27),cut=[...arc(1.12,PI*2-.5,22),[.0085,-.0065],[.0072,.0118]]
  k.run(m,full,-.0565,.03,y+.002,.0012);k.run(m,cut,.0295,.103,y+.002,.0002);k.run(m,full,.1025,.186,y+.002,.0012)
  k.sector(m,.0164,.0186,0,TAU,-.0605,-.054,y+.002,0,.0006)
  k.box('bore',.0068,y+.0028,.066,.0012,.0135,.072,.0003)
  k.box(m,0,y+RAIL.bolt-.0095,.047,.0148,.0092,.2,.001);k.rail(-.0555,.152,y+RAIL.bolt,0,.0205*W,glow?s.m:'black')
  for(const z of [-.04,-.012,.118,.142])k.pin('steel',.0021,.0156,y+RAIL.bolt-.0085,z,0,12)
  if(wood){
   k.side(f,[[-.07,y-.0035],[.18,y-.0035],[.19,y-.02],[.19,y-.044],[.06,y-.047],[-.07,y-.0365]],.0365,0,.008)
   k.side('blue',F([[-.004,y-.0435],[.072,y-.0435],[.072,y-.0485],[-.004,y-.0475]],.0015),.024,0,.0012)
  }else{
   const hw=.0188
   k.body(f,F([[-.0535,y-.003],[.2,y-.003],[.2055,y-.018],[.2055,y-.048],[.135,y-.05],[.12,y-.044],[.0745,y-.044],[.0715,y-.0515],[-.0115,y-.0515],[-.0535,y-.034]],.004),hw*2,{r:.0017,deep:.0016,both:[F([[-.036,y-.0115],[.052,y-.0115],[.052,y-.0265],[-.036,y-.0265]],.004),F([[.07,y-.0115],[.132,y-.0115],[.132,y-.036],[.07,y-.036]],.004)]})
   pins(k,hw,[[.172,y-.0165,.0034],[.061,y-.0195,.0026],[-.0445,y-.0195,.0026]],.003,'steel')
   for(const q of [-1,1])for(let i=0;i<3;i++){const o=k.box(f,q*(hw-.0009),y-.019,-.022+i*.024,.0016,.0145,.0042,.0008);o.rotation.x=.45}
  }
  // The bolt: fluted body in the port, shroud and cocking piece, handle and knob.
  const bolt=k.part('bolt');k.into(bolt)
  k.flute('steel',.0104,6,.0016,.036,.148,y+.002);k.lathe('steel',[[0,.03],[.0088,.03],[.0088,.036],[0,.036]],y+.002,0,22)
  k.lathe('blue',[[0,.186],[.0135,.186],[.0142,.189],[.0142,.198],[.0125,.206],[.0072,.211],[0,.212]],y+.002,0,28);k.tube('steel',.0036,.205,.217,y+.002,0,.0036,16)
  k.wire('steel',[[.0128,y,.158],[.024,y-.0025,.159],[.034,y-.0095,.1625],[.0415,y-.0165,.1665]],.0037,16)
  {const o=k.lathe('black',[[0,-.0125],[.0052,-.0125],[.0062,-.0105],[.0092,-.002],[.0098,.005],[.0086,.0112],[.005,.0142],[0,.0148]],0,0,24);o.position.set(.0468,y-.0222,.1685);o.rotation.set(0,PI/2,0);o.rotation.order='ZYX';o.rotation.z=-.75}
  k.into()
  k.side('blue',F([[.168,y+.0035],[.182,y+.0035],[.184,y+.0105],[.172,y+.0115]],.0015),.0022,.0172,.0007)
  return wood?[-.0166,y+.0048,.135,.044,.0085]:[-.0188+.0014,y-.0235,.101,.056,.0125]
 }
 function shotgunReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='black'?'anod':s.m,w=.0365*W,hw=w/2
  k.body(m,F([[-.0705,y+.0195],[.148,y+.0205],[.184,y+.009],[.196,y-.018],[.186,y-.05],[.02,y-.054],[-.0705,y-.046]],.004),w,{r:.0018,deep:.0024,right:[F([[.014,y+.013],[.084,y+.013],[.084,y-.0075],[.014,y-.0075]],.004)],left:[]})
  k.box('bore',hw-.0023,y+.0028,.049,.0005,.0195,.069,.0002);k.box('bore',0,y-.0542,.03,.022,.0014,.086,.001);k.side('steel',F([[-.008,y-.0535],[.062,y-.0535],[.062,y-.0555],[-.004,y-.0555]],.0006),.0145,0,.0004)
  k.box(m,0,y+RAIL.shotgun-.0085,.045,.0148,.0068,.214,.001);k.rail(-.0605,.15,y+RAIL.shotgun,0,.0205,m)
  // A milled line and a stepped shoulder along both flats.
  for(const q of [-1,1]){k.side(m,F([[-.062,y-.0225],[.172,y-.0225],[.178,y-.0285],[.172,y-.0345],[-.062,y-.0345]],.0025),.0014,q*(hw+.0002),.0006);k.screw(q*(hw+.0001),y+.008,-.056,q,.0024)}
  pins(k,hw+.0001,[[.1,y-.0425,.003],[.162,y-.041,.003]])
  k.gear('steel',.0042,14,hw-.001,hw+.0026,y-.0145,.026,.1,'x');k.side('steel',F([[.066,y-.045],[.084,y-.045],[.082,y-.051],[.068,y-.051]],.0015),.0024,-hw-.0006,.0008)
  const ch=k.part('bolt');k.into(ch);k.box('steel',hw-.0016,y+.0032,.05,.0022,.0162,.062,.0009);k.box('bore',hw-.0004,y+.0065,.035,.0003,.0035,.02,.0001);k.lathe('steel',[[0,0],[.0034,0],[.0034,.007],[.0048,.009],[.0048,.0135],[.0036,.015],[0,.015]],0,0,18).rotation.y=PI/2;ch.children.at(-1).position.set(hw-.001,y+.0022,.058);k.into()
  // A vented rib over the barrel, up to the sight.
  k.as('Barrel');if(s.kind==='shotgun'&&!s.glow||s.rib){const b=.0088*(s.bore||1),z0=-s.len+.004,z1=-.058,n=Math.max(4,Math.round((z1-z0)/.034));k.run('blue',[[-.0046,-.0012],[-.0052,.0012],[.0052,.0012],[.0046,-.0012]],z0,z1,y+b+.0062,.0004);for(let i=0;i<=n;i++)k.box('blue',0,y+b+.0022,z0+.006+i*(z1-z0-.012)/n,.0052,.0066,.009,.0009);for(let i=0;i<Math.floor((z1-z0)/.0062);i++)k.box('bore',0,y+b+.0075,z0+.004+i*.0062,.0072,.0003,.0011,.0001)}
  k.as('Receiver')
  return [-hw-.0002,y+.0055,.03,.085,.0148]
 }
 // Old walnut rifles and shotguns: a polished steel receiver on a wooden stock.
 function classicReceiver(k,s,y,W,glow){
  const m=s.m==='brass'?'brass':glow?s.m:'blue',w=.0315,hw=w/2
  k.body(m,F([[-.0705,y+.0165],[.02,y+.0165],[.03,y+.02],[.15,y+.02],[.182,y+.0125],[.198,y-.006],[.2,y-.036],[-.0705,y-.036]],.004),w,{r:.0022,deep:.002,right:[F([[.028,y+.0125],[.092,y+.0125],[.092,y-.003],[.028,y-.003]],.0035)]})
  k.box('bore',hw-.0019,y+.0048,.06,.0005,.0145,.062,.0002)
  // Border lines and a scroll panel cut into the flats.
  for(const q of [-1,1]){const x=q*(hw+.0001);for(const [z,yy,l] of [[.062,y-.0325,.25],[-.03,y+.013,.07]])k.box('bore',x,yy,z,.0003,.0005,l,.0001);k.side(m,F([[-.058,y-.0085],[.168,y-.0085],[.182,y-.0155],[.182,y-.0265],[-.058,y-.0265]],.004),.0012,x,.0005)}
  for(const q of [-1,1])for(const z of [-.046,.012,.152])k.screw(q*(hw+.0007),y-.0175,z,q,.0027)
  if(s.knob||s.lever){const h=k.part('hammer');k.into(h).side('blue',F([[-.004,0],[.001,.022],[.012,.0295],[.0175,.0275],[.0165,.0225],[.009,.017],[.008,0]],.0015),.0065,0,.0009);for(let i=0;i<4;i++)k.box('bore',0,.0288-i*.0008,.0115+i*.0015,.0066,.0006,.0006,.0001);h.position.set(0,y+.012,.17);k.into()}
  const ch=k.part('bolt');k.into(ch);k.box('steel',hw-.0012,y+.0048,.06,.0022,.012,.056,.0008);if(!s.lever){k.wire('steel',[[hw,y+.0055,.08],[hw+.01,y+.0065,.0805],[hw+.018,y+.0055,.083]],.0033,10);mesh(ch,new T.SphereGeometry(.0052,16,12),M().steel,hw+.0205,y+.0052,.0838)}k.into()
  if(s.lever)k.side(m,F([[.0,y-.014],[.03,y-.014],[.03,y-.026],[.0,y-.026]],.003),.0012,hw+.0006,.0005)
  return [-hw-.0008,y-.0172,.095,.062,.0125]
 }
 // Bullpup: one long moulded shell with its panel lines, the magazine well
 // behind the grip, the port by the cheek and a full-length rail.
 function bullReceiver(k,s,y,W,glow){
  const f=glow?s.m:poly(s.f),m=glow?s.f:'anod',w=.0385*W,hw=w/2
  k.body(f,F([[-.036,y+.023],[.27,y+.023],[.43,y+.015],[.44,y-.004],[.44,y-.104],[.4,y-.11],[.325,y-.098],[.316,y-.062],[.242,y-.062],[.236,y-.0445],[.2,y-.044],[.17,y-.04],[.08,y-.04],[.06,y-.034],[-.036,y-.034]],.008,4),w,{r:.0028,deep:.0024,
   both:[F([[.348,y-.03],[.424,y-.03],[.424,y-.092],[.4,y-.097],[.348,y-.086]],.007),F([[-.02,y+.0025],[.115,y+.0025],[.128,y-.0225],[-.02,y-.0225]],.005)],
   left:[F([[.15,y+.0105],[.3,y+.0105],[.3,y-.0245],[.17,y-.0245]],.006)],right:[F([[.262,y+.0125],[.33,y+.0125],[.33,y-.0085],[.262,y-.0085]],.004),F([[.15,y+.0105],[.246,y+.0105],[.246,y-.0245],[.17,y-.0245]],.006)]})
  for(const q of [-1,1])for(let i=0;i<5;i++){const o=k.box(f,q*(hw-.0015),y-.06,.358+i*.0135,.0022,.05,.0048,.0012);o.rotation.x=.22}
  k.box('bore',hw-.0022,y+.002,.296,.0006,.0195,.066,.0002);k.side(f,F([[.26,y+.0155],[.352,y+.0155],[.352,y+.0205],[.26,y+.0205]],.002),.003,hw+.0004,.001)
  k.box('black',0,y+RAIL.bullpup-.0095,.132,.0148,.0078,.33,.001);k.rail(-.034,.298,y+RAIL.bullpup,0,.0205,'black')
  const ch=k.part('bolt');k.into(ch);k.box('steel',hw-.0014,y+.0022,.296,.002,.0152,.06,.0008);k.lathe('black',[[0,0],[.004,0],[.004,.006],[.0062,.008],[.0062,.0145],[.0045,.0165],[0,.0165]],0,0,18).rotation.y=-PI/2;ch.children.at(-1).position.set(-hw+.003,y+.013,-.002);k.into()
  k.box('bore',-hw-.0001,y+.013,.036,.0006,.0052,.085,.0002)
  pins(k,hw,[[.14,y-.032,.0036],[.332,y-.024,.0036],[.05,y-.026,.003]]);selector(k,m,-hw,y-.0285,.114,-1)
  return [-hw+.0026,y-.01,.05,.066,.0135]
 }

 // ================================================================== magazines
 function magazine(k,s,y,W,glow){
  const mag=s.magCol||(glow?s.m:'black'),m=s.mag,mw=.0235*W
  // A curved body from two edge curves, with raised ribs across its flats.
  const curved=(col,front,back,w,ribs,o={})=>{
   k.body(col,[...front,...back.slice().reverse()],w,{r:.0014,deep:.0011,both:ribs,...o})
  }
  // A pocket that follows the curve: between depths u0 and u1, inset from both edges.
  const band=(at,u0,u1,e0,e1)=>{const l=[],n=u1-u0>.12?4:3;for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n,[a,b]=at(u),d=b[0]-a[0];l.push([a[0]+d*e0,a[1]+(b[1]-a[1])*e0])}for(let i=n;i>=0;i--){const u=u0+(u1-u0)*i/n,[a,b]=at(u),d=b[0]-a[0];l.push([a[0]+d*(1-e1),a[1]+(b[1]-a[1])*(1-e1)])}return F(l,.0018,1)}
  const edges=(at,n=14)=>[Array.from({length:n+1},(_,i)=>at(i/n)[0]),Array.from({length:n+1},(_,i)=>at(i/n)[1])]
  if(m==='stanag'){
   // Polymer 30-round magazine: a gentle curve, a waffle of pockets, a
   // witness window with the rounds behind it, a flared floorplate.
   const e=s.len40?.0006:0,top=y-.04+e,a0=.006-e,len=s.len40?.205:s.len20?.108:.155
   const at=u=>{const c=.024*u**1.7;return [[a0-c,top-len*u],[a0+(e?.0592:.058)-c*1.18,top-len*u+.002*u]]}
   const [f,b]=edges(at,9),ribs=[],N=s.len40?6:s.len20?3:5;for(let i=0;i<N;i++){const u=.2+i*.72/N;ribs.push(band(at,u,u+.72/N*.72,.1,.5),band(at,u,u+.72/N*.72,.57,.1))}
   curved(mag,f,b,mw,ribs)
   for(const q of [-1,1])k.side(mag,F([[a0+.0305,top-.024],[a0+.0355,top-.024],[a0+.0315,top-len*.86],[a0+.0265,top-len*.86]],.001),.001,q*(mw/2+.0002),.0003)
   const fl=top-len,a=a0-.024
   k.side(mag,F([[a-.0035,fl+.004],[a+.056,fl+.006],[a+.0585,fl-.003],[a+.0525,fl-.0095],[a-.002,fl-.0095],[a-.0068,fl-.004]],.0025),mw+.0055,0,.0022)
   for(const q of [-1,1])for(let i=0;i<4;i++)k.box('bore',q*(mw/2+.0028),fl-.0025,a+.008+i*.0125,.0005,.0055,.0035,.0002)
   k.box('bore',0,fl-.0096,a+.026,mw*.5,.0005,.03,.0002)
   return
  }
  if(m==='curve'||m==='ak'){
   // Kalashnikov-style magazine: deep curve, pressed ribs, front and rear lugs.
   const at=u=>{const c=.25,a=u*.52;return [[-.01-c*(1-cos(a)),y-.04-c*sin(a)],[.05-c*(1-cos(a))*1.12,y-.04-(c-.026)*sin(a)]]}
   const [f,b]=edges(at),ribs=[];for(let i=0;i<7;i++){const u=.13+i*.118;ribs.push(band(at,u,u+.07,.14,.12))}
   curved(mag,f,b,mw*1.04,ribs)
   if(glow)for(const q of [-1,1]){const l=[];for(let i=0;i<=8;i++){const [p,r]=at(.14+i*.09);l.push([q*(mw*.52+.0003),p[1]*.5+r[1]*.5,p[0]*.5+r[0]*.5])}k.wire(s.a,l,.0009,16)}
   const spine=[];for(let i=0;i<=10;i++){const [,r]=at(.12+i*.086);spine.push([0,r[1],r[0]+.0004])}k.wire(mag,spine,.0026,20)
const [p,r]=at(1);k.side(mag,F([[p[0]-.0045,p[1]+.004],[r[0]+.0045,r[1]+.004],[r[0]+.0065,r[1]-.0045],[p[0]-.0045,p[1]-.0055]],.002),mw*1.04+.0045,0,.0018)
   k.box('steel',0,y-.0455,-.0105,mw*.62,.009,.006,.0015);k.box('steel',0,y-.047,.0525,mw*.5,.006,.005,.0012)
   return
  }
  if(m==='stick'){
   const top=y-.04,ml=s.magLen??.2,c=s.magCurve||0,at=u=>{const d=c*u*u;return [[-d,top-(ml-.04)*u],[.04-d*1.08-.002*u,top-(ml-.04)*u]]}
   const [f,b]=edges(at,8),n=Math.max(3,Math.round((ml-.08)/.022)),ribs=[];for(let i=0;i<n;i++){const u=.2+i*.74/n;ribs.push(band(at,u,u+.74/n*.52,.22,.2))}
   curved(mag,f,b,mw*.84,ribs)
   const [p,r]=at(1),z=(p[0]+r[0])/2;k.side(mag,F([[p[0]-.004,p[1]+.004],[r[0]+.005,r[1]+.004],[r[0]+.006,r[1]-.004],[p[0]-.0055,p[1]-.004]],.002),mw*.98,0,.0018);k.box('bore',0,p[1]-.0042,z,mw*.4,.0005,.014,.0002)
   return
  }
  if(m==='box'||m==='short'){
   const d=m==='box'?.12:.07,top=y-.04,at=u=>[[-.002-.004*u,top-(d-.044)*u],[.066-.004*u,top-(d-.04)*u]],n=m==='box'?4:1,ribs=[]
   for(let i=0;i<n;i++){const u=.16+i*.76/n;ribs.push(band(at,u,u+.76/n*.62,.12,.12))}
   const [f,b]=edges(at,4);curved(mag,f,b,mw*1.08,ribs)
   if(glow)for(const q of [-1,1])k.box(s.a,q*(mw*.54+.0001),top-(d-.04)*.5,.03,.0006,(d-.04)*.62,.0024,.0002)
   k.side(mag,F([[-.0105,y-d+.004],[.0665,y-d+.001],[.068,y-d-.004],[.063,y-d-.0085],[-.008,y-d-.0075],[-.012,y-d-.002]],.0025),mw*1.08+.005,0,.002)
   for(const q of [-1,1])for(let i=0;i<5;i++)k.box('bore',q*(mw*.54+.0026),y-d-.0025,.0+i*.0135,.0005,.0045,.0035,.0002)
   return
  }
  if(m==='bull'){
   const z0=.255,at=u=>{const c=.18,a=u*.4;return [[z0-.01-c*(1-cos(a)),y-.04-c*sin(a)],[z0+.05-c*(1-cos(a))*1.1,y-.04-(c-.02)*sin(a)]]}
   const [f,b]=edges(at,12),ribs=[];for(let i=0;i<4;i++){const u=.42+i*.13;ribs.push(band(at,u,u+.09,.1,.5),band(at,u,u+.09,.57,.1))}
   curved(mag,f,b,mw,ribs);const [p,r]=at(1);k.side(mag,F([[p[0]-.004,p[1]+.003],[r[0]+.004,r[1]+.003],[r[0]+.007,r[1]-.005],[p[0]-.004,p[1]-.0075]],.0025),mw+.005,0,.002)
   return
  }
  if(m==='drum'){
   // A round drum under the well: ribbed faces, a raised rim, a winding key.
   const cy=y-.104,cz=.026,R=.058,hw=.023,c=s.magCol||'worn'
   k.side('black',F([[-.004,y-.036],[.056,y-.036],[.058,y-.062],[-.006,y-.062]],.003),.0275,0,.002)
   {const o=k.lathe(c,[[0,-hw],[R-.004,-hw],[R,-hw+.004],[R,-.0035],[R-.0018,-.0025],[R-.0018,.0025],[R,.0035],[R,hw-.004],[R-.004,hw],[0,hw]],0,0,48);o.rotation.y=PI/2;o.position.set(0,cy,cz)}
   for(const q of [-1,1]){
    for(const [ro,ri,w] of [[.0535,.0485,.0022],[.0215,.0165,.003]]){const o=k.sector(c,ri,ro,0,TAU,-w/2,w/2);o.rotation.y=PI/2;o.position.set(q*(hw+w/2-.0003),cy,cz)}
    for(let i=0;i<10;i++){const a=i*TAU/10+.1,o=k.box(c,q*(hw+.0006),cy+.0345*sin(a),cz+.0345*cos(a),.0024,.0042,.024,.0008);o.rotation.x=-a}
    k.gear(s.glow?s.a:'steel',.0098,18,q*(hw+.0002),q*(hw+.0044),cy,cz,.1,'x');k.screw(q*(hw+.0046),cy,cz,q,.0036)
   }
   k.side('steel',F([[cz-.0135,cy-.0022],[cz+.0135,cy-.0022],[cz+.0135,cy+.0022],[cz-.0135,cy+.0022]],.002),.0022,-hw-.0062,.0006)
   return
  }
  if(m==='core'){
   // A caged core: two pierced side frames, end rings, the light inside.
   const cy=y-.072
   for(const q of [-1,1])k.side(s.m,F([[-.03,y-.03],[.07,y-.03],[.055,y-.112],[-.015,y-.112]],.007,4),.0065,q*.0285,.0018,[slot(.02,cy,.052,.052,.026,0,8)])
   mesh(k.g.userData.mag||k.g,new T.SphereGeometry(.0245,28,20),M()[s.a],0,cy,.02)
   for(const q of [-1,1]){const o=k.sector('ceramic',.0262,.0312,0,TAU,-.0016,.0016);o.rotation.y=PI/2;o.position.set(q*.0325,cy,.02)}
   for(let i=0;i<4;i++){const a=PI/4+i*PI/2;k.tube('steel',.0024,-.028,.028,0,0,.0024,10).rotation.y=PI/2;const g=(k.g.userData.mag||k.g).children.at(-1);g.position.set(0,cy+.0405*sin(a),.02+.034*cos(a))}
   k.box(s.m,0,y-.036,.02,.06,.008,.05,.003)
  }
 }

 // ================================================================== grip and trigger
 function trigger(k,y,col,kind){
  // An open guard moulded into the lower, wider at the front, and a flat,
  // curved trigger with its safety blade.
  k.side(col,F([[.064,y-.038],[.0705,y-.0585],[.079,y-.0668],[.151,y-.0668],[.1535,y-.056],[.149,y-.056],[.1455,y-.0612],[.0825,y-.0612],[.0762,y-.0555],[.0718,y-.038]],.002),.0092,0,.0016)
  if(kind==='flat'){k.side('gold',F([[.1095,y-.038],[.1175,y-.038],[.1168,y-.0585],[.1122,y-.0585]],.0012),.0074,0,.0012);for(let i=0;i<4;i++)k.box('bore',0,y-.0445-i*.0032,.1108,.0058,.0008,.0008,.0002);return}
  if(kind==='wide'){k.side('black',F([[.1085,y-.038],[.1195,y-.038],[.1212,y-.047],[.1245,y-.0572],[.1165,y-.0592],[.1125,y-.0485]],.0016),.0108,0,.0022);for(let i=0;i<5;i++)k.box('steel',(i-2)*.0019,y-.0485,.1122,.0007,.0135,.0014,.0002).rotation.x=.12;return}
  k.side('steel',F([[.1105,y-.038],[.1185,y-.038],[.1195,y-.046],[.1225,y-.0565],[.1175,y-.0578],[.1142,y-.048]],.0014),.0068,0,.0011)
  k.box('bore',0,y-.0485,.1148,.0022,.0135,.0012,.0004).rotation.x=.12
 }
 function grip(k,y,col,glow,kind){
  const c=col==='wood'||col==='dark'?'black':col
  if(kind==='wood'){akGrip(k,y);return}
  if(kind==='skel'){
   // Cut away to a frame: two windows, a thin backstrap, a flat steel foot.
   k.side(c,F([[.134,y-.04],[.178,y-.04],[.187,y-.046],[.182,y-.056],[.186,y-.086],[.196,y-.118],[.201,y-.14],[.196,y-.147],[.163,y-.149],[.155,y-.14],[.15,y-.112],[.141,y-.082],[.139,y-.06]],.005,4),.0265,0,.006,[F([[.151,y-.066],[.174,y-.063],[.1785,y-.088],[.1565,y-.092]],.004),F([[.158,y-.0995],[.1805,y-.0955],[.189,y-.128],[.186,y-.137],[.1675,y-.138]],.004)])
   k.side('steel',F([[.1555,y-.1445],[.2005,y-.1425],[.203,y-.1505],[.158,y-.1525]],.002),.0285,0,.0016)
   for(let i=0;i<7;i++)k.box('rubber',0,y-.075-i*.0098,.1868+i*.0023,.0155,.0052,.0032,.0012).rotation.x=-.2
   return
  }
  if(kind==='fat'){
   // A thick rubber grip: finger grooves in front, a palm shelf at the foot.
   k.side('rubber',F([[.133,y-.04],[.179,y-.04],[.191,y-.046],[.1905,y-.056],[.187,y-.063],[.196,y-.088],[.206,y-.118],[.211,y-.14],[.213,y-.152],[.158,y-.156],[.1485,y-.147],[.153,y-.136],[.1455,y-.127],[.1505,y-.115],[.142,y-.105],[.147,y-.093],[.138,y-.083],[.1425,y-.072],[.136,y-.06]],.005,4),.0355,0,.0115)
   k.side(c,F([[.1465,y-.1515],[.2155,y-.1475],[.2195,y-.156],[.15,y-.1605]],.003),.043,0,.0035)
   for(const q of [-1,1])for(let i=0;i<6;i++){const o=k.box('rubber',q*.0178,y-.078-i*.0105,.1685+i*.0032,.0016,.0042,.026,.0014);o.rotation.x=.18}
   return
  }
  // Ergonomic pistol grip: a beavertail over the web of the hand, a raked
  // back strap, finger swells on the front strap, a flared base.
  const g=F([[.134,y-.04],[.178,y-.04],[.187,y-.046],[.184,y-.054],[.18,y-.06],[.188,y-.086],[.198,y-.116],[.204,y-.14],[.198,y-.15],[.16,y-.152],[.152,y-.142],[.15,y-.124],[.146,y-.104],[.14,y-.086],[.142,y-.073],[.136,y-.06]],.005,4)
  k.side(c,g,.031,0,.009)
  // Moulded grip panels: an inset field of small raised studs on each side.
  for(const q of [-1,1]){
   k.side(glow?c:'rubber',F([[.147,y-.071],[.173,y-.067],[.1895,y-.117],[.1935,y-.1345],[.164,y-.1385],[.1565,y-.119],[.1525,y-.097]],.004),.0018,q*.0156,.0006)
   for(let i=0;i<12;i++)for(let j=0;j<6;j++){const u=(i+.5)/12,yy=y-.0735-u*.0605,zz=.151+u*.0165+(j+.25+.5*(i%2))*.0043;if(zz>.1705+u*.0205)continue;const o=k.box(glow?c:'rubber',q*.01665,yy,zz,.0009,.0026,.0026,.0002);o.rotation.x=PI/4}
  }
  // Front strap ridges, back strap lines.
  for(let i=0;i<6;i++)k.box(c,0,y-.0885-i*.0092,.1418+i*.0016,.0165,.003,.0034,.0013).rotation.x=-.2
  for(let i=0;i<9;i++)k.box('bore',0,y-.079-i*.0066,.1862+i*.00222,.0125,.0009,.0022,.0002)
  k.side(c,F([[.1565,y-.1455],[.2005,y-.1435],[.2055,y-.152],[.202,y-.1555],[.1595,y-.1575],[.155,y-.152]],.0022),.0335,0,.0025);k.post('steel',.0032,y-.1582,y-.1572,.18,0,14)
 }

 // A carved Kalashnikov grip with cut checkering and its bolt.
 function akGrip(k,y){
  k.side('wood',[[.142,y-.038],[.183,y-.038],[.186,y-.054],[.182,y-.062],[.19,y-.09],[.202,y-.126],[.197,y-.134],[.166,y-.137],[.159,y-.122],[.153,y-.094],[.146,y-.07],[.147,y-.055]],.0305,0,.009)
  for(const q of [-1,1])checker(k,'dark',q*.0143,y-.0965,.1745,.0165,.036,q);k.post('steel',.0042,y-.1372,y-.1345,.182,0,16)
 }

 // ================================================================== stocks
 function stock(k,s,y,glow){
  const st=s.stock,f=glow?s.f:poly(s.f),m=glow?s.m:'black'
  // Butt pad: a rubber pad with real grooves, on a hard spacer.
  const pad=(z,h0,h1,w=.033)=>{const L=[[z,y+h0],[z+.0125,y+h0-.001]],n=Math.floor((h0-h1-.012)/.0088);for(let i=0;i<n;i++){const yy=y+h0-.007-i*(h0-h1-.012)/n;L.push([z+.0145,yy],[z+.0145,yy-.0052],[z+.0122,yy-.0058],[z+.0122,yy-.0078])}L.push([z+.0145,y+h1+.004],[z+.0125,y+h1],[z+.001,y+h1]);k.side('rubber',L,w,0,.0022);k.side('black',F([[z-.0035,y+h0+.0004],[z+.001,y+h0+.0004],[z+.001,y+h1-.0004],[z-.0035,y+h1-.0004]],.001),w+.0008,0,.0008)}
  const socket=(x,yy,z)=>{for(const q of [-1,1]){k.gear('steel',.0062,24,q*(x-.0015),q*(x+.0016),yy,z,.05,'x');k.pin('bore',.0043,.0006,yy,z,q*(x+.0016),18)}}
  if(st==='wire'||st==='fold'){
   // Folding stock: a hinge with its knuckles and button, two struts, a
   // cheek tube and a ribbed butt.
   k.side(m,F([[.176,y+.012],[.1905,y+.012],[.1905,y-.03],[.176,y-.03]],.002),.0265,0,.0018)
   for(const [a,b] of [[y+.0125,y+.0035],[y+.0025,y-.012],[y-.013,y-.0215]])k.tube(m,.0062,-.0045,.0045,0,0,.0062,18).rotation.x=PI/2,k.g.children.at(-1).scale.set(1,1,abs(a-b)/.009),k.g.children.at(-1).position.set(-.0118,(a+b)/2,.1955)
   k.post('steel',.0026,y-.0245,y+.0155,.1955,-.0118,14);k.side(m,F([[.194,y+.0115],[.215,y+.0125],[.215,y-.028],[.194,y-.0285]],.003),.0215,0,.002);k.gear('steel',.0046,14,.0095,.0135,y-.008,.204,.1,'x')
   for(const [a,b] of [[[0,y+.0085,.212],[0,y+.0105,.386]],[[0,y-.0245,.212],[0,y-.0715,.386]]])k.wire(m,[a,[0,(a[1]+b[1])/2+.0005,(a[2]+b[2])/2],b],.0056,10)
   k.lathe('rubber',[[0,.262],[.0088,.262],[.0098,.266],[.0098,.348],[.0088,.352],[0,.352]],y+.0098,0,24);for(let i=0;i<6;i++)k.sector('rubber',.0094,.0106,0,TAU,.272+i*.0132,.2755+i*.0132,y+.0098)
   k.side(m,F([[.318,y+.0065],[.3265,y+.0065],[.3265,y-.0535],[.318,y-.0515]],.001),.0052,0,.0012)
   k.side(m,F([[.381,y+.0195],[.3945,y+.0195],[.3975,y-.09],[.3855,y-.0915]],.004),.0325,0,.0028);pad(.3985,.0175,-.0885,.0315)
   return
  }
  if(st==='collapsible'||st==='skeleton'){
   // Buffer tube with position notches, end plate and castle nut, then a
   // carbine stock that slides on it.
   k.lathe('blue',[[0,.199],[.0146,.199],[.0146,.3855],[.0128,.389],[0,.389]],y-.006,0,28)
   k.side('steel',F([[.1758,y+.0135],[.179,y+.0135],[.179,y-.0325],[.1758,y-.0325]],.001),.0255*(s.wide||1),0,.0008)
   k.gear('blue',.0186,8,.179,.1865,y-.006,0,.12);k.lathe('blue',[[0,.186],[.0166,.186],[.0166,.1935],[.0148,.1965],[0,.1965]],y-.006,0,28)
   k.side('blue',F([[.199,y-.018],[.385,y-.018],[.385,y-.0245],[.199,y-.0245]],.0015),.0088,0,.001);for(let i=0;i<6;i++)k.box('bore',0,y-.0246,.226+i*.0185,.0052,.0012,.0052,.0004)
   const c=glow?s.f:f
   // The body wraps the tube; a truss with a window drops to the toe.
   k.side(c,F([[.286,y+.0065],[.3,y+.0145],[.392,y+.0165],[.4,y+.0095],[.4,y-.0835],[.392,y-.0925],[.3685,y-.0925],[.352,y-.0845],[.3,y-.0365],[.2865,y-.0285]],.006,4),.0365,0,.0062,[F([[.3165,y-.0335],[.3725,y-.0335],[.3725,y-.0755],[.3665,y-.0795]],.0055,4)])
   // Cheek weld, storage-tube seams, webs beside the window.
   k.side(c,F([[.306,y+.0125],[.389,y+.0205],[.3955,y+.0145],[.391,y+.003],[.314,y+.003]],.005),.0305,0,.0062)
   for(const q of [-1,1]){
    k.side(c,F([[.299,y+.0035],[.3625,y+.0035],[.3625,y-.0225],[.299,y-.0225]],.005),.0024,q*.0183,.001);for(let i=0;i<4;i++)k.box('bore',q*.01965,y-.0065-i*.0001,.309+i*.0145,.0004,.0165,.0022,.0002)
    k.side(c,F([[.3795,y-.0185],[.394,y-.0185],[.394,y-.0835],[.3795,y-.0805]],.004),.0022,q*.0182,.0009);k.box('bore',q*.0193,y-.0605,.3868,.0006,.021,.0062,.002)
   }
   socket(.0192,y-.0095,.3785)
   // Adjust lever under the front.
   k.side(m,F([[.288,y-.027],[.3275,y-.0315],[.3315,y-.0385],[.3265,y-.0425],[.2935,y-.0375],[.287,y-.0335]],.002),.0135,0,.0016);for(let i=0;i<4;i++)k.box('bore',0,y-.0405+i*.0004,.303+i*.0055,.0138,.0008,.0014,.0002)
   pad(.4025,.0155,-.0895,.0372)
   if(glow){k.box(s.a,0,y+.0207,.35,.0022,.0016,.07,.0005);for(const q of [-1,1])k.box(s.a,q*.0184,y-.0275,.336,.0008,.0014,.05,.0004)}
   return
  }
  if(st==='precision'){
   // Adjustable precision stock: an open skeleton, a cheek riser on two posts
   // with a thumbwheel, length spacers, a bag rider and a monopod.
   k.side(f,F([[.196,y-.003],[.4215,y-.003],[.4265,y-.11],[.406,y-.119],[.361,y-.119],[.332,y-.063],[.262,y-.05],[.206,y-.0495],[.196,y-.04]],.006,4),.0345,0,.0038,[F([[.332,y-.0245],[.4,y-.0245],[.403,y-.0965],[.3735,y-.0965],[.3445,y-.0475]],.007,4),slot(.265,y-.0265,.082,.0155)])
   for(const q of [-1,1]){k.side(f,F([[.21,y-.009],[.413,y-.009],[.413,y-.0145],[.21,y-.0145]],.002),.0016,q*.0174,.0006);k.screw(q*.0174,y-.0405,.216,q,.0028)}
   k.side('rubber',F([[.268,y+.0315],[.3985,y+.0315],[.4035,y+.0245],[.3995,y+.0165],[.274,y+.0165],[.266,y+.0235]],.005,4),.0305,0,.0055)
   for(const z of [.298,.372]){k.post('steel',.0036,y-.01,y+.02,z,0,14);k.post(f,.0068,y-.008,y+.0015,z,0,20)}k.gear('steel',.0085,22,-.0215,-.0165,y-.0065,.335,.08,'x')
   for(let i=0;i<3;i++)k.side('black',F([[.4225+i*.0062,y-.0045],[.4275+i*.0062,y-.0045],[.4275+i*.0062,y-.1125],[.4225+i*.0062,y-.1125]],.0008),.0325,0,.0008)
   k.post('steel',.0032,y-.115,y+.0,.436,0,12);pad(.4445,-.003,-.1145,.036);socket(.0178,y-.036,.231)
   k.gear('black',.0098,20,y-.1245,y-.119,.39,0,.08,'y');k.post('black',.0052,y-.1455,y-.1235,.39,0,18);k.post('rubber',.0085,y-.1515,y-.1445,.39,0,20)
   return
  }
  if(st==='wood'){
   const w=glow?s.f:s.f==='dark'?'dark':'wood'
   // Carved stock: a wrist with cut checkering, a comb, a steel stud and swivel.
   const wrist=s.kind!=='ak'
   k.side(w,wrist?[[.176,y+.0125],[.2,y+.011],[.25,y-.002],[.3,y-.005],[.4405,y-.0015],[.4465,y-.112],[.42,y-.118],[.3,y-.072],[.262,y-.076],[.24,y-.092],[.224,y-.111],[.194,y-.106],[.186,y-.07],[.18,y-.046],[.176,y-.036]]:[[.196,y+.006],[.23,y+.0045],[.3,y-.003],[.4405,y-.0045],[.4465,y-.112],[.42,y-.1165],[.3,y-.06],[.23,y-.0375],[.196,y-.0345]],.0355,0,.009)
   if(wrist)for(const q of [-1,1])checker(k,w==='wood'?'dark':w,q*.0163,y-.0655,.2185,.032,.034,q)
   k.side(w,F([[.318,y-.0105],[.334,y-.0062],[.414,y-.0045],[.422,y-.0095],[.408,y-.0285],[.33,y-.0255]],.007,4),.0375,0,.005)
   if(wrist)k.side('black',F([[.1905,y-.1045],[.2255,y-.1085],[.2245,y-.113],[.1905,y-.1095]],.0012),.0275,0,.0014)
   k.side('black',F([[.4385,y-.001],[.4425,y-.001],[.4485,y-.1125],[.4445,y-.1135]],.0005),.0345,0,.0006);pad(.4475,-.002,-.1155,.0345)
   k.post('steel',.0036,y-.116,y-.108,.392,0,14);k.ring('steel',.0072,.0013,y-.1225,.392).rotation.y=PI/2
   return
  }
  if(st==='bull'){pad(.4425,-.003,-.1035,.0385);socket(.0202,y-.021,.408);return}
  // Fixed polymer stock: a deep body with a window, storage door, sling slot.
  const c=f
  k.lathe('blue',[[0,.196],[.0148,.196],[.0148,.29],[0,.29]],y-.006,0,26)
  k.side(c,F([[.232,y+.0145],[.418,y+.0125],[.4275,y+.003],[.4275,y-.1035],[.418,y-.1115],[.385,y-.1015],[.318,y-.0545],[.262,y-.039],[.232,y-.0275]],.006,4),.0365,0,.0065,[slot(.383,y-.0735,.052,.0125,.0062,-.75)])
  for(const q of [-1,1]){
   k.side(c,F([[.246,y+.0045],[.408,y+.0025],[.408,y-.0315],[.33,y-.0335],[.262,y-.0265],[.246,y-.0195]],.006,4),.0026,q*.0181,.0011)
   for(let i=0;i<5;i++)k.box('bore',q*.01955,y-.0125,.272+i*.0095,.0004,.0205,.0024,.0002)
   if(glow)k.box(s.a,q*.0195,y-.0135,.361,.0006,.0024,.072,.0003)
  }
  k.side(c,F([[.262,y+.0125],[.405,y+.0195],[.413,y+.0135],[.408,y+.0025],[.268,y+.0025]],.005,4),.0305,0,.006)
  socket(.0186,y-.0855,.413);pad(.43,.0115,-.1085,.0368)
 }

 // ================================================================== sights
 function sights(k,s,y,aim,glow,b,tip){
  const t=s.top,acc=glow?s.a:'glowRed',m=glow?s.m:'black',base=y+(s.slab?RAIL.ar:RAIL[s.kind]??.0302)
  // Old rifles and Kalashnikovs get a short rail to hold an optic.
  if(t!=='irons'&&t!=='none'&&['classic','lever','ak'].includes(s.kind))k.rail(-.022,.142,base,0,.0205,'black')
  if(t==='holo'){holoSight(k,.03,y+aim,base,m,acc);return}
  if(t==='reflex'||t==='red'){redDot(k,.035,y+aim,base,m,acc);return}
  if(t==='prism'){prism(k,y+aim+.002,base,glow?m:'black',acc);return}
  if(t==='scope'||t==='lpvo'){scope(k,y+aim+.002,base,t==='scope',glow?m:'anod',acc,s.scopeRing);return}
  if(t==='none')return
  if(s.kind==='ak')return // on the receiver and barrel already
  if(s.kind==='classic'||s.kind==='lever'){
   // Buckhorn rear on its elevator, a hooded brass bead on a ramp.
   const fz=tip+.028,top=y+aim
   k.as('Barrel');k.side('blue',F([[fz-.02,y+b*.6],[fz-.012,y+aim-.0125],[fz+.006,y+aim-.0125],[fz+.034,y+b*.8]],.003),.0085,0,.0012);for(let i=0;i<6;i++)k.box('bore',0,y+aim-.0135-i*.0026,fz+.0085+i*.0031,.0086,.0005,.001,.0001)
   k.side('blue',F([[fz-.004,top-.013],[fz-.0025,top-.001],[fz+.0005,top-.001],[fz+.003,top-.013]],.0008),.0022,0,.0005);mesh(k.g,new T.SphereGeometry(.0017,14,10),M().brass,0,top-.0002,fz-.0006)
   k.sector('blue',.0082,.0092,-.25,PI+.25,fz-.009,fz+.007,top-.0035,0,.0003)
   k.as('Rear sight');k.side('blue',F([[.146,y+.019],[.186,y+.0165],[.186,y+.0205],[.166,top-.013],[.152,top-.013]],.0015),.0115,0,.001)
   for(const q of [-1,1]){const o=k.side('blue',F([[-.0011,0],[-.0011,.0165],[.0011,.0165],[.0011,0]],.0004),.0065,0,.0004);o.position.set(q*.0062,top-.0155,.1575);o.rotation.z=-q*.3}
   k.box('blue',0,top-.0105,.1575,.0145,.0105,.0024,.0006)
   return
  }
  if(s.kind==='shotgun'){
   // Ghost ring on the rail and a tall blade on the rib, both with ears.
   const fz=tip+.026,top=y+aim,foot=y+b+.004
   k.as('Barrel');k.side('blue',F([[fz-.014,foot],[fz-.006,top-.004],[fz-.0025,top],[fz+.0015,top],[fz+.006,top-.012],[fz+.024,foot]],.0015),.0046,0,.0009);k.box(glow?s.a:'glowGreen',0,top-.0016,fz+.0014,.0022,.0022,.0014,.0005)
   k.sector('blue',b*.96,b+.0022,0,TAU,fz-.012,fz+.014,y,0,.0006)
   k.as('Rear sight');k.side(m,F([[.112,base],[.152,base],[.152,base+.005],[.112,base+.005]],.0012),.0265,0,.0012);for(const q of [-1,1]){k.side(m,F([[.128,base+.003],[.148,base+.003],[.144,top+.0065],[.134,top+.0065]],.002),.0026,q*.0112,.0008);k.gear('steel',.0042,12,q*.012,q*.0158,base+.0055,.139,.1,'x')}
   {const o=k.sector('blue',.0031,.0056,0,TAU,.1365,.1395,top);void o};k.box('blue',0,(base+top)/2-.0025,.138,.0046,Math.max(.002,top-base-.0065),.003,.0006)
   return
  }
  // Folding front and rear on the rail: ears, a post, a drum aperture.
  const fz=s.kind==='lmg'?-.012:-.045,top=y+aim
  const foot=z=>{k.side(m,F([[z-.013,base-.003],[z+.013,base-.003],[z+.013,base+.0045],[z-.013,base+.0045]],.0014),.0258,0,.0012);k.pin('steel',.0022,.0282,base+.0022,z+.006,0,14);k.gear('steel',.0036,12,.0128,.0156,base+.0018,z-.004,.1,'x')}
  foot(fz);for(const q of [-1,1])k.side(m,F([[fz-.008,base+.003],[fz+.008,base+.003],[fz+.0045,top+.002],[fz+.001,top+.0045],[fz-.003,top+.002]],.0015),.0026,q*.0078,.0008)
  k.box(m,0,base+.0065,fz,.0165,.006,.009,.0012);k.post('steel',.0022,base+.008,base+.0125,fz,0,12);k.post('steel',.00115,base+.011,top,fz,0,10);k.box(glow?s.a:'glowGreen',0,top-.0011,fz+.0011,.0012,.0014,.0004,.0002)
  foot(.16);for(const q of [-1,1])k.side(m,F([[.151,base+.003],[.169,base+.003],[.1665,top+.0035],[.162,top+.006],[.156,top+.0035]],.0015),.0028,q*.0088,.0009)
  {k.sector('blue',.0022,.0062,0,TAU,.1575,.1605,top)};k.box('blue',0,(base+top)/2-.002,.159,.0058,Math.max(.002,top-base-.0095),.003,.0008);k.gear('steel',.0052,16,.0102,.0142,top-.0085,.1595,.12,'x')
 }
 // A variable scope, turned from one bar: objective bell, tube with its
 // turret saddle, magnification ring, eyepiece with a rubber lip. Coated
 // glass sits back inside both ends. Two split rings on a cantilever base.
 function scope(k,sy,base,big,m,acc,ring){
  const r=.0152,R=big?.0255:.0186,E=.0212,z0=big?-.215:-.125,z1=big?.2:.162
  const hood=big?z0-.052:z0
  const prof=[[R*.9,hood+.001],[R*.985,hood],[R,hood+.0012]]
  if(big)prof.push([R,hood+.044],[R*.965,hood+.0455],[R*.965,hood+.049],[R,hood+.0505])
  prof.push([R,z0+(big?.052:.03)],[R*.975,z0+(big?.058:.036)],[r*1.02,z0+(big?.112:.068)],[r,z0+(big?.116:.072)],[r,z1-.098],[E*.93,z1-.078],[E*.95,z1-.074],[E*.95,z1-.052],[E*.9,z1-.05],[E*.9,z1-.047],[E,z1-.044],[E,z1-.004],[E*.97,z1],[E*.86,z1+.0005])
  k.lathe(m,prof,sy,0,32)
  // Inside: blackened bores, glass set back behind a retaining ring.
  k.lathe('bore',[[R*.91,hood+.0005],[R*.88,z0+.02],[0,z0+.02]],sy,0,36);k.lens('glass',R*.875,z0+.013,sy,0,-1,.16);k.sector(m,R*.84,R*.9,0,TAU,z0+.0095,z0+.0125,sy,0,.0004)
  k.lathe('bore',[[E*.88,z1+.0002],[E*.84,z1-.009],[0,z1-.009]],sy,0,36);k.lens('glass',E*.835,z1-.0075,sy,0,1,.1)
  k.lathe('rubber',[[E*.86,z1-.013],[E*1.03,z1-.013],[E*1.05,z1-.011],[E*1.05,z1+.0025],[E*1.0,z1+.0045],[E*.88,z1+.0045],[E*.86,z1+.002],[E*.86,z1-.013]],sy,0,40)
  k.gear(m,E*1.02,36,z1-.071,z1-.056,sy,0,.045);{const o=k.side(m,F([[z1-.069,0],[z1-.058,0],[z1-.0595,.0085],[z1-.0675,.0085]],.0015),.0042,0,.0008);o.position.set(-E*.62,sy+E*.78,0);o.rotation.z=.67}
  if(big)for(let i=0;i<5;i++)k.sector(m,R*.985,R*1.018,0,TAU,hood+.01+i*.0058,hood+.0125+i*.0058,sy,0,.0004)
  k.g.userData.eye=[0,sy,z1+.002,E*.865] // the glass the eye looks into (scopeGlass.js)
  if(ring)k.sector(acc,R*1.0,R*1.045,0,TAU,z0+.02,z0+.025,sy,0,.0006)
  // Turret saddle and the three turrets, knurled, with engraved scales.
  k.side(m,F([[-.012,sy-.014],[.034,sy-.014],[.036,sy+.0125],[.031,sy+.0175],[-.009,sy+.0175],[-.014,sy+.0125]],.004),.0305,0,.0042)
  const turret=(axis,q,R1,h)=>{
   const at=(o,a)=>{if(axis==='y')o.position.set(0,sy+a,.011);else o.position.set(q*a,sy,.011)}
   const turn=(col,p)=>{const o=k.lathe(col,p,0,0,24);if(axis==='y')o.rotation.x=-PI/2;else o.rotation.y=q*PI/2;return o}
   at(turn(m,[[0,0],[R1*.95,0],[R1*.95,.0035],[R1*1.12,.0038],[R1*1.12,.0072],[R1*.9,.0076],[0,.0076]]),axis==='y'?.0165:.0145)
   {const o=k.gear(m,R1,24,-h/2,h/2,0,0,.06);if(axis==='y')o.rotation.x=-PI/2;else o.rotation.y=q*PI/2;at(o,(axis==='y'?.0165:.0145)+.0076+h/2)}
   at(turn(m,[[0,0],[R1*.93,0],[R1*.93,.0012],[R1*.8,.002],[0,.002]]),(axis==='y'?.0165:.0145)+.0074+h)
   for(let i=0;i<20;i++){const a=i*TAU/20,H=(axis==='y'?.0165:.0145)+.0055;k.box('ivory',axis==='y'?R1*1.125*cos(a):q*H,axis==='y'?sy+H:sy+R1*1.125*sin(a),.011+(axis==='y'?R1*1.125*sin(a):R1*1.125*cos(a)),axis==='y'?.0004:.0018,axis==='y'?.0018:.0004,.0004,.0001)}
  }
  turret('y',1,.0105,big?.0125:.0085);turret('x',1,.0098,big?.0095:.007);if(big)turret('x',-1,.0118,.0068)
  // One-piece mount: clamped to the rail, split rings with real screws.
  const zs=big?[-.062,.078]:[-.046,.066],foot=base+.0085
  k.side('black',F([[zs[0]-.013,base-.0035],[zs[1]+.013,base-.0035],[zs[1]+.013,foot],[zs[0]-.013,foot]],.0025),.0262,0,.0018,[slot((zs[0]+zs[1])/2,(base+foot)/2-.0012,.052,.0052)])
  for(const z of zs){
   for(const q of [-1,1])k.sector('black',r-.0002,r+.0034,q>0?-PI/2:PI/2,q>0?PI/2:PI*1.5,z-.0085,z+.0085,sy,0,.0007)
   k.side('black',F([[z-.0095,foot-.002],[z+.0095,foot-.002],[z+.0085,sy-r*.72],[z-.0085,sy-r*.72]],.0015),.0205,0,.0016)
   for(const q of [-1,1]){k.box('black',q*(r+.0032),sy,z,.0056,.0088,.0168,.0012);k.gear('steel',.0045,12,q*.013,q*.0172,base+.0012,z,.1,'x');for(const d of [-.0046,.0046]){k.post('steel',.0016,sy+.0036,sy+.0052,z+d,q*(r+.0036),12);k.post('bore',.0008,sy+.005,sy+.0054,z+d,q*(r+.0036),6)}}
  }
 }

 // A short combat scope: a prism body on a low clamp, a lit bead in its roof.
 function prism(k,sy,base,m,acc){
  const z0=-.036,z1=.068,R=.0198,E=.0192
  k.lathe(m,[[R*.88,z0+.001],[R*.97,z0],[R,z0+.0015],[R,z0+.0225],[.0172,z0+.029],[.0172,z1-.034],[E,z1-.027],[E,z1-.003],[E*.95,z1],[E*.86,z1+.0004]],sy,0,36)
  k.lathe('bore',[[R*.88,z0+.0012],[R*.84,z0+.018],[0,z0+.018]],sy,0,32);k.lens('glass',R*.84,z0+.011,sy,0,-1,.15)
  k.lathe('bore',[[E*.88,z1+.0002],[E*.84,z1-.009],[0,z1-.009]],sy,0,32);k.lens('glass',E*.835,z1-.0075,sy,0,1,.1)
  k.lathe('rubber',[[E*.86,z1-.012],[E*1.04,z1-.012],[E*1.06,z1-.01],[E*1.06,z1+.0025],[E*1.0,z1+.0045],[E*.88,z1+.0045],[E*.86,z1+.002],[E*.86,z1-.012]],sy,0,36)
  k.g.userData.eye=[0,sy,z1+.002,E*.865]
  // The body between tube and clamp, squared off, with its side panels.
  k.body(m,F([[z0+.016,base+.003],[z1-.018,base+.003],[z1-.03,sy+.0185],[z0+.03,sy+.0185]],.004),.0335,{r:.0016,deep:.001,both:[F([[z0+.027,base+.0085],[z1-.03,base+.0085],[z1-.034,sy-.004],[z0+.033,sy-.004]],.003)]})
  k.side('black',F([[z0+.012,base-.0033],[z1-.012,base-.0033],[z1-.012,base+.0055],[z0+.012,base+.0055]],.0015),.0282,0,.0014)
  for(const d of [z0+.026,z1-.028])k.gear('steel',.0044,14,.0138,.0182,base+.0012,d,.1,'x')
  k.box('bore',0,sy+.0188,.011,.0062,.0012,.04,.0004);k.tube(acc,.0014,-.007,.029,sy+.0188,0,.0014,10)
  k.gear(m,.0082,20,.0162,.0232,sy+.001,.012,.08,'x');k.box('bore',.0234,sy+.001,.012,.0004,.0014,.009,.0002);k.gear(m,.0074,20,sy+.018,sy+.0238,.034,0,.08,'y')
 }
 // An optic clamped to a gun GunWorks does not build: base is the top of its
 // rail, z how far along the gun the whole sight is moved.
 function mount(k,type,{base,z=0,rail}){
  k.as({holo:'Holo sight',red:'Red dot sight',scope:'Long-range scope',lpvo:'Scope',prism:'Combat scope'}[type])
  if(rail)k.rail(rail[0],rail[1],base,0,.0205,'black')
  const n=k.g.children.length,at=base+OPTIC
  if(type==='holo')holoSight(k,.03,at,base,'black','glowRed');else if(type==='red')redDot(k,.035,at,base,'black','glowRed')
  else if(type==='prism')prism(k,at+.002,base,'black','glowRed');else scope(k,at+.002,base,type==='scope','anod','glowRed')
  for(const o of k.g.children.slice(n))o.position.z+=z
  if(k.g.userData.eye)k.g.userData.eye[2]+=z
  k.g.userData.sightAt=at
 }
 // Pistols: a small dot rides the slide; anything bigger stands on a bridge
 // that is screwed to the left of the frame and leaves the port open.
 // hw is half the slide's width, dy how much taller than a P-9's it is.
 function pistolSight(k,type,y,hw,dy=0){
  if(type==='red'){
   const slide=k.g.userData.slide;k.into(slide).as('Red dot sight');const n=slide.children.length;pistolDot(k,y,'glowRed')
   for(const o of slide.children.slice(n))o.position.y+=dy;k.into();k.g.userData.sightAt=.092+dy;return
  }
  const top=y+.0178+dy,base=top+.0118,x=-hw-.0042
  k.as({holo:'Holo sight',prism:'Combat scope',lpvo:'Scope',scope:'Long-range scope'}[type])
  k.side('black',F([[-.038,y-.026],[.026,y-.026],[.034,y-.014],[.046,top+.002],[.046,top+.0062],[-.046,top+.0062],[-.046,top+.002],[-.034,y-.014]],.003),.0044,x,.0012,[slot(-.004,y-.002,.034,.011,.004)])
  k.box('black',(x-.0022+.0125)/2,top+.0044,0,.0125-x+.0022,.0044,.092,.0012);for(const z of [-.028,.018])k.screw(x-.0023,y-.0195,z,-1,.0028)
  mount(k,type,{base,z:-.014,rail:[-.045,.045]})
 }
 // ================================================================== accessories
 // A stubby hand stop: a short ribbed fin in front of the hand.
 function stub(k,y,z,col){
  k.side(col,F([[z-.034,y-.0235],[z-.002,y-.0235],[z-.007,y-.034],[z-.0155,y-.0465],[z-.0235,y-.0475],[z-.0265,y-.037]],.004,4),.0215,0,.0045,[slot(z-.0165,y-.0325,.009,.0085)])
  for(let i=0;i<4;i++)k.box(col,0,y-.0305-i*.0042,z-.0062-i*.0024,.0185,.0022,.003,.0009).rotation.x=.45
 }
 // The same laser as on the rail, held at the side of the fore-end.
 function sideLaser(k,y,z,col){
  const x=.0325,yy=y+.012
  k.side('black',F([[z-.02,yy-.006],[z+.02,yy-.006],[z+.02,yy+.006],[z-.02,yy+.006]],.002),.0118,.0225,.0016)
  k.side(col,F([[z-.03,yy-.011],[z+.03,yy-.011],[z+.03,yy+.009],[z+.025,yy+.0125],[z-.025,yy+.0125],[z-.03,yy+.009]],.0025),.0195,x+.003,.0022)
  k.gear('black',.0062,18,z-.0345,z-.0295,yy,x+.003,.07);k.lens('glass',.0046,z-.0346,yy,x+.003,-1,.2);k.box('rubber',x+.003,yy+.0128,z+.008,.01,.0014,.016,.0006)
  k.gear('steel',.0042,12,.0125,.0165,yy,z+.012,.1,'x')
  k.g.userData.laser=[x+.003,yy,z-.0355]
 }
 // Round a bare barrel, to hold either of them.
 function sideClamp(k,y,z,b){
  for(const d of [-.012,.012]){k.sector('black',b*.99,b+.0042,0,TAU,z+d-.0045,z+d+.0045,y,0,.0006);k.box('black',(b+.0225)/2,y+.007,z+d,.0225-b*.4,.0085,.0085,.0012)}
 }
 function vertical(k,y,hand,col){
  const z=hand+.07;k.side(col,F([[z-.015,y-.0245],[z+.015,y-.0245],[z+.0125,y-.034],[z+.0115,y-.084],[z+.0155,y-.0965],[z+.012,y-.1],[z-.012,y-.1],[z-.0155,y-.0965],[z-.0115,y-.084],[z-.0125,y-.034]],.003),.0235,0,.0068)
  for(let i=0;i<6;i++)k.box(col,0,y-.043-i*.0072,z,.0246,.0034,.0246,.0016);k.gear('steel',.0046,14,.0105,.0145,y-.0285,z,.1,'x')
 }
 function laser(k,y,hand,col){
  const z=hand+.04,b=y+RAIL.ar
  k.side(col,F([[z-.027,b+.004],[z+.027,b+.004],[z+.027,b+.018],[z+.022,b+.022],[z-.022,b+.022],[z-.027,b+.018]],.002),.031,0,.0022);k.side('black',F([[z-.022,b-.0035],[z+.022,b-.0035],[z+.022,b+.005],[z-.022,b+.005]],.0012),.0262,0,.001)
  for(const q of [-.0075,.0075]){k.gear('black',.0056,18,z-.0305,z-.0262,b+.013,q,.07);k.lens('glass',.0042,z-.0306,b+.013,q,-1,.2)}
  k.g.userData.laser=[-.0075,b+.013,z-.0315] // where the beam leaves (laserSight.js)
  k.gear('black',.0052,16,.0155,.0205,b+.0125,z+.01,.1,'x');k.box('rubber',0,b+.0222,z+.006,.012,.0016,.016,.0007)
 }
 function bipod(k,y,hand,col){
  // Folded legs: a pivot block, telescoping tubes with notches, rubber feet.
  k.side(col,F([[hand+.012,y-.0245],[hand+.05,y-.0245],[hand+.046,y-.0395],[hand+.018,y-.0395]],.003),.0265,0,.002);k.pin('steel',.0036,.038,y-.0345,hand+.031,0,16)
  for(const q of [-1,1]){
   const x=q*.0185,yy=y-.0405;k.lathe(col,[[0,hand+.024],[.0062,hand+.024],[.0062,hand+.128],[.005,hand+.131],[0,hand+.131]],yy,x,18);k.lathe('steel',[[0,hand+.13],[.0043,hand+.13],[.0043,hand+.21],[0,hand+.21]],yy,x,16)
   for(let i=0;i<4;i++)k.box('bore',x,yy-.0043,hand+.146+i*.0135,.0038,.0008,.003,.0002);k.gear(col,.0074,14,hand+.118,hand+.128,yy,x,.09)
   k.lathe('rubber',[[0,hand+.208],[.0062,hand+.208],[.0085,hand+.2125],[.0085,hand+.222],[.0068,hand+.2255],[0,hand+.2262]],yy,x,20)
  }
 }
 function saddle(k,y,W,hull){
  const x=-.0183*W-.0026
  k.side('black',F([[-.0005,y+.0165],[.0945,y+.0165],[.0945,y-.0335],[-.0005,y-.0335]],.004),.0026,x+.001,.0008);for(const z of [.0065,.0878])k.screw(x-.0004,y-.026,z,-1,.0022)
  for(let i=0;i<4;i++)k.shell(x-.0094,y-.035,.016+i*.0205,1,hull)
  // The elastic loops: a band that dips between the shells.
  const l=[],in_=[];for(let i=0;i<=32;i++){const z=.0045+i*.0852/32,u=(z-.016)/.0205,d=abs(u-Math.round(u))*2,o=x-.0094-.0101*Math.sqrt(max(.12,1-d*d*.8));l.push([o,z]);in_.push([o+.0016,z])}
const o=k.run('black',[...l,...in_.reverse()],-.0062,.0062,0,.0005);o.rotation.x=PI/2;o.position.set(0,y-.0145,0)
 }
 function glowLines(k,s,y,W){
  if(s.kind==='bullpup'||s.kind==='classic')return
  const hw={ar:.013,battle:.01525,launcher:.01525,lmg:.021,smg:.014,shotgun:.01825,bolt:.0188,ak:.01575}[s.kind]||.013
  // Light set into a milled line along both sides of the receiver.
  for(const q of [-1,1]){k.box('bore',q*(hw*W+.0002),y-.0165,.062,.0007,.0034,.176,.0002);k.box(s.a,q*(hw*W+.0004),y-.0165,.062,.0009,.0017,.172,.0004)}
 }

 // ================================================================== fine parts
 // Rounded outlines: every corner of a profile gets a small fillet, so moulded
 // and machined parts read as made things rather than cut card.
 function F(pts,r=.003,seg=3){
  const out=[],n=pts.length
  for(let i=0;i<n;i++){
   const p=pts[(i+n-1)%n],v=pts[i],q=pts[(i+1)%n]
   const a=[p[0]-v[0],p[1]-v[1]],b=[q[0]-v[0],q[1]-v[1]],la=Math.hypot(...a),lb=Math.hypot(...b)
   const d=Math.min(r,la/2.2,lb/2.2)
   if(d<1e-5){out.push(v);continue}
   const A=[v[0]+a[0]*d/la,v[1]+a[1]*d/la],B=[v[0]+b[0]*d/lb,v[1]+b[1]*d/lb]
   for(let j=0;j<=seg;j++){const t=j/seg,u=1-t;out.push([u*u*A[0]+2*u*t*v[0]+t*t*B[0],u*u*A[1]+2*u*t*v[1]+t*t*B[1]])}
  }
  return out
 }
 // An arched hood section: open at the bottom, wall t thick.
 function arch(hw,b,t,r,wall){
  const o=[],i=[],n=10
  o.push([-hw,b]);for(let j=0;j<=n;j++){const a=PI-j/n*PI/2;o.push([-hw+r+r*cos(a),t-r+r*sin(a)])}
  for(let j=0;j<=n;j++){const a=PI/2-j/n*PI/2;o.push([hw-r+r*cos(a),t-r+r*sin(a)])};o.push([hw,b])
  const hi=hw-wall,ri=Math.max(.001,r-wall),ti=t-wall
  i.push([hi,b]);for(let j=0;j<=n;j++){const a=j/n*PI/2;i.push([hi-ri+ri*cos(a),ti-ri+ri*sin(a)])}
  for(let j=0;j<=n;j++){const a=PI/2+j/n*PI/2;i.push([-hi+ri+ri*cos(a),ti-ri+ri*sin(a)])};i.push([-hi,b])
  return [...o,...i]
 }
 // Holographic sight, original design: a low clamp with a throw lever, a
 // rounded body that holds the battery across its nose, and an arched hood
 // over a big window. cy is the window centre, z its middle, base the rail top.
 function holoSight(k,z,cy,base,m,acc,rig){
  const hw=.0185,wb=cy-.0115,wt=cy+.0175
  // Clamp round the rail, lever on the right, cross bolt on the left.
  k.side(m,F([[z-.03,base-.0032],[z+.03,base-.0032],[z+.03,base+.006],[z-.03,base+.006]],.0015),.0282,0,.0015)
  k.side('blue',F([[z-.006,base-.0005],[z+.028,base-.0005],[z+.0325,base+.003],[z+.026,base+.0085],[z-.004,base+.0075]],.0025),.0042,.0166,.0012);k.gear('steel',.0042,14,.0175,.0205,base+.0035,z-.001,.1,'x')
  k.gear('steel',.0042,14,-.0172,-.0142,base+.0035,z-.016,.1,'x');k.pin('bore',.0018,.0006,base+.0035,z-.016,-.0173,8)
  // Body: from the clamp up to the bottom of the window, a rounded nose.
  k.body(m,F([[z-.038,base+.004],[z+.032,base+.004],[z+.034,wb+.001],[z-.02,wb+.001],[z-.04,wb-.006],[z-.042,base+.012]],.004),.0375,{r:.0016,deep:.0011,both:wb-base>.02?[F([[z-.012,base+.009],[z+.026,base+.009],[z+.027,wb-.0045],[z-.012,wb-.0045]],.0025)]:[]})
  // The battery cap across the nose, knurled, with a coin slot.
  {const o=k.tube(m,.0068,-.02,.02,0,0,.0068,24);o.rotation.set(0,PI/2,0);o.position.set(0,base+.0125,z-.031)}
  for(const q of [-1,1]){k.gear(m,.0078,22,q*.0188,q*.0228,base+.0125,z-.031,.07,'x');k.box('bore',q*.0229,base+.0125,z-.031,.0004,.0014,.0085,.0002)}
  // Hood: an arch over the window with a thicker brow at both ends and ribs.
  k.run(m,arch(hw,wb,wt,.009,.0032),z-.026,z+.026,0,.0009)
  k.run(m,arch(hw+.0014,wb,wt+.0014,.01,.005),z-.0285,z-.0195,0,.0011)
  k.run(m,arch(hw+.001,wb,wt+.001,.0096,.0038),z+.0195,z+.0275,0,.0011)
  for(let i=0;i<3;i++)k.box(m,0,wt+.0004,z-.0105+i*.0105,.021,.0016,.0042,.0007)
  // Window: tinted glass on the front frame, one dot on it.
  if(!rig){
  k.box('window',0,(wb+wt)/2-.001,z-.022,hw*2-.006,wt-wb-.004,.0012,.0004)
  k.tube('glowRed',.0014,z-.0212,z-.0206,cy+.0035,0,.0014,24)}
  // Controls: two rubber buttons on the rear face, a night-vision switch.
  for(const q of [-1,1])k.box('rubber',q*.0085,wb-.006,z+.0335,.009,.0055,.0034,.0015)
  k.box('steel',-.0105,wb-.0005,z+.033,.003,.0024,.0024,.0006)
  for(const q of [-1,1])k.screw(q*.0188,wb-.0018,z+.0235,q,.0018)
 }
 // Enclosed micro red dot on a riser that reaches the rail.
 function redDot(k,z,cy,base,m,acc){
  const hw=.0135,wb=cy-.009,wt=cy+.012,rise=wb-base
  k.side(m,F([[z-.0235,base-.0032],[z+.0235,base-.0032],[z+.0235,base+.005],[z-.0235,base+.005]],.0012),.0268,0,.0012)
  for(const d of [-.013,.013])k.gear('steel',.004,12,.0128,.0165,base+.0008,z+d,.1,'x')
  if(rise>.013)k.side(m,F([[z-.0205,base+.003],[z+.0205,base+.003],[z+.0175,wb-.0045],[z-.0175,wb-.0045]],.002),.0225,0,.0018,rise>.018?[slot(z,base+rise*.42,.02,Math.min(.0085,rise*.32))]:[])
  k.side(m,F([[z-.0255,wb-.0075],[z+.0205,wb-.0075],[z+.0225,wb+.002],[z-.018,wb+.002],[z-.0255,wb-.003]],.003),.0278,0,.0024)
  k.run(m,arch(hw,wb,wt,.0082,.0026),z-.019,z+.021,0,.0008)
  k.run(m,arch(hw+.0013,wb,wt+.0013,.0092,.0042),z-.0215,z-.0145,0,.0009);k.run(m,arch(hw+.0009,wb,wt+.0009,.0088,.0033),z+.016,z+.0225,0,.0009)
  k.box('window',0,(wb+wt)/2,z-.0165,hw*2-.0045,wt-wb-.0045,.0012,.0004)
  k.tube('glowRed',.0014,z-.0159,z-.0153,cy+.0035,0,.0014,24)
  k.gear(m,.0068,22,.0132,.0185,wb-.0005,z+.003,.07,'x');k.box('bore',.0186,wb-.0005,z+.003,.0004,.0012,.0085,.0002);for(const d of [-.004,.006])k.box('rubber',-.0143,wb-.0028,z+d,.0018,.0048,.0068,.0008)
  for(const q of [-1,1])for(const d of [-.0125,.0125])k.screw(q*.0138,wb-.0042,z+d,q,.0014)
 }
 // Angled foregrip: a swept polymer wedge with finger ridges.
 function afg(k,y,z,col){
  k.side(col,F([[z-.036,y-.0235],[z+.034,y-.0235],[z+.038,y-.03],[z+.012,y-.0465],[z-.012,y-.0505],[z-.03,y-.0425],[z-.038,y-.032]],.006),.0285,0,.0062,[slot(z-.0,y-.0325,.034,.0075)])
  for(let i=0;i<6;i++)k.box(col,0,y-.0489+i*.0032,z-.0135+i*.0072,.0235,.0024,.0036,.0011).rotation.x=.42
 }
 // Weapon light on an offset mount: finned body, crenellated bezel, a deep
 // reflector behind the lens, a tail switch.
 function light(k,y,z,glowAcc){
  const x=.027,yy=y+.012,X=x+.008
  k.side('black',F([[z-.018,yy-.0065],[z+.022,yy-.0065],[z+.022,yy+.0065],[z-.018,yy+.0065]],.002),.0118,x-.005,.0016);k.gear('steel',.0042,12,x-.0125,x-.009,yy,z+.012,.1,'x')
  k.lathe('black',[[0,z+.05],[.0094,z+.05],[.0104,z+.0475],[.0104,z+.022],[.0096,z+.02],[.0096,z-.014],[.0108,z-.0155],[.0138,z-.029],[.0142,z-.031],[.0142,z-.05],[.0128,z-.0515]],yy,X,32)
  for(let i=0;i<6;i++)k.sector('black',.0094,.0116,0,TAU,z-.0115+i*.0048,z-.0092+i*.0048,yy,X,.0004);k.gear('black',.0109,24,z+.026,z+.044,yy,X,.06)
  k.gear('black',.0146,8,z-.0535,z-.05,yy,X,.14)
  k.lathe('steel',[[.0126,z-.051],[.0085,z-.043],[.003,z-.036],[0,z-.036]],yy,X,28,true);k.tube(glowAcc||'ivory',.0022,z-.0395,z-.0355,yy,X,.0022,12);k.lens(glowAcc||'glass',glowAcc?.006:.0124,z-(glowAcc?.041:.0495),yy,X,-1,.1)
  k.lathe('rubber',[[0,z+.049],[.0068,z+.049],[.0066,z+.0555],[.005,z+.057],[0,z+.0572]],yy,X,20)
 }
 // ================================================================== AR-07
 // The issued rifle, in the close-up rig's own frame (models.js): the bore
 // at y .008, the muzzle at z -.612, the pistol grip under the right glove at
 // z .074, the support glove at z -.249, the optic group at y .124. The holo
 // sight and its reticle stay as they were, so aiming does not move.
 const AR07={kind:'ar',m:'blue',f:'fde',a:'steel',len:.437,hand:-.38,holdZ:-.125,mag:'stanag',stock:'collapsible',top:'none',tip:'hider',under:'afg',light:true,name:'AR-07',cal:'5.56 MM',y:.036,sightAt:.1}
 function ar07(g){
  const k=Arsenal.bench();build(k,AR07)
  const body=Arsenal.bake(k.g);body.name='AR-07 body';body.userData.modern=true
  body.position.set(0,.008-.036,-.124);g.add(body)
  return body
 }
 // The AR-07's holographic sight, in the optic group's frame: the reticle sits
 // at (0,0,.028) and the eye looks down -Z through the window. 2.24.1 lowers
 // it to SIGHT_Y over the rifle's rail on a short riser (it was 8.6 cm up).
 const SIGHT_Y=.094,RAIL_TOP=.0382
 // The issued rifle and its sight unbaked, for the parts view.
 function issued(g,fit){
  const k=Arsenal.bench();build(k,{...AR07,...fit});k.as('Receiver');g.add(k.g);k.g.position.set(0,.008-.036,-.124)
  if(fit?.top)return g
  const optic=new T.Group();optic.position.set(0,SIGHT_Y,.012);g.add(optic);holoRig(optic,true)
  return g
 }
 function holoRig(optic,loose){
  const k=Arsenal.bench().as('Holo sight'),base=RAIL_TOP-SIGHT_Y,top=-.0325
  // Riser: a rail clamp with its throw lever, a column with lightening cuts.
  k.side('black',F([[-.016,base],[.05,base],[.05,base+.006],[-.016,base+.006]],.0015),.03,0,.0015)
  k.side('black',F([[.004,base+.001],[.042,base+.001],[.046,base+.004],[.04,base+.009],[.006,base+.008]],.0025),.004,.0172,.001)
  k.side('black',F([[-.01,base+.005],[.046,base+.005],[.04,top+.001],[-.004,top+.001]],.003),.024,0,.002)
  for(const q of [-1,1])for(const z of [.006,.028])k.box('bore',q*.0121,(base+top)/2+.002,z,.0008,.012,.014,.004)
  holoSight(k,.018,0,top,'black','glowRed',true)
  for(const q of [-1,1])k.mark('CNP  HX-7',q*.0191,-.016,.03,.026,.0065,q)
  k.as('Holo sight');const g=loose?k.g:Arsenal.bake(k.g);optic.add(g)
  // The window glass, just behind the reticle's plane.
  const glass=new T.Mesh(new T.PlaneGeometry(.031,.025),std(0x356575,{metalness:.7,roughness:.22,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.4}))
  glass.position.set(0,.003,-.004);glass.userData.part='Holo sight';optic.add(glass)
  return g
 }
 // ================================================================== sidearms
 // Modern striker pistols on the issued P-9's proportions (same grip and hand
 // place): a longer slide, a compensator, a red dot or an extended magazine
 // make each one its own. s: m frame, top slide, a accent, grip, w width,
 // len slide length, r bore radius, out barrel past the slide, mag extension.
 // 2.26: the slide is open at the port over a real barrel, its serrations are
 // cut ribs, the guard is a true loop and the grip has moulded studs.
 function sidearm(k,s){
  if(s.glow)k.alias({rubber:'black',blue:'black'})
  const y=.062,hw=Math.max(.0118,s.w*.44),ext=Math.max(0,s.len-.19),zf=-.097-ext,X=hw/.01225,sl=s.top,fr=s.m,gw=.0295*Math.min(1.2,X),acc=s.glow?s.a:'ivory'
  const slide=k.part('slide');k.into(slide)
  const sec=(d=0)=>[[-hw+d,-.0088],[-hw+d,.0105],[-hw*.7+d*.5,.0178-d],[hw*.7-d*.5,.0178-d],[hw-d,.0105],[hw-d,-.0088]],P0=-.031,P1=.0165
  // Nose, port and rear. The port is open on the top and the right.
  k.run(sl,sec(),zf,P0,y,.0014);k.run(sl,[[-hw,-.0088],[-hw,.0105],[-hw*.7,.0178],[-hw*.42,.0178],[-hw*.42,.0085],[hw*.62,.0085],[hw*.62,.0022],[hw,.0022],[hw,-.0088]],P0-.0002,P1+.0002,y,.0001);k.run(sl,sec(),P1,.0445,y,.0009);k.run(sl,sec(.0009),.0438,.0785,y,.0004);k.run(sl,sec(),.078,.0862,y,.0013)
  k.box('bore',hw*.1,y+.0087,(P0+P1)/2,hw*1.02,.0005,P1-P0,.0001)
  const rib=(z,n,gap)=>{for(const q of [-1,1])for(let i=0;i<n;i++)k.side(sl,[[z+i*gap,y-.0068],[z+i*gap+.0021,y-.0068],[z+i*gap+.0045,y+.0104],[z+i*gap+.0024,y+.0104]],.0016,q*(hw-.0008),.0004)}
  rib(.0445,8,.0039);if(!s.cuts){for(const q of [-1,1])for(let i=0;i<5;i++){const o=k.box('bore',q*(hw+.00005),y+.0018,zf+.0125+i*.0042,.0004,.0165,.0014,.0002);o.rotation.x=.14}}
  for(const q of [-1,1]){k.box('bore',q*(hw+.0001),y-.0058,(zf+.04)/2,.0004,.0006,.04-zf-.006,.0001);k.pin('bore',.0011,.0004,y-.003,.0665,q*(hw-.0004),10)}
  // Lightening windows with the barrel behind them.
  if(s.cuts)for(let i=0;i<3;i++){const z=zf+.0225+i*.0165;for(const q of [-1,1]){k.side('bore',slot(z,y+.0052,.0118,.0072,.0022,.2),.0005,q*(hw+.0001),.0001);k.side(s.glow?s.a:'steel',slot(z,y+.0052,.0092,.0032,.0014,.2),.0004,q*(hw+.0004),.0001)}k.box('bore',0,y+.0179,z,.0085,.0006,.0112,.0002)}
  // Extractor, slide plate, striker cap.
  k.side('blue',F([[.0185,y+.0052],[.0345,y+.0042],[.0345,y+.0078],[.0185,y+.0085]],.001),.0012,hw+.0001,.0003)
  k.box('black',0,y+.0035,.0866,hw*1.5,.0185,.0014,.0005);k.pin('bore',.0016,.0004,y+.005,.0874,0,10).rotation.y=PI/2
  if(s.dot){k.g.userData.sightAt=.092;k.as('Red dot sight');pistolDot(k,y,s.glow?s.a:'glowRed');k.as('Slide')}
  else{
   k.side('black',F([[.0705,y+.0172],[.0845,y+.0172],[.0845,y+.0252],[.0755,y+.0252]],.001),.0205,0,.001);k.box('bore',0,y+.0241,.079,.0036,.0034,.0145,.0002);for(let i=0;i<4;i++)k.box('bore',0,y+.0192+i*.0014,.0848,.0165,.0004,.0004,.0001)
   for(const q of [-1,1])k.pin(acc==='ivory'?'glowGreen':acc,.00115,.0006,y+.0222,.0849,q*.0058,12).rotation.z+=0,slide.children.at(-1).rotation.y=PI/2
  }
  k.side('black',F([[zf+.0085,y+.0172],[zf+.0185,y+.0172],[zf+.0172,y+.0252],[zf+.0135,y+.0252]],.0008),.0036,0,.0006);k.box(acc,0,y+.0232,zf+.0177,.0021,.0021,.0008,.0003)
  if(!s.glow)k.mark('CANOPY ARMS  '+(s.label||'P-9')+'\n'+(s.cal||'9x19 MM'),-hw-.0001,y+.004,(zf+.042)/2+(s.cuts?.026:0),s.cuts?.036:.05,s.cuts?.0076:.0105)
  k.into()
  // The barrel stays when the slide goes back: crowned muzzle, hood in the port.
  k.as('Barrel').lathe('steel',[[min(s.r,hw*.9)*.52,zf-.0022],[min(s.r,hw*.9)*.7,zf-.0022],[min(s.r*.76,hw*.68),zf-.0012],[min(s.r*.76,hw*.68),P0+.004],[0,P0+.004]],y+.0005,0,26);k.lathe('bore',[[s.r*.52,zf-.0021],[s.r*.48,zf+.02],[0,zf+.02]],y+.0005,0,20)
  k.side('steel',F([[P0+.0012,y-.004],[P1-.0012,y-.004],[P1-.0012,y+.0145],[P1-.006,y+.0163],[P0+.0012,y+.0163]],.0016),hw*1.12,hw*.12,.0022);k.box('bore',hw*.12,y+.0164,P1-.004,hw*.8,.0003,.0008,.0001)
  if(s.can){k.as('Suppressor');smallCan(k,y+.0005,zf-.0022,min(s.r*.76,hw*.68),s.glow?s.m:'black')}
  else if(s.comp){
   k.as('Compensator')
   const r=hw*.94,z0=zf-s.comp,z1=zf-.0024;for(const q of [-1,1]){k.plate('black',z0,z1,[q*r,-.0088],[q*r,.0108],.0028,[slot((z0+z1)/2,.002,s.comp*.42,.0095,.0018)],y);k.plate('black',z0,z1,[q*r,.0108],[q*r*.7,.0174],.0028,[],y)}
   k.plate('black',z0,z1,[-r*.7,.0174],[r*.7,.0174],.0028,[slot(z0+s.comp*.33,0,s.comp*.17,r*.95,.0012),slot(z0+s.comp*.68,0,s.comp*.17,r*.95,.0012)],y);k.plate('black',z0,z1,[-r,-.0088],[r,-.0088],.0028,[],y)
   for(const z of [z0,(z0+z1)/2,z1-.0022])k.run('black',sec(hw-r+.0006),z,z+.0022,y,.0004);k.hole(s.r*.6,z0-.0001,y+.0005)
  }else if(s.out>.01){
   const R=s.r*1.05,z0=zf-s.out;k.lathe('blue',[[s.r*.62,z0],[R*.9,z0],[R,z0+.0015],[R,zf-.0035],[0,zf-.0035]],y+.0005,0,34);k.lathe('bore',[[s.r*.62,z0+.0001],[s.r*.56,z0+.02],[0,z0+.02]],y+.0005,0,24);k.gear('steel',R*1.04,24,z0+.0035,z0+.0095,y+.0005,0,.07);for(let i=0;i<2;i++)k.sector('steel',R*.98,R*1.05,0,TAU,z0+.0145+i*.0085,z0+.0175+i*.0085,y+.0005,0,.0004)
  }
  // Frame: dust cover with an accessory rail, a looped guard, the grip.
  k.as('Frame').side(fr,F([[zf+.0105,y-.0092],[.0862,y-.0092],[.0905,y-.0155],[.084,y-.0305],[-.018,y-.0312],[-.03,y-.0285],[zf+.0105,y-.0262]],.002),hw*1.76,0,.0026)
  {const n=Math.max(2,Math.floor((-.036-zf)/.0125));for(let i=0;i<n;i++)k.box('bore',0,y-.0258,zf+.0215+i*.0125,hw*1.5,.0022,.0045,.0003);for(const q of [-1,1]){k.box(fr,q*hw*.88,y-.0205,(zf-.034)/2+.004,.0016,.0032,-.034-zf-.012,.0007);k.box('bore',q*hw*.885,y-.0238,(zf-.034)/2+.004,.0006,.0014,-.034-zf-.012,.0001)}}
  k.lathe('steel',[[0,zf+.0085],[.003,zf+.0085],[.0034,zf+.0095],[.0034,zf+.02],[0,zf+.02]],y-.0155,0,16);k.pin('bore',.0014,.0004,y-.0155,zf+.0084,0,10).rotation.y=PI/2
  k.side(fr,F([[-.0355,y-.0275],[.0425,y-.0275],[.0455,y-.0435],[.0355,y-.0565],[.0265,y-.0605],[-.0235,y-.0625],[-.0325,y-.0565],[-.0365,y-.0405]],.006,4),.0128,0,.0026,[F([[-.0285,y-.033],[.0305,y-.033],[.0325,y-.0405],[.0275,y-.0505],[.0195,y-.0545],[-.0195,y-.0562],[-.0262,y-.0505],[-.0288,y-.0405]],.005,4)])
  for(let i=0;i<5;i++)k.box('bore',0,y-.038-i*.0044,-.0357+i*.0004,.0092,.0009,.0012,.0002)
  k.as('Trigger').side('black',F([[-.0015,y-.0305],[.0085,y-.0305],[.0065,y-.0395],[.0078,y-.0505],[.0028,y-.0518],[.0008,y-.0425]],.0014),.0072,0,.0012);k.side('steel',F([[.0002,y-.0385],[.002,y-.0385],[.0031,y-.0495],[.0012,y-.0495]],.0006),.0026,-.0002,.0004)
  k.as('Frame').side(fr,F([[.028,y-.028],[.0865,y-.0265],[.0985,y-.0325],[.0965,y-.0395],[.0905,y-.0515],[.1005,y-.095],[.1125,y-.1275],[.1062,y-.134],[.058,y-.134],[.0512,y-.1215],[.0472,y-.104],[.0402,y-.0805],[.0345,y-.059],[.03,y-.044]],.004,3),gw,0,.0072)
  for(const q of [-1,1]){
   const x=q*(gw/2-.0001),pan=F([[.0455,y-.0575],[.0845,y-.0555],[.0915,y-.0775],[.0975,y-.1005],[.1055,y-.1245],[.0635,y-.1265],[.0555,y-.1035],[.0488,y-.079]],.004)
   k.side(s.grip,pan,.0018,x,.0006)
   if(s.grip==='wood'||s.grip==='dark'){checker(k,'dark',x+q*.0008,y-.0915,.0755,.022,.044,q);k.screw(x+q*.0012,y-.0915,.0755,q,.0026)}
   else for(let i=0;i<13;i++)for(let j=0;j<8;j++){const u=(i+.5)/13,z=.0505+u*.0145+(j+.5*(i%2))*.0043,yy=y-.0615-u*.0605;if(z>.0845+u*.0195)continue;k.box(s.grip,x+q*.0011,yy,z,.0009,.0025,.0025,.0002).rotation.x=PI/4}
   // Slide stop, takedown lever, magazine release, pins.
   if(q<0){k.as('Slide stop').side('black',F([[-.002,y-.0098],[.0265,y-.0098],[.0285,y-.0125],[.0255,y-.0155],[.0085,y-.0145],[-.002,y-.0135]],.0012),.0024,q*hw*.93,.0007);for(let i=0;i<4;i++)k.box('bore',q*(hw*.93+.0013),y-.0112,.0165+i*.0024,.0003,.0024,.0009,.0001)}
   k.as('Frame').side('black',F([[-.0215,y-.0135],[-.0105,y-.0135],[-.0105,y-.0175],[-.0215,y-.0175]],.001),.0018,q*hw*.93,.0005)
   k.gear(fr,.0042,14,q*(gw/2-.002),q*(gw/2+.0012),y-.0378,.0365,.1,'x')
   for(const [z,yy] of [[.0415,y-.0195],[.0665,y-.0195]])k.pin('steel',.0014,.0008,yy,z,q*(hw*.88+.0002),12)
  }
  for(let i=0;i<8;i++)k.box('bore',0,y-.058-i*.0082,.0928+i*.0025,.0135,.0009,.0026,.0002)
  for(let i=0;i<3;i++)k.box(fr,0,y-.0735-i*.0135,.0404+i*.0036,.0145,.0046,.0036,.0014)
  // 2.25: the magazine is a part of its own: a steel box raked with the grip
  // (hidden inside it until a reload pulls it out), its base plate and any extension.
  const mg=k.part('mag');k.into(mg)
  k.side(s.glow?fr:'steel',[[.047,y-.033],[.083,y-.033],[.103,y-.133],[.065,y-.133]],.0175*Math.min(1.2,X),0,.0015)
  k.side(fr,F([[.0545,y-.1335],[.1085,y-.1335],[.1125,y-.1405],[.0525,y-.1412]],.0018),gw*.91,0,.002)
  if(s.mag>.01){const e=s.mag;k.body('black',F([[.055,y-.14],[.108,y-.14],[.108+e*.22,y-.14-e],[.056+e*.22,y-.14-e]],.002),.0245,{r:.0014,deep:.0011,both:e>.025?[0,1,2].map(i=>{const u=(i+.35)/3.4,z=.0815+e*.22*u;return slot(z,y-.14-e*u-.003,.038,e*.17,.0016)}):[]});k.side(s.glow?s.a:'black',F([[.0525+e*.22,y-.1395-e],[.1105+e*.22,y-.1395-e],[.1115+e*.22,y-.1475-e],[.0535+e*.22,y-.1475-e]],.002),.0285,0,.002)}
  k.into();Object.assign(k.g.userData,{magKind:'grip',kind:'pistol',boreY:y,boreR:s.r})
  if(s.sight)pistolSight(k,s.sight,y,hw)
  if(s.laser||s.light)pistolRail(k,s.laser?'laser':'light',y,zf)
  k.as('Slide');if(s.glow)for(const q of [-1,1])k.box(s.a,q*(hw+.0003),y-.0035,(zf+.03)/2,.0006,.0013,.03-zf-.012,.0003)
  return k.g
 }
 // A pistol-sized suppressor on the end of the barrel.
 function smallCan(k,y,z,b,m){
  const r=.0152,L=.118
  k.tube('steel',b*.96,z-.012,z+.004,y,0,b*.96,20)
  k.lathe(m,[[b*.7,z-.006],[r*.86,z-.006],[r,z-.0095],[r,z-L*.8],[r*.965,z-L*.81],[r*.965,z-L*.835],[r,z-L*.845],[r,z-L+.003],[r*.93,z-L],[b*.8,z-L]],y,0,38)
  k.gear(m,r*1.025,26,z-.024,z-.0105,y,0,.05);k.lathe('bore',[[b*.8,z-L-.0002],[b*.72,z-L+.018],[0,z-L+.018]],y,0,22)
  for(let i=0;i<6;i++){const a=i*TAU/6+.26,o=k.box('bore',r*.72*cos(a),y+r*.72*sin(a),z-L-.0002,.0016,.003,.0008,.0002);o.rotation.z=a}
 }
 // A light or a laser on the rail under the barrel.
 function pistolRail(k,type,y,zf){
  k.as(type==='laser'?'Laser':'Weapon light')
  const z=Math.max(zf+.036,-.066),yy=y-.0405
  k.side('black',F([[z-.024,y-.026],[z+.022,y-.026],[z+.024,y-.031],[z+.022,y-.052],[z-.024,y-.052],[z-.027,y-.048],[z-.027,y-.03]],.0025),.0225,0,.0028)
  k.side('steel',F([[z+.008,y-.0275],[z+.016,y-.0275],[z+.016,y-.0325],[z+.008,y-.0325]],.0012),.0265,0,.0008)
  if(type==='laser'){for(const q of [-.0048,.0048]){k.gear('black',.0042,16,z-.0305,z-.0265,yy,q,.07);k.lens('glass',.0032,z-.0306,yy,q,-1,.2)}k.g.userData.laser=[-.0048,yy,z-.0315]}
  else{k.lathe('black',[[0,z-.024],[.0102,z-.026],[.0114,z-.034],[.0114,z-.041],[.0104,z-.0425]],yy,0,28);k.lathe('steel',[[.0102,z-.0418],[.0062,z-.0345],[0,z-.0345]],yy,0,24,true);k.tube('ivory',.0018,z-.0375,z-.0345,yy,0,.0018,10);k.lens('glass',.0098,z-.0405,yy,0,-1,.1)}
  k.box('rubber',0,yy,z+.0245,.012,.007,.002,.0008)
 }
 // A miniature reflex sight on the slide: a low body, an open arch, the glass.
 function pistolDot(k,y,acc){
  k.side('black',F([[.038,y+.0172],[.0805,y+.0172],[.0805,y+.0215],[.0775,y+.0245],[.038,y+.0245]],.0016),.0235,0,.0016)
  k.run('black',arch(.0125,.0235,.0425,.0062,.0024),.0395,.0475,y,.0008);for(const q of [-1,1])k.side('black',F([[.0465,y+.0235],[.0675,y+.0235],[.0475,y+.0345]],.0015),.0022,q*.0114,.0006)
  k.box('window',0,y+.0325,.0432,.0205,.0165,.0008,.0003);k.tube(acc,.0011,.0436,.044,y+.0335,0,.0011,20)
  for(const q of [-1,1])k.post('steel',.0017,y+.0242,y+.0249,.0605,q*.0072,12);k.box('rubber',-.0119,y+.0212,.0595,.0012,.0042,.0068,.0005)
 }
 // The AR-07's 40-round magazine (gunsmith part), a little wider than the 30
 // so it covers it. Arsenal frame, bore at y .036.
 function longMag(){const k=Arsenal.bench();magazine(k,{mag:'stanag',magCol:'black',wide:1.07,len40:1},.036,1.07,false);return Arsenal.bake(k.g)}
 // A gun by spec, for previews and tests.
 function preview(name){
  const specs={ar:{kind:'ar',m:'blue',f:'fde',a:'steel',len:.49,hand:-.39,mag:'stanag',stock:'collapsible',top:'holo',tip:'hider',under:'afg',light:true,name:'AR'}}
  return build(Arsenal.bench(),specs[name]||specs.ar)
 }
 let M=()=>Arsenal.materials()
 // What each found gun is built as. Merged over Arsenal's longSpecs, which keep
 // the length, fore-end, colours and the legendary heads.
 const specs={
  3:{kind:'bolt',f:'od',mag:'short',stock:'precision',top:'scope',tip:'brake',bipod:1,knob:1},
  5:{kind:'shotgun',m:'blue',f:'wood',a:'brass',len:.65,hand:-.325,mag:'tube',stock:'wood',top:'irons',bore:1.5,shells:1,shield:1,cal:'12 GA'},
  7:{kind:'ak',m:'blue',f:'wood',a:'steel',len:.545,hand:-.31,mag:'curve',magCol:'worn',stock:'wood',top:'irons',tip:'brake',gripWood:1,skin:1,cal:'7.62x39'},
  // 2.26: the camp and legendary rifles that were still hand-made blocks.
  9:{kind:'ar',m:'blue',f:'black',a:'red',len:.6,hand:-.4,mag:'box',stock:'precision',top:'scope',tip:'supp',hg:'rib',wrap:-.2,cal:'.308 WIN'},
  12:{kind:'shotgun',semi:1,m:'enamel',f:'enamel',a:'glowOrange',len:.52,hand:-.36,mag:'drum',magCol:'brass',stock:'fixed',top:'irons',tip:'dragon',bore:1.55,glow:1,gripCol:'black',rib:1,alias:{rubber:'black',blue:'black'}},
  13:{kind:'bolt',m:'anod',f:'black',a:'glowOrange',len:.84,hand:-.48,mag:'box',stock:'precision',top:'scope',scopeRing:1,tip:'brake',big:1.7,bipod:1,knob:1,bore:1.25,glow:1,barrel:'steel'},
  14:{kind:'ar',m:'obsidian',f:'obsidian',a:'glowMythic',len:.62,hand:-.3,mag:'curve',stock:'skeleton',top:'reflex',tip:'halo',hg:'rib',glow:1},
  15:{kind:'battle',m:'ceramic',f:'ceramic',a:'glowMythic',len:.73,hand:-.46,mag:'box',stock:'precision',top:'scope',scopeRing:1,tip:'shroud',hg:'mlok',glow:1,gripCol:'black',magCol:'black'},
  18:{kind:'smg',f:'black',stock:'fold',top:'red',tip:'comp',magLen:.17},
  19:{kind:'smg',slab:1,f:'fde',mag:'stick',magLen:.19,magCurve:.02,stock:'collapsible',top:'holo',tip:'brake',under:'vfg'},
  20:{kind:'smg',slab:1,m:'grey',f:'black',mag:'stick',magLen:.17,stock:'collapsible',top:'red',tip:'supp',wide:1.08,light:1},
  21:{kind:'classic',f:'wood',mag:'short',stock:'wood',top:'irons'},
  22:{kind:'ar',f:'black',mag:'stanag',stock:'collapsible',top:'red',tip:'brake',under:'vfg',light:1,hg:'rib'},
  23:{kind:'bullpup',f:'od',mag:'bull',stock:'bull',top:'holo',tip:'hider'},
  24:{kind:'battle',m:'blue',f:'fde',mag:'box',stock:'collapsible',top:'holo',tip:'brake',under:'afg',wide:1,hg:'mlok'},
  25:{kind:'lever'},
  26:{kind:'shotgun',semi:1,f:'black',stock:'collapsible',top:'irons'},
  27:{kind:'shotgun',f:'dark',stock:'wood',top:'irons'},
  28:{kind:'lmg',f:'od',stock:'fixed',top:'red',tip:'hider',wide:1,hg:'rib'},
  29:{kind:'bolt',f:'wood',stock:'wood',top:'lpvo',tip:null},
  30:{kind:'bolt',m:'grey',f:'black',stock:'precision',top:'scope'},
  31:{kind:'ak',f:'wood',stock:'wood',top:'irons',tip:'brake'},
  32:{kind:'smg',slab:1,mag:'stick',magLen:.18,magCurve:.03,stock:'collapsible',top:'red'},
  33:{kind:'ar',mag:'stanag',stock:'fixed',top:'holo',hg:'rib'},
  34:{/* shelved: Stormcaller */kind:'battle',top:'red',hg:'hex'},
  35:{kind:'launcher',stock:'fixed'},
  38:{kind:'smg',stock:'fold'},
  39:{kind:'classic'},
  40:{kind:'smg',stock:'fold',top:'red'},
  42:{kind:'lmg',stock:'fixed',top:'red',wide:1,alias:{glowRed:'glowOrange'}},
  45:{kind:'smg',mag:'stick',magCurve:.02,stock:'fold',top:'red'},
  47:{kind:'shotgun',stock:'fixed'},
  48:{kind:'bolt',stock:'precision',scopeRing:1},
  49:{kind:'launcher',stock:'fixed',hg:'hex'}}
 return {build,sidearm,mount,pistolSight,AR07,railTop,parts:{F,slot,grip,stock,trigger,pins,selector,checker,cup,prongHider,brake,barrel,pad:null},ar07,holoRig,issued,longMag,preview,specs,SIGHT_Y}
})()
