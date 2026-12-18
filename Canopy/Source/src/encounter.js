// Synchronize the first-person layer and world animation on the simulation clock.
let meleeFX=null
let contactDeck=[]
function nextContactStyle(){
 if(!contactDeck.length){
  let avoid=nextContactStyle.last
  contactDeck=[0,1,2,3,4]
  for(let i=4;i>0;i--){let j=Math.floor(Math.random()*(i+1));[contactDeck[i],contactDeck[j]]=[contactDeck[j],contactDeck[i]]}
  if(contactDeck.at(-1)===avoid)contactDeck.reverse()
 }
 let style=nextContactStyle.last=contactDeck.pop()
 let [horizontal,lift,roll,delay]=[[.087,.035,.53,.15],[-.046,.072,-.27,.207],[.017,-.066,.24,.166],[-.074,.026,-.51,.195],[.095,-.057,-.34,.184]][style]
 return {style,horizontal,lift,roll,delay,holdTime:.43+.115*Math.random()}
}
function withdrawal(fx){
if(!fx)return 0
return fx.contact?(fx.releaseAt==null?0:max(0,fx.age-fx.releaseAt)):max(0,fx.age-.22)}
function knifePose(hand,off){
if(inspectWeight>.001&&weapon===1){
let w=inspectWeight
hand.position.lerp(new V(.156,-.091,-.405),w)
hand.rotation.set(mix(hand.rotation.x,.39,w),mix(hand.rotation.y,1.39,w),mix(hand.rotation.z,-.65+.46*sin(inspection*2.4),w))
off.position.y-=.11*w}
let fx=meleeFX
bladeCover.value=0
if(!fx){turnGrip(0);return}
if(knifeTakePose(hand,off,fx))return
let t=fx.age,back=withdrawal(fx)
let prep=smooth(t/.089)*(1-smooth((t-.085)/.096))
let reach=smooth((t-.078)/.134)*(1-smooth(back/.205))
let ease=fx.contact?sin(PI*clamp((back-.105)/.424)):sin(PI*clamp(back/.295))
let effort=fx.tension||0
hand.position.x+=.052*prep-.145*reach+.077*ease
hand.position.y+=.025*prep+.114*reach-.048*ease
hand.position.z+=.045*prep-.132*reach+.054*ease
hand.rotation.x+=.18*prep-.087*reach-.11*ease
hand.rotation.y+=-.21*prep-.38*reach+.26*ease
hand.rotation.z+=-.165*prep+.12*reach-.33*ease
if(fx.delay){
 let phase=clamp(t/fx.delay),arc=sin(phase*PI),follow=sin(PI*clamp(back/.51))
 let s=arc+.55*follow
 hand.position.x+=fx.horizontal*s;hand.position.y+=fx.lift*s
 hand.rotation.z+=fx.roll*s;hand.rotation.y+=.37*fx.roll*follow
 off.position.x-=fx.horizontal*(arc*.68+.35*ease)
 off.position.y+=fx.lift*(arc-.52*follow)
 off.rotateZ(-fx.roll*.49*s)
}
if(!fx.contact)return
let hold=smooth((t-.17)/.096)*(1-smooth((back-.105)/.218))
let strain=effort*(1-smooth((back-.095)/.114))
let tw=sin(20*t)*.014+sin(31.7*t)*.007
let snap=smooth((back-.064)/max(.06,fx.detachTime-.064))
hand.rotation.x=mix(hand.rotation.x,.282+.08*strain+.012*sin(t*5.2)-.164*snap,hold)
hand.rotation.y=mix(hand.rotation.y,.68+.04*cos(t*5.4)+.085*strain+.14*snap,hold)
hand.rotation.z=mix(hand.rotation.z,-.28-.19*strain+tw*effort-.28*snap,hold)
off.position.x-=.016*hold+.029*ease
off.position.y+=.014*strain-.065*ease
off.rotateZ(-.09*strain+.16*ease)
bladeCover.value=(.72-.047*strain)*smooth((t-.174)/.095)*(1-snap)
}

function holdFrame(a,point){
let fx=meleeFX
fx.held=a;fx.contact=true;fx.drag=0;fx.tension=0;fx.detachTime=.193
fx.side=a.flinch||choose([-1,1]);fx.start=player.root.position.clone()
// Squadmates are never grabbed for a flurry.
if(a.partner||a.ally||!a.skin)Object.assign(fx,{combo:false,kind:'heart'},nextContactStyle(),{delay:fx.delay,lockAt:fx.age})
else knifeLanded(fx)
if(fx.combo){fx.patch={bone:a.chest,offset:new V()};a.vel.setScalar(0);a.flare=a.reaction=0;a.target=null;noise(430,.2,.12);noise(1500,.08,.08,.02);return}
fx.patch=garmentPatch(a,point,knifeTakes[fx.kind]?.aim)
if(fx.patch.rest)startClothFX(a,fx.patch.rest)
a.vel.setScalar(0);a.flare=0;a.reaction=0
contactAudio();shake=.009;hit=.08
$('mark').style.color='white'
$('pullCue').style.setProperty('--progress','0')
}
function pullMotion(dy){
let fx=meleeFX
if(!fx?.held||!shoot||fx.releaseAt!=null)return false
if(fx.age>.31)fx.drag=clamp(fx.drag+dy/Math.max(85,innerHeight*.155))
return true}
function advanceMelee(dt){
if(lensTime>0){lensTime=max(0,lensTime-dt);$('spatter').style.opacity=.74*smooth(lensTime/.86)}
bladeFilm.value=max(0,bladeFilm.value-dt*.065)
let fx=meleeFX;if(!fx)return
fx.age+=dt
if(fx.age>=(fx.delay||.18)&&!fx.checked){fx.checked=true;resolveAttack(true)}
if(fx.held&&fx.combo){stepFlurry(fx,dt);return}
if(fx.held){
let a=fx.held
if(fx.releaseAt==null){
if(keys.has('ArrowDown')&&fx.age>.31)fx.drag=clamp(fx.drag+dt*2.15)
let moved=dist(player,a)>1.86||fx.start.distanceToSquared(player.root.position)>.039||jump>.14
let tension=.13*smooth((fx.age-.24)/.24)+.87*fx.drag
fx.tension=mix(fx.tension,tension,1-Math.exp(-14*dt))
if(fx.age>=(fx.holdTime||.49)&&(!shoot||moved||fx.drag>=.999||fx.age>2.36)){
fx.releaseAt=fx.age
fx.detachTime=.193-.035*fx.drag
fx.pullStart=fx.tension
shoot=false;pullAudio()}
let cue=$('pullCue')
cue.hidden=fx.releaseAt!=null||fx.age<.49
if(!cue.hidden)cue.style.setProperty('--progress',String(fx.drag))}
let back=withdrawal(fx)
if(fx.releaseAt!=null){
fx.tension=mix(fx.pullStart,1,smooth(back/.084))
if(back>.076&&!fx.rustle){
fx.rustle=true;releaseClothFX(a);noise(2350,.10,.09,0,.08);noise(573,.17,.15,.034,-.12)}}
if(back>=fx.detachTime){
let p=garmentPoint(fx.patch)
fx.held=false;bladeFilm.value=0;shake=.009
a.contactStyle=fx.style;a.closeContact=true;damage(a,knifeAmount(a),player,p)}}
if(withdrawal(fx)>(fx.contact?.536:.3))meleeFX=null}

let lensTime=0
function clearLens(){
lensTime=0;$('spatter').style.opacity=0
$('spatter').getContext('2d').clearRect(0,0,1280,720)}
