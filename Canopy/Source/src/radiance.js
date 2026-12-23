// 2.26: light that has been somewhere. The big PvP maps have deep rooms, and the
// plain sky light reaches into those as if the walls were not there. When such a
// map is built its solid blocks are cut into small cells, and for a grid of
// points through it this works out, once:
//  r  how much of the sky a point can see, softened through doors and windows
//  g  sunlight thrown back by what the sun falls on (the shadow sun never moves)
//  b  warm lamps, a cool lamps, each stopped by walls
// Surfaces add that up in their shading. Outside the map it does nothing.
const Radiance=(()=>{
 const blank=new T.Data3DTexture(new Uint8Array([255,0,0,0]),1,1,1);blank.format=T.RGBAFormat;blank.needsUpdate=true
 const uniforms={giMap:{value:blank},giMin:{value:new V()},giSize:{value:new V(1,1,1)},giOn:{value:0},
  // Last Stop: how bright the lamps burn now, the passing train's headlamp (x,y,z,
  // strength), its way, whether it is in, its middle and half length, and the room
  // those two light (x from, x to, ceiling, floor).
  giLamp:{value:1},giBeam:{value:new T.Vector4()},giRun:{value:new T.Vector4()},giRoom:{value:new T.Vector4()}}
 const head=`precision highp sampler3D;uniform sampler3D giMap;uniform vec3 giMin,giSize;uniform float giOn,giLamp;uniform vec4 giBeam,giRun,giRoom;
  vec3 giTrain(vec3 p,vec3 n){if(giBeam.w<=0.||p.x<giRoom.x||p.x>giRoom.y||p.y>giRoom.z+3.4)return vec3(0.);
   float under=p.y<giRoom.z?1.:.16;vec3 d=p-giBeam.xyz;float f=d.z*giRun.x;vec3 c=vec3(0.);
   if(f>.2){float side=length(d.xy)/(1.5+f*.42);c+=vec3(1.,.95,.84)*giBeam.w*26./(1.+f*f*.016)*(1.-smoothstep(.35,1.,side))*(.12+max(0.,dot(n,-normalize(d))));}
   if(giRun.y>.5){float z=p.z-giRun.z,a=abs(p.x-giBeam.x),in1=1.-smoothstep(giRun.w-1.,giRun.w+2.5,abs(z));float bands=smoothstep(.18,.3,abs(fract(z/1.62)-.5));float face=max(0.,dot(n,normalize(vec3(giBeam.x-p.x,giRoom.w+1.4-p.y,0.))));c+=vec3(1.,.86,.62)*in1*(.35+.65*bands)*(.15+face)*5.5/(1.+a*a*.09);}
   return c*under;}
  vec4 giAt(vec3 p,vec3 n){vec3 q=(p+n*.34-giMin)/giSize;if(giOn<.5||any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return vec4(1.,0.,0.,0.);return texture(giMap,q);}
 `
 const use=(at,normal)=>`{vec4 gi=giAt(${at},${normal});
   reflectedLight.indirectDiffuse*=mix(.1,1.,gi.r);reflectedLight.indirectSpecular*=mix(.06,1.,gi.r*gi.r);
   #if NUM_DIR_LIGHTS>0
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*RECIPROCAL_PI*directionalLights[0].color*gi.g*.95;
   #endif
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*RECIPROCAL_PI*((gi.b*vec3(5.2,3.3,1.65)+gi.a*vec3(2.9,3.5,4.2))*giLamp+giTrain(${at},${normal}));}`
 // Any plain material, for the pieces BuildFinish does not shade.
 function light(m){
  if(m.userData.gi||m.userData.aged||m.isMeshBasicMaterial||m.isPointsMaterial||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return m
  m.userData.gi=true
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms)
   s.vertexShader='varying vec3 vGiW,vGiN;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    {vec4 q=vec4(transformed,1.);vec3 k=objectNormal;
    #ifdef USE_INSTANCING
     q=instanceMatrix*q;k=mat3(instanceMatrix)*k;
    #endif
    vGiW=(modelMatrix*q).xyz;vGiN=normalize(mat3(modelMatrix)*k);}`)
   s.fragmentShader='varying vec3 vGiW,vGiN;\n'+head+s.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+use('vGiW','normalize(vGiN)*(gl_FrontFacing?1.:-1.)'))}
  m.customProgramCacheKey=()=>'gi';m.needsUpdate=true
  return m
 }

 // ---------- the bake
 // box: {x0,x1,y0,y1,z0,z1}; walls: barrier boxes; bulbs: {x,y,z,cool,power}
 const made=new Map()
 function bake(id,box,walls,bulbs){
  const VX=.25,nx=Math.ceil((box.x1-box.x0)/VX),ny=Math.ceil((box.y1-box.y0)/VX),nz=Math.ceil((box.z1-box.z0)/VX)
  const solid=new Uint8Array(nx*ny*nz),at=(i,j,k)=>i+nx*(j+ny*k)
  for(const o of walls){
   const ex=abs(o.c)*o.w+abs(o.s)*o.d,ez=abs(o.s)*o.w+abs(o.c)*o.d
   const i0=max(0,Math.floor((o.x-ex-box.x0)/VX)),i1=min(nx-1,Math.floor((o.x+ex-box.x0)/VX)),k0=max(0,Math.floor((o.z-ez-box.z0)/VX)),k1=min(nz-1,Math.floor((o.z+ez-box.z0)/VX))
   const j0=max(0,Math.round((o.low-box.y0)/VX)),j1=min(ny-1,max(j0,Math.round((o.high-box.y0)/VX)-1))
   // Thin walls still fill the cell they stand in.
   const w=max(o.w,VX*.55),d=max(o.d,VX*.55)
   for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){const [u,v]=localWall(o,box.x0+(i+.5)*VX,box.z0+(k+.5)*VX);if(abs(u)>w||abs(v)>d)continue;for(let j=j0;j<=j1;j++)solid[at(i,j,k)]=1}
  }
  const S=VX*2,mx=nx>>1,my=ny>>1,mz=nz>>1,N=mx*my*mz,val=new Float32Array(N*4),dead=new Uint8Array(N),id3=(i,j,k)=>i+mx*(j+my*k)
  const sun=new V(-12,26,-19).normalize().multiplyScalar(VX*.98)
  // Walk from a point in cell units: 0 out into the open, or the step it stopped on.
  let hx=0,hy=0,hz=0
  function march(x,y,z,dx,dy,dz,most){
   for(let n=1;n<=most;n++){x+=dx;y+=dy;z+=dz;const i=x|0,j=y|0,k=z|0
    if(x<0||z<0||i>=nx||k>=nz||j>=ny)return 0
    if(y<0||solid[at(i,j,k)]){hx=x-dx;hy=y-dy;hz=z-dz;return n}}
   return 0}
  const RAYS=30,dirs=[];for(let i=0;i<RAYS;i++){const y=1-2*(i+.5)/RAYS,r=sqrt(1-y*y),a=i*2.39996;dirs.push([r*cos(a),y,r*sin(a)])}
  const up=dirs.reduce((s,d)=>s+max(0,d[1]),0),sx=sun.x/VX,sy=sun.y/VX,sz=sun.z/VX
  for(let k=0;k<mz;k++)for(let j=0;j<my;j++)for(let i=0;i<mx;i++){
   const n=id3(i,j,k),x=i*2+1,y=j*2+1,z=k*2+1
   // A point inside a wall is filled in from its open neighbours afterwards.
   let open=0;for(const a of [0,1])for(const b of [0,1])for(const c of [0,1])open+=!solid[at(min(nx-1,i*2+a),min(ny-1,j*2+b),min(nz-1,k*2+c))]
   if(open<4){dead[n]=1;continue}
   const turn=((i*7+j*13+k*5)%16)/16*TAU,ct=cos(turn),st=sin(turn)
   let sky=0,bounce=0
   for(const [a,b,c] of dirs){
    const dx=a*ct-c*st,dz=a*st+c*ct,hit=march(x,y,z,dx,b,dz,150)
    if(!hit){if(b>0)sky+=b;continue}
    // Lit where it landed? Nearer patches fill more of the view already.
    if(!march(hx,hy,hz,sx,sy,sz,90))bounce+=1
   }
   val[n*4]=sky/up;val[n*4+1]=bounce/RAYS
  }
  for(const l of bulbs){
   const x=(l.x-box.x0)/VX,y=(l.y-box.y0)/VX,z=(l.z-box.z0)/VX,R=(l.reach||9)/S
   for(let k=max(0,Math.floor(z/2-R));k<min(mz,z/2+R);k++)for(let j=max(0,Math.floor(y/2-R));j<min(my,y/2+R);j++)for(let i=max(0,Math.floor(x/2-R));i<min(mx,x/2+R);i++){
    const n=id3(i,j,k);if(dead[n])continue
    const X=i*2+1-x,Y=j*2+1-y,Z=k*2+1-z,d=hypot(X,Y,Z),m=d*VX;if(m>(l.reach||9))continue
    if(d>2.5&&march(x+X/d*1.6,y+Y/d*1.6,z+Z/d*1.6,X/d,Y/d,Z/d,Math.floor(d-2.6)))continue
    val[n*4+(l.cool?3:2)]+=(l.power||1)*.62/(1+m*m*.55)*(1-(m/(l.reach||9))**2)
   }
  }
  // Light goes on from room to room: a few rounds of sharing between open
  // neighbours, never through a wall.
  const steps=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
  let now2=val
  for(let round=0;round<4;round++){
   const next=now2.slice()
   for(let k=0;k<mz;k++)for(let j=0;j<my;j++)for(let i=0;i<mx;i++){
    const n=id3(i,j,k);if(dead[n]&&round<3)continue
    let c=0,s0=0,s1=0,s2=0,s3=0
    for(const [a,b,d] of steps){const I=i+a,J=j+b,K=k+d;if(I<0||J<0||K<0||I>=mx||J>=my||K>=mz)continue
     const m=id3(I,J,K);if(dead[m])continue
     if(!dead[n]&&solid[at(min(nx-1,i*2+1+a),min(ny-1,j*2+1+b),min(nz-1,k*2+1+d))]&&solid[at(max(0,min(nx-1,i*2+a)),max(0,min(ny-1,j*2+b)),max(0,min(nz-1,k*2+d)))])continue
     c++;s0+=now2[m*4];s1+=now2[m*4+1];s2+=now2[m*4+2];s3+=now2[m*4+3]}
    if(!c)continue
    const w=dead[n]?1:.5;next[n*4]=mix(now2[n*4],s0/c,w);next[n*4+1]=mix(now2[n*4+1],s1/c,w);next[n*4+2]=mix(now2[n*4+2],s2/c,w);next[n*4+3]=mix(now2[n*4+3],s3/c,w)
   }
   now2=next
  }
  const half=new Uint16Array(N*4);for(let i=0;i<N*4;i++)half[i]=T.DataUtils.toHalfFloat(now2[i])
  const t=new T.Data3DTexture(half,mx,my,mz);t.format=T.RGBAFormat;t.type=T.HalfFloatType;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
  made.set(id,{t,min:new V(box.x0,box.y0,box.z0),size:new V(mx*S,my*S,mz*S),val:now2,mx,my,mz,S})
 }
 function show(id){
  const m=made.get(id);uniforms.giOn.value=m?1:0;if(!m){uniforms.giMap.value=blank;return}
  uniforms.giMap.value=m.t;uniforms.giMin.value.copy(m.min);uniforms.giSize.value.copy(m.size)
 }
 // For tests: the four values at a place.
 function sample(id,x,y,z){const m=made.get(id);if(!m)return null;const i=Math.floor((x-m.min.x)/m.S),j=Math.floor((y-m.min.y)/m.S),k=Math.floor((z-m.min.z)/m.S);if(i<0||j<0||k<0||i>=m.mx||j>=m.my||k>=m.mz)return null;const n=(i+m.mx*(j+m.my*k))*4;return [...m.val.slice(n,n+4)]}
 return {uniforms,head,use,light,bake,show,sample}
})()
