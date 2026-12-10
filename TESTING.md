# DeepScan Testing Guide

## Automated Unit & Integration Tests
```bash
npm test
```
Runs `node --test tests/*.test.cjs`, covering:
- SQLite schema initialization, migrations, sensor min/max/avg aggregation, and retention pruning.
- PnP hardware ID parsing and deterministic Windows Event interpretation.
- Live host discovery (`runDeepDiscovery`) and honest platform limitation reporting.
- Root cause correlation, baseline predictions, diagnostic scan coverage, and redacted report exports.
- Repair confirmation guards, network DNS/adapter diagnostics, security posture checks, and CPU single-thread benchmarks.

## Typecheck & Production Build
```bash
npm run build
```

## Windows Verification Status
- Linux/Node/Chromium tests and UI QA (`1920x1080`, `1600x900`, `1366x768`) are verified locally.
- Windows-specific CIM/WMI, `Win32_PnPSignedDriver`, `Get-WinEvent`, and `electron-builder` `.exe` packaging are configured in `.github/workflows/build-windows.yml` and marked pending execution on a Windows 10/11 host.
