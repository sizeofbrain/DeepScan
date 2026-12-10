# Changelog

## 1.0.0-beta.1
- Initial DeepScan dashboard UI (Home, My PC, Optimize, Performance Analyzer, Health Center, Support, Settings) with custom SVG icon system and 3 themes.
- Added SQLite (`sql.js`) persistence layer with schema migrations and retention pruning.
- Added Deep Discovery (`Win32_PnPEntity`, `Win32_PnPSignedDriver`, `Get-WinEvent`, `systeminformation`), Sensor Registry, Root Cause Correlation, Failure Prediction, Multi-Depth Scans, Safe Repair Center, Network Analyzer, Security Center, Benchmark Lab, and JSON/HTML/CSV reporting.
- Added automated `node --test` suite and GitHub Actions Windows build workflow.
