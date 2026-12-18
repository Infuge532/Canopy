// Expedition.blend. Both wrists, prop release, eye response and optical envelopes
// share the same timebase. Interpolate at display rate, including 120 Hz.
const expeditionArt=DATA.expedition,trailRig=group(overlay),trailGloves=[],trailModels=[],trailHidden=[]
trailRig.visible=false
function trailFrame(rows,t){
 let u=clamp(t*expeditionArt.fps,0,rows.length-1),i=Math.floor(u),s=rows[i]
 return u===i?s:s.map((v,j)=>mix(v,rows[i+1][j],u-i))
}
function trailPose(o,p,i){
 o.position.fromArray(p,i)
 o.rotation.set(p[i+3],p[i+4],p[i+5],'YXZ')
}
function prepareTrailArt(){
 const ink=[0x262924,0x736c45,0xe99735,0xddd7bf,0x404745]
 for(let list of expeditionArt.models){
  let model=group(trailRig),batches=new Map()
  for(let a of list){
   let geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(a.v,3))
   geo.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));geo.setIndex(a.i)
   if(!batches.has(a.mat))batches.set(a.mat,[])
   batches.get(a.mat).push(geo)
  }
  for(let [name,parts] of batches){
   let j=['Graphite','Moss','Traffic','Ash','Gunmetal'].indexOf(name.split(' ')[0])
   let m=mesh(model,merge(parts),std(ink[j],{metalness:j===4?.62:.16,roughness:j===4?.4:.63}))
   m.receiveShadow=true
   for(let g of parts)g.dispose()
  }
  model.visible=false;trailModels.push(model)
 }
 for(let side of [-1,1]){
  let palm=freeHand.clone(),arm=group(trailRig)
  trailRig.add(palm);addFittedSleeve(arm)
  palm.visible=true;palm.scale.set(.84*side,.84,.84)
  trailGloves.push({palm,arm,side})
 }
}
function restoreTrailHands(){
 for(let o of trailHidden)o.visible=true
 trailHidden.length=0;trailRig.visible=false
}
function trailHands(){
 if(collapse||!heldToken&&!bearGrip)return
 let pin=bearGrip,hold=heldToken
 let name=pin?(pin.time<28/60?'Brace':'Resist'):hold.take
 let time=pin?(pin.time<28/60?pin.time:(pin.time-28/60)%1.4):hold.time
 let sample=trailFrame(expeditionArt.takes[name],time)
 for(let g of overlay.children)if(g!==trailRig&&!g.isLight&&g.visible){trailHidden.push(g);g.visible=false}
 trailRig.visible=true
 trailRig.position.set(-swayX*.22,-.007*runWeight+.003*sin(now*3)+.006*sin(walk*2)*runWeight,0)
 trailRig.rotation.z=.003*cos(now*2.7)-tilt*.5
 for(let {palm,arm,side} of trailGloves){
  let i=side<0?0:7
  trailPose(palm,sample,i)
  let weights=palm.children[0].morphTargetInfluences
  weights.fill(0);weights[0]=1-sample[i+6];weights[1]=pin?.12:side<0?.14:.04
  tether(arm,palm.position,new V(side*.36,-.454,-.045))
 }
 for(let [k,o] of trailModels.entries()){
  o.visible=!pin&&!hold.craft&&k===hold.kind&&!hold.released
  if(o.visible)trailPose(o,sample,14)
 }
 craftHandModel(trailRig,sample,hold,pin)
}
const embers=[],burstCircle=new T.RingGeometry(.92,1,56),cinderShape=new T.IcosahedronGeometry(1,0)
function plumeMap(){
 // Tileless multi-scale opacity. Different billow rotations keep the plume irregular.
 return canvasTex(256,256,(c,w,h)=>{
  let im=c.createImageData(w,h),a=im.data
  let u=418,draw=()=>((u=(Math.imul(u,1664525)+1013904223)>>>0)/4294967296)
  let fields=[4,8,16,32,64,128].map(n=>[n,Float32Array.from({length:(n+1)**2},draw)])
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let value=0,amp=.56
   for(let [n,f] of fields){
    let X=x/w*n,Y=y/h*n,i=(X|0)+(Y|0)*(n+1),s=smooth(X%1),t=smooth(Y%1)
    value+=amp*mix(mix(f[i],f[i+1],s),mix(f[i+n+1],f[i+n+2],s),t);amp*=.59
   }
   let off=4*(x+y*w),r=hypot(x-128,y-128)/126
   let v=clamp(.15+value+.2*(.5-y/h))
   a[off]=a[off+1]=a[off+2]=255*v;a[off+3]=255*smooth(1.45*(1-r)+value*1.77-1.05)*smooth((1-r)*4)
  }
  c.putImageData(im,0,0)
 })
}
// One light serves every explosion and is always in the scene. Adding a light per
// blast changed the light count, which rebuilt every material and froze the game.
const bloomLamp=new T.PointLight(0xff9146,0,8);scene.add(bloomLamp)
let bloomOwner=null
function buildBloom(){
 let root=group(scene),flecks=[]
 let ring=mesh(root,burstCircle,flat(0xffdba1,{side:T.DoubleSide,transparent:true,depthWrite:false}))
 ring.rotation.x=-PI/2;ring.position.y=.13
 const bands=[thermalBand(root,1),thermalBand(root,0)]
 const flare=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:0xffdfab}))
 flare.position.y=.6;root.add(flare);flare.renderOrder=5
 for(let i=0;i<34;i++){
  let o=mesh(root,cinderShape,flat([0x3d301c,0xead99e,0x574124,0x362813,0x546832][i%5]))
  let a=i*2.4,b=.97+(i*13%17)/4
  flecks.push({o,x:sin(a)*b,z:cos(a)*b,y:1+(i*9%20)/5})
 }
 return {root,bands,flare,flecks,ring}
}
function lightBloom(p){
 let distance=p.distanceTo(camera.position)
 if(distance>66)return
 let a=embers.find(x=>!x.root.visible)
 if(!a){
  if(embers.length>=8)a=embers.reduce((x,y)=>x.t>y.t?x:y)
  else embers.push(a=buildBloom())
 }
 bloomOwner=a;bloomLamp.position.copy(p).y+=.54
 a.root.visible=true;a.t=0;a.root.position.copy(p);a.root.rotation.y=now*20
 lastWave=a;trailScorch(p);afterSound(distance)
 let v=1/(1+distance*.09)
 tone(117,28,.82*v,.55);noise(127,.81*v,.86);noise(1540,.34*v,.17);noise(401,.49*v,.48,.06)
 tone(66,30,.32*v,1.2,.13);noise(226,.18*v,1.5,.18)
 shake=max(shake,.074*v*(prefs.motion===0?.19:1))
 if(p.y<.18)splash(p.x,p.z,2.25)
 stepBloom(a,0)
}
function stepBloom(a,dt){
 if(!a.root.visible)return
 a.t+=dt
 if(a.t>166/60){a.root.visible=false;if(bloomOwner===a)bloomLamp.intensity=0;return}
 const [fire,power,width,smoke,alpha,lift,ring,opacity,,travel,fall]=trailFrame(expeditionArt.bloom,a.t)
 const flash=1-smooth((a.t-.018)/.043)
 if(bloomOwner===a)bloomLamp.intensity=max(0,power)*24+flash*61
 a.flare.visible=flash>.01
 a.flare.material.opacity=flash*.86
 a.flare.scale.setScalar(2.43+1.66*(1-flash))
 a.ring.scale.setScalar(4*ring);a.ring.material.opacity=opacity*.13;a.ring.visible=opacity>.001
 placeThermal(a)
 for(let [i,{o,x,z,y}] of a.flecks.entries()){
  let h=.06+y*travel-fall*5.48
  o.visible=h>0&&a.t<1.16&&(i%3===0||a.t<.65)
  if(!o.visible)continue
  o.position.set(x*travel,h,z*travel)
  o.quaternion.setFromUnitVectors(upAxis,new V(x,y-fall*13,z).normalize())
  if(i%5===4){o.rotateX(a.t*13+i);o.scale.set(.062,.014,.123)}
  else o.scale.set(.017,.023+.087*max(0,1-travel),.017).multiplyScalar(i%3?1:2.26)
 }
}
