const inspect=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
const assert=require('node:assert/strict')
await p.locator('#mode').click();await p.locator('#start').click()
await p.waitForFunction(()=>window.inspectWorld('elapsed>.5'))
await p.keyboard.down('g');await p.waitForTimeout(300);await snap('overview');await p.keyboard.up('g')
let tests=await inspect(`gear.map(o=>{let u=o.g.position,v=player.root.position
for(let i=0;i<12;i++){
let X=u.x+1.01*sin(i*PI/6),Z=u.z+1.01*cos(i*PI/6),Y=stairY(X,Z)
let [x,z]=wallSlide(X,Y,Z,.226,1.64)
if(hypot(x-X,z-Z)>.12)continue
place(player,x,z);camera.position.set(x,Y+1.57,z);camera.lookAt(u);camera.updateMatrixWorld(true);supplies(.02)
if(nearItem===o){takeItem();return o.kind}}
return [o.kind,'no reach',u.toArray()]})`)
console.log(tests)
console.log(await inspect('player.hp=35;useAid();[guard,dressings,boost,intel,player.hp]'))
console.log('cells',await inspect(`camps.filter(c=>c.kind==='cells').flatMap(c=>[-1,1].map(s=>{place(player,c.x+s*.657,c.z+2.34);yaw=0;keys.add('KeyW');for(let j=0;j<54;j++)updatePlayer(.022);keys.clear();return [c.name,player.root.position.z-c.z]}))`))
console.log('ray ms',await inspect('let t=performance.now();for(let j=0;j<30;j++)surfaceShot(camera.position,new V(sin(j),-.18,cos(j)).normalize(),68);(performance.now()-t)/30'))
await inspect('patrols=true;entrance=0;resetRound()')
await p.waitForTimeout(700);await snap('battle')
console.log('fps',await p.evaluate(async()=>{let t=performance.now();for(let i=0;i<50;i++)await new Promise(requestAnimationFrame);return 50000/(performance.now()-t)}))
await inspect("state='play';entrance=3;patrols=false;resetRound();updatePlayer(.01)")
await p.waitForTimeout(550);await snap('trench-entry')
