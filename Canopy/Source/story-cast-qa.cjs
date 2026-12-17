const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
require('./mission-qa.cjs')(async({p,q,snap,out})=>{
 await p.click('#chooseJapan')
 await p.click('#missionList button:enabled')
 await p.click('#missionSingle')
 const data=await q(`(()=>{
  const s=Campaign.current
  state='play';s.flightTime=43.9;Campaign.frame(.016);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();draw();state='paused'
  return {cast:Flight.crew.map(a=>[a.pacific?.profile.name,a.pacific?.face.children.length,a.pacific?.face.position.toArray()]),roles:Object.keys(DATA.story.roles),siblings:actors.length}
 })()`)
 console.log(data)
 await snap('brief')
 await q("Campaign.current.flightTime=116.98;state='play';Campaign.frame(.05);showMenu('paused');Briefing.hide();$('hud').hidden=true;overlay.visible=false;player.root.visible=false")
 for(const [tag,role,n] of [['jackson','jackson',0],['pilot','miller',0],['hayes','hayes',0],['escort','prisoner',4],['scout','guard',2],['able','player',0]]){
  let r=await q("(()=>{for(let a of StoryCast.people.values())a.root.visible=a.shadow.visible=false;let a=StoryCast.actor('"+role+"',"+n+");let o=TrailNavigation.safe(-70,49);StoryCast.deploy(a,o,Math.PI-.31);for(let k=0;k<5;k++)StoryCast.idle(a,.02);camera.position.copy(o).add(new V(.19,1.54,1.72));camera.lookAt(o.clone().add(new V(0,1.4,0)));camera.fov=36;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);StoryCast.face(a,.02,true);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();draw();const f=a.pacific.face;return {id:a.pacific.profile.id,profile:CharacterCore.get(a).profile.id,y:f.getWorldPosition(new V()).y-o.y,visible:f.visible,parts:f.children.length}})()")
  data[tag]=r
  await snap(tag)
 }
 fs.writeFileSync(path.join(out,'cast.json'),JSON.stringify(data,null,2));console.log(data.jackson)
 for(const v of Object.values(data))if(v?.id)assert(v.id===v.profile&&v.y>1.2&&v.y<2.07&&v.parts>0&&v.visible,v.id)
})
