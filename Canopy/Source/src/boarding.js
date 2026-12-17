// A passenger has one owner at a time: escort, approach, stairway or bench.
// Store bench indices, never object handles. Rebuild an interrupted approach on load.
const Boarding=(()=>{
 let seats=[],squad=[],riser=null,lead=null,staged=null,door,start,clock=0,wake=0
 function clear(s){
  seats=[];squad=[];riser=lead=staged=null;clock=wake=s.engineWash=0
  Climb.hide()
 }
 const players=s=>s.members.length?s.members.map(r=>r.id):[0]
 const waiting=s=>players(s).filter(n=>!squad.includes(n))
 const crew=()=>ReturnParty.actors()
 function enter(s,st){
  if(st.id!=='extract'&&st.id!=='board')return
  door=new V(-67.6,stairY(-67.6,50.55),50.55)
  Climb.show(door);start=Climb.start(door)
  if(staged){
   seats=staged.seated.slice();squad=[];staged=null
  }
  for(const i of seats)ReturnParty.freeze(crew()[i])
  if(st.id==='extract'){
   s.blocked=true
   if(!seats.length)Campaign.say('extract')
  }else{
   s.point.copy(start)
   s.objective='Board the extraction aircraft'
  }
  counter(s)
 }
 function counter(s){
  s.stats.boarded=seats.length
  const n=players(s).length
  s.counter=s.step.id==='board'?'Squad aboard   '+(n-waiting(s).length)+'/'+n:'Passengers aboard   '+seats.length+'/10'
 }
 function next(){
  const members=crew()
  const eligible=members.map((a,i)=>({i,a,d:a.root.position.distanceTo(start)}))
   .filter(x=>!seats.includes(x.i)&&x.i!==riser?.i)
   .sort((a,b)=>a.d-b.d)
  const candidate=eligible[0]
  if(!candidate||candidate.d>11)return
  ReturnParty.freeze(candidate.a)
  lead={i:candidate.i,age:0}
 }
 function board(s,dt){
  const rows=crew()
  if(!lead&&clock>1.2&&(!riser||riser.t>1.15))next()
  if(lead){
   const a=rows[lead.i]
   lead.age+=dt
   const ready=Escort.follow(a,start,dt,{speed:2.45,radius:.18,focus:door})
   if(!riser&&ready){
    riser={i:lead.i,t:0};lead=null
   }else if(lead.age>10&&!ready){
    const behind=TrailNavigation.safe(start.x-.9,start.z+.82)
    if(behind)StoryCast.deploy(a,behind,-PI/2)
    lead.age=0;Escort.reset(a)
   }
  }
  if(riser){
   const a=rows[riser.i]
   riser.t+=dt
   Climb.frame(a,door,riser.t,dt)
   if(riser.t>=Climb.duration){
    seats.push(riser.i);riser=null
    counter(s)
    if(!Campaign.guest()&&seats.length%5===0)Campaign.save()
   }
  }
 }
 function finish(s){
  if(s.cinema||s.done||seats.length!==10||waiting(s).length||Campaign.guest())return
  s.flags.board=true;s.engineWash=0;Climb.hide();Flight.begin(s,true)
 }
 function tick(s,dt){
  if(s.cinema||s.done)return
  if(s.step?.id==='home'){
   const d=player.root.position.distanceTo(Flight.craft.position)
   s.engineWash=.36*smooth((43-d)/31);return
  }
  if(!['extract','board'].includes(s.step?.id))return
  clock+=dt
  s.engineWash=.36+.26*smooth(clock/8)
  if(s.step.id==='extract'&&!Campaign.guest()&&seats.length<10)board(s,dt)
  if(Campaign.guest()&&riser)Climb.frame(crew()[riser.i],door,riser.t,dt)
  const n=players(s).length
  for(const i of seats)Flight.passenger(crew()[i],n,i,dt,clock)
  counter(s)
  if(s.step.id==='extract'){
   s.blocked=true
   if(seats.length===10&&!Campaign.guest()){
    s.flags.extract=true
    Campaign.enter(s.index+1);Campaign.save()
   }
  }else{
   if(squad.includes(s.room?.local||0))s.hint='Waiting for squad'
   finish(s)
  }
 }
 function interact(s,st,who){
  if(st.id!=='board')return
  s.consume=true
  if(seats.length!==10||!waiting(s).includes(who))return
  squad.push(who);counter(s);finish(s)
 }
 function snapshot(){return {seated:seats.slice(),squad:squad.slice(),r:riser&&[riser.i,riser.t]}}
 function sync(data){
  if(!data||!Campaign.guest())return
  seats=data.seated;squad=data.squad
  riser=data.r?{i:data.r[0],t:data.r[1]}:null
  for(const i of seats)ReturnParty.freeze(crew()[i])
  if(riser)ReturnParty.freeze(crew()[riser.i])
 }
 Campaign.register({enter,tick,clear,exit:clear,interact,
  save(s,out){out.board=snapshot()},
  restore(s,out){staged=out.board}
 })
 return {snapshot,sync,get active(){return {seats,squad,lead,riser,clock}}}
})()
