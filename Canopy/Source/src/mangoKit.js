// Things built for Mission 3: the plate press, bench punches, army trucks, charges
// and what people carry. Each builder returns its parts, so the mission can move them.
// Local axes: x is width, y is up and +z is the front.
const MangoKit=(()=>{
 let M
 const hash=n=>{const v=Math.sin(n*83.3+19.7)*43758.5453;return v-Math.floor(v)}
 function mats(){
  if(M)return M
  const iron_=maps.rusty_corrugated_iron_diff_1k,wood=maps.wooden_rough_planks_diff_1k
  return M={...RidgeKit.mats(),
   cast:std(0x39433f,{roughness:.52,metalness:.55}),oil:std(0x15181a,{roughness:.28,metalness:.7}),steel:std(0xaeb4b4,{roughness:.26,metalness:.9}),
   army:std(0x5c6340,{map:iron_,roughness:.68,metalness:.12}),armyDark:std(0x3c4229,{roughness:.82}),tyre:std(0x17171a,{roughness:.96}),
   canvas:surface('hessian_380',0x6c6d49,.96),plank:std(0x8a6d49,{map:wood,roughness:.95}),glass_:std(0x9fb8b4,{roughness:.08,metalness:.1,transparent:true,opacity:.34}),
   wicker:surface('hessian_380',0xb48a4c,.96),mango:std(0xe59a2f,{roughness:.55}),mangoRed:std(0xc9562b,{roughness:.55}),leaf:std(0x4e7a33,{roughness:.8,side:T.DoubleSide}),
   tnt:std(0x9b3022,{map:fabric,roughness:.9}),wire_:std(0x20201c,{roughness:.8}),char:std(0x14110e,{roughness:1}),lamp:flat(0xfff0c2,{fog:false}),
   red:flat(0xff2a14,{fog:false}),black:std(0x0d0d0f,{roughness:.6}),gold:std(0xc9a14a,{roughness:.35,metalness:.8}),page:null}
 }
 const at=(g,geo,m,x,y,z)=>{const o=mesh(g,geo,m,x,y,z);o.castShadow=o.receiveShadow=true;return o}
 const bx=(g,m,x,y,z,w,h,d,r=0)=>at(g,r?new B.RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 const cy=(g,m,x,y,z,r,len,n=16,r2=r)=>at(g,new T.CylinderGeometry(r2,r,len,n),m,x,y,z)
 const sprite=(g,color,size,x,y,z,opacity=.8)=>{const s=new T.Sprite(new T.SpriteMaterial({map:glow,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(size);s.position.set(x,y,z);g.add(s);return s}
 // A tray of punched brass plates.
 function plates(g,x,y,z,n=6,turn=0){
  const m=mats();for(let i=0;i<n;i++){const o=bx(g,m.brass,x+.012*(hash(i+x*9)-.5),y+.006+i*.009,z+.012*(hash(i*3+z)-.5),.21,.006,.12);o.rotation.y=turn+.12*(hash(i*7)-.5)}
 }
 // The big press: two columns, a crown, a flywheel on one side and a ram that
 // stamps a plate every turn. About two and a half metres tall.
 function press(parent,x,y,z,a){
  const m=mats(),root=group(parent,x,y,z);root.rotation.y=a
  const body=group(root)
  bx(body,m.cast,0,.09,0,1.9,.18,1.35,.03);bx(body,m.cast,0,.47,-.06,1.35,.62,.95,.05);bx(body,m.steel,0,.81,.02,1.15,.07,.86,.01)
  for(const s of [-1,1]){
   bx(body,m.cast,s*.55,1.5,-.12,.24,1.45,.5,.05);bx(body,m.cast,s*.55,.9,-.12,.36,.18,.62,.04)
   cy(body,m.steel,s*.28,1.45,.02,.045,1.25)
   for(const k of [-.3,.3])for(const h of [.2,1.05,2.1])cy(body,m.oil,s*.68,h,k*.6-.1,.035,.05,8).rotation.z=PI/2
  }
  bx(body,m.cast,0,2.28,-.12,1.62,.34,.66,.07);bx(body,m.cast,0,2.5,-.12,.9,.16,.5,.05)
  cy(body,m.oil,.1,2.28,-.12,.075,2.1).rotation.z=PI/2
  // Drive motor, belt guard, oil cups and a gauge.
  cy(body,m.cast,-.62,.42,-.62,.23,.5).rotation.z=PI/2;for(let i=0;i<5;i++)cy(body,m.oil,-.8+i*.09,.42,-.62,.245,.02).rotation.z=PI/2
  for(const s of [-.4,.4])cy(body,m.brass,s,2.62,-.05,.035,.12,10)
  const dial=cy(body,m.brass,.55,1.62,.15,.085,.04,20);dial.rotation.x=PI/2;const face=cy(body,m.paper,.55,1.62,.175,.07,.006,20);face.rotation.x=PI/2;const hand=bx(body,m.black,.565,1.645,.181,.008,.06,.004);hand.rotation.z=-.6
  bx(body,m.brass,0,2.29,.225,.62,.17,.012);for(let i=0;i<4;i++)bx(body,m.black,-.21+i*.14,2.29,.234,.075,.02,.004)
  plates(body,-.44,.845,.18,9,.1);plates(body,.42,.845,.2,14,-.12)
  stitch(body)
  const wheel=group(root,-1.05,2.28,-.12);wheel.userData.dynamic=true
  const rim=at(wheel,new T.TorusGeometry(.62,.07,10,40),m.cast,0,0,0);rim.rotation.y=PI/2
  for(let i=0;i<6;i++){const s=bx(wheel,m.cast,0,0,0,.05,1.18,.09);s.rotation.x=i*PI/6}
  cy(wheel,m.oil,0,0,0,.13,.2).rotation.z=PI/2;stitch(wheel)
  const ram=group(root,0,1.95,.02);ram.userData.dynamic=true
  bx(ram,m.steel,0,-.02,0,.78,.3,.4,.03);bx(ram,m.oil,0,-.3,0,.34,.26,.22,.02);bx(ram,m.steel,0,-.47,0,.24,.08,.14);stitch(ram)
  const lamp=sprite(root,0xffb765,.9,.3,1.95,.5,.35)
  return {root,body,wheel,ram,lamp,blown:false}
 }
 // Hand punch on a workbench, with a tray of plates and a candle.
 function bench(parent,x,z,a,k=0){
  const m=mats(),g=group(parent,x,stairY(x,z),z);g.rotation.y=a
  for(let i=0;i<4;i++)bx(g,m.plank,0,.76,-.3+i*.2,1.7,.05,.19)
  for(const s of [-.75,.75])for(const e of [-.28,.28])bx(g,m.bark,s,.37,e,.08,.74,.08)
  bx(g,m.cast,-.3,.83,-.05,.34,.09,.42,.02);bx(g,m.cast,-.3,1.05,-.2,.16,.44,.12,.03);bx(g,m.cast,-.3,1.24,-.06,.16,.12,.38,.03);cy(g,m.steel,-.3,1.06,.08,.03,.3,10)
  const lever=cy(g,m.oil,-.12,1.36,.1,.016,.5,8);lever.rotation.set(.5,0,-.9);at(g,new T.SphereGeometry(.035,10,8),m.tnt,.08,1.48,.21)
  plates(g,.2,.785,.1,8+k%3*3,.2);plates(g,.48,.785,-.1,4,-.1);bx(g,m.wicker,.55,.83,.2,.3,.1,.24,.02)
  cy(g,m.paper,.72,.83,-.2,.022,.1,8);g.updateMatrixWorld(true);stitch(g)
  const flame=sprite(g,0xffa648,.34,.72,.92,-.2,.7)
  return {g,flame}
 }
 // An army truck, canvas over the bed. The front is +z.
 function truck(parent){
  const m=mats(),root=group(parent),body=group(root),wheels=[]
  root.userData.dynamic=true
  for(const s of [-1,1])bx(body,m.armyDark,s*.42,.66,-.1,.12,.17,5.1)
  // Bonnet with side louvres, radiator, cab and a split windscreen.
  bx(body,m.army,0,1.09,1.84,1.08,.62,1.3,.12);bx(body,m.army,0,1.13,.86,1.78,.86,.92,.08);bx(body,m.armyDark,0,1.02,2.5,.86,.6,.05,.02)
  for(let i=0;i<8;i++)bx(body,m.black,-.33+i*.094,1.02,2.53,.03,.5,.02)
  for(const s of [-1,1])for(let i=0;i<7;i++)bx(body,m.armyDark,s*.545,1.13,1.42+i*.12,.014,.28,.035)
  for(const s of [-1,1]){bx(body,m.army,s*.82,1.86,.46,.09,.66,.1);bx(body,m.army,s*.82,1.86,1.24,.08,.66,.08);bx(body,m.armyDark,s*.86,1.18,.85,.05,.62,.72,.02)}
  bx(body,m.army,0,2.21,.84,1.8,.08,1.02,.03);bx(body,m.glass_,-.41,1.86,1.27,.74,.56,.015);bx(body,m.glass_,.41,1.86,1.27,.74,.56,.015);bx(body,m.army,0,1.86,1.27,.06,.6,.04);bx(body,m.armyDark,0,1.32,.5,1.5,.5,.12)
  bx(body,m.armyDark,0,.62,2.62,1.96,.17,.1,.02);cy(body,m.oil,.72,1.8,1.42,.02,.5,8);bx(body,m.oil,.93,1.98,1.44,.05,.2,.13,.02)
  for(const s of [-1,1]){const g=at(body,new T.TorusGeometry(.5,.09,6,14,PI),m.army,s*.86,.5,1.72);g.rotation.y=PI/2;bx(body,m.armyDark,s*.9,.56,.62,.3,.05,1)}
  // The bed, its hoops and a stretched canvas.
  for(let i=0;i<8;i++)bx(body,m.plank,-.87+i*.249,.86,-1.45,.23,.06,3.4)
  for(const s of [-1,1]){for(let i=0;i<3;i++)bx(body,m.plank,s*1.02,1.03+i*.22,-1.45,.05,.19,3.4);for(let i=0;i<4;i++)bx(body,m.armyDark,s*1.06,1.22,.05-i,.045,.82,.08)}
  const n=14,rows=9,pos=[],uv=[],idx=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const t=i/n*PI,z=.22-j*3.36/rows,sag=.035*Math.abs(sin(j*PI*3/rows));pos.push(1.08*cos(t)*(1-.4*sag),1.36+(1.02-sag)*sin(t)**.72,z);uv.push(i/n*3,j/rows*3)}
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const cover=new T.BufferGeometry();cover.setAttribute('position',new T.Float32BufferAttribute(pos,3));cover.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cover.setIndex(idx);cover.computeVertexNormals()
  const skin=m.canvas.clone();skin.side=T.DoubleSide;at(body,cover,skin,0,0,0)
  const front=new T.Shape();front.moveTo(-1.05,1.3);for(let i=0;i<=n;i++){const t=PI-i/n*PI;front.lineTo(1.05*cos(t),1.36+1*sin(t)**.72)}front.lineTo(1.05,1.3);at(body,new T.ShapeGeometry(front),skin,0,0,.2)
  // Lanterns on black, the mark these men wear.
  for(const s of [-1,1]){const d=cy(body,m.black,s*.895,1.2,.85,.17,.012,24);d.rotation.z=PI/2;const l=cy(body,m.gold,s*.905,1.2,.85,.07,.012,6);l.rotation.z=PI/2}
  bx(body,m.armyDark,-.95,.75,-.05,.24,.34,.6,.03);cy(body,m.tyre,0,.72,-3.3,.3,.18,20).rotation.x=PI/2
  stitch(body)
  for(const [x,z] of [[-.86,1.72],[.86,1.72],[-.86,-1.05],[.86,-1.05],[-.86,-2.1],[.86,-2.1]]){
   const w=group(root,x,.44,z);w.userData.dynamic=true;const t=at(w,new T.TorusGeometry(.32,.125,10,24),m.tyre,0,0,0);t.rotation.y=PI/2
   cy(w,m.armyDark,0,0,0,.24,.16,16).rotation.z=PI/2;for(let i=0;i<5;i++){const b=cy(w,m.steel,Math.sign(x)*.09,.12*cos(i*TAU/5),.12*sin(i*TAU/5),.022,.03,6);b.rotation.z=PI/2}
   stitch(w);wheels.push(w)
  }
  const heads=[],beams=[]
  const shaft=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{power:{value:0}},
   vertexShader:'varying float k;varying float e;void main(){k=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);e=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',
   fragmentShader:'uniform float power;varying float k;varying float e;void main(){gl_FragColor=vec4(1.,.9,.68,power*.2*pow(e,1.7)*k*k);}'})
  for(const s of [-1,1]){
   cy(root,m.armyDark,s*.62,1.12,2.44,.13,.14,16).rotation.x=PI/2;const l=cy(root,m.lamp,s*.62,1.12,2.52,.105,.02,16);l.rotation.x=PI/2
   heads.push(l,sprite(root,0xffdf9c,1.5,s*.62,1.12,2.6,0))
   const b=mesh(root,new T.CylinderGeometry(.1,1.7,15,20,1,true).translate(0,-7.5,0).rotateX(-PI/2),shaft,s*.62,1.12,2.55);b.rotation.x=.05;b.frustumCulled=false;beams.push(b)
  }
  const flame=campFlames(root);flame.scale.setScalar(2.6);flame.position.set(0,1.1,1.2);flame.visible=false
  const flame2=campFlames(root);flame2.scale.setScalar(3.2);flame2.position.set(.1,.95,-1.6);flame2.visible=false
  function light(k){for(const b of beams)b.visible=k>.01;shaft.uniforms.power.value=k;for(const [i,h] of heads.entries())if(i%2)h.material.opacity=.85*k;else h.visible=k>.01}
  let burnt=false,old=null
  function burn(on){
   if(on===burnt)return
   burnt=on;flame.visible=flame2.visible=on;light(on?0:1)
   if(on){old=body.children.map(o=>o.material);for(const o of body.children)o.material=m.char}else for(const [i,o] of body.children.entries())o.material=old[i]
   body.rotation.set(on?-.05:0,0,on?.09:0)
   for(const [i,w] of wheels.entries())w.rotation.z=on&&i%2?.5:0
  }
  light(1);root.visible=false
  return {root,body,wheels,light,burn,get burnt(){return burnt},s:0,speed:0,wall:null}
 }
 // The Bookkeeper's ledger, open, with columns of figures.
 function ledger(){
  const g=new T.Group(),m=mats()
  const page=left=>canvasTex(512,640,(p,w,h)=>{
   p.fillStyle='#e4d5ac';p.fillRect(0,0,w,h);p.strokeStyle='#7d6a4855';p.lineWidth=2;for(let i=0;i<17;i++){p.beginPath();p.moveTo(26,80+i*32);p.lineTo(w-26,80+i*32);p.stroke()}
   p.fillStyle='#1d160d';p.textAlign='left'
   if(left){p.font='bold 34px Georgia';p.fillText('MACHINES',40,60);p.font='27px Georgia';for(let i=0;i<9;i++)p.fillText((i+1)+'.   '+['Cage','Ridge','Crossing','Creek','Temple','Mill','Quarry','Harbour','Tower'][i],44,106+i*56);p.strokeStyle='#7c1d14';p.lineWidth=5;for(const i of [0,1]){p.beginPath();p.moveTo(40,98+i*56);p.lineTo(250,96+i*56);p.stroke()}}
   else{p.font='bold 34px Georgia';p.fillText('ENEMY UNIT',40,60);for(let i=0;i<6;i++){p.fillStyle='#1d160d';p.fillRect(60+i*62,150,9,92)}p.font='bold 60px Georgia';p.fillText('6',430,224);p.font='27px Georgia';for(let i=0;i<8;i++)p.fillText(String(41+i*3)+'     '+String(118+i*17)+'     '+(i%2?'dark':'noon'),58,320+i*36)}
  })
  for(const s of [-1,1]){const o=mesh(g,new T.BoxGeometry(.24,.014,.31),[m.page_??=std(0xe4d5ac,{roughness:.95}),m.page_,std(0xffffff,{map:page(s<0),roughness:.95}),m.page_,m.page_,m.page_],s*.123,.014,0);o.rotation.z=s*.05;o.receiveShadow=true}
  bx(g,std(0x4a1a14,{roughness:.8}),0,.004,0,.52,.008,.335);return g
 }
 // Beads on rods. He is never without it.
 function abacus(){
  const g=new T.Group(),m=mats();for(const y of [-.07,.02,.07])bx(g,m.bark,0,y,0,.34,.014,.024);for(const x of [-.17,.17])bx(g,m.bark,x,0,0,.014,.15,.024)
  for(let i=0;i<11;i++){const x=-.145+i*.029;cy(g,m.steel,x,0,0,.0025,.14,5);for(let j=0;j<5;j++)cy(g,j?m.black:m.tnt,x,j?-.055+j*.013+.018*(hash(i*5)>.5):.045,0,.0125,.011,8,.006)}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g
 }
 // Bound sticks of explosive with a cap. The light blinks once it is armed.
 function charge(parent){
  const m=mats(),g=group(parent)
  for(const [x,y] of [[-.07,.06],[0,.06],[.07,.06],[-.035,.12],[.035,.12]])cy(g,m.tnt,x,y,0,.034,.34,10).rotation.x=PI/2
  for(const z of [-.1,.1])bx(g,m.black,0,.09,z,.24,.13,.025);cy(g,m.wire_,.02,.18,.06,.008,.16,6);bx(g,m.gold,0,.165,-.02,.05,.03,.05)
  const light=sprite(g,0xff3a20,.42,0,.21,0,0);g.visible=false;return {g,light}
 }
 function plunger(parent,x,z,a){
  const m=mats(),g=group(parent,x,stairY(x,z),z);g.rotation.y=a
  bx(g,m.bark,0,.17,0,.32,.34,.26,.02);bx(g,m.gold,0,.35,0,.33,.02,.27);for(const s of [-.08,.08])cy(g,m.gold,s,.37,.09,.016,.05,8)
  const rod=group(g,0,.36,0);cy(rod,m.steel,0,.13,0,.014,.3,8);cy(rod,m.bark,0,.28,0,.022,.3,10).rotation.z=PI/2
  g.visible=false;return {g,rod}
 }
 // A flat harvest basket. `n` mangoes, or brass plates when `metal` is set.
 function basket(n=9,metal=false,r=.24){
  const g=new T.Group(),m=mats(),shell=new T.LatheGeometry([[0,0],[r*.72,0],[r*.94,.1],[r,.17],[r*.95,.17],[r*.88,.1],[r*.68,.02],[0,.02]].map(p=>new T.Vector2(...p)),20)
  at(g,shell,m.wicker,0,0,0);at(g,new T.TorusGeometry(r*.98,.013,6,24).rotateX(PI/2),m.bark,0,.17,0)
  if(metal){plates(g,-.06,.07,0,10,.3);plates(g,.07,.07,.05,8,-.5);plates(g,.02,.13,-.05,5,1.2)}
  else for(let i=0;i<n;i++){const a=i*2.4,q=r*.62*Math.sqrt((i%7)/7),o=at(g,new T.SphereGeometry(.058,12,10),i%4?m.mango:m.mangoRed,q*cos(a),.13+(i>6?.07:0),q*sin(a));o.scale.set(.86,1.18,.8);o.rotation.set(i,i*2,0)}
  stitch(g);return g
 }
 // A sash in black with a gold lantern, hung from poles and walls.
 function banner(parent,x,y,z,a){
  const map=canvasTex(256,512,(p,w,h)=>{p.fillStyle='#14110f';p.fillRect(0,0,w,h);p.fillStyle='#c9a14a';p.fillRect(18,0,6,h);p.fillRect(w-24,0,6,h);p.save();p.translate(w/2,h*.42);p.beginPath();p.ellipse(0,0,58,78,0,0,TAU);p.lineWidth=11;p.strokeStyle='#c9a14a';p.stroke();for(const k of [-40,0,40]){p.beginPath();p.moveTo(-52,k);p.lineTo(52,k);p.lineWidth=6;p.stroke()}p.fillRect(-26,-98,52,13);p.fillRect(-26,85,52,13);p.fillRect(-4,-130,8,34);p.restore()})
  const o=mesh(parent,new T.PlaneGeometry(.72,1.45,6,10),std(0xffffff,{map,roughness:.95,side:T.DoubleSide}),x,y,z),q=o.geometry.attributes.position
  for(let i=0;i<q.count;i++)q.setZ(i,.05*sin(q.getX(i)*7)*(1-(q.getY(i)+.72)/1.5));o.geometry.computeVertexNormals();o.rotation.y=a;o.castShadow=true;return o
 }
 return {mats,press,bench,truck,ledger,abacus,charge,plunger,basket,banner,plates,sprite}
})()
