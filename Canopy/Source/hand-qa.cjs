// node build.cjs --out=Checks/hand.html --qa && node hand-qa.cjs
const assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1112,height:670}})
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<2)console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<3){console.log(m.text().slice(0,600));errors.push(m.text().slice(0,90))}})
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Checks/hand.html').href,{timeout:100000})
  await page.waitForSelector('#load',{state:'hidden',timeout:100000})
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const snap=async(name)=>{
   await inspect('openForest();treeDetail();updateGrowth();campusLighting();draw()')
   await page.screenshot({path:'Checks/hand-'+name+'.jpg',quality:89})
  }
  const stats=await inspect(`(()=>{
    $('lobby').hidden=$('menu').hidden=$('hud').hidden=true
    patrols=false;resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=true
    yaw=0;pitch=-.1;place(player,-8.56,13.12);updatePlayer(.016)
    state='play';inputAction('Digit0',true);inputAction('Digit0',false);state='paused';swap=0
    let controls=[],peak=0,last=null
    for(let i=0;i<130;i++){
     now=i/60;hands(.016)
     let w=fists[0].palm.children[0].morphTargetInfluences.slice(3)
     if(w.length!==5||!w.every(Number.isFinite))throw Error('missing digit weights')
     if(last)peak=max(peak,...w.map((v,i)=>abs(v-last[i])))
     last=w
     if(i===23||i===68)controls.push(w)
    }
    return {peak,controls,count:handArt.detail.points.length/3,visible:fists.every(f=>f.palm.visible&&f.palm.children[2].visible)}
  })()`)
  console.log(stats)
  assert.ok(stats.peak<.05&&stats.visible&&stats.count>1000)
  assert.notDeepEqual(stats.controls[0],stats.controls[1])
  await snap('rest')
  const actions=await inspect(`(()=>{
   state='play'
   for(let i=0;i<2;i++){
    inputAction('Mouse0',true);inputAction('Mouse0',false)
    if(!exchange)throw Error('missing hand action')
    for(let j=0;j<41;j++){stepExchange(.016);hands(.016)}
    if(exchange)throw Error('stuck hand action')
   }
   inputAction('Mouse2',true);inputAction('Mouse2',false)
   state='paused';return unarmed&&fists.every(f=>f.palm.visible)
  })()`)
  assert.ok(actions)
  await inspect('clasp=.93;for(let i=0;i<18;i++){now+=.016;hands(.016)}')
  await snap('reach')
  await inspect("clasp=0;equip(2);swap=0;chooseVariant(1);swap=0;for(let i=0;i<20;i++)hands(.016)")
  await snap('prop')
  await inspect("chooseVariant(0);equip(2);swap=0;reload=1.31;for(let i=0;i<20;i++)hands(.016)")
  await snap('cloth')
  await inspect("reload=0;playItemUse('fruit');useFX.age=.72;hands(.016)")
  await snap('item')
  await inspect("useFX=null;equip(0);swap=0;hands(.016)")
  await snap('back')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
