import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
  className?: string;
}

export const GridFourIcon: React.FC<IconProps> = ({ size = 15, color = 'currentColor', className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="2" width="5" height="5" rx="1.4" stroke={color} strokeWidth="1.4" />
    <rect x="9" y="2" width="5" height="5" rx="1.4" stroke={color} strokeWidth="1.4" />
    <rect x="2" y="9" width="5" height="5" rx="1.4" stroke={color} strokeWidth="1.4" />
    <rect x="9" y="9" width="5" height="5" rx="1.4" stroke={color} strokeWidth="1.4" />
  </svg>
);

export const SlidersBarsIcon: React.FC<IconProps> = ({ size = 15, color = 'currentColor', className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M2.5 4.2H13.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M2.5 8H10.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M2.5 11.8H12" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="5.2" cy="4.2" r="1.1" fill={color} />
    <circle cx="11.8" cy="8" r="1.1" fill={color} />
    <circle cx="7.4" cy="11.8" r="1.1" fill={color} />
  </svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ size = 13, color = 'currentColor', className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M6 3.5L10.5 8L6 12.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ size = 13, color = 'currentColor', className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M3.5 6L8 10.5L12.5 6" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronUpIcon: React.FC<IconProps> = ({ size = 13, color = 'currentColor', className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path d="M3.5 10L8 5.5L12.5 10" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ArrowUpSmallIcon: React.FC<IconProps> = ({ size = 10, color = 'currentColor', className }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="none" className={className} aria-hidden="true">
    <path d="M6 9.5V2.5M6 2.5L3 5.5M6 2.5L9 5.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ArrowDownSmallIcon: React.FC<IconProps> = ({ size = 10, color = 'currentColor', className }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="none" className={className} aria-hidden="true">
    <path d="M6 2.5V9.5M6 9.5L3 6.5M6 9.5L9 6.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ThemeSwatchIcon: React.FC<{ primary?: string; secondary?: string; size?: number }> = ({
  primary = '#10D48E',
  secondary = '#1A2421',
  size = 14,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" fill={secondary} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
    <path d="M12.6 3.4A6.5 6.5 0 0 1 3.4 12.6L12.6 3.4Z" fill={primary} />
  </svg>
);

export const UserAvatarSvg: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ds-avatar-bg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F4C7B8" />
        <stop offset="100%" stopColor="#D99B88" />
      </linearGradient>
    </defs>
    <circle cx="18" cy="18" r="18" fill="url(#ds-avatar-bg)" />
    <circle cx="18" cy="14" r="5.6" fill="#4B2E2B" />
    <path d="M12.5 13.5C12.5 9.8 14.9 7.8 18 7.8C21.1 7.8 23.5 9.8 23.5 13.5" fill="#2A1D1B" />
    <path d="M8.5 31.2C10.2 25.4 13.8 23 18 23C22.2 23 25.8 25.4 27.5 31.2" fill="#232B38" />
    <circle cx="18" cy="15" r="4.2" fill="#E8B4A0" />
    <path d="M14.2 16.5C14.8 18.8 16.3 19.8 18 19.8C19.7 19.8 21.2 18.8 21.8 16.5" fill="#3B2320" opacity="0.7" />
  </svg>
);

export const ProcessorIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <rect x="4.5" y="4.5" width="9" height="9" rx="1.8" stroke={color} strokeWidth="1.4" />
    <rect x="7" y="7" width="4" height="4" rx="0.8" stroke={color} strokeWidth="1.2" />
    <path d="M6.8 2V4.5M11.2 2V4.5M6.8 13.5V16M11.2 13.5V16M2 6.8H4.5M2 11.2H4.5M13.5 6.8H16M13.5 11.2H16" stroke={color} strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const RamIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <rect x="2" y="5" width="14" height="6.5" rx="1.4" stroke={color} strokeWidth="1.4" />
    <path d="M5 11.5V14M8 11.5V14M10.5 11.5V14M13 11.5V14" stroke={color} strokeWidth="1.3" strokeLinecap="round" />
    <rect x="4.5" y="7" width="2" height="2.5" rx="0.4" fill={color} />
    <rect x="8" y="7" width="2" height="2.5" rx="0.4" fill={color} />
    <rect x="11.5" y="7" width="2" height="2.5" rx="0.4" fill={color} />
  </svg>
);

export const StorageIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <rect x="3" y="3" width="12" height="12" rx="2" stroke={color} strokeWidth="1.4" />
    <path d="M3 10.5H15" stroke={color} strokeWidth="1.3" />
    <circle cx="12" cy="12.8" r="0.9" fill={color} />
  </svg>
);

export const GpuIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <rect x="2.2" y="4.5" width="13.6" height="8" rx="1.6" stroke={color} strokeWidth="1.4" />
    <circle cx="7" cy="8.5" r="2" stroke={color} strokeWidth="1.3" />
    <circle cx="12.2" cy="8.5" r="1.4" stroke={color} strokeWidth="1.2" />
    <path d="M5 12.5V14.5M9 12.5V14.5" stroke={color} strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const NetworkIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path d="M2.5 7.5C6.1 4.2 11.9 4.2 15.5 7.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M5 10.2C7.2 8.1 10.8 8.1 13 10.2" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="9" cy="13.2" r="1.2" fill={color} />
  </svg>
);

export const ShieldCheckIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path d="M9 2.2L14.5 4.4V8.8C14.5 12.1 12.1 14.8 9 15.8C5.9 14.8 3.5 12.1 3.5 8.8V4.4L9 2.2Z" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M6.5 9.1L8.2 10.8L11.7 7.3" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ActivityPulseIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path d="M2 9.5H5L7 4.5L10.5 13.5L12.8 9.5H16" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SparkBoltIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path d="M10 2L4.2 10H9L8 16L13.8 8H9L10 2Z" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

export const HeadsetSupportIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path d="M3.5 9.5V8.5C3.5 5.46 5.96 3 9 3C12.04 3 14.5 5.46 14.5 8.5V9.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    <rect x="2.5" y="9" width="2.6" height="4.2" rx="1.2" stroke={color} strokeWidth="1.3" />
    <rect x="12.9" y="9" width="2.6" height="4.2" rx="1.2" stroke={color} strokeWidth="1.3" />
    <path d="M14.2 13.2C14.2 14.5 12.6 15.2 10.2 15.2" stroke={color} strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const SettingsGearIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <circle cx="9" cy="9" r="2.4" stroke={color} strokeWidth="1.4" />
    <path
      d="M9 2.5V4M9 14V15.5M2.5 9H4M14 9H15.5M4.4 4.4L5.5 5.5M12.5 12.5L13.6 13.6M13.6 4.4L12.5 5.5M5.5 12.5L4.4 13.6"
      stroke={color}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Twisted concentric square wireframe pattern for the Welcome Back card.
 */
export const WelcomeSpiralSvg: React.FC = () => {
  const layers = 26;
  const cx = 160;
  const cy = 155;
  const baseSize = 230;
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 320 310"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="welcome-spiral-fade" cx="55%" cy="48%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="70%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <mask id="welcome-spiral-mask">
          <rect width="320" height="310" fill="url(#welcome-spiral-fade)" />
        </mask>
      </defs>
      <g mask="url(#welcome-spiral-mask)">
        {Array.from({ length: layers }).map((_, i) => {
          const scale = 1 - i * 0.032;
          const size = baseSize * scale;
          const half = size / 2;
          const angle = i * 3.4;
          const opacity = 0.08 + (i / layers) * 0.28;
          return (
            <rect
              key={i}
              x={cx - half}
              y={cy - half}
              width={size}
              height={size}
              stroke="#7C4DFF"
              strokeWidth="0.75"
              strokeOpacity={opacity}
              transform={`rotate(${angle} ${cx} ${cy})`}
            />
          );
        })}
      </g>
    </svg>
  );
};

/**
 * Dotted wave mesh patterns for Performance Analyzer, Optimization, Health Center, and 24/7 Support cards.
 */
export const DottedWaveSvg: React.FC<{ variant: 'blue' | 'amber' | 'gold' | 'purple' }> = ({ variant }) => {
  const palette = {
    blue: '#4F7CFF',
    amber: '#D98A4E',
    gold: '#E2A93B',
    purple: '#8B5CF6',
  }[variant];

  const rows = 9;
  const cols = 22;
  const dots: Array<{ x: number; y: number; r: number; o: number }> = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const nx = c / (cols - 1);
      const ny = r / (rows - 1);
      const waveOffset =
        variant === 'blue'
          ? Math.sin(nx * 4.2 + ny * 1.8) * 18
          : variant === 'amber'
            ? Math.cos(nx * 3.8 - ny * 2.1) * 20
            : variant === 'gold'
              ? Math.sin(nx * 3.4 + ny * 2.6) * 16
              : Math.cos(nx * 4.0 + ny * 1.4) * 17;

      const x = 18 + nx * 215;
      const y = 20 + ny * 98 + waveOffset;
      const fadeX = Math.pow(nx, 0.85);
      const o = Math.max(0.05, Math.min(0.45, fadeX * (0.42 - Math.abs(ny - 0.5) * 0.25)));
      dots.push({ x, y, r: 1.05, o });
    }
  }

  return (
    <svg width="100%" height="100%" viewBox="0 0 240 140" fill="none" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      {dots.map((d, idx) => (
        <circle key={idx} cx={d.x} cy={d.y} r={d.r} fill={palette} fillOpacity={d.o} />
      ))}
    </svg>
  );
};
