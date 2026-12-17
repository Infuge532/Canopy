// Build once with node build.cjs --out=Checks/World06.html --qa before running.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const evidence=path.resolve('../../evidence/06/world'),base=process.argv.includes('--before')?'before':'after'
fs.mkdirSync(evidence,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[],stats={}
  page.setDefaultTimeout(130000)
  page.on('pageerror',e=>{if(errors.length<3)console.log(e.message.slice(0,660));errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<4){console.log(m.text().slice(0,1440));errors.push(m.text().slice(0,1800))}})
  await page.goto(require('url').pathToFileURL(path.resolve('Checks/World06.html')).href,{timeout:130000})
  await page.waitForFunction(()=>document.querySelector('#load').hidden||document.querySelector('#load').textContent.includes('Could not load'))
  if(errors.length)throw Error(errors.join('\n'))
  const inspect=code=>page.evaluate(src=>window.inspectWorld('(()=>{'+src+'})()'),code)
  stats.renderer=await inspect("lobbyHide();patrols=false;resetRound();state='paused'; $('menu').hidden=$('hud').hidden=true;refreshWorld=false;overlay.visible=false;player.root.visible=false; renderer.info.autoReset=false; const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');return dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):''")
  console.log(stats.renderer)
  const check=await inspect(`
  let all=[...foxes,...flight,...villagers,...forestBears],id=a=>CharacterCore.get(a).profile.id
  const profiles={}
  for(let a of all)profiles[id(a)]=(profiles[id(a)]||0)+1
  let dt=1/60
  for(let i=0;i<80;i++){updateFoxes(dt);stepBears(dt);stepVillagers(dt);fauna.forEach(f=>f(2+i*dt,dt))}
  let f=foxes[0],a=villagers[0],b=forestBears[0],p=flight[0]
  const root=player.root.position
  root.copy(a.root.position);root.z+=3
  camera.position.copy(root);camera.position.y+=1.44;camera.lookAt(a.root.position.clone().add(new V(0,.84,0)))
  skyGroup.position.copy(camera.position);a.root.visible=true
  let turns=[f.phase]
  for(let i=0;i<65;i++){stepVillagers(dt);updateFoxes(dt)}
  turns.push(f.phase)
  const stats={profiles,turns,independent:new Set(all.map(o=>o.behavior)).size}
  stats.checks=all.every(o=>o.behavior===CharacterCore.get(o)&&o.behavior.last.distanceTo(o.behavior.root.position)<.45)
  stats.flightSpeed=p.behavior.speed
  stats.villagerNear=a.behavior.near
  openForest();updateGrowth();treeDetail();campusLighting();draw()
  return stats`)
  console.log(check)
  await page.screenshot({path:path.join(evidence,'resident.jpg'),quality:92,type:'jpeg'})
  const test=await inspect(`
   let dt=1/60,fox=foxes[0],r=villagers[0],b=forestBears[0],p=flight[0]
   let start={...dollStats}
   residentHit(r,28)
   let leg=r.behavior.zone,suppression=r.behavior.suppression
   residentHit(r,110)
   hitFox(fox,fox.root.position.clone())
   birdFall(p,p.bird.position.clone())
   b.root.visible=true;b.hp=0;wildAction(b,'Fall')
   let all=[fox,r,p,b],counts=all.map(a=>a.dynamicFall?.sim?.bodies.length||0),sample=[]
   for(let i=0;i<113;i++){
    updateFoxes(dt);stepVillagers(dt);collapseBird(p,dt)
    fieldRig.restore(b);b.mixer.update(dt);fieldRig.solve(b,dt,1.44)
    if(i===9)sample=all.map(a=>a.dynamicFall?.sim?.frames||0)
   }
   let complete=all.every(a=>!a.dynamicFall)
   let landed=fox.landed&&p.settled&&r.fallen===1
   let end={...dollStats}
   applyField({op:'lift',id:p.cargo.id,side:1})
   let stored=stock.bird>0
   resetRound();state='paused';$('hud').hidden=true;refreshWorld=false;overlay.visible=false;player.root.visible=false
   let cleared=all.every(a=>a.behavior.force===0&&a.behavior.suppression===0&&a.behavior.zone===''&&!a.dynamicFall)
   let q=fox.root.position;camera.position.copy(q).add(new V(.2,.52,1.63));camera.lookAt(q.clone().add(new V(0,.33,0)))
   skyGroup.position.copy(camera.position);openForest();updateGrowth();treeDetail();campusLighting();draw()
   return {leg,suppression,counts,sample,complete,landed,start,end,stored,cleared}
  `)
  console.log(test)
  await page.screenshot({path:path.join(evidence,'fox-reset.jpg'),quality:92,type:'jpeg'})
  fs.writeFileSync(path.join(evidence,'adapters.json'),JSON.stringify({...stats,...check,...test,errors},null,2))
  assert.ok(test.stored&&test.cleared&&test.landed&&test.complete&&test.sample.every(x=>x>7))
  assert.equal(test.end.rejected,test.start.rejected)
  assert.ok(check.independent===29&&check.checks&&check.flightSpeed>0&&check.villagerNear)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1420));process.exitCode=1})
