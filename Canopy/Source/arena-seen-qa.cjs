// What one arena player sees of the other, and of the guns lying about.
// node build.cjs --out=Checks/Arena.html --qa && node arena-seen-qa.cjs [file]
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
const lane="(()=>{for(let x=-24;x<=24;x++)for(let z=-10;z<=32;z++){const d=3;if(bank(x,z)<.9||reserved(x,z,1)||!solids.every(o=>o.top<=0||Math.hypot(o.x-x,o.z-z)>o.r+.6))continue;const y=stairY(x,z)+1.6;if(Arena.bound(x,z-d)[1]===z-d&&Math.abs(stairY(x,z-d)-stairY(x,z))<.2&&obstacle(new V(x,y,z),new V(0,0,-1),d)>=d-.1&&!solids.some(o=>o.top>0&&Math.hypot(o.x-x,o.z-z+d)<o.r+.6))return [x,z]}return null})()"
;(async()=>{
 const {browser,all,errors}=await openArena({file:process.argv[2]||'Checks/Arena.html'})
 try{
  const [h,g]=all;await joinRoom(all);await startMatch(all)
  // Every gun lies on its own glow.
  const guns=await h.j("(()=>{scene.updateMatrixWorld(true);return Arena.items.filter(i=>i.kind!=='aid').map(i=>{const box=new T.Box3().setFromObject(i.g.children[0]),c=box.getCenter(new V());let seen=true;for(let o=i.g.children[0];o;o=o.parent)if(!o.visible)seen=false;return {kind:i.kind,off:+c.distanceTo(i.p).toFixed(2),seen,tall:+(box.max.y-box.min.y).toFixed(2)}})})()")
  console.log('     guns',JSON.stringify(guns))
  check('guns on tables lie on their glow',()=>assert.ok(guns.every(v=>v.seen&&v.off<.2&&v.tall<.3)))
  const item=await h.j("(()=>{const i=Arena.items.find(i=>i.kind!=='aid'&&i.kind!==10);for(let k=0;k<30;k++){const a=k*TAU/30,x=i.p.x+1.3*cos(a),z=i.p.z+1.3*sin(a);place(player,x,z);updatePlayer(0);const v=i.p.clone().sub(camera.position),d=v.length();if(wallRay(camera.position,v.clone().normalize(),d)>d-.15){yaw=Math.atan2(-v.x,-v.z);pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));return i.kind}}return null})()")
  await h.p.waitForTimeout(250);await h.shot('seen-gun')
  // Stand them three metres apart, the host watching the guest from the side.
  const [x,z]=await h.j(lane)
  await g.q(`place(player,${x},${z-3});yaw=1.2;pitch=0;0`)
  await h.q(`place(player,${x},${z});yaw=0;pitch=-.12;0`)
  const foe="Arena.others()[0].avatar",head=`(()=>{const a=${foe};a.root.updateMatrixWorld(true);return a.head.getWorldPosition(new V()).y-a.root.position.y})()`
  await h.until(`Math.hypot(${foe}.root.position.x-(${x}),${foe}.root.position.z-(${z-3}))<.4`);await h.p.waitForTimeout(400)
  const pose=`(()=>{const a=${foe};a.root.updateMatrixWorld(true);const P=o=>a.root.worldToLocal(o.getWorldPosition(new V())).toArray().map(n=>+n.toFixed(3));return {head:P(a.head),left:P(a.joints[0][2]),right:P(a.joints[1][2]),prop:P(a.prop),gun:a.prop.visible,knife:!!a.killKnife?.visible}})()`
  const stand=await h.j(pose);await h.shot('seen-stand')
  await g.q("inputAction('ControlLeft',true);0");await g.until('stance<.75||prefs.toggleCrouch');await h.p.waitForTimeout(500)
  const low=await h.j(pose),st=await g.q('stance');await h.shot('seen-crouch');await g.q("inputAction('ControlLeft',false);crouchLatch=false;0");await g.until('stance>.97')
  console.log('     stand',JSON.stringify(stand),'crouch',st,JSON.stringify(low))
  check('a crouching rival is seen crouching',()=>assert.ok(stand.head[1]-low.head[1]>.3))
  await g.q("inputAction('Mouse2',true);0");await g.until('zoom>.8');await h.p.waitForTimeout(400)
  const aim=await h.j(pose);await h.shot('seen-aim');await g.q("inputAction('Mouse2',false);0")
  console.log('     aim',JSON.stringify(aim))
  check('an aiming rival is seen raising the gun',()=>assert.ok(aim.prop[1]-stand.prop[1]>.04||Math.abs(aim.prop[0]-stand.prop[0])>.04))
  // The knife out, then a stab at the air.
  await h.p.waitForTimeout(300)
  await g.q("weapon=1;swap=0;yaw=2.3;0");await h.until(`${foe}.killKnife?.visible&&!${foe}.prop.visible&&Math.abs(Math.sin(${foe}.root.rotation.y-2.3))<.05`,6000);await h.p.waitForTimeout(250);const drawn=await h.j(pose);await h.shot('seen-knife')
  check('a drawn knife is seen in the hand',()=>assert.ok(drawn.knife&&!drawn.gun))
  let far=0;await g.q("inputAction('Mouse0',true);0")
  for(let i=0;i<24;i++){const v=await h.j(pose);far=Math.max(far,Math.hypot(...v.right.map((n,k)=>n-drawn.right[k])));if(i===5)await h.shot('seen-stab');await h.p.waitForTimeout(25)}
  await g.q("inputAction('Mouse0',false);0");console.log('     stab reach',far.toFixed(2))
  check('a knife swing is seen by the other player',()=>assert.ok(far>.15))
  // A real knife kill, seen by the player who dies.
  await h.until('!meleeFX&&Arena.room.phase==="play"');await g.until('!meleeFX&&fireWait<=0')
  await h.q(`place(player,${x},${z});yaw=PI;player.hp=40;0`);await g.q(`place(player,${x},${z-1});yaw=PI;pitch=0;0`)
  const mate="Arena.others()[0].avatar"
  await g.until(`Math.hypot(${mate}.root.position.x-(${x}),${mate}.root.position.z-(${z}))<.3`);await h.until(`Math.hypot(${mate}.root.position.z-(${z-1}))<1||true`);await h.p.waitForTimeout(250)
  await g.q("inputAction('Mouse0',true);0")
  const killed=await h.until('player.hp<=0&&!!collapse',5000)
  check('a stab in the back kills',()=>assert.ok(killed))
  if(killed){
   await h.until('collapse?.time>.55',5000);const view=await h.j(`(()=>{const a=collapse?.killer;if(!a)return null;const p=a.chest.getWorldPosition(new V()).project(camera);return [p.x,p.y,p.z,a.root.visible,!!a.killKnife?.visible].map(n=>typeof n==='number'?+n.toFixed(2):n)})()`)
   await h.shot('seen-death');console.log('     killer on the victim\'s screen',JSON.stringify(view))
   check('the victim goes down facing the killer, knife in hand',()=>assert.ok(view&&Math.abs(view[0])<.8&&Math.abs(view[1])<.9&&view[2]<1&&view[3]&&view[4]))
   await g.q("inputAction('Mouse0',false);0")
   const back=await h.until("player.hp===100&&!collapse&&state==='play'",9000);check('the victim comes back with a clean view',()=>assert.ok(back))
  }
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 if(failed.length)process.exit(1);console.log('arena view checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
