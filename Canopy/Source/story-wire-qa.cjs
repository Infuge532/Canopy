// node story-wire-qa.cjs Wire10 [--transport-only|--full-only]
// Real ordered WebRTC data channels. Only signaling is local: no STUN/TURN,
// account, public room registration, media permission or external connection.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const artifact=process.argv.slice(2).find(x=>!x.startsWith('--'))||'Wire10'
if(!/^[A-Za-z0-9_-]+$/.test(artifact))throw Error('Invalid QA build name')
const dest=path.resolve(__dirname,'../../evidence/10/wire')
fs.mkdirSync(dest,{recursive:true})
const write=(n,data)=>fs.writeFileSync(path.join(dest,n+'.json'),JSON.stringify(data,null,2))
const errors=[],trace=[]
function install(){
 const endpoints=new Map()
 function add(k){
  const pc=new RTCPeerConnection({iceServers:[]})
  const ch=pc.createDataChannel('canopy-pacific-v2',{negotiated:true,ordered:true,id:0})
  const events={},queue=[],sent={},got={}
  const count=(raw,counts)=>{
   const m=JSON.parse(raw),key=m.body?.kind||m.t
   counts[key]=(counts[key]||0)+1
  }
  const channel={on:(type,f)=>{events[type]=f},label:ch.label,serialization:'raw',dataChannel:ch,
   get open(){return ch.readyState==='open'},
   send(wire){count(wire,sent);ch.send(wire)},close(){ch.close()}}
  ch.onmessage=e=>{count(e.data,got);if(events.data)events.data(e.data);else queue.push(e.data)}
  ch.onclose=()=>events.close?.()
  function activate(){events.open?.();for(const item of queue.splice(0))events.data(item)}
  async function describe(offer){
   if(offer)await pc.setRemoteDescription(offer)
   await pc.setLocalDescription(offer?await pc.createAnswer():await pc.createOffer())
   if(pc.iceGatheringState!=='complete')await new Promise(ok=>pc.onicegatheringstatechange=()=>pc.iceGatheringState==='complete'&&ok())
   const desc=pc.localDescription.toJSON()
   // All peers belong to this one Chrome process. Resolve mDNS host sockets
   // explicitly on loopback, so no LAN name resolution or external ICE occurs.
   desc.sdp=desc.sdp.replace(/^(a=candidate:\S+ \d+ \S+ \d+ )[^ ]+( \d+ typ host)/gm,(_,head,tail)=>head+'127.0.0.1'+tail)
   return desc
  }
  endpoints.set(k,{pc,ch,channel,describe,activate,sent,got})
 }
 function transport(id,links,host){
  return class LocalPeer{
   constructor(){
    this.events={}
    queueMicrotask(()=>{this.events.open()
     if(host)for(const k of links){const a=endpoints.get(k);this.events.connection(a.channel);a.activate()}
    })
   }
   on(type,f){this.events[type]=f}
   connect(_,options){
    const a=endpoints.get(id)
    if(options.label!==a.channel.label)throw Error('Room protocol mismatch')
    queueMicrotask(a.activate);return a.channel
   }
   destroy(){for(const k of links)endpoints.get(k).pc.close()}
  }
 }
 async function stats(){
  const result=[]
  for(const [k,a] of endpoints){
   const rows=Array.from((await a.pc.getStats()).values()).filter(x=>x.type==='data-channel')
   result.push({index:k,state:a.ch.readyState,sent:a.sent,received:a.got,messages:rows.map(x=>[x.messagesSent,x.messagesReceived]),bytes:rows.map(x=>[x.bytesSent,x.bytesReceived])})
  }
  return result
 }
 window.wire={add,transport,get:id=>endpoints.get(id),stats,all:()=>[...endpoints.values()].every(a=>a.channel.open)}
}
function watch(p){
 p.on('pageerror',e=>{errors.push(e.message.slice(0,350));console.error(e.stack.slice(0,330))})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected external request')})
 p.setDefaultTimeout(80000)
}
async function transportOnly(browser,n){
 const p=await browser.newPage()
 watch(p);await p.goto(pathToFileURL(path.join(__dirname,'src/briefing.html')).href);await p.evaluate(install)
 const squad=fs.readFileSync(path.join(__dirname,'src/squad.js'),'utf8')
 await p.addScriptTag({content:'const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));const DATA='+JSON.stringify({squad:require('../../data/squad.json')})+';\n'+squad+';window.RoomAPI=MissionRoom'})
 const r=await p.evaluate(async n=>{
  const ids=Array.from({length:n-1},(_,i)=>i+1)
  await Promise.all(ids.map(async i=>{
   wire.add(-i);wire.add(i)
   const a=wire.get(-i),b=wire.get(i)
   await a.pc.setRemoteDescription(await b.describe(await a.describe()))
  }))
  const wait=async test=>{
   for(let i=0;i<600;i++){if(test())return;await new Promise(ok=>setTimeout(ok,15))}
   throw Error('WebRTC timeout '+test+' '+ids.map(i=>[wire.get(i).pc.connectionState,wire.get(i).pc.iceConnectionState,wire.get(i).pc.localDescription.sdp.match(/a=candidate:/g)?.length,wire.get(i).pc.localDescription.sdp.includes('.local')]))
  }
  await wait(wire.all)
  let launched=0,delivered=0
  const errors=[],acks=[]
  const room=(i,code)=>RoomAPI.create({host:!i,room:code,nick:'Fixture '+i,difficulty:1,voice:i,
   notify(){},error:e=>errors.push(e),boot:()=>launched++,
   receive(m,slot){delivered++;if(i===0&&m.vote===slot)acks.push(slot)},
   transport:wire.transport(i,i?[i]:ids.map(j=>-j),!i)})
  const host=room(0)
  const group=[host,...ids.map(i=>room(i,host.id))]
  await wait(()=>group.every(r=>r.list().length===n))
  for(const r of group)r.toggle()
  await wait(()=>group.every(r=>r.ready()))
  host.launch();await wait(()=>launched===n)
  for(const c of group.slice(1))c.send({kind:'synthetic-vote',vote:c.local})
  host.send({kind:'synthetic-world',tick:1})
  await wait(()=>delivered===2*(n-1))
  const result={n,launched,delivered,scale:host.tier.count,acks:[...new Set(acks)].sort(),stats:await wire.stats(),errors}
  group.at(-1).close();await wait(()=>host.list().length===n-1)
  result.remaining=host.list().length
  for(const r of group)r.close()
  return result
 },n)
 await p.close()
 assert.equal(r.acks.length,n-1);assert.equal(r.remaining,n-1);assert.equal(r.stats.length,2*(n-1));assert.deepEqual(r.errors,[])
 assert.ok(r.stats.every(s=>s.state==='open'&&s.messages[0]?.every(x=>x>0)))
 return r
}
async function main(){
 const b=await chromium.launch({...(process.env.CANOPY_CHROME?{executablePath:process.env.CANOPY_CHROME}:{channel:'chrome'}),headless:true,args:['--enable-unsafe-swiftshader','--allow-loopback-in-peer-connection','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 try{
  if(!process.argv.includes('--full-only')){
   const rows=[]
   for(const n of [2,5,10]){
    rows.push(await transportOnly(b,n));console.log('Room transport',n,'passed')
   }
   assert.deepEqual(errors,[]);write('rooms',{passed:true,rows})
  }
  if(!process.argv.includes('--transport-only'))await full(b)
 }finally{await b.close()}
}
main().catch(e=>{write('failure',{error:e.message.slice(0,550),errors,trace});console.error(e.stack.slice(0,650));process.exitCode=1})

async function full(browser){
 const file=pathToFileURL(path.join(__dirname,'Checks',artifact+'.html')).href
 const started=Date.now(),timing={},result={fixture:'two isolated game pages with real WebRTC, direct scene entry and accelerated extraction',timing,trace,errors}
 const record=(name,data)=>{trace.push({name,ms:Date.now()-started,...data});console.log(name,data||'');write('mission-progress',result)}
 async function boot(host){
  const page=await browser.newPage({viewport:{width:800,height:502}})
  watch(page)
  await page.route(/^https?:/,route=>route.abort())
  await page.goto(file,{waitUntil:'domcontentloaded',timeout:240000})
  await page.waitForFunction(()=>window.inspectWorld&&document.getElementById('load')?.hidden,null,{timeout:240000})
  await page.evaluate(install)
  await page.evaluate(host=>{wire.add(0);const rtc=wire.transport(0,[0],host);window.Peer=rtc;if(window.Peer!==rtc)throw Error('Local signaling unavailable')},host)
  const q=exp=>page.evaluate(v=>window.inspectWorld(v),exp)
  await q("Object.assign(prefs,{cap:24,immortal:true,scale:540,detail:0,cinematic:false});applySettings(false)")
  await page.click('#chooseJapan');await page.click('#missionList button:enabled')
  await page.click(host?'#missionCreate':'#missionJoin')
  await page.fill('#srName',host?'Juniper':'Rowan')
  const state=()=>q("[state,Campaign.current?.step?.id,Campaign.current?.cinema,Campaign.current?.stageTime,Campaign.current?.skip,Campaign.current?.counter,Campaign.current?.done,$('srMessage').textContent.slice(0,55)]")
  const until=async(exp,timeout=55000)=>{
   try{await page.waitForFunction(v=>!!window.inspectWorld(v),exp,{timeout,polling:160})}
   catch(e){throw Error((host?'Host':'Guest')+' timeout '+exp+' '+JSON.stringify(await state())+' '+errors.slice(-2).join(' '))}
  }
  const image=async name=>page.screenshot({path:path.join(dest,name+'.jpg'),quality:90,timeout:60000})
  return {page,q,until,state,image}
 }
 // Two independent contexts, each with an isolated localStorage and renderer.
 const [h,g]=await Promise.all([boot(true),boot(false)])
 const both=fn=>Promise.all([h,g].map(fn))
 const match=expr=>both(c=>c.until(expr))
 const snap=async name=>record(name,{states:await both(c=>c.state())})
 const moveTo=(client,position)=>client.q("player.root.position.copy("+position+");player.vel.setScalar(0);updatePlayer(0)")
 const vote=async key=>{
  await match("Campaign.current?.cinema==='"+key+"'")
  await h.q("Campaign.input('Space',false)")
  await h.until("Campaign.current.cinema&&/1\\s*\\/\\s*2/.test(Campaign.current.skip)")
  assert.equal(await g.q("Campaign.current.cinema"),key)
  await g.q("Campaign.input('Space',false)")
  await match('!Campaign.current.cinema')
  await snap('Both votes accepted for '+key)
 }
 record('Both isolated game pages loaded')
 const offer=await h.page.evaluate(()=>wire.get(0).describe())
 const answer=await g.page.evaluate(o=>wire.get(0).describe(o),offer)
 await h.page.evaluate(a=>wire.get(0).pc.setRemoteDescription(a),answer)
 await both(c=>c.page.waitForFunction(()=>wire.all(),null,{timeout:20000}))
 await h.page.click('#srConnect')
 await h.until("$('srInvite').textContent.length===8")
 await g.page.fill('#srCode',await h.q("$('srInvite').textContent"))
 await g.page.click('#srConnect')
 await match("$('srPeople').children.length===2")
 await both(c=>c.page.click('#srReady'))
 await h.page.click('#srGo')
 await match("Campaign.active&&state==='play'")
 await snap('Room deployed')
 if(process.argv.includes('--lobby-only')){assert.deepEqual(errors,[]);write('preflight',result);return}
 await vote('opening')
 await match("Campaign.current.step.id==='landing'")
 await moveTo(g,'Campaign.current.point')
 await h.until('SquadActors.point(1)?.distanceTo(Campaign.current.point)<2.35')
 await g.until('!!SquadActors.point(0)')
 await g.q("Campaign.input('KeyE',false)")
 await match("Campaign.current.step.id==='trail'")
 await snap('Guest advanced both worlds')
 await h.q("Campaign.enter(7)")
 await match("Campaign.current.step.id==='trench'")
 await g.until("actors.slice(1).some(a=>a.hp>0&&a.pacific?.profile.role==='guard')")
 await snap('Trench and guards')
 await h.q("Campaign.save();Campaign.enter(8)")
 await match("Campaign.current.step.id==='radio'")
 let at=Date.now()
 await h.q("Campaign.action('checkpoint')")
 await match("Campaign.current.step.id==='trench'")
 timing.checkpointMs=Date.now()-at
 await snap('Checkpoint restored')
 await h.q("Campaign.enter(10)")
 await match("Campaign.current.step.id==='gate'")
 await moveTo(h,'Campaign.current.point')
 await h.q("Campaign.activate(0)")
 await vote('rescue')
 await match("Campaign.current.step.id==='rescue'&&Campaign.current.stats.rescued===10")
 await snap('Ten prisoners rescued')
 await h.q("Campaign.enter(12)")
 await match("Campaign.current.step.id==='return'")
 await both(c=>moveTo(c,'new V(-69,stairY(-69,51),51)'))
 // Airstrip ambush: both watch, both see thirty soldiers, guests can hit them.
 await h.q("Campaign.enter(14)")
 await vote('ambush')
 await match("Campaign.current.step.id==='ambush'&&actors.slice(1).filter(a=>a.hp>0&&a.pacific?.profile.role==='guard').length>=28")
 await g.until("Rescue.crew().every(a=>a.root.visible&&a.prop.visible)")
 await snap('Ambush fight synchronized')
 await h.image('ambush-host');await g.image('ambush-guest')
 await h.q("for(const a of Ambush.living())damage(a,500,player,eye(a));0")
 await match("Campaign.current.step.id==='extract'")
 assert.equal(await h.q('actors.length'),18)
 await snap('Ambush cleared')
 // Seed a formation on the airstrip. Keep the real approach, stairway and seat logic.
 await h.q(`ReturnParty.actors().forEach((a,i)=>{const p=TrailNavigation.safe(-66+i%3,52+Math.floor(i/3));a.root.position.copy(p);Escort.reset(a)});Campaign.enter(15)`)
 await match("Campaign.current.step.id==='extract'")
 await snap('Extraction synchronized')
 for(let n=0;n<100;n++){
  const tick=await h.q("(()=>{const s=Campaign.current;for(let j=0;j<12&&s.step.id==='extract';j++){elapsed+=1/15;Campaign.frame(1/15)}return [s.step.id,s.stats.boarded]})()")
  if(tick[0]==='board')break
  if(n%12===0)record('Boarding',{tick})
  await g.page.waitForTimeout(200)
 }
 await match("Campaign.current.step.id==='board'&&Boarding.active.seats.length===10")
 await snap('Ten passengers on board')
 await both(c=>moveTo(c,'Campaign.current.point'))
 await h.until('SquadActors.point(1)?.distanceTo(Campaign.current.point)<2.35')
 await g.q("Campaign.input('KeyE',false)")
 await match('Boarding.active.squad.includes(1)')
 await h.q("Campaign.input('KeyE',false)")
 await vote('ending')
 await match("Campaign.current.done&&!$('briefMenu').hidden")
 result.stats=await both(c=>c.page.evaluate(()=>wire.stats()))
 await g.image('finish-guest')
 await h.image('finish-host')
 assert.deepEqual(errors,[])
 result.passed=true;record('Finished')
 write('mission',result)
 write('failure',{resolved:true})
}
