// How an arena match runs and ends. The host alone decides rounds, the zone and
// the winner; everybody else is told. Then, on each screen by itself: the round
// result, or for the last one a replay of the final kill through the winner's
// eyes, the winner at the landmark, the score and a rematch.
const Match=(()=>{
 const FREEZE=3000,FIGHT=40000,ZONE=15000,HOLD=3000,TURN=3500,TO=6,TELL=250
 let r=null,show=null,told=null,count=blank()
 const room=()=>Arena.room,duel=()=>room()?.mode==='duel',now=()=>Arena.hostNow()
 function blank(){return {shots:0,hits:0,heads:0,damage:0,round:0,best:0}}
 const teamHas=(t,f)=>[...room().players.values()].some(p=>p.team===t&&f(p))
 const hp=p=>p.id===Arena.me?player.hp:p.avatar?.hp||0

 // ---------- rounds, on the host
 let bag=[]
 function kit(){
  // Both sides get the same two guns, changed every second round.
  if(bag.length<2)bag=shuffled(gunIds.filter(i=>gunTier[i]<4))
  const a=bag.pop(),b2=bag.findIndex(i=>GunFeel.kinds[i]!==GunFeel.kinds[a]);return [a,bag.splice(max(0,b2),1)[0]]
 }
 const tell=m=>{room().link.send(m);hear(m)}
 function hostStart(){if(room().isHost&&duel()){bag=[];told={n:0,kit:null,draws:0,next:0};nextRound(600)}}
 function nextRound(delay){
  const t=told;if(!t.redo){t.n++;if(!t.kit||t.n%2===1)t.kit=kit()}t.redo=false
  Object.assign(t,{phase:'fight',at:performance.now()+delay,down:new Set,judge:0,hold:[0,0],last:performance.now(),next:0})
  tell({t:'round',n:t.n,at:t.at,kit:t.kit,swap:Math.floor((t.n-1)/2)%2,score:room().score})
 }
 function fell(id){if(told?.phase&&told.phase!=='done'&&told.down){told.down.add(id);told.judge||=performance.now()+TELL}}
 function settle(team,why){
  const t=told,b=room();t.phase='done'
  if(team<0&&++t.draws<2){t.redo=true;tell({t:'won',team:-1,why,score:b.score,next:t.n})}
  else{
   if(team<0){b.score[0]++;b.score[1]++}else b.score[team]++
   t.draws=0
   const a=b.score.findIndex((n,i)=>n>=TO&&n>b.score[1-i])
   if(a>=0){const m={t:'end',won:a,score:b.score,why};told=null;b.link.send(m);Arena.finish(m);return}
   tell({t:'won',team,why,score:b.score,next:t.n+1})
  }
  t.next=performance.now()+TURN
 }
 // Runs on the network timer, so it goes on in a hidden window.
 function host(){
  const t=told,b=room();if(!t||b?.phase!=='play')return
  const at=performance.now(),dt=at-t.last;t.last=at
  if(t.phase==='done'){if(t.next&&at>=t.next)nextRound(200);return}
  // Two deaths a moment apart count as one moment.
  if(t.judge&&at>=t.judge){
   const up=[0,1].map(s=>teamHas(s,p=>!t.down.has(p.id)));t.judge=0
   if(!up[0]&&!up[1])return settle(-1,'Both down')
   if(!up[0]||!up[1])return settle(up[0]?0:1,'Elimination')
  }
  const gone=at-t.at-FREEZE
  if(t.phase==='fight'&&gone>=FIGHT){t.phase='zone';tell({t:'zone',at:t.at+FREEZE+FIGHT})}
  if(t.phase==='zone'){
   const z=zoneSpot(),there=[0,1].map(s=>teamHas(s,p=>{if(t.down.has(p.id)||hp(p)<=0)return false;const q=p.id===Arena.me?player.root.position:p.avatar.root.position;return hypot(q.x-z.x,q.z-z.z)<=z.r&&abs(q.y-z.y)<1.3}))
   const who=there[0]&&!there[1]?0:there[1]&&!there[0]?1:-1
   for(const s of [0,1])t.hold[s]=who===s?t.hold[s]+dt:there[0]&&there[1]?t.hold[s]:0
   if(at-(t.said||0)>120){t.said=at;tell({t:'hold',who:there[0]&&there[1]?2:who,part:who<0?0:min(1,t.hold[who]/HOLD)})}
   if(who>=0&&t.hold[who]>=HOLD)return settle(who,'Zone held')
   if(gone>=FIGHT+ZONE){const life=[0,1].map(s=>[...b.players.values()].filter(p=>p.team===s&&!t.down.has(p.id)).reduce((a,p)=>a+Math.round(hp(p)),0));settle(life[0]===life[1]?-1:life[0]>life[1]?0:1,life[0]===life[1]?'Even health':'More health')}
  }
 }
 function zoneSpot(){
  if(room()?.map==='sluice'){const z=Sluice.zone;return {x:Sluice.X+z.u,z:Sluice.Z+z.w,y:SLUICE.y-1,r:z.r}}
  if(DuelMaps.has(room()?.map)){const m=DuelMaps.get(room().map),z=m.zone;return {x:m.X+z.u,z:m.Z+z.w,y:m.floorAt(z.u,z.w,z.h),r:z.r}}
  return {x:Arena.C.x,z:Arena.C.z,y:stairY(Arena.C.x,Arena.C.z),r:3}
 }

 // ---------- rounds, on every screen
 const whole=n=>Number.isInteger(n)&&n>=0&&n<200
 function hear(m){
  const b=room();if(!b||b.phase!=='play'||!duel())return
  if(m.t==='round'){
   if(!Number.isFinite(m.at)||!Array.isArray(m.kit)||!m.kit.every(i=>gunCards[i]))return
   Smash.tidy() // walls stay down for the whole match
   r={n:m.n|0,at:m.at,kit:m.kit.slice(0,2),swap:m.swap===1,phase:'fight',who:-1,part:0};b.score=[m.score?.[0]|0,m.score?.[1]|0]
   count.best=max(count.best,count.round);count.round=0
   banner();Arena.spawn(true);Arena.paintScore();tone(392,392,.1,.16);card()
  }else if(!r)return
  else if(m.t==='zone'&&Number.isFinite(m.at)){r.phase='zone';r.zoneAt=m.at;tone(660,660,.12,.22);tone(880,880,.1,.3,.16);say2('The zone is open')}
  else if(m.t==='hold'){const was=r.who;r.who=m.who|0;r.part=clamp(+m.part||0);if(r.who===mineTeam()&&was!==r.who)tone(520,700,.06,.12)}
  else if(m.t==='won'){
   r.phase='done';b.score=[m.score?.[0]|0,m.score?.[1]|0];Arena.paintScore()
   show={kind:'round',t:0,team:m.team|0,why:String(m.why||'').slice(0,24),next:m.next|0};const win=show.team===mineTeam()
   sting(show.team<0?'draw':win?'win':'lose',.6)
  }
 }
 const mineTeam=()=>room()?.players.get(Arena.me)?.team??0
 const since=()=>r?now()-r.at:0
 // Held in place, hands off the trigger, until the count is over.
 const rooted=()=>duel()&&room().phase==='play'&&(!r||since()<FREEZE)
 const frozen=()=>rooted()||duel()&&r?.phase==='done'
 const left=()=>!r?0:r.phase==='zone'?max(0,ZONE-(now()-r.zoneAt)):max(0,FIGHT-max(0,since()-FREEZE))

 // ---------- small pieces of interface
 const $m=id=>$('match'+id)
 function card(){
  const el=$m('Kit');el.replaceChildren();const h=document.createElement('p');h.textContent=room().score[0]===TO-1&&room().score[1]===TO-1?'Final round':'Round '+r.n;el.append(h)
  for(const i of r.kit){const d=document.createElement('div');if(kitPicture('gun'+i)){const im=document.createElement('img');im.alt='';im.src=kitPhotos['gun'+i];d.append(im)}const n=document.createElement('b');n.textContent=gunCards[i].name;d.append(n);el.append(d)}
 }
 let note='',noteAt=-9
 function say2(text){note=text;noteAt=elapsed}
 function banner(){show=null;$m('Show').hidden=true;$m('Show').className=''}
 function paint(){
  const b=room(),on=!!b&&b.phase==='play'&&duel()&&!!r
  $m('Clock').hidden=!on;$m('Kit').hidden=!on||since()>=FREEZE+400;$m('Note').hidden=!(on&&(elapsed-noteAt<2.4||r.phase==='zone'))
  if(on){
   const s=left()/1000;setText('matchClock',r.phase==='done'?'':s>=10?String(Math.ceil(s)):s.toFixed(1));$m('Clock').classList.toggle('hot',s<10)
   if(!$m('Note').hidden)setText('matchNote',r.phase==='zone'?r.who===2?'Contested':r.who<0?'Hold the zone by the '+(b.map==='sluice'?'wheel':b.map==='ruins'?'altar':b.map==='meridian'?'chandelier':b.map==='drydock'?'cargo hold':b.map==='laststop'?'platform clock':'middle'):r.who===mineTeam()?'Holding '+Math.round(r.part*100)+'%':'They are holding it '+Math.round(r.part*100)+'%':note)
   const ink=r.who<0||r.who===2?0xffffff:Arena.ink(r.who);if(b.map==='sluice')Sluice.showZone(r.phase==='zone',ink,r.part);else if(DuelMaps.has(b.map))DuelMaps.get(b.map).showZone(r.phase==='zone',ink,r.part)
  }else{if(Sluice.built)Sluice.showZone(false);DuelMaps.hideZones()}
  $m('Layer').classList.toggle('on',showing())
  if(showing()&&!$m('Buttons').hidden){const empty=![0,1].every(t=>teamHas(t,()=>true)),own=b.players.get(Arena.me)?.ready,want=empty?'They left':own?'Waiting for the others':'Rematch';setText('matchAgain',want);$('matchAgain').disabled=empty||own}
  if(show?.kind==='round'){
   const el=$m('Show'),t=show.t,win=show.team===mineTeam();el.hidden=t<.6;el.className='round '+(show.team<0?'draw':win?'win':'lose')
   setText('matchTitle',show.team<0?'DRAW':win?'ROUND WON':'ROUND LOST');setText('matchWhy',show.why)
   const own=b.score[mineTeam()],their=b.score[1-mineTeam()];setText('matchScore',t<1.2?'':own+' : '+their)
  }
 }

 // A dead player in 2v2 looks over the team-mate's shoulder.
 let watched=null
 function watch(){
  if(!duel()||room().phase!=='play'||!collapse){watched=null;return false}
  if(DeathView.view&&!DeathView.over())return false
  const pal=[...room().players.values()].find(p=>p.id!==Arena.me&&p.team===mineTeam()&&p.avatar?.hp>0),a=pal?.avatar;if(!a)return false
  if(watched!==a){watched=a;DeathView.reset();$('down').hidden=true;toast('Watching '+pal.name)}
  const f=new V(-sin(a.root.rotation.y),0,-cos(a.root.rotation.y)),head=a.root.position.clone();head.y+=1.62
  const at=head.clone().addScaledVector(f,-2.1).add(new V(-f.z*.45,.28,f.x*.45))
  camera.position.copy(cameraSweep(head,at));camera.rotation.set((a.lookPitch||0)*.7-.05,a.root.rotation.y,0,'YXZ');camera.fov=70;camera.updateProjectionMatrix();return true
 }

 // ---------- what happened, kept for a few seconds so it can be shown again
 let tape=[],events=[]
 const KEEP=7000
 function record(id,at,m){tape.push({id,at,m});if(tape.length>1400||tape[0].at<at-KEEP){const from=performance.now()-KEEP;tape=tape.filter(e=>e.at>=from)}}
 function note2(kind,id,m){const at=performance.now();events.push({kind,id,at,m});if(events.length>160)events=events.filter(e=>e.at>at-KEEP);if(kind==='died')final={at,id,by:m.by}}
 let final=null

 // ---------- the end of the match
 function sting(kind,delay=0){
  // Three chords of our own: up for a win, down and quieter for a loss.
  const set={win:[[262,330,392],[330,392,523],[392,523,659,784]],lose:[[262,311,392],[233,277,349],[196,233,294]],draw:[[262,349],[294,392]]}[kind],v=kind==='win'?.085:.055
  set.forEach((c,i)=>c.forEach(f=>{tone(f,f,v,i===set.length-1?1.5:.34,delay+i*.2,0,'triangle');tone(f/2,f/2,v*.7,i===set.length-1?1.3:.3,delay+i*.2)}))
  if(kind==='win')tone(65,42,.3,.7,delay+.4)
 }
 // Seconds on this screen: 0 slow motion, .8 replay, 4 black, 4.3 the winner.
 const CUT={replay:.8,black:4,win:4.3,score:5.5,skip:1.5}
 function end(m){
  const b=room();told=null;count.best=max(count.best,count.round)
  const mate=final&&b.players.get(final.by),use=!DuelKills.scene&&prefs.motion!==0&&final&&performance.now()-final.at<2500&&mate&&final.by!==final.id&&tape.some(e=>e.id===final.by)
  const held=!!DuelKills.scene,calm=prefs.motion===0||matchMedia('(prefers-reduced-motion: reduce)').matches
  if(state!=='play'){state='play';$('menu').hidden=$('help').hidden=true}
  show={kind:'match',calm,held,t:0,won:m.won,by:use?final.by:null,victim:use?final.id:null,kill:final?.at||0,tape:tape.slice(),events:events.slice(),stage:'slow',skip:false,gun:propIndex,left:m.left||''}
  // A takedown was the final kill, seen up close already: let it finish.
  if(!use)show.t=CUT.black-(held?1.5:.5)
  captured=false;sanitize();tone(58,36,.4,.9);$('hud').hidden=$('pvpHud').hidden=true;document.body.classList.add('matchEnd');for(const k of ['Clock','Kit','Note'])$m(k).hidden=true
 }
 const pace=()=>!show?1:show.kind==='round'?show.t<.6?.35:1:show.stage==='slow'?show.calm?1:show.held?.6:.3:1
 const showing=()=>show?.kind==='match'
 const cut=()=>show?.cut||CUT
 function skip(){if(showing()&&show.t>=CUT.skip&&show.t<cut().win){show.t=cut().win;return true}return false}
 function begin2(){ // the replay
  const s=show;s.stage='replay';DuelKills.clear();collapse=null;DeathView.reset();$('down').hidden=true
  s.clock=s.kill-2700;s.done=new Set(s.events.filter(e=>e.at<s.clock))
  for(const p of room().players.values()){const a=p.id===Arena.me?Arena.double():p.avatar;if(!a)continue;releaseRagdoll(a);a.fall=null;a.hp=0;a.generation=-1;a.fallenLife=null;a.root.visible=a.shadow.visible=false;p.poses=null}
  s.lists=new Map();for(const p of room().players.values())s.lists.set(p.id,{list:s.tape.filter(e=>e.id===p.id&&e.at>s.clock-400).map(e=>({at:e.at,m:e.m})),lag:0,rough:0})
  // 2.24.4, 1v1 only: the kill plays first as it happened, through the
  // winner's eyes. Then it cuts back to the moment of the shot, seen from the
  // side a couple of metres off the line of fire, and the round leaves the
  // muzzle in very slow motion, crosses, and hits. The fall follows, slowed.
  // The round shown is the one that really did it: the last hit by the winner
  // on the loser, with the trigger pull it came from.
  const hit=s.events.filter(e=>e.kind==='hit'&&e.id===s.by&&e.m?.to===s.victim&&e.at<=s.kill+40).pop()
  const shot=room().size===1&&!s.calm?s.events.filter(e=>e.kind==='shot'&&e.id===s.by&&e.at<=(hit?hit.at:s.kill)+40).pop():null
  if(shot&&s.kill-shot.at<900){const died=s.events.find(e=>e.kind==='died'&&e.id===s.victim);s.bullet={at:shot.at,phase:'first',head:!!died?.m?.head,shot:shot.m,hit:hit&&hit.at>=shot.at-40?hit.m:null};s.cut={...CUT,black:CUT.black+14,win:CUT.win+14,score:CUT.score+14}}
  holes(s.clock)
 }
 // The round: a copper jacket with a lead tip, drawn a little larger than life
 // so it reads from two metres, a hot streak, a pressure ring and a vapour trail
 // back to the muzzle. Muzzle flash and the hit burst are separate pieces.
 let slug=null
 const glowMat=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false})
 function bulletArt(){
  if(slug)return slug
  slug=new T.Group();const art={}
  const body=new T.Group();slug.add(body);art.body=body
  const jacket=new T.MeshStandardMaterial({color:0xc07a3a,metalness:.92,roughness:.24}),lead=new T.MeshStandardMaterial({color:0x6d6f73,metalness:.6,roughness:.4})
  const case_=new T.Mesh(new T.LatheGeometry([[0,.0105],[.0029,.0105],[.003,.002],[.0029,-.006],[.0021,-.0115],[.0009,-.0148],[0,-.015]].map(([r,z])=>new T.Vector2(r,z)),18),jacket)
  case_.rotation.x=-PI/2;body.add(case_)
  const nose=new T.Mesh(new T.SphereGeometry(.0009,10,8),lead);nose.position.z=-.0148;body.add(nose)
  body.scale.setScalar(2.4)
  const glow=new T.Mesh(new T.SphereGeometry(.016,12,10),glowMat(0xffb060,.22));body.add(glow);art.glow=glow
  const streak=new T.Mesh(new T.CylinderGeometry(.0002,.0055,1.1,12,1,true),glowMat(0xffd9a0,.34));streak.rotation.x=PI/2;streak.position.z=.57;slug.add(streak);art.streak=streak
  const ring=new T.Mesh(new T.TorusGeometry(.016,.0016,6,28),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.2,depthWrite:false}));ring.position.z=.06;slug.add(ring);art.ring=ring
  const trail=new T.Mesh(new T.CylinderGeometry(.006,.006,1,10,1,true),glowMat(0xd9e6ff,.1));trail.rotation.x=PI/2;scene.add(trail);art.trail=trail
  const flash=new T.Group(),core=new T.Mesh(new T.SphereGeometry(.05,12,10),glowMat(0xffe0a0,.9));flash.add(core)
  for(let i=0;i<5;i++){const petal=new T.Mesh(new T.ConeGeometry(.035,.22,8,1,true),glowMat(0xff9a40,.5));petal.rotation.x=-PI/2;petal.position.z=-.1;petal.rotation.z=i*PI*2/5;petal.rotation.y=(i%2?.35:-.35);flash.add(petal)}
  scene.add(flash);art.flash=flash
  const burst=new T.Group();for(let i=0;i<14;i++){const d=new T.Mesh(new T.SphereGeometry(.012+.01*rnd(),8,6),new T.MeshBasicMaterial({color:0x6e0a08,transparent:true,opacity:.95}));d.userData.v=new V(rnd()-.5,rnd()*.6-.1,rnd()*.9+.3);burst.add(d)}
  scene.add(burst);art.burst=burst
  slug.userData=art;for(const o of [slug,trail,flash,burst])o.visible=false
  scene.add(slug);return slug
 }
 function hideBullet(){if($('blackout'))$('blackout').style.background='';if(!slug)return;const u=slug.userData;for(const o of [slug,u.trail,u.flash,u.burst])o.visible=false}
 const chest=a=>a.root.position.clone().add(new V(0,1.32*(1-.35*(a.lowPose||0))-.9*(a.prone||0),0))
 const muzzle=a=>a.prop?.visible?a.prop.localToWorld(new V(0,.01,-.59)):a.root.position.clone().add(new V(0,1.45*(1-.35*(a.lowPose||0)),0)).add(new V(-sin(a.root.rotation.y),0,-cos(a.root.rotation.y)).multiplyScalar(.6))
 function look(pos,at,fov,roll=0){camera.position.copy(pos);camera.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(pos,at,upAxis));if(roll)camera.rotateZ(roll);camera.fov=fov;camera.updateProjectionMatrix()}
 function avatars(){const s=show,b=room();return {eye:s.by===Arena.me?Arena.double():b.players.get(s.by)?.avatar,vic:s.victim===Arena.me?Arena.double():b.players.get(s.victim)?.avatar}}
 // One hole per hit, however often the tape passes it.
 const mark=(a,v)=>{if(!(a.wounds||[]).some(w=>w.v===v))addClothMark(a,v)}
 const figure=id=>id===Arena.me?Arena.double():room().players.get(id)?.avatar
 // Bullet holes as they were at a moment of the tape: every hit before it.
 function holes(t){
  const s=show
  for(const p of room().players.values()){const a=figure(p.id);if(a)clearCondition(a)}
  for(const e of s.events)if(e.kind==='hit'&&e.at<t&&Array.isArray(e.m?.a)){const a=figure(e.m.to);if(a)mark(a,e.m.a)}
 }
 function followAll(){for(const p of room().players.values()){const a=figure(p.id);if(a?.root.visible)followCloth(a)}}
 // How far one can see along a line: anything drawn and solid counts, crates
 // and props without collision too. Run once per replay, not every frame.
 const sightRay=new T.Raycaster()
 function seen(p,v,far,skip){
  sightRay.set(p,v);sightRay.far=far;let n=far
  const own=m=>{for(let o=m;o;o=o.parent)if(skip.includes(o))return true;return false}
  scene.traverseVisible(m=>{if(!m.isMesh||m.material?.transparent||m.material?.opacity<1)return;try{const h=sightRay.intersectObject(m,false)[0];if(h&&h.distance<n&&!own(m))n=h.distance}catch{}})
  return n
 }
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?new V(...v):null
 // Back to the moment of the shot: everybody standing again, the tape re-read.
 function rewind(at){
  const s=show,b=room()
  for(const p of b.players.values()){const a=p.id===Arena.me?Arena.double():p.avatar;if(!a)continue;releaseRagdoll(a);a.fall=null;a.hp=0;a.generation=-1;a.fallenLife=null;p.poses=null}
  s.clock=min(at-10,s.kill-20);s.done=new Set(s.events.filter(e=>e.at<s.clock));holes(s.clock)
  s.lists=new Map();for(const p of b.players.values())s.lists.set(p.id,{list:s.tape.filter(e=>e.id===p.id&&e.at>s.clock-900).map(e=>({at:e.at,m:e.m})),lag:0,rough:0})
  for(const p of b.players.values()){const a=p.id===Arena.me?Arena.double():p.avatar;if(!a)continue;Arena.follow({...p,avatar:a,poses:s.lists.get(p.id)},0,s.clock);if(a.hp>0&&a.replica){animateActor(a,0,clamp(a.replica[6],0,7));remoteVariant(a,a.viewIndex||0)}}
 }
 function bulletCam(dt){
  const s=show,B=s.bullet,{eye,vic}=avatars()
  if(!eye||!vic){B.phase='done';hideBullet();return false}
  if(B.phase==='cut'){
   // A hard cut back in time, with a short white-out and a low whoosh.
   rewind(B.at);eye.root.visible=eye.shadow.visible=vic.root.visible=vic.shadow.visible=true;overlay.visible=false;scene.updateMatrixWorld(true)
   // Lands where it really hit: the stitch on the clothes it went through,
   // else the point it was seen to strike, else the nearest end of the shot.
   const spot=Array.isArray(B.hit?.a)?decodeAnchor(vic,B.hit.a):null
   const ends=(Array.isArray(B.shot?.to)?B.shot.to:[]).map(vec).filter(Boolean),c0=chest(vic)
   const near=ends.sort((x,y)=>x.distanceTo(c0)-y.distanceTo(c0))[0]
   const to=spot?skinPoint(spot):vec(B.hit?.p)||(near&&near.distanceTo(c0)<1.3?near:null)||(B.head&&vic.head?vic.head.getWorldPosition(new V()).add(new V(0,.07,0)):c0)
   // Leaves from where it really left: the gun in the hands when it is there
   // and near the real start, else the real start itself.
   const o=vec(B.shot?.o),gun=eye.prop?.visible?muzzle(eye):null
   const from=gun&&(!o||gun.distanceTo(o)<1.2)?gun:o||muzzle(eye)
   B.spot=spot?B.hit.a:null;B.part=spot?.part??(B.head?3:0)
   const d=to.clone().sub(from),len=d.length(),dir=d.clone().normalize()
   let side=new V(-dir.z,0,dir.x).normalize();const mid=from.clone().lerp(to,.5)
   // The open side: the one where fewer of the camera's views are blocked.
   // Walls, crates and props without collision all count.
   const skip=[eye.root,vic.root],open=v=>{
    // The camera's own lines, as it will ride: lead, then along the flight.
    let n=0;const views=[[from.clone().addScaledVector(v,2.4).addScaledVector(dir,-.9),from.clone().addScaledVector(dir,.7)]]
    for(const k of [0,.25,.5,.75,1]){const c=from.clone().addScaledVector(dir,min(k*len,max(0,len-1.1)));views.push([c.clone().addScaledVector(v,2.1).addScaledVector(dir,-.55),c.clone().addScaledVector(dir,.4)])}
    for(const [cam,at] of views){const w=cam.clone().sub(at),L=w.length();w.normalize();if(min(wallRay(at,w,L),seen(at,w,L,skip))<L-.15)n++}
    return -n}
   if(open(side)<open(side.clone().negate()))side.negate()
   Object.assign(B,{phase:'lead',t:0,from,to,dir,len,side,u:0,time:clamp(len/7,1.7,3.4)})
   bulletArt();tone(180,40,.12,.6,0,0,'sine');$('blackout').style.background='#fff'
  }
  const A=slug.userData,up=new V(0,1,0)
  eye.root.visible=eye.shadow.visible=vic.root.visible=vic.shadow.visible=true;overlay.visible=false;followAll()
  // The side view is no gun sight: drop any scope left from the first look.
  zoom=reload=0
  if(B.phase==='lead'){
   // Time stands still on the shooter, side on, gun up. Then it fires.
   B.t+=dt;const u=smooth(B.t/.9)
   $('blackout').style.opacity=String(max(0,1-B.t/.25))
   const pos=B.from.clone().addScaledVector(B.side,mix(2.6,2.2,u)).addScaledVector(B.dir,mix(-1.1,-.7,u)).add(new V(0,mix(.05,.12,u),0))
   look(cameraSweep(B.from,pos),B.from.clone().addScaledVector(B.dir,mix(.4,1.1,u)),44)
   if(B.t>=.9){
    B.phase='fly';B.t=0;$('blackout').style.opacity='0';$('blackout').style.background=''
    A.flash.position.copy(B.from);A.flash.lookAt(B.from.clone().add(B.dir));A.flash.visible=true;A.flash.scale.setScalar(.2)
    slug.visible=A.trail.visible=true;tone(1500,260,.06,1.8,0,0,'sine');tone(110,38,.16,1.6);tone(60,30,.2,.9)
   }
   return true
  }
  if(B.phase==='fly'){
   B.t+=dt;B.u=min(1,B.t/B.time)
   // Leaves the muzzle slowly, then crosses at an even, very slow pace.
   const k=(B.u<.12?B.u*B.u/.24:B.u-.06)/.94,dist=clamp(k,0,1)*B.len,at=B.from.clone().addScaledVector(B.dir,dist)
   slug.position.copy(at);slug.lookAt(at.clone().add(B.dir));slug.rotateY(PI);A.body.rotation.z+=dt*9;A.ring.scale.setScalar(1+B.u*3);A.ring.material.opacity=.2*(1-B.u*.6)
   A.trail.position.copy(B.from.clone().lerp(at,.5));A.trail.scale.set(1,max(.001,dist),1);A.trail.lookAt(at);A.trail.rotateX(PI/2);A.trail.material.opacity=.1
   const f=min(1,B.t/.35);A.flash.scale.setScalar(mix(.2,1.6,smooth(f/.4)));A.flash.children.forEach(c=>c.material.opacity=(c===A.flash.children[0]?.9:.5)*(1-f));A.flash.visible=f<1
   // The camera rides alongside a couple of metres off, and stops short of
   // the target so the round goes in on its own.
   const ride=min(dist,max(0,B.len-1.1)),c=B.from.clone().addScaledVector(B.dir,ride)
   const pos=c.clone().addScaledVector(B.side,2.1).addScaledVector(B.dir,-.55).add(new V(0,.14,0))
   look(cameraSweep(c,pos),c.clone().addScaledVector(B.dir,.85),40,.02*sin(B.u*PI))
   if(B.u>=1){
    B.phase='fall';B.t=0;slug.visible=false;A.trail.visible=false
    A.burst.position.copy(B.to);A.burst.lookAt(B.to.clone().add(B.dir));A.burst.visible=true;A.burst.children.forEach(d=>d.position.set(0,0,0))
    try{if(B.spot)mark(vic,B.spot);bloodHit(vic,60,eye,B.to.clone(),B.spot?{anchor:B.spot,part:B.part}:null);impactMotion(vic,eye,B.to.clone(),60)}catch{}
    s.clock=max(s.clock,s.kill-20)
    s.cut={...CUT,black:s.t+3.3,win:s.t+3.6,score:s.t+4.8};tone(70,40,.35,.5);tone(900,120,.05,.25)
   }
   return true
  }
  if(B.phase==='fall'){
   B.t+=dt;const u=smooth(B.t/3)
   A.burst.children.forEach(d=>{d.position.addScaledVector(d.userData.v,dt*.35);d.userData.v.y-=dt*.9;d.material.opacity=max(0,.95-B.t*.5)});A.burst.visible=B.t<2
   const c=vic.fall?.nodes?.Hips?.p?.clone()||chest(vic);c.y+=.2*(1-u)
   const want=B.to.clone().addScaledVector(B.side,mix(2.1,3.8,u)).addScaledVector(B.dir,mix(-.2,.9,u)).add(new V(0,mix(.1,1.3,u),0))
   look(cameraSweep(c,want),c,mix(40,52,u))
   return true
  }
  return false
 }
 function replay(dt){
  const s=show,b=room(),near=s.clock>s.kill-260,B=s.bullet,slow=B&&B.phase==='fall'?.3:1
  GunFeel.recoil(dt);kick=GunFeel.kickNow()
  // After the kill has been seen as it was, cut to the side view.
  if(B&&B.phase==='first'&&s.clock>s.kill+1000)B.phase='cut'
  if(B&&(B.phase==='cut'||B.phase==='lead'||B.phase==='fly')){bulletCam(dt);return}
  s.clock+=dt*1000*(B&&B.phase==='fall'?slow:near?.42:1)
  for(const p of b.players.values()){
   const a=p.id===Arena.me?Arena.double():p.avatar;if(!a)continue
   Arena.follow({...p,avatar:a,poses:s.lists.get(p.id)},dt,s.clock-(p.id===s.by?0:110))
   if(a.fall)poseFall(a,dt*slow)
   else if(a.hp>0&&a.replica){animateActor(a,dt,clamp(a.replica[6],0,7));remoteVariant(a,a.viewIndex||0);if(a.prone)applyProneBody(a,a.prone)}
  }
  const eye=s.by===Arena.me?Arena.double():b.players.get(s.by)?.avatar
  for(const e of s.events)if(!s.done.has(e)&&e.at<=s.clock){
   s.done.add(e);const p=b.players.get(e.id),a=e.id===Arena.me?Arena.double():p?.avatar;if(!a)continue
   if(e.kind==='shot'){if(e.id===s.by){GunFeel.shot(e.m.w,()=>.5);fxShot(false,0,.9,e.m.w);report()}else Arena.heard({...p,avatar:a},e.m)}
   if(e.kind==='hit'&&Array.isArray(e.m?.a)){const t=figure(e.m.to);if(t)mark(t,e.m.a)}
   if(e.kind==='died'&&a.hp>0){a.hp=0;a.fallenLife=a.generation;hideKnife(a);if(e.m?.head)a.fellTo='head';startFall(a,eye||a);if(e.id===s.victim)GunFeel.mark('kill')}
  }
  followAll()
  if(B&&B.phase==='fall'){bulletCam(dt);return}
  if(!eye||eye.hp<=0){camera.updateProjectionMatrix();return}
  // Through the winner's eyes, with the winner's gun.
  eye.root.visible=eye.shadow.visible=false;if(eye.killKnife)eye.killKnife.visible=false
  const p=eye.root.position,knife=eye.knifePose>=1,ads=eye.aimPose||0
  camera.position.set(p.x,p.y+1.645*(1-.32*(eye.lowPose||0)),p.z);camera.rotation.set(eye.lookPitch||0,eye.root.rotation.y,0,'YXZ')
  weapon=knife?1:2;if(propIndex!==(eye.viewIndex||0)){propIndex=eye.viewIndex||0;compactActive=propIndex!==0;ammo=propCapacity[propIndex]}
  GunParts.wear(propIndex,eye.who?.fits?.[propIndex]||null)
  swap=0;meleeFX=useFX=null;unarmed=false;yaw=eye.root.rotation.y;pitch=eye.lookPitch||0;zoom=knife?0:ads;reload=eye.reloadPose?1.56*(1-eye.reloadPose):0;overlay.visible=true;player.hp=100;player.vel.copy(eye.vel)
  camera.fov=mix(prefs.fov??80,typeof Gunsmith!=='undefined'?Gunsmith.aimFov():39,zoom)+(compactActive&&!knife?glassFovShift(propIndex,zoom):0);camera.updateProjectionMatrix()
 }
 function stagePlace(){
  const b=room();if(b.map==='sluice')return {x:Sluice.X+3.1,z:Sluice.Z+1.9,yaw:PI,from:[-1.1,1.25,4.4],look:1.1}
  if(DuelMaps.has(b.map))return DuelMaps.get(b.map).stage()
  return stage||=findStage()
 }
 // In the Village: cleared ground by a house, where no plant stands between the
 // winner and the camera. The same for everybody, and looked for only once.
 let stage=null
 function findStage(){
  const {x:X,z:Z}=Arena.C,up=new V(0,1.2,0),bare=(x,z)=>reserved(x,z,.3)&&bank(x,z)>1.2,out=(x,z)=>!camps.some(c=>abs(c.x-x)<5.6&&abs(c.z-z)<5.6)&&hypot(x-X,z-Z)<27
  let best=null,score=-1
  for(let x=X-22;x<=X+22;x+=2)for(let z=Z-22;z<=Z+22;z+=2){
   if(!out(x,z)||bank(x,z)<1.2||solids.some(o=>o.top>stairY(x,z)+.2&&hypot(o.x-x,o.z-z)<o.r+.8))continue
   const y=stairY(x,z);if(abs(y-ground(x,z))>.5||wallRay(new V(x,y+1.2,z),up.clone().normalize(),9)<8.9)continue // out of doors
   for(let k=0;k<8;k++){
    const yaw=k*PI/4,f=new V(-sin(yaw),0,-cos(yaw)),p=new V(x,y,z).add(up);let n=0
    for(const turn of [-.55,-.3,0,.35]){const d=f.clone().applyAxisAngle(upAxis,turn),r=min(wallRay(p,d,4.6),obstacle(p,d,4.6));if(r<4.4||!out(x+d.x*4,z+d.z*4)){n=-1;break}for(const q of [1,2,3,4])if(bare(x+d.x*q,z+d.z*q)&&abs(stairY(x+d.x*q,z+d.z*q)-y)<.35)n++}
    if(n<0)continue
    // Something built behind is better than open jungle.
    const back=wallRay(p,f.clone().negate(),9);n+=back<9&&back>1.2?5:0
    if(n>score){score=n;best={x,z,yaw}}
   }
  }
  return best||{x:Arena.spots[0][0],z:Arena.spots[0][1],yaw:0}
 }
 function begin3(){ // the winner
  GunParts.rewear()
  const s=show,b=room();s.stage='win';overlay.visible=false;zoom=reload=0;weapon=2;collapse=null;DeathView.reset();$('down').hidden=true;player.root.visible=player.shadow.visible=false
  const list=[...b.players.values()].filter(p=>p.team===s.won),at=stagePlace();s.at=at;s.cast=[]
  for(const p of b.players.values()){const a=p.id===Arena.me?Arena.double():p.avatar;if(!a)continue;releaseRagdoll(a);hideKnife(a);a.fall=null;a.root.visible=a.shadow.visible=false;a.hp=0}
  const f=new V(-sin(at.yaw),0,-cos(at.yaw)),side=new V(f.z,0,-f.x)
  list.forEach((p,i)=>{
   const a=p.id===Arena.me?Arena.double():p.avatar;if(!a)return
   const off=list.length>1?(i?-.62:.62):0;place(a,at.x+side.x*off,at.z+side.z*off);a.root.rotation.set(0,at.yaw,0,'YXZ')
   Object.assign(a,{hp:100,lowPose:0,aimPose:0,knifePose:0,reloadPose:0,prone:0,sliding:false,stowed:false,remoteVault:null,remoteRoll:null,lookPitch:.04,replica:[0,0,0,0,100,0,0,0]});a.shownGun=undefined;s.cast.push(a)
  })
  s.f=f;s.side=side;finalCard();sting(s.won===mineTeam()?'win':'lose')
 }
 function winner(dt){
  const s=show,u=s.t-cut().win,{at,f,side}=s
  for(const a of s.cast){a.aimPose=.75*smooth((u-.5)/.5)*(1-smooth((u-2.2)/.8));animateActor(a,dt,0);remoteVariant(a,a.viewIndex||0)}
  // A slow push in from low and to one side.
  const push=s.calm?.6:smooth(u/7),y=stairY(at.x,at.z,at.y)+.95,c=new V(at.x,y+.18,at.z),eye=c.clone().addScaledVector(f,mix(3.5,2.35,push)).addScaledVector(side,mix(1.5,.75,push));eye.y=y+mix(-.12,.2,push)
  camera.position.copy(cameraSweep(c,eye));camera.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,c.clone().addScaledVector(side,-.55),upAxis));camera.fov=46;camera.updateProjectionMatrix()
 }
 function finalCard(){
  const s=show,b=room(),win=s.won===mineTeam(),el=$m('Show');el.hidden=false;el.className='match '+(win?'win':'lose')
  setText('matchTitle',win?'YOU WIN':'YOU LOSE');setText('matchWhy',s.left||(win?'':[...b.players.values()].filter(p=>p.team===s.won).map(Arena.label).join(' + ')+' won'))
  setText('matchScore','')
 }
 function step(dt){
  if(show){
   const was=show.t;show.t+=dt/pace()
   if(show.kind==='match'){
    const s=show
    if(s.stage==='slow'&&s.t>=CUT.replay){if(s.by!==null&&s.t<CUT.black)begin2();else s.stage='cut'}
    const C=cut()
    if(s.stage==='replay'&&s.t<C.black)replay(dt)
    if(s.t>=C.win&&s.stage!=='win'){hideBullet();begin3()}
    if(s.stage==='win')winner(dt)
    const dark=s.t<C.win?smooth((s.t-C.black+.12)/.14):1-smooth((s.t-C.win)/.4)
    $('blackout').style.opacity=s.t>C.black-.2?dark:0
    if(s.bullet?.phase==='lead')$('blackout').style.opacity=String(max(0,1-s.bullet.t/.25))
    $m('Tag').hidden=s.stage!=='replay';if(s.stage==='replay')setText('matchTag','Final kill  ·  '+Arena.label(room().players.get(s.by)))
    $m('Skip').hidden=s.t<CUT.skip||s.t>=C.win
    if(s.stage==='win'&&was<C.score&&s.t>=C.score){
     const b=room(),own=b.score[mineTeam()],their=b.score[1-mineTeam()],acc=count.shots?Math.round(100*count.hits/count.shots):0
     setText('matchScore',own+' : '+their);const box=$m('Stats');box.replaceChildren();box.hidden=false
     const good=s.won===mineTeam()?null:acc>=35?'Good aim today.':count.best>=150?'One of those rounds was huge.':count.heads?'Clean headshots.':'You made them work for it.'
     for(const [n,v] of [['Accuracy',acc+'%'],['Damage',Math.round(count.damage)],['Headshots',count.heads],[duel()?'Best round':'Kills',duel()?Math.round(count.best)+' damage':b.players.get(Arena.me)?.kills||0]]){const d=document.createElement('div'),k=document.createElement('span'),x=document.createElement('b');k.textContent=n;x.textContent=v;d.append(k,x);box.append(d)}
     if(good){const q=document.createElement('p');q.textContent=good;box.append(q)}
     setText('matchAgain','Rematch');$('matchAgain').disabled=false;$m('Buttons').hidden=false;$m('Again').focus({preventScroll:true});if(document.pointerLockElement)document.exitPointerLock()
    }
   }
  }
 }
 // The score counts, the room or the next match: every way out passes here.
 function clear(){hideBullet();GunParts.rewear();$('blackout').style.background='';document.body.classList.remove('matchEnd');watched=null;show=r=told=final=null;tape=[];events=[];count=blank();for(const k of ['Show','Kit','Clock','Note','Tag','Skip','Stats','Buttons'])$m(k).hidden=true;if(Sluice.built)Sluice.showZone(false);DuelMaps.hideZones()}
 $('matchAgain').onclick=()=>{Arena.again()}
 $('matchGuns').onclick=()=>Arena.leavePlay()
 $('matchQuit').onclick=()=>toBasinMenu()
 $('matchSkip').onclick=skip
 addEventListener('keydown',e=>{if(!showing())return;e.stopImmediatePropagation();if(['Space','Enter','Escape'].includes(e.code)&&skip())e.preventDefault()},true)
 $m('Layer').onclick=e=>{if(!e.target.closest('button'))skip()}
 const tally=(k,n=1)=>{count[k]+=n;if(k==='damage')count.round+=n}
 return {rooted,watch,get count3(){return rooted()?clamp(Math.ceil((FREEZE-since())/1000),1,3):0},hostStart,host,hear,fell,frozen,paint,step,pace,record,event:note2,end,clear,skip,tally,duel,zoneSpot,CUT,FREEZE,FIGHT,ZONE,TO,
  get kit(){return duel()&&r?r.kit:null},get swap(){return !!r?.swap},get showing(){return showing()},get round(){return r},get show(){return show},get count(){return count},get told(){return told}}
})()
