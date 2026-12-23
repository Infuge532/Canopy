// Campaign exterior kit. No mesh, collider, material or timer leaks into Free Roam.
const Occupation=(()=>{
 const signs=['立入禁止','弾薬庫','司令部','捕虜収容所','危険','火気厳禁','食料庫','第三中隊']
 const labels={'01':2,'02':3,'03':1,'04':3,'07':7,'08':2,'09':6,'10':4,'11':7,'12':5}
 const swaps=[],sites=[],decor=new Map(),paint=[]
 let wood,reed,tile,light,cloth,ironDark,flag,straw
 function plaque(text){
  const map=canvasTex(768,208,(p,w,h)=>{
   p.fillStyle='#a68052';p.fillRect(0,0,w,h)
   p.globalAlpha=.59;p.drawImage(maps.weathered_planks_diff_1k.image,0,0,w,h);p.globalAlpha=1
   let fade=p.createLinearGradient(0,0,0,h)
   fade.addColorStop(0,'#100d09b5');fade.addColorStop(.3,'#17130855');fade.addColorStop(1,'#17130ae3')
   p.fillStyle=fade;p.fillRect(0,0,w,h)
   p.font='900 137px "Yu Mincho","Hiragino Mincho ProN","Yu Gothic","MS Gothic",serif'
   p.textAlign='center';p.textBaseline='middle';p.fillStyle='#ffe5ab'
   const step=min(166,664/text.length)
   ;[...text].forEach((c,i)=>{
    p.save();p.translate(w/2+(i-(text.length-1)/2)*step,h*.53+sin(i*11)*3)
    p.rotate(.021*sin(87+i*2));p.transform(1,0,-.056,1,0,0);p.fillText(c,0,0,step*.96);p.restore()
   })
   for(let i=0;i<1270;i++){p.fillStyle=i%2?'#59412567':'#cfaa741d';p.fillRect((i*53.19)%w,(i*i*2.91)%h,2+7*sin(i*.754)**2,1.9)}
   p.fillStyle='#21190e'
   for(let x of [24,w-24])for(let y of [23,h-23]){p.beginPath();p.arc(x,y,6,0,TAU);p.fill()}
  })
  let m=std(0xfff8ea,{map,emissiveMap:map,emissive:0x70604a,roughness:.87})
  m.name=text
  return m
 }
 function kit(){
  const g=new T.Group(),pieces=new Map()
  function add(m,v){if(!pieces.has(m))pieces.set(m,[]);pieces.get(m).push(v)}
  function beam(m,x,y,z,w,h,d,roll=0,a=0){
   let v=new T.BoxGeometry(w,h,d).rotateZ(roll).rotateY(a).translate(x,y,z)
   let uv=v.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/1.7,uv.getY(i)*(i>=8&&i<16?d:h)/1.7)
   add(m,v)
  }
  function post(m,x,y,z,a,b,c,r){
   let v=[];line(v,new V(x,y,z),new V(a,b,c),r,r*.978,8);add(m,v[0])
  }
  function lamp(x,y,z){
   post(ironDark,x,y+.18,z,x,y+.48,z,.014)
   add(light,new T.SphereGeometry(.15,14,12).scale(1,1.44,1).translate(x,y,z))
   for(let i=-3;i<=3;i++)add(ironDark,new T.TorusGeometry(.151-i*i*.006,i%3?.004:.015,4,14).rotateX(PI/2).translate(x,y+i*.055,z))
   let glowSprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff742b,opacity:.52,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
   glowSprite.scale.setScalar(1.13);glowSprite.position.set(x,y,z+.146);g.add(glowSprite)
  }
  function banner(x,y,z){
   post(reed,x,y-.19,z,x,y+1.37,z,.036)
   let v=new T.PlaneGeometry(.98,.62,13,6),p=v.attributes.position
   for(let i=0;i<p.count;i++){
    let t=p.getX(i)+.49
    p.setXYZ(i,t,p.getY(i)-.115*t,.084*sin(t*11+p.getY(i))*(.25+t))
   }
   add(flag,v.translate(x,y+.97,z))
  }
  function finish(){
   for(let [m,parts] of pieces){
    let o=mesh(g,merge(parts),m)
    o.receiveShadow=m!==light;o.castShadow=m!==light
   }
   return g
  }
  return {g,beam,post,lamp,banner,finish}
 }
 function house(type){
  const {beam,post,lamp,banner,finish}=kit()
  let rough=type==='store'||type==='shelter',cell=type==='cells'
  let roof=rough?straw:tile
  // Retain window and door clearances. Each ridge runs front to back.
  for(let s of [-1,1]){
   beam(roof,s*2.23,3.737,.55,4.79,.147,8.26,-s*.315)
   for(let k=-17;k<=17;k++){
    let z=.55+.239*k
    post(roof,0,4.539,z,s*4.43,3.099,z,rough?.061:.092)
    if(!rough)post(tile,s*4.43,3.099,z,s*4.59,3.127,z,.089)
   }
   for(let off of [-3.49,4.599]){
    beam(wood,2.23*s,3.59,off,4.79,.223,.166,-s*.315)
    for(let k=1;k<=8;k++)beam(wood,s*k*.48,4.28-k*.156,off,.104,.18,.49)
   }
   for(let i=0;i<5;i++){
    let x=s*(.9+i*.692)
    beam(wood,x,-.37,3.85,.134,.82,.17)
    beam(reed,x,2.683,3.89,.091,.56,.137)
   }
   for(let j=0;j<9;j++)beam(wood,s*3.91,1.38,-2.83+j*.704,.097,2.847,.081)
   for(let j=0;j<5;j++)beam(wood,s*3.57,1.37+j*.323,3.906,.245,.057,.247)
   beam(wood,s*3.57,1.454,3.96,.197,2.914,.194)
   beam(wood,3.91*s,2.815,.49,.168,.25,7.31)
   beam(wood,s*3.59,2.878,4.04,1.24,.148,.177)
   if(cell)for(let i=0;i<6;i++)beam(wood,s*(3.108+i*.138),1.411,3.149,.131,2.782,.049)
   lamp(s*2.34,2.003,4.11)
  }
  for(let j=0;j<11;j++)beam(wood,0,2.91+.139*j,4.431,8.6-j*.801,.135,.16)
  for(let i=0;i<=20;i++)beam(wood,0,.012,3.137+i*.051,7.84,.029,.049)
  beam(wood,0,2.761,4.055,8.292,.169,.198)
  beam(wood,0,-.121,4.129,7.86,.21,.154)
  post(tile,0,4.612,-3.764,0,4.612,4.865,.147)
  for(let z of [-3.733,4.84])post(tile,0,4.53,z,0,4.94,z,.117)
  banner(-3.7,3.349,3.38)
  return finish()
 }
 function portal(){
  let {beam,post,lamp,finish}=kit()
  for(let s of [-1,1]){
   post(wood,s*2.4,-1,0,s*2.4,3.4,0,.153)
   for(let j=0;j<10;j++)post(reed,s*(2.5+j*.132),-.64,0,s*(2.5+j*.132),1.74+.069*sin(j*53),0,.061)
   for(let y of [.49,1.34])beam(wood,s*3.09,y,0,1.42,.088,.17)
   beam(wood,s*2.4,2.81,0,1.01,.127,.54)
   lamp(s*2.06,2.353,.13)
  }
  beam(wood,0,3.24,0,6.33,.239,.31)
  beam(tile,0,3.433,0,6.6,.15,.512)
  beam(wood,0,2.695,0,5.46,.19,.18)
  return finish()
 }
 function tent(){
  let {beam,post,lamp,finish}=kit()
  for(let s of [-1,1]){
   beam(cloth,s*.953,2.008,0,2.21,.035,4.3,-s*.487)
   beam(cloth,s*1.91,.33,0,.035,2.38,4.048)
   for(let z of [-1.98,0,1.98])post(reed,s*1.91,-.82,z,s*1.91,1.57,z,.056)
   for(let k=0;k<7;k++)beam(wood,s*1.32,.26,1.36-k*.26,.73,.16,.25)
   beam(straw,s*1.32,.369,.57,.74,.121,1.93)
  }
  for(let x of [-1.58,-1.07,1.07,1.58])for(let z of [-.3,.55,1.41])
   post(wood,x,-1.52,z,x,.282,z,.052)
  for(let x of [-1.32,1.32]){
   beam(cloth,x,.489,-.113,.65,.131,.328)
   beam(cloth,x,.454,1.04,.768,.066,.725)
   for(let k=0;k<3;k++)beam(wood,x,.485,1.26+k*.042,.772,.009,.019)
  }
  for(let z of [-1.98,1.98])post(wood,0,-.86,z,0,2.55,z,.067)
  post(wood,0,2.442,-2.22,0,2.442,2.22,.057)
  lamp(0,2,-2.2)
  return finish()
 }
 function build(root){
  wood=surface('weathered_planks',0x825b40);tile=surface('rusty_corrugated_iron',0x464a48,.49)
  ironDark=surface('rusty_corrugated_iron',0x28201a);reed=surface('wooden_rough_planks',0xad9859)
  straw=surface('hessian_380',0x907854);cloth=surface('hessian_380',0x88845e)
  light=flat(0xffffff);light.color.setRGB(5.9,1.026,.087)
  flag=std(0xffffff,{name:'Occupation flag',side:T.DoubleSide,map:canvasTex(288,184,(p,w,h)=>{
    p.fillStyle='#e2d9be';p.fillRect(0,0,w,h);p.fillStyle='#982824';p.beginPath();p.arc(w/2,h/2,h*.292,0,TAU);p.fill()
  })})
  paint.push(...signs.map(plaque))
  function put(key,make,x,y,z){
   if(!decor.has(key))decor.set(key,make())
   const g=decor.get(key).clone()
   g.position.set(x,y,z);g.name='Occupation / '+key
   root.add(g);sites.push(g)
   return g
  }
  for(let c of [...camps,...remoteBuildings.filter(b=>!b.lodge)]){
   let {x,z,h,kind,tag}=c
   const host=c.group||forts.find(f=>abs(f.position.x-x)<.01&&abs(f.position.z-z)<.01&&!f.userData.dynamic)
   let label=labels[tag]??(kind==='store'?6:kind==='office'?2:7)
   if(host)host.traverse(o=>{
    let m=o.material,board=m?.userData?.placard
    if(!board&&!(c.group&&m?.map?.image?.width===384&&m.map.image.height===112))return
    let role=board&&board.w<1.2?(kind==='cells'?0:5):label
    swaps.push([o,m,paint[role]])
   })
   put(kind,()=>house(kind),x,h,z)
   if(['01','03','09'].includes(tag)){
    let y=solidY(x,z+5.15)
    put('gate',portal,x,y,z+5.15)
    for(let s of [-1,1])TheatreWorld.box(x+s*3.09,y+.73,z+5.15,1.58,2.11,.29)
   }
  }
  // Surveyed sites stay identical after players fell trees or stream an
  // adjacent region at different times. Ground height follows the local mesh.
  for(let [x,z,key] of [[-17.17761,-23.71705,'tower'],[19.90234,-24.67309,'tower'],
   [34.57098,25.31325,'tent'],[-37.25698,-23.19993,'tent']]){
   let y=skinY(x,z)
   if(key==='tent'){
    for(let s of [-2,0,2])for(let j of [-2,0,2])y=max(y,skinY(x+s,z+j))
    y-=.065
   }
   put(key,key==='tower'?makeJungleLookout:tent,x,y,z)
   if(key==='tower'){
    TheatreWorld.box(x,y+2.17,z,2.97,5.11,3.18)
    for(let s of [-1,1])TheatreWorld.box(x+s*2.62,y+1.12,z+2.97,.155,3.15,.155)
   }else{
    for(let s of [-1,1]){
     TheatreWorld.box(x+s*1.91,y+.62,z,.12,1.92,4.09)
     TheatreWorld.box(x,y+1.06,z+s*1.98,.131,3.06,.131)
     TheatreWorld.box(x+s*1.32,y+.22,z+.57,.74,.46,1.93)
    }
   }
  }
 }
 function show(on){for(let [o,m,s] of swaps)o.material=on?s:m}
 function frame(){let range=[36,49,63][prefs.detail]
  for(let g of sites)g.visible=g.position.distanceToSquared(camera.position)<range*range}
 return {build,show,frame,sites,swaps}
})()
