# DeepScan Feature Tracker

Status columns are tracked independently:
- **Implemented**: Backend and/or frontend logic exists in the repository.
- **Tested on Windows**: Executed and verified on a live Windows 10/11 host (cannot be marked Yes from Linux/browser QA alone).
- **Connected to UI**: Wired end-to-end from UI controls through IPC/services to backend logic.
- **Verified**: Covered by passing automated tests (`npm test`), production build (`npm run build`), and automated UI/browser QA.

| Module / Feature | Implemented | Tested on Windows | Connected to UI | Verified |
| :--- | :--- | :--- | :--- | :--- |
| **1. Home Dashboard** (Reference Bento, Gauges, Waveform, Settings) | Yes | Pending Windows Host | Yes | Yes (Linux/Chromium) |
| **2. My PC** (Overview, CPU, RAM, Storage, GPU, Network tabs) | Yes | Pending Windows Host | Yes | Yes (Linux/Chromium) |
| **3. Hardware Discovery** (CPU, GPU, RAM, Storage, Board, Peripherals) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **4. Sensor Engine** (ACPI, NVIDIA SMI, WMI Probes, Min/Max/Avg) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **5. Driver Intelligence** (Win32_PnPSignedDriver, Signatures, INF, Errors) | Yes | Pending Windows Host | Yes | Yes (Linux/Chromium) |
| **6. Device Inventory & Tree** (PnP Parent/Child, Hardware IDs, Search) | Yes | Pending Windows Host | Yes | Yes (Linux/Chromium) |
| **7. Performance Analyzer** (Live Telemetry, CPU/FPS/Frame-Time History) | Yes | Pending Windows Host | Yes | Yes (Linux/Chromium) |
| **8. Health Center & Failure Prediction** (Evidence-Based Baselines) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **9. Diagnostics Runner** (Quick/Standard/Deep/Custom, Selectable Tests, Cancel) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **10. Stress Tests & Benchmark Lab** (Opt-in CPU/RAM/Storage Read, Guardrails) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **11. Storage Health** (SMART, NVMe Status, Volumes, Read Speed) | Yes | Pending Windows Host | Yes | Yes (Linux/Chromium) |
| **12. Network Diagnostics** (Adapters, DNS Latency, Gateway, Diagnosis) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **13. Processes & Applications** (Processes, Services, Startup, Search) | Yes | Pending Windows Host | Yes | Yes (Linux/Chromium) |
| **14. Security & Integrity** (Defender, Firewall, Secure Boot, TPM, BitLocker) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **15. Optimize & Safe Repair Center** (Confirmation Gate, Tx Log, Verify) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **16. Event Timeline & Root Cause Analysis** (7-Day Events, Correlation) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **17. Reports & SQLite History** (JSON/HTML/CSV Export, Redaction, Retention) | Yes | Pending Windows Host | Yes | Yes (`npm test`) |
| **18. Settings** (Persistence, Intervals, Themes, Tooltip Mode, Logs) | Yes | Pending Windows Host | Yes | Yes (Linux/Chromium) |
