// Japanese buildings and street furniture for the two villages. It works in the
// same frames as townKit.js (front towards +z, metres) and merges the same way.
// Footprints, doorways and walls to walk into match the town plan.
const Nihon=(()=>{
 const A=NihonArt,Q=TownKit.kit,{sub,solid,box,rod,drum,blob,slab,world}=Q
 let M=null
 const glowing={},moving=[],petals=[]
 function materials(){
  if(M)return M
  const scan=(name,o)=>Real.pack?Real.skin(std(0xffffff,{side:T.DoubleSide}),name,o):std(o.tint??0xffffff,{side:T.DoubleSide,roughness:.9})
  const [km,kn]=A.tiles(),[tm,tn]=A.tatami(),reed=A.thatch(),straw=A.straw(),washi=A.paper(),lan=A.lanterns(),sheet=A.print();sheet.anisotropy=8
  // Plaster by hand: soft trowel sweeps, rain streaks and, for earth walls, straw.
  const lime=(c,low,earth=0)=>{const draw=bump=>canvasTex(1024,1024,(p,W,H)=>{
    const R=A.R;p.fillStyle=bump?'#808080':'#ffffff';p.fillRect(0,0,W,H)
    for(let i=0;i<420;i++){const x=R()*W,y=R()*H,q=30+R()*130;for(const dx of [-W,0,W])for(const dy of [-H,0,H]){if(x+dx<-q||x+dx>W+q||y+dy<-q||y+dy>H+q)continue;const g=p.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,q);g.addColorStop(0,i%2?(bump?'#6a6a6a22':low+'1c'):'#ffffff1e');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x+dx-q,y+dy-q,2*q,2*q)}}
    for(let i=0;i<900;i++){const x=R()*W,y=R()*H,a=R()*TAU,l=20+R()*60;p.strokeStyle=R()<.5?'#00000009':'#ffffff10';p.lineWidth=1+R()*5;p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+l*cos(a),y+l*sin(a),x+l*1.7*cos(a+.5),y+l*1.7*sin(a+.5));p.stroke()}
    for(let i=0;i<14000;i++){p.fillStyle=R()<.5?'#00000014':'#ffffff18';p.fillRect(R()*W,R()*H,1+R()*2,1+R()*2)}
    if(earth)for(let i=0;i<2600;i++){const x=R()*W,y=R()*H,a=R()*TAU,l=5+R()*16;p.strokeStyle=R()<.6?'#f3dca455':'#4c341a44';p.lineWidth=1+R();p.beginPath();p.moveTo(x,y);p.lineTo(x+l*cos(a),y+l*sin(a));p.stroke()}
    for(let i=0;i<11;i++){let x=R()*W,y=R()*H;p.strokeStyle=bump?'#30303066':'#4d402c30';p.lineWidth=1.2;p.beginPath();p.moveTo(x,y);for(let k=0;k<9;k++){x+=(R()-.5)*34;y+=8+R()*22;p.lineTo(x,y)}p.stroke()}})
   const map=A.wrap(draw(0)),b=A.wrap(draw(1));b.colorSpace=T.NoColorSpace;return std(c,{map,bumpMap:b,bumpScale:earth?1.4:.7,roughness:.95,side:T.DoubleSide})}
  const spray=k=>{const t=A.sprays(k);return std(0xffffff,{map:t,alphaTest:.42,side:T.DoubleSide,roughness:.85})}
  M={
   sugi:scan('weathered_brown_planks',{tint:0xa08470,scale:.8,kind:'real_wood',grain:1}),yakisugi:scan('weathered_brown_planks',{tint:0x4a423d,scale:.8,kind:'real_wood',grain:1}),
   beam:scan('weathered_brown_planks',{tint:0x5d463a,scale:.62,kind:'real_wood',grain:1}),hinoki:scan('weathered_brown_planks',{tint:0xe2bd92,scale:.7,kind:'real_wood',grain:1}),
   shikkui:lime(0xefe9db,'#d9d0bd'),tsuchi:lime(0xb98f5e,'#8d6a3f',1),
   ishi:scan('old_stone_wall',{tint:0xc4c2ba,scale:.7,kind:'real_stone'}),nagaishi:scan('monastery_stone_floor',{tint:0xb9b6ac,kind:'real_stone'}),koke:scan('mossy_stone_wall',{tint:0xb4bcae,scale:.6,kind:'real_stone'}),
   kawara:std(0xe4e8ee,{map:km,normalMap:kn,roughness:.5,metalness:.18,side:T.DoubleSide}),oni:std(0x565b61,{roughness:.52,metalness:.18,side:T.DoubleSide}),
   kaya:std(0xd8cfbd,{map:reed,bumpMap:reed,bumpScale:2.2,roughness:1,side:T.DoubleSide}),komo:std(0xffffff,{map:straw,bumpMap:straw,bumpScale:1.2,roughness:1,side:T.DoubleSide}),
   tatami:std(0xffffff,{map:tm,normalMap:tn,roughness:.86}),heri:std(0x1f2b26,{roughness:.9,map:fabric}),
   shoji:std(0xfff8e8,{map:washi,emissiveMap:washi,emissive:0xffc27a,emissiveIntensity:0,roughness:.92,side:T.DoubleSide}),
   chochin:std(0xffffff,{map:lan,emissiveMap:lan,emissive:0xffb070,emissiveIntensity:0,roughness:.8,side:T.DoubleSide}),
   print:std(0xffffff,{map:sheet,roughness:.86,side:T.DoubleSide}),
   shu:std(0xb5311c,{roughness:.5,map:fabric,side:T.DoubleSide}),kuro:std(0x14110f,{roughness:.34}),kin:std(0xd6a640,{roughness:.32,metalness:.75}),felt:std(0xb01f22,{roughness:.98,map:fabric,side:T.DoubleSide}),
   take:std(0x8da05a,{roughness:.5}),takeold:std(0xb99d62,{roughness:.6}),nawa:std(0xc9ad6b,{map:straw,roughness:1}),shide:std(0xf6f3ea,{roughness:.95,side:T.DoubleSide}),
   daikon:std(0xf1eee0,{roughness:.6}),kaki:std(0xd4641c,{roughness:.55}),fish:std(0x8f9aa0,{roughness:.34,metalness:.35}),onigiri:std(0xf7f5ee,{roughness:.85}),nori:std(0x14201a,{roughness:.6}),
   mochi:std(0xf3ece4,{roughness:.6}),yomogi:std(0x7d9a5c,{roughness:.65}),pink:std(0xe8a9b4,{roughness:.6}),anko:std(0x4a231f,{roughness:.55}),
   paddy:std(0x3a4a3e,{roughness:.07,metalness:.12}),ine:std(0x7fa03e,{roughness:.85,side:T.DoubleSide}),ho:std(0xc7a54a,{roughness:.9,side:T.DoubleSide}),
   ai:std(0x24396b,{roughness:.95,side:T.DoubleSide,map:fabric}),blue:std(0x2f5c9c,{roughness:.2}),porcelain:std(0xf2f2ee,{roughness:.18}),teabowl:std(0x3b332c,{roughness:.32}),ware:std(0x7d5233,{roughness:.6}),cream:std(0xcdb893,{roughness:.6}),kon:std(0x4b5f78,{roughness:.95,side:T.DoubleSide,map:fabric}),hai:std(0x7d7a70,{roughness:.95,side:T.DoubleSide,map:fabric}),aji:std(0x7488b4,{roughness:.8}),aji2:std(0x9a83b0,{roughness:.8}),bib:std(0x8f1f1a,{roughness:.95,side:T.DoubleSide}),
   sakura:spray('sakura'),matsu:spray('pine'),momiji:spray('momiji'),barkj:surface('weathered_planks',0x584539),post:std(0xb62a1c,{roughness:.38}),white:std(0xf3efe4,{roughness:.9})}
  nameSkins(M,[['wood',/^(sugi|yakisugi|beam|hinoki|print|take|takeold|barkj|komo|kaya|tatami|shu)$/],['tile',/^(kawara|oni|porcelain|teabowl|blue)$/],['plaster',/^(shikkui|tsuchi)$/],['metal',/^(kin|post)$/],['cloth',/^(felt|heri|ai|bib|chochin|shoji|shide)$/]])
  return M
 }
 const m=k=>materials()[k]||TownKit.mat(k)

 // ---------- small tools
 // A printed picture as cloth, paper or wood, cut from the sheet of signs.
 function print(f,key,x,y,z,w,h=null,a=0,o={}){
  const [u0,v0,u1,v1,r]=A.spot(key),H=h??w/r,n=o.n||1,g=new T.PlaneGeometry(w,H,n,o.k||1),p=g.attributes.position,uv=g.attributes.uv,lo=o.from??0,hi=o.to??1
  for(let i=0;i<uv.count;i++){uv.setXY(i,mix(mix(u0,u1,lo),mix(u0,u1,hi),uv.getX(i)),mix(v0,v1,uv.getY(i)));if(o.wave){const d=.5-p.getY(i)/H;p.setZ(i,o.wave*sin(p.getX(i)*17+(o.seed||0)+lo*31)*d+.03*d*sin((o.seed||0)*3+lo*9))}}
  if(o.wave)g.computeVertexNormals()
  const q=mesh(f.g,g,m('print'),x,y,z);q.rotation.y=a;return q
 }
 const boardAt=(f,key,x,y,z,w,a=0)=>{const h=w*150/560,q=sub(f,x,y,z,a);box(q,m('beam'),0,0,-.035,w+.05,h+.05,.06);print(q,'k_'+key,0,0,.002,w,h);return q}
 const signpost=(f,key,x,y,z,w=.34)=>{const h=w*300/96,q=sub(f,x,y,z,PI/2);box(q,m('beam'),0,0,0,w+.03,h+.03,.05);print(q,'v_'+key,0,0,.028,w,h);print(q,'v_'+key,0,0,-.028,w,h,PI);rod(f,'iron',[x,y+h/2+.1,z-w/2-.1],[x,y+h/2+.1,z+w/2+.05],.016,5);for(const k of [-.1,.1])rod(f,'iron',[x,y+h/2,z+k],[x,y+h/2+.1,z+k],.006,4)}
 // Shop curtain: strips of one picture, split so people can walk through it.
 function noren(f,key,x,y,z,w,h=.72,n=4){
  rod(f,'bamboo',[x-w/2-.1,y,z],[x+w/2+.1,y,z],.018,6)
  const k=max(1,Math.round(w/h/A.spot('n_'+key)[4]/1.12));n=Math.ceil(n/k)*k
  for(let i=0;i<n;i++){const u=i*k/n%1;print(f,'n_'+key,x-w/2+(i+.5)*w/n,y-h/2-.015,z+.004*(i%2),w/n-.018,h,0,{from:u+.004,to:u+k/n-.004,n:5,k:4,wave:.035,seed:x*7+i})}
 }
 function banner(f,key,x,z,h=3.3,a=0){const q=sub(f,x,0,z,a);rod(q,'bamboo',[0,0,0],[0,h,0],.024,7);rod(q,'bamboo',[-.02,h-.12,0],[.62,h-.12,0],.012,5);print(q,'b_'+key,.32,h-.2-1.2,0,.56,2.4,0,{n:4,k:10,wave:.07,seed:x+z});drum(q,m('koke'),0,0,0,.14,.12,8);solid(q,0,1,0,.12,2,.12)}
 // Paper lantern. kind 0 red festival, 1 cream votive, 2 red sake, 3 cream tea.
 function chochin(f,x,y,z,kind=0,s=1){
  const long=kind===1,H=(long?.62:.4)*s,r=(long?.17:.2)*s,line=[]
  for(let i=0;i<=8;i++){const t=i/8;line.push(new T.Vector2(r*(.5+.5*Math.pow(sin(PI*clamp(.09+.82*t)),.55)),(t-.5)*H))}
  const g=new T.LatheGeometry(line,16),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,(kind+.002+.996*uv.getX(i))/4)
  mesh(f.g,g,m('chochin'),x,y,z);for(const k of [-1,1])drum(f,m('kuro'),x,y+k*H*.5-.012*s,z,r*.52,.028*s,10);rod(f,'iron',[x,y+H/2,z],[x,y+H/2+.14*s,z],.005,4)
  glowing.spots??=[];glowing.spots.push(world(f,x,y,z))
 }
 // A string of them between two points.
 function garland(f,a,b,n,kind,sag=.5){let l=null;for(let i=0;i<=n;i++){const t=i/n,p=[mix(a[0],b[0],t),mix(a[1],b[1],t)-sag*4*t*(1-t),mix(a[2],b[2],t)];if(l)rod(f,m('kuro'),l,p,.007,4);l=p;if(i&&i<n)chochin(f,p[0],p[1]-.33,p[2],kind??(i%2?0:1),.8)}}
 // Standing paper lamp for floors and counters.
 function andon(f,x,y,z,s=.8){const w=.2*s,h=.42*s;box(f,m('shoji'),x,y+h/2+.03,z,w-.02,h-.04,w-.02);for(const a of [-1,1])for(const b of [-1,1])box(f,m('beam'),x+a*w/2,y+h/2+.02,z+b*w/2,.018,h+.05,.018);for(const k of [.03,h+.02]){box(f,m('beam'),x,y+k,z,w+.03,.02,w+.03)}glowing.spots??=[];glowing.spots.push(world(f,x,y+h/2,z))}
 // Stone lantern.
 function toro(f,x,z,s=1,a=0){
  const q=sub(f,x,0,z,a),k='koke',oct=(y,r,h,t=r)=>{const o=drum(q,m(k),0,y*s,0,r*s,h*s,6,t*s);return o}
  oct(0,.36,.14);oct(.14,.27,.1,.2);oct(.24,.12,.72,.105);oct(.94,.15,.06,.26);oct(1,.27,.1)
  for(let i=0;i<6;i++){const t=i*TAU/6;box(q,m(k),.19*s*cos(t),1.24*s,.19*s*sin(t),.06*s,.3*s,.06*s,false,-t)}
  drum(q,m('shoji'),0,1.11*s,0,.14*s,.26*s,6);oct(1.38,.42,.05,.4);oct(1.43,.4,.17,.1);blob(q,m(k),0,1.67*s,0,.085*s,.12*s,.085*s)
  solid(q,0,.8*s,0,.5*s,1.6*s,.5*s,0,'stone');glowing.spots??=[];glowing.spots.push(world(q,0,1.24*s,0))
 }
 // Sliding screens and lattices that townKit's openings ask for by name.
 function grid(w,c,W,s,h,z,nx,ny,t=.018){for(let i=1;i<nx;i++)box(w,m('beam'),c-W/2+i*W/nx,(s+h)/2,z,t,h-s,t);for(let j=1;j<ny;j++)box(w,m('beam'),c,s+j*(h-s)/ny,z,W,t,t)}
 const open={
  shoji(w,c,W,s,h){
   const H=h-s,n=max(2,Math.round(W/.85)),d=W/n
   for(let i=0;i<n;i++){const X=c-W/2+(i+.5)*d,z=i%2?.02:-.03
    Smash.soft('pane',()=>{box(w,m('shoji'),X,(s+h)/2,z,d,H,.012);solid(w,X,(s+h)/2,z,d,H,.08)},'glass')
    for(const k of [-1,1])box(w,m('beam'),X+k*(d/2-.02),(s+h)/2,z,.045,H,.036);for(const y of [s+.03,h-.03])box(w,m('beam'),X,y,z,d,.06,.036)
    if(H>1.4)box(w,m('sugi'),X,s+.2,z+.004,d-.06,.36,.026)
    grid(w,X,d-.06,H>1.4?s+.38:s+.05,h-.05,z+.014,3,H>1.4?6:4)}
  },
  // Vertical wooden lattice in front of paper: the face of a town house.
  koshi(w,c,W,s,h){
   const H=h-s,y=(s+h)/2
   Smash.soft('pane',()=>{box(w,m('shoji'),c,y,-.03,W,H,.012);solid(w,c,y,0,W,H,.1)},'glass')
   for(let x=-W/2+.05;x<W/2;x+=.088)box(w,m('beam'),c+x,y,.09,.034,H,.04)
   for(const k of [s+.05,y,h-.05])box(w,m('beam'),c,k,.062,W,.05,.03);for(const k of [s-.03,h+.03])box(w,m('beam'),c,k,.08,W+.16,.08,.16)
  },
  hiki(w,c,W,s,h){ // sliding front door, lattice above boards
   const H=h-s,y=(s+h)/2;box(w,m('beam'),c,y,0,W,H,.05,true)
   for(const k of [-1,1]){box(w,m('shoji'),c+k*W/4,s+H*.64,.03,W/2-.1,H*.62,.012);for(let i=0;i<5;i++)box(w,m('beam'),c+k*W/4-W/4+.09+i*(W/2-.18)/4,s+H*.64,.045,.024,H*.62,.026);box(w,m('sugi'),c+k*W/4,s+H*.17,.034,W/2-.09,H*.28,.02);drum(w,m('kin'),c+k*.09,s+H*.42,.055,.026,.012,10).rotation.x=PI/2}
   box(w,m('nagaishi'),c,s-.04,.5,W+.5,.14,.62)
  },
  gap(){}
 }
 // Post-and-plaster wall: earth or white plaster above, cedar boards below,
 // and dark posts at even bays. Holes read [centre, width, sill, head, kind].
 function wall(f,x,z,a,L,y0,y1,holes=[],o={}){
  const up=o.up||'shikkui',low=o.low===undefined?'sugi':o.low,top=min(y1-.3,o.dado||1.02)+y0*.9,w=Q.wall(f,m(up),x,z,a,L,y0,y1,holes.map(h=>[h[0],h[1],h[2],h[3],h[4]||'gap']),m('beam'),.14)
  const clear=(c,r,s,h)=>!holes.some(q=>abs(q[0]-c)<q[1]/2+r&&q[2]<h&&q[3]>s)
  if(low){
   let at=-L/2;const cut=holes.filter(h=>h[2]<top).sort((p,q)=>p[0]-q[0]),add=(l,r,s,t)=>{if(r-l<.04||t-s<.05)return;box(w,m(low),(l+r)/2,(s+t)/2,.085,r-l,t-s,.03);for(let b=l+.03;b<r;b+=.33)box(w,m('beam'),b,(s+t)/2,.112,.034,t-s,.026)}
   for(const h of cut){add(at,h[0]-h[1]/2-.03,y0,top);add(h[0]-h[1]/2,h[0]+h[1]/2,y0,h[2]-.07);at=h[0]+h[1]/2+.03}
   add(at,L/2,y0,top);box(w,m('beam'),0,y0+.05,.1,L,.1,.08)
   at=-L/2;for(const h of [...cut,[L/2,0]]){const r=h[0]-(h[1]||0)/2;if(r-at>.05)box(w,m('beam'),(at+r)/2,top+.025,.115,r-at,.05,.085);at=h[0]+(h[1]||0)/2}
  }
  const n=max(1,Math.round(L/1.75));for(let i=0;i<=n;i++){const c=-L/2+i*L/n;if(clear(c,.07,y0,y1))box(w,m('beam'),c,(y0+y1)/2,.05,.13,y1-y0,.13)}
  box(w,m('beam'),0,y1-.09,.07,L+.1,.17,.13);if(y1-y0>2.4&&o.rail!==0)box(w,m('beam'),0,o.rail||2.3+y0*.9,.06,L,.09,.1)
  return w
 }
 const posts=(f,w,d,y,h,s=.18)=>{for(const a of [-1,1])for(const b of [-1,1])box(f,m('beam'),a*w/2,y+h/2,b*d/2,s,h,s)}

 // ---------- roofs
 // One slope. Straight tile courses run from the eave to the ridge and are cut
 // off at a hip. left(s) and right(s) bound the slope; s runs 0 at the eave to 1.
 function slope(f,k,o,ends,left,right,pt,L){
  const wave=k==='kawara',w=right(0)-left(0),cols=wave?max(4,Math.round(w/.28))*5:max(4,Math.round(w/.5)),rows=o.sag?9:wave?4:5,pos=[],uv=[],idx=[],over=wave?.045:0
  for(let j=0;j<=rows;j++){const s=j/rows
   for(let i=0;i<=cols;i++){
    let x=mix(left(0),right(0),i/cols);const q=clamp(x,left(s),right(s)),p=pt(q,s),t=(i%5)/5
    const lump=wave?over*(t<.4?sin(PI*t/.4):-.36*sin(PI*(t-.4)/.6)):.035*sin(q*3.1+s*7)*sin(s*9+q)
    pos.push(p[0]+lump*p[3],p[1]+lump*p[4],p[2]+lump*p[5]);uv.push((q-left(0))/1.68,s*L/1.5)}}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;ends?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  mesh(f.g,g,m(k))
 }
 // form: 'side' ridge along the front, 'front' gable to the street, 'hip', and
 // 'iri' (hip below, gable above) for temples and thatched farmhouses.
 function roof(f,k,form,x0,x1,z0,z1,y,rise,o={}){
  if(form==='front'){const q=sub(f,(x0+x1)/2,0,(z0+z1)/2,PI/2),w=(z1-z0)/2,d=(x1-x0)/2;return roof(q,k,'side',-w,w,-d,d,y,rise,o)}
  const cx=(x0+x1)/2,cz=(z0+z1)/2,D=(z1-z0)/2,W=(x1-x0)/2,cut=form==='hip'?1:form==='iri'?(o.cut||.5):0,run=form==='hip'?min(D,W-.25):D*cut*(o.pull||.92),sag=o.sag||0,lift=o.lift||0,t=k==='kaya'?.52:.1
  if(k==='kaya'){ // a thick reed body, so the eave shows its cut end
   y-=.06}
  const high=(s,e)=>y+rise*s-sag*4*s*(1-s)+lift*Math.pow(abs(e),3.2)*(1-s)*(1-s)
  const len=hypot(D,rise),ny=D/len,nz=rise/len
  const edge=s=>W-(cut?run*min(1,s/cut):0)
  for(const k2 of [-1,1])for(const low of k==='kaya'?[0,1]:[0]){const drop=low?t:0
   slope(f,k,o,k2<0,s=>cx-edge(s),s=>cx+edge(s),(x,s)=>[x,high(s,(x-cx)/W)-drop,cz+k2*D*(1-s)*(low?.965:1),0,ny,k2*nz],len)}
  if(cut){const L=hypot(run,rise*cut),nx=rise*cut/L,n2=run/L
   for(const k2 of [-1,1])for(const low of k==='kaya'?[0,1]:[0]){const drop=low?t:0
    slope(f,k,{...o,sag:o.sag},k2>0,s=>cz-D*(1-s*cut),s=>cz+D*(1-s*cut),(z,s)=>[cx+k2*(W-run*s)*(low?.985:1),high(s*cut,(z-cz)/D)-drop,z,k2*nx,n2,0],L)}
   // hip ridges
   for(const a of [-1,1])for(const b of [-1,1]){let l=null;for(let i=0;i<=6;i++){const s=i/6,p=[cx+a*(W-run*s),high(s*cut,1)+(k==='kaya'?.05:.07),cz+b*D*(1-s*cut)];if(l)rod(f,k==='kaya'?m('kaya'):m('oni'),l,p,k==='kaya'?.16:.085,7);l=p}
    if(k==='kawara'){const p=[cx+a*(W-.05),high(0,1)+.13,cz+b*(D-.05)];blob(f,m('oni'),p[0],p[1],p[2],.13,.17,.13)}}
  }
  // eave: board, round tile ends and rafters
  const run2=(ax,X,Z,len2,along)=>{
   const n=Math.round(len2/.28)
   if(k==='kawara'){for(let i=0;i<n;i++){const q=-len2/2+(i+.2)*len2/n,e=q/(len2/2),yy=high(0,e)+.01,o2=drum(f,m('oni'),along?X+q:X,yy-.03,along?Z:Z+q,.062,.07,8);o2.rotation.set(along?PI/2:0,0,along?0:PI/2)}}
   const r=Math.round(len2/(k==='kaya'?.6:.42));for(let i=0;i<=r;i++){const q=-len2/2+.06+i*(len2-.12)/r,e=q/(len2/2),yy=high(0,e)-(k==='kaya'?t+.03:.12),inn=.75
    if(along)rod(f,k==='kaya'?'bamboo':m('beam'),[X+q,yy,Z-ax*.04],[X+q,yy+inn*rise/D*.92,Z-ax*inn],k==='kaya'?.03:.034,4);else rod(f,k==='kaya'?'bamboo':m('beam'),[X-ax*.04,yy,Z+q],[X-ax*inn,yy+inn*rise*cut/(run||1)*.92,Z+q],k==='kaya'?.03:.034,4)}
   if(k==='kaya'){const g=[];let l=null;for(let i=0;i<=8;i++){const q=(i/8-.5)*len2*.99,e=q/(len2/2),a=along?[X+q,high(0,e)+.0,Z]:[X,high(0,e),Z+q],b=along?[X+q,high(0,e)-t,Z-ax*D*.035]:[X-ax*W*.015,high(0,e)-t,Z+q];if(l)slab(f,m('kaya'),l[0],a,b,l[1],.03,1);l=[a,b]}}
   else{let l=null;for(let i=0;i<=8;i++){const q=(i/8-.5)*len2,e=q/(len2/2),p=along?[X+q,high(0,e)-.075,Z-ax*.03]:[X-ax*.03,high(0,e)-.075,Z+q];if(l)rod(f,m('beam'),l,p,.042,4);l=p}}
  }
  run2(1,cx,z1,W*2,true);run2(-1,cx,z0,W*2,true);if(cut){run2(1,x1,cz,D*2,false);run2(-1,x0,cz,D*2,false)}
  // boards under the eave so the sky never shows through
  if(k==='kawara')for(const b of [-1,1])slab(f,m('beam'),[cx-edge(1)+.02,y+rise-.13,cz],[cx+edge(1)-.02,y+rise-.13,cz],[cx+W-(cut?.2:.02),y-.1,cz+b*(D-.03)],[cx-W+(cut?.2:.02),y-.1,cz+b*(D-.03)],.02)
  if(k==='kawara'&&cut)for(const b of [-1,1])slab(f,m('beam'),[cx+b*(W-run),y+rise*cut-.13,cz-D*(1-cut)],[cx+b*(W-run),y+rise*cut-.13,cz+D*(1-cut)],[cx+b*(W-.03),y-.1,cz+D-.03],[cx+b*(W-.03),y-.1,cz-D+.03],.02)
  // gable ends
  if(cut<1)for(const b of [-1,1]){
   const X=cx+b*(edge(1)-(cut?.14:o.inset??.5)),s0=cut,Y0=y+rise*s0-sag*4*s0*(1-s0)-(cut?.05:.12),z=D*(1-s0)-(cut?.1:.45);if(o.gable!==0)slab(f,m(o.gable||'shikkui'),[X,y+rise-.16,cz],[X,y+rise-.16,cz],[X,Y0,cz+z],[X,Y0,cz-z],.08)
   if(o.gable!==0){box(f,m('beam'),X+b*.06,(Y0+y+rise)/2-.1,cz,.07,(y+rise-Y0)*.95,.13);box(f,m('beam'),X+b*.06,mix(Y0,y+rise,.4),cz,.07,.12,z*1.15)}
   const E=cx+b*(edge(1)-.02);for(const q of [-1,1]){let l=null;for(let i=0;i<=5;i++){const s=mix(cut,1,i/5),p=[E,high(s,cut?0:1)-(k==='kaya'?.3:.1),cz+q*D*(1-s)];if(l){rod(f,m('beam'),l,p,k==='kaya'?.09:.065,4);if(k==='kawara')rod(f,m('oni'),[l[0],l[1]+.13,l[2]],[p[0],p[1]+.13,p[2]],.055,6)}l=p}}
   box(f,m('beam'),E+b*.03,y+rise-.34,cz,.05,.42,.2)
  }
  // ridge
  const r=edge(1)+(k==='kaya'?-.1:.04),Y=y+rise
  if(k==='kawara'){for(const [h,w] of [[.03,.36],[.1,.3],[.17,.25]])box(f,m('oni'),cx,Y+h,cz,r*2,.06,w);rod(f,m('oni'),[cx-r,Y+.23,cz],[cx+r,Y+.23,cz],.085,9)
   for(const b of [-1,1]){const q=sub(f,cx+b*(r+.04),Y+.14,cz,b*PI/2);box(q,m('oni'),0,.06,0,.42,.42,.1);blob(q,m('oni'),0,.1,.05,.13,.14,.07);for(const e of [-1,1]){blob(q,m('oni'),e*.2,-.08,.03,.12,.09,.06);rod(q,m('oni'),[e*.1,.24,0],[e*.17,.44,.02],.03,5)}}
  }else{rod(f,m('kaya'),[cx-r,Y+.02,cz],[cx+r,Y+.02,cz],.27,9);for(const z of [-.27,.27])rod(f,'bamboo',[cx-r-.1,Y+.08,cz+z],[cx+r+.1,Y+.08,cz+z],.04,6)
   for(let x=-r+.3;x<=r-.25;x+=max(.7,(r*2-.6)/5))for(const e of [-1,1])rod(f,m('beam'),[cx+x,Y-.32,cz+e*.62],[cx+x,Y+.5,cz-e*.2],.05,5)}
  return high
 }
 // A strip of tiled roof over a shopfront or porch, leaning on the wall.
 function hisashi(f,x0,x1,z,y,depth=.95,drop=.36,brace=true){
  const len=hypot(depth,drop);slope(f,'kawara',{},false,()=>x0,()=>x1,(x,s)=>[x,y-drop*(1-s),z+depth*(1-s),0,depth/len,drop/len],len)
  slab(f,m('beam'),[x0,y-.06,z],[x1,y-.06,z],[x1,y-drop-.06,z+depth],[x0,y-drop-.06,z+depth],.025)
  const n=Math.round((x1-x0)/.28);for(let i=0;i<n;i++)drum(f,m('oni'),x0+(i+.2)*(x1-x0)/n,y-drop-.02,z+depth,.055,.06,8).rotation.x=PI/2
  for(let x=x0+.08;x<x1;x+=.45)rod(f,m('beam'),[x,y-drop-.09,z+depth-.05],[x,y-.09,z],.028,4)
  rod(f,m('oni'),[x0,y+.05,z+.05],[x1,y+.05,z+.05],.06,6);box(f,m('beam'),(x0+x1)/2,y-drop-.08,z+depth-.02,x1-x0,.06,.05)
  if(brace)for(const x of [x0+.12,x1-.12])rod(f,m('beam'),[x,y-.75,z+.05],[x,y-drop-.08,z+depth-.12],.04,5)
 }
 const base=(f,w,d,z=0,h=.12)=>{box(f,m('nagaishi'),0,-.03,z,w,h,d)}
 function mats(f,x,z,w,d,y){const n=max(1,Math.round(w/.95));for(let i=0;i<n;i++){const X=x-w/2+(i+.5)*w/n;box(f,m('tatami'),X,y,z,w/n-.01,.05,d);for(const k of [-1,1])box(f,m('heri'),X+k*(w/n/2-.03),y+.003,z,.05,.05,d)}}
 const engawa=(f,x,z,w,d,y=.36)=>{for(let i=0,n=Math.round(d/.15);i<n;i++)box(f,m('hinoki'),x,y,z-d/2+(i+.5)*d/n,w,.045,d/n-.008);box(f,m('beam'),x,y-.08,z+d/2-.04,w,.12,.07);for(let q=-w/2+.1;q<=w/2;q+=max(.8,(w-.2)/3)){box(f,m('beam'),x+q,y/2-.05,z+d/2-.06,.1,y,.1);drum(f,m('ishi'),x+q,-.06,z+d/2-.06,.13,.12,7)}solid(f,x,y/2,z,w,y,d)}

 // ---------- what the shops sell
 const NIHON=['ai','crimson','jade','plum','mustard','linen']
 function goods(f,kind,x,y,z,w,k=0){
  const n=max(2,Math.floor(w/.36)),X=i=>x-w/2+(i+.5)*w/n
  for(let i=0;i<n;i++){const a=X(i),j=i+k
   if(kind==='bread'){ // rice cakes, dumplings on sticks and rice balls
    if(j%3===0){box(f,m('kuro'),a,y+.015,z,.28,.03,.22);for(let q=0;q<6;q++)blob(f,m(['mochi','yomogi','pink'][(j/3|0)%3]),a-.08+(q%3)*.08,y+.055,z+(q>2?.05:-.05),.038,.03,.038)}
    else if(j%3===1){box(f,m('hinoki'),a,y+.012,z,.3,.024,.24);for(let q=0;q<4;q++){const e=a-.1+q*.066;rod(f,'bamboo',[e,y+.05,z-.12],[e,y+.05,z+.13],.004,4);for(const [r,c] of [[-.07,'pink'],[-.015,'mochi'],[.04,'yomogi']])blob(f,m(c),e,y+.052,z+r,.028)}}
    else{box(f,'bamboo',a,y+.012,z,.3,.024,.22);for(let q=0;q<3;q++){const o=drum(f,m('onigiri'),a-.09+q*.09,y+.05,z,.055,.05,3);o.rotation.set(PI/2,PI,0);box(f,m('nori'),a-.09+q*.09,y+.035,z+.03,.035,.045,.012)}}
   }else if(kind==='medicine'){ // small labelled drawers' worth of jars and packets
    for(let q=0;q<3;q++){const h=.12+.05*((j+q)%3);drum(f,m(['porcelain','teabowl','blue'][(j+q)%3]),a+(q-1)*.1,y,z+(q%2)*.06,.044,h,10);drum(f,m('hinoki'),a+(q-1)*.1,y+h,z+(q%2)*.06,.036,.02,8)}
   }else if(kind==='noodles'||kind==='tea'){
    if(j%2)for(let q=0;q<4;q++)Q.pot(f,m(q%2?'blue':'porcelain'),a,y+q*.045,z,.5,2);else if(kind==='tea'){blob(f,m('teabowl'),a,y+.09,z,.1,.085,.1);rod(f,m('teabowl'),[a+.08,y+.09,z],[a+.17,y+.14,z],.014,5);const h=mesh(f.g,new T.TorusGeometry(.075,.007,5,12,PI),m('takeold'),a,y+.14,z);blob(f,m('teabowl'),a,y+.18,z,.022)}else{drum(f,m('kuro'),a,y,z,.12,.05,14);drum(f,m('shu'),a,y+.05,z,.12,.05,14)}
   }else if(kind==='tavern'){ // sake flasks and big bottles
    for(let q=0;q<2;q++){const e=a+(q-.5)*.14,b=(j+q)%3;if(b){Q.pot(f,m(b>1?'porcelain':'teabowl'),e,y,z,.42,1)}else{drum(f,'jade',e,y,z,.045,.2,9);drum(f,'jade',e,y+.2,z,.034,.07,9,.014);drum(f,m('shide'),e,y+.05,z,.0465,.1,9)}}
   }else if(j%5===0)for(let q=0;q<3;q++)drum(f,'iron',a+(q-1)*.09,y,z,.042,.12,9)
   else if(j%5===1){for(let q=0;q<3;q++)box(f,m(NIHON[(j+q)%6]),a,y+.035+q*.065,z,.27,.06,.2)}
   else if(j%5===2){drum(f,m('nawa'),a,y,z,.12,.1,14);drum(f,m('nawa'),a,y+.1,z,.1,.05,14)}
   else if(j%5===3){for(const e of [-.05,.05]){box(f,m('hinoki'),a+e,y+.035,z,.075,.02,.2);for(const r of [-.05,.05])box(f,m('hinoki'),a+e,y+.012,z+r,.07,.026,.02);rod(f,'crimson',[a+e,y+.05,z-.05],[a+e-.025,y+.05,z+.03],.006,4);rod(f,'crimson',[a+e,y+.05,z-.05],[a+e+.025,y+.05,z+.03],.006,4)}}
   else{drum(f,m('shoji'),a,y,z,.075,.2,10);drum(f,m('kuro'),a,y+.2,z,.05,.015,10)}
  }
 }
 function shelves(f,kind,x,z,a,w,rows=4){
  const q=sub(f,x,0,z,a);for(const s of [-1,1])box(q,m('beam'),s*w/2,1.05,0,.06,2.1,.36);box(q,m('sugi'),0,1.05,-.17,w,2.1,.02)
  for(let j=0;j<rows;j++){box(q,m('hinoki'),0,.35+j*.5,0,w,.035,.36);if(kind==='medicine'&&j<2){const n=Math.floor(w/.22);for(let i=0;i<n;i++)for(let e=0;e<2;e++){box(q,m('sugi'),-w/2+(i+.5)*w/n,.49+j*.5-.13+e*.21,.12,w/n-.02,.19,.12);drum(q,'iron',-w/2+(i+.5)*w/n,.48+j*.5-.13+e*.21,.185,.014,.012,7).rotation.x=PI/2}}else goods(q,kind,0,.37+j*.5,0,w-.15,j*2)}
  solid(q,0,1.05,0,w+.1,2.1,.4)
 }
 // Low table with cushions, and a street table with stools.
 function chabudai(f,x,z,y=0,a=0){const q=sub(f,x,y,z,a);drum(q,m('beam'),0,.3,0,.46,.045,18);for(let i=0;i<4;i++)box(q,m('beam'),.27*cos(i*PI/2+.78),.15,.27*sin(i*PI/2+.78),.06,.3,.06);for(let i=0;i<3;i++){const t=i*2.1+.4;box(q,m(NIHON[i*2%6]),.74*cos(t),.045,.74*sin(t),.5,.09,.5,false,-t)}Q.pot(q,m('teabowl'),.1,.345,.05,.36,2);Q.pot(q,m('teabowl'),-.18,.345,-.1,.24,2);blob(q,m('teabowl'),-.02,.42,-.2,.08,.07,.08);solid(q,0,.18,0,.6,.36,.6)}
 function shougi(f,x,z,a=0,L=1.7){ // red-felt bench outside a tea house
  const q=sub(f,x,0,z,a);box(q,m('beam'),0,.38,0,L,.06,.62);box(q,m('felt'),0,.416,0,L-.02,.014,.66);for(const k of [-1,1])slab(q,m('felt'),[-L/2+.01,.42,k*.33],[L/2-.01,.42,k*.33],[L/2-.01,.24,k*.34],[-L/2+.01,.24,k*.34],.008);for(const a2 of [-1,1])for(const b of [-1,1])box(q,m('beam'),a2*(L/2-.1),.18,b*.22,.07,.36,.07);box(q,m('kuro'),.3,.43,.02,.34,.016,.24);Q.pot(q,m('teabowl'),.22,.438,.02,.26,2);for(let i=0;i<3;i++)blob(q,m(['pink','mochi','yomogi'][i]),.36+i*.05,.46,.02,.024);solid(q,0,.25,0,L,.5,.62)
 }
 function parasol(f,x,z,r=1.35,h=2.35){const n=20;rod(f,m('beam'),[x,0,z],[x,h+.28,z],.032,7);drum(f,m('koke'),x,0,z,.24,.16,8);for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;slab(f,m(i%10<9?'felt':'shide'),[x,h+.2,z],[x,h+.2,z],[x+r*cos(b),h-.16,z+r*sin(b)],[x+r*cos(a),h-.16,z+r*sin(a)],.012);rod(f,'bamboo',[x,h+.06,z],[x+r*cos(a),h-.18,z+r*sin(a)],.008,3)}blob(f,m('kuro'),x,h+.25,z,.07,.08,.07);solid(f,x,1,z,.2,2,.2)}
 // Straw-wrapped sake barrels in a stack, as given to shrines.
 function komodaru(f,x,z,a=0,n=3,rows=2){const q=sub(f,x,0,z,a);for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const X=(i-(n-1)/2)*.6,Y=.06+j*.56;drum(q,m('komo'),X,Y,0,.265,.52,18,.28);const [u0,v0,u1,v1]=A.spot('sake'+(i+j)%3),g=new T.CylinderGeometry(.286,.274,.4,14,1,true,-1.05,2.1),uv=g.attributes.uv;for(let e=0;e<uv.count;e++)uv.setXY(e,mix(u0,u1,uv.getX(e)),mix(v0,v1,uv.getY(e)));mesh(q.g,g,m('print'),X,Y+.26,0);for(const y of [.05,.45])rod(q,m('nawa'),[X-.27,Y+y,.08],[X+.27,Y+y,.08],.014,4);for(const y of [.03,.49]){const o=mesh(q.g,new T.TorusGeometry(.278,.016,5,18),m('nawa'),X,Y+y,0);o.rotation.x=PI/2}}box(q,m('beam'),0,.03,0,n*.6+.1,.06,.56);solid(q,0,rows*.28+.05,0,n*.6,rows*.56+.1,.58)}
 function tawara(f,x,z,a=0,n=4){const q=sub(f,x,0,z,a);let k=0;for(let j=0;j<3;j++)for(let i=0;i<n-j;i++,k++){const X=(i-(n-j-1)/2)*.42,Y=.21+j*.36,o=mesh(q.g,new T.CylinderGeometry(.2,.2,.72,14),m('komo'),X,Y,0);o.rotation.x=PI/2;for(const e of [-.26,-.09,.09,.26])mesh(q.g,new T.TorusGeometry(.204,.013,4,14),m('nawa'),X,Y,e);print(q,'rice',X,Y,.363,.27,.27)}solid(q,0,.4,0,n*.42,.8,.75)}
 // Rain barrel under a pyramid of buckets, kept for fires.
 function tensui(f,x,z,a=0){const q=sub(f,x,0,z,a);drum(q,m('hinoki'),0,0,0,.36,.72,16,.4);for(const y of [.14,.56]){const o=mesh(q.g,new T.TorusGeometry(.385,.018,5,20),m('takeold'),0,y,0);o.rotation.x=PI/2}box(q,m('hinoki'),0,.74,0,.86,.04,.7);let r=[3,2,1],y=.76;for(const n of r){for(let i=0;i<n;i++){drum(q,m('hinoki'),(i-(n-1)/2)*.27,y,0,.1,.2,11,.125)}y+=.205}slab(q,m('beam'),[-.48,1.56,0],[.48,1.56,0],[.48,1.4,.32],[-.48,1.4,.32],.03);slab(q,m('beam'),[.48,1.56,0],[-.48,1.56,0],[-.48,1.4,-.32],[.48,1.4,-.32],.03);solid(q,0,.7,0,.8,1.4,.7)}
 function jizo(f,x,z,s=1,a=0){const q=sub(f,x,0,z,a),k=m('koke');drum(q,k,0,0,0,.2*s,.16*s,9);drum(q,k,0,.16*s,0,.15*s,.46*s,10,.1*s);blob(q,k,0,.76*s,0,.125*s,.145*s,.125*s);blob(q,k,0,.4*s,.1*s,.09*s,.06*s,.06*s);const b=mesh(q.g,new T.CylinderGeometry(.105*s,.2*s,.24*s,12,1,true,-1.3,2.6),m('bib'),0,.52*s,.02*s);const c=mesh(q.g,new T.SphereGeometry(.137*s,12,6,0,TAU,0,PI*.42),m('bib'),0,.775*s,0);solid(q,0,.45*s,0,.36*s,.9*s,.36*s,0,'stone')}
 function maneki(f,x,y,z,s=1){const q=sub(f,x,y,z),p=m('porcelain');blob(q,p,0,.13*s,0,.095*s,.13*s,.085*s);blob(q,p,0,.3*s,.01*s,.088*s,.08*s,.078*s);for(const k of [-1,1]){const e=drum(q,p,k*.05*s,.35*s,.01*s,.03*s,.055*s,4,.002);blob(q,m('kuro'),k*.032*s,.31*s,.08*s,.011*s,.014*s,.008*s)}rod(q,p,[.07*s,.18*s,.04*s],[.1*s,.38*s,.06*s],.025*s,7);blob(q,p,.1*s,.4*s,.06*s,.03*s);const o=mesh(q.g,new T.TorusGeometry(.066*s,.012*s,5,14),m('bib'),0,.235*s,.01*s);o.rotation.x=PI/2;drum(q,m('kin'),0,.12*s,.082*s,.032*s,.012*s,12).rotation.x=PI/2}
 function daruma(f,x,y,z,s=1){const q=sub(f,x,y,z);blob(q,m('shu'),0,.12*s,0,.12*s,.13*s,.115*s);blob(q,m('mochi'),0,.15*s,.052*s,.08*s,.062*s,.075*s);for(const k of [-1,1]){blob(q,m('kuro'),k*.034*s,.16*s,.118*s,.016*s,.016*s,.01*s);rod(q,m('kuro'),[k*.012*s,.19*s,.12*s],[k*.06*s,.2*s,.105*s],.007*s,4)}}
 function tanuki(f,x,z,s=1,a=0){const q=sub(f,x,0,z,a),b=m('ware');blob(q,b,0,.24*s,0,.19*s,.24*s,.17*s);blob(q,m('cream'),0,.23*s,.075*s,.14*s,.17*s,.12*s);blob(q,b,0,.56*s,.02*s,.13*s,.12*s,.12*s);blob(q,m('cream'),0,.53*s,.11*s,.05*s,.04*s,.06*s);blob(q,m('kuro'),0,.545*s,.165*s,.016*s);for(const k of [-1,1]){blob(q,b,k*.08*s,.66*s,0,.035*s,.045*s,.02*s);blob(q,m('kuro'),k*.05*s,.585*s,.115*s,.022*s,.026*s,.02*s);blob(q,b,k*.1*s,.05*s,.08*s,.07*s,.05*s,.1*s)}const h=mesh(q.g,new T.ConeGeometry(.22*s,.13*s,16),m('takeold'),0,.72*s,-.03*s);h.rotation.x=-.2;Q.pot(q,m('porcelain'),.2*s,.24*s,.08*s,.4*s,1);solid(q,0,.35*s,0,.4*s,.7*s,.4*s)}
 // Drying racks: persimmons, radishes, fish.
 function hang(f,kind,x0,x1,y,z,n=null){
  n??=Math.round((x1-x0)/.2);for(let i=0;i<n;i++){const x=x0+(i+.5)*(x1-x0)/n;if(kind==='kaki'){const L=.62+.08*sin(i*3);rod(f,m('nawa'),[x,y,z],[x,y-L,z],.005,3);for(let j=0;j<5;j++)blob(f,m('kaki'),x+.02*sin(i+j*2),y-.13-j*.12,z,.04,.038,.04)}
   else if(kind==='daikon'){rod(f,m('nawa'),[x,y,z],[x,y-.1,z],.006,3);const o=drum(f,m('daikon'),x,y-.55,z,.018,.44,8,.042);for(let j=0;j<3;j++)rod(f,'leaf',[x,y-.12,z],[x+.06*(j-1),y+.05,z+.04],.012,4)}
   else{blob(f,m('fish'),x,y-.17,z,.018,.12,.04);slab(f,m('fish'),[x,y-.28,z],[x,y-.28,z],[x,y-.36,z+.045],[x,y-.36,z-.045],.006);rod(f,m('nawa'),[x,y,z],[x,y-.06,z],.004,3)}}
 }
 // Bamboo fence, bound with dark cord, in a low lattice or a tall screen.
 function fence(f,l,tall=false){
  if(tall){for(let x=-l/2+.03;x<l/2;x+=.062)rod(f,'bamboo',[x,0,0],[x,1.62+.012*sin(x*41),0],.03,6);for(const y of [.35,.95,1.45])for(const z of [-.045,.045])rod(f,m('takeold'),[-l/2,y,z],[l/2,y,z],.02,5);for(let x=-l/2;x<=l/2+.01;x+=l/max(1,Math.round(l/1.8)))box(f,m('beam'),x,.85,-.06,.09,1.72,.09);solid(f,0,.85,0,l,1.7,.14);return}
  for(let x=-l/2;x<=l/2+.01;x+=l/max(1,Math.round(l/1.7)))rod(f,m('beam'),[x,0,0],[x,1.08,0],.05,7)
  for(const y of [.28,.6,.92])rod(f,m('takeold'),[-l/2,y,.045],[l/2,y,.045],.02,6)
  for(let x=-l/2+.2,i=0;x<l/2;x+=.29,i++){rod(f,m('take'),[x,0,i%2?.075:.015],[x,1.02+.03*sin(x*9),i%2?.075:.015],.018,6);for(const y of [.28,.6,.92])box(f,m('kuro'),x,y,.05,.035,.035,.06)}
  solid(f,0,.5,.03,l,1.02,.14)
 }
 // Trees made for the villages: cherry, pine and maple.
 function tree(f,kind,x,z,s=1,seed0=1){
  let k=seed0*7919+13;const R=()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296},q=sub(f,x,0,z,seed0*1.7),bark=m('barkj'),tips=[]
  const limb=(a,d,L,r,n)=>{const c=[...a];let v=[...d];for(let i=0;i<3;i++){const b=[c[0]+v[0]*L/3,c[1]+v[1]*L/3,c[2]+v[2]*L/3],r2=r*(1-.16);mesh(q.g,(()=>{const p=new V(...c),e=new V(...b),w=e.clone().sub(p),g=new T.CylinderGeometry(r2,r,w.length()*1.04,8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),w.normalize()));g.translate((c[0]+b[0])/2,(c[1]+b[1])/2,(c[2]+b[2])/2);return g})(),bark);r=r2;c[0]=b[0];c[1]=b[1];c[2]=b[2];v=[v[0]+(R()-.5)*.42,v[1]+(R()-.4)*.2,v[2]+(R()-.5)*.42];if(n<2)tips.push([...c])}
   if(n){const m2=n>2?4:3,o=R()*TAU;for(let i=0;i<m2;i++){const t=o+i*TAU/m2+(R()-.5)*.7,u=kind==='matsu'?.24:.62+R()*.3;limb(c,[cos(t)*.9,u,sin(t)*.9],L*(.62+R()*.18),r*.66,n-1)}}}
  limb([0,-.15,0],[kind==='matsu'?.28:.08,1,.06],(kind==='sakura'?2.15:kind==='matsu'?2.6:1.9)*s,(kind==='sakura'?.2:.15)*s,3)
  const pos=[],nor=[],uv=[],size=(kind==='matsu'?.62:.68)*Math.sqrt(s),top=new V(0,kind==='matsu'?2.4*s:2.2*s,0)
  for(const t of tips)for(let i=0;i<(kind==='sakura'?4:3);i++){const c=new V(t[0]+(R()-.5)*.8*s,t[1]+(R()-.35)*(kind==='matsu'?.2:.55)*s,t[2]+(R()-.5)*.8*s),n=c.clone().sub(top).normalize().add(new V(0,.4,0)).normalize(),e=new T.Euler(kind==='matsu'?-PI/2+(R()-.5)*1:(R()-.5)*2.4,R()*TAU,(R()-.5)*2),h=size*(.7+R()*.6),t0=Math.floor(R()*4),U=(t0%2)/2,W=(t0>>1)/2,P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new V(a*h/1.4,b*h/1.4,0).applyEuler(e).add(c));for(const j of [0,1,2,0,2,3]){const p=P[j];pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);uv.push(U+[.01,.49,.49,.01][j],W+[.01,.01,.49,.49][j])}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh(q.g,g,m(kind))
  solid(q,.1*s,1.2,0,.42*s,2.4,.42*s);if(kind!=='matsu')petals.push({p:world(q,0,3.1*s,0),r:2.3*s,kind})
 }
 function bonsai(f,x,y,z,s=1,i=0){const q=sub(f,x,y,z,i*1.3);box(q,m(i%2?'ware':'teabowl'),0,.05*s,0,.34*s,.1*s,.22*s);box(q,'soil',0,.1*s,0,.3*s,.02*s,.18*s);const p=[[0,.1,0],[.05,.2,.01],[-.03,.28,0],[.06,.38,.02]];for(let j=1;j<4;j++)rod(q,m('barkj'),p[j-1].map(v=>v*s),p[j].map(v=>v*s),(.026-.005*j)*s,6);
  const pos=[],nor=[],uv=[];let n=i*31+7;const R=()=>(n=(n*16807+11)%2147483647)/2147483647
  for(const [a,b,c,r] of [[.06,.42,.02,.13],[-.13,.31,.02,.1],[.16,.28,-.02,.095],[-.02,.36,-.08,.09]])for(let e=0;e<9;e++){const t=e*2.4,k=r*Math.sqrt(e/9),h=.075+.03*R(),o=new T.Euler(-PI/2+(R()-.5)*1.1,R()*TAU,(R()-.5)*.6),C=new V(a+k*cos(t),b+.03*R()-.25*k,c+k*sin(t)*.85),U=e%2/2,W=(e>>1)%2/2;for(const j of [0,1,2,0,2,3]){const v=new V([-h,h,h,-h][j],[-h,-h,h,h][j],0).applyEuler(o).add(C);pos.push(v.x*s,v.y*s,v.z*s);nor.push(0,1,0);uv.push(U+[.01,.49,.49,.01][j],W+[.01,.01,.49,.49][j])}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh(q.g,g,m('matsu'))
 }
 // Persimmon-red pillar box, and a bicycle leaning on its stand.
 function pillarbox(f,x,z){drum(f,m('post'),x,0,z,.24,.12,18);drum(f,m('post'),x,.12,z,.19,1.05,18);drum(f,m('post'),x,1.17,z,.23,.05,18);const o=mesh(f.g,new T.SphereGeometry(.21,16,8,0,TAU,0,PI/2),m('post'),x,1.22,z);o.scale.y=.6;box(f,m('kuro'),x,1.0,z+.18,.2,.035,.04);box(f,m('white'),x,.72,z+.183,.14,.18,.02);solid(f,x,.65,z,.42,1.3,.42,0,'metal')}
 function bicycle(f,x,z,a=0){const q=sub(f,x,0,z,a),k='iron';for(const X of [-.52,.52]){mesh(q.g,new T.TorusGeometry(.32,.018,7,26),m('kuro'),X,.34,0);mesh(q.g,new T.TorusGeometry(.3,.008,5,26),mat2(),X,.34,0);for(let i=0;i<9;i++)rod(q,k,[X-.3*cos(i*.35),.34-.3*sin(i*.35),0],[X+.3*cos(i*.35),.34+.3*sin(i*.35),0],.0025,3)}for(const [a1,b1] of [[[-.52,.34,0],[-.1,.32,0]],[[-.1,.32,0],[.34,.8,0]],[[-.18,.82,0],[.34,.86,0]],[[-.52,.34,0],[-.18,.82,0]],[[-.1,.32,0],[-.2,.92,0]],[[.52,.34,0],[.36,.98,0]]])rod(q,m('kuro'),a1,b1,.016,6);rod(q,k,[.36,.98,-.27],[.36,.98,.27],.013,6);box(q,'dark',-.21,.96,0,.26,.05,.15);box(q,k,-.52,.72,0,.4,.02,.26);box(q,'bamboo',-.52,.86,0,.42,.26,.32);solid(q,0,.5,0,1.6,1,.35,0,'metal')}
 const mat2=()=>TownKit.mat('iron')

 // ---------- buildings
 function shop(f,s){ // merchant's town house: lattice, curtain, tiled pent roof
  const {w,d}=s,H=2.75,wide=w-2.5,doorX=-w/2+.95,win=doorX+.6+.25+wide/2,style={up:s.wall,low:s.low||'sugi'}
  base(f,w+.3,d+.9,.2);box(f,m('hinoki'),0,.035,0,w-.1,.03,d-.1)
  wall(f,0,d/2,0,w,0,H,[[doorX,1.16,0,2.2],[win,wide,.95,2.2]],style);wall(f,w/2,0,PI/2,d,0,H,[[0,1.3,1,2,'koshi']],style)
  wall(f,0,-d/2,PI,w,0,H,[],style);wall(f,-w/2,0,-PI/2,d,0,H,[[0,1.3,1,2,'koshi']],style)
  for(const z of [-d*.25,d*.2])box(f,m('beam'),0,H-.06,z,w,.16,.16);posts(f,w,d,0,H)
  // sliding door pushed open, and the lattice screen beside the counter
  const leaf=sub(f,doorX-.6,0,d/2-.1,PI/2-.12);box(leaf,m('beam'),.55,1.1,0,1.1,2.14,.04);box(leaf,m('shoji'),.55,1.35,.024,.96,1.4,.01);grid(leaf,.55,.96,.66,2.04,.034,5,5)
  box(f,m('hinoki'),win,.95,d/2+.18,wide+.1,.07,.62);goods(f,s.goods,win,.985,d/2+.2,wide-.1,1);box(f,m('sugi'),win,.5,d/2+.11,wide,.82,.06);for(let x=-wide/2+.08;x<wide/2;x+=.16)box(f,m('beam'),win+x,.5,d/2+.15,.03,.82,.03);solid(f,win,.55,d/2+.15,wide,.95,.6)
  hisashi(f,-w/2-.12,w/2+.12,d/2+.07,2.74,1.05,.36);noren(f,s.sign,doorX,2.16,d/2+.16,1.1,.62,3);noren(f,s.sign,win,2.2,d/2+.34,wide,.5,5)
  box(f,m('hinoki'),win,.93,d/2-1.35,wide-.3,.08,.6);box(f,m('sugi'),win,.46,d/2-1.35,wide-.45,.88,.48);solid(f,win,.48,d/2-1.35,wide-.3,.96,.6)
  goods(f,s.goods,win-.2,.97,d/2-1.35,wide*.5,3);maneki(f,win+wide*.27,.97,d/2-1.33,.9)
  shelves(f,s.goods,s.chimney?-.75:win-.1,-d/2+.3,0,s.chimney?w-3:wide-.1);shelves(f,s.goods,-w/2+.3,-.65,PI/2,d*.42,4);andon(f,win+wide*.4,.97,d/2-1.4,.75)
  const Y=s.tall?4.35:H+.42
  if(s.tall){ // low upper floor with slit windows in white plaster
   for(const [X,Z,a,l] of [[0,d/2,0,w],[0,-d/2,PI,w],[w/2,0,PI/2,d],[-w/2,0,-PI/2,d]])wall(f,X,Z,a,l,H,Y,a===0?[[-w*.24,1.5,H+.48,H+1.12,'koshi'],[w*.24,1.5,H+.48,H+1.12,'koshi']]:[],{up:s.wall,low:null,rail:0})
  }else for(const [X,Z,a,l] of [[0,d/2,0,w],[0,-d/2,PI,w],[w/2,0,PI/2,d],[-w/2,0,-PI/2,d]])wall(f,X,Z,a,l,H-.02,Y,[],{up:s.wall,low:null,rail:0})
  roof(f,s.roof,s.roof==='kaya'?'iri':'side',-w/2-.6,w/2+.6,-d/2-.6,d/2+.65,Y,s.roof==='kaya'?2.35:1.5,{gable:s.wall,cut:.55})
  boardAt(f,s.sign,.2,s.tall?H+.42:H+.33,d/2+(s.tall?.3:.55),min(3.1,w*.52));signpost(f,s.sign,-w/2-.02,2.05,d/2+1.3,.25)
  for(const k of [-1,1])chochin(f,win+k*(wide/2-.1),1.98,d/2+1.0,s.goods==='noodles'?2:s.goods==='medicine'?1:3,.85)
  if(s.chimney){const x=w/2-.85,z=-d/2+1.1 // clay stove with a steaming pot
   box(f,m('tsuchi'),x,.4,z,1.3,.8,1.2,true);solid(f,x,.85,z,1.3,1.3,1.2);for(const k of [-.3,.3]){drum(f,'iron',x+.02,.8,z+k,.22,.18,16,.26);drum(f,m('hinoki'),x+.02,.98,z+k,.27,.035,16);box(f,'coal',x-.66,.3,z+k,.02,.24,.26);box(f,m('kuro'),x-.655,.45,z+k,.02,.05,.34)}rod(f,'iron',[x+.4,.8,z-.4],[x+.4,Y+1.6,z-.4],.07,8);chimneys.push(world(f,x+.4,Y+1.7,z-.4))}
  tensui(f,-w/2-.12,d/2+.62)
  if(s.goods==='bread'){banner(f,'mochi',w/2+.45,d/2+.9,3,.2);const q=sub(f,w/2+.55,0,.6);drum(q,m('beam'),0,0,0,.24,.52,14,.3);drum(q,m('mochi'),0,.5,0,.2,.04,14);rod(q,m('hinoki'),[.1,.5,0],[.5,1.25,.2],.022,6);const o=drum(q,m('hinoki'),.06,.46,0,.07,.36,10);o.rotation.z=1.3;solid(q,0,.3,0,.6,.6,.6)}
  else if(s.goods==='general'){tawara(f,w/2+.62,1,PI/2,3);for(let i=0;i<4;i++)parasolShut(f,-w/2+.75-.5+i*.1,d/2+.42);Q.crate(f,w/2-.5,0,d/2+.75,1,.1,'mustard')}
  else if(s.goods==='noodles'){for(const k of [-1,0,1]){drum(f,m('hinoki'),win+k*.8,.5,d/2+1.1,.2,.06,14);drum(f,m('beam'),win+k*.8,0,d/2+1.1,.05,.5,7)}banner(f,'noodles',w/2+.5,d/2+.95,3.1,-.2);for(let i=0;i<4;i++)Q.pot(f,m(i%2?'blue':'porcelain'),win+.6,.985+i*.05,d/2+.05,.6,2)}
  else if(s.goods==='medicine'){for(let i=0;i<8;i++){const X=win-wide/2+.2+i*wide/8;rod(f,'leaf',[X,2.2,d/2-.25],[X,1.86,d/2-.25],.05,5);rod(f,m('ho'),[X+.12,2.2,d/2-.25],[X+.12,1.95,d/2-.25],.04,5)}bonsai(f,w/2-.35,.42,d/2+.62,1.1,1);box(f,m('hinoki'),w/2-.35,.21,d/2+.62,.7,.4,.36);solid(f,w/2-.35,.3,d/2+.62,.7,.6,.36)}
 }
 const parasolShut=(f,x,z)=>{rod(f,m('takeold'),[x,.05,z],[x+.05,.95,z-.2],.012,5);const o=mesh(f.g,new T.ConeGeometry(.045,.62,8),m(['shu','ai','jade'][Math.round(x*10)&1?0:1]),x+.02,.4,z-.08);o.rotation.x=-.21}
 function house(f,s){ // farmhouse with a veranda and paper screens
  const {w,d}=s,H=2.7,k=s.u>0?1:-1,style={up:s.wall,low:s.low||'sugi'},T1=s.roof==='kaya'
  for(const a of [-1,1])for(const b of [-1,1])drum(f,m('ishi'),a*w/2,-.1,b*d/2,.2,.22,8);box(f,m('ishi'),0,.04,0,w+.1,.24,d+.1)
  wall(f,0,d/2,0,w,.1,H,[[-k*w*.06,1.02,.2,2.2,'hiki'],[k*w*.31,w*.29,.42,2.15,'shoji'],[-k*w*.36,.8,1.12,2,'koshi']],style)
  wall(f,w/2,0,PI/2,d,.1,H,[[.3,1.2,1.05,2,'koshi']],style);wall(f,0,-d/2,PI,w,.1,H,[[w*.22,1.2,1.1,2,'koshi']],style);wall(f,-w/2,0,-PI/2,d,.1,H,[[-.3,1.2,1.05,2,'koshi']],style);posts(f,w,d,0,H)
  roof(f,s.roof,T1?'iri':s.porch?'side':'hip',-w/2-.75,w/2+.75,-d/2-.75,d/2+.75,H+(T1?.16:.05),T1?2.5:1.55,{gable:s.wall,cut:.62})
  if(s.porch){const z=d/2+1.5
   box(f,m('hinoki'),0,.08,d/2+.85,w,.12,1.5);slab(f,m('beam'),[-w/2-.2,2.62,d/2+.1],[w/2+.2,2.62,d/2+.1],[w/2+.2,2.2,z+.3],[-w/2-.2,2.2,z+.3],.02);hisashi(f,-w/2-.25,w/2+.25,d/2+.08,2.74,1.78,.46,false)
   for(const x of [-w/2+.1,-k*w*.06-.8,-k*w*.06+.8,w/2-.1])box(f,m('beam'),x,1.12,z,.13,2.24,.13,true)
   for(const [a,b] of [[-w/2+.1,-k*w*.06-.8],[-k*w*.06+.8,w/2-.1]]){box(f,m('beam'),(a+b)/2,.72,z,b-a,.06,.07);box(f,m('beam'),(a+b)/2,.42,z,b-a,.045,.05);solid(f,(a+b)/2,.5,z,b-a,.8,.1);for(let x=a+.3;x<b;x+=.4)box(f,m('beam'),x,.44,z,.045,.6,.045)}
   for(let i=0;i<2;i++)box(f,m(NIHON[i*3]),k*w*.32+i*.62-.3,.19,d/2+.6,.5,.09,.5);andon(f,-k*w*.06+1.02,.14,d/2+.3,1);hang(f,s.u*7%2>1?'kaki':'daikon',k>0?.9:-w/2+.3,k>0?w/2-.3:-.9,2.2,z-.18)
  }else{hang(f,'kaki',k>0?.6:-w/2+.2,k>0?w/2-.2:-.6,2.5,d/2+.45);bonsai(f,k*w*.3,.4,d/2+.5,1,s.w*3|0);box(f,m('hinoki'),k*w*.3,.36,d/2+.42,w*.32,.07,.5);for(const e of [-1,1])box(f,m('beam'),k*w*.3+e*w*.13,.16,d/2+.42,.08,.34,.4);solid(f,k*w*.3,.2,d/2+.42,w*.32,.4,.5)}
  if(T1)chimneys.push(world(f,-w*.2,H+2.5,0))
  drum(f,m('hinoki'),k*(w/2+.42),0,-d*.2,.3,.7,14,.33);drum(f,m('paddy'),k*(w/2+.42),.63,-d*.2,.29,.02,14);solid(f,k*(w/2+.42),.35,-d*.2,.6,.7,.6)
  for(const e of [-.08,.1]){box(f,m('hinoki'),-k*w*.06+e-.25,.06+(s.porch?.09:0),d/2+.72,.08,.03,.22)}
 }
 function inn(f,s){ // two-storey travellers' inn
  const {w,d}=s,H=2.85,H2=5.35,z=d/2,style={up:s.wall,low:s.low||'yakisugi'},Z=z+1.45
  base(f,w+.4,d+1.9,.6);box(f,m('hinoki'),0,.035,0,w-.1,.03,d-.1)
  const side=[[-d*.22,1.1,1,2.05,'koshi'],[d*.22,1.1,1,2.05,'koshi']]
  wall(f,0,z,0,w,0,H,[[0,1.7,0,2.3],[-w*.33,1.6,.75,2.15,'koshi'],[w*.33,1.6,.75,2.15,'koshi']],{...style,dado:.72});for(const [X,a] of [[w/2,PI/2],[-w/2,-PI/2]])wall(f,X,0,a,d,0,H,side,style);wall(f,0,-z,PI,w,0,H,[],style)
  box(f,m('beam'),0,H+.04,0,w+.2,.16,d+.2)
  wall(f,0,z,0,w,H+.1,H2,[[-w*.27,w*.4,H+.45,H+2.05,'shoji'],[w*.27,w*.4,H+.45,H+2.05,'shoji']],{up:s.wall,low:null,rail:0});wall(f,0,-z,PI,w,H+.1,H2,[[-w*.26,1.5,H+.85,H+1.9,'koshi'],[w*.26,1.5,H+.85,H+1.9,'koshi']],{up:s.wall,low:null,rail:0})
  for(const [X,a] of [[w/2,PI/2],[-w/2,-PI/2]])wall(f,X,0,a,d,H+.1,H2,side.map(q=>[q[0],q[1],H+.85,H+1.9,'koshi']),{up:s.wall,low:null,rail:0});posts(f,w,d,0,H2)
  // tiled skirt roof over the entrance with the upstairs gallery behind it
  box(f,m('beam'),0,H+.02,z+.55,w,.1,1.05);for(const x of [-w/2+.12,-1.05,1.05,w/2-.12])box(f,m('beam'),x,1.2,Z,.15,2.4,.15,true)
  hisashi(f,-w/2-.4,w/2+.4,z+1.02,H+.04,.95,.36,false);box(f,m('beam'),0,2.42,Z,w+.1,.15,.13)
  box(f,m('beam'),0,H+.98,z+.95,w,.07,.08);box(f,m('beam'),0,H+.56,z+.95,w,.045,.05);for(let x=-w/2+.06;x<=w/2;x+=(w-.12)/7)box(f,m('beam'),x,H+.55,z+.95,.07,.92,.07);for(let x=-w/2+.1;x<w/2;x+=.13)box(f,m('beam'),x,H+.33,z+.95,.022,.42,.022);for(const k of [-1,1])box(f,m('beam'),k*(w/2-.04),H+.98,z+.5,.07,.07,.9)
  roof(f,s.roof,s.roof==='kaya'?'iri':'iri',-w/2-.8,w/2+.8,-z-.75,z+1.15,H2,s.roof==='kaya'?2.5:2.05,{gable:s.wall,cut:.5,sag:.08,lift:s.roof==='kaya'?0:.16})
  boardAt(f,s.sign,0,H+.24,Z+.42,3,0);signpost(f,s.sign,w/2+.1,1.9,Z+.12,.3);noren(f,s.sign,0,2.32,Z-.02,1.94,.74,4)
  for(let i=0;i<6;i++){const x=-w/2+.45+i*(w-.9)/5;if(abs(x)>.95)chochin(f,x,2.03,Z+.18,s.sign==='tea'?3:1,.9)}for(let i=0;i<5;i++)chochin(f,-w/2+.6+i*(w-1.2)/4,H2-.42,z+1.0,0,.72)
  // common room: raised mats, bar, bottles, stairs
  shelves(f,s.goods,-.6,-z+.3,0,w*.5,4);box(f,m('hinoki'),-.6,1.02,-z+1.45,w*.55,.08,.6);box(f,m('sugi'),-.6,.5,-z+1.45,w*.52,.98,.42);solid(f,-.6,.52,-z+1.45,w*.55,1.04,.6)
  goods(f,s.goods,-1.1,1.06,-z+1.45,w*.3,2);andon(f,.75,1.06,-z+1.45,.8);maneki(f,.4,1.06,-z+1.4,1)
  // kaidan-dansu: a stair built as a chest of drawers
  for(let i=0;i<9;i++){const y=.16+i*.31,q=z-1-i*.36,x=w/2-.55;box(f,m('hinoki'),x,y,q,.88,.05,.38);box(f,m('sugi'),x,(y-.025)/2,q,.84,y-.025,.36)
   for(let k=0;k<=i;k++)if((k+i)%2===0||k===i){const c=.03+k*.31;box(f,m('hinoki'),x-.425,c+.13,q,.012,Math.min(.25,y-.04-c+.02),.31);box(f,'iron',x-.436,c+.13,q,.012,.02,.09)}}
  solid(f,w/2-.55,1.2,-.6,.9,2.4,3.4)
  mats(f,-w*.3,z-1.45,w*.34,1.9,.055);chabudai(f,-w*.3,z-1.35,.06,.3);print(f,'scroll',-w/2+.09,1.5,z-2.3,.42,1.06,PI/2);
  shougi(f,-w*.31,z+.85,0,1.75);shougi(f,w*.31,z+.85,0,1.75);if(s.sign==='tea'){parasol(f,-w*.31-.95,z+2.15,1.3,2.3);banner(f,'tea',w/2+.55,Z+.3,3.2)}else{komodaru(f,w/2+.85,Z-.55,PI/2,3,2);tanuki(f,1.28,Z+.32,1,-.2)}
 }
 function forge(f,s){ // swordsmith turned gunsmith
  const {w,d}=s,H=2.7
  base(f,w+.3,d+.5);wall(f,0,-d/2,PI,w,0,H,[],{up:'tsuchi',low:'yakisugi'});Q.wall(f,m('ishi'),-w/2,-d*.12,-PI/2,d*.76,0,1.3,[],m('beam'),.22);wall(f,w/2,0,PI/2,d,0,H,[[.2,1.2,1.1,2,'koshi']],{up:'tsuchi',low:'yakisugi'})
  for(const x of [-w/2,0,w/2])box(f,m('beam'),x,H/2,d/2,.2,H,.2,true);box(f,m('beam'),0,H,d/2,w+.3,.22,.2);box(f,m('beam'),-w/2,H,0,.2,.2,d)
  roof(f,'kawara','side',-w/2-.6,w/2+.6,-d/2-.55,d/2+.75,H+.1,1.45,{gable:'tsuchi'});boardAt(f,s.sign,0,2.42,d/2+.2,2.7);noren(f,'forge',-w/4,2.5,d/2-.05,w/2-.5,.5,4);signpost(f,'forge',w/2+.12,2,d/2+.45,.26)
  // shimenawa over the hearth: the fire is sacred
  rope(f,[-w/2+.2,2.2,-d/2+.25],[w/2-.2,2.2,-d/2+.25],7,.032)
  box(f,m('ishi'),w/2-1.15,.45,-d/2+.95,1.6,.9,1.3,true);box(f,'coal',w/2-1.15,.92,-d/2+.95,1,.08,.75);for(let i=0;i<9;i++)blob(f,i%3?'iron':'coal',w/2-1.55+(i%3)*.4,.96,-d/2+.7+Math.floor(i/3)*.25,.1,.06,.09)
  slab(f,m('tsuchi'),[w/2-1.45,2.5,-d/2+.7],[w/2-.85,2.5,-d/2+.7],[w/2-.4,1.75,-d/2+1.65],[w/2-1.9,1.75,-d/2+1.65],.04);Q.chimney(f,w/2-1.15,H,-d/2+.55,2.4)
  box(f,m('hinoki'),w/2-2.35,.42,-d/2+.85,.42,.62,1.2);rod(f,m('hinoki'),[w/2-2.35,.5,-d/2+1.45],[w/2-2.35,.5,-d/2+2],.02);solid(f,w/2-2.35,.4,-d/2+.85,.42,.8,1.2)
  drum(f,m('beam'),-.1,0,.1,.27,.5,14);box(f,'iron',-.1,.62,.1,.3,.24,.22);rod(f,'iron',[.02,.78,.1],[.5,.78,.1],.018,6);solid(f,-.1,.42,.1,.5,.84,.5);drum(f,m('hinoki'),.85,0,-.5,.28,.62,14,.31);drum(f,m('paddy'),.85,.56,-.5,.27,.02,14);solid(f,.85,.3,-.5,.56,.64,.56)
  const X=-w/4;box(f,m('hinoki'),X,.84,-d/2+.5,w*.42,.08,.72);for(const e of [-1,1])box(f,m('beam'),X+e*w*.18,.4,-d/2+.5,.1,.8,.6);solid(f,X,.45,-d/2+.5,w*.42,.9,.72)
  // a rack of blades and tools above the bench
  for(let i=0;i<3;i++){const y=1.35+i*.24,q=[];let l=null;for(let j=0;j<=6;j++){const p=[X-.5+j*.15,y+.03*sin(j*PI/6),-d/2+.19];if(l)rod(f,j<2?m('kuro'):'iron',l,p,j<2?.016:.012,5);l=p}for(const e of [-.35,.35])box(f,m('beam'),X+e,y-.03,-d/2+.16,.03,.07,.1)}
  for(let i=0;i<5;i++){rod(f,m('hinoki'),[X+.62+i*.13,1.35,-d/2+.17],[X+.62+i*.13,1.8,-d/2+.17],.014,5);box(f,'iron',X+.62+i*.13,1.82,-d/2+.18,.1,.09,.05)}andon(f,X+w*.16,.88,-d/2+.45,.7);print(f,'v_danger',w/2-.11,1.6,-.95,.22,.68,-PI/2)
 }
 // Twisted straw rope with white paper streamers.
 function rope(f,a,b,n=5,r=.05,sag=.16){let l=null;for(let i=0;i<=18;i++){const t=i/18,p=[mix(a[0],b[0],t),mix(a[1],b[1],t)-sag*4*t*(1-t),mix(a[2],b[2],t)],k=r*(.45+.75*sin(PI*t));if(l){rod(f,m('nawa'),l,p,k,7);blob(f,m('nawa'),p[0],p[1]+k*.35,p[2],k*1.12,k*.6,k*1.12)}l=p}for(let i=1;i<=n;i++){const t=i/(n+1),x=mix(a[0],b[0],t),y=mix(a[1],b[1],t)-sag*4*t*(1-t),z=mix(a[2],b[2],t)+.01;for(let j=0;j<4;j++)box(f,m('shide'),x+(j%2?.028:-.028),y-.07-j*.075,z+.006*j,.065,.085,.004)}}
 function shed(f,s){ // master carpenter's open workshop
  const {w,d}=s,H=2.8
  wall(f,0,-d/2,PI,w,0,H,[[0,1.4,1.1,2,'koshi']],{up:'tsuchi'});wall(f,-w/2,-d*.2,-PI/2,d*.6,0,H,[],{up:'tsuchi'});for(const x of [-w/2,-w/6,w/6,w/2])box(f,m('beam'),x,H/2,d/2,.18,H,.18,true);box(f,m('beam'),w/2,H/2,-d/2,.18,H,.18,true)
  box(f,m('beam'),0,H,d/2,w+.3,.22,.18);box(f,m('beam'),w/2,H,0,.18,.2,d);roof(f,'kawara','side',-w/2-.6,w/2+.6,-d/2-.5,d/2+.75,H+.1,1.45,{gable:'tsuchi'});boardAt(f,s.sign,0,2.48,d/2+.2,2.7);signpost(f,'carpenter',-w/2-.1,2,d/2+.45,.26)
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)box(f,m(j%2?'hinoki':'sugi'),w/2-1.2+i*.27,.1+j*.12,-d/2+2,.24,.07,3.4);solid(f,w/2-.8,.3,-d/2+2,1.15,.55,3.4)
  box(f,m('hinoki'),-1,.5,.1,2.3,.12,.5);for(const a of [-1,1])box(f,m('beam'),-1+a*.9,.22,.1,.12,.44,.5);solid(f,-1,.3,.1,2.3,.6,.6);box(f,m('hinoki'),-1.1,.6,.1,1.9,.07,.14);box(f,m('beam'),-.8,.67,.1,.24,.06,.08);box(f,'iron',-1.7,.64,.26,.34,.01,.1,false,.3);rod(f,m('hinoki'),[-1.9,.64,.3],[-2.2,.66,.36],.016,5)
  // a half-made paper screen, a finished chest and shavings
  const q=sub(f,-w/2+.35,0,-.9,PI/2);box(q,m('hinoki'),0,1.0,.08,.95,1.9,.03).rotation.x=-.08;grid(q,0,.9,.1,1.9,.12,5,7,.02);const c=sub(f,.6,0,-d/2+.55);for(let j=0;j<3;j++){box(c,m('sugi'),0,.2+j*.36,0,1.1,.34,.46);for(const k of [-.27,.27]){box(c,'iron',k,.2+j*.36,.235,.16,.05,.012);box(c,'iron',k*1.9,.2+j*.36,.235,.05,.3,.008)}}solid(c,0,.55,0,1.1,1.1,.46)
  // small river boat on blocks
  const b=sub(f,1.2,.25,d/2+1.25,.1);for(const k of [-1,1]){slab(b,m('hinoki'),[-1.45,.5,k*.16],[1.35,.42,k*.4],[1.25,.02,k*.3],[-1.2,.08,k*.14],.035);box(b,m('beam'),0,-.12,k*.2,.14,.24,.14)}box(b,m('hinoki'),0,.04,0,2.5,.04,.5);for(const x of [-.5,.2,.9])box(b,m('beam'),x,.38,0,.08,.05,.66);solid(b,0,.25,0,2.8,.6,.85)
  for(let i=0;i<14;i++)blob(f,m('hinoki'),-1.6+rnd()*2.4,.03,-.6+rnd()*1.6,.09,.02,.05);andon(f,-2,.0,-.5,1)
 }
 function chapel(f,s){ // village temple: raised hall, sweeping roof, gilded altar
  const {w,d}=s,H=3.3
  base(f,w+.6,d+1.2,.2);box(f,m('ishi'),0,.05,0,w+.1,.14,d+.1);const o={up:'shikkui',low:null,rail:2.62}
  wall(f,0,d/2,0,w,.1,H,[[0,1.4,.1,2.5],[-w*.35,.95,.7,2.5,'koshi'],[w*.35,.95,.7,2.5,'koshi']],o);wall(f,0,-d/2,PI,w,.1,H,[],o);for(const [x,a] of [[w/2,PI/2],[-w/2,-PI/2]])wall(f,x,0,a,d,.1,H,[[-2,1.5,.85,2.5,'koshi'],[0,1.5,.85,2.5,'koshi'],[2,1.5,.85,2.5,'koshi']],o);posts(f,w,d,0,H,.24)
  // bracket blocks under the eaves
  for(const [X,Z,a,l] of [[0,d/2,0,w],[0,-d/2,PI,w],[w/2,0,PI/2,d],[-w/2,0,-PI/2,d]]){const q=sub(f,X,0,Z,a),n=Math.round(l/1.25);for(let i=0;i<=n;i++){const x=-l/2+i*l/n;box(q,m('beam'),x,H+.06,.16,.22,.14,.3);box(q,m('beam'),x,H+.2,.26,.5,.1,.16);box(q,m('beam'),x,H+.2,.36,.14,.1,.6);for(const e of [-.2,.2])box(q,m('beam'),x+e,H+.29,.26,.13,.08,.16)}box(q,m('beam'),0,H+.36,.3,l+.9,.1,.16)}
  roof(f,'kawara','iri',-w/2-1.35,w/2+1.35,-d/2-1.2,d/2+1.35,H+.42,2.7,{sag:.32,lift:.42,cut:.5,gable:'shikkui'});for(const k of [-1,1]){const c=sub(f,k*1.0,H+3.42,0);rod(c,m('kin'),[0,-.1,0],[k*.1,.34,0],.03,6);blob(c,m('kin'),k*.12,.4,0,.09,.12,.04)}
  boardAt(f,'temple',0,2.86,d/2+.2,1.7);for(const k of [-1,1])chochin(f,k*1.05,2.05,d/2+.55,1,1.25)
  // offering box, bell and rope at the threshold's side
  box(f,m('beam'),-1.55,.46,d/2+.72,.85,.5,.5);for(let i=0;i<7;i++)box(f,m('sugi'),-1.9+i*.115,.74,d/2+.72,.05,.05,.48);solid(f,-1.55,.4,d/2+.72,.85,.8,.5);toro(f,-w/2-.55,d/2+1.55,1,0);toro(f,w/2+.55,d/2+1.55,1,0)
  const g=[1.6,2.45,d/2+.62];blob(f,m('kin'),...g,.13,.13,.13);for(let i=0;i<10;i++)rod(f,m(i%2?'shu':'shide'),[g[0]+.01*sin(i),g[1]-.1-i*.12,g[2]],[g[0]+.01*sin(i+1),g[1]-.22-i*.12,g[2]],.028,6)
  mats(f,0,-.4,w-.6,d-2.4,.14);for(let i=0;i<3;i++)for(const k of [-1,1])box(f,m(k>0?'plum':'ai'),k*1.2,.21,1.5-i*1.1,.55,.1,.55)
  // altar
  box(f,m('kuro'),0,.5,-d/2+.9,2.2,.8,.85,true);box(f,m('kin'),0,.92,-d/2+.9,2.24,.04,.9);box(f,m('kuro'),0,1.05,-d/2+.66,1.1,.24,.4);const B=sub(f,0,1.17,-d/2+.66);drum(B,m('kin'),0,0,0,.3,.09,18,.34);blob(B,m('kin'),0,.2,.02,.3,.12,.2);blob(B,m('kin'),0,.42,0,.17,.24,.12);blob(B,m('kin'),0,.72,0,.095,.12,.095);blob(B,m('kin'),0,.84,0,.045);mesh(B.g,new T.CircleGeometry(.42,28),m('kin'),0,.58,-.14);for(const k of [-1,1])rod(B,m('kin'),[k*.17,.5,0],[k*.05,.22,.16],.04,7)
  for(const k of [-1,1]){Q.pot(f,m('kin'),k*.82,.94,-d/2+.85,.5,1);for(let i=0;i<5;i++)blob(f,i%2?'leaf':m('pink'),k*.82+.07*cos(i*1.4),1.24+.05*i,-d/2+.85+.07*sin(i*1.4),.055);andon(f,k*1.5,.14,-d/2+1.35,1.6);rod(f,m('kin'),[k*.4,.94,-d/2+1.12],[k*.4,1.1,-d/2+1.12],.02,6);drum(f,m('shide'),k*.4,1.1,-d/2+1.12,.014,.13,7)}
  drum(f,m('teabowl'),0,.94,-d/2+1.15,.1,.09,14,.12);for(let i=0;i<3;i++)rod(f,'crimson',[-.02+i*.02,1.02,-d/2+1.15],[-.03+i*.03,1.2,-d/2+1.15],.003,3)
  const G=sub(f,w/2-.7,0,-d/2+1.7);drum(G,m('felt'),0,.14,0,.26,.08,16);drum(G,m('kin'),0,.22,0,.16,.2,16,.21);solid(G,0,.3,0,.5,.6,.5)
 }
 function fox(f,x,z,a,s=1){const q=sub(f,x,0,z,a),k=m('koke');box(q,k,0,.35,0,.5,.7,.62);const p=(x2,y,z2,r1,r2,r3)=>blob(q,k,x2*s,.7+y*s,z2*s,r1*s,r2*s,r3*s);p(0,.18,-.08,.12,.19,.17);p(0,.38,.05,.09,.2,.1);p(0,.62,.12,.075,.075,.1);p(0,.59,.22,.032,.03,.07);for(const e of [-1,1]){const o=drum(q,k,e*.045*s,.7+.66*s,.09*s,.03*s,.12*s,5,.003);rod(q,k,[e*.06*s,.7,.15*s],[e*.05*s,.7+.3*s,.1*s],.03*s,6)}for(let i=0;i<5;i++)p(.02*i,.1+i*.1,-.22-.03*sin(i),.06-.004*i,.09,.06);box(q,m('bib'),0,.7+.44*s,.13*s,.18*s,.13*s,.015);solid(q,0,.7,0,.5,1.4,.62,0,'stone')}
 function torii(f,z,s=1,key='shrine'){const q=sub(f,0,0,z);for(const k of [-1,1]){rod(q,m('shu'),[k*1.75*s,.3,0],[k*1.58*s,3.55*s,0],.155*s,14);rod(q,m('kuro'),[k*1.775*s,0,0],[k*1.752*s,.34,0],.19*s,14);solid(q,k*1.67*s,1.6*s,0,.4,3.2*s,.4)}
  box(q,m('shu'),0,2.92*s,0,3.9*s,.22*s,.17*s);let l=null;for(let i=0;i<=10;i++){const t=i/5-1,p=[t*2.45*s,(3.62+.17*t*t)*s,0];if(l){const c=[(l[0]+p[0])/2,(l[1]+p[1])/2],r=Math.atan2(p[1]-l[1],p[0]-l[0]),L=hypot(p[0]-l[0],p[1]-l[1])+.03;for(const [y,h,d,k] of [[0,.22,.26,'shu'],[.17,.13,.4,'kuro']]){const b=box(q,m(k),c[0],c[1]+y*s,0,L,h*s,d*s);b.rotation.z=r}}l=p}
  box(q,m('shu'),0,3.28*s,0,.24*s,.5*s,.15*s);box(q,m('kuro'),0,3.27*s,.1*s,.42*s,.56*s,.04);print(q,'b_shrine',0,3.27*s,.124*s,.16*s,.5*s);rope(q,[-1.55*s,2.72*s,.12],[1.55*s,2.72*s,.12],5,.075*s,.14)}
 function shrine(f,s){
  const {w,d}=s
  for(let i=0;i<3;i++)box(f,m('ishi'),0,.08+i*.16,d/2+.55-i*.3,2.2,.16,.6);box(f,m('ishi'),0,.24,0,w,.5,d);solid(f,0,.24,0,w,.5,d,0,'stone')
  for(const a of [-1,1])for(const b of [-1,1]){rod(f,m('shu'),[a*(w/2-.5),.5,b*(d/2-.5)],[a*(w/2-.5),2.95,b*(d/2-.5)],.13,12);solid(f,a*(w/2-.5),1.7,b*(d/2-.5),.24,2.5,.24);drum(f,m('koke'),a*(w/2-.5),.48,b*(d/2-.5),.22,.1,10);box(f,m('shu'),a*(w/2-.5),2.98,b*(d/2-.5),.5,.12,.2);box(f,m('shu'),a*(w/2-.5),2.98,b*(d/2-.5),.2,.12,.5)}
  for(const b of [-1,1])box(f,m('shu'),0,2.78,b*(d/2-.5),w-.6,.17,.14);for(const a of [-1,1])box(f,m('shu'),a*(w/2-.5),2.78,0,.14,.17,d-.6)
  roof(f,'kawara','iri',-w/2-.85,w/2+.85,-d/2-.8,d/2+.95,3.08,2.2,{sag:.3,lift:.4,cut:.5,gable:'shikkui'});for(const k of [-1,1]){const E=k*1.5;for(const e of [-1,1])rod(f,m('kuro'),[E,5.0,e*.3],[E,5.95,-e*.32],.05,6)}for(let i=0;i<4;i++)rod(f,m('kuro'),[-.9+i*.6,5.5,-.3],[-.9+i*.6,5.5,.3],.09,9)
  // inner sanctuary with doors, mirror and offerings
  box(f,m('hinoki'),0,.95,-.7,1.5,.9,1,true);const q=sub(f,0,1.4,-.75);box(q,m('hinoki'),0,.55,0,1.1,1.1,.7);for(const k of [-1,1]){box(q,m('beam'),k*.26,.52,.36,.48,.9,.03);box(q,m('kin'),k*.05,.5,.385,.05,.14,.02);box(q,m('kin'),k*.44,.8,.38,.1,.06,.015)}slab(q,m('kaya'),[-.75,1.62,0],[.75,1.62,0],[.75,1.12,.62],[-.75,1.12,.62],.1);slab(q,m('kaya'),[.75,1.62,0],[-.75,1.62,0],[-.75,1.12,-.55],[.75,1.12,-.55],.1);solid(f,0,1.9,-.75,1.1,1.1,.7)
  mesh(f.g,new T.CylinderGeometry(.16,.16,.025,24),m('kin'),0,1.62,-.33).rotation.x=PI/2;for(const k of [-1,1]){Q.pot(f,m('porcelain'),k*.36,1.4,-.35,.36,1);for(let i=0;i<5;i++)blob(f,'leaf',k*.36+.05*cos(i*1.6),1.62+.04*i,-.35+.05*sin(i*1.6),.045);andon(f,k*1.45,.5,d/2-.95,1.1)}
  box(f,m('beam'),0,.76,.75,1.2,.5,.55);for(let i=0;i<9;i++)box(f,m('sugi'),-.52+i*.13,1.03,.75,.05,.05,.52);solid(f,0,.75,.75,1.2,.55,.55)
  blob(f,m('kin'),0,2.6,.95,.17,.17,.17);for(let i=0;i<11;i++)rod(f,m(i%2?'shu':'shide'),[.015*sin(i),2.45-i*.11,.95],[.015*sin(i+1),2.34-i*.11,.95],.035,7)
  rope(f,[-w/2+.55,2.62,d/2-.42],[w/2-.55,2.62,d/2-.42],6,.1,.2);boardAt(f,'shrine',0,2.99,d/2-.36,1.7);for(const k of [-1,1])chochin(f,k*(w/2-.9),2.25,d/2-.2,1,1.2)
  torii(f,6.2);for(const k of [-1,1]){fox(f,k*1.75,d/2+1.55,-k*.35);toro(f,k*2.75,5.4,1.05)}komodaru(f,-w/2-1.05,.4,PI/2,3,2);emaRack(f,w/2+1.1,.6,-PI/2);temizuya(f,2.95,3.55)
 }
 function emaRack(f,x,z,a){const q=sub(f,x,0,z,a);for(const k of [-1,1])box(q,m('beam'),k*.95,1,0,.1,2,.1);for(const y of [.8,1.2,1.6])box(q,m('beam'),0,y,0,1.9,.05,.05);for(let j=0;j<2;j++)for(let i=0;i<8;i++){print(q,'ema',-.78+i*.22,1.05+j*.4+.02*sin(i*3+j),.035+.008*(i%2),.2,.148,.12*sin(i*2+j))}slab(q,m('kaya'),[-1.15,2.3,0],[1.15,2.3,0],[1.15,2,.42],[-1.15,2,.42],.06);slab(q,m('kaya'),[1.15,2.3,0],[-1.15,2.3,0],[-1.15,2,-.42],[1.15,2,-.42],.06);solid(q,0,1,0,2,2,.2)}
 function temizuya(f,x,z){const q=sub(f,x,0,z);for(const a of [-1,1])for(const b of [-1,1]){box(q,m('beam'),a*.7,1.05,b*.45,.1,2.1,.1);solid(q,a*.7,1,b*.45,.14,2,.14)}roof(q,'kawara','side',-1.05,1.05,-.8,.8,2.1,.6,{gable:0});box(q,m('koke'),0,.32,0,1.05,.64,.6,true);box(q,m('paddy'),0,.645,0,.85,.02,.42);rod(q,m('take'),[-.42,.72,-.28],[-.42,.72,.28],.02,6);for(let i=0;i<3;i++){const X=-.18+i*.2;drum(q,m('hinoki'),X,.68,.02,.045,.06,9);rod(q,m('hinoki'),[X,.72,.04],[X,.74,.36],.009,5)}}
 function kiln(f){ // climbing kiln under its own roof
  for(let i=0;i<3;i++){const o=mesh(f.g,new T.SphereGeometry(1,18,10,0,TAU,0,PI/2),m('tsuchi'),0,.25+i*.22,.75-i*.95);o.scale.set(1.3+.1*i,1.25+.12*i,.95)}
  drum(f,m('ishi'),0,-.1,-.2,1.85,.45,18);solid(f,0,1.1,-.2,2.9,2.3,2.9,0,'stone');solid(f,0,1.1,-.2,2.3,2.3,2.3,PI/4,'stone');box(f,m('ishi'),0,.6,1.55,1.3,1.2,.6,true);box(f,'coal',0,.45,1.86,.6,.6,.03);base(f,4.6,4,1.3,.1);Q.chimney(f,0,1.6,-1.6,2.6)
  for(const a of [-1,1])for(const b of [-1.9,1.75]){box(f,m('beam'),a*2.05,1.5,b,.14,3,.14,true)}roof(f,'kawara','side',-2.6,2.6,-1.5,2.4,3,1.1,{gable:0})
  for(let j=0;j<3;j++)for(let i=0;i<7-j;i++)rod(f,m('sugi'),[1.8+i*.17-.5+j*.08,.1+j*.15,1.9],[1.8+i*.17-.5+j*.08,.1+j*.15,2.7],.075,6);solid(f,1.9,.25,2.3,1.3,.5,.85)
  const q=sub(f,-2,0,1.9,.5);for(let j=0;j<2;j++){box(q,m('hinoki'),0,.5+j*.55,0,1.7,.05,.5);for(let i=0;i<5;i++)Q.pot(q,m(['teabowl','blue','porcelain'][(i+j)%3]),-.66+i*.33,.53+j*.55,0,.75,i+j)}for(const e of [-.8,.8])box(q,m('beam'),e,.6,0,.07,1.2,.45);solid(q,0,.6,0,1.75,1.2,.5)
 }
 function tower(f){ // fire watch tower with its bell
  for(const a of [-1,1])for(const b of [-1,1]){rod(f,m('beam'),[a*1.5,0,b*1.5],[a*.85,6.4,b*.85],.1,8);solid(f,a*1.4,1.2,b*1.4,.3,2.4,.3);drum(f,m('ishi'),a*1.5,-.08,b*1.5,.22,.2,8)}
  for(const y of [1.6,3.3,5]){const r=1.5-.65*y/6.4,r0=1.5-.65*(y-1.55)/6.4;for(const k of [-1,1]){rod(f,m('beam'),[-r,y,k*r],[r,y,k*r],.05);rod(f,m('beam'),[k*r,y,-r],[k*r,y,r],.05);rod(f,m('beam'),[-r0,y-1.5,k*r0],[r,y-.05,k*r],.035,5);rod(f,m('beam'),[k*r0,y-1.5,r0],[k*r,y-.05,-r],.035,5)}}
  box(f,m('hinoki'),0,5.3,0,2.5,.1,2.5);for(const [x,z,a] of [[0,1.2,0],[0,-1.2,0],[1.2,0,1],[-1.2,0,1]]){for(const y of [5.75,6.15])box(f,m('beam'),x,y,z,a?.05:2.4,.06,a?2.4:.05);for(let i=0;i<7;i++)box(f,m('beam'),a?x:-1.1+i*.37,5.72,a?-1.1+i*.37:z,.04,.8,.04)}
  roof(f,'kawara','hip',-1.55,1.55,-1.5,1.5,7.1,1.2,{sag:.1,lift:.15});for(const a of [-1,1])for(const b of [-1,1])box(f,m('beam'),a*1.05,6.4,b*1.05,.1,1.5,.1)
  mesh(f.g,new T.LatheGeometry([[0,.5],[.13,.48],[.17,.3],[.18,.05],[.21,0],[.17,0]].map(p=>new T.Vector2(...p)),14),m('oni'),0,6.35,0);rod(f,'iron',[0,6.85,0],[0,7.2,0],.012);for(let i=0;i<17;i++)rod(f,m('hinoki'),[-.2,.32*i+.3,1.6-.034*i],[.2,.32*i+.3,1.6-.034*i],.02,5);for(const k of [-.22,.22])rod(f,m('hinoki'),[k,0,1.65],[k,5.6,1.06],.03,5)
 }
 function granary(f,s){ // plaster storehouse with a tiled dado
  const {w,d}=s;box(f,m('ishi'),0,.12,0,w*.98,.5,d*.98);const o=[[0,d/2-.1,0,w],[0,-d/2+.1,PI,w],[w/2-.1,0,PI/2,d],[-w/2+.1,0,-PI/2,d]]
  for(const [x,z,a,l] of o){const q=sub(f,x,0,z,a);box(q,m('shikkui'),0,2.1,0,l,3.6,.2);box(q,m('oni'),0,.95,.11,l,1.2,.03);for(let i=0,n=Math.round(l/.42);i<n;i++)for(let j=0;j<3;j++)for(const e of [-1,1]){const r=rod(q,m('shikkui'),[-l/2+(i+.5)*l/n-e*l/n/2,.38+j*.4,.135],[-l/2+(i+.5)*l/n+e*l/n/2,.78+j*.4,.135],.02,5)}box(q,m('shikkui'),0,1.58,.13,l+.1,.08,.09)}
  box(f,m('beam'),0,1.45,d/2+.04,1.2,2.1,.1);for(const k of [-1,1]){box(f,m('kuro'),k*.3,1.45,d/2+.1,.56,2,.07);for(const y of [.8,2])box(f,'iron',k*.3,y,d/2+.14,.5,.07,.02)}drum(f,m('kin'),0,1.35,d/2+.15,.07,.05,12).rotation.x=PI/2;box(f,m('shikkui'),0,3.1,d/2,.8,.6,.12);box(f,m('kuro'),0,3.1,d/2+.05,.6,.42,.06)
  solid(f,0,1.8,0,w*.96,3.8,d*.96,0,'plaster');roof(f,'kawara','side',-w/2-.55,w/2+.55,-d/2-.5,d/2+.6,3.9,1.35,{gable:'shikkui',inset:.55});for(let i=0;i<2;i++)box(f,m('ishi'),0,.1+i*.14,d/2+.55-i*.25,1.2,.16,.5);tawara(f,w/2+.7,0,PI/2,3)
 }
 function field(f,s){
  const {w,d}=s
  if(s.crop==='rice'){ // flooded paddy with bunds, a scarecrow and drying sheaves
   box(f,m('paddy'),0,.045,0,w-.5,.03,d-.5);for(const k of [-1,1]){box(f,'soil',0,.06,k*(d/2-.2),w,.2,.34);box(f,'soil',k*(w/2-.2),.06,0,.34,.2,d);}box(f,'soil',-w*.17,.06,0,.3,.17,d)
   const pos=[],uv=[];let k=11;const R=()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296}
   for(let z=-d/2+.55;z<d/2-.4;z+=.34)for(let x=-w/2+.5;x<w/2-.4;x+=.27){if(abs(x+w*.17)<.24)continue;for(let i=0;i<9;i++){const X=x+(R()-.5)*.07,Z=z+(R()-.5)*.07,t=R()*TAU,h=.34+R()*.26,l=.06+R()*.14,e=.007,c=cos(t),q=sin(t);pos.push(X-q*e,.03,Z+c*e,X+q*e,.03,Z-c*e,X+c*l,h,Z+q*l);uv.push(0,0,1,0,.5,1)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();mesh(f.g,g,m('ine'))
   const q=sub(f,w*.18,0,.3,.4);rod(q,'bamboo',[0,0,0],[0,1.75,0],.03,6);rod(q,'bamboo',[-.72,1.28,0],[.72,1.28,0],.024,6);box(q,m('ai'),0,1.02,0,.5,.62,.12);for(const e of [-1,1])box(q,m('ai'),e*.45,1.26,0,.5,.26,.08);blob(q,m('shide'),0,1.58,0,.13,.15,.13);for(const e of [-1,1])blob(q,m('kuro'),e*.045,1.6,.12,.013);mesh(q.g,new T.ConeGeometry(.36,.2,18),m('takeold'),0,1.78,0)
   sheaves(f,-w/2+1.6,d/2+.45,2.6);return
  }
  const rows=Math.round(d/1.05)
  for(let j=0;j<rows;j++){const z=-d/2+(j+.5)*d/rows;blob(f,'soil',0,-.02,z,w/2,.16,.3)
   for(let x=-w/2+.5,i=0;x<w/2-.3;x+=s.crop==='orchid'?.5:.46,i++){const X=x+.05*sin(i*7+j),k=.8+.3*sin(i*3.1+j*5)
    if(s.crop==='daikon'){drum(f,m('daikon'),X,.02,z,.045,.12,9);for(let q=0;q<7;q++){const t=q*.9+i;slab(f,'leaf',[X,.13,z],[X,.13,z],[X+.2*k*cos(t+.16),.3*k,z+.2*k*sin(t+.16)],[X+.2*k*cos(t-.16),.3*k,z+.2*k*sin(t-.16)],.006)}}
    else{rod(f,'leaf',[X,.05,z],[X+.04,.55*k,z],.009,4);for(let q=0;q<4;q++)slab(f,'leaf',[X,.05,z],[X,.05,z],[X+.13*cos(q*1.57+i),.32,z+.13*sin(q*1.57+i)],[X+.1*cos(q*1.57+i+.3),.34,z+.1*sin(q*1.57+i+.3)],.005);for(let q=0;q<5;q++){const t=q*TAU/5+i,c=m(['pink','shide','mochi'][j%3]);blob(f,c,X+.05+.04*cos(t),.56*k+.04*sin(t),z,.034,.03,.014)}blob(f,'plum',X+.05,.56*k,z+.015,.016)}
   }}
 }
 function sheaves(f,x,z,l){for(const k of [-1,1])for(const e of [-1,1])rod(f,m('takeold'),[x+k*l/2,0,z+e*.3],[x+k*l/2,1.35,z-e*.06],.028,5);rod(f,m('takeold'),[x-l/2-.2,1.3,z],[x+l/2+.2,1.3,z],.032,6);for(let q=-l/2+.1;q<l/2;q+=.16)for(const e of [-1,1])rod(f,m('ho'),[x+q,1.33,z],[x+q+.03*sin(q*9),.62,z+e*.24],.055,5);solid(f,x,.7,z,l+.2,1.4,.5)}
 const BUILD={shop,house,inn,forge,shed,chapel,shrine,kiln,tower,granary,field}

 // ---------- yards
 const PROPS={
  line(f,len=5,k=0){ // robes on a bamboo pole
   for(const e of [-1,1]){rod(f,m('takeold'),[e*len/2,0,-.25],[e*len/2,2.2,.05],.035,6);rod(f,m('takeold'),[e*len/2,0,.25],[e*len/2,2.2,-.05],.035,6);solid(f,e*len/2,1,0,.16,2,.5)}rod(f,'bamboo',[-len/2-.25,2.08,0],[len/2+.25,2.08,0],.028,7)
   for(let x=-len/2+.8,i=0;x<len/2-.5;x+=1.5,i++){const c=m(['ai','linen','kon','hai'][(i+(len*3|0))%4]),q=sub(f,x,0,0);rod(q,'bamboo',[-.66,1.86,.03],[.66,1.86,.03],.014,5);for(const [X,w,h] of [[0,.62,1.35],[-.47,.36,.5],[.47,.36,.5]]){const g=new T.PlaneGeometry(w,h,7,5),p=g.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,.045*sin(p.getX(j)*17+i)*(.5-p.getY(j)/h));g.computeVertexNormals();mesh(q.g,g,c,X,1.87-h/2,.03)}box(q,m('shide'),0,1.72,.06,.09,.3,.01);rod(q,'bamboo',[0,1.86,.03],[0,2.08,0],.008,4)}
  },
  wood(f){for(let j=0;j<5;j++)for(let i=0;i<11-j%2;i++)rod(f,m((i*3+j)%4?'sugi':'barkj'),[-.95+i*.19+(j%2)*.09,.1+j*.165,-.4],[-.95+i*.19+(j%2)*.09,.1+j*.165,.4+.05*sin(i*4)],.088,7);for(const e of [-1,1])box(f,m('beam'),e*1.12,.5,0,.08,1,.08);slab(f,m('kaya'),[-1.3,1.45,-.5],[1.3,1.45,-.5],[1.3,1.12,.6],[-1.3,1.12,.6],.09);solid(f,0,.45,0,2.3,.9,.9)},
  cart(f){ // two-wheeled hand cart loaded with rice bales
   for(const k of [-.42,.42])rod(f,m('beam'),[-1,.62,k],[2.3,.5,k],.04,7);rod(f,m('beam'),[2.25,.5,-.42],[2.25,.5,.42],.03,6);for(let i=0;i<8;i++)box(f,m('hinoki'),-.9+i*.25,.67,0,.2,.03,.95)
   for(const k of [-1,1]){const g=mesh(f.g,new T.TorusGeometry(.5,.045,7,26),m('beam'),-.15,.52,k*.62);mesh(f.g,new T.TorusGeometry(.54,.014,5,26),mat2(),-.15,.52,k*.62);for(let i=0;i<7;i++){const a=i*PI/7;rod(f,m('beam'),[-.15-.48*cos(a),.52-.48*sin(a),k*.62],[-.15+.48*cos(a),.52+.48*sin(a),k*.62],.02,5)}}
   for(let i=0;i<3;i++){const o=mesh(f.g,new T.CylinderGeometry(.19,.19,.7,13),m('komo'),-.65+i*.42,.87,0);o.rotation.x=PI/2;for(const e of [-.22,0,.22])mesh(f.g,new T.TorusGeometry(.194,.012,4,13),m('nawa'),-.65+i*.42,.87,e);print(f,'rice',-.65+i*.42,.87,.352,.24,.24)}solid(f,0,.65,0,2.2,1.3,1.4)},
  crates(f){Q.crate(f,0,0,0,1.1,.1,'mustard');Q.crate(f,.82,0,.1,1.1,-.15,'leaf');const q=sub(f,.35,.44,.02,.2);box(q,m('hinoki'),0,.18,0,.6,.36,.42);print(q,'tea',0,.18,.214,.3,.3);solid(f,.4,.35,.05,1.7,.7,.6);drum(f,m('takeold'),-.62,0,.15,.2,.3,14,.26);for(let i=0;i<7;i++)blob(f,m('kaki'),-.62+.1*cos(i*2.4),.31+.02*(i%2),.15+.1*sin(i*2.4),.06)},
  pots(f){for(let i=0;i<7;i++)Q.pot(f,m(['teabowl','blue','porcelain','teabowl'][i%4]),-.9+(i%4)*.5,0,(i>3?.45:0)+.1*sin(i*3),1+.3*sin(i*2.2),i);solid(f,-.1,.3,.2,2,.6,.9)},
  tables(f){shougi(f,0,0,.1,1.5)},
  trough(f){box(f,m('koke'),0,.35,0,1.8,.7,.6);box(f,m('paddy'),0,.69,0,1.6,.03,.42);rod(f,m('take'),[-.7,1.05,-.6],[-.1,.92,.02],.035,8);rod(f,m('take'),[-.72,0,-.62],[-.72,1.15,-.62],.045,8);rod(f,m('hinoki'),[.3,.74,.1],[.6,.75,.32],.012,5);drum(f,m('hinoki'),.26,.71,.07,.05,.07,10);solid(f,0,.35,0,1.8,.7,.6)},
  dye(f,k=0){for(const e of [-1,1]){rod(f,'bamboo',[e*1.7,0,-.4],[e*1.7,2.9,0],.04);rod(f,'bamboo',[e*1.7,0,.4],[e*1.7,2.9,0],.04);solid(f,e*1.7,1,0,.2,2,.7)}rod(f,'bamboo',[-1.9,2.85,0],[1.9,2.85,0],.04)
   for(let i=0;i<6;i++){const g=new T.PlaneGeometry(.38,2.5,3,8),p=g.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,.09*sin(p.getY(j)*2+i)*(.6-p.getY(j)/2.5));g.computeVertexNormals();mesh(f.g,g,m(['ai','shide','ai','crimson','ai','jade'][(i+k)%6]),-1.35+i*.54,1.6,0)}
   for(const e of [-.6,.6]){drum(f,m('hinoki'),e,0,1,.36,.5,16,.4);drum(f,m('ai'),e,.47,1,.36,.02,16);mesh(f.g,new T.TorusGeometry(.385,.016,5,20),m('takeold'),e,.3,1).rotation.x=PI/2;solid(f,e,.25,1,.7,.5,.7)}},
  toro(f,s=1){toro(f,0,0,s)},jizo(f,n=3){for(let i=0;i<n;i++)jizo(f,(i-(n-1)/2)*.55,0,.95+.18*sin(i*3));for(const k of [-1,1])box(f,m('beam'),k*(n*.28+.1),.75,-.05,.08,1.5,.08);slab(f,m('kaya'),[-n*.3-.3,1.75,-.05],[n*.3+.3,1.75,-.05],[n*.3+.3,1.42,.5],[-n*.3-.3,1.42,.5],.07);slab(f,m('kaya'),[n*.3+.3,1.75,-.05],[-n*.3-.3,1.75,-.05],[-n*.3-.3,1.42,-.5],[n*.3+.3,1.42,-.5],.07);drum(f,m('teabowl'),0,.0,.42,.07,.07,10);for(let i=0;i<4;i++)blob(f,m('pink'),-.3+.02*i,.16+.03*i,.4+.03*sin(i*3),.03)},
  sake(f,n=3){komodaru(f,0,0,0,n,2)},rice(f,n=4){tawara(f,0,0,0,n)},postbox(f){pillarbox(f,0,0)},bicycle(f){bicycle(f,0,0)},tensui(f){tensui(f,0,0)},tanuki(f){tanuki(f,0,0,1.1)},parasol(f){parasol(f,0,0);shougi(f,0,.85,0,1.7)},
  banner(f,key='festival',h=3.3){banner(f,key,0,0,h)},notice(f){for(const k of [-1,1])box(f,m('beam'),k*.8,1.05,0,.1,2.1,.1);box(f,m('sugi'),0,1.35,-.02,1.6,.9,.05);for(let i=0;i<4;i++)print(f,'notice',-.56+i*.37,1.35+.04*sin(i*3),.012,.32,.45,0);slab(f,m('kaya'),[-1.05,2.3,0],[1.05,2.3,0],[1.05,2.02,.4],[-1.05,2.02,.4],.06);slab(f,m('kaya'),[1.05,2.3,0],[-1.05,2.3,0],[-1.05,2.02,-.4],[1.05,2.02,-.4],.06);solid(f,0,1.05,0,1.75,2.1,.16)},
  fish(f,l=2.6){for(const k of [-1,1]){rod(f,'bamboo',[k*l/2,0,-.3],[k*l/2,1.6,0],.03,6);rod(f,'bamboo',[k*l/2,0,.3],[k*l/2,1.6,0],.03,6)}for(const y of [1.5,.95]){rod(f,'bamboo',[-l/2-.1,y,0],[l/2+.1,y,0],.018,6);hang(f,'fish',-l/2+.1,l/2-.1,y,.02,Math.round(l/.15))}solid(f,0,.8,0,l+.2,1.6,.5)},
  screen(f,l=3){fence(f,l,true)},koi(f){rod(f,m('takeold'),[0,0,0],[0,7.4,0],.055,8);blob(f,m('kin'),0,7.5,0,.14);solid(f,0,1.2,0,.2,2.4,.2);const p=world(f,0,0,0);[['#23262b','#f1eee6',1.5],['#b8271c','#f4d9d2',1.25],['#234f91','#dfe8f4',1.05]].forEach(([a,b,s],i)=>moving.push({kind:'koi',p:new V(p.x,p.y+6.7-i*.95,p.z),s,a,b,i}))},
  sakura(f,s=1,k=1){tree(f,'sakura',0,0,s,k)},matsu(f,s=1,k=1){tree(f,'matsu',0,0,s,k)},momiji(f,s=1,k=1){tree(f,'momiji',0,0,s,k)},hydrangea(f){box(f,m('koke'),0,.12,0,1.3,.24,.6);for(let i=0;i<46;i++){const a=i*2.4,r=.05*Math.sqrt(i)*1.6,x=r*cos(a)*1.7,z=r*sin(a)*.8,y=.55-.5*r;blob(f,'leaf',x,y-.08,z,.12,.07,.1);if(i%3===0)for(let j=0;j<7;j++)blob(f,m(['aji','aji2','pink'][(i/3|0)%3]),x+.05*cos(j*.9),y+.05+.02*sin(j*2),z+.05*sin(j*.9),.03,.024,.03)}solid(f,0,.3,0,1.3,.6,.6)}
 }
 function fenceLine(f,t,line){for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,e]=line[i],l=hypot(c-a,e-b);fence(sub(f,(a+c)/2,0,(b+e)/2,-Math.atan2(e-b,c-a)),l,(i+t)%3===0)}}

 // ---------- the six original buildings in each village: new shells round the
 // same rooms, doors and porch posts
 const looks=[
  {wall:'tsuchi',low:'sugi',roof:'kaya',form:'iri'},{wall:'shikkui',low:'yakisugi',roof:'kawara',form:'two'},{wall:'tsuchi',low:'yakisugi',roof:'kawara',form:'side'},{wall:'tsuchi',low:'sugi',roof:'kaya',form:'iri'},
  {wall:'shikkui',low:'sugi',roof:'kawara',form:'shop',sign:'produce'},{wall:'tsuchi',low:'yakisugi',roof:'kawara',form:'shop',sign:'repair'},
  {wall:'tsuchi',low:'sugi',roof:'kaya',form:'iri'},{wall:'shikkui',low:'sugi',roof:'kawara',form:'hip'},{wall:'tsuchi',low:'yakisugi',roof:'kaya',form:'iri'},{wall:'shikkui',low:'yakisugi',roof:'kawara',form:'two'},
  {wall:'tsuchi',low:'sugi',roof:'kawara',form:'shop',sign:'pottery'},{wall:'shikkui',low:'yakisugi',roof:'kawara',form:'shop',sign:'cloth'}]
 const chimneys=[]
 function crown(g,c,look){
  materials();const f={g,X:c.x,Y:c.h,Z:c.z,a:0},market=!!look.sign,opening=market?1.66:.96
  // boards and posts over the plain walls, lattice over the old windows
  const front=(3.73-opening),fx=s=>s*(opening+3.73)*.5
  for(const s of [-1,1]){
   const w=sub(f,fx(s),0,2.99);box(w,m(look.low),0,.5,.02,front,.98,.04);for(let x=-front/2+.05;x<front/2;x+=.33)box(w,m('beam'),x,.5,.05,.034,.98,.03);box(w,m('beam'),0,1,.06,front,.06,.09)
   if(!market)open.koshi(w,0,1.32,1.05,2.05);else{for(let x=-front/2+.06;x<front/2;x+=.1)box(w,m('beam'),x,1.6,.05,.035,1.15,.035)}
   const q=sub(f,s*3.8,0,-.02,s*PI/2);for(const [x,l] of [[-1.965,2.01],[1.965,2.01],[0,1.9]]){box(q,m(look.low),x,.5,.03,l,.94,.04)}for(let x=-2.9;x<=2.92;x+=.33)box(q,m('beam'),x,.5,.065,.034,.94,.03);for(const x of [-1.02,1.02])box(q,m('beam'),x,1.5,.04,.12,2.6,.1);box(q,m('beam'),0,2.68,.05,5.9,.16,.12);for(let x=-.88;x<=.9;x+=.1)box(q,m('beam'),x,1.57,.09,.034,1.12,.035)
  }
  const back=sub(f,0,0,-3.03,PI);box(back,m(look.low),0,.5,.02,7.45,.98,.04);for(let x=-3.7;x<3.72;x+=.33)box(back,m('beam'),x,.5,.05,.034,.98,.03);for(let i=0;i<5;i++)box(back,m('beam'),-3.7+i*1.85,1.36,.03,.13,2.7,.1);box(back,m('beam'),0,2.62,.04,7.5,.16,.12)
  // curtain, lamps and lintel at the way in
  box(f,m('beam'),0,2.42,3.03,opening*2+.4,.16,.18);noren(f,look.sign||['mon1','mon3','mon2','mon1'][c.variant%4],0,2.3,3.16,opening*2-.1,look.sign?.62:.5,look.sign?6:4)
  if(!market){for(const s of [-1,1])chochin(f,s*(opening+.42),2.02,3.26,1,.85);hang(f,c.variant%2?'daikon':'kaki',c.variant%2?-3.3:1.5,c.variant%2?-1.5:3.3,2.5,4.0)}else for(const s of [-1,1])for(const x of [2.1,3.3])chochin(f,s*x,2.05,4.62,x>3?1:0,.9)
  if(look.form==='two'){
   const H=2.82,H2=5.15,up=[[-1.85,2.6,H+.42,H+2,'shoji'],[1.85,2.6,H+.42,H+2,'shoji']],o={up:look.wall,low:null,rail:0}
   box(f,m('beam'),0,H,.3,7.8,.16,6.9);wall(f,0,2.9,0,7.4,H+.08,H2,up,o);wall(f,0,-2.95,PI,7.4,H+.08,H2,[[-1.8,1.5,H+.8,H+1.85,'koshi'],[1.8,1.5,H+.8,H+1.85,'koshi']],o);for(const k of [-1,1])wall(f,k*3.7,0,k*PI/2,5.9,H+.08,H2,[[0,1.5,H+.8,H+1.85,'koshi']],o)
   hisashi(f,-4.1,4.1,3.55,H+.1,1.15,.42,false);box(f,m('beam'),0,H+.98,3.5,7.5,.07,.08);box(f,m('beam'),0,H+.58,3.5,7.5,.045,.05);for(let i=0;i<9;i++)box(f,m('beam'),-3.7+i*.925,H+.55,3.5,.07,.9,.07);for(const k of [-1,1])box(f,m('beam'),k*3.72,H+.98,3.2,.07,.07,.7)
   roof(f,'kawara','iri',-4.5,4.5,-3.75,4,H2,1.95,{gable:look.wall,cut:.5,sag:.06,lift:.12});for(let i=0;i<4;i++)chochin(f,-3+i*2,H2-.4,3.72,1,.7);return
  }
  if(look.form==='shop'){
   hisashi(f,-4.15,4.15,3.95,2.95,1.2,.42);for(const [X,Z,a,l] of [[0,2.95,0,7.5],[0,-2.95,PI,7.5],[3.72,0,PI/2,5.9],[-3.72,0,-PI/2,5.9]])wall(f,X,Z,a,l,2.7,4,a===0?[[-2.2,1.9,3.1,3.7,'koshi'],[2.2,1.9,3.1,3.7,'koshi']]:[],{up:look.wall,low:null,rail:0})
   slab(f,m('beam'),[-4.1,2.98,2.9],[4.1,2.98,2.9],[4.1,2.94,4],[-4.1,2.94,4],.05);roof(f,'kawara','side',-4.35,4.35,-3.6,3.75,3.98,1.7,{gable:look.wall});boardAt(f,look.sign,0,3.42,3.3,3.5);signpost(f,look.sign,3.95,2,4.85,.3);return
  }
  roof(f,look.roof,look.form,-4.5,4.5,-3.75,4.85,2.9,look.roof==='kaya'?2.9:1.95,{gable:look.wall,cut:.56});if(look.roof==='kaya')chimneys.push(world(f,1.2,6,.5))
 }
 function dressShops(f,t,v){
  const at=(k,x,z,a=0)=>{const b=v.buildings[k];return sub(f,b.x-v.x+x,.02,b.z-v.z+z,a)}
  if(!t){
   const p=at(4,3.1,5.3);for(let i=0;i<3;i++){Q.crate(p,-.75+i*.72,.42,0,1,0,['kaki','mustard','leaf'][i]==='kaki'?'crimson':['','mustard','leaf'][i]);Q.crate(p,-.75+i*.72,0,.55,1,0)}box(p,m('hinoki'),0,.38,0,2.3,.07,.55);for(let i=0;i<9;i++){const o=drum(p,m('daikon'),-1+i*.075,.2,.42,.02,.36,8,.042);o.rotation.x=PI/2-.1;blob(p,'leaf',-1+i*.075,.24,.3,.05,.05,.08)}for(let i=0;i<8;i++)blob(p,'jade',-.02+(i%4)*.13,.28,.48+(i>3?.13:0),.08,.075,.08);for(let i=0;i<8;i++)blob(p,m('kaki'),.6+(i%4)*.11,.27,.48+(i>3?.12:0),.055);solid(p,0,.4,.25,2.3,.8,1.1)
   const r=at(5,3,5.2);bicycle(r,-.2,.1,.06);box(r,m('hinoki'),1.25,.35,0,.7,.7,.5);solid(r,1.25,.35,0,.7,.7,.5);box(r,m('beam'),1.25,.9,0,.42,.36,.28);drum(r,m('kin'),1.17,.9,.14,.09,.02,14).rotation.x=PI/2;for(let i=0;i<3;i++)box(r,'iron',1.4,.8+i*.08,.145,.09,.02,.01);const o=mesh(r.g,new T.TorusGeometry(.3,.03,7,22),m('kuro'),-1.15,.33,-.2);o.rotation.set(.25,.4,0)
  }else{
   const p=at(4,2.9,5.3);for(let j=0;j<3;j++){box(p,m('hinoki'),0,.2+j*.34,.5-j*.32,2.3,.05,.34);for(let i=0;i<6;i++)Q.pot(p,m(['teabowl','blue','porcelain'][(i+j)%3]),-.95+i*.38,.23+j*.34,.5-j*.32,.72,i+j)}solid(p,0,.5,.2,2.4,1,1)
   const r=at(5,3,5.3);box(r,m('hinoki'),0,.5,0,2.3,.07,.9);for(const e of [-1,1])box(r,m('beam'),e*1,.24,0,.09,.48,.8);solid(r,0,.45,0,2.3,.9,.9);for(let i=0;i<11;i++){const x=-.98+(i%6)*.39+(i>5?.19:0);rod(r,m(NIHON[i%6]),[x,.63+(i>5?.17:0),-.4],[x,.63+(i>5?.17:0),.4],.1,10)}
   // a wedding robe spread on its stand
   const k=sub(r,0,0,-.75);rod(k,m('kuro'),[-.95,2,0],[.95,2,0],.022,6);for(const e of [-1,1])rod(k,m('kuro'),[e*.8,0,0],[e*.8,2.02,0],.022,6);box(k,'crimson',0,1.3,.02,.7,1.35,.03);for(const e of [-1,1])box(k,'crimson',e*.6,1.55,.02,.52,.84,.03);for(let i=0;i<14;i++){const x=-.75+(i*.618%1)*1.5,y=.75+(i*.37%1)*1.15;if(abs(x)<.33||y>1.2)for(let j=0;j<5;j++)blob(k,m(i%3?'shide':'kin'),x+.045*cos(j*1.257),y+.045*sin(j*1.257),.04,.03,.03,.004)}
  }
 }

 // ---------- town square and streets (called from townlook.js)
 function stall(f,kind,t){ // market stall with a cloth roof and a short curtain
  for(const [x,z] of [[-1.25,-.75],[1.25,-.75],[-1.25,.75],[1.25,.75]])rod(f,m('takeold'),[x,0,z],[x,2.4-(z>0?.2:0),z],.045,8)
  box(f,m('hinoki'),0,.86,.55,2.6,.06,.7);box(f,m('sugi'),0,.43,.85,2.6,.82,.04);for(let x=-1.2;x<1.3;x+=.3)box(f,m('beam'),x,.43,.88,.04,.82,.03);box(f,m('sugi'),0,.43,.25,2.6,.82,.04)
  const n=12;for(let i=0;i<n;i++)slab(f,m(i%2?(t?'ai':'felt'):'shide'),[-1.5+i*.25,2.62,-.95],[-1.25+i*.25,2.62,-.95],[-1.25+i*.25,2.2,1.25],[-1.5+i*.25,2.2,1.25],.012);rod(f,'bamboo',[-1.55,2.2,1.25],[1.55,2.2,1.25],.02,6);rod(f,'bamboo',[-1.55,2.62,-.95],[1.55,2.62,-.95],.02,6)
  const key={fruit:'fruit',fish:'fish',cloth:'cloth',spice:'general',smith:'forge'}[kind];noren(f,key,0,2.17,1.27,2.9,.34,8);boardAt(f,'s_'+kind,0,2.82,-.55,1.9);for(const s of [-1,1])chochin(f,s*1.38,1.78,1.27,s>0?0:1,.85)
 }
 function ware(f,kind){ // what lies on the counter; taken in at night
  const tray=(x,z=.55)=>{drum(f,m('takeold'),x,.89,z,.24,.05,18,.27)}
  if(kind==='fruit'){for(let i=0;i<4;i++){const x=-.95+i*.62;tray(x);for(let j=0;j<14;j++)blob(f,[m('kaki'),'mustard','jade',m('pink')][i],x+.05*Math.sqrt(j)*cos(j*2.4)*.9,.97+(j<5?.075:0),.55+.05*Math.sqrt(j)*sin(j*2.4)*.9,.058,.054,.058)}}
  else if(kind==='fish'){for(let i=0;i<4;i++){const x=-.95+i*.62;box(f,m('hinoki'),x,.92,.55,.54,.06,.6);for(let j=0;j<5;j++){blob(f,m('fish'),x-.2+j*.1,.965,.55,.036,.026,.19);slab(f,m('fish'),[x-.2+j*.1,.965,.36],[x-.2+j*.1,.965,.36],[x-.15+j*.1,.965,.27],[x-.25+j*.1,.965,.27],.01);blob(f,m('kuro'),x-.2+j*.1+.018,.98,.68,.008)}for(let j=0;j<3;j++)blob(f,'leaf',x-.2+j*.2,.96,.8,.07,.02,.05)}}
  else if(kind==='cloth')for(let i=0;i<12;i++){const x=-1.05+(i%6)*.42+(i>5?.1:0),o=drum(f,m(NIHON[(i*5+1)%6]),x,.97+(i>5?.16:0),.55,.08,.52,12);o.rotation.x=PI/2;o.position.y=.97+(i>5?.15:0);const e=drum(f,m('shide'),x,.97,.82,.03,.02,8);e.rotation.x=PI/2;e.position.y=o.position.y}
  else if(kind==='spice')for(let i=0;i<8;i++){const x=-1.05+(i%4)*.68,z=.4+(i>3?.32:0);drum(f,m('hinoki'),x,.89,z,.13,.1,13,.15);blob(f,['soil',m('kaki'),'mustard','leaf',m('nori'),m('anko'),m('mochi'),'crimson'][i],x,.98,z,.135,.05,.135)}
  if(kind!=='smith'){daruma(f,1.14,.89,.74,.9)}
 }
 function well(f){ // stone curb, tiled roof, pulley and bucket
  const stone=m('koke');mesh(f.g,new T.CylinderGeometry(.95,1,.78,20,1,true),stone,0,.39,0);mesh(f.g,new T.CylinderGeometry(.78,.78,.78,20,1,true),stone,0,.39,0);mesh(f.g,new T.RingGeometry(.78,1,24),stone,0,.785,0).rotation.x=-PI/2;mesh(f.g,new T.CircleGeometry(.78,24),m('paddy'),0,.32,0).rotation.x=-PI/2
  for(const a of [-1,1])for(const b of [-1,1])box(f,m('beam'),a*.95,1.25,b*.8,.12,2.5,.12);for(const b of [-1,1])box(f,m('beam'),0,2.42,b*.8,2.2,.12,.12);box(f,m('beam'),0,2.42,0,2.1,.12,.12);roof(f,'kawara','side',-1.6,1.6,-1.35,1.35,2.5,.85,{gable:0})
  mesh(f.g,new T.TorusGeometry(.16,.03,7,18),mat2(),0,2.12,0);rod(f,m('nawa'),[.16,2.12,0],[.16,1.25,0],.012,5);rod(f,m('nawa'),[-.16,2.12,0],[-.16,.8,0],.012,5);drum(f,m('hinoki'),.16,.98,0,.13,.24,13,.155);for(const y of [1.03,1.16])mesh(f.g,new T.TorusGeometry(.147,.008,4,16),m('takeold'),.16,y,0).rotation.x=PI/2
  const pave=mesh(f.g,new T.RingGeometry(1,2.5,28,1),m('nagaishi'),0,.03,0);pave.rotation.x=-PI/2;for(const k of [-1,1])chochin(f,k*.95,2.02,.98,1,.8);for(let i=0;i<2;i++)drum(f,m('hinoki'),1.2+i*.3,0,.95-i*.2,.12,.22,12,.145)
 }
 function gate(f,t){ // roofed village gate, wide enough for a cart
  for(const k of [-1,1]){box(f,m('beam'),k*.95,1.45,0,.2,2.9,.2);drum(f,m('koke'),k*.95,-.05,0,.22,.18,9);box(f,m('beam'),k*.95,1.2,-.42,.11,2.4,.11)}
  box(f,m('beam'),0,2.72,0,2.7,.2,.18);box(f,m('beam'),0,2.35,0,2.1,.12,.12);roof(f,'kawara','side',-1.65,1.65,-.72,.72,2.95,.6,{gable:'shikkui',inset:.35});box(f,m('sugi'),0,1.05,-.03,1.72,1.5,.05);for(let i=0;i<9;i++)box(f,m('beam'),-.8+i*.2,1.05,.01,.035,1.5,.03)
  boardAt(f,'town'+t,0,2.02,.12,1.95);print(f,'notice',-.48,1.2,.045,.4,.56);print(f,'wanted',0,1.2,.045,.4,.56);print(f,'notice',.48,1.18,.045,.4,.56);for(const k of [-1,1])chochin(f,k*1.28,2.32,.12,1,1)
 }

 // Worn stone paving down the middle of the main street and round the square.
 function paving(f,p,[qx,qz]){ // one quarter of the village at a time
  let k=77;const R=()=>(k=(k*16807)%2147483647)/2147483647,[w,...pts]=p.roads[0],lay=(x,z,a,W,L)=>{const h=R(),e=R(),g=R();if(x>0!==qx>0||z>0!==qz>0)return;const o=box(f,m('nagaishi'),x,-.012+h*.016,z,W-.035,.09,L-.035,false,a);o.rotation.z=(e-.5)*.012;o.rotation.x=(g-.5)*.012}
  for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,e]=pts[i],l=hypot(c-a,e-b),t=Math.atan2(c-a,e-b),dx=(c-a)/l,dz=(e-b)/l
   for(let s=0;s<l-.1;){const L=.5+R()*.34,q=[.5,.62,.44].map(v=>v+R()*.2);let u=-(q[0]+q[1]+q[2])/2;for(const W of q){const X=a+dx*(s+L/2)+dz*(u+W/2),Z=b+dz*(s+L/2)-dx*(u+W/2);u+=W;if(max(abs(X),abs(Z))<33&&R()>.03)lay(X,Z,t,W,L)}s+=L}}
  const [cx,cz]=p.well;for(let r=2.7;r<3.6;r+=.56)for(let i=0,n=Math.round(r*TAU/.7);i<n;i++){const a=(i+R()*.12)*TAU/n;lay(cx+r*sin(a),cz+r*cos(a),a,.68,.54)}
 }

 // ---------- the live part: cloth carp, falling petals, lamps, scanned surfaces
 let live=null,woke=false,lampTimer=0
 function koi(q){const g=new T.CylinderGeometry(.27*q.s,.1*q.s,2*q.s,12,14,true);g.rotateZ(PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)>0?1-uv.getY(i):1,uv.getX(i));const p=g.attributes.position;q.rest=p.array.slice();for(let i=0;i<p.count;i++){const a=p.getX(i);uv.setX(i,(a/(2*q.s)+.5))}
  q.o=mesh(scene,g,std(0xffffff,{map:A.carp(q.a,q.b),roughness:.85,side:T.DoubleSide}));q.o.castShadow=true;q.o.position.copy(q.p)}
 function start(){
  live=[];for(const q of moving)koi(q)
  const N=90;for(const t of petals.slice(0,8)){const g=new T.PlaneGeometry(.045,.055),o=new T.InstancedMesh(g,std(t.kind==='sakura'?0xf9cfdb:0xb8431f,{side:T.DoubleSide,roughness:.9}),N);o.frustumCulled=false;o.userData.fall=t;scene.add(o);live.push(o);o.count=0
   // a drift of fallen ones round the trunk
   const pos=[];for(let i=0;i<260;i++){const a=i*2.4,r=t.r*1.25*Math.sqrt((i+.5)/260),x=t.p.x+r*cos(a)+.2*sin(i*7),z=t.p.z+r*sin(a)+.2*cos(i*5),y=stairY(x,z)+.018,q=.03,c=cos(i),s=sin(i);pos.push(x-q*c,y,z-q*s,x+q*c,y,z+q*s,x-q*s,y+.004,z+q*c)}
   const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.computeVertexNormals();mesh(scene,b,o.material).receiveShadow=true}
 }
 const dummy=new T.Object3D(),near=(x,z,r)=>(camera.position.x-x)**2+(camera.position.z-z)**2<r*r
 function step(dt,lit){
  if(!M)return
  M.shoji.emissiveIntensity=lit*.75;M.chochin.emissiveIntensity=lit*1.5
  if(!woke&&Real.pack&&(lampTimer-=dt)<0){lampTimer=.6
   if(villages.some(v=>near(v.x,v.z,260))){const parts=new Set();for(const k of Object.values(M))for(const s of ['map','normalMap','roughnessMap','aoMap']){const id=k?.[s]?.userData?.real;if(id)parts.add(Real.entries.get(id))}for(const e of parts)if(e&&!e.state)Real.wakeOne(e)}}
  if(!live)start()
  for(const q of moving){q.o.visible=near(q.p.x,q.p.z,90);if(!q.o.visible)continue
   const wind=.72+.22*sin(elapsed*.37+q.i)+.1*sin(elapsed*1.3),p=q.o.geometry.attributes.position,L=2*q.s,r=q.rest;q.o.rotation.y=.5+.3*sin(elapsed*.21)
   for(let i=0;i<p.count;i++){const x=r[i*3],d=.5+x/L,w=sin(elapsed*5.2-d*7+q.i)*.12*d*q.s;p.setXYZ(i,.05+d*L*(.55+.45*wind),r[i*3+1]*(.7+.3*wind)+w-(1-wind)*1.5*d*d*q.s,r[i*3+2]*(.8+.2*wind)+.6*w)}p.needsUpdate=true;if((q.n=(q.n||0)+1)%3===0)q.o.geometry.computeVertexNormals()}
  for(const o of live){const t=o.userData.fall;o.visible=near(t.p.x,t.p.z,42);if(!o.visible)continue;const n=o.instanceMatrix.count;o.count=n
   for(let i=0;i<n;i++){const h=i*.618%1,k=(elapsed*(.075+.05*h)+h*7.3)%1,a=i*2.4,r=t.r*Math.sqrt((i*.377)%1);dummy.position.set(t.p.x+r*cos(a)+k*1.5+.24*sin(elapsed*1.6+i),t.p.y+.6-k*3.9,t.p.z+r*sin(a)+.3*cos(elapsed*1.2+i*2)+k*.5);dummy.rotation.set(elapsed*1.7+i,elapsed+i*2,i);dummy.scale.setScalar(k>.95?20*(1-k):1);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)}o.instanceMatrix.needsUpdate=true}
 }
 return {materials,mat:m,looks,open,wall,roof,hisashi,print,boardAt,noren,chochin,andon,toro,garland,shougi,stall,ware,well,gate,bonsai,BUILD,PROPS,fenceLine,paving,crown,dressShops,step,chimneys,get spots(){return glowing.spots||[]}}
})()
