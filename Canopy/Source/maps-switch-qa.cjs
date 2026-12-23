// One practice room, several maps in a row: each must bring its own light, with
// the body-cam option on and off, and at night.
// node maps-switch-qa.cjs <qa build>
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
;(async()=>{const {browser,all,errors}=await openArena({file:process.argv[2]||'Checks/Work.html',names:['Juniper'],width:960,height:540}),c=all[0];let bad=0
try{
 await c.q("prefs.immortal=true;Arena.open('pvp-practice','','Juniper');0");await c.until("!$('pvpRoom').hidden&&Arena.room.players.size===2")
 for(const [map,cam,time] of [['yard',true,0],['ruins',false,0],['drydock',true,5],['sluice',true,0],['ring',false,0],['yard',true,5]]){
  await c.q("if(Arena.room.phase==='play'){Arena.finish(0);Arena.leavePlay()}0");await c.p.waitForTimeout(150)
  await c.q(`prefs.arenaCam=${cam};Arena.room.map='${map}';Arena.room.time=${time};for(const x of Arena.room.players.values())x.ready=true;Arena.again();0`)
  const on=await c.until(`state==='play'&&Arena.room.phase==='play'&&MapMood.id==='${map}'&&MapMood.ready&&grade.uniforms.mood.value.x===1`,15000);await c.p.waitForTimeout(500)
  const v=await c.j("[camStyle(),scene.fog.color.getHexString(),+scene.environmentIntensity.toFixed(2)]"),ok=on&&v[0]===(cam?2:await c.q('prefs.cameraStyle'));if(!ok)bad++;console.log(ok?'ok  ':'FAIL',map,'body-cam',cam,'time',time,JSON.stringify(v))
  await c.shot('switch-'+map+(time?'-night':''))}
 if(errors.length){bad++;console.log('FAIL page errors',errors.slice(0,3))}else console.log('ok   no page errors')
}catch(e){bad++;console.log('FAIL stopped',String(e.stack).slice(0,500))}
finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(bad?1:0)}})()
