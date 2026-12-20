// Story Mode voices from ElevenLabs (free premade voices), for Missions 1 and 2.
//
//   ELEVENLABS_API_KEY=... node tools/audio/eleven.cjs            render what is missing
//   node tools/audio/eleven.cjs --plan                              cast + credit estimate, no calls
//   ... --force          re-render every take        --only m02     only lines whose id starts with m02
//   ... --model eleven_v3 (default eleven_multilingual_v2)        --limit 2000  stop after ~2000 characters
//
// The key can also live in ~/.canopy-release/elevenlabs-key (one line). Never commit it.
// Output goes where the game already reads speech: data/dialogue/voices/*.ogg,
// data/dialogue/visemes/*.json and the shared index data/dialogue/mission01.json.
// Each request sends the line before and after it, so takes flow as one
// conversation instead of sounding read one by one. It is resumable: takes whose
// text, voice and direction have not changed are kept. Needs ffmpeg.
'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process')
const root=path.resolve(__dirname,'../..'),OUT=path.join(root,'data/dialogue'),SR=24000,FPS=30
const arg=n=>{const i=process.argv.indexOf(n);return i>0?process.argv[i+1]:null},flag=n=>process.argv.includes(n)
const MODEL=arg('--model')||'eleven_multilingual_v2',ONLY=arg('--only'),LIMIT=Number(arg('--limit'))||Infinity
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,''))

// Who sounds like whom. Each part lists premade voices in order of preference;
// the first one the account has is used. Settings: [stability, style, speed].
const CAST={
 jackson:{want:['Clyde','Bill','Brian'],note:'squad leader, gravelly veteran'},
 hayes:{want:['Brian','Roger','Bill'],note:'second in command, deep and calm'},
 miller:{want:['Eric','Chris','Will'],note:'transport pilot on the intercom'},
 elias:{want:['Liam','Will','Chris'],note:'codebreaker, sharp and quiet'},
 baker:{want:['Will','Charlie','Liam'],note:'wisecracking squadmate'},
 kuroda:{want:['George','Daniel','Brian'],note:'Japanese major'},
 soldier:{want:['Callum','Harry','Daniel'],note:'Japanese soldiers'},
 brooks:{want:['Chris','Eric']},ortiz:{want:['Eric','Will']},walker:{want:['Roger','Bill']},pierce:{want:['Liam','Chris']},
 ellis:{want:['Will','Liam']},chen:{want:['Charlie','Callum']},taylor:{want:['Bill','Brian']},lewis:{want:['Harry','Charlie']},grant:{want:['Daniel','George']}}
// The player picks one of ten voices; ElevenLabs renders five and they are shared.
const PLAYER_POOL=['Chris','Will','Liam','Eric','Roger']
const nameOf=row=>{const w=(row.voice||row.speaker).toLowerCase();return w==='major kuroda'?'kuroda':w}
function settings(emotion=''){
 const e=emotion.toLowerCase()
 if(/command|urgent|alert|alarm|affirm/.test(e))return {stability:.32,similarity_boost:.8,style:.45,use_speaker_boost:true,speed:1.04}
 if(/quiet|hush|grave|exhaust|weary|low|uneasy|stunned/.test(e))return {stability:.55,similarity_boost:.8,style:.25,use_speaker_boost:true,speed:.96}
 if(/play|humor|wry|dry|delight/.test(e))return {stability:.4,similarity_boost:.78,style:.4,use_speaker_boost:true,speed:1.02}
 return {stability:.45,similarity_boost:.8,style:.3,use_speaker_boost:true,speed:1}
}

// ---------- the same plan the Kokoro workbench makes (tools/audio/cast.py), for both missions
function plan(){
 const lines={},jobs={}
 const missions=[['m01','data/missions/01-bamboo/dialogue.json'],['m02','data/missions/02-ridge/dialogue.json']]
 for(const [,file] of missions){
  const dialogue=read(file)
  for(const [section,rows] of Object.entries(dialogue))rows.forEach((row,i)=>{
   const isPlayer='playerTurn' in row||row.chorus
   const voices=isPlayer?[...Array(10).keys()].map(p=>'player'+p):[nameOf(row)]
   const line=lines[row.id]={...row,takes:{}},seen={}
   for(const mode of row.squadSize||['solo','pair','group']){
    const text=row[mode]??row.text;if(!text)continue
    let cap=30;if('at' in row&&rows[i+1]&&'at' in rows[i+1])cap=rows[i+1].at-row.at-.12;if(row.chorus)cap=1.45
    const keys=line.takes[mode]=[]
    for(const talker of voices){
     const actor=isPlayer?'pool'+(Number(talker.slice(6))%PLAYER_POOL.length):talker
     const k=talker+'|'+text
     const key=seen[k]??=row.id+'-'+mode+(isPlayer?'-'+talker:'')
     keys.push(key)
     jobs[key]??={id:key,line:row.id,voice:talker,actor,language:row.language||'en',text,emotion:row.emotion||'',ceiling:cap,
      before:rows[i-1]?.text||'',after:rows[i+1]?.text||'',section}
    }
   }
   const first=(line.takes.group||Object.values(line.takes)[0]||[])[0]
   if(first){line.audio='voices/'+first+'.ogg';line.viseme='visemes/'+first+'.json'}
  })
 }
 // Expanded 4-10 player orders (Mission 1), from the game's own squad rules.
 try{
  const parties=JSON.parse(execFileSync('node',[path.join(root,'tools/audio/parties.cjs')]))
  for(const [id,takes] of Object.entries(parties)){const row=lines[id];if(!row)continue;row.parties={}
   for(const [size,text] of Object.entries(takes)){const key=id+'-party'+size;row.parties[size]=key
    jobs[key]={id:key,line:id,voice:'jackson',actor:'jackson',language:'en',text,emotion:row.emotion||'',ceiling:15,before:'',after:'',section:'orders'}}}
 }catch(e){console.warn('Party orders skipped:',e.message.split('\n')[0])}
 return {lines,jobs}
}

// ---------- mouth shapes from ElevenLabs character timings, same 30 Hz [open, width, round] frames
function shapeOf(c){
 c=c.toLowerCase()
 if('mpb'.includes(c))return [.009,.035,.06]
 if('fv'.includes(c))return [.1,.2,.02]
 if('ie'.includes(c)||c==='y')return [.3,.71,.02]
 if('ouw'.includes(c))return [.38,.035,.86]
 if(c==='a')return [.8,.22,.09]
 if('rl'.includes(c))return [.34,.22,.18]
 if('sztcjx'.includes(c))return [.18,.39,.06]
 if(/[\s.,;:!?\-—…'"]/.test(c))return [0,0,0]
 if(/[\u3040-\u30ff\u4e00-\u9fff]/.test(c))return [.42,.3,.2] // Japanese: a mid vowel per character
 return [.28,.18,.1]
}
function visemes(x,align){
 const F=SR/FPS,frames=Math.ceil(x.length/F),energy=[]
 for(let f=0;f<frames;f++){let s=0;for(let i=f*F;i<min(x.length,(f+1)*F);i++)s+=x[i]*x[i];energy.push(Math.sqrt(s/F+1e-9))}
 const sorted=[...energy].sort((a,b)=>a-b),top=Math.max(.005,sorted[Math.floor(sorted.length*.88)]||.005)
 const out=[]
 for(let f=0;f<frames;f++){
  const t=(f+.64)/FPS,e=Math.min(1,(energy[f]/top)**.516)
  let shape=[0,0,0]
  if(align){const {characters:ch,character_start_times_seconds:st,character_end_times_seconds:en}=align
   for(let i=0;i<ch.length;i++)if(t>=st[i]&&t<en[i]){shape=shapeOf(ch[i]);break}}
  else shape=[.3,.25,.1]
  out.push([shape[0]*e,shape[1]*e**.62,shape[2]*e**.62])
 }
 const sm=out.map((v,i)=>v.map((_,k)=>.24*(out[i-1]?.[k]??0)+.58*v[k]+.18*(out[i+1]?.[k]??0)))
 if(sm.length){sm[0]=[0,0,0];sm[sm.length-1]=[0,0,0]}
 return sm.map(v=>v.map(n=>Math.round(n*1000)/1000))
}
const min=Math.min

// ---------- ElevenLabs
function key(){
 if(process.env.ELEVENLABS_API_KEY)return process.env.ELEVENLABS_API_KEY.trim()
 const f=path.join(os.homedir(),'.canopy-release/elevenlabs-key')
 return fs.existsSync(f)?fs.readFileSync(f,'utf8').trim():''
}
async function api(p,init={}){
 const r=await fetch('https://api.elevenlabs.io'+p,{...init,headers:{'xi-api-key':key(),'content-type':'application/json',...init.headers}})
 if(!r.ok){const body=await r.text();const e=new Error(r.status+' '+body.slice(0,300));e.status=r.status;e.body=body;throw e}
 return r.json()
}
async function castVoices(){
 const {voices}=await api('/v1/voices')
 const byName=new Map(voices.map(v=>[v.name.split(/\s+-\s+|\s/)[0].toLowerCase(),v]))
 const pick=list=>{for(const n of list){const v=byName.get(n.toLowerCase());if(v)return v}return voices.find(v=>v.labels?.gender==='male')||voices[0]}
 const ids={}
 for(const [part,c] of Object.entries(CAST))ids[part]=pick(c.want)
 PLAYER_POOL.forEach((n,i)=>ids['pool'+i]=pick([n,...PLAYER_POOL]))
 return ids
}

async function main(){
 const {lines,jobs}=plan()
 let list=Object.values(jobs).filter(j=>!ONLY||j.line.startsWith(ONLY))
 const indexPath=path.join(OUT,'mission01.json'),old=fs.existsSync(indexPath)?JSON.parse(fs.readFileSync(indexPath,'utf8')).clips:{}
 const digest=j=>crypto.createHash('sha256').update(JSON.stringify(['eleven',MODEL,j.actor,j.text,j.emotion,j.language])).digest('hex').slice(0,16)
 // Unique renders (shared takes count once), story beats first and background chatter last.
 const render=new Map()
 for(const j of list){const d=digest(j);if(!flag('--force')&&old[j.id]?.source===d)continue;(render.get(d)||render.set(d,[]).get(d)).push(j)}
 const rank=j=>j.section==='ambient'?2:j.id.includes('-party')?1:0
 const order=[...render.values()].sort((a,b)=>rank(a[0])-rank(b[0]))
 const chars=order.reduce((n,g)=>n+g[0].text.length,0)
 console.log(`${Object.keys(lines).length} lines, ${Object.keys(jobs).length} takes, ${order.length} renders to do, ~${chars} characters (model ${MODEL}).`)
 if(flag('--plan')){
  const parts={};for(const g of order){const a=g[0].actor;parts[a]=(parts[a]||0)+g[0].text.length}
  console.log('Characters per voice part:',parts)
  console.log('Free tier is 10,000 credits a month; multilingual_v2 / v3 cost about 1 credit per character, flash/turbo about 0.5.')
  return
 }
 if(!key())throw Error('No ElevenLabs key: set ELEVENLABS_API_KEY or put it in ~/.canopy-release/elevenlabs-key')
 const ids=await castVoices()
 console.log('Cast:',Object.fromEntries(Object.entries(ids).map(([k,v])=>[k,v.name])))
 for(const d of ['voices','visemes'])fs.mkdirSync(path.join(OUT,d),{recursive:true})
 const index={sampleRate:SR,fps:FPS,lines,clips:{}}
 for(const k of Object.keys(jobs))if(old[k])index.clips[k]=old[k]
 // A line with no recorded take stays out of the index, so the game keeps
 // timing it by its words and showing it as a subtitle.
 const save=()=>{
  const out={...index,lines:Object.fromEntries(Object.entries(lines).filter(([,l])=>Object.values(l.takes).flat().some(k=>index.clips[k])))}
  fs.writeFileSync(indexPath+'.next',JSON.stringify(out,null,1));fs.renameSync(indexPath+'.next',indexPath)}
 let spent=0,done=0
 try{
  for(const group of order){
   const j=group[0];if(spent+j.text.length>LIMIT){console.log('Stopping at --limit');break}
   const voice=ids[j.actor];if(!voice)throw Error('No voice for '+j.actor)
   const body={text:j.text,model_id:MODEL,voice_settings:settings(j.emotion)}
   if(MODEL!=='eleven_v3'){if(j.before)body.previous_text=j.before;if(j.after)body.next_text=j.after}
   if(j.language==='ja')body.language_code='ja'
   let res
   for(let attempt=0;;attempt++){
    try{res=await api(`/v1/text-to-speech/${voice.voice_id}/with-timestamps?output_format=pcm_24000`,{method:'POST',body:JSON.stringify(body)});break}
    catch(e){
     if(e.status===401||/quota|credits/i.test(e.body||''))throw Object.assign(e,{fatal:true})
     if(attempt<3&&(e.status===429||e.status>=500)){await new Promise(r=>setTimeout(r,2000*(attempt+1)));continue}
     throw e
    }
   }
   spent+=j.text.length
   const pcm=Buffer.from(res.audio_base64,'base64'),x=new Float32Array(pcm.length/2)
   for(let i=0;i<x.length;i++)x[i]=pcm.readInt16LE(i*2)/32768
   // Same loudness rules as the Kokoro takes: louder orders, softer whispers.
   const act=x.filter(v=>Math.abs(v)>.012),rms=Math.sqrt(act.reduce((s,v)=>s+v*v,0)/Math.max(1,act.length))||1
   const e=j.emotion,vol=/command|urgent|alert|alarm/.test(e)?.134:/hush|quiet|exhaust/.test(e)?.093:.117
   for(let i=0;i<x.length;i++)x[i]=.94*Math.tanh(x[i]*vol/rms)
   for(let i=0;i<160&&i<x.length;i++){x[i]*=i/160;x[x.length-1-i]*=i/160}
   const frames=visemes(x,res.alignment||res.normalized_alignment)
   for(const t of group){
    const audio='voices/'+t.id+'.ogg',track='visemes/'+t.id+'.json',raw=path.join(os.tmpdir(),'canopy-'+t.id+'.f32')
    fs.writeFileSync(raw,Buffer.from(x.buffer))
    execFileSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar',String(SR),'-ac','1','-i',raw,'-c:a','libopus','-b:a','48k',path.join(OUT,audio)])
    fs.unlinkSync(raw)
    fs.writeFileSync(path.join(OUT,track),JSON.stringify(frames))
    index.clips[t.id]={audio,viseme:track,duration:Math.round(x.length/SR*1e5)/1e5,voice:t.voice,text:t.text,source:digest(t),engine:'elevenlabs',elevenVoice:voice.name}
   }
   done++
   if(done%10===0||done===1){console.log(done+'/'+order.length,j.id,voice.name,(x.length/SR).toFixed(2)+'s');save()}
  }
 }catch(e){
  console.error(e.fatal?'ElevenLabs stopped the run (key or credits): '+e.message:e.message)
  process.exitCode=1
 }finally{save()}
 console.log(`Rendered ${done} takes, ~${spent} characters. Missing takes keep their old voice or play as subtitles.`)
}
main()
