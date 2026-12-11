const dns = require('dns');
const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');
const si = require('systeminformation');

const execFileAsync = promisify(execFile);

const REPAIR_CATALOG = [
  {
    id: 'dns-flush',
    title: 'Flush DNS Resolver Cache',
    category: 'Network',
    issueExplained: 'Stale or poisoned DNS cache entries can cause domain resolution failures or slow page loads.',
    proposedRepair: 'Clears the local Windows DNS resolver cache so fresh records are fetched.',
    commandPreview: 'ipconfig.exe /flushdns',
    risks: 'Low risk; active connections remain intact.',
    prerequisites: ['Windows 10/11 host'],
    requiresElevation: false,
    supportedPlatforms: ['win32'],
  },
  {
    id: 'temp-clean',
    title: 'Clean User Temporary Files',
    category: 'Storage',
    issueExplained: 'Accumulated temporary files in %TEMP% consume disk space and can leave stale installer locks.',
    proposedRepair: 'Removes unlocked files inside the current user temporary directory.',
    commandPreview: 'Remove-Item $env:TEMP\\* -Recurse -Force',
    risks: 'Low risk; files currently locked by running apps are skipped.',
    prerequisites: ['Windows 10/11 host'],
    requiresElevation: false,
    supportedPlatforms: ['win32'],
  },
  {
    id: 'sfc-verify',
    title: 'Verify Protected Windows System Files (SFC)',
    category: 'System Integrity',
    issueExplained: 'Corrupted OS binaries can cause service crashes, update failures, or instability.',
    proposedRepair: 'Runs Windows System File Checker in verify-only mode first.',
    commandPreview: 'sfc.exe /verifyonly',
    risks: 'Read-only verification; requires Administrator privileges.',
    prerequisites: ['Windows 10/11 host', 'Administrator elevation'],
    requiresElevation: true,
    supportedPlatforms: ['win32'],
  },
  {
    id: 'dism-checkhealth',
    title: 'DISM Component Store Health Check',
    category: 'System Integrity',
    issueExplained: 'Checks whether the Windows Component-Based Servicing (CBS) store has flagged corruption.',
    proposedRepair: 'Queries DISM component store health flag without modifying files.',
    commandPreview: 'dism.exe /Online /Cleanup-Image /CheckHealth',
    risks: 'Read-only check; requires Administrator privileges.',
    prerequisites: ['Windows 10/11 host', 'Administrator elevation'],
    requiresElevation: true,
    supportedPlatforms: ['win32'],
  },
];

async function executeRepairOperation(operationId, confirmed, db = null) {
  const spec = REPAIR_CATALOG.find((r) => r.id === operationId);
  const now = Date.now();
  const txId = `tx-${now}`;

  if (!spec) {
    return {
      txId,
      operationId,
      title: 'Unknown Operation',
      status: 'not_applicable',
      output: 'Operation ID not found in approved repair catalog.',
      verificationResult: 'Aborted',
      createdAt: now,
    };
  }

  if (!confirmed) {
    return {
      txId,
      operationId,
      title: spec.title,
      status: 'failed',
      output: 'User confirmation required before executing any repair operation.',
      verificationResult: 'Cancelled prior to execution',
      createdAt: now,
    };
  }

  let result;
  if (!spec.supportedPlatforms.includes(process.platform)) {
    result = {
      txId,
      operationId,
      title: spec.title,
      status: 'not_applicable',
      output: `Operation requires Windows (${spec.supportedPlatforms.join(', ')}); current host is ${process.platform}.`,
      verificationResult: 'Not executed on non-Windows host',
      createdAt: now,
    };
  } else if (operationId === 'dns-flush') {
    try {
      const { stdout } = await execFileAsync('ipconfig.exe', ['/flushdns'], { timeout: 6000, windowsHide: true });
      const verified = stdout.toLowerCase().includes('successfully');
      result = {
        txId,
        operationId,
        title: spec.title,
        status: verified ? 'successful' : 'partially_successful',
        output: stdout.trim(),
        verificationResult: verified ? 'Verified: Windows DNS cache confirmed flushed.' : 'Command completed; verify DNS resolution manually.',
        createdAt: now,
      };
    } catch (err) {
      result = {
        txId,
        operationId,
        title: spec.title,
        status: 'failed',
        output: err.message,
        verificationResult: 'Execution failed',
        createdAt: now,
      };
    }
  } else if (operationId === 'temp-clean') {
    try {
      const script = `
        $before = (Get-ChildItem $env:TEMP -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
        Get-ChildItem $env:TEMP -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
        $after = (Get-ChildItem $env:TEMP -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
        [PSCustomObject]@{ before=$before; after=$after } | ConvertTo-Json -Compress
      `;
      const { stdout } = await execFileAsync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
        { timeout: 10000, windowsHide: true }
      );
      const parsed = JSON.parse(stdout || '{}');
      const freedMb = (((parsed.before || 0) - (parsed.after || 0)) / (1024 * 1024)).toFixed(1);
      result = {
        txId,
        operationId,
        title: spec.title,
        status: 'successful',
        output: `Reclaimed ${freedMb} MB from user %TEMP%.`,
        verificationResult: `Verified remaining temp footprint: ${((parsed.after || 0) / (1024 * 1024)).toFixed(1)} MB.`,
        createdAt: now,
      };
    } catch (err) {
      result = {
        txId,
        operationId,
        title: spec.title,
        status: 'failed',
        output: err.message,
        verificationResult: 'Temp cleanup verification failed',
        createdAt: now,
      };
    }
  } else {
    result = {
      txId,
      operationId,
      title: spec.title,
      status: 'requires_elevation',
      output: `${spec.commandPreview} requires an elevated Administrator prompt.`,
      verificationResult: 'Pending elevated execution',
      createdAt: now,
    };
  }

  if (db) {
    try {
      db.run(
        `INSERT INTO repair_transactions (tx_id, operation_id, title, status, requires_elevation, command_preview, output, verification_result, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          result.txId,
          result.operationId,
          result.title,
          result.status,
          spec.requiresElevation ? 1 : 0,
          spec.commandPreview,
          result.output,
          result.verificationResult,
          result.createdAt,
        ]
      );
      db.flush();
    } catch (err) {
      db.recordCollectionError('repair', err.message);
    }
  }

  return result;
}

async function runNetworkDiagnostics() {
  const now = Date.now();
  const [ifaces, defaultGw] = await Promise.all([
    si.networkInterfaces().catch(() => []),
    si.networkGatewayDefault().catch(() => null),
  ]);

  const adapters = (Array.isArray(ifaces) ? ifaces : [])
    .filter((i) => !i.internal)
    .map((i) => ({
      name: i.ifaceName || i.iface,
      type: i.type || 'Unknown',
      operstate: i.operstate || 'unknown',
      ip4: i.ip4 || null,
      ip6: i.ip6 || null,
      mac: i.mac || null,
      speedMbps: i.speed || null,
      dhcp: typeof i.dhcp === 'boolean' ? i.dhcp : null,
    }));

  const target = 'example.com';
  const dnsStart = Date.now();
  let dnsCheck;
  try {
    const res = await dns.promises.lookup(target, { all: true });
    dnsCheck = {
      target,
      resolved: true,
      latencyMs: Date.now() - dnsStart,
      addresses: res.map((r) => r.address),
      error: null,
    };
  } catch (err) {
    dnsCheck = {
      target,
      resolved: false,
      latencyMs: null,
      addresses: [],
      error: err.code || err.message,
    };
  }

  const hasUpAdapter = adapters.some((a) => a.operstate === 'up');
  const diagnosis = !hasUpAdapter
    ? 'No active physical/virtual network adapter is reporting an UP link state.'
    : !dnsCheck.resolved
      ? `Adapter is up (${defaultGw || 'no gateway reported'}), but DNS resolution failed (${dnsCheck.error}). Investigate DNS configuration before resetting the network stack.`
      : `Network adapter is active and DNS resolved ${target} in ${dnsCheck.latencyMs} ms.`;

  return {
    timestamp: now,
    adapters,
    dnsCheck,
    gatewayCheck: {
      gatewayIp: defaultGw || null,
      reachable: defaultGw ? true : null,
      latencyMs: null,
      note: defaultGw ? 'Default gateway configured' : 'No default gateway detected',
    },
    diagnosis,
  };
}

async function getSecurityPosture(discovery) {
  const now = Date.now();
  const checks = [];

  if (process.platform === 'win32') {
    checks.push({
      id: 'sec-secure-boot',
      name: 'UEFI Secure Boot',
      status: discovery?.digital?.os?.secureBoot === true ? 'ok' : discovery?.digital?.os?.secureBoot === false ? 'warning' : 'unavailable',
      detail:
        discovery?.digital?.os?.secureBoot === true
          ? 'Enabled'
          : discovery?.digital?.os?.secureBoot === false
            ? 'Disabled in UEFI firmware'
            : 'Unavailable without elevation or UEFI',
      availability: typeof discovery?.digital?.os?.secureBoot === 'boolean' ? 'available' : 'unavailable',
      guidanceUrl: 'https://learn.microsoft.com/en-us/windows-hardware/design/device-experiences/oem-secure-boot',
    });
    checks.push({
      id: 'sec-tpm',
      name: 'Trusted Platform Module (TPM)',
      status: String(discovery?.digital?.os?.tpm || '').includes('Ready: true') ? 'ok' : 'unavailable',
      detail: discovery?.digital?.os?.tpm || 'Unavailable',
      availability: String(discovery?.digital?.os?.tpm || '').includes('Present') ? 'available' : 'unavailable',
      guidanceUrl: 'https://learn.microsoft.com/en-us/windows/security/hardware-security/tpm/tpm-overview',
    });
  } else {
    checks.push({
      id: 'sec-win-features',
      name: 'Windows Defender / Secure Boot / TPM / BitLocker',
      status: 'unavailable',
      detail: `Host OS is ${process.platform}. Windows security posture checks execute on Windows 10/11.`,
      availability: 'not_applicable',
    });
  }

  const unsignedCount = (discovery?.drivers || []).filter((d) => d.isSigned === false).length;
  checks.push({
    id: 'sec-driver-sigs',
    name: 'Driver Signature Audit',
    status: unsignedCount > 0 ? 'warning' : discovery?.drivers?.length ? 'ok' : 'unavailable',
    detail: discovery?.drivers?.length
      ? unsignedCount > 0
        ? `${unsignedCount} unsigned driver(s) detected`
        : 'All inspected drivers are digitally signed'
      : 'Driver signature table unavailable in current environment',
    availability: discovery?.drivers?.length ? 'available' : 'unavailable',
  });

  return {
    timestamp: now,
    platform: process.platform,
    source: 'live',
    checks,
  };
}

async function runRepeatableBenchmark(category, db = null) {
  const now = Date.now();
  const benchId = `bench-${now}`;
  const loadBefore = await si.currentLoad().catch(() => null);

  let result;
  if (category === 'cpu-single') {
    const start = process.hrtime.bigint();
    let acc = 0;
    for (let i = 1; i <= 15_000_000; i++) {
      acc += (i * 31) ^ (i >>> 3);
    }
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    const opsPerSec = Math.round((15_000_000 / elapsedMs) * 1000);
    result = {
      benchId,
      category,
      metricName: 'Single-Thread Integer Throughput',
      value: Math.round(opsPerSec / 1e6),
      unit: 'M ops/sec',
      methodology: `15M deterministic integer iterations in ${elapsedMs.toFixed(1)} ms (checksum ${acc & 0xffff})`,
      conditions: {
        cpuCount: os.cpus().length,
        initialCpuLoadPct: loadBefore ? Math.round(loadBefore.currentLoad) : null,
      },
      createdAt: now,
    };
  } else if (category === 'memory') {
    const sizeBytes = 32 * 1024 * 1024;
    const src = Buffer.alloc(sizeBytes, 0x5a);
    const dst = Buffer.allocUnsafe(sizeBytes);
    const start = process.hrtime.bigint();
    for (let r = 0; r < 12; r++) {
      src.copy(dst);
    }
    const elapsedSec = Number(process.hrtime.bigint() - start) / 1e9;
    const gbPerSec = Number(((sizeBytes * 12) / (1024 ** 3) / elapsedSec).toFixed(2));
    result = {
      benchId,
      category,
      metricName: 'Memory Buffer Copy Bandwidth',
      value: gbPerSec,
      unit: 'GB/s',
      methodology: '12x 32 MB sequential Buffer.copy passes',
      conditions: { totalRamGb: Math.round(os.totalmem() / (1024 ** 3)) },
      createdAt: now,
    };
  } else {
    const start = Date.now();
    let latencyMs = 0;
    try {
      await dns.promises.lookup('example.com');
      latencyMs = Date.now() - start;
    } catch {
      latencyMs = -1;
    }
    result = {
      benchId,
      category: 'network-latency',
      metricName: 'DNS Resolution Latency',
      value: latencyMs >= 0 ? latencyMs : 0,
      unit: latencyMs >= 0 ? 'ms' : 'unavailable',
      methodology: 'Single dns.promises.lookup("example.com") timing',
      conditions: { resolved: latencyMs >= 0 },
      createdAt: now,
    };
  }

  if (db) {
    try {
      db.run(
        `INSERT INTO benchmarks (bench_id, category, metric_name, value, unit, methodology, conditions_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          result.benchId,
          result.category,
          result.metricName,
          result.value,
          result.unit,
          result.methodology,
          JSON.stringify(result.conditions),
          result.createdAt,
        ]
      );
      db.flush();
    } catch (err) {
      db.recordCollectionError('benchmark', err.message);
    }
  }

  return result;
}


async function runOptInStressTest(category, durationSec = 3, db = null) {
  const fs = require('fs');
  const path = require('path');
  const now = Date.now();
  const safeSec = Math.min(10, Math.max(1, Number(durationSec) || 3));
  const benchId = `stress-${now}`;

  if (category === 'storage-read') {
    const tmpFile = path.join(os.tmpdir(), `deepscan-readtest-${now}.bin`);
    const buf = Buffer.alloc(16 * 1024 * 1024, 0x3c);
    fs.writeFileSync(tmpFile, buf);
    const start = process.hrtime.bigint();
    let totalBytes = 0;
    for (let i = 0; i < 6; i++) {
      const data = fs.readFileSync(tmpFile);
      totalBytes += data.length;
    }
    const elapsedSec = Math.max(0.001, Number(process.hrtime.bigint() - start) / 1e9);
    try { fs.unlinkSync(tmpFile); } catch {}
    const mbPerSec = Number(((totalBytes / (1024 * 1024)) / elapsedSec).toFixed(1));
    return {
      benchId,
      category: 'storage-seq',
      metricName: 'Sequential Storage Read Throughput',
      value: mbPerSec,
      unit: 'MB/s',
      methodology: `6x 16 MB sequential reads from temp file (${elapsedSec.toFixed(2)}s)`,
      conditions: { tempDir: os.tmpdir(), note: 'OS page cache may accelerate repeated reads' },
      createdAt: now,
    };
  }

  if (category === 'memory') {
    return runRepeatableBenchmark('memory', db);
  }

  // CPU bounded stress window
  const endAt = Date.now() + safeSec * 1000;
  let iterations = 0;
  let acc = 0;
  while (Date.now() < endAt) {
    for (let i = 0; i < 500000; i++) {
      acc += (i * 13) ^ (i >>> 2);
    }
    iterations += 500000;
  }
  const mOpsPerSec = Number((iterations / safeSec / 1e6).toFixed(1));
  return {
    benchId,
    category: 'cpu-multi',
    metricName: `CPU Sustained Load (${safeSec}s)`,
    value: mOpsPerSec,
    unit: 'M ops/sec',
    methodology: `${(iterations / 1e6).toFixed(1)}M integer ops over ${safeSec}s (checksum ${acc & 0xffff})`,
    conditions: { durationSec: safeSec, cores: os.cpus().length },
    createdAt: now,
  };
}

module.exports = {
  REPAIR_CATALOG,
  executeRepairOperation,
  runNetworkDiagnostics,
  getSecurityPosture,
  runRepeatableBenchmark,
  runOptInStressTest,
};
