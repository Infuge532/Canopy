// CC0 meshes, normal maps and packed roughness / metalness from Poly Haven.
const campArt={},flameClock={value:0}
const campAssets=Promise.all(['hatchet','stone_fire_pit','medical_box','brass_pan_01','food_apple_01','can_rusted','medical_tape','wooden_bowl_01'].map(async name=>{
 const {scene:s}=await loader.parseAsync(DATA[name],'')
 s.traverse(o=>{
  if(!o.isMesh)return
  o.receiveShadow=true
  for(let map of [o.material.map,o.material.normalMap,o.material.roughnessMap])if(map)map.anisotropy=4
 })
 campArt[name]=s
}))
function artProp(parent,key,scale=1,x=0,y=0,z=0){
 let model=campArt[key].clone()
 model.scale.setScalar(scale);model.position.set(x,y,z);parent.add(model)
 return model
}
let beansLabel
function supplyArt(g,kind){
 if(kind==='aid')artProp(g,'medical_box',.72)
 if(kind==='fruit'){
  artProp(g,'food_apple_01',1.48,-.063,0,.014).rotation.y=1.74
  artProp(g,'food_apple_01',1.3,.058,0,-.042).rotation.y=-.8
 }
 if(kind==='can'){
  artProp(g,'can_rusted',1.37)
  beansLabel??=canvasTex(1024,300,(q,w,h)=>{
   q.fillStyle='#ae3722';q.fillRect(0,0,w,h)
   q.fillStyle='#eddfa6';q.fillRect(0,14,w,7);q.fillRect(0,h-21,w,7)
   q.textAlign='center'
   for(let x of [256,768]){
    q.font='bold 40px Barlow';q.fillText('C A N O P Y',x,76)
    q.font='bold 120px Barlow';q.fillText('BEANS',x,193)
    q.font='bold 31px Barlow';q.fillText('FIELD RATIONS   /   400 G',x,254)
   }
   for(let i=0;i<6000;i++){q.fillStyle=i%2?'#fff3':'#1114';q.fillRect(i*37%1024,(i*17+53*sin(i))%300,1+i%6,i%4)}
  })
  mesh(g,new T.CylinderGeometry(.086,.086,.14,48,1,true),std(0xffffff,{map:beansLabel,roughness:.76}),0,.102,0).rotation.y=PI/2
 }
}
// One shared draw call for seven volume-shaped tongues. The upper vertices
// deform together while each root stays attached to its own coals.
function campFlames(parent){
 let g=group(parent);g.name='flames'
 let coords=[],uv=[],ids=[],index=[]
 for(let i=0;i<7;i++)for(let j=0;j<=10;j++)for(let s=0;s<=8;s++){
  let n=coords.length/3,u=s/8,v=j/10
  let r=(i?.095:.13)*(1-v)**.7*(.62+.65*sin(v*PI))
  coords.push(r*cos(u*TAU),v*(i?.29+.105*(i%3):.67),r*sin(u*TAU))
  uv.push(u,v);ids.push(i)
  if(j&&s)index.push(n-10,n-1,n,n-10,n,n-9)
 }
 let shape=new T.BufferGeometry()
 for(let [name,arr,size] of [['position',coords,3],['uv',uv,2],['tongue',ids,1]])shape.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 shape.setIndex(index)
 let material=new T.ShaderMaterial({
  uniforms:{clock:flameClock},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float clock;
   attribute float tongue;
   varying vec2 tex;
   varying float phase;
   void main(){
    tex=uv;
    float y=tex.y;
    float a=tongue*1.0472;
    phase=dot(modelMatrix[3].xz,vec2(2.3,3.1))+a*4.61;
    float t=clock*7.+phase;
    vec3 p=position;
    p.y*=1.+.17*sin(t*1.1)+.15*sin(t*2.8);
    p.xz+=vec2(cos(a),sin(a))*.143*step(.5,tongue)*(1.-.57*y);
    p.xz+=y*vec2(.048*sin(y*5.-t)+.064*y,.041*sin(5.*y-1.2*t));
    p.y+=.162;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform float clock;
   varying vec2 tex;
   varying float phase;
   void main(){
    float y=tex.y,a=tex.x*6.2832,t=clock*8.+phase;
    float eddy=sin(3.*a+6.*y-t)+.58*sin(7.*a+15.*y-1.72*t)+.32*sin(13.*a+42.*y-3.*t);
    float heat=1.-y+.115*eddy;
    vec3 rgb=mix(vec3(1.54,.105,.009),vec3(2.8,1.47,.29),smoothstep(.42,.93,heat));
    float fade=smoothstep(.02,.47,heat)*(1.-smoothstep(.63,1.,y));
    gl_FragColor=vec4(rgb,fade*.33);
   }`
 })
 material.forceSinglePass=true
 mesh(g,shape,material).frustumCulled=false
 let coalGeo=[]
 for(let i=0;i<32;i++){
  let a=i*2.4,r=.245*sqrt(i/32)
  let geo=new T.IcosahedronGeometry(.057,0)
  geo.scale(.94,.39,.66);geo.rotateY(a);geo.translate(cos(a)*r,.157+.016*cos(3*i),sin(a)*r)
  coalGeo.push(geo)
 }
 mesh(g,merge(coalGeo),std(0x251c13,{roughness:.98,emissive:0xc43405,emissiveIntensity:1.24}))
 // Ash, sparks and smoke share a single point batch per visible fire. No
 // per-frame spawning or per-particle materials, including when packed again.
 let plumes=new T.BufferGeometry()
 let attrs=[]
 for(let i=0;i<39;i++)attrs.push(i*3.81,i<25?0:1,(i+.5)/39)
 plumes.setAttribute('position',new T.Float32BufferAttribute(attrs,3))
 let pm=new T.ShaderMaterial({uniforms:{clock:flameClock,pointHeight:fireScreenHeight},transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock,pointHeight;
   varying float smoke,fade;
   void main(){
    smoke=position.y;
    float a=position.x+modelMatrix[3].x;
    float age=fract(position.z+clock*(.52+.18*sin(a))*(1.-smoke*.53));
    float r=.06+.09*sin(a*4.)+age*.17;
    vec3 p=vec3(cos(a+age)*r,.22+age*(1.13+.45*smoke),sin(a)*r);
    p.x+=age*age*(.12+smoke*.33);
    p.z+=sin(age*8.+clock*1.8+a)*age*.051;
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    fade=smoothstep(.025,.18,age)*(1.-smoothstep(.36,.99,age))*(1.-smoothstep(7.,16.,-view.z));
    gl_PointSize=clamp(mix(.009,.19+.62*age,smoke)*pointHeight/max(.2,-view.z),1.,144.);
   }`,
  fragmentShader:`
   varying float smoke,fade;
   void main(){
    float soft=max(0.,1.-length(gl_PointCoord-.5)*2.);
    gl_FragColor=vec4(mix(vec3(2.9,.82,.067),vec3(.23,.22,.205),smoke),fade*soft*soft*mix(.95,.2,smoke));
   }`})
 let ash=new T.Points(plumes,pm);ash.name='ash';ash.frustumCulled=false
 g.add(ash)
 return g
}
const fireScreenHeight={value:540},fireFlux={value:0}
let nextCrackle=0
function hearthFeedback(nearest,time){
 let nearestM=sqrt(nearest)
 let env=1-smooth((nearestM-3.5)/4.7)
 fireLight.intensity=env*(4.57+.57*sin(time*13)+.33*sin(time*23.91))
 fireFlux.value=fireLight.intensity
 if(!env||!audio||muted||state!=='play'||nextCrackle>audio.currentTime)return
 let r=Math.random()
 nextCrackle=audio.currentTime+.091+r*r*.284
 let p=fireLight.position
 let pan=clamp(((p.x-camera.position.x)*cos(yaw)-(p.z-camera.position.z)*sin(yaw))/max(nearestM,1),-.87,.87)
 let level=.108*env/max(1,nearestM*.73)
 noise(490+r*1260,level*.69,.69,0,pan)
 noise(2900+r*1180,level*(.43+.45*r),.038+r*.054,.028,pan)
 if(r>.6)noise(1160+r*817,level,.102,.101,pan)
}
