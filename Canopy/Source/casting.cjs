let fs=require('fs')
let engine=fs.readFileSync('../Canopy.html','utf8').split('<script type="module">')[1].split('const GROVE=')[0]
let input=['field','rig','redfox'].map(n=>fs.readFileSync('cast/'+n+'.glb').toString('base64'))
fs.writeFileSync('Checks/studio.html','<body style="margin:0"><script type="module">'+engine+'\nconst input='+JSON.stringify(input)+';\n'+fs.readFileSync('studio.js','utf8')+'</script>')
const {chromium}=require('playwright')
;(async()=>{
let br=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{let p=await br.newPage({viewport:{width:1300,height:700}});p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log(e.stack));await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/studio.html').href)
await p.waitForSelector('canvas',{timeout:14000});await p.waitForTimeout(600)
await p.screenshot({path:'Checks/studio.jpg'})}finally{await br.close()}})()
