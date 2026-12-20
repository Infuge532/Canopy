// Looting bodies in the running game: unpaused, real aim, real E key.
// node loot-qa.cjs   (needs Checks/Arena.html, a --qa build)
const assert=require('node:assert/strict'),fs=require('fs'),failed=[]
const check=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){failed.push(n);console.log('FAIL '+n+'  '+String(e.message).slice(0,300))}}
const setup=fs.readFileSync('legend-qa.cjs','utf8').split('\n').slice(7,33).join('\n')
require('./camp-harness.cjs')(process.argv[2]||'Checks/Arena.html',async({q,p,shot,start,errors})=>{
 await start();await eval('(async()=>{'+setup+'\n})()')
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`)),until=async s=>{try{await p.waitForFunction(x=>!!window.inspectWorld(x),s,{timeout:8000});return true}catch{return false}}
 for(const [gun,label,settle] of [[0,'Search body',260],[0,'Search body',25],[13,'Take Eclipse loot',260],[11,'Search body',260],[32,'Search body',260]]){
  const name='gun '+gun+(settle<100?', body just fallen':', body at rest')
  await q(`Arsenal.give(${gun},true);window.X=actors[1];kill(X,${gun},5);kq.step(${settle});0`)
  // Stand by the body, look at it and let the game run by itself.
  await q("window.spotOf=()=>kept(X)?.position||X.chest.getWorldPosition(new V());window.look2=()=>{const c=spotOf();place(player,c.x+sin(cq.yaw)*1.5,c.z+cos(cq.yaw)*1.5);updatePlayer(0);cq.aimAt(c)};state='play';look2();0")
  const seen=await until(`cq.aimAt(spotOf()),$('pickName').textContent==='${label}'&&!$('pick').hidden`)
  check(name+': offers "'+label+'"',()=>assert.ok(seen));if(!seen)console.log('     ',await q("JSON.stringify([state,$('pickName').textContent,$('pick').hidden,!!X.fall,!!kept(X),Economy.inspect?.()])"))
  const was=await j('Economy.cash');if(gun===13)await shot('loot-prompt')
  await p.keyboard.press('KeyE');const paid=await until('Economy.cash>'+was);check(name+': E pays',()=>assert.ok(paid))
  const carry=await until("cq.aimAt(spotOf()),!/Search|loot/.test($('pickName').textContent)||$('pick').hidden");check(name+': pays only once',()=>assert.ok(carry))
  await q("state='paused';0")
 }
 check('no errors',()=>assert.deepEqual(errors,[]))
}).then(()=>process.exit(failed.length?1:0)).catch(e=>{console.error(e);process.exit(1)})
