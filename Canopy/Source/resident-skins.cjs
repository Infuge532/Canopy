// Optional offline asset cooker. Run resident-skins.py first. The game reads
// the finished packed textures and never fetches art from a remote host.
const fs=require('node:fs'),sharp=require('sharp'),crypto=require('node:crypto')
const path='assets/source-art/Portraits/', source='cache/portrait-sources/'
fs.mkdirSync(path,{recursive:true})
const n=2048,records=JSON.parse(fs.readFileSync(source+'inputs.json'))
const corners=fs.readFileSync(source+'surface.bin'),loops=fs.readFileSync(source+'loops.bin')
const data=new Float32Array(corners.buffer,corners.byteOffset,corners.length/4)
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(x,min))
const bell=x=>Math.exp(-x*x)
const weights=[
// RGB grading in source color space. Next columns specify complexion marks,
// sparse jaw shading, depth of creases and characteristic individual features.
 [ .91,.88,.86, 46,0,.65,[[1782,1162,2.7,.34]] ],
 [ .84,.81,.81, 19,.72,.89,[[1758,949,1.9,.28]] ],
 [ .98,.95,.93, 153,0,.22,[[1720,1194,1.6,.22]] ],
 [ 1.09,1.12,1.15, 14,.9,.9,[[1797,960,2.4,.22]] ],
 [ .992,1.02,1.04, 89,.21,1.36,[[1663,909,3.3,.23],[1810,1174,2.2,.25]] ],
 [ .9,.83,.81, 28,.42,.83,[[1833,983,2.4,.19]] ],
 [ 1.22,1.23,1.19, 61,0,.28,[[1743,958,3.1,.26]] ],
 [ .97,.965,.967, 24,.25,.23,[[1684,1097,1.8,.32]] ],
 [ 1.14,1.13,1.11, 39,0,.78,[[1796,1139,2.8,.31]] ],
 [ .849,.876,.871, 104,.57,1.45,[[1619,932,2.5,.24],[1807,959,2.6,.28]] ]
]
async function mask(){
 // Copy only UV islands of the face, throat, hands and arms. Leave enough
 // padding at seams for anisotropic filtering and the shared medium mip.
 const surface=Buffer.alloc(n*n)
 let k=0
 for(let count of loops){
  let l=n,t=n,r=0,b=0
  for(let i=0;i<count;i++,k+=5){
   const x=data[k]*n,y=n*(1-data[k+1])
   l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
  }
  for(let y=clamp(Math.floor(t)-11,0,n);y<clamp(Math.ceil(b)+11,0,n);y++){
   surface.fill(255,n*y+clamp(Math.floor(l)-11,0,n),n*y+clamp(Math.ceil(r)+11,0,n))
  }
 }
 if(k!==data.length)throw Error('Invalid resident UV data')
 return sharp(surface,{raw:{width:n,height:n,channels:1}}).blur(1.8).toColourspace('b-w').raw().toBuffer()
}
function accents(color,id){
 let seed=4093*(id+2),random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const [, , ,density,shade,age,marks]=weights[id]
 function tint(x,y,r,g,b){
  let q=(x+y*n)*3
  for(let [i,v] of [r,g,b].entries())color[q+i]=clamp(Math.round(color[q+i]*v),0,255)
 }
 // Coordinates in the face island. The median line runs along the U axis.
 // Soft vascular tint around ear/cheek and lower lids. Preserve color
 // separation in the original nose, wet lip line and sockets.
 for(let y=851;y<=1265;y++)for(let x=1570;x<1965;x++){
  const v=Math.abs(y-1058),s=y>1058?1:-1
  const cheek=bell((x-1774+4*s)/49)*bell((v-94-3*s)/42)
  const orbit=bell((x-1743)/11)*bell((v-66)/25)
  const mouth=bell((x-1864)/18)*bell(v/51)
  const jaw=bell((x-1904)/48)*bell((v-74)/68)+bell((x-1928)/32)*bell(v/72)
  const above=bell((x-1837)/12)*bell((v-24)/23)
  const beard=shade*(jaw*.098+above*.126)*(random()*.65+.67)
  const lid=age*orbit*.047
  const pink=cheek*.019+mouth*.028
  let wrinkle=0
  if(x<1673&&v<149){
   for(let i=0;i<3;i++){
    let curve=1609+i*15+4*Math.cos(v*.031+id*.78+i*.88)+.5*Math.sin(y*.17+i)+v*v*.00052
    let fade=bell((y-1058+13*Math.sin(id+i))/85)
    wrinkle+=age*fade*(bell((x-curve)/1.52)*.049-bell((x-curve+2.1)/1.86)*.018)
   }
  }
  let variation=1-wrinkle
  tint(x,y,variation*(1+pink-lid*.74-beard),variation*(1-pink-lid-beard*.79),variation*(1-pink*.81-lid*.8-beard*.61))
 }
 function spot(x,y,r,opacity){
  for(let v=Math.floor(y-2*r);v<=y+2*r;v++)for(let u=Math.floor(x-2*r);u<=x+2*r;u++){
   let mask=bell((v-y)/r)*bell((u-x)/r)*opacity*(.88+.24*random())
   tint(u,v,1-mask*.82,1-mask,1-mask*1.04)
  }
 }
 for(let j=0;j<density;j++){
  const s=random()>.47?1:-1
  let x=1771+(random()+random()-1)*39,y=1058+s*(random()+random())*68
  if(age>1&&random()<.37){x=1600+random()*99;y=1058+s*(88+random()*65)}
  spot(x,y,.61+random()**2*1.84,.039+random()*.134)
 }
 for(let m of marks)spot(...m)
}
async function cook(){
 const map=await mask(),raw={width:n,height:n,channels:3}
 const hashes=new Set()
 for(let [i,r] of records.entries()){
  let input=fs.readFileSync(source+r.name+'.png')
  const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex')
  if(hash(input)!==r.sha256)throw Error('Wrong MakeHuman asset '+r.name)
  let color=await sharp(input).removeAlpha().raw().toBuffer()
  if(color.length!==n*n*3)throw Error('Wrong format')
  let factors=weights[i]
  for(let j=0;j<map.length;j++)for(let c=0;c<3;c++){
   const k=j*3+c
   color[k]=clamp(Math.round(120+map[j]/255*(factors[c]*color[k]-120)),0,255)
  }
  accents(color,i)
  let full=await sharp(color,{raw}).jpeg({quality:97,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer()
  let preview=await sharp(color,{raw}).resize(640).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()
  fs.writeFileSync(path+r.name+'.jpg',full)
  fs.writeFileSync(path+r.name+'-mid.jpg',preview)
  hashes.add(hash(full));r.full=hash(full);r.mid=hash(preview)
  console.log(r.name,full.length,preview.length)
 }
 if(hashes.size!==10)throw Error('Nonunique resident skin')
 fs.writeFileSync(path+'index.json',JSON.stringify(records,null,2)+'\n')
}
cook().catch(e=>{console.error(e);process.exitCode=1})
