'use strict'
const {contextBridge,ipcRenderer}=require('electron')
if(process.isMainFrame)contextBridge.exposeInMainWorld('canopyDesktop',{
  update(source) {
    if(source!==undefined && (typeof source!=='string'||source.length>2048))
      return Promise.resolve('Choose a shared folder or HTTPS update source.')
    return ipcRenderer.invoke('canopy:check-update',source)
  }
})
