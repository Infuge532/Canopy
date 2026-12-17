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
 let b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--allow-loopback-in-peer-connection','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 let errors=[],log=[]
 try{
 const context=await b.newContext({viewport:{width:890,height:560}})
 let boot=async host=>{
  let p=await context.newPage()
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,260))})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
  if(!process.argv.includes('--probe')){
  await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'Field0')+'.html').href,{timeout:95000})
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
 const rows=await h.q("actors.slice(1).filter(a=>a.hp).map(a=>[dist(player,a),dist(basinPeer,a)])")
 console.log('Host distances',rows)
 assert(rows.length>=3&&rows.every(row=>Math.min(...row)>58))
 await g.until("actors.slice(1).filter(a=>a.hp>0).length>=3")
 await Promise.all([h,g].map(c=>c.q("elapsed=7;basin.clock=7")))
 await h.q("for(let i=0;i<8;i++)damage(basinPeer,17,actors[1])")
 await g.until('player.hp===100&&!!prefs.immortal')
 await g.q('prefs.immortal=false')
 await h.q("for(let i=0;i<8;i++)damage(basinPeer,17,actors[1])")
 await g.until('player.hp<100')
 const hp=await g.q('player.hp')
 assert(hp>=74&&hp<100)
 await h.until('basinPeer.hp<100')
 await g.q('prefs.immortal=true;applySettings(false)')
 await h.until('basinPeer.hp===100')
 await g.p.keyboard.press('m')
 await h.until('basin.paused')
 const freeze=await h.q('basin.clock')
 await new Promise(resolve=>setTimeout(resolve,390))
 assert.equal(await h.q('basin.clock'),freeze)
 await g.p.keyboard.press('m')
 await h.until('!basin.paused&&basin.clock>'+freeze)
 console.log('Duo health, map pause and resume passed')
 assert.deepEqual(errors,[])
 const stats=await h.p.evaluate(async()=>Array.from((await pc.getStats()).values()).filter(r=>r.type==='data-channel').map(r=>[r.messagesSent,r.messagesReceived,r.bytesSent,r.bytesReceived]))
 await g.q("leaveBasin()");await h.until("basin===null")
 console.log('Local WebRTC passed',log.length,'conditions',stats,errors.slice(0,2))
 const name=process.argv[2]||'Field0';if(!/^[a-zA-Z0-9-]+$/.test(name))throw Error('Invalid trial name')
 fs.writeFileSync('../../evidence/'+(name==='Field0'?'duo':'duo-'+name)+'.json',JSON.stringify({rows,hp,log,stats,errors},null,2));assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
