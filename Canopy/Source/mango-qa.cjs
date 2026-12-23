// Mission 3 in the real game. node build.cjs --out=Checks/Mango.html --qa && node mango-qa.cjs [shots|play|all]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
const errors=[],report={}
module.exports=async(run,size={width:1280,height:720})=>{
 const browser=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu','--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await browser.newPage({viewport:size})
  p.on('pageerror',e=>{if(errors.length<6)console.log('PAGE',e.stack.slice(0,700));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){if(errors.length<6)console.log('CONSOLE',m.text().slice(0,400));errors.push(m.text().slice(0,200))}})
  await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/Mango.html').href+'?classic',{timeout:95000})
  await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})
  const q=s=>p.evaluate(x=>window.inspectWorld(x),s)
  const until=(s,t=60000)=>p.waitForFunction(x=>window.inspectWorld(x),s,{timeout:t,polling:100})
  const snap=n=>p.screenshot({path:'Checks/mango-'+n+'.jpg',type:'jpeg',quality:86})
  const frames=n=>p.evaluate(n=>new Promise(ok=>{const f=()=>n--?requestAnimationFrame(f):ok();f()}),n)
  // Several views on one sheet, so a whole route can be checked at a glance.
  const sheet=async(name,shots,cols=3,w=640)=>{
   const out=[]
   for(const [label,code,n=14] of shots){if(code)await q(code+';0');await frames(n);out.push([label,(await p.screenshot({type:'jpeg',quality:84})).toString('base64')])}
   const h=w*size.height/size.width,s=await browser.newPage({viewport:{width:cols*w,height:Math.ceil(out.length/cols)*h}})
   await s.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat('+cols+','+w+'px);font:bold 16px sans-serif">'+out.map(([l,b])=>'<div style="position:relative"><img width='+w+' height='+h+' src="data:image/jpeg;base64,'+b+'"><b style="position:absolute;left:8px;bottom:8px;color:#ff0;background:#000a">'+l+'</b></div>').join(''))
   await s.screenshot({path:'Checks/mango-'+name+'.jpg',type:'jpeg',quality:86});await s.close()
  }
  const start=async(mode='restart')=>{await q("$('lobby').hidden=true;Campaign.start({mission:DATA.missions.find(m=>m.id===(window.missionId||'mango')),difficulty:1,mode:'"+mode+"'});0");await until("state==='play'")}
  await run({p,q,until,frames,sheet,snap,start,report,errors})
 }finally{await Promise.race([browser.close(),new Promise(ok=>setTimeout(ok,4000))])}
 // Closing Chrome can hang when two checks run at once. The result is already in.
 setTimeout(()=>process.exit(process.exitCode||0),300)
 return errors
}
