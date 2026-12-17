// Offline timing tests with real mission dialogue and the actual HUD components.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const dest=path.resolve('../../evidence/4/interface')
fs.mkdirSync(dest,{recursive:true})
const read=n=>fs.readFileSync(path.resolve('src',n),'utf8')
const report={fixture:true}
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 await p.setContent('<style>[hidden]{display:none!important}body{background:#19251c}'+read('briefing.css')+read('dialogue.css')+'</style><label hidden><input id="fullHud"></label>'+read('briefing.html'))
 await p.addScriptTag({content:'const $=id=>document.getElementById(id),clamp=x=>Math.min(1,Math.max(0,x));\n'+read('briefing.js')+';\n'+read('dialogue.js')+';window.L=Lines;window.B=Briefing'})
 report.cases=await p.evaluate(dialogue=>{
  let cue
  const off=L.subscribe((s,c)=>cue=c)
  const cases=[1,2,10].map(n=>{
   const s={mission:{dialogue},members:['Able','Baker','Charlie','Dog','Easy','Fox','George','How','Item','Jig'].slice(0,n).map((sign,id)=>({sign,id,voice:9-id}))}
   L.play(s,'opening'); L.seek(s,28.5)
   const answer=s.caption.text
   L.seek(s,67);const second=s.caption?.speaker||null
   L.seek(s,84);const chorus=cue.cast
   L.play(s,'trench');L.frame(s,.23)
   const next=s.caption.speaker
   L.stop(s)
   return {n,answer,second,chorus:chorus.length,next,clean:!cue&&!s.caption}
  })
  const gap={mission:{dialogue},members:[{sign:'Able',id:0},{sign:'Dog',id:3}]}
  L.play(gap,'m01-orders-01')
  if(!gap.caption.text.includes('Dog,'))throw Error('Missing callsign')
  gap.members=[{sign:'Able',id:0}]
  L.seek(gap,0)
  if(gap.caption.text.includes('Dog,'))throw Error('Outdated dialogue')
  L.play(gap,'m01-japanese-01')
  if(!gap.caption.text.includes('there')||cue.spoken===cue.text)throw Error('Localized caption mismatch')
  L.stop(gap)
  off();window.s={mission:{dialogue},call:'Able',cinema:true,skip:'Space   /   Skip',chapter:1}
  L.play(s,'opening');B.frame(s)
  return cases
 },require('../../data/missions/01-bamboo/dialogue.json'))
 for(const [i,c] of report.cases.entries()){
  assert.ok(c.answer.includes(['son','you two','boys'][i]))
  assert.equal(c.second,i?'Baker':null);assert.equal(c.chorus,c.n);assert.equal(c.next,['Able','Baker','Dog'][i]);assert.ok(c.clean)
 }
 const photo=n=>p.screenshot({path:path.join(dest,n+'.jpg'),quality:94})
 report.fades=await p.evaluate(()=>[0,1.6,3,5,7,10].map(t=>{
   L.title(s,t);return [t,pacificCard.hidden,pacificCard.style.backgroundColor,...Array.from(pacificCard.firstChild.children,c=>Number(c.style.opacity))]
 }))
 assert.equal(report.fades[1][4],0);assert.equal(report.fades[3][5],1);assert.ok(report.fades[5][1])
 await p.evaluate(()=>L.title(s,5));await photo('title')
 await p.evaluate(()=>{L.title(s,20);L.seek(s,20);B.frame(s)});await photo('intercom')
 report.passed=true;fs.writeFileSync(path.join(dest,'results.json'),JSON.stringify(report,null,2));console.log(report.cases)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,450));process.exitCode=1})
