// Run after node build.cjs --qa --out=Checks/Final210.html
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('fs'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 let b=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 let page=await b.newPage({viewport:{width:1280,height:720}})
 let report={errors:[]}
 page.on('pageerror',e=>{console.log('page',e.stack.slice(0,420));report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,340));report.errors.push(m.text().slice(0,190))}})
 try{
  await page.goto(pathToFileURL(path.resolve('Checks/Final210.html')).href,{timeout:120000})
  await page.waitForFunction(()=>document.getElementById('load').hidden||document.getElementById('load').textContent.includes('Could not'),null,{timeout:90000}).catch(()=>{})
  if(report.errors.length)throw Error(report.errors[0])
  const q=s=>page.evaluate(s=>window.inspectWorld(s),s)
  const work=async(code='')=>q("(()=>{state='play';const run=n=>{for(let i=0;i<n;i++){now+=1/60;tick(1/60)}}; const bear=forestBears[0],key=(k,d=true)=>inputAction(k,d);try{"+code+"}finally{if(state!=='lost')state='paused'}})()")
  const snap=async name=>{
   await work("hud();hands(1/60);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();draw()")
   await page.screenshot({path:'Checks/Trail210-'+name+'.jpg',quality:95})
  }
  await work("lobbyHide();entrance=entries.length-1;patrols=false;$('menu').hidden=true;resetRound();openForest();prefs.immortal=false;guard=0;overlay.visible=true;toastTime=0;run(2);animateWorld(now);campusLighting();updateGrowth();treeDetail();updateTrail();draw()")
  let info=await q("forestBears.map(b=>[b.root.position.toArray(),b.mode,b.root.visible,b.mask?.name,b.coat?.name])")
  console.log(info[0]);report.territories=info
  assert.equal(info.length,8)
  await snap('trail')
  await work("key('Digit9');key('Digit9',false);run(35)")
  await snap('draw')
  await work("key('Mouse0');run(23)")
  await snap('aim')
  await work("key('Mouse0',false);run(11)")
  await snap('cast')
  let thrown=await work("run(7);return [trailStock[0][0],thrownTokens.size,heldToken.released]")
  console.log('throw',thrown);assert.deepEqual(thrown,[3,1,true])
  await work('run(30);pitch=-1.07;updatePlayer(0);key("KeyT");key("KeyT",false);run(36)')
  await snap('disc')
  let placed=await work('key("Mouse0");key("Mouse0",false);run(42);return [trailStock[0][1],thrownTokens.size,player.hp]')
  console.log('place',placed);assert.equal(placed[1],2)
  let checkpoint=await q('expeditionRow(true)');assert.equal(checkpoint.items.length,2)
  let restore=await work("let w=JSON.parse(JSON.stringify({mode:'classic',host:encodeSurvivor(),world:encodeWorld()}));resetRound();restoreCheckpoint(w);return [thrownTokens.size,trailStock[0],forestBears[0].mode]")
  report.restore=restore;console.log('restored',restore);assert.deepEqual(restore.slice(0,2),[2,[3,2]])
  let pulse=await work('key("KeyY");key("KeyY",false);run(7);return [thrownTokens.size,player.hp]')
  console.log('trigger',pulse);assert.equal(pulse[0],1)
  await snap('bloom')
  report.pulse=pulse
  let timer=await work("prefs.immortal=true;let o=[...thrownTokens.values()][0];while(thrownTokens.size&&o.time<3.2)run(1);return [o.time,thrownTokens.size]")
  console.log('detonation',timer)
  assert(timer[0]>=2.99999&&timer[0]<3.02&&timer[1]===0)
  await work("resetRound();openForest();prefs.immortal=false;guard=0;run(2);toastTime=0")
  let frames=[]
  for(let f=0;f<540;f++){
   let data=await work("run(1);return [bear.mode,Math.floor(bear.time*60),!!bearGrip,player.hp,!!collapse]")
   if(!frames.length||frames.at(-1)[1]!==data[0]||frames.at(-1)[2]!==data[3])frames.push([f,data[0],data[3]])
   if(data[0]==='Charge'&&data[1]===27)await snap('charge')
   if(data[0]==='Pounce'&&data[1]===30)await snap('jump')
   if(data[0]==='Maul'&&[16,42,61,95].includes(data[1]))await snap('pin'+data[1])
   if(data[4])break
  }
  console.log('encounter',frames);report.encounter=frames
  await snap('down')
  await work("resetRound();openForest();guard=0;toastTime=0;run(3);pitch=-.071;updatePlayer(0)")
  let shots=await work("let out=[];for(let i=0;i<4;i++){resolveAttack(false);run(5);out.push([bear.hp,bear.mode])}return out")
  console.log('hits',shots);report.hits=shots
  await snap('react')
  await work("run(77)")
  await snap('fall')
  await work("run(69);player.root.position.z=71;player.root.position.y=solidY(77,71);pitch=-.32;updatePlayer(0)")
  await snap('rest')
  assert.equal(shots[3][0],0);assert.equal(frames.at(-1)[2],0)
  let wall=await work("entrance=14;resetRound();const d=homeDoors[0];place(player,d.c.x+1.33,d.point.z+1.68);yaw=0;pitch=-.21;openForest();run(3);animateWorld(now);campusLighting();updateGrowth();treeDetail();scene.updateMatrixWorld();key('KeyT');key('KeyT',false);run(39);let patch=targetPatch();key('Mouse0');key('Mouse0',false);run(47);return [patch?.n.toArray(),thrownTokens.size,trailStock[0][1]]")
  console.log('wall',wall);report.wall=wall;await snap('wall')
  assert(wall[0]&&Math.abs(wall[0][2])>.87);assert.equal(wall[1],1)
  let pressure=await work("prefs.immortal=true;key('KeyY');key('KeyY',false);run(8);return [player.hp,thrownTokens.size]")
  assert.deepEqual(pressure,[100,0])
  let check=await work("entrance=16;resetRound();openForest();run(6);key('Digit9');key('Digit9',false);run(32);key('Mouse0');run(28);key('Mouse2');key('Mouse2',false);key('Mouse0',false);run(34);return [!!heldToken,thrownTokens.size,trailStock[0][0]]")
  assert.deepEqual(check,[false,0,4])
  const sites=[]
  for(let i=0;i<info.length;i++){
   let row=await work("resetExpedition();let b=forestBears["+i+"],p=b.root.position;place(player,p.x,p.z+8);openForest();run(3);return [b.root.visible,walkableBear(p.x,p.z,b),p.toArray(),bank(p.x,p.z)]")
   sites.push(row)
   console.log('territory',i,row.slice(0,2))
  }
  report.sites=sites;assert(sites.every(r=>r[0]&&r[1]))
  assert.deepEqual(report.errors,[])
 }finally{
  fs.writeFileSync('Checks/Trail210.json',JSON.stringify(report,null,2))
  await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
