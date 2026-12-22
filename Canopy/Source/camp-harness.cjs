// Shared launcher for the camp, gun, crate and villager checks.
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),url=require('url')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
module.exports=async(html,fn,{w=960,h=540}={})=>{
 const browser=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu']})
 const errors=[]
 try{
  const p=await browser.newPage({viewport:{width:w,height:h}})
  p.on('pageerror',e=>{if(errors.length<4)console.log('PAGE',e.stack.slice(0,700));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){if(errors.length<4)console.log('CONSOLE',m.text().slice(0,900));errors.push(m.text().slice(0,200))}})
  await p.goto(url.pathToFileURL(path.resolve(html)).href+'?classic',{timeout:95000})
  await Promise.race([p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:120000}),new Promise((_,no)=>p.once('pageerror',e=>no(Error('did not boot: '+e.message))))])
  const q=s=>p.evaluate(x=>window.inspectWorld(x),s)
  // Stepped by hand so every check sees the same frames.
  await q(`window.kq={
   step(n=1,f=1/60){for(let i=0;i<n;i++){state='play';now+=f;tick(f);if(state!=='play')return;animateWorld(now);Skydive.render(f);if(typeof IsleLife!=='undefined')IsleLife.step(f);Dropzone.step(f);Economy.step(f);TownLife.step(f);TownLook.step(f);Gunsmith.step(f);Warcamps.step(f);Helidrop.step(f);if(typeof Crates!=='undefined')Crates.step(f);if(typeof Lodges!=='undefined'){Lodges.step(f);Lodges.light()}tickThroats(f);hands(f);state='paused'}},
   show(){state='play';hud();openForest();campusLighting();if(typeof Lodges!=='undefined')Lodges.light();updateGrowth();treeDetail();draw();drawCrosshair();state='paused'},
   live(f){state='play';const r=f();state='paused';return r}};0`)
  const shot=(name,o={})=>p.screenshot({path:'Checks/'+name+'.jpg',type:'jpeg',quality:88,...o})
  const start=async(mode='classic')=>{
   await q("startBasin('"+mode+"');patrols=false;requestPlay(true);prefs.immortal=true;prefs.effects=2;setEffectsMode();0")
   await p.waitForFunction(()=>window.inspectWorld("state==='play'&&elapsed>.3"),null,{timeout:40000})
   await q("state='paused';Skydive.reset&&0;forestBears.forEach(b=>{b.hp=0;b.root.visible=false});0")
  }
  await fn({p,q,shot,start,browser,errors})
 }finally{await browser.close()}
 return errors
}
