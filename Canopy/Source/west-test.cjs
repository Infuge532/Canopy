const inspect=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
await p.locator('#mode').click();await p.locator('#start').click()
let result=await inspect(`(()=>{let results=[]
for(let i=-10;i<=10;i+=2){
place(player,-23,i)
player.vel.set(-5,0,0)
for(let j=0;j<185;j++)moveActor(player,.02)
results.push([i,+player.root.position.x.toFixed(1)])}
let [lane]=results.sort((a,b)=>a[1]-b[1])[0]
place(player,-23,lane);yaw=PI/2;pitch=-.112;keys.add("KeyW")
for(let i=0;i<240;i++){updatePlayer(.02);if(i%12===0)openForest()}
keys.clear()
return [player.root.position.toArray(),results]})()`)
console.log('west continuous',result)
await p.waitForTimeout(470);await snap('west')
require('node:assert/strict')(result[0][0]<-26.4)
