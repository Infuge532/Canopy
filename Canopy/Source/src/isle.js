// 2.27: the free roam island. One hand-laid map, about 720 metres across, on its
// own ground far west of the old valley. The story keeps the valley, and nothing
// here is ever loaded near it. Positions are in metres from the island's centre:
// +u east, +v south. Everything that has to agree about the land (terrain, sea,
// roads, trees, buildings, the map, spawns) reads this one plan.
const ISLE={x:-1200,z:0,half:440,step:2,reach:470}
// Everything west of this line is the island or the sea around it.
const onIsle=x=>x<-600
const Isle=(()=>{
 const X=ISLE.x,Z=ISLE.z,H=ISLE.half,S=ISLE.step,N=H*2/S+1
 // ---------- noise
 const hash=(i,j,k=0)=>{let n=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(k+7,1274126177);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
 function noise(x,y,k=0){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v)
  return mix(mix(hash(i,j,k),hash(i+1,j,k),a),mix(hash(i,j+1,k),hash(i+1,j+1,k),a),b)*2-1
 }
 function fbm(x,y,o=4,k=0){let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*noise(x,y,k+i);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03-9.7}return s/t}
 const ridge=(x,y,k)=>{let s=0,a=.55;for(let i=0;i<4;i++){s+=a*(1-abs(noise(x,y,k+i)));a*=.48;x=x*2.1+3.3;y=y*2.1+7.7}return s}

 // ---------- the places. `pad` is the level ground they stand on.
 const places=[
  {id:'harbour',name:'Port Calder',u:300,v:52,pad:[42,56],y:2.5,tier:4,text:'Container yard, cranes and a moored freighter'},
  {id:'city',name:'Santa Vela',u:150,v:46,pad:[43,43],y:9,tier:4,text:'The old quarter, four floors high'},
  {id:'airfield',name:'Condor Airfield',u:-150,v:222,pad:[104,34],y:7,tier:4,text:'Runway, hangars and a control tower'},
  {id:'dam',name:'Kestrel Dam',u:45,v:-78,pad:[0,0],tier:3,text:'A drained reservoir behind a high wall'},
  {id:'quarry',name:'Redstone Quarry',u:196,v:-168,pad:[0,0],tier:3,text:'Terraces cut into the red hill'},
  {id:'station',name:'Halcyon Station',u:-112,v:-128,pad:[25,21],y:64,tier:4,text:'Radar domes on the summit'},
  {id:'fort',name:'Fort Anselm',u:14,v:-312,pad:[33,27],y:15,tier:4,text:'A stone fort on the north cape'},
  {id:'temple',name:'Temple of Ixora',u:-255,v:-48,pad:[27,27],y:null,tier:3,text:'Stepped ruins under the trees'},
  {id:'stilts',name:'Pelican Stilts',u:205,v:216,pad:[0,0],tier:2,text:'A fishing town on stilts'},
  {id:'farm',name:'Broadleaf Farm',u:42,v:205,pad:[37,34],y:6.4,tier:2,text:'Fields, barns and a glass house'},
  {id:'sawmill',name:'Ironwood Mill',u:-130,v:62,pad:[25,21],y:14,tier:2,text:'Log yard and saw sheds'},
  {id:'resort',name:'Coral Bay Hotel',u:-14,v:312,pad:[38,19],y:4.2,tier:3,text:'An empty hotel above the beach'},
  {id:'light',name:'Cape Lantern',u:332,v:-122,pad:[15,15],y:17,tier:2,text:'The lighthouse on the east cape'},
  {id:'fuel',name:'Crossroads Fuel',u:-62,v:84,pad:[14,12],y:9.4,tier:1,text:'Fuel stop at the crossroads'}]
 // The villages keep their own plan (townPlan.js); only the ground is set here.
 const towns=[{u:14,v:92,y:7.6},{u:-256,v:104,y:10}]
 const camps3=[{u:92,v:-226},{u:-184,v:-198},{u:-66,v:150}]
 const at=id=>places.find(p=>p.id===id)

 // ---------- water inland: the gorge below the dam, then a slow river to the
 // lagoon. Each point is u, v, half width.
 const stream=[[45,-66,5],[62,-46,5],[76,-20,5.5],[79,10,6],[77,40,6],[80,72,7],[92,104,7.5],[108,138,8],[132,168,11],[168,196,18],[215,232,24],[262,268,26],[312,318,34]]
 const lagoon={u:206,v:216,a:74,b:52}
 const lake={u:18,v:-124,a:41,b:33,y:5.4} // drained
 const spine=curve(stream,3)
 function curve(pts,gap){ // Catmull-Rom through the points, resampled
  const out=[]
  for(let i=0;i<pts.length-1;i++){
   const a=pts[max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[min(pts.length-1,i+2)],n=max(1,Math.ceil(hypot(c[0]-b[0],c[1]-b[1])/gap))
   for(let k=0;k<n;k++){
    const t=k/n,q=[]
    for(let m=0;m<b.length;m++)q.push(.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t))
    out.push(q)
   }
  }
  out.push([...pts[pts.length-1]]);return out
 }
 // Buckets of short pieces, so "how far is the nearest road" stays cheap.
 function indexer(cell){
  const m=new Map()
  return {
   add(seg,r){for(let i=Math.floor((min(seg.a[0],seg.b[0])-r)/cell);i<=Math.floor((max(seg.a[0],seg.b[0])+r)/cell);i++)for(let j=Math.floor((min(seg.a[1],seg.b[1])-r)/cell);j<=Math.floor((max(seg.a[1],seg.b[1])+r)/cell);j++){const k=i+j*4096;if(!m.has(k))m.set(k,[]);m.get(k).push(seg)}},
   at:(u,v)=>m.get(Math.floor(u/cell)+Math.floor(v/cell)*4096)}
 }
 function project(s,u,v){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],k=clamp(((u-s.a[0])*dx+(v-s.a[1])*dz)/(dx*dx+dz*dz||1));return [hypot(u-s.a[0]-k*dx,v-s.a[1]-k*dz),k]}
 const wet=indexer(40)
 for(let i=1;i<spine.length;i++)wet.add({a:spine[i-1],b:spine[i]},58)
 function channel(u,v){ // distance past the water's edge, negative in the channel
  let d=60
  for(const s of wet.at(u,v)||[]){const [r,k]=project(s,u,v);d=min(d,r-mix(s.a[2],s.b[2],k))}
  const l=(hypot((u-lagoon.u)/lagoon.a,(v-lagoon.v)/lagoon.b)-1)*56+5*noise(u*.05,v*.05,31)
  return min(d+1.2*noise(u*.11,v*.11,3),l)
 }

 // ---------- roads. `w` is half the paved width.
 const lanes=[
  {id:'main',name:'Island Road',w:3.5,kind:'tar',pts:[[262,58],[232,55],[193,46],[150,46],[107,47],[79,56],[54,86.5],[14,86.8],[-26,90.5],[-62,97],[-104,101],[-150,108],[-196,140],[-232,152],[-255,143]]},
  {id:'town',name:'Orchid Lane',w:2.2,kind:'dirt',pts:[[-255,143],[-256,104],[-256,64]]},
  {id:'north',name:'Quarry Road',w:3.2,kind:'tar',pts:[[150,46],[150,3],[153,-30],[158,-72],[172,-104],[204,-116],[246,-116],[288,-112],[325,-114]]},
  {id:'dam',name:'Dam Road',w:3,kind:'tar',pts:[[158,-72],[126,-84],[98,-82],[72,-78],[45,-77.5],[18,-78],[-12,-76],[-30,-92]]},
  {id:'summit',name:'Summit Road',w:2.6,kind:'tar',pts:[[-30,-92],[-52,-66],[-84,-52],[-118,-58],[-146,-76],[-166,-104],[-164,-136],[-140,-158],[-108,-160],[-82,-146],[-90,-132]]},
  {id:'fort',name:'Cape Road',w:2.8,kind:'tar',pts:[[-30,-92],[-40,-126],[-34,-160],[-14,-186],[4,-214],[8,-246],[14,-287]]},
  {id:'south',name:'Bay Road',w:3.2,kind:'tar',pts:[[-62,97],[-44,130],[-24,160],[-10,196],[-14,236],[-22,268],[-18,296]]},
  {id:'air',name:'Airfield Road',w:3,kind:'tar',pts:[[-24,160],[-54,176],[-92,184],[-112,194]]},
  {id:'coast',name:'Harbour Road',w:2.8,kind:'tar',pts:[[250,58],[250,96],[246,124],[226,146],[206,160]]},
  {id:'farm',name:'Farm Track',w:2,kind:'dirt',pts:[[-10,196],[10,205],[42,205],[60,198],[66,170],[62,134],[54,110],[54,86.5]]},
  {id:'beach',name:'Beach Track',w:1.9,kind:'dirt',pts:[[-22,268],[16,276],[60,268],[96,252],[118,222],[128,204]]},
  {id:'mill',name:'Mill Track',w:2.1,kind:'dirt',pts:[[-150,108],[-138,88],[-128,66],[-140,32],[-172,6],[-204,-18],[-227,-42]]},
  {id:'west',name:'Ixora Track',w:1.8,kind:'dirt',pts:[[-256,64],[-259,28],[-253,-6],[-236,-22],[-226,-46],[-226,-80],[-226,-114],[-222,-160],[-206,-196],[-172,-226],[-120,-240],[-60,-238],[8,-246]]},
  {id:'avenue',name:'Temple Walk',w:1.8,kind:'dirt',pts:[[-253,-6],[-255,-20],[-255,-36]]},
  {id:'viper',name:'Viper Track',w:1.8,kind:'dirt',pts:[[204,-116],[186,-128],[158,-156],[140,-196],[112,-222],[70,-232],[8,-246]]},
  {id:'ridge',name:'Saddle Track',w:1.6,kind:'dirt',pts:[[-166,-104],[-181,-90],[-196,-94],[-192,-108],[-199,-120],[-213,-110],[-226,-114]]},
  {id:'black',name:'Black Creek Track',w:1.6,kind:'dirt',pts:[[-44,130],[-58,142],[-90,146],[-126,140],[-150,108]]}]
 // Level ground, in the order it is applied. Oblongs with rounded corners.
 const pads=[
  ...places.filter(p=>p.pad[0]).map(p=>({u:p.u,v:p.v,w:p.pad[0],d:p.pad[1],y:p.y,soft:p.id==='station'?16:p.id==='harbour'?9:15})),
  ...towns.map(t=>({u:t.u,v:t.v,w:31,d:31,y:t.y,soft:15})),
  ...camps3.map(t=>({u:t.u,v:t.v,w:12,d:12,y:null,soft:11})),
  // Rice and orchid terraces step down from Orchid Flats to the sea.
  ...[0,1,2,3].map(i=>({u:-301-i*9.5,v:104,w:4.3,d:30-i*3,y:8.2-i*1.9,soft:1.6}))]
 const box=(p,u,v)=>hypot(max(0,abs(u-p.u)-p.w),max(0,abs(v-p.v)-p.d))

 // ---------- raw land, before anything is built on it
 function coast(a){return 356+27*sin(a*3+.8)+19*sin(a*5-1.1)+11*sin(a*9+2)+17*exp2(a,-1.53,.15)+36*exp2(a,-.36,.12)-26*exp2(a,.82,.2)-34*exp2(a,-2.62,.13)-24*exp2(a,2.35,.1)+22*exp2(a,2.02,.09)-26*exp2(a,-.95,.12)+16*exp2(a,.17,.14)}
 function exp2(a,b,w){let d=a-b;d=Math.atan2(sin(d),cos(d))/w;return Math.exp(-d*d)}
 function land(u,v){
  const a=Math.atan2(v,u),r=hypot(u,v),e=coast(a)-r+9*fbm(u*.021,v*.021,3,11) // metres in from the shore
  if(e<-70)return islets(u,v)
  // Beaches along the south and west, rock along the north and the capes.
  const cliff=smooth(.5+1.1*sin(a*2.03-2.45+.6)+.5*noise(a*3,2,5)-.1)*(1-exp2(a,.17,.28))*(1-exp2(a,1.62,.4))*(1-exp2(a,2.75,.35))
  let h=e<0?max(-9,e*mix(.14,.42,cliff)-.05):mix(2.1*smooth(e/17)+5.2*smooth((e-14)/52),12.5*smooth((e-1)/11)-5.2*smooth((e-24)/90),cliff)
  if(e<0)return max(h,islets(u,v))
  const inland=smooth((e-16)/70)
  h+=inland*(5.2*fbm(u*.0105,v*.0105,4,21)+2.6*max(0,fbm(u*.024,v*.024,3,41)))
  // The mountain, with spurs running down from it.
  const m=hypot(u+112,(v+128)*1.07)/142
  if(m<1.25){const k=smooth(1.12-m);h+=k*(39*k+17*Math.pow(max(0,1-m*1.7),1.1))+13*k*(1-k)*4*(ridge(u*.017,v*.017,61)-.62)}
  // Red hills in the north east, a low ridge between the mill and Orchid Flats.
  h+=13*Math.exp(-(((u-196)/88)**2+((v+176)/70)**2))*(1+.5*fbm(u*.03,v*.03,3,71))
  h+=9*Math.exp(-(((u+204)/40)**2+((v-34)/78)**2))
  h+=7*Math.exp(-(((u-28)/70)**2+((v+226)/42)**2))
  return max(h,.35)
 }
 // Four rocky islets offshore, and the dredged berth beside the quay.
 const rocks=[[-352,-196,17,6],[372,-214,13,8],[118,392,15,3.4],[-372,190,11,4.5]]
 function islets(u,v){let h=-9;for(const [a,b,r,t] of rocks){const d=hypot(u-a,v-b)+3*noise(u*.09,v*.09,19);if(d<r*2.2)h=max(h,mix(t,-9,smooth((d-r*.45)/(r*1.5))))}return h}
 function berth(u,v,h){const q=at('harbour'),w=max(abs(v-q.v)-54,0),e=u-(q.u+q.pad[0]);return e<-3?h:mix(-6,h,smooth(max(w/14,-e/3)))}
 // The quarry: benches five metres high cut into the hill, open to the south.
 function dig(u,v,h){
  const q=at('quarry'),du=u-q.u,dv=v-q.v
  const r=hypot(du/1.15,dv<0?dv:dv*.72)+2.4*noise(u*.07,v*.07,81)
  if(r>52)return h
  const floor=9.2,bench=r<21?0:r<30?4.6:r<39?9.2:r<47?13.8:99,edge=r<21?r-21:r<30?r-30:r<39?r-39:r-47
  const next=r<21?4.6:r<30?9.2:r<39?13.8:h
  const y=floor+mix(bench===99?h-floor:bench,next===h?h-floor:next,bench===99?1:smooth((edge+1.3)/1.3))
  // A ramp up the west side, and the open mouth.
  const mouth=smooth((dv-14)/12)*(1-smooth((abs(du+6)-9)/5))
  return min(h,mix(y,floor+max(0,dv-34)*.02,mouth))
 }
 function gorge(u,v,h){
  const d=channel(u,v)
  if(d<46){
   const steep=1-smooth((v+62)/70),w=mix(24,9,steep)+max(0,h-6)*mix(1,.35,steep)
   h=mix(-1.05-1.3*smooth(-d/5),h,smooth((d+1.2)/w))
  }
  const l=hypot((u-lake.u)/lake.a,(v-lake.v)/lake.b)+.07*noise(u*.06,v*.06,91)
  if(l<1.3&&v<-79.5){const k=smooth((1.2-l)/.42);h=mix(h,min(h,lake.y+1.1*fbm(u*.05,v*.05,3,95)+3*max(0,l-.6)),k)}
  // The abutments: ground either side of the dam wall stands at crest height.
  const c=1-smooth((abs(v+77.5)-7)/9),side=smooth((abs(u-45)-19)/7)*(1-smooth((abs(u-45)-44)/16))
  if(c>0&&side>0)h=mix(h,17.4,c*side)
  return h
 }

 // ---------- the finished height field, worked out once
 let grid=null,cover=null,wood=null
 const roadsNear=indexer(16)
 const bridges=[]
 const idx=(i,j)=>i+j*N
 function build(){
  if(grid)return
  grid=new Float32Array(N*N)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i*S-H,v=j*S-H;let h=land(u,v);if(h>.3||hypot(u,v)<330){h=dig(u,v,h);h=gorge(u,v,h)}h=berth(u,v,h);grid[idx(i,j)]=h}
  // Soften single-cell steps, but leave the quarry benches crisp.
  const src=grid.slice()
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const u=i*S-H,v=j*S-H;if(hypot(u-196,v+168)<62)continue;const k=idx(i,j);grid[k]=.4*src[k]+.15*(src[k-1]+src[k+1]+src[k-N]+src[k+N])}
  for(const p of pads){
   if(p.y===null)p.y=rough(p.u,p.v)
   stamp(p.u-p.w-p.soft,p.v-p.d-p.soft,p.u+p.w+p.soft,p.v+p.d+p.soft,(u,v,h)=>mix(p.y,h,smooth((box(p,u,v)-1.5)/p.soft)))
  }
  for(const r of lanes)layRoad(r)
  for(const p of [at('harbour')])stamp(p.u+30,p.v-80,p.u+90,p.v+80,(u,v,h)=>berth(u,v,h))
  for(const p of pads)stamp(p.u-p.w-3,p.v-p.d-3,p.u+p.w+3,p.v+p.d+3,(u,v,h)=>mix(p.y,h,smooth((box(p,u,v)-.2)/2.2)))
  for(const p of places)if(p.y===null)p.y=pads.find(q=>q.u===p.u&&q.v===p.v).y
  paint()
 }
 function stamp(a,b,c,d,f){
  for(let j=max(0,Math.floor((b+H)/S));j<=min(N-1,Math.ceil((d+H)/S));j++)for(let i=max(0,Math.floor((a+H)/S));i<=min(N-1,Math.ceil((c+H)/S));i++){const k=idx(i,j);grid[k]=f(i*S-H,j*S-H,grid[k])}
 }
 function rough(u,v){ // plain bilinear read of the field
  const x=clamp((u+H)/S,0,N-1.001),y=clamp((v+H)/S,0,N-1.001),i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,k=idx(i,j)
  return mix(mix(grid[k],grid[k+1],a),mix(grid[k+N],grid[k+N+1],a),b)
 }
 function layRoad(r){
  const line=r.line=curve(r.pts,3),n=line.length
  // Follow the land, but never steeper than a truck could climb. Where the road
  // meets the water it stays level and becomes a bridge.
  const y=line.map(([u,v])=>channel(u,v)<3&&v>-60?null:rough(u,v))
  let i=0
  while(i<n){
   if(y[i]!==null){i++;continue}
   let j=i;while(j<n&&y[j]===null)j++
   const a=max(0,i-1),b=min(n-1,j),A=y[a]??3,B=y[b]??3,level=max(A,B,3.4)
   for(let k=i;k<j;k++)y[k]=level
   bridges.push({road:r,from:a,to:b,y:level});i=j
  }
  // A road that starts or ends on another one meets it at the same height.
  const pins=new Map()
  for(const k of [0,n-1])for(const o of lanes){if(o===r||!o.line?.[0]||o.line[0][2]===undefined)continue;let best=4,h=null;for(const q of o.line){const d=hypot(q[0]-line[k][0],q[1]-line[k][1]);if(d<best){best=d;h=q[2]}}if(h!==null){pins.set(k,h);break}}
  const hold=k=>pins.has(k)?pins.get(k):anchor(line[k][0],line[k][1])
  const steep=r.id==='ridge'?.36:r.id==='summit'?.19:r.kind==='dirt'?.2:.135
  for(let p=0;p<14;p++){
   const c=y.slice()
   for(let k=1;k<n-1;k++)c[k]=(y[k-1]+2*y[k]+y[k+1])/4
   for(let k=1;k<n;k++){const g=hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])*steep;const d=c[k]-c[k-1];if(abs(d)>g){const o=(abs(d)-g)/2*Math.sign(d);c[k]-=o;c[k-1]+=o}}
   for(let k=0;k<n;k++){const m=hold(k);y[k]=m===null?c[k]:m}
  }
  for(let p=0;p<60;p++)for(let k=1;k<n;k++){const g=hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])*steep,d=y[k]-y[k-1];if(abs(d)>g){const o=(abs(d)-g)/2*Math.sign(d),A=hold(k-1),B=hold(k);if(A===null&&B===null){y[k]-=o;y[k-1]+=o}else if(B===null)y[k]-=2*o;else if(A===null)y[k-1]+=2*o}}
  // A bridge runs straight from bank to bank with a slight arch, and its deck
  // reaches past the water's edge on to firm ground at both ends.
  for(const b of bridges)if(b.road===r){
   b.from=max(1,b.from-2);b.to=min(n-2,b.to+2)
   const a=max(0,b.from-2),c=min(n-1,b.to+2),A=y[a],C=y[c]
   for(let k=a+1;k<c;k++){const t=(k-a)/(c-a);y[k]=mix(A,C,t)+.55*sin(PI*t)}
  }
  for(let k=0;k<n;k++)line[k][2]=y[k]
  for(const b of bridges)if(b.road===r)for(let k=b.from+1;k<b.to;k++)line[k][3]=1
  for(let k=1;k<n;k++){
   const s={a:line[k-1],b:line[k],w:r.w,kind:r.kind,road:r,k,over:!!(line[k][3]||line[k-1][3])}
   roadsNear.add(s,22)
  }
  const soft=r.kind==='dirt'?6:8.5
  const touched=new Map()
  for(let k=1;k<n;k++){
   if(line[k][3]&&line[k-1][3])continue
   const a=line[k-1],b=line[k],seg={a,b},crest=abs(a[1]+77.5)<5&&abs(a[0]-45)<31,pad=r.w+soft+1
   for(let j=Math.floor((min(a[1],b[1])-pad+H)/S);j<=Math.ceil((max(a[1],b[1])+pad+H)/S);j++)for(let i=Math.floor((min(a[0],b[0])-pad+H)/S);i<=Math.ceil((max(a[0],b[0])+pad+H)/S);i++){
    const [d,t]=project(seg,i*S-H,j*S-H),c=touched.get(idx(i,j))
    if(d<pad&&(!c||d<c[0]))touched.set(idx(i,j),[d,mix(a[2],b[2],t),crest?1.1:soft])
   }
  }
  for(const [k,[d,h,soft]] of touched){const w=1-smooth((d-r.w-1.3)/soft);if(channel((k%N)*S-H,Math.floor(k/N)*S-H)>2.5||h>14)grid[k]=mix(grid[k],h,w)}
  // The bank under a bridge is dug clear of the deck, short of its very ends.
  for(let k=2;k<n-1;k++)if([k-2,k-1,k,k+1].every(i=>line[i][3])){
   const a=line[k-1],b=line[k],pad=r.w+3.2
   for(let j=Math.floor((min(a[1],b[1])-pad+H)/S);j<=Math.ceil((max(a[1],b[1])+pad+H)/S);j++)for(let i=Math.floor((min(a[0],b[0])-pad+H)/S);i<=Math.ceil((max(a[0],b[0])+pad+H)/S);i++){
    const [d,t]=project({a,b},i*S-H,j*S-H);if(d<pad){const q=idx(i,j);grid[q]=min(grid[q],mix(a[2],b[2],t)-.6+1.6*smooth((d-r.w-1)/2.2))}
   }
  }
 }
 function anchor(u,v){for(const p of pads)if(box(p,u,v)<1.5&&p.w>9)return p.y;if(abs(v+77.5)<4&&abs(u-45)<42)return 17.4;return null}
 // Smooth cubic read, so slopes and lighting have no visible grid in them.
 function height(x,z){
  const u=(x-X+H)/S,v=(z-Z+H)/S
  if(u<1||v<1||u>=N-2||v>=N-2)return -9
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=idx(i,j)-N-1
  const w0=a*(-.5+a*(1-.5*a)),w1=1+a*a*(-2.5+1.5*a),w2=a*(.5+a*(2-1.5*a)),w3=a*a*(-.5+.5*a)
  const r=n=>w0*grid[n]+w1*grid[n+1]+w2*grid[n+2]+w3*grid[n+3]
  return b*(-.5+b*(1-.5*b))*r(k)+(1+b*b*(-2.5+1.5*b))*r(k+N)+b*(.5+b*(2-1.5*b))*r(k+2*N)+b*b*(-.5+.5*b)*r(k+3*N)
 }

 // ---------- what grows and lies where, on the same grid
 // cover: sand, rock, meadow, field. wood: density of trees and which kind.
 const KIND={palm:0,jungle:1,pine:2,open:3}
 function paint(){
  cover=new Uint8Array(N*N*4);wood=new Uint8Array(N*N*2)
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
   const k=idx(i,j),u=i*S-H,v=j*S-H,h=grid[k]
   if(h<-6)continue
   const slope=hypot(grid[k+1]-grid[k-1],grid[k+N]-grid[k-N])/(2*S),n=fbm(u*.031,v*.031,3,101),n2=fbm(u*.012,v*.012,2,111)
   const fresh=channel(u,v),coastal=smooth((230-fresh*0-h*60)/230)
   const sand=smooth((2.5+.8*n-h)/.9)*smooth((.95-slope)/.4)*(fresh<9&&hypot(u-lagoon.u,v-lagoon.v)>120?.18:1)
   const red=Math.exp(-(((u-196)/74)**2+((v+170)/62)**2))
   const rock=clamp(smooth((slope-.62)/.38)+smooth((h-47+7*n)/9)*.75+smooth((62-hypot(u-196,v+168))/10)*.95+smooth((1.22-hypot((u-lake.u)/lake.a,(v-lake.v)/lake.b))/.2)*(v<-79?.55:0))
   // Broad meadows across the middle and south, thick jungle west and north.
   const west=smooth((-u-120)/110),north=smooth((-v-120)/110)
   let trees=clamp(.52+.62*n2+.5*west+.32*north+.18*n-.32*smooth((v-60)/120)*(1-west))
   const meadow=clamp((.56-trees)*2.6)*(1-sand)*(1-rock)
   let kind=h>24+5*n?KIND.pine:h<4.6+n?KIND.palm:KIND.jungle
   if(sand>.5)trees=min(trees,.24)*(h>1.1?1:0)
   if(kind===KIND.palm)trees=max(trees*.8,sand>.5?0:.2)
   trees*=1-smooth((slope-.72)/.3)
   if(h>55)trees*=.25
   trees*=smooth((hypot(u-196,v+168)-46)/14) // nothing grows in the quarry
   if(h<1)trees=0
   cover[k*4]=sand*255;cover[k*4+1]=rock*255;cover[k*4+2]=meadow*255;cover[k*4+3]=red*rock*255
   wood[k*2]=clamp(trees)*255;wood[k*2+1]=kind
  }
 }
 function sample(a,n,c,x,z){
  const u=clamp((x-X+H)/S,0,N-1.001),v=clamp((z-Z+H)/S,0,N-1.001),i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,k=idx(i,j)
  return mix(mix(a[k*n+c],a[(k+1)*n+c],s),mix(a[(k+N)*n+c],a[(k+N+1)*n+c],s),t)/255
 }
 const sand=(x,z)=>sample(cover,4,0,x,z),stone=(x,z)=>sample(cover,4,1,x,z),meadow=(x,z)=>sample(cover,4,2,x,z),red=(x,z)=>sample(cover,4,3,x,z)
 const trees=(x,z)=>sample(wood,2,0,x,z)
 const treeKind=(x,z)=>wood[idx(clamp(Math.round((x-X+H)/S),0,N-1),clamp(Math.round((z-Z+H)/S),0,N-1))*2+1]
 // Metres of dry ground to the nearest water, near enough for spawns and noise.
 function shore(x,z){const h=height(x,z);return h<.12?h*1.5-.2:min(24,h*2.4)}
 // Distance past the edge of the nearest road, and that road.
 function road(x,z){
  const u=x-X,v=z-Z;let d=99,hit=null,along=0
  for(const s of roadsNear.at(u,v)||[]){const [r,k]=project(s,u,v);if(r-s.w<d){d=r-s.w;hit=s;along=k}}
  return hit?{d,s:hit,k:along}:null
 }
 const roadGap=(x,z)=>road(x,z)?.d??99
 const place=(id,u=0,v=0)=>{const p=at(id);return [X+p.u+u,Z+p.v+v]}
 return {X,Z,H,S,N,places,towns,camps:camps3,lanes,bridges,pads,lagoon,lake,spine,at,place,build,height,rough:(x,z)=>rough(x-X,z-Z),channel:(x,z)=>channel(x-X,z-Z),
  sand,stone,meadow,red,trees,treeKind,KIND,shore,road,roadGap,noise,fbm,hash,curve,box,get grid(){return grid},get cover(){return cover},get wood(){return wood}}
})()
