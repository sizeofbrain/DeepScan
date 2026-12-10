const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');
const si = require('systeminformation');

const execFileAsync = promisify(execFile);

async function runPowerShellJson(script, timeoutMs = 6000) {
  if (process.platform !== 'win32') return null;
  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: timeoutMs, windowsHide: true, maxBuffer: 4 * 1024 * 1024 }
    );
    const trimmed = (stdout || '').trim();
    if (!trimmed) return null;
    const parsed = JSON.parse(trimmed);
    return parsed;
  } catch {
    return null;
  }
}

function asArray(val) {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function parsePnpIds(hardwareIds) {
  const arr = asArray(hardwareIds).map(String);
  let vendorId = null;
  let deviceId = null;
  for (const id of arr) {
    const venMatch = id.match(/(?:VEN_|VID_)([0-9A-Fa-f]{4})/);
    const devMatch = id.match(/(?:DEV_|PID_)([0-9A-Fa-f]{4})/);
    if (venMatch && !vendorId) vendorId = venMatch[1].toUpperCase();
    if (devMatch && !deviceId) deviceId = devMatch[1].toUpperCase();
  }
  return { arr, vendorId, deviceId };
}

async function discoverWindowsNative() {
  if (process.platform !== 'win32') return null;

  const pnpScript = `
    $out = @{}
    try {
      $out.pnp = @(Get-CimInstance Win32_PnPEntity -ErrorAction SilentlyContinue | Select-Object -First 120 Name, Manufacturer, DeviceID, PNPClass, Status, Present, HardwareID, CompatibleID, Service, ConfigManagerErrorCode)
    } catch { $out.pnp = @() }
    try {
      $out.drivers = @(Get-CimInstance Win32_PnPSignedDriver -ErrorAction SilentlyContinue | Select-Object -First 120 DeviceName, DriverProviderName, DriverVersion, DriverDate, InfName, IsSigned, HardWareID, DeviceClass, Status)
    } catch { $out.drivers = @() }
    try {
      $out.events = @(Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2,3; StartTime=(Get-Date).AddDays(-7)} -MaxEvents 40 -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, LevelDisplayName, ProviderName, Message)
    } catch { $out.events = @() }
    try {
      $out.services = @(Get-CimInstance Win32_Service -ErrorAction SilentlyContinue | Select-Object -First 80 Name, DisplayName, State, StartMode, PathName)
    } catch { $out.services = @() }
    try {
      $out.startup = @(Get-CimInstance Win32_StartupCommand -ErrorAction SilentlyContinue | Select-Object -First 40 Name, Command, Location)
    } catch { $out.startup = @() }
    try {
      $out.secureBoot = (Confirm-SecureBootUEFI -ErrorAction SilentlyContinue)
    } catch { $out.secureBoot = $null }
    try {
      $tpm = Get-Tpm -ErrorAction SilentlyContinue
      if ($tpm) { $out.tpm = @{ present = $tpm.TpmPresent; ready = $tpm.TpmReady; enabled = $tpm.TpmEnabled } }
    } catch {}
    $out | ConvertTo-Json -Depth 4 -Compress
  `;

  return runPowerShellJson(pnpScript, 9000);
}

async function runDeepDiscovery(db = null) {
  const now = Date.now();
  const limitations = [];

  const [
    cpu,
    cpuFlags,
    cpuLoad,
    cpuTemp,
    mem,
    memLayout,
    graphics,
    diskLayout,
    fsSize,
    baseboard,
    bios,
    osInfo,
    netIfaces,
    processes,
    services,
    usb,
    audio,
    battery,
    winNative,
  ] = await Promise.all([
    si.cpu().catch(() => null),
    si.cpuFlags().catch(() => ''),
    si.currentLoad().catch(() => null),
    si.cpuTemperature().catch(() => null),
    si.mem().catch(() => null),
    si.memLayout().catch(() => []),
    si.graphics().catch(() => ({ controllers: [], displays: [] })),
    si.diskLayout().catch(() => []),
    si.fsSize().catch(() => []),
    si.baseboard().catch(() => null),
    si.bios().catch(() => null),
    si.osInfo().catch(() => null),
    si.networkInterfaces().catch(() => []),
    si.processes().catch(() => ({ list: [] })),
    si.services('*').catch(() => []),
    si.usb().catch(() => []),
    si.audio().catch(() => []),
    si.battery().catch(() => null),
    discoverWindowsNative(),
  ]);

  const entities = [];
  const sensors = [];

  // Root system board / motherboard entity
  const boardId = 'ROOT\\SYSTEM_BOARD';
  entities.push({
    instanceId: boardId,
    name: baseboard?.model ? `${baseboard.manufacturer || ''} ${baseboard.model}`.trim() : 'System Motherboard',
    manufacturer: baseboard?.manufacturer || null,
    model: baseboard?.model || null,
    vendorId: null,
    deviceId: null,
    hardwareIds: [],
    compatibleIds: [],
    deviceClass: 'SystemBoard',
    subclass: 'Motherboard',
    revision: baseboard?.version || null,
    driverName: null,
    driverVersion: null,
    firmwareVersion: bios ? `${bios.vendor || ''} ${bios.version || ''}`.trim() : null,
    status: 'OK',
    connectionType: 'Internal',
    parentId: null,
    childIds: [],
    relatedIds: [],
    detectionMethod: 'SMBIOS / systeminformation',
    dataSource: 'OS SMBIOS',
    timestamp: now,
    availability: baseboard?.model ? 'available' : 'unavailable',
    confidence: baseboard?.model ? 0.95 : 0.4,
    limitations: baseboard?.model ? null : 'SMBIOS baseboard details not exposed in this environment.',
  });

  // CPU Entity
  const cpuEntityId = 'ACPI\\PROCESSOR_0';
  entities.push({
    instanceId: cpuEntityId,
    name: cpu ? `${cpu.manufacturer} ${cpu.brand}`.trim() : os.cpus()[0]?.model || 'Processor',
    manufacturer: cpu?.manufacturer || null,
    model: cpu?.brand || null,
    vendorId: cpu?.vendor || null,
    deviceId: cpu?.model || null,
    hardwareIds: cpuFlags ? String(cpuFlags).split(' ').slice(0, 12) : [],
    compatibleIds: [],
    deviceClass: 'Processor',
    subclass: `${cpu?.physicalCores || os.cpus().length}C/${cpu?.cores || os.cpus().length}T`,
    revision: cpu?.stepping ? `Stepping ${cpu.stepping}` : null,
    driverName: 'processor.sys',
    driverVersion: null,
    firmwareVersion: null,
    status: 'OK',
    connectionType: cpu?.socket || 'CPU Socket',
    parentId: boardId,
    childIds: [],
    relatedIds: [],
    detectionMethod: 'CPUID / OS Kernel',
    dataSource: 'systeminformation.cpu',
    timestamp: now,
    availability: 'available',
    confidence: 0.99,
    limitations: null,
  });

  // CPU Sensors
  const cpuPct = typeof cpuLoad?.currentLoad === 'number' ? Math.round(cpuLoad.currentLoad) : null;
  sensors.push({
    sensorId: 'sensor.cpu.utilization',
    name: 'CPU Total Utilization',
    component: 'Processor',
    measurementType: 'utilization',
    unit: '%',
    currentVal: cpuPct,
    minVal: cpuPct,
    maxVal: cpuPct,
    avgVal: cpuPct,
    sampleCount: cpuPct !== null ? 1 : 0,
    samplingIntervalMs: 1800,
    availability: cpuPct !== null ? 'available' : 'unavailable',
    dataSource: 'OS Scheduler Counters',
    confidence: cpuPct !== null ? 0.99 : 0,
    updatedAt: now,
  });

  const cpuTempVal =
    cpuTemp && typeof cpuTemp.main === 'number' && cpuTemp.main > 0 && cpuTemp.main < 130
      ? Math.round(cpuTemp.main)
      : null;
  sensors.push({
    sensorId: 'sensor.cpu.temperature',
    name: 'CPU Package Temperature',
    component: 'Processor',
    measurementType: 'temperature',
    unit: '°C',
    currentVal: cpuTempVal,
    minVal: cpuTempVal,
    maxVal: cpuTempVal,
    avgVal: cpuTempVal,
    sampleCount: cpuTempVal !== null ? 1 : 0,
    samplingIntervalMs: 1800,
    availability: cpuTempVal !== null ? 'available' : 'unavailable',
    dataSource: cpuTempVal !== null ? 'Hardware Thermal Sensor' : 'Unavailable on current host',
    confidence: cpuTempVal !== null ? 0.9 : 0,
    updatedAt: now,
  });

  // Memory Entity & Sensor
  const totalRamBytes = mem?.total || os.totalmem();
  const usedRamBytes = mem?.active || totalRamBytes - (mem?.available || os.freemem());
  const ramPct = totalRamBytes > 0 ? Math.round((usedRamBytes / totalRamBytes) * 100) : null;
  entities.push({
    instanceId: 'MEM\\PHYSICAL_ARRAY',
    name: `System Memory (${Math.round(totalRamBytes / (1024 ** 3))} GB)`,
    manufacturer: memLayout[0]?.manufacturer || null,
    model: memLayout[0]?.partNum || memLayout[0]?.type || null,
    vendorId: null,
    deviceId: null,
    hardwareIds: [],
    compatibleIds: [],
    deviceClass: 'Memory',
    subclass: memLayout[0]?.type || 'Physical RAM',
    revision: memLayout[0]?.clockSpeed ? `${memLayout[0].clockSpeed} MT/s` : null,
    driverName: null,
    driverVersion: null,
    firmwareVersion: null,
    status: 'OK',
    connectionType: 'DIMM',
    parentId: boardId,
    childIds: [],
    relatedIds: [],
    detectionMethod: 'OS Memory Manager / SMBIOS',
    dataSource: 'systeminformation.mem',
    timestamp: now,
    availability: 'available',
    confidence: 0.98,
    limitations: memLayout.length ? null : 'Per-DIMM SMBIOS SPD slots unavailable.',
  });

  sensors.push({
    sensorId: 'sensor.ram.utilization',
    name: 'Memory Utilization',
    component: 'Memory',
    measurementType: 'utilization',
    unit: '%',
    currentVal: ramPct,
    minVal: ramPct,
    maxVal: ramPct,
    avgVal: ramPct,
    sampleCount: ramPct !== null ? 1 : 0,
    samplingIntervalMs: 1800,
    availability: ramPct !== null ? 'available' : 'unavailable',
    dataSource: 'OS Memory Manager',
    confidence: 0.99,
    updatedAt: now,
  });

  // GPUs & Displays
  const controllers = graphics?.controllers || [];
  controllers.forEach((g, idx) => {
    const id = `PCI\\GPU_${idx}`;
    entities.push({
      instanceId: id,
      name: `${g.vendor || ''} ${g.model || 'Graphics Adapter'}`.trim(),
      manufacturer: g.vendor || null,
      model: g.model || null,
      vendorId: g.vendorId || null,
      deviceId: g.deviceId || null,
      hardwareIds: g.pciID ? [g.pciID] : [],
      compatibleIds: [],
      deviceClass: 'Display',
      subclass: g.bus || 'PCIe',
      revision: null,
      driverName: null,
      driverVersion: g.driverVersion || null,
      firmwareVersion: null,
      status: 'OK',
      connectionType: g.bus || 'PCIe',
      parentId: boardId,
      childIds: [],
      relatedIds: [],
      detectionMethod: 'Graphics Adapter Enumeration',
      dataSource: 'systeminformation.graphics',
      timestamp: now,
      availability: 'available',
      confidence: 0.94,
      limitations: null,
    });

    const gpuTemp = typeof g.temperatureGpu === 'number' && g.temperatureGpu > 0 ? Math.round(g.temperatureGpu) : null;
    sensors.push({
      sensorId: `sensor.gpu.${idx}.temperature`,
      name: `${g.model || 'GPU'} Temperature`,
      component: 'Video Card',
      measurementType: 'temperature',
      unit: '°C',
      currentVal: gpuTemp,
      minVal: gpuTemp,
      maxVal: gpuTemp,
      avgVal: gpuTemp,
      sampleCount: gpuTemp !== null ? 1 : 0,
      samplingIntervalMs: 1800,
      availability: gpuTemp !== null ? 'available' : 'unavailable',
      dataSource: gpuTemp !== null ? 'GPU Driver Telemetry' : 'No GPU thermal sensor exposed',
      confidence: gpuTemp !== null ? 0.95 : 0,
      updatedAt: now,
    });
  });

  if (controllers.length === 0) {
    limitations.push('No hardware graphics controller exposed in this environment.');
  }

  (graphics?.displays || []).forEach((disp, idx) => {
    entities.push({
      instanceId: `DISPLAY\\MONITOR_${idx}`,
      name: disp.model || `Monitor #${idx + 1}`,
      manufacturer: disp.vendor || null,
      model: disp.model || null,
      vendorId: null,
      deviceId: null,
      hardwareIds: [],
      compatibleIds: [],
      deviceClass: 'Monitor',
      subclass: `${disp.currentResX || '?'}x${disp.currentResY || '?'} @ ${disp.currentRefreshRate || '?'}Hz`,
      revision: null,
      driverName: null,
      driverVersion: null,
      firmwareVersion: null,
      status: 'OK',
      connectionType: disp.connection || 'Display',
      parentId: controllers.length ? 'PCI\\GPU_0' : boardId,
      childIds: [],
      relatedIds: [],
      detectionMethod: 'EDID / Display Enumeration',
      dataSource: 'systeminformation.graphics.displays',
      timestamp: now,
      availability: 'available',
      confidence: 0.92,
      limitations: null,
    });
  });

  // Storage Drives
  asArray(diskLayout).forEach((d, idx) => {
    entities.push({
      instanceId: `DISK\\DRIVE_${idx}`,
      name: d.name || d.device || `Storage Drive #${idx + 1}`,
      manufacturer: d.vendor || null,
      model: d.name || null,
      vendorId: null,
      deviceId: d.device || null,
      hardwareIds: [],
      compatibleIds: [],
      deviceClass: 'DiskDrive',
      subclass: d.type || 'Storage',
      revision: d.firmwareRevision || null,
      driverName: 'disk.sys',
      driverVersion: null,
      firmwareVersion: d.firmwareRevision || null,
      status: d.smartStatus || 'Unknown',
      connectionType: d.interfaceType || 'Unknown',
      parentId: boardId,
      childIds: [],
      relatedIds: [],
      detectionMethod: 'Storage Layout / SMART',
      dataSource: 'systeminformation.diskLayout',
      timestamp: now,
      availability: 'available',
      confidence: 0.92,
      limitations: d.smartStatus === 'Unknown' ? 'SMART telemetry requires direct storage controller access or admin elevation.' : null,
    });
  });

  // Network Adapters
  asArray(netIfaces)
    .filter((n) => !n.internal)
    .forEach((n, idx) => {
      entities.push({
        instanceId: `NET\\ADAPTER_${idx}`,
        name: n.ifaceName || n.iface,
        manufacturer: null,
        model: n.iface,
        vendorId: null,
        deviceId: n.mac || null,
        hardwareIds: [],
        compatibleIds: [],
        deviceClass: 'Net',
        subclass: n.type || 'Network',
        revision: n.speed ? `${n.speed} Mbps` : null,
        driverName: null,
        driverVersion: null,
        firmwareVersion: null,
        status: n.operstate === 'up' ? 'Connected' : 'Disconnected',
        connectionType: n.type || 'Network',
        parentId: boardId,
        childIds: [],
        relatedIds: [],
        detectionMethod: 'OS Network Stack',
        dataSource: 'systeminformation.networkInterfaces',
        timestamp: now,
        availability: 'available',
        confidence: 0.97,
        limitations: null,
      });
    });

  // USB & Audio peripherals
  asArray(usb).slice(0, 25).forEach((u, idx) => {
    entities.push({
      instanceId: `USB\\DEV_${idx}_${u.id || idx}`,
      name: u.name || 'USB Device',
      manufacturer: u.vendor || null,
      model: u.name || null,
      vendorId: u.vendorId ? String(u.vendorId) : null,
      deviceId: u.deviceId ? String(u.deviceId) : null,
      hardwareIds: [],
      compatibleIds: [],
      deviceClass: 'USB',
      subclass: u.type || 'USB Peripheral',
      revision: null,
      driverName: null,
      driverVersion: null,
      firmwareVersion: null,
      status: 'OK',
      connectionType: 'USB',
      parentId: boardId,
      childIds: [],
      relatedIds: [],
      detectionMethod: 'USB Bus Enumeration',
      dataSource: 'systeminformation.usb',
      timestamp: now,
      availability: 'available',
      confidence: 0.9,
      limitations: null,
    });
  });

  asArray(audio).slice(0, 12).forEach((a, idx) => {
    entities.push({
      instanceId: `MEDIA\\AUDIO_${idx}`,
      name: a.name || 'Audio Endpoint',
      manufacturer: a.manufacturer || null,
      model: a.name || null,
      vendorId: null,
      deviceId: null,
      hardwareIds: [],
      compatibleIds: [],
      deviceClass: 'MEDIA',
      subclass: a.type || 'Audio',
      revision: null,
      driverName: a.driver || null,
      driverVersion: null,
      firmwareVersion: null,
      status: a.status || 'OK',
      connectionType: a.channel || 'Audio Bus',
      parentId: boardId,
      childIds: [],
      relatedIds: [],
      detectionMethod: 'Audio Endpoint Enumeration',
      dataSource: 'systeminformation.audio',
      timestamp: now,
      availability: 'available',
      confidence: 0.9,
      limitations: null,
    });
  });

  // Merge Windows PnP devices if on Windows
  if (winNative?.pnp) {
    asArray(winNative.pnp).forEach((p) => {
      const { arr, vendorId, deviceId } = parsePnpIds(p.HardwareID);
      entities.push({
        instanceId: String(p.DeviceID || `PNP\\${p.Name}`),
        name: p.Name || 'PnP Device',
        manufacturer: p.Manufacturer || null,
        model: p.Name || null,
        vendorId,
        deviceId,
        hardwareIds: arr,
        compatibleIds: asArray(p.CompatibleID).map(String),
        deviceClass: p.PNPClass || 'Unknown',
        subclass: p.Service || null,
        revision: null,
        driverName: p.Service || null,
        driverVersion: null,
        firmwareVersion: null,
        status: p.ConfigManagerErrorCode && p.ConfigManagerErrorCode !== 0
          ? `Error Code ${p.ConfigManagerErrorCode}`
          : p.Status || 'OK',
        connectionType: String(p.DeviceID || '').split('\\')[0] || 'PnP',
        parentId: boardId,
        childIds: [],
        relatedIds: [],
        detectionMethod: 'Windows CIM Win32_PnPEntity',
        dataSource: 'Win32_PnPEntity',
        timestamp: now,
        availability: 'available',
        confidence: 0.98,
        limitations: null,
      });
    });
  } else if (process.platform !== 'win32') {
    limitations.push(`Running on ${process.platform}: Windows-specific CIM/PnP/Driver/EventLog deep queries are inactive until executed on Windows 10/11.`);
  }

  // Drivers inventory
  const drivers = [];
  if (winNative?.drivers) {
    asArray(winNative.drivers).forEach((d, idx) => {
      drivers.push({
        id: `drv-${idx}-${d.InfName || d.DeviceName || idx}`,
        deviceName: d.DeviceName || 'Unknown Device',
        provider: d.DriverProviderName || null,
        version: d.DriverVersion || null,
        driverDate: d.DriverDate ? String(d.DriverDate).slice(0, 10) : null,
        infName: d.InfName || null,
        hardwareId: d.HardWareID || null,
        deviceClass: d.DeviceClass || null,
        isSigned: typeof d.IsSigned === 'boolean' ? d.IsSigned : null,
        status: d.Status || 'OK',
        serviceName: null,
        errorCode: null,
        source: 'Win32_PnPSignedDriver',
      });
    });
  } else {
    // Cross-platform fallback noting driver table limitation honestly
    controllers.forEach((g, idx) => {
      if (g.driverVersion) {
        drivers.push({
          id: `drv-gpu-${idx}`,
          deviceName: g.model || 'Graphics Controller',
          provider: g.vendor || null,
          version: g.driverVersion,
          driverDate: null,
          infName: null,
          hardwareId: g.pciID || null,
          deviceClass: 'Display',
          isSigned: null,
          status: 'OK',
          serviceName: null,
          errorCode: null,
          source: 'systeminformation.graphics',
        });
      }
    });
  }

  // Events
  const events = [];
  if (winNative?.events) {
    asArray(winNative.events).forEach((ev, idx) => {
      const msg = String(ev.Message || '').slice(0, 320);
      const level = String(ev.LevelDisplayName || 'Information').toLowerCase();
      const severity =
        level.includes('critical') ? 'critical'
          : level.includes('error') ? 'error'
            : level.includes('warning') ? 'warning'
              : 'information';

      events.push({
        id: `ev-${idx}-${ev.Id || 0}`,
        ts: ev.TimeCreated ? new Date(ev.TimeCreated).getTime() : now,
        provider: ev.ProviderName || 'System',
        eventId: typeof ev.Id === 'number' ? ev.Id : null,
        severity,
        component: ev.ProviderName || 'Windows Kernel',
        summary: msg.split('\n')[0] || `Event ${ev.Id}`,
        interpretation: interpretEventSummary(ev.Id, ev.ProviderName, msg),
        rawRef: `System Log / EventID ${ev.Id}`,
        diagnosticRelevance: severity === 'critical' || severity === 'error' ? 'High' : 'Low',
        source: 'Windows Event Log',
      });
    });
  }

  // Digital Components
  const digital = {
    timestamp: now,
    source: 'live',
    os: {
      distro: osInfo?.distro || os.type(),
      release: osInfo?.release || os.release(),
      build: osInfo?.build || 'N/A',
      arch: os.arch(),
      uptimeSec: Math.round(os.uptime()),
      hypervisor: osInfo?.hypervisor ? 'Detected' : null,
      secureBoot: typeof winNative?.secureBoot === 'boolean' ? winNative.secureBoot : 'unavailable',
      tpm: winNative?.tpm
        ? `Present: ${winNative.tpm.present}, Ready: ${winNative.tpm.ready}`
        : 'Unavailable in current environment',
    },
    services: winNative?.services
      ? asArray(winNative.services).slice(0, 60).map((s) => ({
          name: s.Name || '',
          displayName: s.DisplayName || s.Name || '',
          state: s.State || 'Unknown',
          startMode: s.StartMode || 'Unknown',
          executablePath: s.PathName || null,
        }))
      : asArray(services).slice(0, 40).map((s) => ({
          name: s.name || '',
          displayName: s.name || '',
          state: s.running ? 'Running' : 'Stopped',
          startMode: s.startmode || 'Unknown',
          executablePath: null,
        })),
    processes: asArray(processes?.list)
      .sort((a, b) => (b.cpu || 0) - (a.cpu || 0))
      .slice(0, 35)
      .map((p) => ({
        pid: p.pid,
        parentPid: p.parentPid || 0,
        name: p.name || 'process',
        cpuPct: Number((p.cpu || 0).toFixed(1)),
        memMb: Number((((p.memRss || 0) / 1024) || 0).toFixed(1)),
        state: p.state || 'running',
        path: p.path || null,
      })),
    startupItems: winNative?.startup
      ? asArray(winNative.startup).map((st) => ({
          name: st.Name || 'Startup Entry',
          command: st.Command || '',
          location: st.Location || 'Registry/Startup',
        }))
      : [],
    installedApps: [],
    runtimes: [
      { name: 'Node.js Runtime', version: process.version, available: true },
      { name: 'OS Kernel', version: os.release(), available: true },
    ],
    limitations,
  };

  // Persist to SQLite if db provided
  if (db) {
    try {
      for (const ent of entities) {
        db.run(
          `INSERT OR REPLACE INTO devices
           (instance_id, name, manufacturer, model, device_class, subclass, vendor_id, device_id, parent_id, status, availability, data_source, last_seen, payload_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            ent.instanceId,
            ent.name,
            ent.manufacturer,
            ent.model,
            ent.deviceClass,
            ent.subclass,
            ent.vendorId,
            ent.deviceId,
            ent.parentId,
            ent.status,
            ent.availability,
            ent.dataSource,
            ent.timestamp,
            JSON.stringify(ent),
          ]
        );
      }
      for (const s of sensors) {
        db.upsertSensor(s);
      }
      db.flush();
    } catch (err) {
      db.recordCollectionError('discovery', err.message);
    }
  }

  return {
    timestamp: now,
    source: 'live',
    entities,
    sensors,
    drivers,
    events,
    digital,
    limitations,
  };
}

function interpretEventSummary(eventId, provider, msg) {
  if (eventId === 41) {
    return 'Kernel-Power Event 41 indicates an unexpected reboot or power loss; check PSU, power plan, and prior bugchecks rather than assuming hardware failure.';
  }
  if (eventId === 4101 || String(provider || '').toLowerCase().includes('display')) {
    return 'Display driver timeout/recovery (TDR) detected; correlate with GPU thermals, clock stability, and recent driver updates.';
  }
  if (String(msg || '').toLowerCase().includes('disk') || String(msg || '').toLowerCase().includes('ntfs')) {
    return 'Storage or filesystem warning logged; verify SMART attributes and cable/NVMe seating before concluding drive failure.';
  }
  return 'Logged by OS event subsystem; inspect surrounding timestamps for recurring patterns.';
}

module.exports = {
  runDeepDiscovery,
  parsePnpIds,
  interpretEventSummary,
};
