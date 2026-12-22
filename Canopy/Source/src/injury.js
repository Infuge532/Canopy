function stationGuard(a,i){
let site=destinations[i-8]
if(site){
let z=site.z+(site.kind==='station'?.71:site.kind==="cells"?.84:site.kind?-1.06:rand(-6,6))
let x=site.kind?site.x+1.41:cutX(site,z)
a.post=new V(x,0,z);place(a,x,z);a.root.rotation.y=PI
}else{
let theta=(i-14)*PI/2+.57
patrolBeyond(a,cos(theta)*38,sin(theta)*38)}
}
function patrolBeyond(a,x,z){
for(let j=0;j<46;j++){
let X=x+rand(-4,4),Z=z+rand(-4,4)
if(bank(X,Z)<1.1||reserved(X,Z,1.5)||solids.some(o=>hypot(X-o.x,Z-o.z)<o.r+.75))continue
a.post=new V(X,0,Z);place(a,X,Z);a.roving=true;return}
a.post=new V(x,0,z);place(a,x,z);a.roving=true}
function outerPatrol(a,dt){
let u=player.root.position,d=dist(nearestSurvivor(a),a)
const sight=patrolSight()
if(a.roving&&!onIsle(u.x)&&hypot(u.x,u.z)>32&&d>max(48,sight)){
let angle=actors.indexOf(a)*1.571+round*.74
patrolBeyond(a,u.x+cos(angle)*23,u.z+sin(angle)*23)
return}
const reach=Ambush.active?70:Ridge.active?80:onIsle(u.x)?a.perch?120:88:33
a.root.visible=a.shadow.visible=d<max(sight,reach)
if(d>=reach){
 a.target=null;fieldHealth.focus(a,null)
 if(!basin&&d>=sight&&!a.alerted||fieldHealth.quiet()||Skydive.hidden()){a.accum=0;return}
 // Offscreen travel uses the same pursuit and collision routine in short batches.
 a.accum=(a.accum||0)+dt
 if(a.accum<.19)return
 let delta=a.accum;a.accum=0;thinkAI(a,delta);return
}
a.accum=(a.accum||0)+dt
if(a.accum<(d>19?.093:d>10?.049:.018))return
let delta=a.accum;a.accum=0;thinkAI(a,delta)}


const shards=[],fragmentShape=new T.IcosahedronGeometry(1,0)
function throwPiece(p,m,s,flightTime,velocity,ratio=.58){
let o=mesh(scene,fragmentShape,m)
o.position.copy(p);o.scale.set(s,s*ratio,s*.51)
shards.push({o,velocity,flightTime,spin:rand(-9,9)})
if(shards.length>154)scene.remove(shards.shift().o)}
function restoreCast(a){LegendKills.clear(a);a.pendingCut=false;healCut(a);resetCostume(a)}
function fallenContact(a,p,head,ray){
let f=a.fall
corpseHit(a.load||a,ray,p)
if(head&&!a.broken){breakCostume(a);headBurst(a,forward(),p)}
contactSpray(p);if(f.landed)wetSurface(p,.255)
f.settleAt=f.time+.13
if(f.time>=3.9)f.time=3.6
let n=f.body.reduce((q,b)=>b.p.distanceToSquared(p)<q.p.distanceToSquared(p)?b:q)
n.old.addScaledVector(forward(),-.015);n.old.y-=.009}
function birdFall(b,p){
CharacterCore.impact(b,'torso',100)
b.alive=false;b.velocity=new V(-sin(b.i*1.93+now*.34)*3.6,.22,cos(b.i*1.93+now*.34)*2.96)
fieldRig.begin(b,avianSegments(b),b.velocity)
b.age=0;b.settled=false
for(let j=0;j<12;j++){
throwPiece(p,j%3?b.wing:b.feather,rand(.026,.081),rand(1.3,2.53),new V(rand(-1.56,1.56),rand(.19,2.05),rand(-1.75,1.75)),.21)
shards.at(-1).feather=true}
particles(p,true,3);hit=.16;$('mark').style.color='#f3c08d'}
function collapseBird(b,dt){
if(b.settled){fieldRig.release(b);return}
fieldRig.restore(b)
let p=b.bird.position
b.age+=dt;b.velocity.y-=dt*8.62
b.bird.rotation.z+=dt*3.74;b.bird.rotation.x=sin(b.age*5.3)*.77
b.wings.forEach((g,i)=>g.rotation.z=(i?1:-1)*(.29+.71*smooth(b.age*2)+sin(b.age*24)*.3))
let dest=wallRay(p,b.velocity.clone().normalize(),dt*b.velocity.length()+.01)
if(dest<=dt*b.velocity.length()){b.velocity.set(0,-.1,0);p.y+=.04}
else p.addScaledVector(b.velocity,dt)
fieldRig.solve(b,dt,1.18)
let floor=max(0,solidY(p.x,p.z))
for(let c of camps)if(abs(c.x-p.x)<3.9&&abs(c.z-p.z)<3.23&&p.y>c.h+2.6)floor=c.h+(c.kind==='cells'?3.12:3.84-.25*abs(p.x-c.x))
if(p.y<=floor+.084){
p.y=floor+.084;b.bird.rotation.set(-.15,b.bird.rotation.y,1.42)
b.settled=true;fieldRig.release(b)
if(!floor)splash(p.x,p.z,.58)
else if(floor<solidY(p.x,p.z)+.16)impactPuff(p,2)}}
function resetDamage(){
wipeMarks()
for(let b of flight){fieldRig.attach(b,'bird',b.bird);b.alive=true;b.settled=false;b.bird.rotation.set(0,0,0)}
for(let f of shards)scene.remove(f.o)
shards.length=0}
function updateDamage(dt){
followSoil()
for(let b of flight)if(!b.alive)collapseBird(b,dt)
for(let i=shards.length-1;i>=0;i--){
let f=shards[i],p=f.o.position
f.flightTime-=dt
if(f.flightTime<0){scene.remove(f.o);shards.splice(i,1);continue}
if(f.still)continue
f.velocity.y-=dt*(f.feather?3.2:11)
p.addScaledVector(f.velocity,dt)
f.o.rotation.x+=f.spin*dt;f.o.rotation.z+=dt*5
let y=max(0,solidY(p.x,p.z))+.023
if(p.y<y){p.y=y;f.velocity.y*=-.18;f.velocity.multiplyScalar(.49);f.still=abs(f.velocity.y)<.14}}}
function foldFox(f,dt){
if(f.cargo?.owner||carrySettling.has(f.cargo))return
let {root,body,bones:b,size}=f,p=root.position
f.age+=dt
let fall=smooth(f.age/.61),sink=smooth(f.age/.34),relax=smooth((f.age-.38)/.82)
if(f.age<.58){
let d=dt*f.speed*(1-fall)*.56
let x=p.x+sin(root.rotation.y)*d,z=p.z+cos(root.rotation.y)*d
if(!reserved(x,z))p.set(x,stairY(x,z)+.02,z)}
body.rotation.z=f.side*(1.49*fall+.14*sin(PI*fall))
body.rotation.x=.176*sin(PI*sink)-.068*fall
let dx=sin(root.rotation.y)*.28,dz=cos(root.rotation.y)*.28
let tilt=Math.atan2(solidY(p.x+dx,p.z+dz)-solidY(p.x-dx,p.z-dz),.56)
body.rotation.x-=fall*clamp(tilt,-.42,.42)
body.position.y=size*(.744-.31*sink-.22*fall+.06*sin(fall*PI))+.029*max(0,sin((f.age-.57)*22))*Math.exp(-7*max(0,f.age-.57))*fall
b[1].rotation.x=mix(f.startHead,.69,fall)
b[1].rotation.z=-f.side*.56*relax
b[2].rotation.y=f.tail+sin(f.age*7.4)*.33*(1-relax)
b[3].rotation.x=.38*fall
for(let j=0;j<4;j++){
let k=4+j*3,s=j<2?1:-1
let curl=smooth((f.age-(j%2)*.08)/.36)
b[k].rotation.x=mix(f.pose[j],-s*(.51-.19*relax),curl)
b[k+1].rotation.x=mix(f.knees[j],s*(1.12-.51*relax),curl)
b[k+2].rotation.x=-s*.37*curl}
if(!f.landed&&fall>.83){f.landed=true;impactPuff(p,4);wetSurface(p,.22);noise(244,.088,.158)}}
