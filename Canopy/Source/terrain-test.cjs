const inspect=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
await p.locator('#mode').click();await p.locator('#start').click()
await p.keyboard.press('h')
await inspect('place(player,-14,16.3);yaw=1.21;pitch=-.5;updatePlayer(.02)')
await p.waitForTimeout(400);await snap('blades')
await inspect('place(player,river(11),11);yaw=0;pitch=-.56;updatePlayer(.03);splash(river(11),9.4,1.3)')
await p.waitForTimeout(125);await snap('ford')
console.log('joint checks',await inspect(`let maxHip=0,maxChest=0
patrols=true
for(let n=0;n<5;n++){
resetRound()
for(let a of actors.slice(1)){damage(a,100,player,eye(a))
for(let j=0;j<86;j++)poseFall(a,1/36)
let p=a.fall.nodes.Hips.p,c=a.fall.nodes.Neck.p
maxHip=max(maxHip,p.y-stairY(p.x,p.z));maxChest=max(maxChest,c.y-stairY(c.x,c.z))
}}
place(player,templeX,10.85);yaw=0;pitch=-.32;updatePlayer(.02);[maxHip,maxChest]`))
await p.waitForTimeout(450);await snap('rest')
console.log('motion checks',await inspect('resetRound();keys.add("KeyW");keys.add("ShiftLeft");for(let j=0;j<38;j++)updatePlayer(.02);let s=runWeight;up=4.6;jump=.01;let peak=0;for(let j=0;j<43;j++){updatePlayer(.02);peak=max(peak,jump)};keys.clear();[s,peak,landing]'))
