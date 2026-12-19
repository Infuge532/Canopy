// The Story cast uses the licensed Residents.blend heads, including the
// fitted jaw, oral cavity, lashes and eye shells. Expression tracks come from
// the original 60 Hz Blender performances. No second skeleton or animation mixer.
const Portraits=(()=>{
 const bank=new Map(),instances=new WeakMap()
 const identities=[9,3,7,5,1,4,0,2,6,8],styles=new WeakMap()
 const roles={jackson:7,hayes:9,miller:3,sergeant:9,elias:5}
 function prepare(){
  if(villagers.length!==10)throw Error('Resident portrait library is not ready')
  return true
 }
 // Millimetres of lateral jaw flare, chin projection, cheek fullness,
 // nose bridge projection and nostril width on each Blender base.
 const planes=[
  [ 2, -1, 2, 1, 2],[-1, 2,-1, 5,-1],[0, 4, 3,-1, 2],
  [ 4,  3, 1, 3, 3],[ 2, 1,-2, 2, 1],[1,-1, 2, 3,-2],
  [ 2,  4, 1, 2, 1],[ 5, 6, 3, 4, 2],[1, 2, 1, 1, 3],[2, 4,-3, 4, 0]
 ]
 function sculpt(pos,i,index){
  const [jaw,chin,cheek,bridge,wing]=planes[index]
  const u=pos.getX(i)*1000,x=abs(u),y=pos.getY(i)*1000-1600,z=pos.getZ(i)*1000
  const side=Math.sign(u),front=smooth((z-5)/49)
  const fall=(cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2))
  const low=fall(47,-66,29,31)*front,tip=fall(0,-87,22,16)*front
  const flesh=fall(45,-17,22,19)*front
  const crest=fall(12,-19,8,10)*front,projection=fall(0,-8,11,21)*front
  const slope=fall(66,41,15,27)*front
  const eye=1-smooth((y-0)/5)*smooth((23-y)/6)*smooth((x-8)/5)
  const neck=1-smooth((y+130)/43)
  const pad=neck*(.20+.2*smooth((-y-108)/37))
  const duct=fall(24,11,5,2.8)*front
  const dx=-duct*1.13+(jaw*low+.45*cheek*flesh+wing*crest-1.4*slope)*eye
  const dy=(-2.7*tip-.26*jaw*low+.83*side*flesh)*eye
  const dz=-duct*.49+(chin*tip+cheek*flesh+bridge*projection+.98*side*low+1.24*crest)*eye
  pos.setXYZ(i,(u*(1+pad)+side*dx)*.001,(y+1600+dy-.9*max(-y-109,0))*.001,(z*(1+.69*pad)+dz+4*neck)*.001)
 }
 function browSurface(g){
  const geo=g.clone(),p=geo.attributes.position
  for(let j=0;j<p.count;j++){
   const x=abs(p.getX(j)),c=1.6295-.13*abs(x-.037)
   p.setY(j,c+(p.getY(j)-c)*1.19-.0006)
   p.setZ(j,p.getZ(j)+.00038)
  }
  return geo
 }
 // A single batch of tapered whiskers follows each of the four lower-face
 // controls. Barycentric roots keep the follicles on the deformed skin.
 const bristles=new WeakMap()
 function whiskers(profile,skin){
  if(bristles.has(profile))return new T.Mesh(...bristles.get(profile))
  const face=profile.face,full=face.beard==='full',short=face.beard==='stubble'
  const g=skin.geometry,{position,normal,growth}=g.attributes
  const idx=g.index.array,p=[],n=[],rgb=[],poses=['Jaw','RoundLips','LipTension','SmileBias']
  const shape=poses.map(k=>g.morphAttributes.position[skin.morphTargetDictionary[k]])
  const deltas=poses.map(()=>[])
  let state=44381+59*(profile.index||0)
  function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const a=new V(),b=new V(),c=new V(),u=new V(),v=new V(),r=new V(),w=new V(),axis=new V(),tint=new T.Color(face.hair)
  const hair=new T.Color(),white=new T.Color(0xa49c8f)
  const density=full?226000:short?142000:246000
  for(let i=0;i<idx.length;i+=3){
   const j=idx[i],k=idx[i+1],l=idx[i+2]
   if(max(growth.getX(j),growth.getX(k),growth.getX(l))<.06)continue
   a.fromBufferAttribute(position,j);b.fromBufferAttribute(position,k);c.fromBufferAttribute(position,l)
   const count=Math.floor(u.subVectors(b,a).cross(v.subVectors(c,a)).length()*.5*density+rand())
   for(let d=0;d<count;d++){
    let fa=rand(),fb=rand();if(fa+fb>1){fa=1-fa;fb=1-fb}
    const fc=1-fa-fb
    function sample(arr,k0){return fa*arr.getComponent(j,k0)+fb*arr.getComponent(k,k0)+fc*arr.getComponent(l,k0)}
    if(rand()>sample(growth,0)*(full||short?1:sample(growth,1)))continue
    r.copy(a).multiplyScalar(fa).addScaledVector(b,fb).addScaledVector(c,fc)
    if(abs(r.x)<.027&&(abs(r.y-(SoldierFinish.uses(profile)?1.5385:1.546))<.011||r.y>1.567))continue
    axis.set(sample(normal,0),sample(normal,1),sample(normal,2)).normalize()
    if(axis.z<-.15||axis.y>.44)continue
    const length=(short?.0018:full?.0067:.0044)*(.48+.68*rand())
    const radius=(short?.00017:.00025)*(.51+.77*rand())
    const twist=rand()*TAU
    w.set(cos(twist),sin(twist),0).addScaledVector(axis,-.33).multiplyScalar(radius)
    u.copy(axis).multiplyScalar(.69).add(v.set((rand()-.5)*.53,-.61+.24*rand(),.07)).normalize().multiplyScalar(length)
    r.addScaledVector(axis,-.00018)
    p.push(r.x-w.x,r.y-w.y,r.z-w.z,r.x+w.x,r.y+w.y,r.z+w.z,r.x+u.x,r.y+u.y,r.z+u.z)
    hair.copy(tint).multiplyScalar(.37+.47*rand())
    if(rand()<(profile.age>45?.185:.011))hair.lerp(white,.78)
    for(let z=0;z<3;z++){
     n.push(axis.x,axis.y,axis.z);rgb.push(hair.r,hair.g,hair.b)
    }
    for(let q=0;q<shape.length;q++){
     const m=shape[q],x=sample(m,0),y=sample(m,1),z=sample(m,2)
     for(let s=0;s<3;s++)deltas[q].push(x,y,z)
    }
   }
  }
  const hairGeo=new T.BufferGeometry()
  for(const [name,data] of [['position',p],['normal',n],['color',rgb]])hairGeo.setAttribute(name,new T.Float32BufferAttribute(data,3))
  hairGeo.morphTargetsRelative=true
  hairGeo.morphAttributes.position=deltas.map((list,i)=>{
   const attr=new T.Float32BufferAttribute(list,3);attr.name=poses[i];return attr
  })
  const result=[hairGeo,new T.MeshStandardMaterial({roughness:.84,vertexColors:true,side:T.DoubleSide})]
  bristles.set(profile,result)
  return new T.Mesh(...result)
 }
 function cornea(material,id,color){
  const m=material.clone()
  dressResidentEyes({material:m},id)
  const compile=m.onBeforeCompile
  m.roughness=.156;m.metalness=0;m.envMapIntensity=1.24
  m.onBeforeCompile=s=>{
   compile(s)
   s.uniforms.irisPigment.value.set(color)
   s.fragmentShader=s.fragmentShader.replace('detail*.91','mix(detail,vec3(.54,.51,.47),.31)').replace('vec3 iris=irisPigment*rings*rim*pupil+vec3(.004,.003,.002);',`
    float ray=atan(uvIris.y,uvIris.x);
    float streak=.79+.14*sin(112.*ray+r*109.)+.09*sin(251.*ray+17.*sin(65.*r));
    float ring=1.-.26*smoothstep(.066,.114,r);
    float amber=1.-smoothstep(.028,.079,r);
    vec3 iris=irisPigment*rings*rim*pupil*streak*ring+vec3(.003,.003,.002);
    iris+=vec3(.047,.025,.009)*amber*pupil;
   `).replace('diffuseColor.rgb=upperLid*mix',`
    float glint=1.-smoothstep(.004,.011,length(uvIris-vec2(-.035,.042)));
    float skySheen=1.-smoothstep(.03,.065,length((uvIris-vec2(.008,.051))*vec2(.75,2.1)));
    iris+=vec3(.81,.77,.72)*glint+vec3(.018,.024,.035)*skySheen;
    diffuseColor.rgb=upperLid*mix`)
  }
  return m
 }
 function section(src,index){
  const g=src.geometry
  if(src.name==='BrowFibers')return browSurface(g)
  if(src.name.endsWith('Fiber')){
   const scalp=g.clone(),v=scalp.attributes.position
   for(let i=0;i<v.count;i++){
    const rise=smooth((v.getZ(i)-.015)/.045)*smooth((1.728-v.getY(i))/.06)
    v.setY(i,v.getY(i)+.031*rise)
    v.setZ(i,v.getZ(i)-.004*rise)
   }
   return scalp
  }
  if(src.name!=='Resident')return g
  const body=new T.BufferGeometry(),p=g.attributes.position,idx=[],old=[],keys=new Map()
  for(let i=0;i<g.index.count;i+=3){
   const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
   if(Math.min(p.getY(a),p.getY(b),p.getY(c))<1.453||Math.max(abs(p.getX(a)),abs(p.getX(b)),abs(p.getX(c)))>.098)continue
   for(const id of [a,b,c]){
    if(!keys.has(id)){keys.set(id,old.length);old.push(id)}
    idx.push(keys.get(id))
   }
  }
  function copy(attr){
   const n=attr.itemSize,array=new attr.array.constructor(n*old.length)
   for(let i=0;i<old.length;i++)for(let k=0;k<n;k++)array[n*i+k]=attr.array[old[i]*n+k]
   const a=new T.BufferAttribute(array,n,attr.normalized)
   a.name=attr.name;return a
  }
  for(let name of ['position','normal','color','uv'])if(g.attributes[name])body.setAttribute(name,copy(g.attributes[name]))
  body.setIndex(idx);body.morphTargetsRelative=true
  for(let name of ['position','normal'])if(g.morphAttributes[name])body.morphAttributes[name]=g.morphAttributes[name].map(copy)
  // Local growth mask on jaw and moustache, sparing lips, ears and neck.
  const pos=body.attributes.position,v=new Float32Array(old.length*2)
  for(let i=0;i<old.length;i++){
   const x=abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i)
   const jaw=smooth((y-1.48)/.026)*smooth((1.559+x*.36-y)/.023)*smooth((z-.008)/.039)
   const lip=smooth((y-1.55)/.009)*smooth((1.574-y)/.012)*smooth((.033-x)/.018)*smooth((z-.065)/.026)
   const clear=smooth((x-.018)/.013)+smooth((abs(y-1.547)-.006)/.008)
   sculpt(pos,i,index)
   v[2*i]=max(lip,jaw*min(1,clear));v[2*i+1]=smooth((.036-x)/.016)
  }
  body.setAttribute('growth',new T.BufferAttribute(v,2))
  return body
 }
 function pigment(src,face,profile){
  const m=src.material.clone(),base=src.material.onBeforeCompile
  const dye=new T.Color(face.skin||'#bf855f')
  m.color.setRGB(.64+dye.r*.64,.75+dye.g*.92,.8+dye.b*1.4)
  m.normalScale?.multiplyScalar(.42);m.bumpScale*=.36
  m.customProgramCacheKey=()=> 'canopyStorySkin1'
  m.onBeforeCompile=s=>{
   base(s)
   s.uniforms.years={value:new T.Vector2(clamp((profile.age-26)/27),profile.role==='jackson'?1:profile.name==='Hayes'?2:0)}
   s.uniforms.growthCut={value:new T.Vector2(({full:.684,stubble:.29,goatee:.63})[face.beard]||0,face.beard==='goatee'?1:0)}
   s.uniforms.whiskers={value:new T.Color(face.hair||'#2c2119')}
   s.vertexShader='attribute vec2 growth;varying vec3 site;varying vec2 beardMask;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n beardMask=growth;site=position;')
   s.fragmentShader='varying vec3 site;uniform vec2 years;varying vec2 beardMask;uniform vec2 growthCut;uniform vec3 whiskers;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 mm=site*1000.;
    vec2 e=vec2(abs(mm.x)-42.,mm.y-1611.);
    float front=smoothstep(34.,67.,mm.z);
    float creases=mm.y-1654.+.002*mm.x*mm.x+.6*sin(mm.x*.31)+.33*sin(mm.x*.45+mm.y*.3);
    float lines=exp(-pow(abs(mod(creases,8.)-4.),2.))*(1.-smoothstep(11.,18.,abs(creases)))*(1.-smoothstep(24.,51.,abs(mm.x)));
    float crow=exp(-abs(e.y+2.-.21*e.x))+exp(-abs(e.y+3.+.34*e.x))+exp(-abs(e.y+4.+.87*e.x));
    crow*=smoothstep(.5,6.,e.x)*(1.-smoothstep(9.,19.,e.x));
    float bag=exp(-abs(e.y+10.-.028*pow(abs(e.x+10.),2.))/1.5)*(1.-smoothstep(7.,16.,abs(e.x+10.)));
    float mark=years.y==1.?abs(mm.x-38.-(mm.y-1629.)*.36)+max(0.,abs(mm.y-1629.)-13.):abs(mm.y-1655.+.274*(mm.x+25.))+max(0.,abs(mm.x+25.)-11.);
    float scar=exp(-abs(mark)*.78)*front*step(.5,years.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.32,.295),.85*step(.061,site.z)*(1.-smoothstep(.004,.01,abs(abs(site.x)-.023)))*(1.-smoothstep(.003,.006,abs(site.y-1.612))));
    diffuseColor.rgb*=1.-years.x*front*(.195*lines+.31*crow+.31*bag);
    diffuseColor.rgb=mix(diffuseColor.rgb,years.y==1.?vec3(.83,.42,.29):vec3(.26,.063,.041),scar);
    vec2 cell=floor(vMapUv*vec2(2380.,1660.));
    float grain=fract(52.982*fract(dot(vec2(.06711,.00584),cell)));
    // Worn skin and small variations in pore size, locked to the
    // neutral mesh so facial controls cannot slide the surface pattern.
    vec2 patchCoord=(mm.xy+mm.z*vec2(.26,.42))*.168;
    vec2 spot=floor(patchCoord);
    float pigment=fract(52.982*fract(dot(vec2(.06711,.00584),spot)));
    float fleck=exp(-42.*dot(fract(patchCoord)-.5,fract(patchCoord)-.5))*smoothstep(.86,.99,pigment);
    float skinArea=front*smoothstep(-65.,2.,mm.y-1600.);
    float poreScale=1.-smoothstep(.24,1.03,length(vViewPosition));
    diffuseColor.rgb*=1.+(grain-.5)*.087*poreScale-skinArea*fleck*(.11+.28*years.x);
    float below=exp(-pow(abs(e.y+10.)*.11,2.)-pow(abs(e.x+10.)*.043,2.))*front;
    float mouth=length(vec2(mm.x*.036,(mm.y-1547.)*.082));
    float lips=(1.-smoothstep(.73,1.13,mouth))*smoothstep(75.,88.,mm.z);
    float fold=exp(-abs(abs(mm.x)-17.+(mm.y-1573.)*.33)*.58)*(1.-smoothstep(10.,24.,abs(mm.y-1559.)))*front;
    float ridge=exp(-pow(abs(e.y-17.)*.16,2.)-pow(abs(e.x+8.)*.04,2.))*front;
    diffuseColor.rgb*=1.-(.08+.28*years.x)*fold;
    diffuseColor.rgb*=1.-vec3(.11,.20,.16)*below-.2*ridge;
    float natural=dot(diffuseColor.rgb,vec3(.29,.59,.12));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(natural)*vec3(1.24,.85,.78),lips*.62);
    diffuseColor.rgb*=1.-.08*lips*(.56+.44*cos(mm.x*7.+mm.y*.43));
    float strand=beardMask.x*mix(1.,beardMask.y,growthCut.y)*growthCut.x;
    diffuseColor.rgb=mix(diffuseColor.rgb,whiskers*.63+diffuseColor.rgb*.15,min(.96,strand*(.76+.34*grain)));
   `)
  }
  return m
 }
 function load(index){
  if(bank.has(index))return bank.get(index)
  const r=villagers[index],parts=[]
  for(const src of r.lod){
   if(!/^(Resident|Iris|Mouth|Lashes|BrowFibers|CloseDetail|(Crop|Twist)(Fiber)?)$/.test(src.name))continue
   parts.push({src,geometry:section(src,index)})
  }
  if(!parts.some(p=>p.src.name==='Crop'||p.src.name==='Twist')){
   const donor=load(1)
   for(let part of donor.parts)if(part.src.name.startsWith('Crop'))parts.push(part)
  }
  function tracks(k){
   const clip=r.playback.features[k].getClip(),layers=new Map()
   for(const t of clip.tracks)layers.set(t.name.split('.')[0],t.createInterpolant())
   return {layers,duration:clip.duration}
  }
  const set={parts,blink:tracks('Idle'),mouth:tracks('Greet')}
  bank.set(index,set)
  return set
 }
 function make(profile={}){
  const {role,index=0,face={}}=profile,head=new T.Group(),rig=new T.Group()
  const id=roles[role]??(role==='prisoner'&&index===0?roles.hayes:identities[(index+(role==='guard'?2:role==='player'?4:0))%10])
  head.name='Portrait · '+(profile.name||role||'Crew')
  rig.rotation.y=PI
  rig.scale.set(1.027+.039*sin(3.9*index+id),1,.981+.026*cos(index*.69+id))
  rig.position.set(0,-1.621,.008)
  head.add(rig)
  const set=load(id),tracks=[],detail=[]
  if(!styles.has(profile))styles.set(profile,new Map())
  const reuse=styles.get(profile)
  for(const {src,geometry} of set.parts){
   let m=src.material
   const name=src.name
   if(name==='CloseDetail')continue
   if(reuse.has(name))m=reuse.get(name)
   else{
   if(name==='Resident')m=pigment(src,face,profile)
   if(name==='Iris'&&face.eyes)m=cornea(m,id,face.eyes)
   if(name==='Lashes'){m=m.clone();m.alphaTest=.46;m.color.setRGB(.43,.39,.32)}
   if(face.hair&&/^(Twist|Crop|BrowFibers)/.test(name)){
    m=m.clone()
    if(name.endsWith('Fiber'))m.color.set(face.hair).multiplyScalar(1.05).multiply(new T.Color(...(src.userData.fiberDye||[1,1,1]).map(k=>1/Math.max(.001,k))))
    else m.color.set(face.hair).multiplyScalar(2.2).addScalar(.32)
   }
   if(name==='Crop'&&role==='jackson')m.color.setRGB(6.2,5.7,5.2)
   if(SoldierFinish.uses(profile))m=SoldierFinish.material(name,m===src.material?m.clone():m,id,geometry,profile)
   reuse.set(name,m)
   }
   const o=new T.Mesh(SoldierFinish.uses(profile)?SoldierFinish.geometry(name,geometry,profile):geometry,m)
   if(name==='Iris'){o.position.z=-.00018;o.scale.x=.986}
   if(name==='BrowFibers'&&role==='jackson')m.color.setRGB(5.85,5.52,5.22)
   if(name==='Crop'||name==='Twist'||name.endsWith('Fiber')){
    const cut=face.style||''
    if(/part|wave|fringe/i.test(cut)){o.rotation.z=.055;o.position.x=.091}
    if(/close|buzz|receding/i.test(cut)){o.position.y=-.003;o.position.z=-.002}
   }
   o.name=name;o.receiveShadow=true;rig.add(o)
   if(/Fiber|CloseDetail|Mouth|Lashes/.test(name))detail.push(o)
   if(src.morphTargetDictionary){
    o.morphTargetDictionary={...src.morphTargetDictionary}
    tracks.push({o,id:o.morphTargetDictionary,a:set.blink.layers.get(name),b:set.mouth.layers.get(name)})
   }
  }
  const skin=rig.getObjectByName('Resident')
  let stubble
  if(face.beard&&face.beard!=='none'){
   stubble=whiskers(profile,skin)
   stubble.name='Stubble';stubble.receiveShadow=true;rig.add(stubble)
  }
  instances.set(head,{profile,id,tracks,set,detail,stubble,skin,clock:.361*id+.784*index,speech:0,weight:0,headPos:new V()})
  if(typeof Expression!=='undefined')Expression.register(head,rig,profile)
  frame(head,0,false)
  return head
 }
 function frame(head,dt,speaking=false){
  const r=instances.get(head)
  if(!r)return
  r.clock+=dt
  const distance2=head.getWorldPosition(r.headPos).distanceToSquared(camera.position),near=distance2<64
  SoldierFinish.near(r.profile,r.id,distance2)
  if(r.stubble)r.stubble.visible=distance2<7.84
  for(const o of r.detail)o.visible=near
  const amount=Number(typeof speaking==='object'?speaking?.open||0:speaking)||0
  r.weight=mix(r.weight,clamp(amount),1-Math.exp(-dt*21))
  if(!near)return
  if(amount>0)r.speech+=dt
  const {blink,mouth}=r.set
  for(const {o,id,a,b} of r.tracks){
   const values=o.morphTargetInfluences
   const idle=a?.evaluate(r.clock%blink.duration),speech=b?.evaluate(r.speech%mouth.duration)
   for(let i=0;i<values.length;i++){
    values[i]=mix(idle?.[i]||0,speech?.[i]||0,r.weight*.74)
   }
   if(id.Blink!=null&&idle)values[id.Blink]=idle[id.Blink]
   if(id.Jaw!=null){
    const jaw=typeof speaking==='boolean'?.075+.91*(speech?.[id.Jaw]||0):.76
    values[id.Jaw]=r.weight*jaw
   }
   if(id.RoundLips!=null&&speaking?.round!=null)values[id.RoundLips]=clamp(speaking.round)
   if(id.LipTension!=null&&speaking?.wide!=null)values[id.LipTension]=clamp(speaking.wide)
  }
  if(typeof Expression!=='undefined')Expression.frame(head,dt,speaking)
  if(r.stubble?.visible){
   const j=r.skin.morphTargetDictionary
   for(const name in r.stubble.morphTargetDictionary)r.stubble.morphTargetInfluences[r.stubble.morphTargetDictionary[name]]=r.skin.morphTargetInfluences[j[name]]
  }
 }
 return {prepare,make,frame}
})()


