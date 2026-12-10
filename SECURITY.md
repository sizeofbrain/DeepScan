# DeepScan Security Policy

- **Electron Isolation**: `contextIsolation: true`, `nodeIntegration: false`, no remote code execution, and strict allowlisted IPC handlers.
- **Least Privilege**: Runs as a standard user; elevated operations (`sfc /verifyonly`, `dism /CheckHealth`) are never executed silently.
- **No Shell Injection**: External Windows utilities (`powershell.exe`, `ipconfig.exe`) are invoked via `execFile` with fixed arguments—never interpolated from UI strings.
- **Privacy & Redaction**: DeepScan does not collect browser cookies, passwords, authentication tokens, or BitLocker recovery keys. Exported reports support sensitive-identifier redaction (`hostname`, `username`).
