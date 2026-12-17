const assert=require('assert'),fs=require('fs'),folder='../../evidence/3/sites'
require('./mission-qa.cjs')(async ({q,p})=>{
 fs.mkdirSync(folder,{recursive:true})
 await q(`(()=>{Theatre.hide();lobbyHide();state='paused';refreshWorld=false;overlay.visible=false;for(let el of ['hud','menu'])$(el).hidden=true;player.root.visible=false;TheatreWorld.enable(true);$('briefField').hidden=false;for(let div of $('briefField').children)div.hidden=true})()`)
 const results={}
 for(let n of ['camp','letter','radio','orders','rifle','trail','prison','gate','trench','escort','strip','board']){
  let item=await q(`(()=>{let k='${n}',step={x:-8.25,z:13,id:k,prop:k,title:k}
    ObjectiveSite.show(step)
    let root=ObjectiveSite.root,journal=k==='letter'||k==='orders'
    camera.position.copy(root.position).add(new V(.05,journal?1.18:1.35,journal?.274:k==='radio'?1.3:1.86))
    camera.lookAt(root.position.clone().add(new V(0,journal?.55:k==='radio'?1.08:.34,0)))
    skyGroup.position.copy(camera.position);openForest();campusLighting();updateGrowth();treeDetail();TheatreWorld.frame(.016);ObjectiveSite.frame(.016);draw()
    return {meshes:root.children.length,depth:root.children.at(-1).material.depthTest,active:ObjectiveSite.current.id}
   })()`)
   if(['camp','letter','radio','orders','trail'].includes(n))await p.screenshot({path:folder+'/'+n+'.jpg',type:'jpeg',quality:92})
   assert(item.depth&&item.active===n)
   results[n]=item
   assert(await q("ObjectiveSite.take(ObjectiveSite.current)&&!ObjectiveSite.root.parent&&!ObjectiveSite.current"))
   if(['letter','orders','camp','radio'].includes(n)){
    await q("ObjectiveSite.frame(.016)")
    await p.waitForTimeout(230)
    await p.screenshot({path:folder+'/'+n+'-studio.jpg',type:'jpeg',quality:92})
    let before=await p.evaluate(()=>document.querySelector('#objectiveInspect canvas').toDataURL())
    await q("yaw+=.47;ObjectiveSite.frame(.13)")
    await p.waitForTimeout(210)
    let after=await p.evaluate(()=>document.querySelector('#objectiveInspect canvas').toDataURL())
    assert(before!==after)
    await q('ObjectiveSite.hide()')
   }
 }
 fs.writeFileSync(folder+'/sites.json',JSON.stringify(results,null,2))
 console.log(Object.keys(results).length)
},{evidence:'siteFixture',viewport:{width:852,height:516}}).catch(e=>{console.error(e.stack.slice(0,740));process.exitCode=1})
