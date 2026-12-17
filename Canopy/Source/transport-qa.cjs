// Geometry-only transport review. No browser, GPU or frame capture.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const b=fs.readFileSync(path.join(__dirname,'assets/transport.glb'))
assert.equal(b.toString('utf8',0,4),'glTF')
assert.equal(b.readUInt32LE(8),b.length)
const end=20+b.readUInt32LE(12), g=JSON.parse(b.toString('utf8',20,end)), base=end+8
const node=name=>g.nodes.find(n=>n.name===name), near=(a,b)=>Math.abs(a-b)<.0001
function anchor(name,...xyz){
 const t=node(name)?.translation
 assert(t&&xyz.every((x,i)=>near(t[i],x)),name+' pivot')
}
for(let i=0;i<11;i++)for(const side of ['L','R']){
 if(side==='L'&&i===10) continue
 anchor('Seat'+side+String(i+1).padStart(2,'0'),side==='L'?-.965:.965,.465,-4.95+i*.844)
}
for(const side of ['L','R']){
 const x=side==='L'?-3.9:3.9
 anchor('Prop'+side,x,.56,-4.72)
 anchor('Wheel'+side,x,-1.35,-2.82)
}
anchor('TailWheel',0,-.76,8.02);anchor('CargoDoor',-1.33,0,5.37)
const info={bytes:b.length,seats:g.nodes.filter(n=>/^Seat[LR]\d\d$/.test(n.name)).length,triangles:0,exterior:0,interior:0,primitives:0,animations:{},contact:{},min:[99,99,99],max:[-99,-99,-99],textures:g.images.map(i=>i.name)}
function sample(index,i){
 const a=g.accessors[index],v=g.bufferViews[a.bufferView],k={SCALAR:1,VEC3:3,VEC4:4}[a.type],w={5123:2,5121:1,5125:4,5126:4}[a.componentType]
 const off=base+(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||w*k)
 return Array.from({length:k},(_,j)=>a.componentType===5126?b.readFloatLE(off+4*j):b.readUIntLE(off+w*j,w))
}
for(const name of ['WheelL','WheelR','PropL','PropR','TailWheel','CargoDoor']){
 const clip=g.animations.find(c=>c.name===name+'Motion'),channel=clip.channels.find(c=>c.target.path==='rotation'&&g.nodes[c.target.node].name===name)
 const a=clip.samplers[channel.sampler],t=g.accessors[a.input]
 assert.equal(t.count,121);assert(near(t.max[0]-t.min[0],2))
 const q=sample(a.output,name==='CargoDoor'?120:2)
 assert(Math.abs(q[name==='CargoDoor'?1:name.startsWith('Prop')?2:0])>.06)
 info.animations[name]=t.count
}
const paint=g.materials.find(m=>m.name==='Drab enamel')
assert(paint.occlusionTexture&&paint.normalTexture&&paint.pbrMetallicRoughness.metallicRoughnessTexture&&paint.pbrMetallicRoughness.baseColorTexture)
assert(paint.pbrMetallicRoughness.baseColorFactor[0]<.2)
for(const n of g.nodes){
 if(n.mesh==null)continue
 assert(!n.scale&&!n.rotation&&!n.matrix)
 for(const p of g.meshes[n.mesh].primitives){
  assert(p.attributes.TEXCOORD_0!=null)
  info.primitives++;info.triangles+=g.accessors[p.indices].count/3
  const internal=['FlightDeck','CabinSystems','FoldingWebSeats'].includes(n.name)
  info[internal?'interior':'exterior']+=g.accessors[p.indices].count/3
  const xyz=Array.from({length:g.accessors[p.attributes.POSITION].count},(_,i)=>{
   const point=sample(p.attributes.POSITION,i).map((x,j)=>x+(n.translation?.[j]||0))
   point.forEach((x,j)=>{info.min[j]=Math.min(info.min[j],x);info.max[j]=Math.max(info.max[j],x)})
   if(n.name.includes('Wheel')) info.contact[n.name]=Math.min(info.contact[n.name]??99,1.67+point[1]*Math.cos(.0845)-point[2]*Math.sin(.0845))
   if(n.name==='CargoDoor'){
    const x=point[0]+1.33,z=point[2]-5.37
    point[0]=-1.33+x*Math.cos(1.52)+z*Math.sin(1.52)
    point[2]=5.37-x*Math.sin(1.52)+z*Math.cos(1.52)
   }
   return point
  })
  for(let i=0;i<g.accessors[p.indices].count;i+=3){
   const tri=[0,1,2].map(k=>xyz[sample(p.indices,i+k)[0]])
   function clear(a,b){return a.some((x,j)=>tri.every(t=>t[j]<x)||tri.every(t=>t[j]>b[j]))}
   assert(clear([-.445,.04,-5.31],[.445,1.98,5.16]),n.name+' aisle')
   assert(clear([-1.75,.04,3.78],[-.39,1.94,5.23]),n.name+' open hatch')
  }
 }
}
assert.equal(info.seats,21)
assert(info.max[0]-info.min[0]<=23&&info.max[2]-info.min[2]>=18&&info.max[2]-info.min[2]<=19.5)
assert(info.exterior<60000&&info.interior<50000)
assert.equal(info.exterior+info.interior,info.triangles)
assert(g.materials.some(m=>m.name==='Optical glazing'&&m.alphaMode==='BLEND'))
assert(node('FlightDeck')&&node('CabinSystems'))
assert(Object.values(info.contact).every(v=>Math.abs(v)<.015))
const folder=path.resolve(__dirname,'../../evidence/4/transport')
fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'geometry.json'),JSON.stringify(info,null,2)+'\n')
console.log(info)

