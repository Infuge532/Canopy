const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
require('./mission-qa.cjs')(async({q,p,snap,out})=>{
 const map=await q(`(()=>{
  Theatre.hide();lobbyHide();patrols=false;resetRound();state='paused';$('menu').hidden=$('hud').hidden=$('help').hidden=true;overlay.visible=false
  const sample=()=>[compound.length,wallBuckets.size,solids.length,scene.fog.density,...entries.map(e=>stairY(e[1],e[2]))]
  for(let k=0;k<30;k++)openForest();const before=sample();TheatreWorld.enable(true);for(let k=0;k<30;k++)openForest()
  const occupied=sample()
  const points=[[-60,46],[-8,15],[-6,10],[4,11],[-17,13],[-26,10],[-26,-4],[-17,-1.6]];const routes=points.slice(1).map(([x,z],i)=>TrailNavigation.path({x:points[i][0],z:points[i][1]},{x,z}).length)
  const clear=[]
  for(let z=38;z>=-12;z-=.5){
   let s=''
   for(let x=-36;x<=15;x+=.5){
    let y=stairY(x,z)
    let t=y<.02?'~':solids.some(o=>abs(x-o.x)<o.r+.23&&abs(z-o.z)<o.r+.23&&o.top>y+.23&&o.bottom<y+1.58&&hypot(x-o.x,z-o.z)<o.r+.23)?'T':wallsNear(x,z,.25).some(o=>{
      if(y+.33>o.high||y+1.48<o.low)return false
      const [u,v]=localWall(o,x,z)
      return abs(u)<o.w+.25&&abs(v)<o.d+.25
    })?'#':'.'
    s+=t
   }
   clear.push(s)
  }
  let deck=[-10,-9,-8,-7,-6].map(x=>Array.from({length:19},(_,i)=>+stairY(x,18+i).toFixed(2)))
  return {routes,clear,before,occupied,deck,layer:TheatreWorld.root.children.length,markers:TheatreWorld.landmarks}
 })()`)
 fs.writeFileSync(path.join(out,'grid.json'),JSON.stringify(map,null,2))
 for(let [tag,x,z,yaw,pitch] of [['strip',-66,38,3.14159,-.07],['trail',-8,16,0,.01],['prison',-17,2,0,-.07],['west',-26,13,0,-.04],['field',-17,16,0,-.06],['store',15,-1.4,0,-.05]]){
  await q("(()=>{const x="+x+",z="+z+";player.root.position.set(x,stairY(x,z),z);for(let j=0;j<32;j++)openForest();camera.position.copy(player.root.position);camera.position.y+=1.63;camera.rotation.set("+pitch+","+yaw+",0,'YXZ');camera.updateMatrixWorld(true);TheatreWorld.frame(.02);animateWorld(now);openForest();campusLighting();updateGrowth();treeDetail();draw()})()")
  await snap(tag)
 }
 let [again,after]=await q("(()=>{const a=()=>[compound.length,wallBuckets.size,solids.length,scene.fog.density,...entries.map(e=>stairY(e[1],e[2]))];place(player,...startPos());TheatreWorld.enable(false);TheatreWorld.enable(true);for(let i=0;i<32;i++)openForest();let b=a();TheatreWorld.enable(false);for(let i=0;i<32;i++)openForest();return [b,a()]})()")
 assert.deepEqual(again,map.occupied);assert.deepEqual(after,map.before)
 console.log('Region restored',map.layer,again.slice(0,4),after.slice(0,4))
})
