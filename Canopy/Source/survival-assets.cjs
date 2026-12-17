const fs=require('fs'),crypto=require('crypto')
const headers={'User-Agent':'CanopyGame/1.3 (personal offline game art)'}
async function download(f){
 if(!f.url.startsWith('https://dl.polyhaven.org/file/ph-assets/Models/'))throw Error(f.url)
 let file='cache/'+f.md5+'.asset'
 if(!fs.existsSync(file)){
  let res=await fetch(f.url,{headers,signal:AbortSignal.timeout(24000)})
  if(!res.ok)throw Error(res.status+' '+f.url)
  let b=Buffer.from(await res.arrayBuffer())
  if(crypto.createHash('md5').update(b).digest('hex')!==f.md5)throw Error('hash '+f.url)
  fs.writeFileSync(file,b)
 }
 return fs.readFileSync(file)
}
async function model(name,size){
 let file='packed/'+name+'.gltf'
 let r=await fetch('https://api.polyhaven.com/files/'+name,{headers})
 let d=(await r.json()).gltf[size].gltf
 let g=JSON.parse(await download(d))
 for(let a of [...g.buffers,...g.images]){
  let b=await download(d.include[a.uri])
  a.uri='data:'+(a.uri.endsWith('.bin')?'application/octet-stream':'image/jpeg')+';base64,'+b.toString('base64')
 }
 fs.writeFileSync(file,JSON.stringify(g))
 console.log(name,size,fs.statSync(file).size,g.nodes.length,JSON.stringify(g.accessors.filter(a=>a.type==='VEC3'&&a.min).map(a=>[a.count,...a.min,...a.max].map(v=>+v.toFixed(3)))).slice(0,220))
}
;(async()=>{
 for(let name of ['hatchet','stone_fire_pit','food_apple_01','can_rusted','medical_box','brass_pan_01']){
  if(fs.existsSync('packed/'+name+'.gltf'))continue
  for(let size of (name==='hatchet'?['2k','1k']:['1k','2k'])){
   try{await model(name,size);break}catch(e){console.log(name,e.message)}
  }
 }
})()
