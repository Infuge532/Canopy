// Blender-authored shape keys, sampled at 60 Hz, with a damped response for
// each digit. Palm space uses the suit's existing texture and skin topology.
const handArt=typeof DATA.handMotion==='string'?JSON.parse(DATA.handMotion):DATA.handMotion
const digitState=new WeakMap()
function prepareDigitChannels(g){
 if(!handArt?.weights||g.index.count!==handArt.topology)return
 // All additive channels are relative to Grab. The three original poses
 // remain directly addressable by the item, movement and interaction rigs.
 for(let mask of handArt.weights){
  for(let k of ['position','normal']){
   const rest=g.attributes[k],flat=g.morphAttributes[k][2],out=rest.clone()
   for(let j=0;j<mask.length;j+=2){
    let i=mask[j],w=mask[j+1]*.001
    out.setXYZ(i,mix(rest.getX(i),flat.getX(i),w),mix(rest.getY(i),flat.getY(i),w),mix(rest.getZ(i),flat.getZ(i),w))
   }
   g.morphAttributes[k].push(out)
  }
 }
}
function fitHandPanels(palm){
 if(!handArt?.detail||leftPalm.morphTargetInfluences.length<8)return
 const {points,faces,colors,palette}=handArt.detail,g=new T.BufferGeometry()
 g.setIndex(faces);g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const uv=new Float32Array(points.length/3*2),color=new Float32Array(points.length)
 for(let i=0;i<points.length/3;i++){
  uv[2*i]=(points[3*i]+points[3*i+2])*8
  uv[2*i+1]=points[3*i+1]*8
 }
 for(let i=0;i<faces.length;i++)color.set(palette[colors[Math.floor(i/3)]],faces[i]*3)
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setAttribute('color',new T.BufferAttribute(color,3))
 g.computeVertexNormals()
 let lining=std(0xffffff,{vertexColors:true,roughness:.86,side:T.DoubleSide,map:fabric,normalMap:maps.fabric_leather_01_norm,normalScale:new T.Vector2(.30,.30)})
 let pads=mesh(palm,g,lining)
 pads.name='Canopy | Flexible knuckle pads'
 leftPalm.userData.canopyGlove=true
}
function fingerClip(palm){
 if(traversal?.ladder)return ['grasp',.8]
 if(traversal||rolling)return ['brace',traversal?.phase??rolling.phase]
 if(pickupTime>0)return ['grasp',1-pickupTime/.52]
 if(carrying)return ['grasp',clamp(liftClock/.78)]
 if(reload>0)return ['relax',1-reload/1.56]
 if(useFX)return ['grasp',clamp(useFX.age/max(.01,useFX.duration))]
 let side=palm.scale.x>0?1:-1
 if(typeof fists!=='undefined'&&fists.some(f=>f.palm===palm)){
  if(clasp>.06&&side<0)return ['grasp',clamp(clasp)]
  if(exchange?.side===side)return ['hold',exchange.t]
  return ['rest',(now*.39+.133*side+1)%1]
 }
 if(typeof viewHands!=='undefined'&&viewHands.some(f=>f.palm===palm))return ['hold',(now*.65+.105*side+1)%1]
 return ['rest',(now*.36+.07*side+1)%1]
}
function applyFingerDynamics(dt){
 if(!handArt?.samples||!leftPalm?.userData.canopyGlove||!overlay.visible)return
 overlay.traverseVisible(m=>{
  if(!m.userData.canopyGlove)return
  let w=m.morphTargetInfluences
  if(m.geometry!==leftPalm.geometry){
   // Fruit uses a pressure-fitted shell with its own three controls.
   w.length=m.geometry.morphAttributes.position.length
   return
  }
  const palm=m.parent
  let [name,phase]=fingerClip(palm)
  let sample=handArt.samples[name],frame=clamp(phase)*(sample.length-1)
  let a=Math.floor(frame),b=min(sample.length-1,a+1)
  let s=digitState.get(m)
  if(!s||s.round!==round){
   s={round,value:new Float32Array(5),velocity:new Float32Array(5),previous:palm.position.clone(),speed:0}
   digitState.set(m,s)
  }
  // A short, limited inertial response follows the wrist. Clamp gain on
  // teleport and equipment transitions and substep for slow display modes.
  let speed=min(2,palm.position.distanceTo(s.previous)/max(dt,.008))
  s.previous.copy(palm.position)
  let accel=clamp((speed-s.speed)/max(dt,.008),-18,18)
  s.speed=mix(s.speed,speed,1-Math.exp(-dt*15))
  let budget=clamp(1-w[0]-w[1]-w[2]),k=prefs.motion??1
  for(let i=0;i<5;i++){
   let control=mix(sample[a][i],sample[b][i],frame-a)
   let gain=1-i*.064,rate=32-i*2.7
   let goal=clamp(control-k*gain*(accel*.00095+runWeight*.015),0,.165)
   for(let remain=min(dt,.1);remain>0;remain-=1/120){
    let h=min(remain,1/120)
    s.velocity[i]+=(rate*rate*(goal-s.value[i])-1.46*rate*s.velocity[i])*h
    s.value[i]+=h*s.velocity[i]
   }
   w[i+3]=min(budget,clamp(s.value[i],0,.18))
  }
 })
}
