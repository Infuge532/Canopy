// The weapon bar, bottom right.
// node build.cjs --out=Checks/GunBar.html --qa && node gun-bar-qa.cjs
const assert=require('node:assert/strict'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,400))}}
require('./camp-harness.cjs')('Checks/GunBar.html',async({p,q,start,browser,errors})=>{
 await start()
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`))
 await q("for(const a of actors.slice(1)){a.hp=0;a.root.visible=a.shadow.visible=false}for(let i=1;i<gunCards.length;i++)Arsenal.give(i,true);loadout.splice(0,5,0,7,'axe','can',null);slotSeen=null;dressings=2;hideHUD=false;prefs.immortal=false;0")
 const draw=async()=>{
  // Until every picture on the bar is made and decoded, not for a set time.
  for(let i=0;i<200;i++){
   await q("kq.live(()=>{$('menu').hidden=true;$('hud').hidden=false});kq.step(1);kq.show();0")
   if(await p.evaluate(async()=>{const im=[...document.querySelectorAll('#gunBar img')];await Promise.all(im.map(x=>x.decode().catch(()=>{})));return !!document.querySelector('#gunArt').firstElementChild&&[...document.querySelectorAll('#gunBar .slot:not(.vacant)')].every(e=>e.id==='slot0'||e.id==='slot1'||e.children.length===3)}))return
  }
  throw Error('pictures never arrived')
 }
 const photo=async(name,wide)=>{
  const b=await p.locator('#gunBar').boundingBox(),v=p.viewportSize()
  const x=Math.max(0,b.x-30),y=Math.max(0,b.y-50)
  await p.screenshot({path:'Checks/gunbar-'+name+'.png',...(wide?{}:{clip:{x,y,width:v.width-x,height:v.height-y}})})
 }
 const look=()=>j(`(()=>{const m=$('mag');return {mode:m.className,ammo:$('ammo').textContent,cap:$('ammoLabel').textContent,label:$('weaponLabel').textContent,
  pic:!!$('gunArt').firstElementChild,drawn:$('ammoArt').querySelectorAll('path').length,auto:$('modeAuto').classList.contains('on'),one:$('modeOne').classList.contains('on'),
  hip:$('modeHip').classList.contains('on'),sight:$('modeSight').classList.contains('on'),active:[...document.querySelectorAll('#gunBar .active')].map(e=>e.id),
  spent:[...document.querySelectorAll('#gunBar .spent')].map(e=>e.id),low:m.classList.contains('low')}})()`)
 const pick=s=>q(`kq.live(()=>{holsterToken();${s}});kq.step(40);0`)
 await p.setViewportSize({width:1440,height:810});await q('resize();0')

 await pick('holdSlot(0)');await draw();let s=await look();await photo('rifle',true);await photo('rifle-close')
 const ink=await j("[...document.querySelectorAll('#gunBar :is(.slot,.toss):not(.vacant,.spent)>span')].filter(e=>e.offsetWidth).map(e=>getComputedStyle(e).color)")
 check('every live key cap has dark letters',()=>assert.deepEqual([...new Set(ink)],['rgb(25, 27, 38)']))
 check('rifle: picture, rounds, size, automatic',()=>{assert.ok(s.mode.includes('gun')&&s.pic);assert.equal(s.ammo,'30');assert.equal(s.cap,'30');assert.equal(s.drawn,2);assert.ok(s.auto&&!s.one&&s.hip&&!s.sight);assert.deepEqual(s.active,['slot2'])})
 await q('aim=true;ammo=5;0');await draw();s=await look();await photo('aim')
 check('aiming moves the line, few rounds turn red',()=>{assert.ok(s.sight&&!s.hip&&s.low);assert.equal(s.ammo,'05')})
 await q('aim=false;ammo=30;0')
 await q('kq.live(()=>{ammo=9;refill()});kq.step(30);0');await draw();await photo('reload');await q('kq.step(200);0');await draw();s=await look()
 check('reload fills the count',()=>assert.equal(s.ammo,'30'))
 await pick('holdSlot(1)');await draw();s=await look();await photo('second')
 check('second gun',()=>assert.deepEqual(s.active,['slot3']))
 await pick('equip(1)');await draw();s=await look();await photo('knife')
 check('knife has no rounds',()=>{assert.equal(s.drawn,0);assert.ok(s.pic&&!s.mode.includes('gun'));assert.equal(s.label,'FIELD KNIFE');assert.deepEqual(s.active,['slot1'])})
 await pick('holdSlot(2)');await draw();s=await look();await photo('axe')
 check('supplies show their name',()=>{assert.ok(s.pic&&s.label.length);assert.deepEqual(s.active,['slot4'])})
 await pick('equip(0)');await draw();s=await look();const clear=await j("(()=>{const a=$('ammoLabel').getBoundingClientRect(),w=$('weaponLabel').getBoundingClientRect(),g=$('gunArt').getBoundingClientRect();return a.right<w.left&&a.top>=g.bottom-1})()");await photo('fists')
 check('bare hands',()=>{assert.ok(s.pic);assert.equal(s.label,'UNARMED COMBAT');assert.ok(clear,'text runs into something');assert.deepEqual(s.active,[])})
 await pick('holdSlot(0)');await pick('takeToken(0)');await draw();s=await look();await photo('grenade')
 check('grenade in hand',()=>{assert.ok(s.pic);assert.equal(s.ammo,'04');assert.deepEqual(s.active,['toss0'])})
 await pick('trailStock[mySide()-1]=[0,2]');await draw();s=await look();await photo('spent')
 check('no grenades left shows a dot',()=>assert.deepEqual(s.spent,['toss0']))
 await q("trailStock[mySide()-1]=[4,3];loadout.splice(0,5,0,5,8,11,10);0");await pick('holdSlot(2)');await draw();s=await look();await photo('big',true);await photo('big-close')
 check('three figure magazine',()=>{assert.equal(s.cap,'100');assert.equal(s.drawn,s.ammo.length)})

 // Every gun: a real picture, and the right fire mode.
 const sheet=await q(`(async()=>{
  const out=[];loadout.splice(0,5,0,null,null,null,null)
  for(let i=0;i<gunCards.length;i++){
   kq.live(()=>chooseVariant(i));kq.step(40)
   for(let n=0;n<40&&!GunBar.ready(i);n++){now+=.02;kq.live(()=>hud());await new Promise(r=>setTimeout(r,15))}
   kq.live(()=>hud());const im=$('gunArt').querySelector('img')
   if(im)await im.decode()
   out.push({i,name:gunCards[i].name,held:propIndex===i,w:im?.naturalWidth||0,h:im?.naturalHeight||0,src:im?.src||'',auto:$('modeAuto').classList.contains('on')===gunAuto.has(i),cap:$('ammoLabel').textContent===String(propCapacity[i])})
  }
  return out})()`)
 check('every gun has a picture and the right numbers',()=>{assert.equal(sheet.length,36);for(const g of sheet)assert.ok(g.held&&g.w>80&&g.h>20&&g.auto&&g.cap,JSON.stringify({...g,src:''}))})
 {const t=await browser.newPage();await t.setViewportSize({width:1260,height:720})
  await t.setContent('<body style="margin:0;background:#28313f;color:#fff;font:13px Arial;display:grid;grid-template-columns:repeat(6,1fr);gap:6px">'+sheet.map(g=>'<div style="height:112px;text-align:center"><div style="height:88px;display:grid;place-items:center"><img style="max-width:190px;max-height:84px" src="'+g.src+'"></div>'+g.i+' '+g.name+'</div>').join(''));await t.waitForTimeout(300);await t.screenshot({path:'Checks/gunbar-all.png'});await t.close()}

 // Through a scope only the gun and its rounds stay; the body camera hides it all until you check the magazine.
 const seen=()=>j("Object.fromEntries(['gunArt','ammoArt','slots','throws'].map(i=>{const e=$(i),c=getComputedStyle(e);return [i,c.visibility==='visible'&&e.getClientRects().length>0]}))")
 await pick('chooseVariant(3)');await draw()
 // Read in the same breath as the step: the game's own loop takes the glass away while it is paused.
 const [glass,through]=await j(`(()=>{aim=true;kq.step(90);kq.live(()=>hud());getComputedStyle($('slots')).visibility;for(const i of ['slots','throws'])$(i).getAnimations().forEach(a=>a.finish());const o=Object.fromEntries(['gunArt','ammoArt','slots','throws'].map(i=>{const e=$(i),c=getComputedStyle(e);return [i,c.visibility==='visible'&&e.getClientRects().length>0]}));return [!$('glassView').hidden,o]})()`);s=through
 await q("window.keepGlass=hideGlass;hideGlass=()=>0;kq.step(1);kq.show();0");await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a instanceof CSSTransition).map(a=>a.finished.catch(()=>0))));await photo('scope',true);await q("hideGlass=window.keepGlass;hideGlass();0")
 check('scope view keeps the rounds and clears the rest',()=>{assert.ok(glass);assert.deepEqual(s,{gunArt:true,ammoArt:true,slots:false,throws:false})})
 await q("aim=false;kq.step(90);document.body.dataset.camera='2';document.body.classList.remove('cameraNumbers');0");await draw();s=await seen()
 check('body camera hides the bar',()=>assert.deepEqual(s,{gunArt:false,ammoArt:false,slots:false,throws:false}))
 await q("$('hud').classList.add('checkingMagazine');0");s=await seen()
 check('checking the magazine shows the rounds',()=>assert.deepEqual(s,{gunArt:true,ammoArt:true,slots:false,throws:false}))
 await q("$('hud').classList.remove('checkingMagazine');document.body.dataset.camera='0';0")

 // Sizes and neighbours.
 await q("loadout.splice(0,5,8,5,'axe','can','aid');0");await pick('holdSlot(0)')
 for(const [w,h] of [[1920,1080],[1440,900],[1280,720],[960,540],[700,600],[2560,1080]]){
  await p.setViewportSize({width:w,height:h});await q('resize();0');await draw();await photo('size-'+w,true)
  const r=await j(`(()=>{const r=id=>$(id).getBoundingClientRect(),b=r('gunBar'),hit=a=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1
   const cells=[...document.querySelectorAll('#gunBar #slots .slot,#gunBar .toss')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect())
   const parts=[...document.querySelectorAll('#gunBar *')].filter(e=>e.getClientRects().length&&!['ammo','ammoLabel'].includes(e.id)).map(e=>e.getBoundingClientRect())
   return {inside:parts.every(b=>b.left>=0&&b.right<=innerWidth+.5&&b.top>=0&&b.bottom<=innerHeight+.5),over:['health','nav','bagKey','fieldKeys','pack','status'].filter(i=>!$(i).hidden&&$(i).offsetWidth&&hit(r(i))),cells:cells.length,apart:cells.every((c,i)=>!i||c.left>=cells[i-1].right-1)}})()`)
  check('fits at '+w+'x'+h,()=>{assert.ok(r.inside);assert.deepEqual(r.over,[]);assert.equal(r.cells,8);assert.ok(r.apart)})
 }
 const cost=await j("(()=>{const t=performance.now();for(let i=0;i<2000;i++){paintSlots();GunBar.paint()}return (performance.now()-t)/2000})()")
 console.log('cost per frame '+cost.toFixed(4)+' ms');check('costs next to nothing per frame',()=>assert.ok(cost<.2))
 check('no page errors',()=>assert.deepEqual(errors,[]))
}).then(()=>{console.log(failed.length?'FAILED '+failed.join(' / '):'ALL PASSED');process.exit(failed.length?1:0)},e=>{console.error(e);process.exit(2)})
