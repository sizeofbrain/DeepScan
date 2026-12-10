# DeepScan

DeepScan is a Windows-first local PC intelligence, hardware discovery, diagnostics, root-cause correlation, failure prediction, and safe repair desktop application built with **Electron**, **React**, **TypeScript**, **Vite**, and **SQLite (`sql.js`)**.

## Key Capabilities
- **Home Telemetry Dashboard**: Live CPU, GPU, RAM, Storage, and Network monitoring with smooth SVG gauges and waveform charts.
- **Hardware & Device Explorer**: Enumerates motherboard, CPU, GPU, displays, memory, storage, network adapters, USB, audio, and Windows PnP devices (`Win32_PnPEntity`).
- **Sensor Registry**: Tracks current, min, max, and average readings with explicit `available` / `unavailable` states—never fabricating missing sensors.
- **Driver Intelligence & Kernel Events**: Inspects `Win32_PnPSignedDriver` signatures, INF associations, and 7-day Windows System Event Log records with deterministic interpretations.
- **Root Cause & Predictive Baselines**: Multi-signal deterministic evidence correlation and SQLite-backed baseline trend analysis.
- **Safe Repair Center**: Confirmation-gated, least-privilege repair workflows (`ipconfig /flushdns`, user `%TEMP%` cleanup, read-only `sfc /verifyonly` and `dism /CheckHealth`) with post-execution verification and transaction logs.
- **Network Analyzer, Security Center, Benchmark Lab & Reports**: DNS/gateway diagnostics, UEFI Secure Boot / TPM / driver signature checks, repeatable CPU/memory benchmarks, and exportable JSON/HTML/CSV reports with optional sensitive-data redaction.

## Development & Build
```bash
npm ci
npm test
npm run build
```

To package for Windows x64 (`.exe` NSIS installer & portable):
```bash
npm run electron:dist:win
```
Or push to `main` to run `.github/workflows/build-windows.yml` on `windows-latest`.

## Windows Permissions & Limitations
- Standard user mode covers CPU/RAM/storage/network telemetry, DNS flush, `%TEMP%` cleanup, and most `Win32_PnPEntity` / `Win32_PnPSignedDriver` queries.
- `sfc /verifyonly`, `dism /CheckHealth`, and certain ACPI/SMART/TPM queries require Administrator elevation or OEM driver support.
- Non-Windows hosts run cross-platform `systeminformation` probes and explicitly report Windows-only CIM/EventLog modules as unavailable.
