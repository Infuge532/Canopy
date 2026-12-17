// Shared survival rules. Coordinates are world metres, time is simulation time.
// Pausing freezes both grace periods. Loading a save keeps its elapsed time.
const runRules=DATA.survivalRules
const fieldHealth={
  recent:[],cause:'',hits:[],start:[],shrubs:new Map(),
  protected(){return !!basin&&elapsed<runRules.spawn.safeSeconds},
  quiet(){return !!basin&&elapsed<runRules.spawn.quietSeconds},
  reset(keepSpawn=false){
   this.recent.length=this.hits.length=0
   if(!keepSpawn)this.start.length=0
   this.cause=''
   $('impactArc').replaceChildren();$('downCause').textContent=''
   $('dmg').style.opacity=$('ping').style.opacity='0'
   $('startGrace').hidden=true
  },
  newRun(){
   this.reset()
   player.hp=runRules.capacity
   hunger=100;starve=0;guard=boost=intel=kills=0
   lastDamage=-10;hurt=stagger=0;collapse=null
   crouchLatch=false;toastTime=0;hideHUD=false
   $('hud').hidden=false
   this.start.push(player.root.position.clone())
   if(basin.duo)this.start.push(basinPeer.root.position.clone())
  },
  enforce(){
   if(!player||!prefs.immortal||basin?.ended||state==='lost')return
   player.hp=runRules.capacity
   if(collapse){
    collapse=null
    if(basin)basin.endDelay=0
    overlay.visible=player.root.visible=player.shadow.visible=true
    $('down').hidden=true;$('blackout').style.opacity='0'
    $('hud').hidden=state!=='play'||hideHUD||!!breachPlay
    this.reset(true)
   }
   hurt=stagger=0
  },
  incoming(amount,source,kind){
   if(prefs.immortal||this.protected())return 0
   if(kind||!source||source===player||source===basinPeer)return amount
   const h=this.recent
   while(h.length&&elapsed-h[0].t>=1)h.shift()
   const value=min(amount,max(0,runRules.rivals.damageLimit-h.reduce((s,v)=>s+v.n,0)))
   if(value>0)h.push({n:value,t:elapsed})
   return value
  },
  notice(source,kind,origin){
   const p=origin||source?.root.position
   const range=p?Math.round(player.root.position.distanceTo(p)):0
   const tag=source&&actors.indexOf(source)>0?(Campaign.active?'Soldier ':'Rival ')+String(actors.indexOf(source)).padStart(2,'0'):'Rival'
   this.cause=kind==='hunger'?'Cause of death · Starvation':
    kind==='wild'?'Killed by a bear':kind==='blast'?'Caught in a blast'+(p?' · '+range+' m':''):
    source?'Killed by '+tag+' with a rifle · '+range+' m':'Cause of death · Environmental injury'
   if(!player.hp)setText('downCause',this.cause)
   if(!p){noise(235,.39,.29);return}
   const d=p.clone().sub(player.root.position),bearing=Math.atan2(d.x,-d.z)
   const pan=Math.sin(bearing+yaw)
   noise(530,.46,.17,0,pan);noise(1640,.16,.08,.016,pan)
   const h=this.hits
   if(h.length>=5)h.shift().el.remove()
   const el=document.createElement('i');$('impactArc').append(el)
   h.push({t:elapsed,bearing,el})
   this.draw()
  },
  draw(){
   const h=this.hits
   while(h.length&&elapsed-h[0].t>.92)h.shift().el.remove()
   for(const a of h){
    a.el.style.transform='rotate('+(a.bearing+yaw)+'rad)'
    a.el.style.opacity=String(1-smooth((elapsed-a.t-.18)/.74))
   }
   const remaining=basin?Math.ceil(runRules.spawn.safeSeconds-elapsed):0
   const visible=remaining>0&&!prefs.immortal&&!hideHUD
   $('startGrace').hidden=!visible
   if(visible)setText('startGrace','PROTECTED   ·   '+remaining+' s')
  },
  plant(x,y,z,r,height,tile){
   if(height<.62)return
   const k=Math.floor(x/4)+','+Math.floor(z/4)
   let list=this.shrubs.get(k)
   if(!list)this.shrubs.set(k,list=new Set())
   const entry={x,y,z,r,height}
   list.add(entry)
   if(tile)(tile.coverNodes??=[]).push([k,entry])
  },
  release(tile){
   for(const [k,item] of tile.coverNodes||[]){
    const list=this.shrubs.get(k)
    if(list){list.delete(item);if(!list.size)this.shrubs.delete(k)}
   }
  },
  leafCover(o,b){
   const dx=b.x-o.x,dz=b.z-o.z,q=dx*dx+dz*dz
   if(q<.04)return 0
   let total=0
   for(let i=Math.floor((min(o.x,b.x)-1.7)/4);i<=Math.floor((max(o.x,b.x)+1.7)/4);i++)
   for(let j=Math.floor((min(o.z,b.z)-1.7)/4);j<=Math.floor((max(o.z,b.z)+1.7)/4);j++){
    const list=this.shrubs.get(i+','+j)
    if(!list)continue
    for(const p of list){
     const x=p.x-o.x,z=p.z-o.z,t=(x*dx+z*dz)/q
     if(t<=.005||t>=.995)continue
     const y=o.y+(b.y-o.y)*t-p.y
     if(y<0||y>p.height)continue
     const w=1-((x-t*dx)**2+(z-t*dz)**2)/(p.r*p.r)
     if(w>0)total+=w*min(.89,p.height*.39)*(.58+.42*sin(PI*y/p.height))
     if(total>=runRules.rivals.dense)return 1
    }
   }
   return total
  },
  screen(o,b){
   const dir=b.clone().sub(o),len=dir.length()
   if(len<.0001)return 0
   if(craftSmoked(o,b))return 1
   if(obstacle(o,dir.multiplyScalar(1/len),len)<len-.1)return 1
   return this.leafCover(o,b)
  },
  validSpawn(x,z){
   const minRange=runRules.spawn.minDistance
   if(this.start.some(p=>hypot(p.x-x,p.z-z)<minRange)||inVillage(x,z,4))return false
   const from=new V(x,stairY(x,z)+1.35,z)
   for(let a of basin.duo?[player,basinPeer]:[player]){
    if(!a.hp)continue
    const p=a.root.position
    if(hypot(x-p.x,z-p.z)<minRange)return false
    // Require actual solid cover, even if the player stands up.
    for(const height of [1.66,.91]){
     const v=p.clone().addScaledVector(upAxis,height).sub(from),d=v.length()
     if(obstacle(from,v.normalize(),d)>=d-.28)return false
    }
   }
   return true
  },
  focus(a,target){
   if(a.attending===target)return
   a.attending=target;a.seenAt=elapsed;a.attempts=0
   a.reactionDelay=runRules.rivals.reaction[prefs.difficulty]
  },
  chance(a,target,d,cover,skill){
   const movement=clamp(a.vel.length()/2.1)
   const aim=.46+.54*clamp(a.attempts/4)
   const distance=clamp(1-d/(skill.range*1.42),.21,1)
   return clamp(.81*aim*distance*(1-.35*movement)*(1-.83*cover)*(target.player||target.partner?skill.accuracy:1),.012,.78)
  }
}
