# Local research worker (optional)

Desk runs **without** this folder. Python worker serves read-only tables for OpenBB / MCP later.

## Quick start

```bash
cd worker
python serve_health.py
```

Health: `http://127.0.0.1:8766/health`  
Commands: `http://127.0.0.1:8766/commands`

Types: `src/lib/workerContract.ts` · client: `src/lib/workerClient.ts`

Optional install (pinned when OpenBB pack lands):

```bash
uv pip install -e .
```