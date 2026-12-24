// Grenades and stickies tear a killed soldier apart. The pieces are cut from
// the soldier's own skinned mesh in its current pose, so sleeves, gloves,
// boots and faces match. Each piece is a field object: it can be picked up,
// carried, dropped, thrown or burned like the other loads. Graphic only.
// Cut bits: 1 head, 2 left arm, 4 right arm, 8 left leg, 16 right leg.
const gibParts=[
 {bit:1,name:'head',from:'Neck',to:'HeadTop_End',t:.35,r:.115},
 {bit:2,name:'left arm',from:'LeftArm',to:'LeftForeArm',end:'LeftHand',t:.28,r:.062},
 {bit:4,name:'right arm',from:'RightArm',to:'RightForeArm',end:'RightHand',t:.28,r:.062},
 {bit:8,name:'left leg',from:'LeftUpLeg',to:'LeftLeg',end:'LeftFoot',t:.34,r:.088},
 {bit:16,name:'right leg',from:'RightUpLeg',to:'RightLeg',end:'RightFoot',t:.34,r:.088}]
const gibLimit=40
const cutHas=(cut,part)=>!!((cut|0)&({3:1,'-2':2,2:4,'-1':8,1:16}[part]|0))
function gibRandom(seed){
 let s=(abs(seed|0)%2147483646)+1
 return (a=0,b=1)=>a+(b-a)*((s=s*16807%2147483647)/2147483647)
}
function boneRegion(name=''){
 if(/Head/.test(name))return 1
 if(/Arm|Hand/.test(name)&&!/Shoulder/.test(name))return name.includes('Right')?4:2
 if(/Leg|Foot|Toe/.test(name))return name.includes('Right')?16:8
 return 0
}
// One region per triangle, measured once per shared uniform in its rest pose.
const gibRegions=new WeakMap(),gibCuts=new WeakMap()
const wholeGeometry=m=>m.geometry.userData.whole||m.geometry
function triangleRegions(m){
 const g=wholeGeometry(m)
 let out=gibRegions.get(g)
 if(out)return out
 const {position:pos,skinIndex:si,skinWeight:sw}=g.attributes,idx=g.index,bones=m.skeleton.bones
 const rest=bones.map((b,i)=>new V().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert()))
 const at=n=>rest[bones.findIndex(b=>b.name==='mixamorig'+n)]
 const lines={}
 for(const p of gibParts)if(p.end){const a=at(p.from),d=at(p.to).clone().sub(a);lines[p.bit]={a,d,l:d.lengthSq(),t:p.t}}
 const vertex=new Uint8Array(pos.count),c=new V()
 for(let i=0;i<pos.count;i++){
  let best=0,id=0
  for(let k=0;k<4;k++)if(sw.getComponent(i,k)>best){best=sw.getComponent(i,k);id=si.getComponent(i,k)}
  let joint=bones[id]
  while(joint?.isBone&&!/Leg|Foot|Toe|Head|Neck|Hips|Spine|Shoulder|Arm|Hand/.test(joint.name))joint=joint.parent
  let bit=boneRegion(joint?.name)
  const line=lines[bit]
  // Leave a stump of the upper arm or thigh on the body.
  if(line&&/(UpLeg|(Left|Right)Arm)$/.test(joint.name)&&c.fromBufferAttribute(pos,i).sub(line.a).dot(line.d)/line.l<line.t)bit=0
  vertex[i]=bit
 }
 out=new Uint8Array(idx.count/3)
 const u=new V(),v=new V(),w=new V()
 const slots=m.userData.slots
 // A resident's groups change with distance, so cover the whole index.
 const groups=g.groups.length&&m.name!=='Resident'?g.groups:[{start:0,count:idx.count,materialIndex:0}]
 for(const q of groups){
  const mask=patrolMaskParts.has(slots?.[q.materialIndex]??m.name)
  for(let j=q.start;j<q.start+q.count;j+=3){
   const i=idx.getX(j),k=idx.getX(j+1),n=idx.getX(j+2),a=vertex[i],b=vertex[k],d=vertex[n]
   if(mask){out[j/3]=1;continue}
   if(a===b&&b===d){out[j/3]=a;continue}
   // Long strips across the cut would hang off as spikes. Drop them (bit 32).
   const x=u.fromBufferAttribute(pos,i),span=max(x.distanceToSquared(v.fromBufferAttribute(pos,k)),x.distanceToSquared(w.fromBufferAttribute(pos,n)),v.distanceToSquared(w))
   out[j/3]=span>.0012?a|b|d|32:a===b||a===d?a:b===d?b:a
  }
 }
 gibRegions.set(g,out)
 return out
}
function cutGeometry(m,cut){
 const base=wholeGeometry(m)
 if(!cut)return base
 let sets=gibCuts.get(base)
 if(!sets)gibCuts.set(base,sets=new Map())
 if(sets.has(cut))return sets.get(cut)
 const regions=triangleRegions(m),idx=base.index,g=new T.BufferGeometry(),keep=[]
 Object.assign(g.attributes,base.attributes);Object.assign(g.morphAttributes,base.morphAttributes)
 g.morphTargetsRelative=base.morphTargetsRelative
 g.boundingSphere=base.boundingSphere;g.boundingBox=base.boundingBox
 for(const q of base.groups.length?base.groups:[{start:0,count:idx.count,materialIndex:0}]){
  const start=keep.length
  for(let j=q.start;j<q.start+q.count;j+=3)if(!(regions[j/3]&cut))keep.push(idx.getX(j),idx.getX(j+1),idx.getX(j+2))
  if(base.groups.length)g.addGroup(start,keep.length-start,q.materialIndex)
 }
 g.setIndex(keep);g.userData.whole=base;sets.set(cut,g)
 return g
}
// Torn end: raw flesh, hanging strips and a broken bone, built along +Y.
let stumpTemplate=null
function stumpArt(r){
 if(!stumpTemplate){
  const g=stumpTemplate=new T.Group()
  // One torn, uneven surface: dark muscle, brighter wet fibre and a pale rim.
  const flesh=new T.SphereGeometry(1,40,26),at=flesh.attributes.position,rgb=[],n=new V(),c=new T.Color()
  const wave=(x,y,z)=>sin(x*7.3+1.7*sin(z*5.1))*cos(z*8.9+y*4.7)+.5*sin(x*19.1+z*3.1)*cos(z*17.3-x*6.1)+.25*sin(x*41+z*37)
  for(let i=0;i<at.count;i++){
   n.fromBufferAttribute(at,i)
   const w=wave(n.x,n.y,n.z),top=smooth(n.y*2.2),r=hypot(n.x,n.z)
   at.setXYZ(i,n.x*(.97+.07*w*top),n.y>0?n.y*(.2+.13*w)+.13*smooth((r-.55)/.35)*top*(1+.5*w):n.y*.5,n.z*(.97+.07*w*top))
   const rim=smooth((r-.84)/.1)*(w>.25?1:0)*top
   c.setRGB(.16+.15*clamp(.5+.6*w),.008+.012*clamp(w),.012+.012*clamp(w)).lerp(new T.Color(.34,.17,.09),rim*.55)
   rgb.push(c.r,c.g,c.b)
  }
  flesh.setAttribute('color',new T.Float32BufferAttribute(rgb,3));flesh.computeVertexNormals()
  const raw=mesh(g,flesh,Radiance.light(std(0xffffff,{vertexColors:true,roughness:.34,side:T.DoubleSide})))
  for(let i=0;i<7;i++){
   const a=i*TAU/7+.3,pts=[]
   for(let j=0;j<=5;j++){const t=j/5;pts.push(new V((.35+.5*t)*cos(a+.5*t),.2+.75*t-.65*t*t*(1+i%3*.35),(.35+.5*t)*sin(a+.5*t)))}
   mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),9,.03+.014*(i%3),5,false),i%2?fxDark:fxWet)
  }
  tube(g,fxLight,new V(.04,-.1,0),new V(.1,.6,.05),.2,.15,9)
  ell(g,fxDark,.1,.6,.05,.1,.04,.1)
  for(const [x,z,h] of [[.2,.07,.74],[.02,.1,.69]])tube(g,fxLight,new V(x,.4,z),new V(x*1.05,h,z),.07,.015,5)
 }
 const o=stumpTemplate.clone();o.scale.setScalar(r)
 return o
}
// `owner` is an actor, or the kept body it left behind.
const gibSkin=o=>o.skin||o.root.children[0]
const gibBone=(o,n)=>gibSkin(o).getObjectByName('mixamorig'+n)
function gibSkins(o){
 const out=[]
 gibSkin(o).traverse(m=>{if(m.isSkinnedMesh&&m.geometry.index)out.push(m)})
 return out
}
function showCut(o){
 const on=prefs.effects>1?o.cut|0:0
 for(const m of gibSkins(o))if(m.userData.gibbed||on){
  m.geometry=cutGeometry(m,on);m.userData.gibbed=!!on
 }
}
function addCut(o,bits){
 o.cut=(o.cut|0)|bits
 o.gibNodes??=[]
 for(const p of gibParts)if(bits&p.bit&&p.end){
  const a=gibBone(o,p.from),b=gibBone(o,p.to)
  const s=stumpArt(p.r*1.02),holder=new T.Group(),dir=b.position.clone(),size=a.getWorldScale(new V())
  holder.name='canopy_stump';holder.userData.fxPart=holder.userData.showCut=true
  holder.visible=prefs.effects>1
  holder.position.copy(dir).multiplyScalar(p.t+.03)
  holder.quaternion.setFromUnitVectors(upAxis,dir.normalize())
  holder.scale.set(1/abs(size.x||1),1/abs(size.y||1),1/abs(size.z||1))
  holder.add(s);a.add(holder);o.gibNodes.push({node:holder,made:true})
 }
 showCut(o)
}
// A burned twin of a material, keeping any shader changes it had.
const gibTwins=new WeakMap()
function burntTwin(mat){
 let twin=gibTwins.get(mat)
 if(!twin){
  twin=mat.clone();twin.onBeforeCompile=mat.onBeforeCompile;twin.customProgramCacheKey=mat.customProgramCacheKey
  twin.color?.multiplyScalar(.2);gibTwins.set(mat,twin)
 }
 return twin
}
const burntAll=m=>Array.isArray(m)?m.map(burntTwin):burntTwin(m)
// Char the cloth and darken the parts that do not use the cloth shader.
function scorchBody(o,amount){
 const fx=o.clothFX
 if(fx?.burn){fx.burn.value.x=max(fx.burn.value.x,amount);fx.burn.value.y=1;o.burnAt=elapsed}
 if(prefs.effects<2||amount<.7||o.scorched)return
 o.scorched=[]
 for(const m of gibSkins(o)){
  const list=Array.isArray(m.material)?m.material:[m.material]
  list.forEach((mat,i)=>{
   const slot=m.userData.slots?.[i]??m.name
   // Head coverings already have their own material per soldier.
   if(patrolMaskParts.has(slot)){o.scorched.push({mat,color:mat.color.clone()});mat.color.multiplyScalar(.3);return}
   if(!mat.visible||mat.userData.bodyFX||drapeLayers.has(slot)&&mat.customProgramCacheKey?.().includes('cloth'))return
   const burnt=burntTwin(mat)
   if(Array.isArray(m.material))m.material[i]=burnt;else m.material=burnt
   o.scorched.push({m,i,mat,burnt})
  })
 }
 // Story shirts, belts, packs and faces are rigid pieces beside the suit.
 const rigid=[]
 gibSkin(o).traverse(n=>{if(n.isMesh&&!n.isSkinnedMesh)rigid.push(n)})
 o.pacific?.face.traverse(n=>{if(n.isMesh)rigid.push(n)})
 for(const m of rigid){
  let b=m,art=false
  while(b&&!b.isBone&&b!==o.root){art||=!!b.userData.fxPart;b=b.parent}
  if(art)continue
  const mat=m.material,burnt=burntAll(mat)
  m.material=burnt;o.scorched.push({m,mat,burnt})
 }
}
function healCut(a){
 for(const {node,made} of a.gibNodes||[])if(made)node.removeFromParent();else node.visible=true
 for(const {m,i,mat,burnt,color} of a.scorched||[]){
  if(color){mat.color.copy(color);continue}
  if(i!==undefined&&Array.isArray(m.material)){if(m.material[i]===burnt)m.material[i]=mat}
  else if(m.material===burnt)m.material=mat
 }
 a.gibNodes=a.scorched=a.pendingGib=null;a.cut=0
 if(a.clothFX?.burn)a.clothFX.burn.value.set(0,0)
 if(a.skin&&!a.player)showCut(a)
}
function copyCut(o,a){
 o.cut=a.cut|0;o.burnAt=a.burnAt
 if(o.clothFX?.burn&&a.clothFX?.burn)o.clothFX.burn.value.copy(a.clothFX.burn.value)
}

// Burned, bloody version of a garment for a loose piece. +X runs from the cut.
const gibGLSL=`
 float gn=gibNoise(vGib*31.)+.5*gibNoise(vGib*83.);
 float gf=gibNoise(vGib*64.)+.6*gibNoise(vGib*171.);
 float gd=vGib.x-gibCut.x;
 float soak=1.-smoothstep(.05,.2,gd+.1*gn);
 float run=smoothstep(.12,.42,gibNoise(vec3(vGib.x*7.,vGib.yz*38.)))*(1.-smoothstep(.16,.5,gd));
 float charred=smoothstep(-.42,.3,gn+.32*gibNoise(vGib*9.));
 diffuseColor.rgb=mix(diffuseColor.rgb*.42,vec3(.013,.011,.01),charred*.9);
 float raw=smoothstep(.3,.5,gibNoise(vGib*17.+4.7))*(1.-.55*charred);
 float wet=max(max(soak,run*.85),raw*.8);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.082,.003,.005)*(.75+.8*gn),clamp(wet,0.,1.)*.92);
 roughnessFactor=mix(.93,.36+.25*gn,clamp(wet,0.,1.));
 float ember=smoothstep(.4,.62,gf)*(1.-wet)*gibCut.y;
 totalEmissiveRadiance+=vec3(.8,.11,.01)*ember*ember;
`
function gibMaterial(src,uniform){
 const m=new T.MeshStandardMaterial({map:src.map||null,normalMap:src.normalMap||null,vertexColors:!!src.vertexColors,
  color:src.color?.clone()||new T.Color(0x777777),side:T.DoubleSide,alphaTest:src.alphaTest||0,roughness:.85})
 m.customProgramCacheKey=()=>'canopy-gib-v1'
 m.onBeforeCompile=s=>{
  s.uniforms.gibCut=uniform
  s.vertexShader='varying vec3 vGib;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGib=position;')
  s.fragmentShader=`uniform vec2 gibCut; varying vec3 vGib;
float gibHash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gibNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(gibHash(i),gibHash(i+vec3(1,0,0)),f.x),mix(gibHash(i+vec3(0,1,0)),gibHash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(gibHash(i+vec3(0,0,1)),gibHash(i+vec3(1,0,1)),f.x),mix(gibHash(i+vec3(0,1,1)),gibHash(i+vec3(1,1,1)),f.x),f.y),f.z)-.5;
}
`+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+gibGLSL)
 }
 return m
}
// Which vertices each piece needs. Worked out once per shared uniform, so a
// blast only has to move them into place.
const gibPatterns=new WeakMap()
function piecePattern(m,bit){
 const base=wholeGeometry(m)
 let sets=gibPatterns.get(base)
 if(!sets)gibPatterns.set(base,sets=new Map())
 if(sets.has(bit))return sets.get(bit)
 const regions=triangleRegions(m),idx=base.index,A=base.attributes,out=[]
 for(const g of base.groups.length?base.groups:[{start:0,count:idx.count,materialIndex:0}]){
  const map=new Map(),ids=[],index=[]
  for(let j=g.start;j<g.start+g.count;j+=3)if(regions[j/3]===bit)for(let k=0;k<3;k++){
   const i=idx.getX(j+k)
   let n=map.get(i)
   if(n===undefined){map.set(i,n=ids.length);ids.push(i)}
   index.push(n)
  }
  if(!ids.length)continue
  const pick=(attr,size)=>{
   if(!attr)return null
   const a=new Float32Array(ids.length*size)
   ids.forEach((i,n)=>{for(let k=0;k<size;k++)a[n*size+k]=attr.getComponent(i,k)})
   return a
  }
  out.push({slot:g.materialIndex,index:ids.length>65535?new Uint32Array(index):new Uint16Array(index),
   position:pick(A.position,3),normal:pick(A.normal,3),uv:pick(A.uv,2),color:pick(A.color,3),joint:pick(A.skinIndex,4),weight:pick(A.skinWeight,4)})
 }
 sets.set(bit,out)
 return out
}
function skinPiece(part,mats){
 const {position:P,normal:N,joint:J,weight:W}=part,pos=new Float32Array(P.length),norm=new Float32Array(P.length)
 for(let i=0,q=0;i<P.length;i+=3,q+=4){
  const x=P[i],y=P[i+1],z=P[i+2],a=N[i],b=N[i+1],c=N[i+2]
  let px=0,py=0,pz=0,nx=0,ny=0,nz=0
  for(let k=0;k<4;k++){
   const w=W[q+k]
   if(!w)continue
   const e=mats[J[q+k]]
   px+=w*(e[0]*x+e[4]*y+e[8]*z+e[12]);py+=w*(e[1]*x+e[5]*y+e[9]*z+e[13]);pz+=w*(e[2]*x+e[6]*y+e[10]*z+e[14])
   nx+=w*(e[0]*a+e[4]*b+e[8]*c);ny+=w*(e[1]*a+e[5]*b+e[9]*c);nz+=w*(e[2]*a+e[6]*b+e[10]*c)
  }
  const l=1/(hypot(nx,ny,nz)||1)
  pos[i]=px;pos[i+1]=py;pos[i+2]=pz;norm[i]=nx*l;norm[i+1]=ny*l;norm[i+2]=nz*l
 }
 return {pos,norm}
}
// Bake one region of the current pose. Returns null if nothing is there.
function bakePiece(o,part){
 const start=gibBone(o,part.from).getWorldPosition(new V()).lerp(gibBone(o,part.to).getWorldPosition(new V()),part.t)
 const tip=gibBone(o,part.end||part.to).getWorldPosition(new V()),axis=tip.clone().sub(start)
 if(!(axis.length()>.02))return null
 const center=start.clone().lerp(tip,.5),q=new T.Quaternion().setFromUnitVectors(new V(1,0,0),axis.clone().normalize())
 const toLocal=new T.Matrix4().compose(center,q,new V(1,1,1)).invert()
 const root=new T.Group(),uniform={value:new T.Vector2(-axis.length()*.5,1)}
 for(const m of gibSkins(o)){
  if(!m.visible&&!Array.isArray(m.material))continue
  const materials=Array.isArray(m.material)?m.material:[m.material]
  const lead=toLocal.clone().multiply(m.matrixWorld).multiply(m.bindMatrixInverse)
  const mats=m.skeleton.bones.map((bone,i)=>lead.clone().multiply(bone.matrixWorld).multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix).elements)
  for(const part0 of piecePattern(m,part.bit)){
   const mat=materials[part0.slot]
   if(!mat?.visible)continue
   const {pos,norm}=skinPiece(part0,mats)
   if(!Number.isFinite(pos[0]+pos.at(-1)))continue
   const geo=new T.BufferGeometry(),add=(name,data,size)=>data&&geo.setAttribute(name,new T.BufferAttribute(data,size))
   add('position',pos,3);add('normal',norm,3);add('uv',part0.uv,2);add('color',part0.color,3)
   geo.setIndex(new T.BufferAttribute(part0.index,1))
   const piece=mesh(root,geo,gibMaterial(mat,uniform));piece.receiveShadow=true;piece.userData.baked=true
  }
 }
 // Rigid extras: puttees, bandages, and the portrait head in Story Mode.
 const rigid=[]
 gibSkin(o).traverse(n=>{
  if(!n.isMesh||n.isSkinnedMesh||!n.geometry?.attributes?.position)return
  let b=n,shown=true
  while(b&&!b.isBone){shown&&=b.visible&&!b.userData.fxPart;b=b.parent}
  if(shown&&b&&boneRegion(b.name)===part.bit&&!/(UpLeg|(Left|Right)Arm)$/.test(b.name))rigid.push(n)
 })
 if(part.bit===1)o.pacific?.face.traverse(n=>{if(n.isMesh&&n.visible)rigid.push(n)})
 for(const n of rigid){
  const copy=n.clone(false);copy.material=burntAll(n.material)
  toLocal.clone().multiply(n.matrixWorld).decompose(copy.position,copy.quaternion,copy.scale)
  root.add(copy)
  if(!o.pacific?.face.getObjectById(n.id)){n.visible=false;(o.gibNodes??=[]).push({node:n})}
 }
 if(!root.children.length)return null
 const end=stumpArt(part.r*(part.bit===1?.62:1))
 end.position.x=-axis.length()*.5;end.quaternion.setFromUnitVectors(upAxis,new V(-1,0,0))
 root.add(end)
 root.position.copy(center);root.quaternion.copy(q)
 return {root,uniform,center}
}
// Sort the uniforms into pieces while loading instead of on the first blast.
function warmGibs(){
 stumpArt(1)
 for(const a of actors)if(!a.player)for(const m of gibSkins(a)){for(const p of gibParts)piecePattern(m,p.bit);cutGeometry(m,30);cutGeometry(m,31)}
}
let gibBurstAt=-1,gibBursts=0
// Closer blasts take more. Limbs nearest the burst go first.
function chooseCut(o,power,p,seed){
 const r=gibRandom(seed)
 const near=gibParts.filter(q=>q.end&&!((o.cut|0)&q.bit))
  .map(q=>[q.bit,gibBone(o,q.to).getWorldPosition(new V()).distanceTo(p)+r(0,.2)]).sort((a,b)=>a[1]-b[1])
 const count=power>=205?4:power>=150?2+(r()<.5):1+(r()<.4)
 let bits=near.slice(0,count).reduce((n,[b])=>n|b,0)
 const head=r()<(power>=205?.65:power>=150?.2:0)
 if(head&&!o.broken&&!((o.cut|0)&1)&&!gibSkin(o).getObjectByName('canopy_trim')?.userData.showCut)bits|=1
 return bits
}
// Runs the same way for the host, a solo game and a guest replaying a message.
function dismember(o,id,bits,p,seed,power){
 const solo=!basin?.duo,torn=power>60
 bits&=~(o.cut|0)
 if(prefs.effects<2&&solo)return
 const r=gibRandom(seed+7)
 o.root.updateMatrixWorld(true)
 const mid=gibBone(o,'Spine2').getWorldPosition(new V())
 const away=mid.clone().sub(p);away.y=0
 away.lengthSq()>1e-4?away.normalize():away.set(r(-1,1),0,r(-1,1)).normalize()
 const force=torn?.65+.5*clamp(power/blastPower):.6*power/60
 for(const part of gibParts)if(bits&part.bit){
  const made=bakePiece(o,part)
  if(!made)continue
  const {root,uniform,center}=made,limb=id.replace('body','limb')+'/'+part.bit
  if(fieldObjects.has(limb)){root.traverse(m=>{if(m.userData.baked)m.geometry.dispose()});continue}
  scene.add(root)
  const dir=center.clone().sub(p);dir.y=max(0,dir.y)
  dir.lengthSq()>1e-4?dir.normalize():dir.copy(away)
  const v=dir.multiplyScalar(r(2.7,5)*force).add(new V(r(-1.5,1.5),r(2.4,4.2)*force,r(-1.5,1.5)))
  fieldObjects.set(limb,{id:limb,type:'limb',root,position:root.position,part,r:part.r,uniform,born:elapsed,
   expires:fieldTime()+2*basinCycle,flight:{v,spin:new V(r(-9,9),r(-7,7),r(-11,11)),age:0,hits:0,drip:0}})
  if(prefs.effects>1&&camera.position.distanceToSquared(center)<bleedRange**2){
   contactSpray(center,true)
   for(let i=0;i<14;i++)bloodDrop(center.clone(),v.clone().multiplyScalar(fxr(.2,.95)).add(new V(fxr(-1.6,1.6),fxr(-.3,2),fxr(-1.6,1.6))),fxr(.005,.016))
  }
 }
 if(bits&1&&o.fall)breakCostume(o)
 else if(bits&1)severHead(o)
 scorchBody(o,torn?1:.15+.5*power/60)
 if(bits)addCut(o,bits)
 trimLimbs()
 // Throw what is left of the body, then let the shared ragdoll settle it.
 let f=o.fall
 if(!f&&o.type==='body'){
  const d={age:.4,momentum:new V(),contact:true}
  carrySettling.delete(o);releaseJoints(o,d);carrySettling.set(o,d);f=d.proxy.fall
 }
 if(f&&!f.sim){
  const kick=away.clone().multiplyScalar(3.6*force);kick.y=2.9*force
  for(const n of f.body)n.old.copy(n.p).addScaledVector(kick,-dollFixedDt)
 }
 // Already falling: the solver has the body, so the blast pushes that.
 else if(f?.sim?.world)throwFalling(o,f,away,force)
 if(!torn||prefs.effects<2||camera.position.distanceToSquared(mid)>bleedRange**2)return
 contactSpray(mid,true)
 // The long spatter rays cost the most, so a crowd shares a few of them.
 if(elapsed!==gibBurstAt){gibBurstAt=elapsed;gibBursts=0}
 if(gibBursts++<3)headBurst(o,away.clone().addScaledVector(upAxis,.35),mid)
 for(let i=0;i<26;i++){
  const v=away.clone().multiplyScalar(fxr(.5,5)).add(new V(fxr(-2.6,2.6),fxr(1,5),fxr(-2.6,2.6)))
  throwPiece(mid.clone(),i%6===0?fxLight:i%2?fxDark:fxWet,fxr(.012,.042),fxr(9,15),v,.65)
 }
 for(let i=0;i<9;i++){const a=fxr(0,TAU),d=fxr(.3,2.6);queueSplat(mid.x+d*cos(a),mid.z+d*sin(a),fxr(.22,.55),.15+d*.14)}
}
function throwFalling(o,f,away,force){
 for(const part of f.sim.bodies){
  const v=part.body.linvel(),k=force*(part.a==='Hips'?1:.85)
  part.body.setLinvel(new V(v.x+3.6*k*away.x,v.y+2.9*k,v.z+3.6*k*away.z),true)
  if(/(ForeArm|(Left|Right)Leg)$/.test(part.a)&&boneRegion(part.a)&(o.cut|0)){
   for(let i=0;i<part.body.numColliders();i++)part.body.collider(i).setSensor(true)
   part.body.setGravityScale(0,true)
  }
 }
 // Leave time to land again before the pose is kept.
 const late=f.time-1.1
 if(late>0){f.startTime-=late;f.time-=late}
 f.landed=false
}
// Kept bodies have no fall to pass to breakCostume, so the neck is closed here.
function severHead(o){
 gibSkin(o).traverse(m=>{if(patrolMaskParts.has(m.name)&&m.visible){m.userData.covered=true;m.visible=prefs.effects<2}})
 const neck=gibBone(o,'Neck'),s=stumpArt(.072),size=neck.getWorldScale(new V()),top=gibBone(o,'HeadTop_End')
 const holder=new T.Group()
 holder.name='canopy_trim';holder.userData.fxPart=holder.userData.showCut=true;holder.visible=prefs.effects>1
 const dir=neck.worldToLocal(top.getWorldPosition(new V()))
 if(dir.lengthSq()>1e-8)holder.quaternion.setFromUnitVectors(upAxis,dir.normalize())
 holder.scale.set(1/abs(size.x||1),1/abs(size.y||1),1/abs(size.z||1));holder.add(s);neck.add(holder)
}
// Called by popToken on the machine that owns the fight.
function blastBodies(p,pulse,killed){
 const jobs=[]
 for(const a of everybody())if(a.fall&&!a.player&&!a.partner&&a!==basinPeer&&a.hp<=0){
  const n=killed.get(a)||pulse(a.fall.nodes.Hips.p,.15)
  if(n)jobs.push([a,bodyId(a),n])
 }
 for(const o of fieldObjects.values())if(o.type==='body'&&!o.owner){
  const n=pulse(bodyCenter(o)||o.position,.1);if(n>25)jobs.push([o,o.id,n])
 }
 for(const [o,id,n] of jobs){
  const seed=1+Math.floor(Math.random()*2e9),bits=n>60?chooseCut(o,n,p,seed):0 // too far to tear: singed and thrown only
  dismember(o,id,bits,p,seed,n)
  if(basin?.host)sendBasin({t:'gib',id,bits,p:p.toArray(),seed,n})
 }
 // Loose pieces get thrown again.
 for(const o of fieldObjects.values())if(o.type==='limb'&&!o.owner&&!o.flight){
  const n=pulse(o.position,.1)
  if(!n)continue
  const v=o.position.clone().sub(p);v.y=0;v.normalize().multiplyScalar(5*n/blastPower);v.y=5*n/blastPower
  applyToss(o,o.position.clone().addScaledVector(upAxis,.05),v)
  if(basin?.host)sendToss(o,v,1)
 }
}
function receiveGib(m){
 if(typeof m.id!=='string'||!/^body\d+\/\d+$/.test(m.id)||!Number.isInteger(m.bits)||m.bits<0||m.bits>31||
   !trailVector(m.p)||!Number.isInteger(m.seed)||!Number.isFinite(m.n)||m.n<=0||m.n>blastPower)return
 const [i,gen]=m.id.slice(4).split('/').map(Number),a=bodyActor(i),body=fieldObjects.get(m.id)
 if(body?.type==='body'){dismember(body,m.id,m.bits,new V().fromArray(m.p),m.seed,m.n);return}
 if(!a||a.player||(a.generation||0)!==gen)return
 if(a.fall)dismember(a,m.id,m.bits,new V().fromArray(m.p),m.seed,m.n)
 else if(a.hp>0)a.pendingGib=m
}
function releaseGib(a){const m=a.pendingGib;a.pendingGib=null;if(m&&a.fall)receiveGib(m)}
function trimLimbs(){
 const all=[...fieldObjects.values()].filter(o=>o.type==='limb'&&!o.owner)
 for(let i=0;i<all.length-gibLimit;i++)discardObject(all[i])
}
function freeLimb(o){
 o.root.traverse(m=>{if(m.userData.baked){m.geometry.dispose();m.material.dispose()}})
}

// Flight, bounce and rest. The long axis turns to lie along the ground.
const gibQ=new T.Quaternion(),gibAxis=new V(),gibFlat=new V()
function stepLimb(o,dt){
 const f=o.flight,p=o.root.position,close=prefs.effects>1&&camera.position.distanceToSquared(p)<bleedRange**2
 for(let left=min(dt,.1);left>0&&o.flight;left-=1/60){
  const h=min(left,1/60)
  f.age+=h;f.v.y-=9.81*h
  const floor=solidY(p.x,p.z,p.y),wet=p.y<0&&floor<-.05
  if(wet){if(!f.splash){f.splash=true;splash(p.x,p.z,1.1)}f.v.multiplyScalar(Math.exp(-4*h))}
  const len=f.v.length()*h,before=p.y
  let shelf=false
  if(len>.0005){
   const dir=f.v.clone().normalize(),gap=obstacle(p,dir,len+o.r)
   if(gap<len+o.r&&p.y+dir.y*gap>solidY(p.x+dir.x*gap,p.z+dir.z*gap,p.y)+.03){
    // Blocked only from below means the top of a rock, crate or log.
    const side=new V(f.v.x,0,f.v.z),run=side.length()
    shelf=f.v.y<0&&(run<.05||obstacle(p,side.divideScalar(run),run*h+o.r)>=run*h+o.r)
    if(shelf){p.x+=f.v.x*h;p.z+=f.v.z*h}
    else{
     f.v.x*=-.3;f.v.z*=-.3;f.spin.multiplyScalar(.6)
     if(close&&f.hits++<3){wallGib(p,dir,gap);noise(190,.12,.16)}
    }
   }else p.addScaledVector(f.v,h)
  }
  const ground=solidY(p.x,p.z,p.y)+o.r,top=shelf?p.y:rockTop(p,before-o.r)+o.r,y=max(ground,top)
  shelf=top>ground&&p.y<=top
  gibAxis.copy(f.spin);const w=gibAxis.length()
  if(w>.001)o.root.quaternion.premultiply(gibQ.setFromAxisAngle(gibAxis.divideScalar(w),w*h))
  if(p.y>y&&f.age<12)continue
  p.y=y
  if(f.v.y<-.8){
   if(f.landed===undefined||f.hits<3){
    f.hits++
    const gain=.3/(1+.35*camera.position.distanceTo(p))
    noise(170,gain,.15);noise(900,gain*.5,.1,.03)
    if(close)queueSplat(p.x,p.z,fxr(.2,.38),0)
   }
   f.landed=true;f.v.y*=-.27
  }else f.v.y=0
  const drag=Math.exp(-h*(f.v.y>.2?4:13));f.v.x*=drag;f.v.z*=drag;f.spin.multiplyScalar(Math.exp(-h*9))
  layLimb(o,1-Math.exp(-h*11))
  if(f.v.lengthSq()<.05||f.age>9){
   layLimb(o,1);p.y=shelf?p.y:ground-o.r*.08;o.flight=null
   if(prefs.effects>1&&!shelf)wetSurface(p.clone(),o.part.bit===1?.25:.3)
   if(basin?.host)sendBasin({t:'field',op:'rest',id:o.id,x:p.x,y:p.y,z:p.z,side:1,at:fieldTime()})
  }
 }
 if(o.flight&&close&&!f.landed&&(f.drip-=dt)<0){
  f.drip=.022
  const cut=new V(o.uniform.value.x,0,0).applyQuaternion(o.root.quaternion).add(p)
  bloodDrop(cut,f.v.clone().multiplyScalar(.45).add(new V(fxr(-.6,.6),fxr(-.2,.8),fxr(-.6,.6))),fxr(.005,.013))
 }
}
// Rays skip round obstacles when a piece falls almost straight down on them.
function rockTop(p,foot){
 let top=-Infinity
 for(const s of solids)if(!s.grove&&!s.treeID&&s.top<=foot+.03&&s.top>top&&hypot(p.x-s.x,p.z-s.z)<s.r)top=s.top
 return top
}
function layLimb(o,k){
 const p=o.root.position,e=.18
 gibAxis.set(1,0,0).applyQuaternion(o.root.quaternion)
 gibFlat.set(gibAxis.x,0,gibAxis.z);if(gibFlat.lengthSq()<1e-4)gibFlat.set(1,0,0);gibFlat.normalize()
 gibFlat.y=clamp((solidY(p.x+gibFlat.x*e,p.z+gibFlat.z*e,p.y)-solidY(p.x-gibFlat.x*e,p.z-gibFlat.z*e,p.y))/(2*e),-.8,.8)
 gibQ.setFromUnitVectors(gibAxis,gibFlat.normalize())
 o.root.quaternion.premultiply(new T.Quaternion().slerp(gibQ,k))
}
function wallGib(p,dir,gap){
 const hit=surfaceShot(p.clone(),dir,gap+.25)
 if(hit.distance<gap+.25&&hit.kind!=='earth'&&hit.kind!=='water')
  wallSplat(hit,p.clone().addScaledVector(dir,hit.distance),dir,fxr(.35,.6))
}
// Heat fades over several seconds, with thin smoke while it lasts.
let gibSmoke=0
function cool(age){return max(0,1-age/9)}
function smokeFrom(p,heat){
 const m=new T.SpriteMaterial({map:glow,color:0x55514c,transparent:true,depthWrite:false,opacity:.1})
 const s=new T.Sprite(m);scene.add(s);s.position.copy(p);s.position.x+=fxr(-.1,.1);s.position.z+=fxr(-.1,.1)
 steam.push({s,time:0,v:new V(fxr(-.08,.08),fxr(.35,.7)*(.5+heat),fxr(-.08,.08))})
}
function stepGibs(dt){
 const puff=(gibSmoke+=dt)>.16&&prefs.effects>1
 if(puff)gibSmoke=0
 const near=p=>camera.position.distanceToSquared(p)<200
 for(const o of fieldObjects.values()){
  if(o.type==='limb'){
   const heat=cool(elapsed-o.born);o.uniform.value.y=heat
   if(!o.owner&&o.flight)stepLimb(o,dt)
   if(puff&&heat>0&&!o.owner&&near(o.root.position)&&Math.random()<.6)smokeFrom(o.root.position,heat)
  }else if(o.type==='body'&&o.burnAt!==undefined&&o.clothFX?.burn.value.x){
   const heat=cool(elapsed-o.burnAt);o.clothFX.burn.value.y=heat
   if(puff&&heat>0&&near(o.position))smokeFrom(bodyCenter(o)||o.position,heat)
  }
 }
 for(const a of everybody())if(a.burnAt!==undefined&&a.clothFX?.burn.value.x){
  const heat=cool(elapsed-a.burnAt);a.clothFX.burn.value.y=heat
  if(puff&&heat>0&&a.root.visible&&near(a.root.position))smokeFrom(a.chest.getWorldPosition(new V()),heat)
 }
}
// Impact effects changed: show or hide cuts on every body.
function syncGibs(){
 for(const a of everybody())if(!a.player&&a.skin&&a.cut)showCut(a)
 for(const o of fieldObjects.values())if(o.type==='body'&&o.cut)showCut(o)
}

// Throwing a carried piece. The host checks the owner, range and speed.
function tossLimb(){
 if(carrying?.type!=='limb'||liftClock<.25)return
 const p=camera.position.clone().addScaledVector(forward(),.45),v=forward().multiplyScalar(8.6).addScaledVector(upAxis,1.9).add(player.vel)
 p.y-=.12
 const m={t:'order',op:'toss',id:carrying.id,x:p.x,z:p.z,p:p.toArray(),v:v.toArray()}
 fireWait=.4;noise(520,.14,.2)
 if(basin?.guest)sendBasin(m);else authorizeToss(m,1)
}
function validToss(m){return trailVector(m.p)&&trailVector(m.v)&&hypot(...m.v)<17}
function sendToss(o,v,side){
 const p=o.root.position
 sendBasin({t:'field',op:'toss',id:o.id,side,x:p.x,z:p.z,p:p.toArray(),v:v.toArray(),at:fieldTime()})
}
function authorizeToss(m,side){
 const actor=side===1?player:basinPeer,o=fieldObjects.get(m.id)
 if(o?.type!=='limb'||o.owner!==side||!validToss(m)||new V().fromArray(m.p).distanceTo(actor.root.position)>3.2)return
 const p=new V().fromArray(m.p),v=new V().fromArray(m.v)
 applyToss(o,p,v);sendToss(o,v,side)
}
function applyToss(o,p,v){
 if(o.owner)releaseLoad(o)
 carrySettling.delete(o);o.transit=null
 o.root.position.copy(p);o.position=o.root.position;o.root.scale.setScalar(1);o.root.visible=true
 o.flight={v:v.clone(),spin:new V(v.z,fxr(-3,3),-v.x).multiplyScalar(1.1),age:0,hits:0,drip:0}
}
