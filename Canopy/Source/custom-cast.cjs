// Reads drop-in characters for build.cjs. Each <name>.glb in
// data/characters/custom becomes one character in the game (CustomCast in
// src/customCast.js). An optional <name>.json beside it sets the details.
// See docs/METAHUMANS.md for the export steps and every setting.
const fs=require('fs'),path=require('path')
const settings={
 enabled:'boolean',height:'number',spots:'object',idle:'string',walk:'string',greet:'string',
 wander:'number',walkSpeed:'number',notice:'number',drawDistance:'number',turn:'number',
 inPlace:'boolean',hairClip:'boolean',story:'boolean',note:'string'
}
const ranges={height:[.3,4],wander:[0,60],walkSpeed:[.2,6],notice:[0,30],drawDistance:[10,160],turn:[-360,360]}
// The game has no Draco, meshopt or KTX2 decoder, so these files would not open.
const unsupported={
 KHR_draco_mesh_compression:'Draco mesh compression. In Blender export, turn Compression off.',
 EXT_meshopt_compression:'meshopt compression. Export without it.',
 KHR_texture_basisu:'KTX2/Basis textures. Use PNG or JPEG textures.'
}
function check(id,cfg){
 for(const [k,v] of Object.entries(cfg)){
  if(!(k in settings))throw Error(id+'.json: unknown setting "'+k+'". Known: '+Object.keys(settings).join(', '))
  if(typeof v!==settings[k]||(k==='spots'&&!Array.isArray(v)))throw Error(id+'.json: "'+k+'" should be a '+(k==='spots'?'list':settings[k]))
  if(ranges[k]&&!(v>=ranges[k][0]&&v<=ranges[k][1]))throw Error(id+'.json: "'+k+'" should be between '+ranges[k].join(' and '))
 }
 for(const [i,s] of (cfg.spots||[]).entries()){
  const where=id+'.json spot '+(i+1)
  if(!s||typeof s!=='object'||Array.isArray(s))throw Error(where+' should be an object')
  for(const k of Object.keys(s))if(!['at','offset','position','facing'].includes(k))throw Error(where+': unknown setting "'+k+'"')
  for(const k of ['offset','position'])if(k in s&&!(Array.isArray(s[k])&&s[k].length===2&&s[k].every(Number.isFinite)))throw Error(where+': "'+k+'" should be [x, z] in meters')
  if('at' in s&&typeof s.at!=='string')throw Error(where+': "at" should be a place name such as "Temple Trail"')
  if('facing' in s&&!Number.isFinite(s.facing))throw Error(where+': "facing" should be degrees')
 }
}
function glbJson(bytes,file){
 if(bytes.length<20||bytes.readUInt32LE(0)!==0x46546c67)throw Error(file+' is not a binary glTF. Export it from Blender as glTF Binary (.glb).')
 if(bytes.readUInt32LE(16)!==0x4e4f534a)throw Error(file+' has no glTF JSON chunk')
 return JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'))
}
module.exports=function readCustomCast(dir){
 if(!fs.existsSync(dir))return []
 const names=fs.readdirSync(dir)
 for(const f of names)if(/\.gltf$/i.test(f))console.warn('Custom characters: '+f+' was skipped. Export as glTF Binary (.glb) so textures travel inside one file.')
 const out=[]
 for(const file of names.filter(f=>/\.glb$/i.test(f)).sort()){
  const id=file.slice(0,-4)
  if(!/^[\w-]+$/.test(id))throw Error('Custom characters: rename '+file+' using only letters, numbers, - and _')
  const sidecar=path.join(dir,id+'.json')
  const cfg=fs.existsSync(sidecar)?JSON.parse(fs.readFileSync(sidecar,'utf8').replace(/^\uFEFF/,'')):{}
  check(id,cfg)
  if(cfg.enabled===false)continue
  const bytes=fs.readFileSync(path.join(dir,file)),gltf=glbJson(bytes,file)
  for(const ext of gltf.extensionsRequired||[])if(unsupported[ext])throw Error(file+' uses '+unsupported[ext])
  if(!gltf.skins?.length)console.warn('Custom characters: '+file+' has no skeleton, so it will not animate.')
  if(!gltf.animations?.length)console.warn('Custom characters: '+file+' has no animations, so it will hold its rest pose.')
  if(bytes.length>30e6)console.warn('Custom characters: '+file+' is '+(bytes.length/1e6).toFixed(0)+' MB. Aim for under 15 MB per character.')
  delete cfg.enabled;delete cfg.note
  out.push({id,...cfg,glb:bytes.toString('base64')})
 }
 if(out.length)console.log('Custom characters: '+out.map(c=>c.id).join(', '))
 return out
}
