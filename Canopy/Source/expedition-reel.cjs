// node build.cjs --out=Checks/Final210.html --qa && node take-reel.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 let report={ok:false,errors:[]}
 try{
 const page=await browser.newPage({viewport:{width:1152,height:648}})
 page.on('pageerror',e=>{console.log(e.message);report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text().slice(0,570));console.error(report.errors.at(-1))}})
 await page.goto(require('url').pathToFileURL(process.cwd()+'/'+(process.argv[2]||'Checks/Final210.html')).href,{timeout:90000})
 await page.waitForFunction(()=>document.getElementById('load').hidden||document.getElementById('load').textContent.includes('Could not load'),null,{timeout:90000})
 assert.deepEqual(report.errors,[])
 const qa=code=>page.evaluate(s=>window.inspectWorld(s),code)

 const q=qa

 await q("startBasin('classic');patrols=false;entrance=14;requestPlay(true);state='paused';prefs.immortal=true;prefs.mirrorOn=false;renderer.setPixelRatio(1);renderer.setSize(1152,648);overlay.visible=false")
 const path=require('path'),bin=process.env.CANOPY_FFMPEG||'ffmpeg'
 const encoder=require('child_process').spawn(bin,['-loglevel','error','-y','-f','image2pipe','-framerate','60','-i','-','-an','-vf','scale=1152:648','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','../Canopy-2.1.0-Animations.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const end=new Promise((res,rej)=>{encoder.on('error',rej);encoder.on('exit',c=>c===0?res():rej(Error('Encoder '+c)))})

 await q(`window.frame210=(n,t)=>{
   state='play';now+=1/60
   if(!t){
    entrance=n===0?14:16;resetRound();openForest();campusLighting();updateGrowth();treeDetail()
    if(n===0){
     const r=villagers[2],p=r.root.position
     Object.assign(r,{mode:'daily',pace:0,wave:1,hp:100,panic:0,injured:0})
     r.root.rotation.y=0;r.root.visible=true
     place(player,p.x,p.z+1.8);yaw=0;pitch=-.17;updatePlayer(.016);openForest();updateGrowth()
     overlay.visible=false;player.root.visible=false
     camera.position.copy(p);camera.position.z+=1.32;camera.position.y+=1.53
     camera.lookAt(p.x,p.y+1.39,p.z)
    }else{
     overlay.visible=true;pitch=-.09;updatePlayer(0)
     if(n===1)forestBears[0].life=1.96
     if(n===2){forestBears[0].life=2.3;player.root.position.z=74;player.root.position.y=solidY(77,74);pitch=-.132;updatePlayer(0)}
     if(n===3){forestBears[0].hp=0;forestBears[0].mode='Fall';forestBears[0].root.position.x=98;takeToken(0)}
    }
   }
   if(n===0){
    const r=villagers[2];r.time+=1/60;poseResident(r,0,1/60)
   }else{
    if(n===2&&[10,20,30,40].includes(t))resolveAttack(false)
    if(n===3){
     if(t===28)inputAction('Mouse0',true)
     if(t===54)inputAction('Mouse0',false)
     if(t===96){pitch=-1.15;takeToken(1)}
     if(t===131){inputAction('Mouse0',true);inputAction('Mouse0',false)}
     if(t===184)inputAction('KeyY',true)
    }
    tick(1/60);hands(1/60)
   }
   animateWorld(now);draw();state='paused'
   return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
  };null`)
 for(let [n,count] of [80,262,151,220].entries()){
  for(let t=0;t<count;t++){
   const data=Buffer.from(await q('frame210('+n+','+t+')'),'base64')
   if(t%60===20)fs.writeFileSync('Checks/reel210-'+n+'-'+t+'.jpg',data)
   if(!encoder.stdin.write(data))await require('node:events').once(encoder.stdin,'drain')
  }
  console.log('Take',n,count)
 }
 encoder.stdin.end();await end;assert.deepEqual(report.errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
