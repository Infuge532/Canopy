// Asset-only release check. No canvas, WebGL context, player or renderer.
// Load the actual character model and evaluate the game's pose code in Node.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const sharp=require('sharp')
const read=n=>fs.readFileSync('src/'+n,'utf8').replace(/^\ufeff/,'')
const builder=fs.readFileSync('build.cjs','utf8')
const engine=new Function('read',builder.slice(builder.indexOf('let three='),builder.indexOf('let assets,scans,grove'))+'return engine')(read)
const config={
 source:'assets/source-art/Portraits/',
 test:'Checks/portrait-data-220.json'
}
const report={faces:[],quality:[],animations:{},warnings:[]}
const warn=console.warn
console.warn=(...args)=>{report.warnings.push(args.map(v=>String(v).slice(0,125)).join(' '));warn(...args)}
function imageInfo(buf){
 return sharp(buf).metadata().then(({width,height})=>({width,height,close(){}}))
}
global.self=globalThis
global.createImageBitmap=async blob=>imageInfo(Buffer.from(await blob.arrayBuffer()))
const personalExpressions=JSON.parse(fs.readFileSync('cast/Residents.json','utf8'))
const app=new Function('DATA','makeTexture',engine+read('world.js').split('const renderer=')[0]+
`
const scene=new T.Scene(),camera={position:new V()},glow=new T.Texture(),fabric=new T.Texture()
const maps={},prefs={detail:0},texLoader={load:(url,fn)=>fn(makeTexture(T,2048))},TAKEN=[]
let now=0,model
const settlementRoutes=[0,1].map(k=>({name:'Town '+k,routes:Array.from({length:5},(_,i)=>[[i*2,k*20],[i*2+1,k*20+1]])}))
function group(parent,x=0,y=0,z=0){let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
const flat=(color,o={})=>new T.MeshBasicMaterial({color,...o})
const std=(color,o={})=>new T.MeshStandardMaterial({color,...o})
function mesh(parent,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o}
function solidY(){return 0}
function resetRefuge(){for(let r of villagers)Object.assign(r,{hp:100,mode:'daily',panic:0,injured:0,fallen:0})}
const glb=async()=>model
`+['residentSkin','residentDetail','villagers'].map(k=>read(k+'.js')).join('\n')+
`
return {T,camera,villagers,portraitCache,prefs,poseResident,updatePortraitMaps,residentWardrobe,residentClips,
 load:async bytes=>{
  for(let i=0;i<10;i++)maps['portrait'+i]=makeTexture(T,640)
  model=await new G.GLTFLoader().parseAsync(bytes,'')
  await buildVillagers();return model
 }}
`)({personalExpressions,portraits:new Array(10).fill('offline')},(T,n)=>new T.Texture({width:n,height:n}))
async function test(){
 const list=JSON.parse(fs.readFileSync(config.source+'index.json'))
 const {T,poseResident,villagers,camera}=app
 const bytes=fs.readFileSync('assets/villager.glb')
 const model=await app.load(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
 assert.equal(villagers.length,10)
 for(const clip of model.animations){
  const count=Math.round(clip.duration*60)+1
  let morphTracks=0
  for(const track of clip.tracks){
   assert(track.values.every(Number.isFinite),track.name)
   if(track.name.endsWith('morphTargetInfluences')){
    morphTracks++
    assert(track.times.length===count||track.times.length===2,clip.name+' '+track.name)
   }
   for(let t of track.times)assert(Math.abs(60*t-Math.round(60*t))<.0001)
  }
  assert(morphTracks>=5)
  report.animations[clip.name]=[count,morphTracks]
 }
 assert.equal(Object.keys(report.animations).length,10)
 const sig=new Set(),browCurves=new Set(),skinCurves=new Set()
 for(const r of villagers){
  let face=r.face,who=r.name,src=list[r.id]
  assert.equal(src.name,who);assert.equal(face.userData.identity,who)
  for(let [k,n] of [['full',2048],['mid',640]]){
   let buf=fs.readFileSync(config.source+who+(k==='full'?'':'-mid')+'.jpg')
   assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),src[k])
   const meta=await imageInfo(buf);assert.equal(meta.width,n);assert.equal(meta.height,n)
  }
  const all=new Map(r.lod.map(m=>[m.name,m]))
  for(const n of ['Iris','Mouth','BrowFibers','CloseDetail','Lashes','Resident','Fingernails','Shoes']){
   assert(all.has(n),who+' lacks '+n)
   let mesh=all.get(n)
   assert.equal(mesh.skeleton,face.skeleton)
   assert(mesh.geometry.attributes.position.array.every(Number.isFinite))
  }
  assert.equal(r.lod.filter(m=>m.name.endsWith('Fiber')).length,1)
  for(let m of r.lod){
   const mat=m.material
   const shader={...T.ShaderLib.standard,uniforms:{}}
   if(mat.isMeshStandardMaterial){
    mat.onBeforeCompile(shader)
    assert(!shader.fragmentShader.includes('undefined'))
   }
  }
  assert(face.material.normalMap&&face.material.roughnessMap)
  assert.equal(face.material.map.image.width,640)
  const atlas=face.material.map;atlas.updateMatrix()
  let uv=face.geometry.attributes.uv,u=new T.Vector2()
  for(let i=0;i<uv.count;i++){
   u.fromBufferAttribute(uv,i).applyMatrix3(atlas.matrix)
   assert(u.x>=-.001&&u.y>=-.001&&u.x<=1.001&&u.y<=1.001,who+' UV')
  }
  for(const [clipName,count] of [['Idle',1111],['Greet',133]]){
   let clip=r.playback.features[clipName].getClip()
   assert.equal(clip.name,clipName+' · '+who)
   assert.equal(clip.duration,Math.fround((count-1)/60))
   let src=Buffer.from(personalExpressions.cast[r.id][clipName],'base64'),seen=new Set()
   for(let track of clip.tracks){
    let mesh=all.get(track.name.split('.')[0])
    assert.equal(track.times.length,count,track.name)
    for(const [label,idx] of Object.entries(mesh.morphTargetDictionary)){
     let col=personalExpressions.channels.indexOf(label)
     assert(col>=0);seen.add(label)
     for(let f=0;f<count;f++){
      const target=src.readUInt16LE(2*(f*17+col))/65535
      assert.equal(track.values[f*track.getValueSize()+idx],Math.fround(target),track.name+' '+label)
     }
    }
   }
   assert.equal(seen.size,17)
  }
  let signature=crypto.createHash('sha256').update(Buffer.from(face.geometry.attributes.position.array.buffer)).digest('hex')
  sig.add(signature);skinCurves.add(src.full)
  let key=(o,id)=>o.morphTargetInfluences[o.morphTargetDictionary[id]]
  let peak={},vals=[],steps=0
  r.root.visible=true;r.wave=1;r.watch=1
  camera.position.copy(r.root.position);camera.position.y+=1.62;camera.position.z+=1.33
  for(let i=0;i<295;i++){
   if(i===143){r.wave=0;r.watch=0}
   r.time+=1/60;steps++
   poseResident(r,0,1/60)
   r.root.updateMatrixWorld(true)
   for(const o of r.lod)if(o.morphTargetInfluences)for(const w of o.morphTargetInfluences)assert(Number.isFinite(w)&&Math.abs(w)<1.1)
   for(let name of ['Jaw','SmileBias','Blink','Welcome','BrowLiftL','BrowLiftR','PalmR']){
    let x=key(face,name);peak[name]=Math.max(peak[name]||0,x)
   }
   vals.push(key(face,'BrowLiftL').toFixed(3))
   for(const [layer,keyName] of [['Lashes','Blink'],['Mouth','Jaw'],['CloseDetail','BrowLiftR'],['Fingernails','PalmR']]){
    assert(Math.abs(key(face,keyName)-key(all.get(layer),keyName))<.0001,who+' '+layer+' split from face')
   }
  }
  browCurves.add(vals.join(','))
  assert(peak.Jaw>.03&&peak.Blink>.2&&peak.BrowLiftL>.07&&peak.PalmR>.05,JSON.stringify({who,peak}))
  assert(all.get('BrowFibers').visible&&all.get('Fingernails').visible)
  camera.position.z+=10;poseResident(r,0,1/60)
  assert(!all.get('BrowFibers').visible&&face.visible)
  assert.equal(all.get('ResidentFar').material.map,face.material.map)
  camera.position.z+=18;poseResident(r,0,1/60)
  assert(!face.visible&&all.get('ResidentFar').visible)
  let travel=0
  r.pace=.84;r.wave=0;r.watch=0;r.pause=0
  camera.position.copy(r.root.position);camera.position.z+=1
  for(let i=0;i<210;i++){
   if(i===105){r.pace=0;r.pause=1.5}
   r.time+=1/60;poseResident(r,0,1/60)
   const w=r.playback.features
   let sum=Object.values(w).reduce((a,t)=>a+t.getEffectiveWeight(),0)
   assert(Math.abs(sum-1)<.001)
   if(i===104)assert(Math.abs(w.Idle.getEffectiveWeight()-.58)<.001)
   if(i===209)assert(Math.abs(w.Idle.getEffectiveWeight()-.31)<.001)
   for(let [layer,label] of [['Lashes','Blink'],['Mouth','Jaw'],['BrowFibers','BrowLiftL'],['Fingernails','PalmR']]){
    assert(Math.abs(key(face,label)-key(all.get(layer),label))<.0001,who+' travel sync')
   }
   travel++
  }
  report.faces.push({who,signature,steps,travel,peak})
 }
 assert.equal(sig.size,10);assert.equal(skinCurves.size,10);assert.equal(browCurves.size,10)
 for(let level of [0,1,2]){
  app.prefs.detail=level
  camera.position.set(4,1.6,0);app.updatePortraitMaps(true)
  let high=app.portraitCache.filter(a=>a.native)
  assert.equal(high.length,[2,3,5][level])
  assert(high.every(a=>a.materials.every(m=>m.map.image.width===2048)))
  camera.position.set(900,2,900);app.updatePortraitMaps(true)
  assert(app.portraitCache.every(a=>!a.native&&a.materials.every(m=>m.map.image.width===640)))
  report.quality.push(high.length)
 }
 assert.deepEqual(report.warnings,[])
 fs.mkdirSync('Checks',{recursive:true})
 fs.writeFileSync(config.test,JSON.stringify(report,null,2))
 console.log('Verified',report.faces.length,'distinct faces and brow curves, 5050 runtime samples, textures by quality',report.quality)
}
test().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1})
