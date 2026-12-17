const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
let name=process.argv[2]||'After',b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1280,height:720}})
p.on('pageerror',e=>console.log(e.stack.slice(0,370)));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,350))})
let time=Date.now()
await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+name+'.html').href,{timeout:80000})
await p.waitForSelector('#load',{state:'hidden',timeout:60000})
let boot=Date.now()-time
let snap=async label=>p.screenshot({path:'Checks/'+name+'-'+label+'.jpg',quality:86})
await p.waitForTimeout(770);await snap('lobby')
let q=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
await q("startBasin('classic');patrols=false;requestPlay(true);prefs.cap=0;refreshWorld=true")
await p.waitForTimeout(1800)
await snap('trail')
const stats=await q(`new Promise(resolve=>{
let ts=[],ms=[],calls=[],tri=[],old=draw,render=renderer.render.bind(renderer),count=0,sum=0
renderer.render=(...a)=>{let r=render(...a);count+=renderer.info.render.calls;sum+=renderer.info.render.triangles;return r}
draw=()=>{let t=performance.now();count=sum=0;old();ms.push(performance.now()-t);ts.push(t);calls.push(count);tri.push(sum)
if(ts.length===100){
draw=old;renderer.render=render
let intervals=ts.slice(1).map((v,i)=>v-ts[i]).sort((a,b)=>a-b)
let mean=a=>Math.round(a.reduce((s,x)=>s+x)/a.length)
resolve({fps:+(99000/(ts[99]-ts[0])).toFixed(2),median:intervals[49],p95:intervals[94],submissionMS:mean(ms),calls:mean(calls),triangles:mean(tri),textures:renderer.info.memory.textures,geometry:renderer.info.memory.geometries,cap:prefs.cap,scale:prefs.scale,renderer:renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})}}})`)
console.log(name,boot,stats);fs.writeFileSync('Checks/'+name+'.json',JSON.stringify({boot,...stats},null,2))
await q("pitch=-1.43;updatePlayer(.01)");await p.waitForTimeout(330);await snap('body')
}finally{await b.close()}})()
