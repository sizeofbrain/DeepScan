export type NavPageId =
  | 'home'
  | 'mypc'
  | 'mypc-processor'
  | 'mypc-ram'
  | 'mypc-storage'
  | 'mypc-gpu'
  | 'mypc-network'
  | 'hardware-explorer'
  | 'devices'
  | 'sensors'
  | 'diagnostics'
  | 'stress-tests'
  | 'storage-health'
  | 'processes'
  | 'driver-intelligence'
  | 'kernel-system'
  | 'digital-components'
  | 'network-analyzer'
  | 'root-cause'
  | 'failure-prediction'
  | 'repair-center'
  | 'benchmark-lab'
  | 'system-changes'
  | 'security-center'
  | 'reports'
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

export type AvailabilityState =
  | 'available'
  | 'unavailable'
  | 'unsupported'
  | 'inaccessible'
  | 'unknown'
  | 'not_applicable';

export interface AppSettings {
  tooltipMode: boolean;
  appNotifications: boolean;
  autoInstallUpdates: boolean;
  defaultToMyPc: boolean;
  realTimeMonitoring: boolean;
  performanceLogs: boolean;
  theme: ThemeId;
  pollIntervalMs: number;
  retentionDays: number;
}

export interface DiscoveredEntity {
  instanceId: string;
  name: string;
  manufacturer: string | null;
  model: string | null;
  vendorId: string | null;
  deviceId: string | null;
  hardwareIds: string[];
  compatibleIds: string[];
  deviceClass: string;
  subclass: string | null;
  revision: string | null;
  driverName: string | null;
  driverVersion: string | null;
  firmwareVersion: string | null;
  status: string;
  connectionType: string | null;
  parentId: string | null;
  childIds: string[];
  relatedIds: string[];
  detectionMethod: string;
  dataSource: string;
  timestamp: number;
  availability: AvailabilityState;
  confidence: number;
  limitations: string | null;
}

export interface SensorRecord {
  sensorId: string;
  name: string;
  component: string;
  measurementType: 'temperature' | 'utilization' | 'frequency' | 'fan' | 'voltage' | 'power' | 'throughput';
  unit: string;
  currentVal: number | null;
  minVal: number | null;
  maxVal: number | null;
  avgVal: number | null;
  sampleCount: number;
  samplingIntervalMs: number;
  availability: AvailabilityState;
  dataSource: string;
  confidence: number;
  updatedAt: number;
}

export interface DriverRecord {
  id: string;
  deviceName: string;
  provider: string | null;
  version: string | null;
  driverDate: string | null;
  infName: string | null;
  hardwareId: string | null;
  deviceClass: string | null;
  isSigned: boolean | null;
  status: string;
  serviceName: string | null;
  errorCode: number | null;
  source: string;
}

export interface SystemEventRecord {
  id: string;
  ts: number;
  provider: string;
  eventId: number | null;
  severity: 'critical' | 'error' | 'warning' | 'information';
  component: string;
  summary: string;
  interpretation: string;
  rawRef: string;
  diagnosticRelevance: string;
  source: string;
}

export interface RootCauseHypothesis {
  id: string;
  title: string;
  component: string;
  confidence: number;
  supportingEvidence: string[];
  contradictingEvidence: string[];
  missingInformation: string[];
  alternativeExplanations: string[];
  nextDiagnosticTest: string;
}

export interface PredictionRecord {
  predictionId: string;
  component: string;
  observedTrend: string;
  periodLabel: string;
  confidence: number;
  severity: 'info' | 'warning' | 'elevated';
  supportingEvidence: string[];
  limitations: string;
  recommendedAction: string;
}

export interface DiagnosticFinding {
  findingId: string;
  component: string;
  severity: 'info' | 'warning' | 'critical';
  confidence: number;
  title: string;
  evidence: string[];
  recommendation: string;
}

export interface ScanReport {
  scanId: string;
  depth: 'quick' | 'standard' | 'deep' | 'custom';
  startedAt: number;
  completedAt: number;
  checked: string[];
  unchecked: string[];
  unavailable: string[];
  findings: DiagnosticFinding[];
  source: 'live' | 'sample';
}

export interface RepairOperationSpec {
  id: string;
  title: string;
  category: string;
  issueExplained: string;
  proposedRepair: string;
  commandPreview: string;
  risks: string;
  prerequisites: string[];
  requiresElevation: boolean;
  supportedPlatforms: string[];
}

export interface RepairTransaction {
  txId: string;
  operationId: string;
  title: string;
  status:
    | 'successful'
    | 'partially_successful'
    | 'failed'
    | 'not_applicable'
    | 'requires_restart'
    | 'requires_elevation'
    | 'verification_unavailable';
  output: string;
  verificationResult: string;
  createdAt: number;
}

export interface BenchmarkResult {
  benchId: string;
  category: 'cpu-single' | 'cpu-multi' | 'memory' | 'storage-seq' | 'network-latency';
  metricName: string;
  value: number;
  unit: string;
  methodology: string;
  conditions: Record<string, string | number | boolean | null>;
  createdAt: number;
}

export interface NetworkDiagReport {
  timestamp: number;
  adapters: Array<{
    name: string;
    type: string;
    operstate: string;
    ip4: string | null;
    ip6: string | null;
    mac: string | null;
    speedMbps: number | null;
    dhcp: boolean | null;
  }>;
  dnsCheck: {
    target: string;
    resolved: boolean;
    latencyMs: number | null;
    addresses: string[];
    error: string | null;
  };
  gatewayCheck: {
    gatewayIp: string | null;
    reachable: boolean | null;
    latencyMs: number | null;
    note: string;
  };
  diagnosis: string;
}

export interface SecurityPostureReport {
  timestamp: number;
  platform: string;
  source: 'live' | 'sample';
  checks: Array<{
    id: string;
    name: string;
    status: 'ok' | 'warning' | 'unavailable';
    detail: string;
    availability: AvailabilityState;
    guidanceUrl?: string;
  }>;
}

export interface SystemChangeRecord {
  changeId: string;
  ts: number;
  category: 'hardware' | 'driver' | 'os-update' | 'service' | 'config';
  entity: string;
  beforeVal: string | null;
  afterVal: string | null;
  severity: 'info' | 'notable';
}

export interface DigitalInventory {
  timestamp: number;
  source: 'live' | 'sample';
  os: {
    distro: string;
    release: string;
    build: string;
    arch: string;
    uptimeSec: number;
    hypervisor: string | null;
    secureBoot: AvailabilityState | boolean;
    tpm: string;
  };
  services: Array<{
    name: string;
    displayName: string;
    state: string;
    startMode: string;
    executablePath: string | null;
  }>;
  processes: Array<{
    pid: number;
    parentPid: number;
    name: string;
    cpuPct: number;
    memMb: number;
    state: string;
    path: string | null;
  }>;
  startupItems: Array<{
    name: string;
    command: string;
    location: string;
  }>;
  installedApps: Array<{
    name: string;
    version: string;
    publisher: string | null;
  }>;
  runtimes: Array<{
    name: string;
    version: string | null;
    available: boolean;
  }>;
  limitations: string[];
}

export interface DeepDiscoveryBundle {
  timestamp: number;
  source: 'live' | 'sample';
  entities: DiscoveredEntity[];
  sensors: SensorRecord[];
  drivers: DriverRecord[];
  events: SystemEventRecord[];
  digital: DigitalInventory;
  limitations: string[];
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
      getDeepDiscovery?: () => Promise<DeepDiscoveryBundle>;
      runDiagnosticScan?: (depth: ScanReport['depth']) => Promise<ScanReport>;
      analyzeRootCauses?: () => Promise<RootCauseHypothesis[]>;
      getPredictions?: () => Promise<PredictionRecord[]>;
      getRepairCatalog?: () => Promise<RepairOperationSpec[]>;
      executeRepair?: (operationId: string, confirmed: boolean) => Promise<RepairTransaction>;
      getRepairHistory?: () => Promise<RepairTransaction[]>;
      runNetworkDiagnostics?: () => Promise<NetworkDiagReport>;
      getSecurityPosture?: () => Promise<SecurityPostureReport>;
      runBenchmark?: (category: BenchmarkResult['category']) => Promise<BenchmarkResult>;
      runStressTest?: (category: 'cpu' | 'memory' | 'storage-read', durationSec: number) => Promise<BenchmarkResult>;
      getBenchmarkHistory?: () => Promise<BenchmarkResult[]>;
      getSystemChanges?: () => Promise<SystemChangeRecord[]>;
      getDbStats?: () => Promise<{ schemaVersion: number; dbPath: string; counts: Record<string, number> }>;
      exportReport?: (format: 'json' | 'html' | 'csv', redactSensitive: boolean) => Promise<{
        ok: boolean;
        canceled?: boolean;
        filePath?: string;
      }>;
    };
  }
}
