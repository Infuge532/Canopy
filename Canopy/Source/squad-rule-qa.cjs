const fs=require('node:fs'),{EventEmitter}=require('node:events'),assert=require('node:assert/strict')
const DATA={squad:require('../../data/squad.json')}
const MissionRoom=new Function('DATA','clamp',fs.readFileSync('src/squad.js','utf8')+';return MissionRoom')(DATA,(v,a,b)=>Math.max(a,Math.min(b,v)))
const peers=new Map()
class LocalChannel extends EventEmitter{
 constructor(o){super();this.label=o.label}
 send(wire){queueMicrotask(()=>this.other.emit('data',wire))}
 close(){if(this.closed)return;this.closed=true;this.emit('close');this.other.close()}
}
class RoomTest extends EventEmitter{
 constructor(id){super();this.id=id;peers.set(id,this);queueMicrotask(()=>this.emit('open'))}
 connect(id,o){
  const a=new LocalChannel(o),b=new LocalChannel(o)
  a.other=b;b.other=a;peers.get(id).emit('connection',b)
  queueMicrotask(()=>{a.open=b.open=true;a.emit('open');b.emit('open')})
  return a
 }
 destroy(){peers.delete(this.id)}
}
const frame=()=>new Promise(resolve=>setImmediate(resolve))
;(async()=>{
 let booted=0,delivered=0,errors=[],info=[]
 const make=(i,id)=>MissionRoom.create({host:!i,nick:'Tester '+i,voice:i,room:id,difficulty:2,notify(){},boot(){booted++},error:e=>errors.push(e),receive(){delivered++},transport:RoomTest})
 const host=make(0),rows=[host]
 for(let i=1;i<10;i++){
  rows.push(make(i,host.id));await frame()
  const r=rows.at(-1)
  assert.equal(r.local,i);assert.equal(host.list().length,i+1)
  assert.equal(r.list().length,i+1);assert.equal(host.tier.count,[1,1.4,1.9,1.9,2.4,2.4,2.8,2.8,3.2,3.2][i])
  info.push([i+1,r.list()[i].sign,r.tier.count])
 }
 for(let r of rows)r.toggle()
 await frame()
 assert(rows.every(r=>r.ready()))
 host.launch();await frame()
 assert.equal(booted,10)
 for(let r of rows.slice(1))r.send({echo:r.local})
 host.send({world:1});await frame()
 assert.equal(delivered,18)
 rows[3].close();await frame()
 assert.equal(host.list().length,9)
 host.accepting(true);const x=make(4,host.id);await frame()
 assert.equal(x.local,3);assert.equal(booted,11)
 assert.deepEqual(errors,[])
 for(let r of rows.slice(1))r.close();x.close();host.close()
 const out='../../evidence/1/'
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'room.json',JSON.stringify({test:'In-process transport fixture, no WebRTC',info,booted,delivered,errors},null,2));console.log('Roster, ready, launch, message routing, departure and replacement passed')
})().catch(e=>{console.error(e);process.exit(1)})
