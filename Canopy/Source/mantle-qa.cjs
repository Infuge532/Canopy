// Climbs everything climbable in the arena, from eight sides, with the real
// movement code; then checks what the other player sees. --photos for pictures.
// node build.cjs --out=Checks/Mantle.html --qa && node mantle-qa.cjs
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const photos=process.argv.includes('--photos'),failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
const kit=`window.mq={
 still(x,z,y,face){stepCamera.ready=false;sanitize();traversal=null;collapse=null;place(player,x,z);player.root.position.y=y;Mantle.floor=y>stairY(x,z)+.05?y:null;yaw=face;pitch=0;jump=up=reload=swap=0;meleeFX=null;weapon=2;stance=1;player.vel.set(0,0,0);stride.waiting=0},
 things(){const C=Arena.C,l=[];
  for(const o of compound){const g=stairY(o.x,o.z),h=o.high-g;if(Math.hypot(o.x-C.x,o.z-C.z)<26&&h>.42&&h<2.28&&o.low<g+.5)l.push({o,x:o.x,z:o.z,top:o.high,box:true,w:o.w,d:o.d})}
  for(const o of solids){const g=stairY(o.x,o.z),h=o.top-g;if(Math.hypot(o.x-C.x,o.z-C.z)<26&&h>.42&&h<2.28&&o.r>.2&&trailSupport(o))l.push({o,x:o.x,z:o.z,top:o.top,r:o.r})}
  return l},
 // Where to stand to face each side of it.
 stands(t){const l=[];for(let k=0;k<8;k++){const a=k*TAU/8,f=[-Math.sin(a),-Math.cos(a)];let lo=0,hi=6;const inside=d=>{const x=t.x-f[0]*d,z=t.z-f[1]*d;if(t.r)return d<t.r;const [u,v]=localWall(t.o,x,z);return Math.abs(u)<t.w&&Math.abs(v)<t.d};let d=0;while(inside(d)&&d<6)d+=.02;const gap=d+.3;const x=t.x-f[0]*gap,z=t.z-f[1]*gap,y=stairY(x,z,t.top);if(Arena.bound(x,z)[0]===x&&travelClear(x,y,z,1.6,false))l.push({x,z,y,face:a})}return l}};0`
;(async()=>{
 const {browser,all,errors}=await openArena({file:'Checks/Mantle.html',width:900,height:640})
 try{
  const [h,g]=all;await joinRoom(all);await startMatch(all);await g.q(kit);await h.q("state='play';0")
  const pausing=f=>g.j(`(()=>{const q=window.mq;state='play';const out=(()=>{${f}})();sanitize();return out})()`)
  const n=await pausing('return q.things().length');const all_=[]
  for(let i=0;i<n;i+=12)all_.push(...await pausing(`const all=q.things(),out=[];for(const t of all.slice(${i},${i+12}))for(const s of q.stands(t)){
    q.still(s.x,s.z,s.y,s.face);updatePlayer(1/60)
    const p=player.root.position,h=t.top-p.y;if(h<=bootStep||h>2.3)continue;const v=Mantle.find(),r={h:+h.toFixed(2),box:!!t.box,at:[+t.x.toFixed(1),+t.z.toFixed(1)],id:${i}+all.slice(${i},${i+12}).indexOf(t)};out.push(r);if(!v){r.no=true
     // Why, worked out without asking the climbing code: what stands on, over or behind it?
     const f=[-Math.sin(s.face),-Math.cos(s.face)],d0=.3,tops=[],lids=[];let room=false
     const many=(x,z)=>wallsNear(x,z,.2).filter(w=>{const [u,k]=localWall(w,x,z);return Math.abs(u)<w.w+.2&&Math.abs(k)<w.d+.2})
     for(let k=0;k<4;k++){const x=s.x+f[0]*(d0+.04+k*.08),z=s.z+f[1]*(d0+.04+k*.08);for(const w of many(x,z)){if(w.low<t.top+.1)tops.push(w.high);else lids.push(w.low)}for(const o of solids)if(Math.hypot(o.x-x,o.z-z)<o.r+.2&&o.bottom<t.top+.1)tops.push(o.top)}
     const tall=Math.max(t.top,...tops)-p.y,gap=Math.min(9,...lids)-Math.max(t.top,...tops)
     const onTop=Mantle.stands(t.o)
     for(let e=.3;e<=3&&!room;e+=.15){const x=s.x+f[0]*(d0+e),z=s.z+f[1]*(d0+e),y=stairY(x,z,t.top);if(Arena.bound(x,z)[0]!==x)break;if(travelClear(x,y,z,1.05,false)&&y>p.y-3&&e<(t.r?t.r*2:Math.hypot(t.w,t.d)*2)+1.1)room=true}
     const e=Mantle.edge(p.clone(),f[0],f[1],solids.filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<4))
     r.why=tall>2.3?'too tall':gap<.85?'no headroom':!room&&!onTop?'nowhere to land':'?';r.edge=e?[+e.front.toFixed(2),+(e.top-p.y).toFixed(2),+e.depth.toFixed(2)]:null;r.gap=+gap.toFixed(2);continue}
    Object.assign(r,{move:v.move,onto:v.onto,want:+(v.rise??v.top-p.y).toFixed(2)});if(!tryTravel(v)){r.bad='refused';continue}
    let t2=0,eye=camera.position.y,low=0,hop=0,turn=0,last=camera.position.clone(),roll=0;const y0=p.y
    while(traversal&&t2<3){updatePlayer(1/60);t2+=1/60;low=Math.min(low,camera.position.y-Math.min(eye,v.end.y+1.645*(v.last||1)));hop=Math.max(hop,camera.position.distanceTo(last));last.copy(camera.position);roll=Math.max(roll,Math.abs(camera.rotation.z));if(!Number.isFinite(p.y)){r.bad='NaN';break}}
    r.time=+t2.toFixed(2);r.dip=+low.toFixed(2);r.hop=+hop.toFixed(2);r.roll=+(roll*57.3).toFixed(1)
    r.up=+(jump||0).toFixed(2);const miss=p.distanceTo(v.end);if(miss>.12)r.bad='landed '+miss.toFixed(2)+' m off'
    for(let k=0;k<40;k++)updatePlayer(1/60)
    r.after=+(p.y-v.end.y).toFixed(2);const ground=Math.max(stairY(p.x,p.z,p.y),Mantle.support(p.x,p.z,p.y+.06))
    if(v.onto&&(r.after<-.12||r.after>.41))r.bad=(r.after<0?'sank ':'rose ')+r.after
    if(p.y-ground>.15&&!(jump>0))r.bad='floating '+(p.y-ground).toFixed(2)
    if(!travelClear(p.x,p.y+.25,p.z,.8,false))r.bad='stuck inside something'
   }return out`))
  const did=all_.filter(r=>r.move&&!r.bad),bad=all_.filter(r=>r.bad),things=new Set(all_.map(r=>r.id)),ok=new Set(did.map(r=>r.id)),never=[...things].filter(i=>!ok.has(i)).map(i=>all_.filter(r=>r.id===i)),open=never.filter(l=>l.some(r=>r.why==='?'))
  const by={};for(const r of did){const k=r.move+(r.onto?' up onto':' over');by[k]=(by[k]||0)+1}
  console.log(`     ${n} obstacles, ${things.size} reachable, ${all_.length} tries, ${did.length} climbs`,JSON.stringify(by))
  if(bad.length)console.log('     bad',JSON.stringify(bad.slice(0,12)))
  const whys={};for(const l of never){const k=l.some(r=>r.why==='?')?'?':l[0].why;whys[k]=(whys[k]||0)+1}console.log('     never climbed',never.length,JSON.stringify(whys));for(const l of open.slice(0,16))console.log('       ',JSON.stringify(l.find(r=>r.why==='?')))
  check('nothing sticks, sinks, floats or misses',()=>assert.equal(bad.length,0,bad.length+' of '+all_.length))
  check('everything with room on or behind it can be climbed',()=>assert.ok(open.length<=things.size*.04,open.length+' of '+things.size))
  const times={vault:.4,low:.45,mantle:.65,pull:.9};check('each move takes its set time',()=>did.forEach(r=>{if(times[r.move])assert.ok(Math.abs(r.time-times[r.move])<.035,r.move+' '+r.time)}))
  check('the height picks the move',()=>did.forEach(r=>assert.ok(r.move==='window'||Math.abs(r.want-1.1)<.02||Math.abs(r.want-1.7)<.02||(r.want<=1.1?['vault','low']:r.want<=1.7?['mantle']:['pull']).includes(r.move),JSON.stringify(r))))
  check('the camera never drops more than 6 cm or tilts more than 3 degrees',()=>{const d=Math.min(...did.map(r=>r.dip)),r=Math.max(...did.map(r=>r.roll));console.log('     deepest dip',d,'m, most tilt',r+'°, biggest camera step',Math.max(...did.map(r=>r.hop)),'m a frame');if(d<-.065)console.log('     dips',JSON.stringify(did.filter(r=>r.dip<-.065).slice(0,6)));assert.ok(d>=-.065&&r<=3.05)})
  const pick=async(move,onto)=>did.find(r=>r.move===move&&(onto===undefined||r.onto===onto))
  // Off the side of a crate: a fall, not a snap. Backing out. Steps. Firing late in a vault.
  const solo=await pausing(`const r={};const find=(f)=>{for(const t of q.things())for(const s of q.stands(t)){q.still(s.x,s.z,s.y,s.face);const v=Mantle.find();if(v&&f(v)){return [v,s]}}return null}
   let c=find(v=>v.move==='low'&&v.onto&&v.end.y-v.start.y>.6);if(c){tryTravel(c[0]);while(traversal)updatePlayer(1/60);const p=player.root.position,top=p.y;let worst=0,last=p.y,n=0;keys.add('KeyW');for(let k=0;k<150;k++){updatePlayer(1/60);worst=Math.max(worst,last-p.y);last=p.y;if(jump>0)n++}keys.clear();r.fall=[+(top-p.y).toFixed(2),+worst.toFixed(3),n]}
   c=find(v=>v.move==='mantle'||v.move==='low');if(c){tryTravel(c[0]);for(let k=0;k<8;k++)updatePlayer(1/60);keys.add('KeyS');let n=0;while(traversal&&n++<90)updatePlayer(1/60);keys.clear();r.back=[+player.root.position.distanceTo(c[0].start).toFixed(3),n,jump]}
   c=find(v=>v.move==='vault');if(c){ammo=30;fireWait=0;tryTravel(c[0]);const at=[];inputAction('Mouse0',true);let fired=-1;while(traversal&&fired<0){tick(1/60);if(ammo<30)fired=traversal?.phase??1}inputAction('Mouse0',false);r.fire=fired;while(traversal)tick(1/60)}
   const modes=[];c=find(v=>v.move==='vault'&&v.o===undefined);const run=(mode,t)=>{const [v,s]=t,b=v.heading;q.still(s.x-b.x*.5,s.z-b.z*.5,stairY(s.x-b.x*.5,s.z-b.z*.5),s.face);prefs.autoMantle=mode;keys.add('KeyW');keys.add('ShiftLeft');player.vel.copy(b).multiplyScalar(6);runWeight=1;let hit='';for(let k=0;k<40&&!hit;k++){updatePlayer(1/60);if(traversal)hit=traversal.move||'low rock'}keys.clear();traversal=null;prefs.autoMantle=1;return hit}
   const a=find(v=>v.move==='vault'&&v.top-v.start.y>.8),b=find(v=>v.move==='mantle');r.auto=[0,1,2].map(m=>[a?run(m,a):'-',b?run(m,b):'-']);return r`)
  console.log('     ',JSON.stringify(solo))
  check('walking off the top is a fall, not a snap',()=>{assert.ok(solo.fall[0]>.5);assert.ok(solo.fall[1]<.2&&solo.fall[2]>5)})
  check('pulling back early returns to the start',()=>assert.ok(solo.back[0]<.05&&solo.back[1]<40&&solo.back[2]===0))
  check('the gun fires near the end of a vault, not before',()=>assert.ok(solo.fire>.68&&solo.fire<=1,solo.fire+''))
  check('the setting decides what sprinting climbs',()=>{assert.deepEqual(solo.auto[0],['','']);assert.equal(solo.auto[1][0],'vault');assert.equal(solo.auto[1][1],'');assert.equal(solo.auto[2][1],'mantle')})
  const cost=await pausing("q.still(Arena.spots[0][0],Arena.spots[0][1],stairY(...Arena.spots[0]),0);const t=performance.now();for(let i=0;i<300;i++)travelRoute();return (performance.now()-t)/300");console.log('     looking for an edge costs',cost.toFixed(3),'ms');check('looking for an edge is cheap',()=>assert.ok(cost<.5))
  // The other player's screen.
  const A="Arena.others()[0].avatar"
  await h.q(`window.saw={};(()=>{const f=()=>{const a=${A};if(a&&a.hp>0){const s=window.saw;if(a.remoteVault!=null){a.root.updateMatrixWorld(true);const y=b=>b.getWorldPosition(new V()).y-a.root.position.y;s.n=(s.n||0)+1;s.hand=Math.max(s.hand??-9,y(a.joints[0][2]));s.high=Math.max(s.high??-9,a.root.position.y);if(window.film&&a.remoteVault>window.film){window.film=0;window.filmed=true;const c=a.root.position,q=new V(c.x,c.y+1,c.z).sub(camera.position);yaw=Math.atan2(-q.x,-q.z);pitch=Math.atan2(q.y,Math.hypot(q.x,q.z));updatePlayer(0);overlay.visible=false;$('hud').hidden=true;state='paused';refreshWorld=true}}s.y=a.root.position.y}requestAnimationFrame(f)};f()})();0`)
  for(const [move,onto] of [['vault',false],['low',true],['mantle',undefined],['pull',undefined]]){
   const s=await pick(move,onto);if(!s){console.log('     no '+move+' in the arena');continue}
   const list=await pausing(`const l=[];for(const t of q.things())for(const s of q.stands(t)){q.still(s.x,s.z,s.y,s.face);const v=Mantle.find();if(v&&v.move==='${move}'&&${onto===undefined?'true':'v.onto==='+onto}){for(const k of [1,-1]){const r=[v.heading.z*k,-v.heading.x*k],x=v.start.x+v.heading.x*.5+r[0]*2.3,z=v.start.z+v.heading.z*.5+r[1]*2.3,y=stairY(x,z),e=new V(x,y+1.6,z),c=v.start.clone().addScaledVector(v.heading,.5);c.y+=1.2;const w=c.clone().sub(e),d=w.length();w.normalize();if(travelClear(x,y,z,1.6,false)&&Arena.bound(x,z)[0]===x&&wallRay(e,w,d)>=d-.3)l.push([s.x,s.z,s.y,s.face,x,z,fieldHealth.leafCover(e,c),v.top-v.start.y,v.onto?v.end.y:v.ground])}}}return l.sort((a,b)=>a[6]-b[6])[0]||null`)
   if(!list){console.log('     nowhere to film a '+move);continue}
   const [x,z,y,face,hx,hz,,rise,endY]=list
   for(const at of photos?[.3,.6]:[0]){
    await g.q(`window.mq.still(${x},${z},${y},${face});0`);await h.q(`state='play';$('hud').hidden=false;place(player,${hx},${hz});window.saw={};window.filmed=false;window.film=${at};0`);await h.until(`Math.hypot(${A}.root.position.x-(${x}),${A}.root.position.z-(${z}))<.1&&!${A}.remoteVault`)
    await h.q('window.saw={};0')
    if(photos){await g.q(`window.hold=${at};(()=>{const f=()=>{if(traversal&&traversal.phase>window.hold){state='paused';refreshWorld=true;window.held=true;return}requestAnimationFrame(f)};window.held=false;f()})();0`)}
    await g.q('tryTravel();0')
    if(photos){await h.until('window.filmed',3000);await g.until('window.held',3000);await h.p.waitForTimeout(120);await h.shot('mantle-'+move+'-'+at*10+'-other');await g.shot('mantle-'+move+'-'+at*10+'-own');await g.q("state='play';0");await h.q("state='play';0")}
    await g.until('!traversal&&!jump',4000);await h.p.waitForTimeout(450)
   }
   const saw=await h.j('window.saw'),real=await g.q('player.root.position.y');console.log('     seen:',move,JSON.stringify(saw),'edge',rise.toFixed(2))
   check('the other player sees the '+move,()=>{assert.ok(saw.n>3);if(!photos)assert.ok(Math.abs(saw.y-real)<.06,'ends at the same height '+saw.y+' '+real);if(rise>1.5)assert.ok(saw.hand>1.2)})
  }
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 if(failed.length)process.exit(1);console.log('mantle checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
