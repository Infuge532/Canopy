// Pieces shared by the villages, the bandit camps and the lodges, and the
// builder that sets out each village. The Japanese buildings themselves are in
// nihon.js. Pieces are laid out in each building's own frame, with the front towards +z, then merged by material for
// each quarter of the village so a whole street costs few draw calls.
const TownKit=(()=>{
 let M=null
 const chimneys=[],lampSpots=[],ZERO={position:new V()}
 // ---------- materials
 function wrap(t,x=1,y=1){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);return t}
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
   coal:std(0x2a1008,{roughness:1,emissive:0xff4a0c,emissiveIntensity:1.2})}
  nameSkins(M,[['wood',/^(teal|blue|green|red)$/]])
  return M
 }
 const mat=k=>typeof k==='string'?materials()[k]:k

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
  const style=Nihon.open[kind]
  const H=h-s,y=(s+h)/2
  for(const k of [-1,1])box(w,trim,c+k*(W/2+.02),y,.03,.11,H+.16,.22)
  box(w,trim,c,h+.04,.04,W+.32,.13,.24)
  if(style)return style(w,c,W,s,h)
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
 function build(){
  materials();Nihon.materials()
  for(const [t,v] of villages.entries()){
   const y=v.h-.18,p=v.plan,zones=[]
   const zone=(u,w)=>{
    const k=(u>0?1:0)+(w>0?2:0)
    if(!zones[k]){const g=group(scene,v.x+(u>0?14:-14),y,v.z+(w>0?14:-14));g.userData.reach=18;g.name=v.name+' '+k;zones[k]=g}
    return zones[k]
   }
   const frameAt=(u,w,a=0)=>{const z=zone(u,w),g=group(z,v.x+u-z.position.x,0,v.z+w-z.position.z);g.rotation.y=a;return {g,X:v.x+u,Y:y,Z:v.z+w,a}}
   const homes=[];for(const s of p.sites)Smash.house(()=>{const f=frameAt(s.u,s.v,s.a);Nihon.BUILD[s.type](f,s);homes.push([f.g,softPiece])})
   for(const [kind,u,w,a,...rest] of p.props)Smash.house(()=>Nihon.PROPS[kind](frameAt(u,w,a),...rest))
   for(const [i,k] of [[-1,-1],[1,-1],[-1,1],[1,1]].entries()){const z=zone(...k);Nihon.paving({g:group(z,v.x-z.position.x,0,v.z-z.position.z),X:v.x,Y:y,Z:v.z,a:0},p,k)}
   for(const line of p.fences){const z=zone(line[1][0],line[1][1]);Smash.house(()=>Nihon.fenceLine({g:group(z,v.x-z.position.x,0,v.z-z.position.z),X:v.x,Y:y,Z:v.z,a:0},t,line))}
   {const z=zone(1,-1);Smash.house(()=>Nihon.dressShops({g:group(z,v.x-z.position.x,0,v.z-z.position.z),X:v.x,Y:y,Z:v.z,a:0},t,v))}
   for(const [i,[u,w,girth]] of p.trees.entries())Nihon.PROPS[i?['matsu','sakura','momiji'][(i+t)%3]:'sakura'](frameAt(u,w),i?.75+girth*.32:1.75,i+t*20+1)
   // A ring bench under the great cherry tree.
   const [u,w]=p.trees[0],r=frameAt(u,w)
   for(let i=0;i<8;i++){if(i===2)continue;const a=i*TAU/8,q=sub(r,1.45*sin(a),0,1.45*cos(a),a);box(q,Nihon.mat('felt'),0,.49,0,1.1,.014,.44);box(q,Nihon.mat('hinoki'),0,.45,0,1.12,.07,.42);for(const e of [-.42,.42])box(q,Nihon.mat('beam'),e,.21,0,.08,.42,.34);solid(q,0,.3,0,1.1,.5,.42)}
   for(const g of zones)if(g)consolidate(g)
  }
 }

 // ---------- smoke, lit windows
 const puffs=[],smokes=()=>[...chimneys,...Nihon.chimneys]
 function step(dt,lit){
  if(!M)return
  Nihon.step(dt,lit)
  M.glass.emissiveIntensity=lit*1.5
  M.coal.emissiveIntensity=1.15+.25*sin(elapsed*5.3)+.15*sin(elapsed*13.1)
  if(!puffs.length&&smokes().length)for(const [i,p] of smokes().entries())for(let k=0;k<5;k++){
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
 return {build,step,mat,flowerBox,kit,get chimneys(){return smokes().length}}
})()
