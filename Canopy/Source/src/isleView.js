// Everything about the island that is seen or stood on but is not a building:
// ground cover, the far land, the sea, paved roads, floors above ground, and the
// clear air that makes a 700 metre map readable from one end to the other.
const IsleView=(()=>{
 const GRID=8,claims=new Map(),marks=[],floors=new Map(),zones=[]
 let root=null,sea=null,land=null,maskMap=null,on=false,maskKey='',tar=null,scaled=1
 const cellOf=(x,z,s)=>Math.floor(x/s)+Math.floor(z/s)*65536
 function put(map,o,r){
  const c=abs(cos(o.a||0)),s=abs(sin(o.a||0)),ex=o.w*c+o.d*s+r,ez=o.w*s+o.d*c+r
  for(let i=Math.floor((o.x-ex)/GRID);i<=Math.floor((o.x+ex)/GRID);i++)for(let j=Math.floor((o.z-ez)/GRID);j<=Math.floor((o.z+ez)/GRID);j++){const k=i+j*65536;if(!map.has(k))map.set(k,[]);map.get(k).push(o)}
 }
 const local=(o,x,z)=>{const dx=x-o.x,dz=z-o.z;return o.a?[dx*o.co-dz*o.si,dx*o.si+dz*o.co]:[dx,dz]}
 const trig=o=>{o.co=cos(o.a||0);o.si=sin(o.a||0);return o}
 // Ground kept clear of plants, trees and spawns. w and d are half sizes.
 function claim(x,z,w,d,a=0,kind='site'){const o=trig({x,z,w,d,a,kind});put(claims,o,3.2);marks.push(o);return o}
 function busy(x,z,r=0){
  const l=claims.get(cellOf(x,z,GRID));if(l)for(const o of l){const [u,v]=local(o,x,z),m=r+(o.kind==='open'?-.2:.35);if(abs(u)<o.w+m&&abs(v)<o.d+m)return o.kind==='grass'?r>.6:true // 'clear' keeps everything off but leaves the ground as it is
}
  return false
 }
 function paved(x,z){const l=claims.get(cellOf(x,z,GRID));let k=0;if(l)for(const o of l){if(o.kind==='grass'||o.kind==='clear')continue;const [u,v]=local(o,x,z),e=max(abs(u)-o.w,abs(v)-o.d);k=max(k,o.kind==='open'?1-smooth((e+.1)/.7):1-smooth((e-.1)/1.3))}return k}
 // A floor, ramp or roof that can be stood on: y at the north edge and south
 // edge of its own frame (the same for a level floor). `base` is a ground floor.
 function deck(x,z,w,d,a,y,y2=y,base=false){const o=trig({x,z,w,d,a,y,y2,base});put(floors,o,.1);return o}
 function floor(x,z,feet=-Infinity){
  const l=floors.get(cellOf(x,z,GRID));if(!l)return
  let best=-Infinity,low=Infinity
  for(const o of l){
   const [u,v]=local(o,x,z);if(abs(u)>o.w||abs(v)>o.d)continue
   const y=o.y===o.y2?o.y:mix(o.y,o.y2,(v/o.d+1)/2)
   if(y<=feet+.42&&y>best)best=y
   if(o.base&&y<low)low=y
  }
  if(best===-Infinity){if(low===Infinity)return;best=low}
  return best<ground(x,z)-.02&&best>-3?undefined:best
 }

 // ---------- ground cover for one square of land
 function surface(cx,cz,span,n,far=false){
  const g=new T.PlaneGeometry(span,span,n,n).rotateX(-PI/2),p=g.attributes.position,cc=new Float32Array(p.count*3),bb=new Float32Array(p.count*4)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)+cx,z=p.getZ(i)+cz,y=ground(x,z)
   g.attributes.uv.setXY(i,(x+52)/104,(52-z)/104)
   if(y<-7){p.setY(i,y);continue}
   const patch=sin(x*.54-z*.46)*.63+.45*cos(x*.8+z*.3)+.25*sin(2*x+z),r=Isle.road(x,z),d=r?r.d:99,tarred=r&&r.s.kind==='tar'
   let worn=smooth((d+patch*.24-(tarred?.35:-.35))/(tarred?1.5:1.7))
   worn*=.13+.87*smooth((lotRoad(x,z)+patch*.21-.56)/1.54)
   const slab=paved(x,z);worn*=1-slab
   const wood=Isle.trees(x,z),sand=Isle.sand(x,z),rock=Isle.stone(x,z),open=Isle.meadow(x,z),litter=worn*clamp(.12+1.15*wood+.16*patch)*(1-sand)
   cc[i*3]=litter;cc[i*3+1]=worn*clamp(1.12-.62*wood+.16*patch)*smooth((y-.35)/.6);cc[i*3+2]=.94+.1*patch-.3*wood*(far?1.15:.55)
   bb[i*4]=sand*(.35+.65*worn);bb[i*4+1]=rock*worn;bb[i*4+2]=max(open,.3*(1-wood))*worn;bb[i*4+3]=Isle.red(x,z)
   p.setY(i,far?y:altitude(x,z,y,litter,tarred?smooth(d/1.3)*(1-slab):(.55+.45*smooth(d))*(1-slab)))
  }
  g.setAttribute('color',new T.BufferAttribute(cc,3));g.setAttribute('biome',new T.BufferAttribute(bb,4));g.computeVertexNormals();return g
 }

 // ---------- the land past the detailed squares
 function buildLand(){
  const n=ISLE.half*2/4,g=surface(ISLE.x,ISLE.z,ISLE.half*2,n,true),p=g.attributes.position,ids=[]
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;if(max(p.getY(a),p.getY(b),p.getY(c),p.getY(d))<-2.6)continue;ids.push(a,c,b,b,c,d)}
  g.setIndex(ids);for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-.34)
  maskMap=new T.DataTexture(new Uint8Array(4096),64,64,T.RedFormat);maskMap.magFilter=maskMap.minFilter=T.NearestFilter;maskMap.needsUpdate=true
  IsleWoods.mask.value=maskMap
  const m=soilMaterial.clone();m.onBeforeCompile=s=>{
   soilMaterial.onBeforeCompile(s);s.uniforms.near={value:maskMap}
   s.fragmentShader='uniform sampler2D near;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
{vec2 cell=floor(soilXZ/26.),inside=abs(fract(soilXZ/26.)-.5);if(max(inside.x,inside.y)<.455&&texture2D(near,(cell+vec2(80.5,32.5))/64.).r>.5)discard;}`)
  };m.customProgramCacheKey=()=>'isle-far-soil'
  land=new T.Mesh(g,m);land.position.set(ISLE.x,0,ISLE.z);land.name='Far land';land.receiveShadow=false;root.add(land)
 }
 function maskCells(){
  let key='';for(const [id,t] of regions)if(t.root.visible)key+=id+';'
  if(key===maskKey)return;maskKey=key
  const a=maskMap.image.data;a.fill(0)
  for(const [id,t] of regions){if(!t.root.visible)continue;const [i,j]=id.split(',').map(Number),u=i+80,v=j+32;if(u>=0&&v>=0&&u<64&&v<64)a[u+v*64]=255}
  maskMap.needsUpdate=true
 }

 // ---------- sea, lagoon and river: one sheet of water at height zero
 const swell={time:leavesTime,sunDir:{value:new V(0,1,0)},sunTint:{value:new T.Color()},horizon:{value:new T.Color()},zenith:{value:new T.Color()},glow:{value:1},haze:{value:.004}}
 function buildSea(){
  const N=Isle.N,src=Isle.grid,h=new Uint16Array(N*N);for(let i=0;i<N*N;i++)h[i]=T.DataUtils.toHalfFloat(clamp(src[i],-9,9))
  const depth=new T.DataTexture(h,N,N,T.RedFormat,T.HalfFloatType);depth.minFilter=depth.magFilter=T.LinearFilter;depth.needsUpdate=true
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{...swell,circles:{value:ripples},wave:{value:maps.water},bed:{value:depth}},
   vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`
uniform sampler2D wave,bed;uniform float time,glow,haze;uniform vec3 sunDir,sunTint,horizon,zenith;uniform vec4 circles[14];varying vec3 p;
void main(){
 vec2 q=p.xz,at=(q-vec2(${(ISLE.x-ISLE.half).toFixed(1)},${(-ISLE.half).toFixed(1)}))/${(ISLE.half*2).toFixed(1)};
 float inside=step(0.,min(min(at.x,at.y),min(1.-at.x,1.-at.y)));
 float depth=mix(9.,-texture2D(bed,at*${((N-1)/N).toFixed(6)}+${(.5/N).toFixed(6)}).r,inside);
 vec3 toEye=cameraPosition-p;float dist=length(toEye);vec3 v=toEye/dist;
 float open=smoothstep(.6,5.,depth),far=smoothstep(14.,190.,dist);
 vec2 n=(texture2D(wave,q*.087+time*vec2(.012,.02)).xy-.5)+(texture2D(wave,q.yx*.21-time*vec2(.026,.011)).yx-.5)*.8;
 n+=(texture2D(wave,q*.63+time*vec2(-.05,.043)).xy-.5)*.55*(1.-far);
 n+=(texture2D(wave,q*.019+time*vec2(.004,-.003)).xy-.5)*1.3;
 vec2 roll=vec2(cos(q.x*.11+q.y*.05+time*.7)*.11+cos(q.x*.05-q.y*.13+time*.52)*.13,cos(q.y*.12-q.x*.03+time*.61)*.12);
 n=n*mix(.16,.30,open)+roll*open*.55;
 float froth=0.;
 for(int i=0;i<14;i++){float age=time-circles[i].z;if(age<0.||age>2.)continue;vec2 o=q-circles[i].xy;float d=length(o),crest=d-age*1.37,w=circles[i].w*exp(-abs(crest)*6.-1.45*age);n+=o/max(.02,d)*w*sin(crest*39.)*.6;froth+=w*max(0.,sin(crest*41.))*.2;}
 n*=mix(1.,.42,far);
 vec3 N=normalize(vec3(-n.x,1.,-n.y));if(!gl_FrontFacing)N=-N;
 float cosv=max(.02,dot(N,v)),fres=.02+.98*pow(1.-cosv,5.);fres=min(fres,.82);
 vec3 r=reflect(-v,N);r.y=abs(r.y);
 vec3 sky=mix(horizon*1.04,zenith,pow(clamp(r.y,0.,1.),.52));
 float s=max(0.,dot(r,sunDir));
 vec3 glint=sunTint*(pow(s,420.)*9.+pow(s,60.)*.32)*smoothstep(-.02,.1,sunDir.y);
 float body=1.-exp(-max(0.,depth)*.62);
 vec3 water=mix(vec3(.115,.42,.38),vec3(.012,.085,.135),body)*(.35+.75*sunDir.y*step(0.,sunDir.y))*glow;
 vec3 col=mix(water,sky,fres)+glint;
 float grain=texture2D(wave,q*.31+time*vec2(.02,-.013)).r*.6+texture2D(wave,q*.93-time*.03).g*.4;
 float run=sin(depth*4.6+time*.95+grain*3.4+q.x*.05+q.y*.07);
 float lace=smoothstep(.45,.62,grain+.16*run);
 float surf=(1.-smoothstep(.02,.95,depth))*lace*(.55+.45*run)+(1.-smoothstep(.0,.16,depth+.05*run))*.75;
 float caps=smoothstep(.655,.75,grain+.10*sin(q.x*.03+time*.2))*open*(1.-far)*.35;
 froth=clamp(froth+surf*step(-.35,depth)+caps,0.,1.);
 col=mix(col,vec3(.86,.93,.94)*(.16+.84*glow)*(.55+.45*max(0.,sunDir.y)),froth*.88);
 float alpha=clamp(mix(.30,.985,1.-exp(-max(0.,depth)*1.25))+fres*.5+froth,0.,1.);
 if(!gl_FrontFacing){col=mix(vec3(.02,.19,.18),horizon*.8,pow(max(0.,-v.y),2.))*glow;alpha=.86;}
 float f=1.-exp(-haze*haze*dist*dist);
 gl_FragColor=vec4(mix(col,horizon,f),mix(alpha,1.,f));
 #include <colorspace_fragment>
}`})
  sea=new T.Mesh(new T.PlaneGeometry(4000,4000,1,1).rotateX(-PI/2),m);sea.renderOrder=1;sea.frustumCulled=false;sea.name='Sea';root.add(sea)
 }

 // ---------- paved roads laid over the graded ground
 function tarmac(){
  const map=canvasTex(512,1024,(p,W,H)=>{
   p.fillStyle='#4b4b4a';p.fillRect(0,0,W,H)
   for(let i=0;i<26000;i++){const v=40+rnd()*88;p.fillStyle=`rgba(${v},${v},${v*.97},.5)`;const s=1+rnd()*2.4;p.fillRect(rnd()*W,rnd()*H,s,s)}
   for(let i=0;i<70;i++){const x=rnd()*W,y=rnd()*H,r=24+rnd()*90,g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rnd()<.5?'#25262655':'#8a877e3a');g.addColorStop(1,'#0000');for(const o of [-H,0,H]){p.save();p.translate(0,o);p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r);p.restore()}}
   for(const x of [W*.27,W*.73]){const g=p.createLinearGradient(x-54,0,x+54,0);g.addColorStop(0,'#0000');g.addColorStop(.5,'#2222');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(x-54,0,108,H)}
   p.lineWidth=2;for(let i=0;i<17;i++){let x=rnd()*W,y=rnd()*H;p.strokeStyle='#1c1c1cbb';p.beginPath();p.moveTo(x,y);for(let k=0;k<12;k++){x+=rand(-15,15);y+=rand(5,30);p.lineTo(x,y)}p.stroke()}
   p.fillStyle='#3a3a39';for(let i=0;i<5;i++)p.fillRect(rand(30,W-150),rand(0,H-120),rand(50,130),rand(40,110))
   const paint=(x,y,w,h,c)=>{for(let k=0;k<h;k+=2)for(let j=0;j<w;j+=2)if(rnd()<.8){p.fillStyle=c;p.globalAlpha=.45+.5*rnd();p.fillRect(x+j,y+k,2,2)}p.globalAlpha=1}
   paint(W/2-6,60,12,420,'#d8b24c');paint(W/2-6,580,12,390,'#d8b24c');paint(34,0,9,H,'#d9d6c9');paint(W-43,0,9,H,'#d9d6c9')
   // Broken edges, where the verge has crept in.
   p.globalCompositeOperation='destination-out'
   for(const s of [0,1])for(let y=0;y<H;y+=3){const w=9+7*sin(y*.021*PI)+5*sin(y*.0625*PI)+rnd()*9;p.fillRect(s?W-w:0,y,w,3)}
   p.globalCompositeOperation='source-over'
  });map.wrapT=T.RepeatWrapping;map.anisotropy=12
  return map
 }
 function buildRoads(){
  const saved=seed;seed=4411;const map=tarmac();seed=saved
  tar=std(0xffffff,{map,roughness:.93,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});tar.name='tar'
  const p=[],uv=[],ids=[],dry=[...Isle.towns]
  for(const r of Isle.lanes){
   if(r.kind!=='tar')continue
   const line=Isle.curve(r.line.map(a=>[a[0],a[1],a[2],a[3]||0]),1.5);let run=0,last=-1
   for(let i=0;i<line.length;i++){
    const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,[u,v]=line[i]
    if(i)run+=hypot(u-line[i-1][0],v-line[i-1][1])
    const skip=dry.some(t=>abs(u-t.u)<31.5&&abs(v-t.v)<31.5)
    const base=p.length/3
    for(let k=0;k<5;k++){const o=(k/2-1)*(r.w+.35),x=ISLE.x+u+nx*o,z=ISLE.z+v+nz*o,span=IsleView.floor(x,z,line[i][2]+.3);p.push(x,line[i][3]>.3?line[i][2]+.05:(span!==undefined&&Isle.channel(x,z)<4&&z>-60?max(span,Isle.height(x,z)):Isle.height(x,z))+.03,z);uv.push(k/4,run/8)}
    if(last>=0&&!skip)for(let k=0;k<4;k++)ids.push(last+k,last+k+1,base+k,last+k+1,base+k+1,base+k)
    last=skip?-1:base
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals()
  if(g.attributes.normal.getY(0)<0){for(let i=0;i<ids.length;i+=3){const t=ids[i];ids[i]=ids[i+1];ids[i+1]=t}g.setIndex(ids);g.computeVertexNormals()}
  const m=mesh(root,g,tar);m.receiveShadow=true;m.name='Roads';m.frustumCulled=false;m.renderOrder=0;m.matrixAutoUpdate=false
 }

 function build(){
  if(root)return
  root=group(scene);root.name='Island';root.visible=false
  buildLand();buildSea();IsleWoods.build()
 }
 // ---------- entering and leaving, and what follows the time of day
 const DAY=new T.Color(.105,.235,.43),NIGHT=new T.Color(.006,.012,.03),white=new T.Color(1,1,1)
 const clear=(night=0,warmth=0)=>on?(.0024+.0011*night+.0009*warmth)*(1-.56*smooth((camera.position.y-45)/85)):null // thinner from the air
 function frame(){
  const now=!!root&&onIsle(camera.position.x)
  if(now!==on){
   on=now;root.visible=on;IsleWoods.far.visible=on
   for(const o of [water,fall,foam,air])if(o)o.visible=!on
   if(!basinLighting?.active)scene.fog.density=on?clear():.023
   if(!on){maskKey='';IsleWoods.cut.value.set(1e6,0,30,0)}
  }
  if(!on)return
  maskCells()
  sea.position.set(Math.round(camera.position.x/10)*10,0,Math.round(camera.position.z/10)*10)
  const u=basinLighting?.active?basinLighting.sky.uniforms:null,day=u?u.day.value:1,night=u?u.night.value:0,amber=u?u.amber.value:0
  swell.horizon.value.copy(scene.fog.color);swell.haze.value=IsleWoods.haze.value=scene.fog.density;IsleWoods.fogTint.value.copy(scene.fog.color)
  swell.zenith.value.copy(NIGHT).lerp(DAY,day);swell.glow.value=.05+.95*day
  if(u)swell.sunDir.value.copy(basinLighting.dir);else swell.sunDir.value.set(-.25,.55,-.8).normalize()
  IsleKit.M.lamp.emissiveIntensity=.35+3.2*night
  swell.sunTint.value.copy(sun.color).multiplyScalar((.25+.75*day)*(1-night))
  // Pictures of trees take the same sun and sky as the real ones near by.
  IsleWoods.light.value.copy(sun.color).multiplyScalar(sun.intensity*.155).add(tmp.copy(hemi.color).multiplyScalar(hemi.intensity*.30)).multiplyScalar(.98)
 }
 const tmp=new T.Color()
 const HAZE=.0031
 return {marks,claim,busy,paved,deck,floor,surface,build,buildRoads,frame,clear,zones,local,get on(){return on},get root(){return root},get tar(){return tar},far:900}
})()
