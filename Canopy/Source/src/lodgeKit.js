// Builds the scattered lodges: nine forms, each with its own walls, roof and
// colours, furnished by whoever lives (or lived) there, and the rooms dug out
// under some of them. Local frame: front towards +z, the floor at y 0.
const LodgeKit=(()=>{
 const K=TownKit.kit
 let X=null
 function extra(){
  if(X)return X
  const earth=canvasTex(512,512,(p,W,H)=>{
   p.fillStyle='#5a412c';p.fillRect(0,0,W,H)
   for(let i=0;i<1500;i++){p.fillStyle=['#3d2a1a88','#7a5b3e77','#2a1c1166','#8d6f4d55'][i%4];p.beginPath();p.ellipse(i*97.3%W,i*61.7%H,3+i%17,2+i%9,i,0,TAU);p.fill()}
   for(let i=0;i<40;i++){p.strokeStyle='#22160d99';p.lineWidth=1+i%3;p.beginPath();let x=i*131%W,y=i*57%H;p.moveTo(x,y);for(let k=0;k<6;k++)p.lineTo(x+=9+i%7,y+=14*sin(i+k));p.stroke()}})
  earth.wrapS=earth.wrapT=T.RepeatWrapping
  X={earth:std(0xffffff,{map:earth,bumpMap:earth,bumpScale:1.5,roughness:1,side:T.DoubleSide}),
   copper:std(0xb4683a,{roughness:.34,metalness:.75}),candle:std(0xeadfbe,{roughness:.6}),flame:flat(0xffc46a),
   gold:std(0xe2b04a,{roughness:.28,metalness:.8}),ruby:std(0xc21a3a,{roughness:.12,metalness:.1,emissive:0x6a0616,emissiveIntensity:.7}),
   hide:std(0x8a6238,{roughness:1,side:T.DoubleSide,map:fabric}),bone:std(0xd8ccae,{roughness:.85}),moss:std(0x53622f,{roughness:1}),
   paper:std(0xd9c998,{roughness:.95,side:T.DoubleSide}),cross:std(0x9c2f22,{roughness:.6}),stone:TownKit.mat('stone')}
  return X
 }
 const m=k=>typeof k!=='string'?k:extra()[k]||CampKit.materials()[k]||TownKit.mat(k)
 const bx=(f,k,x,y,z,w,h,d,hard=false,a=0)=>K.box(f,m(k),x,y,z,w,h,d,hard,a)
 const put=(f,geo,k,x=0,y=0,z=0)=>mesh(f.g,geo,m(k),x,y,z)
 const pole=(f,k,a,b,r,n=7,r2=r)=>{const p=new V(...a),q=new V(...b),d=q.clone().sub(p),geo=new T.CylinderGeometry(r2,r,d.length(),n);geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(upAxis,d.normalize()));geo.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);return put(f,geo,k)}
 const cyl=(f,k,x,y,z,r,h,n=12,top=r)=>put(f,new T.CylinderGeometry(top,r,h,n),k,x,y+h/2,z)
 const ball=(f,k,x,y,z,a,b=a,c=a)=>{const o=put(f,new T.SphereGeometry(1,10,7),k,x,y,z);o.scale.set(a,b,c);return o}
 const sub=K.sub,solid=K.solid,WP=K.world

 // ---------- colours: wall, roof, trim
 const LOOKS={
  cabin:[['logs','thatch','dark','front'],['logs','tin','dark','side'],['plank','tile','red','front'],['green','tin','cream','side'],['logs','tile','cream','front'],['dark','thatch','wood','side']],
  long:[['bamboo','thatch','dark'],['plank','thatch','dark'],['ochre','tile','dark'],['teal','tin','cream'],['bamboo','tin','wood']],
  barn:[['red','tin','cream'],['plank','tin','dark'],['dark','thatch','wood'],['blue','tin','cream'],['wood','tin','dark']],
  stilt:[['bamboo','thatch','dark'],['teal','thatch','cream'],['plank','tin','blue'],['mustardw','thatch','dark']],
  shack:[['tin','tin','wood'],['plank','tin','blue'],['dark','tin','wood'],['green','tin','dark']],
  round:[['bamboo','thatch','dark'],['ochre','thatch','dark'],['earth','thatch','wood'],['white','thatch','red']],
  aframe:[['plank','thatch','dark'],['dark','tile','cream'],['wood','tin','dark'],['plank','tile','blue']]}
 const alias={mustardw:'ochre'}
 const look=c=>{const l=LOOKS[c.form];return l?l[c.n%l.length].map(k=>alias[k]||k):[]}

 // ---------- walls
 // Solid stretches between the openings of a wall, as [x, y, w, h].
 function stretches(L,H,holes){
  const out=[];let at=-L/2
  for(const [c,w,s,h] of holes.slice().sort((a,b)=>a[0]-b[0])){
   const l=c-w/2;if(l>at+.01)out.push([(at+l)/2,H/2,l-at,H]);if(s>.02)out.push([c,s/2,w,s]);if(h<H-.02)out.push([c,(h+H)/2,w,H-h]);at=c+w/2
  }
  if(at<L/2-.01)out.push([(at+L/2)/2,H/2,L/2-at,H])
  return out
 }
 function wall(f,kind,x,z,a,L,H,holes,trim){
  if(kind!=='logs')return K.wall(f,m(kind),x,z,a,L,0,H,holes,trim)
  const q=sub(f,x,0,z,a),r=.125
  for(const [X,Y,W,h] of stretches(L,H,holes)){
   solid(q,X,Y,0,W,h,.24);bx(q,'soil',X,Y,0,W,h,.1)
   for(let y=Y-h/2+r;y<Y+h/2-.04;y+=r*1.84)pole(q,'bark',[X-W/2-(X-W/2<-L/2+.02?.16:0),y,0],[X+W/2+(X+W/2>L/2-.02?.16:0),y,0],r,7)
  }
  for(const [c,w,s,h] of holes){for(const k of [-1,1])bx(q,trim,c+k*(w/2+.03),(s+h)/2,0,.1,h-s+.1,.34);bx(q,trim,c,h+.05,0,w+.3,.12,.36);if(s>.1)bx(q,trim,c,s-.03,0,w+.3,.09,.38)}
  return q
 }
 // A shutter hanging open beside a window, and a door leaf standing ajar.
 function shutters(f,x,z,a,w,s,h,k){const q=sub(f,x,0,z,a);for(const e of [-1,1]){const l=sub(q,e*(w/2+.06),0,.13,e*(.25+.3*((x*7+e+9)%1)));bx(l,k,e*w*.25,(s+h)/2,0,w*.5,h-s,.04);bx(l,'dark',e*w*.25,s+.2,.03,w*.44,.06,.02);bx(l,'dark',e*w*.25,h-.2,.03,w*.44,.06,.02)}}
 function leaf(f,x,z,k,side=1,open=1.75){const q=sub(f,x-side*.55,0,z-.06,side*open);bx(q,k,side*.53,1.04,0,1.04,2.06,.055);for(const y of [.3,1.75])bx(q,'iron',side*.5,y,.035,.95,.07,.02);ball(q,'brass',side*.94,1.02,.06,.035)}
 // Boards over x0..x1, z0..z1, with a gap left for a hatch.
 function boards(f,k,x0,x1,z0,z1,y,t,hole){
  const p=(a,b,c,d)=>{if(b-a>.01&&d-c>.01)bx(f,k,(a+b)/2,y-t/2,(c+d)/2,b-a,t,d-c)}
  if(!hole)return p(x0,x1,z0,z1)
  p(x0,x1,z0,hole.z0);p(x0,x1,hole.z1,z1);p(x0,hole.x0,hole.z0,hole.z1);p(hole.x1,x1,hole.z0,hole.z1)
 }
 function base(f,c,k,floor){
  const {w,d,porch}=c,hole=c.cellar,u=c.raise
  boards(f,floor,-w/2,w/2,-d/2,d/2,0,.13,hole)
  if(porch)bx(f,'plank',0,-.075,d/2+porch/2,w,.13,porch)
  if(!u){const z1=d/2+porch
   for(const s of [-1,1])bx(f,k,s*(w/2-.08),-.36,porch/2,.5,.66,d+porch+.4);bx(f,k,0,-.36,-d/2+.0,w+.2,.66,.46);bx(f,k,0,-.4,z1-.05,w+.2,.66,.36);return}
  // Raised: legs, braces and a lattice skirt nobody can walk under.
  for(const x of [-w/2+.2,0,w/2-.2])for(const z of [-d/2+.2,0,d/2+porch-.2])pole(f,'bark',[x,-u-.6,z],[x,-.1,z],.12,8)
  const zc=porch/2,Z=d+porch
  for(const s of [-1,1]){
   for(let i=0;i<Math.round(Z/.5);i++)pole(f,'bamboo',[s*(w/2-.1),-u-.2,-d/2+.25+i*.5],[s*(w/2-.1),-.15,-d/2+.45+i*.5-.2*(i%2)],.03,5)
   solid(f,s*(w/2-.1),-u/2-.1,zc,.14,u-.02,Z)
  }
  for(const z of [-d/2+.1,d/2+porch-.1]){for(let i=0;i<Math.round(w/.5);i++){const x=-w/2+.25+i*.5;if(z>0&&abs(x)<.95)continue;pole(f,'bamboo',[x,-u-.2,z],[x+.2*(i%2?1:-1),-.15,z],.03,5)}
   if(z<0)solid(f,0,-u/2-.1,z,w,u-.02,.14);else for(const s of [-1,1])solid(f,s*(w/4+.45),-u/2-.1,z,w/2-.9,u-.02,.14)}
  // Steps up to the porch.
  const n=6,run=1.85;for(let i=0;i<n;i++)bx(f,'wood',0,-(u+.14)*(i+.35)/n-.05,d/2+porch+(i+.5)*run/n,1.6,.07,.34)
  for(const s of [-1,1]){pole(f,'dark',[s*.82,-.12,d/2+porch-.05],[s*.82,-u-.35,d/2+porch+run+.1],.06,6);solid(f,s*.92,-u/2-.2,d/2+porch+run/2-.1,.08,u,run-.3)}
 }
 function rail(f,x0,z0,x1,z1,k='bamboo'){
  const l=hypot(x1-x0,z1-z0),n=max(1,Math.round(l/.9)),P=(t,y)=>[mix(x0,x1,t),y,mix(z0,z1,t)]
  for(let i=0;i<=n;i++)pole(f,k,P(i/n,0),P(i/n,.92),.04,6);for(const y of [.45,.9])pole(f,k,P(0,y),P(1,y),.032,6)
  solid(f,(x0+x1)/2,.46,(z0+z1)/2,l,.92,.1,-Math.atan2(z1-z0,x1-x0))
 }

 // ---------- the nine forms. Each returns where its inner walls are.
 const FORM={
  cabin(f,c){
   const [W,R,t,g]=look(c),{w,d}=c,H=2.55,s=c.n%2?1:-1,dx=c.cellar?1.75:s*1.35
   base(f,c,'stone','wood')
   wall(f,W,0,d/2,0,w,H,[[dx,1.15,0,2.15],[-Math.sign(dx)*1.45,1.1,.95,2]],t);wall(f,W,0,-d/2,PI,w,H,c.cellar?[]:[[s*1.1,.95,1.1,2]],t)
   wall(f,W,w/2,0,PI/2,d,H,[[.5,1,1,2]],t);wall(f,W,-w/2,0,-PI/2,d,H,[[-.5,1,1,2]],t)
   shutters(f,-Math.sign(dx)*1.45,d/2,0,1.1,.95,2,t);leaf(f,dx,d/2,t,1)
   K.roof(f,R,g,-w/2-.5,w/2+.5,-d/2-.45,d/2+(g==='front'?c.porch+.25:.5),H,R==='thatch'?2:1.55,m(W==='logs'?'plank':W),.45)
   if(g==='side')K.slab(f,m(R),[-w/2-.3,H-.02,d/2+.1],[w/2+.3,H-.02,d/2+.1],[w/2+.3,H-.42,d/2+c.porch+.3],[-w/2-.3,H-.42,d/2+c.porch+.3],.07)
   for(const x of [-w/2+.15,w/2-.15]){const top=g==='side'?H-.4:H;pole(f,'bark',[x,0,d/2+c.porch-.15],[x,top,d/2+c.porch-.15],.09,7);solid(f,x,top/2,d/2+c.porch-.15,.18,top,.18)}
   const gap=Math.sign(dx);rail(f,-gap*(w/2-.15),d/2+c.porch-.15,gap*.55,d/2+c.porch-.15,'bark')
   K.chimney(f,s*(w/2+.3),-.4,-d/2+1,4.4)
   return {ix:w/2-.16,iz:d/2-.16,door:dx,H}
  },
  long(f,c){
   const [W,R,t]=look(c),{w,d}=c,H=2.5
   base(f,c,'stone',c.n%2?'wood':'plank')
   wall(f,W,0,d/2,0,w,H,[[-2.4,1.2,0,2.15],[2.4,1.2,0,2.15],[0,1.5,.9,1.95],[-4.1,.9,1,1.9],[4.1,.9,1,1.9]],t);wall(f,W,0,-d/2,PI,w,H,c.cellar?[[-3.4,1.1,1,1.9]]:[[-2.8,1.1,1,1.9],[2.8,1.1,1,1.9]],t)
   for(const s of [-1,1])wall(f,W,s*w/2,0,s*PI/2,d,H,[[0,1.2,1,2]],t)
   leaf(f,-2.4,d/2,t,-1,-1.7);leaf(f,2.4,d/2,t,1)
   K.roof(f,R,R==='thatch'?'hip':'side',-w/2-.6,w/2+.6,-d/2-.6,d/2+.9,H,R==='thatch'?2.3:1.7,m(W),.5)
   for(const x of [-3.3,0,3.3])for(const z of [-.1])bx(f,'dark',x,H-.1,z,.16,.18,d)
   return {ix:w/2-.14,iz:d/2-.14,door:2.4,H}
  },
  barn(f,c){
   const [W,R,t]=look(c),{w,d}=c,H=3.1
   base(f,c,'stone','plank')
   wall(f,W,0,d/2,0,w,H,[[0,3,0,2.6]],t);wall(f,W,0,-d/2,PI,w,H,[[c.cellar?-2.6:0,1,1.4,2.2]],t)
   for(const s of [-1,1])wall(f,W,s*w/2,0,s*PI/2,d,H,[[s*1.6,1,1.3,2.2]],t)
   for(const s of [-1,1]){const q=sub(f,s*1.5,0,d/2+.1,s*1.1);bx(q,W,s*.72,1.28,0,1.44,2.5,.07);for(const y of [.2,1.28,2.35])bx(q,t,s*.72,y,.05,1.4,.12,.03);const l=bx(q,t,s*.72,.74,.05,1.7,.1,.03);l.rotation.z=s*.65;solid(q,s*.72,1.2,0,1.44,2.4,.1)}
   K.roof(f,R,'front',-w/2-.5,w/2+.5,-d/2-.45,d/2+.6,H,2.4,m(W),.5)
   bx(f,t,0,H+1.15,d/2+.2,1.1,1.1,.08);bx(f,'dark',0,H+1.15,d/2+.22,.9,.9,.08)
   // A hay loft across the back.
   const z=-d/2+1.05;if(!c.cellar){bx(f,'wood',0,2.35,z,w-.3,.08,2);for(const x of [-w/2+.4,0,w/2-.4])pole(f,'bark',[x,0,z+.95],[x,2.3,z+.95],.08,7);for(let i=0;i<7;i++)ball(f,'straw',-2.9+i*.95,2.62,z+.1*sin(i*4),.55,.36,.62)}
   return {ix:w/2-.14,iz:d/2-.14,door:0,H}
  },
  block(f,c){
   const {w,d}=c,H=2.5,W=c.n%2?'paving':'cementd'
   extra().cementd??=surface('concrete_wall_007',0x8f9179)
   base(f,c,'paving','paving')
   const slit=[[-1.6,1.3,1.35,1.75]]
   K.wall(f,m(W),0,d/2,0,w,0,H,[[1.5,1.15,0,2.1,'frame'],...slit],'iron',.34);K.wall(f,m(W),0,-d/2,PI,w,0,H,c.cellar?[]:[[0,1.6,1.35,1.75]],'iron',.34)
   for(const s of [-1,1])K.wall(f,m(W),s*w/2,0,s*PI/2,d,0,H,[[0,1.7,1.35,1.75]],'iron',.34)
   bx(f,W,0,H+.14,0,w+.8,.3,d+.8);bx(f,W,0,H+.38,0,w+.2,.2,d+.2)
   leaf(f,1.5,d/2+.1,'steel',1,2.1)
   for(let i=0;i<9;i++)for(const z of [d/2+.1,-d/2-.1]){const o=put(f,bag(i),'bag',-w/2+.3+i*(w-.6)/8,H+.6,z);o.rotation.y=.2*sin(i*3)}
   for(let i=0;i<14;i++){const x=-w/2-.36+(i%2)*(w+.72),z=-d/2+i*d/13;ball(f,'moss',x,H-.02-.2*(i%3),z,.1,.16+.1*(i%3),.2)}
   // Sandbags either side of the door.
   for(const s of [-1,1])for(let r=0;r<3;r++)for(let i=0;i<2;i++){const o=put(f,bag(i+r),'bag',1.5+s*(1.05+.12*(r%2)),.1+r*.21,d/2+.75+i*.5);o.rotation.y=PI/2}
   for(const s of [-1,1])solid(f,1.5+s*1.1,.33,d/2+1,.46,.66,1.1,0,'sand')
   return {ix:w/2-.2,iz:d/2-.2,door:1.5,H}
  },
  ruin(f,c){
   const {w,d}=c,K2=[2.6,1.9,1.1,.6,1.5,2.3],W='stone'
   base(f,c,'stone','paving')
   const run=(x,z,a,L,skip)=>{const q=sub(f,x,0,z,a),n=Math.round(L/.7),p=L/n
    for(let i=0;i<n;i++){const X=-L/2+(i+.5)*p;if(skip&&abs(X-skip)<.75)continue;const h=K2[(i*2+c.n+Math.round(x+z))%6+0>5?0:(i*2+c.n+Math.abs(Math.round(x+z)))%6]*(.85+.25*sin(i*3.3+c.n));bx(q,W,X,h/2,0,p+.02,h,.36,true);if(h>1.4)ball(q,'moss',X,h,0,.26,.07,.2);if(h<1)bx(q,W,X+.2,.14,.55+.2*sin(i*5),.36,.28,.32,false,i)}}
   run(0,d/2,0,w,.9);run(0,-d/2,PI,w);run(w/2,0,PI/2,d);run(-w/2,0,-PI/2,d)
   // What is left of the roof, and creepers over the corners.
   for(const [x,y] of [[-2.2,2.5],[.4,2.35]]){const o=pole(f,'bark',[x,y,-d/2],[x+.5,.5+y*.4,d/2-.6],.11,7)}
   bx(f,'bark',w/2-.6,.12,d/2-1.4,.3,.24,2.2,true,.3)
   for(let i=0;i<26;i++){const s=i%2?1:-1,x=s*(w/2-.02-.3*(i%3)),z=(i%4<2?1:-1)*(d/2-.25*(i%5));ball(f,'leaf',x,.4+1.5*((i*.618)%1),z+(z>0?.2:-.2),.17,.22,.05).rotation.y=i;pole(f,'moss',[x,0,z+(z>0?.2:-.2)],[x+.1*sin(i),1.9*((i*.618)%1)+.2,z+(z>0?.21:-.21)],.014,4)}
   return {ix:w/2-.3,iz:d/2-.3,door:.9,H:0}
  },
  stilt(f,c){
   const [W,R,t]=look(c),{w,d}=c,H=2.4
   base(f,c,'stone','bamboo')
   wall(f,W,0,d/2,0,w,H,[[0,1.15,0,2.1],[-1.8,.9,1,1.9],[1.8,.9,1,1.9]],t);wall(f,W,0,-d/2,PI,w,H,[[0,1.6,1,1.9]],t)
   for(const s of [-1,1])wall(f,W,s*w/2,0,s*PI/2,d,H,[[0,1.3,1,1.9]],t)
   const z=d/2+c.porch-.12
   for(const s of [-1,1]){rail(f,s*(w/2-.12),d/2+.1,s*(w/2-.12),z);rail(f,s*(w/2-.12),z,s*.9,z);pole(f,'bamboo',[s*(w/2-.12),0,z],[s*(w/2-.12),H,z],.07,7)}
   K.roof(f,R,R==='thatch'?'hip':'front',-w/2-.6,w/2+.6,-d/2-.6,d/2+c.porch+.4,H,R==='thatch'?2.4:1.5,m(W),.5)
   return {ix:w/2-.14,iz:d/2-.14,door:0,H}
  },
  shack(f,c){
   const [W,R,t]=look(c),{w,d}=c,H=2.2,s=c.n%2?1:-1
   base(f,c,'dark','plank')
   wall(f,W,0,d/2,0,w,H,[[s*.9,1.1,0,2.05],[-s*1.2,.9,1,1.8]],t);wall(f,W,0,-d/2,PI,w,H,[],t)
   wall(f,W,w/2,0,PI/2,d,H,s>0?[]:[[0,1,1,1.8]],t);wall(f,W,-w/2,0,-PI/2,d,H,s>0?[[0,1,1,1.8]]:[],t)
   for(const e of [-1,1])K.slab(f,m(W),[e*w/2,H+.75,d/2],[e*w/2,H+.75,d/2],[e*w/2,H-.02,-d/2],[e*w/2,H-.02,d/2],.06);bx(f,W,0,H+.36,d/2,w,.74,.1)
   K.slab(f,m(R),[-w/2-.4,H+.85,d/2+.6],[w/2+.4,H+.85,d/2+.6],[w/2+.4,H+.02,-d/2-.4],[-w/2-.4,H+.02,-d/2-.4],.06)
   const o=bx(f,c.n%3?'zinc':'tin',-s*1.1,H+.62,.2,1.5,.03,1.3);o.rotation.x=-.18
   for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])bx(f,t,x,H/2,z,.13,H,.13);for(let i=0;i<3;i++){cyl(f,'tyre',-s*(.9+i*.5),H+.5,-.9+.3*i,.22,.12,12)}
   leaf(f,s*.9,d/2,W==='tin'?'zinc':W,s,s*1.9)
   return {ix:w/2-.14,iz:d/2-.14,door:s*.9,H}
  },
  round(f,c){
   const [W,R,t]=look(c),n=10,q=3,L=2*q*Math.tan(PI/n)+.04,H=2.3
   put(f,new T.CylinderGeometry(q+.25,q+.35,.55,n).rotateY(PI/n),'stone',0,-.33,0);put(f,new T.CylinderGeometry(q+.05,q+.05,.1,n).rotateY(PI/n),c.n%2?'earth':'wood',0,-.045,0)
   for(let i=0;i<n;i++){const a=i*TAU/n,holes=i===0?[[0,1.15,0,2.05]]:i%3===0||i===5?[[0,.8,1,1.8]]:[];wall(f,W,q*sin(a),q*cos(a),a,L,H,holes,t);const b=a+PI/n,r=q/cos(PI/n);pole(f,'bark',[r*sin(b),-.1,r*cos(b)],[r*sin(b),H+.05,r*cos(b)],.09,7)}
   const thatch=m('thatch'),cone=new T.ConeGeometry(q+1.05,2.9,24,3,true),u=cone.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*9,u.getY(i)*2);mesh(f.g,cone,thatch,0,H+1.2,0)
   put(f,new T.ConeGeometry(.5,.75,12),'thatch',0,H+2.8,0);pole(f,'bark',[0,0,0],[0,H+2.5,0],.1,8);solid(f,0,1.2,0,.24,2.4,.24)
   for(let i=0;i<10;i++){const a=(i+.5)*TAU/10;pole(f,'dark',[.1*sin(a),H+2.3,.1*cos(a)],[(q+.7)*sin(a),H-.12,(q+.7)*cos(a)],.045,5)}
   leaf(f,0,q,t,1,1.9)
   return {ix:2.05,iz:2.05,door:0,H,round:true}
  },
  aframe(f,c){
   const [W,R,t]=look(c),{w,d}=c,A=4.7,E=w/2+.55
   base(f,c,'stone','plank')
   K.roof(f,R,'front',-E,E,-d/2-.35,d/2+c.porch+.2,-.1,A,null)
   const end=(z,door)=>{for(let x=-w/2+.1;x<w/2;x+=.28){const h=A*(1-abs(x)/E)-.3;if(h<.15)continue
     if(door&&abs(x)<.62){if(h>2.15)bx(f,W,x,(2.15+h)/2,z,.275,h-2.15,.1);continue}
     if(!door&&abs(x)<.65){bx(f,W,x,.5,z,.275,1,.1);bx(f,W,x,(2+h)/2,z,.275,h-2,.1);continue}
     bx(f,(x*50|0)%3?W:'wood',x,h/2,z,.275,h,.1)}
    if(door){for(const s of [-1,1]){bx(f,t,s*.66,1.08,z+.03,.12,2.16,.18);solid(f,s*(w/4+.31),1.2,z,w/2-.62,2.4,.14)}bx(f,t,0,2.2,z+.03,1.5,.13,.2)}
    else{bx(f,t,0,1,z,1.5,.09,.26);bx(f,t,0,2.02,z,1.5,.09,.2);solid(f,0,.5,z,w,1,.14);for(const s of [-1,1])solid(f,s*(w/4+.33),1.5,z,w/2-.66,1.2,.14)}}
   end(d/2,true);end(-d/2,false);leaf(f,0,d/2,t,1)
   for(const s of [-1,1]){solid(f,s*(w/2-.35),1.1,0,.2,2.2,d);for(let z=-d/2+.6;z<d/2;z+=1.3)pole(f,'bark',[s*(w/2+.1),0,z],[s*.1,A-.45,z],.07,6)}
   pole(f,'bark',[-1.45,2.2,0],[1.45,2.2,0],.07,6);for(const z of [-1.9,1.9])pole(f,'bark',[-1.45,2.2,z],[1.45,2.2,z],.07,6)
   return {ix:w/2-.75,iz:d/2-.14,door:0,H:2.4}
  }
 }
 const bagGeo=[]
 function bag(i){if(!bagGeo.length)for(let k=0;k<4;k++){const t=new T.Group();sandbag(t,0,0,0,0);bagGeo.push(t.children[0].geometry)}return bagGeo[i%4]}

 // ---------- furniture
 function bed(f,x,z,a,k='indigo',hard=true){
  const q=sub(f,x,0,z,a);bx(q,'dark',0,.25,0,.95,.12,2);for(const s of [-1,1])for(const e of [-1,1])bx(q,'dark',s*.42,.2,e*.94,.09,.4,.09)
  bx(q,'linen',0,.38,0,.88,.15,1.92);bx(q,k,0,.45,.32,.92,.09,1.3);ball(q,'linen',0,.5,-.72,.3,.09,.17);bx(q,'dark',0,.5,-.99,.95,.62,.05);if(hard)solid(q,0,.3,0,.95,.62,2)
 }
 function hammock(f,x,z,a){const q=sub(f,x,0,z,a),g=new T.PlaneGeometry(.9,2.1,6,12).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getZ(i)/1.05,u=p.getX(i);p.setY(i,1.05+.5*t*t-.35*(1-t*t)+u*u*1.1*(1-t*t));p.setX(i,u*(1-.75*t*t))}g.computeVertexNormals();put(q,g,'hide');for(const e of [-1,1])pole(q,'rope',[0,1.55,e*1.05],[0,2.2,e*1.55],.014,5)}
 function desk(f,x,z,a=0,w=1.5){
  const q=sub(f,x,0,z,a);bx(q,'wood',0,.76,0,w,.07,.72);for(const s of [-1,1])for(const e of [-1,1])bx(q,'dark',s*(w/2-.08),.37,e*.28,.08,.74,.08);solid(q,0,.4,0,w,.8,.72);return q
 }
 function stool(f,c,x,z,yaw){
  const q=sub(f,x,0,z,0);cyl(q,'wood',0,.4,0,.2,.06,10);for(let k=0;k<3;k++)pole(q,'dark',[.08*cos(k*2.1),.4,.08*sin(k*2.1)],[.17*cos(k*2.1),0,.17*sin(k*2.1)],.022,5);solid(q,0,.23,0,.36,.46,.36)
  const p=WP(f,x,0,z);seats.push({id:seats.length,kind:'stool',target:p,yaw:yaw+f.a,point:p.clone().add(new V(0,.62,0))})
 }
 function rug(f,x,z,w,d,a=0,k='crimson'){const q=sub(f,x,0,z,a);bx(q,k,0,.012,0,w,.018,d);for(const s of [-1,1]){bx(q,'mustard',0,.015,s*(d/2-.12),w,.018,.07);bx(q,'linen',s*(w/2-.1),.015,0,.05,.018,d-.1)}}
 function stove(f,x,z,H){cyl(f,'iron',x,0,z,.3,.75,12);cyl(f,'iron',x,.75,z,.34,.05,12);bx(f,'coal',x,.32,z+.3,.22,.16,.03);pole(f,'iron',[x,.8,z],[x,max(H,2.4)+.5,z],.07,8);cyl(f,'pot',x+.05,.8,z,.15,.16,12);solid(f,x,.42,z,.62,.85,.62)}
 function rack(f,x,z,a,guns=4){
  const q=sub(f,x,0,z,a);bx(q,'dark',0,1.05,0,1.6,.1,.1);bx(q,'dark',0,.4,.04,1.6,.1,.14);for(const s of [-1,1])bx(q,'dark',s*.78,.7,0,.08,1.4,.1)
  for(let i=0;i<guns;i++){const X=-.55+i*1.1/max(1,guns-1);pole(q,'wood',[X,.42,.08],[X,.85,.07],.032,6);pole(q,'iron',[X,.8,.07],[X+.02,1.5,.04],.014,6);bx(q,'iron',X,.84,.08,.04,.2,.06)}
  solid(q,0,.7,.02,1.6,1.4,.2)
 }
 function hide(f,x,y,z,a,k='hide'){const q=sub(f,x,y,z,a),g=new T.CircleGeometry(.55,11),p=g.attributes.position;for(let i=1;i<p.count;i++){const t=1+.28*sin(i*2.3);p.setXY(i,p.getX(i)*t*.85,p.getY(i)*t*1.15)}put(q,g,k);for(const s of [-1,1])for(const e of [-1,1])pole(q,'rope',[s*.4,e*.6,0],[s*.62,e*.8,0],.01,4)}
 function bottles(f,x,y,z,n,seed=0){for(let i=0;i<n;i++){const k=['jade','glaze','clay','mustard'][(i+seed)%4],X=x+(i%4)*.12-.18,Z=z+Math.floor(i/4)*.13;cyl(f,k,X,y,Z,.04,.18,8);cyl(f,k,X,y+.18,Z,.016,.08,6)}}
 function skull(f,x,y,z,s=1){ball(f,'bone',x,y+.09*s,z,.085*s,.095*s,.105*s);bx(f,'bone',x,y+.03*s,z+.05*s,.09*s,.05*s,.07*s);for(const e of [-1,1])ball(f,'coalb',x+e*.033*s,y+.09*s,z+.088*s,.021*s)}
 function cobweb(f,x,y,z,a){const q=sub(f,x,y,z,a);for(let i=0;i<5;i++){const t=i*PI/8;pole(q,'linen',[0,0,0],[.7*cos(t),-.7*sin(t),0],.0035,3)}for(let r=.2;r<.7;r+=.16)for(let i=0;i<4;i++){const t=i*PI/8,u=t+PI/8;pole(q,'linen',[r*cos(t),-r*sin(t),0],[r*cos(u),-r*sin(u),0],.003,3)}}
 function papers(f,x,y,z,n){for(let i=0;i<n;i++){const o=bx(f,'paper',x+.2*sin(i*4),y+.004*i,z+.12*cos(i*7),.21,.003,.29);o.rotation.y=i*1.3}}
 function fire(f,x,z){for(let i=0;i<9;i++){const a=i*TAU/9;ball(f,'stone',x+.5*cos(a),.06,z+.5*sin(a),.14,.1,.13)}cyl(f,'ash',x,.0,z,.42,.04,12);for(let i=0;i<4;i++){const a=i*1.7;pole(f,'bark',[x+.3*cos(a),.05,z+.3*sin(a)],[x-.1*cos(a),.28,z-.1*sin(a)],.045,6)}}

 // Who lived here. Slots along the walls leave the middle of the room free.
 const THEMES=['hunter','fisher','farmer','doctor','writer','lost','poacher','hideout']
 const theme=c=>c.form==='ruin'?'lost':c.form==='block'?(c.n%2?'hideout':'lost'):c.form==='barn'?'farmer':THEMES[(c.n*5+3)%THEMES.length]
 function furnish(f,c,R){
  const t=theme(c),{ix,iz}=R,s=R.door>0?-1:1,q=c.cellar,left=-ix,right=ix
  const col=['indigo','crimson','jade','mustard','plum'][c.n%5]
  // [x, z] of the main pieces. The back wall belongs to the hatch if there is one.
  const P=R.round?{bed:[-1.55,-1.1,.62],desk:[1.75,-.9,-PI/2+.5],shelf:null,loot:[1.5,1.25,PI/4+PI],item:[1.75,-.9]}:
   q?{bed:null,desk:[left+.48,.35,PI/2],shelf:[right-.22,.55,-PI/2],loot:c.form==='barn'?[right-.75,iz-.6,PI]:c.form==='long'?[0,iz-.45,PI]:[s*(ix-.75),iz-.5,PI],item:[left+.48,.35]}:
   {bed:[s*(ix-.55),-iz+1.1,0],desk:[-s*(ix-.45),-.35,s*PI/2],shelf:[-s*(ix-1.05),-iz+.22,0],loot:c.form==='barn'?[-ix+.75,iz-.7,PI]:c.form==='long'?[0,-iz+.5,0]:[s*(ix-.72),iz-.45,PI],item:[-s*(ix-.45),-.35]}
  if(c.form==='aframe')P.shelf=null
  if(c.form==='ruin'){
   for(let i=0;i<7;i++){const o=bx(f,'stone',-ix+.5+(i*1.37)%(2*ix-1),.1,q?.4+(i*.71)%1.6:-iz+.5+(i*1.13)%(2*iz-1.4),.3,.2,.26);o.rotation.set(.2*i,i,.1)}
   if(!q){skull(f,-ix+.6,0,.3);for(let i=0;i<5;i++)pole(f,'bone',[-ix+.8+.12*i,.03,.2+.1*sin(i*4)],[-ix+1+.12*i,.03,.45+.1*cos(i*3)],.016,5)}
   fire(f,1.1,q?1:.2);const [x,z,a]=P.desk;const d=desk(f,x,z,a,1.3);bottles(d,0,.8,0,5,c.n);cobweb(f,-ix+.05,1.6,iz-.05,-PI/2)
   return P
  }
  if(P.bed&&t!=='fisher')bed(f,...P.bed,col);else if(P.bed)hammock(f,P.bed[0],P.bed[1]+.3,0)
  const d=desk(f,...P.desk,c.form==='shack'||R.round?1.2:1.5)
  K.lantern(d,-.5,.8,-.12,.9);stool(f,c,P.desk[0]-Math.sign(P.desk[0])*.85,P.desk[1]+.1,P.desk[0]>0?-PI/2:PI/2)
  if(P.shelf)K.shelves(f,{hunter:'general',fisher:'general',farmer:'bread',doctor:'medicine',writer:'tea',lost:'noodles',poacher:'tavern',hideout:'tavern'}[t],...P.shelf,c.form==='shack'?1.2:1.7,c.form==='barn'?4:3)
  if(!q&&!R.round&&c.form!=='barn')rug(f,0,.3,1.9,1.25,.12*sin(c.n*3),col)
  if(c.form==='cabin'&&!q)stove(f,-s*.15,-iz+.45,R.H)
  const wallZ=-iz+.06
  if(t==='hunter'||t==='poacher'){hide(f,q?1.9:0,1.55,wallZ,0);if(!R.round)hide(f,s*(ix-.05),1.5,iz-1.2,-s*PI/2,'hide');skull(d,.35,.8,0,1.1);for(let i=0;i<3;i++)pole(d,'bone',[.1+.06*i,.81,.1],[.16+.06*i,.83,.26],.012,5)}
  if(t==='poacher'||t==='hideout'){const [x,z]=q?[left+.15,1.9]:[-s*(ix-.1),iz-1.1];if(!R.round&&c.form!=='shack'&&c.form!=='aframe')rack(f,x,z,x<0?PI/2:-PI/2,3);bottles(d,.2,.8,0,7,c.n)}
  if(t==='fisher'){for(let i=0;i<4;i++)pole(d,'bamboo',[.2+i*.03,.82,-.3],[.5+i*.05,2.3,-.34],.013,5);for(let i=0;i<3;i++){const o=ball(d,'glaze',.05+i*.22,.83,.12,.11,.035,.05);o.rotation.y=.3*i}}
  if(t==='farmer'){for(let i=0;i<4;i++)ball(f,'linen',(q?right-.5:s*(ix-.5))-.1*(i%2),.22+.32*(i>2),(q?-.9:.2)+.48*(i%3),.27,.22,.21);K.pot(d,'clay',.3,.8,0,.6,1)}
  if(t==='doctor'){for(let i=0;i<6;i++)cyl(d,['glaze','jade','linen'][i%3],.1+i%3*.16,.8,-.1+.18*(i>2),.045,.12,8);bx(f,'linen',q?1.9:0,1.6,wallZ,.5,.5,.03);bx(f,'cross',q?1.9:0,1.6,wallZ+.02,.36,.1,.02);bx(f,'cross',q?1.9:0,1.6,wallZ+.02,.1,.36,.02)}
  if(t==='writer'){papers(d,.25,.8,0,7);papers(f,-.2,.03,.9,6);for(let i=0;i<5;i++)bx(d,['crimson','indigo','jade'][i%3],.5,.82+.045*i,-.12,.2,.04,.27,false,.2*sin(i*5))}
  if(t==='lost'){cobweb(f,-ix+.05,(R.H||2.2)-.1,-iz+.1,0);cobweb(f,ix-.05,(R.H||2.2)-.1,iz-.1,PI);bottles(f,-.8,0,.9,3);for(let i=0;i<8;i++)ball(f,'moss',ix*sin(i*2.1)*.9,.01,iz*cos(i*1.7)*.8,.2,.02,.15)}
  if(c.form==='barn'&&!q)for(let i=0;i<5;i++){ball(f,'straw',right-.8+.2*sin(i*3),.28,-1.2+i*.75,.6,.32,.5)}
  if(c.form==='barn'&&!q)solid(f,right-.7,.3,.3,1.1,.6,3.6)
  if(c.form==='long'&&!q){bed(f,-4.3,-.2,0,'jade');bed(f,4.3,-.2,0,'mustard')}
  return P
 }

 // ---------- the yard, picked so neighbours differ
 function yard(f,c){
  const y=-c.raise-.16,at=(x,z,a)=>{const q=sub(f,x,y,z,a);return q},{w,d}=c,k=c.n,s=k%2?1:-1,Z=d/2+c.porch
  const spots=[[s*(w/2+1.25),-.5,s*PI/2],[-s*(w/2+1.2),.8,-s*PI/2],[s*(w/2+.6),Z+1.4,.4*s]]
  const bits=['wood','pots','line','crates','cart','trough','fire','drums','grave','rackfish','garden']
  spots.forEach(([x,z,a],i)=>{
   if(c.n%4===3&&i===1)return
   const b=c.form==='ruin'?['grave','fire','pots'][i]:c.form==='block'?['drums','crates','fire'][i]:bits[(k*3+i*4)%bits.length],q=at(x+(b==='cart'||b==='line'?Math.sign(x)*.5:0),z,a)
   if(K.props[b])K.props[b](q)
   else if(b==='fire'){fire(q,0,0);for(const e of [-1,1]){pole(q,'bark',[e*.95-.5,.16,.9],[e*.95+.5,.16,.9-.2*e],.15,8);solid(q,e*.95,.16,.9,1,.32,.3)}}
   else if(b==='drums'){for(let i2=0;i2<3;i2++){cyl(q,i2%2?'rustred':'drum',-.6+i2*.62,0,.1*(i2%2),.28,.86,14);solid(q,-.6+i2*.62,.43,.1*(i2%2),.5,.86,.5)}}
   else if(b==='grave'){for(let j=0;j<2;j++){ball(q,'earth',-.6+j*1.2,0,0,.42,.2,.95);bx(q,'stone',-.6+j*1.2,.4,-1,.5,.85,.12,true);bx(q,'bark',-.6+j*1.2,.32,.4,.06,.06,.4)}}
   else if(b==='rackfish'){for(const e of [-1,1]){pole(q,'bamboo',[e*1.1,0,-.3],[e*1.1,1.7,0],.04,6);pole(q,'bamboo',[e*1.1,0,.3],[e*1.1,1.7,0],.04,6);solid(q,e*1.1,.8,0,.16,1.6,.6)}for(const v of [1.1,1.65]){pole(q,'bamboo',[-1.2,v,0],[1.2,v,0],.025,5);for(let j=0;j<7;j++)ball(q,j%3?'glaze':'hide',-.9+j*.3,v-.15,0,.045,.14,.02)}}
   else if(b==='garden'){for(let r=0;r<3;r++){bx(q,'soil',0,.05,-.6+r*.6,2.4,.14,.36);for(let j=0;j<8;j++)ball(q,(j+r)%4?'leaf':'crimson',-1.05+j*.3,.2,-.6+r*.6,.1,.13+.04*(j%3),.1)}}
  })
  if(c.form!=='ruin')signpost(at(-s*1.75,Z+2,.25*s),c)
 }
 function signpost(q,c){
  pole(q,'bark',[0,-.2,0],[0,1.5,0],.06,7);solid(q,0,.7,0,.14,1.5,.14)
  const map=canvasTex(512,150,(p,W,H)=>{p.fillStyle=['#5b4328','#3d4a34','#57332a','#3b4750'][c.n%4];p.fillRect(0,0,W,H);for(let i=0;i<500;i++){p.fillStyle=i%2?'#0002':'#fff1';p.fillRect(i*71%W,i*37%H,20+i%50,1.5)}p.fillStyle='#f1e0b4';p.textAlign='center';p.font='bold 54px Georgia';p.fillText(c.name,W/2,93,W-40)})
  const o=bx(q,std(0xffffff,{map,roughness:.9}),0,1.32,.07,1.35,.4,.04);o.geometry.setAttribute('uv',new T.BoxGeometry().attributes.uv);o.rotation.z=.05*sin(c.n*4)
 }

 // ---------- underground
 const SHELL={smuggler:['plank','wood','dark'],armory:['paving','paving','paving'],radio:['paving','paving','dark'],shrine:['stone','stone','stone'],still:['stone','earth','dark'],mine:['earth','earth','earth']}
 function dig(F,c){
  const q=c.cellar,D=q.D,f=sub(F,0,-D,0),[W,G,C]=SHELL[q.kind],top=D-.42,H=top,{x0,x1,end,z0,z1,zf}=q
  const side=(x,z,L,a,low=H)=>bx(f,W,x,low/2,z,L,low,.16,true,a)
  const plate=(k,a,b,e,g,y,t=.12)=>bx(f,k,(a+b)/2,y,(e+g)/2,b-a,t,g-e)
  // Main room, with the stairwell boxed in along the back.
  plate(G,-3.1,3.2,z0-.1,zf+.1,-.06)
  plate(C,-3.1,3.2,z1,zf+.1,top+.06);plate(C,x1,3.2,z0-.1,z1,top+.06)
  side(0,z0-.14,6.4,0);side(0,zf+.08,6.4,0);side(-3.08,(z0+zf)/2,zf-z0+.2,PI/2)
  if(q.vault){side(3.18,(z0+.1)/2,.1-z0,PI/2);side(3.18,(1.6+zf)/2,zf-1.6+.1,PI/2);bx(f,W,3.18,(2.05+top)/2,.85,.16,top-2.05,1.5)}
  else side(3.18,(z0+zf)/2,zf-z0+.2,PI/2)
  bx(f,W,(-3+end)/2,H/2,z1+.05,end+3,H,.1,true);bx(f,W,(-3+x0)/2,H/2,(z0+z1)/2,x0+3,H,z1-z0)
  // Lining between the floor above and the ceiling, round the opening.
  for(const z of [z0-.06,z1+.05])bx(f,'dark',(x0+x1)/2,D-.26,z,x1-x0,.36,.1);for(const x of [x0-.04,x1+.05])bx(f,'dark',x,D-.26,(z0+z1)/2,.1,.36,z1-z0)
  const n=13,run=end-x0;for(let i=0;i<n;i++){const y=D*(1-(i+.5)/n),x=x0+(i+.5)*run/n;bx(f,q.kind==='smuggler'||q.kind==='still'||q.kind==='mine'?'wood':'paving',x,y-.05,(z0+z1)/2,run/n+.07,.1,z1-z0-.02);bx(f,'dark',x-run/n/2,y-.16,(z0+z1)/2,.03,.22,z1-z0-.02)}
  if(q.vault){
   plate(G,3.1,5.6,.05,1.65,-.06);plate(C,3.1,5.6,.05,1.65,2.11);for(const z of [.03,1.67])side(4.35,z,2.5,0,2.1)
   plate(G,5.45,9.1,-1.8,2.7,-.06);plate(C,5.45,9.1,-1.8,2.7,2.26);side(7.25,-1.78,3.7,0,2.2);side(7.25,2.68,3.7,0,2.2);side(9.08,.45,4.5,PI/2,2.2);side(5.5,-.85,1.8,PI/2,2.2);side(5.5,2.15,1.1,PI/2,2.2);bx(f,W,5.5,2.12,.85,.16,.16,1.6)
   for(const x of [3.5,4.4,5.3]){for(const z of [.18,1.52])bx(f,'bark',x,1,z,.14,2,.14);bx(f,'bark',x,2,.85,.16,.14,1.5)}
  }
  if(W==='earth'||q.kind==='smuggler')for(const x of [-2.6,0,2.8]){for(const z of [z1+.22,zf-.14])bx(f,'bark',x,H/2,z,.16,H,.16);bx(f,'bark',x,H-.08,(z1+zf)/2,.18,.16,zf-z1)}
  CELLAR[q.kind](f,c,zf,z1)
  K.lantern(f,2.4,H-.5,zf-.5,1);pole(f,'iron',[2.4,H,zf-.5],[2.4,H-.12,zf-.5],.01,4)
  if(q.vault)VAULT(f,q.kind)
  const L=(u,w,a)=>({...pos(WP(f,u,0,w)),a:a+c.a})
  q.loot=[L(-2.2,zf-.42,PI)]
  if(q.vault)q.loot.push(L(8.4,.5,-PI/2),L(7.2,-1.35,0));else q.loot.push(L(2.55,z0+.6,-PI/2))
  q.posts=[L(.4,(z1+zf)/2,PI/2),...(q.vault?[L(6.6,1,PI/2)]:[])]
 }
 const pos=p=>({x:p.x,y:p.y,z:p.z})
 const candles=(f,x,y,z,n)=>{for(let i=0;i<n;i++){const X=x+.13*sin(i*2.4)*(i>0),Z=z+.13*cos(i*2.4)*(i>0),h=.08+.05*(i%3);cyl(f,'candle',X,y,Z,.022,h,7);ball(f,'flame',X,y+h+.028,Z,.009,.026,.009)}lamps.push(WP(f,x,y+.35,z))}
 const CELLAR={
  smuggler(f,c,zf,z1){
   for(const [x,z] of [[-2.65,z1+.5],[-2.05,z1+.45],[-2.62,z1+1.1]])K.barrelAt(f,x,z,.95)
   for(let i=0;i<3;i++)K.crate(f,2.7,.0+i*.36,z1+1.1,.9,PI/2+.1*i,['mustard','crimson','leaf'][i]);solid(f,2.7,.5,z1+1.1,.5,1,.7)
   const d=desk(f,-.4,zf-.42,0,1.5);papers(d,-.3,.8,0,5);bottles(d,.4,.8,-.1,5);candles(d,.05,.8,.15,3)
  },
  armory(f,c,zf,z1){rack(f,-2.85,z1+1,PI/2,5);rack(f,.2,z1+.2,0,4);const d=desk(f,-.4,zf-.42,0,1.6);bx(d,'iron',-.4,.9,0,.3,.2,.16);for(let i=0;i<9;i++)cyl(d,'brass',.05+(i%5)*.07,.8,-.1+.09*(i>4),.014,.07,6);candles(d,.6,.8,-.15,2);for(let i=0;i<4;i++)bx(f,'olive',2.75,.15+.26*(i%2),z1+.9+.65*(i>1),.5,.24,.6);solid(f,2.75,.3,z1+1.2,.5,.6,1.3)},
  radio(f,c,zf,z1){
   const d=desk(f,-.4,zf-.42,0,1.7);bx(d,'steel',-.35,1.02,-.05,.7,.44,.35);bx(d,'glass',-.45,1.1,.14,.24,.14,.02);for(let i=0;i<4;i++)cyl(d,'brass',-.2+i*.09,.9,.14,.025,.03,8);bx(d,'iron',.35,.9,-.05,.3,.2,.28);papers(d,.6,.8,.1,4);pole(d,'iron',[-.1,1.24,-.1],[.1,2.2,-.15],.008,4)
   bed(f,-2.5,z1+1.15,0,'olive');bx(f,'paper',1.2,1.45,zf-.02,1.5,1,.03);for(let i=0;i<7;i++)ball(f,'cross',.7+i*.16,1.3+.3*sin(i*2.2),zf-.05,.02);candles(d,-.75,.8,.2,1)
  },
  shrine(f,c,zf,z1){
   // A stone figure with gold eyes on a stepped altar.
   const x=-.6,z=zf-.45;bx(f,'stone',x,.2,z,1.8,.4,.8,true);bx(f,'stone',x,.5,z+.1,1.2,.2,.5,true);ball(f,'glaze',x,.82,z+.12,.3,.28,.22);ball(f,'glaze',x,1.2,z+.12,.2,.21,.18);for(const s of [-1,1]){ball(f,'gold',x+s*.07,1.22,z-.05,.03);ball(f,'glaze',x+s*.28,.72,z,.11,.2,.12)}cyl(f,'gold',x,1.36,z+.12,.14,.08,10,.17)
   candles(f,x-.72,.4,z-.2,5);candles(f,x+.72,.4,z-.2,4);for(const X of [-2.7,2.7])for(const Z of [z1+.45,zf-.35])if(X<0&&Z>zf-1)continue;else{cyl(f,'stone',X,0,Z,.2,2.45,10,.17);solid(f,X,1.2,Z,.36,2.4,.36)}
   for(let i=0;i<4;i++)skull(f,x-.5+i*.33,.4,z-.33,.8);rug(f,x,zf-1.5,1.1,1.1,0,'crimson')
  },
  still(f,c,zf,z1){
   const x=-2.2,z=z1+.75;ball(f,'copper',x,.75,z,.45,.5,.45);cyl(f,'stone',x,0,z,.5,.34,12);cyl(f,'copper',x,1.15,z,.13,.4,10,.08);const p=new T.CatmullRomCurve3([[x,1.5,z],[x+.3,1.7,z],[x+.8,1.5,z],[x+1.1,1,z]].map(a=>new V(...a)));put(f,new T.TubeGeometry(p,18,.035,7),'copper');K.barrelAt(f,x+1.1,z,1.05);solid(f,x,.6,z,.9,1.2,.9)
   K.shelves(f,'tavern',3,zf-1.1,-PI/2,1.5,3);const d=desk(f,-.4,zf-.42,0,1.5);bottles(d,0,.8,-.15,11);candles(d,-.6,.8,.1,3);for(const X of [.6,1.2])K.barrelAt(f,X,zf-.45,.8)
  },
  mine(f,c,zf,z1){
   for(let i=0;i<16;i++){const x=-2.9+(i*1.31)%5.8,far=i%2;const o=put(f,new T.ConeGeometry(.07+.04*(i%3),.35+.2*(i%4),6),i%3?'ruby':'glaze',x,.12+(i*.47)%1.4,far?zf-.05:z1+.14);o.rotation.set(far?-1.1:1.1,0,.5*sin(i*3))}
   bx(f,'iron',-.4,.35,zf-.6,1.1,.5,.65);bx(f,'earth',-.4,.6,zf-.6,1,.1,.55);for(const s of [-1,1])for(const e of [-1,1]){const o=cyl(f,'iron',-.4+s*.35,.02,zf-.6+e*.36,.15,.05,12);o.rotation.x=PI/2;o.position.y=.15}solid(f,-.4,.35,zf-.6,1.2,.7,.8)
   for(const s of [-.25,.25])bx(f,'iron',-.2,.02,zf-.6+s,5,.04,.05);for(let i=0;i<9;i++)bx(f,'bark',-2.5+i*.6,.01,zf-.6,.12,.04,.9)
   pole(f,'wood',[1.9,0,z1+.35],[1.75,1.1,z1+.2],.025,6);bx(f,'iron',1.75,1.1,z1+.2,.5,.05,.05);candles(f,.6,0,z1+.35,3)
  }
 }
 function VAULT(f,kind){
  candles(f,8.8,0,2.35,4);candles(f,5.8,0,-1.5,3)
  for(const [x,z] of [[8.7,-1.4],[6,2.35]])if(kind!=='shrine')K.barrelAt(f,x,z,.9);else{K.pot(f,'clay',x,0,z,1.5,0);solid(f,x,.3,z,.5,.6,.5)}
  rug(f,7.3,.5,2.2,1.5,0,kind==='shrine'?'crimson':'indigo')
  if(kind==='shrine')for(const [x,z] of [[7.9,2.45],[7.3,2.45],[6.7,2.45]]){cyl(f,'stone',x,0,z,.16,.7,8);skull(f,x,.7,z,1.1)}
  else for(let i=0;i<5;i++){K.crate(f,6.8+.75*(i%3),.36*(i>2),2.35,.95,.1*sin(i*4),['mustard','crimson','leaf','loaf'][i%4])}
  solid(f,7.5,.35,2.35,2.2,.7,.5)
 }
 // The hatch itself, and whatever was dragged over it.
 function hatch(F,c){
  const q=c.cellar,mid=(q.x0+q.x1)/2,w=q.x1-q.x0,zc=(q.z0+q.z1)/2,d=q.z1-q.z0,turn=o=>{const p=WP(F,0,0,0);o.position.copy(p);o.rotation.y=c.a}
  const g=group(scene);turn(g);const fr={g,X:F.X,Y:F.Y,Z:F.Z,a:F.a}
  const back=sub(fr,mid,-.005,q.z0),front=sub(fr,mid,-.005,q.z1)
  for(const [l,s] of [[back,1],[front,-1]]){for(let i=0;i<9;i++)bx(l,i%2?'wood':'plank',-w/2+(i+.5)*w/9,-.025,s*d/4,w/9-.012,.05,d/2-.012);for(const x of [-.9,.9])bx(l,'iron',x,.004,s*d/4,.08,.012,d/2-.05)}
  const ring=put(front,new T.TorusGeometry(.07,.011,6,16).rotateX(PI/2),'iron',0,.012,-d/2+.1)
  const cover=sub(fr,0,0,0),k=q.cover
  if(k==='rug'){rug(cover,mid,zc+.12,w+.5,d+.36,0,'crimson');const r=sub(fr,q.x1+.3,.17,zc+.1);const o=pole(r,'crimson',[0,0,-.75],[0,0,.75],.16,12);pole(r,'mustard',[0,0,-.7],[0,0,-.62],.163,12);pole(r,'mustard',[0,0,.62],[0,0,.7],.163,12);r.g.visible=false;q.roll=r.g}
  else if(k==='bed'){bed(cover,mid,zc,PI/2,'plum',false)}
  else{K.crate(cover,mid-.55,0,zc,1.25,.05,'mustard');K.crate(cover,mid+.35,0,zc+.02,1.25,-.06,'crimson');K.crate(cover,mid-.1,.45,zc,1.1,.12,'leaf');ball(cover,'linen',mid+1,.22,zc,.26,.24,.3)}
  const flat=o=>{const list=[];o.updateMatrixWorld(true);const inv=o.matrixWorld.clone().invert(),sets=new Map();o.traverse(n=>{if(!n.isMesh)return;let a=n.geometry.index?n.geometry.toNonIndexed():n.geometry.clone();a.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,n.matrixWorld));for(const s in a.attributes)if(!['position','normal','uv'].includes(s))a.deleteAttribute(s);if(!sets.has(n.material))sets.set(n.material,[]);sets.get(n.material).push(a)});o.clear();for(const [mat,l] of sets){const e=mesh(o,U.mergeGeometries(l),mat);e.castShadow=e.receiveShadow=true}}
  for(const o of [back.g,front.g,cover.g,...(q.roll?[q.roll]:[])])flat(o)
  q.g=g;q.back=back.g;q.front=front.g;q.cov=cover.g;q.slide=k==='bed'?2.45:k==='crates'?2.15:0
  // Walls that come and go: the cover where it stood, where it ended up, and
  // the raised leaf along the open side.
  const wallAt=(x,z,W,H,L)=>{const p=WP(F,x,H/2,z);const o=barrier({position:new V()},p.x,p.y,p.z,W,H,L,c.a);o.lo=o.low;o.hi=o.high;return o}
  q.wallShut=k==='rug'?null:k==='bed'?wallAt(mid,zc,2,.6,.95):wallAt(mid,zc,1.9,.9,.7)
  q.wallOpen=[wallAt(mid,q.z1+.03,w,.6,.07),wallAt(q.x1+.06,zc,.07,.6,d),...(k==='rug'?[]:[k==='bed'?wallAt(mid+q.slide,zc,2,.6,.95):wallAt(mid+q.slide,zc,1.9,.9,.7)])]
  q.spot=WP(F,mid,.25,q.z1-.1)
 }

 // Returns where the loose supply item goes.
 function build(c){
  CampKit.materials();extra().coalb??=std(0x120d0a)
  const g=group(scene,c.x,c.fl,c.z);g.name=c.name;g.userData.reach=6;c.group=g;g.rotation.y=c.a
  const f={g,X:c.x,Y:c.fl,Z:c.z,a:c.a}
  // The house itself comes apart; the cellar under it is dug into the ground.
  let R,P;Smash.house(()=>{R=FORM[c.form](f,c);P=furnish(f,c,R);yard(f,c)})
  if(c.cellar){dig(f,c);hatch(f,c)}
  const L=(u,w,a=0,y=0)=>({...pos(WP(f,u,y,w)),a:a+c.a})
  c.loot=L(P.loot[0],P.loot[1],P.loot[2]);c.inside=R
  c.posts=R.round?[L(.8,.9,PI),L(-1,.7,PI+.6),L(.5,-1.2,PI)]:c.form==='aframe'||c.form==='shack'?[L(.2,.5,PI),L(-.2,-.9,PI-.5)]:c.form==='stilt'?[L(-.3,.9,PI),L(.6,1.2,PI+.5),L(0,-.8,PI-.4)]:[L(-.4,.8,PI),L(1.1,.3,PI+.5),L(-1.4,-.1,PI-.4)]
  c.outposts=[L(1.9,c.d/2+c.porch+2.1,PI+.5),L(-2.3,c.d/2+c.porch+2.5,PI-.6),L(.3,c.d/2+c.porch+3.6,PI)]
  const n=-R.iz+.09,title=STORY[c.n%STORY.length]
  if(c.form!=='ruin'&&!R.round){const u=c.cellar?R.ix-.9:c.form==='long'?1.4:c.form==='aframe'?1.15:.9;bx(f,'dark',u,1.5,n,.62,.5,.04);bx(f,'paper',u,1.5,n+.028,.52,.4,.012);for(let j=0;j<5;j++)bx(f,'iron',u-.04,1.62-j*.06,n+.037,.36-.07*(j%3),.01,.004)
   const p=WP(f,u,1.5,n+.06);notes.push({point:p,title:c.name,text:c.cellar?CLUE[c.cellar.cover]:title})}
  consolidate(g)
  const [x,z,a]=P.desk,i=sub(f,x,0,z,a);return WP(i,.12,.84,.14)
 }
 const CLUE={rug:'“Keep the rug flat. If anyone asks, there is nothing under it.”',bed:'“Push the bed back when you are done. The scrape marks show.”',crates:'“Same fruit in those crates since spring. Nobody ever asks why they sit there.”'}
 const STORY=['“Gone upriver. Back when the rain stops.”','“Third night of lights in the trees. I am not imagining it.”','“Do not trust the men with scarves. They count your rifles first.”','“Traded the mule for salt. Regret the mule.”','“If the kettle is warm, I am close by.”','“One of the old houses has a cellar. He would not say which.”','“They bury what they cannot carry. Look for red cloth.”','“Roof leaks. Left wall leaks. I leak.”','“Counted eleven trapdoors in this jungle. Found four.”']
 return {build,theme,material:m}
})()
