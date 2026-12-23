// The two big maps by their own rules: every floor joins up and can be walked,
// nobody sees into the other spawn, and bots play a real match on all floors.
// node grand-qa.cjs <qa build> <meridian|drydock> <land|match>
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const [,,file,map,part='land']=process.argv,failed=[]
const check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed.push(n);console.log('FAIL '+n+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
// Ways through, as (across, height, along) from one spawn to the other.
const WAYS={
 meridian:{lobby:[[0,0,14],[3.5,0,0],[0,0,-14]],balcony:[[0,3.2,13],[6,3.2,6],[-6,3.2,-6],[0,3.2,-13]],rooms:[[-8.8,0,14],[-15,0,6],[-15,0,-6],[-8.8,0,-14]],terrace:[[13,0,17],[9,0,3],[13,0,-17]],pool:[[13,0,10],[13,-1.4,0],[13,0,-10]],upstairs:[[-14.5,3.2,15],[-9,3.2,0],[-14.5,3.2,-15]]},
 drydock:{hold:[[-7,0,9],[2,0,0],[-7,0,-9]],under:[[7.3,-2.6,13.5],[1.3,-2.6,0],[7.3,-2.6,-13.5]],deck:[[13,0,0],[4,3.2,8],[0,3.2,0],[-4,3.2,-8],[-13,0,0]],stairs:[[0,0,4],[-1.7,3.2,12],[0,3.2,0],[-1.7,3.2,-12],[0,0,-4]],west:[[-12,0,12],[-10,0,-1.8],[-12,0,-12]],east:[[11,0,12],[10,0,1.8],[11,0,-12]]},
 laststop:{platform:[[-10.4,0,17],[-7,0,2],[-10.4,0,-17]],train:[[-15.1,0,14],[-15.1,0,0],[-15.1,0,-14]],hall:[[-7,3.8,11],[-4.6,3.8,2.4],[-7,3.8,-11]],crossing:[[-3,-.6,14.9],[2.6,0,17],[2.6,0,2],[2.6,0,-17],[-3,-.6,-14.9]],escalator:[[2.6,0,17],[5.1,3.8,11],[2.6,3.8,0],[5.1,3.8,-11],[2.6,0,-17]],tunnel:[[2.6,0,17],[7.8,0,17.4],[7.8,0,0],[7.8,0,-17.4],[2.6,0,-17]],shops:[[-7,3.8,11],[7,3.8,6.6],[13,3.8,1],[10,0,-1.4],[7.8,0,-12],[2.6,0,-17]]}}
const HIGH=map==='laststop'?3.8:3.2,LOW={meridian:-1.4,drydock:-2.6,laststop:-1.1}[map]
;(async()=>{const {browser,all,errors}=await openArena({file,names:['Juniper'],width:960,height:600}),c=all[0]
try{
 if(part==='land'){
  await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
  await c.q(`Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});prefs.immortal=true;DuelMaps.build('${map}');Radiance.show('${map}');window.GM=DuelMaps.get('${map}');place(player,GM.X,GM.Z+GM.END);state='map';0`)
  await c.q(`(()=>{const M=GM,area={x0:M.X-M.EDGE[0],x1:M.X+M.EDGE[0],z0:M.Z-M.EDGE[1],z1:M.Z+M.EDGE[1],step:.5,inside:(x,z,p=0)=>abs(x-M.X)<=M.EDGE[0]+p&&abs(z-M.Z)<=M.EDGE[1]+p}
   const near=(x,z,r)=>x+r>area.x0-1&&x-r<area.x1+1&&z+r>area.z0-1&&z-r<area.z1+1
   Bots._t.use({area:()=>area,floor:(x,z,f)=>stairY(x,z,f),bound:(x,z)=>[x,z],power:()=>1,walls:compound.filter(o=>near(o.x,o.z,o.w+o.d)),solids:solids.filter(o=>near(o.x,o.z,o.r)&&o.top-o.bottom>.3),wet:null,levels:(x,z)=>M.levelsAt(x-M.X,z-M.Z),bullet:()=>99});Bots._t.build()
   window.GY=DUEL_LOTS.find(l=>l.id==='${map}').y
   window.gSee=(a,b)=>{const d=b.clone().sub(a),n=d.length();d.normalize();return wallRay(a,d,n)>=n-.05&&surfaceShot(a,d,n).distance>=n-.12}
   window.pt=k=>{const p=Bots._t.at(k);return [+(p.x-M.X).toFixed(1),+(p.y-GY).toFixed(2),+(p.z-M.Z).toFixed(1)]}
   window.gEye=(p,h)=>new V(M.X+p[0],GY+p[1]+h,M.Z+p[2]);return 0})()`)
  const flood=await c.j(`(()=>{const g=Bots._t.grid,s=Bots._t.standAt(GM.X+${0},GM.Z+GM.END,GY),seen=new Set([s]),q=[s];while(q.length){const k=q.pop();for(let d=0;d<8;d++)if(g.link[k]>>d&1){const m=g.to[k*8+d];if(!seen.has(m)){seen.add(m);q.push(m)}}}
   window.reached=seen;const off=[];let ok=0;for(let k=0;k<g.n;k++)if(g.ok[k]){ok++;if(!seen.has(k))off.push(pt(k))}
   const by={};for(const k of seen){const h=pt(k)[1].toFixed(0);by[h]=(by[h]||0)+1}
   const ends=GM.spawns(1).concat(GM.spawns(-1)).map(p=>seen.has(Bots._t.cell(p.x,p.z,GY)));return {ok,reach:seen.size,by,ends,off:off.length,where:off.filter((_,i)=>i%Math.ceil(off.length/14)===0)}})()`)
  console.log('     floor',JSON.stringify(flood))
  check('all spawns stand free and join up',()=>assert.ok(flood.ends.every(Boolean)))
  check('there is ground to walk on three heights',()=>{assert.ok(flood.by[HIGH.toFixed(0)]>150,'high '+flood.by[HIGH.toFixed(0)]);assert.ok(flood.by[String(Math.round(LOW))]>60||flood.by[LOW.toFixed(0)]>60,'low')})
  const fair=await c.j(`(()=>{let n=0,bad=0;const T=Bots._t,at=[];for(const k of reached){const p=T.at(k),m=T.cell(p.x,2*GM.Z-p.z,p.y);n++;if(!reached.has(m)||abs(T.at(m).y-p.y)>.3){bad++;if(at.length<200)at.push(pt(k))}}return [n,bad,at.filter((_,i)=>i%17===0)]})()`)
  console.log('     same at both ends: '+(fair[0]-fair[1])+' of '+fair[0]+' standing places',JSON.stringify(fair[2]));check('both ends are the same ground, but for the odd half-metre',()=>assert.ok(fair[1]<fair[0]*.05))
  const ways=await c.j(`(()=>{const out={},T=Bots._t;for(const [name,pts] of Object.entries(${JSON.stringify(WAYS[map])})){const S=GM.spawns(1)[0],E=GM.spawns(-1)[0],l=[[S.x-GM.X,0,S.z-GM.Z],...pts,[E.x-GM.X,0,E.z-GM.Z]].map(p=>T.standAt(GM.X+p[0],GM.Z+p[2],GY+p[1]));let miss=null;const path=[];for(let i=0;i<l.length-1;i++){const r=T.route(l[i],l[i+1],null,60000);if(!r){miss=[i,pt(l[i]),pt(l[i+1])];break}path.push(...T.corners(r))}
    const run=[];if(!miss)for(const fps of [30,120]){sanitize();traversal=null;state='play';place(player,path[0].x,path[0].z);let t=0,i=1,drop=0,last=player.root.position.y,stuck=0,best=1e9;while(i<path.length&&t<60&&stuck<2.5){const p=player.root.position,dx=path[i].x-p.x,dz=path[i].z-p.z,d=hypot(dx,dz);if(d<.3){i++;best=1e9;continue}if(d<best-.02){best=d;stuck=0}else stuck+=1/fps;yaw=Math.atan2(-dx,-dz);keys.add('KeyW');updatePlayer(1/fps);t+=1/fps;drop=max(drop,last-p.y);last=p.y}sanitize();run.push([i===path.length,+t.toFixed(1),+drop.toFixed(2),...(i<path.length?[pt(T.standAt(path[i].x,path[i].z,path[i].y)),[+(player.root.position.x-GM.X).toFixed(1),+(player.root.position.y-GY).toFixed(2),+(player.root.position.z-GM.Z).toFixed(1)]]:[])])}
    out[name]={miss,run}}state='map';return out})()`)
  for(const [n,v] of Object.entries(ways)){console.log('     '+n,JSON.stringify(v));check('the '+n+' way can be walked end to end at 30 and 120 fps',()=>{assert.equal(v.miss,null);v.run.forEach(r=>assert.ok(r[0]&&r[2]<.6,JSON.stringify(r)))})}
  const lanes=await c.j(`(()=>{const h=s=>({x:GM.X,y:GY,z:GM.Z+GM.END*s});return Bots._t.lanesFor({home:[h(-1),h(1)]},0).map(l=>[+(l.sig[1]).toFixed(1),+(l.high-GY).toFixed(1),+l.len.toFixed(0)])})()`)
  console.log('     bot lanes [across, height, metres]',JSON.stringify(lanes));check('the bots know at least three ways, one of them upstairs',()=>assert.ok(lanes.length>2&&lanes.some(l=>l[1]>2.5)))
  const spawn=await c.j(`(()=>{const A=[],B=[],bad=[];for(const k of reached){const p=pt(k);if(abs(Math.round(p[0]*2))%3||abs(p[1])>.3)continue;if(p[2]>GM.END-1.6)A.push(p);if(p[2]<-GM.END+1.6)B.push(p)}let n=0;for(const h of [1.6,2.5])for(const a of A)for(const b of B){n++;if(gSee(gEye(a,h),gEye(b,h)))bad.push([a,b,h])}return [n,bad.length,bad.slice(0,5)]})()`)
  console.log('     spawn to spawn: '+spawn[0]+' lines, '+spawn[1]+' clear',JSON.stringify(spawn[2]));check('nobody sees from one spawn into the other, standing or jumping',()=>assert.ok(spawn[0]>50&&!spawn[1]))
  const view=await c.j(`(()=>{const spots=[];for(const k of reached){const p=pt(k);if((Math.round(p[0]*2)+400)%5===0&&(Math.round(p[2]*2)+400)%5===0)spots.push(p)}const E=spots.map(p=>gEye(p,1.6)),Q=spots.map(p=>gEye(p,1.1)),r=[];let far=[0];for(let i=0;i<spots.length;i++){let n=0;for(let j=0;j<spots.length;j++)if(gSee(E[i],Q[j])){n++;const d=E[i].distanceTo(Q[j]);if(d>far[0])far=[+d.toFixed(1),spots[i],spots[j]]}r.push([+(n/spots.length).toFixed(2),...spots[i]])}r.sort((a,b)=>b[0]-a[0]);return {n:spots.length,top:r.slice(0,4),mean:+(r.reduce((a,b)=>a+b[0],0)/r.length).toFixed(2),far}})()`)
  console.log('     view',JSON.stringify(view));check('no spot sees more than 60% of the floor',()=>assert.ok(view.n>60&&view.top[0][0]<=.6))
  const cost=await c.j(`(()=>{let worst=[0,0],px=[];renderer.info.autoReset=false;for(const [u,h,w] of [[0,1.6,14],[0,1.6,-14],[-9,1.6,17],[9,1.6,17],[5.6,4.9,-9],[-14,1.7,3]])for(const a of [0,PI/2,PI,-PI/2]){camera.position.set(GM.X+u,GY+h,GM.Z+w);camera.rotation.set(0,a,0,'YXZ');camera.updateMatrixWorld();renderer.info.reset();renderer.render(scene,camera);const r=renderer.info.render;if(r.triangles>worst[1])worst=[r.calls,r.triangles,u,w,+a.toFixed(1)]}renderer.info.autoReset=true;return worst})()`)
  console.log('     dearest view: '+cost[0]+' draws, '+Math.round(cost[1]/1000)+'k triangles',JSON.stringify(cost.slice(2)))
 }else{
  await c.q("prefs.immortal=true;prefs.cap=60;Arena.open('pvp-practice','','Juniper');0");await c.until("!$('pvpRoom').hidden&&Arena.room.players.size===2")
  await c.q("$('pvpTwo').click();0");await c.p.waitForTimeout(200);await c.q("document.querySelectorAll('.pvpAddBot')[0]?.click();0");await c.p.waitForTimeout(100);await c.q("document.querySelectorAll('.pvpAddBot')[0]?.click();0")
  await c.q(`$('pvp${map[0].toUpperCase()+map.slice(1)}').click();0`);const set=await c.j("[Arena.room.map,Arena.room.players.size]");console.log('     room',JSON.stringify(set))
  await c.q("for(const x of Arena.room.players.values())x.ready=true;Arena.again();0")
  const on=await c.until("state==='play'&&Arena.room.phase==='play'",40000);check('a practice 2v2 starts on '+map,()=>{assert.ok(on);assert.equal(set[0],map);assert.equal(set[1],4)})
  await c.q(`window.GM=DuelMaps.get('${map}');window.GY=DUEL_LOTS.find(l=>l.id==='${map}').y;window.seenAt=[];window.frames=0;window.t0=performance.now();{const f=()=>{frames++;requestAnimationFrame(f)};f()}window.gLook=setInterval(()=>{for(const [id,s] of Bots.all)if(s.alive)seenAt.push([id,+(s.x-GM.X).toFixed(1),+(s.y-GY).toFixed(2),+(s.z-GM.Z).toFixed(1)])},250);0`)
  await c.p.waitForTimeout(26000)
  const r=await c.j(`(()=>{const by={},ids={};for(const [id,u,h,w] of seenAt){const f=h>2.2?'high':h<-.5?'low':'ground';by[f]=(by[f]||0)+1;(ids[id]??=[]).push([u,h,w])}const still={},out=[];for(const [id,l] of Object.entries(ids)){let d=0,run=0,most=0;for(let i=1;i<l.length;i++){const s=hypot(l[i][0]-l[i-1][0],l[i][2]-l[i-1][2]);if(s<4)d+=s;if(s<.05){run++;most=max(most,run)}else run=0}still[id]=[+d.toFixed(0),+(most/4).toFixed(1)]}for(const [id,u,h,w] of seenAt)if(abs(h-GM.floorAt(u,w,h)+GM.floorAt(0,0,0)*0)>90)out.push([u,h,w]);return {by,moved:still,fps:+(frames/(performance.now()-t0)*1000).toFixed(0),score:Arena.room.score,kills:[...Arena.room.players.values()].map(p=>[p.name,p.kills,p.deaths])}})()`)
  console.log('     match',JSON.stringify(r));check('every bot gets about the map',()=>{assert.ok(Object.keys(r.moved).length===3);for(const [d] of Object.values(r.moved))assert.ok(d>18,'moved '+d)})
  console.log('     floors used',JSON.stringify(r.by))
  await c.shot(map+'-match')
 }
 check('no page errors',()=>assert.deepEqual(errors.slice(0,4),[]))
}catch(e){console.log('FAIL stopped: '+String(e.stack).slice(0,900));failed.push('run')}
finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);console.log(failed.length?failed.length+' failed':map+' '+part+' checks passed');process.exit(failed.length?1:0)}})()
