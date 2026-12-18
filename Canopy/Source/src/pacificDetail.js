// Campaign furnishing is batched by room. Keep the sandbox's original
// furniture, seat, pickup and doorway coordinates untouched.
const PacificDetail=(()=>{
 let root,light,time=0
 const areas=[],flames=[],stats={rooms:0,bunks:0,crossings:0,instances:0,draws:0}
 function build(parent){
  if(root)return
  root=group(parent);root.name='Pacific interiors and earthworks'
  const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,9),oval=new T.SphereGeometry(1,10,7)
  const card=new T.PlaneGeometry(),lathe=p=>new T.LatheGeometry(p.map(v=>new T.Vector2(...v)),18)
  const cup=lathe([[0,0],[.026,0],[.031,.009],[.044,.067],[.039,.067],[.032,.02],[0,.016]])
  const kettle=lathe([[0,0],[.118,0],[.169,.054],[.174,.181],[.181,.19],[.168,.204],[.12,.221],[0,.229]])
  const paper=(fn)=>std(0xffedc3,{map:canvasTex(512,384,(c,w,h)=>{
   c.fillStyle='#d7c59e';c.fillRect(0,0,w,h);fn(c,w,h)
   for(let j=0;j<2600;j++){c.fillStyle=j%2?'#50260819':'#fff8db1c';c.fillRect(rand(0,w),rand(0,h),rand(1,5),2)}
  })})
  const chart=paper((c,w,h)=>{
   for(let i=0;i<20;i++){
    c.fillStyle='#7151344d';c.fillRect(i*30,0,1,h);c.fillRect(0,i*30,w,1)
   }
   for(let i=0;i<12;i++){
    const x=rand(0,w),y=rand(0,h)
    c.strokeStyle='#5867458f';c.lineWidth=1.3
    for(let r=6;r<70;r+=6){
     c.beginPath()
     for(let a=0;a<=TAU+.08;a+=.07){
      const d=r*(1+.18*cos(a*4+i)+.09*sin(a*7))
      c.lineTo(x+d*cos(a),y+d*.71*sin(a))
     }
     c.stroke()
    }
   }
   c.lineWidth=13;c.strokeStyle='#45665c';c.beginPath();c.moveTo(219,0)
   c.bezierCurveTo(355,116,60,273,287,h);c.stroke()
   c.strokeStyle='#922e20';c.lineWidth=3;c.setLineDash([8,4]);c.beginPath();c.moveTo(48,261)
   c.bezierCurveTo(92,316,336,68,409,138);c.stroke()
   c.fillStyle='#362b21';c.font='bold 21px serif';c.fillText('地形図',21,31)
   c.strokeRect(14,12,w-28,h-24)
  })
  const letter=paper(c=>{
   for(let j=0;j<11;j++)for(let v=0;v<12;v++){
    if(v>9&&j%3===1)continue
    for(let m=0;m<8;m++){
     let x=rand(40,60)+j*41,y=rand(28,44)+v*27
     c.strokeStyle='#271b11c0';c.lineWidth=1.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+rand(-8,9),y+rand(-7,9));c.stroke()
    }
   }
   c.strokeStyle='#992712';c.lineWidth=6;c.strokeRect(46,309,40,42)
  })
  const photo=paper(c=>{
   c.fillStyle='#b5a98a';c.fillRect(22,22,468,340)
   for(let j=0;j<3;j++){
    c.fillStyle=['#837860','#514734','#302b20'][j]
    for(let i=22;i<490;i++){
     const y=205+j*46+43*sin(i*.019+j*2)+19*cos(i*.047)+rand(-8,8)
     c.fillRect(i,y,1.5,362-y)
    }
   }
   c.fillStyle='#e3d6af';c.beginPath();c.arc(195,92,39,0,TAU);c.fill()
  })
  const weave=maps.hessian_380_diff_1k,grain=maps.weathered_planks_diff_1k
  const cloth=std(0xe2d19e,{map:weave,roughness:.95}),reed=std(0xb6a154,{map:grain,roughness:.72})
  const tea=std(0x392211,{roughness:.15}),china=std(0xacc3bc,{roughness:.26})
  const earth=std(0x54462e,{map:weave}),leaf=std(0x5d733a,{map:weave}),rootMat=std(0x70543a,{map:grain})
  const wet=std(0x362819,{roughness:.079,metalness:.08,transparent:true,opacity:.73})
  const puddle=new T.CircleGeometry(1,44,0,TAU)
  const surface=puddle.attributes.position
  for(let k=1;k<surface.count;k++){
   const a=TAU*(k-1)/44,r=1+.192*sin(a*3)+.114*cos(a*7)+.073*sin(a*11)
   surface.setXYZ(k,r*cos(a),r*sin(a),0)
  }
  puddle.rotateX(-PI/2)
  const sack=lathe([[0,-.132],[.125,-.132],[.16,-.104],[.18,-.036],[.179,.048],[.142,.119],[.05,.158],[.027,.177],[.054,.217],[.036,.221],[0,.19]])
  const bag=sack.attributes.position
  for(let i=0;i<bag.count;i++){
   const x=bag.getX(i),z=bag.getZ(i),y=bag.getY(i)
   bag.setXYZ(i,x+.006*sin(z*59+x*26)+.034*y,y+.015*sin(32*x+z*15),z+.016*sin(x*69)+y*.21)
  }
  sack.computeVertexNormals()
  const glowMat=std(0xffd398,{emissive:0xff9e39,emissiveIntensity:1.8})
  const net=std(0xffeec6,{map:weave,transparent:true,opacity:.265,depthWrite:false,side:T.DoubleSide})
  const drape=new T.PlaneGeometry(1,1,40,8)
  const pos=drape.attributes.position
  for(let i=0;i<pos.count;i++){
   let x=pos.getX(i),y=pos.getY(i)
   pos.setXYZ(i,x,y-.116*cos(x*PI)*(.53-y),(.042+.024*(.5-y))*sin(x*52))
  }
  drape.computeVertexNormals()
  const tunic=new T.CylinderGeometry(.82,1,1,32,8)
  const q=tunic.attributes.position
  for(let i=0;i<q.count;i++){
   const x=q.getX(i),y=q.getY(i),z=q.getZ(i)
   q.setXYZ(i,x*(.96+.17*sin(6*y)),y+.026*cos(8*x),z*(.75+.13*cos(10*x+y)))
  }
  tunic.computeVertexNormals()
  let batches
  function start(name,x,y,z,reach){
   let g=group(root,x,y,z);g.name=name;g.visible=false
   batches=new Map();areas.push({g,reach})
  }
  function put(geo,mat,x,y,z,w,h,d,rot=0){
   const key=geo.id+'-'+mat.id
   if(!batches.has(key))batches.set(key,{geo,mat,items:[]})
   const obj=new T.Object3D();obj.position.set(x,y,z);obj.scale.set(w,h,d)
   obj.rotation.y=rot;batches.get(key).items.push(obj)
   return obj
  }
  function finish(){
   const g=areas.at(-1).g
   for(let {geo,mat,items} of batches.values()){
    const obj=new T.InstancedMesh(geo,mat,items.length)
    items.forEach((item,i)=>{item.updateMatrix();obj.setMatrixAt(i,item.matrix)})
    obj.receiveShadow=true;obj.computeBoundingSphere();g.add(obj)
    stats.instances+=items.length;stats.draws++
   }
  }
  const block=(...p)=>put(cube,...p),ball=(...p)=>put(oval,...p)
  function rod(mat,a,b,r){
   let v=new V(...a),d=new V(...b).sub(v)
   const o=put(pole,mat,...v.addScaledVector(d,.5).toArray(),r,d.length(),r)
   o.quaternion.setFromUnitVectors(upAxis,d.normalize())
  }
  function scroll(x,y,z,w){
   put(card,chart,x,y,z,w,w*.69,1)
   for(let s of [-1,1])rod(splitWood,[x-w*.54,y+s*w*.346,z],[x+w*.54,y+s*w*.346,z],.023)
  }
  function writing(x,y,z){
   for(let j=0;j<3;j++)put(card,j===2?photo:letter,x+j*.053,y+.003+.001*j,z+j*.046,.234,.171,1).rotation.set(-PI/2,0,.27*j-.21)
   put(cup,china,x+.221,y,z-.059,1,1,1)
   put(pole,tea,x+.221,y+.053,z-.059,.036,.004,.036)
   rod(splitWood,[x-.137,y+.012,z-.105],[x-.058,y+.019,z+.132],.005)
  }
  function canopy(x,z){
   stats.bunks++
   for(let side of [-1,1]){
    const dx=x+side*.464
    rod(reed,[dx,2.17,z-1.06],[dx,2.17,z+1.07],.023)
    for(let k of [-1,1])rod(burlap,[dx,2.17,z+k*.97],[dx,2.67,z+k*.97],.007)
    put(drape,net,dx,1.99,z,2.08,.36,1,PI/2)
    for(let k of [-1,1]){
     put(drape,net,dx,1.438,z+k*.887,.33,1.45,.74,PI/2)
     rod(reed,[dx,1.25,z+k*.74],[dx,1.25,z+k*1.04],.021)
    }
   }
   put(drape,net,x,2.159,z,.96,2.1,1).rotation.x=-PI/2
   put(drape,net,x,1.43,z-1.02,.95,1.38,1)
  }
  function coat(x,z){
   block(lumber,x,2.086,z,.98,.081,.079)
   for(let dx of [-.31,0,.31])rod(blackMetal,[x+dx,2.08,z],[x+dx,2.11,z+.155],.018)
   const clothMat=rand(0,1)<.5?canvasCloth:burlap
   put(tunic,clothMat,x,1.602,z+.126,.23,.736,.115)
   for(let side of [-1,1]){
    const h=x+side*.251
    put(tunic,clothMat,h,1.683,z+.13,.092,.57,.095).rotation.z=side*.29
    block(clothMat,x+.105*side,1.73,z+.194,.12,.104,.032)
    block(canvasCloth,x+.048*side,1.937,z+.19,.077,.155,.061).rotation.z=-side*.55
    rod(splitWood,[x,2.115,z+.125],[h,1.923,z+.125],.014)
   }
   for(let j=0;j<5;j++)ball(blackMetal,x,1.823-j*.127,z+.216,.011,.011,.006)
  }
  function shelf(x,z){
   block(splitWood,x,1.21,z+.162,.822,.066,.323)
   for(let s of [-1,1]){
    rod(lumber,[x+s*.34,.966,z+.025],[x+s*.34,1.198,z+.276],.029)
    put(cup,china,x+s*.246,1.245,z+.208,1,1,1)
    put(pole,cloth,x+s*.247,1.407,z+.087,.031,.32,.031)
    ball(glowMat,x+s*.247,1.59,z+.087,.011,.034,.011)
    block(lumber,x+s*.167,1.525,z+.1,.434,.068,.312).rotation.z=-s*.27
   }
   block(lumber,x,1.397,z+.086,.29,.304,.055)
   put(card,photo,x,1.362,z+.121,.251,.188,1)
  }
  for(let c of [...camps,...remoteBuildings.filter(b=>!b.lodge)]){
   let station=c.kind==='station',cell=c.kind==='cells',cabin=c.kind==='cabin',s=c.tag==='11'?1:-1
   let minor=c.variant!=null
   start('Interior '+c.tag,c.x,c.h,c.z,17)
   stats.rooms++
   let wall=station?-2.768:minor?-2.817:-2.827
   if(cell){
    for(let k of [-1,1]){
     put(card,letter,k*.623,1.47,wall,.296,.206,1)
     block(cloth,k*1.973,.017,-1.688,.796,.032,1.81)
     put(cup,china,k*1.966,.034,-2.426,1.22,1.22,1.22)
    }
    writing(-2.266,.865,2.367)
    coat(1.073,wall)
   }else{
    const bed=station?-s*2.77:2.935
    if(cabin||station||['home','shelter'].includes(c.kind))canopy(bed,minor?-1.53:station?-1.45:-1.44)
    if(cabin||station){
     coat(station?-s*1.558:1.434,wall)
     shelf(station?0:2.17,wall)
     if(cabin)scroll(-.45,1.864,wall,2.44)
     writing(station?s*1.151:-.999,station?.873:.865,station?-2.37:-2.613)
    }else{
     if(c.kind==='home')shelf(-2.538,wall)
     else scroll(-1.758,1.804,wall,1.96)
     coat(.735,wall);writing(-2.43,.854,-2.139)
     put(kettle,blackMetal,-1.596,.855,-2.43,1,1,1)
     put(pole,splitWood,-1.596,1.091,-2.43,.041,.033,.041)
    }
   }
   for(let j=0;j<8;j++){
    let x=(j%2?-.139:.139)+.137*sin(j*.9),z=2.888-j*.285
    ball(earth,x,.004,z,.053,.003,.1,rand(-.15,.22))
    ball(earth,x,.004,z+.112,.051,.003,.046)
   }
   finish()
  }
  for(let t of ditches){
   start(t.name+' • covered stores',t.x,0,0,35)
   const X=z=>cutX(t,z)-t.x,Y=z=>trenchFloor(z)+.096
   function bamboo(a,b,r){
    rod(reed,a,b,r)
    let v=new V(...a),d=new V(...b).sub(v),n=Math.ceil(d.length()/.59)
    for(let j=1;j<n;j++){
     let p=v.clone().addScaledVector(d,j/n)
     rod(rootMat,p.toArray(),p.addScaledVector(d,.014/d.length()).toArray(),r*1.09)
    }
   }
   for(let k of [-1,1]){
    const mid=k*5.5;stats.crossings++
    for(let side of [-1,1]){
     let z=mid+side*1.43
     const x=X(mid),y=trenchRim(mid)+1.04
     bamboo([x-1.954,y,z],[x+1.954,y,z],.054)
     for(let j of [-1,0,1])for(let v of [-1,0,1])
      rod(burlap,[x+j*1.8+v*.033,y-.074,z],[x+j*1.8+v*.033,y+.063,z],.042)
    }
    for(let j=0;j<18;j++){
     let z=mid-1.4+j*.165,y=trenchRim(z)-.078
     rod(lumber,[X(z)-1.21,y,z],[X(z)+1.21,y,z],.084)
    }
    for(let end of [-1,1]){
     let z=mid+end*1.27,x=X(z)
     for(let side of [-1,1])rod(splitWood,[x+side*.967,Y(z),z],[x+side*.967,Y(z)+1.73,z],.091)
    }
    // The narrow central route stays open under both spans.
    const z=mid,x=X(z)+k*.796,y=Y(z),yaw=Math.atan((X(z+.5)-X(z-.5)))
    for(let j=0;j<2;j++){
     let h=y+.173+j*.358
     block(lumber,x,h,z,.376,.342,.702,yaw)
     for(let s of [-1,1]){
      block(splitWood,x-k*.195*cos(yaw)-s*.254*sin(yaw),h,z+k*.195*sin(yaw)-s*.254*cos(yaw),.034,.337,.078,yaw)
      block(blackMetal,x,h+s*.134,z,.39,.025,.714,yaw)
     }
    }
    for(let s of [-1,1]){
     const u=x+s*.151*sin(yaw),v=z+s*.151*cos(yaw)
     put(sack,s===1?burlap:cloth,u,y+.851,v,.9,1,.814,yaw)
     put(pole,rootMat,u,y+1.028,v+.029,.041,.026,.041)
    }
    TheatreWorld.box(t.x+x,y+.51,z,.46,1.028,.749,yaw)
    const a=X(z)-k*.935
    rod(blackMetal,[a,y+1.691,z],[a,y+1.342,z],.009)
    for(let u of [1.10,1.338])put(pole,blackMetal,a,y+u,z,.129,.037,.129)
    put(pole,glowMat,a,y+1.218,z,.094,.225,.094)
    for(let j=0;j<6;j++)rod(blackMetal,[a+.103*sin(j*PI/3),y+1.10,z+.103*cos(j*PI/3)],[a+.103*sin(j*PI/3),y+1.338,z+.103*cos(j*PI/3)],.007)
    flames.push(new V(t.x+a,y+1.21,z))
   }
   for(let j=-10;j<10;j++)for(let side of [-1,1]){
    let z=j+.51,x=X(z)+side*1.095
    for(let h of [.25,.78,1.277]){
     let lo=z-.519,hi=z+.519
     bamboo([X(lo)+side*1.102,Y(lo)+h,lo],[X(hi)+side*1.102,Y(hi)+h,hi],.054)
    }
    if(onSpan(z))continue
    for(let i=0;i<3;i++){
     let u=z+rand(-.39,.39),v=X(u)+side*1.025,start=trenchRim(u)+.059
     let drop=rand(.22,.91)
     rod(rootMat,[v,start,u],[v-side*.096,start-drop*.59,u+.076],.019)
     rod(rootMat,[v-side*.096,start-drop*.59,u+.076],[v-side*.062,start-drop,u+.047],.011)
     for(let n=0;n<5;n++)ball(leaf,v-side*.118,start-drop*n*.158,u+.086*(n%2?1:-1),.029,.091,.054).rotation.z=side*.69
    }
   }
   for(let j=0;j<27;j++){
    const z=-10+j*.782,x=X(z)+.57*sin(j*8)
    put(puddle,wet,x,Y(z)+.005,z,rand(.105,.257),1,.108,j*.719)
    for(let i=0;i<4;i++)ball(earth,x+rand(-.14,.14),Y(z)+.002,z+rand(-.107,.107),.044,.004,.043)
   }
   finish()
  }
  light=new T.PointLight(0xffa256,0,4,1.67);root.add(light)
 }
 function frame(dt){
  time+=dt
  let p=camera.position
  for(let {g,reach} of areas)g.visible=p.distanceToSquared(g.position)<reach*reach
  let nearest=null,d=64
  for(let v of flames){let gap=p.distanceToSquared(v);if(gap<d){d=gap;nearest=v}}
  light.intensity=nearest?(3.71+.16*sin(time*7)+.078*sin(time*19))*smooth((64-d)/28):0
  if(nearest)light.position.copy(nearest)
 }
 return {build,frame,show(on){if(root)root.visible=on},stats}
})()
