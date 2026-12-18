// Assignment keys use the live roster order, never a disconnected slot.
const MissionJobs=(()=>{
 const jobs=DATA.squadJobs
 $('bfGoal').style.whiteSpace='pre-line'
 function team(s){
  return s.members?.length?s.members.slice().sort((a,b)=>a.id-b.id):[{sign:s.call||'Able',id:0}]
 }
 function assignment(s,st=s.step,call=s.call){
  const list=team(s),count=list.length,slot=Math.max(0,list.findIndex(m=>m.sign===call))
  const sign=list[slot].sign,n=+st.chapter,chapter=jobs.chapters[n-1]
  const prisoners=Array.from({length:10},(_,i)=>i).filter(i=>i%count===slot)
  let job=slot%chapter.tasks.length
  if(n===2||n===3)job=slot<3?slot:(slot-3)%2
  if(n===5)job=slot<2?slot:count>=5&&slot===3?3:count>=6&&slot===4?1:2
  let text=count===1?chapter.solo:chapter.tasks[job]
  if(n===1&&st.id==='trail')text=slot===count-1&&count>1?'Stay with the rear':'Keep pace with Jackson'
  if(n===2&&st.id==='letter'&&!job)text='Read the letter'
  if(n===3&&st.id==='orders')text=job===1?'Keep watch':'Collect prison orders'
  if(n===5&&st.id==='prison')text='Regroup at the entrance'
  if(n===6&&count>1)text='Escort '+(prisoners.length===1?DATA.prisoners[prisoners[0]].name:prisoners.length+' survivors')
  if(n===7&&st.id==='board')text='Board the plane'
  return {sign,count,slot,job,text,route:n===4?jobs.routes[job]:null,prisoners}
 }
 function objective(s,st=s.step){
  const shared=s.objective||st?.objective||''
  if(!st||s.cinema||s.blocked||s.done||!jobs||s.mission.id!=='bamboo')return shared
  const a=assignment(s,st)
  if(a.text===shared||st.id==='landing'&&a.count===1||st.id==='board'||st.id==='prison')return shared
  return shared+'\n'+a.sign.toUpperCase()+' · '+a.text
 }
 function orders(s,st=s.step){
  const row=s.mission.dialogue.orders?.find(r=>+r.chapter===+st.chapter)
  if(!row)return null
  const list=team(s)
  if(list.length<=3)return row
  const item=list.map(m=>assignment(s,st,m.sign))
  const byJob=new Map()
  for(const a of item){
   if(!byJob.has(a.job))byJob.set(a.job,[])
   byJob.get(a.job).push(a.sign)
  }
  // Give larger teams the same directions as the paired and solo voice variants.
  if([2,3,4].includes(+st.chapter)){
   const group=row.group.replace(/\b(Able|Baker|Charlie)(?=,)/g,v=>byJob.get(['Able','Baker','Charlie'].indexOf(v)).join(' and '))
   return {...row,group}
  }
  if(+st.chapter===5){
   const groups=Array.from(byJob,([i,signs])=>signs.join(' and ')+', '+['take the saw','hold the gate','watch the yard','check headquarters'][i]+'.')
   return {...row,group:groups.join(' ')}
  }
  return row
 }
 // Dispatch once per chapter, with a fresh allocation after a disconnect.
 // busy() also covers the silent gaps between scheduled cinematic lines.
 const last=new WeakMap()
 function tick(s){
  if(Campaign.guest()||s.mission.id!=='bamboo')return
  const st=s.step
  if(!st||st.chapter<2||s.cinema||s.done||s.blocked||s.stageTime<.45||s.caption||Lines.busy(s))return
  if(['letter','orders','board'].includes(st.id))return
  const key=st.chapter+'-'+(s.members||[]).map(m=>m.sign).join(',')
  if(last.get(s)===key)return
  const row=orders(s,st)
  if(row){last.set(s,key);Lines.play(s,row)}
 }
 Campaign.register({tick,clear:s=>last.delete(s)})
 function routes(s){
  if(!jobs||!s?.step||s.cinema||!['trench','radio'].includes(s.step.id))return []
  const a=assignment(s)
  return jobs.routes.slice(0,a.count).map((r,i)=>{
   const points=[]
   if(r.via){
    // Keep the west path outside the barracks and the east path clear of HQ.
    points.push({x:cutX(ditches[0],12.9),z:12.9},...r.via.map(([x,z])=>({x,z})),{x:cutX(ditches[0],-4),z:-4})
   }else for(let j=0;j<=36;j++){
    const z=12.9-16.9*j/36
    points.push({x:cutX(ditches[0],z),z})
   }
   return {...r,points,selected:a.job===i}
  })
 }
 return {assignment,objective,orders,routes}
})()
