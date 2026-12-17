const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
require('./mission-qa.cjs')(async({p,q,snap,out})=>{
 await p.click('#chooseJapan');await p.click('#missionList button:enabled');await p.click('#missionSingle')
 await q("state='paused';startAudio();Lines.stop(Campaign.current)")
 const inspect=await q(`(()=>{
 const s=Campaign.current
 const result={}
 for(let size of [1,2,5,10]){
  const c={...s,members:Array.from({length:size},(_,i)=>MissionRoom.describe(i,'P'+i,i))}
  const lines=Object.values(s.mission.dialogue).flat()
  const list=lines.flatMap(l=>Lines.cues(c,l))
  result[size]={cues:list.length,missing:list.filter(l=>!VoiceDesk.takes(l,c).length).map(l=>l.id)}
 }
 return result
 })()`)
 const cases=[]
 for(const seek of [20.1,31.6,48.2,78.3]){
  const id=await q("(()=>{const s=Campaign.current;Lines.play(s,'opening');Lines.seek(s,"+seek+");return s.caption?.speaker})()")
  if(!id)continue
  await p.waitForFunction(()=>window.inspectWorld('Array.from(VoiceDesk.live.values()).some(x=>!!x.src)'),null,{timeout:2800})
  cases.push(await q("(()=>{let d=Array.from(VoiceDesk.live.values())[0];return [d.tag,d.src.buffer.duration,d.radio,d.take.frames.length,d.rate,audio.state]})()"))
 }
 const checks=await q(`(async()=>{
 const db=DATA.speech,clips=Object.values(db.clips)
 let missing=[],seconds=0
 for(const c of clips){
  let b=await audio.decodeAudioData(Uint8Array.from(atob(c.payload),x=>x.charCodeAt(0)).buffer)
  if(Math.abs(c.duration-b.duration)>.05||!c.frames.some(v=>v[0]>.08))missing.push(c.audio)
  seconds+=b.duration
 }
 const music={}
 for(const [id,raw] of Object.entries(DATA.score))music[id]=(await audio.decodeAudioData(Uint8Array.from(atob(raw),x=>x.charCodeAt(0)).buffer)).duration
 return {seconds,music,total:clips.length,missing,errors:VoiceDesk.errors,count:VoiceDesk.count}
 })()`)
 const d={cases,inspect,checks}
 fs.writeFileSync(path.join(out,'voice-checks.json'),JSON.stringify(d,null,2))
 console.log(JSON.stringify(d).slice(-530))
 assert(cases.length>=1&&checks.total>=287&&!checks.missing.length&&!checks.errors.length)
 for(let v of Object.values(inspect))assert.equal(v.missing.length,0)
})
