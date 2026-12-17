// The Blender origin sits at the gate's right-hand tie. All tracks share
// the cinematic clock, even after a network catch-up or a slow frame.
const RescueSaw=(()=>{
 let root,tracks,saw,dust,left,right,last=-1,beats,loading
 const palmFrame=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
  new V(-1,0,0),new V(0,0,-1),new V(0,-1,0)))
 function limb(side){
  const palm=freeHand.clone(),arm=group(root)
  palm.name=side<0?'Bamboo grasp':'Handle grasp'
  arm.name=side<0?'Brace sleeve':'Saw sleeve'
  root.add(palm);palm.visible=true
  addFittedSleeve(arm)
  const scale=side<0?1.045:.965
  palm.scale.set(-side*scale,scale,scale)
  return {palm,arm,side,weights:palm.children[0].morphTargetInfluences}
 }
 async function prepare(){
  if(!loading)loading=glb('saw').then(g=>{
   root=group(scene);root.name='Break the lashing';root.visible=false
   tracks=new Map()
   for(const clip of g.animations)for(const tr of clip.tracks)tracks.set(tr.name,tr.createInterpolant())
   for(const n of ['Brace','Saw','ElbowL','ElbowR','Pressure','Stroke'])
    if(!tracks.has(n+'.position'))throw Error('Missing gate gesture '+n)
   saw=g.scene.getObjectByName('Saw')
   root.add(saw)
   saw.traverse(m=>{if(m.isMesh)m.receiveShadow=true})
   left=limb(-1);right=limb(1)
   const chip=g.scene.getObjectByName('Splinter')
   dust=new T.InstancedMesh(chip.geometry,chip.material,84)
   dust.name='Sawdust';dust.count=0;dust.frustumCulled=false;root.add(dust)
   // Emit once near each peak of sliding speed, independent of frame rate.
   beats=[]
   for(let i=0;i<1021;i++){
    const t=i/60,x=tracks.get('Stroke.position').evaluate(t)[0]
    if(x>beats.length+.26)beats.push(t)
   }
  })
  return loading
 }
 function hide(){last=-1;if(root)root.visible=false}
 const point=(name,t)=>new V().fromArray(tracks.get(name+'.position').evaluate(t))
 function grip(limb,anchor,elbow,press,squeeze,turn){
  const {palm,arm,weights,side}=limb
  palm.quaternion.copy(palmFrame)
  // In wrist space +Y runs through the knuckles and +Z toward the pinkie.
  palm.rotateZ(turn)
  if(side>0)palm.quaternion.premultiply(saw.quaternion)
  const socket=new V(-.029,.074,-.009).multiply(palm.scale).applyQuaternion(palm.quaternion)
  palm.position.copy(anchor).sub(socket)
  weights.fill(0)
  weights[0]=side<0?.19+.51*(1-press):.044-.024*press
  for(let i=0;i<5;i++){
   const lag=side<0?(1-smooth((press-i*.043)/.80))*.16:.015
   weights[i+3]=lag+(.044-.032*squeeze)*(1-.099*i)
  }
  tether(arm,palm.position,elbow)
  arm.scale.x=arm.scale.z=.965
 }
 function rasp(t,i){
  if(i%7===0)noise(440,.092,1.01,0,-.12)
  const pitch=i%2?1560:1930,pan=.29
  noise(pitch,.38,.256,0,pan,false,.89)
  noise(713,.16,.184,.019,pan,false,1.31)
  for(let j=0;j<6;j++)noise(pitch*1.62,.094,.052,.011+j*.022,pan,false,1.29)
  tone(156+i%4*11,94,.018,.183,.016,pan,'triangle')
 }
 const chipObject=new T.Object3D()
 function fibres(t,depth){
  let n=0
  for(let i=0;i<=beats.length;i++){
   const snap=i===beats.length,start=snap?14.5:beats[i]
   const age=t-start
   if(age<0||age>1.08)continue
   if(start>last&&last>0&&t-last<.46){
    if(snap){
     noise(243,.52,.27,0,.26);noise(2600,.31,.114,.013,.24)
     tone(136,57,.091,.28,0,.14,'triangle')
    }else rasp(t,i)
   }
   for(let j=0;j<(snap?28:12)&&n<84;j++){
    const h=age-j*.004;if(h<0)continue
    const k=i*42+j,d=sin(k*19.4),r=cos(k*32.9)
    const y=.006+h*(.39*r+.1)-4.71*h*h
    if(y< -1.032)continue
    chipObject.position.set(.039+.047*d+h*(d*.32+(i%2?-.09:.09)),y,.087-.038*depth+h*(.19+.15*sin(k)))
    chipObject.rotation.set(k+h*12,h*16-k*1.23,k+h*31)
    chipObject.scale.setScalar((snap?.74:.36)+.18*r)
    chipObject.updateMatrix();dust.setMatrixAt(n++,chipObject.matrix)
   }
  }
  dust.count=n;dust.instanceMatrix.needsUpdate=true
 }
 function frame(t,cut){
  if(!root||t<6||t>15.64){hide();return}
  root.visible=true;root.position.copy(cut)
  const ctrl=point('Pressure',t),stroke=point('Stroke',t)
  saw.position.copy(point('Saw',t))
  saw.quaternion.fromArray(tracks.get('Saw.quaternion').evaluate(t))
  const brace=point('Brace',t)
  grip(left,brace,point('ElbowL',t),ctrl.x,ctrl.z,.246*(1-ctrl.x)+.07)
  grip(right,saw.position,point('ElbowR',t),ctrl.y,ctrl.z,-.059-.035*ctrl.z)
  saw.visible=right.arm.visible=right.palm.visible=t>=6.28&&t<15.16
  left.arm.visible=left.palm.visible=t<15.11
  if(last>0&&last<6.68&&t>=6.68)noise(830,.13,.38)
  fibres(t,stroke.y)
  last=t
 }
 return {prepare,frame,hide}
})()
