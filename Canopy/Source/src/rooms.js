// Furniture anchors share the same local frame as the room's floor and props.
const seats=[],shutters=[],notes=[]
let roomFocus=null,restingAt=null
function seat(c,x,z,yaw,kind){
 const target=new V(c.x+x,c.h,c.z+z)
 seats.push({id:seats.length,kind,target,yaw,point:target.clone().add(new V(0,kind==='chair'?1.08:.62,0))})
}
function furnish(c,g){
 if(c.kind==='cells'){
  for(let s of [-1,1])seat(c,s*2.79,-1.65,s*PI/2,'cot')
  seat(c,-2.63,1.14,-PI/2,'stool')
 }else{
  seat(c,2.94,-1.44,PI/2,'cot')
  seat(c,-.89,-1.169,.32,'chair')
  seat(c,2.73,.213,PI/2,'stool')
  let data={
   '01':['Dispatch','Meet at Palm Relay beyond the eastern stockade.'],
   '03':['Water survey','Rising river levels. Follow the high bank to the relay.'],
   '07':['Night watch','Keep the creek path lit until sunrise.'],
   '08':['First aid','Supplies moved to the table. More at the west trench.'],
   '09':['Stores','A spare field light is at Palm Relay.'],
   '10':['Lookout','The south path connects two open shelters.']
  }[c.tag]
  placard(g,-2.47,1.56,-2.855,data[0],'FIELD LOG   /   '+c.tag,1.02,.39)
  notes.push({point:new V(c.x-2.47,c.h+1.56,c.z-2.855),title:data[0],text:data[1]})
  if(c.tag==='08'){
   let enamel=std(0xc3c0a5,{roughness:.37})
   part(g,enamel,2.88,1.6,-2.88,.23,.72,.035)
   part(g,enamel,2.88,1.6,-2.878,.72,.23,.035)
  }
  if(c.tag==='09'||c.tag==='07'){
   for(let h of [.008,.33])prop(g,'old_military_crate',-3.12,h,1.26,.08,1.17)
   barrier(g,-3.12,.32,1.26,.99,.64,.62,.08)
  }
 }
 // Two leaves slide over the wall, leaving the windows clear. Each leaf's
 // broad-phase entry spans its full travel. Only the narrow collider moves.
 let door={id:shutters.length,c,point:new V(c.x,c.h+1.19,c.z+3.18),open:true,t:1,leaves:[]}
 shutters.push(door)
 for(let s of [-1,1]){
  let shell=group(scene,c.x,c.h,c.z+3.18)
  for(let j=0;j<5;j++)part(shell,c.kind==='cells'?iron:lumber,(j-2)*.142,1.09,0,.14,2.17,.052)
  for(let y of [.16,1.99])part(shell,blackMetal,0,y,0,.704,.093,.074)
  part(shell,blackMetal,-s*.245,1.14,0,.043,.31,.151)
  shell.userData.dynamic=true;consolidate(shell)
  let o=barrier(g,s*.73,1.09,3.18,1.482,2.18,.083)
  o.w=.358
  door.leaves.push({s,shell,o})
 }
 moveShutter(door)
}
function wayhouse(c){
 let {x,h,z}=c,g=group(scene,x,h,z),radio=c.tag==='11',side=radio?1:-1
 const put=(m,X,Y,Z,w,H,d,solid=true)=>part(g,m,X,Y,Z,w,H,d,0,solid)
 put(splitWood,0,-.174,.54,7.8,.348,7.26,false)
 for(let s of [-1,1]){
  for(let Z of [-2.83,.52,3.94]){
   put(lumber,s*3.62,1.29,Z,.195,2.58,.195)
   part(g,splitWood,s*3.21,2.24,Z,.125,1.22,.13,0,false,s*.76)
   put(blackMetal,s*3.62,.14,Z,.226,.27,.226,false)
  }
  put(lumber,s*3.62,2.55,.54,.22,.21,7.23,false)
  put(lumber,s*3.62,.89,.54,.147,.111,6.83)
  put(iron,s*2.04,2.878,.55,4.19,.11,7.69,false).rotation.z=-s*.152
  for(let j=0;j<11;j++)put(splitWood,s*3.62,.46,-2.4+j*.584,.068,.86,.079)
  if(s===side)for(let j=0;j<9;j++)put(lumber,s*3.68,1.08+j*.16,-1.14,.069,.12,3.27)
 }
 for(let j=0;j<6;j++)put(splitWood,0,2.53,-2.86+j*1.36,7.38,.155,.146,false)
 put(iron,0,3.21,.55,.21,.12,7.79,false)
 {const p=Smash.panel(g,{x:-3.695,z:-2.9,L:7.39,y1:2.48,t:.135,color:radio?0x8d8474:0x7a6348,skin:radio?'stone':'wood',arena:true,lump:.72});p.take(()=>put(radio?cement:lumber,0,1.24,-2.9,7.39,2.48,.135));p.done(radio?cement:splitWood)}
 placard(g,0,2.46,4.052,c.name,'BASIN   /   '+c.tag,2.47,.47)
 placard(g,side*1.48,1.62,-2.813,radio?'Signal desk':'Herbarium',radio?'RELAY    11':'FIELD SAMPLES    12',1.82,.48)
 notes.push({point:new V(x+side*1.48,h+1.62,z-2.813),title:radio?'Radio log':'Sample ledger',text:radio?'West camp checked in at dawn. The river crossing is clear.':'Wild fruit collected along both banks. Leave some for the birds.'})
 put(splitWood,side*1.48,.819,-2.25,3.4,.107,.97)
 for(let a of [-1,1])for(let b of [-1,1])put(lumber,side*1.48+a*1.49,.39,-2.25+b*.351,.145,.78,.145)
 prop(g,'wooden_lantern_01',side*2.82,.873,-2.24,.11,1.15)
 lamps.push(new V(x+side*2.82,h+1.12,z-2.24))
 ell(g,wick,side*2.82,1.06,-2.24,.038,.091,.038)
 if(radio){
  put(canvasCloth,2.17,1.05,-2.46,.581,.355,.381,false)
  for(let i=0;i<9;i++)put(blackMetal,1.98+.026*i,1.065,-2.256,.013,.187,.02,false)
  for(let i of [1,2])mesh(g,new T.CylinderGeometry(.048,.048,.043,14),blackMetal,2.34,.939+.082*i,-2.24).rotation.x=PI/2
  put(blackMetal,2.38,1.631,-2.55,.012,.84,.012,false)
 }else{
  for(let j=0;j<7;j++){
   let leaf=ell(g,j%2?canvasCloth:burlap,-2.18+.046*j,.899,-2.28,.069,.012,.163)
   leaf.rotation.y=.29*j
  }
 }
 prop(g,'WoodenChair_01',side*1.32,0,-1.11,PI,.73)
 barrier(g,side*1.32,.525,-1.11,.45,1.05,.46)
 seat(c,side*1.32,-1.11,0,'chair')
 cot(g,-side*2.77,-1.45);seat(c,-side*2.77,-1.45,-side*PI/2,'cot')
 let bx=side*2.09
 put(splitWood,bx,.47,2.48,2.18,.11,.526)
 for(let s of [-1,1]){
  put(lumber,bx+s*.89,.218,2.48,.139,.436,.47)
  put(blackMetal,bx+s*.89,.76,2.723,.072,.73,.066)
 }
 put(lumber,bx,.929,2.735,2.17,.292,.091)
 seat(c,bx,2.48,0,'bench')
 prop(g,'old_military_crate',-side*2.63,0,2.37,.1,1.16)
 barrier(g,-side*2.63,.16,2.37,.986,.32,.61,.1)
 supply(x+side*.349,h+.874,z-2.319,radio?'lamp':'badge')
 supply(x+side*2.064,h+.874,z-1.995,'ration')
 supply(x-side*2.63,h+.322,z+2.37,'water')
 Smash.survey(g);consolidate(g)
}
function moveShutter(d){
 for(let {s,shell,o} of d.leaves){
  o.x=shell.position.x=d.c.x+s*(.355+.752*smooth(d.t))
  shell.updateMatrixWorld(true)
  for(let m of shell.children){
   if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
   m.userData.extent=(m.userData.extent||new T.Box3()).copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)
  }
 }
}
function blockedDoor(d){
 let hits=a=>a?.hp>0&&a.root.visible&&abs(a.root.position.x-d.c.x)<1.025&&abs(a.root.position.z-d.point.z)<.53
 return actors.some(hits)||hits(player)||hits(basinPeer)
}
function setDoor(d,want,remote=false){
 if(d.open===want)return
 if(!remote&&!want&&blockedDoor(d)){toast('Doorway occupied');return}
 d.open=want
 roomSound(d.point,'slide')
}
function resetRooms(){
 restingAt=roomFocus=null
 if(basinPeer)basinPeer.sitting=null
 for(let d of shutters){d.open=true;d.t=1;moveShutter(d)}
}
function stepRooms(dt){
 for(let d of shutters){
  if(d.t===+d.open)continue
  if(!d.open&&!basin?.guest&&blockedDoor(d))setDoor(d,true)
  d.t=clamp(d.t+dt*(d.open?1:-1)*1.58)
  moveShutter(d)
  if(d.t===+d.open){roomSound(d.point,'stop');renderer.shadowMap.needsUpdate=true}
 }
 if(collapse){restingAt=roomFocus=null;fieldLamp.visible=false}
}
function roomPrompt(){
 roomFocus=null
 if(carrying||traversal||jump||cutting||meleeFX||useFX)return
 let label
 if(restingAt){
  label='Stand up'+(restingAt.s.kind==='cot'?'     /     '+keyName('Space')+(restingAt.flat?'  Sit up':'  Lie down'):'')
 }else{
  let best=fieldFocus?inReach(fieldFocus.position,2.95):nearItem?inReach(nearItem.g.position,2.6):Infinity
  for(let list of [shutters,seats,notes])for(let o of list){
   if(abs(o.point.x-camera.position.x)>2.55||abs(o.point.z-camera.position.z)>2.55)continue
   let score=inReach(o.point,o.c?2.49:2.02)
   if(nearItem&&o.target)score*=1.14
   if(score>=best||o.target&&basinPeer?.sitting?.[0]===o.id)continue
   best=score;roomFocus=o
  }
  let o=roomFocus
  if(!o)return
  label=o.c?(o.open?'Close':'Open')+' doors':o.target?'Sit on '+o.kind:'Inspect '+o.title
 }
 nearItem=fieldFocus=null
 $('pick').hidden=false;setText('interactKey',keyName('KeyE'));setText('pickName',label)
}
function useRoom(){
 let s=roomFocus
 if(!s)return false
 if(s.c){
  if(basin?.guest)sendBasin({t:'door',i:s.id,open:!s.open})
  else setDoor(s,!s.open)
 }else if(s.text){toast(s.text);roomSound(s.point,'page')}
 else if(!jump&&!useFX&&!meleeFX&&!carrying&&!reload){
  restingAt={s,start:player.root.position.clone(),angle:yaw,weight:0,lie:0,flat:false,out:false}
  sanitize();inspection=0;roomSound(s.point,'sit')
 }
 return true
}
function restInput(a,repeat){
 let r=restingAt
 if(!r)return false
 if(!repeat&&a==='Space'&&r.s.kind==='cot'&&!r.out){r.flat=!r.flat;roomSound(r.s.point,'sit')}
 if(a==='KeyE'&&!repeat||['KeyW','KeyA','KeyS','KeyD'].includes(a)){r.out=true;r.flat=false}
 return !['KeyM','KeyH','KeyV','KeyN'].includes(a)
}
function positionRest(dt,p){
 let r=restingAt,s=r.s,old=smooth(r.weight)
 r.lie=clamp(r.lie+(r.flat?1:-1)*dt*1.47)
 if(!r.out||!r.lie)r.weight=clamp(r.weight+(r.out?-1:1)*dt*1.72)
 let w=smooth(r.weight),l=smooth(r.lie)*w
 player.vel.set(0,0,0);stance=mix(stance,1,1-Math.exp(-12*dt))
 p.lerpVectors(r.start,s.target,w)
 let bearing=s.yaw+(s.kind==='cot'?Math.atan2(sin(PI-s.yaw),cos(PI-s.yaw))*l:0)
 let angle=Math.atan2(sin(bearing-yaw),cos(bearing-yaw))
 if(!r.out&&old<1)yaw+=angle*(w-old)/(1-old)
 if(!r.out&&w===1)yaw+=angle-clamp(angle,-1.32+l,1.32-l)
 pitch=mix(pitch,clamp(pitch,-.94+.82*l,1),1-Math.exp(-10*dt))
 if(r.out&&!r.weight){restingAt=null;overlay.visible=true;roomSound(s.point,'sit')}
}
function restCamera(){
 let r=restingAt,w=smooth(r.weight),l=smooth(r.lie)*w
 let a=r.s.yaw+(r.s.kind==='cot'?Math.atan2(sin(PI-r.s.yaw),cos(PI-r.s.yaw))*l:0)
 player.root.rotation.y=yaw+Math.atan2(sin(a-yaw),cos(a-yaw))*w
 restPose(player,w,l)
 let eye=new V(0,1.2-.382*l,-.22+.86*l).applyAxisAngle(new V(0,1,0),a).add(player.root.position)
 camera.position.lerp(eye,w)
 camera.rotation.x=mix(camera.rotation.x,.86+pitch*.43,l)
 overlay.visible=w<.12
}
function readSeat(a,v){
 a.sitting=null
 if(!Array.isArray(v)||v.length!==3||!Number.isInteger(v[0])||!seats[v[0]]||!v.slice(1).every(n=>Number.isFinite(n)&&n>=0&&n<=1))return
 if(a.root.position.distanceTo(seats[v[0]].target)>3)return
 if(restingAt?.s.id===v[0]){
  if(basin.host)return
  restingAt.out=true;restingAt.flat=false
 }
 a.sitting=v
}
