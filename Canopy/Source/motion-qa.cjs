// Build first using node build.cjs --qa --out=Checks/motion.html
const { chromium }=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1160,height:675}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2){console.log(e);errors.push(e.message)}})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,500));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/motion.html').href,{timeout:60000})
  await page.waitForSelector('#load',{state:'hidden',timeout:50000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  let stats=await inspect(`(()=>{
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
   patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false
   let routes=[],maxStep=0,maxAngle=0,both=0,mids=[]
   for(let c of camps.filter(c=>c.kind==='cabin'))for(let sign of [-1,1])for(let inside of [-1,1])for(let side of [0,1]){
    let nx=side?sign:0,nz=side?0:1
    let x=c.x+sign*(side?3.806:2.27),z=c.z+(side?0:3)
    yaw=Math.atan2(inside*nx,inside*nz);pitch=-.124
    let gap=inside<0&&!side?.428:.68;place(player,x+inside*nx*gap,z+inside*nz*gap)
    updatePlayer(0)
    if(!tryTravel()){
     let d=player.root.position
     routes.push([c.name,sign,inside,side,false,d.toArray(),
      solids.filter(o=>hypot(o.x-x,o.z-z)<o.r+1.12).map(o=>[o.x,o.z,o.r,o.top]),
      [0,.54,.68,.9].map(g=>[g,stairY(x+inside*nx*g,z+inside*nz*g),skinY(x+inside*nx*g,z+inside*nz*g)])])
     continue
    }
    let dest=traversal.end.clone()
    routes.push([c.name,sign,inside,side,true])
    for(let i=0;traversal&&i<150;i++){
     let prev=camera.position.clone(),r=camera.quaternion.clone()
     updatePlayer(1/60);hands(1/60)
     if(braceHands.every(b=>b.palm.visible&&b.arm.visible))both++
     if(i===30)mids.push(camera.position.y-c.h)
     maxStep=max(maxStep,prev.distanceTo(camera.position));maxAngle=max(maxAngle,r.angleTo(camera.quaternion))
    }
    if(player.root.position.distanceTo(dest)>.01||traversal)throw Error('landing')
   }
   let joints=()=>[player.hips,player.chest,player.head,...player.legs.flatMap(j=>[j.thigh,j.shin,j.foot])].map(b=>player.root.worldToLocal(b.getWorldPosition(new V())).toArray().map(i=>+i.toFixed(3)))
   let poses=[joints()]
   if(typeof restPose==='function')for(let lie of [0,1]){
    for(let j=0;j<45;j++){animateActor(player,.016,0);restPose(player,1,lie)}
    poses.push(joints())
   }
   let picked=0
   for(let kind of new Set(gear.map(o=>o.kind))){
    let o=gear.find(o=>o.kind===kind)
    o.g.visible=false;startPickup(kind)
    for(let i=0;i<34;i++){
     pickupTime=max(0,pickupTime-.016)
     hands(.016)
     if(i===12&&pickupPose?.item.visible&&braceHands[0].palm.visible&&Number.isFinite(pickupPose.item.scale.x))picked++
    }
    if(pickupPose?.item.visible)throw Error('stale pickup')
    o.g.visible=true
   }
   let peer={}
   readGesture(peer,[0,1,0,0,7,.4,2,.5,.6])
   if(peer.using!=='ration'||peer.remoteVault!==.5||peer.picking!==.6)throw Error('partner gesture')
   readGesture(peer,[0,1,0,0,-1,0,2])
   if(peer.using||peer.remoteVault!=null||peer.picking)throw Error('legacy partner gesture')
   let original=prefs.motion
   prefs.motion=0;pitch=-.82;yaw=0;place(player,-8.6,13.11)
   let gait={}
   for(let [action,key] of [['idle',null],['crouch','ControlLeft'],['walk','KeyW'],['strafe','KeyD'],['back','KeyS'],['jump',null]]){
    if(key)keys.add(key)
    if(action==='jump')up=4.17
    for(let i=0;i<46;i++){
     updatePlayer(1/60);hands(1/60)
     if(joints().flat().some(n=>!Number.isFinite(n)))throw Error('nonfinite '+action)
     if(Math.abs(camera.rotation.x-pitch)>1e-5||Math.abs(camera.rotation.z)>1e-5)throw Error('camera motion option')
     if(i===21)gait[action]=[stance,jump,player.vel.length()].map(n=>+n.toFixed(2))
    }
    if(key)keys.delete(key)
   }
   prefs.motion=original
   return {gait,picked,total:new Set(gear.map(o=>o.kind)).size,poses,routes,maxStep,maxAngle,both,mids}
  })()`)
  console.log(JSON.stringify({...stats,poses:stats.poses.map(p=>p[0]),routes:stats.routes.length,failed:stats.routes.filter(r=>!r[4]),mids:[Math.min(...stats.mids),Math.max(...stats.mids)]}))
  assert.ok(stats.routes.length>=48&&stats.routes.every(r=>r[4]))
  assert.ok(stats.gait.jump[1]>.3&&stats.gait.crouch[0]<.73&&stats.gait.strafe[2]>1)
  assert.ok(stats.picked&&stats.picked===stats.total)
  assert.ok(stats.maxStep<.185&&stats.maxAngle<.142&&stats.both>0)
  const [standing,seat,lie]=stats.poses
  assert.ok(seat[0][1]===.56&&lie[0][1]===.67&&standing[0][1]>.8)
  for(let foot of [5,8])assert.ok(Math.abs(seat[foot][1]-.114)<.004&&Math.abs(lie[foot][1]-.656)<.004)
  if(!process.argv.includes('--screenshots')){assert.deepEqual(errors,[]);return}
  await inspect(`let c=camps[0];jump=up=0;place(player,c.x-2.27,c.z+3.69);yaw=0;pitch=-.31;updatePlayer(0);tryTravel();`)
  for(let i=0;i<7;i++){
   await inspect(`for(let j=0;j<10;j++){updatePlayer(.016);hands(.016)}openForest();updateGrowth();treeDetail();campusLighting();draw()`)
   await page.screenshot({path:'Checks/arc-'+i+'.jpg',quality:79})
  }
  await inspect(`place(player,-8.6,13.11);pitch=-1.5;yaw=0;for(let j=0;j<35;j++){updatePlayer(.016);hands(.016)}openForest();treeDetail();updateGrowth();draw()`)
  await page.screenshot({path:'Checks/boots.jpg',quality:83})
  await inspect(`pitch=0;let sample=gear.find(o=>o.kind==='ration')||gear[0];sample.g.visible=false;startPickup(sample.kind);pickupTime=.23;updatePlayer(.016);hands(.016);draw()`)
  await page.screenshot({path:'Checks/grab.jpg',quality:83})
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
