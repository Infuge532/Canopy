// Field props for Red Ridge. Everything here is static: each builder adds meshes
// to a group that is merged afterwards, and reports its collision through `wall`.
// Positions are world metres. `y` defaults to the ground under the prop.
const RidgeKit=(()=>{
 let M,fit
 function mats(){
  return M??={
   tent:surface('hessian_380',0x5d6546,.95),dark:std(0x1d2019,{roughness:1,side:T.DoubleSide}),
   drum:std(0x4a5a3c,{map:maps.rusty_corrugated_iron_diff_1k,roughness:.62,metalness:.25}),
   rust:std(0x8a4c2c,{map:maps.rusty_corrugated_iron_diff_1k,roughness:.8,metalness:.2}),
   bark:std(0x6d5a43,{map:maps.wooden_rough_planks_diff_1k,roughness:.97}),cut:std(0xb89462,{map:maps.wooden_rough_planks_diff_1k,roughness:.9}),
   rock:std(0x8c8e80,{map:maps.mossy_rock,normalMap:maps.mossy_rock_norm,roughness:.93}),
   ash:std(0x1c1a18,{roughness:1}),rope:std(0x8d7650,{roughness:1}),wire:std(0x6b6459,{roughness:.55,metalness:.6}),
   shirt:std(0x9b9c86,{map:fabric,roughness:.95,side:T.DoubleSide}),brass:std(0xb08a3e,{roughness:.35,metalness:.75}),
   paper:std(0xd9c79b,{roughness:.95}),glass:flat(0xffc070,{fog:false})
  }
 }
 // Deterministic variation, so every player's rocks and logs match.
 const h=n=>{const v=Math.sin(n*91.7+47.3)*43758.5453;return v-Math.floor(v)}
 function make(g,wall){
  const m=mats(),Y=(x,z)=>ground(x,z)
  const cyl=(mat,x,y,z,r,len,n=12,r2=r)=>mesh(g,new T.CylinderGeometry(r2,r,len,n),mat,x,y,z)
  // A pole between two points.
  const pole=(mat,a,b,r=.04)=>tube(g,mat,a,b,r)
  const spin=(o,a)=>{o.rotation.y=a;return o}
  const local=(x,z,a)=>(u,w)=>[x+u*cos(a)+w*sin(a),z-u*sin(a)+w*cos(a)]
  function tent(x,z,a,s=1){
   const y=Y(x,z),t=group(g,x,y,z);t.rotation.y=a;t.scale.setScalar(s)
   for(const k of [-1,1]){
    const o=mesh(t,new T.BoxGeometry(2.25,.035,3.7,6,1,6),m.tent,k*.75,.84,0),p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-.07*cos(p.getX(i)*1.4)*cos(p.getZ(i)*.85))
    o.geometry.computeVertexNormals();o.rotation.z=-k*.83
    for(const e of [-1.8,0,1.8])tube(t,m.rope,new V(k*1.45,.08,e),new V(k*2.1,-.05,e*1.12),.009)
   }
   tube(t,m.bark,new V(0,1.63,-2),new V(0,1.63,2),.04)
   for(const e of [-1.85,1.85])tube(t,m.bark,new V(0,-.1,e),new V(0,1.72,e),.04)
   const back=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1.5,0,0,1.5,0,0,0,1.6,0],3)).setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
   back.computeVertexNormals();mesh(t,back,m.dark,0,0,-1.78)
   mesh(t,new B.RoundedBoxGeometry(.72,.12,1.9,1,.05),burlap,-.5,.06,-.4);mesh(t,new B.RoundedBoxGeometry(.5,.14,.3,1,.06),m.shirt,-.5,.17,-1.15)
   wall(x,y+.75*s,z,2.5*s,1.5*s,3.5*s,a,'sand')
  }
  function drum(x,z,rusty=false,lying=false){
   const y=Y(x,z),mat=rusty?m.rust:m.drum
   const o=cyl(mat,x,y+(lying?.29:.44),z,.29,.88,16);if(lying)o.rotation.set(PI/2,0,h(x+z)*TAU,'ZYX')
   if(!lying)for(const k of [.16,.44,.72]){const r=mesh(g,new T.TorusGeometry(.295,.014,5,18).rotateX(PI/2),mat,x,y+k,z);r.castShadow=false}
   wall(x,y+(lying?.29:.44),z,.58,lying?.58:.88,lying?.86:.58,0,'metal')
  }
  function crate(x,z,a=0,s=1,lift=0){
   // The scan is a flat ammunition box. Fit it to the size of a supply crate.
   if(!fit){const v=new T.Box3().setFromObject(campProps.old_military_crate).getSize(new V());fit=[.98/v.x,.6/v.y,.68/v.z]}
   const y=Y(x,z)+lift,o=prop(g,'old_military_crate',x,y-.02,z,a,1);o.scale.set(fit[0]*s,fit[1]*s,fit[2]*s);wall(x,y+.29*s,z,.98*s,.6*s,.68*s,a)
  }
  // Crates with a second one on top, at a slightly different angle.
  function stack(x,z,a=0){crate(x,z,a,1);const [u,w]=local(x,z,a)(1.02,.05);crate(u,w,a+.12,.95);const [p,q]=local(x,z,a)(.45,.03);crate(p,q,a-.2,.86,.585)}
  function log(x,z,a,len=3,r=.2){
   const [u,w]=[len/2*cos(a),-len/2*sin(a)]
   const p=new V(x-u,Y(x-u,z-w)+r*.8,z-w),q=new V(x+u,Y(x+u,z+w)+r*.8,z+w)
   tube(g,m.bark,p,q,r,r*.86)
   const d=q.clone().sub(p).normalize()
   for(const [c,k] of [[p,-1],[q,1]]){const e=mesh(g,new T.CylinderGeometry(r*(k<0?.97:.83),r*(k<0?.97:.83),.02,12),m.cut,c.x,c.y,c.z);e.quaternion.setFromUnitVectors(upAxis,d);e.position.addScaledVector(d,k*.005)}
   // Broken branch stubs.
   for(let i=0;i<3;i++){const c=p.clone().lerp(q,.2+.28*i+.1*h(x+i)),t=h(z+i*3)*TAU;tube(g,m.bark,c,c.clone().add(new V(.35*cos(t),.28+.12*h(i+x),.35*sin(t))),.05,.018)}
   wall(x,(p.y+q.y)/2,z,len,r*2,r*1.9,a)
  }
  function rock(x,z,s=1,k=0,lift=0){
   const geo=new T.IcosahedronGeometry(1,3),p=geo.attributes.position
   const n=h(x*3.1+z*1.7+k)*9
   for(let i=0;i<p.count;i++){
    const v=new V().fromBufferAttribute(p,i),b=1+.2*sin(v.x*2.6+n)*cos(v.z*2.2-n)+.12*sin(v.y*5+n*2)+.06*sin(v.x*9+v.z*7+n)
    p.setXYZ(i,v.x*b,Math.max(-.55,v.y*b*.74),v.z*b*.88)
   }
   geo.computeVertexNormals()
   const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)*.45+p.getY(i)*.3,p.getZ(i)*.45+p.getY(i)*.3)
   const y=lift||Y(x,z),o=mesh(g,geo,m.rock,x,y+.34*s,z);o.scale.setScalar(s);o.rotation.y=n
   if(!lift)wall(x,y+.45*s,z,1.5*s,1.3*s,1.3*s,n,'stone')
  }
  // Crossed stakes strung with barbed wire.
  function wire(x,z,a,len=3.2){
   const L=local(x,z,a),n=Math.max(2,Math.round(len/1.5)),tops=[]
   for(let i=0;i<=n;i++){
    const u=-len/2+i*len/n,[px,pz]=L(u,0),y=Y(px,pz)
    for(const k of [-1,1]){const [ax,az]=L(u,k*.42),[bx,bz]=L(u,-k*.3);pole(m.bark,new V(ax,Y(ax,az)-.05,az),new V(bx,y+.98,bz),.036)}
    tops.push([u,y])
   }
   for(const [w,up] of [[0,.62],[.25,.9],[-.25,.9],[.32,.28],[-.32,.28]])for(let i=0;i<n;i++){
    const [u,y]=tops[i],[v,b]=tops[i+1];let last=null
    for(let k=0;k<=7;k++){const t=k/7,[px,pz]=L(mix(u,v,t),w+.05*sin(k*2.4+i)),q=new V(px,mix(y,b,t)+up-.07*sin(PI*t)+.02*cos(k*5),pz);if(last)tube(g,m.wire,last,q,.0055);last=q
     const s=mesh(g,new T.BoxGeometry(.07,.006,.006),m.wire,q.x,q.y,q.z);s.rotation.set(k*1.7,k*2.3,k);s.castShadow=false}
   }
   wall(x,Y(x,z)+.5,z,len,1,.5,a,'metal')
  }
  // A stool-high table with a map, mugs and a field telephone.
  function table(x,z,a){
   const y=Y(x,z),L=local(x,z,a)
   for(let i=0;i<5;i++){const [u,w]=L(0,-.32+i*.16);part(g,lumber,u,y+.76,w,1.7,.045,.15,a)}
   for(const u of [-.72,.72])for(const w of [-.3,.3]){const [p,q]=L(u,w);part(g,splitWood,p,y+.37,q,.07,.76,.07,a)}
   const [u,w]=L(-.3,0);spin(mesh(g,new T.BoxGeometry(.7,.006,.5),m.paper,u,y+.788,w),a+.08)
   for(const [k,t] of [[.35,.18],[.55,-.1]]){const [p,q]=L(k,t);cyl(m.drum,p,y+.83,q,.042,.09,10)}
   const [p,q]=L(.62,.16);spin(mesh(g,new B.RoundedBoxGeometry(.24,.2,.16,1,.03),blackMetal,p,y+.88,q),a-.3)
   wall(x,y+.4,z,1.7,.8,.8,a)
  }
  function bench(x,z,a){
   const y=Y(x,z),L=local(x,z,a);part(g,lumber,x,y+.43,z,1.6,.06,.3,a)
   for(const u of [-.6,.6]){const [p,q]=L(u,0);part(g,splitWood,p,y+.2,q,.09,.42,.26,a)}
   wall(x,y+.23,z,1.6,.46,.3,a)
  }
  function rack(x,z,a){
   const y=Y(x,z),r=group(g,x,y,z);r.rotation.y=a
   mesh(r,new T.BoxGeometry(1.7,.07,.1),splitWood,0,.95,0);mesh(r,new T.BoxGeometry(1.7,.06,.28),splitWood,0,.1,.12)
   for(const e of [-.82,.82])mesh(r,new T.BoxGeometry(.08,1.1,.08),splitWood,e,.52,0)
   for(let i=0;i<5;i++){
    const t=group(r,-.6+i*.3,.12,.16);t.rotation.x=-.17
    mesh(t,new T.BoxGeometry(.045,.36,.1),m.cut,0,.17,.02);mesh(t,new T.BoxGeometry(.038,.5,.055),m.bark,0,.56,0);mesh(t,new T.CylinderGeometry(.011,.011,.5,7),blackMetal,0,.99,-.005)
   }
   wall(x,y+.55,z,1.7,1.1,.4,a)
  }
  // A lantern on a post. The caller decides which ones carry a real light.
  function lantern(x,z,tall=1.9){
   const y=Y(x,z);pole(m.bark,new V(x,y-.1,z),new V(x,y+tall,z),.045);pole(m.bark,new V(x,y+tall-.06,z),new V(x+.42,y+tall-.02,z),.025)
   const o=campProps.wooden_lantern_01.clone();o.position.set(x+.38,y+tall-.5,z);o.scale.setScalar(.95);g.add(o)
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff9a3c,opacity:.2,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.position.set(x+.38,y+tall-.32,z);s.scale.setScalar(.95)
   wall(x,y+.8,z,.12,1.6,.12)
   return s
  }
  function laundry(x,z,a,len=4){
   const L=local(x,z,a),[p,q]=L(-len/2,0),[u,w]=L(len/2,0),A=new V(p,Y(p,q)+1.75,q),C=new V(u,Y(u,w)+1.75,w)
   for(const v of [A,C]){pole(m.bark,new V(v.x,v.y-1.85,v.z),v.clone().add(new V(0,.08,0)),.04);wall(v.x,v.y-.9,v.z,.1,1.8,.1)}
   const at=t=>A.clone().lerp(C,t).add(new V(0,-.2*sin(PI*t),0))
   for(let i=0;i<8;i++)tube(g,m.rope,at(i/8),at((i+1)/8),.008)
   for(let i=0;i<4;i++){const v=at(.17+i*.22),tall=.5+.25*h(i+x),o=mesh(g,new T.PlaneGeometry(.5,tall,4,4),i%2?m.shirt:m.tent,v.x,v.y-tall/2,v.z),c=o.geometry.attributes.position;for(let k=0;k<c.count;k++)c.setZ(k,.05*sin(c.getX(k)*9+i)*(.5-c.getY(k)));o.geometry.computeVertexNormals();o.rotation.y=a}
  }
  function spool(x,z,a=0){
   const y=Y(x,z)
   for(const k of [-.28,.28]){const [u,w]=local(x,z,a)(0,k),o=cyl(m.cut,u,y+.48,w,.48,.06,20);o.rotation.set(PI/2,a,0,'YXZ')}
   const o=cyl(blackMetal,x,y+.48,z,.3,.5,16);o.rotation.set(PI/2,a,0,'YXZ');wall(x,y+.48,z,.94,.96,.64,a)
  }
  function generator(x,z,a=0){
   const y=Y(x,z),r=group(g,x,y,z);r.rotation.y=a
   for(const k of [-.36,.36])mesh(r,new T.BoxGeometry(1.5,.1,.1),iron,0,.06,k)
   mesh(r,new B.RoundedBoxGeometry(.82,.62,.66,1,.05),m.drum,-.28,.44,0);mesh(r,new T.CylinderGeometry(.26,.26,.5,16).rotateZ(PI/2),blackMetal,.38,.42,0)
   for(let i=0;i<6;i++)mesh(r,new T.BoxGeometry(.02,.4,.5),blackMetal,-.6+i*.07,.46,.1)
   mesh(r,new T.CylinderGeometry(.035,.035,.6,8),m.rust,-.45,1,-.2);mesh(r,new T.CylinderGeometry(.13,.13,.42,14).rotateX(PI/2),m.rust,.05,.9,0)
   wall(x,y+.45,z,1.5,.9,.8,a,'metal')
  }
  function cart(x,z,a){
   const y=Y(x,z),r=group(g,x,y,z);r.rotation.set(0,a,.16,'YXZ')
   for(let i=0;i<6;i++)mesh(r,new T.BoxGeometry(1.9,.04,.17),lumber,0,.62,-.45+i*.18)
   for(const k of [-.52,.52]){mesh(r,new T.BoxGeometry(2.9,.07,.07),splitWood,.5,.55,k);mesh(r,new T.BoxGeometry(1.9,.26,.035),lumber,0,.77,k)}
   for(const k of [-.64,.64]){
    const w=group(r,-.1,.46,k);mesh(w,new T.TorusGeometry(.43,.035,6,24),m.bark);for(let i=0;i<6;i++){const s=mesh(w,new T.BoxGeometry(.84,.035,.035),splitWood);s.rotation.z=i*PI/6}
   }
   for(let i=0;i<3;i++)mesh(r,new B.RoundedBoxGeometry(.6,.24,.42,1,.1),burlap,-.5+i*.45,.77,.1*(i-1))
   wall(x,y+.5,z,2,1,1.3,a)
  }
  function woodpile(x,z,a){
   const L=local(x,z,a),y=Y(x,z)
   for(let r=0;r<3;r++)for(let i=0;i<6-r;i++){const [u,w]=L(-.55+i*.22+r*.11,0),o=cyl(i%3?m.bark:m.cut,u,y+.11+r*.19,w,.1,1+.1*h(i+r),8);o.rotation.set(PI/2,a,0,'YXZ')}
   wall(x,y+.3,z,1.4,.6,1,a)
  }
  function pit(x,z){
   const y=Y(x,z)
   for(let i=0;i<10;i++){const a=i*TAU/10;mesh(g,new T.DodecahedronGeometry(.15+.04*h(i)),m.rock,x+.56*cos(a),y+.06,z+.56*sin(a)).rotation.set(i,i*2,0)}
   cyl(m.ash,x,y+.02,z,.5,.04,16)
   for(let i=0;i<4;i++){const o=cyl(m.bark,x,y+.17,z,.055,.85,7);o.rotation.set(1.2,i*TAU/4,0,'YXZ')}
   for(const k of [-.72,.72])pole(m.bark,new V(x+k,y-.05,z),new V(x+k*.92,y+1.12,z),.03)
   pole(m.bark,new V(x-.8,y+1.08,z),new V(x+.8,y+1.08,z),.026);pole(m.wire,new V(x,y+1.07,z),new V(x,y+.84,z),.006)
   const pot=cyl(blackMetal,x,y+.72,z,.15,.24,14,.18);pot.castShadow=true
   wall(x,y+.25,z,1.1,.5,1.1,0,'stone')
  }
  function stretcher(x,z,a){
   const y=Y(x,z),L=local(x,z,a)
   for(const k of [-.28,.28]){const [p,q]=L(-1.1,k),[u,w]=L(1.1,k);pole(m.bark,new V(p,y+.16,q),new V(u,y+.16,w),.025)}
   spin(mesh(g,new T.BoxGeometry(1.75,.02,.54),m.shirt,x,y+.15,z),a)
  }
  function sign(x,z,a,text){
   const y=Y(x,z),r=group(g,x,y,z);r.rotation.y=a
   mesh(r,new T.BoxGeometry(.09,1.7,.09),splitWood,0,.8,0)
   const map=canvasTex(512,160,(p,w,k)=>{p.drawImage(maps.weathered_planks_diff_1k.image,0,0,w,k);p.fillStyle='#1b1208d8';p.font='bold 92px serif';p.textAlign='center';p.textBaseline='middle';p.fillText(text,w/2,k/2+5)})
   mesh(r,new T.BoxGeometry(1.15,.36,.045),std(0xb59a77,{map,roughness:.92}),0,1.45,.06);wall(x,y+.8,z,.12,1.6,.12)
  }
  return {tent,drum,crate,stack,log,rock,wire,table,bench,rack,lantern,laundry,spool,generator,cart,woodpile,pit,stretcher,sign,pole,cyl}
 }
 return {make,mats}
})()

// Ladders the player can climb. A ladder is a straight line between two points,
// so it can lean on a cliff. Walking pace, hands on the rungs, no weapon.
const Ladders=(()=>{
 const list=[],RUNG=.34
 function add(l){
  l.foot=l.foot.clone();l.head=l.head.clone();l.len=l.foot.distanceTo(l.head)
  l.dir=l.head.clone().sub(l.foot).divideScalar(l.len)
  l.heading=l.step.clone().sub(l.head).setY(0).normalize()
  list.push(l);return l
 }
 function clear(){list.length=0;if(traversal?.ladder)traversal=null}
 const on=()=>!!traversal?.ladder
 const free=()=>state==='play'&&player.hp>0&&!traversal&&!rolling&&!restingAt&&!collapse&&!carrying&&!reload&&!useFX&&!meleeFX&&!takedown
 // The nearest end in reach, and whether it is the top.
 function near(){
  if(!free())return null
  const p=player.root.position,f=new V(-sin(yaw),0,-cos(yaw))
  for(const l of list){
   if(abs(p.y-l.foot.y)<.9&&Math.hypot(p.x-l.foot.x,p.z-l.foot.z)<1.05&&f.dot(l.heading)>.2)return {l,top:false}
   if(abs(p.y-l.step.y)<.6&&Math.hypot(p.x-l.step.x,p.z-l.step.z)<(l.reach||1.1))return {l,top:true}
  }
  return null
 }
 const hint=()=>{
  if(on())return keyName('KeyW')+' up   /   '+keyName('KeyS')+' down   /   '+keyName('Space')+' let go'
  const n=near();return n?'['+keyName('KeyE')+'] '+(n.top?'Climb down':'Climb up'):''
 }
 function grab(){
  const n=near();if(!n)return false
  const {l,top}=n
  shoot=aim=false;inspection=0;up=0
  traversal={ladder:l,heading:l.heading,k:top?l.len-.3:.12,from:player.root.position.clone(),blend:0,off:0,turn:yaw}
  player.vel.set(0,0,0);noise(365,.098,.22);return true
 }
 function drop(){if(!on())return false;traversal=null;up=0;return true}
 function settle(p){player.root.position.copy(p);jump=0;up=0;stance=1;traversal=null;step=1.43;stepSound(p)}
 function advance(dt){
  const v=traversal,l=v.ladder,p=player.root.position
  if(player.hp<=0){traversal=null;return}
  player.vel.set(0,0,0);stance=1
  v.blend=Math.min(1,v.blend+dt*4.2)
  if(v.off){
   // Over the top: up the last rungs, then on to the platform.
   v.off=Math.min(1,v.off+dt*1.9)
   const a=l.head,b=l.step,rise=smooth(v.off/.55),go=smooth((v.off-.3)/.7)
   p.set(mix(a.x,b.x,go),mix(a.y,b.y,rise)+.05*sin(PI*v.off),mix(a.z,b.z,go))
   jump=Math.max(.001,p.y-stairY(p.x,p.z,p.y));up=0
   if(v.off===1)settle(l.step)
   return
  }
  const k=s=>+keys.has(s),want=k('KeyW')-k('KeyS')
  const was=Math.floor(v.k/RUNG)
  v.k=clamp(v.k+want*dt*(keys.has('ShiftLeft')?2.5:1.85)*v.blend,0,l.len)
  if(Math.floor(v.k/RUNG)!==was){noise(430+90*(was%2),.07,.07);tone(120,70,.05,.06,0,0,'triangle')}
  const q=l.foot.clone().addScaledVector(l.dir,v.k)
  p.lerpVectors(v.from,q,smooth(v.blend))
  jump=Math.max(.001,p.y-stairY(p.x,p.z,p.y));up=0
  if(v.k>=l.len&&want>0)v.off=.001
  if(v.k<=0&&want<0)settle(l.foot)
 }
 // Two hands, one rung apart, moving only when the climber does.
 function hands(){
  const v=traversal,l=v.ladder
  stowHands(1)
  const right=new V(-l.heading.z,0,l.heading.x)
  camera.updateMatrixWorld(true)
  const lens=Math.tan(handCam.fov*PI/360)/Math.tan(camera.fov*PI/360)
  for(const {side,palm,arm} of braceHands){
   const o=side>0?0:RUNG,c=v.k+1.42-o,two=RUNG*2,n=Math.floor(c/two),t=c/two-n
   const grip=(n+smooth((t-.62)/.38))*two+o
   const target=l.foot.clone().addScaledVector(l.dir,grip).addScaledVector(l.heading,.36).addScaledVector(right,.2*side)
   target.applyMatrix4(camera.matrixWorldInverse)
   const raw=-target.z
   if(raw<=.05){palm.visible=arm.visible=false;continue}
   target.multiplyScalar(clamp(raw,.3,.62)/raw);target.x*=lens;target.y*=lens
   palm.position.copy(target);palm.position.z+=.05*sin(PI*smooth((t-.62)/.38))
   palm.rotation.set(-.35-camera.rotation.x,side*.16,-.1*side,'YXZ')
   const w=palm.children[0].morphTargetInfluences;w[0]=1;w[1]=.35;w[2]=0
   palm.visible=arm.visible=target.y>-.75&&abs(target.x)<.95
   if(palm.visible)tether(arm,palm.position,new V(side*.38,-.5,-.02))
  }
 }
 return {add,clear,near,hint,grab,drop,advance,hands,get on(){return on()},get list(){return list}}
})()
