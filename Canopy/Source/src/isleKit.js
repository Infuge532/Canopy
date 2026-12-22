// Building kit for the island's named places. Pieces are laid out in a local
// frame (front towards +z, like townKit.js) and merged per place. Anything that
// can be stood on registers a floor with isleView.js; anything solid registers a
// wall with camp.js, so shots, sight, climbing and movement all agree.
const IsleKit=(()=>{
 const K=TownKit.kit,{sub,solid,rod,drum,slab,roof,wall}=K
 let M=null
 function materials(){
  if(M)return M
  const lit=(name,tint,gain,rough,extra={})=>{const m=surface(name,tint,rough);m.color.multiplyScalar(gain);Object.assign(m,extra);return m}
  // Painted sheet: ribs, a little grime from the top edge, a few rust runs.
  const ribs=canvasTex(512,512,(p,W,H)=>{
   for(let x=0;x<W;x++){const k=.5+.5*sin(x/W*TAU*8),v=Math.round(168+80*Math.pow(k,.7));p.fillStyle=`rgb(${v},${v},${v})`;p.fillRect(x,0,1,H)}
   for(let i=0;i<9000;i++){const v=rnd()<.5?0:255;p.fillStyle=`rgba(${v},${v},${v},.05)`;p.fillRect(rnd()*W,rnd()*H,1+rnd()*2,1+rnd()*3)}
   for(let i=0;i<34;i++){const x=rnd()*W,y=rnd()*H*.8,h=rand(30,190),g=p.createLinearGradient(0,y,0,y+h);g.addColorStop(0,rnd()<.45?'#7d452399':'#3b383455');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x,y,rand(2,9),h)}
   for(let i=0;i<20;i++){const x=rnd()*W,y=rnd()*H,r=rand(3,13);p.fillStyle='#74432599';p.beginPath();p.ellipse(x,y,r,r*rand(.4,1),rnd()*3,0,TAU);p.fill()}
  });ribs.wrapS=ribs.wrapT=T.RepeatWrapping;ribs.anisotropy=8
  const tin=c=>std(c,{map:ribs,bumpMap:ribs,bumpScale:.6,roughness:.62,metalness:.12})
  // Painted render: soft patches, hairline cracks, a grey tide mark in places.
  const coat=canvasTex(1024,1024,(p,W,H)=>{
   p.fillStyle='#efeae0';p.fillRect(0,0,W,H)
   for(let i=0;i<130;i++){const x=rnd()*W,y=rnd()*H,r=40+rnd()*170;for(const [a,b] of [[0,0],[W,0],[-W,0],[0,H],[0,-H]]){const g=p.createRadialGradient(x+a,y+b,0,x+a,y+b,r);g.addColorStop(0,i%3?'#c9c0ac1c':'#ffffff2a');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x+a-r,y+b-r,2*r,2*r)}}
   for(let i=0;i<26000;i++){const v=rnd()<.5?90:255;p.fillStyle=`rgba(${v},${v},${v},.07)`;p.fillRect(rnd()*W,rnd()*H,1+rnd()*2,1+rnd()*2)}
   for(let i=0;i<16;i++){const x=rnd()*W,y=rnd()*H,h=rand(60,260),g=p.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#6d675a3a');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x,y,rand(4,22),h)}
   p.lineWidth=1.2;for(let i=0;i<13;i++){let x=rnd()*W,y=rnd()*H;p.strokeStyle='#6b655880';p.beginPath();p.moveTo(x,y);for(let k=0;k<12;k++){x+=rand(-16,16);y+=rand(-4,24);p.lineTo(x,y)}p.stroke()}
   for(let i=0;i<5;i++){const x=rnd()*W,y=rnd()*H;p.fillStyle='#a99f8c';p.beginPath();for(let k=0;k<11;k++){const a=k*TAU/11,r=rand(9,30);p.lineTo(x+r*cos(a),y+r*sin(a)*.8)}p.fill()}
  });coat.wrapS=coat.wrapT=T.RepeatWrapping;coat.anisotropy=8
  const paint=c=>std(c,{map:coat,roughness:.93})
  const grid=canvasTex(256,256,(p,W,H)=>{p.clearRect(0,0,W,H);p.strokeStyle='#8d9296';p.lineWidth=3.2;for(let i=-8;i<=8;i++){p.beginPath();p.moveTo(i*32,0);p.lineTo(i*32+256,256);p.moveTo(i*32+256,0);p.lineTo(i*32,256);p.stroke()}});grid.wrapS=grid.wrapT=T.RepeatWrapping
  const slabs=canvasTex(1024,1024,(p,W,H)=>{
   p.fillStyle='#a5a298';p.fillRect(0,0,W,H)
   for(let i=0;i<30000;i++){const v=110+rnd()*90;p.fillStyle=`rgba(${v},${v},${v*.95},.35)`;p.fillRect(rnd()*W,rnd()*H,1+rnd()*3,1+rnd()*3)}
   for(let i=0;i<60;i++){const x=rnd()*W,y=rnd()*H,r=20+rnd()*110,g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rnd()<.6?'#3a372f44':'#d8d4c633');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)}
   p.strokeStyle='#4d4a42';p.lineWidth=5;for(const k of [0,.5])for(const o of [0,1]){p.beginPath();o?(p.moveTo(k*W+2,0),p.lineTo(k*W+2,H)):(p.moveTo(0,k*H+2),p.lineTo(W,k*H+2));p.stroke()}
   p.strokeStyle='#59685099';p.lineWidth=9;for(let i=0;i<14;i++){const x=choose([0,.5])*W,y=rnd()*H;p.beginPath();p.moveTo(x,y);p.lineTo(x+rand(-4,4),y+rand(20,90));p.stroke()}
   p.lineWidth=1.6;for(let i=0;i<9;i++){let x=rnd()*W,y=rnd()*H;p.strokeStyle='#2f2d28aa';p.beginPath();p.moveTo(x,y);for(let k=0;k<14;k++){x+=rand(-24,24);y+=rand(-10,30);p.lineTo(x,y)}p.stroke()}
  });slabs.wrapS=slabs.wrapT=T.RepeatWrapping;slabs.anisotropy=10
  const crop=canvasTex(256,256,(p,W,H)=>{p.clearRect(0,0,W,H);for(let i=0;i<90;i++){const x=rnd()*W,h=rand(90,245),v=rnd()*50;p.strokeStyle=`rgb(${120+v},${135+v*.7},${48+v*.4})`;p.lineWidth=rand(2,5);p.beginPath();p.moveTo(x,H);p.quadraticCurveTo(x+rand(-8,8),H-h*.6,x+rand(-26,26),H-h);p.stroke();if(i%3===0){p.fillStyle='#d9c26a';p.beginPath();p.ellipse(x,H-h+8,5,16,0,0,TAU);p.fill()}}})
  crop.wrapS=T.RepeatWrapping
  M={
   concrete:lit('concrete_wall_007',0xc9c4b6,1.75),raw:lit('concrete_wall_007',0x9d998e,1.35),
   plaster:paint(0xeadfc6),sun:paint(0xe2ab58),rose:paint(0xd9826a),sky:paint(0x8fbccb),mint:paint(0xa3c79a),
   tinGrey:tin(0xaab1b3),tinRed:tin(0xb5382a),tinBlue:tin(0x2c659c),tinGreen:tin(0x3f7a50),tinOrange:tin(0xd0702a),tinWhite:tin(0xe9e8e0),tinSand:tin(0xc9b182),
   steel:std(0x565b60,{roughness:.55,metalness:.45,map:maps.concrete_wall_007_diff_1k}),dark:std(0x23262a,{roughness:.7,metalness:.2}),white:paint(0xf1f0e8),red:std(0xb2382b,{roughness:.6}),yellow:std(0xd9a62c,{roughness:.62}),blue:std(0x2f5f8d,{roughness:.6}),rust:std(0x7c4628,{roughness:.9,map:maps.concrete_wall_007_diff_1k}),olive:std(0x5a6143,{roughness:.8}),rubber:std(0x17181a,{roughness:.95}),
   slabs:std(0xe6e2d6,{map:slabs,roughness:.92}),tar:std(0x9b9b9b,{map:slabs,roughness:.95}),
   mesh:new T.MeshStandardMaterial({map:grid,alphaTest:.32,side:T.DoubleSide,roughness:.6,metalness:.4}),
   crop:new T.MeshStandardMaterial({map:crop,alphaTest:.35,side:T.DoubleSide,roughness:.9}),
   hedge:std(0x4a7038,{roughness:.95,map:maps.leafy_grass}),pane:new T.MeshStandardMaterial({color:0x7fa4a8,roughness:.1,metalness:.2,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}),
   wood:splitWood,plank:lumber,sack:burlap,canvas:canvasCloth}
  M.sail=std(0xf0ead9,{roughness:.95,side:T.DoubleSide});M.lamp=std(0xfff1c8,{emissive:0xffd890,emissiveIntensity:.5})
  K.add(M) // roofs and walls from townKit.js can use these too
  return M
 }
 const mat=k=>typeof k!=='string'?k:materials()[k]||TownKit.mat(k)
 // Boxes and rods accept either kit's material names.
 const box=(f,m,x,y,z,w,h,d,hard=false,a=0)=>K.box(f,mat(m),x,y,z,w,h,d,hard,a)
 const stick=(f,m,a,b,r,n=6)=>{const o=rod(f,'dark',a,b,r,n);o.material=mat(m);return o}
 const can=(f,m,x,y,z,r,h,n=14,top=r)=>{const o=drum(f,'dark',x,y,z,r,h,n,top);o.material=mat(m);return o}
 const deck=(f,x,z,w,d,y,y2=y,base=false,a=0)=>{const p=K.world(f,x,0,z);return IsleView.deck(p.x,p.z,w/2,d/2,f.a+a,f.Y+y,f.Y+y2,base)}
 // A level slab that can be walked on, and that stops shots.
 function plate(f,m,x,y,z,w,d,t=.22,base=false){box(f,m,x,y-t/2,z,w,t,d);solid(f,x,y-t/2-.02,z,w,t-.04,d,0,'stone');deck(f,x,z,w,d,y,y,base)}
 // A sheet of ground surface: paving, runway, floor markings.
 function sheet(f,m,x,y,z,w,d,scale=8,a=0){const g=new T.PlaneGeometry(w,d).rotateX(-PI/2),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*w/scale,u.getY(i)*d/scale);const o=mesh(f.g,g,mat(m),x,y,z);o.rotation.y=a;return o}
 function flight(f,m,x,z,w,run,y0,y1,dir=1,rail=true){ // stairs climbing towards -z (dir 1) or +z
  const n=max(3,Math.round((y1-y0)/.19)),h=(y1-y0)/n,l=run/n
  for(let i=0;i<n;i++)box(f,m,x,y0+h*(i+.5),z+dir*(run/2-l*(i+.5)),w,h+.05,l+.03)
  deck(f,x,z,w,run,dir>0?y1:y0,dir>0?y0:y1)
  if(rail)for(const s of [-1,1]){stick(f,'steel',[x+s*w/2,y0+.95,z+dir*run/2],[x+s*w/2,y1+.95,z-dir*run/2],.03);for(let i=0;i<=3;i++){const t=i/3;stick(f,'steel',[x+s*w/2,mix(y0,y1,t),z+dir*(run/2-run*t)],[x+s*w/2,mix(y0,y1,t)+.95,z+dir*(run/2-run*t)],.022,4)}}
 }
 function railing(f,a,b,y,m='steel',hard=true){
  const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,Math.round(l/1.8)),ang=-Math.atan2(b[1]-a[1],b[0]-a[0])
  for(const h of [.55,1.05])stick(f,m,[a[0],y+h,a[1]],[b[0],y+h,b[1]],.026,5)
  for(let i=0;i<=n;i++){const t=i/n,x=mix(a[0],b[0],t),z=mix(a[1],b[1],t);stick(f,m,[x,y,z],[x,y+1.05,z],.026,5)}
  if(hard)solid(f,(a[0]+b[0])/2,y+.55,(a[1]+b[1])/2,l,1.1,.1,ang,'metal')
 }

 // ---------- a building of any height that can be walked through to the roof
 // o: w,d,n floors,h storey,wall,trim,roof flat|tile|tin|thatch,front/back/side
 // window counts, doors, balcony, shop, ruin (top storey broken away).
 function block(f,o){
  const w=o.w,d=o.d,n=o.n||2,h=o.h||3.1,skin=o.wall||'plaster',trim=o.trim||'dark',t=.24,flat=!o.roof||o.roof==='flat',saved=seed;seed=Math.imul(((f.X*13|0)^(f.Z*7|0))+91,2654435)>>>0
  const base=o.base??.18,SW=1.25,run=min(4.4,d-2.6),sx=-w/2+t+SW/2+.1,W=mat(skin)
  box(f,'concrete',0,base-.4,0,w+.3,.8,d+.3);deck(f,0,0,w,d,base,base,true)
  deck(f,0,d/2+.55,2.4,1.1,base/2,base/2,true);box(f,'concrete',o.door||0,base/2-.1,d/2+.5,2.2,.2+base/2,.9)
  const pane=(c,k)=>k%5===4?[c,1.05,0,0,'board']:[c,1.15,0,0,rnd()<.42?'sash':null]
  for(let k=0;k<n;k++){
   const y=base+k*h,top=y+h,broken=o.ruin&&k===n-1
   const sides=[[0,d/2,0,w,o.front??Math.floor(w/3)],[0,-d/2,PI,w,o.back??Math.floor(w/3.4)],[w/2,0,PI/2,d,o.side??Math.floor(d/3.6)],[-w/2,0,-PI/2,d,o.side??Math.floor(d/4.4)]]
   for(const [i,[x,z,a,L,c]] of sides.entries()){
    const holes=[],put=(p,W2,s,H,kind)=>holes.push([p,W2,s,H,kind])
    const door=k===0&&(i===0||i===1&&o.backdoor!==false),dc=i===0?(o.door||0):-(o.backAt??w*.18),shop=k===0&&i===0&&o.shop
    if(door)put(dc,1.35,y,y+2.3,null)
    for(let q=0;q<c;q++){
     const p=(q+.5)/c*L-L/2;if(door&&abs(p-dc)<1.5)continue
     if(shop){if(abs(p-dc)>1.9)put(p,min(2.1,L/c-.5),y+.75,y+2.35,null)}
     else{const v=pane(p,Math.floor(rnd()*7)+q);if(broken&&rnd()<.4)put(p,1.7,y+.35,top,null);else if(v[4]==='board')put(p,1.05,y+.95,y+2.2,'window');else put(p,1.2,y+.92,y+2.28,v[4])}
    }
    if(o.balcony&&k>0&&i===0&&k<n)holes.length=0,[-1,0,1].forEach(q=>put(q*L/3.2,1.3,y+.02,y+2.35,null))
    const high=broken?y+rand(1.1,h-.3):top
    if(broken){const m=wall(f,W,x,z,a,L*.55,y,high,[],trim,t);m.g.position.x+=0;solid(f,x,y+.4,z,L,.8,t,a,'stone');const e=sub(f,x,0,z,a);for(let q=0;q<6;q++){const X=(q+.5)/6*L-L/2,H=rand(.5,1.7);box(e,W,X,y+H/2,0,L/6+.02,H,t)}}
    else{
     const e=wall(f,W,x,z,a,L,y,top,holes.filter(q=>!q[4]).concat(holes.filter(q=>q[4])),trim,t)
     for(const [c2,W2,s,H2,kind] of holes)if(!kind){for(const s2 of [-1,1])box(e,trim,c2+s2*(W2/2+.03),(s+H2)/2,.05,.1,H2-s+.1,.24);box(e,trim,c2,H2+.05,.05,W2+.3,.12,.28);if(s>y+.3)box(e,'concrete',c2,s-.04,.1,W2+.25,.08,.4)}
    }
   }
   if(k)box(f,trim,0,y-.02,d/2+.07,w+.24,.16,.12)
   // The floor above, with a well for the stairs in the back left corner.
   const last=k===n-1,wz=-d/2+t+run/2+(k%2?.95:.05)
   if(!last||flat){
    const a=sx+SW/2+.06,back=wz-run/2,front=wz+run/2-.2
    if(!(broken)){
     plate(f,'concrete',(a+w/2)/2,top,0,w/2-a,d,.2)
     if(back>-d/2+.15)plate(f,'concrete',(a-w/2)/2,top,(back-d/2)/2,a+w/2,back+d/2,.2)
     plate(f,'concrete',(a-w/2)/2,top,(front+d/2)/2,a+w/2,d/2-front,.2)
    }
    if(!broken){
     flight(f,'raw',sx,wz,SW,run,y,top,1,false)
     railing(f,[a,back+.2],[a,front],top,'steel');if(!last||flat)railing(f,[-w/2+t,front],[a,front],top,'steel')
    }
   }
   if(!broken)furnish(f,o.use||'home',w,d,y,a0(sx,SW),k)
   if(o.balcony&&k>0&&!broken){
    plate(f,'concrete',0,y,d/2+.75,w*.92,1.5,.16);railing(f,[-w*.46,d/2+1.45],[w*.46,d/2+1.45],y,o.rail||'white');for(const s of [-1,1])railing(f,[s*w*.46,d/2+.1],[s*w*.46,d/2+1.45],y,o.rail||'white')
   }
  }
  const Y=base+n*h
  if(o.ruin){for(let i=0;i<9;i++)box(f,W,rand(-w/2,w/2),base+(n-1)*h+.15,rand(-d/2,d/2),rand(.3,1.1),rand(.15,.4),rand(.3,.9),false,rnd()*3);for(let i=0;i<14;i++)box(f,i%3?W:'concrete',rand(-w/2-1.4,w/2+1.4),.1,d/2+rand(.6,2.2),rand(.2,.7),rand(.1,.4),rand(.2,.6),false,rnd()*3)}
  else if(flat){
   for(const [x,z,L,D] of [[0,d/2,w+.24,.22],[0,-d/2,w+.24,.22],[w/2,0,.22,d],[-w/2,0,.22,d]]){box(f,W,x,Y+.42,z,L,.86,D);solid(f,x,Y+.42,z,L,.86,D,0,'stone');box(f,trim,x,Y+.88,z,L+.12,.09,D+.12)}
   box(f,'tinGrey',w*.24,Y+.55,-d*.18,1.5,1.1,1.1,true);can(f,'steel',w*.3,Y,d*.22,.75,1.5,14);solid(f,w*.3,Y+.75,d*.22,1.4,1.5,1.4)
   if(rnd()<.6){stick(f,'steel',[w*.1,Y,-d*.3],[w*.1,Y+3.2,-d*.3],.03);for(let i=0;i<4;i++)stick(f,'steel',[w*.1-.5+.08*i,Y+2.2+i*.28,-d*.3],[w*.1+.5-.08*i,Y+2.2+i*.28,-d*.3],.012,4)}
  }else{const e=.55;roof(f,o.roof,o.form||'side',-w/2-e,w/2+e,-d/2-e,d/2+e,Y,o.rise||w*.22,W,e);solid(f,0,Y+.5,0,w*.6,1,d*.6)}
  if(o.sign){box(f,'dark',0,base+2.85,d/2+.2,min(w*.72,5),.62,.09);plaque(f,o.sign,0,base+2.85,d/2+.255,min(w*.7,4.9),.56,0,o.signBack)}
  if(o.awning)for(let i=0;i<6;i++){const x=(i-2.5)*w*.15;slab(f,mat(i%2?'sail':o.awning),[x-w*.075,base+2.62,d/2+.1],[x+w*.075,base+2.62,d/2+.1],[x+w*.075,base+2.2,d/2+1.5],[x-w*.075,base+2.2,d/2+1.5],.03)}
  const p=K.world(f,0,0,0);IsleView.claim(p.x,p.z,w/2+.6,d/2+.9,f.a);seed=saved;return {Y,base}
 }
 const a0=(sx,SW)=>sx+SW/2+.4
 // Plain furniture, laid against the walls so rooms stay clear to fight in.
 function furnish(f,use,w,d,y,left,k){
  const X=w/2-.75,Z=-d/2+.75,r=rnd
  if(use==='office'){for(let i=0;i<Math.floor(w/3.6);i++){const x=X-.6-i*2.5;if(x<left+1)break;box(f,'wood',x,y+.72,Z+.4,1.5,.06,.75);for(const s of [-1,1])box(f,'dark',x+s*.68,y+.36,Z+.4,.06,.72,.66);solid(f,x,y+.4,Z+.4,1.5,.8,.75);box(f,'dark',x+.1,y+.98,Z+.25,.5,.36,.05);box(f,'white',x-.42,y+.77,Z+.5,.3,.03,.22)}for(let i=0;i<2;i++){box(f,'steel',X+.4,y+.7,d/2-1.2-i*.62,.5,1.4,.55,true)}}
  else if(use==='store'){for(let i=0;i<2;i++){const z=Z+.1+i*2.3;if(z>d/2-2.2)break;for(let s=0;s<4;s++)box(f,'plank',(left+w/2)/2,y+.35+s*.5,z,w/2-left-1.8,.05,.5);solid(f,(left+w/2)/2,y+.95,z,w/2-left-1.8,1.9,.5);for(let j=0;j<16;j++)box(f,choose(['red','blue','white','yellow','olive','sack']),mix(left+1.2,w/2-1.2,r()),y+.5+Math.floor(r()*4)*.5,z+rand(-.1,.1),rand(.14,.4),rand(.16,.3),.3)}}
  else{
   if(k%2){box(f,'wood',X-.2,y+.3,Z+.4,2,.25,1.5);box(f,'white',X-.2,y+.5,Z+.4,1.95,.18,1.45);box(f,choose(['blue','red','olive']),X-.5,y+.6,Z+.4,1.3,.06,1.5);solid(f,X-.2,y+.35,Z+.4,2,.6,1.5)}
   else{box(f,'wood',X-.8,y+.76,Z+.9,1.7,.06,.95);solid(f,X-.8,y+.4,Z+.9,1.7,.8,.95);for(const s of [-1,1])for(const q of [-1,1])box(f,'dark',X-.8+s*.75,y+.38,Z+.9+q*.4,.07,.76,.07);box(f,'plank',X+.1,y+1,d/2-1,.55,2,1.3,true)}
   box(f,'sack',X-.4,y+.02,d/2-2.2,1.7,.02,1.2)
  }
 }
 // ---------- painted boards
 const signs=new Map()
 function plaque(f,text,x,y,z,w,h,a=0,back='#1d3340',ink='#f3e6c4'){
  const key=text+back+(w/h).toFixed(1);let m=signs.get(key)
  if(!m){m=std(0xffffff,{roughness:.8,map:canvasTex(1024,Math.round(1024*h/w),(p,W,H)=>{
   p.fillStyle=back;p.fillRect(0,0,W,H);p.strokeStyle=ink;p.lineWidth=H*.035;p.strokeRect(H*.06,H*.06,W-H*.12,H-H*.12)
   const rows=text.split('\n');p.fillStyle=ink;p.textAlign='center';p.textBaseline='middle'
   rows.forEach((s,i)=>{const big=i===0,H1=H*(rows.length===1?.56:big?.46:.22);p.font=(big?'bold ':'')+Math.round(H1)+'px Barlow Condensed,Arial Narrow,Arial';p.fillText(s,W/2,rows.length===1?H*.52:big?H*.36:H*(.7+.2*(i-1)),W*.9)})
   for(let i=0;i<W*1.5;i++){p.fillStyle=rnd()<.5?'#0003':'#fff1';p.fillRect(rnd()*W,rnd()*H,rand(2,12),rand(1,3))}})});signs.set(key,m)}
  const o=mesh(f.g,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=a;return o
 }
 function roadSign(f,text,back='#1f5a3a'){for(const s of [-1.2,1.2])stick(f,'steel',[s,0,0],[s,3.1,0],.05);box(f,'steel',0,2.45,0,3.4,1.25,.05);plaque(f,text,0,2.45,.03,3.3,1.18,0,back,'#ffffff');solid(f,-1.2,1,0,.14,2,.14);solid(f,1.2,1,0,.14,2,.14)}

 // ---------- steel halls: hangars, warehouses, barns, sheds
 function hall(f,o){
  const {w,d,h}=o,skin=o.wall||'tinGrey',top=o.roof||'tinGrey',rise=o.rise??w*.16,open=o.open??5,frame=o.frame||'steel'
  if(o.floor!==false){sheet(f,'slabs',0,.05,0,w,d,8);deck(f,0,0,w,d,.05,.05,true)}
  const gap=(z,a)=>{const s=(w-open)/2;for(const k of [-1,1])box(f,skin,k*(open/2+s/2),h/2,z,s,h,.16,true);box(f,skin,0,h-(h-o.gate)/2,z,open,h-o.gate,.16,true)}
  o.gate=o.gate||min(h-.4,4.2);gap(d/2);if(o.through!==false)gap(-d/2);else box(f,skin,0,h/2,-d/2,w,h,.16,true)
  for(const s of [-1,1]){
   const n=Math.floor(d/6);for(let i=0;i<n;i++){const z=-d/2+(i+.5)*d/n,L=d/n
    if(i===(s>0?1:n-2)&&n>2&&o.sideDoor!==false){box(f,skin,s*w/2,h/2+1.15,z,.16,h-2.3,L,true);for(const q of [-1,1])box(f,skin,s*w/2,1.15,z+q*(L/4+.35),.16,2.3,L/2-.7,true);box(f,'dark',s*(w/2+.03),2.34,z,.2,.12,1.6)}
    else{box(f,skin,s*w/2,(h-1.1)/2,z,.16,h-1.1,L,true);box(f,skin,s*w/2,h-.15,z,.16,.3,L);box(f,'pane',s*w/2,h-.7,z,.05,.8,L-.2);solid(f,s*w/2,h-.6,z,.12,1.1,L)}}
   for(let i=0;i<=n;i++){const z=-d/2+i*d/n;box(f,frame,s*(w/2-.14),h/2,z*.985,.18,h,.22);if(i&&i<n)solid(f,s*(w/2-.14),h/2,z*.985,.2,h,.24)}
  }
  const e=.5
  for(const s of [-1,1])slab(f,mat(top),[0,h+rise,-d/2-e],[0,h+rise,d/2+e],[s*(w/2+e),h-.1,d/2+e],[s*(w/2+e),h-.1,-d/2-e],.09)
  for(const z of [-d/2,d/2])slab(f,mat(skin),[0,h+rise-.1,z],[0,h+rise-.1,z],[w/2,h-.02,z],[-w/2,h-.02,z],.1)
  for(let i=0;i<=Math.floor(d/6);i++){const z=(-d/2+.3+i*(d-.6)/Math.floor(d/6));for(const s of [-1,1])stick(f,frame,[0,h+rise-.25,z],[s*w/2,h-.2,z],.07,5);stick(f,frame,[-w/2,h-.15,z],[w/2,h-.15,z],.06,5);for(const s of [-.5,.5])stick(f,frame,[s*w/2,h-.15,z],[s*w/2,h+rise*.5-.2,z],.045,4)}
  // The roof stops shots and can be stood on if somebody lands there.
  for(const s of [-1,1]){const p=K.world(f,s*w/4,0,0);const D=IsleView.deck(p.x,p.z,d/2,w/4,f.a+(s>0?-PI/2:PI/2),f.Y+h+rise,f.Y+h,false);void D}
  if(o.loft){ // a gantry along one side with stairs up to it
   const y=h*.52;plate(f,'steel',w/2-1.3,y,-1,2.2,d-6,.12);railing(f,[w/2-2.4,-d/2+2],[w/2-2.4,d/2-4.2],y);flight(f,'steel',w/2-1.3,d/2-4+2.2-.05,1.6,4.4,.05,y,1)
   for(let z=-d/2+3;z<d/2-4;z+=4)stick(f,'steel',[w/2-2.3,0,z],[w/2-2.3,y,z],.06)
  }
  if(o.sign)plaque(f,o.sign,0,h+rise*.34,d/2+.14,min(w*.5,8),min(1.5,rise*.62),0,o.signBack||'#26333b')
  const p=K.world(f,0,0,0);IsleView.claim(p.x,p.z,w/2+.5,d/2+.6,f.a)
 }

 // ---------- freight
 const PAINT=['tinRed','tinBlue','tinGreen','tinOrange','tinGrey','tinWhite','tinSand']
 function container(f,x,y,z,a=0,c=0,open=false){
  const g=sub(f,x,y,z,a),m=typeof c==='string'?c:PAINT[c%PAINT.length],L=6.06,W=2.44,H=2.6
  if(open){
   box(g,m,0,.08,0,W,.16,L);deck(g,0,0,W,L,.16,.16,y<.3);for(const s of [-1,1])box(g,m,s*(W/2-.04),H/2,0,.08,H,L,true);box(g,m,0,H-.04,0,W,.08,L);solid(g,0,H-.05,0,W,.1,L);box(g,m,0,H/2,-L/2+.04,W,H,.08,true)
   for(const s of [-1,1])box(g,m,s*(W/2+.38),H/2,L/2+.42,.07,H-.2,1.15,false,s*.75)
  }else{box(g,m,0,H/2,0,W-.06,H-.08,L-.06);solid(g,0,H/2,0,W,H,L);for(const s of [-.32,.32])for(const q of [-.12,.12])stick(g,'white',[s*W/2+q,.2,L/2],[s*W/2+q,H-.2,L/2],.025,4)}
  for(const s of [-1,1])for(const q of [-1,1])box(g,'dark',s*(W/2-.07),H/2,q*(L/2-.07),.16,H+.02,.16);for(const s of [-1,1])for(const t of [.06,H-.06])box(g,'dark',s*(W/2-.05),t,0,.1,.13,L)
  deck(g,0,0,W,L,H)
 }
 function pallet(f,x,y,z,a=0,k=0){
  const g=sub(f,x,y,z,a);for(let i=0;i<5;i++)box(g,'wood',(i-2)*.24,.12,0,.16,.03,1);for(const s of [-1,0,1])box(g,'wood',0,.055,s*.42,1.16,.1,.1)
  if(k%4===0){for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(g,'sack',(i%2-.5)*.56,.26+j*.22,(Math.floor(i/2)-.5)*.48,.52,.2,.44,false,.06*(i-j));solid(g,0,.5,0,1.1,.9,1)}
  else if(k%4===1){box(g,'wood',0,.62,0,1.02,.98,.94,true);for(const s of [-1,1])box(g,'plank',s*.46,.62,.48,.1,.98,.03)}
  else if(k%4===2){for(const s of [-1,1])for(const q of [-1,1])can(g,choose(['blue','red','rust','olive']),s*.28,.13,q*.26,.26,.86,12);solid(g,0,.55,0,1.1,.9,1.05)}
  else{for(let j=0;j<5;j++)box(g,'plank',0,.2+j*.14,0,1.05,.12,.98);solid(g,0,.45,0,1.05,.75,1)}
 }
 function barrels(f,x,z,n=4,m='rust'){for(let i=0;i<n;i++){const a=i*2.4,X=x+.4*sqrt(i)*cos(a),Z=z+.4*sqrt(i)*sin(a);can(f,i%3===1?'blue':m,X,0,Z,.29,.88,14);for(const y of [.02,.3,.58,.86])can(f,'dark',X,y,Z,.302,.025,14)}solid(f,x,.44,z,.8+.2*sqrt(n),.88,.8+.2*sqrt(n))}
 function jersey(f,x,z,a=0,n=1){for(let i=0;i<n;i++){const g=sub(f,x+cos(a)*i*2.05,0,z-sin(a)*i*2.05,a);box(g,'concrete',0,.14,0,2,.28,.62);box(g,'concrete',0,.55,0,2,.62,.3);solid(g,0,.44,0,2,.88,.5,0,'stone')}}
 function sandbags(f,x,z,a=0,L=3,rows=4){const g=sub(f,x,0,z,a);for(let j=0;j<rows;j++)for(let i=0;i<L/.6;i++){const o=mesh(g.g,BAG,mat('sack'),-L/2+.3+i*.6+(j%2)*.28,.12+j*.21,.03*sin(i*3+j));o.rotation.y=.06*sin(i*5+j*3)}solid(g,0,rows*.105,0,L+.2,rows*.21,.46,0,'sand')}
 const BAG=new B.RoundedBoxGeometry(.6,.23,.42,1,.1)
 function hesco(f,x,z,a=0,n=3,h=1.4){const g=sub(f,x,0,z,a);for(let i=0;i<n;i++){box(g,'sack',(i-(n-1)/2)*1.12,h/2,0,1.08,h,1.08);box(g,'mesh',(i-(n-1)/2)*1.12,h/2,0,1.12,h+.04,1.12);box(g,'raw',(i-(n-1)/2)*1.12,h-.02,0,.94,.08,.94)}solid(g,0,h/2,0,n*1.12,h,1.12,0,'sand')}
 function fence(f,pts,h=2.4){for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],L=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,Math.round(L/3)),ang=-Math.atan2(b[1]-a[1],b[0]-a[0]),g=new T.PlaneGeometry(L,h),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,u.getX(k)*L/1.1,u.getY(k)*h/1.1);const o=mesh(f.g,g,mat('mesh'),(a[0]+b[0])/2,h/2,(a[1]+b[1])/2);o.rotation.y=ang;for(let k=0;k<=n;k++){const x=mix(a[0],b[0],k/n),z=mix(a[1],b[1],k/n);stick(f,'steel',[x,0,z],[x,h+.1,z],.04,6);stick(f,'steel',[x,h+.1,z],[x+.22*sin(ang),h+.42,z+.22*cos(ang)],.022,4)}stick(f,'steel',[a[0],h,a[1]],[b[0],h,b[1]],.028,5);for(const k of [.16,.32])stick(f,'dark',[a[0]+.7*k*sin(ang),h+k,a[1]+.7*k*cos(ang)],[b[0]+.7*k*sin(ang),h+k,b[1]+.7*k*cos(ang)],.011,3);solid(f,(a[0]+b[0])/2,h/2,(a[1]+b[1])/2,L,h,.06,ang,'mesh').see=true}}
 function lampPost(f,x,z,a=0,h=6.4){const g=sub(f,x,0,z,a);stick(g,'steel',[0,0,0],[0,h,0],.075,8);stick(g,'steel',[0,h,0],[0,h+.25,1.5],.045,6);box(g,'steel',0,h+.24,1.65,.26,.1,.6);box(g,'lamp',0,h+.18,1.65,.2,.03,.5);box(g,'concrete',0,.12,0,.4,.24,.4);solid(g,0,1.4,0,.2,2.8,.2,0,'metal')}
 function tank(f,x,z,r,h,m='white',text=''){can(f,m,x,0,z,r,h,28);const o=can(f,m,x,h,z,r,r*.22,28,r*.12);void o;for(let i=0;i<5;i++)can(f,'steel',x,h*i/4-.04*(i>0),z,r+.03,.09,28);const n=12;for(let i=0;i<n;i++){const a=i*TAU/n;solid(f,x+cos(a)*(r-.2),h/2,z+sin(a)*(r-.2),.4,h,2*r*Math.tan(PI/n)+.1,-a,'metal')}deck(f,x,z,r*1.4,r*1.4,h+.1);for(let i=0;i<h/.4;i++)stick(f,'steel',[x-.25,.3+i*.4,z+r+.12],[x+.25,.3+i*.4,z+r+.12],.018,4);for(const s of [-.25,.25])stick(f,'steel',[x+s,0,z+r+.12],[x+s,h+.4,z+r+.12],.026,5);if(text)plaque(f,text,x,h*.62,z+r+.045,min(r*1.3,4),1.1,0,'#e7e5dc','#a83226')}
 function mast(f,x,z,h,w=1.4,m='red'){const g=sub(f,x,0,z);const n=Math.round(h/2.4);for(let i=0;i<n;i++){const a=i*h/n,b=(i+1)*h/n,p=w*(1-.7*i/n)/2,q=w*(1-.7*(i+1)/n)/2,c=i%2?'white':m;const C=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let k=0;k<4;k++){const [x1,z1]=C[k],[x2,z2]=C[(k+1)%4];stick(g,c,[x1*p,a,z1*p],[x1*q,b,z1*q],.05,5);stick(g,c,[x1*p,a,z1*p],[x2*q,b,z2*q],.024,4);stick(g,c,[x1*q,b,z1*q],[x2*q,b,z2*q],.024,4)}}solid(g,0,h/2,0,w,h,w,0,'metal');stick(g,m,[0,h,0],[0,h+3,0],.03)}
 function dish(f,x,y,z,r,a=0,tilt=.7,m='white'){const g=sub(f,x,y,z,a),pts=[];for(let i=0;i<=8;i++)pts.push(new T.Vector2(r*i/8,r*.34*(i/8)**2));const geo=new T.LatheGeometry(pts,26);geo.rotateX(tilt);const o=mesh(g.g,geo,mat(m),0,0,0);o.material.side=T.DoubleSide;stick(g,'steel',[0,-r*.9,-.2],[0,0,0],.12);const c=new V(0,r*.62,0).applyAxisAngle(new V(1,0,0),tilt);for(let i=0;i<3;i++){const q=new V(r*.7*cos(i*2.09),r*.17,r*.7*sin(i*2.09)).applyAxisAngle(new V(1,0,0),tilt);stick(g,'steel',q.toArray(),c.toArray(),.028,4)}box(g,'dark',c.x,c.y,c.z,.3,.3,.3)}

 // ---------- vehicles, all of them past driving
 function wheel(f,x,y,z,r=.42,w=.3){const o=mesh(f.g,new T.CylinderGeometry(r,r,w,16).rotateZ(PI/2),mat('rubber'),x,y,z);mesh(f.g,new T.CylinderGeometry(r*.55,r*.55,w+.03,12).rotateZ(PI/2),mat('steel'),x,y,z);return o}
 function truck(f,x,z,a=0,c='olive',load=0){
  const g=sub(f,x,0,z,a);box(g,'dark',0,.78,.2,1.1,.22,6.6);for(const s of [-1,1])for(const q of [-2.3,-1.1,2.35])wheel(g,s*1.02,.5,q,.5,.34)
  box(g,c,0,1.45,2.5,2.3,1.15,1.9);box(g,c,0,2.3,2.25,2.2,.75,1.35);box(g,'glass',0,2.3,2.95,1.95,.56,.05);for(const s of [-1,1]){box(g,'glass',s*1.11,2.3,2.3,.04,.5,.9);box(g,'lamp',s*.8,1.25,3.47,.3,.22,.05)}box(g,'dark',0,1.02,3.5,2.35,.3,.16);solid(g,0,1.4,2.45,2.3,2.8,2.1,0,'metal')
  box(g,'wood',0,1.12,-1.1,2.35,.14,4.7);solid(g,0,.75,-1.1,2.3,1.1,4.7,0,'metal');deck(g,0,-1.1,2.35,4.7,1.2)
  if(load===1){for(const s of [-1,1]){box(g,c,s*1.15,1.6,-1.1,.07,.8,4.7);solid(g,s*1.15,1.6,-1.1,.1,.8,4.7)}for(let i=0;i<4;i++){const q=-3.1+i*1.35;for(const s of [-1,1])stick(g,'steel',[s*1.12,1.2,q],[s*1.12,2.7,q],.03,5);stick(g,'steel',[-1.12,2.7,q],[1.12,2.7,q],.03,5)}box(g,'canvas',0,2.75,-1.1,2.4,.05,4.6);for(const s of [-1,1])box(g,'canvas',s*1.18,2.3,-1.1,.04,.95,4.6);solid(g,0,2.75,-1.1,2.4,.1,4.6)}
  else if(load===2)for(let i=0;i<7;i++){const X=[-.75,-.25,.25,.75,-.5,0,.5][i],Y=i<4?1.45:1.88;stick(g,'plank',[X,Y,-3.6],[X,Y,1.1],.25,9)}
  else if(load===3){const o=mesh(g.g,new T.CylinderGeometry(1.08,1.08,4.6,20).rotateX(PI/2),mat('white'),0,2.2,-1.1);void o;solid(g,0,2.2,-1.1,2,2,4.6,0,'metal');plaque(g,'FLAMMABLE',1.1,2.2,-1.1,2.6,.6,PI/2,'#a83226');plaque(g,'FLAMMABLE',-1.1,2.2,-1.1,2.6,.6,-PI/2,'#a83226')}
 }
 function car(f,x,z,a=0,c='red',burnt=false){
  const g=sub(f,x,0,z,a),m=burnt?'rust':c;box(g,m,0,.62,0,1.76,.52,4.2);box(g,m,0,.86,1.5,1.66,.1,1.1);box(g,burnt?'dark':'glass',0,1.13,-.25,1.5,.48,2.1);box(g,m,0,1.4,-.3,1.44,.07,1.75);for(const s of [-1,1]){for(const q of [-.95,.0,.7])box(g,m,s*.74,1.13,-.3+q,.07,.52,.09);for(const q of [-1.32,1.32])wheel(g,s*.82,burnt?.24:.33,q,.33,.22);box(g,burnt?'dark':'lamp',s*.62,.68,2.11,.34,.16,.04)}box(g,'dark',0,.42,2.1,1.7,.2,.14);box(g,'dark',0,.42,-2.1,1.7,.2,.14);solid(g,0,.5,0,1.76,.95,4.2,0,'metal');solid(g,0,1.15,-.25,1.5,.55,2,0,'metal')
 }
 function boat(f,x,y,z,a=0,L=6,c='blue',cabin=true){
  const g=sub(f,x,y,z,a),W=L*.32,p=[],ids=[],n=10
  for(let i=0;i<=n;i++){const t=i/n,b=W/2*Math.pow(max(0,1-Math.pow(max(0,t*1.25-.25),2.4)),.8)+.03,lift=.35*t*t;p.push(-b,.75+lift,L*(t-.5),-b*.62,.12+lift*.5,L*(t-.5),0,0+lift*.6,L*(t-.5),b*.62,.12+lift*.5,L*(t-.5),b,.75+lift,L*(t-.5))}
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){const q=i*5+k;ids.push(q,q+5,q+1,q+1,q+5,q+6)}
  ids.push(0,1,4,1,3,4,1,2,3)
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));geo.setIndex(ids);geo.computeVertexNormals();const hull=mat(c).clone();hull.side=T.DoubleSide;hull.color.multiplyScalar(1);mesh(g.g,geo,twin(c));void hull
  box(g,'wood',0,.36,-L*.06,W*.82,.06,L*.72);for(const q of [-.25,.05])box(g,'plank',0,.62,L*q,W*.9,.06,.32)
  if(cabin){box(g,'white',0,1.05,L*.02,W*.62,.8,L*.24);box(g,'glass',0,1.2,L*.14,W*.54,.34,.05);box(g,c,0,1.5,L*.02,W*.74,.08,L*.3);stick(g,'steel',[0,1.5,0],[0,3,0],.03)}
  solid(g,0,.4,0,W*.9,.8,L*.92);deck(g,0,-L*.05,W*.8,L*.7,.4)
 }
 const twins=new Map()
 function twin(k){if(!twins.has(k)){const m=mat(k).clone();m.side=T.DoubleSide;twins.set(k,m)}return twins.get(k)}
 function plane(f,x,z,a=0,c='white',o={}){
  const g=sub(f,x,o.y||0,z,a),s=o.s||1,nose=new T.LatheGeometry([[0,0],[.35,.15],[.75,.7],[.95,1.7],[1,3],[1,7],[.82,9],[.5,11.2],[.22,12.6],[0,12.8]].map(q=>new T.Vector2(q[0]*s,q[1]*s)),18)
  nose.rotateX(-PI/2);if(o.pitch)nose.rotateX(o.pitch);const Y=o.belly?.85*s:1.75*s;mesh(g.g,nose,mat(c),0,Y,6*s)
  const wing=(X0,X1,y,z0,c0,c1,sw,t=.16)=>{const pts=[X0,y,z0,X1,y+.18*s,z0-sw,X1,y+.18*s,z0-sw-c1,X0,y,z0-c0];const G=new T.BufferGeometry(),P=[],I=[];for(const h of [t/2*s,-t/2*s])for(let i=0;i<4;i++)P.push(pts[i*3],pts[i*3+1]+h,pts[i*3+2]);I.push(0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3);if(X1<X0)for(let i=0;i<I.length;i+=3){const q=I[i];I[i]=I[i+1];I[i+1]=q}G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(16),2));G.setIndex(I);const N=G.toNonIndexed();N.computeVertexNormals();mesh(g.g,N,mat(c))}
  for(const k of [-1,1]){if(o.lost===k)continue;wing(k*.8*s,k*8*s,Y+.55*s,2*s,2.5*s,1.4*s,.5*s);wing(k*.2*s,k*2.9*s,Y+.35*s,-4.6*s,1.4*s,.8*s,.5*s,.1);const e=mesh(g.g,new T.CylinderGeometry(.42*s,.3*s,2.6*s,14).rotateX(PI/2),mat(o.trim||'blue'),k*2.9*s,Y+.45*s,1.7*s);void e;for(let i=0;i<3;i++){const q=box(g,'dark',k*2.9*s+sin(i*2.09+k)*.62*s,Y+.45*s+cos(i*2.09+k)*.62*s,3.06*s,.12*s,1.2*s,.04);q.rotation.z=-(i*2.09+k)}
   solid(g,k*4.6*s,Y+.6*s,.9*s,6.6*s,.35*s,2.1*s,0,'metal');deck(g,k*4.6*s,.9*s,6.4*s,1.9*s,Y+.72*s)
   if(!o.belly){stick(g,'steel',[k*2.6*s,.4,1.2*s],[k*2.6*s,Y+.4*s,1.2*s],.07*s);wheel(g,k*2.6*s,.42*s,1.2*s,.42*s,.26*s)}}
  const fin=new T.Shape();fin.moveTo(0,0);fin.lineTo(-1.9*s,0);fin.lineTo(-1.7*s,2.5*s);fin.lineTo(-.7*s,2.5*s);const F=new T.ExtrudeGeometry(fin,{depth:.12*s,bevelEnabled:false});F.rotateY(-PI/2);F.translate(.06*s,Y+.55*s,-4.2*s);mesh(g.g,F.index?F.toNonIndexed():F,mat(o.trim||'blue'))
  box(g,'glass',0,Y+.6*s,4.5*s,1.25*s,.5*s,1.1*s);for(const k of [-1,1])for(let i=0;i<6;i++)box(g,'dark',k*.985*s,Y+.25*s,(2.4-i*.9)*s,.06,.32*s,.34*s);box(g,o.trim||'blue',0,Y-.05*s,0,2.02*s,.14*s,6.4*s)
  if(!o.belly){stick(g,'steel',[0,.4,4.6*s],[0,Y-.4*s,4.6*s],.07*s);wheel(g,0,.36*s,4.6*s,.36*s,.24*s)}
  solid(g,0,Y,.4*s,1.8*s,1.9*s,11.6*s,0,'metal');deck(g,0,1*s,1.3*s,6*s,Y+.95*s)
  const p=K.world(g,0,0,0);IsleView.claim(p.x,p.z,3.4*s,6.6*s,g.a)
 }
 function heli(f,x,z,a=0,c='olive',wreck=false){
  const g=sub(f,x,wreck?-.35:0,z,a);const body=new T.SphereGeometry(1.25,18,12);body.scale(1,1.05,1.75);mesh(g.g,body,mat(c),0,1.75,.4);const nose=new T.SphereGeometry(1.08,16,10,0,TAU,0,PI);nose.scale(1,.92,1.35);mesh(g.g,nose,mat('glass'),0,1.8,1.3)
  stick(g,c,[0,2.15,-1.4],[0,2.5,-6.6],.27,10);box(g,c,0,3,-6.6,.12,1.5,.8);box(g,'dark',.16,3.1,-6.7,.03,1.6,.14);stick(g,'dark',[0,2.9,.2],[0,3.45,.2],.12)
  for(let i=0;i<4;i++){const q=box(g,'dark',sin(i*PI/2+.4)*2.7,3.45-(wreck?.25*(i%2)*2:0),.2+cos(i*PI/2+.4)*2.7,.26,.04,5.2,false,i*PI/2+.4);if(wreck&&i===1)q.rotation.x=.4}
  for(const s of [-1,1]){stick(g,'steel',[s*1.05,.12,-1.6],[s*1.05,.12,2.3],.06);for(const q of [-.8,1.3])stick(g,'steel',[s*1.05,.12,q],[s*.6,.9,q],.045)}
  solid(g,0,1.6,.4,2.3,2.4,4,0,'metal');solid(g,0,2.4,-4.4,.5,.6,4.6,0,'metal')
 }
 function hay(f,x,z,a=0){const g=sub(f,x,0,z,a),o=mesh(g.g,new T.CylinderGeometry(.72,.72,1.3,18).rotateZ(PI/2),TownKit.mat('thatch'),0,.7,0);void o;solid(g,0,.7,0,1.3,1.35,1.2)}
 function umbrella(f,x,z,c='red'){stick(f,'white',[x,0,z],[x+.1,2.35,z],.03);const g=new T.ConeGeometry(1.35,.5,8,1,true);mesh(f.g,g,twin(c),x+.1,2.35,z);for(const s of [-1,1]){const l=sub(f,x+s*1.15,0,z+.2,.1*s);box(l,'white',0,.32,0,.62,.07,1.3);const b=box(l,'white',0,.58,-.86,.62,.06,.75);b.rotation.x=.75;for(const q of [-.5,.5])for(const e of [-.26,.26])box(l,'plank',e,.16,q,.05,.32,.05);solid(l,0,.25,-.2,.6,.5,1.9)}}
 function rubble(f,x,z,r,n=14,m='concrete'){for(let i=0;i<n;i++){const a=i*2.4,q=r*sqrt(i/n),s=rand(.25,.95)*(1.3-q/r*.6);const o=box(f,i%4===3?'raw':m,x+q*cos(a),s*.25*(1.8-q/r),z+q*sin(a),s*1.3,s*.6,s,false,a);o.rotation.x=rand(-.35,.35);o.rotation.z=rand(-.35,.35)}solid(f,x,r*.16,z,r*1.1,r*.32,r*1.1,0,'stone')}
 // A guard tower: open stairs up to a covered platform.
 function watch(f,x,z,a=0,h=5.2){
  const g=sub(f,x,0,z,a);for(const s of [-1,1])for(const q of [-1,1]){box(g,'plank',s*1.35,(h+2.6)/2,q*1.35,.2,h+2.6,.2);solid(g,s*1.35,h/2,q*1.35,.22,h,.22)}
  for(const s of [-1,1]){stick(g,'plank',[s*1.35,.3,-1.35],[s*1.35,h-.3,1.35],.06,5);stick(g,'plank',[-1.35,.3,-1.35],[1.35,h-.3,-1.35],.06,5)}
  plate(g,'wood',0,h,0,3,3,.16);flight(g,'wood',2.35,1.0-.0,1.1,h*1.25,0,h,1);plate(g,'wood',2.35,h,1-h*.625-.55,1.1,1.1,.14);plate(g,'wood',1.6,h,1-h*.625-.55,.6,1.1,.14)
  for(const [X,Z,L,A] of [[0,1.5,3,0],[-1.5,0,3,PI/2]]){box(g,'wood',X,h+.5,Z,A?.08:L,1,A?L:.08);solid(g,X,h+.5,Z,L,1,.1,A)}{box(g,'wood',1.5,h+.5,.55,.08,1,1.9);solid(g,1.5,h+.5,.55,.1,1,1.9);box(g,'wood',-.3,h+.5,-1.5,2.4,1,.08);solid(g,-.3,h+.5,-1.5,2.4,1,.1)}
  slab(g,mat('tinGrey'),[-1.9,h+2.9,-1.9],[1.9,h+2.9,-1.9],[1.9,h+2.35,1.9],[-1.9,h+2.35,1.9],.07)
  const p=K.world(g,.4,0,0);IsleView.claim(p.x,p.z,2.6,4,g.a)
 }
 function pole(f,x,z,a=0,h=8){const g=sub(f,x,0,z,a);stick(g,'plank',[0,-.4,0],[0,h,0],.13,7);box(g,'plank',0,h-.5,0,2,.12,.13);box(g,'plank',0,h-1.25,0,1.5,.11,.12);for(const s of [-.9,-.35,.35,.9])can(g,'white',s,h-.44,0,.05,.16,8);solid(g,0,1.5,0,.26,3,.26)}
 // ---------- what a foot lands on here, for Hearing: roads and paving, then
 // whatever was built, read from the piece itself. Each square metre is looked at
 // once and remembered, so a crowd of guards costs nothing.
 const KIND={stone:/^(concrete|raw|plaster|sun|rose|sky|mint|white|ochre|slabs|tar|stone|paving|clay|tile|glaze|sign)$/,metal:/^(tin\w*|steel|iron|rust|yellow|red|blue|olive|dark|brass)$/,grate:/^mesh$/,
  wood:/^(wood|plank|bamboo|cream|teal|green)$/,leaves:/^(thatch|fringe|crop|hedge|leaf)$/,dirt:/^soil$/,cloth:/^(sack|canvas|sail|linen|crimson|mustard|indigo|jade|plum)$/,rubber:/^rubber$/}
 const kinds=new Map(),walked=new Map(),probe=new T.Raycaster(),down=new V(0,-1,0)
 function named(m){
  if(!kinds.size){const town=TownKit.kit.mats(),isle=materials();for(const [from,wooden] of [[isle,false],[town,true]])for(const k in from){if(kinds.has(from[k]))continue
   // The villages' red, blue and dark are painted boards; the island's are painted steel.
   const boards=wooden&&/^(red|blue|dark)$/.test(k),kind=boards?'wood':Object.keys(KIND).find(n=>KIND[n].test(k));if(kind)kinds.set(from[k],kind)}}
  return kinds.get(m)
 }
 function built(x,y,z){
  const key=Math.floor(x)+','+Math.floor(z)+','+Math.round(y*2);let kind=walked.get(key)
  if(kind===undefined){
   const near=structures.filter(m=>{const b=m.userData.extent;return b&&x>b.min.x-.1&&x<b.max.x+.1&&z>b.min.z-.1&&z<b.max.z+.1&&y>b.min.y-.6&&y<b.max.y+.8})
   probe.set(new V(x,y+.5,z),down);probe.far=.95;kind=null
   for(const h of probe.intersectObjects(near,false)){kind=named(Array.isArray(h.object.material)?h.object.material[0]:h.object.material);if(kind)break}
   if(walked.size>6000)walked.clear()
   walked.set(key,kind||null)
  }
  return kind
 }
 function underfoot(x,y,z){
  const floor=IsleView.floor(x,z,y+.2),raised=floor!==undefined&&floor>ground(x,z)-.02
  if(!raised&&y<.025)return 'water'
  if(raised||IsleView.paved(x,z)>.4){const k=built(x,y,z);if(k)return k;if(raised)return 'wood'}
  const r=Isle.road(x,z);if(r&&r.d<0)return r.s.kind==='tar'?'stone':'gravel'
  if(Isle.stone(x,z)>.55)return 'stone'
  return Isle.trees(x,z)>.45||fieldHealth.shrubs.has(Math.floor(x/4)+','+Math.floor(z/4))?'leaves':'dirt'
 }
 return {...K,underfoot,mat,box,stick,can,deck,plate,sheet,flight,railing,block,plaque,roadSign,hall,container,pallet,barrels,jersey,sandbags,hesco,fence,lampPost,tank,mast,dish,wheel,truck,car,boat,plane,heli,hay,umbrella,rubble,watch,pole,twin,PAINT,get M(){return materials()}}
})()
