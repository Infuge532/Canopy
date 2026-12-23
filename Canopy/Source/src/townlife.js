// Village life: talking to residents, how they react when a gun is pointed at
// them (run, give in and get robbed, or draw a pistol and fight back), small
// conversations between neighbours, and a resident in each village who sells
// the location of a hidden cache. Reactions run where the villagers are
// simulated: in Solo and Free Roam, and on the host in Duo.
const TownLife=(()=>{
 const BIOS=[
  'I have kept the produce counter since my mother ran it. Prices go up whenever the patrols come through.',
  'I grow rice on the terraces east of here. The patrols trample half of it every season.',
  'I listen more than I talk. You would be amazed what people let slip over a cup of tea.',
  'My family has worked this forge for six generations. Blades first, now guns. Steel is steel.',
  'I pound mochi before dawn, as my father did. After dark I stay in. Everyone does now.',
  'Silk comes up the river twice a month. When the boats are late, so is everything else.',
  'I teach the children their letters in the pottery studio when the kiln is cold.',
  'I used to run supplies for the soldiers. Now I just keep my ears open.',
  'I dye with indigo and weave at night. My hands are steady. My nerves are not what they were.',
  'I sweep the shrine steps and watch who comes and goes. Today that includes you.']
 const SAY={
  surrender:['Yamete! Don\u2019t shoot! Take what you want!','Onegai! I\u2019m not armed!','Easy! Easy! I\u2019ll do whatever you say!'],
  flee:['Gun! Everybody inside!','Nigero! Run!','Leave us alone!'],
  fight:['Not in my village!','Put it down or I put you down!','You picked the wrong door, stranger.'],
  robbed:['Take it. Just take it and go.','That was everything I had.','You\u2019ll get what\u2019s coming to you.'],
  calm:['Just... go. Please.','Don\u2019t ever do that again.','I\u2019ll pretend that didn\u2019t happen.'],
  holster:['And stay away.','Don\u2019t come back.']}
 const CHATS=[
  ['Did you hear the shooting by the river last night?','Hard to miss. I didn\u2019t sleep a wink.'],
  ['The boats are late again.','Then the prices go up again.'],
  ['Your rice looks better this year.','Fewer boots trampling it.'],
  ['Someone was asking about the old cache in the hills.','Let them ask. Nobody who looks for it comes back rich.'],
  ['Are you taking the noren in early tonight?','Everyone is. Nobody wants to be out after dark.'],
  ['Will there be a matsuri this year?','The lanterns are up. That is a start.'],
  ['My roof leaks again.','Tetsuo might have tiles left over.']]
 // Each resident has a habit when a gun is raised at them.
 const TEMPER=['surrender','flee','surrender','fight','flee','surrender','flee','fight','surrender','flee']
 const SAGE=[2,7]
 const hostile=[0,0]
 let panel=null,say=null,tag=null,topic=null,focus=null,lastChat=0,cache=null,heard=-9
 const v1=new V(),v2=new V(),v3=new V(),v4=new V(),qa=new T.Quaternion(),qb=new T.Quaternion(),qc=new T.Quaternion(),qd=new T.Quaternion()
 const pick=a=>a[Math.floor(rnd()*a.length)]
 const home=r=>Math.floor(r.id/5)
 const marketOf=t=>villages[t].buildings[t?5:4]
 const traderOf=t=>villagers.find(r=>r.id===(t?5:0))
 const chest=r=>v1.copy(r.root.position).setY(r.root.position.y+1.22*r.size)

 // ---------- what scares a resident
 // An armed visitor is normal now. Fresh gunfire, a raised gun or a rival in
 // sight is not. A resident in a stand-off keeps their ground.
 const baseThreat=seesThreat,baseFrighten=frighten,baseHit=residentHit
 seesThreat=function(r){
  if(r.react)return null
  if(elapsed-(craftState.shotAt??-99)<5)return baseThreat(r)
  if(basin?.duo&&basinPeer.armedShown&&elapsed-(basinPeer.shotAt??-99)<5&&localSight(r,basinPeer))return basinPeer
  for(const a of actors)if(!a.player&&localSight(r,a))return a
  return null
 }
 frighten=function(r,source){
  if(r.hermit)return baseFrighten(r,source)
  const k=r.react?.kind
  if(k==='fight'&&r.hp>45)return
  if(k==='surrender'||k==='fight'){end(r);r.mode='daily'}
  return baseFrighten(r,source)
 }
 residentHit=function(r,n,a=player,...hit){
  const was=r.hp
  baseHit(r,n,a,...hit)
  if(r.hermit){if(was>0&&!r.hp&&a===player){toast('You killed someone who lived here');Lodges.lost(r)}return}
  if(a===player&&was>0&&!basin?.guest){
   hostile[home(r)]=max(hostile[home(r)],elapsed+300)
   if(r.hp>45&&TEMPER[r.id]==='fight'&&!r.react){start(r,'fight')}
  }
 }

 // ---------- speech
 function ui(){
  if(panel)return
  const css=document.createElement('style')
  css.textContent=
   '#say{position:absolute;left:50%;bottom:calc(22vh + 26px);transform:translateX(-50%);max-width:min(720px,80vw);text-align:center;font-size:17px;'+
   'text-shadow:0 1px 3px #000,0 0 12px #000a;pointer-events:none;transition:opacity .25s}#say b{color:#ffd27a;margin-right:8px}'+
   '#lifeTag{position:absolute;right:3vw;top:calc(4vh + 96px);font-size:11px;letter-spacing:.1em;text-transform:uppercase;text-align:right;border-right:2px solid #7fd3b5;padding-right:8px;max-width:38vw}'+
   '#talk{position:fixed;inset:0;display:flex;align-items:flex-end;justify-content:center;z-index:30}'+
   // 2.24: a conversation is a scene, not a form. Letterbox bars, the
   // speaker's name over the subtitle at the lower left, replies on the right.
   '#talk:not(.bench){pointer-events:none;background:linear-gradient(to top,#000d 0,#0009 20vh,#0000 46vh),radial-gradient(ellipse at 50% 45%,#0000 55%,#0006)}'+
   '#talk:not(.bench):before,#talk:not(.bench):after{content:"";position:absolute;left:0;right:0;height:8.5vh;background:#030504;transition:transform .5s cubic-bezier(.2,.8,.2,1);z-index:0}'+
   '#talk:not(.bench):before{top:0;transform:translateY(-100%)}#talk:not(.bench):after{bottom:0;transform:translateY(100%)}#talk.on:not(.bench):before,#talk.on:not(.bench):after{transform:none}'+
   '#talk:not(.bench) .sheet{position:absolute;left:0;right:0;bottom:8.5vh;z-index:1;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) min(420px,38vw);gap:5vw;align-items:end;padding:0 6vw 3.4vh;pointer-events:auto;opacity:0;transform:translateY(14px);transition:opacity .35s .12s,transform .45s .12s cubic-bezier(.2,.8,.2,1)}'+
   '#talk.on:not(.bench) .sheet{opacity:1;transform:none}'+
   '#talk .role{font:600 12px/1 Barlow;letter-spacing:.24em;text-transform:uppercase;color:#b8cdbf;display:flex;align-items:center;gap:10px;margin-bottom:8px}#talk .role:before{content:"";width:30px;height:2px;background:#ffd27a}'+
   '#talk:not(.bench) h2{margin:0;font:700 clamp(28px,3.4vw,46px)/1 Barlow;letter-spacing:.03em;text-transform:uppercase;color:#fff;text-shadow:0 3px 14px #000c}'+
   '#talk .line{font:500 clamp(17px,1.5vw,22px)/1.5 Barlow;color:#f2f5ee;max-width:62ch;min-height:4.5em;margin:14px 0 0;text-shadow:0 2px 6px #000,0 0 18px #000a}#talk .line i{font-style:normal;opacity:0}'+
   '#talk .opts{display:flex;flex-direction:column;gap:5px}'+
   '#talk:not(.bench) .opts button{display:grid;grid-template-columns:26px 1fr;align-items:center;gap:12px;text-align:left;background:linear-gradient(90deg,#08130fe6,#08130f99);border:0;border-left:2px solid #ffffff1c;padding:10px 14px;font:600 16px/1.25 Barlow;color:#e6ece4;cursor:pointer;transition:transform .14s,background .14s,border-color .14s,color .14s}'+
   '#talk:not(.bench) .opts button kbd{display:grid;place-items:center;width:24px;height:24px;border:1px solid #ffffff4a;border-radius:3px;font:700 12px Consolas,monospace;color:#ffd27a}'+
   '#talk:not(.bench) .opts button:hover:not(:disabled),#talk:not(.bench) .opts button.sel:not(:disabled){background:linear-gradient(90deg,#1e3a2df2,#132a20cc);border-left-color:#ffd27a;color:#fff;transform:translateX(5px)}'+
   '#talk:not(.bench) .opts button.asked{color:#a7b5ab}#talk:not(.bench) .opts button.asked kbd{color:#a7b5ab;border-color:#ffffff26}'+
   '#talk:not(.bench) .opts button:disabled{opacity:.38;cursor:default}#talk:not(.bench) .opts button.leave{margin-top:6px;background:none;color:#c9d2c5}'+
   '#talk .keys{grid-column:1/-1;justify-self:end;font:600 11px Barlow;letter-spacing:.16em;text-transform:uppercase;color:#c9d2c599;margin-top:-6px}'+
   '@media(max-width:760px){#talk:not(.bench) .sheet{grid-template-columns:1fr;gap:16px;padding:0 5vw 2vh}#talk .line{min-height:3em}}'+
   '@media(prefers-reduced-motion:reduce){#talk:not(.bench):before,#talk:not(.bench):after,#talk:not(.bench) .sheet,#talk:not(.bench) .opts button{transition:none}}'
  document.head.appendChild(css)
  say=document.createElement('div');say.id='say';say.style.opacity=0;$('hud').appendChild(say)
  tag=document.createElement('div');tag.id='lifeTag';tag.className='tag';tag.hidden=true;$('hud').appendChild(tag)
  panel=document.createElement('div');panel.id='talk';panel.hidden=true;panel.innerHTML='<div class="sheet"></div>'
  panel.addEventListener('mousedown',e=>e.stopPropagation())
  document.body.appendChild(panel)
 }
 let sayUntil=0
 function speak(r,text){
  ui()
  if(r.root.position.distanceTo(player.root.position)>22)return
  say.replaceChildren();const b=document.createElement('b');b.textContent=r.name;say.append(b,text)
  say.style.opacity=1;sayUntil=elapsed+3.6
 }

 // ---------- stand-offs
 function start(r,kind){
  if(r.home?.visitor===r&&r.mode!=='inside'&&r.mode!=='shelter')r.home.visitor=null
  r.react={kind,t:0,calm:0,next:elapsed+rand(.7,1.1)}
  r.route=[];r.greeting=r.wave=0
  if(kind==='flee'){speak(r,pick(SAY.flee));r.react=null;r.mode=r.mode==='inside'?'inside':'daily';baseFrighten(r,player);return}
  r.mode=kind==='fight'?'fight':'surrender'
  speak(r,pick(SAY[kind]))
  if(kind==='fight')hostile[home(r)]=max(hostile[home(r)],elapsed+300)
 }
 function end(r){
  if(r.gun)r.gun.visible=false
  r.react=null
 }
 function relax(r,line){
  end(r);r.mode='daily';r.cool=20;r.visitIn=max(r.visitIn||0,25)
  if(line)speak(r,line)
 }
 function rob(r){
  const t=home(r),money=Math.round(rand(14,46)),got=[]
  if(rnd()<.3){storeItem('lighter');got.push(kitNames.lighter)}
  if(rnd()<.12){storeItem('watch');got.push(kitNames.watch)}
  Economy.earn(money)
  hostile[t]=max(hostile[t],elapsed+240)
  speak(r,pick(SAY.robbed))
  toast('Robbed '+r.name+'   /   $'+money+(got.length?'   ·   '+got.join(', '):''))
  noise(1600,.06,.1);tone(420,300,.05,.12)
  r.robbedAt=elapsed
  end(r);r.mode='daily';baseFrighten(r,player)
 }
 // Point the right arm at a target, shoulder then elbow.
 function aimBone(bone,child,target,w){
  if(!bone||!child)return
  bone.getWorldPosition(v2);child.getWorldPosition(v3)
  const cur=v3.sub(v2).normalize(),want=v4.copy(target).sub(v2).normalize()
  qa.setFromUnitVectors(cur,want);qb.identity().slerp(qa,w)
  bone.getWorldQuaternion(qc).premultiply(qb)
  bone.parent.getWorldQuaternion(qd).invert()
  bone.quaternion.copy(qd.multiply(qc));bone.updateMatrixWorld(true)
 }
 function pistol(r){
  if(r.gun)return r.gun
  const g=group(scene,0,0,0),m=std(0x23272a,{roughness:.42,metalness:.65}),grip=std(0x3a2a20,{roughness:.8})
  part(g,m,0,.012,.04,.034,.044,.19)
  part(g,grip,0,-.045,-.03,.03,.1,.045,0,false).rotation.x=-.3
  const flash=new T.Mesh(new T.SphereGeometry(.055,8,6),new T.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:.9}))
  flash.position.set(0,.015,.17);flash.visible=false;g.add(flash);g.userData.flash=flash
  g.visible=false;r.gun=g
  return g
 }
 function fight(r,dt){
  const p=r.root.position,q=player.root.position,d=p.distanceTo(q)
  r.root.rotation.y=faceAlong(q.x-p.x,q.z-p.z)
  const target=eye(player);target.y-=.25
  const arm=r.bones.ArmR?.node,elbow=r.bones.ElbowR?.node,hand=r.bones.HandR?.node
  r.react.raise=min(1,(r.react.raise||0)+dt*3)
  aimBone(arm,elbow,target,.9*r.react.raise);aimBone(elbow,hand,target,.9*r.react.raise)
  const g=pistol(r)
  g.visible=r.root.visible
  if(hand){hand.getWorldPosition(g.position);g.lookAt(target)}
  g.userData.flash.visible=elapsed-(r.react.flash||-9)<.06
  if(player.hp<=0||d>34){if((r.react.lost=(r.react.lost||0)+dt)>6){relax(r,pick(SAY.holster));baseFrighten(r,player)}return}
  r.react.lost=0
  if(elapsed<r.react.next||r.react.raise<1)return
  r.react.next=elapsed+rand(1.05,1.65)
  const from=g.position.clone(),dir=target.clone().sub(from),l=dir.length()
  if(wallRay(from,dir.normalize(),l)<l-.3)return
  r.react.flash=elapsed
  const right=new V(cos(yaw),0,-sin(yaw)),pan=right.dot(p.clone().sub(q).normalize())
  fxShot(true,pan,1/(1+d*.09))
  if(rnd()<.55*(1-min(.8,d/30)))damage(player,rand(7,12),r,target)
 }
 function aimedAt(){
  if(!aim||state!=='play'||unarmed||weapon!==2||carrying||restingAt||basin?.guest)return null
  const o=camera.position,f=forward()
  let best=null,bd=.5
  for(const r of villagers){
   if(!r.hp||!r.root.visible)continue
   const c=chest(r),d=c.distanceTo(o)
   if(d>18)continue
   v2.copy(c).sub(o);const along=v2.dot(f)
   if(along<.5)continue
   const off=v2.addScaledVector(f,-along).length()
   if(off<bd&&wallRay(o,v3.copy(c).sub(o).normalize(),d)>d-.3){bd=off;best=r}
  }
  return best
 }

 // ---------- a hidden cache that a resident sells the location of
 function makeCache(t){
  const base=villages[t]
  const free=frontierSites.filter(c=>{const d=hypot(c.x-base.x,c.z-base.z);return d>40&&d<140&&!actors.some(a=>a.hp>0&&!a.player&&hypot(a.root.position.x-c.x,a.root.position.z-c.z)<14)})
  const site=free[Math.floor(rnd()*free.length)]
  if(!site)return null
  for(let i=0;i<40;i++){
   const ang=rand(0,TAU),r=rand(7,11),x=site.x+r*cos(ang),z=site.z+r*sin(ang)
   if(bank(x,z)<1.5||solids.some(o=>o.top>-100&&hypot(o.x-x,o.z-z)<o.r+.8))continue
   Crates.remove(Crates.all.get('cache'))
   const crate=Crates.add('cache','cache',x,stairY(x,z)-.02,z,rand(0,TAU),{solid:false,loot:cacheLoot})
   crate.onTaken=()=>{cache=null}
   return {crate,site,x,z,t}
  }
  return null
 }
 function cacheLoot(){
  return {title:'Cache',cash:Math.round(rand(70,150)),gun:Crates.rollGun('cache',.35),items:['watch','aid','armor','lighter'].filter(()=>rnd()<.55).map(k=>[k,1])}
 }

 // ---------- talking
 function rumor(t){
  const base=villages[t]
  let best=null,bd=Infinity
  for(const c of destinations){
   if(!c.name||villages.includes(c))continue
   const n=actors.filter(a=>!a.player&&a!==basinPeer&&a.hp>0&&hypot(a.root.position.x-c.x,a.root.position.z-c.z)<10).length
   const d=hypot(c.x-base.x,c.z-base.z)
   if(n>=2&&d<bd){bd=d;best={c,n}}
  }
  if(!best)return 'Quiet lately. Too quiet, if you ask me.'
  const dx=best.c.x-base.x,dz=best.c.z-base.z
  const dir=['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(Math.atan2(dx,-dz)*4/PI)+8)%8]
  return 'There are armed men at '+best.c.name+', about '+Math.round(bd/10)*10+' metres '+dir+' of here. '+best.n+' that I know of.'
 }
 function open(r){
  ui()
  topic={r,line:null,menu:Gunsmith.isSmith(r)?'smith':'main'}
  returnPaused=false;state='pack';sanitize();captured=false
  if(document.pointerLockElement)document.exitPointerLock()
  $('view').style.cursor='';$('hud').hidden=true
  // The world keeps moving while you talk (game.js asks talking()); the
  // camera turns to the speaker's face and your gun goes down out of frame.
  scene_={r,t:0,shown:0,text:'',el:null,fov:camera.fov,overlay:overlay.visible,yaw,pitch,asked:new Set(),sel:-1,speaking:0}
  r.talk=scene_;r.greeting=.6;overlay.visible=false
  panel.hidden=false;panel.classList.remove('on');requestAnimationFrame(()=>panel.classList.add('on'));draw()
 }
 function close(){
  if(!panel||panel.hidden)return false
  panel.hidden=true;panel.classList.remove('on');topic=null
  if(scene_){const t=scene_;scene_=null;t.r.talk=null;camera.fov=t.fov;camera.updateProjectionMatrix();overlay.visible=t.overlay;yaw=t.yaw;pitch=t.pitch;camera.rotation.set(pitch,yaw,0,'YXZ')}
  return true
 }
 // ---------- the conversation as a scene
 let scene_=null
 const talking=()=>!!scene_&&!!panel&&!panel.hidden&&!panel.classList.contains('bench')&&state==='pack'
 // Runs every frame while talking, in place of the game's own tick: the
 // villagers live on, the camera frames the speaker, the line types itself.
 function talkFrame(dt){
  const t=scene_;if(!t)return
  t.t+=dt
  if(typeof stepVillagers==='function')stepVillagers(dt)
  animateWorld(now);for(const f of fauna)f(now,dt)
  const r=t.r,head=r.bones?.Head?.node
  if(head){
   head.getWorldPosition(v3);v3.y+=.04*r.size
   const d=v3.sub(camera.position),wantYaw=Math.atan2(-d.x,-d.z),wantPitch=Math.atan2(d.y,hypot(d.x,d.z))
   const k=1-Math.exp(-dt*4.2);let dy=wantYaw-yaw;dy=Math.atan2(sin(dy),cos(dy))
   yaw+=dy*k;pitch+=(clamp(wantPitch,-.6,.5)-pitch)*k;camera.rotation.set(pitch,yaw,0,'YXZ')
   const fov=min(t.fov,Math.max(38,t.fov*.78));if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*k;camera.updateProjectionMatrix()}
  }
  // About 50 letters a second; a beat of breath at each full stop.
  if(t.el&&t.shown<t.text.length){
   const c=t.text[Math.floor(t.shown)]||'';t.shown=min(t.text.length,t.shown+dt*(/[.?!]/.test(c)?14:/[,;]/.test(c)?24:50))
   const n=Math.floor(t.shown);t.el.firstChild.textContent=t.text.slice(0,n);t.el.lastChild.textContent=t.text.slice(n)
  }
  t.speaking=clamp(t.speaking+(t.shown<t.text.length?dt*6:-dt*3))
 }
 function say_(text){const t=scene_;if(!t)return;if(t.text===text)return;t.text=text;t.shown=0}
 // Talking body language on top of the authored idle: the jaw and lips move
 // with the syllables, brows lift, the head nods and the hands gesture.
 const talkBones=['Chest','ArmR','ElbowR','ArmL','ElbowL'],tv=new V(),tq=new T.Quaternion(),tc=new V(),tt=new V()
 function talkPose(r,dt){
  const t=r.talk;if(!t||!r.root.visible)return
  const s=r.playback,on=t.speaking||0,w=t.t,keep=s.talkKeep??=[]
  // Remember what the mixer wrote, so the next frame starts clean.
  keep.length=0
  for(const n of talkBones){const b=r.bones[n]?.node;if(b)keep.push([b,b.quaternion.clone()])}
  const face=r.face||r.lod?.find(o=>o.name==='Resident'),mouth=r.lod?.find(o=>o.name==='Mouth')
  const morph=(o,name,v)=>{const i=o?.morphTargetDictionary?.[name];if(i===undefined)return;keep.push([o,i,o.morphTargetInfluences[i]]);o.morphTargetInfluences[i]=clamp(max(o.morphTargetInfluences[i],v))}
  const syl=Math.abs(sin(w*10.7))*(.55+.45*sin(w*3.3+1.1)),jaw=on*(.18+.42*syl)
  morph(face,'Jaw',jaw);morph(mouth,'Jaw',jaw);morph(face,'RoundLips',on*.32*max(0,sin(w*6.1+2)));morph(face,'LipTension',on*.12)
  const brow=on*.35*max(0,sin(w*1.7))+(t.text.endsWith('?')?.25*on:0);morph(face,'BrowLiftL',brow);morph(face,'BrowLiftR',brow*.85);morph(face,'SmileBias',.18)
  // A small nod with the words and a slow tilt; the chest sways with breath.
  const head=r.bones.Head?.node;if(head){head.quaternion.premultiply(tq.setFromAxisAngle(tv.set(1,0,0),(.05*sin(w*4.1)+.03*sin(w*1.3))*on));head.quaternion.premultiply(tq.setFromAxisAngle(tv.set(0,0,1),.035*sin(w*.9)))}
  const chest=r.bones.Chest?.node;if(chest)chest.quaternion.premultiply(tq.setFromAxisAngle(tv.set(0,1,0),.03*sin(w*.8)*(.4+on)))
  // Hands: every couple of seconds one forearm comes up, palm out, and goes back.
  const beat=(w*.42)%2,side=Math.floor(w*.42/2)%2?'L':'R',lift=on*smooth(min(beat,2-beat)*1.6)*.55
  if(lift>.01){
   const arm=r.bones['Arm'+side]?.node,elbow=r.bones['Elbow'+side]?.node,hand=r.bones['Hand'+side]?.node
   if(arm&&elbow&&hand){
    r.root.updateMatrixWorld(true)
    const a=r.root.rotation.y,fx=sin(a),fz=cos(a)
    if(chest)chest.getWorldPosition(tc);else tc.copy(r.root.position).setY(r.root.position.y+1.2*r.size)
    tt.set(tc.x+fx*.45*r.size+fz*(side==='R'?-.16:.16)*r.size,tc.y-.12*r.size,tc.z+fz*.45*r.size-fx*(side==='R'?-.16:.16)*r.size)
    aimBone(elbow,hand,tt,lift);tt.y-=.35*r.size;aimBone(arm,elbow,tt,lift*.25)
   }
  }
 }
 // Before the mixer runs: put back the bones and shapes talkPose moved.
 function talkClean(r){const keep=r.playback?.talkKeep;if(!keep?.length)return;for(const k of keep){if(k.length===2)k[0].quaternion.copy(k[1]);else k[0].morphTargetInfluences[k[1]]=k[2]}keep.length=0}
 const closePack=closeInventory
 closeInventory=function(){close();return closePack()}
 function draw(){
  if(!topic)return
  const {r}=topic,t=home(r),sheet=panel.querySelector('.sheet')
  const angry=hostile[t]>elapsed,bench=topic.menu==='smith'&&!angry
  panel.classList.toggle('bench',bench)
  if(bench){
   Gunsmith.shop(sheet,topic,{who:r.name+'   /   '+villages[t].name,talk:()=>{topic.menu='main';topic.line=null;draw()},leave:()=>closeInventory()})
   return
  }
  sheet.replaceChildren()
  const h=document.createElement('h2'),who=document.createElement('div'),text=document.createElement('p'),opts=document.createElement('div'),left=document.createElement('div'),keys=document.createElement('div')
  who.className='role';opts.className='opts';text.className='line';keys.className='keys'
  text.append(document.createElement('span'),document.createElement('i'))
  h.textContent=r.name;who.textContent=villages[t].name+(r===traderOf(t)?'   ·   trader':SAGE.includes(r.id)?'   ·   knows the area':Gunsmith.isSmith(r)?'   ·   gunsmith':'')
  const option=(label,fn,disabled)=>{
   const b=document.createElement('button');b.disabled=!!disabled
   const n=document.createElement('kbd');n.textContent=opts.children.length+1;b.append(n,label)
   if(scene_?.asked.has(label))b.classList.add('asked')
   if(/^(Goodbye|Leave|Not now)/.test(label))b.classList.add('leave')
   b.onclick=()=>{scene_?.asked.add(label);fn();draw()};b.onmouseenter=()=>{if(scene_)scene_.sel=-1;for(const o of opts.children)o.classList.remove('sel')};opts.append(b)
  }
  if(angry){
   text.dataset.full=topic.line||'I saw what you did. I have nothing to say to you.'
   option('Leave',()=>closeInventory())
  }else if(topic.menu==='cache'){
   text.dataset.full=topic.line
   option('Pay $30 for the location',()=>{
    if(Economy.cash<30){topic.line='Thirty. Not a dollar less.';return}
    const c=makeCache(t)
    if(!c){topic.line='On second thought, it is too hot out there right now. Ask me later.';return}
    Economy.earn(-30);cache=c
    const dx=c.x-villages[t].x,dz=c.z-villages[t].z
    topic.line='A crew stashed a crate near '+c.site.name+', '+Math.round(hypot(dx,dz)/10)*10+' metres '+
     ['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(Math.atan2(dx,-dz)*4/PI)+8)%8]+
     ' of here. Look for a crate under a green tarp. I never told you.'
    topic.menu='main'
   },!!cache)
   option('Not now',()=>{topic.menu='main';topic.line='Suit yourself.'})
  }else{
   text.dataset.full=topic.line||(night()?'It is late. Make it quick.':residentLines[r.id])
   if(Gunsmith.isSmith(r))option('Upgrade my guns.',()=>{topic.menu='smith';topic.line=null})
   option('What is the news around here?',()=>{topic.line=rumor(t)})
   option('Where can I find work?',()=>{topic.line='Try the bounty board by the '+marketOf(t).name+'. '+(traderOf(t)?.name||'The trader')+' pays the moment a job is done.'})
   option('Who runs the market?',()=>{topic.line=(r===traderOf(t)?'I do. Come round to the counter.':(traderOf(t)?.name||'Nobody')+' keeps the counter at the '+marketOf(t).name+'.')+' Shops close at nightfall.'})
   option('Tell me about yourself.',()=>{topic.line=BIOS[r.id]})
   if(SAGE.includes(r.id))option(cache?'Where was that cache again?':'I hear you know where things are hidden.',()=>{
    if(cache){topic.line='Near '+cache.site.name+'. A crate under a green tarp. Go and get it before someone else does.';return}
    topic.menu='cache';topic.line='Maybe I do. Thirty dollars and I will tell you where a crew left their stash.'})
   option('Goodbye.',()=>closeInventory())
  }
  left.append(who,h,text);keys.textContent='1 – '+opts.children.length+'  choose     ·     space  skip     ·     esc  leave'
  sheet.append(left,opts,keys)
  const words=text.dataset.full||''
  if(scene_){scene_.el=text;say_(words);const n=Math.floor(scene_.shown);text.firstChild.textContent=scene_.text.slice(0,n);text.lastChild.textContent=scene_.text.slice(n);scene_.sel=-1}
  else text.firstChild.textContent=words
 }
 const night=()=>typeof Economy!=='undefined'&&Economy.night()

 // Keys while talking: a number picks a reply, arrows and Enter walk the list,
 // Space shows the whole line at once. Escape is game.js's (it closes).
 addEventListener('keydown',e=>{
  if(!talking())return
  const opts=[...panel.querySelectorAll('.opts button')],t=scene_
  const n=/^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2]
  if(n){const b=opts[+n-1];if(b&&!b.disabled)b.click()}
  else if(['ArrowDown','ArrowUp','KeyS','KeyW'].includes(e.code)){const d=e.code==='ArrowDown'||e.code==='KeyS'?1:-1;t.sel=t.sel<0?(d>0?0:opts.length-1):(t.sel+d+opts.length)%opts.length;opts.forEach((b,i)=>b.classList.toggle('sel',i===t.sel))}
  else if(e.code==='Enter'){const b=opts[t.sel];if(b&&!b.disabled)b.click()}
  else if(e.code==='Space'){t.shown=t.text.length;if(t.el){t.el.firstChild.textContent=t.text;t.el.lastChild.textContent=''}}
  else return
  e.preventDefault();e.stopImmediatePropagation()
 },true)

 // ---------- prompts and the E key
 function prompt(){
  focus=null
  if(state!=='play'||Mango.active||carrying||traversal||collapse||Skydive.cinema||Skydive.air||restingAt||meleeFX||takedown||Crates.busy||basin?.guest)return
  let best=Infinity
  if(fieldFocus)best=min(best,inReach(fieldFocus.position,2.95))
  if(nearItem)best=min(best,inReach(nearItem.g.position,2.6))
  if(roomFocus)best=min(best,inReach(roomFocus.point,2.5))
  if(!$('pick').hidden&&best===Infinity)return
  let label=''
  for(const r of villagers){
   if(!r.hp||!r.root.visible)continue
   const s=inReach(chest(r).clone(),r.react?.kind==='surrender'?3.4:2.6)
   if(s>=best)continue
   if(r.react?.kind==='surrender'){best=s;focus={kind:'rob',r};label='Rob '+r.name}
   else if(!r.react&&['daily','inside','visit','return'].includes(r.mode)){best=s;focus={kind:'talk',r};label=Gunsmith.isSmith(r)&&!(hostile[home(r)]>elapsed)?'Upgrade guns   /   '+r.name:'Talk to '+r.name}
  }
  if(!focus)return
  fieldFocus=nearItem=roomFocus=null
  $('pick').hidden=false;setText('interactKey',keyName('KeyE'));setText('pickName',label)
 }
 function use(){
  if(!focus||state!=='play')return false
  const f=focus;focus=null
  if(f.kind==='rob'){rob(f.r);return true}
  if(f.kind==='talk'){open(f.r);return true}
  return false
 }

 // ---------- neighbours chatting
 function chats(){
  if(elapsed-lastChat<3||basin?.guest)return
  lastChat=elapsed
  for(const t of [0,1]){
   const free=villagers.filter(r=>home(r)===t&&r.hp&&r.mode==='daily'&&!r.react&&!r.chat&&r!==traderOf(t)&&r.keeper===undefined)
   for(let i=0;i<free.length;i++)for(let j=i+1;j<free.length;j++){
    const a=free[i],b=free[j]
    if(a.root.position.distanceTo(b.root.position)>4.2||elapsed-(a.chatAt??-99)<40||elapsed-(b.chatAt??-99)<40)continue
    a.chatAt=b.chatAt=elapsed
    const lines=pick(CHATS),until=elapsed+9
    a.chat={peer:b,until,line:lines[0],at:elapsed+.4};b.chat={peer:a,until,line:lines[1],at:elapsed+3.6}
    return
   }
  }
 }
 function chatStep(r){
  const c=r.chat
  if(elapsed>c.until||!r.hp||r.mode!=='daily'||r.react||!c.peer.chat){r.chat=null;return}
  const p=r.root.position,q=c.peer.root.position
  if(p.distanceTo(q)>4.6){r.chat=null;return}
  r.pause=max(r.pause,.4)
  r.root.rotation.y=faceAlong(q.x-p.x,q.z-p.z)
  if(c.at&&elapsed>c.at){c.at=0;r.greeting=max(r.greeting,.9);if(p.distanceTo(player.root.position)<9)speak(r,c.line)}
 }

 // ---------- per frame
 function step(dt){
  if(Mango.active){if(say)say.style.opacity=0;if(tag)tag.hidden=true;return}
  ui()
  if(state!=='play'){if(say)say.style.opacity=elapsed<sayUntil?1:0;return}
  const target=aimedAt()
  for(const r of villagers){
   r.aimed=r===target?(r.aimed||0)+dt:0
   if(r===target&&r.aimed>.35&&!r.react&&r.hp&&elapsed-(r.robbedAt??-99)>90&&!['shelter','away','woods','home'].includes(r.mode)){
    let kind=TEMPER[r.id]
    if(rnd()<.2)kind=pick(['surrender','flee','fight'])
    start(r,kind)
   }
   if(!r.react){if(r.chat)chatStep(r);continue}
   r.react.t+=dt
   if(!r.hp){end(r);continue}
   if(r.react.kind==='surrender'){
    const p=r.root.position,q=player.root.position
    r.root.rotation.y=faceAlong(q.x-p.x,q.z-p.z)
    r.react.calm=r===target?0:r.react.calm+dt
    if(r.react.calm>6||p.distanceTo(q)>25)relax(r,pick(SAY.calm))
   }else if(r.react.kind==='fight')fight(r,dt)
  }
  chats()
  if(say)say.style.opacity=elapsed<sayUntil?1:0
  const show=!Skydive.cinema&&!hideHUD
  let line=''
  if(cache){
   const p=player.root.position,dx=cache.x-p.x,dz=cache.z-p.z
   line='Cache near '+cache.site.name+'   ·   '+Math.round(hypot(dx,dz))+' m '+['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(dx,-dz)*4/PI)+8)%8]
  }
  for(const t of [0,1])if(hostile[t]>elapsed&&hypot(player.root.position.x-villages[t].x,player.root.position.z-villages[t].z)<45)line=(line?line+'<br>':'')+villages[t].name+' does not trust you'
  tag.hidden=!show||!line
  if(tag.innerHTML!==line)tag.innerHTML=line
 }
 // Markers on the round map for the cache.
 const basePins=mapPins
 mapPins=function(c,x,z,s){
  basePins(c,x,z,s)
  const co=cos(yaw),si=sin(yaw)
  const mark=(p,glyph,ink)=>{
   let dx=(p.x-x)*s,dz=(p.z-z)*s,d=hypot(dx,dz),k=min(1,112/max(d,.001))
   mapSymbol(c,(dx*co-dz*si)*k,(dz*co+dx*si)*k,glyph,ink,11)
  }
  if(cache)mark(cache,'$','#ffd27a')
 }
 function reset(){
  for(const r of villagers){if(r.react||['fight','surrender'].includes(r.mode)){end(r);r.mode='daily'}r.chat=null;r.robbedAt=-99;r.chatAt=-99}
  hostile[0]=hostile[1]=0
  if(typeof Crates!=='undefined')Crates.remove(Crates.all.get('cache'))
  cache=null
  close()
 }
 return {step,prompt,use,reset,close,talking,talkFrame,talkPose,talkClean,
  hostile:t=>hostile[t]>elapsed,
  inspect(){return {hostile:hostile.map(h=>+(h-elapsed).toFixed(1)),cache:cache&&[cache.site.name,+cache.x.toFixed(1),+cache.z.toFixed(1)],
   residents:villagers.map(r=>[r.name,r.mode,r.react?.kind||'',r.chat?1:0,+r.hp.toFixed?.(0)])}},
  get cache(){return cache},start}
})()
