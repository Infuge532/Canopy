// Draws the art of the Loadout workbench: the wooden top, the canvas and leather
// tiles, and the tools and gun parts lying on it (art/bench-*). The gun parts are
// the game's own, from Arsenal.pieces; the hand tools are modelled below.
// Only needed again when the art should change; the pictures are kept in art/.
// node build.cjs --out=Checks/Bench.html --qa && node bench-art.cjs
const fs=require('fs'),sharp=require('sharp'),{boot,launch}=require('./bench-look.cjs')
const only=process.argv.slice(2).filter(a=>!a.startsWith('--')),port=process.argv.find(a=>a.startsWith('--port='))?.slice(7)

// Runs inside the game's page.
const inPage=String.raw`(()=>{
 const W0=renderer
 function readFloat(t,w,h){const px=new Float32Array(w*h*4);const gl=W0.getContext();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);W0.readRenderTargetPixels(t,0,0,w,h,px);return px}
 async function out(px,w,h){ // bottom-up floats 0..1, premultiplied
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h)
  for(let y=0;y<h;y++)for(let i=0;i<w;i++){const s=((h-1-y)*w+i)*4,d=(y*w+i)*4,a=px[s+3];for(let k=0;k<3;k++)im.data[d+k]=a>.002?255*Math.min(1,px[s+k]/a):0;im.data[d+3]=255*Math.min(1,a)}
  x.putImageData(im,0,0);const b=await new Promise(r=>c.toBlob(r,'image/png'));const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)
 }
 const NOISE='precision highp float;varying vec2 vUv;uniform vec2 size;float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+17.3;a*=.5;}return s;}'
 async function flat(frag,w,h){
  const s=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,2),m=new T.ShaderMaterial({uniforms:{size:{value:new T.Vector2(w,h)}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:NOISE+frag,depthTest:false,toneMapped:false})
  const q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);const t=new T.WebGLRenderTarget(w,h,{type:T.FloatType}),prev=W0.getRenderTarget()
  W0.setRenderTarget(t);W0.render(s,cam);const px=readFloat(t,w,h);W0.setRenderTarget(prev);t.dispose();return out(px,w,h)
 }
 // The bench top: seven walnut planks, a warm lamp up on the right, cool dusk
 // on the left. Lit from its own grain, so the lamp rakes across it.
 const wood='vec4 plank(vec2 p){float y=p.y*7.,n=floor(y),v=fract(y),r=h1(n+3.);vec2 q=vec2(p.x*1.6+r*31.,p.y*7.+r*9.);float warp=fbm(vec2(q.x*.9,q.y*1.3))*1.;float knot=0.;vec2 k=vec2(fract(q.x*.23+r)-.5,(v-.35-.3*r)*.34);float kd=length(k*vec2(2.6,3.2));float on=step(.52,h1(n*7.+floor(q.x*.23+r)));knot=on*exp(-kd*kd*60.);float rings=sin((q.y*2.6+warp*2.8+knot*3.2)*11.);float fine=fbm(vec2(q.x*2.2,p.y*430.+warp*5.));float pore=smoothstep(.60,.80,n2(vec2(q.x*7.,p.y*640.)));float streak=fbm(vec2(q.x*.7,p.y*80.+r*40.+warp*4.));float g=.5+.13*rings+.42*(fine-.5)+.75*(streak-.5);float e=min(v,1.-v);return vec4(g,pore,e,r+knot*4.);}'
 +'void main(){float asp=size.x/size.y;vec2 p=vec2(vUv.x*asp,vUv.y);vec4 a=plank(p);float px=1.4/size.y;float up=plank(p+vec2(0.,px)).x,g=a.x;float kn=floor(a.w/1.0001)*0.;float r=h1(floor(p.y*7.)+3.);float knot=clamp((a.w-r)/4.,0.,1.);'
 +'vec3 dark=vec3(.075,.030,.014),mid=vec3(.215,.092,.040),lite=vec3(.36,.175,.078);vec3 c=mix(dark,mid,smoothstep(.1,.55,g));c=mix(c,lite,smoothstep(.5,1.05,g));c*=.8+.42*r;c=mix(c,c*vec3(1.1,.86,.74),h1(r*91.));c*=1.-.5*a.y;c=mix(c,dark*.55,knot*.8);'
 +'float wear=smoothstep(.55,.8,fbm(p*vec2(2.2,5.)+4.));c=mix(c,c*1.16+.012,wear*.6);float scr=smoothstep(.985,1.,n2(vec2(p.x*9.+p.y*60.,p.y*22.-p.x*140.)));c+=scr*.02;'
 +'float bump=clamp((g-up)*2.6,-.35,.35);float edge=smoothstep(0.,.016,a.z),bevel=smoothstep(.016,.05,a.z);float v=fract(p.y*7.);'
 +'vec2 l=vec2((vUv.x-.80)*asp*.62,vUv.y-1.02);float lamp=exp(-dot(l,l)*1.15);vec3 light=vec3(.20,.205,.27)+vec3(1.55,1.22,.86)*lamp+vec3(.10,.075,.17)*smoothstep(.55,0.,vUv.x);'
 +'c*=light*(1.+bump*(.5+lamp));c+=vec3(1.,.82,.6)*pow(lamp,5.)*.05*(.6+g);c*=mix(.72,1.,bevel);c+=light*.02*(1.-bevel)*step(v,.5)*edge;c*=mix(.05,1.,edge);'
 +'gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}'
 // Tiles repeat, so their noise is made on a torus of cells.
 const TILE='float t2(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 j=mod(i+1.,n);i=mod(i,n);return mix(mix(h2(i),h2(vec2(j.x,i.y)),f.x),mix(h2(vec2(i.x,j.y)),h2(j),f.x),f.y);}'
 // Waxed canvas: over and under threads, some thicker than others.
 const canvas=TILE+'void main(){float N=128.;vec2 p=vUv*N,i=floor(p),f=fract(p)-.5;float over=mod(i.x+i.y,2.);float tx=t2(vec2(p.x,floor(vUv.y*6.)),N),slub=t2(vec2(vUv.x*N,vUv.y*8.),N)*.5+t2(vec2(vUv.x*8.,vUv.y*N),N)*.5;float d=over>.5?1.-pow(abs(f.y)*2.,2.4)*.8:1.-pow(abs(f.x)*2.,2.4)*.8;float cloud=t2(vUv*4.,4.)*.6+t2(vUv*8.,8.)*.4;vec3 c=vec3(.315,.268,.212)*(.66+.42*d)*(.86+.3*slub)*(.93+.14*cloud)*(.96+.08*h2(i));gl_FragColor=vec4(c,1.);}'
 // Dark leather: small pebbles with creases between them.
 const leather=TILE+'float cell(vec2 p,float n){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),c=mod(i+g,n);vec2 o=vec2(h2(c),h2(c+71.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}void main(){float e=smoothstep(0.,.34,cell(vUv*44.,44.)),e2=smoothstep(0.,.3,cell(vUv*96.+.5,96.));float cloud=t2(vUv*5.,5.)*.6+t2(vUv*13.,13.)*.4;vec3 c=mix(vec3(.052,.046,.041),vec3(.118,.104,.09),e*.7+e2*.3)*(.84+.32*cloud);gl_FragColor=vec4(c,1.);}'

 // ---------- the things on the bench. Everything lies in the page's plane: x
 // right, y up, z towards the eye, in metres.
 const mat=(c,r,m,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o})
 const M={steel:mat(0xa9acb0,.3,.95),dull:mat(0x6e7074,.46,.9),grip:mat(0x3a352f,.72,.2),knurl:mat(0x77736c,.5,.75),red:mat(0x6d1a12,.42,.05),brass:mat(0xb98a3a,.26,.95),copper:mat(0xa5603a,.3,.95),pin:mat(0x2e3033,.34,.9),wood:mat(0x7b4a24,.6,0)}
 const add=(g,geo,m)=>{const o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=true;g.add(o);return o}
 // Turned parts: [along, radius] pairs, lying along x.
 const turned=(g,pts,m,flute=0,n=48)=>{const geo=new T.LatheGeometry(pts.map(([l,r])=>new T.Vector2(Math.max(r,1e-5),l)),n);if(flute){const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),k=1-flute*Math.pow(Math.abs(Math.sin(a*4)),6);p.setX(i,x*k);p.setZ(i,z*k)}geo.computeVertexNormals()}geo.rotateZ(-Math.PI/2);return add(g,geo,m)}
 function round(L=.057,r=.0048){const g=new T.Group();turned(g,[[0,0],[0,r],[.0012,r],[.0016,r*.86],[.003,r*.86],[.0036,r],[L*.62,r*.95],[L*.70,r*.62],[L*.78,r*.6],[L*.78,0]],M.brass);turned(g,[[L*.78,r*.56],[L*.86,r*.54],[L*.94,r*.34],[L*.99,r*.1],[L,0]],M.copper);return g}
 function driver(L=.2,m=M.red){const g=new T.Group(),h=L*.44;turned(g,[[0,0],[0,.008],[.003,.0115],[.012,.0128],[h*.7,.012],[h*.85,.0088],[h*.93,.0104],[h,.009],[h,0]],m,.16,64);turned(g,[[h,.0052],[h+.009,.0052],[h+.011,.003],[L-.012,.003],[L-.012,0]],M.steel);const b=add(g,new T.BoxGeometry(.014,.0062,.0016),M.steel);b.position.x=L-.006;return g}
 function file(L=.21){const g=new T.Group(),h=L*.44;turned(g,[[0,0],[.0005,.0075],[.004,.009],[h*.94,.0086],[h,.006],[h,0]],M.knurl,.0,40)
  for(let i=0;i<Math.floor(h/.0032)-2;i++){const t=add(g,new T.TorusGeometry(.0089,.0007,6,40),M.grip);t.rotation.y=Math.PI/2;t.position.x=.006+i*.0032}
  turned(g,[[h,.0045],[h+.006,.0045],[h+.008,.0026],[h+.02,.0024],[L*.62,.0027],[L-.004,.0011],[L,0]],M.dull);return g}
 function punch(L,r=.0026){const g=new T.Group();turned(g,[[0,0],[.0006,r],[L*.6,r],[L*.68,r*.62],[L-.0005,r*.6],[L,0]],M.pin,0,28);return g}
 function part(i,name,fit){const all=Arsenal.pieces(i,GunParts.plan(i,fit||null)),p=all.get(name);if(!p)throw Error('No '+name+' on '+i+': '+[...all.keys()]);try{for(const _ of GunFinish.surveying(p,p.children.filter(o=>o.isMesh&&!o.material.isMeshBasicMaterial&&!o.material.transparent)));}catch(e){}
  p.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});const g=new T.Group();p.rotation.y=-Math.PI/2;g.add(p);return g}
 function knife(){const g=new T.Group(),k=new T.Group();fieldKnife(k);k.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});k.rotation.y=-Math.PI/2;k.scale.setScalar(.62);g.add(k);return g}
 // Centre a thing, turn it, and rest it on the bench (or on something, z).
 function lay(s,g,x,y,deg,z=0,flip=0){const h=new T.Group();h.add(g);g.updateMatrixWorld(true);let b=new T.Box3().setFromObject(g,true);const c=b.getCenter(new V());g.position.sub(c);if(flip)h.rotation.x=flip;const o=new T.Group();o.add(h);o.rotation.z=deg*Math.PI/180;o.position.set(x,y,0);o.updateMatrixWorld(true);b=new T.Box3().setFromObject(o,true);o.position.z=z-b.min.z;s.add(o);return o}
 const SETS={
  // Along the top edge of the mat.
  files:[.62,.075,s=>{lay(s,file(.215),-.185,-.004,-3);lay(s,file(.2),.03,.012,1.5);lay(s,file(.23),.185,-.008,184)}],
  // Upright, down the left edge of the mat.
  drivers:[.075,.46,s=>{lay(s,file(.21),0,.11,-93);lay(s,driver(.2),.002,-.105,91)}],
  // The bottom left corner: two magazines and loose rounds.
  mags:[.36,.30,s=>{lay(s,part(0,'Magazine'),-.085,-.01,-14);lay(s,part(0,'Magazine'),.0,-.025,9);[[.07,.085,32],[.098,.062,-58],[-.01,.118,14],[.055,.112,158],[.125,.095,85],[.1,.02,-20]].forEach(([x,y,a])=>lay(s,round(),x,y,a))}],
  // The bottom edge: a rifle suppressor lying against a scope.
  optic:[.32,.29,s=>{const g=part(9,'Long-range scope');g.scale.setScalar(.72);lay(s,g,-.01,-.07,12);lay(s,part(9,'Suppressor'),.045,.035,-74,.004)}],
  // A row of punches, on the mat.
  pins:[.17,.15,s=>{for(let i=0;i<4;i++)lay(s,punch(.088+i*.012),-.045+i*.03,-.008+i*.005,86-i*1.5)}],
  // The right edge, running off the screen.
  right:[.2,.60,s=>{lay(s,driver(.215),.03,.17,-76);lay(s,part(7,'Magazine'),.03,-.03,-12);[[-.03,-.17,-48],[.015,-.195,12],[-.02,-.215,62]].forEach(([x,y,a])=>lay(s,round(),x,y,a))}],
 }
 const PX=2350
 async function props(name,rays=56){
  const [wm,hm,fill]=SETS[name],w=Math.round(wm*PX),h=Math.round(hm*PX),s=new T.Scene();fill(s)
  s.environment=GunFinish.sky()||scene.environment;s.environmentIntensity=1.25;s.environmentRotation.set(-.32,1.05,0)
  s.add(new T.HemisphereLight(0xe6ecff,0x6b5a48,1.5))
  const key=new T.DirectionalLight(0xffe9cc,6.2);key.castShadow=true;key.shadow.mapSize.set(2048,2048);const r=Math.max(wm,hm)*.62;Object.assign(key.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.1,far:4});key.shadow.bias=-.0004;key.shadow.normalBias=.0006;key.shadow.radius=1;s.add(key,key.target)
  const floor=new T.Mesh(new T.PlaneGeometry(4,4),new T.ShadowMaterial({opacity:.86}));floor.receiveShadow=true;s.add(floor)
  const eye=new T.OrthographicCamera(-wm/2,wm/2,hm/2,-hm/2,.01,5);eye.position.z=2;eye.updateMatrixWorld()
  const t=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,samples:4}),px=new Uint8Array(w*h*4),sum=new Float32Array(w*h*4)
  const prev=W0.getRenderTarget(),alpha=W0.getClearAlpha(),clear=W0.getClearColor(new T.Color()),sh=W0.shadowMap.enabled,au=W0.shadowMap.autoUpdate
  try{
   W0.shadowMap.enabled=true;W0.shadowMap.autoUpdate=true
   for(let i=0;i<rays;i++){
    // A wide lamp up on the right, plus a little sky from everywhere, which
    // darkens the bench right under each thing.
    const a=i*2.39996,q=Math.sqrt((i+.5)/rays),sky=i%3===2
    if(sky)key.position.set(Math.cos(a)*q*1.7,Math.sin(a)*q*1.7,.9).normalize().multiplyScalar(2);else key.position.set(.62+Math.cos(a)*q*.2,.72+Math.sin(a)*q*.2,1).normalize().multiplyScalar(2)
    W0.shadowMap.needsUpdate=true;W0.setRenderTarget(t);W0.setClearColor(0,0);W0.clear();W0.render(s,eye)
    readNow(t,w,h,px);for(let k=0;k<px.length;k++)sum[k]+=px[k]/rays/255
    if(i%8===7)await new Promise(r=>setTimeout(r))
   }
  }finally{W0.setRenderTarget(prev);W0.setClearColor(clear,alpha);W0.shadowMap.enabled=sh;W0.shadowMap.autoUpdate=au;t.dispose()}
  // The soft shadow must be gone by the picture's edge.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(1,Math.min(x,y,w-1-x,h-1-y)/26);if(e<1)for(let k=0;k<4;k++)sum[(y*w+x)*4+k]*=e}
  return out(sum,w,h)
 }
 window.benchArt={flat:n=>n==='wood'?flat(wood,2880,1620):n==='canvas'?flat(canvas,768,768):flat(leather,512,512),props,sets:Object.keys(SETS)}
})();0`
;(async()=>{
 let browser,p
 if(port){browser=await require('playwright').chromium.connectOverCDP('http://127.0.0.1:'+port);p=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('Bench'))}
 else{browser=await launch();p=(await boot(browser)).p}
 try{
  await p.evaluate(s=>window.inspectWorld(s),inPage)
  const want=n=>!only.length||only.includes(n)
  for(const n of ['wood','canvas','leather'])if(want(n)){
   const b=Buffer.from(await p.evaluate(n=>window.benchArt.flat(n),n),'base64')
   await sharp(b).flatten({background:'#000'}).webp({quality:n==='wood'?80:72}).toFile('art/bench-'+n+'.webp')
  }
  for(const n of await p.evaluate(()=>window.benchArt.sets))if(want(n))await sharp(Buffer.from(await p.evaluate(n=>window.benchArt.props(n),n),'base64')).webp({quality:82,alphaQuality:85}).toFile('art/bench-'+n+'.webp')
  for(const f of fs.readdirSync('art').filter(f=>f.startsWith('bench-')))console.log(f,Math.round(fs.statSync('art/'+f).size/1024)+' KB')
 }finally{if(!port)await browser.close()}
 process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
