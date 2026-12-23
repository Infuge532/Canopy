// The gun on show in the menus: the real model, drawn live by the game's own
// renderer and copied to a canvas in the page. Click it (or press F) and it
// comes apart into the parts it was built from, each with its name on a line;
// click again and it goes back together. Drag to turn it.
// The parts come from Arsenal.pieces, so a gun that changes changes here too.
const GunBench=(()=>{
 const SVG='http://www.w3.org/2000/svg',GAP=.05
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 let studio,lens,pivot,host=null,view=null,ctx=null,tags=null,wires=null,target=null,pixels=null,img=null,w=0,h=0,raf=0,last=0,fails=0
 let gun=null,shown=-1,open=0,want=0,yaw=0,spin=0,tilt=0,lean=0,drag=null,rest=0,changed=()=>{}
 const guns=new Map(),still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches

 // ---------------------------------------------------------------- the parts
 // Where each part goes, seen from the right side with the muzzle to the right.
 // lane: 'core' stays, 'back' slides off the rear, 'front' parts queue up ahead
 // of the core in this order. ride: moves along with that front part.
 // The rest is a lift (y) and a slide (x), in metres.
 const PLAN={
  Receiver:{lane:'core'},Frame:{lane:'core'},
  Stock:{lane:'back'},
  Handguard:{lane:'front',n:0},Pump:{lane:'front',n:0},'Fore-end':{lane:'front',n:0},
  Barrel:{lane:'front',n:1},Barrels:{lane:'front',n:1},
  Muzzle:{lane:'front',n:2},'Muzzle brake':{lane:'front',n:2},Compensator:{lane:'front',n:2},Suppressor:{lane:'front',n:2},'Flash hider':{lane:'front',n:2},Harpoon:{lane:'front',n:2},'Launcher mouth':{lane:'front',n:2},
  'Long-range scope':{y:.1},Scope:{y:.09},'Holo sight':{y:.085},'Red dot sight':{y:.085},'Iron sights':{y:.07},'Feed cover':{y:.075},'Carry handle':{y:.13,ride:0},
  Bolt:{y:.055,x:-.03},Hammer:{y:.045,x:-.06},Hammers:{y:.075,x:-.03},Safety:{y:.012,x:-.1},'Slide stop':{y:.012,x:-.1},
  Trigger:{y:-.05,x:.02},Grip:{y:-.075,x:-.035},Grips:{y:-.03,x:-.12},Lever:{y:-.09},
  Magazine:{y:-.1},'Drum magazine':{y:-.11},Core:{y:-.1},'Ammo box':{y:-.1},'Ammo belt':{y:-.03,x:.12},
  'Shell holder':{y:.08,x:-.06},Foregrip:{y:-.075,ride:0},Bipod:{y:-.085,ride:0},Laser:{y:.07,ride:0},'Weapon light':{y:.08,ride:0},'Magazine tube':{y:-.06,ride:1},'Heat shield':{y:.06,ride:1}
 }
 // Pistols come apart the way they are stripped: slide up, barrel under it.
 const PISTOL={Slide:{y:.095,x:.02},Barrel:{y:.045,x:.035},Compensator:{y:.045,x:.09},Muzzle:{y:.045,x:.09},'Red dot sight':{y:.16},Trigger:{y:-.035,x:.05},Magazine:{y:-.13,x:.012},Hammer:{y:.05,x:-.055}}
 const REVOLVER={Barrel:{x:.07},Cylinder:{y:.1},Hammer:{y:.05,x:-.06},Trigger:{y:-.05,x:.03},Grip:{y:-.06,x:-.07}}
 function build(i){
  const parts=Arsenal.pieces(i),turn=new T.Group(),list=[]
  // Turned so the muzzle points right; x here runs along the gun.
  turn.rotation.y=-PI/2
  for(const [name,g] of parts){turn.add(g);list.push({name,g})}
  turn.updateMatrixWorld(true)
  const all=new T.Box3();for(const p of list){p.box=new T.Box3().setFromObject(p.g,true);all.union(p.box)}
  const mid=all.getCenter(new V()),size=all.getSize(new V())
  for(const p of list){p.box.translate(mid.clone().negate());p.mid=p.box.getCenter(new V())}
  turn.position.copy(mid).negate()
  const has=n=>parts.has(n),plan=has('Cylinder')?REVOLVER:has('Slide')?PISTOL:PLAN,gap=GAP*clamp(size.x/.9,.5,1.1)
  const core=list.filter(p=>PLAN[p.name]?.lane==='core').reduce((b,p)=>b.union(p.box),new T.Box3())
  const shift=new Map(),slide={}
  if(plan===PLAN){
   for(const p of list)if(PLAN[p.name]?.lane==='back')shift.set(p,core.min.x-gap-p.box.max.x)
   let x=core.max.x+gap
   for(const p of list.filter(p=>PLAN[p.name]?.lane==='front').sort((a,b)=>PLAN[a.name].n-PLAN[b.name].n)){
    const n=PLAN[p.name].n,d=Math.max(slide[n-1]??0,x-p.box.min.x)
    shift.set(p,d);slide[n]=d;x=p.box.max.x+d+gap*.7
   }
  }
  // Every part's place when the gun is laid out, and how soon it leaves.
  for(const p of list){
   const r=plan[p.name]||PLAN[p.name]||{},ride=r.ride===undefined||plan!==PLAN?0:slide[r.ride]??slide[0]??slide[1]??0
   p.off=new V((shift.get(p)??0)+ride+(r.x||0),r.y||0,p.name==='Bolt'||p.name==='Cylinder'?.03:0)
  }
  settle(list)
  const wide=new T.Box3();for(const p of list)wide.union(p.box.clone().translate(p.off))
  const far=Math.max(...list.map(p=>p.off.length()),.01)
  // World offsets go back into the turned group's own axes: x along, z across.
  for(const p of list){p.late=.28*(1-p.off.length()/far);p.move=new V(p.off.z,p.off.y,-p.off.x)}
  // Fine wear and shading in the corners, worked out for each part alone so its
  // hidden faces are not black once it is out.
  for(const p of list)try{GunFinish.survey(p.g,p.g.children.filter(o=>o.isMesh&&!o.material.isMeshBasicMaterial&&!o.material.transparent))}catch{}
  const hold=new T.Group();hold.add(turn)
  return {hold,list,box:new T.Box3(size.clone().multiplyScalar(-.5),size.clone().multiplyScalar(.5)),wide,r:max(size.x,size.y,size.z)/2}
 }
 // Two parts above (or below) the gun must not land on each other: the one
 // farther out moves on until they clear.
 function settle(list){
  const at=p=>p.box.clone().translate(p.off),loose=list.filter(p=>abs(p.off.y)>.001).sort((a,b)=>abs(a.off.y+a.mid.y)-abs(b.off.y+b.mid.y)),done=list.filter(p=>abs(p.off.y)<=.001)
  for(const p of loose){
   const up=p.off.y>0?1:-1
   for(let k=0;k<30;k++){
    const a=at(p).expandByScalar(.008),hit=done.some(q=>{const b=at(q);return a.min.x<b.max.x&&a.max.x>b.min.x&&a.min.y<b.max.y&&a.max.y>b.min.y})
    if(!hit)break
    p.off.y+=up*.01
   }
   done.push(p)
  }
 }
 const get=i=>{if(!guns.has(i)){let g=null;try{g=build(i)}catch(e){console.warn('Gun parts '+i,e)}guns.set(i,g)}return guns.get(i)}
 // What is fitted to a gun, for the Attachments row.
 const FITTED=['Long-range scope','Scope','Holo sight','Red dot sight','Suppressor','Compensator','Muzzle brake','Foregrip','Weapon light','Laser','Bipod','Shell holder']
 function fitted(i){
  const names=new Set(get(i)?.list.map(p=>p.name)),l=FITTED.filter(n=>names.has(n)).map((n,k)=>k?n.toLowerCase():n)
  return l.length?l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0]:'None'
 }

 // ---------------------------------------------------------------- the stage
 function ready(){
  if(studio)return !!ctx
  studio=new T.Scene();view=make('canvas','gbView');ctx=view.getContext('2d')
  studio.environment=GunFinish.sky()||scene.environment;studio.environmentIntensity=1.5
  // Bright from above and behind, so a black gun stands off a dark room.
  const light=(c,p,x,y,z)=>{const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);studio.add(l)}
  studio.add(new T.HemisphereLight(0xe9f1ff,0xb8aea2,2));light(0xfff1dc,4.6,-3,5,4);light(0xd3e6ff,6.4,2.5,4,-3);light(0xffffff,2.6,1,.6,6)
  lens=new T.PerspectiveCamera(20,2,.02,60);pivot=new T.Group();studio.add(pivot)
  tags=make('div','gbTags');wires=document.createElementNS(SVG,'svg');wires.setAttribute('class','gbWires');wires.setAttribute('aria-hidden','true')
  return !!ctx
 }
 // Put gun i on show inside `el`. False when it cannot be drawn live.
 function show(i,el){
  if(!ready()||fails>2)return false
  const g=get(i);if(!g)return false
  if(shown!==i){
   pivot.clear();pivot.add(g.hold);gun=g;shown=i;yaw=-.32;rest=0;spin=0;open=want=0
   tags.replaceChildren();wires.replaceChildren()
   for(const p of g.list){p.tag=make('span','gbTag',p.name);p.wire=document.createElementNS(SVG,'path');p.dot=document.createElementNS(SVG,'circle');p.dot.setAttribute('r','2.6');wires.append(p.wire,p.dot);tags.append(p.tag);p.tall=p.long=0}
   view.classList.remove('in');void view.offsetWidth;view.classList.add('in')
   changed()
  }
  if(view.parentNode!==el){host=el;el.replaceChildren(view,wires,tags)}
  wake();return true
 }
 function wake(){if(!raf&&host){last=0;raf=requestAnimationFrame(frame)}}
 function take(on=!want){
  if(!gun)return
  want=on?1:0;rest=0;spin=0;gun.free=false;if(still())open=want
  tone(want?420:760,want?760:420,.07,.09);if(want)noise(900,.07,.05)
  host?.classList.toggle('apart',!!want);changed();wake()
 }
 const ease=x=>1-(1-clamp(x))**3
 function pose(){
  for(const p of gun.list){const k=ease((open-p.late)/(1-.28));p.g.position.copy(p.move).multiplyScalar(k)}
 }
 function frame(t){
  raf=0
  if(!host?.isConnected||host.closest('[hidden]')||!gun||document.hidden)return
  raf=requestAnimationFrame(frame)
  if(last&&t-last<(want===open?31:15))return
  const dt=last?min(.05,(t-last)/1000):0;last=t
  open=want>open?min(want,open+dt/.75):max(want,open-dt/.55)
  // It rests side on with a slow sway, and stays where a drag leaves it.
  rest+=dt
  if(!drag){yaw+=spin*dt;spin*=Math.exp(-dt*3.2);const goal=want?0:-.3+.16*sin(rest*.5);if(!gun.free)yaw+=(goal-yaw)*(1-Math.exp(-dt*(want?5:1.6)))}
  tilt+=(lean-tilt)*min(1,dt*6)
  const dpr=min(devicePixelRatio||1,2),cw=host.clientWidth,ch=host.clientHeight;let W=Math.round(cw*dpr),H=Math.round(ch*dpr)
  if(W<8||H<8)return
  const fit=min(1,sqrt(3e6/(W*H)));W=Math.round(W*fit);H=Math.round(H*fit)
  if(W!==w||H!==h){
   target?.dispose();target=new T.WebGLRenderTarget(W,H,{colorSpace:T.SRGBColorSpace,samples:4})
   pixels=new Uint8Array(W*H*4);view.width=W;view.height=H;img=ctx.createImageData(W,H);w=W;h=H
  }
  pose()
  const k=ease(open),v=Math.tan(lens.fov*PI/360),side=v*W/H,a=gun.box,b=gun.wide
  // Whole, it is framed for a full turn. Apart, for the row of parts, with room for the names.
  const mx=k*(b.min.x+b.max.x)/2,my=k*(b.min.y+b.max.y)/2,halfW=mix(gun.r,(b.max.x-b.min.x)/2,k),halfH=mix((a.max.y-a.min.y)/2*1.08,(b.max.y-b.min.y)/2,k)
  const d=max(halfW/(mix(.84,.95,k)*side),halfH/(mix(.8,.72,k)*v))
  pivot.rotation.set(mix(.07,.02,k)+tilt*.2,yaw,0,'YXZ');gun.hold.position.set(-mx,-my,0)
  lens.aspect=W/H;lens.position.set(0,0,d);lens.lookAt(0,0,0);lens.updateProjectionMatrix();lens.updateMatrixWorld()
  const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),clear=renderer.getClearColor(new T.Color()),shadows=renderer.shadowMap.enabled
  try{
   renderer.shadowMap.enabled=false;renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(studio,lens)
   renderer.readRenderTargetPixels(target,0,0,W,H,pixels)
   const row=W*4,data=img.data
   for(let y=0;y<H;y++)data.set(pixels.subarray(y*row,(y+1)*row),(H-y-1)*row)
   ctx.putImageData(img,0,0);fails=0
  }catch(e){console.warn('Gun bench',e);if(++fails>2){cancelAnimationFrame(raf);raf=0;shown=-1;changed()}}
  finally{renderer.setRenderTarget(prev);renderer.setClearColor(clear,alpha);renderer.shadowMap.enabled=shadows}
  label(cw,ch,k)
 }
 // Names sit in a row above the parts that went up and below those that went
 // down, nudged apart so none covers another, each on a line to its part.
 const at=new V()
 function label(W,H,k){
  const see=clamp((k-.72)/.28);tags.style.opacity=wires.style.opacity=see
  if(!see){tags.hidden=true;wires.style.display='none';return}
  tags.hidden=false;wires.style.display='';wires.setAttribute('viewBox','0 0 '+W+' '+H)
  const list=[]
  for(const p of gun.list){
   if(!p.long){p.long=p.tag.offsetWidth||p.name.length*8+20;p.tall=p.tag.offsetHeight||30}
   let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9
   for(let c=0;c<8;c++){at.set(c&1?p.box.max.x:p.box.min.x,c&2?p.box.max.y:p.box.min.y,c&4?p.box.max.z:p.box.min.z).add(p.off).add(gun.hold.position).applyEuler(pivot.rotation).project(lens);const x=(at.x+1)*W/2,y=(1-at.y)*H/2;x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
   at.copy(p.mid).add(p.off).add(gun.hold.position).applyEuler(pivot.rotation).project(lens)
   list.push({p,x:(at.x+1)*W/2,y:(1-at.y)*H/2,x0,x1,y0,y1,up:p.off.y+p.mid.y*.4>=-.012})
  }
  const placed=[],gapX=6,clash=(a,b)=>a.l<b.l+b.w+gapX&&a.l+a.w+gapX>b.l&&a.t<b.t+b.h+4&&a.t+a.h+4>b.t
  // Nearest the middle first, so the short lines stay short.
  list.sort((a,b)=>abs(a.y-H/2)-abs(b.y-H/2)||a.x-b.x)
  for(const o of list){
   const b={l:clamp(o.x-o.p.long/2,4,max(4,W-o.p.long-4)),t:o.up?o.y0-o.p.tall-16:o.y1+16,w:o.p.long,h:o.p.tall},step=o.up?-6:6
   for(let n=0;n<40&&(placed.some(q=>clash(b,q))||list.some(q=>q!==o&&b.l<q.x1&&b.l+b.w>q.x0&&b.t<q.y1&&b.t+b.h>q.y0&&q.y1-q.y0<H*.5));n++)b.t+=step
   b.t=clamp(b.t,2,max(2,H-b.h-2))
   // Pushed against the edge: step sideways instead.
   for(let n=1;n<40&&placed.some(q=>clash(b,q));n++)b.l=clamp(o.x-b.w/2+(n%2?1:-1)*Math.ceil(n/2)*14,4,max(4,W-b.w-4))
   placed.push(b)
   o.p.tag.style.transform='translate('+b.l.toFixed(1)+'px,'+b.t.toFixed(1)+'px)'
   const below=b.t>o.y,ly=below?b.t:b.t+b.h,lx=clamp(o.x,b.l+8,b.l+b.w-8)
   o.p.wire.setAttribute('d','M'+lx.toFixed(1)+' '+ly.toFixed(1)+'L'+o.x.toFixed(1)+' '+o.y.toFixed(1))
   o.p.dot.setAttribute('cx',o.x.toFixed(1));o.p.dot.setAttribute('cy',o.y.toFixed(1))
  }
 }
 // ---------------------------------------------------------------- the pointer
 // A press that hardly moves is a click; anything longer turns the gun.
 function hands(el){
  el.addEventListener('pointerdown',e=>{if(e.button||!gun||fails>2)return;drag={x:e.clientX,y:e.clientY,t:performance.now(),far:0};spin=0;try{el.setPointerCapture(e.pointerId)}catch{}e.preventDefault()})
  el.addEventListener('pointermove',e=>{
   const r=el.getBoundingClientRect();lean=clamp(((e.clientY-r.top)/(r.height||1)-.5)*2,-1,1)
   if(!drag)return
   const dx=e.clientX-drag.x,t=performance.now();drag.far+=abs(dx)+abs(e.clientY-drag.y)
   if(drag.far>5){const d=dx/max(160,r.width)*PI*1.5;gun.free=true;yaw+=d;spin=clamp(d/max(.016,(t-drag.t)/1000),-6,6)}
   drag.x=e.clientX;drag.y=e.clientY;drag.t=t
  })
  el.addEventListener('pointerup',e=>{const d=drag;drag=null;if(d&&d.far<=5)take()})
  el.addEventListener('pointercancel',()=>{drag=null});el.addEventListener('pointerleave',()=>{lean=0})
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})
 return {show,take,hands,fitted,get,wake,whole(){if(want){want=open=0;host?.classList.remove('apart')}},onchange(f){changed=f},get apart(){return !!want},get shown(){return shown},get live(){return !!ctx&&fails<3},
  parts:i=>get(i)?.list.map(p=>p.name)||[]}
})()
