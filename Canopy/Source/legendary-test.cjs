// Legendary and mythic guns, exact stats and random loot, without a browser.
// npm run test:legendary. Builds every gun model with three.js in Node, checks
// the stat tables, the numbers shown in the backpack, and the loot odds.
const fs=require('fs'),vm=require('node:vm'),path=require('path'),assert=require('node:assert/strict')
process.chdir(__dirname)
const src=n=>fs.readFileSync(path.join('src',n),'utf8').replace(/^\ufeff/,'')
const cut=(text,from,to)=>{const a=text.indexOf(from),b=to?text.indexOf(to,a):text.length;if(a<0||b<0)throw Error('Missing '+from);return text.slice(a,b)}
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,500))}}

// three.js and its add-ons, put together the way build.cjs does it.
let engine='const T=(()=>{'+src('three.module.js').replace(/export \{ ([^\n]+?) \};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')+'})();\n'
for(const [file,obj] of [['utils','U'],['round','B']]){
 const code=src(file+'.js').replace(/import \{([^}]+)\} from '([^']+)';/g,(_,list,mod)=>'const {'+list.replace(/(\w+) as (\w+)/g,'$1:$2')+'}='+(mod=='three'?'T':'U')+';').replaceAll('export function','function').replace(/export \{([^}]+)\};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')
 engine+='const '+obj+'=(()=>{'+code+'})();\n'
}
const helpers=`
const Smash={carry:1,boom(){},pane(){},note(){},merged(){},open(){},close(){},wall(){},soft:(k,f)=>f(),pierce:(o,d,l)=>surfaceShot(o,d,l)}
const V=T.Vector3,PI=Math.PI,TAU=PI*2,{sin,cos,abs,hypot,max,min,sqrt}=Math
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
function canvasTex(){return new T.Texture()}
const glow=new T.Texture(),fabric=new T.Texture()
function mesh(parent,geo,mat,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m}
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function box(g,m,x,y,z,w,h,d,r=0){return mesh(g,r?new B.RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)}
const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.72,...o}),flat=(c,o={})=>new T.MeshBasicMaterial({color:c,...o})
const viewRig=new T.Group(),viewModels=[null]
let weapon=2,unarmed=false,ammo=30,zoom=0,state='play',reload=0,fireWait=0,elapsed=0,propIndex=0
let saveWorldExtras=()=>({}),restoreWorldExtras=()=>{}
let reserved=()=>false
let camera=null
const scene=new T.Group(),Warcamps={sites:null},Helidrop={zones:[]},frontierSites=[]
const toast=()=>{},noise=()=>{},tone=()=>{},clack=()=>{}
`
const code=[engine,helpers,
 cut(src('viewProps.js'),'const propNames=','function scopedIn'),
 src('offload.js'),src('gunFinish.js'),
 src('arsenal.js'),src('gunWorks.js'),
 'const Gunsmith={code:g=>levels[g]||0,spare:()=>[[0,"mag"]]},levels={};',
 src('crates.js'),
 cut(src('viewProps.js'),'// How far each found scope zooms in.','function hideGlass'),
 ';Object.assign(globalThis,{T,clamp,Arsenal,Crates,levels,gunCards,shelvedGuns,gunHold,gunTier,tierNames,propNames,propCapacity,gunWait,gunKick,gunReach,gunReload,gunTone,gunLoud,gunHit,gunAuto,gunScoped,gunPellets,gunFade,gunGlass,gunPower,glassFovShift,viewModels,viewRig})'
].join('\n')
const ctx={console,Math,JSON,Object,Array,Set,Map,String,Number,Error,Symbol,Promise,Float32Array,Uint32Array,Uint16Array,Uint8Array,Int32Array,Int16Array,Int8Array,Uint8ClampedArray,Float64Array,ArrayBuffer,DataView,WeakMap,WeakSet,TextDecoder,
 Campaign:{active:false},TheatreWorld:{active:false},self:{},window:{},document:undefined}
vm.createContext(ctx)
vm.runInContext(code,ctx,{filename:'legendary.js'})
const w=ctx,A=w.Arsenal,C=w.Crates,N=w.gunCards.length
const GONE=[11,34,43,44,46],NEW=[12,13,14,15],GUNS22=Array.from({length:14},(_,i)=>i+36).filter(i=>!GONE.includes(i)),RARE=[...NEW,32,33,35,...GUNS22.filter(i=>i>=40)],
 LONG=[...NEW,...Array.from({length:18},(_,i)=>i+18).filter(i=>!GONE.includes(i)),...GUNS22.filter(i=>![36,37,41].includes(i))]

check('45 guns in 50 numbers, every table has a row for each',()=>{
 assert.equal(N,50)
 for(const k of ['propNames','propCapacity','gunWait','gunKick','gunReach','gunReload','gunTone','gunLoud','gunHit','gunTier'])assert.equal(w[k].length,N,k)
 for(let i=4;i<N;i++)if(w.gunCards[i])assert.ok(w.gunHold[i],'hold '+i)
 assert.deepEqual([...w.gunCards.flatMap((c,i)=>c?[]:[i])],GONE)
 assert.equal(w.shelvedGuns[34].name,'Stormcaller','the shelved design is kept')
 assert.deepEqual(NEW.map(i=>w.tierNames[w.gunTier[i]]),['Legendary','Legendary','Mythic','Mythic'])
})
check('older guns hit exactly as before',()=>{
 const old=(a,g,d)=>{if(g===3)return a===105?a:400;if(a===105)return a;if(g===2)return a*.72*(1-.45*w.clamp((d-14)/26));if(g===5||g===6)return a*[0,0,0,0,0,.42,.37][g]*(g===5?8:12)*(1-.8*w.clamp((d-(g===5?9:4))/(g===5?22:11)));if(g>3)return a*[1,1,.72,1,2.1,.42,.37,1.3,1.08,4.2,5.2][g];return a}
 for(let g=0;g<11;g++)for(const d of [0,5,9,14,20,30,45,60])for(const a of [41,28,105]){
  const n=g===5?8:g===6?12:1;assert.ok(Math.abs(w.gunPower(a,g,d,100,n)-old(a,g,d))<1e-9,g+' at '+d+' m, '+a)
 }
})
check('new guns: how many chest hits drop a rival',()=>{
 const hits=g=>Math.ceil(100/w.gunPower(41,g,5,100,w.gunPellets[g]?.[0]??1))
 assert.deepEqual(NEW.map(hits),[1,1,2,1])
 assert.ok(w.gunPower(41,12,40,100,10)<w.gunPower(41,12,5,100,10)*.5,'Dragonbreath fades with range')
 assert.equal(w.gunPower(105,13,10),105,'head shot stays a head shot')
})
check('auto, scoped and pellets',()=>{
 for(const g of [12,14])assert.ok(w.gunAuto.has(g),'auto '+g)
 for(const g of [13,15])assert.ok(w.gunScoped.has(g)&&w.gunGlass[g]<0,'scope '+g)
 assert.equal(JSON.stringify(w.gunPellets[12]),'[10,0.05]');assert.equal(w.glassFovShift(13,1),7,'the view round a scope barely narrows')
 assert.equal(w.gunGlass[9],-22,'Blackwater scope unchanged')
})
check('backpack numbers for the AR-07 are exact',()=>{
 const s=A.stats(0);assert.equal(Math.round(s.body),41);assert.equal(Math.round(s.rate),508);assert.equal(s.reach,68);assert.equal(s.kills,3)
 assert.equal(A.bars(0).map(b=>b[2]).join(' | '),'41 | 508 rpm | 68 m | 30')
 const d=Object.fromEntries(A.details(0));assert.equal(d['Chest hit'],'41');assert.equal(d['Leg hit'],'28');assert.equal(d['Reload'],'1.56 s');assert.equal(d['Chest hits to drop'],'3 hits, without armour')
})
check('shotgun numbers show pellets and the fade',()=>{
 const d=Object.fromEntries(A.details(5));assert.equal(d['Chest hit'],'17 × 8 pellets = 138');assert.equal(d['Full damage to'],'9 m');assert.equal(d['Pellet spread'],'34 mrad')
 assert.equal(A.bars(12)[0][2],'23 × 10')
})
check('sniper reads as one hit',()=>{assert.equal(A.bars(3)[0][2],'One hit');assert.equal(Object.fromEntries(A.details(3))['Chest hit'],'Drops anyone')})
check('every gun has a full, sensible stats list',()=>{
 for(let i=0;i<N;i++){if(!w.gunCards[i])continue;const d=A.details(i);assert.ok(d.length>=10,'gun '+i);for(const [k,v] of d)assert.ok(k&&v&&!/NaN|undefined|Infinity/.test(v),i+' '+k+' '+v)}
})
check('tune-ups change the shown numbers',()=>{
 const before=A.stats(33);w.levels[33]=3*4+2
 const after=A.stats(33);assert.ok(Math.abs(after.body-before.body*1.24)<1e-9);assert.ok(Math.abs(after.reach-90*1.2)<1e-9)
 assert.ok(Object.fromEntries(A.details(33))['Tune-ups'].includes('+24%'));delete w.levels[33]
})
check('legendary and mythic cards',()=>{assert.equal(A.foundTitle(12),'Legendary gun');assert.equal(A.foundTitle(14),'Mythic gun');assert.equal(A.foundTitle(10),'One of a kind');assert.equal(A.foundTitle(5),'New gun')})

// Every model, built and merged the way the game does.
let built=false
check('every found gun builds',()=>{A.prepare();built=true;for(let i=4;i<N;i++)assert.equal(!!w.viewModels[i]?.isGroup,!GONE.includes(i),'gun '+i)})
check('new guns are the size of a long gun and have a working bolt',()=>{
 assert.ok(built)
 const size=i=>new w.T.Box3().setFromObject(w.viewModels[i]).getSize(new w.T.Vector3())
 const viper=size(7)
 for(const i of LONG){
  const s=size(i);assert.ok(s.z>viper.z*.6&&s.z<viper.z*1.5,'length '+i+' '+s.z.toFixed(3));assert.ok(s.x<.13&&s.y<.34,'bulk '+i+' '+s.x.toFixed(3)+' '+s.y.toFixed(3))
  const u=w.viewModels[i].userData;assert.ok(u.bolt?.userData.home,'bolt '+i)
  let meshes=0,tris=0;w.viewModels[i].traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.reload){meshes++;tris+=o.geometry.attributes.position.count/3}});assert.ok(meshes<=16,'merged '+i+': '+meshes);assert.ok(tris<60000,'triangles '+i+': '+tris)
 }
})
check('iron sights line up with the top of the gun',()=>{
 for(const i of LONG.filter(i=>!w.gunScoped.has(i))){const top=new w.T.Box3().setFromObject(w.viewModels[i]).max.y;assert.ok(Math.abs(top-w.gunHold[i].sight)<.03,'gun '+i+' top '+top.toFixed(3)+' sight '+w.gunHold[i].sight)}
})

// Loot odds.
const owned=new Set([0])
w.Arsenal.has=i=>owned.has(i)
const roll=(where,n=60000)=>{const tiers=Array(7).fill(0),guns=new Set();let none=0;for(let k=0;k<n;k++){const g=C.rollGun(where);if(g===undefined){none++;continue}tiers[w.gunTier[g]]++;guns.add(g)}return {tiers,guns,none,n}}
check('rolls follow the odds for each place',()=>{
 for(const [where,odds] of Object.entries({crate:[34,28,18,8,0,3.2,.8],stash:[8,14,22,14,0,15,7],arms:[12,20,26,14,0,9,3]})){
  const r=roll(where),total=odds.reduce((a,b)=>a+b)
  for(let t=0;t<7;t++)assert.ok(Math.abs(r.tiers[t]/r.n-odds[t]/total)<.012,where+' tier '+t+': '+(r.tiers[t]/r.n).toFixed(3)+' vs '+(odds[t]/total).toFixed(3))
 }
})
check('legendary and mythic guns turn up, rarest in a yard crate',()=>{
 const crate=roll('crate'),stash=roll('stash')
 for(const g of RARE){assert.ok(crate.guns.has(g)&&stash.guns.has(g),'gun '+g)}
 assert.ok(stash.tiers[6]>crate.tiers[6]*4,'mythic is likelier in a stash')
})
check('never the starting rifle or Midas, never a gun you have',()=>{
 owned.add(7);owned.add(12);const r=roll('arms',20000);assert.ok(!r.guns.has(0)&&!r.guns.has(10)&&!r.guns.has(7)&&!r.guns.has(12)&&!GONE.some(g=>r.guns.has(g)))
 // The other legendaries take the whole legendary share.
 assert.ok(Math.abs(r.tiers[5]/r.n-9/86)<.015);owned.delete(7);owned.delete(12)
})
check('nothing to roll once you have every gun',()=>{for(let i=0;i<N;i++)owned.add(i);assert.equal(C.rollGun('stash'),undefined);owned.clear();owned.add(0)})
check('chance: a plain box holds a gun about one time in twelve',()=>{let n=0;for(let k=0;k<40000;k++)if(C.rollGun('box',.08)!==undefined)n++;assert.ok(Math.abs(n/40000-.08)<.006,String(n/40000))})
check('arms crate: a gun while any is missing, else cash and a part',()=>{
 for(let k=0;k<300;k++)assert.ok(C.campLoot(k%3,true).gun!==undefined)
 for(let i=0;i<N;i++)owned.add(i);const l=C.campLoot(0,true);assert.equal(l.gun,undefined);assert.ok(l.cash>=160&&l.part);owned.clear();owned.add(0)
})
check('stashes: one Midas, eight rolled',()=>{
 let guns=0
 for(let k=0;k<4000;k++)if(C.stashLoot('roll').gun!==undefined)guns++
 assert.ok(Math.abs(guns/4000-.5)<.04,'half hold a gun: '+guns/4000)
 for(const kind of ['midas','gun','gold','idol','pearls','parts','kit'])assert.ok(C.stashLoot(kind).title,'old save kind '+kind)
 assert.equal(C.stashLoot('midas').gun,10)
})
check('supply drops and yard crates vary',()=>{
 const seen=new Set();for(let k=0;k<400;k++){const d=C.dropLoot(),c=C.campLoot(1,false);seen.add(d.gun);seen.add(c.gun);for(const [it] of [...d.items,...c.items])assert.equal(typeof it,'string')}
 assert.ok(seen.size>8,'many different guns: '+seen.size)
})
check('saves with 4, 11, 16 or 36 guns still load',()=>{assert.ok(/\[4,11,16,36,propCapacity\.length\]\.includes\(d\.propStock\.length\)/.test(src('save.js')))})
check('2.22: eleven of the fourteen new guns, with the right rarity, and one name each',()=>{
 assert.deepEqual(GUNS22.map(i=>w.gunCards[i].name),['Rivet Gun','Flare Pistol','Brush Cutter','Harpoon Rifle','Yellowjacket','Ricochet','Ironwood','Lantern','Hydra','Storm Crown','Starfall'])
 assert.deepEqual(GUNS22.map(i=>w.tierNames[w.gunTier[i]]),['Uncommon','Uncommon','Uncommon','Rare',...Array(4).fill('Legendary'),'Mythic','Mythic','Mythic'])
 const names=w.gunCards.filter(Boolean).map(c=>c.name.toLowerCase());assert.equal(new Set(names).size,names.length,'two guns share a name')
 assert.equal(new Set(w.propNames.slice(1).filter(Boolean)).size,w.gunCards.filter(Boolean).length-1)
 assert.ok(w.gunPellets[47]&&w.gunScoped.has(48)&&w.gunGlass[48]<0,'shotguns and the scope')
 for(const i of [38,40,42,45])assert.ok(w.gunAuto.has(i),'auto '+i)
 for(const i of [36,37,39,41,47,48,49])assert.ok(!w.gunAuto.has(i),'one per pull '+i)
})
check('2.22: the new legendary and mythic guns drop through the same tables and crate glow',()=>{
 const crate=roll('crate');for(const g of GUNS22)assert.ok(crate.guns.has(g),'gun '+g)
 const c=src('crates.js');assert.ok(c.includes('tier===6?0xff3d6e:tier===5?0xff8a2a'))
})
check('each camp hangs its own gun and the yard rack has none of them',()=>{
 const k=src('campKit.js');assert.ok(k.includes("Crates.mount('w'+i,7+i%3,"));assert.ok(k.includes('[[1,0,4,5],[5,0,1,6],[3,0,4,5]]'))
})
check('wall gun: shown until you own it, then taken off',()=>{
 const q=C.mount('wt',7,0,1,0,0);w.camera={position:new w.T.Vector3(0,1.6,1)};w.elapsed=1
 vm.runInContext('camera=globalThis.camera',ctx)
 C.step(.016);assert.equal(q.o.visible,true)
 owned.add(7);C.step(.016);assert.equal(q.o.visible,false);owned.delete(7)
})
if(failed.length){console.log(failed.length+' failed');process.exit(1)}
console.log('legendary checks passed')
