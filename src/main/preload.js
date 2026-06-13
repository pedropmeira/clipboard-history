const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getHistory: () => ipcRenderer.invoke('get-history'),
  getFavorites: () => ipcRenderer.invoke('get-favorites'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  copyToClipboard: (text) => ipcRenderer.invoke('copy-to-clipboard', text),
  deleteItem: (id) => ipcRenderer.invoke('delete-item', id),
  clearHistory: () => ipcRenderer.invoke('clear-history'),
  toggleFavorite: (id) => ipcRenderer.invoke('toggle-favorite', id),
  updateSettings: (settings) => ipcRenderer.invoke('update-settings', settings),
  exportHistory: (format) => ipcRenderer.invoke('export-history', format),

  onHistoryUpdated: (cb) => ipcRenderer.on('history-updated', (_, data) => cb(data)),
  removeHistoryListener: () => ipcRenderer.removeAllListeners('history-updated'),

  windowMinimize: () => ipcRenderer.send('window-minimize'),
  windowClose: () => ipcRenderer.send('window-close'),
});
