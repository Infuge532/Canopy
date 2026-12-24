// 2.29: the sniper rifles carry a visible laser. A small red dot sits where
// the round will land, with a thin beam that only just shows in the air. It is
// a real thing in the world: it stops at walls and people, it is seen through
// the scope, and other players see it coming from the rifle too.
const LaserSight=(()=>{
 const pool=[],from=new V(),dir=new V(),start=new V(),turn=new T.Euler()
 const beamGeo=new T.BufferGeometry(),dotGeo=new T.PlaneGeometry(2,2)
 beamGeo.setAttribute('position',new T.BufferAttribute(new Float32Array([0,-1,0, 0,1,0, 1,-1,0, 1,1,0]),3));beamGeo.setIndex([0,2,1,1,2,3])
 const base={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}
 function make(){
  const u={a:{value:new V()},b:{value:new V()}}
  // Sizes come from the lens in use, so the scope does not blow the dot up.
  const beam=new T.Mesh(beamGeo,new T.ShaderMaterial({...base,uniforms:u,
   vertexShader:`uniform vec3 a,b;varying float s,far,dim;void main(){vec3 A=(viewMatrix*vec4(a,1.)).xyz,B=(viewMatrix*vec4(b,1.)).xyz,P=mix(A,B,position.x);
    vec3 side=normalize(cross(B-A,-P)+vec3(1e-6));float z=max(0.,-P.z),tele=smoothstep(4.,7.,projectionMatrix[1][1]);
    // Through the scope the near end is far out of focus: only the last stretch shows.
    dim=1.-.65*tele;P+=side*position.y*(.0011*(1.-tele)+z*.0021/projectionMatrix[1][1]);s=position.y;far=position.x*distance(A,B);gl_Position=projectionMatrix*vec4(P,1.);}`,
   fragmentShader:'varying float s,far,dim;void main(){float k=exp(-s*s*4.)*dim;gl_FragColor=vec4(vec3(2.6,.07,.035)*k*(.03+.2*exp(-far*.11)),1.);}'}))
  const dot=new T.Mesh(dotGeo,new T.ShaderMaterial({...base,uniforms:u,
   vertexShader:`uniform vec3 b;varying vec2 q;void main(){vec3 P=(viewMatrix*vec4(b,1.)).xyz;float z=max(.01,-P.z);P*=1.-min(.4,(.02+z*.004)/z);q=position.xy;
    P.xy+=q*(.012+z*.021/projectionMatrix[1][1]);gl_Position=projectionMatrix*vec4(P,1.);}`,
   fragmentShader:'varying vec2 q;void main(){float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(vec3(2.6,.1,.06)*smoothstep(.075,.03,d)+vec3(1.5,.04,.02)*exp(-d*9.)*(1.-d),1.);}'}))
  for(const o of [beam,dot]){o.frustumCulled=false;o.visible=false;o.renderOrder=6;scene.add(o)}
  return {beam,dot,u,at:-1,hit:false,d:0}
 }
 const get=n=>{while(pool.length<=n)pool.push(make());return pool[n]}
 // How far the light gets: the ground, walls, trees, then anyone in the way.
 function reach(o,v,limit,skip){
  let best=surfaceShot(o,v,limit).distance
  const ray=new T.Ray(o,v),near=[...actors.slice(1),...(basin?.pvp?Arena.others().map(p=>p.avatar):[])]
  for(const a of near){
   if(!a||a===skip||a.hp<=0||!a.root.visible)continue
   const h=clothRay(a,ray,best);if(h&&h.distance<best)best=h.distance
  }
  if(skip&&player.hp>0){ // someone else's laser on this player
   const c=player.root.position.clone();c.y+=1.05
   const t=c.clone().sub(o).dot(v)
   if(t>.5&&t<best){c.addScaledVector(v,-t).sub(o);if(hypot(c.x,c.z)<.27&&abs(c.y)<.8)best=t-.2}
  }
  return best
 }
 function show(l,a,o,v,limit){
  l.u.a.value.copy(a);l.u.b.value.copy(o).addScaledVector(v,l.hit?l.d:min(limit,70))
  l.beam.visible=true;l.dot.visible=l.hit
 }
 const ready=()=>state==='play'&&(compactActive||GunParts.on[0]?.laser)&&GunParts.laser(propIndex)&&weapon===2&&!unarmed&&overlay.visible&&(compactActive?viewRig:rig).visible&&!carrying&&!(reload>0)&&!(inspection>0)&&swap<.1&&runWeight<.4&&!meleeFX&&!collapse&&!rolling&&!traversal&&!useFX&&!restingAt&&!stride.swim&&!Campaign.cinematic&&!Skydive.cinema
 let clock=0
 function frame(){
  let n=0
  if(ready()){
   const m=GunParts.held(propIndex),p=m?.userData.laser
   if(p){
    const l=get(n++),limit=gunReachOf(propIndex),k=Math.tan(camera.fov*PI/360)/Math.tan(handCam.fov*PI/360)
    m.updateWorldMatrix(true,false);m.localToWorld(start.set(p[0],p[1],p[2]))
    // The gun is drawn with its own lens: start where the unit is seen.
    start.x*=k;start.y*=k;start.applyMatrix4(camera.matrixWorld)
    from.setFromMatrixPosition(camera.matrixWorld);dir.copy(weaponSpring.direction())
    // The ray through the whole map is the dear part: every third frame is
    // plenty, as the dot always rides the line the gun points along now.
    if(l.who!==player||clock%3===0){l.who=player;l.d=reach(from,dir,limit,null);l.hit=l.d<limit-.1}
    show(l,start,from,dir,limit)
   }
  }
  clock++
  // A rival's laser is the one on their own gun.
  const lit=(a,i)=>basin?.pvp?GunParts.sum(i,a.who?.fits?.[i]).laser:gunScoped.has(i)
  const mates=state!=='play'?[]:basin?.pvp?Arena.others().map(p=>p.avatar):basinPeer?[basinPeer]:[]
  for(const a of mates){
   if(!a)continue
   const i=a.shownGun,q=a.root.position
   if(a.hp<=0||a.fall||!a.root.visible||!a.prop?.visible||!lit(a,i)||a.reloadPose||a.stowed||abs(q.x)<12&&abs(q.z-3)<49&&q.y<-.37)continue // not while swimming (stride.js)
   const m=a.models?.clones[i],p=m?.userData.laser||GunParts.model(i)?.userData.laser
   if(!m||!p)continue
   const l=get(n++),limit=gunReach[i]
   from.set(q.x,q.y+1.645*(1-.32*(a.lowPose||0)),q.z)
   dir.set(0,0,-1).applyEuler(turn.set(a.lookPitch||0,a.root.rotation.y,0,'YXZ'))
   // Other people's lasers are measured every sixth frame.
   if(l.who!==a||(clock+n)%6===0){l.who=a;l.d=reach(from,dir,limit,a);l.hit=l.d<limit-.1}
   m.updateWorldMatrix(true,false);m.localToWorld(start.set(p[0],p[1],p[2]))
   show(l,start,from,dir,limit)
  }
  for(;n<pool.length;n++){const l=pool[n];l.beam.visible=l.dot.visible=false;l.who=null}
 }
 return {frame,ready,pool}
})()
