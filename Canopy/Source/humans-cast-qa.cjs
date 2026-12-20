// Story cast close looks: node humans-cast-qa.cjs <html> <tag> role:i,... views [hide]
const boot=require('./camp-harness.cjs')
const [,,html,tag='hc',who='jackson:0',views='front,side,back,q',hide='']=process.argv
boot(html,async({p,q,shot,start})=>{
 await start()
 await q("overlay.visible=false;document.querySelectorAll('#hud,#nav,#toast,#crosshair').forEach(n=>n.hidden=true);0")
 await q(`window.hq=(role,i,view,speed)=>{const process_bind=${!!process.env.BIND};
   for(const b of actors.slice(1))b.root.visible=b.shadow.visible=false
   for(const a of StoryCast.people.values())a.root.visible=a.shadow.visible=false
   const a=StoryCast.actor(role,i),o={x:${process.env.SX||-8.58},z:${process.env.SZ||8.6}}
   StoryCast.deploy(a,o,Math.PI);player.root.visible=false
   const hide='${hide}'.split(',').filter(Boolean)
   window.hiddenMat??=new T.MeshBasicMaterial({visible:false});const w=a.webbing,sl=w.userData.slots;window.keepMats??=new Map();if(!keepMats.has(w))keepMats.set(w,w.material.slice());w.material=keepMats.get(w).slice();for(const h of hide)if(h.startsWith('slot'))w.material[sl.indexOf(h.slice(4))]=hiddenMat
   a.root.traverse(n=>{if(n.isMesh&&hide.some(h=>n.name.includes(h)||n.parent?.name?.includes(h)))n.visible=false})
   for(let k=0;k<(speed?47:30);k++){a.vel.set(0,0,speed);animateActor(a,1/60,speed);StoryCast.face(a,1/60);a.root.rotation.y=Math.PI}
   if(process_bind)a.webbing.skeleton.pose()
   a.root.updateMatrixWorld(true)
   const c=a.root.position.clone()
   const V0={front:[3,Math.PI,0],side:[3,Math.PI/2,0],back:[3,0,0],q:[2,2.5,.25],face:[.8,Math.PI,.55],chest:[1.1,Math.PI,.2],backc:[1.1,0,.2],low:[2.4,2.2,-.5]}[view]
   let [d,yaw,dy]=V0;yaw+=Math.PI
   camera.fov=40;camera.near=.03;camera.updateProjectionMatrix()
   camera.position.set(c.x+Math.sin(yaw)*d,c.y+1.1+dy,c.z+Math.cos(yaw)*d)
   camera.lookAt(c.x,c.y+0.92+dy*1.0,c.z);camera.updateMatrixWorld(true)
   StoryCast.face(a,.016)
   openForest();campusLighting();updateGrowth();treeDetail();draw();return 'ok'
 };0`)
 for(const w of who.split(',')){const [role,i,speed=0]=w.split(':');for(const v of views.split(',')){
  const r=await q(`hq('${role}',${i},'${v}',${speed})`);await shot(`${tag}-${role}${i}${speed?'-v'+speed:''}-${v}`)}}
},{w:1100,h:800}).then(e=>console.log('errors',e.length,e.slice(0,3))).catch(e=>{console.error(e);process.exit(1)})
