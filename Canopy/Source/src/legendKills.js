// What a legendary gun leaves behind. A body dropped by Eclipse turns pitch
// black and carries Eclipse loot (economy.js). A body dropped by Tempest is run
// through with electricity. The look belongs to the body: it follows the fall,
// the kept body, loose pieces, saves and the partner's screen.
const LegendKills=(()=>{
 const BLACK=1,STORM=2,GHOST=3,FROST=4,MIRAGE=5,byGun={13:BLACK,11:STORM,34:STORM,32:FROST,48:STORM}
 // Effects never draw from the world's own random numbers.
 const rnd=Math.random,rand=(a,b)=>a+(b-a)*rnd()
 const time={value:0},surge={value:1}
 // A twin of a material with its final color replaced. The twin keeps every
 // shader change of the original, so cuts, cloth and skinning still work.
 const twins=[null,new WeakMap(),new WeakMap(),new WeakMap(),new WeakMap(),new WeakMap()],made=new WeakSet()
 const stormHead=`uniform float stormTime,stormSurge;varying vec3 vStorm;
float stormHash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float stormNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(stormHash(i),stormHash(i+vec3(1,0,0)),f.x),mix(stormHash(i+vec3(0,1,0)),stormHash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(stormHash(i+vec3(0,0,1)),stormHash(i+vec3(1,0,1)),f.x),mix(stormHash(i+vec3(0,1,1)),stormHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`
 const stormTail=`
 vec3 sp=mod(vStorm,64.);
 float warp=stormNoise(sp*9.+stormTime*.7);
 float a=1.-abs(stormNoise(sp*7.+vec3(0.,stormTime*.9,0.)+warp*1.6)*2.-1.);
 float b=1.-abs(stormNoise(sp*17.-vec3(stormTime*1.3)+warp*2.)*2.-1.);
 float vein=pow(a,16.)+.5*pow(b,18.);
 float wave=.55+.45*sin(sp.y*9.+sp.x*5.-stormTime*6.);
 vec3 charge=vec3(.1,.42,1.)*vein*1.5+vec3(.75,.92,1.)*pow(vein,3.)*1.3;
 gl_FragColor.rgb=gl_FragColor.rgb*.28+vec3(.004,.018,.05)+charge*(.45+.75*wave)*stormSurge;
`
 function twin(mat,look){
  let t=twins[look].get(mat)
  if(t)return t
  t=mat.clone();made.add(t);twins[look].set(mat,t)
  if(look===GHOST||look===MIRAGE)t.transparent=true
  const END='#include <dithering_fragment>'
  t.customProgramCacheKey=()=>'legend'+look+'|'+mat.customProgramCacheKey()
  t.onBeforeCompile=(s,r)=>{
   mat.onBeforeCompile(s,r)
   if(look===BLACK)s.fragmentShader=s.fragmentShader.replace(END,END+'\n gl_FragColor.rgb=vec3(0.);')
   else if(look===GHOST)s.fragmentShader=s.fragmentShader.replace(END,END+'\n gl_FragColor=vec4(mix(gl_FragColor.rgb,vec3(.9,.16,.36),.35),gl_FragColor.a*.22);')
   // Mirage decoys: a heat-haze shimmer over the soldier, still easy to mistake for one.
   else if(look===MIRAGE){s.uniforms.stormTime=time;s.fragmentShader='uniform float stormTime;\n'+s.fragmentShader.replace(END,END+'\n float haze=.5+.5*sin(gl_FragCoord.y*.09+stormTime*7.)*sin(gl_FragCoord.x*.05-stormTime*3.);gl_FragColor=vec4(mix(gl_FragColor.rgb,vec3(.78,.65,1.),.18+.14*haze),gl_FragColor.a*(.78+.15*haze));')}
   else if(look===FROST)s.fragmentShader=s.fragmentShader.replace(END,END+'\n float iceL=dot(gl_FragColor.rgb,vec3(.3,.6,.1));gl_FragColor.rgb=mix(gl_FragColor.rgb*vec3(.5,.8,1.),vec3(.2,.5,.72)+iceL*vec3(.7,.9,1.),.72);')
   else{
    s.uniforms.stormTime=time;s.uniforms.stormSurge=surge
    s.vertexShader='varying vec3 vStorm;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vStorm=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader=stormHead+s.fragmentShader.replace(END,END+stormTail)
   }
  }
  return t
 }
 // Helmets and masks hide through their material, so the twin follows along.
 function swap(mat,look){
  // Shader materials own their uniforms, so a copy would stand still.
  if(!mat||made.has(mat)||mat.isShaderMaterial)return mat
  const t=twin(mat,look);t.visible=mat.visible;return t
 }
 function paint(root,look,worn){
  root.traverse(m=>{
   if(!m.isMesh)return
   const old=worn.get(m)
   if(old&&m.material===old.now){
    if(Array.isArray(old.was))old.was.forEach((w,i)=>{if(old.now[i]!==w)old.now[i].visible=w.visible;else if(!made.has(w))old.now[i]=swap(w,look)})
    else if(old.now!==old.was)old.now.visible=old.was.visible
    return
   }
   const was=m.material,now=Array.isArray(was)?was.map(x=>swap(x,look)):swap(was,look)
   if(!Array.isArray(was)&&now===was)return
   m.material=now;worn.set(m,{was,now})
  })
 }
 function clear(a){
  if(!a?.legendWorn&&!a?.legend)return
  for(const [m,{was}] of a.legendWorn||[])m.material=was
  a.legendWorn=null;a.legend=0
 }
 // Called once by whoever decides the kill. The partner's copy hears about it
 // before the fall arrives, and shows it once the body is down.
 function mark(a,gun,source){
  LegendPowers.killed(a,gun,source)
  const look=byGun[gun]
  if(!look||a.player||a.partner)return
  a.legend=look;a.legendAt=elapsed
  if(basin?.host)sendBasin({t:'legend',i:bodyIndex(a),gen:a.generation||0,k:look})
  sting(a,look)
 }
 function sting(a,look){
  if(look===STORM){a.legendJolt=0;zap(a,1)}
  else if(look===FROST){noise(5200,.16,.18);tone(1900,700,.07,.3)}
  else{tone(150,31,.22,.9);noise(170,.14,.8)}
 }
 // A duel: everyone hears who fell to which gun, so no message of its own.
 function duel(a,gun){
  const look=byGun[gun]
  if(look){a.legend=look;a.legendAt=elapsed;sting(a,look)}
 }
 function message(m){
  if(m.t!=='legend')return false
  if(!basin?.guest||!Number.isInteger(m.i)||m.i<=0||![BLACK,STORM,FROST].includes(m.k))return true
  const a=bodyActor(m.i)
  if(a&&!a.player&&!a.partner&&(a.generation||0)===m.gen){LegendPowers.forget(a);a.legend=m.k;a.legendAt=elapsed}
  return true
 }
 const lookOf=o=>o?.legend||0
 const eclipsed=o=>lookOf(o)===BLACK

 // ---------- Tempest: arcs over the body, a light and a crackle
 const MAX=220,bolts=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,fog:false}),MAX)
 bolts.count=0;bolts.frustumCulled=false;bolts.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const core=new T.Color(0xd8f2ff),edge=new T.Color(0x2a78ff)
 for(let i=0;i<MAX;i++)bolts.setColorAt(i,core)
 scene.add(bolts)
 // Always in the scene: a light that comes and goes rebuilds every material.
 const lamp=new T.PointLight(0x6db4ff,0,5);scene.add(lamp)
 const links=[['Head','LeftHand'],['Spine2','RightHand'],['Spine2','LeftFoot'],['Hips','RightFoot'],['Hips','Head'],['LeftHand','LeftFoot'],['RightHand','RightFoot'],['LeftLeg','RightLeg']]
 const matrix=new T.Matrix4(),turn=new T.Quaternion(),size=new V(),mid=new V(),ahead=new V(0,0,1)
 let count=0,redraw=0,crackle=0,flash=0
 function bar(a,b,w,c){
  if(count>=MAX)return
  size.subVectors(b,a);const l=size.length()
  if(l<.004)return
  turn.setFromUnitVectors(ahead,size.multiplyScalar(1/l));mid.lerpVectors(a,b,.5)
  matrix.compose(mid,turn,size.set(w,w,l));bolts.setMatrixAt(count,matrix);bolts.setColorAt(count,c);count++
 }
 function arc(a,b,w=1,lift=.14){
  const d=a.distanceTo(b),n=clamp(Math.ceil(d/.11),3,9)
  let last=a.clone()
  for(let i=1;i<=n;i++){
   const t=i/n,p=a.clone().lerp(b,t)
   if(i<n){const r=.06+.05*d;p.add(new V(rand(-r,r),rand(-r*.4,r)+lift*sin(PI*t),rand(-r,r)))}
   bar(last,p,.0055*w,core);bar(last,p,.021*w,edge);last=p
  }
 }
 const jointOf=(o,name)=>{
  o.legendJoints??={}
  const b=o.legendJoints[name]??=(o.skin||o.root).getObjectByName('mixamorig'+name)
  return b?b.getWorldPosition(new V()):null
 }
 function storm(o){
  const age=elapsed-(o.legendAt??-99),hot=clamp(1-age/4),n=1+Math.round(hot*3)+(rnd()<.35?1:0)
  for(let i=0;i<n;i++){
   const [u,v]=links[Math.floor(rnd()*links.length)],a=jointOf(o,u),b=jointOf(o,v)
   if(a&&b&&a.distanceToSquared(b)<5)arc(a,b,.8+hot*.7)
  }
  // Now and then it jumps to the ground.
  if(rnd()<.22+hot*.5){
   const a=jointOf(o,links[Math.floor(rnd()*links.length)][1])
   if(a){const r=.35+rnd()*.6,t=rnd()*TAU,x=a.x+r*cos(t),z=a.z+r*sin(t),y=solidY(x,z,a.y+.2);if(abs(y-a.y)<1.6)arc(a,new V(x,y+.01,z),.75+hot*.5,.2)}
  }
 }
 function zap(a,power){
  const p=a.root.position,v=power/(1+camera.position.distanceTo(p)*.09)
  noise(3100,.2*v,.13);noise(5200,.11*v,.22,.05);tone(190,52,.1*v,.3,0,0,'sawtooth')
  flash=max(flash,power)
 }
 // The current makes the muscles jump while the body is still falling.
 function jolt(a){
  const f=a.fall
  if(!f?.sim?.world||f.time>2.5||f.time<(a.legendJolt||0))return
  a.legendJolt=f.time+rand(.2,.42)
  const k=1-f.time/3.2
  for(const part of f.sim.bodies){
   if(rnd()<.45)continue
   const v=part.body.linvel(),limb=/(Arm|Leg|Hand|Foot)/.test(part.a)?1.5:.5
   part.body.setLinvel(new V(v.x+rand(-1,1)*k*limb,v.y+rand(.2,1.1)*k*limb,v.z+rand(-1,1)*k*limb),true)
  }
  zap(a,.5)
 }

 // ---------- per frame, after every body has moved
 function pieceOwner(o){
  const id=o.id.replace('limb','body').split('/').slice(0,2).join('/')
  return fieldObjects.get(id)||everybody().find(a=>!a.player&&a.legend&&a.hp<=0&&bodyId(a)===id)
 }
 function step(dt){
  time.value=elapsed%400
  surge.value=prefs.motion===0?.8:.78+.2*sin(elapsed*23)*sin(elapsed*7.1)+.45*flash
  flash=max(0,flash-dt*2.6)
  const live=[]
  const dress=(o,near)=>{
   if(!o.legend||!o.root.visible)return
   const d=camera.position.distanceToSquared(o.root.position)
   paint(o.root,o.legend,o.legendWorn??=new Map())
   if(near&&o.legend===STORM&&d<34**2)live.push([d,o])
  }
  for(const a of [...everybody(),...Arena.others().map(p=>p.avatar).filter(Boolean)])if(a.legend&&a.hp<=0&&!a.player){dress(a,true);if(a.legend===STORM)jolt(a)}
  for(const o of fieldObjects.values()){
   if(o.type==='limb'&&o.legend===undefined)o.legend=lookOf(pieceOwner(o))
   if(o.legend)dress(o,o.type==='body')
  }
  redraw-=dt
  if(!live.length){if(bolts.count)bolts.count=0;lamp.intensity=0;return}
  live.sort((a,b)=>a[0]-b[0])
  const first=live[0][1],p=jointOf(first,'Spine2')||first.root.position
  lamp.position.copy(p).y+=.45
  lamp.intensity=(2.2+3*flash)*surge.value*(1-smooth((Math.sqrt(live[0][0])-20)/14))
  // Reduced camera motion also slows the flicker.
  if(redraw<=0){
   redraw=prefs.motion===0?.22:.07;count=0
   for(const [,o] of live.slice(0,5))storm(o)
   bolts.count=count;bolts.instanceMatrix.needsUpdate=true;bolts.instanceColor.needsUpdate=true
  }
  crackle-=dt
  if(crackle<=0){crackle=rand(.35,1.5);const v=.055/(1+live[0][0]*.05);noise(rand(2600,5400),v,.07);noise(rand(3000,6000),v*.7,.05,.09)}
 }
 return {BLACK,STORM,GHOST,FROST,MIRAGE,paint,mark,duel,message,clear,step,eclipsed,inspect:()=>({bolts:bolts.count,lamp:lamp.intensity})}
})()
