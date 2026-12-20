// The weapon bar at the bottom right: white side view of the gun in hand, the
// rounds in it, how it aims and fires, the quick slots and the throwables.
// It only draws. Rules, keys and counts live where they always did.
const GunBar=(()=>{
 // Square numerals with a slashed zero, drawn as strokes in a 20 by 34 box.
 const strokes={
  0:'M6.2 2.2h7.6q4 0 4 4v21.6q0 4-4 4H6.2q-4 0-4-4V6.2q0-4 4-4ZM6.3 25.6 13.7 8.4',
  1:'M4.6 7.4 11 2.2V34',2:'M2.2 9V6.2q0-4 4-4h7.6q4 0 4 4v5.4q0 2.3-1.4 4.2L2.2 29.6v2.2H19.4',
  3:'M2.2 8.8V6.2q0-4 4-4h7.6q4 0 4 4v6.4q0 4-4 4H7.4M13.8 16.6q4 0 4 4v7.2q0 4-4 4H6.2q-4 0-4-4v-2.6',
  4:'M11.4 0 2.2 22.6v2.2H20M14.2 13.4V34',5:'M17.6 2.2H3v13.2h10.8q4 0 4 4v8.4q0 4-4 4H6.2q-4 0-4-4v-2.6',
  6:'M17.8 8.8V6.2q0-4-4-4H6.2q-4 0-4 4v21.6q0 4 4 4h7.6q4 0 4-4v-8.4q0-4-4-4H2.2',7:'M2.2 8V2.2h15.6v3.4L8.2 34',
  8:'M6.2 16.6q-4 0-4-4V6.2q0-4 4-4h7.6q4 0 4 4v6.4q0 4-4 4H6.2q-4 0-4 4v7.2q0 4 4 4h7.6q4 0 4-4v-7.2q0-4-4-4',
  9:'M2.2 25.2v2.6q0 4 4 4h7.6q4 0 4-4V6.2q0-4-4-4H6.2q-4 0-4 4v8.4q0 4 4 4h11.6',
  '∞':'M10 17C7 12 5 10.600 2 10.600a6.400 6.400 0 0 0 0 12.800C5 23.400 7 22 10 17S15 10.600 18 10.600a6.400 6.400 0 0 1 0 12.800C15 23.400 13 22 10 17Z'}
 const digits=(text,wide)=>{
  const s=[...String(text)].filter(c=>strokes[c]);if(!s.length)return ''
  return '<svg class="digits" aria-hidden="true" viewBox="0 0 '+(s.length*24-4)+' 34" stroke-width="'+wide+'">'+s.map((c,i)=>'<path transform="translate('+i*24+')" d="'+strokes[c]+'"/>').join('')+'</svg>'
 }
 const fists=$('slot0').querySelector('svg').outerHTML,blade=$('slot1').querySelector('svg').outerHTML
 const tossArt=[0,1].map(i=>$('toss'+i).querySelector('svg').outerHTML)

 // ---- white pictures -------------------------------------------------------
 // Guns are photographed again from dead side on, then turned muzzle left.
 const pics=new Map()
 function whiten(src,gun,done){
  const im=new Image()
  im.onerror=()=>done('')
  im.onload=()=>{
   const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),w=c.width=im.naturalWidth,h=c.height=im.naturalHeight
   if(gun){x.translate(w,0);x.scale(-1,1)}
   x.drawImage(im,0,0)
   const d=x.getImageData(0,0,w,h),p=d.data,tones=[];let l=w,t=h,r=-1,b=-1
   for(let i=0;i<p.length;i+=4)if(p[i+3]>24){
    const px=i/4%w,py=i/4/w|0;l=min(l,px);r=max(r,px);t=min(t,py);b=max(b,py)
    if(p[i+3]>200)tones.push(.3*p[i]+.59*p[i+1]+.11*p[i+2])
   }
   if(r<0)return done('')
   // Stretch whatever tones it has, so black guns and bright ones match.
   tones.sort((a,b)=>a-b);const lo=tones[tones.length*.04|0]||0,hi=max(lo+12,tones[tones.length*.9|0]||255),least=gun?142:112
   for(let i=0;i<p.length;i+=4)if(p[i+3]){
    const v=least+(250-least)*clamp((.3*p[i]+.59*p[i+1]+.11*p[i+2]-lo)/(hi-lo))**.6
    p[i]=p[i+1]=v;p[i+2]=min(255,v+5)
   }
   const o=document.createElement('canvas');o.width=r-l+1;o.height=b-t+1
   o.getContext('2d').putImageData(d,-l,-t);done(o.toDataURL('image/png'))
  }
  im.src=src
 }
 let shotAt=-1
 function picture(e){
  if(pics.has(e))return pics.get(e)
  if(!slotPhotoReady)return null
  if(isGun(e)){
   // One photo a frame at most.
   if(shotAt===now)return null
   shotAt=now
   const g=gunSubject(e),id='side'+e;if(g)photoGun(id,g,620,300,[0,-PI/2,0])
   const src=kitPhotos[id]||kitPhotos['gun'+e];delete kitPhotos[id];pics.set(e,null)
   if(src)whiten(src,true,u=>pics.set(e,u));else pics.set(e,'')
  }else{
   pics.set(e,null)
   if(kitPhotos[e])whiten(kitPhotos[e],false,u=>pics.set(e,u));else pics.set(e,'')
  }
  return null
 }
 // Markup for an entry, made once. Empty while its picture is being prepared.
 const html=new Map()
 const art=e=>{
  if(html.has(e))return html.get(e)
  const u=picture(e);if(u===null)return ''
  const h=u?'<img alt="" draggable="false" src="'+u+'">':isGun(e)?'<b class="gunWord">'+gunCards[e].name+'</b>':icon(e)
  html.set(e,h);return h
 }

 // ---- drawing --------------------------------------------------------------
 const last={}
 const put=(id,key,html)=>{if(last[id]===key)return;last[id]=key;$(id).innerHTML=html()}
 const short={Mouse0:'LMB',Mouse1:'MMB',Mouse2:'RMB',Mouse3:'MB4',Mouse4:'MB5',Space:'Spc',ShiftLeft:'Shift',ShiftRight:'Shift',ControlLeft:'Ctrl',ControlRight:'Ctrl'}
 const cap=a=>short[bindings[a]]||keyName(a)
 function toss(kind){
  const el=$('toss'+kind),n=endless(kind)?'∞':trailStock?.[mySide()-1]?.[kind]??0,key=cap(kind?'KeyT':'Digit9')
  if(el.firstChild.textContent!==key)el.firstChild.textContent=key
  if(el.dataset.n!==String(n)){el.dataset.n=n;el.lastChild.innerHTML=digits(n,3.2);el.setAttribute('aria-label',(kind?'Sticky':'Grenade')+', '+(n==='∞'?'unlimited':n))}
  el.classList.toggle('spent',!n);el.classList.toggle('active',heldToken?.kind===kind&&!heldToken.craft)
 }
 function paint(){
  const mag=$('mag'),token=heldToken,busy=carrying||useFX
  const mode=token?'token':busy?'busy':unarmed?'fists':weapon===2?'gun':weapon===1?'knife':'item'
  const gun=mode==='gun'
  mag.classList.toggle('gun',gun);mag.classList.toggle('fists',mode==='fists')
  const what=token?token.craft??'toss'+token.kind:gun?propIndex:mode==='item'?belt[weapon-3]:useFX?.kind??mode
  const drawn=typeof what==='number'||Object.hasOwn(kitInfo,what)
  const pic=drawn?art(what):what==='toss0'?tossArt[0]:what==='toss1'?tossArt[1]:what==='knife'?blade:what==='fists'?fists:''
  put('gunArt',pic,()=>pic)
  const text=$('ammo').textContent,n=text==='∞'?text:/^\d+$/.test(text)?text:''
  const size=gun?propCapacity[propIndex]:0
  put('ammoArt',n,()=>digits(n,4.4));put('capArt',gun?size:'',()=>digits(size,3.2))
  const wide=size>99?'3':'2';if($('ammoArt').dataset.wide!==wide)$('ammoArt').dataset.wide=wide
  mag.classList.toggle('low',gun&&ammo<=size*.2)
  if(gun){
   const auto=gunAuto.has(propIndex)
   if($('aimKey').textContent!==cap('Mouse2'))$('aimKey').textContent=cap('Mouse2')
   $('modeHip').classList.toggle('on',!aim);$('modeSight').classList.toggle('on',!!aim)
   $('modeAuto').classList.toggle('on',auto);$('modeOne').classList.toggle('on',!auto)
  }
  toss(0);toss(1)
 }
 return {paint,digits,art,ready:e=>html.has(e),cap}
})()
