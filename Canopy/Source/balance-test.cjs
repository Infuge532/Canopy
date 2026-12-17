const inspect=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
const assert=require('node:assert/strict')
await p.locator('#mode').click();await p.locator('#start').click()
const result=await inspect(`(()=>{
let support=[],counts={},high={},fail=[],seen=new Set(),mat=new T.Matrix4()
function check(kind,x,y,z,base=skinY(x,z)){
let diff=y-base
counts[kind]=(counts[kind]||0)+1;high[kind]=Math.max(high[kind]??-Infinity,diff)
if((!Number.isFinite(diff)||diff>.017)&&fail.length<12)fail.push([kind,x,y,z,diff])}
for(let {g,kind} of gear){
g.updateMatrixWorld(true)
let box=new T.Box3()
g.traverse(o=>{if(o.isMesh)box.expandByObject(o,true)})
let {x,z}=g.position
let ray=new T.Raycaster(new V(x,box.min.y+.08,z),new V(0,-1,0),0,1)
let mesh=ray.intersectObjects(structures.filter(o=>!o.isInstancedMesh&&o.parent!==scene),false)[0]
support.push([kind,+(box.min.y-(mesh?.point.y??solidY(x,z))).toFixed(4)])}
for(let m of scene.children){
let kind=m.userData.floor
if(!m.isInstancedMesh||!['leaf','ground','moss','stick','shrub','broad','palm','litter'].includes(kind))continue
for(let i=0;i<m.instanceMatrix.count;i++){
m.getMatrixAt(i,mat)
let [x,y,z]=mat.elements.slice(12,15)
check(kind,x,y,z,kind==='leaf'||kind==='litter'?solidY(x,z):skinY(x,z))}}
for(let {obj:m} of grassPatches)for(let i=0;i<m.instanceMatrix.count;i++){
m.getMatrixAt(i,mat)
let [x,y,z]=mat.elements.slice(12,15)
check('blades',x,y,z)}
for(let [X,Z] of [[0,0],[-58,-58],[0,-68],[58,-58],[68,0],[58,58],[0,68],[-58,58],[-68,0],[0,0]]){
place(player,X,Z)
for(let i=0;i<21;i++)openForest()
for(let [id,t] of regions)if(!seen.has(id)){
seen.add(id)
for(let m of t.root.children)if(m.isInstancedMesh){
for(let i=0;i<m.instanceMatrix.count;i++){
m.getMatrixAt(i,mat)
let [x,y,z]=mat.elements.slice(12,15)
check(m.userData.kind,x+t.cx,y,z+t.cz)}}}}
return {support,counts,high,fail,tiles:seen.size}})()`)
console.log(JSON.stringify(result))
await inspect('resetRound();lastDamage=now+10;player.hp=50;storeItem("aid");storeItem("water");storeItem("water");storeItem("chart");storeItem("chart");storeItem("armor");storeItem("armor");guard=9')
await p.keyboard.press('i')
await p.waitForSelector('#inventory')
for(let i=0;i<4;i++)await p.locator('.kitRow button').nth(i).click({timeout:4000})
console.log('used',await inspect('[stock,guard,intel,boost,player.hp]'))
assert.equal(await inspect('player.hp>=95&&player.hp<100&&guard===60&&intel>120&&boost>75&&Object.values(stock).every(n=>n===0)'),true)
await p.locator('#backPlay').click()
await inspect('resetRound();place(player,-8.6,15.2);yaw=0;pitch=-.85;updatePlayer(.02);stainAt(-8.6,13.68,.6,1);growPools(1.6)')
await p.waitForTimeout(300);await snap('test-surface')
assert.equal(await inspect('stainPixels.some(n=>n>0)'),true)
await inspect('resetRound()')
assert.equal(await inspect('stainPixels.some(n=>n>0)'),false)
assert.equal(result.fail.length,0)
assert.ok(result.support.every(t=>Math.abs(t[1])<.01))
