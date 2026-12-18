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
  await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'After')+'.html').href+'?classic',{timeout:95000})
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
 // A guest's grenade tears a soldier apart on both machines. The guest then
 // picks a piece up, throws it, and both machines agree on where it lands.
 await Promise.all([h,g].map(c=>c.q("$('lobby').hidden=true;$('theatre').hidden=true;prefs.effects=2;setEffectsMode();if(Skydive.cinema||Skydive.air)Skydive.reset()")))
 await h.q(`(()=>{
  const limbs=()=>[...fieldObjects.values()].filter(o=>o.type==='limb')
  window.limbs=limbs
  for(const a of actors.slice(1)){a.hp=0;a.root.visible=a.shadow.visible=false}
  const p=basinPeer.root.position,a=actors[3]
  a.generation=(a.generation||0)+1;place(a,p.x+1.4,p.z-1.6);a.hp=100;a.target=null;a.think=99;a.cool=99
 })()`)
 await g.q("window.limbs=()=>[...fieldObjects.values()].filter(o=>o.type==='limb')")
 await g.until("actors[3].hp>0&&actors[3].root.position.distanceTo(player.root.position)<4")
 await g.q("(()=>{const a=actors[3].root.position;issueTrail({op:'stick',p:[a.x+.25,a.y+.4,a.z+.2],v:[0,1,0]})})()")
 await Promise.all([h,g].map(c=>c.until("thrownTokens.size===1")))
 await g.q("issueTrail({op:'signal'})")
 await Promise.all([h,g].map(c=>c.until("!thrownTokens.size&&limbs().length>=3")))
 const ids=await Promise.all([h,g].map(c=>c.q("limbs().map(o=>o.id).sort()")))
 assert.deepEqual(ids[0],ids[1])
 await Promise.all([h,g].map(c=>c.until("limbs().every(o=>!o.flight)&&[...fieldObjects.values()].some(o=>o.type==='body'&&o.cut)")))
 const at=c=>c.q("Object.fromEntries(limbs().map(o=>[o.id,o.root.position.toArray()]))")
 const apart=async()=>{const [a,b]=await Promise.all([at(h),at(g)]);return Math.max(...Object.keys(a).map(k=>Math.hypot(a[k][0]-b[k][0],a[k][2]-b[k][2])))}
 const agree=async()=>{let d;for(let i=0;i<40;i++){d=await apart();if(d<.05)return d;await h.p.waitForTimeout(50)}throw Error('pieces disagree '+d)}
 const first=await agree(),cut=await Promise.all([h,g].map(c=>c.q("[...fieldObjects.values()].find(o=>o.type==='body').cut")))
 assert.equal(cut[0],cut[1])
 await g.q("(()=>{const o=window.piece=limbs()[0],p=o.position;place(player,p.x,p.z+1);yaw=0;pitch=-.9;updatePlayer(.016)})()")
 const id=await g.q("piece.id")
 await h.until("basinPeer.root.position.distanceTo(fieldObjects.get('"+id+"').position)<2.5")
 await g.q("requestField('lift',piece)")
 await g.until("carrying===piece&&liftClock>.5")
 await h.until("fieldObjects.get('"+id+"').owner===2")
 await g.q("pitch=-.1;inputAction('Mouse0',true);inputAction('Mouse0',false)")
 await Promise.all([h,g].map(c=>c.until("fieldObjects.get('"+id+"').owner===0&&!fieldObjects.get('"+id+"').flight")))
 const second=await agree()
 console.log('Gibs replicated',{ids:ids[0],cut,first,second})
 assert.deepEqual(errors,[])
 const stats=await h.p.evaluate(async()=>Array.from((await pc.getStats()).values()).filter(r=>r.type==='data-channel').map(r=>[r.messagesSent,r.messagesReceived,r.bytesSent,r.bytesReceived]))
 await g.q("leaveBasin()");await h.until("basin===null")
 console.log('Local WebRTC passed',log.length,'conditions',stats,errors.slice(0,2))
 fs.writeFileSync('Checks/gibs-duo.json',JSON.stringify({log,stats,errors},null,2));assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
