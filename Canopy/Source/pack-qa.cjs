// node build.cjs --out=Checks/carry.html --qa && node pack-qa.cjs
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
   await page.screenshot({path:'Checks/pack-'+name+'.jpg',quality:89})
  }
  const stats=await inspect(`(()=>{
   $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
   patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=true
   yaw=0;pitch=-.083;place(player,-8.56,13.12);updatePlayer(.016)
   let n=0,both=0,max=0,p=new V(),stages=[]
   for(let i=0;i<=94;i++){
    reload=1.56*(1-i/94)
    hands(1/60)
    if(packRig.support.visible===packRig.palm.visible||packRig.arm.visible!==packRig.palm.visible||packRig.watch.visible!==packRig.arm.visible)throw Error('missing arm')
    if(packRig.palm.visible){
     if(n)max=Math.max(max,packRig.palm.position.distanceTo(p))
     p.copy(packRig.palm.position);n++
    }
    if(packRig.fresh.visible&&packRig.spent.visible)both++
    if(i%19===0)stages.push([packRig.spent.visible,packRig.fresh.visible])
   }
   return {n,both,max,stages,restored:packRig.support.visible&&!packRig.spent.visible&&!packRig.fresh.visible}
  })()`)
  console.log(stats)
  assert.ok(stats.n>75&&stats.max<.078&&stats.restored)
  const bounce=await inspect(`(()=>{
   const d=discardedProps[0],p=d.g.position.clone()
   if(!d.g.visible||discardedProps.length!==1)throw Error('missing tossed prop')
   stepTossedProps(.1)
   if(!p.equals(d.g.position))throw Error('toss advanced during pause')
   state='play'
   let up=false
   for(let i=0;i<150;i++){stepTossedProps(1/60);if(d.hits&&d.velocity.y>.4)up=true}
   let result={up,hits:d.hits,sleep:d.asleep,travel:p.distanceTo(d.g.position)}
   for(let i=0;i<153;i++)stepTossedProps(1/60)
   if(d.g.visible)throw Error('debris not expired')
   for(let i=0;i<8;i++)tossProp(new V(-.079,-.073,-.469))
   if(discardedProps.length>4)throw Error('unbounded')
   clearTossedProps()
   reload=1.5;hands(.016);reload=0;hands(.016)
   if(!packRig.support.visible||packRig.palm.visible||discardedProps.some(o=>o.g.visible))throw Error('interruption')
   state='paused'
   return result
  })()`)
  console.log(bounce)
  assert.ok(bounce.up&&bounce.hits>=2&&bounce.sleep&&bounce.travel>1.5)
  for(let t of [.18,.316,.596,.716,.817]){
   await inspect(`reload=1.56*(1-${t});hands(.016);state='play';for(let i=0;i<10;i++)stepTossedProps(.016);state='paused'`)
   await snap('stage'+Math.round(t*100))
  }
  let clean=await inspect(`(()=>{
   reload=0;hands(.016)
   compactActive=true;reload=.78;hands(.016)
   let hidden=packRig.support.visible&&!packRig.palm.visible&&!packRig.spent.visible&&!packRig.fresh.visible
   let dark=true
   for(let prop of [packRig.fresh,packRig.spent])prop.traverse(m=>{if(m.isMesh&&m.material.emissive?.getHex())dark=false})
   return hidden&&dark
  })()`)
  assert.ok(clean)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
