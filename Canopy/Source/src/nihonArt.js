// Everything Japanese that is painted: signs, shop curtains, banners, lanterns,
// roof tiles, tatami, paper and cloth. Pictures are drawn once at load. Letters
// use whichever Japanese font the computer has.
const NihonArt=(()=>{
 const MIN='"Hiragino Mincho ProN","Yu Mincho","YuMincho","MS Mincho","Noto Serif CJK JP",serif',KAI='"YuKyokasho","Klee","BIZ UDMincho","Hiragino Mincho ProN","Yu Mincho","MS Mincho",serif'
 let s=77131
 const R=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296},rr=(a,b)=>a+(b-a)*R()
 const wrap=(t,x=1,y=1)=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=8;return t}
 // Relief from a height function, so tiles and mats catch the light properly.
 function relief(w,h,f,strength=1){
  const H=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)H[y*w+x]=f(x/w,y/h)
  const d=new Uint8Array(w*h*4),at=(x,y)=>H[((y+h)%h)*w+(x+w)%w]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=(at(x-1,y)-at(x+1,y))*strength*w*.5,b=(at(x,y+1)-at(x,y-1))*strength*h*.5,l=1/hypot(a,b,1),i=((h-1-y)*w+x)*4
   d[i]=(a*l*.5+.5)*255;d[i+1]=(b*l*.5+.5)*255;d[i+2]=(l*.5+.5)*255;d[i+3]=255}
  const t=new T.DataTexture(d,w,h);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return wrap(t)
 }
 // ---------- printed things: one picture holds every sign and cloth
 const S=2048,spots={},jobs=[]
 function vertical(p,text,x,y0,y1,size,max=99){
  const n=[...text].length,step=min(size*1.08,(y1-y0)/n),y=(y0+y1)/2-(n-1)*step/2
  p.textAlign='center';p.textBaseline='middle';p.font='900 '+min(size,step*.98)+'px '+KAI
  ;[...text].forEach((c,i)=>{if(c==='ー'){p.save();p.translate(x,y+i*step);p.rotate(PI/2);p.fillText(c,0,0);p.restore()}else p.fillText(c,x,y+i*step)})
 }
 function grain(p,w,h,c,dark,along=true){
  p.fillStyle=c;p.fillRect(0,0,w,h)
  for(let i=0;i<(along?h:w)*.9;i++){const q=R()*(along?h:w);p.globalAlpha=rr(.03,.2);p.strokeStyle=R()<.62?dark:'#e6c290';p.lineWidth=rr(.5,1.8);p.beginPath();if(along){p.moveTo(0,q);p.bezierCurveTo(w*.3,q+rr(-5,5),w*.7,q+rr(-5,5),w,q+rr(-3,3))}else{p.moveTo(q,0);p.bezierCurveTo(q+rr(-5,5),h*.3,q+rr(-5,5),h*.7,q+rr(-3,3),h)}p.stroke()}
  p.globalAlpha=1
 }
 function wear(p,w,h,n=.012){for(let i=0;i<w*h*n;i++){p.fillStyle=R()<.5?'#0000001c':'#ffffff14';p.fillRect(R()*w,R()*h,rr(1,7),rr(.6,2))}}
 function weave(p,w,h,c){
  p.fillStyle=c;p.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=2){p.fillStyle='rgba(255,255,255,'+rr(0,.05)+')';p.fillRect(0,y,w,1)}for(let x=0;x<w;x+=2){p.fillStyle='rgba(0,0,0,'+rr(0,.09)+')';p.fillRect(x,0,1,h)}
 }
 const put=(k,w,h,fn)=>jobs.push([k,w,h,fn])
 // A carved shop board: big characters, a small English line, an iron-bound rim.
 const board=(k,jp,en,ink='#17110c',base='#9b7046')=>put('k_'+k,560,150,(p,w,h)=>{
  grain(p,w,h,base,'#3a2413');p.strokeStyle='#2a1a0f';p.lineWidth=11;p.strokeRect(5,5,w-10,h-10);p.strokeStyle='#c79a62';p.lineWidth=2;p.strokeRect(14,14,w-28,h-28)
  p.textAlign='center';p.textBaseline='middle';p.font='900 76px '+KAI
  p.fillStyle='#e6bf8a66';p.fillText(jp,w/2+2,66,w-60);p.fillStyle=ink;p.fillText(jp,w/2,64,w-60)
  p.font='600 23px Georgia';p.fillStyle=ink;p.fillText(en.toUpperCase(),w/2,121,w-70);wear(p,w,h)})
 const post=(k,jp,base='#8a6240',ink='#140e0a')=>put('v_'+k,96,300,(p,w,h)=>{grain(p,w,h,base,'#3a2413',false);p.strokeStyle='#2a1a0f';p.lineWidth=7;p.strokeRect(3,3,w-6,h-6);p.fillStyle=ink;vertical(p,jp,w/2,18,h-18,70);wear(p,w,h)})
 const curtain=(k,jp,c='#22365c',ink='#f1ead9',mon=0)=>put('n_'+k,420,170,(p,w,h)=>{
  weave(p,w,h,c);const n=[...jp].length;p.fillStyle=ink;p.textAlign='center';p.textBaseline='middle';p.font='900 98px '+KAI
  if(mon)crest(p,mon,w/2,h*.52,56,ink,c);else[...jp].forEach((ch,i)=>p.fillText(ch,w*(i+.5)/n,h*.55))
  p.globalAlpha=.4;p.strokeStyle=ink;p.lineWidth=2;p.setLineDash([7,5]);p.beginPath();p.moveTo(0,9);p.lineTo(w,9);p.stroke();p.setLineDash([]);p.globalAlpha=1
  const g=p.createLinearGradient(0,0,0,h);g.addColorStop(.6,'#0000');g.addColorStop(1,'#d8c9a024');p.fillStyle=g;p.fillRect(0,0,w,h);wear(p,w,h,.006)})
 const banner=(k,jp,c,ink='#fff7e6')=>put('b_'+k,104,440,(p,w,h)=>{weave(p,w,h,c);p.fillStyle=ink;p.fillRect(0,0,w,14);p.fillRect(0,h-22,w,8);vertical(p,jp,w/2,34,h-44,78);wear(p,w,h,.006)})
 function crest(p,k,x,y,r,ink,back){
  p.save();p.translate(x,y);p.fillStyle=p.strokeStyle=ink;p.lineWidth=r*.1
  p.beginPath();p.arc(0,0,r,0,TAU);p.stroke()
  if(k===1)for(let i=0;i<5;i++){p.rotate(TAU/5);p.beginPath();p.ellipse(0,-r*.46,r*.24,r*.34,0,0,TAU);p.fill();p.fillStyle=back;p.beginPath();p.moveTo(0,-r*.84);p.lineTo(r*.07,-r*.66);p.lineTo(-r*.07,-r*.66);p.fill();p.fillStyle=ink}
  else if(k===2)for(let i=0;i<3;i++){p.rotate(TAU/3);p.beginPath();p.arc(0,-r*.42,r*.34,0,TAU);p.fill();p.beginPath();p.moveTo(r*.3,-r*.46);p.quadraticCurveTo(r*.72,-r*.2,r*.5,r*.36);p.quadraticCurveTo(r*.46,-r*.1,0,-r*.12);p.fill()}
  else{for(let i=0;i<16;i++){p.rotate(TAU/16);p.beginPath();p.ellipse(0,-r*.55,r*.1,r*.3,0,0,TAU);p.fill()}p.beginPath();p.arc(0,0,r*.2,0,TAU);p.fill()}
  p.restore()
 }
 board('mochi','まんごう餅','Mochi Shop','#1b0f08','#a87a4a');board('general','よろず屋','General Store');board('inn','旅館 辻乃宿','Tsujino Ryokan','#d9b45c','#33241a')
 board('forge','鍛冶屋','Blacksmith','#0f0d0c','#7b5a3c');board('apothecary','薬種商','Apothecary','#d9b45c','#2c2a22');board('herbs','漢方薬草','Herb House','#122014')
 board('noodles','手打うどん','River Noodles','#5e130d','#b48655');board('tea','蘭茶屋','Ranchaya Tea House','#d9b45c','#33201c');board('carpenter','大工 棟梁','Carpenter')
 board('produce','青物市場','Produce Hall','#10240f','#a77c4b');board('repair','修理 万年堂','Repair Shop');board('pottery','陶芸 窯元','Pottery Studio','#3d160b','#a87c50');board('cloth','呉服 染物','Cloth Market','#142247','#a87c50')
 board('temple','万福寺','Mampuku-ji Temple','#d9b45c','#2a1f17');board('shrine','蘭平神社','Randaira Shrine','#d9b45c','#241d18')
 board('trader','買取 販売','Trader  ·  Buy / Sell');board('bounty','尋ね人','Bounties  ·  Paid on return','#6a120c');board('stash','貸蔵','Stash for sale');board('mine','我が蔵','Your stash','#123016')
 board('town0','万果辻','Mankatsuji','#d9b45c','#2c1f17');board('town1','蘭平村','Randaira','#d9b45c','#2c1f17')
 board('s_fruit','果物','Fruit  ·  Fresh today');board('s_spice','乾物','Dried goods & spice');board('s_fish','川魚','River fish');board('s_cloth','反物','Cloth & thread');board('s_smith','鉄砲鍛冶','Gunsmith','#d9b45c','#26211e')
 for(const [k,v] of Object.entries({mochi:'餅',general:'雑貨',inn:'御宿',forge:'鍛冶',apothecary:'薬',herbs:'漢方',noodles:'うどん',tea:'御茶',carpenter:'大工',produce:'青果',repair:'修理',pottery:'陶器',cloth:'呉服',sake:'地酒',danger:'火の用心'}))post(k,v)
 curtain('mochi','お餅','#8c2a22');curtain('general','よろず');curtain('inn','御宿','#2b2440');curtain('apothecary','くすり','#24483a');curtain('herbs','薬草','#2f4a35');curtain('noodles','うどん');curtain('tea','お茶','#5b2338');curtain('produce','青物','#2d4a2a')
 curtain('repair','修理','#5a4a33');curtain('pottery','やきもの','#6b3a22');curtain('cloth','呉服','#1d2a52');curtain('mon1','','#22365c','#f1ead9',1);curtain('mon2','','#4d2030','#f1ead9',2);curtain('mon3','','#e4dcc6','#22365c',3);curtain('forge','鍛冶','#26262a');curtain('fish','魚','#1f4a63');curtain('fruit','果物','#7a3a20')
 banner('festival','奉納 夏祭','#a3271d');banner('mochi','名物 草餅','#3f6a35');banner('noodles','手打うどん','#22365c');banner('tea','抹茶 団子','#3f6a35');banner('sake','地酒 あり','#e9e1cc','#1a1a1e');banner('shrine','奉納 蘭平神社','#e9e1cc','#a3271d');banner('fish','川魚 新鮮','#1f4a63');banner('fruit','万果 甘し','#c26a1c')
 // Straw sake barrels, tea chests, rice bags, votive tablets, notices, a scroll.
 for(const [k,jp,c] of [['sake0','万果','#b3221a'],['sake1','蘭乃露','#1f3a72'],['sake2','大辻','#1b1714']])put(k,300,200,(p,w,h)=>{p.fillStyle='#d9cda6';p.fillRect(0,0,w,h);for(let i=0;i<900;i++){p.fillStyle=choose1(['#b49e68','#efe6c4','#a48d58']);p.globalAlpha=.4;p.fillRect(R()*w,R()*h,1.3,rr(8,40))}p.globalAlpha=1;for(const y of [16,h-26]){p.fillStyle='#8d7542';p.fillRect(0,y,w,10)}p.strokeStyle=c;p.lineWidth=5;p.strokeRect(36,34,w-72,h-74);p.fillStyle=c;p.textAlign='center';p.textBaseline='middle';p.font='900 88px '+KAI;p.fillText(jp,w/2,h/2,w-92)})
 put('ema',150,110,(p,w,h)=>{grain(p,w,h,'#d8b483','#8d6338');p.fillStyle='#1c1510';p.font='600 17px '+KAI;p.textAlign='center';p.fillText('家内安全',44,40);p.fillText('無事帰還',44,66);p.fillStyle='#a3271d';p.beginPath();p.arc(108,50,21,0,TAU);p.fill();p.strokeStyle='#26543a';p.lineWidth=6;p.beginPath();p.moveTo(82,86);p.quadraticCurveTo(108,62,140,84);p.stroke()})
 put('notice',150,210,(p,w,h)=>{p.fillStyle='#e6dabb';p.fillRect(0,0,w,h);p.fillStyle='#201a15';for(let i=0;i<6;i++)vertical(p,['市日お知らせ','毎朝六時より','広場にて開く','皆様お越しを','村役場','万果辻'][i],w-20-i*22,18,h-(i>3?70:26),17);p.fillStyle='#b3221a';p.fillRect(14,h-46,28,28);wear(p,w,h)})
 put('scroll',130,330,(p,w,h)=>{p.fillStyle='#7c6a45';p.fillRect(0,0,w,h);p.fillStyle='#e9e0c6';p.fillRect(13,46,w-26,h-92);p.fillStyle='#17130f';vertical(p,'一期一会',w/2,60,h-64,60);p.fillStyle='#b3221a';p.fillRect(w-36,h-72,14,14)})
 put('wanted',150,210,(p,w,h)=>{p.fillStyle='#e2d3ad';p.fillRect(0,0,w,h);p.strokeStyle='#201a15';p.lineWidth=2;p.strokeRect(7,7,w-14,h-14);p.fillStyle='#8c1a14';p.font='900 34px '+KAI;p.textAlign='center';p.fillText('御尋者',w/2,42);p.fillStyle='#2b241d';p.beginPath();p.ellipse(w/2,102,24,30,0,0,TAU);p.fill();p.fillRect(w/2-40,132,80,26);p.fillStyle='#e2d3ad';p.fillRect(w/2-16,96,11,4);p.fillRect(w/2+6,96,11,4);p.fillStyle='#201a15';p.font='900 20px '+KAI;p.fillText('賞金有り',w/2,188);wear(p,w,h)})
 put('tea',150,150,(p,w,h)=>{grain(p,w,h,'#b48f5e','#5a3a1e');p.fillStyle='#26543a';p.beginPath();p.arc(w/2,h/2,52,0,TAU);p.fill();p.fillStyle='#efe5ca';p.font='900 64px '+KAI;p.textAlign='center';p.textBaseline='middle';p.fillText('茶',w/2,h/2+4)})
 put('rice',150,150,(p,w,h)=>{p.fillStyle='#c9b27a';p.fillRect(0,0,w,h);for(let i=0;i<700;i++){p.fillStyle=choose1(['#a58b50','#e6d29a','#8d7440']);p.globalAlpha=.5;p.fillRect(R()*w,R()*h,1.4,rr(6,26))}p.globalAlpha=1;p.fillStyle='#1b1510';p.font='900 84px '+KAI;p.textAlign='center';p.textBaseline='middle';p.fillText('米',w/2,h/2+4)})
 function choose1(a){return a[Math.floor(R()*a.length)]}
 let tall=0
 function print(){
  let x=0,y=0,row=0;jobs.sort((a,b)=>b[2]-a[2])
  for(const q of jobs){const [,w,h]=q;if(x+w+6>S){x=0;y+=row+6;row=0}q.x=x;q.y=y;x+=w+6;row=max(row,h)}
  tall=Math.ceil((y+row+6)/4)*4;if(tall>4096)throw Error('The sign sheet is full')
  return canvasTex(S,tall,p=>{
   p.fillStyle='#3a2a1c';p.fillRect(0,0,S,tall)
   for(const q of jobs){const [k,w,h,fn]=q;p.save();p.translate(q.x,q.y);p.beginPath();p.rect(0,0,w,h);p.clip();fn(p,w,h);p.restore();spots[k]=[q.x+1.5,q.y+1.5,w-3,h-3,w/h]}})
 }
 const spot=k=>{const r=spots[k];if(!r)throw Error('No print '+k);return [r[0]/S,1-(r[1]+r[3])/tall,(r[0]+r[2])/S,1-r[1]/tall,r[4]]}
 // Paper lanterns: ribs and one or two characters. Four side by side.
 function lanterns(){return canvasTex(1024,256,(p,W,H)=>{
  for(const [i,[c,ink,jp]] of [['#c5301f','#170b08','祭'],['#f0e4c8','#1b1310','御神燈'],['#c5301f','#170b08','酒'],['#f0e4c8','#8c1a14','茶']].entries()){
   const x=i*256,g=p.createLinearGradient(x,0,x+256,0);g.addColorStop(0,c);g.addColorStop(1,c);p.fillStyle=g;p.fillRect(x,0,256,H);p.fillStyle=ink
   for(const o of [64,192])if(jp.length>1){p.save();p.translate(x+o,0);p.scale(.85,1);vertical(p,jp,0,34,H-34,60);p.restore()}else{p.font='900 104px '+KAI;p.textAlign='center';p.textBaseline='middle';p.save();p.translate(x+o,H/2);p.scale(.62,1);p.font='900 128px '+KAI;p.fillText(jp,0,0);p.restore()}
   for(let y=0;y<H;y+=16){const s=p.createLinearGradient(0,y,0,y+16);s.addColorStop(0,'#0005');s.addColorStop(.3,'#0000');s.addColorStop(.7,'#fff2');s.addColorStop(1,'#0004');p.fillStyle=s;p.fillRect(x,y,256,16)}
   p.fillStyle='#15100c';p.fillRect(x,0,256,15);p.fillRect(x,H-15,256,15)
  }})}
 // Silver-grey fired clay roof tiles: six across, five up, 1.68 m by 1.5 m.
 function tiles(){
  const N=6,M=5,map=wrap(canvasTex(768,640,(p,W,H)=>{
   p.fillStyle='#17191b';p.fillRect(0,0,W,H);const w=W/N,h=H/M
   for(let j=0;j<M;j++)for(let i=0;i<N;i++){
    const t=rr(-13,13),b=rr(-3,5),x=i*w,y=j*h,g=p.createLinearGradient(x,0,x+w,0),c=k=>'rgb('+[92+t,97+t,103+t+b].map(v=>v*k|0)+')'
    g.addColorStop(0,c(.62));g.addColorStop(.2,c(1.12));g.addColorStop(.45,c(.86));g.addColorStop(.75,c(.78));g.addColorStop(1,c(.6));p.fillStyle=g;p.fillRect(x+1,y,w-2,h-3)
    const s=p.createLinearGradient(0,y,0,y+h);s.addColorStop(0,'#0009');s.addColorStop(.12,'#0000');s.addColorStop(.86,'#fff0');s.addColorStop(.95,'#dfe6ee33');s.addColorStop(1,'#000c');p.fillStyle=s;p.fillRect(x,y,w,h)
    if(R()<.3)for(let k=0;k<9;k++){p.fillStyle=choose1(['#5d6a3a55','#8a8b7a44','#3c443144']);p.beginPath();p.ellipse(x+R()*w,y+R()*h,rr(3,15),rr(2,9),R()*3,0,TAU);p.fill()}
   }
   for(let i=0;i<9000;i++){p.fillStyle=R()<.5?'#00000022':'#ffffff12';p.fillRect(R()*W,R()*H,rr(1,3),rr(1,3))}}))
  const n=relief(384,320,(u,v)=>{const y=(v*M)%1;return .05*(y>.94?(1-y)/.06:.2+.8*y)},1)
  return [map,n]
 }
 function tatami(){return [wrap(canvasTex(512,512,(p,W,H)=>{p.fillStyle='#b8ab6c';p.fillRect(0,0,W,H);for(let y=0;y<H;y+=4)for(let x=0;x<W;x+=16){p.fillStyle=choose1(['#c9bd80','#aa9c5c','#bfb274','#b1a767']);p.fillRect(x+((y/4)%2)*8,y,15,3.2)}for(let x=0;x<W;x+=64){p.fillStyle='#0001';p.fillRect(x,0,2,H)}})),relief(256,256,(u,v)=>.012*abs(Math.sin(v*PI*64))+.004*abs(Math.sin(u*PI*16)))]}
 function paper(){return canvasTex(256,256,(p,W,H)=>{p.fillStyle='#efe6cf';p.fillRect(0,0,W,H);for(let i=0;i<700;i++){p.strokeStyle=R()<.5?'#c9b98c33':'#ffffff55';p.lineWidth=rr(.4,1.4);const x=R()*W,y=R()*H,a=R()*6;p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+9*cos(a),y+9*sin(a),x+rr(6,26)*cos(a+.4),y+rr(6,26)*sin(a+.4));p.stroke()}})}
 // Weathered reed thatch, seen as cut ends under the eave and combed on top.
 function thatch(){
  const map=wrap(canvasTex(1024,1024,(p,W,H)=>{
   p.fillStyle='#6d6047';p.fillRect(0,0,W,H)
   for(let i=0;i<30;i++){const x=R()*W,y=R()*H,r=rr(80,240);for(const dx of [0,-W,W])for(const dy of [0,-H,H]){const g=p.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);g.addColorStop(0,choose1(['#4a4a2c40','#8f7f5a3a','#3a332640']));g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x+dx-r,y+dy-r,2*r,2*r)}}
   for(let i=0;i<26000;i++){const x=R()*W,y=R()*H,l=rr(20,74);p.strokeStyle=choose1(['#9b8a62','#b3a176','#54482f','#3d3423','#7d6f4e','#857a5c']);p.globalAlpha=rr(.25,.75);p.lineWidth=rr(.7,2.1);p.beginPath();p.moveTo(x,y);p.lineTo(x+rr(-5,5),y+l);p.stroke();if(y+l>H){p.beginPath();p.moveTo(x,y-H);p.lineTo(x+rr(-4,4),y+l-H);p.stroke()}}p.globalAlpha=1}))
  return map
 }
 const straw=()=>wrap(canvasTex(256,256,(p,W,H)=>{p.fillStyle='#c0a562';p.fillRect(0,0,W,H);for(let i=0;i<3800;i++){p.strokeStyle=choose1(['#dcc588','#a18645','#8a6f38','#e9d8a3']);p.globalAlpha=.6;p.lineWidth=rr(.6,1.7);const x=R()*W,y=R()*H;p.beginPath();p.moveTo(x,y);p.lineTo(x+rr(-3,3),y+rr(10,34));p.stroke()}}))
 // Leaf and blossom sprays with clear edges, four to a sheet.
 function sprays(kind){return canvasTex(512,512,(p,W,H)=>{
  p.clearRect(0,0,W,H)
  for(let q=0;q<4;q++){const X=128+(q%2)*256,Y=128+(q>>1)*256
   p.save();p.beginPath();p.rect(X-126,Y-126,252,252);p.clip()
   if(kind==='sakura'){
    p.strokeStyle='#4a3226';p.lineWidth=3;for(let i=0;i<4;i++){p.beginPath();p.moveTo(X,Y+100);p.quadraticCurveTo(X+rr(-60,60),Y,X+rr(-90,90),Y+rr(-90,20));p.stroke()}
    for(let i=0;i<46;i++){const a=R()*TAU,r=100*Math.sqrt(R()),x=X+r*cos(a),y=Y+r*sin(a),z=rr(11,19),t=R()*TAU,w=rr(.35,1),c=choose1(['#f6c9d6','#fbe1e8','#f2b4c8','#fdf0f3','#eea3bb'])
     p.save();p.translate(x,y);p.rotate(t);p.scale(1,w);for(let k=0;k<5;k++){p.rotate(TAU/5);p.fillStyle=c;p.beginPath();p.moveTo(0,0);p.bezierCurveTo(-z*.7,-z*.5,-z*.45,-z*1.15,0,-z*.95);p.bezierCurveTo(z*.45,-z*1.15,z*.7,-z*.5,0,0);p.fill();p.strokeStyle='#d9859f66';p.lineWidth=.8;p.stroke()}p.fillStyle='#b5405f';p.beginPath();p.arc(0,0,z*.2,0,TAU);p.fill();p.fillStyle='#f0d27a';for(let k=0;k<5;k++)p.fillRect(z*.32*cos(k*1.26),z*.32*sin(k*1.26),1.7,1.7);p.restore()}
   }else if(kind==='pine'){
    for(let i=0;i<9;i++){const x=X+rr(-66,66),y=Y+rr(-56,66);for(let k=0;k<74;k++){const a=-PI*rr(.02,.98),l=rr(28,54);p.strokeStyle=choose1(['#2f4a2a','#3f5f33','#577a3e','#22361f']);p.lineWidth=rr(1.1,2.1);p.beginPath();p.moveTo(x,y);p.lineTo(x+l*cos(a),y+l*sin(a));p.stroke()}}
   }else for(let i=0;i<30;i++){const a=R()*TAU,r=96*Math.sqrt(R()),z=rr(14,24);p.save();p.translate(X+r*cos(a),Y+r*sin(a));p.rotate(R()*TAU);p.scale(1,rr(.5,1));p.fillStyle=choose1(['#a8281c','#c4441f','#d8702a','#8c1f1c']);for(let k=-3;k<=3;k++){p.save();p.rotate(k*.62);p.beginPath();p.moveTo(-z*.13,0);p.quadraticCurveTo(-z*.2,-z*.6,0,-z*(1.15-.11*abs(k)));p.quadraticCurveTo(z*.2,-z*.6,z*.13,0);p.fill();p.restore()}p.restore()}
   p.restore()}})}
 function carp(c1,c2){return canvasTex(512,160,(p,W,H)=>{
  p.fillStyle=c1;p.fillRect(0,0,W,H);p.fillStyle='#f4efe2';p.fillRect(0,0,70,H)
  for(const y of [40,120]){p.fillStyle='#f4efe2';p.beginPath();p.arc(52,y,23,0,TAU);p.fill();p.fillStyle='#14100e';p.beginPath();p.arc(52,y,13,0,TAU);p.fill()}
  for(let i=0;i<9;i++)for(let j=0;j<6;j++){p.strokeStyle=c2;p.lineWidth=4;p.beginPath();p.arc(98+i*36+(j%2)*18,j*32,16,-PI/2,PI/2);p.stroke()}
  p.fillStyle=c2;for(let i=0;i<8;i++)p.fillRect(430,i*20,82,8)})}
 return {print,spot,lanterns,tiles,tatami,paper,thatch,straw,sprays,carp,relief,wrap,vertical,crest,KAI,R,rr}
})()
