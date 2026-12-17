const fs=require('fs')
for(let name of ['cast/field','cast/rig','cast/redfox']){
let b=fs.readFileSync(name+'.glb'),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
console.log(name,j.extensionsUsed,j.nodes.length,j.scenes[0],j.animations?.map(a=>a.name),j.skins?.map(s=>s.joints.length))
console.log(j.nodes.filter(n=>n.mesh!=null).map(n=>[n.name,n.skin,n.mesh,n.scale]))
console.log(j.meshes.map(m=>m.primitives.map(p=>{let a=j.accessors[p.attributes.POSITION];return [a.count,[...a.min,...a.max].map(v=>+v.toFixed(2)),p.material]})).flat().slice(0,6))
console.log(j.nodes.slice(0,75).map(n=>n.name).join(' '));console.log(j.nodes.slice(-3));console.log(j.materials.map(m=>m.name))}
