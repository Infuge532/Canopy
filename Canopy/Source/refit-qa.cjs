const assert=require('assert'),fs=require('fs'),folder='../../evidence/cast-refit'
require('./mission-qa.cjs')(async({q,p})=>{
 fs.mkdirSync(folder,{recursive:true})
 const init=await q("(()=>{if(typeof Expression==='undefined')throw Error('Expression not loaded');Theatre.hide();lobbyHide();state='paused';refreshWorld=false;overlay.visible=false;for(let el of ['hud','menu'])$(el).hidden=true;player.root.visible=false;Portraits.prepare();return Object.keys(DATA.story.roles)})()")
 console.log(init)
 async function snap(name,ids,open,emotions=[null,null,null],yaw=.21){
 let d=await q("(()=>{const group=new T.Scene(),eye=new T.PerspectiveCamera(23,1.5,.015,4),light=new T.DirectionalLight(0xfff3e8,2.85),rim=new T.DirectionalLight(0xffdbb5,1.93);light.position.set(-2,3,-4);rim.position.set(1.5,1.2,2);group.add(new T.HemisphereLight(0xe1eeff,0xf3d8b2,1.21),light,rim);group.background=new T.Color(0x252927);group.environment=scene.environment;eye.position.set(0,0,-1.1);eye.lookAt(0,0,0);camera.position.copy(eye.position);let stats=[];for(let [i,[role,idx]] of "+JSON.stringify(ids)+".entries()){let h=Portraits.make(DATA.story.roles[role][idx]);group.add(h);h.position.x=.215*(1-i);h.rotation.y="+yaw+"*(1-i);Expression.preview(h,("+JSON.stringify(emotions)+")[i],.8);let face=h.getObjectByName('Resident'),d=face.morphTargetDictionary,blink=0;for(let j=0;j<400;j++){Portraits.frame(h,1/60,"+open+");blink=Math.max(blink,face.morphTargetInfluences[d.Blink])}stats.push([role,h.children[0].children.length,blink,face.morphTargetInfluences[d.Jaw],face.morphTargetInfluences[d.BrowKnit],face.morphTargetInfluences[d.SmileBias],(h.getObjectByName('Stubble')?.geometry.attributes.position.count||0)/3])}renderer.setRenderTarget(null);renderer.clear();renderer.render(group,eye);return [stats,renderer.getContext().getError()]})()")
 console.log(name,d);assert.equal(d[1],0)
 await p.screenshot({type:'jpeg',quality:95,path:folder+'/'+name+'.jpg'})
 return d
 }
 const made=await q('Object.values(DATA.story.roles).flat().map(p=>Portraits.make(p).getObjectByName("Resident").geometry.index.count)');assert.equal(made.length,29);assert(made.every(Boolean))
 const a=await snap('crew',[['jackson',0],['hayes',0],['miller',0]],'false')
 const b=await snap('speech',[['jackson',0],['hayes',0],['miller',0]],'{open:.69,round:.29}')
 const c=await snap('cast',[['guard',0],['prisoner',3],['player',1]],'false')
 const d=await snap('expression',[['jackson',0],['jackson',0],['jackson',0]],'false',['wry','concerned','stern'],0)
 const e=await snap('oblique',[['hayes',0],['prisoner',8],['jackson',0]],'false',['concerned',null,'wry'],.79)
 assert(a[0].every(v=>v[2]>.69)&&b[0].every(v=>v[3]>.5)&&a[0][0][6]>1500&&a[0][1][6]>2000&&d[0][0][4]!==d[0][2][4]);fs.writeFileSync(folder+'/stats.json',JSON.stringify({made,a,b,c,d,e},null,2))
},{evidence:'Portrait7',viewport:{width:1152,height:768}}).catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})


