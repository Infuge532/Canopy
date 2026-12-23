// Stills of every PvP map, as the player's camera sees them.
// node maps-look.cjs <build> <map|all> [view,view] ; TAG=before CAM=2 W=1440 H=810 TIME=.75
const {openArena}=require('./arena-harness.cjs'),fs=require('fs')
// [across, height, along, look across, look height, look along], metres from the middle of the map.
const VIEWS={
 ring:{a:[0,1.65,20,0,1.4,0],b:[-14,1.65,6,6,1.4,-4],c:[10,1.65,-12,-6,1.3,4],d:[4,1.65,2,-10,1.6,-6]},
 sluice:{gate:[-3,1.65,18.6,-1,1.2,6],basin:[1.6,.65,9.6,-1,.4,-4],bank:[-9.6,3.85,9.4,-2,.8,-3],culvert:[10,1.65,13,10,1.3,0],wheel:[3.8,.65,3.4,-1.5,1,-1]},
 yard:{gate:[-1.5,1.65,19.5,1,1.5,0],lane:[1,1.65,8.6,-2,1.6,-6],dock:[11,2.85,8.4,9.5,2.1,-8],crane:[-9.8,1.65,10,-3,3,-4],corner:[7.8,1.65,18.4,-6,1.4,6]},
 ruins:{gate:[0,1.65,12.6,0,.6,0],plaza:[-3.2,.85,3.2,3,.6,-4],wall:[-8.4,1.65,10.8,-4,1.2,-2],arch:[4,1.65,7.4,-2,1.4,13.4],flank:[10.8,1.65,-6,-4,1.2,3]},
 meridian:{photo:[.9,2.7,5.6,-.5,2.3,-9],lobby:[0,1.7,-17.5,0,1.6,0],corridor:[-8.8,1.6,16,-8.8,1.3,2],room:[-12,1.6,5,-16.5,1.1,8.6],terrace:[9,1.7,-16,12,1,4],balcony:[5.6,4.9,-9,-2,2.2,3],hall:[-14,1.7,24.6,4,1.6,21]},
 drydock:{quay:[-14,1.7,-19,-6,2,0],hold:[0,1.6,-11,0,1.6,0],under:[-3.8,-1,-13,.5,-1.5,0],deck:[2.9,4.9,-13.6,-1,3.9,4],apron:[-13.5,1.7,25.4,2,1.5,23.4],basin:[7.4,-1,-14,2,0,6]},
 laststop:{platform:[-4.2,1.65,18.6,-7,1.4,0],under:[-9.4,1.65,10.9,-7.4,1.5,0],track:[-.6,.6,12.6,-.6,.4,-10],train:[-15.1,1.6,17,-15.1,1.3,4],hall:[-7,5.45,11.6,-8,4.9,0],booth:[-3.6,5.4,3.6,-9,4.8,-.6],well:[-3.2,5.5,11.2,.6,.2,2],shop:[6.7,5.4,-.4,8.4,4.9,4],escal:[3.2,1.65,19.8,5.2,1.8,12],arrive:[-3.4,1.6,4.6,-1.2,1.3,-12],drinks:[-10.2,1.6,3.2,-9.8,1,7],news:[6.6,5.4,5,8.6,4.7,8.6],back:[11.4,5.45,10.4,15,4.6,3],tunnel:[7.6,1.6,19.4,8.6,1.3,4],pump:[12.2,1.6,6.2,15,1,1.6],switch:[12.2,1.65,7.8,16.6,1.2,12.4],far:[2.2,1.65,19.6,4.6,1.5,8],start:[-3.6,1.65,21.3,-9,1.4,27],stairs:[-11.8,1.65,20,-7,2.4,11]}}
if(require.main===module)(async()=>{const [file,which='all',only]=process.argv.slice(2),tag=process.env.TAG||'look',{browser,all,errors}=await openArena({file,names:['Juniper'],width:+(process.env.W||1440),height:+(process.env.H||810)})
try{const c=all[0];await c.q(`Object.assign(prefs,profiles.ultra);prefs.scale=1440;prefs.cameraStyle=${process.env.CAM||2};prefs.immortal=true;applySettings(false);0`)
 if(process.env.TIME)await c.q(`{const f=setBasinLight;setBasinLight=()=>f(${process.env.TIME})}0`)
 await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 for(const map of which==='all'?Object.keys(VIEWS):which.split(',')){
  const ms=await c.q(`(()=>{const id='${map}',t=performance.now();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=a.shadow.visible=false});let X,Z,fl,light=.2
   if(id==='ring'){X=0;Z=8;fl=(u,w)=>stairY(X+u,Z+w)}else if(id==='sluice'){Sluice.build();X=Sluice.X;Z=Sluice.Z;fl=()=>SLUICE.y;light=Sluice.light}else{DuelMaps.build(id);const m=DuelMaps.get(id);X=m.X;Z=m.Z;fl=()=>m.floorAt(0,m.END);light=DuelMaps.INFO[id].light}
   Radiance.show(id);DuelMaps.show(id);if(typeof MapMood!=='undefined')window.moodReady=MapMood.show(id,true);setBasinLight(${process.env.TIME||'light'});for(const o of gear)o.g.visible=false;for(const k of Crates.all.values())k.g.visible=false;DuelMaps.hideZones()
   window.LM={X,Z,fl};const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}#view{visibility:visible!important}';document.head.append(st);return Math.round(performance.now()-t)})()`)
  await c.q('Promise.resolve(window.moodReady).then(()=>0)')
  if(map==='laststop'){await c.q(`player.root.position.set(LM.X-9,LM.fl(-9,10),LM.Z+10);state='map';camera.position.set(LM.X-9,LM.fl(-9,10)+1.6,LM.Z+10);LastStopTrain.pose(LastStopTrain.at(20000));0`);await c.p.waitForTimeout(200);await c.q(`LastStopTrain.mirror();0`);await c.p.waitForTimeout(2600);await c.q(`for(let i=0;i<4;i++)LastStopTrain.mirror();0`);await c.q(`LastStopTrain.pose(LastStopTrain.at(${+(process.env.PHASE||20)*1000}));0`)}
  let slow=0
  for(const [n,v] of Object.entries(VIEWS[map])){if(only&&!only.split(',').includes(n))continue
   await c.q(`(()=>{const v=${JSON.stringify(v)},m=LM,y=m.fl(v[0],v[2]),y2='${map}'==='ring'?m.fl(v[3],v[5]):y;state='map';player.root.position.set(m.X+v[0],y+v[1]-1.6,m.Z+v[2]);camera.position.set(m.X+v[0],y+v[1],m.Z+v[2]);camera.lookAt(m.X+v[3],y2+v[4],m.Z+v[5]);camera.fov=${process.env.FOV||84};overlay.visible=false;player.root.visible=player.shadow.visible=false;camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;return 0})()`)
   await c.p.waitForTimeout(+(process.env.WAIT||650));await c.shot(tag+'-'+map+'-'+n)}
  console.log(map,'built in',ms,'ms')}
 console.log('errors',errors.slice(0,6))
}catch(e){console.error(String(e.stack||e).slice(0,900));process.exitCode=1}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(process.exitCode||0)}})().catch(e=>{console.error(e);process.exit(1)})
module.exports={VIEWS}
