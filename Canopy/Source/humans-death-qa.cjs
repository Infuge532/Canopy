// Death / ragdoll frames: node humans-death-qa.cjs <html> <tag> [story role:i]
const boot=require('./camp-harness.cjs')
const [,,html,tag='hd',who='']=process.argv
boot(html,async({p,q,shot,start})=>{
 await start()
 await q("overlay.visible=false;document.querySelectorAll('#hud,#nav,#toast,#crosshair').forEach(n=>n.hidden=true);0")
 const [role,idx]=who.split(':')
 await q(`(()=>{
  for(const b of actors.slice(1))b.root.visible=b.shadow.visible=false
  const o={x:${process.env.SX||-8.58},z:${process.env.SZ||8.6}}
  let a
  if('${role}'){a=StoryCast.actor('${role}',${idx||0});StoryCast.deploy(a,o,Math.PI);if(!actors.includes(a))actors.push(a);a.friend=false}
  else{a=actors[1];if(a.fall&&typeof keepFallen==='function')keepFallen(a);a.hp=100;a.root.visible=a.shadow.visible=true;place(a,o.x,o.z);a.root.rotation.y=Math.PI}
  a.hp=100;a.think=99;a.target=null;window.victim=a
  const pl=player.root.position;place(player,o.x,o.z+6);player.root.visible=false
  for(let k=0;k<20;k++)animateActor(a,1/60,0)
  a.root.updateMatrixWorld(true)
  const c=a.chest.getWorldPosition(new V())
  damage(a,140,player,c,{gun:2,u:null},null,player.root.position.clone())
  return a.hp
 })()`)
 const view=`(()=>{const a=victim,c=a.hips.getWorldPosition(new V());camera.fov=45;camera.updateProjectionMatrix();camera.position.set(c.x+2.6,c.y+1.3,c.z+2.4);camera.lookAt(c.x,c.y-.2,c.z);camera.updateMatrixWorld(true);openForest();campusLighting();updateGrowth();treeDetail();draw();return 0})()`
 for(const [n,f] of [['t0',3],['t1',20],['t2',40],['t3',90]]){
  await q(`kq.step(${f});0`);await q(view);await shot(tag+'-'+n)
 }
},{w:1100,h:800}).then(e=>console.log('errors',e.length,e.slice(0,3))).catch(e=>{console.error(e);process.exit(1)})
