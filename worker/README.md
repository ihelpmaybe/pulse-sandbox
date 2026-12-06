# Local research worker (optional)

With the worker running, agents can run `curl.exe -fsS http://127.0.0.1:8766/health` to read its health, contract version and supported schema IDs. Each ID names its JSON Schema in the repository's `schemas/` directory.

Desk runs **without** this folder. Python worker serves read-only tables for OpenBB / MCP later.

## Install and run on Windows

From the repository root, run this in PowerShell with uv installed.

```powershell
uv run --project worker pulse-worker
```

uv selects Python 3.11 or newer and installs the package into its project environment on first use. Keep the terminal open while using the worker. In the local Desk module shelf, open **Local research worker** and select **Check health**. An online worker shows its version. Ctrl+C stops the worker.

For Markdown reports, configure the MCP client to launch `uv run --project worker --extra mcp pulse-report-mcp` over stdio with the Desk repository root as its working directory. Supply `write_report_md` with a title, body, template ID, provenance describing how the report was produced, and a `sources` list containing at least one file, pack ID or URL. The tool returns the saved path under `reports/`.
## Walk pack catalog

Read `GET /tables/pack-catalog` or call the MCP tool `read_table` with `table_id="pack-catalog"`. The trusted row identifies the built-in Desk walk. To list community walks, set `PULSE_COMMUNITY_PACK_DIR` to a local folder before starting the worker. The catalog reads metadata from v1 walk JSON files up to 1 MiB on each request. A local file always carries the community label, even when it uses the built-in walk ID. Catalog discovery does not import or audit a walk.
