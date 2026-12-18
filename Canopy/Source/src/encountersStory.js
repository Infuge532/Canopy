// Combat uses the same actor pool, collision and damage model as the original game.
// Only the host places waves. Health and accuracy tiers lock at chapter checkpoints.
const StoryEncounter=(()=>{
 let occupied=[],stage='',extra=false,lock=false,stageClock=0,remote=null
 const living=()=>occupied.map(i=>actors[i]).filter(a=>a.hp>0&&!a.condition?.yielded)
 const targets=()=>remote?.targets?.()||[player]
 function retire(){
  for(const i of occupied){
   const a=actors[i]
   releaseRagdoll(a);a.post=null;a.target=null;a.roving=false
   a.root.visible=a.shadow.visible=false;a.hp=0;a.fall=null
   StoryCast.release(a)
  }
  occupied=[];stage='';lock=extra=false;stageClock=0
 }
 function deploy(s,id,second=false){
  retire()
  const wave=s.mission.encounters?.[id]
  if(!wave)return
  stage=id;extra=second;lock=wave.required
  const roster=wave.positions
  const count=Math.min(actors.length-1,Math.ceil(roster.length*s.scale.count*(second?.48:1)))
  const used=[]
  for(let n=0;n<count;n++){
   const i=n+1,a=actors[i],base=roster[n%roster.length]
   let p
   for(let k=n<roster.length?0:1;k<35;k++){
    const turn=(n+k)*2.39996,r=1.22*Math.sqrt(k)
    p=TrailNavigation.safe(base[0]+r*cos(turn),base[1]+r*sin(turn))
    if(p&&p.distanceToSquared(player.root.position)>10&&used.every(v=>p.distanceToSquared(v)>1.18))break
   }
   if(!p)continue
   used.push(p);occupied.push(i)
   a.generation=(a.generation||0)+1
   place(a,p.x,p.z)
   StoryCast.guard(a,n%6)
   a.roving=false;a.post=p.clone();a.target=null
   a.root.rotation.y=Math.atan2(p.x-player.root.position.x,p.z-player.root.position.z)
   a.cool=1.1+(i%3)*.28;a.hp=100*(1+s.scale.health)
   a.root.visible=a.shadow.visible=dist(a,player)<33
  }
  if(lock)s.blocked=true
 }
 // A scripted scene placed these roster slots itself and owns their rules.
 function adopt(id,slots){occupied=slots;stage=id;lock=extra=false;stageClock=0}
 function enter(s,st,restored){
  if(restored){
   for(const i of occupied)StoryCast.guard(actors[i],(i-1)%6)
   s.blocked=lock;return
  }
  if(!Campaign.guest()&&s.mission.encounters?.[st.id])deploy(s,st.id)
  if(st.id==='gate'||st.id==='home')retire()
  if(st.id==='landing'){s.stats.food=0;guard=0}
 }
 function tick(s,dt){
  if(s.cinema||!stage||stage==='ambush'||stage==='ridge'||Campaign.guest())return
  stageClock+=dt
  if(!lock)return
  let live=living()
  if(!live.length&&s.members.length>=5&&!extra){deploy(s,stage,true);live=living()}
  if(!live.length){
   s.blocked=lock=false;s.hint='';s.objective='Reach the prison gate'
   s.flags.secured=true;return
  }
  s.blocked=true
  s.objective='Secure the prison compound'
  const pos=player.root.position
  const closest=live.reduce((a,b)=>dist(a,player)<dist(b,player)?a:b)
  s.hint=live.length+' remaining   /   '+Math.round(pos.distanceTo(closest.root.position))+' m'
  for(const a of live){
   if(stageClock>15&&elapsed-(a.arrival||0)>3&&dist(a,player)>9){
    a.post=s.point.clone();a.roving=false
   }
   if(dist(a,player)>45&&pos.distanceTo(s.point)<12||!Number.isFinite(a.root.position.y)||a.root.position.y< -5){
    const p=TrailNavigation.safe(s.point.x+6,s.point.z-3)
    place(a,p.x,p.z);StoryCast.guard(a,occupied.indexOf(actors.indexOf(a))%6);a.post=p
   }
  }
 }
 Campaign.register({enter,tick,
  save(s,extras){extras.encounter={occupied,stage,lock,extra,stageClock}},
  restore(s,extras){const a=extras.encounter;if(a){occupied=a.occupied;stage=a.stage;lock=a.lock;extra=a.extra;stageClock=a.stageClock}},
  clear:retire,exit:retire})
 return {living,targets,deploy,adopt,retire,bind(adapter){remote=adapter},remoteDamage(...args){return !!remote?.hurt?.(...args)},get slots(){return occupied}}
})()
