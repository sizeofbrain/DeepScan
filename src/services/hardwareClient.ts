import {
  AppSettings,
  BenchmarkResult,
  DeepDiscoveryBundle,
  NetworkDiagReport,
  NetworkPoint,
  PredictionRecord,
  RepairOperationSpec,
  RepairTransaction,
  RootCauseHypothesis,
  ScanReport,
  SecurityPostureReport,
  SystemChangeRecord,
  TelemetrySnapshot,
} from '../types/deepscan';

export const DEFAULT_SETTINGS: AppSettings = {
  tooltipMode: false,
  appNotifications: true,
  autoInstallUpdates: false,
  defaultToMyPc: false,
  realTimeMonitoring: true,
  performanceLogs: true,
  theme: 'neos-noir',
  pollIntervalMs: 2200,
  retentionDays: 7,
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

export function createDetectingTelemetry(errorMessage?: string): TelemetrySnapshot {
  const statusLabel = errorMessage ? `Unavailable (${errorMessage})` : 'Detecting...';
  return {
    timestamp: Date.now(),
    source: 'live',
    staticInfo: {
      hostname: 'PC Name',
      username: 'User',
      platform: window.deepScanAPI?.platform || 'win32',
      osName: statusLabel,
      osArch: 'x64',
      cpuModel: statusLabel,
      cpuCores: 0,
      cpuThreads: 0,
      cpuBaseSpeedGhz: null,
      ramLabel: statusLabel,
      ramModules: [],
      disks: [],
      primaryDiskLabel: statusLabel,
      gpuModel: statusLabel,
      gpuVramMb: null,
      gpuDriverVersion: null,
      motherboard: statusLabel,
      biosVersion: statusLabel,
      primaryNetName: statusLabel,
      primaryNetType: 'Unknown',
      primaryNetSpeedMbps: null,
      hasBattery: false,
      batteryPercent: null,
      batteryCycleCount: null,
    },
    cpu: {
      utilizationPct: null,
      temperatureC: null,
      temperatureAvailable: false,
      currentSpeedGhz: null,
      status: errorMessage ? 'Unavailable' : 'Scanning',
    },
    ram: {
      utilizationPct: null,
      usedGb: 0,
      totalGb: 0,
      availableGb: 0,
      status: errorMessage ? 'Unavailable' : 'Scanning',
    },
    storage: {
      utilizationPct: null,
      volumes: [],
      status: errorMessage ? 'Unavailable' : 'Scanning',
    },
    gpu: {
      utilizationPct: null,
      utilizationAvailable: false,
      temperatureC: null,
      temperatureAvailable: false,
      status: errorMessage ? 'Unavailable' : 'Scanning',
    },
    network: {
      connected: false,
      interfaceName: statusLabel,
      rxBytesPerSec: 0,
      txBytesPerSec: 0,
      status: errorMessage ? 'Unavailable' : 'Checking',
    },
    diagnostics: {
      recentCrashesCount: 0,
      unsignedDriversCount: 0,
      driverUpdateNeeded: false,
    },
  };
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
      volumes: [{ mount: 'C:', type: 'NTFS', sizeGb: 1862, usedGb: 1620, usePct: 87 }],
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
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'IPC telemetry error';
      return createDetectingTelemetry(msg);
    }
  }
  return createSampleTelemetry(prev);
}

export async function fetchDeepDiscovery(telemetry: TelemetrySnapshot): Promise<DeepDiscoveryBundle> {
  if (window.deepScanAPI?.getDeepDiscovery) {
    try {
      return await window.deepScanAPI.getDeepDiscovery();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Discovery IPC failed';
      return {
        timestamp: Date.now(),
        source: 'live',
        entities: [],
        sensors: [],
        drivers: [],
        events: [],
        digital: {
          timestamp: Date.now(),
          source: 'live',
          os: {
            distro: telemetry.staticInfo.osName,
            release: '',
            build: '',
            arch: telemetry.staticInfo.osArch,
            uptimeSec: 0,
            hypervisor: null,
            secureBoot: 'unavailable',
            tpm: 'Unavailable',
          },
          services: [],
          processes: [],
          startupItems: [],
          installedApps: [],
          runtimes: [],
          limitations: [msg],
        },
        limitations: [msg],
      };
    }
  }
  const now = Date.now();
  return {
    timestamp: now,
    source: 'sample',
    entities: [
      {
        instanceId: 'ROOT\\SYSTEM_BOARD',
        name: telemetry.staticInfo.motherboard,
        manufacturer: 'ASUS',
        model: telemetry.staticInfo.motherboard,
        vendorId: null,
        deviceId: null,
        hardwareIds: [],
        compatibleIds: [],
        deviceClass: 'SystemBoard',
        subclass: 'Motherboard',
        revision: null,
        driverName: null,
        driverVersion: null,
        firmwareVersion: telemetry.staticInfo.biosVersion,
        status: 'OK',
        connectionType: 'Internal',
        parentId: null,
        childIds: ['ACPI\\PROCESSOR_0', 'PCI\\GPU_0', 'DISK\\DRIVE_0'],
        relatedIds: [],
        detectionMethod: 'Sample Preview Fixture',
        dataSource: 'Browser Sample Data',
        timestamp: now,
        availability: 'available',
        confidence: 0.5,
        limitations: 'Browser preview cannot enumerate live PnP or SMBIOS tables.',
      },
      {
        instanceId: 'ACPI\\PROCESSOR_0',
        name: telemetry.staticInfo.cpuModel,
        manufacturer: 'AMD',
        model: telemetry.staticInfo.cpuModel,
        vendorId: '1022',
        deviceId: '1480',
        hardwareIds: ['ACPI\\AuthenticAMD_-_AMD64_Family_25'],
        compatibleIds: [],
        deviceClass: 'Processor',
        subclass: `${telemetry.staticInfo.cpuCores}C/${telemetry.staticInfo.cpuThreads}T`,
        revision: null,
        driverName: 'amdppm.sys',
        driverVersion: '10.0.22621.1',
        firmwareVersion: null,
        status: 'OK',
        connectionType: 'AM5',
        parentId: 'ROOT\\SYSTEM_BOARD',
        childIds: [],
        relatedIds: [],
        detectionMethod: 'Sample Preview Fixture',
        dataSource: 'Browser Sample Data',
        timestamp: now,
        availability: 'available',
        confidence: 0.5,
        limitations: null,
      },
      {
        instanceId: 'PCI\\GPU_0',
        name: telemetry.staticInfo.gpuModel,
        manufacturer: 'NVIDIA',
        model: telemetry.staticInfo.gpuModel,
        vendorId: '10DE',
        deviceId: '2704',
        hardwareIds: ['PCI\\VEN_10DE&DEV_2704'],
        compatibleIds: [],
        deviceClass: 'Display',
        subclass: 'PCIe x16',
        revision: null,
        driverName: 'nvlddmkm.sys',
        driverVersion: telemetry.staticInfo.gpuDriverVersion,
        firmwareVersion: null,
        status: 'OK',
        connectionType: 'PCIe',
        parentId: 'ROOT\\SYSTEM_BOARD',
        childIds: [],
        relatedIds: [],
        detectionMethod: 'Sample Preview Fixture',
        dataSource: 'Browser Sample Data',
        timestamp: now,
        availability: 'available',
        confidence: 0.5,
        limitations: null,
      },
    ],
    sensors: [
      {
        sensorId: 'sensor.cpu.temperature',
        name: 'CPU Package Temperature',
        component: 'Processor',
        measurementType: 'temperature',
        unit: '°C',
        currentVal: telemetry.cpu.temperatureC,
        minVal: telemetry.cpu.temperatureC,
        maxVal: telemetry.cpu.temperatureC,
        avgVal: telemetry.cpu.temperatureC,
        sampleCount: 1,
        samplingIntervalMs: 1800,
        availability: 'available',
        dataSource: 'Sample Preview Data',
        confidence: 0.5,
        updatedAt: now,
      },
      {
        sensorId: 'sensor.gpu.0.temperature',
        name: 'GPU Core Temperature',
        component: 'Video Card',
        measurementType: 'temperature',
        unit: '°C',
        currentVal: telemetry.gpu.temperatureC,
        minVal: telemetry.gpu.temperatureC,
        maxVal: telemetry.gpu.temperatureC,
        avgVal: telemetry.gpu.temperatureC,
        sampleCount: 1,
        samplingIntervalMs: 1800,
        availability: 'available',
        dataSource: 'Sample Preview Data',
        confidence: 0.5,
        updatedAt: now,
      },
    ],
    drivers: [
      {
        id: 'drv-sample-gpu',
        deviceName: telemetry.staticInfo.gpuModel,
        provider: 'NVIDIA',
        version: telemetry.staticInfo.gpuDriverVersion,
        driverDate: '2025-11-12',
        infName: 'oem12.inf',
        hardwareId: 'PCI\\VEN_10DE&DEV_2704',
        deviceClass: 'Display',
        isSigned: true,
        status: 'OK',
        serviceName: 'nvlddmkm',
        errorCode: 0,
        source: 'Sample Preview Data',
      },
    ],
    events: [
      {
        id: 'ev-sample-1',
        ts: now - 3600_000,
        provider: 'Microsoft-Windows-Kernel-General',
        eventId: 12,
        severity: 'information',
        component: 'Windows Kernel',
        summary: 'Operating system started cleanly (Sample Event).',
        interpretation: 'Normal boot sequence.',
        rawRef: 'Sample EventLog / EventID 12',
        diagnosticRelevance: 'Low',
        source: 'Sample Preview Data',
      },
    ],
    digital: {
      timestamp: now,
      source: 'sample',
      os: {
        distro: telemetry.staticInfo.osName,
        release: '24H2',
        build: '26100',
        arch: 'x64',
        uptimeSec: 14400,
        hypervisor: null,
        secureBoot: 'unavailable',
        tpm: 'Sample Mode — Run Electron on Windows',
      },
      services: [
        {
          name: 'WinDefend',
          displayName: 'Microsoft Defender Antivirus Service',
          state: 'Running',
          startMode: 'Auto',
          executablePath: 'C:\\ProgramData\\Microsoft\\Windows Defender\\Platform\\MsMpEng.exe',
        },
      ],
      processes: [
        { pid: 1024, parentPid: 4, name: 'DeepScan.exe', cpuPct: 1.4, memMb: 112, state: 'running', path: null },
      ],
      startupItems: [],
      installedApps: [],
      runtimes: [{ name: 'Browser Preview Sandbox', version: 'Web', available: true }],
      limitations: ['Browser preview uses labeled sample data. Run compiled Electron app on Windows for live CIM/WMI/EventLog discovery.'],
    },
    limitations: ['Browser preview mode: live Windows hardware/driver/event discovery requires Electron desktop runtime.'],
  };
}

export async function runDiagnosticScanClient(depth: ScanReport['depth']): Promise<ScanReport> {
  if (window.deepScanAPI?.runDiagnosticScan) {
    try {
      return await window.deepScanAPI.runDiagnosticScan(depth);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Scan error';
      return {
        scanId: `err-${Date.now()}`,
        depth,
        startedAt: Date.now(),
        completedAt: Date.now(),
        checked: [],
        unchecked: [],
        unavailable: [msg],
        findings: [],
        source: 'live',
      };
    }
  }
  const now = Date.now();
  return {
    scanId: `sample-scan-${now}`,
    depth,
    startedAt: now,
    completedAt: now + 120,
    checked: ['Sample UI & Telemetry Structure'],
    unchecked: ['Windows CIM Hardware Tree', 'Event Log', 'Driver Signatures'],
    unavailable: ['Live OS hardware probes unavailable in browser preview'],
    findings: [
      {
        findingId: 'sample-finding-1',
        component: 'Environment',
        severity: 'info',
        confidence: 1,
        title: 'Running in Browser Sample Mode',
        evidence: ['window.deepScanAPI is not attached in pure browser preview'],
        recommendation: 'Compile and launch the Electron Windows build for real hardware scanning.',
      },
    ],
    source: 'sample',
  };
}

export async function fetchRootCauses(): Promise<RootCauseHypothesis[]> {
  if (window.deepScanAPI?.analyzeRootCauses) {
    try {
      return await window.deepScanAPI.analyzeRootCauses();
    } catch {
      return [];
    }
  }
  return [
    {
      id: 'rca-sample',
      title: 'No Live Fault Correlation Available in Browser Preview',
      component: 'Diagnostic Engine',
      confidence: 0.5,
      supportingEvidence: ['Browser preview does not expose Windows Event Log or hardware sensors'],
      contradictingEvidence: [],
      missingInformation: ['Live Windows Event Log', 'SMART counters', 'Driver signature table'],
      alternativeExplanations: ['Run Electron desktop build on Windows 10/11 for deterministic correlation'],
      nextDiagnosticTest: 'Launch DeepScan.exe on target Windows PC.',
    },
  ];
}

export async function fetchPredictions(): Promise<PredictionRecord[]> {
  if (window.deepScanAPI?.getPredictions) {
    try {
      return await window.deepScanAPI.getPredictions();
    } catch {
      return [];
    }
  }
  return [
    {
      predictionId: 'pred-sample',
      component: 'Baseline Engine',
      observedTrend: 'Sample mode — historical SQLite baseline requires Electron desktop runtime',
      periodLabel: 'Preview',
      confidence: 0.3,
      severity: 'info',
      supportingEvidence: ['0 live SQLite samples in browser mode'],
      limitations: 'DeepScan never fabricates failure countdowns without verified historical evidence.',
      recommendedAction: 'Run Electron desktop build with Real-Time Monitoring enabled.',
    },
  ];
}

export async function fetchRepairCatalog(): Promise<RepairOperationSpec[]> {
  if (window.deepScanAPI?.getRepairCatalog) {
    try {
      return await window.deepScanAPI.getRepairCatalog();
    } catch {
      return [];
    }
  }
  return [
    {
      id: 'dns-flush',
      title: 'Flush DNS Resolver Cache',
      category: 'Network',
      issueExplained: 'Clears stale DNS records.',
      proposedRepair: 'Runs ipconfig.exe /flushdns on Windows.',
      commandPreview: 'ipconfig.exe /flushdns',
      risks: 'Low risk.',
      prerequisites: ['Windows 10/11 Electron runtime'],
      requiresElevation: false,
      supportedPlatforms: ['win32'],
    },
  ];
}

export async function executeRepairClient(operationId: string, confirmed: boolean): Promise<RepairTransaction> {
  if (window.deepScanAPI?.executeRepair) {
    try {
      return await window.deepScanAPI.executeRepair(operationId, confirmed);
    } catch (err) {
      return {
        txId: `tx-${Date.now()}`,
        operationId,
        title: operationId,
        status: 'failed',
        output: err instanceof Error ? err.message : 'Repair IPC failed',
        verificationResult: 'Aborted due to error',
        createdAt: Date.now(),
      };
    }
  }
  return {
    txId: `tx-${Date.now()}`,
    operationId,
    title: operationId,
    status: 'not_applicable',
    output: 'Browser preview cannot execute OS repair commands.',
    verificationResult: 'Not executed in browser mode',
    createdAt: Date.now(),
  };
}

export async function fetchNetworkDiagnostics(): Promise<NetworkDiagReport> {
  if (window.deepScanAPI?.runNetworkDiagnostics) {
    try {
      return await window.deepScanAPI.runNetworkDiagnostics();
    } catch (err) {
      return {
        timestamp: Date.now(),
        adapters: [],
        dnsCheck: { target: 'example.com', resolved: false, latencyMs: null, addresses: [], error: 'IPC failed' },
        gatewayCheck: { gatewayIp: null, reachable: null, latencyMs: null, note: 'Unavailable' },
        diagnosis: err instanceof Error ? err.message : 'Network probe failed',
      };
    }
  }
  return {
    timestamp: Date.now(),
    adapters: [],
    dnsCheck: { target: 'example.com', resolved: false, latencyMs: null, addresses: [], error: 'Browser preview' },
    gatewayCheck: { gatewayIp: null, reachable: null, latencyMs: null, note: 'Unavailable in browser preview' },
    diagnosis: 'Network diagnostics require Electron Node runtime.',
  };
}

export async function fetchSecurityPosture(): Promise<SecurityPostureReport> {
  if (window.deepScanAPI?.getSecurityPosture) {
    try {
      return await window.deepScanAPI.getSecurityPosture();
    } catch {
      return { timestamp: Date.now(), platform: 'win32', source: 'live', checks: [] };
    }
  }
  return {
    timestamp: Date.now(),
    platform: 'browser',
    source: 'sample',
    checks: [
      {
        id: 'sec-browser',
        name: 'Windows Security & Firmware Checks',
        status: 'unavailable',
        detail: 'Unavailable in browser preview; run Electron build on Windows 10/11.',
        availability: 'unavailable',
      },
    ],
  };
}

export async function runBenchmarkClient(category: BenchmarkResult['category']): Promise<BenchmarkResult> {
  if (window.deepScanAPI?.runBenchmark) {
    try {
      return await window.deepScanAPI.runBenchmark(category);
    } catch {
      // fall through
    }
  }
  const start = performance.now();
  let acc = 0;
  for (let i = 1; i <= 5_000_000; i++) acc += (i * 17) ^ (i >>> 2);
  const ms = performance.now() - start;
  return {
    benchId: `bench-${Date.now()}`,
    category,
    metricName: 'Browser JS Compute Check',
    value: Math.round((5_000_000 / Math.max(1, ms)) * 1000 / 1e6),
    unit: 'M ops/sec',
    methodology: `5M iterations in ${ms.toFixed(1)} ms (checksum ${acc & 0xffff})`,
    conditions: { runtime: 'Browser' },
    createdAt: Date.now(),
  };
}

export async function runStressTestClient(
  category: 'cpu' | 'memory' | 'storage-read',
  durationSec: number
): Promise<BenchmarkResult> {
  if (window.deepScanAPI?.runStressTest) {
    try {
      return await window.deepScanAPI.runStressTest(category, durationSec);
    } catch {
      // fall through
    }
  }
  return runBenchmarkClient(category === 'memory' ? 'memory' : 'cpu-single');
}

export async function fetchSystemChanges(): Promise<SystemChangeRecord[]> {
  if (window.deepScanAPI?.getSystemChanges) {
    try {
      return await window.deepScanAPI.getSystemChanges();
    } catch {
      return [];
    }
  }
  return [];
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
  const shape = [
    18, 22, 16, 26, 20, 38, 62, 54, 42, 46, 74, 68, 62, 70, 56, 48, 64, 58, 62, 65, 55, 42, 34, 44, 30, 42,
  ];
  return shape.map((val, i) => ({
    ts: now - (shape.length - i) * 1800,
    rxKbps: val * 12,
    txKbps: val * 85,
  }));
}
