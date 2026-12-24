// Co-op: what either player breaks, both see broken. node smash-duo-qa.cjs [Arena]
// Keep the game's actual duoLink, validation, snapshots and room protocol.
// Local SDP exchange replaces public signaling. Each endpoint owns its WebGL world.
const {chromium}=require('playwright'),{breaks}=require('./arena-harness.cjs'),assert=require('node:assert/strict'),fs=require('fs')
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
 let b=await chromium.launch({...(l=>fs.existsSync(l)?{executablePath:l}:{channel:'chrome'})(require('path').join(require('os').homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')),headless:true,args:['--allow-loopback-in-peer-connection','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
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

 for(const c of [h,g])await c.q(breaks);const st=c=>c.q("BK.state('town')"),wait=()=>h.p.waitForTimeout(700);let bad=0
 const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x)}
 for(const c of [h,g])await c.q("window.PANES=Smash.pieces.town.filter(p=>p.kind==='pane');0")
 const start=await st(h);ok('same windows',start===await st(g))
 const fire=(c,k,n)=>c.q(`(()=>{const p=PANES[${k}],f=p.c.clone().addScaledVector(p.n,.8),d=p.n.clone().negate();const n=${n};for(let i=0;i<n;i++){const w=new V(-p.n.z,0,p.n.x),r=(i+(n>1?1:0))*.055,o=w.multiplyScalar(cos(i*2.4)*r);o.y=sin(i*2.4)*r;resolveAttack(false,f.clone().add(o),d.clone(),30,0)}return Math.round(p.hp)+(p.broken?' shattered':'')})()`)
 for(const [n,c,k,m] of [['host cracks a window',h,0,1],['guest cracks a window',g,1,1],['guest shatters it',g,1,4],['host shatters the guest\'s other',h,2,5]]){const was=await st(h);const hp=await fire(c,k,m);await wait();const a=await st(h);ok(n,a===await st(g)&&a!==was&&(m===1||String(hp).includes('shattered')),'hp '+hp)}
 await h.q("Smash.boom(PANES[8].c.clone(),3);0");await wait();ok('host explosion',await st(h)===await st(g))
 await g.q("Smash.boom(PANES[14].c.clone(),3);0");await wait();ok('guest explosion',await st(h)===await st(g))
 // A house, by round, by ram and by grenade, from either side.
 const at="const wall=p=>Smash.debug.bodies(p).filter(b=>b.ram&&!b.fixed&&!b.film&&b.type==='plate'&&abs(b.F.a[2][1])<.3&&b.hi-b.lo>1.2).sort((a,b)=>b.F.h[0]*b.F.h[1]-a.F.h[0]*a.F.h[1])[0],p=Smash.pieces.town.filter(p=>p.auto&&!p.heavy&&p.walls.length>20&&wall(p))[K],b=wall(p),c=new V(...b.F.c),n=new V(...b.F.a[2]);"
 for(const [n,c,k,js] of [['host shoots a house',h,0,"for(let i=0;i<8;i++)resolveAttack(false,c.clone().addScaledVector(n,1),n.clone().negate(),30,0);"],['guest rams it',g,0,"c.y=b.lo+1.1;Smash.ram(c,n);"],['host rams another',h,2,"c.y=b.lo+1.1;Smash.ram(c,n);"],['guest blows up a third',g,3,"Smash.boom(c,5);"]]){const was=await st(h);await c.q('(()=>{'+at.replace('K',k)+js+'return 0})()');await wait();const a=await st(h);ok(n,a===await st(g)&&a!==was)}
 ok('no page errors',!errors.length,errors.slice(0,3).join(' | '));if(bad)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
