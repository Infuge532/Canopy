// Quick slots, the bar beside the ammo count and the backpack screen.
// node build.cjs --out=Checks/Loadout.html --qa && node loadout-qa.cjs
const assert=require('node:assert/strict'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,500))}}
require('./camp-harness.cjs')('Checks/Loadout.html',async({p,q,shot,start,errors})=>{
 await start()
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`))
 const key=async k=>{await q(`kq.live(()=>{inputAction(bindings.${k},true);inputAction(bindings.${k},false)});kq.step(30);0`)}
 const slots=()=>j('loadout'),hand=()=>j('heldEntry()')
 const open=()=>q("state='play';openInventory();0"),close=()=>q("closeInventory();state='paused';0")
 const at=async sel=>{const b=await p.locator(sel).boundingBox();assert.ok(b,'no '+sel);return [b.x+b.width/2,b.y+b.height/2]}
 const drag=async(a,b)=>{const [x,y]=await at(a),[u,v]=await at(b);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move((x+u)/2,(y+v)/2,{steps:4});await p.mouse.move(u,v,{steps:4});await p.mouse.up()}
 await q("for(const a of actors.slice(1)){a.hp=0;a.root.visible=a.shadow.visible=false}kq.step(5);0")

 const first=await slots();check('starting slots',()=>assert.deepEqual(first,[0,'axe','fire','can','aid']))
 const pics=await j("gunCards.map((_,i)=>!!kitPhotos['gun'+i])");check('every gun has its own picture',()=>assert.ok(pics.every(Boolean),pics.join()))

 // ---- found guns
 await q('Arsenal.give(7);kq.step(3);0')
 let s=await slots();check('a found gun takes the empty slot',()=>assert.deepEqual(s,[0,'axe','fire','can',7]))
 await key('Digit6');let h=await hand();check('its key draws it',()=>assert.equal(h,7))
 await key('Digit1');await key('Digit6');h=await hand();check('it is still there after the knife',()=>assert.equal(h,7))
 await q('ammo=11;0');await key('Digit2');await key('Digit6');const left=await q('ammo');check('each gun keeps its own rounds',()=>assert.equal(left,11))
 await q('reload=1;0');await key('Digit2');h=await hand();check('changing guns breaks off a reload',()=>assert.equal(h,0))
 await key('Digit3');h=await hand();check('items work from slots',()=>assert.equal(h,'axe'))
 await q('for(const i of [5,9,3])Arsenal.give(i);kq.step(3);0')
 s=await slots();check('more guns push supplies to the backpack, not out of the game',()=>{assert.deepEqual(s.filter(e=>typeof e==='number').sort(),[0,3,5,7,9]);})
 const kept=await j("['axe','fire','can'].map(qty)");check('nothing is lost',()=>assert.deepEqual(kept,[1,1,1]))
 await key('Digit2');const was=await hand();await q('Arsenal.give(10);kq.step(3);0')
 s=await slots();check('a sixth gun trades places with the one in hand',()=>{assert.ok(s.includes(10)&&!s.includes(was));assert.equal(s.length,5)})

 // ---- wheel
 await q("loadout.splice(0,5,0,null,7,'aid',10);dressings=0;kq.live(()=>equip(1));kq.step(30);0")
 const seen=[];for(let i=0;i<5;i++){await q("kq.live(()=>stepSlot(1));kq.step(30);0");seen.push(await j('weapon===1?"knife":heldEntry()'))}
 check('the mouse wheel skips empty slots',()=>assert.deepEqual(seen,[0,7,10,'knife',0]))

 // ---- the screen, with a real mouse
 await q("loadout.splice(0,5,0,'axe',7,null,null);stock.water=2;stock.wood=3;stock.herb=2;stock.goldbar=1;0");await q('slotSeen=null;kq.step(3);0');await open()
 const cells=await j("[...document.querySelectorAll('#inventory [data-entry]')].map(b=>b.dataset.entry)")
 const missing=await j("[1,2,4,6,8].filter(i=>document.querySelector('#inventory [data-entry=\"'+i+'\"]'))")
 check('only what you carry is listed, once each',()=>{assert.deepEqual(missing,[]);assert.equal(new Set(cells).size,cells.length);for(const k of ['0','7','axe','water','wood','goldbar','9','10'])assert.ok(cells.includes(k),k);for(const k of ['armor','aid','trauma','spyglass'])assert.ok(!cells.includes(k),k)})
 await drag('#supplyGrid [data-entry="10"]','#beltEditor [data-slot="4"]')
 s=await slots();check('drag from the backpack to an empty slot',()=>assert.deepEqual(s,[0,'axe',7,null,10]))
 await drag('#beltEditor [data-slot="4"]','#beltEditor [data-slot="0"]')
 s=await slots();check('drag between slots swaps them',()=>assert.deepEqual(s,[10,'axe',7,null,0]))
 await drag('#beltEditor [data-slot="2"]','#supplyGrid')
 s=await slots();const own=await q('Arsenal.has(7)');check('drag to the backpack empties the slot and keeps the gun',()=>{assert.deepEqual(s,[10,'axe',null,null,0]);assert.equal(own,true)})
 await drag('#supplyGrid [data-entry="goldbar"]','#beltEditor [data-slot="2"]')
 s=await slots();check('valuables stay in the backpack',()=>assert.equal(s[2],null))
 {const [x,y]=await at('#beltEditor [data-slot="0"]');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+90,y-160,{steps:4});await shot('loadout-drag');await p.keyboard.press('Escape');await p.mouse.up()}
 s=await slots();const still=await q("state==='pack'");check('Escape cancels a drag and leaves the screen open',()=>{assert.deepEqual(s,[10,'axe',null,null,0]);assert.equal(still,true)})
 await p.locator('#supplyGrid [data-entry="7"]').hover();await p.keyboard.press('4')
 s=await slots();check('point and press a number',()=>assert.equal(s[2],7))
 await p.locator('#supplyGrid [data-entry="9"]').click({button:'right'})
 s=await slots();check('right click fills the free slot',()=>assert.equal(s[3],9))
 await p.locator('#beltEditor [data-slot="3"]').click({button:'right'});s=await slots();check('right click sends it back',()=>assert.equal(s[3],null))
 await p.locator('#supplyGrid [data-entry="9"]').click();await p.locator('#packDetail .slotPick button').nth(3).click()
 s=await slots();check('the slot buttons work without dragging',()=>assert.equal(s[3],9))
 await q("player.hp=100;hunger=40;0");await p.locator('#supplyGrid [data-entry="can"]').click();await p.locator('#packDetail .acts button').first().click()
 const ate=await j("[qty('can'),hunger]");check('food is eaten from the screen and leaves it',()=>assert.deepEqual(ate,[0,78]))
 await p.waitForTimeout(150);const gone=await p.locator('#inventory [data-entry="can"]').count();check('an item at zero disappears',()=>assert.equal(gone,0))
 await p.locator('#supplyGrid .craft',{hasText:'poultice'}).click();await p.locator('#packDetail .acts button').click()
 const made=await j("[qty('poultice'),qty('herb')]");check('crafting still works',()=>assert.deepEqual(made,[1,0]))
 await p.locator('#supplyGrid [data-entry="9"], #beltEditor [data-entry="9"]').first().click();await p.mouse.move(5,5);await shot('loadout-pack')
 await q("loadout.splice(0,5,0,'axe',7,null,null);weapon=2;propIndex=7;compactActive=true;ammo=30;inventoryView();0")
 await p.locator('#beltEditor [data-slot="2"]').click({button:'right'});await close();await q('kq.step(240);0')
 h=await hand();check('putting away the gun in hand draws the next one',()=>assert.equal(h,0))

 // ---- together with the lodges
 await q("loadout.splice(0,5,0,null,null,null,null);stock.ruby=1;stock.mask=1;slotSeen=new Set();loadoutStep();0")
 s=await slots();const sellable=await j("['tags','lighter','watch','goldbar','idol','pearls','ruby','mask','shard','blackcoin','corona','umbra','crown'].filter(k=>!bagOnly.has(k))")
 check('rubies and masks stay in the backpack',()=>{assert.ok(!s.includes('ruby')&&!s.includes('mask'));assert.deepEqual(sellable,[])})
 await q("stock.ruby=stock.mask=0;0")

 // ---- saves
 await q("loadout.splice(0,5,7,'axe',null,9,0);window.sv=JSON.parse(JSON.stringify(encodeSurvivor()));loadout.splice(0,5,0,null,null,null,null);restoreSurvivor(sv);0")
 s=await slots();check('slots are saved with the run',()=>assert.deepEqual(s,[7,'axe',null,9,0]))
 await q("delete sv.loadout;sv.guns=[0,8];restoreSurvivor(sv);0");s=await slots();check('a gun from an older save gets a slot',()=>assert.ok(s.includes(8)&&s.includes(0)))
 await q("sv.loadout=[7,7,'nope',{},99];sv.guns=[0,7];restoreSurvivor(sv);0");s=await slots();check('a damaged save cannot break the slots',()=>assert.deepEqual(s,[7,null,null,null,null]))

 // ---- look, at three window sizes
 await q("for(let i=1;i<gunCards.length;i++)Arsenal.give(i,true);loadout.splice(0,5,0,5,7,10,'aid');dressings=2;slotSeen=null;weapon=2;propIndex=0;compactActive=false;ammo=30;hideHUD=false;0")
 for(const [w,h] of [[1440,900],[1280,720],[960,540]]){
  await p.setViewportSize({width:w,height:h});await q("resize();kq.live(()=>{$('menu').hidden=true;$('hud').hidden=false});kq.step(40);kq.show();0")
  await p.waitForTimeout(300);await shot('loadout-hud-'+w)
  const r=await j(`(()=>{const r=id=>$(id).getBoundingClientRect(),hit=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,s=r('slots')
   return {vis:getComputedStyle($('slots')).visibility,over:['mag','health','fieldKeys','pack'].filter(i=>!$(i).hidden&&hit(s,r(i))),gap:Math.round(r('mag').left-s.right),right:r('mag').right<=innerWidth}})()`)
  check('bar sits beside the ammo at '+w,()=>{assert.equal(r.vis,'visible');assert.deepEqual(r.over,[]);assert.ok(r.gap>=0&&r.gap<30,'gap '+r.gap);assert.ok(r.right)})
  await open();await p.mouse.move(5,5);await p.waitForTimeout(250);await shot('loadout-pack-'+w)
  const fit=await j("(()=>{const l=document.querySelector('#inventory .locker').getBoundingClientRect(),b=$('beltEditor').getBoundingClientRect();return [l.bottom<=innerHeight+1,b.bottom<innerHeight,$('supplyGrid').clientHeight>80]})()")
  check('screen fits at '+w,()=>assert.deepEqual(fit,[true,true,true]));await close()
 }
 await q("kq.live(()=>{hud()});0");await q("kq.step(60);$('hud').classList.remove('recent');0");const vis=await q("getComputedStyle($('slots')).visibility+$('hud').classList.contains('recent')");check('the bar stays up after the rest of the HUD fades',()=>assert.equal(vis,'visiblefalse'))

 // ---- settings guide
 await p.setViewportSize({width:1280,height:720})
 await q("Arsenal.reset();$('options').showModal();$('itemGuide').open=true;0");await p.waitForTimeout(300)
 const guide=await j("[document.querySelectorAll('[data-guide]').length,gunCards.length+Object.keys(kitInfo).length,document.querySelectorAll('.guideRow.missing').length]")
 check('the guide lists everything, found or not',()=>{assert.equal(guide[0],guide[1]);assert.ok(guide[2]>=10)})
 await q("$('itemGuide').scrollIntoView();0");await shot('loadout-guide');await q("$('options').close();0")

 // ---- story and a new run
 await q("TheatreWorld.enable(true);loadoutReset();0");s=await slots();check('story missions start with the issued guns in slots',()=>assert.deepEqual(s,[0,2,3,1,'aid']))
 await q("TheatreWorld.enable(false);state='play';resetRound();0");s=await slots();check('a new run resets the slots',()=>assert.deepEqual(s,[0,'axe','fire','can','aid']))
 check('no page errors',()=>assert.deepEqual(errors,[]))
}).then(()=>{console.log(failed.length?'FAILED '+failed.join(' / '):'ALL PASSED');process.exit(failed.length?1:0)},e=>{console.error(e);process.exit(2)})
