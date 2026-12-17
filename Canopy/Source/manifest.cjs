let fs=require("fs")
for(let f of fs.readdirSync("forest").filter(n=>n.endsWith(".gltf"))){
let j=JSON.parse(fs.readFileSync("forest/"+f))
console.log(f,j.nodes.map(n=>[n.mesh,n.name,n.translation,n.scale,n.rotation].filter(Boolean).join(" ")).join('  '))
for(let [i,m] of j.meshes.entries())for(let prim of m.primitives){
let a=j.accessors[prim.attributes.POSITION]
console.log(i,prim.material,Math.round(j.accessors[prim.indices].count/3),[...a.min,...a.max].map(n=>n.toFixed(2)).join(" "))}}
