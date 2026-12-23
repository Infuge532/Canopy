// Building kit for the two villages: shops you can walk into, inns, cottages,
// a forge, chapel, shrine, kiln and yards. Pieces are laid out in each
// building's own frame, with the front towards +z, then merged by material for
// each quarter of the village so a whole street costs few draw calls.
const TownKit=(()=>{
 let M=null,atlas=null
 const chimneys=[],lampSpots=[],ZERO={position:new V()}
 // Outer look of the six original houses in each village. Their rooms, doors
 // and furniture are unchanged.
 const looks=[
  {wall:'white',trim:'green',roof:'thatch',form:'hip'},{wall:'blue',trim:'cream',roof:'tile',form:'two'},
  {wall:'ochre',trim:'dark',roof:'tile',form:'side'},{wall:'bamboo',trim:'dark',roof:'thatch',form:'hip'},
  {wall:'green',trim:'cream',roof:'tin',form:'false',sign:'produce'},{wall:'plank',trim:'dark',roof:'tin',form:'side',sign:'repair'},
  {wall:'bamboo',trim:'dark',roof:'thatch',form:'side'},{wall:'white',trim:'red',roof:'tile',form:'hip'},
  {wall:'plank',trim:'cream',roof:'thatch',form:'hip'},{wall:'ochre',trim:'blue',roof:'tile',form:'two'},
  {wall:'white',trim:'dark',roof:'tile',form:'side',sign:'pottery'},{wall:'teal',trim:'cream',roof:'tin',form:'false',sign:'cloth'}]
 const SIGNS={
  bakery:['BAKERY','Bread  ·  Buns  ·  Pies','#7a3b1e'],general:['GENERAL STORE','Tins  ·  Rope  ·  Lamp oil','#1f4a52'],
  inn:['CROSSING INN','Beds  ·  Hot food','#4a2230'],forge:['BLACKSMITH','Guns  ·  Tools  ·  Repairs','#2b2c2e'],
  apothecary:['APOTHECARY','Medicine  ·  Bandages','#1f4f35'],herbs:['HERB HOUSE','Remedies  ·  Teas','#1f4f35'],
  noodles:['RIVER NOODLES','Hot soup all day','#8a2420'],tea:['ORCHID TEA HOUSE','Tea  ·  Rooms above','#50305e'],
  carpenter:['CARPENTER','Doors  ·  Boats  ·  Furniture','#5b4020'],
  produce:['PRODUCE HALL','Trader  ·  Fresh every morning','#2f5a2b'],repair:['REPAIR SHOP','Radios  ·  Engines  ·  Bicycles','#5a3a1c'],
  pottery:['POTTERY STUDIO','Pots  ·  Jars  ·  Tiles','#7d4326'],cloth:['CLOTH MARKET','Trader  ·  Silk  ·  Cotton','#37406f']}
 const SLOT=Object.keys(SIGNS)

 // ---------- materials
 function wrap(t,x=1,y=1){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);return t}
 function icon(p,k){ // drawn in a 100 x 100 box
  p.fillStyle=p.strokeStyle='#ffe9c2';p.lineWidth=7;p.lineCap=p.lineJoin='round'
  const e=(x,y,a,b)=>{p.beginPath();p.ellipse(x,y,a,b,0,0,TAU);p.fill()},L=(...q)=>{p.beginPath();for(const [x,y] of q)p.lineTo(x,y);p.stroke()},F=(...q)=>{p.beginPath();for(const [x,y] of q)p.lineTo(x,y);p.fill()}
  if(k==='bakery'){e(50,56,42,24);p.strokeStyle='#7a3b1e';for(const x of [30,50,70])L([x-5,44],[x+5,66])}
  else if(k==='general'){F([18,36],[82,36],[76,88],[24,88]);p.beginPath();p.arc(50,36,22,PI,0);p.stroke()}
  else if(k==='inn'){F([24,26],[66,26],[62,90],[28,90]);p.beginPath();p.arc(68,54,17,-PI/2,PI/2);p.stroke()}
  else if(k==='forge'){F([10,34],[90,34],[70,52],[60,54],[60,70],[76,86],[26,86],[42,70],[42,54],[22,48])}
  else if(k==='apothecary'||k==='herbs'){p.fillRect(38,12,24,76);p.fillRect(12,38,76,24)}
  else if(k==='noodles'){p.beginPath();p.arc(50,48,38,0,PI);p.fill();L([30,38],[62,4]);L([44,38],[76,8])}
  else if(k==='tea'){e(48,58,30,25);L([76,60],[94,40]);p.beginPath();p.arc(20,56,14,PI*.5,PI*1.5);p.stroke();e(48,28,8,6)}
  else if(k==='carpenter'){F([8,46],[72,24],[78,40],[14,64]);L([78,30],[94,46],[84,60])}
  else if(k==='produce'){e(36,60,24,24);e(66,62,22,22);L([40,38],[56,12])}
  else if(k==='repair'){L([26,80],[66,36]);p.beginPath();p.arc(72,28,17,PI*.1,PI*1.4);p.stroke()}
  else if(k==='pottery'){F([38,14],[62,14],[58,30],[80,52],[68,88],[32,88],[20,52],[42,30])}
  else{for(let i=0;i<3;i++)p.fillRect(14,18+i*25,72,17)}
 }
 function signAtlas(){
  return canvasTex(1024,2048,(p,W,H)=>{
   p.fillStyle='#3a2a1c';p.fillRect(0,0,W,H)
   SLOT.forEach((k,i)=>{
    const [title,sub,bg]=SIGNS[k],y=i*146
    p.save();p.translate(0,y);p.fillStyle=bg;p.fillRect(0,0,1024,144)
    p.strokeStyle='#d9b878';p.lineWidth=6;p.strokeRect(9,9,754,126);p.strokeRect(777,9,238,126)
    p.save();p.translate(26,22);icon(p,k);p.restore()
    p.save();p.translate(846,22);icon(p,k);p.restore()
    p.fillStyle='#ffeccb';p.textAlign='center';p.font='bold 60px Georgia';p.fillText(title,440,74,580)
    p.fillStyle='#f0c47c';p.font='italic 30px Georgia';p.fillText(sub,440,115,580)
    p.restore()
   })
   for(let i=0;i<5200;i++){p.fillStyle=rnd()<.5?'#00000022':'#ffffff12';p.fillRect(rnd()*W,rnd()*H,rand(2,16),rand(1,3))}
  })
 }
 function materials(){
  if(M)return M
  const bright=(name,tint,gain,rough)=>{const m=surface(name,tint,rough);m.color.multiplyScalar(gain);return m}
  const straw=wrap(canvasTex(512,512,(p,W,H)=>{
   p.fillStyle='#8a713f';p.fillRect(0,0,W,H)
   for(let j=0;j<5;j++){const y=j*H/5;const g=p.createLinearGradient(0,y,0,y+H/5);g.addColorStop(0,'#2e2310cc');g.addColorStop(.22,'#0000');g.addColorStop(1,'#e2c47a44');p.fillStyle=g;p.fillRect(0,y,W,H/5)}
   for(let i=0;i<9000;i++){const x=rnd()*W,y=rnd()*H;p.strokeStyle=choose(['#c9a85f66','#e0c88855','#5d471f66','#3d2d1455','#a3874966']);p.lineWidth=rand(.8,2.2);p.beginPath();p.moveTo(x,y);p.lineTo(x+rand(-5,5),y+rand(18,62));p.stroke()}
  }))
  const tiles=wrap(canvasTex(512,512,(p,W,H)=>{
   p.fillStyle='#5b2c1c';p.fillRect(0,0,W,H)
   for(let j=0;j<8;j++)for(let i=0;i<10;i++){
    const w=W/10,h=H/8,x=i*w,y=j*h,t=rand(-16,16),g=p.createLinearGradient(x,0,x+w,0)
    const c=k=>'rgb('+[176+t,92+t*.7,60+t*.5].map(v=>Math.max(0,v*k)|0)+')'
    g.addColorStop(0,c(.42));g.addColorStop(.3,c(1.05));g.addColorStop(.62,c(.92));g.addColorStop(1,c(.36))
    p.fillStyle=g;p.fillRect(x+1,y,w-2,h-3)
    p.fillStyle='#0005';p.fillRect(x,y+h-7,w,7);p.fillStyle='#fff1';p.fillRect(x+w*.25,y+2,w*.2,h-12)
    if(rnd()<.14){p.fillStyle='#5d6a3a55';p.fillRect(x,y,w,h)}
   }}))
  const cane=wrap(canvasTex(512,512,(p,W,H)=>{
   for(let i=0;i<16;i++){
    const w=W/16,x=i*w,t=rand(-18,18),g=p.createLinearGradient(x,0,x+w,0)
    const c=k=>'rgb('+[196+t,166+t,100+t*.6].map(v=>v*k|0)+')'
    g.addColorStop(0,c(.4));g.addColorStop(.4,c(1.08));g.addColorStop(1,c(.42));p.fillStyle=g;p.fillRect(x,0,w,H)
    for(let y=rand(0,120);y<H;y+=rand(110,170)){p.fillStyle='#4a381b99';p.fillRect(x,y,w,4);p.fillStyle='#fff3';p.fillRect(x,y+4,w,2)}
   }
   p.fillStyle='#0003';for(const y of [60,310])p.fillRect(0,y,W,9)}))
  const lime=wrap(canvasTex(512,512,(p,W,H)=>{
   p.fillStyle='#e9e5dc';p.fillRect(0,0,W,H)
   for(let i=0;i<520;i++){const x=rnd()*W,y=rnd()*H,r=rand(12,70);for(const dx of [0,-W,W])for(const dy of [0,-H,H]){const g=p.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);g.addColorStop(0,i%3?'#a89f8c18':'#ffffff22');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x+dx-r,y+dy-r,2*r,2*r)}}
   for(let i=0;i<9000;i++){p.fillStyle=rnd()<.5?'#7d756414':'#ffffff22';p.fillRect(rnd()*W,rnd()*H,rand(1,4),rand(1,3))}
   for(let i=0;i<9;i++){let x=rnd()*W,y=rnd()*H;p.strokeStyle='#6b624f40';p.lineWidth=1;p.beginPath();p.moveTo(x,y);for(let k=0;k<7;k++){x+=rand(-16,16);y+=rand(6,20);p.lineTo(x,y)}p.stroke()}}))
  const fringe=canvasTex(512,128,(p,W,H)=>{
   p.clearRect(0,0,W,H)
   for(let i=0;i<620;i++){const x=rnd()*W;p.strokeStyle=choose(['#b3924f','#8d7138','#d0b06c','#6b5427']);p.lineWidth=rand(1.5,4);p.beginPath();p.moveTo(x,0);p.lineTo(x+rand(-8,8),rand(H*.35,H*.95));p.stroke()}})
  fringe.wrapS=T.RepeatWrapping
  atlas=signAtlas()
  const stone=std(0xd8d0bf,{map:maps.large_sandstone_blocks,normalMap:maps.large_sandstone_blocks_norm,roughness:.93,side:T.DoubleSide})
  M={
   white:std(0xf4ecda,{map:lime,bumpMap:lime,bumpScale:.5,roughness:.95,side:T.DoubleSide}),ochre:std(0xe0a75a,{map:lime,bumpMap:lime,bumpScale:.5,roughness:.95,side:T.DoubleSide}),
   teal:bright('weathered_planks',0x86cfc6,4.4),blue:bright('weathered_planks',0x9cc0e0,4.4),green:bright('weathered_planks',0x9ccb86,4.2),
   red:bright('weathered_planks',0xd9614a,4.4),cream:bright('weathered_planks',0xf2e2bd,4.6),plank:bright('weathered_planks',0xd9b884,3.4),
   dark:bright('weathered_planks',0x7d5c40,2.3),wood:bright('weathered_planks',0xc79a6c,3.2),
   bamboo:std(0xffffff,{map:cane,bumpMap:cane,bumpScale:.6,roughness:.72,side:T.DoubleSide}),
   thatch:std(0xfff3d8,{map:straw,bumpMap:straw,bumpScale:1.6,roughness:1,side:T.DoubleSide}),
   tile:std(0xffffff,{map:tiles,bumpMap:tiles,bumpScale:1.2,roughness:.78,side:T.DoubleSide}),
   tin:bright('rusty_corrugated_iron',0xc9d2cb,2,.6),
   fringe:std(0xffffff,{map:fringe,alphaTest:.4,roughness:1,side:T.DoubleSide}),
   stone,paving:bright('concrete_wall_007',0xcabfa6,1.25),iron:blackMetal,
   clay:std(0xb0603a,{roughness:.74}),glaze:std(0x4c7f86,{roughness:.28}),loaf:std(0xc98a45,{roughness:.7}),crust:std(0x9a5a26,{roughness:.75}),
   linen:std(0xe9dfc6,{roughness:.95,side:T.DoubleSide,map:fabric}),crimson:std(0xa8382c,{roughness:.93,side:T.DoubleSide,map:fabric}),
   mustard:std(0xd9a13a,{roughness:.93,side:T.DoubleSide,map:fabric}),indigo:std(0x35508f,{roughness:.93,side:T.DoubleSide,map:fabric}),
   jade:std(0x3f8a66,{roughness:.93,side:T.DoubleSide,map:fabric}),plum:std(0x7c3f78,{roughness:.93,side:T.DoubleSide,map:fabric}),
   leaf:std(0x4f8a38,{roughness:.85,side:T.DoubleSide}),soil:std(0x4a3322,{roughness:1}),brass:std(0xc09a48,{roughness:.35,metalness:.6}),
   glass:std(0x24363b,{roughness:.16,metalness:.1,emissive:0xffa84e,emissiveIntensity:0}),
   coal:std(0x2a1008,{roughness:1,emissive:0xff4a0c,emissiveIntensity:1.2}),
   sign:std(0xffffff,{map:atlas,roughness:.78})}
  nameSkins(M,[['wood',/^(teal|blue|green|red|sign)$/]])
  return M
 }
 const mat=k=>materials()[k]

 // ---------- frames: a local origin with a heading, so parts and their
 // collision boxes always turn together
 function frame(g,X,Y,Z,a){g.position.set(0,0,0);return {g,X,Y,Z,a}}
 function world(f,x,y,z){const c=cos(f.a),s=sin(f.a);return new V(f.X+x*c+z*s,f.Y+y,f.Z-x*s+z*c)}
 function sub(f,x,y,z,a=0){
  const g=group(f.g,x,y,z);g.rotation.y=a
  const p=world(f,x,y,z);return {g,X:p.x,Y:p.y,Z:p.z,a:f.a+a}
 }
 function solid(f,x,y,z,w,h,d,a=0,m='wood'){const p=world(f,x,y,z);barrier(ZERO,p.x,p.y,p.z,w,h,d,f.a+a,m)}
 function box(f,m,x,y,z,w,h,d,hard=false,a=0){
  const o=part(f.g,typeof m==='string'?mat(m):m,x,y,z,w,h,d,a);if(hard)solid(f,x,y,z,w,h,d,a);return o
 }
 function rod(f,m,a,b,r,n=7){return mesh(f.g,bar(a,b,r,n),mat(m))}
 function bar(a,b,r,n){
  const p=new V(...a),q=new V(...b),d=q.clone().sub(p),geo=new T.CylinderGeometry(r,r,d.length(),n)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()));geo.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);return geo
 }
 function drum(f,m,x,y,z,r,h,n=12,top=r){return mesh(f.g,new T.CylinderGeometry(top,r,h,n),mat(m),x,y+h/2,z)}
 const lump=new T.SphereGeometry(1,9,6)
 function blob(f,m,x,y,z,a,b=a,c=a){const o=mesh(f.g,lump,mat(m),x,y,z);o.scale.set(a,b,c);return o}
 function pot(f,m,x,y,z,s=1,k=0){
  const line=[[[0,0],[.14,0],[.23,.16],[.22,.32],[.12,.42],[.15,.47],[.12,.47],[.1,.41],[0,.38]],[[0,0],[.1,0],[.16,.1],[.1,.3],[.07,.42],[.1,.5],[.07,.5],[0,.44]],[[0,0],[.17,0],[.24,.2],[.26,.26],[.23,.26],[.16,.06],[0,.05]]][k%3]
  const o=mesh(f.g,new T.LatheGeometry(line.map(p=>new T.Vector2(...p)),12),mat(m),x,y,z);o.scale.setScalar(s);return o
 }
 // A sloping slab from a top edge a-b to a bottom edge d-c. a may equal b.
 function slab(f,m,a,b,c,d,t=.1,k=2){
  let [A,B,C,D]=[a,b,c,d].map(p=>new V(...p))
  let n=C.clone().sub(D).cross(A.clone().add(B).multiplyScalar(.5).sub(D)).normalize()
  if(n.y<-.001){[A,B,C,D]=[B,A,D,C];n.negate()}
  const U=C.clone().sub(D).normalize(),W=new V().crossVectors(U,n),pos=[],uv=[]
  const low=[A,B,C,D].map(p=>p.clone().addScaledVector(n,-t))
  const face=(...q)=>{for(const i of [0,1,2,0,2,3]){const p=q[i];pos.push(p.x,p.y,p.z);const e=p.clone().sub(A);uv.push(e.dot(U)/k,-e.dot(W)/k+e.dot(n)/k)}}
  face(D,C,B,A);face(low[0],low[1],low[2],low[3])
  face(low[3],low[2],C,D);face(low[1],low[0],A,B);face(low[2],low[1],B,C);face(low[0],low[3],D,A)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  return mesh(f.g,g,typeof m==='string'?mat(m):m)
 }
 function fringe(f,a,b,y,h=.34){
  const A=new V(a[0],y,a[1]),B=new V(b[0],y,b[1]),L=A.distanceTo(B),g=new T.PlaneGeometry(L,h),u=g.attributes.uv
  for(let i=0;i<4;i++)u.setX(i,u.getX(i)*L/1.7)
  const o=mesh(f.g,g,mat('fringe'),(A.x+B.x)/2,y-h/2,(A.z+B.z)/2);o.rotation.y=-Math.atan2(B.z-A.z,B.x-A.x)
 }
 // Roof over the rectangle [x0,x1] x [z0,z1], eaves at y.
 // form: 'front' gable facing the street, 'side' eaves facing the street, 'hip'.
 function roof(f,kind,form,x0,x1,z0,z1,y,rise,gable=null,inset=.35){
  const cx=(x0+x1)/2,cz=(z0+z1)/2,t=kind==='thatch'?.26:kind==='tile'?.12:.07,Y=y+rise,dark='dark'
  if(form==='hip'){
   const wide=x1-x0>=z1-z0,l=max(.3,abs((x1-x0)-(z1-z0))/2)
   const p=wide?[cx-l,Y,cz]:[cx,Y,cz-l],q=wide?[cx+l,Y,cz]:[cx,Y,cz+l]
   const a=[x0,y,z0],b=[x1,y,z0],c=[x1,y,z1],d=[x0,y,z1]
   if(wide){slab(f,kind,p,q,c,d,t);slab(f,kind,q,p,a,b,t);slab(f,kind,q,q,b,c,t);slab(f,kind,p,p,d,a,t)}
   else{slab(f,kind,p,q,d,a,t);slab(f,kind,q,p,b,c,t);slab(f,kind,p,p,a,b,t);slab(f,kind,q,q,c,d,t)}
   rod(f,kind==='thatch'?'dark':kind,[p[0],Y+.02,p[2]],[q[0],Y+.02,q[2]],.11)
   for(const [e,r] of [[a,p],[b,wide?q:p],[c,q],[d,wide?p:q]])rod(f,kind==='tin'?'tin':kind==='tile'?'tile':'thatch',[e[0],y,e[2]],[r[0],Y,r[2]],kind==='thatch'?.13:.07)
  }else if(form==='side'){
   slab(f,kind,[x0,Y,cz],[x1,Y,cz],[x1,y,z1],[x0,y,z1],t);slab(f,kind,[x1,Y,cz],[x0,Y,cz],[x0,y,z0],[x1,y,z0],t)
   rod(f,kind,[x0,Y,cz],[x1,Y,cz],t*.7+.05)
   for(const x of [x0+inset,x1-inset]){
    const k=inset*0+.06
    if(gable)slab(f,gable,[x,Y-t-.04,cz],[x,Y-t-.04,cz],[x,y-.1,z1-inset],[x,y-.1,z0+inset],.1)
    const X=x<cx?x0:x1
    for(const s of [-1,1])rod(f,dark,[X,Y-t/2-k,cz],[X,y-t/2-k,s<0?z0:z1],.055,5)
   }
  }else{
   slab(f,kind,[cx,Y,z0],[cx,Y,z1],[x1,y,z1],[x1,y,z0],t);slab(f,kind,[cx,Y,z1],[cx,Y,z0],[x0,y,z0],[x0,y,z1],t)
   rod(f,kind,[cx,Y,z0],[cx,Y,z1],t*.7+.05)
   for(const z of [z0+inset,z1-inset]){
    if(gable)slab(f,gable,[cx,Y-t-.04,z],[cx,Y-t-.04,z],[x1-inset,y-.1,z],[x0+inset,y-.1,z],.1)
    const Z=z<cz?z0:z1
    for(const s of [x0,x1])rod(f,dark,[cx,Y-t/2-.06,Z],[s,y-t/2-.06,Z],.055,5)
   }
  }
  if(kind==='thatch'){
   if(form!=='front'){fringe(f,[x0,z1],[x1,z1],y-.1);fringe(f,[x0,z0],[x1,z0],y-.1)}
   if(form!=='side'){fringe(f,[x0,z0],[x0,z1],y-.1);fringe(f,[x1,z0],[x1,z1],y-.1)}
  }
 }
 // One wall in its own frame: x runs along it, +z is outside. Holes are
 // [centre, width, sill, head, kind].
 function wall(f,m,x,z,a,L,y0,y1,holes=[],trim='dark',t=.15){
  const w=sub(f,x,0,z,a),pieces=[]
  let at=-L/2
  for(const [c,W,s,h,kind] of holes.slice().sort((p,q)=>p[0]-q[0])){
   const l=c-W/2,r=c+W/2
   if(l>at+.01)pieces.push([(at+l)/2,(y0+y1)/2,l-at,y1-y0])
   if(s>y0+.02)pieces.push([c,(y0+s)/2,W,s-y0])
   if(h<y1-.02)pieces.push([c,(h+y1)/2,W,y1-h])
   at=r
   if(kind)opening(w,c,W,s,h,kind,trim)
  }
  if(at<L/2-.01)pieces.push([(at+L/2)/2,(y0+y1)/2,L/2-at,y1-y0])
  for(const [X,Y,W,H] of pieces)box(w,m,X,Y,0,W,H,t,true)
  return w
 }
 function opening(w,c,W,s,h,kind,trim){
  const H=h-s,y=(s+h)/2
  for(const k of [-1,1])box(w,trim,c+k*(W/2+.02),y,.03,.11,H+.16,.22)
  box(w,trim,c,h+.04,.04,W+.32,.13,.24)
  if(kind==='window'||kind==='sash'){
   box(w,trim,c,s-.04,.1,W+.3,.09,.34)
   Smash.soft('pane',()=>{box(w,'glass',c,y,-.01,W,H,.025);solid(w,c,y,0,W,H,.08)},'glass')
   box(w,trim,c,y,.01,.05,H,.06);box(w,trim,c,y+H*.1,.01,W,.05,.06)
   if(kind==='window')for(const k of [-1,1]){
    const X=c+k*(W/2+W*.25+.08)
    box(w,trim,X,y,.12,W*.46,H+.06,.045)
    for(let j=0;j<5;j++)box(w,trim,X,s+H*(.14+j*.18),.148,W*.38,.035,.03)
   }
  }else if(kind==='door'){
   box(w,trim,c,y,.0,W,H,.07,true)
   for(const j of [.22,.78])box(w,'dark',c,s+H*j,.05,W*.92,.12,.04)
   blob(w,'brass',c+W*.36,s+H*.48,.09,.045)
   box(w,'paving',c,s-.02,.5,W+.5,.13,.75)
  }
 }
 function cornerPosts(f,w,d,y,h,m='dark'){for(const a of [-1,1])for(const b of [-1,1])box(f,m,a*w/2,y+h/2,b*d/2,.2,h,.2)}
 function signBoard(f,key,x,y,z,w=2.9,round=false,a=0){
  const i=SLOT.indexOf(key),v1=1-(i*146)/2048,v0=1-(i*146+144)/2048,h=round?w*.6:w*.19
  const o=box(f,'sign',x,y,z,w,h,.06,false,a),u=o.geometry.attributes.uv,[l,r]=round?[768/1024,1]:[0,768/1024]
  for(let k=0;k<24;k++)if(k>=16){u.setXY(k,(k%2)?r:l,(k%4)<2?v1:v0)}else u.setXY(k,.5,v1-.0005)
  return o
 }
 // A small double-sided board on an iron bracket, readable along the street.
 function hanging(f,key,x,y,z){
  rod(f,'iron',[x,y+.5,z-.1],[x,y+.5,z+1.1],.025,6);rod(f,'iron',[x,y+.1,z-.1],[x,y+.5,z+.6],.018,5)
  const q=sub(f,x,y,z+.62,PI/2);signBoard(q,key,0,0,0,.86,true)
  for(const k of [-.3,.3])rod(q,'iron',[k,.24,0],[k,.5,0],.01,4)
 }
 const STRIPES=[['crimson','linen'],['mustard','linen'],['jade','linen'],['indigo','linen']]
 function awning(f,x,y,z,w,k,depth=1.25){
  const n=Math.max(5,Math.round(w/.36)),s=w/n
  for(let i=0;i<n;i++){
   const m=STRIPES[k%4][i%2],X=x-w/2+i*s
   slab(f,m,[X,y,z],[X+s,y,z],[X+s,y-.42,z+depth],[X,y-.42,z+depth],.03)
   box(f,m,X+s/2,y-.53,z+depth,s,.2,.02)
  }
  for(const e of [-1,1])rod(f,'iron',[x+e*w*.48,y-.75,z],[x+e*w*.48,y-.44,z+depth*.95],.018,5)
 }
 function chimney(f,x,y,z,h,m='stone'){
  box(f,m,x,y+h/2,z,.62,h,.62);box(f,m,x,y+h,z,.8,.14,.8);drum(f,'clay',x,y+h+.05,z,.16,.3,10,.13)
  chimneys.push(world(f,x,y+h+.4,z))
 }
 function lantern(f,x,y,z,s=.8){
  prop(f.g,'wooden_lantern_01',x,y,z,0,s);const g=drum(f,'glass',x,y+.17*s,z,.06*s,.17*s,7)
  lamps.push(world(f,x,y+.3,z));return g
 }
 function barrelAt(f,x,z,s=1,water=false){
  drum(f,'wood',x,0,z,.28*s,.82*s,12);for(const y of [.12,.62])drum(f,'iron',x,y*s,z,.29*s,.05*s,12)
  drum(f,water?'glaze':'dark',x,.79*s,z,.25*s,.04*s,12);solid(f,x,.42*s,z,.5*s,.84*s,.5*s)
 }
 function crate(f,x,y,z,s,a,fill){
  const q=sub(f,x,y,z,a)
  for(const k of [-1,1]){for(const j of [0,1]){box(q,'wood',0,.1*s+j*.17*s,k*.22*s,.66*s,.13*s,.03);box(q,'wood',k*.32*s,.1*s+j*.17*s,0,.03,.13*s,.44*s)}}
  box(q,'wood',0,.03*s,0,.62*s,.03,.42*s)
  if(fill)for(let i=0;i<9;i++)blob(q,fill,(-.2+(i%3)*.2)*s,(.3+.03*(i%2))*s,(-.12+Math.floor(i/3)*.12)*s,.085*s)
 }
 // ---------- stock, so each shop is recognisable from the street
 const CLOTHS=['crimson','mustard','indigo','jade','linen','plum']
 function goods(f,kind,x,y,z,w,k=0){
  const n=Math.max(3,Math.floor(w/.34)),X=i=>x-w/2+(i+.5)*w/n
  for(let i=0;i<n;i++){
   const a=X(i),j=i+k
   if(kind==='bread'){
    if(j%3===0)for(let q=0;q<3;q++)blob(f,'loaf',a+(q-1)*.09,y+.06,z,.06,.06,.19)
    else if(j%3===1)for(let q=0;q<4;q++)blob(f,'loaf',a+(q%2-.5)*.15,y+.055,z+(q>1?.09:-.09),.08,.06,.08)
    else blob(f,'crust',a,y+.085,z,.15,.1,.13)
   }else if(kind==='medicine'){
    for(let q=0;q<3;q++){const m=['glaze','jade','mustard','linen','clay'][(j*3+q)%5],h=.13+.05*((j+q)%3);drum(f,m,a+(q-1)*.1,y,z+(q%2)*.06,.042,h,8);drum(f,'dark',a+(q-1)*.1,y+h,z+(q%2)*.06,.026,.035,7)}
   }else if(kind==='noodles'){
    if(j%2){for(let q=0;q<3;q++)pot(f,q%2?'glaze':'linen',a,y+q*.05,z,.55,2)}else pot(f,'clay',a,y,z,.6,0)
   }else if(kind==='tea'){
    if(j%2){blob(f,'glaze',a,y+.1,z,.11,.1,.11);rod(f,'glaze',[a+.08,y+.1,z],[a+.2,y+.17,z],.018,5);blob(f,'glaze',a,y+.2,z,.03)}else drum(f,['jade','crimson','mustard'][j%3],a,y,z,.075,.2,10)
   }else if(kind==='tavern'){
    for(let q=0;q<2;q++){drum(f,['jade','glaze','clay'][(j+q)%3],a+(q-.5)*.13,y,z,.045,.2,8);drum(f,['jade','glaze','clay'][(j+q)%3],a+(q-.5)*.13,y+.2,z,.018,.1,7)}
   }else if(j%4===0)for(let q=0;q<3;q++)drum(f,'iron',a+(q-1)*.09,y,z,.042,.12,9)
   else if(j%4===1)box(f,CLOTHS[j%6],a,y+.1,z,.26,.2,.2)
   else if(j%4===2){const r=mesh(f.g,new T.TorusGeometry(.1,.035,6,12),mat('wood'),a,y+.04,z);r.rotation.x=PI/2;drum(f,'glaze',a,y,z,.05,.16,8)}
   else pot(f,'clay',a,y,z,.5,j)
  }
 }
 function shelves(f,kind,x,z,a,w,rows=4){
  const q=sub(f,x,0,z,a)
  for(const s of [-1,1])box(q,'dark',s*w/2,1.05,0,.07,2.1,.36)
  for(let j=0;j<rows;j++){box(q,'wood',0,.35+j*.5,0,w,.05,.36);goods(q,kind,0,.375+j*.5,0,w-.15,j*2)}
  solid(q,0,1.05,0,w+.1,2.1,.4)
 }
 function table(f,x,z,a=0,seats=2){
  const q=sub(f,x,0,z,a)
  drum(q,'wood',0,.7,0,.46,.06,14);drum(q,'dark',0,0,0,.07,.7,8);drum(q,'dark',0,0,0,.26,.05,10);solid(q,0,.4,0,.66,.78,.66)
  for(let i=0;i<seats;i++){const t=i*TAU/seats+.3,X=.82*cos(t),Z=.82*sin(t);drum(q,'wood',X,.42,Z,.18,.05,10);for(let k=0;k<3;k++)rod(q,'dark',[X+.06*cos(k*2.1),.42,Z+.06*sin(k*2.1)],[X+.15*cos(k*2.1),0,Z+.15*sin(k*2.1)],.018,5)}
  pot(q,'glaze',.12,.76,.06,.3,2);drum(q,'clay',-.14,.76,-.08,.04,.1,8)
 }
 function flowerBox(f,x,y,z,w,k=0){
  box(f,'dark',x,y,z,w,.16,.2)
  // Loose foliage: crossed blades of mixed size with blossoms above them.
  const pos=[],uv=[],n=Math.round(w*26)
  for(let i=0;i<n;i++){
   const X=x+(rnd()-.5)*w*.94,Z=z+(rnd()-.5)*.2,h=rand(.1,.28),t=rnd()*TAU,l=rand(.03,.12),e=.035
   const c=cos(t),q=sin(t),Y=y+.06
   pos.push(X-q*e,Y,Z+c*e,X+q*e,Y,Z-c*e,X+c*l+q*e*.8,Y+h*.6,Z+q*l-c*e*.8,X-q*e,Y,Z+c*e,X+c*l+q*e*.8,Y+h*.6,Z+q*l-c*e*.8,X+c*l*1.6,Y+h,Z+q*l*1.6)
   for(let j=0;j<6;j++)uv.push(0,0)
   if(i%5===0)blob(f,['crimson','mustard','plum','linen'][(i/5+k|0)%4],X+c*l,Y+h,Z+q*l,.035,.028,.035)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  mesh(f.g,geo,mat('leaf'))
 }

 // ---------- buildings
 function shop(f,s){
  const {w,d}=s,H=2.75,wide=w-2.5,doorX=-w/2+.95,win=doorX+.6+.25+wide/2
  box(f,'paving',0,-.03,.2,w+.3,.12,d+.9)
  box(f,'wood',0,.035,0,w-.1,.03,d-.1)
  wall(f,s.wall,0,d/2,0,w,0,H,[[doorX,1.16,0,2.2,'frame'],[win,wide,.95,2.2,'frame']],s.trim)
  wall(f,s.wall,w/2,0,PI/2,d,0,H,[[0,1,1,2.1,'window']],s.trim)
  wall(f,s.wall,0,-d/2,PI,w,0,H,[],s.trim)
  for(const z of [-d*.25,d*.2])box(f,'dark',0,H-.06,z,w,.14,.16)
  wall(f,s.wall,-w/2,0,-PI/2,d,0,H,[[0,1,1,2.1,'window']],s.trim)
  cornerPosts(f,w,d,0,H,s.trim)
  // The leaf stands open against the inside wall.
  const leaf=sub(f,doorX-.6,0,d/2-.1,PI/2-.12);box(leaf,s.trim,.55,1.1,0,1.1,2.14,.06)
  // Serving ledge under the window, stocked for passers-by.
  box(f,'wood',win,.95,d/2+.18,wide+.1,.07,.62);goods(f,s.goods,win,.985,d/2+.2,wide-.1,1)
  box(f,s.trim,win,.5,d/2+.11,wide,.82,.06);solid(f,win,.55,d/2+.15,wide,.95,.6)
  awning(f,win,2.46,d/2+.09,wide+.35,s.awning||0)
  box(f,'wood',win,.93,d/2-1.35,wide-.3,.08,.6);box(f,'dark',win,.46,d/2-1.35,wide-.45,.88,.48);solid(f,win,.48,d/2-1.35,wide-.3,.96,.6)
  goods(f,s.goods,win,.97,d/2-1.35,wide*.5,3)
  shelves(f,s.goods,s.chimney?-.75:win-.1,-d/2+.3,0,s.chimney?w-3:wide-.1);shelves(f,s.goods,-w/2+.3,-.65,PI/2,d*.42,4)
  lantern(f,win+wide*.36,.97,d/2-1.35)
  const R=s.roof==='thatch'?1.9:1.45,tall=s.front?H+.02:H
  roof(f,s.roof,s.front?'front':s.roof==='thatch'?'hip':'side',-w/2-.45,w/2+.45,-d/2-.5,d/2+(s.front?.1:.55),tall,R,s.wall)
  if(s.front){ // stepped shopfront that hides the gable
   box(f,s.wall,0,H+.5,d/2+.12,w+.2,1.05,.14);box(f,s.wall,0,H+1.3,d/2+.12,w*.55,.62,.14)
   box(f,s.trim,0,H+1.05,d/2+.14,w+.4,.12,.26);box(f,s.trim,0,H+1.64,d/2+.14,w*.55+.2,.11,.24)
   signBoard(f,s.sign,0,H+.5,d/2+.23,w*.74)
  }else{signBoard(f,s.sign,.15,2.86,d/2+.62,min(3.7,w*.62));for(const k of [-1,1])rod(f,'iron',[.15+k*1.3,3.1,d/2+.62],[.15+k*1.3,3.35,d/2+.3],.014,4)}
  hanging(f,s.sign,-w/2+.12,2.35,d/2+.1)
  if(s.chimney){ // a brick oven with a live fire, its flue running up through the roof
   const x=w/2-.85,z=-d/2+1.1
   box(f,'stone',x,.7,z,1.3,1.4,1.2,true);box(f,'stone',x,1.45,z,1.42,.1,1.32);box(f,'coal',x-.66,.85,z,.02,.34,.5);box(f,'iron',x-.67,1.08,z,.03,.09,.62)
   chimney(f,x+.1,1.5,z-.15,H+.6)
  }
  barrelAt(f,-w/2-.05,d/2+.55,.86)
  if(s.goods==='bread'){ // sacks of flour
   for(let i=0;i<3;i++)blob(f,'linen',w/2+.35,.24+.3*(i>1),.9+(i%2)*.5+(i>1?.25:0),.26,.22,.2)
  }else if(s.goods==='general'){crate(f,w/2-.5,0,d/2+.75,1,.1,'crimson');for(let i=0;i<3;i++)rod(f,'wood',[-w/2+.7+i*.12-.95,0,d/2+1],[-w/2-.2+i*.1,1.6,d/2+.2],.02,5);crate(f,w/2+.55,0,1,1.1,PI/2,'mustard')}
  else if(s.goods==='noodles')for(const k of [-1,0,1]){drum(f,'wood',win+k*.8,.5,d/2+1.1,.2,.06,10);drum(f,'dark',win+k*.8,0,d/2+1.1,.05,.5,7)}
  else if(s.goods==='medicine'){for(let i=0;i<7;i++){const X=win-wide/2+.2+i*wide/7;rod(f,'leaf',[X,2.2,d/2-.25],[X,1.86,d/2-.25],.05,5)}flowerBox(f,w/2-.3,.15,d/2+.6,.8)}
 }
 function house(f,s){
  const {w,d}=s,H=2.7,k=s.u>0?1:-1
  box(f,'stone',0,.04,0,w+.16,.26,d+.16)
  wall(f,s.wall,0,d/2,0,w,.1,H,[[-k*w*.06,1,.2,2.2,'door'],[k*w*.3,.9,1.05,2.05,'window'],[-k*w*.34,.7,1.15,2.05,'sash']],s.trim)
  wall(f,s.wall,w/2,0,PI/2,d,.1,H,[[.3,.95,1.05,2.05,'window']],s.trim)
  wall(f,s.wall,0,-d/2,PI,w,.1,H,[[w*.22,.9,1.1,2.05,'window'],[-w*.22,.9,1.1,2.05,'sash']],s.trim)
  wall(f,s.wall,-w/2,0,-PI/2,d,.1,H,[[-.3,.95,1.05,2.05,'window']],s.trim)
  cornerPosts(f,w,d,0,H,s.trim)
  roof(f,s.roof,s.porch?'side':s.roof==='thatch'?'hip':'front',-w/2-.5,w/2+.5,-d/2-.5,d/2+.5,H,s.roof==='thatch'?2:1.5,s.wall)
  if(s.porch){
   const z=d/2+1.5
   box(f,'wood',0,.08,d/2+.85,w,.12,1.5)
   slab(f,s.roof,[-w/2-.2,2.72,d/2+.1],[w/2+.2,2.72,d/2+.1],[w/2+.2,2.25,z+.35],[-w/2-.2,2.25,z+.35],s.roof==='thatch'?.18:.07)
   if(s.roof==='thatch')fringe(f,[-w/2-.2,z+.35],[w/2+.2,z+.35],2.16,.26)
   for(const x of [-w/2+.1,-k*w*.06-.8,-k*w*.06+.8,w/2-.1])box(f,s.trim,x,1.15,z,.12,2.3,.12,true)
   for(const [a,b] of [[-w/2+.1,-k*w*.06-.8],[-k*w*.06+.8,w/2-.1]]){box(f,s.trim,(a+b)/2,.85,z,b-a,.08,.08);solid(f,(a+b)/2,.5,z,b-a,.8,.1);for(let x=a+.18;x<b;x+=.22)box(f,s.trim,x,.47,z,.04,.74,.04)}
   const q=sub(f,k*w*.32,.14,d/2+.75);box(q,'wood',0,.42,0,1.2,.06,.4);box(q,'wood',0,.72,-.18,1.2,.3,.04);for(const e of [-.5,.5])box(q,'dark',e,.2,0,.06,.4,.36)
   lantern(f,-k*w*.06+.95,1.8,d/2+.15,.6)
  }else flowerBox(f,k*w*.3,.94,d/2+.24,1.1,s.w*3|0)
  if(s.chimney)chimney(f,-w*.28,H+.35,0,2)
  barrelAt(f,k*(w/2+.42),-d*.2,.9,true)
 }
 function inn(f,s){
  const {w,d}=s,H=2.85,H2=5.35,z=d/2,T1=s.trim
  box(f,'paving',0,-.03,.6,w+.4,.12,d+1.9);box(f,'wood',0,.035,0,w-.1,.03,d-.1)
  const side=[[-d*.22,.95,1,2.1,'window'],[d*.22,.95,1,2.1,'window']]
  wall(f,'stone',0,z,0,w,0,.5,[[0,1.7,0,.5]],T1,.2)
  wall(f,s.wall,0,z,0,w,.5,H,[[0,1.7,.5,2.3,'frame'],[-w*.33,1.3,.95,2.15,'window'],[w*.33,1.3,.95,2.15,'window']],T1)
  wall(f,s.wall,w/2,0,PI/2,d,0,H,side,T1);wall(f,s.wall,-w/2,0,-PI/2,d,0,H,side,T1);wall(f,s.wall,0,-z,PI,w,0,H,[],T1)
  box(f,'dark',0,H+.04,0,w+.2,.16,d+.2)
  const up=[[-w*.32,.95,H+.85,H+1.95,'window'],[w*.32,.95,H+.85,H+1.95,'window']]
  wall(f,s.wall,0,z,0,w,H+.1,H2,[...up,[0,1,H+.12,H+2.1,'sash']],T1);wall(f,s.wall,0,-z,PI,w,H+.1,H2,up,T1)
  for(const [X,a] of [[w/2,PI/2],[-w/2,-PI/2]])wall(f,s.wall,X,0,a,d,H+.1,H2,side.map(q=>[q[0],q[1],H+.85,H+1.95,'window']),T1)
  cornerPosts(f,w,d,0,H2,'dark')
  for(const x of [-w*.17,w*.17])box(f,'dark',x,(H+H2)/2,z+.08,.14,H2-H,.06)
  // Balcony over the entrance, on posts that frame the terrace.
  const Z=z+1.45
  box(f,'wood',0,H+.02,z+.8,w,.12,1.55)
  for(const x of [-w/2+.12,-1.05,1.05,w/2-.12]){box(f,T1,x,H/2,Z,.15,H,.15,true);box(f,T1,x,H+.6,Z,.12,1.15,.12)}
  box(f,T1,0,H+1.08,Z,w,.09,.1);box(f,T1,0,H+.2,Z,w,.07,.07);for(let x=-w/2+.25;x<w/2;x+=.24)box(f,T1,x,H+.64,Z,.045,.84,.045)
  for(const k of [-1,1]){box(f,T1,k*(w/2-.12),H+1.08,z+.75,.09,.09,1.4);flowerBox(f,k*w*.3,H+1.16,Z+.08,1.7,k+3)}
  roof(f,s.roof,s.roof==='thatch'?'hip':'side',-w/2-.55,w/2+.55,-z-.55,Z+.35,H2,2,s.wall,.55)
  signBoard(f,s.sign,0,H-.22,Z+.1,3.6);hanging(f,s.sign,w/2-.1,2.1,Z+.02)
  chimney(f,-w*.33,H2+.5,-d*.2,2.3)
  // Common room: bar, bottles, stairs and tables.
  shelves(f,s.goods,-.6,-z+.3,0,w*.5,4)
  box(f,'wood',-.6,1.02,-z+1.45,w*.55,.08,.6);box(f,'dark',-.6,.5,-z+1.45,w*.52,.98,.42);solid(f,-.6,.52,-z+1.45,w*.55,1.04,.6)
  goods(f,s.goods,-1.1,1.06,-z+1.45,w*.3,2);lantern(f,.75,1.06,-z+1.45)
  for(let i=0;i<9;i++)box(f,'wood',w/2-.55,.16+i*.31,z-1-i*.36,.85,.07,.36);solid(f,w/2-.55,1.2,-.6,.9,2.4,3.4)
  table(f,-w*.28,z-1.3,.2,3);lantern(f,-w*.28+.1,.76,z-1.45,.6)
  table(f,-w*.32,z+.78,.6,2);table(f,w*.32,z+.78,-.2,2)
  if(s.sign==='tea')for(const x of [-w*.25,0,w*.25]){blob(f,x?'crimson':'mustard',x,2.3,Z+.02,.17,.21,.17);rod(f,'iron',[x,2.5,Z],[x,2.8,Z],.008,4)}
 }
 function forge(f,s){
  const {w,d}=s,H=2.7
  box(f,'paving',0,-.03,0,w+.3,.12,d+.5)
  wall(f,'stone',0,-d/2,PI,w,0,H,[],'dark',.22);wall(f,'stone',-w/2,-d*.12,-PI/2,d*.76,0,1.3,[],'dark',.22);wall(f,'stone',w/2,0,PI/2,d,0,H,[[.2,.9,1.1,2,'sash']],'dark',.22)
  for(const x of [-w/2,0,w/2])box(f,'dark',x,H/2,d/2,.2,H,.2,true)
  box(f,'dark',0,H,d/2,w+.3,.2,.2);box(f,'dark',-w/2,H,0,.2,.2,d)
  roof(f,s.roof,'side',-w/2-.5,w/2+.5,-d/2-.45,d/2+.6,H+.1,1.35,'dark')
  signBoard(f,s.sign,0,2.46,d/2+.16,3.1)
  // Hearth, hood and bellows.
  box(f,'stone',w/2-1.15,.45,-d/2+.95,1.6,.9,1.3,true);box(f,'coal',w/2-1.15,.92,-d/2+.95,1,.08,.75)
  for(let i=0;i<9;i++)blob(f,i%3?'iron':'coal',w/2-1.55+(i%3)*.4,.96,-d/2+.7+Math.floor(i/3)*.25,.1,.06,.09)
  slab(f,'iron',[w/2-1.45,2.5,-d/2+.7],[w/2-.85,2.5,-d/2+.7],[w/2-.4,1.75,-d/2+1.65],[w/2-1.9,1.75,-d/2+1.65],.04)
  chimney(f,w/2-1.15,H,-d/2+.55,2.4)
  box(f,'dark',w/2-2.35,.75,-d/2+.75,.5,.5,.9);rod(f,'wood',[w/2-2.35,1,-d/2+.6],[w/2-2.35,1.5,-d/2+1.4],.03)
  // Anvil on a stump, quench barrel, tools on the wall.
  drum(f,'wood',-.1,0,.1,.27,.5,12);box(f,'iron',-.1,.6,.1,.16,.16,.22);box(f,'iron',-.1,.73,.1,.6,.12,.2);rod(f,'iron',[.2,.73,.1],[.48,.75,.1],.05,7);solid(f,-.1,.42,.1,.5,.84,.5)
  barrelAt(f,.85,-.5,.8,true)
  const X=-w/4
  box(f,'wood',X,.84,-d/2+.5,w*.42,.08,.72);for(const e of [-1,1])box(f,'dark',X+e*w*.18,.4,-d/2+.5,.1,.8,.6);solid(f,X,.45,-d/2+.5,w*.42,.9,.72)
  for(let i=0;i<7;i++){const x=X-w*.17+i*w*.057;rod(f,'wood',[x,1.35,-d/2+.16],[x,1.95,-d/2+.16],.016,5);box(f,'iron',x,1.95,-d/2+.17,.14,.1,.06)}
  for(let i=0;i<3;i++)rod(f,'iron',[X-.6+i*.35,.91,-d/2+.3],[X-.2+i*.35,.91,-d/2+.75],.022,5)
  lantern(f,X+w*.16,.88,-d/2+.45)
  for(let i=0;i<5;i++){const r=mesh(f.g,new T.TorusGeometry(.1,.018,5,10,PI*1.5),mat('iron'),w/2-.14,1.3+(i%2)*.3,-.9+i*.24);r.rotation.y=PI/2}
 }
 function shed(f,s){ // the carpenter's open workshop
  const {w,d}=s,H=2.8
  wall(f,s.wall,0,-d/2,PI,w,0,H,[[0,1.1,1.1,2,'window']],'dark');wall(f,s.wall,-w/2,-d*.2,-PI/2,d*.6,0,H,[],'dark')
  for(const x of [-w/2,-w/6,w/6,w/2])box(f,'dark',x,H/2,d/2,.18,H,.18,true);box(f,'dark',w/2,H/2,-d/2,.18,H,.18,true)
  box(f,'dark',0,H,d/2,w+.3,.2,.18);box(f,'dark',w/2,H,0,.18,.2,d);roof(f,s.roof,'side',-w/2-.5,w/2+.5,-d/2-.4,d/2+.6,H+.1,1.3,s.wall)
  signBoard(f,s.sign,0,2.52,d/2+.15,3.2)
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)box(f,j%2?'wood':'plank',w/2-1.2+i*.27,.1+j*.12,-d/2+2,.24,.07,3.4);solid(f,w/2-.8,.3,-d/2+2,1.15,.55,3.4)
  box(f,'wood',-1,.86,.1,2.3,.1,.8);for(const a of [-1,1])for(const b of [-1,1])box(f,'dark',-1+a*1,.42,.1+b*.3,.1,.84,.1);solid(f,-1,.45,.1,2.3,.9,.8)
  box(f,'plank',-1.1,.94,.1,1.7,.05,.22,false,.1);box(f,'iron',-.5,.98,.25,.5,.02,.1,false,.5);box(f,'wood',-1.7,.98,.25,.24,.12,.09)
  // A half-built door and a rowing boat's ribs make the trade plain.
  const q=sub(f,-w/2+.35,0,-.9,PI/2);for(let i=0;i<5;i++)box(q,'plank',-.4+i*.2,1.02,.1,.19,2,.05).rotation.x=-.08
  const b=sub(f,1.2,.25,d/2+1.25,.1)
  box(b,'wood',0,.06,0,2.7,.1,.12)
  for(let i=-3;i<=3;i++){const r=.62*(1-(i/4.2)**2);for(const k of [-1,1]){rod(b,'wood',[i*.38,.1,0],[i*.38,.28,k*r*.7],.03,5);rod(b,'wood',[i*.38,.28,k*r*.7],[i*.38,.62,k*r],.03,5);if(i<3){const r2=.62*(1-((i+1)/4.2)**2);for(const [y,g] of [[.28,.7],[.62,1]])rod(b,'plank',[i*.38,y,k*r*g],[(i+1)*.38,y,k*r2*g],.045,5)}}}
  solid(b,0,.35,0,2.7,.7,1.2)
  for(let i=0;i<14;i++)blob(f,'loaf',-1.6+rnd()*2.4,.03,-.6+rnd()*1.6,.09,.02,.05)
  lantern(f,-2,.91,.1)
 }
 function chapel(f,s){
  const {w,d}=s,H=3.3
  box(f,'paving',0,-.03,.2,w+.4,.12,d+1);box(f,'stone',0,.05,0,w+.1,.14,d+.1)
  wall(f,'white',0,d/2,0,w,.1,H,[[0,1.4,.1,2.5,'frame']],'dark',.22);wall(f,'white',0,-d/2,PI,w,.1,H,[[0,.7,1.4,2.7,'sash']],'dark',.22)
  for(const [x,a] of [[w/2,PI/2],[-w/2,-PI/2]])wall(f,'white',x,0,a,d,.1,H,[-2,0,2].map(z=>[z,.62,1.1,2.5,'sash']),'dark',.22)
  roof(f,s.roof,'front',-w/2-.4,w/2+.4,-d/2-.35,d/2+.4,H,2.3,'white',.42)
  // Bell tower over the door.
  const z=d/2-.85
  box(f,'white',0,H+1.75,z,1.6,2.5,1.5)
  for(const a of [-1,1])for(const b of [-1,1])box(f,'dark',a*.68,H+3.6,z+b*.62,.18,1.3,.18)
  box(f,'dark',0,H+3,z,1.8,.14,1.7);box(f,'dark',0,H+4.22,z,1.8,.12,1.7)
  const bell=mesh(f.g,new T.LatheGeometry([[0,.5],[.12,.5],[.2,.36],[.24,.12],[.34,0],[.3,0],[.2,.1],[0,.4]].map(p=>new T.Vector2(...p)),14),mat('brass'),0,H+3.35,z)
  bell.userData.bell=true
  const c=[0,H+6,z];for(const [a,b] of [[[-1.05,z+1],[1.05,z+1]],[[1.05,z+1],[1.05,z-1]],[[1.05,z-1],[-1.05,z-1]],[[-1.05,z-1],[-1.05,z+1]]])slab(f,'tile',c,c,[b[0],H+4.28,b[1]],[a[0],H+4.28,a[1]],.08)
  box(f,'dark',0,H+6.35,z,.08,.9,.08);box(f,'dark',0,H+6.5,z,.5,.08,.08)
  const ring=mesh(f.g,new T.TorusGeometry(.42,.07,7,20),mat('dark'),0,H+1.75,d/2+.0);const pane=mesh(f.g,new T.CircleGeometry(.42,18),mat('glass'),0,H+1.75,d/2-.08);ring.position.z=pane.position.z=d/2-.07
  for(const k of [-1,1]){const l=sub(f,k*.72,0,d/2+.1,-k*1.9+(k>0?PI:0));box(l,'dark',.34*(k>0?1:1),1.28,0,.66,2.3,.06)}
  for(let i=0;i<4;i++)for(const k of [-1,1]){const Z=1.6-i*1.1;box(f,'wood',k*1.35,.5,Z,1.5,.07,.38);box(f,'wood',k*1.35,.82,Z+.2,1.5,.5,.05);box(f,'dark',k*1.35,.27,Z,1.3,.4,.3);solid(f,k*1.35,.5,Z,1.5,.9,.4)}
  box(f,'stone',0,.6,-d/2+.9,1.5,1,.7,true);box(f,'linen',0,1.12,-d/2+.9,1.6,.04,.5);lantern(f,-.5,1.14,-d/2+.9);lantern(f,.5,1.14,-d/2+.9)
 }
 function shrine(f,s){
  const {w,d}=s
  for(let i=0;i<3;i++)box(f,'stone',0,.08+i*.16,d/2+.55-i*.3,2.2,.16,.6)
  box(f,'stone',0,.24,0,w,.5,d);solid(f,0,.24,0,w,.5,d,0,'stone')
  for(const a of [-1,1])for(const b of [-1,1]){box(f,'red',a*(w/2-.5),1.7,b*(d/2-.5),.24,2.5,.24,true);box(f,'stone',a*(w/2-.5),.54,b*(d/2-.5),.4,.12,.4)}
  for(const b of [-1,1])box(f,'red',0,2.75,b*(d/2-.5),w-.4,.2,.18);for(const a of [-1,1])box(f,'red',a*(w/2-.5),2.75,0,.18,.2,d-.4)
  roof(f,'tile','hip',-w/2-.5,w/2+.5,-d/2-.5,d/2+.5,2.95,1.1);box(f,'white',0,4.15,0,2.1,.8,1.9);roof(f,'tile','hip',-1.75,1.75,-1.6,1.6,4.55,1.25)
  for(const a of [-1,1])for(const b of [-1,1])rod(f,'red',[a*(w/2+.45),2.9,b*(d/2+.45)],[a*(w/2+.8),3.2,b*(d/2+.8)],.06,6)
  box(f,'stone',0,.95,-.7,1.3,.95,.8,true);blob(f,'brass',0,1.75,-.7,.28,.34,.24);blob(f,'brass',0,2.14,-.7,.15,.18,.15)
  for(const k of [-1,1]){pot(f,'glaze',k*.5,1.42,-.55,.5,1);for(let i=0;i<4;i++)blob(f,i%2?'plum':'mustard',k*.5+.06*cos(i*1.6),1.75+.04*i,-.55+.06*sin(i*1.6),.05);lantern(f,k*1.45,.5,d/2-.45,1)}
  // Gate across the approach.
  const q=sub(f,0,0,6.2)
  for(const k of [-1,1]){rod(q,'red',[k*1.75,0,0],[k*1.55,3.6,0],.16,10);solid(q,k*1.65,1.6,0,.4,3.2,.4)}
  box(q,'red',0,2.95,0,3.8,.2,.18);box(q,'red',0,3.65,0,4.5,.22,.28);box(q,'dark',0,3.83,0,4.9,.15,.42);box(q,'dark',0,3.32,0,.5,.5,.1)
 }
 function kiln(f){
  const dome=mesh(f.g,new T.SphereGeometry(1.75,18,10,0,TAU,0,PI/2),mat('stone'),0,.5,-.2);dome.scale.y=1.15
  drum(f,'stone',0,-.1,-.2,1.85,.65,18);solid(f,0,1.1,-.2,2.9,2.3,2.9,0,'stone');solid(f,0,1.1,-.2,2.3,2.3,2.3,PI/4,'stone')
  box(f,'stone',0,.75,1.5,1.5,1.5,.7,true);box(f,'coal',0,.55,1.86,.75,.75,.03);box(f,'paving',0,-.02,1.3,4.6,.1,4)
  chimney(f,0,2.1,-.8,1.9)
  for(let j=0;j<3;j++)for(let i=0;i<7-j;i++)rod(f,'wood',[1.8+i*.17-.5+j*.08,.1+j*.15,1.9],[1.8+i*.17-.5+j*.08,.1+j*.15,2.7],.075,6);solid(f,1.9,.25,2.3,1.3,.5,.85)
  const q=sub(f,-2,0,1.9,.5);for(let j=0;j<2;j++){box(q,'wood',0,.5+j*.55,0,1.7,.05,.5);for(let i=0;i<5;i++)pot(q,(i+j)%3?'clay':'glaze',-.66+i*.33,.53+j*.55,0,.75,i+j)}for(const e of [-.8,.8])box(q,'dark',e,.6,0,.07,1.2,.45);solid(q,0,.6,0,1.75,1.2,.5)
 }
 function tower(f){
  for(const a of [-1,1])for(const b of [-1,1]){rod(f,'dark',[a*1.5,0,b*1.5],[a*1.05,5,b*1.05],.1,7);solid(f,a*1.4,1.2,b*1.4,.3,2.4,.3)}
  for(const y of [1.6,3.4]){const r=1.5-.45*y/5;for(const k of [-1,1]){rod(f,'dark',[-r,y,k*r],[r,y,k*r],.05);rod(f,'dark',[k*r,y,-r],[k*r,y,r],.05);rod(f,'dark',[-r,y-1.4,k*(r+.1)],[r,y,k*r],.035,5)}}
  box(f,'wood',0,5.06,0,3,.12,3);drum(f,'plank',0,5.12,0,1.3,2.2,20,1.22);for(const y of [5.3,6.1,6.9])drum(f,'iron',0,y,0,1.33-.02*y+.1,.06,20)
  mesh(f.g,new T.ConeGeometry(1.6,1,20,1),mat('tin'),0,7.8,0);rod(f,'iron',[0,5,0],[0,.4,0],.06);for(let i=0;i<13;i++)rod(f,'wood',[-.2,.4*i+.3,1.45-.032*i],[.2,.4*i+.3,1.45-.032*i],.02,5)
  for(const k of [-.22,.22])rod(f,'wood',[k,0,1.5],[k,5.4,1.1],.03,5)
 }
 function granary(f,s){
  const {w,d}=s
  for(const a of [-1,1])for(const b of [-1,1]){drum(f,'stone',a*w*.4,0,b*d*.4,.2,.5,9,.16);box(f,'dark',a*w*.4,.8,b*d*.4,.2,.7,.2)}
  box(f,'dark',0,1.15,0,w,.16,d);for(const [x,z,a,l] of [[0,d/2-.1,0,w],[0,-d/2+.1,PI,w],[w/2-.1,0,PI/2,d],[-w/2+.1,0,-PI/2,d]])wall(f,'bamboo',x,z,a,l,1.2,3,x||z<0?[]:[[0,.9,1.25,2.7,'door']],'dark')
  solid(f,0,.7,0,w*.9,1.4,d*.9);roof(f,'thatch','hip',-w/2-.7,w/2+.7,-d/2-.7,d/2+.7,3,2)
  for(const k of [-.25,.25])rod(f,'wood',[k,0,d/2+.9],[k,1.3,d/2+.02],.035,5);for(let i=1;i<4;i++)rod(f,'wood',[-.25,i*.32,d/2+.9-i*.22],[.25,i*.32,d/2+.9-i*.22],.025,5)
 }
 function field(f,s){
  const {w,d}=s,rows=Math.round(d/1.05)
  for(let j=0;j<rows;j++){
   const z=-d/2+(j+.5)*d/rows,bed=blob(f,'soil',0,-.02,z,w/2,.16,.3)
   for(let x=-w/2+.5,i=0;x<w/2-.3;x+=s.crop==='orchid'?.5:.62,i++){
    const X=x+.08*sin(i*7+j),k=.8+.3*sin(i*3.1+j*5)
    if(s.crop==='cabbage'){blob(f,'leaf',X,.2*k,z,.21*k,.14*k,.21*k);blob(f,'jade',X,.26*k,z,.12*k,.12*k,.12*k)}
    else if(s.crop==='beans'){rod(f,'bamboo',[X,0,z],[X,1.5,z],.014,4);for(let q=0;q<4;q++)blob(f,'leaf',X+.1*cos(q*2.3+i),.3+q*.32*k,z+.1*sin(q*2.3+i),.15,.12,.15)}
    else{rod(f,'leaf',[X,.05,z],[X+.04,.55*k,z],.013,4);blob(f,'leaf',X,.15,z,.15,.06,.1);blob(f,['plum','linen','crimson'][j%3],X+.05,.56*k,z,.085,.07,.085)}
   }
  }
 }
 const BUILD={shop,house,inn,forge,shed,chapel,shrine,kiln,tower,granary,field}

 // ---------- yards
 const PROPS={
  line(f,len=5,k=0){
   for(const e of [-1,1]){box(f,'dark',e*len/2,1.05,0,.1,2.1,.1);solid(f,e*len/2,1,0,.16,2,.16)}
   rod(f,'linen',[-len/2,1.95,0],[len/2,1.95,0],.008,4)
   for(let x=-len/2+.5,i=0;x<len/2-.4;x+=.85,i++){const h=[.9,.6,1.1,.7][i%4],o=mesh(f.g,new T.PlaneGeometry(.68,h,4,4),mat(CLOTHS[(i*2+1)%6]),x,1.94-h/2,0),p=o.geometry.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,.07*sin(p.getX(j)*8+i)*(.5-p.getY(j)/h));o.geometry.computeVertexNormals()}
  },
  wood(f){for(let j=0;j<5;j++)for(let i=0;i<11-j%2;i++)rod(f,(i*3+j)%4?'wood':'dark',[-.95+i*.19+(j%2)*.09,.1+j*.165,-.4],[-.95+i*.19+(j%2)*.09,.1+j*.165,.4+.05*sin(i*4)],.088,6);for(const e of [-1,1])box(f,'dark',e*1.12,.5,0,.08,1,.08);solid(f,0,.45,0,2.3,.9,.9)},
  cart(f){
   box(f,'wood',0,.72,0,2.1,.08,1.1);for(const k of [-1,1]){box(f,'plank',0,.95,k*.53,2.1,.38,.05);const o=mesh(f.g,new T.TorusGeometry(.5,.05,7,20),mat('dark'),-.15,.52,k*.68);for(let i=0;i<4;i++){const a=i*PI/4;rod(f,'dark',[-.15-.48*cos(a),.52-.48*sin(a),k*.68],[-.15+.48*cos(a),.52+.48*sin(a),k*.68],.025,5)}rod(f,'wood',[1,.7,k*.4],[2.5,.4,k*.3],.04)}
   for(let i=0;i<7;i++)blob(f,'mustard',-.75+(i%4)*.45,.98+(i>3?.2:0),(i%2-.5)*.45,.3,.22,.28);solid(f,0,.65,0,2.2,1.3,1.4)},
  crates(f){crate(f,0,0,0,1.1,.1,'crimson');crate(f,.82,0,.1,1.1,-.15,'mustard');crate(f,.35,.4,.02,1,.2,'leaf');solid(f,.4,.35,.05,1.7,.7,.6);blob(f,'linen',-.65,.2,.15,.24,.22,.2)},
  pots(f){for(let i=0;i<7;i++)pot(f,i%3===1?'glaze':'clay',-.9+(i%4)*.5,0,(i>3?.45:0)+.1*sin(i*3),1+.3*sin(i*2.2),i);solid(f,-.1,.3,.2,2,.6,.9)},
  tables(f){table(f,0,0,.3,3)},
  trough(f){box(f,'wood',0,.35,0,1.8,.5,.6);box(f,'glaze',0,.59,0,1.64,.03,.44);solid(f,0,.35,0,1.8,.7,.6)},
  dye(f,k=0){for(const e of [-1,1]){rod(f,'bamboo',[e*1.7,0,-.4],[e*1.7,2.5,0],.04);rod(f,'bamboo',[e*1.7,0,.4],[e*1.7,2.5,0],.04);solid(f,e*1.7,1,0,.2,2,.7)}rod(f,'bamboo',[-1.9,2.45,0],[1.9,2.45,0],.04)
   for(let i=0;i<4;i++){const o=mesh(f.g,new T.PlaneGeometry(.72,2,5,4),mat(CLOTHS[(i+k*2)%6]),-1.2+i*.8,1.44,0),p=o.geometry.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,.09*sin(p.getX(j)*9+i)*(.6-p.getY(j)/2));o.geometry.computeVertexNormals()}
   for(const e of [-.6,.6]){drum(f,'wood',e,0,1,.36,.5,14);drum(f,e<0?'indigo':'crimson',e,.46,1,.32,.03,14);solid(f,e,.25,1,.6,.5,.6)}}
 }
 function fenceLine(f,t,line){
  for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],[c,e]=line[i],l=hypot(c-a,e-b),q=sub(f,(a+c)/2,0,(b+e)/2,-Math.atan2(e-b,c-a))
   for(let x=-l/2;x<=l/2+.01;x+=l/Math.max(1,Math.round(l/1.7)))box(q,'dark',x,.52,0,.11,1.04,.11)
   for(const y of [.36,.78])box(q,'wood',0,y,.05,l,.09,.045)
   for(let x=-l/2+.14;x<l/2;x+=.21)box(q,'wood',x,.5+.03*sin(x*9),.085,.09,.86,.02)
   solid(q,0,.5,0,l,1,.14)
  }
 }
 // ---------- new outsides for the six original buildings
 function crown(g,c,look){
  materials()
  const f={g,X:c.x,Y:c.h,Z:c.z,a:0}
  if(look.form==='two'){
   const H=2.82,H2=5.15,up=[[-2.1,.95,H+.8,H+1.85,'window'],[2.1,.95,H+.8,H+1.85,'window']]
   box(f,'dark',0,H,.57,7.8,.18,7.5)
   wall(f,look.wall,0,2.9,0,7.4,H+.08,H2,[...up,[0,1,H+.12,H+2,'sash']],look.trim);wall(f,look.wall,0,-2.95,PI,7.4,H+.08,H2,up,look.trim)
   for(const k of [-1,1])wall(f,look.wall,k*3.7,0,k*PI/2,5.9,H+.08,H2,[[0,1,H+.8,H+1.85,'window']],look.trim)
   for(const x of [-3.7,-1.2,1.2,3.7])box(f,look.trim,x,H+.6,4.12,.11,1.05,.11)
   box(f,look.trim,0,H+1.08,4.12,7.5,.08,.1);for(let x=-3.6;x<3.7;x+=.25)box(f,look.trim,x,H+.6,4.12,.04,.9,.04)
   for(const k of [-1,1])box(f,look.trim,k*3.7,H+1.08,3.5,.08,.08,1.2)
   roof(f,look.roof,'side',-4.15,4.15,-3.45,3.6,H2,1.75,look.wall,.42);chimney(f,-2.4,H2+.4,-1,1.9);return
  }
  if(look.form==='false'){ // tall stepped shopfront
   roof(f,look.roof,'front',-4.1,4.1,-3.4,4.3,2.82,1.15,look.wall,.4)
   box(f,look.wall,0,3.35,4.36,8.1,1.1,.14);box(f,look.wall,0,4.2,4.36,4.4,.66,.14);box(f,look.trim,0,3.93,4.38,8.3,.13,.28);box(f,look.trim,0,4.56,4.38,4.6,.12,.26)
   signBoard(f,look.sign,0,3.36,4.46,5);hanging(f,look.sign,3.7,2,4.4);return
  }
  roof(f,look.roof,look.form,-4.2,4.2,-3.5,4.62,2.82,look.roof==='thatch'?2.35:1.75,look.wall,.56)
  if(look.form==='hip')chimney(f,2.3,3.1,-1,2.1)
  if(look.sign){signBoard(f,look.sign,0,3.02,4.78,4.2);for(const k of [-1,1])rod(f,'iron',[k*1.7,3.2,4.78],[k*1.7,3.5,4.2],.015,4);hanging(f,look.sign,3.6,2,4.3)}
 }
 // Goods outside the original shops, where nothing is sold but plenty is shown.
 function dressShops(f,t,v){
  const at=(k,x,z,a=0)=>{const b=v.buildings[k];return sub(f,b.x-v.x+x,.02,b.z-v.z+z,a)}
  if(!t){
   const p=at(4,3.1,5.3);for(let i=0;i<3;i++){crate(p,-.75+i*.72,.42,0,1,0,['crimson','mustard','leaf'][i]);crate(p,-.75+i*.72,0,.55,1,0,['leaf','loaf','crimson'][i])}box(p,'wood',0,.38,0,2.3,.07,.55);solid(p,0,.4,.25,2.3,.8,1.1)
   const r=at(5,3,5.2);for(let i=0;i<4;i++){const o=mesh(r.g,new T.TorusGeometry(.3,.1,8,18),mat('iron'),-.8,.12+i*.19,0);o.rotation.x=PI/2}solid(r,-.8,.4,0,.7,.8,.7)
   box(r,'dark',.5,.4,0,1.1,.8,.5);box(r,'wood',.5,.83,0,1.2,.06,.6);box(r,'brass',.3,1.03,0,.42,.34,.25);drum(r,'glass',.22,1.03,.13,.07,.02,10);box(r,'iron',.8,.95,.05,.2,.18,.16);solid(r,.5,.5,0,1.2,1,.6)
   rod(r,'iron',[1.3,0,-.5],[1.3,6.6,-.6],.03);for(let i=0;i<4;i++)rod(r,'iron',[.8+i*.06,5.2+i*.36,-.6],[1.8-i*.06,5.2+i*.36,-.6],.012,4);solid(r,1.3,1,-.5,.15,2,.15)
  }else{
   const p=at(4,2.9,5.3);for(let j=0;j<3;j++){box(p,'wood',0,.2+j*.34,.5-j*.32,2.3,.06,.34);for(let i=0;i<6;i++)pot(p,(i+j)%3===1?'glaze':(i+j)%3?'clay':'loaf',-.95+i*.38,.23+j*.34,.5-j*.32,.72,i+j)}solid(p,0,.5,.2,2.4,1,1)
   const r=at(5,3,5.3);box(r,'wood',0,.8,0,2.3,.07,.8);for(const e of [-1,1])box(r,'dark',e*1,.4,0,.09,.8,.7);solid(r,0,.45,0,2.3,.9,.8)
   for(let i=0;i<11;i++){const x=-.98+(i%6)*.39+(i>5?.19:0);rod(r,CLOTHS[i%6],[x,.93+(i>5?.17:0),-.36],[x,.93+(i>5?.17:0),.36],.1,9)}
   for(let i=0;i<4;i++)slab(r,CLOTHS[(i*2+1)%6],[-1+i*.52,2.3,-.95],[-.54+i*.52,2.3,-.95],[-.54+i*.52,1.1,-.9],[-1+i*.52,1.1,-.9],.015)
  }
 }

 function build(){
  materials()
  for(const [t,v] of villages.entries()){
   const y=v.h-.18,p=v.plan,zones=[]
   const zone=(u,w)=>{
    const k=(u>0?1:0)+(w>0?2:0)
    if(!zones[k]){const g=group(scene,v.x+(u>0?14:-14),y,v.z+(w>0?14:-14));g.userData.reach=18;g.name=v.name+' '+k;zones[k]=g}
    return zones[k]
   }
   const frameAt=(u,w,a=0)=>{const z=zone(u,w),g=group(z,v.x+u-z.position.x,0,v.z+w-z.position.z);g.rotation.y=a;return {g,X:v.x+u,Y:y,Z:v.z+w,a}}
   for(const s of p.sites)BUILD[s.type](frameAt(s.u,s.v,s.a),s)
   for(const [kind,u,w,a,...rest] of p.props)PROPS[kind](frameAt(u,w,a),...rest)
   for(const line of p.fences){const z=zone(line[1][0],line[1][1]);fenceLine({g:group(z,v.x-z.position.x,0,v.z-z.position.z),X:v.x,Y:y,Z:v.z,a:0},t,line)}
   {const z=zone(1,-1);dressShops({g:group(z,v.x-z.position.x,0,v.z-z.position.z),X:v.x,Y:y,Z:v.z,a:0},t,v)}
   // A ring bench under the shade tree.
   const [u,w]=p.trees[0],r=frameAt(u,w)
   for(let i=0;i<8;i++){if(i===2)continue;const a=i*TAU/8,q=sub(r,1.45*sin(a),0,1.45*cos(a),a);box(q,'wood',0,.45,0,1.12,.07,.42);for(const e of [-.42,.42])box(q,'dark',e,.21,0,.08,.42,.34);solid(q,0,.3,0,1.1,.5,.42)}
   for(const g of zones)if(g)consolidate(g)
  }
 }

 // ---------- smoke, lit windows
 const puffs=[]
 function step(dt,lit){
  if(!M)return
  M.glass.emissiveIntensity=lit*1.5
  M.coal.emissiveIntensity=1.15+.25*sin(elapsed*5.3)+.15*sin(elapsed*13.1)
  if(!puffs.length&&chimneys.length)for(const [i,p] of chimneys.entries())for(let k=0;k<5;k++){
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xb9b7b0,transparent:true,opacity:0,depthWrite:false}))
   s.visible=false;scene.add(s);puffs.push({s,p,k:k/5,i})
  }
  for(const q of puffs){
   q.s.visible=q.p.distanceToSquared(camera.position)<55*55
   if(!q.s.visible)continue
   q.k=(q.k+dt*.13)%1
   const k=q.k
   q.s.position.set(q.p.x+k*k*1.9+.12*sin(k*9+q.i),q.p.y+k*3.4,q.p.z+.5*k*k);q.s.scale.setScalar(.45+k*1.9)
   q.s.material.opacity=.34*smooth(k/.15)*(1-k)
  }
 }
 // The bandit camps are put together with the same pieces.
 const kit={frame,world,sub,solid,box,rod,drum,blob,slab,roof,wall,lantern,barrelAt,shelves,crate,pot,table,chimney,props:PROPS}
 return {build,step,crown,looks,mat,flowerBox,kit,get chimneys(){return chimneys.length}}
})()
