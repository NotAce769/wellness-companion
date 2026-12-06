const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('wellnessAPI', {
  // Listen for state updates broadcast from Electron main process
  onStateUpdate: (callback) => {
    ipcRenderer.on('state-updated', (_event, newState) => callback(newState));
  },
  // Tell Electron to toggle visual blur or podo-meter
  toggleFeature: (featureName) => {
    ipcRenderer.send('toggle-feature', featureName);
  },
  // Ask Electron for the initial state when a window loads
  getInitialState: () => ipcRenderer.invoke('get-initial-state'),
});