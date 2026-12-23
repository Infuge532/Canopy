// 2.32: Last Stop, 34 x 54 m, for 2v2. The end of an underground line, shut for
// the night and half stripped, with rain coming down the street stairs.
//  low   two platforms, a dead train to fight through, the live track between
//        them in its trench, and a service tunnel with plant rooms behind
//  high  the ticket hall over the platforms, open to the track at two wells,
//        and a row of shops with a back stair down to the tunnel
// Every 45 seconds a train comes through (LastStopTrain, below).
// Both ends are the same. u runs across, w from end to end; heights in metres.
const LastStop=(()=>{
 const UP=3.8,DEEP=-1.1,TOP=7.1,LOWC=3.5
 // The live track: its middle, half the train's width, half the trench's.
 const TRACK={u:-.6,half:1.45,from:-2.6,to:1.4}
 const sunk=(u,w)=>abs(w)>13.9&&abs(w)<15.9
 const levels=mapLevels([
  // platform, train and the rooms people start in; steps cut down to the track
  {u0:-17.5,u1:TRACK.from,w0:-27.5,w1:27.5,h:0,once:true,cut:(u,w)=>u>-4.4&&sunk(u,w)},
  {u0:-4.4,u1:TRACK.from,w0:13.9,w1:15.9,ax:'u',h:0,h2:DEEP},
  {u0:TRACK.from,u1:TRACK.to,w0:-27.5,w1:27.5,h:DEEP,once:true},
  {u0:TRACK.to,u1:3.2,w0:13.9,w1:15.9,ax:'u',h:DEEP,h2:0},
  {u0:TRACK.to,u1:17.5,w0:-20.6,w1:20.6,h:0,once:true,cut:(u,w)=>u<3.2&&sunk(u,w)},
  // the wide stairs, the dead escalator, and the back stair out of the tunnel
  {u0:-9.6,u1:-6.4,w0:11.9,w1:18.6,ax:'w',h:UP,h2:0},{u0:4.3,u1:5.9,w0:11.9,w1:18.6,ax:'w',h:UP,h2:0},
  {u0:9.2,u1:10.9,w0:2,w1:8.4,ax:'w',h:0,h2:UP},
  // the hall round its wells; the shops round the back stair
  {u0:-13.4,u1:6.1,w0:-12,w1:12,h:UP,once:true,cut:(u,w)=>u>-2.5&&u<1.3&&abs(w)>4.6&&abs(w)<10.4},
  {u0:6.1,u1:17.3,w0:-13.4,w1:13.4,h:UP,once:true,cut:(u,w)=>u>9.2&&u<10.9&&abs(w)>2&&abs(w)<8.4}])
 const info={name:'Last Stop',best:'2v2',light:.64,end:25.2,blocks:[4,5],light3:[-1.7,7.8],zone:{u:-8,w:0,r:2.2,h:0},stage:{u:-8,w:-3.4,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}}
 const spawns=[[-10.2,25.2],[-5.6,25.2],[-12.2,23],[-3.9,23]]

 // ---------- surfaces and printed matter, all drawn here, all invented
 let done=false,q=33211
 const r=()=>(q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296
 const pic=(w,h,draw)=>{const t=canvasTex(w,h,draw);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
 const blots=(c,W,H,n,rgb,a,s0,s1)=>{for(let i=0;i<n;i++){const x=r()*W,y=r()*H,s=s0+(s1-s0)*r();for(const X of [x-W,x,x+W])for(const Y of [y-H,y,y+H]){if(X<-s||Y<-s||X>W+s||Y>H+s)continue;const g=c.createRadialGradient(X,Y,0,X,Y,s);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.fillRect(X-s,Y-s,s*2,s*2)}}}
 const speck=(c,W,H,n,cols,a0,a1,s0,s1)=>{for(let i=0;i<n;i++){c.globalAlpha=a0+(a1-a0)*r();c.fillStyle=cols[i%cols.length];const s=s0+(s1-s0)*r()**2;c.beginPath();c.ellipse(r()*W,r()*H,s,s*(.35+.65*r()),r()*PI,0,TAU);c.fill()}c.globalAlpha=1}
 const drips=(c,W,H,n,rgb,a)=>{for(let i=0;i<n;i++){const x=r()*W,y=r()*H*.7,l=H*(.1+.4*r()),g=c.createLinearGradient(0,y,0,y+l);g.addColorStop(0,`rgba(${rgb},${a*r()})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.fillRect(x,y,1+r()*7,l)}}
 const bump=(w,h,draw,k)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#808080';g.fillRect(0,0,w,h);draw(g,w,h);const im=g.getImageData(0,0,w,h),s=im.data,H=new Float32Array(w*h);for(let i=0;i<w*h;i++)H[i]=s[i*4]/255
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,dx=(H[y*w+(x+1)%w]-H[y*w+(x+w-1)%w])*k,dy=(H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x])*k,l=1/Math.sqrt(dx*dx+dy*dy+1);s[i*4]=(-dx*l*.5+.5)*255;s[i*4+1]=(dy*l*.5+.5)*255;s[i*4+2]=(l*.5+.5)*255;s[i*4+3]=255}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
 const SIGNS=['MERCER END','WAY OUT','PLATFORM 1','PLATFORM 2','TICKETS','NO ENTRY','NEWS','CORNER COFFEE','STAFF ONLY','MIND THE GAP','EXIT TO STREET','DANGER LIVE RAIL','NO TRAINS','PUMP ROOM','SWITCH ROOM','LINE CLOSED','STAND BACK','LAST TRAIN 23:58','OUT OF ORDER','FIRE HOSE']
 const sign=s=>SIGNS.indexOf(s)
 function materials(M){
  if(done)return;done=true
  const two={side:T.DoubleSide},scan=(name,o)=>Real.pack?Real.skin(std(0xffffff,two),name,{side:T.DoubleSide,...o}):std(0x99968c,two)
  const aged=(m,k)=>{if(BuildFinish.kinds[k]){BuildFinish.age(m,k);stainable(m,true)}return m}
  // White wall tiles, sixteen to a pattern across, a few gone, the grout black.
  const N=16,tile=(c,W,H,f)=>{const a=W/N,b=a/2;for(let j=0;j<N*2;j++)for(let i=-1;i<N;i++)f(i*a+(j%2)*a/2,j*b,a,b,i,j)}
  const lost=new Set();for(let i=0;i<11;i++)lost.add(((r()*N)|0)+','+((r()*N*2)|0))
  const wallTile=(tint,name)=>{const m=std(0xffffff,{map:pic(1024,1024,(c,W,H)=>{c.fillStyle='#34322c';c.fillRect(0,0,W,H)
    tile(c,W,H,(x,y,a,b,i,j)=>{const k=r(),gone=lost.has(i+','+j),v=(k-.5)*16;c.fillStyle=gone?'#6b6355':`rgb(${tint.map(n=>n+v|0)})`;c.fillRect(x+1.5,y+1.5,a-3,b-3);if(!gone&&k>.93){c.strokeStyle='rgba(40,34,26,.7)';c.lineWidth=1;c.beginPath();c.moveTo(x+r()*a,y+2);c.lineTo(x+r()*a,y+b-2);c.stroke()}})
    blots(c,W,H,40,'96,82,52',.15,60,220);blots(c,W,H,8,'34,32,24',.16,40,150);drips(c,W,H,90,'62,46,24',.4);speck(c,W,H,1500,['#2b261c','#7d6b4c'],.1,.45,.6,3)}),
    normalMap:bump(1024,1024,(c,W,H)=>{c.fillStyle='#3a3a3a';c.fillRect(0,0,W,H);tile(c,W,H,(x,y,a,b,i,j)=>{const g=lost.has(i+','+j)?70:190+r()*26;c.fillStyle=`rgb(${g|0},${g|0},${g|0})`;c.fillRect(x+2,y+2,a-4,b-4)})},2.4),roughness:.34,envMapIntensity:1,...two});return aged(m,'real_inside')}
  M.statTile=wallTile([204,203,192]);M.statGreen=wallTile([52,92,82])
  M.statFloor=scan('interior_tiles',{kind:'real_floor',tint:0xb9b8b0,rough:.6,scale:.5});M.hallFloor=scan('floor_tiles_06',{kind:'real_floor',rough:.7,scale:.7,tint:0xd2d0c8})
  M.statSlab=scan('dirty_concrete',{kind:'real_floor',vary:true,tint:0x9d9c96,rough:.85});M.statConc=scan('concrete_layers_02',{kind:'real_wall',tint:0xa9a7a0});M.statPlaster=scan('damaged_plaster',{kind:'real_inside',tint:0xb4b2a8,scale:1.4});M.panel=scan('sheet_grey',{kind:'real_metal',metal:.45,tint:0xa9aeae,rough:.7,scale:1.3})
  M.shopWall=scan('peel_green',{kind:'real_inside',tint:0xc6cabd});M.trackBed=scan('leaf_scattered_gravel',{kind:'real_floor',vary:true,tint:0x6d6a66});M.escStep=scan('metal_plate',{kind:'real_metal',metal:.4,tint:0x8d8f8f,rough:.8})
  M.trainOut=scan('sheet_grey',{kind:'real_metal',metal:.35,tint:0xd6dadb,rough:.75,scale:1.6});M.trainBand=scan('sheet_teal',{kind:'real_metal',metal:.12,tint:0xb9d0d0});M.trainIn=scan('sheet_white',{kind:'real_metal',metal:.05,tint:0xc9c6b8,scale:1.9});M.trainDoor=scan('sheet_yellow',{kind:'real_metal',metal:.1,tint:0xc8b98e})
  M.lino=aged(std(0xffffff,{map:pic(512,512,(c,W,H)=>{c.fillStyle='#565b59';c.fillRect(0,0,W,H);speck(c,W,H,5200,['#6d7170','#1c1e1d','#8a8063'],.3,.9,.6,2.2);blots(c,W,H,22,'16,14,10',.4,20,120)}),roughness:.55,...two}),'real_floor')
  M.moquette=std(0xffffff,{map:pic(256,256,(c,W,H)=>{c.fillStyle='#26333f';c.fillRect(0,0,W,H);for(let j=0;j<8;j++)for(let i=0;i<8;i++){c.fillStyle=['#7c3b2a','#3f5f6b','#a08a4a','#1a232b'][(i*3+j*5)%4];c.fillRect(i*32+6,j*32+10,20,9);c.fillRect(i*32+12,j*32+4,8,22)}blots(c,W,H,20,'10,10,10',.5,10,60);speck(c,W,H,2600,['#0d0f10','#b0a68c'],.1,.4,.5,1.2)}),normalMap:maps.hessian_380_nor_gl_1k,roughness:1,...two})
  M.steelPole=std(0xffffff,{map:pic(256,256,(c,W,H)=>{c.fillStyle='#83857f';c.fillRect(0,0,W,H);for(let i=0;i<900;i++){c.fillStyle=`rgba(${r()<.5?'30,28,24':'190,190,182'},${.05+.12*r()})`;c.fillRect(r()*W,r()*H,1,8+r()*60)}blots(c,W,H,16,'48,36,20',.4,8,50);speck(c,W,H,160,['#4a2f1a','#22201c'],.3,.8,.5,2.4)}),metalness:.62,roughness:.42,envMapIntensity:.5})
  // What people drop: papers, tickets, cups, wrappers.
  M.refuse=std(0xffffff,{map:pic(1024,1024,(c,W,H)=>{c.clearRect(0,0,W,H);const at=(x,y,a,f)=>{c.save();c.translate(x,y);c.rotate(a);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=9;c.shadowOffsetY=3;f();c.restore()}
   for(let i=0;i<9;i++)at(110+r()*800,110+r()*800,r()*TAU,()=>{const w=100+r()*50,h=w*1.3;c.fillStyle=['#b1aa95','#a39a82','#bdb8a6'][i%3];c.beginPath();c.moveTo(-w/2,-h/2+r()*12);c.lineTo(w/2,-h/2);c.lineTo(w/2-r()*14,h/2);c.lineTo(-w/2+r()*22,h/2-r()*18);c.fill();c.shadowColor='transparent';c.fillStyle='rgba(30,28,24,.8)';c.fillRect(-w*.4,-h*.42,w*.8,h*.09);c.fillStyle='rgba(50,46,40,.55)';for(let k=0;k<3;k++)for(let j=0;j<15;j++)c.fillRect(-w*.4+k*w*.28,-h*.26+j*h*.044,w*(.18+.06*r()),2);c.fillStyle='rgba(60,58,54,.7)';c.fillRect(-w*.12,-h*.24,w*.5,h*.26);blots(c,w,h,3,'60,44,22',.4,20,60)})
   for(let i=0;i<70;i++)at(20+r()*980,20+r()*980,r()*TAU,()=>{c.fillStyle=['#c8bfa2','#b86a4a','#8fa0a2','#d1cbb8','#7b8a5a'][i%5];const w=9+r()*20;c.fillRect(-w/2,-w*.24,w,w*.48)})
   for(let i=0;i<16;i++)at(50+r()*920,50+r()*920,r()*TAU,()=>{c.fillStyle='#c9c3b2';c.beginPath();c.moveTo(-14,-24);c.lineTo(14,-24);c.lineTo(10,24);c.lineTo(-10,24);c.fill();c.fillStyle='#7a3324';c.fillRect(-12,-8,24,14)})
   speck(c,W,H,900,['#2a241b','#6b604b','#171511'],.4,.95,1,5)}),transparent:true,alphaTest:.04,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,roughness:.9});M.railTop=std(0x5d5b57,{metalness:.85,roughness:.28});M.black=std(0x0c0d0d,{roughness:.8});M.handRubber=std(0x161615,{roughness:.6})
  M.tactile=aged(std(0xffffff,{map:pic(256,256,(c,W,H)=>{c.fillStyle='#a48628';c.fillRect(0,0,W,H);for(let j=0;j<6;j++)for(let i=0;i<6;i++){c.fillStyle='#c09c34';c.beginPath();c.arc((i+.5)*W/6,(j+.5)*H/6,12,0,TAU);c.fill()}speck(c,W,H,500,['#3a3018','#6f5a20','#d9bd62'],.15,.6,.6,3)}),normalMap:bump(256,256,(c,W,H)=>{c.fillStyle='#555';c.fillRect(0,0,W,H);c.filter='blur(2px)';c.fillStyle='#fff';for(let j=0;j<6;j++)for(let i=0;i<6;i++){c.beginPath();c.arc((i+.5)*W/6,(j+.5)*H/6,12,0,TAU);c.fill()}},2.4),roughness:.7}),'real_floor')
  // Standing water. It mirrors the station itself: one picture taken all round
  // from the platform the first time the map is shown (LastStopTrain.mirror).
  const pools=pic(512,512,(c,W,H)=>{c.fillStyle='#000';c.fillRect(0,0,W,H);c.filter='blur(5px)';c.fillStyle='#d0d0d0';for(let i=0;i<34;i++){const a=r()*TAU,d=r()**.7*W*.3,k=W*(.05+.1*r());c.beginPath();c.ellipse(W/2+Math.cos(a)*d,H/2+Math.sin(a)*d,k,k*(.5+.5*r()),r()*PI,0,TAU);c.fill()}c.filter='none'}),still=()=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{mask:{value:pools},seen:{value:null},from:{value:new V()},lo:{value:new V()},hi:{value:new V()},on:{value:0},lamp:Radiance.uniforms.giLamp},
   vertexShader:'varying vec2 q;varying vec3 p;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:`uniform sampler2D mask;uniform samplerCube seen;uniform vec3 from,lo,hi;uniform float on,lamp;varying vec2 q;varying vec3 p;
    void main(){float a=smoothstep(.12,.62,texture2D(mask,q).r);if(a<.01)discard;vec3 e=normalize(p-cameraPosition),n=normalize(vec3(.0035*sin(p.x*5.+p.z*3.),1.,.0035*sin(p.z*4.6-p.x*3.4)));vec3 r=reflect(e,n);
     vec3 t=max((hi-p)/r,(lo-p)/r);vec3 at=p+r*min(min(t.x,t.y),t.z)-from;float f=.24+.76*pow(1.-max(0.,-e.y),2.4);
     vec3 c=textureCube(seen,vec3(-at.x,at.yz)).rgb;c=min(c*1.9,vec3(5.))*lamp;gl_FragColor=vec4(mix(vec3(.004,.005,.005),c,f*on),a*mix(.72,.97,f));}`});m.userData.gi=true;return m}
  M.standing=still();M.standHall=still();M.standBack=still();M.standTunnel=still()
  // Lamps. Tubes dim together with the mains (LastStopTrain), one kind stutters.
  for(const m of ['map','normalMap'])M.tactile[m]?.repeat.set(6,6)
  M.tube=std(0x1c1f20,{emissive:0xe2efff,emissiveIntensity:3.4,roughness:.4});M.tubeBad=std(0x1c1f20,{emissive:0xd8e6f4,emissiveIntensity:2.2,roughness:.4});M.tubeDead=std(0x8b8d88,{roughness:.4});M.tubeWarm=std(0x2a2214,{emissive:0xffd9a0,emissiveIntensity:2.6,roughness:.4})
  // Enamel plates, four by eight on a sheet.
  const plates=(lit)=>pic(2048,2048,(c,W,H)=>{c.fillStyle='#000';c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';SIGNS.forEach((s,i)=>{const x=(i%4)*512,y=((i/4)|0)*256,warn=/DANGER|NO ENTRY|STAND|OUT OF|FIRE/.test(s),name=i===0,shop=/NEWS|COFFEE/.test(s),time=/23:58|CLOSED|NO TRAINS/.test(s)
    c.fillStyle=time?'#0b0b09':name?'#e4dfce':warn?'#8e2b20':shop?'#2d4a40':'#1c2f3f';c.fillRect(x,y,512,256);c.strokeStyle=time?'#22221c':name?'#1c2f3f':'#d8d2bf';c.lineWidth=10;c.strokeRect(x+16,y+16,480,224)
    c.fillStyle=time?'#ffab2e':name?'#1c2f3f':'#ece6d4';c.font=(time?'bold 74px "Courier New"':'bold 86px Arial');c.fillText(s,x+256,y+(name?118:128),430);if(name){c.fillStyle='#a5472c';c.fillRect(x+16,y+176,480,40);c.fillStyle='#ece6d4';c.font='bold 26px Arial';c.fillText('END OF THE LINE',x+256,y+197)}
    if(!lit&&!time){c.save();c.beginPath();c.rect(x,y,512,256);c.clip();c.translate(x,y);blots(c,512,256,10,'60,44,24',.35,20,110);drips(c,512,256,12,'70,40,18',.6);speck(c,512,256,130,['#3c1f10','#5d3a20'],.4,.9,1,6);c.restore()}})})
  M.plates=std(0xffffff,{map:plates(false),roughness:.42,metalness:.1});const lp=plates(true);M.litSign=std(0x222222,{map:lp,emissive:0xffffff,emissiveMap:lp,emissiveIntensity:1.5,roughness:.4})
  // Posters: eight designs in four conditions.
  const poster=(c,x,y,k,worn)=>{const W=256,H=384;c.save();c.beginPath();c.rect(x,y,W,H);c.clip();c.translate(x,y);const pal=[['#d9c79a','#a4482c','#23333b'],['#1f3d4a','#e0b45a','#e9e2cc'],['#8c2f24','#eddcb6','#1b1a18'],['#dfe1d4','#3c6a58','#1d2a26'],['#25241f','#c9502f','#e8dcbc'],['#c98f3c','#2a2a26','#f0e6ca'],['#5b7f8c','#f0e9d6','#22313a'],['#e8ddc2','#6d2f3a','#2a2420']][k];c.fillStyle=pal[0];c.fillRect(0,0,W,H);c.fillStyle=pal[1]
   if(k===0){for(let i=0;i<11;i++){c.beginPath();c.moveTo(128,210);const a=PI+i*PI/10;c.arc(128,210,150,a,a+.15);c.fill()}}else if(k===1){c.beginPath();c.arc(128,150,72,0,TAU);c.fill();c.fillStyle=pal[0];c.beginPath();c.arc(152,136,62,0,TAU);c.fill()}else if(k===2){for(let i=0;i<6;i++)c.fillRect(30+i*34,250-i*32,22,i*32+20)}else if(k===3){c.beginPath();c.moveTo(20,260);c.lineTo(100,90);c.lineTo(150,190);c.lineTo(180,130);c.lineTo(240,260);c.fill()}else if(k===4){c.beginPath();c.ellipse(128,160,40,92,.5,0,TAU);c.fill();c.fillStyle=pal[2];c.fillRect(60,150,136,8)}else if(k===5){c.fillRect(70,70,116,150);c.fillStyle=pal[2];c.fillRect(84,86,88,60);c.beginPath();c.arc(100,200,10,0,TAU);c.arc(156,200,10,0,TAU);c.fill()}else if(k===6){for(let i=0;i<5;i++){c.beginPath();c.ellipse(128,120+i*30,96-i*10,14,0,0,TAU);c.fill()}}else{c.beginPath();c.moveTo(128,60);for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,R=i%2?38:92;c.lineTo(128+R*Math.cos(a),155+R*Math.sin(a))}c.fill()}
   c.textAlign='center';c.fillStyle=pal[2];c.font='bold 34px Georgia';c.fillText(['SUNDAY FAIR','NIGHT ROUTES','GRAIN BANK','HIGH TARN','THE LONG ROOM','RIDE LATER','STILL WATER','GRAND DRAW'][k],128,306,226);c.font='15px Arial';c.fillText(['on the river ground','every hour till four','save what you sow','two hours by rail','six nights only','return after nine','bathing pools open','one ticket, one week'][k],128,336);c.font='bold 13px Arial';c.fillText('MERCER LINE',128,364)
   if(worn){blots(c,W,H,5+worn*4,'56,44,28',.3,20,100);drips(c,W,H,worn*7,'40,34,24',.6);c.fillStyle='#8d8673';for(let i=0;i<worn*worn;i++){const X=r()*W,Y=r()*H;c.beginPath();c.moveTo(X,Y);let a=r()*TAU;for(let j=0;j<7;j++){a+=TAU/7;const R=(10+r()*34)*worn*.45;c.lineTo(X+Math.cos(a)*R,Y+Math.sin(a)*R)}c.fill()}speck(c,W,H,150*worn,['#2a2418','#cfc6ac'],.2,.6,.6,3)}c.restore()}
  const sheetOf=lit=>pic(1024,3072,(c,W,H)=>{for(let i=0;i<32;i++)poster(c,(i%4)*256,((i/4)|0)*384,i%8,lit?0:(i/8|0)+(i%3?0:1))})
  M.poster=std(0xffffff,{map:sheetOf(false),roughness:.8});const lm=sheetOf(true);M.litPoster=std(0x222222,{map:lm,emissive:0xffffff,emissiveMap:lm,emissiveIntensity:.55,roughness:.3})
  // The lit front of a drinks machine: rows of cans behind glass, a keypad.
  const vend=pic(512,1024,(c,W,H)=>{c.fillStyle='#10181c';c.fillRect(0,0,W,H);c.fillStyle='#b23a2a';c.fillRect(0,0,W,120);c.fillStyle='#f2e8d0';c.font='bold 78px Arial';c.textAlign='center';c.fillText('COLD DROP',W/2,88,440);for(let j=0;j<5;j++){c.fillStyle='#2b3539';c.fillRect(24,150+j*132,350,122);for(let i=0;i<6;i++){if(r()<.18)continue;c.fillStyle=['#c4452f','#3f7fa0','#d0a53a','#5a8f56','#b9bcb8','#7a4a86'][(i+j*2)%6];c.fillRect(34+i*57,172+j*132,42,88);c.fillStyle='rgba(255,255,255,.4)';c.fillRect(40+i*57,172+j*132,7,88)}c.fillStyle='#e8e2cc';c.fillRect(24,262+j*132,350,9)}c.fillStyle='#3a4246';c.fillRect(396,150,92,300);c.fillStyle='#7dd6a0';c.fillRect(406,164,72,34);c.fillStyle='#c9ccc6';for(let j=0;j<4;j++)for(let i=0;i<3;i++)c.fillRect(408+i*25,216+j*30,18,20);c.fillStyle='#050606';c.fillRect(40,850,330,110)})
  M.vendFront=std(0x444444,{map:vend,emissive:0xffffff,emissiveMap:vend,emissiveIntensity:1.05,roughness:.3})
  M.goods=['#8f3a2c','#c29a43','#3d6478','#5d7a4c','#b7b3a4','#6a4a3a'].map(c=>std(new T.Color(c),{roughness:.7,map:maps.cracked_concrete_wall_diff_1k}))
  M.graffiti=std(0xffffff,{map:pic(1024,512,(c,W,H)=>{c.clearRect(0,0,W,H);c.lineCap=c.lineJoin='round';const run=(col,wide,y,k)=>{c.strokeStyle=col;c.lineWidth=wide;c.globalAlpha=.85;c.beginPath();for(let i=0;i<=80;i++){const t=i/80;c.lineTo(80+t*860,y+90*Math.sin(t*19+k)*Math.cos(t*7+k)+40*Math.sin(t*41))}c.stroke()};run('#16191c',62,250,1);run('#b9502f',44,250,1);run('#e2d9bd',9,244,1);run('#3d7c86',15,390,2.4);c.globalAlpha=1;drips(c,W,H,30,'30,30,30',.5);c.globalCompositeOperation='destination-out';speck(c,W,H,900,['#000'],.3,1,.6,5)}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,roughness:.8})
 }

 function build(t0){
  GrandKit.materials(t0.M);materials(t0.M)
  const t=GrandKit.tools(t0),{X,Y,Z,M,K,P,PB,solid,geo,sheet,wallRun,trim,onWall,flight,onFloor,curve,chain,crates,crate,trash,tanks,locker,bin,boxes,pallet,drums,barrel,jersey}=t
  const ends=[-1,1],off=(u,w,a,x,z)=>[u+x*cos(a)+z*sin(a),w-x*sin(a)+z*cos(a)]
  const plate=(s,u,y,w,wd,a=0,lit=false)=>{const h=wd/2;K.dbev(M.metal,u-sin(a)*.018,y,w-cos(a)*.018,wd+.05,h+.05,.03,a,.008);K.wall(lit?M.litSign:M.plates,u,y,w,wd,h,a,sign(s))}
  let posterAt=3;const poster=(u,y,w,a,wd=1,lit=false)=>{const k=posterAt=(posterAt*5+7)%32,h=wd*1.5;K.dbev(lit?M.steelPole:M.metal,u-sin(a)*.03,y,w-cos(a)*.03,wd+.1,h+.1,.05,a,.012);K.wall(lit?M.litPoster:M.poster,u,y,w,wd,h,a,k);if(lit)K.wall(M.pane,u+sin(a)*.03,y,w+cos(a)*.03,wd,h,a)}
  // A tube light: housing, tube, and what the bake is told about it.
  const tube=(u,y,w,a=0,{mat=M.tube,power=1,reach=9,len=1.25,warm=false}={})=>{K.dbev(M.enamel,u,y+.05,w,len+.12,.06,.16,a,.012);K.dbev(M.enamel,u,y+.01,w,len+.02,.03,.24,a,.01);const [cu,cw]=[cos(a)*len/2,-sin(a)*len/2];for(const k of [-.055,.055])K.bar([u-cu+sin(a)*k,y-.03,w-cw+cos(a)*k],[u+cu+sin(a)*k,y-.03,w+cw+cos(a)*k],.016,mat,8)
   if(mat===M.tubeDead)return;K.glow(warm?'warm':'cool',u,y-.06,w);lamps.push(new V(X+u,Y+y-.1,Z+w));K.bulbs.push({x:X+u,y:Y+y-.2,z:Z+w,cool:!warm,reach,power})}
  const slab=(top,under,u0,u1,w0,w1,y,th=.3,s=2.32)=>{if(top)sheet(top,u0,u1,w0,w1,y,{s});if(under)sheet(under,u0,u1,w0,w1,y-th,{down:true});const n=Math.max(1,Math.ceil((w1-w0)/8));for(let i=0;i<n;i++){const a=mix(w0,w1,i/n),b=mix(w0,w1,(i+1)/n);solid((u0+u1)/2,y-th/2,(a+b)/2,u1-u0,th,b-a)}}
  const frame=(run,h,mat=M.steel,y0=0)=>{const d=run.th+.08;for(const k of [-1,1]){const [u,w]=run.at(h.s+k*(h.w/2+.03));K.bev(mat,u,y0+(h.y||0)+h.h/2,w,.08,h.h,d,run.ang,.012)}const [u,w]=run.at(h.s);K.bev(mat,u,y0+(h.y||0)+h.h+.04,w,h.w+.14,.1,d,run.ang,.012);if(h.y>0)K.bev(mat,u,y0+h.y-.03,w,h.w+.14,.06,d+.04,run.ang,.012)}
  const pane=(run,h,y0=0,mat=M.pane)=>{const [u,w]=run.at(h.s);K.wall(mat,u,y0+(h.y||0)+h.h/2,w,h.w-.02,h.h-.02,run.ang)}
  const rect=(s,w,y,h)=>({s,w,y,h,kind:'door'})

  // ---------- floors and ceilings
  const floorAt=(m,u0,u1,w0,w1,h=0)=>{sheet(m,u0,u1,w0,w1,h);solid((u0+u1)/2,h-.2,(w0+w1)/2,u1-u0,.4,w1-w0)}
  for(const s of ends){const W=(a,b)=>s>0?[a,b]:[-b,-a]
   floorAt(M.statFloor,-13.3,-4.4,...W(0,20.5));floorAt(M.statFloor,-4.4,TRACK.from,...W(0,13.9));floorAt(M.statFloor,-4.4,TRACK.from,...W(15.9,20.5));floorAt(M.statSlab,-13.3,TRACK.from,...W(20.5,27.3))
   floorAt(M.statFloor,TRACK.to,3.2,...W(0,13.9));floorAt(M.statFloor,TRACK.to,3.2,...W(15.9,20.4));floorAt(M.statFloor,3.2,6.1,...W(0,20.4));floorAt(M.statSlab,6.1,17.2,...W(0,20.4))
   floorAt(M.trackBed,TRACK.from,TRACK.to,...W(0,27.4),DEEP);floorAt(M.black,-17.2,-13.3,...W(0,20.5),-.02)
   // the hall and shops overhead
   slab(M.hallFloor,M.statConc,-13.4,-2.5,...W(0,12),UP);slab(M.hallFloor,M.statConc,-2.5,1.3,...W(0,4.6),UP);slab(M.hallFloor,M.statConc,-2.5,1.3,...W(10.4,12),UP);slab(M.hallFloor,M.statConc,1.3,6.1,...W(0,12),UP)
   slab(M.statSlab,M.statConc,6.1,9.2,...W(0,13.4),UP);slab(M.statSlab,M.statConc,10.9,17.2,...W(0,13.4),UP);slab(M.statSlab,M.statConc,9.2,10.9,...W(0,2),UP);slab(M.statSlab,M.statConc,9.2,10.9,...W(8.4,13.4),UP)
   slab(null,M.statConc,6.1,17.2,...W(13.4,20.6),UP);slab(null,M.statConc,-17.2,-13.3,...W(0,20.6),UP);slab(null,M.statConc,-17.2,-2.7,...W(20.4,27.4),UP);slab(null,M.statConc,-2.9,1.7,...W(20.4,27.5),3.3)
   slab(null,M.statPlaster,-13.5,6.2,...W(0,20.6),TOP+.3);slab(null,M.statPlaster,6.2,17.2,...W(0,13.5),TOP+.3)
   // edges of the slabs: a painted steel channel
   K.bev(M.steel,-3.6,UP-.15,s*12,19.4,.34,.1,0,.012);for(const u of [-2.5,1.3])K.bev(M.steel,u,UP-.15,s*7.5,.1,.34,5.8,0,.012);for(const w of [4.6,10.4])K.bev(M.steel,-.6,UP-.15,s*w,3.9,.34,.1,0,.012);for(const u of [9.2,10.9])K.bev(M.steel,u,UP-.15,s*5.2,.08,.32,6.4,0,.01);K.bev(M.steel,10.05,UP-.15,s*2,1.7,.32,.08,0,.01)
   // beams under the hall, ribs under the high roof
   for(const w of [1.5,4.6,7.7,10.8]){K.bev(M.statConc,-7.9,LOWC-.14,s*w,10.8,.28,.34,0,.03);K.bev(M.statConc,3.7,LOWC-.14,s*w,4.7,.28,.34,0,.03)}
   for(const w of [2.4,7.2,12,16.8])K.bev(M.statConc,-3.6,TOP-.16,s*w,19.4,.34,.42,0,.04)
   for(const w of [2,6,10])K.bev(M.statConc,11.6,TOP-.12,s*w,10.8,.24,.3,0,.03)
   for(const w of [3,9,15])K.bev(M.statConc,11.6,LOWC-.1,s*w,10.8,.2,.3,0,.03)}

  // ---------- the live track: rails, sleepers, the third rail, its edges
  for(let i=0;i<78;i++)K.bev(i%6===2?M.statConc:M.timber,TRACK.u,DEEP+.05,-27+i*.7,2.5,.12,.24,.012*sin(i*5),.02)
  for(const k of ends){K.bev(M.metal,TRACK.u+k*.72,DEEP+.13,0,.13,.05,54.4,0,.01);K.bev(M.metal,TRACK.u+k*.72,DEEP+.19,0,.03,.09,54.4,0,.008);K.bev(M.railTop,TRACK.u+k*.72,DEEP+.245,0,.07,.035,54.4,0,.01)}
  for(let i=0;i<18;i++){const w=-25.6+i*3;if(abs(abs(w)-14.9)<2)continue;K.bev(M.yellowPaint,.62,DEEP+.32,w,.2,.05,2.9,0,.01);K.bev(M.metal,.62,DEEP+.2,w,.06,.14,2.96,0,.008);K.bev(M.enamel,.62,DEEP+.12,w+1,.1,.14,.1,0,.02)}
  K.floor(M.oil,TRACK.u,0,1.1,30,0,.03);for(const s of ends){K.floor(M.refuse,TRACK.u,s*9,2.4,4,s,.03);wet(TRACK.u-.2,s*19,1.8,5,0,.02);wet(TRACK.u,s*3,1.4,3.4,.1,.02)}
  for(const s of ends)for(const [u,k] of [[TRACK.from,-1],[TRACK.to,1]])for(const [a,b] of [[0,13.9],[15.9,20.5]]){const m=s*(a+b)/2,L=b-a
   PB(M.statConc,u+k*.11,DEEP/2-.06,m,.22,-DEEP-.12,L,true,0,0,.02);K.bev(M.statSlab,u+k*.16,-.05,m,.42,.12,L,0,.025);K.bev(M.enamel,u+k*.2,.006,m,.16,.014,L,0,.003);K.bev(M.tactile,u+k*.62,.006,m,.4,.016,L,0,.004);K.wall(M.grimeRun,u-k*.004,DEEP/2,m,L,.9,-k*PI/2)}
  // Track crossings: steps cut down each side, with chains to either hand.
  for(const s of ends){flight({a:[TRACK.from,s*14.9],b:[-4.4,s*14.9],h0:DEEP,h1:0,wide:2,mat:M.statConc,rise:.183,base:DEEP-.1});flight({a:[TRACK.to,s*14.9],b:[3.2,s*14.9],h0:DEEP,h1:0,wide:2,mat:M.statConc,rise:.183,base:DEEP-.1})
   K.bev(M.timber,TRACK.u,DEEP+.16,s*14.9,1.3,.1,1.9,0,.015);for(const k of ends)K.bev(M.timber,TRACK.u+k*1.15,DEEP+.16,s*14.9,.7,.1,1.9,0,.015)
   for(const e of ends)for(const [a,b] of [[-4.5,-2.75],[1.55,3.3]]){const w=s*14.9+e*1.05;PB(M.statConc,(a+b)/2,DEEP/2,w,b-a,-DEEP,.12,true,0,0,.015);K.rail([a,0,w],[b,0,w],.95,M.rail,.9)}
   for(const e of ends){plate('DANGER LIVE RAIL',e<0?-4.55:3.35,1.35,s*13.7,.7,s>0?PI:0);K.bar([e<0?-4.55:3.35,0,s*13.72],[e<0?-4.55:3.35,1.6,s*13.72],.025,M.steelPole,8)}}
  // Tunnel mouths, and the dark beyond them.
  for(const s of ends){for(const [u,k] of [[-2.8,-1],[1.55,1]]){PB(M.statConc,u,1.1,s*24,.24,4.5,6.9,true,0,0,.02);K.bar([u-k*.18,1.2,s*20.7],[u-k*.18,1.2,s*27.4],.035,M.cable,6);K.bar([u-k*.18,1.4,s*20.7],[u-k*.18,1.4,s*27.4],.03,M.cable,6)}
   PB(M.statTile,-.65,5.25,s*20.5,4.7,3.9,.3,true,0,0,.01);plate('NO ENTRY',-.65,3.95,s*20.33,.9,s>0?PI:0)
   K.dbev(M.black,TRACK.u,1,s*27.7,4.6,4.6,.2,0,.01);K.bev(M.statConc,TRACK.u,3.32,s*20.45,5,.7,.5,0,.05);K.bev(M.hazard,TRACK.u,2.93,s*20.2,4.2,.12,.05,0,.01);K.dec(new T.CylinderGeometry(.09,.09,.08,16).rotateX(PI/2),M.redBulb,1.25,2.2,s*20.32);K.glow('red',1.25,2.2,s*20.22)}

  // ---------- walls below
  for(const s of ends){
   // between the platform and the rooms at the ends
   const end=wallRun({a:[-13.4,s*20.5],b:[-2.9,s*20.5],y1:TOP,t:.3,front:M.statTile,back:M.statTile,plain:M.statConc,holes:[rect(1.9,1.7,0,2.5),rect(5.25,2,1.05,1.25),rect(8.4,1.7,0,2.5)]})
   for(const h of end.holes)frame(end,h);pane(end,end.holes[1],0,M.dirtyPane);for(const k of ends)trim(end,M.statGreen,1.02,.14,.03,k);plate('MERCER END',-8.1,3.1,s*20.33,2.6,s>0?PI:0);plate('PLATFORM 1',-8.1,2.75,s*20.67,1.5,s>0?0:PI)
   solid(-8.1,3.7,s*20.5,.02,.02,.02)
   const far=wallRun({a:[1.6,s*20.4],b:[17.1,s*20.4],y1:TOP,t:.3,front:M.statTile,back:M.statTile,plain:M.statConc,holes:[]});trim(far,M.statGreen,1.02,.14,.03,-s,{to:4.4});plate('MERCER END',3.9,2.4,s*20.23,2.1,s>0?PI:0)
   // the room people start in: street stair at its end, gates half across it
   const street=wallRun({a:[-13.4,s*27.15],b:[-2.7,s*27.15],y1:UP,t:.3,front:M.statTile,back:M.statTile,plain:M.statConc,holes:[rect(5.3,3.2,0,2.9)]});frame(street,street.holes[0]);plate('EXIT TO STREET',-8.1,3.2,s*26.98,1.4,s>0?PI:0,true)
   PB(M.statTile,-13.35,UP/2,s*23.8,.3,UP,6.7,true,0,0,.01)
   flight({a:[-8.1,s*27.5],b:[-8.1,s*33.8],h0:0,h1:3.9,wide:3.1,mat:M.statConc,rise:.17});for(const k of ends){K.bev(M.statTile,-8.1+k*1.7,2.4,s*30.8,.3,5.2,7.2,0,.02);K.bar([-8.1+k*1.45,.95,s*27.6],[-8.1+k*1.45,4.8,s*33.8],.03,M.steelPole,8)}
   // A folding gate, shut and chained: you see the rain but do not get out.
   solid(-8.1,1.45,s*27.1,3.2,2.9,.1,0,'metal');for(let i=0;i<=16;i++)K.bar([-9.65+i*.194,.03,s*27.1],[-9.65+i*.194,2.85,s*27.1],.014,M.metal,5);for(let i=0;i<8;i++)for(const y of [.1,1,1.9]){const a=-9.65+i*.388;K.bar([a,y,s*27.08],[a+.388,y+.85,s*27.08],.009,M.metal,4);K.bar([a+.388,y,s*27.12],[a,y+.85,s*27.12],.009,M.metal,4)}chain([-8.3,1.2,s*26.98],[-7.9,1.15,s*26.98],.12,.06)
   wet(-8.1,s*26,3.4,1.9,0,.02);wet(-9.9,s*24.8,1.8,1.3,.5,.021);K.floor(M.drift,-6.2,s*26.4,1.3,.8,.4,.018)
   // Timetable boards behind both doorways: no line from one end to the other.
   for(const u of [-11.5,-5]){const w=s*22.1;PB(M.panel,u,1.3,w,2.3,2.2,.14,true,0,0,.02);for(const k of ends){K.sbar([u+k*1.08,0,w],[u+k*1.08,2.5,w],.045,M.steelPole,10);for(const e of ends)poster(u+k*.55,1.42,w+e*.105,e>0?0:PI,.9)}solid(u,1.25,w,2.4,2.5,.16,0,'metal')}
   // the far platform's back wall: tile outside, brick at heart, arches through
   const back=wallRun({blast:{color:0x6f675a},a:[6.1,s>0?.02:-20.3],b:[6.1,s>0?20.3:-.02],y1:LOWC,t:.34,front:M.statTile,back:M.statConc,plain:M.statConc,holes:(s>0?[5.6,12.2,17.4]:[20.3-17.4,20.3-12.2,20.3-5.6].map(v=>v)).map((v,i)=>{const w=s>0?v-.02:v,broke=(s>0?i===1:i===1);return broke?{s:w,w:1.5,h:2,kind:'break'}:{s:w,w:1.6,h:2.5,kind:'arch'}})})
   trim(back,M.statGreen,1.02,.14,.03,1)
   // plant rooms behind the tunnel
   const plant=wallRun({blast:{color:0x5e463b},a:[11.3,s>0?.02:-20.3],b:[11.3,s>0?20.3:-.02],y1:LOWC,t:.28,front:M.brick,back:M.brick,plain:M.concrete,holes:s>0?[rect(.98,1.6,0,2.3),rect(12.2,1.5,0,2.3)]:[rect(8.1,1.5,0,2.3),rect(19.3,1.6,0,2.3)]});for(const h of plant.holes)frame(plant,h,M.navy)
   const mid=wallRun({soft:{color:0x8d8a7e},a:[11.45,s*7],b:[17.05,s*7],y1:LOWC,t:.14,front:M.statPlaster,back:M.statPlaster,holes:[rect(3.8,1.3,0,2.2)]});frame(mid,mid.holes[0],M.navy)
   plate('PUMP ROOM',11.13,2.6,s*2.6,.9,-PI/2);plate('SWITCH ROOM',11.13,2.6,s*11,.9,-PI/2);plate('STAFF ONLY',5.9,2.75,s*17.4,.9,-PI/2)}
  for(const [u,w0,w1] of [[17.15,-20.5,20.5]])for(let i=0;i<5;i++){const w=mix(w0,w1,(i+.5)/5);PB(M.statConc,u,3.4,w,.3,7.6,8.24,true,0,0,.01)}
  for(let i=0;i<5;i++)PB(M.statConc,-17.15,1.7,-16.4+i*8.2,.3,3.8,8.24,true,0,0,.01)

  // ---------- walls above
  for(const s of ends){
   const west=wallRun({a:[-13.35,s>0?0:-20.5],b:[-13.35,s>0?20.5:0],y0:LOWC,y1:TOP,t:.3,front:M.statTile,back:M.statTile,plain:M.statConc,holes:[]});trim(west,M.statGreen,UP+1.02,.14,.03,-1);K.bev(M.steel,-13.2,LOWC-.02,s*16.2,.12,.3,8.5,0,.02)
   wallRun({a:[6.12,s>0?13.4:-20.4],b:[6.12,s>0?20.4:-13.4],y0:LOWC,y1:TOP,t:.3,front:M.statTile,back:M.statConc,plain:M.statConc,holes:[]});wallRun({a:[6,s*13.45],b:[17.1,s*13.45],y0:LOWC,y1:TOP,t:.3,front:M.statPlaster,back:M.statPlaster,plain:M.statConc,holes:[]})
   // Shop fronts: thin, glazed, and they come apart. The coffee bar in the
   // middle, the newsstand further along, a store room at the end.
   const L=13.4,H=w=>s>0?w:L-w,front=wallRun({soft:{color:0x9aa08c},a:[6.1,s>0?0:-L],b:[6.1,s>0?L:0],y0:UP,y1:TOP,t:.14,front:M.shopWall,back:M.shopWall,holes:[rect(H(.75),1.5,0,2.4),rect(H(2.9),1.9,1,1.4),rect(H(6.6),2,0,2.4),rect(H(8.7),1.5,1,1.4)].sort((a,b)=>a.s-b.s)})
   for(const h of front.holes){if(h.y>0){frame(front,h,M.navy,UP);pane(front,h,UP)}}
   const inner=wallRun({soft:{color:0x9a958a},a:[9.05,s>0?0:-L],b:[9.05,s>0?L:0],y0:UP,y1:TOP,t:.12,front:M.statPlaster,back:M.statPlaster,holes:[rect(H(.7),1.4,0,2.2),rect(H(11.4),1.3,0,2.2),{s:H(4.9),w:1.1,h:1.9,kind:'break'}].sort((a,b)=>a.s-b.s)})
   for(const h of inner.holes)if(h.kind==='door')frame(inner,h,M.navy,UP)
   for(const [w,u] of [[4.35,0],[9.7,1]]){const p=wallRun({soft:{color:0x9a958a},a:[6.2,s*w],b:[8.98,s*w],y0:UP,y1:TOP,t:.12,front:M.shopWall,back:M.shopWall,holes:u?[rect(1.4,1.2,0,2.2)]:[rect(1.4,1.3,1,.9)]});for(const h of p.holes)frame(p,h,M.navy,UP);if(!u)pane(p,p.holes[0],UP)}
   K.dbev(M.enamel,5.98,UP+2.86,s*2,.1,.6,4,0,.02);plate('CORNER COFFEE',5.9,UP+2.86,s*2,1.15,-PI/2,true);K.dbev(M.enamel,5.98,UP+2.86,s*7,.1,.6,4.4,0,.02);plate('NEWS',5.9,UP+2.86,s*6.6,1.15,-PI/2,true)
   shutterHead(6.02,s*6.6,2);
   // Guard rails: the ends of the hall over the platforms, and round the wells.
   const guard=(a,b)=>{const len=hypot(b[0]-a[0],b[1]-a[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],an=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),n=Math.max(1,Math.round(len/1.25));solid(m[0],UP+.5,m[1],len,1,.1,an,'metal');K.bev(M.steelPole,m[0],UP+1.02,m[1],len,.06,.08,an,.02);K.bev(M.steel,m[0],UP+.08,m[1],len,.12,.06,an,.01);for(let i=0;i<=n;i++){const u=mix(a[0],b[0],i/n),w=mix(a[1],b[1],i/n);K.bar([u,UP,w],[u,UP+1,w],.026,M.steelPole,8)}for(let i=0;i<len/.13;i++){const v=(i+.5)*.13/len;if(v<1)K.bar([mix(a[0],b[0],v),UP+.12,mix(a[1],b[1],v)],[mix(a[0],b[0],v),UP+1,mix(a[1],b[1],v)],.008,M.metal,4)}}
   guard([-13.2,s*11.95],[-9.72,s*11.95]);guard([-6.28,s*11.95],[4.18,s*11.95]);for(const u of [-2.55,1.35])guard([u,s*4.55],[u,s*10.45]);for(const w of [4.55,10.45])guard([-2.55,s*w],[1.35,s*w])
   for(const u of [9.14,10.96])guard([u,s*2.05],[u,s*8.3]);guard([9.14,s*1.98],[10.96,s*1.98])}

  // ---------- stairs
  for(const s of ends){
   flight({a:[-8,s*18.6],b:[-8,s*11.9],h0:0,h1:UP,wide:3.2,mat:M.statConc,rise:.172});for(let i=0;i<22;i++)K.bev(M.yellowPaint,-8,(i+1)*UP/22+.004,s*(18.6-(i+.12)*6.7/22),3.1,.012,.05,0,.003)
   for(const u of [-9.5,-6.5]){for(let i=0;i<8;i++){const v=(i+.5)/8;solid(u,(v*UP+1)/2,s*(18.6-6.7*v),.1,v*UP+1,.86,0,'metal')}for(let i=0;i<=5;i++){const v=i/5;K.bar([u,v*UP,s*(18.6-6.7*v)],[u,v*UP+.95,s*(18.6-6.7*v)],.022,M.steelPole,8)}K.bar([u,.95,s*18.75],[u,UP+.95,s*11.9],.03,M.steelPole,10)}
   wet(-8.6,s*19.4,1.8,1.1,.3,.02)
   // The escalator stopped years ago; its panels are off on one side.
   flight({a:[5.1,s*18.6],b:[5.1,s*11.9],h0:0,h1:UP,wide:1.1,mat:M.escStep,rise:.2,open:false});for(const k of ends){const u=5.1+k*.72,A=[u,.72,s*18.6],E=[u,UP+.72,s*11.9],len=hypot(6.7,UP),o=K.bev(M.panel,u,UP/2+.2,s*15.25,.26,1,len,0,.03);o.rotation.set(s*Math.atan2(UP,6.7),0,0,'YXZ');curve([[u,.42,s*19],[u,.55,s*19.24],[u,.74,s*19.2],[u,.82,s*18.95],A.map((v,i)=>i===1?v+.08:v),E.map((v,i)=>i===1?v+.08:v),[u,UP+.85,s*11.4],[u,UP+.6,s*11.1]],.045,M.handRubber,170,8)
    for(let i=0;i<8;i++){const v=(i+.5)/8;solid(u,(v*UP+.72)/2,s*(18.6-6.7*v),.24,v*UP+.72,.86,0,'metal')}}
   K.bev(M.escStep,5.1,.012,s*19.1,1.3,.02,.9,0,.005);jerseyTape(5.1,s*19.6,1.5);plate('OUT OF ORDER',5.1,1.02,s*19.62,.6,s>0?0:PI)
   // Steel stair from the shops' back room to the tunnel.
   flight({a:[10.05,s*2],b:[10.05,s*8.4],h0:0,h1:UP,wide:1.6,mat:M.galv,open:true,rise:.21,stringer:M.yellow,kind:'metal'});for(const u of [9.24,10.86]){for(let i=0;i<=5;i++){const v=i/5;K.bar([u,v*UP,s*(2+6.4*v)],[u,v*UP+.95,s*(2+6.4*v)],.02,M.rail,6)}for(const h of [.5,.95])K.bar([u,h,s*2],[u,UP+h,s*8.4],.02,M.rail,6)}
   solid(10.05,1,s*7.3,1.6,2,1.6,0,'metal');K.bev(M.mesh,10.05,1.2,s*6.45,1.6,2.4,.03,0,.004)}

  // ---------- columns, both floors
  for(const s of ends){for(const u of [-11.1,-5])for(const w of [3,9]){column(u,0,LOWC,s*w);column(u,UP,TOP,s*w)}for(const [u,w] of [[-11.1,16.2],[-5.1,17.6]])column(u,0,TOP,s*w);column(3.6,0,LOWC,s*3);column(3.6,0,LOWC,s*9);column(3.6,UP,TOP,s*3);column(3.6,UP,TOP,s*9)}

  // ---------- the dead train
  train()
  // ---------- platform furniture
  for(const s of ends){
   bench(-8,s*4.4,s>0?0:PI);bench(-8,s*9.6,s>0?PI:0);bench(4.9,s*7.6,-PI/2);bench(5.4,s*2.6,-PI/2)
   vending(-10.6,s*6.2,s>0?0:PI);vending(-9.5,s*6.2,s>0?0:PI);vending(-6,s*7,s>0?PI:0);vending(5.45,s*10.2,-PI/2)
   totem(-4.6,s*11.4,0);totem(-11.6,s*12.4,PI/2);totem(2.9,s*17.2,0)
   bin(-5,s*5,s>0?0:PI);bin(-11.1,s*17.2,0);bin(5.6,s*4.4,-PI/2);trash(-12.6,s*19.7,4);trash(5.5,s*19.9,3);trash(-3.5,s*19.8,3)
   crates(-12.2,s*10.6,3,.2*s);crates(2.5,s*11.6,2,-.2*s);crates(-6.1,s*18.8,2,.4*s);boxes(-5.6,s*13.2,.4*s);boxes(2.9,s*12.9,1);pallet(-11.9,s*14.4,.1,null,'sacks');solid(-11.9,.4,s*14.4,1.2,.8,1.2,.1,'sand')
   if(K.real){K.put('vintage_suitcase',-8.7,0,s*5.3,.6*s,1);K.put('hand_truck',-12.8,0,s*17.6,PI/2,1,-.1);K.put('cardboard_box_01',-7.4,0,s*10.6,.4,1.2)}
   // Work left half done: a hole in the floor fenced off, tiles stacked by it.
   for(const [u,w,a] of [[4.3,16.6,.2],[3.6,18.6,-.4]]){jersey(u,s*w,1.4,a*s+PI/2)}
   K.floor(M.crack,-8.6,s*12,3,2.6,s,.014);K.floor(M.crack,3.6,s*6,2.6,2.6,s*2,.014);K.floor(M.refuse,-9.9,s*2.4,2.2,3,s,.014);K.floor(M.refuse,-4.2,s*8.4,1.4,4,0,.014);K.floor(M.refuse,5,s*15,1.4,4,0,.014);wet(-5.6,s*2.2,2.4,3.4,.3,.018);wet(-12.2,s*8,1.6,3,.1,.018);wet(2.6,s*8.6,1.6,3.4,.2,.018);wet(-10.4,s*18.6,2.6,1.6,0,.019);K.floor(M.dust,-8,s*7,4,5,0,.012)
   // Signs hung over the platforms; posters down the walls.
   hung('PLATFORM 1',-8,2.62,s*7.8,1.3,0);hung('WAY OUT',-8,2.62,s*11,1.3,0);hung('MERCER END',-4,2.62,s*4.4,1.3,PI/2);hung('PLATFORM 2',3,2.62,s*4.4,1.3,PI/2);hung('LAST TRAIN 23:58',-4,2.55,s*9.6,1.5,PI/2,true)
   for(const w of [1.8,3.4,9.2,14.4])poster(5.9,1.75,s*w,-PI/2,1.05,w===3.4);for(const u of [2.6,4.9])poster(u,1.8,s*20.22,s>0?PI:0,.95);poster(-3.7,1.7,s*20.32,s>0?PI:0,.8);poster(-12.95,1.7,s*20.32,s>0?PI:0,.7)
   K.wall(M.graffiti,5.915,1.4,s*7.9,2.6,1.3,-PI/2);K.wall(M.graffiti,-13.19,UP+1.9,s*9.8,3.4,1.7,PI/2);K.wall(M.damp,-13.19,UP+1.7,s*15.6,4,3.2,PI/2);K.wall(M.rustRun,5.96,5.4,s*16,4,2.6,-PI/2);K.wall(M.damp,2.2,5.2,s*20.24,3,3,s>0?PI:0)}
  clock(-8,2.75,0)
  for(const s of ends){
   for(const w of [7.15,8.05])payphone(5.93,0,s*w,-PI/2);payphone(-13.18,UP,s*11,PI/2);hose(5.93,0,s*13.3,-PI/2);hose(-13.18,UP,s*5.9,PI/2);hose(-3.4,0,s*20.66,s>0?0:PI)
   for(const [u,y,w] of [[-5.34,0,3.2],[3.94,0,9.2],[-11.44,0,9.1],[-5.34,UP,9.2],[3.26,UP,3]])extinguisher(u,y,s*w)
   for(const [u,y,w,a] of [[-10.8,3.1,12.3,.6],[3.4,3.1,12.3,-.6],[-13,UP+2.9,1.2,PI/2],[5.8,UP+2.9,4.3,-PI/2],[11,2.9,6.2,-PI/2],[-3.4,3.1,20.9,.4]])camera2(u,y,s*w,s>0?a:PI-a)
   for(const [u,y,w] of [[-8,3.05,2.2],[-8,3.05,9.4],[3.7,3.05,6.2],[-8,TOP-.7,8.4]])speaker(u,y,s*w)
   for(const [u,w] of [[3.1,13],[-6.6,20],[4.1,19.4],[-10.2,13.6]])cone(u,0,s*w);cone(-6.4,UP,s*5.3)
   wetSign(-9.2,0,s*17,.4);wetSign(-6.9,UP,s*3.1,-.5);wetSign(8.6,0,s*4.6,.2);bucket(-12.4,0,s*15.4);bucket(9.9,0,s*13.2);bucket(8.4,UP,s*10.6)
   reel(10.4,0,s*16.2);reel(15.9,0,s*7.8);umbrella(-6.2,0,s*4.7,.5*s);umbrella(-12.4,UP,s*8.9,1)
   for(let i=0;i<9;i++){const u=-12.6+((i*37)%95)/10,w=s*(2+((i*53)%170)/10);K.dec(new T.CylinderGeometry(.038,.028,.1,12).rotateZ(PI/2),i%3?M.enamel:M.drumRed,u,.04,w,i)}
   for(let i=0;i<3;i++){K.bev(M.goods[i],-14.2-.9*(i%2),.045,s*(5+i*4.7),.34,.09,.24,i,.02)}}

  // ---------- the ticket hall
  onFloor(UP+.1,()=>{
   booth(-8,0)
   for(const s of ends){
    // Ticket gates across the hall, passages wide enough to run through.
    for(let i=0;i<8;i++){const u=-12.85+i*1.42;gate(u,s*6.9)}
    K.dbev(M.steel,-8,TOP-1.2,s*6.9,10.4,.2,.12,0,.02);for(const [t2,u] of [['TICKETS',-11.4],['WAY OUT',-8],['PLATFORM 1',-4.6]]){plate(t2,u,TOP-1.55,s*6.98,1.3,s>0?0:PI,true);plate(t2,u,TOP-1.55,s*6.82,1.3,s>0?PI:0,true)}
    // Ticket machines on the wall, benches, ropes and posts, boards.
    for(const w of [2.2,3.4,4.6])machine(-12.85,s*w,PI/2);bench(-12.5,s*9.6,PI/2);bench(3.6,s*6,PI/2);totem(-4.9,s*10.4,PI/2);totem(3.2,s*11,0);bin(-12.7,s*11.2,PI/2);bin(5.5,s*11.2,-PI/2)
    crates(-10.6,s*10.4,3,.3*s);crates(4.9,s*8.8,2,.2*s);boxes(-3.6,s*8.6,.3);trash(-12.7,s*8,3);if(K.real){K.put('vintage_suitcase',-5.9,UP,s*4.1,.4*s,1);K.put('hand_truck',5.6,UP,s*9.9,-PI/2,1,-.1)}
    for(const [u,w,n] of [[-11.6,1.4,3],[-4.3,1.2,3]])for(let i=0;i<n;i++){const W=s*(w+i*1.1);K.dec(new T.CylinderGeometry(.15,.17,.03,18),M.black,u,UP+.015,W);K.bar([u,UP,W],[u,UP+.95,W],.024,M.steelPole,8);if(i<n-1)K.sag([u,UP+.9,W],[u,UP+.9,W+s*1.1],.07,.02,M.velvet)}
    for(const w of [2,8.6,10.6])poster(-13.18,UP+2.55,s*w,PI/2,1.1,w===8.6)
    for(const w of [10.6,11.9])poster(5.99,UP+1.7,s*w,-PI/2,.9)
    K.floor(M.refuse,-7.6,s*9.4,3,3,s,.014);K.floor(M.refuse,3.4,s*3.6,2.4,3,0,.014);K.floor(M.crack,-10.4,s*4,3,3,s,.014);wet(-6.8,s*3.4,2.2,1.8,.3,.018);K.floor(M.dust,-8,s*9,6,5,0,.012);wet(2.4,s*1.8,1.8,2.4,.4,.018)
    shops(s)}})

  // ---------- the tunnel and the plant rooms
  for(const s of ends){
   for(const [y,rad,m] of [[2.95,.11,M.galv],[2.66,.07,M.rusted],[2.45,.045,M.drumRed]]){K.bar([6.5,y,s*.02],[6.5,y,s*20.2],rad,m,12);for(let i=0;i<5;i++)K.dbev(M.metal,6.42,y,s*(2+i*4),.2,.05,.06,0,.008);for(let i=0;i<3;i++)K.dec(new T.CylinderGeometry(rad*1.5,rad*1.5,.07,14).rotateX(PI/2),M.metal,6.5,y,s*(3.4+i*6.1))}
   for(const y of [2.2,2.32,2.44])K.bar([11.1,y,s*.02],[11.1,y,s*20.2],.022,M.cable,6);valve(6.62,s*8.4);valve(6.62,s*15);
   crates(8.6,s*13.6,3,.2*s);crates(7.1,s*10.2,2,-.2*s);drums(10,s*18.2,[M.drumBlue,M.drumRed,M.drumOlive]);solid(10.1,.45,s*18.4,1.3,.9,1.2,0,'metal');pallet(8.9,s*16.4,.3*s);locker(10.85,s*14.4,-PI/2);locker(10.85,s*15.2,-PI/2);trash(6.9,s*19.7,3);tanks(10.7,s*10.3,[[-.2,.1*s],[.15,.05*s],[0,-.25*s]])
   // Racking off-centre breaks the long view down the tunnel.
   rack(8.1,s*8.6,PI/2,1.9);
   wet(7.6,s*4,2,5,.1,.018);wet(8.4,s*12,2.4,3.4,.4,.018);wet(7.8,s*18,2.2,2.6,.2,.018);K.floor(M.oil,10,s*12.4,1.6,1.6,1,.016);K.floor(M.refuse,7,s*14,1.4,4,0,.013)
   for(const w of [2,7,13,18])K.wall(M.rustRun,11.15,1.9,s*w,2.6,2.6,-PI/2);for(const w of [9,19])K.wall(M.damp,6.29,1.6,s*w,2.4,2.4,PI/2);K.wall(M.graffiti,11.145,1.35,s*8.6,2.6,1.3,-PI/2)
   // pump room
   pump(14.6,s*2.6,s);for(const w of [4.6,5.8])locker(16.75,s*w,-PI/2);tanks(12,s*6.3,[[0,0],[.3,.1*s],[.6,0]]);crates(12.6,s*4.4,2,.1);wet(14.2,s*4.2,3.4,2.6,.2,.018);plate('DANGER LIVE RAIL',11.46,1.7,s*3.6,.7,PI/2)
   // switch room: rows of cabinets, desk, a chair nobody took home
   for(let i=0;i<5;i++)cabinet(16.6,s*(9+i*1.02),-PI/2,i);for(let i=0;i<3;i++)cabinet(13.6,s*(15.2+i*1.02),PI/2,i+2);desk(14.4,s*18.9,s);if(K.real){K.put('ArmChair_01',12.3,0,s*19.2,s>0?PI*.8:.2,1);solid(12.3,.4,s*19.2,.8,.8,.75,0,'cloth');K.put('portable_generator',12.2,0,s*9.2,PI/2,1.3);P(M.ghost,12.2,.38,s*9.2,.75,.76,1.05,false);solid(12.2,.38,s*9.2,.75,.76,1.05,0,'metal')}boxes(15.9,s*19.4,.2);K.floor(M.oil,12.6,s*9.6,1.8,1.6,1,.016);K.floor(M.refuse,14.6,s*17.6,3,2,0,.013)}

  // ---------- light
  for(const s of ends){
   // platform: a row of tubes under the hall, some dead, one failing
   for(const [u,w,m] of [[-9.6,1.5,0],[-6.2,4.7,0],[-9.6,7.6,2],[-6.2,7.7,1],[-9.6,10.7,0]])tube(u,LOWC-.36,s*w,0,{mat:m===2?M.tubeDead:m?M.tubeBad:M.tube,power:m?.7:1.35,reach:10})
   tube(3.7,LOWC-.36,s*1.5,0,{power:1.1});tube(3.7,LOWC-.36,s*7.7,0,{mat:M.tubeBad,power:.55});tube(3.7,LOWC-.36,s*10.8,0,{mat:M.tubeDead})
   for(const [u,w] of [[-11.4,16.8],[-4.4,16.8]])tube(u,5.2,s*w,0,{power:1.8,reach:12});for(const [u,w] of [[-11.4,16.8],[-4.4,16.8]])for(const k of [-.5,.5])K.bar([u+k,5.28,s*w],[u+k,TOP-.3,s*w],.006,M.cable,4)
   tube(2.8,5.2,s*18.4,0,{mat:M.tubeBad,power:1.2,reach:11});for(const k of [-.5,.5])K.bar([2.8+k,5.28,s*18.4],[2.8+k,TOP,s*18.4],.006,M.cable,4)
   // start room
   tube(-9.9,LOWC-.1,s*23.6,0,{power:.75});tube(-6.1,LOWC-.1,s*23.6,0,{power:.75});K.fixture(-10.6,2.4,s*26.98,s>0?PI:0,'sodium',.8)
   // hall
   for(const [u,w,m] of [[-10.6,4.4,0],[-5.4,4.4,0],[-10.6,9.6,1],[-5.4,9.6,0],[3.7,5,0],[3.7,10,1]]){tube(u,TOP-.62,s*w,0,{mat:m?M.tubeBad:M.tubeWarm,warm:!m,power:m?.7:1.25,reach:11});for(const k of [-.5,.5])K.bar([u+k,TOP-.55,s*w],[u+k,TOP,s*w],.006,M.cable,4)}
   // shops: warm over the counters, bare bulb in the store
   for(const w of [1.6,6.8]){const u=7.6;K.bar([u,TOP,s*w],[u,UP+2.5,s*w],.008,M.cable,4);const g=new T.ConeGeometry(.24,.2,20,1,true);K.dec(g,M.verdigris,u,UP+2.5,s*w);K.ball(M.tubeWarm,[u,UP+2.42,s*w],.06,10);K.glow('warm',u,UP+2.4,s*w);lamps.push(new V(X+u,Y+UP+2.4,Z+s*w));K.bulbs.push({x:X+u,y:Y+UP+2.3,z:Z+s*w,cool:false,reach:8,power:1.1})}
   tube(13.6,TOP-.4,s*4,0,{power:1.25,reach:10});tube(13.6,TOP-.4,s*10.6,0,{mat:M.tubeBad,power:1.1,reach:9})
   // tunnel: caged lamps far apart; the plant rooms a tube each
   K.fixture(11.12,2.5,s*5.2,-PI/2,'sodium',.7);K.fixture(6.3,2.1,s*14.2,PI/2,'sodium',.7);tube(14.4,LOWC-.2,s*3.4,0,{power:1.1});tube(14.6,LOWC-.2,s*11.4,0,{mat:M.tubeBad,power:1.1});tube(15,LOWC-.2,s*16.8,0,{power:1.2})
   K.haze(M.hazeCool,-8,1.6,s*14,9,3.2,0);K.haze(M.hazeWarm,8.4,1.6,s*12,3.6,3,0)}
  // cable trays along both platforms, hung wires where a ceiling came down
  for(const s of ends){for(const u of [-12.4,-3.4,2.1]){K.bev(M.galv,u,LOWC-.42,s*6,.3,.04,11.8,0,.006);for(const k of [-.08,0,.07])K.bar([u+k,LOWC-.38,s*.1],[u+k,LOWC-.38,s*11.8],.018,M.cable,5)}
   for(let i=0;i<6;i++)K.sag([-8.6+i*.25,LOWC,s*(2.4+i*.12)],[-8.3+i*.2,2.5+.1*i,s*(2.9+.1*i)],.1,.008,M.cable)
   K.sag([-12.4,LOWC-.4,s*5.4],[-9.6,LOWC-.3,s*7.4],.5,.012,M.cable)}
  t.finish()
  LastStopTrain.build({X,Y,Z,M})

  // ---------- pieces
  function column(u,y0,y1,w){const h=y1-y0;PB(M.statTile,u,y0+h/2,w,.62,h,.62,true,0,0,.05);K.bev(M.statGreen,u,y0+.14,w,.68,.28,.68,0,.03);K.bev(M.statGreen,u,y0+1.06,w,.645,.14,.645,0,.02);K.bev(M.statConc,u,y1-.12,w,.78,.24,.78,0,.04);if(y0<1)for(const a of [PI/2,-PI/2])plate('MERCER END',u+sin(a)*.34,y0+1.75,w,.56,a);if(rnd()<.6)K.wall(M.rustRun,u,y0+h*.6,w+.316,.6,h*.7,0)}
  function hung(s,u,y,w,wd,a,lit=false){for(const k of [-1,1])K.bar([u+k*wd*.4*cos(a),y+wd/4,w-k*wd*.4*sin(a)],[u+k*wd*.4*cos(a),LOWC,w-k*wd*.4*sin(a)],.01,M.steelPole,5);K.dbev(M.metal,u,y,w,wd+.08,wd/2+.08,.1,a,.02);for(const e of [0,PI])K.wall(lit?M.litSign:M.plates,u+sin(a+e)*.056,y,w+cos(a+e)*.056,wd,wd/2,a+e,sign(s))}
  function bench(u,w,a){const y=K.feet>1?UP:0,at=(x,z)=>off(u,w,a,x,z);for(let i=0;i<4;i++){const [p,q2]=at(0,-.17+i*.115);K.bev(M.timber,p,y+.45,q2,1.7,.035,.095,a,.01)}for(let i=0;i<2;i++){const [p,q2]=at(0,-.25-i*.02);K.bev(M.timber,p,y+.66+i*.15,q2,1.7,.1,.03,a,.01)}
   for(const k of [-.7,0,.7]){for(const z of [-.2,.17]){const [p,q2]=at(k,z);K.bev(M.steelPole,p,y+.21,q2,.05,.42,.05,a,.008)}{const [p,q2]=at(k,0);K.bev(M.steelPole,p,y+.415,q2,.05,.03,.42,a,.008)}const [p2,q3]=at(k,-.27);K.bev(M.steelPole,p2,y+.64,q3,.05,.5,.03,a,.008);const [p4,q5]=at(k,.02);K.bar([...at(k,-.2)].flatMap((v,i)=>i?[y+.62,v]:[v]),[...at(k,.2)].flatMap((v,i)=>i?[y+.62,v]:[v]),.014,M.steelPole,6);void p4;void q5}
   solid(u,y+.24,w,1.72,.48,.5,a,'wood');const [p,q2]=at(0,-.26);solid(p,y+.64,q2,1.7,.38,.06,a,'wood')}
  function vending(u,w,a){PB(M.drumRed,u,.95,w,.98,1.9,.78,true,a,0,.03);const [p,q2]=off(u,w,a,0,.396);const g=new T.PlaneGeometry(.92,1.84);K.dec(g,M.vendFront,p,.95,q2,a);const [p2,q3]=off(u,w,a,-.1,.425);K.wall(M.pane,p2,1.08,q3,.7,1.4,a);K.bev(M.black,u,.04,w,.94,.08,.72,a,.01);{const [b1,b2]=off(u,w,a,0,-.395);K.dbev(M.galv,b1,.62,b2,.8,.9,.016,a,.004);K.wall(M.louvre,b1-sin(a)*.012,.5,b2-cos(a)*.012,.6,.5,a+PI);K.dbev(M.enamel,b1,1.45,b2,.26,.16,.014,a,.003);K.bar([b1+.3*cos(a),.12,b2-.3*sin(a)],[b1+.3*cos(a),.5,b2-.3*sin(a)],.012,M.cable,5)}K.bulbs.push({x:X+off(u,w,a,0,.7)[0],y:Y+1.2,z:Z+off(u,w,a,0,.7)[1],cool:true,reach:4,power:.35})}
  function totem(u,w,a){const y=K.feet>1?UP:0;PB(M.steel,u,y+1.12,w,1.1,2.24,.2,true,a,0,.03);K.bev(M.black,u,y+.05,w,1.2,.1,.34,a,.02);for(const e of [0,PI])poster(u+sin(a+e)*.135,y+1.25,w+cos(a+e)*.135,a+e,.95,true);K.bulbs.push({x:X+u+sin(a)*.7,y:Y+y+1.3,z:Z+w+cos(a)*.7,cool:false,reach:4.5,power:.3},{x:X+u-sin(a)*.7,y:Y+y+1.3,z:Z+w-cos(a)*.7,cool:false,reach:4.5,power:.3})}
  function jerseyTape(u,w,len){for(const k of [-1,1]){K.bar([u+k*len/2,0,w],[u+k*len/2,1,w],.03,M.yellowPaint,8);K.dec(new T.CylinderGeometry(.16,.18,.05,16),M.black,u+k*len/2,.025,w)}K.bev(M.hazard,u,.86,w,len,.09,.012,0,.002);K.bev(M.hazard,u,.5,w,len,.09,.012,0,.002)}
  function wet(u,w,sx,sz,a,lift){K.floor(K.feet>1?(u>6.1?M.standBack:M.standHall):u>6.1?M.standTunnel:M.standing,u,w,sx,sz,a,lift)}
  function near(u,w,a,x,z){return off(u,w,a,x,z)}
  function payphone(u,y,w,a){const f=(x,h,z)=>{const [p,q2]=near(u,w,a,x,z);return [p,y+h,q2]};for(const k of [-.36,.36])K.dbev(M.panel,...f(k,1.45,.18),.04,.9,.42,a,.015);K.dbev(M.panel,...f(0,1.93,.16),.78,.05,.44,a,.015);K.dbev(M.navy,...f(0,1.42,.09),.34,.56,.17,a,.02);K.dbev(M.black,...f(.05,1.52,.18),.16,.18,.015,a,.006);for(let i=0;i<9;i++)K.dbev(M.steelPole,...f(.005+.045*(i%3),1.57-.045*((i/3)|0),.19),.028,.028,.012,a,.004);K.dbev(M.black,...f(-.11,1.5,.2),.05,.22,.05,a,.02);for(const h of [.1,-.1])K.dbev(M.black,...f(-.11,1.5+h,.215),.06,.06,.075,a,.02);curve([f(-.11,1.39,.2),f(-.13,1.1,.22),f(-.02,1.02,.2),f(.05,1.17,.14)],.008,M.cable,20,5);for(const k of [-.33,.33])K.dbev(M.panel,...f(k,.5,.09),.05,1,.09,a,.012);const [p,q2]=near(u,w,a,0,.2);solid(p,y+1.45,q2,.78,.98,.4,a,'metal')}
  function hose(u,y,w,a){const f=(x,h,z)=>{const [p,q2]=near(u,w,a,x,z);return [p,y+h,q2]};K.dbev(M.drumRed,...f(0,1.25,.08),.76,.76,.16,a,.02);for(const k of [-.3,.3])K.dbev(M.panel,...f(k,.44,.08),.05,.88,.07,a,.012);K.dbev(M.black,...f(0,1.25,.155),.64,.64,.02,a,.01);const g=new T.TorusGeometry(.19,.035,8,30);for(const k of [0,.06])K.dec(g.clone().scale(1-k*2,1-k*2,1),M.enamel,...f(0,1.25,.17+k*.3),a);K.wall(M.pane,...f(0,1.25,.2),.66,.66,a);K.wall(M.plates,...f(0,1.74,.03),.4,.2,a,sign('FIRE HOSE'))}
  function extinguisher(u,y,w){K.dec(new T.CylinderGeometry(.075,.075,.42,18),M.drumRed,u,y+.62,w);K.ball(M.drumRed,[u,y+.83,w],.074,14);K.bar([u,y+.86,w],[u,y+.95,w],.022,M.black,8);K.dbev(M.black,u,y+.96,w,.16,.025,.03,.5,.006);curve([[u,y+.93,w],[u+.1,y+.86,w],[u+.1,y+.62,w+.02]],.012,M.cable,12,6);K.dbev(M.enamel,u,y+.63,w+.074,.09,.13,.006,0,.002)}
  function camera2(u,y,w,a){const f=(x,h,z)=>{const [p,q2]=near(u,w,a,x,z);return [p,y+h,q2]};K.dbev(M.enamel,...f(0,0,.24),.11,.1,.3,a,.02);K.dbev(M.black,...f(0,0,.4),.08,.075,.02,a,.01);K.bar(f(0,.04,.18),f(0,.1,0),.018,M.enamel,8);K.dbev(M.enamel,...f(0,.1,0),.12,.14,.03,a,.01);K.dbev(M.redBulb,...f(.034,-.026,.412),.01,.01,.006,a,.002)}
  function speaker(u,y,w){for(const k of [-1,1]){K.dec(new T.CylinderGeometry(.15,.045,.24,18,1,true).rotateX(k*PI/2),M.enamel,u,y,w+k*.17);K.dec(new T.CircleGeometry(.07,14),M.black,u,y,w+k*.11,k>0?0:PI)}K.dbev(M.metal,u,y+.02,w,.09,.12,.14,0,.02);K.bar([u,y,w],[u,y+.32,w],.012,M.metal,6)}
  function cone(u,y,w){const a=u*3+w;K.dbev(M.black,u,y+.02,w,.36,.04,.36,a,.015);K.dec(new T.CylinderGeometry(.028,.135,.6,20,1),M.drumRed,u,y+.34,w);for(const [h,r1,r2] of [[.42,.082,.107],[.25,.113,.13]])K.dec(new T.CylinderGeometry(r1-.028,r2-.026,.09,20,1,true),M.enamel,u,y+h+.02,w)}
  function wetSign(u,y,w,a){for(const k of [-1,1]){const [p,q2]=near(u,w,a,0,k*.12),o=K.dbev(M.yellowPaint,p,y+.31,q2,.3,.62,.018,a,.01);o.rotation.set(-k*.2,a,0,'YXZ');const [p2,q3]=near(u,w,a,0,k*.137),d=K.dbev(M.black,p2,y+.36,q3,.17,.2,.006,a,.002);d.rotation.set(-k*.2,a,0,'YXZ')}}
  function bucket(u,y,w){K.dec(new T.CylinderGeometry(.17,.13,.3,20,1,true),M.yellow,u,y+.2,w);K.dec(new T.CircleGeometry(.15,20).rotateX(-PI/2),M.black,u,y+.28,w);for(let i=0;i<4;i++)K.dec(new T.CylinderGeometry(.03,.03,.02,10).rotateZ(PI/2),M.black,u+.11*cos(i*PI/2+.8),y+.03,w+.11*sin(i*PI/2+.8));K.bar([u+.05,y+.2,w],[u+.34,y+1.42,w+.16],.012,M.timber,6);K.dbev(M.enamel,u+.07,y+.3,w+.01,.1,.16,.08,.4,.03)}
  function reel(u,y,w){for(const k of [-.2,.2])K.dec(new T.CylinderGeometry(.42,.42,.045,28).rotateX(PI/2),M.timber,u,y+.42,w+k);K.dec(new T.CylinderGeometry(.29,.29,.36,28).rotateX(PI/2),M.cable,u,y+.42,w);for(let i=0;i<7;i++)K.dec(new T.TorusGeometry(.292,.016,6,28),M.cable,u,y+.42,w-.15+i*.05);P(M.ghost,u,y+.4,w,.7,.76,.42,false);solid(u,y+.4,w,.76,.8,.44,0,'wood')}
  function umbrella(u,y,w,a){const e=[u+.9*cos(a),y+.05,w-.9*sin(a)];K.bar([u,y+.03,w],e,.008,M.steelPole,6);const g=new T.ConeGeometry(.055,.62,10,1);g.rotateZ(PI/2);K.dec(g,M.black,u+.5*cos(a),y+.055,w-.5*sin(a),a);K.dec(new T.TorusGeometry(.045,.011,6,14,PI).rotateX(PI/2),M.timber,u-.02*cos(a),y+.03,w+.02*sin(a),a)}
  function shutterHead(u,w,wd){K.bev(M.shutter,u-.1,UP+2.52,w,.26,.26,wd+.2,0,.05);K.wall(M.shutter,u-.09,UP+2.25,w,wd,.34,-PI/2)}
  function clock(u,y,w){K.bar([u,LOWC,w],[u,y+.3,w],.03,M.steelPole,8);K.dec(new T.CylinderGeometry(.36,.36,.2,36).rotateX(PI/2),M.metal,u,y,w);const face=M.clockFace??=(()=>{const t2=canvasTex(256,256,(c,W)=>{c.fillStyle='#efe9d6';c.fillRect(0,0,W,W);c.translate(128,128);c.strokeStyle='#1a1a18';for(let i=0;i<60;i++){c.save();c.rotate(i*TAU/60);c.lineWidth=i%5?2:7;c.beginPath();c.moveTo(0,-116);c.lineTo(0,i%5?-106:-94);c.stroke();c.restore()}for(const [a,l,b] of [[-.03,64,11],[-.21,98,7]]){c.save();c.rotate(a);c.lineWidth=b;c.beginPath();c.moveTo(0,14);c.lineTo(0,-l);c.stroke();c.restore()}c.beginPath();c.arc(0,0,9,0,TAU);c.fill()});return std(0x333333,{map:t2,emissive:0xffffff,emissiveMap:t2,emissiveIntensity:.8,roughness:.3})})();for(const e of [0,PI])K.dec(new T.CircleGeometry(.32,36),face,u,y,w+cos(e)*.103,e)}
  function gate(u,w){PB(M.panel,u,UP+.5,w,.26,1,1.5,true,0,0,.05);K.bev(M.steelPole,u,UP+.1,w,.27,.2,1.51,0,.02);K.bev(M.black,u,UP+1.01,w,.22,.03,1.3,0,.01);for(const e of ends){K.dbev(e>0?M.tubeWarm:M.redBulb,u,UP+.8,w+e*.755,.08,.08,.01,0,.004);K.dbev(M.navy,u,UP+1.03,w+e*.5,.16,.02,.2,0,.006)}
   // Its arms are folded down, all but broken off.
   for(const k of [-1,1])K.bar([u+.13,UP+.82,w+k*.1],[u+.2,UP+.36,w+k*.26],.018,M.steelPole,8)}
  function machine(u,w,a){PB(M.navy,u,UP+.95,w,.86,1.9,.6,true,a,0,.03);const [p,q2]=off(u,w,a,0,.306);K.dbev(M.black,p,UP+1.35,q2,.6,.42,.02,a,.01);K.wall(M.litSign,...((v)=>[v[0],UP+1.35,v[1]])(off(u,w,a,0,.32)),.54,.3,a,sign('LINE CLOSED'));K.dbev(M.steelPole,...((v)=>[v[0],UP+.95,v[1]])(off(u,w,a,.18,.31)),.22,.2,.02,a,.006);K.dbev(M.black,...((v)=>[v[0],UP+.55,v[1]])(off(u,w,a,0,.31)),.5,.18,.02,a,.01);K.wall(M.plates,...((v)=>[v[0],UP+1.72,v[1]])(off(u,w,a,0,.312)),.5,.25,a,sign('TICKETS'))}
  function booth(u,w){
   // Glass over a counter on four sides, a door in the back; every pane goes.
   const hu=1.7,hw=1.3,y=UP;for(const s of ends){const p=wallRun({soft:{color:0x5d6a62,low:1},a:[u-hu,w+s*hw],b:[u+hu,w+s*hw],y0:y,y1:y+2.5,t:.12,front:M.statGreen,back:M.timber,holes:[rect(.85,1.4,1,1.2),rect(2.55,1.4,1,1.2)]});for(const h of p.holes){frame(p,h,M.steelPole,y);pane(p,h,y)}
    const e=wallRun({soft:{color:0x5d6a62,low:1},a:[u+s*hu,w-hw],b:[u+s*hu,w+hw],y0:y,y1:y+2.5,t:.12,front:M.statGreen,back:M.statGreen,holes:s<0?[rect(1.3,1.1,0,2.1)]:[rect(1.3,1.7,1,1.2)]});frame(e,e.holes[0],M.steelPole,y);if(s>0)pane(e,e.holes[0],y)
    PB(M.timber,u,y+.94,w+s*(hw-.28),2.9,.05,.42,false,0,0,.01);K.dbev(M.black,u-.7*s,y+1.12,w+s*(hw-.3),.36,.28,.3,.2,.02);K.dbev(M.paper,u+.5*s,y+.972,w+s*(hw-.3),.3,.012,.22,.3,.002);plate('TICKETS',u,y+2.68,w+s*(hw+.1),1,s>0?0:PI,true)}
   PB(M.steel,u,y+2.55,w,3.7,.12,2.9,true,0,0,.03);K.floor(M.refuse,u,w,2.4,1.8,.2,.014);K.bottles(u+.9,y+.97,w+hw-.3,3);tube(u,y+2.42,w,0,{warm:true,mat:M.tubeWarm,power:.8,reach:6})}
  function shops(s){const y=UP
   // coffee bar: counter, machine, cups, stools, menu
   PB(M.timber,8.15,y+.52,s*2.6,.6,1.04,2.7,true,0,0,.02);K.bev(M.marblePale,8.15,y+1.06,s*2.6,.72,.05,2.8,0,.015);K.bev(M.panel,8.35,y+1.3,s*3.2,.5,.42,.8,0,.04);for(let i=0;i<3;i++)K.dec(new T.CylinderGeometry(.035,.03,.1,12),M.black,8.05,y+1.2,s*(3+i*.2));K.dec(new T.CylinderGeometry(.09,.13,.34,16),M.crystal,8.35,y+1.62,s*3.2)
   K.many(new T.CylinderGeometry(.038,.028,.09,12),M.enamel,Array.from({length:14},(_,i)=>[8+.1*(i%3),y+1.13+.09*((i/7)|0),s*(1.5+.09*(i%7)),1,i,0,0]),true);K.bottles(8.3,y+1.085,s*2.2,4,.14,PI/2)
   for(const w of [1.7,2.6,3.5]){K.dec(new T.CylinderGeometry(.17,.17,.05,20),M.velvet,7.35,y+.72,s*w);K.bar([7.35,y,s*w],[7.35,y+.7,s*w],.025,M.steelPole,8);K.dec(new T.CylinderGeometry(.18,.2,.02,20),M.steelPole,7.35,y+.01,s*w)}
   for(const h of [1.55,1.95]){K.bev(M.timber,8.88,y+h,s*2.7,.24,.03,2.4,0,.008);K.bottles(8.86,y+h+.015,s*2.1,4,.16,PI/2);K.bottles(8.86,y+h+.015,s*3.2,4,.16,PI/2)}plate('CORNER COFFEE',8.97,y+2.62,s*2.7,1.1,-PI/2)
   // newsstand: racks of papers and sweets, some thrown on the floor
   for(const w of [5.4,7.9])rackShop(8.6,s*w,1.9);PB(M.timber,7,y+.45,s*9.15,1.4,.9,.5,true,0,0,.02);for(let i=0;i<5;i++)K.dbev(M.paper,6.5+i*.24,y+.93+.012*(i%3),s*9.15,.22,.05,.32,.1*sin(i*3),.004);K.floor(M.refuse,7.3,s*7,2.2,3.6,.2,.014);K.floor(M.refuse,7.4,s*3.4,1.6,1.8,1,.014)
   // store and back room
   crates(7.2,s*12.6,3,.1);boxes(8.2,s*12.9,0);trash(6.7,s*10.5,2);crates(12.6,s*2.4,3,.2*s);crates(15.8,s*12.4,3,-.1*s);crates(12.2,s*11.8,2,.3)
   for(const w of [4.4,7,9.6])rack(16.55,s*w,PI/2,2.2,y);rack(13.4,s*8,0,2.1,y);boxes(14.6,s*12.9,0);pallet(12.4,s*5.2,.2,y);if(K.real&&s>0){K.put('sofa_02',14.9,y,.0,PI/2,1);solid(14.9,y+.35,0,.75,.7,1.75,0,'cloth')}
   wet(13,s*9.6,2.6,2,.2,.018);K.floor(M.refuse,14.6,s*5.4,2.4,3,0,.014);K.floor(M.dust,13.4,s*7,5,6,0,.012);K.wall(M.damp,16.98,y+1.6,s*5,4,3,-PI/2);poster(16.98,y+1.8,s*11.4,-PI/2,.9)}
  function rackShop(u,w,len){const y=UP;PB(M.timber,u,y+.9,w,.4,1.8,len,true,0,0,.015);for(let j=0;j<4;j++){K.bev(M.steelPole,u-.24,y+.34+j*.4,w,.12,.02,len-.06,0,.004);const n=Math.floor((len-.1)/.2);for(let i=0;i<n;i++){if((i*7+j*3)%11===0)continue;const W=w-len/2+.15+i*.2;K.dbev(M.paper,u-.232,y+.485+j*.4,W,.012,.25,.17,.03*sin(i*9+j),.003);K.wall(M.poster,u-.2395,y+.485+j*.4,W,.17,.25,-PI/2+.03*sin(i*9+j),(i*5+j*7+(w>0?3:0))%32)}}}
  function rack(u,w,a,len=1.9,y=0){for(const x of [-1,1])for(const z of [-.2,.2]){const [p,q2]=off(u,w,a,x*(len/2-.03),z);K.sbar([p,y,q2],[p,y+2,q2],.022,M.galv,6)}for(const h of [.15,.75,1.35,1.95])K.bev(M.galv,u,y+h,w,len,.03,.46,a,.006);solid(u,y+1,w,len,2,.46,a,'metal')
   for(const h of [.165,.765,1.365])for(let i=0;i<3;i++){const [p,q2]=off(u,w,a,-len/2+.35+i*(len-.7)/2,.03*sin(i*4+h));if(K.real&&(i+Math.round(h*10))%3)K.put('cardboard_box_01',p,y+h,q2,a+.3*sin(i*5+h),1.05);else K.dbev(i%2?M.drumOlive:M.navy,p,y+h+.13,q2,.42,.26,.34,a,.02)}P(M.ghost,u,y+1,w,len-.1,1.9,.4,false,a)}
  function valve(u,w){K.dec(new T.TorusGeometry(.16,.018,8,24).rotateY(PI/2),M.drumRed,u+.16,2.66,w);for(let i=0;i<3;i++){const a=i*PI/3;K.bar([u+.16,2.66-.15*cos(a),w-.15*sin(a)],[u+.16,2.66+.15*cos(a),w+.15*sin(a)],.01,M.drumRed,5)}K.bar([u-.1,2.66,w],[u+.16,2.66,w],.02,M.metal,8)}
  function pump(u,w,s){PB(M.statConc,u,.12,w,2.6,.24,1.5,true,0,0,.03);const g=new T.CylinderGeometry(.42,.42,1.3,28).rotateZ(PI/2);geo(t.lay(g,u,.8,w),M.tealPaint,u-.3,.8,w);for(let i=0;i<8;i++)K.dec(new T.TorusGeometry(.43,.014,6,28).rotateY(PI/2),M.tealPaint,u-.78+i*.13,.8,w);K.dec(new T.CylinderGeometry(.5,.5,.3,28).rotateZ(PI/2),M.rusted,u+.72,.8,w);K.bar([u+.72,1.2,w],[u+.72,LOWC,w],.12,M.rusted,14);K.dec(new T.CylinderGeometry(.19,.19,.08,14),M.metal,u+.72,1.6,w);solid(u,.7,w,2.1,1.2,.95,0,'metal');K.bar([u+.72,.8,w],[u+.72,.8,w+s*1.6],.1,M.rusted,12)}
  function cabinet(u,w,a,i){PB(i%2?M.steel:M.navy,u,1.05,w,1,2.1,.6,true,a,0,.02);const f=(x,y,z=.306)=>{const [p,q2]=off(u,w,a,x,z);return [p,y,q2]};K.dbev(M.metal,...f(0,1.05),.92,2,.01,a,.004);K.dbev(M.black,...f(0,1.7,.314),.6,.3,.01,a,.004);for(let k=0;k<4;k++)K.dbev(k===i%4?M.redBulb:k%2?M.tubeWarm:M.black,...f(-.24+k*.16,1.42,.318),.05,.05,.012,a,.01);K.bar(f(.36,.9,.33),f(.36,1.2,.33),.012,M.steelPole,6);K.wall(M.stencilDark,...f(0,1.18,.32),.5,.14,a,K.st('DANGER  HV'));K.bar([u,2.1,w],[u,LOWC,w],.05,M.galv,8)}
  function desk(u,w,s){PB(M.timber,u,.74,w,1.9,.06,.8,false,0,0,.012);for(const k of [-.8,.8])K.bev(M.steel,u+k,.36,w,.05,.72,.7,0,.01);solid(u,.4,w,1.9,.8,.8,0,'wood');K.dbev(M.black,u-.4,1,w,.5,.4,.36,.2,.03);K.dbev(M.enamel,u+.4,.8,w,.3,.05,.2,-.2,.01);K.bottles(u+.8,.77,w,2);K.wall(M.plates,u,2,s*20.23,1.2,.6,s>0?PI:0,sign('LAST TRAIN 23:58'))}

  // Three cars on the far track, doors open to the platform, seats and poles in
  // place. Its windows are real openings with glass in them.
  function train(){
   const face=-13.56,wall=-16.7,mid=(face+wall)/2,H=2.42
   for(let c=-1;c<=1;c++){const w0=c*12.9,L=12.4,a=w0-L/2,b=w0+L/2,doors=c?[2.5,9.9]:[3.4,9],glass=c?[4.4,6.2,8]:[1.3,5.1,7.3,11.1]
    const holes=[...doors.map(s=>rect(s,1.5,0,2.02)),...glass.map(s=>rect(s,1.4,.95,.9))].sort((p,q2)=>p.s-q2.s)
    const side=wallRun({a:[face,a],b:[face,b],y0:0,y1:H,t:.1,front:M.trainIn,back:M.trainOut,plain:M.trainOut,edge:M.trainOut,kind:'metal',holes}),far=wallRun({a:[wall,a],b:[wall,b],y0:0,y1:H,t:.1,front:M.trainOut,back:M.trainIn,plain:M.trainOut,edge:M.trainOut,kind:'metal',holes:[1.4,3.8,6.2,8.6,11].map(s=>rect(s,1.6,.95,.9))})
    for(const h of side.holes){if(h.y>0){frame(side,h,M.black);pane(side,h)}else{frame(side,h,M.black);const [u,w]=side.at(h.s);for(const k of ends){K.bev(M.trainDoor,u+.09,1.02,w+k*1.18,.05,1.98,.78,0,.02);K.dbev(M.glass,u+.12,1.45,w+k*1.18,.012,.7,.44,0,.02)}K.bev(M.steelPole,u+.08,.012,w,.5,.02,1.5,0,.004)}}
    for(const h of far.holes){frame(far,h,M.black);pane(far,h,0,M.dirtyPane)}
    for(const [u,k] of [[face,1],[wall,-1]]){for(const y of [.5,.62,.74])K.bev(M.steelPole,u+k*.055,y,w0,.012,.02,L-.1,0,.003);K.bev(M.trainBand,u+k*.056,2.14,w0,.016,.24,L-.04,0,.004);K.bev(M.trainOut,u+k*.03,-.42,w0,.12,.82,L,0,.03)}
    // floor, ceiling, roof
    sheet(M.lino,wall,face,a,b,.012);sheet(M.trainIn,wall,face,a,b,H-.06,{down:true});const roof=new T.CylinderGeometry(2.05,2.05,L,28,1,false,PI-.86+PI,1.72).rotateX(PI/2);void roof;K.bev(M.trainOut,mid,H+.06,w0,3.24,.2,L,0,.09);solid(mid,H+.08,w0,3.24,.24,L,0,'metal')
    // seats along both sides, poles and straps
    for(const [u,k,list] of [[wall+.32,1,[1.5,4.1,6.7,9.3,11.2]],[face-.32,-1,c?[6.2]:[6.2]]])for(const s of list){const w=a+s,l=k>0?(s===11.2?1.5:2.2):3.4;K.bev(M.moquette,u,.44,w,.46,.12,l,0,.05);K.bev(M.moquette,u-k*.24,.72,w,.1,.46,l,0,.04);K.bev(M.trainIn,u-k*.04,.19,w,.36,.38,l,0,.02);solid(u,.25,w,.5,.5,l,0,'cloth');for(const e of ends)K.bar([u+k*.2,.1,w+e*l/2],[u+k*.2,H-.08,w+e*l/2],.017,M.steelPole,8)}
    for(const k of [-.62,.62]){K.bar([mid+k,H-.32,a+.3],[mid+k,H-.32,b-.3],.015,M.steelPole,8);for(let i=0;i<9;i++){const w=a+1+i*1.3;K.bar([mid+k,H-.32,w],[mid+k,H-.48,w],.008,M.black,4);K.dec(new T.TorusGeometry(.055,.009,6,16).rotateY(PI/2),M.handRubber,mid+k,H-.53,w)}}
    for(const s of doors)K.bar([mid,0,a+s],[mid,H-.06,a+s],.018,M.steelPole,10)
    // lights: two a car, the middle one of the train nearly gone
    for(const [i,s] of [3.2,9.2].entries())tube(mid,H-.14,a+s,PI/2,{mat:c===0&&i?M.tubeBad:c&&(i===1)===(c>0)?M.tubeBad:M.tube,power:1.2,reach:7})
    for(let i=0;i<4;i++)poster(wall+.075,1.98-.0,a+2.6+i*2.4,PI/2,.22);K.floor(M.refuse,mid,w0-2,1.4,3,.1,.02);wet(mid+.2,w0+3,1.2,2.2,.1,.02);K.wall(M.graffiti,face+.075,.72,w0-(c||1)*.2,2.2,1.1,PI/2);K.floor(M.grimeRun,mid,w0,1.2,11,0,.016)
    // ends: closed at the outside, a rubber throat between cars
    for(const e of ends){const w=w0+e*(L/2-.05),outer=c===e;if(outer){PB(M.trainOut,mid,H/2,w,3.2,H,.12,true,0,0,.03);K.bev(M.glass,mid,1.6,w+e*.07,1.9,.8,.03,0,.02);K.bev(M.trainBand,mid,.7,w+e*.066,3,.3,.02,0,.004);for(const k of ends)K.dec(new T.CylinderGeometry(.1,.1,.05,18).rotateX(PI/2),M.crystal,mid+k*1.1,.42,w+e*.08)}
     else for(const k of ends)PB(M.trainIn,mid+k*1.12,H/2,w,.95,H,.1,true,0,0,.02)}}
   for(const s of ends){const w=s*6.45;for(const k of ends)PB(M.handRubber,mid+k*.68,1.1,w,.1,2.2,.56,true,0,0,.02);K.bev(M.escStep,mid,.02,w,1.3,.03,.7,0,.006);K.bev(M.handRubber,mid,2.2,w,1.46,.1,.56,0,.02);solid(mid,2.3,w,3.2,.3,.5,0,'metal')
    PB(M.statConc,-15.2,1.7,s*20.5,4,3.7,.3,true,0,0,.01);PB(M.statConc,-13.6,1.7,s*19.8,.3,3.7,1.4,true,0,0,.01)
    if(K.real)K.put('vintage_suitcase',mid+.5,0,s*11.6,.3,1);crates(mid-.0,s*4.2,1,.3)}
   K.bev(M.black,-13.42,-.03,0,.24,.03,39,0,.004)}
 }
 return {info,levels,spawns,build,TRACK,DEEP,UP}
})()

// The train that does not stop. Everybody's clock agrees with the host's
// (Arena.hostNow), so it is at the same place on every machine without a word
// sent. It comes every 45 s, from one end and then from the other. Five
// seconds before, the lamps dip, the floor trembles and the rails sing. Whoever
// is on the track when it passes is killed; each machine judges its own player
// and the host judges the bots, as with every other way to die.
const LastStopTrain=(()=>{
 const EVERY=45000,WARN=5000,SPEED=21,CARS=3,LEN=13.2,HALF=CARS*LEN/2,FAR=52,PASS=2*FAR/SPEED*1000,CODE=-4
 let g=null,L=null,cars=[],walls=[],rain=null,mats=null,sound=null,shook=0,lastPass=-1,forced=null,dust=null
 const lot=()=>DUEL_LOTS.find(l=>l.id==='laststop')
 const here=()=>!!g&&typeof basin!=='undefined'&&basin?.pvp&&Arena.room?.map==='laststop'&&Arena.room.phase==='play'
 // Where it is at a moment: `on` while it passes, `warn` 0 to 1 before that.
 function at(now=forced??Arena.hostNow()){
  const n=Math.floor(now/EVERY),t=now-n*EVERY,dir=n%2?-1:1,start=EVERY-PASS
  return {dir,n,on:t>=start,w:dir*(-FAR+(t-start)/1000*SPEED),warn:t>=start?1:clamp((t-(start-WARN))/WARN),due:(start-t)/1000}
 }
 function shell(M){
  // What shows through one window at night: lamps, far windows, seats, poles.
  const sight=canvasTex(1024,512,(c,W,H)=>{const f=c.createLinearGradient(0,0,0,H);f.addColorStop(0,'#a79c80');f.addColorStop(.28,'#84795f');f.addColorStop(1,'#2c2720');c.fillStyle=f;c.fillRect(0,0,W,H);c.fillStyle='#fff6da';c.fillRect(0,16,W,20);for(let i=0;i<5;i++){const x=20+i*205;c.fillStyle='#3c382e';c.fillRect(x-8,H*.2,176,H*.4);c.fillStyle='#0a0d10';c.fillRect(x,H*.22,160,H*.36);c.fillStyle='rgba(255,240,205,.16)';c.fillRect(x+12,H*.24,60,7)}c.fillStyle='#1d2932';c.beginPath();c.roundRect(-20,H*.66,W*.62,H*.4,20);c.fill();c.beginPath();c.roundRect(W*.7,H*.66,W*.5,H*.4,20);c.fill();for(let i=0;i<46;i++){c.fillStyle=['#46291f','#33424a','#5a4c2a'][i%3];c.fillRect((i*47)%W,H*(.71+.05*((i*3)%5)),15,11)}c.fillStyle='#b9b4a2';for(const x of [130,430,690,960])c.fillRect(x,18,8,H);c.fillRect(0,H*.13,W,5);const g=c.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,W*.6);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.45)');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='rgba(20,18,12,.3)';for(let i=0;i<300;i++)c.fillRect((i*137)%W,(i*71)%H,3,2+i%9)})
  const inside=std(0x0a0a0a,{map:sight,emissive:0xffffff,emissiveMap:sight,emissiveIntensity:.95,roughness:.12,metalness:.1})
  const skin=(name,rep,o)=>Real.pack?std(0xffffff,{map:Real.tex(name+'_d',{srgb:true,repeat:rep}),normalMap:Real.tex('rusty_painted_metal_n',{repeat:rep}),metalness:.3,roughness:.55,...o}):std(0x8a9091,{metalness:.3,roughness:.55,...o})
  const hull=skin('sheet_grey',.5,{color:0xc4cacc}),warn=skin('sheet_yellow',.5,{color:0xd9c48c}),teal=skin('sheet_teal',.5),dark=std(0x050708,{metalness:.2,roughness:.08,envMapIntensity:1.2}),board=std(0x111111,{map:canvasTex(512,96,(c,W,H)=>{c.fillStyle='#050504';c.fillRect(0,0,W,H);c.fillStyle='#ffab2e';c.font='bold 60px "Courier New"';c.textAlign='center';c.fillText('NOT IN SERVICE',W/2,68,480)}),emissive:0xffffff,emissiveIntensity:1.4});board.emissiveMap=board.map
  const halo=new T.SpriteMaterial({map:canvasTex(128,128,(c,W)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,246,222,1)');g.addColorStop(.12,'rgba(255,240,208,.55)');g.addColorStop(.4,'rgba(255,230,190,.13)');g.addColorStop(1,'rgba(255,230,190,0)');c.fillStyle=g;c.fillRect(0,0,W,W)}),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false})
  const red=std(0x7d3527,{roughness:.6,metalness:.2}),grime=std(0xffffff,{transparent:true,depthWrite:false,roughness:.9,map:canvasTex(1024,256,(c,W,H)=>{c.clearRect(0,0,W,H);for(let i=0;i<420;i++){const x=Math.random()*W,y=H*(.1+.8*Math.random()),l=20+Math.random()*120,g=c.createLinearGradient(0,y,0,y+l);g.addColorStop(0,`rgba(38,28,16,${.05+.2*Math.random()})`);g.addColorStop(1,'rgba(38,28,16,0)');c.fillStyle=g;c.fillRect(x,y,1+Math.random()*6,l)}const g=c.createLinearGradient(0,H*.55,0,H);g.addColorStop(0,'rgba(30,24,16,0)');g.addColorStop(1,'rgba(30,24,16,.72)');c.fillStyle=g;c.fillRect(0,0,W,H)})})
  const steel=std(0x53585a,{metalness:.5,roughness:.5}),under=std(0x2a2826,{roughness:.8,metalness:.2}),lamp=std(0x222222,{emissive:0xfff4dc,emissiveIntensity:9}),tail=std(0x220404,{emissive:0xff2a18,emissiveIntensity:4});for(const m of [red,steel,under,hull,warn,teal,grime])Radiance.light(m)
  return {inside,red,grime,steel,under,lamp,tail,hull,warn,teal,dark,board,halo}}
 function build({X,Y,Z,M}){
  L={X,Y,Z};mats=M;const S=shell(M),H=2.62,B=-.86,W2=LastStop.TRACK.half
  g=group(group(scene,0,0,0),X+LastStop.TRACK.u,Y,Z);g.name='Last Stop train';g.visible=false
  for(let i=0;i<CARS;i++){const c=new T.Group();c.position.z=(i-(CARS-1)/2)*LEN;g.add(c);cars.push(c);const l=LEN-.35,put=(geo,m,x=0,y=0,z=0,ry=0)=>{const o=mesh(c,geo,m,x,y,z);o.rotation.y=ry;o.castShadow=false;o.receiveShadow=true;return o}
   for(const k of [-1,1]){flank(c,S,k,l,W2,H,put);const e=k*(l/2);put(new T.PlaneGeometry(W2*2,H+.2),S.hull,0,(H-.2)/2,e,k>0?0:PI);if(i===(k>0?CARS-1:0))cab(c,S,k,e,W2,H,put)}
   put(soft(W2*2,.42,l,2,.18),S.steel,0,H-.24,0);put(new T.BoxGeometry(W2*2-.1,.5,l),S.under,0,B+.62,0);for(const z of [-l*.34,l*.34])for(const x of [-.72,.72])for(const d of [-.75,.75])put(new T.CylinderGeometry(.4,.4,.12,32).rotateZ(PI/2),S.under,x,B+.4-.38+.05,z+d);put(new T.BoxGeometry(1.4,.42,l*.3),S.under,0,B+.3,0)}
  // What stops rounds while it passes: standing slabs, lifted into use only
  // over the part of the track where the train is.
  for(let w=-26;w<=26;w+=4){const o=barrier({position:{x:X+LastStop.TRACK.u,y:Y,z:Z+w}},0,.85,0,W2*2-.1,3.4,4,0,'metal');walls.push({o,w,low:o.low,high:o.high});o.low=o.high=-999}
  // Rain over the street stairs at both ends.
  const n=900,p=new Float32Array(n*6),k=new Float32Array(n*2);for(let i=0;i<n;i++){const s=i%2?1:-1,x=-9.7+Math.random()*3.2,z=s*(27.8+Math.random()*7),v=Math.random();for(const e of [0,1]){p.set([x+(e?.02:0),e?.34:0,z],i*6+e*3);k[i*2+e]=v}}
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(p,3));rg.setAttribute('k',new T.BufferAttribute(k,1));rain=new T.LineSegments(rg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'attribute float k;uniform float t;varying float a;void main(){vec3 p=position;float f=fract(k-t*1.35);p.y+=f*8.5+.1;a=.34*smoothstep(0.,.08,f);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.62,.7,.8,a);}'}));rain.position.set(X,Y,Z);rain.frustumCulled=false;scene.add(rain)
 }
 // A side: skins, stripes, framed windows and double doors, one mesh a material.
 function flank(c,S,k,l,W2,H,put){const lists=new Map(),add=(m,g,x,y,z)=>{const q=g.index?g.toNonIndexed():g;q.translate(k*(W2+x),y,z);(lists.get(m)||lists.set(m,[]).get(m)).push(q)},plate=(m,x,y,z,w,h)=>add(m,new T.PlaneGeometry(w,h).rotateY(k*PI/2),x,y,z),box=(m,x,y,z,t,h,w)=>add(m,new T.BoxGeometry(t,h,w),x,y,z)
  const tall=H-.35;for(let i=0;i<4;i++)plate(S.hull,0,tall/2,(i-1.5)*l/4,l/4,tall);plate(S.teal,.004,tall-.17,0,l,.22);plate(S.red,.004,.72,0,l,.07);plate(S.grime,.012,tall/2,0,l,tall);for(const y of [.24,.42,.6])box(S.steel,.004,y,0,.016,.022,l)
  for(let i=0;i<8;i++){const z=(i-3.5)*l/8,door=i%4===1||i%4===2;if(door&&i%4===2)continue
   if(door){const m=z+l/16;box(S.under,0,.98,m,.03,1.94,1.5);for(const e of [-1,1]){plate(S.warn,.02,.98,m+e*.365,.7,1.88);box(S.under,.02,1.34,m+e*.365,.016,.86,.46);plate(S.inside,.031,1.34,m+e*.365,.4,.8)}box(S.steel,.012,.02,m,.06,.05,1.5)}
   else{box(S.under,.004,1.28,z,.03,.94,1.36);plate(S.inside,.022,1.28,z,1.26,.84);box(S.steel,.022,1.5,z,.012,.025,1.26)}
   if(i)box(S.under,.002,tall/2,(i-4)*l/8,.008,tall,.012)}
  for(const [m,list] of lists)put(U.mergeGeometries(list),m)}
 // The cab end: windscreens set back in a frame, a door between, wipers, grab
 // rails, lamp clusters in housings, a coupler and a skirt.
 function cab(c,S,k,e,W2,H,put){const z=d=>e+k*d,box=(m,x,y,d,w,h,t,r=.02)=>put(soft(w,h,t,2,Math.min(r,w*.45,h*.45,t*.45)),m,x,y,z(d)),bar=(a,b,rad,m)=>{const A=new V(a[0],a[1],z(a[2])),D=new V(b[0],b[1],z(b[2])).sub(A),o=put(new T.CylinderGeometry(rad,rad,D.length(),8),m);o.position.copy(A).addScaledVector(D,.5);o.quaternion.setFromUnitVectors(new V(0,1,0),D.normalize())}
  box(S.warn,0,.36,.05,W2*2-.02,.98,.12,.05);box(S.teal,0,H-.3,.05,W2*2-.02,.26,.12,.05);for(const x of [-.93,.93]){box(S.dark,x,1.44,.02,.86,.86,.05);for(const [dx,dy,w,h] of [[0,.46,.98,.08],[0,-.46,.98,.08],[.46,0,.08,.98],[-.46,0,.08,.98]])box(S.under,x+dx,1.44+dy,.06,w,h,.1,.025);bar([x+.1,1,.12],[x-.24,1.66,.09],.009,S.under);bar([x-.3,1.42,.09],[x-.18,1.86,.09],.014,S.under)}
  box(S.hull,0,1.12,.05,.74,2,.1,.03);box(S.dark,0,1.46,.09,.5,.7,.04);for(const x of [-.4,.4])bar([x,.5,.13],[x,1.7,.13],.014,S.steel);const b=put(new T.PlaneGeometry(1.5,.24),S.board,0,H-.3,z(.115),k>0?0:PI);void b
  for(const x of [-.95,.95]){box(S.under,x,.44,.1,.36,.56,.1,.04);for(const o of [S.lamp,S.tail]){const y=o===S.lamp?.32:.62,l=put(new T.CircleGeometry(o===S.lamp?.115:.07,24),o,x,y,z(.155),k>0?0:PI);l.userData.end=o===S.lamp?k:-k;if(o===S.lamp){const q=new T.Sprite(S.halo);q.scale.setScalar(2.1);q.position.set(x,y,z(.3));q.userData.end=k;c.add(q)}}bar([x-.24*Math.sign(x)*-1,.9,.14],[x+.02,.9,.14],.012,S.steel)}
  box(S.under,0,-.3,.1,W2*2-.1,.34,.3,.05);box(S.under,0,-.3,.42,.3,.24,.5,.05);box(S.under,0,-.3,.68,.42,.34,.12,.05);for(const x of [-.55,.55])curveHose(x)
  function curveHose(x){const g=new T.TubeGeometry(new T.CatmullRomCurve3([[x,-.2,.26],[x*.9,-.44,.42],[x*.6,-.5,.44],[x*.4,-.34,.4]].map(p=>new V(p[0],p[1],z(p[2])))),16,.024,8);put(g,S.under)}}
 const soft=(w,h,d,s,r)=>new B.RoundedBoxGeometry(w,h,d,s,r)
 // What the puddles show: one picture all round from the middle of each room,
 // taken once, a room at a time, when the surfaces have been unpacked.
 const ROOMS=[['standing',[-7.9,1.2,1.7],[-16.7,0,-27],[6,3.3,27]],['standHall',[-4,LastStop.UP+1.4,1.6],[-13.2,LastStop.UP,-20],[6,7.1,20]],['standTunnel',[8.6,1.4,0],[6.3,0,-20],[17,3.4,20]],['standBack',[13,LastStop.UP+1.4,1.2],[6.2,LastStop.UP,-13.3],[17,7,13.3]]]
 let since=0
 function mirror(){
  const r=mats&&!g.visible&&ROOMS.find(r=>!mats[r[0]].uniforms.on.value);if(!r)return;since||=performance.now();if(performance.now()-since<2500)return
  const u=mats[r[0]].uniforms,rt=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cam=new T.CubeCamera(.15,60,rt),auto=renderer.autoClear,shade=renderer.shadowMap.needsUpdate,at=p=>new V(L.X+p[0],L.Y+p[1],L.Z+p[2])
  cam.position.copy(at(r[1]));for(const q of ROOMS)mats[q[0]].visible=false;DuelMaps.hideZones();renderer.autoClear=true;renderer.shadowMap.needsUpdate=false
  try{cam.updateMatrixWorld(true);cam.update(renderer,scene)}finally{renderer.autoClear=auto;renderer.shadowMap.needsUpdate=shade;for(const q of ROOMS)mats[q[0]].visible=true}
  u.seen.value=rt.texture;u.from.value.copy(cam.position);u.lo.value.copy(at(r[2]));u.hi.value.copy(at(r[3]));u.on.value=1}
 // Draw it, light the room by it, and lift its slabs, for one moment in time.
 function pose(s){
  const u=Radiance.uniforms;g.visible=s.on
  if(s.on){g.position.z=L.Z+s.w;for(const c of cars){const z=s.w+c.position.z;c.visible=abs(z)<27.4+LEN/2;for(const o of c.children)if(o.userData.end)o.visible=o.userData.end===s.dir}}
  for(const q of walls){const up=s.on&&abs(q.w-s.w)<HALF-2.6;q.o.low=up?q.low:-999;q.o.high=up?q.high:-999}
  // The lamps on its nose reach the station before it does.
  const near=s.on?1:clamp(1-s.due/2.2)**2,head=s.on?s.w+s.dir*HALF:-s.dir*(27+max(0,s.due)*SPEED*.5)
  u.giBeam.value.set(L.X+LastStop.TRACK.u,L.Y+.4,L.Z+head,near);u.giRun.value.set(s.dir,s.on?1:0,L.Z+s.w,HALF);u.giRoom.value.set(L.X-13.3,L.X+6.05,L.Y+LastStop.UP-.32,L.Y)
  const e=elapsed||performance.now()/1000,dip=s.warn>0?1-.5*s.warn*(.5+.5*Math.sign(sin(e*31)+sin(e*17.3)+.6*sin(e*7.1)-.35)):1
  u.giLamp.value=dip;const bad=sin(e*23)+sin(e*9.7)+sin(e*3.1)>1.1?.12:1
  if(mats){mats.tube.emissiveIntensity=3.4*dip;mats.tubeWarm.emissiveIntensity=2.6*dip;mats.tubeBad.emissiveIntensity=2.2*dip*bad;mats.litSign.emissiveIntensity=1.5*dip;mats.litPoster.emissiveIntensity=.55*dip}
  if(rain)rain.material.uniforms.t.value=e%1000
 }
 function rest(){if(!g)return;g.visible=false;for(const q of walls)q.o.low=q.o.high=-999;const u=Radiance.uniforms;u.giLamp.value=1;u.giBeam.value.w=0;u.giRun.value.y=0;hush()}
 const onTrack=(x,y,z,s,pad=0)=>abs(x-L.X-LastStop.TRACK.u)<LastStop.TRACK.half+pad&&y<L.Y+2.3&&abs(z-L.Z-s.w)<HALF+.2
 let was=false,warm=0
 // Its paint, shaders and pictures are made ready while the round counts in, by
 // drawing it once out of sight behind the tunnel's end. Without this the game
 // caught its breath for half a second the first time it came.
 function ready(){const show=++warm%10===5;g.visible=show;g.position.z=L.Z-LastStop.TRACK.half-70;for(const c of cars){c.visible=true;for(const o of c.children){o.frustumCulled=!show;if(o.userData.end)o.visible=true}}}
 function step(dt){
  if(!here()){if(was){was=false;rest()}return}
  was=true;const s=at();pose(s);if(warm<40&&!s.on)ready();else mirror()
  const p=player.root.position,d=abs(p.x-L.X-LastStop.TRACK.u)
  if(s.warn>0){const near=s.on?clamp(1-max(0,abs(p.z-L.Z-s.w)-HALF)/26):.32*s.warn,k=near*clamp(1.15-d/20);shook-=dt;if(shook<=0&&k>.05&&state==='play'){shook=.09;Jolt.add(.34*k,Math.random()<.5?-1:1)}}
  noise(s)
  if(!s.on)return
  // You, on your own machine; the bots, on the host's.
  if(player.hp>0&&!Arena.locked()&&onTrack(p.x,p.y,p.z,s,.32))Arena.die(null,{w:CODE})
  if(Arena.room.isHost)for(const b of Bots.all.values())if(b.alive&&onTrack(b.x,b.y,b.z,s,.32))Bots.wound(b.id,400,null,{life:b.life,w:CODE})
 }
 // For the bots: is this a bad moment to step down onto the track?
 const danger=()=>{if(!here())return false;const s=at();return s.on||s.due<4.2}
 const trench=(x,y,z)=>!!L&&abs(x-L.X-LastStop.TRACK.u)<2.05&&y<L.Y-.45&&abs(z-L.Z)<27.4

 // ---------- its sound: no recording of a train is in the game, so this one is
 // made from filtered noise, with the recorded clanks for the rail joints.
 function start(){
  const c=audio,n=c.sampleRate*3,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let lp=0;for(let i=0;i<n;i++){lp+=(Math.random()*2-1-lp)*.12;d[i]=lp*2.4}for(let i=0;i<4000;i++){const v=i/4000;d[i]=d[i]*v+d[n-4000+i]*(1-v)}
  const src=c.createBufferSource();src.buffer=b;src.loop=true;src.loopEnd=(n-4000)/c.sampleRate
  const out=c.createGain(),pan=c.createPanner();out.gain.value=0;pan.panningModel='HRTF';pan.rolloffFactor=0
  const band=(type,f,Q,gain)=>{const q=c.createBiquadFilter(),g2=c.createGain();q.type=type;q.frequency.value=f;q.Q.value=Q;g2.gain.value=gain;src.connect(q).connect(g2).connect(out);return {q,g:g2}}
  sound={src,out,pan,low:band('lowpass',95,.8,2.6),roar:band('bandpass',420,.6,1.1),air:band('highpass',1500,.4,.5),sing:band('bandpass',2350,26,2.2)};out.connect(pan).connect(master);const echo=MapSound.input();if(echo){const w=c.createGain();w.gain.value=.5;out.connect(w).connect(echo)}src.start()
 }
 function hush(){if(!sound)return;const s=sound;sound=null;s.out.gain.setTargetAtTime(0,audio.currentTime,.2);setTimeout(()=>{try{s.src.stop();s.out.disconnect();s.pan.disconnect()}catch(e){}},1500)}
 let joint=0,blown=-1
 function noise(s){
  if(!audio||audio.state==='closed'||typeof master==='undefined')return
  if(s.warn<=0){hush();return}
  if(!sound)start()
  const t=audio.currentTime,p=camera.position,z=L.Z+(s.on?clamp(p.z-L.Z,s.w-HALF,s.w+HALF):-s.dir*30),dx=L.X+LastStop.TRACK.u-p.x,dz=z-p.z,dy=L.Y+.5-p.y,d=hypot(dx,dz,dy),gap=s.on?1:.75*s.warn**1.3,up=dy<-3?.6:1
  if(sound.pan.positionX){sound.pan.positionX.setTargetAtTime(p.x+dx,t,.05);sound.pan.positionY.setTargetAtTime(p.y+dy,t,.05);sound.pan.positionZ.setTargetAtTime(z,t,.05)}
  sound.out.gain.setTargetAtTime(.95*gap*up/(1+(d/(s.on?11:24))**1.5),t,.09);sound.sing.g.gain.setTargetAtTime(s.on?.4:2.6,t,.2);sound.air.g.gain.setTargetAtTime(s.on?.75:.05,t,.1);sound.roar.q.frequency.setTargetAtTime(s.on?460:240,t,.2)
  if(!s.on&&s.due<4.3&&blown!==s.n&&SoundBank.has('horn')){blown=s.n;const v=Hearing.place(new V(p.x+dx,p.y+dy,z),.5*up,0,0,4000);if(v)SoundBank.play('horn',v.out,{rate:1.7})}
  if(s.on&&SoundBank.has('clank')&&(joint-=1)<=0){joint=9;const v=Hearing.place(new V(p.x+dx,p.y+dy,z),.5*up/(1+(d/9)**1.4),0,0,900);if(v)SoundBank.play('clank',v.out,{rate:.55+.1*Math.random()})}
 }
 return {build,step,at,pose,mirror,rest,danger,trench,CODE,EVERY,PASS,WARN,HALF,force(v){forced=v},get built(){return !!g}}
})()
