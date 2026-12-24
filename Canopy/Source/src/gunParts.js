// Gun parts: every named part of every gun can be changed on the Loadout
// screen, and the gun is built again with it: in the picture, in your hands in
// a PvP match, and in your hands on everybody else's screen.
//
// - A gun has spots (sight, muzzle, stock ...). Each spot has a standard part
//   and others that fit. `spec`, `paint`, `warp` and `drop` say how a part
//   changes the model (Arsenal.craft), `fx` what it does.
// - Every part that helps with one thing costs something else, so none of them
//   is simply the best. Damage never changes: how many hits a gun needs is the
//   same for everybody.
// - fx: aim and run are times (aiming, ready after a sprint), kick is recoil,
//   spread is a shotgun's pattern; less is better. rate, reload, reach and cap
//   (rounds) are the other way round. 1 is the standard gun.
// - The picks are kept on this computer, apart from the three guns themselves,
//   so an older saved loadout is read as before. They count in PvP matches with
//   your own three guns. Duels hand both sides the same standard guns; bots,
//   free roam, co-op and the story keep the standard ones too.
const GunParts=(()=>{
 const KEEP='canopy-gun-parts'
 // The tables as they are in the game, for bots and for anybody else's gun.
 const stock={gunWait:gunWait.slice(),gunKick:gunKick.slice(),gunReload:gunReload.slice(),propCapacity:propCapacity.slice(),gunScoped:new Set(gunScoped),
  gunPellets:Object.fromEntries(Object.entries(gunPellets).map(([i,p])=>[i,p.slice()]))}

 // ---------------------------------------------------------------- spots
 const SPOTS={sight:'Sight',rail:'Side rail',muzzle:'Muzzle',barrel:'Barrel',guard:'Handguard',under:'Under barrel',receiver:'Receiver',slide:'Slide',bolt:'Bolt',charge:'Charging handle',trigger:'Trigger',grip:'Grip',stock:'Stock',mag:'Magazine',tube:'Magazine tube',
  cylinder:'Cylinder',hammer:'Hammer',lever:'Lever',safety:'Safety',stop:'Slide stop',cover:'Feed cover',belt:'Ammo belt',handle:'Carry handle',shield:'Heat shield',shells:'Shell holder'}
 // Which spot a named part of the model sits on.
 const LABELS={sight:['Holo sight','Red dot sight','Combat scope','Scope','Long-range scope','Iron sights','Rear sight'],rail:['Laser','Weapon light'],
  muzzle:['Muzzle brake','Compensator','Suppressor','Flash hider','Muzzle','Choke','Duckbill','Harpoon','Launcher mouth'],barrel:['Barrel','Barrels'],guard:['Handguard','Fore-end','Pump'],under:['Foregrip','Bipod'],
  receiver:['Receiver','Frame'],grip:['Grip','Grips'],mag:['Magazine','Drum magazine','Core','Ammo box'],hammer:['Hammer','Hammers']}
 const spotOf={};for(const s in SPOTS)for(const l of LABELS[s]||[SPOTS[s]])spotOf[l]=s
 const BUILT={4:'revolver',6:'double',8:'belt',10:'cannon'},PISTOLS=new Set([1,16,17,36,37,41])
 const spec=i=>BUILT[i]?{}:Arsenal.specOf(i),kind=i=>BUILT[i]||(PISTOLS.has(i)?'pistol':spec(i).kind)
 const works=i=>!BUILT[i]&&!PISTOLS.has(i)
 const carved=i=>['classic','lever'].includes(kind(i))||kind(i)==='bolt'&&spec(i).stock==='wood'
 const wooden=i=>['wood','dark'].includes(spec(i).f)||i===6

 // ---------------------------------------------------------------- what parts do
 const FX=['aim','run','kick','spread','rate','reload','reach','cap'],LOW=new Set(['aim','run','kick','spread'])
 // How a part compares with the standard one in the same place.
 const against=(a,b)=>{const o={};for(const k of FX){const v=(a[k]??1)/(b?.[k]??1);if(abs(v-1)>.004)o[k]=v}for(const k of ['quiet','dim','laser','light','brace','fov'])if(a[k])o[k]=a[k];return o}
 const SIGHTS={irons:{name:'Iron sights',aim:.95},red:{name:'Red dot sight'},holo:{name:'Holo sight',aim:1.02,kick:.97},prism:{name:'Combat scope',aim:1.07,fov:26.5},lpvo:{name:'Scope',aim:1.13,fov:16},scope:{name:'Long-range scope',aim:1.2,fov:9}}
 const MUZZLES={none:{name:'No muzzle part'},hider:{name:'Flash hider',dim:1,aim:1.02},comp:{name:'Compensator',kick:.95,aim:1.02},brake:{name:'Muzzle brake',kick:.9,aim:1.05},supp:{name:'Suppressor',quiet:1,dim:1,aim:1.07,reach:.87},
  choke:{name:'Tight choke',spread:.8,aim:1.05},duck:{name:'Duckbill',spread:1.25,aim:.94},own:{name:'Muzzle',kick:.93,aim:1.03}}
 const UNDER={none:{name:'Nothing under it'},afg:{name:'Angled foregrip',aim:.95,kick:1.03},vfg:{name:'Vertical foregrip',kick:.92,aim:1.04},stub:{name:'Hand stop',run:.9,kick:1.02},bipod:{name:'Bipod',aim:1.07,run:1.1,brace:1}}
 const RAIL={none:{name:'Empty rail'},laser:{name:'Laser',aim:.94,laser:1},light:{name:'Weapon light',aim:1.02,light:1}}
 const STOCKS={collapsible:{name:'Carbine stock'},fixed:{name:'Fixed stock',kick:.94,aim:1.04,run:1.03},precision:{name:'Precision stock',kick:.87,aim:1.1,run:1.1},fold:{name:'Folding stock',aim:.93,run:.9,kick:1.1},wood:{name:'Wooden stock',kick:.95,aim:1.03,run:1.03}}
 const zoom=fov=>Math.tan(39*PI/360)/Math.tan(fov*PI/360)
 const homeFov=i=>i===3?scopeFov:stock.gunScoped.has(i)?39+gunGlass[i]:0
 // Only shapes, in the gun's own frame: grow a part about a point.
 const grow=(x,y,z,at=[0,0,0],lean=0)=>new T.Matrix4().makeTranslation(...at).multiply(new T.Matrix4().set(x,0,0,0, 0,y,0,0, 0,(y-1)*lean,z,0, 0,0,0,1)).multiply(new T.Matrix4().makeTranslation(...at.map(v=>-v)))
 const slideZ=d=>new T.Matrix4().makeTranslation(0,0,d)
 const all=(s,m)=>Object.fromEntries((LABELS[s]||[SPOTS[s]]).map(l=>[l,m])),coat=(s,m)=>({paint:all(s,typeof m==='string'?{'*':m}:m)}),size=(s,m)=>({warp:all(s,m)})

 function sights(i){
  const k=kind(i),s=spec(i),home=i===2||i===0?'holo':works(i)?({reflex:'red',none:'irons'}[s.top]||s.top||'irons'):s.dot?'red':'irons',fov=homeFov(i),base={...SIGHTS[home],fov}
  const out=[{id:'std',top:home,name:base.name,fov}]
  const shape=t=>works(i)?{spec:{top:t,refit:1,...(k==='ak'?{ironAt:Arsenal.homeSight[i]}:{})}}:PISTOLS.has(i)?{spec:t==='red'?{dot:1}:t==='irons'?{dot:0}:{dot:0,sight:t}}:{spec:{sight:t}}
  for(const t of ['irons','red','holo','prism','lpvo','scope']){
   const strong=t==='scope'&&home==='scope'
   if(t===home&&!strong||strong&&zoom(fov)>3.8)continue
   // No two scopes of the same strength on one list, and none a pistol cannot carry.
   if(SIGHTS[t].fov&&fov&&!strong&&abs(zoom(SIGHTS[t].fov)-zoom(fov))<.45||t==='scope'&&(!works(i)&&i!==8))continue
   out.push({id:strong?'far':t,top:t,name:strong?'High-power scope':SIGHTS[t].name,fx:against(SIGHTS[t],base),...shape(t)})
  }
  return out
 }
 function rails(i){
  const s=spec(i)
  if(BUILT[i]||i===37)return null
  const home=PISTOLS.has(i)?'none':s.laser??(s.top==='scope'||s.top==='lpvo')?'laser':s.light?'light':'none'
  return ['none','laser','light'].map(t=>({id:t===home?'std':t,type:t,name:RAIL[t].name,fx:t===home?{}:against(RAIL[t],RAIL[home]),spec:{laser:t==='laser',light:t==='light'}})).sort((a,b)=>(b.id==='std')-(a.id==='std'))
 }
 function muzzles(i){
  const k=kind(i),s=spec(i),shot=!!gunPellets[i]
  if(BUILT[i]||i===37)return null
  // These two fire something no ordinary muzzle fits.
  if(i===39)return three(i,'muzzle','Harpoon',['Broad harpoon',{reach:.88,rate:1.08},coat('muzzle','grey'),size('muzzle',grow(1.7,1.7,.92,[0,.036,-s.len]))],['Long harpoon',{reach:1.18,aim:1.06},coat('muzzle','gold'),size('muzzle',grow(1,1,1.28,[0,.036,-s.len]))])
  if(k==='launcher')return three(i,'muzzle','Launcher mouth',['Narrow mouth',{reach:1.12,aim:1.05},size('muzzle',grow(.8,.8,1.3,[0,.036,-s.len+.07]))],['Flared mouth',{aim:.95,reach:.9},size('muzzle',grow(1.28,1.28,.86,[0,.036,-s.len+.07]))])
  let home=PISTOLS.has(i)?s.comp?'comp':'none':s.tip||(k==='shotgun'?'none':'hider');if(!MUZZLES[home])home='own'
  const list=shot?['choke','duck','supp']:PISTOLS.has(i)?['none','comp','supp']:['hider','comp','brake','supp']
  const make=t=>PISTOLS.has(i)?{comp:t==='comp'?.024:0,can:t==='supp'}:{tip:t}
  const std={id:'std',type:home,name:home==='own'?{12:'Dragon’s jaw',14:'Halo rings',15:'Ceramic shroud',42:'Heavy muzzle',45:'Lantern cage',47:'Three heads',48:'Crown'}[i]||'Heavy muzzle':MUZZLES[home].name}
  return [std,...list.filter(t=>t!==home).map(t=>({id:t,type:t,name:MUZZLES[t].name,fx:against(MUZZLES[t],MUZZLES[home]),spec:make(t)}))]
 }
 // A standard part and two others: [name, fx, ...how it looks].
 function three(i,spot,name,...others){
  return [{id:'std',name},...others.filter(Boolean).map(([n,fx,...how],k)=>({id:'ab'[k],name:n,fx,...Object.assign({},...how)}))]
 }
 function barrels(i){
  const s=spec(i),k=kind(i),y=.036
  const short={aim:.92,run:.95,reach:.84,kick:1.06},long={reach:1.16,kick:.96,aim:1.07},heavy={kick:.91,aim:1.06,run:1.04}
  if(PISTOLS.has(i))return three(i,'barrel','Standard barrel',i===37?['Rifled barrel',{reach:1.15,aim:1.06},coat('barrel','steel'),size('barrel',grow(1,1,1.18,[0,0,-.1]))]:['Long barrel',{reach:1.16,kick:.96,aim:1.06},{spec:{len:s.len+.032}}],['Light barrel',{aim:.95,kick:1.05},coat('barrel','gold')])
  if(i===4||i===6||i===10){
   const z={4:-.05,6:.02,10:-.0862}[i],name=i===6?'barrels':'barrel',l=(a,b)=>size('barrel',grow(1,1,a,[0,0,z]))
   return three(i,'barrel','Standard '+name,['Short '+name,short,l(i===6?.76:.72)],['Long '+name,long,l(i===6?1.24:1.3)])
  }
  if(i===8){const f=k=>({warp:{Barrel:grow(1,1,k,[0,0,-.15]),Bipod:slideZ((k-1)*(-.545+.15))}});return three(i,'barrel','Finned barrel',['Short barrel',short,f(.86)],['Long barrel',long,f(1.12)])}
  // The fore-end, and the tube under a shotgun's barrel, need their room.
  const room=abs(s.hand)+(k==='shotgun'?.13:k==='classic'||k==='lever'?.09:.05),len=Math.max(room,s.len*.82),out=[{id:'std',name:'Standard barrel'}]
  if(s.len-len>.018)out.push({id:'a',name:'Short barrel',fx:short,spec:{len}})
  out.push({id:'b',name:'Long barrel',fx:long,spec:{len:s.len*1.15}})
  if(!['shotgun','classic','lever','launcher'].includes(k))out.push({id:'c',name:'Heavy barrel',fx:heavy,spec:{fat:1.26}});else out.push({id:'c',name:'Bright barrel',fx:{kick:.95,run:1.06},...coat('barrel','steel')})
  return out
 }
 const LIGHT={aim:.95,kick:1.05},WEIGHT={kick:.95,aim:1.05}
 function guards(i){
  const s=spec(i),k=kind(i)
  if(PISTOLS.has(i)||[4,6,10].includes(i))return null
  const word=k==='shotgun'&&!s.semi?'pump':k==='classic'||k==='lever'||k==='shotgun'?'fore-end':'handguard'
  if(['ar','battle','lmg','launcher'].includes(k)){
   const std=s.hg||'mlok',name={mlok:'Slotted',hex:'Honeycomb',rib:'Raked',quad:'Railed',solid:'Solid'}
   return three(i,'guard',name[std]+' handguard',std==='hex'?['Slotted handguard',LIGHT,{spec:{hg:'mlok'}}]:['Honeycomb handguard',LIGHT,{spec:{hg:'hex'}}],['Railed handguard',WEIGHT,{spec:{hg:'quad'}}],['Walnut handguard',{run:.94,reload:.96},coat('guard',{fde:'wood',od:'wood',black:'wood',obsidian:'wood',ceramic:'wood',enamel:'wood',anod:'wood',worn:'wood'})])
  }
  return wooden(i)?three(i,'guard','Wooden '+word,['Black polymer '+word,LIGHT,coat('guard',{wood:'black',dark:'rubber'})],[s.f==='dark'?'Red walnut '+word:'Dark walnut '+word,WEIGHT,coat('guard',s.f==='dark'?{dark:'wood'}:{wood:'dark'}),size('guard',grow(1.06,1.03,1,[0,.034,0]))])
   :three(i,'guard','Standard '+word,['Carbon '+word,LIGHT,coat('guard',{black:'carbon',od:'carbon',fde:'carbon',worn:'carbon',tape:'carbon',ceramic:'carbon',ice:'carbon',jacket:'carbon',obsidian:'carbon',brass:'carbon',gold:'carbon',scale:'carbon',enamel:'carbon'})],['Walnut '+word,WEIGHT,coat('guard',{black:'wood',od:'wood',fde:'wood',worn:'wood',tape:'wood',ceramic:'wood',ice:'wood',jacket:'wood',obsidian:'wood',brass:'wood',gold:'wood',scale:'wood',enamel:'wood'})])
 }
 function unders(i){
  const s=spec(i),k=kind(i)
  if(i===8)return three(i,'under','Bipod',['No bipod',against(UNDER.none,UNDER.bipod),{drop:['Bipod']}],['Light bipod',{aim:.96,kick:1.03,brace:1},coat('under','grey')])
  if(!works(i))return null
  const home=s.bipod?'bipod':s.under||'none',long=['ar','battle','bolt','lmg','ak'].includes(k)
  return [home,...['none','afg','vfg','stub','bipod'].filter(t=>t!==home&&(t!=='bipod'||long))].map((t,n)=>({id:n?t:'std',type:t,name:UNDER[t].name,fx:n?against(UNDER[t],UNDER[home]):{},spec:{under:t==='bipod'?undefined:t,bipod:t==='bipod'}}))
 }
 function receivers(i){
  const s=spec(i),word=PISTOLS.has(i)||i===4||i===10?'frame':'receiver',m=i===4?'steel':i===10?'gold':s.m
  const skin=c=>coat('receiver',{blue:c,black:c,worn:c,anod:c,steel:c,grey:c,fde:c,od:c,gold:c,enamel:c,obsidian:c,ceramic:c,brass:c,wood:c,dark:c})
  return three(i,'receiver','Standard '+word,['Alloy '+word,LIGHT,skin(m==='grey'?'anod':'grey')],[m==='steel'?'Blued steel '+word:'Steel '+word,WEIGHT,skin(m==='steel'?'blue':'steel')],['Tan '+word,{reload:1.04,run:1.05},skin(m==='fde'?'od':'fde')])
 }
 function stocks(i){
  const s=spec(i),k=kind(i)
  if(PISTOLS.has(i)||i===4||i===10)return null
  if(k==='bullpup')return three(i,'stock','Standard butt pad',['Thick butt pad',{kick:.93,aim:1.04},size('stock',grow(1.04,1.02,1.8,[0,-.02,.4425]))],['Slim butt pad',{aim:.95,kick:1.06},size('stock',grow(.96,1,.55,[0,-.02,.4425]))])
  if(i===8)return three(i,'stock','Deep stock',['Alloy stock',{aim:.94,kick:1.06},coat('stock',{black:'grey',red:'anod'})],['Walnut stock',{kick:.93,aim:1.05},coat('stock',{black:'wood',red:'dark'})])
  if(i===6||carved(i))return three(i,'stock',i===6?'Taped stock':'Wooden stock',['Black polymer stock',{aim:.94,kick:1.06},coat('stock',{wood:'black',dark:'rubber',gold:'black',tape:'rubber'})],['Weighted stock',{kick:.92,aim:1.06},coat('stock',{wood:'dark',tape:'fde'}),size('stock',grow(1.12,1.03,1.05,[0,.036,.2]))])
  const home={skeleton:'collapsible',wire:'fold',solid:'fixed'}[s.stock]||s.stock,base=STOCKS[home]||{}
  return [{id:'std',name:base.name||'Standard stock'},...['collapsible','fixed','precision','fold'].filter(t=>t!==home).map(t=>({id:t,name:STOCKS[t].name,fx:against(STOCKS[t],base),spec:{stock:t}}))]
 }
 function grips(i){
  const s=spec(i),k=kind(i)
  if(i===4)return three(i,'grip','Walnut grip',['Rubber grip',WEIGHT,coat('grip',{wood:'rubber',dark:'black'}),size('grip',grow(1.1,1.02,1.06,[0,0,.09]))],['Ivory grip',LIGHT,coat('grip',{wood:'ivory',dark:'ivory'})])
  if(i===10)return three(i,'grip','Ivory grips',['Rubber grips',WEIGHT,coat('grip',{ivory:'rubber'}),size('grip',grow(1.12,1,1,[0,0,0]))],['Walnut grips',LIGHT,coat('grip',{ivory:'wood'})])
  if(!works(i)&&i!==8||carved(i)||k==='shotgun'&&s.stock==='wood')return null
  if(i===8)return three(i,'grip','Standard grip',['Rubber grip',WEIGHT,coat('grip','rubber'),size('grip',grow(1.12,1.02,1.08,[0,0,.17]))],['Walnut grip',LIGHT,coat('grip','wood')])
  return [{id:'std',name:s.gripWood?'Wooden grip':'Standard grip'},{id:'fat',name:'Rubber grip',fx:WEIGHT,spec:{gripType:'fat'}},{id:'skel',name:'Skeleton grip',fx:LIGHT,spec:{gripType:'skel'}},...s.gripWood?[]:[{id:'wood',name:'Wooden grip',fx:{run:.93,reload:.97},spec:{gripType:'wood'}}]]
 }
 function mags(i){
  const s=spec(i),k=kind(i),n=stock.propCapacity[i],y=.036,big={cap:1.34,reload:.9,aim:1.04},quick={cap:.68,reload:1.18,aim:.96}
  if(i===37)return three(i,'mag','Flare holder',['Quick loader',{reload:1.14,aim:1.05},coat('mag','gold')],['Slim loader',{aim:.95,reload:.9},coat('mag','grey')])
  if(PISTOLS.has(i)){const m=s.mag||0;return three(i,'mag',m>.02?'Long magazine':'Standard magazine',['Extended magazine',big,{spec:{mag:m+.045}}],m>.02?['Flush magazine',quick,{spec:{mag:0}}]:['Speed magazine',{cap:.8,reload:1.2,aim:.98},coat('mag',{black:'gold',worn:'gold',od:'gold',steel:'gold'})])}
  if(i===10)return three(i,'mag','Gold-foot magazine',['Extended magazine',big,size('mag',grow(1,1.24,1,[0,.026,.08],-.2))],['Speed magazine',{cap:.72,reload:1.2,aim:.97},coat('mag',{gold:'steel',steel:'blue'})])
  if(i===8)return three(i,'mag','Ammo box, '+n,['Big ammo box',{cap:1.5,reload:.86,aim:1.06},size('mag',grow(1.18,1.22,1.12,[-.03,-.03,0]))],['Small ammo box',{cap:.6,reload:1.24,aim:.94},size('mag',grow(.86,.7,.86,[-.03,-.03,0]))])
  if(!s.mag||s.mag==='tube'||s.mag==='none')return null
  if(s.mag==='core')return three(i,'mag','Core',['Large core',{cap:1.3,reload:.86,aim:1.05},size('mag',grow(1.16,1.16,1.16,[0,.0,.02]))],['Small core',{cap:.7,reload:1.22,aim:.95},size('mag',grow(.84,.84,.84,[0,.0,.02]))])
  if(s.mag==='drum')return three(i,'mag','Drum, '+n,['Wide drum',{cap:1.3,reload:.88,aim:1.05},size('mag',grow(1.34,1,1,[0,0,0])),{drum:[y-.104,.026,.058,.062]}],['Box magazine',{cap:.6,reload:1.32,aim:.92},{spec:{mag:k==='ak'?'curve':'box'}}])
  const long=s.mag==='stanag'?{spec:{len40:1}}:s.mag==='stick'?{spec:{magLen:(s.magLen??.2)*1.28}}:s.mag==='short'?{spec:{mag:'box'}}:size('mag',grow(1,s.mag==='bull'?1.22:1.26,1,[0,y-.04,0]))
  const brief=s.mag==='stanag'?{spec:{len20:1}}:s.mag==='stick'?{spec:{magLen:(s.magLen??.2)*.74}}:size('mag',grow(1,.72,1,[0,y-.04,0]))
  const out=three(i,'mag','Standard magazine',['Extended magazine',big,long],['Quick magazine',quick,brief])
  if(['ar','ak','battle','smg'].includes(k)&&n>=20)out.push({id:'drum',name:'Drum magazine',fx:{cap:1.67,reload:.76,aim:1.1,run:1.08},spec:{mag:'drum'}})
  return out
 }
 const small={
  slide:i=>PISTOLS.has(i)||i===10?three(i,'slide','Standard slide',i===10?['Black slide',{rate:1.05,kick:1.06},coat('slide','blue')]:spec(i).cuts?['Solid slide',{kick:.94,rate:.96},{spec:{cuts:0}}]:['Cut slide',{rate:1.05,kick:1.06},{spec:{cuts:1}}],['Steel slide',{kick:.92,aim:1.05},coat('slide',i===17?'anod':'steel')]):null,
  bolt:i=>works(i)?three(i,'bolt','Standard bolt',['Light bolt',{rate:1.05,kick:1.06},coat('bolt',{steel:'gold',blue:'gold',black:'gold'})],['Heavy bolt',{kick:.93,rate:.95},coat('bolt',{steel:'black',blue:'black'})]):null,
  charge:i=>three(i,'charge','Standard handle',['Long handle',{reload:1.06,aim:1.02},coat('charge','gold'),size('charge',grow(1.7,1.12,1.12,[-.006,.0585,-.112]))],['Low handle',{aim:.97,reload:.94},coat('charge','steel'),size('charge',grow(.6,.9,.9,[-.006,.0585,-.112]))]),
  trigger:i=>{const plain=works(i)&&!carved(i)&&!(spec(i).stock==='wood'&&kind(i)!=='ak');return three(i,'trigger','Standard trigger',['Match trigger',{run:.88,kick:1.04},plain?{spec:{trig:'flat'}}:coat('trigger',{steel:'gold',black:'gold'})],['Duty trigger',{kick:.96,run:1.1},plain?{spec:{trig:'wide'}}:coat('trigger',{steel:'black',blue:'black',black:'worn'}),plain?{}:size('trigger',grow(1.45,1,1,[0,0,0]))])},
  tube:i=>{const n=stock.propCapacity[i];return three(i,'tube','Standard tube',['Long tube',{cap:(n+2)/n,aim:1.05,run:1.04},{spec:{tube:-.045}}],['Short tube',{cap:(n-2)/n,aim:.94},{spec:{tube:.07}}])},
  cylinder:i=>three(i,'cylinder','Fluted cylinder',['Heavy cylinder',{kick:.92,reload:.93},coat('cylinder','blue')],['Light cylinder',{reload:1.08,kick:1.07},coat('cylinder','gold')]),
  hammer:i=>three(i,'hammer',i===6?'Standard hammers':'Standard hammer',['Light hammer',{run:.9,kick:1.03},coat('hammer','gold')],['Heavy hammer',{kick:.96,run:1.08},coat('hammer','steel'),size('hammer',grow(1.3,1,1,[0,0,0]))]),
  lever:i=>three(i,'lever','Brass lever',['Large loop lever',{rate:1.07,aim:1.05},size('lever',grow(1.1,1.32,1,[0,0,0]))],['Steel lever',{aim:.95,rate:.95},coat('lever','steel')]),
  safety:i=>three(i,'safety','Standard safety',['Wide safety',{run:.9,aim:1.02},coat('safety','gold'),size('safety',grow(1.12,1,1,[0,0,0]))],['Flush safety',{aim:.98,run:1.06},coat('safety','steel')]),
  stop:i=>three(i,'stop','Standard slide stop',['Long slide stop',{reload:1.05,aim:1.02},coat('stop','gold'),size('stop',grow(1.06,1,1.35,[0,.05,.027]))],['Flush slide stop',{aim:.98,reload:.95},coat('stop','steel')]),
  cover:i=>three(i,'cover','Standard cover',['Alloy cover',{reload:1.06,kick:1.03},coat('cover',{blue:'grey',worn:'grey',anod:'grey'})],['Steel cover',{kick:.96,reload:.95},coat('cover',{blue:'steel',worn:'steel',anod:'steel'})]),
  belt:i=>three(i,'belt','Brass belt',['Light rounds',{kick:.93,reach:.88},coat('belt',{brass:'steel'})],['Heavy rounds',{reach:1.12,kick:1.06},coat('belt',{brass:'black',steel:'gold'})]),
  handle:i=>three(i,'handle','Carry handle',['No handle',{aim:.96,run:1.05},{drop:['Carry handle']}],['Wooden handle',{run:.94,aim:1.03},coat('handle',{black:'wood'})]),
  shield:i=>three(i,'shield','Heat shield',['No heat shield',{aim:.96,kick:1.03},{drop:['Heat shield']}],['Heavy heat shield',{kick:.95,aim:1.04},coat('shield','worn'),size('shield',grow(1.1,1.04,1,[0,.036,0]))]),
  shells:i=>three(i,'shells','Shell holder',['No shell holder',{aim:.95,reload:.92},{drop:['Shell holder']}],['Quick shell holder',{reload:1.07,aim:1.04},coat('shells',{hull:'gold',hullGreen:'gold',brass:'steel'})])}
 const makers={sight:sights,rail:rails,muzzle:muzzles,barrel:barrels,guard:guards,under:unders,receiver:receivers,stock:stocks,grip:grips,mag:mags,...small}
 // Which of the small parts each gun has.
 const extras=i=>{
  const k=kind(i),s=spec(i),out=[]
  if(PISTOLS.has(i))out.push('slide','trigger','stop');else if(i===10)out.push('slide','trigger','safety','hammer');else if(i===4)out.push('cylinder','trigger','hammer');else if(i===6)out.push('trigger','hammer')
  else if(i===8)out.push('trigger','cover','belt','handle')
  else{out.push('bolt','trigger');if(k==='smg'&&!s.slab)out.push('charge');if(s.mag==='tube')out.push('tube');if(s.lever)out.push('lever','hammer');if(k==='lmg')out.push('cover','handle');if(s.shield||k==='lmg'&&(!s.tip||s.tip==='brake'||s.tip==='hider'))out.push('shield');if(s.shells)out.push('shells')}
  return out
 }
 const lists=new Map()
 // Every spot on a gun, each with its parts, the standard one first.
 function spots(i){
  if(!lists.has(i)){
   const m=new Map(),more=extras(i)
   for(const s in SPOTS){if(small[s]&&!more.includes(s))continue;const l=makers[s](i);if(l&&l.length>1)m.set(s,l.map(o=>({fx:{},...o})))}
   lists.set(i,m)
  }
  return lists.get(i)
 }
 const part=(i,s,id='std')=>{const l=spots(i).get(s);return l&&(l.find(o=>o.id===id)||l[0])}

 // ---------------------------------------------------------------- the picks
 // A fit is {spot: part id}, standard parts left out; null is a standard gun.
 function clean(i,f){
  if(!gunCards[i]||!f||typeof f!=='object')return null
  const out={};let n=0
  for(const s of spots(i).keys())if(typeof f[s]==='string'&&f[s]!=='std'&&spots(i).get(s).some(o=>o.id===f[s])){out[s]=f[s];n++}
  return n?out:null
 }
 const key=f=>f?Object.keys(f).sort().map(s=>s+':'+f[s]).join(' '):''
 let saved=null
 function load(){
  saved={}
  let d;try{d=JSON.parse(localStorage.getItem(KEEP))}catch{}
  if(d&&typeof d==='object')for(const i of gunIds){const f=clean(i,d[i]);if(f)saved[i]=f}
 }
 const mine=i=>{if(!saved)load();return saved[i]||null}
 const having=(f,s,id)=>{const n={...f};if(id==='std')delete n[s];else n[s]=id;return Object.keys(n).length?n:null}
 function choose(i,s,id){
  const f=clean(i,having(mine(i),s,id));if(f)saved[i]=f;else delete saved[i]
  try{localStorage.setItem(KEEP,JSON.stringify(saved))}catch{}
 }
 function strip(i){if(!saved)load();delete saved[i];try{localStorage.setItem(KEEP,JSON.stringify(saved))}catch{}}

 // ---------------------------------------------------------------- how it adds up
 const LIMIT={aim:[.7,1.45],run:[.7,1.4],kick:[.6,1.45],spread:[.7,1.35],rate:[.88,1.12],reload:[.6,1.5],reach:[.7,1.35],cap:[.4,2]}
 const sums=new Map()
 // brace: with a bipod, a crouched or lying shooter's gun kicks less.
 const BRACE=.62
 function sum(i,f){
  const k=i+'|'+key(f);if(sums.has(k))return sums.get(k)
  const o={aim:1,run:1,kick:1,spread:1,rate:1,reload:1,reach:1,cap:1}
  for(const s of spots(i).keys()){const p=part(i,s,f?.[s]);for(const n of FX)if(p.fx[n])o[n]*=p.fx[n]}
  for(const n of FX)o[n]=clamp(o[n],...LIMIT[n])
  const sight=part(i,'sight',f?.sight),rail=part(i,'rail',f?.rail),end=part(i,'muzzle',f?.muzzle),under=part(i,'under',f?.under)
  o.top=sight.top;o.own=!!f?.sight;o.fov=sight.id==='std'?homeFov(i):sight.fx.fov||0
  o.laser=rail?.type==='laser';o.light=rail?.type==='light';o.quiet=end?.type==='supp';o.dim=o.quiet||end?.type==='hider'
  // Guns that come with a suppressor already sound like it.
  o.hush=o.quiet&&f?.muzzle==='supp'
  o.brace=under?.type==='bipod'||i===8&&f?.under!=='a'
  o.rounds=Math.max(1,Math.round(stock.propCapacity[i]*o.cap))
  sums.set(k,o);return o
 }
 // What one part changes, in words: [text, 1 better, -1 worse, 0 neither].
 function words(i,s,o){
  const out=[],pc=v=>Math.round(abs(v-1)*100)+'%',f=o.fx
  if(s==='sight'){const v=o.id==='std'?homeFov(i):f.fov;out.push([v?zoom(v).toFixed(1).replace('.0','')+'× zoom':'No zoom',0]);if(['red','holo'].includes(o.top)&&spots(i).get('sight')[0].top==='irons')out.push(['Clear red dot',1])}
  if(o.type==='laser')out.push(['Red dot where you aim',1],['Rivals see it',-1])
  if(o.type==='none'&&s==='rail'&&spots(i).get('rail')[0].type==='laser')out.push(['No beam for rivals to see',1])
  if(o.type==='light')out.push(['Lights up dark places',1])
  if(o.type==='supp')out.push(['Quiet, off their map',1]);if(o.type==='hider')out.push(['No muzzle flash',1])
  if(o.type==='bipod'||s==='under'&&i===8&&o.id!=='a')out.push(['Steady when crouched',1])
  if(f.cap){const n=Math.max(1,Math.round(stock.propCapacity[i]*f.cap)),d=n-stock.propCapacity[i];if(d)out.push([n+(n===1?' round':' rounds'),Math.sign(d)])}
  if(f.kick)out.push(['Kicks '+pc(f.kick)+(f.kick<1?' less':' more'),f.kick<1?1:-1])
  if(f.aim)out.push(['Aims '+pc(f.aim)+(f.aim<1?' faster':' slower'),f.aim<1?1:-1])
  if(f.rate)out.push(['Fires '+pc(f.rate)+(f.rate>1?' faster':' slower'),f.rate>1?1:-1])
  if(f.reload)out.push(['Reloads '+pc(f.reload)+(f.reload>1?' faster':' slower'),f.reload>1?1:-1])
  if(f.reach)out.push(['Reaches '+pc(f.reach)+(f.reach>1?' farther':' less'),f.reach>1?1:-1])
  if(f.spread)out.push(['Pellets '+pc(f.spread)+(f.spread<1?' tighter':' wider'),0])
  if(f.run)out.push(['Fires '+pc(f.run)+(f.run<1?' sooner':' later')+' after a run',f.run<1?1:-1])
  return out
 }

 // ---------------------------------------------------------------- the model
 // All the parts of a fit as one set of orders for Arsenal.craft.
 function plan(i,f){
  if(!key(f))return null
  const o={spec:{},paint:{},warp:{},drop:new Set}
  for(const s in f){
   const p=part(i,s,f[s]);Object.assign(o.spec,p.spec);if(p.drum)o.drum=p.drum
   for(const l in p.paint)o.paint[l]={...o.paint[l],...p.paint[l]}
   for(const l in p.warp)o.warp[l]=o.warp[l]?o.warp[l].clone().multiply(p.warp[l]):p.warp[l]
   for(const l of p.drop||[])o.drop.add(l)
  }
  // A scope brings no laser of its own, and taking one off does not lose it.
  if(works(i)){const r=part(i,'rail',f.rail);o.spec.laser=r?.type==='laser';o.spec.light=r?.type==='light'}
  return o
 }
 const models=new Map(),worlds=new Map(),plain=[]
 function model(i,f){
  if(!f)return plain[i]??=viewModels[i]
  const k=i+'|'+key(f)
  if(!models.has(k)){
   const m=Arsenal.custom(i,plan(i,f));m.visible=false
   if(typeof GunFinish!=='undefined')GunFinish.age(m)
   // The oldest ones go: a player tries many, and each is a few megabytes.
   if(models.size>20)for(const [n,q] of models){if(q.parent||worn.includes(q))continue;models.delete(n);Arsenal.forget(q);q.traverse(o=>{if(o.isMesh)o.geometry.dispose()});break}
   models.set(k,m)
  }
  return models.get(k)
 }
 // A copy for the world, in the frame the found guns use.
 function world(i,f){
  if(!f)return i<4?model(i).clone():Arsenal.worldModel(i,model(i))
  if(i)return Arsenal.worldModel(i,model(i,f))
  const k=key(f);if(!worlds.has(k)){if(worlds.size>8)worlds.delete(worlds.keys().next().value);worlds.set(k,Arsenal.worldRifle(plan(0,f)))}
  return worlds.get(k).clone()
 }

 // Build a rival's guns before they come into view, one at a time.
 function ready(fits){Object.entries(fits).forEach(([i,f],n)=>setTimeout(()=>{try{world(+i,f)}catch(e){console.warn('Gun parts',i,e)}},60+160*n))}

 // ---------------------------------------------------------------- in the hands
 const worn=[],fits=[],homes={}
 let rifle=null,optic=null
 // The AR-07 is part of the close-up rig: its body changes places with the new
 // one, and its own sight is put away under another.
 function wearRifle(f){
  rifle??={body:rig.children.find(o=>o.name==='AR-07 body'),sight:rig.userData.sightY,flash:flash.position.z};optic??=rig.children.find(o=>o.userData.optic)
  if(!rifle.body)return
  const now=worn[0]||rifle.body,next=f?model(0,f):rifle.body
  if(next!==now){const k=rig.children.indexOf(now);if(k<0)return;rig.children[k]=next;next.parent=rig;now.parent=null;next.visible=true;worn[0]=next;Arsenal.reissue()}
  const own=!!f?.sight
  if(optic)optic.visible=!own
  rig.userData.sightY=own?next.userData.sightAt+.0035-.028:rifle.sight
  next.updateMatrixWorld(true);flash.position.z=f?new T.Box3().setFromObject(next).applyMatrix4(rig.matrixWorld.clone().invert()).min.z:rifle.flash
  ReloadWorks.wear(0,next)
 }
 // Show gun i with these parts: model, sight line, scope and laser.
 function wear(i,f){
  const k=key(f);if((fits[i]??'')===k)return
  if(i===0)wearRifle(f)
  else{
   const m=model(i,f),was=viewModels[i];plain[i]??=was
   if(m!==was){was.visible=false;if(m.parent!==viewRig)viewRig.add(m);m.visible=false;viewModels[i]=m;worn[i]=m;ReloadWorks.wear(i,m);GunFeel.forget(i);GunMotion.forget(i)}
   if(!(i in homes))homes[i]=gunHold[i]
   if(f?.sight){const h=homes[i]||{long:true,r:i===2?[.038,-.079,.155]:[.038,-.079,.204],l:i===2?[-.042,-.076,-.069]:[-.042,-.076,-.148]};gunHold[i]={...h,sight:(m.userData.sightAt??.1)-(i===2?.012:0)}}
   else if(homes[i])gunHold[i]=homes[i];else delete gunHold[i]
  }
  fits[i]=k
  const s=sum(i,f);if(s.fov)gunScoped.add(i);else gunScoped.delete(i)
  seen[i]=f?s:null
 }
 const seen=[],on={}
 // The parts on this player's guns, by gun number; {} puts everything back.
 // Handling lives in the same tables the guns always used.
 function equip(list){
  for(const i of gunIds){
   let f=list[i]||null
   if(!f&&!on[i]&&!fits[i])continue
   // A gun that cannot be built with its parts is carried as it was.
   try{wear(i,f)}catch(e){console.warn('Gun parts',i,e);f=null;fits[i]='?';wear(i,null)}
   const s=on[i]=f?{...sum(i,f),fit:f,key:key(f)}:null,q=s||{rate:1,kick:1,reload:1,spread:1,rounds:stock.propCapacity[i]}
   gunWait[i]=stock.gunWait[i]/q.rate;gunKick[i]=stock.gunKick[i]*q.kick;gunReload[i]=stock.gunReload[i]*q.reload;propCapacity[i]=q.rounds
   if(gunPellets[i])gunPellets[i][1]=stock.gunPellets[i][1]*q.spread
   if(!s)delete on[i]
  }
 }
 // After a replay through a rival's eyes: your own guns again.
 const rewear=()=>{for(const i of gunIds)if((fits[i]||'')!==(on[i]?.key||''))wear(i,on[i]?.fit||null)}
 const pvp=()=>!!basin?.pvp
 const now=i=>pvp()?on[i]||sum(i,null):null
 return {SPOTS,spotOf,spots,part,words,sum,mine,choose,strip,having,clean,key,plan,model,world,ready,wear,rewear,equip,stock,zoom,BRACE,
  // Multipliers for the gun in use, 1 outside a match.
  aim:i=>on[i]?.aim??1,run:i=>on[i]?.run??1,far:i=>on[i]?.reach??1,
  steady:i=>now(i)?.brace&&(stance<.83||stride.prone>.5)?BRACE:1,
  quiet:i=>!!now(i)?.hush,dim:i=>!!now(i)?.dim,light:i=>!!now(i)?.light,laser:i=>now(i)?!!now(i).laser:stock.gunScoped.has(i),
  // The sight on the gun being shown, which in a replay may be a rival's.
  sighted:i=>!!seen[i]?.own,scoped:i=>!!seen[i]?.fov,fov:i=>seen[i]?.fov||0,held:i=>i?viewModels[i]:worn[0]||null,
  get on(){return on}}
})()
