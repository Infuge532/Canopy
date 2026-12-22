// How loud another player's steps are, measured: node hearing-level-qa.cjs <build.html> [--assert]
// Plays real steps through Hearing at set distances, in the open and behind
// walls, in a practice match, and compares each with the map's ambience. The
// meter ignores everything under 300 Hz, since laptop speakers do too, and
// reads back over the sound itself, so a busy computer cannot miss a step.
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),url=require('url')
const file=process.argv[2]||'Checks/Hear.html',strict=process.argv.includes('--assert')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
;(async()=>{
 const b=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 let bad=0
 try{
  const p=await (await b.newContext({viewport:{width:960,height:600}})).newPage()
  p.on('pageerror',e=>{console.log('PAGE',e.message);bad++})
  await p.goto(url.pathToFileURL(path.resolve(file)).href+'?classic',{timeout:95000})
  await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:150000})
  const q=s=>p.evaluate(x=>window.inspectWorld(x),s),j=async s=>JSON.parse(await q('JSON.stringify('+s+')')),until=(s,ms=40000)=>p.waitForFunction(x=>!!window.inspectWorld(x),s,{timeout:ms})
  await q('startAudio();prefs.immortal=true;0')
  await q("Arena.open('pvp-practice','','Juniper');0");await until("!$('pvpRoom').hidden&&Arena.room.players.size===2")
  await q("Arena.room.map='yard';for(const x of Arena.room.players.values())x.ready=true;Arena.again();0")
  await until("state==='play'&&Arena.room.phase==='play'")
  await q(`{const meter=()=>{const f=audio.createBiquadFilter(),a=audio.createAnalyser();f.type='highpass';f.frequency.value=300;a.fftSize=32768;f.connect(a);
     const buf=new Float32Array(32768);return {in:f,read(){a.getFloatTimeDomainData(buf);let top=0,all=0;for(let i=0;i<32768;i+=1024){let s=0;for(let k=0;k<1024;k++)s+=buf[i+k]**2;top=Math.max(top,s/1024);all+=s}return [Math.sqrt(top),Math.sqrt(all/32768)]}}}
    window.stepMeter=meter();window.allMeter=meter();master.connect(allMeter.in)
    const make=audio.createPanner.bind(audio);audio.createPanner=()=>{const n=make(),c=n.connect.bind(n);n.connect=(...x)=>{if(window.probing)c(stepMeter.in);return c(...x)};return n}
    window.peak=(m,ms)=>new Promise(done=>{let top=0,sum=0,n=0;const t0=performance.now(),id=setInterval(()=>{const [v,all]=m.read();top=Math.max(top,v);sum+=all*all;n++;if(performance.now()-t0>ms){clearInterval(id);done([top,Math.sqrt(sum/n)])}},150)})};0`)
  await p.waitForTimeout(2500)
  const bed=await p.evaluate(async()=>{const r=await window.peak(window.allMeter,2500);return r[1]})
  // Spots at each distance with nothing between, and with walls between.
  const spots=await j(`(()=>{const out=[],e=camera.position.clone();for(const d of [3,8,15,25,35,45])for(const want of ['open','wall']){let hit=null;for(let a=0;a<128&&!hit;a++){const v=new V(e.x+d*cos(a*.0491),e.y-.4,e.z+d*sin(a*.0491)),n=Hearing.between(e,v.clone().setY(v.y+.4));if(want==='open'?n===0:n>=1)hit=[d,want,n,...v.toArray()]}if(hit)out.push(hit)}return out})()`)
  const db=x=>20*Math.log10(Math.max(1e-6,x)),rows=[]
  for(const [d,want,n,x,y,z] of spots){
   await q('window.probing=true;0')
   const r=await p.evaluate(async([x,y,z])=>{const t=window.peak(window.stepMeter,1900);window.inspectWorld(`for(let i=0;i<6;i++)setTimeout(()=>Hearing.step(new V(${x},${y},${z}),'run','stone',false),i*300);0`);return (await t)[0]},[x,y,z])
   await q('window.probing=false;0');rows.push({d,want,n,over:+(db(r*.68)-db(bed)).toFixed(1)})
  }
  console.log(file,'ambience',db(bed).toFixed(1),'dB')
  for(const r of rows)console.log(String(r.d).padStart(3)+' m',r.want==='open'?'open   ':r.n+' walls',(r.over>0?'+':'')+r.over+' dB against the ambience')
  if(strict)for(const r of rows){const need=r.d<=15?6:r.d<=35?0:-4;if(r.over<need){console.log('FAIL',r.d,r.want,'needs',need);bad++}}
  if(strict){const s=await j(`(()=>{const e=camera.position.clone(),v=Hearing.voices,at=new V(e.x+2,e.y-1.5,e.z);Hearing.step(at,'crouch','stone',false);Hearing.step(at,'prone','stone',false);return Hearing.voices-v})()`);if(s!==0){console.log('FAIL crouched or prone steps were heard');bad++}else console.log('crouched and prone are silent')}
 }finally{await b.close()}
 console.log(strict?(bad?bad+' failed':'all passed'):'');process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
