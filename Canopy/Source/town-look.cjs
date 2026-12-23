// Stills of both villages and everyone in them, by eye.
// node build.cjs --out=Checks/Town.html --qa && node town-look.cjs [view,view] ; TAG=before TIME=.2 FILE=Checks/Town.html
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
// [village, across, height, along, look across, look height, look along], metres from the square.
const VIEWS={
 main:[0,-28,1.7,-4.5,0,2.2,-7],square:[0,3,1.7,10.5,-4,2.2,-5],inn:[0,1,1.7,-4,4.3,2.4,-14],bakery:[0,-13,1.7,-6,-13.8,1.6,1],store:[0,-19,1.7,-6,-21,1.6,1],
 temple:[0,20,1.7,-9,21.6,3,3],forge:[0,13,1.7,-6.5,14.6,1.6,1.5],hall:[0,-5,1.7,-4,-6,2,-14],back:[0,-3,1.7,18.5,-4.4,2,25],herbs:[0,-27,1.7,9,-20,1.6,9.6],air:[0,-30,18,30,0,0,0],
 lane:[1,2.6,1.7,30,1,2.4,0],plaza:[1,1,1.7,10,6,2,-6],tea:[1,1,1.7,12.5,-7,2.4,11.6],noodles:[1,1.5,1.7,-13,-5.2,1.8,-14.3],shrine:[1,20,1.7,-9,20.5,2.2,-23],kiln:[1,-14,1.7,5,-21.6,1.5,-.6],dye:[1,19,1.7,-10,25,1.5,-8],air2:[1,30,18,30,0,0,0],
 shopin:[0,-15.6,1.6,1.4,-12,1.2,.8],innin:[0,2.6,1.6,-12.6,6,1.2,-17]}
;(async()=>{
const [only]=process.argv.slice(2),tag=process.env.TAG||'town',file=process.env.FILE||'Checks/Town.html',W=+(process.env.W||1440),H=+(process.env.H||810)
const browser=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu']}),errors=[]
try{
 const p=await browser.newPage({viewport:{width:W,height:H}})
 let broke;const failed=new Promise((_,r)=>broke=r);failed.catch(()=>{});p.on('pageerror',e=>{errors.push(e.stack.slice(0,500));broke(e)});p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,700));if(/Error:/.test(m.text()))broke(Error('page'))}})
 await p.goto(require('url').pathToFileURL(path.resolve(file)).href+'?classic',{timeout:95000})
 try{await Promise.race([failed,p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:60000})])}catch(e){console.log(errors);throw e}
 const q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 await q("patrols=false;$('lobby').hidden=true;requestPlay(true);prefs.immortal=true;Object.assign(prefs,profiles.ultra);prefs.scale=1440;applySettings(false);0")
 await p.waitForFunction(()=>window.inspectWorld("state==='play'&&elapsed>.5"),null,{timeout:30000})
 await q("if(Skydive.cinema||Skydive.air)Skydive.reset();0")
 await q("(()=>{const r=renderer.render.bind(renderer);renderer.render=(s,c)=>{if(c===camera&&window.eyeFix)window.eyeFix();r(s,c)};const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}#view{visibility:visible!important}';document.head.append(st)})();0")
 if(process.env.TIME)await q(`{const f=setBasinLight;setBasinLight=()=>f(${process.env.TIME});f(${process.env.TIME});if(${process.env.TIME}>.5)Economy.night=()=>true}0`)
 const shot=n=>p.screenshot({path:`Checks/${tag}-${n}.jpg`,type:'jpeg',quality:88})
 if(process.env.EVAL)console.log('eval',await q(process.env.EVAL))
 const people=(only||'').startsWith('folk')
 if(!people)for(const [n,v] of Object.entries(VIEWS)){
  if(only&&!only.split(',').includes(n))continue
  const [t,a,h,b,x,y,z]=v
  await q(`(()=>{const v=villages[${t}],g=v.h;place(player,v.x+${a},v.z+${b});lastCell='';for(let i=0;i<40;i++)openForest();updateGrowth();window.eyeFix=()=>{player.root.visible=false;camera.position.set(v.x+${a},g+${h}-.18,v.z+${b});camera.lookAt(v.x+${x},g+${y},v.z+${z});camera.fov=${process.env.FOV||72};camera.updateProjectionMatrix();camera.updateMatrixWorld(true);overlay.visible=false}})();0`)
  await p.waitForTimeout(1400);await shot(n)
 }
 else for(let id=0;id<10;id++){
  const [,which,mode]=only.split(':');if(which&&!which.split(',').includes(String(id)))continue
  const near=mode==='face',back=mode==='back',d=near?.62:2.3,h=near?1.6:1.05
  await q(`(()=>{const r=villagers[${id}],s=r.root.scale.y*r.size;window.pin=r;const o=r.path[0].clone();place(player,o.x+3,o.z+3);lastCell='';for(let i=0;i<30;i++)openForest();r.pause=${mode==='walk'?0:99};${mode==='bow'?"setTimeout(()=>{r.greeting=2.4;r.cool=30;r.mode='daily'},900);":''}r.root.position.copy(o);const a=r.root.rotation.y;window.eyeFix=()=>{player.root.visible=false;const p=r.root.position,y=r.root.rotation.y,k=${near?.35:back?3.6:.45},f=new V(-Math.sin(y+k),0,-Math.cos(y+k));camera.position.copy(p).addScaledVector(f,${d});camera.position.y=p.y+${h}*r.size;camera.lookAt(p.x,p.y+${near?1.58:.92}*r.size,p.z);camera.fov=${near?34:50};camera.updateProjectionMatrix();camera.updateMatrixWorld(true);overlay.visible=false}})();0`)
  await p.waitForTimeout(mode==='bow'?1900:1500);await shot('p'+id+(near?'f':mode?mode[0]+mode[1]:''))
 }
 console.log('errors',errors.slice(0,5))
}catch(e){console.error(String(e.stack).slice(0,900),errors.slice(0,3));process.exitCode=1}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,3000))]);process.exit(process.exitCode||0)}
})()
