// Clothes for the villagers, cut to the resident skeleton at load: kimono with
// a sash, work jackets with loose trousers, hakama, aprons, split-toe socks and
// straw sandals, straw hats and headbands. Left side always crosses over right.
const NihonDress=(()=>{
 const WEAR=[ // one per resident: cut, cloth, dye, second dye, sash, trousers, extras
  {cut:'kimono',cloth:'hana',dye:'#2f6b70',ink:'#f1d9d3',sash:0xc79a3c,cord:0xa83232,extra:['bun','pin','bow']},
  {cut:'samue',cloth:'shima',dye:'#28395a',ink:'#5d7396',legs:0x26324a,sash:0x1c2438,extra:['band'],band:0xe9e4d6},
  {cut:'kimono',cloth:'komon',dye:'#6c6377',ink:'#cfc6d2',sash:0x7a2f3a,cord:0xd9c9a0,extra:['bun','apron','knot'],apron:0xe9e4d8},
  {cut:'samue',cloth:'kon',dye:'#232a3a',ink:'#3d475c',legs:0x2c2a29,sash:0x15161a,extra:['band','maekake'],mark:'n_mon2',band:0x1f3a66},
  {cut:'hakama',cloth:'kon',dye:'#6d5a41',ink:'#86704f',legs:0x3c3f43,sash:0x2b2d30,extra:['hat']},
  {cut:'samue',cloth:'koshi',dye:'#4c5846',ink:'#7d876c',legs:0x3a3c36,sash:0x23241f,extra:[]},
  {cut:'samue',cloth:'kasuri',dye:'#263d63',ink:'#dfe3e6',legs:0x5a3b45,sash:0xa8433a,extra:['hat'],woman:1},
  {cut:'samue',cloth:'kon',dye:'#7c4630',ink:'#94593e',legs:0x2f3a48,sash:0x20222a,extra:['maekake'],mark:'n_mon1'},
  {cut:'kimono',cloth:'asanoha',dye:'#6b3551',ink:'#c79aae',sash:0xdccfa8,cord:0x2e5a4c,extra:['bun','pin','bow']},
  {cut:'samue',cloth:'shima',dye:'#575a58',ink:'#7c807b',legs:0x4a4a45,sash:0x2a2b29,extra:['hat']}]
 const cloths={}
 function weave(kind,dye,ink){
  return cloths[kind+dye]??=NihonArt.wrap(canvasTex(512,512,(p,W,H)=>{
   const R=NihonArt.R;p.fillStyle=dye;p.fillRect(0,0,W,H);p.strokeStyle=p.fillStyle=ink;p.lineCap='round'
   const wrapped=(x,y,f)=>{for(const a of [-W,0,W])for(const b of [-H,0,H]){p.save();p.translate(x+a,y+b);f();p.restore()}}
   if(kind==='shima')for(let x=0;x<W;x+=32){p.globalAlpha=.8;p.fillRect(x,0,5,H);p.globalAlpha=.45;p.fillRect(x+12,0,2,H)}
   else if(kind==='koshi'){p.globalAlpha=.3;for(let i=0;i<W;i+=64){p.fillRect(i,0,26,H);p.fillRect(0,i,W,26)}p.globalAlpha=.6;for(let i=0;i<W;i+=64){p.fillRect(i+44,0,3,H);p.fillRect(0,i+44,W,3)}}
   else if(kind==='kasuri'){p.globalAlpha=.85;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*128+(j%2)*64+30,y=j*128+40;wrapped(x,y,()=>{for(let k=-14;k<=14;k+=3){const e=(R()-.5)*5;p.fillRect(k,-4+e*.3,2,8);p.fillRect(-4+e*.3,k,8,2)}})}}
   else if(kind==='komon'){p.globalAlpha=.75;for(let y=0;y<H;y+=16)for(let x=0;x<W;x+=16){p.beginPath();p.arc(x+(y/16%2)*8+4,y+8,2.1,0,TAU);p.fill()}}
   else if(kind==='asanoha'){ // hemp-leaf stars
    p.lineWidth=2;p.globalAlpha=.7;const a=W/6,h=H/8;for(let j=-1;j<9;j++)for(let i=-1;i<7;i++){const x=(i+(j&1)/2)*a,y=j*h,q=[[a/2,h],[-a/2,h],[a,0]];p.beginPath();for(const [u,v] of q){p.moveTo(x,y);p.lineTo(x+u,y+v)}const c1=[x,y+h*.667],c2=[x+a/2,y+h*.333];for(const [u,v] of [[x,y],[x-a/2,y+h],[x+a/2,y+h]]){p.moveTo(...c1);p.lineTo(u,v)}for(const [u,v] of [[x,y],[x+a,y],[x+a/2,y+h]]){p.moveTo(...c2);p.lineTo(u,v)}p.stroke()}}
   else if(kind==='hana')for(let i=0;i<13;i++){const x=(i*.618%1)*W,y=(i*.37%1)*H,s=13+R()*17,t=R()*TAU;p.globalAlpha=.9;p.fillStyle=i%3?ink:'#d99a9f';wrapped(x,y,()=>{p.rotate(t);for(let k=0;k<5;k++){p.rotate(TAU/5);p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(-s*.55,-s*.6,-s*.16,-s);p.lineTo(0,-s*.84);p.lineTo(s*.16,-s);p.quadraticCurveTo(s*.55,-s*.6,0,0);p.fill()}p.fillStyle='#c79a3c';p.beginPath();p.arc(0,0,s*.14,0,TAU);p.fill()})}
   p.globalAlpha=1;for(let i=0;i<H;i+=2){p.fillStyle=R()<.5?'#0000000f':'#ffffff0b';p.fillRect(0,i,W,1)}for(let i=0;i<W;i+=2){p.fillStyle=R()<.5?'#0000000d':'#ffffff09';p.fillRect(i,0,1,H)}
   for(let i=0;i<900;i++){p.fillStyle=R()<.5?'#00000018':'#ffffff14';p.fillRect(R()*W,R()*H,3+R()*22,1)}}))
 }
 const lerpRows=(rows,y)=>{let i=0;while(i<rows.length-2&&y<rows[i+1][0])i++;const a=rows[i],b=rows[i+1],t=clamp((a[0]-y)/(a[0]-b[0])),k=t*t*(3-2*t);return a.map((v,j)=>j?mix(v,b[j],mix(t,k,.6)):y)}
 // height, half width, front, back
 const BODY={
  f:[[1.482,.062,.042,-.066],[1.462,.098,.058,-.082],[1.44,.146,.074,-.098],[1.41,.186,.1,-.112],[1.34,.186,.132,-.12],[1.24,.174,.15,-.116],[1.12,.17,.148,-.114],[1.0,.18,.14,-.128],[.9,.196,.142,-.146],[.75,.198,.14,-.134],[.5,.184,.13,-.108],[.3,.17,.118,-.1],[.115,.162,.112,-.1]],
  m:[[1.482,.066,.044,-.064],[1.462,.106,.06,-.082],[1.44,.156,.078,-.098],[1.41,.2,.104,-.114],[1.34,.202,.134,-.124],[1.24,.19,.146,-.12],[1.12,.186,.146,-.118],[1.0,.194,.144,-.13],[.9,.204,.146,-.148],[.75,.216,.154,-.146],[.5,.22,.15,-.13],[.3,.222,.15,-.13],[.115,.226,.154,-.134]]}
 const P=2.35
 function make(host,id,bare=false){ // bare: no hat, for carrying a basket
  const w=WEAR[id],woman=w.cut==='kimono'||w.woman,rows=BODY[woman?'f':'m'],names=host.skeleton.bones.map(b=>b.name),J=k=>names.indexOf(k)
  const layers={},layer=(k,o={})=>layers[k]??={pos:[],uv:[],col:[],ji:[],jw:[],idx:[],...o}
  // Weights for the trunk and skirt.
  const trunk=(x,y)=>{
   const c=smooth((y-.96)/.17),q=[];if(c>0)q.push([J('Chest'),c]);const low=(1-c)*smooth((.93-y)/.2),pel=(1-c)-low;if(pel>0)q.push([J('Pelvis'),pel])
   if(low>0){const r=smooth((x+.1)/.2),s=smooth((.56-y)/.16);for(const [t,v] of [['L',1-r],['R',r]])if(v>.001){q.push([J('Thigh'+t),low*v*(1-s)]);q.push([J('Shin'+t),low*v*s])}}
   return q.sort((a,b)=>b[1]-a[1]).slice(0,4)}
  const vert=(l,p,u,v,c,ws)=>{l.pos.push(...p);l.uv.push(u,v);l.col.push(...c);const t=ws.reduce((s,q)=>s+q[1],0);for(let i=0;i<4;i++){l.ji.push(ws[i]?.[0]||0);l.jw.push(ws[i]?ws[i][1]/t:0)}return l.pos.length/3-1}
  const sheet=(l,n,m,fn,flip=false)=>{const at=l.pos.length/3;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)vert(l,...fn(i/n,j/m));for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=at+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;flip?l.idx.push(a,b,c,b,d,c):l.idx.push(a,c,b,b,c,d)}}
  const rgb=(h,k=1)=>{const c=new T.Color(h);return [c.r*k,c.g*k,c.b*k]}
  const surf=(phi,y,off=0,yo=y)=>{const [,hw,f,b]=lerpRows(rows,y),s=sin(phi),c=cos(phi),d=c>0?f:-b;return [Math.sign(s)*Math.pow(abs(s),2/P)*(hw+off),yo,Math.sign(c)*Math.pow(abs(c),2/P)*(d+off)]}
  const toPhi=(x,y)=>{const hw=lerpRows(rows,y)[1];return Math.sign(x)*Math.asin(Math.pow(clamp(abs(x)/hw),P/2))}
  // Where the overlapping edge runs: from the side of the neck to the far hip.
  const cross=woman?1.372:1.352,hipY=1.06,far=woman?-.115:-.105
  const edgeX=y=>y>cross?.066*smooth((y-cross)/(1.476-cross))*.35+.066*.65*(y-cross)/(1.476-cross):y>hipY?far*(cross-y)/(cross-hipY):far
  const edge=y=>y>1.47?1.12:toPhi(edgeX(y),y)
  const robe=layer('Robe'),plain=layer('Plain'),hem=w.cut==='kimono'?.115:w.cut==='samue'?.74:.96
  const fold=(phi,y)=>{ // creases that gather under the sash and hang to the hem
   const skirt=smooth((.98-y)/.35),bust=smooth((y-1.12)/.1)*(1-smooth((y-1.36)/.08))
   return skirt*(.0055*sin(phi*7+id)+.004*sin(phi*13.3+id*2+y*3))+bust*.004*sin(phi*9+y*38+id)}
  const lapEdge=.012
  sheet(robe,68,woman||w.cut==='kimono'?46:40,(i,j)=>{
   const t=j<.3?j/.3*.16:.16+(j-.3)/.7*.84,y=mix(1.468,hem,t),a=edge(y),phi=mix(a,TAU-a,i),over=1-smooth((phi-a)/1.15),fo=fold(phi,y),flare=w.cut==='samue'?.012*smooth((.95-y)/.2):0
   const p=surf(phi,y,.003+fo+flare+lapEdge*over*smooth((1.42-y)/.1))
   const shade=.82+34*fo+.18*smooth((phi-a)/.05)-(y<1.17&&y>.93?.12:0)-.25*smooth((y-1.44)/.04)
   return [p,phi*.16/.3,y/.3,[shade,shade,shade],trunk(p[0],y)]},true)
  // Collar: a folded band that follows both edges and stands behind the neck.
  const front=(x,y,off)=>{const p=surf(toPhi(x,y),y,off);return new V(x,y,p[2])}
  const collar=(off,wide,color,shift)=>{for(const e of [1,-1]){
   const inner=[],outer=[],lap=e>0?lapEdge*.75:0
   for(const y of [1.03,1.1,1.17,1.24,1.31,1.37,1.41,1.44]){const x=e*(edgeX(y)-shift*.9),X=e*(edgeX(y)-shift*.9+wide);inner.push(front(x,y,.004+off+lap));outer.push(front(X,y+.012,.003+off+lap))}
   const k=1-shift*3.2;inner.push(new V(e*.069*k,1.476,.02),new V(e*.066*k,1.49,-.026),new V(e*.04*k,1.499,-.06+shift*.3),new V(0,1.502,-.07+shift*.3))
   outer.push(new V(e*(.074*k+wide*.85),1.456+off,.018),new V(e*(.068*k+wide*.85),1.462+off,-.045),new V(e*.052,1.463+off,-.094+shift),new V(0,1.463+off,-.102+shift))
   const a=new T.CatmullRomCurve3(inner,false,'centripetal'),b=new T.CatmullRomCurve3(outer,false,'centripetal')
   sheet(plain,4,54,(i,j)=>{const P=a.getPoint(j),q=b.getPoint(j),v=P.lerp(q,i),h=.005*sin(PI*clamp(i*1.1));const o=new V(v.x*.6,.2,v.z+.02).normalize();v.addScaledVector(o,h)
    const nk=smooth((v.y-1.455)/.035);return [[v.x,v.y,v.z],i,j,rgb(color,.78+.3*sin(PI*clamp(.12+i*.8))),nk>0?[[J('Chest'),1-.35*nk],[J('Neck'),.35*nk]]:trunk(v.x,v.y)]},e>0)}}
  const dyeC=new T.Color(w.dye);collar(.006,.05,w.cut==='samue'?dyeC.clone().multiplyScalar(.62):dyeC.clone().multiplyScalar(.85),0);collar(-.007,.05,0xe4dfd2,.015)
  // Sleeves hang from the shoulder; a kimono's pouch falls behind the forearm.
  const long=w.cut!=='samue',end=long?.885:woman?.96:.985
  for(const s of [-1,1]){
   const tag=s<0?'L':'R',mid=y=>{const t=clamp((1.386-y)/.293),q=clamp((1.093-y)/.247);return [mix(mix(.184,.243,t),.256,q),.052*q]}
   sheet(robe,26,22,(i,j)=>{
    const y=mix(1.436,end,j),t=TAU*i,[cx,cz]=mid(y),k=smooth((1.436-y)/.07),open=smooth((1.3-y)/.36)
    const nx=mix(.03,.056,k)+(long?.004:.006)*open,nz=mix(.05,.082,k)+(long?.062:.018)*open,back=long?.052*open:0
    const fo=.0045*sin(y*62+2*sin(t)+id)*smooth((1.36-y)/.1)*(1-.5*open)+.003*sin(t*3+y*21)
    const c=cos(t),q=sin(t),x=s*(cx-(1-k)*.02+(nx+fo)*c),z=cz-back+(nz+fo)*Math.sign(q)*Math.pow(abs(q),.86)
    const drop=long?-.115*open*open*clamp(-(z-cz)/.13):0,Y=y+drop+(1-k)*.006
    const shade=.86+30*fo-.2*clamp(-c)*open-.2*(1-k),ar=smooth((y-1.03)/.13),ch=.6*(1-smooth((1.44-y)/.1))
    return [[x,Y,z],t*.09/.3,Y/.3,[shade,shade,shade],[[J('Chest'),ch],[J('Arm'+tag),(1-ch)*ar],[J('Elbow'+tag),(1-ch)*(1-ar)]]]},s>0)
  }
  // Sash.
  const sash=(y0,y1,off,color,tilt=0,lines=0)=>sheet(plain,44,6,(i,j)=>{const phi=TAU*i,y=mix(y0,y1,j)-tilt*cos(phi),p=surf(phi,mix(y0,y1,j),off+.004*sin(PI*j));p[1]=y;const k=.8+.22*sin(PI*j)+(lines?.07*sin(j*lines*TAU):0);return [p,i,j,rgb(color,k),trunk(p[0],y)]},true)
  const lump=(c,r,color,ws,l=plain,n=12,a=[0,0,0])=>{const e=new T.Euler(...a);sheet(l,n,8,(i,j)=>{const t=TAU*i,h=PI*j,v=new V(r[0]*sin(h)*sin(t),r[1]*cos(h),r[2]*sin(h)*cos(t)).applyEuler(e);return [[c[0]+v.x,c[1]+v.y,c[2]+v.z],i,j,rgb(color,.72+.3*sin(h)+.08*sin(t*5)),ws]},false)}
  const cord=(pts,r,color,ws,l=plain)=>{const curve=new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n=pts.length*5,f=curve.computeFrenetFrames(n);sheet(l,6,n,(i,j)=>{const k=Math.round(j*n),c=curve.getPointAt(j),t=TAU*i,v=c.clone().addScaledVector(f.normals[k],r*cos(t)).addScaledVector(f.binormals[k],r*sin(t));return [[v.x,v.y,v.z],i,j,rgb(color,.85+.15*cos(t)),typeof ws==='function'?ws(v.x,v.y):ws]})}
  const waist=[[J('Pelvis'),.55],[J('Chest'),.45]]
  if(w.cut==='kimono'){
   sash(1.158,.99,.018,w.sash,0,5);sash(1.082,1.068,.026,w.cord);lump([0,1.075,.172],[.018,.013,.012],w.cord,waist)
   if(w.extra.includes('bow')){for(const s of [-1,1])lump([s*.066,1.115,-.162],[.082,.05,.026],w.sash,waist,plain,14,[.1,s*.15,-s*.3]);lump([0,1.112,-.172],[.024,.04,.026],w.sash,waist);for(const s of [-1,1])lump([s*.034,.995,-.168],[.026,.1,.009],w.sash,waist,plain,10,[.1,0,s*.12])}
   else lump([0,1.08,-.16],[.094,.088,.044],w.sash,waist,plain,16)
  }else if(w.cut==='hakama')sash(1.03,.975,.012,w.sash,.02)
  else{sash(.985,.95,.02,w.sash,.02);lump([.06,.955,.17],[.022,.014,.014],w.sash,waist);for(const s of [0,1])cord([[.06+.01*s,.95,.176],[.07+.03*s,.9,.184],[.066+.045*s,.85,.184]],.006,w.sash,trunk)}
  // Legs.
  if(w.cut==='hakama')sheet(plain,96,24,(i,j)=>{const y=mix(1.0,.13,j),phi=TAU*i,a=abs(Math.atan2(sin(phi),cos(phi))),pl=a<1.1?abs((a*5.2)%1-.5)*2-.5:.35*sin(phi*9),p=surf(phi,y,.004+.02*pl*smooth((1-y)/.2)*(.5+.5*j)+.028*j);return [p,i,j,rgb(w.legs,.86+.3*pl),trunk(p[0],y)]},true)
  if(w.cut==='samue')for(const s of [-1,1]){const tag=s<0?'L':'R';sheet(plain,26,26,(i,j)=>{
   const y=mix(.95,.13,j),t=TAU*i,c=cos(t),q=sin(t),kn=smooth((.95-y)/.4),cuff=smooth((.24-y)/.07),fo=.005*sin(y*46+3*sin(t+s))*(1-cuff)+.007*sin(t*4+y*9+id)*smooth((.75-y)/.2)*(1-cuff)
   const nx=mix(mix(.092,.084,kn),.05,cuff)+fo,nz=mix(mix(.124,.098,kn),.056,cuff)+fo,cx=s*mix(.096,.11,kn),cz=mix(.004,mix(.008,-.006,cuff),kn)
   const th=smooth((y-.42)/.13),pe=smooth((y-.86)/.08),shade=.86+26*fo-.25*clamp(-c*s)*(1-kn)
   return [[cx+nx*c,y,cz+nz*q],i,j,rgb(w.legs,shade),[[J('Pelvis'),pe],[J('Thigh'+tag),(1-pe)*th],[J('Shin'+tag),(1-pe)*(1-th)]]]},true)}
  // White split-toe socks on straw sandals.
  const straw=layer('Straw')
  for(const s of [-1,1]){const tag=s<0?'L':'R',foot=[[J('Foot'+tag),1]],cx=s*.108,turn=z=>s*.16*(z-.0)
   sheet(plain,16,14,(i,j)=>{const z=mix(-.066,.158,j),t=TAU*i,hw=j<.3?mix(.02,.034,sin(j/.3*PI/2)):j<.8?mix(.034,.043,(j-.3)/.5):.043*Math.sqrt(max(0,1-((j-.8)/.2)**2*.97)),top=j<.3?.09:mix(.09,.034,smooth((j-.3)/.45))*(j>.86?mix(1,.55,(j-.86)/.14):1),c=cos(t),q=sin(t),slit=j>.78&&q>0&&abs(cx+turn(z)+hw*c-(cx+turn(z)-s*.013))<.006?-.012:0;return [[cx+turn(z)+hw*c,.03+top*(q>0?q:0)+(q<0?q*.004:0)+slit,z],i,j,rgb(0xe6e2d8,.8+.25*max(0,q)+slit*20),foot]},s<0||true)
   sheet(plain,14,5,(i,j)=>{const y=mix(.225,.06,j),t=TAU*i;return [[cx+(.037+.004*j)*cos(t),y,-.014+(.043+.006*j)*sin(t)],i,j,rgb(0xe6e2d8,.84+.12*sin(t)),[[J('Shin'+tag),.7*(1-j)],[J('Foot'+tag),.3+.7*j]]]},true)
   sheet(straw,22,3,(i,j)=>{const t=TAU*i,z=.046+.122*sin(t),hw=.046+.006*sin(t);return [[cx+turn(z)+hw*cos(t)*(j===1?0:1),j===0?.004:.028,j===1?.046:z],cos(t)*.6,sin(t),[.8,.74,.62],foot]},true)
   for(const e of [-1,1])cord([[cx-s*.013+turn(.105),.036,.108],[cx+e*.026+turn(.07),.068,.068],[cx+e*.043+turn(.02),.034,.012]],.0055,woman?0xa8433a:0x1b1a1c,foot)}
  const head=[[J('Head'),1]]
  if(!bare&&w.extra.includes('hat')){ // woven straw rain hat
   sheet(straw,40,10,(i,j)=>{const t=TAU*i,r=.235*j,y=1.832-.132*Math.pow(j,1.12)+.0015*sin(t*20)*j;return [[r*sin(t),y,-.012+r*cos(t)],i*9,j*2.4,[.95-.2*(j>.93),.86-.18*(j>.93),.66],head]},false)
   sheet(straw,30,2,(i,j)=>{const t=TAU*i,r=.234-.13*j;return [[r*sin(t),1.698+.05*j,-.012+r*cos(t)],i*9,j,[.42,.36,.26],head]},true)
   for(const s of [-1,1])cord([[s*.098,1.72,-.0],[s*.089,1.6,.018],[s*.05,1.507,.05],[0,1.484,.066]],.0035,0xb9372c,head)}
  if(w.extra.includes('band')){sheet(plain,40,4,(i,j)=>{const t=TAU*i,z=cos(t),y=1.684-.03*j-.012*(1-z)*.5+.006*z;return [[(.0925+.003*sin(PI*j))*sin(t),y,-.008+(z>0?.103:.111)*z],i,j,rgb(w.band,.8+.2*sin(PI*j)+.06*sin(t*21+j*5)),head]},true);lump([.06,1.668,-.09],[.016,.013,.013],w.band,head);for(const e of [0,1])cord([[.062,1.666,-.094],[.078+.012*e,1.64+.03*e,-.108],[.082+.022*e,1.612+.04*e,-.112]],.0055,w.band,head)}
  if(w.extra.includes('bun')){ // hair combed back from the brow and pinned in a knot
   const cap=layer('Hair'),dark=id===2?[1.9,1.85,1.8]:[1,1,1],line=new T.CatmullRomCurve3([[0,1.697,.0835],[.027,1.697,.08],[.052,1.688,.0665],[.0715,1.668,.046],[.0795,1.643,.03],[.0835,1.63,.004],[.085,1.606,-.03],[.068,1.562,-.062],[.036,1.538,-.074],[0,1.532,-.078]].map(p=>new V(...p)),false,'centripetal')
   const C=new V(0,1.645,-.012),knot=new V(0,1.672,-.108)
   sheet(cap,72,18,(i,j)=>{const u=i*2-1,e=Math.sign(u)||1,h=line.getPoint(abs(u)),v=h.clone().lerp(knot,j).sub(C),n=hypot(v.x/.0885,v.y/.106,v.z/.101)||1,puff=1+.055*sin(PI*Math.pow(j,.7))+.006*sin(i*170)*sin(PI*j),full=v.clone().multiplyScalar(puff/n)
    h.sub(C);const q=h.lerp(full,smooth(j/.16)).lerp(knot.clone().sub(C),smooth((j-.86)/.14)).add(C);return [[e*q.x,q.y,q.z],i*9,j,dark.map(k=>k*(.8+.25*sin(PI*j))),head]},true)
   for(const e of [-1,1])for(const k of [0,1])cord([[e*.074,1.668,.047-.01*k],[e*(.0815+.002*k),1.63,.04-.008*k],[e*(.081-.004*k),1.59,.041],[e*(.072+.004*k),1.545+.02*k,.045]],.0011,id===2?0x3a3634:0x0e0c0b,head,layer('Bun'))
   const hair=layer('Bun'),ink=id===2?0x4a4644:0x14110f;sheet(hair,30,14,(i,j)=>{const t=TAU*i,h=PI*j,r=1+.03*sin(t*11+h*4);return [[.052*sin(h)*sin(t)*r,1.676+.045*cos(h)*r,-.128+.04*sin(h)*cos(t)*r],i*2,j,rgb(ink,.7+.5*pow01(.5+.5*sin(t*23+h*7))),head]},false)
   if(w.extra.includes('pin')){cord([[-.09,1.685,-.12],[0,1.675,-.124],[.092,1.69,-.118]],.0028,0x8c1f1b,head);for(let k=0;k<5;k++)lump([.09+.011*cos(k*1.257),1.692+.011*sin(k*1.257),-.11],[.008,.008,.004],0xf0b9c2,head,plain,6);lump([.09,1.692,-.106],[.005,.005,.004],0xd6a640,head,plain,6)}}
  // Aprons hang from the sash.
  if(w.extra.includes('apron'))sheet(plain,22,14,(i,j)=>{const y=mix(1.16,.5,j),phi=mix(-.98,.98,i),p=surf(phi,y,.03+.004*sin(i*19)*j);return [p,i,j,rgb(w.apron,.86+.07*sin(i*19)*j),trunk(p[0],y)]},false)
  if(w.extra.includes('maekake')){const l=layer('Print'),[u0,v0,u1,v1]=NihonArt.spot(w.mark);sheet(l,20,14,(i,j)=>{const y=mix(.985,.52,j),phi=mix(-.9,.9,i),p=surf(phi,y,.034+.005*sin(i*15+id)*j);return [p,mix(u0,u1,.2+.6*i),mix(v1,v0,j),Array(3).fill(.9+.08*sin(i*15+id)*j),trunk(p[0],y)]},false)}
  const out=[],parent=host.parent
  for(const [name,l] of Object.entries(layers)){
   if(!l.idx.length)continue
   const g=new T.BufferGeometry();for(const [k,d,n] of [['position',l.pos,3],['uv',l.uv,2],['color',l.col,3],['skinWeight',l.jw,4]])g.setAttribute(k,new T.Float32BufferAttribute(d.map(v=>k==='color'?max(0,v):v),n))
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(l.ji,4));g.setIndex(l.idx);g.computeVertexNormals();seam(g)
   const m=name==='Robe'?std(0xffffff,{map:weave(w.cloth,w.dye,w.ink),roughness:.88}):name==='Straw'?std(0xe0c68c,{map:Nihon.mat('nawa').map,roughness:.95}):name==='Print'?std(0xffffff,{map:Nihon.mat('print').map,roughness:.9}):name==='Hair'?std(0xffffff,{map:strands(),alphaTest:.45,roughness:.46}):name==='Bun'?std(0xffffff,{roughness:.5}):std(0xffffff,{map:fabric,roughness:.88})
   m.vertexColors=true;m.side=T.DoubleSide;m.envMapIntensity=.55;if(name==='Plain')for(let i=0,p=g.attributes.position,q=g.attributes.uv;i<p.count;i++)q.setXY(i,(p.getX(i)*.8+p.getZ(i)*.6)*5,p.getY(i)*5)
   if(name!=='Bun'&&name!=='Hair'){m.bumpMap=fabric;m.bumpScale=.00025}
   const o=new T.SkinnedMesh(g,m);o.name=name;o.bind(host.skeleton,host.bindMatrix);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;parent.add(o);out.push(o)}
  return out
 }
 let comb=null
 function strands(){return comb??=NihonArt.wrap(canvasTex(512,256,(p,W,H)=>{const R=NihonArt.R;p.clearRect(0,0,W,H);p.fillStyle='#120f0e';p.fillRect(0,0,W,H*.9)
  for(let i=0;i<1500;i++){const x=R()*W,k=R();p.strokeStyle=k<.5?'#070606':k<.85?'#241e1b':'#3b322c';p.lineWidth=.6+R()*1.3;p.beginPath();p.moveTo(x,0);p.lineTo(x+(R()-.5)*7,H*(.9+R()*.1));p.stroke()}}))}
 const pow01=v=>v*v
 // Points that meet at a seam share one normal, so tubes show no line.
 function seam(g){const p=g.attributes.position,n=g.attributes.normal,at=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e4)).join();if(!at.has(k))at.set(k,[]);at.get(k).push(i)}for(const l of at.values())if(l.length>1){let x=0,y=0,z=0;for(const i of l){x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i)}const d=hypot(x,y,z);if(d>.3)for(const i of l)n.setXYZ(i,x/d,y/d,z/d)}}

 // ---------- faces. One smooth field moves skin, lids, brows, lashes and hair
 // together: a lower nose bridge, fuller lids, broader cheekbones, softer brow.
 const woman=id=>WEAR[id].cut==='kimono'||!!WEAR[id].woman
 const bell=(v,c,w)=>Math.exp(-(((v-c)/w)**2))
 function face(x,y,z,id,name){
  if(y<1.45)return [x,y,z]
  const a=abs(x),front=smooth((z-.03)/.035),k=[1,4,9].includes(id)?1.5:.85+.3*sin(id*5.1),eye=bell(a,.031,.022)*bell(y,1.612,.019)*front
  let X=x,Y=y,Z=z
  Z-=front*(.0085*k*bell(a,0,.0105)*bell(y,1.612,.02)+.0055*k*bell(a,0,.014)*bell(y,1.578,.016)) // bridge and tip
  X*=1+front*(.13*bell(a,.012,.008)*bell(y,1.572,.011)) // wings of the nose
  Z+=.0028*eye // fuller lids, shallower sockets
  if(name!=='Iris')Y=mix(Y,1.6125+(Y-1.6125)*(woman(id)?.95:.82),bell(a,.031,.017)*bell(y,1.612,.0085)*front)
  Y+=.0025*front*bell(a,.024,.008)*bell(y,1.547,.008) // a kinder mouth
  Y+=front*bell(y,1.631,.009)*(.0035*(1-smooth((a-.012)/.02))-.0012*smooth((a-.036)/.02)) // level brows
  if(woman(id))X*=1-front*.055*bell(y,1.525,.028)
  Y+=.0022*front*smooth((a-.034)/.016)*bell(y,1.612,.012) // outer corners
  X*=1+.05*bell(y,1.58,.03)*smooth((a-.03)/.03) // cheekbones
  Z+=.003*front*bell(a,.047,.016)*bell(y,1.586,.018)
  Z-=.0022*front*bell(y,1.637,.01)*smooth(a/.02) // brow ridge
  if(name==='BrowFibers')Z+=.0016
  // Keep the corner of the lid behind the eyeball.
  if(name==='Iris')Z+=.0016*(1-smooth((a-.018)/.009));else if(name.startsWith('Resident'))Z-=.0026*bell(a,.0185,.0045)*bell(y,1.609,.0045)*front
  return [X,Y,Z]
 }
 function reshape(m,id){
  const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,skin=m.name.startsWith('Resident')&&n&&g.index
  let old;if(skin){const c=new T.BufferGeometry();c.setAttribute('position',p.clone());c.setIndex(g.index);c.computeVertexNormals();old=c.attributes.normal}
  for(let i=0;i<p.count;i++)p.setXYZ(i,...face(p.getX(i),p.getY(i),p.getZ(i),id,m.name))
  if(skin){const c=new T.BufferGeometry();c.setAttribute('position',p);c.setIndex(g.index);c.computeVertexNormals();const q=c.attributes.normal
   for(let i=0;i<p.count;i++){const x=n.getX(i)+q.getX(i)-old.getX(i),y=n.getY(i)+q.getY(i)-old.getY(i),z=n.getZ(i)+q.getZ(i)-old.getZ(i),d=hypot(x,y,z)||1;n.setXYZ(i,x/d,y/d,z/d)}}
 }
 // Leave out what the clothes and pinned hair cover, and the lower lashes.
 function trim(m,id){
  const p=m.geometry.attributes.position,q=m.geometry.index,w=WEAR[id],end=w.cut!=='samue'?.96:w.woman?1.03:1.06;let hide
  if(m.name.startsWith('Resident'))hide=i=>{const a=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);return y>end&&y<1.462&&(a>.098||y<1.3||z<-.03&&y<1.44)}
  else if(m.name==='Lashes')hide=i=>p.getY(i)<1.6085
  else if(m.name.endsWith('Fiber')){for(let i=0;i<p.count;i++){const y=p.getY(i),f=smooth((p.getZ(i)-.03)/.03);if(y<1.702&&f)p.setY(i,mix(y,1.702+(y-1.702)*.35,f))}return}
  if(!hide||!q)return
  const out=[];for(let i=0;i<q.count;i+=3){const t=[q.getX(i),q.getX(i+1),q.getX(i+2)];if(!t.every(hide))out.push(...t)}m.geometry.setIndex(out)}
 return {make,reshape,trim,woman,WEAR,portrait:[0,1,0,1,4,1,0,7,0,4]}
})()
