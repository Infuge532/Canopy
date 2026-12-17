const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
const b=await chromium.launch({channel:"chrome",headless:true})
try{
const p=await b.newPage({viewport:{width:960,height:540}})
p.on("pageerror",err=>console.log(err))
await p.goto(require("url").pathToFileURL(process.cwd()+"/../Canopy.html").href)
await p.waitForSelector("#load",{state:"hidden",timeout:50000})
await p.evaluate(()=>{document.querySelector("#view").requestPointerLock=()=>Promise.reject(new DOMException("Blocked","NotAllowedError"))})
for(let m of ["start","start","reset"]){
await p.click("#"+m)
await p.waitForSelector("#hud",{timeout:4000})
assert.equal(await p.locator("#menu").isVisible(),false)
await p.keyboard.press("i");await p.waitForSelector("#inventory",{timeout:4500})
await p.click("#backPlay");await p.waitForSelector("#hud",{timeout:4500})
await p.keyboard.down("ArrowRight");await p.waitForTimeout(140);await p.keyboard.up("ArrowRight")
await p.keyboard.press("Escape");await p.waitForSelector("#reset",{timeout:4000})
await p.click("#inventoryButton",{timeout:4500});await p.waitForSelector("#inventory",{timeout:4500})
await p.click("#bagBack");await p.waitForSelector("#reset",{timeout:4500})
console.log("passed",m,await p.locator("#eyebrow").textContent())
await p.evaluate(()=>document.querySelector("#view").requestPointerLock=undefined)
}
await p.evaluate(()=>delete document.querySelector("#view").requestPointerLock)
await p.click("#start");await p.waitForFunction(()=>document.pointerLockElement?.id==="view",null,{timeout:4000})
console.log("normal capture passed")
}finally{await b.close()}
})()

