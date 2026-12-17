// Offline authority/replica checks using real game actors and a local message sink.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const dest=path.resolve('../../evidence/10/actors');fs.mkdirSync(dest,{recursive:true})
require('./mission-qa.cjs')(async({p,q})=>{
 await p.click('#chooseJapan');await p.click('#missionList button:enabled');await p.click('#missionSingle')
 await p.waitForFunction(()=>window.inspectWorld('Campaign.active'))
 if(await q('Campaign.cinematic'))await q("Campaign.input('Space',false)")
 const result=await q(`(()=>{
  state='paused';prefs.immortal=false
  const s=Campaign.current,wire=[]
  const roster=DATA.squad.callsigns.map((sign,id)=>({id,sign,nick:sign,voice:id,ready:true}))
  const room={host:true,local:0,list:()=>roster,send:(m,to)=>wire.push({m,to}),tier:MissionRoom.tier(10),accepting(){},close(){}}
  s.room=room;s.members=roster;s.scale=room.tier
  Campaign.enter(7)
  const group=StoryEncounter.living()
  const enemy=group[0],point=enemy.root.position
  player.root.position.copy(point).add(new V(0,0,3))
  enemy.root.visible=true;animateActor(enemy,.016,0)
  const m=SquadActors.local(s),accepted=[]
  for(let id=1;id<10;id++){
   const v=structuredClone(m)
   v.r[0]=point.x+(id-1)*.9;v.r[1]=point.y;v.r[2]=point.z+.92
   v.u=id===2?[1,.42,0,0]:null
   accepted.push(SquadActors.accept(s,id,v))
  }
  const bad=structuredClone(m);bad.r[0]=NaN
  const invalid=SquadActors.accept(s,1,bad)
  const member=StoryEncounter.targets()[1]
  const hp=enemy.hp
  const tag={kind:'actor-tag',seq:1,n:28,i:actors.indexOf(enemy),gen:enemy.generation}
  Campaign.receive(tag,1)
  const after=enemy.hp
  Campaign.receive(tag,1)
  const replay=enemy.hp===after
  damage(member,7,enemy)
  const hurt=wire.some(x=>x.to===1&&x.m.kind==='actor-hurt'&&x.m.value===7)
  const sync=JSON.parse(JSON.stringify(SquadActors.world(s,1)))
  const bytes=JSON.stringify(sync).length
  room.host=false;room.local=1
  Campaign.roster(room)
  const expected=sync.npc[0][2][4]
  enemy.hp=3
  SquadActors.apply(s,sync)
  const replicated=enemy.hp===expected
  const before=player.hp;guard=0;Campaign.receive({kind:'actor-hurt',i:tag.i,value:7},0)
  const injured=before>player.hp
  const stored=SquadActors.point(2)?.toArray()
  room.host=true;room.local=0;roster.pop()
  Campaign.roster(room)
  const removed=!SquadActors.point(9)
  Campaign.frame(.016)
  const out={accepted,stored,invalid,hp,after,replay,hurt,bytes,replicated,injured,removed,party:sync.party.length,npc:sync.npc.length}
  return out
 })()`)
 console.log(result)
 fs.writeFileSync(path.join(dest,'result.json'),JSON.stringify(result,null,2))
 assert.ok(result.accepted.every(Boolean)&&!result.invalid)
 assert.ok(result.stored&&result.party===10&&result.npc&&result.bytes<58000)
 assert.ok(result.replay&&result.hurt&&result.hp>result.after&&result.replicated&&result.injured&&result.removed)
 result.passed=true;fs.writeFileSync(path.join(dest,'result.json'),JSON.stringify(result,null,2))
},{build:'Actors10',evidence:'Actors10',timeout:240000,actionTimeout:90000}).catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1})
