const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { getLiveTelemetry, runSafeOptimization } = require('./hardware.cjs');
const { DeepScanDatabase } = require('./db.cjs');
const { runDeepDiscovery } = require('./discovery.cjs');
const {
  correlateRootCauses,
  analyzePredictions,
  runDiagnosticScan,
  buildExportableReport,
} = require('./diagnostics.cjs');
const {
  REPAIR_CATALOG,
  executeRepairOperation,
  runNetworkDiagnostics,
  getSecurityPosture,
  runRepeatableBenchmark,
  runOptInStressTest,
} = require('./repairs_netsec_bench.cjs');

let mainWindow = null;
let db = null;
let lastDiscovery = null;
let lastScan = null;

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'deepscan-settings.json');
}

function readSettings() {
  try {
    const p = getSettingsPath();
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    }
  } catch {
    // Fallback to renderer defaults
  }
  return null;
}

function writeSettings(settings) {
  try {
    const p = getSettingsPath();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(settings, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#0D0E12',
    title: 'DeepScan',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(async () => {
  try {
    const dbPath = path.join(app.getPath('userData'), 'deepscan.sqlite');
    db = new DeepScanDatabase(dbPath);
    await db.init();
  } catch (err) {
    console.error('SQLite initialization failed, continuing without local DB:', err);
    db = null;
  }

  ipcMain.handle('deepscan:get-telemetry', async () => {
    const snap = await getLiveTelemetry();
    if (db) {
      try {
        db.recordTelemetrySample({
          ts: snap.timestamp,
          cpuPct: snap.cpu.utilizationPct,
          cpuTempC: snap.cpu.temperatureC,
          ramPct: snap.ram.utilizationPct,
          gpuPct: snap.gpu.utilizationAvailable ? snap.gpu.utilizationPct : null,
          gpuTempC: snap.gpu.temperatureAvailable ? snap.gpu.temperatureC : null,
          storagePct: snap.storage.utilizationPct,
          netRxKbps: Math.round(snap.network.rxBytesPerSec / 1024),
          netTxKbps: Math.round(snap.network.txBytesPerSec / 1024),
          source: snap.source,
        });
      } catch {
        // non-fatal
      }
    }
    return snap;
  });

  ipcMain.handle('deepscan:get-settings', async () => readSettings());
  ipcMain.handle('deepscan:save-settings', async (_event, settings) => writeSettings(settings));
  ipcMain.handle('deepscan:run-optimization', async (_event, action) => {
    if (typeof action !== 'string') throw new Error('Invalid optimization action');
    return runSafeOptimization(action);
  });

  ipcMain.handle('deepscan:get-deep-discovery', async () => {
    lastDiscovery = await runDeepDiscovery(db);
    return lastDiscovery;
  });

  ipcMain.handle('deepscan:run-diagnostic-scan', async (_event, depth) => {
    const allowedDepths = ['quick', 'standard', 'deep', 'custom'];
    const safeDepth = allowedDepths.includes(depth) ? depth : 'quick';
    const telemetry = await getLiveTelemetry();
    if (!lastDiscovery) {
      lastDiscovery = await runDeepDiscovery(db);
    }
    lastScan = runDiagnosticScan(safeDepth, { telemetry, discovery: lastDiscovery, db });
    return lastScan;
  });

  ipcMain.handle('deepscan:analyze-root-causes', async () => {
    const telemetry = await getLiveTelemetry();
    if (!lastDiscovery) {
      lastDiscovery = await runDeepDiscovery(db);
    }
    return correlateRootCauses({ telemetry, discovery: lastDiscovery });
  });

  ipcMain.handle('deepscan:get-predictions', async () => {
    if (!lastDiscovery) {
      lastDiscovery = await runDeepDiscovery(db);
    }
    return analyzePredictions(db, lastDiscovery);
  });

  ipcMain.handle('deepscan:get-repair-catalog', async () => REPAIR_CATALOG);

  ipcMain.handle('deepscan:execute-repair', async (_event, payload) => {
    const operationId = typeof payload?.operationId === 'string' ? payload.operationId : '';
    const confirmed = Boolean(payload?.confirmed);
    return executeRepairOperation(operationId, confirmed, db);
  });

  ipcMain.handle('deepscan:get-repair-history', async () => {
    if (!db) return [];
    return db
      .queryAll('SELECT tx_id as txId, operation_id as operationId, title, status, output, verification_result as verificationResult, created_at as createdAt FROM repair_transactions ORDER BY created_at DESC LIMIT 50');
  });

  ipcMain.handle('deepscan:run-network-diagnostics', async () => runNetworkDiagnostics());

  ipcMain.handle('deepscan:get-security-posture', async () => {
    if (!lastDiscovery) {
      lastDiscovery = await runDeepDiscovery(db);
    }
    return getSecurityPosture(lastDiscovery);
  });

  ipcMain.handle('deepscan:run-benchmark', async (_event, category) => {
    const allowed = ['cpu-single', 'memory', 'network-latency'];
    const safeCategory = allowed.includes(category) ? category : 'cpu-single';
    return runRepeatableBenchmark(safeCategory, db);
  });

  ipcMain.handle('deepscan:run-stress-test', async (_event, payload) => {
    const allowed = ['cpu', 'memory', 'storage-read'];
    const safeCat = allowed.includes(payload?.category) ? payload.category : 'cpu';
    const safeSec = Math.min(10, Math.max(1, Number(payload?.durationSec) || 3));
    return runOptInStressTest(safeCat, safeSec, db);
  });

  ipcMain.handle('deepscan:get-benchmark-history', async () => {
    if (!db) return [];
    return db
      .queryAll('SELECT bench_id as benchId, category, metric_name as metricName, value, unit, methodology, conditions_json as conditionsJson, created_at as createdAt FROM benchmarks ORDER BY created_at DESC LIMIT 30')
      .map((r) => ({ ...r, conditions: JSON.parse(r.conditionsJson || '{}') }));
  });

  ipcMain.handle('deepscan:get-system-changes', async () => {
    if (!db) return [];
    return db.queryAll('SELECT change_id as changeId, ts, category, entity, before_val as beforeVal, after_val as afterVal, severity FROM system_changes ORDER BY ts DESC LIMIT 60');
  });

  ipcMain.handle('deepscan:get-db-stats', async () => (db ? db.getStats() : null));

  ipcMain.handle('deepscan:export-diagnostics', async (_event, payload) => {
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export DeepScan Diagnostics Report',
      defaultPath: `deepscan-diagnostics-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON Report', extensions: ['json'] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
    return { ok: true, filePath };
  });

  ipcMain.handle('deepscan:export-report', async (_event, { format, redactSensitive }) => {
    const safeFormat = ['json', 'html', 'csv'].includes(format) ? format : 'json';
    const telemetry = await getLiveTelemetry();
    if (!lastDiscovery) {
      lastDiscovery = await runDeepDiscovery(db);
    }
    const rootCauses = correlateRootCauses({ telemetry, discovery: lastDiscovery });
    const content = buildExportableReport({
      telemetry,
      discovery: lastDiscovery,
      scan: lastScan,
      rootCauses,
      format: safeFormat,
      redactSensitive: Boolean(redactSensitive),
    });

    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export DeepScan Report',
      defaultPath: `deepscan-report-${new Date().toISOString().slice(0, 10)}.${safeFormat}`,
      filters: [{ name: `${safeFormat.toUpperCase()} Report`, extensions: [safeFormat] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    fs.writeFileSync(filePath, content, 'utf8');
    return { ok: true, filePath };
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (db) db.close();
  if (process.platform !== 'darwin') app.quit();
});
