// Run with Node 22+ from Source. This exercises the package's actual Three.js
// GLTFLoader, SkeletonUtils and AnimationMixer without a browser, canvas or GPU.
// Texture payloads are tested by header and binding only. No pixels are decoded.
const fs=require('node:fs'),assert=require('node:assert/strict')
const load=n=>fs.readFileSync('src/'+n,'utf8').replace(/^\uFEFF/,'')
let three=load('three.module.js').replace(/export \{ ([^\n]+?) \};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')
let engine='const T=(()=>{'+three+'})();\n'
for(let [name,obj] of [['utils','U'],['skel','S'],['gltf','G']]){
 const script=load(name+'.js').replace(/import \{([^}]+)\} from '([^']+)';/g,(_,list,mod)=>'const {'+list.replace(/(\w+) as (\w+)/g,'$2:$1')+'}='+(mod==='three'?'T':'U')+';').replaceAll('export function','function').replace(/export \{([^}]+)\};/,(_,list)=>'return {'+list.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')
 engine+='const '+obj+'=(()=>{'+script+'})();\n'
}
const self=globalThis
let payloads=0
async function textureHeader(blob){
 const b=Buffer.from(await blob.slice(0,32).arrayBuffer())
 assert.ok(b.subarray(1,4).toString()==='PNG'||b.readUInt16BE(0)===0xffd8,'embedded JPEG/PNG')
 payloads++
 return {width:1,height:1,close(){}}
}
const sceneCode=`
const V=T.Vector3,scene=new T.Scene(),camera=new T.PerspectiveCamera()
const glow=new T.Texture(),fabric=new T.Texture(),maps={},DATA={},PI=Math.PI
const {cos,sin,max,min,hypot,abs}=Math
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
const smooth=n=>{let x=clamp(n);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+t*(b-a)
const std=(color,params)=>new T.MeshStandardMaterial({color,...params})
const flat=(color,params)=>new T.MeshBasicMaterial({color,...params})
function group(parent){const o=new T.Group();parent.add(o);return o}
function mesh(parent,geo,material,x,y,z){const o=new T.Mesh(geo,material);parent.add(o);o.position.set(x,y,z);return o}
const solidY=()=>0
const settlementRoutes=[0,1].map(i=>({name:'route'+i,routes:[0,1,2,3,4].map(x=>[[x,0],[x,4],[x+2,3],[x+2,0]])}))
function resetRefuge(){
 for(let r of villagers)Object.assign(r,{hp:100,mode:'daily',panic:0,fallen:0,injured:0})
}
async function glb(name){return new G.GLTFLoader().parseAsync(bytes,'')}
for(let i=0;i<10;i++)maps['portrait'+i]=new T.Texture()
`
const context=new Function('self','createImageBitmap','bytes',engine+sceneCode+
 ['residentSkin.js','residentDetail.js','villagers.js'].filter(f=>fs.existsSync('src/'+f)).map(load).join('\n')+
 '\nreturn {buildVillagers,villagers,camera,scene,poseResident,resetVillagers,residentWardrobe,residentClips,portraitCache,T}')
const bytes=fs.readFileSync('assets/villager.glb')
const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString())
const {buildVillagers,villagers,camera,scene,poseResident,resetVillagers,residentWardrobe,residentClips,portraitCache,T}=
 context(self,textureHeader,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
function checkFile(){
 const base=json.meshes.find(m=>m.name==='Resident')
 const names=base.extras.targetNames
 for(const [n,i] of names.map((n,i)=>[n,i]))if(/^(Face|Profile)/.test(n))assert.equal(base.weights[i],0,'identity at neutral')
 for(const [name] of residentWardrobe)assert.ok(names.includes('Face'+name))
 for(const clip of json.animations){
  const tracks=clip.channels.filter(c=>c.target.path==='weights')
  for(const name of ['Resident','Mouth','Iris','CloseDetail','BrowFibers','Lashes','Fingernails']){
   const ch=tracks.find(c=>json.nodes[c.target.node].name===name)
   assert.ok(ch,clip.name+' missing '+name)
   const sample=clip.samplers[ch.sampler],time=json.accessors[sample.input]
   assert.equal(time.count,Math.round(time.max[0]*60)+1,'60 Hz '+clip.name+'/'+name)
  }
 }
 assert.deepEqual(json.animations.map(c=>c.name).sort(),[...residentClips].sort())
}
function sample(r,seconds,look=0){
 for(let i=0;i<Math.ceil(seconds*60);i++){
  r.time+=1/60;r.panic=Math.max(0,r.panic-1/60)
  poseResident(r,look,1/60)
 }
}
function poseName(r,n){return r.lod.find(o=>o.name===n)}
function weight(m,key){
 const i=m.morphTargetDictionary[key],v=m.morphTargetInfluences[i]
 assert.ok(Number.isFinite(v),m.name+'/'+key)
 return v
}
function validateState(){
 const shapes=new Set(),schedules=new Set()
 for(let r of villagers){
  const face=r.face
  assert.equal(face.userData.identity,r.name)
  assert.ok(!Object.keys(face.morphTargetDictionary).some(k=>k.startsWith('Face')))
  const p=face.geometry.attributes.position
  let signature=0
  for(let j=0;j<p.count;j++)if(p.getY(j)>1.52)signature+=p.getZ(j)*(j%37)
  shapes.add(signature.toFixed(3))
  schedules.add(r.playback.speechRate)
  assert.ok(face.material.normalMap&&face.material.roughnessMap)
  assert.ok(r.lod.find(o=>o.name==='Iris').material.map)
  r.root.visible=true;r.root.rotation.y=0
  camera.position.copy(r.root.position).add(new T.Vector3(0,1.61*r.size,1.8))
  r.pace=r.pause=0;r.wave=1;r.watch=1
  sample(r,.61)
  const eyes=r.eyes
  assert.ok(weight(face,'Welcome')>.42,'smile '+r.name)
  assert.ok(Math.abs(weight(face,'Jaw')-weight(poseName(r,'Mouth'),'Jaw'))<.0001)
  assert.ok(Math.abs(weight(face,'PalmR')-weight(poseName(r,'Fingernails'),'PalmR'))<.0001)
  assert.ok(Math.abs(weight(face,'BrowLiftL')-weight(poseName(r,'CloseDetail'),'BrowLiftL'))<.0001)
  camera.position.x+=.52;sample(r,.28)
  const east=weight(eyes,'LookEast')-weight(eyes,'LookWest')
  camera.position.x-=1.04;sample(r,.28)
  const west=weight(eyes,'LookEast')-weight(eyes,'LookWest')
  assert.ok(east-west>.5,'attention '+r.name+' '+east+' '+west)
  const visible=name=>poseName(r,name)?.visible
  assert.ok(visible('BrowFibers')&&visible('Fingernails')&&visible('Iris'))
  camera.position.z+=11;sample(r,.025)
  assert.ok(!visible('BrowFibers')&&!visible('Fingernails')&&visible('Iris')&&visible('Mouth'))
  camera.position.z+=20;sample(r,.025)
  assert.ok(!visible('Resident')&&visible('ResidentFar')&&visible('ShoesFar')&&!visible('Iris')&&!visible('Mouth'))
 }
 assert.equal(shapes.size,10)
 assert.equal(schedules.size,10)
 if(portraitCache.length)assert.equal(portraitCache.filter(Boolean).length,10)
}
function stateSweep(){
 resetVillagers()
 const r=villagers[0]
 camera.position.copy(r.root.position).add(new T.Vector3(0,1.6,2))
 r.root.visible=true
 let frames=0
 for(const name of residentClips){
  Object.assign(r,{mode:({Shelter:'shelter',Cover:'away',Visit:'inside'})[name]||'daily',
   panic:name==='Startle'?.31:0,injured:name==='Flinch'?.26:0,wave:name==='Greet'?1:0,
   pace:name==='Flight'?3.35:name==='Walk'?.92:0,pause:0,hp:name==='Settle'?0:100,fallen:0})
  let maxSmile=0,maxBlink=0,maxJaw=0,maxBrow=0
  const seconds={Flinch:.12,Startle:.23,Greet:2.18,Idle:4,Settle:1.1}[name]||.92
  for(let i=0;i<seconds*60;i++){
   if(name==='Settle')r.fallen=Math.min(1,i/64)
   if(name==='Flinch')r.injured=Math.max(.15,.26-i/60)
   sample(r,1/60);frames++
   const face=r.face
   maxSmile=Math.max(weight(face,'Welcome'),maxSmile)
   maxBlink=Math.max(weight(face,'Blink'),maxBlink)
   maxJaw=Math.max(weight(face,'Jaw'),maxJaw)
   maxBrow=Math.max(weight(face,'BrowLiftL'),maxBrow)
   for(const mesh of r.lod)if(mesh.morphTargetInfluences){
    const q=mesh.morphTargetInfluences
    assert.ok(q.every(x=>Number.isFinite(x)&&x>=-.0001&&x<=1.0001),'invalid '+mesh.name+' '+name)
   }
   for(const {node} of Object.values(r.bones))assert.ok(Number.isFinite(node.position.y+node.quaternion.x))
  }
  if(name==='Greet')assert.ok(maxJaw>.4&&maxBrow>.4&&maxSmile>.55)
  if(name==='Idle')assert.ok(maxBlink>.87)
  assert.equal(r.playback.dominant,name)
 }
 console.log('Sampled',frames,'frames across',residentClips.length,'takes')
}
;(async()=>{
 checkFile()
 await buildVillagers()
 assert.equal(villagers.length,10)
 validateState()
 stateSweep()
 console.log('Verified ten identities, tracking, expression and nail sync, three detail levels and',payloads,'map bindings')
})().catch(e=>{console.error(e.stack?.slice(0,950)||e);process.exitCode=1})
