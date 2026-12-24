// Joins real copies of the game through a local stand-in for the room service.
// Shared by the arena tests. `file` is a --qa build.
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),url=require('url')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
function fakePeer(){
 const conns=new Map();let self
 window.Peer=class{constructor(id){this.id=id;this.ev={};self=this;hub('reg',id).then(()=>this.ev.open?.(id))}
  on(k,f){this.ev[k]=f}
  connect(to,o){const c=conn('c'+Math.random().toString(36).slice(2),o.label);hub('connect',this.id,to,c.key).then(ok=>ok?c.go():this.ev.error?.({type:'peer-unavailable'}));return c}
  destroy(){this.destroyed=true;hub('bye',this.id)}reconnect(){}disconnect(){}}
 function conn(key,label){const ev={},c={key,label,serialization:'raw',open:false,on(k,f){ev[k]=f},ev,dataChannel:{bufferedAmount:0},send(s){hub('send',self.id,key,s)},close(){if(!c.open)return;c.open=false;hub('close',self.id,key);ev.close?.()},go(){c.open=true;ev.open?.()}};conns.set(key,c);return c}
 window.hubIn=(kind,key,x)=>{if(kind==='conn'){const c=conn(key,x);self.ev.connection(c);setTimeout(()=>c.go(),5)}else if(kind==='data')conns.get(key)?.ev.data?.(x);else if(kind==='close'){const c=conns.get(key);if(c?.open){c.open=false;c.ev.close?.()}}}
}
async function openArena({file='Checks/Arena.html',names=['Juniper','Rowan'],width=1280,height=760,wire={delay:0},query=''}={}){
 const b=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 const errors=[],ctx=await b.newContext({viewport:{width,height}}),peers=new Map(),links=new Map()
 await ctx.exposeBinding('hub',async({page},kind,id,x,y)=>{
  const push=(p,...a)=>p.evaluate(a=>window.hubIn(...a),a).catch(()=>{})
  if(kind==='reg'){peers.set(id,page);return true}
  if(kind==='connect'){const host=peers.get(x);if(!host)return false;links.set(y,[page,host]);await push(host,'conn',y,'canopy-arena-v1');return true}
  const l=links.get(x);if(!l)return
  const to=l[0]===page?l[1]:l[0]
  if(kind==='send'&&wire.delay)setTimeout(()=>push(to,'data',x,y),wire.delay);else if(kind==='send')push(to,'data',x,y);if(kind==='close')push(to,'close',x)
 })
 const boot=async name=>{
  const p=await ctx.newPage()
  let dead;const broke=new Promise((_,no)=>dead=no);broke.catch(()=>{}) // a script error while loading ends the wait at once
  p.on('pageerror',e=>{errors.push(name+' '+e.stack.slice(0,600));dead(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(name+' '+m.text().slice(0,300))})
  await p.goto(url.pathToFileURL(path.resolve(file)).href+'?classic'+query,{timeout:95000})
  await Promise.race([broke,p.waitForFunction(()=>{const l=document.querySelector('#load');if(/Could not load/.test(l?.innerText||''))throw Error('the game did not start');return window.inspectWorld&&l.hidden},null,{timeout:150000})])
  await p.evaluate(fakePeer)
  const q=s=>p.evaluate(x=>window.inspectWorld(x),s),j=async s=>JSON.parse(await q('JSON.stringify('+s+')'))
  const until=async(s,ms=20000)=>{try{await p.waitForFunction(x=>!!window.inspectWorld(x),s,{timeout:ms});return true}catch{console.log('   timed out',name,s);return false}}
  return {p,q,j,until,name,shot:n=>p.screenshot({path:'Checks/'+n+'.jpg',type:'jpeg',quality:86})}
 }
 const all=[];for(const n of names)all.push(await boot(n))
 return {browser:b,all,errors}
}
async function joinRoom(all){
 const [h]=all
 for(const c of all)await c.q('prefs.cap=40;prefs.immortal=false;0')
 await h.q("startBasin('pvp-host','','"+h.name+"');0");await h.until("!$('pvpRoom').hidden&&$('pvpCode').textContent.length===8&&!$('pvpCode').textContent.includes('·')")
 const code=await h.p.locator('#pvpCode').textContent()
 for(const c of all.slice(1)){await c.q(`startBasin('pvp-join','${code}','${c.name}');0`);await c.until("!$('pvpRoom').hidden")}
 await h.until('Arena.room.players.size==='+all.length)
}
async function startMatch(all){
 for(const c of all)await c.p.locator('#pvpReady').click()
 await all[0].until("$('pvpReady').textContent==='Start match'");await all[0].p.locator('#pvpReady').click()
 for(const c of all)await c.until("state==='play'&&elapsed>3.3")
}
// What is broken on a page, as the page's own `BK`: lost(p) counts what a piece
// has lost, state(key) tells two pages apart, wallAt(p,s) looks for the clear
// way through a wall at `s` metres along it (0 shut, 3 open head to foot).
const breaks=`window.BK={
 lost:p=>p.shards?p.shards.filter(s=>s.gone).length:(p.bodies||[]).reduce((n,b)=>n+(b.film?0:b.gone?1000:b.torn?b.cells.filter(c=>c.gone).length:0),0),
 state:key=>JSON.stringify(Smash.pieces[key].map(p=>[p.kind,p.broken?1:0,BK.lost(p),p.kind==='pane'?Math.round(p.hp):0])),
 spot:(p,s,out,up)=>p.frame.o.clone().addScaledVector(p.frame.d,s).addScaledVector(p.n,out).add(new V(0,p.frame.y0+up,0)),
 wallAt:(p,s)=>{let best=0;for(const o of [0,-.25,.25,-.5,.5]){let n=0;for(const h of [.5,1,1.6])if(wallRay(BK.spot(p,s+o,.9,h),p.n.clone().negate(),1.8)>=1.79)n++;best=max(best,n)}return best},
 clear:(p,s)=>[.95,-.95].every(z=>{const v=BK.spot(p,s,z,1.2);if(abs(solidY(v.x,v.z,v.y-.7)-v.y+1.2)>.3)return false;return !compound.some(o=>{if(p.walls.includes(o)||o.high<v.y-.9||o.low>v.y+.4)return false;const [u,w]=localWall(o,v.x,v.z);return abs(u)<o.w+.32&&abs(w)<o.d+.32})}),
 walls:(key,heavy)=>{const out=[];Smash.pieces[key].forEach((p,i)=>{if(p.kind!=='wall'||!!p.heavy!==heavy||!p.frame||p.frame.y0>1||p.frame.y1<1.9||!p.n)return;for(let s=1.1;s<p.frame.L-1.1;s+=.5)if(BK.wallAt(p,s)===0&&BK.clear(p,s)){out.push([i,s]);break}});return out}};0`
module.exports={openArena,joinRoom,startMatch,fakePeer,breaks}
