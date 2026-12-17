// One render target for the open item, using the existing WebGL context.
// The scene holds clones with shared geometry. Redraw only on interaction.
let itemPreview=null,itemFrame=0,itemDrag=null
function clearPreview(){
 cancelAnimationFrame(itemFrame)
 itemFrame=0;itemDrag=null
 itemPreview?.target.dispose()
 itemPreview=null
}
function closeInspect(){
 clearPreview()
 if($('itemInspect').open)$('itemInspect').close()
}
function itemStill(k){
 clearPreview()
 $('itemCanvas').hidden=$('itemTools').hidden=$('itemHint').hidden=true
 $('itemFallback').innerHTML=icon(k)
 $('itemFallback').hidden=false
}
function inspectPack(k){
 if(!kitInfo[k])return
 clearPreview()
 setText('itemTitle',kitNames[k]);setText('itemCount',qty(k)+' stored')
 setText('itemInfo',kitInfo[k][0])
 const dialog=$('itemInspect'),canvas=$('itemCanvas')
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 try{
  const g=packSubject(k),ctx=canvas.getContext('2d')
  if(!g||!ctx)return itemStill(k)
  const size=canvas.width,studio=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.01,50)
  studio.environment=scene.environment;studio.environmentIntensity=.58
  studio.add(new T.HemisphereLight(0xe4f2ff,0xd6ba99,1.25))
  const key=new T.DirectionalLight(0xffe8c4,3.3),rim=new T.DirectionalLight(0x9adaff,4.2)
  key.position.set(-3,5,4);rim.position.set(4,3,-2);studio.add(key,rim)
  lens.position.z=12
  const turn=group(studio),pivot=group(turn)
  g.visible=true;g.position.set(0,0,0);g.rotation.set(0,0,0)
  pivot.add(g);pivot.rotation.set(...(packAngles[k]||[.4,.36,-.08]),'ZXY')
  pivot.updateMatrixWorld(true)
  const box=new T.Box3().setFromObject(pivot,true),dims=box.getSize(new V())
  if(box.isEmpty()||!isFinite(dims.length())||dims.length()<.001)return itemStill(k)
  pivot.position.copy(box.getCenter(new V())).negate()
  turn.scale.setScalar(1.76/dims.length())
  itemPreview={k,studio,lens,turn,ctx,size,img:ctx.createImageData(size,size),pixels:new Uint8Array(size*size*4),
   target:new T.WebGLRenderTarget(size,size,{colorSpace:T.SRGBColorSpace})}
  $('itemCanvas').hidden=$('itemTools').hidden=$('itemHint').hidden=false
  $('itemFallback').hidden=true
  paintItem()
 }catch(e){console.warn('Item still',k,e);itemStill(k)}
}
function paintItem(){
 itemFrame=0
 if(!itemPreview)return
 const {k,studio,lens,ctx,size,target,pixels,img}=itemPreview
 const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),clear=renderer.getClearColor(new T.Color()),shadows=renderer.shadowMap.enabled
 try{
  renderer.shadowMap.enabled=false
  renderer.setRenderTarget(target);renderer.setClearColor(0,0)
  renderer.clear();renderer.render(studio,lens)
  renderer.readRenderTargetPixels(target,0,0,size,size,pixels)
  for(let y=0;y<size;y++)img.data.set(pixels.subarray(y*size*4,(y+1)*size*4),(size-y-1)*size*4)
  if(k==='fire')for(let i=0;i<img.data.length;i+=4)img.data[i+3]=max(img.data[i+3],img.data[i])
  ctx.putImageData(img,0,0)
 }catch(e){console.warn('Inspection unavailable',e);itemStill(k)}
 finally{renderer.setRenderTarget(prev);renderer.setClearColor(clear,alpha);renderer.shadowMap.enabled=shadows}
}
function turnItem(x,y,z=1){
 if(!itemPreview)return
 let {turn,lens}=itemPreview
 turn.rotation.y+=x;turn.rotation.x=clamp(turn.rotation.x+y,-1.55,1.55)
 lens.zoom=clamp(lens.zoom*z,.7,2.4);lens.updateProjectionMatrix()
 if(!itemFrame)itemFrame=requestAnimationFrame(paintItem)
}
$('itemInspect').addEventListener('close',()=>{if(!$('itemInspect').open)clearPreview()})
$('itemDone').onclick=closeInspect
$('itemLeft').onclick=()=>turnItem(-.42,0)
$('itemRight').onclick=()=>turnItem(.42,0)
$('itemCenter').onclick=()=>{
 if(itemPreview){itemPreview.turn.rotation.set(0,0,0);itemPreview.lens.zoom=1;turnItem(0,0)}
}
$('itemCanvas').onpointerdown=e=>{
 if(e.button!==0)return
 itemDrag=[e.clientX,e.clientY];e.target.setPointerCapture(e.pointerId)
}
$('itemCanvas').onlostpointercapture=()=>{itemDrag=null}
$('itemCanvas').onpointermove=e=>{
 if(!itemDrag||!e.target.hasPointerCapture(e.pointerId))return
 turnItem((e.clientX-itemDrag[0])*.015,(e.clientY-itemDrag[1])*.012);itemDrag=[e.clientX,e.clientY]
}
$('itemCanvas').addEventListener('wheel',e=>{e.preventDefault();turnItem(0,0,e.deltaY>0?.91:1.1)},{passive:false})
