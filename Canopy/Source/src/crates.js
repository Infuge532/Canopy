// Crates you open by hand. A bandit crate or a supply drop is held by a
// padlock that has to be shot off; a stash in the jungle just opens. Every lid
// is hinged, every opening plays in first person, and the crate stays behind,
// open and empty. Local frame: the lock faces +Z, the lid's hinge is opposite
// whoever opens it.
const Crates=(()=>{
 const SIZE={arms:[1.42,.5,.62],loot:[.96,.52,.66],drop:[1.5,.62,.86],stash:[.86,.42,.54],cache:[1,.48,.64]}
 const all=new Map(),loose=[],REACH=2.5
 let M=null,focus=null,play=null

 // ---------- art
 function materials(){
  if(M)return M
  const paint=(base,worn,text,stripe)=>canvasTex(512,256,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h)
   for(let j=0;j<4;j++){
    const y=j*h/4;c.fillStyle=j%2?'#00000018':'#ffffff0d';c.fillRect(0,y,w,h/4);c.fillStyle='#0009';c.fillRect(0,y,w,3);c.fillStyle='#ffffff1c';c.fillRect(0,y+3,w,2)
    for(let i=0;i<46;i++){c.strokeStyle=i%3?'#0000002b':'#ffffff17';c.lineWidth=.6+i%3*.5;c.beginPath();const q=y+6+(i*13.7)%(h/4-9);for(let x=0;x<=w;x+=24)c.lineTo(x,q+2*sin(x*.02+i*1.7));c.stroke()}
   }
   for(let i=0;i<150;i++){c.fillStyle=worn;const x=i*97.31%w,y=i*61.7%h;c.globalAlpha=.16+.3*(i%3)/2;c.fillRect(x,y,4+i%23,1+i%4)}
   c.globalAlpha=1
   if(stripe){c.fillStyle=stripe;c.fillRect(0,h*.42,w,h*.16)}
   if(text){c.fillStyle='#e9dcae';c.globalAlpha=.82;c.font='bold 50px "Courier New",monospace';c.textAlign='center';for(const [i,t] of text.entries())c.fillText(t,w/2,h*.4+i*58,w-70);c.globalAlpha=1
    for(let i=0;i<420;i++){c.fillStyle=base;c.fillRect(60+i*71.7%(w-120),60+i*43.1%(h-110),2+i%7,1.5)}}
  })
  const wood=(base,worn,text,stripe)=>std(0xffffff,{map:paint(base,worn,text,stripe),roughness:.86})
  const net=canvasTex(512,512,(c,w,h)=>{
   c.clearRect(0,0,w,h);c.strokeStyle='#3b3f27';c.lineWidth=3
   for(let i=-16;i<32;i++){c.beginPath();c.moveTo(i*34,0);c.lineTo(i*34+w*.5,h);c.stroke();c.beginPath();c.moveTo(i*34,0);c.lineTo(i*34-w*.5,h);c.stroke()}
   for(let i=0;i<620;i++){const x=i*149.7%w,y=i*83.3%h,r=9+i%15;c.fillStyle=['#4d5f2d','#39491f','#67703a','#5b4c2b','#2d3b1b'][i%5];c.beginPath();c.ellipse(x,y,r,r*.42,i*1.3,0,TAU);c.fill()}
  })
  const straw=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#7d6330';c.fillRect(0,0,w,h);for(let i=0;i<2300;i++){const x=i*91.7%w,y=i*57.3%h,a=i*2.1;c.strokeStyle=['#d8b866','#a98743','#efd58b','#5f4a22'][i%4];c.lineWidth=1+i%2;c.beginPath();c.moveTo(x,y);c.lineTo(x+15*cos(a),y+15*sin(a));c.stroke()}})
  // 2.24.1: real board texture. Value noise warps long fibres, darker late
  // wood draws the grain lines, a knot or two bends them, and a grey
  // weathering wash and grime gather over the top. Painted panels get flat
  // paint with chips down to bare wood and drag scuffs.
  const PERM=new Uint8Array(512),RNDV=new Float32Array(256);{let q=7;for(let i=0;i<256;i++){q=(q*16807)%2147483647;RNDV[i]=q/2147483647;PERM[i]=i}for(let i=255;i>0;i--){q=(q*16807)%2147483647;const j=q%(i+1),t=PERM[i];PERM[i]=PERM[j];PERM[j]=t}for(let i=0;i<256;i++)PERM[i+256]=PERM[i]}
  const hash=(x,y,s)=>RNDV[PERM[PERM[PERM[s&255]+(x&255)]+(y&255)]]
  const vnoise=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),h=(p,q)=>hash(p,q,s);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
  const fbm=(x,y,s,o=4)=>{let t=0,a=.5,f=1;for(let k=0;k<o;k++){t+=a*vnoise(x*f,y*f,s+k*17);a*=.5;f*=2.03}return t}
  const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]
  // Worked out small, then scaled up and laid over with fine fibre strokes,
  // so the whole set costs a few tens of milliseconds.
  function boards(base,dark,seed,grey=.25){
   return canvasTex(512,128,(c,w,h)=>{
    const sw=256,sh=64,small=document.createElement('canvas');small.width=sw;small.height=sh
    const sc=small.getContext('2d'),img=sc.createImageData(sw,sh),d=img.data,B=hex(base),D=hex(dark),knots=[[sw*(.2+.6*hash(seed,1,9)),sh*hash(seed,2,9)],[sw*hash(seed,3,9),sh*hash(seed,4,9)]]
    for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
     let v=y*2+9*fbm(x*.008,y*.04,seed,2)
     for(const [kx,ky] of knots){const dx=(x-kx)*.35,dy=(y-ky)*2,r=Math.hypot(dx,dy);if(r<20)v+=(20-r)*.6*Math.sign(dy||1)}
     const ring=Math.abs(Math.sin(v*.84+vnoise(x*.04,y*.2,seed+5)*4))
     let t=.15+.72*Math.pow(1-ring,5)
     for(const [kx,ky] of knots){const r=Math.hypot((x-kx)*.6,(y-ky)*2);if(r<4)t=Math.max(t,.95-r*.1)}
     const weather=vnoise(x*.016,y*.08,seed+31),grime=vnoise(x*.06,y*.24,seed+41),i=(y*sw+x)*4
     for(let k=0;k<3;k++){let col=B[k]+(D[k]-B[k])*t;col=col+(150-col)*grey*Math.max(0,weather-.38)*1.8;col*=.84+.28*grime;d[i+k]=Math.max(0,Math.min(255,col))}
     d[i+3]=255
    }
    sc.putImageData(img,0,0);c.imageSmoothingEnabled=true;c.drawImage(small,0,0,w,h)
    // Fibres along the board, saw marks across it, a few dents.
    for(let i=0;i<160;i++){const y0=hash(i,seed,11)*h,a=.04+.1*hash(seed,i,12);c.strokeStyle=i%3?'rgba(30,18,8,'+a+')':'rgba(255,235,200,'+a*.6+')';c.lineWidth=.5+hash(i,i,13);c.beginPath();c.moveTo(0,y0);for(let x=0;x<=w;x+=32)c.lineTo(x,y0+1.5*Math.sin(x*.01+i));c.stroke()}
    for(let i=0;i<14;i++){c.fillStyle='rgba(0,0,0,.06)';c.fillRect(i*37.3%w,0,1.5,h)}
    for(let i=0;i<30;i++){c.fillStyle='rgba(20,12,4,.22)';c.beginPath();c.ellipse(hash(i,seed,3)*w,hash(seed,i,4)*h,2+3*hash(i,i,5),.5+hash(i,2,6)*.5,0,0,TAU);c.fill()}
   })
  }
  function painted(paintC,under,seed){
   return canvasTex(256,256,(c,w,h)=>{
    const img=c.createImageData(w,h),d=img.data,P=hex(paintC),U=hex(under)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const n=vnoise(x*.024,y*.024,seed)*.65+vnoise(x*.06,y*.06,seed+1)*.35,chip=(vnoise(x*.35,y*.35,seed+3)*.6+vnoise(x*.8,y*.8,seed+4)*.4)*(.55+.9*vnoise(x*.03,y*.03,seed+8)),edge=Math.min(x,y,w-1-x,h-1-y)/w
     const bare=chip>.86-.2*Math.max(0,.08-edge)/.08?1:0,mottle=.88+.18*n,i=(y*w+x)*4
     for(let k=0;k<3;k++)d[i+k]=Math.max(0,Math.min(255,bare?U[k]*(.8+.3*n):P[k]*mottle));d[i+3]=255
    }
    c.putImageData(img,0,0)
    for(let i=0;i<60;i++){c.strokeStyle=i%2?'rgba(255,255,255,.07)':'rgba(0,0,0,.1)';c.lineWidth=1;c.beginPath();const x=hash(i,seed,7)*w,y=hash(seed,i,8)*h,a=hash(i,i,9)*TAU,l=20+90*hash(i,3,1);c.moveTo(x,y);c.lineTo(x+l*Math.cos(a),y+l*Math.sin(a));c.stroke()}
   })
  }
  const boardMat=(base,dark,seed,grey)=>{const t=boards(base,dark,seed,grey);return std(0xffffff,{map:t,bumpMap:t,bumpScale:.8,roughness:.88})}
  M={
   arms:wood('#454c31','#8c8560',['SMALL ARMS','LOT 14']),armsPlain:wood('#454c31','#8c8560'),
   loot:wood('#70502f','#c19a66',['CANOPY']),lootPlain:wood('#70502f','#c19a66'),
   drop:wood('#56603a','#b7a973',['SUPPLY','DROP'],'#c8662a'),dropPlain:wood('#56603a','#b7a973',null,'#c8662a'),
   stash:wood('#4a3622','#92714a'),stashPlain:wood('#4a3622','#92714a'),cache:wood('#5c4a2e','#a78a58'),cachePlain:wood('#5c4a2e','#a78a58'),
   inside:std(0x6b5233,{roughness:1}),straw:std(0xffffff,{map:straw,bumpMap:straw,bumpScale:1.2,roughness:1}),
   steel:std(0x4b4f50,{map:fabric,metalness:.62,roughness:.5}),rust:std(0x6d4128,{map:fabric,metalness:.4,roughness:.78}),
   brass:std(0xc99c45,{map:fabric,metalness:.75,roughness:.34}),shackle:std(0xb9bfc0,{metalness:.85,roughness:.28}),
   rope:std(0xa58a58,{map:fabric,roughness:1}),net:std(0xffffff,{map:net,alphaTest:.35,side:T.DoubleSide,roughness:1}),
   cloth:std(0x9c2f22,{map:fabric,side:T.DoubleSide,roughness:1}),tarp:std(0x4c5a38,{map:fabric,side:T.DoubleSide,roughness:.95}),
   green:std(0x6f9d60,{map:fabric,roughness:.9}),band:std(0xe9dfc4,{roughness:.9}),
   gold:std(0xf4bf4a,{metalness:.92,roughness:.22,emissive:0x5a3606,emissiveIntensity:.5}),jade:std(0x3fae7c,{metalness:.1,roughness:.2,emissive:0x0c3a26,emissiveIntensity:.5}),pearl:std(0xf3ece0,{metalness:.1,roughness:.18}),
   strap:std(0x2c3128,{map:fabric,roughness:.9}),
   board0:boardMat('#74563a','#33231a',11),board1:boardMat('#66492f','#2c1f16',23,.35),board2:boardMat('#7d5d3c','#3a2819',37,.2),post:boardMat('#5a4129','#271b12',51,.4),
   dropPanel:std(0xffffff,{map:painted('#454f31','#5d5a4e',7),roughness:.72}),
   case:std(0x4a5236,{map:fabric,roughness:.62,metalness:.05}),caseDark:std(0x363c29,{map:fabric,roughness:.7,metalness:.05}),
   alu:std(0x9aa1a4,{map:fabric,metalness:.7,roughness:.42}),hivis:std(0xe5682a,{roughness:.6}),strobe:std(0xff5a3a,{emissive:0xff2a10,emissiveIntensity:1.2,roughness:.3})}
  return M
 }
 function merged(g){const keep=g.position.clone(),q=g.quaternion.clone();g.position.set(0,0,0);g.quaternion.identity();stitch(g);g.position.copy(keep);g.quaternion.copy(q);for(const o of g.children){o.castShadow=true;o.receiveShadow=true}return g}
 // ---------- 2.24 crate builds. Body walls stand on the floor of the body
 // group; the lid's shell is centred on the lid group (poseLid hinges it).
 const RB=(w,h,d,r)=>new B.RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.001,h/2-.001,d/2-.001))
 function stencilMat(lines,w,h){
  const key=lines.join('|')+w+'x'+h;stencils[key]??=std(0xffffff,{map:canvasTex(512,Math.round(512*h/w),(c,W,H)=>{
   c.clearRect(0,0,W,H);c.fillStyle='#e9e2c4';c.textAlign='center';c.textBaseline='middle';const size=Math.min(H/lines.length*.62,W/Math.max(...lines.map(l=>l.length))*1.25)
   c.font='bold '+Math.round(size)+'px "Courier New",monospace';lines.forEach((l,i)=>c.fillText(l,W/2,H*(i+.5)/lines.length))
   c.globalCompositeOperation='destination-out';for(let i=0;i<W*H/40;i++){c.fillStyle='rgba(0,0,0,'+(.3+.7*((i*.618)%1))+')';c.fillRect(i*37.7%W,i*19.3%H,1+i%3,1+i%2)}}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,roughness:.9})
  return stencils[key]
 }
 const stencils={}
 function decal(p,lines,x,y,z,w,h,a=0){const o=mesh(p,new T.PlaneGeometry(w,h),stencilMat(lines,w,h),x,y,z);o.rotation.y=a;return o}
 // Moulded case: thick rounded walls, two ribs right round it, a raised panel
 // on the lid, draw latches each side of the hasp and folding end handles.
 function armsCase(m,body,shell,W,h,D,L){
  const t=.04,shellM=m.case,dark=m.caseDark,metal=m.steel
  mesh(body,RB(W,h,t,.016),shellM,0,h/2,D/2-t/2);mesh(body,RB(W,h,t,.016),shellM,0,h/2,-D/2+t/2)
  for(const s of [-1,1])mesh(body,RB(t,h,D-.01,.016),shellM,s*(W/2-t/2),h/2,0)
  mesh(body,new T.BoxGeometry(W-.03,.03,D-.03),m.inside,0,.015,0)
  for(const s of [-1,1]){mesh(body,new T.BoxGeometry(W-2*t,h-.02,.006),m.inside,0,h/2,s*(D/2-t-.003));mesh(body,new T.BoxGeometry(.006,h-.02,D-2*t),m.inside,s*(W/2-t-.003),h/2,0)}
  // Ribs: two raised bands round the walls, and stacking feet under the corners.
  for(const y of [.06,h-.07]){mesh(body,RB(W+.016,.024,D+.016,.01),dark,0,y,0)}
  for(const s of [-1,1])for(const e of [-1,1])mesh(body,RB(.1,.03,.09,.01),dark,s*(W/2-.08),.012,e*(D/2-.07))
  // Moulded grooves between the ribs on the long faces.
  for(const e of [-1,1])for(let i=0;i<5;i++)mesh(body,new T.BoxGeometry(.012,h*.42,.004),dark,(i-2)*W*.17+(i===2?W*.085:0),h*.47,e*(D/2+.0005))
  // Folding bail handles on the ends.
  for(const s of [-1,1]){
   mesh(body,RB(.02,.05,.2,.006),dark,s*(W/2+.008),h*.62,-.1);mesh(body,RB(.02,.05,.2,.006),dark,s*(W/2+.008),h*.62,.1)
   const bail=new T.TorusGeometry(.1,.011,8,20,PI);bail.rotateY(PI/2);bail.rotateX(PI);const o=mesh(body,bail,metal,s*(W/2+.022),h*.62,0);o.rotation.z=s*.25
  }
  // Draw latches either side of the hasp: a keeper on the lid, a lever on the body.
  for(const x of [-W*.33,W*.33]){mesh(body,RB(.07,.065,.02,.006),dark,x,h-.04,D/2+.012);mesh(body,RB(.05,.05,.012,.004),metal,x,h-.035,D/2+.026);mesh(body,new T.CylinderGeometry(.006,.006,.052,10).rotateZ(PI/2),metal,x,h-.012,D/2+.03)}
  decal(body,['SMALL ARMS  LOT 14','CNP-7   2 EA'],0,h*.3,D/2+.003,W*.4,h*.24)
  decal(body,['SMALL ARMS'],0,h*.47,-D/2-.003,W*.42,h*.2,PI)
  // Lid: a rounded slab with a lip that closes over the walls and a raised panel.
  mesh(shell,RB(W+.02,L*.62,D+.02,.018),shellM,0,L*.31,0)
  mesh(shell,RB(W-.14,L*.26,D-.14,.02),dark,0,L*.68,0)
  mesh(shell,RB(W+.03,.02,D+.03,.008),dark,0,.012,0)
  for(const x of [-W*.33,W*.33])mesh(shell,RB(.05,.03,.02,.004),metal,x,.02,D/2+.02)
  mesh(shell,new T.BoxGeometry(W-.04,.008,D-.04),m.inside,0,-.004,0)
 }
 // Bandit crate: rough planks with gaps, an X brace on each end, nail heads,
 // iron corner straps; the lid is three boards on two battens.
 function plankCrate(m,body,shell,W,h,D,L){
  const t=.026,n=4,gap=.006,ph=(h-gap*(n-1))/n,wood=m.lootPlain,nail=m.rust,inner=m.inside
  const board=(p,mat,x,y,z,w,hh,d,tilt=0)=>{const o=mesh(p,RB(w,hh,d,.004),mat,x,y,z);o.rotation.z=tilt;return o}
  for(let i=0;i<n;i++){const y=ph/2+i*(ph+gap),jit=(i*.37)%1
   for(const e of [-1,1])board(body,m['board'+((i+(e>0?1:0))%3)],(jit-.5)*.006,y,e*(D/2-t/2),W,ph,t,(jit-.5)*.006)
   for(const s of [-1,1])board(body,m['board'+((i+2)%3)],s*(W/2-t/2),y,0,t,ph,D-2*t)}
  mesh(body,new T.BoxGeometry(W-.03,.03,D-.03),inner,0,.015,0)
  for(const e of [-1,1]){mesh(body,new T.BoxGeometry(W-2*t,h-.02,.004),inner,0,h/2,e*(D/2-t-.002));for(const s of [-1,1])mesh(body,new T.BoxGeometry(.004,h-.02,D-2*t),inner,s*(W/2-t-.002),h/2,0)}
  // Corner posts and the X braces on the ends.
  for(const s of [-1,1])for(const e of [-1,1])board(body,m.post,s*(W/2-.03),h/2,e*(D/2+.012),.06,h,.022)
  for(const s of [-1,1]){const len=Math.hypot(D-.1,h-.06),a=Math.atan2(h-.06,D-.1);for(const k of [-1,1]){const o=board(body,m.post,s*(W/2+.012),h/2,0,.02,.05,len);o.rotation.x=k*a}
   board(body,m.board1,s*(W/2+.012),.03,0,.022,.05,D);board(body,m.board1,s*(W/2+.012),h-.03,0,.022,.05,D)}
  // Iron straps over the corners, nailed.
  for(const s of [-1,1])for(const e of [-1,1])for(const y of [.05,h-.05]){mesh(body,RB(.11,.03,.008,.002),m.steel,s*(W/2-.05),y,e*(D/2+.026));for(const k of [0,1])mesh(body,new T.SphereGeometry(.0065,6,4),nail,s*(W/2-.02-k*.06),y,e*(D/2+.031))}
  for(const e of [-1,1])for(let i=0;i<n;i++)for(const x of [-W*.31,W*.31])mesh(body,new T.SphereGeometry(.005,6,4),nail,x,ph/2+i*(ph+gap),e*(D/2+.0005))
  // Rope handles stay.
  for(const s of [-1,1]){
   const rope=new T.CatmullRomCurve3([[s*(W/2+.02),h*.74,-D*.2],[s*(W/2+.06),h*.6,-D*.13],[s*(W/2+.068),h*.53,0],[s*(W/2+.06),h*.6,D*.13],[s*(W/2+.02),h*.74,D*.2]].map(a=>new V(...a)))
   mesh(body,new T.TubeGeometry(rope,18,.0145,8,false),m.rope)
  }
  decal(body,['CANOPY  SUPPLY'],0,h*.3,D/2+.0005,W*.5,h*.2)
  // Lid boards and battens.
  for(let i=0;i<3;i++)board(shell,m['board'+i],0,L*.55,(i-1)*(D+.03)/3,W+.03,t,(D+.03)/3-.006)
  for(const s of [-1,1]){board(shell,m.post,s*W*.34,L*.55-t,0,.07,.024,D-.02);for(let i=0;i<3;i++)mesh(shell,new T.SphereGeometry(.0065,6,4),nail,s*W*.34,L*.55+t/2,(i-1)*(D+.03)/3)}
  for(const e of [-1,1])board(shell,m.board2,0,L*.55-t*.9,e*(D/2-.004),W-.02,L*.5,.02)
  mesh(shell,new T.BoxGeometry(W-.04,.006,D-.04),inner,0,L*.55-t*.6,0)
 }
 // Supply drop: an aluminium frame on every edge, olive panels, a hi-vis band,
 // two cargo straps with buckles and a strobe on the lid.
 function dropCrate(m,body,shell,W,h,D,L){
  const f=.04,al=m.alu,panel=m.dropPanel
  for(const s of [-1,1])for(const e of [-1,1])mesh(body,RB(f,h,f,.006),al,s*(W/2-f/2),h/2,e*(D/2-f/2))
  for(const y of [f/2,h-f/2])for(const e of [-1,1]){mesh(body,RB(W,f,f,.006),al,0,y,e*(D/2-f/2));mesh(body,RB(f,f,D,.006),al,e*(W/2-f/2),y,0)}
  for(const e of [-1,1]){mesh(body,new T.BoxGeometry(W-2*f,h-2*f,.02),panel,0,h/2,e*(D/2-.02));mesh(body,new T.BoxGeometry(.02,h-2*f,D-2*f),panel,e*(W/2-.02),h/2,0)}
  mesh(body,new T.BoxGeometry(W-.03,.03,D-.03),m.inside,0,.015,0)
  for(const e of [-1,1]){mesh(body,new T.BoxGeometry(W-2*f-.02,h-2*f-.02,.004),m.inside,0,h/2,e*(D/2-.032));mesh(body,new T.BoxGeometry(.004,h-2*f-.02,D-2*f-.02),m.inside,e*(W/2-.032),h/2,0)}
  // Hi-vis band round the top of the walls, rivets along the frame.
  for(const e of [-1,1]){mesh(body,new T.BoxGeometry(W-2*f,.05,.004),m.hivis,0,h-f-.04,e*(D/2-.008));mesh(body,new T.BoxGeometry(.004,.05,D-2*f),m.hivis,e*(W/2-.008),h-f-.04,0)}
  for(const e of [-1,1])for(let i=0;i<9;i++)mesh(body,new T.SphereGeometry(.005,6,4),m.steel,-W/2+f+i*(W-2*f)/8,f/2,e*(D/2+.0005))
  // Cargo straps with cam buckles, over the lid and down the long faces.
  for(const x of [-W*.28,W*.28]){for(const e of [-1,1])mesh(body,new T.BoxGeometry(.06,h-.01,.006),m.strap,x,h/2,e*(D/2+.004));mesh(body,RB(.075,.05,.014,.004),m.steel,x,h*.38,D/2+.01)}
  decal(body,['SUPPLY DROP','HANDLE WITH CARE'],0,h*.36,D/2+.022,W*.32,h*.3)
  // Lid: a frame, a panel and the straps carried over it, with a strobe.
  mesh(shell,RB(W+.02,f,D+.02,.006),al,0,L*.5,0);mesh(shell,new T.BoxGeometry(W-.06,.02,D-.06),panel,0,L*.5+.012,0)
  for(const x of [-W*.28,W*.28])mesh(shell,new T.BoxGeometry(.06,.006,D+.03),m.strap,x,L*.5+f/2+.003,0)
  mesh(shell,new T.CylinderGeometry(.022,.026,.03,14),m.steel,W*.38,L*.5+f/2+.015,-D*.3);mesh(shell,new T.SphereGeometry(.018,12,8,0,TAU,0,PI/2),m.strobe,W*.38,L*.5+f/2+.03,-D*.3)
  for(const e of [-1,1])mesh(shell,new T.BoxGeometry(W,L*.45,.02),panel,0,L*.25,e*(D/2+.004))
  mesh(shell,new T.BoxGeometry(W-.06,.006,D-.06),m.inside,0,L*.3,0)
 }
 function model(kind){
  const m=materials(),[W,H,D]=SIZE[kind],g=new T.Group(),face=m[kind],plain=m[kind+'Plain'],t=.035,metal=kind==='stash'||kind==='cache'?m.rust:m.steel
  const body=group(g),lid=group(g,0,H*.8,0),shell=group(lid),h=H*.8
  // Only the long faces carry the stencil.
  const plank=(p,x,y,z,w,q,d,mat=plain)=>{const o=mesh(p,new T.BoxGeometry(w,q,d),mat,x,y,z);return o}
  const L=H*.2
  // 2.24: the arms crate is a moulded military case, the bandit crate is
  // built plank by plank, the supply drop has an aluminium frame and straps.
  if(kind==='arms')armsCase(m,body,shell,W,h,D,L)
  else if(kind==='loot')plankCrate(m,body,shell,W,h,D,L)
  else if(kind==='drop')dropCrate(m,body,shell,W,h,D,L)
  else{
  plank(body,0,h/2,D/2-t/2,W,h,t,face);plank(body,0,h/2,-D/2+t/2,W,h,t,face)
  for(const s of [-1,1])plank(body,s*(W/2-t/2),h/2,0,t,h,D-2*t)
  plank(body,0,.02,0,W-.02,.04,D-.02,m.inside)
  for(const s of [-1,1]){plank(body,0,h/2,s*(D/2-t-.004),W-2*t,h-.02,.006,m.inside);plank(body,s*(W/2-t-.004),h/2,0,.006,h-.02,D-2*t,m.inside)}
  // Straw bed, piled unevenly.
  const bed=new T.PlaneGeometry(W-2*t,D-2*t,14,8).rotateX(-PI/2),p=bed.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,.035*sin(i*2.7)*cos(i*1.3)+.02*sin(i*7.1))
  bed.computeVertexNormals();mesh(body,bed,m.straw,0,h*.42,0)
  // Battens, iron corners with bolts, rope handles.
  for(const s of [-1,1])for(const e of [-1,1]){
   plank(body,s*W*.31,h/2,e*(D/2+.011),.07,h,.022);box(body,metal,s*(W/2-.028),.055,e*(D/2-.028),.075,.11,.075,.006);box(body,metal,s*(W/2-.028),h-.05,e*(D/2-.028),.075,.1,.075,.006)
   for(const y of [.07,h-.05])mesh(body,new T.SphereGeometry(.0095,8,6),metal,s*(W/2-.03),y,e*(D/2+.012))
   mesh(body,new T.SphereGeometry(.009,8,6),metal,s*W*.31,h-.05,e*(D/2+.024));mesh(body,new T.SphereGeometry(.009,8,6),metal,s*W*.31,.06,e*(D/2+.024))
  }
  for(const s of [-1,1]){
   const rope=new T.CatmullRomCurve3([[s*(W/2+.004),h*.74,-D*.2],[s*(W/2+.05),h*.6,-D*.13],[s*(W/2+.058),h*.53,0],[s*(W/2+.05),h*.6,D*.13],[s*(W/2+.004),h*.74,D*.2]].map(a=>new V(...a)))
   mesh(body,new T.TubeGeometry(rope,18,.0145,8,false),m.rope)
   for(const z of [-1,1])mesh(body,new T.SphereGeometry(.026,8,6),m.rope,s*(W/2+.008),h*.74,z*D*.2)
  }
  // Lid: a shallow box, open underneath.
  plank(shell,0,L-t/2,0,W+.03,t,D+.03)
  for(const s of [-1,1]){plank(shell,0,L/2,s*(D/2+.004),W+.03,L,.026,face===m.drop?m.dropPlain:plain);plank(shell,s*(W/2+.004),L/2,0,.026,L,D+.02)}
  plank(shell,0,L-t-.006,0,W-.04,.008,D-.04,m.inside)
  for(const s of [-1,1]){plank(shell,s*W*.31,L+.009,0,.07,.02,D+.03);for(const z of [-1,1])mesh(shell,new T.SphereGeometry(.0095,8,6),metal,s*W*.31,L+.02,z*D*.4)}
  for(const s of [-1,1])for(const e of [-1,1])box(shell,metal,s*(W/2-.03),L-.03,e*(D/2-.03),.1,.075,.1,.006)
  if(kind==='drop'){
   for(const s of [-1,1]){plank(shell,s*W*.17,L+.012,0,.06,.016,D+.05,m.strap);plank(body,s*W*.17,h/2,D/2+.014,.06,h,.014,m.strap);plank(body,s*W*.17,h/2,-D/2-.014,.06,h,.014,m.strap)}
  }
  if(kind==='cache'){const c=new T.PlaneGeometry(W+.5,D+.46,12,10).rotateX(-PI/2),q=c.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),over=max(0,abs(x)-W/2)+max(0,abs(z)-D/2);q.setY(i,L+.03-min(.3,over*1.35)+.012*sin(x*23+z*17));q.setX(i,x*(1-.25*over));q.setZ(i,z*(1-.2*over))}c.computeVertexNormals();mesh(shell,c,m.tarp)}
  if(kind==='stash'){
   const c=new T.PlaneGeometry(W+.9,D+.85,16,14).rotateX(-PI/2),q=c.attributes.position
   for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),over=max(0,abs(x)-W/2)+max(0,abs(z)-D/2);q.setY(i,L+.05-min(.34,over*.95)+.03*sin(x*9+z*13)*cos(z*7))}
   c.computeVertexNormals();mesh(shell,c,m.net)
  }
  }
  // Hasp and padlock, on the front.
  const hasp=group(g,0,h,D/2+.03)
  box(hasp,m.steel,0,.026,0,.062,.07,.012,.003);box(hasp,m.steel,0,-.05,.002,.05,.105,.01,.003);merged(hasp)
  box(body,m.steel,0,h-.075,D/2+.02,.085,.1,.016,.003);const staple=mesh(body,new T.TorusGeometry(.017,.005,8,16),m.steel,0,h-.078,D/2+.043);staple.rotation.y=PI/2
  const lock=group(g,0,h-.13,D/2+.058)
  box(lock,m.brass,0,-.035,0,.088,.078,.036,.01);box(lock,m.steel,0,-.035,.019,.03,.034,.004,.002);mesh(lock,new T.CylinderGeometry(.0055,.0055,.004,10).rotateX(PI/2),m.strap,0,-.03,.022)
  const bow=new T.CatmullRomCurve3([[-.027,-.004,0],[-.027,.03,0],[-.018,.053,0],[0,.061,0],[.018,.053,0],[.027,.03,0],[.027,-.004,0]].map(a=>new V(...a)));mesh(lock,new T.TubeGeometry(bow,22,.0075,9,false),m.shackle)
  merged(lock);merged(body);merged(shell)
  const shine=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffc765,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0}));shine.position.set(0,h*.7,0);shine.scale.set(W*1.5,H*2.2,1);shine.visible=false;g.add(shine)
  return {g,body,lid,shell,hasp,lock,shine,inside:group(g,0,h*.46,0),W,H,D,h}
 }

 // ---------- placing
 // loot() is asked once, when the crate is first opened.
 function add(id,kind,x,y,z,angle,{locked=false,loot,solid=true,home=null}={}){
  const c={id,kind,...model(kind),x,y,z,a:angle,locked,loot,state:locked?'locked':'shut',open:0,side:1,home,live:true}
  c.g.position.set(x,y,z);c.g.rotation.y=angle;c.lock.visible=locked;c.hasp.visible=locked;scene.add(c.g)
  if(solid)c.wall=barrier({position:new V()},x,y+c.h*.5+.04,z,c.W,c.H,c.D,angle)
  all.set(id,c);return c
 }
 function remove(c){if(!c)return;if(play?.c===c)finish();clearInside(c);scene.remove(c.g);c.live=false;all.delete(c.id)}
 function stock(c,locked=c.home?.locked??c.locked){
  if(play?.c===c)return
  clearInside(c);c.got=null;c.open=0;c.locked=locked;c.state=locked?'locked':'shut';c.lock.visible=c.hasp.visible=locked;c.hasp.rotation.x=0;delete c.haspSwing;delete c.remote;c.shine.visible=false;poseLid(c)
 }
 function clearInside(c){while(c.inside.children.length)c.inside.remove(c.inside.children[0]);c.things=[]}
 function poseLid(c){
  const s=c.side,k=c.open
  c.lid.position.z=-s*(c.D/2+.004);c.shell.position.z=s*(c.D/2+.004);c.lid.rotation.x=-s*k
 }
 const at=(c,x,y,z)=>new V(x,y,z).applyAxisAngle(upAxis,c.a).add(c.g.position)
 const local=(c,p)=>p.clone().sub(c.g.position).applyAxisAngle(upAxis,-c.a)

 // ---------- what is inside
 const extras={
  goldbar(g){const m=materials();for(const [x,y,z,a] of [[-.07,.02,0,.1],[.07,.02,.01,-.08],[0,.065,0,.5]]){const o=box(g,m.gold,x,y,z,.11,.042,.2,.008);o.rotation.y=a}},
  ruby(g){const m=LodgeKit.material('ruby');for(const [x,y,z,s] of [[0,.05,0,.06],[.075,.028,.03,.034],[-.06,.026,.045,.03]]){const o=mesh(g,new T.OctahedronGeometry(s,0),m,x,y,z);o.scale.y=.8;o.rotation.y=x*30}},
  mask(g){const m=materials().gold,e=materials().strap,o=mesh(g,new T.SphereGeometry(.11,20,14,0,TAU,0,PI/2).scale(.82,.55,1),m,0,.01,0);for(const s of [-1,1]){ell(g,e,s*.034,.062,-.022,.02,.008,.011);ell(g,m,s*.085,.03,.0,.016,.022,.03)}ell(g,m,0,.072,.02,.012,.016,.034);ell(g,e,0,.058,.062,.03,.007,.008);for(let i=-2;i<=2;i++)ell(g,m,i*.033,.03,-.115,.012,.012,.035-.004*abs(i))},
  idol(g){const m=materials().jade;box(g,m,0,.02,0,.13,.04,.11,.01);ell(g,m,0,.1,0,.062,.072,.05);ell(g,m,0,.2,.008,.047,.05,.044);for(const s of [-1,1]){ell(g,m,s*.062,.085,.02,.022,.05,.026);ell(g,materials().gold,s*.018,.208,.048,.008,.009,.006)}box(g,materials().gold,0,.252,0,.06,.022,.05,.006)},
  pearls(g){const m=materials();for(let i=0;i<26;i++){const a=i*TAU/26;ell(g,m.pearl,.085*cos(a),.014+.005*sin(a*3),.06*sin(a),.0125,.0125,.0125)}ell(g,m.gold,0,.02,.066,.02,.02,.012)},
  cash(g){const m=materials();for(const [x,y,z,a] of [[-.05,.015,0,.2],[.06,.015,.03,-.35],[.01,.045,.01,.05],[.0,.015,-.08,1.3]]){const o=group(g,x,y,z);o.rotation.y=a;box(o,m.green,0,0,0,.16,.028,.072,.004);box(o,m.band,0,0,0,.03,.0295,.074,.002)}},
  watch(g){const m=materials();mesh(g,new T.CylinderGeometry(.03,.03,.012,20),m.brass,0,.012,0);box(g,m.strap,0,.005,0,.022,.006,.2,.002);mesh(g,new T.CylinderGeometry(.024,.024,.002,20),m.band,0,.019,0)},
  lighter(g){const m=materials();box(g,m.brass,0,.014,0,.045,.026,.07,.005)},
  part(g){const m=materials();mesh(g,new T.CylinderGeometry(.022,.022,.2,18).rotateX(PI/2),m.strap,0,.026,0);mesh(g,new T.CylinderGeometry(.027,.027,.05,18).rotateX(PI/2),m.steel,0,.026,.07)}}
 function thing(k){
  const g=new T.Group()
  if(extras[k])extras[k](g)
  else if(craftKinds.has(k))g.add(craftModel(k))
  else if(['aid','can','fruit'].includes(k))supplyArt(g,k)
  else if(['water','armor','ration','chart','lamp','badge'].includes(k))detailedSupply(g,k)
  else box(g,materials().strap,0,.03,0,.1,.06,.08,.01)
  const b=new T.Box3().setFromObject(g),s=b.getSize(new V()),k2=min(1,.26/max(s.x,s.y,s.z))
  g.scale.setScalar(k2);g.userData.low=-b.min.y*k2
  g.traverse(o=>{if(o.isMesh)o.castShadow=true})
  return g
 }
 function roll(c){
  if(c.got)return c.got
  const got=c.got={items:[],cash:0,...(typeof c.loot==='function'?c.loot():c.loot)}
  // Any box that does not roll its own gun still might hold one.
  if(!('gun' in got))got.gun=rollGun('box',GUN_CHANCE.box)
  if(got.gun!==undefined&&(!gunCards[got.gun]||Arsenal.has(got.gun))){got.cash+=Math.round(rand(90,160));delete got.gun}
  clearInside(c)
  const list=[]
  if(got.gun!==undefined){
   const o=Arsenal.worldModel(got.gun),long=gunHold[got.gun]?gunHold[got.gun].long:got.gun!==1
   const hold=group(c.inside,0,.045,0);o.rotation.set(0,0,PI/2);hold.add(o);hold.rotation.y=-PI/2+.07
   const b=new T.Box3().setFromObject(o),size=b.getSize(new V()),fit=min(long?.98:1.25,(c.W-.14)/max(size.x,size.z));o.scale.setScalar(fit)
   o.updateMatrixWorld(true);hold.updateMatrixWorld(true);const mid=new T.Box3().setFromObject(o).getCenter(new V());hold.worldToLocal(mid);o.position.sub(mid)
   hold.userData.gun=got.gun;c.gunModel=hold;list.push({o:hold,gun:true})
  }else c.gunModel=null
  const small=[...(got.cash?['cash']:[]),...got.items.flatMap(([k,n])=>Array(min(n,2)).fill(k)),...(got.part?['part']:[])].slice(0,7)
  small.forEach((k,i)=>{
   const o=thing(k),n=small.length,u=n>1?i/(n-1)-.5:0
   o.position.set(u*(c.W-.34),.02+o.userData.low,got.gun!==undefined?(i%2?.15:-.15)*c.D/.6:(i%2?.075:-.075));o.rotation.y=i*1.9+.4
   c.inside.add(o);list.push({o,k})
  })
  c.things=list
  const rare=got.gun!==undefined||got.rare,tier=got.gun!==undefined?gunTier[got.gun]:-1
  c.shine.material.color.set(tier===6?0xff3d6e:tier===5?0xff8a2a:got.gun===10||got.rare?0xffcf5a:got.gun!==undefined?0xffab5c:0xd8d2b0);c.glow=tier>=4||got.rare?.75:rare?.5:.14
  return got
 }
 function collect(c){
  const got=c.got,names=[]
  if(!got||got.taken)return
  got.taken=true
  if(got.cash)Economy.earn(got.cash)
  for(const [k,n] of got.items){for(let i=0;i<n;i++)storeItem(k);names.push(kitNames[k]+(n>1?' ×'+n:''))}
  if(got.part){Gunsmith.give(...got.part);names.push(Gunsmith.label(got.part[1])+' for the '+Gunsmith.GUNS[got.part[0]])}
  if(got.gun!==undefined)names.unshift((gunTier[got.gun]>=5?tierNames[gunTier[got.gun]]+' ':'')+gunCards[got.gun].name)
  toast((got.title||'Crate')+'   /   '+[got.cash?'$'+got.cash:'',...names].filter(Boolean).join('   ·   '))
  c.onTaken?.(got)
 }

 // ---------- shooting the lock
 const bounds=new T.Box3(),lockAt=new V()
 function hit(ray,best){
  let out=null
  for(const c of all.values()){
   if(!c.g.visible||ray.distanceSqToPoint(c.g.position)>1.6)continue
   if(c.state==='locked'){
    c.lock.getWorldPosition(lockAt);lockAt.y-=.02
    const p=ray.intersectSphere(new T.Sphere(lockAt,.1),new V()),d=p?p.distanceTo(ray.origin):Infinity
    // The lock hangs on the front, so a shot through the box does not count.
    if(d<best&&local(c,ray.origin).z>c.D*.5){best=d;out={c,distance:d,lock:true}}
   }
   const a=c.a,q=new T.Ray(local(c,ray.origin),ray.direction.clone().applyAxisAngle(upAxis,-a))
   bounds.min.set(-c.W/2,0,-c.D/2);bounds.max.set(c.W/2,c.open>.3?c.h:c.H,c.D/2)
   const p=q.intersectBox(bounds,new V());if(!p)continue
   const d=p.distanceTo(q.origin)
   if(d<best-.02){best=d;const n=abs(abs(p.x)-c.W/2)<.01?new V(Math.sign(p.x),0,0):abs(abs(p.z)-c.D/2)<.01?new V(0,0,Math.sign(p.z)):new V(0,1,0);out={c,distance:d,lock:false,kind:'wood',n:n.applyAxisAngle(upAxis,a)}}
  }
  return out
 }
 function strike(h,point){
  if(!h.lock){leaveMark(h,point);return}
  breakLock(h.c,true)
 }
 function breakLock(c,mine,dir=null){
  if(c.state!=='locked')return
  c.state='shut';c.lock.visible=false
  const p=c.lock.getWorldPosition(new V()),out=new V(0,0,1).applyAxisAngle(upAxis,c.a)
  const o=c.lock.clone();o.visible=true;o.position.copy(p);o.quaternion.copy(c.lock.getWorldQuaternion(new T.Quaternion()));scene.add(o)
  // It pops off the staple, tumbling, and drops at the foot of the crate.
  loose.push({o,v:out.clone().multiplyScalar(rand(.7,1.1)).add(new V(rand(-.35,.35),rand(1.2,1.6),rand(-.35,.35))),w:new V(rand(-11,11),rand(-7,7),rand(-11,11)),age:0,rest:false})
  c.haspSwing=0
  for(let i=0;i<16;i++){
   const s=mesh(scene,bloodGeo,impactLight);s.position.copy(p);const r=rand(.1,.32);s.scale.set(r*.5,r*.5,r*2.4)
   const v=out.clone().multiplyScalar(rand(.6,3.4)).add(new V(rand(-2.4,2.4),rand(.2,3.2),rand(-2.4,2.4)));s.lookAt(p.clone().add(v));blood.push({obj:s,vel:v,life:rand(.16,.42)})
  }
  if(p.distanceTo(camera.position)<40){tone(3150,1180,.16,.3,0,0,'triangle');tone(1870,940,.13,.42,.012);noise(5200,.3,.1);noise(1400,.24,.16,.01)}
  c.jolt=.3
  if(mine){shake=.01;markHit();send({id:c.id,op:'lock'})}
 }
 function markHit(){hitMark(.2,'#ffcf69')}
 // A grenade beside the crate blows the lock too.
 function blast(p){for(const c of all.values())if(c.state==='locked'&&c.g.visible&&c.g.position.distanceTo(p)<2.6)breakLock(c,true)}

 // ---------- the prompt and the E key
 function prompt(){
  focus=null
  if(state!=='play'||play||carrying||traversal||collapse||restingAt||rolling||meleeFX||takedown||Skydive.cinema||Skydive.air||Arsenal.story())return
  let best=Lodges.score // someone to talk to, or a hatch, may be nearer
  if(fieldFocus)best=min(best,inReach(fieldFocus.position,2.95))
  if(nearItem)best=min(best,inReach(nearItem.g.position,2.6))
  for(const c of all.values()){
   if(!c.g.visible||c.state==='empty')continue
   const p=at(c,0,c.h+.05,0);if(p.distanceToSquared(camera.position)>9)continue
   const s=inReach(p,REACH+.35)*.82
   if(s<best){best=s;focus=c}
  }
  for(const q of mounts.values()){
   if(!q.o.visible||q.g.position.distanceToSquared(camera.position)>9)continue
   const s=inReach(q.g.position,REACH+.35)*.8
   if(s<best){best=s;focus=q}
  }
  if(!focus)return
  fieldFocus=nearItem=roomFocus=null
  if(focus.mount){$('pick').hidden=false;setText('interactKey',keyName('KeyE'));setText('pickName','Take the '+gunCards[focus.gun].name+'   /   off the wall');return}
  const c=focus,locked=c.state==='locked'
  $('pick').hidden=false;setText('interactKey',keyName(locked?'Mouse0':'KeyE'))
  setText('pickName',locked?(weapon===2&&!unarmed?'Shoot the lock off':'Locked   /   Shoot the lock off'):c.kind==='stash'?'Open hidden stash':c.kind==='cache'?'Open cache':'Open crate')
 }
 function use(){
  const c=focus
  if(!c||state!=='play')return false
  focus=null
  if(c.mount){takeDown(c);return true}
  if(c.state==='locked'){toast('Padlocked   /   Shoot the lock off');tone(310,180,.09,.1);noise(1900,.12,.06);c.jolt=.22;return true}
  begin(c);return true
 }

 // ---------- opening it, in first person. Times are seconds on the 60 fps grid.
 // One beat each, short enough to open dozens of crates in a run:
 //  0.00 step in and drop to a crouch, both hands rise from below the frame
 //  0.27 palms land on the lip (knock), the lid strains against the seal
 //  0.43 the seal cracks: pop, dust and straw out of the seam, the lid is thrown
 //  0.71 it falls past upright onto its hinge stop, bounces twice and settles
 //  0.85 a beat to see what is inside, then the hands go in
 //  1.25 the gun is up in the hands / ~1.45 the last item is in the pack
 const BEAT={kneel:.27,grab:.27,crack:.43,swing:.71,settle:.8,reach:.87,lift:1.25,gun:1.52,rise:1.5}
 const easeOut=u=>1-(1-clamp(u))**3,easeIn=u=>clamp(u)**3
 const OPEN=1.93
 // The lid, by time since the opening began. It lifts a hair and chatters
 // against the seal, is thrown fast, slows as it passes upright, falls onto
 // the stop and bounces back off it, smaller each time.
 function lidAt(t){
  const B=BEAT
  if(t<B.grab)return 0
  if(t<B.crack){const v=(t-B.grab)/(B.crack-B.grab),k=smooth(v);return .04*k*k+.008*k*(1-v)*sin(t*58)}
  if(t<B.swing){const u=(t-B.crack)/(B.swing-B.crack);return .04+(OPEN-.04)*(u+.42*sin(TAU*u)/TAU)}
  const v=t-B.swing;return OPEN-.19*abs(sin(v*PI/.14))*Math.exp(-v*10)
 }
 function begin(c){
  const p=player.root.position,q=local(c,p)
  // Stand on whichever long side is nearer and throw the lid away from it.
  c.side=q.z>=0?1:-1;poseLid(c)
  const spot=at(c,clamp(q.x,-c.W*.18,c.W*.18),0,c.side*(c.D/2+.5))
  ;[spot.x,spot.z]=wallSlide(spot.x,p.y,spot.z,.235,1.6);spot.y=stairY(spot.x,spot.z,p.y)
  const half=c.state==='ajar'
  const aim=at(c,0,c.h*.75,-c.side*.05).sub(spot.clone().setY(spot.y+1.12))
  holsterToken();sanitize();reload=zoom=inspection=0;player.vel.set(0,0,0);jump=up=0;stride.slide=stride.waiting=0;stride.low=false
  play={c,ajar:half,t:half?BEAT.swing+.05:0,from:p.clone(),spot,yaw0:yaw,pitch0:pitch,yaw1:Math.atan2(-aim.x,-aim.z),pitch1:Math.atan2(aim.y,hypot(aim.x,aim.z)),eye:camera.position.y-p.y,done:new Set(),round,hp:player.hp,fov:camera.fov}
  play.turn=Math.atan2(sin(play.yaw1-yaw),cos(play.yaw1-yaw))
  roll(c);if(c.gunModel)c.gunModel.rotation.y=c.side*PI/2+.07 // muzzle to the left of whoever opens it
  // Small things go into the pack one after another; the last one lands on the take.
  const n=c.things.filter(o=>!o.gun).length
  play.take=gunFind()?BEAT.lift:BEAT.reach+.05*max(0,min(n,7)-1)+.26
  play.end=gunFind()?BEAT.gun:max(BEAT.rise,play.take+.14)
  player.root.visible=player.shadow.visible=false // the camera leans past your own chest
 }
 const once=(k,when,fn)=>{if(play.t>=when&&!play.done.has(k)){play.done.add(k);fn()}}
 const gunFind=()=>play.c.got.gun!==undefined
 function step1(dt){
  const s=play,c=s.c,B=BEAT
  if(s.round!==round||player.hp<=0||!c.live){finish();return}
  s.t+=dt;const t=s.t,end=s.end
  // Someone in a hurry, or under fire, can break away once the lid is up.
  if(t>B.settle&&['KeyW','KeyA','KeyS','KeyD','Space','Mouse0'].some(k=>keys.has(k))){takeAll();finish();return}
  const near=smooth(t/B.kneel),away=smooth((t-(end-.3))/.3),p=player.root.position
  p.lerpVectors(s.from,s.spot,easeOut(t/B.kneel));p.y=stairY(p.x,p.z,s.spot.y)
  player.vel.set(0,0,0)
  // Camera: lean in as the hands reach, sit back against the strain, a kick
  // up with the lid, a thump when it lands, then push in and look down at
  // what is inside, and stand.
  const reachIn=smooth((t-.05)/(B.grab-.05))*(1-smooth((t-B.grab)/.12))
  const strain=smooth((t-B.grab)/(B.crack-B.grab))*(1-smooth((t-B.crack)/.07))
  const dt0=t-B.crack,pop=dt0>0?(1-Math.exp(-dt0*34))*Math.exp(-dt0*7):0
  const dt1=t-B.swing,slam=dt1>0?sin(min(PI,dt1*PI/.09))*Math.exp(-dt1*9):0
  const look=smooth((t-B.swing+.1)/.32)*(1-smooth((t-B.lift-.02)/.36))
  yaw=s.yaw0+s.turn*easeOut(t/B.kneel)
  pitch=mix(s.pitch0,s.pitch1+.035*strain+.09*pop-.035*slam-.1*look,near)*(1-away)+away*-.08
  const eyes=mix(mix(s.eye,1.1,near),1.645,away),f=new V(-sin(yaw),0,-cos(yaw))
  camera.position.copy(p).addScaledVector(f,(.05*reachIn-.035*strain+.13*look)*(1-away));camera.position.y+=eyes-.03*strain-.02*slam-.06*look
  player.root.rotation.y=yaw;stance=mix(1,.72,near*(1-away));animateActor(player,dt,0)
  const tremor=strain*.003
  camera.rotation.set(pitch+tremor*sin(t*61)+shake*(rnd()-.5),yaw+tremor*cos(t*47),(-.018*strain+.012*pop+.03*look)*(1-away),'YXZ')
  camera.fov=mix(camera.fov,s.fov-4*near*(1-away)-4*look,1-Math.exp(-dt*10));camera.updateProjectionMatrix()
  if(c.state!=='ajar'){
   c.open=lidAt(t);poseLid(c)
   // The broken hasp is flipped up off the staple as the hands arrive.
   if(c.hasp.visible){const k=clamp((t-.08)/.17);c.hasp.rotation.x=-1.5*(k<1?easeOut(k)*(1+.12*sin(k*PI)):1)}
  }
  // Foley, on the contacts.
  once('rustle',0,()=>{noise(740,.1,.18);noise(2100,.04,.1,.05)})
  once('hands',B.grab-.015,()=>{tone(190,96,.09,.06);noise(820,.13,.05);noise(380,.08,.07,.03)})
  once('creak',B.grab+.04,()=>{for(let i=0;i<4;i++)tone(205+i*17,168+i*21,.04,.07,i*.034,0,'sawtooth')})
  once('crack',B.crack,()=>{c.state=c.state==='ajar'?'ajar':'opening';send({id:c.id,op:'open'});if(s.ajar)return;noise(2600,.32,.05);noise(560,.34,.14,.005);tone(150,70,.17,.12);noise(3400,.07,.32,.05);shake=.012;seam(c,10,10)})
  once('hinge',B.crack+.08,()=>{if(s.ajar)return;tone(340,205,.035,.2,0,0,'sawtooth');tone(355,225,.02,.16,.03,0,'sawtooth')})
  once('bang',B.swing,()=>{if(s.ajar)return;noise(260,.46,.2);noise(1300,.15,.07,.005);tone(98,44,.3,.22);shake=.018;puff(c,5,true)})
  once('knock',B.swing+.14,()=>{if(s.ajar)return;tone(128,62,.11,.09);noise(720,.11,.05)})
  once('tick',B.swing+.27,()=>{if(s.ajar)return;noise(900,.05,.03)})
  once('sting',B.swing+.07,()=>{if(c.glow>.4){tone(523,523,.04,.5);tone(784,784,.04,.6,.09);tone(1046,1046,.035,.8,.18)}})
  const open=smooth((t-B.crack)/.25),flare=1+.9*Math.exp(-max(0,t-B.swing)*5)*smooth((t-B.swing)/.05)
  c.shine.visible=open>0&&!!c.got&&!c.got.taken;c.shine.material.opacity=min(1,c.glow*open*flare*(.85+.15*sin(t*7)))*(1-smooth((t-s.take+.1)/.4))
  once('reach',B.reach-.1,()=>{noise(2600,.1,.14);noise(900,.08,.18,.04)})
  // Small things hop into the pack, one after another; the gun comes up into the hands.
  const cam=camera.position,pack=cam.clone().addScaledVector(f,.22);pack.y-=.5
  let n=0
  for(const q of c.things){
   q.home??={p:q.o.position.clone(),s:q.o.scale.x}
   if(q.gun)continue
   const u=clamp((t-B.reach-n*.05)/.26);n++
   if(u<=0)continue
   const goal=c.inside.worldToLocal(pack.clone()),k=easeIn(u)*.45+smooth(u)*.55
   q.o.position.lerpVectors(q.home.p,goal,k);q.o.position.y+=.2*sin(PI*min(1,u*1.15));q.o.scale.setScalar(q.home.s*(1-.8*easeIn(u)));q.o.rotation.y+=dt*6;q.o.visible=u<1
   if(!s.done.has('item'+n)&&u>.05){s.done.add('item'+n);tone(560+60*n,780+70*n,.045,.07);noise(1700,.06,.06)}
  }
  if(c.gunModel&&c.gunModel.parent){
   const q=c.things.find(o=>o.gun),u=clamp((t-B.reach-.08)/(B.lift-B.reach-.08)),k=easeOut(u)*.6+smooth(u)*.4
   s.gunFrom??={p:q.o.getWorldPosition(new V()),q:q.o.getWorldQuaternion(new T.Quaternion())}
   const goal=new V(.07,-.17,-.6).applyQuaternion(camera.quaternion).add(cam),turn=camera.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.43,1.15,-.35,'YXZ'))).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,0,-PI/2)))
   const w=s.gunFrom.p.clone().lerp(goal,k);w.y+=.09*sin(PI*k)
   q.o.position.copy(c.inside.worldToLocal(w));q.o.quaternion.copy(c.inside.getWorldQuaternion(new T.Quaternion()).invert()).multiply(s.gunFrom.q.clone().slerp(turn,k))
   once('grip',B.reach+.08,()=>{noise(3600,.1,.04);tone(880,610,.04,.05)})
  }
  once('take',s.take,()=>takeAll())
  if(t>=end)finish()
 }
 function takeAll(){
  const c=play.c,got=c.got
  if(got.taken){return}
  collect(c)
  for(const q of c.things)q.o.visible=false
  if(got.gun!==undefined){const i=got.gun;Arsenal.give(i);handGun(i,Arsenal.foundTitle(i))}
 }
 // Straight into the hands, held up to look at.
 function handGun(i,title){
  if(weapon!==2||unarmed){unarmed=false;weapon=2}
  propStock[propIndex]=ammo;propIndex=i;ammo=propStock[i]=propCapacity[i];compactActive=i!==0;$('fieldKeys').dataset.active=propNames[i]
  swap=0;inspection=2.2;inspectWeight=.75;clack();Arsenal.showCard(i,title)
 }
 function finish(){
  if(!play)return
  const c=play.c
  if(c.got?.taken){c.state='empty';c.open=OPEN;poseLid(c);c.shine.visible=false}
  else if(c.state==='opening'||play.t>BEAT.crack){c.state='ajar';c.open=OPEN;poseLid(c)}
  if(player.hp>0){pitch=clamp(pitch,-.5,.3);stance=1;player.root.visible=player.shadow.visible=true}
  camera.fov=play.fov;camera.updateProjectionMatrix()
  play=null
 }
 // Both hands come up from below the frame and land on the lip, strain, throw
 // the lid and let go (the right hand a frame or two behind the left), then
 // go in for the loot.
 function hands(dt){
  if(!play)return
  const {c,t}=play,B=BEAT,gun=gunFind(),end=play.end,shown=gun&&t>=B.lift
  stowHands(shown?0:smooth(t/.18)*(1-(gun?0:smooth((t-(end-.24))/.24))))
  if(shown)return
  if(viewRig.visible){const w=smooth(t/.18);viewRig.position.y-=.5*w;viewRig.rotation.x-=.5*w;if(w>.99)viewRig.visible=false;for(const h of viewHands)if(w>.12)h.arm.visible=false}
  camera.updateMatrixWorld(true);c.g.updateMatrixWorld(true)
  const lens=Math.tan(handCam.fov*PI/360)/Math.tan(camera.fov*PI/360),ajar=play.ajar
  const strain=smooth((t-B.grab)/(B.crack-B.grab))*(1-smooth((t-B.crack)/.07))
  for(const {side,palm,arm} of braceHands){
   const u=t-(side>0?.035:0) // overlap: the right hand trails
   const up=ajar?0:easeOut((u-.03)/(B.grab-.03)),release=smooth((u-B.crack-.05)/.11),hold=up*(1-release)
   const digIn=smooth((u-B.reach+.12)/.16),digOut=smooth((u-(gun?B.lift-.04:play.take-.12))/.22),dig=digIn*(1-digOut)
   const w=max(hold,dig);if(w<.02)continue
   // braceHands are stored by side, right is positive on the screen.
   const grip=c.lid.localToWorld(new V(side*c.side*.24,.0,c.side*(c.D+.03)))
   const inside=c.inside.localToWorld(new V(side*c.side*(gun?.2:.15),.13-.07*smooth((u-B.reach+.02)/.1),c.side*.06))
   if(gun&&u>B.reach)inside.lerp(c.gunModel.getWorldPosition(new V()).addScaledVector(new V(1,0,0).applyQuaternion(camera.quaternion),side*.14),smooth((u-B.reach)/.1))
   const a=grip.applyMatrix4(camera.matrixWorldInverse),b=inside.applyMatrix4(camera.matrixWorldInverse)
   const goal=a.lerp(b,hold+dig>0?dig/(hold+dig):1),raw=-goal.z
   if(raw<.05)continue
   goal.multiplyScalar(clamp(raw,.25,.62)/raw);goal.x*=lens;goal.y*=lens
   // Without a gun the hands pull back out with what they took.
   if(!gun){const pull=smooth((u-B.reach-.04)/.24);goal.lerp(new V(side*.2,-.5,-.38),pull*.7)}
   const lift=hold>dig
   // From below the frame, on a slight arc, and back down there.
   palm.position.set(side*.3,-.82,-.4).lerp(goal,w);palm.position.y+=.05*sin(PI*up)*(1-release)
   if(lift){palm.position.y-=.03-.012*strain+.006*strain*sin(t*57+side);palm.position.z+=.015*strain}
   palm.rotation.set((lift?-.5-.14*strain+.3*smooth((u-B.crack)/.12):-1.5)+.1*(1-w),side*(lift?.16:.34),-.2*side,'YXZ')
   const m=palm.children[0].morphTargetInfluences,shut=lift?smooth((u-B.grab+.05)/.08)*(1-smooth((u-B.crack-.08)/.1)):smooth((u-B.reach+.02)/.08)
   m[0]=.55*(1-shut);m[1]=.1;m[2]=.3*(1-shut)
   palm.visible=arm.visible=true;tether(arm,palm.position,new V(side*.39,-.5,-.04))
  }
 }
 // Dust off the lid. With `seal`, it blows out along the seam at your side.
 function puff(c,n,seal=false){
  for(let i=0;i<n;i++){const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xcdb98f,transparent:true,depthWrite:false,opacity:.16}));scene.add(s)
   const x=rand(-c.W/2,c.W/2),z=seal?c.side*c.D/2:rand(-c.D/2,c.D/2),out=new V(0,0,seal?c.side*rand(.3,.8):0).applyAxisAngle(upAxis,c.a)
   s.position.copy(at(c,x,c.h+rand(0,.06),z));steam.push({s,time:rand(0,.15),v:out.add(new V(rand(-.4,.4),rand(.15,.6),rand(-.4,.4)))})}
 }
 // The seal giving: a burst of dust and straw out of the front seam.
 const chaff=[]
 let strawGeo=null,strawMat=null
 function seam(c,dust,straw){
  puff(c,dust,true)
  strawGeo??=new T.PlaneGeometry(.045,.0045);strawMat??=std(0x9a7a3e,{roughness:1,side:T.DoubleSide})
  for(let i=0;i<straw;i++){
   const o=new T.Mesh(strawGeo,strawMat),x=rand(-c.W*.45,c.W*.45);o.position.copy(at(c,x,c.h+.01,c.side*(c.D/2+.01)));o.rotation.set(rand(0,TAU),rand(0,TAU),rand(0,TAU));scene.add(o)
   const v=new V(x*.6,rand(.7,1.5),c.side*rand(.3,.9)).applyAxisAngle(upAxis,c.a)
   chaff.push({o,v,w:new V(rand(-16,16),rand(-16,16),rand(-16,16)),age:0,life:rand(.8,1.3)})
  }
 }
 function stepChaff(dt){
  for(let i=chaff.length-1;i>=0;i--){
   const q=chaff[i];q.age+=dt
   if(q.age>q.life){scene.remove(q.o);chaff.splice(i,1);continue}
   q.v.multiplyScalar(Math.exp(-dt*2.6));q.v.y-=4.2*dt;q.o.position.addScaledVector(q.v,dt)
   const y=solidY(q.o.position.x,q.o.position.z)+.005
   if(q.o.position.y<y){q.o.position.y=y;q.v.set(0,0,0);q.w.set(0,0,0)}
   q.o.rotateX(q.w.x*dt);q.o.rotateZ(q.w.z*dt);q.o.scale.setScalar(1-smooth((q.age-q.life+.25)/.25))
  }
 }

 // ---------- per frame, play or not
 function step(dt){
  if(!stashes.length&&Warcamps.sites)buildStashes() // in the menu, before any run or story mission
  if(state!=='play')return
  for(const c of all.values()){
   c.g.visible=c.g.position.distanceToSquared(camera.position)<(c.kind==='drop'?150:62)**2&&!Arsenal.story()&&!c.gone
   if(!c.g.visible)continue
   if(c.jolt>0){c.jolt=max(0,c.jolt-dt);c.lock.rotation.z=c.hasp.rotation.z=.5*sin(c.jolt*70)*c.jolt;}
   // With the lock gone the hasp is kicked off the staple and swings loose.
   if(c.haspSwing!==undefined&&play?.c!==c){c.haspSwing+=dt;const k=c.haspSwing;c.hasp.rotation.x=-.8*sin(k*12.5)*Math.exp(-k*4.2);if(k>1.6){c.hasp.rotation.x=0;delete c.haspSwing}}
   // A partner opened it: the lid goes up here too, and the loot is still yours.
   if(c.remote!==undefined){c.remote+=dt;const done=c.remote>=BEAT.swing-BEAT.crack+.45;c.open=done?OPEN:lidAt(BEAT.crack+c.remote);poseLid(c);c.shine.visible=true;c.shine.material.opacity=c.glow*smooth(c.remote/.4);if(done)delete c.remote}
   if(c.state==='ajar'&&!play&&c.got&&!c.got.taken){c.shine.visible=true;c.shine.material.opacity=c.glow*(.75+.25*sin(elapsed*3))}
   if(c.glint){const d=c.g.position.distanceTo(camera.position);c.glint.material.opacity=c.state==='empty'?0:(1-smooth((d-9)/6))*smooth((d-1.6)/1.2)*max(0,sin(elapsed*1.9+c.x))**14*.9}
  }
  for(const q of mounts.values()){
   const near=q.g.position.distanceToSquared(camera.position)<62**2&&!Arsenal.story()
   q.g.visible=near;q.o.visible=near&&!Arsenal.has(q.gun)
   if(q.o.visible){const d=q.g.position.distanceTo(camera.position);q.glint.material.opacity=(1-smooth((d-7)/5))*smooth((d-1.2)/1)*max(0,sin(elapsed*1.7+q.x))**12*.8}else q.glint.material.opacity=0
  }
  for(let i=loose.length-1;i>=0;i--){
   const q=loose[i];q.age+=dt
   if(q.age>26){scene.remove(q.o);loose.splice(i,1);continue}
   // Come to rest: a short skid and it rolls over onto its back, no snap.
   if(q.rest){if(q.settle<1){q.settle=min(1,q.settle+dt/.2);q.v.multiplyScalar(Math.exp(-dt*9));q.o.position.x+=q.v.x*dt;q.o.position.z+=q.v.z*dt;q.o.quaternion.slerpQuaternions(q.q0,q.q1,easeOut(q.settle))}continue}
   q.v.y-=9.8*dt;q.o.position.addScaledVector(q.v,dt);q.o.rotateX(q.w.x*dt);q.o.rotateY(q.w.y*dt);q.o.rotateZ(q.w.z*dt)
   const y=solidY(q.o.position.x,q.o.position.z)+.022
   if(q.o.position.y<y){
    q.o.position.y=y;const hitV=abs(q.v.y),near=q.o.position.distanceTo(camera.position)<18
    if(hitV<.8){q.rest=true;q.settle=0;q.v.y=0;q.q0=q.o.quaternion.clone();const e=new T.Euler().setFromQuaternion(q.q0,'YXZ');q.q1=new T.Quaternion().setFromEuler(new T.Euler(-PI/2,e.y+e.z,0,'YXZ'));if(near)noise(2600,.03,.06)}
    else{q.v.y*=-.38;q.v.x*=.62;q.v.z*=.62;q.w.multiplyScalar(.55).add(new V(rand(-3,3),rand(-3,3),rand(-3,3)));q.hits=(q.hits||0)+1
     // Brass on the ground: a bright clink, then a duller tick each time.
     if(near){const k=min(1,hitV/3.2);tone(2300+300*k,1500,.02+.04*k,.08);tone(430,300,.02+.03*k,.04);noise(3300,.03+.05*k,.04)}}}
  }
  stepChaff(dt)
 }

 // ---------- stashes: nine small chests hidden off the paths
 const NOOK=1.15,rawReserved=reserved
 let spots=null,stashes=[],plan=[]
 function findSpots(){
  if(spots)return spots
  spots=[] // set first: ground checks below ask `reserved` too
  let s=90417;const r=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
  const keep=[...(Warcamps.sites||[]),...Helidrop.zones]
  const found=[]
  for(let i=0;i<9000&&found.length<9;i++){
   const x=-152+304*r(),z=-152+304*r()
   if(hypot(x,z)<46||x<-40&&z>-34&&z<164||inVillage(x,z,16)||bank(x,z)<2.6||rawReserved(x,z,2.2)||lotRoad(x,z)<4||highlandTrail(x,z)<3.2||highlandClear(x,z))continue
   if(keep.some(c=>hypot(c.x-x,c.z-z)<19)||frontierSites.some(c=>hypot(c.x-x,c.z-z)<13)||found.some(c=>hypot(c.x-x,c.z-z)<42))continue
   const h=ground(x,z);if(h<.5||[0,1,2,3].some(k=>abs(ground(x+.8*cos(k*PI/2),z+.8*sin(k*PI/2))-h)>.26))continue
   found.push({x,z,a:r()*TAU})
  }
  return spots=found
 }
 reserved=function(x,z,r=0){
  if(rawReserved(x,z,r))return true
  if(!spots)findSpots()
  for(const c of spots)if(abs(x-c.x)<NOOK+r&&abs(z-c.z)<NOOK+r&&hypot(x-c.x,z-c.z)<NOOK+r)return true
  return false
 }
 function buildStashes(){
  const m=materials()
  for(const [i,q] of findSpots().entries()){
   const y=skinY(q.x,q.z)-.13,c=add('s'+i,'stash',q.x,y,q.z,q.a,{loot:()=>stashLoot(plan[i])})
   // The only sign of it: a stake with a strip of red cloth, and a glint up close.
   const g=group(scene,0,0,0),e=at(c,c.W*.85,0,-c.D*.6);e.y=skinY(e.x,e.z)
   line2(g,m.stashPlain,e.clone().add(new V(0,-.1,0)),e.clone().add(new V(.05,.62,.03)),.022)
   const tag=mesh(g,new T.PlaneGeometry(.07,.2,1,4),m.cloth,e.x+.075,e.y+.5,e.z+.03);tag.rotation.y=q.a
   const stone=std(0x6f6c60,{roughness:1});for(let k=0;k<5;k++){const a=q.a+k*1.3,p=new V(q.x+(.72+.08*(k%3))*cos(a),0,q.z+(.72+.08*(k%2))*sin(a));const o=mesh(g,new T.DodecahedronGeometry(.1+.035*(k%3)),stone,p.x,skinY(p.x,p.z)+.03,p.z);o.scale.y=.6;o.rotation.y=k}
   g.traverse(o=>{if(o.isMesh)o.castShadow=true});c.sign=g
   c.glint=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff0c0,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0}));c.glint.scale.setScalar(.34);c.glint.position.copy(at(c,.1,c.H+.06,0));scene.add(c.glint)
   stashes.push(c)
  }
  if(!plan.length)deal()
 }
 function line2(g,mat,a,b,r){const o=tube(g,mat,a,b,r,r*.7);return o}
 // One stash in nine holds Midas. What the other eight hold is rolled when you
 // open them: a gun about half the time, otherwise valuables, a part or kit.
 function deal(){
  const kinds=['midas',...Array(8).fill('roll')]
  for(let i=kinds.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]]}
  plan=kinds
 }
 // ---------- random guns
 // How likely each rarity is, by where you are looking: Standard, Uncommon,
 // Rare, Camp special, One of a kind (Midas, stashes only), Legendary, Mythic.
 // A rarity's share is split between the guns of it you do not have yet; once
 // you have them all, that share goes to the others.
 const ODDS={
  crate:[34,28,18,8,0,3.2,.8],   // bandit crate in a camp's yard
  arms:[12,20,26,14,0,9,3],      // arms crate in the boss's tent
  drop:[14,22,24,12,0,10,3.5],   // supply drop
  stash:[8,14,22,14,0,15,7],     // hidden stash
  cache:[20,26,22,10,0,7,2.5],   // a cache, in town or in a lodge
  lodge:[26,28,20,8,0,5,1.4],    // lodge gun crate and armory
  box:[30,30,18,6,0,2.6,.6]      // any other box you open
 }
 const GUN_CHANCE={crate:.6,arms:1,drop:.6,stash:.5,cache:.35,lodge:1,box:.08}
 function rollGun(where='box',chance=1){
  if(Math.random()>=chance)return undefined
  const odds=ODDS[where]||ODDS.box,left=gunIds.filter(i=>i&&i!==10&&!Arsenal.has(i))
  let total=0;const w=left.map(i=>{const t=gunTier[i],same=left.filter(j=>gunTier[j]===t).length;const v=(odds[t]||0)/same;total+=v;return v})
  if(!total)return undefined
  let r=Math.random()*total
  for(const [k,i] of left.entries()){r-=w[k];if(r<0)return i}
  return left[left.length-1]
 }
 const pick=l=>l[Math.floor(Math.random()*l.length)]
 const odd=(a,b)=>Math.round(a+(b-a)*Math.random())
 function sparePart(){
  // A part for a gun you own, or a tune-up once every part is bought.
  const opts=Gunsmith.spare(Arsenal.has)
  return opts.length?pick(opts):undefined
 }
 const VALUABLES=['goldbar','idol','pearls','ruby','mask','watch','lighter']
 const KIT=['armor','trauma','adrenaline','aid','ration','water','can']
 function stashLoot(kind){
  const base={title:'Hidden stash',rare:true,cash:odd(60,140),items:[]}
  if(kind==='midas')return {...base,gun:10,items:[['goldbar',1]]}
  if(kind==='roll'){
   const g=rollGun('stash',GUN_CHANCE.stash)
   if(g!==undefined)return {...base,gun:g,items:Math.random()<.5?[[pick(VALUABLES),1]]:[]}
   kind=pick(['gold','idol','pearls','parts','kit','gold','pearls'])
  }
  if(kind==='gun'){const g=rollGun('stash');return g!==undefined?{...base,gun:g}:{...base,items:[['goldbar',1],['pearls',1]]}}
  if(kind==='gold')return {...base,items:[['goldbar',odd(1,2)],...(Math.random()<.4?[[pick(VALUABLES),1]]:[])]}
  if(kind==='idol')return {...base,items:[['idol',1],[pick(['watch','lighter','ruby']),1]]}
  if(kind==='pearls')return {...base,items:[['pearls',1],[pick(['lighter','watch','mask']),odd(1,2)]]}
  if(kind==='parts'){const p=sparePart();return {...base,part:p,items:p?[[pick(KIT),1]]:[['idol',1]]}}
  return {...base,items:[['armor',1],['trauma',odd(1,2)],[pick(['adrenaline','aid','ration']),2]]}
 }
 // Every camp crate is rolled when it is first opened, and again after the
 // camp restocks. Arms crates always hold a gun while you are missing any.
 // Each camp's own gun is not in a crate: it hangs on the wall (see mount).
 function campLoot(i,arms){
  const base={title:arms?'Arms crate':'Bandit crate',cash:odd(50,130),items:[]}
  if(arms){
   const g=rollGun('arms',GUN_CHANCE.arms)
   return g!==undefined?{...base,gun:g,part:Math.random()<.3?sparePart():undefined}:{...base,cash:odd(160,280),part:sparePart(),items:[[pick(['armor','trauma']),1]]}
  }
  const g=rollGun('crate',GUN_CHANCE.crate)
  return {...base,gun:g,part:g===undefined&&Math.random()<.25?sparePart():undefined,items:[[pick(['aid','can','ration','water','fruit']),odd(1,2)],...(g===undefined?[[pick(['watch','armor','lighter','trauma']),1]]:[])]}
 }
 function dropLoot(){
  const g=rollGun('drop',GUN_CHANCE.drop)
  return {title:'Supply drop',cash:odd(120,260),gun:g,part:g===undefined&&Math.random()<.6?sparePart():undefined,items:[['aid',2],[Math.random()<.5?'ration':'can',1],['water',1],...(Math.random()<.6?[['armor',1]]:[])]}
 }

 // ---------- a camp's own gun, hanging on the wall of the boss's tent
 // Two pegs on a plank. It is there until you own that gun; in co-op each of
 // you takes your own. Nothing to save: owning the gun is the record.
 const mounts=new Map()
 function mount(id,gun,x,y,z,angle){
  const m=materials(),g=group(scene,x,y,z);g.rotation.y=angle
  // Turned side-on, the gun's length runs along the plank, muzzle to the left.
  // Its bore line sits on two hooks: one under the handguard, one at the wrist of the stock.
  const o=Arsenal.worldModel(gun);o.rotation.y=PI/2
  const b=new T.Box3().setFromObject(o),mid=(b.min.x+b.max.x)/2,low=gunHold[gun]?.long?0:-.02
  o.position.set(-mid,-low,.03);g.add(o)
  box(g,m.armsPlain,0,-.02,-.035,1.3,.3,.03,.004)
  for(const hx of [-.28-mid,.24-mid]){mesh(g,new T.CylinderGeometry(.011,.014,.11,8).rotateX(PI/2),m.steel,hx,-.014,.025);box(g,m.steel,hx,.004,.074,.02,.03,.012,.004)}
  g.traverse(n=>{if(n.isMesh)n.castShadow=true})
  const glint=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffe2a8,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0}));glint.scale.setScalar(.3);glint.position.set(-.2,.05,.08);g.add(glint)
  const q={id,gun,g,o,glint,x,y,z,a:angle,mount:true};mounts.set(id,q);return q
 }
 function takeDown(q){
  if(Arsenal.has(q.gun)||!Arsenal.give(q.gun))return
  q.o.visible=false;noise(900,.1,.09)
  handGun(q.gun,'Off the wall')
  toast(gunCards[q.gun].name+'   /   taken off the wall')
 }

 // ---------- two players
 function send(m){if(basin?.duo)sendBasin({t:'crate',...m})}
 function message(m){
  if(m?.t!=='crate')return false
  const c=typeof m.id==='string'?all.get(m.id):null
  if(m.op==='stock'&&basin?.guest&&Number.isInteger(m.site)){restock(m.site);return true}
  if(!c||c.id[0]==='d')return true
  if(m.op==='lock')breakLock(c,false)
  else if(m.op==='open'&&['locked','shut'].includes(c.state)&&play?.c!==c){if(c.state==='locked')breakLock(c,false);roll(c);c.state='ajar';c.hasp.visible=false;c.remote=0}
  return true
 }
 function restock(i){for(const c of all.values())if(c.camp===i)stock(c,true)}

 // ---------- new runs and saves
 function reset(){
  if(play){play=null;player.root.visible=player.shadow.visible=true}
  for(const q of loose)scene.remove(q.o);loose.length=0
  for(const q of chaff)scene.remove(q.o);chaff.length=0
  for(const c of [...all.values()])if(c.camp!==undefined||c.kind==='stash')stock(c,c.camp!==undefined)
  if(stashes.length)deal()
 }
 const save=()=>({plan,done:[...all.values()].filter(c=>c.camp!==undefined||c.kind==='stash').filter(c=>c.state!=='locked'&&(c.state!=='shut'||c.camp!==undefined)).map(c=>[c.id,c.state==='empty'||c.got?.taken?2:c.state==='shut'?0:1])})
 function load(d){
  if(!stashes.length){buildStashes()}
  if(Array.isArray(d?.plan)&&d.plan.length===9&&d.plan.every(k=>typeof k==='string'))plan=d.plan.slice()
  for(const row of Array.isArray(d?.done)?d.done:[]){
   const c=all.get(row?.[0]);if(!c)continue
   stock(c,false);if(row[1]===2){c.state='empty';c.got={taken:true,items:[]};c.open=1.93;poseLid(c)}
  }
 }
 {const s=saveWorldExtras,l=restoreWorldExtras
  saveWorldExtras=function(){const d=s();if(d)d.crates=save();return d}
  restoreWorldExtras=function(d){l(d);if(d?.crates)load(d.crates)}}
 // A crate somebody already emptied, as a save remembers it.
 function drained(c){c.state='empty';c.got={taken:true,items:[]};c.open=1.93;poseLid(c);c.shine.visible=false}
 return {sparePart,drained,mount,mounts,rollGun,add,remove,stock,restock,hit,strike,blast,prompt,use,begin,play:step1,hands,step,reset,message,send,campLoot,dropLoot,stashLoot,breakLock,model,BEAT,
  get busy(){return !!play},get all(){return all},get stashes(){return stashes},get plan(){return plan},
  inspect(){return [...all.values()].map(c=>[c.id,c.kind,c.state,+c.x.toFixed(1),+c.z.toFixed(1),c.got?.gun])}}
})()
function hitMark(time,ink){hit=time;$('mark').style.color=ink}
