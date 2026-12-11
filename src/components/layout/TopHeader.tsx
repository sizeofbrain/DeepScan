import React from 'react';
import { NavPageId, TelemetrySnapshot } from '../../types/deepscan';
import { UserAvatarSvg } from '../icons/SvgIcons';
import { ToggleSwitch } from '../common/Primitives';

interface TopHeaderProps {
  activePage: NavPageId;
  telemetry: TelemetrySnapshot;
  tooltipMode: boolean;
  onToggleTooltipMode: (next: boolean) => void;
  onNavigate: (page: NavPageId) => void;
}

const PAGE_TITLES: Record<NavPageId, string> = {
  home: 'Home',
  mypc: 'My PC',
  'mypc-processor': 'Processor',
  'mypc-ram': 'Memory (RAM)',
  'mypc-storage': 'Storage',
  'mypc-gpu': 'Video Card',
  'mypc-network': 'Network',
  'hardware-explorer': 'Hardware',
  devices: 'Devices',
  diagnostics: 'Diagnostics',
  'stress-tests': 'Stress Tests',
  'storage-health': 'Storage Health',
  processes: 'Processes',
  sensors: 'Sensors',
  'driver-intelligence': 'Driver Intelligence',
  'kernel-system': 'Kernel & System',
  'digital-components': 'Digital Components',
  'network-analyzer': 'Network Analyzer',
  'root-cause': 'Root Cause Analysis',
  'failure-prediction': 'Failure Prediction',
  'repair-center': 'Repair Center',
  'benchmark-lab': 'Benchmark Lab',
  'system-changes': 'System Changes',
  'security-center': 'Security Center',
  reports: 'Reports',
  optimize: 'Optimize',
  'optimize-debloat': 'Debloat',
  'optimize-network': 'Network Optimization',
  'optimize-ram': 'RAM Optimization',
  'optimize-tools': 'System Tools',
  'performance-analyzer': 'Performance Analyzer',
  'health-center': 'Health Center',
  support: '24/7 Support',
  settings: 'All Settings',
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activePage,
  telemetry,
  tooltipMode,
  onToggleTooltipMode,
  onNavigate,
}) => {
  const pcSubtitle =
    telemetry.source === 'live' && telemetry.staticInfo.hostname
      ? telemetry.staticInfo.hostname
      : 'PC Name';

  const displayName =
    telemetry.source === 'live' && telemetry.staticInfo.username
      ? telemetry.staticInfo.username
      : 'Andrew Smith';

  const displayEmail =
    telemetry.source === 'live'
      ? `${telemetry.staticInfo.username.toLowerCase()}@local`
      : 'andrew@gmail.com';

  return (
    <header className="top-header">
      <div className="header-titles">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="header-subtitle">{pcSubtitle}</span>
          {telemetry.source === 'sample' && (
            <span className="sample-badge" title="Browser preview mode uses labeled sample telemetry">
              Sample Data
            </span>
          )}
        </div>
        <h1 className="header-title">{PAGE_TITLES[activePage]}</h1>
      </div>

      <div className="header-right">
        <div className="tooltip-mode-box">
          <div className="tooltip-mode-text">
            <span className="tooltip-mode-title">Tooltip Mode</span>
            <span className="tooltip-mode-desc">Turn it on, if you don&apos;t understand how something work</span>
          </div>
          <ToggleSwitch
            checked={tooltipMode}
            onChange={onToggleTooltipMode}
            ariaLabel="Toggle Tooltip Mode"
          />
        </div>

        <button
          type="button"
          className="user-pill"
          onClick={() => onNavigate('settings')}
          title="Open account and platform settings"
        >
          <UserAvatarSvg size={34} />
          <div className="user-meta">
            <span className="user-email">{displayEmail}</span>
            <span className="user-name">{displayName}</span>
          </div>
        </button>
      </div>
    </header>
  );
};
