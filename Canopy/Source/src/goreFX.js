// Shared, bounded contact dust. Opacity fades in the first few frames to
// soften sudden contacts. Sprite/material pairs are recycled after landing.
const impactDust=[]
let impactCursor=0,impactMap
function impactPuff(p,count=5){
 if(!impactMap)impactMap=canvasTex(96,96,c=>{
  const grad=c.createRadialGradient(48,48,1,48,48,47)
  grad.addColorStop(0,'rgba(202,191,159,.72)');grad.addColorStop(.48,'rgba(153,145,121,.33)');grad.addColorStop(1,'rgba(132,124,98,0)')
  c.fillStyle=grad;c.fillRect(0,0,96,96)
 })
 for(let i=0;i<count;i++){
  let id=impactCursor++%28,a=impactDust[id]
  if(!a){
   let o=new T.Sprite(new T.SpriteMaterial({map:impactMap,transparent:true,depthWrite:false}))
   scene.add(o);a=impactDust[id]={o,v:new V()}
  }
  a.age=0;a.duration=rand(.26,.49);a.o.visible=true;a.o.material.opacity=0
  a.o.position.copy(p);a.v.set(rand(-.54,.54),rand(.08,.62),rand(-.54,.54))
 }
}
function clearMist(){for(let a of impactDust)a.o.visible=false}
function tickMist(dt){
 for(let a of impactDust)if(a.o.visible){
  let t=(a.age+=dt)/a.duration
  if(t>=1){a.o.visible=false;continue}
  a.o.position.addScaledVector(a.v,dt);a.v.multiplyScalar(Math.exp(-2*dt))
  a.o.material.opacity=.47*smooth(t*9)*(1-t)**2
  a.o.scale.setScalar(.058+.38*smooth(t))
 }
}
