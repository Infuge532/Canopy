// What a rival's reloads, swaps, sprint, slide, roll and vault look like from
// outside. Saves Checks/mv-*.jpg. Needs a --qa build at Checks/Arena.html.
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,200))}}
const A="Arena.others()[0].avatar"
// Watches every frame, keeps the extremes, and freezes the picture on request.
const watch=`(()=>{window.seen={};const f=()=>{const a=${A};if(a&&a.hp>0&&a.prop){const P=o=>a.root.worldToLocal(o.getWorldPosition(new V()));a.root.updateMatrixWorld(true);const s=window.seen,top=(k,v)=>s[k]=Math.max(s[k]??-1e9,v),l=P(a.joints[0][2]);
 top('reload',a.reloadShown||0);top('away',a.leftAway||0);top('dip',-a.prop.position.y);top('turn',a.prop.rotation.y);top('hips',-P(a.hips).y);top('vault',a.remoteVault??-1);top('roll',a.remoteRoll?.phase??-1);top('speed',a.vel.length());top('foot',-P(a.legs[1].foot).z)
 s.y0=Math.min(s.y0??9,l.y);s.y1=Math.max(s.y1??-9,l.y)
 if(window.film){const c=a.root.position,q=new V(c.x,c.y+.9,c.z).sub(camera.position);yaw=Math.atan2(-q.x,-q.z);pitch=Math.atan2(q.y,Math.hypot(q.x,q.z));overlay.visible=false}
 if(window.freeze&&window.freeze(a)){window.freeze=null;state='paused';refreshWorld=true;window.frozen=true}}requestAnimationFrame(f)};f()})();0`
;(async()=>{
 const {browser,all,errors}=await openArena({width:900,height:640})
 try{
  const [h,g]=all;await joinRoom(all);await startMatch(all);await h.q(watch)
  const spot=await h.j("(()=>{const flat=(x,z,y,m)=>{const b=Arena.bound(x,z);return b[0]===x&&b[1]===z&&Math.abs(stairY(x,z)-y)<m&&travelClear(x,stairY(x,z),z,1.6,false)};let best=null,n=0;for(let i=0;i<9000;i++){const x=-24+(i%97)*.5,z=-16+Math.floor(i/97)*.5,y=stairY(x,z);if(y<.1||camps.some(c=>Math.hypot(c.x-x,c.z-z)<6.5||Math.hypot(c.x-x-2.4,c.z-z)<5.5)||!flat(x,z,y,.15)||!flat(x+2.4,z,y,.6))continue;let k=0;while(k<16&&flat(x,z-k*.5,y,.5))k++;if(wallRay(new V(x+2.4,y+1.4,z),new V(-1,0,0),2.2)<2.1||obstacle(new V(x+2.4,stairY(x+2.4,z)+1.5,z),new V(-1,-.2,0).normalize(),2.2)<2.1)continue;const s=k-3*fieldHealth.leafCover(new V(x+2.4,y+1.5,z),new V(x,y+1,z));if(s>n){n=s;best=[x,z,k*.5]}}return best})()")
  const [x,z,room]=spot;console.log('     track',spot)
  const start=async()=>{await g.q("sanitize();stride.slide=0;0");await g.q(`place(player,${x},${z});yaw=.5;pitch=0;0`);await h.q(`state='play';place(player,${x+2.4},${z-.6});window.film=true;0`);await h.until(`Math.hypot(${A}.root.position.x-(${x}),${A}.root.position.z-(${z}))<.1`)}
  const shoot=async(name,when,act,ms=5000)=>{await h.q(`window.seen={};window.frozen=false;window.freeze=a=>${when};0`);await act();const ok=await h.until('window.frozen===true',ms);if(ok){await h.p.waitForTimeout(90);await h.shot('mv-'+name)}await h.q("window.freeze=null;state='play';0");return ok}
  await start()
  for(const [gun,name,at] of [[0,'rifle',.42],[4,'revolver',.2],[5,'pump',.5],[6,'double',.3],[8,'belt',.4],[3,'sniper',.72]]){
   await g.q(`{Arsenal.give(${gun});const i=loadout.indexOf(${gun});weapon=2;swap=0;reload=0;if(propIndex!==${gun})chooseVariant(${gun})};0`);await g.until(`propIndex===${gun}&&swap<=0`);await h.until(`${A}.shownGun===${gun}&&!(${A}.swapTime>0)`)
   const ok=await shoot('reload-'+name,`a.reloadShown>${at}`,()=>g.q('ammo=1;refill();0'));await g.until('reload<=0',9000);const s=await h.j('window.seen')
   check('the '+name+' reload is seen, left hand at work',()=>{assert.ok(ok);assert.ok(s.away>.8);assert.ok(s.y1-s.y0>.15,(s.y1-s.y0).toFixed(2))})
  }
  let before=await h.j(`-${A}.prop.position.y`),ok=await shoot('swap','a.swapTime>.15&&a.swapTime<.3',()=>g.q('chooseVariant(0);0'));await h.until(`${A}.shownGun===0&&!(${A}.swapTime>0)`);let s=await h.j('window.seen')
  check('a change of gun dips and comes up',()=>assert.ok(ok&&s.dip-before>.15))
  await start();ok=await shoot('sprint','a.sprintPose>.85',()=>g.q("yaw=0;inputAction('ShiftLeft',true);inputAction('KeyW',true);0"));s=await h.j('window.seen');await g.q('sanitize();0')
  check('sprinting carries the gun across the body',()=>assert.ok(ok&&s.turn>.6&&s.speed>5,JSON.stringify(s)))
  await start();ok=await shoot('slide','a.slidePose>.9',async()=>{await g.q("yaw=0;inputAction('ShiftLeft',true);inputAction('KeyW',true);0");await g.until('player.vel.length()>5.2',3000);await g.q("inputAction('ControlLeft',true);0")});s=await h.j('window.seen');await g.q("inputAction('ControlLeft',false);sanitize();0")
  check('a slide is low with a leg out',()=>assert.ok(ok&&-s.hips<.56&&s.foot>.6,JSON.stringify(s)))
  await start();ok=await shoot('roll','a.remoteRoll&&a.remoteRoll.phase>.4',()=>g.q("yaw=0;shoot=false;fireWait=0;startRoll();0"));check('a roll is seen',()=>assert.ok(ok))
  await start();ok=await shoot('prone','a.prone>.95',()=>g.q("stride.low=true;0"));await g.q('stride.low=false;0');check('lying down is seen',()=>assert.ok(ok))
  const v=await g.j("(()=>{for(const c of camps)for(const s of [-1,1])for(const [x,z,nx,nz] of [[c.x+2.27*s,c.z+3,0,1],[c.x+3.806*s,c.z,s,0]])for(const d of [.6,.8,1])for(const o of [1,-1]){const X=x+nx*d*o,Z=z+nz*d*o;if(!Arena.bound(X,Z)||Math.hypot(X-Arena.C.x,Z-Arena.C.z)>25)continue;place(player,X,Z);yaw=Math.atan2(nx*o,nz*o);updatePlayer(0);const r=travelRoute();if(r)return [X,Z,yaw,r.label]}return null})()")
  console.log('     vault',v)
  if(v){const [X,Z,r]=v;await g.q(`swap=0;jump=0;place(player,${X},${Z});yaw=${r};0`);await h.q(`state='play';place(player,${X+Math.sin(r)*1.2+Math.cos(r)*1.9},${Z+Math.cos(r)*1.2-Math.sin(r)*1.9});0`);await h.until(`Math.hypot(${A}.root.position.x-(${X}),${A}.root.position.z-(${Z}))<.15`)
   ok=await shoot('vault','a.remoteVault>.4',()=>g.q('tryTravel();0'));check('a vault is seen',()=>assert.ok(ok))}else check('found a window to vault',()=>assert.ok(false))
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 if(failed.length)process.exit(1);console.log('motion view checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
