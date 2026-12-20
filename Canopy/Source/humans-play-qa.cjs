// Gameplay view of live patrols: node humans-play-qa.cjs <html> <tag>
const boot=require('./camp-harness.cjs')
const [,,html,tag='hp']=process.argv
boot(html,async({p,q,shot,start})=>{
 await start()
 await q(`(()=>{prefs.immortal=true;const o={x:-8.6,z:14.2};place(player,o.x,o.z);yaw=0;pitch=-.05
  const spots=[[-10.5,7.5],[-7,6],[-8.8,3.5],[-5.5,9.5]]
  actors.slice(1,5).forEach((a,i)=>{if(a.fall&&typeof keepFallen==='function')keepFallen(a);a.hp=100;a.root.visible=a.shadow.visible=true;place(a,...spots[i]);a.target=player;a.think=0})
  return 0})()`)
 for(let i=0;i<4;i++){await q(`kq.step(${i?25:5});kq.show();0`);await shot(tag+'-'+i)}
},{w:1600,h:900}).then(e=>console.log('errors',e.length,e.slice(0,3))).catch(e=>{console.error(e);process.exit(1)})
