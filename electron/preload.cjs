const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deepScanAPI', {
  isElectron: true,
  platform: process.platform,
  getTelemetry: () => ipcRenderer.invoke('deepscan:get-telemetry'),
  getSettings: () => ipcRenderer.invoke('deepscan:get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('deepscan:save-settings', settings),
  runOptimization: (action) => ipcRenderer.invoke('deepscan:run-optimization', action),
  exportDiagnostics: (payload) => ipcRenderer.invoke('deepscan:export-diagnostics', payload),
  getDeepDiscovery: () => ipcRenderer.invoke('deepscan:get-deep-discovery'),
  runDiagnosticScan: (depth) => ipcRenderer.invoke('deepscan:run-diagnostic-scan', depth),
  analyzeRootCauses: () => ipcRenderer.invoke('deepscan:analyze-root-causes'),
  getPredictions: () => ipcRenderer.invoke('deepscan:get-predictions'),
  getRepairCatalog: () => ipcRenderer.invoke('deepscan:get-repair-catalog'),
  executeRepair: (operationId, confirmed) =>
    ipcRenderer.invoke('deepscan:execute-repair', { operationId, confirmed }),
  getRepairHistory: () => ipcRenderer.invoke('deepscan:get-repair-history'),
  runNetworkDiagnostics: () => ipcRenderer.invoke('deepscan:run-network-diagnostics'),
  getSecurityPosture: () => ipcRenderer.invoke('deepscan:get-security-posture'),
  runBenchmark: (category) => ipcRenderer.invoke('deepscan:run-benchmark', category),
  runStressTest: (category, durationSec) => ipcRenderer.invoke('deepscan:run-stress-test', { category, durationSec }),
  getBenchmarkHistory: () => ipcRenderer.invoke('deepscan:get-benchmark-history'),
  getSystemChanges: () => ipcRenderer.invoke('deepscan:get-system-changes'),
  getDbStats: () => ipcRenderer.invoke('deepscan:get-db-stats'),
  exportReport: (format, redactSensitive) =>
    ipcRenderer.invoke('deepscan:export-report', { format, redactSensitive }),
});
