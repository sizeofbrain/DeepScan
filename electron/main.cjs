const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { getLiveTelemetry, runSafeOptimization } = require('./hardware.cjs');

let mainWindow = null;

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

app.whenReady().then(() => {
  ipcMain.handle('deepscan:get-telemetry', async () => {
    return getLiveTelemetry();
  });

  ipcMain.handle('deepscan:get-settings', async () => {
    return readSettings();
  });

  ipcMain.handle('deepscan:save-settings', async (_event, settings) => {
    return writeSettings(settings);
  });

  ipcMain.handle('deepscan:run-optimization', async (_event, action) => {
    return runSafeOptimization(action);
  });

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

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
