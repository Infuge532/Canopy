const assert=require('assert'),fs=require('fs'),folder='../../evidence/2/exterior'
require('./mission-qa.cjs')(async ({q,p})=>{
 fs.mkdirSync(folder,{recursive:true})
 let a=await q(`(()=>{Theatre.hide();lobbyHide();state='paused';refreshWorld=false;overlay.visible=false;for(let el of ['hud','menu'])$(el).hidden=true;player.root.visible=false
 let n=compound.length
 TheatreWorld.enable(true)
 let tags=Occupation.swaps.map(([o,m,k])=>o.material.name)
 let objs=Occupation.sites.filter(g=>/tower|tent/.test(g.name)).map(g=>[g.name,...g.position.toArray()])
 let walls=compound.length-n
 TheatreWorld.enable(false)
 let restored=compound.length===n&&Occupation.swaps.every(([o,m])=>o.material===m)
 TheatreWorld.enable(true)
 return {walls,restored,repeated:walls===compound.length-n,tags,objs,sites:Occupation.sites.length}
 })()`)
 console.log(JSON.stringify(a))
 fs.writeFileSync(folder+'/report.json',JSON.stringify(a,null,2))
 async function shot(n,x,y,z,a,b,c){
 await q('(()=>{camera.position.set('+[x,y,z]+');camera.lookAt('+[a,b,c]+');skyGroup.position.copy(camera.position);openForest();treeDetail();updateGrowth();campusLighting();TheatreWorld.frame(.016);draw()})()')
 await p.screenshot({path:folder+'/'+n+'.jpg',type:'jpeg',quality:94})
 }
 await shot('gate',-17.63,3.25,16.6,-17,3.68,12.9)
 await shot('sign',-17.74,3.31,14.33,-17,3.86,12.9)
 let i=0;for(let [k,x,y,z] of a.objs)await shot((k.endsWith('tower')?'tower':'tent')+i++,x+(i===1?3.1:.74),y+(i===1?3.3:2.12),z+(k.endsWith('tower')?(i===1?4.61:7.17):3.8),x,y+(k.endsWith('tower')?3.81:1.35),z)
 assert(a.restored&&a.repeated&&a.tags.length>=58&&a.objs.length===4)
},{evidence:'exterior',viewport:{width:900,height:560}}).catch(e=>{console.error(e.message);process.exitCode=1})
