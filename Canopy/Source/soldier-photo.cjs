// Close views of the story guards: node soldier-photo.cjs <html> <tag> [numbers] [views] [role]
const boot=require('./camp-harness.cjs')
const [,,html,tag,list='0,1,2,3,4,5',,role='guard']=process.argv // last: role
boot(html,async({p,q,shot,start})=>{
 await start()
 await q("overlay.visible=false;player.root.visible=false;document.querySelectorAll('#hud,#nav,#toast').forEach(n=>n.hidden=true);0")
 const look=(i,view)=>q(`(()=>{
  for(const a of StoryCast.people.values())a.root.visible=a.shadow.visible=false
  const a=StoryCast.actor('${role}',${i}),o=TrailNavigation.safe(-70,49)
  StoryCast.deploy(a,o,Math.PI-.31);for(let k=0;k<12;k++)StoryCast.idle(a,.02)
  a.root.updateMatrixWorld(true)
  const h=a.head.getWorldPosition(new V()),yaw=a.root.rotation.y
  const V0={face:[.62,.09,.25,.09,30],side:[.62,.06,1.15,.09,30],bust:[1.15,.05,.3,-.08,38],body:[2.9,-.25,.35,-.72,42],back:[2.3,-.1,2.7,-.45,42]}['${view}']
  const [d,y,ang,ty,fov]=V0,dir=new V(-Math.sin(yaw+ang),0,-Math.cos(yaw+ang))
  camera.position.copy(h).addScaledVector(dir,d);camera.position.y+=y
  camera.fov=fov;camera.near=.02;camera.updateProjectionMatrix();camera.lookAt(h.x,h.y+ty,h.z);camera.updateMatrixWorld(true)
  openForest();campusLighting();updatePortraitMaps?.(true)
  for(let k=0;k<2;k++)StoryCast.face(a,.016)
    updateGrowth();treeDetail();draw();const jpg=renderer.domElement.toDataURL('image/jpeg',.93);const {calls,triangles}=renderer.info.render
  return {jpg,h:h.toArray(),head:a.pacific.face.children[0].children.map(c=>c.name+(c.visible?'':'-')),calls,triangles}
 })()`)
 await look(+list.split(',')[0],'face');await p.waitForTimeout(1200)
 for(const i of list.split(',').map(Number))for(const v of (process.argv[5]||'face,side,bust,body').split(',')){
  const r=await look(i,v);const data=r.jpg;delete r.jpg;if(v==='face')console.log(i,r.calls,r.triangles)
  require('fs').writeFileSync(`Checks/${tag}${role==='guard'?'':'-'+role}-${i}-${v}.jpg`,Buffer.from(data.split(',')[1],'base64'))
 }
},{w:1280,h:900}).catch(e=>{console.error(e);process.exit(1)})
