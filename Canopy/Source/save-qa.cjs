// node build.cjs --qa --out=Checks/Save200.html && node save-qa.cjs
// The two local tabs run the production room protocol over an in-memory
// transport. No PeerJS server, user profiles or live room codes are touched.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const report={errors:[]}
const uri=pathToFileURL(path.resolve('Checks/Save200.html')).href
function fakeNetwork(){
 const peers=new BroadcastChannel('local-checkpoints-test')
 class Listener{
  constructor(){this.callbacks={}}
  on(k,f){this.callbacks[k]=f}
  event(k,d){this.callbacks[k]?.(d)}
 }
 class Wire extends Listener{
  constructor(peer,to,config){super();Object.assign(this,config);this.dataChannel={bufferedAmount:0};this.owner=peer;this.to=to}
  send(payload){peers.postMessage({to:this.to,op:'data',payload})}
  close(){this.open=false}
  connected(){this.open=true;this.event('open')}
 }
 window.Peer=class extends Listener{
  constructor(id){
   super();this.id=id
   peers.onmessage=({data:m})=>{
    if(m.to!==this.id)return
    if(m.op==='join'){
     this.wire=new Wire(this,m.from,m.config)
     this.event('connection',this.wire)
     peers.postMessage({op:'ready',to:m.from})
     this.wire.connected()
    }else if(m.op==='ready')this.wire.connected()
    else if(m.op==='data')this.wire?.event('data',m.payload)
   }
   queueMicrotask(()=>this.event('open'))
  }
  connect(to,config){
   this.wire=new Wire(this,to,config)
   peers.postMessage({op:'join',from:this.id,to,config})
   return this.wire
  }
  destroy(){peers.onmessage=null}
  disconnect(){}
 }
}
;(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:process.env.CHROME_CHANNEL||'chrome'}),headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const ctx=await browser.newContext({viewport:{width:920,height:580}})
 async function boot(user,existing){
  const page=existing||await ctx.newPage()
  if(!existing){
   page.on('pageerror',e=>{if(report.errors.length<4)report.errors.push(e.message.slice(0,120))})
   page.on('console',m=>{if(m.type()==='warning'&&/restore failed/i.test(m.text()))console.log(m.text().slice(0,100))})
   page.setDefaultTimeout(80000)
  }
  if(existing)await page.reload({timeout:90000})
  else await page.goto(uri,{timeout:90000})
  await page.waitForFunction(()=>window.inspectWorld&&document.getElementById('load').hidden,null,{timeout:120000})
  await page.evaluate(fakeNetwork)
  page.inspect=code=>page.evaluate(code=>window.inspectWorld(code),code)
  page.waitFor=code=>page.waitForFunction(code=>window.inspectWorld(code),code,{polling:130,timeout:22000})
  page.tap=id=>page.evaluate(id=>document.getElementById(id).click(),id)
  await page.evaluate(n=>{
   if(!localStorage.getItem('canopy.profile.v1:'+n.toLowerCase())&&document.getElementById('lobbyAction').textContent!=='Create profile')document.getElementById('lobbyAuthSwitch').click()
   document.getElementById('lobbyNick').value=n
   document.getElementById('lobbyPass').value='throwaway-for-local-tests'
   document.getElementById('lobbyAuthSubmit').click()
  },user)
  await page.waitFor('!!saveProfile')
  return page
 }
 let host,guest
 const pause=page=>page.inspect("showMenu('paused')")
 const previous=async(page,mode)=>{
  await page.tap('previousGames')
  await page.waitFor("$('savedList').querySelector('button')!=null")
  return page.evaluate(mode=>{
   const entry=[...document.querySelectorAll('#savedList button')].find(b=>b.querySelector('strong').textContent===mode)
   if(!entry)throw Error('Game unavailable '+mode)
   entry.click()
  },mode)
 }
 const snap=p=>p.inspect(`(()=>{let a=actors[1];return [player.root.position.x,player.root.position.z,player.hp,dressings,hunger,stock.can,guard,
   a.hp,a.root.position.x,a.root.position.z,gear[0].g.visible,shutters[0].open,fieldObjects.get('camp0')?.portions,fieldSeq,
   basin?.day||0,basin?.team||0,basin?.clock||0,elapsed,ammo,weapon]})()`)
 try{
  host=await boot('LocalHost')
  console.log('Profile ready')
  for(let mode of ['solo','classic']){
   await host.tap(mode==='solo'?'lobbySolo':'lobbyClassic')
   if(mode==='classic')await host.tap('start')
   await host.waitFor("state==='play'")
   await pause(host)
   await host.inspect(`(()=>{
    place(player,-8.34,13.65);player.hp=62;hunger=58;dressings=4;stock.can=5;guard=28;ammo=13;elapsed=71
    actors[1].hp=46;gear[0].g.visible=false;shutters[0].open=false;shutters[0].t=0;fieldSeq=27
    let fire=fieldObjects.get('camp0');fire.portions=4;fire.ready=106
    if(basin){basin.clock=993;basin.day=2;basin.team=4}
   })()`)
   const before=await snap(host)
   await host.tap('saveLeave')
   await host.waitFor("lobbyIsOpen()&&!$('lobbyModes').hidden")
   if(mode==='solo'){
    host=await boot('LocalHost',host)
   }
   await host.inspect("window.__originalPlay=requestPlay;requestPlay=reset=>{window.__originalPlay(reset);showMenu('paused')}")
   await previous(host,mode==='solo'?'Solo survival':'Free roam')
   await host.waitFor("state==='paused'&&!lobbyIsOpen()")
   const after=await snap(host)
   assert.deepEqual(after,before)
   report[mode]=true
   await host.inspect('requestPlay=window.__originalPlay')
   await host.tap('basinHome')
   console.log(mode,'roundtrip passed')
  }
  if(!process.env.CANOPY_SOLO_ONLY){
   guest=await boot('LocalGuest')
   await host.tap('lobbyHost')
   await host.waitFor("!!$('lobbyRoomCode').textContent")
   const code=await host.inspect("basin.code")
   const join=async()=>{
    await guest.tap('lobbyJoin')
    await guest.fill('#lobbyCode',code)
    await guest.tap('lobbyConnect')
   }
   await join()
   for(let page of [host,guest])await page.waitFor("basin?.duo&&basin.ready&&state==='paused'")
   await host.inspect("basin.clock=1234;basin.day=2;stock.can=9;player.hp=76;basin.team=8;gear[2].g.visible=false;fieldObjects.get('camp1').portions=3;fieldObjects.get('camp1').ready=1240;fieldSeq=23;applyField({op:'chop',id:woods.keys().next().value,x:0,z:2,side:0,at:1234,count:1,quiet:true})")
   await guest.inspect("stock.can=12;player.hp=57;dressings=5;place(player,-8.34,13.65);player.hp=57")
   await guest.tap('saveLeave')
   for(let page of [host,guest])await page.waitFor("lobbyIsOpen()&&!$('lobbyModes').hidden")
   await previous(host,'Duo host')
   await host.waitFor("!!$('lobbyRoomCode').textContent")
   assert((await host.inspect('basin.code'))===code,'Room must reopen with its original private code')
   await join()
   for(let page of [host,guest])await page.waitFor("basin?.ready&&state==='paused'")
   const fields='[player.hp,stock.can,basin.team,basin.day,basin.clock,gear[2].g.visible]'
   assert.deepEqual(await host.inspect(fields),[76,9,8,2,1234,false])
   assert.deepEqual(await guest.inspect(fields),[57,12,8,2,1234,false])
   assert.deepEqual(await guest.inspect('[player.root.position.x,player.root.position.z,dressings]'),[-8.34,13.65,5])
   report.sameCode=report.duo=true
   await host.tap('basinHome')
   await guest.waitFor('lobbyIsOpen()')
   await guest.tap('lobbySignOut')
   await guest.tap('lobbyAuthSwitch')
   await guest.fill('#lobbyNick','SecondDevice')
   await guest.fill('#lobbyPass','temporary-test-profile')
   await guest.tap('lobbyAuthSubmit')
   await guest.waitFor("saveProfile?.name==='SecondDevice'")
   await previous(host,'Duo host')
   await host.waitFor("!!$('lobbyRoomCode').textContent")
   await join()
   await host.waitFor("!$('saveInvite').hidden")
   assert.equal(await guest.inspect('basin.ready'),false)
   await host.tap('inviteAccept')
   await guest.waitFor("basin.ready&&state==='paused'")
   assert.deepEqual(await guest.inspect(fields),[57,12,8,2,1234,false])
   assert.deepEqual(await guest.inspect("[fieldSeq,fieldObjects.get('camp1').portions,fieldObjects.get('camp1').ready,treeHistory.size]"),[23,3,1240,1])
   report.hostApproval=report.remoteTerrain=true
   await host.tap('saveLeave')
   for(let page of [host,guest])await page.waitFor("lobbyIsOpen()&&!$('lobbyModes').hidden")
   await previous(host,'Duo host')
   await host.waitFor("!!$('lobbyRoomCode').textContent")
   await previous(guest,'Duo guest')
   for(let page of [host,guest])await page.waitFor("basin?.ready&&state==='paused'")
   assert.deepEqual(await guest.inspect(fields),[57,12,8,2,1234,false])
   report.hostSaving=report.guestPrevious=true
  }
  assert.deepEqual(report.errors,[])
  report.passed=true
 }catch(e){
  for(let p of [host,guest])if(p)console.log(await p.inspect("[state,saveBusy(),!!basin?.ready,$('msg').textContent,$('lobbyNotice').textContent,$('savedList').childElementCount]").catch(()=>null))
  throw e
 }finally{
  await browser.close()
  fs.writeFileSync('Checks/Save200.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))
 }
})().catch(e=>{console.error(e.message.slice(0,440));process.exitCode=1})

