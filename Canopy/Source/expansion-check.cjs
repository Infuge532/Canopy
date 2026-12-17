const query=s=>p.evaluate(s=>window.inspectWorld(s),s)
const verify=require('node:assert/strict')
let errors=[]
p.on('pageerror',e=>errors.push(e.message))
await snap('screen')
for(let i=0;i<8;i++){
await p.locator('#entry').click()
verify.equal(await query('entrance'),(i+1)%8)}
await p.locator('#mode').click()
await p.locator('#start').click()
await p.waitForFunction(()=>window.inspectWorld('elapsed>.36'))
for(let name of ['camp-test','sites','journal']){
let suite=require('fs').readFileSync(name+'.cjs','utf8')
suite=suite.replace(/^await p.locator\('#mode'\).*$/m,'')
suite=suite.replace("await p.locator('#start').click()","")
await query("patrols=false;hideHUD=false;state='play';entrance="+(name==='camp-test'?2:0)+";resetRound()")
await eval('(async()=>{'+suite+'})()')
if(name==='camp-test')await query("patrols=false;resetRound()")
if(name==='sites'){
verify.equal(await query('actors.length'),18)
verify.equal(await query('gear.filter(o=>o.g.visible).length'),16)
}}
verify.deepEqual(errors,[])
console.log('Expansion checks finished')
