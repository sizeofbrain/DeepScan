import React from 'react';
import { NetworkPoint } from '../../types/deepscan';

export const StatusDot: React.FC<{ tone?: 'optimal' | 'warning' | 'danger' | 'muted' }> = ({ tone = 'optimal' }) => (
  <span className={`status-dot ${tone}`} aria-hidden="true" />
);

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    className={`toggle-switch ${checked ? 'on' : ''}`}
    onClick={() => onChange(!checked)}
  >
    <span className="toggle-thumb" />
  </button>
);

export const CircularTempGauge: React.FC<{
  tempC: number | null;
  available: boolean;
  size?: number;
}> = ({ tempC, available, size = 84 }) => {
  const strokeWidth = 6.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Map 0-100°C to arc fill
  const normalized = available && tempC !== null ? Math.min(1, Math.max(0.08, tempC / 95)) : 0;
  const dashOffset = circumference * (1 - normalized);

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent-cyan-track)"
          strokeWidth={strokeWidth}
        />
        {available && tempC !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--accent-cyan)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 750ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        )}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          lineHeight: 1.08,
        }}
      >
        <span
          style={{
            fontSize: size >= 80 ? '18px' : '15px',
            fontWeight: 700,
            color: '#ffffff',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {available && tempC !== null ? `${tempC}°` : 'N/A'}
        </span>
        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', marginTop: 1 }}>
          {available && tempC !== null ? 'Celsius' : 'No Sensor'}
        </span>
      </div>
    </div>
  );
};

export const UtilizationBar: React.FC<{ percent: number | null }> = ({ percent }) => {
  const clamped = percent === null ? 0 : Math.min(100, Math.max(0, percent));
  return (
    <div className="util-bar-track" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
      <div className="util-bar-fill" style={{ width: `${clamped}%` }} />
    </div>
  );
};

export const NetworkWaveformChart: React.FC<{
  points: NetworkPoint[];
  height?: number;
}> = ({ points, height = 64 }) => {
  const width = 420;
  const padTop = 6;
  const padBottom = 2;

  const safePoints = points.length >= 2 ? points : [
    { ts: 0, rxKbps: 10, txKbps: 20 },
    { ts: 1, rxKbps: 15, txKbps: 30 },
  ];

  const values = safePoints.map((p) => p.rxKbps + p.txKbps);
  const maxVal = Math.max(100, ...values) * 1.12;

  const coords = values.map((val, idx) => {
    const x = (idx / (values.length - 1)) * width;
    const y = padTop + (1 - Math.min(1, val / maxVal)) * (height - padTop - padBottom);
    return { x, y };
  });

  // Smooth quadratic / midpoint curve for soothing visual motion
  let linePath = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const midX = ((prev.x + curr.x) / 2).toFixed(2);
    const midY = ((prev.y + curr.y) / 2).toFixed(2);
    linePath += ` Q ${prev.x.toFixed(2)} ${prev.y.toFixed(2)}, ${midX} ${midY}`;
  }
  const last = coords[coords.length - 1];
  linePath += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      style={{ display: 'block', overflow: 'visible' }}
      aria-label="Network throughput waveform"
    >
      <defs>
        <linearGradient id="ds-net-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9333EA" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#7E22CE" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#7E22CE" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#ds-net-area)" style={{ transition: 'd 450ms ease' }} />
      <path
        d={linePath}
        fill="none"
        stroke="#A855F7"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transition: 'd 450ms ease' }}
      />
    </svg>
  );
};

export const TooltipHost: React.FC<{
  enabled: boolean;
  text: string;
  children: React.ReactNode;
}> = ({ enabled, text, children }) => {
  if (!enabled) return <>{children}</>;
  return (
    <div className="tooltip-host" style={{ display: 'contents' }}>
      {children}
      <div className="tooltip-bubble">{text}</div>
    </div>
  );
};
