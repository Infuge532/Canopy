'use strict'
const {contextBridge,ipcRenderer}=require('electron')
if(process.isMainFrame)contextBridge.exposeInMainWorld('canopyDesktop',{
  update(source) {
    if(source!==undefined && (typeof source!=='string'||source.length>2048))
      return Promise.resolve('Choose a folder or HTTPS update source.')
    return ipcRenderer.invoke('canopy:check-update',source)
  },
  restart() { return ipcRenderer.invoke('canopy:restart') },
  // {version,percent} while downloading, {version,ready:true} once verified.
  onUpdate(listener) {
    ipcRenderer.on('canopy:update-status',(event,status)=>listener(status))
    ipcRenderer.invoke('canopy:update-state').then(status=>{if(status)listener(status)})
  }
})
