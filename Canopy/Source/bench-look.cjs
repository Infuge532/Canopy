// Pictures of the Loadout screen at several window sizes, to look at.
// node build.cjs --out=Checks/Bench.html --qa && node bench-look.cjs [name]
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),url=require('url')
const tag=process.argv[2]||'bench',local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
const SIZES=[[1920,1080],[1440,900],[1280,720],[2560,1080],[960,600]]
async function look(p,tag,sizes=SIZES){
 const q=s=>p.evaluate(x=>window.inspectWorld(x),s),shot=async n=>{await p.waitForTimeout(350);await p.screenshot({path:'Checks/'+tag+'-'+n+'.jpg',type:'jpeg',quality:88})}
 // In by the real button, so nothing underneath is still listening for keys.
 if(await q("$('pvpRoom').hidden")){if(await q("$('frontBar').hidden"))await q("$('theatre').querySelectorAll('.th-card')[2].click();0");await p.waitForTimeout(400);await p.locator('#fbLoadout').click()};await p.waitForTimeout(700)
 for(const [w,h] of sizes){
  await p.setViewportSize({width:w,height:h});await shot(w)
  if(w!==1440&&w!==960)continue
  await p.keyboard.press('f');await p.waitForTimeout(1100);await shot(w+'-apart')
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(900);await shot(w+'-parts');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(700)
  await p.keyboard.press('c');await p.waitForTimeout(700);await shot(w+'-rack');await p.keyboard.press('Escape')
 }
}
async function boot(browser,html='Checks/Bench.html'){
 const p=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await p.goto(url.pathToFileURL(path.resolve(html)).href,{timeout:60000})
 await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:60000})
 return {p,errors}
}
const launch=(args=[])=>chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu',...args]})
module.exports={look,boot,launch,SIZES}
if(require.main===module)(async()=>{
 const browser=await launch()
 try{const {p,errors}=await boot(browser);await look(p,tag);console.log('errors',JSON.stringify(errors));process.exitCode=errors.length?1:0}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
