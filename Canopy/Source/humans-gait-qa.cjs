// Gait strip, side view: node humans-gait-qa.cjs <html> <tag> role:i speed [classic]
const boot=require('./camp-harness.cjs')
const [,,html,tag='hg',who='guard:3',speed='1.4']=process.argv
boot(html,async({p,q,shot,start})=>{
 await start()
 await q("overlay.visible=false;document.querySelectorAll('#hud,#nav,#toast,#crosshair').forEach(n=>n.hidden=true);0")
 const [role,i]=who.split(':')
 await q(`(()=>{for(const b of actors.slice(1))b.root.visible=b.shadow.visible=false
  const o={x:-8.58,z:8.6};let a
  if(role!=='classic'){a=StoryCast.actor('${role}',${i||0});StoryCast.deploy(a,o,Math.PI)}else{a=actors[1];a.hp=100;a.root.visible=a.shadow.visible=true;place(a,o.x,o.z)}
  window.ga=a;player.root.visible=false;a.phase=0
  for(let k=0;k<90;k++){a.vel.set(0,0,-${speed});a.root.rotation.y=Math.PI;animateActor(a,1/60,${speed})}
  return 0})()`.replace("role!=='classic'",`'${role}'!=='classic'`))
 for(let s=0;s<6;s++){
  await q(`(()=>{const a=ga;for(let k=0;k<6;k++){a.vel.set(0,0,${speed});a.root.rotation.y=Math.PI;animateActor(a,1/60,${speed})}a.root.updateMatrixWorld(true)
   const c=a.root.position;camera.fov=38;camera.updateProjectionMatrix();camera.position.set(c.x+2.8,c.y+.9,c.z);camera.lookAt(c.x,c.y+.75,c.z);camera.updateMatrixWorld(true);openForest();campusLighting();updateGrowth();treeDetail();draw();return 0})()`)
  await shot(tag+'-'+s,{clip:{x:300,y:80,width:500,height:640}})
 }
},{w:1100,h:800}).then(e=>console.log('errors',e.length,e.slice(0,3))).catch(e=>{console.error(e);process.exit(1)})
