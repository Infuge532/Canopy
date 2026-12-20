// Close looks at humans: node humans-agent-qa.cjs <html> <tag> [mode]
const boot=require('./camp-harness.cjs')
const [,,html,tag='h',mode='stand']=process.argv
boot(html,async({p,q,shot,start})=>{
 await start()
 await q("overlay.visible=false;document.querySelectorAll('#hud,#nav,#toast,#crosshair').forEach(n=>n.hidden=true);0")
 const look=async(name,idx,d,ang,dy=0,speed=0,frames=30)=>{
  const r=await q(`(()=>{
   const a=actors[1+${idx}];if(!a)return 'none';if(a.fall&&typeof keepFallen==='function')keepFallen(a);a.hp=100;a.root.visible=a.shadow.visible=true
   for(const b of actors.slice(1))if(b!==a){b.root.visible=b.shadow.visible=false}
   const o={x:${process.env.SX||-8.58},z:${process.env.SZ||8.6}};place(a,o.x,o.z);a.think=99;a.target=null;a.root.rotation.y=0
   player.root.visible=false
   for(let k=0;k<${frames};k++){a.vel.set(0,0,${speed});animateActor(a,1/60,${speed});a.root.rotation.y=0}
   a.root.updateMatrixWorld(true)
   const c=a.root.position.clone(),yaw=${ang}
   camera.fov=40;camera.near=.05;camera.updateProjectionMatrix()
   camera.position.set(c.x+Math.sin(yaw)*${d},c.y+1.1+${dy},c.z+Math.cos(yaw)*${d})
   camera.lookAt(c.x,c.y+0.9+${dy}*.6,c.z);camera.updateMatrixWorld(true)
   openForest();campusLighting();updateGrowth();treeDetail();draw();return 'ok'
  })()`)
  await shot(tag+'-'+name);return r
 }
  const list=JSON.parse(process.env.LIST||'[["f-close",0,1.6,3.14,0.2],["f-front",0,3,3.14],["f-6m",0,6,2.8],["f-12m",0,12,2.8],["f-walk",0,3,2.2,0,1.4,47],["f-run6",0,6,2.2,0,3.6,41],["g-front",1,3,3.0],["h-front",2,3,3.3]]')
 for(const [n,...r] of list)console.log(n,await look(n,...r))
},{w:1280,h:800}).then(e=>console.log('errors',e.length)).catch(e=>{console.error(e);process.exit(1)})
