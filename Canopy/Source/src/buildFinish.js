// What makes a building look lived in. Everything merged by consolidate() gets
// three things from here: weather and wear in its shading, edges that catch the
// light, and contact shadow baked from its real shape. The shadow is worked out
// a few milliseconds at a time, nearest building first, into one shared volume.
const BuildFinish=(()=>{
 // mud at the foot, rain streaks, rust, moss; then edge wear, and the bare colour under it
 const kinds={
  weathered_planks:{a:[.8,.42,0,.34],edge:.6,bare:0xb9a184},wooden_rough_planks:{a:[.7,.32,0,.3],edge:.6,bare:0xc0a680},
  rusty_corrugated_iron:{a:[.35,.75,.8,.1],edge:.3,bare:0x8d8983},concrete_wall_007:{a:[1,.95,.16,.6],edge:.5,bare:0xb9b4a4},
  cracked_concrete_wall:{a:[1,1,.12,.5],edge:.55,bare:0xd4cdb9},hessian_380:{a:[.35,.12,0,.12],edge:0,bare:0x8b8268}}

 // ---------- contact shadow volumes
 const SX=64,SY=32,SZ=64,NX=2,NY=8,NZ=6,W=SX*NX,H=SY*NY,D=SZ*NZ,MOST=15
 const data=new Uint8Array(W*H*D).fill(255),volume=new T.Data3DTexture(data,W,H,D)
 volume.format=T.RedFormat;volume.type=T.UnsignedByteType;volume.minFilter=volume.magFilter=T.LinearFilter;volume.unpackAlignment=1;volume.needsUpdate=true
 const jobs=[];let used=0,job=null,fresh=0
 const uniforms={ageVolume:{value:volume},ageNoise:{value:null}}

 function shade(s,k){
  uniforms.ageNoise.value??=GunFinish.pattern()
  Object.assign(s.uniforms,uniforms,Radiance.uniforms,{ageCurved:{value:k.curved?1:0},ageLook:{value:new T.Vector4(...k.a)},ageEdge:{value:new T.Vector4(...new T.Color(k.bare).toArray(),k.edge)}})
  s.vertexShader='attribute vec4 rim,aged;varying vec4 vRim,vAged;varying vec3 vAgeW,vAgeN;\n'+s.vertexShader.replace('#include <project_vertex>','vRim=rim;vAged=aged;vAgeW=(modelMatrix*vec4(transformed,1.)).xyz;vAgeN=normalize(mat3(modelMatrix)*objectNormal);\n#include <project_vertex>')
  s.fragmentShader=Radiance.head+`
   varying vec4 vRim,vAged;varying vec3 vAgeW,vAgeN;uniform sampler3D ageVolume;uniform sampler2D ageNoise;uniform vec4 ageLook,ageEdge;uniform float ageCurved;
   float ageOpen(){return vAged.x<0.?1.:texture(ageVolume,vAged.xyz).r;}
   float ageBorder(){return min(min(vRim.x,vRim.z-vRim.x),min(vRim.y,vRim.w-vRim.y));}
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float ageWorn=0.,ageWet=0.;
    {vec3 n=normalize(vAgeN);float wall=1.-smoothstep(.35,.8,abs(n.y)),run=vAgeW.x*abs(n.z)+vAgeW.z*abs(n.x),h=vAged.w,open=ageOpen();
    // On a curved plate a blend by facing swirls: take the nearer axis whole.
    if(ageCurved>.5)run=abs(n.x)>.5*abs(n.z)?vAgeW.z:vAgeW.x;
    vec2 flat2=mix(vec2(run,vAgeW.y),vAgeW.xz,1.-wall);
    if(ageCurved>.5)flat2=abs(n.y)>.62?vAgeW.xz:vec2(run,vAgeW.y);
    vec4 big=texture2D(ageNoise,flat2*.17),near=texture2D(ageNoise,flat2*.83+.31);
    // No two boards and no two metres of wall are quite the same tone.
    diffuseColor.rgb*=.93+.42*big.b-.1*near.r;
    // Rain runs down from the eaves and dries in streaks.
    float streak=smoothstep(.5,.66,texture2D(ageNoise,vec2(run*.9,vAgeW.y*.055+run*.02)).b)*wall*ageLook.y*smoothstep(-.1,1.1,h)*(.45+.55*near.b);
    diffuseColor.rgb*=1.-.46*streak;
    vec3 rust=mix(vec3(.21,.075,.026),vec3(.36,.15,.05),near.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,rust*(.7+.6*big.b),ageLook.z*clamp(smoothstep(.5,.7,big.b+.18*near.b)+.55*streak,0.,1.)*.62);
    // Mud splashed up from the ground, soot and dust in the corners.
    float mud=(1.-smoothstep(.02,.16+.75*big.b,h+.16*near.r-.06))*wall*ageLook.x;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.062,.038)*(.75+.5*near.r),mud*.78);
    float corner=1.-smoothstep(.2,.72,open+.16*(near.b-.5));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.46,.4),corner*.36*(.35+.65*ageLook.x));
    float green=ageLook.w*smoothstep(.52,.7,big.b+.3*(near.b-.5)+.12*step(.6,n.y))*(1.-smoothstep(.25,1.15,h))*smoothstep(.3,.75,open);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.083,.026)*(.7+.7*near.r),green*.75);
    // Corners of boards and blocks are rubbed bare in places.
    float lip=ageBorder();ageWorn=(1.-smoothstep(.002,.016,lip+.013*(near.b-.5)))*smoothstep(.4,.6,big.b+.35*near.r-.08)*ageEdge.w*(1.-mud);
    diffuseColor.rgb=mix(diffuseColor.rgb,ageEdge.rgb*(.62+.4*near.r),ageWorn*.8);
    ageWet=max(mud*.5,streak*.3);}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor-.22*ageWet+.1*ageWorn,.2,1.);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {// Edges are rounded over the last centimetre, in shading only.
     float lip=ageBorder();
     if(lip<.011&&vRim.z<8.5){
      vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
      vec3 lean=sign(det)*(dFdx(lip)*r1+dFdy(lip)*r2)/max(1e-9,abs(det));
      float q=1.-lip/.011;normal=normalize(normal-lean*q*q*.95);
     }}`)
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
    {float o=ageOpen(),ao=mix(.56,1.,smoothstep(.08,.66,o));
    reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.8,1.,ao);}
    `+Radiance.use('vAgeW','normalize(vAgeN)*(gl_FrontFacing?1.:-1.)'))
 }
 function age(mat,name){const k=kinds[name];if(!k)return mat;mat.userData.aged=name;mat.onBeforeCompile=s=>shade(s,k);mat.customProgramCacheKey=()=>'aged';return mat}
 const apply=(s,mat)=>{const k=kinds[mat.userData.aged];if(k)shade(s,k)}

 // ---------- called while a building is merged
 // Where each corner of a plain box sits on its face, in metres, so the shader
 // knows how far any point is from an edge. Everything else has no edges.
 function rim(source,geo,matrix){
  const n=geo.attributes.position.count,out=new Float32Array(n*4)
  if(source.type!=='BoxGeometry'||source.attributes.position.count!==24||!source.index){for(let i=0;i<n;i++)out.set([9,9,18,18],i*4);return out}
  const p=source.attributes.position,a=new V(),b=new V(),c=new V(),per=[]
  for(let f=0;f<6;f++){
   a.fromBufferAttribute(p,f*4).applyMatrix4(matrix);b.fromBufferAttribute(p,f*4+1).applyMatrix4(matrix);c.fromBufferAttribute(p,f*4+2).applyMatrix4(matrix)
   const w=a.distanceTo(b),h=a.distanceTo(c);per.push([0,h,w,h],[w,h,w,h],[0,0,w,h],[w,0,w,h])
  }
  const id=source.index.array;for(let i=0;i<n;i++)out.set(per[id[i]],i*4)
  return out
 }
 // One slot of the volume per building small enough to be worth it.
 function place(g,list){
  g.updateMatrixWorld(true)
  const box=new T.Box3(),v=new V(),m3=new T.Matrix3().getNormalMatrix(g.matrixWorld),nrm=new V()
  for(const {geo} of list){geo.computeBoundingBox();box.union(geo.boundingBox.clone().applyMatrix4(g.matrixWorld))}
  const size=box.getSize(new V()),fits=!g.userData.dynamic&&used<NX*NY*NZ&&size.x<MOST&&size.z<MOST&&size.y<9&&size.x*size.z>6
  const cell=new V(size.x/(SX-4),size.y/(SY-4),size.z/(SZ-4)).max(new V(.05,.05,.05)),slot=fits?used++:-1
  const o=slot<0?null:[slot%NX*SX,(Math.floor(slot/NX)%NY)*SY,Math.floor(slot/NX/NY)*SZ],foot=g.position.y||g.position.x?g.position.y:null
  for(const {geo} of list){
   const p=geo.attributes.position,n=geo.attributes.normal,out=new Float32Array(p.count*4)
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(g.matrixWorld);nrm.fromBufferAttribute(n,i).applyMatrix3(m3).normalize()
    out[i*4+3]=v.y-(foot??skinY(v.x,v.z))
    if(!o){out[i*4]=-1;continue}
    out[i*4]=(o[0]+2+(v.x-box.min.x)/cell.x+nrm.x*1.3)/W;out[i*4+1]=(o[1]+2+(v.y-box.min.y)/cell.y+nrm.y*1.3)/H;out[i*4+2]=(o[2]+2+(v.z-box.min.z)/cell.z+nrm.z*1.3)/D
   }
   geo.setAttribute('aged',new T.BufferAttribute(out,4))
  }
  if(o)jobs.push({o,box,cell,g,at:box.getCenter(new V()),geos:list.map(l=>l.geo)})
 }
 // ---------- the work itself, in slices
 const rays=[];for(let i=0;i<18;i++){const y=1-2*(i+.5)/18,r=Math.sqrt(1-y*y),a=i*2.39996;rays.push([r*Math.cos(a),y,r*Math.sin(a)])}
 function *solve({o,box,cell,g,geos}){
  const N=SX*SY*SZ,solid=new Uint8Array(N),at=(i,j,k)=>i+SX*(j+SY*k),v=[new V(),new V(),new V()],q=new V()
  let n=0
  for(const geo of geos){
   const p=geo.attributes.position,mat=g.matrixWorld
   for(let t=0;t<p.count;t+=3){
    for(let i=0;i<3;i++){v[i].fromBufferAttribute(p,t+i).applyMatrix4(mat).sub(box.min).divide(cell).addScalar(2)}
    const L=Math.max(v[0].distanceTo(v[1]),v[0].distanceTo(v[2]),v[1].distanceTo(v[2])),s=Math.min(110,Math.ceil(L*1.4)||1)
    for(let i=0;i<=s;i++)for(let j=0;j<=s-i;j++){const a=i/s,b=j/s;q.copy(v[0]).multiplyScalar(1-a-b).addScaledVector(v[1],a).addScaledVector(v[2],b);const x=q.x|0,y=q.y|0,z=q.z|0;if(x>=0&&y>=0&&z>=0&&x<SX&&y<SY&&z<SZ)solid[at(x,y,z)]=1}
    n+=s*s;if(n>2500){n=0;yield}
   }
  }
  const reach=1.5,base=0
  for(let k=0;k<SZ;k++){
   for(let j=0;j<SY;j++){for(let i=0;i<SX;i++){
    let open=0
    if(!solid[at(i,j,k)])for(const [dx,dy,dz] of rays){
     const ax=dx/cell.x,ay=dy/cell.y,az=dz/cell.z,step=1/Math.max(Math.abs(ax),Math.abs(ay),Math.abs(az));let free=1
     for(let d=step;d<reach;d+=step){const x=Math.round(i+ax*d),y=Math.round(j+ay*d),z=Math.round(k+az*d);if(x<0||z<0||y>=SY||x>=SX||z>=SZ)break;if(y<base||solid[at(x,y,z)]){free=d/reach;break}}
     open+=free
    }
    data[o[0]+i+W*(o[1]+j+H*(o[2]+k))]=solid[at(i,j,k)]?70:Math.min(255,open/rays.length*255)
   }
   yield}
  }
 }
 // Small bites while playing. Most of it is done in the menus, all over the map.
 function step(budget=state==='play'?1:$('pvpRoom').hidden?30:4){
  const end=performance.now()+budget
  while(performance.now()<end){
   if(!job){
    if(!jobs.length)break
    let best=0,near=1e9;for(const [i,j] of jobs.entries()){const d=j.at.distanceToSquared(camera.position);if(d<near){near=d;best=i}}
    if(state==='play'&&near>130*130)break
    job=solve(jobs.splice(best,1)[0])
   }
   if(job.next().done){job=null;fresh++}
  }
  // The whole volume goes up at once, so wait for a few or for the last.
  if(fresh&&(fresh>2||!job)){fresh=0;volume.needsUpdate=true}
 }
 return {age,apply,rim,place,step,kinds,get left(){return jobs.length+(job?1:0)},get used(){return used}}
})()

// ---- Things people left ------------------------------------------------------
// Small set pieces, each placed whole. They are merged with the room they stand
// in, so they cost no extra draw calls beyond a few shared materials.
const Clutter=(()=>{
 let M=null
 const mats=()=>M??={enamel:std(0xd8d3c0,{roughness:.34}),tin:std(0x8f9391,{metalness:.75,roughness:.42}),paper:std(0xcfc3a0,{roughness:.95,side:T.DoubleSide}),bottle:std(0x2c4a30,{roughness:.12,metalness:.1}),
  boot:std(0x2b2119,{roughness:.7}),cord:std(0x15130f,{roughness:.9}),food:std(0x8a5a2e,{roughness:.85}),cloth:std(0x7d8a86,{map:maps.hessian_380_diff_1k,roughness:1,side:T.DoubleSide}),soot:std(0x15120f,{roughness:1})}
 const cyl=(g,m,x,y,z,r,h,n=14,r2=r)=>mesh(g,new T.CylinderGeometry(r2,r,h,n),m,x,y+h/2,z)
 const at=(g,x,y,z,a=0)=>{const s=group(g,x,y,z);s.rotation.y=a;return s}
 const sheet=(g,x,y,z,a,w=.21,h=.29)=>{const o=mesh(g,new T.PlaneGeometry(w,h,3,3),mats().paper,x,y,z),p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.012*sin(p.getX(i)*19+a*7)*sin(p.getY(i)*14+a));o.geometry.computeVertexNormals();o.rotation.set(-PI/2,0,a);return o}
 const bottle=(g,x,y,z,s=1,down=false)=>{const b=at(g,x,y,z),m=mats().bottle;cyl(b,m,0,0,0,.037*s,.17*s);cyl(b,m,0,.17*s,0,.037*s,.04*s,14,.013*s);cyl(b,m,0,.2*s,0,.013*s,.07*s);if(down){b.rotation.set(0,x*9,PI/2);b.position.y+=.037*s}return b}
 const sets={
  meal(g,x,y,z,a){const s=at(g,x,y,z,a),m=mats();cyl(s,m.enamel,0,0,0,.085,.012,20,.115);ell(s,m.food,.02,.022,.01,.052,.018,.04);ell(s,m.food,-.04,.018,-.02,.022,.012,.02)
   const f=at(s,.16,.004,.02,.3);box(f,m.tin,0,0,0,.012,.004,.17,.001);cyl(s,m.tin,-.17,0,-.05,.04,.085,16);const o=cyl(s,m.enamel,-.16,0,.1,.036,.08,16);o.rotation.x=PI/2-.02;o.position.y=.037;bottle(s,.2,0,-.12)},
  radio(g,x,y,z,a){const s=at(g,x,y,z,a),m=mats();box(s,canvasCloth,0,.16,0,.46,.32,.26,.012);box(s,blackMetal,0,.17,.132,.41,.26,.014,.004);for(const [i,r] of [[-.13,.04],[0,.026],[.13,.04]]){const k=cyl(s,m.tin,i,0,0,r,.024,18);k.rotation.x=PI/2;k.position.set(i,.12,.15)}
   box(s,m.enamel,0,.235,.141,.3,.07,.006,.002);for(let i=0;i<9;i++)box(s,blackMetal,-.12+i*.03,.235,.146,.003,.03+.02*(i%3===0),.003,.001)
   cable(s,m.cord,[[.2,.08,.13],[.32,.02,.2],[.36,.012,.05],[.28,.012,-.1],[.4,.012,-.18]],.005);const h=at(s,.36,.02,.1,.6);cyl(h,blackMetal,0,0,-.06,.033,.022);cyl(h,blackMetal,0,0,.06,.033,.022);box(h,blackMetal,0,.03,0,.02,.018,.15,.004);tube(s,m.tin,new V(-.19,.32,-.08),new V(-.24,1.12,-.12),.004,.002);sheet(s,-.36,.006,.08,.4);sheet(s,-.39,.012,.04,-.2)},
  boots(g,x,y,z,a){const s=at(g,x,y,z,a),m=mats();for(const [i,r,l] of [[-.075,.1,0],[.08,-.28,1]]){const b=at(s,i,0,.02*l,r);box(b,m.boot,0,.035,-.06,.092,.07,.2,.028);box(b,m.boot,0,.006,-.03,.1,.016,.27,.006);box(b,m.boot,0,.13,.045,.088,.2,.1,.03);if(l){b.rotation.set(0,r,1.45);b.position.y=.05}}},
  bed(g,x,y,z){const m=mats(),s=at(g,x,y,z);for(let i=0;i<6;i++){const o=box(s,m.cloth,-.1+.16*sin(i*2.1),.03+.018*i,.2-.12*i,.5+.12*cos(i*1.7),.05,.19,.024);o.rotation.set(.12*sin(i*3),.5*sin(i*1.3),.1*cos(i*2))}
   sheet(s,.2,.11,-.5,.5,.1,.14);ell(s,iron,-.28,.12,-.62,.13,.1,.15)},
  washing(g,x0,x1,y,z){const m=mats(),pts=[];for(let i=0;i<=8;i++){const u=i/8;pts.push([mix(x0,x1,u),y-.16*sin(PI*u),z])}cable(g,m.cord,pts,.004)
   for(const [u,w,h,t] of [[.2,.42,.55,m.cloth],[.44,.24,.34,canvasCloth],[.62,.5,.62,burlap],[.83,.2,.3,m.cloth]]){const o=mesh(g,new T.PlaneGeometry(w,h,8,6),t,mix(x0,x1,u),y-.16*sin(PI*u)-h/2,z),p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.035*sin(p.getX(i)*17+u*9)*(.5-p.getY(i)/h));o.geometry.computeVertexNormals();for(const k of [-1,1])box(g,splitWood,mix(x0,x1,u)+k*w*.36,y-.16*sin(PI*u),z,.012,.05,.018,.003)}},
  cooking(g,x,y,z,a){const s=at(g,x,y,z,a),m=mats();for(let i=0;i<5;i++){const b=box(s,cement,.15*cos(i*TAU/5),.045,.15*sin(i*TAU/5),.13,.09,.08,.02);b.rotation.y=-i*TAU/5}cyl(s,m.soot,0,0,0,.13,.02,12);cyl(s,m.tin,0,.1,0,.1,.13,18,.112);cyl(s,m.soot,0,.215,0,.1,.006,18);const h=mesh(s,new T.TorusGeometry(.11,.004,6,20,PI),m.tin,0,.23,0);h.rotation.y=.6;box(s,m.tin,.12,.235,.05,.16,.01,.026,.003).rotation.z=.4},
  litter(g,x,y,z,n,w,d){const m=mats();for(let i=0;i<n;i++){const X=x+w*sin(i*2.7+x),Z=z+d*cos(i*1.9+z);if(i%4<2)sheet(g,X,y+.008+.001*i,Z,i*1.3);else if(i%4===2)bottle(g,X,y,Z,.9,true);else{const o=cyl(g,m.tin,X,y,Z,.034,.09,12);o.rotation.set(PI/2,0,i);o.position.y=y+.034}}},
  // Boards and a sheet of iron nailed over a hole, bent nails and all.
  patch(g,x,y,z,a,n=0){const s=at(g,x,y,z,a);const t=box(s,iron,0,0,.012,.74,.56,.012,.002);t.rotation.z=.06+.1*sin(n);for(let i=0;i<3;i++){const b=part(s,splitWood,.04*sin(i*3+n),-.2+i*.2,.034,.92-.14*i,.1,.026,0,false,-.09+.11*i);for(const k of [-.38,.36])cyl(s,blackMetal,k+b.position.x,0,0,.006,.012,6).position.set(k+b.position.x,b.position.y,.052)}},
  wires(g,list){for(const p of list)cable(g,mats().cord,p,.006)},
  hooks(g,x,y,z,a){const s=at(g,x,y,z,a),m=mats();part(s,splitWood,0,0,.02,.9,.07,.03);for(const i of [-.33,0,.33])cyl(s,blackMetal,i,-.03,.05,.006,.05,6);const c=mesh(s,new T.PlaneGeometry(.44,.82,8,8),canvasCloth,-.33,-.42,.09),p=c.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*(.72+.3*(.5-p.getY(i)/.82)),p.getY(i),.06*cos(p.getX(i)*9)+.02*sin(p.getX(i)*31));c.geometry.computeVertexNormals();ell(s,canvasCloth,.33,-.06,.1,.14,.08,.16);cable(s,m.cord,[[0,-.03,.06],[.07,-.3,.07],[0,-.46,.07],[-.07,-.3,.07],[0,-.03,.06]],.009)},
  bucket(g,x,y,z){const m=mats();cyl(g,m.tin,x,y,z,.11,.24,18,.14);cyl(g,m.soot,x,y+.2,z,.125,.006,18);mesh(g,new T.TorusGeometry(.138,.004,6,18,PI),m.tin,x,y+.24,z).rotation.set(.9,.3,0);tube(g,splitWood,new V(x+.2,y,z+.05),new V(x+.36,y+1.3,z-.12),.014)}
 }
 // Every house gets a different mix from its number; the layout never blocks a
 // path or a supply, and nothing here has a collider.
 function house(c,g){
  const keep=seed,k=Number(c.tag)||0,cell=c.kind==='cells';seed=7301+k*97
  if(cell){sets.litter(g,0,0,1.2,6,1.3,.7);sets.bucket(g,-3.35,0,-2.5);sets.bed(g,2.79,.63,-1.5);sets.boots(g,2.1,0,-2.35,.8);sets.hooks(g,3.69,1.72,1.2,-PI/2);sets.meal(g,-2.2,.872,1.95,.5)}
  else{
   sets.meal(g,.82,.872,-2.5,.3);sets.radio(g,-2.38,1.238,1.98,PI+.12);sets.bed(g,2.92,.63,-1.28);sets.boots(g,2.2,0,-.75,1.1+k);sets.litter(g,.2,.006,.7,5+k%4,1.5,.9)
   if(k%2)sets.washing(g,1.7,3.6,2.28,-2.62);else sets.hooks(g,1.9,1.78,-2.9,0)
   if(k%3===0)sets.cooking(g,-3.2,0,.35,.4);else sets.bucket(g,3.4,0,1.05)
  }
  // Lamp cord along the beam, down the wall and out.
  sets.wires(g,[[[0,2.5,.12],[.9,2.49,.14],[2,2.47,.1],[3.66,2.49,.12],[3.68,2.1,.2],[3.69,1.9,1.15]],[[-3.9,2.3,3.1],[-4.02,1.6,2.96],[-3.98,.7,3.02],[-4.05,.06,2.8]]])
  sets.patch(g,-3.94,1.5,-2.1,-PI/2,k);sets.patch(g,1.8+.6*sin(k),1.35,-3.12,PI,k+2)
  if(k%2===0)sets.patch(g,3.94,1.3,2.15,PI/2,k+4)
  seed=keep
 }
 return {house,sets}
})()
