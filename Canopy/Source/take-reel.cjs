// node build.cjs --out=Checks/Final200.html --qa && node take-reel.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 let report={ok:false,errors:[]}
 try{
 const page=await browser.newPage({viewport:{width:1152,height:648}})
 page.on('pageerror',e=>{console.log(e.message);report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text().slice(0,570));console.error(report.errors.at(-1))}})
 await page.goto(require('url').pathToFileURL(process.cwd()+'/'+(process.argv[2]||'Checks/Final200.html')).href,{timeout:90000})
 await page.waitForFunction(()=>document.getElementById('load').hidden||document.getElementById('load').textContent.includes('Could not load'),null,{timeout:90000})
 assert.deepEqual(report.errors,[])
 const qa=code=>page.evaluate(s=>window.inspectWorld(s),code)

 const q=qa
 await q("startBasin('classic');patrols=false;entrance=14;requestPlay(true);prefs.cap=30;refreshWorld=true")
 const photo=async name=>{await page.waitForTimeout(440);await page.screenshot({path:'Checks/refuge-'+name+'.jpg',quality:94})}
 await q("window.advance=n=>{for(let i=0;i<n*60;i++){stepVillagers(1/60);stepHomeDoors(1/60)}};window.doorVisit=i=>{const d=homeDoors[i];place(player,d.c.x,d.point.z+1.72);yaw=0;pitch=-.12;updatePlayer(0);supplies(0);refreshWorld=true};window.peek=()=>villagers.map(r=>[r.id,r.mode,r.home?.phase,r.route.length,...r.root.position.toArray().map(Math.round)])")

 const path=require('path'),bin=process.env.CANOPY_FFMPEG||'ffmpeg'
 const encoder=require('child_process').spawn(bin,['-loglevel','error','-y','-f','image2pipe','-framerate','60','-i','-','-an','-vf','scale=1152:648','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','../Canopy-2.0.0-Animations.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const end=new Promise((res,rej)=>{encoder.on('error',rej);encoder.on('exit',c=>c===0?res():rej(Error('Encoder '+c)))})
 await q("state='paused';advance(14);window.renderDoor=()=>{now+=1/60;stepVillagers(1/60);stepHomeDoors(1/60);animateWorld(now);campusLighting();draw();return renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]}")
 for(let i of [0,1,2]){
  const frames=await q("doorVisit("+i+");openForest();updateGrowth();treeDetail();let d=homeDoors["+i+"];if(!startBreach(d,"+i+",1))throw Error('Door not ready');d.scene.age=-1/60;performances.takes["+i+"].frames.length")
  for(let j=0;j<frames-1;j++){
   const data=Buffer.from(await q('renderDoor()'),'base64')
   if(j===57)fs.writeFileSync('Checks/reel'+i+'.jpg',data)
   if(!encoder.stdin.write(data))await require('node:events').once(encoder.stdin,'drain')
  }
  await q('stepHomeDoors(.12)')
  console.log('Captured',i,frames-1)
 }
 encoder.stdin.end();await end;assert.deepEqual(report.errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
