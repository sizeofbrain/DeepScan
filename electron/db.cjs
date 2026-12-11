const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const CURRENT_SCHEMA_VERSION = 1;

const MIGRATIONS = [
  {
    version: 1,
    up: `
      CREATE TABLE IF NOT EXISTS schema_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS devices (
        instance_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        manufacturer TEXT,
        model TEXT,
        device_class TEXT,
        subclass TEXT,
        vendor_id TEXT,
        device_id TEXT,
        parent_id TEXT,
        status TEXT,
        availability TEXT NOT NULL,
        data_source TEXT NOT NULL,
        last_seen INTEGER NOT NULL,
        payload_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_devices_class ON devices(device_class);

      CREATE TABLE IF NOT EXISTS sensors (
        sensor_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        component TEXT NOT NULL,
        measurement_type TEXT NOT NULL,
        unit TEXT NOT NULL,
        availability TEXT NOT NULL,
        data_source TEXT NOT NULL,
        current_val REAL,
        min_val REAL,
        max_val REAL,
        avg_val REAL,
        sample_count INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS telemetry_samples (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        cpu_pct REAL,
        cpu_temp_c REAL,
        ram_pct REAL,
        gpu_pct REAL,
        gpu_temp_c REAL,
        storage_pct REAL,
        net_rx_kbps REAL,
        net_tx_kbps REAL,
        source TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_telemetry_ts ON telemetry_samples(ts);

      CREATE TABLE IF NOT EXISTS drivers (
        id TEXT PRIMARY KEY,
        device_name TEXT NOT NULL,
        provider TEXT,
        version TEXT,
        driver_date TEXT,
        inf_name TEXT,
        is_signed INTEGER,
        status TEXT,
        first_seen INTEGER NOT NULL,
        last_seen INTEGER NOT NULL,
        payload_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS system_events (
        id TEXT PRIMARY KEY,
        ts INTEGER NOT NULL,
        provider TEXT NOT NULL,
        event_id INTEGER,
        severity TEXT NOT NULL,
        component TEXT,
        summary TEXT NOT NULL,
        interpretation TEXT,
        raw_ref TEXT,
        source TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_events_ts ON system_events(ts);

      CREATE TABLE IF NOT EXISTS diagnostic_scans (
        scan_id TEXT PRIMARY KEY,
        depth TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        completed_at INTEGER,
        status TEXT NOT NULL,
        checked_json TEXT NOT NULL,
        unchecked_json TEXT NOT NULL,
        unavailable_json TEXT NOT NULL,
        summary_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS diagnostic_findings (
        finding_id TEXT PRIMARY KEY,
        scan_id TEXT NOT NULL,
        component TEXT NOT NULL,
        severity TEXT NOT NULL,
        confidence REAL NOT NULL,
        title TEXT NOT NULL,
        evidence_json TEXT NOT NULL,
        recommendation TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_findings_scan ON diagnostic_findings(scan_id);

      CREATE TABLE IF NOT EXISTS predictions (
        prediction_id TEXT PRIMARY KEY,
        component TEXT NOT NULL,
        observed_trend TEXT NOT NULL,
        period_label TEXT NOT NULL,
        confidence REAL NOT NULL,
        severity TEXT NOT NULL,
        evidence_json TEXT NOT NULL,
        limitations TEXT NOT NULL,
        recommended_action TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS repair_transactions (
        tx_id TEXT PRIMARY KEY,
        operation_id TEXT NOT NULL,
        title TEXT NOT NULL,
        status TEXT NOT NULL,
        requires_elevation INTEGER NOT NULL DEFAULT 0,
        command_preview TEXT NOT NULL,
        output TEXT,
        verification_result TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS benchmarks (
        bench_id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        metric_name TEXT NOT NULL,
        value REAL NOT NULL,
        unit TEXT NOT NULL,
        methodology TEXT NOT NULL,
        conditions_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS system_snapshots (
        snapshot_id TEXT PRIMARY KEY,
        created_at INTEGER NOT NULL,
        fingerprint TEXT NOT NULL,
        summary_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS system_changes (
        change_id TEXT PRIMARY KEY,
        ts INTEGER NOT NULL,
        category TEXT NOT NULL,
        entity TEXT NOT NULL,
        before_val TEXT,
        after_val TEXT,
        severity TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_changes_ts ON system_changes(ts);

      CREATE TABLE IF NOT EXISTS collection_errors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        subsystem TEXT NOT NULL,
        message TEXT NOT NULL
      );
    `,
  },
];

class DeepScanDatabase {
  constructor(dbPath = null) {
    this.dbPath = dbPath;
    this.SQL = null;
    this.db = null;
    this.dirty = false;
  }

  async init() {
    const sqlWasmDir = path.dirname(require.resolve('sql.js'));
    this.SQL = await initSqlJs({
      locateFile: (file) => path.join(sqlWasmDir, file),
    });
    if (this.dbPath && fs.existsSync(this.dbPath)) {
      const buf = fs.readFileSync(this.dbPath);
      this.db = new this.SQL.Database(buf);
    } else {
      this.db = new this.SQL.Database();
    }
    this.migrate();
    return this;
  }

  getSchemaVersion() {
    try {
      const res = this.db.exec("SELECT value FROM schema_meta WHERE key = 'schema_version'");
      if (res.length && res[0].values.length) {
        return Number(res[0].values[0][0]) || 0;
      }
    } catch {
      return 0;
    }
    return 0;
  }

  migrate() {
    const current = this.getSchemaVersion();
    for (const m of MIGRATIONS) {
      if (m.version > current) {
        this.db.run('BEGIN TRANSACTION;');
        try {
          this.db.run(m.up);
          this.db.run(
            "INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('schema_version', ?)",
            [String(m.version)]
          );
          this.db.run('COMMIT;');
          this.dirty = true;
        } catch (err) {
          this.db.run('ROLLBACK;');
          throw err;
        }
      }
    }
    this.flush();
  }

  flush() {
    if (!this.db || !this.dbPath || !this.dirty) return;
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    const data = this.db.export();
    fs.writeFileSync(this.dbPath, Buffer.from(data));
    this.dirty = false;
  }

  run(sql, params = []) {
    this.db.run(sql, params);
    this.dirty = true;
  }

  queryAll(sql, params = []) {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  recordTelemetrySample(sample) {
    this.run(
      `INSERT INTO telemetry_samples (ts, cpu_pct, cpu_temp_c, ram_pct, gpu_pct, gpu_temp_c, storage_pct, net_rx_kbps, net_tx_kbps, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sample.ts,
        sample.cpuPct ?? null,
        sample.cpuTempC ?? null,
        sample.ramPct ?? null,
        sample.gpuPct ?? null,
        sample.gpuTempC ?? null,
        sample.storagePct ?? null,
        sample.netRxKbps ?? null,
        sample.netTxKbps ?? null,
        sample.source || 'live',
      ]
    );
  }

  upsertSensor(sensor) {
    const existing = this.queryAll('SELECT min_val, max_val, avg_val, sample_count FROM sensors WHERE sensor_id = ?', [
      sensor.sensorId,
    ]);
    let minVal = sensor.currentVal;
    let maxVal = sensor.currentVal;
    let avgVal = sensor.currentVal;
    let count = sensor.currentVal !== null && sensor.currentVal !== undefined ? 1 : 0;

    if (existing.length && sensor.currentVal !== null && sensor.currentVal !== undefined) {
      const prev = existing[0];
      const prevCount = Number(prev.sample_count) || 0;
      count = prevCount + 1;
      minVal = prev.min_val !== null ? Math.min(Number(prev.min_val), sensor.currentVal) : sensor.currentVal;
      maxVal = prev.max_val !== null ? Math.max(Number(prev.max_val), sensor.currentVal) : sensor.currentVal;
      avgVal =
        prev.avg_val !== null
          ? Number((((Number(prev.avg_val) * prevCount) + sensor.currentVal) / count).toFixed(2))
          : sensor.currentVal;
    }

    this.run(
      `INSERT OR REPLACE INTO sensors
       (sensor_id, name, component, measurement_type, unit, availability, data_source, current_val, min_val, max_val, avg_val, sample_count, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sensor.sensorId,
        sensor.name,
        sensor.component,
        sensor.measurementType,
        sensor.unit,
        sensor.availability,
        sensor.dataSource,
        sensor.currentVal ?? null,
        minVal ?? null,
        maxVal ?? null,
        avgVal ?? null,
        count,
        sensor.updatedAt || Date.now(),
      ]
    );
  }

  pruneOldTelemetry(maxAgeMs = 7 * 24 * 60 * 60 * 1000, maxRows = 10000) {
    const cutoff = Date.now() - maxAgeMs;
    this.run('DELETE FROM telemetry_samples WHERE ts < ?', [cutoff]);
    this.run(
      `DELETE FROM telemetry_samples WHERE id NOT IN (
         SELECT id FROM telemetry_samples ORDER BY ts DESC LIMIT ?
       )`,
      [maxRows]
    );
    this.flush();
  }

  recordCollectionError(subsystem, message) {
    this.run('INSERT INTO collection_errors (ts, subsystem, message) VALUES (?, ?, ?)', [
      Date.now(),
      subsystem,
      String(message || 'Unknown error').slice(0, 500),
    ]);
  }

  getStats() {
    const counts = {};
    for (const tbl of [
      'devices',
      'sensors',
      'telemetry_samples',
      'drivers',
      'system_events',
      'diagnostic_scans',
      'repair_transactions',
      'benchmarks',
      'system_changes',
    ]) {
      const res = this.queryAll(`SELECT COUNT(*) AS c FROM ${tbl}`);
      counts[tbl] = res[0]?.c || 0;
    }
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      dbPath: this.dbPath || ':memory:',
      counts,
    };
  }

  close() {
    this.flush();
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

module.exports = {
  DeepScanDatabase,
  CURRENT_SCHEMA_VERSION,
};
