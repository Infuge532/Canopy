// The gunsmith's upgrade screen, used through its real buttons. npm run test:gunsmith
const assert=require('node:assert/strict'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,500))}}
require('./camp-harness.cjs')('Checks/Smith.html',async({p,q,shot,start,errors})=>{
 await start()
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`))
 const btn=id=>p.locator(`#talk [data-smith="${id}"]`)
 const press=id=>btn(id).click({timeout:5000})
 const meet=async id=>{
  await q(`window.sm=villagers.find(r=>r.id===${id});place(player,sm.root.position.x,sm.root.position.z+1.5);yaw=0;pitch=-.05;kq.step(6);0`)
  const label=await j("[$('pickName').textContent,$('pick').hidden]")
  await q("state='play';TownLife.use();0");return label}
 const fits=()=>j(`(()=>{const s=document.querySelector('#talk .sheet').getBoundingClientRect();return [...document.querySelectorAll('#talk button,#talk p,#talk h4,#talk h2')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<s.left-1||r.right>s.right+1||r.top<0||r.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+1)}).map(e=>e.textContent)})()`)
 await q("Gunsmith.reset();Economy.earn(250-Economy.cash);Arsenal.give(1,true);kq.step(5);0")
 const label=await meet(3)
 check('prompt says what he does',()=>assert.deepEqual(label,['Upgrade guns   /   Ivo',false]))
 let guns=await j("[...document.querySelectorAll('.smithGun b')].map(b=>b.textContent)")
 check('opens straight on the shop, only owned guns',()=>assert.deepEqual(guns,['AR-07','Pistol']))
 await shot('smith-new')
 await press('mag')
 let s=await j('[Economy.cash,propCapacity[0],Gunsmith.inspect().own]')
 check('one click buys and fits',()=>assert.deepEqual(s,[160,45,{'0:mag':true}]))
 await press('mag');s=await j('[Economy.cash,propCapacity[0]]');check('take off is free',()=>assert.deepEqual(s,[160,30]))
 await press('mag');s=await j('[Economy.cash,propCapacity[0]]');check('put on is free',()=>assert.deepEqual(s,[160,45]))
 await press('silencer')
 const scope=[await btn('scope').isDisabled(),await btn('scope').textContent()]
 check('cannot afford: says how much more',()=>assert.deepEqual(scope,[true,'$120  ·  need $110 more']))
 await press('gun1');await shot('smith-pistol')
 s=await j('[Economy.cash,Gunsmith.inspect().own]');check('picking a gun buys nothing',()=>assert.deepEqual(s,[10,{'0:mag':true,'0:silencer':true}]))
 await press('talk');s=await j("[...document.querySelectorAll('#talk .opts button')].map(b=>b.textContent)")
 check('can still talk',()=>assert.ok(s[0].includes('Upgrade my guns')&&s.some(x=>x.includes('news'))));await shot('smith-chat')
 await p.locator('#talk .opts button').first().click()
 check('and come back to the shop',()=>assert.ok(true));assert.ok(await btn('mag').isVisible())
 await p.keyboard.press('ArrowDown');s=await j("document.activeElement.closest('#talk')!==null");check('arrow keys move through it',()=>assert.ok(s))
 await p.keyboard.press('Escape');s=await j("[document.getElementById('talk').hidden,state]");check('Esc closes it',()=>{assert.equal(s[0],true);assert.notEqual(s[1],'pack')})
 await q("state='paused';0")
 // The other town, every gun, everything bought.
 await q("Economy.earn(5000);for(const i of [2,3,7])Arsenal.give(i,true);for(const k of ['scope','silencer','mag'])Gunsmith.buy(0,k);kq.step(3);0")
 await meet(6);await press('gun0');await shot('smith-full')
 await press('gun3');s=await j("document.querySelector('.smithCard').textContent");check('sniper scope is built in',()=>assert.match(s,/Built in/));await shot('smith-sniper')
 for(const [w,h] of [[960,540],[1280,720],[1920,1080],[820,600]]){
  await p.setViewportSize({width:w,height:h});for(const g of [0,3]){await press('gun'+g);s=await fits();check(`everything fits at ${w}x${h}, gun ${g}`,()=>assert.deepEqual(s,[]))}
  await press('gun0');await shot('smith-'+w)
 }
 await press('done')
 // Parts belong to one game. A save brings back its own, a new game has none.
 await q("Gunsmith.toggle(0,'scope');window.sv=JSON.parse(JSON.stringify(encodeSurvivor()));0")
 const kept=await j('[Gunsmith.save(),propCapacity.slice(0,4)]')
 check('something to lose first',()=>assert.deepEqual(kept,[{'0:mag':1,'0:silencer':1,'0:scope':0},[45,12,40,6]]))
 await q("startBasin('classic');patrols=false;requestPlay(true);state='paused';0")
 s=await j('[Gunsmith.save(),propCapacity.slice(0,4),ammo]');check('a new game starts with plain guns',()=>assert.deepEqual(s,[{},[30,12,40,6],30]))
 await q("restoreSurvivor(sv);state='paused';0")
 s=await j('[Gunsmith.save(),propCapacity.slice(0,4)]');check('a saved game brings back its own parts',()=>assert.deepEqual(s,kept))
 await q("sv.gunParts={'0:mag':'x','3:scope':1,'9:mag':1,'1:mag':1};restoreSurvivor(sv);state='paused';0")
 s=await j('Gunsmith.save()');check('a damaged save only gives real parts',()=>assert.deepEqual(s,{'1:mag':1}))
 await q("delete sv.gunParts;restoreSurvivor(sv);state='paused';0")
 s=await j('[Gunsmith.save(),propCapacity.slice(0,4)]');check('an older save loads with plain guns',()=>assert.deepEqual(s,[{},[30,12,40,6]]))
 await q("Gunsmith.give(0,'mag');startBasin('solo');state='paused';0")
 s=await j('[Gunsmith.save(),propCapacity[0],ammo]');check('a new solo survival game too',()=>assert.deepEqual(s,[{},30,30]))
 await q("Gunsmith.give(0,'mag');0")
 s=await j("Object.keys(localStorage).filter(k=>k.includes('gunsmith'))");check('nothing is kept on the device',()=>assert.deepEqual(s,[]))
 check('no page errors',()=>assert.deepEqual(errors,[]))
}).then(()=>{if(failed.length){console.log(failed.length+' failed');process.exit(1)}console.log('gunsmith checks passed')}).catch(e=>{console.error(e);process.exit(1)})
