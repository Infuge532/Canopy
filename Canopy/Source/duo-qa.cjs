// Keep the game's actual duoLink, validation, snapshots and room protocol.
// Local SDP exchange replaces public signaling. Each endpoint owns its WebGL world.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
async function signaling(){
 let rtc=window.pc=new RTCPeerConnection({iceServers:[]})
 const ch=rtc.createDataChannel('canopy-duo-v1',{negotiated:true,ordered:true,id:0})
 const listeners={},bridge={label:ch.label,serialization:'raw',dataChannel:ch,
  on(k,f){listeners[k]=f},get open(){return ch.readyState==='open'},send(s){ch.send(s)},close(){ch.close()}}
 let buffer=[];ch.onmessage=e=>listeners.data?listeners.data(e.data):buffer.push(e.data)
 ch.onclose=()=>listeners.close?.()
 window.Peer=class{
  constructor(){this.events={};queueMicrotask(()=>{this.events.open();if(this.host)this.events.connection(bridge);listeners.open();for(let data of buffer)listeners.data(data)})}
  on(k,f){this.events[k]=f}
  get host(){return Boolean(window.isHost)}
  connect(){return bridge}
  disconnect(){}
  destroy(){rtc.close()}
 }
 window.describePeer=async offer=>{
  if(offer)await rtc.setRemoteDescription(offer)
  await rtc.setLocalDescription(offer?await rtc.createAnswer():await rtc.createOffer())
  if(rtc.iceGatheringState!=='complete')await new Promise(r=>rtc.onicegatheringstatechange=()=>rtc.iceGatheringState==='complete'&&r())
  return rtc.localDescription.toJSON()
 }
}
;(async()=>{
 let b=await chromium.launch({channel:'chrome',headless:true,args:['--allow-loopback-in-peer-connection','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 let errors=[],log=[]
 try{
 const context=await b.newContext({viewport:{width:890,height:560}})
 let boot=async host=>{
  let p=await context.newPage()
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,260))})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
  if(!process.argv.includes('--probe')){
  await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'After')+'.html').href,{timeout:95000})
  await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:100000})
  }
  await p.evaluate(signaling);await p.evaluate(h=>window.isHost=h,host)
  return {p,q:s=>p.evaluate(s=>window.inspectWorld(s),s),until:async s=>{
    try{await p.waitForFunction(s=>!!window.inspectWorld(s),s,{timeout:20000});log.push(s)}
    catch{throw Error('Timed out '+s+' '+JSON.stringify(await p.evaluate(()=>window.inspectWorld('[state,basin?.ready,basin?.paused,basin?.clock,basinPeer.hp]'))))}
  }}
 }
 const h=await boot(true),g=await boot(false)
 let offer=await h.p.evaluate(()=>describePeer()),answer=await g.p.evaluate(o=>describePeer(o),offer)
 await h.p.evaluate(a=>pc.setRemoteDescription(a),answer)
 console.log('candidates',offer.sdp.match(/a=candidate:/g)?.length,answer.sdp.match(/a=candidate:/g)?.length,offer.sdp.includes('.local'))
 await Promise.all([h,g].map(c=>c.p.waitForFunction(()=>pc.connectionState==='connected',null,{timeout:8500})))
 if(process.argv.includes('--probe')){console.log('RTC connected');return}
 // Buffer frames until both pages have registered their receiver.
 await Promise.all([h,g].map(c=>c.q("prefs.cap=24;prefs.immortal=true;startBasin(window.isHost?'host':'join','ABCDEFGH',window.isHost?'Juniper':'Rowan')")))
 await Promise.all([h,g].map(c=>c.until('basin?.ready')))
 await Promise.all([h,g].map(c=>c.q("requestPlay(false)")))
 await Promise.all([h,g].map(c=>c.until("state==='play'&&!basin.paused&&basin.clock>.1")))
 console.log('Connected',await h.q('basin.peerName'),await g.q('basin.peerName'))
 if(!process.argv.includes("--village-only")){
 await g.q("inputAction('KeyP',true);inputAction('KeyP',false)")
 await h.until("basinPeer.viewIndex===1&&basinPeer.models?.clones[1].visible")
 await g.q("inputAction('Digit8',true);inputAction('Digit8',false)")
 await h.until("basinPeer.viewIndex===3&&basinPeer.models?.clones[3].visible")
 await g.q("inputAction('Digit2',true);inputAction('Digit2',false)")
 await h.until("basinPeer.viewIndex===0")
 await g.q("inputAction('Digit0',true);inputAction('Digit0',false)")
 await h.until('basinPeer.combo?.length===4')
 await g.q("inputAction('Digit2',true);inputAction('Digit2',false)")
 await h.until('!basinPeer.combo')
 await g.q("place(player,-17,13.59);yaw=0;pitch=-.16")
 await h.until("basinPeer.root.position.distanceTo(shutters[0].point)<2.3")
 await g.q("roomFocus=shutters[0];useRoom()")
 await Promise.all([h,g].map(c=>c.until('shutters[0].t===0')))
 await g.q("roomFocus=shutters[0];useRoom()")
 await h.until('shutters[0].t===1')
 await g.q("place(player,-15.02,7.56);roomFocus=seats.find(s=>s.kind==='cot');useRoom()")
 await h.until('basinPeer.sitting?.[1]===1')
 await g.q("inputAction('Space',true)")
 await h.until('basinPeer.sitting?.[2]===1')
 await g.q("inputAction('KeyE',true)")
 await h.until("!basinPeer.sitting")
 await g.q("let p=gear.find(o=>o.kind==='lamp').g.position;place(player,p.x,p.z+1.13)")
 await h.until("basinPeer.root.position.distanceTo(gear.find(o=>o.kind==='lamp').g.position)<2.3")
 await g.q("nearItem=gear.find(o=>o.kind==='lamp');takeItem();takeItem()")
 await g.until("stock.lamp===1&&!gear.find(o=>o.kind==='lamp').g.visible")
 await h.until("!gear.find(o=>o.kind==='lamp').g.visible")
 await h.q("nearItem=gear.find(o=>o.kind==='lamp');takeItem()")
 assert.equal(await h.q('stock.lamp'),0)
 await h.q("basin.clock=basinCycle-.05")
 await g.until("basin.day===2&&gear.find(o=>o.kind==='lamp').g.visible")
 await h.q("let t=[...woods.values()].find(t=>t.position.distanceTo(camera.position)<18);window.testTree=t;place(player,t.position.x+1,t.position.z);requestField('chop',t)")
 for(let i=1;i<=3;i++){
  await g.until("cuts.get("+JSON.stringify(await h.q("testTree.id"))+")==="+i)
  if(i<3){await h.p.waitForTimeout(655);await h.q("requestField('chop',testTree)")}
 }
 assert.equal(await h.q("stock.wood"),3)
 await g.until("[...woods.values()].some(o=>o.fall)")
 let id=await h.q("let f=[...fieldObjects.values()].find(o=>o.type==='fire');place(player,f.position.x+1,f.position.z);requestField('pack',f);f.id")
 await g.until("!fieldObjects.has("+JSON.stringify(id)+")")
 await h.q("let a=actors[1],p=player.root.position;place(a,p.x+.83,p.z);a.generation=(a.generation||0)+1;publishBasin()")
 await g.until('actors[1].hp>0&&actors[1].generation>0')
 await h.q("let a=actors[1];damage(a,105,player,a.head.getWorldPosition(new V()))")
 await g.until("actors[1].hp===0&&actors[1].broken")
 await h.until("[...fieldObjects.values()].some(o=>o.type==='body'&&o.id.startsWith('body1/'))")
 await g.until("[...fieldObjects.values()].some(o=>o.type==='body'&&o.id.startsWith('body1/'))")
 await h.q("let o=[...fieldObjects.values()].find(o=>o.type==='body'&&o.id.startsWith('body1/'));place(player,o.position.x+.8,o.position.z);requestField('lift',o)")
 await g.until("basinPeer.lifting&&basinPeer.carrySupports")
 await h.q("requestField('drop',carrying)")
 await g.until("carrySettling.size===1")
 await g.until("carrySettling.size===0&&!basinPeer.lifting")
 await h.q("showMenu('paused')")
 await g.until('basin.paused')
 await h.q("requestPlay(false)")
 await g.until('!basin.paused')
 }
 // Only the joining player approaches the village. Verify host-side perception,
 // door ownership, remote animation, open passage and guest health changes.
 await g.q("place(player,-140,101.6);yaw=0;pitch=-.1;updatePlayer(0)")
 await h.until("basinPeer.armedShown&&villagers[0].mode==='home'")
 await h.q("for(let i=0;i<800;i++){stepVillagers(1/60);stepHomeDoors(1/60)}")
 const sample="JSON.stringify([villagers.slice(0,5).map(r=>[r.mode,r.hp,!!r.remote]),homeDoors.slice(0,4).map(d=>d.phase)])"
 console.log('Village host',await h.q(sample))
 await g.p.waitForTimeout(830);console.log('Village guest',await g.q(sample))
 await g.until("homeDoors[0].phase==='locked'&&villagers[0].mode==='shelter'&&villagers[4].mode==='away'")
 await g.q("let d=homeDoors[0];place(player,d.c.x,d.point.z+1.6);yaw=0;pitch=-.11;updatePlayer(0)")
 await h.until("nearThreshold(basinPeer,homeDoors[0])")
 await g.p.keyboard.press('e')
 await g.until("!!breachChoice")
 await g.p.keyboard.press('1')
 await g.until("breachPlay?.method===0&&player.root.visible===false")
 await h.until("otherBreach?.method===0&&!breachPlay&&player.root.visible")
 await Promise.all([h,g].map(c=>c.until("homeDoors[0].broken&&homeDoors[0].closed===0&&!breachPlay&&!otherBreach&&player.root.visible")))
 await g.q("const r=villagers[4];let p=r.root.position;place(player,p.x,p.z+1.65);updatePlayer(0)")
 await h.until("basinPeer.root.position.distanceTo(villagers[4].root.position)<2.1")
 await g.q("residentHit(villagers[4],41)")
 await Promise.all([h,g].map(c=>c.until("villagers[4].hp===59")))
 console.log('Guest and host confirmed door, camera, actor and civilian state')
 await h.q("let a=actors[1];place(a,-140,98);a.generation=(a.generation||0)+1;let v=a.root.position.clone().add(new V(0,1.16,0)),from=v.clone().add(new V(0,0,-2));let contact=clothRay(a,new T.Ray(from,new V(0,0,1)),4);if(!contact)throw Error('Contact failed');for(let i=0;i<300;i++){clearCondition(a);noteCondition(a,player,contact);if(a.condition.yielded)break}a.hp=59;publishBasin()")
 await g.until("actors[1].condition?.yielded&&actors[1].wounds.length===1&&!!actors[1].discard")
 console.log('Patrol condition replicated')
 await g.q("takeToken(1)")
 await h.until("basinPeer.take210?.name==='DrawDisc'&&basinPeer.trailArt?.[1].visible")
 await g.q("holsterToken()")
 await h.until("!basinPeer.take210&&!basinPeer.trailArt[1].visible")
 // A client-only bear encounter and both item types replicate to a distant host.
 await g.q("place(player,77,78);yaw=0;pitch=-.071;updatePlayer(0);openForest()")
 await h.until("Math.abs(basinPeer.root.position.x-77)<.3")
 await g.until("forestBears[0].root.visible")
 await g.q("let b=forestBears[0];strikeWild({b,at:b.root.position.clone().addScaledVector(upAxis,1),side:1},false)")
 await Promise.all([h,g].map(c=>c.until("forestBears[0].hp===116")))
 await g.q("place(player,68,90);pitch=-1.1;updatePlayer(0);openForest()")
 await h.until("Math.abs(basinPeer.root.position.x-68)<.3")
 await g.q("let p=player.root.position.clone();p.y+=.05;issueTrail({op:'stick',p:p.toArray(),v:[0,1,0]})")
 await Promise.all([h,g].map(c=>c.until("thrownTokens.size===1&&trailStock[1][1]===2")))
 await g.q("issueTrail({op:'signal'})")
 await Promise.all([h,g].map(c=>c.until("!thrownTokens.size")))
 await g.q("let p=castVector();issueTrail({op:'cast',p:p.p.toArray(),v:p.v.toArray()})")
 await Promise.all([h,g].map(c=>c.until("thrownTokens.size===1&&trailStock[1][0]===3")))
 await Promise.all([h,g].map(c=>c.until("!thrownTokens.size")))
 console.log('Wildlife and field effects replicated')
 assert.deepEqual(errors,[])
 const stats=await h.p.evaluate(async()=>Array.from((await pc.getStats()).values()).filter(r=>r.type==='data-channel').map(r=>[r.messagesSent,r.messagesReceived,r.bytesSent,r.bytesReceived]))
 await g.q("leaveBasin()");await h.until("basin===null")
 console.log('Local WebRTC passed',log.length,'conditions',stats,errors.slice(0,2))
 fs.writeFileSync(process.argv.includes('--village-only')?'Checks/duo-village.json':'Checks/duo.json',JSON.stringify({log,stats,errors},null,2));assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
