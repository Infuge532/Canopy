const fs=require('fs'),child=require('child_process'),crypto=require('crypto'),dir='forest/'
fs.mkdirSync(dir,{recursive:true})
function download(url,file,md5){
if(!/^https:\/\/(api.polyhaven.com\/files\/|dl.polyhaven.org\/file\/ph-assets\/)[a-zA-Z0-9_.\/-]+$/.test(url)||!/^[\w.-]+$/.test(file))throw Error(url)
const out=dir+file
let valid=()=>fs.existsSync(out)&&(!md5||crypto.createHash('md5').update(fs.readFileSync(out)).digest('hex')===md5)
if(valid())return
child.execFileSync('curl.exe',['--fail','--silent','--show-error','--location','--retry','2','--max-time','160','-o',out,url])
if(!valid())throw Error('checksum mismatch '+url)
}
for(let name of process.argv.slice(2)){
try{
download('https://api.polyhaven.com/files/'+name,name+'.json')
let j=JSON.parse(fs.readFileSync(dir+name+'.json')),gl=j.gltf?.['1k']?.gltf
if(gl&&!name.startsWith('forest_')){
if(name.startsWith("island_")){
for(let key of ["Diffuse","nor_gl"]){
let a=j[key]?.["2k"]?.jpg;if(a)download(a.url,name+"_"+key+".jpg",a.md5)}}
download(gl.url,name+'.gltf',gl.md5)
for(let [key,a] of Object.entries(gl.include)){
if(!/\.bin$|_(diff|nor_gl|arm)_1k.jpg$/.test(key))continue
download(a.url,key.split('/').at(-1),a.md5)}
for(let [key,val] of Object.entries(j))if(/alpha/i.test(key)){
let a=val['1k']?.jpg;if(a)download(a.url,name+'_alpha.jpg',a.md5)}
}else{
for(let key of ['Diffuse','nor_gl','Displacement','arm']){
let a=j[key]?.['2k']?.jpg;if(a)download(a.url,name+'_'+key+'.jpg',a.md5)}
}
console.log('ready',name)
}catch(e){console.log('error',name,e.message)}}

