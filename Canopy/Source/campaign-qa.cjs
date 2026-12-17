const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
require('./mission-qa.cjs')(async({p,q,snap,out})=>{
 await p.click('#chooseJapan')
 await p.click('#missionList button:enabled')
 await p.click('#missionSingle')
 await p.waitForFunction(()=>window.inspectWorld('Campaign.active'))
 console.log('after start',await q('[state,Campaign.current?.index,Campaign.saved("bamboo")]'))
 if(await q("Campaign.cinematic"))await q("Campaign.input('Space',false)")
 await snap('field')
 const a=await q(`(()=>{
 state='play';prefs.immortal=false
 let s=Campaign.current
 player.hp=71;ammo=13;guard=8;lastDamage=elapsed
 Campaign.enter(2)
 player.root.position.copy(s.point).add(new V(0,0,1))
 Campaign.save()
 const a=[...player.root.position.toArray(),player.hp,guard,ammo,s.index]
 showMenu('paused')
 return a})()`)
 await snap('pause')
 await q("Campaign.action('exit')")
 assert.equal(await q('TheatreWorld.active'),false)
 await p.waitForSelector('#missionContinue')
 await snap('resume')
 await p.click('#missionContinue')
 const b=await q("(()=>{state='paused';return [...player.root.position.toArray(),player.hp,guard,ammo,Campaign.current.index]})()")
 console.log('restore',a,b)
 assert(a.every((v,i)=>Math.abs(v-b[i])<.12))
 const t=await q(`(()=>{state='play';const s=Campaign.current
 Campaign.input('KeyE',false)
 const i=s.index
 showMenu('paused')
 Campaign.action('checkpoint')
 const j=s.index
 showMenu('paused')
 Campaign.action('exit')
 return [i,j,state,TheatreWorld.active,Theatre.selected()?.id]
 })()`)
 assert.deepEqual(t,[3,2,'menu',false,'bamboo'])
 fs.writeFileSync(path.join(out,'checkpoint.json'), JSON.stringify({a,b,t},null,2))
})
