const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
require('./mission-qa.cjs')(async({p,q,snap,out})=>{
 const results=[]
 await q("Theatre.hide();StoryLobby.start('solo');state='play';prefs.immortal=true;Campaign.input('Space',false);state='paused'")
 const scene=(action,frames=6)=>q(`(()=>{
  let s=Campaign.current;state='play'
  ${action}
  for(let k=0;k<${frames};k++){now+=1/60;tick(1/60);Campaign.frame(1/60)}
  if(!s.cinema){hud();hands(.016)}
  animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();updateTrail();draw()
  fieldDisplay.frame()
  state='paused'
  return {id:s.step.id,blocked:s.blocked,live:StoryEncounter.living().length,cinema:s.cinema,caption:s.caption?.text,stats:s.stats,tag:Campaign.view().objective,pos:player.root.position.toArray(),save:Campaign.saved('bamboo')}
 })()`)
 const move=`let p=s.point;player.root.position.copy(p);player.vel.setScalar(0);for(let j=0;j<28;j++)openForest();jump=0;up=0;pitch=-.22;yaw=0;`
 const check=async(id,a)=>{
  results.push(a);fs.writeFileSync(path.join(out,'chapters.json'),JSON.stringify(results,null,2))
  console.log(id,a.id,a.live,a.blocked)
  assert.equal(a.id,id);assert(a.pos.every(Number.isFinite))
 }
 await check('landing',await scene(''));await snap('landing')
 for(const id of ['trail','camp','letter','bank','river','orders','trench','radio','prison']){
  let a=await scene(move+"s.stageTime=1;if(s.step.action){inputAction('KeyE',true);inputAction('KeyE',false)}",9)
  await check(id,a)
  if(['letter','orders','radio','prison'].includes(id))await snap(id)
 }
 let a=await scene('',10);assert(a.blocked&&a.live>0)
 const down="for(let a of StoryEncounter.living())damage(a,120,player,a.chest.getWorldPosition(new V()),{part:0});"
 a=await scene(down,15);assert(!a.blocked)
 a=await scene("showMenu('paused');Campaign.action('checkpoint');",12)
 assert(a.id==='prison'&&a.blocked&&a.live>0)
 await scene(down,6)
 a=await scene(move+'s.stageTime=1;',4);await check('gate',a)
 if(!process.argv.includes('--release'))return
 await snap('gate')
 await scene(move+"inputAction('KeyE',true);",20)
 a=await scene("inputAction('KeyE',false);",25);assert(!a.cinema)
 a=await scene("inputAction('KeyE',true);",62);assert.equal(a.cinema,'rescue')
 for(const [id,t] of [['hayes',2],['tool',9.2],['opening',16.4],['release',22],['yard',30.5]]){
  a=await scene('s.rescueTime='+t,3)
  await snap(id)
 }
 a=await scene('s.rescueTime=31.99;',4)
 await check('rescue',a);assert.equal(a.stats.rescued,10)
 await snap('accounted')
 let survivors=await q("(()=>{const r=Rescue.crew();return {open:Rescue.open,people:r.map(a=>[a.pacific.profile.name,a.root.visible,...a.root.position.toArray()])}})()")
 assert(survivors.open&&survivors.people.length===10)
 fs.writeFileSync(path.join(out,'survivors.json'),JSON.stringify(survivors,null,2))
 a=await scene("showMenu('paused');Campaign.action('checkpoint');",6)
 assert.equal(a.id,'rescue');assert(await q('Rescue.open'))
 if(!process.argv.includes('--return'))return
})
