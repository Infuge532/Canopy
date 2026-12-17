const assert=require('assert'),fs=require('fs'),folder='../../evidence/meadow'
require('./mission-qa.cjs')(async({q,p})=>{
 fs.mkdirSync(folder,{recursive:true})
 const init=await q("(()=>{Theatre.hide();lobbyHide();state='paused';refreshWorld=false;overlay.visible=false;for(let el of ['hud','menu'])$(el).hidden=true;player.root.visible=false;TheatreWorld.enable(true);return Meadow.stats()})()")
 console.log(init)
 async function snap(id,x,z,h,level){
 const d=await q("(()=>{prefs.detail="+level+";let p=player.root.position;p.set("+x+",0,"+z+");for(let i=0;i<18;i++)openForest();p.y=skinY(p.x,p.z);camera.position.copy(p);camera.position.y+="+h+";camera.lookAt(p.x+3,p.y+.43,p.z-2.6);skyGroup.position.copy(camera.position);campusLighting();updateGrowth();treeDetail();let timings=[];for(let i=0;i<72;i++){leavesTime.value=i/60;TheatreWorld.frame(1/60);timings.push(Meadow.stats().lastBuild)}draw();let error=renderer.getContext().getError(),roots=0,mismatch=0,bad=0,near=0;let m=TheatreWorld.root.getObjectByName('Pacific / folded cogongrass');for(let mesh of m.children){let buf=mesh.instanceMatrix.array;for(let j=0;j<buf.length;j+=16){let x=mesh.position.x+buf[j+12],z=mesh.position.z+buf[j+14],y=buf[j+13];roots++;if(Math.abs(skinY(x,z)-y-.009)>.001)mismatch++;if(y<0||reserved(x,z)||onTrail(x,z)||TheatreWorld.field(x,z)<0||bank(x,z)<.0||lotRoad(x,z)<.78)bad++;if(Math.hypot(x-p.x,z-p.z)<3)near++}}return {...Meadow.stats(),p:p.toArray(),error,roots,mismatch,bad,near3m:near,median:timings.sort((x,y)=>x-y)[35],p90:timings[65]}})()")
 console.log(id,d);assert.equal(d.error,0)
 await p.screenshot({type:'jpeg',quality:95,path:folder+'/'+id+'.jpg'})
 return d
 }
 const a=await snap('grove',-9,18,.66,2)
 const b=await snap('airfield',-52,44,1.6,2)
 const c=await snap('jungle',30,30,.88,2)
 const d=await snap('low',30,30,.88,0)
 const stop=await q('(()=>{TheatreWorld.enable(false);return Meadow.stats()})()')
 fs.writeFileSync(folder+'/stats.json',JSON.stringify({a,b,c,d,stop},null,2))
 assert([a,b,c,d].every(v=>!v.mismatch&&!v.bad)&&Math.max(a.visible,b.visible,c.visible)>75000&&d.visible<c.visible&&!stop.count)
},{evidence:'Meadow7',viewport:{width:940,height:551}}).catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
