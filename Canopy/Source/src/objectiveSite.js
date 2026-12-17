// The chapter controller owns progress and E. This site only renders the
// current clue and an occluded world-space pointer. Templates stay detached.
const ObjectiveSite=(()=>{
 const templates=new Map(),markers=new Map(),site=new T.Group()
 site.name='Mission • current objective'
 let active,pin,item,base
 const disposable=[]
 function printed(w,h,paint,transparent=false){
  let map=canvasTex(w,h,paint)
  return std(0xffffff,{map,roughness:.78,emissiveMap:map,emissive:0x777568,side:T.DoubleSide,transparent,alphaTest:transparent?.38:0})
 }
 function board(parent,m,x,y,z,w,h,angle=-PI/2){
  let o=mesh(parent,new T.PlaneGeometry(w,h),m,x,y,z)
  o.rotation.x=angle;return o
 }
 function postcard(){
  return printed(640,436,(p,w,h)=>{
   p.beginPath();p.moveTo(54,0);p.lineTo(w,0);p.lineTo(w,h);p.lineTo(31,h)
   for(let j=17;j>=0;j--)p.lineTo(19+52*(sin(j*3.3)*.45+.5),24*j)
   p.closePath();p.clip();p.fillStyle='#e6d6b2';p.fillRect(0,0,w,h)
   const image=maps.sky.image
   p.filter='sepia(82%) grayscale(38%) contrast(125%)'
   p.drawImage(image,image.width*.28,image.height*.31,image.width*.31,image.height*.36,53,22,w-78,h-108)
   p.filter='none';p.fillStyle='#362719';p.font='italic bold 44px Georgia'
   p.fillText('Hayes    /    Pacific',94,407)
  },true)
 }
 function paper(g,orders){
  let backing=surface('hessian_380',orders?0x795838:0x453529)
  box(g,backing,0,.016,0,.376,.031,.39,.008)
  box(g,std(0xdac79c),0,.038,0,.359,.016,.368,.004)
  const map=printed(1024,1024,(p,w,h)=>{
   p.fillStyle='#e3cfa1';p.fillRect(0,0,w,h)
   p.globalAlpha=.1;p.drawImage(maps.hessian_380_diff_1k.image,0,0,w,h);p.globalAlpha=1
   p.fillStyle='#71634966'
   for(let i=0;i<800;i++)p.fillRect((i*98.73)%w,(i*i*17.63)%h,3,2)
   p.fillStyle='#201710';p.font='bold 48px Georgia'
   p.fillText(orders?'司令部    /    捕虜収容所':'FIELD JOURNAL    /    HAYES',62,106)
   p.fillRect(61,142,883,5)
   p.strokeStyle='#715b413d';p.lineWidth=3
   for(let i=0;i<9;i++){p.beginPath();p.moveTo(62,258+i*81);p.lineTo(956,258+i*81);p.stroke()}
   p.font='italic bold 55px "Segoe Print", Georgia'
   let lines=orders?['Prison compound','Beyond the old trenches','West stockade','Third Company']:['Missing patrol','River basin','Crossing by the old trail','Cold camp.   No signal.']
   for(let [i,line] of lines.entries())p.fillText(line,74+(i%3)*8,245+i*81,880)
   p.strokeStyle='#974231';p.lineWidth=8;p.beginPath();p.arc(792,787,99,0,TAU);p.stroke()
   p.fillStyle='#974231';p.font='bold 41px serif';p.textAlign='center';p.fillText(orders?'第三中隊':'HAYES',792,802)
   let shade=p.createLinearGradient(418,0,532,0)
   shade.addColorStop(0,'#19090000');shade.addColorStop(.74,'#54360d30');shade.addColorStop(1,'#ffd37800')
   p.fillStyle=shade;p.fillRect(418,0,114,h)
  })
  board(g,map,0,.047,0,.356,.359)
  if(!orders)board(g,postcard(),-.112,.049,.105,.174,.117).rotateZ(-.17)
  else for(let x of [-.116,.116])box(g,blackMetal,x,.043,-.18,.029,.018,.057,.003)
 }
 function sack(g){
  const weave=surface('hessian_380',0x747151),belts=surface('hessian_380',0x373a27)
  box(g,weave,0,.245,0,.445,.48,.223,.07)
  box(g,weave,0,.226,.11,.382,.24,.11,.035)
  box(g,belts,0,.371,.122,.406,.154,.067,.024).rotation.x=.11
  box(g,weave,0,.478,0,.458,.136,.269,.052)
  for(let x of [-.146,.146]){
   box(g,belts,x,.324,.17,.043,.386,.019,.005)
   box(g,blackMetal,x,.271,.188,.062,.057,.023,.006)
   box(g,belts,x,.502,.006,.051,.091,.262,.015)
  }
  board(g,printed(512,128,(p,w,h)=>{
   p.fillStyle='#b8ac79';p.fillRect(0,0,w,h)
   p.font='bold 99px monospace';p.fillStyle='#30291e';p.fillText('HAYES',115,99)
  }),0,.375,.165,.229,.056,0)
  let patch=printed(384,250,(p,w,h)=>{
   p.fillStyle='#614839';p.fillRect(0,0,w,h);p.fillStyle='#170e0c'
   p.beginPath();p.moveTo(9,196);p.lineTo(191,126);p.lineTo(144,58);p.lineTo(360,6);p.lineTo(191,76);p.lineTo(240,157);p.fill()
   p.fillStyle='#ae9569'
   for(let i=0;i<10;i++)p.fillRect(5+i*17,155-i*6,5,59)
  })
  board(g,patch,.027,.205,.169,.163,.093,0)
  tube(g,belts,new V(-.092,.549,0),new V(.092,.549,0),.017)
 }
 function radio(g){
  const shell=std(0x454839,{map:maps.rusty_corrugated_iron_diff_1k,metalness:.38,roughness:.58})
  box(g,shell,0,.221,0,.52,.43,.197,.028)
  box(g,blackMetal,0,.22,.105,.475,.382,.021,.011)
  board(g,printed(640,176,(p,w,h)=>{
   p.fillStyle='#dcb76d';p.fillRect(0,0,w,h);p.fillStyle='#211c17'
   for(let i=0;i<47;i++)p.fillRect(32+i*12.5,13,3,i%5===0?57:29)
   p.font='bold 47px monospace';p.fillText('FIELD   ·   RECEIVER',43,139)
   p.fillStyle='#b43417';p.fillRect(436,0,10,87)
  }),0,.316,.117,.404,.108,0)
  for(let j=0;j<9;j++)box(g,graphite,-.105,.084+j*.015,.12,.179,.009,.015)
  for(let x of [.048,.145])tube(g,steel,new V(x,.14,.11),new V(x,.14,.169),.037)
  tube(g,steel,new V(-.195,.419,0),new V(-.236,1.06,.04),.006)
  for(let x of [-.089,.089])box(g,rubber,x,.463,0,.021,.09,.036)
  box(g,rubber,0,.508,0,.196,.029,.042,.009)
 }
 function inspect(kind){
  if(!['letter','orders','camp','rifle','radio'].includes(kind))return null
  if(!templates.has(kind)){
   let g=new T.Group()
   if(kind==='camp')sack(g)
   if(kind==='letter'||kind==='orders')paper(g,kind==='orders')
   if(kind==='radio')radio(g)
   if(kind==='rifle'){let r=group(g,0,.061,0);rifle(r,false);r.rotation.set(0,1.21,PI/2)}
   stitch(g);g.name=kind;templates.set(kind,g)
  }
  return templates.get(kind).clone()
 }
 function badge(kind){
  if(!markers.has(kind)){
   let map=canvasTex(192,208,p=>{
    p.translate(96,84);p.lineWidth=9;p.strokeStyle='#ffd278';p.fillStyle='#112220ed'
    p.beginPath();p.moveTo(0,-72);p.lineTo(72,0);p.lineTo(0,72);p.lineTo(-72,0);p.closePath();p.fill();p.stroke()
    p.fillStyle='#ffd278';p.beginPath();p.moveTo(-21,87);p.lineTo(21,87);p.lineTo(0,113);p.fill()
    p.strokeStyle='#fff7da';p.fillStyle='#fff7da';p.lineWidth=8
    if(kind==='letter'||kind==='orders'){
     p.strokeRect(-21,-27,42,55);p.fillRect(-12,-14,23,5);p.fillRect(-12,0,23,5)
    }else if(kind==='camp'||kind==='radio'){
     p.strokeRect(-27,-14,54,34);p.strokeRect(-10,-26,20,12)
    }else{p.beginPath();p.arc(0,0,13,0,TAU);p.fill()}
   })
   markers.set(kind,new T.SpriteMaterial({map,depthTest:true,transparent:true,depthWrite:false,fog:false}))
  }
  return new T.Sprite(markers.get(kind))
 }

 function setCamp(){
  function place(o,x,z,off=0){
   site.add(o)
   let y=stairY(x+base.x,z+base.z)-base.y
   o.position.set(x,0,z);site.updateMatrixWorld(true)
   o.position.y=y+base.y-new T.Box3().setFromObject(o).min.y+off
  }
  place(artProp(site,'stone_fire_pit',.68),-.85,-.48,-.035)
  for(let i=0;i<3;i++){
   let can=artProp(site,'can_rusted',1.13)
   can.rotation.z=i*1.68;place(can,-.38-.22*i,.32-.11*i)
  }
  let arm=inspect('rifle');place(arm,.44,.39)
  let tarp=new T.PlaneGeometry(1.86,1.26,10,8).rotateX(-PI/2),p=tarp.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i)+.34,z=p.getZ(i)-1.11
   let h=stairY(base.x+x,base.z+z)-base.y
   p.setXYZ(i,x,h+.032+.064*abs(sin(i*2.774))+.57*smooth((x-.03)/1.26)*smooth((-z-.54)/1.2),z)
  }
  tarp.computeVertexNormals()
  mesh(site,tarp,canvasCloth)
  let stick=tube(site,splitWood,new V(1.25,stairY(base.x+1.25,base.z-1.74)-base.y-.14,-1.74),new V(1.28,p.getY(10),-1.74),.033)
  disposable.push(tarp,stick.geometry)
  const stamp=flat(0x1d130b,{transparent:true,map:glow,depthWrite:false,opacity:.85})
  const tread=new T.PlaneGeometry(.21,.408).rotateX(-PI/2)
  disposable.push(stamp,tread)
  for(let i=0;i<9;i++){
   let x=-.15+.23*(i%2),z=.64+i*.365,y=stairY(base.x+x,base.z+z)-base.y
   mesh(site,tread,stamp,x,y+.024,z).rotation.y=.09*(i%2?1:-1)
  }
 }
 // A reusable mini-studio draws an actual copy of the collected item.
 // Camera turning controls examination, with no mouse or keyboard listeners.
 let studio
 function examine(k){
  if(!['camp','letter','orders','radio'].includes(k))return
  if(!studio){
   let card=document.createElement('aside')
   card.id='objectiveInspect'
   card.style.cssText='position:fixed;right:2%;top:16%;width:min(33vw,44vh,400px);z-index:4;background:linear-gradient(120deg,#152720e8,#081511d9);border-top:2px solid #fac66e;pointer-events:none;color:#ffdf96;transition:opacity .17s;box-shadow:0 10px 40px #0005;'
   const style=document.createElement('style')
   style.textContent='body.chapterMovie #objectiveInspect,#briefField[hidden] #objectiveInspect{display:none}'
   let caption=document.createElement('div')
   caption.style.cssText='padding:9px 11px 0;font:700 clamp(10px,.85vw,13px) Consolas,monospace;letter-spacing:.09em'
   let canvas=document.createElement('canvas')
   canvas.width=canvas.height=560
   canvas.style.cssText='display:block;position:relative;inset:auto;width:100%;height:auto;transform:scaleY(-1)'
   card.append(style,caption,canvas)
   ;($('briefField')||document.body).append(card)
   const scene=new T.Scene(),pivot=group(scene)
   const light=new T.DirectionalLight(0xffedcb,1.24)
   light.position.set(-2,3,2)
   scene.add(light,new T.HemisphereLight(0xfff5e1,0x93999a,1.64))
   const lens=new T.OrthographicCamera(-1,1,1,-1,.05,5)
   lens.position.z=2
   const rt=new T.WebGLRenderTarget(560,560,{colorSpace:T.SRGBColorSpace})
   let img=new ImageData(560,560),pixels=new Uint8Array(img.data.buffer)
   studio={card,caption,ctx:canvas.getContext('2d'),scene,pivot,lens,rt,img,pixels,t:0,busy:false}
  }
  let s=studio,prop=inspect(k)
  s.k=k;s.t=7.25;s.yaw=yaw;s.pitch=pitch;s.wait=s.angle=0
  s.last=-99
  s.card.hidden=false;s.card.style.opacity=1
  s.caption.textContent=({camp:'HAYES  /  PACK',letter:'PATROL JOURNAL',orders:'FIELD ORDERS',radio:'FIELD RECEIVER'})[k]
  s.page=k==='letter'||k==='orders'
  const bounds=new T.Box3().setFromObject(prop,true),size=bounds.getSize(new V())
  prop.position.copy(bounds.getCenter(new V())).negate()
  s.pivot.clear();s.pivot.add(prop)
  s.pivot.scale.setScalar(1.79/max(size.x,size.y,size.z))
 }
 function closeStudio(){
  if(studio){studio.card.hidden=true;studio.t=0;studio.pivot.clear()}
 }
 function turnClue(dt){
  let s=studio
  if(!s||!s.t)return
  s.t-=dt
  if(s.t<=0){closeStudio();return}
  s.card.style.opacity=clamp(s.t/.43)
  s.wait-=dt
  if(s.busy||s.wait>0)return
  let right=sin(yaw-s.yaw),angle=right*(s.page?.33:1.72),lift=clamp(pitch-s.pitch,-.53,.53)*(s.page?.31:.68)
  if(abs(angle-s.last)+abs(lift-s.angle)<.008)return
  s.last=angle;s.angle=lift;s.wait=.08
  s.pivot.rotation.set((s.page?PI/2-.096:.18)+lift,(s.page?0:-.19)+angle,0,'YXZ')
  let rt=renderer.getRenderTarget(),bg=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  try{
   renderer.setRenderTarget(s.rt);renderer.setClearColor(0x000000,0);renderer.clear()
   renderer.render(s.scene,s.lens)
   s.busy=true
   let k=s.k
   renderer.readRenderTargetPixelsAsync(s.rt,0,0,560,560,s.pixels).then(()=>{
    if(s.k===k&&s.t>0)s.ctx.putImageData(s.img,0,0)
   }).finally(()=>s.busy=false)
  }finally{renderer.setRenderTarget(rt);renderer.setClearColor(bg,alpha)}
 }
 function clearSite(){
  site.removeFromParent();site.clear();for(let o of disposable)o.dispose();disposable.length=0;active=pin=item=base=null
 }
 function hide(){closeStudio();clearSite()}
 function show(step){
  clearSite()
  if(!step||![step.x,step.z].every(Number.isFinite))return
  let kind=step.prop
  active=step
  base=TrailNavigation.safe(step.x,step.z)||new V(step.x,0,step.z)
  if(hypot(base.x-step.x,base.z-step.z)>.82)base.set(step.x,0,step.z)
  base.y=stairY(base.x,base.z)
  site.position.copy(base)
  site.updateMatrixWorld(true)
  item=inspect(kind)
  if(item){
   site.add(item)
   if(kind==='camp'||kind==='radio')item.rotation.y=Math.atan2(camera.position.x-base.x,camera.position.z-base.z)
   if(kind==='camp')setCamp()
   else if(kind!=='rifle'){
    const crate=campProps.old_military_crate.clone()
    let size=new T.Box3().setFromObject(crate).getSize(new V())
    crate.scale.set(.81/size.x,.53/size.y,.64/size.z)
    site.add(crate);item.position.y=.535
   }
  }
  pin=badge(kind);pin.position.y=item?(kind==='radio'?1.85:1.13):1.72
  pin.renderOrder=9
  site.add(pin);scene.add(site);frame(0)
 }
 function frame(dt){
  turnClue(dt)
  if(!pin)return
  let d=base.distanceTo(camera.position)
  pin.scale.setScalar(clamp(.064*d,.098,2.25))
 }
 function take(step){if(!active||step&&step.id!==active.id)return false;examine(active.prop);clearSite();return true}
 return {show,hide,frame,take,inspect,get current(){return active},get root(){return site}}
})()

