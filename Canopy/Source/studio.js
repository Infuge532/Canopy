let loader=new G.GLTFLoader(),models=await Promise.all(input.map(d=>loader.parseAsync(Uint8Array.from(atob(d),c=>c.charCodeAt(0)).buffer,'')))
let scene=new T.Scene(),cam=new T.OrthographicCamera(-2,2,1.075,-1.075,.01,100),renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(1300,700);renderer.setClearColor(0x9b9b95)
cam.position.set(0,1,5);let sun=new T.DirectionalLight(0xfff1d9,2.6);sun.position.set(-2,3,4)
scene.add(sun,new T.HemisphereLight(0xeef6ff,0xffeac8,2.2))
for(let [i,m] of models.entries()){
let s=m.scene;scene.add(s);
if(i<2){
let sm;s.traverse(o=>{if(o.isSkinnedMesh&&!sm)sm=o})
console.log('bind',sm.bindMatrix.elements.join(' '))
for(let [idx,b] of sm.skeleton.bones.entries())if(/Hips|LeftArm(_0\d+)?$|Spine2|LeftFoot|RightUpLeg|Head(_0\d+)?$/.test(b.name)){
let m=sm.skeleton.boneInverses[idx].clone().invert(),v=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3()
m.decompose(v,q,sc)
console.log(b.name,[...v.toArray(),...q.toArray(),sc.x].map(k=>+k.toFixed(4)).join(' '))}
s.traverse(o=>{if(o.isSkinnedMesh)console.log(o.name,o.material.name)})
}
if(i===2)s.rotation.y=Math.PI/2;s.updateMatrixWorld(true)
if(i===1){let mix=new T.AnimationMixer(s);mix.clipAction(m.animations.find(a=>a.name=='ready_idle')).play(); mix.update(.1);s.updateMatrixWorld(true)}
let v=new T.Vector3(),bb=new T.Box3().setFromObject(s,true)
console.log('bounds',i,bb.min.toArray().join(' '),bb.max.toArray().join(' '))
s.traverse(o=>{if(o.isBone&&/Hips|RightHand(_0\d+)?$|LeftArm(_0\d+)?$|Spine2|LeftFoot|Head/.test(o.name))console.log(o.name,o.getWorldPosition(v).toArray().map(x=>x.toFixed(3)).join(' '))})
let sc=(i===2?.91:1.9)/(bb.max.y-bb.min.y);s.scale.setScalar(sc);s.position.set((i-1)*1.32-(bb.max.x+bb.min.x)*.5*sc,.03-bb.min.y*sc,-(bb.max.z+bb.min.z)*.5*sc)
}
{
let o=models[0].scene.getObjectByName('Object_115'),prefix='mixamorigRightHand'
let joint=n=>o.skeleton.bones.find(b=>b.name.startsWith(prefix+n+'_')).getWorldPosition(new T.Vector3())
let wrist=joint(''),index=joint('Index1'),pinky=joint('Pinky1'),knuckle=joint('Middle1')
let forward=pinky.clone().sub(index).normalize(),up=knuckle.clone().sub(wrist)
let side=up.clone().cross(forward).normalize()
up.crossVectors(forward,side).normalize()
let center=wrist.clone().lerp(knuckle,.7).addScaledVector(side,-.17*wrist.distanceTo(knuckle))
let scale=.107/index.distanceTo(pinky)
for(let n of ['','Index1','Pinky1','Middle1','Middle2','Middle3','Middle4','Thumb3','Thumb4']){
let a=joint(n).sub(center).multiplyScalar(scale)
console.log('palm',n,...[side,up,forward].map(c=>a.dot(c).toFixed(3)))}
}
renderer.render(scene,cam);document.body.appendChild(renderer.domElement)
