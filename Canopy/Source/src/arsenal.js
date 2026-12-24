// The guns you have to find. A run starts with the AR-07 and nothing else; the
// rest come out of crates in the bandit camps, supply drops and hidden stashes.
// Guns 0 to 3 are the older authored props. Everything from 4 up is modelled
// here, in the same camera-local frame: -Z is the muzzle, the bore is level.
// A null is a gun taken out of the game. Its number stays empty, because saves
// and messages between players name guns by number: 11 Tempest, 34 Stormcaller,
// 43 Mirage, 44 Tidecaller, 46 Bramble.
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
 null,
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
 {name:'Frostbite',label:'FROSTBITE   /   AUTO',about:'Legendary SMG. Every hit freezes the target and slows it down for 2.6 seconds.'},
 {name:'Bloodmoon',label:'BLOODMOON   /   AUTO',about:'Legendary rifle. Every hit gives you health back.'},
 null,
 {name:'Singularity',label:'SINGULARITY   /   HEAVY',about:'Mythic launcher. The round opens a black hole that drags rivals in, then collapses.'},
 // 2.22: every one of these has a power of its own (legendPowers.js).
 {name:'Rivet Gun',label:'RIVET GUN   /   SEMI',about:'Nail gun. A hit pins the target to the wall behind it for a second.'},
 {name:'Flare Pistol',label:'FLARE PISTOL   /   SINGLE',about:'One flare at a time. Sets the target on fire and lights up the area.'},
 {name:'Brush Cutter',label:'BRUSH CUTTER   /   AUTO',about:'Fast, light rounds that go through thin walls, planks and fences.'},
 {name:'Harpoon Rifle',label:'HARPOON RIFLE   /   SINGLE',about:'Fires a harpoon on a line. A hit drags the target to you.'},
 {name:'Yellowjacket',label:'YELLOWJACKET   /   AUTO',about:'Legendary SMG. Rounds bend toward the nearest enemy.'},
 {name:'Ricochet',label:'RICOCHET   /   SEMI',about:'Legendary pistol. Rounds bounce off walls up to ten times.'},
 {name:'Ironwood',label:'IRONWOOD   /   BELT',about:'Legendary machine gun. Fires faster the longer you hold the trigger.'},
 null,
 null,
 {name:'Lantern',label:'LANTERN   /   AUTO',about:'Legendary SMG. Enemies you hit glow brightly for 6 seconds, through walls and smoke.'},
 null,
 {name:'Hydra',label:'HYDRA   /   PUMP',about:'Mythic shotgun. Every pellet that hits splits into three more.'},
 {name:'Storm Crown',label:'STORM CROWN   /   SCOPED BOLT',about:'Mythic sniper. Lightning strikes where the round lands and jumps to enemies nearby.'},
 {name:'Starfall',label:'STARFALL   /   CHARGE',about:'Mythic launcher. Hold the trigger to charge, let go to drop a meteor where you aim.'}]
// The numbers of the guns in the game, and designs kept for later: the look is
// still in longSpecs and gunWorks.js, but nothing builds it or hands it out.
const gunIds=gunCards.flatMap((c,i)=>c?[i]:[]),
 shelvedGuns={34:{name:'Stormcaller',label:'STORMCALLER   /   AUTO',about:'Mythic rifle. Every fourth hit calls lightning down on the target.'}}
// Where each new gun sits: hands, hip rest, iron sight line, and whether it is
// held like a long gun.
const gunHold={
 1:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.092},
 4:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.103},
 5:{long:true,r:[.036,-.07,.2],l:[-.042,-.066,-.17],sight:.086},
 6:{long:true,r:[.034,-.07,.165],l:[-.044,-.055,-.1],sight:.068},
 7:{long:true,r:[.037,-.082,.196],l:[-.043,-.062,-.165],sight:.088},
 8:{long:true,r:[.038,-.086,.2],l:[-.046,-.08,-.13],sight:.112},
 9:{long:true,r:[.037,-.082,.2],l:[-.042,-.068,-.16],sight:.1},
 10:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.108},
 12:{long:true,r:[.037,-.084,.19],l:[-.045,-.07,-.2],sight:.086},
 13:{long:true,r:[.038,-.086,.2],l:[-.044,-.072,-.25],sight:.1},
 14:{long:true,r:[.037,-.08,.19],l:[-.043,-.062,-.19],sight:.1},
 15:{long:true,r:[.037,-.08,.2],l:[-.043,-.064,-.22],sight:.1},
 16:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.092},
 17:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.105},
 18:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.1],sight:.1},
 19:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.13],sight:.1},
 20:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.13],sight:.1},
 21:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.084},
 22:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 23:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.13],sight:.1},
 24:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 25:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.084},
 26:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.086},
 27:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.086},
 28:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 29:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 30:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 31:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.088},
 32:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.14],sight:.1},
 33:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.19],sight:.1},
 34:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.1},
 35:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.16],sight:.1},
 36:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.105},
 37:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.105},
 38:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.1],sight:.1},
 39:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.2],sight:.084},
 40:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.1],sight:.1},
 41:{r:[.031,-.06,.126],l:[-.038,-.055,.104],sight:.092},
 42:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.17],sight:.1},
 45:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.1],sight:.1},
 47:{long:true,r:[.037,-.08,.198],l:[-.043,-.064,-.15],sight:.086},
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
 const list=()=>gunIds.filter(has)

 // ---------- materials
 function materials(){
  if(M)return M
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
  // Two-by-two twill for the carbon parts.
  const weave=canvasTex(128,128,(c,w,h)=>{
   for(let j=0;j<16;j++)for(let i=0;i<16;i++){const over=(i+j)%4<2,x=i*8,y=j*8,l=over?c.createLinearGradient(x,y,x+8,y):c.createLinearGradient(x,y,x,y+8);l.addColorStop(0,over?'#8a8d91':'#3c3e41');l.addColorStop(.5,over?'#d5d8dc':'#66696d');l.addColorStop(1,over?'#808387':'#38393c');c.fillStyle=l;c.fillRect(x,y,8,8)}
  })
  for(const t of [weave,walnut,scales,engrave])t.wrapS=t.wrapT=T.RepeatWrapping
  // 2.26 finishes. Metal is metal (its colour is its reflection), so blued and
  // nitrided steel are dark but glossy, anodised aluminium is a satin near-black
  // and polymer is a plastic with a soft sheen. The grain, machining lines and
  // moulded texture are drawn by GunFinish in the gun's own space.
  const steel=(c,roughness,o={})=>std(c,{metalness:1,roughness,envMapIntensity:1.15,...o})
  const poly=(c,roughness=.5,o={})=>std(c,{metalness:0,roughness,envMapIntensity:.85,...o})
  // Lacquered and glazed finishes have a clear coat over the colour.
  const lacquer=(color,metalness,roughness,o={})=>new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:.85,clearcoatRoughness:.09,envMapIntensity:1.05,...o})
  M={blue:steel(0x2c2f34,.3),steel:steel(0x868b90,.23),black:poly(0x0e0f10,.46),worn:steel(0x4a4d51,.36),
   anod:steel(0x202226,.36,{metalness:.94}),
   wood:std(0xc7b2a0,{map:walnut,bumpMap:walnut,bumpScale:.0009,roughness:.36,metalness:0,envMapIntensity:.95}),
   dark:std(0x9c8a80,{map:walnut,bumpMap:walnut,bumpScale:.0011,roughness:.42,envMapIntensity:.9}),
   brass:steel(0xb98a42,.25),shell:lacquer(0x560d08,0,.42,{clearcoat:.5}),red:poly(0x5c130d,.45),tape:std(0x4d4a3b,{map:fabric,bumpMap:fabric,bumpScale:.001,roughness:1}),
   // Shotgun hulls are plastic, a deep worn red; the head is brass.
   hull:std(0x5c1c16,{roughness:.42,metalness:0,envMapIntensity:.9}),hullGreen:std(0x2e3d2a,{roughness:.4,metalness:0,envMapIntensity:.9}),
   rubber:std(0x0a0b0b,{roughness:.86,metalness:0,envMapIntensity:.6}),
   bore:std(0x040404,{roughness:.95,metalness:0,envMapIntensity:.1}),
   scale:std(0xffffff,{map:scales,bumpMap:scales,bumpScale:.0016,roughness:.4}),
   gold:steel(0xd98f2c,.2,{bumpMap:engrave,bumpScale:.0004,envMapIntensity:1.1}),
   ivory:std(0xd9ccb0,{roughness:.32}),
   // Coated optics: near-black glass that takes a blue-violet or amber cast at an angle.
   glass:new T.MeshPhysicalMaterial({color:0x05080c,metalness:0,roughness:.04,envMapIntensity:1.5,specularIntensity:1,ior:1.9,iridescence:.9,iridescenceIOR:1.7,iridescenceThicknessRange:[210,210]}),
   glowRed:flat(0xff4a2c),glowGreen:flat(0x9dff6a),
   // Dot sights: a clear coated window you see the world through, and the one lit dot on it.
   window:std(0x356575,{metalness:.6,roughness:.12,transparent:true,opacity:.13,depthWrite:false,envMapIntensity:1.3}),
   // Legendary and mythic finishes.
   carbon:lacquer(0x1b1c1e,.2,.42,{map:weave,bumpMap:weave,bumpScale:.0004}),enamel:lacquer(0x5e0a07,.35,.32),
   obsidian:lacquer(0x0b0c10,.75,.24,{clearcoat:1,clearcoatRoughness:.05}),
   ceramic:lacquer(0x8a877f,0,.36,{clearcoat:.9}),
   glowOrange:flat(0xff8a2a),glowMythic:flat(0xff3d6e),
   ice:lacquer(0x6fb4d2,.25,.26,{clearcoat:1}),
   glowIce:flat(0x8fe9ff),glowBlood:flat(0xff1f2e),glowStorm:flat(0x5aa8ff),glowVoid:flat(0x9a4dff),
   jacket:lacquer(0xa86f06,.15,.36),
   glowAmber:flat(0xffc23a),glowStar:flat(0xfff0b8),
   // Furniture: flat dark earth and olive drab polymer, cerakote grey.
   fde:poly(0x5a4830,.52),od:poly(0x272d1e,.5),grey:steel(0x5a5d60,.4,{metalness:.8})}
  for(const [kind,names] of Object.entries({metal:'blue worn anod grey',steel:'steel brass gold',polymer:'black ivory shell hull hullGreen rubber fde od',wood:'wood dark',paint:'red scale enamel obsidian ceramic ice jacket tide carbon',soft:'tape'}))for(const n of names.split(' '))GunFinish.coat(M[n],kind)
  // Under brass and gold there is only more of the same.
  for(const n of ['brass','gold'])GunFinish.bare(M[n],n==='gold'?0xffdf94:0xe2c48a,.55)
  M.glowRed.color.setRGB(1.15,.012,.006)
  for(const n in M)if(!M[n].transparent)GunFinish.fade(M[n])
  return M
 }

 // ---------- a small modelling kit, in view units
 // Share a smooth normal between faces that meet at a gentle angle. Each face
 // counts by its area (2.26), so a wide flat stays flat and its bevel rolls the
 // light round the edge, the way a machined corner does.
 function soften(geo,limit=.62){
  const p=geo.attributes.position,n=geo.attributes.normal,at=new Map(),key=i=>Math.round(p.getX(i)*2e5)+','+Math.round(p.getY(i)*2e5)+','+Math.round(p.getZ(i)*2e5),src=n.array.slice(),idx=geo.index,N=idx?0:p.count,area=new Float32Array(p.count).fill(1)
  const a=new V,b=new V,c=new V
  for(let i=0;i<N;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);const A=b.clone().cross(c).length()+1e-12,ang=(u,v)=>{const l=u.length()*v.length();return l>1e-14?Math.acos(clamp(u.dot(v)/l,-1,1)):0},t0=ang(b,c),t1=ang(b.clone().negate(),c.clone().sub(b));area[i]=A*(t0+1e-4);area[i+1]=A*(t1+1e-4);area[i+2]=A*(PI-t0-t1+1e-4)}
  for(let i=0;i<p.count;i++){const k=key(i);let l=at.get(k);if(!l)at.set(k,l=[]);l.push(i)}
  for(const l of at.values())for(const i of l){let x=0,y=0,z=0;const a=src[i*3],b=src[i*3+1],c=src[i*3+2];for(const j of l){const d=a*src[j*3]+b*src[j*3+1]+c*src[j*3+2];if(d>limit){const w=area[j];x+=src[j*3]*w;y+=src[j*3+1]*w;z+=src[j*3+2]*w}}const L=Math.hypot(x,y,z)||1;n.setXYZ(i,x/L,y/L,z/L)}
  return geo
 }
 // After a mirror, faces wind the other way.
 function flip(geo){
  for(const k in geo.attributes){const a=geo.attributes[k],n=a.itemSize,q=a.array;for(let i=0;i<a.count;i+=3)for(let j=0;j<n;j++){const t=q[(i+1)*n+j];q[(i+1)*n+j]=q[(i+2)*n+j];q[(i+2)*n+j]=t}}
  return geo
 }
 // A turned profile may be listed from either end; the skin always faces out.
 function outward(geo,inside){
  geo.computeBoundingBox();const p=geo.attributes.position,ix=geo.index,o=geo.boundingBox.getCenter(new V);let v=0;const a=new V,b=new V,c=new V
  for(let i=0;i<ix.count;i+=3){a.fromBufferAttribute(p,ix.getX(i)).sub(o);b.fromBufferAttribute(p,ix.getX(i+1)).sub(o);c.fromBufferAttribute(p,ix.getX(i+2)).sub(o);v+=a.dot(b.cross(c))}
  if(v<0!==!!inside){const q=ix.array;for(let i=0;i<q.length;i+=3){const t=q[i];q[i]=q[i+1];q[i+1]=t}const n=geo.attributes.normal.array;for(let i=0;i<n.length;i++)n[i]=-n[i]}
  return geo
 }
 // Turned steel has crisp shoulders, not one soft blob: split the skin at them.
 function turned(prof,n,inside){
  const geo=outward(new T.LatheGeometry(prof.map(([r,z])=>new T.Vector2(Math.max(r,1e-5),z)),n),inside).toNonIndexed(),p=geo.attributes.position,q=geo.attributes.normal,a=new V,b=new V,c=new V
  for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);b.cross(c).normalize();for(let j=0;j<3;j++)q.setXYZ(i+j,b.x,b.y,b.z)}
  // Faces with no area sit on the axis and would poison the shading.
  return soften(geo,.72)
 }
 // An outline with openings in it.
 function opened(pts,holes=[]){
  const v=l=>l.map(p=>new T.Vector2(p[0],p[1])),s=new T.Shape(v(pts))
  for(const h of holes)s.holes.push(new T.Path(v(h)))
  return s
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
 // What each moving group is called when a gun is laid out in parts (gunBench.js).
 const GROUPS={slide:'Slide',mag:'Magazine',bolt:'Bolt',drum:'Cylinder',barrels:'Barrels',hammer:'Hammer',belt:'Ammo belt'}
 let piecing=null
 // Parts picked in the Loadout (gunParts.js), while a gun with them is built:
 // spec changes the shape, paint the finish of a part, warp its size.
 let fitting=null
 const SOLID=new Set('blue steel black worn anod grey fde od wood dark brass gold obsidian enamel ceramic ice jacket carbon ivory scale tape shell red'.split(' '))
 const painted=(tag,mat)=>{const p=fitting?.paint?.[tag];return p&&(p[mat]||SOLID.has(mat)&&p['*'])||mat}
 function bench(){
  const g=new T.Group(),m={...materials()}
  let host=g,tag='Receiver',base=tag
  // Only while a gun is built to come apart: name everything made since the last call.
  const stamp=()=>{if(piecing)g.traverse(o=>{if(o.isMesh)o.userData.part??=o.parent!==host&&GROUPS[o.parent.name]||tag})}
  piecing?.unshift(stamp)
  const on=(geo,mat,x=0,y=0,z=0)=>mesh(host,geo,m[painted(tag,mat)],x,y,z)
  const uvScale=(geo,k)=>{const u=geo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*k,u.getY(i)*k);return geo}
  const kit={g,put:on,
   into(o){stamp();host=o||g;tag=o?GROUPS[o.name]||tag:base;return kit},
   // The part of the gun being made from here on.
   as(name){stamp();tag=name;if(host===g)base=name;return kit},
   // Draw one finish as another, so a gun needs fewer materials.
   alias(map){for(const [a,b] of Object.entries(map))m[a]=m[b];return kit},
   part(name,x=0,y=0,z=0){const p=group(g,x,y,z);p.name=name;g.userData[name]=p;return p},
   // A side profile given as [z,y] points, extruded across the gun.
   // Wooden and moulded furniture is carved round; metal keeps its flats.
   // holes: loops of [z,y] points cut right through.
   side(mat,pts,w,x=0,r=.0025,holes){
    const carved=(mat==='wood'||mat==='dark'||r>.006)&&w>.022,s=opened(pts,holes),b=carved?w*.42:min(r,w*.3)
    const geo=new T.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:carved?min(b,.011):b,bevelOffset:carved?-min(b,.011):-b,bevelSegments:carved?6:2,curveSegments:8})
    soften(geo,carved?.62:.5)
    geo.translate(0,0,-(w-2*b)/2);geo.rotateY(-PI/2);return on(uvScale(geo,7),mat,x)
   },
   // 2.26: a machined or moulded body. Each side is a skin over a core, and the
   // openings listed for a side are real pockets in it with sloped walls.
   body(mat,pts,w,{x=0,r=.0014,deep=.0018,both=[],left=[],right=[],floor=mat}={}){
    kit.side(floor,pts,w-2*deep,x,.0004)
    const t=max(2*r+.0001,deep+r)
    for(const q of [-1,1]){
     const geo=new T.ExtrudeGeometry(opened(pts,[...both,...q<0?left:right]),{depth:t-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:2,curveSegments:6})
     // Shape x is z and shape y is y: turn it to face its side, drawing the
     // right side from behind so both read the same way.
     soften(geo,.5);geo.translate(0,0,r-t)
     if(q<0)geo.rotateY(-PI/2);else{geo.scale(1,1,-1);flip(geo);geo.rotateY(-PI/2)}
     on(geo,mat,x+q*w/2)
     // The corner of each pocket holds shadow and old oil: a fine dark line.
     const P=[],X=x+q*(w/2-deep+.00012)
     for(const h of [...both,...q<0?left:right]){
      let cz=0,cy=0;for(const [a,b] of h){cz+=a/h.length;cy+=b/h.length}
      const inn=h.map(([a,b])=>{const d=Math.hypot(a-cz,b-cy)||1,e=min(.0011,d*.3)/d;return [a+(cz-a)*e,b+(cy-b)*e]})
      for(let i=0;i<h.length;i++){const j=(i+1)%h.length,A=h[i],B=h[j],C=inn[i],D=inn[j],tri=(u,v,w)=>{const f=((v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]))*-q>0?[u,v,w]:[u,w,v];for(const [z,y] of f)P.push(X,y,z)};tri(A,B,C);tri(B,D,C)}
     }
     if(P.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.computeVertexNormals();on(g,'bore')}
    }
   },
   // A flat wall between two points of a cross-section, t thick, from z0 to z1,
   // with openings. Holes are loops of [z, distance up the wall from its middle].
   plate(mat,z0,z1,a,b,t,holes=[],y=0,r=.0005){
    const W=Math.hypot(b[0]-a[0],b[1]-a[1]),u=new V((b[0]-a[0])/W,(b[1]-a[1])/W,0),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
    let X=new V(0,0,1),Z=new V().crossVectors(X,u),s=1;if(Z.x*mid[0]+Z.y*mid[1]<0){X.negate();Z.negate();s=-1}
    const geo=new T.ExtrudeGeometry(opened([[z0*s,-W/2],[z1*s,-W/2],[z1*s,W/2],[z0*s,W/2]],holes.map(h=>h.map(p=>[p[0]*s,p[1]]))),{depth:t-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:1,curveSegments:4})
    soften(geo,.5);geo.translate(0,0,r-t);geo.applyMatrix4(new T.Matrix4().makeBasis(X,u,Z).setPosition(mid[0],mid[1],0));return on(geo,mat,0,y)
   },
   // Knurling, splines and castle nuts: n teeth round an axis.
   gear(mat,R,n,z0,z1,y=0,x=0,cut=.08,axis='z'){
    const l=[],i0=R*(1-cut);for(let i=0;i<n;i++)for(const [f,q] of [[.08,i0],[.3,R],[.7,R],[.92,i0]]){const a=(i+f)/n*TAU;l.push(new T.Vector2(q*cos(a),q*sin(a)))}
    const len=abs(z1-z0),e=min(.0005,len*.2,R*.1),geo=new T.ExtrudeGeometry(new T.Shape(l),{depth:len-2*e,bevelEnabled:true,bevelThickness:e,bevelSize:e,bevelOffset:-e,bevelSegments:1})
    soften(geo,.8);geo.translate(0,0,e-len/2)
    if(axis==='x')geo.rotateY(PI/2);if(axis==='y')geo.rotateX(PI/2)
    const c=(z0+z1)/2;return axis==='z'?on(geo,mat,x,y,c):axis==='x'?on(geo,mat,c,y,x):on(geo,mat,x,c,y)
   },
   // A fluted barrel section: n grooves milled along it.
   flute(mat,r,n,deep,z0,z1,y=0,x=0){
    const l=[],N=n*10;for(let i=0;i<N;i++){const a=i*TAU/N,q=r-deep*max(0,cos(a*n))**2;l.push(new T.Vector2(q*cos(a),q*sin(a)))}
    const len=abs(z1-z0),e=deep*.9,geo=new T.ExtrudeGeometry(new T.Shape(l),{depth:len-2*e,bevelEnabled:true,bevelThickness:e,bevelSize:e*.5,bevelOffset:-e*.5,bevelSegments:1})
    soften(geo,.62);geo.translate(0,0,min(z0,z1)+e);return on(geo,mat,x,y)
   },
   // Part of a pipe wall between two angles, for prongs and split shrouds.
   sector(mat,ri,ro,a0,a1,z0,z1,y=0,x=0,r=.0004){
    if(abs(a1-a0)>TAU-.01){const a=min(z0,z1),b=max(z0,z1),e=min(r,(b-a)*.3,(ro-ri)*.3);return kit.lathe(mat,[[ri,a+e],[ri+e,a],[ro-e,a],[ro,a+e],[ro,b-e],[ro-e,b],[ri+e,b],[ri,b-e],[ri,a+e]],y,x,max(14,min(32,Math.round(ro*1500))))}
    const l=[],N=max(3,Math.ceil(abs(a1-a0)/.16));for(let i=0;i<=N;i++){const a=a0+(a1-a0)*i/N;l.push(new T.Vector2(ro*cos(a),ro*sin(a)))}for(let i=N;i>=0;i--){const a=a0+(a1-a0)*i/N;l.push(new T.Vector2(ri*cos(a),ri*sin(a)))}
    const len=abs(z1-z0),geo=new T.ExtrudeGeometry(new T.Shape(l),{depth:len-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:1})
    soften(geo,.7);geo.translate(0,0,min(z0,z1)+r);return on(geo,mat,x,y)
   },
   // A lens: a shallow dome facing dir (-1 the muzzle, +1 the eye).
   lens(mat,R,z,y,x=0,dir=1,bulge=.2){
    const a=2*Math.atan(bulge),geo=new T.SphereGeometry(R/sin(a),28,7,0,TAU,0,a);geo.translate(0,-R/sin(a)*cos(a),0);geo.rotateX(dir*PI/2);return on(geo,mat,x,y,z)
   },
   // A cross-section given as [x,y] points, run along the barrel.
   run(mat,pts,z0,z1,y=0,r=.002){
    const round=mat==='wood'||mat==='dark'||mat==='scale',line=pts.map(p=>new T.Vector2(p[0],p[1])),s=new T.Shape(round?new T.SplineCurve([...line,line[0]]).getPoints(40).slice(0,-1):line),len=abs(z1-z0)
    const geo=new T.ExtrudeGeometry(s,{depth:len-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:2,curveSegments:10})
    soften(geo,round?.62:.5);geo.translate(0,0,min(z0,z1)+r);if(round){const u=geo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i),u.getX(i))}return on(uvScale(geo,7),mat,0,y)
   },
   // Tubes over 4 mm have their ends broken with a small chamfer that takes the light.
   tube(mat,r,z0,z1,y=0,x=0,r2=r,n=24){
    const a=min(z0,z1),b=max(z0,z1),e=min(.0011,min(r,r2)*.14,(b-a)*.2)
    if(mat!=='bore'&&mat!=='glass'&&!mat.startsWith('glow')&&min(r,r2)>.004&&b-a>.004)return kit.lathe(mat,[[0,a],[r2-e,a],[r2,a+e],[r,b-e],[r-e,b],[0,b]],y,x,n)
    const geo=new T.CylinderGeometry(r2,r,abs(z1-z0),n);geo.rotateX(-PI/2);return on(geo,mat,x,y,(z0+z1)/2)},
   pin(mat,r,w,y,z,x=0,n=14){const geo=new T.CylinderGeometry(r,r,w,n);geo.rotateZ(PI/2);return on(geo,mat,x,y,z)},
   post(mat,r,y0,y1,z,x=0,n=12){return on(new T.CylinderGeometry(r,r,abs(y1-y0),n),mat,x,(y0+y1)/2,z)},
   // Tiny parts (cuts, teeth, dots) are plain boxes: their rounding would not show.
   box(mat,x,y,z,w,h,d,r=.002){return on(r<=.0006?new T.BoxGeometry(w,h,d):new B.RoundedBoxGeometry(w,h,d,min(w,h,d)<.006?1:2,min(r,w*.45,h*.45,d*.45)),mat,x,y,z)},
   wire(mat,pts,r=.0028,n=22){return on(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n,r,7,false),mat)},
   ring(mat,R,r,y,z,x=0){return on(new T.TorusGeometry(R,r,8,24),mat,x,y,z)},
   guard(mat,z0,z1,y,drop){return kit.wire(mat,[[0,y,z0],[0,y-drop*.8,z0+.004],[0,y-drop,(z0+z1)/2],[0,y-drop*.85,z1-.004],[0,y,z1]],.0032)},
   trigger(z,y){return kit.wire('steel',[[0,y,z],[0,y-.013,z-.004],[0,y-.026,z+.001]],.0028,8)},
   // A rail of the usual pattern: a dovetail base and square teeth about a
   // centimetre apart, cut across. yTop is the top face.
   // 2.26: the teeth have the real six-sided section, with broken edges.
   // turn rolls the whole rail round the bore (yTop is then its height off y).
   rail(z0,z1,yTop,x=0,w=.021,mat='blue',turn=0,y=0){
    const len=abs(z1-z0),n=max(1,Math.floor(len/.0101)),h=w/2,base=[[-h*.7,-.0068],[-h*.7,-.0042],[-h*.86,-.0031],[h*.86,-.0031],[h*.7,-.0042],[h*.7,-.0068]],tooth=[[-h*.74,-.0043],[-h,-.0021],[-h,-.0014],[-h*.8,0],[h*.8,0],[h,-.0014],[h,-.0021],[h*.74,-.0043]]
    const cut=(l,d,z,e)=>{const g=new T.ExtrudeGeometry(new T.Shape(l.map(p=>new T.Vector2(p[0],p[1]))),{depth:d-2*e,bevelEnabled:true,bevelThickness:e,bevelSize:e,bevelOffset:-e,bevelSegments:1});g.translate(0,0,z+e);return g}
    const list=[cut(base,len,min(z0,z1),.0003)],one=cut(tooth,.0054,0,.00035)
    for(let i=0;i<n;i++)list.push(one.clone().translate(0,0,min(z0,z1)+.0024+i*(len-.0048-.0054)/max(1,n-1)))
    const g=U.mergeGeometries(list);g.translate(x,yTop,0);if(turn)g.rotateZ(turn);return on(g,mat,0,y)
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
   // A bore or a cup (open at its first point) is seen from inside.
   lathe(mat,prof,y=0,x=0,n=28,inside=mat==='bore'&&prof[0][0]>0){const geo=turned(prof,n,inside);geo.rotateX(PI/2);return on(geo,mat,x,y)},
   // A dark hole: bore, port or vent.
   hole(r,z,y,x=0){return kit.tube('bore',r,z-.0006,z+.004,y,x)}}
  return kit
 }
 // Grip outline raked back, from its top front corner.
 const grip=(z,y,h,w,rake)=>[[z,y],[z+w,y+.004],[z+w+rake*.45,y-h*.45],[z+w+rake+.004,y-h],[z+rake-.004,y-h-.004],[z+rake*.4,y-h*.55]]

 const build={
  // .44 Magnum: six-inch barrel with a full lug, fluted cylinder, walnut grip.
  // 2.26: rounded frame, a crowned muzzle, side plate and screws, checkering.
  4(fit){
   const k=bench(),y=.062,{F,slot,checker}=GunWorks.parts
   k.as('Barrel').lathe('steel',[[.0058,-.2612],[.0088,-.2625],[.0112,-.2605],[.0116,-.258],[.0116,-.05],[0,-.05]],y,0,36);k.lathe('bore',[[.0058,-.2611],[.0053,-.235],[0,-.235]],y,0,24)
   k.side('steel',F([[-.2505,y-.004],[-.05,y-.002],[-.05,y-.031],[-.228,y-.0275],[-.246,y-.0215],[-.2505,y-.014]],.005,4),.0188,0,.0052)
   for(const q of [-1,1])k.side('steel',F([[-.215,y-.0105],[-.075,y-.0095],[-.072,y-.0165],[-.078,y-.0215],[-.21,y-.0195]],.004),.0012,q*.0094,.0005)
   k.lathe('steel',[[0,-.2535],[.0024,-.253],[.0028,-.25],[.0028,-.235],[0,-.235]],y-.017,0,16)
   // Ventilated rib on posts, with a matted top.
   k.run('steel',[[-.0052,-.0016],[-.0056,.0012],[-.0046,.0022],[.0046,.0022],[.0056,.0012],[.0052,-.0016]],-.2585,-.052,y+.0165,.0005);for(let i=0;i<7;i++)k.box('steel',0,y+.0132,-.246+i*.0305,.0062,.006,.0165,.0016)
   for(let i=0;i<34;i++)k.box('bore',0,y+.0188,-.236+i*.0052,.0066,.0003,.0011,.0001)
   k.mark('.44 MAGNUM\nCANOPY ARMS CO.',-.0101,y-.0155,-.145,.066,.0112)
   k.side('steel',F([[-.254,y+.0175],[-.246,y+.0405],[-.2385,y+.0425],[-.2335,y+.0405],[-.2215,y+.0175]],.0016),.0042,0,.0008);k.side('glowRed',F([[-.2375,y+.034],[-.2335,y+.0405],[-.2368,y+.0418],[-.241,y+.0345]],.0006),.003,0,.0004)
   // Frame with the window the cylinder sits in.
   k.as('Frame').side('steel',F([[-.0555,y+.0355],[.044,y+.0355],[.0665,y+.0295],[.0855,y-.002],[.0975,y-.034],[.0965,y-.0445],[.064,y-.0485],[-.0535,y-.0435],[-.0555,y-.03]],.006,4),.0215,0,.0042,[F([[-.043,y+.0285],[.0275,y+.0285],[.0275,y-.0345],[-.043,y-.0345]],.003)])
   k.side('steel',F([[.0305,y+.0285],[.058,y+.0255],[.0795,y-.002],[.0925,y-.0345],[.0885,y-.0425],[.0365,y-.0405],[.0305,y-.032]],.006,4),.0268,0,.0045)
   for(const [z,yy] of [[.0445,y+.0185],[.0545,y-.0325],[.0765,y-.0285]])for(const q of [-1,1])k.screw(q*.0135,yy,z,q,.0026)
   k.side('blue',F([[.044,y+.0065],[.0585,y+.0065],[.0605,y-.0035],[.046,y-.0045]],.0025),.003,-.0145,.001);for(let i=0;i<5;i++)k.box('bore',-.0161,y+.001,.0462+i*.0026,.0004,.0075,.001,.0002)
   k.side('blue',F([[.034,y+.0355],[.0605,y+.0325],[.0605,y+.0425],[.0565,y+.0468],[.0515,y+.0468],[.036,y+.0405]],.0014),.0145,0,.0012);k.box('bore',0,y+.0455,.0545,.0036,.0034,.009,.0002);k.pin('steel',.0022,.0185,y+.0395,.0455,0,12)
   const drum=k.part('drum',0,y-.003,-.008),shape=new T.Shape(),R=.0315
   for(let i=0;i<=144;i++){const a=i*TAU/144,f=max(0,cos(a*6))**2.4,r=R-.0052*f;shape[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))}
   const flutes=new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelThickness:.0035,bevelSize:.0024,bevelOffset:-.0024,bevelSegments:2});soften(flutes,.6);flutes.translate(0,0,-.0355)
   k.into(drum);k.put(flutes,'steel');k.lathe('steel',[[0,.0095],[R-.0002,.0095],[R,.0105],[R,.0335],[R-.0012,.035],[0,.035]],0,0,48);for(let i=0;i<6;i++){const a=(i+.5)*TAU/6;k.box('bore',(R+.0001)*cos(a),(R+.0001)*sin(a),.0225,.0006,.0036,.0065,.0002).rotation.z=a}k.lathe('steel',[[0,.034],[.009,.034],[.0085,.0375],[0,.0378]],0,0,12);k.into()
   // The six cartridges are drawn by ReloadWorks, so they can be fired, ejected and reloaded.
   const hammer=k.part('hammer',0,y-.012,.07);k.into(hammer).side('blue',F([[-.006,0],[.002,.034],[.012,.0405],[.026,.0465],[.0315,.0415],[.021,.034],[.0135,.024],[.012,0]],.002),.0078,0,.0014).position.z=0;for(let i=0;i<5;i++)k.box('bore',0,.0442-i*.0009+.0004,.0215+i*.0021,.0066,.0006,.0008,.0001).rotation.x=.4;k.into()
   k.as('Trigger').guard('steel',-.004,.062,y-.044,.042);k.side('steel',F([[.022,y-.042],[.0315,y-.042],[.0275,y-.054],[.0295,y-.0715],[.0245,y-.0735],[.0215,y-.058]],.0018),.0082,0,.0024)
   // Walnut grip: carved, with finger swells, checkered panels and a medallion.
   k.as('Grip').side('wood',[[.0605,y-.0205],[.0885,y-.0165],[.1015,y-.0335],[.1035,y-.0585],[.1115,y-.086],[.1305,y-.128],[.1385,y-.1495],[.1245,y-.1605],[.0925,y-.158],[.0845,y-.1325],[.0765,y-.1185],[.0745,y-.1015],[.0675,y-.0865],[.0675,y-.0705],[.0585,y-.0505]],.0325,0,.0095)
   k.side('steel',F([[.0905,y-.0165],[.099,y-.0245],[.1065,y-.0585],[.1145,y-.085],[.1345,y-.1285],[.1405,y-.1475],[.1365,y-.1485],[.111,y-.0865],[.1025,y-.0585],[.0955,y-.0305]],.0012),.0105,0,.001)
   for(const q of [-1,1]){checker(k,'dark',q*.0152,y-.106,.0985,.018,.036,q);k.pin('brass',.0062,.0022,y-.0665,.0845,q*.0148,24);k.pin('gold',.0042,.0006,y-.0665,.0845,q*.0161,5)}
   if(fit?.sight)GunWorks.mount(k,fit.sight,{base:y+.0425,z:-.012,rail:[-.052,.026]})
   return k.g
  },
  // Sawed-off: two short barrels, outside hammers, a taped stub of a stock.
  // 2.26: rounded water table, engraved side plates, carved hammers, checkering.
  6(fit){
   const k=bench(),y=.03,{F,slot,checker}=GunWorks.parts,barrels=k.part('barrels',0,y-.018,.02);k.into(barrels)
   for(const s of [-1,1]){k.lathe('blue',[[.0128,-.3508],[.0158,-.3512],[.0164,-.35],[.0166,-.3],[.0178,-.06],[.0178,0],[0,0]],.018,s*.0172,34);k.lathe('bore',[[.0128,-.3506],[.0126,-.3],[0,-.3]],.018,s*.0172,28);k.lathe('steel',[[.0127,-.3513],[.0157,-.3513],[.0157,-.3506],[.0127,-.3506],[.0127,-.3513]],.018,s*.0172,30)}
   k.run('blue',[[-.0048,-.004],[-.0056,.0022],[.0056,.0022],[.0048,-.004]],-.348,.0,.0338,.0006);for(let i=0;i<48;i++)k.box('bore',0,.0361,-.34+i*.0069,.0078,.0003,.0014,.0001)
   k.lathe('brass',[[0,-.0034],[.0016,-.003],[.0027,0],[.0016,.003],[0,.0034]],.0385,0,14).position.z=-.338
   k.run('wood',[[-.0315,.0095],[-.0335,-.004],[-.0275,-.0195],[-.0125,-.0315],[.0125,-.0315],[.0275,-.0195],[.0335,-.004],[.0315,.0095]],-.215,-.035,0,.005)
   for(const s of [-1,1])checker(k,'dark',s*.0316,-.0065,-.125,.115,.0165,s);k.side('blue',F([[-.152,-.03],[-.098,-.03],[-.102,-.0335],[-.148,-.0335]],.0012),.0135,0,.0008);k.pin('steel',.0028,.0675,-.0035,-.0445,0,14)
   k.into()
   k.side('worn',F([[.0145,y+.0255],[.084,y+.0205],[.113,y+.0065],[.13,y-.0165],[.1235,y-.0425],[.11,y-.0465],[.02,y-.0465],[.008,y-.032]],.007,4),.0515,0,.0085)
   for(const s of [-1,1]){
    k.as('Receiver').side('worn',F([[.024,y+.0085],[.088,y+.0055],[.112,y-.0095],[.1155,y-.0265],[.105,y-.0335],[.03,y-.0315],[.022,y-.0205]],.007,4),.0022,s*.0258,.0009)
    // Border line and a small sunburst cut into the plate.
    for(let i=0;i<12;i++){const a=i*TAU/12;k.box('bore',s*.02695,y-.0135+.0062*sin(a),.0455+.0062*cos(a),.0003,.0006,.0042,.0001).rotation.x=-a}k.pin('steel',.0036,.0016,y-.0135,.0455,s*.0268,18);k.box('bore',s*.0277,y-.0135,.0455,.0002,.0006,.0052,.0001)
    k.screw(s*.0272,y-.0245,.0985,s,.0026);k.pin('steel',.0055,.0036,y-.004,.0815,s*.0278,20)
    k.as('Hammers').side('blue',F([[.0755,y-.009],[.0735,y+.006],[.0755,y+.0265],[.066,y+.0335],[.0685,y+.0395],[.0835,y+.0405],[.0955,y+.0495],[.1035,y+.0475],[.1005,y+.0395],[.0895,y+.0285],[.0895,y+.0065],[.0875,y-.009]],.0025),.0078,s*.0222,.0018);for(let i=0;i<4;i++)k.box('bore',s*.0222,y+.0484-i*.0006,.0935+i*.0022,.0066,.0006,.0008,.0001)
   }
   k.as('Receiver').side('steel',F([[.086,y+.0195],[.12,y+.013],[.126,y+.0165],[.1175,y+.0215],[.09,y+.0245]],.002),.0092,0,.0014);for(let i=0;i<4;i++)k.box('bore',0,y+.0216-i*.0006,.1075+i*.0028,.0082,.0005,.0009,.0001)
   k.as('Trigger').guard('blue',.046,.126,y-.044,.036);for(const z of [.07,.09])k.side('steel',F([[z,y-.042],[z+.0065,y-.042],[z+.0035,y-.0525],[z+.0055,y-.0665],[z+.0015,y-.0675],[z-.001,y-.054]],.0014),.0055,z<.08?.004:-.004,.0014)
   k.as('Stock').side('wood',[[.108,y+.0065],[.146,y-.0035],[.176,y-.022],[.2145,y-.074],[.2365,y-.118],[.2125,y-.1345],[.188,y-.124],[.16,y-.082],[.134,y-.054],[.112,y-.0445]],.0365,0,.01)
   // Old friction tape, wound at a slant with its edges showing.
   for(let i=0;i<8;i++){const o=k.box('tape',0,y-.0525-i*.0092,.1685+i*.0071,.0392+.0006*(i%2),.0112,.0505,.0042);o.rotation.x=.92+.05*(i%3-1);o.rotation.z=.05*(i%2?1:-1)}
   if(fit?.sight)GunWorks.mount(k,fit.sight,{base:y+.0325,z:.047,rail:[.016,.082]})
   return k.g
  },
  // Ridge Hammer: belt-fed machine gun with a finned barrel and an ammo box.
  8(fit){
   const k=bench(),y=.042,{F,slot,grip,trigger,pins,selector,stock}=GunWorks.parts,hw=.0255
   // Barrel turned with cooling fins, a funnel flash hider with slots.
   const fins=[[0,-.655]];fins.push([.0105,-.655],[.0115,-.65],[.0115,-.522]);for(let i=0;i<19;i++){const z=-.515+i*.0175;fins.push([.0122,z-.0045],[.0184,z-.0035],[.0188,z-.0022],[.0188,z+.0042],[.0184,z+.0052],[.0122,z+.0062])}fins.push([.0122,-.17],[.0165,-.166],[.0165,-.15],[0,-.15]);k.as('Barrel').lathe('blue',fins,y,0,30)
   k.lathe('blue',[[.0068,-.715],[.0195,-.715],[.0205,-.7125],[.0195,-.695],[.0145,-.655],[.0125,-.64],[0,-.64]],y,0,34);k.lathe('bore',[[.019,-.7148],[.0068,-.68],[0,-.68]],y,0,28);for(let i=0;i<5;i++){const a=i*TAU/5+PI/2,o=k.box('bore',.0165*cos(a),y+.0165*sin(a),-.683,.0042,.0036,.032,.001);o.rotation.z=a}
   k.lathe('blue',[[0,-.505],[.0072,-.505],[.0092,-.5],[.0092,-.1],[0,-.1]],y-.033,0,22);k.side('blue',F([[-.508,y-.043],[-.488,y-.043],[-.486,y+.004],[-.51,y+.004]],.003),.0145,0,.002)
   k.side('blue',F([[-.589,y+.009],[-.581,y+.05],[-.5755,y+.0545],[-.571,y+.0535],[-.558,y+.009]],.0018),.0058,0,.001,[slot(-.5745,y+.026,.0095,.0135,.003)]);k.lathe('blue',[[.0112,-.592],[.0142,-.592],[.015,-.59],[.015,-.557],[.0142,-.555],[.0112,-.555],[.0112,-.592]],y,0,24)
   // Receiver: a riveted box with stamped panels; the left side is open where the belt feeds.
   k.as('Receiver').body('worn',F([[-.16,y+.0225],[-.152,y+.027],[.18,y+.03],[.212,y+.019],[.22,y+.004],[.22,y-.05],[-.152,y-.052],[-.16,y-.045]],.004),hw*2,{r:.0024,deep:.0024,left:[F([[-.075,y+.0085],[.055,y+.0085],[.055,y-.0235],[-.075,y-.0235]],.004),F([[.075,y+.0105],[.195,y+.0125],[.198,y-.0215],[.075,y-.0235]],.005)],right:[F([[-.14,y+.0085],[-.055,y+.0085],[-.055,y-.0235],[-.14,y-.0235]],.005),F([[-.035,y+.0105],[.085,y+.0105],[.085,y-.0155],[-.035,y-.0155]],.004),F([[.105,y+.0105],[.195,y+.0125],[.198,y-.0215],[.105,y-.0235]],.005)]})
   k.box('bore',hw-.0022,y-.0025,.025,.0006,.0235,.116,.0002);k.box('steel',hw-.0014,y-.0025,.035,.0018,.0165,.072,.0008)
   for(const q of [-1,1]){k.box('worn',q*(hw+.0006),y-.0335,.03,.0028,.0052,.372,.0011);for(let i=0;i<11;i++){const o=k.lathe('steel',[[0,0],[.0027,0],[.0025,.0009],[.0013,.0015],[0,.0016]],0,0,14);o.rotation.y=q*PI/2;o.position.set(q*hw,y-.0435,-.143+i*.0345)}}
   k.side('worn',F([[.12,y-.0065],[.152,y-.0065],[.152,y-.0245],[.12,y-.0245]],.003),.0035,-hw-.0002,.001);selector(k,'blue',-hw,y-.0385,.146,-1)
   // Feed cover: a pressed, domed lid with Red Ridge's bands, hinge and latch.
   k.as('Feed cover').run('blue',[[-.0235,0],[-.0235,.0085],[-.0165,.0205],[.0165,.0205],[.0235,.0085],[.0235,0]],-.083,.154,y+.0282,.0028);for(const q of [-1,1])for(let i=0;i<6;i++)k.box('blue',q*.0205,y+.0422,-.055+i*.034,.0055,.0085,.022,.0018).rotation.z=q*.95
   for(const [z,l] of [[.03,.028],[.075,.012]])k.run('red',[[-.0239,0],[-.0239,.0087],[-.0168,.0209],[.0168,.0209],[.0239,.0087],[.0239,0]],z-l/2,z+l/2,y+.0282,.0004)
   k.pin('steel',.0044,.0505,y+.0325,-.087,0,18);k.side('blue',F([[.153,y+.029],[.173,y+.0295],[.17,y+.0425],[.156,y+.0455]],.0025),.026,0,.002);for(let i=0;i<4;i++)k.box('bore',0,y+.0448-i*.0008,.1575+i*.0032,.0225,.0006,.0014,.0002)
   // Tangent rear sight, a rail in front of it.
   k.box('blue',0,y+.0495,-.0105,.0152,.0045,.105,.0008);k.rail(-.062,.041,y+.0585,0,.0205,'blue')
   k.side('blue',F([[.108,y+.0475],[.14,y+.0475],[.14,y+.053],[.134,y+.0705],[.128,y+.0725],[.123,y+.0705],[.108,y+.053]],.0018),.0165,0,.0014,[slot(.1285,y+.0585,.0095,.0085,.0025)]);k.box('bore',0,y+.0715,.1285,.0034,.0048,.009,.0002);k.gear('steel',.0058,16,.0082,.0142,y+.0585,.1285,.1,'x')
   // Carry handle on its pivot.
   k.as('Carry handle').lathe('blue',[[.0112,-.148],[.0185,-.148],[.0195,-.146],[.0195,-.128],[.0185,-.126],[.0112,-.126],[.0112,-.148]],y,0,28)
   k.wire('blue',[[-.012,y+.012,-.137],[-.045,y+.044,-.139],[-.064,y+.0505,-.155],[-.066,y+.051,-.18],[-.066,y+.051,-.27]],.0046,30);k.lathe('black',[[0,-.272],[.0085,-.271],[.0105,-.265],[.0098,-.24],[.0105,-.22],[.0098,-.2],[.0105,-.178],[.0085,-.172],[0,-.171]],y+.051,-.066,24);for(let i=0;i<5;i++)k.sector('black',.0098,.0113,0,TAU,-.252+i*.0155,-.2475+i*.0155,y+.051,-.066,.0006)
   // Belt climbing out of the box into the feed tray.
   const belt=k.part('belt');k.into(belt)
   for(let i=0;i<13;i++){const u=i/12,a=u*1.5,x=-.026-.04*sin(a),q=y+.014-.095*(1-cos(a))*1.25-.02*u;const r=k.tube('brass',.0054,-.03,.03,q,x);k.tube('steel',.0036,-.048,-.03,q,x,.0012);k.box('black',x,q,.004,.0118,.0028,.011,.001)}
   k.into()
   {const mg=k.part('mag');k.into(mg);k.as('Ammo box').box('worn',-.03,y-.122,-.004,.094,.094,.116,.006);k.box('red',-.03,y-.094,-.0625,.07,.02,.003,.001);k.box('black',-.03,y-.072,-.004,.098,.009,.12,.003);k.into();k.g.userData.magKind='beltbox'}
   // Folded bipod: a pivot yoke, two-stage legs, rubber feet.
   k.as('Bipod').side('worn',F([[-.571,y-.021],[-.541,y-.021],[-.545,y-.006],[-.567,y-.006]],.003),.036,0,.0024)
   for(const s of [-1,1]){const at=(o)=>{o.position.set(s*.0205,y-.0285,-.545);o.rotation.x=.062;o.rotation.y=s*-.006;return o};at(k.lathe('worn',[[0,-.006],[.0062,-.006],[.0062,.155],[.005,.158],[0,.158]],0,0,18));at(k.lathe('steel',[[0,.155],[.0042,.155],[.0042,.285],[0,.285]],0,0,16));at(k.lathe('rubber',[[0,.282],[.006,.282],[.0085,.288],[.0085,.299],[.006,.303],[0,.303]],0,0,20))}
   k.as('Handguard').side('black',F([[-.292,y-.024],[-.162,y-.024],[-.162,y-.058],[-.285,y-.051]],.006,4),.048,0,.007);for(let i=0;i<7;i++)k.box('black',0,y-.0555+i*.0009,-.277+i*.0158,.044,.0045,.0085,.0018).rotation.x=-.06
   k.as('Trigger');trigger(k,y-.0085,'blue');k.as('Grip');grip(k,y-.0085,'black');k.as('Receiver').box('worn',0,y-.049,.12,.03,.008,.13,.002)
   // Deep fixed stock with its red panel, hinged shoulder rest and pad.
   k.as('Stock').side('black',F([[.216,y+.019],[.3,y+.0165],[.316,y+.03],[.428,y+.025],[.434,y-.104],[.426,y-.1115],[.396,y-.1115],[.316,y-.036],[.216,y-.0455]],.006,4),.0355,0,.0072,[slot(.378,y-.063,.046,.014,.0068,-.95)])
   for(const q of [-1,1]){k.side('red',F([[.336,y+.0055],[.418,y+.0015],[.419,y-.0165],[.336,y-.0125]],.004),.0022,q*.0179,.0008);for(let i=0;i<4;i++)k.box('bore',q*.0191,y-.0055,.349+i*.0185,.0003,.0125,.0022,.0002);k.gear('steel',.0062,24,q*.0162,q*.0193,y-.086,.413,.05,'x')}
   k.side('rubber',[[.434,y+.0265],[.447,y+.0255],...Array.from({length:12},(_,i)=>[[.4495,y+.018-i*.0102],[.4495,y+.012-i*.0102],[.447,y+.0112-i*.0102],[.447,y+.009-i*.0102]]).flat(),[.449,y-.1085],[.447,y-.1115],[.438,y-.1115]],.0365,0,.0024);k.side('steel',F([[.436,y+.027],[.452,y+.027],[.4545,y+.031],[.436,y+.0315]],.0015),.03,0,.001)
   if(fit?.sight)GunWorks.mount(k,fit.sight,{base:y+.0585,z:-.012})
   return k.g
  },
  // Midas: an oversized gold automatic. Triangular slide, ivory grips.
  // 2.26: chamfered slide with an open port, a crowned barrel, engraved panels,
  // checkered ivory round a ruby star.
  10(fit){
   const k=bench(),y=.062,{F,slot,checker}=GunWorks.parts
   k.as('Frame').side('gold',F([[-.224,y-.0125],[.094,y-.0125],[.1015,y-.022],[.098,y-.034],[.07,y-.0415],[-.03,y-.0455],[-.192,y-.037],[-.224,y-.027]],.004),.0285,0,.0042)
   for(const s of [-1,1]){k.side('gold',F([[-.2,y-.0195],[-.045,y-.0205],[-.038,y-.0275],[-.045,y-.0365],[-.185,y-.0305],[-.2,y-.027]],.004),.0014,s*.0144,.0006);for(let i=0;i<9;i++)k.box('bore',s*.0152,y-.0262,-.18+i*.0155,.0003,.0006,.0085,.0001).rotation.x=.6*(i%2?1:-1);k.box('bore',s*.0144,y-.0128,-.06,.0004,.0008,.3,.0001)}
   const slide=k.part('slide');k.into(slide)
   const sec=(d=0)=>[[-.0158+d,-.012],[-.0165+d,.0055],[-.0148+d,.0105],[-.0085+d*.5,.0245-d],[-.0072,.026-d],[.0072,.026-d],[.0085-d*.5,.0245-d],[.0148-d,.0105],[.0165-d,.0055],[.0158-d,-.012]]
   k.run('gold',sec(),-.085,-.038,y,.0018);k.run('gold',[[-.0158,-.012],[-.0165,.0055],[-.0148,.0105],[-.0085,.0245],[-.0072,.026],[-.0052,.026],[-.0052,.0098],[.0098,.0098],[.0098,.0045],[.0163,.0045],[.0158,-.012]],-.0385,.0165,y,.0002);k.run('gold',sec(),.016,.052,y,.0012);k.run('gold',sec(.001),.0515,.0955,y,.0004);k.run('gold',sec(),.095,.1045,y,.0018)
   k.box('bore',.0022,y+.01,-.011,.0145,.0005,.054,.0001);for(const q of [-1,1]){for(let i=0;i<9;i++)k.side('gold',[[.0535+i*.0046,y-.0105],[.0561+i*.0046,y-.0105],[.0561+i*.0046,y+.0052],[.0535+i*.0046,y+.0052]],.0016,q*.0154,.0005);k.box('bore',q*.0165,y-.0078,-.02,.0003,.0006,.112,.0001)}
   k.side('black',F([[.078,y+.0248],[.0935,y+.0248],[.0935,y+.0345],[.0835,y+.0355],[.078,y+.031]],.0014),.0205,0,.0012);k.box('bore',0,y+.0338,.086,.0036,.0042,.017,.0002);for(const s of [-1,1])k.box('glowGreen',s*.0062,y+.0315,.0938,.0024,.0024,.0008,.0003);k.side('gold',F([[.021,y+.0065],[.04,y+.0055],[.04,y+.0092],[.021,y+.0105]],.001),.0014,.0166,.0004);k.into()
   // Fixed barrel, triangular like the slide, vented on top, crowned.
   k.as('Barrel').run('gold',[[-.0145,-.012],[-.0152,.0052],[-.0136,.01],[-.0078,.0225],[-.0066,.024],[.0066,.024],[.0078,.0225],[.0136,.01],[.0152,.0052],[.0145,-.012]],-.262,-.0862,y,.0024)
   k.run('steel',[[-.005,.0],[-.005,.0132],[-.0035,.015],[.009,.015],[.0098,.0132],[.0098,.0]],-.0375,.0155,y+.0025,.0012)
   for(let i=0;i<9;i++)k.box('bore',0,y+.0239,-.236+i*.0165,.0082,.0006,.0082,.0002)
   k.lathe('steel',[[.0088,-.2632],[.0115,-.2632],[.0122,-.2622],[.0122,-.258],[0,-.258]],y+.003,0,30);k.lathe('bore',[[.0088,-.2631],[.0084,-.23],[0,-.23]],y+.003,0,26)
   for(const s of [-1,1])k.mark('MIDAS  .50',s*.0154,y-.002,-.175,.062,.0105,s)
   k.side('gold',F([[-.2555,y+.0235],[-.249,y+.0385],[-.2425,y+.0412],[-.238,y+.0398],[-.2245,y+.0235]],.0015),.0048,0,.0009);k.box('glowGreen',0,y+.0378,-.2388,.0026,.0026,.0012,.0004)
   k.as('Frame').side('gold',F([[-.0205,y-.038],[.0645,y-.036],[.0665,y-.056],[.0575,y-.0765],[.0485,y-.0835],[-.0035,y-.0835],[-.0145,y-.0765],[-.0205,y-.058]],.007,4),.0128,0,.0028,[F([[-.0125,y-.0435],[.0555,y-.0415],[.0565,y-.0565],[.0495,y-.0705],[.0445,y-.0755],[.0005,y-.0755],[-.0075,y-.0695],[-.0125,y-.0565]],.006,4)])
   k.as('Trigger').side('steel',F([[.0235,y-.04],[.034,y-.04],[.031,y-.052],[.0335,y-.0665],[.028,y-.0685],[.0245,y-.0555]],.0016),.0082,0,.0018);for(let i=0;i<3;i++)k.pin('bore',.0013,.0084,y-.0475-i*.0055,.0288+i*.0002,0,10)
   k.as('Frame').side('gold',F([[.055,y-.034],[.0985,y-.029],[.1135,y-.0335],[.1075,y-.0425],[.1075,y-.0595],[.1245,y-.1425],[.12,y-.1485],[.0815,y-.1505],[.0765,y-.1385],[.066,y-.0905]],.004,3),.0258,0,.0055)
   for(const s of [-1,1]){
    k.as('Grips').side('ivory',F([[.0655,y-.05],[.0955,y-.0475],[.1045,y-.076],[.1165,y-.134],[.0852,y-.1392],[.0742,y-.09]],.005,3),.0058,s*.0143,.0022);checker(k,'ivory',s*.0171,y-.118,.0985,.0185,.026,s);checker(k,'ivory',s*.0171,y-.0665,.0855,.0165,.018,s)
    k.pin('gold',.0092,.0026,y-.0915,.0935,s*.0174,28);k.gear('red',.0062,5,s*.0182,s*.0196,y-.0915,.0935,.55,'x');for(const [z,yy] of [[.0795,y-.0555],[.1025,y-.1315]])k.screw(s*.0174,yy,z,s,.0022)
    k.as('Safety').side('black',F([[.052,y-.016],[.079,y-.0155],[.081,y-.0205],[.066,y-.0235],[.052,y-.0215]],.0015),.0028,s*.0148,.0009)
   }
   {const mg=k.part('mag');k.into(mg);k.side('steel',[[.066,y-.036],[.094,y-.036],[.113,y-.142],[.083,y-.146]],.017,0,.0015);k.side('gold',F([[.0765,y-.1455],[.1265,y-.1425],[.129,y-.1495],[.0775,y-.1535]],.002),.0292,0,.0024);k.into();k.g.userData.magKind='grip'}
   k.as('Hammer').side('black',F([[.0915,y-.004],[.1045,y+.0165],[.1155,y+.0205],[.1185,y+.0155],[.111,y+.0085],[.1035,y-.0055]],.0018),.0082,0,.0014);for(let i=0;i<4;i++)k.box('bore',0,y+.0196-i*.0009,.1085+i*.0023,.0068,.0006,.0008,.0001)
   if(fit?.sight)GunWorks.pistolSight(k,fit.sight,y,.0165,.0085)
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
 for(const i of [16,17,36,37,41])build[i]=fit=>typeof GunWorks!=='undefined'?GunWorks.sidearm(bench(),{...modernSide[i],...fit}):old[i]()
 const longSpecs={
  5:{},7:{},9:{},12:{},13:{},14:{},15:{},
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
  34:{/* shelved: Stormcaller */m:'obsidian',f:'ceramic',a:'glowStorm',len:.66,hand:-.44,mag:'box',stock:'skeleton',top:'reflex',tip:'coil',glow:1},
  35:{m:'obsidian',f:'obsidian',a:'glowVoid',len:.5,hand:-.3,mag:'core',stock:'solid',top:'reflex',tip:'maw',bore:2.1,wide:1.35,glow:1},
  38:{m:'worn',f:'tape',a:'brass',len:.32,hand:-.2,mag:'stick',stock:'wire',top:'irons',tip:'brake'},
  39:{m:'blue',f:'wood',a:'steel',len:.6,hand:-.44,mag:'none',stock:'wood',top:'irons',tip:'spear',bore:1.5},
  40:{m:'black',f:'jacket',a:'glowAmber',len:.34,hand:-.22,mag:'stick',stock:'wire',top:'reflex',tip:'brake',glow:1},
  42:{m:'blue',f:'dark',a:'glowOrange',len:.62,hand:-.4,mag:'drum',stock:'wood',top:'irons',tip:'fat',bore:1.2,wide:1.15,bipod:1,glow:1},
  45:{m:'obsidian',f:'brass',a:'glowAmber',len:.36,hand:-.22,mag:'curve',stock:'wire',top:'reflex',tip:'lantern',glow:1},
  47:{m:'obsidian',f:'scale',a:'glowMythic',len:.5,hand:-.34,mag:'tube',stock:'solid',top:'irons',tip:'triple',bore:1.3,glow:1},
  48:{m:'obsidian',f:'gold',a:'glowStorm',len:.78,hand:-.46,mag:'box',stock:'skeleton',top:'scope',tip:'crown',bipod:1,knob:1,glow:1},
  49:{m:'obsidian',f:'ceramic',a:'glowStar',len:.5,hand:-.3,mag:'core',stock:'solid',top:'reflex',tip:'star',bore:1.8,wide:1.3,glow:1}}
 // 2.24: built as modern firearms by GunWorks (gunWorks.js); the old bench stays
 // for anything GunWorks has no spec for.
 // The full parts list of a gun on GunWorks, as the game hands it out.
 const homeSight=Object.fromEntries(Object.entries(gunHold).map(([i,h])=>[i,h.sight]))
 const specOf=i=>i===0?GunWorks.AR07:i===1?issuedSide:i===2?{...smgSpec,sightAt:.1}:i===3?{...sniperSpec,...GunWorks.specs[3]}:modernSide[i]||{...longSpecs[i],...GunWorks.specs[i],name:gunCards[i].name,holdZ:gunHold[i]?.l?.[2],sightAt:homeSight[i]}
 for(const [i,s] of Object.entries(longSpecs))if(gunCards[i])build[i]=fit=>typeof GunWorks!=='undefined'&&GunWorks.specs[i]?GunWorks.build(bench(),{...specOf(i),...fit}):longGun({...s,name:gunCards[i].name})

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
 // How each issued gun is built. The found ones are in `build`.
 const issuedBuild={1:fit=>typeof GunWorks!=='undefined'?GunWorks.sidearm(bench(),{...issuedSide,...fit}):pistol(),
  2:fit=>GunWorks.build(bench(),{...smgSpec,...fit}),
  3:fit=>typeof GunWorks!=='undefined'?GunWorks.build(bench(),{...sniperSpec,...GunWorks.specs[3],...fit}):longGun(sniperSpec)}
 function prepare(){
  for(const i of gunIds)if(i>=FIRST){const g=bake(build[i]());g.name=gunCards[i].name;g.visible=false;viewRig.add(g);viewModels[i]=g}
  if(viewModels[3]){viewModels[3].removeFromParent();const g=bake(issuedBuild[3]());g.name=gunCards[3].name;viewRig.add(g);viewModels[3]=g}
  if(viewModels[1]){viewModels[1].removeFromParent();const g=bake(issuedBuild[1]());g.name='Pistol';viewRig.add(g);viewModels[1]=g}
  // 2.25: the issued SMG on GunWorks too, so its magazine can come out. The
  // old optic frame (compactFrame) stays on top as its sight.
  if(viewModels[2]&&typeof GunWorks!=='undefined'){viewModels[2].removeFromParent();const g=bake(issuedBuild[2]());g.name='SMG';g.position.set(0,-.012,.03);viewRig.add(g);viewModels[2]=g}
  if(typeof ReloadWorks!=='undefined')ReloadWorks.prepare()
 }
 // A gun built with other parts on it. `fit` is GunParts' plan for it: spec,
 // paint and warp, as above. Every mesh is named after the part it belongs to.
 const inv=new T.Matrix4()
 function craft(i,fit,bare){
  piecing=[];fitting=fit||null
  let g
  try{
   g=i?(build[i]||issuedBuild[i])(fit?.spec):bare?GunWorks.build(bench(),{...GunWorks.AR07,...fit?.spec}):GunWorks.issued(new T.Group(),fit?.spec)
   for(const name of piecing)name()
   if(fit?.drop?.size){const l=[];g.traverse(o=>{if(o.isMesh&&fit.drop.has(o.userData.part||'Receiver'))l.push(o)});for(const o of l)o.removeFromParent()}
   if(fit?.drum)g.userData.drumAt=fit.drum
   if(fit?.warp){
    g.updateMatrixWorld(true)
    const list=[];g.traverse(o=>{const w=o.isMesh&&fit.warp[o.userData.part||'Receiver'];if(w)list.push([o,w])})
    // Sizes change in the gun's own frame, whatever group the mesh hangs in.
    const home=new T.Matrix4().copy(g.matrixWorld).invert()
    for(const [o,w] of list){
     const up=new T.Matrix4().multiplyMatrices(home,o.parent.matrixWorld);o.updateMatrix()
     o.geometry=o.geometry.clone().applyMatrix4(inv.copy(up).invert().multiply(w).multiply(up).multiply(o.matrix))
     o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1)
    }
   }
  }finally{piecing=null;fitting=null}
  return g
 }
 // The same with its rigid parts merged, ready for the hands. The AR-07's own
 // holo sight is not part of its body: it stays in the close-up rig.
 function custom(i,fit){
  const g=bake(craft(i,fit,true))
  g.name=i===1?'Pistol':i===2?'SMG':i?gunCards[i].name:'AR-07 body'
  if(i===2)g.position.set(0,-.012,.03)
  if(!i){g.userData.modern=true;g.position.set(0,.008-.036,-.124)}
  return g
 }
 // The AR-07 for somebody else's hands: one body, sight and all, in the frame
 // the found guns use.
 function worldRifle(fit){
  const g=craft(0,fit),by=new Map(),out=new T.Group();g.updateMatrixWorld(true)
  g.traverse(o=>{
   if(!o.isMesh)return
   const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)
   for(const n in geo.attributes)if(!['position','normal','uv'].includes(n))geo.deleteAttribute(n)
   if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(geo)
   for(let p=o.parent;p;p=p.parent)if(p.userData.laser)out.userData.laser=[p.userData.laser[0],p.userData.laser[1],p.userData.laser[2]]
  })
  for(const [mat,list] of by){const o=mesh(out,U.mergeGeometries(list),worldPaint(mat),0,.028,.124);o.castShadow=true}
  return out
 }
 // The same gun, built again with every part kept apart by name: a Map of name
 // to group, all in the gun's own frame. The Loadout screen takes it to bits.
 function pieces(i,fit){
  const g=craft(i,fit)
  // The SMG's sight is a copy of the rifle's, put on in viewProps.js.
  if(i===2&&typeof compactFrame!=='undefined'&&compactFrame&&!fit?.spec?.top){const o=compactFrame.clone();o.position.sub(new V(0,-.012,.03));o.visible=true;o.traverse(m=>{m.userData={...m.userData,part:'Holo sight'}});for(const m of [...o.children])if(m.renderOrder===4)m.removeFromParent();g.add(o)}
  g.updateMatrixWorld(true)
  const sets=new Map(),out=new Map()
  g.traverse(o=>{
   if(!o.isMesh)return
   const name=o.userData.part||'Receiver',geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)
   for(const n in geo.attributes)if(!['position','normal','uv'].includes(n))geo.deleteAttribute(n)
   if(!sets.has(name))sets.set(name,new Map());const by=sets.get(name)
   if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(geo)
  })
  for(const [name,by] of sets){
   const p=new T.Group();p.name=name
   for(const [mat,list] of by)mesh(p,U.mergeGeometries(list),worldPaint(mat))
   out.set(name,p)
  }
  return out
 }
 // A copy for the world: in a crate, or in a partner's hands. Its materials are
 // its own, because the first-person layer has different lights.
 const copies=new Map(),paints=new Map()
 function worldPaint(m){
  if(!paints.has(m)){const c=m.clone();if(!m.isMeshBasicMaterial){c.envMap=null;c.envMapIntensity=1}c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;paints.set(m,c)}
  return paints.get(m)
 }
 function worldModel(i,src=viewModels[i]){
  if(!copies.has(src)){
   const hold=group(new T.Group())
   const o=src.clone();o.visible=true;hold.add(o)
   o.traverse(m=>{if(m.isMesh){if(m.userData.gunsmith){m.visible=false;return}m.material=worldPaint(m.material);m.castShadow=true;m.frustumCulled=true}})
   copies.set(src,hold)
  }
  const c=copies.get(src).clone();c.visible=true;return c
 }

 // ---------- moving parts, driven from the same timers as the shot and reload
 // The issued AR-07 hangs in its own rig but has the same working parts.
 let issuedBody=null
 function issued(){issuedBody??=rig?.children.find(o=>o.name==='AR-07 body');const u=issuedBody?.userData;if(u&&typeof GunMotion!=='undefined')GunMotion.parts(0,u)}
 function frame(i,cycle){
  const g=viewModels[i],u=g?.userData
  if(!u)return
  const wait=gunWait[i],t=fireWait>0?1-fireWait/wait:1
  const bump=sin(PI*clamp(t/.5))
  const set=(p,x=0,y=0,z=0)=>p.position.copy(p.userData.home.p).add(new V(x,y,z))
  if(u.pump){const p=sin(PI*clamp((t-.3)/.52));set(u.pump,0,0,.085*max(p,cycle>0?sin(PI*clamp((cycle-.78)/.18)):0))}
  if(u.slide)set(u.slide,0,0,.05*(ammo===0&&i===propIndex&&!reload?1:sin(PI*clamp(t/.45))))
  if(u.bolt)set(u.bolt,0,0,.05*max(bump,cycle>0?sin(PI*clamp((cycle-.8)/.14)):0))
  if(typeof GunMotion!=='undefined')GunMotion.parts(i,u)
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
 return {issued,reissue(){issuedBody=null},has,list,give,arm,missing,bars,stats,details,foundTitle,prepare,worldModel,frame,showCard,step,reset,save,load,story,bench,materials,bake,pieces,custom,worldRifle,specOf,homeSight,forget:src=>copies.delete(src),
  get owned(){return [...owned]}}
})()

// One pull of a shotgun is several rays. The wounds land one by one here; for
// a guest they are added up per target, so the host gets one message each.
const gunPellets={5:[8,.034],6:[12,.07],12:[10,.05],26:[8,.04],47:[8,.05]}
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
}
const validGun=w=>Number.isInteger(w)&&w>=0&&!!gunCards[w]
const validPellets=c=>c===undefined||Number.isInteger(c)&&c>0&&c<=40
