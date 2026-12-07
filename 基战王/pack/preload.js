'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jzw3D', {
  preload: () => ipcRenderer.invoke('stone3d:preload'),
  finalFight: () => ipcRenderer.invoke('stone3d:finalFight')
});
