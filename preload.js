const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  getPinned: () => ipcRenderer.invoke('get-pinned'),
  setPinned: (pinned) => ipcRenderer.send('set-pinned', pinned),
  hide: () => ipcRenderer.send('hide-window'),
  onPinnedChanged: (callback) => ipcRenderer.on('pinned-changed', (_event, pinned) => callback(pinned)),
});
