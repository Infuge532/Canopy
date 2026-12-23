// Mission-only weather. The existing sky/light pass resets base values before
// this tick. All samples use the game audio bus and mission clock.
const RouteWeather=(()=>{
 let rain,wet=new Map(),saved={},t=0,haze=0,storm=0,rumble=0,quiet=0,radio=0,patrol=0,nextDrop=0,travel=0,call=0
 const blue=new T.Color(0x8e9ba3)
 function build(){
  if(rain)return
  const geo=new T.BufferGeometry(),n=2100,points=new Float32Array(n*6)
  for(let i=0;i<n;i++){
   const x=Math.random(),y=Math.random(),z=Math.random()
   points.set([x,y,z,x,y+1,z],i*6)
  }
  geo.setAttribute('position',new T.BufferAttribute(points,3))
  const mat=new T.ShaderMaterial({
   uniforms:{time:{value:0},density:{value:0},shelter:{value:new T.Vector3(999,0,999)}},transparent:true,depthWrite:false,
   vertexShader:`uniform float time,density;uniform vec3 shelter;varying float intensity;
    void main(){
     float tip=floor(position.y);
     float y=fract(position.y-time*(.77+.17*position.z)-cameraPosition.y/12.)*12.-6.;
     vec2 origin=fract(position.xz+(vec2(.41,-.17)*time-cameraPosition.xz)/18.)*18.-9.;
     vec3 p=vec3(origin.x-.067*y,y,origin.y+.026*y)+tip*vec3(-.025,.34,.01);
     intensity=density*mix(.27,.055,tip)*smoothstep(.3,1.6,length(p))*(1.-smoothstep(6.,9.,length(p)));
     vec3 local=cameraPosition+p-shelter;
     if(abs(local.x)<4.15&&local.z>-3.45&&local.z<4.6&&local.y<3.8)intensity=0.;
     gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
    }`,
   fragmentShader:`varying float intensity;void main(){gl_FragColor=vec4(.54,.66,.76,intensity);}`
  })
  rain=new T.LineSegments(geo,mat);rain.frustumCulled=false;rain.name='Pacific squall'
  rain.visible=false;scene.add(rain)
 }
 function dry(a,r){
  for(let [target,key,original,m] of r.items){
   if(target[key]===m)target[key]=original
   m.dispose()
  }
  wet.delete(a)
 }
 function soak(a,id,dt,amount){
  let r=wet.get(a)
  if(!amount&&!r&&!saved[id])return
  if(!r){
   r={id,level:saved[id]||0,items:[]};wet.set(a,r);delete saved[id]
   function grab(label,slot,k){
    const m=slot[k]
    if(!/Object_10[357]|Object_113/.test(label)||!m?.visible||!m?.color)return
    const clone=m.clone()
    clone.onBeforeCompile=m.onBeforeCompile;clone.customProgramCacheKey=m.customProgramCacheKey
    slot[k]=clone;r.items.push([slot,k,m,clone])
   }
   const suit=a.webbing
   if(suit?.userData.slots)suit.userData.slots.forEach((label,i)=>grab(label,suit.material,i))
   else a.skin?.traverse(o=>{if(o.isMesh)grab(o.name,o,'material')})
  }
  r.level=clamp(Math.max(amount,r.level-dt/52))
  if(!r.level)return dry(a,r)
  for(let [,,m,c] of r.items){
   c.color.copy(m.color).multiplyScalar(1-.45*r.level)
   c.roughness=mix(m.roughness,.24,r.level)
  }
 }
 function air(dt){
  const weight=.18*haze+.24*storm
  TheatreWorld.rain(max(haze,storm))
  if(!basinLighting?.active||!weight)return
  for(let {light,indirect} of basinLighting.lights)light.intensity*=1-weight*(indirect?.42:1.)
  scene.environmentIntensity*=1-weight*.49
  scene.fog.color.lerp(blue,weight*.72)
  basinLighting.sky.uniforms.amber.value*=1-weight*1.6
  for(const [m] of basinLighting.leaves)m.emissiveIntensity*=1-.39*storm
 }
 function voices(s,p){
  if(quiet>0||s.stageTime<2.5||Lines.busy(s)||s.caption)return
  const {id}=s.step,chapter=s.mission.id==='bamboo'?s.step.chapter:s.step.voices?3:0
  let cue
  if(id==='radio'&&!call&&hypot(p.x+17,p.z)<12){
   cue=s.mission.dialogue.ambient.find(r=>r.id==='m01-ambient-62');call=1
  }else if(chapter>=3&&chapter<=6){
   let near=Infinity
   for(let a of actors)if(a.pacific?.profile?.role==='guard'&&a.hp>0&&a.root.visible)near=min(near,p.distanceTo(a.root.position))
   if(near<23){
    const rows=s.mission.dialogue.japanese
    cue=rows[near<11?[0,4,2,1][patrol%4]:storm>.3?7:patrol%2?6:8]
    patrol++
   }
  }
  quiet=cue?16+4*(patrol%3):1.6
  if(cue)Lines.play(s,cue.id)
 }
 function tick(s,dt){
  if(s.cinema==='ending'){if(rain)rain.visible=false;return}
  if(s.cinema&&!Front().active||!s.step||!player?.root||s.done)return
  const {id}=s.step,chapter=s.mission.id==='bamboo'?s.step.chapter:0,p=player.root.position
  t+=dt;quiet-=dt;rumble-=dt;radio-=dt;nextDrop-=dt
  const dark=s.step.haze??(chapter===3?.58:chapter===4?1:chapter>=5?.72:0)
  haze=mix(haze,dark,1-Math.exp(-dt*.25))
  const falling=s.step.rain??(id==='return'?.78:id==='home'?1:chapter===7?.47:0)
  storm=mix(storm,falling,1-Math.exp(-dt*.144))
  const roof=storm>.002&&(Front().roof(s.cinema?camera.position:p)||lotBuilding(p.x,p.z,8)||camps.find(c=>abs(c.x-p.x)<12&&abs(c.z-p.z)<12))
  const sheltered=roof&&(Front().active||abs(p.x-roof.x)<3.8&&p.z-roof.z<4.14&&p.z-roof.z>-3.09)
  const amount=sheltered||stride.deep?0:storm
  air(dt)
  if(amount>.01)build()
  if(rain){
   rain.visible=amount>.01
   const cover=rain.material.uniforms.shelter.value
   if(roof)cover.set(roof.x,roof.h,roof.z);else cover.set(999,0,999)
   rain.material.uniforms.time.value=t;rain.material.uniforms.density.value=amount
   rain.geometry.setDrawRange(0,prefs.quality===0?1340:4200)
  }
  const water=p.y<-.04&&ground(p.x,p.z)<-.04&&abs(p.x-river(p.z))<4.8
  soak(player,'local',dt,max((sheltered?0:storm)*.62,water?clamp(.33-p.y):0))
  if(typeof StoryCast!=='undefined')for(const [key,a] of StoryCast.people){
   const f=a.root.position
   if(a.root.visible)soak(a,key,dt,max(storm*.63,f.y<-.04&&abs(f.x-river(f.z))<4.8?clamp(.36-f.y):0))
  }
  if(nextDrop<=0){
   nextDrop=.154
   if(storm>.08){
    noise(3560,.046*storm*(sheltered?.32:1),.5,0,rand(-.65,.65))
    if(amount>.22)noise(rand(850,2400),.048*amount,.088,.044,rand(-1,1),false,3)
    if(abs(p.x-river(p.z))<12){
     const z=p.z+rand(-6,6);ripples[rippleIndex++%ripples.length].set(river(z)+rand(-.8,.8),z,now,.137)
    }
   }
  }
  if((chapter>=3||s.step.rain>.3)&&rumble<=0){
   const pan=rand(-.72,.72)
   noise(121,.23,3.42,0,pan);noise(66,.38,4.36,.26,pan*.52);noise(162,.115,2.67,.58,-pan)
   rumble=rand(29,47)
  }
  const trench=chapter===4&&abs(p.x+26)<7&&abs(p.z)<16
  if(trench&&radio<=0){
   const pan=rand(-.8,.8)
   tone(247,163,.019,.56,0,pan,'triangle');tone(374,287,.012,.38,.066,pan)
   noise(430,.047,.51,.125,pan)
   for(let i=0;i<4;i++)noise(2190,.042,.117,.56+.157*i,-pan,false,3.4)
   tone(1130,1040,.013,.073,.89,-pan)
   radio=rand(8,16)
  }
  travel+=player.vel.length()*dt
  if(travel>.91){
   travel%=.91
   if(trench&&!jump){noise(480,.093,.13);tone(148,92,.058,.19,0,rand(-.27,.27),'triangle')}
   if(water&&!stride.deep&&!jump){
    splash(p.x,p.z,.41)
    camera.rotateZ((prefs.motion??1)*.009*sin(t*13.5))
   }
   if(id==='camp'||id==='letter')noise(2170,.038,.15,.05,rand(-.54,.54))
  }
  if(!Campaign.guest())voices(s,p)
 }
 function enter(s,st,restored){
  if(restored)return
  if(st.id==='bank')rumble=1.36
  if(st.id==='trench')radio=.95
  if(st.id==='return')rumble=3.15
  if(st.id==='camp'){noise(664,.033,.38,0,.6);tone(1231,750,.012,.093,.11,.72)}
  if(st.id==='trail'){tone(1720,2520,.018,.24,0,-.63);tone(2030,1740,.015,.32,.27,-.6)}
 }
 function clear(){
  for(let [a,r] of wet)dry(a,r)
  saved={};t=haze=storm=rumble=quiet=radio=patrol=nextDrop=travel=call=0
  if(rain)rain.visible=false
  TheatreWorld.rain(0)
 }
 function save(s,e){
  e.routeWeather={t,haze,storm,quiet,rumble,radio,patrol,call,water:Object.fromEntries([...wet.values()].map(r=>[r.id,r.level]))}
 }
 function restore(s,e){
  const w=e.routeWeather
  if(!w)return
  t=w.t;haze=w.haze;storm=w.storm;quiet=w.quiet;rumble=w.rumble;radio=w.radio;patrol=w.patrol;call=w.call;saved={...w.water}
 }
 const api={tick,enter,save,restore,clear,exit:clear}
 Campaign.register(api);return api
})()
