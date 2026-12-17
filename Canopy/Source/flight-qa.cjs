const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
require('./mission-qa.cjs')(async({p,q,snap,out})=>{
 await p.click('#chooseJapan')
 await p.click('#missionList button:enabled')
 await p.click('#missionSingle')
 const setup=await q("(()=>{state='paused';return [Campaign.cinematic,!!Flight.craft,Flight.crew.length]})()")
 console.log(setup);assert.deepEqual(setup,[true,true,2])
 let rows=[]
 for(let [name,t] of [['title',4.6],['aerial',9.8],['entrance',16.42],['miller',22],['map',44],['brief',63],['early',88],['approach',92],['wheels',94.56],['parked',102],['door',109],['step',114.52],['outside',116.8]]){
  const a=await q("(()=>{let s=Campaign.current;state='play';s.flightTime="+t+"-.016;now+=.016;Campaign.frame(.016);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();draw();state='paused';return [s.flightTime,...camera.position.toArray(),...Flight.craft.position.toArray(),s.caption?.speaker]})()")
  rows.push(a);assert(a.slice(0,7).every(Number.isFinite))
  await snap(name)
 }
 console.log('poses sampled')
 const after=await q("(()=>{state='play';Campaign.input('Space',false);let s=Campaign.current;let r=[s.cinema,s.index,Campaign.saved(s.mission.id),player.root.visible,overlay.visible];showMenu('paused');Campaign.action('exit');return [...r,!TheatreWorld.active,!Flight.craft.visible]})()")
 assert.deepEqual(after,[false,0,true,true,true,true,true])
 fs.writeFileSync(path.join(out,'poses.json'),JSON.stringify({rows,after},null,2))
})
