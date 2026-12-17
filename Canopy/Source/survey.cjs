const inspect=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
const sharp=require('sharp')
let views=[]
await p.setViewportSize({width:896,height:504})
await p.locator('#mode').click();await p.locator('#start').click()
await p.keyboard.press('h')
for(let [x,z,y,ang] of [[-8.15,15.7,.04,.09],[-4,11,-.32,.04],[9,13,1.15,0],[14,1,2.5,.06],[-16,9,2.62,-.04],[-17,-4,-1.55,.06],[5,-8,.95,.11],[-4,-10,2.37,-.08],[2,20,2.68,.05],[13,-11,-2.89,.06],[-21,-1,1.42,.16],[-3,4,-1.95,.06]]){
let pos=await inspect('place(player,'+x+','+z+');yaw='+y+';pitch='+ang+';for(let i=0;i<10;i++)updatePlayer(.023);player.root.position.toArray()')
await p.waitForTimeout(210)
let shot=await p.screenshot({type:'jpeg',quality:90})
let index=views.length
views.push({input:await sharp(shot).resize(448,252).toBuffer(),left:index%3*448,top:Math.floor(index/3)*252})
}
await sharp({create:{width:1344,height:1008,channels:3,background:'black'}}).composite(views).jpeg({quality:90}).toFile(process.argv[3]+'.jpg')
