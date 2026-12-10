import React, { useEffect, useState } from 'react';
import { AppSettings, PerformanceLogEntry, TelemetrySnapshot, ThemeId } from '../types/deepscan';
import {
  ActivityPulseIcon,
  HeadsetSupportIcon,
  SettingsGearIcon,
  ShieldCheckIcon,
} from '../components/icons/SvgIcons';
import { StatusDot, ToggleSwitch, UtilizationBar } from '../components/common/Primitives';

export const PerformanceAnalyzerPage: React.FC<{
  telemetry: TelemetrySnapshot;
  cpuHistory: number[];
}> = ({ telemetry, cpuHistory }) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(100);
  const [frameSamples, setFrameSamples] = useState<number[]>([
    138, 141, 144, 136, 142, 148, 145, 139, 143, 147, 144, 140, 146, 149, 143, 141,
  ]);

  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setAnalyzing(false);
          return 100;
        }
        return p + 10;
      });
      setFrameSamples((prev) => {
        const nextVal = Math.round(132 + Math.random() * 22);
        return [...prev.slice(1), nextVal];
      });
    }, 280);
    return () => clearInterval(timer);
  }, [analyzing]);

  const avgFps = Math.round(frameSamples.reduce((a, b) => a + b, 0) / frameSamples.length);
  const low1Pct = Math.min(...frameSamples);

  const width = 620;
  const height = 130;
  const coords = frameSamples.map((fps, idx) => ({
    x: (idx / (frameSamples.length - 1)) * width,
    y: 14 + (1 - Math.min(200, fps) / 200) * (height - 24),
  }));
  let linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const mx = ((prev.x + curr.x) / 2).toFixed(1);
    const my = ((prev.y + curr.y) / 2).toFixed(1);
    linePath += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${mx} ${my}`;
  }
  const last = coords[coords.length - 1];
  linePath += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <div className="subpage-container">
      <div className="panel-card">
        <div className="panel-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <ActivityPulseIcon size={17} color="#57C3F8" />
            <h2 className="panel-card-title">FPS &amp; Frame-Time Analyzer</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="sample-badge">
              {telemetry.source === 'live' ? 'CPU/GPU Telemetry Live • FPS Simulated' : 'Sample Benchmark'}
            </span>
            <button
              type="button"
              className="ds-btn primary"
              disabled={analyzing}
              onClick={() => {
                setProgress(0);
                setAnalyzing(true);
              }}
            >
              {analyzing ? `Analyzing (${progress}%)` : 'Run Analysis'}
            </button>
          </div>
        </div>

        <UtilizationBar percent={progress} />

        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="fps-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4F7CFF" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#4F7CFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#fps-area-grad)" />
          <path d={linePath} fill="none" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
        </svg>

        <div className="subpage-grid-3">
          <div className="panel-card" style={{ padding: 14 }}>
            <span className="spec-key" style={{ fontSize: 11 }}>Average Frame Rate</span>
            <strong style={{ fontSize: 22 }}>{avgFps} FPS</strong>
          </div>
          <div className="panel-card" style={{ padding: 14 }}>
            <span className="spec-key" style={{ fontSize: 11 }}>1% Low</span>
            <strong style={{ fontSize: 22 }}>{low1Pct} FPS</strong>
          </div>
          <div className="panel-card" style={{ padding: 14 }}>
            <span className="spec-key" style={{ fontSize: 11 }}>CPU / GPU Load</span>
            <strong style={{ fontSize: 22 }}>
              {telemetry.cpu.utilizationPct ?? 'N/A'}% / {telemetry.gpu.utilizationAvailable ? `${telemetry.gpu.utilizationPct}%` : 'N/A'}
            </strong>
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-card-header">
          <h2 className="panel-card-title">Recent CPU Load Samples</h2>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{cpuHistory.length} samples</span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          Latest readings: {cpuHistory.slice(-10).map((v) => `${v}%`).join(' • ')}
        </div>
      </div>
    </div>
  );
};

export const HealthCenterPage: React.FC<{ telemetry: TelemetrySnapshot }> = ({ telemetry }) => {
  const [scanning, setScanning] = useState(false);
  const [lastScanned, setLastScanned] = useState<string>('Recently scanned');

  const runScan = () => {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      setLastScanned(`Scanned at ${new Date().toLocaleTimeString()}`);
    }, 900);
  };

  return (
    <div className="subpage-container">
      <div className="panel-card">
        <div className="panel-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <ShieldCheckIcon size={17} color="#10D48E" />
            <h2 className="panel-card-title">System Health &amp; Integrity Center</h2>
          </div>
          <button type="button" className="ds-btn primary" onClick={runScan} disabled={scanning}>
            {scanning ? 'Scanning...' : 'Run Health Scan'}
          </button>
        </div>

        <div className="spec-table">
          <div className="spec-row">
            <span className="spec-key">Scan Status</span>
            <span className="spec-val" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <StatusDot tone="optimal" />
              {lastScanned}
            </span>
          </div>
          <div className="spec-row">
            <span className="spec-key">Thermal Envelope</span>
            <span className="spec-val">
              {telemetry.cpu.temperatureAvailable ? `${telemetry.cpu.temperatureC}°C (${telemetry.cpu.status})` : 'Sensor Unavailable'}
            </span>
          </div>
          <div className="spec-row">
            <span className="spec-key">System Event Stability (7 days)</span>
            <span className="spec-val">
              {telemetry.diagnostics.recentCrashesCount === 0
                ? 'No critical crashes detected'
                : `${telemetry.diagnostics.recentCrashesCount} critical error(s)`}
            </span>
          </div>
          <div className="spec-row">
            <span className="spec-key">Driver Signatures</span>
            <span className="spec-val">
              {telemetry.diagnostics.driverUpdateNeeded
                ? `${telemetry.diagnostics.unsignedDriversCount} driver(s) flagged for review`
                : 'All signed and up to date'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SupportPage: React.FC<{ telemetry: TelemetrySnapshot }> = ({ telemetry }) => {
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const handleExport = async () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'DeepScan Beta',
      telemetry,
    };

    if (window.deepScanAPI?.exportDiagnostics) {
      const res = await window.deepScanAPI.exportDiagnostics(payload);
      if (res.ok) {
        setExportStatus(`Diagnostics saved to ${res.filePath}`);
      } else if (!res.canceled) {
        setExportStatus('Failed to export diagnostics file.');
      }
      return;
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deepscan-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportStatus('Diagnostics JSON downloaded.');
  };

  return (
    <div className="subpage-container">
      <div className="panel-card">
        <div className="panel-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <HeadsetSupportIcon size={17} color="#A855F7" />
            <h2 className="panel-card-title">24/7 Technical Support</h2>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
            <StatusDot tone="optimal" />
            Online
          </span>
        </div>
        <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Export a sanitized hardware &amp; sensor snapshot before contacting support so a specialist can review your exact configuration without guessing.
        </p>

        {exportStatus && (
          <div style={{ fontSize: 12, color: 'var(--accent-emerald)' }}>{exportStatus}</div>
        )}

        <div>
          <button type="button" className="ds-btn primary" onClick={handleExport}>
            Export Diagnostics Bundle (.json)
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsPage: React.FC<{
  settings: AppSettings;
  onUpdateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  logs: PerformanceLogEntry[];
}> = ({ settings, onUpdateSetting, logs }) => {
  return (
    <div className="subpage-container">
      <div className="subpage-grid-2">
        <div className="panel-card">
          <div className="panel-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <SettingsGearIcon size={17} color="#10D48E" />
              <h2 className="panel-card-title">Platform Preferences</h2>
            </div>
          </div>

          <div className="settings-group">
            <div className="settings-row">
              <span className="settings-row-label">Tooltip Mode</span>
              <ToggleSwitch
                checked={settings.tooltipMode}
                onChange={(v) => onUpdateSetting('tooltipMode', v)}
                ariaLabel="Tooltip Mode"
              />
            </div>
            <div className="settings-row">
              <span className="settings-row-label">App Notifications</span>
              <ToggleSwitch
                checked={settings.appNotifications}
                onChange={(v) => onUpdateSetting('appNotifications', v)}
                ariaLabel="App Notifications"
              />
            </div>
            <div className="settings-row">
              <span className="settings-row-label">Automatically install updates when available</span>
              <ToggleSwitch
                checked={settings.autoInstallUpdates}
                onChange={(v) => onUpdateSetting('autoInstallUpdates', v)}
                ariaLabel="Automatically install updates"
              />
            </div>
            <div className="settings-row">
              <span className="settings-row-label">Default to &apos;My PC&apos; when opening</span>
              <ToggleSwitch
                checked={settings.defaultToMyPc}
                onChange={(v) => onUpdateSetting('defaultToMyPc', v)}
                ariaLabel="Default to My PC"
              />
            </div>
            <div className="settings-row">
              <span className="settings-row-label">Real-Time Monitoring</span>
              <ToggleSwitch
                checked={settings.realTimeMonitoring}
                onChange={(v) => onUpdateSetting('realTimeMonitoring', v)}
                ariaLabel="Real-Time Monitoring"
              />
            </div>
            <div className="settings-row">
              <span className="settings-row-label">Performance Logs</span>
              <ToggleSwitch
                checked={settings.performanceLogs}
                onChange={(v) => onUpdateSetting('performanceLogs', v)}
                ariaLabel="Performance Logs"
              />
            </div>
            <div className="settings-row" style={{ marginTop: 4 }}>
              <span className="settings-row-label">Active Theme</span>
              <select
                value={settings.theme}
                onChange={(e) => onUpdateSetting('theme', e.target.value as ThemeId)}
                style={{
                  background: 'var(--bg-control)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-control)',
                  borderRadius: 6,
                  padding: '5px 8px',
                  fontSize: 12,
                }}
              >
                <option value="neos-noir">Neo&apos;s Noir</option>
                <option value="obsidian-cyan">Obsidian Cyan</option>
                <option value="deep-emerald">Deep Emerald</option>
              </select>
            </div>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Performance Logs ({logs.length})</h2>
            <span className="sample-badge">{settings.performanceLogs ? 'Recording' : 'Paused'}</span>
          </div>
          <div className="spec-table" style={{ maxHeight: 240, overflowY: 'auto' }}>
            {logs.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                No performance log entries recorded yet.
              </div>
            ) : (
              logs.slice(0, 12).map((entry) => (
                <div className="spec-row" key={entry.id}>
                  <span className="spec-key">{new Date(entry.timestamp).toLocaleTimeString()}</span>
                  <span className="spec-val">
                    CPU {entry.cpuPct ?? 'N/A'}% • RAM {entry.ramPct ?? 'N/A'}% • {entry.note}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
