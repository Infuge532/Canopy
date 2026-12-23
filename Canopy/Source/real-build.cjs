// Packs the photo-scanned surfaces, props and skies for the PvP maps into
// assets/real, small enough to ship. Everything comes from Poly Haven (CC0);
// docs/asset_licenses.md lists each one.
// node real-build.cjs <folder with texture/, prop/ and sky/ as downloaded>
const fs=require('fs'),path=require('path'),sharp=require('sharp')
const [src]=process.argv.slice(2),OUT=path.join(__dirname,'assets/real');fs.mkdirSync(OUT,{recursive:true})
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
const file=(n,m)=>path.join(src,'texture',n,n+'_'+m+'_1k.jpg')
const raw=async(f,s)=>{const {data,info}=await sharp(f).resize(s,s).removeAlpha().raw().toBuffer({resolveWithObject:true});return {d:data,w:info.width,h:info.height}}
const save=(d,w,h,out,q)=>sharp(d,{raw:{width:w,height:h,channels:3}}).webp({quality:q,effort:5}).toFile(path.join(OUT,out))
// tone: [saturation, r, g, b, contrast] for scans whose colour is wrong for these maps.
const SURF={
 asphalt_02:{size:3,tone:[.5,1,1,1.02,1.06]},concrete_floor_damaged_01:{size:5,tone:[.45,1.28,1.3,1.34,1]},dirty_concrete:{size:3,tone:[.7,.92,.92,.92,1]},concrete_layers_02:{size:2.6,tone:[.6,1,.99,.97,1.05]},
 worn_plaster_wall:{size:2.6,tone:[.75,1,1,1,1]},worn_mossy_plasterwall:{size:2.4,tone:[.8,.94,.95,.93,1]},damaged_plaster:{size:2.4,tone:[.62,.94,.95,.95,1]},red_brick_plaster_patch_02:{size:1.7,tone:[.62,.84,.84,.86,1]},
 decrepit_wallpaper:{size:2.5,tone:[.75,.98,1,.94,1.1]},floor_tiles_06:{size:3,tone:[.55,.84,.85,.84,1.08]},herringbone_parquet:{size:3.4,tone:[.62,.62,.6,.58,1.1]},interior_tiles:{size:2.4,tone:[.45,.78,.79,.78,1.05]},worn_tile_floor:{size:2,tone:[.7,1.25,1.25,1.25,1]},
 old_stone_wall:{size:2.4,tone:[.6,.86,.87,.86,1.05]},monastery_stone_floor:{size:2.6,tone:[.4,1.12,1.16,1.14,1]},mossy_stone_wall:{size:2.4,tone:[.8,1.1,1.1,1.05,1]},seaworn_stone_tiles:{size:2.6,tone:[.62,.9,.92,.88,1.08]},
 brown_mud_03:{size:1.8,tone:[.7,.95,.95,.95,1]},leaf_scattered_gravel:{size:1.9,tone:[.72,1.05,1.05,1.05,1]},weathered_brown_planks:{size:1.8,tone:[.55,1.05,1.05,1.05,1]},
 painted_metal_shutter:{size:2,tone:[.6,.86,.86,.86,1]},corrugated_iron_03:{size:2.4,tone:[.6,.95,.95,.95,1]},metal_plate:{size:.9,tone:[.45,1.7,1.7,1.7,1]},rubble:{size:2,tone:[.6,.9,.9,.9,1]}}
// One scan of painted steel in the colours the maps need. Rust stays rust.
const PAINT={
 rusty_painted_metal:{size:2.2,kind:'rib',out:{cont_blue:[58,74,88],cont_red:[100,50,43],cont_green:[70,82,70],cont_orange:[128,82,56],cont_grey:[118,120,116]}},
 rusty_metal_sheet:{size:2,kind:'flat',out:{sheet_grey:[118,122,118],sheet_dark:[62,63,60],sheet_yellow:[158,128,62],sheet_navy:[62,74,84],sheet_olive:[82,86,62],sheet_white:[186,184,172],sheet_red:[104,50,42],sheet_blue:[58,76,92],sheet_teal:[92,108,102],sheet_primer:[122,76,56]}},
 peeling_painted_wall:{size:2.6,kind:'plaster',out:{peel_green:[122,130,116]}}}
async function surfaces(index){
 // Only the weave of the carpet is used, on velvet and chairs.
 await sharp(file('dirty_carpet','nor_gl')).resize(1024,1024).webp({quality:78,effort:5}).toFile(path.join(OUT,'dirty_carpet_n.webp'))
 const tone=async(n,[sat,r,g,b,con],q=74)=>{const {d,w,h}=await raw(file(n,'diff'),1024);let mean=0;for(let i=0;i<d.length;i+=3)mean+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];mean/=d.length/3
  for(let i=0;i<d.length;i+=3){const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];[r,g,b].forEach((k,c)=>{d[i+c]=clamp(((l+(d[i+c]-l)*sat-mean)*con+mean)*k,0,255)})}
  await save(d,w,h,n+'_d.webp',q)}
 const rest=async n=>{await sharp(file(n,'nor_gl')).resize(1024,1024).webp({quality:78,effort:5}).toFile(path.join(OUT,n+'_n.webp'));await sharp(file(n,'arm')).resize(512,512).webp({quality:76,effort:5}).toFile(path.join(OUT,n+'_r.webp'))}
 await Promise.all(Object.entries(SURF).map(async([n,o])=>{await tone(n,o.tone);await rest(n);index.surf[n]={size:o.size}}))
 await Promise.all(Object.entries(PAINT).map(async([n,o])=>{await rest(n);const {d,w,h}=await raw(file(n,'diff'),1024)
  let sum=0,num=0;const mask=new Float32Array(w*h),lum=new Float32Array(w*h)
  for(let i=0;i<w*h;i++){const [R,G,B]=[d[i*3],d[i*3+1],d[i*3+2]],l=lum[i]=.2126*R+.7152*G+.0722*B,mx=Math.max(R,G,B),mn=Math.min(R,G,B)
   mask[i]=o.kind==='rib'?smooth(40,74,l)*smooth(.3,.5,(mx-mn)/(mx+1)):o.kind==='flat'?1-smooth(34,80,R-B):smooth(1.12,1.3,R/(G+1))*smooth(60,90,l)
   if(mask[i]>.8){sum+=l;num++}}
  const mean=sum/num
  for(const [name,rgb] of Object.entries(o.out)){const e=Buffer.alloc(d.length);for(let i=0;i<w*h;i++){const m=mask[i],k=lum[i]/mean;for(let c=0;c<3;c++){const old=lum[i]+(d[i*3+c]-lum[i])*.72;e[i*3+c]=clamp(old*(1-m)*(o.kind==='flat'?.8:1)+rgb[c]*(.35+.65*k)*m,0,255)}}
   await save(e,w,h,name+'_d.webp',74);index.surf[name]={size:o.size,of:n}}
 }))
}
// ---------- skies: linear light, held as a curve so the bright cloud keeps its strength
async function skies(index){
 for(const n of fs.readdirSync(path.join(src,'sky'))){
  const dir=path.join(src,'sky',n),d=fs.readFileSync(path.join(dir,fs.readdirSync(dir)[0]));let p=d.indexOf('\n\n')+2;const q=d.indexOf(10,p),dims=d.toString('latin1',p,q).split(' '),h=+dims[1],w=+dims[3];p=q+1
  const top=8,e=Buffer.alloc(w*h*3),row=[0,1,2,3].map(()=>new Uint8Array(w));let s=7
  for(let y=0;y<h;y++){p+=4;for(let c=0;c<4;c++)for(let x=0;x<w;){let k=d[p++];if(k>128){k-=128;row[c].fill(d[p++],x,x+k);x+=k}else{for(let i=0;i<k;i++)row[c][x++]=d[p++]}}
   for(let x=0;x<w;x++){const f=2**(row[3][x]-136);for(let c=0;c<3;c++){s=(Math.imul(s,1664525)+1013904223)>>>0;e[(y*w+x)*3+c]=clamp(255*(Math.min(top,row[c][x]*f)/top)**(1/2.2)+(s/4294967296-.5),0,255)}}}
  const key=n.replace('_puresky','').replace('kloofendal_','');await save(e,w,h,'sky_'+key+'.webp',90);index.sky[key]={top}
 }
}
// ---------- props: one short file each, points packed as whole numbers
// Collapse edges, cheapest first. Points on a texture seam stay where they are.
function simplify(pos,nor,uv,idx,target){
 const n=pos.length/3,key=new Map(),grp=new Int32Array(n),seen=[]
 for(let i=0;i<n;i++){const k=pos[i*3].toFixed(5)+','+pos[i*3+1].toFixed(5)+','+pos[i*3+2].toFixed(5);if(!key.has(k)){key.set(k,seen.length);seen.push(0)}grp[i]=key.get(k);seen[grp[i]]++}
 const Q=Array.from({length:n},()=>new Float64Array(10)),tris=[];for(let i=0;i<idx.length;i+=3)tris.push([idx[i],idx[i+1],idx[i+2]])
 const at=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]],plane=t=>{const [a,b,c]=t.map(at),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...m)||1e-12;return [m[0]/l,m[1]/l,m[2]/l,-(m[0]*a[0]+m[1]*a[1]+m[2]*a[2])/l,l/2]}
 const of=Array.from({length:n},()=>new Set()),edge=new Map()
 tris.forEach((t,i)=>{const [a,b,c,d,k]=plane(t);for(const v of t){of[v].add(i);const q=Q[v];[a*a,a*b,a*c,a*d,b*b,b*c,b*d,c*c,c*d,d*d].forEach((x,j)=>q[j]+=x*k)}for(let e=0;e<3;e++){const x=t[e],y=t[(e+1)%3],k2=x<y?x+'_'+y:y+'_'+x;edge.set(k2,(edge.get(k2)||0)+1)}})
 const lock=new Uint8Array(n);for(let i=0;i<n;i++)if(seen[grp[i]]>1)lock[i]=1
 for(const [k,c] of edge)if(c===1){const [a,b]=k.split('_');lock[a]=lock[b]=1}
 let live=tris.length;const dead=new Uint8Array(tris.length),gone=new Uint8Array(n)
 const cost=(q,p)=>q[0]*p[0]*p[0]+2*q[1]*p[0]*p[1]+2*q[2]*p[0]*p[2]+2*q[3]*p[0]+q[4]*p[1]*p[1]+2*q[5]*p[1]*p[2]+2*q[6]*p[1]+q[7]*p[2]*p[2]+2*q[8]*p[2]+q[9]
 for(let pass=0;pass<60&&live>target;pass++){
  const list=[];for(let v=0;v<n;v++){if(gone[v]||lock[v])continue;let best=1e9,to=-1;const near=new Set();for(const t of of[v])if(!dead[t])for(const w of tris[t])if(w!==v)near.add(w)
   for(const w of near){const p=at(w),c=cost(Q[v],p)+cost(Q[w],p)*.2+1e-9*Math.hypot(uv[v*2]-uv[w*2],uv[v*2+1]-uv[w*2+1]);if(c<best){best=c;to=w}}if(to>=0)list.push([best,v,to])}
  if(!list.length)break;list.sort((a,b)=>a[0]-b[0]);const busy=new Uint8Array(n);let did=0
  for(const [,v,w] of list.slice(0,Math.max(40,list.length>>2))){if(live<=target)break;if(busy[v]||busy[w]||gone[w])continue
   let ok=true;for(const t of of[v]){if(dead[t]||tris[t].includes(w))continue;const a=plane(tris[t]),b=plane(tris[t].map(x=>x===v?w:x));if(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]<.25||b[4]<1e-10){ok=false;break}}
   if(!ok)continue;for(const t of of[v]){if(dead[t])continue;for(const x of tris[t])busy[x]=1;if(tris[t].includes(w)){dead[t]=1;live--}else{tris[t]=tris[t].map(x=>x===v?w:x);of[w].add(t)}}for(let j=0;j<10;j++)Q[w][j]+=Q[v][j];gone[v]=1;busy[w]=1;did++}
  if(!did)break}
 const map=new Map(),P=[],N=[],W=[],I=[];tris.forEach((t,i)=>{if(dead[i])return;for(const v of t){if(!map.has(v)){map.set(v,map.size);P.push(...at(v));N.push(nor[v*3],nor[v*3+1],nor[v*3+2]);W.push(uv[v*2],uv[v*2+1])}I.push(map.get(v))}})
 return {P,N,W,I}
}
// Fresh-from-the-shop colours, dusted down.
const TONE={cement_bag:{saturation:.3,brightness:.62},cardboard_box_01:{saturation:.7,brightness:.8},lifebuoy:{saturation:.75,brightness:.85}}
const PROPS={ArmChair_01:4000,cardboard_box_01:700,cement_bag:360,concrete_road_barrier:3600,exterior_aircon_unit:{t:3600,only:/rusted$/},hand_truck:5200,industrial_wall_lamp:1000,lifebuoy:3000,metal_trash_can:{t:4600,only:/rust/},old_tyre:1800,portable_generator:8000,propane_tank:2600,sofa_02:2800,trashbag:1500,utility_box_01:3000,vintage_suitcase:{t:6000,only:/_01_/}}
async function props(index){
 await Promise.all(Object.entries(PROPS).map(async([name,o])=>{const {t,only,split}=typeof o==='number'?{t:o}:o,dir=path.join(src,'prop',name),g=JSON.parse(fs.readFileSync(path.join(dir,name+'.gltf'))),bin=fs.readFileSync(path.join(dir,g.buffers[0].uri))
  const read=a=>{const A=g.accessors[a],v=g.bufferViews[A.bufferView],n={SCALAR:1,VEC2:2,VEC3:3}[A.type],T={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[A.componentType],size=T.BYTES_PER_ELEMENT,step=v.byteStride||n*size,o2=(v.byteOffset||0)+(A.byteOffset||0),out=new T(A.count*n);for(let i=0;i<A.count;i++)for(let c=0;c<n;c++){const p=o2+i*step+c*size;out[i*n+c]=size===4?(A.componentType===5126?bin.readFloatLE(p):bin.readUInt32LE(p)):bin.readUInt16LE(p)}return out}
  const nodes=g.nodes.filter(n=>n.mesh!==undefined&&(!only||only.test(n.name))),total=nodes.reduce((s,n)=>s+g.meshes[n.mesh].primitives.reduce((q,p)=>q+g.accessors[p.indices].count/3,0),0),parts=[],mats=new Map(),chunks=[];let off=0
  for(const nd of nodes)for(const p of g.meshes[nd.mesh].primitives){
   let P=read(p.attributes.POSITION),N=read(p.attributes.NORMAL),W=read(p.attributes.TEXCOORD_0),I=read(p.indices);const r=nd.rotation||[0,0,0,1],s=nd.scale||[1,1,1],m=nd.translation||[0,0,0],turn=(x,y,z)=>{const [a,b,c,d]=r,u=2*(b*z-c*y),v=2*(c*x-a*z),w=2*(a*y-b*x);return [x+d*u+b*w-c*v,y+d*v+c*u-a*w,z+d*w+a*v-b*u]}
   P=P.slice();N=N.slice();for(let i=0;i<P.length;i+=3){const a=turn(P[i]*s[0],P[i+1]*s[1],P[i+2]*s[2]);P[i]=a[0]+m[0];P[i+1]=a[1]+m[1];P[i+2]=a[2]+m[2];const b=turn(N[i],N[i+1],N[i+2]);N[i]=b[0];N[i+1]=b[1];N[i+2]=b[2]}
   const want=Math.round(I.length/3*Math.min(1,t/total));let R={P:[...P],N:[...N],W:[...W],I:[...I]};if(want<I.length/3*.92)R=simplify(P,N,W,I,want)
   const mat=g.materials[p.material];if(!mats.has(p.material))mats.set(p.material,[...mats.values()].length)
   const n=R.P.length/3,lo=[0,1,2].map(c=>R.P.reduce((a,x,i)=>i%3===c?Math.min(a,x):a,1e9)),hi=[0,1,2].map(c=>R.P.reduce((a,x,i)=>i%3===c?Math.max(a,x):a,-1e9)),ul=[0,1].map(c=>R.W.reduce((a,x,i)=>i%2===c?Math.min(a,x):a,1e9)),uh=[0,1].map(c=>R.W.reduce((a,x,i)=>i%2===c?Math.max(a,x):a,-1e9))
   const A=new Uint16Array(n*3),B=new Int8Array(n*3+(4-n*3%4)%4),C=new Uint16Array(n*2),D=new Uint16Array(R.I.length+R.I.length%2);if(n>65535)throw Error(name)
   for(let i=0;i<n;i++){for(let c=0;c<3;c++){A[i*3+c]=Math.round((R.P[i*3+c]-lo[c])/(hi[c]-lo[c]||1)*65535);B[i*3+c]=Math.round(clamp(R.N[i*3+c],-1,1)*127)}for(let c=0;c<2;c++)C[i*2+c]=Math.round((R.W[i*2+c]-ul[c])/(uh[c]-ul[c]||1)*65535)}D.set(R.I)
   const pad=Buffer.alloc((4-A.byteLength%4)%4);const e={n,i:R.I.length,m:p.material,lo,hi,ul,uh,at:[]};for(const b of [A,B,C,D]){e.at.push(off);const q=Buffer.from(b.buffer);chunks.push(q);off+=q.length;if(b===A){chunks.push(pad);off+=pad.length}}
   if(split)e.piece=nd.name.replace(/^.*_/,'');parts.push(e)}
  const files={},tex=async(i,tag,s)=>{if(i===undefined)return null;const im=g.images[g.textures[i].source].uri.split('/').pop(),out='p_'+im.replace('_1k.jpg','.webp');if(!files[out]){files[out]=1;await sharp(path.join(dir,'textures',im)).resize(s,s).modulate(tag==='d'&&TONE[name]||{}).webp({quality:tag==='n'?78:76,effort:5}).toFile(path.join(OUT,out))}return out.slice(0,-5)}
  const big=/car|barrier|crate/.test(name)?1024:512,M=[];for(const [mi] of mats){const m=g.materials[mi],q=m.pbrMetallicRoughness||{};M.push({id:mi,glass:m.alphaMode==='BLEND',d:await tex(q.baseColorTexture?.index,'d',big),n:await tex(m.normalTexture?.index,'n',big),r:await tex(q.metallicRoughnessTexture?.index,'r',big>>1)})}
  fs.writeFileSync(path.join(OUT,'p_'+name+'.bin'),Buffer.concat(chunks));index.prop[name]={parts,mats:M};console.log(name,'tris',total,'->',parts.reduce((s,p)=>s+p.i/3,0),(off/1024|0)+' KB')
 }))
}
(async()=>{fs.rmSync(OUT,{recursive:true});fs.mkdirSync(OUT);const index={surf:{},sky:{},prop:{}};await Promise.all([surfaces(index),skies(index),props(index)]);const sort=o=>Object.fromEntries(Object.entries(o).sort());for(const k in index)index[k]=sort(index[k]);fs.writeFileSync(path.join(OUT,'index.json'),JSON.stringify(index));const all=fs.readdirSync(OUT);console.log(all.length+' files, '+(all.reduce((s,f)=>s+fs.statSync(path.join(OUT,f)).size,0)/1e6).toFixed(1)+' MB')})()
