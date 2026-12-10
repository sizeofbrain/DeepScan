import React from 'react';
import { AppSettings, NavPageId, NetworkPoint, TelemetrySnapshot } from '../types/deepscan';
import {
  ArrowDownSmallIcon,
  ArrowUpSmallIcon,
  ChevronRightIcon,
  DottedWaveSvg,
  WelcomeSpiralSvg,
} from '../components/icons/SvgIcons';
import {
  CircularTempGauge,
  NetworkWaveformChart,
  StatusDot,
  ToggleSwitch,
  TooltipHost,
  UtilizationBar,
} from '../components/common/Primitives';
import { formatThroughput } from '../services/hardwareClient';

interface HomeDashboardProps {
  telemetry: TelemetrySnapshot;
  networkHistory: NetworkPoint[];
  settings: AppSettings;
  onUpdateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  onNavigate: (page: NavPageId) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  telemetry,
  networkHistory,
  settings,
  onUpdateSetting,
  onNavigate,
}) => {
  const { staticInfo, cpu, ram, storage, gpu, network, diagnostics } = telemetry;
  const firstName = staticInfo.username.split(' ')[0] || 'Andrew';

  const cpuTempTone =
    !cpu.temperatureAvailable ? 'muted' : cpu.temperatureC !== null && cpu.temperatureC > 85 ? 'danger' : 'optimal';

  return (
    <div className="dashboard-content">
      {/* Top Bento Row */}
      <section className="top-bento" aria-label="System summary and hardware telemetry">
        {/* Welcome Back Card */}
        <div className="welcome-card">
          <div className="welcome-bg-mesh">
            <WelcomeSpiralSvg />
          </div>

          <div className="welcome-header">
            <div className="welcome-kicker">Welcome back</div>
            <h2 className="welcome-name">{firstName}</h2>
          </div>

          <div className="welcome-footer">
            <div className="welcome-status-list">
              <div className="welcome-status-item">
                <div className="welcome-status-dot-wrap">
                  <StatusDot tone={cpuTempTone} />
                </div>
                <div>
                  <div className="welcome-status-title">Temperatures</div>
                  <div className="welcome-status-sub">
                    {cpu.temperatureAvailable ? cpu.status : 'Sensor unavailable'}
                  </div>
                </div>
              </div>

              <div className="welcome-status-item">
                <div className="welcome-status-dot-wrap">
                  <StatusDot tone="optimal" />
                </div>
                <div>
                  <div className="welcome-status-title">Health</div>
                  <div className="welcome-status-sub">Recently scanned</div>
                </div>
              </div>

              <div className="welcome-status-item">
                <div className="welcome-status-dot-wrap">
                  <StatusDot tone={diagnostics.recentCrashesCount > 0 ? 'warning' : 'optimal'} />
                </div>
                <div>
                  <div className="welcome-status-title">Stability</div>
                  <div className="welcome-status-sub">
                    {diagnostics.recentCrashesCount > 0
                      ? `${diagnostics.recentCrashesCount} recent event(s)`
                      : 'No recent crashes'}
                  </div>
                </div>
              </div>

              <div className="welcome-status-item">
                <div className="welcome-status-dot-wrap">
                  <StatusDot tone={diagnostics.driverUpdateNeeded ? 'danger' : 'optimal'} />
                </div>
                <div>
                  <div className="welcome-status-title">Drivers</div>
                  <div className="welcome-status-sub">
                    {diagnostics.driverUpdateNeeded ? 'Need to update' : 'Up to date'}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="ds-btn"
              onClick={() => onNavigate('mypc')}
            >
              <span>My PC</span>
              <ChevronRightIcon size={12} color="#8C92A3" />
            </button>
          </div>
        </div>

        {/* Right Hardware Cards Grid */}
        <div className="hardware-grid">
          {/* Row 1: Processor, RAM, Storage */}
          <div className="hardware-row-1">
            {/* Processor */}
            <TooltipHost
              enabled={settings.tooltipMode}
              text="Real-time CPU package temperature and total core utilization. Click for per-core breakdown."
            >
              <div
                className="hw-card"
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('mypc-processor')}
                onKeyDown={(e) => e.key === 'Enter' && onNavigate('mypc-processor')}
              >
                <div className="hw-card-top">
                  <div className="hw-card-info">
                    <div className="hw-card-title">Processor</div>
                    <div className="hw-card-sub" title={staticInfo.cpuModel}>
                      {staticInfo.cpuModel}
                    </div>
                    <div className="hw-status-row">
                      <StatusDot tone={cpu.status === 'Optimal' ? 'optimal' : 'warning'} />
                      <span>{cpu.status}</span>
                    </div>
                  </div>
                  <CircularTempGauge
                    tempC={cpu.temperatureC}
                    available={cpu.temperatureAvailable}
                    size={80}
                  />
                </div>

                <div className="hw-card-bottom">
                  <div className="hw-util-row">
                    <span className="hw-util-label">Utilization</span>
                    <span className="hw-util-value">
                      {cpu.utilizationPct !== null ? `${cpu.utilizationPct}%` : 'N/A'}
                    </span>
                  </div>
                  <UtilizationBar percent={cpu.utilizationPct} />
                </div>

                <span className="hw-chevron-edge">
                  <ChevronRightIcon size={13} />
                </span>
              </div>
            </TooltipHost>

            {/* RAM */}
            <TooltipHost
              enabled={settings.tooltipMode}
              text="Physical memory allocation across active processes and system cache."
            >
              <div
                className="hw-card"
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('mypc-ram')}
                onKeyDown={(e) => e.key === 'Enter' && onNavigate('mypc-ram')}
              >
                <div className="hw-card-top">
                  <div className="hw-card-info">
                    <div className="hw-card-title">RAM</div>
                    <div className="hw-card-sub" title={staticInfo.ramLabel}>
                      {staticInfo.ramLabel}
                    </div>
                    <div className="hw-status-row">
                      <StatusDot tone={ram.status === 'Optimal' ? 'optimal' : 'warning'} />
                      <span>{ram.status}</span>
                    </div>
                  </div>
                </div>

                <div className="hw-card-bottom">
                  <div className="hw-util-row">
                    <span className="hw-util-label">Utilization</span>
                    <span className="hw-util-value">
                      {ram.utilizationPct !== null ? `${ram.utilizationPct}%` : 'N/A'}
                    </span>
                  </div>
                  <UtilizationBar percent={ram.utilizationPct} />
                </div>

                <span className="hw-chevron-edge">
                  <ChevronRightIcon size={13} />
                </span>
              </div>
            </TooltipHost>

            {/* Storage */}
            <TooltipHost
              enabled={settings.tooltipMode}
              text="Primary NVMe/SSD volume capacity and SMART health indicator."
            >
              <div
                className="hw-card"
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('mypc-storage')}
                onKeyDown={(e) => e.key === 'Enter' && onNavigate('mypc-storage')}
              >
                <div className="hw-card-top">
                  <div className="hw-card-info">
                    <div className="hw-card-title">Storage</div>
                    <div className="hw-card-sub" title={staticInfo.primaryDiskLabel}>
                      {staticInfo.primaryDiskLabel}
                    </div>
                    <div className="hw-status-row">
                      <StatusDot tone={storage.status === 'Optimal' ? 'optimal' : 'warning'} />
                      <span>{storage.status}</span>
                    </div>
                  </div>
                </div>

                <div className="hw-card-bottom">
                  <div className="hw-util-row">
                    <span className="hw-util-label">Utilization</span>
                    <span className="hw-util-value">
                      {storage.utilizationPct !== null ? `${storage.utilizationPct}%` : 'N/A'}
                    </span>
                  </div>
                  <UtilizationBar percent={storage.utilizationPct} />
                </div>

                <span className="hw-chevron-edge">
                  <ChevronRightIcon size={13} />
                </span>
              </div>
            </TooltipHost>
          </div>

          {/* Row 2: Video Card, Network */}
          <div className="hardware-row-2">
            {/* Video Card */}
            <TooltipHost
              enabled={settings.tooltipMode}
              text="Dedicated GPU core temperature and 3D/compute utilization."
            >
              <div
                className="hw-card"
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('mypc-gpu')}
                onKeyDown={(e) => e.key === 'Enter' && onNavigate('mypc-gpu')}
              >
                <div className="hw-card-top">
                  <div className="hw-card-info">
                    <div className="hw-card-title">Video Card</div>
                    <div className="hw-card-sub" title={staticInfo.gpuModel}>
                      {staticInfo.gpuModel}
                    </div>
                    <div className="hw-status-row">
                      <StatusDot tone={gpu.status === 'Optimal' ? 'optimal' : gpu.status === 'Unavailable' ? 'muted' : 'warning'} />
                      <span>{gpu.status}</span>
                    </div>
                  </div>
                  <CircularTempGauge
                    tempC={gpu.temperatureC}
                    available={gpu.temperatureAvailable}
                    size={80}
                  />
                </div>

                <div className="hw-card-bottom">
                  <div className="hw-util-row">
                    <span className="hw-util-label">Utilization</span>
                    <span className="hw-util-value">
                      {gpu.utilizationAvailable && gpu.utilizationPct !== null ? `${gpu.utilizationPct}%` : 'N/A'}
                    </span>
                  </div>
                  <UtilizationBar percent={gpu.utilizationAvailable ? gpu.utilizationPct : 0} />
                </div>

                <span className="hw-chevron-edge">
                  <ChevronRightIcon size={13} />
                </span>
              </div>
            </TooltipHost>

            {/* Network */}
            <TooltipHost
              enabled={settings.tooltipMode}
              text="Live upload and download throughput across your active network adapter."
            >
              <div
                className="hw-card"
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('mypc-network')}
                onKeyDown={(e) => e.key === 'Enter' && onNavigate('mypc-network')}
              >
                <div className="hw-card-top">
                  <div className="hw-card-info">
                    <div className="hw-card-title">Network</div>
                    <div className="hw-card-sub">{network.interfaceName}</div>
                    <div className="hw-status-row">
                      <StatusDot tone={network.connected ? 'optimal' : 'danger'} />
                      <span>{network.status}</span>
                    </div>
                  </div>

                  <div className="network-rates">
                    <span className="network-rate-item">
                      <ArrowUpSmallIcon size={10} color="#E5E7EB" />
                      <span>{formatThroughput(network.txBytesPerSec)}</span>
                    </span>
                    <span className="network-rate-item">
                      <ArrowDownSmallIcon size={10} color="#E5E7EB" />
                      <span>{formatThroughput(network.rxBytesPerSec)}</span>
                    </span>
                  </div>
                </div>

                <div style={{ marginTop: 8 }}>
                  <NetworkWaveformChart points={networkHistory} height={58} />
                </div>

                <span className="hw-chevron-edge">
                  <ChevronRightIcon size={13} />
                </span>
              </div>
            </TooltipHost>
          </div>
        </div>
      </section>

      {/* Bottom Bento Row */}
      <section className="bottom-bento" aria-label="Diagnostic tools and platform settings">
        {/* 2x2 Feature Cards */}
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-card-mesh">
              <DottedWaveSvg variant="blue" />
            </div>
            <div className="feature-card-content">
              <div className="feature-card-title">Performance Analyzer</div>
              <div className="feature-card-sub">FPS Analysis Tool</div>
              <div className="feature-card-status">
                <StatusDot tone="optimal" />
                <span>Run recently</span>
              </div>
            </div>
            <div className="feature-card-actions">
              <button
                type="button"
                className="ds-btn"
                onClick={() => onNavigate('performance-analyzer')}
              >
                <span>Analyze</span>
                <ChevronRightIcon size={12} color="#8C92A3" />
              </button>
            </div>
          </div>

          <div className="feature-card">
            <div className="feature-card-mesh">
              <DottedWaveSvg variant="amber" />
            </div>
            <div className="feature-card-content">
              <div className="feature-card-title">Optimization</div>
              <div className="feature-card-sub">Increase Performance in 1 click</div>
              <div className="feature-card-status">
                <StatusDot tone="optimal" />
                <span>Optimized</span>
              </div>
            </div>
            <div className="feature-card-actions">
              <button
                type="button"
                className="ds-btn"
                onClick={() => onNavigate('optimize')}
              >
                <span>Optimize</span>
                <ChevronRightIcon size={12} color="#8C92A3" />
              </button>
            </div>
          </div>

          <div className="feature-card">
            <div className="feature-card-mesh">
              <DottedWaveSvg variant="gold" />
            </div>
            <div className="feature-card-content">
              <div className="feature-card-title">Health Center</div>
              <div className="feature-card-sub">Self-help tools for troubleshooting</div>
              <div className="feature-card-status">
                <StatusDot tone="optimal" />
                <span>Scanned Recently</span>
              </div>
            </div>
            <div className="feature-card-actions">
              <button
                type="button"
                className="ds-btn"
                onClick={() => onNavigate('health-center')}
              >
                <span>Health</span>
                <ChevronRightIcon size={12} color="#8C92A3" />
              </button>
            </div>
          </div>

          <div className="feature-card">
            <div className="feature-card-mesh">
              <DottedWaveSvg variant="purple" />
            </div>
            <div className="feature-card-content">
              <div className="feature-card-title">24/7 Support</div>
              <div className="feature-card-sub">Professional help is right here</div>
              <div className="feature-card-status">
                <StatusDot tone="optimal" />
                <span>Online</span>
              </div>
            </div>
            <div className="feature-card-actions">
              <button
                type="button"
                className="ds-btn"
                onClick={() => onNavigate('support')}
              >
                <span>Support</span>
                <ChevronRightIcon size={12} color="#8C92A3" />
              </button>
            </div>
          </div>
        </div>

        {/* Platform Settings */}
        <div className="platform-settings-card">
          <div>
            <h2 className="settings-card-title">Platform Settings</h2>

            <div className="settings-group">
              <div className="settings-group-label">GENERAL PREFERENCES</div>

              <div className="settings-row">
                <span className="settings-row-label">App Notifications</span>
                <ToggleSwitch
                  checked={settings.appNotifications}
                  onChange={(val) => onUpdateSetting('appNotifications', val)}
                  ariaLabel="App Notifications"
                />
              </div>

              <div className="settings-row">
                <span className="settings-row-label">Automatically install updates when available</span>
                <ToggleSwitch
                  checked={settings.autoInstallUpdates}
                  onChange={(val) => onUpdateSetting('autoInstallUpdates', val)}
                  ariaLabel="Automatically install updates when available"
                />
              </div>

              <div className="settings-row">
                <span className="settings-row-label">Default to &apos;My PC&apos; when opening</span>
                <ToggleSwitch
                  checked={settings.defaultToMyPc}
                  onChange={(val) => onUpdateSetting('defaultToMyPc', val)}
                  ariaLabel="Default to My PC when opening"
                />
              </div>

              <div className="settings-group-label" style={{ marginTop: 6 }}>
                SYSTEM TRACKING SETTINGS
              </div>

              <div className="settings-row">
                <span className="settings-row-label">Real-Time Monitoring</span>
                <ToggleSwitch
                  checked={settings.realTimeMonitoring}
                  onChange={(val) => onUpdateSetting('realTimeMonitoring', val)}
                  ariaLabel="Real-Time Monitoring"
                />
              </div>

              <div className="settings-row">
                <span className="settings-row-label">Performance Logs</span>
                <ToggleSwitch
                  checked={settings.performanceLogs}
                  onChange={(val) => onUpdateSetting('performanceLogs', val)}
                  ariaLabel="Performance Logs"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            className="ds-btn full"
            onClick={() => onNavigate('settings')}
          >
            <span>All Settings</span>
            <ChevronRightIcon size={12} color="#8C92A3" />
          </button>
        </div>
      </section>
    </div>
  );
};
