# DeepScan Architecture

## Process Separation
- **Renderer (`src/`)**: React 18 + TypeScript + Vite UI with zero Node.js integration (`nodeIntegration: false`, `contextIsolation: true`).
- **Preload (`electron/preload.cjs`)**: Strict `contextBridge` API (`window.deepScanAPI`) exposing only validated IPC channels.
- **Main Process (`electron/main.cjs`)**:
  - `electron/hardware.cjs`: Live OS/hardware telemetry (`systeminformation`, `os`, Windows CIM thermal/event supplements).
  - `electron/discovery.cjs`: Deep hardware, PnP topology, driver, event, and digital component discovery.
  - `electron/diagnostics.cjs`: Deterministic root-cause correlation, statistical baselines/predictions, multi-depth scans, and JSON/HTML/CSV report generation.
  - `electron/repairs_netsec_bench.cjs`: Confirmation-gated safe repairs, network/DNS diagnostics, security posture checks, and repeatable benchmarks.
  - `electron/db.cjs`: Local SQLite (`sql.js` WASM) database with schema versioning, migrations, indexed tables, and retention pruning.
