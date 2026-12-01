const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('data:load'),
  updateVacancy: (id, fields) => ipcRenderer.invoke('vacancy:update', id, fields),
  addBlacklist: (company, reason) => ipcRenderer.invoke('blacklist:add', company, reason),
  onChanged: cb => ipcRenderer.on('data:changed', () => cb()),
});
