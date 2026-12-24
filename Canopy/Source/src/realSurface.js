// Photo-scanned surfaces and props for the PvP maps (assets/real, packed by
// real-build.cjs, all Poly Haven CC0). A picture is only unpacked while the map
// that uses it is being played, so the solo game never pays for them.
const Real=(()=>{
 const pack=typeof DATA!=='undefined'&&DATA.real||null,entries=new Map(),aniso=8
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 // One entry per picture; every texture made from it shares the same image.
 function tex(key,{srgb=false,flip=true,repeat=1}={}){if(pack&&!pack.files[key])throw Error('No scan '+key);
  const id=key+(flip?'':'|n');let e=entries.get(id)
  if(!e){entries.set(id,e={key,flip,state:0,all:[],ready:null});const t=e.base=new T.Texture();t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;t.flipY=false;t.userData.real=id;if(srgb)t.colorSpace=T.SRGBColorSpace}
  const t=e.all.length?e.base.clone():e.base;t.repeat.setScalar(repeat);e.all.push(t);return t}
 function wakeOne(e){
  if(e.state)return e.ready
  e.state=1
  return e.ready=createImageBitmap(new Blob([bytes(pack.files[e.key])],{type:'image/webp'}),{imageOrientation:e.flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}).then(b=>{
   if(e.state!==1){b.close();return}
   e.state=2;e.bitmap=b;e.base.image=b;for(const t of e.all)t.needsUpdate=true
   renderer.initTexture(e.base)
  }).catch(err=>{e.state=0;console.warn('Surface '+e.key,err)})}
 function sleepOne(e){if(!e.state)return;e.state=0;for(const t of e.all)t.dispose();e.bitmap?.close();e.bitmap=null;e.base.source.data=null}
 const SLOTS=['map','normalMap','roughnessMap','metalnessMap','aoMap','alphaMap']
 // Unpack what these objects are made of, and put the rest away.
 function wake(objects,keep){
  if(!pack||typeof createImageBitmap!=='function')return Promise.resolve()
  const want=new Set(keep?[keep]:[]);for(const g of objects)g.traverse(o=>{for(const m of [].concat(o.material||[]))for(const s of SLOTS){const id=m?.[s]?.userData?.real;if(id)want.add(entries.get(id))}})
  for(const e of entries.values())if(!want.has(e))sleepOne(e)
  return Promise.all([...want].map(wakeOne))}
 const sleep=()=>{for(const e of entries.values())sleepOne(e)}

 // ---------- surfaces
 // Weather the scans already carry is left alone; this adds only a little.
 const KINDS={real_wall:{a:[.55,.5,.03,.3],edge:.28,bare:0xa9a59a},real_floor:{a:[0,0,0,.12],edge:.15,bare:0xa9a59a},real_metal:{a:[.45,.28,.22,.02],edge:.34,bare:0x77736a},real_wood:{a:[.55,.18,0,.16],edge:.4,bare:0x9a8a72},real_stone:{a:[.6,.45,0,.75],edge:.3,bare:0xb3ab98},real_inside:{a:[.4,.3,0,.1],edge:.3,bare:0xa39a88}}
 // Put a scan on a material the maps already use. o: scale (metres a picture
 // covers, times the real size), tint, rough, metal, normal, vary (hide the
 // repeat on big floors), wet (0..1 rain standing in the hollows), kind.
 function skin(m,name,o={}){
  if(!m||!pack)return m
  const s=pack.surf[name];if(!s)throw Error('No surface '+name)
  const of=s.of||name,rep=2.32/(s.size*(o.scale||1))
  m.map=tex(name+'_d',{srgb:true,repeat:rep});if(o.normal!==0)m.normalMap=tex(of+'_n',{repeat:rep})
  m.roughnessMap=tex(of+'_r',{repeat:rep});m.aoMap=tex(of+'_r',{repeat:rep});m.aoMapIntensity=.8;m.metalnessMap=null
  m.color.set(o.tint??0xffffff);m.roughness=o.rough??1;m.metalness=o.metal??0;m.normalScale.setScalar(o.normal??1);m.envMapIntensity=1
  if(o.side)m.side=o.side
  m.userData.real={vary:!!o.vary,wet:o.wet||0,grain:!!o.grain}
  Object.assign(BuildFinish.kinds,KINDS);BuildFinish.age(m,o.kind||'real_wall');stainable(m,true)
  m.needsUpdate=true;return m}
 const key=m=>m.userData.real?(m.userData.real.vary?'-v':'')+(m.userData.real.wet?'-w':'')+'-r':''
 // Runs last in the shader of an aged surface.
 function wire(s,m){
  const r=m.userData.real;if(!r)return
  s.uniforms.realWet={value:r.wet};let f=s.fragmentShader
  const chunk=n=>T.ShaderChunk[n]
  if(r.vary){
   // The same picture again, turned a quarter, in patches: no repeat to see.
   f=f.replace('#include <map_fragment>',`vec2 rvB=vec2(-vMapUv.y,vMapUv.x)+.37;
    {vec4 A=texture2D(map,vMapUv),B=texture2D(map,rvB);float la=dot(A.rgb,vec3(.33)),lb=dot(B.rgb,vec3(.33));
    realMix=smoothstep(.44,.56,texture2D(ageNoise,vMapUv*.17+.2).b+.5*(lb-la));diffuseColor*=mix(A,B,realMix);}`)
   f=f.replace('#include <normal_fragment_maps>',chunk('normal_fragment_maps').replace(/texture2D\( normalMap, vNormalMapUv \)\.xyz \* 2\.0 - 1\.0/,'realNormal()'))
   f=f.replace('#include <roughnessmap_fragment>',chunk('roughnessmap_fragment').replace('texture2D( roughnessMap, vRoughnessMapUv )','mix(texture2D(roughnessMap,vRoughnessMapUv),texture2D(roughnessMap,rvB),realMix)'))
   f=f.replace('void main() {',`vec3 realNormal(){vec3 a=texture2D(normalMap,vNormalMapUv).xyz*2.-1.,b=texture2D(normalMap,vec2(-vNormalMapUv.y,vNormalMapUv.x)+.37).xyz*2.-1.;return mix(a,vec3(b.y,-b.x,b.z),realMix);}
   void main() {`)}
  if(r.wet){
   // Rain lies in the hollows, darkens what is round them, and never gets in
   // under a roof. A puddle is flat, so it mirrors the sky.
   f=f.replace('#include <metalnessmap_fragment>',`{float up=smoothstep(.8,.97,normalize(vAgeN).y);
     float sky=smoothstep(.16,.5,giAt(vAgeW,normalize(vAgeN)).r);
     float f1=texture2D(ageNoise,vAgeW.xz*.071+.4).b*.72+texture2D(ageNoise,vAgeW.xz*.31).b*.28-.05*dot(texture2D(map,vMapUv).rgb,vec3(.33));
     float edge=mix(.8,.565,realWet);float damp=smoothstep(edge-.12,edge+.01,f1)*up*sky;
     realPool=smoothstep(edge,edge+.028,f1)*up*sky;
     diffuseColor.rgb*=(1.-.4*damp)*(1.-.4*realPool);roughnessFactor=mix(roughnessFactor,max(.2,roughnessFactor*.5),damp*.85);roughnessFactor=mix(roughnessFactor,.03,realPool);}
    #include <metalnessmap_fragment>`)
   f=f.includes('#include <normal_fragment_maps>')?f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,realPool*.97));')
    :f.replace('#include <clearcoat_normal_fragment_maps>','normal=normalize(mix(normal,nonPerturbedNormal,realPool*.97));\n#include <clearcoat_normal_fragment_maps>')}
  // Up close the grain goes on below what the picture holds.
  f=f.replace('#include <alphamap_fragment>',`{vec2 g=vMapUv*7.3;float fade=1.-smoothstep(1.2,5.,length(vViewPosition));if(fade>.01)diffuseColor.rgb*=1.+fade*.34*(texture2D(ageNoise,g).r-.36);}
   #include <alphamap_fragment>`)
  s.fragmentShader='uniform float realWet;float realPool=0.,realMix=0.;\n'+f}

 // ---------- props
 const built=new Map()
 function prop(name,piece=null){
  const k=name+'|'+(piece||'');if(built.has(k))return built.get(k)
  const p=pack?.prop[name];if(!p)return []
  const b=bytes(pack.files['p_'+name]).buffer
  const mats=p.shared??=Object.fromEntries(p.mats.map(m=>{const x=std(0xffffff,m.glass?{roughness:.15,transparent:true,opacity:.28,depthWrite:false}:{map:m.d&&tex(m.d,{srgb:true,flip:false}),normalMap:m.n&&tex(m.n,{flip:false}),roughnessMap:m.r&&tex(m.r,{flip:false}),aoMap:m.r&&tex(m.r,{flip:false}),metalnessMap:m.r&&tex(m.r,{flip:false}),roughness:1,metalness:1});if(x.normalMap)x.normalScale.set(1,-1);if(typeof Radiance!=='undefined')Radiance.light(x);return [m.id,x]}))
  const out=p.parts.filter(q=>!piece||q.piece===piece).map(q=>{
   const A=new Uint16Array(b,q.at[0],q.n*3),N=new Int8Array(b,q.at[1],q.n*3),W=new Uint16Array(b,q.at[2],q.n*2),I=new Uint16Array(b,q.at[3],q.i),P=new Float32Array(q.n*3),M=new Float32Array(q.n*3),U2=new Float32Array(q.n*2)
   for(let i=0;i<q.n*3;i++){const c=i%3;P[i]=q.lo[c]+(q.hi[c]-q.lo[c])*A[i]/65535;M[i]=N[i]/127}
   for(let i=0;i<q.n*2;i++){const c=i%2;U2[i]=q.ul[c]+(q.uh[c]-q.ul[c])*W[i]/65535}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(M,3));g.setAttribute('uv',new T.BufferAttribute(U2,2));g.setIndex(new T.BufferAttribute(I.slice(),1))
   return {geo:g,mat:mats[q.m]}})
  built.set(k,out);return out}
 const size=name=>{const p=pack?.prop[name];if(!p)return null;const lo=[9,9,9],hi=[-9,-9,-9];for(const q of p.parts)for(let c=0;c<3;c++){lo[c]=min(lo[c],q.lo[c]);hi[c]=max(hi[c],q.hi[c])}return {lo,hi}}

 // ---------- people and what they carry take the light of the room they are in
 const lit=new WeakSet()
 function body(root){
  root?.traverse(o=>{for(const m of [].concat(o.material||[])){
   if(!m||lit.has(m)||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial)||m.userData.gi||m.userData.aged)continue
   lit.add(m);const was=m.onBeforeCompile,tag=m.customProgramCacheKey.call(m)
   m.onBeforeCompile=(s,r)=>{was.call(m,s,r);if(!s.fragmentShader.includes('#include <aomap_fragment>')||s.fragmentShader.includes('giAt('))return;Object.assign(s.uniforms,Radiance.uniforms)
    s.fragmentShader=Radiance.head+s.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n{vec3 bodyP=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).xyz,bodyN=normalize((vec4(normal,0.)*viewMatrix).xyz);'+Radiance.use('bodyP','bodyN')+'}')}
   m.customProgramCacheKey=()=>tag+'|room';m.needsUpdate=true}})}
 // A sky picture as numbers, for lighting: [width, height, linear RGBA].
 async function sky(name,w=256,h=128){
  const b=await createImageBitmap(new Blob([bytes(pack.files['sky_'+name])],{type:'image/webp'}),{colorSpaceConversion:'none',resizeWidth:w,resizeHeight:h,resizeQuality:'high'}),c=document.createElement('canvas');c.width=w;c.height=h
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);b.close();const d=g.getImageData(0,0,w,h).data,out=new Float32Array(w*h*4),top=pack.sky[name].top
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((h-1-y)*w+x)*4;for(let k=0;k<3;k++)out[j+k]=Math.pow(d[i+k]/255,2.2)*top;out[j+3]=1}
  return out}
 return {get pack(){return pack},tex,skin,key,wire,wake,sleep,prop,size,body,sky,wakeOne,entries}
})()
