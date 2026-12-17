// Run in Canopy/Source after node build.cjs --out=Checks/World0.html --qa
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const evidence=path.resolve('../../evidence/world')
fs.mkdirSync(evidence,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  page.setDefaultTimeout(130000)
  page.on('pageerror',e=>{if(errors.length<3)console.log(e.message.slice(0,200));errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<4)errors.push(m.text().slice(0,320))})
  await page.goto(require('url').pathToFileURL(path.resolve('Checks/World0.html')).href,{timeout:130000})
  await page.waitForFunction(()=>document.querySelector('#load').hidden||document.querySelector('#load').textContent.includes('Could not load'))
  if(errors.length)throw Error(errors.join('\n'))
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const result=await inspect(`(()=>{
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
   patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=true
   let stats={counts:{step:0,vault:0},stepProbe:[.38,.4,.45].map(height=>onStep(0,0,0,0,[{x:0,z:0,r:.24,top:height,bottom:-.1,placed:true}])),blocked:false}
   jump=up=swap=pickupTime=reload=0;stance=1;aim=shoot=false;keys.clear()
   let p=player.root.position
   // Sweep through every loaded trunk at shoulder height, including lobes.
   let trunks=0,breaches=0,trunkSite=null
   for(let o of solids){
    if(!o.treeID||o.top<stairY(o.x,o.z)+1.68)continue
    let base=stairY(o.x,o.z),origin=new V(o.x,base+1.6,o.z+o.r+.25)
    let target=origin.clone();target.z-=.47
    let end=cameraSweep(origin,target)
    if(hypot(end.x-o.x,end.z-o.z)-o.r<lensRadius()-.001)breaches++
    if(!trunkSite&&abs(o.x)<24&&abs(o.z)<22&&travelClear(origin.x,base,origin.z,1.68,false))trunkSite=[origin.x,origin.z]
    trunks++
   }
   stats.trunk={trunks,breaches,trunkSite}
   let wall=compound.find(o=>abs(o.x+17)<4.1&&abs(o.z-9)<3.15&&o.high-o.low>2.2&&o.w>1.32)
   if(wall){
    let side=wall.z<9?1:-1
    let from=new V(wall.x+(wall.d+.216)*wall.s*side,wall.low+1.62,wall.z+(wall.d+.216)*wall.c*side)
    let heading=Math.atan2(wall.c*side,-wall.s*side)
    collapse={from,look:-.05,roll:1,heading,time:0}
    let margin=Infinity
    for(let i=0;i<105;i++){updateFall(1/60);let [u,v]=localWall(wall,camera.position.x,camera.position.z);margin=min(margin,v*side-wall.d)}
    stats.wall={margin,from:from.toArray(),heading,down:camera.position.toArray(),radius:lensRadius()}
    collapse=null;$('down').hidden=true;$('dmg').style.opacity=$('blackout').style.opacity=0
   }
   for(let o of solids){
    if(o.treeID||!trailSupport(o)||o.r>1||abs(o.x)>39||abs(o.z)>39)continue
    let base=stairY(o.x,o.z),height=o.top-base
    if(height<.21||height>.74)continue
    let mode=height<=bootStep?'step':'vault'
    stats.counts[mode]++
    if(stats[mode])continue
    for(let i=0;i<12;i++){
     yaw=i*PI/6;pitch=-.57
     let d=o.r+.448,x=o.x+sin(yaw)*d,z=o.z+cos(yaw)*d
     let floor=stairY(x,z)
     if(!travelClear(x,floor,z,1.69,true)||abs(floor-base)>.073)continue
     place(player,x,z);p.y=floor;player.vel.set(-sin(yaw)*6.4,0,-cos(yaw)*6.4)
     if(mode==='step'){
      let peak=0
      for(let j=0;j<Math.round(d*60/6.4);j++){moveActor(player,1/60);peak=max(peak,p.y-floor)}
      if(abs(p.y-o.top)<.001&&hypot(p.x-o.x,p.z-o.z)<.125&&peak>.16){
       stats.step={x,z,yaw,height,peak,site:[o.x,o.z]};break
      }
     }else{
      let path=lowTravelPath([o])
      if(!path)continue
      state='play';keys.add('KeyW');keys.add('ShiftLeft')
      updatePlayer(1/60)
      let active=!!traversal?.auto,frames=0,planted=0,peak=0
      while(traversal&&frames<65){
       updatePlayer(1/60);hands(1/60);frames++
       peak=max(peak,p.y-floor)
       if(braceHands.every(b=>b.arm.visible&&b.palm.visible))planted++
      }
      state='paused';keys.clear()
      if(!active||p.distanceTo(path.end)>.015)continue
      let obstacle={x:path.end.x,z:path.end.z,r:.39,top:path.end.y+1.5,bottom:path.end.y-.1}
      solids.push(obstacle)
      let denied=planTraversal(path.start,path.end.x,path.end.z,path.top,'Low vault',path.anchor,{hold:path.hold,speed:path.speed})
      solids.pop()
      stats.blocked=!denied
      stats.vault={x,z,yaw,height,peak,site:[o.x,o.z],frames,planted,end:p.toArray(),duration:path.duration}
      break
     }
    }
   }
   outer:for(let z=-39;z<39;z+=.25)for(let x=-39;x<39;x+=.25){
    let floor=stairY(x,z)
    if(floor<.1)continue
    let [X,Z]=gradeMotion(new V(x,floor,z),x,z,1/60)
    if(hypot(X-x,Z-z)>.015&&stairY(X,Z)<floor-.01&&travelClear(x,floor,z,1.7,true)){
     stats.slope={x,z,slip:hypot(X-x,Z-z),drop:floor-stairY(X,Z)};break outer
    }
   }
   stats.bridgeViews=[]
   for(let cut of ditches)for(let z of [-5.5,5.5]){
    let x=cutX(cut,z)
    place(player,x,z);p.y=trenchFloor(z)+.096
    let cam=p.clone();cam.y+=1.645
    let under=cameraSweep(cam,cam).y-trenchRim(z)
    p.y=trenchRim(z)+.096;cam=p.clone();cam.y+=1.645
    let above=cameraSweep(cam,cam).y-trenchRim(z)
    stats.bridgeViews.push({under,above})
   }
   window.phaseZero=stats
   return stats
  })()`)
  console.log(JSON.stringify(result))
  const glyphs=await inspect(`(()=>{
   let pixels=[]
   place(player,-8.6,13.6);player.vel.set(0,0,0);yaw=0;pitch=.05
   state='play';equip(2);aim=true;zoom=1;swap=0
   for(let index of [0,2,3]){
    if(index)chooseVariant(index)
    for(let i=0;i<18;i++){
     swap=0;zoom=1;aim=true;kick=.13*sin(i);walk=i*.31;runWeight=.29+.09*cos(i)
     updatePlayer(1/60);hands(1/60)
     let mark=index===2?fieldGlyph:defaultGlyph
     let offset=mark.getWorldPosition(new V()).project(handCam)
     let box=$('glassLens').getBoundingClientRect()
     let pixel=index===3?hypot(box.left+box.width/2-innerWidth/2,box.top+box.height/2-innerHeight/2):hypot(offset.x*innerWidth/2,offset.y*innerHeight/2)
     if(index!==3&&!mark.visible)throw Error('hidden '+index)
     pixels.push(pixel)
    }
   }
   chooseVariant(0);aim=false;swap=zoom=kick=runWeight=0;hideGlass();state='paused'
   return {n:pixels.length,maxPixels:max(...pixels)}
  })()`)
  result.glyphs=glyphs
  console.log(glyphs)
  function report(){
   fs.writeFileSync(path.join(evidence,'phase-0-world.json'),JSON.stringify({...result,errors},null,2))
  }
  report()

  if(process.argv.includes('--screenshots')){
   const frame=async(name,code)=>{
    await inspect('(()=>{'+code+';openForest();updateGrowth();treeDetail();campusLighting();draw()})()')
    const bytes=await page.screenshot({type:'jpeg',quality:88})
    if(name)fs.writeFileSync(path.join(evidence,name+'.jpg'),bytes)
    return bytes
   }
   await frame('glass-center',`
    state='play';jump=up=0;place(player,-8.6,13.6);yaw=0;pitch=.097
    player.vel.set(0,0,0);equip(2);zoom=1;swap=0;aim=true
    updatePlayer(.016);hands(.016);state='paused';refreshWorld=false
   `)
   await frame('tree-clearance',`
    state='play';aim=false;zoom=0;let [x,z]=window.phaseZero.trunk.trunkSite
    place(player,x,z);yaw=.37;pitch=-.22;updatePlayer(0);hands(.016);state='paused';refreshWorld=false
   `)
   await frame('death-camera',`
    let {from,heading}=window.phaseZero.wall
    collapse={from:new V(...from),look:-.05,roll:1,heading,time:0}
    overlay.visible=false;for(let i=0;i<83;i++)updateFall(1/60)
   `)
   await inspect(`(()=>{
    collapse=null;$('down').hidden=true;$('dmg').style.opacity=$('blackout').style.opacity=0;overlay.visible=true
    let route=window.phaseZero.vault
    place(player,route.x,route.z);yaw=route.yaw;pitch=-.57
    keys.add('KeyW');keys.add('ShiftLeft');state='play';swap=jump=up=0;stance=1
    player.vel.set(-sin(yaw)*6.4,0,-cos(yaw)*6.4)
    updatePlayer(1/60);hands(.016)
    if(!traversal?.auto)throw Error('missing vault')
    state='paused';refreshWorld=false
   })()`)
   const frames=[]
   for(let i=0;i<=11;i++){
    let name=i===0?'approach':i===3?'plant':i===6?'crest':i===11?'landing':''
    let bytes=await frame(name?'game-vault-'+name:'',i===0?'':`for(let i=0;i<4;i++){updatePlayer(1/60);hands(1/60)}`)
    frames.push(bytes)
   }
   const sharp=require('sharp')
   await sharp(frames,{join:{animated:true}}).webp({loop:0,quality:78,delay:frames.map(()=>67)}).toFile(path.join(evidence,'game-vault.webp'))
   result.gameFrames=(await sharp(path.join(evidence,'game-vault.webp'),{animated:true}).metadata()).pages
   assert.equal(result.gameFrames,frames.length)
  }

  // Reuse the build's existing test plans against the current simulation.
  // Explicitly use the hold-to-crouch mode exercised by the legacy movement test.
  function scenario(file,anchor){
    let text=fs.readFileSync(file,'utf8'),start=text.indexOf(anchor)
    assert.ok(start>=0)
    let from=text.indexOf('`',start)+1
    return text.slice(from,text.indexOf('`',from))
  }
  const routes=scenario('motion-qa.cjs','let stats=await inspect(').replace('let gait={}','prefs.toggleCrouch=false;let gait={}')
  const trenches=scenario('trench-qa.cjs','let result=await q(')
  const old=await inspect(routes)
  result.windows={routes:old.routes.length,failed:old.routes.filter(r=>!r[4]),maxStep:old.maxStep,maxAngle:old.maxAngle,planted:old.both,crouch:old.gait.crouch}
  result.trench=await inspect(trenches)
  console.log({windows:result.windows,trench:result.trench})
  report()
  assert.ok(!result.windows.failed.length&&result.windows.routes>=48&&old.gait.crouch[0]<.73)
  assert.equal(result.trench.errors,0)
  assert.deepEqual(result.stepProbe,[.38,.4,0])
  assert.ok(result.vault&&result.step&&result.slope&&result.blocked&&result.vault.frames>=44)
  assert.ok(result.bridgeViews.every(v=>v.under<-.105&&v.above>1.5))
  assert.ok(result.wall.margin>=result.wall.radius-.001&&result.trunk.trunks>10&&result.trunk.breaches===0)
  assert.ok(glyphs.n===54&&glyphs.maxPixels<=.5)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,760));process.exitCode=1})
