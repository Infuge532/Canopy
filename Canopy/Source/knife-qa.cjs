// Checks the knife kills in knifeKills.js by stepping the real game loop at 60 fps.
// node build.cjs --out=Checks/Knife.html --qa && node knife-qa.cjs
// Saves contact sheets to Checks/Knife-*.jpg and numbers to Checks/knife.json.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',')
;(async()=>{
const browser=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu']})
const errors=[],out={},failed=[]
const check=fn=>{try{fn()}catch(e){failed.push(String(e.message).slice(0,500))}}
try{
 const p=await browser.newPage({viewport:{width:800,height:450}})
 p.on('pageerror',e=>{if(errors.length<3)console.log(e.stack.slice(0,500));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,300));errors.push(m.text().slice(0,90))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/Knife.html').href+'?classic',{timeout:95000})
 await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})
 const q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 await q("startBasin('classic');patrols=false;requestPlay(true);prefs.immortal=true;prefs.effects=2;setEffectsMode();0")
 await p.waitForFunction(()=>window.inspectWorld("state==='play'&&elapsed>.3"),null,{timeout:30000})
 await q(`window.kq=(()=>{
  state='paused'
  const a=actors[2],o=player.root.position.clone()
  const step=(n=1)=>{for(let i=0;i<n;i++){state='play';now+=1/60;tick(1/60);animateWorld(now);hands(1/60);state='paused'}}
  const show=()=>{state='play';hud();openForest();campusLighting();updateGrowth();treeDetail();draw();state='paused'}
  const stage=(gap,facing,health=100)=>{
   for(const b of actors.slice(1))if(b!==a){b.hp=0;b.fall=null;b.root.visible=b.shadow.visible=false}
   endTakedown();meleeFX=null;resetContacts();fireWait=swap=0;unarmed=false;weapon=1;shoot=false;keys.clear()
   place(player,o.x,o.z);yaw=kq.yaw;pitch=-.12;stance=1
   const f=new V(-sin(yaw),0,-cos(yaw))
   place(a,o.x+f.x*gap,o.z+f.z*gap);a.root.rotation.y=yaw+facing;a.hp=health;a.generation=(a.generation||0)+1;a.cool=99
   a.holdPost=true;a.post=a.root.position.clone();elapsed=max(elapsed,10)
   for(let i=0;i<40;i++){const r=a.root.rotation.y,at=a.root.position.clone();a.think=1;a.target=null;a.roam=9;step();a.root.position.copy(at);a.root.rotation.y=yaw+facing;a.vel.set(0,0,0)}
  }
  const live=f=>{state='play';const r=f();state='paused';return r}
  return {a,o,step,show,stage,yaw:0,hit:()=>live(()=>{shoot=true;attack();shoot=false}),can:()=>live(()=>!!takedownTarget())}
 })();0`)
 // Face the most open direction, so trees do not decide the result.
 out.open=await q(`(()=>{let best=0;for(let i=0;i<24;i++){const t=i*TAU/24,d=new V(-sin(t),0,-cos(t)),e=player.root.position.clone();e.y+=1.2
  const v=min(9,obstacle(e,d,9));if(v>best){best=v;kq.yaw=t}}return best})()`)
 const sheet=async(name,frames,cols,size=480)=>{
  const shots=[];let at=0
  for(const f of frames){await q(`kq.step(${f-at});kq.show()`);at=f;shots.push((await p.screenshot({type:'jpeg',quality:88})).toString('base64'))}
  const s=await browser.newPage({viewport:{width:cols*size,height:Math.ceil(frames.length/cols)*size*.5625}})
  await s.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat('+cols+','+size+'px);font:bold 16px sans-serif">'+shots.map((b,i)=>'<div style="position:relative"><img width='+size+' height='+size*.5625+' src="data:image/jpeg;base64,'+b+'"><b style="position:absolute;left:6px;top:4px;color:#ff0">'+frames[i]+'</b></div>').join(''))
  await s.screenshot({path:'Checks/Knife-'+name+'.jpg',type:'jpeg',quality:88});await s.close()
 }
 for(const kind of ['heart','backhand','overhead','gut']){
  if(only&&!only.includes(kind))continue
  await q(`kq.stage(1.25,PI);knifeBag=['${kind}'];kq.hit();0`)
  const begun=await q('({kind:meleeFX?.kind,third:!!takedown})')
  await q("hideHUD=true;$('hud').hidden=true;0")
  await sheet(kind,[4,9,12,14,16,18,24,36,42,47,52,70],4,640)
  await q('hideHUD=false;0')
  const end=await q('({hp:kq.a.hp,fall:!!kq.a.fall,clear:!meleeFX,spun:knifeSpun,next:knifeBag.length})')
  out[kind]={...begun,...end}
  check(()=>assert.deepEqual([begun.kind,begun.third,end.hp,end.fall,end.clear,end.spun],[kind,false,0,true,true,0],JSON.stringify(out[kind])))
 }
 if(!only||only.includes('throat')){
  await q('kq.stage(1.3,0,140);kq.show();0')
  out.prompt=await q("$('status').textContent")
  await q('kq.hit();0')
  const begun=await q('({kind:meleeFX?.kind,third:!!takedown,overlay:overlay.visible,self:player.root.visible})')
  await sheet('throat',[6,12,20,30,40,54,66,76,80,86,94,104,116,128,140,152,164,180],3,800)
  const end=await q('({hp:kq.a.hp,fall:!!kq.a.fall,clear:!meleeFX&&!takedown,overlay:overlay.visible,self:player.root.visible,stand:knifeStandIn.root.visible,x:camera.position.distanceTo(player.root.position)})')
  out.throat={...begun,...end}
  check(()=>assert(begun.third&&!begun.overlay&&!begun.self&&end.hp===0&&end.fall&&end.clear&&end.overlay&&end.self&&!end.stand&&end.x<1.9,JSON.stringify(out.throat)))
  check(()=>assert(/throat/i.test(out.prompt),'prompt '+out.prompt))
 }
 if(!only||only.includes('rules')){
  // Order: heart first, then every other take once, and never twice in a row.
  out.order=await q(`(()=>{resetKnifeKills();const l=[];for(let i=0;i<60;i++){const f=nextKnifeTake();knifeLanded(f);l.push(f.kind)}return l})()`)
  assert.equal(out.order[0],'heart');assert.equal(new Set(out.order.slice(0,4)).size,4)
  assert(out.order.every((k,i)=>k!==out.order[i-1]),'repeat')
  // A miss keeps its turn. Stealth: calm enemies miss a quiet player behind them only.
  out.rules=await q(`(()=>{
   resetKnifeKills();kq.stage(4,PI);kq.hit();kq.step(60);const kept=knifeBag[0]==='heart'
   const see=(facing,speed)=>{kq.stage(4,facing);kq.a.attending=null;player.vel.set(speed,0,0);craftState.shotAt=-9;const r=unseenBehind(kq.a,player);player.vel.set(0,0,0);return !r}
   const r={kept,quietBehind:see(0,2),runBehind:see(0,5),quietFront:see(PI,2)}
   kq.stage(4,0);kq.a.attending=player;r.alerted=!unseenBehind(kq.a,player)
   kq.stage(1.3,PI);r.front=kq.can();kq.stage(2.6,0);r.far=kq.can()
   kq.stage(1.3,0);kq.a.condition={yielded:true};r.yielded=kq.can();kq.a.condition=null
   // Interruptions hand control back.
   kq.stage(1.3,0);kq.hit();kq.step(40);const mid=!!takedown;resetRound()
   r.reset=mid&&!takedown&&!meleeFX&&overlay.visible&&player.root.visible&&!knifeStandIn.root.visible
   kq.stage(1.3,0);kq.hit();kq.step(30);prefs.immortal=false;player.hp=50;damage(player,40,kq.a,null);r.safe=player.hp===50;prefs.immortal=true
   kq.a.hp=0;kq.step(1);r.lost=!takedown&&overlay.visible
   return r})()`)
  assert.deepEqual(out.rules,{kept:true,quietBehind:false,runBehind:true,quietFront:true,alerted:true,front:false,far:false,yielded:false,reset:true,safe:true,lost:true})
 }
 if(!only||only.includes('live')){
  // Sneak up on a live enemy with real input, then once more at a run.
  // Needs five metres of flat, open ground, away from stairs and campfires.
  out.lane=await q(`(()=>{const base=kq.o.clone()
   for(let ring=0;ring<45;ring++)for(let i=0;i<12;i++){
    const x=base.x+ring*1.5*cos(i*TAU/12),z=base.z+ring*1.5*sin(i*TAU/12),y=stairY(x,z)
    for(let k=0;k<12;k++){const t=k*TAU/12;let ok=y>.05
     for(let d=-.5;ok&&d<5.4;d+=.3){const X=x-sin(t)*d,Z=z-cos(t)*d,Y=stairY(X,Z);ok=abs(Y-y)<.5&&travelClear(X,Y,Z,1.6,false)&&!wallsNear(X,Z,.5).length}
     if(ok){kq.o.set(x,y,z);kq.yaw=t;return [x,z,t].map(n=>+n.toFixed(1))}}}
   return null})()`)
  out.live=await q(`(()=>{const walk=run=>{
    prefs.toggleCrouch=false;resetKnifeKills();kq.stage(4.6,0);const a=kq.a;a.attending=null;a.target=null;a.think=0;a.roam=9;a.alerted=false;craftState.shotAt=-9
    const post=a.root.position.clone();keys.add('KeyW');if(!run)keys.add('ControlLeft')
    let t=0,seen=false,ready=false
    while(t<480&&!ready){a.root.position.copy(post);a.vel.set(0,0,0);if(!a.target)a.root.rotation.y=kq.yaw;kq.step();t++;a.cool=9;seen=seen||a.target===player;ready=kq.can()}
    keys.clear();if(ready){kq.hit();kq.step(190)}
    return {frames:t,seen,ready,hp:a.hp}}
   return {sneak:walk(false),run:walk(true)}})()`)
  check(()=>assert(out.live.sneak.ready&&!out.live.sneak.seen&&out.live.sneak.hp===0&&out.live.run.seen,JSON.stringify(out.live)))
  // A partner's takedown, rebuilt from the sync packet, and the Story Mode body.
  out.partner=await q(`(()=>{
   kq.stage(3,PI/2);const a=kq.a,r=a.root.position.clone(),f=new V(-sin(a.root.rotation.y),0,-cos(a.root.rotation.y)),old=basin
   place(basinPeer,r.x-f.x*.33,r.z-f.z*.33);basinPeer.partner=true;basinPeer.root.rotation.y=a.root.rotation.y
   const poses={}
   basin={duo:true,host:true}
   try{for(let i=0;i<110;i++){animateActor(basinPeer,1/60,0);animateActor(a,1/60,0)
     if(i%5===0)readTakedown(basinPeer,{held:actors.indexOf(a),cut:i/60});partnerTakedown(1/60)
     if(i===76){const h=basinPeer.joints[1][2].getWorldPosition(new V()).distanceTo(basinPeer.kill.memo.neck);poses.hand=h;poses.knife=basinPeer.killKnife.visible}}
    readTakedown(basinPeer,{held:0});partnerTakedown(1/60);poses.cleared=!basinPeer.killKnife.visible
    readTakedown(basinPeer,{held:999,cut:1});readTakedown(basinPeer,{held:2,cut:'x'});poses.rejects=basinPeer.kill===null
   }finally{basin=old;basinPeer.root.visible=basinPeer.shadow.visible=false;basinPeer.hp=0}
   const k=StoryCast.actor('player',0),m={};place(k,r.x-f.x*.33,r.z-f.z*.33);k.root.rotation.y=a.root.rotation.y
   for(let i=0;i<80;i++)takedownFrame(k,a,i/60,1/60,false,m)
   poses.story=k.joints[1][2].getWorldPosition(new V()).distanceTo(m.neck);k.root.visible=k.shadow.visible=k.killKnife.visible=false
   return poses})()`)
  check(()=>assert(out.partner.hand<.4&&out.partner.knife&&out.partner.cleared&&out.partner.rejects&&out.partner.story<.4,JSON.stringify(out.partner)))
 }
 assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);out.passed=true
}catch(e){out.failure=String(e.message).slice(0,900);process.exitCode=1}
finally{await browser.close();out.errors=errors;fs.writeFileSync('Checks/knife.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out))}
})()
