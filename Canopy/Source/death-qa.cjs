// Dying in first person: the beats, the directions, the clocks, and that
// nothing is ever left on the screen. --photos saves each beat.
// node build.cjs --out=Checks/Death.html --qa && node death-qa.cjs
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const photos=process.argv.includes('--photos'),failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
const clean="(()=>{const f=DeathView.faint,p=DeathView.props;return {lid:f.x,blur:f.y,grey:f.z,dmg:+$('dmg').style.opacity||0,black:+$('blackout').style.opacity||0,hand:!!p?.palm.visible||!!p?.arm.visible,gun:p?[...p.guns.values()].some(g=>g.visible):false,roll:Math.abs(camera.rotation.z)<.2,view:DeathView.view===null,down:$('down').hidden,hum:audio?Math.round(muffle.frequency.value):19000}})()"
const spotless=v=>{assert.deepEqual([v.lid,v.blur,v.grey,v.dmg,v.black],[0,0,0,0,0],JSON.stringify(v));assert.ok(!v.hand&&!v.gun&&v.roll&&v.view&&v.down&&v.hum>15000,JSON.stringify(v))}
;(async()=>{
 const {browser,all,errors}=await openArena({file:'Checks/Death.html',width:1000,height:620})
 try{
  const [h,g]=all;await joinRoom(all);await startMatch(all);await h.q('startAudio();0')
  // ---- the eyes
  const eyes=await h.j("(()=>{const out={};for(const n of ['short','long']){const p=DeathView.plans[n],l=[];for(let t=0;t<=p.end+.001;t+=1/120)l.push(+DeathView.lidAt(p,t).toFixed(4));out[n]=l}return out})()")
  for(const [n,blinks] of [['short',1],['long',2]]){
   const l=eyes[n],shut=[];l.forEach((v,i)=>{if(v>.97&&!(l[i-1]>.97))shut.push(i/120)})
   console.log('     '+n+': eyes shut at',shut.map(v=>v.toFixed(2)).join(', '),'s')
   check(n+': '+blinks+' blink'+(blinks>1?'s':'')+', then closed for good',()=>{assert.equal(shut.length,blinks+1);assert.equal(l.at(-1),1);assert.equal(l[0],0);assert.ok(Math.max(...l.slice(1).map((v,i)=>Math.abs(v-l[i])))<.2,'no jumps')})
   check(n+': never more than two blinks in a second',()=>shut.forEach(a=>assert.ok(shut.filter(b=>b>=a&&b<a+1).length<=2)))
  }
  check('the second long blink only opens to 70%',()=>{const after=Math.min(...eyes.long.slice(Math.round(4.3*120),Math.round(4.36*120)));assert.ok(Math.abs(after-.3)<.03,after+'')})
  // ---- the fall, stepped in one go, from four sides
  const falls=await h.j(`(()=>{const out=[];state='play';for(const mode of ['pvp','story'])for(const [name,a] of [['front',PI],['back',0],['left',-PI/2],['right',PI/2]]){
    const s=Arena.spots.map(s=>[s,Math.min(...Array.from({length:8},(_,k)=>{const r=k*TAU/8;return Math.min(wallRay(new V(s[0],stairY(...s)+1.2,s[1]),new V(Math.sin(r),0,Math.cos(r)),2),obstacle(new V(s[0],stairY(...s)+1.2,s[1]),new V(Math.sin(r),0,Math.cos(r)),2))}))]).sort((x,y)=>y[1]-x[1])[0][0]
    collapse=null;place(player,...s);player.hp=100;yaw=.7;pitch=0;weapon=2;updatePlayer(0)
    // Shot from the direction that should push him that way.
    const from=player.root.position.clone().add(new V(-Math.sin(yaw+a),0,-Math.cos(yaw+a)).multiplyScalar(6)),keep=prefs.deathScene,pv=basin.pvp
    if(mode==='story'){basin.pvp=false;basin.duo=false}
    firstPersonFall(player,{root:{position:from}})
    const r={mode,name,way:DeathView.view.way,slump:DeathView.view.slump,end:DeathView.view.p.end,y:[],roll:0,rise:0,low:9,under:0,hand:false},ground=()=>stairY(camera.position.x,camera.position.z,player.root.position.y)
    let last=camera.position.y;for(let t=0;t<r.end+.1;t+=1/60){collapse.time+=1/60;DeathView.step(1/60);const e=camera.position.y-ground();if(t>.2&&t<DeathView.view.p.fall)r.rise=Math.max(r.rise,camera.position.y-last);last=camera.position.y;r.low=Math.min(r.low,e);r.hand||=DeathView.props.palm.visible;if(!Number.isFinite(e))r.bad=true}
    r.last=+(camera.position.y-ground()).toFixed(2);r.roll=+Math.abs(camera.rotation.z*57.3).toFixed(0);r.lid=DeathView.faint.x;r.over=DeathView.over();r.gun=DeathView.props.gun&&+(DeathView.props.gun.g.position.y-stairY(DeathView.props.gun.g.position.x,DeathView.props.gun.g.position.z)).toFixed(2)
    basin.pvp=pv;collapse=null;DeathView.reset();out.push(r)}place(player,...Arena.spots[0]);player.hp=100;player.root.visible=overlay.visible=true;$('down').hidden=true;$('hud').hidden=false;return out})()`)
  for(const f of falls)console.log('     ',JSON.stringify({...f,y:undefined}))
  check('you fall away from the shot',()=>falls.forEach(f=>assert.equal(f.way,f.name)))
  check('the eye ends by the ground, rolled 65 to 75 degrees, never under it',()=>falls.filter(f=>!f.slump).forEach(f=>{assert.ok(f.last>.1&&f.last<.45,f.last+'');assert.ok(f.roll>=64&&f.roll<=75,f.roll+'');assert.ok(f.low>.09&&!f.bad,f.low+'');assert.ok(f.rise<.02,'rises '+f.rise)}))
  check('2.2 s in PvP and 6 s in the story, ending with the eyes shut',()=>falls.forEach(f=>{assert.equal(f.end,f.mode==='pvp'?2.2:6);assert.equal(f.lid,1);assert.ok(f.over)}))
  check('the gun lands on the ground and a hand lies in view',()=>falls.forEach(f=>{assert.ok(Math.abs(f.gun)<.3,f.gun+'');if(!f.slump)assert.ok(f.hand)}))
  const simple=await h.j("(()=>{prefs.deathScene=2;firstPersonFall(player,null);let roll=0,lid=0,blur=0;for(let i=0;i<60;i++){collapse.time+=1/60;DeathView.step(1/60);roll=Math.max(roll,Math.abs(camera.rotation.z));lid=Math.max(lid,DeathView.faint.x);blur=Math.max(blur,DeathView.faint.y)}const b=+$('blackout').style.opacity,over=DeathView.over();collapse=null;DeathView.reset();prefs.deathScene=0;player.root.visible=overlay.visible=true;$('down').hidden=true;$('hud').hidden=false;return [roll,lid,blur,b,over]})()")
  check('the simple fade has no roll, blinking or blur',()=>assert.deepEqual(simple,[0,0,0,1,true]))
  const mate=await h.j("(()=>{const b=basin,keep=[b.pvp,b.duo,basinPeer.hp];b.pvp=false;b.duo=true;basinPeer.hp=100;firstPersonFall(player,null);let shut=0,run=0,worst=0,over=false;for(let i=0;i<60*20;i++){DeathView.step(1/60);if(DeathView.faint.x>.9){run+=1/60;worst=Math.max(worst,run)}else{if(run)shut++;run=0}over||=DeathView.over()}[b.pvp,b.duo,basinPeer.hp]=keep;collapse=null;DeathView.reset();player.root.visible=overlay.visible=true;$('down').hidden=true;$('hud').hidden=false;return [shut,worst,over]})()")
  console.log('     waiting for a team-mate, 20 s: blinks',mate[0],'longest shut',mate[1].toFixed(2)+' s');check('a downed team-mate stays awake, only blinking',()=>assert.ok(mate[0]>=3&&mate[1]<.2&&!mate[2]))
  // ---- for real, in a match
  const rowan="[...Arena.room.players.values()].find(p=>p.name==='Rowan')",alive=()=>h.until("player.hp===100&&!collapse&&elapsed-Arena.born>.2&&state==='play'",9000)
  const die=w=>h.q(`window.diedAt=performance.now();window.back=0;(()=>{const f=()=>{if(player.hp===100&&!collapse){window.back=performance.now()-window.diedAt;return}requestAnimationFrame(f)};requestAnimationFrame(f)})();Arena.die(${rowan},{w:${w}});0`)
  await alive();const times=[]
  for(const skip of [false,true]){await alive();await die(7);if(skip){await h.until('DeathView.t>.5');const early=await h.q("inputAction('Space',true);inputAction('Space',false);DeathView.over()");await h.until('DeathView.t>.85');await h.q("inputAction('Space',true);inputAction('Space',false);0");const late=await h.q('DeathView.over()');check('it can be skipped after 0.8 s, not before',()=>assert.ok(!early&&late))}await h.until('window.back>0',9000);times.push(await h.q('window.back'))}
  console.log('     back in the fight after',times.map(t=>(t/1000).toFixed(2)+' s').join(', skipped '));check('the scene never delays the 3 s respawn',()=>times.forEach(t=>assert.ok(t>2800&&t<3350,t+'')))
  await h.p.waitForTimeout(400);const one=await h.j(clean);check('the view is clean after a respawn',()=>spotless(one))
  // Twenty in a row, shot and stabbed, interrupted at different moments.
  const bad=[]
  for(let i=0;i<20;i++){
   if(i%5===4&&await h.q("Arena.room.phase!=='play'"))break
   await alive();await die(i%3?7:-1);await h.until('DeathView.t>'+(.1+(i*.37)%2).toFixed(2),4000)
   // Not all of them run their course: some are cut off by an early return.
   if(i%4===3){await h.q('Arena.spawn(false);0')}
   if(!await alive()){bad.push(i+' stuck');break}await h.p.waitForTimeout(260)
   try{spotless(await h.j(clean))}catch(e){bad.push(i+': '+e.message.slice(0,150))}
   if(i%6===5)await h.q("Arena.room.score=[0,0];0")
  }
  check('twenty deaths in a row leave nothing behind',()=>assert.deepEqual(bad,[]))
  // Leaving in the middle of one.
  await alive();await die(7);await h.until('DeathView.t>1.3');const mid=await h.j('[DeathView.faint.x,DeathView.faint.y]');await h.q('toBasinMenu();0');await h.p.waitForTimeout(500)
  const left=await h.j(clean);check('leaving in the middle of dying clears it',()=>{assert.ok(mid[1]>.05,'was dying '+mid);assert.ok(left.lid===0&&left.blur===0&&left.grey===0&&left.black===0&&!left.hand&&!left.gun&&left.hum>15000,JSON.stringify(left))})
  // Alone in survival: the long one, then the menu with the eyes open.
  await h.q("startBasin('solo');0");await h.until("state==='play'&&player.hp>0",20000);await h.q("Skydive.reset?.();prefs.immortal=false;0")
  await h.q("player.hp=0;firstPersonFall(player,null);window.t0=performance.now();0")
  if(photos)for(const [n,t] of [['kick',.2],['knees',.8],['ground',1.5],['aware',2.4],['blink',2.67],['open',3.4],['fading',4.8],['closing',5.4]]){await h.until('DeathView.t>='+t,9000);await h.q("state='paused';refreshWorld=true;0");await h.p.waitForTimeout(110);await h.shot('death-long-'+n);await h.q("state='play';0")}
  const over=await h.until("state==='lost'",14000),menu=await h.j("[DeathView.faint.x,DeathView.faint.y,+$('blackout').style.opacity,$('menu').hidden,$('down').hidden,$('title').textContent]");console.log('     after a survival death',JSON.stringify(menu))
  check('a survival run ends on its menu with the eyes open',()=>{assert.ok(over);assert.equal(menu[0],0);assert.ok(menu[2]<.5&&!menu[3]&&menu[4])})
  if(photos){
   await h.q('toBasinMenu();0');await g.q('toBasinMenu();0');await joinRoom(all);await startMatch(all)
   for(const [n,t] of [['hit',.08],['fall',.6],['ground',1.18],['blink',1.33],['open',1.54],['closing',1.88]]){await h.until("player.hp===100&&!collapse",9000);await h.q("{const s=Arena.spots[5];place(player,...s);yaw=Math.atan2(s[0]-Arena.C.x,s[1]-Arena.C.z);pitch=0;updatePlayer(0)};0");await h.q(`window.hold=${t};window.held=false;Arena.die(${rowan},{w:7});(()=>{const f=()=>{if(DeathView.t>=window.hold){state='paused';refreshWorld=true;window.held=true;return}requestAnimationFrame(f)};f()})();0`);await h.until('window.held');await h.p.waitForTimeout(130);await h.shot('death-short-'+n);await h.q("state='play';0")}
  }
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 if(failed.length)process.exit(1);console.log('death checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
