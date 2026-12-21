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
 {name:'Midas',label:'MIDAS   /   HAND CANNON',about:'Solid gold. One of a kind. Nothing gets up.'},
 // Legendary and mythic: very rare, in any crate, stash or drop.
 {name:'Tempest',label:'TEMPEST   /   AUTO',about:'Legendary rifle. Two hits to the chest, and the body crackles with lightning.'},
 {name:'Dragonbreath',label:'DRAGONBREATH   /   AUTO SHOTGUN',about:'Legendary drum shotgun. Full auto, and the last shell breathes fire.'},
 {name:'Eclipse',label:'ECLIPSE   /   HEAVY SCOPED',about:'Legendary heavy rifle. One hit, and the body goes pitch black with Eclipse loot on it.'},
 {name:'Wraith',label:'WRAITH   /   AUTO',about:'Mythic rifle. Almost no kick. A kill makes you nearly invisible for 3 seconds.'},
 {name:'Leviathan',label:'LEVIATHAN   /   SCOPED SEMI',about:'Mythic marksman rifle. Rounds stick in and blow up a second later.'},
 // Found everywhere else, common to rare.
 {name:'Kestrel',label:'KESTREL   /   AUTO PISTOL',about:'Machine pistol. Empties itself in a second and a half.'},
 {name:'Boar .50',label:'BOAR .50   /   HAND CANNON',about:'A pistol that hits like a rifle. Seven rounds.'},
 {name:'Cricket',label:'CRICKET   /   AUTO',about:'Tiny and very fast. Best inside a room.'},
 {name:'Hornet',label:'HORNET   /   AUTO',about:'Light SMG. Easy to hold on target.'},
 {name:'Bulldog',label:'BULLDOG   /   AUTO',about:'Heavy SMG. Slower, but every round counts.'},
 {name:'Ranger',label:'RANGER   /   SEMI',about:'Wooden rifle, one round per pull. Steady far out.'},
 {name:'Jackal',label:'JACKAL   /   AUTO',about:'Short rifle. Quick to fire and quick to reload.'},
 {name:'Mantis',label:'MANTIS   /   AUTO',about:'Magazine behind the grip. Fast and calm.'},
 {name:'Condor',label:'CONDOR   /   AUTO',about:'Battle rifle. Heavy rounds, heavy kick.'},
 {name:'Drover',label:'DROVER   /   LEVER',about:'Old lever rifle. Two hits from a long way off.'},
 {name:'Badger',label:'BADGER   /   SEMI SHOTGUN',about:'Eight pellets as fast as you can pull.'},
 {name:'Gator',label:'GATOR   /   SLUG',about:'One big slug instead of pellets. Reaches far.'},
 {name:'Rhino',label:'RHINO   /   MACHINE GUN',about:'75 rounds in a drum. Slow to reload.'},
 {name:'Falcon',label:'FALCON   /   LIGHT BOLT',about:'Light scoped rifle. Quicker than the Sniper.'},
 {name:'Longbow',label:'LONGBOW   /   SCOPED SEMI',about:'Heavy scoped rifle. One hit to the chest.'},
 {name:'Mule',label:'MULE   /   AUTO',about:'Carbine with a 50 round drum.'},
 {name:'Frostbite',label:'FROSTBITE   /   AUTO',about:'Legendary SMG. Every hit freezes the target and slows it down.'},
 {name:'Bloodmoon',label:'BLOODMOON   /   AUTO',about:'Legendary rifle. Every hit gives you health back.'},
 {name:'Stormcaller',label:'STORMCALLER   /   AUTO',about:'Mythic rifle. Every fourth hit calls lightning down on the target.'},
 {name:'Singularity',label:'SINGULARITY   /   HEAVY',about:'Mythic launcher. The round opens a black hole that drags rivals in, then collapses.'},
 // 2.22: every one of these has a power of its own (legendPowers.js).
 {name:'Rivet Gun',label:'RIVET GUN   /   SEMI',about:'Nail gun. A hit pins the target to the wall behind it for a second.'},
 {name:'Flare Pistol',label:'FLARE PISTOL   /   SINGLE',about:'One flare at a time. Sets the target on fire and lights up the area.'},
 {name:'Brush Cutter',label:'BRUSH CUTTER   /   AUTO',about:'Fast, light rounds that go through thin walls, planks and fences.'},
 {name:'Harpoon Rifle',label:'HARPOON RIFLE   /   SINGLE',about:'Fires a harpoon on a line. A hit drags the target to you.'},
 {name:'Yellowjacket',label:'YELLOWJACKET   /   AUTO',about:'Legendary SMG. Rounds bend toward the nearest enemy.'},
 {name:'Ricochet',label:'RICOCHET   /   SEMI',about:'Legendary pistol. Rounds bounce off walls up to three times.'},
 {name:'Ironwood',label:'IRONWOOD   /   BELT',about:'Legendary machine gun. Fires faster the longer you hold the trigger.'},
 {name:'Mirage',label:'MIRAGE   /   AUTO',about:'Legendary rifle. Reloading leaves a copy of you behind that draws enemy fire.'},
 {name:'Tidecaller',label:'TIDECALLER   /   PUMP',about:'Legendary shotgun. Each shot sends a wave that knocks enemies off their feet.'},
 {name:'Lantern',label:'LANTERN   /   AUTO',about:'Legendary SMG. Enemies you hit glow for 6 seconds, through walls and smoke.'},
 {name:'Bramble',label:'BRAMBLE   /   MACHINE GUN',about:'Legendary machine gun. Missed rounds grow thorns that hurt enemies who walk through.'},
 {name:'Hydra',label:'HYDRA   /   PUMP',about:'Mythic shotgun. Every pellet that hits splits into three more.'},
 {name:'Storm Crown',label:'STORM CROWN   /   SCOPED BOLT',about:'Mythic sniper. Lightning strikes where the round lands and jumps to enemies nearby.'},
 {name:'Starfall',label:'STARFALL   /   CHARGE',about:'Mythic launcher. Hold the trigger to charge, let go to drop a meteor where you aim.'}]
// Where each new gun sits: hands, hip rest, iron sight line, and whether it is
// held like a long gun.
const gunHold={
 1:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.092},
 4:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.103},
 5:{long:true,r:[.036,-.07,.2],l:[-.042,-.066,-.17],sight:.071},
 6:{long:true,r:[.034,-.07,.165],l:[-.044,-.055,-.1],sight:.068},
 7:{long:true,r:[.037,-.082,.196],l:[-.043,-.062,-.165],sight:.102},
 8:{long:true,r:[.038,-.086,.2],l:[-.046,-.08,-.13],sight:.112},
 9:{long:true,r:[.037,-.082,.2],l:[-.042,-.068,-.16],sight:.1},
 10:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.108},
 11:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 12:{long:true,r:[.037,-.084,.19],l:[-.045,-.07,-.2],sight:.073},
 13:{long:true,r:[.038,-.086,.2],l:[-.044,-.072,-.25],sight:.112},
 14:{long:true,r:[.037,-.08,.19],l:[-.043,-.062,-.19],sight:.1},
 15:{long:true,r:[.037,-.08,.2],l:[-.043,-.064,-.22],sight:.1},
 16:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.105},
 17:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.105},
 18:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.1],sight:.1},
 19:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.13],sight:.1},
 20:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.13],sight:.1},
 21:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.1},
 22:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 23:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.13],sight:.1},
 24:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 25:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.1},
 26:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.1},
 27:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.1},
 28:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 29:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 30:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 31:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 32:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.14],sight:.1},
 33:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.19],sight:.1},
 34:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 35:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 36:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.105},
 37:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.105},
 38:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.1],sight:.1},
 39:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 40:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.1],sight:.1},
 41:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.105},
 42:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.1},
 43:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.15],sight:.1},
 44:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 45:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.1],sight:.1},
 46:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.19],sight:.1},
 47:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.15],sight:.1},
 48:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 49:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1}}
// Rarity of every gun, the item guide's order: Standard, Uncommon, Rare, Camp
// special, One of a kind, Legendary, Mythic. Colors are in loadout.css.
const gunTier=[0,0,1,2,2,1,1,3,3,3,4,5,5,5,6,6,1,2,1,1,2,1,1,2,2,1,2,2,2,1,2,2,5,5,6,6,1,1,1,2,5,5,5,5,5,5,5,6,6,6],tierNames=['Standard','Uncommon','Rare','Camp special','One of a kind','Legendary','Mythic']
const Arsenal=(()=>{
 const FIRST=4,owned=new Set([0])
 let M=null,card=null
 const story=()=>typeof Campaign!=='undefined'&&Campaign.active||typeof TheatreWorld!=='undefined'&&TheatreWorld.active
 // Story missions keep the squad's issued weapons.
 const has=i=>basin?.pvp?owned.has(i):i===0||owned.has(i)||i<4&&story()
 const list=()=>gunCards.map((_,i)=>i).filter(has)

 // ---------- materials
 function materials(){
  if(M)return M
  const grain=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#dcdad6';c.fillRect(0,0,w,h)
   for(let i=0;i<30000;i++){c.fillStyle=i%4?'#23272a30':'#ffffff70';c.fillRect(i*471.079%w,i*143.651%h,i%19?1:7,.9)}
   for(let i=0;i<260;i++){const x=i*155.763%w,y=i*317.363%h;c.strokeStyle=i%3?'#fffbe86a':'#2b262055';c.lineWidth=.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+5+14*cos(i*.3),y+5*sin(i*.7));c.stroke()}
  })
  // Oiled walnut: a dark brown base, long wandering grain, open pores and a
  // few darker streaks. Kept low in saturation so it reads as old gun wood.
  const walnut=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#5a3c29';c.fillRect(0,0,w,h)
   for(let i=0;i<34;i++){const y=i*h/34+9*sin(i*1.7);c.fillStyle=i%3?'#4a301f40':'#6e4b3330';c.fillRect(0,y,w,6+8*abs(sin(i*2.1)))}
   for(let i=0;i<260;i++){const y=i*h/260;c.strokeStyle=['#2e1a0e70','#6d4a3048','#7a573a30','#24130a66'][i%4];c.lineWidth=.5+1.4*abs(sin(i*2.3));c.beginPath();for(let x=0;x<=w;x+=12)c.lineTo(x,y+6*sin(x*.011+i*.29)+2.5*sin(x*.037+i));c.stroke()}
   for(let i=0;i<9000;i++){c.fillStyle=i%3?'#1c0d0544':'#8a654322';c.fillRect(i*71.31%w,i*37.77%h,2+i%6,.8)}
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
  // Real finishes: parkerized or nitrided steel is a dark, satin grey, not
  // black; polymer is matte and barely reflects; bright steel only where parts
  // rub (bolts, pins); walnut is oiled and fairly dark.
  M={blue:make(0x1f2123,.58,.52),steel:make(0x8f9396,.9,.32),black:make(0x1d1e1f,.04,.74,{envMapIntensity:.8}),worn:make(0x323537,.56,.58),
   wood:std(0xb3a396,{map:walnut,bumpMap:walnut,bumpScale:.0007,roughness:.5,metalness:0}),
   dark:std(0x8f7f76,{map:walnut,bumpMap:walnut,bumpScale:.0009,roughness:.62}),
   brass:make(0xb88d4c,.88,.36),shell:make(0x5c1d17,0,.48,{envMapIntensity:.9}),red:make(0x6e1e17,.05,.7),tape:std(0x4d4a3b,{map:fabric,bumpMap:fabric,bumpScale:.001,roughness:1}),
   // Shotgun hulls are plastic, a deep worn red; the head is brass.
   hull:std(0x4c1813,{roughness:.56,metalness:0,envMapIntensity:.9,bumpMap:grain,bumpScale:.0002}),hullGreen:std(0x2e3d2a,{roughness:.45,metalness:0,envMapIntensity:.9}),
   rubber:std(0x151617,{roughness:.92,metalness:0,map:grain,bumpMap:grain,bumpScale:.0012}),
   bore:std(0x050505,{roughness:.9,metalness:0}),
   scale:std(0xffffff,{map:scales,bumpMap:scales,bumpScale:.0016,roughness:.62}),
   gold:std(0xf2b544,{metalness:.95,roughness:.24,bumpMap:engrave,bumpScale:.0011,envMapIntensity:1.7,emissive:0x4a2a04,emissiveIntensity:.35}),
   ivory:std(0xeee2c8,{roughness:.42,bumpMap:grain,bumpScale:.0004}),
   glass:std(0x20343d,{metalness:.2,roughness:.08,emissive:0x0c2b36,emissiveIntensity:.6}),
   glowRed:flat(0xff4a2c),glowGreen:flat(0x9dff6a),
   // Legendary and mythic finishes.
   carbon:make(0x26282a,.25,.7),enamel:make(0x7c1812,.35,.36),
   obsidian:std(0x0c0d11,{metalness:.65,roughness:.17,envMapIntensity:1.7,bumpMap:grain,bumpScale:.0003}),
   ceramic:std(0xe8e5de,{metalness:.05,roughness:.3,bumpMap:grain,bumpScale:.0003,envMapIntensity:1.3}),
   glowOrange:flat(0xff8a2a),glowMythic:flat(0xff3d6e),
   ice:std(0x9fd6ec,{metalness:.15,roughness:.16,envMapIntensity:1.5,bumpMap:grain,bumpScale:.0006}),
   glowIce:flat(0x8fe9ff),glowBlood:flat(0xff1f2e),glowStorm:flat(0x5aa8ff),glowVoid:flat(0x9a4dff),
   jacket:make(0xe0a516,.3,.34),tide:make(0x0d4a52,.45,.3),
   glowAmber:flat(0xffc23a),glowTide:flat(0x3ee0c8),glowMirage:flat(0xc7a6ff),glowThorn:flat(0x7dff4a),glowStar:flat(0xfff0b8),
   // 2.24 furniture: flat dark earth and olive drab polymer, cerakote grey.
   fde:make(0x8b7656,.04,.72,{envMapIntensity:.8}),od:make(0x454c38,.04,.74,{envMapIntensity:.8}),grey:make(0x56595b,.3,.52)}
  for(const [kind,names] of Object.entries({metal:'blue worn',steel:'steel brass gold',polymer:'black carbon ivory shell hull hullGreen rubber fde od',wood:'wood dark',paint:'red scale enamel obsidian ceramic ice jacket tide grey',soft:'tape'}))for(const n of names.split(' '))GunFinish.coat(M[n],kind)
  // Under brass and gold there is only more of the same.
  for(const n of ['brass','gold'])GunFinish.bare(M[n],n==='gold'?0xffdf94:0xe2c48a,.55)
  return M
 }

 // ---------- a small modelling kit, in view units
 // Share a smooth normal between faces that meet at a gentle angle.
 function soften(geo,limit=.62){
  const p=geo.attributes.position,n=geo.attributes.normal,at=new Map(),key=i=>Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4),src=n.array.slice()
  for(let i=0;i<p.count;i++){const k=key(i);let l=at.get(k);if(!l)at.set(k,l=[]);l.push(i)}
  for(const l of at.values())for(const i of l){let x=0,y=0,z=0;const a=src[i*3],b=src[i*3+1],c=src[i*3+2];for(const j of l){const d=a*src[j*3]+b*src[j*3+1]+c*src[j*3+2];if(d>limit){x+=src[j*3];y+=src[j*3+1];z+=src[j*3+2]}}const L=Math.hypot(x,y,z)||1;n.setXYZ(i,x/L,y/L,z/L)}
 }
 const marks=new Map()
 function markMat(text,aspect){
  if(marks.has(text))return marks.get(text)
  const H=96,W=Math.round(H*aspect),t=canvasTex(W,H,(c,w,h)=>{
   c.clearRect(0,0,w,h);c.fillStyle='#d8d6cf';c.font='600 '+Math.round(h*.33)+'px Consolas, monospace';c.textBaseline='middle'
   const lines=text.split('\n');lines.forEach((l,i)=>c.fillText(l,4,h*(lines.length>1?.3+.42*i:.52)))
   // Worn out of the deepest parts, as real stampings are.
   c.globalCompositeOperation='destination-out';for(let i=0;i<w*h/22;i++){c.fillStyle='rgba(0,0,0,'+(.25+.6*((i*.618)%1))+')';c.fillRect(i*37.7%w,i*19.3%h,1+i%3,1)}
  })
  const m=std(0xffffff,{map:t,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,roughness:.55,metalness:.4})
  marks.set(text,m);return m
 }
 function bench(){
  const g=new T.Group(),m=materials()
  let host=g
  const on=(geo,mat,x=0,y=0,z=0)=>mesh(host,geo,m[mat],x,y,z)
  const uvScale=(geo,k)=>{const u=geo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*k,u.getY(i)*k);return geo}
  const kit={g,
   into(o){host=o||g;return kit},
   part(name,x=0,y=0,z=0){const p=group(g,x,y,z);p.name=name;g.userData[name]=p;return p},
   // A side profile given as [z,y] points, extruded across the gun.
   // Wooden and moulded furniture is carved round; metal keeps its flats.
   side(mat,pts,w,x=0,r=.0025){
    const carved=(mat==='wood'||mat==='dark'||r>.006)&&w>.022,s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),b=carved?w*.42:min(r,w*.3)
    const geo=new T.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:carved?min(b,.011):b,bevelOffset:carved?-min(b,.011):-b,bevelSegments:carved?6:2,curveSegments:8})
    if(carved)soften(geo)
    geo.translate(0,0,-(w-2*b)/2);geo.rotateY(-PI/2);return on(uvScale(geo,7),mat,x)
   },
   // A cross-section given as [x,y] points, run along the barrel.
   run(mat,pts,z0,z1,y=0,r=.002){
    const round=mat==='wood'||mat==='dark'||mat==='scale',line=pts.map(p=>new T.Vector2(p[0],p[1])),s=new T.Shape(round?new T.SplineCurve([...line,line[0]]).getPoints(40).slice(0,-1):line),len=abs(z1-z0)
    const geo=new T.ExtrudeGeometry(s,{depth:len-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:2,curveSegments:10})
    if(round)soften(geo);geo.translate(0,0,min(z0,z1)+r);return on(uvScale(geo,7),mat,0,y)
   },
   tube(mat,r,z0,z1,y=0,x=0,r2=r,n=24){const geo=new T.CylinderGeometry(r2,r,abs(z1-z0),n);geo.rotateX(-PI/2);return on(geo,mat,x,y,(z0+z1)/2)},
   pin(mat,r,w,y,z,x=0,n=14){const geo=new T.CylinderGeometry(r,r,w,n);geo.rotateZ(PI/2);return on(geo,mat,x,y,z)},
   post(mat,r,y0,y1,z,x=0,n=12){return on(new T.CylinderGeometry(r,r,abs(y1-y0),n),mat,x,(y0+y1)/2,z)},
   // Tiny parts (cuts, teeth, dots) are plain boxes: their rounding would not show.
   box(mat,x,y,z,w,h,d,r=.002){return on(r<=.0006?new T.BoxGeometry(w,h,d):new B.RoundedBoxGeometry(w,h,d,2,min(r,w*.45,h*.45,d*.45)),mat,x,y,z)},
   wire(mat,pts,r=.0028,n=22){return on(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n,r,7,false),mat)},
   ring(mat,R,r,y,z,x=0){return on(new T.TorusGeometry(R,r,8,24),mat,x,y,z)},
   guard(mat,z0,z1,y,drop){return kit.wire(mat,[[0,y,z0],[0,y-drop*.8,z0+.004],[0,y-drop,(z0+z1)/2],[0,y-drop*.85,z1-.004],[0,y,z1]],.0032)},
   trigger(z,y){return kit.wire('steel',[[0,y,z],[0,y-.013,z-.004],[0,y-.026,z+.001]],.0028,8)},
   // A rail of the usual pattern: a dovetail base and square teeth about a
   // centimetre apart, cut across. yTop is the top face.
   rail(z0,z1,yTop,x=0,w=.021,mat='blue'){
    const len=abs(z1-z0),mid=(z0+z1)/2
    kit.box(mat,x,yTop-.0058,mid,w*.72,.0046,len,.0008);kit.box(mat,x,yTop-.0032,mid,w,.0022,len,.0006)
    const n=Math.floor(len/.0105)
    for(let i=0;i<n;i++)kit.box(mat,x,yTop-.0011,min(z0,z1)+.0053+i*len/n,w*.94,.0022,.0056,.0005)
   },
   // A shotgun shell standing up: brass head with its rim, the plastic hull and
   // the folded crimp. Real size, 18.5 mm across.
   shell(x,y,z,up=1,hull='hull'){
    kit.post('brass',.0096,y,y+.0012*up,z,x,18);kit.post('brass',.0092,y+.0012*up,y+.012*up,z,x,18)
    kit.post(hull,.0091,y+.012*up,y+.05*up,z,x,18);kit.post(hull,.0084,y+.05*up,y+.0516*up,z,x,18)
    kit.post('bore',.0046,y+.0512*up,y+.0519*up,z,x,10)
   },
   // A slotted screw head on a side face (s is the side, +1 or -1).
   screw(x,y,z,s=1,r=.0028){kit.pin('steel',r,.0012,y,z,x,12);kit.box('bore',x+s*.0005,y,z,.0006,.0006,r*1.6,.0002)},
   // Roll marks stamped into the steel: light, worn lettering on a side face.
   mark(text,x,y,z,w,h,s=-1){
    const g=new T.PlaneGeometry(w,h);g.rotateY(s*PI/2);const o=new T.Mesh(g,markMat(text,w/h));o.position.set(x+s*.0003,y,z);o.renderOrder=1;host.add(o);return o
   },
   // A turned part: [radius,z] pairs spun round the bore axis.
   lathe(mat,prof,y=0,x=0,n=28){const geo=new T.LatheGeometry(prof.map(([r,z])=>new T.Vector2(Math.max(r,1e-5),z)),n);geo.rotateX(PI/2);return on(geo,mat,x,y)},
   // A dark hole: bore, port or vent.
   hole(r,z,y,x=0){return kit.tube('bore',r,z-.0006,z+.004,y,x)}}
  return kit
 }
 // Grip outline raked back, from its top front corner.
 const grip=(z,y,h,w,rake)=>[[z,y],[z+w,y+.004],[z+w+rake*.45,y-h*.45],[z+w+rake+.004,y-h],[z+rake-.004,y-h-.004],[z+rake*.4,y-h*.55]]

 const build={
  // .44 Magnum: six-inch barrel with a full lug, fluted cylinder, walnut grip.
  4(){
   const k=bench(),y=.062
   // Round barrel on a full-length underlug, a ventilated rib on top.
   k.tube('steel',.0112,-.262,-.05,y,0,.0112,32);k.hole(.0056,-.262,y);k.ring('steel',.0106,.0012,y,-.2612)
   k.side('steel',[[-.249,y-.004],[-.05,y-.002],[-.05,y-.03],[-.232,y-.027],[-.249,y-.018]],.0185,0,.004)
   k.tube('steel',.0028,-.2495,-.24,y-.017,0,.0028,12);k.hole(.0016,-.2495,y-.017)
   k.box('steel',0,y+.0128,-.155,.0112,.0062,.208,.0012)
   for(let i=0;i<8;i++)k.box('bore',0,y+.0158,-.24+i*.0255,.0084,.0012,.014,.0004)
   for(const q of [-1,1])k.box('bore',q*.0057,y+.0105,-.155,.0006,.0008,.205,.0002)
   k.mark('.44 MAGNUM\nCANOPY ARMS CO.',-.0093,y-.016,-.15,.07,.012)
   k.side('steel',[[-.249,y+.0155],[-.243,y+.042],[-.231,y+.042],[-.223,y+.0155]],.0042);k.box('glowRed',0,y+.0385,-.2415,.0046,.006,.003,.001)
   // Frame with the window the cylinder sits in.
   k.side('steel',[[-.055,y+.034],[.05,y+.034],[.062,y+.02],[.07,y-.014],[.05,y-.036],[-.052,y-.04]],.02)
   k.side('steel',[[.034,y+.03],[.062,y+.026],[.086,y-.006],[.098,y-.042],[.064,y-.046],[.034,y-.036]],.0265)
   k.box('steel',0,y-.038,-.008,.026,.012,.092,.004)
   k.box('blue',0,y+.04,.047,.019,.0085,.02,.002);for(const s of [-1,1])k.box('blue',s*.0062,y+.0455,.053,.0055,.0055,.006,.001)
   const drum=k.part('drum',0,y-.003,-.008),shape=new T.Shape(),R=.0315
   for(let i=0;i<=120;i++){const a=i*TAU/120,f=max(0,cos(a*6))**3,r=R-.0052*f;shape[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))}
   const body=new T.ExtrudeGeometry(shape,{depth:.068,bevelEnabled:true,bevelThickness:.003,bevelSize:.002,bevelOffset:-.002,bevelSegments:2});body.translate(0,0,-.036)
   mesh(drum,body,materials().steel)
   // The six cartridges are drawn by ReloadWorks, so they can be fired, ejected and reloaded.
   const hammer=k.part('hammer',0,y-.012,.07);k.into(hammer).side('blue',[[-.006,0],[.004,.034],[.024,.044],[.027,.036],[.013,.026],[.012,0]],.008).position.z=0;k.into()
   k.guard('steel',-.004,.062,y-.044,.042);k.trigger(.03,y-.046)
   k.side('wood',[[.06,y-.018],[.09,y-.016],[.102,y-.034],[.104,y-.058],[.112,y-.086],[.131,y-.128],[.138,y-.15],[.124,y-.16],[.092,y-.157],[.084,y-.13],[.073,y-.1],[.068,y-.074],[.058,y-.05]],.031,0,.009)
   k.pin('brass',.006,.033,y-.085,.089)
   return k.g
  },
  // Trench 12: pump shotgun with a vented heat shield and shells on the receiver.
  5(){
   const k=bench(),y=.038
   k.tube('blue',.0132,-.66,.02,y,0,.0132,28);k.hole(.0098,-.66,y);k.ring('blue',.0128,.0012,y,-.6594);k.tube('blue',.0125,-.56,.0,y-.031,0,.0125,24)
   k.tube('worn',.0145,-.575,-.552,y-.031);k.box('blue',0,y-.016,-.545,.016,.036,.016,.004)
   // Heat shield.
   const shield=[];for(let i=0;i<=14;i++){const a=-.35+i*(PI+.7)/14;shield.push([.0195*cos(a),.0195*sin(a)])}
   k.run('blue',[...shield,...shield.slice().reverse().map(([x,q])=>[x*.87,q*.87])],-.47,-.11,y,.0008)
   for(let j=0;j<9;j++)for(const a of [.42,PI/2,PI-.42]){const o=k.box('black',.0197*cos(a),y+.0197*sin(a),-.445+j*.038,.0065,.0022,.023,.001);o.rotation.z=a-PI/2}
   k.post('blue',.0016,y+.0132,y+.017,-.645,0,8);mesh(k.g,new T.SphereGeometry(.0026,12,8),materials().brass,0,y+.0186,-.645)
   // Receiver: milled steel, a port on the right, the loading port and lifter
   // underneath, trigger-group pins and the action release on the left.
   k.side('blue',[[-.025,y+.02],[.15,y+.021],[.186,y+.008],[.2,y-.018],[.186,y-.052],[.02,y-.056],[-.025,y-.046]],.037,0,.003)
   k.box('blue',0,y+.0215,.06,.012,.0026,.15,.0008);for(let i=0;i<14;i++)k.box('bore',0,y+.0229,-.004+i*.0095,.0096,.0004,.0018,.0001)
   k.box('bore',.0186,y+.001,.052,.0012,.02,.066,.001);k.box('steel',.0189,y-.001,.056,.0008,.011,.05,.0006)
   k.box('bore',0,y-.0562,.03,.022,.0014,.086,.001);k.box('steel',0,y-.0552,.04,.014,.001,.06,.0006)
   for(const q of [-1,1]){k.box('bore',q*.0186,y-.03,.09,.0006,.0008,.2,.0002);for(const z of [.098,.16])k.screw(q*.0189,y-.042,z,q,.0028)}
   k.box('steel',-.019,y-.046,.07,.0024,.004,.014,.0008);k.pin('black',.0034,.038,y-.05,.106,0,12)
   k.mark('CANOPY ARMS CO.\nTRENCH 12  12 GA 2 3/4"',-.0186,y+.004,.143,.074,.012)
   // Side saddle: four shells in a moulded carrier on the left.
   k.box('black',-.0198,y-.012,.046,.0024,.052,.092,.0012);for(const z of [.008,.084])k.screw(-.021,y-.03,z,-1,.0022)
   for(let i=0;i<4;i++)k.shell(-.0304,y-.042,.015+i*.0206)
   k.box('black',-.0302,y-.021,.046,.0196,.011,.09,.0022)
   k.guard('blue',.085,.168,y-.054,.034);k.trigger(.126,y-.056)
   // The pump slides on its own.
   const pump=k.part('pump');k.into(pump)
   k.run('wood',[[-.021,-.021],[-.0245,0],[-.02,.02],[.02,.02],[.0245,0],[.021,-.021],[.01,-.027],[-.01,-.027]],-.3,-.125,y-.034,.004)
   for(let i=0;i<10;i++)k.box('dark',0,y-.0362,-.287+i*.0165,.0496,.0335,.0034,.0015);k.into()
   k.side('wood',[[.17,y+.006],[.205,y-.004],[.245,y-.016],[.43,y-.004],[.436,y-.11],[.41,y-.122],[.275,y-.066],[.243,y-.078],[.224,y-.1],[.196,y-.094],[.192,y-.06],[.17,y-.05]],.035,0,.01)
   k.side('rubber',[[.43,y-.002],[.446,y-.002],[.452,y-.112],[.436,y-.114]],.036,0,.004);for(let i=0;i<8;i++)k.box('bore',0,y-.008-i*.0128,.444+i*.0006,.0362,.0012,.009,.0003)
   {const o=k.ring('steel',.0062,.0012,y-.104,.39);o.rotation.y=PI/2}
   return k.g
  },
  // Sawed-off: two short barrels, outside hammers, a taped stub of a stock.
  6(){
   const k=bench(),y=.03,barrels=k.part('barrels',0,y-.018,.02);k.into(barrels)
   for(const s of [-1,1]){k.tube('blue',.0168,-.35,.0,.018,s*.0172,.0178);k.tube('bore',.0128,-.3508,-.33,.018,s*.0172);k.tube('worn',.0183,-.352,-.342,.018,s*.0172)}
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
   k.tube('blue',.0082,-.585,-.02,y,0,.0082,24);k.tube('worn',.0125,-.62,-.57,y,0,.0125,24);k.hole(.0052,-.62,y);for(const s of [-1,1])k.box('bore',s*.0118,y+.002,-.597,.003,.0065,.024,.001)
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
   // Big selector lever on the right, mag release paddle, roll marks on the left.
   {const o=k.box('blue',.0185,y+.004,.15,.0022,.0075,.085,.001);o.rotation.x=.06;k.box('blue',.019,y-.004,.192,.0024,.014,.012,.002)}
   k.box('blue',0,y-.04,.056,.012,.006,.016,.0015);k.mark('VIPER CAMP\n7.62x39  NO 0413',-.017,y-.004,.15,.07,.012)
   // Banana magazine: swept arc with ribs.
   {const mg=k.part('mag');k.into(mg);
   const arc=[],back=[];for(let i=0;i<=9;i++){const u=i/9,c=.25,a=u*.62;arc.push([-.018-c*(1-cos(a))-.0*u,y-.034-c*sin(a)*1.02]);back.push([.046-c*(1-cos(a))*1.12,y-.034-(c-.028)*sin(a)*1.02])}
   k.side('worn',[...arc,...back.reverse()],.0245,0,.005)
   for(let i=1;i<6;i++){const u=i/6,a=u*.62,o=k.box('blue',0,y-.034-.238*sin(a),.013-.25*(1-cos(a)),.0268,.004,.052,.001);o.rotation.x=-a*.9}
   k.side('scale',[[-.048,y-.135],[.02,y-.122],[.012,y-.15],[-.06,y-.163]],.0265)
   k.into();k.g.userData.magKind='curve'}
   k.guard('blue',.072,.162,y-.037,.036);k.trigger(.118,y-.038)
   k.side('wood',grip(.152,y-.034,.088,.034,.034),.03,0,.008)
   k.side('wood',[[.215,y+.012],[.43,y-.006],[.436,y-.122],[.41,y-.126],[.215,y-.036]],.032,0,.009);k.side('worn',[[.43,y-.004],[.442,y-.004],[.448,y-.122],[.436,y-.124]],.033,0,.003);{const o=k.ring('steel',.0062,.0012,y-.108,.39);o.rotation.y=PI/2}
   // A strip of red cloth tied to the barrel.
   k.tube('red',.0108,-.47,-.449,y);const tail=k.side('red',[[-.47,y-.008],[-.449,y-.008],[-.44,y-.07],[-.452,y-.064],[-.466,y-.078]],.003,.008)
   return k.g
  },
  // Ridge Hammer: belt-fed machine gun with a finned barrel and an ammo box.
  8(){
   const k=bench(),y=.042
   k.tube('blue',.0115,-.68,-.05,y);for(let i=0;i<19;i++)k.tube('worn',.0185,-.515+i*.0175,-.506+i*.0175,y)
   k.tube('worn',.0165,-.715,-.655,y,0,.0205);k.hole(.0068,-.715,y);for(let i=0;i<4;i++)k.box('black',0,y,-.703+i*.014,.044*.95,.005,.005,.001)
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
   {const mg=k.part('mag');k.into(mg);k.box('worn',-.03,y-.122,-.004,.094,.094,.116,.006);k.box('red',-.03,y-.094,-.0625,.07,.02,.003,.001);k.box('black',-.03,y-.072,-.004,.098,.009,.12,.003);k.into();k.g.userData.magKind='beltbox'}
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
   k.tube('black',.0158,-.755,-.615,y,0,.0158,24);k.hole(.0062,-.755,y);for(let i=0;i<5;i++)k.tube('blue',.0164,-.74+i*.024,-.733+i*.024,y)
   k.run('black',[[-.0215,.014],[-.0235,-.014],[-.013,-.028],[.013,-.028],[.0235,-.014],[.0215,.014],[.013,.022],[-.013,.022]],-.375,-.07,y,.003)
   for(let i=0;i<7;i++)for(const s of [-1,1])k.box('blue',s*.0228,y-.002,-.35+i*.039,.003,.011,.024,.001)
   for(let i=0;i<5;i++){const o=k.box('tape',0,y-.002,-.262+i*.0135,.0535,.0565,.0125,.005);o.rotation.x=.16}
   k.side('blue',[[-.075,y+.022],[.2,y+.022],[.215,y+.008],[.21,y-.03],[-.075,y-.034]],.036,0,.004)
   k.box('steel',.0182,y+.004,.07,.003,.016,.07,.001);for(let i=0;i<19;i++)k.box('black',0,y+.026,-.065+i*.0142,.017,.006,.0078,.001)
   // Scope.
   k.tube('black',.0158,-.09,.13,y+.066);k.tube('black',.0248,-.18,-.105,y+.066,0,.0252);k.tube('black',.0252,-.108,-.085,y+.066,0,.0158);k.tube('black',.0215,.125,.195,y+.066)
   k.tube('glass',.0222,-.1812,-.178,y+.066);k.tube('glass',.0185,.1945,.1965,y+.066)
   k.post('worn',.0105,y+.08,y+.094,.012);k.pin('worn',.0105,.03,y+.066,.012,.016);for(const z of [-.045,.075]){k.ring('blue',.0168,.0038,y+.066,z);k.box('blue',0,y+.04,z,.016,.03,.016,.002)}
   {const mg=k.part('mag');k.into(mg);k.side('worn',[[-.03,y-.03],[.045,y-.03],[.038,y-.106],[-.037,y-.1]],.024,0,.004)
   for(const s of [-1,1])k.side('black',[[-.02,y-.045],[.03,y-.045],[.024,y-.09],[-.026,y-.086]],.002,s*.0125,.0005)
   k.into();k.g.userData.magKind='box'}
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
   {const mg=k.part('mag');k.into(mg);k.side('steel',[[.066,y-.036],[.094,y-.036],[.113,y-.142],[.083,y-.146]],.017,0,.0015);k.box('gold',0,y-.148,.102,.03,.008,.052,.003);k.into();k.g.userData.magKind='grip'}
   k.side('black',[[.092,y-.002],[.108,y+.018],[.117,y+.016],[.108,y-.006]],.008)
   return k.g
  }  ,
  // Tempest: legendary rifle. Carbon handguard, a long rail, orange glow strips.
  11(){
   const k=bench(),y=.038
   k.tube('blue',.0085,-.64,-.08,y);k.tube('black',.0135,-.7,-.632,y);for(let i=0;i<3;i++)for(const s of [-1,1])k.box('glowOrange',s*.0128,y,-.688+i*.017,.002,.005,.009,.0005)
   k.ring('steel',.014,.0022,y,-.632)
   const hand=[];for(let i=0;i<8;i++){const a=i*TAU/8+PI/8;hand.push([.025*cos(a),.025*sin(a)])}
   k.run('carbon',hand,-.43,-.07,y,.003)
   for(const s of [-1,1]){k.box('glowOrange',s*.0236,y+.002,-.25,.0015,.004,.3,.0006);for(let i=0;i<5;i++)k.box('black',s*.0235,y-.012,-.39+i*.07,.003,.01,.04,.001)}
   for(let i=0;i<34;i++)k.box('black',0,y+.03,-.42+i*.018,.016,.006,.009,.001)
   k.side('blue',[[-.08,y+.026],[.22,y+.026],[.226,y-.034],[-.08,y-.04]],.036,0,.005)
   k.box('steel',0,y+.003,.08,.03,.012,.11,.002);k.box('glowOrange',0,y+.027,.13,.004,.0015,.13,.0005)
   // Front post and rear aperture.
   k.side('black',[[-.6,y+.03],[-.594,y+.064],[-.586,y+.064],[-.578,y+.03]],.005);k.box('glowOrange',0,y+.0645,-.59,.003,.003,.004,.0005)
   k.side('black',[[.15,y+.034],[.156,y+.062],[.184,y+.062],[.19,y+.034]],.022);k.box('carbon',0,y+.06,.17,.008,.012,.008,.001)
   const bolt=k.part('bolt');k.into(bolt).box('steel',.0205,y+.01,.06,.006,.01,.05,.002);k.pin('steel',.004,.024,y+.01,.04,.032);k.into()
   {const mg=k.part('mag');k.into(mg);k.side('carbon',[[.0,y-.036],[.07,y-.036],[.058,y-.158],[-.014,y-.15]],.028,0,.005);k.box('glowOrange',.0142,y-.1,.03,.0012,.06,.012,.0004);k.into();k.g.userData.magKind='box'}
   k.guard('blue',.08,.165,y-.04,.034);k.trigger(.12,y-.042)
   k.side('black',grip(.154,y-.036,.09,.034,.03),.03,0,.008)
   k.side('carbon',[[.22,y+.018],[.44,y+.004],[.444,y-.11],[.41,y-.114],[.3,y-.05],[.22,y-.04]],.03,0,.008)
   k.side('black',[[.44,y+.006],[.452,y+.006],[.456,y-.112],[.444,y-.114]],.032,0,.003);k.box('glowOrange',0,y-.02,.34,.031,.003,.08,.001)
   return k.g
  },
  // Dragonbreath: legendary drum shotgun. Red enamel, a brass-banded drum, a
  // muzzle shaped like an open mouth, vents that glow after each shot.
  12(){
   const k=bench(),y=.036
   k.tube('blue',.0145,-.5,-.02,y);k.tube('enamel',.021,-.585,-.5,y,0,.0175);k.tube('black',.012,-.5855,-.57,y)
   for(const s of [-1,1]){const t=k.box('brass',s*.017,y+.004,-.556,.006,.022,.03,.002);t.rotation.y=s*.25}
   k.ring('brass',.0205,.0026,y,-.5)
   for(let i=0;i<7;i++){k.box('enamel',0,y+.017,-.46+i*.05,.02,.006,.032,.002);k.box('glowOrange',0,y+.0205,-.46+i*.05,.012,.0015,.02,.0005)}
   k.side('enamel',[[-.09,y+.026],[.19,y+.026],[.205,y+.008],[.205,y-.046],[-.09,y-.05]],.04,0,.006)
   for(const s of [-1,1])k.box('brass',s*.0205,y-.004,.05,.002,.034,.16,.001)
   k.post('brass',.003,y+.026,y+.035,-.495)
   // Drum magazine under the receiver.
   {const mg=k.part('mag');k.into(mg);k.pin('black',.072,.052,y-.112,.025);for(const s of [-1,1]){k.pin('brass',.074,.004,y-.112,.025,s*.024);k.pin('steel',.018,.006,y-.112,.025,s*.029)}
   k.box('black',0,y-.05,.025,.03,.03,.05,.004);k.into();Object.assign(k.g.userData,{magKind:'drum',drumAt:[y-.112,.025,.072,.052]})}
   k.run('black',[[-.022,-.02],[-.026,0],[-.021,.019],[.021,.019],[.026,0],[.022,-.02],[.01,-.026],[-.01,-.026]],-.32,-.12,y-.022,.004)
   for(let i=0;i<8;i++)k.box('enamel',0,y-.024,-.3+i*.024,.053,.03,.006,.002)
   const bolt=k.part('bolt');k.into(bolt).box('steel',.0215,y+.006,.08,.006,.012,.05,.002);k.pin('brass',.005,.02,y+.006,.06,.03);k.into()
   k.guard('enamel',.1,.18,y-.052,.034);k.trigger(.14,y-.054)
   k.side('black',grip(.17,y-.048,.088,.035,.03),.031,0,.008)
   k.side('enamel',[[.2,y+.014],[.4,y-.002],[.406,y-.108],[.38,y-.114],[.28,y-.06],[.2,y-.048]],.034,0,.009)
   k.side('black',[[.4,y],[.414,y],[.418,y-.11],[.406,y-.112]],.036,0,.003)
   return k.g
  },
  // Eclipse: legendary heavy rifle. Long fluted barrel, a big muzzle brake, a
  // folded bipod and a wide scope with an orange ring.
  13(){
   const k=bench(),y=.04
   k.tube('steel',.0112,-.86,-.1,y);for(let i=0;i<6;i++){const a=i*TAU/6;k.tube('black',.0024,-.8,-.5,y+.0104*sin(a),.0104*cos(a),.0024,6)}
   k.box('black',0,y,-.9,.042,.03,.07,.004);for(const s of [-1,1])for(let i=0;i<3;i++)k.box('steel',s*.0212,y,-.92+i*.02,.002,.018,.008,.0005)
   k.run('black',[[-.022,.016],[-.025,-.012],[-.014,-.028],[.014,-.028],[.025,-.012],[.022,.016],[.012,.022],[-.012,.022]],-.48,-.08,y,.003)
   for(let i=0;i<6;i++)for(const s of [-1,1])k.box('steel',s*.0238,y-.004,-.44+i*.06,.003,.012,.028,.001)
   for(const s of [-1,1]){k.wire('worn',[[s*.012,y-.03,-.46],[s*.016,y-.036,-.34],[s*.014,y-.034,-.2]],.004,12);k.box('black',s*.014,y-.036,-.19,.01,.01,.02,.003)}
   k.side('black',[[-.08,y+.028],[.22,y+.028],[.232,y+.006],[.226,y-.04],[-.08,y-.044]],.042,0,.006)
   {const mg=k.part('mag');k.into(mg);k.box('steel',0,y-.07,.05,.032,.06,.07,.004);k.into();k.g.userData.magKind='box'}
   // Scope.
   const sy=y+.074
   k.tube('black',.017,-.12,.14,sy);k.tube('black',.03,-.24,-.13,sy,0,.031);k.tube('black',.031,-.135,-.11,sy,0,.017);k.tube('black',.023,.135,.21,sy)
   k.tube('glass',.027,-.2412,-.238,sy);k.tube('glass',.019,.2095,.2115,sy);k.ring('glowOrange',.0285,.0022,sy,-.232)
   k.post('worn',.011,sy+.014,sy+.028,.01);k.pin('worn',.011,.034,sy,.01,.018)
   for(const z of [-.06,.08]){k.ring('steel',.0182,.004,sy,z);k.box('steel',0,y+.046,z,.018,.034,.018,.002)}
   const bolt=k.part('bolt');k.into(bolt).pin('steel',.0045,.04,y+.004,.11,.03);mesh(bolt,new T.SphereGeometry(.009,12,10),materials().steel,.052,y+.004,.11);k.into()
   k.guard('black',.08,.17,y-.044,.034);k.trigger(.124,y-.046)
   k.side('black',grip(.158,y-.04,.09,.034,.03),.03,0,.008)
   k.side('black',[[.226,y+.014],[.42,y+.004],[.426,y-.118],[.4,y-.122],[.31,y-.07],[.226,y-.042]],.034,0,.008)
   k.side('carbon',[[.27,y+.012],[.4,y+.008],[.4,y+.028],[.27,y+.03]],.03,0,.006)
   k.side('worn',[[.42,y+.008],[.436,y+.008],[.44,y-.124],[.426,y-.126]],.036,0,.004);k.box('glowOrange',0,y-.06,.43,.037,.004,.01,.001)
   return k.g
  },
  // Wraith: mythic rifle. Black glass-smooth body, rings of red-pink light
  // floating around the barrel, a small reflex sight.
  14(){
   const k=bench(),y=.038
   k.tube('obsidian',.0088,-.62,-.1,y);k.tube('obsidian',.0125,-.66,-.6,y,0,.0105)
   for(let i=0;i<6;i++){k.ring('glowMythic',.0175,.0018,y,-.56+i*.065);k.ring('obsidian',.0205,.0026,y,-.53+i*.065)}
   for(const a of [0,TAU/3,2*TAU/3])k.tube('obsidian',.0028,-.58,-.18,y+.021*sin(a+PI/2),.021*cos(a+PI/2),.0028,6)
   k.run('obsidian',[[-.02,.024],[-.026,.004],[-.022,-.032],[.022,-.032],[.026,.004],[.02,.024]],-.2,.22,y,.003)
   for(const s of [-1,1]){k.box('glowMythic',s*.0262,y+.004,.03,.0012,.003,.36,.0005);k.box('glowMythic',s*.0228,y-.026,.05,.0012,.0025,.24,.0005)}
   // Reflex sight: a frame, the glass, a dot.
   k.box('obsidian',0,y+.03,.0,.024,.006,.07,.002);for(const s of [-1,1])k.box('obsidian',s*.012,y+.05,-.01,.004,.036,.03,.001);k.box('obsidian',0,y+.068,-.01,.028,.004,.03,.001)
   k.box('glass',0,y+.05,-.015,.02,.03,.002,.0005);k.box('glowMythic',0,y+.062,-.014,.0028,.0028,.001,.0004)
   const bolt=k.part('bolt');k.into(bolt).box('obsidian',.0255,y+.012,.09,.005,.009,.05,.002);k.pin('glowMythic',.0035,.012,y+.012,.07,.031);k.into()
   const arc=[],back=[];for(let i=0;i<=6;i++){const u=i/6,c=.2,a=u*.4;arc.push([-.012-c*(1-cos(a)),y-.032-c*sin(a)]);back.push([.048-c*(1-cos(a))*1.1,y-.032-(c-.02)*sin(a)])}
   {const mg=k.part('mag');k.into(mg);k.side('obsidian',[...arc,...back.reverse()],.025,0,.004);k.box('glowMythic',.0128,y-.08,-.005,.0012,.04,.012,.0004);k.into();k.g.userData.magKind='curve'}
   k.guard('obsidian',.085,.165,y-.036,.034);k.trigger(.122,y-.038)
   k.side('obsidian',grip(.155,y-.034,.088,.034,.032),.03,0,.008)
   k.side('obsidian',[[.22,y+.016],[.42,y+.004],[.43,y-.02],[.36,y-.03],[.43,y-.1],[.426,y-.118],[.4,y-.12],[.28,y-.06],[.22,y-.036]],.026,0,.006)
   k.box('glowMythic',0,y-.07,.4,.027,.003,.04,.001)
   return k.g
  },
  // Leviathan: mythic marksman rifle. White ceramic shell, black steel, a
  // shrouded muzzle and a scope ringed in red-pink light.
  15(){
   const k=bench(),y=.036
   k.tube('obsidian',.0098,-.78,-.1,y);k.tube('ceramic',.019,-.81,-.69,y,0,.016);k.tube('black',.012,-.8105,-.78,y)
   for(let i=0;i<3;i++)k.ring('glowMythic',.0195,.0017,y,-.79+i*.04)
   const hand=[[-.022,.02],[-.027,-.004],[-.02,-.03],[.02,-.03],[.027,-.004],[.022,.02],[.01,.026],[-.01,.026]]
   k.run('ceramic',hand,-.5,-.08,y,.004)
   for(const s of [-1,1]){k.box('glowMythic',s*.0272,y-.004,-.29,.0012,.003,.38,.0005);for(let i=0;i<4;i++)k.box('obsidian',s*.0262,y-.016,-.45+i*.1,.003,.01,.05,.001)}
   k.side('ceramic',[[-.08,y+.026],[.22,y+.026],[.232,y+.004],[.226,y-.038],[-.08,y-.042]],.04,0,.006)
   k.box('obsidian',0,y+.002,.06,.042,.012,.12,.002)
   const sy=y+.07
   k.tube('ceramic',.016,-.11,.14,sy);k.tube('ceramic',.026,-.21,-.12,sy,0,.027);k.tube('ceramic',.027,-.125,-.1,sy,0,.016);k.tube('obsidian',.021,.135,.2,sy)
   k.tube('glass',.023,-.2112,-.208,sy);k.tube('glass',.017,.1995,.2015,sy);k.ring('glowMythic',.025,.0022,sy,-.2);k.ring('glowMythic',.0165,.0016,sy,.0)
   k.post('obsidian',.01,sy+.012,sy+.026,.02);for(const z of [-.06,.08]){k.ring('obsidian',.0172,.004,sy,z);k.box('obsidian',0,y+.044,z,.016,.03,.016,.002)}
   const bolt=k.part('bolt');k.into(bolt).box('obsidian',.0218,y+.006,.08,.005,.01,.06,.002);k.into()
   {const mg=k.part('mag');k.into(mg);k.side('obsidian',[[.0,y-.04],[.06,y-.04],[.058,y-.12],[-.004,y-.118]],.026,0,.004);k.box('glowMythic',.0132,y-.08,.03,.0012,.05,.008,.0004);k.into();k.g.userData.magKind='box'}
   k.guard('ceramic',.08,.165,y-.04,.034);k.trigger(.12,y-.042)
   k.side('obsidian',grip(.155,y-.036,.088,.034,.03),.03,0,.008)
   k.side('ceramic',[[.226,y+.016],[.43,y+.002],[.436,y-.12],[.41,y-.124],[.36,y-.09],[.36,y-.05],[.3,y-.05],[.27,y-.07],[.226,y-.04]],.032,0,.008)
   k.side('obsidian',[[.43,y+.004],[.444,y+.004],[.448,y-.122],[.436,y-.124]],.034,0,.003)
   return k.g
  }
 }

 // The rest of the long guns share one bench and differ by their parts list:
 // metal, furniture, accent, barrel length, fore-end, magazine, stock, sights.
 function longGun(s){
  const k=bench(),y=s.y??.036,ml=s.magLen??.2,W=s.wide||1,w=.036*W,b=.0088*(s.bore||1),tip=-s.len,h0=s.hand,shotgun=(s.bore||1)>=1.4,modern=!['wood','dark','brass','tape'].includes(s.f)
  const metal=s.glow?s.m:'blue'
  k.tube(metal,b,tip,-.05,y,0,b,28);k.hole(b*(shotgun?.78:.5),tip,y)
  // A plain barrel ends in a flash hider (rifles) or a turned crown (shotguns).
  if(!s.tip&&!shotgun&&!s.lever){
   k.tube('black',b*1.32,tip-.05,tip+.004,y,0,b*1.32,24);k.hole(b*.6,tip-.05,y);k.ring('black',b*1.32,.0012,y,tip+.004)
   for(let i=0;i<5;i++){const a=i*TAU/5+PI/2+(i>2?.5:0);if(a>PI*1.3&&a<PI*1.7)continue;const o=k.box('bore',b*1.3*cos(a),y+b*1.3*sin(a),tip-.03,.0026,.0026,.03,.0008);o.rotation.z=a}
  }
  else if(!s.tip)k.ring(metal,b*.98,.0011,y,tip+.0008)
  if(s.tip==='brake'){k.tube('black',b*1.55,tip-.05,tip+.004,y,0,b*1.55,24);k.hole(b*.6,tip-.05,y);for(let i=0;i<3;i++)for(const q of [-1,1]){k.box(s.glow?s.a:'bore',q*b*1.52,y,tip-.04+i*.014,.0022,.0075,.0072,.0005)}k.box('black',0,y+b*1.5,tip-.025,.006,.0016,.03,.0005)}
  if(s.tip==='fat'){k.tube(s.glow?s.f:'black',b*1.9,tip-.02,tip+.1,y);k.hole(b*.7,tip-.02,y);for(let i=0;i<4;i++)k.ring(s.glow?s.a:'worn',b*1.9,.0016,y,tip+i*.025)}
  if(s.tip==='coil'){for(let i=0;i<7;i++)k.ring(i%2?s.f:s.a,.017+.001*i,.0022,y,tip+.004+i*.026);for(const q of [-1,1])k.side(s.m,[[tip-.05,y+.003],[tip+.12,y+.02],[tip+.12,y-.016],[tip-.02,y-.008]],.006,q*.021)}
  if(s.tip==='spear'){k.tube('steel',.004,tip-.09,tip+.06,y);k.tube('steel',.0125,tip-.17,tip-.09,y,0,.0006);for(const q of [-1,1]){const o=k.box('steel',q*.009,y,tip-.088,.0035,.004,.03,.001);o.rotation.y=-q*.5}k.ring('tape',.014,.004,y-.032,tip+.2);k.pin('worn',.018,.026,y-.032,tip+.2)}
  if(s.tip==='crown'){k.ring(s.f,b*2.3,.0026,y,tip+.02);for(let i=0;i<7;i++){const a=i*TAU/7+PI/2,o=k.box(i%2?s.a:s.f,b*2.3*cos(a),y+b*2.3*sin(a),tip-.004,.004,.004,.05,.001);o.rotation.z=a}}
  if(s.tip==='triple'){for(let i=0;i<3;i++){const a=i*TAU/3+PI/2,x=.017*cos(a),q=y+.017*sin(a);k.tube(s.m,b*.85,tip-.03,tip+.14,q,x);k.ring(s.a,b*.9,.0018,q,tip-.03,x)}}
  if(s.tip==='star'){k.ring(s.a,.024,.003,y,tip+.03);for(let i=0;i<5;i++){const a=i*TAU/5+PI/2,o=k.box(i%2?s.f:s.a,.034*cos(a),y+.034*sin(a),tip+.03,.007,.024,.012,.002);o.rotation.z=a-PI/2}}
  if(s.tip==='thorn'){for(let i=0;i<9;i++){const a=i*2.4,o=k.box(s.a,b*1.6*cos(a),y+b*1.6*sin(a),tip+.03+i*.03,.003,.003,.016,.0005);o.rotation.x=.6;o.rotation.z=a}}
  if(s.tip==='lantern'){k.tube(s.a,.011,tip+.015,tip+.075,y);for(let i=0;i<4;i++){const a=i*TAU/4+PI/4;k.box(s.f,.017*cos(a),y+.017*sin(a),tip+.045,.003,.003,.075,.001)}k.ring(s.f,.018,.0025,y,tip+.01);k.ring(s.f,.018,.0025,y,tip+.08)}
  if(s.tip==='maw'){k.tube(s.m,.036,tip-.03,tip+.07,y,0,.025);k.ring(s.a,.033,.0032,y,tip-.03);k.ring(s.a,.027,.0022,y,tip+.045);for(let i=0;i<3;i++){const a=i*TAU/3+PI/2;k.box('ceramic',.036*cos(a),y+.036*sin(a),tip,.008,.008,.1,.003)}}
  // Fore-end. Wood is carved round with a steel band; modern handguards are
  // octagonal with slots cut through and a short rail on top.
  const soft=s.f==='wood'||s.f==='dark'
  const ring=soft?[[-.0225,.014],[-.0255,-.008],[-.018,-.028],[.018,-.028],[.0255,-.008],[.0225,.014]]:[[-.02,.022],[-.025,.006],[-.024,-.018],[-.014,-.028],[.014,-.028],[.024,-.018],[.025,.006],[.02,.022]]
  k.run(s.f,ring.map(([x,q])=>[x*W,q*W]),h0,-.07,y,.004)
  const n=Math.round((-.09-h0)/.045)
  if(!soft){
   for(let i=0;i<n;i++)for(const q of [-1,1]){const z=h0+.03+i*.045;k.box(s.glow&&i%2?s.a:'bore',q*.0249*W,y-.006,z,.0016,.0072,.024,.0012)}
   for(let i=0;i<n-1;i++)k.box('bore',0,y-.0281*W,h0+.05+i*.045,.007,.0016,.022,.001)
   if(s.f!=='tape')k.rail(h0+.012,-.08,y+.022*W+.0062,0,.019,s.glow?s.m:'blue')
   k.ring(metal,.0255*W,.0016,y-.003,-.071)
  }
  else{k.ring(s.a==='brass'?'brass':'blue',.0235,.0024,y-.006,h0+.004);k.ring('blue',.024,.0018,y-.006,-.074)}
  if(s.mag==='tube'){k.tube(metal,b*1.05,tip+.07,-.05,y-.03,0,b*1.05,20);k.tube(metal,b*1.15,tip+.064,tip+.078,y-.03,0,b*1.15,20);k.hole(b*.4,tip+.064,y-.03)}
  // Gas block or barrel band where the barrel leaves the fore-end.
  if(!shotgun&&!s.lever){k.box(metal,0,y-.002,h0-.016,.019,.022,.024,.002);for(const q of [-1,1])k.screw(q*.0096,y-.006,h0-.016,q,.0018)}
  // Receiver: upper and lower halves with a parting line, port, pins, controls.
  k.side(s.m,[[-.08,y+.024],[.21,y+.024],[.224,y+.006],[.22,y-.036],[-.08,y-.04]],w,0,.003)
  for(const q of [-1,1]){k.box('bore',q*(w/2+.0001),y-.006,.07,.0008,.0009,.295,.0002);for(const z of [-.05,.12,.195])k.screw(q*(w/2+.0005),y-.024,z,q,.0032)}
  // Ejection port on the right, with the bolt face showing, and a hinged cover rod.
  k.box('bore',w/2+.0002,y+.0065,.058,.0012,.016,.068,.0008);k.box('steel',w/2+.0004,y+.0055,.064,.0012,.0085,.05,.0006)
  if(!s.knob&&!s.lever)k.tube('steel',.0011,.022,.094,y-.0035,w/2+.001,.0011,8)
  // Left side, the side you see: selector and its detents, bolt catch, mag release.
  {const x=-w/2-.001;k.pin(metal,.0055,.003,y-.01,.142,x-.0005,16);const sel=k.box(metal,x-.0022,y-.01,.136,.0018,.0042,.014,.0009);sel.rotation.x=-.35
   for(const a of [-.35,.25])k.box('bore',x+.0002,y-.01+.011*sin(a+1.6),.142-.011*cos(a+1.6),.0008,.0016,.0016,.0003)
   k.box(metal,x-.001,y-.02,.052,.002,.012,.016,.0009);k.box('steel',w/2+.0012,y-.032,.06,.0024,.009,.009,.001)}
  if(!s.glow){const cal=s.cal||(shotgun?'12 GA':s.top==='scope'?'.308 WIN':(s.bore||1)>1.1?'7.62x39':'5.56 MM');k.mark('CANOPY ARMS CO.\n'+s.name.toUpperCase()+'  '+cal,-w/2,y+.0085,s.shells?.162:.1,s.shells?.07:.08,.012)}
  if(s.glow)for(const q of [-1,1]){k.box(s.a,q*(w/2+.0008),y-.014,.05,.0014,.0035,.22,.0005);k.box(s.a,q*.0262*W,y+.008,(h0-.07)/2,.0012,.003,-h0-.1,.0005)}
  else k.box(s.a,-w/2-.0004,y+.016,.0,.001,.0026,.07,.0006)
  const bolt=k.part('bolt')
  if(s.knob){k.into(bolt).pin('steel',.004,.034,y+.004,.1,w/2+.012);mesh(bolt,new T.SphereGeometry(.0085,16,12),materials().steel,w/2+.03,y+.004,.1)}
  else{k.into(bolt).box(s.glow?s.m:'steel',w/2+.002,y+.006,.06,.005,.01,.05,.002);k.pin('steel',.0038,.02,y+.006,.045,w/2+.01);k.ring('steel',.0038,.0012,y+.006,.045,w/2+.02)}
  k.into()
  // Magazine: a flared well, the body with its pressed ribs, and a base plate.
  const mw=.025*W,mag=s.glow?s.m:'worn',well=['stick','box','short','curve'].includes(s.mag)
  if(well){const z=s.mag==='stick'?.021:s.mag==='curve'?.016:.029,l=s.mag==='stick'?.054:.08;k.box(metal,0,y-.042,z,mw+.0065,.016,l,.002);k.box('bore',0,y-.0505,z,mw+.002,.0012,l-.006,.0005)}
  if(s.mag==='stick'){k.side(mag,[[.002,y-.036],[.044,y-.036],[.04,y-ml],[-.002,y-ml]],mw*.85,0,.002);k.box('black',0,y-ml,.019,mw,.008,.05,.002);for(const q of [-1,1])k.box(mag,q*mw*.43,y-.036-(ml-.036)*.5,.021,.0012,(ml-.036)*.72,.026,.0006)}
  if(s.mag==='box'||s.mag==='short'){const d=s.mag==='box'?.135:.075;k.side(mag,[[-.004,y-.036],[.066,y-.036],[.062,y-d],[-.01,y-d+.006]],mw,0,.0025);for(let i=0;i<3;i++)for(const q of [-1,1])k.box(s.glow?s.a:mag,q*mw/2,y-.058-i*(d-.05)/3,.029,.0014,.0045,.048,.0006);k.box('black',.0,y-d+.0005,.026,mw+.003,.006,.078,.0018)}
  if(s.mag==='curve'||s.mag==='bull'){
   const z0=s.mag==='bull'?.255:0,arc=[],back=[];for(let i=0;i<=12;i++){const u=i/12,c=.24,a=u*.5;arc.push([z0-.012-c*(1-cos(a)),y-.034-c*sin(a)]);back.push([z0+.046-c*(1-cos(a))*1.1,y-.034-(c-.024)*sin(a)])}
   k.side(mag,[...arc,...back.reverse()],mw,0,.0025)
   for(let i=1;i<5;i++)for(const q of [-1,1]){const a=i/5*.5,o=k.box(s.glow?s.a:mag,q*mw/2,y-.034-.22*sin(a)-.006,z0+.017-.24*(1-cos(a))*1.05,.0014,.004,.04,.0006);o.rotation.x=-a}
   const a=.5,o=k.box('black',0,y-.034-.23*sin(a),z0+.014-.24*(1-cos(a))*1.05,mw+.003,.007,.064,.0018);o.rotation.x=-a
  }
  if(s.mag==='drum'){k.box('black',0,y-.05,.026,.028,.03,.05,.004);k.pin('worn',.06,.05,y-.104,.026,0,40);for(const q of [-1,1]){k.pin('black',.052,.004,y-.104,.026,q*.026,40);k.pin(s.a,.014,.005,y-.104,.026,q*.029,24);for(let i=0;i<6;i++){const a=i*TAU/6;k.pin('steel',.004,.003,y-.104+.038*sin(a),.026+.038*cos(a),q*.0285,8)}}}
  if(s.mag==='core'){for(const q of [-1,1])k.side(s.m,[[-.03,y-.03],[.07,y-.03],[.055,y-.11],[-.015,y-.11]],.007,q*.028,.002);mesh(k.g,new T.SphereGeometry(.028,20,14),materials()[s.a],0,y-.072,.02);k.ring('ceramic',.034,.003,y-.072,.02)}
  // Side saddle: a plate on the left of the receiver holding four shells.
  if(s.shells){const x=-w/2-.0026;k.box('black',x+.0012,y-.008,.047,.0024,.05,.092,.0012);for(const z of [.008,.086])k.screw(x-.0002,y-.026,z,-1,.0022);for(let i=0;i<4;i++)k.shell(x-.0094,y-.035,.016+i*.0205,1,s.glow?'hullGreen':'hull');k.box('black',x-.0095,y-.016,.047,.019,.012,.088,.002)}
  if(s.bipod)for(const q of [-1,1]){k.wire('worn',[[q*.012,y-.03,h0-.02],[q*.02,y-.036,h0+.09],[q*.018,y-.034,h0+.2]],.0042,12);k.box('rubber',q*.018,y-.036,h0+.205,.01,.01,.02,.003)}
  if(s.lever)k.wire('brass',[[0,y-.036,.05],[0,y-.07,.07],[0,y-.078,.12],[0,y-.1,.17],[0,y-.1,.215],[0,y-.07,.215],[0,y-.044,.18]],.0042,34)
  k.guard(s.glow?s.m:'blue',.08,.165,y-.038,.034);k.trigger(.12,y-.04)
  // Stock and grip. A moulded grip gets stippled panels; a wood stock a
  // checkered wrist; every stock a ribbed rubber pad and a sling swivel.
  if(s.stock==='wood'){k.side(s.f,[[.2,y+.012],[.25,y-.002],[.3,y-.006],[.44,y-.002],[.446,y-.112],[.42,y-.118],[.3,y-.066],[.245,y-.085],[.222,y-.112],[.19,y-.106],[.184,y-.04]],.034,0,.009)
  }
  else{k.side(s.glow?s.m:'black',grip(.155,y-.034,.09,.034,.03),.03,0,.008);for(const q of [-1,1])k.side('rubber',grip(.163,y-.05,.064,.022,.026),.0014,q*.0152,.0005)}
  if(s.stock==='solid')k.side(s.f,[[.215,y+.016],[.43,y+.004],[.436,y-.108],[.4,y-.112],[.3,y-.052],[.215,y-.038]],.032,0,.008)
  if(s.stock==='bull')k.side(s.f,[[.2,y+.022],[.42,y+.018],[.43,y-.09],[.32,y-.086],[.3,y-.036],[.2,y-.036]],.037,0,.007)
  if(s.stock==='skeleton'){k.side(s.f,[[.215,y+.016],[.43,y+.008],[.43,y-.012],[.215,y-.012]],.024,0,.004);k.side(s.f,[[.22,y-.02],[.3,y-.046],[.43,y-.096],[.43,y-.114],[.29,y-.064],[.22,y-.04]],.02,0,.004);if(s.glow)k.box(s.a,0,y-.002,.33,.0255,.003,.12,.001)}
  if(s.stock==='wire')for(const q of [-1,1])k.wire('steel',[[q*.013,y,.2],[q*.013,y,.3],[q*.013,y-.002,.4],[q*.012,y-.05,.415],[q*.01,y-.092,.412]],.0036,26)
  const buttZ=s.stock==='wire'?.415:.436;k.side('rubber',[[buttZ,y+.006],[buttZ+.012,y+.006],[buttZ+.016,y-.114],[buttZ+.004,y-.116]],.033,0,.003)
  for(let i=0;i<9;i++)k.box('bore',0,y-.002-i*.0125,buttZ+.008+i*.0005,.0332,.0012,.009,.0003)
  if(s.stock!=='wire'){const o=k.ring('steel',.0062,.0012,y-.1,.392);o.rotation.y=PI/2;k.box('steel',0,y-.093,.392,.004,.004,.012,.001)}
  // Sights. Iron sights: a hooded front post and a rear aperture with ears.
  if(s.top!=='scope'&&!s.lever)k.rail(-.078,.205,y+.0302,0,.021,metal)
  if(s.top==='scope'&&!s.lever)k.rail(-.07,.19,y+.0302,0,.021,metal)
  if(s.top==='irons'){
   const z=tip+.064;k.tube(metal,b*1.55,z-.012,z+.012,y,0,b*1.55,20)
   k.side(metal,[[z-.012,y+b],[z-.008,y+.05],[z+.008,y+.05],[z+.012,y+b]],.006)
   for(const q of [-1,1])k.side(metal,[[z-.007,y+.044],[z-.006,y+.066],[z+.006,y+.066],[z+.007,y+.044]],.0022,q*.0068)
   k.post(metal,.0012,y+.05,y+.0645,z,0,8);k.box(s.glow?s.a:'brass',0,y+.0635,z-.0008,.0018,.002,.0012,.0004)
   for(const q of [-1,1])k.side(metal,[[.152,y+.03],[.155,y+.052],[.171,y+.052],[.176,y+.03]],.0024,q*.0092)
   k.box(metal,0,y+.035,.164,.016,.01,.022,.0015);k.side(metal,[[.159,y+.038],[.16,y+.0505],[.168,y+.0505],[.17,y+.038]],.011)
   k.ring('bore',.0019,.0008,y+.0455,.1588);k.hole(.0015,.1588,y+.0455)
  }
  if(s.top==='reflex'){
   k.box('black',0,y+.034,0,.026,.007,.07,.002);for(const q of [-1,1])k.box('black',q*.0145,y+.054,-.01,.003,.036,.026,.001);k.box('black',0,y+.073,-.01,.032,.003,.026,.001)
   k.box('glass',0,y+.054,-.021,.026,.032,.0012,.0004);k.box(s.glow?s.a:'glowRed',0,y+.056,-.0205,.0018,.0018,.0006,.0003);k.pin('black',.005,.006,y+.06,.005,.0175,14)
   k.side('black',[[tip+.05,y+.004],[tip+.058,y+.056],[tip+.064,y+.056],[tip+.074,y+.004]],.004);k.box(s.glow?s.a:'glowRed',0,y+.0595,tip+.061,.0034,.0034,.003,.0005)
  }
  if(s.top==='scope'){
   const sy=y+.066
   k.tube('black',.0155,-.1,.13,sy,0,.0155,32);k.tube('black',.0235,-.2,-.11,sy,0,.0245,36);k.tube('black',.0245,-.112,-.088,sy,0,.0155,36);k.tube('black',.021,.125,.19,sy,0,.0155,32);k.ring('rubber',.0196,.0034,sy,.192);k.tube('rubber',.0214,.17,.188,sy,0,.0212,32)
   for(let i=0;i<3;i++)k.ring('blue',.0213+.0004*i,.0012,sy,.15-i*.008)
   k.tube('glass',.0212,-.2012,-.198,sy,0,.0212,32);k.tube('glass',.0178,.1895,.1915,sy,0,.0178,32);k.post('worn',.01,sy+.012,sy+.026,.012,0,20);k.pin('worn',.01,.03,sy,.012,.016,20)
   for(let i=0;i<10;i++){const a=i*TAU/10;k.box('bore',.01*cos(a),sy+.0262,.012+.01*sin(a),.0012,.0006,.0012,.0002)}
   for(const z of [-.05,.08]){k.ring('steel',.0165,.0038,sy,z);k.box('blue',0,y+.04,z,.016,.03,.016,.002);for(const q of [-1,1])k.screw(q*.019,sy-.012,z,q,.0018)}
  }
  return k.g
 }
 // Two more automatics on the Midas frame: a long-magazine machine pistol and
 // a slab-sided .50.
 const old={}
 function sidearm(s){
  const k=bench(),y=.062,w=s.w
  k.side(s.m,[[-.2,y-.01],[.095,y-.01],[.1,y-.03],[.07,y-.04],[-.03,y-.044],[-.185,y-.034]],w*.92,0,.004)
  const slide=k.part('slide');k.into(slide)
  k.run(s.top,[[-w*.5,-.012],[-w*.52,.012],[-w*.34,.024],[w*.34,.024],[w*.52,.012],[w*.5,-.012]],-s.len,.104,y,.0025)
  for(let i=0;i<8;i++)for(const q of [-1,1])k.box('black',q*w*.515,y+.001,.046+i*.0066,.0016,.022,.0026,.0004)
  k.box('steel',w*.5,y+.01,-.02,.002,.013,.05,.001)
  k.box('black',0,y+.03,.086,.02,.011,.012,.002);for(const q of [-1,1])k.box(s.a,q*.0062,y+.034,.0925,.003,.003,.001,.0004)
  k.side('black',[[-s.len+.012,y+.022],[-s.len+.016,y+.038],[-s.len+.026,y+.038],[-s.len+.034,y+.022]],.005);k.box(s.a,0,y+.035,-s.len+.0265,.003,.003,.001,.0004);k.into()
  k.tube('black',s.r,-s.len-s.out,-s.len+.03,y+.004);k.tube('steel',s.r*.7,-s.len-s.out-.0005,-s.len-s.out+.02,y+.004)
  if(s.out>.02)for(let i=0;i<3;i++)k.ring('steel',s.r,.0018,y+.004,-s.len-s.out+.008+i*.011)
  k.guard(s.m,-.012,.062,y-.04,.04);k.trigger(.03,y-.042)
  k.side(s.grip,[[.056,y-.034],[.098,y-.03],[.108,y-.06],[.124,y-.142],[.079,y-.15],[.066,y-.09]],w*.95,0,.006)
  for(let i=0;i<6;i++)k.box('black',0,y-.066-i*.012,.0875+i*.0028,w*1,.0035,.03,.001)
  k.side('black',[[.084,y-.146],[.12,y-.14],[.12+s.mag*.2,y-.146-s.mag],[.086+s.mag*.2,y-.152-s.mag]],w*.72,0,.003)
  return k.g
 }
 old[16]=()=>sidearm({m:'black',top:'blue',a:'glowGreen',grip:'black',w:.028,len:.2,r:.0095,out:.045,mag:.07})
 old[17]=()=>sidearm({m:'worn',top:'steel',a:'glowRed',grip:'wood',w:.034,len:.27,r:.0115,out:.006,mag:.006})
 old[36]=()=>sidearm({m:'worn',top:'brass',a:'glowRed',grip:'black',w:.036,len:.24,r:.012,out:.03,mag:.05})
 old[37]=()=>sidearm({m:'shell',top:'shell',a:'glowOrange',grip:'black',w:.034,len:.2,r:.019,out:.07,mag:.004})
 old[41]=()=>sidearm({m:'obsidian',top:'ceramic',a:'glowOrange',grip:'carbon',w:.03,len:.24,r:.01,out:.03,mag:.03})
 // 2.24: the same five on GunWorks' modern pistol, if it is in the build.
 const modernSide={16:{m:'black',top:'blue',a:'glowGreen',grip:'rubber',w:.027,len:.2,r:.0095,comp:.026,mag:.07,dot:1,label:'K-18',cuts:1},
  17:{m:'worn',top:'steel',a:'glowRed',grip:'wood',w:.034,len:.25,r:.0125,out:.006,mag:.012,label:'BOAR 50',cal:'.50 AE'},
  36:{m:'od',top:'brass',a:'glowRed',grip:'black',w:.032,len:.24,r:.012,out:.034,mag:.05,label:'RV-36',cal:'NAIL 40'},
  37:{m:'shell',top:'shell',a:'glowOrange',grip:'black',w:.032,len:.2,r:.019,out:.06,mag:0,label:'SIGNAL',cal:'26.5 MM'},
  41:{m:'obsidian',top:'ceramic',a:'glowOrange',grip:'carbon',w:.03,len:.23,r:.01,comp:.022,mag:.03,dot:1,cuts:1,glow:1}}
 for(const i of [16,17,36,37,41])build[i]=()=>typeof GunWorks!=='undefined'?GunWorks.sidearm(bench(),modernSide[i]):old[i]()
 const longSpecs={
  18:{m:'black',f:'black',a:'steel',len:.3,hand:-.2,mag:'stick',stock:'wire',top:'irons'},
  19:{m:'blue',f:'black',a:'brass',len:.4,hand:-.26,mag:'curve',stock:'wire',top:'irons',tip:'brake'},
  20:{m:'worn',f:'black',a:'red',len:.4,hand:-.27,mag:'stick',stock:'solid',top:'irons',tip:'fat',wide:1.15},
  21:{m:'blue',f:'wood',a:'brass',len:.64,hand:-.4,mag:'short',stock:'wood',top:'irons'},
  22:{m:'black',f:'carbon',a:'steel',len:.44,hand:-.3,mag:'curve',stock:'skeleton',top:'reflex',tip:'brake'},
  23:{m:'worn',f:'black',a:'glowGreen',len:.5,hand:-.28,mag:'bull',stock:'bull',top:'reflex',tip:'brake'},
  24:{m:'blue',f:'dark',a:'steel',len:.68,hand:-.44,mag:'box',stock:'wood',top:'irons',tip:'brake',wide:1.1},
  25:{m:'brass',f:'wood',a:'blue',len:.66,hand:-.4,mag:'tube',stock:'wood',top:'irons',lever:1},
  26:{m:'black',f:'black',a:'brass',len:.56,hand:-.34,mag:'tube',stock:'solid',top:'irons',bore:1.45,shells:1},
  27:{m:'worn',f:'dark',a:'red',len:.62,hand:-.36,mag:'tube',stock:'wood',top:'irons',bore:1.6},
  28:{m:'blue',f:'worn',a:'red',len:.66,hand:-.4,mag:'drum',stock:'solid',top:'irons',tip:'fat',bore:1.2,wide:1.2,bipod:1},
  29:{m:'blue',f:'wood',a:'brass',len:.66,hand:-.36,mag:'short',stock:'wood',top:'scope',knob:1},
  30:{m:'worn',f:'black',a:'steel',len:.78,hand:-.46,mag:'box',stock:'skeleton',top:'scope',tip:'brake',bipod:1},
  31:{m:'black',f:'wood',a:'steel',len:.46,hand:-.32,mag:'drum',stock:'skeleton',top:'irons',tip:'brake'},
  32:{m:'ceramic',f:'ice',a:'glowIce',len:.46,hand:-.3,mag:'curve',stock:'skeleton',top:'reflex',tip:'fat',glow:1},
  33:{m:'obsidian',f:'enamel',a:'glowBlood',len:.62,hand:-.42,mag:'curve',stock:'solid',top:'irons',tip:'brake',glow:1},
  34:{m:'obsidian',f:'ceramic',a:'glowStorm',len:.66,hand:-.44,mag:'box',stock:'skeleton',top:'reflex',tip:'coil',glow:1},
  35:{m:'obsidian',f:'obsidian',a:'glowVoid',len:.5,hand:-.3,mag:'core',stock:'solid',top:'reflex',tip:'maw',bore:2.1,wide:1.35,glow:1},
  38:{m:'worn',f:'tape',a:'brass',len:.32,hand:-.2,mag:'stick',stock:'wire',top:'irons',tip:'brake'},
  39:{m:'blue',f:'wood',a:'steel',len:.6,hand:-.44,mag:'none',stock:'wood',top:'irons',tip:'spear',bore:1.5},
  40:{m:'black',f:'jacket',a:'glowAmber',len:.34,hand:-.22,mag:'stick',stock:'wire',top:'reflex',tip:'brake',glow:1},
  42:{m:'blue',f:'dark',a:'glowOrange',len:.62,hand:-.4,mag:'drum',stock:'wood',top:'irons',tip:'fat',bore:1.2,wide:1.15,bipod:1,glow:1},
  43:{m:'ceramic',f:'carbon',a:'glowMirage',len:.52,hand:-.34,mag:'curve',stock:'skeleton',top:'reflex',tip:'brake',glow:1},
  44:{m:'obsidian',f:'tide',a:'glowTide',len:.56,hand:-.36,mag:'tube',stock:'solid',top:'irons',tip:'fat',bore:1.5,shells:1,glow:1},
  45:{m:'obsidian',f:'brass',a:'glowAmber',len:.36,hand:-.22,mag:'curve',stock:'wire',top:'reflex',tip:'lantern',glow:1},
  46:{m:'obsidian',f:'dark',a:'glowThorn',len:.66,hand:-.42,mag:'box',stock:'solid',top:'irons',tip:'thorn',bore:1.2,wide:1.15,bipod:1,glow:1},
  47:{m:'obsidian',f:'scale',a:'glowMythic',len:.5,hand:-.34,mag:'tube',stock:'solid',top:'irons',tip:'triple',bore:1.3,glow:1},
  48:{m:'obsidian',f:'gold',a:'glowStorm',len:.78,hand:-.46,mag:'box',stock:'skeleton',top:'scope',tip:'crown',bipod:1,knob:1,glow:1},
  49:{m:'obsidian',f:'ceramic',a:'glowStar',len:.5,hand:-.3,mag:'core',stock:'solid',top:'reflex',tip:'star',bore:1.8,wide:1.3,glow:1}}
 // 2.24: built as modern firearms by GunWorks (gunWorks.js); the old bench stays
 // for anything GunWorks has no spec for.
 for(const [i,s] of Object.entries(longSpecs))build[i]=()=>typeof GunWorks!=='undefined'&&GunWorks.specs[i]?GunWorks.build(bench(),{...s,...GunWorks.specs[i],name:gunCards[i].name,holdZ:gunHold[i]?.l?.[2]}):longGun({...s,name:gunCards[i].name})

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
 // The issued pistol: a polymer-framed 9 mm with a steel slide. It replaces
 // the older authored block, in the same place in the hand.
 function pistol(){
  const k=bench(),y=.062,hw=.01225
  const slide=k.part('slide');k.into(slide)
  k.run('blue',[[-hw,-.009],[-hw,.0115],[-.0088,.0182],[.0088,.0182],[hw,.0115],[hw,-.009]],-.097,.086,y,.0016)
  k.tube('steel',.0067,-.0985,-.092,y+.0005,0,.0067,24);k.hole(.0046,-.0985,y+.0005)
  for(const q of [-1,1]){
   for(let i=0;i<9;i++)k.box('bore',q*(hw+.0001),y+.003,.047+i*.0042,.0008,.0165,.0016,.0002)
   for(let i=0;i<5;i++)k.box('bore',q*(hw+.0001),y+.003,-.088+i*.0042,.0008,.0165,.0016,.0002)
   k.box('bore',q*(hw+.0001),y-.0062,.0,.0007,.0008,.18,.0002)
  }
  // Port on the top right with the barrel hood in it, and the extractor.
  k.box('bore',.0058,y+.0176,-.008,.0128,.0024,.044,.0006);k.box('bore',hw+.0002,y+.009,-.008,.0008,.0085,.044,.0004)
  k.box('steel',.0004,y+.0172,-.006,.0102,.0024,.038,.0006);k.box('blue',hw+.0006,y+.0085,.019,.0014,.0042,.016,.0005)
  // Sights: a notched rear and a post, each with white dots.
  k.box('black',0,y+.0215,.079,.0205,.0072,.009,.0012);k.box('bore',0,y+.0238,.079,.0036,.0034,.0094,.0003)
  for(const q of [-1,1])k.box('ivory',q*.0058,y+.0222,.0836,.0018,.0018,.0005,.0003)
  k.box('black',0,y+.0216,-.083,.0034,.0072,.0045,.0008);k.box('ivory',0,y+.0236,-.0807,.0018,.0018,.0005,.0003)
  k.mark('CANOPY ARMS  P-9\n9x19 MM',-hw,y+.004,-.038,.05,.0105)
  k.into()
  // Frame: dust cover with a short rail, a squared guard, the grip.
  k.side('black',[[-.085,y-.009],[.086,y-.009],[.09,y-.016],[.084,y-.03],[-.018,y-.031],[-.03,y-.028],[-.085,y-.026]],.0212,0,.003)
  for(let i=0;i<3;i++)k.box('bore',0,y-.0262,-.076+i*.013,.0216,.0016,.0042,.0004)
  for(const q of [-1,1])k.box('bore',q*.0107,y-.0215,-.062,.0007,.0012,.044,.0002)
  k.hole(.003,-.0856,y-.016)
  k.wire('black',[[0,y-.03,-.026],[0,y-.046,-.031],[0,y-.0565,-.024],[0,y-.0575,.012],[0,y-.052,.03],[0,y-.042,.038]],.0034,26)
  k.wire('black',[[0,y-.031,.003],[0,y-.04,.0],[0,y-.049,.006]],.0028,10);k.box('steel',0,y-.042,.0012,.0012,.009,.0028,.0004)
  k.side('black',[[.028,y-.03],[.086,y-.03],[.094,y-.036],[.09,y-.052],[.101,y-.098],[.113,y-.128],[.106,y-.134],[.058,y-.134],[.051,y-.121],[.047,y-.104],[.04,y-.08],[.034,y-.059],[.03,y-.044]],.0295,0,.007)
  for(const q of [-1,1]){k.side('rubber',[[.044,y-.058],[.086,y-.056],[.098,y-.1],[.106,y-.126],[.062,y-.127],[.054,y-.104],[.046,y-.078]],.0012,q*.0146,.0004)
   k.box('black',q*.0108,y-.013,-.004,.0016,.004,.012,.0006)}
  k.side('black',[[.055,y-.1335],[.108,y-.1335],[.112,y-.1405],[.053,y-.1412]],.0268,0,.002)
  k.box('black',-.0112,y-.0085,.012,.0018,.0044,.026,.0007);k.box('black',-.0136,y-.034,.03,.0026,.006,.008,.0012)
  return k.g
 }
 // The issued sniper rifle, built on the long-gun bench in the place the older
 // model held: same hands and scope view.
 // 2.24.3: the issued pistol on GunWorks' modern sidearm too, so PvP and
 // the field both carry the new model. Same hands and sight line.
 const issuedSide={m:'black',top:'black',a:'glowGreen',grip:'rubber',w:.028,len:.2,r:.0095,out:.004,mag:0,label:'P-9',cal:'9X19 MM'}
 const sniperSpec={m:'blue',f:'black',a:'steel',len:.575,hand:-.4,mag:'short',stock:'solid',top:'scope',tip:'brake',bipod:1,knob:1,name:'Sniper',cal:'.308 WIN'}
 const smgSpec={kind:'smg',m:'black',f:'black',a:'steel',len:.33,hand:-.2,mag:'stick',magLen:.19,stock:'fold',top:'none',tip:'comp',name:'SMG',cal:'9x19 MM'}
 function prepare(){
  for(let i=FIRST;i<gunCards.length;i++){const g=bake(build[i]());g.name=gunCards[i].name;g.visible=false;viewRig.add(g);viewModels[i]=g}
  if(viewModels[3]){viewModels[3].removeFromParent();const g=bake(typeof GunWorks!=='undefined'?GunWorks.build(bench(),{...sniperSpec,...GunWorks.specs[3]}):longGun(sniperSpec));g.name=gunCards[3].name;viewRig.add(g);viewModels[3]=g}
  if(viewModels[1]){viewModels[1].removeFromParent();const g=bake(typeof GunWorks!=='undefined'?GunWorks.sidearm(bench(),issuedSide):pistol());g.name='Pistol';viewRig.add(g);viewModels[1]=g}
  // 2.25: the issued SMG on GunWorks too, so its magazine can come out. The
  // old optic frame (compactFrame) stays on top as its sight.
  if(viewModels[2]&&typeof GunWorks!=='undefined'){viewModels[2].removeFromParent();const g=bake(GunWorks.build(bench(),{...smgSpec}));g.name='SMG';g.position.set(0,-.012,.03);viewRig.add(g);viewModels[2]=g}
  if(typeof ReloadWorks!=='undefined')ReloadWorks.prepare()
 }
 // A copy for the world: in a crate, or in a partner's hands. Its materials are
 // its own, because the first-person layer has different lights.
 const copies=new Map(),paints=new Map()
 function worldModel(i){
  if(!copies.has(i)){
   const src=viewModels[i],hold=group(new T.Group())
   const o=src.clone();o.visible=true;hold.add(o)
   o.traverse(m=>{if(m.isMesh){if(m.userData.gunsmith){m.visible=false;return}if(!paints.has(m.material)){const c=m.material.clone();c.onBeforeCompile=m.material.onBeforeCompile;c.customProgramCacheKey=m.material.customProgramCacheKey;paints.set(m.material,c)}m.material=paints.get(m.material);m.castShadow=true;m.frustumCulled=true}})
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
  owned.add(i);propStock[i]=propCapacity[i];slotIn(i)
  if(!quiet){tone(392,392,.07,.18);tone(523,523,.07,.2,.1);tone(784,784,.08,.34,.2)}
  return true
 }
 function missing(i){toast(gunCards[i].name+' not found yet   /   Look in bandit camps, supply drops and hidden stashes');noise(420,.06,.08)}

 // ---------- damage numbers shown on the card and in the backpack
 // Everything here is worked out from the same tables the shots use, so the
 // numbers stay true after a gunsmith tune-up. Damage is a hit at close range
 // on a rival with no armour: chest 41 and legs 28 before the gun's own share.
 function stats(i){
  const up=gunShotCode(i),boost=gunBoostOf(up),far=gunFarOf(up),pel=gunPellets[i]
  const per=n=>n*(i===2?.72:i>3||pel?gunHit[i]:1)*boost
  const one=i===3?400:per(41),limb=i===3?400:per(28),count=pel?pel[0]:1
  const body=one*count,rate=60/gunWait[i],reach=gunReach[i]*far,fade=gunFade[i]
  return {up,body,one,limb,count,rate,reach,
   full:fade?fade[0]*far:reach,spread:pel?pel[1]:0,dps:body/gunWait[i],
   reload:1.56/gunReload[i],kick:gunKick[i],rounds:propCapacity[i],
   kills:i===3||body>=100?1:Math.ceil(100/body),auto:gunAuto.has(i),scoped:gunScoped.has(i),tier:gunTier[i]}
 }
 const r0=n=>String(Math.round(n))
 // The bars, each with its exact figure.
 function bars(i){
  const s=stats(i)
  return [['Damage',clamp(s.body/200),i===3?'One hit':s.count>1?r0(s.one)+' × '+s.count:r0(s.body)],
   ['Fire rate',clamp(.1/gunWait[i]),r0(s.rate)+' rpm'],
   ['Range',clamp(s.reach/150),r0(s.reach)+' m'],
   ['Rounds',clamp(propCapacity[i]/60),String(propCapacity[i])]]
 }
 // The full list for the backpack's detail panel.
 function details(i){
  const s=stats(i),out=[]
  out.push(['Chest hit',i===3?'Drops anyone':s.count>1?r0(s.one)+' × '+s.count+' pellets = '+r0(s.body):r0(s.body)])
  out.push(['Leg hit',i===3?'Drops anyone':s.count>1?r0(s.limb)+' × '+s.count+' = '+r0(s.limb*s.count):r0(s.limb)])
  out.push(['Head shot','Drops anyone'])
  out.push(['Chest hits to drop',s.kills+(s.kills===1?' hit':' hits')+', without armour'])
  out.push(['Damage / sec',r0(s.dps)])
  out.push(['Fire rate',r0(s.rate)+' rounds a minute · '+(s.auto?'auto':'one per pull')])
  out.push(['Range',r0(s.reach)+' m'])
  if(gunFade[i])out.push(['Full damage to',r0(s.full)+' m'])
  if(s.spread)out.push(['Pellet spread',(s.spread*1000).toFixed(0)+' mrad'])
  out.push(['Magazine',s.rounds+' rounds'])
  out.push(['Reload',s.reload.toFixed(2)+' s'])
  out.push(['Recoil',r0(s.kick*50)+' / 100'])
  if(s.scoped)out.push(['Scope','Built in'])
  const pw=typeof LegendPowers!=='undefined'&&LegendPowers.about(i);if(pw)out.push(['Power',pw])
  if(s.up)out.push(['Tune-ups','Damage +'+r0((gunBoostOf(s.up)-1)*100)+'%  ·  range +'+r0((gunFarOf(s.up)-1)*100)+'%'])
  return out
 }
 function ui(){
  if(card)return
  const css=document.createElement('style')
  css.textContent='#gunCard{position:absolute;right:3vw;top:19vh;width:270px;padding:16px 18px 14px;background:linear-gradient(#13251df0,#0a1611f0);border-left:3px solid var(--hot);pointer-events:none;transition:opacity .22s,transform .3s cubic-bezier(.2,.9,.2,1);opacity:0;transform:translateX(26px)}'+
   '#gunCard.on{opacity:1;transform:none}#gunCard small{display:block;letter-spacing:.16em;text-transform:uppercase;font-size:11px;color:#ffc77d}#gunCard b{display:block;font-size:27px;letter-spacing:.06em;text-transform:uppercase;margin:3px 0 4px}'+
   '#gunCard p{margin:0 0 10px;font-size:13px;opacity:.85}#gunCard i{display:grid;grid-template-columns:78px 1fr;align-items:center;font-style:normal;font-size:12px;margin:5px 0}#gunCard i u{height:5px;background:#ffffff22;display:block}#gunCard i u:before{content:"";display:block;height:5px;width:var(--v);background:var(--hot)}'+
   '#gunCard.gold{border-color:#ffd25a}#gunCard.gold b{color:#ffd25a}'+
   '#gunCard.legendary{border-color:#ff7b22;box-shadow:0 0 26px #ff7b2240}#gunCard.legendary b,#gunCard.legendary small:first-child{color:#ff9a4a}'+
   '#gunCard.mythic{border-color:#ff3d6e;box-shadow:0 0 30px #ff3d6e55}#gunCard.mythic b,#gunCard.mythic small:first-child{color:#ff6d93}'+
   '#gunCard i{grid-template-columns:78px 1fr 64px}#gunCard i em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums;opacity:.9}'+
   ''
  document.head.appendChild(css)
  card=document.createElement('div');card.id='gunCard';card.setAttribute('role','status');$('hud').appendChild(card)
 }
 let cardTime=0
 function showCard(i,title='New gun'){
  ui();const c=gunCards[i]
  card.className=i===10?'gold':gunTier[i]===5?'legendary':gunTier[i]===6?'mythic':'';card.replaceChildren()
  const add=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;card.append(e);return e}
  add('small',title);add('b',c.name);add('p',c.about)
  for(const [n,v,f] of bars(i)){const row=add('i',n),u=document.createElement('u'),e=document.createElement('em');u.style.setProperty('--v',Math.round(v*100)+'%');e.textContent=f;row.append(u,e)}
  const at=loadout.indexOf(i);add('small',at<0?keyName('KeyI')+'  inventory':'Slot '+slotKey(at)+'   ·   '+keyName('KeyI')+'  to move it')
  void card.offsetWidth;card.classList.add('on');cardTime=5
 }
 function step(dt){
  ui()
  if(cardTime>0&&(cardTime-=dt)<=0)card.classList.remove('on')
 }
 function reset(){owned.clear();owned.add(0);cardTime=0;card?.classList.remove('on')}
 const arm=l=>{owned.clear();for(const i of l)owned.add(i)}
 const save=()=>[...owned]
 function load(d){
  owned.clear();owned.add(0)
  // Runs saved before guns had to be found keep the four they had.
  for(const i of Array.isArray(d)?d:[0,1,2,3])if(Number.isInteger(i)&&gunCards[i])owned.add(i)
 }
 // The card's title for a gun just found.
 const foundTitle=i=>i===10?'One of a kind':gunTier[i]===6?'Mythic gun':gunTier[i]===5?'Legendary gun':'New gun'
 return {has,list,give,arm,missing,bars,stats,details,foundTitle,prepare,worldModel,frame,showCard,step,reset,save,load,story,bench,materials,bake,
  get owned(){return [...owned]}}
})()

// One pull of a shotgun is several rays. The wounds land one by one here; for
// a guest they are added up per target, so the host gets one message each.
const gunPellets={5:[8,.034],6:[12,.07],12:[10,.05],26:[8,.04],44:[8,.06],47:[8,.05]}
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
  resolveAttack(false,o.clone(),d.clone().addScaledVector(u,cos(a)*r).addScaledVector(v,sin(a)*r).normalize(),gunReachOf(gun),gun)
 }
 const tags=pelletTags;pelletTags=null
 for(const m of tags.values())sendBasin(m)
 if(gun===LegendPowers.BREATH&&ammo<=0)LegendPowers.breath(o.clone(),d.clone())
 if(gun===LegendPowers.WAVE)LegendPowers.wave(o.clone(),d.clone())
}
const validGun=w=>Number.isInteger(w)&&w>=0&&w<gunReach.length
const validPellets=c=>c===undefined||Number.isInteger(c)&&c>0&&c<=40
