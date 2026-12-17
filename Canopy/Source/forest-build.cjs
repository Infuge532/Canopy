const fs=require('fs'),sharp=require('sharp'),M=require('./forest/package/meshopt_simplifier.js')
const root='forest/',cache='cache/import/'
const models={island_tree_01:[17000,35000,12700],island_tree_02:[14000,30000,10400],island_tree_03:[13200,30000,11700],tree_stump_01:[13000],root_cluster_01:[19200],dead_tree_trunk_02:[19000],rock_face_01:[13600],rock_moss_set_02:[3900],shrub_02:[3300],anthurium_botany_01:[4400],moss_01:[32]}
function geometry(name){
let b=fs.readFileSync(root+name+'.bin'),json=JSON.parse(fs.readFileSync(root+name+'.gltf'))
function attr(k){
let a=json.accessors[k],v=json.bufferViews[a.bufferView],o=b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0)
return new ({5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType])(b.buffer,o,a.count*({SCALAR:1,VEC3:3,VEC2:2})[a.type])}
let parts=[]
for(let [m,mesh] of json.meshes.entries()){
if((name==='moss_01'&&m>=3)||(name==='rock_moss_set_02'&&m===3)||(name==='anthurium_botany_01'&&m>3))continue
for(let [j,p] of mesh.primitives.entries()){
let pos=attr(p.attributes.POSITION),nor=attr(p.attributes.NORMAL),uv=attr(p.attributes.TEXCOORD_0),idx=new Uint32Array(attr(p.indices)),target=models[name][j]
let foliage=j===1&&name.startsWith('island')
if(foliage){
// The source has 7 cross sections of three vertices per leaf. Preserve its bend, orientation and atlas coordinates.
let P=[],N=[],U=[],I=[]
let n=pos.length/63,stride=n/(target/6),scale=Math.sqrt(stride)*1.15
for(let k=0;k<n-1;k+=stride){
let a=Math.floor(k)*21,i=P.length/3
for(let v of [4,5,0,1,8,9,12,13]){
for(let d=0;d<3;d++){
let c=pos[(a+15)*3+d]
P.push(c+(pos[(a+v)*3+d]-c)*scale);N.push(nor[(a+v)*3+d])}
U.push(uv[(a+v)*2],uv[(a+v)*2+1])}
for(let l=i;l<i+6;l+=2)I.push(l,l+1,l+2,l+2,l+1,l+3)}
pos=new Float32Array(P);nor=new Float32Array(N);uv=new Float32Array(U);idx=new Uint32Array(I)
}else if(idx.length>target*3){
idx=M.simplify(idx,pos,3,3*target,.12,['Prune'])[0]}
let [remap,count]=M.compactMesh(idx)
if(count>=65535)throw Error(name+' mesh '+j+' too large '+count)
let data=Buffer.alloc(count*20+idx.length*2)
for(let v=0;v<remap.length;v++){
let r=remap[v];if(r>=count)continue
for(let d=0;d<3;d++){
data.writeFloatLE(pos[v*3+d],r*20+d*4)
data.writeInt8(Math.round(nor[v*3+d]*127),r*20+12+d)}
for(let d=0;d<2;d++)data.writeInt16LE(Math.round(uv[v*2+d]*8192),r*20+16+d*2)}
for(let i=0;i<idx.length;i++)data.writeUInt16LE(idx[i],count*20+i*2)
let coarse
if(foliage){
// Keep complete leaf outlines in the low-detail pass.
let triangles=[]
for(let i=0;i<idx.length-17;i+=36)for(let v of [0,1,8,8,1,11,8,11,14,14,11,17])triangles.push(idx[i+v])
coarse=new Uint16Array(triangles)
}else if(idx.length>8000){
let pp=new Float32Array(count*3)
for(let i=0;i<count;i++)for(let j=0;j<3;j++)pp[i*3+j]=data.readFloatLE(i*20+j*4)
coarse=new Uint16Array(M.simplify(idx,pp,3,Math.floor(idx.length/16)*3,.21,['Prune'])[0])}
parts.push({n:count,data:data.toString('base64'),low:coarse&&Buffer.from(coarse.buffer).toString('base64')})
console.log(name,m,j,idx.length/3,count)}}
return parts}
module.exports=async function(assets){
await M.ready;fs.mkdirSync(cache,{recursive:true})
let out={}
async function texture(file,k,width=1024,quality=90){
let target=cache+k+'.jpg'
if(!fs.existsSync(target))await sharp(root+file+'.jpg').resize({width,withoutEnlargement:true}).jpeg({quality}).toFile(target)
assets[k]='data:image/jpeg;base64,'+fs.readFileSync(target).toString('base64')}
for(let name of Object.keys(models)){
let f=cache+name+'-lod.json'
if(!fs.existsSync(f))fs.writeFileSync(f,JSON.stringify(geometry(name)))
out[name]=JSON.parse(fs.readFileSync(f))
let tree=name.startsWith('island'),w=tree?1792:1024
await texture(name+(tree?'_Diffuse':'_diff_1k'),name+'_diff_1k',w)
await texture(name+(tree?'_nor_gl':'_nor_gl_1k'),name+'_nor_gl_1k',tree?1280:896)
if(fs.existsSync(root+name+'_alpha.jpg')&&(!tree||name==='island_tree_01'))await texture(name+'_alpha',name+'_alpha',768)
if(fs.existsSync(root+name+'_arm_1k.jpg'))await texture(name+'_arm_1k',name+'_arm',640,85)}
for(let k of ['branches','leaves'])for(let ch of ['diff','nor_gl']){let n='island_tree_01_'+k+'_'+ch+'_1k';await texture(n,n,896)}
for(let name of ['forest_ground_06','forest_leaves_04']){
for(let [key,w] of [['Diffuse',1792],['nor_gl',1536],['Displacement',768]])await texture(name+'_'+key,name+'_'+key,w)}
return out}
if(require.main===module)module.exports({}).catch(e=>{console.error(e);process.exitCode=1})
