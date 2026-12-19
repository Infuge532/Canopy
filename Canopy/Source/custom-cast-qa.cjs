// Checks the drop-in character loader without a browser. It loads the game's
// own Three.js, GLTFLoader and src/customCast.js, places the stand-in plus any
// enabled character from data/characters/custom, and walks them through a
// minute of play. Run from Canopy/Source:  node custom-cast-qa.cjs
const fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm'),assert=require('assert')
process.chdir(__dirname)
const read=n=>fs.readFileSync('src/'+n,'utf8').replace(/^\ufeff/,'')
// Same module wrapping as build.cjs.
let three=read('three.module.js').replace(/export \{ ([^\n]+?) \};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')
let engine='const T=(()=>{'+three+'})();\n'
for(const [src,obj] of [['utils','U'],['skel','S'],['gltf','G']]){
 let code=read(src+'.js').replace(/import \{([^}]+)\} from '([^']+)';/g,(_,list,mod)=>'const {'+list.replace(/(\w+) as (\w+)/g,'$1:$2')+'}='+(mod=='three'?'T':'U')+';').replaceAll('export function','function').replace(/export \{([^}]+)\};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')
 engine+='const '+obj+'=(()=>{'+code+'})();\n'
}
// Stand-in enabled in a scratch copy, plus every enabled character of yours.
const custom='../../data/characters/custom',scratch=fs.mkdtempSync(path.join(os.tmpdir(),'canopy-cast-'))
for(const f of fs.readdirSync(custom))fs.copyFileSync(path.join(custom,f),path.join(scratch,f))
const standin=JSON.parse(fs.readFileSync(path.join(scratch,'standin.json'),'utf8'));standin.enabled=true
fs.writeFileSync(path.join(scratch,'standin.json'),JSON.stringify(standin))
const castData=require('./custom-cast.cjs')(scratch)
fs.rmSync(scratch,{recursive:true})
// Bad settings must stop the build with a plain message.
const bad=fs.mkdtempSync(path.join(os.tmpdir(),'canopy-bad-'))
fs.copyFileSync(path.join(custom,'standin.glb'),path.join(bad,'x.glb'))
for(const [json,words] of [['{"hieght":1.8}','unknown setting'],['{"height":"tall"}','should be a number'],['{"height":40}','between'],['{"spots":[{"at":3}]}','place name']]){
 fs.writeFileSync(path.join(bad,'x.json'),json)
 assert.throws(()=>require('./custom-cast.cjs')(bad),e=>e.message.includes(words),'Bad setting '+json+' was not caught')
}
fs.rmSync(bad,{recursive:true})
const world=`
const V=T.Vector3,PI=Math.PI,TAU=PI*2,{sin,cos,abs,hypot,max,min,sqrt}=Math
const DATA={customCast:CAST}
const scene=new T.Scene(),glow=null
const group=(p)=>{const g=new T.Group();p.add(g);return g}
const mesh=(p,geo,mat)=>{const m=new T.Mesh(geo,mat);p.add(m);return m}
const flat=(c,o={})=>new T.MeshBasicMaterial({color:c,...o})
const solidY=(x,z)=>.4+.05*x
const entries=[['Temple Trail',-8.15,15.7,.045,.087]]
const player={hp:100,root:{position:new T.Vector3(30,0,40)}}
`+read('customCast.js')+';\n({CustomCast,player,scene,T,solidY})'
const warnings=[]
const sandbox={CAST:castData,console:{log:console.log,error:()=>{},warn:m=>warnings.push(String(m))},atob:s=>Buffer.from(s,'base64').toString('latin1'),
 TextDecoder,Uint8Array,ArrayBuffer,DataView,Math,JSON,Promise,Error,Object,Array,Map,Set,WeakMap,Number,String,Float32Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Uint8ClampedArray,Int32Array,Float64Array,Symbol,Infinity,NaN,isFinite,parseFloat,parseInt,setTimeout,clearTimeout,self:{},
 URL,Blob,navigator:{userAgent:'node'}}
vm.createContext(sandbox)
const {CustomCast,player,scene,T,solidY}=vm.runInContext(engine+world,sandbox,{filename:'custom-cast-qa'})
;(async()=>{
 await CustomCast.prepare()
 const people=CustomCast.list()
 assert(people.length>=1,'No character was placed. Warnings: '+warnings.join(' | '))
 const box=o=>{o.updateMatrixWorld(true);const b=new T.Box3(),p=new T.Box3()
  o.traverse(m=>{if(m.isSkinnedMesh){m.computeBoundingBox();p.copy(m.boundingBox).applyMatrix4(m.matrixWorld);b.union(p)}});return b}
 const roots=scene.children,si=people.findIndex(p=>p.id==='standin'),me=()=>CustomCast.list()[si]
 for(let i=0;i<3600;i++)CustomCast.step(1/60)
 const one=me(),root=roots[si],b=box(root)
 console.log('Stand-in after 60 s alone:',JSON.stringify(one))
 assert.strictEqual(one.id,'standin');assert(one.sourceHeight>100,'Stand-in should arrive in centimetres')
 assert(Math.abs(b.max.y-b.min.y-1.78)<.08,'Height should fit 1.78 m, got '+(b.max.y-b.min.y).toFixed(3))
 assert(Math.abs(b.min.y-solidY(root.position.x,root.position.z))<.08,'Feet should be on the ground, off by '+(b.min.y-solidY(root.position.x,root.position.z)).toFixed(3))
 const home=[-8.15+1.5,15.7-5],away=Math.hypot(root.position.x-home[0],root.position.z-home[1])
 assert(away<=6.05,'Wandered '+away.toFixed(2)+' m, limit 6 m')
 assert(one.clips.idle==='Idle'&&one.clips.walk==='Walk'&&one.clips.greet==='Wave','Clip names not matched')
 // While walking, the body must stay over its root: root motion was removed.
 let walked=0,maxDrift=0
 for(let i=0;i<1200;i++){
  CustomCast.step(1/60)
  if(me().playing==='Walk'){walked++;const c=box(root).getCenter(new T.Vector3());maxDrift=Math.max(maxDrift,Math.hypot(c.x-root.position.x,c.z-root.position.z))}
 }
 assert(walked>60,'Stand-in never walked in 20 s')
 assert(maxDrift<.35,'Body slid '+maxDrift.toFixed(2)+' m from its root while walking')
 // Walk up: it stops, turns toward the player and waves once.
 player.root.position.set(root.position.x,0,root.position.z+3)
 const seen=new Set()
 for(let i=0;i<240;i++){CustomCast.step(1/60);seen.add(me().playing)}
 const face=Math.atan2(player.root.position.x-root.position.x,player.root.position.z-root.position.z),r=root.rotation.y
 assert(Math.abs(Math.atan2(Math.sin(face-r),Math.cos(face-r)))<.2,'Did not turn toward the player')
 assert(seen.has('Wave')&&me().playing==='Idle','Expected one wave and then idle, saw '+[...seen].join(', '))
 // Far away it is hidden and frozen.
 player.root.position.set(root.position.x+200,0,root.position.z)
 CustomCast.step(1/60);assert(!me().visible,'Should hide past draw distance')
 for(const p of CustomCast.list().filter(p=>!p.id.startsWith('standin')))console.log('Your character:',JSON.stringify(p))
 if(warnings.length)console.log('Warnings:\n '+warnings.join('\n '))
 console.log('Custom characters QA passed for '+people.length+' character(s)')
})().catch(e=>{console.error('FAILED: '+e.message);process.exit(1)})
