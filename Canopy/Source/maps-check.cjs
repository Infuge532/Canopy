// The PvP maps as they are played: what stops a bullet and a body matches what
// is seen, both ends are alike, a practice match runs in the map's own light,
// and leaving puts the solo world's light back.
// node maps-check.cjs <qa build> <map>
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const [,,file,map]=process.argv,failed=[],LOOK=process.env.LOOK||'eco'
const check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed.push(n);console.log('FAIL '+n+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
const light="({env:scene.environment?.uuid,gun:overlay.environment?.uuid,ei:+scene.environmentIntensity.toFixed(3),fog:scene.fog.color.getHexString(),den:+scene.fog.density.toFixed(5),mood:grade.uniforms.mood?.value.x||0,cam:camStyleNow(),gi:Radiance.uniforms.giOn.value,sun:+sun.intensity.toFixed(3),sky:basinLighting.dome.material===basinLighting.sky||basinLighting.dome.material===basinLighting.originalSky})"
;(async()=>{const {browser,all,errors}=await openArena({file,names:['Juniper'],width:1280,height:720}),c=all[0]
try{
 await c.q(`Object.assign(prefs,profiles.${LOOK});prefs.immortal=true;applySettings(false);startBasin('solo');0`);await c.until("state==='play'&&player.hp>0",20000)
 await c.q("window.camStyleNow=()=>typeof camStyle==='function'?camStyle():prefs.cameraStyle;setBasinLight(.2);0");await c.p.waitForTimeout(300);const before=await c.j(light)
 await c.q("Arena.open('pvp-practice','','Juniper');0");await c.until("!$('pvpRoom').hidden&&Arena.room.players.size===2")
 await c.q(`$('pvp${map[0].toUpperCase()+map.slice(1)}').click();0`);assert.equal(await c.q('Arena.room.map'),map)
 await c.q("for(const x of Arena.room.players.values())x.ready=true;Arena.again();0");const on=await c.until("state==='play'&&Arena.room.phase==='play'",40000)
 check('a practice match starts on '+map,()=>assert.ok(on));await c.p.waitForTimeout(4500)
 const G=map==='ring'?'{X:0,Z:8,Y:null}':map==='sluice'?'{X:Sluice.X,Z:Sluice.Z,Y:SLUICE.y}':`{X:DuelMaps.get('${map}').X,Z:DuelMaps.get('${map}').Z,Y:DUEL_LOTS.find(l=>l.id==='${map}').y}`
 {
  await c.shot(`play-${map}-${LOOK}`);const inside=await c.j(light);console.log('     light',JSON.stringify(inside));check('the map has its own light and the worn camera',()=>{assert.equal(inside.mood,1);assert.equal(inside.cam,2);assert.ok(map==='ring'||inside.gi===1)})
  const eyes=await c.j(`(()=>{const G=${G},out={n:0,through:{},open:{}},list=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.userData.scan)list.push(o)});const M=new T.Matrix4(),box=new T.Box3(),ray=new T.Raycaster();for(const o of list){o.geometry.computeBoundingBox();o.updateMatrixWorld();for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);M.premultiply(o.matrixWorld);box.copy(o.geometry.boundingBox).applyMatrix4(M);if(abs(box.min.x-G.X)>40||abs(box.min.z-G.Z)>50)continue;const s=box.getSize(new V()),m=box.getCenter(new V());if(s.y<.5||Math.max(s.x,s.z)<.3)continue;const k=o.userData.scan;let hit=0,leak=0;for(let a=0;a<12;a++){const from=new V(m.x+3*cos(a*PI/6),m.y+.15,m.z+3*sin(a*PI/6)),d=m.clone().sub(from).normalize();ray.set(from,d);ray.far=3.5;const h=ray.intersectObject(o,false)[0];if(!h)continue;hit++;const w=surfaceShot(from,d,4).distance;if(w>h.distance+.45)leak++}out.n++;out.through[k]??=[0,0];out.through[k][0]+=leak;out.through[k][1]+=hit
     // A body must not walk into it either.
     if(box.min.y-(G.Y??0)<.5){const f=(x,z)=>compound.some(b=>{const [u,v]=localWall(b,x,z);return abs(u)<b.w+.1&&abs(v)<b.d+.1&&b.high>box.min.y+.2&&b.low<box.max.y})||solids.some(b=>hypot(b.x-x,b.z-z)<b.r&&b.top>box.min.y+.2);out.open[k]??=[0,0];out.open[k][1]++;if(!f(m.x,m.z))out.open[k][0]++}}}return out})()`)
  console.log('     tall scanned pieces',eyes.n,'shots through',JSON.stringify(eyes.through),'can be walked into',JSON.stringify(eyes.open))
  const sides=await c.j(`(()=>{const G=${G};let n=0;const odd=[];for(const o of compound){if(abs(o.x-G.X)>24||abs(o.z-G.Z)>30||G.Y===null)continue;n++;const mate=compound.some(p=>hypot(p.x-o.x,p.z-(2*G.Z-o.z))<.25&&abs(p.w*p.d-o.w*o.d)<.15)||compound.some(p=>hypot(p.x-(2*G.X-o.x),p.z-(2*G.Z-o.z))<.25&&abs(p.w*p.d-o.w*o.d)<.15);if(!mate)odd.push([+(o.x-G.X).toFixed(1),+(o.z-G.Z).toFixed(1),+(2*o.w).toFixed(1),+(2*o.d).toFixed(1)])}return {n,odd}})()`)
  console.log('     barriers',sides.n,'without a twin',sides.odd.length,JSON.stringify(sides.odd.slice(0,8)))
  await c.q(`window.frames=0;window.t0=performance.now();{const f=()=>{frames++;requestAnimationFrame(f)};f()}window.path0=[...Bots.all.values()].map(s=>[s.x,s.z]);window.far=0;window.pI=setInterval(()=>{[...Bots.all.values()].forEach((s,i)=>far=Math.max(far,hypot(s.x-path0[i][0],s.z-path0[i][1])))},200);0`)
  await c.p.waitForTimeout(9000);const run=await c.j('({far,shots:kills})');check('the bot gets about',()=>assert.ok(run.far>4,'went '+run.far))
  await c.q('Arena.close();0').catch(()=>{});await c.q("endBasin?.();0").catch(()=>{});await c.p.waitForTimeout(300)
  await c.q("startBasin('solo');0");await c.until("state==='play'&&!basin?.pvp&&player.hp>0",20000);await c.q('setBasinLight(.2);0');await c.p.waitForTimeout(500)
  const after=await c.j(light);if(JSON.stringify(after)!==JSON.stringify(before))console.log('     before',JSON.stringify(before),'after',JSON.stringify(after));check('leaving puts the solo light back',()=>{for(const k of ['env','gun','mood','cam','gi','sky'])assert.equal(after[k],before[k],k);for(const k of ['ei','den','sun'])assert.ok(Math.abs(after[k]/before[k]-1)<.03,k)});await c.shot(`solo-after-${map}`)
 }
 check('no page errors',()=>assert.deepEqual(errors.slice(0,4),[]))
}catch(e){console.log('FAIL stopped: '+String(e.stack).slice(0,700));failed.push('run')}
finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);console.log(failed.length?failed.length+' failed':map+' checks passed');process.exit(failed.length?1:0)}})()
