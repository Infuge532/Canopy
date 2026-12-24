// Lines on the screen that name a key show it as a key cap. The text is the
// same as before, spacing and slashes included; only how it is drawn differs.
// setText (game.js) sends the lines listed in keyed.lines through here.
function keyed(el,text){
 const caps=keyed.caps??=()=>new Set([...Object.keys(bindings).map(keyName),'Esc','ESC','SPACE','F8'])
 const names=[...caps()].sort((a,b)=>b.length-a.length),out=[]
 const put=(tag,s,cls)=>{const e=document.createElement(tag);e.textContent=s;if(cls)e.className=cls;out.push(e)}
 let lead=false
 const words=s=>{if(!s)return;put(lead?'span':'b',s);lead=true}
 for(const part of text.split(/(\s+\/\s+|\s{2,})/)){
  if(!part)continue
  if(/^(\s+\/\s+|\s{2,})$/.test(part)){put('i',part,'sep');continue}
  if(names.includes(part)){put('kbd',part);continue}
  // "[E] Open the gate"
  const boxed=/^\[(.+?)\] /.exec(part)
  if(boxed&&names.includes(boxed[1])){put('i','[','sep');put('kbd',boxed[1]);put('i','] ','sep');words(part.slice(boxed[0].length));continue}
  // "I for inventory", "Hold Left mouse to aim": a key inside a sentence.
  const at=names.map(k=>{const i=(' '+part+' ').indexOf(' '+k+' ');return i>=0&&(k.length>1||/^ (for|to|takes|again) /.test((' '+part+' ').slice(i+1+k.length)))?[i,k]:null}).find(Boolean)
  if(!at){words(part);continue}
  words(part.slice(0,at[0]).trimEnd());if(at[0])put('i',' ','sep')
  put('kbd',at[1]);const rest=part.slice(at[0]+at[1].length);if(rest){put('i',' ','sep');words(rest.trimStart())}
 }
 el.classList.add('keyed');el.replaceChildren(...out)
}
keyed.lines=new Set(['toast','status','trailInfo','pickName','downKey','pauseHint','startGrace','bagKey','pack','teamWait'])
