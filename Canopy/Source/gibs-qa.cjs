// Checks blast dismemberment and loose limbs in gibs.js.
// node build.cjs --out=Checks/After.html --qa && node gibs-qa.cjs
// Saves pictures to Checks/Gibs-*.jpg and numbers to Checks/gibs.json.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
;(async()=>{
const browser=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu']})
let errors=[]
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>{if(errors.length<3)console.log(e.stack.slice(0,600));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,900));errors.push(m.text().slice(0,90))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'After')+'.html').href+'?classic',{timeout:95000})
 await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})
 const q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 const shot=label=>p.screenshot({path:'Checks/Gibs-'+label+'.jpg',quality:90})
 await q("patrols=false;$('lobby').hidden=true;requestPlay(true);prefs.cap=60;prefs.immortal=true;refreshWorld=true")
 await p.waitForFunction(()=>window.inspectWorld("state==='play'"))
 await p.waitForTimeout(800)
 await q(`window.gib=(()=>{
  if(Skydive.cinema||Skydive.air)Skydive.reset()
  const list=()=>[...fieldObjects.values()].filter(o=>o.type==='limb')
  const check=(ok,name)=>{if(!ok)throw Error(name)}
  // Find open, dry ground near the player for repeatable pictures.
  const o=player.root.position.clone()
  let spot=null
  for(let r=0;r<60&&!spot;r+=1.5)for(let i=0;i<12&&!spot;i++){
   const x=o.x+r*cos(i*TAU/12),z=o.z+r*sin(i*TAU/12);let ok=!lotBuilding(x,z)&&!lotBuilding(x,z-4)&&!camps.some(c=>hypot(c.x-x,c.z-z+2)<8)&&abs(x-templeX)>7
   for(let a=-2;a<=2&&ok;a++)for(let b=-5;b<=2&&ok;b++)
    ok=solidY(x+a,z+b)>.15&&abs(solidY(x+a,z+b)-solidY(x,z))<.9&&!solids.some(s=>hypot(s.x-x-a,s.z-z-b)<s.r+.3)
   if(ok)spot=new V(x,0,z)
  }
  check(spot,'open ground')
  place(player,spot.x,spot.z+1);pitch=-.15;yaw=0;updatePlayer(.016)
  return {list,check,spot,stand(i,x,z){const a=actors[i];place(a,x,z);a.root.rotation.y=PI;a.target=null;animateActor(a,.01,0);return a},
   blast(x,z){const y=solidY(x,z)+.06;addToken(++tokenSerial,0,1,new V(x,y,z),new V(),0,true);popToken(thrownTokens.get(tokenSerial))},
   look(v,from){state='paused';camera.position.copy(v).add(from);camera.lookAt(v);draw()}}
 })()`)
 await q("prefs.effects=2;setEffectsMode();for(const g of gear)g.g.visible=false")
 // Direct hit: everything comes off.
 const near=await q(`(()=>{
  const {check,list,spot,stand,blast}=gib
  const a=stand(2,spot.x,spot.z-3)
  gib.whole=a.webbing.geometry.index.count
  const t=performance.now();blast(spot.x+.4,spot.z-3.3);const ms=performance.now()-t
  check(a.hp===0&&a.fall,'killed');check((a.cut&30)===30,'all limbs '+a.cut)
  check(list().length>=4,'pieces '+list().length)
  check(a.webbing.geometry.index.count<gib.whole*.75,'body mesh cut')
  check(list().every(o=>o.root.children.length>1),'baked')
  check(a.clothFX.burn.value.x===1,'burned')
  const size=list().map(o=>{const b=new T.Box3().setFromObject(o.root).getSize(new V());return [o.part.name,+b.length().toFixed(2)]})
  check(size.every(s=>s[1]>.15&&s[1]<1.9),'sizes '+JSON.stringify(size))
  return {ms,cut:a.cut,size,tris:gib.whole/3,left:a.webbing.geometry.index.count/3}
 })()`)
 await p.waitForTimeout(330);await shot('Flying')
 await p.waitForFunction(()=>window.inspectWorld("gib.list().every(o=>!o.flight)&&!actors[2].fall"),null,{timeout:20000})
 const rest=await q(`(()=>{
  const {check,list}=gib,body=[...fieldObjects.values()].find(o=>o.type==='body')
  check(body&&body.cut>=30,'kept body stays cut')
  const gaps=list().map(o=>+(o.root.position.y-max(solidY(o.position.x,o.position.z),rockTop(o.root.position,o.root.position.y))).toFixed(3)) // pieces may rest on rocks
  check(gaps.every(g=>g>-.02&&g<.3),'on ground '+gaps)
  gib.body=body
  return {gaps,spread:list().map(o=>+dist({root:o.root},{root:{position:new V(gib.spot.x,0,gib.spot.z-3)}}).toFixed(1))}
 })()`)
 await q("gib.look(bodyCenter(gib.body),new V(.5,1.3,1.5))");await shot('Body')
 for(const [bit,label] of [[2,'Arm'],[8,'Leg'],[1,'Head']])
  if(await q(`(()=>{const o=gib.list().find(o=>o.part.bit===${bit});if(!o)return false;gib.look(o.root.position.clone(),new V(.25,.75,.8));return true})()`))await shot(label)
 await q("state='play'")
 // Pick a leg up with the real key, look at it, throw it, lift again, drop it.
 const key=async(k)=>{await q(`inputAction('${k}',true);inputAction('${k}',false)`)}
 const goTo=`(()=>{const o=gib.list().find(o=>o.part.bit===8);gib.o=o;const v=o.position;place(player,v.x,v.z+1.1);yaw=0;pitch=-.9;updatePlayer(.016);fieldPrompt();return [$('pickName').textContent,fieldFocus===o]})()`
 const prompt=await q(goTo)
 assert.deepEqual(prompt,['Pick up left leg',true])
 await key('KeyE');await q('pitch=-.1');await p.waitForFunction(()=>window.inspectWorld('!!carrying&&liftClock>.95'),null,{timeout:8000});await shot('Carry')
 assert.ok(await q('carrying===gib.o&&!rig.visible&&gib.o.owner===1'))
 const from=await q('player.root.position.toArray()')
 await key('Mouse0')
 assert.ok(await q('!carrying&&!!gib.o.flight&&gib.o.owner===0'))
 await p.waitForFunction(()=>window.inspectWorld('!gib.o.flight'),null,{timeout:15000})
 const thrown=await q(`hypot(gib.o.position.x-(${from[0]}),gib.o.position.z-(${from[2]}))`)
 assert.ok(thrown>2,'throw '+thrown)
 await q(goTo);await key('KeyE');await p.waitForFunction(()=>window.inspectWorld('!!carrying&&liftClock>.5'),null,{timeout:8000});await key('KeyX');await p.waitForFunction(()=>window.inspectWorld('!carrying&&!carrySettling.has(gib.o)'),null,{timeout:8000})
 const drop=await q("({held:!!carrying,gap:gib.o.root.position.y-solidY(gib.o.root.position.x,gib.o.root.position.z),scale:gib.o.root.scale.x,parent:gib.o.root.parent===scene})")
 assert.ok(!drop.held&&drop.parent&&drop.scale===1&&Math.abs(drop.gap)<.2,JSON.stringify(drop))
 // Burn one, hit the settled body again, change the effects setting, save and restore.
 const more=await q(`(()=>{
  const {check,list,blast,spot,stand}=gib
  const arm=list().find(o=>o.part.bit===2),n=list().length
  applyField({op:'lift',id:arm.id,x:0,z:0,side:1,at:fieldTime()});applyField({op:'burn',id:arm.id,x:0,z:0,side:1,at:fieldTime()})
  check(!carrying&&list().length===n-1,'burned piece')
  prefs.effects=0;setEffectsMode()
  const m=gibSkins(gib.body)[0];check(m.geometry===wholeGeometry(m),'Clean shows a whole body')
  prefs.effects=2;setEffectsMode();check(m.geometry!==wholeGeometry(m),'Graphic shows the cut again')
  const saved=JSON.parse(JSON.stringify(saveBody(gib.body)));discardObject(gib.body)
  const back=restoreBody(saved);check(back?.cut===saved.cut&&gibSkins(back)[0].geometry!==wholeGeometry(gibSkins(back)[0]),'saved body');gib.body=back
  // Respawn gives a complete soldier back.
  const a=stand(2,spot.x,spot.z-4)
  check(!a.cut&&a.webbing.geometry.index.count===gib.whole&&!a.skin.getObjectByName('canopy_stump')&&a.clothFX.burn.value.x===0,'respawn whole')
  // A shot body that a grenade reaches afterwards also comes apart.
  a.hp=20;damage(a,41,player,a.chest.getWorldPosition(new V()),null)
  for(let i=0;i<300&&a.fall.time<3.85;i++)poseFall(a,1/60)
  keepFallen(a);const whole=[...fieldObjects.values()].filter(o=>o.type==='body').at(-1)
  check(!whole.cut,'shot body whole');const c=list().length
  blast(whole.position.x+.3,whole.position.z);check(whole.cut>0&&list().length>c,'corpse torn')
  // Farther blast: fewer pieces. Out of range: none, but singed.
  const b=stand(3,spot.x-3,spot.z-1),d=stand(4,spot.x+3,spot.z-1)
  blast(b.root.position.x-4.6,b.root.position.z)
  const count=[1,2,4,8,16].filter(k=>b.cut&k).length
  return {far:{hp:b.hp,count},other:{hp:d.hp,cut:d.cut|0},pieces:list().length}
 })()`)
 // A crowd: the cost of one grenade among eight soldiers, and the piece cap.
 const crowd=await q(`(()=>{
  const {check,list,blast,spot,stand}=gib
  for(let i=5;i<13;i++)stand(i,spot.x-1.6+(i%4)*1,spot.z-4+Math.floor(i/4)*.8)
  const t=performance.now();blast(spot.x,spot.z-2.6);const ms=performance.now()-t
  check(actors.slice(5,13).filter(a=>a.cut).length>=6,'crowd')
  check(list().length<=gibLimit,'cap '+list().length)
  return {ms,pieces:list().length}
 })()`)
 await q(`place(player,gib.spot.x,gib.spot.z+1.5);yaw=0;pitch=-.2`);await p.waitForTimeout(450);await shot('Crowd')
 await p.waitForFunction(()=>window.inspectWorld('gib.list().every(o=>!o.flight)&&actors.every(a=>!a.fall)'),null,{timeout:30000});await shot('After')
 // Story uniforms: separate face, headgear and leg wraps, and shared cloth dyes.
 await q("WardrobeStory.prepare()");await p.waitForFunction(()=>window.inspectWorld("!!DATA.story"))
 const story=await q(`(async()=>{
  await WardrobeStory.prepare();await StoryCast.prepare()
  const {check,blast,spot,stand}=gib,a=actors[6]
  for(const o of [...fieldObjects.values()])if(['limb','body'].includes(o.type))discardObject(o)
  StoryCast.guard(a,0);stand(6,spot.x,spot.z-3);StoryCast.face(a,.016)
  const before=a.webbing.material.slice(),pick=chooseCut;chooseCut=()=>31
  try{blast(spot.x+.4,spot.z-3.3)}finally{chooseCut=pick}
  check(a.cut===31,'story cut '+a.cut)
  const head=gib.list().find(o=>o.part.bit===1),leg=gib.list().find(o=>o.part.bit===8)
  check(head&&head.root.children.length>2,'face leaves with the head');StoryCast.face(a,.016);check(!a.pacific.face.visible,'face gone from body')
  check(a.webbing.material.some((m,i)=>m!==before[i]),'uniform burned')
  const shirt=a.scorched.filter(s=>s.i===undefined&&!s.color);check(shirt.length>2&&shirt.every(s=>s.m.material===s.burnt),'shirt burned '+shirt.length);gib.shirt=shirt
  gib.head=head
  return {head:head.root.children.length,leg:leg.root.children.length,same:before.length}
 })()`)
 await p.waitForTimeout(250);await shot('Story')
 await p.waitForFunction(()=>window.inspectWorld('!gib.head.flight'),null,{timeout:15000})
 await q("gib.look(gib.head.root.position.clone(),new V(.2,.5,.55))");await shot('StoryHead')
 const healed=await q(`(()=>{state='play';const a=actors[6];gib.stand(6,gib.spot.x,gib.spot.z-3);StoryCast.face(a,.016)
  const slots=a.webbing.material,ok=gib.shirt.every(s=>s.m.material===s.mat)&&!a.cut&&a.pacific.face.visible&&!a.scorched
  StoryCast.release(a);return ok&&a.webbing.material.length===slots.length})()`)
 assert.ok(healed,'story soldier restored')
 await q("gib.blast(gib.spot.x+30,gib.spot.z);(()=>{const a=gib.stand(7,gib.spot.x,gib.spot.z-3);gib.blast(gib.spot.x+.4,gib.spot.z-3.3)})()")
 // A piece that lands on top of something solid settles there instead of hovering.
 const shelf=await q(`(()=>{
  const o=gib.list()[0],x=gib.spot.x,z=gib.spot.z-1,top=solidY(x,z)+1,post={x,z,r:.9,bottom:top-2,top}
  solids.push(post);applyToss(o,new V(x,top+1.2,z),new V(.2,0,0));let t=0
  while(o.flight&&t<10){stepLimb(o,1/60);t+=1/60}
  solids.splice(solids.indexOf(post),1)
  return {t,over:o.root.position.y-top}
 })()`)
 assert.ok(shelf.t<4&&shelf.over>0&&shelf.over<.4,JSON.stringify(shelf))
 const clear=await q("(()=>{resetRound();return {limbs:gib.list().length,cut:actors.filter(a=>a.cut).length}})()")
 assert.deepEqual(clear,{limbs:0,cut:0})
 console.log(JSON.stringify({near,rest,thrown,drop,more,crowd,story},null,1))
 assert.equal(errors.length,0,errors.join('\n'))
 fs.writeFileSync('Checks/gibs.json',JSON.stringify({near,rest,thrown,drop,more,crowd,errors},null,2))
}finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1})
