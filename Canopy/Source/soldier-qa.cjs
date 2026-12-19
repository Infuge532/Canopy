// Checks the opt-in close finish for story soldiers (src/soldierFinish.js).
// node build.cjs --out=Checks/Soldier.html --qa && node soldier-qa.cjs
const boot=require('./camp-harness.cjs'),assert=require('node:assert/strict')
boot(process.argv[2]||'Checks/Soldier.html',async({p,q,start,errors})=>{
 await start()
 const r=await q(`window.sq=(()=>{
  const check=(ok,n)=>{if(!ok)throw Error(n)}
  const a=actors[1],b=actors[2],o=TrailNavigation.safe(-70,49),keys=x=>x.webbing.material.map(m=>m.uuid)
  const before=keys(a)
  place(a,o.x,o.z);place(b,o.x+2,o.z);StoryCast.guard(a,0);StoryCast.guard(b,1);
  a.root.visible=b.root.visible=true
  const finished=x=>{let n=0;x.root.traverse(m=>{for(const t of m.material?[].concat(m.material):[])if(String(t.customProgramCacheKey?.()).startsWith('soldierFinish'))n++});return n}
  check(finished(a)>=8,'finish applied '+finished(a));let cast=0
  for(const [role,list] of Object.entries(DATA.story.roles))for(let i=0;i<list.length;i++){
   const c=StoryCast.actor(role,i),hat=list[i].gear.helmet,top={cap:'FieldCap',type90:'Type90',bare:'M1',netted:'M1',canvas:'M1'}[hat]
   StoryCast.deploy(c,o);cast++;check(finished(c)>=2,role+i+' finish '+finished(c))
   for(const v of [0,1.2,3.4])for(let k=0;k<40;k++){c.vel.set(0,0,-v);animateActor(c,1/60,v);StoryCast.face(c,1/60);c.root.updateMatrixWorld(true)
    const head=c.head.getWorldPosition(new V());check([...head].every(Number.isFinite),'finite '+role+i)
    if(top)check(head.distanceTo(c.root.getObjectByName(top).getWorldPosition(new V()))<.24,'headgear '+role+i)}
   c.root.visible=c.shadow.visible=false
  }
  for(let i=0;i<6;i++){StoryCast.guard(b,i);check(finished(b)>=8,'guard '+i+' finish '+finished(b))}
  // Standing, walking and running with the shared clips.
  let gap=0
  for(const [a,guard] of [0,1,2,3,4,5].map(i=>[b,i])){StoryCast.guard(a,guard)
  for(const v of [0,1.2,3.4])for(let i=0;i<150;i++){
   a.vel.set(0,0,-v);animateActor(a,1/60,v);StoryCast.face(a,1/60);a.root.updateMatrixWorld(true)
   const head=a.head.getWorldPosition(new V()),hat=a.root.getObjectByName(a.pacific.profile.gear.helmet==='cap'?'FieldCap':'Type90').getWorldPosition(new V())
   check([...head,...hat].every(Number.isFinite),'finite pose');gap=max(gap,head.distanceTo(hat))
  }}
  check(gap<.24,'headgear stays on '+gap);b.vel.setScalar(0);animateActor(a,.016,0);StoryCast.face(a,.016)
  // Filled eyeballs must keep one shape through every gaze direction.
  const g=a.pacific.face.getObjectByName('Iris').geometry,P=g.attributes.position,n=P.count/2
  const c=new T.Box3(),v=new V(),d=new V();for(let i=0;i<P.count;i++)if(P.getX(i)>0)c.expandByPoint(v.fromBufferAttribute(P,i))
  let slip=0
  for(const m of g.morphAttributes.position)for(const half of [0,n]){
   // Compare each half's own mean shift: mirrored gaze must agree in direction and size.
   const s=new V();for(let i=half;i<half+n;i++)if(P.getZ(i)>.093)s.add(d.fromBufferAttribute(m,i));m.sum??=[];m.sum.push(s.divideScalar(n))
  }
  for(const m of g.morphAttributes.position){slip=max(slip,m.sum[0].distanceTo(m.sum[1])/(m.sum[0].length()+1e-9));delete m.sum}
  check(slip<.6,'gaze halves agree '+slip)
  return {check,a,b,before,keys,info:{cast,finished:finished(a),gap,slip}}
 })();sq.info`)
 const skin="[].concat(sq.a.pacific.face.getObjectByName('Resident').material)[0].map"
 await q("camera.position.copy(sq.a.head.getWorldPosition(new V())).add(new V(0,0,2));camera.updateMatrixWorld(true);StoryCast.face(sq.a,.016);0")
 await p.waitForFunction(s=>{window.inspectWorld('StoryCast.face(sq.a,0)');return window.inspectWorld(s+'.image.width')>=2048},skin,{timeout:20000})
 await q("camera.position.x+=40;camera.updateMatrixWorld(true);now+=7;StoryCast.face(sq.a,.016);updatePortraitMaps();0")
 r.farMap=await q(skin+'.image.width');assert.ok(r.farMap<2048,'sharp skin released when far')
 // Wounds, death with the shared ragdoll, then back to a plain actor.
 await q("patrols=true;camera.position.x-=40;place(player,sq.a.root.position.x,sq.a.root.position.z+6);damage(sq.a,30,player,sq.a.chest.getWorldPosition(new V()));0")
 r.hp=await q('sq.a.hp');assert.ok(r.hp<100&&r.hp>0,'wounded '+r.hp)
 await q("damage(sq.a,400,player,sq.a.chest.getWorldPosition(new V()));0")
 assert.ok(await q('sq.a.hp<=0&&!!sq.a.fall'),'falls')
 await q('kq.step(90);0')
 r.pose=await q("sq.a.hips.getWorldPosition(new V()).toArray()");assert.ok(r.pose.every(Number.isFinite))
 await q("StoryCast.release(sq.a);StoryCast.release(sq.b);0")
 assert.deepEqual(await q('sq.keys(sq.a)'),await q('sq.before'),'original materials restored')
 assert.equal(await q("(()=>{let n=0;sq.a.root.traverse(m=>{for(const t of m.material?[].concat(m.material):[])if(String(t.customProgramCacheKey?.()).startsWith('soldierFinish'))n++});return n})()"),0,'nothing left behind')
 assert.deepEqual(errors,[]);console.log('soldier checks passed',JSON.stringify(r))
}).catch(e=>{console.error(String(e.stack||e).slice(0,1200));process.exit(1)})
