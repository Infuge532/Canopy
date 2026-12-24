// Choosing a part, on the Loadout screen, while the gun is apart: click a part
// or its name and the parts that fit there line up under the gun, each with a
// picture and what it changes. Pointing at one tries it on the gun; a click
// fits it. Gun, spots and parts come from gunParts.js, the gun on show from
// gunBench.js.
const PartPicker=(()=>{
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 let ui=null,spot=null,gun=-1,tried=null,cards=[],timer=0
 const box=()=>$('pvpParts')
 // The gun as it would be with the part under the cursor.
 const trying=i=>spot&&i===gun&&tried?GunParts.having(GunParts.mine(i),spot,tried)||{}:null
 const list=()=>[...GunParts.spots(gun).keys()]
 const current=()=>GunParts.part(gun,spot,GunParts.mine(gun)?.[spot]).id
 function look(id){
  const next=id===current()?null:id
  if(next===tried)return
  tried=next;ui.paint()
 }
 function paint(){
  const all=GunParts.spots(gun).get(spot),now=current(),at=list().indexOf(spot),el=box()
  const head=make('div','ptHead'),name=make('h3','',GunParts.SPOTS[spot]),count=make('span','',(at+1)+' of '+list().length)
  const turnTo=(step,label,text)=>{const x=make('button','ptTurn',text);x.type='button';x.tabIndex=-1;x.setAttribute('aria-label',label);x.onclick=()=>turn(step);return x}
  head.append(turnTo(-1,'Part before','‹'),name,turnTo(1,'Next part','›'),count)
  if(GunParts.mine(gun)){const x=make('button','ptReset','Standard gun');x.type='button';x.title='Put every standard part back on this gun';x.onclick=()=>{GunParts.strip(gun);tried=null;tone(520,360,.06,.08);paint();ui.done()};head.append(x)}
  const row=make('div','ptRow');cards=[]
  for(const o of all){
   const card=make('button','ptCard');card.type='button';card.dataset.part=o.id;card.setAttribute('aria-pressed',String(o.id===now))
   const pic=make('span','ptPic'),text=make('span','ptText');text.append(make('b','',o.name))
   const says=GunParts.words(gun,spot,o),lines=make('span','ptLines')
   if(o.id==='std')says.push(['Standard part',0])
   for(const [t,n] of says)lines.append(make('i',n>0?'up':n<0?'down':'',t))
   text.append(lines);card.append(pic,text)
   if(o.id===now)card.append(make('em','','Fitted'))
   card.onpointerenter=e=>{if(e.pointerType!=='touch')look(o.id)};card.onfocus=()=>look(o.id)
   card.onclick=()=>fit(o.id)
   cards.push({card,pic,o});row.append(card)
  }
  row.onpointerleave=()=>{const f=cards.find(c=>c.card===document.activeElement);look(f?f.o.id:now)}
  el.replaceChildren(head,row);el.hidden=false;pictures()
 }
 // Pictures are drawn one at a time after the panel is up; building a gun for
 // one also makes trying that part instant.
 function pictures(){
  clearTimeout(timer)
  const next=cards.find(c=>!c.pic.childNodes.length);if(!next||!spot)return
  timer=setTimeout(()=>{
   if(!spot||!next.card.isConnected)return
   const src=GunBench.picture(gun,GunParts.having(GunParts.mine(gun),spot,next.o.id),spot)
   if(src){const im=make('img');im.alt='';im.draggable=false;im.src=src;next.pic.append(im)}else next.pic.append(make('i','ptNone','None'))
   pictures()
  },30)
 }
 function fit(id){
  if(!ui.may())return
  tried=null
  if(id===current()){tone(520,520,.03,.05);ui.paint();return}
  GunParts.choose(gun,spot,id);tone(620,880,.05,.09);noise(1500,.05,.06);noise(700,.06,.05,.05)
  const keep=box().contains(document.activeElement);paint();GunBench.pop(spot)
  if(keep)cards.find(c=>c.o.id===id)?.card.focus({preventScroll:true})
  ui.done()
 }
 function open(s,focus=false){
  if(!ui?.may())return
  gun=ui.gun();if(!GunParts.spots(gun).has(s))return
  if(spot===s&&!focus){close();return}
  spot=s;tried=null;tone(480,640,.04,.06);paint();GunBench.mark(s);ui.paint()
  if(focus)cards.find(c=>c.o.id===current())?.card.focus({preventScroll:true})
 }
 function close(){
  if(!spot)return
  const had=tried;spot=tried=null;clearTimeout(timer);box().hidden=true;box().replaceChildren();GunBench.mark(null);if(had!==null||ui)ui.paint()
 }
 // Up and down: the part before or after. Left and right: through the choices.
 function turn(step){
  if(!ui?.may())return
  gun=ui.gun();const l=list();open(l[((spot?l.indexOf(spot):step>0?-1:0)+step+l.length)%l.length],true)
 }
 function move(step){
  if(!spot){turn(step);return}
  let n=cards.findIndex(c=>c.card===document.activeElement);if(n<0)n=cards.findIndex(c=>c.o.id===current())
  const c=cards[(n+step+cards.length)%cards.length].card;c.focus({preventScroll:true});c.scrollIntoView?.({block:'nearest',inline:'nearest'});tone(500,540,.03,.05)
 }
 return {setup(o){ui=o},open,close,turn,move,trying,fit,get spot(){return spot}}
})()
