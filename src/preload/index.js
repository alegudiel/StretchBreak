import { contextBridge, ipcRenderer } from 'electron'

// Minimal, safe bridge between the overlay UI and the main process
contextBridge.exposeInMainWorld('api', {
  onBreakStart: (callback) =>
    ipcRenderer.on('break:start', (_event, data) => callback(data)),
  snooze: () => ipcRenderer.send('break:snooze'),
  skip: () => ipcRenderer.send('break:skip'),
  done: () => ipcRenderer.send('break:done')
})
