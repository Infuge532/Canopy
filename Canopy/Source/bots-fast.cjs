// The bots' brain in plain Node on a saved copy of a map's walls, floors and
// guns (Checks/world-<map>.json, written by bots-sim.cjs <qa build> <map> dump), many matches at
// once. Sight here is walls and posts only; bots-sim.cjs is the same match with the
// game's own meshes.
//  node bots-fast.cjs <map> <matches> <score|duel> <level> [ab]
const fs=require('fs'),path=require('path'),os=require('os'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads')
const {inPage}=require('./bots-sim.cjs'),src=n=>fs.readFileSync(path.join(__dirname,'src',n+'.js'),'utf8')
if(isMainThread){
 const [map,matches='48',mode='score',level='2',ab]=process.argv.slice(2),n=Math.min(10,os.cpus().length-4),t=Date.now(),all=[]
 for(let i=0;i<n;i++)new Worker(__filename,{workerData:{map,matches:Math.ceil(matches/n/2)*2,mode,level,ab}}).on('message',r=>{all.push(r);if(all.length===n)report(all)}).on('error',e=>{console.log("FAIL",e.stack.slice(0,260));process.exit(1)})
 const add=(a,b)=>{for(const k in b)if(typeof b[k]==='number')a[k]=(a[k]||0)+b[k];else a[k]=add(a[k]||(Array.isArray(b[k])?[]:{}),b[k]);return a}
 const brief=process.env.BRIEF
 function report(l){const r=l.reduce((a,b)=>add(a,b),{}),k=r.kills,m=k[0]+k[1],W=r.wins,avg=o=>Object.fromEntries(Object.entries(o).map(([a,b])=>[a,+(b/n).toFixed(1)]))
  console.log(`${map} ${mode} level ${level} ${ab||''}: wins ${W} draws ${r.draws} (${(100*W[0]/(W[0]+W[1])).toFixed(0)}%)  kills ${k} = ${(100*k[0]/m).toFixed(1)}% ±${(98/Math.sqrt(m)).toFixed(1)}  zone ${r.zoneWins}  ${(r.meanLength/n).toFixed(0)} s each  [${((Date.now()-t)/1000).toFixed(0)} s]`);{const c=l.map(r=>r.raw.cost),t=c.reduce((a,b)=>a+b[2],0);console.log(`   one bot's turn: ${(c.reduce((a,b)=>a+b[1],0)/t*1000).toFixed(0)} us, longest ${Math.max(...c.map(x=>x[0])).toFixed(1)} ms, over 8 ms ${(c.reduce((a,b)=>a+b[3],0)/t*1e6).toFixed(1)} in a million`)}if(brief)return
  console.log('   floors',JSON.stringify(avg(r.floors)),'stood',(r.stood/n).toFixed(1),'stuck',(r.stuck/n).toFixed(2),'bunched',(r.bunched/n).toFixed(1),'ground',(r.ground/n).toFixed(0));console.log('   areas',JSON.stringify(avg(r.areas)))
  for(const x of [0,1]){const h=r.raw.how[x],s=r.raw.spend[x],all=Object.values(s).reduce((a,b)=>a+b,0);console.log('  ',x?'side 1':'side 0','died unaware',r.raw.blind[x],Object.keys(s).sort((a,b)=>s[b]-s[a]).map(q=>`${q} ${h['K '+q]||0}:${h['D '+q]||0} (${(100*s[q]/all).toFixed(0)}%)`).join('  '))}
  console.log('   posts',Object.entries(r.raw.posts).sort((a,b)=>b[1][0]-b[1][1]-a[1][0]+a[1][1]).map(([p,v])=>`${p} ${v[0]}:${v[1]}`).join(' | '))}
}else{
 const {map,matches,mode,level,ab}=workerData,D=JSON.parse(fs.readFileSync(path.join(__dirname,'Checks/world-'+map+'.json'))),g=D.gun
 const head=`const {min,max,abs,sin,cos,sqrt,hypot,PI}=Math,TAU=PI*2,clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
 const gunIds=g.ids,gunCards=Array(g.n).fill(0),gunTier=g.tier,gunKick=g.kick,gunWait=g.wait,gunPellets=g.pel,gunReach=g.reach,gunReload=g.rel,propCapacity=g.cap,gunAuto=new Set(g.auto),gunScoped=new Set(g.scoped),GunFeel={kinds:g.kinds,aimTime:i=>g.aim[i]}
 const Arena={power:(i,p,d)=>{const a=g.power[i][p],q=clamp(d/5,0,29.99),j=Math.floor(q);return mix(a[j],a[j+1],q-j)}}`
 const F={meridian:'Meridian',drydock:'Drydock',laststop:'LastStop'}[map]
 const code=head+'\n'+src('mapLevels')+'\n'+src(map)+'\n'+src('ears')+'\n'+src('botMaps')+'\n'+(process.env.BOTS?fs.readFileSync(process.env.BOTS,'utf8'):src('pvpBots'))+`
 const GY=D.Y,floorOf=(u,w,f)=>GY+LV.at(u,w,f===undefined?undefined:f-GY)
 const GM={X:D.X,Z:D.Z,END:D.END,EDGE:D.EDGE,zone:D.zone,floorAt:()=>D.zy,spawns:e=>D.spawns[e>0?1:0]}
 const area={x0:GM.X-GM.EDGE[0],x1:GM.X+GM.EDGE[0],z0:GM.Z-GM.EDGE[1],z1:GM.Z+GM.EDGE[1],step:.5,inside:(x,z,p=0)=>abs(x-GM.X)<=GM.EDGE[0]+p&&abs(z-GM.Z)<=GM.EDGE[1]+p}
 Bots._t.use({area:()=>area,floor:(x,z,f)=>floorOf(x-GM.X,z-GM.Z,f),bound:(x,z)=>[clamp(x,area.x0+.3,area.x1-.3),clamp(z,area.z0+.3,area.z1-.3)],power:(g,p,d)=>Arena.power(g,p,d),walls:D.walls,solids:D.solids,wet:null,levels:(x,z)=>LV.all(x-GM.X,z-GM.Z).map(h=>h+GY),map:'${map}',X:GM.X,Z:GM.Z,Y:GY});Bots._t.build()
 return `+inPage(map,matches,mode,level,ab==='ab')
 parentPort.postMessage(new Function('D','g',code.replace('const GY=D.Y',`const LV=${F}.levels;const GY=D.Y`))(D,g))
}
