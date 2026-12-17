// Verify the actual GLB morph deltas and Blender performance samples without a renderer.
const fs=require('node:fs'),path=require('node:path'),T=require('./src/three.module.js'),assert=require('node:assert/strict')
const out=path.resolve(__dirname,'../../evidence/cast-refit/expressions')
const b=fs.readFileSync(path.join(__dirname,'assets/villager.glb'))
const end=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,end))
function addr(v){return end+8+(j.bufferViews[v.bufferView].byteOffset||0)+(v.byteOffset||0)}
function read(id){
 const a=j.accessors[id]
 const array=new Float32Array(a.count*3)
 if(a.bufferView!=null)array.set(new Float32Array(b.buffer,b.byteOffset+addr(a),a.count*3))
 if(a.sparse){
  const {count,indices,values}=a.sparse
  const C=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array})[indices.componentType]
  const idx=new C(b.buffer,b.byteOffset+addr(indices),count)
  const xyz=new Float32Array(b.buffer,b.byteOffset+addr(values),count*3)
  for(let i=0;i<count;i++)array.set(xyz.subarray(i*3,i*3+3),idx[i]*3)
 }
 return new T.BufferAttribute(array,3)
}
const rig=new T.Group(),head=new T.Group()
for(const m of j.meshes.filter(m=>['Resident','Mouth','Iris','BrowFibers','Lashes'].includes(m.name))){
 const p=m.primitives[0],g=new T.BufferGeometry()
 g.morphTargetsRelative=true
 g.setAttribute('position',read(p.attributes.POSITION))
 g.morphAttributes.position=p.targets.map(o=>read(o.POSITION))
 g.morphAttributes.normal=p.targets.map(o=>read(o.NORMAL))
 const o=new T.Mesh(g);o.name=m.name;rig.add(o)
 o.morphTargetDictionary=Object.fromEntries(m.extras.targetNames.map((name,i)=>[name,i]))
}
let callback
const Expression=Function('T','Lines',fs.readFileSync(path.join(__dirname,'src/expression.js'),'utf8')+';return Expression')(T,{subscribe:f=>callback=f})
Expression.register(head,rig,{name:'Jackson'})
const channel=(object,k)=>{let o=rig.getObjectByName(object);return o.morphTargetInfluences[o.morphTargetDictionary[k]]}
const skin=k=>channel('Resident',k)
const emotions={}
for(const emotion of ['stern','wry','concerned','urgent','warm','tired','curious']){
 Expression.preview(head,emotion,.8)
 const state=emotions[emotion]={}
 for(const name of ['BrowLiftL','BrowLiftR','BrowKnit','BrowInner','EyesWide','Blink','LidBias','Welcome','SmileBias'])state[name]=skin(name)
 for(const k of ['Blink','LidBias','EyesWide'])assert.equal(skin(k),channel('Lashes',k))
 for(const k of ['BrowLiftL','BrowLiftR','BrowKnit','BrowInner'])assert.equal(skin(k),channel('BrowFibers',k))
}
assert.ok(emotions.wry.BrowLiftL>emotions.wry.BrowLiftR+.6)
assert.ok(emotions.stern.BrowKnit>.55)
assert.ok(emotions.urgent.EyesWide>.65)
assert.ok(Math.abs(emotions.wry.LidBias)>.075)
assert.ok(emotions.warm.Welcome>.48)
Expression.preview(head,null)
const cue={speaker:'Jackson',emotion:'grave',spoken:'Move, boys! All the way to the tree line.',start:0,end:4}
const curves=[]
for(let i=0;i<240;i++){
 callback({},cue,i/60)
 Expression.frame(head,1/60,true)
 assert.equal(skin('Jaw'),channel('Mouth','Jaw'))
 curves.push([skin('Jaw'),skin('RoundLips'),skin('LipTension'),skin('Blink')])
}
const span=curves[0].map((_,i)=>{let v=curves.map(r=>r[i]);return [Math.min(...v),Math.max(...v)]})
assert.ok(span[0][1]-span[0][0]>.55&&span[1][1]>.55&&span[3][1]>.83)
const displacement={}
for(const o of rig.children){
 const g=o.geometry,targets=g.morphAttributes.position
 assert.equal(g.morphAttributes.normal.length,targets.length)
 assert.equal(o.morphTargetInfluences.length,targets.length)
 const d={}
 for(let k=0;k<targets.length;k++){
  const delta=targets[k]
  let peak=0
  for(let i=0;i<delta.count;i++)peak=Math.max(peak,Math.hypot(delta.getX(i),delta.getY(i),delta.getZ(i)))
  d[Object.keys(o.morphTargetDictionary)[k]]=peak*1000
 }
 displacement[o.name]=d
}
assert.ok(displacement.Resident.LidBias>5&&displacement.Lashes.LidBias>5&&displacement.BrowFibers.BrowLiftL>1)
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(path.join(out,'motion.json'),JSON.stringify({passed:true,span,emotions,peakMillimeters:displacement},null,2))
console.log({span,passed:true})
