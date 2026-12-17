// Capture the runtime retargeted bind space for Blender authoring.
const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:760,height:524}})
 page.on('pageerror',e=>console.error(String(e).slice(0,230)))
 await page.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'Final180')+'.html').href,{timeout:95000})
 await page.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:120000})
 const q=s=>page.evaluate(s=>window.inspectWorld(s),s)
 const data=await q(`(()=>{
 const a=breachCast[0];place(a,0,0);a.root.position.setScalar(0);a.skin.position.y=0;a.root.updateMatrixWorld(true)
 const mesh=[];a.skin.traverse(o=>{if(o.isSkinnedMesh&&o.visible)mesh.push(o)})
 const sk=mesh[0].skeleton
 let bones=sk.bones.map((b,i)=>{
 const p=new V(),t=new T.Quaternion(),s=new V()
 const m=sk.boneInverses[i].clone().invert().premultiply(a.skin.matrixWorld)
 m.decompose(p,t,s)
 return [b.name.slice(9),sk.bones.indexOf(b.parent),p.toArray(),t.toArray(),b.getWorldPosition(new V()).toArray(),b.getWorldQuaternion(new T.Quaternion()).toArray()]
 })
 return {bones,mesh:mesh.map(o=>[o.name,o.geometry.attributes.position.count])}
 })()`)
 console.log(data.mesh)
 fs.writeFileSync('cast/door-reference.json',JSON.stringify(data.bones))
 const shapes=await q(`(()=>{const shapes=[];breachCast[0].skin.traverse(o=>{
 if(!o.isSkinnedMesh||!o.visible)return
 const g=o.geometry,attr=k=>{const a=g.attributes[k];return Array.from({length:a.count*a.itemSize},(_,i)=>+a.getComponent(Math.floor(i/a.itemSize),i%a.itemSize).toFixed(6))}
 shapes.push([o.name,attr('position'),Array.from(g.index.array),attr('skinIndex'),attr('skinWeight')])
 });return JSON.stringify(shapes)})()`)
 fs.writeFileSync('Checks/door-mesh.json',shapes)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
