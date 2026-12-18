// The guns you have to find. A run starts with the AR-07 and nothing else; the
// rest come out of crates in the bandit camps, supply drops and hidden stashes.
// Guns 0 to 3 are the older authored props. Everything from 4 up is modelled
// here, in the same camera-local frame: -Z is the muzzle, the bore is level.
const gunCards=[
 {name:'AR-07',label:'AR–07   /   AUTO',about:'Issued rifle. Steady at any range.'},
 {name:'Pistol',label:'PISTOL   /   SEMI',about:'Light sidearm.'},
 {name:'SMG',label:'SMG   /   AUTO',about:'Very fast. Fades past close range.'},
 {name:'Sniper',label:'SNIPER   /   BOLT',about:'One hit, long scope.'},
 {name:'.44 Magnum',label:'.44 MAGNUM   /   REVOLVER',about:'Two hits to the body. Kicks hard.'},
 {name:'Trench 12',label:'TRENCH 12   /   PUMP',about:'Eight pellets. Ends a fight up close.'},
 {name:'Sawed-Off',label:'SAWED-OFF   /   DOUBLE',about:'Both barrels, arm’s length only.'},
 {name:'Viper AK',label:'VIPER AK   /   AUTO',about:'Viper Camp’s rifle. Two or three hits, wild kick.'},
 {name:'Ridge Hammer',label:'RIDGE HAMMER   /   BELT',about:'Red Ridge’s machine gun. 100 rounds, slow reload.'},
 {name:'Blackwater',label:'BLACKWATER   /   SCOPED',about:'Black Creek’s marksman rifle. One hit to the chest.'},
 {name:'Midas',label:'MIDAS   /   HAND CANNON',about:'Solid gold. One of a kind. Nothing gets up.'}]
// Where each new gun sits: hands, hip rest, iron sight line, and whether it is
// held like a long gun.
const gunHold={
 4:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.103},
 5:{long:true,r:[.036,-.07,.2],l:[-.042,-.066,-.17],sight:.071},
 6:{long:true,r:[.034,-.07,.165],l:[-.044,-.055,-.1],sight:.068},
 7:{long:true,r:[.037,-.082,.196],l:[-.043,-.062,-.165],sight:.102},
 8:{long:true,r:[.038,-.086,.2],l:[-.046,-.08,-.13],sight:.112},
 9:{long:true,r:[.037,-.082,.2],l:[-.042,-.068,-.16],sight:.1},
 10:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.108}}
const Arsenal=(()=>{
 const FIRST=4,owned=new Set([0])
 let last=0,M=null,card=null,rack=null,rackStamp=''
 const story=()=>typeof Campaign!=='undefined'&&Campaign.active||typeof TheatreWorld!=='undefined'&&TheatreWorld.active
 // Story missions keep the squad's issued weapons.
 const has=i=>i===0||owned.has(i)||i<4&&story()
 const list=()=>gunCards.map((_,i)=>i).filter(has)

 // ---------- materials
 function materials(){
  if(M)return M
  const grain=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#dcdad6';c.fillRect(0,0,w,h)
   for(let i=0;i<30000;i++){c.fillStyle=i%4?'#23272a30':'#ffffff70';c.fillRect(i*471.079%w,i*143.651%h,i%19?1:7,.9)}
   for(let i=0;i<260;i++){const x=i*155.763%w,y=i*317.363%h;c.strokeStyle=i%3?'#fffbe86a':'#2b262055';c.lineWidth=.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+5+14*cos(i*.3),y+5*sin(i*.7));c.stroke()}
  })
  const walnut=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#8a5230';c.fillRect(0,0,w,h)
   for(let i=0;i<190;i++){const y=i*h/190;c.strokeStyle=['#4a2412a0','#a9683b90','#c98a5266','#37190c8c'][i%4];c.lineWidth=.6+2.2*abs(sin(i*2.3));c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,y+5*sin(x*.013+i*.31)+3*sin(x*.041+i));c.stroke()}
   for(let i=0;i<7000;i++){c.fillStyle=i%2?'#2a120735':'#e2a86a26';c.fillRect(i*71.31%w,i*37.77%h,5+i%9,.9)}
  })
  const scales=canvasTex(256,256,(c,w,h)=>{
   c.fillStyle='#1d2b16';c.fillRect(0,0,w,h)
   for(let j=0;j<17;j++)for(let i=0;i<17;i++){const x=i*16+(j%2)*8,y=j*16;c.fillStyle=(i+j*3)%5===0?'#c7a53a':(i*2+j)%3?'#4f7a2e':'#34561f';c.beginPath();c.moveTo(x,y-9);c.lineTo(x+7,y);c.lineTo(x,y+9);c.lineTo(x-7,y);c.fill();c.fillStyle='#ffffff22';c.fillRect(x-2,y-6,2,5)}
  })
  const engrave=canvasTex(256,256,(c,w,h)=>{
   c.fillStyle='#fff';c.fillRect(0,0,w,h);c.strokeStyle='#8c6a2e';c.lineWidth=2
   for(let i=0;i<26;i++){const x=i*61.7%w,y=i*97.3%h;c.beginPath();for(let a=0;a<11;a+=.2)c.lineTo(x+a*2.1*cos(a),y+a*2.1*sin(a));c.stroke()}
  })
  for(const t of [grain,walnut,scales,engrave])t.wrapS=t.wrapT=T.RepeatWrapping
  const make=(c,metalness,roughness,o={})=>std(c,{map:grain,bumpMap:grain,bumpScale:.0006,roughnessMap:grain,metalness,roughness,envMapIntensity:1.2,...o})
  M={blue:make(0x2b3136,.72,.5),steel:make(0x7b8287,.78,.42),black:make(0x1b1d1e,.2,.86),worn:make(0x4a4f50,.62,.55),
   wood:std(0xb39a82,{map:walnut,bumpMap:walnut,bumpScale:.0012,roughness:.56,metalness:0}),
   dark:std(0x5a3f31,{map:walnut,bumpMap:walnut,bumpScale:.0012,roughness:.7}),
   brass:make(0xc9973f,.8,.34),shell:make(0xa22a20,.05,.6),red:make(0x8e2018,.25,.62),tape:std(0x4d4a3b,{map:fabric,bumpMap:fabric,bumpScale:.001,roughness:1}),
   scale:std(0xffffff,{map:scales,bumpMap:scales,bumpScale:.0016,roughness:.62}),
   gold:std(0xf2b544,{metalness:.95,roughness:.24,bumpMap:engrave,bumpScale:.0011,envMapIntensity:1.7,emissive:0x4a2a04,emissiveIntensity:.35}),
   ivory:std(0xeee2c8,{roughness:.42,bumpMap:grain,bumpScale:.0004}),
   glass:std(0x20343d,{metalness:.2,roughness:.08,emissive:0x0c2b36,emissiveIntensity:.6}),
   glowRed:flat(0xff4a2c),glowGreen:flat(0x9dff6a)}
  return M
 }

 // ---------- a small modelling kit, in view units
 function bench(){
  const g=new T.Group(),m=materials()
  let host=g
  const on=(geo,mat,x=0,y=0,z=0)=>mesh(host,geo,m[mat],x,y,z)
  const uvScale=(geo,k)=>{const u=geo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*k,u.getY(i)*k);return geo}
  const kit={g,
   into(o){host=o||g;return kit},
   part(name,x=0,y=0,z=0){const p=group(g,x,y,z);p.name=name;g.userData[name]=p;return p},
   // A side profile given as [z,y] points, extruded across the gun.
   side(mat,pts,w,x=0,r=.0025){
    const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),b=min(r,w*.3)
    const geo=new T.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:8})
    geo.translate(0,0,-(w-2*b)/2);geo.rotateY(-PI/2);return on(uvScale(geo,7),mat,x)
   },
   // A cross-section given as [x,y] points, run along the barrel.
   run(mat,pts,z0,z1,y=0,r=.002){
    const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),len=abs(z1-z0)
    const geo=new T.ExtrudeGeometry(s,{depth:len-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:2,curveSegments:10})
    geo.translate(0,0,min(z0,z1)+r);return on(uvScale(geo,7),mat,0,y)
   },
   tube(mat,r,z0,z1,y=0,x=0,r2=r,n=24){const geo=new T.CylinderGeometry(r2,r,abs(z1-z0),n);geo.rotateX(-PI/2);return on(geo,mat,x,y,(z0+z1)/2)},
   pin(mat,r,w,y,z,x=0,n=14){const geo=new T.CylinderGeometry(r,r,w,n);geo.rotateZ(PI/2);return on(geo,mat,x,y,z)},
   post(mat,r,y0,y1,z,x=0,n=12){return on(new T.CylinderGeometry(r,r,abs(y1-y0),n),mat,x,(y0+y1)/2,z)},
   box(mat,x,y,z,w,h,d,r=.002){return on(new B.RoundedBoxGeometry(w,h,d,2,min(r,w*.45,h*.45,d*.45)),mat,x,y,z)},
   wire(mat,pts,r=.0028,n=22){return on(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n,r,7,false),mat)},
   ring(mat,R,r,y,z,x=0){return on(new T.TorusGeometry(R,r,8,24),mat,x,y,z)},
   guard(mat,z0,z1,y,drop){return kit.wire(mat,[[0,y,z0],[0,y-drop*.8,z0+.004],[0,y-drop,(z0+z1)/2],[0,y-drop*.85,z1-.004],[0,y,z1]],.0032)},
   trigger(z,y){return kit.wire('steel',[[0,y,z],[0,y-.013,z-.004],[0,y-.026,z+.001]],.0028,8)}}
  return kit
 }
 // Grip outline raked back, from its top front corner.
 const grip=(z,y,h,w,rake)=>[[z,y],[z+w,y+.004],[z+w+rake*.45,y-h*.45],[z+w+rake+.004,y-h],[z+rake-.004,y-h-.004],[z+rake*.4,y-h*.55]]

 const build={
  // .44 Magnum: six-inch barrel with a full lug, fluted cylinder, walnut grip.
  4(){
   const k=bench(),y=.062
   k.side('steel',[[-.262,y+.017],[-.05,y+.018],[-.05,y-.03],[-.235,y-.026],[-.262,y-.012]],.026,0,.006)
   k.tube('blue',.0082,-.2645,-.255,y);k.box('steel',0,y+.02,-.155,.011,.008,.205,.002)
   for(let i=0;i<7;i++)k.box('blue',0,y+.0215,-.235+i*.026,.0125,.003,.013,.001)
   k.side('steel',[[-.262,y+.022],[-.25,y+.042],[-.236,y+.042],[-.222,y+.022]],.005);k.box('glowRed',0,y+.0385,-.2515,.0052,.007,.003,.001)
   // Frame with the window the cylinder sits in.
   k.side('steel',[[-.055,y+.034],[.05,y+.034],[.062,y+.02],[.07,y-.014],[.05,y-.036],[-.052,y-.04]],.02)
   k.side('steel',[[.034,y+.03],[.062,y+.026],[.086,y-.006],[.098,y-.042],[.064,y-.046],[.034,y-.036]],.0265)
   k.box('steel',0,y-.038,-.008,.026,.012,.092,.004)
   k.box('blue',0,y+.04,.047,.019,.0085,.02,.002);for(const s of [-1,1])k.box('blue',s*.0062,y+.0455,.053,.0055,.0055,.006,.001)
   const drum=k.part('drum',0,y-.003,-.008),shape=new T.Shape(),R=.0315
   for(let i=0;i<=120;i++){const a=i*TAU/120,f=max(0,cos(a*6))**3,r=R-.0052*f;shape[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))}
   const body=new T.ExtrudeGeometry(shape,{depth:.068,bevelEnabled:true,bevelThickness:.003,bevelSize:.002,bevelOffset:-.002,bevelSegments:2});body.translate(0,0,-.036)
   mesh(drum,body,materials().blue)
   k.into(drum);for(let i=0;i<6;i++){const a=(i+.5)*TAU/6;k.tube('brass',.0078,.034,.0385,.0205*sin(a),.0205*cos(a))}k.into()
   const hammer=k.part('hammer',0,y-.012,.07);k.into(hammer).side('blue',[[-.006,0],[.004,.034],[.024,.044],[.027,.036],[.013,.026],[.012,0]],.008).position.z=0;k.into()
   k.guard('steel',-.004,.062,y-.044,.042);k.trigger(.03,y-.046)
   k.side('wood',[[.06,y-.018],[.09,y-.016],[.102,y-.034],[.104,y-.058],[.112,y-.086],[.131,y-.128],[.138,y-.15],[.124,y-.16],[.092,y-.157],[.084,y-.13],[.073,y-.1],[.068,y-.074],[.058,y-.05]],.031,0,.009)
   k.pin('brass',.006,.033,y-.085,.089)
   return k.g
  },
  // Trench 12: pump shotgun with a vented heat shield and shells on the receiver.
  5(){
   const k=bench(),y=.038
   k.tube('blue',.0132,-.66,.02,y);k.tube('black',.0095,-.6605,-.64,y);k.tube('worn',.0125,-.56,.0,y-.031)
   k.tube('worn',.0145,-.575,-.552,y-.031);k.box('blue',0,y-.016,-.545,.016,.036,.016,.004)
   // Heat shield.
   const shield=[];for(let i=0;i<=14;i++){const a=-.35+i*(PI+.7)/14;shield.push([.0195*cos(a),.0195*sin(a)])}
   k.run('blue',[...shield,...shield.slice().reverse().map(([x,q])=>[x*.87,q*.87])],-.47,-.11,y,.0008)
   for(let j=0;j<9;j++)for(const a of [.42,PI/2,PI-.42]){const o=k.box('black',.0197*cos(a),y+.0197*sin(a),-.445+j*.038,.0065,.0022,.023,.001);o.rotation.z=a-PI/2}
   k.post('brass',.003,y+.018,y+.0265,-.645)
   // Receiver and ejection port.
   k.side('blue',[[-.025,y+.02],[.15,y+.021],[.186,y+.008],[.2,y-.018],[.186,y-.052],[.02,y-.056],[-.025,y-.046]],.037,0,.006)
   k.box('steel',.0178,y-.002,.052,.004,.019,.062,.002);k.box('black',0,y-.056,.02,.022,.006,.07,.002)
   for(let i=0;i<5;i++){const z=.0+i*.031;k.post('shell',.0092,y-.044,y+.004,z,-.0285);k.post('brass',.0096,y-.053,y-.041,z,-.0285)}
   k.box('black',-.0225,y-.026,.062,.008,.018,.15,.003)
   k.guard('blue',.085,.168,y-.054,.034);k.trigger(.126,y-.056)
   // The pump slides on its own.
   const pump=k.part('pump');k.into(pump)
   k.run('wood',[[-.021,-.021],[-.0245,0],[-.02,.02],[.02,.02],[.0245,0],[.021,-.021],[.01,-.027],[-.01,-.027]],-.3,-.125,y-.034,.004)
   for(let i=0;i<10;i++)k.box('dark',0,y-.0365,-.287+i*.0165,.0505,.034,.0042,.002);k.into()
   k.side('wood',[[.17,y+.006],[.205,y-.004],[.245,y-.016],[.43,y-.004],[.436,y-.11],[.41,y-.122],[.275,y-.066],[.243,y-.078],[.224,y-.1],[.196,y-.094],[.192,y-.06],[.17,y-.05]],.035,0,.01)
   k.side('black',[[.43,y-.002],[.446,y-.002],[.452,y-.112],[.436,y-.114]],.036,0,.004)
   return k.g
  },
  // Sawed-off: two short barrels, outside hammers, a taped stub of a stock.
  6(){
   const k=bench(),y=.03,barrels=k.part('barrels',0,y-.018,.02);k.into(barrels)
   for(const s of [-1,1]){k.tube('blue',.0168,-.35,.0,.018,s*.0172,.0178);k.tube('black',.0128,-.3508,-.33,.018,s*.0172);k.tube('worn',.0183,-.352,-.342,.018,s*.0172)}
   k.box('blue',0,.033,-.17,.009,.007,.345,.002);k.post('brass',.0032,.036,.044,-.338)
   k.run('wood',[[-.031,.008],[-.027,-.018],[-.012,-.03],[.012,-.03],[.027,-.018],[.031,.008]],-.215,-.035,0,.004)
   for(let i=0;i<6;i++)for(const s of [-1,1])k.box('dark',s*.0292,-.009,-.2+i*.029,.0035,.013,.014,.001)
   k.into()
   k.side('worn',[[.015,y+.026],[.088,y+.02],[.118,y+.004],[.13,y-.02],[.12,y-.044],[.02,y-.044],[.008,y-.03]],.05,0,.008)
   for(const s of [-1,1]){const h=k.side('blue',[[.07,y+.012],[.082,y+.034],[.101,y+.048],[.106,y+.041],[.094,y+.028],[.096,y+.008]],.008,s*.0215);k.pin('steel',.005,.004,y-.012,.06,s*.0268)}
   k.box('steel',0,y+.0215,.103,.011,.006,.035,.002)
   k.guard('blue',.046,.126,y-.042,.036);k.trigger(.074,y-.044);k.trigger(.094,y-.044)
   k.side('wood',[[.108,y+.006],[.146,y-.004],[.176,y-.022],[.214,y-.074],[.236,y-.118],[.212,y-.134],[.188,y-.124],[.16,y-.082],[.134,y-.054],[.112,y-.044]],.036,0,.01)
   for(let i=0;i<6;i++){const o=k.box('tape',0,y-.05-i*.0118,.166+i*.0092,.0395,.0135,.05,.004);o.rotation.x=.92}
   return k.g
  },
  // Viper AK: stamped receiver, snakeskin wrap, long curved magazine.
  7(){
   const k=bench(),y=.036
   k.tube('blue',.0082,-.585,-.02,y);k.tube('worn',.0125,-.62,-.57,y);for(const s of [-1,1])k.box('black',s*.0102,y,-.597,.006,.006,.026,.001)
   k.tube('blue',.0098,-.4,-.05,y+.029);k.side('blue',[[-.43,y-.012],[-.41,y+.041],[-.385,y+.041],[-.375,y-.012]],.02)
   // Front sight with ears.
   k.side('blue',[[-.548,y-.012],[-.541,y+.036],[-.521,y+.036],[-.51,y-.012]],.018);k.post('steel',.0022,y+.03,y+.0665,-.531)
   k.ring('blue',.0125,.0028,y+.055,-.531)
   k.run('wood',[[-.0235,.016],[-.0265,-.008],[-.019,-.029],[.019,-.029],[.0265,-.008],[.0235,.016]],-.335,-.085,y,.004)
   k.run('wood',[[-.018,.018],[-.0165,.042],[.0165,.042],[.018,.018]],-.33,-.09,y,.004)
   const wrap=k.run('scale',[[-.0248,.017],[-.0278,-.009],[-.02,-.0305],[.02,-.0305],[.0278,-.009],[.0248,.017]],-.245,-.135,y,.001)
   k.side('blue',[[-.085,y+.02],[.215,y+.018],[.22,y-.036],[-.085,y-.038]],.034,0,.004)
   const cover=[];for(let i=0;i<=10;i++){const a=i*PI/10;cover.push([.0168*cos(a),.0205*sin(a)])}
   k.run('blue',cover,-.03,.208,y+.018,.0015);for(let i=0;i<6;i++)k.box('worn',0,y+.0385,.045+i*.026,.012,.002,.012,.0008)
   k.side('blue',[[-.085,y+.018],[-.08,y+.046],[-.05,y+.05],[-.02,y+.03],[-.02,y+.018]],.026);k.box('blue',0,y+.057,-.057,.024,.013,.016,.002);k.box('black',0,y+.0635,-.057,.0045,.006,.018,.0005)
   const bolt=k.part('bolt');k.into(bolt).box('steel',.0195,y+.012,.075,.005,.011,.06,.002);k.pin('steel',.0042,.026,y+.014,.05,.031);k.into()
   k.box('worn',.0185,y-.004,.14,.0035,.007,.105,.001);for(const s of [-1,1]){k.box('worn',s*.0174,y-.02,.06,.003,.016,.1,.002);for(const z of [-.06,-.02,.135,.195])k.pin('steel',.0038,.003,y-.026,z,s*.0182,10)}
   // Banana magazine: swept arc with ribs.
   const arc=[],back=[];for(let i=0;i<=9;i++){const u=i/9,c=.25,a=u*.62;arc.push([-.018-c*(1-cos(a))-.0*u,y-.034-c*sin(a)*1.02]);back.push([.046-c*(1-cos(a))*1.12,y-.034-(c-.028)*sin(a)*1.02])}
   k.side('worn',[...arc,...back.reverse()],.0245,0,.005)
   for(let i=1;i<6;i++){const u=i/6,a=u*.62,o=k.box('blue',0,y-.034-.238*sin(a),.013-.25*(1-cos(a)),.0268,.004,.052,.001);o.rotation.x=-a*.9}
   k.side('scale',[[-.048,y-.135],[.02,y-.122],[.012,y-.15],[-.06,y-.163]],.0265)
   k.guard('blue',.072,.162,y-.037,.036);k.trigger(.118,y-.038)
   k.side('wood',grip(.152,y-.034,.088,.034,.034),.03,0,.008)
   k.side('wood',[[.215,y+.012],[.43,y-.006],[.436,y-.122],[.41,y-.126],[.215,y-.036]],.032,0,.009);k.side('worn',[[.43,y-.004],[.442,y-.004],[.448,y-.122],[.436,y-.124]],.033,0,.003)
   // A strip of red cloth tied to the barrel.
   k.tube('red',.0108,-.47,-.449,y);const tail=k.side('red',[[-.47,y-.008],[-.449,y-.008],[-.44,y-.07],[-.452,y-.064],[-.466,y-.078]],.003,.008)
   return k.g
  },
  // Ridge Hammer: belt-fed machine gun with a finned barrel and an ammo box.
  8(){
   const k=bench(),y=.042
   k.tube('blue',.0115,-.68,-.05,y);for(let i=0;i<19;i++)k.tube('worn',.0185,-.515+i*.0175,-.506+i*.0175,y)
   k.tube('worn',.0165,-.715,-.655,y,0,.0205);for(let i=0;i<4;i++)k.box('black',0,y,-.703+i*.014,.044*.95,.005,.005,.001)
   k.tube('blue',.0085,-.5,-.08,y-.033)
   k.side('blue',[[-.585,y+.008],[-.58,y+.054],[-.571,y+.054],[-.562,y+.008]],.007)
   k.side('worn',[[-.16,y+.026],[.18,y+.03],[.215,y+.016],[.22,y-.05],[-.16,y-.052]],.05,0,.005)
   k.side('blue',[[-.085,y+.028],[-.07,y+.05],[.13,y+.052],[.16,y+.03]],.046,0,.006);k.box('red',0,y+.0525,.03,.0465,.003,.028,.001);k.box('red',0,y+.0525,.075,.0465,.003,.012,.001)
   for(const s of [-1,1]){k.box('blue',s*.0252,y-.012,.06,.003,.05,.19,.002);k.box('black',s*.0262,y-.014,.155,.0035,.02,.045,.002);k.box('steel',s*.0266,y+.016,.02,.0035,.006,.15,.001);for(const z of [-.13,-.07,.0,.12,.195])k.pin('steel',.0042,.003,y-.038,z,s*.0262,10)}
   for(let i=0;i<9;i++)k.box('blue',0,y+.0535,-.055+i*.011,.02,.004,.0058,.001)
   // Rear sight, carry handle.
   k.side('blue',[[.112,y+.05],[.117,y+.068],[.13,y+.068],[.135,y+.05]],.028);k.box('black',0,y+.07,.123,.005,.008,.02,.0005)
   k.wire('blue',[[-.02,y+.03,-.125],[-.052,y+.052,-.13],[-.066,y+.05,-.17],[-.066,y+.05,-.25],[-.05,y+.05,-.285],[-.012,y+.02,-.285]],.0055,30);k.tube('black',.0105,-.25,-.175,y+.05,-.066)
   // Belt climbing out of the box into the feed tray.
   const belt=k.part('belt');k.into(belt)
   for(let i=0;i<13;i++){const u=i/12,a=u*1.5,x=-.026-.04*sin(a),q=y+.014-.095*(1-cos(a))*1.25-.02*u;const r=k.tube('brass',.0054,-.03,.03,q,x);k.tube('steel',.0036,-.048,-.03,q,x,.0012);k.box('black',x,q,.004,.0118,.0028,.011,.001)}
   k.into()
   k.box('worn',-.03,y-.122,-.004,.094,.094,.116,.006);k.box('red',-.03,y-.094,-.0625,.07,.02,.003,.001);k.box('black',-.03,y-.072,-.004,.098,.009,.12,.003)
   for(const s of [-1,1]){k.wire('worn',[[s*.012,y-.02,-.56],[s*.024,y-.034,-.48],[s*.022,y-.046,-.25]],.0048,14);k.box('black',s*.022,y-.047,-.245,.012,.01,.024,.003)}
   k.side('black',[[-.235,y-.026],[-.165,y-.026],[-.165,y-.056],[-.235,y-.05]],.05,0,.006)
   k.guard('blue',.082,.17,y-.05,.036);k.trigger(.126,y-.052)
   k.side('black',grip(.158,y-.048,.086,.036,.03),.031,0,.008)
   k.side('black',[[.215,y+.018],[.3,y+.016],[.315,y+.03],[.43,y+.024],[.436,y-.108],[.4,y-.112],[.315,y-.034],[.215,y-.044]],.034,0,.007);k.side('red',[[.35,y+.0],[.415,y-.003],[.416,y-.02],[.35,y-.015]],.0355)
   return k.g
  },
  // Blackwater: slim marksman rifle, fluted barrel, big scope, wrapped in dark cloth.
  9(){
   const k=bench(),y=.034
   k.tube('blue',.0098,-.64,-.1,y);for(let i=0;i<6;i++){const a=i*TAU/6+.3;k.tube('black',.0022,-.6,-.4,y+.0092*sin(a),.0092*cos(a),.0022,6)}
   k.tube('black',.0158,-.755,-.615,y);for(let i=0;i<5;i++)k.tube('blue',.0164,-.74+i*.024,-.733+i*.024,y)
   k.run('black',[[-.0215,.014],[-.0235,-.014],[-.013,-.028],[.013,-.028],[.0235,-.014],[.0215,.014],[.013,.022],[-.013,.022]],-.375,-.07,y,.003)
   for(let i=0;i<7;i++)for(const s of [-1,1])k.box('blue',s*.0228,y-.002,-.35+i*.039,.003,.011,.024,.001)
   for(let i=0;i<5;i++){const o=k.box('tape',0,y-.002,-.262+i*.0135,.0535,.0565,.0125,.005);o.rotation.x=.16}
   k.side('blue',[[-.075,y+.022],[.2,y+.022],[.215,y+.008],[.21,y-.03],[-.075,y-.034]],.036,0,.004)
   k.box('steel',.0182,y+.004,.07,.003,.016,.07,.001);for(let i=0;i<19;i++)k.box('black',0,y+.026,-.065+i*.0142,.017,.006,.0078,.001)
   // Scope.
   k.tube('black',.0158,-.09,.13,y+.066);k.tube('black',.0248,-.18,-.105,y+.066,0,.0252);k.tube('black',.0252,-.108,-.085,y+.066,0,.0158);k.tube('black',.0215,.125,.195,y+.066)
   k.tube('glass',.0222,-.1812,-.178,y+.066);k.tube('glass',.0185,.1945,.1965,y+.066)
   k.post('worn',.0105,y+.08,y+.094,.012);k.pin('worn',.0105,.03,y+.066,.012,.016);for(const z of [-.045,.075]){k.ring('blue',.0168,.0038,y+.066,z);k.box('blue',0,y+.04,z,.016,.03,.016,.002)}
   k.side('worn',[[-.03,y-.03],[.045,y-.03],[.038,y-.106],[-.037,y-.1]],.024,0,.004)
   for(const s of [-1,1])k.side('black',[[-.02,y-.045],[.03,y-.045],[.024,y-.09],[-.026,y-.086]],.002,s*.0125,.0005)
   k.guard('blue',.072,.164,y-.032,.034);k.trigger(.118,y-.033)
   k.side('black',grip(.154,y-.03,.09,.034,.028),.029,0,.008)
   // Skeleton stock with a cheek rest.
   k.side('blue',[[.21,y+.008],[.42,y+.002],[.42,y-.014],[.21,y-.014]],.02);k.side('blue',[[.21,y-.018],[.3,y-.056],[.42,y-.096],[.42,y-.112],[.29,y-.07],[.21,y-.034]],.018)
   k.side('black',[[.415,y+.012],[.438,y+.012],[.444,y-.118],[.418,y-.118]],.03,0,.004);k.box('tape',0,y+.012,.33,.032,.026,.1,.009)
   return k.g
  },
  // Midas: an oversized gold automatic. Triangular slide, ivory grips.
  10(){
   const k=bench(),y=.062
   k.side('gold',[[-.225,y-.012],[.095,y-.012],[.1,y-.03],[.07,y-.04],[-.03,y-.044],[-.205,y-.034]],.028,0,.004)
   const slide=k.part('slide');k.into(slide)
   k.run('gold',[[-.0158,-.012],[-.0165,.006],[-.0085,.026],[.0085,.026],[.0165,.006],[.0158,-.012]],-.085,.104,y,.0025)
   for(let i=0;i<9;i++)for(const s of [-1,1])k.box('black',s*.0162,y-.002,.05+i*.0058,.0016,.022,.0022,.0004)
   k.box('black',0,y+.031,.086,.02,.009,.012,.002);for(const s of [-1,1])k.box('glowGreen',s*.0062,y+.033,.0925,.003,.003,.001,.0004);k.into()
   k.run('gold',[[-.0145,-.012],[-.015,.006],[-.0078,.024],[.0078,.024],[.015,.006],[.0145,-.012]],-.262,-.087,y,.0025)
   for(let i=0;i<9;i++)k.box('black',0,y+.0255,-.24+i*.017,.0095,.002,.0075,.0006)
   k.tube('black',.0088,-.263,-.25,y+.003);k.ring('gold',.0105,.002,y+.003,-.2625)
   k.side('gold',[[-.252,y+.024],[-.247,y+.0405],[-.238,y+.0405],[-.228,y+.024]],.005);k.box('glowGreen',0,y+.0375,-.2374,.003,.003,.001,.0004)
   k.guard('gold',-.012,.062,y-.04,.04);k.trigger(.03,y-.042)
   k.side('gold',[[.056,y-.034],[.098,y-.03],[.108,y-.06],[.124,y-.142],[.079,y-.15],[.066,y-.09]],.025,0,.005)
   for(const s of [-1,1]){k.side('ivory',[[.066,y-.05],[.095,y-.048],[.104,y-.076],[.116,y-.134],[.085,y-.139],[.074,y-.09]],.0058,s*.0142,.002);k.pin('gold',.0095,.003,y-.092,.094,s*.0178,20);k.pin('red',.005,.0035,y-.092,.094,s*.0184,5)}
   k.box('gold',0,y-.148,.102,.03,.008,.052,.003);k.side('black',[[.092,y-.002],[.108,y+.018],[.117,y+.016],[.108,y-.006]],.008)
   return k.g
  }
 }

 // Merge each rigid group by material, keeping the parts that move apart.
 function bake(g){
  const moving=new Set(Object.values(g.userData).filter(o=>o?.isGroup)),undo=new Map()
  for(const host of [g,...moving]){
   const sets=new Map()
   for(const o of [...host.children])if(o.isMesh){
    o.updateMatrix();const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix)
    for(const n in geo.attributes)if(!['position','normal','uv'].includes(n))geo.deleteAttribute(n)
    if(!sets.has(o.material))sets.set(o.material,[]);sets.get(o.material).push(geo);host.remove(o)
   }
   for(const [mat,list] of sets){const o=mesh(host,U.mergeGeometries(list),mat);o.frustumCulled=false;o.receiveShadow=true}
  }
  for(const p of moving)p.userData.home={p:p.position.clone(),q:p.quaternion.clone()}
  return g
 }
 function prepare(){
  for(let i=FIRST;i<gunCards.length;i++){const g=bake(build[i]());g.name=gunCards[i].name;g.visible=false;viewRig.add(g);viewModels[i]=g}
 }
 // A copy for the world: in a crate, or in a partner's hands. Its materials are
 // its own, because the first-person layer has different lights.
 const copies=new Map(),paints=new Map()
 function worldModel(i){
  if(!copies.has(i)){
   const src=viewModels[i],hold=group(new T.Group())
   const o=src.clone();o.visible=true;hold.add(o)
   o.traverse(m=>{if(m.isMesh){if(m.userData.gunsmith){m.visible=false;return}if(!paints.has(m.material)){const c=m.material.clone();c.onBeforeCompile=m.material.onBeforeCompile;paints.set(m.material,c)}m.material=paints.get(m.material);m.castShadow=true;m.frustumCulled=true}})
   copies.set(i,hold)
  }
  const c=copies.get(i).clone();c.visible=true;return c
 }

 // ---------- moving parts, driven from the same timers as the shot and reload
 function frame(i,cycle){
  const g=viewModels[i],u=g?.userData
  if(!u)return
  const wait=gunWait[i],t=fireWait>0?1-fireWait/wait:1
  const bump=sin(PI*clamp(t/.5))
  const set=(p,x=0,y=0,z=0)=>p.position.copy(p.userData.home.p).add(new V(x,y,z))
  if(u.pump){const p=sin(PI*clamp((t-.3)/.52));set(u.pump,0,0,.085*max(p,cycle>0?sin(PI*clamp((cycle-.78)/.18)):0))}
  if(u.slide)set(u.slide,0,0,.05*(ammo===0&&i===propIndex&&!reload?1:sin(PI*clamp(t/.45))))
  if(u.bolt)set(u.bolt,0,0,.05*max(bump,cycle>0?sin(PI*clamp((cycle-.8)/.14)):0))
  if(u.belt)set(u.belt,.004*sin(PI*clamp(t*1.1)),0,0)
  if(u.drum){u.drum.rotation.z=-(propCapacity[i]-(i===propIndex?ammo:0)+(t<1?smooth(t/.6)-1:0))*TAU/6;set(u.drum,-.05*sin(PI*clamp((cycle-.12)/.7)),-.01*sin(PI*clamp((cycle-.12)/.7)),0)}
  if(u.hammer)u.hammer.rotation.x=-.75*(1-smooth(abs(t-.6)/.35))*(t<1?1:0)
  if(u.barrels)u.barrels.rotation.x=-.62*smooth(cycle/.22)*(1-smooth((cycle-.68)/.16))
 }

 // ---------- having and picking guns
 function give(i,quiet){
  if(!gunCards[i]||has(i))return false
  owned.add(i);propStock[i]=propCapacity[i]
  if(!quiet){tone(392,392,.07,.18);tone(523,523,.07,.2,.1);tone(784,784,.08,.34,.2)}
  return true
 }
 function missing(i){toast(gunCards[i].name+' not found yet   /   Look in bandit camps, supply drops and hidden stashes');noise(420,.06,.08)}
 // Key 2: bring up the last gun used, then step through the ones you have.
 function two(){
  const guns=list()
  if(weapon===2&&!unarmed&&!carrying){if(guns.length>1)chooseVariant(guns[(guns.indexOf(propIndex)+1)%guns.length]);return}
  if(has(last)&&last)chooseVariant(last);else equip(2)
 }
 function picked(i){last=i}

 // ---------- damage numbers shown on the card
 const bars=i=>{
  const hits=[41,41,41*.72,220,86,8*17,12*15,53,44,100,190][i]
  return [['Damage',clamp(hits/200)],['Fire rate',clamp(.1/gunWait[i])],['Range',clamp([68,40,26,150,45,20,10,62,66,120,50][i]/150)],['Rounds',clamp(propCapacity[i]/60)]]
 }
 function ui(){
  if(card)return
  const css=document.createElement('style')
  css.textContent='#gunCard{position:absolute;right:3vw;top:19vh;width:270px;padding:16px 18px 14px;background:linear-gradient(#13251df0,#0a1611f0);border-left:3px solid var(--hot);pointer-events:none;transition:opacity .22s,transform .3s cubic-bezier(.2,.9,.2,1);opacity:0;transform:translateX(26px)}'+
   '#gunCard.on{opacity:1;transform:none}#gunCard small{display:block;letter-spacing:.16em;text-transform:uppercase;font-size:11px;color:#ffc77d}#gunCard b{display:block;font-size:27px;letter-spacing:.06em;text-transform:uppercase;margin:3px 0 4px}'+
   '#gunCard p{margin:0 0 10px;font-size:13px;opacity:.85}#gunCard i{display:grid;grid-template-columns:78px 1fr;align-items:center;font-style:normal;font-size:12px;margin:5px 0}#gunCard i u{height:5px;background:#ffffff22;display:block}#gunCard i u:before{content:"";display:block;height:5px;width:var(--v);background:var(--hot)}'+
   '#gunCard.gold{border-color:#ffd25a}#gunCard.gold b{color:#ffd25a}'+
   '#gunRack{position:absolute;right:3vw;bottom:calc(4vh + 78px);display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none;transition:opacity .22s}#gunRack span{font-size:12px;letter-spacing:.1em;text-transform:uppercase;padding:3px 8px;background:#0a1611b8;border-right:2px solid #ffffff30;opacity:.75}#gunRack span.on{opacity:1;border-color:var(--hot);color:#ffd9a0;font-weight:bold}'+
   'body:not(.fullHud) #hud:not(.recent) #gunRack,body[data-camera="2"] #hud #gunRack{opacity:0}'
  document.head.appendChild(css)
  card=document.createElement('div');card.id='gunCard';card.setAttribute('role','status');$('hud').appendChild(card)
  rack=document.createElement('div');rack.id='gunRack';rack.setAttribute('aria-hidden','true');$('hud').appendChild(rack)
 }
 let cardTime=0
 function showCard(i,title='New gun'){
  ui();const c=gunCards[i]
  card.className=i===10?'gold':'';card.replaceChildren()
  const add=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;card.append(e);return e}
  add('small',title);add('b',c.name);add('p',c.about)
  for(const [n,v] of bars(i)){const row=add('i',n),u=document.createElement('u');u.style.setProperty('--v',Math.round(v*100)+'%');row.append(u)}
  add('small',keyName('Digit2')+'  switches guns')
  void card.offsetWidth;card.classList.add('on');cardTime=5
 }
 function step(dt){
  ui()
  if(cardTime>0&&(cardTime-=dt)<=0)card.classList.remove('on')
  const guns=list(),stamp=guns.join()+'/'+propIndex+'/'+(weapon===2&&!unarmed)
  if(stamp!==rackStamp){
   rackStamp=stamp;rack.replaceChildren()
   rack.hidden=guns.length<2||story()
   for(const i of guns){const s=document.createElement('span');s.textContent=gunCards[i].name;s.className=i===propIndex&&weapon===2&&!unarmed?'on':'';rack.append(s)}
   for(const [id,i] of [['hintKeyP',1],['hintDigit7',2],['hintDigit8',3]])$(id).style.opacity=has(i)?'':'.32'
  }
 }
 function reset(){owned.clear();owned.add(0);last=0;cardTime=0;card?.classList.remove('on');rackStamp=''}
 const save=()=>[...owned]
 function load(d){
  owned.clear();owned.add(0)
  // Runs saved before guns had to be found keep the four they had.
  for(const i of Array.isArray(d)?d:[0,1,2,3])if(Number.isInteger(i)&&gunCards[i])owned.add(i)
  last=has(propIndex)?propIndex:0;rackStamp=''
 }
 return {has,list,give,missing,two,picked,prepare,worldModel,frame,showCard,step,reset,save,load,story,
  get owned(){return [...owned]},get last(){return last}}
})()

// One pull of a shotgun is several rays. The wounds land one by one here; for
// a guest they are added up per target, so the host gets one message each.
const gunPellets={5:[8,.034],6:[12,.07]}
let pelletTags=null
function tagBasin(m){
 if(!pelletTags){sendBasin(m);return}
 const key=m.t+(m.i??''),had=pelletTags.get(key)
 if(!had)pelletTags.set(key,{...m,c:1})
 else{had.c++;if(m.n===105&&had.n!==105)Object.assign(had,{n:m.n,anchor:m.anchor})}
}
function firePellets(o,d){
 const [count,spread]=gunPellets[propIndex],gun=propIndex
 const u=new V(0,1,0).cross(d).normalize(),v=d.clone().cross(u)
 pelletTags=new Map()
 for(let i=0;i<count;i++){
  const a=i*2.39996+Math.random()*.5,r=spread*sqrt((i+.4)/count)*(1-.35*zoom)
  resolveAttack(false,o.clone(),d.clone().addScaledVector(u,cos(a)*r).addScaledVector(v,sin(a)*r).normalize(),gunReach[gun],gun)
 }
 const tags=pelletTags;pelletTags=null
 for(const m of tags.values())sendBasin(m)
}
const validGun=w=>Number.isInteger(w)&&w>=0&&w<gunReach.length
const validPellets=c=>c===undefined||Number.isInteger(c)&&c>0&&c<=12
