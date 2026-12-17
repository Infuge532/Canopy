// PeerJS 1.5.5 is bundled locally. Only an explicit Host or Join creates a peer.
function openDuoLink({host,code,onCode,onOpen,onMessage,onClose}){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const label='canopy-duo-v1'
  const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>alphabet[v&31]).join('')
  const limit=32768,encoder=new TextEncoder()
  const fits=s=>typeof s==='string'&&s.length<=limit&&
    (s.length<=limit/3||encoder.encode(s).byteLength<=limit)
  const serverError='Could not reach the room service. Check your connection and try again.'
  const timeout='The connection timed out. Check the room code or try another network.'
  const left='Your teammate disconnected.'
  let peer,channel,timer,connected=false,closed=false
  let credit=180,stamp=performance.now()

  function wait(ms,message){
    clearTimeout(timer)
    timer=setTimeout(()=>finish(message),ms)
  }
  function finish(message){
    if(closed)return
    closed=true
    clearTimeout(timer)
    window.removeEventListener('pagehide',close)
    channel?.close()
    peer?.destroy()
    if(message)onClose(message)
  }
  function close(){
    if(closed)return
    // Local teardown is silent. A short control frame helps the other end
    // leave promptly even if the browser delays ICE state notifications.
    if(channel?.open)try{channel.send('bye')}catch{}
    finish()
  }
  function send(value){
    if(closed||!connected||!channel.open||!value||typeof value!=='object'||Array.isArray(value))return false
    if(channel.dataChannel.bufferedAmount>limit*4)return false
    let text
    try{text=JSON.stringify(value)}catch{return false}
    if(!fits(text)||text[0]!=='{')return false
    try{channel.send(text);return !closed}catch{finish(left);return false}
  }
  function receive(text){
    if(closed||!connected)return
    if(text==='bye')return finish(left)
    // Raw frames allow us to cap bytes and burst rate before JSON decoding.
    const now=performance.now()
    credit=Math.min(180,credit+(now-stamp)*.12)
    stamp=now
    if(--credit<0||!fits(text)||text[0]!=='{')return
    let value
    try{value=JSON.parse(text)}catch{return}
    // Leave game-specific field and range checks to the protocol handler.
    if(!value||Object.getPrototypeOf(value)!==Object.prototype)return
    const stack=[[value,0]]
    while(stack.length){
      const [obj,depth]=stack.pop()
      if(depth>16)return
      for(const key of Object.keys(obj)){
        if(key==='__proto__'||key==='constructor'||key==='prototype')return
        const item=obj[key]
        if(item&&typeof item==='object')stack.push([item,depth+1])
        else if(typeof item==='number'&&!Number.isFinite(item))return
      }
    }
    onMessage(value)
  }
  function accept(c){
    if(!c)return finish(timeout)
    if(closed||channel||c.label!==label||c.serialization!=='raw'){
      c.close()
      return
    }
    channel=c
    wait(25000,timeout)
    c.on('error',()=>finish(connected?left:timeout))
    c.on('close',()=>finish(left))
    c.on('iceStateChanged',state=>{
      if(closed||!connected)return
      if(state==='disconnected')wait(12000,left)
      else if(state==='connected'||state==='completed')clearTimeout(timer)
      else if(state==='failed'||state==='closed')finish(left)
    })
    c.on('data',receive)
    c.on('open',()=>{
      if(closed||connected)return
      connected=true
      clearTimeout(timer)
      // The open RTC channel outlives signaling. Retire both room IDs so
      // the same code can't invite a third player into an active round.
      peer.disconnect()
      onOpen()
    })
  }
  function begin(){
    if(closed)return
    if(typeof window.Peer!=='function'||!window.RTCPeerConnection)
      return finish('Online play needs WebRTC. Try Chrome or Edge.')
    const room=host&&!code?randomCode():String(code??'').toUpperCase().replace(/[\s-]/g,'')
    if(room.length!==8||![...room].every(c=>alphabet.includes(c)))
      return finish('Enter the eight letters and numbers shown by the host.')
    const address=label+'-'+room
    window.addEventListener('pagehide',close)
    wait(15000,serverError)
    try{
      peer=new window.Peer(host?address:label+'-guest-'+randomCode()+randomCode(),{secure:true,debug:0})
    }catch{return finish(serverError)}
    peer.on('error',e=>{
      if(closed||connected)return
      const reason={
        'peer-unavailable':'Room unavailable. Check the code and ask the host to keep the room open.',
        'unavailable-id':'Room already open. Close the other session or wait a moment and try again.',
        'browser-incompatible':'This browser does not support online play. Try Chrome or Edge.',
        'webrtc':timeout
      }
      finish(reason[e.type]||serverError)
    })
    peer.on('disconnected',()=>{if(!connected)finish(serverError)})
    peer.on('close',()=>finish(connected?left:serverError))
    peer.on('call',call=>call.close())
    peer.on('connection',c=>host?accept(c):c.close())
    peer.on('open',()=>{
      if(closed)return
      if(host){
        wait(300000,'This room expired. Return to the lobby and try again.')
        onCode(room)
      }else{
        try{accept(peer.connect(address,{label,serialization:'raw',reliable:true}))}
        catch{finish(timeout)}
      }
    })
  }
  // Even validation failures arrive after the caller receives the handle.
  queueMicrotask(begin)
  return {send,close}
}
