// Flat lots are computed once, before the terrain mesh is created. Lookup is
// by a small spatial grid so the procedural forest can grow without a site scan.
const lotGrid=new Map()
function lotKey(x,z){return Math.floor(x/16)+Math.floor(z/16)*65536}
function inVillage(x,z,r=0){return villages.some(t=>abs(x-t.x)<townSize+r&&abs(z-t.z)<townSize+r)}
function indexOutposts(){
 if(outpostReady)return
 for(let t of [...frontierSites,...villages]){
  t.h=ground(t.x,t.z)+.18
  if(t.lodge)t.fl=t.h+t.raise
  if(t.buildings)for(let b of t.buildings)b.h=t.h
  let reach=t.buildings?46:t.lodge?t.flat+8:14
  for(let i=Math.floor((t.x-reach)/16);i<=Math.floor((t.x+reach)/16);i++)
  for(let j=Math.floor((t.z-reach)/16);j<=Math.floor((t.z+reach)/16);j++){
   let key=i+j*65536
   if(!lotGrid.has(key))lotGrid.set(key,[])
   lotGrid.get(key).push(t)
  }
 }
 outpostReady=true
}
function lotSurface(x,z,y){
 let lots=lotGrid.get(lotKey(x,z))
 if(!lots)return y
 for(let t of lots){
  if(t.lodge){
   const w=1-smooth((hypot(x-t.x,z-t.z)-t.flat)/7.5)
   if(w>0)y=mix(y,t.h-.18,w)
   continue
  }
  let town=t.kind==='village',d=max(abs(x-t.x),abs(z-t.z-.49))
  let weight=town?1-smooth((d-townSize)/9):1-smooth((d-5.6)/6.9)
  if(weight>0)y=mix(y,t.h-.18,weight)
 }
 return y
}
function lotClear(x,z,r){
 let lots=lotGrid.get(lotKey(x,z))
 if(!lots)return false
 for(let t of lots){
  if(t.lodge){
   const [u,w]=lodgeLocal(t,x,z)
   if(abs(u)<t.w/2+1.5+r&&w>-t.d/2-1.3-r&&w<t.d/2+t.porch+(t.raise?3.4:2.4)+r)return true
   continue
  }
  let u=abs(x-t.x),v=z-t.z
  if(t.kind==='village'){
   // Short grass grows right through the village. Bushes, rocks and trees are
   // placed by the town plan instead.
   let clear=(r>=1?townSize+3:townSize+.7)+r
   if(u<clear&&abs(v)<clear&&(r>0||townBusy(t,x,z)))return true
  }else if(u<5.42+r&&v>-4.55-r&&v<6.41+r)return true
 }
 return false
}
function lotBuilding(x,z,margin=0){
 let lots=lotGrid.get(lotKey(x,z))
 if(!lots)return
 for(let t of lots){
  if(t.lodge){if(lodgeInside(t,x,z,margin))return t;continue}
  let match=b=>abs(x-b.x)<3.87+margin&&z-b.z>=-3.06-margin&&z-b.z<=4.17+margin
  if(!t.buildings){if(match(t))return t}
  else for(let b of t.buildings)if(match(b))return b
 }
}
function lodgeSteps(x,z){
 const lots=lotGrid.get(lotKey(x,z))
 if(lots)for(const t of lots)if(t.raise){const y=lodgeDeck(t,x,z);if(y!==undefined)return y}
}
function lotRoad(x,z){
 let lots=lotGrid.get(lotKey(x,z)),d=99
 if(!lots)return d
 for(let t of lots){
  if(t.lodge){
   // A trodden path that wanders off from the door.
   const [u,w]=lodgeLocal(t,x,z),s=w-t.d/2-t.porch
   if(s>-.5&&s<9)d=min(d,abs(u+.7*sin(s*.5+t.n)*smooth(s/3))+.5*max(0,s-6))
   continue
  }
  let u=abs(x-t.x),v=z-t.z
  if(t.buildings){
   d=min(d,townRoad(t,x,z))
  }else if(v>2&&v<12)d=min(d,abs(x-t.x+.56*sin(v*.67))+.51*max(0,v-9))
 }
 return d
}
function outpostArea(x,z){
 let home=lotBuilding(x,z,.92)
 if(home)return home.name
 let site=townSite(x,z,.4)
 if(site)return site.name
 for(let v of villages)if(abs(x-v.x)<townSize&&abs(z-v.z)<townSize)return v.name
}



// All outposts are permanent scene objects. Geometry is consolidated per
// material and hidden by campusLighting outside the active viewing distance.
// Collision, sleeping places and supplies survive complete tile eviction.
function buildOutposts(){
 const paint=[0x567774,0x99573f,0x5e6f4d,0x816247,0x56667a,0x956b3f].map(t=>surface('weathered_planks',t))
 const roofs=[0x80503c,0x395055,0x887963].map(t=>surface('rusty_corrugated_iron',t,.7))
 const clay=std(0xa75635,{roughness:.68}),linen=surface('hessian_380',0xe8d5a9),brass=std(0xa38244,{roughness:.42,metalness:.42})
 const paintLabel=(g,c,y,z)=>{
  let map=canvasTex(384,112,(p,w,h)=>{
   p.fillStyle=c.village?'#274037':'#392b21';p.fillRect(0,0,w,h)
   p.lineWidth=2;p.strokeStyle='#dbbc80';p.strokeRect(5,5,w-10,h-10)
   p.font='bold 36px Arial';p.textAlign='center';p.fillStyle='#ffead1';p.fillText(c.name.toUpperCase(),192,53,354)
   p.font='bold 19px monospace';p.fillStyle='#ffca70';p.fillText((c.village?'VILLAGE':'WOODLAND')+'   /   '+c.tag,192,88)
  })
  let plate=part(g,std(0xffffff,{map,roughness:.81}),0,y,z,2.25,.52,.048)
  plate.geometry.setAttribute('uv',new T.BoxGeometry().attributes.uv)
 }
 for(let c of remoteBuildings){
  let {x,h,z,kind,variant:i}=c
  if(c.lodge){
   const at=LodgeKit.build(c)
   // The count of loose supplies is part of every save, so it stays as it was.
   if(+c.tag<55){supply(at.x,at.y,at.z,['can','water','aid','fruit','chart','ration'][c.n%6]);c.item=gear[gear.length-1]}
   continue
  }
  let g=group(scene,x,h,z),look=c.village&&TownKit.looks[i],tone=look?TownKit.mat(look.trim):paint[i%paint.length],roof=roofs[(i+Math.floor(i/4))%3]
  g.name=c.name;c.group=g
  let home=kind==='home',market=kind==='workshop',open=kind==='shelter'||market
  let shell=look?TownKit.mat(look.wall):kind==='office'?plaster:i%3===1?splitWood:tone
  let piece=(m,x,y,z,w,H,d,solid=false,angle=0)=>part(g,m,x,y,z,w,H,d,angle,solid)
  let beam=(x,z,y=1.37,length=2.74)=>piece(lumber,x,y,z,.158,length,.164)
  piece(cement,0,-.285,.555,7.71,.41,7.11)
  piece(splitWood,0,-.069,.555,7.76,.138,7.22)
  piece(lumber,0,-.19,4.19,7.8,.365,.135)
  // A central through-route is always wider than a carrying character.
  let opening=open?1.66:.96
  for(let s of [-1,1]){
   let X=s*3.73
   let frontX=s*(opening+3.73)*.5,frontW=3.73-opening
   if(open){
    piece(shell,frontX,1.355,2.91,frontW,2.71,.146,true)
   }else{
    // Set the timber shutters out from the opening, with a real through-view.
    piece(shell,frontX,.521,2.91,frontW,1.042,.146,true)
    piece(shell,frontX,2.383,2.91,frontW,.654,.146,true)
    for(let side of [-1,1]){
     piece(shell,frontX+side*(frontW+1.246)/4,1.55,2.91,(frontW-1.246)/2,1.02,.146,true)
     piece(lumber,frontX+side*.638,1.55,2.999,.099,1.16,.152)
     piece(tone,frontX+side*.962,1.557,3.079,.563,1.083,.08,false,-side*.215)
     for(let v of [1.17,1.94])piece(splitWood,frontX+side*.962,v,3.122,.542,.064,.036,false,-side*.215)
    }
    for(let y of [1.035,2.055])piece(lumber,frontX,y,3.025,1.45,.119,.254)
    piece(lumber,frontX,1.55,2.961,.057,1.02,.065)
   }
   piece(lumber,s*opening,1.19,3.01,.135,2.38,.202,true)
   piece(shell,X,.483,-.02,.143,.966,5.92,true)
   piece(shell,X,2.435,-.02,.143,.56,5.92,true)
   for(let j of [-1,1]){
    piece(shell,X,1.561,-.02+j*1.965,.143,1.197,2.012,true)
    beam(X,2.92*j)
   }
   piece(lumber,X,.971,-.02,.289,.097,2.16)
   piece(tone,X,1.57,-.02,.129,1.18,.071)
   for(let q of [-1,1])piece(lumber,X,1.57,-.02+q*.97,.2,1.22,.116)
   piece(lumber,X,2.165,-.02,.21,.103,2.17)
   beam(s*3.47,4.025,1.273,2.546)
   barrier(g,s*3.47,1.273,4.025,.158,2.546,.164)
   piece(tone,s*2.57,.835,4.025,1.8,.099,.134,true)
   piece(lumber,s*1.72,.415,4.025,.113,.83,.121)
   for(let j=0;j<5;j++)piece(tone,s*(1.97+j*.313),.405,4.025,.064,.803,.073)
   piece(lumber,X,2.713,.44,.21,.245,7.95)
  }
  piece(shell,0,1.355,-2.945,7.47,2.71,.146,true)
  piece(tone,0,2.523,2.91,opening*2,.409,.155,true)
  piece(lumber,0,2.367,3.015,opening*2+.34,.139,.178)
  // Twin sloping sheets and progressively shorter siding close both gables.
  if(look)TownKit.crown(g,c,look)
  let angle=.214+.035*(i%4),rise=Math.tan(angle),apex=2.784+3.84*rise
  if(!look)for(let s of [-1,1]){
   piece(roof,s*2.063,apex-2.063*rise,.57,4.19/cos(angle),.125,7.95).rotation.z=-s*angle
   piece(lumber,0,2.674,s<0?-3:3.94,7.8,.176,.226)
   for(let j=0;j<7;j++){
    let step=3.82*rise/7
    piece(j%2?tone:shell,0,2.726+step*(j+.5),s<0?-2.957:2.91,7.65*(1-j/7),step+.013,.123)
   }
   piece(blackMetal,s*4.1,apex-4.1*rise,.57,.107,.158,8.06)
   piece(lumber,s*2.055,apex-2.055*rise-.034,4.568,4.14/cos(angle),.186,.115).rotation.z=-s*angle
  }
  if(!look)piece(roof,0,apex+.041,.57,.217,.141,8.065)
  if(look?.sign){}
  else if(market||kind==='store')paintLabel(g,c,2.364,5.28)
  else paintLabel(g,c,2.645,4.111)
  if(market||kind==='store'){
   // Alternating woven canopy strips, a sewn valance and two braces.
   for(let j=-6;j<=6;j++){
    let fabric=(j+6)%2?linen:tone
    let X=j*.56
    piece(fabric,X,2.466,4.665,.561,.063,1.148).rotation.x=.267
    piece(fabric,X,2.211,5.209,.562,.221+.028*sin(j*3.16),.062)
   }
   for(let s of [-1,1])piece(lumber,s*3.47,2.066,4.571,.072,.072,1.239).rotation.x=-.427
  }
  if(c.village){
   for(let s of [-1,1]){
    let pot=new T.LatheGeometry([[0,0],[.12,0],[.207,.318],[.218,.359],[.188,.359],[.167,.31],[0,.25]].map(p=>new T.Vector2(...p)),15)
    mesh(g,pot,clay,1.912*s,0,3.497)
    for(let j=0;j<7;j++){
     let a=j*2.4+i*.65
     let leaf=ell(g,j%2?canvasCloth:paint[2],1.912*s+.107*sin(a),.48,.109*cos(a)+3.497,.062,.233,.036)
     leaf.rotation.set(.68*cos(a),a,-.65*sin(a))
    }
   }
   if(home){
    let side=i%2?1:-1
    piece(lumber,side*2.511,.464,3.56,1.216,.103,.428,true)
    for(let j of [-1,1])piece(lumber,side*2.511+j*.487,.224,3.56,.099,.446,.401)
    seat(c,side*2.511,3.56,PI,'bench')
   }
  }
  // Practical tables, seats and lighting. These coordinates are shared with
  // the interaction system and the item support raycast.
  let tableX=-1.88,tableZ=-2.156
  piece(splitWood,tableX,.801,tableZ,2.76,.105,1.12,true)
  for(let a of [-1,1])for(let b of [-1,1])piece(lumber,tableX+1.266*a,.38,tableZ+.417*b,.125,.76,.125)
  barrier(g,tableX,.386,tableZ,2.64,.773,.984)
  prop(g,'wooden_lantern_01',-2.918,.856,tableZ,.13,.98)
  ell(g,wick,-2.918,1.035,tableZ,.037,.089,.037)
  lamps.push(new V(x-2.918,h+1.1,z+tableZ))
  prop(g,'wooden_stool_01',-1.981,0,-1.023,-.13,.94)
  seat(c,-1.981,-1.023,0,'stool')
  let stockKind=market?'fruit':home?'water':['can','aid','water','chart'][i%4]
  supply(x-1.09,h+.868,z-2.08,stockKind)
  c.item=gear[gear.length-1]
  if(home||kind==='shelter'){
   cot(g,2.91,-1.53);seat(c,2.91,-1.53,PI/2,'cot')
   piece(tone,2.91,1.09,-2.602,1.03,.42,.101)
   piece(linen,2.58,.019,1.239,1.396,.026,1.362)
   for(let k=-1;k<=1;k++)piece(tone,2.58,.034,1.239+k*.48,1.39,.008,.046)
  }else{
   for(let j of [-1,1])piece(lumber,2.56+j*.861,1.035,-2.57,.145,2.07,.58,true)
   for(let j=0;j<4;j++)piece(tone,2.56,.335+j*.505,-2.57,1.79,.106,.58,true)
   barrier(g,2.56,1.057,-2.57,1.89,2.119,.61)
   for(let j=0;j<3;j++)for(let k=-1;k<=1;k++){
    let X=2.56+k*.524,Y=.389+j*.505
    if(market&&c.variant===10){
     let outline=[[0,0],[.094,0],[.166,.127],[.148,.207],[.089,.279],[.102,.305],[.077,.305],[.065,.276],[.117,.2],[0,.039]]
     mesh(g,new T.LatheGeometry(outline.map(p=>new T.Vector2(...p)),14),j%2?clay:brass,X,Y,-2.552)
    }else if(market&&c.variant===11){
     mesh(g,new T.CylinderGeometry(.105,.105,.436,12),[linen,tone,canvasCloth][k+1],X,Y+.108,-2.51).rotation.z=PI/2
    }else if(market&&c.variant===4){
     piece(lumber,X,Y+.059,-2.556,.474,.118,.426)
     for(let m=-1;m<=1;m++)ell(g,m?clay:brass,X+m*.123,Y+.172,-2.55,.071,.074,.073)
    }else{
     piece(j%2?canvasCloth:burlap,X,Y+.144,-2.55,.429,.288,.39)
     piece(linen,X,Y+.136,-2.349,.213,.073,.014)
    }
   }
   if(market){
    piece(tone,2.41,.457,.82,2.038,.914,.653,true)
    piece(lumber,2.41,.967,.82,2.169,.107,.771)
    for(let j=-1;j<=1;j++)piece(linen,2.42+.099*j,1.039+.037*(j+1),.82,.386,.031,.246,false,j*.154)
   }
  }
  let title=market?'Shop hours':home?'House journal':kind==='store'?'Inventory':'Station log'
  piece(lumber,-1.519,1.53,-2.826,.82,.592,.044)
  piece(linen,-1.519,1.533,-2.791,.723,.518,.031)
  for(let j=0;j<5;j++)piece(blackMetal,-1.552,1.663-j*.065,-2.772,.54-.096*(j%3),.011,.005)
  notes.push({point:new V(x-1.519,h+1.532,z-2.766),title:c.name+'   /   '+title,
    text:c.village?(market?'Open at sunrise. The morning market meets on the green.':'The neighbours gather in the village square before sunset.'):
     'Field record '+c.tag+'. The nearest village is '+villages.slice().sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))[0].name+'.'})
  consolidate(g)
  if(c.village&&home)buildHomeDoor(c)
 }
 TownKit.build()
}


// Patrol visits use existing simulation slots. A survival host announces the
// same generation to both clients; no second local squad is created on a peer.
const woodlandPosts=frontierSites.filter(c=>c.guarded)
const visitedPosts=new Set()
let nextPostCheck=0
function guardBuilding(a,c){
 let {x,z}=c.lodge?c.entry:{x:c.x+2.29,z:c.z+5.03}
 a.post=new V(x,0,z);a.roving=false;a.dropIn=false;a.holdPost=false;a.bounty=0
 place(a,x,z);a.root.rotation.y=PI
 a.root.visible=a.shadow.visible=dist(a,nearestSurvivor(a))<(onIsle(x)?88:33)
 if(basin){a.generation=++basin.spawned;a.partnerHeld=false}
 a.woodlandPost={site:c.tag,generation:a.generation}
 visitedPosts.add(c.tag)
}
function resetFrontierPatrols(){
 visitedPosts.clear();nextPostCheck=0
 for(let a of actors)if(a.woodlandPost){a.post=null;a.woodlandPost=null}
 if(!activePatrols||basin)return
 if(!valley())return // the island's own garrisons do this (isleLife.js)
 // Keep the original ten station staff. Five of the open forest patrols
 // now start at fixed outposts instead of crowding the initial clearing.
 woodlandPosts.forEach((c,i)=>guardBuilding(actors[i+3],c))
}
function stepFrontierPatrols(dt){
 if(!activePatrols||!basin||basin.guest||basin.ended||Dropzone.holding())return
 for(let a of actors)if(a.woodlandPost&&a.generation!==a.woodlandPost.generation){a.post=null;a.woodlandPost=null}
 nextPostCheck-=dt
 if(nextPostCheck>0)return
 nextPostCheck=.4
 let near=(a,c)=>a?.hp>0&&hypot(a.root.position.x-c.x,a.root.position.z-c.z)<84
 for(let c of woodlandPosts){
  if(visitedPosts.has(c.tag)||!near(player,c)&&!(basin.duo&&near(basinPeer,c)))continue
  let a=actors.slice(1).find(a=>a.hp<=0&&!a.fall&&basin.clock>=a.readyAfter)
  if(a&&(c.lodge?fieldHealth.validSpawn(c.entry.x,c.entry.z):fieldHealth.validSpawn(c.x+2.29,c.z+5.03)))guardBuilding(a,c)
 }
}
