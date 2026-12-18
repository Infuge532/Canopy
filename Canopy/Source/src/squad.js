// A room keeps its signaling ID open while the host is accepting players.
// Transport matches Canopy's bundled PeerJS service. Only explicit Connect initiates network traffic.
const MissionRoom=(()=>{
 const data=DATA.squad,alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',label='canopy-pacific-v10'
 const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>alphabet[v&31]).join('')
 const name=v=>String(v||'').replace(/[^a-z0-9_ .-]/gi,'').trim().slice(0,16)||'Scout'
 const tier=n=>data.tiers.find(t=>n<=t.max)||data.tiers.at(-1)
 const legalVoice=i=>Number.isInteger(i)&&data.voices[i]?i:0
 const describe=(i,user,voice)=>({id:i,sign:data.callsigns[i],nick:name(user),voice:legalVoice(voice),ready:false})
 function create({host,nick,voice,room,difficulty,mission,notify,error,boot,receive,transport}){
  const id=host?(room||code()):room,channels=new Map(),people=new Map(),prefix=label+'-'+id
  let local=host?0:-1,peer,closed=false,pending,started=false,accept=true,level=difficulty
  const list=()=>Array.from(people.values())
  const ready=()=>people.size>1&&list().every(p=>p.ready)
  function close(){
   if(closed)return
   closed=true;clearTimeout(pending)
   for(const c of channels.values())c.close()
   channels.clear();peer?.destroy()
  }
  function fail(reason){if(!closed){close();error(reason)}}
  function send(msg,slot){
   if(closed)return
   const wire=JSON.stringify(msg)
   if(wire.length>58000)return
   for(const [key,c] of channels)if(c.open&&(slot===undefined||slot===key)){
    if(c.dataChannel?.bufferedAmount>224000&&msg.t==='play')continue
    try{c.send(wire)}catch{c.close()}
   }
  }
  function publish(){
   if(closed)return
   if(host)for(const key of channels.keys())if(people.has(key))send({t:'lobby',slot:key,list:list(),level,started,mission},key)
   notify(api)
  }
  function launch(){
   if(!host||!ready()||started)return
   started=true;accept=false;send({t:'start'});boot(api)
  }
  function toggle(){
   const self=people.get(local);if(!self||started)return
   if(host){self.ready=!self.ready;publish()}else send({t:'ready',value:!self.ready})
  }
  function acceptLink(c){
   if(closed||c.label!==label||!accept||channels.size>=(host?9:1)){c.close();return}
   let key=host?Array.from({length:9},(_,i)=>i+1).find(i=>!channels.has(i)):0
   channels.set(key,c)
   let credit=180,last=performance.now()
   const auth=setTimeout(()=>{if(host&&!people.has(key))c.close()},18000)
   c.on('open',()=>{if(!host)send({t:'join',nick,voice})})
   c.on('data',wire=>{
    const time=performance.now();credit=Math.min(180,credit+(time-last)*.09)-1;last=time
    if(credit<0||typeof wire!=='string'||wire.length>58000)return c.close()
    let m;try{m=JSON.parse(wire)}catch{return}
    if(!m||closed||channels.get(key)!==c)return
    if(host){
     if(m.t==='join'&&people.has(key))return
     if(m.t==='join'&&accept&&!people.has(key)){
      people.set(key,describe(key,m.nick,m.voice));clearTimeout(auth);publish()
      if(started)send({t:'start'},key)
     }else if(m.t==='ready'&&people.has(key)&&!started){people.get(key).ready=m.value===true;publish()}
     else if(m.t==='play'&&started&&people.has(key))receive(m.body,key)
    }else if(m.t==='lobby'&&Array.isArray(m.list)&&m.list.length<=10&&m.list.every(r=>r&&Number.isInteger(r.id)&&data.callsigns[r.id])){
     clearTimeout(auth);clearTimeout(pending);people.clear()
     for(const r of m.list)people.set(r.id,{...describe(r.id,r.nick,r.voice),ready:r.ready===true})
     if(!people.has(m.slot))return fail('Your place in the squad is no longer available.')
     local=m.slot;level=clamp(m.level|0,0,3);if(typeof m.mission==='string')mission=m.mission;publish()
    }else if(m.t==='start'&&!started&&people.has(local)){started=true;boot(api)}
    else if(m.t==='play'&&started)receive(m.body,0)
   })
   c.on('error',()=>c.close())
   c.on('close',()=>{
    clearTimeout(auth)
    if(closed||channels.get(key)!==c)return
    channels.delete(key)
    if(host){people.delete(key);publish()}else fail('Host disconnected. Rejoin at the next checkpoint.')
   })
  }
  const api={list,host,id,ready,close,launch,toggle,send:(body,to)=>send({t:'play',body},to),get local(){return local},get level(){return level},get mission(){return mission},get playing(){return started},accepting(v){if(host)accept=!!v},get tier(){return tier(people.size)}}
  if(host)people.set(0,describe(0,nick,voice))
  pending=setTimeout(()=>fail('No response from the room. Check the code and your connection.'),25000)
  try{
   const Peer=transport||window.Peer
   peer=new Peer(host?prefix:label+'-guest-'+code()+code(),{secure:true,debug:0})
   peer.on('error',e=>{if(!started||!host)fail(e?.type==='peer-unavailable'?'Room unavailable. Check the code or wait for a checkpoint.':'Could not reach the room service. Check your connection.')})
   peer.on('call',call=>call.close())
   peer.on('connection',c=>host?acceptLink(c):c.close())
   peer.on('open',()=>{
    if(closed)return
    if(host){clearTimeout(pending);publish()}
    else acceptLink(peer.connect(prefix,{label,serialization:'raw',reliable:true}))
   })
  }catch{fail('The room service could not start.')}
  return api
 }
 return {create,tier,describe,name}
})()
