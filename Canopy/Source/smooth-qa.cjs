// Checks that the 2.35 speed-ups change nothing that can be seen or shot.
// node build.cjs --out=Checks/Perf.html --qa && node smooth-qa.cjs [file] [old build]
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const [,,file='Checks/Perf.html',old='']=process.argv,failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,400))}}
;(async()=>{
 const {browser,all:[c],errors}=await openArena({file,names:['Juniper'],width:960,height:540}),{q,j,until,p}=c
 try{
  await q("Object.assign(prefs,profiles.balanced,{immortal:true,autoScale:false});applySettings(false);startBasin('solo');0");await until("state==='play'&&player.hp>0",30000);await q("Skydive.reset?.();0")
  const threaded=await q('Offload.threaded');check('there is a second thread',()=>assert.ok(threaded))
  await q("actors.slice(1,13).forEach((a,i)=>{a.hp=1e5;a.root.visible=true;place(a,player.root.position.x+7*sin(i*.52),player.root.position.z+7*cos(i*.52))});0");await p.waitForTimeout(2500)

  // ---- the place of everything on screen, against three.js's own sums
  const spots=await j(`(async()=>0,(()=>{const out={seen:0,off:0,names:[],hidden:0};window.SPOT=out;const real=renderer.render;
   renderer.render=function(s,cam){const r=real.call(this,s,cam);if((s===scene||s===overlay)&&cam!==mirror){const now=new Map();
     s.traverseVisible(o=>{now.set(o,o.matrixWorld.elements.slice());if(o.isSkinnedMesh)for(const b of o.skeleton.bones)now.set(b,b.matrixWorld.elements.slice())})
     T.Scene.prototype.updateMatrixWorld.call(s,true)
     for(const [o,e] of now){out.seen++;if(o.matrixWorld.elements.some((v,i)=>Math.abs(v-e[i])>1e-5)){out.off++;if(out.names.length<6)out.names.push(o.name||o.type+' in '+(o.parent?.name||o.parent?.type))}}}
    return r};window.UNSPOT=()=>{renderer.render=real};return 0})())`)
  await q("weapon=2;shoot=true;0");await p.waitForTimeout(1500);await q("shoot=false;equip(1);0");await p.waitForTimeout(700);await q("equip(2);0");await p.waitForTimeout(1200)
  const m=await j('(UNSPOT(),SPOT)');console.log('     placed',JSON.stringify(m));check('everything drawn is where three.js puts it',()=>{assert.ok(m.seen>20000);assert.equal(m.off,0)})

  // ---- rays, quick against slow, on people and on the world
  const people=await j(`(()=>{const r={rays:0,hits:0,bad:[],fast:0,slow:0},list=actors.slice(1,13).filter(a=>a.webbing);for(let k=0;k<240;k++){const a=list[k%list.length];a.root.updateMatrixWorld(true);const to=a.root.position.clone().add(new V((Math.random()-.5)*.8,Math.random()*1.8,(Math.random()-.5)*.8)),from=to.clone().add(new V(Math.random()-.5,Math.random()*.4-.2,Math.random()-.5).normalize().multiplyScalar(4)),ray=new T.Raycaster(from,to.clone().sub(from).normalize(),.006,30);
   let t=performance.now();const x=ray.intersectObject(a.webbing,false);r.fast+=performance.now()-t;t=performance.now();const y=FastRay.plain(()=>ray.intersectObject(a.webbing,false));r.slow+=performance.now()-t;r.rays++;if(y.length)r.hits++;const s=l=>JSON.stringify(l.map(h=>[h.faceIndex,h.distance.toFixed(6),h.face.materialIndex]));if(s(x)!==s(y))r.bad.push([x.length,y.length])}return r})()`)
  console.log('     people',JSON.stringify(people));check('bullets meet soldiers exactly as before',()=>{assert.ok(people.hits>60);assert.deepEqual(people.bad,[])})
  const shots=`(()=>{const out=[];let k=0;for(let i=0;i<300;i++){const a=i*2.39996,e=camera.position.clone(),d=new V(Math.cos(a),((i*37)%100)/100-.62,Math.sin(a)).normalize();out.push([e,d])}return out})()`
  await q(`window.SHOTS=${shots};for(const [e,d] of SHOTS)surfaceShot(e,d,90);0`);await until('Offload.waiting===0',30000)
  const world=await j(`(()=>{const r={fast:0,slow:0,bad:[],n:0,trees:0};const f=l=>[l.distance.toFixed(5),l.kind,l.skin,l.object?.id,l.n.toArray().map(v=>v.toFixed(4))].join();for(const [e,d] of SHOTS){let t=performance.now();const x=f(surfaceShot(e,d,90));r.fast+=performance.now()-t;t=performance.now();const y=f(FastRay.plain(()=>surfaceShot(e,d,90)));r.slow+=performance.now()-t;r.n++;if(x!==y)r.bad.push([x,y])}r.bad=r.bad.slice(0,3);return r})()`)
  console.log('     world',JSON.stringify(world));check('bullets meet the world exactly as before',()=>assert.deepEqual(world.bad,[]))

  // ---- pooled bits
  const bits=await j(`(()=>{const n=()=>{let c=0;scene.traverse(()=>c++);return c};const before=n(),sp=[];for(let k=0;k<60;k++){particles(camera.position.clone().add(forward().multiplyScalar(3)),false,9);trace(camera.position,camera.position.clone().add(forward().multiplyScalar(9)));for(let i=0;i<60;i++)stepBits(.03);sp.push(n()-before)}return {grown:sp.at(-1),live:blood.length+traces.length,kinds:Bits.kinds.map(k=>[k.live.length,k.spare.length])}})()`)
  console.log('     bits',JSON.stringify(bits));check('sixty bursts add nothing to the scene',()=>{assert.equal(bits.grown,0);assert.equal(bits.live,0);assert.ok(bits.kinds.every(k=>k[1]<=257))})

  // ---- far soldiers
  await q("actors.slice(1,7).forEach((a,i)=>place(a,player.root.position.x+30+i,player.root.position.z));0")
  const far=await until("(FarBodies.swap(),FarBodies.back(),actors.some(a=>a.webbing&&FarBodies.coarse(a.webbing.geometry)))",15000)
  const lod=await j("(()=>{const a=actors.find(a=>a.webbing&&FarBodies.coarse(a.webbing.geometry)),g=a.webbing.geometry,l=FarBodies.coarse(g);FarBodies.swap();const inn=a.webbing.geometry===l;FarBodies.back();return {full:g.index.count/3,far:l.index.count/3,inn,back:a.webbing.geometry===g,groups:[g.groups.length,l.groups.length]}})()")
  console.log('     far',JSON.stringify(lod));check('far soldiers are lighter only while drawn',()=>{assert.ok(far&&lod.far<lod.full*.6&&lod.back);assert.equal(...lod.groups)})

  // ---- sharpness follows the graphics card, and only that
  const sharp=await j(`(()=>{const keep=[prefs.autoScale,prefs.cap];prefs.autoScale=true;prefs.cap=60;let t=1e6;const run=(gap,work,s)=>{for(let i=0;i<s*1000/gap;i++)Sharp.frame(t+=gap,work);return Sharp.scale};const r={busyScript:run(30,28,3),busyCard:run(30,8,6),w:film.width};draw();r.w2=film.width;r.rest:0;return r})()`.replace('r.rest:0;','')).catch(e=>({err:e.message}))
  console.log('     sharp',JSON.stringify(sharp))
  const calm=await j(`(()=>{let t=2e6;Sharp.frame(t,1);for(let i=0;i<60*60;i++)Sharp.frame(t+=16.7,6);const s=Sharp.scale;Sharp._set(0);prefs.autoScale=false;prefs.cap=60;return s})()`)
  check('sharpness drops for a slow card, not a slow script, and comes back',()=>{assert.equal(sharp.busyScript,1);assert.equal(sharp.busyCard,.6);assert.ok(sharp.w2<sharp.w||sharp.w2<sharp.w*1.01);assert.equal(calm,1)})

  // ---- small patches drawn together: every pixel the same, fewer draw calls
  const views=await j(`(()=>{const G=renderer.renderBufferDirect;let n=0;renderer.renderBufferDirect=function(...a){n++;return G.apply(this,a)}
   const w=film.width,h=film.height,out=[],keep=yaw,shot=on=>{const s=Gather.swap;if(!on)Gather.swap=()=>{};renderer.shadowMap.needsUpdate=false;renderer.setRenderTarget(film);renderer.clear();n=0;Gather.swap();try{renderer.render(scene,camera)}finally{Gather.back();Gather.swap=s}const calls=n,b=new Uint16Array(w*h*4);renderer.readRenderTargetPixels(film,0,0,w,h,b);return [b,calls]}
   for(let i=0;i<4;i++){camera.rotation.set(0,i*1.57,0,'YXZ');camera.updateMatrixWorld(true);treeDetail();shot(0);const [a,x]=shot(0),[b,y]=shot(1);let differ=0;for(let q=0;q<a.length;q++)if(a[q]!==b[q])differ++;out.push({before:x,after:y,differ,lit:a.some(v=>v>9000)})}
   renderer.renderBufferDirect=G;renderer.setRenderTarget(null);yaw=keep;return out})()`)
  console.log('     views',JSON.stringify(views));check('patches drawn together look the same',()=>{assert.ok(views.every(v=>v.differ===0&&v.lit&&v.after<v.before))})
  // ---- wear and shadow sums, against the old build's own
  if(old){
   const o=await openArena({file:old,names:['Old'],width:640,height:360}),w=o.all[0]
   const gun="(()=>{const g=new T.Group(),a=new T.Mesh(new T.BoxGeometry(.05,.08,.6)),b=new T.Mesh(new T.CylinderGeometry(.02,.02,.4,18));b.rotation.x=PI/2;b.position.set(0,.06,-.3);g.add(a,b);GunFinish.survey(g,[a,b]);return [a,b].map(m=>[...m.geometry.attributes.gunFx.array].map(v=>+v.toFixed(5)))})()"
   const x=await j(gun),y=await w.j(gun);check('gun wear is what it was',()=>assert.deepEqual(x,y))
   await Promise.race([o.browser.close(),new Promise(r=>setTimeout(r,1500))])
  }
  // ---- losing the second thread
  const lost=await j("(()=>{Offload._fail();let got=null;window.GOT=null;Offload.ask('thin',{p:new Float32Array(9),index:new Uint32Array([0,1,2]),groups:[[0,3,0]],cell:.1},r=>{GOT=r.index.length});return Offload.threaded})()")
  const got=await until('GOT===0',8000);check('without a second thread the work is still done',()=>{assert.equal(lost,false);assert.ok(got)})
 }catch(e){console.log('FAIL',String(e.stack).slice(0,900));failed.push('run')}
 if(errors.length){console.log('errors',errors.slice(0,3));failed.push('errors')}
 console.log(failed.length?failed.length+' failed':'all passed');await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(failed.length?1:0)
})()
