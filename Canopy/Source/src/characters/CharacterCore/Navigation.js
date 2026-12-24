// Conservative walking grid sampled from the original game's deck, terrain,
// rotated wall and trunk tests. Nodes are metres in world space. Use short
// local searches and defer to the actual continuous movement test at runtime.
const TrailNavigation=(()=>{
 let sceneGrid=null
 const step=.5
 // The grid covers one mission area at a time.
 let ox=-82,oz=-18,width=229,depth=191,total=width*depth
 function area(x=-82,z=-18,w=229,d=191){ox=x;oz=z;width=w;depth=d;total=w*d;sceneGrid=null}
 const point=i=>new V(ox+(i%width)*step,sceneGrid.y[i],oz+Math.floor(i/width)*step)
 const index=p=>Math.round((p.x-ox)/step)+Math.round((p.z-oz)/step)*width
 function build(){
  const open=new Uint8Array(total),y=new Float32Array(total)
  for(let i=0;i<total;i++){
   let x=ox+i%width*step,z=oz+Math.floor(i/width)*step
   y[i]=stairY(x,z)
   const [u,v]=wallSlide(x,y[i],z,.29,1.6)
   if(Math.abs(u-x)+Math.abs(v-z)<.01&&y[i]>-.93)open[i]=1
  }
  // On the ridge, stay off banks that a player would slide back down.
  // Nobody but the player climbs, so tower platforms are not walkable ground.
  if(ridgeLand)for(let i=0;i<total;i++)if(open[i]&&ridgeLand.perch(ox+i%width*step,oz+Math.floor(i/width)*step))open[i]=0
  if(ridgeLand)for(let b=1;b<depth-1;b++)for(let a=1;a<width-1;a++){
   const i=b*width+a
   if(open[i]&&ridgeLand.deck(ox+a*step,oz+b*step)===undefined&&Math.hypot(y[i+1]-y[i-1],y[i+width]-y[i-width])>.86)open[i]=0
  }
  for(const o of solids){
   const r=o.r+.295
   if(o.x+r<ox||o.x-r>ox+(width-1)*step||o.z+r<oz||o.z-r>oz+(depth-1)*step)continue
   for(let b=Math.max(0,Math.ceil((o.z-r-oz)/step));b<=Math.min(depth-1,(o.z+r-oz)/step);b++)
    for(let a=Math.max(0,Math.ceil((o.x-r-ox)/step));a<=Math.min(width-1,(o.x+r-ox)/step);a++){
     const i=b*width+a
     if(o.top<y[i]+.23||o.bottom>y[i]+1.6)continue
     if((a*step+ox-o.x)**2+(b*step+oz-o.z)**2<r*r)open[i]=0
    }
  }
  return sceneGrid={open,y}
 }
 function nearest(p){
  const g=sceneGrid||build()
  let cx=clamp(Math.round((p.x-ox)/step),0,width-1),cz=clamp(Math.round((p.z-oz)/step),0,depth-1),best=-1,d=Infinity
  for(let k=0;k<=16;k++){
   for(let b=-k;b<=k;b++)for(let a=-k;a<=k;a++){
    if((Math.abs(b)!==k&&Math.abs(a)!==k)||cx+a<0||cz+b<0||cx+a>=width||cz+b>=depth)continue
    const j=cx+a+(cz+b)*width
    if(g.open[j]&&a*a+b*b<d){d=a*a+b*b;best=j}
   }
   if(best!==-1&&d<=(k+1)**2)return best
  }
  return best
 }
 // The search's own memory, kept between searches. A cell counts as untouched
 // until its mark is this search's number, so nothing has to be wiped first.
 let mark,via,cost,search=0
 const heapF=[],heapI=[]
 function push(f,i){
  let n=heapI.length
  while(n){const up=(n-1)>>1;if(heapF[up]<=f)break;heapF[n]=heapF[up];heapI[n]=heapI[up];n=up}
  heapF[n]=f;heapI[n]=i
 }
 function pop(){
  const top=heapI[0],f=heapF.pop(),i=heapI.pop(),size=heapI.length
  if(size){
   let n=0
   for(;;){let k=2*n+1;if(k>=size)break;if(k+1<size&&heapF[k+1]<heapF[k])k++;if(heapF[k]>=f)break;heapF[n]=heapF[k];heapI[n]=heapI[k];n=k}
   heapF[n]=f;heapI[n]=i
  }
  return top
 }
 function path(from,to){
  const g=sceneGrid||build(),a=nearest(from),b=nearest(to)
  if(a<0||b<0)return []
  if(mark?.length!==total){mark=new Uint32Array(total);via=new Int32Array(total);cost=new Float32Array(total);search=0}
  const now=(search+=2),bx=b%width,bz=Math.floor(b/width)
  heapF.length=heapI.length=0
  via[a]=a;cost[a]=0;mark[a]=now;push(0,a)
  while(heapI.length){
   const i=pop()
   // A cell bettered while it waited is in the heap twice; the first out was the better.
   if(mark[i]===now+1)continue
   mark[i]=now+1
   if(i===b){
    const trail=[]
    for(let j=b;j!==a;j=via[j])trail.push(point(j))
    if(!trail.length)trail.push(point(a))
    return trail.reverse()
   }
   const ix=i%width
   for(let u=1;u>=-1;u--)for(let v=-1;v<=1;v++){
    const j=i+u+v*width
    if(!g.open[j]||Math.abs(ix-j%width)>1||i===j)continue
    const rise=Math.abs(g.y[j]-g.y[i])
    if(rise>.57||(u&&v&&(!g.open[i+u]||!g.open[i+v*width])))continue
    const c=cost[i]+(u&&v?1.414:1)+rise*1.2+Math.max(0,-g.y[j])*1.4,seen=mark[j]>=now
    if(seen&&c+.0001>=cost[j])continue
    via[j]=i;cost[j]=c;mark[j]=now;push(c+Math.hypot(j%width-bx,Math.floor(j/width)-bz),j)
   }
  }
  return []
 }
 function safe(x,z){const i=nearest({x,z});return i===-1?null:point(i)}
 return {build,safe,path,area,reset:()=>sceneGrid=null}
})()
