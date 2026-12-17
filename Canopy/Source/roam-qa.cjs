const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const name=process.argv[2]||'Trial07'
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
 const count=await q("entries.length")
 rows.routes=[]
 for(const i of Array.from({length:count},(_,i)=>i)){
   let shoot=[0,3,5,7,9,count-3,count-2,count-1].includes(i)
   const data=await q("(()=>{entrance="+i+";resetRound();state='play';const a=player.root.position.clone();inputAction('KeyW',true);for(let i=0;i<18;i++){now+=1/60;tick(1/60)}sanitize();let d=a.distanceTo(player.root.position);if("+shoot+"){hud();hands(1/60);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();updateTrail();draw();fieldDisplay.frame()}state='paused';return [entries[entrance][0],d,player.hp,activePatrols,actors.filter(a=>a.hp>0&&!a.player).length,camera.position.y-player.root.position.y]})()")
   rows.routes.push(data)
   if(shoot)await p.screenshot({path:out+'site-'+i+'.jpg',quality:88})
 }
 console.log('Free roam tested',count,'locations',rows.routes.filter(x=>!x[1]||x[1]<.04||x[2]!==100||x[3]||x[4]||x[5]<1||x[5]>2.1))
 assert(rows.routes.every(x=>Number.isFinite(x[1])&&x[2]===100&&!x[3]&&x[4]===0&&x[5]>.9&&x[5]<2.25))
 assert.deepEqual(errors,[]);rows.passed=true
 }finally{fs.writeFileSync(out+'state.json',JSON.stringify({rows,errors},null,2));await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,580));process.exitCode=1})
