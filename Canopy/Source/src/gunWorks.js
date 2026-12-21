// GunWorks: modern firearm modelling for Canopy (2.24). Every found long gun,
// the issued AR-07 and the sniper are built here from real proportions: a
// split upper and lower receiver with a flared magwell, free-float handguards
// with lightening slots, a flat-top rail, flash hiders and brakes, polymer
// magazines with ribs and a witness window, collapsible and precision stocks,
// textured grips, and modern optics (holographic, mini red dot, variable
// scope). All original designs; no real maker's marks. Frame and units are
// Arsenal's: metres, -Z is the muzzle, y is the bore line.
const GunWorks=(()=>{
 // Each archetype keeps the hand anchors the old bench used, so the hands and
 // sight line in gunHold still fit: grip front at z .155, trigger at z .12,
 // magwell between z 0 and .06, receiver from z -.08 to .22.
 function build(k,s){
  const y=s.y??.036,kind=s.kind||'ar',glow=!!s.glow,W=s.wide||1
  const metal=glow?s.m:(s.m==='brass'?'blue':s.m),furn=s.f,acc=s.a
  const b=.0088*(s.bore||1),tip=-s.len,hand=s.hand,shotgun=(s.bore||1)>=1.4&&kind!=='launcher'
  const aim=(s.sightAt??.1)-y // height of the sight line over the bore
  const poly=['black','fde','od','carbon','grey'].includes(furn)||glow
  const body=kind==='classic'||kind==='lever'?'blue':metal
  // ---------------------------------------------------------------- barrel
  k.tube(glow?metal:'blue',b,tip,-.06,y,0,b,28);k.hole(b*(shotgun?.8:.48),tip,y)
  muzzle(k,s,y,b,tip,shotgun)
  // ---------------------------------------------------------------- fore-end
  if(kind==='ar'||kind==='battle'||kind==='lmg')mlok(k,s,y,hand,W,glow?acc:null,kind==='lmg')
  else if(kind==='ak')akGuard(k,s,y,hand)
  else if(kind==='smg')smgGuard(k,s,y,Math.min(hand,tip+.055))
  else if(kind==='bolt')chassisGuard(k,s,y,hand)
  else if(kind==='shotgun')pumpGuard(k,s,y,hand,b)
  else if(kind==='bullpup')bullGuard(k,s,y,hand)
  else woodGuard(k,s,y,hand,b)
  if(s.mag==='tube'){const r=b*(shotgun?.95:1.05);k.tube(body,r,tip+.07,-.06,y-(shotgun?.026:.024),0,r,22);k.tube(body,r*1.12,tip+.064,tip+.08,y-(shotgun?.026:.024),0,r*1.12,22);k.hole(r*.45,tip+.064,y-(shotgun?.026:.024))}
  // ---------------------------------------------------------------- receiver
  ;({ar:arReceiver,battle:battleReceiver,lmg:lmgReceiver,ak:akReceiver,smg:smgReceiver,bolt:boltReceiver,shotgun:shotgunReceiver,classic:classicReceiver,lever:classicReceiver,bullpup:bullReceiver,launcher:battleReceiver}[kind]||arReceiver)(k,s,y,W,glow)
  // ---------------------------------------------------------------- magazine
  // 2.25: the magazine is its own part, so a reload can take it out.
  {const mg=k.part('mag');k.into(mg);magazine(k,s,y,W,glow);k.into();Object.assign(k.g.userData,{magKind:s.mag,kind,boreY:y,boreR:b})}
  // ---------------------------------------------------------------- trigger, grip
  if(kind!=='classic'&&kind!=='lever'&&kind!=='bullpup'){trigger(k,y,glow?s.m:'black');grip(k,y,glow?s.m:(furn==='wood'||furn==='dark'?'black':furn==='tape'?'black':furn),glow)}
  else if(kind==='bullpup'){trigger(k,y,glow?s.m:'black');grip(k,y,glow?s.m:furn,glow)}
  else{k.guard('blue',.08,.165,y-.038,.034);k.trigger(.12,y-.04)}
  if(s.lever)k.wire('brass',[[0,y-.036,.05],[0,y-.07,.07],[0,y-.078,.12],[0,y-.1,.17],[0,y-.1,.215],[0,y-.07,.215],[0,y-.044,.18]],.0042,34)
  // ---------------------------------------------------------------- stock
  stock(k,s,y,glow)
  // ---------------------------------------------------------------- sights
  sights(k,s,y,aim,glow)
  // ---------------------------------------------------------------- kit
  // Foregrips go where the support hand holds the gun (gunHold), not by the muzzle.
  const held=s.holdZ??hand+.08
  if(s.under==='afg')angled(k,y,held-.095,glow?s.m:furn==='fde'?'fde':'black')
  if(s.under==='vfg')vertical(k,y,held-.07,glow?s.m:furn==='fde'?'fde':'black')
  if(s.light)torch(k,y,hand,glow?acc:null)
  if(s.laser)laser(k,y,hand,aim)
  if(s.bipod)bipod(k,y,hand,glow?s.m:'black')
  if(s.shells)saddle(k,y,W,glow?'hullGreen':'hull')
  if(!glow){const cal=s.cal||(shotgun?'12 GA':s.top==='scope'?'.308 WIN':(s.bore||1)>1.1?'7.62x39':kind==='smg'?'9x19 MM':'5.56 MM');k.mark('CANOPY ARMS CO.\n'+(s.name||'').toUpperCase()+'  '+cal,-.0132*W-(kind==='ak'?.003:0),y-.026,.03,.06,.011)}
  if(glow)glowLines(k,s,y,W)
  sling(k,y,s)
  return k.g
 }

 // ================================================================== barrel ends
 function muzzle(k,s,y,b,tip,shotgun){
  const t=s.tip
  if(!t&&shotgun){k.ring('blue',b*.98,.0011,y,tip+.0008);return}
  if(!t||t==='hider'){prongHider(k,y,b,tip);return}
  if(t==='brake'){
   // Two-chamber brake: a flat-sided block with two big side ports and a top vent row.
   const r=b*1.62
   k.run('black',[[-r*.84,r*.9],[-r,r*.55],[-r,-r*.55],[-r*.84,-r*.9],[r*.84,-r*.9],[r,-r*.55],[r,r*.55],[r*.84,r*.9]],tip-.064,tip+.004,y,.0012);k.hole(b*.62,tip-.064,y)
   for(let i=0;i<2;i++)for(const q of [-1,1])k.box(s.glow?s.a:'bore',q*r*1.005,y,tip-.05+i*.024,.0018,r*1.1,.0125,.0006)
   for(let i=0;i<3;i++)k.box('bore',0,y+r*.905,tip-.013+i*.005,.004,.0012,.0024,.0004)
   k.ring('black',b*1.12,.0015,y,tip+.005)
   return
  }
  if(t==='comp'){
   const r=b*1.4;k.tube('black',r,tip-.046,tip+.004,y,0,r*.92,24);k.hole(b*.6,tip-.046,y)
   for(let i=0;i<3;i++)for(const a of [PI/2-.6,PI/2,PI/2+.6]){const o=k.box('bore',r*cos(a),y+r*sin(a),tip-.036+i*.011,.0034,.0012,.0042,.0005);o.rotation.z=a-PI/2}
   return
  }
  if(t==='supp'){can(k,y,b,tip);return}
  // Legendary and mythic heads (unchanged shapes from 2.22, kept for their powers).
  if(t==='fat'){k.tube(s.glow?s.f:'black',b*1.9,tip-.02,tip+.1,y);k.hole(b*.7,tip-.02,y);for(let i=0;i<4;i++)k.ring(s.glow?s.a:'worn',b*1.9,.0016,y,tip+i*.025)}
  if(t==='coil'){for(let i=0;i<7;i++)k.ring(i%2?s.f:s.a,.017+.001*i,.0022,y,tip+.004+i*.026);for(const q of [-1,1])k.side(s.m,[[tip-.05,y+.003],[tip+.12,y+.02],[tip+.12,y-.016],[tip-.02,y-.008]],.006,q*.021)}
  if(t==='spear'){k.tube('steel',.004,tip-.09,tip+.06,y);k.tube('steel',.0125,tip-.17,tip-.09,y,0,.0006);for(const q of [-1,1]){const o=k.box('steel',q*.009,y,tip-.088,.0035,.004,.03,.001);o.rotation.y=-q*.5}k.ring('tape',.014,.004,y-.032,tip+.2);k.pin('worn',.018,.026,y-.032,tip+.2)}
  if(t==='crown'){k.ring(s.f,b*2.3,.0026,y,tip+.02);for(let i=0;i<7;i++){const a=i*TAU/7+PI/2,o=k.box(i%2?s.a:s.f,b*2.3*cos(a),y+b*2.3*sin(a),tip-.004,.004,.004,.05,.001);o.rotation.z=a}}
  if(t==='triple'){for(let i=0;i<3;i++){const a=i*TAU/3+PI/2,x=.017*cos(a),q=y+.017*sin(a);k.tube(s.m,b*.85,tip-.03,tip+.14,q,x);k.ring(s.a,b*.9,.0018,q,tip-.03,x)}}
  if(t==='star'){k.ring(s.a,.024,.003,y,tip+.03);for(let i=0;i<5;i++){const a=i*TAU/5+PI/2,o=k.box(i%2?s.f:s.a,.034*cos(a),y+.034*sin(a),tip+.03,.007,.024,.012,.002);o.rotation.z=a-PI/2}}
  if(t==='thorn'){for(let i=0;i<9;i++){const a=i*2.4,o=k.box(s.a,b*1.6*cos(a),y+b*1.6*sin(a),tip+.03+i*.03,.003,.003,.016,.0005);o.rotation.x=.6;o.rotation.z=a}}
  if(t==='lantern'){k.tube(s.a,.011,tip+.015,tip+.075,y);for(let i=0;i<4;i++){const a=i*TAU/4+PI/4;k.box(s.f,.017*cos(a),y+.017*sin(a),tip+.045,.003,.003,.075,.001)}k.ring(s.f,.018,.0025,y,tip+.01);k.ring(s.f,.018,.0025,y,tip+.08)}
  if(t==='maw'){k.tube(s.m,.036,tip-.03,tip+.07,y,0,.025);k.ring(s.a,.033,.0032,y,tip-.03);k.ring(s.a,.027,.0022,y,tip+.045);for(let i=0;i<3;i++){const a=i*TAU/3+PI/2;k.box('ceramic',.036*cos(a),y+.036*sin(a),tip,.008,.008,.1,.003)}}
 }

 // ================================================================== fore-ends
 // Free-float M-LOK handguard: a rounded octagon, long slots on the 45s and the
 // bottom, a continuous top rail, an index line and an end cap.
 function mlok(k,s,y,hand,W,glowAcc,heavy){
  const f=s.f==='wood'||s.f==='dark'?'black':s.f,r=heavy?1.18:1,hx=.0205*W*r,top=.021*W*r,bot=-.0245*W*r
  const oct=squircle(hx,top,bot,3.2,44)
  k.run(f,oct,hand,-.058,y,.0018)
  // End cap and the barrel nut join.
  k.run(f,squircle(hx*1.06,top*1.05,bot*1.05,3.2,44),hand-.004,hand+.008,y,.0012)
  // A hand stop where the guard meets the receiver.
  k.run(f,squircle(hx*1.08,top*.9,bot*1.06,3.2,44),-.074,-.062,y,.0012)
  k.ring('black',b0(s)*1.25,.0016,y,hand-.004)
  const n=Math.max(2,Math.floor((-.1-hand)/.044))
  for(let i=0;i<n;i++){const z=hand+.034+i*.044
   for(const q of [-1,1]){
    // Side slots on the flats, angled slots on the lower 45s.
    k.box(glowAcc&&i%2?glowAcc:'bore',q*(hx+.0001),y-.002,z,.0012,.0068,.026,.0015)
    const o=k.box('bore',q*hx*.82,y+bot*.78,z,.0012,.006,.026,.0015);o.rotation.z=q*.7
   }
   k.box('bore',0,y+bot-.0001,z,.0066,.0012,.026,.0015)
   // Lightening cuts between slots, small and round.
   if(i<n-1)for(const q of [-1,1])k.box('bore',q*(hx+.0001),y-.002,z+.022,.0011,.0034,.0034,.0016)
  }
  k.rail(hand+.006,-.06,y+top+.0062,0,.0195*W,glowAcc?s.m:'black')
  for(const q of [-1,1])k.box('bore',q*(hx-.0004),y+top*.72,(hand-.06)/2,.0008,.0008,-hand-.08,.0002)
  // Gas block under the guard does not show; a QD sling cup does.
  k.pin('steel',.0045,.0032,y-.006,-.075,-hx-.0016,16);k.hole(.0022,-.075,y-.006,-hx-.003)
 }
 const b0=s=>.0088*(s.bore||1)
 function akGuard(k,s,y,hand){
  const f=s.f,z1=-.07,z0=Math.max(hand,-.31)
  // Lower handguard: carved, with the classic palm swell and finger grooves.
  const low=[[-.0175,.008],[-.021,-.004],[-.0205,-.016],[-.014,-.026],[.014,-.026],[.0205,-.016],[.021,-.004],[.0175,.008]]
  k.run(f,low,z0,z1,y-.003,.004)
  for(let i=0;i<4;i++)for(const q of [-1,1])k.box('bore',q*.0208,y-.013,z0+.03+i*.04,.001,.0035,.024,.0012)
  // Gas tube and upper guard over the barrel.
  k.tube('blue',.0072,z0-.06,z1+.01,y+.019,0,.0072,18)
  k.run(f,[[-.0135,.006],[-.014,-.003],[.014,-.003],[.0135,.006],[.009,.0115],[-.009,.0115]],z0+.01,z1+.004,y+.019,.003)
  k.box('blue',0,y+.008,z0-.05,.017,.04,.024,.002);k.box('blue',0,y-.004,z1+.008,.024,.032,.014,.002)
  // Front sight post on its block, near the muzzle.
  const fz=-s.len+.075;k.tube('blue',b0(s)*1.6,fz-.012,fz+.012,y,0,b0(s)*1.6,18);k.side('blue',[[fz-.012,y+b0(s)],[fz-.006,y+.05],[fz+.006,y+.05],[fz+.012,y+b0(s)]],.007)
  for(const q of [-1,1])k.side('blue',[[fz-.006,y+.042],[fz-.004,y+.066],[fz+.004,y+.066],[fz+.006,y+.042]],.0022,q*.0068)
  k.post('blue',.0013,y+.05,y+.0645,fz,0,8)
  if(s.rail)k.rail(z0+.02,z1-.01,y+.032,0,.019,'black')
 }
 function smgGuard(k,s,y,hand){
  const f=s.f==='tape'?'black':s.f
  const sec=[[-.017,.014],[-.021,.004],[-.021,-.012],[-.014,-.022],[.014,-.022],[.021,-.012],[.021,.004],[.017,.014]]
  k.run(f,sec,hand,-.058,y-.002,.003)
  for(let i=0;i<Math.floor((-.07-hand)/.024);i++)for(const q of [-1,1])k.box('bore',q*.0211,y-.006,hand+.02+i*.024,.001,.0026,.014,.0012)
  k.box('black',0,y-.026,(hand-.064)/2+.006,.012,.004,-hand-.076,.001)
  if(s.f==='tape'){for(let i=0;i<5;i++)k.ring('tape',.0215,.0026,y-.004,hand+.015+i*.02)}
 }
 function chassisGuard(k,s,y,hand){
  const f=s.f==='wood'||s.f==='dark'?s.f:poly(s.f)
  if(f==='wood'||f==='dark'){
   // Sporter stock fore-end, carved round with a schnabel tip.
   k.run(f,[[-.019,.008],[-.022,-.008],[-.016,-.028],[.016,-.028],[.022,-.008],[.019,.008]],hand,-.06,y-.006,.004)
   k.side(f,[[hand-.012,y-.006],[hand+.002,y],[hand+.002,y-.034],[hand-.008,y-.03]],.03,0,.006)
   return
  }
  // Aluminium chassis fore-end: flat sides, a tall slot row, an ARCA rail under it.
  const sec=[[-.022,.018],[-.024,.006],[-.024,-.02],[-.02,-.03],[.02,-.03],[.024,-.02],[.024,.006],[.022,.018]]
  k.run(f,sec,hand,-.058,y-.004,.002)
  for(let i=0;i<Math.floor((-.1-hand)/.05);i++)for(const q of [-1,1])k.box('bore',q*.0241,y-.007,hand+.035+i*.05,.0012,.012,.032,.002)
  k.box('black',0,y-.0355,(hand-.06)/2,.026,.006,-hand-.07,.002)
  for(let i=0;i<10;i++)k.box('bore',0,y-.0388,hand+.02+i*(-hand-.09)/10,.024,.0008,.003,.0003)
  k.rail(hand+.006,-.06,y+.022,0,.019,'black')
 }
 function pumpGuard(k,s,y,hand,b){
  // The pump: a ribbed polymer slide over the magazine tube.
  const p=k.part('pump'),f=s.f==='wood'||s.f==='dark'?s.f:poly(s.f)
  k.into(p).run(f,[[-.02,.004],[-.0235,-.014],[-.019,-.04],[.019,-.04],[.0235,-.014],[.02,.004]],hand+.03,hand+.2,y-.004,.004)
  if(f!=='wood'&&f!=='dark')for(let i=0;i<9;i++)for(const q of [-1,1])k.box('bore',q*.0236,y-.019,hand+.05+i*.016,.001,.016,.0035,.0008)
  else for(let i=0;i<6;i++)k.ring('dark',.0215,.0018,y-.018,hand+.06+i*.022)
  k.into()
 }
 function bullGuard(k,s,y,hand){
  const f=s.glow?s.f:poly(s.f)
  k.run(f,[[-.021,.02],[-.025,.004],[-.025,-.018],[-.016,-.034],[.016,-.034],[.025,-.018],[.025,.004],[.021,.02]],hand,-.03,y-.002,.004)
  for(let i=0;i<Math.floor((-.06-hand)/.03);i++)for(const q of [-1,1])k.box('bore',q*.0251,y-.008,hand+.025+i*.03,.001,.009,.018,.0015)
 }
 function woodGuard(k,s,y,hand,b){
  const f=s.f==='black'?'wood':s.f
  k.run(f,[[-.0215,.012],[-.0245,-.008],[-.0175,-.027],[.0175,-.027],[.0245,-.008],[.0215,.012]],hand,-.07,y-.006,.004)
  k.ring('blue',.0232,.0022,y-.006,hand+.004);k.ring('blue',.0235,.0017,y-.006,-.074)
  if(s.top==='irons'||!s.top){const fz=-s.len+.03;k.tube('blue',b*1.5,fz-.01,fz+.01,y,0,b*1.5,18);k.side('blue',[[fz-.008,y+b],[fz-.004,y+.06],[fz+.004,y+.06],[fz+.008,y+b]],.005);k.box('brass',0,y+.0595,fz,.0016,.002,.001,.0003)}
 }
 const poly=f=>['wood','dark','tape','worn','blue'].includes(f)?'black':f

 // ================================================================== receivers
 // Forged-look upper and lower, split at the pivot line. Right side: ejection
 // port with its hinged cover, forward assist, brass deflector. Left side:
 // bolt catch, mag release, selector with its arc. Charging handle at the back.
 function arReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='worn'?'worn':s.m==='brass'?'blue':s.m,w=.026*W
  // Upper: a clean slab with a raised rail spine.
  k.side(m,F([[-.072,y+.013],[-.068,y+.016],[.17,y+.016],[.176,y+.01],[.176,y-.012],[-.06,y-.012],[-.072,y-.004]],.003),w,0,.0025)
  // The raised fence along each side of the upper and the delta ring at its nose.
  for(const q of [-1,1])k.box(m,q*(w/2+.0006),y+.006,.05,.0016,.003,.2,.0008)
  k.lathe(m,[[.001,-.084],[.0175,-.084],[.0185,-.08],[.0185,-.074],[.0165,-.071],[.001,-.071]],y,0,24)
  k.run(m,[[-.0105,0],[-.0105,.004],[-.008,.0065],[.008,.0065],[.0105,.004],[.0105,0]],-.072,.172,y+.016,.0008)
  k.rail(-.068,.172,y+.0302,0,.0195*W,m)
  // Ejection port and cover, the bolt carrier showing through.
  const xr=w/2+.0002
  k.box('bore',xr,y+.0025,.068,.0012,.0128,.056,.0012)
  k.box(m,xr+.0009,y-.0088,.066,.0012,.0048,.06,.0008);k.box('steel',xr+.0016,y-.0068,.095,.0012,.0016,.0024,.0004)
  // Forward assist and brass deflector.
  k.box(m,xr+.003,y+.009,.112,.007,.014,.022,.0025);{const o=k.tube(m,.0062,.122,.152,y+.003,xr+.006,.0062,18);o.rotation.y=-.38;o.position.x+=.002}
  k.pin('steel',.0055,.003,y+.003,.153,xr+.0145,14)
  // Charging handle: a T at the very back of the upper with its latch.
  const ch=k.part('bolt')
  k.into(ch).box('bore',xr-.0008,y+.002,.07,.0014,.0098,.048,.001);k.box('steel',xr-.0002,y+.002,.064,.001,.0062,.036,.0006);k.into()
  k.box(m,0,y+.022,.184,.012,.009,.02,.0018);k.box(m,0,y+.022,.196,.034,.0085,.012,.003);for(const q of [-1,1])k.box('steel',q*.0145,y+.0225,.2,.006,.0048,.004,.001)
  // Lower: magwell flare, the trigger guard web, the rear buttress.
  k.side(m,F([[-.034,y-.012],[.172,y-.012],[.178,y-.016],[.178,y-.034],[.17,y-.044],[.134,y-.044],[.122,y-.04],[.06,y-.04],[.058,y-.046],[.052,y-.062],[-.016,y-.062],[-.022,y-.05],[-.034,y-.034]],.003),w*.98,0,.0025)
  // Magwell rim and a relief panel on each side of the lower.
  for(const q of [-1,1]){k.side(m,F([[-.03,y-.052],[.058,y-.052],[.054,y-.062],[-.022,y-.062]],.002),.0016,q*(w*.49+.0007),.0006)
   k.side(m,F([[.068,y-.016],[.168,y-.016],[.172,y-.022],[.168,y-.036],[.128,y-.038],[.07,y-.036]],.003),.0012,q*(w*.49+.0005),.0005)}
  // Bosses round the pivot and takedown pins, the trigger pocket web.
  for(const q of [-1,1])for(const [z,yy] of [[-.024,y-.024],[.158,y-.02]])k.pin(m,.0062,.0012,yy,z,q*(w*.49+.0004),20)
  // Flared mouth of the magwell and its front ridge.
  k.box(m,0,y-.0605,.017,w*1.12,.004,.072,.0012);k.side(m,[[-.034,y-.034],[-.028,y-.03],[-.024,y-.058],[-.03,y-.058]],w*.9,0,.0015)
  // Takedown and pivot pins, bolt catch, mag release, selector.
  for(const [z,yy] of [[-.024,y-.024],[.158,y-.02]])for(const q of [-1,1])k.pin('steel',.0034,.0022,yy,z,q*(w/2+.0004),14)
  for(const q of [-1,1])k.pin('steel',.0025,.0014,y-.03,.1,q*(w/2+.0004),12),k.pin('steel',.0025,.0014,y-.03,.124,q*(w/2+.0004),12)
  const xl=-w/2-.0008
  k.side(m,[[.03,y-.02],[.046,y-.02],[.05,y-.034],[.034,y-.038]],.0024,xl)
  k.pin(m,.0052,.0032,y-.036,.055,w/2+.0015,16);k.pin('bore',.0024,.0006,y-.036,.055,w/2+.0032,10)
  {k.pin(m,.0065,.0026,y-.023,.142,xl-.001,18);const sel=k.box(m,xl-.0026,y-.023,.135,.0016,.0046,.016,.0009);sel.rotation.x=-.4
   for(const a of [-.45,.2,.85])k.box('glowRed',xl+.0001,y-.023+.0115*sin(a+1.7),.142-.0115*cos(a+1.7),.0006,.0018,.0018,.0003)}
  // Rear: receiver extension and its castle nut.
  if(s.stock!=='bull'&&s.stock!=='collapsible'&&s.stock!=='skeleton'){k.tube('blue',.0168,.176,.2,y-.006,0,.0168,20);for(let i=0;i<4;i++){const o=k.box('bore',.0168*cos(i*PI/2),y-.006+.0168*sin(i*PI/2),.188,.004,.004,.006,.0006);o.rotation.z=i*PI/2}}
 }
 // Battle rifle: a tall machined upper with a long rail and side charging
 // handle; a polymer lower in the furniture colour.
 function battleReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m,w=.03*W,f=glow?s.f:poly(s.f)
  k.side(m,[[-.075,y+.021],[.18,y+.021],[.188,y+.012],[.188,y-.014],[-.075,y-.014]],w,0,.003)
  k.rail(-.07,.188,y+.034,0,.02*W,m)
  for(const q of [-1,1])k.box('bore',q*(w/2+.0001),y+.008,.06,.0008,.0028,.22,.0006)
  const ch=k.part('bolt');k.into(ch).box('black',-w/2-.006,y+.008,-.01,.012,.01,.014,.003);k.box('steel',-w/2-.002,y+.008,-.01,.004,.005,.008,.001);k.into()
  k.box('bore',w/2+.0002,y+.002,.07,.0012,.0128,.06,.0012)
  k.side(f,[[-.03,y-.014],[.19,y-.014],[.196,y-.03],[.19,y-.046],[.13,y-.046],[.12,y-.04],[.062,y-.04],[.058,y-.064],[-.02,y-.064],[-.03,y-.04]],w*1.02,0,.004)
  for(const q of [-1,1])k.pin('steel',.0034,.0022,y-.028,.16,q*(w/2+.0006),14),k.pin('steel',.0034,.0022,y-.026,-.02,q*(w/2+.0006),14)
  {const xl=-w/2-.0008;k.pin(m,.0065,.0026,y-.024,.142,xl-.001,18);const sel=k.box(m,xl-.0026,y-.024,.135,.0016,.0046,.016,.0009);sel.rotation.x=-.4}
 }
 function lmgReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m,w=.042*W
  k.side(m,[[-.08,y+.026],[.2,y+.026],[.21,y+.012],[.21,y-.04],[-.08,y-.044]],w,0,.003)
  // Feed cover with its latch and a top rail, the feed tray under it.
  const cover=k.part('belt');k.into(cover).side(m,[[-.03,y+.026],[.13,y+.026],[.13,y+.04],[-.024,y+.042]],w*.92,0,.003);k.rail(-.02,.125,y+.051,0,.019,m);k.into()
  k.box('steel',0,y+.03,.14,.03,.006,.02,.002)
  for(const q of [-1,1]){k.box('bore',q*(w/2+.0001),y-.012,.06,.0008,.0009,.27,.0002);for(const z of [-.05,.06,.17])k.screw(q*(w/2+.0005),y-.03,z,q,.003)}
  // Carry handle over the barrel join.
  k.wire('black',[[0,y+.026,-.085],[0,y+.06,-.09],[0,y+.07,-.13],[0,y+.06,-.17],[0,y+.03,-.175]],.0055,20)
  k.box('bore',w/2+.0002,y-.004,.07,.0012,.018,.06,.0012)
  const ch=k.part('bolt');k.into(ch).box('black',w/2+.008,y-.004,-.02,.014,.012,.016,.004);k.into()
  // Heat shield over the barrel ahead of the guard.
  if(!s.tip||s.tip==='brake'){for(let i=0;i<8;i++)for(const a of [PI/2-.5,PI/2,PI/2+.5]){const o=k.box('black',.0125*cos(a),y+.0125*sin(a),-s.len+.12+i*.024,.005,.0016,.016,.0008);o.rotation.z=a-PI/2}}
 }
 // Kalashnikov family: stamped sheet receiver, a ribbed dust cover with its
 // curved top, rivets, the big selector lever and the charging handle.
 function akReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m,w=.031*W
  k.side(m,[[-.07,y+.012],[.196,y+.012],[.205,y],[.205,y-.04],[.05,y-.044],[-.07,y-.044]],w,0,.0022)
  // Dust cover: a rounded top that runs from the rear sight to the back, ribs across it.
  k.run(m,[[-.0145,0],[-.0148,.008],[-.011,.016],[0,.0185],[.011,.016],[.0148,.008],[.0145,0]],-.01,.204,y+.011,.0012)
  for(let i=0;i<6;i++)k.box('bore',0,y+.0295,.04+i*.025,.016,.0008,.0024,.0004)
  k.box(m,0,y+.03,.198,.008,.004,.012,.001)
  // Rear sight leaf and its block at the front of the cover.
  k.side(m,[[-.06,y+.012],[-.012,y+.02],[-.012,y+.03],[-.05,y+.022]],.016)
  k.box(m,0,y+.031,-.04,.014,.004,.05,.001);k.box('bore',0,y+.0335,-.018,.003,.002,.003,.0003)
  // Rivets and the stamped dimple over the magazine.
  for(const q of [-1,1]){for(const [z,yy] of [[-.05,y-.03],[-.036,y-.03],[.07,y-.035],[.1,y-.035],[.18,y-.02],[.18,y-.032]])k.pin('steel',.0021,.001,yy,z,q*(w/2+.0004),10)
   k.box('bore',q*(w/2+.0001),y-.018,.02,.0006,.006,.016,.002)}
  // Right side: the long selector lever and the charging handle.
  const xr=w/2+.0012
  k.side(m,[[.03,y+.006],[.2,y+.007],[.2,y+.001],[.03,y],[.025,y-.012],[.02,y-.012]],.0018,xr)
  const ch=k.part('bolt');k.into(ch).box('steel',xr+.004,y+.007,.06,.008,.0055,.014,.002);k.pin('steel',.004,.012,y+.007,.058,xr+.009,12);k.into()
  k.box('bore',xr-.0012,y+.006,.08,.0012,.009,.04,.0008)
  // Magazine catch lever behind the well.
  k.side(m,[[.058,y-.044],[.064,y-.044],[.066,y-.058],[.06,y-.06]],.012)
 }
 // Compact submachine gun: a tubular upper with the cocking tube over the
 // barrel and a polymer lower with a paddle release.
 function smgReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m,f=glow?s.f:poly(s.f),w=.028*W
  k.tube(m,.0158,-.062,.17,y+.005,0,.0158,28)
  k.tube(m,.0074,-.14,-.04,y+.022,0,.0074,18);k.tube('black',.0082,-.148,-.136,y+.022,0,.0082,18)
  k.side(m,[[-.064,y+.004],[.17,y+.004],[.17,y-.016],[-.064,y-.016]],w,0,.002)
  k.rail(-.03,.16,y+.0262,0,.018,m)
  k.box('bore',w/2+.0002,y+.004,.07,.0012,.012,.046,.001)
  const ch=k.part('bolt');k.into(ch).box('black',-.0165,y+.022,-.105,.014,.008,.01,.003);k.into()
  k.side(f,[[-.03,y-.016],[.18,y-.016],[.184,y-.032],[.13,y-.042],[.06,y-.04],[.056,y-.05],[-.012,y-.05],[-.03,y-.036]],w*1.02,0,.004)
  k.box(f,0,y-.051,.017,w*1.08,.004,.052,.0012)
  for(const q of [-1,1])k.pin('steel',.0032,.0022,y-.024,.165,q*(w/2+.0006),14)
  {const xl=-w/2-.0008;k.pin(f,.006,.0026,y-.026,.142,xl-.001,18);const sel=k.box(f,xl-.0026,y-.026,.135,.0016,.0046,.016,.0009);sel.rotation.x=-.4}
 }
 // Precision bolt action: round action in a flat chassis, bolt handle with a
 // big knob, a two-piece scope base.
 function boltReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m==='brass'?'blue':s.m,f=glow?s.f:s.f==='wood'||s.f==='dark'?s.f:poly(s.f)
  k.tube(m,.0158,-.075,.19,y+.002,0,.0158,32);k.tube(m,.0158,.19,.2,y+.002,0,.012,32)
  k.box('bore',.0154,y+.006,.06,.003,.012,.05,.001)
  if(f==='wood'||f==='dark'){
   k.side(f,[[-.07,y-.006],[.18,y-.006],[.19,y-.02],[.19,y-.044],[.06,y-.046],[-.07,y-.034]],.034,0,.008)
  }else{
   k.side(f,[[-.075,y-.004],[.2,y-.004],[.205,y-.018],[.205,y-.048],[.135,y-.05],[.12,y-.044],[.06,y-.044],[.055,y-.05],[-.02,y-.05],[-.075,y-.034]],.036,0,.003)
   for(const q of [-1,1])for(const z of [-.05,.17])k.screw(q*.0186,y-.02,z,q,.0026)
  }
  const bolt=k.part('bolt')
  k.into(bolt).pin('steel',.004,.034,y+.004,.155,.025,12);mesh(bolt,new T.SphereGeometry(.0095,18,12),M().black,.044,y-.002,.156);k.tube('steel',.0118,.14,.19,y+.002,0,.0118,24);k.into()
 }
 function shotgunReceiver(k,s,y,W,glow){
  const m=glow?s.m:s.m,w=.036*W
  k.side(m,[[-.07,y+.02],[.15,y+.021],[.186,y+.008],[.196,y-.018],[.186,y-.05],[.02,y-.054],[-.07,y-.046]],w,0,.003)
  k.box('bore',w/2+.0002,y+.003,.05,.0012,.018,.068,.001);k.box('bore',0,y-.054,.03,.022,.0014,.086,.001)
  k.rail(-.06,.15,y+.0322,0,.019,m)
  for(const q of [-1,1])for(const z of [.1,.16])k.screw(q*(w/2+.0005),y-.04,z,q,.0028)
  const ch=k.part('bolt');k.into(ch).box('steel',w/2+.004,y+.003,.05,.008,.008,.012,.002);k.into()
 }
 // Old walnut rifles and shotguns: steel receiver on a one-piece stock.
 function classicReceiver(k,s,y,W,glow){
  const m=s.m==='brass'?'brass':glow?s.m:'blue',w=.031
  k.side(m,[[-.07,y+.018],[.16,y+.02],[.19,y+.012],[.2,y-.012],[.2,y-.036],[-.07,y-.036]],w,0,.0025)
  for(const q of [-1,1])for(const z of [-.04,.06,.15])k.screw(q*(w/2+.0005),y-.022,z,q,.0026)
  k.box('bore',w/2+.0002,y+.006,.06,.0012,.014,.06,.001)
  if(s.knob||s.lever){const h=k.part('hammer');k.into(h).side('blue',[[-.004,0],[.002,.022],[.014,.028],[.016,.022],[.008,.016],[.008,0]],.006);h.position.set(0,y+.012,.17);k.into()}
  const ch=k.part('bolt');k.into(ch).box('steel',w/2+.001,y+.006,.06,.003,.01,.04,.001);k.into()
 }
 // Bullpup: one long moulded shell, the magazine well behind the grip, an
 // integrated top rail, ejection port by the cheek.
 function bullReceiver(k,s,y,W,glow){
  const f=glow?s.m:poly(s.f),m=glow?s.f:s.m
  k.side(f,[[-.04,y+.024],[.27,y+.024],[.43,y+.016],[.44,y-.002],[.44,y-.104],[.4,y-.11],[.3,y-.094],[.24,y-.044],[.2,y-.044],[.17,y-.04],[.08,y-.04],[.06,y-.03],[-.04,y-.03]],.038*W,0,.009)
  k.rail(-.03,.3,y+.0362,0,.019,'black')
  for(let i=0;i<4;i++)for(const q of [-1,1])k.box('bore',q*.0192,y-.068,.3+i*.03,.001,.02,.012,.002)
  k.box('bore',.0193,y+.008,.33,.0012,.014,.05,.001)
  const ch=k.part('bolt');k.into(ch).box(m,-.0215,y+.012,.0,.01,.01,.016,.003);k.into()
  for(const q of [-1,1])k.box('bore',q*.0192,y+.012,.12,.0008,.0008,.3,.0002)
 }

 // ================================================================== magazines
 function magazine(k,s,y,W,glow){
  const mag=glow?s.m:s.magCol||'black',m=s.mag,mw=.0235*W
  if(m==='stanag'){
   // Polymer 30-round magazine, a gentle forward curve near the base, ribs,
   // a witness window, a flared floorplate.
   const top=y-.04+(s.len40?.0006:0),a0=.006-(s.len40?.0006:0),len=s.len40?.205:.155,pts=[],back=[]
   for(let i=0;i<=12;i++){const u=i/12,c=.024*u**1.7;pts.push([a0-c,top-len*u]);back.push([a0+(s.len40?.0592:.058)-c*1.18,top-len*u+.002*u])}
   k.side(mag,F([...pts,...back.reverse()],.0025,2),mw,0,.002)
   for(let i=0;i<6;i++)for(const q of [-1,1]){const u=(i+2)/10,c=.024*u**1.7;k.box(mag,q*(mw/2+.0004),top-len*u,a0+.029-c*1.09,.0012,.0026,.05-.002*i,.0009)}
   for(const q of [-1,1])k.box('bore',q*(mw/2+.0002),top-.03,.044,.0006,.03,.005,.001),k.box('glass',q*(mw/2+.00025),top-.03,.044,.0004,.026,.0034,.0005)
   {const fl=top-len,a=.006-.024-(s.len40?.0006:0)
    k.side(mag,F([[a-.004,fl+.004],[a+.056,fl+.006],[a+.058,fl-.004],[a+.052,fl-.009],[a-.002,fl-.009],[a-.006,fl-.004]],.0025),mw+.005,0,.002)
    k.box('bore',0,fl-.0092,a+.026,mw*.5,.0006,.03,.0003);k.box(mag,0,fl-.004,a-.006,mw*.7,.006,.006,.0015)}
   return
  }
  if(m==='curve'||m==='ak'){
   // Kalashnikov-style steel magazine: deep curve, reinforcing ribs, front lug.
   const z0=s.mag==='bull'?.255:0,arc=[],back=[]
   for(let i=0;i<=14;i++){const u=i/14,c=.25,a=u*.52;arc.push([z0-.01-c*(1-cos(a)),y-.04-c*sin(a)]);back.push([z0+.05-c*(1-cos(a))*1.12,y-.04-(c-.026)*sin(a)])}
   k.side(mag,[...arc,...back.reverse()],mw*1.02,0,.0025)
   for(let i=1;i<7;i++)for(const q of [-1,1]){const a=i/7*.52,o=k.box(glow&&i%2?s.a:'bore',q*(mw*.51+.0003),y-.04-.235*sin(a),z0+.02-.245*(1-cos(a))*1.06,.0008,.0016,.04,.0003);o.rotation.x=-a}
   const a=.52,o=k.box(mag,0,y-.04-.25*sin(a),z0+.018-.25*(1-cos(a))*1.06,mw+.004,.007,.066,.002);o.rotation.x=-a
   k.box(mag,0,y-.046,z0-.01,mw*.8,.012,.008,.002)
   return
  }
  if(m==='stick'){
   const top=y-.04,ml=s.magLen??.2
   k.side(mag,[[.0,top],[.04,top],[.037,y-ml],[-.002,y-ml]],mw*.82,0,.002)
   for(let i=0;i<5;i++)for(const q of [-1,1])k.box('bore',q*mw*.42,top-.02-i*(ml-.06)/5,.019,.0008,.0014,.03,.0003)
   k.box('black',0,y-ml,.018,mw*.95,.008,.048,.002)
   return
  }
  if(m==='box'||m==='short'){
   const d=m==='box'?.12:.07,top=y-.04
   k.side(mag,[[-.002,top],[.066,top],[.062,y-d],[-.006,y-d+.004]],mw*1.06,0,.0025)
   for(let i=0;i<(m==='box'?4:2);i++)for(const q of [-1,1])k.box(glow?s.a:'bore',q*(mw*.53+.0002),top-.014-i*.02,.03,.0009,.0034,.05,.0005)
   k.box('black',0,y-d+.0005,.028,mw+.004,.006,.076,.0018)
   return
  }
  if(m==='bull'){
   const z0=.255,arc=[],back=[]
   for(let i=0;i<=10;i++){const u=i/10,c=.18;arc.push([z0-.01-c*(1-cos(u*.4)),y-.04-c*sin(u*.4)]);back.push([z0+.05-c*(1-cos(u*.4))*1.1,y-.04-(c-.02)*sin(u*.4)])}
   k.side(mag,[...arc,...back.reverse()],mw,0,.0025)
   return
  }
  if(m==='drum'){
   // Twin-lobe drum under the well, ribbed faces and a wind-up key.
   k.box('black',0,y-.052,.026,.028,.03,.05,.004);k.pin('worn',.058,.046,y-.104,.026,0,40)
   for(const q of [-1,1]){k.pin('black',.05,.004,y-.104,.026,q*.024,40);k.pin(s.glow?s.a:'steel',.012,.005,y-.104,.026,q*.0275,24);for(let i=0;i<8;i++){const a=i*TAU/8;k.box('bore',q*.0262,y-.104+.034*sin(a),.026+.034*cos(a),.0008,.0016,.012,.0003).rotation.x=a}}
   k.box('steel',.03,y-.104,.026,.004,.004,.026,.001)
   return
  }
  if(m==='core'){for(const q of [-1,1])k.side(s.m,[[-.03,y-.03],[.07,y-.03],[.055,y-.11],[-.015,y-.11]],.007,q*.028,.002);mesh(k.g.userData.mag||k.g,new T.SphereGeometry(.028,20,14),M()[s.a],0,y-.072,.02);k.ring('ceramic',.034,.003,y-.072,.02)}
 }

 // ================================================================== grip and trigger
 function trigger(k,y,col){
  // A squared guard moulded into the lower, and a flat-faced trigger.
  k.side(col,[[.066,y-.04],[.072,y-.06],[.08,y-.066],[.15,y-.066],[.152,y-.056],[.146,y-.056],[.146,y-.06],[.082,y-.06],[.076,y-.055],[.072,y-.04]],.0072,0,.0012)
  k.side('steel',[[.112,y-.038],[.118,y-.04],[.121,y-.055],[.117,y-.056],[.114,y-.045],[.11,y-.04]],.006,0,.0008)
 }
 function grip(k,y,col,glow){
  const c=col==='wood'||col==='dark'?'black':col
  // Ergonomic pistol grip: a beavertail over the web of the hand, a raked
  // back strap, one finger ridge on the front strap and a flared base.
  const g=F([[.134,y-.04],[.178,y-.04],[.187,y-.046],[.184,y-.054],[.18,y-.06],[.188,y-.086],[.198,y-.116],[.204,y-.14],[.198,y-.15],[.16,y-.152],[.152,y-.142],[.15,y-.124],[.146,y-.104],[.14,y-.086],[.142,y-.073],[.136,y-.06]],.005,4)
  k.side(c,g,.031,0,.009)
  // Stippled panels: a moulded field of small pits on each side.
  for(const q of [-1,1]){
   k.side(c,F([[.146,y-.074],[.174,y-.07],[.19,y-.118],[.194,y-.136],[.164,y-.14],[.156,y-.12],[.152,y-.098]],.004),.0012,q*.0158,.0004)
   for(let i=0;i<9;i++)for(let j=0;j<4;j++){const u=(i+.5)/9,zz=.152+u*.03+j*.008-.004*(j%2),yy=y-.078-u*.058;if(zz>.19+u*.004)continue;k.box('bore',q*.01675,yy,zz,.0004,.0016,.0016,.0002)}
  }
  // Base cap with a lanyard slot.
  k.side(c,F([[.158,y-.146],[.2,y-.144],[.204,y-.152],[.16,y-.156]],.002),.033,0,.002);k.box('bore',0,y-.155,.182,.014,.0012,.006,.0005)
 }

 // ================================================================== stocks
 function stock(k,s,y,glow){
  const st=s.stock,f=glow?s.f:poly(s.f),m=glow?s.m:'black'
  const pad=(z,h0,h1,w=.033)=>{k.side('rubber',F([[z,y+h0],[z+.012,y+h0],[z+.014,y+h1],[z+.002,y+h1]],.004),w,0,.003);for(let i=0;i<Math.floor((h0-h1)/.011);i++)k.box('bore',0,y+h0-.006-i*.011,z+.008,w+.0004,.0012,.009,.0003)}
  if(st==='wire'||st==='fold'){
   // Folding skeleton stock: a hinge block, a tube frame and a padded butt.
   k.box(m,0,y-.008,.19,.03,.03,.016,.004);k.pin('steel',.0045,.034,y+.004,.194,0,14)
   k.wire(m,[[0,y+.01,.2],[0,y+.012,.3],[0,y+.01,.388]],.0055,16);k.wire(m,[[0,y-.03,.2],[0,y-.05,.3],[0,y-.078,.386]],.0055,16)
   k.side(m,[[.384,y+.018],[.398,y+.018],[.4,y-.092],[.384,y-.092]],.032,0,.003);pad(.398,.016,-.09,.032)
   return
  }
  if(st==='collapsible'||st==='skeleton'){
   // Buffer tube with its end plate and castle nut, then a carbine stock that
   // slides on it: a raised cheek weld, sling slots, the adjust lever under
   // the front, QD sockets and a ribbed butt pad.
   k.lathe('blue',[[.001,.2],[.0145,.2],[.0145,.385],[.0128,.389],[.001,.389]],y-.006,0,26)
   k.lathe('blue',[[.001,.178],[.019,.178],[.019,.186],[.0175,.189],[.0175,.196],[.0148,.198],[.001,.198]],y-.006,0,8)
   for(let i=0;i<4;i++){const a=i*PI/2+PI/4,o=k.box('bore',.0185*cos(a),y-.006+.0185*sin(a),.187,.004,.004,.008,.0006);o.rotation.z=a}
   for(let i=0;i<6;i++)k.box('bore',0,y-.0208,.25+i*.018,.008,.0012,.004,.0003)
   const c=st==='skeleton'&&glow?s.f:f
   // Open frame: the body round the tube, the butt column and a diagonal brace,
   // with daylight through the triangle between them.
   k.side(c,F([[.288,y+.008],[.32,y+.016],[.388,y+.018],[.398,y+.01],[.398,y-.03],[.3,y-.03],[.29,y-.022]],.007,4),.036,0,.008)
   k.side(c,F([[.37,y+.012],[.392,y+.016],[.4,y+.008],[.4,y-.084],[.392,y-.093],[.37,y-.093]],.006,4),.036,0,.008)
   k.side(c,F([[.3,y-.024],[.318,y-.028],[.38,y-.08],[.372,y-.093],[.36,y-.09]],.004,3),.03,0,.006)
   // Cheek weld: a raised, rounded comb along the top.
   k.side(c,F([[.31,y+.012],[.388,y+.02],[.394,y+.014],[.39,y+.002],[.316,y+.002]],.005),.03,0,.006)
   // Sling slot and QD cups.
   for(const q of [-1,1]){k.box('bore',q*.0181,y-.06,.386,.0008,.02,.01,.004);k.pin('steel',.0055,.004,y-.012,.386,q*.0186,14);k.hole(.0026,.386,y-.012,q*.0206)}
   if(st==='skeleton'&&!glow)for(const q of [-1,1])k.box('bore',q*.0181,y-.03,.35,.0008,.016,.05,.006)
   // Adjust lever under the front of the stock.
   k.side(m,F([[.296,y-.028],[.33,y-.034],[.332,y-.04],[.298,y-.036]],.002),.012,0,.001)
   pad(.4,.016,-.09,.037)
   if(st==='skeleton'&&glow)k.box(s.a,0,y+.0205,.35,.022,.002,.08,.001)
   return
  }
  if(st==='precision'){
   // Adjustable precision stock: cheek riser on two posts, spacers, a monopod.
   k.side(f,[[.2,y-.004],[.42,y-.004],[.425,y-.11],[.405,y-.118],[.36,y-.118],[.33,y-.06],[.26,y-.05],[.21,y-.05]],.034,0,.004)
   k.box('bore',0,y-.064,.36,.0346,.022,.05,.006)
   k.side(f,[[.27,y+.032],[.4,y+.032],[.402,y+.02],[.275,y+.016]],.03,0,.004);for(const z of [.3,.37])k.post('steel',.0035,y,y+.018,z,0,12)
   for(let i=0;i<2;i++)k.box('black',0,y-.055,.428+i*.007,.034,.11,.006,.002)
   pad(.442,-.004,-.114,.036)
   k.post('black',.006,y-.118,y-.15,.39,0,16);k.box('rubber',0,y-.152,.39,.016,.006,.016,.003)
   return
  }
  if(st==='wood'){
   const w=s.f==='dark'?'dark':'wood'
   k.side(w,[[.19,y+.012],[.25,y-.002],[.3,y-.006],[.44,y-.002],[.446,y-.112],[.42,y-.118],[.3,y-.066],[.245,y-.085],[.222,y-.112],[.19,y-.106],[.184,y-.04]],.034,0,.009)
   for(let i=0;i<7;i++)for(const q of [-1,1])k.box('bore',q*.0165,y-.06-i*.006,.215+i*.003,.0004,.0012,.03,.0002)
   pad(.446,-.002,-.116,.034)
   k.ring('steel',.006,.0012,y-.1,.392).rotation.y=PI/2
   return
  }
  if(st==='bull'){pad(.44,-.002,-.104,.038);return}
  // Fixed polymer stock with a storage door and a sling slot.
  k.tube('blue',.0145,.2,.3,y-.006,0,.0145,24)
  k.side(f,[[.235,y+.016],[.42,y+.012],[.428,y-.002],[.428,y-.106],[.41,y-.112],[.33,y-.06],[.26,y-.04],[.235,y-.026]],.036,0,.007)
  k.box('bore',0,y-.03,.37,.0364,.0012,.06,.0003);k.box('bore',0,y-.08,.4,.012,.014,.0364,.002)
  pad(.428,.012,-.108,.036)
 }

 // ================================================================== sights
 function sights(k,s,y,aim,glow){
  const t=s.top,acc=glow?s.a:'glowRed',m=glow?s.m:'black'
  if(t==='holo'){holoSight(k,.03,y+aim,y+.0322,m,acc);return}
  if(t==='reflex'||t==='red'){redDot(k,.035,y+aim,y+.0322,m,acc);return}
  if(t==='scope'||t==='lpvo'){
   const sy=y+aim+.002,big=t==='scope'
   const r=.0152,R=big?.0245:.0185,z0=big?-.21:-.12,z1=big?.2:.16
   k.tube('black',r,z0+.09,z1-.07,sy,0,r,32);k.tube('black',R,z0,z0+.09,sy,0,R,36);k.tube('black',R,z0+.088,z0+.11,sy,0,r,36)
   k.tube('black',.019,z1-.07,z1,sy,0,r,32);k.tube('rubber',.0205,z1-.026,z1,sy,0,.0205,32)
   if(big){k.tube('black',R*1.02,z0-.07,z0,sy,0,R*1.02,36);for(let i=0;i<10;i++)k.ring('bore',R*1.025,.0006,sy,z0-.065+i*.006)}
   // Turrets: elevation on top, windage on the right, parallax on the left.
   k.post('black',.0105,sy+.014,sy+.03,.01,0,24);for(let i=0;i<14;i++){const a=i*TAU/14;k.box('bore',.0106*cos(a),sy+.024,.01+.0106*sin(a),.0012,.008,.0012,.0002)}k.box(acc,0,sy+.0302,.01,.002,.0006,.006,.0002)
   k.pin('black',.0098,.024,sy,.01,.016,24);if(big)k.pin('black',.0125,.012,sy,.01,-.017,24)
   k.ring('black',.0168,.0028,sy,z1-.045);for(let i=0;i<12;i++){const a=i*TAU/12,o=k.box('bore',.0196*cos(a),sy+.0196*sin(a),z1-.045,.0012,.0012,.004,.0002);o.rotation.z=a}
   k.tube('glass',R*.94,z0-.0005-(big?.07:0),z0+.002-(big?.07:0),sy,0,R*.94,32);k.tube('glass',.0172,z1-.0012,z1+.0005,sy,0,.0172,32)
   // One-piece cantilever mount.
   k.box('black',0,y+.04,.0,.02,.012,big?.17:.13,.003)
   for(const z of big?[-.06,.06]:[-.045,.045]){k.ring('black',r+.003,.0034,sy,z);k.box('black',0,(y+.04+sy)/2,z,.016,sy-y-.04,.014,.002);for(const q of [-1,1])k.screw(q*.0098,y+.042,z,q,.0016)}
   return
  }
  if(t==='none')return
  // Iron sights: flip-up front and rear on the rail, or posts on old guns.
  if(s.kind==='classic'||s.kind==='lever'||s.kind==='ak'){
   if(s.kind!=='ak'){for(const q of [-1,1])k.side('blue',[[.15,y+.018],[.152,y+.0455],[.168,y+.0455],[.172,y+.018]],.0024,q*.0068);k.box('blue',0,y+.025,.16,.014,.008,.02,.0015);k.ring('bore',.0019,.0008,y+.0455-.004,.1588);k.hole(.0015,.1588,y+.0415)}
   return
  }
  const fz=s.kind==='shotgun'?-s.len+.03:-.068
  k.side(m,[[fz-.012,y+.034],[fz+.012,y+.034],[fz+.008,y+.05],[fz+.003,y+aim+.0015],[fz-.003,y+aim+.0015],[fz-.008,y+.05]],.016,0,.002)
  k.box('bore',0,y+.056,fz,.009,.012,.006,.001);k.post('blue',.0012,y+.05,y+aim,fz,0,8);k.box(glow?s.a:'glowGreen',0,y+aim-.001,fz-.0012,.0016,.0016,.0008,.0003)
  k.side(m,[[.15,y+.034],[.174,y+.034],[.172,y+aim-.008],[.162,y+aim+.002],[.158,y+aim+.002],[.152,y+aim-.008]],.018,0,.002)
  k.ring('bore',.0028,.001,y+aim-.003,.1588);k.hole(.0018,.1588,y+aim-.003)
 }

 // ================================================================== accessories
 function angled(k,y,hand,col){afg(k,y,hand+.06,col)}
 function vertical(k,y,hand,col){const z=hand+.07;k.side(col,[[z-.014,y-.025],[z+.014,y-.025],[z+.012,y-.09],[z+.016,y-.098],[z-.016,y-.098],[z-.012,y-.09]],.022,0,.006);for(let i=0;i<4;i++)k.ring('bore',.0118,.0008,y-.05-i*.01,z).rotation.x=PI/2}
 function torch(k,y,hand,glowAcc){light(k,y,hand+.03,glowAcc)}
 function laser(k,y,hand,aim){
  const z=hand+.04
  k.box('od',0,y+.044,z,.03,.022,.055,.004);k.box('black',0,y+.036,z,.022,.006,.05,.002)
  for(const q of [-.007,.007])k.tube('glass',.0035,z-.0285,z-.026,y+.047,q,.0035,14)
  k.box('glowRed',0,y+.04,z-.028,.003,.003,.001,.0004)
  k.pin('black',.0042,.006,y+.05,z+.01,.016,14)
 }
 function bipod(k,y,hand,col){
  for(const q of [-1,1]){k.wire(col,[[q*.012,y-.032,hand+.03],[q*.02,y-.04,hand+.12],[q*.019,y-.04,hand+.22]],.0042,12);k.box('rubber',q*.019,y-.04,hand+.226,.01,.01,.018,.003)}
  k.box(col,0,y-.03,hand+.03,.03,.012,.024,.003)
 }
 function saddle(k,y,W,hull){
  const x=-.018*W-.0026;k.box('black',x+.0012,y-.008,.047,.0024,.05,.092,.0012);for(const z of [.008,.086])k.screw(x-.0002,y-.026,z,-1,.0022)
  for(let i=0;i<4;i++)k.shell(x-.0094,y-.035,.016+i*.0205,1,hull);k.box('black',x-.0095,y-.016,.047,.019,.012,.088,.002)
 }
 function glowLines(k,s,y,W){
  for(const q of [-1,1]){k.box(s.a,q*(.014*W+.0012),y-.004,.06,.0012,.0024,.22,.0005);k.box(s.a,q*.0212*W,y+.006,(s.hand-.07)/2,.0012,.0024,-s.hand-.1,.0005)}
 }
 function sling(k,y,s){if(s.kind==='bolt'||s.kind==='classic')return;k.ring('steel',.0055,.0012,y-.006,.215,.0175).rotation.y=PI/2}

 // ================================================================== 2.24.1 fine parts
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
 // A rounded-square section (squircle) for handguards and tubes with flats.
 function squircle(hx,top,bot,p=4,n=40){
  const pts=[],cy=(top+bot)/2,hy=(top-bot)/2
  for(let i=0;i<n;i++){const a=i/n*TAU,c=cos(a),s_=sin(a);pts.push([hx*Math.sign(c)*abs(c)**(2/p),cy+hy*Math.sign(s_)*abs(s_)**(2/p)])}
  return pts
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
  // Clamp on the rail, lever on the right, cross bolt on the left.
  k.side(m,F([[z-.03,base],[z+.03,base],[z+.03,base+.006],[z-.03,base+.006]],.0015),.03,0,.0015)
  k.side(m,F([[z-.006,base+.001],[z+.028,base+.001],[z+.031,base+.004],[z+.026,base+.009],[z-.004,base+.008]],.0025),.004,.0172,.001)
  k.pin('steel',.0032,.003,base+.0045,z-.016,-.0165,14);k.pin('bore',.0012,.0006,base+.0045,z-.016,-.0182,8)
  // Body: from the clamp up to the bottom of the window, a rounded nose.
  k.side(m,F([[z-.038,base+.004],[z+.032,base+.004],[z+.034,wb+.001],[z-.02,wb+.001],[z-.04,wb-.006],[z-.042,base+.012]],.004),.037,0,.003)
  // The battery cap across the nose, knurled.
  {const o=k.tube(m,.0068,-.023,.023,base+.0125,0,.0068,22);o.rotation.set(0,PI/2,0);o.position.set(0,base+.0125,z-.031)}
  for(const q of [-1,1]){k.pin(m,.0074,.004,base+.0125,z-.031,q*.0205,22);for(let i=0;i<10;i++){const a=i*TAU/10;k.box('bore',q*.0226,base+.0125+.0074*sin(a),z-.031+.0074*cos(a),.0006,.0012,.0012,.0002)}}
  // Hood: an arch over the window, thicker at the front where the glass sits.
  k.run(m,arch(hw,wb,wt,.009,.0032),z-.026,z+.026,0,.0009)
  k.run(m,arch(hw+.0012,wb,wt+.0012,.0098,.0046),z-.028,z-.02,0,.0007)
  k.run(m,arch(hw+.0008,wb,wt+.0008,.0094,.0036),z+.02,z+.027,0,.0007)
  // Window: tinted glass on the front frame, the dot and ring on it.
  if(!rig){
  k.box('glass',0,(wb+wt)/2-.001,z-.022,hw*2-.006,wt-wb-.004,.0012,.0004)
  k.box(acc,0,cy+.002,z-.021,.0018,.0018,.0006,.0003)
  for(let i=0;i<12;i++){const a=i*TAU/12,o=k.box(acc,.0048*cos(a),cy+.002+.0048*sin(a),z-.0208,.0013,.0005,.0004,.0001);o.rotation.z=a+PI/2}}
  // Controls: two rubber buttons on the rear face, a night-vision switch.
  for(const q of [-1,1])k.box('rubber',q*.0085,wb-.006,z+.0335,.009,.0055,.003,.0015)
  k.box('steel',-.0105,wb-.0005,z+.033,.003,.0024,.0024,.0006)
  for(const q of [-1,1])k.screw(q*.0186,wb-.007,z+.018,q,.0018)
 }
 // Enclosed micro red dot on a low mount.
 function redDot(k,z,cy,base,m,acc){
  const hw=.0125,wb=cy-.0085,wt=cy+.011
  k.side(m,F([[z-.022,base],[z+.022,base],[z+.022,base+.005],[z-.022,base+.005]],.0012),.022,0,.0012)
  k.side(m,F([[z-.024,base+.004],[z+.02,base+.004],[z+.022,wb+.002],[z-.016,wb+.002],[z-.024,wb-.004]],.003),.026,0,.002)
  k.run(m,arch(hw,wb,wt,.0075,.0028),z-.017,z+.019,0,.0008)
  k.run(m,arch(hw+.0012,wb,wt+.0012,.0085,.004),z-.019,z-.013,0,.0006)
  k.box('glass',0,(wb+wt)/2,z-.015,hw*2-.004,wt-wb-.004,.0012,.0004)
  k.box(acc,0,cy,z-.0142,.0017,.0017,.0006,.0003)
  k.pin(m,.0048,.0035,wb-.002,z+.004,.0148,18);k.box('rubber',-.0136,wb-.002,z+.004,.002,.005,.008,.001)
  for(const q of [-1,1])k.screw(q*.0118,base+.003,z+.014,q,.0015)
 }
 // Three-prong flash hider on a turned body.
 function prongHider(k,y,b,tip,mat='black'){
  const r=b*1.45
  k.lathe(mat,[[b*.6,tip+.012],[r*1.06,tip+.012],[r*1.06,tip+.002],[r,tip-.002],[r,tip-.05],[r*.86,tip-.054],[b*.75,tip-.054]],y,0,28)
  for(let i=0;i<3;i++){const a=PI/2+i*TAU/3,o=k.box('bore',r*.97*cos(a),y+r*.97*sin(a),tip-.03,.0036,.0034,.044,.0008);o.rotation.z=a}
  for(let i=0;i<8;i++){const a=i*TAU/8;k.box('bore',r*1.06*cos(a),y+r*1.06*sin(a),tip+.007,.0016,.0016,.006,.0003).rotation.z=a}
 }
 // A modern suppressor: QD mount, a long can with a stepped front.
 function can(k,y,b,tip,label=true){
  const r=.0175
  k.lathe('black',[[b*.6,tip+.01],[r*.92,tip+.01],[r,tip+.004],[r,tip-.012],[r*1.02,tip-.014],[r*1.02,tip-.02],[r,tip-.022],[r,tip-.15],[r*.97,tip-.158],[r*.82,tip-.162],[r*.82,tip-.168],[b*.7,tip-.17]],y,0,36)
  for(let i=0;i<12;i++){const a=i*TAU/12;const o=k.box('bore',(r*1.02)*cos(a),y+r*1.02*sin(a),tip-.017,.0014,.0014,.005,.0003);o.rotation.z=a}
  for(let i=0;i<6;i++){const a=i*TAU/6+.26;const o=k.box('bore',r*.84*cos(a),y+r*.84*sin(a),tip-.165,.0016,.0016,.005,.0003);o.rotation.z=a}
  k.hole(b*.7,tip-.17,y)
  if(label)k.mark('CNP  S-45\n5.56  QD',-r-.0003,y,tip-.08,.05,.011)
 }
 // Angled foregrip: a swept polymer wedge with finger ridges.
 function afg(k,y,z,col){
  k.side(col,F([[z-.036,y-.0245],[z+.034,y-.0245],[z+.038,y-.03],[z+.012,y-.046],[z-.012,y-.05],[z-.03,y-.042],[z-.038,y-.032]],.006),.028,0,.005)
  for(let i=0;i<5;i++)k.box('bore',0,y-.046+i*.0015,z-.02+i*.008,.0286,.0012,.0016,.0003)
 }
 // Weapon light on an offset mount: turned body, deep bezel, tail switch.
 function light(k,y,z,glowAcc){
  const x=.027,yy=y+.012
  k.side('black',F([[z-.016,yy-.006],[z+.02,yy-.006],[z+.02,yy+.006],[z-.016,yy+.006]],.002),.01,x-.006,.002)
  k.lathe('black',[[.001,z+.05],[.0098,z+.05],[.0105,z+.046],[.0105,z+.018],[.0098,z+.012],[.0098,z-.02],[.0138,z-.03],[.0142,z-.05],[.0132,z-.052],[.001,z-.052]],yy,x+.008,28)
  k.tube(glowAcc||'glass',.0122,z-.0525,z-.0505,yy,x+.008,.0122,24)
  for(let i=0;i<6;i++)k.ring('bore',.0104,.0006,yy,z+.02+i*.004,x+.008)
  k.box('rubber',x+.008,yy,z+.054,.007,.007,.006,.002)
 }
 // ================================================================== AR-07
 // The issued rifle, in the close-up rig's own frame (models.js): the bore
 // at y .008, the muzzle at z -.612, the pistol grip under the right glove at
 // z .074, the support glove at z -.249, the optic group at y .124. The holo
 // sight and its reticle stay as they were, so aiming does not move.
 function ar07(g){
  const bench=Arsenal.bench(),k=bench
  build(k,{kind:'ar',m:'blue',f:'fde',a:'steel',len:.437,hand:-.38,holdZ:-.125,mag:'stanag',stock:'collapsible',top:'none',tip:'hider',under:'afg',light:true,name:'AR-07',cal:'5.56 MM',y:.036,sightAt:.1})
  const body=Arsenal.bake(k.g);body.name='AR-07 body';body.userData.modern=true
  body.position.set(0,.008-.036,-.124);g.add(body)
  return body
 }
 // The AR-07's holographic sight, in the optic group's frame: the reticle sits
 // at (0,0,.028) and the eye looks down -Z through the window. 2.24.1 lowers
 // it to SIGHT_Y over the rifle's rail on a short riser (it was 8.6 cm up).
 const SIGHT_Y=.094,RAIL_TOP=.0382
 function holoRig(optic){
  const k=Arsenal.bench(),base=RAIL_TOP-SIGHT_Y,top=-.0325
  // Riser: a rail clamp with its throw lever, a column with lightening cuts.
  k.side('black',F([[-.016,base],[.05,base],[.05,base+.006],[-.016,base+.006]],.0015),.03,0,.0015)
  k.side('black',F([[.004,base+.001],[.042,base+.001],[.046,base+.004],[.04,base+.009],[.006,base+.008]],.0025),.004,.0172,.001)
  k.side('black',F([[-.01,base+.005],[.046,base+.005],[.04,top+.001],[-.004,top+.001]],.003),.024,0,.002)
  for(const q of [-1,1])for(const z of [.006,.028])k.box('bore',q*.0121,(base+top)/2+.002,z,.0008,.012,.014,.004)
  holoSight(k,.018,0,top,'black','glowRed',true)
  for(const q of [-1,1])k.mark('CNP  HX-7',q*.0191,-.016,.03,.026,.0065,q)
  const g=Arsenal.bake(k.g);optic.add(g)
  // The window glass, just behind the reticle's plane.
  const glass=new T.Mesh(new T.PlaneGeometry(.031,.025),std(0x356575,{metalness:.7,roughness:.22,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.4}))
  glass.position.set(0,.003,-.004);optic.add(glass)
  return g
 }
 // ================================================================== sidearms
 // Modern striker pistols on the issued P-9's proportions (same grip and hand
 // place): a longer slide, a compensator, a red dot or an extended magazine
 // make each one its own. s: m frame, top slide, a accent, grip, w width,
 // len slide length, r bore radius, out barrel past the slide, mag extension.
 function sidearm(k,s){
  const y=.062,hw=Math.max(.0118,s.w*.44),ext=Math.max(0,s.len-.19),zf=-.097-ext,X=hw/.01225,sl=s.top,fr=s.m
  const slide=k.part('slide');k.into(slide)
  k.run(sl,[[-hw,-.009],[-hw,.0115],[-hw*.72,.0182],[hw*.72,.0182],[hw,.0115],[hw,-.009]],zf,.086,y,.0016)
  for(const q of [-1,1]){
   for(let i=0;i<9;i++)k.box('bore',q*(hw+.0001),y+.003,.047+i*.0042,.0008,.0165,.0016,.0002)
   for(let i=0;i<5;i++)k.box('bore',q*(hw+.0001),y+.003,zf+.009+i*.0042,.0008,.0165,.0016,.0002)
   k.box('bore',q*(hw+.0001),y-.0062,(zf+.086)/2,.0007,.0008,.086-zf-.006,.0002)
   if(s.cuts)for(let i=0;i<3;i++)k.box(s.glow?s.a:'bore',q*(hw+.0001),y+.008,zf+.04+i*.02,.0008,.006,.012,.002)
  }
  if(s.cuts)for(let i=0;i<4;i++)k.box('bore',0,y+.0183,zf+.03+i*.016,.008,.0008,.01,.002)
  k.box('bore',.0058*X,y+.0176,-.008,.0128*X,.0024,.044,.0006);k.box('bore',hw+.0002,y+.009,-.008,.0008,.0085,.044,.0004)
  k.box('steel',.0004,y+.0172,-.006,.0102*X,.0024,.038,.0006)
  if(s.dot){
   // A low red dot cut into the slide, the rear sight in front of it.
   k.box('black',0,y+.0215,.055,.02,.006,.03,.002);k.side('black',[[.04,y+.0245],[.07,y+.0245],[.068,y+.04],[.046,y+.042]],.021,0,.002)
   k.box('glass',0,y+.033,.045,.016,.014,.0008,.0003);k.box(s.glow?s.a:'glowRed',0,y+.032,.0455,.0014,.0014,.0005,.0002)
  }else{k.box('black',0,y+.0215,.079,.0205,.0072,.009,.0012);k.box('bore',0,y+.0238,.079,.0036,.0034,.0094,.0003);for(const q of [-1,1])k.box('ivory',q*.0058,y+.0222,.0836,.0018,.0018,.0005,.0003)}
  k.box('black',0,y+.0216,zf+.014,.0034,.0072,.0045,.0008);k.box(s.glow?s.a:'ivory',0,y+.0236,zf+.0163,.0018,.0018,.0005,.0003)
  if(!s.glow)k.mark('CANOPY ARMS  '+(s.label||'P-9')+'\n'+(s.cal||'9x19 MM'),-hw,y+.004,(zf+.04)/2,.05,.0105)
  k.into()
  // Barrel past the slide, with a compensator if it has one.
  k.tube('steel',s.r*.72,zf-.0015,zf+.006,y+.0005,0,s.r*.72,24);k.hole(s.r*.5,zf-.0015,y+.0005)
  if(s.comp){const r=s.r*1.15;k.run('black',[[-hw*.9,-.009],[-hw*.9,.012],[-hw*.6,.0175],[hw*.6,.0175],[hw*.9,.012],[hw*.9,-.009]],zf-s.comp,zf-.001,y,.0014);k.hole(s.r*.55,zf-s.comp,y+.0005);for(let i=0;i<3;i++)k.box('bore',0,y+.0176,zf-s.comp+.006+i*.008,.008,.0008,.0036,.0004);for(const q of [-1,1])k.box('bore',q*hw*.9,y+.006,zf-s.comp*.5,.0008,.008,.006,.0006)}
  else if(s.out>.01){k.tube('black',s.r*1.05,zf-s.out,zf,y+.0005,0,s.r*1.05,24);k.hole(s.r*.6,zf-s.out,y+.0005);for(let i=0;i<3;i++)k.ring('steel',s.r*1.06,.0012,y+.0005,zf-s.out+.006+i*.009)}
  // Frame: dust cover with an accessory rail, a squared guard, the grip.
  k.side(fr,[[zf+.012,y-.009],[.086,y-.009],[.09,y-.016],[.084,y-.03],[-.018,y-.031],[-.03,y-.028],[zf+.012,y-.026]],hw*1.73,0,.003)
  for(let i=0;i<Math.max(2,Math.floor((-.04-zf)/.013));i++)k.box('bore',0,y-.0262,zf+.02+i*.013,hw*1.76,.0016,.0042,.0004)
  for(const q of [-1,1])k.box('bore',q*hw*.875,y-.0215,(zf-.04)/2,.0007,.0012,-.04-zf,.0002)
  k.wire(fr,[[0,y-.03,-.026],[0,y-.046,-.031],[0,y-.0565,-.024],[0,y-.0575,.012],[0,y-.052,.03],[0,y-.042,.038]],.0034,26)
  k.wire('black',[[0,y-.031,.003],[0,y-.04,.0],[0,y-.049,.006]],.0028,10);k.box('steel',0,y-.042,.0012,.0012,.009,.0028,.0004)
  k.side(fr,[[.028,y-.03],[.086,y-.03],[.094,y-.036],[.09,y-.052],[.101,y-.098],[.113,y-.128],[.106,y-.134],[.058,y-.134],[.051,y-.121],[.047,y-.104],[.04,y-.08],[.034,y-.059],[.03,y-.044]],.0295*Math.min(1.2,X),0,.007)
  for(const q of [-1,1]){k.side(s.grip,[[.044,y-.058],[.086,y-.056],[.098,y-.1],[.106,y-.126],[.062,y-.127],[.054,y-.104],[.046,y-.078]],.0012,q*(.0146*Math.min(1.2,X)+.0002),.0004)
   for(let i=0;i<5;i++)k.box('bore',q*(.0152*Math.min(1.2,X)),y-.068-i*.011,.06+i*.0068,.0004,.0012,.022,.0002)
   k.box(fr,q*.0108*Math.min(1.2,X),y-.013,-.004,.0016,.004,.012,.0006)}
  // 2.25: the magazine is a part of its own: a steel box raked with the grip
  // (hidden inside it until a reload pulls it out), its base plate and any extension.
  const mg=k.part('mag');k.into(mg)
  k.side('steel',[[.047,y-.033],[.083,y-.033],[.103,y-.133],[.065,y-.133]],.0175*Math.min(1.2,X),0,.0015)
  k.side(fr,[[.055,y-.1335],[.108,y-.1335],[.112,y-.1405],[.053,y-.1412]],.0268*Math.min(1.2,X),0,.002)
  if(s.mag>.01){k.side('black',[[.055,y-.14],[.108,y-.14],[.108+s.mag*.22,y-.14-s.mag],[.056+s.mag*.22,y-.14-s.mag]],.024,0,.002);k.box(s.glow?s.a:'black',0,y-.144-s.mag,.082+s.mag*.22,.028,.008,.056,.002)}
  k.into();Object.assign(k.g.userData,{magKind:'grip',kind:'pistol',boreY:y,boreR:s.r})
  k.box(fr,-.0112,y-.0085,.012,.0018,.0044,.026,.0007);k.box(fr,-.0136,y-.034,.03,.0026,.006,.008,.0012)
  if(s.glow){for(const q of [-1,1])k.box(s.a,q*(hw+.0004),y-.002,(zf+.04)/2,.0006,.0016,-zf,.0004)}
  return k.g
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
  18:{kind:'smg',f:'black',stock:'fold',top:'red',tip:'comp',magLen:.17},
  19:{kind:'smg',f:'fde',mag:'stick',magLen:.19,stock:'collapsible',top:'holo',tip:'brake',under:'vfg'},
  20:{kind:'smg',m:'grey',f:'black',mag:'stick',magLen:.17,stock:'collapsible',top:'red',tip:'supp',wide:1.08,light:1},
  21:{kind:'classic',f:'wood',mag:'short',stock:'wood',top:'irons'},
  22:{kind:'ar',f:'black',mag:'stanag',stock:'collapsible',top:'red',tip:'brake',under:'vfg',light:1},
  23:{kind:'bullpup',f:'od',mag:'bull',stock:'bull',top:'holo',tip:'hider'},
  24:{kind:'battle',m:'blue',f:'fde',mag:'box',stock:'collapsible',top:'holo',tip:'brake',under:'afg',wide:1},
  25:{kind:'lever'},
  26:{kind:'shotgun',f:'black',stock:'collapsible',top:'irons'},
  27:{kind:'shotgun',f:'dark',stock:'wood',top:'irons'},
  28:{kind:'lmg',f:'od',stock:'fixed',top:'red',tip:'hider',wide:1},
  29:{kind:'bolt',f:'wood',stock:'wood',top:'lpvo',tip:null},
  30:{kind:'bolt',m:'grey',f:'black',stock:'precision',top:'scope'},
  31:{kind:'ak',f:'wood',stock:'wood',top:'irons',tip:'brake'},
  32:{kind:'smg',stock:'collapsible',top:'red'},
  33:{kind:'ar',mag:'stanag',stock:'fixed',top:'holo'},
  34:{kind:'battle',top:'red'},
  35:{kind:'launcher',stock:'fixed'},
  38:{kind:'smg',stock:'fold'},
  39:{kind:'classic'},
  40:{kind:'smg',stock:'fold',top:'red'},
  42:{kind:'lmg',stock:'fixed',top:'red',wide:1},
  43:{kind:'ar',mag:'stanag',top:'red'},
  44:{kind:'shotgun',stock:'fixed'},
  45:{kind:'smg',mag:'stick',stock:'fold',top:'red'},
  46:{kind:'lmg',stock:'fixed',wide:1},
  47:{kind:'shotgun',stock:'fixed'},
  48:{kind:'bolt',stock:'precision'},
  49:{kind:'launcher',stock:'fixed'}}
 return {build,sidearm,ar07,holoRig,longMag,preview,specs,SIGHT_Y}
})()
