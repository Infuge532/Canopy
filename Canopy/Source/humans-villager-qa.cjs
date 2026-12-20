// Villagers up close: node humans-villager-qa.cjs <html> <tag>
const boot=require('./camp-harness.cjs')
const [,,html,tag='hv']=process.argv
boot(html,async({p,q,shot,start})=>{
 await start()
 await q("overlay.visible=false;document.querySelectorAll('#hud,#nav,#toast,#crosshair').forEach(n=>n.hidden=true);0")
 const n=await q(`(()=>{const v=villagers[0],t=v.town;place(player,t.x,t.z);player.root.visible=false;for(let i=0;i<200;i++)stepVillagers(.02);return villagers.length})()`)
 console.log('villagers',n)
 for(let i=0;i<4;i++){
  await q(`(()=>{const v=villagers.filter(v=>v.root.visible)[${i}]||villagers[${i}];for(let k=0;k<20;k++)stepVillagers(.02);v.root.updateMatrixWorld(true);const c=v.root.position,y=v.root.rotation.y
   camera.fov=40;camera.updateProjectionMatrix();camera.position.set(c.x-Math.sin(y)*2.6,c.y+1.3,c.z-Math.cos(y)*2.6);camera.lookAt(c.x,c.y+.95,c.z);camera.updateMatrixWorld(true);openForest();campusLighting();updateGrowth();treeDetail();draw();return 0})()`)
  await shot(tag+'-'+i)
 }
},{w:1100,h:800}).then(e=>console.log('errors',e.length,e.slice(0,3))).catch(e=>{console.error(e);process.exit(1)})
