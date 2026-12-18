// Contact sheets of every area and scene, for checking by eye.
// node build.cjs --out=Checks/Ridge.html --qa && node ridge-look-qa.cjs [places|scenes|all]
const what=process.argv[2]||'all'
require('./ridge-qa.cjs')(async({q,start,frames,sheet,errors})=>{
 await start();await q("Campaign.skipNow();Campaign.current.flags.camp=true;state='paused';prefs.immortal=true;window.eyeAt=null;0")
 await q(`window.view=(u,z,up,U,Z,Up,fov=70)=>{place(player,230+u,z);for(let i=0;i<14;i++){lastCell='';openForest()}eyeAt=[new V(230+u,ground(230+u,z)+up,z),new V(230+U,ground(230+U,Z)+Up,Z),fov]};
  const base=draw;window.shot=()=>{if(eyeAt){camera.up.set(0,1,0);camera.position.copy(eyeAt[0]);camera.lookAt(eyeAt[1]);camera.fov=eyeAt[2];camera.updateProjectionMatrix();camera.updateMatrixWorld(true);skyGroup.position.copy(camera.position);overlay.visible=false;refreshWorld=true}};0`)
 const at=(n,...v)=>[n,`view(${v.join()});for(let i=0;i<3;i++){Campaign.frame(1/60);TheatreWorld.frame(.02)}shot()`,6]
 const jump=i=>q(`state='play';for(const a of Ridge.foes())a.hp=0;Campaign.enter(${i});state='paused';0`)
 if(what!=='scenes'){
  await q("state='paused';0")
  await sheet('places1',[at('camp',3,96,1.7,1,76,1),at('camp high',13,90,7,0,75,0),at('camp fire',-4,81,1.6,2,75,1),at('trail',-6,56,1.7,-2,44,1.5),at('trail up',4.5,34,1.7,1,22,2),at('bank',1,16,1.7,0,-6,1)])
  await jump(3)
  await sheet('places2',[at('river start',40.5,.5,1.6,26,0,1.3),at('river post',22,1,1.6,10,-1,1.2),at('under bridge',7,0,1.6,-8,-3,4),at('ladder',-5,-1,1.6,-8,-7,6),at('river back',-8,0,2,12,0,2),at('broken bridge',6,-12,2,0,4,-1)])
  await jump(4)
  await sheet('places3',[at('tower',1,-21,1.7,6.2,-14.5,3),at('tower top',6.2,-14.5,5.8,0,-40,1),at('ledge',-1,-12,1.7,-3,-30,1),at('to station',0,-36,1.7,0,-70,2),at('station',3,-64,1.7,0,-84,2),at('station yard',-9,-72,1.8,3,-86,1.4)])
  await jump(8)
  await sheet('places4',[at('west trees',-7,-73,1.7,-30,-66,1.5),at('east trees',8,-76,1.7,30,-70,1.5),at('behind',0,-92,1.7,4,-118,1.5),at('in the ring',-30,-72,1.7,-10,-78,1.5),at('station tower',-11,-61.5,5.3,0,-84,1),at('above',0,-60,16,0,-84,0)])
 }
 if(what!=='places'){
  const scene=async(id,i,times,u,z)=>{
   await q(`if(Campaign.current.cinema)Campaign.skipNow();0`);await jump(i);await q(`place(player,230+${u},${z});Campaign.current.flags.camp=true;for(let i=0;i<14;i++){lastCell='';openForest()}0`);await q(`state='play';Ridge.begin(Campaign.current,'${id}');state='paused';0`)
   await q(`window.seek=t=>{const s=Campaign.current;state='play';while(s.cinema&&s.flightTime<t){now+=1/30;TheatreWorld.frame(1/30);Campaign.frame(1/30);if(Math.random()<.1){lastCell='';openForest()}}state='paused';skyGroup.position.copy(camera.position);overlay.visible=false;refreshWorld=true};0`)
   await sheet(id.slice(6),times.map(t=>[id+' '+t,`seek(${t})`,5]),3,560)
  }
  await scene('ridge-camp',0,[1,3,4.5,7,8.5,11],3,98)
  await scene('ridge-fall',2,[1,2.2,3.4,4.7,5.4,6.5,8,9.5,11,11.9,15,17],0,1)
  await scene('ridge-flares',7,[1,2.6,4.6,6,7.5,9.5,10.8,11.6,12.4,13.2,14,15],-4,-73)
 }
}).then(e=>console.log(e.length?'ERRORS '+[...new Set(e)].join('\n').slice(0,900):'clean')).catch(e=>{console.log('FAILED',e.stack.slice(0,900));process.exitCode=1})
