# Local research worker (optional)

Desk runs **without** this folder. Python worker serves read-only tables for OpenBB / MCP later.

## Install and run on Windows

From the repository root, run this in PowerShell with uv installed.

```powershell
uv run --project worker pulse-worker
```

uv selects Python 3.11 or newer and installs the package into its project environment on first use. Keep the terminal open while using the worker. In the local Desk module shelf, open **Local research worker** and select **Check health**. An online worker shows its version. Ctrl+C stops the worker.
