const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('mapsDesktop', {
  platform: process.platform,
  saveFile: o => ipcRenderer.invoke('save-file', o),
  writeFile: (path, data) => ipcRenderer.invoke('write-file', path, data),
  openFiles: o => ipcRenderer.invoke('open-files', o),
  reveal: p => ipcRenderer.invoke('reveal', p),
  fetch: (url, kind) => ipcRenderer.invoke('net-fetch', url, kind),
  pathOf: f => { try { return webUtils.getPathForFile(f); } catch (e) { return ''; } },
  onMenu: cb => ipcRenderer.on('menu', (_, a) => cb(a)),
  onOpenPath: cb => ipcRenderer.on('open-path', (_, text, p) => cb(text, p))
});
