import React, { useEffect, useState } from 'react';
import {
  BenchmarkResult,
  DeepDiscoveryBundle,
  NavPageId,
  NetworkDiagReport,
  PredictionRecord,
  RepairOperationSpec,
  RepairTransaction,
  RootCauseHypothesis,
  ScanReport,
  SecurityPostureReport,
  SystemChangeRecord,
  TelemetrySnapshot,
} from '../types/deepscan';
import {
  executeRepairClient,
  fetchDeepDiscovery,
  fetchNetworkDiagnostics,
  fetchPredictions,
  fetchRepairCatalog,
  fetchRootCauses,
  fetchSecurityPosture,
  fetchSystemChanges,
  runBenchmarkClient,
  runDiagnosticScanClient,
  runStressTestClient,
} from '../services/hardwareClient';
import { StatusDot, UtilizationBar } from '../components/common/Primitives';

interface IntelligencePageProps {
  activePage: NavPageId;
  telemetry: TelemetrySnapshot;
}

export const IntelligencePages: React.FC<IntelligencePageProps> = ({ activePage, telemetry }) => {
  const [discovery, setDiscovery] = useState<DeepDiscoveryBundle | null>(null);
  const [search, setSearch] = useState('');
  const [scanReport, setScanReport] = useState<ScanReport | null>(null);
  const [rootCauses, setRootCauses] = useState<RootCauseHypothesis[]>([]);
  const [predictions, setPredictions] = useState<PredictionRecord[]>([]);
  const [repairs, setRepairs] = useState<RepairOperationSpec[]>([]);
  const [repairTx, setRepairTx] = useState<RepairTransaction[]>([]);
  const [pendingRepair, setPendingRepair] = useState<RepairOperationSpec | null>(null);
  const [netDiag, setNetDiag] = useState<NetworkDiagReport | null>(null);
  const [secReport, setSecReport] = useState<SecurityPostureReport | null>(null);
  const [benchmarks, setBenchmarks] = useState<BenchmarkResult[]>([]);
  const [changes, setChanges] = useState<SystemChangeRecord[]>([]);
  const [redactReport, setRedactReport] = useState(true);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanDepth, setScanDepth] = useState<ScanReport['depth']>('standard');
  const [stressConsent, setStressConsent] = useState(false);
  const [stressDuration, setStressDuration] = useState(3);
  const [stressResult, setStressResult] = useState<BenchmarkResult | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const d = await fetchDeepDiscovery(telemetry);
      if (active) setDiscovery(d);
    })();
    return () => {
      active = false;
    };
  }, [activePage]);

  useEffect(() => {
    if (activePage === 'root-cause') {
      fetchRootCauses().then(setRootCauses);
    } else if (activePage === 'failure-prediction') {
      fetchPredictions().then(setPredictions);
    } else if (activePage === 'repair-center') {
      fetchRepairCatalog().then(setRepairs);
      if (window.deepScanAPI?.getRepairHistory) {
        window.deepScanAPI.getRepairHistory().then(setRepairTx);
      }
    } else if (activePage === 'network-analyzer') {
      fetchNetworkDiagnostics().then(setNetDiag);
    } else if (activePage === 'security-center') {
      fetchSecurityPosture().then(setSecReport);
    } else if (activePage === 'system-changes') {
      fetchSystemChanges().then(setChanges);
    } else if (activePage === 'benchmark-lab' && window.deepScanAPI?.getBenchmarkHistory) {
      window.deepScanAPI.getBenchmarkHistory().then(setBenchmarks);
    }
  }, [activePage]);

  const query = search.trim().toLowerCase();

  if (activePage === 'hardware-explorer') {
    const entities = (discovery?.entities || []).filter(
      (e) =>
        !query ||
        String(e.name || '').toLowerCase().includes(query) ||
        String(e.deviceClass || '').toLowerCase().includes(query) ||
        String(e.manufacturer || '').toLowerCase().includes(query)
    );
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Hardware &amp; Device Relationship Explorer ({entities.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search device, class, or vendor..."
              style={{
                background: 'var(--bg-control)',
                border: '1px solid var(--border-control)',
                color: 'var(--text-primary)',
                borderRadius: 8,
                padding: '6px 10px',
                fontSize: 12,
                width: 240,
              }}
            />
          </div>
          {discovery?.limitations.map((lim, i) => (
            <div key={i} className="sample-badge">{lim}</div>
          ))}
          <div className="spec-table" style={{ maxHeight: 460, overflowY: 'auto' }}>
            {entities.map((ent) => (
              <div className="spec-row" key={ent.instanceId} style={{ alignItems: 'flex-start', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{ent.name}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {ent.deviceClass} • {ent.connectionType || 'Internal'} • Parent: {ent.parentId || 'Root'} • Source: {ent.dataSource}
                  </span>
                </div>
                <span className="sample-badge">
                  {ent.status} ({ent.availability})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'sensors') {
    const sensors = discovery?.sensors || [];
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Sensor Registry ({sensors.length})</h2>
            <span className="sample-badge">{discovery?.source === 'live' ? 'Live Hardware Registry' : 'Sample Data'}</span>
          </div>
          <div className="spec-table">
            {sensors.map((s) => (
              <div className="spec-row" key={s.sensorId}>
                <div>
                  <div style={{ fontWeight: 500 }}>{s.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {s.component} • {s.dataSource} • Confidence {Math.round(s.confidence * 100)}%
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 600 }}>
                    {s.availability === 'available' && s.currentVal !== null ? `${s.currentVal} ${s.unit}` : 'Unavailable'}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Min {s.minVal ?? 'N/A'} / Max {s.maxVal ?? 'N/A'} / Avg {s.avgVal ?? 'N/A'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'driver-intelligence') {
    const drivers = (discovery?.drivers || []).filter(
      (d) => !query || String(d.deviceName || '').toLowerCase().includes(query) || String(d.provider || '').toLowerCase().includes(query)
    );
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Driver Intelligence ({drivers.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter drivers..."
              style={{
                background: 'var(--bg-control)',
                border: '1px solid var(--border-control)',
                color: 'var(--text-primary)',
                borderRadius: 8,
                padding: '6px 10px',
                fontSize: 12,
              }}
            />
          </div>
          <div className="spec-table" style={{ maxHeight: 460, overflowY: 'auto' }}>
            {drivers.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                No driver entries exposed in current environment. Run on Windows 10/11 for full Win32_PnPSignedDriver audit.
              </div>
            ) : (
              drivers.map((d) => (
                <div className="spec-row" key={d.id}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{d.deviceName}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {d.provider || 'Unknown Provider'} • v{d.version || 'N/A'} • {d.infName || 'No INF'}
                    </div>
                  </div>
                  <span className="sample-badge">
                    {d.isSigned === true ? 'Signed' : d.isSigned === false ? 'Unsigned' : 'Signature N/A'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'kernel-system') {
    const events = discovery?.events || [];
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Kernel &amp; System Event Timeline ({events.length})</h2>
            <span className="sample-badge">7-Day Window</span>
          </div>
          <div className="spec-table" style={{ maxHeight: 460, overflowY: 'auto' }}>
            {events.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                No Windows System Event Log entries available on this host.
              </div>
            ) : (
              events.map((ev) => (
                <div className="spec-row" key={ev.id} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                    <strong>{ev.provider} (Event {ev.eventId ?? 'N/A'})</strong>
                    <span className="sample-badge">{ev.severity} • {new Date(ev.ts).toLocaleString()}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{ev.summary}</div>
                  <div style={{ fontSize: 11, color: 'var(--accent-emerald)' }}>Interpretation: {ev.interpretation}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'digital-components') {
    const procs = discovery?.digital.processes || [];
    const services = discovery?.digital.services || [];
    return (
      <div className="subpage-container">
        <div className="subpage-grid-2">
          <div className="panel-card">
            <div className="panel-card-header">
              <h2 className="panel-card-title">Top Processes ({procs.length})</h2>
            </div>
            <div className="spec-table" style={{ maxHeight: 380, overflowY: 'auto' }}>
              {procs.map((p) => (
                <div className="spec-row" key={p.pid}>
                  <span>{p.name} (PID {p.pid})</span>
                  <span className="spec-val">{p.cpuPct}% CPU • {p.memMb} MB</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-card-header">
              <h2 className="panel-card-title">System Services ({services.length})</h2>
            </div>
            <div className="spec-table" style={{ maxHeight: 380, overflowY: 'auto' }}>
              {services.map((s, idx) => (
                <div className="spec-row" key={`${s.name}-${idx}`}>
                  <span>{s.displayName || s.name}</span>
                  <span className="sample-badge">{s.state}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'network-analyzer') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Network Infrastructure &amp; Diagnostics</h2>
            <button
              type="button"
              className="ds-btn primary"
              onClick={() => fetchNetworkDiagnostics().then(setNetDiag)}
            >
              Re-run Probe
            </button>
          </div>
          {netDiag && (
            <>
              <div style={{ fontSize: 12.5, color: 'var(--accent-emerald)' }}>{netDiag.diagnosis}</div>
              <div className="spec-table">
                <div className="spec-row">
                  <span className="spec-key">DNS Resolution ({netDiag.dnsCheck.target})</span>
                  <span className="spec-val">
                    {netDiag.dnsCheck.resolved ? `Resolved in ${netDiag.dnsCheck.latencyMs} ms` : `Failed (${netDiag.dnsCheck.error})`}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Default Gateway</span>
                  <span className="spec-val">{netDiag.gatewayCheck.gatewayIp || netDiag.gatewayCheck.note}</span>
                </div>
                {netDiag.adapters.map((a, i) => (
                  <div className="spec-row" key={i}>
                    <span className="spec-key">{a.name} ({a.type})</span>
                    <span className="spec-val">{a.operstate} • {a.ip4 || 'No IPv4'}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (activePage === 'root-cause') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Evidence-Based Root Cause Correlation</h2>
            <button
              type="button"
              className="ds-btn primary"
              onClick={async () => {
                setBusy(true);
                const [s, r] = await Promise.all([runDiagnosticScanClient('standard'), fetchRootCauses()]);
                setScanReport(s);
                setRootCauses(r);
                setBusy(false);
              }}
              disabled={busy}
            >
              {busy ? 'Correlating...' : 'Run Standard Scan & Correlate'}
            </button>
          </div>

          {rootCauses.map((rc) => (
            <div className="panel-card" key={rc.id} style={{ background: 'var(--bg-card-elevated)' }}>
              <div className="panel-card-header">
                <strong>{rc.title}</strong>
                <span className="sample-badge">{Math.round(rc.confidence * 100)}% Confidence</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                <strong>Supporting Evidence:</strong> {rc.supportingEvidence.join(' • ')}
              </div>
              {rc.missingInformation.length > 0 && (
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  <strong>Missing Information:</strong> {rc.missingInformation.join(' • ')}
                </div>
              )}
              <div style={{ fontSize: 12, color: 'var(--accent-emerald)' }}>
                <strong>Next Recommended Test:</strong> {rc.nextDiagnosticTest}
              </div>
            </div>
          ))}

          {scanReport && (
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Scan {scanReport.scanId} checked: {scanReport.checked.join(', ')}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activePage === 'failure-prediction') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Predictive Health &amp; Personal Baselines</h2>
          </div>
          {predictions.map((p) => (
            <div className="panel-card" key={p.predictionId} style={{ background: 'var(--bg-card-elevated)' }}>
              <div className="panel-card-header">
                <strong>{p.component}</strong>
                <span className="sample-badge">{p.periodLabel} • {Math.round(p.confidence * 100)}%</span>
              </div>
              <div style={{ fontSize: 12.5 }}>{p.observedTrend}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Limitations: {p.limitations}</div>
              <div style={{ fontSize: 12, color: 'var(--accent-emerald)' }}>Action: {p.recommendedAction}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activePage === 'repair-center') {
    return (
      <div className="subpage-container">
        {pendingRepair && (
          <div className="panel-card" style={{ borderColor: 'var(--accent-warning)' }}>
            <h2 className="panel-card-title">Confirm Safe Repair Operation: {pendingRepair.title}</h2>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
              <strong>Issue:</strong> {pendingRepair.issueExplained}<br />
              <strong>Command:</strong> <code>{pendingRepair.commandPreview}</code><br />
              <strong>Risks:</strong> {pendingRepair.risks}
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="ds-btn primary"
                onClick={async () => {
                  const tx = await executeRepairClient(pendingRepair.id, true);
                  setRepairTx((prev) => [tx, ...prev]);
                  setPendingRepair(null);
                }}
              >
                Confirm &amp; Execute
              </button>
              <button type="button" className="ds-btn" onClick={() => setPendingRepair(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="subpage-grid-2">
          {repairs.map((op) => (
            <div className="panel-card" key={op.id}>
              <div className="panel-card-header">
                <strong>{op.title}</strong>
                <span className="sample-badge">{op.requiresElevation ? 'Admin' : 'User-Mode'}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{op.proposedRepair}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Command: <code>{op.commandPreview}</code></div>
              <div>
                <button type="button" className="ds-btn primary" onClick={() => setPendingRepair(op)}>
                  Review &amp; Run
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="panel-card">
          <h2 className="panel-card-title">Repair Transaction Log ({repairTx.length})</h2>
          <div className="spec-table">
            {repairTx.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>No repair transactions executed yet.</div>
            ) : (
              repairTx.map((tx) => (
                <div className="spec-row" key={tx.txId}>
                  <span>{tx.title} — {tx.verificationResult}</span>
                  <span className="sample-badge">{tx.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'benchmark-lab') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Repeatable Benchmark Laboratory</h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="ds-btn primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const res = await runBenchmarkClient('cpu-single');
                  setBenchmarks((prev) => [res, ...prev]);
                  setBusy(false);
                }}
              >
                Run CPU Single-Thread
              </button>
              <button
                type="button"
                className="ds-btn"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const res = await runBenchmarkClient('memory');
                  setBenchmarks((prev) => [res, ...prev]);
                  setBusy(false);
                }}
              >
                Run Memory Bandwidth
              </button>
            </div>
          </div>
          <div className="spec-table">
            {benchmarks.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Click a benchmark above to run a repeatable, thermally-safe local test.
              </div>
            ) : (
              benchmarks.map((b) => (
                <div className="spec-row" key={b.benchId}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{b.metricName}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{b.methodology}</div>
                  </div>
                  <strong style={{ fontSize: 15 }}>{b.value} {b.unit}</strong>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'security-center') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Security &amp; System Integrity</h2>
          </div>
          <div className="spec-table">
            {(secReport?.checks || []).map((c) => (
              <div className="spec-row" key={c.id}>
                <div>
                  <div style={{ fontWeight: 500 }}>{c.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{c.detail}</div>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  <StatusDot tone={c.status === 'ok' ? 'optimal' : c.status === 'warning' ? 'warning' : 'muted'} />
                  {c.availability}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'system-changes') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <h2 className="panel-card-title">System Change History ({changes.length})</h2>
          {changes.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              No configuration or hardware inventory deltas recorded across snapshots yet.
            </div>
          ) : (
            <div className="spec-table">
              {changes.map((c) => (
                <div className="spec-row" key={c.changeId}>
                  <span>{c.entity} ({c.category})</span>
                  <span className="spec-val">{c.beforeVal} → {c.afterVal}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activePage === 'devices') {
    const devices = (discovery?.entities || []).filter(
      (e) =>
        !query ||
        String(e.name || '').toLowerCase().includes(query) ||
        String(e.deviceClass || '').toLowerCase().includes(query) ||
        String(e.instanceId || '').toLowerCase().includes(query)
    );
    const selected = devices.find((d) => d.instanceId === selectedDeviceId) || devices[0] || null;
    return (
      <div className="subpage-container">
        <div className="subpage-grid-2">
          <div className="panel-card">
            <div className="panel-card-header">
              <h2 className="panel-card-title">Device Inventory ({devices.length})</h2>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search device or ID..."
                style={{
                  background: 'var(--bg-control)',
                  border: '1px solid var(--border-control)',
                  color: 'var(--text-primary)',
                  borderRadius: 8,
                  padding: '6px 10px',
                  fontSize: 12,
                }}
              />
            </div>
            <div className="spec-table" style={{ maxHeight: 420, overflowY: 'auto' }}>
              {devices.map((d) => (
                <button
                  key={d.instanceId}
                  type="button"
                  onClick={() => setSelectedDeviceId(d.instanceId)}
                  className="spec-row"
                  style={{
                    background: selected?.instanceId === d.instanceId ? 'rgba(16, 212, 142, 0.08)' : 'transparent',
                    border: 'none',
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                    padding: '8px 6px',
                  }}
                >
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{d.name}</span>
                  <span className="sample-badge">{d.deviceClass} • {d.status}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="panel-card">
            <h2 className="panel-card-title">Device Details</h2>
            {selected ? (
              <div className="spec-table">
                <div className="spec-row"><span className="spec-key">Name</span><span className="spec-val">{selected.name}</span></div>
                <div className="spec-row"><span className="spec-key">Class</span><span className="spec-val">{selected.deviceClass}</span></div>
                <div className="spec-row"><span className="spec-key">Manufacturer</span><span className="spec-val">{selected.manufacturer || 'Unavailable'}</span></div>
                <div className="spec-row"><span className="spec-key">Instance ID</span><span className="spec-val" style={{ fontSize: 11 }}>{selected.instanceId}</span></div>
                <div className="spec-row"><span className="spec-key">Parent Device</span><span className="spec-val">{selected.parentId || 'Root'}</span></div>
                <div className="spec-row"><span className="spec-key">Driver</span><span className="spec-val">{selected.driverName || 'N/A'} {selected.driverVersion || ''}</span></div>
                <div className="spec-row"><span className="spec-key">Data Source</span><span className="spec-val">{selected.dataSource}</span></div>
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Select a device to inspect its topology and driver bindings.</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'diagnostics') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Automated Diagnostic Scanner</h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <select
                value={scanDepth}
                onChange={(e) => setScanDepth(e.target.value as ScanReport['depth'])}
                style={{
                  background: 'var(--bg-control)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-control)',
                  borderRadius: 6,
                  padding: '6px 10px',
                  fontSize: 12,
                }}
              >
                <option value="quick">Quick Scan</option>
                <option value="standard">Standard Scan</option>
                <option value="deep">Deep Scan</option>
                <option value="custom">Custom Scan</option>
              </select>
              <button
                type="button"
                className="ds-btn primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const res = await runDiagnosticScanClient(scanDepth);
                  setScanReport(res);
                  setBusy(false);
                }}
              >
                {busy ? 'Scanning...' : 'Start Diagnostic Scan'}
              </button>
            </div>
          </div>

          {scanReport ? (
            <div className="spec-table">
              <div className="spec-row"><span className="spec-key">Scan ID</span><span className="spec-val">{scanReport.scanId} ({scanReport.depth})</span></div>
              <div className="spec-row"><span className="spec-key">Checked</span><span className="spec-val">{scanReport.checked.join(', ') || 'None'}</span></div>
              <div className="spec-row"><span className="spec-key">Unchecked</span><span className="spec-val">{scanReport.unchecked.join(', ') || 'None'}</span></div>
              <div className="spec-row"><span className="spec-key">Unavailable</span><span className="spec-val">{scanReport.unavailable.join(', ') || 'None'}</span></div>
              {scanReport.findings.map((f) => (
                <div className="panel-card" key={f.findingId} style={{ background: 'var(--bg-card-elevated)' }}>
                  <div className="panel-card-header">
                    <strong>{f.title}</strong>
                    <span className="sample-badge">{f.severity} • {Math.round(f.confidence * 100)}%</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{f.evidence.join(' • ')}</div>
                  <div style={{ fontSize: 12, color: 'var(--accent-emerald)' }}>{f.recommendation}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Select a scan depth and click Start Diagnostic Scan to inspect checked, unchecked, and unavailable subsystems.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activePage === 'stress-tests') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Opt-In Stress Tests</h2>
            <span className="sample-badge">Thermally Bounded</span>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <input
              type="checkbox"
              checked={stressConsent}
              onChange={(e) => setStressConsent(e.target.checked)}
            />
            I understand stress tests temporarily increase CPU, memory, or storage read load.
          </label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={stressDuration}
              onChange={(e) => setStressDuration(Number(e.target.value))}
              style={{
                background: 'var(--bg-control)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-control)',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 12,
              }}
            >
              <option value={2}>2 seconds</option>
              <option value={3}>3 seconds</option>
              <option value={5}>5 seconds</option>
              <option value={10}>10 seconds</option>
            </select>
            <button
              type="button"
              className="ds-btn primary"
              disabled={!stressConsent || busy}
              onClick={async () => {
                setBusy(true);
                const r = await runStressTestClient('cpu', stressDuration);
                setStressResult(r);
                setBusy(false);
              }}
            >
              {busy ? 'Running...' : 'Run CPU Stress Test'}
            </button>
            <button
              type="button"
              className="ds-btn"
              disabled={!stressConsent || busy}
              onClick={async () => {
                setBusy(true);
                const r = await runStressTestClient('storage-read', stressDuration);
                setStressResult(r);
                setBusy(false);
              }}
            >
              Run Safe Storage Read Test
            </button>
          </div>
          {stressResult && (
            <div className="panel-card" style={{ background: 'var(--bg-card-elevated)' }}>
              <div className="panel-card-header">
                <strong>{stressResult.metricName}</strong>
                <strong style={{ color: 'var(--accent-emerald)' }}>{stressResult.value} {stressResult.unit}</strong>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{stressResult.methodology}</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activePage === 'storage-health') {
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <h2 className="panel-card-title">Storage Health &amp; SMART Inventory</h2>
          <div className="spec-table">
            {telemetry.staticInfo.disks.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>No physical disks enumerated yet.</div>
            ) : (
              telemetry.staticInfo.disks.map((d, i) => (
                <div className="spec-row" key={i}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{d.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.type} • {d.interfaceType}</div>
                  </div>
                  <span className="sample-badge">
                    SMART: {d.smartStatus} {d.temperatureC ? `• ${d.temperatureC}°C` : ''}
                  </span>
                </div>
              ))
            )}
            {telemetry.storage.volumes.map((v, i) => (
              <div key={`vol-${i}`} style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span>{v.mount} ({v.type})</span>
                  <span>{v.usedGb} GB / {v.sizeGb} GB ({v.usePct}%)</span>
                </div>
                <UtilizationBar percent={v.usePct} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'processes') {
    const procs = (discovery?.digital.processes || []).filter(
      (p) => !query || String(p.name || '').toLowerCase().includes(query)
    );
    return (
      <div className="subpage-container">
        <div className="panel-card">
          <div className="panel-card-header">
            <h2 className="panel-card-title">Process &amp; Application Intelligence ({procs.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter process name..."
              style={{
                background: 'var(--bg-control)',
                border: '1px solid var(--border-control)',
                color: 'var(--text-primary)',
                borderRadius: 8,
                padding: '6px 10px',
                fontSize: 12,
              }}
            />
          </div>
          <div className="spec-table" style={{ maxHeight: 460, overflowY: 'auto' }}>
            {procs.map((p) => (
              <div className="spec-row" key={p.pid}>
                <div>
                  <div style={{ fontWeight: 500 }}>{p.name} (PID {p.pid})</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Parent PID: {p.parentPid} • State: {p.state}</div>
                </div>
                <span className="spec-val">{p.cpuPct}% CPU • {p.memMb} MB</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Reports
  return (
    <div className="subpage-container">
      <div className="panel-card">
        <div className="panel-card-header">
          <h2 className="panel-card-title">Export Diagnostic Reports</h2>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
          <input
            type="checkbox"
            checked={redactReport}
            onChange={(e) => setRedactReport(e.target.checked)}
          />
          Redact sensitive host/user identifiers for sharing
        </label>
        <div style={{ display: 'flex', gap: 10 }}>
          {(['json', 'html', 'csv'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              className="ds-btn primary"
              onClick={async () => {
                if (window.deepScanAPI?.exportReport) {
                  const res = await window.deepScanAPI.exportReport(fmt, redactReport);
                  if (res.ok) setExportMsg(`Exported ${fmt.toUpperCase()} report to ${res.filePath}`);
                } else {
                  setExportMsg(`Ready to export ${fmt.toUpperCase()} in Electron desktop runtime.`);
                }
              }}
            >
              Export {fmt.toUpperCase()}
            </button>
          ))}
        </div>
        {exportMsg && <div style={{ fontSize: 12, color: 'var(--accent-emerald)' }}>{exportMsg}</div>}
        <UtilizationBar percent={100} />
      </div>
    </div>
  );
};
