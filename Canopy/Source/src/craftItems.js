// Field supplies added after 2.4.0. Names, recipes and models only. The rules
// that run during play live in fieldcraft.js. Story Mode never stocks these.
Object.assign(kitNames,{herb:'Healing leaves',poultice:'Herbal poultice',adrenaline:'Adrenaline shot',trauma:'Trauma kit',coffee:'Coffee tin',
 line:'Fishing line',fish:'River fish',cloak:'Leaf cloak',smoke:'Smoke canister',alarm:'Wind-up alarm clock',snare:'Snare',barricade:'Log barricade',
 spray:'Bear spray',spyglass:'Binoculars',flare:'Flare',patch:'Vest patch kit'})
Object.assign(kitInfo,{
 herb:['Two bundles make a poultice. Grows along the trails.'],
 poultice:['Restores 20 health. Craft from 2 healing leaves.','Use'],
 adrenaline:['Nonstop sprint burst for 20 seconds.','Inject'],
 trauma:['Restores all health. Revives a teammate at full health.','Use'],
 coffee:['Brew beside a campfire. Slows hunger for 4 minutes.','Brew'],
 line:['Cast into the river and pull when the float dips.'],
 fish:['Cook at a campfire for two servings.'],
 cloak:['Patrols must get closer to spot you. Firing gives you away.','Wear'],
 smoke:['Throw it. Blocks patrol sight for 10 seconds.'],
 alarm:['Throw it. Patrols walk over to check the ringing.'],
 snare:['Catches game while you are away. Craft from 1 firewood and 1 leaves.'],
 barricade:['Waist-high cover that can be broken. Craft from 3 firewood.'],
 spray:['Drives bears off and breaks their hold.'],
 spyglass:['Zoom in. Patrols and bears you watch are marked for the team.'],
 flare:['Throw it. Burns for 45 seconds and marks the spot for your teammate.'],
 patch:['Restores 35 protection to a vest you are wearing.','Repair']})
const craftKinds=new Set(['herb','poultice','adrenaline','trauma','coffee','line','fish','cloak','smoke','alarm','snare','barricade','spray','spyglass','flare','patch'])
const craftRecipes={poultice:{herb:2},snare:{wood:1,herb:1},barricade:{wood:3}}
const craftThrown=['smoke','alarm','flare'],craftBuilt=['snare','barricade']
const craftPortion={spray:2,flare:2}
const craftWide=['trauma','cloak','snare','barricade','patch','line']
const craftUseTime={spray:.62,snare:.66,barricade:.66,coffee:2.26}
for(let k of craftKinds)stock[k]=0
Object.assign(packAngles,{herb:[.5,.3,0],poultice:[.75,.4,0],adrenaline:[.5,.35,.5],trauma:[.8,.3,0],coffee:[.28,-.1,.08],line:[.6,.5,0],fish:[.5,.2,.35],
 cloak:[.8,.3,0],smoke:[.25,.2,.3],alarm:[.12,-.3,0],snare:[.85,.3,0],barricade:[.3,.5,0],spray:[.22,.3,.16],spyglass:[.9,.45,0],flare:[.3,.2,.75],patch:[.9,.25,0]})
// Flat symbols for the quick slots until the pack renders its thumbnails.
Object.assign(packIcons,{
 herb:'<path d="M40 74V30M40 52Q16 52 14 28Q38 30 40 52Q42 24 66 18Q68 46 40 52" fill="#7da150" stroke="#3c5a2b" stroke-width="3"/>',
 poultice:'<ellipse cx="40" cy="44" rx="30" ry="22" fill="#6f934a"/><path d="M12 40H68M40 22V66" stroke="#d8c08d" stroke-width="5"/>',
 adrenaline:'<rect x="30" y="18" width="20" height="44" rx="5" fill="#d9d8c8"/><rect x="28" y="8" width="24" height="14" rx="4" fill="#e7782f"/><path d="M40 62V75" stroke="#9aa39f" stroke-width="4"/>',
 trauma:'<rect x="8" y="20" width="64" height="46" rx="7" fill="#a8352a"/><path d="M34 30H46V38H54V48H46V56H34V48H26V38H34Z" fill="#f3ecd6"/>',
 coffee:'<rect x="18" y="14" width="44" height="56" rx="6" fill="#5b3a26"/><rect x="18" y="30" width="44" height="22" fill="#e5cf9e"/><ellipse cx="40" cy="41" rx="8" ry="6" fill="#5b3a26"/>',
 line:'<rect x="22" y="12" width="36" height="10" fill="#a9794b"/><rect x="26" y="22" width="28" height="36" fill="#dad7c2"/><rect x="22" y="58" width="36" height="10" fill="#a9794b"/>',
 fish:'<path d="M8 40Q30 14 56 38L74 22V58L56 44Q30 66 8 40Z" fill="#7f9a95"/><circle cx="22" cy="37" r="3" fill="#16211f"/>',
 cloak:'<path d="M40 8Q70 24 68 72H12Q10 24 40 8Z" fill="#55743a"/><path d="M40 12V70M24 34L40 46L58 32M20 54L40 62L62 52" stroke="#93ab5f" stroke-width="4" fill="none"/>',
 smoke:'<rect x="26" y="22" width="28" height="50" rx="4" fill="#6c7467"/><rect x="26" y="40" width="28" height="9" fill="#e9e5d3"/><rect x="33" y="10" width="14" height="12" fill="#3e453f"/>',
 alarm:'<circle cx="40" cy="46" r="25" fill="#e9dfbf" stroke="#b5482f" stroke-width="7"/><path d="M40 46V30M40 46L52 52" stroke="#2d2a22" stroke-width="4"/><circle cx="23" cy="17" r="9" fill="#c9a24a"/><circle cx="57" cy="17" r="9" fill="#c9a24a"/>',
 snare:'<circle cx="42" cy="46" r="21" fill="none" stroke="#c7a873" stroke-width="6"/><path d="M14 72L22 10" stroke="#8a6440" stroke-width="7"/><path d="M22 14Q44 8 44 25" fill="none" stroke="#c7a873" stroke-width="5"/>',
 barricade:'<path d="M6 30H74M6 46H74M6 62H74" stroke="#a9794b" stroke-width="11"/><path d="M20 14L32 74M60 14L48 74" stroke="#7c5736" stroke-width="8"/>',
 spray:'<rect x="26" y="24" width="28" height="48" rx="5" fill="#df7a2c"/><rect x="26" y="42" width="28" height="14" fill="#241f1b"/><path d="M32 24V12H52L48 24Z" fill="#33332e"/>',
 spyglass:'<rect x="10" y="22" width="25" height="44" rx="6" fill="#3f4738"/><rect x="45" y="22" width="25" height="44" rx="6" fill="#3f4738"/><rect x="33" y="30" width="14" height="13" fill="#5d664f"/><ellipse cx="22" cy="64" rx="9" ry="5" fill="#8fc2c9"/><ellipse cx="58" cy="64" rx="9" ry="5" fill="#8fc2c9"/>',
 flare:'<rect x="32" y="28" width="16" height="46" rx="3" fill="#c5402a"/><path d="M40 4L46 16L56 14L49 26H31L24 14L34 16Z" fill="#ffd06a"/>',
 patch:'<rect x="12" y="16" width="50" height="50" rx="4" fill="#77775a"/><rect x="18" y="22" width="38" height="38" fill="none" stroke="#ded4ab" stroke-width="3" stroke-dasharray="6 4"/><path d="M48 70L74 34" stroke="#c9cfc9" stroke-width="4"/>'
})

const craftParts=new Map()
function craftLabel(text,base,ink,w=256,h=96){
 return canvasTex(w,h,(q,W,H)=>{
  q.fillStyle=base;q.fillRect(0,0,W,H)
  q.fillStyle=ink;q.font='bold '+Math.round(H*.56)+'px Barlow, Arial';q.textAlign='center';q.textBaseline='middle';q.fillText(text,W/2,H*.53,W*.86)
  for(let i=0;i<900;i++){q.fillStyle=i%2?'#ffffff16':'#00000022';q.fillRect(i*43%W,(i*117+27*sin(i*.77)+H)%H,1+i%5,2)}
 })
}
function craftLeaf(g,m,x,y,z,len,wide,turn,tip){
 let leaf=group(g,x,y,z);leaf.rotation.set(0,turn,0)
 let blade=ell(leaf,m,0,sin(tip)*len*.5,cos(tip)*len*.5,wide,.004,len*.5)
 blade.rotation.x=-tip
 return leaf
}
// Merge by material. Every pickup, thumbnail and hand model shares one mesh set.
function craftMerge(root){
 root.updateMatrixWorld(true)
 let sets=new Map(),old=[...root.children]
 root.traverse(o=>{
  if(!o.isMesh)return
  let m=o.geometry.clone().applyMatrix4(o.matrixWorld)
  if(!sets.has(o.material))sets.set(o.material,[])
  sets.get(o.material).push(m)
 })
 for(let o of old)root.remove(o)
 for(let [mat,parts] of sets){let o=mesh(root,merge(parts),mat);o.receiveShadow=true}
 return root
}
function craftModel(kind){
 if(craftParts.has(kind))return craftParts.get(kind).clone()
 let g=new T.Group()
 const cyl=(m,x,y,z,r,h,r2=r,n=24)=>mesh(g,new T.CylinderGeometry(r2,r,h,n),m,x,y,z)
 const ring=(m,x,y,z,r,t)=>mesh(g,new T.TorusGeometry(r,t,8,28),m,x,y,z)
 const metal=std(0x9da49f,{metalness:.55,roughness:.36,map:fabric}),gun=std(0x30362f,{map:fabric,metalness:.3,roughness:.5}),
  cloth=std(0x75754f,{map:fabric,roughness:.92}),rope=std(0xc2a36c,{map:fabric,roughness:.95}),
  green=std(0x5f8a3c,{map:fabric,roughness:.8,side:T.DoubleSide}),deep=std(0x3f6531,{map:fabric,roughness:.85,side:T.DoubleSide}),
  timber=std(0x9a7248,{map:maps.wooden_rough_planks_diff_1k,roughness:.86})
 if(kind==='herb'){
  for(let i=0;i<9;i++)craftLeaf(g,i%3?green:deep,0,.02+.012*i,0,.17-.006*i,.036,i*2.4,.35+.1*(i%4))
  for(let i=0;i<5;i++){
   let a=i*2.4,x=.055*cos(a),z=.055*sin(a)
   tube(g,deep,new V(0,.01,0),new V(x,.19+.02*i,z),.004,.003)
   ell(g,std(0xffd94f,{roughness:.55,emissive:0x6b4a00,emissiveIntensity:.5}),x,.196+.02*i,z,.019,.013,.019)
  }
 }else if(kind==='poultice'){
  ell(g,green,0,.034,0,.083,.034,.062)
  for(let i=0;i<6;i++)craftLeaf(g,i%2?deep:green,.05*cos(i*1.05),.034+.02*(i%2),.034*sin(i*1.05),.07,.024,i*1.05+1.2,.2)
  for(let s of [-.026,.026]){let t=ring(rope,s,.034,0,.052,.004);t.rotation.y=PI/2;t.scale.y=.74}
  box(g,rope,0,.07,0,.034,.01,.02,.003)
 }else if(kind==='adrenaline'){
  let body=cyl(std(0xe2e0cf,{map:fabric,roughness:.5}),0,.022,0,.021,.13);body.rotation.z=PI/2
  let cap=cyl(std(0xe96d22,{roughness:.45}),-.084,.022,0,.0225,.042);cap.rotation.z=PI/2
  let end=cyl(gun,.076,.022,0,.017,.026);end.rotation.z=PI/2
  let tag=mesh(g,new T.CylinderGeometry(.0214,.0214,.07,24,1,true),std(0xffffff,{map:craftLabel('ADRENALINE','#d9b63a','#2a241a',384,96),roughness:.6}),.006,.022,0)
  tag.rotation.set(0,0,PI/2)
 }else if(kind==='trauma'){
  let red=std(0xa32f25,{map:fabric,roughness:.5}),white=std(0xf1ecdc,{roughness:.6})
  box(g,red,0,.046,0,.26,.092,.184,.014);box(g,gun,0,.052,0,.264,.008,.188,.003)
  box(g,white,0,.093,0,.092,.004,.03);box(g,white,0,.093,0,.03,.004,.092)
  for(let s of [-1,1])box(g,metal,s*.075,.054,.093,.026,.03,.008,.003)
  box(g,gun,0,.055,.104,.09,.013,.012,.004);for(let s of [-1,1])box(g,gun,s*.042,.055,.098,.011,.013,.02,.003)
 }else if(kind==='coffee'){
  cyl(std(0x57351f,{map:fabric,roughness:.5,metalness:.2}),0,.066,0,.056,.132)
  cyl(metal,0,.136,0,.058,.012);cyl(metal,0,.005,0,.0575,.008)
  mesh(g,new T.CylinderGeometry(.0567,.0567,.072,32,1,true),std(0xffffff,{map:craftLabel('COFFEE   COFFEE','#e2cc99','#4b2c19',512,96),roughness:.75}),0,.066,0)
 }else if(kind==='line'){
  for(let s of [-1,1])cyl(timber,0,.05,0,.05,.012).position.x=s*.046
  g.children.slice(-2).forEach(o=>o.rotation.z=PI/2)
  let core=cyl(std(0xe6e3d0,{map:fabric,roughness:.6}),0,.05,0,.036,.082);core.rotation.z=PI/2
  for(let i=0;i<9;i++){let t=ring(rope,-.034+i*.0085,.05,0,.037,.0022);t.rotation.y=PI/2}
  ell(g,std(0xd8402c,{roughness:.4}),.005,.022,.078,.02,.02,.02);ell(g,std(0xf4f1e4,{roughness:.4}),.005,.014,.078,.0196,.014,.0196)
  tube(g,metal,new V(.03,.006,.085),new V(.075,.006,.07),.0018)
 }else if(kind==='fish'){
  let skin=std(0x8ea7a0,{map:fabric,roughness:.32,metalness:.3}),back=std(0x566f5c,{map:fabric,roughness:.4})
  ell(g,skin,0,.034,0,.034,.034,.135);ell(g,back,0,.05,0,.023,.022,.118)
  let tail=mesh(g,new T.ConeGeometry(.046,.07,4),back,0,.036,.155);tail.rotation.x=-PI/2;tail.scale.x=.22
  let fin=mesh(g,new T.ConeGeometry(.034,.034,4),back,0,.079,.01);fin.scale.x=.15
  for(let s of [-1,1])ell(g,gun,s*.026,.042,-.1,.005,.006,.006)
 }else if(kind==='cloak'){
  box(g,cloth,0,.026,0,.25,.052,.19,.02)
  for(let i=0;i<34;i++){let a=i*2.4,r=.02*sqrt(i);craftLeaf(g,i%3?green:deep,r*1.15*cos(a),.052+.0011*i,r*sin(a),.085,.023,a,.12+.09*(i%4))}
  box(g,rope,0,.06,0,.262,.008,.013,.003)
 }else if(kind==='smoke'){
  cyl(std(0x6d7767,{map:fabric,metalness:.3,roughness:.5}),0,.062,0,.031,.124)
  cyl(std(0xece8d6,{roughness:.6}),0,.076,0,.0318,.022);cyl(gun,0,.13,0,.021,.014);cyl(metal,0,.146,0,.012,.022)
  box(g,metal,.018,.13,0,.006,.062,.014,.002).rotation.z=.16
  let pin=ring(metal,-.023,.147,0,.013,.0018);pin.rotation.y=.4
 }else if(kind==='alarm'){
  let red=std(0xb14029,{map:fabric,metalness:.3,roughness:.42}),brass=std(0xc79b3f,{metalness:.6,roughness:.3})
  cyl(red,0,.074,0,.058,.044,.058,32).rotation.x=PI/2
  let face=canvasTex(256,256,(q,w)=>{
   q.fillStyle='#efe6c8';q.fillRect(0,0,w,w);q.translate(128,128);q.fillStyle='#2b271e'
   for(let i=0;i<12;i++){q.save();q.rotate(i*PI/6);q.fillRect(-4,-110,8,i%3?15:28);q.restore()}
   q.save();q.rotate(-.9);q.fillRect(-6,-66,12,76);q.restore();q.save();q.rotate(1.2);q.fillRect(-4,-92,8,100);q.restore()
  })
  mesh(g,new T.CircleGeometry(.05,32),std(0xffffff,{map:face,roughness:.5}),0,.074,.0232)
  ring(brass,0,.074,.023,.053,.004)
  for(let s of [-1,1]){
   let bell=mesh(g,new T.SphereGeometry(.026,18,9,0,TAU,0,PI/2),brass,s*.034,.137,0);bell.rotation.z=-s*.42
   tube(g,gun,new V(s*.028,.122,0),new V(s*.035,.146,0),.003);tube(g,gun,new V(s*.03,.028,0),new V(s*.047,0,0),.006,.005)
  }
  tube(g,gun,new V(0,.128,0),new V(0,.162,0),.0025);ell(g,gun,0,.163,0,.007,.006,.007)
 }else if(kind==='snare'){
  for(let i=0;i<5;i++){let t=ring(rope,.02*cos(i*2.4),.012+i*.011,.02*sin(i*2.4),.082-.004*i,.0062);t.rotation.x=PI/2}
  tube(g,timber,new V(-.15,.074,.025),new V(.12,.074,-.03),.014,.011);tube(g,timber,new V(.12,.074,-.03),new V(.17,.074,-.04),.011,.002)
 }else if(kind==='barricade'){
  let small=craftWorldModel('barricade');small.scale.setScalar(.15);g.add(small)
 }else if(kind==='spray'){
  cyl(std(0xde7423,{map:fabric,metalness:.25,roughness:.4}),0,.07,0,.031,.14)
  mesh(g,new T.CylinderGeometry(.0316,.0316,.062,28,1,true),std(0xffffff,{map:craftLabel('BEAR   BEAR','#211c18','#ffd07a',512,96),roughness:.6}),0,.072,0)
  cyl(metal,0,.146,0,.027,.014,.018);box(g,gun,0,.166,0,.036,.03,.044,.008);box(g,gun,0,.178,-.03,.016,.015,.034,.004)
  box(g,std(0xd23a22,{roughness:.45}),0,.161,.033,.015,.036,.01,.003).rotation.x=-.35
 }else if(kind==='spyglass'){
  let hide=std(0x3c4536,{map:fabric,roughness:.74}),glass=std(0x6fb0bb,{roughness:.08,metalness:.5})
  for(let s of [-1,1]){
   for(let [z,r,len] of [[-.052,.032,.086],[.02,.027,.07],[.072,.02,.044]])cyl(z>.05?gun:hide,s*.041,.033,z,r,len).rotation.x=PI/2
   for(let [z,r] of [[-.094,.033],[.052,.0215]]){let t=ring(gun,s*.041,.033,z,r-.002,.003);t.position.y=.033}
   cyl(glass,s*.041,.033,-.0945,.027,.002).rotation.x=PI/2;cyl(glass,s*.041,.033,.0945,.015,.002).rotation.x=PI/2
  }
  box(g,gun,0,.035,-.012,.036,.018,.066,.005);cyl(metal,0,.048,.022,.011,.024).rotation.x=PI/2
 }else if(kind==='flare'){
  let red=std(0xbd3524,{map:fabric,roughness:.6})
  cyl(red,0,.1,0,.0165,.17);cyl(gun,0,.011,0,.0175,.022);cyl(std(0xeae2c8,{roughness:.8}),0,.193,0,.012,.018)
  mesh(g,new T.CylinderGeometry(.0169,.0169,.05,20,1,true),std(0xffffff,{map:craftLabel('FLARE','#f0d9a0','#7b1f14'),roughness:.7}),0,.1,0)
 }else if(kind==='patch'){
  box(g,cloth,0,.012,0,.2,.024,.17,.008)
  for(let i=0;i<9;i++)for(let s of [-1,1]){box(g,rope,-.08+i*.02,.025,s*.072,.011,.002,.003);if(i<8)box(g,rope,s*.088,.025,-.064+i*.018,.003,.002,.01)}
  box(g,std(0x8c9389,{map:fabric,roughness:.45,metalness:.2}),-.02,.03,-.005,.096,.014,.1,.01)
  cyl(timber,.07,.028,.04,.013,.006);cyl(std(0x3a4132,{map:fabric}),.07,.042,.04,.011,.024);cyl(timber,.07,.056,.04,.013,.006)
  tube(g,metal,new V(.048,.027,-.05),new V(.086,.027,.01),.0015,.0006)
 }
 craftMerge(g);craftParts.set(kind,g)
 return g.clone()
}
// Full-size pieces that stand in the world after placement.
const craftWorld=new Map()
function craftWorldModel(kind){
 if(craftWorld.has(kind))return craftWorld.get(kind).clone()
 let g=new T.Group(),bark=std(0x8a6543,{map:maps.wooden_rough_planks_diff_1k,roughness:.9}),cut=std(0xd0a871,{map:fabric,roughness:.85}),rope=std(0xc2a36c,{map:fabric,roughness:.95})
 if(kind==='barricade'){
  for(let [y,w,z] of [[.2,.97,.02],[.53,.94,-.02],[.86,.96,.015]]){
   tube(g,bark,new V(-w,y,z),new V(w,y+.012,-z),.115,.105)
   for(let s of [-1,1]){let end=mesh(g,new T.CylinderGeometry(.1,.1,.012,14),cut,s*w,y+(s>0?.012:0),-s*z);end.rotation.z=PI/2}
  }
  for(let x of [-.68,0,.68])for(let s of [-1,1]){
   tube(g,bark,new V(x+.04*s,-.1,.34*s),new V(x-.03*s,1.06,-.12*s),.05,.043)
   tube(g,cut,new V(x-.03*s,1.06,-.12*s),new V(x-.037*s,1.21,-.18*s),.043,.006)
  }
  for(let x of [-.68,0,.68])for(let y of [.53,.86]){let t=mesh(g,new T.TorusGeometry(.125,.013,7,18),rope,x,y,0);t.rotation.y=PI/2+.3}
 }else{
  tube(g,bark,new V(-.36,-.12,0),new V(-.34,.3,0),.028,.022);tube(g,bark,new V(.3,-.12,.05),new V(.28,.17,.05),.02,.016)
  let arch=new T.CatmullRomCurve3([[-.34,.02,0],[-.3,.5,.01],[-.12,.74,.02],[.08,.66,.02]].map(p=>new V(...p)))
  mesh(g,new T.TubeGeometry(arch,18,.013,7),bark)
  tube(g,rope,new V(.08,.66,.02),new V(.1,.28,.02),.005)
  let loop=mesh(g,new T.TorusGeometry(.13,.006,7,26),rope,.1,.15,.02);loop.rotation.y=.2
  tube(g,rope,new V(.1,.24,.02),new V(.28,.12,.05),.005)
 }
 craftMerge(g);g.traverse(o=>{if(o.isMesh)o.castShadow=true});craftWorld.set(kind,g)
 return g.clone()
}
