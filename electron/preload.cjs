const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deepScanAPI', {
  isElectron: true,
  platform: process.platform,
  getTelemetry: () => ipcRenderer.invoke('deepscan:get-telemetry'),
  getSettings: () => ipcRenderer.invoke('deepscan:get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('deepscan:save-settings', settings),
  runOptimization: (action) => ipcRenderer.invoke('deepscan:run-optimization', action),
  exportDiagnostics: (payload) => ipcRenderer.invoke('deepscan:export-diagnostics', payload),
});
