// 2.24 guns and maps, without a browser. npm run test:gunworks
// Builds every gun on GunWorks in Node (three.js), checks sizes, moving parts,
// draw-call and triangle budgets, the AR-07 against its old hands, muzzle and
// sight line; builds the three new PvP maps and checks their spawns, floors
// and symmetry.
const fs=require('fs'),vm=require('node:vm'),path=require('path'),assert=require('node:assert/strict')
process.chdir(__dirname)
const src=n=>fs.readFileSync(path.join('src',n),'utf8').replace(/^\ufeff/,'')
const cut=(text,from,to)=>{const a=text.indexOf(from),b=to?text.indexOf(to,a):text.length;if(a<0||b<0)throw Error('Missing '+from);return text.slice(a,b)}
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,500))}}
let engine='const T=(()=>{'+src('three.module.js').replace(/export \{ ([^\n]+?) \};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')+'})();\n'
for(const [file,obj] of [['utils','U'],['round','B']]){
 const code=src(file+'.js').replace(/import \{([^}]+)\} from '([^']+)';/g,(_,list,mod)=>'const {'+list.replace(/(\w+) as (\w+)/g,'$1:$2')+'}='+(mod=='three'?'T':'U')+';').replaceAll('export function','function').replace(/export \{([^}]+)\};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')
 engine+='const '+obj+'=(()=>{'+code+'})();\n'
}
const helpers=`
const nameSkins=()=>{};const Smash={carry:1,boom(){},pane(){},note(){},merged(){},open(){},close(){},wall(){},soft:(k,f)=>f(),pierce:(o,d,l)=>surfaceShot(o,d,l)}
const V=T.Vector3,PI=Math.PI,TAU=PI*2,{sin,cos,abs,hypot,max,min,sqrt}=Math
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
let seed=25237;function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const rand=(a,b)=>mix(a,b,rnd()),choose=a=>a[Math.floor(rnd()*a.length)]
function canvasTex(){return new T.Texture()}
const glow=new T.Texture(),fabric=new T.Texture(),maps=new Proxy({},{get:()=>new T.Texture()})
function mesh(parent,geo,mat,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m}
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function box(g,m,x,y,z,w,h,d,r=0){return mesh(g,r?new B.RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,h/2,d/2)):new T.BoxGeometry(w,h,d),m,x,y,z)}
function tube(g,m,a,b,r,n=24){const d=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(r,r,d.length(),n),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return o}
const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.72,...o}),flat=(c,o={})=>new T.MeshBasicMaterial({color:c,...o})
const rubber=std(0x1a201f),thread=std(0x4a483f),steel=std(0x3e4542),lens=flat(0x8ae7ec)
const viewRig=new T.Group(),viewModels=[null],overlay=new T.Group(),scene=new T.Group()
let weapon=2,unarmed=false,ammo=30,zoom=0,state='play',reload=0,fireWait=0,elapsed=0,propIndex=0,now=0,camera=null
const Warcamps={sites:null},Helidrop={zones:[]},frontierSites=[],toast=()=>{},noise=()=>{},tone=()=>{},clack=()=>{}
var structures=[],lamps=[],barriers=[],burlap=std(0x827d5c),lumber=std(0xbaa27d),splitWood=std(0xaf9573),blackMetal=std(0x403c34)
var compound=[];const scanGeo={},scanMat=()=>std(0xffffff),BuildFinish={kinds:{},age:m=>m,shade:m=>m}
function ground(){return 0}function consolidate(){}function stainable(){}function placard(){}function surface(n,t,r=.83){return std(t,{roughness:r})}
function barrier(g,x,y,z,w,h,d,angle=0,m='wood'){const o={x:g.position.x+x,y:g.position.y+y,z:g.position.z+z,w,h,d,angle,m};barriers.push(o);return o}
`
const camp=src('camp.js'),world=src('world.js')
const code=[engine,helpers,
 cut(world,'const DUEL_LOTS=','function duelGround'),cut(camp,'function part(','function prop('),cut(camp,'function sandbag(','// Shear each plank'),
 cut(src('viewProps.js'),'const propNames=','function scopedIn'),src('offload.js'),src('gunFinish.js'),src('arsenal.js'),src('gunWorks.js'),src('kit.js'),src('mapLevels.js'),src('radiance.js'),src('grandKit.js'),src('meridian.js'),src('drydock.js'),src('laststop.js'),src('duelMaps.js'),
 ';Object.assign(globalThis,{T,Arsenal,GunWorks,DuelMaps,gunCards,gunHold,gunScoped,viewModels,kitRifle,barriers,structures,DUEL_LOTS})'].join('\n')
const canvasStub=new Proxy({},{get:(o,k)=>k==='getImageData'||k==='createImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray((w||x)*(h||y)*4),width:w||x,height:h||y}):k==='measureText'?()=>({width:10}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):o[k]??(()=>{}),set:(o,k,v)=>{o[k]=v;return true}})
const ctx={console,Math,JSON,Object,Array,Set,Map,String,Number,Error,Symbol,Promise,Proxy,Float32Array,Uint32Array,Uint16Array,Uint8Array,Int32Array,Int16Array,Int8Array,Uint8ClampedArray,Float64Array,ArrayBuffer,DataView,WeakMap,WeakSet,TextDecoder,
 Campaign:{active:false},TheatreWorld:{active:false},self:{},window:{},document:{createElement:()=>({width:0,height:0,getContext:()=>canvasStub})}}
vm.createContext(ctx);vm.runInContext(code,ctx,{filename:'gunworks.js'})
const w=ctx,T=w.T,N=w.gunCards.length
const size=o=>new T.Box3().setFromObject(o).getSize(new T.Vector3())
let built=false
check('every gun builds',()=>{w.Arsenal.prepare();built=true;for(let i=4;i<N;i++)if(w.gunCards[i])assert.ok(w.viewModels[i],'gun '+i)})
const MODERN=Object.keys(w.GunWorks.specs).map(Number).filter(i=>i>3&&w.gunCards[i])
check('found guns are built by GunWorks, every long gun with a working bolt',()=>{
 assert.ok(built);assert.ok(MODERN.length>=29,'only '+MODERN.length)
 for(const i of MODERN){const u=w.viewModels[i].userData;assert.ok(u.bolt?.userData.home,'bolt '+i)}
})
check('long guns are long-gun sized, pistols pistol sized',()=>{
 for(const i of MODERN){const s=size(w.viewModels[i]);assert.ok(s.z>.6&&s.z<1.5,'length '+i+' '+s.z.toFixed(3));assert.ok(s.x<.13&&s.y<.36,'bulk '+i+' '+s.x.toFixed(3)+' '+s.y.toFixed(3))}
 for(const i of [16,17,36,37,41]){const s=size(w.viewModels[i]);assert.ok(s.z>.18&&s.z<.42&&s.y<.32,'pistol '+i+' '+s.z.toFixed(3)+' '+s.y.toFixed(3));assert.ok(w.viewModels[i].userData.slide?.userData.home,'slide '+i)}
})
check('draw calls and triangles stay in budget',()=>{
 for(let i=4;i<N;i++){if(!w.gunCards[i])continue;let meshes=0,tris=0;w.viewModels[i].traverse(o=>{if(o.isMesh){meshes++;tris+=o.geometry.attributes.position.count/3}});assert.ok(meshes<=16,'merged '+i+': '+meshes);assert.ok(tris<70000,'triangles '+i+': '+tris)}
})
check('iron and red-dot sights sit on the sight line in gunHold',()=>{
 for(const i of MODERN.filter(i=>!w.gunScoped.has(i))){const top=new T.Box3().setFromObject(w.viewModels[i]).max.y;assert.ok(Math.abs(top-w.gunHold[i].sight)<.03,'gun '+i+' top '+top.toFixed(3))}
})
check('scoped guns carry a scope over the bore',()=>{for(const i of MODERN.filter(i=>w.gunScoped.has(i))){const top=new T.Box3().setFromObject(w.viewModels[i]).max.y;assert.ok(top>.11&&top<.17,'gun '+i+' top '+top.toFixed(3))}})
check('AR-07 keeps its muzzle, grip, support hand and sight line',()=>{
 const g=new T.Group();w.kitRifle(g);assert.ok(g.userData.modern)
 const body=g.children.find(o=>o.userData.modern),b=new T.Box3().setFromObject(body)
 assert.ok(Math.abs(b.min.z+.612)<.02,'muzzle at '+b.min.z.toFixed(3));assert.ok(b.max.z>.26&&b.max.z<.32,'butt at '+b.max.z.toFixed(3))
 assert.ok(b.min.y>-.24&&b.min.y<-.15,'magazine foot '+b.min.y.toFixed(3))
 const optic=g.children.find(o=>o.userData.optic);assert.ok(optic,'optic group');assert.ok(Math.abs(optic.position.y-g.userData.sightY)<1e-6,'aim height follows the optic')
 assert.ok(g.userData.sightY>.08&&g.userData.sightY<.11,'sight over the rail, not on stilts '+g.userData.sightY)
 assert.ok(optic.children.some(o=>o.renderOrder===4),'reticle');const ob=new T.Box3().setFromObject(optic)
 assert.ok(ob.min.y<.042&&ob.min.y>.03,'optic stands on the rail '+ob.min.y.toFixed(3));assert.ok(ob.max.x-ob.min.x<.07,'optic width '+(ob.max.x-ob.min.x).toFixed(3))
 // The right glove holds the grip at (.006,-.085,.074): grip material must be near.
 let near=Infinity;const v=new T.Vector3();body.updateMatrixWorld(true);body.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let k=0;k<p.count;k+=7){v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld);near=Math.min(near,v.distanceTo(new T.Vector3(.006,-.085,.074)))}})
 assert.ok(near<.03,'nothing under the right hand '+near.toFixed(3))
})
check('gunsmith 40-round magazine covers the 30',()=>{const m=w.GunWorks.longMag(),b=new T.Box3().setFromObject(m);assert.ok(b.min.y<.036-.04-.2,'too short '+b.min.y.toFixed(3));assert.ok(b.max.x-b.min.x>.0245,'not wider')})
// ---------- maps
for(const id of ['yard','ruins','meridian','drydock','laststop'])check('PvP map '+id+': builds, spawns are free, floors join up, both ends match',()=>{
 const before=w.barriers.length,m=w.DuelMaps.build(id),L=w.DUEL_LOTS.find(l=>l.id===id),mine=w.barriers.slice(before)
 assert.ok(m.built&&mine.length>12,'cover '+mine.length)
 const inBox=(o,x,z,pad)=>{const dx=x-o.x,dz=z-o.z,c=Math.cos(o.angle),s=Math.sin(o.angle),u=dx*c-dz*s,v=dx*s+dz*c;return Math.abs(u)<o.w/2+pad&&Math.abs(v)<o.d/2+pad&&o.y-o.h/2<L.y+1.6&&o.y+o.h/2>L.y+.2}
 for(const end of [1,-1])for(const sp of m.spawns(end)){
  assert.ok(Math.abs(sp.x-m.X)<m.EDGE[0]-.4&&Math.abs(sp.z-m.Z)<m.EDGE[1]-.3,'spawn out of bounds '+id)
  for(const o of mine)assert.ok(!inBox(o,sp.x,sp.z,.45),'spawn in cover at '+(sp.x-m.X).toFixed(1)+','+(sp.z-m.Z).toFixed(1))
  const f=new T.Vector3(-Math.sin(sp.yaw),0,-Math.cos(sp.yaw));assert.ok(f.z*end<0,'spawn faces away from the middle')
 }
 // The big maps have places one above another: grand-qa.cjs walks those.
 const big=id==='meridian'||id==='drydock'||id==='laststop'
 // Ramps meet the ground at one end and their deck at the other.
 const fl=(u,v)=>L.floor(u,v)
 if(!big)for(let u=-L.hw;u<=L.hw;u+=.25)for(let v=-L.hd;v<L.hd;v+=.1){const a=fl(u,v),b=fl(u,v+.1);assert.ok(Math.abs(a-b)<.95,'step of '+(a-b).toFixed(2)+' m at '+u+','+v.toFixed(1))}
 // Cover is the same at both ends: every barrier has a twin mirrored in w
 // or turned about the middle.
 const key=o=>[Math.round(o.x-L.x),Math.round(Math.abs(o.z-L.z)),Math.round(o.h*10)].join()
 const keyRot=o=>[Math.round(Math.abs(o.x-L.x)),Math.round(Math.abs(o.z-L.z)),Math.round(o.h*10)].join()
 const count=new Map();for(const o of mine)count.set(keyRot(o),(count.get(keyRot(o))||0)+1)
 const odd=[...count].filter(([k,n])=>n%2&&!k.startsWith('0,0')&&!/^-?\d+,0,/.test(k)&&!/^0,/.test(k));assert.ok(big||odd.length<=2,'unmatched cover '+odd.slice(0,4).join(' | '));void key
 const z=m.zone;assert.ok(Math.abs(z.u)<L.hw&&Math.abs(z.w)<L.hd)
})
check('new maps are only built by a PvP match, never in the solo world',()=>{
 assert.ok(!src('camp.js').includes('DuelMaps.build'),'camp.js builds them');assert.ok(src('pvp.js').includes('if(DuelMaps.has(b.map))DuelMaps.build(b.map)'))
 assert.ok(src('pvp.js').includes('VERSION=34'))
})
if(failed.length){console.log(failed.length+' failed');process.exit(1)}
console.log('gunworks checks passed')
