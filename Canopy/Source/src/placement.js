// start baked placement
const placementTrack=[[0.08,-0.227,-0.486,0.16,-0.21,-0.07,-0.087,0.001,0.093,-1.09,-0.18,-0.38,0.087,0.001,0.093,-1.09,0.18,0.38,0.36],[0.07938,-0.22518,-0.48304,0.15767,-0.20915,-0.06896,-0.087,0.001,0.093,-1.09,-0.17895,-0.37851,0.087,0.001,0.093,-1.09,0.17895,0.37851,0.35704],[0.07766,-0.22021,-0.47563,0.15144,-0.20673,-0.06615,-0.087,0.001,0.093,-1.09,-0.17619,-0.37456,0.087,0.001,0.093,-1.09,0.17619,0.37456,0.34963],[0.07506,-0.21285,-0.466,0.14243,-0.20293,-0.06206,-0.087,0.001,0.093,-1.09,-0.17226,-0.36894,0.087,0.001,0.093,-1.09,0.17226,0.36894,0.34],[0.07177,-0.20386,-0.45637,0.13177,-0.19791,-0.05718,-0.087,0.001,0.093,-1.09,-0.16771,-0.36244,0.087,0.001,0.093,-1.09,0.16771,0.36244,0.33037],[0.06802,-0.19399,-0.44896,0.12059,-0.19188,-0.052,-0.087,0.001,0.093,-1.09,-0.16311,-0.35587,0.087,0.001,0.093,-1.09,0.16311,0.35587,0.32296],[0.064,-0.184,-0.446,0.11,-0.185,-0.047,-0.087,0.001,0.093,-1.09,-0.159,-0.35,0.087,0.001,0.093,-1.09,0.159,0.35,0.32],[0.0599,-0.1745,-0.44807,0.10091,-0.17745,-0.04257,-0.087,0.001,0.093,-1.09,-0.15562,-0.34518,0.087,0.001,0.093,-1.09,0.15562,0.34518,0.32],[0.05578,-0.16556,-0.45398,0.09333,-0.1693,-0.03874,-0.087,0.001,0.093,-1.09,-0.15281,-0.34115,0.087,0.001,0.093,-1.09,0.15281,0.34115,0.32],[0.05165,-0.15711,-0.46332,0.08702,-0.16062,-0.03544,-0.087,0.001,0.093,-1.09,-0.1505,-0.33786,0.087,0.001,0.093,-1.09,0.1505,0.33786,0.32],[0.04756,-0.14909,-0.47565,0.08177,-0.15148,-0.03258,-0.087,0.001,0.093,-1.09,-0.14866,-0.33522,0.087,0.001,0.093,-1.09,0.14866,0.33522,0.32],[0.04352,-0.14143,-0.49055,0.07735,-0.14193,-0.03009,-0.087,0.001,0.093,-1.09,-0.14722,-0.33317,0.087,0.001,0.093,-1.09,0.14722,0.33317,0.32],[0.03956,-0.13405,-0.50759,0.07354,-0.13204,-0.0279,-0.087,0.001,0.093,-1.09,-0.14614,-0.33162,0.087,0.001,0.093,-1.09,0.14614,0.33162,0.32],[0.03571,-0.12689,-0.52635,0.07012,-0.12186,-0.02595,-0.087,0.001,0.093,-1.09,-0.14536,-0.33052,0.087,0.001,0.093,-1.09,0.14536,0.33052,0.32],[0.03199,-0.11989,-0.5464,0.06686,-0.11147,-0.02414,-0.087,0.001,0.093,-1.09,-0.14484,-0.32978,0.087,0.001,0.093,-1.09,0.14484,0.32978,0.32],[0.02844,-0.11296,-0.56732,0.06354,-0.10093,-0.02242,-0.087,0.001,0.093,-1.09,-0.14453,-0.32933,0.087,0.001,0.093,-1.09,0.14453,0.32933,0.32],[0.02507,-0.10605,-0.58868,0.05994,-0.09029,-0.0207,-0.087,0.001,0.093,-1.09,-0.14437,-0.3291,0.087,0.001,0.093,-1.09,0.14437,0.3291,0.32],[0.02191,-0.09909,-0.61004,0.05583,-0.07963,-0.01892,-0.087,0.001,0.093,-1.09,-0.14431,-0.32901,0.087,0.001,0.093,-1.09,0.14431,0.32901,0.32],[0.019,-0.092,-0.631,0.051,-0.069,-0.017,-0.087,0.001,0.093,-1.09,-0.1443,-0.329,0.087,0.001,0.093,-1.09,0.1443,0.329,0.32],[0.01635,-0.08476,-0.65117,0.0453,-0.05849,-0.01489,-0.087,0.001,0.093,-1.09,-0.14494,-0.32992,0.087,0.001,0.093,-1.09,0.14494,0.32992,0.32048],[0.01394,-0.07752,-0.67038,0.03895,-0.04827,-0.01265,-0.087,0.001,0.093,-1.09,-0.1467,-0.33243,0.087,0.001,0.093,-1.09,0.1467,0.33243,0.32181],[0.01178,-0.07044,-0.68853,0.03223,-0.03853,-0.01036,-0.087,0.001,0.093,-1.09,-0.14933,-0.33618,0.087,0.001,0.093,-1.09,0.14933,0.33618,0.32378],[0.00984,-0.06372,-0.70549,0.02546,-0.02946,-0.00811,-0.087,0.001,0.093,-1.09,-0.15257,-0.34081,0.087,0.001,0.093,-1.09,0.15257,0.34081,0.32622],[0.0081,-0.05754,-0.72115,0.01891,-0.02126,-0.00598,-0.087,0.001,0.093,-1.09,-0.15617,-0.34596,0.087,0.001,0.093,-1.09,0.15617,0.34596,0.32893],[0.00656,-0.05207,-0.7354,0.01289,-0.01412,-0.00405,-0.087,0.001,0.093,-1.09,-0.1599,-0.35128,0.087,0.001,0.093,-1.09,0.1599,0.35128,0.33173],[0.00519,-0.0475,-0.74813,0.00769,-0.00823,-0.0024,-0.087,0.001,0.093,-1.09,-0.16348,-0.3564,0.087,0.001,0.093,-1.09,0.16348,0.3564,0.33442],[0.00399,-0.04401,-0.75921,0.00362,-0.00379,-0.00112,-0.087,0.001,0.093,-1.09,-0.16667,-0.36096,0.087,0.001,0.093,-1.09,0.16667,0.36096,0.33682],[0.00293,-0.04178,-0.76854,0.00095,-0.00098,-0.00029,-0.087,0.001,0.093,-1.09,-0.16923,-0.36462,0.087,0.001,0.093,-1.09,0.16923,0.36462,0.33875],[0.002,-0.041,-0.776,0.0,0.0,-0.0,-0.087,0.001,0.093,-1.09,-0.1709,-0.367,0.087,0.001,0.093,-1.09,0.1709,0.367,0.34],[0.0012,-0.04116,-0.78152,0.0,0.0,-0.0,-0.087,0.001,0.093,-1.09,-0.17168,-0.36812,0.087,0.001,0.093,-1.09,0.17168,0.36812,0.34079],[0.00057,-0.0415,-0.78524,0.0,0.0,-0.0,-0.087,0.001,0.093,-1.09,-0.17261,-0.36944,0.087,0.001,0.093,-1.09,0.17261,0.36944,0.34293],[0.00015,-0.04184,-0.78734,0.0,0.0,-0.0,-0.087,0.001,0.093,-1.09,-0.17495,-0.37279,0.087,0.001,0.093,-1.09,0.17495,0.37279,0.3486],[0.0,-0.042,-0.788,0.0,0.0,-0.0,-0.087,0.001,0.093,-1.09,-0.18,-0.38,0.087,0.001,0.093,-1.09,0.18,0.38,0.36],[0.0,-0.042,-0.788,0.0,0.0,-0.0,-0.08983,0.00147,0.09303,-1.09,-0.19808,-0.40583,0.08983,0.00147,0.09303,-1.09,0.19808,0.40583,0.4325],[0.0,-0.042,-0.788,0.0,0.0,-0.0,-0.0972,0.0025,0.09325,-1.09,-0.23247,-0.45496,0.0972,0.0025,0.09325,-1.09,0.23247,0.45496,0.5775],[0.0,-0.042,-0.788,0.0,0.0,-0.0,-0.10747,0.00353,0.09384,-1.09,-0.27388,-0.51411,0.10747,0.00353,0.09384,-1.09,0.27388,0.51411,0.73125],[0.0,-0.042,-0.788,0.0,0.0,-0.0,-0.119,0.004,0.095,-1.09,-0.313,-0.57,0.119,0.004,0.095,-1.09,0.313,0.57,0.83],[0.00026,-0.04301,-0.78546,0.00044,0.00012,-0.0,-0.13033,0.00329,0.09845,-1.09,-0.34241,-0.61201,0.13033,0.00329,0.09845,-1.09,0.34241,0.61201,0.87213],[0.00102,-0.04576,-0.77837,0.00191,0.00045,-0.0,-0.14083,0.00131,0.10508,-1.09,-0.36215,-0.64021,0.14083,0.00131,0.10508,-1.09,0.36215,0.64021,0.90037],[0.00222,-0.04977,-0.7675,0.0046,0.00095,-0.0,-0.15007,-0.00172,0.11382,-1.09,-0.37416,-0.65737,0.15007,-0.00172,0.11382,-1.09,0.37416,0.65737,0.9175],[0.00381,-0.05462,-0.75363,0.00871,0.00157,-0.0,-0.15764,-0.0056,0.12361,-1.09,-0.38035,-0.66622,0.15764,-0.0056,0.12361,-1.09,0.38035,0.66622,0.9263],[0.00576,-0.05985,-0.73754,0.01444,0.00227,-0.0,-0.16309,-0.0101,0.13336,-1.09,-0.38266,-0.66951,0.16309,-0.0101,0.13336,-1.09,0.38266,0.66951,0.92954],[0.008,-0.065,-0.72,0.022,0.003,-0.0,-0.166,-0.015,0.142,-1.09,-0.383,-0.67,0.166,-0.015,0.142,-1.09,0.383,0.67,0.93],[0.01046,-0.07016,-0.70156,0.03164,0.00377,0.00121,-0.16726,-0.02016,0.14874,-1.09,-0.38009,-0.66584,0.16726,-0.02016,0.14874,-1.09,0.38009,0.66584,0.92779],[0.01296,-0.0775,-0.68185,0.0439,0.00477,0.00448,-0.16811,-0.02568,0.15384,-1.09,-0.37198,-0.65426,0.16811,-0.02568,0.15384,-1.09,0.37198,0.65426,0.91981],[0.01528,-0.08975,-0.66025,0.05937,0.00625,0.00931,-0.16863,-0.03175,0.15788,-1.09,-0.35959,-0.63656,0.16863,-0.03175,0.15788,-1.09,0.35959,0.63656,0.90406],[0.0172,-0.10961,-0.63615,0.07865,0.00845,0.01519,-0.16889,-0.03854,0.16138,-1.09,-0.34385,-0.61407,0.16889,-0.03854,0.16138,-1.09,0.34385,0.61407,0.87852],[0.01852,-0.13979,-0.60894,0.10233,0.01162,0.02159,-0.16899,-0.04623,0.1649,-1.09,-0.32568,-0.58811,0.16899,-0.04623,0.1649,-1.09,0.32568,0.58811,0.84117],[0.019,-0.183,-0.578,0.131,0.016,0.028,-0.169,-0.055,0.169,-1.09,-0.306,-0.56,0.169,-0.055,0.169,-1.09,0.306,0.56,0.79],[0.01878,-0.24016,-0.54338,0.16456,0.02167,0.03397,-0.16641,-0.06484,0.17402,-1.09,-0.2858,-0.53115,0.16641,-0.06484,0.17402,-1.09,0.2858,0.53115,0.72476],[0.01822,-0.30501,-0.5077,0.2001,0.02802,0.03926,-0.15993,-0.07499,0.17954,-1.09,-0.26633,-0.50333,0.15993,-0.07499,0.17954,-1.09,0.26633,0.50333,0.65222],[0.0175,-0.36947,-0.47425,0.23402,0.0343,0.04369,-0.1515,-0.08452,0.18493,-1.09,-0.24891,-0.47844,0.1515,-0.08452,0.18493,-1.09,0.24891,0.47844,0.58094],[0.01678,-0.4255,-0.4463,0.26272,0.03973,0.04707,-0.14307,-0.0925,0.18955,-1.09,-0.23483,-0.45833,0.14307,-0.0925,0.18955,-1.09,0.23483,0.45833,0.51944],[0.01622,-0.46503,-0.42712,0.28258,0.04356,0.04924,-0.13659,-0.09797,0.19278,-1.09,-0.22543,-0.4449,0.13659,-0.09797,0.19278,-1.09,0.22543,0.4449,0.47628],[0.016,-0.48,-0.42,0.29,0.045,0.05,-0.134,-0.1,0.194,-1.09,-0.222,-0.44,0.134,-0.1,0.194,-1.09,0.222,0.44,0.46]]
// end baked placement

const placementModels=new Map()
let placement=null,placedSeq=0
const placeableItem=k=>placementModels.has(k)
function preparePlacement(){
 placementModels.clear()
 for(let [kind,model] of Object.entries(fieldModels)){
  if(craftBuilt.includes(kind))continue
  let root=model.clone()
  root.visible=true;root.updateMatrixWorld(true)
  let box=new T.Box3()
  root.traverseVisible(m=>{
   if(!m.isMesh)return
   let b=m.geometry.boundingBox
   if(!b){m.geometry.computeBoundingBox();b=m.geometry.boundingBox}
   box.union(b.clone().applyMatrix4(m.matrixWorld))
   m.castShadow=m.receiveShadow=true
  })
  if(box.isEmpty())continue
  let mid=box.getCenter(new V()),size=box.getSize(new V())
  root.position.set(-mid.x,-box.min.y+.002,-mid.z)
  let template=new T.Group()
  template.add(root)
  placementModels.set(kind,{template,size})
 }
}
function clearPlacement(){
 placement?.ghost.removeFromParent()
 placement?.tint.dispose()
 placement=null
}
function beginPlacement(kind){
 if(carrying||useFX||collapse||traversal||restingAt||rolling||jump||meleeFX||player.hp<=0||basin?.paused)return
 if(!placeableItem(kind)||!qty(kind)){toast('Equip a stocked supply first');return}
 clearPlacement()
 let i=belt.indexOf(kind)
 if(i<0){i=weapon>2?weapon-3:3;belt[i]=kind}
 equip(i+3);cancelChopping();aim=shoot=false;inspection=0
 let ghost=placementModels.get(kind).template.clone()
 let tint=new T.MeshBasicMaterial({color:0x86ffc9,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide})
 ghost.traverse(m=>{if(m.isMesh){m.material=tint;m.castShadow=m.receiveShadow=false}})
 scene.add(ghost)
 placement={ghost,kind,tint,age:0}
 previewPlacement()
}
function placementInput(a,repeat){
 if(a==='KeyZ'){
  if(!repeat){
   if(!placement)beginPlacement(belt[weapon-3])
   else if(!placement.committed)clearPlacement()
  }
  return true
 }
 if(!placement)return false
 if(a==='Mouse2'&&!placement.committed){clearPlacement();return true}
 if(a==='Mouse0'&&!repeat&&!placement.committed){
  previewPlacement()
  if(placement.valid)placement.committed=true
  else toast('Find a flat, clear surface within reach')
  return true
 }
 if(!placement.committed&&(/^Digit/.test(a)||a==='Space')){clearPlacement();return false}
 return /^Digit/.test(a)||['KeyE','Mouse0','Mouse2','Space','KeyQ','KeyF','KeyR','KeyX','KeyC','KeyP'].includes(a)
}
function placementMeshes(p,r){
 return structures.filter(m=>m.parent&&m.parent!==scene&&!m.isInstancedMesh&&m.userData.extent?.distanceToPoint(p)<r)
}
function traceSurface(origin,dir,meshes){
 let ray=new T.Raycaster(origin,dir,.035,2.68)
 let hit=ray.intersectObjects(meshes,false)[0]
 let end=hit?.distance??2.68,v=new V()
 for(let d=.04;d<=end+.039;d+=.04){
  v.copy(origin).addScaledVector(dir,min(d,end))
  let y=solidY(v.x,v.z,v.y)
  if(v.y<=y&&(!hit||d<end-.04)){v.y=y;return {point:v,up:true}}
 }
 if(!hit)return {point:v,up:false}
 return {point:hit.point,up:hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y>.88}
}
// Independent samples at each corner keep items off shelf edges. The upper
// cast also catches shelves too closely spaced for the selected object.
function fitsPlacement(kind,p,angle,meshes){
 let {x,y,z}=p,size=placementModels.get(kind).size
 if(!Number.isFinite(y)||y<.045||!Number.isFinite(angle))return false
 for(let o of fieldObjects.values()){
  if(o.type==='stored'&&abs(o.position.y-y)<max(o.height,size.y)&&hypot(o.position.x-x,o.position.z-z)<o.radius+max(size.x,size.z)*.5)return false
  if(o.type==='fire'&&o.position.distanceTo(p)<.56)return false
 }
 for(let o of gear)if(o.g.visible&&o.g.position.distanceTo(p)<.19)return false
 let c=cos(angle),s=sin(angle),dx=size.x*.39,dz=size.z*.39
 let ray=new T.Raycaster(new V(),new V(0,-1,0),0,size.y+.047)
 for(let [u,v] of [[0,0],[-dx,-dz],[dx,-dz],[dx,dz],[-dx,dz]]){
  let X=x+u*c+v*s,Z=z-u*s+v*c
  ray.ray.origin.set(X,y+size.y+.012,Z)
  let surface=ray.intersectObjects(meshes,false)[0]
  let h=surface?surface.point.y:solidY(X,Z,y)
  if(abs(h-y)>(u||v?.034:.016))return false
 }
 return true
}
function previewPlacement(){
 let a=placement,origin=camera.position,dir=forward()
 let meshes=placementMeshes(origin,2.88)
 let {point:p,up}=traceSurface(origin,dir,meshes)
 a.point=p;a.angle=yaw
 a.valid=up&&p.distanceTo(origin)>.46&&fitsPlacement(a.kind,p,a.angle,meshes)
 a.ghost.position.copy(p);a.ghost.rotation.y=a.angle
 a.tint.color.setHex(a.valid?0x80ffbc:0xff553d)
}
function stepPlacement(dt){
 let a=placement
 if(!a)return
 if(carrying||collapse||player.hp<=0||traversal||useFX||belt[weapon-3]!==a.kind||!a.sent&&!qty(a.kind)){clearPlacement();return}
 if(!a.committed){
  a.refresh=(a.refresh||0)-dt
  if(a.refresh<=0){previewPlacement();a.refresh=1/25}
  return
 }
 a.age+=dt
 if(!a.sent&&a.age>=32/60){
  a.sent=true;a.ghost.visible=false
  let {x,y,z}=a.point
  let msg={t:'order',op:'store',x,y,z,kind:a.kind,angle:a.angle}
  if(basin?.guest)sendBasin(msg)
  else authorizeField(msg,1)
 }
 if(a.age>=.9)clearPlacement()
}
function placementPrompt(){
 let a=placement
 if(!a)return
 $('pick').hidden=a.committed
 setText('interactKey',keyName('Mouse0'))
 setText('pickName',(a.valid?'Place '+kitNames[a.kind]:'Aim at a clear, level surface')+'  /  '+keyName('Mouse2')+' Cancel')
}
function placedObject({id,kind,x,y,z,angle}){
 if(!placeableItem(kind)||fieldObjects.has(id)||typeof id!=='string'||!/^kit\d+$/.test(id)||
  ![x,y,z,angle].every(n=>Number.isFinite(n)&&abs(n)<1e6))return
 let {template,size}=placementModels.get(kind),root=template.clone()
 root.position.set(x,y,z);root.rotation.y=angle;scene.add(root)
 let o={id,type:'stored',kind,root,position:root.position,height:size.y,radius:max(size.x,size.z)*.5}
 fieldObjects.set(id,o);placedSeq=max(placedSeq,Number(id.slice(3)))
 return o
}
function applyPlaced(m){
 let mine=m.side===mySide()&&!m.quiet
 if(m.op==='store'){
  if(!placedObject(m))return
  if(mine){
   if(m.kind==='aid')dressings=max(0,dressings-1)
   else stock[m.kind]=max(0,stock[m.kind]-1)
   roomSound(new V(m.x,m.y,m.z),'stop')
   toast(kitNames[m.kind]+' placed')
  }
 }else{
  let o=fieldObjects.get(m.id)
  if(o?.type!=='stored')return
  if(mine)toast(storeItem(o.kind))
  discardObject(o)
 }
 if(mine&&state==='pack')inventoryView()
}
// Room movement colliders deliberately fill the entire shelving unit. Test
// sight against its visible planks so supplies in open cubbies stay reachable.
function placementVisible(origin,point,height){
 let dir=point.clone().sub(origin)
 dir.y+=height*.47
 let d=dir.length()
 if(d<.035)return true
 let ray=new T.Raycaster(origin,dir.normalize(),.03,d-.017)
 return !ray.intersectObjects(placementMeshes(origin,d+.12),false).length
}
function storedReach(o,r){
 let dir=o.position.clone().sub(camera.position)
 dir.y+=o.height*.47
 let d=dir.length()
 if(d>r)return Infinity
 let dot=dir.normalize().dot(forward())
 if(dot<.23||!placementVisible(camera.position,o.position,o.height))return Infinity
 return d*(1.5-dot)
}
function placeOrder(m,side,actor,load,fail){
 if(load)return fail()
 let {x,y,z,kind,id,angle}=m,at=fieldTime()
 if(m.op==='store'){
  if(!placeableItem(kind)||side===1&&!qty(kind)||!Number.isFinite(y)||!Number.isFinite(angle))return fail()
  if(Array.from(fieldObjects.values()).filter(o=>o.type==='stored').length>=160)return fail('Collect some supplies first')
  let p=new V(x,y,z),origin=eye(actor)
  if(origin.distanceTo(p)>3.21||!placementVisible(side===1?camera.position:origin,p,placementModels.get(kind).size.y)||!fitsPlacement(kind,p,angle,placementMeshes(p,.75)))return fail('Surface blocked')
  id='kit'+(++placedSeq)
 }else{
  let o=fieldObjects.get(id)
  if(o?.type!=='stored'||o.position.distanceTo(actor.root.position)>3.4||!placementVisible(side===1?camera.position:eye(actor),o.position,o.height))return fail()
  x=o.position.x;z=o.position.z
 }
 let msg={t:'field',op:m.op,side,id,at,x,y,z,kind,angle}
 applyPlaced(msg);sendBasin(msg)
}
function saveWorldExtras(){
 let poses=[],items=[]
 for(let o of fieldObjects.values()){
  if(o.type==='body')poses.push(o.owner&&o.beforeLift?{...o.beforeLift,owner:o.owner}:saveBody(o))
  if(o.type==='stored')items.push({id:o.id,kind:o.kind,angle:o.root.rotation.y,...o.position})
 }
 return {poses,items,craft:craftRows()}
}
function restoreWorldExtras(data){
 if(!data)return
 for(let record of (data.poses||[]))restoreBody(record)
 for(let item of (data.items||[]))placedObject(item)
 craftRestoreRows(data.craft)
}
function syncWorldExtras(){
 if(!basin?.host)return
 let data=saveWorldExtras()
 for(let record of data.poses){
  let o=fieldObjects.get(record.id)
  if(o.owner){
   sendBasin({t:'field',op:'pose',record,id:o.id,x:o.position.x,z:o.position.z,at:fieldTime(),side:1})
   sendBasin({t:'field',op:'lift',id:o.id,x:o.position.x,z:o.position.z,at:fieldTime(),side:o.owner})
  }else replicateBody(o)
 }
 for(let row of data.craft)craftSend({op:'built',...row,quiet:true})
 for(let i=0;i<data.items.length;i+=20)sendBasin({t:'field',op:'stores',items:data.items.slice(i,i+20),at:fieldTime(),side:1,id:'stores'+i,x:0,z:0})
}

