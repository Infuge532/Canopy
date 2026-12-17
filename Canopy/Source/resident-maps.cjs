// Build game texture atlases from CC0 material maps selected by resident-convert.py.
// Mask the original UV sheets to the exported faces before they enter the project.
const sharp=require('sharp'),fs=require('node:fs')
const output='assets/source-art/Residents/'
const input=n=>'cache/resident-'+n+'.png'
async function bake(){
 const n=1536,[sizes,uv]=JSON.parse(fs.readFileSync('cache/resident-uv.json'))
 const pixels=Buffer.alloc(n*n)
 let k=0
 for(const size of sizes){
  const face=uv.slice(k,k+size);k+=size
  const x=face.map(pt=>pt[0]*n),y=face.map(pt=>(1-pt[1])*n)
  const l=Math.max(0,Math.floor(Math.min(...x))-8),r=Math.min(n,Math.ceil(Math.max(...x))+8)
  const b=Math.max(0,Math.floor(Math.min(...y))-8),t=Math.min(n,Math.ceil(Math.max(...y))+8)
  for(let j=b;j<t;j++)pixels.fill(255,n*j+l,n*j+r)
 }
 const mask=await sharp(pixels,{raw:{width:n,height:n,channels:1}}).blur(2).toColourspace('b-w').raw().toBuffer()
 const stack=[]
 for(let i=0;i<4;i++){
  const color=await sharp(input('skin'+i)).removeAlpha().resize(n).raw().toBuffer()
  for(let j=0;j<n*n;j++) if(mask[j]!==255) for(let c=0;c<3;c++)
   color[j*3+c]=Math.round(123+mask[j]/255*(color[j*3+c]-123))
  stack.push({input:color,raw:{width:n,height:n,channels:3},left:i%2*n,top:(i>>1)*n})
 }
 await sharp({create:{width:n*2,height:n*2,channels:3,background:'#7b7b7b'}}).composite(stack).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(output+'Resident.jpg')
 for(let n of ['Iris','Linen','Stripe','Cotton','Shoes']){
  const w=n==='Iris'?384:n==='Shoes'?512:1024
  let m=sharp(input(n)).removeAlpha().resize(w)
  if(fs.existsSync(input(n+'-ao'))){
   const ao=await sharp(input(n+'-ao')).removeAlpha().resize(w).linear(.72,71).png().toBuffer()
   m=m.composite([{input:ao,blend:'multiply'}])
  }
  await m.jpeg({quality:90}).toFile(output+n+'.jpg')
  if(fs.existsSync(input(n+'-normal')))await sharp(input(n+'-normal')).removeAlpha().resize(w).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile(output+n+'-normal.jpg')
 }
 for(let n of ['Crop','Twist','Wave','Pony','CloseDetail','Lashes']){
  await sharp(input(n)).resize(['CloseDetail','Lashes'].includes(n)?256:768).png({palette:true,quality:88}).toFile(output+n+'.png')
 }
}
bake().catch(e=>{console.error(e);process.exitCode=1})
