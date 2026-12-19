// Rules for the added field supplies. The host owns thrown objects, snares,
// barricades and bear reactions. Guests send orders and receive the results.
// All timers use simulation time, so a paused game freezes them.
const craftState={rush:0,coffee:0,cloak:false,vest:false,shotAt:-10}
const craftLive=new Map(),craftMarks=new Map(),craftMists=[],craftRig=[]
let craftSerial=0,spy=0,spyLatch=false,fishing=null,craftGhost=null,craftMapTick=0,craftMarkEls=[],craftWatch=new Map()
const craftTexture=plumeMap()
const craftSmokeTime=10,craftSmokeSize=3.7,craftFlareTime=45,craftRingTime=14
const craftHeld=()=>{let k=weapon>2&&!unarmed&&!carrying?belt[weapon-3]:null;return k&&craftKinds.has(k)&&qty(k)>0?k:null}
const craftStory=()=>typeof Campaign!=='undefined'&&Campaign.active||TheatreWorld.active
const craftPan=p=>clamp(((p.x-camera.position.x)*cos(yaw)-(p.z-camera.position.z)*sin(yaw))/max(1,p.distanceTo(camera.position)),-.85,.85)
const craftSend=m=>sendBasin({t:'craft',...m})

// ---- Inventory -----------------------------------------------------------
function craftNearFire(){
 for(let o of fieldObjects.values())if(o.type==='fire'&&o.position.distanceTo(player.root.position)<3.4)return true
 return false
}
function craftBlocked(k){
 if(!craftKinds.has(k))return ''
 if(!qty(k))return 'Out of '+kitNames[k]
 if((k==='poultice'||k==='trauma')&&player.hp>=100)return 'Health full'
 if(k==='adrenaline'&&craftState.rush>0)return 'Already active'
 if(k==='coffee'){if(craftState.coffee>0)return 'Already active';if(!craftNearFire())return 'Brew coffee beside a campfire'}
 if(k==='patch'){if(!craftState.vest)return 'Wear a vest first';if(guard>=60)return 'Vest is in good shape'}
 return ''
}
const canCraft=k=>Object.entries(craftRecipes[k]||{}).every(([part,n])=>qty(part)>=n)
function craftMake(k){
 if(carrying||collapse||player.hp<=0||!craftRecipes[k])return
 if(!canCraft(k)){toast('Requires '+Object.entries(craftRecipes[k]).map(([p,n])=>n+' '+kitNames[p].toLowerCase()).join(' and '));return}
 for(let [p,n] of Object.entries(craftRecipes[k]))stock[p]-=n
 stock[k]++;tone(380,610,.09,.1);noise(540,.13,.14)
 toast(kitNames[k]+' crafted')
 if(state==='pack')inventoryView(k)
}
function craftUse(k){
 if(k==='cloak'){craftState.cloak=!craftState.cloak;noise(3100,.1,.24);toast(craftState.cloak?'Leaf cloak on':'Leaf cloak off')}
 else{
  stock[k]--
  if(k==='poultice')player.hp=min(100,player.hp+20)
  if(k==='trauma')player.hp=100
  if(k==='adrenaline'){craftState.rush=20;stride.cool=0}
  if(k==='coffee')craftState.coffee=240
  if(k==='patch')guard=min(60,guard+35)
  toast(kitNames[k]+'   /   '+(qty(k)||'None')+' left');tone(553,652,.09,.09)
  playItemUse(k)
 }
 if(state==='pack')inventoryView(k)
}
function craftStatus(){
 return [craftState.rush>0?'Adrenaline  '+Math.ceil(craftState.rush)+'s':'',craftState.coffee>0?'Coffee  '+Math.ceil(craftState.coffee)+'s':'',
  craftState.cloak?(craftCloaked()?'Cloaked':'Cloak  ·  Exposed'):'']
}
function craftInfo(){
 return {adrenaline:craftState.rush>0?Math.ceil(craftState.rush)+'s active':'',coffee:craftState.coffee>0?Math.ceil(craftState.coffee)+'s active':'',cloak:craftState.cloak?'Worn':''}
}
// Sprites ignore scene lights, so match haze to the time of day.
function craftDaylight(){
 if(!basin)return .8
 let t=basin.clock%basinCycle
 return mix(.8,.13,t<basinDay?smooth((t-basinDay+70)/70):1-smooth((t-basinCycle+45)/45))
}
const craftHunger=()=>craftState.coffee>0?.45:1

// ---- Sight ---------------------------------------------------------------
const craftCloaked=()=>craftState.cloak&&stock.cloak>0&&elapsed-craftState.shotAt>3.5
// Effective distance from a patrol to a target. Larger means harder to notice.
function craftReach(a,b,d){
 d*=LegendPowers.veilOf(b)
 if((b===player?craftCloaked():b===basinPeer&&b.cloaked))d/=.55
 if(a.lured>elapsed)d/=.55
 return d
}
function craftSmoked(a,b){
 for(let o of craftLive.values()){
  if(o.kind!=='smoke'||!(o.burst>0))continue
  let r=craftSmokeSize*.84*smooth(o.burst/1.3)*(1-smooth((o.burst-craftSmokeTime+.8)/.8)),c=o.p
  let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,q=dx*dx+dy*dy+dz*dz
  let t=q?clamp(((c.x-a.x)*dx+(c.y+1-a.y)*dy+(c.z-a.z)*dz)/q):0
  if((a.x+t*dx-c.x)**2+(a.y+t*dy-c.y-1)**2+(a.z+t*dz-c.z)**2<r*r)return true
 }
 return false
}

// ---- Throwing. Shares the Blender draw, aim and cast takes. ----------------
function craftDraw(kind){
 if(heldToken||useFX||rolling||traversal||carrying||cutting||placement||meleeFX||restingAt||exchange||clinch||reload||pickupTime>0||stride.swim)return
 shoot=aim=false;inspection=0;guideAge=0
 heldToken={kind:0,craft:kind,take:'DrawOrb',time:0,press:true,send:!keys.has('Mouse0'),released:false}
 noise(670,.079,.19)
}
function craftHandModel(o,sample,hold,pin){
 for(let k of craftThrown){
  let m=craftRig[k]
  if(!m){
   m=craftRig[k]=group(trailRig);let art=craftModel(k);m.add(art)
   art.position.y=-{smoke:.076,alarm:.074,flare:.1}[k];art.scale.setScalar(k==='alarm'?.82:.92)
  }
  m.visible=!pin&&hold?.craft===k&&!hold.released
  if(m.visible)trailPose(m,sample,14)
 }
}
function craftCast(kind,p,v){
 if(!qty(kind))return
 if(craftLive.size>=14)return toast('Wait for the others to burn out')
 stock[kind]--
 let m={op:'cast',kind,p:p.toArray(),v:v.toArray()}
 if(basin?.guest)craftSend(m);else craftOrder(m,1)
}
function craftAddThrown(m){
 if(craftLive.has(m.id))return
 let art=craftModel(m.kind);scene.add(art)
 craftLive.set(m.id,{id:m.id,kind:m.kind,side:m.side,p:new V().fromArray(m.p),v:new V().fromArray(m.v),time:0,burst:0,rest:false,art,beat:0})
}
function craftRemove(o){
 craftLive.delete(o.id);o.art.removeFromParent()
 if(o.cloud){o.cloud.g.removeFromParent();o.cloud.mat.dispose()}
}
function craftCloud(p){
 let mat=new T.SpriteMaterial({map:craftTexture,color:0xc9ccc6,transparent:true,depthWrite:false,opacity:0}),g=group(scene),puffs=[]
 g.position.copy(p)
 for(let i=0;i<24;i++){
  let a=i*2.4,r=sqrt((i+.5)/24),s=new T.Sprite(mat);s.center.set(.5,.5)
  g.add(s);puffs.push({s,x:r*cos(a),z:r*sin(a),y:.28+.95*((i*7)%11)/11,size:.8+.5*((i*5)%7)/7,spin:(i%2?1:-1)*(.07+.02*(i%5))})
 }
 return {g,mat,puffs}
}
function craftStepThrown(dt){
 for(let o of [...craftLive.values()]){
  o.time+=dt
  if(!o.rest){
   if(castStep(o,dt)&&o.p.distanceTo(camera.position)<12)noise(514,.089,.078)
   o.art.rotateX(dt*6.5);o.art.rotateZ(dt*4.3)
  }
  o.art.position.copy(o.p)
  if(o.rest&&!o.laid){o.laid=true;o.art.rotation.set(0,o.id*2.4,o.kind==='alarm'?0:PI/2-.12);o.p.y+=o.kind==='alarm'?-.05:-.03}
  let near=o.p.distanceTo(camera.position)
  if(o.kind==='smoke'){
   if(!o.burst&&o.time<1.1)continue
   if(!o.burst){o.cloud=craftCloud(o.p);noise(1900,.34/(1+near*.12),1.5,0,craftPan(o.p));noise(3600,.2/(1+near*.12),2.4,.1,craftPan(o.p))}
   o.burst+=dt
   let grow=smooth(o.burst/1.7),fade=1-smooth((o.burst-craftSmokeTime+1.2)/2.4),c=o.cloud
   c.g.position.copy(o.p);c.mat.color.setHex(0xc9ccc6).multiplyScalar(craftDaylight());c.mat.opacity=.86*smooth(o.burst/.5)*fade
   for(let q of c.puffs){
    let w=craftSmokeSize*(.25+.75*grow),size=craftSmokeSize*q.size*(.3+.7*grow)
    q.s.position.set(q.x*w*.78,.05+q.y*1.6*grow+.12*sin(o.burst*.6+q.x*5),q.z*w*.78)
    q.s.scale.setScalar(size)
   }
   if(o.burst>craftSmokeTime+1.2)craftRemove(o)
  }else if(o.kind==='alarm'){
   if(o.time<1.5)continue
   o.burst+=dt;o.beat-=dt
   if(o.rest)o.art.rotation.z=.07*sin(o.burst*71)
   if(o.beat<=0){
    o.beat=.16
    let v=.2/(1+near*.11);if(near<55){tone(2090,2050,v,.1,0,craftPan(o.p),'square');tone(2640,2600,v*.6,.08,.07,craftPan(o.p))}
    if(!basin?.guest)craftLure(o.p)
   }
   if(o.burst>craftRingTime)craftRemove(o)
  }else{
   if(o.time<.5)continue
   if(!o.burst){
    o.glow=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff4a30,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
    o.core=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffe0b4,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
    o.art.add(o.glow,o.core);o.glow.position.y=o.core.position.y=.215;noise(2500,.3/(1+near*.15),.8,0,craftPan(o.p))
   }
   o.burst+=dt;o.beat-=dt
   let k=.86+.1*sin(o.burst*31)+.06*sin(o.burst*53),end=1-smooth((o.burst-craftFlareTime+3)/3)
   o.power=k*end;o.glow.scale.setScalar(2.3*k*end+.01);o.core.scale.setScalar(.42*k*end+.01)
   if(o.beat<=0&&near<16){o.beat=.3;noise(2300,.075/(1+near*.3),.34,0,craftPan(o.p))}
   if(o.burst>craftFlareTime){o.glow.material.dispose();o.core.material.dispose();craftRemove(o)}
  }
 }
}
// Patrols already walk toward remembered footsteps. The clock uses that memory.
function craftLure(p){
 for(let a of actors){
  if(a.player||a===basinPeer||a.hp<=0||a.root.position.distanceToSquared(p)>34*34)continue
  if(a.target&&dist(a,a.target)<9)continue
  a.target=null;a.heardAt=elapsed;a.heardPoint??=new V();a.heardPoint.copy(p);a.lured=elapsed+1.2
 }
}
// One existing lamp serves both campfires and flares. The nearest flare takes
// it over when it is brighter at the camera, so no shader needs another light.
function craftFlareLight(){
 let best=null,d=46
 for(let o of craftLive.values())if(o.kind==='flare'&&o.power>0){let r=o.p.distanceTo(camera.position);if(r<d){d=r;best=o}}
 let on=best&&!(fireLight.intensity>.4&&fireLight.position.distanceTo(camera.position)<min(d,3.2))
 if(on){
  fireLight.position.copy(best.p);fireLight.position.y+=.75
  fireLight.color.setHex(0xff4630);fireLight.distance=26;fireLight.decay=1.25;fireLight.intensity=17*best.power;fireFlux.value=0
 }else if(fireLight.distance!==5){fireLight.color.setHex(0xff963b);fireLight.distance=5;fireLight.decay=1.7}
}

// ---- Bear spray ------------------------------------------------------------
function craftSpray(){
 if(!stock.spray||basin?.paused)return false
 if(!bearGrip&&(useFX||fireWait>0||swap>0))return false
 stock.spray--;fireWait=.6
 let p=camera.position.clone(),v=forward(),m={op:'spray',p:p.toArray(),v:v.toArray()}
 if(!bearGrip)playItemUse('spray')
 if(basin?.guest)craftSend(m);else craftOrder(m,1)
 toast(stock.spray?'Bear spray   /   '+stock.spray+' left':'Bear spray empty')
 return true
}
function craftMist(p,v){
 let mat=new T.SpriteMaterial({map:craftTexture,color:0xe99a52,transparent:true,depthWrite:false,opacity:.55}),list=[]
 for(let i=0;i<9;i++){let s=new T.Sprite(mat);s.position.copy(p).addScaledVector(v,.5);scene.add(s);list.push({s,k:(i+1)/9,x:.5*sin(i*2.4),y:.4*cos(i*2.4)})}
 mat.color.multiplyScalar(.3+craftDaylight()*.8)
 craftMists.push({mat,list,p:p.clone(),v:v.clone(),time:0});noise(4200,.4/(1+.2*p.distanceTo(camera.position)),.52,0,craftPan(p))
}
function craftStepMist(dt){
 for(let i=craftMists.length-1;i>=0;i--){
  let m=craftMists[i],side=new V(m.v.z,0,-m.v.x);m.time+=dt
  let t=m.time/1.5,go=smooth(m.time/.55)
  m.mat.opacity=.5*(1-smooth((t-.3)/.7))
  for(let q of m.list){let d=.5+5.2*q.k*go;q.s.position.copy(m.p).addScaledVector(m.v,d).addScaledVector(side,q.x*d*.4);q.s.position.y+=q.y*d*.24-.14;q.s.scale.setScalar(.25+d*.42)}
  if(t>=1){for(let q of m.list)q.s.removeFromParent();m.mat.dispose();craftMists.splice(i,1)}
 }
}
function craftRepel(p,v,side){
 for(let b of forestBears){
  if(!b.hp||b.mode==='Fall')continue
  let to=b.root.position.clone();to.y+=.8;to.sub(p);let d=to.length()
  let holding=b.mode==='Maul'&&b.owner===side
  if(!holding&&(d>6.8||d>.9&&to.normalize().dot(v)<.62||wallRay(p,to.clone().normalize(),d)<d-.5))continue
  b.scared=14;b.alert=0;b.leap=null
  if(bearGrip?.b===b)freeGrip()
  wildAction(b,'Idle');bearSound(b,.9)
 }
}

// ---- Snares and barricades --------------------------------------------------
function craftSite(){
 let p=player.root.position,r=1.5,x=p.x-r*sin(yaw),z=p.z-r*cos(yaw)
 return {x,z,angle:yaw,y:stairY(x,z)}
}
function craftClear(kind,x,z,angle,from){
 let y=stairY(x,z),r=kind==='snare'?.42:.3
 if(y<.04||abs(y-from.y)>.85||deckHeight(x,z)!==undefined||typeof inVillage==='function'&&inVillage(x,z))return false
 let points=kind==='snare'?[0]:[-.76,-.38,0,.38,.76]
 for(let s of points){
  let X=x+s*cos(angle),Z=z-s*sin(angle),h=stairY(X,Z)
  if(abs(h-y)>.42||deckHeight(X,Z)!==undefined)return false
  if(solids.some(o=>o.top>h+.1&&o.bottom<h+1&&hypot(X-o.x,Z-o.z)<o.r+r))return false
  if(wallsNear(X,Z,r).some(o=>{let [u,v]=localWall(o,X,Z);return o.high>h+.1&&o.low<h+1&&abs(u)<o.w+r&&abs(v)<o.d+r}))return false
 }
 for(let o of fieldObjects.values())if((craftBuilt.includes(o.type)||o.type==='fire')&&hypot(o.position.x-x,o.position.z-z)<(kind==='snare'?.9:o.type==='barricade'?1.3:.95))return false
 if(kind==='barricade')for(let a of actors)if(a.hp>0&&a!==player&&hypot(a.root.position.x-x,a.root.position.z-z)<1.1)return false
 return true
}
function craftBuild(kind){
 let s=craftSite(),load=Array.from(fieldObjects.values()).filter(o=>craftBuilt.includes(o.type)).length
 if(load>=48)return toast('Pack an older snare or barricade first')
 if(!craftClear(kind,s.x,s.z,s.angle,player.root.position))return toast('Find clear, level ground')
 fireWait=.7
 let m={op:'build',kind,x:s.x,z:s.z,angle:s.angle}
 if(basin?.guest)craftSend(m);else craftOrder(m,1)
}
function craftRaise(m){
 if(fieldObjects.has(m.id))return
 let root=craftWorldModel(m.kind),y=stairY(m.x,m.z);scene.add(root)
 root.position.set(m.x,y,m.z);root.rotation.y=m.angle
 let o={id:m.id,type:m.kind,root,position:root.position,angle:m.angle,hp:Number.isFinite(m.hp)?m.hp:220,wait:Number.isFinite(m.wait)?m.wait:150,caught:''}
 craftSerial=max(craftSerial,Number(m.id.slice(5))||0)
 if(m.kind==='barricade'){
  // Match the slope between the two ends.
  let c=cos(m.angle),s=sin(m.angle),h1=stairY(m.x+.8*c,m.z-.8*s),h2=stairY(m.x-.8*c,m.z+.8*s)
  root.rotation.order='YXZ';root.rotation.z=Math.atan2(h1-h2,1.6)
  o.rings=[-.76,-.38,0,.38,.76].map(q=>{let x=m.x+q*c,z=m.z-q*s,g=stairY(x,z);return {x,z,r:.21,bottom:g-.3,top:g+1.1}})
  solids.push(...o.rings)
  root.updateMatrixWorld(true)
  o.walls=root.children.filter(a=>a.isMesh)
  for(let a of o.walls){a.userData.kind='wood';a.userData.extent=new T.Box3().setFromObject(a);structures.push(a)}
 }
 fieldObjects.set(m.id,o);craftDress(o,m.caught||'')
 return o
}
function craftDress(o,caught){
 o.caught=caught
 if(o.type!=='snare')return
 if(caught==='bird'&&!o.game){
  o.game=S.clone(flight[0].bird);o.game.visible=true;o.root.add(o.game);o.game.position.set(.1,.22,.02);o.game.rotation.set(PI*.9,.4,.2)
  o.game.scale.copy(flight[0].bird.scale)
 }
 if(o.game)o.game.visible=caught==='bird'
}
// Called from discardObject for every removal path, including round resets.
function craftDiscard(o){
 for(let r of o.rings||[]){let i=solids.indexOf(r);if(i>=0)solids.splice(i,1)}
 for(let m of o.walls||[]){let i=structures.indexOf(m);if(i>=0)structures.splice(i,1)}
}
function craftStepBuilt(dt){
 for(let o of [...fieldObjects.values()]){
  if(o.type==='snare'&&!o.caught){
   let p=o.position,idle=true
   for(let a of basin?.duo?[player,basinPeer]:[player])if(a.hp>0&&a.root.position.distanceToSquared(p)<81)idle=false
   for(let f of foxes)if(f.alive&&f.root.position.distanceToSquared(p)<.81){
    craftTell({op:'catch',id:o.id,what:'fox'})
    let u=player.root.position;authorizeField({op:'hunt',id:f.cargo.id,x:u.x,z:u.z},1);break
   }
   if(o.caught||!idle)continue
   o.wait-=dt
   if(o.wait<=0)craftTell({op:'catch',id:o.id,what:'bird'})
  }
  if(o.type==='barricade'){
   let hit=0
   for(let a of actors)if(!a.player&&a!==basinPeer&&a.hp>0&&a.target&&a.root.position.distanceToSquared(o.position)<1.9)hit+=13
   for(let b of forestBears)if(b.hp&&b.alert>0&&!(b.scared>0)&&b.root.position.distanceToSquared(o.position)<5)hit+=48
   if(!hit)continue
   o.hp-=hit*dt;o.thud=(o.thud||0)-dt
   if(o.thud<=0){o.thud=.7;roomSound(o.position,'stop')}
   if(o.hp<=0)craftTell({op:'break',id:o.id})
  }
 }
}

// ---- Fishing ---------------------------------------------------------------
function craftWater(){
 let d=forward();d.y=0;if(d.lengthSq()<.01)return null;d.normalize()
 let p=player.root.position
 for(let r=5.4;r>=1.8;r-=.4){
  let x=p.x+d.x*r,z=p.z+d.z*r
  if(ground(x,z)<-.3&&wallRay(camera.position,d,r)>r-.2)return new V(x,.02,z)
 }
 return null
}
function craftFish(){
 if(fishing){
  let hit=fishing.time>=fishing.bite&&fishing.time<fishing.bite+1.5
  splash(fishing.p.x,fishing.p.z,hit?1.4:.6)
  if(hit){stock.fish++;tone(480,820,.12,.13);toast('River fish caught   /   Cook at a fire')}
  else toast(fishing.time<fishing.bite?'Too early   /   Wait for the float to dip':'It got away')
  craftReel();fireWait=.5;return
 }
 if(stride.swim||jump)return
 let p=craftWater()
 if(!p)return toast('Stand by the river and face the water')
 let root=group(scene);root.position.copy(p)
 ell(root,std(0xd8402c,{roughness:.4}),0,.03,0,.036,.036,.036);ell(root,std(0xf6f2e4,{roughness:.4}),0,.012,0,.035,.026,.035)
 let geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(new Float32Array(27),3))
 let thread=new T.Line(geo,new T.LineBasicMaterial({color:0xe9e6d6,transparent:true,opacity:.62}));thread.frustumCulled=false;scene.add(thread)
 fishing={p,root,thread,time:0,bite:4+Math.random()*5.5,from:player.root.position.clone(),tries:0}
 splash(p.x,p.z,.7);noise(1500,.1,.2);fireWait=.4
}
function craftReel(){
 if(!fishing)return
 fishing.root.traverse(o=>{if(o.isMesh)o.material.dispose()})
 fishing.root.removeFromParent();fishing.thread.removeFromParent();fishing.thread.geometry.dispose();fishing.thread.material.dispose();fishing=null
}
function craftStepFishing(dt){
 let f=fishing
 if(!f)return
 if(craftHeld()!=='line'||player.hp<=0||collapse||bearGrip||restingAt||traversal||rolling||stride.swim||player.root.position.distanceTo(f.from)>1.7){craftReel();return}
 f.time+=dt
 let biting=f.time>=f.bite&&f.time<f.bite+1.5
 if(biting&&!f.told){f.told=true;splash(f.p.x,f.p.z,1);tone(760,520,.13,.16);noise(1250,.18,.2)}
 if(f.time>=f.bite+1.5){f.bite=f.time+4+Math.random()*5;f.told=false;if(++f.tries>3){craftReel();toast('Nothing biting here');return}}
 f.root.position.y=.02+.012*sin(f.time*2.6)-(biting?.085+.03*sin(f.time*21):0)
 let a=new V(.1,-.16,-.6).applyQuaternion(camera.quaternion).add(camera.position),b=f.root.position,pos=f.thread.geometry.attributes.position
 for(let i=0;i<9;i++){let t=i/8;pos.setXYZ(i,mix(a.x,b.x,t),mix(a.y,b.y+.03,t)-.5*t*(1-t)*(biting?.2:1),mix(a.z,b.z,t))}
 pos.needsUpdate=true
}

// ---- Binoculars and shared marks ---------------------------------------------
function craftLens(dt){
 let on=craftHeld()==='spyglass'&&(aim||spyLatch)&&!useFX&&!rolling&&!traversal&&!restingAt&&!collapse&&!bearGrip&&!stride.swim&&swap<.15&&pickupTime<=0&&!placement&&!stride.dash
 if(craftHeld()!=='spyglass')spyLatch=false
 spy=mix(spy,on?1:0,1-Math.exp(-dt*(on?11:18)));if(spy<.002)spy=0
 camera.fov=mix(camera.fov,11.5,spy)
 $('spyMask').style.opacity=String(smooth((spy-.3)/.5))
 $('hud').classList.toggle('spyView',spy>.4)
 if(spy<.8){if(craftWatch.size)craftWatch.clear();return}
 craftMapTick-=dt
 if(craftMapTick>0)return
 craftMapTick=.12
 let fresh=[]
 function watch(key,root,h){
  let at=root.position.clone();at.y+=h
  let d=at.distanceTo(camera.position),q=at.clone().project(camera)
  let seen=d<110&&q.z<1&&abs(q.x)<.5&&abs(q.y)<.72&&!craftSmoked(camera.position,at)&&obstacle(camera.position,at.clone().sub(camera.position).normalize(),d)>d-.7
  if(!seen){craftWatch.delete(key);return}
  let n=(craftWatch.get(key)||0)+.12;craftWatch.set(key,n)
  if(n>=.36){if(!craftMarks.has(key))fresh.push(key);craftMarks.set(key,elapsed+45)}
 }
 actors.forEach((a,i)=>{if(i&&a!==basinPeer&&a.hp>0&&a.root.visible)watch('p'+i+'/'+(a.generation||0),a.root,1.2)})
 for(let b of forestBears)if(b.hp&&b.root.visible)watch('b'+b.i,b.root,.8)
 if(fresh.length){tone(880,1180,.07,.07);toast('Marked   /   '+(fresh[0][0]==='b'?'Bear':'Patrol'+(fresh.length>1?' ×'+fresh.length:'')));craftSend({op:'mark',keys:fresh.slice(0,20)})}
}
function craftMarked(i){let a=actors[i];return craftMarks.get('p'+i+'/'+(a?.generation||0))>elapsed}
function craftTarget(key){
 if(key[0]==='b'){let b=forestBears[Number(key.slice(1))];return b?.hp?{p:b.root.position,h:1.5,type:'bear'}:null}
 let [i,gen]=key.slice(1).split('/').map(Number),a=actors[i]
 return i>0&&a&&a!==basinPeer&&a.hp>0&&(a.generation||0)===gen?{p:a.root.position,h:2,type:'patrol'}:null
}
const craftAway=(x,z)=>Math.round(hypot(x-player.root.position.x,z-player.root.position.z))
function craftDrawMarks(){
 let rows=[]
 for(let [key,end] of craftMarks){
  let t=end>elapsed?craftTarget(key):null
  if(!t){craftMarks.delete(key);continue}
  rows.push({p:t.p,h:t.h,type:t.type,text:craftAway(t.p.x,t.p.z)+' m'})
 }
 for(let o of craftLive.values())if(o.kind==='flare'&&o.burst>0)rows.push({p:o.p,h:.6,type:'flare',text:'FLARE  '+craftAway(o.p.x,o.p.z)+' m'})
 let box=$('craftMarks')
 while(craftMarkEls.length<rows.length){let i=document.createElement('i');box.append(i);craftMarkEls.push(i)}
 craftMarkEls.forEach((el,i)=>{
  let r=rows[i],q=r&&r.p.clone().add(new V(0,r.h,0)).project(camera)
  el.hidden=!r||q.z>1||abs(q.x)>.98||abs(q.y)>.96
  if(el.hidden)return
  if(el.className!==r.type)el.className=r.type
  if(el.textContent!==r.text)el.textContent=r.text
  el.style.left=(50+q.x*50)+'%';el.style.top=(50-q.y*50)+'%'
 })
}
function craftMapMarks(c,x,z){
 for(let o of craftLive.values())if(o.kind==='flare'&&o.burst>0){
  let dx=(o.p.x-x)*10,dz=(o.p.z-z)*10,k=min(1,112/max(.1,hypot(dx,dz)))
  c.fillStyle='#ff4a36';c.strokeStyle='#200c08';c.lineWidth=3;c.beginPath();c.arc(dx*k,dz*k,7,0,TAU);c.fill();c.stroke()
 }
}

// ---- Prompts and input ---------------------------------------------------------
function craftPrompt(o){
 let k=craftHeld(),x=keyName('KeyX')
 if(fishing)return ['Mouse0',fishing.told?'Pull now!':'Wait for the float to dip']
 if(o?.type==='snare')return o.caught==='bird'?['KeyE','Collect game bird']:o.caught?['KeyE','Reset snare     /     '+x+'  Pack snare']:['KeyX','Pack snare']
 if(o?.type==='barricade'&&k!=='barricade')return ['KeyX','Pack barricade']
 if(o||nearItem&&!carrying)return null
 if(craftBuilt.includes(k))return ['Mouse0',(craftGhost?.ok?'Place ':'Find clear, level ground for ')+kitNames[k].toLowerCase()]
 if(k==='line'&&craftWater())return ['Mouse0','Cast line']
 if(k==='spyglass'&&spy<.1)return ['Mouse2','Look through binoculars']
 return null
}
function craftAction(k){
 if(craftThrown.includes(k))craftDraw(k)
 else if(craftBuilt.includes(k))craftBuild(k)
 else if(k==='line')craftFish()
 else if(k==='spray')craftSpray()
 else if(k==='spyglass')spyLatch=!spyLatch
 else if(k==='herb')craftMake('poultice')
 else if(k==='fish')toast('Cook fish at a campfire')
 else{fireWait=.32;useStored(k)}
}
function craftTouch(op,o){
 let m={op,id:o.id};if(basin?.guest)craftSend(m);else craftOrder(m,1)
}
function craftGhostStep(){
 let k=craftHeld(),show=craftBuilt.includes(k)&&!useFX&&!collapse&&!bearGrip&&swap<=0&&state==='play'&&!fieldFocus
 if(!show||craftGhost&&craftGhost.kind!==k){if(craftGhost){craftGhost.root.removeFromParent();craftGhost.mat.dispose();craftGhost=null}if(!show)return}
 if(!craftGhost){
  let root=craftWorldModel(k),mat=new T.MeshBasicMaterial({color:0x86ffc9,transparent:true,opacity:.34,depthWrite:false})
  root.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=o.receiveShadow=false}});scene.add(root);craftGhost={kind:k,root,mat,age:0}
 }
 let s=craftSite(),g=craftGhost;g.root.position.set(s.x,s.y,s.z);g.root.rotation.y=s.angle
 if(now>g.age||g.ok===undefined){g.age=now+.08;g.ok=craftClear(k,s.x,s.z,s.angle,player.root.position);g.mat.color.setHex(g.ok?0x80ffbc:0xff553d)}
}

// ---- Authority and messages -------------------------------------------------------
function craftTell(m){craftApply(m);craftSend(m)}
function craftOrder(m,side){
 const actor=side===1?player:basinPeer
 if(!actor||actor.hp<=0||basin?.paused||craftStory())return
 const from=actor.root.position
 if(m.op==='cast'){
  if(!craftThrown.includes(m.kind)||!trailVector(m.p)||!trailVector(m.v)||craftLive.size>=14)return
  if(new V().fromArray(m.p).distanceTo(from)>3.5||hypot(...m.v)>15.1)return
  return craftTell({op:'thrown',id:++craftSerial,kind:m.kind,side,p:m.p,v:m.v})
 }
 if(m.op==='spray'){
  if(!trailVector(m.p)||!trailVector(m.v)||hypot(...m.v)>1.05)return
  let p=new V().fromArray(m.p),v=new V().fromArray(m.v)
  if(p.distanceTo(from)>3.5)return
  craftRepel(p,v,side);return craftTell({op:'mist',p:m.p,v:m.v})
 }
 if(m.op==='build'){
  let no=()=>side===2&&craftSend({op:'deny'})
  if(!craftBuilt.includes(m.kind)||![m.x,m.z,m.angle].every(n=>Number.isFinite(n)&&abs(n)<1e5)||hypot(m.x-from.x,m.z-from.z)>3.4||!craftClear(m.kind,m.x,m.z,m.angle,from))return no()
  return craftTell({op:'built',id:'craft'+(++craftSerial),kind:m.kind,x:m.x,z:m.z,angle:m.angle,side})
 }
 let o=fieldObjects.get(m.id)
 if(!o||!craftBuilt.includes(o.type)||o.position.distanceTo(from)>3.7)return
 if(m.op==='collect'&&o.type==='snare'&&o.caught)craftTell({op:'reset',id:o.id,side})
 if(m.op==='pack')craftTell({op:'packed',id:o.id,side})
}
function craftApply(m){
 let mine=m.side===mySide()&&!m.quiet,o=typeof m.id==='string'?fieldObjects.get(m.id):null
 if(m.op==='thrown')craftAddThrown(m)
 else if(m.op==='mist')craftMist(new V().fromArray(m.p),new V().fromArray(m.v))
 else if(m.op==='built'){
  if(!craftRaise(m))return
  if(mine){stock[m.kind]=max(0,stock[m.kind]-1);playItemUse(m.kind);toast(kitNames[m.kind]+' placed')}
 }else if(m.op==='catch'&&o){
  craftDress(o,m.what);roomSound(o.position,'stop')
  toast('Snare sprung   /   '+(m.what==='fox'?'Fox':'Game bird')+'  '+craftAway(o.position.x,o.position.z)+' m')
 }else if(m.op==='reset'&&o){
  if(mine){if(o.caught==='bird'){stock.bird++;toast('Game bird stored  /  Cook at a fire')}else toast('Snare reset')}
  craftDress(o,'');o.wait=150+60*((craftSerial*7)%5)/5
 }else if(m.op==='packed'&&o){
  if(mine){stock[o.type]++;if(o.caught==='bird')stock.bird++;toast(kitNames[o.type]+' packed')}
  discardObject(o)
 }else if(m.op==='break'&&o){
  for(let x of [-.6,0,.6])particles(o.position.clone().add(new V(x*cos(o.angle),.6,-x*sin(o.angle))),false,5)
  noise(310,.5/(1+.1*o.position.distanceTo(camera.position)),.4);discardObject(o);toast('Barricade broken')
 }
 if(mine&&state==='pack')inventoryView()
}
function craftMessage(m){
 if(m?.t!=='craft')return false
 if(!basin?.duo)return true
 if(m.op==='mark'){
  if(Array.isArray(m.keys))for(let k of m.keys.slice(0,20))if(typeof k==='string'&&/^(p\d{1,2}\/\d{1,7}|b\d{1,2})$/.test(k)&&craftTarget(k))craftMarks.set(k,elapsed+45)
  return true
 }
 if(basin.host){craftOrder(m,2);return true}
 if(m.op==='deny'){toast('Find clear, level ground');return true}
 if(m.op==='thrown'&&(!Number.isInteger(m.id)||!craftThrown.includes(m.kind)||!trailVector(m.p)||!trailVector(m.v)))return true
 if(m.op==='mist'&&(!trailVector(m.p)||!trailVector(m.v)))return true
 if(m.op==='built'&&(!craftValidRow(m)))return true
 if(m.op==='catch'&&!['fox','bird'].includes(m.what))return true
 craftApply(m);return true
}
const craftValidRow=m=>m&&/^craft\d+$/.test(m.id)&&craftBuilt.includes(m.kind)&&[m.x,m.z,m.angle].every(n=>Number.isFinite(n)&&abs(n)<1e5)&&['','fox','bird',undefined].includes(m.caught)

// ---- Saves and round life cycle ----------------------------------------------------
function craftRows(){
 return Array.from(fieldObjects.values()).filter(o=>craftBuilt.includes(o.type)).map(o=>({id:o.id,kind:o.type,x:o.position.x,z:o.position.z,angle:o.angle,hp:o.hp,wait:o.wait,caught:o.caught}))
}
function craftRestoreRows(rows){if(Array.isArray(rows))for(let r of rows.slice(0,64))if(craftValidRow(r))craftRaise(r)}
const craftSave=()=>({rush:craftState.rush,coffee:craftState.coffee,cloak:craftState.cloak,vest:craftState.vest})
function craftRestore(d){
 const n=(v,top)=>Number.isFinite(v)?clamp(v,0,top):0
 Object.assign(craftState,{rush:n(d?.rush,20),coffee:n(d?.coffee,240),cloak:d?.cloak===true,vest:d?.vest===true||guard>0,shotAt:-10})
}
function craftReset(){
 Object.assign(craftState,{rush:0,coffee:0,cloak:false,vest:false,shotAt:-10})
 for(let o of [...craftLive.values()])craftRemove(o)
 for(let m of craftMists){for(let q of m.list)q.s.removeFromParent();m.mat.dispose()}
 craftMists.length=0;craftMarks.clear();craftWatch.clear();craftReel();spy=0;spyLatch=false;$('hud').classList.remove('spyView')
 if($('spyMask'))$('spyMask').style.opacity='0'
 for(let b of forestBears)b.scared=0
 if(basinPeer){basinPeer.cloaked=false;if(basinPeer.cloakArt)basinPeer.cloakArt.visible=false}
 if(craftGhost){craftGhost.root.removeFromParent();craftGhost.mat.dispose();craftGhost=null}
}
function craftStep(dt){
 if(craftStory()){if(craftLive.size||spy||fishing||craftGhost)craftReset();return}
 craftState.rush=max(0,craftState.rush-dt);craftState.coffee=max(0,craftState.coffee-dt)
 if(craftState.cloak&&!stock.cloak)craftState.cloak=false
 craftStepThrown(dt);craftFlareLight();craftStepMist(dt);craftStepFishing(dt);craftGhostStep()
 if(!basin?.guest)craftStepBuilt(dt)
 if(basin?.duo)craftPeer()
}
function craftPeer(){
 let a=basinPeer,on=a.wearsCloak===true&&a.hp>0
 if(!on&&!a.cloakArt)return
 if(!a.cloakArt){
  let g=a.cloakArt=group(a.root),art=new T.Group(),green=std(0x5f8a3c,{map:fabric,side:T.DoubleSide}),deep=std(0x3f6531,{map:fabric,side:T.DoubleSide})
  for(let row=0;row<5;row++)for(let i=0;i<9;i++){
   let u=(i-4)/4,w=.2+.035*row,leaf=craftLeaf(art,(i+row)%3?green:deep,u*w,.2-.14*row,.15+.03*row-.1*u*u,.2,.05,u*.8,-1.15)
   leaf.rotation.z=u*.2
  }
  g.add(craftMerge(art))
 }
 a.cloakArt.visible=on&&a.root.visible
 if(on)a.cloakArt.position.copy(a.root.worldToLocal(a.chest.getWorldPosition(new V())))
}

// ---- World supplies ------------------------------------------------------------------
// Appended after all original gear. Saves and co-op identify pickups by index.
const craftGear=()=>gear.filter(o=>o.craft)
function craftStockWorld(){
 for(let [kind,x,y,z] of DATA.fieldSupplies.spots){
  supply(x,y??stairY(x,z)-.01,z,kind)
  let o=gear[gear.length-1];o.craft=true;o.g.rotation.y=gear.length*2.4
  if(kind==='herb')o.g.scale.set(1.7,2.4,1.7)
 }
 let mask=document.createElement('div');mask.id='spyMask';$('hud').before(mask)
 let box=document.createElement('div');box.id='craftMarks';$('partnerLabel').after(box)
}
function craftHandKit(){
 for(let k of craftKinds){
  let model=fieldModels[k]=group(kitGrip);model.visible=false
  let art=craftModel(k);model.add(art)
  if(k==='snare')art.scale.setScalar(.9)
  if(k==='spyglass')art.rotation.x=.12
 }
}
