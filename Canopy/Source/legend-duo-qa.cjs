// Keep the game's actual duoLink, validation, snapshots and room protocol.
// Local SDP exchange replaces public signaling. Each endpoint owns its WebGL world.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
const local=require('path').join(require('os').homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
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
 let b=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--allow-loopback-in-peer-connection','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 let errors=[],log=[]
 try{
 const context=await b.newContext({viewport:{width:890,height:560}})
 let boot=async host=>{
  let p=await context.newPage()
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,260))})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
  if(!process.argv.includes('--probe')){
  await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'Legend')+'.html').href,{timeout:95000})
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
 // Either player's legendary kill has to look the same on both screens.
 const keys="(o=>{const l=[];o.root.traverse(m=>{if(m.isMesh)l.push(...[m.material].flat().map(x=>x.customProgramCacheKey().slice(0,8)))});return l.length>0&&new Set(l).size===1&&l[0]})"
 for(const [who,other,i,gun,look] of [[h,g,1,13,1],[g,h,2,13,1],[g,h,3,11,2]]){
  await h.q(`{const a=actors[${i}],p=${who===h?'player':'basinPeer'}.root.position;place(a,p.x+2,p.z);a.generation=(a.generation||0)+1;publishBasin()}0`)
  await g.until(`actors[${i}].hp>0&&actors[${i}].generation===${await h.q(`actors[${i}].generation`)}`)
  for(let n=0;n<6&&await h.q(`actors[${i}].hp>0`);n++){
   await who.q(`{const a=actors[${i}];if(a.hp>0)damage(a,41,player,a.chest.getWorldPosition(new V()),{part:0,gun:${gun}})}0`);await who.p.waitForTimeout(220)
  }
  for(const c of [h,g])await c.until(`actors[${i}].hp===0&&actors[${i}].legend===${look}&&${keys}(actors[${i}])==='legend${look}|'`)
  for(const c of [h,g])await c.until(`[...fieldObjects.values()].some(o=>o.type==='body'&&o.id.startsWith('body${i}/')&&o.legend===${look}&&${keys}(o)==='legend${look}|')`)
  console.log('ok   gun '+gun+' kill by the '+(who===h?'host':'guest')+' looks the same on both screens')
 }
 assert.deepEqual(errors,[]);console.log('all good')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
