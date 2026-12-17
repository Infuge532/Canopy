const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const trial=process.env.CANOPY_TRIAL||'Field0'
if(!/^[a-zA-Z0-9-]+$/.test(trial))throw Error('Invalid QA name')
const out='../../evidence/'+(trial==='Field0'?'field':trial)+'/',report={errors:[],runs:[]}
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('pageerror',e=>{console.log(e.stack?.slice(0,430));report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text().slice(0,280));console.log(m.text().slice(0,260))}})
 await page.goto(pathToFileURL(path.resolve('Checks/'+trial+'.html')).href,{timeout:140000})
 await page.waitForFunction(()=>document.getElementById('load').hidden||document.getElementById('load').textContent.includes('Could not'),null,{timeout:120000})
 const q=s=>page.evaluate(s=>window.inspectWorld(s),s)
 const act=s=>q("(()=>{state='play';const step=n=>{for(let j=0;j<n;j++){now+=1/60;tick(1/60)}};try{"+s+"}finally{if(state!=='lost')state='paused'}})()")
 const snap=async name=>{
  await act("if(!collapse)hud();hands(1/60);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();updateTrail();draw()")
  await page.screenshot({path:out+name+'.jpg',quality:94})
 }
 assert(await q("!!player&&DATA.plumeData?.frames?.length===48"))
 await q("lobbyHide();$('options').showModal()")
 await page.locator('#immortal').setChecked(true)
 assert.equal(await q('prefs.immortal'),true)
 await page.locator('#closeOpt').click()
 await q("startBasin('solo','','Scout');state='paused'")
 console.log('Started Solo')
 report.protection=await act(`elapsed=8;guard=40;const rival=actors[1];damage(player,150,rival)
 damage(player,34,null,null,null,'wild');damage(player,50,null,null,null,'blast');damage(player,3,null,null,null,'hunger')
 player.hp=0;firstPersonFall();step(3);return [player.hp,guard,!!collapse,basin.ended,JSON.parse(localStorage.getItem(prefsKey)).immortal]`)
 assert.deepEqual(report.protection,[100,40,false,false,true])
 await q("$('options').showModal()")
 await page.locator('#immortal').setChecked(false)
 await page.locator('#closeOpt').click()
 for(let i=0;i<3;i++){
  let test=await q(`(()=>{player.hp=13;hunger=0;starve=1.95;kills=41;guard=75;stock.axe=93;dressings=17;basin.day=9;basin.team=10
   toBasinMenu();startBasin('solo','','Scout')
   state='paused'
   let rows=actors.filter(a=>a!==player&&a.hp>0).map(a=>{let o=eye(a),v=eye(player).sub(o),d=v.length()
    return [dist(a,player),obstacle(o,v.normalize(),d)<d-.1]})
   return {rows,stats:[player.hp,hunger,starve,kills,stock.axe,dressings,guard,basin.day,basin.team,!!collapse]}})()`)
  console.log('Fresh run',i,test)
  report.runs.push(test)
  assert.deepEqual(test.stats,[100,100,0,0,1,2,0,1,0,false])
  assert(test.rows.length>=2&&test.rows.every(([r,hidden])=>r>=60&&hidden))
  if(i===0)await snap('start')
  let values=await act(`step(174);damage(player,1000,actors[1]);let current=player.hp;step(119);let quiet=actors.every(a=>!a.target)
    step(192);return [current,quiet,player.hp,basin.ended,actors.filter(a=>!a.player&&a.hp>0).map(a=>dist(a,player))]`)
  console.log('Eight seconds',values)
  test.atEightSeconds=values
  assert.deepEqual(values.slice(0,4),[100,true,100,false])
 }
 report.fair=await act(`let a=actors[1],p=player.root.position;place(a,p.x+5,p.z-1);guard=0
   const shield=fieldHealth.quiet()
   for(let i=0;i<12;i++)damage(player,18,a)
   let point=new V(500,.8,500),end=new V(506,.8,500),tile={}
   fieldHealth.plant(502,0,500,1.2,2.1,tile);fieldHealth.plant(504,0,500,1.2,2.1,tile)
   const dense=fieldHealth.leafCover(point,end);fieldHealth.release(tile)
   let first=fieldHealth.chance(a,player,4,0,difficultyLevels[1]);a.attempts=4
   let later=fieldHealth.chance(a,player,4,0,difficultyLevels[1]);a.vel.x=2.2
   let moving=fieldHealth.chance(a,player,4,0,difficultyLevels[1]),far=fieldHealth.chance(a,player,13,.52,difficultyLevels[1])
   let reactions=runRules.rivals.reaction.map((v,i)=>{prefs.difficulty=i;fieldHealth.focus(a,null);fieldHealth.focus(a,player);return a.reactionDelay})
   prefs.difficulty=1
   return {hp:player.hp,shield,dense,clear:fieldHealth.leafCover(point,end),first,later,moving,far,reactions,coverCells:fieldHealth.shrubs.size}`)
 console.log(report.fair)
 const f=report.fair
 assert(f.hp===74&&!f.shield&&f.dense===1&&f.clear===0&&f.first<f.later&&f.later>f.moving&&f.moving>f.far&&f.coverCells>15)
 assert.deepEqual(f.reactions,[.9,.73,.56,.4])
 await snap('damage')
 report.cause=await act(`for(let i=0;i<3;i++){elapsed+=1.02;damage(player,99,actors[1])}
   let cause=$('downCause').textContent;step(118);return [cause,basin.ended,$('brief').textContent]`)
 console.log('End',report.cause);assert(report.cause[1]&&report.cause[0].includes('Rival')&&report.cause[2].includes(report.cause[0]))
 await page.waitForTimeout(720)
 await page.screenshot({path:out+'cause.jpg',quality:93})
 await q("toBasinMenu();startBasin('solo','','Scout');state='paused'")
 report.switch=await act(`elapsed=9;player.hp=3;damage(player,12,actors[1]);return !!collapse`)
 assert(report.switch)
 await q("$('options').showModal()")
 await page.locator('#immortal').setChecked(true)
 await page.locator('#closeOpt').click()
 assert.deepEqual(await act("step(121);return [player.hp,!!collapse,basin.ended]"),[100,false,false])
 report.resume=await q(`(()=>{
   prefs.immortal=false;player.hp=13;hunger=0;stock.axe=7;kills=4;elapsed=132;basin.clock=132
   let saved={mode:'solo',host:encodeSurvivor(),world:encodeWorld()}
   toBasinMenu();startBasin('solo','','Scout',saved)
   let resume=[player.hp,hunger,stock.axe,kills,Math.round(elapsed),fieldHealth.protected()]
   prefs.immortal=true;toBasinMenu();startBasin('solo','','Scout',saved)
   let protectedResume=player.hp
   toBasinMenu();startBasin('solo','','Scout')
   let fresh=[player.hp,hunger,stock.axe,kills];state='paused'
   return {resume,protectedResume,fresh}
 })()`)
 assert.deepEqual(report.resume,{resume:[13,0,7,4,132,false],protectedResume:100,fresh:[100,100,1,0]})
 if(process.argv.includes('--fx')){
  await act("toBasinMenu('',true);patrols=false;entrance=0;resetRound();state='play';$('menu').hidden=true;hideHUD=true;$('hud').hidden=true;let p=player.root.position;lightBloom(new V(p.x,solidY(p.x,p.z-6.8),p.z-6.8))")
  let prev=0
  for(let k of [2,9,22,49,85,132]){
   await act('step('+(k-prev)+')');prev=k;await snap('plume-'+k)
  }
 }
 if(process.argv.includes('--fps')){
  await q("toBasinMenu(); startBasin('solo','','Scout'); state='play'; prefs.immortal=true; window.phaseFrameCount=0; const countDraw=draw;draw=function(){window.phaseFrameCount++;return countDraw()}")
  report.webGPU=await page.evaluate(async()=>{try{const gpu=navigator.gpu,dev=await gpu?.requestAdapter();return {api:!!gpu,adapter:!!dev,features:dev?.features.size||0}}catch(e){return {error:e.message}}})
  report.fps={}
  for(const mode of ['eco','balanced','ultra']){
   await q("Object.assign(prefs,profiles."+mode+"); applySettings(false);state='play'")
   await page.waitForTimeout(3300)
   let data=await page.evaluate(async()=>{let first=performance.now(),a=window.phaseFrameCount
    await new Promise(r=>setTimeout(r,10000));let time=performance.now()-first,n=window.phaseFrameCount-a
    return {frames:n,ms:time,fps:1000*n/time,device:window.inspectWorld("(()=>{let gl=renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');return ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'Unknown'})()"),state:window.inspectWorld('state'),buffer:window.inspectWorld('[renderer.domElement.width,renderer.domElement.height]')}})
   report.fps[mode]=data;console.log(mode,data);assert(data.frames>0&&data.state==='play')
  }
 }
 assert.deepEqual(report.errors,[]);report.passed=true;console.log('Phase 0 field checks passed')
 }finally{fs.writeFileSync(out+'field.json',JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,950));process.exitCode=1})
