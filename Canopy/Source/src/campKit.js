// What the three bandit camps are built from. Each camp has its own look:
// Viper is a log stockade under camouflage nets, Red Ridge is a scrapyard fort
// of sheet iron round a dead truck, Black Creek is a smugglers' landing of
// stilts, boats and black canvas. Layout coordinates are [right, forward] from
// the middle of the yard, with the gate forward.
const CampKit=(()=>{
 const K=TownKit.kit,R=9.6
 let M=null
 const THEMES=[
  {name:'VIPER CAMP',cloth:'viper',ink:'#c9b04a',bg:'#22361c',wrap:0x35491f,mark:'snake',fence:logs},
  {name:'RED RIDGE',cloth:'ridge',ink:'#f0d6b0',bg:'#7a1c14',wrap:0x5e1a14,mark:'fist',fence:sheets},
  {name:'BLACK CREEK',cloth:'creek',ink:'#cfd8d6',bg:'#15191c',wrap:0x1d2226,mark:'hook',fence:planks}]
 function emblem(p,k,x,y,s,ink){
  p.save();p.translate(x,y);p.scale(s,s);p.strokeStyle=p.fillStyle=ink;p.lineWidth=11;p.lineCap=p.lineJoin='round'
  if(k==='snake'){p.beginPath();p.moveTo(-42,44);p.bezierCurveTo(60,52,50,8,0,4);p.bezierCurveTo(-54,-2,-44,-46,14,-42);p.stroke();p.beginPath();p.ellipse(28,-42,20,13,.12,0,TAU);p.fill();p.lineWidth=4;p.beginPath();p.moveTo(46,-40);p.lineTo(62,-44);p.moveTo(54,-42);p.lineTo(62,-35);p.stroke();p.fillStyle='#16210f';p.beginPath();p.arc(33,-46,3.4,0,TAU);p.fill()}
  else if(k==='fist'){p.beginPath();p.moveTo(-52,40);p.lineTo(-14,-30);p.lineTo(4,0);p.lineTo(20,-22);p.lineTo(54,40);p.closePath();p.fill();p.beginPath();p.arc(30,-38,12,0,TAU);p.fill()}
  else{p.beginPath();p.arc(0,14,32,-.2,PI*.98);p.stroke();p.beginPath();p.moveTo(31,10);p.lineTo(31,-44);p.stroke();p.beginPath();p.arc(31,-52,9,0,TAU);p.stroke();p.beginPath();p.moveTo(-31,14);p.lineTo(-44,30);p.moveTo(-31,14);p.lineTo(-18,28);p.stroke()}
  p.restore()
 }
 function banner(t){return canvasTex(256,512,(p,W,H)=>{
  p.fillStyle=t.bg;p.fillRect(0,0,W,H);for(let i=0;i<5200;i++){p.fillStyle=i%2?'#ffffff0c':'#0000001f';p.fillRect(i*71.7%W,i*43.3%H,2,2)}
  p.strokeStyle=t.ink;p.globalAlpha=.75;p.lineWidth=7;p.strokeRect(14,14,W-28,H-28);p.globalAlpha=.92;emblem(p,t.mark,W/2,H*.4,1.5,t.ink);p.fillStyle=t.ink;p.font='bold 34px Georgia';p.textAlign='center';for(const [i,s] of t.name.split(' ').slice(0,2).entries())p.fillText(s,W/2,H*.72+i*42,W-50);p.globalAlpha=1
  for(let i=0;i<24;i++){p.fillStyle='#0006';p.beginPath();p.ellipse(i*83%W,i*197%H,3+i%9,2+i%5,i,0,TAU);p.fill()}})}
 function materials(){
  if(M)return M
  const bark=canvasTex(256,512,(p,W,H)=>{p.fillStyle='#6a5039';p.fillRect(0,0,W,H);for(let i=0;i<900;i++){const x=i*57.7%W,y=i*131.3%H;p.strokeStyle=['#3f2c1ccc','#8c6c4d99','#2c1d12aa','#a5866077'][i%4];p.lineWidth=1+i%3;p.beginPath();p.moveTo(x,y);p.bezierCurveTo(x+6,y+12,x-6,y+26,x+i%9-4,y+30+i%34);p.stroke()}})
  const canvas=(base,seam)=>canvasTex(512,512,(p,W,H)=>{p.fillStyle=base;p.fillRect(0,0,W,H);for(let i=0;i<26;i++){const x=i*97%W,y=i*173%H,r=40+i%70,g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#0000002e':'#ffffff16');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)}
   for(let i=0;i<14000;i++){p.fillStyle=i%2?'#ffffff0d':'#00000018';p.fillRect(Math.random()*W,Math.random()*H,2,1)}p.strokeStyle=seam;p.lineWidth=3;for(const x of [128,384]){p.beginPath();p.moveTo(x,0);p.lineTo(x,H);p.stroke()}p.setLineDash([7,6]);p.lineWidth=1.4;for(const x of [122,134,378,390]){p.beginPath();p.moveTo(x,0);p.lineTo(x,H);p.stroke()}})
  const net=canvasTex(512,512,(p,W,H)=>{p.clearRect(0,0,W,H);p.strokeStyle='#3c4128';p.lineWidth=3;for(let i=0;i<=16;i++){p.beginPath();p.moveTo(i*32,0);p.lineTo(i*32,H);p.moveTo(0,i*32);p.lineTo(W,i*32);p.stroke()}
   for(let i=0;i<760;i++){const x=i*149.7%W,y=i*83.3%H,a=i*1.7,l=12+i%20;p.strokeStyle=['#4f6130','#3a4a22','#69723b','#5d4f2e','#2f3c1c'][i%5];p.lineWidth=7+i%6;p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+l*cos(a),y+l*sin(a),x+l*1.6*cos(a+.7),y+l*1.6*sin(a+.7));p.stroke()}})
  // Where the ground is worn bare. The earth itself is the terrain's own scan.
  const worn=canvasTex(512,512,(p,W,H)=>{
   let s=77;const r=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
   p.fillStyle='#000';p.fillRect(0,0,W,H)
   const blob=(x,y,q,a)=>{const g=p.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,'rgba(255,255,255,'+a+')');g.addColorStop(.55,'rgba(255,255,255,'+a*.8+')');g.addColorStop(1,'rgba(255,255,255,0)');p.fillStyle=g;p.fillRect(x-q,y-q,2*q,2*q)}
   for(let i=0;i<190;i++){const a=r()*TAU,d=sqrt(r())*176;blob(256+d*cos(a),256+d*sin(a),22+r()*44,.42)}
   for(let i=0;i<9;i++)blob(256+(r()-.5)*34,330+i*21,38,.5)
   for(let i=0;i<1500;i++){const a=r()*TAU,d=120+r()*110,q=1+r()*4;p.fillStyle=r()<.5?'#0007':'#ffffff55';p.fillRect(256+d*cos(a),256+d*sin(a),q,q)}})
  const tiled=t=>{const c=t.clone();c.wrapS=c.wrapT=T.RepeatWrapping;c.repeat.set(10,10);c.needsUpdate=true;return c}
  const thin=t=>{t.wrapS=t.wrapT=T.RepeatWrapping;return t},two={side:T.DoubleSide}
  const bag=(burlap||std(0xa08a5c)).clone();bag.color=new T.Color(0x8b8061)
  M={bark:std(0xffffff,{map:thin(bark),bumpMap:bark,bumpScale:1.2,roughness:1}),raw:std(0xc9a678,{roughness:.9,map:fabric}),
   olive:std(0xffffff,{map:thin(canvas('#5c6443','#3a4029')),roughness:.95,...two}),tan:std(0xffffff,{map:thin(canvas('#8d7a55','#5b4d33')),roughness:.95,...two}),black:std(0xffffff,{map:thin(canvas('#2c3032','#171a1b')),roughness:.92,...two}),
   net:std(0xffffff,{map:thin(net),alphaTest:.4,roughness:1,...two}),bag,rope:std(0xa18757,{map:fabric,roughness:1}),
   dirt:std(0xffffff,{map:tiled(maps.forest_ground_06_Diffuse),normalMap:tiled(maps.forest_ground_06_nor_gl),color:0xb3ad9c,alphaMap:worn,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),
   steel:std(0x4c5152,{map:fabric,metalness:.5,roughness:.55}),rustred:std(0x7c3a26,{map:fabric,metalness:.25,roughness:.8}),paint:std(0x8c2419,{map:fabric,metalness:.2,roughness:.62}),drum:std(0x44563a,{map:fabric,metalness:.3,roughness:.6}),blue:std(0x2e4a5c,{map:fabric,metalness:.25,roughness:.6}),
   zinc:(()=>{const z=std(0x8b9493,{normalMap:maps.rusty_corrugated_iron_nor_gl_1k,roughnessMap:fabric,map:fabric,metalness:.45,roughness:.62,side:T.DoubleSide});z.normalScale.set(1.4,1.4);return z})(),
   tyre:std(0x1a1b1b,{map:fabric,roughness:.95}),bone:std(0xded3b6,{roughness:.8}),stone:std(0x716d63,{roughness:1}),ash:std(0x1b1917,{roughness:1}),pot:std(0x202324,{metalness:.5,roughness:.6}),glass:std(0x1b2c30,{roughness:.15,metalness:.2}),
   paper:std(0xd8c799,{roughness:.95})}
  for(const t of THEMES){M[t.cloth]=std(0xffffff,{map:banner(t),roughness:.95,...two})}
  return M
 }

 // ---------- the yard: frames that follow the slope
 function yard(c){
  const g=group(scene,c.x,c.y,c.z);g.userData.reach=26;g.name=c.name
  const f={c,g,X:c.x,Y:c.y,Z:c.z,a:c.face}
  // A frame on the ground at [u,w], turned by `turn` from the camp's heading.
  f.at=(u,w,turn=0,sink=0)=>{
   const X=c.x+u*cos(c.face)+w*sin(c.face),Z=c.z-u*sin(c.face)+w*cos(c.face),Y=ground(X,Z)-sink,q=group(g,X-c.x,Y-c.y,Z-c.z);q.rotation.y=c.face+turn
   return {g:q,X,Y,Z,a:c.face+turn}
  }
  return f
 }
 const m=k=>materials()[k]||TownKit.mat(k)
 const bx=(f,k,x,y,z,w,h,d,hard=false,a=0)=>K.box(f,m(k),x,y,z,w,h,d,hard,a)
 const put=(f,geo,k,x=0,y=0,z=0)=>mesh(f.g,geo,m(k),x,y,z)
 const pole=(f,k,a,b,r,n=7,r2=r)=>{const p=new V(...a),q=new V(...b),d=q.clone().sub(p),geo=new T.CylinderGeometry(r2,r,d.length(),n);geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(upAxis,d.normalize()));geo.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);return put(f,geo,k)}
 const cyl=(f,k,x,y,z,r,h,n=14,top=r)=>put(f,new T.CylinderGeometry(top,r,h,n),k,x,y+h/2,z)
 const rope=(f,pts,r=.012)=>put(f,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),14,r,6,false),'rope')
 // Cloth between four corners, sagging in the middle.
 function cloth(f,k,A,B,C,D,sag=.2,tile=2.2,n=10){
  const geo=new T.PlaneGeometry(1,1,n,n),p=geo.attributes.position,u=geo.attributes.uv,[a,b,c,d]=[A,B,C,D].map(q=>new V(...q)),W=tile?a.distanceTo(b)/tile:1,H=tile?a.distanceTo(d)/tile:1,q=new V(),r=new V()
  for(let i=0;i<p.count;i++){const s=p.getX(i)+.5,t=.5-p.getY(i);q.lerpVectors(a,b,s);r.lerpVectors(d,c,s);q.lerp(r,t);const k2=16*s*(1-s)*t*(1-t);p.setXYZ(i,q.x,q.y-sag*k2+.025*sin(s*17+t*9)*k2,q.z);u.setXY(i,s*W,(1-t)*H)}
  geo.computeVertexNormals();return put(f,geo,k)
 }
 const bagGeos=[]
 function bags(f,x,z,angle,len,rows=3){
  if(!bagGeos.length)for(let i=0;i<4;i++){const t=new T.Group();sandbag(t,0,0,0,0);bagGeos.push(t.children[0].geometry)}
  const n=max(2,Math.round(len/.56)),q=K.sub(f,x,0,z,angle)
  for(let r=0;r<rows;r++){const k=n-(r===rows-1&&rows>2?1:0);for(let i=0;i<k;i++){const X=(i-(k-1)/2)*.56+(r%2?.16:-.06),w=K.world(q,X,0,0),o=mesh(q.g,bagGeos[(i+r)%4],m('bag'),X,ground(w.x,w.z)-f.Y+.12+r*.215,rand(-.03,.03));o.rotation.set(rand(-.05,.05),rand(-.09,.09),rand(-.07,.07))}}
  K.solid(q,0,rows*.11,0,len+.1,rows*.23,.42,0,'sand')
 }

 // ---------- the outer wall. Gaps are left at the gate and the back way out.
 function ring(f,step,fn){
  const n=Math.round(TAU*R/step)
  for(let i=0;i<n;i++){
   const a=(i+.5)*TAU/n,d=abs(Math.atan2(sin(a),cos(a))),back=abs(Math.atan2(sin(a-PI-.35),cos(a-PI-.35)))
   if(d<.21||back<.13)continue
   Smash.house(()=>fn(R*sin(a),R*cos(a),a,TAU*R/n,i,n))
  }
 }
 function logs(f){
  ring(f,1.5,(u,w,a,len,i)=>{
   const q=f.at(u,w,a,.25),H=2.25+.16*sin(i*2.3)
   for(let k=0;k<6;k++){
    const x=(k-2.5)*len/6,h=H+.22*sin(i*5.1+k*2.7),r=.118+.018*sin(k*3.1+i),lean=.03*sin(i+k*4)
    const p=K.world(q,x,0,0),dy=ground(p.x,p.z)-.25-q.Y
    pole(q,'bark',[x,dy,.03*sin(k*9)],[x+lean,h+dy,0],r,8,r*.92);const tip=put(q,new T.ConeGeometry(r*.92,.34,8),'raw',x+lean,h+.17+dy,0)
   }
   for(const y of [.85,1.85]){rope(q,[[-len/2-.06,y,.15],[-len/4,y+.03,.17],[0,y-.02,.16],[len/4,y+.03,.17],[len/2+.06,y,.15]],.02);pole(q,'bark',[-len/2-.1,y-.07,-.15],[len/2+.1,y-.05,-.15],.05,6)}
   K.solid(q,0,1.3,0,len+.06,2.8,.34)
  })
 }
 function sheets(f){
  ring(f,1.72,(u,w,a,len,i)=>{
   const q=f.at(u,w,a,.15),h=2+.3*sin(i*3.7),tilt=.05*sin(i*2.9)
   const o=bx(q,i%5===2?'paint':i%3===1?'tin':'zinc',0,h/2,0,len+.14,h,.05);o.rotation.z=tilt
   if(i%3===0){const o2=bx(q,i%2?'tin':'zinc',rand(-.2,.2),h*.42,.06,len*.62,h*.6,.04);o2.rotation.z=-tilt*2.2}
   pole(q,'rustred',[-len/2,-.2,-.1],[-len/2,h+.35,-.1],.05,6);pole(q,'steel',[-len/2,h*.75,-.12],[len/2,h*.72,-.12],.032,5)
   pole(q,'bark',[0,.05,-1.05],[0,h*.8,-.09],.05,6)
   // Wire coiled along the top.
   const coil=[];for(let k=0;k<=46;k++){const t=k/46;coil.push([(t-.5)*(len+.1),h+.2+.15*cos(t*TAU*6),-.02+.15*sin(t*TAU*6)])}
   put(q,new T.TubeGeometry(new T.CatmullRomCurve3(coil.map(p=>new V(...p))),92,.0085,4,false),'steel')
   if(i%4===1)for(let k=0;k<3;k++){const o3=put(q,new T.TorusGeometry(.27,.1,8,16),'tyre',rand(-.1,.1),.16+k*.2,.42);o3.rotation.x=PI/2}
   K.solid(q,0,h/2,0,len+.06,h+.3,.22,0,'metal')
  })
 }
 function planks(f){
  ring(f,1.8,(u,w,a,len,i)=>{
   const q=f.at(u,w,a,.15),H=1.95+.12*sin(i*2.1)
   for(let k=0;k<7;k++){const x=(k-3)*len/7,h=H+.17*sin(i*7.3+k*3.9);if((i*7+k)%13===5)continue;const o=bx(q,(i+k)%4?'dark':'plank',x,h/2,.03*(k%2),len/7-.025,h,.045);o.rotation.z=.02*sin(k*5+i)}
   pole(q,'bark',[-len/2,-.2,-.09],[-len/2,H+.5,-.09],.085,8);for(const y of [.5,1.5])bx(q,'dark',0,y,-.07,len+.1,.12,.06)
   if(i%3===1)cloth(q,'black',[-len/2,H+.25,.06],[len/2,H+.2,.06],[len/2-.06,.75,.1],[-len/2+.05,.6,.1],-.05,1.6,6)
   if(i%4===2)cloth(q,'net',[-len/2,H+.3,.09],[len/2,H+.26,.09],[len/2,.15,.34],[-len/2,.1,.3],.05,1.5,5)
   K.solid(q,0,1,0,len+.06,2.2,.24)
  })
 }

 // ---------- set pieces
 function skull(f,x,y,z,s=1,a=0){
  const q=K.sub(f,x,y,z,a);const e=(u,v,w,r1,r2,r3)=>{const o=put(q,new T.SphereGeometry(1,12,9),'bone',u*s,v*s,w*s);o.scale.set(r1*s,r2*s,r3*s)}
  e(0,.1,0,.11,.1,.13);e(0,.03,.15,.06,.055,.12);for(const k of [-1,1]){const o=put(q,new T.SphereGeometry(1,8,6),'ash',k*.055*s,.105*s,.085*s);o.scale.set(.028*s,.03*s,.03*s);put(q,new T.TubeGeometry(new T.CatmullRomCurve3([[k*.08,.16,0],[k*.2,.21,-.02],[k*.29,.33,0],[k*.26,.45,.04]].map(p=>new V(...p).multiplyScalar(s))),12,.021*s,7,false),'bone')}
 }
 function gate(f,t){
  const q=f.at(0,R-.05)
  for(const s of [-1,1]){
   const p=K.world(q,s*1.95,0,0),dy=ground(p.x,p.z)-q.Y
   pole(q,'bark',[s*1.95,dy-.3,0],[s*1.9,3.55,0],.19,10,.16);K.solid(q,s*1.93,1.6,0,.4,3.4,.4);pole(q,'bark',[s*1.95,dy+.1,-1.1],[s*1.92,2.1,-.1],.08,7)
   for(const y of [.7,1.75,3.1])put(q,new T.TorusGeometry(.185,.026,6,16).rotateX(PI/2),'rope',s*1.92,y,0)
   cloth(q,t.cloth,[s*1.95-.4,3.02,.22],[s*1.95+.4,3.02,.22],[s*1.95+.36,1.45,.25],[s*1.95-.37,1.4,.25],-.06,0,8)
   TownKit.kit.lantern(K.sub(q,s*1.5,2.62,.1),0,0,0,.85)
  }
  pole(q,'bark',[-2.5,3.35,0],[2.5,3.42,0],.13,9);pole(q,'bark',[-2.3,2.98,-.02],[2.3,3.02,-.02],.08,8)
  const name=canvasTex(1024,256,(p,W,H)=>{p.fillStyle='#4a3522';p.fillRect(0,0,W,H);for(let i=0;i<420;i++){p.strokeStyle=i%2?'#2b1c10aa':'#7d5d3c77';p.lineWidth=1+i%2;const y=i*61.3%H;p.beginPath();p.moveTo(0,y);p.lineTo(W,y+8*sin(i));p.stroke()}p.fillStyle='#0008';p.fillRect(0,H/2-2,W,4);emblem(p,t.mark,110,H/2,1.35,t.ink);emblem(p,t.mark,W-110,H/2,1.35,t.ink);p.fillStyle=t.ink;p.font='bold 108px Impact,Arial Black,sans-serif';p.textAlign='center';p.fillText(t.name,W/2,H/2+40,W-440);p.globalCompositeOperation='destination-over'})
  const sign=mesh(q.g,new T.BoxGeometry(2.5,.62,.07),std(0xffffff,{map:name,roughness:.9}),0,3.78,.08);sign.rotation.z=.025
  skull(q,0,4.08,.1,1.35);skull(q,-2.35,3.5,.05,.85,.3);skull(q,2.35,3.56,.05,.85,-.3)
 }
 function tower(f,u,w,turn,roofKind){
  const q=f.at(u,w,turn,.1),H=3.3,S=1.05
  for(const a of [-1,1])for(const b of [-1,1]){pole(q,'bark',[a*S*1.25,-.1,b*S*1.25],[a*S*.92,H+2.15,b*S*.92],.1,8,.08);K.solid(q,a*S*1.2,1,b*S*1.2,.24,2.2,.24)}
  for(const b of [-1,1]){pole(q,'bark',[-S*1.2,.35,b*S*1.2],[S*1.02,H-.25,b*S],.05,6);pole(q,'bark',[S*1.2,.35,b*S*1.2],[-S*1.02,H-.25,b*S],.05,6);pole(q,'bark',[b*S*1.2,.35,-S*1.2],[b*S,H-.25,S*1.02],.05,6)}
  for(let i=0;i<9;i++)bx(q,'plank',(i-4)*.27,H,0,.25,.07,2.45);for(const b of [-1,1])bx(q,'dark',0,H-.1,b*.95,2.4,.14,.12)
  for(const [x,z,a] of [[0,S*1.08,0],[0,-S*1.08,0],[S*1.08,0,PI/2],[-S*1.08,0,PI/2]]){if(z<0)continue;const r=K.sub(q,x,H,z,a);for(const y of [.45,.95])bx(r,'dark',0,y,0,2.2,.08,.06);for(let i=0;i<8;i++)bx(r,'plank',(i-3.5)*.275,.47,.03,.2,.9,.03)}
  K.roof(q,roofKind,'hip',-1.65,1.65,-1.65,1.65,H+2.1,.95)
  pole(q,'bark',[-.28,0,-1.95],[-.28,H+.6,-1.12],.042,7);pole(q,'bark',[.28,0,-1.95],[.28,H+.6,-1.12],.042,7);for(let i=0;i<10;i++){const k=i/10;pole(q,'raw',[-.3,.25+i*.34,-1.95+.78*k+.04],[.3,.25+i*.34,-1.95+.78*k+.04],.024,6)}
  K.lantern(K.sub(q,.75,H+.04,.7),0,0,0,1)
  // A lookout's stool and a flapping net on one side.
  bx(q,'dark',-.3,H+.25,-.2,.36,.05,.36);for(const s of [-1,1])bx(q,'dark',-.3+s*.13,H+.13,-.2,.05,.22,.3)
  cloth(q,'net',[-1.3,H+.95,1.16],[1.3,H+.95,1.16],[1.5,H-1.05,1.5],[-1.45,H-1.2,1.45],.1,1.5,7)
 }
 // The boss's quarters: a wall tent, open at the front, furnished.
 function command(f,t,canvasKind){
  const q=f.at(0,-5.3,0,.02),W=4.7,D=3.5,h=1.75,r=2.95
  for(let i=0;i<9;i++)bx(q,'plank',(i-4)*W/9,.07,0,W/9-.02,.08,D);bx(q,'dark',0,.02,0,W+.06,.1,D+.06)
  for(const s of [-1,1])for(const e of [-1,1]){pole(q,'bark',[s*W/2,0,e*D/2],[s*W/2,h,e*D/2],.055,7);rope(q,[[s*W/2,h,e*D/2],[s*(W/2+.55),h*.5,e*(D/2+.22)],[s*(W/2+1),.02,e*(D/2+.4)]]);pole(q,'raw',[s*(W/2+1),-.1,e*(D/2+.4)],[s*(W/2+1.06),.22,e*(D/2+.42)],.026,6)}
  for(const e of [-1,1])pole(q,'bark',[0,0,e*D/2],[0,r,e*D/2],.065,8);pole(q,'bark',[0,r,-D/2-.15],[0,r,D/2+.15],.055,8)
  for(const s of [-1,1]){
   cloth(q,canvasKind,[0,r+.05,-D/2-.28],[0,r+.05,D/2+.28],[s*(W/2+.34),h-.14,D/2+.28],[s*(W/2+.34),h-.14,-D/2-.28],.13,2.3,12)
   cloth(q,canvasKind,[s*W/2,h,-D/2],[s*W/2,h,D/2],[s*(W/2+.03),.02,D/2],[s*(W/2+.03),.02,-D/2],.0,2.3,6)
   const v=s*(W/2+.34);for(let i=0;i<8;i++)cloth(q,canvasKind,[v,h-.13,-D/2-.28+i*(D+.56)/8],[v,h-.13,-D/2-.28+(i+1)*(D+.56)/8],[v+.02*s,h-.3,-D/2-.24+(i+.93)*(D+.56)/8],[v+.02*s,h-.3,-D/2-.24+(i+.07)*(D+.56)/8],0,2.3,2)
   K.solid(q,s*W/2,h/2,0,.12,h,D)
  }
  cloth(q,canvasKind,[-W/2,h,-D/2],[W/2,h,-D/2],[W/2,.02,-D/2-.02],[-W/2,.02,-D/2-.02],.02,2.3,6);K.solid(q,0,h/2,-D/2,W,h,.12)
  for(const e of [-1,1]){const tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-W/2,h,0,W/2,h,0,0,r,0],3));tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,W/2.3,0,W/4.6,.5],2));tri.computeVertexNormals();put(q,tri,canvasKind,0,0,e*(D/2+.01))}
  // Flaps tied back.
  for(const s of [-1,1]){cloth(q,canvasKind,[s*W/2,h,D/2+.02],[s*(W/2-.95),h,D/2+.02],[s*(W/2-.32),.55,D/2+.22],[s*W/2,.5,D/2+.08],.02,2.3,6);put(q,new T.TorusGeometry(.12,.018,6,14),'rope',s*(W/2-.17),.68,D/2+.14)}
  // Cot, table with a map, lantern, trunk, rug and the camp's colours on the back wall.
  const cot=K.sub(q,-1.62,.11,-.45);bx(cot,'dark',0,.36,0,.84,.06,1.95);cloth(cot,canvasKind==='black'?'tan':'olive',[-.42,.43,-.95],[.42,.43,-.95],[.42,.43,.95],[-.42,.43,.95],.05,1.4,6);bx(cot,'linen',0,.47,-.72,.58,.13,.36);cloth(cot,t.cloth,[-.45,.49,-.1],[.45,.49,-.1],[.5,.28,.98],[-.5,.3,.98],-.04,0,6);for(const a of [-1,1])for(const b of [-1,1])bx(cot,'dark',a*.36,.17,b*.88,.06,.36,.06);K.solid(cot,0,.25,0,.9,.5,1.95)
  const table=K.sub(q,1.35,.11,-1.1);bx(table,'plank',0,.76,0,1.5,.055,.78);for(const a of [-1,1])for(const b of [-1,1])bx(table,'dark',a*.66,.37,b*.31,.07,.74,.07);bx(table,'dark',0,.68,0,1.36,.07,.62);K.solid(table,0,.4,0,1.5,.8,.78)
  const map=cloth(table,'paper',[-.52,.795,-.28],[.3,.795,-.3],[.34,.795,.3],[-.5,.795,.26],-.012,.8,5);cyl(table,'brass',.5,.79,.16,.04,.09,10);pole(table,'steel',[-.1,.81,.1],[.26,.812,-.06],.008,5);K.lantern(K.sub(table,.56,.79,-.2),0,0,0,.8)
  prop(q.g,'WoodenChair_01',1.75,.11,-.35,PI-.5,1)
  put(q,new T.PlaneGeometry(.92,1.75),t.cloth,0,1.5,-D/2+.07)
  cloth(q,t.cloth,[-.95,.125,.0],[.95,.125,.0],[.95,.125,1.45],[-.95,.125,1.45],-.004,0,4)
  return q
 }
 function shelter(f,u,w,turn,k,bed){
  const q=f.at(u,w,turn),W=2.7
  for(const s of [-1,1]){pole(q,'bark',[s*W/2,-.1,.85],[s*W/2,1.75,.8],.05,7);pole(q,'bark',[s*W/2,-.1,-1],[s*W/2,.62,-.95],.045,7);pole(q,'bark',[s*W/2,1.72,.95],[s*W/2,.56,-1.15],.04,7)}
  pole(q,'bark',[-W/2-.15,1.74,.82],[W/2+.15,1.74,.82],.045,7)
  cloth(q,k,[-W/2-.2,1.8,1.05],[W/2+.2,1.8,1.05],[W/2+.24,.42,-1.4],[-W/2-.22,.42,-1.4],.17,2.2,10)
  for(const s of [-1,1])rope(q,[[s*(W/2+.2),1.78,1.05],[s*(W/2+.45),.9,1.45],[s*(W/2+.62),.02,1.85]])
  for(const s of [-.65,.62]){cloth(q,s<0?'tan':bed,[s-.36,.07,-.95],[s+.36,.07,-.95],[s+.36,.07,.75],[s-.36,.07,.75],-.07,1.2,6);const o=put(q,new T.CylinderGeometry(.13,.13,.6,12).rotateZ(PI/2),'olive',s,.17,-.72);}
  K.barrelAt(q,W/2+.45,-.3,.85);bx(q,'dark',-W/2-.35,.16,.1,.45,.3,.32,false,.4)
 }
 function firepit(f,u,w,live){
  const q=f.at(u,w)
  for(let i=0;i<11;i++){const a=i*TAU/11,o=put(q,new T.DodecahedronGeometry(.15+.03*(i%3)),'stone',.6*cos(a),.05,.6*sin(a));o.rotation.set(i,i*2,0);o.scale.y=.75}
  cyl(q,'ash',0,-.02,0,.52,.05,16);for(let i=0;i<5;i++){const a=i*TAU/5+.3;pole(q,'ash',[.36*cos(a),.05,.36*sin(a)],[-.05*cos(a),.42,-.05*sin(a)],.05,6)}
  for(let i=0;i<3;i++){const a=i*TAU/3+.5;pole(q,'bark',[.74*cos(a),-.05,.74*sin(a)],[.03*cos(a),1.5,.03*sin(a)],.027,6)}
  pole(q,'steel',[0,1.45,0],[0,.92,0],.008,5);const pot=put(q,new T.SphereGeometry(.21,16,9,0,TAU,PI*.42,PI*.58),'pot',0,.82,0);put(q,new T.TorusGeometry(.195,.013,6,20).rotateX(PI/2),'pot',0,.87,0)
  for(const [a,l] of [[.9,1.7],[2.9,1.5],[4.9,1.6]]){const s=K.sub(q,1.75*sin(a),0,1.75*cos(a),a);pole(s,'bark',[-l/2,.2,0],[l/2,.21,.03],.19,10);for(const e of [-1,1])cyl(s,'raw',0,0,0,.001,.001,3);K.solid(s,0,.2,0,l,.42,.38)}
  const p=K.world(q,0,0,0);live(p.x,p.y,p.z)
  for(const [x,z] of [[1.05,.9],[-1.1,.6]])cyl(q,'pot',x,0,z,.07,.1,10)
 }
 function nest(f,u,w,turn){
  const q=f.at(u,w,turn);bags(q,0,.55,0,1.9,4);bags(q,-1.02,.02,PI/2,1.15,3);bags(q,1.02,.02,PI/2,1.15,3)
  const gun=Arsenal.worldModel(8);gun.position.set(0,1.16,.42);gun.rotation.y=PI;gun.scale.setScalar(1.15);q.g.add(gun);for(const s of [-1,1])pole(q,'steel',[0,1.14,.75],[s*.2,.92,.82],.012,5)
  bx(q,'drum',-.55,.16,-.35,.34,.26,.2,false,.2);for(let i=0;i<7;i++)pole(q,'brass',[.3+.09*(i%3),.02,-.3+i*.07],[.35+.09*(i%3),.02,-.27+i*.07],.011,5)
 }
 function rack(f,u,w,turn,guns){
  const q=f.at(u,w,turn);for(const s of [-1,1]){pole(q,'bark',[s*1,-.1,-.2],[s*1,1.35,.02],.05,7);pole(q,'bark',[s*1,-.1,.35],[s*1,1.1,-.02],.045,7)}
  bx(q,'dark',0,1.03,.02,2.1,.08,.1);bx(q,'dark',0,.14,.18,2.1,.07,.2);K.solid(q,0,.6,.05,2.1,1.2,.45)
  guns.forEach((g,i)=>{const o=Arsenal.worldModel(g);o.position.set((i-(guns.length-1)/2)*.42,.62,.17);o.rotation.set(-PI/2-.13,0,0);q.g.add(o)})
  cloth(q,'net',[-1.3,1.75,-.4],[1.3,1.75,-.4],[1.35,1.25,.75],[-1.35,1.3,.7],.12,1.5,6);for(const s of [-1,1]){pole(q,'bark',[s*1.3,-.1,-.42],[s*1.3,1.76,-.4],.035,6);pole(q,'bark',[s*1.36,-.1,.75],[s*1.36,1.28,.72],.035,6)}
 }
 function barrels(f,u,w,list){const q=f.at(u,w);for(const [x,z,k,tip] of list){const b=K.sub(q,x,tip?.3:0,z,tip||0);const o=put(b,new T.CylinderGeometry(.29,.29,.88,18),k,0,tip?0:.44,0);if(tip)o.rotation.x=PI/2;for(const y of [-.3,0,.3]){const r=put(b,new T.TorusGeometry(.293,.013,6,20),k,0,tip?0:.44+y,tip?y:0);if(!tip)r.rotation.x=PI/2}K.solid(b,0,tip?0:.44,0,.58,tip?.58:.88,tip?.88:.58,0,'metal')}}
 function stack(f,u,w,turn,n=4){const q=f.at(u,w,turn);for(const [x,y,z,a,s] of [[0,0,0,.05,1.15],[1.02,0,.06,-.12,1.1],[.5,.62,.02,.3,1.05],[-.1,0,.85,.5,.9]].slice(0,n)){prop(q.g,'old_military_crate',x,y,z,a,s);K.solid(q,x,y+.3*s,z,.85*s,.62*s,.7*s,a)}}
 function netRoof(f,pts,k='net'){
  const q=f.at(0,0),h=pts.map(([u,w,y])=>{const p=K.world(q,u,0,w);return [u,ground(p.x,p.z)-q.Y+y,w]});for(const [x,y,z] of h)pole(q,'bark',[x,-.5,z],[x,y,z],.055,7)
  cloth(q,k,...h,.45,1.7,14)
 }

 // ---------- one big thing per camp
 function cage(f,u,w,turn){
  const q=f.at(u,w,turn),W=2.1,H=1.9
  for(const s of [-1,1]){for(let i=0;i<=8;i++){const x=(i/8-.5)*W;if(!(s>0&&i>2&&i<6))pole(q,'bamboo',[x,0,s*W/2],[x,H,s*W/2],.036,7);pole(q,'bamboo',[s*W/2,0,x],[s*W/2,H,x],.036,7)}for(const y of [.12,1,H]){pole(q,'bamboo',[-W/2-.15,y,s*W/2],[W/2+.15,y,s*W/2],.045,7);pole(q,'bamboo',[s*W/2,y,-W/2-.15],[s*W/2,y,W/2+.15],.045,7)}}
  const d=K.sub(q,-.28,0,W/2+.03,-1.15);for(let i=0;i<4;i++)pole(d,'bamboo',[i*.24,.1,0],[i*.24,H-.12,0],.03,7);for(const y of [.2,.95,1.65])pole(d,'bamboo',[-.04,y,0],[.78,y,0],.034,7)
  for(let i=0;i<9;i++)pole(q,'bamboo',[(i/8-.5)*W,H+.03,-W/2-.1],[(i/8-.5)*W,H+.03,W/2+.1],.033,6);cloth(q,'tan',[-1.2,H+.1,-1.2],[.4,H+.1,-1.2],[.5,H+.09,1.2],[-1.2,H+.09,1.2],.03,1.6,6)
  for(const s of [-1,1])for(const e of [-1,1])put(q,new T.TorusGeometry(.065,.016,6,12),'rope',s*W/2,1,e*W/2)
  cloth(q,'straw'in M?'straw':'thatch',[-.95,.05,-.95],[.3,.05,-.95],[.3,.05,.6],[-.95,.05,.6],-.06,1.2,5);cyl(q,'clay',.65,0,-.6,.1,.16,10);skull(q,.7,.0,.35,.8,.6)
  for(const [x,z,w2,d2] of [[0,-W/2,W,.12],[-W/2,0,.12,W],[W/2,0,.12,W]])K.solid(q,x,.95,z,w2,1.9,d2);K.solid(q,-.78,.95,W/2,.6,1.9,.12);K.solid(q,.72,.95,W/2,.68,1.9,.12)
 }
 function truck(f,u,w,turn){
  const q=f.at(u,w,turn,.06),wheel=(x,z,flat)=>{const o=put(q,new T.TorusGeometry(.33,.13,10,22),'tyre',x,flat?.31:.4,z);o.rotation.y=PI/2;if(flat)o.scale.set(1,.82,1);const h=put(q,new T.CylinderGeometry(.21,.21,.16,14).rotateZ(PI/2),'rustred',x,flat?.31:.4,z);put(q,new T.CylinderGeometry(.07,.07,.2,8).rotateZ(PI/2),'steel',x,flat?.31:.4,z)}
  for(const s of [-1,1]){wheel(s*.86,1.75,s>0);wheel(s*.86,-1.35);wheel(s*.86,-2.15,s<0);bx(q,'steel',s*.42,.62,-.25,.12,.16,5)}
  // Cab, bonnet, grille and mudguards.
  const r=(k,x,y,z,a,b,c,e=.06)=>mesh(q.g,new B.RoundedBoxGeometry(a,b,c,3,e),m(k),x,y,z)
  r('drum',0,1.02,1.72,1.15,.62,1.35,.14);r('drum',0,1.12,.72,1.75,.85,.95,.09);for(const s of [-1,1]){r('drum',s*.8,1.8,.36,.1,.72,.12,.03);r('drum',s*.8,1.8,1.1,.09,.72,.09,.03);const g=put(q,new T.TorusGeometry(.48,.13,7,14,PI),'drum',s*.84,.46,1.75);g.rotation.y=PI/2;g.scale.set(1,1,1.5);const l=put(q,new T.CylinderGeometry(.14,.1,.12,14).rotateX(PI/2),'steel',s*.64,1.1,2.42);put(q,new T.CircleGeometry(.115,14),s>0?'glass':'ash',s*.64,1.1,2.485)}
  r('rustred',0,2.2,.72,1.78,.09,.98,.04);bx(q,'glass',-.4,1.78,1.16,.72,.56,.02);bx(q,'steel',0,1.8,1.16,.05,.6,.05);for(let i=0;i<7;i++)bx(q,'ash',-.36+i*.12,1,2.405,.05,.42,.02);bx(q,'steel',0,.62,2.5,1.9,.18,.1);bx(q,'dark',0,1.3,.35,1.5,.6,.12)
  const door=K.sub(q,.9,0,1.1,.85);const o=mesh(door.g,new B.RoundedBoxGeometry(.07,.95,.82,2,.02),m('drum'),0,1.2,-.42)
  // Load bed with hoops and half a canvas.
  for(let i=0;i<7;i++)bx(q,i===4?'dark':'plank',-.87+i*.29,.83,-1.55,.27,.07,3.3);for(const s of [-1,1]){for(let i=0;i<3;i++)bx(q,'plank',s*1.02,1.02+i*.22,-1.55,.05,.19,3.3);for(let i=0;i<4;i++)bx(q,'steel',s*1.06,1.22,-.1-i*.97,.04,.8,.07)}
  for(let i=0;i<4;i++){const h=put(q,new T.TorusGeometry(1.02,.024,6,20,PI),'steel',0,1.62,-.05-i*1);h.scale.y=.95}
  for(let i=0;i<8;i++){const a=i*PI/8,b=(i+1)*PI/8,P=(t,z)=>[1.05*cos(t),1.62+.99*sin(t),z];if(i<6)cloth(q,'tan',P(a,-1.1),P(b,-1.1),P(b,-3.15),P(a,-3.15),.04,2,4)}
  bx(q,'dark',.45,1.06,-2.2,.6,.4,.5);bx(q,'drum',-.4,1.06,-2.4,.5,.42,.42);K.solid(q,0,1.1,-.35,2.1,2.2,5.5,0,'metal')
  for(const [x,y,z,a] of [[-1.55,.16,1.4,0],[-1.6,.4,1.35,.2]]){const t=put(q,new T.TorusGeometry(.33,.13,10,20),'tyre',x,y,z);t.rotation.x=PI/2}
 }
 function boat(f,u,w,turn,flip){
  const q=f.at(u,w,turn),s=K.sub(q,0,flip?.72:.34,0);s.g.rotation.x=flip?PI:0;if(flip)s.g.rotation.z=.06
  const L=2.05,n=16,rows=7,pos=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){const t=i/n*2-1,w2=.56*(1-abs(t)**2.6),rise=.2*t*t*t*t;for(let j=0;j<=rows;j++){const a=PI*j/rows,x=-w2*cos(a),y=-.36*sin(a)**.8*(1-.55*abs(t)**3)+rise+.2;pos.push(x,y,t*L);uv.push(i/n*2.2,j/rows)}}
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const a=i*(rows+1)+j,b=a+rows+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();put(s,geo,flip?'dark':'blue')
  for(const e of [-1,1]){const rim=[];for(let i=0;i<=12;i++){const t=i/12*2-1;rim.push(new V(e*.56*(1-abs(t)**2.6),.2+.2*t**4,t*L))}put(s,new T.TubeGeometry(new T.CatmullRomCurve3(rim),24,.026,6,false),'plank')}
  for(const z of [-.95,0,.9])bx(s,'plank',0,.14,z,.98*(1-(abs(z)/L)**2.6)+.02,.035,.24)
  if(flip)for(const z of [-1.15,1.15]){pole(q,'bark',[-.75,-.1,z],[.1,.52,z],.05,6);pole(q,'bark',[.75,-.1,z],[-.1,.52,z],.05,6)}
  else{pole(q,'raw',[.1,.5,-1.5],[.32,.56,1.1],.024,6);bx(q,'raw',.34,.57,1.3,.15,.02,.42);cloth(q,'net',[-.5,.62,.1],[.5,.62,.15],[.62,.2,1.1],[-.55,.25,1.05],-.1,1.2,5)}
  K.solid(q,0,.4,0,1.2,.9,3.8)
 }
 function landing(f,u,w,turn){
  const q=f.at(u,w,turn),H=.95,W=3.4,D=2.6
  for(const a of [-1,0,1])for(const b of [-1,1])pole(q,'bark',[a*W*.47,-.5,b*D*.46],[a*W*.47,H+2.15,b*D*.46],.085,8)
  for(let i=0;i<11;i++)bx(q,i%4===1?'dark':'plank',(i-5)*W/11,H,0,W/11-.02,.07,D+.2);for(const b of [-1,1])bx(q,'dark',0,H-.11,b*D*.46,W+.2,.15,.1)
  for(let i=0;i<4;i++)bx(q,'plank',-W*.28,.12+i*.22,D/2+.72-i*.2,1,.06,.26);K.roof(q,'tin','side',-W/2-.35,W/2+.35,-D/2-.4,D/2+.45,H+2.1,.62)
  for(let i=0;i<9;i++)bx(q,i%3?'dark':'plank',(i-4)*W/9,H+1.05,-D*.46,W/9-.02,2,.04);for(const s of [-1,1])for(let i=0;i<5;i++)bx(q,i%2?'dark':'plank',s*W*.47,H+.18+i*.22,0,.04,.2,D*.9)
  cloth(q,'black',[W*.1,H+2.1,D*.48],[W*.48,H+2.1,D*.48],[W*.46,H+.35,D*.5],[W*.12,H+.3,D*.52],.05,1.6,6);K.lantern(K.sub(q,-W*.1,H+1.75,D*.4),0,0,0,.9)
  for(const [x,y,z,a] of [[.95,H+.04,-.7,.1],[.1,H+.04,-.75,-.1],[.55,H+.58,-.72,.25]])prop(q.g,'old_military_crate',x,y,z,a,.95)
  K.solid(q,0,H/2+.1,0,W+.1,H+.1,D+.1);K.solid(q,0,H+1,-D*.46,W,2,.1)
 }
 function washing(f,a,b){const q=f.at(0,0),p=K.world(q,a[0],0,a[1]),r=K.world(q,b[0],0,b[1]),A=[a[0],ground(p.x,p.z)-q.Y+1.9,a[1]],C=[b[0],ground(r.x,r.z)-q.Y+1.85,b[1]],P=t=>[mix(A[0],C[0],t),mix(A[1],C[1],t)-.5*t*(1-t),mix(A[2],C[2],t)]
  for(const e of [A,C])pole(q,'bark',[e[0],-.5,e[2]],[e[0],e[1]+.1,e[2]],.045,6);rope(q,[0,.25,.5,.75,1].map(P),.008)
  ;[['linen',.12,.3,.6],['olive',.36,.28,.75],['crimson',.6,.26,.5],['tan',.8,.3,.68]].forEach(([k,t,w2,h])=>{const L=hypot(C[0]-A[0],C[2]-A[2]),x=P(t),y=P(t+w2/L*1.6);cloth(q,k,x,y,[y[0],y[1]-h,y[2]],[x[0],x[1]-h+.06,x[2]],.03,1.4,4)})}
 function floor(f){
  const c=f.c,S=13.2,n=44,geo=new T.PlaneGeometry(2*S,2*S,n,n).rotateX(-PI/2),p=geo.attributes.position
  for(let i=0;i<p.count;i++){const u=p.getX(i),w=p.getZ(i),X=c.x+u*cos(c.face)+w*sin(c.face),Z=c.z-u*sin(c.face)+w*cos(c.face);p.setXYZ(i,X-c.x,ground(X,Z)-c.y+.035,Z-c.z)}
  geo.computeVertexNormals();const o=mesh(scene,geo,m('dirt'),c.x,c.y,c.z);o.receiveShadow=true;o.renderOrder=1;return o
 }

 // ---------- the three camps
 function build(c,i,fire){
  const t=THEMES[i%3],f=yard(c),canvasKind=['olive','tan','black'][i%3]
  materials();c.floor=floor(f);t.fence(f);gate(f,t)
  tower(f,-6.1,5.5,.35,['thatch','tin','tin'][i%3]);command(f,t,canvasKind);firepit(f,.5,1.5,fire)
  shelter(f,-6.5,-1.5,PI/2,canvasKind,t.cloth==='viper'?'jade':'crimson');nest(f,3.5,7.3,0)
  // The yard rack holds ordinary guns; the camp's own gun hangs in the boss's tent.
  rack(f,-4.3,-5.8,.5,[[1,0,4,5],[5,0,1,6],[3,0,4,5]][i%3].map(k=>k||2))
  bags(f.at(-2.9,8.1,-.1),0,0,0,1.7,3)
  if(i%3===0){
   cage(f,6.2,3.9,-.5);shelter(f,6.6,-1.7,-PI/2,'tan','jade');netRoof(f,[[-5,-3.2,2.9],[5.4,-3.4,3.1],[5,.6,2.6],[-4.6,.4,2.7]])
   barrels(f,4.9,-6,[[0,0,'drum'],[.62,.1,'rustred'],[.2,.62,'drum']]);stack(f,-7.4,1.4,.3,3);washing(f,[3.4,-7.6],[7.2,-4.6])
  }else if(i%3===1){
   truck(f,6.3,2.2,.12);barrels(f,-3.9,3.4,[[0,0,'paint'],[.7,.15,'rustred'],[.1,.8,'drum',.4]]);stack(f,5.4,-5.9,-.4,4);netRoof(f,[[-4.8,-3.1,2.8],[4,-3.2,3],[3.8,-.3,2.6],[-4.4,-.2,2.6]],'tan')
   barrels(f,-7.5,1.5,[[0,0,'blue'],[.62,0,'drum'],[.3,.58,'paint']])
   const q=f.at(-1.9,6.2);for(let k=0;k<4;k++){const o=put(q,new T.TorusGeometry(.3,.12,9,18),'tyre',-.2,.12+k*.22,0);o.rotation.x=PI/2}K.solid(q,-.2,.45,0,.8,.95,.8)
  }else{
   landing(f,6.1,-1.6,-PI/2+.1);boat(f,6.5,3.9,.35,false);boat(f,-7.1,1.5,.25,true);stack(f,3.9,-6.4,.2,4);washing(f,[-3.6,4],[-6.9,3])
   barrels(f,3.1,3.9,[[0,0,'blue'],[.63,.12,'drum'],[.3,.66,'rustred',.9]]);netRoof(f,[[-4.8,-3.2,2.8],[3.6,-3.3,3],[3.4,-.2,2.5],[-4.4,-.3,2.6]],'black')
  }
  f.g.traverse(o=>{if(o.isSprite)o.visible=false})
  consolidate(f.g)
  // Crates stand on their own: inside the boss's tent, and out in the yard.
  const spot=(u,w)=>{const X=c.x+u*cos(c.face)+w*sin(c.face),Z=c.z-u*sin(c.face)+w*cos(c.face);return [X,ground(X,Z),Z]}
  const [ax,,az]=spot(.15,-6.35),[lx,ly,lz]=i%3===1?spot(3.3,-2.2):spot(4.7,1.2),base=spot(0,-5.3)[1]
  const A=Crates.add('a'+i,'arms',ax,base+.1,az,c.face,{locked:true,loot:()=>Crates.campLoot(i,true)}),L=Crates.add('b'+i,'loot',lx,ly-.02,lz,c.face-.5,{locked:true,loot:()=>Crates.campLoot(i,false)})
  A.camp=L.camp=i
  // The camp's own gun on two pegs, on the right-hand wall of the boss's tent
  // as you walk in, clear of the table and chair. Take it with E.
  const [wx,,wz]=spot(2.22,-4.85)
  Crates.mount('w'+i,7+i%3,wx,base+1.32,wz,c.face-PI/2)
  return f
 }
 // Each thing in a camp breaks on its own. The sandbags and the fire stay.
 const own=fn=>(...a)=>Smash.house(()=>fn(...a))
 gate=own(gate);tower=own(tower);command=own(command);shelter=own(shelter);rack=own(rack);barrels=own(barrels);stack=own(stack)
 netRoof=own(netRoof);cage=own(cage);truck=own(truck);boat=own(boat);landing=own(landing);washing=own(washing)
 return {build,THEMES,materials}
})()
