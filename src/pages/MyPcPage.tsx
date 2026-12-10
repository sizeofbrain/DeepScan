import React from 'react';
import { NavPageId, NetworkPoint, TelemetrySnapshot } from '../types/deepscan';
import {
  GpuIcon,
  NetworkIcon,
  ProcessorIcon,
  RamIcon,
  StorageIcon,
} from '../components/icons/SvgIcons';
import {
  CircularTempGauge,
  NetworkWaveformChart,
  StatusDot,
  UtilizationBar,
} from '../components/common/Primitives';
import { formatThroughput } from '../services/hardwareClient';

interface MyPcPageProps {
  activePage: NavPageId;
  telemetry: TelemetrySnapshot;
  networkHistory: NetworkPoint[];
  cpuHistory: number[];
  onNavigate: (page: NavPageId) => void;
}

const CpuSparkline: React.FC<{ data: number[] }> = ({ data }) => {
  const width = 460;
  const height = 84;
  const pts = data.length >= 2 ? data : [20, 22];
  const coords = pts.map((v, i) => ({
    x: (i / (pts.length - 1)) * width,
    y: 8 + (1 - Math.min(100, Math.max(0, v)) / 100) * (height - 16),
  }));

  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const mx = ((prev.x + curr.x) / 2).toFixed(1);
    const my = ((prev.y + curr.y) / 2).toFixed(1);
    d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${mx} ${my}`;
  }
  const last = coords[coords.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  const area = `${d} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="cpu-spark-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#57C3F8" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#57C3F8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#cpu-spark-grad)" />
      <path d={d} fill="none" stroke="#57C3F8" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
};

export const MyPcPage: React.FC<MyPcPageProps> = ({
  activePage,
  telemetry,
  networkHistory,
  cpuHistory,
  onNavigate,
}) => {
  const { staticInfo, cpu, ram, storage, gpu, network, diagnostics } = telemetry;

  const tabs: Array<{ id: NavPageId; label: string }> = [
    { id: 'mypc', label: 'Overview' },
    { id: 'mypc-processor', label: 'Processor' },
    { id: 'mypc-ram', label: 'RAM' },
    { id: 'mypc-storage', label: 'Storage' },
    { id: 'mypc-gpu', label: 'Video Card' },
    { id: 'mypc-network', label: 'Network' },
  ];

  return (
    <div className="subpage-container">
      <div className="tab-bar" role="tablist" aria-label="Hardware categories">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activePage === tab.id}
            className={`tab-pill ${activePage === tab.id ? 'active' : ''}`}
            onClick={() => onNavigate(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {(activePage === 'mypc' || activePage === 'mypc-processor') && (
        <div className="subpage-grid-2">
          <div className="panel-card">
            <div className="panel-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <ProcessorIcon size={17} color="#57C3F8" />
                <h2 className="panel-card-title">Processor Telemetry</h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                <StatusDot tone={cpu.status === 'Optimal' ? 'optimal' : 'warning'} />
                <span>{cpu.status}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <div className="spec-table" style={{ flex: 1 }}>
                <div className="spec-row">
                  <span className="spec-key">Model</span>
                  <span className="spec-val">{staticInfo.cpuModel}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Cores / Threads</span>
                  <span className="spec-val">{staticInfo.cpuCores}C / {staticInfo.cpuThreads}T</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Current Clock</span>
                  <span className="spec-val">
                    {cpu.currentSpeedGhz ? `${cpu.currentSpeedGhz} GHz` : 'Unavailable'}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Utilization</span>
                  <span className="spec-val">{cpu.utilizationPct !== null ? `${cpu.utilizationPct}%` : 'N/A'}</span>
                </div>
              </div>
              <CircularTempGauge tempC={cpu.temperatureC} available={cpu.temperatureAvailable} size={88} />
            </div>

            <CpuSparkline data={cpuHistory} />
          </div>

          <div className="panel-card">
            <div className="panel-card-header">
              <h2 className="panel-card-title">System &amp; Firmware</h2>
              <span className="sample-badge">
                {telemetry.source === 'live' ? 'Live OS Read' : 'Sample Data'}
              </span>
            </div>
            <div className="spec-table">
              <div className="spec-row">
                <span className="spec-key">Operating System</span>
                <span className="spec-val">{staticInfo.osName} ({staticInfo.osArch})</span>
              </div>
              <div className="spec-row">
                <span className="spec-key">Motherboard</span>
                <span className="spec-val">{staticInfo.motherboard}</span>
              </div>
              <div className="spec-row">
                <span className="spec-key">BIOS / Firmware</span>
                <span className="spec-val">{staticInfo.biosVersion}</span>
              </div>
              <div className="spec-row">
                <span className="spec-key">Battery</span>
                <span className="spec-val">
                  {staticInfo.hasBattery ? `${staticInfo.batteryPercent ?? 'N/A'}%` : 'Desktop / AC Power'}
                </span>
              </div>
              <div className="spec-row">
                <span className="spec-key">Unsigned / Outdated Drivers</span>
                <span className="spec-val">{diagnostics.unsignedDriversCount}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {(activePage === 'mypc' || activePage === 'mypc-ram') && (
        <div className="panel-card">
          <div className="panel-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <RamIcon size={17} color="#10D48E" />
              <h2 className="panel-card-title">Memory (RAM) — {staticInfo.ramLabel}</h2>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {ram.usedGb} GB used / {ram.totalGb} GB total ({ram.availableGb} GB free)
            </span>
          </div>
          <UtilizationBar percent={ram.utilizationPct} />
          <div className="spec-table">
            {staticInfo.ramModules.length > 0 ? (
              staticInfo.ramModules.map((mod, idx) => (
                <div className="spec-row" key={idx}>
                  <span className="spec-key">DIMM Slot #{idx + 1}</span>
                  <span className="spec-val">
                    {mod.sizeGb ? `${mod.sizeGb} GB` : 'Unknown'} {mod.type || ''}{' '}
                    {mod.clockMhz ? `@ ${mod.clockMhz} MT/s` : ''}{' '}
                    {mod.manufacturer ? `(${mod.manufacturer})` : ''}
                  </span>
                </div>
              ))
            ) : (
              <div className="spec-row">
                <span className="spec-key">Physical DIMM Table</span>
                <span className="spec-val">SMBIOS module details unavailable in this environment</span>
              </div>
            )}
          </div>
        </div>
      )}

      {(activePage === 'mypc' || activePage === 'mypc-storage') && (
        <div className="panel-card">
          <div className="panel-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <StorageIcon size={17} color="#F59E0B" />
              <h2 className="panel-card-title">Storage &amp; Volumes</h2>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Primary Utilization: {storage.utilizationPct !== null ? `${storage.utilizationPct}%` : 'N/A'}
            </span>
          </div>
          <div className="spec-table">
            {storage.volumes.map((vol, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span>{vol.mount} ({vol.type})</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {vol.usedGb} GB / {vol.sizeGb} GB ({vol.usePct}%)
                  </span>
                </div>
                <UtilizationBar percent={vol.usePct} />
              </div>
            ))}
            {staticInfo.disks.map((d, i) => (
              <div className="spec-row" key={`disk-${i}`}>
                <span className="spec-key">{d.name} ({d.interfaceType})</span>
                <span className="spec-val">
                  SMART: {d.smartStatus} {d.temperatureC ? `• ${d.temperatureC}°C` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(activePage === 'mypc' || activePage === 'mypc-gpu') && (
        <div className="panel-card">
          <div className="panel-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <GpuIcon size={17} color="#57C3F8" />
              <h2 className="panel-card-title">Video Card — {staticInfo.gpuModel}</h2>
            </div>
            <CircularTempGauge tempC={gpu.temperatureC} available={gpu.temperatureAvailable} size={74} />
          </div>
          <div className="spec-table">
            <div className="spec-row">
              <span className="spec-key">Dedicated VRAM</span>
              <span className="spec-val">
                {staticInfo.gpuVramMb ? `${(staticInfo.gpuVramMb / 1024).toFixed(0)} GB (${staticInfo.gpuVramMb} MB)` : 'Unavailable'}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Driver Version</span>
              <span className="spec-val">{staticInfo.gpuDriverVersion || 'Unavailable'}</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">GPU Utilization</span>
              <span className="spec-val">
                {gpu.utilizationAvailable && gpu.utilizationPct !== null ? `${gpu.utilizationPct}%` : 'Sensor unavailable'}
              </span>
            </div>
          </div>
          <UtilizationBar percent={gpu.utilizationAvailable ? gpu.utilizationPct : 0} />
        </div>
      )}

      {(activePage === 'mypc' || activePage === 'mypc-network') && (
        <div className="panel-card">
          <div className="panel-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <NetworkIcon size={17} color="#A855F7" />
              <h2 className="panel-card-title">Network — {network.interfaceName}</h2>
            </div>
            <div style={{ display: 'flex', gap: 14, fontSize: 12 }}>
              <span>Up: {formatThroughput(network.txBytesPerSec)}</span>
              <span>Down: {formatThroughput(network.rxBytesPerSec)}</span>
            </div>
          </div>
          <NetworkWaveformChart points={networkHistory} height={96} />
          <div className="spec-table">
            <div className="spec-row">
              <span className="spec-key">Adapter Type</span>
              <span className="spec-val">{staticInfo.primaryNetType}</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Link Speed</span>
              <span className="spec-val">
                {staticInfo.primaryNetSpeedMbps ? `${staticInfo.primaryNetSpeedMbps} Mbps` : 'Unavailable'}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Connection Status</span>
              <span className="spec-val">{network.status}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
