const inspect=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
await p.locator('#mode').click();await p.locator('#entry').click();await p.locator('#entry').click()
await p.locator('#start').click()
await p.waitForFunction(()=>window.inspectWorld('elapsed>1'))
console.log(await inspect('[actors.length,structures.length,gear.length,player.root.position.toArray()]'))
await inspect('toastTime=0;overlay.visible=false;hideHUD=true;$("hud").hidden=true;pitch=-.18')
for(let [n,x,z,a,b] of [['station',-17,16.6,0,-.065],['quarters',-17,11.5,.14,-.115],['block',-17,-3.37,0,-.147],['cut',-26,6.17,.28,-.148],['eastcut',25,12.4,0,-.34]]){
await inspect('place(player,'+(n.includes("cut")?'cutX(ditches['+(x>0?1:0)+'],'+z+')':x)+','+z+');pitch='+b+';yaw='+a+';updatePlayer(.03)')
await p.waitForTimeout(321);await snap(n)}
console.log(await inspect(`camps.map(c=>{place(player,c.x,c.z+5.5);yaw=0;keys.add('KeyW');for(let j=0;j<62;j++)updatePlayer(.022);keys.clear();return [c.name,player.root.position.z-c.z]})`))
console.log(await inspect('patrols=true;resetRound();[actors.filter(a=>a.hp>0).length,gear.length]'))
