// Run in Canopy/Source after node build.cjs --out=Checks/Wildlife0.html --qa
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
  await page.goto(require('url').pathToFileURL(path.resolve('Checks/Wildlife0.html')).href,{timeout:130000})
  await page.waitForFunction(()=>document.querySelector('#load').hidden||document.querySelector('#load').textContent.includes('Could not load'))
  if(errors.length)throw Error(errors.join('\n'))
  const inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  const stats=await inspect(`(()=>{
   lobbyHide();patrols=false;resetRound();state='paused'
   $('menu').hidden=$('hud').hidden=true;refreshWorld=false;overlay.visible=false
   const species=[forestBears.map(o=>o.root),foxes.map(o=>o.root),flight.map(o=>o.bird)]
   const groups=[],bones=[],errors=[],counts=[],skeletons=new Set()
   for(let [i,animals] of species.entries()){
    counts.push(animals.length)
    for(let [j,o] of animals.entries()){
     let shapes=[]
     o.traverse(m=>{if(m.isSkinnedMesh)shapes.push(m)})
     if(shapes.length!==1)throw Error('animal '+i+'/'+j+' has '+shapes.length+' skins')
     let m=shapes[0]
     skeletons.add(m.skeleton)
     if(!j){
      bones.push(m.skeleton.bones.length);groups.push(m.geometry.groups.length)
      let w=m.geometry.attributes.skinWeight,k=m.geometry.attributes.skinIndex
      for(let v=0;v<w.count;v++){
       let mass=w.getX(v)+w.getY(v)+w.getZ(v)+w.getW(v)
       if(abs(mass-1)>.0001||max(k.getX(v),k.getY(v),k.getZ(v),k.getW(v))>=m.skeleton.bones.length)errors.push(v)
      }
     }
    }
   }
   if(!forestBears.every(o=>o.mask&&o.coat)||!foxes.every(o=>o.fur))throw Error('missing coat or head')
   forestBears[0].coat.visible=false;forestBears[1].coat.visible=true
   foxes[0].fur.visible=false;foxes[1].fur.visible=true
   const independent=!forestBears[0].coat.visible&&!foxes[0].fur.visible
   let b=flight[0],w=b.wings[0].bone
   b.mixer.setTime(.12);let q=w.quaternion.clone();b.mixer.setTime(.54)
   let travel=q.angleTo(w.quaternion)
   let clone=packSubject('bird').getObjectByName('FlightBird')
   let preview=clone.skeleton!==b.body.skeleton&&clone.skeleton.bones[0]!==b.body.skeleton.bones[0]
   // Dynamic landing, packing and restart share the existing field paths.
   b.bird.position.set(-8.6,4.1,12.75)
   Object.assign(b,{alive:false,settled:false,age:0,velocity:new V(.03,.1,0)})
   for(let i=0;i<100;i++)collapseBird(b,1/60)
   let landed=b.settled
   applyField({op:'lift',id:b.cargo.id,side:1})
   let stored=stock.bird>0
   resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=false
   let restarted=flight.every(a=>a.alive&&a.bird.visible)
   return {counts,skeletons:skeletons.size,groups,bones,independent,travel,preview,landed,stored,restarted,weightErrors:errors.length}
  })()`)
  console.log(stats)
  const frames=[]
  let setup=`
   player.root.visible=false;overlay.visible=false
   for(let f of foxes)f.root.visible=false
   for(let b of forestBears)b.root.visible=false
   for(let b of flight)b.bird.visible=false
   let x=-8.6,z=12.6,y=stairY(x,z),p=new V(x,y,z)
   camera.fov=55;camera.updateProjectionMatrix()
  `
  async function shot(name,pose){
   await inspect('(()=>{'+setup+pose+';openForest();updateGrowth();treeDetail();campusLighting();draw()})()')
   let data=await page.screenshot({type:'jpeg',quality:92})
   if(name)fs.writeFileSync(path.join(evidence,name+'.jpg'),data)
   return data
  }
  await shot('game-bear',`
   let b=forestBears[0]
   b.root.visible=true;b.root.position.copy(p);b.root.rotation.set(0,.89,0)
   wildAction(b,'Idle',.41);b.coat.visible=true
   camera.position.copy(p).add(new V(.09,1.05,2.43));camera.lookAt(p.clone().add(new V(.08,.72,.15)))
  `)
  await shot('game-fox',`
   let o=foxes[0];o.root.visible=true;o.fur.visible=true
   o.root.position.copy(p);o.root.rotation.set(0,.77,0)
   camera.position.copy(p).add(new V(.15,.48,1.13))
   camera.lookAt(p.clone().add(new V(.03,.34,.1)))
  `)
  for(let i=0;i<12;i++){
   let data=await shot(i===3?'game-bird-up':i===9?'game-bird-down':'',`
    let bird=flight[0]
    bird.bird.visible=true;bird.bird.position.copy(p).add(new V(0,1.79,0));bird.bird.rotation.set(0,2.54,.111)
    bird.mixer.setTime(${i/15})
    camera.position.copy(p).add(new V(.08,1.91,.805));camera.lookAt(bird.bird.position)
   `)
   frames.push(data)
  }
  await require('sharp')(frames,{join:{animated:true}}).webp({loop:0,quality:88,delay:frames.map(()=>67)}).toFile(path.join(evidence,'bird-game.webp'))
  fs.writeFileSync(path.join(evidence,'wildlife-skins.json'),JSON.stringify({...stats,errors},null,2))
  assert.deepEqual(stats.counts,[8,3,8]);assert.equal(stats.skeletons,19)
  assert.ok(stats.independent&&stats.travel>.64&&stats.preview&&stats.landed&&stats.stored&&stats.restarted)
  assert.equal(stats.weightErrors,0);assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,990));process.exitCode=1})
