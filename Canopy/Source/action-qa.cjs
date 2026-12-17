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
 await q("prefs.cameraStyle=2;entrance=0;resetRound();yaw=0;pitch=-.07")
 await p.keyboard.press('F7')
 await p.locator('.lil-gui.autoPlace').first().waitFor({timeout:3000})
 await p.keyboard.press('F7')
 const run="now+=1/60;tick(1/60);"
 for(const [tag,code,n] of [
  ['boots','pitch=-1.4',32],
  ['hip','pitch=0;weaponSpring.mouse(-.055,.036)',1],
  ['return','',72],
  ['sight','aim=true',37],
  ['patrol','aim=false;yaw=0;pitch=-.12;place(actors[1],player.root.position.x,player.root.position.z-4);actors[1].think=10;actors[1].cool=100',1],
  ['leg','damage(actors[1],28,player,actors[1].legs[0].shin.getWorldPosition(new V()),{part:-1})',6],
  ['impact','damage(actors[1],91,player,actors[1].chest.getWorldPosition(new V()),{part:0})',19],
  ['settle','',148],
  ['flight','chooseVariant(3);weaponSpring.shoot()',0],
  ['clear','',20]
 ]){
  rows[tag]=await q("(()=>{state='play';"+code+";for(let i=0;i<"+n+";i++){"+run+"}hud();hands(1/60);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();updateTrail();draw();fieldDisplay.frame();state='paused';const a=actors[1],s=CharacterCore.get(a);return {hp:a.hp,zone:s.zone,pressure:s.suppression,fov:camera.fov,aim:weaponSpring.direction().angleTo(forward()),active:weaponSpring.shots.length,sim:{...dollStats}}})()")
  console.log(tag,rows[tag].hp,rows[tag].aim,rows[tag].active)
  if(!['sight','return','clear','flight'].includes(tag))await p.screenshot({path:out+tag+'.jpg',quality:90})
 }
 assert(rows.hip.aim>.035&&rows.return.aim<.005&&rows.sight.fov<rows.hip.fov)
 assert(rows.leg.hp===72&&rows.leg.zone==='leg'&&rows.leg.pressure>0)
 assert(rows.impact.hp===0&&rows.settle.sim.steps>0)
 assert(rows.flight.active===1&&rows.clear.active===0)
 if(process.argv.includes('--record')){
  await p.exposeFunction('part',chunk=>fs.appendFileSync(out+'play.webm',Buffer.from(chunk,'base64')))
  fs.writeFileSync(out+'play.webm','')
  await q("state='play';resetRound();chooseVariant(0);prefs.immortal=true;prefs.cameraStyle=2;pitch=-1.33")
  const result=await p.evaluate(async()=>{
   const canvas=document.querySelector('canvas#view')
   const stream=canvas.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3100000})
   let next=Promise.resolve()
   rec.ondataavailable=e=>{next=next.then(async()=>{const r=new FileReader();const data=await new Promise(ok=>{r.onload=()=>ok(r.result);r.readAsDataURL(e.data)});await window.part(data.split(',')[1])})}
   const ended=new Promise(ok=>rec.onstop=()=>ok(next))
   const first=performance.now()
   rec.start(3000)
   const items=[
    [.9,"pitch=-.1"],[1,"inputAction('KeyW',true);inputAction('ShiftLeft',true)"],[1.68,"inputAction('ControlLeft',true)"],[2.55,"sanitize();inputAction('Space',true)"],[3.94,"sanitize();inputAction('KeyL',true)"],[5.16,"inputAction('KeyL',true)"],
    [6.1,"inputAction('Mouse2',true)"],[7.9,"inputAction('Mouse0',true)"],[8.8,"sanitize();inputAction('KeyR',true)"],
    [11.6,"ammo=0;inputAction('KeyR',true)"],[14,"inputAction('Digit9',true)"],[14.8,"inputAction('Mouse0',true)"],[15.75,"inputAction('Mouse0',false)"],
    [20.5,"resetRound();pitch=-.13;inputAction('KeyF',true)"],[24,"inputAction('KeyC',true)"],[25.6,"sanitize();inputAction('AltLeft',true);inputAction('KeyA',true)"],[26.2,"sanitize()"],
    [27,"place(player,river(12),12);yaw=PI;pitch=.035;inputAction('KeyW',true)"],[28.3,"inputAction('ControlLeft',true)"],[29.58,"sanitize();inputAction('Space',true)"],[32,"resetRound();inputAction('Digit0',true)"],[33,"inputAction('Mouse0',true)"],[34,"inputAction('Mouse0',true)"],[35,"inputAction('Mouse0',true)"],
    [36.7,"inputAction('Digit1',true)"],[38,"inputAction('KeyF',true)"],[41,"resetRound();inputAction('Digit8',true)"],[42,"inputAction('Mouse2',true)"],[44.5,"sanitize();inputAction('Digit7',true)"],[45.9,"inputAction('Mouse2',true)"],[47,"sanitize();inputAction('Digit2',true)"],
    [49,"inputAction('KeyW',true)"],[50,"inputAction('ShiftLeft',true)"],[50.2,"inputAction('ShiftLeft',false);inputAction('ShiftLeft',true)"],[51.1,"sanitize()"],[52,"resetRound();inputAction('KeyL',true);inputAction('KeyW',true)"],[55,"sanitize();inputAction('KeyL',true)"],[56,"inputAction('KeyC',true)"],[57,"inputAction('Mouse2',true)"],[59.3,"sanitize()"],[60.4,"resetRound();chooseVariant(0);pitch=-1.3"],[63,"pitch=-.085;place(actors[1],player.root.position.x,player.root.position.z-4);actors[1].cool=50"],
   [65,"damage(actors[1],28,player,actors[1].legs[0].shin.getWorldPosition(new V()),{part:-1})"],
   [67,"damage(actors[1],98,player,actors[1].chest.getWorldPosition(new V()),{part:0})"],
   [71,"ammo=5;refill()"],[73,"inspection=2.4"],[76,"inputAction('Digit9',true);inputAction('Digit9',false)"],
   [77,"inputAction('Mouse0',true)"],[78,"inputAction('Mouse0',false)"],[83,"inputAction('Digit2',true)"],
   [85,"prefs.immortal=false;damage(player,22,actors[1],player.root.position)"],[90.45,"sanitize()"]]
   for(const [t,code] of items){await new Promise(ok=>setTimeout(ok,Math.max(0,first+1000*t-performance.now())));window.inspectWorld(code)}
   rec.stop();await ended;stream.getTracks().forEach(t=>t.stop())
   return {seconds:(performance.now()-first)/1000,steps:items.length}
  })
  console.log('Captured',result);rows.video=result
 }
 assert.deepEqual(errors,[]);rows.passed=true
 }finally{fs.writeFileSync(out+'state.json',JSON.stringify({rows,errors},null,2));await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,580));process.exitCode=1})
