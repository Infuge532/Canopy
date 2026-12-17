const {chromium}=require('playwright')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
let p=await browser.newPage({viewport:{width:1366,height:768}})
p.on('pageerror',e=>console.log(e.stack));p.on('console',m=>console.log(m.text().slice(0,1600)))
await p.goto(require('url').pathToFileURL(process.cwd()+'/../Canopy.html').href,{timeout:60000})
await p.waitForSelector('#load',{state:'hidden',timeout:40000})
const snap=async name=>p.screenshot({path:name+'.jpg',quality:91,timeout:60000})
await snap('screen')
if(process.argv[2])await eval('(async()=>{'+require('fs').readFileSync(process.argv[2],'utf8')+'})()')
}finally{await browser.close()}
})()
