const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { DeepScanDatabase, CURRENT_SCHEMA_VERSION } = require('../electron/db.cjs');
const { runDeepDiscovery, parsePnpIds, interpretEventSummary } = require('../electron/discovery.cjs');
const {
  correlateRootCauses,
  analyzePredictions,
  runDiagnosticScan,
  buildExportableReport,
} = require('../electron/diagnostics.cjs');
const {
  REPAIR_CATALOG,
  executeRepairOperation,
  runNetworkDiagnostics,
  getSecurityPosture,
  runRepeatableBenchmark,
} = require('../electron/repairs_netsec_bench.cjs');

test('DeepScanDatabase initializes schema, aggregates sensors, and prunes retention', async () => {
  const tmpDb = path.join(os.tmpdir(), `deepscan-test-${Date.now()}.sqlite`);
  const db = new DeepScanDatabase(tmpDb);
  await db.init();

  assert.equal(db.getSchemaVersion(), CURRENT_SCHEMA_VERSION);

  db.upsertSensor({
    sensorId: 'sensor.cpu.utilization',
    name: 'CPU Load',
    component: 'Processor',
    measurementType: 'utilization',
    unit: '%',
    availability: 'available',
    dataSource: 'test',
    currentVal: 20,
  });
  db.upsertSensor({
    sensorId: 'sensor.cpu.utilization',
    name: 'CPU Load',
    component: 'Processor',
    measurementType: 'utilization',
    unit: '%',
    availability: 'available',
    dataSource: 'test',
    currentVal: 60,
  });

  const rows = db.queryAll("SELECT min_val, max_val, avg_val, sample_count FROM sensors WHERE sensor_id = 'sensor.cpu.utilization'");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].min_val, 20);
  assert.equal(rows[0].max_val, 60);
  assert.equal(rows[0].avg_val, 40);
  assert.equal(rows[0].sample_count, 2);

  for (let i = 0; i < 15; i++) {
    db.recordTelemetrySample({ ts: Date.now() + i, cpuPct: 10 + i, ramPct: 40, source: 'live' });
  }
  db.pruneOldTelemetry(24 * 60 * 60 * 1000, 5);
  const stats = db.getStats();
  assert.equal(stats.counts.telemetry_samples, 5);

  db.close();
  if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
});

test('parsePnpIds and interpretEventSummary extract hardware IDs and deterministic interpretations', () => {
  const parsed = parsePnpIds(['PCI\\VEN_10DE&DEV_2704&SUBSYS_1234', 'USB\\VID_046D&PID_C52B']);
  assert.equal(parsed.vendorId, '10DE');
  assert.equal(parsed.deviceId, '2704');

  const kp = interpretEventSummary(41, 'Microsoft-Windows-Kernel-Power', 'Unexpected reboot');
  assert.match(kp, /Kernel-Power Event 41/i);

  const tdr = interpretEventSummary(4101, 'Display', 'nvlddmkm stopped responding');
  assert.match(tdr, /TDR/i);
});

test('runDeepDiscovery discovers real host hardware and marks platform limitations', async () => {
  const db = new DeepScanDatabase(null);
  await db.init();
  const bundle = await runDeepDiscovery(db);

  assert.equal(bundle.source, 'live');
  assert.ok(bundle.entities.length >= 3);
  assert.ok(bundle.sensors.length >= 2);
  if (process.platform !== 'win32') {
    assert.ok(bundle.limitations.some((l) => l.includes('Windows')));
  }
  db.close();
});

test('correlateRootCauses, analyzePredictions, runDiagnosticScan, and buildExportableReport behave deterministically', async () => {
  const db = new DeepScanDatabase(null);
  await db.init();

  const discovery = {
    sensors: [
      { sensorId: 'sensor.cpu.temperature', name: 'CPU Temp', availability: 'available', currentVal: 91, unit: '°C', dataSource: 'test' },
      { sensorId: 'sensor.cpu.utilization', name: 'CPU Load', availability: 'available', currentVal: 95, unit: '%', dataSource: 'test' },
      { sensorId: 'sensor.ram.utilization', name: 'RAM Load', availability: 'available', currentVal: 92, unit: '%', dataSource: 'test' },
    ],
    events: [{ id: '1', severity: 'critical' }],
    drivers: [{ id: 'd1', isSigned: false }],
    digital: { processes: [{ name: 'node', memMb: 512 }] },
    limitations: [],
  };

  const telemetry = {
    source: 'live',
    staticInfo: { hostname: 'SECRET-HOST', username: 'SecretUser', osName: 'Windows 11', osArch: 'x64', cpuModel: 'TestCPU', gpuModel: 'TestGPU' },
    cpu: { utilizationPct: 95 },
    ram: { utilizationPct: 92, usedGb: 29.4, totalGb: 32 },
    storage: { utilizationPct: 88 },
  };

  const rca = correlateRootCauses({ telemetry, discovery });
  assert.ok(rca.length >= 3);
  assert.equal(rca[0].id, 'rca-thermal-cpu');

  const predInsufficient = analyzePredictions(db, discovery);
  assert.equal(predInsufficient[0].predictionId, 'pred-baseline-insufficient');

  for (let i = 0; i < 12; i++) {
    db.recordTelemetrySample({ ts: Date.now() + i, cpuPct: 40, ramPct: 90, source: 'live' });
  }
  const predHighRam = analyzePredictions(db, discovery);
  assert.equal(predHighRam[0].predictionId, 'pred-ram-saturation');

  const scan = runDiagnosticScan('standard', { telemetry, discovery, db });
  assert.ok(scan.findings.length >= 2);
  assert.ok(scan.checked.includes('Driver Inventory'));

  const redactedJson = JSON.parse(
    buildExportableReport({ telemetry, discovery, scan, rootCauses: rca, format: 'json', redactSensitive: true })
  );
  assert.equal(redactedJson.telemetry.staticInfo.hostname, '[REDACTED]');
  assert.equal(redactedJson.telemetry.staticInfo.username, '[REDACTED]');

  const csv = buildExportableReport({ telemetry, discovery, scan, rootCauses: rca, format: 'csv', redactSensitive: true });
  assert.match(csv, /^Section,Name,Status,Value,Source/);

  db.close();
});

test('Repair confirmation guard, network diagnostics, security posture, and CPU benchmark execute safely', async () => {
  assert.ok(REPAIR_CATALOG.length >= 4);

  const aborted = await executeRepairOperation('dns-flush', false);
  assert.equal(aborted.status, 'failed');
  assert.match(aborted.output, /confirmation required/i);

  if (process.platform !== 'win32') {
    const nonWin = await executeRepairOperation('dns-flush', true);
    assert.equal(nonWin.status, 'not_applicable');
  }

  const net = await runNetworkDiagnostics();
  assert.ok(typeof net.diagnosis === 'string' && net.diagnosis.length > 0);

  const sec = await getSecurityPosture({ drivers: [], digital: { os: {} } });
  assert.ok(sec.checks.length >= 1);

  const bench = await runRepeatableBenchmark('cpu-single');
  assert.equal(bench.category, 'cpu-single');
  assert.ok(bench.value > 0);
});
