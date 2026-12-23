// Blood on upright surfaces after it has landed: it gathers, runs down in thin
// lines that slow as they thin out, and a body sliding down a wall drags a
// smear behind it. Graphic only. Fixed pools, one draw call each.
const WallBlood=(()=>{
 const R=ImpactFX.R,RUNS=150,SMEARS=14,runs=[],smears=[];let runMesh=null,runAt=0,smearAt=0
 const o=new T.Object3D(),z=new V(0,0,1)
 const paint=(w,h,fn)=>std(0xffffff,{map:canvasTex(w,h,fn),transparent:true,depthWrite:false,roughness:.24,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})
 function make(){
  // A run is thin at the top and ends in a heavy bead.
  const mat=ImpactFX.instanced(paint(32,256,c=>{const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(74,6,7,.35)');g.addColorStop(.5,'rgba(86,7,8,.82)');g.addColorStop(1,'rgba(70,4,6,.96)');c.fillStyle=g;c.beginPath();c.moveTo(13,0);c.bezierCurveTo(11,110,12,190,8,232);c.arc(16,238,9,PI*.9,PI*.1,true);c.bezierCurveTo(20,190,21,110,19,0);c.fill()}))
  runMesh=ImpactFX.pool(new T.PlaneGeometry(1,1).translate(0,-.5,0),mat,RUNS);runMesh.renderOrder=4
 }
 function run(p,n,len,w,delay=0){
  if(!runMesh)make()
  const i=runAt++%RUNS;runs[i]={p:p.clone().addScaledVector(n,.005),n:n.clone(),len,w,t:-delay,span:R(2.2,5.5)*(.5+len),done:false};runMesh.count=min(RUNS,max(runMesh.count,i+1));runMesh.setMatrixAt(i,ImpactFX.HIDE);runMesh.instanceMatrix.needsUpdate=true
 }
 // The runs from one splash of `size` metres.
 function drip(point,n,size){
  if(abs(n.y)>.45||(prefs.effects|0)<2)return
  const side=new V(-n.z,0,n.x).normalize(),k=Math.round(2+size*7)
  for(let i=0;i<k;i++){const across=R(-.34,.34)*size,top=point.clone().addScaledVector(side,across);top.y-=R(-.12,.2)*size
   // Not past the edge of what it landed on.
   const floor=solidY(top.x+n.x*.1,top.z+n.z*.1,top.y+.1),len=min(R(.12,.62)*(.5+size),max(0,top.y-floor-.01));if(len>.04)run(top,n,len,R(.008,.017),R(.15,.9))}
 }
 // Called for a falling body: once it leans on a wall, the mark follows it down.
 const probe=new V()
 function lean(a,f){
  if((prefs.effects|0)<2||a.player)return
  const chest=f.nodes.Neck.p
  if(f.smear){const s=f.smear;if(!s.mesh.visible||f.landed)return;if(s.off||chest.clone().sub(s.p).dot(s.n)>.5){s.off=true;return}const low=min(s.low,chest.y-.12);if(low<s.low){s.low=low;fit(s)}return}
  if((f.leanTry=(f.leanTry||0)+1)%5||f.leanTry>90||f.heading.lengthSq()<.1)return
  const from=probe.copy(chest).lerp(f.nodes.Hips.p,.3),c=surfaceShot(from.clone(),f.heading.clone(),.42)
  if(c.distance>=.41||abs(c.n.y)>.35||c.kind==='earth'||c.kind==='water')return
  const s=smears[smearAt%SMEARS]??(smears[smearAt%SMEARS]={mesh:mesh(scene,new T.PlaneGeometry(1,1),Radiance.light(paint(128,256,c2=>{
   // Overlapping soft drags, heaviest in the middle, ragged at the bottom.
   for(let i=0;i<90;i++){const u=(i*.618)%1,x=64+(u-.5)*96*(.55+.45*((i*.31)%1)),off=abs(x-64)/52,top=8+30*off*off+22*((i*.37)%1),end=256-(24+120*off)*((i*.53)%1),w=3+13*((i*.71)%1),k=.2*(1-off*.75),g=c2.createLinearGradient(0,top,0,end)
    g.addColorStop(0,'rgba(70,5,6,0)');g.addColorStop(.12,`rgba(74,5,6,${k})`);g.addColorStop(.6,`rgba(70,5,6,${k*.7})`);g.addColorStop(1,'rgba(64,4,5,0)');c2.fillStyle=g
    for(const e of [1,.6,.3]){c2.globalAlpha=.55;c2.fillRect(x-w*e/2,top,w*e,end-top)}}
   c2.globalAlpha=1})))});smearAt++
  s.p=from.clone().addScaledVector(f.heading,c.distance).addScaledVector(c.n,.006);s.n=c.n.clone();s.top=s.p.y+.16;s.low=s.p.y-.08;s.w=R(.3,.42);s.off=false;s.born=elapsed;s.mesh.visible=true;s.mesh.renderOrder=3;s.mesh.raycast=()=>{};s.mesh.quaternion.setFromUnitVectors(z,s.n);fit(s);f.smear=s
  drip(s.p,s.n,.35);ImpactFX.sound('hitDirt',s.p,.6,20,.6)
 }
 function fit(s){s.mesh.position.set(s.p.x,(s.top+s.low)/2,s.p.z);s.mesh.scale.set(s.w,s.top-s.low,1)}
 function step(dt){
  let moved=false
  for(let i=0;i<runs.length;i++){const r=runs[i];if(!r||r.done)continue
   r.t+=dt;if(r.t<0)continue
   moved=true;const k=min(1,r.t/r.span);if(k===1)r.done=true
   o.position.copy(r.p);o.quaternion.setFromUnitVectors(z,r.n);o.scale.set(r.w,max(.004,r.len*(1-(1-k)**2.6)),1);o.updateMatrix();runMesh.setMatrixAt(i,o.matrix)}
  if(moved)runMesh.instanceMatrix.needsUpdate=true
 }
 // Whatever was on a chunk of wall that has gone goes with it.
 function drop(p,r=.34){
  runs.forEach((q,i)=>{if(q&&q.p.distanceTo(p)<r){q.done=true;runMesh.setMatrixAt(i,ImpactFX.HIDE);runMesh.instanceMatrix.needsUpdate=true}})
  for(const s of smears)if(s?.mesh.visible&&s.mesh.position.distanceTo(p)<r+.1)s.mesh.visible=false
  for(const s of wallSplats)if(s?.live&&s.mesh.position.distanceTo(p)<r){s.live=false;s.mesh.visible=false}
 }
 function clear(){runs.length=0;runAt=0;if(runMesh)runMesh.count=0;for(const s of smears)s.mesh.visible=false}
 // The fine red cloud that hangs where a round went in and out.
 function mist(at,dir,power,head){
  const mode=prefs.effects|0;if(!mode||at.distanceTo(camera.position)>45)return
  const n=(mode>1?head?9:5:2),c=head?0x5e0b0c:0x4e090b
  for(let i=0;i<n;i++){const back=i%4===3,v=dir.clone().multiplyScalar(back?-R(.3,1):R(.8,3.2)*power).add(new V(R(-.45,.45),R(-.1,.55),R(-.45,.45)));ImpactFX.puff(at,v,R(.14,.3)*(head?1.35:1)*power,R(.35,.95),c,mode>1?R(.3,.55):.25,2.4)}
  const d=at.distanceTo(camera.position);if(d<2.4)Lens.blood(clamp(1.3-d*.45)*(head?1.5:1))
 }
 return {drip,lean,step,drop,clear,mist,get stats(){return {runs:runs.filter(Boolean).length,smears:smears.filter(s=>s.mesh.visible).length}}}
})()
