// node bear-art-qa.cjs [--preview]
const fs=require('fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
process.chdir(__dirname)
const read=n=>fs.readFileSync('src/'+n,'utf8')
const builder=fs.readFileSync('build.cjs','utf8')
const engine=new Function('read',builder.slice(builder.indexOf('let three='),builder.indexOf('let assets,scans,grove'))+'return engine')(read)
const preview=process.argv.includes('--preview')
const bytes=fs.readFileSync(preview?'cache/bear-bake.glb':'assets/bear.glb')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1200}})
  page.on('pageerror',e=>console.log(e.message))
  await page.addScriptTag({content:engine+'window.Three=T;window.Model=G'})
  const result=await page.evaluate(async data=>{
    const T=window.Three,G=window.Model,V=T.Vector3
    const g=await new G.GLTFLoader().parseAsync(Uint8Array.from(atob(data),s=>s.charCodeAt(0)).buffer,'')
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1.5,.01,50),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    r.setSize(720,480);scene.add(g.scene)
    let dir=new T.DirectionalLight(0xffe5c7,3);dir.position.set(5,7,5);scene.add(dir)
    let back=new T.DirectionalLight(0xfff5da,3.4);back.position.set(-2,5,-3);scene.add(back)
    scene.add(new T.HemisphereLight(0xdceeff,0xffe5cb,1.44))
    scene.background=new T.Color(0x7c8780)
    let plane=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshStandardMaterial({color:0x646559,roughness:1}))
    plane.rotation.x=-Math.PI/2;scene.add(plane)
    r.shadowMap.enabled=true;dir.castShadow=true;dir.shadow.mapSize.set(1024,1024);dir.shadow.normalBias=.01;plane.receiveShadow=true
    const stats={}
    g.scene.traverse(m=>{if(m.isMesh){stats[m.name]=m.geometry.index.count/3;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false}})
    let mixer=new T.AnimationMixer(g.scene)
    function render(clip,t,pose){
     mixer.stopAllAction()
     const anim=g.animations.find(a=>a.name===clip)
     if(anim){let action=mixer.clipAction(anim);action.clampWhenFinished=true;action.setLoop(T.LoopOnce,1);action.play();mixer.setTime(t)}
     let [x,y,z,X,Y,Z]=pose
     cam.position.set(x,y,z);cam.lookAt(X,Y,Z);cam.updateProjectionMatrix()
     r.render(scene,cam)
     return r.domElement.toDataURL('image/jpeg',.92).split(',')[1]
    }
    const diagnostics={}
    for(const clip of g.animations){
     mixer.stopAllAction()
     const action=mixer.clipAction(clip);action.clampWhenFinished=true;action.setLoop(T.LoopOnce,1);action.play()
     const hide=g.scene.getObjectByName('BearHide'),p=new V()
     let minY=Infinity,maxFloor=-Infinity,airFrames=0,firstEnd={}
     for(let i=0;i<=Math.round(clip.duration*60);i++){
      mixer.setTime(i/60);g.scene.updateMatrixWorld(true)
      let low=Infinity
      for(let j=0;j<hide.geometry.attributes.position.count;j+=7){
       hide.getVertexPosition(j,p).applyMatrix4(hide.matrixWorld)
       low=Math.min(low,p.y)
      }
      minY=Math.min(low,minY);maxFloor=Math.max(maxFloor,low);if(low>.074)airFrames++
      if(i===0||i===Math.round(clip.duration*60))firstEnd[i===0?'first':'end']=low
     }
     diagnostics[clip.name]={minY,maxFloor,airFrames,...firstEnd}
    }
    const side=[4.35,1.49,.34,0,.72,.25],three=[2.88,1.68,3.31,0,.73,.29],face=[.67,1.23,2.32,0,1.06,1.191]
    const samples={blink:['Idle',1.23,face],closed:['Fall',1.59,[.37,.37,2.64,-.32,.21,1.05]],profile:['Idle',0,side],portrait:['Idle',0,face],overview:['Idle',0,three]}
    if(g.animations.length)Object.assign(samples,{step:['Walk',.16,side],charge:['Charge',.32,three],pounce:['Pounce',.52,[3.47,1.55,3.07,0,1.07,.31]],maul:['Maul',.38,[2.52,1.36,3.2,0,.64,.51]],fall:['Fall',1.6,three]})
    let images={}
    for(let [k,v] of Object.entries(samples))images[k]=render(...v)
    return {stats,diagnostics,images,clips:g.animations.map(a=>[a.name,+a.duration.toFixed(3),a.tracks.length])}
  },bytes.toString('base64'))
  const {images,...stats}=result
  for(let [name,data] of Object.entries(images))fs.writeFileSync('Checks/bear-'+name+'.jpg',Buffer.from(data,'base64'))
  console.log(stats.clips,stats.stats,Object.entries(stats.diagnostics).map(([k,d])=>[k,...Object.values(d).map(v=>v.toFixed(3))]))
  if(!preview){
   assert.equal(stats.clips.length,8)
   for(const [clip,d] of Object.entries(stats.diagnostics)){assert(d.minY>-.012&&d.end<.017);if(clip!=='Pounce')assert(d.maxFloor<.024)}
   fs.writeFileSync('Checks/bear-art.json',JSON.stringify(stats,null,2))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,800));process.exitCode=1})
