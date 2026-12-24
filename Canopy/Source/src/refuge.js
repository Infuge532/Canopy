// A home has a permanent world-space threshold even when its terrain tile sleeps.
// Only the authority plans routes. Display peers interpolate the resulting poses.
const homeDoors=[],civilStates=['daily','home','woods','inside','shelter','away','down','visit','return']
function buildHomeDoor(c){
 const z=c.z+2.929,point=new V(c.x,c.h+1.12,z)
 const d={id:homeDoors.length,c,point,leaves:[],phase:'open',closed:0,broken:false,scene:null}
 homeDoors.push(d)
 const seedBefore=seed
 for(const side of [-1,1]){
  const leaf=group(scene,c.x+side*.879,c.h,z)
  leaf.userData.dynamic=true
  // A lattice door: cedar frame, paper above, boards below.
  const post=Nihon.mat('beam'),X=-side*.44
  part(leaf,Nihon.mat('shoji'),X,1.45,0,.8,1.5,.014);part(leaf,Nihon.mat('sugi'),X,.37,0,.8,.68,.04)
  for(const e of [-.415,0,.415])part(leaf,post,X+e,1.134,0,e?.066:.03,2.258,.067)
  for(const y of [.05,.74,2.22])part(leaf,post,X,y,0,.87,.09,.075)
  for(let i=1;i<6;i++)part(leaf,post,X,.74+i*.245,0,.82,.022,.04)
  for(const e of [-.21,.21])part(leaf,post,X+e,1.48,0,.022,1.45,.04)
  if(side<0)part(leaf,splitWood,.865,1.135,.044,.065,2.252,.034)
  part(leaf,blackMetal,-side*.746,1.05,.074,.07,.26,.079)
  part(leaf,iron,-side*.712,1.15,.119,.14,.041,.038)
  consolidate(leaf)
  // Reserve the full hinge sweep in the static spatial grid, then narrow
  // to the panel. A slight center overlap keeps the closed seam opaque.
  const o=barrier(c.group,side*.44,1.135,2.49,1.12,2.27,1.16)
  o.w=.45;o.d=.05
  d.leaves.push({side,leaf,o})
 }
 seed=seedBefore
 setHomePanels(d,0)
}
function setHomePanels(d,value,take){
 d.closed=clamp(value)
 for(let {side,leaf,o} of d.leaves){
  // Open leaves fold flush to the inner sides of the entrance.
  leaf.rotation.y=-side*(take?take.control(side<0?6:7):1.552*(1-smooth(d.closed)))
  leaf.updateMatrixWorld(true)
  o.low=d.c.h;o.high=d.c.h+2.27
  // The world bucket covers both orientations. The narrow phase follows the leaf.
  o.c=cos(leaf.rotation.y);o.s=sin(leaf.rotation.y)
  o.x=leaf.position.x-side*.438*o.c;o.z=leaf.position.z+side*.438*o.s
  for(let m of leaf.children){
   if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
   m.userData.extent=(m.userData.extent||new T.Box3()).copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)
  }
 }
}
// The battering ram opens a barred house. The host decides; a guest only feels it.
function ramDoor(at){
 for(const d of homeDoors){
  if(d.phase!=='locked'&&d.phase!=='locking'||d.scene||hypot(at.x-d.point.x,at.z-d.point.z)>1.25||abs(at.y-d.point.y)>1.4)continue
  ImpactFX.sound('woodBreak',d.point,1.3,60)
  if(!basin?.guest){d.broken=true;d.phase='broken';setHomePanels(d,0);renderer.shadowMap.needsUpdate=true}
  return 1
 }
 return 0
}
function resetRefuge(){
 resetBreach()
 for(let d of homeDoors){
  Object.assign(d,{phase:'open',broken:false,scene:null,visitor:null})
  setHomePanels(d,0)
 }
 for(let r of villagers){
  let town= Math.floor(r.id/5),i=r.id%5
  const home=homeDoors[town*4+(town?[3,0,2,1,0]:[0,2,3,1,0])[i]]
  Object.assign(r,{home,hp:100,mode:'daily',route:[],panic:0,peek:.035*(i+1),
    visitIn:13+i*6,stuck:0,fallen:0,remote:null,injured:0})
  if(r.villager)residentRevive(r)
  r.figure.rotation.set(0,PI,0);r.figure.position.set(0,0,0)
  r.root.rotation.x=r.root.rotation.z=0
  r.shadow.visible=true
 }
}
function weaponShown(){return player.hp>0&&!carrying&&!restingAt&&!useFX&&!bearGrip&&(!!heldToken||!unarmed&&(weapon===1||weapon===2||belt[weapon-3]==='axe'||BatteringRam.held()))}
function localSight(r,a){
 if(!a||a.hp<=0)return false
 const p=r.root.position,q=a.root.position,dx=q.x-p.x,dz=q.z-p.z,dist2=dx*dx+dz*dz
 if(dist2>17*17||abs(p.y-q.y)>4)return false
 if(dist2>10&&-dx*sin(r.root.rotation.y)-dz*cos(r.root.rotation.y)<.07*sqrt(dist2))return false
 const eye=p.clone();eye.y+=1.51*r.size
 const dir=q.clone().sub(eye);dir.y+=a.player?1.32*stance:1.32
 const distance=dir.length()
 return obstacle(eye,dir.normalize(),distance)>=distance-.14
}
function seesThreat(r){
 if(weaponShown()&&localSight(r,player))return player
 if(basin?.duo&&basinPeer.armedShown&&localSight(r,basinPeer))return basinPeer
 for(let a of actors)if(!a.player&&localSight(r,a))return a
 return null
}
function homeOccupied(d){
 const occupied=a=>a?.hp>0&&abs(a.root.position.x-d.c.x)<3.78&&a.root.position.z>d.c.z-3.15&&a.root.position.z<d.c.z+3.48
 return occupied(player)||basin?.duo&&occupied(basinPeer)||villagers.some(r=>r.hp>0&&abs(r.root.position.x-d.c.x)<1.15&&abs(r.root.position.z-d.point.z)<1.09)
}
// Half-metre navigation cells. Corners are checked independently to avoid a
// diagonal shortcut through a wall or the end of a porch rail.
function planRefuge(r,dest,forest=false){
 const t=r.town,origin=r.root.position,n=145,mid=72
 const id=(x,z)=>Math.round((x-t.x)*2)+mid+n*(Math.round((z-t.z)*2)+mid)
 const xy=i=>[t.x+(i%n-mid)*.5,t.z+(Math.floor(i/n)-mid)*.5]
 const begin=id(origin.x,origin.z),end=id(dest.x,dest.z)
 const blocks=solids.filter(o=>abs(o.x-t.x)<37+o.r&&abs(o.z-t.z)<37+o.r)
 const memo=new Int8Array(n*n)
 function clear(i){
  if(i<0||i>=memo.length||i%n===0||i%n===n-1)return false
  if(memo[i])return memo[i]>0
  const [x,z]=xy(i),y=solidY(x,z),[u,v]=wallSlide(x,y,z,.273,1.65)
  const free=abs(x-u)+abs(z-v)<.001&&y>-.08&&!blocks.some(o=>o.top>y+.2&&o.bottom<y+1.6&&(o.x-x)**2+(o.z-z)**2<(o.r+.29)**2)
  memo[i]=free?1:-1
  return free
 }
 const cost=new Float32Array(n*n).fill(Infinity),prev=new Int32Array(n*n).fill(-1),queue=[[begin,0]],closed=new Uint8Array(n*n)
 cost[begin]=0
 let best=begin,near=Infinity
 for(let tries=0;queue.length&&tries<9000;tries++){
  let k=0
  for(let i=1;i<queue.length;i++)if(queue[i][1]<queue[k][1])k=i
  let [cur]=queue[k];queue[k]=queue.at(-1);queue.pop()
  if(closed[cur])continue
  closed[cur]=1
  let gap=hypot(cur%n-end%n,Math.floor(cur/n)-Math.floor(end/n))
  if(gap<near){near=gap;best=cur}
  if(cur===end||forest&&gap<2)break
  for(let sx=-1;sx<=1;sx++)for(let sz=-1;sz<=1;sz++){
   const next=cur+sx+sz*n
   if(closed[next]||!clear(next)||sx&&sz&&(!clear(cur+sx)||!clear(cur+sz*n)))continue
   const g=cost[cur]+(sx&&sz?1.414:1)
   if(g>=cost[next])continue
   cost[next]=g;prev[next]=cur
   queue.push([next,g+1.07*hypot(next%n-end%n,Math.floor(next/n)-Math.floor(end/n))])
  }
 }
 if(best!==end&&!forest)return []
 let path=[]
 for(let i=best;i>=0&&i!==begin;i=prev[i]){
  let [x,z]=xy(i);path.push(new V(x,solidY(x,z),z))
 }
 path.reverse()
 if(!forest)path.push(dest)
 return path
}
function seekWoods(r,source){
 const t=r.town,p=r.root.position,away=p.clone().sub(source?.root?.position||new V(t.x,0,t.z))
 const options=[[33,-4],[-33,-3],[1,33],[1,-33],[33,12],[-33,-10]]
 options.sort((a,b)=>(b[0]-a[0])*away.x+(b[1]-a[1])*away.z)
 r.mode='woods';r.stuck=0;r.route=[]
 let far=0
 for(let [x,z] of options){
  const route=planRefuge(r,new V(t.x+x,0,t.z+z),true),last=route.at(-1)
  if(!last)continue
  let range=hypot(last.x-t.x,last.z-t.z)
  if(range>far){r.route=route;far=range}
  if(far>29)break
 }
}
function goHome(r,visit=false){
 const d=r.home,c=d.c
 if(d.phase!=='open'||d.broken||d.visitor&&d.visitor!==r)return false
 const entry=new V(c.x,c.h,c.z+4.75)
 const path=planRefuge(r,entry)
 if(!path.length)return false
 r.route=path.concat([new V(c.x,c.h,c.z+3.1),new V(c.x,c.h,c.z+1.36),new V(c.x-.66,c.h,c.z+.44)])
 d.visitor=r;r.mode=visit?'visit':'home';r.stuck=0
 return true
}
function frighten(r,source){
 if(r.hermit){r.scared=elapsed+6;return}
 if(!r.hp||['home','woods','away','shelter'].includes(r.mode))return
 r.greeting=r.wave=r.pause=0;r.panic=.31
 if(r.mode==='inside'||r.mode==='visit'){r.mode='home';return}
 if(r.mode==='return'){r.route=[];if(r.home.visitor===r)r.home.visitor=null}
 if(r.id%5===4||!goHome(r))seekWoods(r,source)
}
function residentRoute(r,dt){
 const p=r.root.position,d=r.home
 if(r.mode==='daily'){
  r.visitIn-=dt
  if(r.visitIn<=0){r.visitIn=39;if(!goHome(r,true))return false}
  else return false
 }
 if(r.mode==='inside'){
  if((r.pause-=dt)<=0){
   r.mode='return'
   r.route=planRefuge(r,r.path[r.next])
   if(!r.route.length){r.mode='inside';r.pause=3}
  }
 } // Shelter is persistent. The resident stays visible in the room after entry.
 const hurry=r.mode==='woods'||r.mode==='home'
 const target=r.route[0]
 r.panic=max(0,r.panic-dt)
 r.pace=mix(r.pace,target&&r.panic<=.08?(hurry?3.73:r.speed)*residentStride(r):0,1-Math.exp(-dt*15))
 if(target){
  const dx=target.x-p.x,dz=target.z-p.z,l=hypot(dx,dz)
  const turn=faceAlong(dx,dz)-r.root.rotation.y
  r.root.rotation.y+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-dt*15))
  const f=min(1,dt*r.pace/max(.0001,l))
  const [x,z]=wallSlide(p.x+dx*f,p.y,p.z+dz*f,.207,1.6)
  r.stuck=hypot(x-p.x,z-p.z)<.002?r.stuck+dt:0
  p.set(x,solidY(x,z),z)
  if(l<.09)r.route.shift()
  if(r.stuck>1.2){
   r.stuck=0
   if(d.visitor===r)d.visitor=null
   if(hurry)seekWoods(r,player)
   else{r.route=[];r.mode='daily'}
  }
 }else if(r.mode==='home'){
  if(!homeOccupied(d)&&!d.broken){
   d.phase='locking';r.mode='shelter';r.root.rotation.y=PI
   if(p.distanceTo(player.root.position)<18)roomSound(d.point,'slide')
  }else if((r.stuck+=dt)>1.35){d.visitor=null;seekWoods(r,player)}
 }else if(r.mode==='woods')r.mode='away'
 else if(r.mode==='visit'){r.pause=6.5;r.mode='inside';r.root.rotation.y=PI}
 else if(r.mode==='return'){d.visitor=null;r.mode='daily';r.visitIn=33}
 return true
}
function animateResidentState(r,dt){
 r.gait+=dt*r.pace*4.99/r.size
 r.injured=max(0,r.injured-dt)
 if(!r.hp){
  r.fallen=clamp(r.fallen+dt/1.06)
  r.shadow.visible=r.fallen<.86
 }
 poseResident(r,0,dt)
}
function updateRefuge(r,dt,nearby){
 if(!r.hp||basin?.guest){
  r.time+=dt
  if(basin?.guest&&r.remote){
   const [x,y,z,yaw]=r.remote
   let p=r.root.position,k=1-Math.exp(-dt*19)
   p.lerp(new V(x,y,z),k)
   let turn=yaw-r.root.rotation.y;r.root.rotation.y+=Math.atan2(sin(turn),cos(turn))*k
  }
  if(r.root.visible)animateResidentState(r,dt)
  return true
 }
 if(r.mode==='daily'&&!nearby)return true
 r.time+=dt
 if((r.peek-=dt)<=0&&['daily','inside','return','visit'].includes(r.mode)){
  r.peek=.16
  const a=seesThreat(r)
  if(a)frighten(r,a)
 }
 if(!residentRoute(r,dt))return false
 if(r.root.visible)animateResidentState(r,dt)
 return true
}
function residentContact(ray,best,melee){
 let found=null
 for(let r of [...villagers,...hermits]){
  if(!r.hp||ray.distanceSqToPoint(r.root.position)>4)continue
  for(let [y,radius,amount] of [[1.57,.19,105],[1.23,.305,41],[.83,.268,36],[.37,.221,28]]){
   const center=r.root.position.clone();center.y+=r.size*y-(r.mode==='shelter'||r.mode==='away'?.14:0)
   const hit=ray.intersectSphere(new T.Sphere(center,radius+(melee?.1:0)),new V())
   if(hit&&hit.distanceTo(ray.origin)<best){best=hit.distanceTo(ray.origin);found={r,amount:melee?110:amount,point:hit}}
  }
 }
 return found
}
// Residents take the same damage, wounds and reactions as soldiers. `point`
// and `surface` come from the shot; a blast has neither.
function residentHit(r,n,a=player,point=null,surface=null,kind=null){
 if(Mango.active){Mango.hurt(r,a);return}
 if(!r.hp||r===meleeFX?.held)return
 if(a===player)GunFeel.mark(n===105?'head':'body')
 if(basin?.guest&&!r.hermit){tagBasin({t:'civil',i:r.id,n,w:surface?.gun||0,u:surface?.u||undefined,anchor:surface?.anchor});return}
 const headshot=n===105
 if(a?.player&&surface)n=CharacterCore.power(r,n,dist(r,a),surface)
 if(surface?.gun)n=gunPower(n,surface.gun,dist(r,a),r.hp,surface.count,gunFarOf(surface.u))
 if(surface?.u&&!headshot)n*=gunBoostOf(surface.u)
 CharacterCore.impact(r,surface?CharacterCore.zone(surface):headshot?'head':n===28?'leg':'torso',n)
 r.hp=headshot?0:max(0,r.hp-n);r.injured=.26
 impactMotion(r,a,point,n)
 if(!(kind==='blast'&&!r.hp&&prefs.effects>1))bloodHit(r,headshot?105:n,a,point,surface)
 if(point){if(takedown?.a!==r)particles(point,true,12);syncImpact(r,headshot?105:n,point,surface?.anchor)}
 if(r.hp){
  if(surface?.anchor)addClothMark(r,surface.anchor)
  frighten(r,a);return
 }
 if(a===player)GunFeel.mark('kill')
 LegendKills.mark(r,surface?.gun,a)
 residentDown(r,a)
 if(headshot)breakCostume(r)
}

