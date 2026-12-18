// Checks the escalating hit, wound and blood presentation in bloodFX.js.
// node build.cjs --out=Checks/After.html --qa && node blood-qa.cjs
// Saves close-ups to Checks/Blood-*.jpg and numbers to Checks/blood.json.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true})
let errors=[]
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>{if(errors.length<3)console.log(e.stack.slice(0,310));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,400));errors.push(m.text().slice(0,90))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'After')+'.html').href,{timeout:95000})
 await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})
 let q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 const shot=label=>p.screenshot({path:'Checks/Blood-'+label+'.jpg',quality:90})
 await q("startBasin('classic');patrols=false;requestPlay(true);prefs.cap=30;prefs.immortal=true;refreshWorld=true")
 await p.waitForTimeout(1200)
 // Stand a soldier 2.6 m in front of the camera and shoot it through the
 // real cloth ray, so each hit carries a bullet-hole anchor like play does.
 await q(`window.bloodRig=(()=>{
  const a=actors[2],o=player.root.position.clone()
  pitch=-.12;yaw=0;updatePlayer(.016)
  return {a,setup(mode){
   prefs.effects=mode;setEffectsMode();resetContacts()
   place(a,o.x,o.z-2.6);a.root.rotation.y=PI;a.hp=100;a.target=null;animateActor(a,.01,0)
  },fire(y,x=0){
   a.root.updateMatrixWorld(true)
   const aim=a.chest.getWorldPosition(new V());aim.y+=y;aim.x+=x
   const ray=new T.Ray(camera.position.clone(),aim.sub(camera.position).normalize())
   const hit=clothRay(a,ray,20)
   if(!hit)throw Error('no cloth contact')
   damage(a,hit.value,player,hit.point,{anchor:hit.anchor,part:hit.part,gun:0})
   return hit.part
  },fireHead(){
   a.root.updateMatrixWorld(true)
   const aim=a.head.getWorldPosition(new V());aim.y+=.07
   const ray=new T.Ray(camera.position.clone(),aim.sub(camera.position).normalize())
   const hit=clothRay(a,ray,20)
   if(!hit)throw Error('no head contact')
   damage(a,hit.value,player,hit.point,{anchor:hit.anchor,part:hit.part,gun:0})
   return hit.part
  },run(seconds){for(let i=0;i<seconds*60;i++){a.reaction=max(0,a.reaction-1/60);animateActor(a,1/60,0);followCloth(a);updateContacts(1/60);updateBleeding(1/60);elapsed+=1/60}}}
 })()`)
 const step=async(mode,label)=>q(`(()=>{
  const {a,setup,fire,run}=bloodRig,check=(ok,name)=>{if(!ok)throw Error(name+' (mode ${mode})')}
  setup(${mode})
  const part=fire(0)
  check(a.bleed?.hits===1&&a.hp>0,'first hit')
  check(a.bleed.stagger&&(part!==0||a.bleed.clutch),'reaction')
  run(.05);draw()
  run(3)
  const first=a.bleed.stains[0]?.spread||0
  check(a.wounds.length===1&&a.bleed.stains.length===woundSources(a).length,'stain follows hole')
  const exits=a.bleed.exits.length
  if(${mode}===2)check(exits>=1&&a.bleed.exits[0].obj.visible,'exit wound '+exits)
  check((a.clothFX.woundState.value.x>0)===(${mode}>0),'stain uniform')
  if(${mode})check(first>.4,'stain spread '+first)
  draw()
  fire(-.18,.06)
  run(.12)
  const second={buckle:!!a.bleed.buckle,stagger:!!a.bleed.stagger}
  run(4)
  const grown=a.bleed.stains[0].spread
  check(a.bleed.hits===2&&a.wounds.length===2,'second wound')
  if(${mode})check(grown>first,'earlier stain grew')
  const splats=groundSplats.mesh.count
  check((splats>0)===(${mode}===2),'drip trail '+splats)
  check(a.bleed.stains.every(s=>Number.isFinite(s.spread))&&[a.chest,a.head,a.hips].every(b=>Number.isFinite(b.quaternion.w)),'finite')
  draw()
  return {mode:${mode},part,first,grown,second,splats,exits,hp:a.hp,walls:wallSplats.filter(s=>s.live).length}
 })()`)
 const results=[]
 for(const mode of [2,1,0]){
  results.push(await step(mode))
  await p.waitForTimeout(250)
  // Look at the wounded soldier from close by for the review pictures.
  // Pause the loop so the review camera is not replaced by the player's view.
  await q("(()=>{state='paused';const a=bloodRig.a;camera.position.copy(a.chest.getWorldPosition(new V())).add(new V(.35,.1,-1.1));camera.lookAt(a.chest.getWorldPosition(new V()));draw()})()")
  await shot(['Clean','Cinematic','Graphic'][mode])
  await q("state='play'")
 }
 const kill=await q(`(()=>{
  const {a,setup,fire,run}=bloodRig,check=(ok,name)=>{if(!ok)throw Error(name)}
  setup(2)
  for(let i=0;i<6&&a.hp>0;i++){fire(0);if(a.hp>0)run(.8)}
  check(a.hp<=0&&a.fall,'fall')
  for(let i=0;i<360;i++){poseFall(a,1/60);updateContacts(1/60);updateBleeding(1/60);elapsed+=1/60}
  check(a.fall.landed&&a.bleed.pooled>=1&&films.some(f=>f.live),'pool')
  draw()
  return {pooled:a.bleed.pooled,films:films.filter(f=>f.live).length,splats:groundSplats.mesh.count}
 })()`)
 // A head shot kills a living soldier even with raised campaign health, and
 // takes the head off the same way a shot to a fallen body does.
 const head=await q(`(()=>{
  const {a,setup,fireHead,run}=bloodRig,check=(ok,name)=>{if(!ok)throw Error(name)}
  setup(2);a.hp=250
  const part=fireHead()
  check(part===3&&a.hp===0&&a.fall&&a.broken&&a.fxTrim?.visible,'head kill')
  run(.4);draw()
  return {part,drops:dropMesh.count,shards:shards.length}
 })()`)
 await q("(()=>{state='paused';const a=bloodRig.a,h=a.fall.nodes.Neck.p;camera.position.set(h.x+.9,h.y+.6,h.z+.9);camera.lookAt(h);draw()})()")
 await shot('Head')
 await q("state='play'")
 // One body shot and no more: the soldier weakens, kneels and bleeds out.
 const bleed=await q(`(()=>{
  const {a,setup,fire,run}=bloodRig,check=(ok,name)=>{if(!ok)throw Error(name)}
  setup(2);fire(0)
  const start=a.hp;let weak=0,t=0
  while(a.hp>0&&t<90){run(1);t++;weak=max(weak,a.bleed?.weak||0)}
  check(a.hp===0&&a.fall&&weak>.5,'bled out '+a.hp+' '+weak)
  return {start,seconds:t,weak,trail:groundSplats.mesh.count}
 })()`)
 await q("(()=>{state='paused';const a=bloodRig.a,h=a.fall.nodes.Hips.p;camera.position.set(h.x+1.2,h.y+1.4,h.z+1.6);camera.lookAt(h);draw()})()")
 await shot('Down')
 await q("state='play'")
 // Player side: the blood edge follows low health in Cinematic and Graphic.
 const edge=await q(`(()=>{
  prefs.immortal=false;player.hp=20;prefs.effects=2;bleedHud()
  const on=+$('woundEdge').style.opacity
  prefs.effects=0;bleedHud()
  const off=+$('woundEdge').style.opacity
  player.hp=100;prefs.immortal=true;prefs.effects=2;setEffectsMode()
  resetRound()
  return {on,off,cleared:groundSplats.mesh.count===0&&dropMesh.count===0}
 })()`)
 console.log(results,kill,head,bleed,edge)
 assert.ok(edge.on>.2&&edge.off===0&&edge.cleared)
 await p.waitForTimeout(300)
 assert.equal(errors.length,0)
 fs.writeFileSync('Checks/blood.json',JSON.stringify({results,kill,head,bleed,edge,errors},null,2))
}finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,570));process.exitCode=1})
