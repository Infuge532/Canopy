const PVP_BOUNDS={minX:-23,maxX:23,minZ:-7,maxZ:31}
let pvpSelected=0,pvpRespawn=0,pvpBarrier=null,pvpScores={host:0,guest:0},pvpShotBatch=null
function pvpBound(x,z){return [clamp(x,PVP_BOUNDS.minX,PVP_BOUNDS.maxX),clamp(z,PVP_BOUNDS.minZ,PVP_BOUNDS.maxZ)]}
function pvpClampActor(a){if(!basin?.pvp||!a?.root)return;let p=a.root.position;[p.x,p.z]=pvpBound(p.x,p.z)}
function pvpBuildArena(){
 if(pvpBarrier)return
 const group=new T.Group(),material=new T.MeshBasicMaterial({color:0x6deac9,transparent:true,opacity:.115,side:T.DoubleSide,depthWrite:false})
 const edge=new T.MeshBasicMaterial({color:0xa5ffe3,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false})
 const walls=[
  [0,4,PVP_BOUNDS.minZ,46,8,.12],[0,4,PVP_BOUNDS.maxZ,46,8,.12],
  [PVP_BOUNDS.minX,4,12, .12,8,38],[PVP_BOUNDS.maxX,4,12,.12,8,38]
 ]
 for(const [x,y,z,w,h,d] of walls){
  const wall=new T.Mesh(new T.BoxGeometry(w,h,d),material);wall.position.set(x,y,z);group.add(wall)
  const top=new T.Mesh(new T.BoxGeometry(w+.04,.055,d+.04),edge);top.position.set(x,y+h/2,z);group.add(top)
 }
 group.visible=false;group.name='PvP arena boundary';scene.add(group);pvpBarrier=group
}
function pvpArenaVisible(on){pvpBuildArena();pvpBarrier.visible=!!on}
function pvpPaintWeapons(){
 const root=$('pvpWeapons');root.replaceChildren()
 for(let i=0;i<10;i++){
  const button=document.createElement('button');button.type='button';button.className='pvpWeapon';button.setAttribute('aria-pressed',String(i===pvpSelected))
  const name=document.createElement('b'),about=document.createElement('small');name.textContent=gunCards[i].name;about.textContent=gunCards[i].about
  button.append(name,about);button.onclick=()=>{if(basin?.pvpReady)return;pvpSelected=i;chooseVariant(i);pvpPaintWeapons()};root.append(button)
 }
}
function pvpPaintRoom(){
 const b=basin;if(!b?.pvp)return
 const hostSide=b.host?'host':'guest',peerSide=b.host?'guest':'host'
 const rows=[
  [b.name||'You',b.pvpReady],
  [b.peerName||'Opponent',b.peerReady]
 ]
 $('pvpOpponents').replaceChildren(...rows.map(([name,ready])=>{const el=document.createElement('span');el.className='pvpOpponent';el.textContent=name+'  /  '+(ready?'READY':'CHOOSING');return el}))
 const own=b.pvpScore?.[hostSide]??0,other=b.pvpScore?.[peerSide]??0
 $('pvpScoreNames').textContent=(b.name||'YOU')+'     ·     '+(b.peerName||'RIVAL')
 $('pvpScoreValue').textContent=own+'  :  '+other
 $('pvpStatus').textContent=b.peerReady?'Both players ready':'First to 10 wins'
}
function showPvpSetup(){
 const b=basin;if(!b?.pvp)return
 sanitize();state='menu';$('menu').hidden=$('hud').hidden=true
 b.pvpReady=false;b.peerReady=false;b.pvpScore={host:0,guest:0};pvpScores=b.pvpScore
 pvpSelected=0;chooseVariant(0);$('pvpTitle').textContent='Choose your loadout'
 $('pvpSubtitle').textContent='Pick an existing gun. The Midas is excluded.'
 $('pvpWeapons').hidden=false;$('pvpReady').textContent='Ready'
 $('pvpLeave').textContent='Leave room';$('pvpStatus').textContent='First to 10 wins'
 pvpPaintWeapons();pvpPaintRoom();$('pvpRoom').hidden=false;$('pvpScoreHUD').hidden=true;pvpArenaVisible(false)
}
function pvpSetupButton(){
 const b=basin;if(!b?.pvp||b.ended)return
 if(b.pvpReady){if(b.host&&b.peerReady)pvpStartMatch();return}
 b.pvpReady=true;b.pvpGun=pvpSelected
 $('pvpReady').textContent=b.host&&b.peerReady?'Start match':'Ready · waiting'
 $('pvpStatus').textContent=b.peerReady?'Opponent ready · you can start':'Waiting for the other player'
 sendBasin({t:'pvp-ready',gun:pvpSelected})
 pvpPaintRoom()
 if(b.host&&b.peerReady)pvpStartMatch()
}
function pvpStartMatch(){
 const b=basin;if(!b?.pvp||!b.host||!b.pvpReady||!b.peerReady||b.ended)return
 sendBasin({t:'pvp-start',score:b.pvpScore})
 $('pvpRoom').hidden=true;requestPlay(true);pvpArenaVisible(true)
 $('pvpScoreHUD').hidden=false;pvpPaintRoom()
}
function pvpOpponentStart(m){
 const b=basin;if(!b?.pvp||b.host||!m||b.ended)return
 b.pvpScore=m.score&&Number.isInteger(m.score.host)&&Number.isInteger(m.score.guest)?m.score:{host:0,guest:0}
 $('pvpRoom').hidden=true;requestPlay(true);pvpArenaVisible(true)
 $('pvpScoreHUD').hidden=false;pvpPaintRoom()
}
function pvpEnd(winner,score){
 const b=basin;if(!b?.pvp||b.ended)return
 sanitize();state='menu';$('hud').hidden=true
 if(score&&Number.isInteger(score.host)&&Number.isInteger(score.guest))b.pvpScore=score
 b.pvpWinner=winner;b.ended=true
 pvpArenaVisible(false);$('pvpScoreHUD').hidden=true;$('menu').hidden=true
 const own=b.host?'host':'guest',other=b.host?'guest':'host'
 $('pvpTitle').textContent=winner===own?'You win':'Opponent wins'
 $('pvpSubtitle').textContent=(b.peerName||'Opponent')+' · '+b.pvpScore[own]+' : '+b.pvpScore[other]
 $('pvpWeapons').hidden=true;$('pvpOpponents').replaceChildren()
 $('pvpStatus').textContent='Stay together for a rematch or leave the room'
 $('pvpReady').textContent='Stay & rematch';$('pvpRoom').hidden=false
}
function pvpRematch(){
 const b=basin;if(!b?.pvp)return
 b.ended=false;b.pvpScore={host:0,guest:0};b.pvpReady=false;b.peerReady=false;b.pvpWinner=''
 $('pvpWeapons').hidden=false;showPvpSetup()
}
function pvpScorePoint(winner){
 const b=basin;if(!b?.pvp||!b.host||b.ended)return
 b.pvpScore??={host:0,guest:0};b.pvpScore[winner]++
 pvpPaintRoom()
 if(b.pvpScore[winner]>=10){sendBasin({t:'pvp-end',winner,score:b.pvpScore});pvpEnd(winner,b.pvpScore)}
}
function pvpSendShot(origin,direction,gun){
 if(!basin?.pvp||!basin.guest||!Number.isInteger(gun)||gun<0||gun>=10)return
 if(!pvpShotBatch){
  pvpShotBatch={o:origin.toArray(),w:gun,rays:[]}
  queueMicrotask(()=>{const batch=pvpShotBatch;pvpShotBatch=null;if(batch?.rays.length)sendBasin({t:'pvp-shot',...batch})})
 }
 if(pvpShotBatch.w===gun&&pvpShotBatch.rays.length<12)pvpShotBatch.rays.push(direction.clone().normalize().toArray())
 hit=.16;$('mark').style.color='#fff'
}
function pvpAcceptShot(m){
 const b=basin;if(!b?.pvp||!b.host||!m||!Number.isInteger(m.w)||m.w<0||m.w>=10||
   !Array.isArray(m.o)||m.o.length!==3||!m.o.every(Number.isFinite)||!Array.isArray(m.rays)||!m.rays.length||m.rays.length>12||
   !m.rays.every(ray=>Array.isArray(ray)&&ray.length===3&&ray.every(Number.isFinite)))return
 const now=performance.now();if(now-(b.lastPvpShot||0)<max(48,gunWait[m.w]*850))return
 const origin=new V(...m.o)
 const expected=eye(basinPeer);expected.y=basinPeer.root.position.y+1.645
 if(origin.distanceTo(expected)>2.3)return
 const p=player.root.position;let total=0,firstContact=null,firstPart=0,closest=Infinity
 for(const row of m.rays){
  const dir=new V(...row),length=dir.length();if(length<.97||length>1.03)continue;dir.normalize()
  const ray=new T.Ray(origin,dir);let best=gunReach[m.w],amount=0,contact=null,part=0
  for(const [y,r,n,z] of [[1.58,.244,105,3],[1.23,.37,41,0],[.83,.337,36,0],[.38,.315,28,1]]){
   const hitAt=ray.intersectSphere(new T.Sphere(new V(p.x,p.y+y,p.z),r),new V())
   if(!hitAt)continue
   const distance=hitAt.distanceTo(origin)
   if(distance<best){best=distance;amount=n;contact=hitAt;part=z}
  }
  if(!contact||obstacle(origin,dir,best)<best-.28)continue
  total+=gunPower(amount,m.w,best,player.hp,1)
  if(best<closest){closest=best;firstContact=contact;firstPart=part}
 }
 if(!firstContact)return
 b.lastPvpShot=now
 damage(player,total,basinPeer,firstContact,{part:firstPart,gun:m.w,count:m.rays.length})
}
function pvpMessage(m,b){
 if(!b?.pvp)return false
 if(m.t==='pvp-ready'){
  if(!Number.isInteger(m.gun)||m.gun<0||m.gun>=10)return true
  b.peerReady=true;b.peerGun=m.gun
  if(b.host&&!b.pvpReady)$('pvpReady').textContent='Start match'
  if(b.host&&b.pvpReady)pvpStartMatch();else pvpPaintRoom()
  return true
 }
 if(m.t==='pvp-start'){pvpOpponentStart(m);return true}
 if(m.t==='pvp-shot'){pvpAcceptShot(m);return true}
 if(m.t==='pvp-hurt'){
  if(b.guest&&Number.isFinite(m.hp)&&m.hp>=0&&m.hp<=100){
   if(m.side==='guest')player.hp=m.hp
   else if(m.side==='host'&&basinPeer)basinPeer.hp=m.hp
   if(m.score&&Number.isInteger(m.score.host)&&Number.isInteger(m.score.guest))b.pvpScore=m.score
  }
  pvpPaintRoom();return true
 }
 if(m.t==='pvp-end'){if(m.winner==='host'||m.winner==='guest')pvpEnd(m.winner,m.score);return true}
 return false
}
function pvpResetRound(){
 const b=basin;if(!b?.pvp)return
 b.pvpScore={host:0,guest:0};b.pvpReady=false;b.peerReady=false;b.pvpWinner='';pvpRespawn=0
 const side=b.guest?1:-1,x=entries[0][1]
 place(player,x+side*1.75,entries[0][2]);yaw=side<0?PI/2:-PI/2;pitch=0
 place(basinPeer,x-side*1.75,entries[0][2]);basinPeer.partner=true;basinPeer.hp=100
 for(let i=0;i<propCapacity.length;i++)propStock[i]=propCapacity[i]
 chooseVariant(pvpSelected);ammo=propCapacity[pvpSelected];pvpArenaVisible(false);pvpPaintRoom()
}
function pvpStep(dt){
 if(!basin?.pvp||basin.ended)return
 if(player.hp<=0){
  if(!pvpRespawn)pvpRespawn=1.55
  pvpRespawn-=dt
  if(pvpRespawn<=0){const side=basin.guest?1:-1,x=entries[0][1];place(player,x+side*1.75,entries[0][2]);player.hp=100;fieldHealth.reset(true);pvpRespawn=0;toast('Back in the arena')}
 }
 if(state==='play'){
  $('pvpScoreHUD').hidden=false
  const own=basin.host?'host':'guest',other=basin.host?'guest':'host'
  $('pvpScoreValue').textContent=(basin.pvpScore?.[own]||0)+'  :  '+(basin.pvpScore?.[other]||0)
  pvpPaintRoom()
 }
}
$('pvpReady').onclick=()=>{if(basin?.ended){pvpRematch();return}pvpSetupButton()}
$('pvpLeave').onclick=()=>toBasinMenu()
