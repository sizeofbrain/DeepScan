import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppSettings,
  NavPageId,
  NetworkPoint,
  PerformanceLogEntry,
  TelemetrySnapshot,
} from './types/deepscan';
import {
  createDetectingTelemetry,
  createInitialNetworkHistory,
  createSampleTelemetry,
  DEFAULT_SETTINGS,
  fetchTelemetry,
  loadPersistedSettings,
  persistSettings,
} from './services/hardwareClient';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { HomeDashboard } from './pages/HomeDashboard';
import { MyPcPage } from './pages/MyPcPage';
import { OptimizePage } from './pages/OptimizePage';
import { IntelligencePages } from './pages/IntelligencePages';
import {
  HealthCenterPage,
  PerformanceAnalyzerPage,
  SettingsPage,
  SupportPage,
} from './pages/DiagnosticPages';

const INTELLIGENCE_ROUTES = new Set<NavPageId>([
  'hardware-explorer',
  'devices',
  'sensors',
  'diagnostics',
  'stress-tests',
  'storage-health',
  'processes',
  'driver-intelligence',
  'kernel-system',
  'digital-components',
  'network-analyzer',
  'root-cause',
  'failure-prediction',
  'repair-center',
  'benchmark-lab',
  'system-changes',
  'security-center',
  'reports',
]);

export const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activePage, setActivePage] = useState<NavPageId>('home');
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(() =>
    window.deepScanAPI?.isElectron ? createDetectingTelemetry() : createSampleTelemetry(null)
  );
  const [networkHistory, setNetworkHistory] = useState<NetworkPoint[]>(() =>
    createInitialNetworkHistory()
  );
  const [cpuHistory, setCpuHistory] = useState<number[]>([78, 82, 85, 84, 87]);
  const [logs, setLogs] = useState<PerformanceLogEntry[]>([]);
  const telemetryRef = useRef<TelemetrySnapshot>(telemetry);

  useEffect(() => {
    telemetryRef.current = telemetry;
  }, [telemetry]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const loaded = await loadPersistedSettings();
      if (!mounted) return;
      setSettings(loaded);
      document.documentElement.setAttribute('data-theme', loaded.theme);
      if (loaded.defaultToMyPc) {
        setActivePage('mypc');
      }

      const initialSnap = await fetchTelemetry(null);
      if (mounted) {
        setTelemetry(initialSnap);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    if (!settings.realTimeMonitoring) return;

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const tick = async () => {
      try {
        const next = await fetchTelemetry(telemetryRef.current);
        if (cancelled) return;
        setTelemetry(next);

        setNetworkHistory((prev) => [
          ...prev.slice(-25),
          {
            ts: next.timestamp,
            rxKbps: Math.max(12, Math.round(next.network.rxBytesPerSec / 1024)),
            txKbps: Math.max(18, Math.round(next.network.txBytesPerSec / 1024)),
          },
        ]);

        if (next.cpu.utilizationPct !== null) {
          setCpuHistory((prev) => [...prev.slice(-24), next.cpu.utilizationPct as number]);
        }

        if (settings.performanceLogs) {
          setLogs((prev) => [
            {
              id: `${next.timestamp}`,
              timestamp: next.timestamp,
              cpuPct: next.cpu.utilizationPct,
              ramPct: next.ram.utilizationPct,
              gpuPct: next.gpu.utilizationAvailable ? next.gpu.utilizationPct : null,
              rxKbps: Math.round(next.network.rxBytesPerSec / 1024),
              note: next.source === 'live' ? 'Live' : 'Sample',
            },
            ...prev.slice(0, 49),
          ]);
        }
      } finally {
        if (!cancelled) {
          timerId = setTimeout(tick, Math.max(1500, settings.pollIntervalMs));
        }
      }
    };

    timerId = setTimeout(tick, Math.max(1500, settings.pollIntervalMs));

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [settings.realTimeMonitoring, settings.performanceLogs, settings.pollIntervalMs]);

  const updateSetting = useCallback(
    <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: value };
        persistSettings(next);
        return next;
      });
    },
    []
  );

  const renderPage = () => {
    if (activePage === 'home') {
      return (
        <HomeDashboard
          telemetry={telemetry}
          networkHistory={networkHistory}
          settings={settings}
          onUpdateSetting={updateSetting}
          onNavigate={setActivePage}
        />
      );
    }

    if (activePage === 'mypc' || activePage.startsWith('mypc-')) {
      return (
        <MyPcPage
          activePage={activePage}
          telemetry={telemetry}
          networkHistory={networkHistory}
          cpuHistory={cpuHistory}
          onNavigate={setActivePage}
        />
      );
    }

    if (activePage === 'optimize' || activePage.startsWith('optimize-')) {
      return <OptimizePage activePage={activePage} onNavigate={setActivePage} />;
    }

    if (INTELLIGENCE_ROUTES.has(activePage)) {
      return <IntelligencePages activePage={activePage} telemetry={telemetry} />;
    }

    if (activePage === 'performance-analyzer') {
      return <PerformanceAnalyzerPage telemetry={telemetry} cpuHistory={cpuHistory} />;
    }

    if (activePage === 'health-center') {
      return <HealthCenterPage telemetry={telemetry} />;
    }

    if (activePage === 'support') {
      return <SupportPage telemetry={telemetry} />;
    }

    return (
      <SettingsPage
        settings={settings}
        onUpdateSetting={updateSetting}
        logs={logs}
      />
    );
  };

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        theme={settings.theme}
        onThemeChange={(theme) => updateSetting('theme', theme)}
      />

      <main className="workspace">
        <TopHeader
          activePage={activePage}
          telemetry={telemetry}
          tooltipMode={settings.tooltipMode}
          onToggleTooltipMode={(v) => updateSetting('tooltipMode', v)}
          onNavigate={setActivePage}
        />
        <ErrorBoundary onReset={() => setActivePage('home')}>
          {renderPage()}
        </ErrorBoundary>
      </main>
    </div>
  );
};

export default App;
