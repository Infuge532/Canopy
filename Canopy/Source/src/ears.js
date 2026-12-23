// 2.29.0 Ears: how the AI hears footsteps. One set of rules for the PvP bots
// (pvpBots.js) and for soldiers and rivals (stride.js), kept apart from Hearing,
// which is what the player's own speakers play.
//  - Crouched, lying down or standing still makes no sound at all, whatever
//    the distance. That is how you get past somebody.
//  - Otherwise a sprint carries further than a jog and a jog further than a
//    walk, and every wall or floor in between takes some of it away.
//  - One step is not enough unless it is close: faint ones have to add up.
//  - What they get is a rough place, worse with distance and through walls.
//    They never aim or shoot by it. They look, or go and look.
const Ears=(()=>{
 // Metres in the open, for the sharpest ears. The player hears three times as far.
 const REACH={sprint:24,run:18,walk:11,crouch:0,prone:0}
 // What 0, 1, 2 and 3 walls or floors leave of that.
 const THROUGH=[1,.72,.5,.36]
 // The same lines Hearing.gait draws, so what you hear yourself do is what they hear.
 const gait=(speed,low=0,prone=0)=>speed<.48?'still':prone>.5?'prone':low>.5?'crouch':speed>5.6?'sprint':speed>3.9?'run':'walk'
 // Wall boxes between two pairs of ears, up to 3. A storey apart is one more.
 function layers(a,b,walls){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,len=hypot(x,y,z);if(len<1.2)return 0
  const lx=min(a.x,b.x),hx=max(a.x,b.x),lz=min(a.z,b.z),hz=max(a.z,b.z)
  let n=abs(y)>2.3?1:0
  for(const o of walls){
   const r=o.w+o.d;if(o.x+r<lx||o.x-r>hx||o.z+r<lz||o.z-r>hz)continue
   const px=a.x-o.x,pz=a.z-o.z,u=px*o.c-pz*o.s,w=px*o.s+pz*o.c,du=(x*o.c-z*o.s)/len||1e-9,dw=(x*o.s+z*o.c)/len||1e-9,dy=y/len||1e-9
   const i=(-o.w-u)/du,j=(o.w-u)/du,k=(-o.d-w)/dw,l=(o.d-w)/dw,e=(o.low-a.y)/dy,f=(o.high-a.y)/dy
   const start=max(min(i,j),min(k,l),min(e,f)),end=min(max(i,j),max(k,l),max(e,f))
   if(start<=end&&start>.25&&end<len-.25&&++n>=3)break
  }
  return min(n,3)
 }
 // One step, for one listener. `mem` is what they keep between steps ({sum,at}),
 // `now` is in seconds, `keen` is skill from 0 to 1. `wall` is only worked out
 // when the step could be heard at all. Returns how far off the guess is, in
 // metres, once they are sure; 0 until then.
 function step(mem,now,how,d,keen,wall){
  const open=(REACH[how]||0)*keen;if(d>=open)return 0
  const n=wall(),reach=open*THROUGH[n];if(d>=reach)return 0
  mem.sum=(mem.sum||0)*Math.exp(-max(0,now-(mem.at??now))/1.6)+.3+.9*(1-d/reach);mem.at=now
  return mem.sum<1?0:.7+d*.06+n*.6
 }
 return {REACH,gait,layers,step}
})()
