const assert=require('assert'),fs=require('fs'),folder='../../evidence/7/world'
require('./mission-qa.cjs')(async({q,p})=>{
 fs.mkdirSync(folder,{recursive:true})
 const init=await q("(()=>{Theatre.hide();lobbyHide();state='paused';refreshWorld=false;overlay.visible=false;for(let el of ['hud','menu'])$(el).hidden=true;player.root.visible=false;TheatreWorld.enable(true);player.root.position.set(-17,2.04,-2.78);camera.position.set(-17,3.31,-2.8);for(let i=0;i<16;i++)openForest();const before=compound.length;Bamboo.show(false);const closed=compound.length;Bamboo.show(false);const dup=compound.length;return {before,closed,dup}})()")
 console.log(init)
 async function snap(id,t,eye,look){
 const d=await q("(()=>{Bamboo.pose("+t+");camera.position.set("+eye+");camera.lookAt("+look+");camera.updateMatrixWorld(true);skyGroup.position.copy(camera.position);openForest();campusLighting();updateGrowth();treeDetail();TheatreWorld.frame(.016);draw();return [Bamboo.open,Bamboo.root.children[0].rotation.y,compound.length,renderer.getContext().getError()]})()")
 console.log(id,d);assert.equal(d[3],0)
 await p.screenshot({type:'jpeg',quality:95,path:folder+'/'+id+'.jpg'})
 return d
 }
 const a=await snap('closed',0,'-17,3.36,-2.56','-17,3.14,-3.8')
 const b=await snap('lash',10,'-16.71,3.16,-3.08','-16.55,3.09,-3.48')
 const c=await snap('split',14.63,'-16.71,3.16,-3.08','-16.55,3.09,-3.48')
 const d=await snap('open',17,'-17,3.36,-2.56','-17,3.14,-3.8')
 const last=await q("(()=>{Bamboo.hide();const back=compound.length;Bamboo.show(true);const restored=Bamboo.open;Bamboo.hide();return {back,restored,count:compound.length}})()")
 fs.writeFileSync(folder+'/stats.json',JSON.stringify({a,b,c,d,last,init},null,2))
 assert(init.closed===init.dup&&init.closed===init.before+5&&last.restored&&last.count===init.before&&last.back===init.before&&!c[0]&&d[0]&&d[1]<-1.51)
},{evidence:'Cage7',viewport:{width:880,height:520}}).catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
