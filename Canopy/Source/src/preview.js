// A detachable timber lookout. Uses only the game's licensed wood/iron
// materials and original geometry, with no navigation or spawn side effects.
function makeJungleLookout(){
 const root=new T.Group(),frame=[],platform=[],ironwork=[],shade=[],rails=[]
 root.name='Ridge watch • raised guardhouse'
 function board(list,x,y,z,w,h,d,angle=0,tilt=0){
  list.push(new T.BoxGeometry(w,h,d).rotateX(tilt).rotateY(angle).translate(x,y,z))
 }
 function pole(x,y,z,X,Y,Z,r=.06,list=frame){
  line(list,new V(x,y,z),new V(X,Y,Z),r,r*.92,9)
 }
 for(let s of [-1,1])for(let k of [-1,1]){
  let x=s*1.28,z=k*1.28
  pole(x*1.23,-1,z*1.23,x,4.57,z,.139)
  pole(x,4.48,z,x,6.58,z,.104)
  pole(x*1.2,.54,z*1.18,-x,4.4,z,.074)
  pole(x*1.22,.55,z*1.18,x,4.41,-z,.072)
  pole(x*.96,3.31,z,x*1.45,4.46,z,.092)
  pole(x,6.54,z,-x,6.54,z,.091)
  for(let n=0;n<4;n++)pole(x,4.44+n*.067,z-.14,x,4.44+n*.067,z+.14,.034,rails)
 }
 for(let i=-7;i<=7;i++)board(platform,i*.237,4.65,0,.228,.132,3.48)
 for(let s of [-1,1]){
  for(let i=0;i<4;i++){
   board(rails,0,4.84+i*.193,1.38*s,2.88,.174,.065)
   board(rails,1.38*s,4.84+i*.193,0,.066,.174,2.88)
  }
  board(frame,0,4.41,s*1.36,3.69,.18,.17)
  board(frame,s*1.38,4.49,0,.18,.2,3.64)
  board(frame,0,5.59,s*1.36,3.08,.096,.133)
  board(ironwork,0,6.83,s*.99,4.06,.107,2.2,0,s*.355)
  for(let i=-7;i<=7;i++)
   pole(i*.281,7.28,0,i*.281,6.56,s*2.04,.036,ironwork)
  pole(-2.12,6.45,s*2.06,2.12,6.45,s*2.06,.078)
  pole(-.79+s*.29,-.68,1.98,-.79+s*.29,5.1,1.61,.043)
 }
 pole(-2.15,7.29,0,2.15,7.29,0,.098,ironwork)
 for(let n=0;n<15;n++)pole(-1.09,n*.31,1.945-n*.021,-.49,n*.31,1.945-n*.021,.033)
 function lantern(x,y,z,large=1){
  pole(x,y+.25,z,x,y+.59,z,.016,ironwork)
  shade.push(new T.SphereGeometry(.172*large,14,10).scale(1,1.41,1).translate(x,y,z))
  for(let h of [-.218,.218])board(ironwork,x,y+h*large,z,.246*large,.064,.246*large)
  for(let i=-2;i<=2;i++)ironwork.push(new T.TorusGeometry((.172-.007*i*i)*large,.006,4,14).rotateX(PI/2).translate(x,y+i*.062*large,z))
  let halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff7121,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}))
  halo.position.set(x,y,z+.19*large);halo.scale.setScalar(1.74*large);root.add(halo)
 }
 for(let x of [-1.45,0,1.45])lantern(x,5.96,1.91)
 for(let x of [-2.62,2.58]){
  pole(x,-1,2.97,x,2.74,2.97,.084)
  pole(x,2.67,2.97,x,2.67,3.87,.058)
  lantern(x,2.1,3.74,1.38)
 }
 const siding=surface('weathered_planks',0xb28362)
 const trunk=surface('wooden_rough_planks',0x876751)
 const tin=surface('rusty_corrugated_iron',0x514b43,.52)
 for(let [list,material] of [[frame,trunk],[rails,siding],[platform,siding],[ironwork,tin],[shade,flat(0xffffff,{fog:false})]]){
  let m=mesh(root,merge(list),material)
  m.receiveShadow=list!==shade
  if(list===shade)material.color.setRGB(6.4,1.1,.082)
 }
 return root
}
const locationPreview=(()=>{
 let kit,index=0,last=-1
 function prepare(){
  let tower=makeJungleLookout()
  tower.position.set(-8.34,stairY(-8.34,7.4)-.31,7.4);tower.rotation.y=-.19;tower.scale.setScalar(.91)
  const colorTarget=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
  const display=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const resolve=new T.Scene(),lens=new T.PerspectiveCamera(54,1,.058,104)
  let uniforms={image:{value:colorTarget.texture},story:{value:0},time:{value:0},toneMappingExposure:{value:1}}
  mesh(resolve,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 q;void main(){q=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   #include <tonemapping_pars_fragment>
   varying vec2 q;
   uniform float story,time;
   uniform sampler2D image;
   void main(){
    vec3 c=texture2D(image,q).rgb;
    vec2 a=q-.5;
    float fog=sin(q.x*3.8-time*.44+sin(q.y*7.+time*.12))+cos(q.x*9.-time*.24+q.y*6.);
    float mist=exp(-pow(abs(q.y-.47-.058*fog)*9.,2.))*(.47+.22*fog);
    c=mix(c,c*vec3(.63,.87,.94),story);
    c=max(c,story*vec3(.016,.032,.038));
    c+=mix(vec3(.89,1.,.71),vec3(.39,.62,.71),story)*mist*mix(.037,.13,story);
    c*=1.-.66*dot(a,a);
    c=ACESFilmicToneMapping(c*mix(1.235,.91,story));
    gl_FragColor=vec4(pow(c,vec3(.455)),1.);
   }`
  }))
  return {lens,tower,resolve,colorTarget,display,uniforms,slots:[{},{}]}
 }
 function render(which,t){
  let canvas=$(which?'previewJapan':'previewCanopy')
  if(!canvas)return
  let {lens,tower,resolve,colorTarget,display,uniforms,slots}=kit
  let slot=slots[which]
  if(slot.busy)return
  const ratio=clamp(canvas.clientWidth/max(1,canvas.clientHeight),.6,2.75)
  const w=clamp(Math.round(canvas.clientWidth*1.13),320,prefs.detail?800:648),h=min(816,Math.round(w/ratio))
  if(slot.w!==w||slot.h!==h){
   slot.w=w;slot.h=h
   slot.img=new ImageData(w,h);slot.pixels=new Uint8Array(slot.img.data.buffer)
   slot.ctx??=canvas.getContext('2d',{alpha:false})
  }
  const original=renderer.getRenderTarget(),oldSky=skyGroup.position.clone()
  const fields=scene.fog,oldMist=fields.color.clone(),oldDensity=fields.density
  const mirror=refreshMirror.value,update=renderer.shadowMap.needsUpdate
  const hidden=[],revealed=[]
  function hide(o){if(o?.visible){o.visible=false;hidden.push(o)}}
  try{
   colorTarget.setSize(w,h);display.setSize(w,h)
   lens.near=which?1.18:.058
   lens.aspect=w/h
   lens.fov=(which?53:62)+max(0,1-lens.aspect)*18
   lens.updateProjectionMatrix()
   let drift=prefs.motion*sin(t*.285)
   if(which){
    scene.add(tower)
    lens.position.set(-9.3+.56*drift,5.49+.13*drift,16.85)
    lens.lookAt(-8.54+.073*drift,6.59,7.4)
    fields.color.set(0x92aeb1);fields.density=.057+.003*drift
    for(let row of habitatLOD)if(row.m.userData.floor==='ivy'&&hypot(row.x+8,row.z-9)<12)hide(row.m)
   }else{
    lens.position.set(-1.44+.39*drift,1.50+.12*drift,-5.11)
    lens.lookAt(.21+.15*drift,1.14,-13.15)
   }
   for(let row of nearScans)if(!row.m.visible&&hypot(row.x-lens.position.x,row.z-lens.position.z)<min(row.d,27)){
    row.m.visible=true;revealed.push(row.m)
   }
   skyGroup.position.copy(lens.position)
   for(let a of actors){hide(a.root);hide(a.shadow)}
   hide(basinPeer?.root);hide(basinPeer?.shadow)
   hide(ankleContact)
   renderer.shadowMap.needsUpdate=false;refreshMirror.value=0
   renderer.setRenderTarget(colorTarget);renderer.clear()
   renderer.render(scene,lens)
   uniforms.story.value=which;uniforms.time.value=t
   renderer.setRenderTarget(display)
   renderer.render(resolve,flatCam)
   slot.busy=true
   renderer.readRenderTargetPixelsAsync(display,0,0,w,h,slot.pixels).then(()=>{
    // Resizing a canvas blanks it to black, so it waits for the new picture.
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    slot.ctx.putImageData(slot.img,0,0);slot.frames=(slot.frames||0)+1
   }).finally(()=>slot.busy=false)
  }finally{
   renderer.setRenderTarget(original)
   tower.removeFromParent()
   skyGroup.position.copy(oldSky);fields.color.copy(oldMist);fields.density=oldDensity
   renderer.shadowMap.needsUpdate=update;refreshMirror.value=mirror
   for(let o of hidden)o.visible=true
   for(let o of revealed)o.visible=false
  }
 }
 return function locationPreview(){
  let t=performance.now()/1000
  if(last>0&&t-last<.076)return
  kit??=prepare()
  if(last<0||t-last>1.1){render(0,t);render(1,t)}
  else render(index++%2,t)
  last=t
 }
})()
