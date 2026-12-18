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
 await Promise.race([p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000}),new Promise((_,no)=>p.once('pageerror',e=>no(Error('did not boot: '+e.message))))])
 const q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 await q("startBasin('classic');patrols=false;requestPlay(true);prefs.immortal=true;prefs.effects=2;setEffectsMode();0")
 await p.waitForFunction(()=>window.inspectWorld("state==='play'&&elapsed>.3"),null,{timeout:30000})
 await q(`window.kq=(()=>{
  state='paused'
  const a=actors[2],o=player.root.position.clone()
  const sane=()=>{ // one bad number in a bone or the depth blend makes a body vanish
   if(!Number.isFinite(poseDepth))kq.bad.add('depth')
   for(const b of [a,player,takedown?.k])b?.root.traverse(o=>{if(o.isBone&&![...o.quaternion.toArray(),...o.position.toArray()].every(Number.isFinite))kq.bad.add((meleeFX?.kind||takedown?.kind)+' '+o.name)})
   if((meleeFX||takedown)&&(!a.root.visible||!a.skin.visible))kq.bad.add('hidden')
   const q=a.chest.getWorldPosition(new V()),v=kq.lastChest;kq.lastChest=q
   if(v&&(meleeFX||takedown)){const d=q.distanceTo(v);if(d>kq.jump)kq.jump=d}
   if(meleeFX?.held&&meleeFX.combo){const h=blade.position.clone(),w=kq.lastHand;if(w&&h.distanceTo(w)<.0012)kq.stall=max(kq.stall,++kq.still);else kq.still=0;kq.lastHand=h}
  }
  const step=(n=1)=>{for(let i=0;i<n;i++){state='play';now+=1/60;tick(1/60);if(meleeFX?.stabs)window.kq.stabs=meleeFX.stabs;animateWorld(now);hands(1/60);sane();state='paused'}}
  const show=()=>{state='play';hud();openForest();campusLighting();updateGrowth();treeDetail();draw();state='paused'}
  const stage=(gap,facing,health=100)=>{
   for(const b of actors.slice(1))if(b!==a){b.hp=0;b.fall=null;b.root.visible=b.shadow.visible=false}
   endTakedown();meleeFX=null;kq.lastChest=kq.lastHand=null;kq.jump=kq.still=kq.stall=kq.stabs=0;jump=up=0;knifeWant=0;stride.slide=0;resetContacts();fireWait=swap=0;unarmed=false;weapon=1;shoot=false;keys.clear()
   place(player,o.x,o.z);yaw=kq.yaw;pitch=-.12;stance=1
   const f=new V(-sin(yaw),0,-cos(yaw))
   place(a,o.x+f.x*gap,o.z+f.z*gap);a.root.rotation.y=yaw+facing;a.hp=health;a.generation=(a.generation||0)+1;a.cool=99
   a.holdPost=true;a.post=a.root.position.clone();elapsed=max(elapsed,10)
   for(let i=0;i<40;i++){const r=a.root.rotation.y,at=a.root.position.clone();a.think=1;a.target=null;a.roam=9;step();a.root.position.copy(at);a.root.rotation.y=yaw+facing;a.vel.set(0,0,0)}
  }
  const live=f=>{state='play';const r=f();state='paused';return r}
  return {a,o,bad:new Set,jump:0,still:0,stall:0,lastHand:null,lastChest:null,step,show,stage,yaw:0,hit:()=>live(()=>{shoot=true;attack();shoot=false}),cut:()=>live(()=>{inputAction(bindings.KeyQ,true);inputAction(bindings.KeyQ,false)}),can:()=>live(()=>!!takedownTarget())}
 })();0`)
 // Face the most open direction, so trees do not decide the result.
 out.open=await q(`(()=>{let best=0;for(let i=0;i<24;i++){const t=i*TAU/24,d=new V(-sin(t),0,-cos(t)),e=player.root.position.clone();e.y+=1.2
  const v=min(9,obstacle(e,d,9));if(v>best){best=v;kq.yaw=t}}
  // Level open ground, well away from any campfire, so a thrown body is seen landing.
  const base=kq.o.clone(),fires=[...fieldObjects.values()].filter(o=>o.type==='fire')
  for(let ring=0;ring<45;ring++)for(let i=0;i<12;i++)for(let k=0;k<12;k++){const x=base.x+ring*1.5*cos(i*TAU/12),z=base.z+ring*1.5*sin(i*TAU/12),y=stairY(x,z),t=k*TAU/12
   let ok=y>.05;for(let d=-1;ok&&d<6;d+=.4){const X=x-sin(t)*d,Z=z-cos(t)*d,Y=stairY(X,Z);ok=abs(Y-y)<.3&&travelClear(X,Y,Z,1.6,false)&&travelClear(X+cos(t)*.6,Y,Z-sin(t)*.6,1.6,false)&&!fires.some(f=>hypot(f.position.x-X,f.position.z-Z)<3)}
   if(ok){kq.o.set(x,y,z);kq.yaw=t;return best}}
  return best})()`)
 const sheet=async(name,frames,cols,size=480)=>{
  const shots=[];let at=0
  for(const f of frames){await q(`kq.step(${f-at});kq.show()`);at=f;shots.push((await p.screenshot({type:'jpeg',quality:88})).toString('base64'))}
  const s=await browser.newPage({viewport:{width:cols*size,height:Math.ceil(frames.length/cols)*size*.5625}})
  await s.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat('+cols+','+size+'px);font:bold 16px sans-serif">'+shots.map((b,i)=>'<div style="position:relative"><img width='+size+' height='+size*.5625+' src="data:image/jpeg;base64,'+b+'"><b style="position:absolute;left:6px;top:4px;color:#ff0">'+frames[i]+'</b></div>').join(''))
  await s.screenshot({path:'Checks/Knife-'+name+'.jpg',type:'jpeg',quality:88});await s.close()
 }
 for(const kind of ['flurry','backhand','overhead','gut','switch','counter']){
  if(only&&!only.includes(kind))continue
  await q(`kq.stage(1.25,PI);knifeBag=['${kind}'];kq.hit();0`)
  const plan=await q(`(()=>{const P=flurryPlans['${kind}'];return P&&{n:P.stabs.length,end:Math.round(P.end*60)}})()`)
  const begun=await q('({kind:meleeFX?.kind,third:!!takedown})')
  await q("hideHUD=true;$('hud').hidden=true;0")
  await sheet(kind,plan?[...Array.from({length:23},(_,i)=>Math.round(5+i*(plan.end-6)/22)),plan.end+45]:[5,9,12,15,18,21,25,29,32,40,50,54,58,64,76,100],4,640)
  const run=await q("({stabs:kq.stabs,stall:kq.stall,jump:+kq.jump.toFixed(3),thrown:+kq.a.chest.getWorldPosition(new V()).distanceTo(player.root.position).toFixed(2)})")
  if(plan)check(()=>assert(run.stabs===plan.n&&run.thrown>1.6&&run.stall<4,kind+JSON.stringify(run)))
  check(()=>assert(run.jump<.16,kind+' body jumped '+run.jump))
  await q('hideHUD=false;0')
  const end=await q('({hp:kq.a.hp,fall:!!kq.a.fall,clear:!meleeFX,spun:knifeSpun,next:knifeBag.length})')
  out[kind]={...begun,...end,...run}
  check(()=>assert.deepEqual([begun.kind,begun.third,end.hp,end.fall,end.clear,end.spun],[kind,false,0,true,true,0],JSON.stringify(out[kind])))
 }
 // Q from behind, face to face with the rifle out, and from the side bare-handed.
 for(const [name,facing,setup] of [['throat','0',''],['front','PI','weapon=2;'],['side','PI/2','weapon=0;unarmed=true;']]){
  if(only&&!only.includes(name))continue
  await q(`kq.stage(${name==='front'?1.9:1.3},${facing},140);${setup}dressings=3;kq.step(2);kq.show();0`)
  const before=await q("({prompt:$('status').textContent,aid:dressings,weapon,unarmed})")
  await q('kq.cut();0')
  const begun=await q('({kind:meleeFX?.kind,third:!!takedown,overlay:overlay.visible,self:player.root.visible})')
  await sheet(name,name==='throat'?[6,12,20,30,40,54,66,76,86,100,116,134,150,166,190,214,236,264]:[3,6,9,12,15,18,21,24,30,40,54,70,100,134,166,214,236,264],3,800)
  const end=await q("({hp:kq.a.hp,fall:!!kq.a.fall,clear:!meleeFX&&!takedown,overlay:overlay.visible,self:player.root.visible,stand:knifeStandIn.root.visible,aid:dressings,weapon,unarmed,x:camera.position.distanceTo(player.root.position)})")
  out[name]={before,...begun,...end}
  check(()=>assert(begun.third&&!begun.overlay&&!begun.self&&end.hp===0&&end.fall&&end.clear&&end.overlay&&end.self&&!end.stand&&end.x<1.9,name+JSON.stringify(out[name])))
  check(()=>assert(/^Q.*throat/i.test(before.prompt),'prompt '+before.prompt))
  check(()=>assert.deepEqual([end.aid,end.weapon,end.unarmed],[before.aid,before.weapon,before.unarmed],name+' kept kit'))
 }
 // Third-person scenes, each from its own trigger.
 for(const kind of ['sweep','neckspin','wall','drop','slide']){
  if(only&&!only.includes(kind))continue
  const begun=await q(`(()=>{const home=[kq.o.clone(),kq.yaw]
   if('${kind}'==='wall'){let ok=false
    for(let ring=1;ring<60&&!ok;ring++)for(let i=0;i<16&&!ok;i++){const x=home[0].x+ring*cos(i*TAU/16),z=home[0].z+ring*sin(i*TAU/16),y=stairY(x,z)
     if(y<.05||!travelClear(x,y,z,1.6,false))continue
     for(let k=0;k<16&&!ok;k++){const t=k*TAU/16,d=new V(-sin(t),0,-cos(t)),w=h=>obstacle(new V(x,y+h,z),d,4),lo=w(.7),mid=w(1.2),hi=w(1.5)
      if(mid>1.7&&mid<2.3&&Math.max(lo,mid,hi)-Math.min(lo,mid,hi)<.1&&abs(stairY(x+d.x*1.2,z+d.z*1.2)-y)<.12){kq.o.set(x,y,z);kq.yaw=t;ok=true}}}
   }
   else{let ok=false
    for(let ring=0;ring<40&&!ok;ring++)for(let i=0;i<12&&!ok;i++){const x=home[0].x+ring*cos(i*TAU/12),z=home[0].z+ring*sin(i*TAU/12),y=stairY(x,z)
     for(let k=0;k<12&&!ok;k++){const t=k*TAU/12;let clear=y>.05
      for(let d=-2.6;clear&&d<4;d+=.3){const X=x-sin(t)*d,Z=z-cos(t)*d,Y=stairY(X,Z);clear=abs(Y-y)<.3&&travelClear(X,Y,Z,1.6,false)&&travelClear(X+cos(t)*.7,Y,Z-sin(t)*.7,1.6,false)}
      if(clear){kq.o.set(x,y,z);kq.yaw=t;ok=true}}}
   }
   resetKnifeKills();kq.stage('${kind}'==='slide'?2.5:'${kind}'==='drop'?1.5:1.25,'${kind}'==='neckspin'?PI*.8:PI,140)
   if('${kind}'==='wall')knifeLast='gut'
   else if('${kind}'==='drop'){player.root.position.y+=2.3;jump=2.3;up=0;camera.position.y+=2.3}
   else if('${kind}'==='slide'){stride.slide=.5;stride.drag.set(-sin(yaw),0,-cos(yaw))}
   else knifeBag=['${kind}']
   kq.hit();kq.home=home
   return {kind:takedown?.kind,end:takedown?.time.end,wall:takedown?.wall,h:takedown?.h}})()`)
  if(!begun.kind){out[kind]=begun;failed.push(kind+' did not start');continue}
  const n=Math.ceil(begun.end*60),frames=kind==='sweep'?[8,13,17,20,22,24,26,28,31,34,38,42,46,56,70,82,88,110,122]:Array.from({length:19},(_,i)=>Math.round(3+i*(n-5)/18));frames.push(n+14)
  await sheet(kind,frames,4,640)
  out[kind]={...begun,...await q("({hp:kq.a.hp,fall:!!kq.a.fall,clear:!meleeFX&&!takedown,view:overlay.visible&&player.root.visible&&!knifeStandIn.root.visible,upright:knifeStandIn.root.rotation.x===0,eye:+camera.position.distanceTo(player.root.position).toFixed(2),ground:+(player.root.position.y-stairY(player.root.position.x,player.root.position.z,player.root.position.y)).toFixed(2)})")}
  const e=out[kind]
  check(()=>assert(e.kind===kind&&e.hp===0&&e.fall&&e.clear&&e.view&&e.upright&&e.eye<1.95&&e.ground<.3,kind+JSON.stringify(e)))
  await q("kq.o.copy(kq.home[0]);kq.yaw=kq.home[1];0")
 }
 // Duo: rebuild each scene on the partner from its packet and compare hands.
 if(!only||only.includes('duo')){
  out.duo=await q(`(()=>{const r={},old=basin,hand=b=>b.joints[1][2].getWorldPosition(new V())
   for(const kind of sceneKinds){
    kq.stage(1.4,PI*.9,140);const a=kq.a,p=player.root.position,v=a.root.position
    const s=sceneSetup(kind==='wall'?'slide':kind,a)||sceneSetup('slide',a);s.kind=kind;if(kind==='wall')s.wall=.4;if(kind==='drop')s.h=2
    if(!beginScene(s)){r[kind]='no start';continue}
    const n=Math.round((s.time.contact+.1)*60);kq.step(n)
    const row=sceneRow(),truth=hand(s.k).clone(),chest=a.chest.getWorldPosition(new V()).clone();endTakedown()
    a.root.position.copy(s.O);a.root.rotation.set(0,s.face+PI+s.spin,0);basinPeer.hp=100;basinPeer.partner=true;place(basinPeer,s.O.x,s.O.z);basin={duo:true,host:true}
    try{
     readScene(basinPeer,{held:actors.indexOf(a),act:[row[0],0,...row.slice(2)]})
     for(let i=0;i<n;i++){animateActor(basinPeer,1/60,0);animateActor(a,1/60,0);partnerScene(1/60)}
     const off=hand(basinPeer).distanceTo(truth),body=a.chest.getWorldPosition(new V()).distanceTo(chest)
     readScene(basinPeer,{held:actors.indexOf(a),act:[row[0],'x',...row.slice(2)]})
     r[kind]=[+off.toFixed(2),+body.toFixed(2),basinPeer.scene===null&&a.root.rotation.x===0&&!basinPeer.killKnife.visible]
     for(const bad of [[99,...row.slice(1)],row.slice(1),[...row.slice(0,6),50,...row.slice(7)],[row[0],row[1],row[2]+90,...row.slice(3)]]){readScene(basinPeer,{held:actors.indexOf(a),act:bad});if(basinPeer.scene)r[kind].push('accepted bad')}
    }finally{basin=old;basinPeer.root.visible=basinPeer.shadow.visible=false;basinPeer.hp=0}
   }
   return r})()`)
  for(const [k,v] of Object.entries(out.duo))check(()=>assert(Array.isArray(v)&&v.length===3&&v[0]<.3&&v[1]<.3&&v[2],'duo '+k+' '+JSON.stringify(v)))
  // Interrupted halfway, and nobody to hit.
  out.sceneRules=await q(`(()=>{const r={}
   for(const kind of ['neckspin','slide']){kq.stage(1.3,PI);const s=sceneSetup(kind,kq.a);beginScene(s);kq.step(40);const mid=!!takedown;prefs.immortal=false;player.hp=50;damage(player,40,kq.a,null);const safe=player.hp===50;prefs.immortal=true;kq.a.hp=0;kq.step(2);r[kind]=mid&&safe&&!takedown&&!meleeFX&&overlay.visible&&player.root.visible&&!knifeStandIn.root.visible&&knifeStandIn.root.rotation.x===0}
   kq.stage(6,PI);knifeBag=['sweep'];kq.hit();r.air=!takedown&&!!meleeFX&&knifeBag[0]==='sweep';kq.step(60)
   kq.stage(1.3,PI);knifeBag=['sweep'];kq.hit();const on=!!takedown;kq.step(30);resetRound();kq.step(3);r.reset=on===false||!takedown&&overlay.visible
   kq.stage(1.5,PI);jump=.5;player.root.position.y+=.5;state='play';r.hop=!!dropReady();jump=.1;player.root.position.y-=.4;r.low=!dropReady();state='paused';jump=0
   return r})()`)
  check(()=>assert(Object.values(out.sceneRules).every(v=>v===true),JSON.stringify(out.sceneRules)))
 }
 if(!only||only.includes('rules')){
  // Every kill once before any repeats, and never twice in a row.
  out.order=await q(`(()=>{resetKnifeKills();const l=[];for(let i=0;i<60;i++){const f=nextKnifeTake(()=>true);knifeLanded(f);l.push(f.kind)}return l})()`)
  assert.equal(new Set(out.order.slice(0,8)).size,8)
  assert(out.order.every((k,i)=>k!==out.order[i-1]),'repeat')
  // A miss keeps its turn. Stealth: calm enemies miss a quiet player behind them only.
  out.rules=await q(`(()=>{
   resetKnifeKills();kq.stage(6,PI);kq.hit();const first=knifeBag[0],had0=knifeBag.length;kq.step(60);const kept=knifeBag[0]===first&&knifeBag.length===had0
   const see=(facing,speed)=>{kq.stage(4,facing);kq.a.attending=null;player.vel.set(speed,0,0);craftState.shotAt=-9;const r=unseenBehind(kq.a,player);player.vel.set(0,0,0);return !r}
   const r={kept,quietBehind:see(0,2),runBehind:see(0,5),quietFront:see(PI,2)}
   kq.stage(4,0);kq.a.attending=player;r.alerted=!unseenBehind(kq.a,player)
   kq.stage(1.3,PI);r.front=kq.can();kq.stage(1.3,0);knifeBag=['flurry'];kq.hit();r.clickStabs=!takedown&&!!meleeFX;
   kq.stage(4,PI);dressings=3;const had=player.hp;player.hp=40;kq.cut();r.dressing=!takedown&&(!!useFX||dressings<3);useFX=null;player.hp=had
   kq.stage(2.6,0);r.far=kq.can()
   kq.stage(1.3,0);kq.a.condition={yielded:true};r.yielded=kq.can();kq.a.condition=null
   // Interruptions hand control back.
   kq.stage(1.3,0);kq.cut();kq.step(40);const mid=!!takedown;resetRound()
   r.reset=mid&&!takedown&&!meleeFX&&overlay.visible&&player.root.visible&&!knifeStandIn.root.visible
   kq.stage(1.3,0);kq.cut();kq.step(30);prefs.immortal=false;player.hp=50;damage(player,40,kq.a,null);r.safe=player.hp===50;prefs.immortal=true
   kq.a.hp=0;kq.step(1);r.lost=!takedown&&overlay.visible
   return r})()`)
  assert.deepEqual(out.rules,{kept:true,quietBehind:false,runBehind:true,quietFront:true,alerted:true,front:true,clickStabs:true,dressing:true,far:false,yielded:false,reset:true,safe:true,lost:true})
 }
 if(!only||only.includes('flurry')){
  out.flurryRules=await q(`(()=>{const r={}
   kq.stage(1.3,0);knifeBag=['flurry'];kq.hit();kq.step(40);const to=kq.a.root.position.clone().sub(player.root.position).normalize()
   r.turned=-(to.x*-sin(kq.a.root.rotation.y)+to.z*-cos(kq.a.root.rotation.y))>.98;kq.step(120);r.killed=kq.a.hp===0&&!meleeFX
   kq.stage(4,PI);knifeBag=['flurry'];kq.hit();kq.step(60);r.miss=!meleeFX&&knifeBag[0]==='flurry'&&kq.a.hp>0
   kq.stage(1.3,PI,180);knifeBag=['flurry'];kq.hit();kq.step(160);r.tough=kq.a.hp===0
   kq.stage(1.3,PI);knifeBag=['flurry'];kq.hit();kq.step(50);const mid=!!meleeFX?.held;resetRound();kq.step(5);r.reset=mid&&!meleeFX&&overlay.visible
   return r})()`)
  check(()=>assert.deepEqual(out.flurryRules,{turned:true,killed:true,miss:true,tough:true,reset:true}))
 }
 // The real controls: sprint, crouch to slide and click; sprint, jump and click.
 if(!only||only.includes('keys')){
  out.keys=await q(`(()=>{const r={},base=kq.o.clone(),by=kq.yaw;let ok=false
   for(let ring=0;ring<45&&!ok;ring++)for(let i=0;i<12&&!ok;i++)for(let k=0;k<12&&!ok;k++){const x=base.x+ring*1.5*cos(i*TAU/12),z=base.z+ring*1.5*sin(i*TAU/12),y=stairY(x,z),t=k*TAU/12
    let clear=y>.05;for(let d=-1;clear&&d<14;d+=.4){const X=x-sin(t)*d,Z=z-cos(t)*d,Y=stairY(X,Z);clear=abs(Y-y)<.5&&travelClear(X,Y,Z,1.6,false)}
    if(clear){kq.o.set(x,y,z);kq.yaw=t;ok=true}}
   r.lane=ok
   const run=(name,key,lead,click)=>{
    kq.stage(9,PI,140);const a=kq.a,post=a.root.position.clone();prefs.toggleCrouch=false
    const press=(k,d)=>{state='play';inputAction(k,d);state='paused'}
    press('KeyW',true);press('ShiftLeft',true)
    let t=0,did=0,hit=0,kind=null
    while(t<300&&!kind){
     if(a.hp>0&&!takedown){a.root.position.copy(post);a.vel.set(0,0,0);a.target=null;a.think=1}
     const gap=dist(player,a)
     if(!did&&gap<lead){did=t;press(key,true)}
     if(did&&!hit&&t>=did+click){hit=t;press('Mouse0',true);press('Mouse0',false)}
     kq.step();t++;kind=takedown?.kind||null}
    for(const k of ['KeyW','ShiftLeft',key])press(k,false);keys.clear()
    kq.step(190);r[name]=[kind,a.hp,!takedown&&overlay.visible&&player.root.visible,t-hit]}
   run('slide','ControlLeft',4.2,6);run('slideEarly','ControlLeft',4.6,1);run('slideFar','ControlLeft',5.4,2)
   run('jump','Space',3.6,14);run('jumpEarly','Space',3.8,7)
   kq.o.copy(base);kq.yaw=by;return r})()`)
  for(const [k,want] of [['slide','slide'],['slideEarly','slide'],['slideFar','slide'],['jump','drop'],['jumpEarly','drop']])check(()=>assert(out.keys[k][0]===want&&out.keys[k][1]===0&&out.keys[k][2],k+JSON.stringify(out.keys[k])))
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
    keys.clear();if(ready){kq.cut();kq.step(270)}
    return {frames:t,seen,ready,hp:a.hp}}
   return {sneak:walk(false),run:walk(true)}})()`)
  check(()=>assert(out.live.sneak.ready&&!out.live.sneak.seen&&out.live.sneak.hp===0&&out.live.run.seen,JSON.stringify(out.live)))
  // A partner's takedown, rebuilt from the sync packet, and the Story Mode body.
  out.partner=await q(`(()=>{
   kq.stage(3,PI/2);const a=kq.a,back=a.root.rotation.y,r=a.root.position.clone(),f=new V(-sin(a.root.rotation.y),0,-cos(a.root.rotation.y)),old=basin
   place(basinPeer,r.x-f.x*.33,r.z-f.z*.33);basinPeer.partner=true;basinPeer.root.rotation.y=a.root.rotation.y
   const poses={}
   a.root.rotation.y+=PI // the host still has him facing the killer
   basin={duo:true,host:true}
   try{for(let i=0;i<110;i++){animateActor(basinPeer,1/60,0);animateActor(a,1/60,0)
     if(i%5===0)readTakedown(basinPeer,{held:actors.indexOf(a),cut:i/60});partnerTakedown(1/60)
     if(i===76){const h=basinPeer.joints[1][2].getWorldPosition(new V()).distanceTo(basinPeer.kill.memo.neck);poses.hand=h;poses.knife=basinPeer.killKnife.visible;poses.turned=cos(a.root.rotation.y-back)>.99}}
    readTakedown(basinPeer,{held:0});partnerTakedown(1/60);poses.cleared=!basinPeer.killKnife.visible
    readTakedown(basinPeer,{held:999,cut:1});readTakedown(basinPeer,{held:2,cut:'x'});poses.rejects=basinPeer.kill===null
   }finally{basin=old;basinPeer.root.visible=basinPeer.shadow.visible=false;basinPeer.hp=0}
   const k=StoryCast.actor('player',0),m={};place(k,r.x-f.x*.33,r.z-f.z*.33);k.root.rotation.y=a.root.rotation.y
   for(let i=0;i<80;i++)takedownFrame(k,a,i/60,1/60,false,m)
   poses.story=k.joints[1][2].getWorldPosition(new V()).distanceTo(m.neck);k.root.visible=k.shadow.visible=k.killKnife.visible=false
   return poses})()`)
  check(()=>assert(out.partner.hand<.4&&out.partner.knife&&out.partner.turned&&out.partner.cleared&&out.partner.rejects&&out.partner.story<.4,JSON.stringify(out.partner)))
 }
 out.bad=await q('[...kq.bad]');check(()=>assert.deepEqual(out.bad,[],'broken pose '+out.bad.slice(0,6)))
 assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);out.passed=true
}catch(e){out.failure=String(e.message).slice(0,900);process.exitCode=1}
finally{await browser.close();out.errors=errors;fs.writeFileSync('Checks/knife'+(only?'-'+only[0]:'')+'.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out))}
})()
