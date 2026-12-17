const assert=require('assert'),fs=require('fs'),folder='../../evidence/4/runway'
require('./mission-qa.cjs')(async({q,p})=>{
 fs.mkdirSync(folder,{recursive:true})
 let init=await q("(()=>{Theatre.hide();lobbyHide();state='paused';refreshWorld=false;overlay.visible=false;for(let el of ['hud','menu'])$(el).hidden=true;player.root.visible=false;TheatreWorld.enable(true);let n=compound.length;Runway.build();let a=Runway.root.children.length;Runway.hide();Runway.build();player.root.position.set(-66,6.4,51);camera.position.set(-63,8.82,47);for(let i=0;i<24;i++)openForest();return [a,Runway.root.children.length,compound.length-n]})()")
 console.log(init)
 async function snap(name,setup,sim){
 let d=await q("(()=>{let craft=Flight.craft;craft.visible=true;craft.position.set(-66,8.07,57);craft.rotation.x=.0845;"+setup+";skyGroup.position.copy(camera.position);openForest();campusLighting();updateGrowth();treeDetail();TheatreWorld.frame(.016);"+sim+";draw();return [propWash.value.toArray(),Runway.root.children.filter(o=>o.visible).length,renderer.getContext().getError()]})()")
 console.log(name,d);assert.equal(d[2],0)
 await p.screenshot({type:'jpeg',quality:95,path:folder+'/'+name+'.jpg'})
 return d
 }
 let view="camera.position.set(-55.7,9.12,47);camera.lookAt(-66,7.87,56)"
 let a=await snap('wash',view,"for(let i=0;i<51;i++)Runway.frame(1/60,craft,1,.85,.85)")
 let b=await snap('settled',view,"for(let i=0;i<372;i++)Runway.frame(1/60,craft,0,0,0)")
 await snap('approach',"camera.position.set(-64,17,72);camera.lookAt(-66,6.42,51)","Runway.frame(.016,craft,0,0,0)")
 let hidden=await q('(()=>{Runway.hide();return !Runway.root.visible&&!propWash.value.w})()')
 fs.writeFileSync(folder+'/stats.json',JSON.stringify({init,a,b,hidden},null,2))
 assert(init[0]===init[1]&&!init[2]&&a[0][3]>.72&&b[0][3]<.01&&hidden)
},{evidence:'Runway4',viewport:{width:920,height:560}}).catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
