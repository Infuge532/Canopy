const inspect=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
await p.locator('#mode').click();await p.locator('#start').click()
console.log('travel',await inspect(`(()=>{let trips=[];for(let [x,z,dx,dz] of [[-16,-13,0,-1],[0,24,0,1],[25,0,1,0],[-25,0,-1,0],[0,51,0,1]]){place(player,x,z);player.vel.set(dx*4,0,dz*4);for(let i=0;i<120;i++)moveActor(player,.02);trips.push(player.root.position.toArray().map(v=>+v.toFixed(2)))}return trips})()`))
for(let [x,z,name] of [[-16,-23,'north'],[1,76,'downriver'],[84,3,'east'],[-8.15,15.7,'home']]){
console.log(name,await inspect(`place(player,${x},${z});yaw=0;pitch=-.14;updatePlayer(0);for(let i=0;i<21;i++)openForest();[solids.length,regions.size,catalog.plants.length,player.root.position.toArray()]`))
await p.waitForTimeout(510);await snap(name)}
