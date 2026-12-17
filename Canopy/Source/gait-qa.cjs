const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
require('./mission-qa.cjs')(async({p,q,snap,out})=>{
 await q("Theatre.hide();StoryLobby.start('solo');state='play';prefs.immortal=true;Campaign.input('Space',false);state='paused'")
 const r=await q(`(()=>{
   const samples=[]
   for(const speed of [0,1.45,3.6,0]){
    player.vel.set(0,0,-speed)
    let ys=[],roll=[],stride=[]
    for(let k=0;k<225;k++){
     animateActor(player,1/60,speed)
     if(k<89)continue
     let test=new T.Object3D()
     CapturedStride.eye(player,test,1,0)
     ys.push(test.position.y);roll.push(test.rotation.z);stride.push(player.motionSample[0])
    }
    const metrics=v=>({range:Math.max(...v)-Math.min(...v),maxJump:Math.max(...v.slice(1).map((x,i)=>Math.abs(x-v[i])))})
    samples.push({speed,bob:metrics(ys),roll:metrics(roll),hips:metrics(stride)})
   }
   return {active:CapturedStride.enabled,samples}
  })()`)
 fs.writeFileSync(path.join(out,'gait.json'),JSON.stringify(r,null,1))
 console.log(JSON.stringify(r))
 assert(r.active)
 for(const test of r.samples){
  assert(test.bob.maxJump<.018&&test.roll.maxJump<.013&&test.hips.maxJump<.14)
  if(test.speed)assert(test.bob.range>.008&&test.hips.range>.04)
  else assert(test.bob.range<.001)
 }
})
