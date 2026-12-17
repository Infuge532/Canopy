// node build.cjs --out=Checks/carry.html --qa && node carry-qa.cjs
const assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1112,height:670}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,600));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/carry.html').href,{timeout:60000})
  await page.waitForSelector('#load',{state:'hidden',timeout:60000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const snap=async(name)=>{
   await inspect('openForest();treeDetail();updateGrowth();campusLighting();draw()')
   await page.screenshot({path:'Checks/carry-'+name+'.jpg',quality:89})
  }
  const first=await inspect(`(()=>{
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
   patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=true
   let a=actors[1]
   yaw=0;pitch=-.11;place(player,-8.56,13.12);updatePlayer(.016)
   place(a,-8.56,11.91);a.closeContact=true;startFall(a,null)
   for(let i=0;i<201;i++)poseFall(a,.02)
   keepFallen(a)
   let o=[...fieldObjects.values()].find(o=>o.type==='body')
   if(!o?.fabric||!o.root.visible||a.root.visible||!o.drapeMaterials.length)throw Error('clone')
   requestField('lift',o)
   for(let i=0;i<28;i++)hands(1/60)
   return {count:o.drapeMaterials.length,parent:o.root.parent===loadHands,arms:carryHands.length,visible:o.root.visible}
  })()`)
  console.log(first)
  assert.ok(first.parent&&first.visible&&first.arms===2)
  await snap('lift')
  await inspect('for(let i=0;i<58;i++)hands(1/60)')
  await snap('hold')
  const motion=await inspect(`(()=>{
   let o=carrying,peak=0
   player.vel.set(-2.6,0,-.6)
   for(let i=0;i<45;i++){
    player.root.rotation.y+=.059
    hands(1/60);peak=max(peak,o.transit.offset.length())
   }
   player.vel.set(0,0,0)
   for(let i=0;i<100;i++)hands(1/60)
   let end=o.transit.offset.length()
   player.root.rotation.y=yaw;pitch=-.77;updatePlayer(.016)
   requestField('drop',o);hands(.016)
   let d=carrySettling.get(o)
   if(!d||o.root.parent!==scene||o.owner)throw Error('release')
   for(let i=0;i<128;i++){stepCarry(1/60);moveDrape(o,1/60)}
   let p=o.root.position.clone(),wind=o.fabric.value.x
   for(let i=0;i<100;i++){leavesTime.value+=.02;stepCarry(.02);moveDrape(o,.02)}
   let gaps=d.proxy.fall.body.map(n=>n.p.y-solidY(n.p.x,n.p.z)-n.r)
   return {peak,end,contact:d.contact,rest:!carrySettling.has(o),drift:p.distanceTo(o.root.position),wind:abs(o.fabric.value.x-wind),floor:min(...gaps),distance:p.distanceTo(d.target)}
  })()`)
  console.log(motion)
  await snap('drop')
  assert.ok(motion.peak>.012&&motion.end<.003&&motion.contact&&motion.rest&&motion.drift===0&&motion.wind>0&&motion.floor>-.06&&motion.distance<1.2)
  const partner=await inspect(`(()=>{
   let a=basinPeer,prev=basin
   basin={duo:true,clock:0};place(a,-8.6,12.1);a.partner=true
   readGesture(a,[0,1,0,0,-1,0,2,-1,0,.49,0,-1]);animateActor(a,.016,0)
   if(a.prop.visible||!a.remoteRoll)throw Error('roll')
   readGesture(a,[0,1,0,1,-1,0,2,-1,0])
   let o=[...fieldObjects.values()].find(o=>o.type==='body')
   applyField({op:'lift',side:2,id:o.id})
   for(let i=0;i<84;i++){stepCarry(.016);animateActor(a,.016,0)}
   let gap=max(...a.joints.map(([arm,fore,hand,s])=>a.root.worldToLocal(hand.getWorldPosition(new V())).distanceTo(a.carrySupports[s>0?1:0])))
   applyField({op:'drop',id:o.id,side:2,x:-8.6,z:10.8,bearing:0})
   for(let i=0;i<110;i++)stepCarry(.02)
   let replay=!o.owner&&o.root.parent===scene&&o.root.visible&&!carrySettling.has(o)&&!a.carrySupports
   basin=prev;a.root.visible=false
   let f=foxes[0];f.alive=false;f.landed=true
   applyField({op:'lift',side:1,id:f.cargo.id});hands(.02)
   if(f.shadow.visible)throw Error('fox shadow')
   applyField({op:'drop',side:1,id:f.cargo.id,x:-8.56,z:11.6,bearing:0})
   for(let i=0;i<40;i++)stepCarry(.02)
   return {gap,replay,fox:f.shadow.visible&&f.root.parent===scene&&!carrySettling.has(f.cargo)}
  })()`)
  console.log(partner)
  assert.ok(partner.gap<.21&&partner.replay&&partner.fox)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
