// 2.26: what the two big PvP maps (Meridian and Drydock) are made with. All of
// the patterns are drawn here from a fixed seed and are original; everything
// scanned was already in the game.
// Broken stone: a block cut by a few random planes, so it has flat faces and
// sharp corners, not a ball's.
const brokenStone=(()=>{const made=[];return n=>{const k=n%5;if(made[k])return made[k];let q=k*7919+13;const r=()=>(q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296
 const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,cuts=[];for(let i=0;i<9;i++){const y=1-2*(i+.5)/9,s=sqrt(1-y*y),a=i*2.4+r()*1.2;cuts.push([s*cos(a),y,s*sin(a),.55+.28*r()])}
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);for(const [a,b,c,d] of cuts){const v=x*a+y*b+z*c-d;if(v>0){x-=a*v;y-=b*v;z-=c*v}}p.setXYZ(i,x*1.25,y,z*1.05)}
 g.computeVertexNormals();return made[k]=g}})()
const GrandKit=(()=>{
 let done=false,q=90217
 const r=()=>(q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296
 // A drawn picture as a repeating texture.
 const tex=(w,h,draw,aniso=8)=>{const t=canvasTex(w,h,draw);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t}
 // A height picture (white is high) turned into a normal map, so joints, rivets
 // and seams catch the light.
 function relief(w,h,draw,k=2.2){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#808080';g.fillRect(0,0,w,h);draw(g,w,h)
  const im=g.getImageData(0,0,w,h),s=im.data,H=new Float32Array(w*h);for(let i=0;i<w*h;i++)H[i]=s[i*4]/255
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,dx=(H[y*w+(x+1)%w]-H[y*w+(x+w-1)%w])*k,dy=(H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x])*k,l=1/Math.sqrt(dx*dx+dy*dy+1);s[i*4]=(-dx*l*.5+.5)*255;s[i*4+1]=(dy*l*.5+.5)*255;s[i*4+2]=(l*.5+.5)*255;s[i*4+3]=255}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
 const grey=(w,h,draw)=>{const t=tex(w,h,draw,4);t.colorSpace=T.NoColorSpace;return t}
 const speck=(c,W,H,n,cols,a0,a1,s0,s1)=>{for(let i=0;i<n;i++){c.globalAlpha=a0+(a1-a0)*r();c.fillStyle=cols[i%cols.length];const s=s0+(s1-s0)*r()**2;c.beginPath();c.ellipse(r()*W,r()*H,s,s*(.35+.65*r()),r()*PI,0,TAU);c.fill()}c.globalAlpha=1}
 // Soft blots that wrap round the picture's edges, so no seam shows.
 const blots=(c,W,H,n,rgb,a,s0,s1)=>{for(let i=0;i<n;i++){const x=r()*W,y=r()*H,s=s0+(s1-s0)*r();for(const X of [x-W,x,x+W])for(const Y of [y-H,y,y+H]){if(X<-s||Y<-s||X>W+s||Y>H+s)continue;const g=c.createRadialGradient(X,Y,0,X,Y,s);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.fillRect(X-s,Y-s,s*2,s*2)}}}
 const veins=(c,x0,y0,w,h,col,n,wide)=>{c.save();c.beginPath();c.rect(x0,y0,w,h);c.clip();c.strokeStyle=col;for(let k=0;k<n;k++){let x=x0+r()*w,y=y0+r()*h,a=r()*TAU;c.globalAlpha=.12+.4*r();c.lineWidth=wide*(.3+r());c.beginPath();c.moveTo(x,y);for(let i=0;i<34;i++){a+=(r()-.5)*.8;x+=Math.cos(a)*w*.04;y+=Math.sin(a)*w*.04;c.lineTo(x,y)}c.stroke()}c.restore();c.globalAlpha=1}
 const cracks=(c,W,H,n,col='#1a1510',wide=1.6)=>{c.strokeStyle=col;for(let k=0;k<n;k++){let x=r()*W,y=r()*H,a=r()*TAU;c.globalAlpha=.75;c.lineWidth=wide;c.beginPath();c.moveTo(x,y);for(let i=0;i<30;i++){a+=(r()-.5)*1.1;x+=Math.cos(a)*W*.018;y+=Math.sin(a)*W*.018;c.lineTo(x,y)}c.stroke()}c.globalAlpha=1}

 function materials(M){
  if(done)return M;done=true
  const kinds=BuildFinish.kinds
  Object.assign(kinds,{grand_plaster:{a:[.55,.6,.04,.55],edge:.5,bare:0x9a7c62},grand_marble:{a:[.3,0,0,.3],edge:.4,bare:0xe9e2d2},grand_wood:{a:[.35,.2,0,.12],edge:.55,bare:0xa17a50},grand_paper:{a:[.5,.55,0,.3],edge:0,bare:0},
   grand_tile:{a:[.5,.55,.1,.75],edge:.3,bare:0xdcd6c6},dock_hull:{curved:true,a:[.1,.7,.26,.03],edge:.55,bare:0x8b8174},dock_plate:{a:[.35,.3,.6,.04],edge:.45,bare:0x9a958c},dock_wall:{a:[.8,1,.2,.45],edge:.45,bare:0xb9b4a4}})
  const age=(m,k)=>{BuildFinish.age(m,k);stainable(m,true);return m}
  const decal=(map,o={})=>std(0xffffff,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,roughness:.9,...o})
  const two={side:T.DoubleSide}

  // ===== the Meridian
  // Chequered marble, two slabs to a pattern, brass strips let into the joints.
  const tiles=4
  M.marble=age(std(0xffffff,{map:tex(1024,1024,(c,W,H)=>{const s=W/tiles
   for(let j=0;j<tiles;j++)for(let i=0;i<tiles;i++){const dark=(i+j)%2,k=(r()-.5)*14,b=dark?[38+k,46+k,42+k]:[212+k,203+k,184+k];c.fillStyle=`rgb(${b.map(n=>n|0)})`;c.fillRect(i*s,j*s,s,s)
    c.save();c.beginPath();c.rect(i*s,j*s,s,s);c.clip();for(let k=0;k<7;k++){const x=i*s+r()*s,y=j*s+r()*s,q=30+r()*90,g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,dark?'rgba(80,96,84,.3)':'rgba(166,150,126,.32)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-q,y-q,q*2,q*2)}c.restore()
    veins(c,i*s,j*s,s,s,dark?'#c9cfc0':'#7f6d55',dark?7:9,dark?1.8:2.2);if(r()<.3)cracks2(c,i*s,j*s,s)}
   c.fillStyle='#7a5f2c';for(let i=0;i<=tiles;i++){c.fillRect(i*s-2,0,4,H);c.fillRect(0,i*s-2,W,4)}
   blots(c,W,H,16,'70,56,36',.2,40,150);speck(c,W,H,900,['#4a3e2c','#8a7a5c'],.08,.3,.6,3)}),
   roughnessMap:grey(512,512,(c,W,H)=>{c.fillStyle='#5c5c5c';c.fillRect(0,0,W,H);blots(c,W,H,40,'255,255,255',.34,20,110);speck(c,W,H,500,['#ddd'],.1,.5,.5,4)}),
   normalMap:relief(512,512,(c,W,H)=>{c.fillStyle='#4a4a4a';const s=W/tiles;for(let i=0;i<=tiles;i++){c.fillRect(i*s-1.5,0,3,H);c.fillRect(0,i*s-1.5,W,3)}},1.2),roughness:.62,metalness:0}),'grand_marble')
  function cracks2(c,x,y,s){c.save();c.beginPath();c.rect(x,y,s,s);c.clip();c.strokeStyle='#1c1712';c.lineWidth=2;c.globalAlpha=.8;for(let k=0;k<3;k++){let X=x+s*(.3+.4*r()),Y=y+s*(.3+.4*r()),a=r()*TAU;c.beginPath();c.moveTo(X,Y);for(let i=0;i<20;i++){a+=(r()-.5)*.7;X+=Math.cos(a)*s*.05;Y+=Math.sin(a)*s*.05;c.lineTo(X,Y)}c.stroke()}c.restore();c.globalAlpha=1}
  // Plain pale marble for stairs, columns and rails.
  const plainMarble=tex(1024,1024,(c,W,H)=>{c.fillStyle='#d6cdb9';c.fillRect(0,0,W,H);blots(c,W,H,50,'160,144,118',.22,60,220);veins(c,0,0,W,H,'#8a785e',26,2.6);veins(c,0,0,W,H,'#f4eee0',14,3);speck(c,W,H,700,['#8a7a60','#5d503c'],.06,.25,.5,3)})
  M.marblePale=age(std(0xffffff,{map:plainMarble,roughness:.42}),'grand_marble')
  M.terrazzo=age(std(0xffffff,{map:tex(1024,1024,(c,W,H)=>{c.fillStyle='#b7a88c';c.fillRect(0,0,W,H);speck(c,W,H,9000,['#8f7a5c','#d8cdb4','#6b5a44','#a7604a','#4f5a50','#efe6d2'],.6,1,1.5,6);blots(c,W,H,30,'60,50,34',.2,50,170);c.fillStyle='#6d5a3a';for(let i=0;i<=2;i++){c.fillRect(i*W/2-2,0,4,H);c.fillRect(0,i*H/2-2,W,4)}}),roughness:.6}),'grand_tile')
  // Old cream plaster: the scanned cracked wall, warm, for photographic grain.
  const wallMap=maps.cracked_concrete_wall_diff_1k,wallNor=maps.cracked_concrete_wall_nor_gl_1k
  // The plaster is drawn, with the scan only for its relief: the scan's own
  // stains are too heavy for a painted wall.
  const lime=(base,hue)=>tex(1024,1024,(c,W,H)=>{c.fillStyle=base;c.fillRect(0,0,W,H);blots(c,W,H,46,'255,250,232',.16,60,240);blots(c,W,H,40,hue,.13,50,230);blots(c,W,H,16,'78,72,50',.12,40,130)
   for(let i=0;i<9000;i++){c.globalAlpha=.03+.06*r();c.fillStyle=i%2?'#fff8e6':'#5c4c34';c.fillRect(r()*W,r()*H,1+r()*5,1+r()*2)}c.globalAlpha=1;cracks(c,W,H,9,'#5a4a36',1.3);speck(c,W,H,260,['#a08c6a','#6d5c44'],.2,.6,.6,3)})
  M.plaster=age(std(0xffffff,{map:lime('#d9cba9','150,122,78'),normalMap:wallNor,roughness:.92,...two}),'grand_plaster');M.plaster.normalScale.set(.7,.7)
  M.rosy=age(std(0xffffff,{map:lime('#c58f72','120,66,44'),normalMap:wallNor,roughness:.92,...two}),'grand_plaster')
  // Brick and lath, seen where walls are broken through.
  M.brick=age(std(0xffffff,{map:tex(512,512,(c,W,H)=>{c.fillStyle='#8d8371';c.fillRect(0,0,W,H);const rows=16,h=H/rows;for(let j=0;j<rows;j++)for(let i=-1;i<5;i++){const w=W/5,x=i*w+(j%2)*w/2,k=r();c.fillStyle=`rgb(${118+k*34|0},${78+k*26|0},${60+k*20|0})`;c.fillRect(x+3,j*h+3,w-6,h-6)}speck(c,W,H,2600,['#3b2018','#b88a70','#d2c8b4'],.1,.5,.6,3.4)}),
   normalMap:relief(512,512,(c,W,H)=>{c.fillStyle='#555';c.fillRect(0,0,W,H);const rows=16,h=H/rows;for(let j=0;j<rows;j++)for(let i=-1;i<5;i++){const w=W/5;c.fillStyle=`rgb(${[0,0,0].map(()=>170+r()*60|0)})`;c.fillRect(i*w+(j%2)*w/2+3,j*h+3,w-6,h-6)}},3),roughness:.95,...two}),'grand_plaster')
  // Wallpaper: fans of peacock green and gold, faded and water-marked.
  M.paperWall=age(std(0xffffff,{map:tex(1024,1024,(c,W,H)=>{c.fillStyle='#28514b';c.fillRect(0,0,W,H);const n=8,s=W/n;for(let j=0;j<=n*2;j++)for(let i=-1;i<=n;i++){const x=i*s+(j%2)*s/2+s/2,y=j*s/2+s/2;for(let k=0;k<4;k++){c.beginPath();c.arc(x,y,s*(.5-.11*k),PI,TAU);c.fillStyle=['#a98b4a','#2c5a53','#8f7740','#23473f'][k];c.fill()}c.strokeStyle='#b79a58';c.lineWidth=1.5;for(let a=1;a<6;a++){c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(PI+a*PI/6)*s*.48,y+Math.sin(PI+a*PI/6)*s*.48);c.globalAlpha=.4;c.stroke();c.globalAlpha=1}}
   blots(c,W,H,40,'190,176,136',.22,60,220);blots(c,W,H,22,'40,30,18',.34,40,170);for(let i=0;i<50;i++){c.globalAlpha=.16;c.fillStyle='#2a2012';c.fillRect(r()*W,r()*H*.6,2+r()*10,80+r()*360)}c.globalAlpha=1;speck(c,W,H,900,['#1b1a12','#cabf98'],.1,.4,.6,4)}),normalMap:wallNor,roughness:.88,...two}),'grand_paper');M.paperWall.normalScale.set(.25,.25)
  // Panelled dark wood and plain boards of the same.
  const woodMap=maps.wooden_rough_planks_diff_1k||maps.weathered_planks_diff_1k,woodNor=maps.wooden_rough_planks_nor_gl_1k||maps.weathered_planks_nor_gl_1k
  // Polished veneer: long grain, a few darker figures, no plank joints.
  const veneer=tex(1024,1024,(c,W,H)=>{c.fillStyle='#8a5b38';c.fillRect(0,0,W,H);blots(c,W,H,30,'48,24,12',.2,60,260);for(let i=0;i<900;i++){const x=r()*W,k=r();c.strokeStyle=k<.6?'#4a2a17':'#b98455';c.globalAlpha=.06+.2*r();c.lineWidth=.6+r()*2.2;c.beginPath();const a=r()*9;for(let y=0;y<=H;y+=32)c.lineTo(x+9*Math.sin(y/H*TAU+a)+3*Math.sin(y/H*TAU*3+a),y);c.stroke()}c.globalAlpha=1;speck(c,W,H,500,['#2c180c','#d0a676'],.1,.4,.6,3)})
  M.teak=age(std(0xffffff,{map:veneer,normalMap:woodNor,roughness:.55,...two}),'grand_wood');M.teak.normalScale.set(.08,.08)
  M.ebony=age(std(0x9a7a68,{map:veneer,normalMap:woodNor,roughness:.42,...two}),'grand_wood');M.ebony.normalScale.set(.08,.08)
  M.parquet=age(std(0xffffff,{map:tex(1024,1024,(c,W,H)=>{c.fillStyle='#3d2817';c.fillRect(0,0,W,H);const n=16,s=W/n;for(let y=-2;y<n+2;y++)for(let x=-2;x<n+2;x++){const d=((x-y)%8+8)%8;if(d!==0&&d!==4)continue;const k=r(),col=`rgb(${96+k*50|0},${62+k*34|0},${36+k*22|0})`;c.fillStyle=col;if(d===0){c.fillRect(x*s+1,y*s+1,s*4-2,s-2)}else c.fillRect(x*s+1,y*s+1,s-2,s*4-2)
    c.fillStyle='rgba(30,16,8,.24)';for(let i=0;i<7;i++){const o=r()*s;if(d===0)c.fillRect(x*s,y*s+o,s*4,1);else c.fillRect(x*s+o,y*s,1,s*4)}}
   blots(c,W,H,20,'20,14,8',.38,40,150);speck(c,W,H,1200,['#1c130b','#8a7050'],.1,.4,.6,3)}),roughness:.6}),'grand_wood')
  // The stair runner: red, a gold border, threadbare in the middle.
  M.runner=std(0xffffff,{map:tex(512,512,(c,W,H)=>{c.fillStyle='#6d1f1b';c.fillRect(0,0,W,H);c.fillStyle='#b08b3f';for(const x of [26,44,W-50,W-32])c.fillRect(x,0,6,H);c.strokeStyle='#94713a';c.lineWidth=5;for(let i=0;i<4;i++){const y=(i+.5)*H/4;for(const k of [1,.62,.3]){c.beginPath();c.moveTo(W/2,y-50*k);c.lineTo(W/2+88*k,y);c.lineTo(W/2,y+50*k);c.lineTo(W/2-88*k,y);c.closePath();c.stroke()}}
   const g=c.createLinearGradient(0,0,W,0);g.addColorStop(.2,'rgba(140,104,84,0)');g.addColorStop(.5,'rgba(140,104,84,.36)');g.addColorStop(.8,'rgba(140,104,84,0)');c.fillStyle=g;c.fillRect(0,0,W,H);blots(c,W,H,24,'24,16,12',.45,16,90);speck(c,W,H,6000,['#3b0f0e','#8e3a30','#2c1512'],.15,.4,.5,1.6)}),normalMap:maps.hessian_380_nor_gl_1k,roughness:1,...two})
  M.velvet=std(0x74453c,{map:maps.hessian_380_diff_1k,normalMap:maps.hessian_380_nor_gl_1k,roughness:.94,...two});M.velvetGreen=std(0x355044,{map:maps.hessian_380_diff_1k,normalMap:maps.hessian_380_nor_gl_1k,roughness:.94,...two});M.linen=std(0xc9bd9f,{map:maps.hessian_380_diff_1k,normalMap:maps.hessian_380_nor_gl_1k,roughness:1,...two})
  M.brassOld=std(0xd3bf7c,{map:maps.concrete_wall_007_diff_1k,metalness:.5,roughness:.36,envMapIntensity:1.3});M.verdigris=std(0x5f8272,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.35,roughness:.7})
  M.pane=std(0xb9cfc2,{transparent:true,opacity:.2,roughness:.08,metalness:.1,depthWrite:false,envMapIntensity:1.8,...two})
  M.pane.userData.breaks=true
  M.dirtyPane=std(0x9fae92,{map:tex(256,256,(c,W,H)=>{c.clearRect(0,0,W,H);c.fillStyle='rgba(170,184,160,.34)';c.fillRect(0,0,W,H);blots(c,W,H,40,'70,78,48',.5,12,60);speck(c,W,H,300,['#3e4626','#c9d2bc'],.2,.6,.5,4)}),transparent:true,opacity:.75,roughness:.35,depthWrite:false,...two});M.dirtyPane.userData.breaks=true
  M.crystal=std(0xe9f3f6,{metalness:.1,roughness:.05,envMapIntensity:3,transparent:true,opacity:.75})
  // Pool mosaic, and the tide line it dried to.
  M.mosaic=age(std(0xffffff,{map:tex(1024,1024,(c,W,H)=>{c.fillStyle='#bfc7b8';c.fillRect(0,0,W,H);const n=40,s=W/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=r(),e=(j%10===0||j%10===1);c.fillStyle=k<.03?'#6a6d58':e?`rgb(${28+k*20|0},${74+k*24|0},${92+k*30|0})`:`rgb(${64+k*44|0},${142+k*36|0},${140+k*34|0})`;c.fillRect(i*s+1.5,j*s+1.5,s-3,s-3)}
   blots(c,W,H,40,'64,66,34',.4,40,190);blots(c,W,H,30,'205,200,176',.25,40,130);speck(c,W,H,1500,['#2c3020','#6d6a4a'],.15,.55,.6,5)}),normalMap:relief(512,512,(c,W,H)=>{const n=40,s=W/n;c.fillStyle='#b0b0b0';c.fillRect(0,0,W,H);c.fillStyle='#4c4c4c';for(let i=0;i<=n;i++){c.fillRect(i*s-.8,0,1.6,H);c.fillRect(0,i*s-.8,W,1.6)}},1.5),roughness:.38,...two}),'grand_tile')
  M.thatch=std(0x9c8250,{map:maps.brown_mud_leaves_01_diff_1k||maps.palm_tree_bark_diff_1k,normalMap:maps.palm_tree_bark_nor_gl_1k,roughness:1,...two})
  M.straw=std(0xb99d62,{roughness:1,...two})
  // Peeling: plaster gone from a patch, its edge curled, brick or damp behind.
  const peel=(inner,n)=>tex(512,512,(c,W,H)=>{c.clearRect(0,0,W,H)
   const lumps=[];for(let k=0;k<n;k++){let x=W*(.36+.28*r()),y=H*(.36+.28*r()),a=r()*TAU;for(let i=0;i<26;i++){a+=(r()-.5)*1.5;const R=(8+r()*r()*46)*(1-i/40);x+=Math.cos(a)*R*.7;y+=Math.sin(a)*R*.7;x=clamp(x,70,W-70);y=clamp(y,70,H-70);lumps.push([x,y,R,r()*6])}}
   const path=g=>{c.beginPath();for(const [x,y,R,q2] of lumps){for(let i=0;i<=14;i++){const a=i/14*TAU,k=R*(.86+.14*Math.sin(a*3+q2)+.08*Math.sin(a*7+q2*2))+g;const X=x+Math.cos(a)*k,Y=y+Math.sin(a)*k;i?c.lineTo(X,Y):c.moveTo(X,Y)}c.closePath()}}
   c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=8;c.shadowOffsetY=3;path(5);c.fillStyle='#e6dcc4';c.fill();c.shadowColor='transparent';path(1.5);c.fillStyle='#4a3c2a';c.fill();c.save();path(0);c.clip();inner(c,W,H);const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(0,0,0,.35)');g.addColorStop(.6,'rgba(0,0,0,.05)');c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()})
  const bricks=(c,W,H)=>{c.fillStyle='#857a68';c.fillRect(0,0,W,H);for(let j=0;j<18;j++)for(let i=-1;i<7;i++){const k=r();c.fillStyle=`rgb(${106+k*40|0},${70+k*24|0},${54+k*18|0})`;c.fillRect(i*84+(j%2)*42+3,j*29+3,78,23)}speck(c,W,H,900,['#2c1a12','#c9bda6'],.2,.5,.6,3)}
  M.peelBrick=decal(peel(bricks,3),{alphaTest:.05});M.peelDamp=decal(peel((c,W,H)=>{c.fillStyle='#a5957a';c.fillRect(0,0,W,H);blots(c,W,H,50,'70,64,44',.4,20,90);speck(c,W,H,2000,['#5a5038','#c8bb9c'],.2,.5,.6,3)},5),{alphaTest:.05})
  M.damp=decal(tex(512,512,(c,W,H)=>{c.clearRect(0,0,W,H);for(let i=0;i<26;i++){const x=W*(.2+.6*r()),y=H*(.15+.4*r()),s=30+r()*110,g=c.createRadialGradient(x,y,s*.4,x,y,s);g.addColorStop(0,'rgba(66,58,30,.13)');g.addColorStop(.86,'rgba(70,52,24,.24)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-s,y-s,s*2,s*2)}for(let i=0;i<30;i++){const x=W*(.2+.6*r()),y=H*(.3+.2*r()),g=c.createLinearGradient(0,y,0,y+H*.45);g.addColorStop(0,'rgba(44,46,20,.34)');g.addColorStop(1,'rgba(44,46,20,0)');c.fillStyle=g;c.fillRect(x,y,2+r()*9,H*.45)}}))
  // Standing rain water: smooth, dark, and it mirrors the sky.
  const puddle=tex(512,512,(c,W,H)=>{c.fillStyle='#000';c.fillRect(0,0,W,H);c.filter='blur(9px)';c.fillStyle='#fff';c.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU,k=W*(.3+.06*Math.sin(a*3+1)+.05*Math.sin(a*5+2)+.03*Math.sin(a*9));c.lineTo(W/2+Math.cos(a)*k,H/2+Math.sin(a)*k*.8)}c.fill();for(let i=0;i<9;i++){c.beginPath();c.arc(W*(.15+.7*r()),H*(.15+.7*r()),8+r()*26,0,TAU);c.fill()}c.filter='none'})
  M.puddle=std(0x11130f,{alphaMap:puddle,transparent:true,opacity:.8,depthWrite:false,roughness:.04,metalness:0,envMapIntensity:.9,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})
  // Dead leaves and dust drifted into a corner or a heap.
  M.drift=decal(tex(512,512,(c,W,H)=>{c.clearRect(0,0,W,H);for(let i=0;i<1500;i++){const a=r()*TAU,d=W*.48*Math.sqrt(r())*(.5+.5*r());c.save();c.translate(W/2+Math.cos(a)*d,H/2+Math.sin(a)*d);c.rotate(r()*TAU);c.fillStyle=['#5b4022','#6f5128','#453216','#86683a','#4d4d22','#37401c','#2b2114'][(r()*7)|0];c.globalAlpha=.75+.25*r();const s=4+r()*9;c.beginPath();c.ellipse(0,0,s,s*.4,0,0,TAU);c.fill();c.restore()}c.globalAlpha=1}),{alphaTest:.35,transparent:false,depthWrite:true,roughness:1})
  M.dust=decal(tex(512,512,(c,W,H)=>{c.clearRect(0,0,W,H);for(let i=0;i<60;i++){const x=W/2+(r()-.5)*W*.6,y=H/2+(r()-.5)*H*.6,s=30+r()*90,g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,'rgba(196,182,150,.16)');g.addColorStop(1,'rgba(196,182,150,0)');c.fillStyle=g;c.fillRect(x-s,y-s,s*2,s*2)}}))
  M.soot=std(0x17130f,{roughness:1});M.enamel=std(0xd9d6ca,{map:maps.cracked_concrete_wall_diff_1k,roughness:.3});M.mirror=std(0x8d9a96,{metalness:.95,roughness:.12,envMapIntensity:1.4});M.bottleGreen=std(0x2b4a2f,{roughness:.12,metalness:.1});M.bottleAmber=std(0x6a3b14,{roughness:.12,metalness:.1})
  // Four faded pictures and posters on one sheet, all invented.
  M.pictures=std(0xffffff,{map:tex(1024,1024,(c,W,H)=>{const s=W/2,sea=(x,y,sky,land,sun)=>{c.save();c.beginPath();c.rect(x,y,s,s);c.clip();const g=c.createLinearGradient(0,y,0,y+s);g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);c.fillStyle=g;c.fillRect(x,y,s,s);c.fillStyle=sun;c.beginPath();c.arc(x+s*.66,y+s*.32,s*.11,0,TAU);c.fill();for(let k=0;k<3;k++){c.fillStyle=land[k];c.beginPath();c.moveTo(x,y+s);for(let i=0;i<=20;i++)c.lineTo(x+i*s/20,y+s*(.55+.13*k)-s*.09*Math.sin(i*.5+k*2)*(1-.2*k));c.lineTo(x+s,y+s);c.fill()}c.restore()}
   sea(0,0,['#7d9c94','#d9c79a'],['#55705c','#3d5744','#26392c'],'#e8d9a4');sea(s,0,['#8c5a3a','#e0a95e'],['#6b3b2a','#4a2a20','#2b1a16'],'#f2d9a0');sea(0,s,['#33505c','#87a39a'],['#2c4640','#20342e','#141f1c'],'#dfe3cf')
   c.fillStyle='#d6c493';c.fillRect(s,s,s,s);c.strokeStyle='#1f4a45';c.lineWidth=14;c.strokeRect(s+22,s+22,s-44,s-44);c.fillStyle='#1f4a45';c.textAlign='center';c.font='bold 58px Georgia';c.fillText('THE',s*1.5,s+110);c.font='bold 74px Georgia';c.fillText('MERIDIAN',s*1.5,s+190);c.strokeStyle='#a4532f';c.lineWidth=8;for(let i=0;i<9;i++){c.beginPath();c.moveTo(s*1.5,s*1.86);c.lineTo(s*1.5+Math.cos(PI+i*PI/8)*170,s*1.86+Math.sin(PI+i*PI/8)*150);c.stroke()}
   blots(c,W,H,40,'70,56,30',.3,40,160);speck(c,W,H,2400,['#2c2416','#d9cda8'],.08,.35,.5,4)}),roughness:.85})

  // ===== the Drydock
  // Ship's plate: strakes with welded seams, a line of rivets, blistered paint.
  const seams=(c,W,H,line,dot)=>{for(let j=0;j<4;j++){c.fillStyle=line;c.fillRect(0,j*H/4,W,5);for(let i=0;i<2;i++)c.fillRect(((i+(j%2)*.5)*W/2)%W,j*H/4,5,H/4);c.fillStyle=dot;for(let i=0;i<32;i++)for(const y of [14,H/4-12]){c.beginPath();c.arc((i+.5)*W/32,j*H/4+y,3.4,0,TAU);c.fill()}}}
  const plateN=relief(1024,1024,(c,W,H)=>{blots(c,W,H,26,'255,255,255',.12,60,220);blots(c,W,H,26,'0,0,0',.12,60,220);seams(c,W,H,'#c8c8c8','#f4f4f4');speck(c,W,H,1500,['#555','#aaa'],.2,.8,.8,5)},2.6)
  const hull=(base,chip,streak)=>tex(1024,1024,(c,W,H)=>{c.fillStyle=base;c.fillRect(0,0,W,H);blots(c,W,H,40,'0,0,0',.16,60,240);blots(c,W,H,30,'255,235,205',.1,50,200)
   for(let i=0;i<130;i++){const x=r()*W,y=r()*H,g=c.createLinearGradient(0,y,0,y+60+r()*260);g.addColorStop(0,streak);g.addColorStop(1,'rgba(90,44,18,0)');c.fillStyle=g;c.fillRect(x,y,1+r()*5,330)}
   seams(c,W,H,'rgba(20,12,8,.4)','rgba(255,240,220,.1)')
   // Paint off in flakes: small ones in drifts, a few large, rust inside.
   const lumps=[];for(let k=0;k<34;k++){const x=r()*W,y=r()<.6?(((r()*4)|0)*H/4+(r()-.5)*70+H)%H:r()*H,big=r()<.2,n=big?16:9;let X=x,Y=y;for(let i=0;i<n;i++){const R=big?6+r()*20:1.5+r()*r()*11;lumps.push([X,Y,R,r()*6]);X+=(r()-.5)*(big?44:60);Y+=(r()-.5)*(big?30:34)}}
   for(const [grow,col,a2] of [[2.2,chip,.55],[.6,'#5b3019',.95],[-2.5,'#3a2013',.8]]){c.fillStyle=col;c.globalAlpha=a2;for(const [x,y,R,q2] of lumps){const m=R+grow;if(m<.8)continue;for(const X of [x-W,x,x+W]){if(X<-60||X>W+60)continue;c.beginPath();for(let j=0;j<=16;j++){const t=j/16*TAU,k=m*(.82+.16*Math.sin(t*3+q2)+.11*Math.sin(t*7+q2*3));c.lineTo(X+Math.cos(t)*k,y+Math.sin(t)*k*.85)}c.fill()}}}c.globalAlpha=1
   speck(c,W,H,3600,['#4a2413','#74401f','#241208'],.2,.75,.5,3.4)})
  M.hullTop=age(std(0xffffff,{map:hull('#26343c','#8f8d80','rgba(116,58,24,.6)'),normalMap:plateN,metalness:.3,roughness:.6,...two}),'dock_hull')
  M.hullRed=age(std(0xffffff,{map:hull('#7a2a1e','#a08a74','rgba(70,30,14,.55)'),normalMap:plateN,metalness:.2,roughness:.74,...two}),'dock_hull')
  M.hullIn=age(std(0xffffff,{map:hull('#8b8a78','#b8b4a2','rgba(110,56,22,.66)'),normalMap:plateN,metalness:.25,roughness:.68,...two}),'dock_hull')
  M.shipWhite=age(std(0xffffff,{map:hull('#c9c6b6','#8d8a7c','rgba(128,66,28,.6)'),normalMap:plateN,metalness:.2,roughness:.6,...two}),'dock_hull')
  // Deck plate with the raised diamonds that keep boots from slipping.
  const tread=(c,W,H,col)=>{const n=16,s=W/n;c.strokeStyle=col;c.lineCap='round';c.lineWidth=s*.17;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i+.5)*s,y=(j+.5)*s,k=(i+j)%2?1:-1;c.beginPath();c.moveTo(x-s*.26,y-s*.26*k);c.lineTo(x+s*.26,y+s*.26*k);c.stroke()}}
  M.deckPlate=age(std(0xffffff,{map:tex(1024,1024,(c,W,H)=>{c.fillStyle='#77776c';c.fillRect(0,0,W,H);blots(c,W,H,40,'104,58,30',.34,30,170);blots(c,W,H,30,'20,18,14',.35,40,160);tread(c,W,H,'rgba(196,186,164,.24)');speck(c,W,H,2600,['#6b3518','#2c1a10','#8f8a78'],.15,.6,.6,4)}),normalMap:relief(1024,1024,(c,W,H)=>tread(c,W,H,'#f0f0f0'),2.4),metalness:.45,roughness:.55,...two}),'dock_plate')
  // Plate lit almost edge-on would shade itself in stripes: it throws no shadow,
  // and an unseen skin a hand's breadth inside throws it instead.
  for(const k of ['hullTop','hullRed','shipWhite'])M[k].userData.noCast=true
  M.shade=flat(0x000000,{side:T.DoubleSide,colorWrite:false,depthWrite:false});M.shade.userData.castOnly=true
  M.primer=age(std(0xffffff,{map:hull('#8e4a30','#b3a28a','rgba(60,26,12,.4)'),normalMap:plateN,metalness:.2,roughness:.8,...two}),'dock_hull')
  // Dock walls: stained concrete, in lifts, green where the water stood.
  M.dockWall=age(std(0xb4ab98,{map:maps.concrete_wall_007_diff_1k,normalMap:maps.concrete_wall_007_nor_gl_1k,roughness:.9,...two}),'dock_wall');M.dockFloor=age(std(0x8c877c,{map:maps.concrete_wall_007_diff_1k,normalMap:maps.concrete_wall_007_nor_gl_1k,roughness:.6,...two}),'dock_wall')
  M.quay=age(std(0xa8a08e,{map:maps.cracked_concrete_wall_diff_1k,normalMap:maps.cracked_concrete_wall_nor_gl_1k,roughness:.9,...two}),'dock_wall')
  M.slime=decal(tex(512,512,(c,W,H)=>{c.clearRect(0,0,W,H);const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(34,40,22,0)');g.addColorStop(.16,'rgba(40,52,24,.72)');g.addColorStop(.55,'rgba(36,44,24,.6)');g.addColorStop(1,'rgba(24,26,18,.72)');c.fillStyle=g;c.fillRect(0,0,W,H);for(let i=0;i<120;i++){const x=r()*W,y=H*(.05+.4*r()),k=c.createLinearGradient(0,y,0,y+140);k.addColorStop(0,'rgba(62,78,30,.5)');k.addColorStop(1,'rgba(62,78,30,0)');c.fillStyle=k;c.fillRect(x,y,2+r()*8,140)}speck(c,W,H,1600,['#8a8a70','#20240f','#5d6a30'],.2,.7,.6,4);c.globalCompositeOperation='destination-in';const e=c.createLinearGradient(0,0,0,H*.3);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(1,'#000');c.fillStyle=e;c.fillRect(0,0,W,H)}),{roughness:.4})
  // Weed and shellfish on the plates that were under water.
  M.fouling=decal(tex(512,512,(c,W,H)=>{c.clearRect(0,0,W,H);for(let k=0;k<26;k++){const x=r()*W,y=r()*H,R=16+r()*60;for(let i=0;i<R*2.4;i++){const a=r()*TAU,d=R*Math.sqrt(r()),X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d*.7,s=1.6+r()*3.6;c.fillStyle='#cfc6ad';c.beginPath();c.arc(X,Y,s,0,TAU);c.fill();c.fillStyle='#3a342a';c.beginPath();c.arc(X,Y,s*.42,0,TAU);c.fill()}}for(let i=0;i<90;i++){c.strokeStyle=['#3f4a22','#55602c','#2f3818'][i%3];c.lineWidth=1+r()*2.4;c.globalAlpha=.8;const x=r()*W,y=r()*H*.8;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(r()-.5)*24,y+24,x+(r()-.5)*20,y+30+r()*70);c.stroke()}c.globalAlpha=1}),{alphaTest:.3,transparent:false,depthWrite:true})
  M.timber=age(std(0xe2cda6,{map:maps.weathered_planks_diff_1k,normalMap:maps.weathered_planks_nor_gl_1k,roughness:.95,...two}),'weathered_planks')
  M.shipName=decal(tex(1024,256,(c,W,H)=>{c.clearRect(0,0,W,H);c.fillStyle='#d9d2bd';c.textAlign='center';c.font='bold 148px Arial';c.fillText('HALCYON STAR',W/2,148,W-40);c.font='bold 64px Arial';c.fillText('PORT  VARDEN',W/2,228);c.globalCompositeOperation='destination-out';speck(c,W,H,1500,['#000'],.3,1,.6,7)}),{roughness:.8})
  M.draft=decal(tex(128,512,(c,W,H)=>{c.clearRect(0,0,W,H);c.fillStyle='#d9d2bd';c.font='bold 52px Arial';c.textAlign='center';for(let i=0;i<7;i++)c.fillText(String(24-i*2),W/2,56+i*70);c.globalCompositeOperation='destination-out';speck(c,W,H,400,['#000'],.3,1,.6,5)}),{roughness:.8})
  M.arc=std(0x101820,{emissive:0xbfe0ff,emissiveIntensity:7,roughness:1});M.lampWarm=std(0x2a2010,{emissive:0xffc070,emissiveIntensity:3,roughness:.5})
  M.spark=flat(0xffc890,{side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
  M.tarp=std(0x3f5a68,{map:maps.hessian_380_diff_1k,normalMap:maps.hessian_380_nor_gl_1k,roughness:.8,...two})
  M.rope=std(0x8d7a55,{map:maps.hessian_380_diff_1k,roughness:1})
  scanned(M)
  return M
 }
 // The photographed surfaces, in place of the drawn ones.
 function scanned(M){
  if(typeof Real==='undefined'||!Real.pack)return
  const on=(k,name,o)=>Real.skin(M[k],name,o),wall='real_wall',floor='real_floor',metal='real_metal',wood='real_wood',stone='real_stone',inside='real_inside'
  // The hotel: marble, plaster and paper as they look after thirty wet seasons.
  on('marble','floor_tiles_06',{kind:floor,rough:.8,wet:.4});on('terrazzo','interior_tiles',{kind:floor,wet:.45});on('parquet','herringbone_parquet',{kind:floor,rough:.95})
  on('plaster','worn_plaster_wall',{kind:inside,tint:0xf2ede2});on('rosy','peel_green',{kind:inside});on('brick','red_brick_plaster_patch_02',{kind:inside});on('paperWall','decrepit_wallpaper',{kind:inside,tint:0xe2e4d2})
  M.marblePale.color.set(0xa9a698);M.marblePale.roughness=.55;M.marblePale.map=Real.tex('worn_plaster_wall_d',{srgb:true,repeat:.55});M.marblePale.normalMap=Real.tex('dirty_concrete_n',{repeat:.7});M.marblePale.normalScale.setScalar(.5);M.marblePale.roughnessMap=Real.tex('dirty_concrete_r',{repeat:.7})
  M.marblePale.color.set(0xe6e3d8)
  M.teak.color.set(0x8d8379);M.ebony.color.set(0x6b625b);for(const k of ['teak','ebony']){M[k].roughnessMap=Real.tex('weathered_brown_planks_r',{repeat:1.1});M[k].roughness=1;M[k].map=Real.tex('weathered_brown_planks_d',{srgb:true,repeat:.6});M[k].color.set(k==='teak'?0xd8cfc6:0x8f8780)}
  on('mosaic','worn_tile_floor',{kind:floor,scale:.55,tint:0xb9d2cc,wet:.5});M.verdigris.color.set(0x66776e);M.runner.color.set(0x8f8580);M.velvet.color.set(0x5c423c);M.velvetGreen.color.set(0x36443c);M.linen.color.set(0x9d978a);M.brassOld.color.set(0x8f8568);M.brassOld.roughness=.5
  M.runner.normalMap=Real.tex('dirty_carpet_n',{repeat:3});M.peelBrick.color.set(0xa7a29a);M.peelDamp.color.set(0xa9a59b);M.enamel.color.set(0xa8a69c);M.pictures.color.set(0x9d9a90);M.thatch.color.set(0x7c7460);M.straw.color.set(0x857c66);M.drift.color.set(0xa19a8c)
  // The dock: the ship's own seams and rivets stay, the paint is photographed.
  const hull=(k,name,tint=0xffffff)=>{const n=M[k].normalMap;on(k,name,{kind:'dock_hull',metal:.18,rough:.95,scale:1.4,tint});M[k].normalMap=n;M[k].normalScale.setScalar(.8)}
  hull('hullTop','sheet_navy',0xb4b8ba);hull('hullRed','sheet_red');hull('hullIn','sheet_white',0xa9a89c);hull('shipWhite','sheet_white',0xdedcd2);hull('primer','sheet_primer')
  on('deckPlate','metal_plate',{kind:metal,metal:.3,wet:.35,tint:0xc4c0b8});on('dockWall','concrete_layers_02',{kind:'dock_wall',scale:1.7,tint:0xc9c6bd});on('dockFloor','concrete_floor_damaged_01',{kind:floor,vary:true,wet:.78});on('quay','dirty_concrete',{kind:floor,vary:true,wet:.55,scale:1.4,tint:0xc2c1bb})
  on('timber','weathered_brown_planks',{kind:wood,grain:true});M.tarp.color.set(0x44515a);M.fouling.color.set(0x9a968a);M.rope.color.set(0x71695a);M.shipName.color.set(0xb9b6aa);M.draft.color.set(0xb9b6aa)
 }

 // ---------- pieces. `t` is what duelMaps.build hands each map.
 function tools(t){
  const {X,Y,Z,M,K,P,block,solid,geo}=t
  // Texture by position in the map, so pieces that touch carry on the pattern.
  const lay=(g,u,y,w,a=0,s=2.32)=>{
   g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals()
   const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2)
   for(let i=0;i<p.count;i++){const nx=abs(n.getX(i)),ny=abs(n.getY(i)),nz=abs(n.getZ(i)),px=p.getX(i),py=p.getY(i)+y,pz=p.getZ(i),sh=u*cos(a)-w*sin(a),sz=u*sin(a)+w*cos(a)
    if(ny>=nx&&ny>=nz){uv[i*2]=(px+sh)/s;uv[i*2+1]=(pz+sz)/s}else if(nx>=nz){uv[i*2]=(pz+sz)/s;uv[i*2+1]=py/s}else{uv[i*2]=(px+sh)/s;uv[i*2+1]=py/s}}
   g.setAttribute('uv',new T.BufferAttribute(uv,2));return g}
  // A flat stretch of floor (or, turned over, ceiling), cut to the map's blocks.
  const sheet=(mat,u0,u1,w0,w1,y,{s=2.32,down=false,step=6}={})=>{
   const nu=Math.max(1,Math.ceil((u1-u0)/step)),nw=Math.max(1,Math.ceil((w1-w0)/step))
   for(let i=0;i<nu;i++)for(let j=0;j<nw;j++){const a=mix(u0,u1,i/nu),b=mix(u0,u1,(i+1)/nu),c=mix(w0,w1,j/nw),d=mix(w0,w1,(j+1)/nw);let g
    g=new T.PlaneGeometry(b-a,d-c).rotateX(down?PI/2:-PI/2);geo(lay(g,(a+b)/2,y,(c+d)/2,0,s),mat,(a+b)/2,y,(c+d)/2)}}
  const noise=(x,k)=>.5*sin(x*3.1+k)+.3*sin(x*7.7+k*2.3)+.2*sin(x*17.3+k*5.1)
  // A wall from a to b with real openings in it. Openings: {s: metres along,
  // w, h, y: sill, kind: door | arch | break | round}. A `break` has torn edges
  // with the brick showing; `top` may be a function of s for a knocked-down wall.
  function wallRun(o){
   const [au,aw]=o.a,[bu,bw]=o.b,len=hypot(bu-au,bw-aw),y0=o.y0??0,y1=o.y1,th=o.t??.3,ang=Math.atan2(-(bw-aw),bu-au),du=(bu-au)/len,dw=(bw-aw)/len
   const holes=(o.holes||[]).slice().sort((p,q)=>p.s-q.s),topAt=o.top||(()=>y1),k0=au*3.7+aw*1.9
   const at=s=>[au+du*s,aw+dw*s]
   // `blast`: a thick wall that explosives knock lumps out of (smash.js).
   const heavy=o.blast?Smash.masonry({L:len,y0,y1:o.top?y1+.05:y1,t:th,ang,color:o.blast.color,roof:o.blast.roof??!o.top,place:(s,y)=>new V(X+au+du*s,Y+y,Z+aw+dw*s),
    hard:holes.filter(h=>h.kind==='door').flatMap(h=>[h.s-h.w/2,h.s+h.w/2]),levels:holes.flatMap(h=>[(h.y||0)+y0,...(h.kind==='door'?[(h.y||0)+y0+h.h]:[])]).filter(v=>v>y0+.1),
    solid:(s,y)=>y<topAt(s)&&!holes.some(h=>abs(s-h.s)<h.w/2+(h.kind==='break'?.1:0)&&y>y0+(h.y||0)&&y<y0+(h.y||0)+h.h&&(h.kind!=='arch'||y<y0+(h.y||0)+h.h-h.w/2||hypot(s-h.s,y-(y0+(h.y||0)+h.h-h.w/2))<h.w/2))}):null
   const put=(G,mat,u,w,s)=>heavy?heavy.within(()=>geo(heavy.cut(lay(G,u,0,w,ang,o.s||2.32),s),mat,u,0,w,ang)):geo(lay(G,u,0,w,ang,o.s||2.32),mat,u,0,w,ang)
   if(o.soft){const run={at,len,ang,du,dw,holes,th};Smash.wall(o,run,{X,Y,Z,geo,lay,M});return run}
   // Cut the run between openings so each piece stays with its own block.
   const cuts=[0];for(let i=0;i<=holes.length;i++){const from=i?holes[i-1].s+holes[i-1].w/2:0,to=i<holes.length?holes[i].s-holes[i].w/2:len;if(i&&i<holes.length&&(from+to)/2-cuts.at(-1)>3.5)cuts.push((from+to)/2);while((i===holes.length?to:Math.max(from,to))-cuts.at(-1)>9&&to-from>2&&to-1-cuts.at(-1)>4)cuts.push(Math.max(from+.5,Math.min(to-.5,cuts.at(-1)+7)))}
   if(cuts.at(-1)<len-.01)cuts.push(len);else cuts[cuts.length-1]=len
   const ring=h=>{ // the edge of an opening, left foot to right foot
    const l=h.s-h.w/2,rr=h.s+h.w/2,b=y0+(h.y||0),tp=b+h.h,out=[]
    if(h.kind==='arch'){const R=h.w/2,sp=Math.max(b,tp-R);out.push([l,b]);for(let i=0;i<=16;i++){const a=PI-i*PI/16;out.push([h.s+R*cos(a),sp+Math.min(R,tp-b)*sin(a)])}out.push([rr,b])}
    else if(h.kind==='break'){const n=22;for(let i=0;i<=n;i++){const v=i/n,k=noise(i*.9,k0+h.s)*.14;if(v<.33){out.push([l+k,mix(b,tp-.2,v/.33)])}else if(v<=.67){const m=(v-.33)/.34;out.push([mix(l,rr,m),tp+k-.24*Math.pow(abs(m-.5)*2,3)])}else out.push([rr+k,mix(tp-.2,b,(v-.67)/.33)])}out[0][1]=out[n][1]=b}
    else out.push([l,b],[l,tp],[rr,tp],[rr,b])
    return out}
   for(let c=0;c<cuts.length-1;c++){
    const s0=cuts[c],s1=cuts[c+1],mine=holes.filter(h=>h.s>s0&&h.s<s1),pts=[[s0,y0]],inner=[]
    for(const h of mine){if(!(h.y>0))pts.push(...ring(h));else inner.push(ring(h))}
    pts.push([s1,y0])
    const n=o.top?Math.max(2,Math.ceil((s1-s0)/.22)):1
    for(let i=0;i<=n;i++){const s=mix(s1,s0,i/n);pts.push([s,Math.max(y0+.05,topAt(s))])}
    const mid=(s0+s1)/2,shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x-mid,y)));shape.holes=inner.map(r2=>new T.Path(r2.map(([x,y])=>new T.Vector2(x-mid,y))))
    const g=new T.ExtrudeGeometry(shape,{depth:th,bevelEnabled:false,steps:1,curveSegments:1});g.translate(0,0,-th/2)
    const [mu,mw]=at(mid),pos=g.attributes.position,nor=g.attributes.normal,part={front:[],back:[],edge:[],plain:[]},torn=(x,y)=>o.top&&y>topAt(x+mid)-.3||mine.some(h=>h.kind==='break'&&abs(x+mid-h.s)<h.w/2+.3&&y<y0+(h.y||0)+h.h+.3)
    for(let i=0;i<pos.count;i+=3){const z=nor.getZ(i),list=z>.9?part.front:z<-.9?part.back:torn((pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3,(pos.getY(i)+pos.getY(i+1)+pos.getY(i+2))/3)?part.edge:part.plain;list.push(i,i+1,i+2)}
    for(const key in part){const ids=part[key];if(!ids.length)continue;const G=new T.BufferGeometry(),A=new Float32Array(ids.length*3),B2=new Float32Array(ids.length*3);ids.forEach((id,i)=>{A.set([pos.getX(id),pos.getY(id),pos.getZ(id)],i*3);B2.set([nor.getX(id),nor.getY(id),nor.getZ(id)],i*3)});G.setAttribute('position',new T.BufferAttribute(A,3));G.setAttribute('normal',new T.BufferAttribute(B2,3))
     const mat=key==='front'?o.front:key==='back'?(o.back||o.front):key==='plain'?(o.plain||M.plaster):(o.edge||M.brick);put(G,mat,mu,mw,mid)}
   }
   // What stops people and bullets: the wall between openings, and over and
   // under each one.
   if(o.solid!==false){
    const hold=heavy?heavy.within:fn=>fn(),kind=o.kind||'stone',slab=(s0,s1,lo,hi)=>{if(s1-s0<.03||hi-lo<.03)return;const n=o.top?Math.max(1,Math.round((s1-s0)/.8)):1;for(let i=0;i<n;i++){const p=mix(s0,s1,i/n),q=mix(s0,s1,(i+1)/n),m=(p+q)/2,[u,w]=at(m),H=o.top?Math.min(hi,topAt(m)):hi;if(H-lo>.05)hold(()=>solid(u,(lo+H)/2,w,q-p,H-lo,th,ang,kind))}}
    let s=0;for(const h of holes){const l=h.s-h.w/2,rr=h.s+h.w/2,b=y0+(h.y||0),tp=b+h.h;slab(s,l,y0,y1)
     if(h.kind==='arch'){const R=h.w/2,sp=tp-R;for(let i=0;i<6;i++){const p=-R+i*R/3,q2=p+R/3,m=Math.max(abs(p),abs(q2)),y=sp+Math.sqrt(Math.max(0,R*R-Math.min(abs(p),abs(q2))**2));void m;slab(h.s+p,h.s+q2,y,y1)}}else slab(l,rr,tp,y1)
     if(h.y>0)slab(l,rr,y0,b);s=rr}
    slab(s,len,y0,y1)
   }
   if(heavy){const G=heavy.finish();if(G)heavy.within(()=>geo(G,o.edge||M.brick,au,0,aw,ang))}
   return {at,len,ang,du,dw,holes,th,heavy:heavy?.piece}
  }
  // A strip along a wall run (skirting, dado, cornice) with gaps at the openings.
  // side 1 is the front face; `reach` is the height span it must miss openings in.
  function trim(run,mat,y,h,d,side=1,{lo=y-h/2,hi=y+h/2,from=0,to=run.len,r=.015,y0=0}={}){
   const nu=-sin(-run.ang)*0+sin(run.ang),nw=cos(run.ang),off=(run.th/2+d/2)*side
   let s=from;const put=(p,e)=>{if(e-p<.06)return;const n=Math.max(1,Math.ceil((e-p)/(run.heavy?1.6:6)));for(let i=0;i<n;i++){const a=mix(p,e,i/n),b=mix(p,e,(i+1)/n),[u,w]=run.at((a+b)/2);K.bev(mat,u+nu*off,y,w+nw*off,b-a,h,d,run.ang,r)}}
   for(const k of run.holes){const b=y0+(k.y||0);if(b<hi&&b+k.h>lo){if(k.s+k.w/2<from||k.s-k.w/2>to)continue;put(s,Math.min(to,k.s-k.w/2-.06));s=Math.max(s,k.s+k.w/2+.06)}}
   put(s,to)}
  // Panelling to waist height: skirting, rail, and a raised field in each bay.
  function dado(run,side=1,h=.95,bay=1.05){
   trim(run,M.teak,h/2+.03,h-.1,.03,side,{lo:.02,hi:h});trim(run,M.ebony,.08,.16,.055,side);trim(run,M.ebony,h+.02,.07,.07,side)
   const n=Math.floor(run.len/bay),k=(run.th/2+.036)*side,nu=sin(run.ang),nw=cos(run.ang)
   for(let i=0;i<n;i++){const s=(i+.5)*run.len/n;if(run.holes.some(q2=>!(q2.y>h)&&abs(q2.s-s)<q2.w/2+bay/2))continue;const [u,w]=run.at(s);K.dbev(M.ebony,u+nu*k,h*.53,w+nw*k,bay-.2,h*.56,.022,run.ang,.01);K.dbev(M.teak,u+nu*(k+.012*side),h*.53,w+nw*(k+.012*side),bay-.3,h*.46,.022,run.ang,.01)}}
  // Where a wall face is, for hanging things on it: [u, w, facing].
  const onWall=(run,s,side=1,out=.012)=>{const [u,w]=run.at(s),k=(run.th/2+out)*side;return [u+sin(run.ang)*k,w+cos(run.ang)*k,run.ang+(side<0?PI:0)]}
  // A stair flight: real steps to look at, a smooth slope to walk on (in the
  // map's levels), solid underneath. Runs from h0 at (ua,wa) to h1 at (ub,wb).
  function flight({a,b,h0,h1,wide,mat,rise=.178,runner=null,open=false,nose=.03,base=h0,stringer=null,kind='stone'}){
   const len=hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round((h1-h0)/rise)),run=len/n,up=(h1-h0)/n,ang=Math.atan2(b[0]-a[0],b[1]-a[1]),du=(b[0]-a[0])/len,dw=(b[1]-a[1])/len
   for(let i=0;i<n;i++){const s=(i+.5)*run,top=h0+(i+1)*up-up*.5+.0,u=a[0]+du*s,w=a[1]+dw*s
    if(open){K.bev(mat,u,top-.025,w,wide,.05,run+nose,ang,.012)}
    else{const lo=base,H=top-lo;K.bev(mat,u-du*nose/2,top-.03,w-dw*nose/2,wide,.06,run+nose,ang,.02);if(H>.07)P(mat,u,lo+(H-.06)/2,w,wide-.04,H-.06,run,false,ang)}
    if(runner)K.bev(runner,u-du*(nose/2+.004),top-.012,w-dw*(nose/2+.004),wide*.62,.034,run+nose+.012,ang,.012),K.bev(runner,u-du*(run/2+nose+.002),top-up/2-.01,w-dw*(run/2+nose+.002),wide*.62,up-.02,.012,ang,.004)
    // Solid a little under the slope, so nobody catches on a step.
    const line=h0+i*up-.04;if(open)solid(u,line-.04,w,wide,.08,run,ang,kind);else if(line-base>.06)solid(u,(base+line)/2,w,wide,line-base,run,ang,kind)}
   if(stringer)for(const k of [-1,1]){const c=dw,s2=-du,off=k*(wide/2+.03),A=[a[0]+c*off,h0-.02,a[1]+s2*off],E=[b[0]+c*off,h1-.02,b[1]+s2*off],g=new T.BoxGeometry(.05,.3,hypot(len,h1-h0));const o2=geo(lay(g,A[0],h0,A[2]),stringer,(A[0]+E[0])/2,(h0+h1)/2-.06,(A[2]+E[2])/2,ang);o2.rotation.set(-Math.atan2(h1-h0,len),ang,0,'YXZ')}
  }
  // Turned stone balusters under a moulded rail, from a to b (same height).
  // Laid in sections of about a metre, each of which any gun can shoot out.
  const turned=new T.LatheGeometry([[.055,0],[.055,.05],[.035,.07],[.03,.12],[.062,.26],[.066,.33],[.04,.5],[.028,.58],[.045,.62],[.05,.68],[.05,.72]].map(p=>new T.Vector2(...p)),10)
  function balustrade(a,b,y,{h=.98,post=true,solidIt=true,mat=M.marblePale}={}){
   const len=hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),parts=Math.max(1,Math.round(len)),L=len/parts,n=Math.max(1,Math.round(L/.21)),at=v=>[mix(a[0],b[0],v),mix(a[1],b[1],v)]
   for(let q=0;q<parts;q++)Smash.soft('rail',()=>{const [u,w]=at((q+.5)/parts)
    K.bev(mat,u,y+.06,w,L,.12,.24,ang,.02);K.bev(mat,u,y+h-.06,w,L,.12,.26,ang,.035)
    for(let i=0;i<n;i++){const [bu,bw]=at((q+(i+.5)/n)/parts);baluster(turned,bu,y+.12,bw,(h-.24)/.72,i*.7,mat)}
    if(solidIt)solid(u,y+h/2,w,L,h,.2,ang)},'stone')
   if(post)for(const e of [a,b])Smash.soft('rail',()=>{K.bev(mat,e[0],y+h/2+.02,e[1],.3,h+.06,.3,ang,.03);K.bev(mat,e[0],y+h+.09,e[1],.36,.09,.36,ang,.03);if(solidIt)solid(e[0],y+h/2,e[1],.2,h,.2,ang)},'stone')}
  function baluster(shape,u,y,w,tall,turn,mat=M.marblePale){const o=geo(shape.clone(),mat,u,y,w,turn);o.scale.y=tall;return o}
  // The lighter shapes of each scan do for the small stuff.
  const SMALL={fern_02:[2,3,2],grass_medium_01:[3,4,5,2,5,0],calathea_orbifolia_01:[3,4]}
  // A scan with fewer triangles. `keep` under 1 drops whole leaves and grows the
  // rest to cover for them; `cell` joins points closer than that (trunks, roots).
  const lean=new Map()
  function leaner(key,src,keep,cell){
   if(lean.has(key))return lean.get(key)
   const g=src.index?src.toNonIndexed():src.clone(),p=g.attributes.position,n=p.count,out=[]
   if(cell){const id=i=>Math.round(p.getX(i)/cell)+','+Math.round(p.getY(i)/cell)+','+Math.round(p.getZ(i)/cell),sum=new Map(),ids=[]
    for(let i=0;i<n;i++){const k=ids[i]=id(i),q=sum.get(k)||[0,0,0,0];q[0]+=p.getX(i);q[1]+=p.getY(i);q[2]+=p.getZ(i);q[3]++;sum.set(k,q)}
    for(let i=0;i<n;i+=3){if(ids[i]===ids[i+1]||ids[i+1]===ids[i+2]||ids[i]===ids[i+2])continue;out.push(i,i+1,i+2)}
    for(let i=0;i<n;i++){const q=sum.get(ids[i]);p.setXYZ(i,q[0]/q[3],q[1]/q[3],q[2]/q[3])}
   }else{
    const at=new Map(),up=[];const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},pid=[]
    for(let i=0;i<n;i++){const k=p.getX(i).toFixed(4)+','+p.getY(i).toFixed(4)+','+p.getZ(i).toFixed(4);let v=at.get(k);if(v===undefined){v=up.length;up.push(v);at.set(k,v)}pid[i]=v}
    for(let i=0;i<n;i+=3){const a=root(pid[i]);up[root(pid[i+1])]=a;up[root(pid[i+2])]=a}
    const leaves=new Map();for(let i=0;i<n;i+=3){const k=root(pid[i]);if(!leaves.has(k))leaves.set(k,[]);leaves.get(k).push(i,i+1,i+2)}
    if(leaves.size<12){lean.set(key,src);return src}
    let j=0;const grow=Math.min(1.5,1/Math.sqrt(keep))
    for(const l of leaves.values()){if(((j++*.618034)%1)>keep)continue;let x=0,y=0,z=0;for(const i of l){x+=p.getX(i);y+=p.getY(i);z+=p.getZ(i)}x/=l.length;y/=l.length;z/=l.length;for(const i of l){p.setXYZ(i,x+(p.getX(i)-x)*grow,y+(p.getY(i)-y)*grow,z+(p.getZ(i)-z)*grow);out.push(i)}}
   }
   const r2=new T.BufferGeometry();for(const [name,a] of Object.entries(g.attributes)){const s2=a.itemSize,arr=new Float32Array(out.length*s2);out.forEach((i,j)=>{for(let c=0;c<s2;c++)arr[j*s2+c]=a.getComponent(i,c)});r2.setAttribute(name,new T.BufferAttribute(arr,s2))}
   lean.set(key,r2);return r2}
  const LEAN={island_tree:[[0,0,.15],[1,.17],[2,.16]],anthurium:[[null,0,.035]],shrub:[[null,.4]],root:[[null,0,.03]],dead:[[null,0,.03]]}
  // Scanned plants by name: [name, part, u, y, w, scale, yaw, pitch, roll].
  const plants=new Map()
  const plant=(name,i,u,y,w,s=1,a=rnd()*TAU,rx=0,rz=0,sy=s)=>{const k=name+'|'+i;if(!plants.has(k))plants.set(k,[]);plants.get(k).push([u,y,w,s,a,rx,rz,sy])}
  const patch=(u,w,y,n,spread,kinds,s=1)=>{for(let i=0;i<n;i++){const [name,c]=kinds[(rnd()*kinds.length)|0],a=rnd()*TAU,d=spread*Math.sqrt(rnd()),pick=SMALL[name];plant(name,pick?pick[(rnd()*pick.length)|0]:(rnd()*c)|0,u+cos(a)*d,y,w+sin(a)*d,s*(.7+.6*rnd()))}}
  // A whole tree: trunk, leaves and twigs of one scan.
  const tree=(k,u,y,w,s,a=0,rx=0,rz=0)=>{for(const i of [0,1,2])plant('island_tree_0'+k,i,u,y,w,s,a,rx,rz)}
  const wood=n=>/trunk|stump|root/.test(n),stone=n=>/rock/.test(n)
  function finish(){
   for(const [k,list] of plants){const [name,i]=k.split('|');let src=scanGeo[name]?.[+i];if(!src)continue
    {const l=Object.entries(LEAN).find(([q])=>name.startsWith(q))?.[1].find(e=>e[0]===null||e[0]===+i);if(l)src=leaner(k,src,l[1],l[2])}
    const small=!!SMALL[name]
    const tr=name.startsWith('island_tree'),palm=name.startsWith('pachira');let mat
    if(palm)mat=+i<3&&+i!==0?(M.palmBark??=scanMat(name,false,'_bark')):(M.palmLeaf??=scanMat(name,true,'_leaves'));else
    if(tr)mat=+i===1?(M.treeLeaf??=scanMat('island_tree_01',true,'_leaves')):+i===2?(M.treeTwig??=Object.assign(scanMat('island_tree_01',false,'_branches'),{side:T.DoubleSide})):(M['g_'+name]??=scanMat(name,false))
    else mat=M['g_'+name]??=scanMat(name,!(wood(name)||stone(name)))
    if(tr&&+i===1)mat.emissive.setRGB(.05,.06,.022)
    for(const end of [-1,1]){const o=K.many(src,mat,list.filter(e=>(e[2]>0?1:-1)===end),!small);if(!o)continue;o.computeBoundingSphere();o.frustumCulled=true;if(!small&&mat.alphaTest)o.customDepthMaterial=M['d_'+name]??=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mat.map,alphaMap:mat.alphaMap,alphaTest:mat.alphaTest,side:T.DoubleSide})}}
  }
  // Hanging creepers: a few crossed curtains of leaves from a point.
  const vines=(u,y,w,len,wide=.7,a=0,n=2)=>{for(let i=0;i<n;i++)K.wall(M.leaf,u+.05*i*sin(a),y-len/2*(1-.12*i),w+.05*i*cos(a),wide*(1-.1*i),len*(1-.12*i),a+(i%2)*.5)}
  // Upper-floor decals need to know which floor they lie on.
  const onFloor=(feet,f)=>{const was=K.feet;K.feet=feet;f();K.feet=was}
  // Rubble in a heap with a stone skin; `h` high, solid as two stacked boxes.
  function heap(u,w,y,ru,rw,h,mats,{n=70,solidIt=true,slabs=3}={}){
   const list=mats.map(()=>[]);for(let i=0;i<n;i++){const a=rnd()*TAU,d=Math.sqrt(rnd()),k=1-d*d,s=.07+.2*rnd()*(.5+.5*k);list[i%mats.length].push([u+cos(a)*ru*d,y+h*k*(.55+.45*rnd())+s*.2,w+sin(a)*rw*d,s,rnd()*TAU,rnd()*PI,rnd(),s*(.5+.6*rnd())])}
   list.forEach((l,i)=>{const o=K.many(HeapStone,mats[i],l,true);if(o)o.userData.heap=1})
   const g=new T.SphereGeometry(1,18,8,0,TAU,0,PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.12*sin(p.getX(i)*9+p.getZ(i)*7)+.08*sin(p.getZ(i)*17);p.setXYZ(i,p.getX(i)*ru*.92*k,p.getY(i)*h*.78*k,p.getZ(i)*rw*.92*k)}g.computeVertexNormals();geo(lay(g,u,y,w),mats[0],u,y-.02,w)
   for(let i=0;i<slabs;i++){const a=rnd()*TAU;const o=K.bev(mats[0],u+cos(a)*ru*.45,y+h*(.5+.2*i/slabs),w+sin(a)*rw*.45,.9+rnd()*.7,.14,.6+rnd()*.5,a,.02,.3+.5*rnd());o.rotation.x=.4*(rnd()-.5)}
   if(solidIt){solid(u,y+h*.3,w,ru*1.55,h*.6,rw*1.55);solid(u,y+h*.72,w,ru*.95,h*.3,rw*.95)}}
  // A tube through points, smooth: chains, pipes, roots and rails.
  const curve=(pts,rad,mat,n=pts.length*6,seg=7)=>K.dec(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n,rad,seg),mat,0,0,0)
  const links=[]
  const chain=(a,b,drop=0,size=.09)=>{const A=new V(...a),E=new V(...b),C=A.clone().lerp(E,.5);C.y-=drop*2;const cv=new T.QuadraticBezierCurve3(A,C,E),n=Math.max(2,Math.round(cv.getLength()/(size*1.45))),m=new T.Object3D();for(let i=0;i<n;i++){const v=(i+.5)/n,p=cv.getPoint(v),d=cv.getTangent(v);m.position.copy(p);m.quaternion.setFromUnitVectors(new V(0,1,0),d).multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),(i%2)*PI/2));m.scale.setScalar(size/.09);m.updateMatrix();links.push(m.matrix.clone())}}
  const flushChains=()=>{if(!links.length)return;const g=new T.TorusGeometry(.045,.014,5,10);g.scale(.72,1.25,1);const im=new T.InstancedMesh(g,M.metal,links.length);links.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=im.receiveShadow=true;K.D.add(im)}
  return {...t,lay,sheet,wallRun,trim,dado,onWall,flight,balustrade,baluster,plant,patch,tree,vines,onFloor,heap,curve,chain,finish:()=>{finish();flushChains()}}
 }
 const HeapStone=brokenStone(2)
 return {materials,tools}
})()
