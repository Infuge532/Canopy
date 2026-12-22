const kitNames={aid:'Field dressing',armor:'Protective vest',water:'Canteen',chart:'Patrol chart'}
let dressings=0,guard=0,boost=0,intel=0,nearItem=null
const fieldPropCache=new Map()
// Use the same model for pickups, the inventory camera and first-person use.
// Merge static pieces once, preserving the cap's pivot for the drink animation.
function detailedSupply(g,kind){
 if(!fieldPropCache.has(kind)){
  const root=new T.Group(),lid=group(root,0,.249,0)
  lid.name='lid'
  let cloth=std(0x897d55,{map:fabric,normalMap:maps.hessian_380_nor_gl_1k,roughness:.91})
  cloth.normalScale.set(.34,.34)
  let web=cloth.clone();web.color.set(0x484735)
  let rim=std(0x32352f,{map:fabric,roughness:.43,metalness:.28})
  const patch=(text,base,ink)=>std(0xffffff,{roughness:.84,bumpMap:fabric,bumpScale:.00035,map:canvasTex(512,150,(q,w,h)=>{
   q.fillStyle=base;q.fillRect(0,0,w,h)
   q.fillStyle=ink;q.font='bold 85px monospace';q.textAlign='center';q.fillText(text,w/2,103,w-35)
   q.strokeStyle=ink;q.setLineDash([7,5]);q.lineWidth=2;q.strokeRect(7,7,w-14,h-14)
   for(let i=0;i<3600;i++){q.fillStyle=i%2?'#ede1b724':'#1113';q.fillRect(i*43%w,(i*117+27*sin(i*.77))%h,1+i%5,2)}
  })})
  if(kind==='lamp'){
   box(root,web,0,.043,0,.162,.086,.094,.014)
   box(root,rim,0,.052,.044,.139,.079,.044,.012)
   for(let x of [-.036,.036]){
    mesh(root,new T.CylinderGeometry(.028,.028,.028,20),bright,x,.051,.074).rotation.x=PI/2
    mesh(root,new T.CylinderGeometry(.022,.022,.006,20),std(0xffeabb,{metalness:.34,roughness:.16}),x,.051,.091).rotation.x=PI/2
   }
  }else if(kind==='badge'){
   box(root,web,0,.009,0,.151,.018,.119,.007)
   mesh(root,new T.PlaneGeometry(.142,.1),patch('◆ 11','#283a30','#dfbb71'),0,.019,0).rotation.x=-PI/2
  }else if(kind==='ration'){
   box(root,cloth,0,.089,0,.147,.178,.069,.016)
   box(root,web,0,.178,0,.152,.023,.028,.006)
   mesh(root,new T.PlaneGeometry(.133,.072),patch('TRAIL','#404f31','#f4d69a'),0,.089,.035).rotation.y=0
  }else if(kind==='water'){
   let bottle=std(0x697453,{roughness:.62,metalness:.19,map:fabric,bumpMap:fabric,bumpScale:.00024})
   let outline=[[0,.001],[.061,.001],[.078,.006],[.087,.017],[.09,.04],[.091,.141],[.088,.178],[.079,.2],[.062,.216],[.047,.221],[.032,.228],[.031,.244],[0,.244]]
   let shell=mesh(root,new T.LatheGeometry(outline.map(a=>new T.Vector2(...a)),40),bottle)
   shell.scale.z=.68
   for(let [y,r,h] of [[.013,.088,.009],[.045,.093,.008],[.192,.086,.008],[.237,.031,.022],[.247,.034,.004]]){
    let ring=mesh(root,new T.CylinderGeometry(r,r,h,36),y>.2?bright:rim,0,y,0)
    if(y<.2)ring.scale.z=.68
   }
   mesh(lid,new T.CylinderGeometry(.034,.035,.036,36),rim,0,.018,0)
   for(let j=0;j<28;j++){
    let a=j*TAU/28
    box(lid,rim,.034*sin(a),.018,.034*cos(a),.0034,.031,.003).rotation.y=a
   }
   mesh(lid,new T.CylinderGeometry(.029,.032,.004,36),web,0,.037,0)
   for(let s of [-1,1]){
    box(root,web,s*.043,.108,0,.026,.182,.119,.012)
    box(root,cloth,s*.043,.111,.06,.025,.178,.007,.003)
    box(root,rim,s*.043,.16,.065,.035,.03,.009,.004)
    box(root,cloth,s*.043,.16,.071,.024,.013,.005,.002)
   }
   box(root,web,0,.102,0,.19,.047,.138,.021)
   mesh(root,new T.PlaneGeometry(.104,.031),patch('H₂O • 01','#d6c39b','#413c2a'),0,.102,.070)
   let loop=new T.CatmullRomCurve3([[.028,.24,0],[.067,.236,0],[.093,.206,0],[.093,.163,0],[.089,.125,0]].map(p=>new V(...p)))
   mesh(root,new T.TubeGeometry(loop,18,.004,7,false),rim)
  }else if(kind==='armor'){
   // Folded carrier, neckline, adjustable straps, stitched rows and pocket flaps.
   for(let s of [-1,1]){
    box(root,web,s*.082,.026,-.116,.062,.047,.137,.019).rotation.y=s*.12
    box(root,cloth,s*.086,.052,-.127,.049,.013,.106,.006).rotation.y=s*.12
    box(root,rim,s*.082,.062,-.138,.062,.012,.032,.005)
    box(root,cloth,s*.082,.069,-.138,.043,.006,.016,.002)
    box(root,web,s*.138,.031,.067,.05,.054,.141,.019)
   }
   box(root,web,0,.033,.026,.257,.064,.261,.032)
   box(root,camo,0,.067,.026,.245,.026,.248,.013)
   for(let i=0;i<5;i++)box(root,web,0,.083,-.058+i*.041,.235,.007,.022,.003)
   for(let s of [-1,0,1]){
    box(root,cloth,s*.076,.101,.076,.071,.046,.105,.014)
    box(root,web,s*.076,.125,.046,.072,.012,.057,.005)
    box(root,web,s*.076,.123,.092,.018,.008,.063,.004)
    mesh(root,new T.CylinderGeometry(.006,.006,.004,12),rim,s*.076,.132,.099)
   }
   mesh(root,new T.PlaneGeometry(.119,.035).rotateX(-PI/2),patch('CANOPY','#383b2d','#d5cfac'),0,.089,-.045)
  }else{
   let paper=std(0xe2cb96,{map:fabric})
   box(root,paper,0,.009,0,.368,.018,.274,.004)
   let map=canvasTex(1200,900,(q,w,h)=>{
    q.fillStyle='#d4c599';q.fillRect(0,0,w,h)
    for(let j=0;j<27;j++){
     let x=600+505*sin(j*7.9),y=451+320*cos(j*2.6)
     for(let k=0;k<7;k++){
      q.beginPath()
      for(let a=0;a<=TAU+.04;a+=.04){
       let r=(18+14*k)*(1+.19*cos(j+a*3)+.08*sin(j+a*6)+.07*sin(9*a))
       q.lineTo(x+r*cos(a),y+.76*r*sin(a))
      }
      q.strokeStyle='#84634394';q.lineWidth=1.7;q.stroke()
      if(k===0){q.fillStyle='#686c453d';q.fill()}
     }
    }
    q.strokeStyle='#495c4438';q.lineWidth=1.8
    for(let i=0;i<20;i++){q.beginPath();q.moveTo(i*60,0);q.lineTo(i*60,h);q.moveTo(0,i*60);q.lineTo(w,i*60);q.stroke()}
    q.beginPath()
    for(let z=-31;z<32;z+=.2)q.lineTo(600+river(z)*14,450+14*z)
    q.lineWidth=27;q.strokeStyle='#547974';q.stroke()
    q.beginPath()
    for(let c of camps)q.lineTo(600+14*c.x,450+14*c.z)
    q.setLineDash([14,10]);q.lineWidth=5;q.strokeStyle='#a23e2f';q.stroke();q.setLineDash([])
    q.font='bold 19px monospace'
    for(let c of camps){
     let x=600+14*c.x,y=450+14*c.z
     q.fillStyle='#983b23';q.fillRect(x-10,y-10,20,20)
     q.fillStyle='#303525';q.fillText(c.name.toUpperCase(),x-50,y+33,154)
    }
    q.fillStyle='#383f30';q.fillRect(38,44,385,80);q.fillStyle='#efe6c4';q.font='bold 42px monospace';q.fillText('14  /  BASIN',65,100)
    q.fillStyle='#34372d';q.fillText('N ↑',1058,102);q.font='bold 24px monospace';q.fillText('FIELD SURVEY     |     10 M',52,838)
    q.strokeStyle='#443e30';q.lineWidth=4;q.strokeRect(22,22,w-44,h-44)
    for(let i=1;i<4;i++){q.fillStyle='#38291133';q.fillRect(i*300-3,0,4,h);q.fillStyle='#fff7';q.fillRect(i*300,0,3,h)}
   })
   let sheet=new T.PlaneGeometry(.365,.272,40,12).rotateX(-PI/2),p=sheet.attributes.position
   for(let i=0;i<p.count;i++)p.setY(i,.003*cos(p.getX(i)*PI/.09125)+.0009*sin(i*.24))
   sheet.computeVertexNormals()
   mesh(root,sheet,std(0xffffff,{map,roughness:.94,bumpMap:fabric,bumpScale:.00028,side:T.DoubleSide}),0,.022,0)
  }
  for(let parent of [root,lid]){
   let groups=new Map()
   for(let obj of [...parent.children]){
    if(!obj.isMesh)continue
    obj.updateMatrix()
    if(!groups.has(obj.material))groups.set(obj.material,[])
    groups.get(obj.material).push(obj.geometry.clone().applyMatrix4(obj.matrix))
    parent.remove(obj)
   }
   for(let [mat,parts] of groups)mesh(parent,merge(parts),mat).receiveShadow=true
  }
  if(kind!=='water')root.remove(lid)
  fieldPropCache.set(kind,root)
 }
 g.add(fieldPropCache.get(kind).clone())
}

function supply(x,y,z,kind){
let g=group(scene,x,y,z)
if(craftKinds.has(kind))g.add(craftModel(kind))
else if(['aid','can','fruit'].includes(kind))supplyArt(g,kind)
else detailedSupply(g,kind)
let highlights=[]
g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();highlights.push(o.material)}})
for(let m of highlights){m.emissive.set(0xffcb72);m.emissiveIntensity=0}
gear.push({g,kind,highlights})}
function clearSupplies(){
stockReset();nearItem=null;dressings=guard=boost=intel=0
for(let o of gear)o.g.visible=!(o.craft&&craftStory())
$('pick').hidden=true;$('pack').hidden=true}
function useAid(){
if(!dressings||player.hp>=100){toast(dressings?'Health full':'No field dressings');return}
dressings--;player.hp=min(100,player.hp+45);tone(420,765,.154,.08);toast('Field dressing used')}
function takeItem(){
if(!nearItem||!nearItem.g.visible)return
let {kind,g}=nearItem
if(basin?.guest){
 if(basin.claim!=null)return
 basin.claim=gear.indexOf(nearItem);sendBasin({t:'kit',i:basin.claim});return
}
g.visible=false;nearItem=null
acceptPickup(kind)}
function acceptPickup(kind){
tone(616,894,.165,.12)
let note=storeItem(kind)
if(craftPortion[kind])stock[kind]+=craftPortion[kind]-1
toast(note);if(typeof startPickup==='function')startPickup(kind);else pickupTime=.52
$('bagKey').animate([{background:'#c07c27'},{background:'#091714bf'}],{duration:780})
$('pick').hidden=true}
function supplies(dt){
pickupTime=max(0,pickupTime-dt);boost=max(0,boost-dt);intel=max(0,intel-dt)
let closest=Infinity,p=camera.position,look=forward()
nearItem=null
for(let o of gear){
let {g,highlights}=o
if(!g.visible)continue
let d=g.position.distanceTo(p)
  if(d>(prefs.detail?23:14)){
   if(!o.distant){for(let child of g.children)child.visible=false;o.distant=true}
   continue
  }
  if(o.distant){for(let child of g.children)child.visible=true;o.distant=false}
  if(d>6&&o.dark)continue
  o.dark=d>6
let pulse=(1-smooth((d-2)/4))*(.036+.162*Math.pow(.5+.5*sin(now*3.8),4))
for(let m of highlights)m.emissiveIntensity=pulse
if(d>=6)continue
if(d>2.55)continue
  let v=g.position.clone().sub(p).normalize(),dot=v.dot(look),score=d*(1.5-dot)
  if(dot>.24&&score<closest&&wallRay(p,v,d)>d-.1){nearItem=o;closest=score}}
$('pick').hidden=!nearItem
fieldPrompt();roomPrompt();breachPrompt();Lodges.prompt();if(typeof Economy!=='undefined')Economy.prompt();if(typeof TownLife!=='undefined')TownLife.prompt();if(typeof Crates!=='undefined')Crates.prompt()
let text=[dressings?keyName('KeyQ')+'  Dressing ×'+dressings:'',guard?'Vest  '+Math.ceil(guard):'',boost?'Recovery  '+Math.ceil(boost)+'s':'',intel?'Intel  '+Math.ceil(intel)+'s':'',...craftStatus()].filter(Boolean).join('   /   ')
$('pack').hidden=!text;setText('pack',text);setText('bagKey',keyName('KeyI')+'   Inventory')}
function campusLighting(){
let p=camera.position,d=Infinity
for(let l of lamps){let r=l.distanceTo(p);if(r<d){d=r;lanternLight.position.copy(l)}}
lanternLight.position.y+=.11
lanternLight.intensity=(1-smooth((d-3.6)/4.3))*(10.8+.39*sin(7.8*now)+.18*sin(21*now))
for(let g of forts){
 let dx=g.position.x-p.x,dz=g.position.z-p.z
 let limit=prefs.detail===0?36:prefs.detail===1?49:63
 // Long trench geometry extends fourteen metres to either side.
 if(g.position.z===0)limit+=10
 limit+=g.userData.reach||0
 // On the island the villages and lodges are seen from much further off.
 if(!g.userData.isle&&g.position.x<-600)limit+=([46,78,104][prefs.detail]??60)+clamp((camera.position.y-28)*3.2,0,250)
 if(g.userData.isle&&prefs.detail===0)limit*=.8
 g.visible=dx*dx+dz*dz<limit*limit
}}
function campChart(c){
c.lineWidth=.34;c.strokeStyle='#edd094'
for(let t of ditches){c.beginPath();for(let i=-14;i<=14;i++)c.lineTo(cutX(t,i),i);c.stroke()}
for(let s of camps){c.fillStyle=s.kind==='cells'?'#727777':'#886a4d';c.fillRect(s.x-3.9,s.z-3,7.8,6)
c.strokeStyle='#f8deb2';c.strokeRect(s.x-3.9,s.z-3,7.8,6)
c.fillStyle='#ead1a0';c.fillRect(s.x-1,s.z+2.6,2,1.4)}}
function contacts(c,x,z){
c.save();c.rotate(yaw);markMate(c,x,z)
for(let t of destinations){
let dx=(t.x-x)*10,dz=(t.z-z)*10,d=hypot(dx,dz)
if(d>350||d<17)continue
let k=min(1,114/d)
c.save();c.translate(dx*k,dz*k);c.rotate(-yaw)
c.fillStyle='#141d17';c.beginPath();c.arc(0,0,13,0,TAU);c.fill()
c.font='bold 16px monospace';c.textAlign='center';c.fillStyle='#ffe2a6';c.fillText(t.tag,0,5);c.restore()}
craftMapMarks(c,x,z)
for(let a of actors.slice(1))if(a.hp>0&&(intel>0||craftMarked(actors.indexOf(a)))){
let p=a.root.position,dx=(p.x-x)*10,dz=(p.z-z)*10
if(hypot(dx,dz)>123)continue
c.fillStyle='#f67547';c.beginPath();c.arc(dx,dz,6,0,TAU);c.fill()}
c.restore()}
function locationName(x,z){
for(let c of camps)if(abs(c.x-x)<4.6&&abs(c.z-z)<5.85)return c.name
for(let s of wildSites)if(hypot(x-s.x,z-s.z)<8)return s.name
for(let t of ditches)if(abs(x-cutX(t,z))<2.19&&abs(z)<14.6)return t.name
return ''}

let lastSurvey=-1
function survey(){
 if(state!=='survey'||!$('mapSheet').open)return
 if(lastSurvey>=0&&!surveyJob)return
 renderSurvey($('survey').getContext('2d'))
 lastSurvey=performance.now()
}

let badgeOn=false,lampOn=false
const fieldLamp=new T.SpotLight(0xffe7b8,0,14,.55,.69,1.7)
fieldLamp.visible=false;scene.add(fieldLamp,fieldLamp.target)
function toggleBadge(on){
 badgeOn=on
 $('nav').style.filter=on?'drop-shadow(0 0 5px #d5ac52)':''
 $('nav').style.outline=on?'1px solid #e5c372':''
}
function updateLamp(){
 fieldLamp.visible=lampOn&&state==='play'&&!collapse
 if(!fieldLamp.visible)return
 fieldLamp.intensity=22
 fieldLamp.position.copy(camera.position);fieldLamp.target.position.copy(camera.position).add(forward())
}
