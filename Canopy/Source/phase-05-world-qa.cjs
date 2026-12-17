// Build once with node build.cjs --out=Checks/World05.html --qa before running.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const evidence=path.resolve('../../evidence/05/world'),base=process.argv.includes('--before')?'before':'after'
fs.mkdirSync(evidence,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[],stats={}
  page.setDefaultTimeout(130000)
  page.on('pageerror',e=>{if(errors.length<3)console.log(e.message.slice(0,660));errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'&&errors.length<4){console.log(m.text().slice(0,1440));errors.push(m.text().slice(0,1800))}})
  await page.goto(require('url').pathToFileURL(path.resolve('Checks/World05.html')).href,{timeout:130000})
  await page.waitForFunction(()=>document.querySelector('#load').hidden||document.querySelector('#load').textContent.includes('Could not load'))
  if(errors.length)throw Error(errors.join('\n'))
  const inspect=code=>page.evaluate(src=>window.inspectWorld('(()=>{'+src+'})()'),code)
  stats.renderer=await inspect("lobbyHide();patrols=false;resetRound();state='paused'; $('menu').hidden=$('hud').hidden=true;refreshWorld=false;overlay.visible=false;player.root.visible=false; renderer.info.autoReset=false; const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');return dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):''")
  console.log(stats.renderer)
  async function shot(name,setup,count=1){
   let cmd="openForest();updateGrowth();treeDetail();campusLighting();renderer.info.reset();draw();let gl=renderer.getContext(),buf=new Uint8Array(4);gl.readPixels(5,10,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);return {calls:renderer.info.render.calls,tris:renderer.info.render.triangles,w:film.width,h:film.height,gl:gl.getError(),groups:scene.children.filter(x=>x.castShadow&&x.isDirectionalLight).length,controls:[grade.uniforms.damageLens?.value,grade.uniforms.lensBlur?.value,grade.uniforms.aiming?.value]}"
   let dts=[]
   stats[name]=await inspect(setup+';'+cmd)
   if(errors.length)throw Error(errors[0])
   for(let i=0;i<count;i++){let t=performance.now();await inspect(cmd);dts.push(Math.round(performance.now()-t))}
   stats[name].readback_ms=dts
   console.log(name,stats[name])
   await page.screenshot({type:'jpeg',quality:95,path:path.join(evidence,base+'-'+name+'.jpg')})
   if(errors.length)throw Error(errors[0])
  }
  let setting=k=>"Object.assign(prefs,profiles."+k+");applySettings(false);refreshWorld=false;overlay.visible=false;now=12.34;leavesTime.value=12.34;"
  let trail="camera.position.set(-8.6,stairY(-8.6,12.6)+1.58,12.6);camera.lookAt(-8.4,4.1,6.);pitch=.094;skyGroup.position.copy(camera.position)"
  await shot('eco',setting('eco')+trail,2)
  await shot('balanced',setting('balanced')+trail,2)
  await shot('trail',setting('ultra')+trail,3)
  await shot('river',"camera.position.set(-1.4,1.23,-7.1);camera.lookAt(.22,.86,-13.2);pitch=-.064;skyGroup.position.copy(camera.position)",2)
  await shot('dusk',"setBasinLight(.478)")
  await shot('night',"setBasinLight(.74)")
  if(base==='after'){
   await shot('damage',"restoreBasinLight();hurt=.52;zoom=0;prefs.blur=true")
   await shot('focus',"hurt=0;zoom=1;camera.fov=46;camera.updateProjectionMatrix()")
   await shot('nofocus',"prefs.blur=false;zoom=0")
   assert.equal(stats.trail.groups,2);assert.equal(stats.eco.groups,1)
   assert.ok(stats.damage.controls[0]>0&&stats.focus.controls[0]===0&&stats.focus.controls[1]>0&&stats.nofocus.controls[1]===0)
   await shot('dive',"camera.fov=70;camera.updateProjectionMatrix();camera.position.set(river(12),-.24,12);camera.lookAt(river(11.6),.12,11.6);stride.deep=true;zoom=0;skyGroup.position.copy(camera.position)")
   assert.ok(await inspect('return grade.uniforms.submerged.value>.5&&water.material.side===T.DoubleSide'))
   await shot('contact', "stride.deep=false;const a=actors.find(o=>!o.player);place(a,-8.57,11.83);a.hp=100;a.root.visible=a.skin.visible=true;a.root.rotation.y=.6;a.shadow.visible=true;animateActor(a,.016,0);camera.position.set(-8.23,stairY(-8.6,12.6)+.48,12.71);camera.lookAt(-8.57,stairY(-8.6,11.82)+.26,11.82);skyGroup.position.copy(camera.position)")
   assert.ok(await inspect('return ankleContact.count>=1'))
   let blurCheck=await inspect("prefs.blur=true;state='play';now+=1/60;camera.rotateY(.047);draw();state='paused';prefs.blur=false;return grade.uniforms.angular.value.length()")
   console.log('angular blur',blurCheck)
   assert.ok(blurCheck>0&&blurCheck<=.00901)
   await shot('return',setting('eco')+trail)
   assert.equal(stats.return.groups,1)
  }
  fs.writeFileSync(path.join(evidence,base+'.json'),JSON.stringify({...stats,errors},null,2))
  for(let s of Object.values(stats))if(typeof s==='object')assert.equal(s.gl,0)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,1330));process.exitCode=1})
