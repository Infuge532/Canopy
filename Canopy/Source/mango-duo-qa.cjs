// Two players in Mission 3. The real room code runs over an in-process relay, with no network.
// node build.cjs --out=Checks/Mango.html --qa && node mango-duo-qa.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
;(async()=>{
 const browser=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu']})
 const errors=[],pages=[]
 try{
  for(const id of [0,1]){
   const c=await browser.newContext({viewport:{width:800,height:450}}),p=await c.newPage();pages.push(p)
   p.on('pageerror',e=>{if(errors.length<5)console.log('P'+id,e.stack.slice(0,500));errors.push(e.message)})
   await p.exposeFunction('relay',(kind,data)=>pages[1-id].evaluate(([k,d])=>window.fromPeer(k,d),[kind,data]).catch(()=>{}))
   await p.addInitScript(host=>{
    let peer,link
    const channel=()=>{const ev={},queue=[];return link={label:'',open:true,on:(t,f)=>{ev[t]=f},send:w=>window.relay('data',w),close(){},fire:(t,d)=>ev[t]?ev[t](d):queue.push([t,d]),flush(){for(const [t,d] of queue.splice(0))ev[t]?.(d)}}}
    window.fromPeer=(k,d)=>{if(k==='connect'){const c=channel();c.label=d;peer.ev.connection(c);c.fire('open')}else link?.fire('data',d)}
    window.LocalPeer=class{constructor(){this.ev={};peer=this;if(host||window.joining)setTimeout(()=>this.ev.open?.(),20)}on(t,f){this.ev[t]=f}connect(_,o){const c=channel();c.label=o.label;window.relay('connect',o.label);setTimeout(()=>c.fire('open'),60);return c}destroy(){}}
    window.joining=!host
   },id===0)
   await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/Mango.html').href+'?classic',{timeout:95000})
  }
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})))
  const q=(i,s)=>pages[i].evaluate(x=>window.inspectWorld(x),s)
  const until=(i,s,t=30000)=>pages[i].waitForFunction(x=>window.inspectWorld(x),s,{timeout:t,polling:100})
  const open=(i)=>q(i,`(()=>{$('lobby').hidden=true;window.room=MissionRoom.create({host:${!i},room:'TESTROOM',difficulty:1,mission:${i?"'bamboo'":"'mango'"},nick:'P${i}',voice:0,notify(r){if(r.playing)Campaign.roster(r)},error:e=>{window.fail=e},transport:LocalPeer,boot:r=>{const m=DATA.missions.find(m=>m.id===r.mission);window.booted=m.id;Campaign.start({mission:m,difficulty:r.level,room:r,mode:'squad'})},receive:(m,who)=>Campaign.receive(m,who)});return 0})()`)
  await open(0);await open(1)
  await until(0,'room.list().length===2');await until(1,'room.list().length===2')
  await q(0,'room.toggle();0');await q(1,'room.toggle();0');await until(0,'room.ready()');await q(0,'room.launch();0')
  const both=async s=>{for(const i of [0,1])await until(i,s)},skip=async()=>{for(const i of [0,1])await q(i,"Campaign.input('Space',false);0")}
  await both("Campaign.current?.cinema==='mango-arrive'");assert.equal(await q(1,'booted'),'mango');console.log('ok   both see the opening')
  for(const i of [0,1])await q(i,'prefs.immortal=true;0');await skip();await both("!Campaign.current.cinema&&Campaign.current.step.id==='m-watch'")
  await until(1,'actors.slice(1,5).every(a=>a.hp>0)');await until(1,"villagers.filter(r=>r.root.visible).length>3||Mango.debug.folk.size>8");console.log('ok   the guest sees the patrol and the villagers')
  await until(1,"Mango.cast()[0].root.visible&&Mango.cast()[3].root.visible&&!StoryCast.people.get('player/1')?.ally");console.log('ok   Jackson and Elias walk with them; Baker is the second player')
  const jump=async(i,u,v)=>{await q(0,`for(const a of Mango.foes())a.hp=0;Campaign.enter(${i});place(player,-150+${u},98+${v});0`);await until(1,`Campaign.current.index===${i}`);await q(1,`place(player,-150+${u}+.8,98+${v}+.6);0`)}
  await jump(1,-13.8,-4.6);await both('unarmed');await until(1,'Mango.cast()[4].root.visible');console.log('ok   both walk in unarmed and both see Arai')
  await until(1,"Mango.debug.reachable(Campaign.current)?.what==='talk'");await pages[1].waitForTimeout(1500);for(let k=0;k<20&&!((await q(0,'Campaign.current.flags.talked'))&1);k++){await q(1,"Campaign.input('KeyE',false);0");await pages[1].waitForTimeout(500)}
  await both('Campaign.current.flags.talked&1');console.log('ok   the guest can talk to people for both')
  const was=await q(0,'Campaign.current.stats.spotted||0');await q(1,'window.jog=setInterval(()=>{const g=actors.slice(1).find(a=>a.hp>0);if(g)place(player,g.root.position.x+1,g.root.position.z+1);jump=.3},120);0')
  await until(0,'Campaign.current.stats.spotted>'+was,40000);await q(1,'clearInterval(jog);jump=0;0');console.log('ok   a guest who is caught counts for the team')
  await jump(2,-19.1,-3.1);await pages[1].waitForTimeout(600);await q(1,"place(player,Campaign.current.point.x,Campaign.current.point.z);0");await pages[1].waitForTimeout(500);await q(1,"Campaign.input('KeyE',false);0");await both("Campaign.current.cinema==='mango-lantern'");await skip()
  await both("!Campaign.current.cinema&&Campaign.current.step.id==='m-quiet'&&!unarmed");console.log('ok   the guest opens the shop scene, and both get their guns back')
  await jump(5,-9.5,14.4);await q(0,'for(const a of Mango.foes())a.hp=0;0');await until(1,"Mango.debug.reachable(Campaign.current)?.what==='free'");await q(1,"Campaign.input('KeyE',false);0");await both('Campaign.current.flags.freed&1');console.log('ok   the guest can free a family')
  await jump(6,16.3,-.5);await q(0,'for(const a of Mango.foes())a.hp=0;0');await until(0,'!Campaign.current.blocked');await pages[0].waitForTimeout(300);await q(0,"Campaign.input('KeyE',false);0");await until(1,'Campaign.current.flags.fuse===1');await both("Campaign.current.cinema==='mango-ledger'");assert.equal(await q(1,'Mango.debug.machine().blown'),true);await skip();await both("!Campaign.current.cinema&&Campaign.current.step.id==='m-walk'");console.log('ok   the press blows up for both')
  await until(1,"[...Mango.debug.folk.values()].filter(f=>f.net&&f.r.root.visible).length>=8");console.log('ok   the guest sees all eight villagers walking')
  await jump(8,33,-5.3);await until(1,"Mango.debug.reachable(Campaign.current)?.what==='wire'");await q(1,"Campaign.input('KeyE',false);0");await both('Campaign.current.flags.wired&1');await q(0,'Campaign.current.flags.wired=7;place(player,-151.5,92.7);0');await both("Campaign.current.cinema==='mango-trucks'");await skip();await both("!Campaign.current.cinema&&Campaign.current.step.id==='m-square'");console.log('ok   the guest can set a charge, then the trucks come')
  await until(1,'Mango.debug.trucks.filter(t=>t.root.visible).length===4');await until(1,'actors.slice(1).filter(a=>a.hp>0&&a.root.visible).length>3',40000);console.log('ok   the guest sees four trucks and the men who jump out')
  await until(0,'Campaign.current.flags.ripe===1',40000);await q(1,'place(player,-151.7,92.8);0');await until(1,"Mango.debug.reachable(Campaign.current)?.what==='plunge'");await q(1,"Campaign.input('KeyE',false);0");await both('Campaign.current.flags.burnt===12');await until(1,'Mango.debug.trucks[2].burnt&&Mango.debug.trucks[3].burnt');console.log('ok   the guest pushes the plunger and both see the trucks burn')
  await jump(10,.4,1.6);await pages[0].waitForTimeout(500);await q(0,"place(player,Campaign.current.point.x,Campaign.current.point.z);0");await pages[0].waitForTimeout(400);await q(0,"Campaign.input('KeyE',false);0");await both("Campaign.current.cinema==='mango-night'");await skip();await both('Campaign.current.done===true');console.log('ok   both finish the mission')
  assert.equal(errors.length,0,errors.slice(0,3).join('\n'));console.log('PASSED')
 }catch(e){console.log('FAILED',e.message.slice(0,500));for(const p of pages)console.log(await p.evaluate(()=>window.inspectWorld("JSON.stringify({step:Campaign.current?.step?.id,cin:Campaign.current?.cinema,fl:Campaign.current?.flags,fail:window.fail,cnt:Campaign.current?.counter,state})")).catch(x=>x.message));process.exitCode=1}
 finally{await browser.close()}
})()
