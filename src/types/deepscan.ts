export type NavPageId =
  | 'home'
  | 'mypc'
  | 'mypc-processor'
  | 'mypc-ram'
  | 'mypc-storage'
  | 'mypc-gpu'
  | 'mypc-network'
  | 'optimize'
  | 'optimize-debloat'
  | 'optimize-network'
  | 'optimize-ram'
  | 'optimize-tools'
  | 'performance-analyzer'
  | 'health-center'
  | 'support'
  | 'settings';

export type ThemeId = 'neos-noir' | 'obsidian-cyan' | 'deep-emerald';

export interface AppSettings {
  tooltipMode: boolean;
  appNotifications: boolean;
  autoInstallUpdates: boolean;
  defaultToMyPc: boolean;
  realTimeMonitoring: boolean;
  performanceLogs: boolean;
  theme: ThemeId;
  pollIntervalMs: number;
}

export interface TelemetrySnapshot {
  timestamp: number;
  source: 'live' | 'sample';
  staticInfo: {
    hostname: string;
    username: string;
    platform: string;
    osName: string;
    osArch: string;
    cpuModel: string;
    cpuCores: number;
    cpuThreads: number;
    cpuBaseSpeedGhz: number | null;
    ramLabel: string;
    ramModules: Array<{
      sizeGb: number | null;
      type: string | null;
      clockMhz: number | null;
      manufacturer: string | null;
    }>;
    disks: Array<{
      name: string;
      type: string;
      interfaceType: string;
      sizeBytes: number;
      smartStatus: string;
      temperatureC: number | null;
    }>;
    primaryDiskLabel: string;
    gpuModel: string;
    gpuVramMb: number | null;
    gpuDriverVersion: string | null;
    motherboard: string;
    biosVersion: string;
    primaryNetName: string;
    primaryNetType: string;
    primaryNetSpeedMbps: number | null;
    hasBattery: boolean;
    batteryPercent: number | null;
    batteryCycleCount: number | null;
  };
  cpu: {
    utilizationPct: number | null;
    temperatureC: number | null;
    temperatureAvailable: boolean;
    currentSpeedGhz: number | null;
    status: string;
  };
  ram: {
    utilizationPct: number | null;
    usedGb: number;
    totalGb: number;
    availableGb: number;
    status: string;
  };
  storage: {
    utilizationPct: number | null;
    volumes: Array<{
      mount: string;
      type: string;
      sizeGb: number;
      usedGb: number;
      usePct: number;
    }>;
    status: string;
  };
  gpu: {
    utilizationPct: number | null;
    utilizationAvailable: boolean;
    temperatureC: number | null;
    temperatureAvailable: boolean;
    status: string;
  };
  network: {
    connected: boolean;
    interfaceName: string;
    rxBytesPerSec: number;
    txBytesPerSec: number;
    status: string;
  };
  diagnostics: {
    recentCrashesCount: number;
    unsignedDriversCount: number;
    driverUpdateNeeded: boolean;
  };
}

export interface NetworkPoint {
  ts: number;
  rxKbps: number;
  txKbps: number;
}

export interface PerformanceLogEntry {
  id: string;
  timestamp: number;
  cpuPct: number | null;
  ramPct: number | null;
  gpuPct: number | null;
  rxKbps: number;
  note: string;
}

declare global {
  interface Window {
    deepScanAPI?: {
      isElectron: boolean;
      platform: string;
      getTelemetry: () => Promise<TelemetrySnapshot>;
      getSettings: () => Promise<Partial<AppSettings> | null>;
      saveSettings: (settings: AppSettings) => Promise<boolean>;
      runOptimization: (action: string) => Promise<{
        ok: boolean;
        action: string;
        unsupported?: boolean;
        message: string;
      }>;
      exportDiagnostics: (payload: unknown) => Promise<{
        ok: boolean;
        canceled?: boolean;
        filePath?: string;
      }>;
    };
  }
}
