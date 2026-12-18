const {app,BrowserWindow,Menu,protocol,net,ipcMain,dialog}=require('electron')
const fs=require('node:fs/promises'),path=require('node:path')
const {GameUpdates,httpsBase}=require('./updater.cjs')
protocol.registerSchemesAsPrivileged([{scheme:'canopy',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}])
app.setName('Canopy')
if(process.platform==='win32')app.setAppUserModelId('com.canopy.jungle')
if(!app.requestSingleInstanceLock())app.quit()
let win,updates,current
async function openGame(){
 if(win){if(win.isMinimized())win.restore();win.focus();return}
 win=new BrowserWindow({title:'CANOPY',width:1440,height:900,minWidth:800,minHeight:520,icon:path.join(__dirname,'icon.png'),backgroundColor:'#11241b',autoHideMenuBar:true,show:false,webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,sandbox:true,contextIsolation:true,webviewTag:false}})
 win.once('ready-to-show',()=>win.show())
 win.once('closed',()=>{win=null})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',(e,url)=>{if(url!=='canopy://game/')e.preventDefault()})
 win.webContents.on('before-input-event',(event,key)=>{if(key.type==='keyDown'&&key.key==='F11'&&!key.isAutoRepeat){event.preventDefault();win.setFullScreen(!win.isFullScreen())}})
 await updates.launch(async(data)=>{
   current=data||await fs.readFile(path.join(__dirname,'Canopy.html'))
   await win.loadURL('canopy://game/')
   await win.webContents.executeJavaScript(`new Promise((resolve,reject)=>{let deadline=Date.now()+140000;let timer=setInterval(()=>{if(document.querySelector('#load')?.hidden&&document.querySelector('#start')){clearInterval(timer);resolve(true)}else if(Date.now()>deadline){clearInterval(timer);reject(Error('Game failed to initialize'))}},250)})`)
 })
}
app.whenReady().then(async()=>{
 updates=await new GameUpdates(path.join(app.getPath('userData'),'updates'),await fs.readFile(path.join(__dirname,'update-public.pem')),app.getVersion()).init()
 protocol.handle('canopy',request=>{if(request.url!=='canopy://game/')return new Response('Not found',{status:404});return new Response(current,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})})
 const tell=status=>{if(win&&!win.webContents.isDestroyed())win.webContents.send('canopy:update-status',status)}
 const ready=()=>updates.state.pending?{version:updates.state.pending.version,ready:true}:null
 let shown=-1
 updates.progress=(version,percent)=>{if(percent!==shown)tell({version,percent:shown=percent})}
 ipcMain.handle('canopy:update-state',ready)
 ipcMain.handle('canopy:restart',event=>{
  if(!win||event.sender!==win.webContents||!ready())return false
  app.relaunch();app.quit();return true
 })
 ipcMain.handle('canopy:check-update',async(event,source)=>{
  if(!win||event.sender!==win.webContents)return 'Update unavailable.'
  try{
   // The Update button checks the online releases. A custom source is optional.
   if(source===undefined)return await updates.online()
   let selected
   if(source==='folder'){
    let result=await dialog.showOpenDialog(win,{title:'Choose a Canopy updates folder',properties:['openDirectory']})
    if(result.canceled||!result.filePaths[0])return 'No update folder selected.'
    selected={kind:'folder',base:result.filePaths[0]}
   }else if(typeof source==='string')selected={kind:'https',base:httpsBase(source)}
   else return 'Choose a folder or HTTPS update source.'
   return await updates.stage(selected)
  }catch(e){return 'Update check failed. '+(e.message||'Try again later.')}
  finally{shown=-1;tell(ready()||{})}
 })
 const mac=process.platform==='darwin'
 Menu.setApplicationMenu(mac?Menu.buildFromTemplate([{label:'Canopy',submenu:[{role:'about'},{type:'separator'},{role:'hide'},{role:'quit'}]},{label:'Window',submenu:[{role:'minimize'},{role:'togglefullscreen'}]}]):null)
 await openGame()
 await updates.prune().catch(()=>{})
 // Check quietly after launch and every few hours. Nothing changes until a restart.
 const quiet=()=>updates.online(true).catch(()=>{}).finally(()=>{shown=-1;tell(ready()||{})})
 quiet();setInterval(quiet,4*3600e3)
 app.on('activate',()=>openGame())
 app.on('second-instance',()=>openGame())
}).catch(e=>{console.error(e);app.quit()})
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
