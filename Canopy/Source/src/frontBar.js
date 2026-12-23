// The bar along the top of every menu before a match: Play, Loadout, Settings.
// There is one bar. It moves into whichever screen is open, so it is always
// inside that screen's focus and closes with it. Q and E, or a controller's
// bumpers, step through the tabs.
const FrontBar=(()=>{
 const bar=$('frontBar'),options=$('options'),order=['play','loadout','settings']
 const tab={play:$('fbPlay'),loadout:$('fbLoadout'),settings:$('fbSettings')}
 let host=null,page='play',go={},under=null
 function paint(){for(const k of order)tab[k].setAttribute('aria-current',k===page?'page':'false')}
 // go: what Play and Loadout do from this screen.
 function mount(root,on,routes={}){
  if(under)under=null
  host=root;page=on;go=routes;bar.hidden=false
  if(bar.parentNode!==root)root.prepend(bar)
  paint()
 }
 const up=()=>!!host&&!bar.hidden&&!bar.closest('[hidden],[inert]')
 function settings(){
  if(options.open)return
  if(up()){under={host,page,go};options.querySelector('form').prepend(bar);page='settings';paint()}
  options.showModal();options.scrollTop=0
 }
 // Settings lies over the screen it was opened from. Give the bar back.
 options.addEventListener('close',()=>{const u=under;if(!u)return;under=null;u.host.prepend(bar);host=u.host;page=u.page;go=u.go;paint()})
 function open(k){
  if(k===page)return
  tone(560,k==='settings'?620:700,.04,.05)
  if(k==='settings'){settings();return}
  if(under){const u=under;options.close();if(k===u.page)return}
  go[k]?.()
 }
 const step=d=>{if(up()){const n=order.indexOf(page)+d;if(order[n])open(order[n])}}
 for(const k of order)tab[k].onclick=()=>open(k)
 addEventListener('keydown',e=>{
  if(e.code!=='KeyQ'&&e.code!=='KeyE'||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  if(!up()||!$('load').hidden||bindingCapture||e.target?.matches?.('input:not([type=checkbox]):not([type=range]),textarea'))return
  e.preventDefault();e.stopImmediatePropagation();step(e.code==='KeyQ'?-1:1)
 },true)
 return {mount,settings,step,set page(k){page=k;paint()},get page(){return page},name(n){$('fbName').textContent=n||''}}
})()
