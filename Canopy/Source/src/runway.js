// One persistent strip, built in the same coordinate frame as TheatreWorld.
// All wash is driven by aircraft position and throttle. No gameplay barriers.
const Runway=(()=>{
 const plan=DATA.region.airfield,{x,y,z,span,length}=plan
 const root=new T.Group(),air=new T.Vector4(),wheels=new T.Vector4()
 const dust=[],flock=[],position=new V(),gear=new V(),hub=new V(),tail=new V(),stamp=new T.Object3D()
 let seed=581,age=0,force=0,splash=0,awake=false,burst=0,clods,leaves
 root.name='Flight line'
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function bed(){
  const mat=std(0xb69470,{map:maps.forest_ground_06_Diffuse,normalMap:maps.forest_ground_06_nor_gl,roughness:.91,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  mat.onBeforeCompile=s=>{
   s.uniforms.wheels={value:wheels};s.uniforms.waterGrain={value:maps.water}
   s.fragmentShader='uniform vec4 wheels;uniform sampler2D waterGrain;varying vec2 deck;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 q=deck;
    float detail=texture2D(waterGrain,q*.072).g;
    float a=abs(abs(q.x)-3.9+(detail-.5)*.12+.066*sin(q.y*.58));
    float rut=1.-smoothstep(.13,.42,a);
    float flow=1.-smoothstep(.14,.48,abs(q.x+.096*sin(q.y*.44)));
    vec3 earth=texture2D(map,q*.32).rgb;
    float wet=1.-smoothstep(.54,.68,detail+.5*texture2D(waterGrain,q*.33).r);
    wet*=smoothstep(.32,1.42,abs(q.x))*(1.-smoothstep(6.,10.,abs(q.x)));
    float smut=texture2D(waterGrain,q*.92).r;
    float stripe=smoothstep(.053,.142,mod(q.y+.064*smut,.183));
    diffuseColor.rgb*=earth*(.9+.5*smut)*(1.-rut*(.36+.31*stripe)-.34*flow);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.039,.045,.034),wet*.91);
    diffuseColor.a=.94*(1.-smoothstep(.66,1.,abs(q.x)/11.+.12*detail))*(1.-smoothstep(.85,.998,abs(q.y)/24.5));
   `).replace('#include <normal_fragment_maps>',`
    vec3 dirt=texture2D(normalMap,q*.32).xyz*2.-1.;
    normal=normalize(tbn*dirt);
    vec2 delta=vec2(abs(q.x)-3.9,q.y-wheels.x);
    float r=min(length(delta),length(vec2(q.x,q.y-wheels.z))+.78);
    float vibration=sin(r*26.-wheels.y*21.)*wheels.w*(1.-smoothstep(0.,6.,r));
    vec3 surface=vec3(delta.x*.035*vibration,1.,.043*vibration);
    normal=normalize(mix(normal,mat3(viewMatrix)*surface,wet*.93));
    roughnessFactor=mix(.93,.108,wet);
   `)
   s.vertexShader='varying vec2 deck;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deck=position.xz;')
  }
  const runway=mesh(root,new T.PlaneGeometry(span,length).rotateX(-PI/2),mat,x,y+.012,z)
  runway.receiveShadow=true;runway.renderOrder=-3
 }
 function instance(geo,mat,count){
  let m=new T.InstancedMesh(geo,mat,count);root.add(m);m.receiveShadow=true;return m
 }
 function install(){
  root.visible=false;scene.add(root);bed()
  const lights=instance(new T.CylinderGeometry(.107,.087,.117,10),flat(0xffcf77),24)
  const feet=instance(new T.BoxGeometry(.266,.36,.266),surface('weathered_planks',0x87653c),24)
  for(let i=0;i<24;i++){
   let side=i%2?1:-1,at=z-21.7+Math.floor(i/2)*3.95
   stamp.position.set(x+side*10.44,y+.175,at);stamp.updateMatrix();feet.setMatrixAt(i,stamp.matrix)
   stamp.position.y+=.21;stamp.updateMatrix();lights.setMatrixAt(i,stamp.matrix)
  }
  let blades=lam(0xffffff,{vertexColors:true,side:T.DoubleSide})
  blades.onBeforeCompile=s=>{
   wireCanopy(s)
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+canopyBend('uv.y*uv.y*.66'))
  }
  let verge=instance(grassPatches[0].coarse,blades,2450)
  for(let i=0;i<verge.count;i++){
   let X=x+(i%2?1:-1)*(7.38+rand()*3.52)
   stamp.position.set(X,y-.039,z+(rand()-.5)*(length-.86));stamp.rotation.y=rand()*6.28
   stamp.scale.setScalar(.65+(abs(X-x)-7.3)*.52*rand())
   stamp.updateMatrix();verge.setMatrixAt(i,stamp.matrix)
  }
  clods=instance(new T.IcosahedronGeometry(1,0),lam(0x614837),98)
  leaves=instance(new T.OctahedronGeometry(1,0),lam(0x7e8037),73)
  for(let m of [leaves,clods])m.frustumCulled=false
  // One draw for mixed moisture and dust with soft radial edges.
  let geo=new T.BufferGeometry(),count=78
  for(let [n,d] of [['position',3],['opacity',1],['tint',3]])geo.setAttribute(n,new T.BufferAttribute(new Float32Array(count*d),d))
  let puffs=new T.Points(geo,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{scale:{value:innerHeight}},
   vertexShader:`attribute float opacity;attribute vec3 tint;uniform float scale;varying vec4 shade;
   void main(){
    vec4 point=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*point;
    gl_PointSize=clamp(scale*2.18/max(1.,-point.z),1.,296.);
    shade=vec4(tint,opacity*smoothstep(.3,2.2,-point.z));
   }`,
   fragmentShader:`varying vec4 shade;void main(){
    vec2 uv=gl_PointCoord-.5;
    float a=max(0.,1.-dot(uv,uv)*4.);
    gl_FragColor=vec4(shade.rgb,shade.a*a*a);
   }`
  }))
  root.add(puffs);puffs.frustumCulled=false;puffs.renderOrder=3
  dust.push(puffs)
  let source=flight[0]
  let action=source?.mixer?._actions?.[0]
  if(action)for(let i=0;i<7;i++){
   let bird=S.clone(source.bird)
   let mixer=new T.AnimationMixer(bird.children[0])
   mixer.clipAction(action.getClip()).play()
   root.add(bird);flock.push({bird,mixer})
  }
 }
 function build(){
  if(!root.parent)install()
  root.visible=true;force=age=splash=burst=0;awake=false
  for(let {bird} of flock)bird.visible=false
  for(let o of [leaves,clods,...dust])o.visible=false
 }
 function hide(){root.visible=false;propWash.value.w=0;force=0;wheels.w=0}
 function frame(dt,aircraft,power=0,touch=0,rolling=0){
  if(!aircraft||!root.visible)return
  age+=dt
  aircraft.getWorldPosition(position)
  aircraft.localToWorld(gear.set(0,-1.35,-2.82))
  aircraft.localToWorld(hub.set(0,.56,-4.72))
  aircraft.localToWorld(tail.set(0,-.76,8.02))
  air.set(hub.x,hub.y,hub.z,clamp(power))
  const altitude=max(0,gear.y-y-.565)
  force=mix(force,air.w*(1-smooth(altitude/8.7)),1-Math.exp(-dt*3.4))
  splash=max(clamp(touch),splash*Math.exp(-dt*2.94))
  propWash.value.set(air.x,air.y,air.z,force)
  const dirt=max(splash,clamp(rolling)*(1-smooth(altitude/.36)))
  wheels.set(gear.z-z,age,tail.z-z,max(force,dirt))
  if(!awake&&force>.15&&abs(position.z-z)<37)awake=true
  if(awake)burst+=dt
  for(let [i,{bird,mixer}] of flock.entries()){
   let t=burst-i*.124,side=i%2?1:-1
   bird.visible=t>0&&t<6
   if(!bird.visible)continue
   bird.position.set(x+side*(10.68+3.57*t),y+3.92+i*.56+t*2.1+.18*sin(t*5),z+14-i*3.6-t*2.82)
   bird.rotation.set(.23,-side*.89,side*.09);mixer.setTime(t+i*.073)
  }
  let cloud=dust[0]
  cloud.visible=max(force,dirt)>.007
  if(cloud.visible){
   let attrs=cloud.geometry.attributes
   cloud.material.uniforms.scale.value=film.height
   for(let i=0;i<78;i++){
    let t=(age*.498+i*.618)%1,side=i%2?1:-1,soil=i<28
    let scale=soil?dirt:force
    let X=air.x+side*(3.9+t*(soil?1.2:6.38)+sin(i*37)*1.1)
    let Z=(soil?gear.z:hub.z+1.12)+t*(soil?6:13)
    attrs.position.setXYZ(i,X,y+.203+t*(soil?.83:2.19)+.47*sin(i),Z)
    attrs.tint.setXYZ(i,soil?.291:.802,soil?.164:.75,soil?.079:.63)
    attrs.opacity.setX(i,(soil?.17:.083)*scale*sin(t*PI))
   }
   for(let a of Object.values(attrs))a.needsUpdate=true
  }
  for(let m of [leaves,clods]){
   let soil=m===clods,k=soil?dirt:force
   m.visible=k>.023
   if(!m.visible)continue
   for(let i=0;i<m.count;i++){
    let side=i%2?1:-1,t=(age*(soil?1.78:.64)+i*.618034)%1
    let size=soil?.028:.068
    stamp.position.set(air.x+side*(3.9+(soil?1.91:6.8)*t*(.6+.5*sin(i*3))),y+.036+
     t*(1.-t)*(soil?3.36:10.89)*k*(.71+.39*cos(i*19)),gear.z+t*(soil?5.78:14.27))
    stamp.rotation.set(32*t+i,19*t+i,11*t)
    stamp.scale.set(size,size*(soil?.79:.117),size*(soil?.94:1.81)).multiplyScalar(sin(t*PI)*sqrt(k))
    stamp.updateMatrix();m.setMatrixAt(i,stamp.matrix)
   }
   m.instanceMatrix.needsUpdate=true
  }
 }
 return {build,frame,hide,root}
})()

