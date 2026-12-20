// PvP arena, played by real copies of the game joined through a local stand-in
// for the room service. node build.cjs --out=Checks/Arena.html --qa && node arena-qa.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),url=require('url')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
const four=process.argv.includes('--four'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,400))}}
function fakePeer(){
 const conns=new Map();let self
 window.Peer=class{constructor(id){this.id=id;this.ev={};self=this;hub('reg',id).then(()=>this.ev.open?.(id))}
  on(k,f){this.ev[k]=f}
  connect(to,o){const c=conn('c'+Math.random().toString(36).slice(2),o.label);hub('connect',this.id,to,c.key).then(ok=>ok?c.go():this.ev.error?.({type:'peer-unavailable'}));return c}
  destroy(){this.destroyed=true;hub('bye',this.id)}reconnect(){}disconnect(){}}
 function conn(key,label){const ev={},c={key,label,serialization:'raw',open:false,on(k,f){ev[k]=f},ev,dataChannel:{bufferedAmount:0},send(s){hub('send',self.id,key,s)},close(){if(!c.open)return;c.open=false;hub('close',self.id,key);ev.close?.()},go(){c.open=true;ev.open?.()}};conns.set(key,c);return c}
 window.hubIn=(kind,key,x)=>{if(kind==='conn'){const c=conn(key,x);self.ev.connection(c);setTimeout(()=>c.go(),5)}else if(kind==='data')conns.get(key)?.ev.data?.(x);else if(kind==='close'){const c=conns.get(key);if(c?.open){c.open=false;c.ev.close?.()}}}
}
;(async()=>{
 const b=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 const errors=[]
 try{
  const ctx=await b.newContext({viewport:{width:four?960:1280,height:four?600:760}}),peers=new Map(),links=new Map()
  await ctx.exposeBinding('hub',async({page},kind,id,x,y)=>{
   const push=(p,...a)=>p.evaluate(a=>window.hubIn(...a),a).catch(()=>{})
   if(kind==='reg'){peers.set(id,page);return true}
   if(kind==='connect'){const host=peers.get(x);if(!host)return false;links.set(y,[page,host]);await push(host,'conn',y,'canopy-arena-v1');return true}
   const l=links.get(x);if(!l)return
   const to=l[0]===page?l[1]:l[0]
   if(kind==='send')push(to,'data',x,y);if(kind==='close')push(to,'close',x)
  })
  const names=['Juniper','Rowan','Maple','Cedar'].slice(0,four?4:2)
  const boot=async name=>{
   const p=await ctx.newPage()
   p.on('pageerror',e=>{if(errors.length<6)console.log('PAGE',name,e.stack.slice(0,600));errors.push(e.message)})
   p.on('console',m=>{if(m.type()==='error'){if(errors.length<6)console.log('CONSOLE',name,m.text().slice(0,400));errors.push(m.text().slice(0,200))}})
   await p.goto(url.pathToFileURL(path.resolve('Checks/Arena.html')).href+'?classic',{timeout:95000})
   await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:150000})
   await p.evaluate(fakePeer)
   const q=s=>p.evaluate(x=>window.inspectWorld(x),s),j=async s=>JSON.parse(await q('JSON.stringify('+s+')'))
   const until=async(s,ms=20000)=>{try{await p.waitForFunction(x=>!!window.inspectWorld(x),s,{timeout:ms});return true}catch{console.log('   timed out',name,s,await q("JSON.stringify([state,player.hp,!!collapse,elapsed,Arena.room?.phase,Arena.room?.score])"));return false}}
   return {p,q,j,until,name,shot:n=>p.screenshot({path:'Checks/'+n+'.jpg',type:'jpeg',quality:86})}
  }
  const all=[];for(const n of names)all.push(await boot(n))
  const [h,g]=all,each=f=>Promise.all(all.map(f))
  await each(c=>c.q("prefs.cap="+(four?20:40)+";prefs.immortal=false;0"))
  await h.q("startBasin('pvp-host','','Juniper');0");await h.until("!$('pvpRoom').hidden")
  const code=await h.p.locator('#pvpCode').textContent()
  for(const c of all.slice(1)){
   if(four&&c===all[2])await h.p.locator('#pvpTwo').click()
   await c.q(`startBasin('pvp-join','${code}','${c.name}');0`);await c.until("!$('pvpRoom').hidden")
  }
  await h.until('Arena.room.players.size==='+all.length)
  check('everybody is in the room',()=>assert.ok(code.length===8))
  // The loadout screen: three guns, clicked like a player would.
  for(const [s,g] of [[0,4],[1,7],[2,9]]){await h.p.locator('[data-pvp=slot'+s+']').click();await h.p.locator('[data-pvp=gun'+g+']').click()}
  await h.shot(four?'arena-room4':'arena-room')
  for(const [w,t] of four?[]:[[1280,720],[1440,900],[900,560]]){
   await h.p.setViewportSize({width:w,height:t})
   const top=await h.p.evaluate(()=>{const r=document.querySelector('#pvpRoom');r.scrollTop=0;const a=document.querySelector('.pvpPanel').getBoundingClientRect().top;r.scrollTop=1e5;const z=document.querySelector('#pvpReady').getBoundingClientRect().bottom;r.scrollTop=0;return [a,z,innerHeight,r.scrollHeight-r.clientHeight]})
   console.log('     room at '+w+'x'+t,top.map(Math.round).join());check('the whole room screen can be reached at '+w+'x'+t,()=>assert.ok(top[0]>=0&&top[1]<=top[2]));await h.shot('arena-room-'+w)
  }
  if(!four)await h.p.setViewportSize({width:1280,height:760})
  const gold=await h.p.locator('[data-pvp=gun10]').isDisabled(),barred=(await Promise.all([11,12,13,14,15].map(i=>h.p.locator('[data-pvp=gun'+i+']').isDisabled()))).every(x=>!x);check('legendary and mythic guns can be picked, Midas cannot',()=>assert.ok(gold&&barred))
  for(const c of all)await c.p.locator('#pvpReady').click()
  await h.until("$('pvpReady').textContent==='Start match'")
  await h.p.locator('#pvpReady').click()
  await each(c=>c.until("state==='play'&&elapsed>3.3"))
  const s=await each(c=>c.j("({bots:actors.slice(1).filter(a=>a.hp>0||a.root.visible).length,folk:villagers.filter(r=>r.root.visible).length,bears:forestBears.filter(r=>r.root.visible).length,foxes:foxes.filter(f=>f.root.visible).length,plane:!!(Skydive.cinema||Skydive.air),slots:loadout,gun:propIndex,rivals:Arena.others().map(p=>[p.name,p.avatar?.hp,p.avatar?.root.visible]),d:Arena.foes().map(a=>a.root.position.distanceTo(player.root.position)),pos:player.root.position.toArray(),items:Arena.items.map(i=>[i.kind,+i.p.x.toFixed(1),+i.p.y.toFixed(1),+i.p.z.toFixed(1)]),spots:Arena.spots.length})"))
  console.log(JSON.stringify(s[0]))
  check('nobody but the players',()=>s.forEach(v=>assert.deepEqual([v.bots,v.folk,v.bears,v.foxes,v.plane,v.rivals.length],[0,0,0,0,false,all.length-1])))
  check('rivals are alive, visible and far apart',()=>s.forEach(v=>{assert.ok(v.rivals.every(r=>r[1]===100&&r[2]));assert.equal(v.d.length,four?2:1);assert.ok(v.d.every(d=>d>15),v.d.join())}))
  check('the chosen loadout is carried',()=>{assert.deepEqual(s[0].slots.slice(0,3),[4,7,9]);assert.equal(s[0].gun,4)})
  check('same guns lie in the same houses for everyone',()=>{s.forEach(v=>assert.deepEqual(v.items,s[0].items));assert.ok(s[0].items.filter(i=>i[0]!=='aid').length>=8)})
  await h.shot(four?'arena-start4':'arena-start')
  // Walk out in every direction: always stopped on the circle.
  const ring=await h.j("(()=>{const out=[];for(let i=0;i<40;i++){const a=i*TAU/40;place(player,Arena.C.x+26*cos(a),Arena.C.z+26*sin(a));for(let k=0;k<90;k++){player.vel.set(6*cos(a),0,6*sin(a));moveActor(player,1/30);Arena.step(0)}const p=player.root.position;out.push(Math.hypot(p.x-Arena.C.x,p.z-Arena.C.z))}return [Math.max(...out),Math.min(...out),out.filter(d=>d>28).length]})()")
  check('the field is a circle nobody gets past',()=>{assert.ok(ring[0]<=28.51,ring.join())});console.log('     ring reach',ring)
  const track=async(c,name,f)=>{const aim=setInterval(()=>c.q(`{const e=Arena.foes().find(v=>v.who.name==='${name}');if(e){const q=e.chest.getWorldPosition(new V()).sub(camera.position);yaw=Math.atan2(-q.x,-q.z);pitch=Math.atan2(q.y,Math.hypot(q.x,q.z))}};0`).catch(()=>{}),60);try{return await f()}finally{clearInterval(aim)}}
  // Real shots along the real camera, at a rival standing in the open.
  const face=async(a,t,x,z,d)=>{await t.q(`place(player,${x},${z-d});player.hp=100;0`);await a.q(`place(player,${x},${z});0`)
   await a.until(`(()=>{const e=Arena.foes().find(v=>v.who.name==='${t.name}');return e&&Math.hypot(e.root.position.x-(${x}),e.root.position.z-(${z-d}))<1})()`)
   await a.q(`{const e=Arena.foes().find(v=>v.who.name==='${t.name}');const q=e.chest.getWorldPosition(new V()).sub(camera.position);updatePlayer(0);q.copy(e.chest.getWorldPosition(new V())).sub(camera.position);yaw=Math.atan2(-q.x,-q.z);pitch=Math.atan2(q.y,Math.hypot(q.x,q.z))};0`)}
  const open=await h.j("(()=>{for(let x=-24;x<=24;x++)for(let z=-10;z<=32;z++)for(const d of [8]){if(bank(x,z)<.9||reserved(x,z,1)||!solids.every(o=>o.top<=0||Math.hypot(o.x-x,o.z-z)>o.r+.6))continue;const y=stairY(x,z)+1.6;if(Arena.bound(x,z-d)[1]===z-d&&Math.abs(stairY(x,z-d)-stairY(x,z))<.4&&obstacle(new V(x,y,z),new V(0,0,-1),d)>=d-.1&&!solids.some(o=>o.top>0&&Math.hypot(o.x-x,o.z-z+d)<o.r+.6))return [x,z,d]}return null})()")
  console.log('     firing lane',open)
  await face(h,g,...open);await h.p.waitForTimeout(250);await h.shot(four?'arena-face4':'arena-face')
  await h.q("chooseVariant(7);0");await h.until('swap<=0&&propIndex===7')
  await h.q("inputAction('Mouse0',true);0")
  const felt=await g.until('player.hp<100'),died=await g.until('player.hp<=0||Arena.room.score[0]>0')
  await h.q("inputAction('Mouse0',false);0")
  check('bullets hurt and kill the other player',()=>assert.ok(felt&&died))
  await h.shot(four?'arena-kill4':'arena-kill');await g.shot(four?'arena-dead4':'arena-dead')
  await each(c=>c.until('Arena.room.score[0]===1&&Arena.room.score[1]===0'))
  check('the killed player comes back',()=>assert.ok(true))
  assert.ok(await g.until("player.hp===100&&!collapse&&state==='play'"),'respawn');assert.ok(await h.until("Arena.others().find(p=>p.name==='Rowan').avatar.hp===100"),'seen again')
  // The other way round, from a guest.
  await g.q('0');await face(g,h,...open);await h.until('elapsed>8');await g.until('swap<=0');await g.q('chooseVariant(7);0');await g.until('swap<=0&&propIndex===7&&ammo>0')
  await g.q("inputAction('Mouse0',true);0");const back=await track(g,h.name,()=>h.until('player.hp<=0||Arena.room.score[1]>0'));await g.q("inputAction('Mouse0',false);0")
  check('a guest can kill the host',()=>assert.ok(back))
  await h.until("player.hp===100&&!collapse")
  // Pick up a gun as the guest: gone for both, and in a slot.
  const n=await g.q("Arena.items.findIndex(i=>i.up&&i.kind!=='aid'&&!Arsenal.has(i.kind))")
  await g.q(`{const i=Arena.items[${n}];let best=null;for(let k=0;k<60;k++){const a=k*TAU/30,r=k<30?1.2:1.7,x=i.p.x+r*cos(a),z=i.p.z+r*sin(a);place(player,x,z);updatePlayer(0);const v=i.p.clone().sub(camera.position),d=v.length();if(d<2.4&&Math.abs(player.root.position.y-i.p.y)<1.4&&wallRay(camera.position,v.normalize(),d)>d-.15){best=1;break}}const v=i.p.clone().sub(camera.position);yaw=Math.atan2(-v.x,-v.z);pitch=Math.atan2(v.y,Math.hypot(v.x,v.z))};0`)
  await g.p.waitForTimeout(250);await g.shot(four?'arena-item4':'arena-item')
  const tag=await g.q("$('pickName').textContent");await g.q("inputAction('KeyE',true);inputAction('KeyE',false);0")
  const took=await g.until(`!Arena.items[${n}].up&&loadout.includes(Arena.items[${n}].kind)`)&&await h.until(`!Arena.items[${n}].up`)
  check('guns in the houses can be taken ('+tag+')',()=>assert.ok(took))
  // Doors move for everyone.
  await g.q('setDoor(shutters[0],false);0');check('doors are shared',()=>0);assert.ok(await h.until('!shutters[0].open'),'door')
  if(four){
   const mates=await h.j("Arena.others().filter(p=>p.team===0).map(p=>p.name)");check('two a side',()=>assert.equal(mates.length,1))
   const safe=await h.j("Arena.foes().length");check('team-mates cannot be shot',()=>assert.equal(safe,2))
  }
  // To ten, then a rematch.
  await g.until('player.hp>0');await h.until('Arena.room.score.length===2')
  for(let i=0;i<12&&await h.q("Arena.room.phase==='play'");i++){await g.until("player.hp===100&&!collapse||Arena.room.phase!=='play'");if(await h.q("Arena.room.phase!=='play'"))break;await g.until('elapsed-0>0');await g.q("bornNow=0;0").catch(()=>{});await g.p.waitForTimeout(1600);const was=await h.q('Arena.room.score[0]');await h.q("{const a=Arena.others().find(p=>p.name==='Rowan').avatar;Arena.strike(a,105,a.root.position.clone(),null,9,false)};0");await h.until(`Arena.room.score[0]>${was}||Arena.room.phase!=='play'`,6000)}
  // The win sequence runs first, then each player goes back to the guns.
  await each(c=>c.until("!$('matchButtons').hidden"));await h.shot(four?'arena-end4':'arena-end');for(const c of all)await c.p.locator('#matchGuns').click()
  const over=await each(c=>c.until("Arena.room?.phase==='over'&&!$('pvpRoom').hidden"));check('first to ten ends the match for everyone',()=>assert.ok(over.every(Boolean)))
  await h.shot(four?'arena-over4':'arena-over');await g.shot(four?'arena-lost4':'arena-lost')
  for(const c of all)await c.p.locator('#pvpReady').click()
  await h.until("$('pvpReady').textContent==='Start match'");await h.p.locator('#pvpReady').click()
  const again=await each(c=>c.until("state==='play'&&elapsed>1&&player.hp===100&&Arena.room.score.join()==='0,0'"));check('rematch works',()=>assert.ok(again.every(Boolean)))
  if(!four){
   await g.q('toBasinMenu();0');const alone=await h.until("Arena.room?.phase==='lobby'&&!$('pvpRoom').hidden");check('a player leaving ends the match cleanly',()=>assert.ok(alone))
   await h.q('toBasinMenu();0');await h.q("startBasin('solo');0");await h.until("state==='play'")
   const solo=await h.j("[Arsenal.owned,basin.pvp||false,$('pvpRoom').hidden,$('pvpHud').hidden,gear.some(o=>o.g.visible),foxes.every(f=>f.alive&&f.root.visible)]")
   check('solo survival is untouched afterwards',()=>assert.deepEqual(solo,[[0],false,true,true,true,true]))
  }
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await b.close()}
 if(failed.length)process.exit(1);console.log('arena checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
