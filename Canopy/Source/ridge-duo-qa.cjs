// Two players in Mission 2. The real room code runs over an in-process relay, with no network.
// node build.cjs --out=Checks/Ridge.html --qa && node ridge-duo-qa.cjs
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
   await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/Ridge.html').href+'?classic',{timeout:95000})
  }
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})))
  const q=(i,s)=>pages[i].evaluate(x=>window.inspectWorld(x),s)
  const until=(i,s,t=30000)=>pages[i].waitForFunction(x=>window.inspectWorld(x),s,{timeout:t,polling:100})
  const open=(i)=>q(i,`(()=>{$('lobby').hidden=true;window.room=MissionRoom.create({host:${!i},room:'TESTROOM',difficulty:1,mission:${i?"'bamboo'":"'ridge'"},nick:'P${i}',voice:0,notify(r){if(r.playing)Campaign.roster(r)},error:e=>{window.fail=e},transport:LocalPeer,boot:r=>{const m=DATA.missions.find(m=>m.id===r.mission);window.booted=m.id;Campaign.start({mission:m,difficulty:r.level,room:r,mode:'squad'})},receive:(m,who)=>Campaign.receive(m,who)});return 0})()`)
  await open(0);await open(1)
  await until(0,'room.list().length===2');await until(1,'room.list().length===2')
  await q(0,'room.toggle();0');await q(1,'room.toggle();0');await until(0,'room.ready()');await q(0,'room.launch();0')
  await until(0,"Campaign.current?.cinema==='ridge-arrive'");await until(1,"Campaign.current?.cinema==='ridge-arrive'")
  assert.equal(await q(1,'booted'),'ridge');console.log('ok   the guest gets the host’s mission and both see the opening')
  for(const i of [0,1])await q(i,"Campaign.input('Space',false);prefs.immortal=true;0")
  for(const i of [0,1])await until(i,"!Campaign.current.cinema&&Campaign.current.step.id==='r-camp'")
  await until(1,'StoryEncounter.slots!==null&&actors.slice(1,11).every(a=>a.hp>0)');console.log('ok   both skip votes end it, and the guest gets the ten camp soldiers')
  await until(1,"Ridge.cast().slice(0,2).every(a=>a.root.visible)&&!StoryCast.people.get('player/1')?.ally");console.log('ok   the guest sees Jackson and Hayes; Baker is the second player')
  const jump=(i)=>q(0,`for(const a of Ridge.foes())a.hp=0;Campaign.enter(${i});0`)
  await q(1,'place(player,232,96);0');for(const i of [0,1])await until(i,"Campaign.current.cinema==='ridge-camp'");for(const i of [0,1])await q(i,"Campaign.input('Space',false);0")
  for(const i of [0,1])await until(i,"!Campaign.current.cinema&&Campaign.current.flags.camp");console.log('ok   the guest walking up starts the camp scene for both')
  await q(0,'place(player,230,12);0');await q(1,'place(player,230.4,4);0');await jump(2)
  await until(1,"Campaign.current.step.id==='r-bridge'");await q(1,'place(player,230,4);0')
  await until(0,'Campaign.current.flags.spotted===true',60000);await until(1,'Campaign.current.flags.spotted===true');console.log('ok   the light catches the guest and alarms both games')
  await q(1,'place(player,230,-1);0');for(const i of [0,1])await until(i,"Campaign.current.cinema==='ridge-fall'");for(const i of [0,1])await q(i,"Campaign.input('Space',false);0")
  for(const i of [0,1])await until(i,"!Campaign.current.cinema&&Campaign.current.step.id==='r-ravine'&&Ridge.debug.broken&&player.root.position.y<8&&player.root.position.x>260");console.log('ok   the bridge falls for both and both wake in the river')
  await jump(4);await until(1,"Campaign.current.step.id==='r-lamp'");await q(0,'for(const a of Ridge.foes())a.hp=0;place(player,229,-18);0');await q(1,'player.root.position.copy(Campaign.current.point);0');await pages[1].waitForTimeout(700);await q(1,"Campaign.input('KeyE',false);0")
  await until(0,'Campaign.current.flags.light===true');await until(1,'Campaign.current.flags.light===true');await q(1,'yaw=0;pitch=-.1;0');await until(0,'Array.isArray(Campaign.current.flags.aim)');console.log('ok   the guest takes the searchlight and aims it for both')
  await q(0,'place(player,230,-26);0');await q(1,'place(player,231,-26);0');await jump(5)
  await until(1,"Campaign.current.step.id==='r-duel'&&Campaign.current.counter.includes('3/3')&&actors.slice(5,8).every(a=>a.hp>0)");console.log('ok   the guest sees the snipers')
  await q(0,'for(const a of Ridge.foes())a.hp=0;0');for(const i of [0,1])await until(i,"Campaign.current.step.id==='r-station'")
  await q(1,'place(player,230,-79.5);0');await pages[1].waitForTimeout(700);await q(1,"Campaign.input('KeyE',false);0")
  for(const i of [0,1])await until(i,"Campaign.current.cinema==='ridge-door'");console.log('ok   the guest can kick the door for both')
  assert.equal(await q(1,"StoryCast.people.get('elias/0').root.visible"),true)
  for(const i of [0,1])await q(i,"Campaign.input('Space',false);0")
  for(const i of [0,1])await until(i,"!Campaign.current.cinema&&Campaign.current.step.id==='r-hold'")
  await until(1,"actors.slice(1).filter(a=>a.hp>0&&a.root.visible).length>=5",40000);console.log('ok   the first rush reaches the guest')
  // A guest bullet counts on the host.
  await q(1,"window.mine=kills;window.gun=setInterval(()=>{const e=eye(player),a=actors.slice(1).filter(a=>a.hp>0&&a.root.visible).find(a=>{const v=a.head.getWorldPosition(new V()).sub(e),d=v.length();return obstacle(e.clone(),v.normalize(),d)>d-.2});if(a)damage(a,105,player,a.head.getWorldPosition(new V()))},150);0")
  await until(1,'kills>mine',40000);await q(1,'clearInterval(gun);0');console.log('ok   the guest’s shots count on the host')
  await jump(7);await q(0,'for(const a of Ridge.foes())a.hp=0;Ridge.begin(Campaign.current,"ridge-flares");0');for(const i of [0,1])await until(i,"Campaign.current.cinema==='ridge-flares'");for(const i of [0,1])await q(i,"Campaign.input('Space',false);0")
  for(const i of [0,1])await until(i,"!Campaign.current.cinema&&Campaign.current.step.id==='r-assault'")
  await q(0,"Ridge.debug.cue('bomb',player.root.position.clone().add(new V(3,2,0)),{v:[0,0,0]});0");await q(1,"window.hadBomb=0;0");await q(0,"Ridge.debug.cue('smoke',player.root.position.clone().add(new V(6,2,0)),{v:[0,0,0]});0");await until(1,"craftLive.size>0");console.log('ok   flares, smoke and grenades reach the guest')
  await jump(9);await until(1,"Campaign.current.step.id==='r-dawn'");await q(0,"place(player,230,-74.5);0");await pages[0].waitForTimeout(300);await q(0,"Campaign.input('KeyE',false);0")
  for(const i of [0,1])await until(i,"Campaign.current.cinema==='ridge-dawn'")
  for(const i of [0,1])await q(i,"Campaign.input('Space',false);0")
  for(const i of [0,1])await until(i,"Campaign.current.done===true");console.log('ok   both finish the mission')
  assert.equal(errors.length,0,errors.slice(0,3).join('\n'));console.log('PASSED')
 }catch(e){console.log('FAILED',e.message.slice(0,500));for(const p of pages)console.log(await p.evaluate(()=>window.inspectWorld("JSON.stringify({step:Campaign.current?.step?.id,cin:Campaign.current?.cinema,fl:Campaign.current?.flags,fail:window.fail,cnt:Campaign.current?.counter,state})")).catch(x=>x.message));process.exitCode=1}
 finally{await browser.close()}
})()
