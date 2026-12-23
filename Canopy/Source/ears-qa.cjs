// 2.29.0 AI hearing (src/ears.js), played with the real keys in the built game.
//  node build.cjs --out=Checks/Ears.html --qa && node ears-qa.cjs [Checks/Ears.html]
const assert=require('node:assert/strict'),{openArena}=require('./arena-harness.cjs'),file=process.argv[2]||'Checks/Ears.html'
let failed=0;const check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed++;console.log('FAIL '+n+'  '+String(e.message).slice(0,300))}}
;(async()=>{const {browser,all,errors}=await openArena({file,names:['Juniper'],width:640,height:400}),c=all[0]
 try{
  await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  // The loop is stopped and stepped by hand, on a flat empty PvP lot.
  await c.q(`Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});state='map';elapsed+=99;DuelMaps.build('yard');window.LOT=DUEL_LOTS.find(l=>l.id==='yard');prefs.difficulty=2;prefs.toggleCrouch=false;
   // Moves the player on the spot for 5 s, a rival d metres off facing away; how many times he hears, and how far off the guess is.
   window.walkBy=(held,d,{low=false,wall=false}={})=>{const a=actors[1],X=LOT.x,Z=LOT.z;clearStride();keys.clear();place(a,X,Z-d);place(player,X,Z);a.hp=100;player.hp=100;a.target=null;stride.low=low;held.forEach(k=>keys.add(k))
    const w={x:X,z:Z-d/2,low:-50,high:90,w:30,d:.2,c:1,s:0,m:'wood'};if(wall)compound.push(w)
    let n=0,far=0,last=a.stepAt,top=0;for(let i=0;i<300;i++){elapsed+=1/60;updatePlayer(1/60);top=max(top,player.vel.length());player.root.position.x=X;player.root.position.z=Z;if(a.stepAt!==last){last=a.stepAt;n++;far=max(far,hypot(a.heardPoint.x-X,a.heardPoint.z-Z))}}
    if(wall)compound.splice(compound.indexOf(w),1);keys.clear();stride.low=false;return {n,far:+far.toFixed(1),top:+top.toFixed(1)}};0`)
  const by=async(k,d,o={})=>c.j(`walkBy(${JSON.stringify(k)},${d},${JSON.stringify(o)})`),W=['KeyW'],S=['KeyW','ShiftLeft'],C=['KeyW','ControlLeft'],A=['KeyW','AltLeft']
  const t={still:await by([],2),crouch:await by(C,2),prone:await by(W,2,{low:true}),proneShift:await by(S,2,{low:true}),walk:await by(A,5),walkFar:await by(A,14),jog:await by(W,9),jogFar:await by(W,20),sprint:await by(S,14),sprintFar:await by(S,26),jogWall:await by(W,9,{wall:true}),jogWallFar:await by(W,13,{wall:true}),jogOpenFar:await by(W,13)}
  console.log(JSON.stringify(t))
  for(const k of ['still','crouch','prone','proneShift'])check(k+' at 2 m is never heard',()=>{assert.equal(t[k].n,0);if(k!=='still')assert.ok(t[k].top>.3)})
  for(const k of ['walk','jog','sprint','jogWall','jogOpenFar'])check(k+' is heard, roughly',()=>assert.ok(t[k].n>0&&t[k].far>.05&&t[k].far<6))
  for(const k of ['walkFar','jogFar','sprintFar','jogWallFar'])check(k+' is out of earshot',()=>assert.equal(t[k].n,0))
  // A guard at his post, back turned: goes to see about steps, leaves a crouched walk alone.
  const turn=async k=>c.j(`(()=>{walkBy([],7);const a=actors[1],p=a.root.position;a.holdPost=true;a.alerted=false;a.post=p.clone();a.root.rotation.y=0;a.wander=-PI/2;a.roam=99;const z0=p.z;${JSON.stringify(k)}.forEach(k=>keys.add(k));let seen=false;for(let i=0;i<120;i++){elapsed+=1/60;updatePlayer(1/60);player.root.position.x=LOT.x;player.root.position.z=LOT.z;thinkAI(a,1/60);seen||=a.target===player}keys.clear();const v={turned:abs(Math.atan2(sin(a.root.rotation.y),cos(a.root.rotation.y))),seen,heard:a.stepAt>0};a.holdPost=false;a.post=null;return v})()`)
  const loud=await turn(A),hush=await turn(C);console.log(JSON.stringify({loud,hush}))
  check('steps behind a guard bring him round',()=>assert.ok(loud.heard&&(loud.turned>1.5||loud.seen)))
  check('a crouched walk behind him does not',()=>assert.ok(!hush.heard&&!hush.seen))
  const posts=await c.j(`[Ridge,Mango].map(M=>{const a=actors[1];place(a,LOT.x,LOT.z);a.hp=100;a.post=a.root.position.clone();a.ridge={kind:'watch',alert:false,yaw:0,look:0,turn:9,low:0,age:0,hp:100,beatAt:0};const calm=M.hold(a,.016,0);a.heardPoint=new V(LOT.x,0,LOT.z+6);a.stepUntil=elapsed+5;const ear=M.hold(a,.016,0);a.ridge=null;a.post=null;return [calm,abs(ear)]})`)
  check('mission guards turn their heads to steps',()=>{for(const [calm,ear] of posts){assert.equal(calm,0);assert.ok(ear>3)}})
  // The PvP bot, same rules.
  const bots=await c.j(`(()=>{const T=Bots._t,M=DuelMaps.get('yard');T.use({area:()=>({x0:LOT.x-20,x1:LOT.x+20,z0:LOT.z-20,z1:LOT.z+20,step:.5,inside:()=>true}),floor:()=>0,bound:(x,z)=>[x,z],power:()=>30,walls:[],solids:[]});
   const go=(speed,low,d,lv)=>{const b=T.make({id:1,name:'b',team:0},lv);T.spawnAt(b,0,0,0,0);let n=0,t0=-1;for(let i=0;i<300;i++){const now=i*16.7;T.perceive(b,{now,agents:[{id:2,team:1,alive:true,x:0,y:0,z:d,vx:speed,vz:0,low,life:1}]},.0167);const m=b.mem.get(2);if(m&&m.t!==t0){t0=m.t;n++}}return n}
   return {crouch:go(2,1,2,3),still:go(0,0,2,3),walk:go(3,0,6,3),jog:go(4.8,0,12,3),sprint:go(6.3,0,18,3),far:go(6.3,0,27,3),recruit:go(6.3,0,18,0)}})()`)
  console.log(JSON.stringify(bots))
  check('PvP bots: crouched and still are silent',()=>assert.ok(!bots.crouch&&!bots.still))
  check('PvP bots: walk, jog and sprint are heard, not from afar, less by a Recruit',()=>assert.ok(bots.walk&&bots.jog&&bots.sprint&&!bots.far&&!bots.recruit))
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }catch(e){failed++;console.log('FAIL',String(e.stack).slice(0,900))}
 finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(failed?1:0)}})()
