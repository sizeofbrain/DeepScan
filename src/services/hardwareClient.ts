import { AppSettings, NetworkPoint, TelemetrySnapshot } from '../types/deepscan';

export const DEFAULT_SETTINGS: AppSettings = {
  tooltipMode: false,
  appNotifications: true,
  autoInstallUpdates: false,
  defaultToMyPc: false,
  realTimeMonitoring: true,
  performanceLogs: true,
  theme: 'neos-noir',
  pollIntervalMs: 1800,
};

const SETTINGS_STORAGE_KEY = 'deepscan.settings.v1';

export async function loadPersistedSettings(): Promise<AppSettings> {
  try {
    if (window.deepScanAPI?.getSettings) {
      const stored = await window.deepScanAPI.getSettings();
      if (stored) {
        return { ...DEFAULT_SETTINGS, ...stored };
      }
    }
  } catch {
    // fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage errors
  }

  return DEFAULT_SETTINGS;
}

export async function persistSettings(settings: AppSettings): Promise<void> {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
  try {
    if (window.deepScanAPI?.saveSettings) {
      await window.deepScanAPI.saveSettings(settings);
    }
  } catch {
    // ignore
  }
}

let sampleTick = 0;

export function createSampleTelemetry(prev?: TelemetrySnapshot | null): TelemetrySnapshot {
  sampleTick += 1;
  const wave = Math.sin(sampleTick * 0.45);
  const wave2 = Math.cos(sampleTick * 0.3);

  const cpuPct = prev?.cpu.utilizationPct != null
    ? Math.min(96, Math.max(12, Math.round(prev.cpu.utilizationPct + wave * 3)))
    : 87;

  const gpuPct = prev?.gpu.utilizationPct != null
    ? Math.min(95, Math.max(8, Math.round(prev.gpu.utilizationPct + wave2 * 2)))
    : 24;

  const cpuTemp = 48 + Math.round(wave * 1.4);
  const gpuTemp = 21 + Math.round(wave2 * 1.1);

  return {
    timestamp: Date.now(),
    source: 'sample',
    staticInfo: {
      hostname: 'PC Name',
      username: 'Andrew',
      platform: 'win32',
      osName: 'Windows 11 Pro (Sample)',
      osArch: 'x64',
      cpuModel: 'AMD Ryzen 9 7950X3D',
      cpuCores: 16,
      cpuThreads: 32,
      cpuBaseSpeedGhz: 4.2,
      ramLabel: '64 GB DDR5-6000',
      ramModules: [
        { sizeGb: 32, type: 'DDR5', clockMhz: 6000, manufacturer: 'Corsair' },
        { sizeGb: 32, type: 'DDR5', clockMhz: 6000, manufacturer: 'Corsair' },
      ],
      disks: [
        {
          name: 'Samsung 980 EVO PRO 2TB',
          type: 'NVMe',
          interfaceType: 'PCIe 4.0',
          sizeBytes: 2000398934016,
          smartStatus: 'Ok',
          temperatureC: 37,
        },
      ],
      primaryDiskLabel: '2TB 980 EVO PRO',
      gpuModel: 'NVIDIA RTX 4080',
      gpuVramMb: 16384,
      gpuDriverVersion: '566.14',
      motherboard: 'ASUS ROG CROSSHAIR X670E',
      biosVersion: 'American Megatrends 2403',
      primaryNetName: 'Network name',
      primaryNetType: 'Ethernet',
      primaryNetSpeedMbps: 2500,
      hasBattery: false,
      batteryPercent: null,
      batteryCycleCount: null,
    },
    cpu: {
      utilizationPct: cpuPct,
      temperatureC: cpuTemp,
      temperatureAvailable: true,
      currentSpeedGhz: 4.95,
      status: 'Optimal',
    },
    ram: {
      utilizationPct: 87,
      usedGb: 55.7,
      totalGb: 64,
      availableGb: 8.3,
      status: 'Optimal',
    },
    storage: {
      utilizationPct: 87,
      volumes: [
        { mount: 'C:', type: 'NTFS', sizeGb: 1862, usedGb: 1620, usePct: 87 },
      ],
      status: 'Optimal',
    },
    gpu: {
      utilizationPct: gpuPct,
      utilizationAvailable: true,
      temperatureC: gpuTemp,
      temperatureAvailable: true,
      status: 'Optimal',
    },
    network: {
      connected: true,
      interfaceName: 'Network name',
      rxBytesPerSec: 24 * 1024 + Math.max(0, Math.round(wave * 6 * 1024)),
      txBytesPerSec: 6 * 1024 * 1024 + Math.max(0, Math.round(wave2 * 450 * 1024)),
      status: 'Connected',
    },
    diagnostics: {
      recentCrashesCount: 0,
      unsignedDriversCount: 1,
      driverUpdateNeeded: true,
    },
  };
}

export async function fetchTelemetry(prev?: TelemetrySnapshot | null): Promise<TelemetrySnapshot> {
  if (window.deepScanAPI?.getTelemetry) {
    try {
      return await window.deepScanAPI.getTelemetry();
    } catch {
      return createSampleTelemetry(prev);
    }
  }
  return createSampleTelemetry(prev);
}

export function formatThroughput(bytesPerSec: number): string {
  if (!bytesPerSec || bytesPerSec <= 0) return '0 B/s';
  if (bytesPerSec >= 1024 * 1024) {
    const mb = bytesPerSec / (1024 * 1024);
    return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1).replace(/\.0$/, '')} MB/s`;
  }
  if (bytesPerSec >= 1024) {
    return `${Math.round(bytesPerSec / 1024)} KB/s`;
  }
  return `${Math.round(bytesPerSec)} B/s`;
}

export function createInitialNetworkHistory(): NetworkPoint[] {
  const now = Date.now();
  // Smooth organic baseline shape matching reference network graph
  const shape = [
    18, 22, 16, 26, 20, 38, 62, 54, 42, 46, 74, 68, 62, 70, 56, 48, 64, 58, 62, 65, 55, 42, 34, 44, 30, 42,
  ];
  return shape.map((val, i) => ({
    ts: now - (shape.length - i) * 1800,
    rxKbps: val * 12,
    txKbps: val * 85,
  }));
}
