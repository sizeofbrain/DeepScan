const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');
const si = require('systeminformation');

const execFileAsync = promisify(execFile);

function withTimeout(promise, ms, fallback) {
  return Promise.race([
    promise.catch(() => fallback),
    new Promise((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

async function runPowerShellJson(script, timeoutMs = 4500) {
  if (process.platform !== 'win32') return null;
  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: timeoutMs, windowsHide: true }
    );
    const trimmed = (stdout || '').trim();
    if (!trimmed) return null;
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

async function queryNvidiaSmi() {
  if (process.platform !== 'win32') return null;
  try {
    const { stdout } = await execFileAsync(
      'nvidia-smi',
      ['--query-gpu=name,temperature.gpu,utilization.gpu,memory.used,memory.total,driver_version', '--format=csv,noheader,nounits'],
      { timeout: 1500, windowsHide: true }
    );
    const line = (stdout || '').trim().split('\n')[0];
    if (!line) return null;
    const parts = line.split(',').map((s) => s.trim());
    if (parts.length < 6) return null;
    const temp = Number(parts[1]);
    const util = Number(parts[2]);
    return {
      name: parts[0],
      temperatureC: Number.isFinite(temp) && temp > 0 ? Math.round(temp) : null,
      utilizationPct: Number.isFinite(util) && util >= 0 ? Math.round(util) : null,
      vramUsedMb: Number(parts[3]) || null,
      vramTotalMb: Number(parts[4]) || null,
      driverVersion: parts[5] || null,
    };
  } catch {
    return null;
  }
}

let prevCpuTimes = null;
function getOsCpuUsageFallback() {
  const cpus = os.cpus();
  if (!cpus || cpus.length === 0) return null;
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    for (const t of Object.values(cpu.times)) total += t;
    idle += cpu.times.idle;
  }
  if (!prevCpuTimes) {
    prevCpuTimes = { idle, total };
    return 0;
  }
  const idleDiff = idle - prevCpuTimes.idle;
  const totalDiff = total - prevCpuTimes.total;
  prevCpuTimes = { idle, total };
  if (totalDiff <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((1 - idleDiff / totalDiff) * 100)));
}

let cachedWinSupp = null;
let lastWinSuppFetch = 0;

async function getWindowsSupplementCached() {
  if (process.platform !== 'win32') return null;
  const now = Date.now();
  if (cachedWinSupp && now - lastWinSuppFetch < 300000) {
    return cachedWinSupp;
  }
  const script = `
    $result = @{}
    try {
      $temps = Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction SilentlyContinue | Select-Object -First 4 InstanceName, CurrentTemperature
      if ($temps) { $result.thermalZones = $temps }
    } catch {}
    try {
      $crashes = Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2; StartTime=(Get-Date).AddDays(-7)} -MaxEvents 10 -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, ProviderName
      $result.recentErrors = @($crashes)
    } catch { $result.recentErrors = @() }
    try {
      $unsigned = Get-CimInstance Win32_PnPSignedDriver -ErrorAction SilentlyContinue | Where-Object { $_.DeviceName -and -not $_.IsSigned } | Select-Object -First 10 DeviceName, DriverVersion
      $result.unsignedDrivers = @($unsigned)
    } catch { $result.unsignedDrivers = @() }
    $result | ConvertTo-Json -Depth 3 -Compress
  `;
  const data = await runPowerShellJson(script, 5000);
  if (data) {
    cachedWinSupp = data;
    lastWinSuppFetch = now;
  }
  return cachedWinSupp;
}

let cachedStaticInfo = null;
let lastStaticFetch = 0;

async function getStaticHardwareInfo() {
  const now = Date.now();
  if (cachedStaticInfo && now - lastStaticFetch < 120000) {
    return cachedStaticInfo;
  }

  const [cpu, memLayout, diskLayout, graphics, baseboard, bios, osInfo, netIfaces, battery, nv] =
    await Promise.all([
      withTimeout(si.cpu(), 3000, null),
      withTimeout(si.memLayout(), 3000, []),
      withTimeout(si.diskLayout(), 3000, []),
      withTimeout(si.graphics(), 3000, { controllers: [] }),
      withTimeout(si.baseboard(), 3000, null),
      withTimeout(si.bios(), 3000, null),
      withTimeout(si.osInfo(), 3000, null),
      withTimeout(si.networkInterfaces(), 3000, []),
      withTimeout(si.battery(), 2500, null),
      queryNvidiaSmi(),
    ]);

  const primaryRam = Array.isArray(memLayout) && memLayout.length > 0 ? memLayout[0] : null;
  const totalRamBytes = os.totalmem();
  const totalRamGb = Math.round(totalRamBytes / (1024 ** 3));
  const ramType = primaryRam?.type ? primaryRam.type : '';
  const ramClock = primaryRam?.clockSpeed ? `-${primaryRam.clockSpeed}` : '';
  const ramLabel = `${totalRamGb} GB${ramType ? ' ' + ramType : ''}${ramClock}`.trim();

  const primaryDisk = Array.isArray(diskLayout) && diskLayout.length > 0 ? diskLayout[0] : null;
  const primaryGpu =
    graphics && Array.isArray(graphics.controllers) && graphics.controllers.length > 0
      ? graphics.controllers[0]
      : null;

  const activeNet = Array.isArray(netIfaces)
    ? netIfaces.find((n) => !n.internal && n.operstate === 'up') || netIfaces.find((n) => !n.internal)
    : null;

  const osCpus = os.cpus();
  const cpuModelFallback = osCpus[0]?.model ? osCpus[0].model.trim() : 'Unknown Processor';

  cachedStaticInfo = {
    hostname: os.hostname(),
    username: (() => { try { return os.userInfo().username || 'User'; } catch { return 'User'; } })(),
    platform: process.platform,
    osName: osInfo ? `${osInfo.distro} ${osInfo.release}`.trim() : os.type(),
    osArch: os.arch(),
    cpuModel: cpu && cpu.brand ? `${cpu.manufacturer || ''} ${cpu.brand}`.trim() : cpuModelFallback,
    cpuCores: cpu?.physicalCores || osCpus.length,
    cpuThreads: cpu?.cores || osCpus.length,
    cpuBaseSpeedGhz: cpu?.speed || (osCpus[0]?.speed ? Number((osCpus[0].speed / 1000).toFixed(2)) : null),
    ramLabel,
    ramModules: Array.isArray(memLayout)
      ? memLayout.map((m) => ({
          sizeGb: m.size ? Math.round(m.size / (1024 ** 3)) : null,
          type: m.type || null,
          clockMhz: m.clockSpeed || null,
          manufacturer: m.manufacturer || null,
        }))
      : [],
    disks: Array.isArray(diskLayout)
      ? diskLayout.map((d) => ({
          name: d.name || d.device || 'Storage Drive',
          type: d.type || 'Unknown',
          interfaceType: d.interfaceType || 'Unknown',
          sizeBytes: d.size || 0,
          smartStatus: d.smartStatus || 'Unknown',
          temperatureC: typeof d.temperature === 'number' && d.temperature > 0 ? d.temperature : null,
        }))
      : [],
    primaryDiskLabel: primaryDisk
      ? `${primaryDisk.size ? formatCapacityShort(primaryDisk.size) + ' ' : ''}${primaryDisk.name || primaryDisk.type || 'Drive'}`.trim()
      : 'Local Storage',
    gpuModel: nv?.name || (primaryGpu ? `${primaryGpu.vendor || ''} ${primaryGpu.model || ''}`.trim() : 'Integrated / Unknown GPU'),
    gpuVramMb: nv?.vramTotalMb || primaryGpu?.vram || null,
    gpuDriverVersion: nv?.driverVersion || primaryGpu?.driverVersion || null,
    motherboard: baseboard
      ? `${baseboard.manufacturer || ''} ${baseboard.model || ''}`.trim() || 'Unavailable'
      : 'Unavailable',
    biosVersion: bios ? `${bios.vendor || ''} ${bios.version || ''}`.trim() || 'Unavailable' : 'Unavailable',
    primaryNetName: activeNet?.ifaceName || activeNet?.iface || 'Disconnected',
    primaryNetType: activeNet?.type || 'Unknown',
    primaryNetSpeedMbps: activeNet?.speed || null,
    hasBattery: Boolean(battery?.hasBattery),
    batteryPercent: battery?.hasBattery ? battery.percent : null,
    batteryCycleCount: battery?.hasBattery ? battery.cycleCount : null,
  };
  lastStaticFetch = now;
  return cachedStaticInfo;
}

function formatCapacityShort(bytes) {
  if (!bytes || bytes <= 0) return '';
  const tb = bytes / 1e12;
  if (tb >= 0.95) return `${Math.round(tb)}TB`;
  const gb = bytes / 1e9;
  return `${Math.round(gb)}GB`;
}

let telemetryInFlight = null;

async function getLiveTelemetry() {
  if (telemetryInFlight) return telemetryInFlight;
  telemetryInFlight = (async () => {
    try {
      const staticInfo = await getStaticHardwareInfo();

      const [load, cpuTemp, mem, fsSize, graphics, netStats, cpuSpeed, winSupp, nv] = await Promise.all([
        withTimeout(si.currentLoad(), 2000, null),
        withTimeout(si.cpuTemperature(), 2000, null),
        withTimeout(si.mem(), 2000, null),
        withTimeout(si.fsSize(), 2500, []),
        withTimeout(si.graphics(), 2500, { controllers: [] }),
        withTimeout(si.networkStats(), 2000, []),
        withTimeout(si.cpuCurrentSpeed(), 1500, null),
        getWindowsSupplementCached(),
        queryNvidiaSmi(),
      ]);

      let resolvedCpuTemp =
        cpuTemp && typeof cpuTemp.main === 'number' && cpuTemp.main > 0 && cpuTemp.main < 130
          ? Math.round(cpuTemp.main)
          : null;

      if (resolvedCpuTemp === null && winSupp?.thermalZones?.length) {
        const rawKelvinTenths = winSupp.thermalZones[0]?.CurrentTemperature;
        if (typeof rawKelvinTenths === 'number' && rawKelvinTenths > 2000) {
          const c = Math.round(rawKelvinTenths / 10 - 273.15);
          if (c > 0 && c < 130) resolvedCpuTemp = c;
        }
      }

      const cpuUsagePct =
        load && typeof load.currentLoad === 'number'
          ? Math.min(100, Math.max(0, Math.round(load.currentLoad)))
          : getOsCpuUsageFallback();

      const totalMem = mem?.total || os.totalmem();
      const usedMem = mem?.active || totalMem - (mem?.available || os.freemem());
      const ramUsagePct = totalMem > 0 ? Math.min(100, Math.max(0, Math.round((usedMem / totalMem) * 100))) : null;

      const primaryFs = Array.isArray(fsSize) && fsSize.length > 0 ? fsSize[0] : null;
      const storageUsagePct =
        primaryFs && typeof primaryFs.use === 'number'
          ? Math.min(100, Math.max(0, Math.round(primaryFs.use)))
          : null;

      const primaryGpu =
        graphics && Array.isArray(graphics.controllers) && graphics.controllers.length > 0
          ? graphics.controllers[0]
          : null;
      const gpuTempC =
        nv?.temperatureC ??
        (primaryGpu && typeof primaryGpu.temperatureGpu === 'number' && primaryGpu.temperatureGpu > 0
          ? Math.round(primaryGpu.temperatureGpu)
          : null);
      const gpuUsagePct =
        nv?.utilizationPct ??
        (primaryGpu && typeof primaryGpu.utilizationGpu === 'number'
          ? Math.min(100, Math.max(0, Math.round(primaryGpu.utilizationGpu)))
          : null);

      const activeNetStat = Array.isArray(netStats)
        ? netStats.find((n) => n.operstate === 'up') || netStats[0]
        : null;
      const rxBytesSec = activeNetStat && typeof activeNetStat.rx_sec === 'number' && activeNetStat.rx_sec >= 0
        ? activeNetStat.rx_sec
        : 0;
      const txBytesSec = activeNetStat && typeof activeNetStat.tx_sec === 'number' && activeNetStat.tx_sec >= 0
        ? activeNetStat.tx_sec
        : 0;

      return {
        timestamp: Date.now(),
        source: 'live',
        staticInfo,
        cpu: {
          utilizationPct: cpuUsagePct,
          temperatureC: resolvedCpuTemp,
          temperatureAvailable: resolvedCpuTemp !== null,
          currentSpeedGhz: cpuSpeed?.avg || staticInfo.cpuBaseSpeedGhz || null,
          status: resolvedCpuTemp !== null && resolvedCpuTemp > 85 ? 'Warning' : 'Optimal',
        },
        ram: {
          utilizationPct: ramUsagePct,
          usedGb: Number((usedMem / (1024 ** 3)).toFixed(1)),
          totalGb: Number(((totalMem || os.totalmem()) / (1024 ** 3)).toFixed(1)),
          availableGb: Number(((totalMem - usedMem) / (1024 ** 3)).toFixed(1)),
          status: ramUsagePct !== null && ramUsagePct > 90 ? 'High' : 'Optimal',
        },
        storage: {
          utilizationPct: storageUsagePct,
          volumes: Array.isArray(fsSize)
            ? fsSize.slice(0, 6).map((v) => ({
                mount: v.mount || v.fs,
                type: v.type || 'FS',
                sizeGb: Math.round((v.size || 0) / (1024 ** 3)),
                usedGb: Math.round((v.used || 0) / (1024 ** 3)),
                usePct: typeof v.use === 'number' ? Math.round(v.use) : 0,
              }))
            : [],
          status: storageUsagePct !== null && storageUsagePct > 90 ? 'Low Space' : 'Optimal',
        },
        gpu: {
          utilizationPct: gpuUsagePct,
          utilizationAvailable: gpuUsagePct !== null,
          temperatureC: gpuTempC,
          temperatureAvailable: gpuTempC !== null,
          status: gpuTempC !== null && gpuTempC > 85 ? 'Warning' : (nv || primaryGpu) ? 'Optimal' : 'Unavailable',
        },
        network: {
          connected: Boolean(activeNetStat && activeNetStat.operstate === 'up'),
          interfaceName: activeNetStat?.iface || staticInfo.primaryNetName,
          rxBytesPerSec: rxBytesSec,
          txBytesPerSec: txBytesSec,
          status: activeNetStat && activeNetStat.operstate === 'up' ? 'Connected' : 'Disconnected',
        },
        diagnostics: {
          recentCrashesCount: winSupp?.recentErrors ? winSupp.recentErrors.length : 0,
          unsignedDriversCount: winSupp?.unsignedDrivers ? winSupp.unsignedDrivers.length : 0,
          driverUpdateNeeded: Boolean(winSupp?.unsignedDrivers?.length > 0),
        },
      };
    } finally {
      telemetryInFlight = null;
    }
  })();
  return telemetryInFlight;
}

async function runSafeOptimization(action) {
  if (process.platform === 'win32') {
    if (action === 'dns-flush') {
      await execFileAsync('ipconfig.exe', ['/flushdns'], { timeout: 5000, windowsHide: true });
      return { ok: true, action, message: 'Windows DNS resolver cache flushed successfully.' };
    }
    if (action === 'temp-clean') {
      const script = `
        $before = (Get-ChildItem $env:TEMP -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
        Get-ChildItem $env:TEMP -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
        $after = (Get-ChildItem $env:TEMP -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
        [PSCustomObject]@{ freedBytes = [Math]::Max(0, [long]$before - [long]$after) } | ConvertTo-Json -Compress
      `;
      const res = await runPowerShellJson(script, 8000);
      const freedMb = res?.freedBytes ? (res.freedBytes / (1024 * 1024)).toFixed(1) : '0.0';
      return { ok: true, action, message: `Cleared user temporary files (${freedMb} MB reclaimed).` };
    }
    return {
      ok: false,
      action,
      unsupported: true,
      message: `Action "${action}" requires elevated Windows service privileges not enabled in this session.`,
    };
  }

  return {
    ok: false,
    action,
    unsupported: true,
    message: `Windows-specific optimization "${action}" is unavailable on ${process.platform}. Run DeepScan on Windows 10/11 to execute.`,
  };
}

module.exports = {
  getLiveTelemetry,
  runSafeOptimization,
};
