const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const name=process.argv[2]||'Run05'
if(!/^[a-zA-Z0-9-]+$/.test(name))throw Error('Invalid name')
const out='../../evidence/'+name+'/session/'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling']})
 const rows={},errors=[]
 try{
 const p=await b.newPage({viewport:{width:1088,height:612}})
 p.on('pageerror',e=>{if(errors.length<3)console.log(e.stack?.slice(0,340));errors.push(e.message)})
 await p.goto(require('node:url').pathToFileURL(path.resolve('Checks/'+name+'.html')).href,{timeout:180000})
 await p.waitForFunction(()=>document.getElementById('load').hidden||document.getElementById('load').innerText.includes('Could not'),null,{timeout:150000})
 const q=s=>p.evaluate(s=>window.inspectWorld(s),s)
 await q("lobbyHide();patrols=false;resetRound();state='paused';$('menu').hidden=true;$('hud').hidden=false;document.getElementById('help').hidden=true;prefs.immortal=true;")
 for(const [tag,action,n] of [
 ['stand','',12],['jog',"+KeyW",12],['sprint',"+ShiftLeft",12],['burst',"-ShiftLeft +ShiftLeft",8],
 ['slide',"+ControlLeft",15],['stop',"-ControlLeft -ShiftLeft -KeyW",51],
 ['prone',"+KeyL -KeyL +KeyW",36],['upright',"-KeyW +KeyL -KeyL",35],
 ['lean',"+AltLeft +KeyD",16],['walk',"-KeyD +KeyW",12],
 ['hop',"-KeyW -AltLeft +Space -Space",17],['recover','',58],
 ['water',"place(player,river(12),12);yaw=PI;pitch=.015",38],['dip',"+ControlLeft",45],['rise',"-ControlLeft +Space -Space",42],
 ['site','resetRound();ammo=8',15],['reload','+KeyR -KeyR',31],['cancel','+KeyW +ShiftLeft',13],['short','-KeyW -ShiftLeft +Digit9 -Digit9 +Mouse2 -Mouse2 +Mouse0',73],['release','-Mouse0',27],['end','',215]]){
  let event=/^[+-]/.test(action)?action.split(' ').map(k=>"inputAction('"+k.slice(1)+"',"+(k[0]==='+')+")").join(';'):action
  rows[tag]=await q(`(()=>{state='play';${event}; for(let i=0;i<${n};i++){now+=1/60;tick(1/60)}hud();hands(1/60);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();updateTrail();draw();fieldDisplay.frame();state='paused';return [player.vel.length(),stride.slide,stride.lean,stride.prone,stance,jump,stride.swim,stride.breath,camera.position.y,player.root.position.y,reload,ammo,heldToken?.short||false,thrownTokens.size].map(n=>typeof n==='number'?+n.toFixed(3):n)})()`)
  if(['prone','slide','lean','dip','water','stand','short','reload'].includes(tag))await p.screenshot({path:out+tag+'.jpg',quality:92})
 }
 console.log('Measured',Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v[0]])))
 for(const [k,v] of Object.entries({jog:4.8,sprint:6.5,burst:7.5,prone:.8,walk:3.2,stop:0}))assert(Math.abs(rows[k][0]-v)<.1,k)
 assert(rows.slide[1]>.5&&rows.lean[2]>.9&&rows.prone[3]>.98&&rows.hop[5]>.24&&rows.recover[5]===0)
 assert(rows.water[6]&&rows.dip[7]<1&&rows.rise[7]>rows.dip[7])
 assert(rows.reload[10]>0&&rows.cancel[10]===0&&rows.cancel[11]===8)
 assert(rows.short[12]&&rows.release[13]===1&&rows.end[13]===0)
 if(process.argv.includes('--record')){
  await p.exposeFunction('part',chunk=>fs.appendFileSync(out+'play.webm',Buffer.from(chunk,'base64')))
  fs.writeFileSync(out+'play.webm','')
  await q("state='play';resetRound();prefs.immortal=true")
  const result=await p.evaluate(async()=>{
   const canvas=document.querySelector('canvas#view')
   const stream=canvas.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3100000})
   let next=Promise.resolve()
   rec.ondataavailable=e=>{next=next.then(async()=>{const r=new FileReader();const data=await new Promise(ok=>{r.onload=()=>ok(r.result);r.readAsDataURL(e.data)});await window.part(data.split(',')[1])})}
   const ended=new Promise(ok=>rec.onstop=()=>ok(next))
   const first=performance.now()
   rec.start(3000)
   const items=[
    [1,"inputAction('KeyW',true);inputAction('ShiftLeft',true)"],[1.68,"inputAction('ControlLeft',true)"],[2.55,"sanitize();inputAction('Space',true)"],[3.94,"sanitize();inputAction('KeyL',true)"],[5.16,"inputAction('KeyL',true)"],
    [6.1,"inputAction('Mouse2',true)"],[7.9,"inputAction('Mouse0',true)"],[8.8,"sanitize();inputAction('KeyR',true)"],
    [11.6,"ammo=0;inputAction('KeyR',true)"],[14,"inputAction('Digit9',true)"],[14.8,"inputAction('Mouse0',true)"],[15.75,"inputAction('Mouse0',false)"],
    [20.5,"resetRound();pitch=-.13;inputAction('KeyF',true)"],[24,"inputAction('KeyC',true)"],[25.6,"sanitize();inputAction('AltLeft',true);inputAction('KeyA',true)"],[26.2,"sanitize()"],
    [27,"place(player,river(12),12);yaw=PI;pitch=.035;inputAction('KeyW',true)"],[28.3,"inputAction('ControlLeft',true)"],[29.58,"sanitize();inputAction('Space',true)"],[32,"resetRound();inputAction('Digit0',true)"],[33,"inputAction('Mouse0',true)"],[34,"inputAction('Mouse0',true)"],[35,"inputAction('Mouse0',true)"],
    [36.7,"inputAction('Digit1',true)"],[38,"inputAction('KeyF',true)"],[41,"resetRound();inputAction('Digit8',true)"],[42,"inputAction('Mouse2',true)"],[44.5,"sanitize();inputAction('Digit7',true)"],[45.9,"inputAction('Mouse2',true)"],[47,"sanitize();inputAction('Digit2',true)"],
    [49,"inputAction('KeyW',true)"],[50,"inputAction('ShiftLeft',true)"],[50.2,"inputAction('ShiftLeft',false);inputAction('ShiftLeft',true)"],[51.1,"sanitize()"],[52,"resetRound();inputAction('KeyL',true);inputAction('KeyW',true)"],[55,"sanitize();inputAction('KeyL',true)"],[56,"inputAction('KeyC',true)"],[57,"inputAction('Mouse2',true)"],[59.3,"sanitize()"],[60.4,"void 0"]]
   for(const [t,code] of items){await new Promise(ok=>setTimeout(ok,Math.max(0,first+1000*t-performance.now())));window.inspectWorld(code)}
   rec.stop();await ended;stream.getTracks().forEach(t=>t.stop())
   return {seconds:(performance.now()-first)/1000,steps:items.length}
  })
  console.log('Captured',result);rows.video=result
 }
 assert.deepEqual(errors,[]);rows.passed=true
 }finally{fs.writeFileSync(out+'state.json',JSON.stringify({rows,errors},null,2));await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,580));process.exitCode=1})
