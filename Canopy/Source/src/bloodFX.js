// Escalating hit, wound and blood presentation for every humanoid that uses
// the shared CharacterCore. Everything here is local presentation: it never
// changes damage, health, AI choices, network state or the score. The one
// physical effect is a small shove along the shot, like the existing flinch.
// Settings > Impact effects scales it: Clean keeps only the body reactions,
// Cinematic adds darker damp stains and heavier sprays, Graphic adds red wet
// stains, drip trails, ground splats and spatter on walls and trees.
const bleedRange=30,stainSlots=6
const fxr=(a,b)=>a+(b-a)*Math.random() // keeps the seeded world random untouched

// Blood as it lands: hundreds of drops, each adding a little depth, so that near
// ones run together into one ragged wet shape and far ones stay fine specks.
// Thin blood is red and lets the wall through; deep blood is nearly black.
// `streak` throws it along +x. Returns the picture and its raised wet edge.
function splatTexture(streak,seed){
 const N=512,F=new Float32Array(N*N)
 let s=seed;const r=(a=0,b=1)=>a+(b-a)*((s=(s*16807)%2147483647)/2147483647)
 const drop=(x,y,rx,ry,a,deep=1)=>{
  const c=cos(a),q=sin(a),R=Math.ceil(max(rx,ry)*1.4)+1,p1=r(0,TAU),p2=r(0,TAU),wob=min(1,rx/9)
  for(let j=max(0,y-R|0);j<=min(N-1,y+R);j++)for(let i=max(0,x-R|0);i<=min(N-1,x+R);i++){
   const u=((i-x)*c+(j-y)*q)/rx,v=((j-y)*c-(i-x)*q)/ry,d=hypot(u,v)
   if(d>1.4)continue
   const g=Math.atan2(v,u),e=d/(1+wob*(.13*sin(3*g+p1)+.09*sin(5*g+p2)+.05*sin(11*g+p1)))
   if(e<1)F[j*N+i]+=(1-e*e)**1.4*deep
  }
 }
 const cx=streak?N*.36:N/2,cy=N/2
 if(streak){
  for(let i=0;i<34;i++){const a=r(0,TAU),d=46*r()**.8;drop(cx+cos(a)*d*1.25,cy+sin(a)*d,r(5,20),r(5,17),r(0,PI),r(.35,.8))}
  // Thrown forward in a fan: long thin marks near, round specks far out.
  for(let i=0;i<620;i++){const a=(r()+r()+r()-1.5)*1.15,d=34+270*r()**1.5,big=r()**5,w=(.8+7*big)*(1-.35*d/300);drop(cx+cos(a)*d,cy+sin(a)*d,w*(1+r(.2,2.6)*(1-.6*d/300)),w,a,r(.4,1))}
  for(let i=0;i<340;i++){const a=r(0,TAU),d=20+150*r()**.8,w=r(.7,1.9);drop(cx+cos(a)*d,cy+sin(a)*d,w,w,0,r(.4,.8))}
 }else{
  let x=cx,y=cy;for(let i=0;i<15;i++){const w=r(17,46);drop(x,y,w,w*r(.7,1),r(0,PI),r(.4,.8));x=mix(x,cx,.35)+r(-36,36);y=mix(y,cy,.35)+r(-36,36)}
  for(let i=0;i<230;i++){const a=r(0,TAU),d=58+175*r()**1.7,w=1+9*r()**5;drop(cx+cos(a)*d,cy+sin(a)*d,w*r(1,1.7),w,a,r(.4,1))}
 }
 const paint=fn=>{const e=document.createElement('canvas');e.width=e.height=N;const g=e.getContext('2d'),I=g.createImageData(N,N);fn(I.data);g.putImageData(I,0,0);const m=new T.CanvasTexture(e);m.anisotropy=8;return m}
 const wet=(i,j)=>min(1,F[clamp(j,0,N-1)*N+clamp(i,0,N-1)]*1.6)
 const map=paint(D=>{for(let k=0;k<N*N;k++){const f=F[k],e=clamp((f-.03)/.2),deep=smooth(clamp((f-.1)/.95));D[k*4]=mix(76,23,deep);D[k*4+1]=mix(6,2,deep);D[k*4+2]=mix(4,1.5,deep);D[k*4+3]=255*e*e*(3-2*e)*mix(.8,.97,deep)}})
 map.colorSpace=T.SRGBColorSpace
 map.userData.normal=paint(D=>{for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4,x=(wet(i-1,j)-wet(i+1,j))*1.5,y=(wet(i,j+1)-wet(i,j-1))*1.5,l=hypot(x,y,1);D[k]=127.5+127.5*x/l;D[k+1]=127.5+127.5*y/l;D[k+2]=127.5+127.5/l;D[k+3]=255}})
 return map
}
const splatMaps=[splatTexture(0,7919),splatTexture(1,1299709),splatTexture(1,15485863)]

// Ground splats are one instanced draw. Old marks darken as they dry and are
// recycled after two minutes. Spatter on structures uses a few separate decals.
const groundSplats=(()=>{
 const geo=new T.PlaneGeometry(1,1);geo.rotateX(-PI/2)
 const mat=std(0xffffff,{map:splatMaps[0],normalMap:splatMaps[0].userData.normal,transparent:true,depthWrite:false,roughness:.34,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
 Radiance.light(mat)
 const m=new T.InstancedMesh(geo,mat,240),o=new T.Object3D(),tint=new T.Color()
 m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=2
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 m.setColorAt(0,tint.setRGB(1,1,1))
 scene.add(m)
 const marks=[];let cursor=0
 function add(x,z,size){
  const y=solidY(x,z)
  if(y<.035){if(camera.position.distanceToSquared(new V(x,y,z))<200)splash(x,z,.25);return}
  const i=cursor++%240,mark=marks[i]??(marks[i]={})
  // Tilt to the local slope so splats lie on the ground rather than cut into it.
  const e=.12,nx=solidY(x-e,z)-solidY(x+e,z),nz=solidY(x,z-e)-solidY(x,z+e)
  Object.assign(mark,{x,y:y+.006,z,size,born:elapsed,spin:fxr(0,TAU),n:new V(nx,2*e,nz).normalize()})
  write(i,mark,0);m.count=min(240,max(m.count,i+1))
 }
 function write(i,k,age){
  o.position.set(k.x,k.y,k.z);o.quaternion.setFromUnitVectors(upAxis,k.n);o.rotateY(k.spin)
  const fade=1-smooth((age-100)/20),spread=k.size*(.55+.45*smooth(age/.4))
  o.scale.set(spread*fade,1,spread*fade*.86);o.updateMatrix();m.setMatrixAt(i,o.matrix)
  const dry=smooth(age/45);m.setColorAt(i,tint.setRGB(1-.42*dry,1-.5*dry,1-.5*dry))
 }
 let clock=0
 function tick(dt){
  if(!m.count||(clock+=dt)<.1)return
  for(let i=0;i<m.count;i++){const k=marks[i];if(k)write(i,k,elapsed-k.born)}
  m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;clock=0
 }
 function clear(){m.count=0;cursor=0;marks.length=0}
 return {add,tick,clear,mesh:m}
})()
const wallSplats=[]
let wallCursor=0
function wallMark(i){
 let s=wallSplats[i]
 if(!s){
  const material=std(0xffffff,{map:splatMaps[1],normalMap:splatMaps[1].userData.normal,transparent:true,depthWrite:false,roughness:.34,
   polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4,side:T.DoubleSide})
  s=wallSplats[i]={mesh:mesh(scene,new T.PlaneGeometry(1,1),Radiance.light(material))}
  s.mesh.renderOrder=3;s.mesh.receiveShadow=true;s.mesh.visible=false
 }
 return s
}
function wallSplat(contact,point,dir,size){
 const i=wallCursor++%40,s=wallMark(i)
 const o=s.mesh,n=contact.n
 o.material.map=splatMaps[1+(i&1)];o.material.normalMap=o.material.map.userData.normal
 o.position.copy(point).addScaledVector(n,.004)
 o.quaternion.setFromUnitVectors(new V(0,0,1),n)
 // On a wall the drawn drips point down. The streak then runs the way the
 // shot was travelling, mirrored if needed. Flat surfaces get a random turn.
 const inv=o.quaternion.clone().invert()
 const down=new V(0,-1,0).addScaledVector(n,n.y)
 let mirror=1
 if(down.lengthSq()>.05){
  const local=down.normalize().applyQuaternion(inv)
  o.rotateZ(Math.atan2(local.y,local.x)+PI/2)
  const along=dir.clone().applyQuaternion(o.quaternion.clone().invert())
  if(along.x<0)mirror=-1
 }else o.rotateZ(fxr(0,TAU))
 o.scale.set(size*1.9*mirror,size*1.9,1)
 o.visible=true;o.material.opacity=0;s.born=elapsed;s.live=true
 WallBlood.drip(point,n,size)
}
function tickWallSplats(){
 for(const s of wallSplats)if(s.live){
  const age=elapsed-s.born
  if(age>90){s.live=s.mesh.visible=false;continue}
  s.mesh.material.opacity=.95*smooth(age/.08)*(1-smooth((age-75)/15))
  s.mesh.material.color.setScalar(1-.4*smooth(age/50))
 }
}

// Fling one droplet through the shared instanced pool in contactFX.js.
function bloodDrop(p,v,size){
 const o=drops[dropIndex%dropCap]??(drops[dropIndex%dropCap]={p:new V(),v:new V()})
 dropIndex++;o.live=true;o.p.copy(p);o.v.copy(v);o.age=0;o.size=size
}

// Per-character state. It is rebuilt from a.wounds, so remote players see the
// same stains after the shared condition sync restores the bullet holes.
function bleedState(a){
 return a.bleed??={hits:0,stains:[],stagger:null,clutch:null,buckle:null,drip:0,pooled:0,wet:1,clutchMix:0,low:0,weak:0,exits:[],by:null}
}
function clearBleeding(a){
 for(const m of a.bleed?.exits||[]){m.obj.removeFromParent();if(m.throat)m.obj.geometry.dispose()}
 a.throatCut=null
 a.bleed=null
 const fx=a.clothFX
 if(fx?.woundState){fx.woundState.value.set(0,0);for(const w of fx.wounds.value)w.set(0,0,0,0)}
}
function woundRest(m){
 // Rest (bind) coordinates of the hit triangle, which the cloth shader also
 // sees as `position`. The stain then follows every pose and the ragdoll.
 const pos=m.o.geometry.attributes.position,out=new V(),v=new V()
 m.f.forEach((id,i)=>out.addScaledVector(v.fromBufferAttribute(pos,id),[m.w.x,m.w.y,m.w.z][i]))
 return out
}
function woundWorld(a,i,normal){
 const m=a.wounds?.[i]
 if(!m)return null
 const n=new V(),p=skinPoint(m,n)
 if(!Number.isFinite(p.x))return null
 // Triangle winding varies between garments, so point the normal outward.
 if(n.dot(p.clone().sub(a.chest?.getWorldPosition(new V())??a.root.position))<0)n.negate()
 if(normal)normal.copy(n)
 return p
}

// Graphic wound: a small dark hole, raw at the rim, with torn thread round it and
// a wet soak that fades out. It is small enough to lie on a curved body: blood
// that runs down from it is drawn in the cloth itself (bloodStainGLSL).
const woundTexture=canvasTex(256,256,(c,w)=>{
 let s=90001;const r=(a=0,b=1)=>a+(b-a)*((s=(s*16807)%2147483647)/2147483647),m=128
 const ragged=(R,wob,n=40)=>{const p=r(0,TAU),q=r(0,TAU);c.beginPath();for(let i=0;i<=n;i++){const a=i*TAU/n,d=R*(1+wob*(.5*sin(3*a+p)+.35*sin(7*a+q)+.3*r(-1,1)));c.lineTo(m+cos(a)*d,m+sin(a)*d*.93)}c.closePath()}
 const soak=c.createRadialGradient(m,m,18,m,m,122)
 soak.addColorStop(0,'#2c0303fa');soak.addColorStop(.4,'#3a0504e0');soak.addColorStop(.72,'#40060578');soak.addColorStop(1,'#40060500')
 c.fillStyle=soak;c.fillRect(0,0,w,w)
 for(let i=0;i<70;i++){const a=r(0,TAU),d=r(55,118),q=r(.8,3.4);c.fillStyle=`rgba(52,5,4,${r(.3,.8)})`;c.beginPath();c.ellipse(m+cos(a)*d,m+sin(a)*d,q*r(1,1.8),q,a,0,TAU);c.fill()}
 for(let i=0;i<46;i++){const a=r(0,TAU),d=r(24,32),l=r(6,20),b=a+r(-.5,.5);c.strokeStyle=i%3?'#170605d8':'#5d2f1fb0';c.lineWidth=r(1,2.4);c.beginPath();c.moveTo(m+cos(a)*d,m+sin(a)*d);c.lineTo(m+cos(a)*d+cos(b)*l,m+sin(a)*d+sin(b)*l);c.stroke()}
 ragged(33,.2);c.fillStyle='#4d0806';c.fill()
 ragged(27,.24);c.fillStyle='#7c1410';c.fill()
 ragged(22,.26);c.fillStyle='#380505';c.fill()
 ragged(16,.24);c.fillStyle='#070101';c.fill()
 c.strokeStyle='#e8a09a40';c.lineWidth=2;c.beginPath();c.ellipse(m,m,25,23,0,PI*1.15,PI*1.6);c.stroke()
})
const woundMaterial=new T.MeshStandardMaterial({map:woundTexture,transparent:true,alphaTest:.02,depthWrite:false,side:T.DoubleSide,
 roughness:.3,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})
Radiance.light(woundMaterial)
const woundPatch=new T.PlaneGeometry(.074,.074)
// A cut throat: a long gaping slit, raw at the edges and dark inside, with
// blood pouring over the lower lip. The patch is curved around the neck and
// built column by column, so the cut can open it from one side to the other.
const throatTexture=canvasTex(256,320,c=>{
 // Ragged edges, so the cut reads as torn skin and not a drawn shape.
 const cy=70,lens=(grow,up,down)=>{
  const edge=(x,k)=>Math.sin(x*.71+k)*1.8+Math.sin(x*1.93+k*2)*1.1+Math.sin(x*.23+k)*1.4
  c.beginPath();c.moveTo(12-grow,cy+2)
  for(let x=16;x<=240;x+=4){const u=(x-12)/232,w=Math.sin(Math.PI*u)**.75;c.lineTo(x,cy-(up+grow)*w+edge(x,1)*w)}
  c.lineTo(244+grow,cy-2)
  for(let x=240;x>=16;x-=4){const u=(x-12)/232,w=Math.sin(Math.PI*u)**.75;c.lineTo(x,cy+(down+grow)*w+edge(x,4)*w*1.3)}
  c.closePath()
 }
 // Wet film around the cut.
 const film=c.createRadialGradient(128,cy+10,8,128,cy+10,128)
 film.addColorStop(0,'#5a0408f0');film.addColorStop(.55,'#4a0306c0');film.addColorStop(1,'#3a020500')
 c.fillStyle=film;c.save();c.scale(1,.42);c.beginPath();c.arc(128,(cy+12)/.42,128,0,Math.PI*2);c.fill();c.restore()
 // Runs down the neck and chest from the lower lip.
 for(let k=0;k<18;k++){
  const x=26+k*11.8+Math.sin(k*7.3)*5,len=90+((k*61)%150),wd=2.5+((k*5)%5),y0=cy+8+Math.abs(x-128)*-.06+12
  const g=c.createLinearGradient(0,y0,0,y0+len)
  g.addColorStop(0,'#600409f4');g.addColorStop(.75,'#45030ad0');g.addColorStop(1,'#45030a00')
  c.fillStyle=g;c.beginPath();c.moveTo(x-wd,y0);c.lineTo(x+wd,y0);c.lineTo(x+wd*.55,y0+len);c.lineTo(x-wd*.55,y0+len);c.fill()
  c.beginPath();c.ellipse(x,y0+len-6,wd*.9,wd*1.4,0,0,Math.PI*2);c.fillStyle='#45030aa0';c.fill()
 }
 // Raw edges, muscle, then the dark open cut.
 lens(2,24,34);c.fillStyle='#4c0a12';c.fill()
 lens(0,23,32);c.fillStyle='#360609';c.fill()
 lens(-3,21,29);c.fillStyle='#2a0407';c.fill()
 c.save();lens(-2,18,26);c.clip()
 for(let j=0;j<22;j++){
  const y=cy-16+j*2,x=30+((j*37)%60)
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(128,y+(j%2?3:-3),226-((j*29)%60),y)
  c.strokeStyle=j%3?'#8a1a2460':'#b0404a50';c.lineWidth=1.2;c.stroke()
 }
 c.restore()
 lens(-6,18,25);c.fillStyle='#110203';c.fill()
 lens(-14,14,19);c.fillStyle='#030000';c.fill()
 // Pale cartilage showing deep in the middle.
 for(let j=0;j<4;j++){c.beginPath();c.ellipse(128,cy+3,22-j*3,4+j*.6,0,.15,Math.PI-.15);c.strokeStyle='#cfa49c'+(j?'50':'80');c.lineWidth=1.6;c.stroke()}
 // Blood brimming over the lower lip, and a wet shine on the upper one.
 c.beginPath();c.moveTo(30,cy+12);c.bezierCurveTo(80,cy+40,176,cy+40,226,cy+12);c.strokeStyle='#4a0306e0';c.lineWidth=7;c.stroke()
 c.beginPath();c.moveTo(48,cy-12);c.bezierCurveTo(90,cy-26,166,cy-26,208,cy-12);c.strokeStyle='#ffb0b048';c.lineWidth=2.4;c.stroke()
})
const throatMaterial=woundMaterial.clone();throatMaterial.map=throatTexture
const throatColumns=24,throatRows=8
const throatPatch=(()=>{
 const W=.17,H=.2,top=.044,R=.12,pos=[],uv=[],index=[]
 for(let i=0;i<=throatColumns;i++){
  const u=i/throatColumns,a=(u-.5)*W/R
  for(let j=0;j<=throatRows;j++){const v=j/throatRows;pos.push(R*Math.sin(a),top-v*H,R*Math.cos(a)-R);uv.push(u,1-v)}
 }
 // Columns run from +x, the victim's left, to -x, the way the blade travels.
 for(let i=throatColumns-1;i>=0;i--)for(let j=0;j<throatRows;j++){
  const a=i*(throatRows+1)+j,b=a+throatRows+1;index.push(a,b,a+1,b,b+1,a+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 return g
})()
const twistQ=new T.Quaternion(),downV=new V(),nowDown=new V(),crossV=new V()
function woundLook(m,n,inv,exit){
 const gore=(prefs.effects|0)>1
 if(m.throat){
  if(m.obj.material!==throatMaterial){m.obj.geometry=throatPatch.clone();m.obj.material=throatMaterial;m.obj.scale.setScalar(1)}
  m.obj.geometry.setDrawRange(0,Math.ceil(throatColumns*clamp(m.reveal??1))*throatRows*6)
 }else{
  if(m.gore!==gore){
   m.gore=gore
   m.obj.geometry=gore?woundPatch:fabricPatch;m.obj.material=gore?woundMaterial:markClothMaterial
  }
  if(!gore)return
  m.obj.scale.setScalar((exit?1.55:1.1)*(m.part===3?1.2:1))
 }
 // Turn the plane about its normal so the blood runs toward the ground.
 downV.set(0,-1,0).applyQuaternion(inv)
 downV.addScaledVector(n,-downV.dot(n))
 if(downV.lengthSq()<1e-4)return
 downV.normalize()
 nowDown.set(0,-1,0).applyQuaternion(m.obj.quaternion)
 const angle=Math.atan2(crossV.crossVectors(nowDown,downV).dot(n),nowDown.dot(downV))
 m.obj.quaternion.premultiply(twistQ.setFromAxisAngle(n,angle))
}
// Exit wounds, where the round came out the far side. Local only.
function addExit(a,point,dir){
 const b=a.bleed
 if(!b||(b.exits??=[]).length>=6||!a.skin)return
 a.root.updateMatrixWorld(true)
 const ray=new T.Raycaster(point.clone().addScaledVector(dir,.9),dir.clone().negate(),0,.88)
 const hit=ray.intersectObjects(clothMeshes(a).filter(o=>o.visible),false)[0]
 if(!hit||hit.point.distanceTo(point)<.06)return
 const {object,faceIndex,face}=hit
 const verts=[face.a,face.b,face.c].map(i=>object.localToWorld(object.getVertexPosition(i,new V())))
 const uv=T.Triangle.getBarycoord(hit.point,...verts,new V())
 const anchor=uv&&decodeAnchor(a,[object.name,faceIndex,+uv.x.toFixed(5),+uv.y.toFixed(5)])
 if(!anchor)return
 const obj=mesh(a.root,woundPatch,woundMaterial)
 obj.renderOrder=2;obj.visible=false
 b.exits.push({...anchor,obj,gore:true,exit:true})
}
function followExits(a,inv){
 const list=a.bleed?.exits
 if(!list?.length)return
 const show=(prefs.effects|0)>1
 for(const m of list){
  m.obj.visible=(m.exit?show:true)&&m.o.visible&&!(show&&(cutHas(a.cut,m.part)||a.broken&&m.part===3))
  if(!m.obj.visible)continue
  const n=new V(),v=skinPoint(m,n)
  if(n.dot(v.clone().sub(a.chest?.getWorldPosition(new V())??a.root.position))<0)n.negate()
  m.obj.position.copy(a.root.worldToLocal(v.addScaledVector(n,.0024)))
  m.obj.quaternion.setFromUnitVectors(new V(0,0,1),n.applyQuaternion(inv))
  woundLook(m,n,inv,m.exit)
 }
}
// Every bleeding hole: bullet holes first, then exits. Six shader slots.
function woundSources(a){
 return [...(a.wounds||[]),...(a.bleed?.exits||[])].slice(0,stainSlots)
}
function sourceWorld(a,m,normal){
 const n=new V(),p=skinPoint(m,n)
 if(!Number.isFinite(p.x))return null
 if(n.dot(p.clone().sub(a.chest?.getWorldPosition(new V())??a.root.position))<0)n.negate()
 if(normal)normal.copy(n)
 return p
}

// A head shot that kills: the same head wound as a shot to a fallen body,
// with a heavier burst, pieces and spatter thrown out along the shot.
function headBurst(a,dir,at){
 const mode=prefs.effects|0
 if(!mode||!at||camera.position.distanceToSquared(at)>bleedRange*bleedRange)return
 dir=dir.clone().normalize()
 const full=mode>1,n=full?80:24
 for(let i=0;i<n;i++){
  const v=dir.clone().multiplyScalar(fxr(1.4,7.5))
  v.x+=fxr(-1.7,1.7);v.y+=fxr(.2,2.8);v.z+=fxr(-1.7,1.7)
  bloodDrop(at.clone().add(new V(fxr(-.05,.05),fxr(-.03,.06),fxr(-.05,.05))),v,fxr(.004,full?.017:.009))
 }
 if(!full)return
 contactSpray(at,true)
 for(let i=0;i<16;i++){
  const v=dir.clone().multiplyScalar(fxr(1,4.8));v.x+=fxr(-1.5,1.5);v.y+=fxr(.6,3.4);v.z+=fxr(-1.5,1.5)
  throwPiece(at.clone(),i%5===0?fxLight:i%2?fxDark:fxWet,fxr(.007,.024),fxr(6,10),v,.7)
 }
 const flat=dir.clone();flat.y=0;flat.lengthSq()>1e-6?flat.normalize():flat.set(0,0,1)
 const reach=4.2,hit=surfaceShot(at.clone().addScaledVector(dir,.15),dir,reach)
 if(hit.distance<reach){
  const p=at.clone().addScaledVector(dir,.15+hit.distance),size=.62*(1-.4*hit.distance/reach)
  if(hit.kind==='earth')queueSplat(p.x,p.z,size*1.2,hit.distance/5)
  else if(hit.kind!=='water')pending.push({at:elapsed+hit.distance/5,wall:{n:hit.n,kind:hit.kind},p,dir:dir.clone(),size})
 }
 for(let i=0;i<4;i++){
  const d=fxr(.9,3.2),side=fxr(-.5,.5),p=at.clone().addScaledVector(flat,d)
  p.x+=flat.z*side;p.z-=flat.x*side
  queueSplat(p.x,p.z,fxr(.22,.42),.25+d*.12)
 }
}

// Holes shot into bodies on the ground. Stored on the dead soldier while the
// ragdoll falls (a.bleed.exits) and on the kept body after it settles
// (o.holes). Local presentation only, like the stains.
function skinHit(root,ray,far){
 root.updateMatrixWorld(true)
 const meshes=[]
 root.traverse(m=>{if(m.isSkinnedMesh&&m.visible&&!m.userData.fxPart){m.computeBoundingSphere();meshes.push(m)}})
 const hit=new T.Raycaster(ray.origin,ray.direction,0,far).intersectObjects(meshes,false)[0]
 if(!hit?.face)return null
 const {object:o,face}=hit
 const verts=[face.a,face.b,face.c].map(i=>o.localToWorld(o.getVertexPosition(i,new V())))
 const w=T.Triangle.getBarycoord(hit.point,...verts,new V())
 if(!w)return null
 const f=[face.a,face.b,face.c]
 return {o,f,w,part:clothZone(o,face,w),point:hit.point}
}
function makeHole(list,root,hit,exit,cap=16){
 if(list.length>=cap)list.shift().obj.removeFromParent()
 const gore=(prefs.effects|0)>1
 const obj=mesh(root,gore?woundPatch:fabricPatch,gore?woundMaterial:markClothMaterial)
 obj.renderOrder=2;obj.visible=false
 const m={o:hit.o,f:hit.f,w:hit.w,part:hit.part,obj,exit,gore}
 list.push(m)
 return m
}
function followHoles(list,root,center,cut=0){
 if(!list?.length)return
 const show=(prefs.effects|0)>1
 root.updateMatrixWorld(true)
 const inv=root.getWorldQuaternion(new T.Quaternion()).invert()
 for(const m of list){
  m.obj.visible=(m.exit?show:true)&&m.o.visible&&!!m.o.parent&&!(show&&cutHas(cut,m.part))
  if(!m.obj.visible)continue
  const n=new V(),v=skinPoint(m,n)
  if(!Number.isFinite(v.x)){m.obj.visible=false;continue}
  if(center&&n.dot(v.clone().sub(center))<0)n.negate()
  m.obj.position.copy(root.worldToLocal(v.addScaledVector(n,.0024)))
  m.obj.quaternion.setFromUnitVectors(new V(0,0,1),n.applyQuaternion(inv))
  woundLook(m,n,inv,m.exit)
 }
}
function bodyCenter(o){
 o.chestBone??=o.root.getObjectByName('mixamorigSpine2')||null
 return o.chestBone?.getWorldPosition(new V())
}
// A kept body takes over the holes the soldier had when it settled.
function copyHoles(o,a){
 const from=[...(a?.wounds||[]).map(m=>({m,exit:false})),...(a?.bleed?.exits||[]).map(m=>({m,exit:!!m.exit}))]
 if(!from.length||!o?.root)return
 o.holes??=[]
 for(const {m,exit} of from){
  const twin=o.root.getObjectByName(m.o.name)
  if(!twin?.isSkinnedMesh||a.broken&&m.part===3&&(prefs.effects|0)>1)continue
  const made=makeHole(o.holes,o.root,{o:twin,f:m.f,w:m.w,part:m.part},exit)
  // The kept body takes over the cut throat and whatever is still pouring from it.
  if(m.throat){made.throat=true;made.reveal=1;handThroat(m,made)}
 }
}
// A shot into a body on the ground: an entry hole, an exit hole where the
// round comes out, a short spurt and more blood on the ground under it.
function corpseHit(target,ray,p){
 if((prefs.effects|0)<2||!target?.root||!ray)return
 const body=target.type==='body'
 const list=body?(target.holes??=[]):bleedState(target).exits
 const dir=ray.direction.clone().normalize()
 const entry=skinHit(target.root,new T.Ray(p.clone().addScaledVector(dir,-.35),dir),.7)
 if(!entry)return
 const center=body?bodyCenter(target):target.chest?.getWorldPosition(new V())
 const made=[makeHole(list,target.root,entry,false)]
 const out=skinHit(target.root,new T.Ray(entry.point.clone().addScaledVector(dir,.9),dir.clone().negate()),.88)
 if(out&&out.point.distanceTo(entry.point)>.06)made.push(makeHole(list,target.root,out,true))
 followHoles(list,target.root,center)
 // A kept body has its own stain slots; the falling soldier's come from the list.
 const fx=target.clothFX
 if(body&&fx?.woundState)for(const m of made){
  const k=fx.woundState.value.x|0
  if(k>=stainSlots)break
  const r=woundRest(m)
  fx.wounds.value[k].set(r.x,r.y,r.z,1.05);fx.woundState.value.set(k+1,1)
 }
 if(camera.position.distanceToSquared(entry.point)>bleedRange*bleedRange)return
 const n=new V();skinPoint(made[0],n)
 if(center&&n.dot(entry.point.clone().sub(center))<0)n.negate()
 for(let i=0;i<14;i++){
  const v=n.clone().multiplyScalar(fxr(.5,1.8)).addScaledVector(dir,fxr(.2,1.2));v.y+=fxr(.3,1.4)
  bloodDrop(entry.point.clone().addScaledVector(n,.02),v,fxr(.004,.01))
 }
 if(made[1])for(let i=0;i<10;i++){
  const q=made[1].obj.getWorldPosition(new V()),v=dir.clone().multiplyScalar(fxr(1,3.2));v.y+=fxr(0,.9)
  bloodDrop(q,v,fxr(.004,.011))
 }
 queueSplat(entry.point.x+fxr(-.1,.1),entry.point.z+fxr(-.1,.1),fxr(.18,.3),.2)
 queueSplat(entry.point.x+dir.x*fxr(.4,1),entry.point.z+dir.z*fxr(.4,1),fxr(.14,.26),.35)
 const pool=entry.point.clone();pool.y=solidY(pool.x,pool.z)
 setTimeout(()=>wetSurface(pool,fxr(.22,.32)),900)
}
// Kept bodies are not actors, so their holes follow here every frame.
function followBodies(){
 if(typeof fieldObjects==='undefined')return
 for(const o of fieldObjects.values())if(o.type==='body'&&o.holes?.length)followHoles(o.holes,o.root,bodyCenter(o),o.cut)
}

// Called from damage() after the existing reaction. `point` is the hit point.
function bloodHit(a,amount,source,point,surface){
 if(!a||a.player||!a.root)return
 const b=bleedState(a)
 b.hits++
 if(source)b.by=source
 if(takedown?.a===a)return // the throat has already bled
 const lethal=a.hp<=0,mode=prefs.effects|0
 const power=clamp((amount||30)/60,.3,1.4)*(1+.22*min(b.hits-1,2))
 const from=source?.root?(source.player?camera.position.clone():eye(source)):null
 const at=point||a.chest?.getWorldPosition(new V())
 if(!at)return
 const dir=from?at.clone().sub(from):a.root.position.clone().sub(player.root.position)
 if(dir.lengthSq()<1e-6)dir.set(0,0,1)
 dir.normalize()
 const flat=dir.clone();flat.y=0;flat.lengthSq()>1e-6?flat.normalize():flat.set(0,0,1)
 // A remote hit carries no surface; 105 is only ever a head shot.
 const zone=surface?CharacterCore.zone(surface):amount===105?'head':'torso'
 const near=camera.position.distanceToSquared(at)<bleedRange*bleedRange
 b.zone=zone;b.zoneAt=elapsed;WallBlood.mist(at,dir,min(1.2,power),zone==='head')

 if(!lethal){
  // The body is pushed with the shot, harder with each wound, and recovers.
  b.stagger={age:0,span:.42+.2*power,axis:flat,power,zone,side:a.flinch||1}
  if(a.vel)a.vel.addScaledVector(flat,.75*power)
  // A leg wound, or a second wound anywhere, can drop the soldier to a knee.
  if(zone==='leg'||b.hits>=2&&Math.random()<.55)b.buckle={age:0,span:zone==='leg'?1.25:.95,depth:zone==='leg'?.9:.7}
  // Torso wounds make the free hand press on the wound for a moment. The
  // bullet hole is added just after this call, so the slot is found later.
  if(zone==='torso')b.clutch={age:0,span:1+.5*min(b.hits-1,1),slot:-1}
 }
 // The round leaves a second hole where it comes out.
 if(surface?.anchor&&point)addExit(a,point,dir)
 if(!near||!mode)return
 if(lethal&&zone==='head'){headBurst(a,dir,at);return}

 const full=mode>1
 // Spray sized to the hit: a mist back toward the shooter, and droplets thrown
 // out behind the body along the shot.
 const out=Math.round((lethal?34:12+9*min(b.hits,3))*(full?1:.5)*min(1.3,power))
 for(let i=0;i<out;i++){
  const v=dir.clone().multiplyScalar(fxr(1.6,lethal?5.6:4.2))
  v.x+=fxr(-.9,.9);v.y+=fxr(-.2,1.1);v.z+=fxr(-.9,.9)
  bloodDrop(at.clone().addScaledVector(dir,fxr(.05,.16)),v,fxr(.003,lethal?.011:.008))
 }
 for(let i=0;i<(full?7:3);i++){
  const v=dir.clone().multiplyScalar(-fxr(.4,1.3));v.y+=fxr(0,.7)
  bloodDrop(at,v,fxr(.002,.005))
 }
 if(lethal)contactSpray(at,true)
 if(!full)return

 // Spatter on whatever stands behind the body: a wall, a trunk or the ground.
 const reach=lethal?2.9:2.1
 const hit=surfaceShot(at.clone().addScaledVector(dir,.22),dir,reach)
 if(hit.distance<reach){
  const p=at.clone().addScaledVector(dir,.22+hit.distance),size=(.24+.16*power)*(1-.35*hit.distance/reach)
  if(hit.kind==='earth')queueSplat(p.x,p.z,size*1.15,hit.distance/4)
  else if(hit.kind!=='water')pending.push({at:elapsed+hit.distance/4.5,wall:{n:hit.n,kind:hit.kind},p,dir:dir.clone(),size})
 }else{
  // Nothing close behind: the thrown blood lands on the ground past the body.
  const land=at.clone().addScaledVector(flat,fxr(.8,1.7))
  queueSplat(land.x,land.z,.2+.1*power,.3)
 }
 queueSplat(at.x+fxr(-.15,.15),at.z+fxr(-.15,.15),.13+.05*b.hits,.25)
}
const pending=[]
function queueSplat(x,z,size,delay){pending.push({at:elapsed+delay,x,z,size})}

// Visual reactions on top of the clip pose. Runs from animateActor beside the
// existing flinch, before pose() fits the hands to the rifle.
const bendQ=new T.Quaternion(),parentQ=new T.Quaternion()
function bendBone(bone,axis,angle){
 if(!bone||!angle)return
 bone.parent.getWorldQuaternion(parentQ)
 bendQ.setFromAxisAngle(axis,angle)
 bone.quaternion.premultiply(parentQ.clone().invert().multiply(bendQ).multiply(parentQ))
}
function hurtPose(a,dt){
 const b=a.bleed
 if(!b||a.hp<=0||!a.chest||!a.hips)return
 const s=b.stagger
 if(s){
  s.age+=dt
  const t=s.age/s.span
  if(t>=1)b.stagger=null
  else{
   // Fast hit, slower settle with one small overshoot.
   const k=smooth(t/.12)*(1-smooth((t-.12)/.88))-.12*sin(PI*clamp((t-.5)/.5))
   const axis=new V().crossVectors(upAxis,s.axis).normalize()
   const lean=(s.zone==='leg'?.45:s.zone==='arm'?.6:1)*min(s.power,1.2)
   bendBone(a.spine,axis,.14*k*lean)
   bendBone(a.chest,axis,.12*k*lean)
   bendBone(a.head,axis,-.1*k*lean)
   // An arm hit twists the shoulders away from the shot instead.
   if(s.zone==='arm')bendBone(a.chest,upAxis,.26*s.side*k)
   a.hips.position.y-=.035*min(s.power,1.2)*k
  }
 }
 const u=b.buckle
 if(u){
  u.age+=dt
  const t=u.age/u.span,drop=u.depth*smooth(t/.16)*(1-smooth((t-.55)/.45))
  // fieldMotion reads b.low into the shared crouch blend, so the knee bend
  // comes from the authored crouch clips and the AI's own stance is untouched.
  b.low=t>=1?0:drop
  if(t>=1)b.buckle=null
  else bendBone(a.chest,new V(1,0,0).applyQuaternion(a.root.quaternion),-.18*drop)
 }
 // Bleeding out: down to a knee and folding over as the blood runs out.
 if(b.weak>0){
  b.low=max(u?b.low:0,.95*smooth(b.weak/.6))
  bendBone(a.chest,new V(1,0,0).applyQuaternion(a.root.quaternion),-.32*b.weak)
  bendBone(a.head,new V(1,0,0).applyQuaternion(a.root.quaternion),-.2*b.weak)
 }else if(!u)b.low=0
 const c=b.clutch
 b.clutchMix=mix(b.clutchMix,c?1:0,1-Math.exp(-dt*(c?9:5)))
 if(c){
  c.age+=dt
  if(c.age>=c.span)b.clutch=null
  else c.weight=smooth(c.age/.18)*(1-smooth((c.age-c.span+.3)/.3))
 }
 // Lasting injury: heavier, faster breathing and a lower head as wounds add up.
 const hurt=clamp(.3*b.hits+.4*(1-a.hp/100))
 if(hurt>.05){
  // Around the character's own side axis a negative angle leans forward.
  const breath=sin(elapsed*(5.2+3*hurt)+(a.phase||0)),side=new V(1,0,0).applyQuaternion(a.root.quaternion)
  bendBone(a.chest,side,.035*hurt*breath-.05*hurt)
  bendBone(a.head,side,-.09*hurt)
 }
}
// Where the free (left) hand goes while it presses on a torso wound. Used by
// pose() in troops.js before it solves the arm.
function clutchTarget(a,end){
 const b=a.bleed
 if(!b||b.clutchMix<.01)return
 if(b.clutch&&b.clutch.slot<0){
  // Prefer the newest torso wound. Wait a moment for the hole to be added.
  for(let i=(a.wounds?.length||0)-1;i>=0;i--)if(!a.wounds[i].part){b.clutch.slot=i;break}
  if(b.clutch.slot<0){if(b.clutch.age>.2)b.clutch=null;return}
  b.clutchSlot=b.clutch.slot
 }
 if(!a.wounds?.[b.clutchSlot??-1])return
 const n=new V(),p=woundWorld(a,b.clutchSlot,n)
 if(!p)return
 p.addScaledVector(n,.07)
 end.lerp(p,b.clutchMix*(b.clutch?.weight??1)*.92)
}

// Stains, drips and pools. Called once per tick from game.js.
let bleedClock=0
function updateBleeding(dt){
 const mode=prefs.effects|0
 for(let i=pending.length-1;i>=0;i--){
  const q=pending[i]
  if(elapsed<q.at)continue
  pending.splice(i,1)
  if(mode<2)continue
  if(q.wall)wallSplat(q.wall,q.p,q.dir,q.size)
  else groundSplats.add(q.x,q.z,q.size)
 }
 groundSplats.tick(dt);WallBlood.step(dt);tickWallSplats();followBodies()
 if((bleedClock+=dt)<.05)return
 const step=bleedClock;bleedClock=0
 for(const a of everybody()){
  if(a.player||!a.root)continue
  const b=a.wounds?.length?bleedState(a):a.bleed
  if(!b)continue
  const fx=a.clothFX,count=a.wounds?.length||0,sources=woundSources(a)
  // Each new hole starts a fresh stain. Older ones spread a little further.
  for(const m of sources)if(!m.stain){
   for(const s of b.stains)s.goal=min(1.35,s.goal+.14)
   m.stain={rest:woundRest(m),spread:0,goal:m.part===3?.5:m.gore?.85:.72,age:0}
  }
  b.stains=sources.map(m=>m.stain)
  const alive=a.hp>0,visible=a.root.visible&&camera.position.distanceToSquared(a.root.position)<bleedRange*bleedRange
  for(const s of b.stains){
   s.age+=step
   // Soak through quickly, then keep bleeding slowly. Spreads further once down.
   const limit=alive?1.2:1.55,creep=alive?.006:.02
   s.goal=min(limit,s.goal+creep*step)
   s.spread+=(s.goal-s.spread)*(1-Math.exp(-step*(s.age<3?1.4:.5)))
  }
  b.wet=alive?1:max(.35,b.wet-step*.01)
  if(fx?.woundState){
   fx.woundState.value.set(mode?b.stains.length:0,b.wet)
   b.stains.forEach((s,i)=>i<stainSlots&&fx.wounds.value[i].set(s.rest.x,s.rest.y,s.rest.z,s.spread))
  }
  // Bleeding out. Each wound drains health until the soldier goes down to a
  // knee and then falls. The host (or a solo game) decides; guests follow it.
  if(alive&&count&&mode>1&&!a.partner&&!a.ally&&!a.replica&&!(basin&&!basin.host)&&state==='play'){
   let rate=0
   for(const m of a.wounds)rate+=m.part===3?2.4:abs(m.part)===2?.55:abs(m.part)===1?.85:1.35
   rate*=1+.3*min(b.exits.length,2)
   a.hp=max(0,a.hp-rate*step)
   b.weak=clamp((32-a.hp)/28)
   if(a.hp<1.5){
    const at=a.chest?.getWorldPosition(new V())||a.root.position.clone()
    damage(a,a.hp+1,b.by,at,null)
    continue
   }
  }else if(!alive)b.weak=0
  if(mode<2||!visible)continue
  if(alive&&sources.length){
   // Drips from a random wound. More wounds, faster drip.
   b.drip-=step
   if(b.drip<=0){
    b.drip=max(.14,1.2-.32*sources.length)*fxr(.7,1.3)*(1-.5*b.weak)
    const n=new V(),p=sourceWorld(a,sources[Math.floor(Math.random()*sources.length)],n)
    if(p){
     p.addScaledVector(n,.02)
     bloodDrop(p,new V(fxr(-.1,.1),-.2,fxr(-.1,.1)).addScaledVector(n,.25),fxr(.004,.008))
     const h=max(.05,p.y-solidY(p.x,p.z))
     queueSplat(p.x+fxr(-.04,.04),p.z+fxr(-.04,.04),fxr(.08,.14)+.025*sources.length,Math.sqrt(2*h/9.7))
    }
   }
   // A blood trail on the ground behind a moving, wounded soldier.
   const q=a.hips?.getWorldPosition(new V())||a.root.position
   if(b.trailX===undefined||(q.x-b.trailX)**2+(q.z-b.trailZ)**2>.5*.5){
    if(b.trailX!==undefined)groundSplats.add(q.x+fxr(-.08,.08),q.z+fxr(-.08,.08),.09+.03*min(sources.length,4)+.06*b.weak)
    b.trailX=q.x;b.trailZ=q.z
   }
  }
  if(!alive&&a.fall?.landed){
   // The pool under a body grows with the wounds it already had.
   const k=min(sources.length,5)
   if(b.pooled<1){b.pooled=1;b.poolAt=elapsed;wetSurface(a.fall.nodes.Hips.p.clone().lerp(a.fall.nodes.Neck.p,.5),.36+.09*k)}
   else if(b.pooled<2&&elapsed-b.poolAt>4.5){b.pooled=2;wetSurface(a.fall.nodes.Hips.p,.44+.1*k)}
   else if(b.pooled<3&&elapsed-b.poolAt>11){b.pooled=3;wetSurface(a.fall.nodes.Neck.p,.4+.08*k)}
  }
 }
}
// Detached bodies keep the stains the character had when it fell.
function copyStains(o,a){
 copyHoles(o,a)
 if(!o?.clothFX?.woundState||!a?.clothFX?.woundState)return
 o.clothFX.woundState.value.copy(a.clothFX.woundState.value)
 o.clothFX.wounds.value.forEach((w,i)=>w.copy(a.clothFX.wounds.value[i]))
}
// Clears marks in the world. Character stains follow their bullet holes and
// are cleared with them in clearCondition().
function resetBleeding(){
 groundSplats.clear();pending.length=0
 for(const s of wallSplats){s.live=false;s.mesh.visible=false}
 WallBlood.clear()
}

// Player side: a lasting blood-red edge as health drops, pulsing with the
// existing low-health heartbeat. Hidden in Clean.
const woundEdge=(()=>{
 const el=document.createElement('div')
 el.id='woundEdge';el.setAttribute('aria-hidden','true')
 el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;'+
  'background:radial-gradient(ellipse at center,transparent 52%,#5a0605aa 82%,#2a0202ee 100%);mix-blend-mode:multiply'
 const dmg=$('dmg');dmg?dmg.after(el):document.body.appendChild(el)
 return el
})()
function bleedHud(){
 const hp=player?.hp??100,mode=prefs.effects|0
 let o=0
 if(mode&&hp>0&&hp<60&&!prefs.immortal){
  const low=1-hp/60
  o=(mode>1?.75:.45)*low*(.82+.18*sin(elapsed*(6+5*low)))
 }
 woundEdge.style.opacity=o.toFixed(3)
}

// Cloth stain shader, appended to the shared clothFX.js costume pass.
// clothBind is the rest position, so a stain stays on the same fabric.
const bloodStainGLSL=`
if(clothWoundState.x>.5){
 float stain=0.,core=0.;
 for(int i=0;i<6;i++){
  if(float(i)>=clothWoundState.x)break;
  vec4 w=clothWounds[i];
  float r=.016+.088*w.w;
  vec3 d=clothBind-w.xyz;
  // Blood soaks downward with gravity and wicks a little along the weave.
  d.y=(d.y+.4*r)/(d.y+.4*r<0.?1.7:1.);
  float n=clothNoise(clothBind.xy*38.+float(i)*5.1)+.45*clothNoise(clothBind.zy*117.+float(i)*2.3);
  float e=length(d)/r+.34*n;
  stain=max(stain,1.-smoothstep(.62,1.05,e));
  core=max(core,1.-smoothstep(.05,.55,e));
 }
 // Runs: thin wet lines that leave each hole and go down the body.
 for(int i=0;i<6;i++){
  if(float(i)>=clothWoundState.x)break;
  vec4 w=clothWounds[i];
  vec3 d=clothBind-w.xyz;
  float reach=.05+.26*w.w,down=-d.y/reach,lane=clothBind.x+.7*clothBind.z+.004*clothNoise(vec2(clothBind.y*31.,float(i)));
  if(down<0.||down>1.||length(d.xz)>.085)continue;
  float a=clothNoise(vec2(lane*105.,float(i)*3.7))+.5*clothNoise(vec2(lane*270.,float(i)*9.1));
  float run=smoothstep(.0,.09,a-.02-.42*down*down)*(1.-smoothstep(.02,.075,length(d.xz)));
  stain=max(stain,run);core=max(core,run*.85);
 }
 vec3 cloth=diffuseColor.rgb;
 float rim=stain*(1.-core);
 vec3 soaked=mix(cloth*.46,cloth*vec3(.34,.045,.04)+mix(vec3(.07,.0022,.002),vec3(.024,.0009,.0009),core),detailDye);
 diffuseColor.rgb=mix(cloth,soaked,stain*.93);
 diffuseColor.rgb*=1.-.3*rim*detailDye;
 roughnessFactor=mix(roughnessFactor,mix(.62,.24,clothWoundState.y),stain*mix(.45,1.,detailDye));
}
if(clothBurn.x>0.){
 vec2 bp=clothBind.xy+clothBind.z*vec2(.61,-.37);
 float bn=clothNoise(bp*23.)+.5*clothNoise(bp*71.);
 float heavy=smoothstep(.5-1.05*clothBurn.x,.95-1.05*clothBurn.x,bn+.2);
 float rawFlesh=smoothstep(.2,.36,clothNoise(bp*13.+7.3))*clothBurn.x*detailDye;
 diffuseColor.rgb*=1.-.55*clothBurn.x;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.011,.01),heavy*.9);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.005,.009),rawFlesh*.85);
 roughnessFactor=mix(mix(roughnessFactor,.94,heavy),.24,rawFlesh);
 float glowing=smoothstep(.36,.58,clothNoise(bp*58.)+.6*clothNoise(bp*149.))*(1.-rawFlesh)*clothBurn.x*clothBurn.y;
 totalEmissiveRadiance+=vec3(.8,.11,.01)*glowing*glowing;
}
`
