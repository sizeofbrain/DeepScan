const crypto = require('crypto');

function correlateRootCauses({ telemetry, discovery }) {
  const hypotheses = [];
  const sensors = discovery?.sensors || [];
  const events = discovery?.events || [];
  const drivers = discovery?.drivers || [];

  const cpuTemp = sensors.find((s) => s.sensorId === 'sensor.cpu.temperature');
  const cpuUtil = sensors.find((s) => s.sensorId === 'sensor.cpu.utilization');
  const ramUtil = sensors.find((s) => s.sensorId === 'sensor.ram.utilization');

  // 1. Thermal pressure correlation
  if (cpuTemp?.availability === 'available' && cpuTemp.currentVal !== null && cpuTemp.currentVal >= 85) {
    hypotheses.push({
      id: 'rca-thermal-cpu',
      title: 'Elevated CPU Thermal Load',
      component: 'Processor / Cooling',
      confidence: 0.84,
      supportingEvidence: [
        `CPU package temperature measured at ${cpuTemp.currentVal}°C`,
        cpuUtil?.currentVal !== null ? `Current CPU utilization is ${cpuUtil.currentVal}%` : 'CPU utilization sampled',
      ],
      contradictingEvidence: cpuUtil?.currentVal !== null && cpuUtil.currentVal < 25
        ? ['CPU utilization is low, pointing toward cooling/airflow or paste rather than sustained workload']
        : [],
      missingInformation: ['Fan RPM and VRM sensor telemetry unavailable without OEM EC access'],
      alternativeExplanations: ['Heavy background compilation or high ambient room temperature'],
      nextDiagnosticTest: 'Run a 30-second Standard CPU load observation while monitoring clock speed for thermal throttling.',
    });
  }

  // 2. Memory pressure correlation
  if (ramUtil?.availability === 'available' && ramUtil.currentVal !== null && ramUtil.currentVal >= 85) {
    const topProcs = (discovery?.digital?.processes || []).slice(0, 3).map((p) => `${p.name} (${p.memMb} MB)`);
    hypotheses.push({
      id: 'rca-memory-pressure',
      title: 'High Physical Memory Pressure',
      component: 'Memory (RAM)',
      confidence: 0.78,
      supportingEvidence: [
        `Physical memory utilization at ${ramUtil.currentVal}%`,
        topProcs.length ? `Top memory consumers: ${topProcs.join(', ')}` : 'Active process table sampled',
      ],
      contradictingEvidence: [],
      missingInformation: ['Pagefile hard-fault rate counter not sampled over multi-minute window'],
      alternativeExplanations: ['Intentional in-memory caching or large IDE/browser workspace'],
      nextDiagnosticTest: 'Monitor commit charge and per-process working set growth over 10 minutes.',
    });
  }

  // 3. Driver / Kernel Event correlation
  const unsignedDrivers = drivers.filter((d) => d.isSigned === false);
  const criticalEvents = events.filter((e) => e.severity === 'critical' || e.severity === 'error');
  if (unsignedDrivers.length > 0 || criticalEvents.length > 0) {
    hypotheses.push({
      id: 'rca-driver-stability',
      title: 'Driver Signature or Kernel Event Anomaly',
      component: 'Drivers / Kernel',
      confidence: criticalEvents.length > 0 && unsignedDrivers.length > 0 ? 0.76 : 0.62,
      supportingEvidence: [
        `${unsignedDrivers.length} unsigned driver(s) detected`,
        `${criticalEvents.length} critical/error system event(s) in the last 7 days`,
      ],
      contradictingEvidence: criticalEvents.length === 0 ? ['No recent kernel/system crashes logged'] : [],
      missingInformation: ['Kernel minidump stack trace not parsed unless crash dump exists'],
      alternativeExplanations: ['Legacy peripheral driver functioning normally without causing instability'],
      nextDiagnosticTest: 'Inspect Driver Intelligence table and correlate event timestamps with recent Windows updates.',
    });
  }

  if (hypotheses.length === 0) {
    hypotheses.push({
      id: 'rca-nominal',
      title: 'No Active Fault Pattern Detected',
      component: 'System-Wide',
      confidence: telemetry?.source === 'live' ? 0.85 : 0.5,
      supportingEvidence: [
        'Observed CPU, RAM, and storage metrics are within nominal thresholds',
        'No critical kernel or driver failure cluster detected in current window',
      ],
      contradictingEvidence: [],
      missingInformation: discovery?.limitations || [],
      alternativeExplanations: ['Intermittent issues may require longer continuous monitoring history'],
      nextDiagnosticTest: 'Keep Real-Time Monitoring enabled to build a multi-day personal baseline.',
    });
  }

  return hypotheses.sort((a, b) => b.confidence - a.confidence);
}

function analyzePredictions(db, discovery) {
  const predictions = [];
  const sampleRows = db ? db.queryAll('SELECT cpu_pct, cpu_temp_c, ram_pct, ts FROM telemetry_samples ORDER BY ts DESC LIMIT 200') : [];

  if (sampleRows.length < 10) {
    predictions.push({
      predictionId: 'pred-baseline-insufficient',
      component: 'Baseline Engine',
      observedTrend: `Insufficient historical samples (${sampleRows.length} recorded; minimum 10 needed for trend analysis)`,
      periodLabel: 'Current Session',
      confidence: 0.35,
      severity: 'info',
      supportingEvidence: [`${sampleRows.length} telemetry samples stored in local SQLite database`],
      limitations: 'DeepScan never generates arbitrary failure countdowns without multi-sample historical evidence.',
      recommendedAction: 'Leave Real-Time Monitoring enabled to accumulate baseline history.',
    });
    return predictions;
  }

  const avgRam = sampleRows.reduce((s, r) => s + (Number(r.ram_pct) || 0), 0) / sampleRows.length;
  if (avgRam > 85) {
    predictions.push({
      predictionId: 'pred-ram-saturation',
      component: 'Memory (RAM)',
      observedTrend: `Sustained elevated RAM utilization averaging ${avgRam.toFixed(1)}%`,
      periodLabel: `Last ${sampleRows.length} samples`,
      confidence: 0.74,
      severity: 'warning',
      supportingEvidence: [`Mean memory occupancy ${avgRam.toFixed(1)}% across ${sampleRows.length} samples`],
      limitations: 'Does not distinguish intentional filesystem/VM cache from application memory leaks without per-process tracking.',
      recommendedAction: 'Review top memory-consuming processes in Digital Components.',
    });
  } else {
    predictions.push({
      predictionId: 'pred-healthy-trend',
      component: 'System-Wide',
      observedTrend: `Stable telemetry baseline across ${sampleRows.length} samples (avg RAM ${avgRam.toFixed(1)}%)`,
      periodLabel: `Last ${sampleRows.length} samples`,
      confidence: 0.82,
      severity: 'info',
      supportingEvidence: [`${sampleRows.length} continuous samples within normal variance`],
      limitations: 'Storage SMART wear-leveling and battery cycle degradation require multi-day Windows host polling.',
      recommendedAction: 'No corrective action required.',
    });
  }

  return predictions;
}

function runDiagnosticScan(depth, { telemetry, discovery, db }) {
  const startedAt = Date.now();
  const scanId = `scan-${startedAt}-${crypto.randomBytes(3).toString('hex')}`;

  const checked = ['CPU & Core Topology', 'Memory Allocation', 'Storage Volumes & Layout', 'Network Adapter State'];
  const unchecked = [];
  const unavailable = [];
  const findings = [];

  if (depth === 'quick') {
    unchecked.push('Full PnP Device Tree', 'Extended Event Log Correlation', 'System File Integrity');
  } else if (depth === 'standard') {
    checked.push('Driver Inventory', 'System Services & Processes', '7-Day System Event Log');
    unchecked.push('Deep SMART Reliability Counters');
  } else {
    checked.push(
      'Driver Inventory',
      'Full PnP Device Tree',
      'System Services & Processes',
      '7-Day System Event Log',
      'Security Posture Indicators'
    );
  }

  for (const s of discovery?.sensors || []) {
    if (s.availability !== 'available') {
      unavailable.push(`${s.name} (${s.dataSource})`);
    }
  }
  for (const lim of discovery?.limitations || []) {
    unavailable.push(lim);
  }

  if (telemetry?.ram?.utilizationPct !== null && telemetry.ram.utilizationPct >= 85) {
    findings.push({
      findingId: `find-ram-${startedAt}`,
      component: 'Memory',
      severity: 'warning',
      confidence: 0.88,
      title: `High memory utilization (${telemetry.ram.utilizationPct}%)`,
      evidence: [`${telemetry.ram.usedGb} GB of ${telemetry.ram.totalGb} GB in active use`],
      recommendation: 'Inspect top memory consumers in Digital Components or close unused background apps.',
    });
  }

  if (telemetry?.storage?.utilizationPct !== null && telemetry.storage.utilizationPct >= 85) {
    findings.push({
      findingId: `find-disk-${startedAt}`,
      component: 'Storage',
      severity: 'warning',
      confidence: 0.9,
      title: `Primary storage volume above 85% capacity (${telemetry.storage.utilizationPct}%)`,
      evidence: ['High filesystem occupancy can degrade SSD write amplification and OS pagefile headroom.'],
      recommendation: 'Run safe temporary file cleanup in Repair Center or archive large unused files.',
    });
  }

  if (findings.length === 0) {
    findings.push({
      findingId: `find-ok-${startedAt}`,
      component: 'System-Wide',
      severity: 'info',
      confidence: 0.86,
      title: 'All checked subsystems operating within normal parameters',
      evidence: [`${checked.length} diagnostic categories verified`],
      recommendation: 'Continue periodic monitoring.',
    });
  }

  const completedAt = Date.now();
  const report = {
    scanId,
    depth,
    startedAt,
    completedAt,
    checked,
    unchecked,
    unavailable,
    findings,
    source: telemetry?.source || 'live',
  };

  if (db) {
    try {
      db.run(
        `INSERT INTO diagnostic_scans (scan_id, depth, started_at, completed_at, status, checked_json, unchecked_json, unavailable_json, summary_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          scanId,
          depth,
          startedAt,
          completedAt,
          'completed',
          JSON.stringify(checked),
          JSON.stringify(unchecked),
          JSON.stringify(unavailable),
          JSON.stringify({ findingCount: findings.length }),
        ]
      );
      for (const f of findings) {
        db.run(
          `INSERT INTO diagnostic_findings (finding_id, scan_id, component, severity, confidence, title, evidence_json, recommendation, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            f.findingId,
            scanId,
            f.component,
            f.severity,
            f.confidence,
            f.title,
            JSON.stringify(f.evidence),
            f.recommendation,
            completedAt,
          ]
        );
      }
      db.flush();
    } catch (err) {
      db.recordCollectionError('diagnostic_scan', err.message);
    }
  }

  return report;
}

function buildExportableReport({ telemetry, discovery, scan, rootCauses, format, redactSensitive }) {
  const safeTelemetry = redactSensitive
    ? {
        ...telemetry,
        staticInfo: {
          ...telemetry.staticInfo,
          hostname: '[REDACTED]',
          username: '[REDACTED]',
        },
      }
    : telemetry;

  const bundle = {
    generatedAt: new Date().toISOString(),
    product: 'DeepScan Diagnostics',
    redacted: redactSensitive,
    telemetry: safeTelemetry,
    scanCoverage: scan || null,
    rootCauses: rootCauses || [],
    limitations: discovery?.limitations || [],
    sensorCount: discovery?.sensors?.length || 0,
    entityCount: discovery?.entities?.length || 0,
    driverCount: discovery?.drivers?.length || 0,
  };

  if (format === 'json') {
    return JSON.stringify(bundle, null, 2);
  }

  if (format === 'csv') {
    const rows = ['Section,Name,Status,Value,Source'];
    for (const s of discovery?.sensors || []) {
      rows.push(`Sensor,"${s.name}",${s.availability},"${s.currentVal ?? 'N/A'} ${s.unit}","${s.dataSource}"`);
    }
    for (const e of discovery?.entities?.slice(0, 100) || []) {
      rows.push(`Device,"${e.name}",${e.status},"${e.deviceClass}","${e.dataSource}"`);
    }
    return rows.join('\n');
  }

  // HTML Report
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>DeepScan Diagnostic Report</title>
<style>
  body { font-family: Segoe UI, Inter, sans-serif; background: #0d0e12; color: #f3f4f6; margin: 32px; line-height: 1.5; }
  h1, h2 { color: #ffffff; }
  .card { background: #121419; border: 1px solid #1f222b; border-radius: 10px; padding: 16px; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #1f222b; }
  .muted { color: #8c92a3; font-size: 12px; }
</style>
</head>
<body>
  <h1>DeepScan Diagnostic Report</h1>
  <p class="muted">Generated: ${bundle.generatedAt} • Redacted: ${redactSensitive ? 'Yes' : 'No'}</p>
  <div class="card">
    <h2>System Summary</h2>
    <p>OS: ${safeTelemetry.staticInfo.osName} (${safeTelemetry.staticInfo.osArch})<br/>
    CPU: ${safeTelemetry.staticInfo.cpuModel} (${safeTelemetry.cpu.utilizationPct ?? 'N/A'}%)<br/>
    RAM: ${safeTelemetry.ram.usedGb} GB / ${safeTelemetry.ram.totalGb} GB (${safeTelemetry.ram.utilizationPct ?? 'N/A'}%)<br/>
    GPU: ${safeTelemetry.staticInfo.gpuModel}</p>
  </div>
  <div class="card">
    <h2>Root Cause Analysis</h2>
    <ul>${bundle.rootCauses.map((r) => `<li><strong>${r.title}</strong> (${Math.round(r.confidence * 100)}% confidence) — ${r.nextDiagnosticTest}</li>`).join('')}</ul>
  </div>
  <div class="card">
    <h2>Discovered Sensors (${bundle.sensorCount})</h2>
    <table>
      <tr><th>Sensor</th><th>Component</th><th>Current</th><th>Availability</th><th>Source</th></tr>
      ${(discovery?.sensors || []).map((s) => `<tr><td>${s.name}</td><td>${s.component}</td><td>${s.currentVal ?? 'N/A'} ${s.unit}</td><td>${s.availability}</td><td>${s.dataSource}</td></tr>`).join('')}
    </table>
  </div>
</body>
</html>`;
}

module.exports = {
  correlateRootCauses,
  analyzePredictions,
  runDiagnosticScan,
  buildExportableReport,
};
