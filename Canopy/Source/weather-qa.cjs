const assert=require('assert'),fs=require('fs'),folder='../../evidence/6/world'
require('./mission-qa.cjs')(async({q,p})=>{
 fs.mkdirSync(folder,{recursive:true})
 const init=await q("(()=>{Theatre.hide();lobbyHide();state='paused';muted=true;startAudio();refreshWorld=false;overlay.visible=false;for(let el of ['hud','menu'])$(el).hidden=true;player.root.visible=false;TheatreWorld.enable(true);window.wx={s:{mission:DATA.missions[0],members:[],stageTime:5},set(id){this.s.step=this.s.mission.steps.find(r=>r.id===id);RouteWeather.enter(this.s,this.s.step)},advance(n){for(let i=0;i<n;i++){TheatreWorld.frame(1/60);RouteWeather.tick(this.s,1/60);Lines.frame(this.s,1/60)}let e={};RouteWeather.save(this.s,e);return e.routeWeather}};return player.skin.children.map(o=>o.name).slice(0,10)})()")
 console.log(init)
 async function snap(id,x,z,n){
 const d=await q("(()=>{wx.set('"+id+"');player.root.position.set("+x+",0,"+z+");const p=player.root.position;p.y=ground(p.x,p.z);camera.position.copy(p);camera.position.y=Math.max(p.y+.65,.07)+1;camera.lookAt(p.x+4,p.y+1.22,p.z-2.6);if(wx.s.step.id==='trench'){camera.position.y=deckHeight(p.x,p.z)+1.57;camera.lookAt(cutX(ditches[0],6),camera.position.y-.26,6)}skyGroup.position.copy(camera.position);for(let i=0;i<14;i++)openForest();campusLighting();updateGrowth();treeDetail();const saved=wx.advance("+n+");draw();return [saved,renderer.getContext().getError(),scene.getObjectByName('Pacific squall')?.visible]})()")
 console.log(id,d);assert.equal(d[1],0)
 await p.screenshot({type:'jpeg',quality:95,path:folder+'/'+id+'.jpg'})
 return d
 }
 const a=await snap('river','river(11)',11,156),b=await snap('trench','cutX(ditches[0],10)',10,240),c=await snap('return',-17,14,1152)
 const test=await q("(()=>{let e={};RouteWeather.save(wx.s,e);RouteWeather.clear();let off=!scene.getObjectByName('Pacific squall').visible;RouteWeather.restore(wx.s,e);let after=wx.advance(1);let g=actors.find(o=>o!==player);let original=g.pacific;g.pacific={profile:{role:'guard'}};g.root.visible=true;g.hp=100;g.root.position.copy(player.root.position);Lines.play(wx.s,'camp');wx.advance(45);const prime=wx.s.caption?.speaker;Lines.stop(wx.s);wx.advance(52);const bark=wx.s.caption?.speaker;g.pacific=original;RouteWeather.clear();return {off,after,prime,bark,bus:!!master,muted}})()")
 console.log(test)
 fs.writeFileSync(folder+'/stats.json',JSON.stringify({a,b,c,test},null,2))
 assert(a[0].water.local>0&&b[0].water.local<a[0].water.local&&c[2]&&test.off&&test.after.storm>.65&&test.bark&&test.bus&&test.muted)
},{evidence:'Weather6',viewport:{width:870,height:512}}).catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
