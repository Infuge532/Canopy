// Run after: node build.cjs --qa --out=Checks/Guns.html
// Optional: node guns-qa.cjs <html> <label>. Set PLAYWRIGHT to a module path if it is not installed here.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const html=process.argv[2]||'Checks/Guns.html',label=process.argv[3]||'after'
const r={label,errors:[]}
let peek=async()=>null
;(async()=>{
 const opts=process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}
 const browser=await chromium.launch({...opts,headless:true,args:['--use-angle=metal']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>r.errors.push(e.message.slice(0,200)))
  await page.goto(pathToFileURL(path.resolve(html)).href+'?classic',{timeout:200000})
  await page.waitForFunction(()=>document.getElementById('load').hidden&&typeof window.inspectWorld==='function',null,{timeout:200000})
  const run=code=>page.evaluate(c=>window.inspectWorld(c),code)
  peek=async()=>{await snap('fail');return run(`JSON.stringify({state,zoom,aim,weapon,propIndex,unarmed,swap,reload,pickupTime,swim:stride.swim,fall:!!collapse,carry:!!carrying,trav:!!traversal,roll:!!rolling,rest:!!restingAt,use:!!useFX,hp:player.hp,bear:!!bearGrip,p:player.root.position.toArray()})`)}
  const wait=code=>page.waitForFunction(c=>window.inspectWorld(c),code)
  const snap=n=>page.screenshot({path:'Checks/Guns-'+label+'-'+n+'.jpg',quality:90})
  await run(`(()=>{lobbyHide();patrols=false;state='play';$('menu').hidden=true;resetRound();$('hud').hidden=false;toastTime=0;prefs.immortal=true;overlay.visible=true;refreshWorld=true;for(let i=1;i<gunCards.length;i++)Arsenal.give(i,true)})()`)
  await wait("state==='play'&&!swap&&!!atlas")
  await page.waitForTimeout(2500)
  await run('forestBears.forEach(b=>{b.hp=0;b.root.visible=false})')
  // Real standing-eye to standing-chest sight lines at each range on this map.
  r.lanes=await run(`(()=>{const out={},dry=(x,z)=>stairY(x,z)>.35&&bank(x,z)>3&&!inVillage(x,z,4)&&!solids.some(o=>hypot(o.x-x,o.z-z)<o.r+.9)
   for(const D of [12,40,60,100])for(let i=0,n0=0;i<60000&&n0<40;i++){
    const x=Math.random()*180-90,z=Math.random()*180-90,q=Math.random()*TAU,X=x-sin(q)*D,Z=z-cos(q)*D
    if(abs(X)>95||abs(Z)>95||!dry(x,z)||!dry(X,Z))continue
    const o=new V(x,stairY(x,z)+1.6,z),t=new V(X,stairY(X,Z)+1.25,Z).sub(o),n=t.length(),d=t.normalize()
    if(obstacle(o,d,n)>=n-.4&&surfaceShot(o,d,n).distance>=n-.4){(out[D]??=[]).push({x,z,X,Z});n0++}}
   return out})()`)
  await page.mouse.move(640,360)
  // Warm up the muzzle light and effect shaders before timing anything.
  for(let k=0;k<3;k++){const n=await run('elapsed');await page.mouse.down();await page.waitForTimeout(200);await page.mouse.up();await page.waitForFunction(n=>window.inspectWorld('elapsed')>n+1,n)}
  await run('ammo=30')
  const cases=[]
  const good={}
  async function stage(d){
   for(const l of good[d]?[good[d]]:r.lanes[d]||[]){
   const at=await run(`(()=>{const l=${JSON.stringify(l)},a=actors[1]
    place(player,l.x,l.z);player.vel.setScalar(0)
    releaseRagdoll(a);place(a,l.X,l.Z);a.hp=100;a.generation=(a.generation||0)+1;a.target=null
    clearInterval(window.pin)
    const spot=a.root.position.clone();a.post=spot.clone();a.roving=false
    window.pin=setInterval(()=>{if(a.hp>0){a.root.position.copy(spot);a.vel.setScalar(0);a.think=1;a.target=null}},4)
    return {d:dist(a,player)}})()`)
   // Trees stream in around the player, so confirm the line once they have.
   await page.waitForTimeout(500)
   if(await run(`(()=>{const o=camera.position.clone(),t=actors[1].chest.getWorldPosition(new V()).sub(o),n=t.length(),d=t.normalize(),side=new V(-d.z,0,d.x)
    return [0,.12,-.12].every(k=>{const e=d.clone().addScaledVector(side,k/n).normalize();return surfaceShot(o,e,n).distance>=n-.5&&obstacle(o,e,n)>=n-.5})})()`)){good[d]=l;return at}
   }
  }
  async function aimAt(){ // close the gap between the reticle and the chest on screen, like a player would
   for(let k=0;k<14;k++){await run(`(()=>{const a=actors[1];if(!a.hp)return
     const t=a.chest.getWorldPosition(new V()).sub(camera.position),f=forward()
     const turn=Math.atan2(-t.x,-t.z)-Math.atan2(-f.x,-f.z)
     yaw+=Math.atan2(sin(turn),cos(turn));pitch+=Math.atan2(t.y,hypot(t.x,t.z))-Math.asin(f.y)})()`);await page.waitForTimeout(60)}
  }
  for(const [gun,key] of [['ar','2'],['smg','7'],['sniper','8']]){
   const idx={ar:0,smg:2,sniper:3}[gun]
   if(await run('propIndex')!==idx)await page.keyboard.press(key)
   await wait(`propIndex===${idx}&&swap===0`)
   await page.waitForTimeout(300);await snap(gun+'-hip')
   r[gun]={crosshair:await run(`(()=>{const e=$('crosshair');if(!e)return null;const b=e.getBoundingClientRect();return {shown:!e.hidden,x:b.left/innerWidth,y:b.top/innerHeight,opacity:e.style.opacity}})()`)}
   if(gun!=='sniper'){
    await run('ammo=propCapacity[propIndex]')
    const a=await run('[ammo,elapsed]');await page.mouse.down();await page.waitForTimeout(1100);const b=await run('[ammo,elapsed]');await page.mouse.up()
    r[gun].perSecond=+((a[0]-b[0])/(b[1]-a[1])).toFixed(1)
   }
   for(const d of [12,40,60,100]){
    const s=await stage(d);if(!s)continue;await page.mouse.down({button:'right'});await wait('zoom>.99');await page.waitForTimeout(500)
    await aimAt()
    const view=await run('({visible:actors[1].root.visible,fov:+camera.fov.toFixed(1),crosshair:$("crosshair")?!$("crosshair").hidden:null})')
    if(d===60||d===100)await snap(gun+'-scope'+d)
    await run('ammo=propCapacity[propIndex];fireWait=0')
    const before=await run('actors[1].hp')
    const ray=await run(`(()=>{const a=actors[1],o=camera.position.clone(),f=forward(),c=a.chest.getWorldPosition(new V()),t=c.clone().sub(o),n=t.length()
     const s=surfaceShot(o,f,160),h=clothRay(a,new T.Ray(o,f),160)
     return {err:+(f.angleTo(t)*n).toFixed(3),chest:+n.toFixed(1),wall:+s.distance.toFixed(1),kind:s.kind,body:h?+h.distance.toFixed(1):null,busy:[stride.block,stride.slide,fireWait,swap,reload,meleeFX?1:0].join()}})()`)
    await run('attack();shoot=false');await page.waitForTimeout(450)
    cases.push({gun,want:d,d:+s.d.toFixed(1),...view,ray,dealt:+(before-await run('actors[1].hp')).toFixed(1)})
    await page.mouse.up({button:'right'});await wait('zoom<.02');await page.waitForTimeout(900)
   }
  }
  r.cases=cases;delete r.lanes
  // Crosshair must leave when there is no gun out.
  if(await run("!!$('crosshair')")){
   await page.keyboard.press('1');await page.waitForTimeout(600);r.knife=await run("$('crosshair').hidden")
   await page.keyboard.press('2');await page.waitForTimeout(600);r.gunBack=await run("!$('crosshair').hidden")
   await run('prefs.cameraStyle=2;document.body.dataset.camera="2"');await page.waitForTimeout(400);await snap('bodycam')
   r.bodycam=await run("[$('crosshair').hidden,$('crosshair').style.left,$('crosshair').style.top]")
   await page.keyboard.press('Escape');await page.waitForTimeout(400);r.paused=await run("[state,$('crosshair').hidden]")
  }
  if(label==='after'){
   assert.deepEqual(r.errors,[])
   for(const c of cases.filter(c=>c.gun==='sniper'))assert(c.visible&&c.dealt>=100,JSON.stringify(c))
   assert(cases.filter(c=>c.gun==='sniper').length===4)
   assert(r.smg.perSecond>r.ar.perSecond*1.4)
   assert(r.knife&&r.gunBack&&r.paused[1]&&cases.every(c=>!c.crosshair))
   r.passed=true
  }
 }catch(e){r.state=await peek().catch(()=>null);r.failure=String(e.message).slice(0,600);process.exitCode=1}
 finally{await browser.close();fs.mkdirSync('Checks',{recursive:true});fs.writeFileSync('Checks/Guns-'+label+'.json',JSON.stringify(r,null,1));console.log(JSON.stringify(r,null,1).replace(/\n\s{3,}/g,' '))}
})()
