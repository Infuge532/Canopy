// North-up atlas in world metres. Terrain samples are reused for hillshade.
// Keep the last sheet visible while generating the next one in small slices.
let chartX=0,chartZ=0,atlas,zoneName='',lastNav=-1,chartJob=null
function bakeMap(cx,cz,async=false,span=80,output=null){
 const size=output?span>300?880:416:async?224:160,step=span/size
 let surface=document.createElement('canvas')
 surface.width=surface.height=size
 const c=surface.getContext('2d'),img=c.createImageData(size,size),row=new Float32Array(size)
 let j=0,i=0
 const isle=onIsle(cx)
 function draw(until){
  if(isle){drawIsle(until);return}
  for(;j<until;j++){
   let prev=0,z=cz+(j+.5)*step-span/2
   for(let k=0;k<size;k++,i+=4){
    let x=cx+(k+.5)*step-span/2,h=stairY(x,z)
    let shade=j&&k?clamp((row[k]+prev-h*2)/step,-1,1):0
    row[k]=prev=h
    let n=clamp(h/5),ridge=abs(h-Math.round(h))<.056?17:0
    let t=shade*24+ridge
    let water=h<.01&&z>-15,path=onTrail(x,z)&&z>1||highlandTrail(x,z)<.94||lotRoad(x,z)<1.43
    img.data[i]=(water?43:path?133:35+70*n)+t
    img.data[i+1]=(water?123:path?118:67+60*n)+t
    img.data[i+2]=(water?144:path?83:51+31*n)+t
    img.data[i+3]=255
   }
  }
 }
 // The island sheet: painted from the ground cover, lit from the north west.
 function drawIsle(until){
  for(;j<until;j++){
   let prev=0,z=cz+(j+.5)*step-span/2
   for(let k=0;k<size;k++,i+=4){
    const x=cx+(k+.5)*step-span/2,h=Isle.height(x,z)
    const shade=j&&k?clamp((row[k]+prev-h*2)/step,-1,1):0
    row[k]=prev=h
    let r,g,b
    if(h<.02){const d=smooth((-h)/7),foam=h>-.5?18:0;r=74-46*d+foam;g=156-70*d+foam;b=164-54*d+foam}
    else{
     const wood=Isle.trees(x,z),sand=Isle.sand(x,z),stone=Isle.stone(x,z),red=Isle.red(x,z),top=clamp(h/62)
     r=132-62*wood+22*top;g=146-42*wood+6*top;b=82-26*wood+22*top
     r=mix(r,224,sand);g=mix(g,205,sand);b=mix(b,156,sand)
     r=mix(r,mix(150,188,red),stone*.85);g=mix(g,mix(146,112,red),stone*.85);b=mix(b,mix(134,78,red),stone*.85)
     const line=span>300?10:2,ridge=abs(h/line-Math.round(h/line))<.03*step/line+.02?-15:0,t=shade*(span>300?64:30)+ridge;r+=t;g+=t;b+=t
    }
    img.data[i]=r;img.data[i+1]=g;img.data[i+2]=b;img.data[i+3]=255
   }
  }
 }
 // Roads, yards and buildings are drawn as shapes so they stay sharp.
 function inkIsle(){
  c.lineCap=c.lineJoin='round'
  const wide=span>300?1.75:1
  for(const pass of [0,1])for(const r of Isle.lanes){
   const tar=r.kind==='tar';c.beginPath();for(const [u,v] of r.line)c.lineTo(ISLE.x+u,ISLE.z+v)
   c.strokeStyle=pass?tar?'#f1e6c6':'#c7a273':'#2a3027aa';c.lineWidth=(r.w*2*(tar?1:.8)+(pass?0:1.6))*wide;c.stroke()
  }
  for(const m of IsleView.marks){
   if(abs(m.x-cx)>span/2+70||abs(m.z-cz)>span/2+70||m.kind==='grass'||m.kind==='clear')continue
   const open=m.kind==='open';if(!open&&min(m.w,m.d)<(span>300?1.6:.5))continue
   c.save();c.translate(m.x,m.z);c.rotate(-m.a);c.fillStyle=open?'#c9c6b6':'#5b4a3c';c.fillRect(-m.w,-m.d,m.w*2,m.d*2)
   if(!open){c.strokeStyle='#efe0b9';c.lineWidth=span>300?.7:.3;c.strokeRect(-m.w,-m.d,m.w*2,m.d*2)}c.restore()
  }
 }
 function finish(){
  c.putImageData(img,0,0)
  c.translate(size/2,size/2);c.scale(size/span,size/span);c.translate(-cx,-cz)
  c.fillStyle='#12241f68'
  for(let o of solids)if(o.top>-100&&abs(o.x-cx)<span/2+2&&abs(o.z-cz)<span/2+2){
   c.beginPath();c.arc(o.x,o.z,min(o.r,1.8),0,TAU);c.fill()}
  if(isle)inkIsle();else campChart(c)
 for(let b of remoteBuildings){
  if(abs(b.x-cx)>span/2+5||abs(b.z-cz)>span/2+5)continue
  if(b.lodge){
   c.save();c.translate(b.x,b.z);c.rotate(-b.a)
   c.fillStyle=b.form==='ruin'||b.form==='block'?'#72756c':'#795a40';c.strokeStyle='#f1cf92';c.lineWidth=.31
   if(b.form==='round'){c.beginPath();c.arc(0,0,3.2,0,TAU);c.fill();c.stroke()}
   else{c.fillRect(-b.w/2,-b.d/2,b.w,b.d+b.porch);c.strokeRect(-b.w/2,-b.d/2,b.w,b.d+b.porch)}
   c.fillStyle='#dec7a0';c.fillRect(-.7,b.d/2+b.porch-.3,1.4,1.2);c.restore();continue
  }
  c.fillStyle=b.village?'#447d70':'#795a40'
  c.fillRect(b.x-3.86,b.z-3.04,7.72,7.23)
  c.strokeStyle=b.village?'#99efd9':'#f1cf92';c.lineWidth=.31
  c.strokeRect(b.x-3.86,b.z-3.04,7.72,7.23)
  c.fillStyle='#dec7a0';c.fillRect(b.x-1,b.z+2.84,2,1.39)
 }
  for(let t of villages)for(let s of t.plan.sites){
   if(abs(s.x-cx)>span/2+8||abs(s.z-cz)>span/2+8)continue
   c.save();c.translate(s.x,s.z);c.rotate(-s.a)
   c.fillStyle=s.type==='field'?'#7d8a45':s.sign?'#a8673c':'#6c6a58';c.fillRect(-s.w/2,-s.d/2,s.w,s.d)
   c.strokeStyle=s.sign?'#ffd79a':'#d8d2b4';c.lineWidth=.28;c.strokeRect(-s.w/2,-s.d/2,s.w,s.d);c.restore()
  }
  if(!isle){c.fillStyle='#f1e7cead'
  for(let i=0;i<16;i++)c.fillRect(templeX-1.53,3.48+i*.5,3.06,.15)
  for(let s of [-1,1])c.fillRect(templeX+1.96*s-.42,2,.84,2.18)
  c.fillStyle='#c6eee7';c.fillRect(river(-17)-1.73,-14.43,3.46,.45)}
  if(output)output(surface);else{atlas=surface;chartX=cx;chartZ=cz}
 }
 if(!async){draw(size);finish();return}
 let work=()=>{
  let end=performance.now()+(output?9:1.45)
  do{draw(min(j+4,size))}while(j<size&&performance.now()<end)
  if(j===size){finish();return true}}
 if(output)return work
 chartJob=()=>{if(work())chartJob=null}
}
function chart(x,z){bakeMap(x,z)}
// The objective's gold star stays independent of each squad's assigned path.
function drawSquadPaths(c,project,small=false){
 if(typeof MissionJobs==='undefined'||typeof Campaign==='undefined'||!Campaign.active)return
 const routes=MissionJobs.routes(Campaign.current)
 for(const r of routes){
  if(small&&!r.selected)continue
  c.save()
  if(small){c.beginPath();c.arc(0,0,115,0,TAU);c.clip()}
  c.lineCap='round';c.lineJoin='round';c.beginPath()
  for(const p of r.points){const [x,z]=project(p,Infinity);c.lineTo(x,z)}
  c.strokeStyle='#071b19dd';c.lineWidth=r.selected?7:5;c.stroke()
  c.lineWidth=r.selected?3.7:2.5
  if(!r.selected)c.setLineDash([4,5])
  c.strokeStyle=r.selected?'#72ffda':'#f4e9c4';c.stroke();c.restore()
 }
 return routes
}
function mapSymbol(c,x,z,glyph,ink,r=12){
 c.save();c.translate(x,z);c.fillStyle='#081913f2';c.strokeStyle=ink;c.lineWidth=1.3
 c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.stroke()
 c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
 c.font='bold '+(glyph.length===2?15:17)+'px Arial';c.fillText(glyph,0,1);c.restore()
}
// Story and sandbox share terrain coordinates, never each other's pins.
// The mission marker is transient. Clearing a personal pin returns to it.
const storyMap=(()=>{
 let chart=null,pin=0,stamp='',lastActive=false
 const active=()=>typeof TheatreWorld!=='undefined'&&!!TheatreWorld.active
 const names={
  '01':'Headquarters','02':'Prison compound','03':'Ammunition store','04':'East prison',
  '07':'3rd Company barracks','08':'Hill headquarters','09':'Food store','10':'Watch post',
  '11':'3rd Company station','12':'Fire station','17':'West settlement','18':'East settlement'
 }
 const tags={'01':'司令部','02':'捕虜収容所','03':'弾薬庫','04':'捕虜収容所','07':'第三中隊','08':'司令部','09':'食料庫','11':'第三中隊'}
 function rename(t){
  if(names[t.tag])return names[t.tag]
  if(t.village)return (t.kind==='workshop'?'Workshop ':'Quarters ')+t.tag.slice(-1)
  if(+t.tag>=19)return ['Quarters','Warehouse','Field shelter','Command post'][t.variant%4]+' '+t.tag
  return t.name
 }
 function sites(){
  if(!active())return chartSites
  const added=TheatreWorld.landmarks||[]
  if(!chart||stamp!==added){
   stamp=added
   chart=oldSites.map(t=>({...t,name:rename(t),sign:tags[t.tag]}))
   for(const t of [...added,{name:'Temple Trail',x:-8.15,z:15.7},{name:'River Basin',x:-4,z:11}] ){
    if(!t?.name||!Number.isFinite(t.x+t.z))continue
    const found=chart.find(x=>x.name===t.name||hypot(t.x-x.x,t.z-x.z)<1.5)
    if(found){Object.assign(found,{x:t.x,z:t.z,name:t.name});continue}
    chart.push({x:t.x,z:t.z,name:t.name,tag:String(chart.length+1),kind:'landmark'})
   }
  }
  return chart
 }
 function task(){
  if(!active()||typeof Campaign==='undefined'||!Campaign.active)return null
  const t=Campaign.marker?.()
  return t&&Number.isFinite(t.x+t.z)?{x:t.x,z:t.z,name:t.title||'Objective',mission:true}:null
 }
 function area(p,fallback){
  if(!active())return fallback
  let range=13,name='Pacific jungle'
  for(const t of sites()){
   const d=hypot(t.x-p.x,t.z-p.z)
   if(d<range){name=t.name;range=d}
  }
  return name
 }
 function waypoint(){return active()?pin:prefs.waypoint}
 function set(i,save){
  if(active()){pin=i;return}
  prefs.waypoint=i
  if(save)applySettings(true,false)
 }
 function current(){return sites()[waypoint()-1]||task()}
 function sync(){
  const story=active()
  if(story!==lastActive){
   lastActive=story;pin=0;chart=null;lastSurvey=-1
   surveyJob=surveyTerrain=surveyIndex=null
   $('nav').classList.remove('missionTracking')
  }
 }
 // Reuse the existing field settings without writing campaign names or
 // campaign-only site numbers to the sandbox preference record.
 new MutationObserver(()=>{
  const sandbox=$('waypoint'),show=$('options').open&&active()
  $('missionWaypoint')?.remove();sandbox.hidden=show
  if(!show)return
  sync()
  const select=document.createElement('select')
  select.id='missionWaypoint';select.setAttribute('aria-label','Mission waypoint')
  select.add(new Option('Follow objective',0))
  sites().forEach((s,i)=>select.add(new Option(s.tag+' · '+s.name,i+1)))
  select.value=String(pin)
  select.onchange=()=>{pin=Number(select.value)}
  sandbox.after(select)
 }).observe($('options'),{attributes:true,attributeFilter:['open']})
 return {active,rename,sites,waypoint,set,current,task,area,sync}
})()
// Story soldiers: blue for Japanese, green for Americans. During the airstrip
// fight soldiers beyond the dial stay on its rim so none go missing.
function mapTroops(c,place,size,rim){
 for(const m of Ambush.chart().sort((a,b)=>a.foe-b.foe)){
  const [u,v,out]=place(m.p)
  if(out&&!(rim&&m.foe&&m.far))continue
  c.beginPath()
  if(m.foe)c.arc(u,v,out?size*.72:size,0,TAU)
  else{c.moveTo(u,v-size);c.lineTo(u+size,v);c.lineTo(u,v+size);c.lineTo(u-size,v);c.closePath()}
  c.fillStyle=m.foe?(m.hot?'#b9dcff':'#2f8bff'):'#a5e05c';c.fill()
  c.strokeStyle=m.foe?'#f2f8ff':'#14230f';c.lineWidth=1.6;c.stroke()
 }
}
function mapPins(c,x,z,s){
 const co=cos(yaw),si=sin(yaw),placed=[]
 function point(p,limit=115){
  let dx=(p.x-x)*s,dz=(p.z-z)*s,d=hypot(dx,dz),k=min(1,limit/max(d,.001))
  return [(dx*co-dz*si)*k,(dz*co+dx*si)*k,d]}
 drawSquadPaths(c,point,true)
 function pin(p,glyph,ink,reach=126,r=12){
  let [u,v,d]=point(p)
  if(d>reach||d<19||placed.some(q=>hypot(q[0]-u,q[1]-v)<r+q[2]+2))return
  placed.push([u,v,r]);mapSymbol(c,u,v,glyph,ink,r)}
 const [alertColor,allyColor,routeColor]=typeof fieldDisplay==='undefined'?['#ff7757','#81f6d4','#ffcf69']:fieldDisplay.palette()
 if(typeof fieldDisplay!=='undefined')for(const ping of fieldDisplay.pings.values()){
  const [u,v,d]=point(ping,109)
  if(d<13||d>420)continue
  c.save()
  const alpha=clamp((ping.until-elapsed)/.65)
  c.globalAlpha=alpha
  c.strokeStyle=alertColor;c.lineWidth=2;c.beginPath()
  c.arc(u,v,14+(1+sin(elapsed*9))*4,0,TAU);c.stroke()
  mapSymbol(c,u,v,'!',alertColor,12);placed.push([u,v,14]);c.restore()
 }
 let rescue=basin?.duo&&basinPeer.hp<=0&&player.hp>0
 let site=rescue?{...basinPeer.root.position,name:'Revive teammate'}:storyMap.current(),note=$('mapTarget')
 if(site){
  let [u,v,d]=point(site,112)
  if(d>20){
   c.save();c.strokeStyle='#ffcf78';c.lineWidth=2;c.setLineDash([5,5])
   c.beginPath();c.moveTo(0,0);c.lineTo(u,v);c.stroke();c.restore()
   if(!rescue){if(d<130)pin(site,site.mission?'★':'◆',routeColor,Infinity,14);else{c.save();c.translate(u,v);c.rotate(Math.atan2(u,-v));c.fillStyle=routeColor;c.strokeStyle='#091b13';c.lineWidth=3;c.beginPath();c.moveTo(0,-18);c.lineTo(13,10);c.lineTo(0,5);c.lineTo(-13,10);c.closePath();c.fill();c.stroke();c.restore();placed.push([u,v,14])}}}
  setText('mapTarget',(site.mission?'★  ':'')+site.name+(d/s<2?' · Here':' · '+Math.round(d/s)+' m'))
 }
 note.hidden=!site
 const task=storyMap.task()
 if(task&&!site?.mission)pin(task,'★',routeColor,Infinity,12)
 if(basin?.duo){
  let [u,v]=point(basinPeer.root.position,107)
  if(rescue&&hypot(u,v)<26){u=0;v=-31}
  mapSymbol(c,u,v,basinPeer.hp?'●':'+',basinPeer.hp?allyColor:alertColor,11)
  placed.push([u,v,11])}
 for(let {tree} of timberFX.values())if(tree.fall<1)pin(tree.position,'!','#ff7651',192,13)
 for(let o of fieldObjects.values())if(o.type==='fire')pin(o.position,'▲','#ffa16f',135,10)
 if(intel>0)for(let a of actors.slice(1))if(a.hp>0){
  let [u,v,d]=point(a.root.position);if(d<118){
   c.beginPath();c.arc(u,v,6,0,TAU);c.fillStyle='#ff7651';c.fill()
   c.strokeStyle='#121a13';c.lineWidth=2;c.stroke()}}
 for(let p of storyMap.sites())if(p!==site)pin(p,p.tag,'#fae0b5',180,14)
 mapTroops(c,p=>{const [u,v,d]=point(p,121);return [u,v,d>121]},6.5,true)
 for(let item of gear)if(item.g.visible)pin(item.g.position,'✚','#f4ffeb',100,10)
}
function updateTrail(){
 storyMap.sync()
 if(storyMap.active())$('nav').classList.toggle('missionTracking',!!storyMap.current()||Ambush.active)
 if(state!=='play'||hideHUD||collapse||$('nav').hidden)return
 let {x,z}=player.root.position
 let range=prefs.mapRange,s=128/range
 if(!chartJob&&(!atlas||abs(x-chartX)>36-range||abs(z-chartZ)>36-range))bakeMap(x,z,true)
 if(chartJob)chartJob()
 if(now-lastNav<1/(prefs.detail?45:26))return
 lastNav=now
 let area=onIsle(x)?IsleLife.area(x,z):hypot(x,z)>32?(z< -21?'High Forest':bank(x,z)<2.6?'Lower River':x<0?'Western Canopy':'Eastern Canopy'):z< -8&&abs(x)<8?'Upper Falls':onTrail(x,z)?(z<4.5?'Stone Gate':'Temple Trail'):bank(x,z)<2.6||hypot(x+4,z-11)<2?'River Basin':x>6?'East Ridge':x< -11?'West Grove':z>14?'South Bend':'Lowland Forest'
 area=storyMap.area(player.root.position,outpostArea(x,z)||locationName(x,z)||area)
 if(area!==zoneName){zoneName=area;setText('area',area);$('area').animate([{opacity:0,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:265})}
 let c=$('topo').getContext('2d')
 c.clearRect(0,0,304,304);c.save();c.translate(152,152)
 function ring(r,color,w){c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 c.fillStyle='#081813';c.beginPath();c.arc(0,0,139,0,TAU);c.fill()
 c.save();c.rotate(yaw);c.beginPath();c.arc(0,0,128,0,TAU);c.clip()
 if(atlas)c.drawImage(atlas,s*(chartX-x-40),s*(chartZ-z-40),s*80,s*80)
 else {c.fillStyle='#264839';c.fillRect(-128,-128,256,256)}
 c.restore()
 let beam=c.createRadialGradient(0,0,0,0,0,120)
 beam.addColorStop(0,'#fff6c789');beam.addColorStop(1,'#f1fed000')
 c.fillStyle=beam;c.beginPath();c.moveTo(0,0);c.arc(0,0,120,-2.26,-.88);c.fill()
 ring(64,'#f8ffdd4a',1.5);ring(128,'#f1f3db94',1.6);ring(139,'#ffefdb73',1.3)
 c.save();c.rotate(yaw)
 for(let j=0;j<48;j++){
  c.fillStyle=j%12===0?'#f5f0de':'#ffffff73';c.fillRect(-1,-136,2,j%4===0?9:4);c.rotate(TAU/48)}
 c.restore()
 mapPins(c,x,z,s)
 c.save();c.rotate(yaw);c.translate(0,-135);c.rotate(-yaw)
 mapSymbol(c,0,0,'N','#ffcd78',13);c.restore()
 c.beginPath();c.moveTo(0,-19);c.lineTo(13,12);c.lineTo(0,7);c.lineTo(-13,12);c.closePath()
 c.fillStyle='#fffdeb';c.strokeStyle='#11221c';c.lineWidth=4;c.stroke();c.fill();c.restore()
 setText('surveyHint',keyName('MapMain')+' · MAP')
 $('nav').style.opacity=1-zoom*.78
}

// A map is a pause surface. It releases pointer capture and uses the same
// paused status as the inventory on both sides of a private session.
const mapActions=['MapMain','MapView','MapNorth','KeyG','MapTab']
let surveyRegion=false,surveyJob=null,surveyTerrain=null,surveyIndex=null,surveyHits=[],mapOrder=[]
function mapPlayHint(){
 setText('pauseHint',keyName('MapMain')+'   MAP     ESC   PAUSE')
}
function mapMode(region){
 surveyRegion=region
 for(let k of ['mapLocal','mapRegion'])$(k).setAttribute('aria-pressed',String((k==='mapRegion')===region))
 lastSurvey=-1
 if(state==='survey')survey()
}
function mapListView(){
 const p=player.root.position,list=$('mapList')
 const assignment=storyMap.task()
 $('missionMapTask')?.remove()
 if(assignment){
  const task=document.createElement('button')
  task.id='missionMapTask';task.type='button'
  task.textContent='★  '+assignment.name+' · '+Math.round(hypot(assignment.x-p.x,assignment.z-p.z))+' m'
  task.title='Follow the mission objective'
  task.onclick=()=>setSurveyPoint(0)
  list.before(task)
 }
 const distance=t=>hypot(t.x-p.x,t.z-p.z)
 mapOrder=storyMap.sites().map((t,i)=>({t,i:i+1,d:distance(t)})).sort((a,b)=>a.d-b.d)
 list.replaceChildren()
 for(const {t,i,d} of mapOrder){
  let b=document.createElement('button'),glyph=document.createElement('b'),name=document.createElement('span'),meters=document.createElement('small')
  b.type='button';b.dataset.destination=i
  if(t.kind==='landmark'||t.kind==='village')b.className='mapTown'
  glyph.textContent=t.tag;name.textContent=t.name;meters.textContent=Math.round(d)+' M'
  if(t.sign){let kanji=document.createElement('small');kanji.lang='ja';kanji.textContent=t.sign;name.append(kanji)}
  b.append(glyph,name,meters);b.onclick=()=>setSurveyPoint(i)
  list.append(b)
 }
 list.scrollTop=0
 setSurveyPoint(storyMap.waypoint(),false)
}
function setSurveyPoint(i,save=true){
 if(i&&(!Number.isInteger(i)||!storyMap.sites()[i-1]))return
 storyMap.set(i,save)
 const site=storyMap.sites()[i-1],p=player.root.position
 let selected
 for(let b of $('mapList').children){
  let active=Number(b.dataset.destination)===i
  b.setAttribute('aria-pressed',String(active))
  if(active)selected=b
 }
 selected?.scrollIntoView({block:'nearest'})
 const assignment=storyMap.task()
 $('mapClear').disabled=!site
 setText('mapChoice',site?'◆   '+site.name+'   ·   '+Math.round(hypot(site.x-p.x,site.z-p.z))+' m':assignment?'Following objective':'No waypoint selected')
 lastSurvey=-1
}
function surveyChange(direction=0){
 if(!direction){mapMode(!surveyRegion);return}
 const ids=[0,...mapOrder.map(q=>q.i)]
 setSurveyPoint(ids[(ids.indexOf(storyMap.waypoint())+direction+ids.length)%ids.length])
}
function openSurvey(){
 if(state!=='play'||collapse||bearGrip||breachBusy()||!$('help').hidden)return
 state='survey';sanitize();captured=false
 if(document.pointerLockElement)document.exitPointerLock()
 $('view').style.cursor='';$('hud').hidden=true
 $('survey').hidden=false;hideGlass()
 $('mapSheet').showModal()
 $('mapClose').focus({preventScroll:true})
 storyMap.sync()
 $('mapSheet').classList.toggle('occupied',storyMap.active())
 setText('mapTitle',storyMap.active()?'Japan · Field map':'Field map')
 setText('mapPlace',storyMap.area(player.root.position,outpostArea(player.root.position.x,player.root.position.z)||locationName(player.root.position.x,player.root.position.z)||onIsle(player.root.position.x)&&IsleLife.area(player.root.position.x,player.root.position.z)||zoneName||'Jungle basin'))
 setText('mapMini',$('nav').hidden?'Minimap off':'Minimap on')
 mapMode(false);mapListView();survey()
}
function closeSurvey(resume=true){
 if($('mapSheet').open)$('mapSheet').close()
 $('survey').hidden=true
 if(resume&&state==='survey')requestPlay(false)
}
$('mapLocal').onclick=()=>mapMode(false)
$('mapRegion').onclick=()=>mapMode(true)
$('mapClear').onclick=()=>setSurveyPoint(0)
$('mapMini').onclick=()=>{
 $('nav').hidden=!$('nav').hidden
 setText('mapMini',$('nav').hidden?'Minimap off':'Minimap on')
}
$('mapClose').onclick=()=>closeSurvey()
$('mapSheet').oncancel=e=>{e.preventDefault();closeSurvey()}
$('survey').onclick=e=>{
 const r=e.currentTarget.getBoundingClientRect()
 const hit=surveyHits.find(t=>abs(e.clientX-r.left-t.x)<t.w&&abs(e.clientY-r.top-t.y)<t.h)
 if(hit)setSurveyPoint(hit.id)
}
addEventListener('resize',()=>{lastSurvey=-1})
addEventListener('wheel',e=>{
 if(!$('mapSheet').open||!e.deltaY||e.target.closest?.('#mapList'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(surveyRegion!==(e.deltaY>0))mapMode(e.deltaY>0)
},{capture:true,passive:false})
addEventListener('keydown',e=>{
 if(!$('mapSheet').open)return
 e.stopImmediatePropagation()
 if(e.code==='Enter')return
 e.preventDefault()
 const a=actionFor(e.code)
 if(e.code==='Escape'||mapActions.includes(a)){if(!e.repeat)closeSurvey();return}
 if(e.code==='Tab'||e.code==='ArrowUp'||e.code==='ArrowDown'){nudgeMenu(e.shiftKey||e.code==='ArrowUp'?-1:1);return}
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){surveyChange(e.code==='ArrowLeft'?-1:1);return}
 if(e.repeat)return
 if(e.code==='Delete'||e.code==='Backspace')setSurveyPoint(0)
 if(e.code==='Space')surveyChange()
 if(e.code==='PageUp'||e.code==='PageDown'){
  let list=$('mapList'),index=Array.from(list.children).indexOf(document.activeElement)
  let step=max(1,Math.floor(list.clientHeight/list.firstElementChild.offsetHeight)-1)
  list.children[clamp(index+(e.code==='PageUp'?-step:step),0,list.childElementCount-1)]?.focus()
 }
 if(a==='KeyM')toggleSound()
 if(a==='KeyI'&&!placement&&!rolling&&!traversal&&!restingAt){
  closeSurvey(false);state='play';if(heldToken)holsterToken();openInventory()
 }
},true)
function surveyFrame(p,X=515,Z=282){
 let region=surveyRegion,isle=onIsle(p.x),x=region?isle?ISLE.x:0:p.x-clamp(p.x,-9,9),z=region?0:p.z-clamp(p.z-5,-14,14)
 let s=region?isle?min(X/392,Z/376):min(X/194,Z/186):min(X/42,Z/24)
 // Quantize the background tile only. Icons use exact world coordinates.
 let xx=region?isle?ISLE.x:0:24*Math.round(x/24),zz=region?0:24*Math.round(z/24)
 let span=region?max(400,Math.ceil(2*max(X,Z)/s)):max(120,Math.ceil(2*max(X,Z)/s)+28)
 let map=region?surveyIndex:surveyTerrain
 if(!map||map.x!==xx||map.z!==zz||map.span!==span){
  if(!surveyJob||surveyJob.x!==xx||surveyJob.z!==zz||surveyJob.region!==region||surveyJob.span!==span){
   surveyJob={x:xx,z:zz,region,span,advance:bakeMap(xx,zz,true,span,image=>{
    let tile={x:xx,z:zz,span,image}
    if(region)surveyIndex=tile;else surveyTerrain=tile
   })}
  }
  if(surveyJob.advance()){surveyJob=null;map=region?surveyIndex:surveyTerrain}
 }else surveyJob=null
 return {region,x,z,s,map:map||(atlas?{x:chartX,z:chartZ,span:80,image:atlas}:null)}
}
function renderSurvey(c){
 const canvas=c.canvas,rect=canvas.getBoundingClientRect(),w=rect.width||canvas.width,h=rect.height||canvas.height
 if(!w||!h)return
 const ratio=rect.width?min(2,devicePixelRatio||1):1,scale=clamp(min(w/980,h/580),.8,1.65)
 const X=w/(2*scale),Z=h/(2*scale)
 const p=player.root.position,{region,x,z,s,map}=surveyFrame(p,X,Z)
 if(surveyJob&&lastSurvey>=0)return
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 c.setTransform(scale*ratio,0,0,scale*ratio,canvas.width/2,canvas.height/2)
 const location=t=>[(t.x-x)*s,(t.z-z)*s]
 const site=storyMap.current()
 surveyHits=[]
 const clickable=(u,v,a,b,id)=>surveyHits.push({x:(u+X)*scale,y:(v+Z)*scale,w:a*scale,h:b*scale,id})
 const fill=(ink,x,y,w,h)=>{c.fillStyle=ink;c.fillRect(x,y,w,h)}
 const label=(value,x,y,color='#f8f2db',align='center',font='600 17px Barlow,Consolas,sans-serif')=>{
  c.fillStyle=color;c.textAlign=align;c.font=font;c.fillText(value,x,y)
 }
 c.save()

 c.save();c.beginPath();c.rect(-X,-Z,2*X,2*Z);c.clip()
 fill('#234333',-X,-Z,2*X,2*Z)
 if(map)c.drawImage(map.image,(map.x-x-map.span/2)*s,(map.z-z-map.span/2)*s,s*map.span,s*map.span)
 fill('#13211f33',-X,-Z,X*2,Z*2)
 let grid=region?onIsle(p.x)?100:40:5
 for(let u=-X-(X+x*s)%(grid*s);u<=X;u+=grid*s)fill('#ffeebb32',u,-Z,1,Z*2)
 for(let v=-Z-(Z+z*s)%(grid*s);v<=Z;v+=grid*s)fill('#ffeebb32',-X,v,X*2,1)
 if(!onIsle(p.x))for(let t of ditches){
  c.lineCap='round'
  for(let [stroke,w] of [['#201d15',25],['#b99363',19],['#49351d',9]]){
   c.beginPath();c.lineWidth=w*s/13;c.strokeStyle=stroke
   for(let i=-14;i<=14;i+=.25)c.lineTo((cutX(t,i)-x)*s,(i-z)*s)
   c.stroke()
  }
 }
 if(!onIsle(p.x))for(let t of ditches)for(let u of [-5.5,5.5]){
  const px=(cutX(t,u)-x)*s,pz=(u-z)*s
  fill('#d2b581',px-2.19*s,pz-1.48*s,4.38*s,2.96*s)
  for(let j of [-1,1])fill('#392d22',px-2.19*s,pz+j*1.4*s,4.38*s,max(1,.14*s))
 }
 const occupied=[],avoid=(u,v,w,h)=>occupied.push({u,v,w,h})
 function free(u,v,w,h){
  return abs(u)+w<X-3&&abs(v)+h<Z-3&&!occupied.some(a=>abs(a.u-u)<a.w+w+3&&abs(a.v-v)<a.h+h+3)
 }
 function rim(point,r=22){
  let [u,v]=location(point),k=max(1,abs(u)/(X-r),abs(v)/(Z-r))
  return [u/k,v/k,k>1]
 }
 let [px,pz,far]=rim(p)
 avoid(px,pz,19,19)
 if(site){
  let [u,v,edge]=rim(site,35)
  if(!edge&&!site.mission)v-=region?19:30
  avoid(u,v,14,14)
  c.save();c.setLineDash([6,7]);c.beginPath();c.moveTo(px,pz);c.lineTo(u,v)
  c.strokeStyle='#ffcf71cc';c.lineWidth=2;c.stroke();c.restore()
 }
 const labels=[],objective=storyMap.task()
 const focus=objective?rim(objective,28):null
 const paths=drawSquadPaths(c,location)
 if(!region&&paths?.length){
  for(const r of paths){
   const [u,v]=location(r.points[r.via?(r.tag==='B'?4:3):16])
   if(abs(u)>X-15||abs(v)>Z-15)continue
   mapSymbol(c,u,v,r.tag,r.selected?'#72ffda':'#f4e9c4',12)
   avoid(u,v,14,14)
   labels.push([r.name,u,v,18,r.selected])
  }
 }
 for(let [index,t] of storyMap.sites().entries()){
  let [u,v]=location(t)
  if(region&&t!==site&&t.kind!=='village'&&t.kind!=='landmark'){
   c.beginPath();c.arc(u,v,4.3,0,TAU);c.fillStyle='#fcd593';c.fill();c.strokeStyle='#19271f';c.lineWidth=1.4;c.stroke()
   clickable(u,v,12,12,index+1)
   continue
  }
  if(abs(u)>X+54||abs(v)>Z+48)continue
  let b=t.kind&&t.kind!=='landmark'&&t.kind!=='village'
  if(b&&!region){
   fill('#15271ff2',u-48,v-38,96,76)
   c.strokeStyle=t===site?'#ffd16a':'#e3c890';c.lineWidth=2;c.strokeRect(u-48,v-38,96,76)
   fill('#997942',u-13,v+35,26,10)
  }
  let r=region?12:17
  if(abs(u)<X-r&&abs(v)<Z-r&&hypot(px-u,pz-v)>r+13&&(!focus||hypot(u-focus[0],v-focus[1])>r+14)){
   c.fillStyle=t===site?'#ffd16a':t.kind==='landmark'||t.kind==='village'?'#9cf2cd':'#eac789'
   c.strokeStyle='#182816';c.lineWidth=1.7
   c.beginPath();c.arc(u,v,r,0,TAU);c.fill();c.stroke()
   clickable(u,v,r+6,r+6,index+1)
   label(t.tag,u,v+(region?5:6),'#101f18','center',region?'600 14px Barlow,Consolas,sans-serif':'600 18px Barlow,Consolas,sans-serif')
  }
  avoid(u,v,b&&!region?48:r,b&&!region?39:r)
  if(abs(u)<X+5&&abs(v)<Z+5)labels.push([t.name,u,v,region?31:b?60:39,t===site,index+1])
 }
 if(site){
  let [u,v,edge]=rim(site,35)
  if(!edge&&!site.mission)v-=region?22:30
  if(hypot(u-px,v-pz)>21&&!(site.mission&&edge))mapSymbol(c,u,v,site.mission?'★':'◆','#ffd16a',region?10:14)
 }
 if(objective){
  const [u,v,edge]=focus
  if(!site?.mission||edge){
   if(hypot(u-px,v-pz)>22)mapSymbol(c,u,v,'★','#ffcf6d',14)
   avoid(u,v,15,15)
  }
  labels.unshift([objective.name,u,v,edge?34:54,true])
 }
 if(basin?.duo){
  let [u,v]=rim(basinPeer.root.position)
  mapSymbol(c,u,v,basinPeer.hp?'●':'+',basinPeer.hp?'#76efce':'#ff9869',10)
  avoid(u,v,10,10)
 }
 mapTroops(c,p=>{const [u,v]=location(p);return [u,v,abs(u)>X-6||abs(v)>Z-6]},region?4:7,false)
 if(intel>0)for(let a of actors.slice(1))if(a.hp>0){
  let [u,v]=location(a.root.position)
  mapSymbol(c,u,v,'','#ff713d',5);fill('#ff713d',u-3,v-3,6,6)
  avoid(u,v,6,6)
 }
 if(!region){
  for(let v of villages)for(let b of [...v.buildings,...v.plan.sites.filter(s=>s.sign||s.type==='chapel'||s.type==='shrine')]){
   let [u,w]=location(b)
   if(abs(u)<X-13&&abs(w)<Z-12)labels.push([storyMap.active()&&b.tag?storyMap.rename(b):b.name,u,w,0,false])
  }
  for(let o of fieldObjects.values())if(o.type==='fire'){
   let [u,v]=location(o.position)
   if(free(u,v,10,10)){mapSymbol(c,u,v,'▲','#ff9e65',10);avoid(u,v,10,10)}
  }
  for(let o of gear)if(o.g.visible){
   let [u,v]=location(o.g.position)
   if(free(u,v,9,9)){mapSymbol(c,u,v,'✚','#f4ffeb',9);avoid(u,v,9,9)}
  }
  if(!onIsle(p.x))for(let [name,u,v] of [['Stone Gate',-8,1],['Falls',0,-14.5],['Temple Trail',-8.3,18.2]]){
   if(name==='Temple Trail'&&storyMap.active())continue
   if(abs((u-x)*s)<X-48&&abs((v-z)*s)<Z-16)labels.push([name,(u-x)*s,(v-z)*s,0,false])
  }
 }
 labels.sort((a,b)=>Number(b[4])-Number(a[4]))
 for(let [name,u,v,h,selected,id] of labels){
   let text=name.toUpperCase()
   const tight=region&&onIsle(p.x),H=tight?11:14,face='600 '+(tight?14:17)+'px Barlow,Consolas,sans-serif'
   c.font=face
   let w=c.measureText(text).width/2+(tight?7:10),tx=clamp(u,-X+w+5,X-w-5)
   for(let [a,b] of (tight?[[tx,v+h-6],[tx,v-h+6],[tx+w+17,v],[tx-w-17,v],[tx,v+h+18],[tx,v-h-18]]:[[tx,v+h],[tx,v-h],[tx,v+h+34],[tx,v-h-34],[tx+w+53,v],[tx-w-53,v]])){
    if(!free(a,b,w,H))continue
    fill(selected?'#f9c971':'#101f1dee',a-w,b-H,2*w,2*H)
    label(text,a,b+(tight?5:6),selected?'#132419':'#fff2d6','center',face)
    if(id)clickable(a,b,w,H,id)
    avoid(a,b,w,H);break
   }
  }
 c.save();c.translate(px,pz);c.rotate(-yaw)
 c.fillStyle=far?'#f0b75a':'#fff9d9';c.strokeStyle='#172427';c.lineWidth=3
 c.beginPath();c.moveTo(0,-19);c.lineTo(13,12);c.lineTo(0,6);c.lineTo(-13,12);c.closePath();c.fill();c.stroke();c.restore()
 c.restore()
 c.restore()
 const meters=region?(s*scale<1.1?100:50):10
 $('mapScale').style.width=max(48,meters*s*scale)+'px'
 setText('mapScale',meters+' M')
 const east=onIsle(p.x)?p.x-ISLE.x:p.x
 setText('mapCoords',Math.round(abs(east))+' M '+(east<0?'W':'E')+'   ·   '+Math.round(abs(p.z))+' M '+(p.z<0?'N':'S')+(far?'  /  OUTSIDE REGION':''))
}
function drawCompass(c,angle){
 c.clearRect(0,0,780,104);c.save()
 c.textAlign='center';c.textBaseline='middle'
 const deg=-angle*180/PI,start=Math.floor(deg/5)*5
 for(let i=start-55;i<=start+55;i+=5){
  let x=390+(i-deg)*8,t=((i%360)+360)%360
  c.globalAlpha=clamp((387-abs(x-390))/65)
  c.fillStyle=t%45?'#d1ded4':'#fff7d8'
  c.fillRect(Math.round(x)-1,12,2,t%15?10:18)
  if(t%15)continue
  let card=t%45===0,label=card?['N','NE','E','SE','S','SW','W','NW'][t/45]:String(t)
  c.font=card?'35px Barlow':'600 23px Consolas,monospace'
  c.shadowColor='#020b06';c.shadowBlur=4;c.shadowOffsetY=3
  c.lineWidth=4;c.strokeStyle='#071610';c.strokeText(label,x,61)
  c.fillStyle=card?'#fffde9':'#f6f6ec';c.fillText(label,x,61)
  c.shadowBlur=c.shadowOffsetY=0
 }
 c.globalAlpha=1;c.fillStyle='#ffca6a';c.beginPath();c.moveTo(378,0);c.lineTo(402,0);c.lineTo(390,25);c.fill()
 if(typeof fieldDisplay!=='undefined'&&player){
  const [danger,ally,route]=fieldDisplay.palette()
  function marker(p,glyph,ink,row){
   const a=fieldDisplay.direction(p),delta=Math.atan2(sin(a),cos(a))*180/PI
   const x=clamp(390+delta*8,18,762)
   c.fillStyle=ink;c.font='bold 23px Arial';c.lineWidth=5;c.strokeStyle='#041914'
   const symbol=abs(delta)>46?(delta<0?'◀':'▶'):glyph
   if(glyph==='!'){c.fillStyle=ink;c.beginPath();c.arc(x,row,14,0,TAU);c.fill();c.fillStyle='#061b16';c.font='bold 25px Arial';c.fillText(symbol,x,row+1);return}
   c.strokeText(symbol,x,row);c.fillText(symbol,x,row)
  }
  let site=storyMap.current()
  if(site)marker(site,site.mission?'★':'◆',route,90)
  const objective=storyMap.task()
  if(objective&&!site?.mission)marker(objective,'★',route,90)
  if(basin?.duo)marker(basinPeer.root.position,basinPeer.hp?'●':'+',ally,90)
  for(const p of fieldDisplay.pings.values())marker(p,'!',danger,14)
 }
 c.restore()
}
